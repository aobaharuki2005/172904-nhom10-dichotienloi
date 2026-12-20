package mealai

import (
	"context"
	"encoding/hex"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"dicho/internal/modules/planning"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
)

type Planner interface {
	Suggest(context.Context, string, string, planning.SuggestionInput) (planning.SuggestionResult, error)
	GetRecipe(context.Context, string, string, string, int) (planning.Recipe, error)
	Compare(context.Context, string, string, string, int) ([]planning.Comparison, error)
}

// GuidanceProvider supplies bounded reference passages for meal prompts.
type GuidanceProvider interface {
	Guidance(context.Context, string, int) []string
}

type Service struct {
	db       *platform.DB
	planner  Planner
	provider Provider
	guidance GuidanceProvider
}

func New(db *platform.DB, planner Planner, provider Provider) *Service {
	return &Service{db: db, planner: planner, provider: provider}
}

// SetGuidance attaches the optional knowledge base used to enrich prompts.
func (s *Service) SetGuidance(source GuidanceProvider) {
	s.guidance = source
}

type Input struct {
	Date             string `json:"date,omitempty"`
	MealSlot         string `json:"mealSlot,omitempty"`
	Servings         int    `json:"servings"`
	Limit            int    `json:"limit"`
	ExpiringOnly     bool   `json:"expiringOnly,omitempty"`
	Preferences      string `json:"preferences,omitempty"`
	BudgetPerServing int64  `json:"budgetPerServing,omitempty"`
}
type Item struct {
	Recipe       planning.Recipe          `json:"recipe"`
	Reason       string                   `json:"reason"`
	Missing      []planning.SuggestedFood `json:"missing"`
	ExpiringUsed []planning.SuggestedFood `json:"expiringUsed"`
}
type JobContext struct {
	Date        string `json:"date"`
	MealSlot    string `json:"mealSlot,omitempty"`
	Servings    int    `json:"servings"`
	Preferences string `json:"preferences,omitempty"`
}

func (in Input) jobContext() *JobContext {
	return &JobContext{Date: in.Date, MealSlot: in.MealSlot, Servings: in.Servings, Preferences: in.Preferences}
}

type SuggestedDraft struct {
	Recipe planning.RecipeInput `json:"recipe"`
	Reason string               `json:"reason"`
}
type Job struct {
	Draft            *SuggestedDraft `json:"draft,omitempty"`
	Context          *JobContext     `json:"context,omitempty"`
	ID               string          `json:"jobId"`
	Status           string          `json:"status"`
	ExpiresAt        time.Time       `json:"expiresAt"`
	Servings         int             `json:"servings"`
	BudgetPerServing int64           `json:"budgetPerServing,omitempty"`
	Items            []Item          `json:"items"`
	ErrorCode        string          `json:"errorCode,omitempty"`
}
type storedChoice struct {
	Draft        *planning.RecipeInput    `json:"draft,omitempty"`
	RecipeID     string                   `json:"recipeId"`
	Reason       string                   `json:"reason"`
	Missing      []planning.SuggestedFood `json:"missing"`
	ExpiringUsed []planning.SuggestedFood `json:"expiringUsed"`
}

func validID(id string) bool {
	if len(id) != 36 || id[8] != '-' || id[13] != '-' || id[18] != '-' || id[23] != '-' {
		return false
	}
	_, err := hex.DecodeString(strings.ReplaceAll(id, "-", ""))
	return err == nil
}
func (in Input) plannerInput() planning.SuggestionInput {
	return planning.SuggestionInput{Date: in.Date, MealSlot: in.MealSlot, Servings: in.Servings, Limit: in.Limit, ExpiringOnly: in.ExpiringOnly}
}
func (s *Service) normalize(in *Input) error {
	in.Preferences = strings.TrimSpace(in.Preferences)
	if in.Preferences != "" && !boundedText(in.Preferences, maxPreferencesRunes) {
		return platform.Invalid("Yêu cầu về món ăn tối đa 300 ký tự")
	}
	if in.Servings < 1 || in.Servings > 20 || in.Limit < 1 || in.Limit > 10 {
		return platform.Invalid("Khẩu phần từ 1–20 và số gợi ý từ 1–10")
	}
	if in.BudgetPerServing < 0 || in.BudgetPerServing > maxBudgetPerServing {
		return platform.Invalid("Ngân sách mỗi phần từ 0 đến 1.000.000 ₫")
	}
	if in.Date == "" {
		in.Date = s.db.Today().Format("2006-01-02")
	}
	if _, err := time.Parse("2006-01-02", in.Date); err != nil {
		return platform.Invalid("Ngày không hợp lệ")
	}
	if in.MealSlot != "" && in.MealSlot != "breakfast" && in.MealSlot != "lunch" && in.MealSlot != "dinner" {
		return platform.Invalid("Bữa ăn không hợp lệ")
	}
	return nil
}
func (s *Service) Request(ctx context.Context, user, sid string, in Input) (Job, error) {
	if !validID(user) || !validID(sid) {
		return Job{}, platform.NotFound()
	}
	out := Job{ID: platform.ID(), Status: "pending", Items: []Item{}, ExpiresAt: s.db.Clock.Now().Add(24 * time.Hour)}
	err := s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, sid, user); err != nil {
			return err
		}
		if s.provider == nil || s.planner == nil {
			return platform.Err(503, 5003, "Dịch vụ AI chưa được cấu hình")
		}
		if err := s.normalize(&in); err != nil {
			return err
		}
		if _, err := s.planner.Suggest(platform.WithTransaction(ctx, tx), user, sid, in.plannerInput()); err != nil {
			return err
		}
		now := s.db.Clock.Now()
		var accepted int
		err := tx.QueryRow(ctx, "INSERT INTO mealplan.ai_daily_quotas(user_id,day,accepted) VALUES($1,$2,1) ON CONFLICT(user_id,day) DO UPDATE SET accepted=mealplan.ai_daily_quotas.accepted+1 WHERE mealplan.ai_daily_quotas.accepted<10 RETURNING accepted", user, now.UTC().Format("2006-01-02")).Scan(&accepted)
		if errors.Is(err, pgx.ErrNoRows) {
			return platform.Err(429, 2003, "Đã hết lượt gợi ý AI trong ngày")
		}
		if err != nil {
			return err
		}
		raw, err := json.Marshal(in)
		if err != nil {
			return err
		}
		out.Context = in.jobContext()
		out.Servings = in.Servings
		out.BudgetPerServing = in.BudgetPerServing
		out.ExpiresAt = now.Add(24 * time.Hour)
		if _, err = tx.Exec(ctx, "INSERT INTO mealplan.ai_jobs(id,space_id,requested_by,input,created_at,expires_at) VALUES($1,$2,$3,$4,$5,$6)", out.ID, sid, user, raw, now, out.ExpiresAt); err != nil {
			return err
		}
		return s.db.Enqueue(ctx, tx, "ai.suggest", out.ID, map[string]string{"jobId": out.ID}, now)
	})
	if err != nil {
		return Job{}, err
	}
	return out, nil
}
func (s *Service) Get(ctx context.Context, user, sid, id string) (Job, error) {
	if !validID(user) || !validID(sid) || !validID(id) {
		return Job{}, platform.NotFound()
	}
	out := Job{Items: []Item{}}
	err := s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, sid, user); err != nil {
			return err
		}
		var result, input []byte
		err := tx.QueryRow(ctx, "SELECT id::text,status,expires_at,error_code,result,input FROM mealplan.ai_jobs WHERE id=$1 AND space_id=$2 AND requested_by=$3 FOR SHARE", id, sid, user).Scan(&out.ID, &out.Status, &out.ExpiresAt, &out.ErrorCode, &result, &input)
		if errors.Is(err, pgx.ErrNoRows) {
			return platform.NotFound()
		}
		if err != nil {
			return err
		}
		if !s.db.Clock.Now().Before(out.ExpiresAt) {
			return platform.NotFound()
		}
		var in Input
		if err = json.Unmarshal(input, &in); err != nil {
			return err
		}
		out.Context = in.jobContext()
		out.Servings = in.Servings
		out.BudgetPerServing = in.BudgetPerServing
		if out.Status != "ready" {
			return nil
		}
		var saved []storedChoice
		if err = json.Unmarshal(result, &saved); err != nil {
			return err
		}
		txContext := platform.WithTransaction(ctx, tx)
		// Jobs stored before ingredient facts were persisted lack both arrays;
		// rebuild them from the same candidate query so the API stays truthful.
		var legacy map[string]planning.SuggestedRecipe
		for _, choice := range saved {
			if choice.Draft != nil {
				out.Draft = &SuggestedDraft{Recipe: *choice.Draft, Reason: choice.Reason}
				continue
			}
			recipe, err := s.planner.GetRecipe(txContext, user, sid, choice.RecipeID, in.Servings)
			if err != nil {
				var e *platform.Error
				if errors.As(err, &e) && e.Status == 404 {
					continue
				}
				return err
			}
			recipe.Comparison, err = s.planner.Compare(txContext, user, sid, choice.RecipeID, in.Servings)
			if err != nil {
				return err
			}
			missing, expiring := choice.Missing, choice.ExpiringUsed
			if missing == nil && expiring == nil {
				if legacy == nil {
					legacy = map[string]planning.SuggestedRecipe{}
					pool := in.plannerInput()
					pool.Limit = 0
					pool.IncludeNearMatches = true
					facts, err := s.planner.Suggest(txContext, user, sid, pool)
					if err != nil {
						return err
					}
					for _, item := range facts.Items {
						legacy[item.Recipe.ID] = item
					}
				}
				if snap, ok := legacy[choice.RecipeID]; ok {
					missing, expiring = snap.Missing, snap.ExpiringUsed
				}
			}
			if missing == nil {
				missing = []planning.SuggestedFood{}
			}
			if expiring == nil {
				expiring = []planning.SuggestedFood{}
			}
			out.Items = append(out.Items, Item{Recipe: recipe, Reason: choice.Reason, Missing: missing, ExpiringUsed: expiring})
		}
		return nil
	})
	if err != nil {
		return Job{}, err
	}
	return out, nil
}
func (s *Service) Cleanup(ctx context.Context) error {
	return s.db.Tx(ctx, func(tx pgx.Tx) error {
		now := s.db.Clock.Now()
		if _, err := tx.Exec(ctx, "DELETE FROM mealplan.ai_jobs WHERE expires_at<=$1", now); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, "DELETE FROM mealplan.ai_daily_quotas WHERE day<$1", now.UTC().Format("2006-01-02"))
		return err
	})
}
func (s *Service) PurgeUser(ctx context.Context, tx pgx.Tx, user string) error {
	if _, err := tx.Exec(ctx, "DELETE FROM mealplan.ai_jobs WHERE requested_by=$1", user); err != nil {
		return err
	}
	_, err := tx.Exec(ctx, "DELETE FROM mealplan.ai_daily_quotas WHERE user_id=$1", user)
	return err
}
func (s *Service) PurgeSpace(ctx context.Context, tx pgx.Tx, sid string) error {
	_, err := tx.Exec(ctx, "DELETE FROM mealplan.ai_jobs WHERE space_id=$1", sid)
	return err
}

package mealai

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"strings"
	"time"

	"dicho/internal/modules/knowledge"
	"dicho/internal/modules/planning"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
	"github.com/riverqueue/river"
)

type work struct {
	user, sid, status, token string
	in                       Input
	expires                  time.Time
	attempt                  int
	final                    bool
}

func (s *Service) Handle(ctx context.Context, event platform.Event) error {
	if event.Event != "ai.suggest" {
		return platform.Invalid("Loại tác vụ AI không hợp lệ")
	}
	var payload struct {
		ID string `json:"jobId"`
	}
	if err := json.Unmarshal(event.Payload, &payload); err != nil || !validID(payload.ID) {
		return platform.Invalid("Tác vụ AI không hợp lệ")
	}
	final := event.MaxAttempts > 0 && event.Attempt >= event.MaxAttempts
	err := s.process(ctx, payload.ID, final)
	if final && err != nil {
		var snooze *river.JobSnoozeError
		if !errors.As(err, &snooze) {
			return river.JobSnooze(time.Minute)
		}
	}
	return err
}
func (s *Service) process(ctx context.Context, id string, final bool) error {
	w := work{final: final}
	var raw []byte
	err := s.db.Pool.QueryRow(ctx, "SELECT requested_by::text,space_id::text,status,expires_at,input FROM mealplan.ai_jobs WHERE id=$1", id).Scan(&w.user, &w.sid, &w.status, &w.expires, &raw)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil
	}
	if err != nil {
		return err
	}
	if w.status != "pending" {
		return nil
	}
	if !s.db.Clock.Now().Before(w.expires) {
		return s.fail(ctx, id, "", "expired")
	}
	if err = json.Unmarshal(raw, &w.in); err != nil {
		return s.fail(ctx, id, "", "invalid_request")
	}
	claimed := false
	err = s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, w.sid, w.user); err != nil {
			return err
		}
		var lease *time.Time
		if err := tx.QueryRow(ctx, "SELECT status,attempts,lease_until,expires_at FROM mealplan.ai_jobs WHERE id=$1 FOR UPDATE", id).Scan(&w.status, &w.attempt, &lease, &w.expires); err != nil {
			return err
		}
		if w.status != "pending" {
			return nil
		}
		if !s.db.Clock.Now().Before(w.expires) {
			return nil
		}
		if lease != nil && s.db.Clock.Now().Before(*lease) {
			return river.JobSnooze(lease.Sub(s.db.Clock.Now()))
		}
		if w.attempt >= 2 {
			return nil
		}
		w.token = platform.ID()
		w.attempt++
		if _, err := tx.Exec(ctx, "UPDATE mealplan.ai_jobs SET attempts=$2,attempt_token=$3,lease_until=$4 WHERE id=$1", id, w.attempt, w.token, s.db.Clock.Now().Add(time.Minute)); err != nil {
			return err
		}
		claimed = true
		return nil
	})
	if err != nil {
		if authorizationFailure(err) {
			return s.fail(ctx, id, "", "access_revoked")
		}
		return err
	}
	if !claimed {
		if w.status == "pending" && !s.db.Clock.Now().Before(w.expires) {
			return s.fail(ctx, id, "", "expired")
		}
		if w.status == "pending" && w.attempt >= 2 {
			return s.fail(ctx, id, "", "provider_unavailable")
		}
		return nil
	}
	if s.provider == nil || s.planner == nil {
		return s.providerFailure(ctx, id, w, ErrUnavailable)
	}
	// Always rank from the widest permitted candidate pool so the provider can
	// apply preferences, budget and expiring hints; Prompt.Limit still bounds
	// how many recipes the provider may return.
	input := w.in.plannerInput()
	input.Limit = 0
	input.IncludeIngredientNames = true
	input.IncludePantry = true
	input.IncludeNearMatches = true
	local, err := s.planner.Suggest(ctx, w.user, w.sid, input)
	if err != nil {
		if authorizationFailure(err) {
			return s.fail(ctx, id, w.token, "access_revoked")
		}
		var e *platform.Error
		if errors.As(err, &e) && (e.Status == 400 || e.Status == 422) {
			return s.fail(ctx, id, w.token, "invalid_request")
		}
		return s.providerFailure(ctx, id, w, ErrUnavailable)
	}
	recent, err := s.recentCandidates(ctx, w)
	if err != nil {
		return s.providerFailure(ctx, id, w, ErrUnavailable)
	}
	// OpenAI's existing strict response schema remains the ranking-only contract.
	_, canDraft := s.provider.(*gemini)
	pantry := local.Pantry
	if canDraft {
		pantry = slices.DeleteFunc(slices.Clone(pantry), func(p planning.PantryIngredient) bool { return p.UnitID == "" })
	}
	prompt := Prompt{Pantry: pantry, AllowDraft: canDraft && w.in.Preferences != "" && len(pantry) > 0, Preferences: w.in.Preferences, BudgetPerServing: w.in.BudgetPerServing, Date: w.in.Date, MealSlot: w.in.MealSlot, Servings: w.in.Servings, Limit: w.in.Limit, Candidates: []Candidate{}}
	details := make(map[string]storedChoice)
	for _, item := range rankCandidates(local.Items, w.in.Preferences, recent) {
		key := fmt.Sprintf("r%02d", len(prompt.Candidates)+1)
		c := Candidate{Key: key, Recent: recent[item.Recipe.ID], Name: item.Recipe.Name, Ingredients: item.IngredientNames, CookMinutes: item.Recipe.CookMinutes, Coverage: item.R, Missing: []string{}, Expiring: []string{}}
		if cost := item.Recipe.EstimatedCost; cost != nil {
			c.Cost = &CostFact{PerServing: cost.PerServing, Total: cost.Total, PricedLines: cost.PricedLines, TotalLines: cost.TotalLines}
		}
		for _, food := range item.Missing {
			c.Missing = append(c.Missing, food.Name)
		}
		for _, food := range item.ExpiringUsed {
			c.Expiring = append(c.Expiring, food.Name)
		}
		prompt.Candidates = append(prompt.Candidates, c)
		details[key] = storedChoice{RecipeID: item.Recipe.ID, Missing: item.Missing, ExpiringUsed: item.ExpiringUsed}
	}
	saved := []storedChoice{}
	if prompt.choiceCount() > 0 {
		if s.guidance != nil {
			prompt.Guidance = s.guidance.Guidance(ctx, guidanceQuery(w.in, prompt.Candidates), 3)
		}
		callCtx, cancel := context.WithTimeout(ctx, 20*time.Second)
		if !s.db.Clock.Now().Before(w.expires) {
			cancel()
			return s.fail(ctx, id, w.token, "expired")
		}
		choices, callErr := s.provider.Recommend(callCtx, prompt)
		cancel()
		if callErr != nil {
			return s.providerFailure(ctx, id, w, callErr)
		}
		if ValidateChoices(prompt, choices) != nil {
			return s.fail(ctx, id, w.token, "invalid_response")
		}
		for _, choice := range choices {
			if choice.Draft != nil {
				draft := planning.RecipeInput{Name: strings.TrimSpace(choice.Draft.Name), Servings: w.in.Servings, MealSlot: w.in.MealSlot, CookMinutes: choice.Draft.CookMinutes, Steps: choice.Draft.Steps}
				for _, line := range choice.Draft.Ingredients {
					for _, item := range pantry {
						if item.Key == line.Key {
							draft.Ingredients = append(draft.Ingredients, planning.IngredientInput{FoodID: item.FoodID, UnitID: item.UnitID, Quantity: line.Quantity})
							break
						}
					}
				}
				saved = append(saved, storedChoice{Draft: &draft, Reason: choice.Reason})
				continue
			}
			meta := details[choice.Key]
			saved = append(saved, storedChoice{RecipeID: meta.RecipeID, Reason: choice.Reason, Missing: meta.Missing, ExpiringUsed: meta.ExpiringUsed})
		}
	}
	err = s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, w.sid, w.user); err != nil {
			return err
		}
		var status string
		var token *string
		var expires time.Time
		if err := tx.QueryRow(ctx, "SELECT status,attempt_token::text,expires_at FROM mealplan.ai_jobs WHERE id=$1 FOR UPDATE", id).Scan(&status, &token, &expires); err != nil {
			return err
		}
		if status != "pending" || token == nil || *token != w.token {
			return nil
		}
		if !s.db.Clock.Now().Before(expires) {
			return platform.NotFound()
		}
		data, err := json.Marshal(saved)
		if err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, "UPDATE mealplan.ai_jobs SET status='ready',result=$2,error_code='',completed_at=$3,attempt_token=NULL,lease_until=NULL WHERE id=$1", id, data, s.db.Clock.Now()); err != nil {
			return err
		}
		return s.db.Enqueue(ctx, tx, "notification", "ai.completed:"+id, map[string]string{"userId": w.user, "title": "Gợi ý món ăn đã sẵn sàng", "body": "Mở gợi ý để xem các món phù hợp với nguyên liệu của bạn.", "type": "activity", "spaceId": w.sid, "entityId": id}, s.db.Clock.Now())
	})
	if authorizationFailure(err) {
		code := "access_revoked"
		if !s.db.Clock.Now().Before(w.expires) {
			code = "expired"
		}
		return s.fail(ctx, id, w.token, code)
	}
	if err != nil {
		return s.providerFailure(ctx, id, w, ErrUnavailable)
	}
	return nil
}

func (s *Service) recentCandidates(ctx context.Context, w work) (map[string]bool, error) {
	rows, err := s.db.Pool.Query(ctx, `SELECT result FROM mealplan.ai_jobs
	  WHERE space_id=$1 AND requested_by=$2 AND status='ready' AND expires_at>$3
	  ORDER BY completed_at DESC NULLS LAST,id DESC LIMIT 3`, w.sid, w.user, s.db.Clock.Now())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	recent := map[string]bool{}
	for rows.Next() {
		var raw []byte
		if err := rows.Scan(&raw); err != nil {
			return nil, err
		}
		var saved []storedChoice
		if err := json.Unmarshal(raw, &saved); err != nil {
			return nil, err
		}
		for _, choice := range saved {
			if choice.RecipeID != "" {
				recent[choice.RecipeID] = true
			}
		}
	}
	return recent, rows.Err()
}

func rankCandidates(items []planning.SuggestedRecipe, preferences string, recent map[string]bool) []planning.SuggestedRecipe {
	type ranked struct {
		item  planning.SuggestedRecipe
		score float64
		foods map[string]bool
	}
	seen := map[string]bool{}
	var pool []ranked
	request := " " + strings.Join(knowledge.Tokens(preferences), " ") + " "
	for _, item := range items {
		name := strings.Join(knowledge.Tokens(item.Recipe.Name), " ")
		if seen[name] {
			continue
		}
		seen[name] = true
		r := ranked{item: item, score: item.Score, foods: map[string]bool{}}
		for _, ingredient := range item.Recipe.Ingredients {
			r.foods[ingredient.FoodID] = true
		}
		for _, ingredient := range item.IngredientNames {
			term := strings.Join(knowledge.Tokens(ingredient), " ")
			if term != "" && strings.Contains(request, " "+term+" ") {
				r.score += 0.24
			}
		}
		if name != "" && strings.Contains(request, " "+name+" ") {
			r.score += 0.6
		}
		if preferences != "" && len(item.Missing) > 0 && len(item.Missing) <= 4 {
			r.score += 0.02 * float64(min(6, len(item.IngredientNames)))
		}
		if recent[item.Recipe.ID] {
			r.score -= 0.20
		}
		pool = append(pool, r)
	}
	selected := []planning.SuggestedRecipe{}
	chosen := []ranked{}
	for len(pool) > 0 && len(selected) < 10 {
		best, bestScore := 0, -1e9
		for i, r := range pool {
			var overlap float64
			for _, prev := range chosen {
				shared := 0
				for id := range r.foods {
					if prev.foods[id] {
						shared++
					}
				}
				union := len(r.foods) + len(prev.foods) - shared
				if union > 0 {
					overlap = max(overlap, float64(shared)/float64(union))
				}
			}
			if score := r.score - 0.18*overlap; score > bestScore {
				best, bestScore = i, score
			}
		}
		selected = append(selected, pool[best].item)
		chosen = append(chosen, pool[best])
		pool = slices.Delete(pool, best, best+1)
	}
	return selected
}

func guidanceQuery(in Input, candidates []Candidate) string {
	parts := []string{}
	switch in.MealSlot {
	case "breakfast":
		parts = append(parts, "bữa sáng")
	case "lunch":
		parts = append(parts, "bữa trưa")
	case "dinner":
		parts = append(parts, "bữa tối")
	}
	for _, candidate := range candidates {
		parts = append(parts, candidate.Name)
		parts = append(parts, candidate.Missing...)
		parts = append(parts, candidate.Expiring...)
	}
	text := strings.Join(parts, " ")
	runes := []rune(text)
	if len(runes) > 200 {
		text = string(runes[:200])
	}
	return text
}

func authorizationFailure(err error) bool {
	var e *platform.Error
	return errors.Is(err, pgx.ErrNoRows) || (errors.As(err, &e) && (e.Status == 401 || e.Status == 403 || e.Status == 404))
}
func (s *Service) fail(ctx context.Context, id, token, code string) error {
	cleanup, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	_, err := s.db.Pool.Exec(cleanup, "UPDATE mealplan.ai_jobs SET status='failed',result='[]',error_code=$3,completed_at=$4,attempt_token=NULL,lease_until=NULL WHERE id=$1 AND status='pending' AND ($2='' OR attempt_token=nullif($2,'')::uuid)", id, token, code, s.db.Clock.Now())
	return err
}
func (s *Service) providerFailure(ctx context.Context, id string, w work, cause error) error {
	code := "provider_unavailable"
	if errors.Is(cause, ErrRejected) {
		code = "provider_rejected"
	} else if errors.Is(cause, ErrInvalidResponse) {
		code = "invalid_response"
	}
	if code != "provider_unavailable" || w.attempt >= 2 || w.final {
		return s.fail(ctx, id, w.token, code)
	}
	cleanup, cancel := context.WithTimeout(context.WithoutCancel(ctx), 5*time.Second)
	defer cancel()
	_, err := s.db.Pool.Exec(cleanup, "UPDATE mealplan.ai_jobs SET error_code=$3,attempt_token=NULL,lease_until=NULL WHERE id=$1 AND status='pending' AND attempt_token=$2", id, w.token, code)
	if err != nil {
		return err
	}
	return ErrUnavailable
}

package planning

import (
	"context"
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"encoding/json"
	"fmt"
	"github.com/jackc/pgx/v5"
	"math"
	"sort"
	"time"
)

type SuggestionInput struct {
	Date                   string
	MealSlot               string
	Servings, Limit        int
	ExpiringOnly           bool
	IncludeNearMatches     bool
	IncludeIngredientNames bool
	IncludePantry          bool
}
type SuggestedFood struct {
	FoodID   string `json:"foodId"`
	Name     string `json:"name"`
	DaysLeft int    `json:"daysLeft,omitempty"`
}
type SuggestedRecipe struct {
	Recipe          Recipe          `json:"recipe"`
	Score           float64         `json:"score"`
	R               float64         `json:"r"`
	E               float64         `json:"e"`
	F               float64         `json:"f"`
	Missing         []SuggestedFood `json:"missing"`
	ExpiringUsed    []SuggestedFood `json:"expiringUsed"`
	IngredientNames []string        `json:"-"`
}
type SuggestionMeta struct {
	Fallback string  `json:"fallback"`
	Theta    float64 `json:"theta"`
}
type PantryIngredient struct {
	Key      string          `json:"key"`
	FoodID   string          `json:"-"`
	UnitID   string          `json:"-"`
	Name     string          `json:"name"`
	Quantity kernel.Quantity `json:"quantity"`
	Unit     string          `json:"unit"`
	DaysLeft int             `json:"daysLeft"`
}

type SuggestionResult struct {
	Pantry []PantryIngredient `json:"-"`
	Items  []SuggestedRecipe  `json:"items"`
	Meta   SuggestionMeta     `json:"meta"`
}

func (s *Service) Suggest(ctx context.Context, user, sid string, in SuggestionInput) (SuggestionResult, error) {
	out := SuggestionResult{Items: []SuggestedRecipe{}, Meta: SuggestionMeta{Fallback: "none"}}
	err := s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.RequireMember(ctx, tx, sid, user); err != nil {
			return err
		}
		h, err := s.horizon(ctx, tx)
		if err != nil {
			return err
		}
		on := s.db.Today()
		if in.Date != "" {
			on, err = parseDate(in.Date)
			if err != nil {
				return err
			}
		}
		if err = validateMealDate(s.db.Today(), on, h); err != nil {
			return err
		}
		if in.MealSlot != "" && in.MealSlot != "breakfast" && in.MealSlot != "lunch" && in.MealSlot != "dinner" {
			return platform.Invalid("Bữa ăn không hợp lệ")
		}
		if in.Servings == 0 {
			if err = tx.QueryRow(ctx, "SELECT count(*) FROM household.space_members WHERE space_id=$1", sid).Scan(&in.Servings); err != nil {
				return err
			}
		}
		if in.Servings < 1 || in.Servings > 20 {
			return platform.Invalid("Khẩu phần từ 1–20")
		}
		var maxResults int
		var theta float64
		var weightData []byte
		var reminder int
		if err = tx.QueryRow(ctx, "SELECT (SELECT (value#>>'{}')::int FROM admin.system_configs WHERE key='suggest.maxResults'),(SELECT (value#>>'{}')::float8 FROM admin.system_configs WHERE key='suggest.theta'),(SELECT value FROM admin.system_configs WHERE key='suggest.weights'),COALESCE((SELECT reminder_days FROM identity.user_settings WHERE user_id=$1),(SELECT (value#>>'{}')::int FROM admin.system_configs WHERE key='reminder.defaultDays'))", user).Scan(&maxResults, &theta, &weightData, &reminder); err != nil {
			return err
		}
		if in.Limit == 0 {
			in.Limit = maxResults
		}
		if in.Limit < 1 || in.Limit > maxResults {
			return platform.Invalid("Giới hạn gợi ý không hợp lệ")
		}
		var weights struct{ R, E, F float64 }
		if err = json.Unmarshal(weightData, &weights); err != nil {
			return err
		}
		out.Meta.Theta = theta
		if s.stock == nil {
			return platform.Err(503, 5003, "Dịch vụ tồn kho chưa sẵn sàng")
		}
		stocks, err := s.stock.Available(ctx, tx, sid, on)
		if err != nil {
			return err
		}
		if in.IncludePantry {
			out.Pantry, err = suggestionPantry(ctx, tx, stocks, on)
			if err != nil {
				return err
			}
		}
		supply := []Supply{}
		for _, stock := range stocks {
			supply = append(supply, Supply{FoodID: stock.FoodID, Dimension: stock.Dimension, Quantity: stock.Quantity, ExpiresOn: stock.ExpiresOn})
		}
		all, err := s.suggestionCandidates(ctx, tx, sid, user, in.MealSlot)
		if err != nil {
			return err
		}
		eligible := []SuggestedRecipe{}
		fallback := []SuggestedRecipe{}
		for _, c := range all {
			r := c.Recipe
			for i := range r.Ingredients {
				scaledQty, err := scaled(r.Ingredients[i].Quantity, in.Servings, r.Servings)
				if err != nil {
					return err
				}
				r.Ingredients[i].Quantity = scaledQty
			}
			demands := []Demand{}
			item := SuggestedRecipe{Recipe: r, Missing: []SuggestedFood{}, ExpiringUsed: []SuggestedFood{}}
			costLines := make([]costLine, 0, len(c.Needs))
			for _, need := range c.Needs {
				amount, err := scaled(need.Quantity, in.Servings, r.Servings)
				if err != nil {
					return err
				}
				need.Quantity = amount
				demands = append(demands, Demand{FoodID: need.FoodID, UnitID: need.UnitID, Dimension: need.Dimension, Quantity: need.Quantity, Optional: need.Optional, On: on})
				name := need.Name
				if len(item.IngredientNames) < 30 {
					item.IngredientNames = append(item.IngredientNames, name)
				}
				costLines = append(costLines, costLine{Name: name, Dimension: need.Dimension, BaseQuantity: baseQuantity(amount, 1)})
				var available kernel.Quantity
				var soonest time.Time
				for _, stock := range stocks {
					if stock.FoodID == need.FoodID && stock.Dimension == need.Dimension {
						available += stock.Quantity
						if soonest.IsZero() || stock.ExpiresOn.Before(soonest) {
							soonest = stock.ExpiresOn
						}
					}
				}
				if !need.Optional && available < need.Quantity {
					item.Missing = append(item.Missing, SuggestedFood{FoodID: need.FoodID, Name: name})
				}
				if !soonest.IsZero() {
					days := int(dateUTC(soonest).Sub(dateUTC(on)).Hours() / 24)
					if days >= 0 && days <= reminder {
						item.ExpiringUsed = append(item.ExpiringUsed, SuggestedFood{FoodID: need.FoodID, Name: name, DaysLeft: days})
					}
				}
			}
			item.Recipe.EstimatedCost = estimateCost(costLines, in.Servings)
			score, err := Score(demands, supply, on, reminder, c.Favorite, Weights{weights.R, weights.E, weights.F})
			if err != nil {
				return err
			}
			item.R, item.E, item.F, item.Score = score.R, score.E, score.F, score.S
			if len(stocks) == 0 {
				if r.Kind == "template" {
					eligible = append(eligible, item)
				}
				continue
			}
			if in.ExpiringOnly && len(item.ExpiringUsed) == 0 {
				continue
			}
			fallback = append(fallback, item)
			if item.R >= theta {
				eligible = append(eligible, item)
			}
		}
		less := func(a, b SuggestedRecipe) bool {
			if a.Score != b.Score {
				return a.Score > b.Score
			}
			if a.Recipe.Name != b.Recipe.Name {
				return a.Recipe.Name < b.Recipe.Name
			}
			return a.Recipe.ID < b.Recipe.ID
		}
		sort.Slice(eligible, func(i, j int) bool { return less(eligible[i], eligible[j]) })
		if len(stocks) == 0 {
			out.Meta.Fallback = "empty_pantry"
		} else if in.IncludeNearMatches {
			sort.Slice(fallback, func(i, j int) bool { return less(fallback[i], fallback[j]) })
			eligible = fallback
		} else if len(eligible) == 0 {
			out.Meta.Fallback = "below_threshold"
			sort.Slice(fallback, func(i, j int) bool {
				if fallback[i].R != fallback[j].R {
					return fallback[i].R > fallback[j].R
				}
				return less(fallback[i], fallback[j])
			})
			eligible = fallback
			if len(eligible) > 3 {
				eligible = eligible[:3]
			}
		}
		if !in.IncludeNearMatches && !in.IncludePantry && len(eligible) > in.Limit {
			eligible = eligible[:in.Limit]
		}
		out.Items = eligible
		return nil
	})
	return out, err
}

// suggestionPantry batches names and aggregates the same availability snapshot used for scoring.
func suggestionPantry(ctx context.Context, tx pgx.Tx, stocks []platform.Stock, on time.Time) ([]PantryIngredient, error) {
	ids := []string{}
	for _, stock := range stocks {
		ids = append(ids, stock.FoodID)
	}
	if len(ids) == 0 {
		return []PantryIngredient{}, nil
	}
	rows, err := tx.Query(ctx, "SELECT id::text,name FROM catalog.foods WHERE id::text=ANY($1)", ids)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	names := map[string]string{}
	for rows.Next() {
		var id, name string
		if err := rows.Scan(&id, &name); err != nil {
			return nil, err
		}
		names[id] = name
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	baseUnits := map[string]string{}
	unitRows, err := tx.Query(ctx, "SELECT dimension,id::text FROM catalog.units WHERE is_base AND active")
	if err != nil {
		return nil, err
	}
	defer unitRows.Close()
	for unitRows.Next() {
		var dim, id string
		if err := unitRows.Scan(&dim, &id); err != nil {
			return nil, err
		}
		baseUnits[dim] = id
	}
	if err := unitRows.Err(); err != nil {
		return nil, err
	}
	pantry := aggregateSuggestionPantry(stocks, names, on)
	for i := range pantry {
		pantry[i].Key = fmt.Sprintf("p%02d", i+1)
		pantry[i].UnitID = baseUnits[map[string]string{"g": "mass", "ml": "volume", "cái": "count"}[pantry[i].Unit]]
	}
	return pantry, nil
}

func aggregateSuggestionPantry(stocks []platform.Stock, names map[string]string, on time.Time) []PantryIngredient {
	units := map[string]string{"mass": "g", "volume": "ml", "count": "cái"}
	type key struct{ food, unit string }
	grouped := map[key]PantryIngredient{}
	for _, stock := range stocks {
		name, unit := names[stock.FoodID], units[stock.Dimension]
		days := int(dateUTC(stock.ExpiresOn).Sub(dateUTC(on)).Hours() / 24)
		if name == "" || unit == "" || stock.Quantity <= 0 || days < 0 {
			continue
		}
		k := key{stock.FoodID, unit}
		item, exists := grouped[k]
		if !exists {
			item = PantryIngredient{FoodID: stock.FoodID, Name: name, Unit: unit, DaysLeft: days}
		}
		if int64(stock.Quantity) > math.MaxInt64-int64(item.Quantity) {
			continue
		}
		item.Quantity += stock.Quantity
		item.DaysLeft = min(days, item.DaysLeft)
		grouped[k] = item
	}
	out := make([]PantryIngredient, 0, len(grouped))
	for _, item := range grouped {
		out = append(out, item)
	}
	sort.Slice(out, func(i, j int) bool {
		a, b := out[i], out[j]
		if a.DaysLeft != b.DaysLeft {
			return a.DaysLeft < b.DaysLeft
		}
		if a.Name != b.Name {
			return a.Name < b.Name
		}
		if a.Unit != b.Unit {
			return a.Unit < b.Unit
		}
		return a.Quantity > b.Quantity
	})
	return out[:min(60, len(out))]
}

type suggestionNeed struct {
	FoodID    string          `json:"foodId"`
	UnitID    string          `json:"unitId"`
	Dimension string          `json:"dimension"`
	Name      string          `json:"name"`
	Quantity  kernel.Quantity `json:"quantity"`
	Optional  bool            `json:"optional"`
}
type suggestionCandidate struct {
	Recipe   Recipe           `json:"recipe"`
	Needs    []suggestionNeed `json:"needs"`
	Favorite bool             `json:"favorite"`
}

func (s *Service) suggestionCandidates(ctx context.Context, tx pgx.Tx, sid, user, slot string) ([]suggestionCandidate, error) {
	rows, err := tx.Query(ctx, `SELECT jsonb_build_object('recipe',jsonb_build_object('id',r.id::text,'name',r.name,'servings',r.servings,'kind',r.kind,'status',r.status,'mealSlot',r.meal_slot,'cookMinutes',r.cook_minutes,'steps',r.steps,'notes',r.notes,'imageObjectId',r.image_object_id::text,'version',r.version,'ingredients',jsonb_agg(jsonb_build_object('foodId',i.food_id::text,'unitId',i.unit_id::text,'quantity',i.quantity,'optional',i.optional) ORDER BY i.food_id)), 'favorite',EXISTS(SELECT 1 FROM recipe.favorite_recipes f WHERE f.user_id=$2 AND f.recipe_id=r.id), 'needs',jsonb_agg(jsonb_build_object('foodId',i.food_id::text,'unitId',i.unit_id::text,'dimension',i.dimension,'name',food.name,'quantity',i.quantity*i.unit_factor,'optional',i.optional) ORDER BY i.food_id)) FROM recipe.recipes r JOIN recipe.recipe_ingredients i ON i.recipe_id=r.id JOIN catalog.foods food ON food.id=i.food_id WHERE r.deleted_at IS NULL AND r.status='published' AND (r.space_id=$1 OR r.kind='template') AND ($3='' OR r.meal_slot='' OR r.meal_slot=$3) GROUP BY r.id ORDER BY r.id`, sid, user, slot)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []suggestionCandidate{}
	for rows.Next() {
		var b []byte
		if err = rows.Scan(&b); err != nil {
			return nil, err
		}
		var c suggestionCandidate
		if err = json.Unmarshal(b, &c); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

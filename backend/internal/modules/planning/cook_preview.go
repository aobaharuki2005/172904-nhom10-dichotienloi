package planning

import (
	"context"
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
	"math"
	"net/http"
	"strconv"
)

type CookPreview struct {
	Meal     Meal                       `json:"meal"`
	Servings int                        `json:"servings"`
	Lines    []platform.CookPreviewLine `json:"lines"`
}

func (s *Service) previewCookHTTP(w http.ResponseWriter, r *http.Request) error {
	servings := 0
	if values, present := r.URL.Query()["servings"]; present {
		var err error
		servings, err = strconv.Atoi(values[0])
		if err != nil || len(values) != 1 || servings < 1 || servings > 20 {
			return platform.Invalid("Khẩu phần từ 1–20")
		}
	}
	out, err := s.previewCook(r.Context(), platform.Current(r).UserID, r.PathValue("sid"), r.PathValue("mealId"), servings)
	if err != nil {
		return err
	}
	platform.Write(w, 200, out)
	return nil
}

func (s *Service) previewCook(ctx context.Context, user, sid, id string, servings int) (CookPreview, error) {
	var out CookPreview
	if !validCookUUID(id) {
		return out, platform.Invalid("Mã món ăn không hợp lệ")
	}
	err := s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, sid, user); err != nil {
			return err
		}
		meal, err := readMeal(ctx, tx, sid, id, false)
		if err != nil {
			return err
		}
		if meal.Status == "cooked" {
			return platform.Rule("Món đã nấu")
		}
		today := s.db.Today()
		actualServings, err := cookServings(meal, today, servings)
		if err != nil {
			return err
		}
		stock, ok := s.stock.(platform.CookPreviewStockPort)
		if !ok {
			return platform.Err(503, 5003, "Dịch vụ tồn kho chưa sẵn sàng")
		}
		ingredients, err := s.Ingredients(ctx, tx, sid, *meal.RecipeID, kernel.Quantity(int64(actualServings)*kernel.Scale))
		if err != nil {
			return err
		}
		ingredients, err = groupPreviewIngredients(ingredients)
		if err != nil {
			return err
		}
		lines, err := stock.PreviewCookStock(ctx, tx, sid, today, ingredients)
		if err != nil {
			return err
		}
		out = CookPreview{Meal: meal, Servings: actualServings, Lines: lines}
		return nil
	})
	return out, err
}

func groupPreviewIngredients(ingredients []platform.Ingredient) ([]platform.Ingredient, error) {
	type ingredientKey struct {
		food, dimension string
		optional        bool
	}
	grouped := make([]platform.Ingredient, 0, len(ingredients))
	positions := make(map[ingredientKey]int, len(ingredients))
	for _, ingredient := range ingredients {
		key := ingredientKey{ingredient.FoodID, ingredient.Dimension, ingredient.Optional}
		if position, exists := positions[key]; exists {
			if int64(grouped[position].Quantity) > math.MaxInt64-int64(ingredient.Quantity) {
				return nil, platform.Invalid("Lượng vượt giới hạn")
			}
			grouped[position].Quantity += ingredient.Quantity
		} else {
			positions[key] = len(grouped)
			grouped = append(grouped, ingredient)
		}
	}
	return grouped, nil
}

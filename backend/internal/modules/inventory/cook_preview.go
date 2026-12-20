package inventory

import (
	"context"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
	"time"
)

func (s *Service) PreviewCookStock(ctx context.Context, tx pgx.Tx, sid string, today time.Time, ingredients []platform.Ingredient) ([]platform.CookPreviewLine, error) {
	foods := make([]string, 0, len(ingredients))
	for _, ingredient := range ingredients {
		foods = append(foods, ingredient.FoodID)
	}
	rows, err := tx.Query(ctx, `SELECT f.id::text,f.name,COALESCE(l.id::text,''),COALESCE(l.dimension,''),
		COALESCE(l.expires_on,DATE '1970-01-01'),COALESCE(l.base_remaining,0)::text
		FROM catalog.foods f LEFT JOIN pantry.food_lots l ON l.food_id=f.id AND l.space_id=$1
		AND l.lifecycle='active' AND l.deleted_at IS NULL AND l.base_remaining>0
		WHERE f.id=ANY($2::uuid[]) AND (f.scope='global' OR f.owner_space_id=$1)
		ORDER BY l.expires_on,l.id`, sid, foods)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	type ingredientStock struct{ food, dimension string }
	lots := map[ingredientStock][]AllocationLot{}
	names := map[string]string{}
	expiryByLot := map[string]string{}
	for rows.Next() {
		var lot AllocationLot
		var key ingredientStock
		var name string
		if err := rows.Scan(&key.food, &name, &lot.ID, &key.dimension, &lot.ExpiresOn, &lot.Available); err != nil {
			return nil, err
		}
		names[key.food] = name
		if lot.ID == "" {
			continue
		}
		lots[key] = append(lots[key], lot)
		expiryByLot[lot.ID] = lot.ExpiresOn.Format("2006-01-02")
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	lines := make([]platform.CookPreviewLine, 0, len(ingredients))
	for _, ingredient := range ingredients {
		name, ok := names[ingredient.FoodID]
		if !ok {
			return nil, platform.NotFound()
		}
		line := platform.CookPreviewLine{
			FoodID: ingredient.FoodID, Name: name, UnitID: ingredient.UnitID, Dimension: ingredient.Dimension,
			Optional: ingredient.Optional, RequiredQuantity: ingredient.Quantity,
			Deductions: []platform.CookPreviewLot{}, ExpiredLots: []platform.CookPreviewLot{},
		}
		candidates := lots[ingredientStock{ingredient.FoodID, ingredient.Dimension}]
		for _, lot := range candidates {
			if lot.ExpiresOn.Before(today) {
				line.ExpiredLots = append(line.ExpiredLots, platform.CookPreviewLot{LotID: lot.ID, ExpiresOn: expiryByLot[lot.ID], Quantity: lot.Available})
			}
		}
		if !ingredient.Optional {
			allocations, short := fefoStrategy{}.Plan(candidates, ingredient.Quantity, today)
			line.ShortQuantity = short
			for _, allocation := range allocations {
				line.Deductions = append(line.Deductions, platform.CookPreviewLot{LotID: allocation.LotID, ExpiresOn: expiryByLot[allocation.LotID], Quantity: allocation.Quantity})
			}
		}
		lines = append(lines, line)
	}
	return lines, nil
}

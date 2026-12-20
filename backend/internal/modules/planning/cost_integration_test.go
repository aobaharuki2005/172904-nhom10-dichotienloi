//go:build integration

package planning

import (
	"context"
	"dicho/internal/modules/inventory"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
	"testing"
)

func TestRecipeCostScalesWithServingsAndReportsPartialPricing(t *testing.T) {
	s, db, user, sid, unit, food := setupPlanning(t)
	ctx := context.Background()
	private := platform.ID()
	if _, err := db.Pool.Exec(ctx, "INSERT INTO catalog.foods(id,name,category_id,default_unit_id,scope,owner_space_id) VALUES($1,'Gia vị bí mật','00000000-0000-7000-8000-000000000001','00000000-0000-7000-8000-000000000011','space',$2)", private, sid); err != nil {
		t.Fatal(err)
	}
	recipe, err := s.CreateRecipe(ctx, user, sid, RecipeInput{Name: "Canh cà rốt", Servings: 2, Ingredients: []IngredientInput{
		{FoodID: food, UnitID: unit, Quantity: qty("0.2")},
		{FoodID: private, UnitID: "00000000-0000-7000-8000-000000000011", Quantity: qty("5")},
	}})
	if err != nil {
		t.Fatal(err)
	}
	if recipe.EstimatedCost == nil || recipe.EstimatedCost.Total != 5000 || recipe.EstimatedCost.PerServing != 2500 || recipe.EstimatedCost.PricedLines != 1 || recipe.EstimatedCost.TotalLines != 2 || recipe.EstimatedCost.Source != costSource {
		t.Fatalf("base cost %+v", recipe.EstimatedCost)
	}
	got, err := s.GetRecipe(ctx, user, sid, recipe.ID, 4)
	if err != nil {
		t.Fatal(err)
	}
	scaled := map[string]any{}
	for _, line := range got.Ingredients {
		scaled[line.FoodID] = line.Quantity
	}
	if len(scaled) != 2 || scaled[food] != qty("0.4") || scaled[private] != qty("10") {
		t.Fatalf("scaled ingredients %+v", got.Ingredients)
	}
	if got.EstimatedCost == nil || got.EstimatedCost.Total != 10000 || got.EstimatedCost.PerServing != 2500 || got.EstimatedCost.PricedLines != 1 || got.EstimatedCost.TotalLines != 2 {
		t.Fatalf("scaled cost %+v", got.EstimatedCost)
	}
}

func TestSuggestionsCarryCostAndIngredientFacts(t *testing.T) {
	s, db, user, sid, unit, food := setupPlanning(t)
	ctx := context.Background()
	inv := inventory.New(db, s.catalog)
	s.stock = inv
	recipe, err := s.CreateRecipe(ctx, user, sid, RecipeInput{Name: "Canh cà rốt", Servings: 2, Ingredients: []IngredientInput{{FoodID: food, UnitID: unit, Quantity: qty("0.2")}}})
	if err != nil {
		t.Fatal(err)
	}
	if err = db.Tx(ctx, func(tx pgx.Tx) error {
		_, err := inv.AddLots(ctx, tx, sid, user, []platform.StockInput{{FoodID: food, UnitID: unit, Quantity: qty("0.5"), PurchasedOn: db.Today(), ExpiresOn: db.Today().AddDate(0, 0, 2), Location: "chill"}})
		return err
	}); err != nil {
		t.Fatal(err)
	}
	got, err := s.Suggest(ctx, user, sid, SuggestionInput{Servings: 4, Limit: 10})
	if err != nil {
		t.Fatal(err)
	}
	if len(got.Items) != 1 || got.Items[0].Recipe.ID != recipe.ID {
		t.Fatalf("suggestions %+v", got)
	}
	item := got.Items[0]
	if len(item.IngredientNames) != 1 || item.IngredientNames[0] != "Cà rốt" {
		t.Fatalf("ingredient facts %+v", item.IngredientNames)
	}
	if item.Recipe.EstimatedCost == nil || item.Recipe.EstimatedCost.Total != 10000 || item.Recipe.EstimatedCost.PerServing != 2500 || item.Recipe.EstimatedCost.PricedLines != 1 || item.Recipe.EstimatedCost.TotalLines != 1 {
		t.Fatalf("suggestion cost %+v", item.Recipe.EstimatedCost)
	}
}

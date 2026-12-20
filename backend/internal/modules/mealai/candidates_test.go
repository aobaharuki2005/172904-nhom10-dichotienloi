package mealai

import (
	"fmt"
	"testing"

	"dicho/internal/modules/planning"
)

func TestRecommendationCandidatesIncludesRecipesThatNeedShopping(t *testing.T) {
	var items []planning.SuggestedRecipe
	for i := range 12 {
		name := fmt.Sprintf("recipe-%d", i)
		items = append(items, planning.SuggestedRecipe{
			Recipe: planning.Recipe{ID: name, Name: name},
		})
	}
	complex := planning.SuggestedRecipe{
		Recipe:          planning.Recipe{ID: "bun-rieu", Name: "Bún riêu cua"},
		IngredientNames: []string{"Bún", "Cua", "Cà chua", "Đậu phụ", "Giấm", "Hành tím"},
		Missing:         []planning.SuggestedFood{{Name: "Cua"}, {Name: "Bún"}},
	}
	items = append(items, complex)
	for _, tc := range []struct {
		name        string
		preferences bool
		wantComplex bool
	}{
		{"pantry only", false, false},
		{"with meal preferences", true, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got := rankCandidates(items, map[bool]string{true: "mua them"}[tc.preferences], nil)
			if len(got) != 10 {
				t.Fatalf("expected ten candidates led by the best pantry match, got %+v", got)
			}
			found := false
			for _, item := range got {
				found = found || item.Recipe.ID == complex.Recipe.ID
			}
			if found != tc.wantComplex {
				t.Fatalf("complex recipe present = %t, want %t", found, tc.wantComplex)
			}
		})
	}
}

func TestRankCandidatesPrefersRequestedIngredientAndRecentAlternatives(t *testing.T) {
	items := []planning.SuggestedRecipe{
		{Recipe: planning.Recipe{ID: "old", Name: "Canh rau cải"}, Score: .8},
		{Recipe: planning.Recipe{ID: "fresh", Name: "Trứng hấp"}, Score: .72},
		{Recipe: planning.Recipe{ID: "fish", Name: "Cá hấp"}, Score: .55, IngredientNames: []string{"Cá lóc"}},
	}
	if got := rankCandidates(items, "", map[string]bool{"old": true}); got[0].Recipe.ID != "fresh" {
		t.Fatalf("first = %s", got[0].Recipe.ID)
	}
	if got := rankCandidates(items, "Tận dụng ca loc", nil); got[0].Recipe.ID != "old" || got[1].Recipe.ID != "fish" {
		t.Fatalf("accent-insensitive ingredient match did not improve ranking: %+v", got)
	}
}

func TestGeneratedRecipeUsesOnlyAvailablePantryAmounts(t *testing.T) {
	prompt := Prompt{AllowDraft: true, Pantry: []planning.PantryIngredient{
		{Key: "p01", FoodID: "food-a", Name: "Cà chua", Unit: "g", Quantity: 100_000_000},
	}}
	draft := RecipeDraft{Name: "Cà chua áp chảo", CookMinutes: 8, Steps: []string{"Rửa cà chua.", "Áp chảo hai mặt."}, Ingredients: []DraftIngredient{{Key: "p01", Quantity: 80_000_000}}}
	if !validDraft(prompt, &draft) {
		t.Fatal("valid draft rejected")
	}
	draft.Ingredients[0].Quantity = 110_000_000
	if validDraft(prompt, &draft) {
		t.Fatal("draft exceeded stock")
	}
	draft.Ingredients[0] = DraftIngredient{Key: "p99", Quantity: 80_000_000}
	if validDraft(prompt, &draft) {
		t.Fatal("unknown ingredient accepted")
	}
}

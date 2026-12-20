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
			got := recommendationCandidates(items, tc.preferences)
			if len(got) != 10 || got[0].Recipe.ID != items[0].Recipe.ID {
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

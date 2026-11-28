//go:build integration

package inventory

import (
	"context"
	"encoding/json"
	"net/http"
	"testing"
)

func TestDiscardReturnsRoundedWasteCostAndDistinguishesMissingPrice(t *testing.T) {
	f := setup(t)
	for _, tc := range []struct {
		name, discard, remaining, wantCost string
		purchaseCost                       *int64
	}{
		{name: "priced", discard: "0.25", remaining: "0.75", wantCost: "5001", purchaseCost: new(int64(20002))},
		{name: "zero priced", discard: "1", remaining: "0", wantCost: "0", purchaseCost: new(int64(0))},
		{name: "unpriced", discard: "0.25", remaining: "0.75", wantCost: "null"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			ctx := context.Background()
			lot, err := f.s.CreateLot(ctx, f.sid, f.uid, LotInput{
				FoodID: f.food, UnitID: "00000000-0000-7000-8000-000000000012", Quantity: qty("1"),
				StorageLocation: "chill", PurchasedOn: "2026-11-09", ExpiresOn: "2026-11-12",
			})
			if err != nil {
				t.Fatal(err)
			}
			if _, err := f.db.Pool.Exec(ctx, `UPDATE pantry.food_lots SET total_cost=$2 WHERE id=$1`, lot.ID, tc.purchaseCost); err != nil {
				t.Fatal(err)
			}
			path := "/it4788/v1/spaces/" + f.sid + "/lots/" + lot.ID + "/discard"
			w := api(t, f, http.MethodPost, path, `{"quantity":"`+tc.discard+`","reason":"spoiled"}`, f.uid, "")
			var body struct {
				Data struct {
					Remaining json.Number     `json:"remainingQuantity"`
					WasteCost json.RawMessage `json:"estimatedWasteCost"`
				} `json:"data"`
			}
			if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil || w.Code != http.StatusOK {
				t.Fatalf("discard: %d %s, decode: %v", w.Code, w.Body, err)
			}
			if body.Data.Remaining.String() != tc.remaining || string(body.Data.WasteCost) != tc.wantCost {
				t.Fatalf("discard result: %s, want remaining %s and estimated waste cost %s", w.Body, tc.remaining, tc.wantCost)
			}
		})
	}
}

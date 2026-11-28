//go:build integration

package planning

import (
	"context"
	"dicho/internal/modules/inventory"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
	"net/http"
	"testing"
)

func TestCookPreviewAllocatesPerLotWithoutPersistingAndMatchesConfirmation(t *testing.T) {
	f := cookContractSetup(t, "0.5", "0.5")
	ctx := context.Background()
	inv := f.s.stock.(*inventory.Service)
	firstID := "00000000-0000-7000-8000-000000000101"
	nextID := "00000000-0000-7000-8000-000000000102"
	today := f.db.Today()
	err := f.db.Tx(ctx, func(tx pgx.Tx) error {
		_, err := inv.AddLots(ctx, tx, f.sid, f.user, []platform.StockInput{
			{ID: nextID, FoodID: f.first, UnitID: f.unit, Quantity: qty("0.15"), PurchasedOn: today, ExpiresOn: today, Location: "chill"},
			{ID: firstID, FoodID: f.first, UnitID: f.unit, Quantity: qty("0.15"), PurchasedOn: today, ExpiresOn: today, Location: "chill"},
		})
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	f.s.Register(mux)
	actor := platform.Principal{UserID: f.user}
	mealPath := "/it4788/v1/spaces/" + f.sid + "/meals/" + f.meal.ID
	status, data := cookPreviewRequest(t, mux, actor, mealPath+"/cook-preview?servings=2")
	if status != http.StatusOK {
		t.Fatalf("preview status=%d data=%+v", status, data)
	}
	meal := data["meal"].(map[string]any)
	if meal["id"] != f.meal.ID || meal["status"] != "planned" || meal["version"] != float64(1) || data["servings"] != float64(2) {
		t.Fatalf("preview returned the wrong meal snapshot: %+v", data)
	}
	line := cookPreviewLineFor(t, data, f.first)
	if line["name"] != "Cà rốt" || line["unitId"] != "00000000-0000-7000-8000-000000000011" || line["dimension"] != "mass" || line["requiredQuantity"] != float64(200) || line["shortQuantity"] != float64(0) || line["optional"] != false {
		t.Fatalf("unexpected preview quantities: %+v", line)
	}
	entries := line["deductions"].([]any)
	if len(entries) != 2 {
		t.Fatalf("expected two lots, got %+v", entries)
	}
	for i, want := range []struct {
		id       string
		quantity float64
	}{{firstID, 150}, {nextID, 50}} {
		entry := entries[i].(map[string]any)
		if entry["lotId"] != want.id || entry["quantity"] != want.quantity || entry["expiresOn"] != today.Format("2006-01-02") {
			t.Fatalf("preview deduction %d = %+v", i, entry)
		}
	}
	var remaining string
	var movements int
	if err := f.db.Pool.QueryRow(ctx, `SELECT remaining_qty::text,(SELECT count(*) FROM pantry.stock_movements WHERE meal_id=$2) FROM pantry.food_lots WHERE id=$1`, firstID, f.meal.ID).Scan(&remaining, &movements); err != nil {
		t.Fatal(err)
	}
	if remaining != "0.15" || movements != 0 {
		t.Fatalf("preview persisted: remaining %q, movements %d", remaining, movements)
	}
	status, body := planningRequest(t, mux, actor, "POST", mealPath+"/cook", CookInput{Servings: 2}, "1")
	if status != http.StatusOK {
		t.Fatalf("confirmation after preview status=%d body=%+v", status, body)
	}
	deductions := body["data"].(map[string]any)["deductions"].([]any)
	want := map[string]float64{firstID: 150, nextID: 50, f.lots[1]: 400}
	if len(deductions) != len(want) {
		t.Fatalf("unexpected confirm deductions: %+v", deductions)
	}
	for _, row := range deductions {
		deduction := row.(map[string]any)
		id := deduction["lotId"].(string)
		if deduction["quantity"] != want[id] {
			t.Fatalf("confirmation differed from preview: %+v", deductions)
		}
		delete(want, id)
	}
	status, _ = cookPreviewRequest(t, mux, actor, mealPath+"/cook-preview")
	if status != http.StatusUnprocessableEntity {
		t.Fatalf("preview accepted an already-cooked meal: %d", status)
	}
}

func TestCookPreviewReturnsShortageAndExpiredChoicesOnlyToMembers(t *testing.T) {
	f := cookContractSetup(t, "0.06", "0.5")
	ctx := context.Background()
	yesterday := f.db.Today().AddDate(0, 0, -1)
	err := f.db.Tx(ctx, func(tx pgx.Tx) error {
		_, err := tx.Exec(ctx, `UPDATE pantry.food_lots SET purchased_on=$2,expires_on=$2 WHERE id=$1`, f.lots[1], yesterday.Format("2006-01-02"))
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	f.s.Register(mux)
	path := "/it4788/v1/spaces/" + f.sid + "/meals/" + f.meal.ID + "/cook-preview"
	actor := platform.Principal{UserID: f.user}
	status, data := cookPreviewRequest(t, mux, actor, path)
	if status != http.StatusOK {
		t.Fatalf("preview status=%d data=%+v", status, data)
	}
	partial := cookPreviewLineFor(t, data, f.first)
	partialDeductions := partial["deductions"].([]any)
	if partial["requiredQuantity"] != float64(100) || partial["shortQuantity"] != float64(40) || len(partialDeductions) != 1 || partialDeductions[0].(map[string]any)["quantity"] != float64(60) {
		t.Fatalf("preview lost partial allocation: %+v", partial)
	}
	expired := cookPreviewLineFor(t, data, f.second)
	expiredLots := expired["expiredLots"].([]any)
	if expired["requiredQuantity"] != float64(200) || expired["shortQuantity"] != float64(200) || len(expired["deductions"].([]any)) != 0 || len(expiredLots) != 1 {
		t.Fatalf("preview counted an expired lot toward allocation: %+v", expired)
	}
	lot := expiredLots[0].(map[string]any)
	if lot["lotId"] != f.lots[1] || lot["quantity"] != float64(500) || lot["expiresOn"] != yesterday.Format("2006-01-02") {
		t.Fatalf("unexpected expired option: %+v", lot)
	}
	for _, query := range []string{"?servings=0", "?servings=21", "?servings=x", "?servings=1&servings=2"} {
		status, _ = cookPreviewRequest(t, mux, actor, path+query)
		if status != http.StatusBadRequest {
			t.Fatalf("accepted invalid servings %q: %d", query, status)
		}
	}
	status, _ = cookPreviewRequest(t, mux, platform.Principal{UserID: platform.ID()}, path)
	if status != http.StatusNotFound {
		t.Fatalf("preview exposed stock outside the space: %d", status)
	}
}

func TestCookPreviewSharesStockAcrossIngredientsDuringCatalogMerge(t *testing.T) {
	f := cookContractSetup(t, "0.25", "0.5")
	if _, err := f.db.Pool.Exec(context.Background(), `UPDATE catalog.foods SET status='inactive',merged_into=$2 WHERE id=$1`, f.second, f.first); err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	f.s.Register(mux)
	actor := platform.Principal{UserID: f.user}
	mealPath := "/it4788/v1/spaces/" + f.sid + "/meals/" + f.meal.ID
	status, data := cookPreviewRequest(t, mux, actor, mealPath+"/cook-preview")
	if status != http.StatusOK {
		t.Fatalf("preview status=%d data=%+v", status, data)
	}
	lines := data["lines"].([]any)
	if len(lines) != 1 {
		t.Fatalf("expected one canonical ingredient, got %+v", lines)
	}
	line := lines[0].(map[string]any)
	deductions := line["deductions"].([]any)
	if line["foodId"] != f.first || line["requiredQuantity"] != float64(300) || line["shortQuantity"] != float64(50) || len(deductions) != 1 || deductions[0].(map[string]any)["quantity"] != float64(250) {
		t.Fatalf("raw duplicate ingredients disagreed with shared stock: %+v", line)
	}
	status, _ = planningRequest(t, mux, actor, "POST", mealPath+"/cook", CookInput{}, "1")
	if status != http.StatusConflict {
		t.Fatalf("M06 ignored the shared shortage: %d", status)
	}
}

func cookPreviewRequest(t *testing.T, mux http.Handler, actor platform.Principal, path string) (int, map[string]any) {
	t.Helper()
	status, body := planningRequest(t, mux, actor, "GET", path, nil, "")
	data, _ := body["data"].(map[string]any)
	return status, data
}

func cookPreviewLineFor(t *testing.T, data map[string]any, food string) map[string]any {
	t.Helper()
	for _, v := range data["lines"].([]any) {
		line := v.(map[string]any)
		if line["foodId"] == food {
			return line
		}
	}
	t.Fatalf("missing preview line for %s: %+v", food, data)
	return nil
}

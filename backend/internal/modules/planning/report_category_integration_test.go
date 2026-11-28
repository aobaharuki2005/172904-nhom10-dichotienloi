//go:build integration

package planning

import (
	"context"
	"dicho/internal/modules/inventory"
	"dicho/internal/platform"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5"
)

func TestConsumptionReportCategoryFiltersBothPeriods(t *testing.T) {
	service, db, user, sid, unit, carrot := setupPlanning(t)
	ctx := context.Background()
	const vegetableCategory = "00000000-0000-7000-8000-000000000001"
	const grainCategory = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"
	const emptyCategory = "00000000-0000-7000-8000-000000000002"
	grain := platform.ID()
	today := db.Today()
	previous := today.AddDate(0, 0, -1)
	stock := inventory.New(db, service.catalog)
	vegetableCost, grainCost := int64(12000), int64(8000)
	if err := db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "INSERT INTO catalog.food_categories(id,name) VALUES($1,'Ngũ cốc')", grainCategory); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, "INSERT INTO catalog.foods(id,name,category_id,default_unit_id) VALUES($1,'Gạo',$2,$3)", grain, grainCategory, unit); err != nil {
			return err
		}
		lots, err := stock.AddLots(ctx, tx, sid, user, []platform.StockInput{
			{FoodID: carrot, UnitID: unit, Quantity: qty("1"), PurchasedOn: previous, ExpiresOn: today.AddDate(0, 0, 3), Location: "chill", TotalCost: &vegetableCost},
			{FoodID: grain, UnitID: unit, Quantity: qty("1"), PurchasedOn: previous, ExpiresOn: today.AddDate(0, 0, 3), Location: "chill", TotalCost: &grainCost},
		})
		if err != nil {
			return err
		}
		for _, movement := range []struct {
			lot       int
			food      string
			quantity  string
			dayOffset int
		}{{0, carrot, "100", -1}, {0, carrot, "200", 0}, {1, grain, "300", -1}, {1, grain, "500", 0}} {
			at := today.AddDate(0, 0, movement.dayOffset)
			if _, err := tx.Exec(ctx, `INSERT INTO pantry.stock_movements(id,space_id,lot_id,food_id,kind,quantity,actor_id,occurred_at)
				VALUES($1,$2,$3,$4,'consume',$5,$6,$7)`, platform.ID(), sid, lots[movement.lot], movement.food, movement.quantity, user, at); err != nil {
				return err
			}
		}
		for _, dayOffset := range []int{0, -1} {
			at := today.AddDate(0, 0, dayOffset)
			if _, err := tx.Exec(ctx, `INSERT INTO mealplan.meal_entries(id,space_id,name,meal_date,meal_slot,servings,status,cooked_at,actual_servings,created_by)
				VALUES($1,$2,'Canh',$3,'lunch',1,'cooked',$4,1,$5)`, platform.ID(), sid, at.Format("2006-01-02"), at, user); err != nil {
				return err
			}
		}
		return nil
	}); err != nil {
		t.Fatal(err)
	}

	mux := http.NewServeMux()
	service.RegisterReports(mux)
	date := today.Format("2006-01-02")
	path := "/it4788/v1/spaces/" + sid + "/reports/consumption?from=" + date + "&to=" + date
	queryReport := func(category string) ReportResult {
		t.Helper()
		req := httptest.NewRequest(http.MethodGet, path+category, nil)
		req = req.WithContext(platform.WithPrincipal(req.Context(), platform.Principal{UserID: user}))
		response := httptest.NewRecorder()
		mux.ServeHTTP(response, req)
		if response.Code != http.StatusOK {
			t.Fatalf("report HTTP %d: %s", response.Code, response.Body)
		}
		var body struct{ Data ReportResult }
		if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
			t.Fatal(err)
		}
		return body.Data
	}

	filtered := queryReport("&categoryId=" + vegetableCategory)
	if filtered.Empty || filtered.TotalCost != 2400 || filtered.Quantities["mass"] != qty("200") || filtered.Lots != 1 ||
		filtered.Previous.TotalCost != 1200 || filtered.Previous.Quantities["mass"] != qty("100") || filtered.Previous.Lots != 1 ||
		filtered.Change.TotalCost != 1200 || filtered.Change.Quantities["mass"] != qty("100") {
		t.Fatalf("filtered current and previous movement totals: %+v", filtered)
	}
	if len(filtered.Series) != 1 || filtered.Series[0].TotalCost != 2400 ||
		len(filtered.Categories) != 1 || filtered.Categories[0].CategoryID != vegetableCategory ||
		len(filtered.TopFoods) != 1 || filtered.TopFoods[0].FoodID != carrot {
		t.Fatalf("filtered aggregates: %+v", filtered)
	}
	if filtered.CookedMeals != 1 || filtered.Previous.CookedMeals != 1 || filtered.Change.CookedMeals != 0 {
		t.Fatalf("cooked meal counts must remain period-wide: %+v", filtered)
	}

	unfiltered := queryReport("")
	if unfiltered.TotalCost != 6400 || unfiltered.Previous.TotalCost != 3600 || unfiltered.Lots != 2 {
		t.Fatalf("unfiltered report regression: %+v", unfiltered)
	}
	uppercase := queryReport("&categoryId=" + strings.ToUpper(grainCategory))
	if uppercase.TotalCost != 4000 || uppercase.Previous.TotalCost != 2400 {
		t.Fatalf("uppercase UUID filter: %+v", uppercase)
	}
	empty := queryReport("&categoryId=" + emptyCategory)
	if !empty.Empty || empty.TotalCost != 0 || empty.Previous.TotalCost != 0 ||
		empty.Series == nil || len(empty.Series) != 0 || empty.TopFoods == nil || len(empty.TopFoods) != 0 {
		t.Fatalf("empty category must return empty data: %+v", empty)
	}

	status, _ := callPlanning(t, mux, platform.ID(), http.MethodGet, path+"&categoryId="+vegetableCategory, nil)
	if status != http.StatusNotFound {
		t.Fatalf("outsider filtered report HTTP %d", status)
	}
}

func TestConsumptionReportCategoryRejectsInvalidQuery(t *testing.T) {
	service, _, user, sid, _, _ := setupPlanning(t)
	mux := http.NewServeMux()
	service.RegisterReports(mux)
	path := "/it4788/v1/spaces/" + sid + "/reports/consumption?"
	category := platform.ID()
	for _, query := range []string{
		"categoryId=invalid",
		"categoryId=",
		"categoryId=%ZZ",
		"categoryId=" + category + "&categoryId=" + category,
	} {
		t.Run(query, func(t *testing.T) {
			status, body := callPlanning(t, mux, user, http.MethodGet, path+query, nil)
			if status != http.StatusBadRequest || body["code"] != float64(2002) {
				t.Fatalf("invalid filter HTTP %d %+v", status, body)
			}
		})
	}
}

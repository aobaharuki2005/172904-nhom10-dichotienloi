//go:build integration

package inventory

import (
	"context"
	"dicho/internal/platform"
	"encoding/json"
	"net/http"
	"net/url"
	"testing"
)

func TestPantrySummaryGroupsByFoodAndDimensionBeforePagination(t *testing.T) {
	f := setup(t)
	ctx := context.Background()
	otherFood := platform.ID()
	if _, err := f.db.Pool.Exec(ctx, `INSERT INTO catalog.foods(id,name,category_id,scope,default_unit_id,status) VALUES($1,'Apple','00000000-0000-7000-8000-000000000001','global',$2,'active')`, otherFood, f.unit); err != nil {
		t.Fatal(err)
	}
	for _, row := range []struct{ food, unit, quantity, location, expiry, intake string }{
		{f.food, f.unit, "200", "freezer", "2026-11-10", "2026-11-08T12:00:00Z"},
		{f.food, "00000000-0000-7000-8000-000000000012", "0.3", "chill", "2026-11-12", "2026-11-08T09:00:00Z"},
		{f.food, "00000000-0000-7000-8000-000000000015", "0.25", "chill", "2026-11-15", "2026-11-09T00:00:00Z"},
		{otherFood, f.unit, "30", "chill", "2026-11-11", "2026-11-07T12:00:00Z"},
	} {
		lot, err := f.s.CreateLot(ctx, f.sid, f.uid, LotInput{
			FoodID: row.food, UnitID: row.unit, Quantity: qty(row.quantity), StorageLocation: row.location,
			PurchasedOn: "2026-11-07", ExpiresOn: row.expiry,
		})
		if err != nil {
			t.Fatal(err)
		}
		if _, err := f.db.Pool.Exec(ctx, `UPDATE pantry.food_lots SET created_at=$2::text::timestamptz WHERE id=$1`, lot.ID, row.intake); err != nil {
			t.Fatal(err)
		}
	}
	path := "/it4788/v1/spaces/" + f.sid + "/lots/summary"
	first, groups := readInventoryPage(t, api(t, f, http.MethodGet, path+"?limit=1", "", f.uid, ""), "groups")
	if len(groups) != 1 || first.Meta.NextCursor == "" {
		t.Fatalf("expected one group and a next cursor, got %+v, %q", groups, first.Meta.NextCursor)
	}
	g := groups[0]
	if g["foodId"] != f.food || g["dimension"] != "mass" || g["baseQuantity"] != 500.0 || g["lotCount"] != 2.0 || g["nearestExpiresOn"] != "2026-11-10" || g["expiryState"] != "expiring" || g["latestIntakeAt"] != "2026-11-08T12:00:00Z" {
		t.Fatalf("wrong mass aggregate: %+v", g)
	}
	if locations, ok := g["locations"].([]any); !ok || len(locations) != 2 || locations[0] != "chill" || locations[1] != "freezer" {
		t.Fatalf("wrong group locations: %+v", g["locations"])
	}
	var facets map[string]map[string]int
	if err := json.Unmarshal(first.Data["facets"], &facets); err != nil || facets["location"]["chill"] != 3 || facets["location"]["freezer"] != 1 || facets["expiryState"]["expiring"] != 3 || facets["expiryState"]["fresh"] != 1 {
		t.Fatalf("facets must count all filtered lots: %+v %v", facets, err)
	}
	page, rest := readInventoryPage(t, api(t, f, http.MethodGet, path+"?cursor="+url.QueryEscape(first.Meta.NextCursor), "", f.uid, ""), "groups")
	if page.Meta.NextCursor != "" || len(rest) != 2 || rest[0]["foodId"] != otherFood || rest[1]["foodId"] != f.food || rest[1]["dimension"] != "volume" || rest[1]["baseQuantity"] != 250.0 {
		t.Fatalf("remaining groups lost sort or combined dimensions: %+v, %q", rest, page.Meta.NextCursor)
	}
	for _, tc := range []struct{ sort, firstFood, firstDimension string }{
		{"name", otherFood, "mass"}, {"intake", f.food, "volume"},
	} {
		query := "?sort=" + tc.sort
		first, ordered := readInventoryPage(t, api(t, f, http.MethodGet, path+query+"&limit=1", "", f.uid, ""), "groups")
		if len(ordered) != 1 || ordered[0]["foodId"] != tc.firstFood || ordered[0]["dimension"] != tc.firstDimension || first.Meta.NextCursor == "" {
			t.Fatalf("sort %q first group: %+v", tc.sort, ordered)
		}
		page, rest := readInventoryPage(t, api(t, f, http.MethodGet, path+query+"&cursor="+url.QueryEscape(first.Meta.NextCursor), "", f.uid, ""), "groups")
		if len(rest) != 2 || rest[0]["foodId"] != f.food || rest[0]["dimension"] != "mass" || page.Meta.NextCursor != "" {
			t.Fatalf("sort %q remaining groups: %+v, %q", tc.sort, rest, page.Meta.NextCursor)
		}
	}
	_, chosen := readInventoryPage(t, api(t, f, http.MethodGet, path+"?location=chill&foodId="+f.food+"&dimension=mass", "", f.uid, ""), "groups")
	if len(chosen) != 1 || chosen[0]["baseQuantity"] != 300.0 || chosen[0]["lotCount"] != 1.0 {
		t.Fatalf("group must be scoped to selected food, dimension and location: %+v", chosen)
	}
	if w := api(t, f, http.MethodGet, path+"?sort=name&cursor="+url.QueryEscape(first.Meta.NextCursor), "", f.uid, ""); w.Code != http.StatusBadRequest {
		t.Fatalf("cursor reused with another sort: %d %s", w.Code, w.Body)
	}
	if w := api(t, f, http.MethodGet, path, "", f.other, ""); w.Code != http.StatusNotFound {
		t.Fatalf("nonmember read group: %d %s", w.Code, w.Body)
	}
}

func TestPantryLotDetailFiltersAndKeepsExpiryOrderAcrossPages(t *testing.T) {
	f := setup(t)
	f.stock(t, "3", "2026-11-12")
	firstLot := f.stock(t, "1", "2026-11-10")
	secondLot := f.stock(t, "2", "2026-11-11")
	path := "/it4788/v1/spaces/" + f.sid + "/lots/expiring"
	query := "?sort=expiry&foodId=" + f.food + "&dimension=mass&limit=1"
	page, rows := readInventoryPage(t, api(t, f, http.MethodGet, path+query, "", f.uid, ""), "lots")
	if len(rows) != 1 || rows[0]["id"] != firstLot.ID || page.Meta.NextCursor == "" {
		t.Fatalf("expiry sorted first page %+v, cursor %q", rows, page.Meta.NextCursor)
	}
	_, rows = readInventoryPage(t, api(t, f, http.MethodGet, path+query+"&cursor="+url.QueryEscape(page.Meta.NextCursor), "", f.uid, ""), "lots")
	if len(rows) != 1 || rows[0]["id"] != secondLot.ID {
		t.Fatalf("expiry sorted second page %+v", rows)
	}
	_, rows = readInventoryPage(t, api(t, f, http.MethodGet, path+"?foodId="+platform.ID()+"&dimension=mass", "", f.uid, ""), "lots")
	if len(rows) != 0 {
		t.Fatalf("wrong food filter: %+v", rows)
	}
	_, rows = readInventoryPage(t, api(t, f, http.MethodGet, path+"?foodId="+f.food+"&dimension=volume", "", f.uid, ""), "lots")
	if len(rows) != 0 {
		t.Fatalf("wrong dimension filter: %+v", rows)
	}
	for _, query := range []string{"?foodId=invalid", "?dimension=mixed", "?sort=expiry&sort=expiry"} {
		if w := api(t, f, http.MethodGet, path+query, "", f.uid, ""); w.Code != http.StatusBadRequest {
			t.Fatalf("invalid query %q: %d %s", query, w.Code, w.Body)
		}
	}
}

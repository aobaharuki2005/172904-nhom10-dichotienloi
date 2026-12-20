package inventory

import (
	"dicho/internal/platform"
	"reflect"
	"testing"
)

func TestAllocationFactoryPicksStrategyFromRequest(t *testing.T) {
	for _, tc := range []struct {
		name string
		line platform.Consumption
		want AllocationStrategy
	}{
		{"no lot", platform.Consumption{}, fefoStrategy{}},
		{"one lot", platform.Consumption{LotID: "a"}, singleLotStrategy{lotID: "a"}},
		{"lot list", platform.Consumption{LotIDs: []string{"a", "b"}}, selectedLotsStrategy{}},
	} {
		if got := newAllocationStrategy(tc.line); !reflect.DeepEqual(got, tc.want) {
			t.Fatalf("%s: %#v", tc.name, got)
		}
	}
}

func TestAllocationStrategiesOnSameStock(t *testing.T) {
	today := day("2026-11-09")
	lots := []AllocationLot{
		{ID: "late", ExpiresOn: day("2026-11-12"), Available: qty("1")},
		{ID: "expired", ExpiresOn: day("2026-11-08"), Available: qty("1")},
		{ID: "soon", ExpiresOn: day("2026-11-10"), Available: qty("1")},
		{ID: "empty", ExpiresOn: day("2026-11-09")},
	}
	for _, tc := range []struct {
		name     string
		strategy AllocationStrategy
		needed   string
		want     []Allocation
	}{
		{"fefo skips expired", fefoStrategy{}, "1.5", []Allocation{{"soon", qty("1")}, {"late", qty("0.5")}}},
		{"single lot may be expired", singleLotStrategy{"expired"}, "1", []Allocation{{"expired", qty("1")}}},
		{"selected lots include expired", selectedLotsStrategy{}, "2.5", []Allocation{{"expired", qty("1")}, {"soon", qty("1")}, {"late", qty("0.5")}}},
	} {
		got, err := tc.strategy.Allocate(lots, qty(tc.needed), today)
		if err != nil || !reflect.DeepEqual(got, tc.want) {
			t.Fatalf("%s: %v %v", tc.name, got, err)
		}
	}
	for _, strategy := range []AllocationStrategy{fefoStrategy{}, singleLotStrategy{"soon"}, singleLotStrategy{"missing"}, selectedLotsStrategy{}} {
		got, err := strategy.Allocate(lots, qty("9"), today)
		if got != nil {
			t.Fatalf("%T returned a partial allocation: %v", strategy, got)
		}
		wantError(t, err, 422, 2003, "Số lượng vượt lượng còn lại")
	}
}

func TestFEFOPlanReportsShortage(t *testing.T) {
	lots := []AllocationLot{{ID: "a", ExpiresOn: day("2026-11-10"), Available: qty("1")}}
	got, short := fefoStrategy{}.Plan(lots, qty("3"), day("2026-11-09"))
	if len(got) != 1 || got[0].Quantity != qty("1") || short != qty("2") {
		t.Fatalf("plan: %v short=%v", got, short)
	}
}

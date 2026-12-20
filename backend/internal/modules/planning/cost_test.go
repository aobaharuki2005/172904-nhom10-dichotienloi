package planning

import (
	"testing"

	"dicho/internal/kernel"
)

func TestPricePerBaseUnitConvertsReferencePrices(t *testing.T) {
	cases := []struct {
		name, dimension string
		want            float64
		ok              bool
	}{
		{"gạo", "mass", 25, true},        // 25.000 ₫/kg -> 25 ₫/g
		{" Gạo   Tẻ ", "mass", 0, false}, // not in table; names are exact after normalisation
		{"nước mắm", "volume", 60, true}, // 60.000 ₫/l -> 60 ₫/ml
		{"trứng gà", "count", 4000, true},
		{"gạo", "volume", 0, false},
		{"nước mắm", "count", 0, false},
		{"trứng gà", "mass", 0, false},
		{"không có trong bảng", "mass", 0, false},
	}
	for _, tc := range cases {
		got, ok := pricePerBaseUnit(tc.name, tc.dimension)
		if ok != tc.ok || got != tc.want {
			t.Errorf("pricePerBaseUnit(%q,%q)=(%v,%v), want (%v,%v)", tc.name, tc.dimension, got, ok, tc.want, tc.ok)
		}
	}
}

func TestNormalizeFoodName(t *testing.T) {
	if got := normalizeFoodName("  Thịt   BA CHỈ "); got != "thịt ba chỉ" {
		t.Fatalf("normalizeFoodName = %q", got)
	}
}

func TestEstimateCostAggregatesPricedLinesOnly(t *testing.T) {
	lines := []costLine{
		{Name: "gạo", Dimension: "mass", BaseQuantity: 400},       // 400 g * 25 = 10.000
		{Name: "trứng gà", Dimension: "count", BaseQuantity: 2},   // 2 * 4.000 = 8.000
		{Name: "nước mắm", Dimension: "volume", BaseQuantity: 30}, // 30 ml * 60 = 1.800
		{Name: "gia vị bí mật", Dimension: "mass", BaseQuantity: 5},
	}
	got := estimateCost(lines, 4)
	if got == nil {
		t.Fatal("expected estimate")
	}
	if got.Total != 19800 || got.PerServing != 4950 || got.PricedLines != 3 || got.TotalLines != 4 || got.Source != costSource {
		t.Fatalf("unexpected estimate %+v", got)
	}
}

func TestEstimateCostRoundsHalfAwayFromZeroAndSkipsEmptyLines(t *testing.T) {
	lines := []costLine{
		{Name: "trứng gà", Dimension: "count", BaseQuantity: 1},
		{Name: "gạo", Dimension: "mass", BaseQuantity: 0},
	}
	got := estimateCost(lines, 3)
	if got == nil {
		t.Fatal("expected estimate")
	}
	if got.Total != 4000 || got.PerServing != 1333 || got.PricedLines != 1 || got.TotalLines != 2 {
		t.Fatalf("unexpected estimate %+v", got)
	}
}

func TestEstimateCostReturnsNilWhenNothingCanBePriced(t *testing.T) {
	cases := []struct {
		name     string
		lines    []costLine
		servings int
	}{
		{"no lines", nil, 2},
		{"no servings", []costLine{{Name: "gạo", Dimension: "mass", BaseQuantity: 100}}, 0},
		{"unknown foods", []costLine{{Name: "gia vị bí mật", Dimension: "mass", BaseQuantity: 100}}, 2},
		{"dimension mismatch", []costLine{{Name: "gạo", Dimension: "volume", BaseQuantity: 100}}, 2},
		{"zero quantity", []costLine{{Name: "gạo", Dimension: "mass", BaseQuantity: 0}}, 2},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			if got := estimateCost(tc.lines, tc.servings); got != nil {
				t.Fatalf("got %+v, want nil", got)
			}
		})
	}
}

func TestBaseQuantityConvertsFixedPointToBaseUnit(t *testing.T) {
	q, err := kernel.ParseQuantity("250")
	if err != nil {
		t.Fatal(err)
	}
	if got := baseQuantity(q, 1); got != 250 {
		t.Fatalf("baseQuantity = %v", got)
	}
}

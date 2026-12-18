package planning

import (
	"dicho/internal/kernel"
	"testing"
)

func TestScaledRoundsToNearestFixedPointUnit(t *testing.T) {
	qty := func(s string) kernel.Quantity {
		t.Helper()
		q, err := kernel.ParseQuantity(s)
		if err != nil {
			t.Fatal(err)
		}
		return q
	}
	cases := []struct {
		in         string
		num, denom int
		want       string
	}{
		{"200", 2, 3, "133.333333"},
		{"100", 1, 3, "33.333333"},
		{"100", 2, 3, "66.666667"},
		{"100", 1, 6, "16.666667"},
		{"0.01", 1, 20, "0.0005"},
		{"250", 3, 2, "375"},
		{"1", 2, 1, "2"},
	}
	for _, tc := range cases {
		got, err := scaled(qty(tc.in), tc.num, tc.denom)
		if err != nil {
			t.Fatalf("scaled(%s,%d,%d): %v", tc.in, tc.num, tc.denom, err)
		}
		if got.String() != tc.want {
			t.Fatalf("scaled(%s,%d,%d)=%s want %s", tc.in, tc.num, tc.denom, got, tc.want)
		}
	}
	for _, args := range [][3]any{{qty("1"), 0, 2}, {qty("1"), 2, 0}, {qty("1"), -1, 2}} {
		if _, err := scaled(args[0].(kernel.Quantity), args[1].(int), args[2].(int)); err == nil {
			t.Fatalf("invalid scaling accepted: %v", args)
		}
	}
}

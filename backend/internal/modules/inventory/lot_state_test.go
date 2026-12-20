package inventory

import "testing"

func TestLotStateTransitions(t *testing.T) {
	for _, tc := range []struct {
		from             string
		inStock          bool
		adjustedToZero   string
		adjustedPositive string
	}{
		{"active", true, "consumed", "active"},
		{"consumed", false, "consumed", "active"},
		{"discarded", false, "consumed", "active"},
	} {
		state := lotStateOf(tc.from)
		if state.Name() != tc.from || state.InStock() != tc.inStock {
			t.Fatalf("%s: name=%s inStock=%v", tc.from, state.Name(), state.InStock())
		}
		if got := state.AfterRemainingChanged(0).Name(); got != tc.adjustedToZero {
			t.Fatalf("%s adjusted to zero: %s", tc.from, got)
		}
		if got := state.AfterRemainingChanged(qty("1")).Name(); got != tc.adjustedPositive {
			t.Fatalf("%s adjusted to one: %s", tc.from, got)
		}
	}
}

func TestLotDiscard(t *testing.T) {
	lot := sampleLot()
	if err := lot.Discard(qty("0.4")); err != nil || lot.RemainingQty != qty("0.6") || lot.Lifecycle != "active" {
		t.Fatalf("partial discard: %v %+v", err, lot)
	}
	if err := lot.Discard(qty("0.6")); err != nil || lot.RemainingQty != 0 || lot.Lifecycle != "discarded" {
		t.Fatalf("full discard: %v %+v", err, lot)
	}
}

func TestLotDiscardRejectsExcessAndClosedLots(t *testing.T) {
	const message = "Lượng loại bỏ vượt lượng còn lại"
	lot := sampleLot()
	wantError(t, lot.Discard(qty("1.01")), 422, 2003, message)
	if lot.RemainingQty != qty("1") || lot.Lifecycle != "active" {
		t.Fatal("rejected discard mutated the lot")
	}
	for _, lifecycle := range []string{"consumed", "discarded"} {
		lot := sampleLot()
		lot.Lifecycle = lifecycle
		wantError(t, lot.Discard(qty("0.5")), 422, 2003, message)
		if lot.RemainingQty != qty("1") || lot.Lifecycle != lifecycle {
			t.Fatal("rejected discard mutated the lot")
		}
	}
}

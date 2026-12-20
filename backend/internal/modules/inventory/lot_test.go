package inventory

import (
	"dicho/internal/platform"
	"errors"
	"strings"
	"testing"
)

func sampleLot() Lot {
	return Lot{ID: "lot", InitialQty: qty("2"), RemainingQty: qty("1"), StorageLocation: "chill", PurchasedOn: "2026-11-09", ExpiresOn: "2026-11-12", Lifecycle: "active", Notes: "cũ"}
}

func wantError(t *testing.T, err error, status, code int, message string) {
	t.Helper()
	var got *platform.Error
	if !errors.As(err, &got) {
		t.Fatalf("error = %v, want %q", err, message)
	}
	if got.Status != status || got.Code != code || got.Message != message {
		t.Fatalf("error = %d/%d %q, want %d/%d %q", got.Status, got.Code, got.Message, status, code, message)
	}
}

func TestLotChangeLocation(t *testing.T) {
	for _, location := range []StorageLocation{"chill", "freezer", "crisper", "door", "pantry_shelf"} {
		lot := sampleLot()
		if err := lot.ChangeLocation(location); err != nil || lot.StorageLocation != location {
			t.Fatalf("%s: %v %+v", location, err, lot)
		}
	}
	lot := sampleLot()
	wantError(t, lot.ChangeLocation("garage"), 400, 2002, "Vị trí không hợp lệ")
	if lot.StorageLocation != "chill" {
		t.Fatal("rejected change mutated the lot")
	}
}

func TestLotChangeExpiry(t *testing.T) {
	today := day("2026-11-10")
	lot := sampleLot()
	if err := lot.ChangeExpiry("2026-11-09", today); err != nil || lot.ExpiresOn != "2026-11-09" {
		t.Fatalf("purchase day must be accepted: %v %+v", err, lot)
	}
	for _, value := range []string{"2026-11-08", "10/11/2026", "2026-02-30"} {
		lot := sampleLot()
		wantError(t, lot.ChangeExpiry(value, today), 400, 2002, "Ngày hết hạn không hợp lệ")
		if lot.ExpiresOn != "2026-11-12" {
			t.Fatal("rejected change mutated the lot")
		}
	}
}

func TestLotChangeNotesCountsCharacters(t *testing.T) {
	lot := sampleLot()
	longest := strings.Repeat("ữ", 200)
	if err := lot.ChangeNotes(longest); err != nil || lot.Notes != longest {
		t.Fatalf("200 characters rejected: %v", err)
	}
	wantError(t, lot.ChangeNotes(longest+"a"), 400, 2002, "Ghi chú quá dài")
	if lot.Notes != longest {
		t.Fatal("rejected change mutated the lot")
	}
}

func TestLotAdjustRemaining(t *testing.T) {
	for _, tc := range []struct{ amount, lifecycle string }{{"0", "consumed"}, {"0.5", "active"}, {"2", "active"}} {
		lot := sampleLot()
		if err := lot.AdjustRemaining(qty(tc.amount)); err != nil || lot.RemainingQty != qty(tc.amount) || lot.Lifecycle != tc.lifecycle {
			t.Fatalf("%s: %v %+v", tc.amount, err, lot)
		}
	}
	for _, amount := range []string{"-1", "0.005", "2.01"} {
		lot := sampleLot()
		wantError(t, lot.AdjustRemaining(qty(amount)), 400, 2002, "Lượng còn lại không hợp lệ")
		if lot.RemainingQty != qty("1") || lot.Lifecycle != "active" {
			t.Fatal("rejected change mutated the lot")
		}
	}
}

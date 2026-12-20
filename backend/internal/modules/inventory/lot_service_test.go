package inventory

import (
	"context"
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"reflect"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
)

type stubClock struct{ at time.Time }

func (c stubClock) Now() time.Time { return c.at }

type savedStock struct {
	lotID         string
	display, base kernel.Quantity
	lifecycle     string
}

// fakeStock thay Postgres: trả về các lô cho sẵn và ghi lại thao tác ghi.
type fakeStock struct {
	stockRepository
	lots      []stockLot
	chosen    []string
	saved     []savedStock
	converted []string
}

func (f *fakeStock) LoadAllocatable(_ context.Context, _ pgx.Tx, _ string, _ platform.Consumption, chosen []string, _ time.Time) ([]stockLot, error) {
	f.chosen = chosen
	return f.lots, nil
}
func (f *fakeStock) SaveConsumed(_ context.Context, _ pgx.Tx, _, lotID string, display, base kernel.Quantity, lifecycle string) error {
	f.saved = append(f.saved, savedStock{lotID, display, base, lifecycle})
	return nil
}
func (f *fakeStock) InitialInBaseUnit(context.Context, pgx.Tx, string, string) (string, kernel.Quantity, error) {
	return "mass", qty("1000"), nil
}
func (f *fakeStock) BaseUnit(context.Context, pgx.Tx, string) (string, error) { return "gram", nil }
func (f *fakeStock) ConvertUnit(_ context.Context, _ pgx.Tx, _, lotID, unit string, _ kernel.Quantity) error {
	f.converted = append(f.converted, lotID+":"+unit)
	return nil
}

type fakeMovements struct {
	movementRepository
	meals   map[string]bool
	entries []lotMovement
}

func (f *fakeMovements) MealConsumed(_ context.Context, _ pgx.Tx, _, mealID string) (bool, error) {
	return f.meals[mealID], nil
}
func (f *fakeMovements) Append(_ context.Context, _ pgx.Tx, _ string, entry lotMovement) error {
	f.entries = append(f.entries, entry)
	return nil
}

func consumeFixture(lots ...stockLot) (*lotService, *fakeStock, *fakeMovements) {
	stock, movements := &fakeStock{lots: lots}, &fakeMovements{meals: map[string]bool{}}
	return &lotService{db: &platform.DB{Clock: stubClock{day("2026-11-09")}}, stock: stock, movements: movements}, stock, movements
}

func stockedLot(id, expires, available, factor string) stockLot {
	return stockLot{AllocationLot: AllocationLot{ID: id, ExpiresOn: day(expires), Available: qty(available)}, Factor: qty(factor), Dimension: "mass", Lifecycle: "active"}
}

func TestConsumeDeductsAcrossLotsWithoutDatabase(t *testing.T) {
	s, stock, movements := consumeFixture(stockedLot("late", "2026-11-14", "600", "1"), stockedLot("soon", "2026-11-10", "400", "1"))
	if err := s.Consume(context.Background(), nil, "space", "meal", []platform.Consumption{{FoodID: "food", Quantity: qty("500")}}); err != nil {
		t.Fatal(err)
	}
	want := []savedStock{{"soon", 0, 0, "consumed"}, {"late", qty("500"), qty("500"), "active"}}
	if !reflect.DeepEqual(stock.saved, want) {
		t.Fatalf("saved %+v, want %+v", stock.saved, want)
	}
	if len(movements.entries) != 2 || movements.entries[0].Quantity != qty("400") || movements.entries[1].Quantity != qty("100") || movements.entries[0].MealID != "meal" {
		t.Fatalf("movements %+v", movements.entries)
	}
}

func TestConsumeSkipsMealAlreadyCooked(t *testing.T) {
	s, stock, movements := consumeFixture(stockedLot("a", "2026-11-10", "1", "1"))
	movements.meals["meal"] = true
	if err := s.Consume(context.Background(), nil, "space", "meal", []platform.Consumption{{FoodID: "food", Quantity: qty("1")}}); err != nil {
		t.Fatal(err)
	}
	if len(stock.saved) != 0 || len(movements.entries) != 0 {
		t.Fatal("consumed the same meal twice")
	}
}

func TestConsumeConvertsUnitThatCannotShowRemainder(t *testing.T) {
	s, stock, _ := consumeFixture(stockedLot("kg", "2026-11-10", "1000", "1000"))
	if err := s.Consume(context.Background(), nil, "space", "", []platform.Consumption{{FoodID: "food", Quantity: qty("1")}}); err != nil {
		t.Fatal(err)
	}
	if !reflect.DeepEqual(stock.converted, []string{"kg:gram"}) || stock.saved[0].display != qty("999") {
		t.Fatalf("converted %v saved %+v", stock.converted, stock.saved)
	}
}

func TestConsumeRejectsInvalidSelections(t *testing.T) {
	const a, b = "00000000-0000-7000-8000-00000000000a", "00000000-0000-7000-8000-00000000000b"
	closed := stockedLot(a, "2026-11-10", "1", "1")
	closed.Lifecycle = "discarded"
	volume := stockedLot(b, "2026-11-10", "1", "1")
	volume.Dimension = "volume"
	for _, tc := range []struct {
		name         string
		lots         []stockLot
		line         platform.Consumption
		status, code int
		message      string
	}{
		{"not positive", nil, platform.Consumption{}, 400, 2002, "Số lượng phải dương"},
		{"unknown dimension", nil, platform.Consumption{Quantity: 1, Dimension: "length"}, 400, 2002, "Nhóm đại lượng không hợp lệ"},
		{"missing chosen lot", nil, platform.Consumption{Quantity: 1, LotID: a}, 404, 4001, "Không tìm thấy dữ liệu"},
		{"mixed dimensions", []stockLot{stockedLot(a, "2026-11-10", "1", "1"), volume}, platform.Consumption{Quantity: 1}, 400, 2002, "Không thể trừ kho khác nhóm đại lượng"},
		{"closed chosen lot", []stockLot{closed}, platform.Consumption{Quantity: 1, LotID: a}, 422, 2003, "Số lượng vượt lượng còn lại"},
		{"expired without consent", []stockLot{stockedLot(a, "2026-11-08", "1", "1")}, platform.Consumption{Quantity: 1, LotID: a}, 422, 4004, "Cần xác nhận sử dụng lô đã hết hạn"},
	} {
		t.Run(tc.name, func(t *testing.T) {
			s, stock, _ := consumeFixture(tc.lots...)
			err := s.Consume(context.Background(), nil, "space", "", []platform.Consumption{tc.line})
			wantError(t, err, tc.status, tc.code, tc.message)
			if len(stock.saved) != 0 {
				t.Fatal("rejected consumption changed stock")
			}
		})
	}
}

func TestLotPatchChecksVersionOnlyForQuantity(t *testing.T) {
	today, half, notes := day("2026-11-09"), qty("0.5"), "mới"
	lot := sampleLot()
	lot.Version = 3
	if err := (lotPatch{Notes: &notes}).applyTo(&lot, 2, today); err != nil || lot.Notes != notes {
		t.Fatalf("metadata on an old version: %v %+v", err, lot)
	}
	wantError(t, (lotPatch{RemainingQuantity: &half}).applyTo(&lot, 2, today), 409, 4002, "Dữ liệu đã thay đổi")
	if err := (lotPatch{RemainingQuantity: &half}).applyTo(&lot, 3, today); err != nil || lot.RemainingQty != half {
		t.Fatalf("quantity on the current version: %v %+v", err, lot)
	}
}

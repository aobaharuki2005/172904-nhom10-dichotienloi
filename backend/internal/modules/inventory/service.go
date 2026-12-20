package inventory

import (
	"context"
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
	"sort"
	"time"
)

type Service struct {
	db        *platform.DB
	catalog   platform.CatalogPort
	lots      lotRepository
	stock     stockRepository
	movements movementRepository
	defaults  lotDefaults
}

func New(db *platform.DB, catalog platform.CatalogPort) *Service {
	return &Service{db: db, catalog: catalog, lots: pgLotRepository{}, stock: pgStockRepository{}, movements: pgMovementRepository{}, defaults: pgLotDefaults{}}
}

type LotInput struct {
	ID              string          `json:"id,omitempty"`
	FoodID          string          `json:"foodId"`
	UnitID          string          `json:"unitId"`
	Quantity        kernel.Quantity `json:"quantity"`
	StorageLocation string          `json:"storageLocation"`
	PurchasedOn     string          `json:"purchasedOn"`
	ExpiresOn       string          `json:"expiresOn"`
	Notes           string          `json:"notes"`
	ConfirmExpired  bool            `json:"confirmExpired"`
	NewFood         *struct {
		Name       string `json:"name"`
		CategoryID string `json:"categoryId"`
	} `json:"newFood,omitempty"`
}

func (s *Service) date(value string) (time.Time, error) { return parseLotDate(value, s.db.Today()) }
func (s *Service) expiry(ctx context.Context, q platform.Querier, food, location string, purchased time.Time, value string) (time.Time, error) {
	if value != "" {
		return s.date(value)
	}
	days, found, err := s.defaults.ShelfLifeDays(ctx, q, food, location)
	if err != nil {
		return time.Time{}, err
	}
	if !found {
		return time.Time{}, platform.Invalid("Cần nhập ngày hết hạn cho vị trí này")
	}
	return purchased.AddDate(0, 0, days), nil
}
func (s *Service) reminderDays(ctx context.Context, q platform.Querier, uid string) int {
	return s.defaults.ReminderDays(ctx, q, uid)
}
func (s *Service) CreateLot(ctx context.Context, sid, uid string, c LotInput) (Lot, error) {
	var out Lot
	if c.ID != "" && !platform.UUID7(c.ID) {
		return out, platform.Invalid("id phải là UUIDv7")
	}
	if err := validQuantity(c.Quantity); err != nil {
		return out, err
	}
	if !StorageLocation(c.StorageLocation).Valid() || !validNotes(c.Notes) {
		return out, platform.Invalid("Vị trí hoặc ghi chú không hợp lệ")
	}
	purchased, err := s.date(c.PurchasedOn)
	if err != nil {
		return out, err
	}
	if purchased.After(s.db.Today()) {
		return out, platform.Invalid("Ngày mua không được sau hôm nay")
	}
	err = s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, sid, uid); err != nil {
			return err
		}
		if c.FoodID == "" && c.NewFood != nil {
			creator, ok := s.catalog.(platform.CatalogCreator)
			if !ok {
				return platform.Rule("Danh mục không hỗ trợ thêm thực phẩm")
			}
			food, err := creator.CreatePrivateFood(ctx, tx, sid, c.NewFood.Name, c.NewFood.CategoryID, c.UnitID)
			if err != nil {
				return err
			}
			c.FoodID = food.FoodID
		}
		expiry, err := s.expiry(ctx, tx, c.FoodID, c.StorageLocation, purchased, c.ExpiresOn)
		if err != nil {
			return err
		}
		if expiry.Before(purchased) {
			return platform.Invalid("Ngày hết hạn không được trước ngày mua")
		}
		if expiry.Before(s.db.Today()) && !c.ConfirmExpired {
			return platform.Rule("Cần xác nhận thực phẩm đã hết hạn")
		}
		ids, err := s.AddLots(ctx, tx, sid, uid, []platform.StockInput{{ID: c.ID, FoodID: c.FoodID, UnitID: c.UnitID, Quantity: c.Quantity, Location: c.StorageLocation, PurchasedOn: purchased, ExpiresOn: expiry}})
		if err != nil {
			return err
		}
		if err = s.lots.SaveNotes(ctx, tx, ids[0], c.Notes); err != nil {
			return err
		}
		if out, err = s.lots.Find(ctx, tx, sid, ids[0]); err != nil {
			return err
		}
		out.ExpiryState = ExpiryState(expiry, s.db.Today(), s.reminderDays(ctx, tx, uid))
		return s.db.Activity(ctx, tx, sid, uid, "lot.created", out.ID, out)
	})
	return out, err
}

func (s *Service) AddLots(ctx context.Context, tx pgx.Tx, sid, uid string, inputs []platform.StockInput) ([]string, error) {
	ids := make([]string, 0, len(inputs))
	for _, in := range inputs {
		if err := validQuantity(in.Quantity); err != nil {
			return nil, err
		}
		if !StorageLocation(in.Location).Valid() {
			return nil, platform.Invalid("Vị trí không hợp lệ")
		}
		purchased := in.PurchasedOn
		if purchased.IsZero() {
			purchased = s.db.Today()
		}
		if purchased.After(s.db.Today()) || in.ExpiresOn.Before(purchased) {
			return nil, platform.Invalid("Ngày mua hoặc hết hạn không hợp lệ")
		}
		food, err := s.catalog.ValidateFood(ctx, tx, sid, in.FoodID, in.UnitID)
		if err != nil {
			return nil, err
		}
		base, err := in.Quantity.Mul(food.Factor)
		if err != nil {
			return nil, platform.Invalid("Không thể quy đổi chính xác số lượng")
		}
		id := platform.ID()
		if in.ID != "" {
			if !platform.UUID7(in.ID) {
				return nil, platform.Invalid("id phải là UUIDv7")
			}
			id = in.ID
		}
		lot := newLot{ID: id, SourceItemID: in.ItemID, Food: food, Quantity: in.Quantity, Base: base, PurchasedOn: purchased, ExpiresOn: in.ExpiresOn, Location: StorageLocation(in.Location), TotalCost: in.TotalCost}
		if err = s.lots.Insert(ctx, tx, sid, lot); err != nil {
			return nil, err
		}
		if err = s.movements.Append(ctx, tx, sid, lotMovement{LotID: id, FoodID: food.FoodID, Kind: "stock_in", Quantity: base, ActorID: uid, At: s.db.Clock.Now()}); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, nil
}

func (s *Service) Available(ctx context.Context, tx pgx.Tx, sid string, on time.Time) ([]platform.Stock, error) {
	return s.stock.Available(ctx, tx, sid, on)
}

func (s *Service) Consume(ctx context.Context, tx pgx.Tx, sid, mealID string, lines []platform.Consumption) error {
	sorted := append([]platform.Consumption(nil), lines...)
	sort.Slice(sorted, func(i, j int) bool {
		if sorted[i].FoodID == sorted[j].FoodID {
			return sorted[i].LotID < sorted[j].LotID
		}
		return sorted[i].FoodID < sorted[j].FoodID
	})
	if mealID != "" {
		exists, err := s.movements.MealConsumed(ctx, tx, sid, mealID)
		if err != nil {
			return err
		}
		if exists {
			return nil
		}
	}
	for _, line := range sorted {
		if line.Quantity <= 0 {
			return platform.Invalid("Số lượng phải dương")
		}
		if line.Dimension != "" && line.Dimension != "mass" && line.Dimension != "volume" && line.Dimension != "count" {
			return platform.Invalid("Nhóm đại lượng không hợp lệ")
		}
		var err error
		if line.LotIDs, err = selectedLotIDs(line); err != nil {
			return err
		}
		if line.LotID != "" {
			line.LotID, err = canonicalLotID(line.LotID)
			if err != nil {
				return err
			}
		}
		chosen := line.LotIDs
		if line.LotID != "" {
			chosen = []string{line.LotID}
		}
		lots, err := s.stock.LoadAllocatable(ctx, tx, sid, line, chosen, s.db.Today())
		if err != nil {
			return err
		}
		candidates := make([]AllocationLot, 0, len(lots))
		byID := map[string]stockLot{}
		mixedDimensions, unavailable := false, false
		for _, lot := range lots {
			mixedDimensions = mixedDimensions || lot.Dimension != lots[0].Dimension
			unavailable = unavailable || !lotStateOf(lot.Lifecycle).InStock() || lot.Available <= 0
			candidates = append(candidates, lot.AllocationLot)
			byID[lot.ID] = lot
		}
		if len(chosen) > 0 && len(lots) != len(chosen) {
			return platform.NotFound()
		}
		if mixedDimensions {
			return platform.Invalid("Không thể trừ kho khác nhóm đại lượng")
		}
		if len(chosen) > 0 && unavailable {
			return platform.Err(422, 2003, "Số lượng vượt lượng còn lại")
		}
		if line.LotID != "" && !line.AllowExpired && lots[0].ExpiresOn.Before(s.db.Today()) {
			return platform.Rule("Cần xác nhận sử dụng lô đã hết hạn")
		}
		allocations, err := newAllocationStrategy(line).Allocate(candidates, line.Quantity, s.db.Today())
		if err != nil {
			return err
		}
		for _, a := range allocations {
			lot := byID[a.LotID]
			base := lot.Available - a.Quantity
			display, err := base.Div(lot.Factor)
			if err != nil || !display.TwoDecimals() {
				dimension, initial, err := s.stock.InitialInBaseUnit(ctx, tx, sid, a.LotID)
				if err != nil {
					return err
				}
				if !base.TwoDecimals() || validQuantity(initial) != nil {
					return platform.Rule("Đơn vị lô không biểu diễn chính xác lượng còn lại")
				}
				unit, err := s.stock.BaseUnit(ctx, tx, dimension)
				if err != nil {
					return err
				}
				if err = s.stock.ConvertUnit(ctx, tx, sid, a.LotID, unit, initial); err != nil {
					return err
				}
				display = base
			}
			life := lotStateOf(lot.Lifecycle).AfterRemainingChanged(display).Name()
			if err = s.stock.SaveConsumed(ctx, tx, sid, a.LotID, display, base, life); err != nil {
				return err
			}
			if err = s.movements.Append(ctx, tx, sid, lotMovement{LotID: a.LotID, FoodID: line.FoodID, Kind: "consume", Quantity: a.Quantity, MealID: mealID, At: s.db.Clock.Now()}); err != nil {
				return err
			}
		}
	}
	return nil
}

func (s *Service) MealDeductions(ctx context.Context, tx pgx.Tx, sid, mealID string) ([]platform.StockDeduction, error) {
	return s.movements.MealDeductions(ctx, tx, sid, mealID)
}

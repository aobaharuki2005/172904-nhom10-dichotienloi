package inventory

import (
	"context"
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
	"sort"
	"strings"
	"time"
	"unicode/utf8"
)

// lotService hiện thực các use case của lô thực phẩm (UC11, UC13 và phần trừ kho của UC19).
type lotService struct {
	db        *platform.DB
	catalog   platform.CatalogPort
	lots      lotRepository
	stock     stockRepository
	movements movementRepository
	defaults  lotDefaults
}

func newLotService(db *platform.DB, catalog platform.CatalogPort) *lotService {
	return &lotService{db: db, catalog: catalog, lots: pgLotRepository{}, stock: pgStockRepository{}, movements: pgMovementRepository{}, defaults: pgLotDefaults{}}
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

type lotPatch struct {
	RemainingQuantity *kernel.Quantity `json:"remainingQuantity,omitempty"`
	RemainingQty      *kernel.Quantity `json:"remainingQty,omitempty"`
	StorageLocation   *string          `json:"storageLocation,omitempty"`
	ExpiresOn         *string          `json:"expiresOn,omitempty"`
	Notes             *string          `json:"notes,omitempty"`
}

// consumeCommand và discardCommand cũng là nội dung nhật ký hoạt động, nên giữ nguyên tên trường JSON.
type consumeCommand struct {
	Quantity kernel.Quantity `json:"quantity"`
	UnitID   string          `json:"unitId"`
	Strategy string          `json:"strategy"`
}

type discardCommand struct {
	Quantity kernel.Quantity `json:"quantity"`
	Reason   string          `json:"reason"`
}

func (s *lotService) date(value string) (time.Time, error) { return parseLotDate(value, s.db.Today()) }

// expiry dùng ngày người dùng nhập, nếu trống thì tính theo hạn gợi ý của vị trí.
func (s *lotService) expiry(ctx context.Context, q platform.Querier, food, location string, purchased time.Time, value string) (time.Time, error) {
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

func (s *lotService) CreateLot(ctx context.Context, sid, uid string, c LotInput) (Lot, error) {
	var out Lot
	purchased, err := s.checkNewLot(c)
	if err != nil {
		return out, err
	}
	err = s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, sid, uid); err != nil {
			return err
		}
		if c.FoodID == "" && c.NewFood != nil {
			if c.FoodID, err = s.createFood(ctx, tx, sid, c); err != nil {
				return err
			}
		}
		expiry, err := s.newLotExpiry(ctx, tx, c, purchased)
		if err != nil {
			return err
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
		out.ExpiryState = ExpiryState(expiry, s.db.Today(), s.defaults.ReminderDays(ctx, tx, uid))
		return s.db.Activity(ctx, tx, sid, uid, "lot.created", out.ID, out)
	})
	return out, err
}

// checkNewLot kiểm tra phần không cần CSDL và trả về ngày mua.
func (s *lotService) checkNewLot(c LotInput) (time.Time, error) {
	if c.ID != "" && !platform.UUID7(c.ID) {
		return time.Time{}, platform.Invalid("id phải là UUIDv7")
	}
	if err := validQuantity(c.Quantity); err != nil {
		return time.Time{}, err
	}
	if !StorageLocation(c.StorageLocation).Valid() || !validNotes(c.Notes) {
		return time.Time{}, platform.Invalid("Vị trí hoặc ghi chú không hợp lệ")
	}
	purchased, err := s.date(c.PurchasedOn)
	if err != nil {
		return time.Time{}, err
	}
	if purchased.After(s.db.Today()) {
		return time.Time{}, platform.Invalid("Ngày mua không được sau hôm nay")
	}
	return purchased, nil
}

func (s *lotService) createFood(ctx context.Context, tx pgx.Tx, sid string, c LotInput) (string, error) {
	creator, ok := s.catalog.(platform.CatalogCreator)
	if !ok {
		return "", platform.Rule("Danh mục không hỗ trợ thêm thực phẩm")
	}
	food, err := creator.CreatePrivateFood(ctx, tx, sid, c.NewFood.Name, c.NewFood.CategoryID, c.UnitID)
	return food.FoodID, err
}

func (s *lotService) newLotExpiry(ctx context.Context, tx pgx.Tx, c LotInput, purchased time.Time) (time.Time, error) {
	expiry, err := s.expiry(ctx, tx, c.FoodID, c.StorageLocation, purchased, c.ExpiresOn)
	if err != nil {
		return time.Time{}, err
	}
	if expiry.Before(purchased) {
		return time.Time{}, platform.Invalid("Ngày hết hạn không được trước ngày mua")
	}
	if expiry.Before(s.db.Today()) && !c.ConfirmExpired {
		return time.Time{}, platform.Rule("Cần xác nhận thực phẩm đã hết hạn")
	}
	return expiry, nil
}

func (s *lotService) AddLots(ctx context.Context, tx pgx.Tx, sid, uid string, inputs []platform.StockInput) ([]string, error) {
	ids := make([]string, 0, len(inputs))
	for _, in := range inputs {
		lot, err := s.prepareLot(ctx, tx, sid, in)
		if err != nil {
			return nil, err
		}
		if err = s.lots.Insert(ctx, tx, sid, lot); err != nil {
			return nil, err
		}
		if err = s.movements.Append(ctx, tx, sid, lotMovement{LotID: lot.ID, FoodID: lot.Food.FoodID, Kind: "stock_in", Quantity: lot.Base, ActorID: uid, At: s.db.Clock.Now()}); err != nil {
			return nil, err
		}
		ids = append(ids, lot.ID)
	}
	return ids, nil
}

// prepareLot kiểm tra dữ liệu nhập và quy đổi về đơn vị cơ sở.
func (s *lotService) prepareLot(ctx context.Context, tx pgx.Tx, sid string, in platform.StockInput) (newLot, error) {
	if err := validQuantity(in.Quantity); err != nil {
		return newLot{}, err
	}
	location := StorageLocation(in.Location)
	if !location.Valid() {
		return newLot{}, platform.Invalid("Vị trí không hợp lệ")
	}
	purchased := in.PurchasedOn
	if purchased.IsZero() {
		purchased = s.db.Today()
	}
	if purchased.After(s.db.Today()) || in.ExpiresOn.Before(purchased) {
		return newLot{}, platform.Invalid("Ngày mua hoặc hết hạn không hợp lệ")
	}
	food, err := s.catalog.ValidateFood(ctx, tx, sid, in.FoodID, in.UnitID)
	if err != nil {
		return newLot{}, err
	}
	base, err := in.Quantity.Mul(food.Factor)
	if err != nil {
		return newLot{}, platform.Invalid("Không thể quy đổi chính xác số lượng")
	}
	id := in.ID
	if id == "" {
		id = platform.ID()
	} else if !platform.UUID7(id) {
		return newLot{}, platform.Invalid("id phải là UUIDv7")
	}
	return newLot{ID: id, SourceItemID: in.ItemID, Food: food, Quantity: in.Quantity, Base: base, PurchasedOn: purchased, ExpiresOn: in.ExpiresOn, Location: location, TotalCost: in.TotalCost}, nil
}

// lotDetail là lô kèm một trang biến động; Next rỗng khi hết trang.
type lotDetail struct {
	Lot       Lot
	Movements []Movement
	Next      string
}

func (s *lotService) GetLot(ctx context.Context, actor platform.Principal, sid, id string, page platform.Page) (lotDetail, error) {
	if err := requireMember(ctx, s.db, actor, sid); err != nil {
		return lotDetail{}, err
	}
	lot, err := s.lots.Find(ctx, s.db.Pool, sid, id)
	if err != nil {
		return lotDetail{}, err
	}
	expiry, err := s.date(lot.ExpiresOn)
	if err != nil {
		return lotDetail{}, err
	}
	lot.ExpiryState = ExpiryState(expiry, s.db.Today(), s.defaults.ReminderDays(ctx, s.db.Pool, actor.UserID))
	movements, err := s.movements.List(ctx, s.db.Pool, sid, lot, page)
	if err != nil {
		return lotDetail{}, err
	}
	next := ""
	if len(movements) > page.Limit {
		movements = movements[:page.Limit]
		last := movements[len(movements)-1]
		next = page.Next(last.OccurredAt.Format(time.RFC3339Nano), last.ID)
	}
	return lotDetail{Lot: lot, Movements: movements, Next: next}, nil
}

// normalize gộp tên trường cũ remainingQty vào remainingQuantity.
func (c *lotPatch) normalize() error {
	if c.RemainingQty == nil {
		return nil
	}
	if c.RemainingQuantity != nil && *c.RemainingQuantity != *c.RemainingQty {
		return platform.Invalid("Lượng còn lại không nhất quán")
	}
	c.RemainingQuantity = c.RemainingQty
	return nil
}

// metadata trả về các trường được phép gộp khi phiên bản của máy khách đã cũ.
func (c lotPatch) metadata() map[string]any {
	patch := map[string]any{}
	if c.StorageLocation != nil {
		patch["storageLocation"] = *c.StorageLocation
	}
	if c.ExpiresOn != nil {
		patch["expiresOn"] = *c.ExpiresOn
	}
	if c.Notes != nil {
		patch["notes"] = *c.Notes
	}
	return patch
}

// applyTo sửa lô theo yêu cầu; lượng còn lại chỉ sửa được trên đúng phiên bản hiện tại.
func (c lotPatch) applyTo(lot *Lot, version int64, today time.Time) error {
	if c.RemainingQuantity != nil {
		if version != lot.Version {
			return platform.Conflict()
		}
		if err := lot.AdjustRemaining(*c.RemainingQuantity); err != nil {
			return err
		}
	}
	if c.StorageLocation != nil {
		if err := lot.ChangeLocation(StorageLocation(*c.StorageLocation)); err != nil {
			return err
		}
	}
	if c.ExpiresOn != nil {
		if err := lot.ChangeExpiry(*c.ExpiresOn, today); err != nil {
			return err
		}
	}
	if c.Notes != nil {
		return lot.ChangeNotes(*c.Notes)
	}
	return nil
}

// UpdateLot trả về lô sau khi sửa và tên các trường đã ghi đè thay đổi của người khác.
func (s *lotService) UpdateLot(ctx context.Context, sid, uid, id string, version int64, c lotPatch) (Lot, []string, error) {
	var out Lot
	overwritten := []string{}
	err := s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, sid, uid); err != nil {
			return err
		}
		lot, err := s.lots.FindForUpdate(ctx, tx, sid, id)
		if err != nil {
			return err
		}
		overwritten, err = s.lots.OverwrittenFields(ctx, tx, id, version, lot.Version, c.metadata(), map[string]any{"storageLocation": lot.StorageLocation, "expiresOn": lot.ExpiresOn, "notes": lot.Notes})
		if err != nil {
			return err
		}
		if err = c.applyTo(&lot, version, s.db.Today()); err != nil {
			return err
		}
		if err = s.saveAdjusted(ctx, tx, sid, uid, lot, c.RemainingQuantity != nil); err != nil {
			return err
		}
		lot.Version++
		lot.ExpiryState = ExpiryState(mustDate(lot.ExpiresOn), s.db.Today(), s.defaults.ReminderDays(ctx, tx, uid))
		out = lot
		return s.db.Activity(ctx, tx, sid, uid, "lot.updated", id, out)
	})
	return out, overwritten, err
}

// saveAdjusted ghi lô và thêm biến động "adjust" khi lượng tồn thật sự đổi.
func (s *lotService) saveAdjusted(ctx context.Context, tx pgx.Tx, sid, uid string, lot Lot, quantityChanged bool) error {
	factor, oldBase, err := s.lots.BaseStock(ctx, tx, sid, lot.ID)
	if err != nil {
		return err
	}
	base, err := lot.RemainingQty.Mul(factor)
	if err != nil {
		return platform.Invalid("Lượng không biểu diễn chính xác")
	}
	if err = s.lots.Save(ctx, tx, sid, lot, base); err != nil {
		return err
	}
	if !quantityChanged || base == oldBase {
		return nil
	}
	return s.movements.Append(ctx, tx, sid, lotMovement{LotID: lot.ID, FoodID: lot.FoodID, Kind: "adjust", Quantity: base - oldBase, ActorID: uid, At: s.db.Clock.Now()})
}

func mustDate(s string) time.Time { d, _ := time.Parse(dateLayout, s); return d }

func (c consumeCommand) validate() error {
	if err := validQuantity(c.Quantity); err != nil {
		return err
	}
	if c.Strategy != "" && c.Strategy != "fefo" && c.Strategy != "lot" {
		return platform.Invalid("Chiến lược không hợp lệ")
	}
	return nil
}

// ConsumeLot trừ kho từ màn chi tiết lô và trả về mã thực phẩm đã trừ.
func (s *lotService) ConsumeLot(ctx context.Context, sid, uid, id string, c consumeCommand) (string, error) {
	if err := c.validate(); err != nil {
		return "", err
	}
	var food string
	err := s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, sid, uid); err != nil {
			return err
		}
		line, err := s.consumptionLine(ctx, tx, sid, id, c)
		if err != nil {
			return err
		}
		food = line.FoodID
		if err = s.Consume(ctx, tx, sid, "", []platform.Consumption{line}); err != nil {
			return err
		}
		return s.db.Activity(ctx, tx, sid, uid, "lot.consumed", id, c)
	})
	return food, err
}

// consumptionLine đổi yêu cầu theo đơn vị hiển thị thành dòng trừ kho theo đơn vị cơ sở.
func (s *lotService) consumptionLine(ctx context.Context, tx pgx.Tx, sid, id string, c consumeCommand) (platform.Consumption, error) {
	food, dimension, err := s.stock.FoodOf(ctx, tx, sid, id)
	if err != nil {
		return platform.Consumption{}, err
	}
	unit, err := s.catalog.ValidateFood(ctx, tx, sid, food, c.UnitID)
	if err != nil {
		return platform.Consumption{}, err
	}
	if unit.Dimension != dimension {
		return platform.Consumption{}, platform.Invalid("BR16: Đơn vị khác nhóm đại lượng")
	}
	base, err := c.Quantity.Mul(unit.Factor)
	if err != nil {
		return platform.Consumption{}, platform.Invalid("Không thể quy đổi chính xác")
	}
	line := platform.Consumption{FoodID: food, Dimension: dimension, Quantity: base}
	if c.Strategy == "lot" {
		line.LotID, line.AllowExpired = id, true
		return line, nil
	}
	expiredOnly, err := s.stock.OnlyExpiredLeft(ctx, tx, sid, food, dimension, s.db.Today())
	if err != nil {
		return platform.Consumption{}, err
	}
	if expiredOnly {
		return platform.Consumption{}, platform.Rule("BR15: Cần chọn rõ lô đã hết hạn")
	}
	return line, nil
}

func (c discardCommand) validate() error {
	if err := validQuantity(c.Quantity); err != nil {
		return err
	}
	if strings.TrimSpace(c.Reason) == "" || utf8.RuneCountInString(c.Reason) > 200 {
		return platform.Invalid("Cần nhập lý do loại bỏ")
	}
	return nil
}

// DiscardLot trả về lượng còn lại và chi phí lãng phí ước tính.
func (s *lotService) DiscardLot(ctx context.Context, sid, uid, id string, c discardCommand) (remaining kernel.Quantity, wasteCost *int64, err error) {
	if err = c.validate(); err != nil {
		return 0, nil, err
	}
	err = s.db.Tx(ctx, func(tx pgx.Tx) error {
		if _, err := s.db.LockMember(ctx, tx, sid, uid); err != nil {
			return err
		}
		lot, factor, err := s.lots.LockForDiscard(ctx, tx, sid, id)
		if err != nil {
			return err
		}
		if err = lot.Discard(c.Quantity); err != nil {
			return err
		}
		remaining = lot.RemainingQty
		base, err := remaining.Mul(factor)
		if err != nil {
			return err
		}
		discarded, err := c.Quantity.Mul(factor)
		if err != nil {
			return err
		}
		if wasteCost, err = s.lots.SaveDiscarded(ctx, tx, sid, lot, base, discarded); err != nil {
			return err
		}
		if err = s.movements.Append(ctx, tx, sid, lotMovement{LotID: id, FoodID: lot.FoodID, Kind: "discard", Quantity: discarded, Reason: c.Reason, ActorID: uid, At: s.db.Clock.Now()}); err != nil {
			return err
		}
		return s.db.Activity(ctx, tx, sid, uid, "lot.discarded", id, c)
	})
	return remaining, wasteCost, err
}

// Consume trừ kho cho nhiều thực phẩm; gọi lại với cùng mealID thì không trừ lần nữa.
func (s *lotService) Consume(ctx context.Context, tx pgx.Tx, sid, mealID string, lines []platform.Consumption) error {
	if mealID != "" {
		done, err := s.movements.MealConsumed(ctx, tx, sid, mealID)
		if err != nil || done {
			return err
		}
	}
	for _, line := range inLockOrder(lines) {
		if err := s.consumeLine(ctx, tx, sid, mealID, line); err != nil {
			return err
		}
	}
	return nil
}

// inLockOrder sắp các dòng theo thực phẩm rồi lô để mọi giao dịch khóa cùng thứ tự.
func inLockOrder(lines []platform.Consumption) []platform.Consumption {
	sorted := append([]platform.Consumption(nil), lines...)
	sort.Slice(sorted, func(i, j int) bool {
		if sorted[i].FoodID == sorted[j].FoodID {
			return sorted[i].LotID < sorted[j].LotID
		}
		return sorted[i].FoodID < sorted[j].FoodID
	})
	return sorted
}

func (s *lotService) consumeLine(ctx context.Context, tx pgx.Tx, sid, mealID string, line platform.Consumption) error {
	line, err := normalizeConsumption(line)
	if err != nil {
		return err
	}
	lots, err := s.stock.LoadAllocatable(ctx, tx, sid, line, chosenLots(line), s.db.Today())
	if err != nil {
		return err
	}
	if err = checkStock(line, lots, s.db.Today()); err != nil {
		return err
	}
	candidates := make([]AllocationLot, len(lots))
	byID := make(map[string]stockLot, len(lots))
	for i, lot := range lots {
		candidates[i], byID[lot.ID] = lot.AllocationLot, lot
	}
	allocations, err := newAllocationStrategy(line).Allocate(candidates, line.Quantity, s.db.Today())
	if err != nil {
		return err
	}
	for _, allocation := range allocations {
		if err = s.deduct(ctx, tx, sid, byID[allocation.LotID], allocation.Quantity); err != nil {
			return err
		}
		if err = s.movements.Append(ctx, tx, sid, lotMovement{LotID: allocation.LotID, FoodID: line.FoodID, Kind: "consume", Quantity: allocation.Quantity, MealID: mealID, At: s.db.Clock.Now()}); err != nil {
			return err
		}
	}
	return nil
}

// normalizeConsumption kiểm tra dòng trừ kho và đưa các mã lô về dạng chuẩn.
func normalizeConsumption(line platform.Consumption) (platform.Consumption, error) {
	if line.Quantity <= 0 {
		return line, platform.Invalid("Số lượng phải dương")
	}
	switch line.Dimension {
	case "", "mass", "volume", "count":
	default:
		return line, platform.Invalid("Nhóm đại lượng không hợp lệ")
	}
	var err error
	if line.LotIDs, err = selectedLotIDs(line); err != nil {
		return line, err
	}
	if line.LotID != "" {
		line.LotID, err = canonicalLotID(line.LotID)
	}
	return line, err
}

// chosenLots trả về các lô người dùng chỉ định; rỗng nghĩa là để hệ thống chọn theo FEFO.
func chosenLots(line platform.Consumption) []string {
	if line.LotID != "" {
		return []string{line.LotID}
	}
	return line.LotIDs
}

// checkStock kiểm tra các lô đã khóa trước khi phân bổ.
func checkStock(line platform.Consumption, lots []stockLot, today time.Time) error {
	chosen := len(chosenLots(line))
	if chosen > 0 && len(lots) != chosen {
		return platform.NotFound()
	}
	unavailable := false
	for _, lot := range lots {
		if lot.Dimension != lots[0].Dimension {
			return platform.Invalid("Không thể trừ kho khác nhóm đại lượng")
		}
		unavailable = unavailable || !lotStateOf(lot.Lifecycle).InStock() || lot.Available <= 0
	}
	if chosen > 0 && unavailable {
		return platform.Err(422, 2003, "Số lượng vượt lượng còn lại")
	}
	if line.LotID != "" && !line.AllowExpired && lots[0].ExpiresOn.Before(today) {
		return platform.Rule("Cần xác nhận sử dụng lô đã hết hạn")
	}
	return nil
}

// deduct trừ một lô; nếu đơn vị hiển thị không biểu diễn chính xác thì đổi lô sang đơn vị cơ sở.
func (s *lotService) deduct(ctx context.Context, tx pgx.Tx, sid string, lot stockLot, taken kernel.Quantity) error {
	base := lot.Available - taken
	display, err := base.Div(lot.Factor)
	if err != nil || !display.TwoDecimals() {
		if err = s.convertToBaseUnit(ctx, tx, sid, lot.ID, base); err != nil {
			return err
		}
		display = base
	}
	state := lotStateOf(lot.Lifecycle).AfterRemainingChanged(display)
	return s.stock.SaveConsumed(ctx, tx, sid, lot.ID, display, base, state.Name())
}

func (s *lotService) convertToBaseUnit(ctx context.Context, tx pgx.Tx, sid, lotID string, remaining kernel.Quantity) error {
	dimension, initial, err := s.stock.InitialInBaseUnit(ctx, tx, sid, lotID)
	if err != nil {
		return err
	}
	if !remaining.TwoDecimals() || validQuantity(initial) != nil {
		return platform.Rule("Đơn vị lô không biểu diễn chính xác lượng còn lại")
	}
	unit, err := s.stock.BaseUnit(ctx, tx, dimension)
	if err != nil {
		return err
	}
	return s.stock.ConvertUnit(ctx, tx, sid, lotID, unit, initial)
}

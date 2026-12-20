package inventory

import (
	"context"
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"errors"
	"github.com/jackc/pgx/v5"
	"time"
)

// lotRepository đọc và ghi từng lô.
type lotRepository interface {
	Find(ctx context.Context, q platform.Querier, sid, id string) (Lot, error)
	FindForUpdate(ctx context.Context, tx pgx.Tx, sid, id string) (Lot, error)
	LockForDiscard(ctx context.Context, tx pgx.Tx, sid, id string) (Lot, kernel.Quantity, error)
	BaseStock(ctx context.Context, tx pgx.Tx, sid, id string) (factor, base kernel.Quantity, err error)
	OverwrittenFields(ctx context.Context, tx pgx.Tx, id string, base, current int64, patch, state map[string]any) ([]string, error)
	Insert(ctx context.Context, tx pgx.Tx, sid string, lot newLot) error
	SaveNotes(ctx context.Context, tx pgx.Tx, id, notes string) error
	Save(ctx context.Context, tx pgx.Tx, sid string, lot Lot, base kernel.Quantity) error
	SaveDiscarded(ctx context.Context, tx pgx.Tx, sid string, lot Lot, base, discarded kernel.Quantity) (*int64, error)
}

// stockRepository phục vụ việc trừ kho theo thực phẩm.
type stockRepository interface {
	FoodOf(ctx context.Context, tx pgx.Tx, sid, lotID string) (food, dimension string, err error)
	OnlyExpiredLeft(ctx context.Context, tx pgx.Tx, sid, food, dimension string, today time.Time) (bool, error)
	LoadAllocatable(ctx context.Context, tx pgx.Tx, sid string, line platform.Consumption, chosen []string, today time.Time) ([]stockLot, error)
	SaveConsumed(ctx context.Context, tx pgx.Tx, sid, lotID string, display, base kernel.Quantity, lifecycle string) error
	InitialInBaseUnit(ctx context.Context, tx pgx.Tx, sid, lotID string) (dimension string, initial kernel.Quantity, err error)
	BaseUnit(ctx context.Context, tx pgx.Tx, dimension string) (string, error)
	ConvertUnit(ctx context.Context, tx pgx.Tx, sid, lotID, unit string, initial kernel.Quantity) error
	Available(ctx context.Context, tx pgx.Tx, sid string, on time.Time) ([]platform.Stock, error)
}

// movementRepository là sổ xuất nhập kho, chỉ thêm và đọc.
type movementRepository interface {
	Append(ctx context.Context, tx pgx.Tx, sid string, entry lotMovement) error
	List(ctx context.Context, q platform.Querier, sid string, lot Lot, page platform.Page) ([]Movement, error)
	MealConsumed(ctx context.Context, tx pgx.Tx, sid, mealID string) (bool, error)
	MealDeductions(ctx context.Context, tx pgx.Tx, sid, mealID string) ([]platform.StockDeduction, error)
}

// lotDefaults cung cấp hạn gợi ý và ngưỡng nhắc.
type lotDefaults interface {
	ShelfLifeDays(ctx context.Context, q platform.Querier, food, location string) (days int, found bool, err error)
	ReminderDays(ctx context.Context, q platform.Querier, uid string) int
}

type newLot struct {
	ID, SourceItemID string
	Food             platform.FoodUnit
	Quantity, Base   kernel.Quantity
	PurchasedOn      time.Time
	ExpiresOn        time.Time
	Location         StorageLocation
	TotalCost        *int64
}

type stockLot struct {
	AllocationLot
	Factor    kernel.Quantity
	Dimension string
	Lifecycle string
}

type lotMovement struct {
	LotID, FoodID, Kind     string
	Quantity                kernel.Quantity
	Reason, ActorID, MealID string
	At                      time.Time
}

type Movement struct {
	ID         string          `json:"id"`
	Kind       string          `json:"kind"`
	Quantity   kernel.Quantity `json:"quantity"`
	UnitID     string          `json:"unitId"`
	Reason     string          `json:"reason"`
	MealID     *string         `json:"mealId,omitempty"`
	OccurredAt time.Time       `json:"occurredAt"`
}

const lotColumns = `l.id::text,l.food_id::text,f.name,l.unit_id::text,l.dimension,l.initial_qty::text,l.remaining_qty::text,l.storage_location,to_char(l.purchased_on,'YYYY-MM-DD'),to_char(l.expires_on,'YYYY-MM-DD'),l.lifecycle,l.notes,l.version,l.total_cost`

func scanLot(row pgx.Row) (Lot, error) {
	var l Lot
	err := row.Scan(&l.ID, &l.FoodID, &l.Name, &l.UnitID, &l.Dimension, &l.InitialQty, &l.RemainingQty, &l.StorageLocation, &l.PurchasedOn, &l.ExpiresOn, &l.Lifecycle, &l.Notes, &l.Version, &l.TotalCost)
	return l, err
}

// nullable đổi chuỗi rỗng thành NULL.
func nullable(value string) any {
	if value == "" {
		return nil
	}
	return value
}

type pgLotRepository struct{}

func (pgLotRepository) Find(ctx context.Context, q platform.Querier, sid, id string) (Lot, error) {
	return scanLot(q.QueryRow(ctx, `SELECT `+lotColumns+` FROM pantry.food_lots l JOIN catalog.foods f ON f.id=l.food_id WHERE l.id=$1 AND l.space_id=$2 AND l.deleted_at IS NULL`, id, sid))
}

func (pgLotRepository) FindForUpdate(ctx context.Context, tx pgx.Tx, sid, id string) (Lot, error) {
	return scanLot(tx.QueryRow(ctx, `SELECT `+lotColumns+` FROM pantry.food_lots l JOIN catalog.foods f ON f.id=l.food_id WHERE l.id=$1 AND l.space_id=$2 AND l.deleted_at IS NULL FOR UPDATE OF l`, id, sid))
}

// LockForDiscard khóa lô và chỉ nạp các trường cần để loại bỏ, kèm hệ số đơn vị.
func (pgLotRepository) LockForDiscard(ctx context.Context, tx pgx.Tx, sid, id string) (Lot, kernel.Quantity, error) {
	lot := Lot{ID: id}
	var factor kernel.Quantity
	err := tx.QueryRow(ctx, `SELECT food_id::text,remaining_qty::text,unit_factor::text,lifecycle FROM pantry.food_lots WHERE id=$1 AND space_id=$2 AND deleted_at IS NULL FOR UPDATE`, id, sid).Scan(&lot.FoodID, &lot.RemainingQty, &factor, &lot.Lifecycle)
	return lot, factor, err
}

func (pgLotRepository) BaseStock(ctx context.Context, tx pgx.Tx, sid, id string) (factor, base kernel.Quantity, err error) {
	err = tx.QueryRow(ctx, `SELECT unit_factor::text,base_remaining::text FROM pantry.food_lots WHERE id=$1 AND space_id=$2`, id, sid).Scan(&factor, &base)
	return factor, base, err
}

func (pgLotRepository) OverwrittenFields(ctx context.Context, tx pgx.Tx, id string, base, current int64, patch, state map[string]any) ([]string, error) {
	return overwrittenFields(ctx, tx, "pantry.food_lots", id, base, current, patch, state)
}

func (pgLotRepository) Insert(ctx context.Context, tx pgx.Tx, sid string, lot newLot) error {
	_, err := tx.Exec(ctx, `INSERT INTO pantry.food_lots(id,space_id,food_id,unit_id,unit_factor,dimension,initial_qty,remaining_qty,base_remaining,purchased_on,expires_on,storage_location,total_cost,source_item_id) VALUES($1,$2,$3,$4,$5,$6,$7,$7,$8,$9,$10,$11,$12,$13)`, lot.ID, sid, lot.Food.FoodID, lot.Food.UnitID, lot.Food.Factor.String(), lot.Food.Dimension, lot.Quantity.String(), lot.Base.String(), lot.PurchasedOn, lot.ExpiresOn, string(lot.Location), lot.TotalCost, nullable(lot.SourceItemID))
	return err
}

func (pgLotRepository) SaveNotes(ctx context.Context, tx pgx.Tx, id, notes string) error {
	_, err := tx.Exec(ctx, "UPDATE pantry.food_lots SET notes=$2 WHERE id=$1", id, notes)
	return err
}

func (pgLotRepository) Save(ctx context.Context, tx pgx.Tx, sid string, lot Lot, base kernel.Quantity) error {
	_, err := tx.Exec(ctx, `UPDATE pantry.food_lots SET remaining_qty=$3,base_remaining=$4,lifecycle=$5,storage_location=$6,expires_on=$7,notes=$8,version=version+1 WHERE id=$1 AND space_id=$2`, lot.ID, sid, lot.RemainingQty.String(), base.String(), lot.Lifecycle, string(lot.StorageLocation), lot.ExpiresOn, lot.Notes)
	return err
}

// SaveDiscarded ghi phần còn lại và trả về chi phí lãng phí ước tính.
func (pgLotRepository) SaveDiscarded(ctx context.Context, tx pgx.Tx, sid string, lot Lot, base, discarded kernel.Quantity) (*int64, error) {
	var wasteCost *int64
	err := tx.QueryRow(ctx, `UPDATE pantry.food_lots SET remaining_qty=$3,base_remaining=$4,lifecycle=$5,version=version+1 WHERE id=$1 AND space_id=$2
		 RETURNING round(total_cost*$6::numeric/(initial_qty*unit_factor))::bigint`, lot.ID, sid, lot.RemainingQty.String(), base.String(), lot.Lifecycle, discarded.String()).Scan(&wasteCost)
	return wasteCost, err
}

type pgStockRepository struct{}

func (pgStockRepository) FoodOf(ctx context.Context, tx pgx.Tx, sid, lotID string) (food, dimension string, err error) {
	err = tx.QueryRow(ctx, `SELECT food_id::text,dimension FROM pantry.food_lots WHERE id=$1 AND space_id=$2 AND deleted_at IS NULL`, lotID, sid).Scan(&food, &dimension)
	return food, dimension, err
}

func (pgStockRepository) OnlyExpiredLeft(ctx context.Context, tx pgx.Tx, sid, food, dimension string, today time.Time) (bool, error) {
	var expiredOnly bool
	err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM pantry.food_lots WHERE space_id=$1 AND food_id=$2 AND dimension=$4 AND lifecycle='active' AND deleted_at IS NULL) AND NOT EXISTS(SELECT 1 FROM pantry.food_lots WHERE space_id=$1 AND food_id=$2 AND dimension=$4 AND lifecycle='active' AND deleted_at IS NULL AND expires_on>=$3::date)`, sid, food, today.Format(dateLayout), dimension).Scan(&expiredOnly)
	return expiredOnly, err
}

// LoadAllocatable khóa các lô được chọn, hoặc mọi lô còn hạn nếu chosen rỗng.
func (pgStockRepository) LoadAllocatable(ctx context.Context, tx pgx.Tx, sid string, line platform.Consumption, chosen []string, today time.Time) ([]stockLot, error) {
	rows, err := tx.Query(ctx, `SELECT id::text,expires_on,base_remaining::text,unit_factor::text,dimension,lifecycle FROM pantry.food_lots WHERE space_id=$1 AND food_id=$2 AND deleted_at IS NULL AND ($5::text='' OR dimension=$5) AND CASE WHEN COALESCE(cardinality($4::uuid[]),0)>0 THEN id=ANY($4::uuid[]) ELSE lifecycle='active' AND expires_on>=$3::date END ORDER BY expires_on,id FOR UPDATE`, sid, line.FoodID, today.Format(dateLayout), chosen, line.Dimension)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	lots := make([]stockLot, 0)
	for rows.Next() {
		var lot stockLot
		if err = rows.Scan(&lot.ID, &lot.ExpiresOn, &lot.Available, &lot.Factor, &lot.Dimension, &lot.Lifecycle); err != nil {
			return nil, err
		}
		lots = append(lots, lot)
	}
	return lots, rows.Err()
}

func (pgStockRepository) SaveConsumed(ctx context.Context, tx pgx.Tx, sid, lotID string, display, base kernel.Quantity, lifecycle string) error {
	_, err := tx.Exec(ctx, `UPDATE pantry.food_lots SET remaining_qty=$3,base_remaining=$4,lifecycle=$5,version=version+1 WHERE id=$1 AND space_id=$2`, lotID, sid, display.String(), base.String(), lifecycle)
	return err
}

func (pgStockRepository) InitialInBaseUnit(ctx context.Context, tx pgx.Tx, sid, lotID string) (dimension string, initial kernel.Quantity, err error) {
	err = tx.QueryRow(ctx, `SELECT dimension,(initial_qty*unit_factor)::text FROM pantry.food_lots WHERE id=$1 AND space_id=$2`, lotID, sid).Scan(&dimension, &initial)
	return dimension, initial, err
}

func (pgStockRepository) BaseUnit(ctx context.Context, tx pgx.Tx, dimension string) (string, error) {
	var unit string
	err := tx.QueryRow(ctx, `SELECT id::text FROM catalog.units WHERE dimension=$1 AND is_base AND active`, dimension).Scan(&unit)
	return unit, err
}

func (pgStockRepository) ConvertUnit(ctx context.Context, tx pgx.Tx, sid, lotID, unit string, initial kernel.Quantity) error {
	_, err := tx.Exec(ctx, `UPDATE pantry.food_lots SET unit_id=$3,unit_factor=1,initial_qty=$4 WHERE id=$1 AND space_id=$2`, lotID, sid, unit, initial.String())
	return err
}

func (pgStockRepository) Available(ctx context.Context, tx pgx.Tx, sid string, on time.Time) ([]platform.Stock, error) {
	rows, err := tx.Query(ctx, `SELECT id::text,food_id::text,unit_id::text,dimension,base_remaining::text,expires_on,version FROM pantry.food_lots WHERE space_id=$1 AND lifecycle='active' AND deleted_at IS NULL AND expires_on>=$2 ORDER BY food_id,expires_on,id`, sid, on.Format(dateLayout))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := make([]platform.Stock, 0)
	for rows.Next() {
		var stock platform.Stock
		if err := rows.Scan(&stock.LotID, &stock.FoodID, &stock.UnitID, &stock.Dimension, &stock.Quantity, &stock.ExpiresOn, &stock.Version); err != nil {
			return nil, err
		}
		out = append(out, stock)
	}
	return out, rows.Err()
}

type pgMovementRepository struct{}

func (pgMovementRepository) Append(ctx context.Context, tx pgx.Tx, sid string, entry lotMovement) error {
	_, err := tx.Exec(ctx, `INSERT INTO pantry.stock_movements(id,space_id,lot_id,food_id,kind,quantity,reason,actor_id,meal_id,occurred_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, platform.ID(), sid, entry.LotID, entry.FoodID, entry.Kind, entry.Quantity.String(), entry.Reason, nullable(entry.ActorID), nullable(entry.MealID), entry.At)
	return err
}

// List trả về tối đa page.Limit+1 dòng để biết còn trang sau hay không.
func (pgMovementRepository) List(ctx context.Context, q platform.Querier, sid string, lot Lot, page platform.Page) ([]Movement, error) {
	rows, err := q.Query(ctx, `SELECT m.id::text,m.kind,m.quantity::text,m.reason,m.meal_id::text,m.occurred_at,u.id::text FROM pantry.stock_movements m JOIN catalog.units u ON u.dimension=$3 AND u.is_base WHERE m.space_id=$1 AND m.lot_id=$2 AND ($4='' OR (m.occurred_at,m.id)>(NULLIF($4,'')::timestamptz,NULLIF($5,'')::uuid)) ORDER BY m.occurred_at,m.id LIMIT $6`, sid, lot.ID, lot.Dimension, page.After[0], page.After[1], page.Limit+1)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	movements := []Movement{}
	for rows.Next() {
		var movement Movement
		if err = rows.Scan(&movement.ID, &movement.Kind, &movement.Quantity, &movement.Reason, &movement.MealID, &movement.OccurredAt, &movement.UnitID); err != nil {
			return nil, err
		}
		movements = append(movements, movement)
	}
	return movements, rows.Err()
}

func (pgMovementRepository) MealConsumed(ctx context.Context, tx pgx.Tx, sid, mealID string) (bool, error) {
	var exists bool
	err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM pantry.stock_movements WHERE space_id=$1 AND meal_id=$2 AND kind='consume')`, sid, mealID).Scan(&exists)
	return exists, err
}

func (pgMovementRepository) MealDeductions(ctx context.Context, tx pgx.Tx, sid, mealID string) ([]platform.StockDeduction, error) {
	rows, err := tx.Query(ctx, `SELECT m.food_id::text,m.lot_id::text,u.id::text,l.dimension,m.quantity::text FROM pantry.stock_movements m JOIN pantry.food_lots l ON l.id=m.lot_id AND l.space_id=m.space_id LEFT JOIN catalog.units u ON u.dimension=l.dimension AND u.is_base WHERE m.space_id=$1 AND m.meal_id=$2 AND m.kind='consume' ORDER BY m.food_id,m.lot_id`, sid, mealID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []platform.StockDeduction{}
	for rows.Next() {
		var item platform.StockDeduction
		var unit *string
		if err := rows.Scan(&item.FoodID, &item.LotID, &unit, &item.Dimension, &item.Quantity); err != nil {
			return nil, err
		}
		if unit == nil {
			return nil, platform.Err(503, 5003, "Đơn vị cơ sở chưa sẵn sàng")
		}
		item.UnitID = *unit
		out = append(out, item)
	}
	return out, rows.Err()
}

type pgLotDefaults struct{}

func (pgLotDefaults) ShelfLifeDays(ctx context.Context, q platform.Querier, food, location string) (days int, found bool, err error) {
	err = q.QueryRow(ctx, `SELECT days FROM catalog.food_shelf_lives WHERE food_id=$1 AND storage_location=$2`, food, location).Scan(&days)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, false, nil
	}
	return days, err == nil, err
}

func (pgLotDefaults) ReminderDays(ctx context.Context, q platform.Querier, uid string) int {
	var n int
	err := q.QueryRow(ctx, `SELECT COALESCE((SELECT reminder_days FROM identity.user_settings WHERE user_id=$1),(SELECT (value::text)::int FROM admin.system_configs WHERE key='reminder.defaultDays'),3)`, uid).Scan(&n)
	if err != nil {
		return 3
	}
	return n
}

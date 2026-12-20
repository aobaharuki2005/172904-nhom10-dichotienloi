package inventory

import (
	"context"
	"dicho/internal/platform"
	"github.com/jackc/pgx/v5"
	"time"
)

// Service là facade của module inventory. Phần lô thực phẩm ủy quyền cho lotService.
type Service struct {
	db      *platform.DB
	catalog platform.CatalogPort
	lots    *lotService
}

func New(db *platform.DB, catalog platform.CatalogPort) *Service {
	return &Service{db: db, catalog: catalog, lots: newLotService(db, catalog)}
}

func (s *Service) CreateLot(ctx context.Context, sid, uid string, c LotInput) (Lot, error) {
	return s.lots.CreateLot(ctx, sid, uid, c)
}

func (s *Service) AddLots(ctx context.Context, tx pgx.Tx, sid, uid string, inputs []platform.StockInput) ([]string, error) {
	return s.lots.AddLots(ctx, tx, sid, uid, inputs)
}

func (s *Service) Available(ctx context.Context, tx pgx.Tx, sid string, on time.Time) ([]platform.Stock, error) {
	return s.lots.stock.Available(ctx, tx, sid, on)
}

func (s *Service) Consume(ctx context.Context, tx pgx.Tx, sid, mealID string, lines []platform.Consumption) error {
	return s.lots.Consume(ctx, tx, sid, mealID, lines)
}

func (s *Service) MealDeductions(ctx context.Context, tx pgx.Tx, sid, mealID string) ([]platform.StockDeduction, error) {
	return s.lots.movements.MealDeductions(ctx, tx, sid, mealID)
}

func (s *Service) date(value string) (time.Time, error) { return s.lots.date(value) }

func (s *Service) expiry(ctx context.Context, q platform.Querier, food, location string, purchased time.Time, value string) (time.Time, error) {
	return s.lots.expiry(ctx, q, food, location, purchased, value)
}

func (s *Service) reminderDays(ctx context.Context, q platform.Querier, uid string) int {
	return s.lots.defaults.ReminderDays(ctx, q, uid)
}

// requireMember chỉ cho thành viên của không gian đi tiếp; quản trị viên nhận 404 (BR23).
func requireMember(ctx context.Context, db *platform.DB, actor platform.Principal, sid string) error {
	if actor.SystemRole == "admin" {
		return platform.NotFound()
	}
	_, err := db.RequireMember(ctx, db.Pool, sid, actor.UserID)
	return err
}

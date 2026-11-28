package platform

import (
	"context"
	"github.com/jackc/pgx/v5"
	"time"
)

type CookPreviewLot struct {
	LotID     string   `json:"lotId"`
	ExpiresOn string   `json:"expiresOn"`
	Quantity  Quantity `json:"quantity"`
}

type CookPreviewLine struct {
	FoodID           string           `json:"foodId"`
	Name             string           `json:"name"`
	UnitID           string           `json:"unitId"`
	Dimension        string           `json:"dimension"`
	Optional         bool             `json:"optional"`
	RequiredQuantity Quantity         `json:"requiredQuantity"`
	ShortQuantity    Quantity         `json:"shortQuantity"`
	Deductions       []CookPreviewLot `json:"deductions"`
	ExpiredLots      []CookPreviewLot `json:"expiredLots"`
}

type CookPreviewStockPort interface {
	PreviewCookStock(context.Context, pgx.Tx, string, time.Time, []Ingredient) ([]CookPreviewLine, error)
}

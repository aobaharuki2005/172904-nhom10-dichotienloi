package inventory

import (
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"time"
	"unicode/utf8"
)

const (
	dateLayout    = "2006-01-02"
	maxNoteLength = 200
)

// StorageLocation là vị trí lưu trữ của lô trong tủ.
type StorageLocation string

const (
	locationChill       StorageLocation = "chill"
	locationFreezer     StorageLocation = "freezer"
	locationCrisper     StorageLocation = "crisper"
	locationDoor        StorageLocation = "door"
	locationPantryShelf StorageLocation = "pantry_shelf"
)

func (l StorageLocation) Valid() bool {
	switch l {
	case locationChill, locationFreezer, locationCrisper, locationDoor, locationPantryShelf:
		return true
	}
	return false
}

// Lot là lô thực phẩm; các method giữ quy tắc trên dữ liệu của chính lô.
type Lot struct {
	ID              string          `json:"id"`
	FoodID          string          `json:"foodId"`
	Name            string          `json:"name"`
	UnitID          string          `json:"unitId"`
	Dimension       string          `json:"dimension"`
	InitialQty      kernel.Quantity `json:"initialQuantity"`
	RemainingQty    kernel.Quantity `json:"remainingQuantity"`
	StorageLocation StorageLocation `json:"storageLocation"`
	PurchasedOn     string          `json:"purchasedOn"`
	ExpiresOn       string          `json:"expiresOn"`
	ExpiryState     string          `json:"expiryState"`
	Lifecycle       string          `json:"lifecycle"`
	Notes           string          `json:"notes"`
	Version         int64           `json:"version"`
	TotalCost       *int64          `json:"totalCost,omitempty"`
}

func (l *Lot) ChangeLocation(location StorageLocation) error {
	if !location.Valid() {
		return platform.Invalid("Vị trí không hợp lệ")
	}
	l.StorageLocation = location
	return nil
}

// ChangeExpiry nhận ngày dạng YYYY-MM-DD; chuỗi rỗng được hiểu là hôm nay khi kiểm tra.
func (l *Lot) ChangeExpiry(value string, today time.Time) error {
	expiry, err := parseLotDate(value, today)
	if err != nil || expiry.Format(dateLayout) < l.PurchasedOn {
		return platform.Invalid("Ngày hết hạn không hợp lệ")
	}
	l.ExpiresOn = value
	return nil
}

func (l *Lot) ChangeNotes(notes string) error {
	if !validNotes(notes) {
		return platform.Invalid("Ghi chú quá dài")
	}
	l.Notes = notes
	return nil
}

// AdjustRemaining đặt lại lượng còn lại và vòng đời tương ứng.
func (l *Lot) AdjustRemaining(amount kernel.Quantity) error {
	if amount < 0 || !amount.TwoDecimals() || amount > l.InitialQty {
		return platform.Invalid("Lượng còn lại không hợp lệ")
	}
	l.RemainingQty = amount
	l.Lifecycle = lotStateOf(l.Lifecycle).AfterRemainingChanged(amount).Name()
	return nil
}

// Discard bỏ một phần hoặc toàn bộ lượng còn lại; chỉ lô đang dùng mới bỏ được.
func (l *Lot) Discard(quantity kernel.Quantity) error {
	if quantity > l.RemainingQty {
		return errDiscardTooMuch()
	}
	remaining := l.RemainingQty - quantity
	state, err := lotStateOf(l.Lifecycle).AfterDiscard(remaining)
	if err != nil {
		return err
	}
	l.RemainingQty, l.Lifecycle = remaining, state.Name()
	return nil
}

func validNotes(notes string) bool { return utf8.RuneCountInString(notes) <= maxNoteLength }

// parseLotDate đọc ngày theo múi giờ của today; chuỗi rỗng trả về today.
func parseLotDate(value string, today time.Time) (time.Time, error) {
	if value == "" {
		return today, nil
	}
	d, err := time.ParseInLocation(dateLayout, value, today.Location())
	if err != nil {
		return time.Time{}, platform.Invalid("Ngày không hợp lệ")
	}
	return d, nil
}

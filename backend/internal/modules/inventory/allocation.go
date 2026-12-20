package inventory

import (
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"sort"
	"time"
)

type AllocationLot struct {
	ID        string
	ExpiresOn time.Time
	Available kernel.Quantity
}
type Allocation struct {
	LotID    string
	Quantity kernel.Quantity
}

// AllocationStrategy chọn lô và lượng trừ ở mỗi lô cho một nhu cầu.
type AllocationStrategy interface {
	Allocate(lots []AllocationLot, needed kernel.Quantity, today time.Time) ([]Allocation, error)
}

// fefoStrategy trừ lô hết hạn sớm trước, bỏ qua lô đã hết hạn.
type fefoStrategy struct{}

// singleLotStrategy chỉ trừ lô được chỉ định, kể cả khi đã hết hạn.
type singleLotStrategy struct{ lotID string }

// selectedLotsStrategy trừ trong các lô người dùng đã chọn, theo thứ tự hạn dùng.
type selectedLotsStrategy struct{}

// newAllocationStrategy chọn chiến lược theo cách người dùng chỉ định lô.
func newAllocationStrategy(line platform.Consumption) AllocationStrategy {
	switch {
	case len(line.LotIDs) > 0:
		return selectedLotsStrategy{}
	case line.LotID != "":
		return singleLotStrategy{lotID: line.LotID}
	}
	return fefoStrategy{}
}

func (s fefoStrategy) Allocate(lots []AllocationLot, needed kernel.Quantity, today time.Time) ([]Allocation, error) {
	return complete(s.Plan(lots, needed, today))
}

// Plan phân bổ tối đa có thể và trả về lượng còn thiếu.
func (fefoStrategy) Plan(lots []AllocationLot, needed kernel.Quantity, today time.Time) ([]Allocation, kernel.Quantity) {
	return takeByExpiry(lots, needed, func(lot AllocationLot) bool { return !lot.ExpiresOn.Before(today) })
}

func (s singleLotStrategy) Allocate(lots []AllocationLot, needed kernel.Quantity, _ time.Time) ([]Allocation, error) {
	return complete(takeByExpiry(lots, needed, func(lot AllocationLot) bool { return lot.ID == s.lotID }))
}

func (selectedLotsStrategy) Allocate(lots []AllocationLot, needed kernel.Quantity, _ time.Time) ([]Allocation, error) {
	return complete(takeByExpiry(lots, needed, func(AllocationLot) bool { return true }))
}

// Allocate giữ chữ ký cũ: explicit rỗng là FEFO, ngược lại là một lô cụ thể.
func Allocate(lots []AllocationLot, needed kernel.Quantity, today time.Time, explicit string) ([]Allocation, error) {
	if needed <= 0 {
		return nil, platform.Invalid("Số lượng phải dương")
	}
	return newAllocationStrategy(platform.Consumption{LotID: explicit}).Allocate(lots, needed, today)
}

func complete(allocations []Allocation, short kernel.Quantity) ([]Allocation, error) {
	if short != 0 {
		return nil, platform.Err(422, 2003, "Số lượng vượt lượng còn lại")
	}
	return allocations, nil
}

// takeByExpiry lấy dần từ các lô đủ điều kiện, hạn sớm trước rồi đến ID; không sửa lots.
func takeByExpiry(lots []AllocationLot, needed kernel.Quantity, eligible func(AllocationLot) bool) ([]Allocation, kernel.Quantity) {
	sorted := append([]AllocationLot(nil), lots...)
	sort.Slice(sorted, func(i, j int) bool {
		if sorted[i].ExpiresOn.Equal(sorted[j].ExpiresOn) {
			return sorted[i].ID < sorted[j].ID
		}
		return sorted[i].ExpiresOn.Before(sorted[j].ExpiresOn)
	})
	result := make([]Allocation, 0)
	for _, lot := range sorted {
		if lot.Available <= 0 || !eligible(lot) {
			continue
		}
		take := min(lot.Available, needed)
		result = append(result, Allocation{lot.ID, take})
		needed -= take
		if needed == 0 {
			break
		}
	}
	return result, needed
}

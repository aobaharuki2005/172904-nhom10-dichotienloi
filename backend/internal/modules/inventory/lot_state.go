package inventory

import (
	"dicho/internal/kernel"
	"dicho/internal/platform"
)

const (
	lifecycleActive    = "active"
	lifecycleConsumed  = "consumed"
	lifecycleDiscarded = "discarded"
)

// lotState là một trạng thái trong vòng đời của lô; mỗi trạng thái tự quyết định bước chuyển.
type lotState interface {
	Name() string
	InStock() bool
	AfterRemainingChanged(remaining kernel.Quantity) lotState
	AfterDiscard(remaining kernel.Quantity) (lotState, error)
}

type (
	activeLot    struct{}
	consumedLot  struct{}
	discardedLot struct{}
)

func (activeLot) Name() string    { return lifecycleActive }
func (consumedLot) Name() string  { return lifecycleConsumed }
func (discardedLot) Name() string { return lifecycleDiscarded }

func (activeLot) InStock() bool    { return true }
func (consumedLot) InStock() bool  { return false }
func (discardedLot) InStock() bool { return false }

func (activeLot) AfterRemainingChanged(remaining kernel.Quantity) lotState {
	return stateForRemaining(remaining)
}

// Lô đã dùng hết hoặc đã bỏ vẫn mở lại được khi người dùng sửa lượng còn lại.
func (consumedLot) AfterRemainingChanged(remaining kernel.Quantity) lotState {
	return stateForRemaining(remaining)
}
func (discardedLot) AfterRemainingChanged(remaining kernel.Quantity) lotState {
	return stateForRemaining(remaining)
}

func (s activeLot) AfterDiscard(remaining kernel.Quantity) (lotState, error) {
	if remaining == 0 {
		return discardedLot{}, nil
	}
	return s, nil
}
func (consumedLot) AfterDiscard(kernel.Quantity) (lotState, error)  { return nil, errDiscardTooMuch() }
func (discardedLot) AfterDiscard(kernel.Quantity) (lotState, error) { return nil, errDiscardTooMuch() }

func errDiscardTooMuch() error {
	return platform.Err(422, 2003, "Lượng loại bỏ vượt lượng còn lại")
}

func stateForRemaining(remaining kernel.Quantity) lotState {
	if remaining == 0 {
		return consumedLot{}
	}
	return activeLot{}
}

// lotStateOf dựng trạng thái từ giá trị lưu trong CSDL (CHECK chỉ cho phép ba giá trị).
func lotStateOf(lifecycle string) lotState {
	switch lifecycle {
	case lifecycleActive:
		return activeLot{}
	case lifecycleConsumed:
		return consumedLot{}
	}
	return discardedLot{}
}

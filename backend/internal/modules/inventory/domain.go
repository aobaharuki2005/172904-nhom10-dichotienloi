package inventory

import (
	"dicho/internal/kernel"
	"dicho/internal/platform"
	"math/big"
	"time"
)

func ExpiryState(expires, today time.Time, n int) string {
	if expires.Format("2006-01-02") < today.Format("2006-01-02") {
		return "expired"
	}
	if expires.Format("2006-01-02") <= today.AddDate(0, 0, n).Format("2006-01-02") {
		return "expiring"
	}
	return "fresh"
}

func totalCost(amount kernel.Quantity, price int64) (int64, error) {
	if amount <= 0 || price < 0 {
		return 0, platform.Invalid("Giá hoặc số lượng không hợp lệ")
	}
	n := new(big.Int).Mul(big.NewInt(int64(amount)), big.NewInt(price))
	n.Add(n, big.NewInt(kernel.Scale/2))
	n.Quo(n, big.NewInt(kernel.Scale))
	if !n.IsInt64() {
		return 0, platform.Invalid("Giá trị vượt giới hạn")
	}
	return n.Int64(), nil
}

func validQuantity(q kernel.Quantity) error {
	if q <= 0 || !q.TwoDecimals() || q > kernel.Quantity(9_999_999_999_990_000) {
		return platform.Invalid("Số lượng phải dương và có tối đa hai chữ số thập phân")
	}
	return nil
}

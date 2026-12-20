package inventory

import (
	"dicho/internal/platform"
	"encoding/hex"
	"strings"
)

func selectedLotIDs(line platform.Consumption) ([]string, error) {
	if len(line.LotIDs) == 0 {
		return nil, nil
	}
	if line.LotID != "" || len(line.LotIDs) > 100 {
		return nil, platform.Invalid("Danh sách lô không hợp lệ")
	}
	ids := make([]string, len(line.LotIDs))
	seen := make(map[string]bool, len(ids))
	for i, id := range line.LotIDs {
		id, err := canonicalLotID(id)
		if err != nil || seen[id] {
			return nil, platform.Invalid("Danh sách lô không hợp lệ")
		}
		ids[i], seen[id] = id, true
	}
	return ids, nil
}

func canonicalLotID(id string) (string, error) {
	id = strings.ToLower(id)
	if len(id) != 36 || id[8] != '-' || id[13] != '-' || id[18] != '-' || id[23] != '-' {
		return "", platform.Invalid("Mã lô không hợp lệ")
	}
	if raw, err := hex.DecodeString(strings.ReplaceAll(id, "-", "")); err != nil || len(raw) != 16 {
		return "", platform.Invalid("Mã lô không hợp lệ")
	}
	return id, nil
}

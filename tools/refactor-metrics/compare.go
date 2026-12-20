package main

import (
	"encoding/json"
	"fmt"
	"os"
	"sort"
	"strings"
)

func loadReport(path string) (Report, error) {
	var r Report
	b, err := os.ReadFile(path)
	if err != nil {
		return r, err
	}
	return r, json.Unmarshal(b, &r)
}

func runCompare(args []string) error {
	fs := newFlags("compare")
	_ = fs.Parse(args)
	if fs.NArg() != 2 {
		return fmt.Errorf("cần đúng hai file: before.json after.json")
	}
	before, err := loadReport(fs.Arg(0))
	if err != nil {
		return err
	}
	after, err := loadReport(fs.Arg(1))
	if err != nil {
		return err
	}
	fmt.Print(renderCompare(before, after))
	return nil
}

func renderCompare(before, after Report) string {
	var b strings.Builder
	b.WriteString("# So sánh chỉ số trước và sau refactor\n\n")
	fmt.Fprintf(&b, "- Trước: `%s` (commit `%s`, %s)\n- Sau: `%s` (commit `%s`, %s)\n\n", before.Label, before.GitSHA, before.GeneratedAt, after.Label, after.GitSHA, after.GeneratedAt)
	b.WriteString("Ký hiệu: ✅ tốt hơn · ⚠️ xấu hơn · = không đổi · (không đánh giá) với chỉ số chỉ mô tả quy mô.\n\n")
	keys := map[string]bool{}
	bm, am := map[string]PackageMetric{}, map[string]PackageMetric{}
	for _, p := range before.Packages {
		bm[p.Key], keys[p.Key] = p, true
	}
	for _, p := range after.Packages {
		am[p.Key], keys[p.Key] = p, true
	}
	ordered := make([]string, 0, len(keys))
	for k := range keys {
		ordered = append(ordered, k)
	}
	sort.Strings(ordered)
	for _, k := range ordered {
		bp, ap := bm[k], am[k]
		fmt.Fprintf(&b, "## Package `%s`\n\n| Chỉ số | Trước | Sau | Chênh lệch | Đánh giá |\n|---|---|---|---|---|\n", k)
		br, ar := metricRows(bp), metricRows(ap)
		for i := range br {
			d := ar[i].value - br[i].value
			fmt.Fprintf(&b, "| %s | %s | %s | %s | %s |\n", br[i].label, fmtNum(br[i].value), fmtNum(ar[i].value), signed(d), verdict(br[i], d))
		}
		fmt.Fprintf(&b, "| Kiểu có nhiều method nhất | `%s` | `%s` | | |\n\n", bp.TopType, ap.TopType)
		b.WriteString(typeDiff(bp, ap))
		b.WriteString(mixDiff(bp, ap))
	}
	return b.String()
}

func signed(d float64) string {
	if d > 0 {
		return "+" + fmtNum(d)
	}
	return fmtNum(d)
}

func verdict(r row, d float64) string {
	if d == 0 {
		return "="
	}
	if !r.lowerBetter && r.key != "interfaces" {
		return "(không đánh giá)"
	}
	better := d < 0
	if r.key == "interfaces" {
		better = d > 0
	}
	if better {
		return "✅"
	}
	return "⚠️"
}

func typeDiff(bp, ap PackageMetric) string {
	var b strings.Builder
	bt, at := map[string]TypeMetric{}, map[string]TypeMetric{}
	names := map[string]bool{}
	for _, t := range bp.TypeList {
		bt[t.Name], names[t.Name] = t, true
	}
	for _, t := range ap.TypeList {
		at[t.Name], names[t.Name] = t, true
	}
	list := make([]string, 0, len(names))
	for n := range names {
		list = append(list, n)
	}
	sort.Slice(list, func(i, j int) bool {
		mi := max(bt[list[i]].Methods, at[list[i]].Methods)
		mj := max(bt[list[j]].Methods, at[list[j]].Methods)
		if mi == mj {
			return list[i] < list[j]
		}
		return mi > mj
	})
	b.WriteString("**Kiểu và số method (trước → sau)**\n\n| Kiểu | Loại | Method trước | Method sau | Ghi chú |\n|---|---|---|---|---|\n")
	for _, n := range list {
		t0, ok0 := bt[n]
		t1, ok1 := at[n]
		kind := t1.Kind
		if !ok1 {
			kind = t0.Kind
		}
		note := ""
		switch {
		case !ok0:
			note = "mới"
		case !ok1:
			note = "đã bỏ"
		}
		fmt.Fprintf(&b, "| `%s` | %s | %s | %s | %s |\n", n, kind, cell(ok0, t0.Methods), cell(ok1, t1.Methods), note)
	}
	b.WriteString("\n")
	return b.String()
}

func cell(ok bool, v int) string {
	if !ok {
		return "—"
	}
	return fmt.Sprintf("%d", v)
}

func mixDiff(bp, ap PackageMetric) string {
	list := func(p PackageMetric) []string {
		out := []string{}
		for _, f := range p.FuncList {
			if f.UsesHTTP && f.UsesSQL {
				out = append(out, "`"+f.FullName()+"`")
			}
		}
		return out
	}
	b0, a0 := list(bp), list(ap)
	return fmt.Sprintf("**Hàm trộn tầng HTTP + SQL**\n\n- Trước (%d): %s\n- Sau (%d): %s\n\n", len(b0), orNone(b0), len(a0), orNone(a0))
}

func orNone(s []string) string {
	if len(s) == 0 {
		return "không có"
	}
	return strings.Join(s, ", ")
}

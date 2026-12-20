#!/usr/bin/env bash
# Sinh docs/refactor/COMPARISON.md từ hai lần đo before/after.
#   bash scripts/refactor/compare.sh
set -euo pipefail
PY="$(command -v python3 || command -v python || true)"
[[ -n "$PY" ]] || { echo "Cần python3." >&2; exit 1; }
ROOT="$(git rev-parse --show-toplevel)"
DIR="$ROOT/docs/refactor"
for f in before/metrics.json after/metrics.json before/tests/summary.txt after/tests/summary.txt; do
  [[ -f "$DIR/$f" ]] || { echo "Thiếu $DIR/$f — chạy measure.sh before/after trước." >&2; exit 1; }
done

OUT="$DIR/COMPARISON.md"
(cd "$ROOT/tools/refactor-metrics" && go run . compare "$DIR/before/metrics.json" "$DIR/after/metrics.json") >"$OUT"

{
  echo "## Kiểm thử và hợp đồng API"
  echo
  echo "| Mục | Trước | Sau |"
  echo "|---|---|---|"
  "$PY" - "$DIR/before/tests/summary.txt" "$DIR/after/tests/summary.txt" <<'PY'
import sys
def load(p):
    d = {}
    for line in open(p, encoding="utf-8"):
        if "=" in line:
            k, v = line.rstrip("\n").split("=", 1)
            d[k] = v
    return d
b, a = load(sys.argv[1]), load(sys.argv[2])
for k in dict.fromkeys(list(b) + list(a)):
    print(f"| {k} | {b.get(k, '—')} | {a.get(k, '—')} |")
PY
  echo
  echo "## Thay đổi mã nguồn (before-refactor..HEAD)"
  echo
  echo '```'
  git -C "$ROOT" diff --stat before-refactor..HEAD -- backend | tail -n 40
  echo '```'
  echo
  echo "## Các commit refactor"
  echo
  git -C "$ROOT" log --reverse --format='- `%h` %s' before-refactor..HEAD -- backend
  echo
  echo "## Sơ đồ lớp"
  echo
  echo "- Trước: \`docs/refactor/before/uml/\` · Sau: \`docs/refactor/after/uml/\`"
} >>"$OUT"

echo "Đã ghi $OUT"

#!/usr/bin/env bash
# Đo trạng thái mã nguồn cho đợt refactor môn TK&XDPM.
#   bash scripts/refactor/measure.sh before   # trước khi refactor (trên tag before-refactor)
#   bash scripts/refactor/measure.sh after    # sau khi refactor xong
# Biến môi trường:
#   SKIP_INTEGRATION=1  bỏ qua integration test (KHÔNG dùng cho lần đo chính thức)
#   RACE=0              tắt -race (mặc định bật nếu có gcc)
# Kết quả ghi vào docs/refactor/<label>/.
set -euo pipefail
PY="$(command -v python3 || command -v python || true)"
[[ -n "$PY" ]] || { echo "Cần python3." >&2; exit 1; }

LABEL="${1:-}"
if [[ "$LABEL" != "before" && "$LABEL" != "after" ]]; then
  echo "Cách dùng: bash scripts/refactor/measure.sh before|after" >&2
  exit 2
fi

ROOT="$(git rev-parse --show-toplevel)"
OUT="$ROOT/docs/refactor/$LABEL"
MOD="$ROOT/backend/internal/modules"
SHA="$(git rev-parse --short HEAD)"
mkdir -p "$OUT/uml" "$OUT/tests"

if [[ -n "$(git status --porcelain -- backend)" ]]; then
  echo "⚠️  backend/ đang có thay đổi chưa commit; kết quả đo sẽ không khớp với commit $SHA." >&2
fi

echo "== [1/4] Chỉ số thiết kế (commit $SHA)"
(
  cd "$ROOT/tools/refactor-metrics"
  go run . measure -label "$LABEL" -sha "$SHA" \
    -out "$OUT/metrics.json" -md "$OUT/metrics.md" \
    "$MOD/inventory" "$MOD/accounts" "$MOD/accounts::^group"
  go run . uml -title "inventory ($LABEL)" -out "$OUT/uml/inventory.puml" "$MOD/inventory"
  go run . uml -title "accounts ($LABEL)" -maxmethods 25 -out "$OUT/uml/accounts.puml" "$MOD/accounts"
)
if command -v plantuml >/dev/null 2>&1; then
  plantuml -tpng "$OUT/uml/"*.puml && echo "   Đã render PNG cho sơ đồ lớp."
else
  echo "   (Không có plantuml: chỉ sinh .puml, render sau bằng plantuml hoặc plantuml.com)"
fi

cd "$ROOT/backend"
SUMMARY="$OUT/tests/summary.txt"
: > "$SUMMARY"
record() { printf '%s=%s\n' "$1" "$2" | tee -a "$SUMMARY"; }
record commit "$SHA"
record go_version "$(go env GOVERSION)"

echo "== [2/4] Build, gofmt, go vet"
if go build ./... >"$OUT/tests/build.txt" 2>&1; then record build pass; else record build FAIL; fi
fmt_files="$(gofmt -l cmd internal api migrations || true)"
if [[ -z "$fmt_files" ]]; then record gofmt pass; else record gofmt FAIL; echo "$fmt_files" >"$OUT/tests/gofmt.txt"; fi
if go vet ./... >"$OUT/tests/vet.txt" 2>&1; then record vet pass; else record vet FAIL; fi

RACE_FLAG=()
if [[ "${RACE:-1}" == "1" ]] && command -v gcc >/dev/null 2>&1 && [[ "$(go env CGO_ENABLED)" == "1" ]]; then
  RACE_FLAG=(-race)
fi
record race "${RACE_FLAG[*]:-off}"

count_json() {
  "$PY" - "$1" <<'PY'
import json, sys, collections
c = collections.Counter()
for line in open(sys.argv[1], encoding="utf-8"):
    try:
        x = json.loads(line)
    except ValueError:
        continue
    if x.get("Test") and x.get("Action") in ("pass", "fail", "skip"):
        c[x["Action"]] += 1
print(f"pass={c['pass']} fail={c['fail']} skip={c['skip']}")
PY
}

coverage_by_pkg() {
  "$PY" - "$1" <<'PY'
import sys, collections
blocks = {}
for line in open(sys.argv[1], encoding="utf-8"):
    if line.startswith("mode:"):
        continue
    key, stmts, count = line.rsplit(" ", 2)
    stmts, count = int(stmts), int(count)
    old = blocks.get(key, (stmts, 0))
    blocks[key] = (stmts, max(old[1], count))
tot = collections.Counter(); cov = collections.Counter()
for key, (stmts, count) in blocks.items():
    pkg = key.split(":")[0].rsplit("/", 1)[0].split("/")[-1]
    tot[pkg] += stmts
    if count > 0:
        cov[pkg] += stmts
print(" ".join(f"{p}={100*cov[p]/tot[p]:.2f}%" for p in sorted(tot)))
PY
}

echo "== [3/4] Unit test (không cần Docker)"
go test -count=1 ${RACE_FLAG[@]+"${RACE_FLAG[@]}"} -json ./... >"$OUT/tests/unit.jsonl" 2>"$OUT/tests/unit.stderr" || true
record unit_tests "$(count_json "$OUT/tests/unit.jsonl")"

echo "== [4/4] Integration test toàn bộ backend (cần 'make deps' đang chạy)"
if [[ "${SKIP_INTEGRATION:-0}" == "1" ]]; then
  record integration_tests "SKIPPED (SKIP_INTEGRATION=1)"
else
  go test -tags integration -count=1 -timeout 20m ${RACE_FLAG[@]+"${RACE_FLAG[@]}"} \
    -coverpkg=./internal/modules/inventory/,./internal/modules/accounts/ \
    -coverprofile="$OUT/tests/coverage.out" -json ./... \
    >"$OUT/tests/integration.jsonl" 2>"$OUT/tests/integration.stderr" || true
  record integration_tests "$(count_json "$OUT/tests/integration.jsonl")"
  if [[ -s "$OUT/tests/coverage.out" ]]; then
    record coverage "$(coverage_by_pkg "$OUT/tests/coverage.out")"
  fi
fi

if git rev-parse -q --verify before-refactor >/dev/null; then
  if git diff --quiet before-refactor -- api/openapi.json migrations; then
    record contract_unchanged "yes (openapi.json, migrations giống tag before-refactor)"
  else
    record contract_unchanged "NO — openapi.json hoặc migrations đã đổi!"
  fi
fi

echo
echo "Xong. Kết quả: docs/refactor/$LABEL/ (metrics.md, uml/, tests/summary.txt)"
grep -E 'FAIL|fail=[1-9]|pass=0 |NO —' "$SUMMARY" && { echo "⚠️  Có mục không đạt, xem log trong docs/refactor/$LABEL/tests/"; exit 1; } || true

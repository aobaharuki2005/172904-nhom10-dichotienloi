#!/usr/bin/env bash
# Kiểm tra máy đã đủ công cụ cho đợt refactor chưa.
#   bash scripts/refactor/check-env.sh
set -uo pipefail
ok=0
check() {
  local name="$1" cmd="$2" hint="$3"
  if out="$(eval "$cmd" 2>&1)"; then
    printf '✅ %-16s %s\n' "$name" "$(echo "$out" | head -n1)"
  else
    if [[ "${4:-}" == "optional" ]]; then
      printf '⚠️  %-16s %s\n' "$name" "$hint"
    else
      printf '❌ %-16s %s\n' "$name" "$hint"; ok=1
    fi
  fi
}
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
check "git repo"      "git -C '$ROOT' rev-parse --short HEAD" "Chạy trong thư mục repo đã clone"
check "go 1.26.11"    "cd '$ROOT/backend' && go version | grep -q go1.26.11 && go version" "Cài Go 1.26.11 (CI khóa đúng bản này)"
check "python3"       "python3 --version || python --version" "sudo apt install python3"
check "docker"        "docker info --format '{{.ServerVersion}}'" "Bật Docker Desktop + WSL integration"
check "docker compose" "docker compose version" "Cần Docker Compose v2"
check "gcc (cho -race)" "gcc --version" "sudo apt install build-essential (hoặc chạy RACE=0)"
check "pdftotext"     "pdftotext -v 2>&1 | head -n1" "sudo apt install poppler-utils (test xuất PDF cần)"
check "plantuml"      "plantuml -version | head -n1" "Tùy chọn: sudo apt install plantuml để render PNG" optional
check "claude"        "claude --version" "Cài Claude Code: xem https://docs.claude.com"
check "infra (deps)"  "cd '$ROOT/backend' && docker compose ps --status running --format '{{.Service}}' | sort | tr '\n' ' ' | grep -q 'postgres' && echo running" "bash scripts/refactor/bootstrap.sh (hoặc: cd backend && make init && make deps)" "$([[ "${NO_INFRA:-0}" == 1 ]] && echo optional)"

branch="$(git -C "$ROOT" branch --show-current 2>/dev/null)"
if [[ "$branch" == "baocao" ]]; then
  echo "⚠️  Đang ở nhánh baocao — hãy tạo nhánh riêng: git switch -c refactor/tkxdpm"; ok=1
else
  echo "✅ nhánh           $branch"
fi
if git -C "$ROOT" rev-parse -q --verify before-refactor >/dev/null; then
  echo "✅ tag before-refactor có sẵn"
else
  echo "ℹ️  Chưa có tag before-refactor (tạo ở Bước 1 trong docs/refactor/README.md)"
fi
exit $ok

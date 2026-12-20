#!/usr/bin/env bash
# Chuẩn bị nhánh refactor riêng và môi trường. Chạy lại nhiều lần vẫn an toàn.
#   bash scripts/refactor/bootstrap.sh            # tạo nhánh, commit bộ công cụ, tag, bật hạ tầng, kiểm tra
#   NO_INFRA=1 bash scripts/refactor/bootstrap.sh # bỏ qua bước bật Docker
set -euo pipefail

BRANCH="${REFACTOR_BRANCH:-refactor/tkxdpm}"
BASE="${REFACTOR_BASE:-baocao}"
TAG="before-refactor"

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "❌ Không ở trong repo git." >&2; exit 1; }
cd "$ROOT"
[[ -d backend && -f AGENTS.md ]] || { echo "❌ $ROOT không phải repo Đi chợ tiện lợi (thiếu backend/ hoặc AGENTS.md)." >&2; exit 1; }
PY="$(command -v python3 || command -v python || true)"
[[ -n "$PY" ]] || { echo "❌ Cần python3." >&2; exit 1; }

TOOLING=(CLAUDE.md .claude/settings.json .claude/commands docs/refactor tools/refactor-metrics scripts/refactor)

echo "== [1/5] Kiểm tra working tree"
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "❌ Có thay đổi chưa commit trong các file đã theo dõi. Commit hoặc stash trước:" >&2
  git status --short --untracked-files=no >&2
  exit 1
fi

echo "== [2/5] Nhánh $BRANCH"
current="$(git branch --show-current)"
if [[ "$current" == "$BRANCH" ]]; then
  echo "   Đang ở $BRANCH."
elif git show-ref --verify --quiet "refs/heads/$BRANCH"; then
  git switch "$BRANCH"
else
  git fetch --quiet origin "$BASE" 2>/dev/null || echo "   (Không fetch được origin/$BASE, dùng bản local.)"
  if git show-ref --verify --quiet "refs/remotes/origin/$BASE"; then
    start="origin/$BASE"
  elif git show-ref --verify --quiet "refs/heads/$BASE"; then
    start="$BASE"
  else
    echo "❌ Không tìm thấy nhánh $BASE (local hoặc origin)." >&2; exit 1
  fi
  git switch --no-track -c "$BRANCH" "$start"
  echo "   Đã tạo $BRANCH từ $start ($(git rev-parse --short HEAD))."
fi

echo "== [3/5] Commit bộ công cụ refactor và tag $TAG"
existing=()
for p in "${TOOLING[@]}"; do [[ -e "$p" ]] && existing+=("$p"); done
[[ ${#existing[@]} -gt 0 ]] || { echo "❌ Chưa có bộ file refactor trong repo (giải nén payload trước)." >&2; exit 1; }
git add -- "${existing[@]}"
if git diff --cached --quiet; then
  echo "   Bộ công cụ đã được commit từ trước."
else
  if git rev-parse -q --verify "$TAG" >/dev/null && ! git diff --cached --quiet -- backend; then
    echo "❌ Đang thêm thay đổi trong backend/ sau khi đã có tag." >&2; exit 1
  fi
  git commit -q -m "chore(refactor): thêm bộ công cụ đo và kế hoạch refactor" \
    -m "Nhánh refactor riêng cho môn Thiết kế và Xây dựng Phần mềm; chưa đổi code backend."
  echo "   Đã commit $(git rev-parse --short HEAD)."
fi
if git rev-parse -q --verify "$TAG" >/dev/null; then
  if [[ -n "$(git diff --name-only "$TAG" HEAD -- backend)" ]]; then
    echo "   Tag $TAG đã có; backend đã thay đổi kể từ tag (đang refactor dở) — giữ nguyên tag."
  else
    echo "   Tag $TAG đã có."
  fi
else
  git tag "$TAG"
  echo "   Đã tạo tag $TAG tại $(git rev-parse --short HEAD)."
fi

echo "== [4/5] Hạ tầng test (Postgres, Redis, S3, Mailpit)"
if [[ "${NO_INFRA:-0}" == "1" ]]; then
  echo "   Bỏ qua (NO_INFRA=1)."
else
  (
    cd backend
    "$PY" scripts/dev.py init
    docker compose up -d --wait postgres redis s3 mailpit
  ) || { echo "❌ Không bật được hạ tầng. Kiểm tra Docker đang chạy rồi chạy lại script." >&2; exit 1; }
fi

echo "== [5/5] Kiểm tra môi trường"
bash scripts/refactor/check-env.sh || { echo "❌ Môi trường chưa đủ, xem các dòng ❌ ở trên." >&2; exit 1; }

echo
echo "✅ Sẵn sàng trên nhánh $BRANCH (tag $TAG = $(git rev-parse --short "$TAG"))."
echo "   Tiếp theo: bash scripts/refactor/measure.sh before"

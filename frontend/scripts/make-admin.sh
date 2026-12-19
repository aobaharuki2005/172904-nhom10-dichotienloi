#!/usr/bin/env bash
# Chỉ cho dev: cấp quyền quản trị cho một tài khoản đã đăng ký trên DB local của backend (compose project dicho-dev).
# Token cũ bị từ chối vì claim role không khớp; app tự refresh hoặc đăng nhập lại để nhận vai trò mới.
set -euo pipefail
email="${1:?Cách dùng: scripts/make-admin.sh <email> [user|admin]}"
role="${2:-admin}"
[[ "$role" == "user" || "$role" == "admin" ]] || { echo "Vai trò phải là user hoặc admin" >&2; exit 2; }
cd "$(dirname "$0")/../../backend"
docker compose exec -T postgres psql -U dicho -d "${TEST_DB_NAME:-dicho_test}" -v ON_ERROR_STOP=1 \
  -v email="$email" -v role="$role" <<'SQL'
UPDATE identity.users SET system_role = :'role' WHERE lower(email) = lower(:'email') AND deleted_at IS NULL
RETURNING email, system_role, status;
SQL

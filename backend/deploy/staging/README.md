# Dicho staging stack trên Lima VM (`dicho-stage`)

Stack staging chạy backend “Đi chợ tiện lợi” trên VM Lima `dicho-stage`
(Ubuntu 26.04 arm64) theo mô hình service discovery + scheduler + reverse
proxy HTTPS nội bộ:

- **Dữ liệu (giữ nguyên rootless Docker Compose):** PostgreSQL `55532`, Redis
  `56479`, SeaweedFS S3 `59100`, Mailpit SMTP `51125` / UI `58125`, chỉ bind
  `127.0.0.1` trong VM. Volume `dicho-stage_postgres-data` và
  `dicho-stage_s3-data` được giữ nguyên, không xoá dữ liệu demo đã seed.
- **Consul 2.1.1** (systemd, user `dicho`, loopback `8500`): ACL bật
  (`default_policy = "deny"`), lưu secret runtime, TLS nội bộ, token Traefik và
  catalog service.
- **Nomad 2.1.1** (systemd, root, loopback `4646`): server + client một node,
  ACL bật, `raw_exec` chạy task bằng service account `dicho` (uid/gid 501).
  Job: `dicho-migrate` (batch), `dicho-api`, `dicho-worker`, `dicho-traefik`
  (system). API/worker không tự migrate (`AUTO_MIGRATE=false`).
- **Traefik 3.6.25** (Nomad job, `127.0.0.1:80/443`, metrics `127.0.0.1:8082`):
  TLS bằng CA nội bộ, router API lấy từ Consul Catalog qua tag của Nomad
  service; các UI dùng file provider + basic auth.

Container compose `app` cũ đã được dừng/xoá bởi provisioning để không trùng
với API của Nomad.

## Endpoint

| URL | Mục đích | Ghi chú |
| --- | --- | --- |
| `https://api.dicho.localhost` | Backend API | `/readyz` trả `{"code":1000,"data":{"status":"ok"}}` |
| `https://files.dicho.localhost` | SeaweedFS S3 public | `S3_PUBLIC_ENDPOINT` |
| `https://traefik.dicho.localhost` | Traefik dashboard/API | basic auth `admin` |
| `https://consul.dicho.localhost` | Consul UI | basic auth `admin` |
| `https://mail.dicho.localhost` | Mailpit UI | basic auth `admin` |
| `http://<host>:80` | Traefik web | tự chuyển hướng 301 sang HTTPS |

Mật khẩu dashboard nằm trong VM tại
`/etc/dicho/secrets/traefik-dashboard.password` (0600, chỉ đọc bằng `sudo`).
Không chép mật khẩu/token/API key vào repo hoặc log.

Phía host macOS, `*.dicho.localhost` phân giải về `127.0.0.1`; Lima tự
port-forward `127.0.0.1:80/443` từ VM. CA công khai được xuất ra
`~/.local/share/dicho-dev/vm-stage/dicho-ca.crt` để `curl --cacert` và
`xcrun simctl keychain <udid> add-root-cert` tin cậy trên simulator iOS.

## Bí mật & cấu hình

Secret runtime chỉ nằm trong Consul KV (tiền tố `dicho/`) và được Nomad
template ghi thành file `0600` trong thư mục local của allocation:

| Khoá Consul KV | Dùng cho |
| --- | --- |
| `dicho/runtime/database_url` | PostgreSQL |
| `dicho/runtime/redis_url` | Redis |
| `dicho/runtime/s3_access_key`, `dicho/runtime/s3_secret_key` | SeaweedFS |
| `dicho/runtime/signing_key` | JWT signing key |
| `dicho/runtime/queue_key` | River/queue key |
| `dicho/runtime/gemini_api_key` | Google Gemini (`AI_PROVIDER=gemini`, `gemini-3.1-flash-lite`) |
| `dicho/tls/ca_cert`, `server_cert`, `server_key` | TLS nội bộ cho Traefik |
| `dicho/traefik/dashboard_users` | Basic auth dashboard/UI |
| `dicho/consul/traefik_token` | Token Consul ít quyền cho Traefik Catalog |

Token quản trị chỉ ở file root-only trong `/etc/dicho/secrets/`:
`consul-master.token`, `consul-nomad.token`, `consul-traefik.token`,
`nomad-management.token`. `seed_consul.py` không in giá trị bí mật.

Nguồn API key Gemini khi provisioning:
`~/dicho-stage/secrets/gemini.key` trong VM (0600). Key từng bị dán vào chat,
nên **xoay key mới sau khi xong việc staging** rồi cập nhật lại file này và
chạy lại `deploy.sh` (hoặc cập nhật KV `dicho/runtime/gemini_api_key`).

## Gửi thư từ staging

Mặc định API và worker dùng Mailpit tại `127.0.0.1:51125`. Để gửi thư ra
ngoài, đặt bốn khóa Consul `dicho/runtime/smtp_addr`,
`dicho/runtime/smtp_from`, `dicho/runtime/smtp_user` và
`dicho/runtime/smtp_password`. Gmail dùng `smtp.gmail.com:587` với STARTTLS,
địa chỉ gửi được Gmail cho phép và mật khẩu ứng dụng của tài khoản gửi.
Giữ mật khẩu trong Consul, cấp qua tệp cấu hình quyền đọc hạn chế hoặc stdin.
Template Nomad ghi biến môi trường vào tệp quyền `0600` và khởi động lại tác vụ
khi cấu hình thay đổi. Worker gửi thư xác thực, đặt lại mật khẩu và thông báo
tài khoản qua cùng bộ mẫu HTML có bản văn bản thuần.

## Chạy bản dev trên iPhone khi đổi mạng

Trên máy Mac đã được cấu hình cho demo, dừng Terminal Metro cũ bằng
`Ctrl+C` rồi chạy:

```bash
~/.local/share/dicho-dev/iphone-lan/demo.sh
```

Lệnh kiểm tra VM, lấy IP LAN hiện tại, cấp lại chứng chỉ gateway cho IP mới
bằng cùng CA và chạy Metro. Mở bản dev trên iPhone rồi quét QR mới trong
Terminal. iPhone và Mac cần ở cùng mạng có thể liên lạc với nhau. Nếu iPhone
đã tin cậy CA demo thì có thể dùng lại chứng chỉ gốc. Khi vừa đổi biểu tượng,
cần cài lại bản native để biểu tượng ngoài màn hình chính được cập nhật.

## Tri thức nấu ăn (RAG)

API tự đồng bộ corpus tiếng Việt nhúng trong binary (`internal/modules/knowledge/data/corpus.json`, 10 tài liệu) vào schema `knowledge` khi khởi động; worker chỉ kiểm tra và bỏ qua tài liệu đã có cùng checksum. Mặc định dùng embedder cục bộ xác định (`KNOWLEDGE_EMBED_PROVIDER=local`, `local-hash-v1`, 768 chiều) nên không cần thêm secret hay dịch vụ ngoài.

Biến môi trường tuỳ chọn (chưa đặt trong job staging):

- `KNOWLEDGE_INGEST=false` để tắt đồng bộ lúc khởi động.
- `KNOWLEDGE_EMBED_PROVIDER=gemini` + `KNOWLEDGE_EMBED_MODEL=gemini-embedding-001` dùng chung `GEMINI_API_KEY_FILE`.
- `QDRANT_URL`, `QDRANT_COLLECTION` (mặc định `dicho_knowledge`), `QDRANT_API_KEY` để dùng thêm Qdrant; nếu không đặt, tìm kiếm dùng vector JSONB trong PostgreSQL.

Endpoint thành viên: `GET /it4788/v1/spaces/{sid}/knowledge/search?q=...&limit=...` (mã `AI03`, tối đa 20 kết quả, mặc định 5). Gợi ý AI (`mealai`) tự chèn tối đa 3 đoạn trích giới hạn 600 ký tự làm `guidance` khi có ứng viên.

## Cấu trúc thư mục

```
backend/deploy/staging/
├── deploy.sh                 # wrapper chạy trên host macOS
├── consul.hcl.in             # config Consul (placeholder master token)
├── nomad.hcl.in              # config Nomad (placeholder Consul token)
├── systemd/                  # unit Consul & Nomad
├── nomad/*.nomad.hcl         # job API, worker, migrate, Traefik
└── scripts/
    ├── provision.sh          # cài binary, systemd, seed Consul KV (root trong VM)
    ├── seed_consul.py        # ACL, token, TLS, KV, dashboard password
    └── deploy_jobs.sh        # render job, chạy migration + job, chờ HTTPS ready
```

## Triển khai

Điều kiện đã có trên VM `dicho-stage`:

1. `~/dicho-stage/backend` có `.env`, `.local/signing.key`, `.local/queue.key`.
2. `~/dicho-stage/secrets/gemini.key` tồn tại (0600).
3. Rootless Docker đang chạy; image `dicho-backend:local` và `traefik:v3.6`
   đã có; các container `postgres`, `redis`, `s3`, `mailpit` đang healthy.

Chạy từ host:

```bash
cd backend/deploy/staging
./deploy.sh
```

Lệnh trên sẽ:

1. Đồng bộ thư mục `backend/deploy/staging` vào VM `~/dicho-stage/deploy`.
2. Chạy `provision.sh` bằng `sudo` trong VM: đảm bảo binary Consul/Nomad,
   `dicho` binary, Traefik; cài systemd unit; khởi động Consul; seed ACL,
   token, TLS, secret KV; khởi động Nomad; bootstrap ACL; dừng container
   compose `app`.
3. Render UID/GID của user `dicho` vào job specs, chạy `dicho-migrate` và chờ
   migration hoàn tất, rồi deploy `dicho-api`, `dicho-worker`,
   `dicho-traefik`. Sau khi cài binary mới vào `/opt/dicho/bin`, script
   restart tại chỗ `dicho-api` và `dicho-worker` để tiến trình cũ không giữ
   binary cũ khi job spec không đổi, rồi chờ HTTPS `/readyz`.
4. Xuất `/etc/dicho/traefik/ca.crt` ra
   `~/.local/share/dicho-dev/vm-stage/dicho-ca.crt`.
5. Thêm CA vào keychain các iOS Simulator đang boot (nếu có `xcrun`).

Tuỳ chọn:

```bash
./deploy.sh --rotate-tls            # tạo lại CA + cert server (nhớ trust lại CA)
./deploy.sh --no-trust-simulators   # không đụng keychain simulator
```

`provision.sh` idempotent: giữ dữ liệu Consul, token, KV, TLS trừ khi
`--rotate-tls`; giữ volume PostgreSQL/SeaweedFS. Chạy lại an toàn sau khi sửa
job spec hoặc code backend (nhớ rebuild image `dicho-backend:local` trong VM
trước nếu code đã đổi).

## Kiểm chứng nhanh

```bash
CA=~/.local/share/dicho-dev/vm-stage/dicho-ca.crt

# API qua HTTPS
curl -fsS --cacert "$CA" https://api.dicho.localhost/readyz

# TLS cert SAN
openssl s_client -connect 127.0.0.1:443 -servername api.dicho.localhost \
  -CAfile "$CA" </dev/null 2>/dev/null | grep -E 'subject=|Verify return code'

# Trạng thái trong VM
limactl shell dicho-stage -- bash -lc '
  export NOMAD_ADDR=http://127.0.0.1:4646
  export NOMAD_TOKEN=$(sudo cat /etc/dicho/secrets/nomad-management.token)
  /opt/dicho/bin/nomad job status
'
```

Kiểm tra UI (mong đợi `401` khi không auth, có auth trả `302/301/200`):

```bash
for h in traefik.dicho.localhost consul.dicho.localhost mail.dicho.localhost; do
  curl -sS -o /dev/null -w "$h noauth=%{http_code}\n" --cacert "$CA" "https://$h/"
done
```

Kiểm tra Gemini/AI qua API (worker + Consul KV):
`POST /it4788/v1/auth/login` với `hieu@example.com` / `MatKhau123`, lấy token
và `sid` nhóm Gia đình từ `GET /it4788/v1/spaces`; sau đó
`POST /it4788/v1/spaces/{sid}/ai-recommendations` với body
`{"servings":3,"limit":3}` và header `Idempotency-Key: <uuid>`, rồi poll
`GET .../ai-recommendations/{jobId}` đến khi `status = ready`.
Lưu ý: `servings` phải biểu diễn chính xác lượng nguyên liệu; dữ liệu mẫu
hiện cho phép `servings = 3` (không phải 2/4).

## Kiểm chứng app iOS/iPadOS Simulator

1. Trust CA (đã làm tự động bởi `deploy.sh`, hoặc thủ công):
   ```bash
   for udid in $(xcrun simctl list devices booted -j | python3 -c 'import json,sys
   for r,ds in json.load(sys.stdin)["devices"].items():
     if "SimRuntime.iOS-" in r:
       for d in ds:
         if d.get("state")=="Booted": print(d["udid"])'); do
     xcrun simctl keychain "$udid" add-root-cert ~/.local/share/dicho-dev/vm-stage/dicho-ca.crt
   done
   ```
2. Khởi động lại Metro với API HTTPS (biến `EXPO_PUBLIC_*` được nhúng lúc
   bundle; phải tắt Metro cũ cùng cổng):
   ```bash
   cd frontend
   EXPO_PUBLIC_API_URL=https://api.dicho.localhost \
     npx expo start --dev-client --localhost --port 8086
   ```
3. Cài/khởi chạy app dev build trên simulator với
   `--initialUrl 'http://127.0.0.1:8086/?__expo_disable_fab=1&...'`.
4. Luồng đã kiểm chứng trên simulator:
   - iPhone 18 Pro: đăng xuất/đăng nhập lại bằng `hieu@example.com` /
     `MatKhau123` qua HTTPS; chọn `Nhóm Gia đình`; tab `Mua sắm` tải danh
     sách; mở `Gợi ý món ăn` → `Gợi ý bằng AI` → `Đồng ý và gửi` → hiển thị
     `Gợi ý AI: Trứng xào cà chua`, `Gợi ý AI: Canh chua cá lóc` (Gemini qua
     worker + Consul KV).
   - iPad mini: đăng nhập `admin@example.com` / `MatKhau123`; trang `Quản trị`
     hiển thị đủ mục; mở `Nhật ký quản trị` thấy bản ghi cập nhật tài khoản
     `quan@example.com`. Bố cục iPad dùng toàn bộ chiều ngang, không lỗi.

Quirk đã gặp khi automation: trên iOS simulator, nút `done` của bàn phím
submit form đăng nhập; dialog `Save Password?` của iOS không nằm trong
accessibility hierarchy của Maestro — tap theo toạ độ (ví dụ `40%,61%` trên
iPad mini) để chọn `Not Now`.

## Kiểm chứng đã chạy (17/12/2026)

- `./deploy.sh` end-to-end idempotent: Consul/Nomad/Traefik lên, migration
  `v6` complete, API/worker/Traefik running, `https://api.dicho.localhost/readyz`
  trả 200, CA được trust trong cả hai simulator.
- Traefik routers enabled: `dicho-api@consulcatalog`, `traefik-dashboard@file`,
  `consul-ui@file`, `mailpit-ui@file`, `files-s3@file`; TLS verify OK.
- API HTTPS: login, spaces, recipe suggestions, AI recommendations (Gemini)
  đều chạy; worker xử lý job async thành công.
- App simulator: login lại qua HTTPS, dữ liệu nhóm Gia đình, shopping list,
  AI UI và admin/audit trên iPad đều hoạt động.

## Ghi chú vận hành / xử lý sự cố

- Nomad `raw_exec` với user `dicho`: file template nằm trong
  `${NOMAD_TASK_DIR}` = `<alloc>/<task>/local/...`; destination trong job
  spec phải là `local/...` để khớp đường dẫn env. `/var/lib/dicho/nomad`
  cần mode `0711` để user `dicho` đi tới thư mục alloc; các thư mục con vẫn
  `0700` của Nomad.
- Lima VM không cung cấp thông tin cpuset cho CPU fingerprint của Nomad, nên
  `nomad.hcl.in` đặt `cpu_total_compute = 4000` trong block `client` để
  scheduler có tài nguyên.
- Nomad 2.1 mặc định template dùng workload identity token; stack một node
  này bật `use_client_consul_token = true` để template đọc KV bằng token
  Consul ít quyền của agent (`dicho-nomad-agent`, chỉ đọc `dicho/`).
- Consul service của API/worker đặt `address = "127.0.0.1"` để health check
  và Traefik trỏ đúng loopback (nếu không Nomad dùng IP node `192.168.5.15`,
  check critical và Traefik bỏ qua endpoint).
- `dicho-migrate` là batch job riêng; chạy lại bình thường tạo job version
  mới. Không bật `AUTO_MIGRATE=true` cho API/worker.
- Khi cần dừng stack: `nomad job stop dicho-api dicho-worker dicho-traefik`
  (hoặc `systemctl stop nomad consul`); dữ liệu PostgreSQL/S3 vẫn nằm trong
  volume Docker Compose, không bị xoá.
- App Store vẫn còn các blocker bên ngoài (Apple Developer team, domain/HTTPS
  production thật, privacy/terms URL) — stack staging này chỉ phục vụ kiểm
  chứng nội bộ.

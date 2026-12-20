# Nhật ký refactor

Claude Code cập nhật bảng này sau mỗi bước (trong cùng commit của bước đó).

| Bước | Trạng thái | Commit | Test đã chạy (lệnh, kết quả) | Ghi chú / lệch so với PLAN |
|---|---|---|---|---|
| R00 | DONE | `8933ecb` | `measure.sh before`: unit 295 đạt; integration 862 đạt, 0 trượt, 0 bỏ qua (có `-race`) | Claude thực hiện theo `refactor-all.md`; xem "Môi trường chạy" |
| R01 | DONE | `f3f81f2` | gofmt, vet, unit 16 đạt, integration 669 đạt (5 package), 0 trượt | Thêm `lot_test.go` (không cần DB). `parseLotDate` tách thành hàm thuần. |
| R02 | DONE | `0c3bb53` | gofmt, vet, unit 19 đạt, integration 672 đạt (5 package), 0 trượt | Chuỗi `lifecycle` trong JSON và CSDL giữ nguyên. |
| R03 | DONE | `c3376c4` | gofmt, vet, unit 22 đạt, integration 675 đạt (5 package), 0 trượt | `cook_preview.go` đổi một dòng sang `fefoStrategy.Plan` vì hàm cờ cũ đã bỏ. |
| R04 | DONE | `8296a30` | gofmt, vet, unit 22 đạt, integration 675 đạt (5 package), 0 trượt | Bốn interface thay vì một (ISP). Bốn câu INSERT biến động gộp một, dữ liệu lưu không đổi. |
| R05 | DONE | `30e4b33` | gofmt, vet, unit 33 đạt, integration 686 đạt (5 package), 0 trượt | Thêm `lot_service_test.go`: kiểm thử `Consume` bằng repository giả, không cần Postgres. |
| R06 | DONE | `824aec1` | gofmt, vet, unit 33 đạt, integration **toàn bộ backend** 883 đạt, 0 trượt | Hàm trộn tầng của inventory 17 → 13; phần còn lại là shopping và UC12 (ngoài phạm vi). Bỏ một tham số bool phát sinh ở R05. |
| R07 | DONE | `8a05d0a` | unit 39, tích hợp 692 (5 gói), 0 lỗi | luật nhóm kiểm thử được không cần Postgres |
| R08 | DONE | `a802a69` | unit 43, tích hợp 696 (5 gói), 0 lỗi | test thay được bộ sinh mã và bộ thông báo |
| R09 | DONE | `b77a178` | unit 43, tích hợp 696 (5 gói), 0 lỗi | tách ba repository theo bảng thay vì một interface lớn (ISP) |
| R10 | DONE | `d655a17` | unit 50, tích hợp 703 (5 gói), 0 lỗi | cấu hình đọc trễ qua groupSettings vì InviteBaseURL và ValidateMedia gán sau New |
| R11 | DONE | `9c9db49`, `9834cc2` | unit 50, tích hợp **toàn bộ backend** 900, 0 lỗi | Phần nhóm không còn hàm trộn tầng. `9834cc2` sửa hai điểm lệch tiêu chí thấy được sau lần đo "sau" đầu tiên: `TransferLeader` CC 11 và một câu `SET LOCAL` còn trong service; sau đó đo lại toàn bộ |
| R12 | DONE | xem `git log` | `measure.sh after`: unit 333 đạt; integration 900 đạt, 0 trượt, 0 bỏ qua (có `-race`); `contract_unchanged=yes` | COMPARISON.md và REPORT.md |

Trạng thái: `TODO` · `DOING` · `DONE` (test đạt, đã commit) · `SKIPPED` (ghi lý do) · `BLOCKED` (ghi điều kiện thiếu).

## Quyết định thiết kế phát sinh

<!-- Ghi các lựa chọn khác PLAN và lý do -->

### Môi trường chạy

- Máy Windows chưa có Go và WSL Ubuntu. Mọi lệnh chạy trong container Linux (Go 1.26.11, gcc, pdftotext, plantuml) trên Docker Desktop; code là bản clone riêng dùng xuống dòng LF.
- `check-env.sh` báo ❌ ở đúng một dòng: `claude` không có trong container. Claude Code điều khiển container từ bên ngoài, nên việc build, test và đo không bị ảnh hưởng. Các dòng bắt buộc khác đạt.
- Lần đo "trước" đầu tiên trượt 1 test: `TestRedisRateLimitSharesAtomicQuotaAcrossInstances` (`degraded=true`). Nguyên nhân là cầu nối mạng `socat` quá chậm so với giới hạn 150 ms của limiter. Đã nối thẳng bằng `TEST_REDIS_URL` và `TEST_DATABASE_URL` (bộ test hỗ trợ sẵn), chạy riêng test này 10/10 lần đạt, rồi đo lại toàn bộ. Không sửa code để test đạt.
- Postgres của container test tắt `fsync`, `synchronous_commit`, `full_page_writes` để chạy nhanh hơn, ở lần đo "trước" chính thức và mọi lần chạy sau đó.

### Rà soát PLAN

Đã đối chiếu S-01…S-15 với code: các smell đều đúng vị trí. Không có vấn đề chặn. Điều chỉnh nhỏ khi thực hiện:

1. **Phạm vi A giữ đúng UC11, UC13 và `Consume`.** `getLot` chuyển theo vì nằm trong `http.go` và dùng chung `Movement`. Xem/lọc/tìm lô của UC12 (`listLots`, `summarizeLots`, `SearchLotsPage`) giữ nguyên, nên tiêu chí "không còn hàm lô nào trộn HTTP + SQL" của R06 chỉ áp dụng cho phần trong phạm vi.
2. **Repository tách theo vai trò** (ISP): `lotRepository`, `stockRepository`, `movementRepository`, `lotDefaults` ở inventory; `groupRepository`, `memberRepository`, `inviteRepository` ở accounts. Một interface duy nhất sẽ có hơn 20 method.
3. **`lotState` giữ lại** vì có quy tắc thật: chỉ lô `active` mới bỏ được; lô `consumed`/`discarded` mở lại được khi sửa lượng còn lại. CSDL cũng có ràng buộc `(lifecycle='active') = (remaining_qty>0)`.
4. **Bốn câu `INSERT INTO pantry.stock_movements`** gộp thành một. Cột trước đây bỏ trống nay ghi đúng giá trị mặc định (`reason=''`, `actor_id`/`meal_id` NULL), nên dữ liệu lưu không đổi.
5. **`CreateLot` đọc lại lô** bằng cùng câu SELECT với `getLot` (thêm `deleted_at IS NULL`). Lô vừa tạo luôn thỏa điều kiện này.
6. `date`, `expiry`, `reminderDays`, `member`, `version` vẫn còn ở `Service` dưới dạng hàm ủy quyền, vì shopping và UC12 (ngoài phạm vi) đang gọi.
7. `accounts.Service.InviteBaseURL` và `ValidateMedia` được gán sau `New`, nên `groupService` đọc trễ qua interface `groupSettings`.

8. PNG trong `before/uml` được render lại với `-charset UTF-8` vì bản đầu lỗi chữ tiếng Việt; nội dung `.puml` không đổi.

## Đề xuất ngoài phạm vi

<!-- Những chỗ thấy nên refactor nhưng không làm trong đợt này -->

- UC12 (`pagination.go: listLots`, `pantry_summary.go: summarizeLots`): handler vẫn trộn HTTP và SQL; nên tách như phạm vi A.
- Shopping (`http.go`, `shopping.go`) và phần còn lại của `accounts.Service` (auth, OTP, danh mục, quản trị) có cùng smell S-01, S-02, S-09.
- `overwrittenFields` và hàm đọc `If-Match` bị lặp giữa inventory và accounts; nên đưa về `platform`.

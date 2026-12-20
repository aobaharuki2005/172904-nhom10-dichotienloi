@AGENTS.md

# Phiên refactor môn Thiết kế và Xây dựng Phần mềm (IT4490)

Phần này áp dụng cho nhánh riêng `refactor/tkxdpm` (tạo từ `baocao` bằng `scripts/refactor/bootstrap.sh`) và **ghi đè** các quy tắc Git trong AGENTS.md khi hai bên mâu thuẫn: mọi commit chỉ nằm trên `refactor/tkxdpm`, không commit vào `baocao`, không merge, không push.

Chạy trọn quy trình (tiếp tục được khi bị ngắt): làm theo `.claude/commands/refactor-all.md` (lệnh `/refactor-all`).

## Mục tiêu
Refactor 2 phạm vi trong backend theo kiến thức môn học (phân tầng, coupling/cohesion, SOLID, GRASP, design pattern) **mà không đổi hành vi**, rồi đo và so sánh trước/sau.

- Kế hoạch chi tiết, danh sách bước R01–R12: `docs/refactor/PLAN.md` (đọc trước mỗi phiên).
- Tiêu chí của môn học: `docs/refactor/course/CHECKLIST.md`; slide bài giảng (nếu có) trong `docs/refactor/course/slides/`.
- Nhật ký tiến độ: `docs/refactor/LOG.md` (cập nhật sau mỗi bước).

## Phạm vi được sửa
- A. `backend/internal/modules/inventory/` — phần **lô thực phẩm** (UC11, UC13; `Consume` dùng cho UC19).
- B. `backend/internal/modules/accounts/` — phần **nhóm và mã mời** (UC05, UC06, UC07; hiện ở `groups.go`).
- Ngoài hai phạm vi trên: KHÔNG sửa (shopping, planning, auth/OTP, frontend, báo cáo LaTeX). Nếu thấy cần sửa, ghi vào mục "Đề xuất ngoài phạm vi" của LOG.md và hỏi.

## Ràng buộc bắt buộc
1. **Không đổi hành vi bên ngoài:** không sửa `backend/api/openapi.json`, `backend/migrations/`, mã lỗi, thông điệp lỗi (MSGxx), JSON response, route HTTP.
2. **Giữ chữ ký được nơi khác dùng:** `inventory.New`, `accounts.New`, mọi method exported của `Service`, và các định danh mà test đang gọi: `Allocate(lots, needed, today, explicit)`, `ExpiryState`, `totalCost`, `Movement`, `(*accounts.Service).joinAttempt`. Được biến chúng thành lớp mỏng ủy quyền (delegate) sang thiết kế mới.
3. **Không sửa test hiện có.** Được thêm test mới (khuyến khích unit test cho domain/strategy không cần DB). Nếu buộc phải sửa test cũ, dừng lại và hỏi.
4. Giữ trong **cùng package Go** (tách file + kiểu), không tạo package con, để tránh vòng import và giữ test nội bộ chạy được.
5. Mỗi bước nhỏ, chạy được độc lập. Sau mỗi bước:
   ```bash
   cd backend && test -z "$(gofmt -l internal)" && go vet ./internal/... \
     && go test -count=1 ./internal/modules/inventory/ ./internal/modules/accounts/ \
     && go test -tags integration -count=1 ./internal/modules/inventory/ ./internal/modules/accounts/ \
          ./internal/modules/planning/ ./internal/modules/mealai/ ./internal/app/
   ```
   (planning, mealai và app có test khởi tạo `inventory.New`/`accounts.New`.) Chỉ commit khi tất cả đạt.
   Trước bước cuối của mỗi phạm vi (R06, R11), chạy thêm toàn bộ: `go test -tags integration -count=1 ./...`. Không đánh dấu pass cho test chưa chạy (theo AGENTS.md).
6. Commit trên nhánh hiện tại, message dạng `refactor(inventory): <mô tả> ` kèm trailer `Refactor-ID: R0x` và dòng `Principle: <nguyên lý/pattern>`. **Không push, không merge, không tạo tag** trừ khi được bảo.
7. Không chạy `scripts/refactor/measure.sh` trừ khi được yêu cầu (lần đo before/after do người dùng chủ động).
8. Mỗi thay đổi thiết kế phải nêu được: smell nào (mã S-xx trong PLAN), nguyên lý nào bị vi phạm, nguyên lý/pattern nào áp dụng. Không thêm pattern chỉ để "có pattern" — nếu một bước trong PLAN tỏ ra thừa, đề xuất bỏ và hỏi.

## Quy ước đặt tên file sau refactor
- inventory: `lot.go`, `lot_state.go`, `allocation.go`, `lot_repository.go`, `lot_service.go`, `lot_handler.go` (shopping vẫn ở `http.go`, `shopping.go`).
- accounts: `group_domain.go`, `group_invite.go`, `group_notifier.go`, `group_repository.go`, `group_service.go`, `group_handler.go` (mọi file phần nhóm bắt đầu bằng `group` để script đo khớp `^group`).

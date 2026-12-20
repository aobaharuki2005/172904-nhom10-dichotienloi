---
description: Chạy trọn quy trình refactor trên nhánh riêng (bootstrap → đo trước → R01–R11 → đo sau → báo cáo). Chạy lại sẽ tiếp tục từ chỗ dừng.
argument-hint: "[tu-dong | tung-buoc] [chi-A]"
---
Chạy toàn bộ đợt refactor môn Thiết kế và Xây dựng Phần mềm. Tùy chọn: `$ARGUMENTS`
- `tu-dong` (mặc định): chạy liền các bước, chỉ dừng khi gặp lỗi không tự xử lý được hoặc câu hỏi chặn.
- `tung-buoc`: sau mỗi bước R0x, tóm tắt kết quả và chờ tôi trả lời "tiếp" mới làm bước sau.
- `chi-A`: chỉ làm phạm vi A (R01–R06), bỏ phạm vi B (ghi `SKIPPED` cho R07–R11 kèm lý do "người dùng chọn chỉ phạm vi A").

Trước khi bắt đầu, đọc `CLAUDE.md`, `docs/refactor/PLAN.md`, `docs/refactor/LOG.md`. Dùng danh sách việc (task list) để theo dõi các giai đoạn bên dưới. **Giai đoạn nào đã xong thì bỏ qua** (xem điều kiện "đã xong").

## Giai đoạn 1 — Nhánh riêng và môi trường
- Đã xong nếu: đang ở nhánh `refactor/tkxdpm`, có tag `before-refactor`, `bash scripts/refactor/check-env.sh` thoát 0.
- Làm: `bash scripts/refactor/bootstrap.sh`. Script tạo nhánh `refactor/tkxdpm` từ `baocao`, commit bộ công cụ, tạo tag, bật Docker (Postgres/Redis/S3/Mailpit), kiểm tra môi trường.
- Nếu thất bại vì thiếu phần mềm (Go, Docker, gcc, pdftotext…): **dừng**, liệt kê đúng dòng ❌ và lệnh cài tương ứng trong `docs/refactor/README.md` (Bước 0). Không tự cài phần mềm hệ thống. Nếu đang chạy trên Windows không qua WSL (`uname -s` ra MINGW/MSYS) và thiếu `make`/`gcc`, khuyên dùng WSL2 theo README. Riêng gcc thiếu thì có thể tiếp tục với `RACE=0` cho mọi lệnh đo; ghi chú điều này vào LOG.

## Giai đoạn 2 — Đo "trước"
- Đã xong nếu: có `docs/refactor/before/tests/summary.txt` và trong đó không có `FAIL`, `fail=[1-9]`, `pass=0 `.
- Làm: `bash scripts/refactor/measure.sh before` (có thể mất nhiều phút; đặt timeout dài hoặc chạy nền rồi chờ). Sau đó `git add docs/refactor/before && git commit -m "docs(refactor): số liệu trước refactor" -m "Refactor-ID: R00"`. Cập nhật LOG.md dòng R00 = DONE.
- Nếu test của **bản gốc** không đạt: dừng. Đọc log trong `docs/refactor/before/tests/`, chẩn đoán (thường do môi trường: Docker chưa sẵn sàng, cổng bị chiếm, thiếu pdftotext), báo tôi cách khắc phục. Không sửa code backend để test đạt.

## Giai đoạn 3 — Rà soát kế hoạch
- Đã xong nếu: LOG.md có mục "Rà soát PLAN" trong phần "Quyết định thiết kế phát sinh".
- Làm theo `.claude/commands/refactor-plan.md`, với khác biệt:
  - Ở chế độ `tu-dong`: sai lệch nhỏ (tên hàm, số dòng, smell không còn đúng) thì tự sửa PLAN.md. Chỉ dừng hỏi khi có vấn đề **chặn** (bước nào đó chắc chắn làm đổi hành vi hoặc vỡ test cũ).
  - Ghi kết quả rà soát vào LOG.md, commit `docs(refactor): rà soát kế hoạch`.

## Giai đoạn 4 — Các bước R01 → R11
Với mỗi bước theo thứ tự, bỏ qua bước đã `DONE`/`SKIPPED` trong LOG.md, làm đúng quy trình trong `.claude/commands/refactor-step.md` (đánh dấu DOING → sửa → test → cập nhật LOG → commit).
- Nếu một bước không làm cho test đạt sau 3 lần sửa: `git checkout -- . && git clean -fd backend/internal/modules` (chỉ bỏ thay đổi chưa commit của bước đó), ghi `BLOCKED` kèm nguyên nhân vào LOG, commit LOG. Ở chế độ `tu-dong`: nếu bước bị chặn là bước nền (R04, R05 hoặc R09) thì dừng và hỏi; còn lại thì bỏ qua sang bước kế nếu bước kế không phụ thuộc.
- Sau R06 và R11: chạy thêm `cd backend && go test -tags integration -count=1 ./...` (toàn bộ) trước khi commit.
- Ngữ cảnh dài: trạng thái nằm ở LOG.md và git; nếu ngữ cảnh bị nén, đọc lại CLAUDE.md, PLAN.md, LOG.md rồi tiếp tục.

## Giai đoạn 5 — Đo "sau", so sánh, báo cáo
- Đã xong nếu: có `docs/refactor/REPORT.md` đã commit.
- Làm:
  1. `bash scripts/refactor/measure.sh after`, rồi `bash scripts/refactor/compare.sh`.
  2. Nếu `after/tests/summary.txt` có lỗi hoặc `contract_unchanged` không phải `yes`: dừng, báo tôi, không viết báo cáo.
  3. Commit `docs(refactor): số liệu sau refactor và so sánh` (trailer `Refactor-ID: R12`).
  4. Viết báo cáo theo `.claude/commands/refactor-report.md`.

## Kết thúc
Báo cho tôi:
- Nhánh `refactor/tkxdpm`, số commit kể từ `before-refactor`, các bước DONE/SKIPPED/BLOCKED.
- 5–8 chỉ số nổi bật từ `docs/refactor/COMPARISON.md` (trước → sau).
- Đường dẫn: `docs/refactor/COMPARISON.md`, `docs/refactor/REPORT.md`, `docs/refactor/{before,after}/uml/`.
- Nhắc: nhánh mới chỉ có ở máy. Muốn đưa lên GitHub thì tôi tự chạy `git push -u origin refactor/tkxdpm` (không push vào `baocao`). Bạn không tự push.

---
description: Thực hiện một bước refactor trong PLAN (ví dụ /refactor-step R03)
argument-hint: R01..R11
---
Thực hiện bước **$ARGUMENTS** trong `docs/refactor/PLAN.md`.

1. Đọc lại `CLAUDE.md`, mục của $ARGUMENTS trong PLAN, và `docs/refactor/LOG.md` (để biết các bước trước đã làm gì). Kiểm tra `git status` sạch và `git log` để không làm lại.
2. Ghi `DOING` cho $ARGUMENTS trong LOG.md.
3. Thực hiện thay đổi **chỉ trong phạm vi bước này**. Di chuyển code nguyên văn khi có thể (đặc biệt câu SQL, thông điệp lỗi); không đổi hành vi.
4. Thêm unit test mới nếu bước tạo ra domain/strategy/state/policy kiểm thử được mà không cần DB.
5. Chạy đúng chuỗi lệnh kiểm tra trong CLAUDE.md (gofmt, vet, unit, integration). Với R06 và R11, chạy thêm `go test -tags integration -count=1 ./...`. Nếu lỗi: sửa; nếu không sửa được trong phạm vi, dừng và báo lại, không commit.
6. Cập nhật LOG.md: `DONE`, lệnh test đã chạy và kết quả (số test pass/fail), lệch so với PLAN nếu có.
7. Commit một lần, message:
   ```
   refactor(<inventory|accounts>): <mô tả ngắn>

   <smell xử lý và cách làm, 2–4 dòng>

   Refactor-ID: $ARGUMENTS
   Principle: <nguyên lý/pattern>
   ```
   Không push.
8. Báo lại ngắn gọn: đã đổi gì (file), nguyên lý áp dụng, kết quả test, hash commit.

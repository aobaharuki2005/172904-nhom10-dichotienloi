# Báo cáo refactor: Đi chợ tiện lợi theo kiến thức Thiết kế và Xây dựng Phần mềm

> Mẫu để Claude Code điền ở bước R12 (lệnh `/refactor-report`), lưu thành `docs/refactor/REPORT.md`.
> Mọi con số lấy từ `docs/refactor/COMPARISON.md` và `docs/refactor/{before,after}/`; không tự ước lượng.

## 1. Giới thiệu
- Mục tiêu, phạm vi (A: inventory — lô thực phẩm; B: accounts — nhóm), use case liên quan.
- Nguyên tắc: refactor không đổi hành vi; mốc `before-refactor` → commit cuối.

## 2. Hiện trạng trước refactor
- Kiến trúc hiện có (sơ đồ lớp `before/uml/*.png`).
- Bảng smell S-01…S-15: vị trí, nguyên lý bị vi phạm, mức coupling/cohesion.
- Trích 1–2 đoạn code tiêu biểu (ngắn, có file:dòng).

## 3. Thiết kế mới
- Sơ đồ phân tầng và sơ đồ lớp sau refactor (`after/uml/*.png`).
- Với mỗi pattern (Strategy, State, Factory, Repository, Facade, Observer): vai trò, các lớp tham gia, lý do chọn, cách thể hiện trong Go.
- Bảng ánh xạ SOLID / GRASP → nơi áp dụng.

## 4. Chi tiết từng bước
Mỗi bước R01–R11 một mục nhỏ:
- Smell xử lý, nguyên lý áp dụng
- Trước/sau (đoạn code ngắn hoặc sơ đồ)
- Commit (`git log` hash), test đã chạy

## 5. So sánh định lượng
- Bảng chỉ số trước/sau cho từng package (copy từ COMPARISON.md) kèm nhận xét: chỉ số nào cải thiện, chỉ số nào tăng (số file, LOC) và vì sao chấp nhận được.

## 6. Bảo toàn hành vi
- Kết quả build, vet, unit test, integration test trước/sau; độ phủ của 2 package.
- Xác nhận `openapi.json`, migrations không đổi.
- Test mới thêm (unit test không cần DB) và ý nghĩa với khả năng kiểm thử.

## 7. Đánh giá theo checklist môn học
- Điền `course/CHECKLIST.md` cho bản trước và bản sau (✅/⚠️/❌ + bằng chứng).

## 8. Hạn chế và hướng phát triển
- Phần còn lại ngoài phạm vi (shopping, auth…), trade-off (tăng số file, gián tiếp), khác biệt Go so với OOP kinh điển.

## 9. Kết luận

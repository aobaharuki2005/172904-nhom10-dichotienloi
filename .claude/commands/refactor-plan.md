---
description: Rà soát kế hoạch refactor với code thật trước khi sửa (chỉ đọc)
---
Đây là bước rà soát, **chưa sửa code**.

1. Đọc `CLAUDE.md`, `docs/refactor/PLAN.md`, `docs/refactor/course/CHECKLIST.md`, các tài liệu trong `docs/refactor/course/slides/` (nếu có) và `docs/refactor/before/metrics.md`.
2. Đọc code của hai phạm vi: `backend/internal/modules/inventory/` (phần lô thực phẩm) và `backend/internal/modules/accounts/groups.go`, kèm các test liên quan.
3. Đối chiếu từng smell S-01…S-15 với code thật: smell nào đúng, sai hay thiếu (ghi file:dòng). Kiểm tra mọi định danh mà test và module khác đang dùng mà kế hoạch có thể làm vỡ.
4. Với từng bước R01–R11: xác nhận thiết kế đích hợp lý trong Go, ước lượng rủi ro, đề xuất chỉnh nếu cần (ví dụ bỏ một pattern thừa).
5. Trả về: bảng xác nhận smell, danh sách đề xuất sửa PLAN (nếu có), và câu hỏi cần tôi quyết định (tối đa 4, mỗi câu kèm phương án khuyến nghị).

Chỉ cập nhật `docs/refactor/PLAN.md` sau khi tôi đồng ý.
$ARGUMENTS

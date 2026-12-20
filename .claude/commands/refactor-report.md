---
description: Viết báo cáo so sánh trước/sau refactor (sau khi đã chạy measure.sh after và compare.sh)
---
1. Kiểm tra có đủ `docs/refactor/before/`, `docs/refactor/after/`, `docs/refactor/COMPARISON.md`. Thiếu thì dừng và nhắc tôi chạy `bash scripts/refactor/measure.sh after` rồi `bash scripts/refactor/compare.sh`.
2. Đọc `docs/refactor/REPORT-TEMPLATE.md`, `PLAN.md`, `LOG.md`, `COMPARISON.md`, `course/CHECKLIST.md`, slide trong `course/slides/` (nếu có) và `git log before-refactor..HEAD`.
3. Viết `docs/refactor/REPORT.md` theo mẫu, bằng tiếng Việt:
   - Mọi số liệu lấy từ file đo, không tự ước lượng; chỉ số xấu đi cũng phải nêu và giải thích.
   - Mỗi pattern/nguyên lý chỉ ra lớp/hàm cụ thể (file:dòng) ở bản sau và đoạn tương ứng ở bản trước (`git show before-refactor:<path>`).
   - Điền checklist cho cả bản trước và bản sau.
   - Sơ đồ: tham chiếu `before/uml/*.png` và `after/uml/*.png` (hoặc .puml nếu chưa render).
4. Không sửa code. Commit `docs(refactor): báo cáo so sánh trước/sau` với trailer `Refactor-ID: R12`. Không push.
$ARGUMENTS

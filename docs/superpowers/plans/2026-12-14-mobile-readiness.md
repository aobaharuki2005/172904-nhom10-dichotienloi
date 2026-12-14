# Mobile readiness implementation plan

**Goal** · Make shopping progress accurate and keep household screens useful during loading, empty, and offline states.

**Architecture** · Summarize pending shopping items in the existing Go list query. Use that value and explicit query states in the React Native home screen. Refresh the queries for the household currently selected when a retained tab gets focus.

**Spec** · UC08 and UC09 in `chapters/c2/pr-mua-sam.tex` and the current Home workflow.

## Review focus

- Count only assigned and unpurchased items, even when another item is already bought or skipped.
- Keep an older backend response compatible with the current app.
- Show a retry action on a failed first load, and keep previously loaded content available.
- Refocusing a retained screen after switching households must refresh the new household queries.

## Task 1 · Backend shopping summary

- [x] Extend the inventory pagination test to assert remaining count on both an active and completed list. Run it before changing the SQL.
- [x] Aggregate active pending item status in the existing lateral query. Regenerate the API contract. Verify inventory integration and API tests, then commit.

## Task 2 · Home states and shopping progress

- [x] Update the Home regression test to use the list summary and verify that an initial query error offers a retry.
- [x] Remove the list-detail request from Home. Show compact loading, empty and retry states using the current tenant’s query data. Verify Expo typecheck and tests, then commit.

## Task 3 · Tab focus after scope changes

- [x] Add a regression test for replacing the callback of an already mounted screen.
- [x] Refresh the latest callbacks on focus. Verify frontend tests, then commit. Push and merge the reviewed branch into GitLab's default branch preserving the individual commits.

## Kiểm chứng

- UI UX Pro Max `dc79809`. Tra cứu trạng thái tải, rỗng, thử lại và phản hồi thao tác cho React Native. Áp dụng vào Trang chủ, giữ hệ màu và phông chữ hiện tại.
- Docker đã đối chiếu số mặt hàng còn mua với chi tiết của ba danh sách demo. Log hai lần khởi động bản Android dev không có lệnh đọc chi tiết danh sách từ Trang chủ. Hai nhóm request khởi động vẫn xuất hiện khi mở lại dev client nên chưa kết luận mỗi lần mở app chỉ có một request danh sách.
- Pixel 7 đã kiểm đúng số món khi đổi sang Cá nhân rồi trở lại Nhóm Gia đình. Typecheck đạt. Jest 709 ca đạt. Go unit, OpenAPI và 860 ca integration đạt.

## Hạng mục tiếp theo

- Mua sắm hiện tải tối đa 50 danh sách đang hoạt động hoặc 100 danh sách lịch sử. Backend đã có cursor. Cần thêm tải trang tiếp và kiểm cách cuộn trên thiết bị.
- Nhật ký quản trị vẫn có mã hành động kỹ thuật và UUID. Có thể hiển thị nhãn tiếng Việt và tên người thao tác trong quyền quản trị.
- Kiểm bố cục và vòng đời ứng dụng trên iPhone và iPad khi simulator sẵn sàng.

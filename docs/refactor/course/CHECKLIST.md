# Checklist đánh giá thiết kế theo môn học

Dùng để **chấm cả bản trước và bản sau**. Mỗi tiêu chí ghi: mức đạt (✅ / ⚠️ / ❌), bằng chứng (file:dòng, chỉ số), và mã smell S-xx liên quan trong `PLAN.md`.

> Nếu slide của giảng viên dùng thuật ngữ hoặc thang đánh giá khác, **ưu tiên slide** (đặt trong `slides/`) và sửa lại file này cho khớp.

## 1. Kiến trúc phân tầng (Layered / Clean Architecture, MVC)

| Tiêu chí | Cách kiểm tra trong repo |
|---|---|
| Tầng trình bày (handler) không chứa SQL hay quy tắc nghiệp vụ | Chỉ số "hàm trộn tầng HTTP + SQL" = 0 trong phạm vi |
| Tầng nghiệp vụ không phụ thuộc HTTP | Không có `*http.Request`/`http.ResponseWriter` trong `*_service.go` và file domain |
| Truy cập dữ liệu tách riêng | Chuỗi SQL chỉ xuất hiện trong `*_repository.go` |
| Phụ thuộc đi một chiều, vào trong | handler → service → domain; repository được service dùng qua interface |

## 2. Coupling (từ tệ nhất đến tốt nhất)

| Mức | Dấu hiệu trong code Go | Mục tiêu |
|---|---|---|
| Content coupling | Module sửa trực tiếp dữ liệu nội bộ module khác | Không có |
| Common coupling | Dùng biến toàn cục/trạng thái chung | Không có |
| Control coupling | Truyền cờ (`bool`, chuỗi `"fefo"/"lot"`, `explicit string`) để chọn nhánh xử lý bên trong | Thay bằng Strategy/hàm riêng (S-04) |
| Stamp coupling | Truyền cả cấu trúc lớn (`*http.Request`) trong khi chỉ cần vài trường | Truyền đúng dữ liệu cần (S-07, S-15) |
| Data coupling | Chỉ truyền tham số cơ bản/kiểu dữ liệu cần thiết | **Mức mong muốn** |

Bằng chứng định lượng: số interface, số package import, số hàm có tham số bool, số hàm phụ nhận `*http.Request`.

## 3. Cohesion (từ tệ nhất đến tốt nhất)

| Mức | Ví dụ trong dự án |
|---|---|
| Coincidental | Các hàm không liên quan để chung một chỗ |
| Logical | `accounts.Service` gom mọi thứ "liên quan tài khoản" (OTP, nhóm, danh mục, quản trị) |
| Temporal | Các việc chỉ giống nhau vì chạy cùng lúc (khởi tạo) |
| Procedural | Các bước nối tiếp nhau trong một handler dài |
| Communicational | Các method dùng chung `s.db` nhưng làm việc khác nhau (`inventory.Service`) |
| Sequential | Đầu ra bước này là đầu vào bước sau (pipeline trong `Consume`) |
| Functional | Mỗi kiểu/hàm làm đúng một việc (`fefoStrategy.Allocate`, `membership.CanLeave`) — **mục tiêu** |

Bằng chứng định lượng: số method của kiểu lớn nhất, độ dài hàm, CC.

## 4. SOLID (áp dụng cho Go)

| Nguyên lý | Trong Go thể hiện bằng | Chỗ áp dụng |
|---|---|---|
| S — Single Responsibility | Mỗi struct/file một trách nhiệm (handler / service / repository / domain) | R04–R06, R09–R11 |
| O — Open/Closed | Thêm chiến lược phân bổ mới bằng struct mới, không sửa `Consume` | R03 |
| L — Liskov Substitution | Mọi struct cài đặt `AllocationStrategy`/`lotState` dùng thay nhau được, không cần kiểm tra kiểu | R02, R03 |
| I — Interface Segregation | Interface nhỏ, đặt ở phía dùng (`lotRepository` chỉ có method service cần) | R04, R08, R09 |
| D — Dependency Inversion | Service phụ thuộc interface (repository, generator, notifier); hiện thực cụ thể tiêm vào trong `New` | R04, R08, R09 |

## 5. GRASP

| Nguyên tắc | Câu hỏi kiểm tra | Chỗ áp dụng |
|---|---|---|
| Information Expert | Ai có dữ liệu thì xử lý quy tắc trên dữ liệu đó? (`Lot` tự kiểm tra hạn, vị trí; `membership` tự biết ai được rời/xóa) | R01, R07 |
| Creator | Ai tạo đối tượng? (factory tạo strategy) | R03 |
| Controller | Handler chỉ nhận sự kiện hệ thống và ủy quyền cho use case | R06, R11 |
| Low Coupling | Xem mục 2 | Toàn bộ |
| High Cohesion | Xem mục 3 | Toàn bộ |
| Polymorphism | Thay `if/switch` theo loại bằng interface (state, strategy) | R02, R03 |
| Pure Fabrication | Repository, notifier không phải khái niệm nghiệp vụ nhưng giúp tách tầng | R04, R08, R09 |
| Indirection | Facade `Service` đứng giữa router và handler/service mới | R06, R11 |
| Protected Variations | Thay đổi DB/hàng đợi/cách sinh mã không lan vào nghiệp vụ | R04, R08 |

## 6. Design pattern sử dụng

| Pattern (GoF/khác) | Vai trò trong thiết kế mới | Bước |
|---|---|---|
| Strategy | `AllocationStrategy` (FEFO / một lô / danh sách lô); `InviteCodeGenerator` | R03, R08 |
| State | `lotState` (active / consumed / discarded) | R02 |
| Factory (Simple Factory / Factory Method) | `newAllocationStrategy(line)` | R03 |
| Repository | `lotRepository`, `groupRepository` | R04, R09 |
| Facade | `inventory.Service`, `accounts.Service` giữ API cũ, ủy quyền vào bên trong | R06, R11 |
| Observer (dạng đơn giản) | `groupNotifier` phát sự kiện nhóm ra hàng đợi thông báo | R08 |

## 7. Bảo toàn hành vi (refactoring đúng nghĩa)

- [ ] Toàn bộ test cũ đạt, không sửa test cũ
- [ ] `openapi.json`, migrations không đổi (`contract_unchanged = yes`)
- [ ] Thông điệp lỗi, mã lỗi, JSON response giữ nguyên
- [ ] Mỗi bước refactor là một commit nhỏ, test đạt

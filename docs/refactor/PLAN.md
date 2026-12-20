# Kế hoạch refactor theo môn Thiết kế và Xây dựng Phần mềm

Dự án: Đi chợ tiện lợi (Nhóm 10) · Nhánh làm việc: `refactor/tkxdpm` · Mốc so sánh: tag `before-refactor`

## 1. Mục tiêu

1. Áp dụng kiến thức môn học (kiến trúc phân tầng, coupling/cohesion, SOLID, GRASP, design pattern) vào **2 phạm vi** của backend.
2. **Không đổi hành vi**: toàn bộ test hiện có (hơn 800 test, phần lớn là integration test gọi HTTP thật) vẫn đạt; `openapi.json` và migration giữ nguyên.
3. Đo và so sánh trước/sau bằng số liệu, sơ đồ lớp UML và ví dụ mã cụ thể.

## 2. Vì sao chọn hai phạm vi này

| Phạm vi | Use case | Lý do chọn |
|---|---|---|
| **A. inventory — lô thực phẩm** | UC11 Nhập thực phẩm vào tủ lạnh, UC13 Điều chỉnh lô (sửa, dùng, bỏ); `Consume` phục vụ UC19 Xác nhận đã nấu | UC11 thuộc tầng 1 (test đầy đủ). Có nhiều smell kinh điển: handler làm mọi việc, vòng đời lô bằng chuỗi rải rác, thuật toán phân bổ điều khiển bằng cờ. Có chỗ tự nhiên cho **Strategy, State, Factory, Repository**. |
| **B. accounts — nhóm và mã mời** | UC05 Tạo nhóm, UC06 Mời/tham gia bằng mã (tầng 1), UC07 Rời nhóm, xóa thành viên, chuyển quyền | Quy tắc vai trò trưởng nhóm/thành viên rải trong từng handler. Gửi thông báo và sinh mã mời gắn cứng. Gói gọn trong một file (`groups.go`, 646 dòng), dễ đo trước/sau. |

Ngoài phạm vi: shopping (UC08–UC10), planning, auth/OTP, frontend, báo cáo LaTeX.

## 3. Hiện trạng (đo thử tại commit `238844f`, sẽ thay bằng lần đo chính thức)

| Chỉ số | inventory (cả package) | accounts (cả package) | accounts, phần nhóm (`^group`) |
|---|---|---|---|
| Dòng code | 2 660 | 2 660 | 646 |
| File dài nhất | 954 (`http.go`) | 646 (`groups.go`) | 646 |
| Method của `Service` (God class) | **43** | **60** | 16 |
| Interface | 0 | 0 | 0 |
| CC lớn nhất | 45 (`Consume`) | 60 | 25 |
| Số hàm CC > 10 | 25 | 21 | 6 |
| Hàm trộn tầng HTTP + SQL | **17** | **35** | **11** |
| Hàm phụ nhận cả `*http.Request` | 4 | 2 | 1 |

Số liệu do `tools/refactor-metrics` tính (xem §7).

## 4. Danh mục vấn đề (smell)

### Phạm vi A — inventory

| Mã | Vị trí | Vấn đề | Nguyên lý bị vi phạm |
|---|---|---|---|
| S-01 | `service.go` `type Service` | Một struct giữ 43 method: route HTTP, nghiệp vụ, SQL, digest thông báo | SRP; High Cohesion (GRASP); cohesion chỉ ở mức *communicational/logical* |
| S-02 | `http.go` `patchLot` (CC 32, 107 dòng), `consumeLot`, `discardLot` | Handler kiêm decode, kiểm tra, mở transaction, SQL, quy tắc nghiệp vụ, ghi response (transaction script) | Kiến trúc phân tầng; Controller (GRASP) phải mỏng |
| S-03 | `patchLot`, `discardLot`, `Service.Consume` | Vòng đời lô là chuỗi `"active"/"consumed"/"discarded"`, việc chuyển trạng thái lặp lại ở 3 nơi | Information Expert; DRY → **State** |
| S-04 | `domain.go` `Allocate(..., explicit string)`, `allocateFEFO`; `Consume` chọn `allocateSelectedLots` hay `Allocate` bằng `if`; `consumeLot` nhận `strategy: "fefo"/"lot"` | Tham số cờ làm đổi thuật toán bên trong hàm | **Control coupling**; OCP → **Strategy + Factory** |
| S-05 | `patchLot`: vị trí hợp lệ, ghi chú ≤ 200, hạn ≥ ngày mua, còn lại ≤ ban đầu | `Lot` là struct dữ liệu 0 method (anemic). Quy tắc của lô nằm ở handler. `StorageLocation` là chuỗi trần | Information Expert; primitive obsession |
| S-06 | Mọi hàm lô | Phụ thuộc trực tiếp `*platform.DB` và SQL nội tuyến; không unit test được nghiệp vụ nếu không có Postgres | DIP; Pure Fabrication / Protected Variations → **Repository** |
| S-07 | `version(r)`, `filters(r, key)`, `member(r)` | Hàm phụ nhận cả `*http.Request` trong khi chỉ cần 1–2 giá trị | **Stamp coupling** → data coupling |
| S-08 | `Service.Consume` (CC 45, 128 dòng, lồng 4 mức) | Một hàm làm: kiểm tra trùng bữa ăn, chuẩn hóa ID, nạp lô, kiểm tra, phân bổ, đổi đơn vị, cập nhật, ghi movement | SRP ở mức hàm; *functional cohesion* |

### Phạm vi B — accounts (nhóm)

| Mã | Vị trí | Vấn đề | Nguyên lý bị vi phạm |
|---|---|---|---|
| S-09 | `accounts/service.go` `type Service` | 60 method: đăng ký, OTP, phiên, thiết bị, nhóm, mã mời, danh mục, quản trị, quyền riêng tư | SRP; God class |
| S-10 | `groups.go`: 11 handler | Handler vừa HTTP vừa SQL vừa quy tắc | Phân tầng; Controller (GRASP) |
| S-11 | `leaveSpace`, `removeMember`, `transferLeader` | Vai trò `"leader"/"member"`, loại `"family"/"personal"` là chuỗi. Quy tắc (trưởng nhóm phải chuyển quyền trước khi rời — MSG24, chỉ trưởng nhóm được xóa, không chuyển quyền không gian cá nhân) rải rác | Information Expert; primitive obsession |
| S-12 | `removeMember`, `transferLeader`, `joinSpace` | Gọi `db.Enqueue("notification", …)` với nội dung tiếng Việt gắn cứng ngay trong handler | SRP; DIP (phụ thuộc hàng đợi cụ thể) |
| S-13 | `randomInvite()` | Sinh mã bằng `crypto/rand` trực tiếp, không thay được khi test | DIP; **Strategy** |
| S-14 | `inviteCapacity`, `leaveSpace` | Lặp truy vấn đếm thành viên | DRY → Repository |
| S-15 | Đầu mỗi handler: `groupUser(r)` | Lặp kiểm tra quản trị viên; stamp coupling | Controller; data coupling |

## 5. Thiết kế đích

Trong mỗi package Go (không tạo package con), tách thành các tầng theo **Layered / Clean Architecture**:

```
HTTP handler (Controller)  →  Application service (use case, transaction)  →  Domain (entity, policy, strategy, state)
                                         │
                                         └──→  Repository interface  ←──  pg repository (SQL, Postgres)
```

Quy tắc phụ thuộc: handler không chứa SQL; service không đọc `*http.Request`; domain không biết DB/HTTP; SQL chỉ nằm trong `*_repository.go`.

### 5.1 Phạm vi A — sơ đồ lớp đích

```plantuml
@startuml
skinparam classAttributeIconSize 0
package inventory {
  class Service <<Facade>> {
    +Register(mux)
    +CreateLot()
    +Consume()
    +AddLots()
    +Available()
  }
  class lotHandler <<Controller>> {
    -lots : *lotService
    +create(w, r)
    +patch(w, r)
    +consume(w, r)
    +discard(w, r)
  }
  class lotService <<Application Service>> {
    -repo : lotRepository
    -catalog : platform.CatalogPort
    +CreateLot(cmd)
    +UpdateLot(cmd)
    +ConsumeLot(cmd)
    +DiscardLot(cmd)
    +Consume(lines)
  }
  interface lotRepository <<Repository>> {
    +FindForUpdate()
    +Save()
    +LoadAllocatable()
    +AppendMovement()
  }
  class pgLotRepository
  class Lot <<Entity>> {
    +ChangeLocation()
    +ChangeExpiry()
    +ChangeNotes()
    +AdjustRemaining()
    +Discard()
  }
  interface lotState <<State>> {
    +Name()
    +AfterRemainingChanged()
    +CanDiscard()
  }
  class activeLot
  class consumedLot
  class discardedLot
  interface AllocationStrategy <<Strategy>> {
    +Allocate(lots, needed, today)
  }
  class fefoStrategy
  class singleLotStrategy
  class selectedLotsStrategy
  class allocationFactory <<Factory>> {
    +newAllocationStrategy(line)
  }
}
Service --> lotHandler
Service --> lotService
lotHandler --> lotService
lotService --> lotRepository
pgLotRepository ..|> lotRepository
lotService ..> Lot
lotService ..> allocationFactory
allocationFactory ..> AllocationStrategy
Lot --> lotState
activeLot ..|> lotState
consumedLot ..|> lotState
discardedLot ..|> lotState
fefoStrategy ..|> AllocationStrategy
singleLotStrategy ..|> AllocationStrategy
selectedLotsStrategy ..|> AllocationStrategy
@enduml
```

### 5.2 Phạm vi B — sơ đồ lớp đích

```plantuml
@startuml
skinparam classAttributeIconSize 0
package accounts {
  class Service <<Facade>> {
    +RegisterGroups(mux)
  }
  class groupHandler <<Controller>>
  class groupService <<Application Service>> {
    +CreateSpace()
    +CreateInvite()
    +Join()
    +Leave()
    +RemoveMember()
    +TransferLeader()
  }
  interface groupRepository <<Repository>>
  class pgGroupRepository
  class membership <<Information Expert>> {
    +role : MemberRole
    +kind : SpaceKind
    +CanLeave(memberCount)
    +CanRemove(target)
    +CanTransferTo(target)
  }
  interface InviteCodeGenerator <<Strategy>> {
    +Generate()
  }
  class randomInviteCodeGenerator
  interface groupNotifier {
    +MemberJoined()
    +MemberRemoved()
    +LeaderTransferred()
  }
  class queueGroupNotifier
}
Service --> groupHandler
groupHandler --> groupService
groupService --> groupRepository
groupService --> InviteCodeGenerator
groupService --> groupNotifier
groupService ..> membership
pgGroupRepository ..|> groupRepository
randomInviteCodeGenerator ..|> InviteCodeGenerator
queueGroupNotifier ..|> groupNotifier
@enduml
```

Ghi chú khi áp dụng vào Go: không có kế thừa, nên **Strategy/State** dùng interface + struct; **Factory** là hàm `newXxx(...)`; tiêm phụ thuộc (DIP) qua field của struct, khởi tạo mặc định trong `New(...)` để chữ ký `inventory.New` và `accounts.New` không đổi.

## 6. Các bước thực hiện

Mỗi bước là **một commit**, test đạt mới commit (lệnh ở CLAUDE.md). Trailer: `Refactor-ID: Rxx`, `Principle: …`.

| Bước | Việc làm | Smell | Nguyên lý / pattern | Hoàn thành khi |
|---|---|---|---|---|
| **R00** | *(Người dùng)* tạo nhánh, thêm bộ công cụ, tag `before-refactor`, đo `before` | — | — | `docs/refactor/before/` có số liệu, test đạt |
| **A — inventory** |||||
| R01 | `lot.go`: kiểu `StorageLocation` và các method của `Lot` (`ChangeLocation`, `ChangeExpiry`, `ChangeNotes`, `AdjustRemaining`) chứa quy tắc đang nằm trong `patchLot`. `patchLot` gọi các method này | S-05 | Information Expert, encapsulation | Unit test mới cho từng method, không cần DB |
| R02 | `lot_state.go`: `lotState` (active/consumed/discarded), thay mọi chỗ gán chuỗi lifecycle trong phạm vi A | S-03 | **State**, DRY | JSON `lifecycle` giữ nguyên chuỗi; unit test chuyển trạng thái |
| R03 | `allocation.go`: `AllocationStrategy` + `fefoStrategy`, `singleLotStrategy`, `selectedLotsStrategy`; hàm `newAllocationStrategy(line)`; `Allocate(...)` cũ thành wrapper | S-04 | **Strategy**, **Factory**, OCP; bỏ control coupling | `domain_test.go`, fuzz test cũ vẫn đạt; thêm unit test cho factory |
| R04 | `lot_repository.go`: interface `lotRepository` + `pgLotRepository`; chuyển toàn bộ SQL của lô (tạo, sửa, dùng, bỏ, `Consume`) vào đây | S-06 | **Repository** (Pure Fabrication), DIP, Protected Variations | Không còn chuỗi SQL ngoài `*_repository.go` trong phần lô |
| R05 | `lot_service.go`: `lotService` với use case `CreateLot`, `UpdateLot`, `ConsumeLot`, `DiscardLot`, `Consume`; tách `Consume` thành các bước nhỏ | S-02, S-08 | Application service, SRP, functional cohesion | CC của mọi hàm phần lô ≤ 15 |
| R06 | `lot_handler.go`: controller mỏng, đọc request **một lần** thành struct lệnh rồi truyền dữ liệu. `Service` thành Facade ủy quyền. Xóa code lô khỏi `http.go`, `service.go` | S-01, S-02, S-07 | Controller (GRASP), Facade, data coupling | Không còn hàm lô nào trộn HTTP + SQL; **chạy toàn bộ integration test** |
| **B — accounts (nhóm)** |||||
| R07 | `group_domain.go`: `MemberRole`, `SpaceKind`, `membership` với `CanLeave`, `CanRemove`, `CanTransferTo`, `validateGroupName` | S-11 | Information Expert | Unit test cho các quy tắc, thông điệp lỗi giữ nguyên |
| R08 | `group_invite.go`: `InviteCodeGenerator` + `randomInviteCodeGenerator`. `group_notifier.go`: `groupNotifier` + `queueGroupNotifier`. Tiêm qua field của `Service`, mặc định gán trong `accounts.New` | S-12, S-13 | **Strategy**, DIP | Test có thể thay generator cố định |
| R09 | `group_repository.go`: `groupRepository` + `pgGroupRepository` (đếm thành viên, khóa, đổi vai trò, mã mời…) | S-14 | Repository, DRY | Không còn SQL ngoài repository trong phần nhóm |
| R10 | `group_service.go`: `groupService` với use case UC05–UC07 | S-09, S-10 | Application service, SRP | Service không đọc `*http.Request` |
| R11 | `group_handler.go`: controller mỏng, gom kiểm tra quản trị viên (`groupUser`) về một chỗ; xóa `groups.go`; giữ `(*Service).joinAttempt` | S-10, S-15 | Controller, data coupling | Hàm trộn tầng phần nhóm = 0; **chạy toàn bộ integration test** |
| **Kết thúc** |||||
| R12 | *(Người dùng chạy)* `measure.sh after`, `compare.sh`; Claude viết `docs/refactor/REPORT.md` từ mẫu | — | — | Có COMPARISON.md, sơ đồ trước/sau, REPORT.md |

Nếu thời gian ít: làm trọn **A (R01–R06)** trước, B là phần mở rộng. Có thể bỏ R02 (State) nếu thấy thừa, nhưng phải ghi lý do trong REPORT.

## 7. Đo lường và tiêu chí đánh giá

Công cụ: `tools/refactor-metrics` (thư viện chuẩn Go) + `scripts/refactor/measure.sh` + `compare.sh`.

| Nhóm | Chỉ số | Kỳ vọng sau refactor |
|---|---|---|
| Phân tầng | Hàm trộn HTTP + SQL | Phần nhóm: 11 → 0. inventory: giảm đúng số hàm lô (phần shopping ngoài phạm vi vẫn còn) |
| Coupling | Interface (DIP), hàm phụ nhận `*http.Request` | Interface ≥ 3 mỗi phạm vi; stamp coupling giảm |
| Cohesion | Số method của kiểu lớn nhất (God class) | Giảm rõ ở cả hai package |
| Độ phức tạp | CC lớn nhất, số hàm CC > 10, hàm > 50 dòng | `Consume` từ 45 xuống ≤ 15; phần nhóm mọi hàm ≤ 10 |
| Bảo toàn hành vi | Test cũ, `openapi.json`, migration | 100% test cũ đạt; `contract_unchanged = yes` |
| Khả năng kiểm thử | Unit test mới không cần DB | Có cho domain, state, strategy, policy |

Chấp nhận đánh đổi: số file và tổng số dòng có thể **tăng** (thêm interface, kiểu). REPORT phải nói rõ điều này.

## 8. Rủi ro và cách xử lý

| Rủi ro | Cách xử lý |
|---|---|
| Đổi thứ tự khóa (`FOR UPDATE`, advisory lock) gây deadlock/đổi hành vi | Repository giữ nguyên câu SQL và thứ tự gọi; integration test về quyền và đồng thời (`group_guards_integration_test.go`, `inventory/authorization_integration_test.go`, `version_integration_test.go`) làm lưới an toàn |
| Đổi thông điệp/mã lỗi | Không viết lại chuỗi lỗi; di chuyển nguyên văn |
| Transaction bị tách đôi | Service mở `db.Tx` một lần, truyền `pgx.Tx` xuống repository |
| Test cũ gọi hàm nội bộ | Giữ `Allocate`, `ExpiryState`, `totalCost`, `Movement`, `joinAttempt` (wrapper nếu cần) |
| Claude Code đổi lan ra ngoài phạm vi | CLAUDE.md giới hạn phạm vi; `.claude/settings.json` chặn sửa `openapi.json`, `migrations/`, chặn `git push` |

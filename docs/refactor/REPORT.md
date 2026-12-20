# Báo cáo refactor: Đi chợ tiện lợi theo kiến thức Thiết kế và Xây dựng Phần mềm

Số liệu lấy từ [COMPARISON.md](COMPARISON.md), `before/` và `after/`. Đường dẫn mã nguồn viết tắt: `inventory/…` và `accounts/…` là `backend/internal/modules/inventory/…` và `backend/internal/modules/accounts/…`. Dòng của bản trước tính tại tag `before-refactor`, xem bằng `git show before-refactor:<đường dẫn>`. Dòng của bản sau tính tại commit `9834cc2`.

## 1. Giới thiệu

Đợt refactor áp dụng kiến trúc phân tầng, coupling/cohesion, SOLID, GRASP và design pattern vào hai phần của backend Go, không đổi hành vi.

| Phạm vi | Use case | Mã nguồn |
|---|---|---|
| A. Lô thực phẩm | UC11 Nhập thực phẩm, UC13 Điều chỉnh lô; hàm `Consume` phục vụ UC19 Xác nhận đã nấu | package `inventory` |
| B. Nhóm và mã mời | UC05 Tạo nhóm, UC06 Mời và tham gia, UC07 Rời nhóm, xóa thành viên, chuyển quyền | package `accounts`, các file `group*` |

Mốc so sánh là tag `before-refactor` (`a22ef74`) và commit `9834cc2`. Các phần khác (mua sắm, đăng nhập, danh mục, quản trị, frontend) không thay đổi.

**Kết quả chính**

| Chỉ số | Trước | Sau |
|---|---|---|
| Hàm trộn HTTP và SQL, phần nhóm | 11 | 0 |
| Độ phức tạp (CC) lớn nhất, phần nhóm | 25 | 8 |
| CC của `Consume` | 45 | hàm con phức tạp nhất là 12 |
| Interface trong mỗi package | 0 | 6 |
| Unit test toàn backend | 295 đạt | 333 đạt |
| Integration test toàn backend | 862 đạt | 900 đạt |
| `openapi.json` và migration | — | không đổi |

## 2. Hiện trạng trước refactor

Sơ đồ lớp: [inventory](before/uml/inventory.png), [accounts](before/uml/accounts.png). Cả hai package đều có một `Service` giữ gần như mọi method và không có interface nào.

| Mã | Vị trí (bản trước) | Vấn đề | Nguyên lý bị vi phạm |
|---|---|---|---|
| S-01 | `inventory/service.go:14` | `Service` có 43 method: route, nghiệp vụ, SQL, thông báo | SRP; cohesion mức communicational/logical |
| S-02 | `inventory/http.go:201` `patchLot` (CC 32), `:309` `consumeLot` (CC 17), `:369` `discardLot` (CC 15) | Handler làm từ đọc JSON tới SQL | Phân tầng; Controller |
| S-03 | `inventory/http.go:252`, `:410`; `inventory/service.go:330` | Vòng đời lô là chuỗi, việc chuyển trạng thái viết lại ở ba nơi | Information Expert; DRY |
| S-04 | `inventory/domain.go:21`, `inventory/service.go:299` | Tham số `explicit` và lệnh `if` quyết định thuật toán phân bổ | Control coupling; OCP |
| S-05 | `inventory/http.go:247` | Quy tắc của lô nằm ở handler, `Lot` không có method | Information Expert; primitive obsession |
| S-06 | Mọi hàm về lô | Gọi thẳng SQL, không unit test được nếu thiếu Postgres | DIP; Protected Variations |
| S-07 | `inventory/http.go:103`, `:110`, `:124` | Hàm phụ nhận cả `*http.Request` để lấy một hai giá trị | Stamp coupling |
| S-08 | `inventory/service.go:218` `Consume` | Một hàm 128 dòng, CC 45 | SRP ở mức hàm |
| S-09 | `accounts/service.go` | `Service` có 60 method | SRP; God class |
| S-10 | `accounts/groups.go` | Cả 11 handler trộn HTTP, SQL và quy tắc | Phân tầng; Controller |
| S-11 | `accounts/groups.go:509`, `:553`, `:592` | So sánh chuỗi vai trò rải trong từng handler | Information Expert; primitive obsession |
| S-12 | `accounts/groups.go:416`, `:553`, `:592` | Nội dung thông báo viết cứng trong handler | SRP; DIP |
| S-13 | `accounts/groups.go:245` `randomInvite` | Không thay được bộ sinh mã khi kiểm thử | DIP |
| S-14 | `accounts/groups.go:263`, `:509` | Lặp truy vấn đếm thành viên | DRY |
| S-15 | `accounts/groups.go:31` và đầu mỗi handler | Lặp kiểm tra quản trị viên | DRY; stamp coupling |

Ví dụ S-04, chọn thuật toán bằng `if` và cờ (`inventory/service.go:299` bản trước):

```go
if len(selected) > 0 {
    allocations, err = allocateSelectedLots(lots, line.Quantity)
} else {
    allocations, err = Allocate(lots, line.Quantity, s.db.Today(), line.LotID)
}
```

Ví dụ S-10 và S-11, câu SQL và quy tắc nằm cạnh nhau trong handler `leaveSpace` (`accounts/groups.go:520` bản trước):

```go
if err = tx.QueryRow(r.Context(), "SELECT count(*) FROM household.space_members WHERE space_id=$1", sid).Scan(&n); err != nil {
    return err
}
if role == "leader" && n > 1 {
    return platform.Rule("Hãy chuyển quyền trưởng nhóm trước khi rời nhóm")
}
```

## 3. Thiết kế mới

Sơ đồ lớp: [inventory](after/uml/inventory.png), [accounts](after/uml/accounts.png).

```
Service (Facade)
   └─ handler (HTTP)  →  service (use case, giao dịch)  →  domain (Lot, lotState, AllocationStrategy, membership)
                                   │
                                   └─→  interface repository, notifier, generator  ←─  hiện thực Postgres, hàng đợi, crypto/rand
```

| Tầng | Lô thực phẩm | Nhóm |
|---|---|---|
| Trình bày | `lot_handler.go` | `group_handler.go` |
| Ứng dụng | `lot_service.go` | `group_service.go` |
| Miền | `lot.go`, `lot_state.go`, `allocation.go` | `group_domain.go`, `group_invite.go` |
| Hạ tầng | `lot_repository.go` | `group_repository.go`, `group_notifier.go` |

Trong hai phạm vi này, SQL chỉ nằm ở file `*_repository.go`, và `net/http` chỉ được dùng ở file `*_handler.go`.

### Design pattern

| Pattern | Lớp tham gia (bản sau) | Lý do chọn | Cách thể hiện trong Go |
|---|---|---|---|
| Strategy | `AllocationStrategy` (`inventory/allocation.go:21`) với `fefoStrategy`, `singleLotStrategy`, `selectedLotsStrategy`; `InviteCodeGenerator` (`accounts/group_invite.go:17`) | Ba cách chọn lô có cùng đầu vào, đầu ra. Bộ sinh mã cần thay được khi kiểm thử | Interface một method, struct cài đặt ngầm định |
| State | `lotState` (`inventory/lot_state.go:15`) với `activeLot`, `consumedLot`, `discardedLot` | Trạng thái tự quyết định bước chuyển; chỉ lô đang dùng mới bỏ được | Struct rỗng. `Lifecycle` vẫn là chuỗi để giữ JSON và CSDL |
| Simple Factory | `newAllocationStrategy` (`inventory/allocation.go:35`) | Gom việc chọn chiến lược về một chỗ | Hàm trả về interface |
| Repository | `lotRepository`, `stockRepository`, `movementRepository`, `lotDefaults` (`inventory/lot_repository.go:13`); `groupRepository`, `memberRepository`, `inviteRepository` (`accounts/group_repository.go:13`) | Tách SQL khỏi nghiệp vụ, thay được bằng bản giả | Interface đặt cùng package với nơi dùng, nhận `pgx.Tx` từ service |
| Facade | `inventory.Service` (`inventory/service.go:11`), `accounts.Service` (`accounts/group_handler.go:12`) | Module khác và test cũ vẫn gọi API cũ | Struct ủy quyền cho `lotService`, `groupService` |
| Observer (dạng đơn giản) | `groupNotifier`, `queueGroupNotifier` (`accounts/group_notifier.go:11`) | Use case chỉ báo "có thành viên mới", không biết cách gửi | Một người nhận cố định là hàng đợi. Chưa có cơ chế đăng ký nhiều người nhận như Observer đầy đủ |

### SOLID và GRASP

| Nguyên lý | Nơi áp dụng |
|---|---|
| SRP, High Cohesion | Mỗi file một tầng; `Consume` tách thành các hàm nhỏ (`inventory/lot_service.go:460`) |
| OCP | Thêm cách phân bổ bằng một struct mới và một nhánh trong factory; `consumeLine` không đổi (`inventory/lot_service.go:504`) |
| LSP | Ba chiến lược và ba trạng thái thay nhau được, nơi gọi không kiểm tra kiểu |
| ISP | Repository tách theo vai trò, không gộp thành một interface lớn |
| DIP | `groupService` nhận interface (`accounts/group_service.go:23`), hiện thực gắn tại `newGroupService` (`:33`) |
| Information Expert | `Lot.AdjustRemaining` (`inventory/lot.go:80`), `membership.CanLeave` (`accounts/group_domain.go:48`) |
| Creator | `newAllocationStrategy` |
| Controller | `lotHandler` (`inventory/lot_handler.go:10`), `groupHandler` (`accounts/group_handler.go:23`) |
| Polymorphism | `lotState`, `AllocationStrategy` |
| Pure Fabrication, Indirection | Repository, notifier, facade |
| Protected Variations | Cách lưu trữ, gửi thông báo, sinh mã đều nằm sau interface |

## 4. Chi tiết từng bước

Mỗi bước chỉ được commit khi `gofmt`, `go vet`, unit test và integration test đều đạt. R01–R05 và R07–R10 chạy integration cho năm package liên quan (inventory, accounts, planning, mealai, app). R06 và R11 chạy toàn bộ backend. Số test từng bước ghi ở [LOG.md](LOG.md).

### Phạm vi A

**R01 (`f3f81f2`) Entity `Lot`.** Xử lý S-05. Quy tắc về vị trí, hạn dùng, ghi chú và lượng còn lại chuyển từ `patchLot` vào method của `Lot`; vị trí có kiểu riêng `StorageLocation`. Nguyên lý: Information Expert.

**R02 (`0c3bb53`) State.** Xử lý S-03. Ba nơi tự gán chuỗi được thay bằng `lotState`.

```go
// trước                                  // sau
lot.RemainingQty = amount                 l.RemainingQty = amount
if amount == 0 {                          l.Lifecycle = lotStateOf(l.Lifecycle).
    lot.Lifecycle = "consumed"                AfterRemainingChanged(amount).Name()
} else {
    lot.Lifecycle = "active"
}
```

**R03 (`c3376c4`) Strategy và Factory.** Xử lý S-04. Đoạn `if` ở mục 2 còn một dòng:

```go
allocations, err := newAllocationStrategy(line).Allocate(candidates, line.Quantity, s.db.Today())
```

Hàm `Allocate` cũ còn lại dưới dạng hàm bọc vì test cũ đang gọi.

**R04 (`8296a30`) Repository.** Xử lý S-06. Câu SQL được chuyển nguyên văn và giữ thứ tự khóa. Có hai chỗ gộp: bốn câu `INSERT` biến động kho thành một, và hai câu đọc lô thành một. Dữ liệu lưu không đổi.

**R05 (`30e4b33`) `lotService`.** Xử lý S-02 và S-08. `Consume` (CC 45) tách thành `inLockOrder`, `consumeLine`, `normalizeConsumption`, `checkStock`, `deduct`, `convertToBaseUnit`. Hàm phức tạp nhất của phần lô là `checkStock`, CC 12.

**R06 (`824aec1`) Controller và Facade.** Xử lý S-01, S-02 và một phần S-07. `lotHandler` chỉ đọc yêu cầu, gọi use case và ghi phản hồi.

### Phạm vi B

**R07 (`8a05d0a`) Luật nhóm.** Xử lý S-11. Quy tắc rời nhóm và chuyển quyền nằm trong `membership`, loại không gian trong `SpaceKind`, sĩ số trong `groupCapacity`.

```go
// trước                                                  // sau
if role == "leader" && n > 1 {                            if err = m.CanLeave(count); err != nil {
    return platform.Rule("Hãy chuyển quyền …")                return err
}                                                         }
```

**R08 (`a802a69`) Mã mời và thông báo.** Xử lý S-12 và S-13 bằng `InviteCodeGenerator` và `groupNotifier`.

**R09 (`b77a178`) Repository nhóm.** Xử lý S-14. Ba repository theo bảng. Hai câu đổi vai trò gộp thành một câu có tham số.

**R10 (`d655a17`) `groupService`.** Xử lý S-09 (phần nhóm) và S-10. Cờ `dryRun` được thay bằng hai use case riêng là `PreviewJoin` và `Join`. Phần "khóa nhóm rồi kiểm tra trưởng nhóm", trước lặp ở năm handler, gom về `asLeader`.

**R11 (`9c9db49`, `9834cc2`) Controller nhóm.** Xử lý S-15. Kiểm tra quản trị viên gom về `usersOnly`, áp tại nơi đăng ký route (`accounts/group_handler.go:39`); `groups.go` bị xóa. Lần đo đầu tiên sau R11 cho thấy `TransferLeader` còn CC 11 (mục tiêu ≤ 10) và service còn một câu `SET LOCAL`. Commit `9834cc2` sửa cả hai, sau đó toàn bộ số liệu được đo lại.

## 5. So sánh định lượng

| Chỉ số | Phần nhóm | accounts (cả package) | inventory (cả package) |
|---|---|---|---|
| Hàm trộn HTTP và SQL | 11 → **0** | 35 → 24 | 17 → 13 |
| File chứa cả HTTP và SQL | 1 → 0 | 7 → 6 | 3 → 3 |
| CC trung bình | 8.45 → 2.48 | 9.42 → 5.27 | 10.49 → 5.18 |
| CC lớn nhất | 25 → **8** | 60 → 60 | 45 → 40 |
| Số hàm CC > 10 | 6 → 0 | 21 → 15 | 25 → 19 |
| Hàm dài nhất (dòng) | 93 → 29 | 175 → 175 | 129 → 129 |
| Số hàm dài > 50 dòng | 4 → 0 | 14 → 10 | 19 → 14 |
| Interface | 0 → 6 | 0 → 6 | 0 → 6 |
| Hàm phụ nhận cả `*http.Request` | 1 → 0 | 2 → 1 | 4 → 4 |
| Hàm có tham số bool | 0 → 0 | 0 → 0 | 2 → 2 |
| Method của kiểu lớn nhất | 16 → **28** | 60 → 48 | 43 → 39 |
| File dài nhất (dòng) | 646 → 490 | 646 → 555 | 954 → 647 |
| Số file | 1 → 6 | 11 → 16 | 11 → 17 |
| Dòng code | 646 → 1000 | 2660 → 3017 | 2660 → 3073 |

**Cải thiện.** Phần nhóm nằm trọn trong phạm vi nên đạt mọi mục tiêu về phân tầng và độ phức tạp. Với phần lô, cả bốn handler lẫn SQL (`getLot`, `patchLot`, `consumeLot`, `discardLot`) đã hết trộn tầng.

**Xấu đi.**

- *Kiểu lớn nhất của phần nhóm tăng từ 16 lên 28 method.* Trước đây 16 là số method của `Service` nằm trong `groups.go`, còn cả `Service` có 60. Nay `groupService` gom mọi use case của ba UC cùng các bước phụ. Các method ngắn (CC tối đa 8) và cùng một chủ đề, nhưng đây vẫn là kiểu lớn. Nếu phần nhóm phát triển thêm thì nên tách riêng use case mã mời.
- *Dòng code tăng*: 357 dòng ở accounts, 413 dòng ở inventory. Phần tăng là interface, kiểu dữ liệu và chữ ký hàm. Đây là giá của việc tách tầng, đổi lại độ dài hàm trung bình giảm khoảng một nửa.

**Không đổi.**

- *CC lớn nhất và hàm dài nhất của cả package* thuộc về hàm ngoài phạm vi: `catalogAdmin` (CC 60, 175 dòng) và `patchItem` (CC 40, 129 dòng).
- *Stamp coupling của inventory vẫn là 4.* `member`, `version`, `filters`, `lotScopeArgs` còn được phần mua sắm và UC12 sử dụng, nên S-07 chỉ giải quyết được một phần.
- *Hai hàm có tham số bool* (`CopySpace`, `lockList`) cũng nằm ngoài phạm vi.

## 6. Bảo toàn hành vi

| Mục | Trước | Sau |
|---|---|---|
| build, gofmt, vet | đạt | đạt |
| Unit test (`-race`) | 295 đạt, 0 trượt, 0 bỏ qua | 333 đạt, 0 trượt, 0 bỏ qua |
| Integration test (`-race`) | 862 đạt, 0 trượt, 0 bỏ qua | 900 đạt, 0 trượt, 0 bỏ qua |
| Độ phủ accounts | 86.32% | 87.31% |
| Độ phủ inventory | 87.95% | 88.99% |
| `openapi.json`, migration | — | không đổi |

- Không file test cũ nào bị sửa. Bảy file test mới thêm 38 ca, tất cả chạy không cần Postgres. Các ca này cũng được tính trong lượt integration, nên hai dòng trên cùng tăng 38.
- Mọi chuỗi trong mã nguồn trước và sau đã được đối chiếu (bỏ qua chuỗi từ 14 ký tự trở xuống): không thông điệp lỗi nào bị mất hay đổi. SQL chỉ khác ở các chỗ gộp đã nêu tại R04 và R09.
- Khả năng kiểm thử: trước đây muốn kiểm tra quy tắc trừ kho phải có Postgres. Nay `inventory/lot_service_test.go` chạy `Consume` với repository giả, còn `accounts/group_service_test.go` kiểm tra được thứ tự "khóa nhóm rồi mới kiểm tra lại mã mời".

**Điều kiện đo.** Máy làm việc không có Go, nên mọi lệnh chạy trong container Linux với Go 1.26.11, Postgres, Redis, SeaweedFS và Mailpit. Postgres tắt `fsync` để chạy nhanh hơn, giống nhau ở cả hai lần đo. Lần đo "trước" đầu tiên trượt một test giới hạn tần suất do cầu nối mạng tới Redis quá chậm. Sau khi nối thẳng, test này đạt 10/10 lần và toàn bộ được đo lại; số liệu trong báo cáo là của lần đo lại.

## 7. Đánh giá theo checklist môn học

Bản trước và bản sau được chấm **trong hai phạm vi đã chọn**. Thư mục `course/slides/` chưa có slide nên dùng nguyên [CHECKLIST.md](course/CHECKLIST.md). ✅ đạt, ⚠️ đạt một phần, ❌ chưa đạt.

### Kiến trúc phân tầng

| Tiêu chí | Trước | Sau | Bằng chứng (bản sau) |
|---|---|---|---|
| Handler không chứa SQL hay quy tắc | ❌ S-02, S-10 | ✅ | Hàm trộn tầng: nhóm 0; bốn handler lô đều đã tách |
| Nghiệp vụ không phụ thuộc HTTP | ❌ S-02, S-10 | ✅ | Không có `net/http` trong file service và domain |
| Truy cập dữ liệu tách riêng | ❌ S-06 | ✅ | SQL chỉ ở `lot_repository.go`, `group_repository.go` |
| Phụ thuộc một chiều | ❌ | ⚠️ | handler → service → domain. Service vẫn giữ `*platform.DB` để mở giao dịch, khóa quyền và ghi nhật ký |

### Coupling

| Mức | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Content coupling | ✅ | ✅ | Không có |
| Common coupling | ✅ | ✅ | Không có trạng thái toàn cục trong hai phạm vi |
| Control coupling | ❌ S-04 | ⚠️ | Đã thay bằng Strategy và hai use case riêng. Còn hàm bọc `Allocate` (`inventory/allocation.go:63`) cho test cũ, và trường `strategy` của API được rẽ nhánh một lần tại `inventory/lot_service.go:382` |
| Stamp coupling | ❌ S-07, S-15 | ⚠️ | Nhóm 1 → 0; inventory còn 4 hàm do phần ngoài phạm vi dùng |
| Data coupling | ❌ | ✅ | Service nhận mã định danh và struct lệnh (`lotPatch`, `consumeCommand`, `groupPatch`) |

### Cohesion

| Đối tượng | Trước | Sau |
|---|---|---|
| `inventory.Service` | ❌ communicational/logical, 43 method | ⚠️ phần lô là facade; phần mua sắm còn nguyên, 39 method |
| `accounts.Service` | ❌ logical, 60 method | ⚠️ phần nhóm đã tách; còn OTP, danh mục, quản trị, 48 method |
| Phần nhóm | ❌ procedural, handler tới 93 dòng | ✅ functional ở mức hàm, dài nhất 29 dòng |
| `Consume` | ❌ procedural, 128 dòng | ✅ chuỗi các hàm functional, dài nhất 34 dòng trong phần lô |

### SOLID

| Nguyên lý | Trước | Sau | Bằng chứng |
|---|---|---|---|
| SRP | ❌ S-01, S-08, S-09 | ✅ | Mỗi file một tầng |
| OCP | ❌ S-04 | ✅ | `inventory/allocation.go:21` |
| LSP | — chưa có interface | ✅ | `TestAllocationStrategiesOnSameStock` chạy các chiến lược qua cùng interface |
| ISP | — chưa có interface | ⚠️ | Đã tách theo vai trò; `memberRepository` vẫn có 12 method |
| DIP | ❌ S-06, S-12, S-13 | ⚠️ | Repository, notifier, generator đều qua interface; `*platform.DB` vẫn là kiểu cụ thể |

### GRASP

| Nguyên tắc | Trước | Sau | Bằng chứng |
|---|---|---|---|
| Information Expert | ❌ S-03, S-05, S-11 | ✅ | `inventory/lot.go:53`, `accounts/group_domain.go:48` |
| Creator | ❌ | ✅ | `inventory/allocation.go:35` |
| Controller | ❌ S-02, S-10 | ✅ | `inventory/lot_handler.go:10`, `accounts/group_handler.go:23` |
| Low Coupling | ❌ | ⚠️ | Xem bảng coupling |
| High Cohesion | ❌ | ⚠️ | Xem bảng cohesion |
| Polymorphism | ❌ S-03, S-04 | ✅ | `lotState`, `AllocationStrategy` |
| Pure Fabrication | ❌ S-06 | ✅ | Repository, notifier |
| Indirection | ❌ | ✅ | Facade `Service` |
| Protected Variations | ❌ S-06, S-13 | ✅ | Interface cho lưu trữ, hàng đợi, sinh mã |

### Design pattern

| Pattern | Trước | Sau |
|---|---|---|
| Strategy, State, Factory, Repository, Facade | ❌ | ✅ |
| Observer | ❌ S-12 | ⚠️ dạng đơn giản, một người nhận |

### Bảo toàn hành vi

| Tiêu chí | Kết quả |
|---|---|
| Toàn bộ test cũ đạt, không sửa test cũ | ✅ |
| `openapi.json`, migration không đổi | ✅ `contract_unchanged=yes` |
| Thông điệp lỗi, mã lỗi, JSON giữ nguyên | ✅ test cũ kiểm tra qua HTTP; chuỗi đã đối chiếu |
| Mỗi bước là một commit nhỏ, test đạt | ✅ R11 có thêm một commit sửa |

## 8. Hạn chế và hướng phát triển

**Phần chưa làm, nằm ngoài phạm vi**

- Xem và lọc tủ lạnh (UC12: `listLots`, `summarizeLots`) và phần mua sắm vẫn trộn tầng. Đây là toàn bộ 13 hàm còn lại của inventory.
- Đăng nhập, OTP, danh mục và quản trị vẫn nằm trong `accounts.Service`.
- `overwrittenFields` và hàm đọc `If-Match` bị lặp giữa hai package, nên đưa về `platform`.

**Đánh đổi**

- Nhiều file và nhiều lớp gián tiếp hơn: để đọc một use case phải mở handler, service và repository.
- Service vẫn nhận `pgx.Tx`, nên nghiệp vụ chưa độc lập hoàn toàn với Postgres. Làm vậy để giữ một giao dịch và thứ tự khóa như cũ.

**Khác biệt của Go so với OOP kinh điển**

- Go không có kế thừa: Strategy và State dùng interface với struct, phần dùng chung là hàm (`takeByExpiry`, `stateForRemaining`).
- Interface được cài đặt ngầm định, nên có thể đặt ở phía sử dụng.
- `private` có phạm vi package, không phải lớp. Ranh giới giữa các tầng trong cùng package do quy ước đặt tên file giữ, trình biên dịch không chặn.

## 9. Kết luận

Trong hai phạm vi đã chọn, handler, use case, quy tắc miền và SQL đã nằm ở các tầng riêng. Quy tắc nghiệp vụ kiểm thử được mà không cần cơ sở dữ liệu, và toàn bộ test cũ vẫn đạt mà không phải sửa. Phần chưa refactor của hai package còn các vấn đề ban đầu và có thể xử lý theo cùng trình tự: đưa quy tắc vào miền, tách repository, gom use case, rồi thu gọn handler.

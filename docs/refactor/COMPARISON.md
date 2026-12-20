# So sánh chỉ số trước và sau refactor

- Trước: `before` (commit `a22ef74`, 2026-12-20T16:30:43Z)
- Sau: `after` (commit `9834cc2`, 2026-12-20T16:58:01Z)

Ký hiệu: ✅ tốt hơn · ⚠️ xấu hơn · = không đổi · (không đánh giá) với chỉ số chỉ mô tả quy mô.

## Package `accounts`

| Chỉ số | Trước | Sau | Chênh lệch | Đánh giá |
|---|---|---|---|---|
| Số file (không tính test) | 11 | 16 | +5 | (không đánh giá) |
| Số dòng code (không rỗng, không comment) | 2660 | 3017 | +357 | (không đánh giá) |
| File dài nhất (dòng) | 646 | 555 | -91 | ✅ |
| Số hàm/method | 79 | 154 | +75 | (không đánh giá) |
| Số struct | 3 | 20 | +17 | (không đánh giá) |
| Số interface (trừu tượng hóa, DIP) | 0 | 6 | +6 | ✅ |
| Độ phức tạp vòng (CC) trung bình | 9.42 | 5.27 | -4.15 | ✅ |
| CC lớn nhất | 60 | 60 | 0 | = |
| Số hàm có CC > 10 | 21 | 15 | -6 | ✅ |
| Độ dài hàm trung bình (dòng) | 31.77 | 17.62 | -14.15 | ✅ |
| Hàm dài nhất (dòng) | 175 | 175 | 0 | = |
| Số hàm dài > 50 dòng | 14 | 10 | -4 | ✅ |
| Độ lồng điều khiển sâu nhất | 5 | 5 | 0 | = |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 35 | 24 | -11 | ✅ |
| File chứa cả HTTP và SQL | 7 | 6 | -1 | ✅ |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 2 | 1 | -1 | ✅ |
| Hàm có tham số bool (dấu hiệu control coupling) | 0 | 0 | 0 | = |
| Số method của kiểu lớn nhất (God class) | 60 | 48 | -12 | ✅ |
| Số package import (efferent coupling) | 22 | 22 | 0 | = |
| Kiểu có nhiều method nhất | `Service` | `Service` | | |

**Kiểu và số method (trước → sau)**

| Kiểu | Loại | Method trước | Method sau | Ghi chú |
|---|---|---|---|---|
| `Service` | struct | 60 | 48 |  |
| `groupService` | struct | — | 28 | mới |
| `groupHandler` | struct | — | 12 | mới |
| `memberRepository` | interface | — | 12 | mới |
| `pgMemberRepository` | struct | — | 12 | mới |
| `groupRepository` | interface | — | 10 | mới |
| `pgGroupRepository` | struct | — | 10 | mới |
| `inviteRepository` | interface | — | 7 | mới |
| `pgInviteRepository` | struct | — | 7 | mới |
| `membership` | struct | — | 5 | mới |
| `queueGroupNotifier` | struct | — | 4 | mới |
| `groupNotifier` | interface | — | 3 | mới |
| `groupSettings` | interface | — | 3 | mới |
| `groupPatch` | struct | — | 2 | mới |
| `InviteCodeGenerator` | interface | — | 1 | mới |
| `SpaceKind` | named | — | 1 | mới |
| `copySelection` | struct | — | 1 | mới |
| `groupCapacity` | struct | — | 1 | mới |
| `randomInviteCodeGenerator` | struct | — | 1 | mới |
| `MemberRole` | named | — | 0 | mới |
| `catalogInput` | struct | 0 | 0 |  |
| `claims` | struct | 0 | 0 |  |
| `familyMembership` | struct | — | 0 | mới |
| `groupOverview` | struct | — | 0 | mới |
| `groupProfile` | struct | — | 0 | mới |
| `invite` | struct | — | 0 | mới |
| `inviteStatus` | struct | — | 0 | mới |
| `joinResult` | struct | — | 0 | mới |
| `mediaValidator` | named | — | 0 | mới |

**Hàm trộn tầng HTTP + SQL**

- Trước (35): `Service.getConfigs`, `Service.setConfigs`, `Service.auditLogs`, `Service.adminUsers`, `Service.adminUser`, `Service.catalog`, `Service.catalogAdmin`, `Service.reviewFood`, `Service.listSpaces`, `Service.createSpace`, `Service.getSpace`, `Service.updateSpace`, `Service.currentInvite`, `Service.createInvite`, `Service.revokeInvite`, `Service.joinSpace`, `Service.leaveSpace`, `Service.removeMember`, `Service.transferLeader`, `Service.deleteAccount`, `Service.getProfile`, `Service.updateProfile`, `Service.getSettings`, `Service.setSettings`, `Service.forgotPassword`, `Service.resetPassword`, `Service.changePassword`, `Service.register`, `Service.resendOTP`, `Service.verifyOTP`, `Service.login`, `Service.refresh`, `Service.logout`, `Service.registerDevice`, `Service.deleteDevice`
- Sau (24): `Service.getConfigs`, `Service.setConfigs`, `Service.auditLogs`, `Service.adminUsers`, `Service.adminUser`, `Service.catalog`, `Service.catalogAdmin`, `Service.reviewFood`, `Service.deleteAccount`, `Service.getProfile`, `Service.updateProfile`, `Service.getSettings`, `Service.setSettings`, `Service.forgotPassword`, `Service.resetPassword`, `Service.changePassword`, `Service.register`, `Service.resendOTP`, `Service.verifyOTP`, `Service.login`, `Service.refresh`, `Service.logout`, `Service.registerDevice`, `Service.deleteDevice`

## Package `accounts [^group]`

| Chỉ số | Trước | Sau | Chênh lệch | Đánh giá |
|---|---|---|---|---|
| Số file (không tính test) | 1 | 6 | +5 | (không đánh giá) |
| Số dòng code (không rỗng, không comment) | 646 | 1000 | +354 | (không đánh giá) |
| File dài nhất (dòng) | 646 | 490 | -156 | ✅ |
| Số hàm/method | 20 | 95 | +75 | (không đánh giá) |
| Số struct | 0 | 17 | +17 | (không đánh giá) |
| Số interface (trừu tượng hóa, DIP) | 0 | 6 | +6 | ✅ |
| Độ phức tạp vòng (CC) trung bình | 8.45 | 2.48 | -5.97 | ✅ |
| CC lớn nhất | 25 | 8 | -17 | ✅ |
| Số hàm có CC > 10 | 6 | 0 | -6 | ✅ |
| Độ dài hàm trung bình (dòng) | 31.55 | 8.77 | -22.78 | ✅ |
| Hàm dài nhất (dòng) | 93 | 29 | -64 | ✅ |
| Số hàm dài > 50 dòng | 4 | 0 | -4 | ✅ |
| Độ lồng điều khiển sâu nhất | 3 | 2 | -1 | ✅ |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 11 | 0 | -11 | ✅ |
| File chứa cả HTTP và SQL | 1 | 0 | -1 | ✅ |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 1 | 0 | -1 | ✅ |
| Hàm có tham số bool (dấu hiệu control coupling) | 0 | 0 | 0 | = |
| Số method của kiểu lớn nhất (God class) | 16 | 28 | +12 | ⚠️ |
| Số package import (efferent coupling) | 12 | 11 | -1 | ✅ |
| Kiểu có nhiều method nhất | `Service` | `groupService` | | |

**Kiểu và số method (trước → sau)**

| Kiểu | Loại | Method trước | Method sau | Ghi chú |
|---|---|---|---|---|
| `groupService` | struct | — | 28 | mới |
| `groupHandler` | struct | — | 12 | mới |
| `memberRepository` | interface | — | 12 | mới |
| `pgMemberRepository` | struct | — | 12 | mới |
| `groupRepository` | interface | — | 10 | mới |
| `pgGroupRepository` | struct | — | 10 | mới |
| `inviteRepository` | interface | — | 7 | mới |
| `pgInviteRepository` | struct | — | 7 | mới |
| `membership` | struct | — | 5 | mới |
| `queueGroupNotifier` | struct | — | 4 | mới |
| `groupNotifier` | interface | — | 3 | mới |
| `groupSettings` | interface | — | 3 | mới |
| `groupPatch` | struct | — | 2 | mới |
| `InviteCodeGenerator` | interface | — | 1 | mới |
| `SpaceKind` | named | — | 1 | mới |
| `copySelection` | struct | — | 1 | mới |
| `groupCapacity` | struct | — | 1 | mới |
| `randomInviteCodeGenerator` | struct | — | 1 | mới |
| `MemberRole` | named | — | 0 | mới |
| `familyMembership` | struct | — | 0 | mới |
| `groupOverview` | struct | — | 0 | mới |
| `groupProfile` | struct | — | 0 | mới |
| `invite` | struct | — | 0 | mới |
| `inviteStatus` | struct | — | 0 | mới |
| `joinResult` | struct | — | 0 | mới |
| `mediaValidator` | named | — | 0 | mới |

**Hàm trộn tầng HTTP + SQL**

- Trước (11): `Service.listSpaces`, `Service.createSpace`, `Service.getSpace`, `Service.updateSpace`, `Service.currentInvite`, `Service.createInvite`, `Service.revokeInvite`, `Service.joinSpace`, `Service.leaveSpace`, `Service.removeMember`, `Service.transferLeader`
- Sau (0): không có

## Package `inventory`

| Chỉ số | Trước | Sau | Chênh lệch | Đánh giá |
|---|---|---|---|---|
| Số file (không tính test) | 11 | 17 | +6 | (không đánh giá) |
| Số dòng code (không rỗng, không comment) | 2660 | 3073 | +413 | (không đánh giá) |
| File dài nhất (dòng) | 954 | 647 | -307 | ✅ |
| Số hàm/method | 65 | 149 | +84 | (không đánh giá) |
| Số struct | 19 | 37 | +18 | (không đánh giá) |
| Số interface (trừu tượng hóa, DIP) | 0 | 6 | +6 | ✅ |
| Độ phức tạp vòng (CC) trung bình | 10.49 | 5.18 | -5.31 | ✅ |
| CC lớn nhất | 45 | 40 | -5 | ✅ |
| Số hàm có CC > 10 | 25 | 19 | -6 | ✅ |
| Độ dài hàm trung bình (dòng) | 36.62 | 17.72 | -18.90 | ✅ |
| Hàm dài nhất (dòng) | 129 | 129 | 0 | = |
| Số hàm dài > 50 dòng | 19 | 14 | -5 | ✅ |
| Độ lồng điều khiển sâu nhất | 4 | 4 | 0 | = |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 17 | 13 | -4 | ✅ |
| File chứa cả HTTP và SQL | 3 | 3 | 0 | = |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 4 | 4 | 0 | = |
| Hàm có tham số bool (dấu hiệu control coupling) | 2 | 2 | 0 | = |
| Số method của kiểu lớn nhất (God class) | 43 | 39 | -4 | ✅ |
| Số package import (efferent coupling) | 16 | 16 | 0 | = |
| Kiểu có nhiều method nhất | `Service` | `Service` | | |

**Kiểu và số method (trước → sau)**

| Kiểu | Loại | Method trước | Method sau | Ghi chú |
|---|---|---|---|---|
| `Service` | struct | 43 | 39 |  |
| `lotService` | struct | — | 18 | mới |
| `lotRepository` | interface | — | 9 | mới |
| `pgLotRepository` | struct | — | 9 | mới |
| `pgStockRepository` | struct | — | 8 | mới |
| `stockRepository` | interface | — | 8 | mới |
| `lotHandler` | struct | — | 6 | mới |
| `Lot` | struct | 0 | 5 |  |
| `activeLot` | struct | — | 4 | mới |
| `consumedLot` | struct | — | 4 | mới |
| `discardedLot` | struct | — | 4 | mới |
| `lotState` | interface | — | 4 | mới |
| `movementRepository` | interface | — | 4 | mới |
| `pgMovementRepository` | struct | — | 4 | mới |
| `lotPatch` | struct | 0 | 3 |  |
| `fefoStrategy` | struct | — | 2 | mới |
| `lotDefaults` | interface | — | 2 | mới |
| `pgLotDefaults` | struct | — | 2 | mới |
| `AllocationStrategy` | interface | — | 1 | mới |
| `StorageLocation` | named | — | 1 | mới |
| `consumeCommand` | struct | — | 1 | mới |
| `discardCommand` | struct | — | 1 | mới |
| `lotFacets` | named | 1 | 1 |  |
| `selectedLotsStrategy` | struct | — | 1 | mới |
| `singleLotStrategy` | struct | — | 1 | mới |
| `Allocation` | struct | 0 | 0 |  |
| `AllocationLot` | struct | 0 | 0 |  |
| `Item` | struct | 0 | 0 |  |
| `ItemInput` | struct | 0 | 0 |  |
| `List` | struct | 0 | 0 |  |
| `ListInput` | struct | 0 | 0 |  |
| `ListSummary` | struct | 0 | 0 |  |
| `LotInput` | struct | 0 | 0 |  |
| `MonthSummary` | struct | 0 | 0 |  |
| `Movement` | struct | 0 | 0 |  |
| `PurchaseInput` | struct | 0 | 0 |  |
| `PurchaseResult` | struct | 0 | 0 |  |
| `StockItemInput` | struct | 0 | 0 |  |
| `StockResult` | struct | 0 | 0 |  |
| `lotDetail` | struct | — | 0 | mới |
| `lotFacet` | struct | 0 | 0 |  |
| `lotMovement` | struct | — | 0 | mới |
| `newLot` | struct | — | 0 | mới |
| `pantryGroup` | struct | 0 | 0 |  |
| `stockLot` | struct | — | 0 | mới |

**Hàm trộn tầng HTTP + SQL**

- Trước (17): `filters`, `Service.getLot`, `Service.patchLot`, `Service.consumeLot`, `Service.discardLot`, `Service.getList`, `Service.patchList`, `Service.deleteList`, `Service.copyList`, `Service.patchItem`, `Service.deleteItem`, `Service.undoPurchase`, `Service.assignItem`, `lotScopeArgs`, `Service.listLots`, `Service.listLists`, `Service.summarizeLots`
- Sau (13): `filters`, `Service.getList`, `Service.patchList`, `Service.deleteList`, `Service.copyList`, `Service.patchItem`, `Service.deleteItem`, `Service.undoPurchase`, `Service.assignItem`, `lotScopeArgs`, `Service.listLots`, `Service.listLists`, `Service.summarizeLots`

## Kiểm thử và hợp đồng API

| Mục | Trước | Sau |
|---|---|---|
| commit | a22ef74 | 9834cc2 |
| go_version | go1.26.11 | go1.26.11 |
| build | pass | pass |
| gofmt | pass | pass |
| vet | pass | pass |
| race | -race | -race |
| unit_tests | pass=295 fail=0 skip=0 | pass=333 fail=0 skip=0 |
| integration_tests | pass=862 fail=0 skip=0 | pass=900 fail=0 skip=0 |
| coverage | accounts=86.32% inventory=87.95% | accounts=87.31% inventory=88.99% |
| contract_unchanged | yes (openapi.json, migrations giống tag before-refactor) | yes (openapi.json, migrations giống tag before-refactor) |

## Thay đổi mã nguồn (before-refactor..HEAD)

```
 backend/internal/modules/accounts/group_domain.go  |  89 +++
 .../internal/modules/accounts/group_domain_test.go |  78 +++
 backend/internal/modules/accounts/group_handler.go | 187 ++++++
 backend/internal/modules/accounts/group_invite.go  |  58 ++
 .../internal/modules/accounts/group_invite_test.go |  92 +++
 .../internal/modules/accounts/group_notifier.go    |  34 ++
 .../internal/modules/accounts/group_repository.go  | 256 ++++++++
 backend/internal/modules/accounts/group_service.go | 554 ++++++++++++++++++
 .../modules/accounts/group_service_test.go         | 136 +++++
 backend/internal/modules/accounts/groups.go        | 649 ---------------------
 backend/internal/modules/accounts/service.go       |   5 +-
 backend/internal/modules/inventory/allocation.go   |  99 ++++
 .../internal/modules/inventory/allocation_test.go  |  63 ++
 backend/internal/modules/inventory/cook_preview.go |   2 +-
 backend/internal/modules/inventory/domain.go       |  55 --
 backend/internal/modules/inventory/http.go         | 321 +---------
 backend/internal/modules/inventory/lot.go          | 115 ++++
 backend/internal/modules/inventory/lot_handler.go  | 102 ++++
 .../internal/modules/inventory/lot_repository.go   | 290 +++++++++
 backend/internal/modules/inventory/lot_service.go  | 596 +++++++++++++++++++
 .../internal/modules/inventory/lot_service_test.go | 150 +++++
 backend/internal/modules/inventory/lot_state.go    |  77 +++
 .../internal/modules/inventory/lot_state_test.go   |  54 ++
 backend/internal/modules/inventory/lot_test.go     |  80 +++
 .../internal/modules/inventory/meal_selection.go   |  25 -
 backend/internal/modules/inventory/service.go      | 361 +-----------
 26 files changed, 3147 insertions(+), 1381 deletions(-)
```

## Các commit refactor

- `f3f81f2` refactor(inventory): chuyển quy tắc của lô vào entity Lot
- `0c3bb53` refactor(inventory): vòng đời lô theo State pattern
- `c3376c4` refactor(inventory): phân bổ lô bằng Strategy và Factory
- `8296a30` refactor(inventory): tách SQL của lô vào repository
- `30e4b33` refactor(inventory): thêm lotService cho các use case của lô
- `824aec1` refactor(inventory): controller mỏng cho lô, Service thành facade
- `8a05d0a` refactor(accounts): luật nhóm gom về membership, SpaceKind, groupCapacity
- `a802a69` refactor(accounts): sinh mã mời và thông báo nhóm thành phần thay được
- `b77a178` refactor(accounts): gom SQL của nhóm vào repository
- `d655a17` refactor(accounts): use case nhóm vào groupService
- `9c9db49` refactor(accounts): controller nhóm mỏng, bỏ groups.go
- `9834cc2` refactor(accounts): tách kiểm tra chuyển quyền, đưa SET LOCAL vào repository

## Sơ đồ lớp

- Trước: `docs/refactor/before/uml/` · Sau: `docs/refactor/after/uml/`

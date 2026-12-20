# Chỉ số thiết kế — after

Commit: `9834cc2` · Thời điểm đo: 2026-12-20T16:58:01Z

## Package `inventory`

| Chỉ số | Giá trị |
|---|---|
| Số file (không tính test) | 17 |
| Số dòng code (không rỗng, không comment) | 3073 |
| File dài nhất (dòng) | 647 |
| Số hàm/method | 149 |
| Số struct | 37 |
| Số interface (trừu tượng hóa, DIP) | 6 |
| Độ phức tạp vòng (CC) trung bình | 5.18 |
| CC lớn nhất | 40 |
| Số hàm có CC > 10 | 19 |
| Độ dài hàm trung bình (dòng) | 17.72 |
| Hàm dài nhất (dòng) | 129 |
| Số hàm dài > 50 dòng | 14 |
| Độ lồng điều khiển sâu nhất | 4 |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 13 |
| File chứa cả HTTP và SQL | 3 |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 4 |
| Hàm có tham số bool (dấu hiệu control coupling) | 2 |
| Số method của kiểu lớn nhất (God class) | 39 |
| Số package import (efferent coupling) | 16 |
| Kiểu có nhiều method nhất | `Service` |

**10 hàm phức tạp nhất**

| Hàm | File | CC | Dòng | Lồng | HTTP | SQL |
|---|---|---|---|---|---|---|
| `Service.patchItem` | http.go:343 | 40 | 129 | 2 | ✓ | ✓ |
| `Service.StockItems` | shopping.go:381 | 26 | 96 | 3 |  | ✓ |
| `Service.addItem` | shopping.go:147 | 26 | 81 | 4 |  | ✓ |
| `Service.assignItem` | http.go:538 | 25 | 88 | 3 | ✓ | ✓ |
| `Service.CopySpace` | lifecycle.go:11 | 24 | 85 | 4 |  | ✓ |
| `Service.copyList` | http.go:259 | 24 | 83 | 2 | ✓ | ✓ |
| `Service.Purchase` | shopping.go:285 | 24 | 78 | 3 |  | ✓ |
| `Service.listLists` | pagination.go:184 | 22 | 76 | 3 | ✓ | ✓ |
| `Service.listLots` | pagination.go:71 | 20 | 79 | 2 | ✓ | ✓ |
| `Service.RemapFood` | lifecycle.go:106 | 20 | 69 | 2 |  | ✓ |

**Kiểu (struct/interface) và số method**

| Kiểu | Loại | Field | Method | File |
|---|---|---|---|---|
| `Service` | struct | 3 | 39 | service.go |
| `lotService` | struct | 6 | 18 | lot_service.go |
| `lotRepository` | interface | 0 | 9 | lot_repository.go |
| `pgLotRepository` | struct | 0 | 9 | lot_repository.go |
| `pgStockRepository` | struct | 0 | 8 | lot_repository.go |
| `stockRepository` | interface | 0 | 8 | lot_repository.go |
| `lotHandler` | struct | 1 | 6 | lot_handler.go |
| `Lot` | struct | 15 | 5 | lot.go |
| `activeLot` | struct | 0 | 4 | lot_state.go |
| `consumedLot` | struct | 0 | 4 | lot_state.go |
| `discardedLot` | struct | 0 | 4 | lot_state.go |
| `lotState` | interface | 0 | 4 | lot_state.go |
| `movementRepository` | interface | 0 | 4 | lot_repository.go |
| `pgMovementRepository` | struct | 0 | 4 | lot_repository.go |
| `lotPatch` | struct | 5 | 3 | lot_service.go |
| `fefoStrategy` | struct | 0 | 2 | allocation.go |
| `lotDefaults` | interface | 0 | 2 | lot_repository.go |
| `pgLotDefaults` | struct | 0 | 2 | lot_repository.go |
| `AllocationStrategy` | interface | 0 | 1 | allocation.go |
| `StorageLocation` | named | 0 | 1 | lot.go |
| `consumeCommand` | struct | 3 | 1 | lot_service.go |
| `discardCommand` | struct | 2 | 1 | lot_service.go |
| `lotFacets` | named | 0 | 1 | pagination.go |
| `selectedLotsStrategy` | struct | 0 | 1 | allocation.go |
| `singleLotStrategy` | struct | 1 | 1 | allocation.go |
| `Allocation` | struct | 2 | 0 | allocation.go |
| `AllocationLot` | struct | 3 | 0 | allocation.go |
| `Item` | struct | 17 | 0 | shopping.go |
| `ItemInput` | struct | 6 | 0 | shopping.go |
| `List` | struct | 7 | 0 | shopping.go |
| `ListInput` | struct | 4 | 0 | shopping.go |
| `ListSummary` | struct | 4 | 0 | pagination.go |
| `LotInput` | struct | 10 | 0 | lot_service.go |
| `MonthSummary` | struct | 3 | 0 | pagination.go |
| `Movement` | struct | 7 | 0 | lot_repository.go |
| `PurchaseInput` | struct | 5 | 0 | shopping.go |
| `PurchaseResult` | struct | 3 | 0 | shopping.go |
| `StockItemInput` | struct | 7 | 0 | shopping.go |
| `StockResult` | struct | 5 | 0 | shopping.go |
| `lotDetail` | struct | 3 | 0 | lot_service.go |
| `lotFacet` | struct | 4 | 0 | pagination.go |
| `lotMovement` | struct | 4 | 0 | lot_repository.go |
| `newLot` | struct | 7 | 0 | lot_repository.go |
| `pantryGroup` | struct | 9 | 0 | pantry_summary.go |
| `stockLot` | struct | 4 | 0 | lot_repository.go |

**Hàm trộn tầng (vừa HTTP vừa SQL):** 13 — `filters`, `Service.getList`, `Service.patchList`, `Service.deleteList`, `Service.copyList`, `Service.patchItem`, `Service.deleteItem`, `Service.undoPurchase`, `Service.assignItem`, `lotScopeArgs`, `Service.listLots`, `Service.listLists`, `Service.summarizeLots`

## Package `accounts`

| Chỉ số | Giá trị |
|---|---|
| Số file (không tính test) | 16 |
| Số dòng code (không rỗng, không comment) | 3017 |
| File dài nhất (dòng) | 555 |
| Số hàm/method | 154 |
| Số struct | 20 |
| Số interface (trừu tượng hóa, DIP) | 6 |
| Độ phức tạp vòng (CC) trung bình | 5.27 |
| CC lớn nhất | 60 |
| Số hàm có CC > 10 | 15 |
| Độ dài hàm trung bình (dòng) | 17.62 |
| Hàm dài nhất (dòng) | 175 |
| Số hàm dài > 50 dòng | 10 |
| Độ lồng điều khiển sâu nhất | 5 |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 24 |
| File chứa cả HTTP và SQL | 6 |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 1 |
| Hàm có tham số bool (dấu hiệu control coupling) | 0 |
| Số method của kiểu lớn nhất (God class) | 48 |
| Số package import (efferent coupling) | 22 |
| Kiểu có nhiều method nhất | `Service` |

**10 hàm phức tạp nhất**

| Hàm | File | CC | Dòng | Lồng | HTTP | SQL |
|---|---|---|---|---|---|---|
| `Service.catalogAdmin` | catalog.go:125 | 60 | 175 | 5 | ✓ | ✓ |
| `Service.deleteAccount` | privacy.go:17 | 35 | 123 | 3 | ✓ | ✓ |
| `Service.adminUser` | admin.go:178 | 32 | 84 | 2 | ✓ | ✓ |
| `Service.updateProfile` | profile.go:36 | 30 | 107 | 3 | ✓ | ✓ |
| `Service.verifyOTP` | service.go:214 | 25 | 95 | 2 | ✓ | ✓ |
| `Service.refresh` | service.go:385 | 24 | 96 | 3 | ✓ | ✓ |
| `validateConfig` | admin.go:21 | 24 | 45 | 3 |  |  |
| `Service.login` | service.go:309 | 19 | 76 | 2 | ✓ | ✓ |
| `Service.HandleAccountPurge` | privacy.go:140 | 18 | 61 | 2 |  | ✓ |
| `Service.reviewFood` | catalog.go:312 | 18 | 60 | 3 | ✓ | ✓ |

**Kiểu (struct/interface) và số method**

| Kiểu | Loại | Field | Method | File |
|---|---|---|---|---|
| `Service` | struct | 7 | 48 | service.go |
| `groupService` | struct | 7 | 28 | group_service.go |
| `groupHandler` | struct | 1 | 12 | group_handler.go |
| `memberRepository` | interface | 0 | 12 | group_repository.go |
| `pgMemberRepository` | struct | 0 | 12 | group_repository.go |
| `groupRepository` | interface | 0 | 10 | group_repository.go |
| `pgGroupRepository` | struct | 0 | 10 | group_repository.go |
| `inviteRepository` | interface | 0 | 7 | group_repository.go |
| `pgInviteRepository` | struct | 0 | 7 | group_repository.go |
| `membership` | struct | 2 | 5 | group_domain.go |
| `queueGroupNotifier` | struct | 1 | 4 | group_notifier.go |
| `groupNotifier` | interface | 0 | 3 | group_notifier.go |
| `groupSettings` | interface | 0 | 3 | group_service.go |
| `groupPatch` | struct | 2 | 2 | group_service.go |
| `InviteCodeGenerator` | interface | 0 | 1 | group_invite.go |
| `SpaceKind` | named | 0 | 1 | group_domain.go |
| `copySelection` | struct | 3 | 1 | group_service.go |
| `groupCapacity` | struct | 1 | 1 | group_domain.go |
| `randomInviteCodeGenerator` | struct | 0 | 1 | group_invite.go |
| `MemberRole` | named | 0 | 0 | group_domain.go |
| `catalogInput` | struct | 11 | 0 | catalog.go |
| `claims` | struct | 7 | 0 | security.go |
| `familyMembership` | struct | 3 | 0 | group_repository.go |
| `groupOverview` | struct | 5 | 0 | group_repository.go |
| `groupProfile` | struct | 3 | 0 | group_repository.go |
| `invite` | struct | 2 | 0 | group_repository.go |
| `inviteStatus` | struct | 3 | 0 | group_service.go |
| `joinResult` | struct | 4 | 0 | group_service.go |
| `mediaValidator` | named | 0 | 0 | group_service.go |

**Hàm trộn tầng (vừa HTTP vừa SQL):** 24 — `Service.getConfigs`, `Service.setConfigs`, `Service.auditLogs`, `Service.adminUsers`, `Service.adminUser`, `Service.catalog`, `Service.catalogAdmin`, `Service.reviewFood`, `Service.deleteAccount`, `Service.getProfile`, `Service.updateProfile`, `Service.getSettings`, `Service.setSettings`, `Service.forgotPassword`, `Service.resetPassword`, `Service.changePassword`, `Service.register`, `Service.resendOTP`, `Service.verifyOTP`, `Service.login`, `Service.refresh`, `Service.logout`, `Service.registerDevice`, `Service.deleteDevice`

## Package `accounts [^group]`

| Chỉ số | Giá trị |
|---|---|
| Số file (không tính test) | 6 |
| Số dòng code (không rỗng, không comment) | 1000 |
| File dài nhất (dòng) | 490 |
| Số hàm/method | 95 |
| Số struct | 17 |
| Số interface (trừu tượng hóa, DIP) | 6 |
| Độ phức tạp vòng (CC) trung bình | 2.48 |
| CC lớn nhất | 8 |
| Số hàm có CC > 10 | 0 |
| Độ dài hàm trung bình (dòng) | 8.77 |
| Hàm dài nhất (dòng) | 29 |
| Số hàm dài > 50 dòng | 0 |
| Độ lồng điều khiển sâu nhất | 2 |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 0 |
| File chứa cả HTTP và SQL | 0 |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 0 |
| Hàm có tham số bool (dấu hiệu control coupling) | 0 |
| Số method của kiểu lớn nhất (God class) | 28 |
| Số package import (efferent coupling) | 11 |
| Kiểu có nhiều method nhất | `groupService` |

**10 hàm phức tạp nhất**

| Hàm | File | CC | Dòng | Lồng | HTTP | SQL |
|---|---|---|---|---|---|---|
| `groupService.CreateSpace` | group_service.go:92 | 8 | 29 | 1 |  |  |
| `groupService.Leave` | group_service.go:433 | 8 | 27 | 2 |  |  |
| `groupService.UpdateSpace` | group_service.go:178 | 7 | 27 | 2 |  |  |
| `groupService.recordJoinAttempt` | group_service.go:309 | 7 | 24 | 1 |  |  |
| `groupService.checkJoiner` | group_service.go:410 | 7 | 21 | 1 |  |  |
| `groupService.TransferLeader` | group_service.go:501 | 7 | 21 | 1 |  |  |
| `groupService.withInvite` | group_service.go:362 | 6 | 24 | 1 |  |  |
| `groupService.RemoveMember` | group_service.go:479 | 6 | 21 | 1 |  |  |
| `groupService.lockInvitedGroup` | group_service.go:388 | 6 | 20 | 1 |  |  |
| `groupService.CreateInvite` | group_service.go:275 | 5 | 22 | 1 |  |  |

**Kiểu (struct/interface) và số method**

| Kiểu | Loại | Field | Method | File |
|---|---|---|---|---|
| `groupService` | struct | 7 | 28 | group_service.go |
| `groupHandler` | struct | 1 | 12 | group_handler.go |
| `memberRepository` | interface | 0 | 12 | group_repository.go |
| `pgMemberRepository` | struct | 0 | 12 | group_repository.go |
| `groupRepository` | interface | 0 | 10 | group_repository.go |
| `pgGroupRepository` | struct | 0 | 10 | group_repository.go |
| `inviteRepository` | interface | 0 | 7 | group_repository.go |
| `pgInviteRepository` | struct | 0 | 7 | group_repository.go |
| `membership` | struct | 2 | 5 | group_domain.go |
| `queueGroupNotifier` | struct | 1 | 4 | group_notifier.go |
| `groupNotifier` | interface | 0 | 3 | group_notifier.go |
| `groupSettings` | interface | 0 | 3 | group_service.go |
| `groupPatch` | struct | 2 | 2 | group_service.go |
| `InviteCodeGenerator` | interface | 0 | 1 | group_invite.go |
| `SpaceKind` | named | 0 | 1 | group_domain.go |
| `copySelection` | struct | 3 | 1 | group_service.go |
| `groupCapacity` | struct | 1 | 1 | group_domain.go |
| `randomInviteCodeGenerator` | struct | 0 | 1 | group_invite.go |
| `MemberRole` | named | 0 | 0 | group_domain.go |
| `familyMembership` | struct | 3 | 0 | group_repository.go |
| `groupOverview` | struct | 5 | 0 | group_repository.go |
| `groupProfile` | struct | 3 | 0 | group_repository.go |
| `invite` | struct | 2 | 0 | group_repository.go |
| `inviteStatus` | struct | 3 | 0 | group_service.go |
| `joinResult` | struct | 4 | 0 | group_service.go |
| `mediaValidator` | named | 0 | 0 | group_service.go |

**Hàm trộn tầng (vừa HTTP vừa SQL):** 0 — 


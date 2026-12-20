# Chỉ số thiết kế — before

Commit: `a22ef74` · Thời điểm đo: 2026-12-20T16:30:43Z

## Package `inventory`

| Chỉ số | Giá trị |
|---|---|
| Số file (không tính test) | 11 |
| Số dòng code (không rỗng, không comment) | 2660 |
| File dài nhất (dòng) | 954 |
| Số hàm/method | 65 |
| Số struct | 19 |
| Số interface (trừu tượng hóa, DIP) | 0 |
| Độ phức tạp vòng (CC) trung bình | 10.49 |
| CC lớn nhất | 45 |
| Số hàm có CC > 10 | 25 |
| Độ dài hàm trung bình (dòng) | 36.62 |
| Hàm dài nhất (dòng) | 129 |
| Số hàm dài > 50 dòng | 19 |
| Độ lồng điều khiển sâu nhất | 4 |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 17 |
| File chứa cả HTTP và SQL | 3 |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 4 |
| Hàm có tham số bool (dấu hiệu control coupling) | 2 |
| Số method của kiểu lớn nhất (God class) | 43 |
| Số package import (efferent coupling) | 16 |
| Kiểu có nhiều method nhất | `Service` |

**10 hàm phức tạp nhất**

| Hàm | File | CC | Dòng | Lồng | HTTP | SQL |
|---|---|---|---|---|---|---|
| `Service.Consume` | service.go:218 | 45 | 128 | 4 |  | ✓ |
| `Service.patchItem` | http.go:652 | 40 | 129 | 2 | ✓ | ✓ |
| `Service.patchLot` | http.go:201 | 32 | 107 | 2 | ✓ | ✓ |
| `Service.StockItems` | shopping.go:381 | 26 | 96 | 3 |  | ✓ |
| `Service.addItem` | shopping.go:147 | 26 | 81 | 4 |  | ✓ |
| `Service.assignItem` | http.go:847 | 25 | 88 | 3 | ✓ | ✓ |
| `Service.CopySpace` | lifecycle.go:11 | 24 | 85 | 4 |  | ✓ |
| `Service.copyList` | http.go:568 | 24 | 83 | 2 | ✓ | ✓ |
| `Service.Purchase` | shopping.go:285 | 24 | 78 | 3 |  | ✓ |
| `Service.listLists` | pagination.go:184 | 22 | 76 | 3 | ✓ | ✓ |

**Kiểu (struct/interface) và số method**

| Kiểu | Loại | Field | Method | File |
|---|---|---|---|---|
| `Service` | struct | 2 | 43 | service.go |
| `lotFacets` | named | 0 | 1 | pagination.go |
| `Allocation` | struct | 2 | 0 | domain.go |
| `AllocationLot` | struct | 3 | 0 | domain.go |
| `Item` | struct | 17 | 0 | shopping.go |
| `ItemInput` | struct | 6 | 0 | shopping.go |
| `List` | struct | 7 | 0 | shopping.go |
| `ListInput` | struct | 4 | 0 | shopping.go |
| `ListSummary` | struct | 4 | 0 | pagination.go |
| `Lot` | struct | 15 | 0 | service.go |
| `LotInput` | struct | 10 | 0 | service.go |
| `MonthSummary` | struct | 3 | 0 | pagination.go |
| `Movement` | struct | 7 | 0 | http.go |
| `PurchaseInput` | struct | 5 | 0 | shopping.go |
| `PurchaseResult` | struct | 3 | 0 | shopping.go |
| `StockItemInput` | struct | 7 | 0 | shopping.go |
| `StockResult` | struct | 5 | 0 | shopping.go |
| `lotFacet` | struct | 4 | 0 | pagination.go |
| `lotPatch` | struct | 5 | 0 | http.go |
| `pantryGroup` | struct | 9 | 0 | pantry_summary.go |

**Hàm trộn tầng (vừa HTTP vừa SQL):** 17 — `filters`, `Service.getLot`, `Service.patchLot`, `Service.consumeLot`, `Service.discardLot`, `Service.getList`, `Service.patchList`, `Service.deleteList`, `Service.copyList`, `Service.patchItem`, `Service.deleteItem`, `Service.undoPurchase`, `Service.assignItem`, `lotScopeArgs`, `Service.listLots`, `Service.listLists`, `Service.summarizeLots`

## Package `accounts`

| Chỉ số | Giá trị |
|---|---|
| Số file (không tính test) | 11 |
| Số dòng code (không rỗng, không comment) | 2660 |
| File dài nhất (dòng) | 646 |
| Số hàm/method | 79 |
| Số struct | 3 |
| Số interface (trừu tượng hóa, DIP) | 0 |
| Độ phức tạp vòng (CC) trung bình | 9.42 |
| CC lớn nhất | 60 |
| Số hàm có CC > 10 | 21 |
| Độ dài hàm trung bình (dòng) | 31.77 |
| Hàm dài nhất (dòng) | 175 |
| Số hàm dài > 50 dòng | 14 |
| Độ lồng điều khiển sâu nhất | 5 |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 35 |
| File chứa cả HTTP và SQL | 7 |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 2 |
| Hàm có tham số bool (dấu hiệu control coupling) | 0 |
| Số method của kiểu lớn nhất (God class) | 60 |
| Số package import (efferent coupling) | 22 |
| Kiểu có nhiều method nhất | `Service` |

**10 hàm phức tạp nhất**

| Hàm | File | CC | Dòng | Lồng | HTTP | SQL |
|---|---|---|---|---|---|---|
| `Service.catalogAdmin` | catalog.go:125 | 60 | 175 | 5 | ✓ | ✓ |
| `Service.deleteAccount` | privacy.go:17 | 35 | 123 | 3 | ✓ | ✓ |
| `Service.adminUser` | admin.go:178 | 32 | 84 | 2 | ✓ | ✓ |
| `Service.updateProfile` | profile.go:36 | 30 | 107 | 3 | ✓ | ✓ |
| `Service.verifyOTP` | service.go:211 | 25 | 95 | 2 | ✓ | ✓ |
| `Service.joinSpace` | groups.go:416 | 25 | 93 | 1 | ✓ | ✓ |
| `Service.refresh` | service.go:382 | 24 | 96 | 3 | ✓ | ✓ |
| `validateConfig` | admin.go:21 | 24 | 45 | 3 |  |  |
| `Service.updateSpace` | groups.go:166 | 20 | 79 | 3 | ✓ | ✓ |
| `Service.login` | service.go:306 | 19 | 76 | 2 | ✓ | ✓ |

**Kiểu (struct/interface) và số method**

| Kiểu | Loại | Field | Method | File |
|---|---|---|---|---|
| `Service` | struct | 6 | 60 | service.go |
| `catalogInput` | struct | 11 | 0 | catalog.go |
| `claims` | struct | 7 | 0 | security.go |

**Hàm trộn tầng (vừa HTTP vừa SQL):** 35 — `Service.getConfigs`, `Service.setConfigs`, `Service.auditLogs`, `Service.adminUsers`, `Service.adminUser`, `Service.catalog`, `Service.catalogAdmin`, `Service.reviewFood`, `Service.listSpaces`, `Service.createSpace`, `Service.getSpace`, `Service.updateSpace`, `Service.currentInvite`, `Service.createInvite`, `Service.revokeInvite`, `Service.joinSpace`, `Service.leaveSpace`, `Service.removeMember`, `Service.transferLeader`, `Service.deleteAccount`, `Service.getProfile`, `Service.updateProfile`, `Service.getSettings`, `Service.setSettings`, `Service.forgotPassword`, `Service.resetPassword`, `Service.changePassword`, `Service.register`, `Service.resendOTP`, `Service.verifyOTP`, `Service.login`, `Service.refresh`, `Service.logout`, `Service.registerDevice`, `Service.deleteDevice`

## Package `accounts [^group]`

| Chỉ số | Giá trị |
|---|---|
| Số file (không tính test) | 1 |
| Số dòng code (không rỗng, không comment) | 646 |
| File dài nhất (dòng) | 646 |
| Số hàm/method | 20 |
| Số struct | 0 |
| Số interface (trừu tượng hóa, DIP) | 0 |
| Độ phức tạp vòng (CC) trung bình | 8.45 |
| CC lớn nhất | 25 |
| Số hàm có CC > 10 | 6 |
| Độ dài hàm trung bình (dòng) | 31.55 |
| Hàm dài nhất (dòng) | 93 |
| Số hàm dài > 50 dòng | 4 |
| Độ lồng điều khiển sâu nhất | 3 |
| Hàm trộn tầng (HTTP + SQL trong cùng hàm) | 11 |
| File chứa cả HTTP và SQL | 1 |
| Hàm phụ nhận cả *http.Request (stamp coupling) | 1 |
| Hàm có tham số bool (dấu hiệu control coupling) | 0 |
| Số method của kiểu lớn nhất (God class) | 16 |
| Số package import (efferent coupling) | 12 |
| Kiểu có nhiều method nhất | `Service` |

**10 hàm phức tạp nhất**

| Hàm | File | CC | Dòng | Lồng | HTTP | SQL |
|---|---|---|---|---|---|---|
| `Service.joinSpace` | groups.go:416 | 25 | 93 | 1 | ✓ | ✓ |
| `Service.updateSpace` | groups.go:166 | 20 | 79 | 3 | ✓ | ✓ |
| `Service.createSpace` | groups.go:62 | 17 | 62 | 2 | ✓ | ✓ |
| `Service.transferLeader` | groups.go:592 | 16 | 58 | 2 | ✓ | ✓ |
| `Service.leaveSpace` | groups.go:509 | 14 | 44 | 2 | ✓ | ✓ |
| `Service.removeMember` | groups.go:553 | 11 | 39 | 2 | ✓ | ✓ |
| `Service.currentInvite` | groups.go:274 | 9 | 40 | 1 | ✓ | ✓ |
| `Service.createInvite` | groups.go:314 | 8 | 34 | 1 | ✓ | ✓ |
| `Service.joinAttempt` | groups.go:370 | 8 | 29 | 1 |  | ✓ |
| `Service.getSpace` | groups.go:124 | 6 | 25 | 1 | ✓ | ✓ |

**Kiểu (struct/interface) và số method**

| Kiểu | Loại | Field | Method | File |
|---|---|---|---|---|

**Hàm trộn tầng (vừa HTTP vừa SQL):** 11 — `Service.listSpaces`, `Service.createSpace`, `Service.getSpace`, `Service.updateSpace`, `Service.currentInvite`, `Service.createInvite`, `Service.revokeInvite`, `Service.joinSpace`, `Service.leaveSpace`, `Service.removeMember`, `Service.transferLeader`


# RESULT – Kết quả và bước kế tiếp theo từng pha

Tóm tắt ngắn. Chi tiết (phát hiện backend, lệch hi-fi, lỗi đã sửa, dữ liệu thử còn sót) ở `LOGGING.md`; phần chưa kiểm ở `TESTER.md`. Cập nhật tệp này cuối mỗi pha.

Trạng thái chung: toàn bộ commit **local** trên nhánh `baocao` (từ 15/12/2026; trước đó nhánh `frontend`), chưa push. Lần kiểm gần nhất (15/12/2026): `npx tsc --noEmit` sạch, Jest 85 suites / 711 tests đạt (`--runInBand`, 16/12 sau sửa màn Mời thành viên). Lint chưa chạy (chưa có cấu hình ESLint). Thiết bị kiểm: Android thật Samsung SM-G610F (API 27); **iOS chưa build/chạy**.

## Kế hoạch xử lý kiểm thử tồn đọng (6 bước, lập 15/12/2026)

Nguyên tắc: xếp theo mức khó và mức phụ thuộc thao tác trực tiếp của người thực hiện tăng dần. Danh sách mã, cách làm và kết quả mong đợi ở `TESTER.md`; kết quả từng lần chạy ở `LOGGING.md` ("Nhật ký kiểm tra bước 1…"). Còn **15 kịch bản** (K3-10, K3-25, K4-02 đã đóng "chỉ kiểm bằng Jest" ngày 15/12; K7-25, K7-26 đạt).

| Bước | Nội dung | Kịch bản | Người cần làm | Tiến độ (15/12/2026) |
|---|---|---|---|---|
| 0 | Chốt mốc `tsc` + Jest; sửa tài liệu | (việc chung) | Duyệt đóng 3 mục Jest-only | **Xong:** tsc sạch, Jest 85 suites / 709 tests; đã đóng K3-10, K3-25, K4-02; K2-30 chốt dùng bộ chọn ngày |
| 1 | Agent tự lái Android bằng `adb` + `uiautomator`, đối chiếu backend bằng script | K7-25, K7-26, K7-28, K7-10, KH-01, KH-03, K1-15, K1-16, K1-04 | Cắm máy, mở khóa | **Xong 16/12:** K7-25, K7-26, K7-28, K1-04, K1-15, KH-01, KH-03, K1-16a đạt; K1-16c đạt phía người nhập mã, phía trưởng nhóm backend không trả `maxMembers` khi nhóm đầy (đã sửa câu hiện sai, cần quyết định); K7-10 đã sửa và đạt (hộp thoại đóng, banner hiện); K1-16c: chốt chấp nhận chỉ hiện "Nhóm đã đạt số thành viên tối đa." |
| 2 | Thiết bị B / tài khoản thứ hai bằng script; AI với key OpenAI | K2-11, K4-AI, KH-06 | Cầm máy, trả lời `AskUserQuestion` | **16/12:** K2-11 đạt; K4-AI nhánh Hủy và không key đạt; KH-06 hai nhánh lỗi đạt. Nhánh thành công K4-AI/KH-06 bị chặn: key OpenAI chưa gắn thanh toán (429 → `provider_unavailable`) |
| 3 | Ngắt mạng thật một lượt (`adb kill-server`, chỉ reverse 8083 và 59000) | K3-23, K6-03, K7-24, KH-07 (+ "Header trống khi mở app lúc mất mạng") | Xác nhận chữ MSG33 | **Xong 16/12:** K3-23, K6-03, K7-24, KH-07 đạt; "Header trống" tái hiện (còn mở, hồi phục sau Thử lại) |
| 4 | Cử chỉ và trợ năng | K3-17 (nhấn giữ, thả ô quá khứ, mất mạng khi thả), KH-10 (TalkBack, tương phản), K5-05 nhánh rời màn khi đang tạo | Thao tác trực tiếp | **Xong 16/12:** K3-17, KH-10, K5-05 (nhánh rời màn) đạt; còn K5-05 E01/iOS |
| 5 | Dịch vụ ngoài | KH-11 (Mailpit local: agent kiểm HTML và bản văn bản thuần; Gmail/iOS Mail cần SMTP thật do người thực hiện cấp, kiểm nhánh STARTTLS ở Mailpit nếu cấu hình được) | Cấp SMTP thật, xem thư trên máy | **16/12:** Mailpit đạt; SMTP thật (Mailjet, STARTTLS) đạt với Yahoo (vào Spam, bố cục đúng); Gmail và iOS Mail chưa kiểm được do `hicas.vn` lỗi SPF/DKIM; **16/12: người thực hiện chốt bỏ qua xử lý SPF/DKIM** (ngoài khả năng), phần Gmail/iOS Mail giữ ở `TESTER.md` |
| 6 | iPhone và iPad | K1-14, K2-30 (cần dựng bộ chọn ngày và build lại dev client trước), K2-39, KH-12, K5-05 (iOS), K7-24 (iPhone, chế độ máy bay) | Cắm máy, chạy từng luồng; build lại iOS (`supportsTablet`) | **Hoãn (16/12/2026):** người thực hiện chưa ưu tiên kiểm iPhone/iPad; làm khi có điều kiện |

**Việc sửa lỗi song song (không phải kiểm thử):** hộp thoại thu hồi quyền admin không tự đóng khi backend từ chối (K7-10); sheet tạo danh sách chỉ cập nhật lỗi khi bấm lại; BR23 chưa chặn quản trị viên vào Thống kê; chuông Trang chủ chưa làm mới sau xuất báo cáo; chưa có ESLint; Jest in cảnh báo "did not exit one second after the test run"; dựng bộ chọn ngày UC11 · B (K2-30).

**Quan sát cần xét (chưa quyết):** khi bàn phím mở, sheet bị đẩy lên và tiêu đề sheet bị cắt dưới thanh trạng thái, nút cuối sheet phải cuộn mới thấy.

**Cách tiếp tục ở phiên sau (Android):**
1. `colima start`; `cd backend && make deps`; backend kèm key: `OPENAI_API_KEY_FILE="$PWD/.openai.key" make run` (tệp `backend/.openai.key` quyền 600, nằm trong `.git/info/exclude`, **không commit, không đọc nội dung**). Dùng PATH ở `env_init.sh` (Go `~/.dicho-dev/go/bin`, MacPorts, Android platform-tools). Lần biên dịch Go đầu mất vài phút.
2. Metro Android: `cd frontend && EXPO_PUBLIC_API_URL=http://127.0.0.1:58080 npx expo start --dev-client --port 8083 < /dev/null` (bundle lần đầu ~40 giây); `./scripts/interactive/adb.sh setup` rồi `launch`; `npm run seed` nếu DB trống.
3. Công cụ lái máy (đã thêm vào repo): `scripts/interactive/ui.py` (`texts`, `has`, `tap <chữ> [thứ tự]`, đọc `uiautomator`) và `scripts/interactive/login.sh <email>` (từ Màn chào, mật khẩu `MatKhau123`). Sau `adb shell pm clear com.nhom7.dichothongminh` lần mở đầu có hộp thoại dev menu: chạm "Continue" (540,1727) rồi nút × (953,906). Nút bánh răng của dev menu che avatar: chạm góc trên phải (1010,112). Danh sách mua của nhóm có nút "Tạo danh sách" ở cuối, phải cuộn.
4. Tài khoản admin: nếu hạ nhầm, khôi phục bằng `scripts/make-admin.sh admin@example.com admin` (hiện có hai admin: `admin@example.com`, `fe-it-1795927850607@example.com`; thử thu hồi nhánh admin cuối cùng thì tạm hạ cái còn lại rồi khôi phục).
5. Cuối phiên: tắt Metro (cổng 8083), tiến trình `dicho` và `colima stop`; chỉ tắt các tiến trình do phiên này khởi động.

## Bước kế tiếp (hiện tại)

0. (Đã cũ; xem kế hoạch 6 bước ở trên.) **K6** (thứ tự đã chốt 30/11: K7 trước, K6 sau): K7.0–K7.4 và **K6.0 (nền Q01)** và **K6.1 (giao diện)** đã dựng; **K6.2** (nối) cũng đã dựng, UC20 xong về mã; K6-01…K6-03 chờ kiểm trên máy. Sau đó: kịch bản testing theo `TESTER.md`, ESLint, hạng mục treo ở mục 1 và 5. Kế hoạch ở `LOGGING.md` mục 7, nhật kí K6 ở cuối mục đó. K7 cần Metro khởi động lại và chạy trên máy (K7-01…K7-26).

1. **K4–K5 đã kiểm trên máy (12/12/2026, Android):** gợi ý, xác nhận nấu, lịch ngày, hộp thư, thống kê và xuất báo cáo đạt các kịch bản chính và ngoại lệ dựng được (chi tiết ở `LOGGING.md` "Nhật kí kiểm tra K4–K5"). Còn lại ở `TESTER.md`: K4-02 (400 mã 2002 không tái hiện được, chỉ Jest) và K5-05 (E01 thất bại xuất, rời màn khi đang tạo, iOS). Phát hiện mức thấp: đổi món bằng liên kết sâu trên màn nấu đang mở làm sai đơn vị hiển thị; banner MSG33 còn sót ở chi tiết công thức sau khi có mạng lại. Chưa có thay đổi mã trong đợt này.
2. Làm K6 → K7 theo `../../docs/FE-HANDOFF.md`; trang Quản trị riêng (UC23–UC25, BR23) **làm sau cùng**; UC20 (tìm kiếm) và các mục tầng 2–3 còn lại theo thứ tự đó.
3. Sau khi dựng xong: xây kịch bản testing theo `TESTER.md`, chạy trên máy (Android, rồi iPhone khi cắm), thêm Jest cho phần logic thuần còn thiếu.
4. Việc cần người thực hiện: báo Hiếu và Mạnh các thay đổi Figma/lệch hi-fi (UC15–UC19 ngày 01/12, lối vào Trang chủ và Sắp hết hạn cho UC18, một ô lượng mỗi nguyên liệu ở UC19, các lệch ở K5.1–K5.4); xác nhận khi nào push nhánh `baocao`; cung cấp Firebase/Apple/tên miền để bật FCM/APNs và App Links; cắm iPhone để kiểm iOS.
5. Treo kỹ thuật: ESLint; hủy đăng ký thiết bị A15 và push A14 (đã viết, chưa gọi); cử chỉ vuốt trên lô (UC12 B2a).

## Kết quả theo pha

### K0 · Khung dự án, UC01–UC03, điều hướng (29/11/2026)
- Xong: khung Expo, HTTP client, UC02 (Màn chào, Đăng nhập kèm E01–E03b, Đăng xuất), UC01 (Đăng ký, OTP, E01–E03), UC03 (quên/đặt lại/đổi mật khẩu), khung điều hướng (header, 5 tab, bộ chọn không gian, Trang chủ), `npm run seed`.
- Kiểm: 17 suites / 130 tests đạt; luồng reset/đổi mật khẩu chạy trên Android thật.
- Multi-agent thử nghiệm: dùng cho UC02-B, UC01, UC03 (Worker Haiku/flash_lite), kết quả ổn khi brief đủ thông số.

### K1 · UC04–UC07 (29/11/2026)
- Xong: Hồ sơ, Cài đặt thông báo, Hộp thư, xóa tài khoản; nhóm (xem, tạo, mời, thu hồi/tạo mã mới, nhập mã, QR, xóa thành viên, chuyển quyền, rời/giải tán).
- Kiểm: 24 suites / 175 tests đạt; chạy một phần trên Android thật, tìm và sửa 6 lỗi (Idempotency-Key, `reminderDays`, bàn phím che sheet, …).
- Kiểm trên Android thật 08/12/2026: K1-01, 02, 07–13 đạt; K1-03…K1-06 đạt một phần; 7 điểm "Còn mở" (a–g) ở `LOGGING.md`, đã sửa/đóng hết 08–09/12 (a, c, d ngày 08; b, g sửa và e, f đóng ngày 09; K1-03, K1-06 đạt trên máy, K1-05 kiểm bằng unit test và API). Còn: K1-04, K1-14 (iOS), K1-15 ở `TESTER.md`.

### K2.0–K2.1 · UC08 lõi (30/11/2026)
- Xong: tab Mua sắm, chi tiết danh sách, thêm nhanh, form mặt hàng, sao chép, lịch sử; seed thêm 2 danh sách hoàn tất.
- Kiểm: 250 tests đạt; xác nhận nhiều luồng trên Android thật, sửa 8 lỗi bố cục/dữ liệu.
- Quyết định (01/12/2026): ưu tiên dựng toàn bộ frontend trước, kiểm theo kịch bản sau.

### K2.2 UC08-B phân công · K2.3 UC09 đánh dấu đã mua · K2.4 UC12 tab Tủ lạnh (01/12/2026)
- Xong cả ba; 270 → 293 → 331 tests đạt. K2.2–K2.4 đã chạy các luồng chính trên Android thật; sửa lỗi nhấn giữ, viền ô nhập, padding.
- Còn: K2-07…K2-22.

### Kiểm K2 trên máy, vòng 1–8 (09–11/12/2026)
- Vòng 1–4 (UC08, đánh dấu đã mua, phân công, cất vào tủ) và **vòng 5 (nhập tay UC11-B: K2-27, K2-28; K2-29 và K2-30 một phần)** đã chạy trên Android thật; sửa L1–L8 (L7, L8 ở vòng 5: lỗi vị trí cũ sau khi thêm thực phẩm mới, và bàn phím che ô Ghi chú → thành phần dùng chung `KeyboardAwareScrollView` cho 5 form). **Vòng 6 (xem/lọc tủ K2-17, 18, 19, 21) đạt**; K2-22 (>100 thực phẩm) chốt chấp nhận giới hạn, chưa phân trang. **Vòng 7 (điều chỉnh lô UC13: K2-31…K2-38) đạt**, không có lỗi mới; còn vài nhánh nhỏ ở `TESTER.md` (Một nửa/Hết, FEFO quay lại, Chuyển sang Bỏ đi, Giữ hạn cũ). **Vòng 8 (mất mạng, MSG35) đạt**: sửa 2 lỗi (L9 màn rà soát cất vào tủ mất dòng khi mất mạng, L9b "Tải lại" ở Sửa mặt hàng không nạp lại form); K2-02, 03 (một phần), 12, 20, 25, 29 xong; còn nhánh nhỏ ở `TESTER.md`. **Nhóm K2 đã đóng trên Android (12/12/2026)**; chỉ còn ở `TESTER.md`: K2-30 và K2-39 (cần iPhone, để sau cùng); K2-11 chờ backend (đã chuyển sang "Lỗi và việc còn mở"). Đã thêm toast khi backend báo `overwrittenFields`. K2-03 đóng theo thiết kế backend (gộp theo trường, không 409 khi sửa chồng).

### Kiểm K3 trên máy, vòng 1 (12/12/2026)
- Đạt trên Android thật: tab Công thức (tim, sao chép, form, lỗi, ảnh, xóa), chi tiết và đối chiếu, lịch tuần/ngày, thêm/sửa/xóa-hoàn tác món, MSG28, món trùng, UC10 (đề xuất, tạo, gộp, MSG15, thêm phần thiếu, E04), làm mới cache. Sửa 2 lỗi: `parseQuantity('0.555')` thành 555; lỗi 422 mã 4004 "BR08" (danh sách đích đã hoàn tất) phải hiện MSG35. Vòng 2 đạt thêm K3-01/02/03, 07, 18, 20, 23 (xem trước), 25 B2a, 17 a–c. Còn lại ở `TESTER.md`: K3-10, 17 (món Đã nấu, ô quá khứ, mất mạng), 23 (mất mạng khi Tạo), 25 E03. Chi tiết ở `LOGGING.md`.

### K2.5 UC11 · K2.6 UC13 (01/12/2026)
- Xong (làm trực tiếp, không giao Worker): cất hàng đã mua vào tủ, thêm thực phẩm nhập tay, sửa lô, dùng theo FEFO/đích danh, bỏ đi; 357 → 385 tests đạt.
- **Chưa chạy trên máy**: K2-23…K2-38. Lệch chính: chưa có cử chỉ vuốt trên lô, chưa có nút "Cho vào tủ lạnh" từng mặt hàng.

### K3 · UC15–UC17 và UC10 (01–02/12/2026)
- K3.0 nền (API R01–R09, M01–M04, S15), K3.1 công thức + sheet UC18 · 03, K3.2 lịch bữa ăn (kéo thả bằng PanResponder), K3.3 bù thiếu, K3.4 nối và rà làm mới cache. 483 tests đạt.
- Trên máy: K3.2 chạy một phần (kéo thả thật đạt); K3.1, K3.3 chưa mở máy.
- Còn: xem mục "Kiểm K3 trên máy" bên dưới.

### K4 · UC18 gợi ý món, UC19 xác nhận đã nấu (02/12/2026; kiểm máy ngày hệ thống 30/11/2026)
- Xong K4.0–K4.4; 530 tests đạt. Lối vào UC18 thêm ở Trang chủ và Sắp hết hạn; UC19 dùng một ô lượng cho mỗi nguyên liệu.
- Kiểm trên Android thật: K4-04, 05, 07, 10, 12, 13; K4-03/K4-15 (E03, E04 hai thiết bị) đạt bằng phương pháp hỏi–đáp. Tìm và sửa 5 lỗi (đáng kể: `parseQuantity` sai từ 1.000).
- Còn: K4-01, 02, 08, 09, 11, 16, 19 và các phần "còn kiểm" của K4-06, 14, 17, 18.

### K5 · UC21 thống kê, UC22 xuất báo cáo, UC14 hộp thư (30/11/2026)
- Xong K5.0–K5.5; 567 tests đạt. Biểu đồ tự vẽ bằng `react-native-svg`; thêm `expo-file-system`, `expo-sharing`, dev client Android build lại (11 phút 43 giây). Push FCM viết sẵn (`push.ts`), **chưa bật**.
- Kiểm trên Android thật: Thống kê ba tab, B2 khoảng quá 12 tháng (MSG25), xuất PDF/CSV và chia sẻ, hộp thư, chạm thông báo báo cáo (K5-01…K5-05, phần đã đạt ghi trong bảng). Sửa lỗi đường xu hướng vẽ vòng tròn ở ngày không dữ liệu.
- Còn mở: xem "Bước kế tiếp" mục 1 và K5-04/K5-05.

### K7.0 · Nền và vỏ quản trị (30/11/2026)
- Xong: API D01/D02/D05/D06/D08/D09, hook, `AdminHeader`, `app/admin` (Trang Quản trị UC23 · 01), định tuyến theo vai trò ở `_layout` gốc, menu avatar không Thống kê.
- Kiểm: `tsc` sạch; 68 suites / 576 tests đạt; thăm dò backend thật (admin không có không gian, D01 không lọc trạng thái, D08 có 10 khóa). **Chưa chạy trên máy**: K7-01…K7-04.

### K7.1 · UC24 Tài khoản người dùng (30/11/2026)
- Xong: danh sách (tìm, tab trạng thái kèm số lượng), chi tiết, khóa với lý do (MSG19), mở khóa, cấp/thu hồi quyền quản trị (có hộp xác nhận); `SearchInput`, `SubHeader` có phụ đề, `Banner` tông info.
- Kiểm: `tsc` sạch; 70 suites / 596 tests đạt; thăm dò D02 thật (bắt buộc If-Match, bắt buộc lý do khóa, đổi vai trò thu hồi phiên). **Chưa chạy trên máy**: K7-05…K7-11.
- Sự cố khi thăm dò: script của tôi hạ nhầm `admin@example.com` xuống `user`; đã khôi phục (xem `LOGGING.md`).

### K7.2 · UC25 Cấu hình hệ thống (30/11/2026)
- Xong: danh sách 10 tham số, sheet sửa kèm giá trị cũ/mới, kiểm miền ở máy khách (MSG27), lưu nguyên tử bằng D09 (trọng số có ba ô).
- Kiểm: `tsc` sạch; 72 suites / 614 tests đạt; **đã kiểm D09 thật** (đổi 10 → 12, trọng số, giá trị sai bị 400) và khôi phục giá trị gốc. **Chưa chạy trên máy**: K7-12…K7-15.

### K7.3 · UC23 Danh mục dùng chung (30/11/2026)
- Xong cả bốn mục: Loại mặt hàng (A), Đơn vị đo (B, kèm xác nhận lần hai khi đổi hệ số và MSG22), Thực phẩm dùng chung (kèm duyệt/gộp thực phẩm riêng), Công thức mẫu (C, form theo UC15 kèm trạng thái). Ba mục không có hi-fi dựng theo mẫu Loại mặt hàng và đặc tả.
- Kiểm: `tsc` sạch; 77 suites / 653 tests đạt; thăm dò D03–D07/D11 trên backend thật (tên trùng 409/4003, PUT thực phẩm và công thức mẫu cần If-Match, xóa loại đang dùng 422). **Chưa chạy trên máy**: K7-16…K7-24. Luồng duyệt/gộp thực phẩm riêng chưa kiểm với dữ liệu thật.
- Dữ liệu thử còn sót: loại "Thử K73b" và ba thực phẩm "Thử K73…" đã ngừng sử dụng (không xóa hẳn được).

### K7.4 · Hoàn thiện và rà BR23 (30/11/2026)
- Xong: mọi màn trong `src/app` nay nằm trong một nhóm truy cập (`features/auth/routeAccess.ts`, có test kiểm đủ tệp); quản trị viên không vào được màn người dùng và người chưa đăng nhập không mở được màn có dữ liệu bằng liên kết sâu (trước đây các route không khai báo không bị chặn). Cập nhật `../AGENTS.md` (trang Quản trị đã dựng).
- Kiểm: `tsc` sạch; 78 suites / 655 tests đạt. **Chưa chạy trên máy**: K7-25, K7-26 (và K7-01…K7-24 ở các pha trước). Lịch sử cấu hình (D10) chưa dựng vì không có hi-fi.

### K6.0 · Nền tìm kiếm UC20 (30/11/2026)
- Xong: `features/search/` (Q01 `fetchSearchPage`, gom nhóm, ghép trang, suy trạng thái lô theo BR12, logic bộ lọc, `useSearch` phân trang cursor, `useReminderThreshold`); chưa có giao diện nên chưa có hạng mục cho tester.
- Phát hiện Q01 thật (chi tiết ở `LOGGING.md` K6.0): đếm theo loại ở `facets`, tìm không dấu, bộ lọc vị trí/hạn dùng chỉ còn lô, mục `lot` không có trạng thái hạn (app tự suy), `q` tối đa 100 ký tự.
- Kiểm: `tsc` sạch; thêm `search-logic` (8 ca) đạt; 79 suites / 663 tests đạt.

### K6.1 · Giao diện UC20 (30/11/2026)
- Xong: route `search` (ô gõ làm trễ, bộ lọc loại/vị trí/hạn, thẻ lọc ×, ba nhóm kết quả, MSG18, MSG33 + Thử lại), nối từ Trang chủ; dùng lại `FoodRow`, `FilterSheet`, `Pill`. Lệch hi-fi: thẻ công thức không có mô tả nguyên liệu (Q01 chỉ trả tên) và vài chữ giao diện (xem `LOGGING.md` K6.1).
- Kiểm: `tsc` sạch; thêm `search-rows` (4) và `search-screen` (7) đạt; 81 suites / 674 tests đạt. **Chưa chạy trên máy**: K6-01…K6-03 (cần Metro khởi động lại vì có route mới).

### K6.2 · Nối UC20 (30/11/2026)
- Xong: chạm mục danh mục mở Thêm thực phẩm đã điền sẵn (UC11 · B3); `['search']` được làm mới sau mọi thao tác ghi lô và công thức; bộ lọc giữ trong phiên màn hình.
- Kiểm: `tsc` sạch; 81 suites / 675 tests đạt. **Chưa chạy trên máy**: K6-01…K6-03.

### K7 · Kiểm trên máy vòng 1 (14/12/2026, Android thật)
- Đạt trên máy: K7-02, 06, 08, 10, 12, 16, 17, 18, 19; một phần K7-01, 03, 05, 07, 09, 13, 14 (phần còn lại đã ghi lại ở `TESTER.md`). Chi tiết, phát hiện và dữ liệu thử ở `LOGGING.md` "Nhật kí kiểm tra K7 trên máy, vòng 1".
- Phát hiện: hộp thoại thu hồi quyền admin không tự đóng khi backend từ chối (lỗi hiện phía sau hộp thoại); chưa sửa.
- Chưa kiểm: K7-04, 11, 15, 20–27 và các phần còn lại nêu trên; K6-01…K6-03. Bước kế tiếp: tiếp tục từ K7-13 (cấu hình), rồi Thực phẩm dùng chung, Công thức mẫu, BR23 và hồi quy.
- Chưa commit (chờ người thực hiện bảo).

### K7 · Kiểm trên máy vòng 2 (15/12/2026, Android thật)
- Đạt trên máy: K7-11, 13, 14, 15, 20, 21, 22 (Duyệt và Gộp với dữ liệu thật). Chi tiết, đối chiếu backend và dữ liệu thử ở `LOGGING.md` "Nhật kí kiểm tra K7 trên máy, vòng 2".
- Sửa mã: `admin/food.tsx` dùng `KeyboardAwareScrollView` (ô Hạn dùng gợi ý bị bàn phím che; đã kiểm trên máy); `components/BottomSheet.tsx` giới hạn 92% chiều cao và cuộn nội dung (danh sách dài như sheet Gộp và bộ chọn nguyên liệu bị tràn khỏi màn hình). **Bản sửa `BottomSheet` chưa kiểm trên máy; Jest chưa chạy lại** (phiên bị ngắt), `tsc` sạch.
- Chưa kiểm: K7-23, 24, 25, 26, 27, 04, các phần còn lại của K7-01, 03, 05, 07, 09; K6-01…K6-03; hồi quy các sheet sau khi sửa `BottomSheet` (K7-28). Bước kế tiếp: chạy `npx jest --runInBand`, kiểm K7-28 rồi tiếp từ K7-23.
- Chưa commit (chờ người thực hiện bảo).

## Tích hợp AI và nhật ký quản trị · 13/12/2026

- UC18 nối AI01/AI02 với đồng ý gửi dữ liệu, chờ kết quả, lý do và mở công thức. Kiểm trên thiết bị với OpenAI thật đang chờ cấu hình staging. Khi tác vụ hoàn tất, thông báo trong Hộp thư mở lại đúng kết quả.
- UC25 mở Nhật ký quản trị (D10) từ Cấu hình hệ thống. Có tải thêm theo cursor và giá trị cũ/mới cho thay đổi cấu hình.

## Trang chủ và phân quyền quản trị · 14/12/2026

- Trang chủ thu gọn phần đầu, mở nhanh thêm mặt hàng, thêm thực phẩm và lên bữa. Dữ liệu hiển thị gồm danh sách đang mua, hạn dùng theo món và công thức gợi ý. Trang Quản trị có lối vào trực tiếp Nhật ký quản trị.
- Kiểm trên Pixel 7 với backend Docker. Typecheck đạt, Jest 84 suites / 706 tests đạt.

## Rà luồng Trang chủ và làm mới dữ liệu · 14/12/2026

- Trang chủ có trạng thái đang tải, rỗng và thử lại. Số món còn mua dùng trường tổng hợp. Lần focus tiếp theo dùng truy vấn của không gian đang chọn.
- Typecheck và Jest 709 ca đạt. Pixel 7 kiểm số món và đổi giữa nhóm mẫu và không gian Cá nhân. Bản xem trước Brave đã cập nhật.

## 15/12/2026 · Mua sắm và nhật ký quản trị

- Mua sắm dùng cursor cho Danh sách và Lịch sử. Dữ liệu đã tải vẫn hiện khi trang sau lỗi.
- Nhật ký quản trị hiển thị tên người thao tác, nhãn tiếng Việt và thay đổi vai trò, trạng thái, lý do khóa.

## 17/12/2026 · Kiểm chứng staging HTTPS (Lima VM, Consul + Nomad + Traefik)

- Dựng stack staging trên VM Lima `dicho-stage`: PostgreSQL/Redis/SeaweedFS/Mailpit giữ nguyên volume dữ liệu mẫu; thêm Consul 2.1.1 (ACL, KV secret/TLS), Nomad 2.1.1 (ACL, `raw_exec` cho `dicho-migrate`, `dicho-api`, `dicho-worker`, `dicho-traefik`) và Traefik 3.6.25 HTTPS nội bộ. Migration chạy bằng batch job riêng; API/worker `AUTO_MIGRATE=false`. Gemini bật qua Consul KV (`gemini-3.1-flash-lite`), key chỉ nằm trong file 0600 trong VM, không đưa vào repo/log.
- Wrapper host `backend/deploy/staging/deploy.sh` + runbook `backend/deploy/staging/README.md`; chạy lại idempotent OK, `/readyz` qua `https://api.dicho.localhost` trả 200.
- App simulator iOS (iPhone 18 Pro + iPad mini A20 Pro, iOS 27.3) nhận CA nội bộ qua `simctl keychain add-root-cert`; Metro 8086 chạy `EXPO_PUBLIC_API_URL=https://api.dicho.localhost`.
- Kiểm trên máy: iPhone — đăng xuất/đăng nhập lại `hieu@example.com`, chọn `Nhóm Gia đình`, Trang chủ hiện dữ liệu, Mua sắm tải danh sách, Gợi ý món ăn và Gợi ý AI (Gemini trả `Trứng xào cà chua`, `Canh chua cá lóc`, mở lại được); iPad — đăng nhập `admin@example.com`, trang Quản trị đủ mục, Nhật ký quản trị hiển thị bản ghi. Chi tiết ở `LOGGING.md`/`TESTER.md`.
- Lưu ý: `servings=2/4` cho AI recommendations trả 400 do ràng buộc biểu diễn lượng nguyên liệu; `servings=3` chạy đúng. Yêu cầu xoay key Gemini đã từng bị dán vào chat.

## 18/12/2026 · Hướng dẫn nấu bằng hình

Chi tiết công thức và gợi ý AI mở được trình minh họa pixel theo bước. Thư viện có 100 thao tác, thay nguyên liệu và xem từng khung hình.

## 18/12/2026 · Thư viện 126 thao tác nấu pixel, hướng dẫn AI và tri thức RAG

- **Thư viện nấu ăn pixel (`feat/cooking`, commit `e402016`)**: mở rộng từ 100 lên **126 hoạt cảnh** (`COOKING_ACTION_COUNT=126`) trên lưới 64×44, nén các đoạn pixel ngang thành run và vẽ bằng `<View>` định vị tuyệt đối; bổ sung các thao tác như rửa, cọ rửa, bổ đôi, cắt múi, cắt thanh, cắt khoanh, cắt chéo, bào vỏ, lọc, sàng, hoà tan, quét dầu, nhúng bột, đánh trứng, nấu cháo, chần hai lần, nấu áp suất, chiên không dầu, vi sóng, gói, bóc vỏ, làm nguội, cấp đông, cân, ép nước, tắt bếp (có cảnh bật/tắt lửa và vặn núm). `CookingCoach` có tìm kiếm thư viện 126 thao tác, đổi bước/khung, đổi nguyên liệu và hiển thị hướng dẫn chi tiết; mỗi hoạt cảnh có khung đầu khác nhau, 126 clip đầy đủ không trùng nhau.
- **An toàn và nêm nếm**: rửa thịt sống không còn gắn hoạt cảnh rửa mà hiện thông điệp an toàn; nhận diện gia vị dùng so khớp ranh giới từ (`'cà rốt'` không còn khớp `'ớt'`); bước thưởng thức/thử món/rửa bát ánh xạ đúng thao tác; đã xoá `variants.ts` cũ.
- **Tri thức RAG (backend)**: migration `052_knowledge_base.sql` (schema `knowledge`), corpus 10 tài liệu tiếng Việt + 40 đoạn, embedder cục bộ 768 chiều hoặc Gemini tuỳ chọn, Qdrant tuỳ chọn, endpoint `AI03` tìm kiếm có xác thực và chèn hướng dẫn vào prompt gợi ý AI (tối đa 3 đoạn ≤600 ký tự). Kèm bộ dữ liệu fine-tune JSONL 42 ví dụ; chưa huấn luyện.
- **Sửa lỗi staging phát hiện khi triển khai**: `deploy_jobs.sh` restart `dicho-api`/`dicho-worker` sau khi cài binary mới để tiến trình cũ không giữ binary cũ khi job spec không đổi; `servings=2/4` đã trả `202 → ready` sau bản sửa làm tròn lượng nguyên liệu (`813d169`).
- **Kiểm chứng**: FE `npx tsc --noEmit` sạch, Jest 87 suites / 727 tests đạt; BE `go build ./...`, `go vet ./...` sạch và `go test ./...` đạt; trên staging HTTPS: migration 052 áp dụng, 10 tài liệu / 40 đoạn / 40 embedding `local-hash-v1` được đồng bộ, `AI03` trả kết quả đúng và chặn 400/401/404 ở đầu vào sai, gợi ý AI `servings=2` và `4` chạy xong với lý do tiếng Việt. **Chưa chạy trên thiết bị**: giao diện thư viện 126 thao tác mới, cảnh an toàn thịt sống và màn hình chưa có tìm kiếm tri thức (hiện chỉ có API). Qdrant và embedder Gemini chưa bật trên staging. Chi tiết ở `LOGGING.md` và `TESTER.md`.

### Quay lại khi mở trực tiếp

- Khi mở công thức hoặc màn dùng SubHeader từ link, kiểm tra lịch sử trước khi quay lại. Dùng tab Công thức hoặc Trang chủ làm điểm về khi không có lịch sử.
- TypeScript và 729 test frontend đạt. Đã kiểm thao tác Quay lại từ Gợi ý bằng AI trên iPhone tại Metro 8086.

### Kiểm chứng trên thiết bị ảo và tinh chỉnh nhận diện

- Nhận diện câu tiếng Việt: từ khoá thao tác được chuẩn hoá bớt dấu khi lập chỉ mục, thêm `cat`/`thai` cho “Thái nhỏ” để câu “Cắt rau cải.” không rơi về “Chuẩn bị”; tên nguyên liệu viết thường giữa câu; tiêu đề bước dạng `Nhãn · Nguyên liệu`.
- Kiểm trên iPhone 18 Pro và iPad mini (iOS 27.3, staging HTTPS, Metro 8086): thư viện 126 thao tác tìm đúng bằng từ khoá không dấu (`tat bep`, `nau chao`, `chien khong dau`, `cat hat luu`), cuộn tới cuối, phát/dừng hoạt cảnh, đổi khung, đổi nguyên liệu chỉ đổi đồ vật; cảnh báo an toàn khi rửa thịt gà sống và “Ướp · Cà rốt” không nhận nhầm ớt; công thức “Thịt kho” từ gợi ý AI mở được 3 bước gợi ý theo món; bố cục iPhone/iPad không cắt nút.
- Đã xoá công thức kiểm thử tạm; còn kiểm Reduce Motion trực tiếp (simulator không có tuỳ chọn qua `simctl`) và Android cho thư viện 126 thao tác (ghi ở `TESTER.md`).

### 19/12/2026 · Yêu cầu món bằng AI

- Thêm ô “Bạn muốn ăn món gì?” ngay trên nút Gợi ý bằng AI, giới hạn 300 ký tự. Nội dung tùy chọn được chuyển đến job và dùng để xếp hạng công thức.
- TypeScript, 730 test Jest và tích hợp worker Gemini/OpenAI đạt. API staging tiếp nhận prompt và trả kết quả có rau muống đứng đầu trong ca kiểm thử.

### Gợi ý AI trên màn hình nhỏ

- Giữ nội dung đang nhập khi người dùng đổi bữa hoặc khẩu phần. Hiển thị bộ đếm và yêu cầu đã gửi cạnh kết quả.
- Màn gợi ý tránh bàn phím trên iOS. TypeScript và 730 test đạt.

### Hướng dẫn nấu chỉ còn từng bước

- Bỏ tab thư viện, bộ tìm thao tác và các mẫu nguyên liệu dùng để duyệt clip. Danh mục thao tác vẫn dùng để nhận diện từng câu công thức.
- Clip phù hợp tự phát một lần, có thể tạm dừng, xem lại hoặc chuyển từng khung.

### 19/12/2026 · Công thức và ảnh mẫu

- Staging có 12 công thức công bố mới, ảnh cho 6 nguyên liệu và 3 món mẫu. Tên Canh rau cải và Rau muống xào đã bỏ hậu tố thử nghiệm.
- Gợi ý có prompt lấy thêm món gần phù hợp và gửi thành phần, thời gian nấu. Gemini xếp Cháo cà rốt và Canh cà chua đậu phụ lên đầu với hai yêu cầu tương ứng.

### 19/12/2026 · Ảnh pixel-art 100 nguyên liệu thay chữ cái đầu

- Thêm thư viện `food-icons` với đúng 100 nguyên liệu (8 nhóm) vẽ trên lưới 64×64, tự viền nâu, xuất SVG nhiều lớp màu; tra tên có dấu/không dấu/tên ghép (Dứa khác Dừa), ảnh dự phòng giỏ rau quả.
- `FoodRow` (Tủ lạnh, sắp hết hạn, tìm kiếm) và thẻ kết quả UC11 dùng `FoodIcon`; giữ chip trạng thái chữ và nhãn trợ năng; ưu tiên ảnh thật nếu `FoodRow` có `imageObjectId` (WIP ảnh thật của phiên khác).
- `tsc` sạch, Jest 88 suites / 739 tests đạt; xem trước bộ 100 ảnh bằng script `scripts/food-icon-sheet.ts`; kiểm trên iPhone 18 Pro và iPad mini (iOS 27.3, staging HTTPS) thấy ảnh nét, rõ chi tiết.
- Chưa kiểm trên Android thật; chưa kiểm màn thẻ kết quả UC11 trên thiết bị (chỉ Jest).

### 19/12/2026 · Luồng khám phá và nấu trên nhiều cỡ màn hình

- Áp dụng Stringers Mobile UI Design cho Trang chủ, Gợi ý món và Hướng dẫn nấu. Giao diện tự chuyển sang bố cục rộng từ 700 điểm và về một cột khi người dùng tăng cỡ chữ.
- Ảnh món lớn hơn trên iPad. Màn rộng đặt ô yêu cầu cạnh danh sách món, và đặt clip cạnh nội dung hướng dẫn. Giữ vùng chạm 48 điểm cho thao tác chính trong các màn đã chỉnh.

### 19/12/2026 · Lưới 128×128, 205 ảnh nguyên liệu và 62 công thức mẫu

- `ArtCanvas` raster hoá ở 128×128 với viền nâu 2px, giữ toạ độ vẽ 0..32 nên toàn bộ ảnh cũ sắc nét hơn mà không phải vẽ lại.
- Thư viện ảnh pixel-art tăng từ 100 lên 205 nguyên liệu (thêm 29 rau/củ/nấm, 20 trái cây, 31 thịt/hải sản/đậu hạt, 25 lương thực/sữa/gia vị). Tra cứu vẫn ưu tiên tên có dấu rồi mới bỏ dấu; ảnh lạ dùng giỏ rau quả dự phòng, không hiện chữ cái.
- `scripts/seed-cooking-content.mjs` tự tạo đơn vị/thực phẩm còn thiếu rồi tạo công thức mẫu; staging hiện có 62 công thức mẫu công bố (thêm 50 món), 71 thực phẩm dùng chung, 3 ảnh món và 6 ảnh nguyên liệu JPEG như trước.
- `tsc --noEmit` sạch; Jest 88 suites / 739 tests đạt. Chưa kiểm 205 ảnh và 50 công thức mới trên thiết bị ảo/Android; chưa tạo thêm ảnh JPEG vì ImageGen báo OpenCode API hết số dư.

### 19/12/2026 · Thêm 66 công thức và 80 thực phẩm vào cơ sở dữ liệu staging

- Staging hiện có 128 công thức mẫu công bố (bữa sáng 34, bữa trưa 39, bữa tối 55; 3 món có ảnh JPEG) và 151 thực phẩm dùng chung (150 đang hoạt động), thêm đơn vị `gói`.
- Seed script tự tạo thực phẩm/đơn vị còn thiếu, thử lại khi gặp giới hạn tần suất 429/5xx và đọc đủ các trang danh mục bằng `meta.nextCursor`.
- Chưa kiểm 66 công thức mới trên thiết bị. `tsc`/Jest đầy đủ đang bị ảnh hưởng bởi thay đổi song song ở `change-password` (không thuộc phạm vi này và chưa commit); commit trước `7d33cd5` đạt 88 suites / 739 tests.

### 19/12/2026 · UI dùng chung trên toàn app

- Đồng bộ thanh tab, header, CTA, hộp thoại, ô nhập và bộ chọn. Nút chính dùng nền xanh đậm, nút phụ dễ phân biệt, và điều khiển chính có vùng chạm tối thiểu 48 điểm.
- Trang chủ, Mua sắm, Tủ lạnh, Công thức, Kế hoạch và Quản trị dùng khung đọc theo kích thước. Danh sách công thức và mua sắm chuyển hai cột khi đủ rộng, form và sheet có chiều rộng tối đa.

### 20/12/2026 · Ảnh thật cho toàn bộ món/nguyên liệu và hoạt cảnh nấu 128×128

- Kho ảnh thật tăng lên **278/278** mục (128/128 công thức, 150/150 thực phẩm): 9 ảnh ImageGen cũ giữ nguyên, 87 ảnh Wikipedia, 181 ảnh tải từ tìm kiếm ảnh web (Bing Images), 1 ảnh Wikimedia Commons (Bánh tráng). Mỗi mục một ảnh JPEG 418×418, không trùng tệp; `photos.json` ghi nguồn/truy vấn cho từng ảnh.
- Thêm `scripts/fetch-web-photos.ts` + `scripts/demo-food-images/web-queries.json`: tìm ảnh web theo tên món, ưu tiên tiêu đề khớp, tự thử biến thể `cách làm …`/`… món ngon`, tải và chuyển JPEG 418×418, ghi manifest ngay từng ảnh. Đã rà toàn bộ contact sheet 12 trang và thay các ảnh sai/chưa đẹp (gia vị, rau thơm, cá ngừ sốt cà, bánh tráng, trứng hấp, tôm rim, trà táo quế…).
- `scripts/seed-cooking-content.mjs` đọc trực tiếp `photos.json` (không còn danh sách 9 ảnh); `DEMO_REFRESH_PHOTOS=1` để thay ảnh đã gắn. README kho ảnh đã cập nhật.
- Hoạt cảnh nấu chính và cảnh cắt rau củ chuyển sang 128×128 có chi tiết gốc 1px; kiểm tự động mọi frame không tràn khung (0 lỗi). `tsc --noEmit` sạch; Jest 88 suites / 739 tests đạt.
- Trên máy: đã dừng stack Docker Desktop cũ `dicho-dev-*`; VM staging vẫn chạy rootless Docker cho PostgreSQL/Redis/SeaweedFS/Mailpit (dịch vụ dữ liệu, cố ý) còn app chạy bằng Nomad `raw_exec`.
- Staging đã nạp lại ảnh: 128/128 công thức mẫu có `image_object_id`, 150/150 thực phẩm dùng chung có ảnh ready (media `food` 151 gồm thêm 1 thực phẩm riêng `Rau cải`); `/readyz` 200. Chưa kiểm giao diện ảnh mới trên simulator/thiết bị.

## 20/12/2026 · Trợ lý bữa ăn AI có ngân sách

- **Chi phí tham khảo do backend tính**: bảng giá nội bộ 150 thực phẩm (VND/kg, VND/l hoặc VND/cái) trong `planning/cost.go`; `Recipe.estimatedCost` và `SuggestedRecipe.recipe.estimatedCost` trả `total`, `perServing`, `pricedLines`, `totalLines`, `source=reference-vn-market`. Không có API giá bán lẻ chính thức/ổn định cho từng sản phẩm Việt Nam nên UI luôn ghi rõ “giá tham khảo theo bảng giá nội bộ, không phải giá thực tế”.
- **AI trả thêm dữ kiện**: mỗi kết quả có `missing`/`expiringUsed`; job có `servings`; prompt nhận chi phí từng ứng viên và luôn xếp hạng từ tập ứng viên rộng nhất (tối đa 10) để áp dụng ngân sách/sở thích. Job cũ thiếu hai mảng được backend bổ sung từ truy vấn gợi ý hiện tại.
- **Ngân sách có cấu trúc**: input AI nhận `budgetPerServing` (0–1.000.000 ₫/phần, tùy chọn), lưu vào job và trả lại khi đọc job; prompt ưu tiên món vừa ngân sách và nói rõ khi vượt. Job cũ không có trường này vẫn đọc bình thường.
- **Giao diện**: chip ngân sách mỗi phần (Không giới hạn / 30k / 50k / 80k / 100k) gửi `budgetPerServing`; thẻ AI có ảnh, thời gian nấu, chip thiếu/sắp hết hạn, chip “Trong ngân sách”/“Vượt ngân sách khoảng …” (nêu rõ số nguyên liệu có giá khi ước tính chưa đủ), chi phí mỗi phần và nút “Thêm phần thiếu vào danh sách”, “Thêm vào lịch”, “Xem cách nấu”; danh sách gợi ý thường và chi tiết công thức cũng hiện chi phí tham khảo kèm ghi chú khi chỉ tính được một phần nguyên liệu.
- **Kiểm chứng**: backend `gofmt`/`go vet` sạch, unit và integration (`mealai`, `app`, `apicontract`) đạt; frontend `tsc --noEmit` sạch, Jest 89 suites / 749 tests đạt. Staging đã deploy bản mới: `/readyz` 200; gợi ý trả chi phí, AI job với `budgetPerServing=50000` trả `budgetPerServing=50000` và 3 món kèm `missing`/`expiringUsed`/chi phí. **Chưa kiểm giao diện mới trên thiết bị/simulator** và chưa có nguồn giá trực tiếp.
## 20/12/2026 · Bản hợp nhất cuối: AI tủ lạnh, ngân sách, kiểm thử và báo cáo Word

- **Nhánh hợp nhất**: merge `origin/release/app-store-readiness` (a6ee502, gồm chi phí tham khảo và ngân sách AI) vào `feat/ai-pantry-context-diversity` tại `f9670de`; xử lý xung đột ở `backend/api/build.py`, `mealai/{provider,service,worker}.go`, `planning/suggestions.go`, `AIRecommendations.tsx`, `recipe-suggestions.tsx` và test. Giữ cả hai nhóm tính năng: ngân sách/chi phí tham khảo và AI dùng tồn kho thực + bản nháp công thức.
- **AI theo tồn kho**: backend gửi ảnh chụp tồn kho đã gộp (tên, lượng cơ sở, ngày tới hạn gần nhất) cho Gemini; xếp hạng ứng viên theo từ khóa yêu cầu, độ khác biệt nguyên liệu và lịch sử 3 kết quả gần đây; bản nháp công thức do AI đề xuất chỉ được lưu khi người dùng xác nhận. Bỏ giới hạn 10 yêu cầu/ngày ở `30ed6e1`; giữ `servings`/`budgetPerServing` trong job và bổ sung dữ kiện cho job cũ.
- **Giao diện**: thẻ AI hiển thị chi phí tham khảo, chip ngân sách, nguyên liệu thiếu/sắp hết hạn, nút thêm phần thiếu/lịch; nút “Bắt đầu nấu” trong chi tiết công thức dùng công thức cho hôm nay. Nhãn trợ năng của hai nút thêm được phân biệt theo tên món.
- **Kiểm thử cuối**: `npx tsc --noEmit` sạch; `npx jest --runInBand --forceExit` đạt **89 suites / 753 tests**; backend `gofmt -l .` sạch, `go test ./... -count=1` đạt toàn bộ; OpenAPI 79 paths / 107 operations / 223 schemas, có `CostEstimate`, `budgetPerServing`, `draft`, `context`.
- **Staging**: đồng bộ lại toàn bộ cây backend và rebuild `dicho-backend:local` lúc 23:46, chạy `deploy.sh --no-trust-simulators`; `dicho-api`/`dicho-worker` khởi động lại trên binary mới (sha256 khớp image, deployment thành công), `/readyz` trả 200; OpenAPI staging 79 paths/107 operations/223 schemas, có đủ trường chi phí/ngân sách và AI theo tồn kho; các container dữ liệu (PostgreSQL, Redis, SeaweedFS, Mailpit) healthy; cấu hình SMTP trong Consul KV được giữ nguyên.
- **GitLab**: đã push nhánh `feat/ai-pantry-context-diversity` và `feat/ai-pantry-staging-demo` tới `24f2825`; MR !25 (đích `baocao`) đã cập nhật bản cuối, không xung đột. Nhánh `baocao` được bảo vệ nên tài khoản hiện tại không thể push trực tiếp; cần merge MR !25 trên GitLab (MR !24 đã nằm trong cùng lịch sử).
- **Báo cáo Word**: thay bản chuyển từ PDF bằng DOCX dựng trực tiếp từ nguồn LaTeX (`docs/report/bao-cao.docx`, 216 trang khi mở bằng Word, bản báo cáo đã rút gọn sau khi hợp nhất `origin/docs/report-250-pages`): bìa, mục lục/danh mục hình–bảng cập nhật bằng field Word, bảng native có header lặp, hình và code block không tràn lề, tài liệu tham khảo sang trang riêng. PDF báo cáo 250 trang và slide 24 trang được dựng lại từ nguồn hiện tại.

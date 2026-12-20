# TESTER – Hạng mục chưa kiểm tra

Dành cho tester. Tệp này là **nơi duy nhất** liệt kê những gì đã dựng nhưng **chưa được kiểm trên thiết bị hoặc chưa chạy thật**. Quy tắc cập nhật cho agent nằm ở `RULES.md` (mục 0, điểm 2–3) và ở phần đầu bên dưới. Kiểm xong một kịch bản: xóa dòng, ghi kết quả vào `LOGGING.md`.

Mục lục: K7 (Quản trị; còn K7-24, 28 và K6-03) · K1 (UC01–UC07) · K2 (UC08, UC09, UC11–UC13) · K3 (UC10, UC15–UC17) · K4 (UC18, UC19) · K5 (UC14, UC21, UC22) · KH (Trang chủ, quyền, email, iPad; 13–14/12/2026). Khoảng trống trong số mã là các mã đã kiểm xong và đã xóa khỏi bảng (K4 còn K4-AI; K5 còn K5-05; K3-10, K3-25, K4-02 đã đóng "chỉ kiểm bằng Jest" ngày 15/12/2026; đợt 12/12/2026 xem `LOGGING.md` "Nhật kí kiểm tra K4–K5").

---

Quyết định 01/12/2026: ưu tiên dựng toàn bộ frontend trước, kiểm tra theo kịch bản sau (chi tiết ở mục "Quyết định ưu tiên" bên dưới). Mục này là **nơi duy nhất** liệt kê những gì đã dựng nhưng **chưa được kiểm trên thiết bị hoặc chưa chạy thật**, để tester đọc và thực hiện.

**Quy tắc cho mọi model (bắt buộc, áp dụng từ các phiên sau):**
1. Khi dựng hoặc sửa tính năng mà có phần chưa kiểm trên máy (ngoại lệ, mất mạng, thiết bị thứ hai, cử chỉ, nền tảng iOS, dịch vụ ngoài như FCM), **thêm ngay vào bảng bên dưới** trong cùng phiên, theo nhóm UC/pha: mã kịch bản, cách thực hiện hoặc điều kiện dữ liệu, kết quả mong đợi (chữ MSG nguyên văn Phụ lục C nếu có).
2. **Không** ghi "đã kiểm" cho kịch bản chưa chạy thật. Test đơn vị (Jest) không thay được kiểm trên máy; test mock đã nhiều lần che lỗi tích hợp và cử chỉ.
3. Không rải danh sách chưa kiểm ở các mục khác của tệp này; mục khác chỉ trỏ về đây. Báo cáo cho người thực hiện cuối mỗi pha phải nêu phần nào đã thêm vào mục này.
4. Khi một kịch bản được kiểm xong: xóa dòng khỏi bảng và ghi kết quả (ngày, thiết bị, đạt hoặc lỗi) vào nhật ký kiểm tra của pha tương ứng; nếu lỗi, ghi lỗi vào nhật ký (không bỏ lẫn trong bảng này) và sửa theo quy trình bình thường.
5. Lỗi thấy được trên máy nhưng chưa sửa thì ghi vào nhật ký của pha đó dưới tiêu đề "Còn mở", không giấu trong báo cáo hội thoại.

**Gợi ý khi kiểm trên máy (Android SM-G610F, API 27):** (mất mạng: `adb reverse --remove tcp:58080` KHÔNG đủ vì kết nối cũ của app còn sống; cần `adb kill-server && adb start-server` rồi chỉ reverse lại 8083 và 59000; bật lại bằng `scripts/interactive/adb.sh setup`.) khởi động theo mục "Khởi động phiên mới"; thao tác bằng `adb shell input tap/text/keyevent/swipe` (`input text` chỉ nhận ASCII, dùng `%s` cho khoảng trắng); nhấn giữ bằng `adb shell input swipe X Y X Y 900`; Enter = `keyevent 66`; mở thẳng một màn bằng deep link `dichothongminh://<route>?<tham số>`. Giả lập mất mạng: gỡ `adb reverse tcp:58080` **chỉ có tác dụng với kết nối mới** (kết nối đang mở của app vẫn chạy), nên gỡ rồi khởi động lại app; không tắt tiến trình backend của người khác. Đừng chạm vào vùng nút nổi của dev menu (góc phải, khoảng giữa màn). Dữ liệu mẫu: `npm run seed` (mật khẩu `MatKhau123`); khôi phục dữ liệu sau khi thử.

### Nhóm K1 · Tài khoản và nhóm (UC01–UC07)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K1-14 | Toàn bộ K1 trên iOS | Đã build, cài và mở được app trên iPhone 11 (09/12/2026; cách chạy ở `frontend/dev/README.md`); **chưa chạy từng luồng K1 trên iPhone** (kể cả đăng nhập qua API LAN, camera/QR, chọn ảnh, chia sẻ). Chạy từng luồng K1 và các nhóm K khác trên iPhone thật | Các luồng K1 chạy như Android; khi hiện quyền Mạng cục bộ/Camera/Ảnh thì chữ khớp `app.json` |

### Nhóm K2 · Mua sắm (UC08)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K2-30 | UC11 · B: bộ chọn ngày (quyết định 15/12/2026: **dùng bộ chọn ngày**; hi-fi chỉ minh họa) | **Chưa dựng.** Cần thêm bộ chọn ngày (module native, phải build lại dev client Android và iOS) cho ô Hạn dùng ở UC11 · B2/B3; sau đó chạm biểu tượng lịch cạnh ô ngày; xem trên iPhone | Chọn ngày điền ô dd/MM/yyyy đúng, vẫn gõ tay được; chặn ngày không hợp lệ như khi gõ; trên iOS `KeyboardAwareScrollView` cuộn đúng như Android |
| K2-39 | `KeyboardAwareScrollView` trên iPhone (Android đã đạt cả `pantry-add`, `lot-edit`, `recipe-form`, `shopping-item-add`) | iPhone: mở `pantry-add`, `lot-edit`, `recipe-form`, `shopping-item-add`, chạm ô Ghi chú ở cuối rồi gõ | Ô đang gõ cuộn lên trên bàn phím, thấy được chữ vừa gõ; đóng bàn phím thì bỏ phần chừa chỗ |

### Nhóm K3 · Công thức, lịch bữa ăn, bù thiếu (UC15–UC17, UC10)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|

### Nhóm K4 · Gợi ý món và xác nhận nấu (UC18, UC19)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K4-AI | UC18 · Gợi ý bằng AI (còn nhánh thành công) | Cần khóa và hạn mức của nhà cung cấp AI đang cấu hình. Docker local chọn Gemini và còn thiếu khóa thử thật. Mở Gợi ý món ăn, Gợi ý bằng AI → Đồng ý và gửi; lần khác rời màn trước khi xong rồi mở thông báo hoàn tất ở Hộp thư. | Hiện trạng thái chờ rồi tên món và lý do, chạm mở công thức; thoát giữa chừng vẫn đọc lại đúng kết quả từ Hộp thư. (Đã đạt 16/12: Hủy giữ màn; thiếu key báo “Gợi ý AI hiện chưa khả dụng.” và danh sách theo tồn kho vẫn dùng được.) |
| K5-05 | UC22 xuất báo cáo: các nhánh còn lại | (Đã kiểm: PDF/CSV mở bảng chia sẻ, báo cáo rỗng MSG26, mất mạng MSG33 + Thử lại; **rời màn khi đang tạo đạt 16/12/2026**.) Còn: thất bại xuất E01 (`failed`, không tái hiện được bằng backend thật), iOS | E01: màn lỗi + "Thử lại"; rời màn: tệp vẫn tạo xong và thông báo "Báo cáo đã sẵn sàng" đến hộp thư; iOS: bảng chia sẻ hệ điều hành mở được |


---

## Lỗi và việc còn mở chưa xử lý (trích từ nhật kí)

Nguồn: nhật kí K2.0–K2.1 và K4.4. Khi sửa xong thì xóa dòng và ghi vào `LOGGING.md`.

- (K1-16c, 16/12/2026; người thực hiện chấp nhận thiếu số, chốt 16/12) Nhóm đầy: backend trả 422 "Nhóm đã đủ thành viên" cho `GET /spaces/{id}/invites/current` nên trưởng nhóm không biết `maxMembers`: Gia đình hiện "3 thành viên" (không "3/3"), MSG09 không có "(n người)", và không xem/thu hồi được mã hiện có. Đã sửa app: màn Mời thành viên hiện "Nhóm đã đạt số thành viên tối đa." thay vì câu mất kết nối (Jest thêm 1). Cần quyết định: chấp nhận (thiếu số) hay nhờ backend trả `maxMembers`.
- (K1-04, 16/12/2026) Token đặt lại sai hiện "Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hiệu lực." (chữ giao diện, không có MSG riêng trong Phụ lục C; MSG04 chỉ dành cho OTP).
- (K7-28, 16/12/2026) Màn "Tạo từ danh sách cũ" là màn đầy đủ (không phải BottomSheet); bàn phím mở thì che dòng mặt hàng và nút Tạo (phải ẩn bàn phím).
- (K7-28, 15/12/2026) Khi bàn phím mở, sheet bị đẩy lên và tiêu đề sheet ("Tạo danh sách mới") bị cắt dưới thanh trạng thái; nút cuối sheet "Thêm" chỉ thấy sau khi cuộn. Chấp nhận được nhưng nên xem lại với hi-fi.
- Header trống (chip không gian chỉ có mũi tên, avatar không chữ) khi mở app lúc mất mạng; tái hiện 16/12/2026 (khởi động lại app khi ngắt API): có banner MSG33 + "Thử lại" và bấm Thử lại thì header hồi phục. Chưa quyết có cần hiện giá trị tạm (tên tài khoản/không gian lần trước) hay không.
- Lỗi trong sheet tạo danh sách chỉ cập nhật khi bấm lại "Tạo" (còn hiện lỗi cũ khi đang sửa).
- Ngày seed tính theo hôm nay (2026), không khớp mốc 08/12/2025 của hi-fi (đúng quy ước "giữ khoảng cách ngày"; chưa có xác nhận mới).
- Dữ liệu thử còn lại trên DB dev: danh sách "Đi chợ cuối tuần" (04/12) có thêm "dau phu" và Thịt ba chỉ đã cất vào tủ (S14); "Chợ đầu tuần" đã khôi phục tên; danh sách thử "Mua lai t3" đã xóa.
- (K5) Chưa làm mới chuông Trang chủ sau khi xuất báo cáo xong; chưa chặn quản trị viên vào Thống kê (BR23); thông báo phân công và báo cáo không có `spaceId`/`exportId` nên chỉ mở tab Mua sắm và màn Thống kê.
- (K4, mức thấp, 12/12/2026) Đổi `mealId` bằng liên kết sâu ngay trên màn Xác nhận đang mở làm đơn vị hiển thị rơi về đơn vị cơ sở (`useRecipe` giữ dữ liệu cũ); chi tiết công thức giữ banner MSG33 sau khi có mạng lại tới lần tải kế tiếp. Chi tiết ở `LOGGING.md`.
- (K3/K4/K5) Dữ liệu thử còn sót trên DB dev: xem `LOGGING.md` mục K3.2, K4.0, K4.4, K5.0 và "Nhật kí kiểm tra K4–K5".


### Nhóm K7 · Quản trị (UC23–UC25)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|

### Nhóm KH · Trang chủ, quyền Hộp thư, email, iPad (13–14/12/2026)

Phạm vi: các commit `e95a394`…`1fdf33f` (nhật ký quản trị D10, mở lại gợi ý AI từ Hộp thư, email HTML, `supportsTablet`, Trang chủ theo tác vụ, chặn Hộp thư cho quản trị viên, `remainingItemCount`, làm mới khi focus tab). Đã kiểm trên Pixel 7 (đổi nhóm/Cá nhân, số món, ba lối tắt); các dòng dưới là phần chưa kiểm. Cần Metro khởi động lại vì có route mới (`ai-recommendation`, `admin/audit-logs`, `+not-found`).

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| KH-06 | Gợi ý AI · mở từ Hộp thư (còn nhánh thành công) | Cần job `ready` (xem K4-AI). Chạy AI, thoát màn trước khi xong, chờ thông báo "Gợi ý món ăn đã sẵn sàng", mở Hộp thư và chạm; thử sau khi hết hạn. | Mở đúng job và đổi sang đúng nhóm; chạm công thức mở chi tiết; hết hạn: "Gợi ý AI đã hết hạn hoặc bạn không còn quyền xem." (Đã đạt 16/12 bằng liên kết sâu với `ngoai@example.com`: job nhóm khác → câu trên; thiếu spaceId/jobId → "Không tìm thấy gợi ý AI.") |
| KH-11 | Email HTML tài khoản · còn lại | Gmail/Outlook (Microsoft 365)/iOS Mail: tên miền gửi `hicas.vn` chưa đạt SPF/DKIM nên Gmail và `sis.hust.edu.vn` không nhận (Mailjet ghi Delivered); Yahoo nhận nhưng vào Spam. Cần tên miền gửi đã xác thực SPF/DKIM (hoặc dùng địa chỉ gửi đã xác thực của dịch vụ) rồi thử lại Gmail và iOS Mail | Thư vào Hộp thư chính, bố cục như bản Yahoo (đã đạt 16/12) |
| KH-12 | iPad và iPhone · bố cục (`supportsTablet: true`) | Cần build lại iOS (thay đổi `app.json`); chạy trên iPad (hoặc simulator) và iPhone: Trang chủ, Hộp thư, form, BottomSheet, bàn phím, xoay màn hình, Split View | Không vỡ bố cục/cắt nút; nội dung không giãn quá rộng (màn lỗi giới hạn 400); sheet và bàn phím như iPhone; ứng dụng chạy lại sau nền (vòng đời) bình thường |

- Trang chủ và màn lỗi liên kết mới còn cần kiểm bố cục, bàn phím và điều hướng trên iPhone và iPad (KH-12).

- Trang chủ và màn lỗi liên kết mới còn cần kiểm bố cục, bàn phím và điều hướng trên iPhone và iPad.

## 15/12/2026 · Kiểm tra tương tác còn lại

- **UC08 – tải thêm trên thiết bị:** còn kiểm Lịch sử trên 50 mục và lỗi trang sau. Khi lỗi, giữ trang đã tải và hiện “Không thể tải thêm danh sách.” cùng nút “Thử tải thêm”.
- **UC24/UC25 – nhật ký trên thiết bị:** mở nhật ký bằng tài khoản quản trị, đối chiếu tên người thao tác và nội dung cập nhật với bản ghi API. Kiểm tra bố cục trên iPhone và iPad khi simulator sẵn sàng.

### 17/12/2026 · Staging HTTPS với iOS/iPadOS Simulator

- **KH-12 (một phần, simulator):** iPhone 18 Pro và iPad mini A20 Pro (iOS 27.3) chạy dev build trỏ `https://api.dicho.localhost` (CA nội bộ đã trust qua keychain). iPhone: Trang chủ, tab Mua sắm, luồng Gợi ý món ăn + Gợi ý AI hoạt động qua HTTPS. iPad: bố cục Quản trị và Nhật ký quản trị dùng hết chiều ngang, không cắt nút. Chưa kiểm xoay màn hình, Split View và vòng đời đưa app ra nền.
- **K4-AI / KH-06 (nhánh thành công):** lần đầu kiểm được kết quả Gemini thật trên staging — `Gợi ý AI: Trứng xào cà chua`, `Gợi ý AI: Canh chua cá lóc`, 3 khẩu phần, mở lại công thức được. Còn kiểm lại từ Hộp thư sau khi job chạy nền xong.
- **UC08 / UC23–25:** Nhật ký quản trị trên iPad hiển thị bản ghi cập nhật tài khoản `quan@example.com`. Chưa kiểm tải thêm lịch sử >50 mục trên simulator.
- Ghi chú: `servings=2/4` ở API AI trả 400 (ràng buộc lượng nguyên liệu); `servings=3` đạt.

## Hướng dẫn nấu bằng hình

- Mở **Xem cách nấu** từ kết quả Gemini đã sẵn sàng trên iPhone và iPad. Xác nhận hiện bước gốc, hoạt cảnh không cắt khung khi cuộn, có thể đổi bước và đổi nguyên liệu. Với Reduce Motion, kiểm tra nút Khung tiếp vẫn dùng được.

### 18/12/2026 · Thư viện nấu ăn pixel 126 thao tác và tri thức RAG

Phạm vi: commit `e402016` (126 hoạt cảnh pixel, `CookingCoach`, kiểm thử), `938fb4f` (ổn định header/bottom sheet/luồng sao chép mua sắm). Đã kiểm bằng `tsc` và Jest (87 suites / 727 tests), chưa kiểm mắt thường/thiết bị các mục dưới đây.

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| PC-01 | Thư viện 126 hoạt cảnh trên Android | Mở Hướng dẫn nấu từ công thức/gợi ý AI, mở danh sách thao tác, tìm “cắt hạt lựu”, “tắt bếp”, “nấu cháo”, “chiên không dầu”; cuộn hết danh sách; đổi khung và nguyên liệu. (iPhone 18 Pro và iPad mini đã kiểm 18/12/2026, xem `LOGGING.md`.) | Tìm đúng thao tác, không tràn/cắt nút trên Android; hoạt cảnh rõ nét, không giật; đổi nguyên liệu chỉ đổi đồ vật, thao tác giữ nguyên. |
| PC-03 | Hướng dẫn với Reduce Motion bật | Bật Reduce Motion trên thiết bị, kiểm nút “Khung tiếp”, “Bước tiếp”, đóng/mở lại modal giữa chừng. (Các phần còn lại đã đạt trên iPhone/iPad 18/12/2026: chuyển khung/bước, giữ vị trí bước, đóng modal, bố cục.) | Vẫn chuyển khung/bước được khi giảm chuyển động, bố cục không nhảy, không tràn màn nhỏ/iPad. |
| KB-01 | Tìm kiếm tri thức (AI03) trên giao diện | Hiện mới có API, app chưa có màn tìm kiếm; khi bổ sung giao diện cần kiểm tra bằng tài khoản thành viên/người khác nhóm. | Thành viên nhận kết quả có tiêu đề/nguồn/nội dung; người ngoài nhóm nhận 404; không hiển thị dữ liệu nhóm khác. (Đã kiểm API HTTPS trên staging 18/12.) |
- **NAV-DEEPLINK:** mở chi tiết công thức khi stack rỗng và bấm “Quay lại”. Mong đợi về tab Công thức. Đã kiểm nhánh fallback bằng Jest, chưa xác nhận trực tiếp trên iPhone cho màn chi tiết. Màn Gợi ý bằng AI đã xác nhận trên iPhone.

## 19/12/2026 · Ảnh pixel-art 100 nguyên liệu

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| FI-01 | Ảnh nguyên liệu trong Tủ lạnh | Mở Tủ lạnh không gian có món chưa có ảnh thật (ví dụ Đậu phụ, Dứa, Sữa tươi, Cá lóc); cuộn hết danh sách, thử lọc/sắp xếp, mở tìm kiếm. (iPhone 18 Pro và iPad mini đã kiểm 19/12/2026, xem `LOGGING.md`.) | Mỗi nguyên liệu hiện ảnh pixel nét, đúng món, không hiện chữ cái đầu; không tràn ô 48×48; chip trạng thái chữ vẫn rõ. |
| FI-02 | Ảnh nguyên liệu khi cất hàng (UC11) | Cất mặt hàng đã mua chưa có ảnh thật, xem màn "Đã cất vào tủ lạnh". | Thẻ kết quả hiện ảnh nguyên liệu thay chữ cái; mục "Đã có trong tủ" giữ chip xám; bố cục không cắt chữ. |
| FI-03 | Ảnh trên Android thật | Lặp FI-01/FI-02 trên máy Android thật. | Ảnh hiển thị đúng như trên iPhone, không giật khi cuộn danh sách dài. |
- **LAYOUT-WEB:** mở bản web, đăng nhập và kiểm Trang chủ, Gợi ý món, Hướng dẫn nấu ở viewport 390px và 1024px. Bản export và API thành công. Còn kiểm đăng nhập và bố cục trực tiếp trong trình duyệt.
- **LAYOUT-LARGE-TYPE:** kiểm iPhone, iPad và Android khi tăng cỡ chữ hoặc xoay màn. Màn ưu tiên một cột khi cỡ chữ tăng cao, nút điều hướng và nội dung vẫn đọc được.

## 19/12/2026 · Lưới 128×128, 205 nguyên liệu và 62 công thức mẫu

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| FI-04 | Độ nét lưới 128×128 trên thiết bị | Mở Tủ lạnh, xem các ảnh nguyên liệu cũ và mới ở iPhone 18 Pro, iPad mini; phóng to ảnh chụp màn hình để kiểm viền và chi tiết. | Nét cong mịn, viền nâu đều 2px, không răng cưa thô như lưới 64 cũ; ảnh nét ở kích thước 44–48. |
| FI-05 | Tra cứu 105 nguyên liệu mới | Thêm/kiểm các tên như Cần tây, Dâu tây, Măng cụt, Chả giò, Bạch tuộc, Hạt điều, Yến mạch, Tương đen, Hoa hồi, Mù tạt trong tủ lạnh và UC11. | Hiện đúng ảnh pixel-art mới, không rơi về giỏ rau quả dự phòng; tên có dấu/không dấu đều khớp. |
| FI-06 | Hiển thị 62 công thức mẫu mới trên staging | Đăng nhập tài khoản demo qua HTTPS, mở danh sách công thức và thử vài món mới (Canh chua cá lóc, Thịt kho trứng, Gà kho gừng, Sinh tố xoài…). | Công thức hiện đủ nguyên liệu/đơn vị, mở được chi tiết và hướng dẫn nấu; món chưa có ảnh JPEG dùng ảnh pixel-art nguyên liệu thay chữ cái. |
| FI-07 | Ảnh JPEG món/nguyên liệu mới | Cần bổ sung khi có lại quota ImageGen; chuyển PNG sang JPEG 418×418 bằng `sips` và thêm vào `scripts/demo-food-images/`. | Ảnh mới được tải lên kho media và gắn vào công thức/thực phẩm tương ứng. (Hiện chỉ có 9 ảnh JPEG cũ; các job tạo ảnh mới thất bại do hết số dư OpenCode API.) |

### 19/12/2026 · Dữ liệu staging sau đợt bổ sung thứ hai

- Staging có 128 công thức mẫu công bố (34 bữa sáng, 39 bữa trưa, 55 bữa tối) và 151 thực phẩm; 8 công thức đầu đợt hai đã dùng được qua API, 66 công thức mới chưa kiểm giao diện/thiết bị.
- Kiểm thêm trên thiết bị các món tiêu biểu: Bánh xèo tôm thịt, Bún riêu cua, Cà ri gà, Sườn nướng sốt BBQ, Salad trái cây, Cà pháo muối chua; xác nhận hiển thị đủ nguyên liệu/đơn vị mới (`gói`, `ml`, `g`, `quả`, `hộp`, `cái`, `bó`, `bìa`) và mở được hướng dẫn nấu.
- Ghi chú: `tsc` và Jest toàn bộ hiện lỗi ở `change-password` do thay đổi song song trong worktree; cần chạy lại sau khi thay đổi đó hoàn tất.
- **UI-COMMON:** năm tab người dùng đã kiểm trên iPad mini và Pixel 7. Còn kiểm trực tiếp các màn quản trị đã căn lại, thao tác kéo thả lịch tuần sau thay đổi kích thước ô và bố cục web trong trình duyệt. TypeScript, 739 test Jest và export web đã đạt.

## 20/12/2026 · Ảnh thật món/nguyên liệu và hoạt cảnh 128×128

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| PH-01 | Ảnh thật mọi món/nguyên liệu | Đăng nhập staging, mở danh sách Công thức mẫu, chi tiết món và Tủ lạnh/Thêm thực phẩm; đối chiếu một số món mới (Đậu phụ sốt cà chua, Cơm rang trứng, Bò xào kinh giới, Hàu nướng mỡ hành, Chè hạt sen nhãn…). | Ảnh thật 418×418 đúng món/nguyên liệu, không còn ô chữ cái hay ảnh minh họa thực vật/bao bì sai món; mỗi mục một ảnh. |
| PH-02 | Hoạt cảnh nấu 128×128 | Mở Hướng dẫn nấu các món có cảnh cắt rau củ (Rau muống xào tỏi, Canh rau cải) và món xào/kho trên iPhone/iPad; phóng to ảnh chụp màn hình. | Hoạt cảnh 128×128 sắc nét, chi tiết 1px, không lệch khung; cảnh cắt vẫn khớp từng bước. |
| PH-03 | Ảnh mới trên thiết bị thật | Kiểm màn Tủ lạnh, Gợi ý món, Công thức và Hướng dẫn nấu trên Android/iOS thật sau khi nạp staging. | Ảnh tải đủ, không vỡ tỉ lệ, không trùng nhầm món; tốc độ tải ổn định. |

## 20/12/2026 · Trợ lý bữa ăn AI có ngân sách

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| AI-B01 | Chip ngân sách và yêu cầu gửi AI | Mở Gợi ý món → chọn 50.000 ₫/phần, nhập yêu cầu, bấm Gợi ý bằng AI → Đồng ý và gửi; xem lại “Theo yêu cầu đã gửi” và “Ngân sách mỗi phần”. (Đã kiểm API staging, chưa kiểm giao diện trên thiết bị.) | Request gửi `budgetPerServing: 50000` và `preferences` chỉ chứa yêu cầu người dùng (≤300 ký tự); job trả lại ngân sách và thẻ hiện đúng trạng thái trong/vượt ngân sách. |
| AI-B02 | Thẻ kết quả AI đầy đủ | Dùng job AI staging có món thiếu nguyên liệu và món đủ nguyên liệu; kiểm ảnh, thời gian nấu, lý do, chip “Thiếu …”, chip sắp hết hạn, chip ngân sách, chi phí mỗi phần và ghi chú giá tham khảo. | Thẻ đọc được trên iPhone/iPad/Android, không tràn chữ; chi phí chỉ hiện khi API trả `estimatedCost`; món đủ nguyên liệu không có nút “Thêm phần thiếu”; thiếu giá thì chip ghi rõ số nguyên liệu đã tính. |
| AI-B05 | Chi phí trên thẻ gợi ý thường | Mở Gợi ý món (không dùng AI) với dữ liệu staging; kiểm dòng “Chi phí tham khảo: …/phần” trên thẻ món, kể cả món chỉ tính được một phần nguyên liệu. | Dòng chi phí không làm vỡ thẻ trên màn nhỏ; món không có `estimatedCost` thì không hiện dòng này. |
| AI-B03 | Thêm phần thiếu và thêm vào lịch từ thẻ AI | Bấm “Thêm phần thiếu vào danh sách” trên món thiếu, kiểm sheet UC10 với đúng khẩu phần của job; đóng rồi bấm “Thêm vào lịch”, kiểm sheet UC18 · 03. | Mở đúng sheet, nguyên liệu/khẩu phần đúng, lưu được vào danh sách/lịch; lỗi mạng hiện MSG33 và không mất thẻ AI. |
| AI-B04 | Deep link AI từ Hộp thư | Mở thông báo “Gợi ý món ăn đã sẵn sàng”, kiểm thẻ AI và hai thao tác thêm phần thiếu/lịch; bấm “Xem cách nấu”. | Không tạo job mới, hiện đúng job cũ; các thao tác hoạt động như trên màn Gợi ý. |
| RD-C01 | Chi phí trong chi tiết công thức | Mở công thức có `estimatedCost`, đổi khẩu phần; kiểm dòng “Ước tính …/phần · … cho N khẩu phần” và ghi chú “giá tham khảo…”, kể cả trường hợp chỉ một phần nguyên liệu có giá. | Số tiền/khẩu phần cập nhật đúng sau khi đổi khẩu phần; công thức không có ước tính thì không hiện khối chi phí. |
## 20/12/2026 · Kiểm tra cuối bản hợp nhất

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| AI-C01 | Mở lại kết quả AI từ Hộp thư | Tạo job AI trên staging, chờ trạng thái sẵn sàng, mở thông báo trong Hộp thư khi ứng dụng đang mở và sau khi khởi động lại. | Mở đúng job cũ, không tạo job mới; thẻ hiển thị đúng khẩu phần/ngân sách đã lưu, chi phí tham khảo và nguyên liệu thiếu/sắp hết hạn. (Chưa kiểm thủ công.) |
| AI-C02 | Gợi ý AI trên thiết bị thật | Đăng nhập staging trên iPhone/Android thật, gửi yêu cầu AI có ngân sách và yêu cầu rau nấu nhanh; mở công thức đầu tiên và bắt đầu nấu. | Job trả về món phù hợp tồn kho, không lặp lại món gần đây; thẻ không tràn chữ; nút “Bắt đầu nấu” mở hướng dẫn với công thức đã chọn. (Chưa kiểm thủ công.) |
| AI-C03 | Bản nháp công thức AI | Yêu cầu một món không có trong danh sách; kiểm tra bản nháp chỉ xuất hiện sau khi xác nhận và lưu được vào công thức. | Không tự động thêm món; bản nháp hợp lệ được lưu rõ ràng và mở lại được. (Chưa kiểm thủ công.) |
| DOC-01 | Mở DOCX trên Microsoft Word | Mở `docs/report/bao-cao.docx`, cập nhật field nếu Word hỏi, kiểm tra mục lục/danh mục hình–bảng, bảng dài, hình, code block và in thử. | Bố cục sạch, không còn khung/text-box lỗi; mục lục có số trang đúng; bảng và hình không tràn lề. (Đã kiểm bằng Word trên máy này; chưa kiểm trên Word phiên bản khác/LibreOffice.) |

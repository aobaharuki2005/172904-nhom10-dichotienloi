# TESTER – Hạng mục chưa kiểm tra

Dành cho tester. Tệp này là **nơi duy nhất** liệt kê những gì đã dựng nhưng **chưa được kiểm trên thiết bị hoặc chưa chạy thật**. Quy tắc cập nhật cho agent nằm ở `RULES.md` (mục 0, điểm 2–3) và ở phần đầu bên dưới. Kiểm xong một kịch bản: xóa dòng, ghi kết quả vào `LOGGING.md`.

Mục lục: K7 (Quản trị; còn K7-01…K7-10, 23…28 và K6) · K1 (UC01–UC07) · K2 (UC08, UC09, UC11–UC13) · K3 (UC10, UC15–UC17) · K4 (UC18, UC19) · K5 (UC14, UC21, UC22). Khoảng trống trong số mã là các mã đã kiểm xong và đã xóa khỏi bảng (K4 còn K4-02; K5 còn K5-05; đợt 12/12/2026 xem `LOGGING.md` "Nhật kí kiểm tra K4–K5").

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
| K1-04 | UC03 · mã hết hạn (đếm 5 phút), token/liên kết sai ở màn đặt lại | Đợi mã hết hạn rồi nhập; mở màn đặt lại với token sai (đã kiểm: mã sai hiện MSG04) | Lỗi đúng chữ Phụ lục C |
| K1-14 | Toàn bộ K1 trên iOS | Đã build, cài và mở được app trên iPhone 11 (09/12/2026; cách chạy ở `frontend/dev/README.md`); **chưa chạy từng luồng K1 trên iPhone** (kể cả đăng nhập qua API LAN, camera/QR, chọn ảnh, chia sẻ). Chạy từng luồng K1 và các nhóm K khác trên iPhone thật | Các luồng K1 chạy như Android; khi hiện quyền Mạng cục bộ/Camera/Ảnh thì chữ khớp `app.json` |
| K1-15 | UC04 · ảnh đại diện quản trị viên và tải ảnh mới cập nhật header | Đăng nhập quản trị viên, Hồ sơ → Đổi ảnh → Lưu; rồi người dùng thường đổi ảnh và quay về Trang chủ (Android đã kiểm ảnh có sẵn và chữ cái thay thế, chưa kiểm đổi ảnh xong cập nhật header) | Avatar ở header/AdminHeader đổi sang ảnh mới ngay sau toast MSG10 |
| K1-16 | Sửa a, c (08/12/2026) | a: UC01 đăng ký email đã dùng → "Đăng nhập bằng email này"; c: quản trị đặt `group.maxMembers` = 3, trưởng nhóm mở Gia đình và tạo mã khi nhóm đầy, người khác nhập mã nhóm đầy | a: ô Email ở Đăng nhập điền sẵn; c: Gia đình "3/3 thành viên", MSG09 "(3 người)" phía trưởng nhóm, phía người nhập mã "Nhóm đã đạt số thành viên tối đa."; trả `group.maxMembers` về 10 |

### Nhóm K2 · Mua sắm (UC08)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K2-30 | UC11 · B: bộ chọn ngày và iPhone | Chạm biểu tượng lịch cạnh ô ngày (hi-fi B2/B3 có bộ chọn ngày hay không; hiện chỉ gõ dd/MM/yyyy); xem trên iPhone | Người thực hiện quyết định có cần bộ chọn ngày; trên iOS `KeyboardAwareScrollView` cuộn đúng như Android |
| K2-39 | `KeyboardAwareScrollView` trên iPhone (Android đã đạt cả `pantry-add`, `lot-edit`, `recipe-form`, `shopping-item-add`) | iPhone: mở `pantry-add`, `lot-edit`, `recipe-form`, `shopping-item-add`, chạm ô Ghi chú ở cuối rồi gõ | Ô đang gõ cuộn lên trên bàn phím, thấy được chữ vừa gõ; đóng bàn phím thì bỏ phần chừa chỗ |

### Nhóm K3 · Công thức, lịch bữa ăn, bù thiếu (UC15–UC17, UC10)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K3-10 | UC16 · E01 đơn vị không quy đổi | Công thức có nguyên liệu mà đơn vị khác nhóm đại lượng với thực phẩm | Chip "Không xác định", không bị coi là đủ (12/12/2026: backend từ chối tạo công thức có nguyên liệu khác nhóm đại lượng với đơn vị chuẩn của thực phẩm, 422 mã 4004, nên chưa dựng được dữ liệu thử; chỉ còn kiểm bằng Jest) |
| K3-17 | UC17 · C2 kéo thả: nhánh còn lại | Nhấn giữ món Đã nấu (tuần chứa hôm nay); thả vào ô quá khứ; mất mạng khi thả (đã đạt 12/12/2026: kéo sang ô khác có bóng/tooltip, thả ngoài lưới, vuốt dọc chỉ cuộn) | Món Đã nấu không kéo được; ô quá khứ báo "Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới."; mất mạng MSG33 và món về chỗ cũ |
| K3-23 | UC10 · mất mạng khi bấm Tạo/Gộp | Vào màn "Nguyên liệu cần mua", ngắt API rồi bấm "Tạo danh sách" (đã đạt MSG33 + "Thử lại" ở bước xem trước) | MSG33, dòng đã sửa giữ nguyên, thử lại được |
| K3-25 | UC10 · E03 khác đơn vị | Không dựng được bằng dữ liệu thật (xem K3-10); chỉ kiểm bằng Jest | Dòng "Chưa xác định được lượng thiếu…" không chọn được |

### Nhóm K4 · Gợi ý món và xác nhận nấu (UC18, UC19)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K4-AI | UC18 · Gợi ý bằng AI | Mở Gợi ý món ăn khi có công thức, chọn Gợi ý bằng AI. Thử Hủy rồi thử Đồng ý và gửi trên staging có key. Lặp lại trên backend chưa có key. | Hủy giữ màn hiện tại. Đồng ý hiển thị trạng thái chờ rồi tên món và lý do, chạm mở công thức. Rời màn trước khi xử lý xong rồi mở thông báo hoàn tất trong Hộp thư để đọc lại đúng kết quả. Thiếu key báo “Gợi ý AI hiện chưa khả dụng.” và gợi ý theo tồn kho vẫn mở được. |
| K4-02 | UC18 · khẩu phần làm lượng không biểu diễn chính xác (M05 trả 400 mã 2002) và K4-09 nửa sau | Chọn khẩu phần 20 ở bộ lọc gợi ý với công thức có lượng lẻ | Hiện chữ "Số khẩu phần này không tính được chính xác…", không treo màn. **12/12/2026: không tái hiện được** (M05 luôn trả 200 với khẩu phần 1–20, kể cả nguyên liệu 0,01 g và 900.000 g), chỉ kiểm bằng Jest |
| K5-05 | UC22 xuất báo cáo: các nhánh còn lại | (Đã kiểm: PDF/CSV mở bảng chia sẻ, báo cáo rỗng nút mờ MSG26, mất mạng hộp thoại MSG33 + Thử lại, 30/11 và 12/12/2026.) Còn: thất bại xuất E01 (`failed`, không tái hiện được bằng backend thật), rời màn khi đang tạo (xuất xong trong ~0,6 s nên khó chen), iOS | E01: màn lỗi + "Thử lại"; rời màn: tệp vẫn tạo xong và thông báo "Báo cáo đã sẵn sàng" đến hộp thư; iOS: bảng chia sẻ hệ điều hành mở được |


---

## Lỗi và việc còn mở chưa xử lý (trích từ nhật kí)

Nguồn: nhật kí K2.0–K2.1 và K4.4. Khi sửa xong thì xóa dòng và ghi vào `LOGGING.md`.

- (K2-11) Backend đã ghi tác vụ thông báo mua thay và kiểm chống trùng. Kiểm tiếp hai tài khoản trên app: xác nhận Mua thay rồi mở Hộp thư ở tài khoản được giao, thấy một thông báo “Mặt hàng đã được mua thay”.
- Header trống (tên không gian, chữ cái avatar) khi mở app lúc mất mạng.
- Lỗi trong sheet tạo danh sách chỉ cập nhật khi bấm lại "Tạo" (còn hiện lỗi cũ khi đang sửa).
- Ngày seed tính theo hôm nay (2026), không khớp mốc 08/12/2025 của hi-fi (đúng quy ước "giữ khoảng cách ngày"; chưa có xác nhận mới).
- Dữ liệu thử còn lại trên DB dev: danh sách "Đi chợ cuối tuần" (04/12) có thêm "dau phu" và Thịt ba chỉ đã cất vào tủ (S14); "Chợ đầu tuần" đã khôi phục tên; danh sách thử "Mua lai t3" đã xóa.
- (K5) Chưa làm mới chuông Trang chủ sau khi xuất báo cáo xong; chưa chặn quản trị viên vào Thống kê (BR23); thông báo phân công và báo cáo không có `spaceId`/`exportId` nên chỉ mở tab Mua sắm và màn Thống kê.
- (K4, mức thấp, 12/12/2026) Đổi `mealId` bằng liên kết sâu ngay trên màn Xác nhận đang mở làm đơn vị hiển thị rơi về đơn vị cơ sở (`useRecipe` giữ dữ liệu cũ); chi tiết công thức giữ banner MSG33 sau khi có mạng lại tới lần tải kế tiếp. Chi tiết ở `LOGGING.md`.
- (K3/K4/K5) Dữ liệu thử còn sót trên DB dev: xem `LOGGING.md` mục K3.2, K4.0, K4.4, K5.0 và "Nhật kí kiểm tra K4–K5".


### Nhóm K7 · Quản trị (UC23–UC25)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K7-01 | K7.0 · định tuyến theo vai trò (còn lại) | Đăng xuất admin rồi đăng nhập Hiếu; khởi động lại app khi đang đăng nhập admin (admin vào thẳng Trang Quản trị đã đạt 14/12) | Hiếu vào Trang chủ như cũ; khởi động lại khi đang là admin vẫn về Trang Quản trị. Cần Metro khởi động lại vì thêm route `admin` |
| K7-03 | K7.0 · hub: mục Công thức mẫu | Chạm "Công thức mẫu" ở hub và quay lại (15/12/2026: "Thực phẩm dùng chung" chạm từ hub mở đúng và các mục khác đạt 14/12; "Công thức mẫu" mới mở bằng liên kết sâu `admin/templates`, chưa chạm từ hub) | Mỗi mục mở đúng màn và quay lại được |
| K7-04 | K7.0 · mất mạng và JWT cũ | Gỡ `adb reverse tcp:58080` rồi mở Trang Quản trị; đổi `system_role` của tài khoản đang đăng nhập bằng `scripts/make-admin.sh` | Hub vẫn hiện (số liệu trống không báo lỗi); sau khi đổi vai trò cần đăng nhập lại mới đổi giao diện (token cũ bị backend từ chối) |
| K7-05 | UC24 · tab trạng thái (còn lại) | Chạm từng tab Hoạt động, Bị khóa, Chờ xác thực; cuộn ngang thanh tab (danh sách 13 tài khoản, tìm, rỗng, × đã đạt 14/12) | Mỗi tab lọc đúng (Bị khóa chỉ có Quân, Chờ xác thực có tài khoản `pending-…`); thanh tab cuộn ngang, chip không tràn |
| K7-07 | UC24 · khóa: phiên cũ bị thu hồi (còn lại) | Đăng nhập tài khoản thử trên máy rồi khóa từ admin (khóa, lý do trống, thư Mailpit và đăng nhập bị 3005 đã đạt 14/12) | Phiên đang mở của tài khoản bị khóa mất hiệu lực ở lần gọi API kế tiếp |
| K7-09 | UC24 · đổi vai trò: phiên và giao diện (còn lại) | Cấp quyền admin cho tài khoản thử, đăng nhập trên máy bằng tài khoản đó; thu hồi; thử tự thu hồi khi còn admin khác (KHÔNG làm với `admin@example.com` đang dùng). Hộp thoại xác nhận, cấp/thu hồi và admin cuối cùng đã đạt 14/12 | Sau đổi vai trò phiên bị thu hồi (phải đăng nhập lại) và vào đúng giao diện theo vai trò mới. Lỗi "Không thể hạ quyền quản trị viên cuối cùng" hiện sau hộp thoại (xem LOGGING 14/12, phát hiện 1) |
| K7-11 | UC24 · MSG35 và mất mạng | Hai thiết bị cùng khóa/mở khóa một tài khoản (thiết bị B bằng script); ngắt API rồi bấm khóa/mở khóa | Thiết bị chậm: "Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục." và danh sách làm mới; mất mạng: MSG33, sheet giữ nguyên lý do đã nhập |
| K7-D10 | UC25 · Nhật ký quản trị | Đổi một tham số. Mở Cấu hình hệ thống → Nhật ký quản trị. Nếu có hơn 25 mục, chạm Tải thêm. | Mục mới đứng đầu, có người thao tác, thời gian và giá trị cũ → mới. Tải thêm giữ trang trước. Người dùng thường bị chặn truy cập màn quản trị. |
| K7-12 | UC25 · 01 danh sách tham số | Admin → Cấu hình hệ thống | 10 hàng đúng thứ tự và giá trị như DB (3 ngày, 08:00, 10, 48 giờ, 5 phút, 0,6, 0,6; 0,3; 0,1, 10, 28 ngày, 5); dòng phụ "1–7 ngày · UC04, UC14"…; hàng không tràn, cách 1 px xám |
| K7-13 | UC25 · 02/03 đổi một tham số rồi khôi phục (còn lại) | Số thành viên tối đa mỗi nhóm 10 → 12 → bấm Xác nhận; mở lại và đổi về 10 (sheet, "Thay đổi: 10 → 12", bàn phím số không che nút đã đạt 14/12 nhưng chưa xác nhận lưu) | Toast "Đã lưu thay đổi.", danh sách đổi ngay thành 12; sau khi thử phải trả về 10 |
| K7-14 | UC25 · MSG27 và trọng số (còn lại) | Giờ 04:00; θ 0,2; trọng số 0,5/0,5/0,5 rồi 0,5/0,3/0,2 (số thành viên 31 đã đạt 14/12) | Lỗi dưới ô "Giá trị của {tham số} phải nằm trong khoảng {miền}." không gọi API; trọng số tổng 1 lưu được (khôi phục về 0,6/0,3/0,1 sau khi thử) |
| K7-15 | UC25 · mất mạng và hiệu lực | Ngắt API rồi Xác nhận; đổi `invite.ttlHours` rồi tạo mã mời mới ở nhóm | Mất mạng: MSG33, sheet giữ nguyên giá trị; mã mời mới hết hạn theo thời hạn mới (backend dùng cấu hình mới, xem K1-11) |
| K7-20 | UC23 · Thực phẩm dùng chung danh sách và thêm | Admin → Thực phẩm dùng chung; tìm "cà"; tab; thêm "Thử nấm" (loại, đơn vị kg, Ngăn mát, hạn 5 ngày); thêm tên trùng | 17 thực phẩm + 3 thử đã ngừng; thêm được và có hạn gợi ý khi người dùng nhập thực phẩm đó (kiểm UC11 · B); trùng báo MSG02; hộp chọn loại/đơn vị/vị trí không che nút |
| K7-21 | UC23 · sửa, ngừng sử dụng, xóa thực phẩm | Sửa tên/loại thực phẩm thử; Ngừng sử dụng; Dùng lại; Xóa | Lưu kèm phiên bản (hai thiết bị cùng sửa: MSG35); thực phẩm ngừng sử dụng không xuất hiện khi người dùng gợi ý/nhập; xóa chuyển Ngừng sử dụng |
| K7-22 | UC23 · duyệt và gộp thực phẩm riêng (D11) | Cần thực phẩm riêng của nhóm chờ duyệt (người dùng nhập thực phẩm mới ở UC11 · B E05, chưa thấy ở DB dev) rồi admin Duyệt hoặc Gộp | Thực phẩm riêng xuất hiện ở tab Chờ duyệt (chip amber); Duyệt thành thực phẩm dùng chung; Gộp vào thực phẩm có sẵn chuyển các lô sang thực phẩm đích — **chưa kiểm với dữ liệu thật** |
| K7-23 | UC23-C · Công thức mẫu danh sách và thêm (còn lại) | Admin → Công thức mẫu; thêm "Thu canh K7" (đã nhập tên và 20 phút ở vòng 2, dừng ở bước Thêm nguyên liệu vì lỗi tràn `BottomSheet`, xem K7-28) với 2 nguyên liệu, Nháp; đổi sang Công bố. Danh sách hiện còn "Thử mẫu K3" (Công bố) từ K3, không trống | Lưu được; bộ chọn nguyên liệu hiện đủ tiêu đề, ô tìm và cuộn được, chỉ chọn được thực phẩm dùng chung đang dùng (không có thực phẩm Ngừng sử dụng hay Chờ duyệt); công thức Công bố hiện ở tab Công thức mẫu của người dùng (UC15, UC18 mẫu phổ biến khi tủ trống), Nháp và Đã ẩn thì không |
| K7-24 | UC23-C · sửa, xóa công thức mẫu và lỗi | Sửa số lượng "0,555", khẩu phần 21, tên 1 ký tự; xóa công thức mẫu; ngắt API khi lưu | MSG16/khẩu phần/tên theo UC15 không gọi API; xóa được và bản đã sao chép của người dùng vẫn còn; mất mạng MSG33, dữ liệu form giữ nguyên |
| K7-25 | K7.4 · BR23 chặn màn người dùng | Đăng nhập admin rồi mở deep link `dichothongminh://statistics`, `://group`, `://recipe-form`, `://cook`; đăng xuất rồi mở lại các link đó | Quản trị viên không vào được các màn người dùng (ở lại Trang Quản trị hoặc không điều hướng); khi chưa đăng nhập cũng không hiện màn người dùng (trước đây các route không khai báo mở được); người dùng thường mở được bình thường |
| K7-26 | K7.4 · hồi quy sau khi gom danh sách route | Đăng nhập Hiếu: mở năm tab, Thống kê, một danh sách mua, chi tiết công thức, Nhóm, Hộp thư, Cài đặt; đăng xuất và đăng nhập lại; khởi động lại app | Mọi màn mở và quay lại như trước (danh sách route chuyển sang `features/auth/routeAccess.ts`); khởi động lại vẫn về Trang chủ; cần Metro khởi động lại |
| K7-27 | `KeyboardAwareScrollView` ở `admin/template` (L8, vòng 5 K2) | Admin → Công thức mẫu → thêm/sửa; cuộn tới ô Ghi chú và gõ | Ô Ghi chú nằm trên bàn phím, thấy chữ đang gõ (chưa kiểm trên máy; `admin/food` đã sửa và kiểm đạt ở vòng 2) |
| K7-28 | Hồi quy sau khi sửa chung `BottomSheet` (15/12/2026, chưa kiểm trên máy, Jest chưa chạy lại) | Mở lần lượt các sheet: bộ chọn nguyên liệu công thức mẫu và sheet Gộp thực phẩm (danh sách dài, phải cuộn được, tiêu đề và ô tìm hiện), bộ chọn đơn vị (10 mục), sheet cấu hình (bàn phím số, nút Xác nhận), sheet khóa tài khoản, bộ lọc/sắp xếp tủ lạnh, tạo/sửa danh sách mua, thêm món vào lịch (có danh sách cuộn riêng), sheet "Thiếu" của công thức; thử cả khi bàn phím mở | Sheet ngắn giữ nguyên hình dạng như trước; sheet dài không vượt quá 92% màn hình và cuộn được; không có hai thanh cuộn chồng nhau hay cử chỉ kéo bị kẹt ở sheet có danh sách riêng; nút ở cuối sheet vẫn chạm được khi có bàn phím |
| K6-01 | UC20 · 01–02 mở tìm kiếm và gõ từ khóa | Trang chủ → chạm ô "Tìm thực phẩm, món ăn…"; gõ "ca chua" (không dấu), rồi "Cà" | Mở màn tìm kiếm, bàn phím hiện; sau khoảng 0,3 s hiện nhóm "Trong tủ lạnh (n)" (các lô cùng thực phẩm gộp một dòng "2 lô · HSD gần nhất … · còn … ngày" kèm chip), "Công thức (n)", "Danh mục thực phẩm (n)"; nút × xóa ô gõ; "Cà" cũng ra Cá lóc/Cá basa (backend bỏ dấu); cần Metro khởi động lại vì có route mới `search` |
| K6-02 | UC20 · 03–04 bộ lọc | Gõ "ca chua"; chạm biểu tượng lọc; chọn "Rau củ" + "Sắp hết hạn"; Áp dụng; chạm × trên một thẻ; mở lại sheet, "Xóa bộ lọc" | Sheet tiêu đề "Bộ lọc", phụ đề `Áp dụng cho thực phẩm trong kết quả "ca chua"`; loại có 0 kết quả bị mờ không chọn được; sau Áp dụng hiện thẻ "Rau củ ×", "Sắp hết hạn ×"; lọc theo hạn/vị trí thì chỉ còn nhóm "Trong tủ lạnh" và mỗi lô một dòng ("Lô HSD dd/mm · …"); chạm × bỏ đúng bộ lọc đó; Xóa bộ lọc bỏ hết |
| K6-03 | UC20 · rỗng, lỗi, chạm kết quả | Gõ "zzzz"; tắt API rồi gõ từ khóa khác; chạm một lô, một công thức, một mục danh mục | "Không tìm thấy kết quả phù hợp." (kèm "Xóa bộ lọc" khi đang lọc); mất kết nối hiện "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại." + "Thử lại"; lô → chi tiết thực phẩm (UC12 · A2), công thức → chi tiết công thức, mục danh mục → màn Thêm thực phẩm đã điền sẵn tên, đơn vị, vị trí và hạn gợi ý (UC11 · B3); lưu lô xong quay lại tìm kiếm thì kết quả tự cập nhật (lô mới hiện ở "Trong tủ lạnh") |

- Trang chủ và màn lỗi liên kết mới còn cần kiểm bố cục, bàn phím và điều hướng trên iPhone và iPad.

## 15/12/2026 · Kiểm tra tương tác còn lại

- **UC08 – tải thêm trên thiết bị:** dùng không gian thử có trên 50 danh sách ở từng bộ lọc. Bấm “Tải thêm”, kiểm tra các mục mới xuất hiện và các mục cũ vẫn còn. Khi trang sau lỗi, kiểm tra “Không thể tải thêm danh sách.” và nút “Thử tải thêm”.
- **UC24/UC25 – nhật ký trên thiết bị:** mở nhật ký bằng tài khoản quản trị, đối chiếu tên người thao tác và nội dung cập nhật với bản ghi API. Kiểm tra bố cục trên iPhone và iPad khi simulator sẵn sàng.

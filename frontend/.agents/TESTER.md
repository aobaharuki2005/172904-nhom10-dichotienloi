# TESTER – Hạng mục chưa kiểm tra

Dành cho tester. Tệp này là **nơi duy nhất** liệt kê những gì đã dựng nhưng **chưa được kiểm trên thiết bị hoặc chưa chạy thật**. Quy tắc cập nhật cho agent nằm ở `RULES.md` (mục 0, điểm 2–3) và ở phần đầu bên dưới. Kiểm xong một kịch bản: xóa dòng, ghi kết quả vào `LOGGING.md`.

Mục lục: K7 (Quản trị; còn K7-10, 24, 25, 26, 28 và K6-03) · K1 (UC01–UC07) · K2 (UC08, UC09, UC11–UC13) · K3 (UC10, UC15–UC17) · K4 (UC18, UC19) · K5 (UC14, UC21, UC22) · KH (Trang chủ, quyền, email, iPad; 13–14/12/2026). Khoảng trống trong số mã là các mã đã kiểm xong và đã xóa khỏi bảng (K4 còn K4-02; K5 còn K5-05; đợt 12/12/2026 xem `LOGGING.md` "Nhật kí kiểm tra K4–K5").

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
| K7-10 | UC24 · chi tiết tài khoản quản trị viên (kiểm lại theo yêu cầu 15/12/2026; RESULT ghi đã đạt 14/12) | Đăng nhập admin, mở chi tiết chính tài khoản mình, rồi chi tiết một admin khác và một người dùng thường | Tài khoản chính mình chỉ có "Thu hồi quyền quản trị", không có "Khóa tài khoản"; hộp thoại thu hồi tự đóng khi backend từ chối (lỗi đã biết từ 14/12, chưa sửa nên có thể thất bại) |
| K7-24 | UC23-C · lưu công thức mẫu khi mất mạng (còn lại) | Cần cách ngắt API thật sự: `adb reverse --remove` không đủ vì kết nối keep-alive cũ vẫn sống (lưu vẫn thành công); thử tắt backend hoặc dùng Wi-Fi/chế độ máy bay trên iPhone | MSG33 "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.", dữ liệu form giữ nguyên |
| K7-25 | K7.4 · BR23 chặn màn người dùng | Đăng nhập admin rồi mở deep link `dichothongminh://statistics`, `://group`, `://recipe-form`, `://cook`; đăng xuất rồi mở lại các link đó | Quản trị viên không vào được các màn người dùng (ở lại Trang Quản trị hoặc không điều hướng); khi chưa đăng nhập cũng không hiện màn người dùng (trước đây các route không khai báo mở được); người dùng thường mở được bình thường |
| K7-26 | K7.4 · hồi quy sau khi gom danh sách route | Đăng nhập Hiếu: mở năm tab, Thống kê, một danh sách mua, chi tiết công thức, Nhóm, Hộp thư, Cài đặt; đăng xuất và đăng nhập lại; khởi động lại app | Mọi màn mở và quay lại như trước (danh sách route chuyển sang `features/auth/routeAccess.ts`); khởi động lại vẫn về Trang chủ; cần Metro khởi động lại |
| K7-28 | Hồi quy `BottomSheet` (còn lại; đã đạt 15/12: bộ chọn nguyên liệu công thức mẫu, bộ lọc và sắp xếp tủ lạnh) | Mở sheet Gộp thực phẩm, bộ chọn đơn vị (10 mục), sheet cấu hình (bàn phím số), sheet khóa tài khoản, tạo/sửa danh sách mua, thêm món vào lịch, sheet "Thiếu" của công thức; thử cả khi bàn phím mở | Sheet ngắn giữ hình dạng; sheet dài ≤ 92% màn hình và cuộn được; không hai thanh cuộn chồng nhau; nút cuối sheet chạm được khi có bàn phím |
| K6-03 | UC20 · mất kết nối khi tìm (còn lại; rỗng, chạm lô/công thức/danh mục, tự cập nhật sau lưu đã đạt 15/12) | Ngắt API thật sự (gỡ `adb reverse 58080` không đủ vì kết nối keep-alive cũ vẫn sống), rồi gõ từ khóa khác | "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại." + "Thử lại" |

### Nhóm KH · Trang chủ, quyền Hộp thư, email, iPad (13–14/12/2026)

Phạm vi: các commit `e95a394`…`1fdf33f` (nhật ký quản trị D10, mở lại gợi ý AI từ Hộp thư, email HTML, `supportsTablet`, Trang chủ theo tác vụ, chặn Hộp thư cho quản trị viên, `remainingItemCount`, làm mới khi focus tab). Đã kiểm trên Pixel 7 (đổi nhóm/Cá nhân, số món, ba lối tắt); các dòng dưới là phần chưa kiểm. Cần Metro khởi động lại vì có route mới (`ai-recommendation`, `admin/audit-logs`, `+not-found`).

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| KH-01 | Trang chủ · số món còn mua (còn lại; số đếm, mặt hàng bỏ qua, chạm thẻ đã đạt 15/12) | Danh sách duy nhất đang mua mà mọi mặt hàng đã mua/bỏ qua (Home hiện chuyển sang danh sách khác còn hàng nên cần không còn danh sách nào khác); backend cũ không có `remainingItemCount` | Hết hàng: "Chưa có món cần mua"; thiếu trường: "Mở danh sách mua sắm" |
| KH-03 | Trang chủ · rỗng và lỗi một phần (đang tải và mất API toàn phần đã đạt 15/12) | Tài khoản mới không có thực phẩm/công thức; làm một request thành phần lỗi trong khi `GET /spaces` vẫn thành công | Rỗng: "Chưa có món gợi ý. Bạn có thể thêm thực phẩm vào tủ rồi thử lại."; lỗi một phần: banner "Chưa tải được một số nội dung." + "Thử tải lại", phần đã tải vẫn hiện |
| KH-06 | Gợi ý AI · mở từ Hộp thư | Chạy AI ở Gợi ý món ăn (staging có key), thoát màn trước khi xong; chờ thông báo "Gợi ý món ăn đã sẵn sàng" rồi mở Hộp thư và chạm; thử bằng tài khoản không thuộc nhóm; thử sau khi hết hạn | Mở màn "Gợi ý bằng AI" đúng job và đổi sang đúng nhóm; chạm công thức mở chi tiết; không quyền/hết hạn: "Gợi ý AI đã hết hạn hoặc bạn không còn quyền xem." (không lộ nội dung); thiếu spaceId/jobId: "Không tìm thấy gợi ý AI." |
| KH-07 | Nhật ký quản trị (D10) · mất mạng | Admin mở Nhật ký quản trị rồi ngắt API thật sự và chạm Tải thêm (đã đạt 15/12: hai lối vào, mục mới đứng đầu, Tải thêm giữ trang trước) | MSG33 khi mất mạng |
| KH-10 | Ô tìm kiếm Trang chủ · đọc màn hình và tương phản (cây trợ năng đã đạt 15/12: nút, nhãn "Tìm thực phẩm, món ăn…", mở màn tìm) | Bật TalkBack/VoiceOver, chạm và vuốt tới ô; đo tương phản chữ gợi ý | Đọc "Tìm thực phẩm, món ăn, nút"; có phản hồi khi chạm; chữ gợi ý đủ tương phản |
| KH-11 | Email HTML tài khoản (Mailpit/SMTP thật) | Đăng ký tài khoản mới, "Quên mật khẩu", quản trị khóa một tài khoản thử với lý do chứa ký tự `<b>&` | Ba thư tiếng Việt: bố cục HTML đúng ở Gmail/iOS Mail (rộng điện thoại), có bản văn bản thuần, mã OTP đọc rõ, lý do khóa hiển thị nguyên ký tự (không bị chèn HTML), dấu tiếng Việt không vỡ; SMTP staging cần STARTTLS (đã lỗi khi trỏ Mailpit) |
| KH-12 | iPad và iPhone · bố cục (`supportsTablet: true`) | Cần build lại iOS (thay đổi `app.json`); chạy trên iPad (hoặc simulator) và iPhone: Trang chủ, Hộp thư, form, BottomSheet, bàn phím, xoay màn hình, Split View | Không vỡ bố cục/cắt nút; nội dung không giãn quá rộng (màn lỗi giới hạn 400); sheet và bàn phím như iPhone; ứng dụng chạy lại sau nền (vòng đời) bình thường |

- Trang chủ và màn lỗi liên kết mới còn cần kiểm bố cục, bàn phím và điều hướng trên iPhone và iPad (KH-12).
- Hạng mục kế tiếp ghi ở `docs/superpowers/plans/2026-12-14-mobile-readiness.md`: Mua sắm chỉ tải tối đa 50 danh sách đang hoạt động/100 lịch sử (chưa có tải thêm theo cursor), Nhật ký quản trị còn mã hành động kỹ thuật và UUID; hai việc này chưa dựng nên chưa có kịch bản.

- Trang chủ và màn lỗi liên kết mới còn cần kiểm bố cục, bàn phím và điều hướng trên iPhone và iPad.

## 15/12/2026 · Kiểm tra tương tác còn lại

- **UC08 – tải thêm trên thiết bị:** dùng không gian thử có trên 50 danh sách ở từng bộ lọc. Bấm “Tải thêm”, kiểm tra các mục mới xuất hiện và các mục cũ vẫn còn. Khi trang sau lỗi, kiểm tra “Không thể tải thêm danh sách.” và nút “Thử tải thêm”.
- **UC24/UC25 – nhật ký trên thiết bị:** mở nhật ký bằng tài khoản quản trị, đối chiếu tên người thao tác và nội dung cập nhật với bản ghi API. Kiểm tra bố cục trên iPhone và iPad khi simulator sẵn sàng.

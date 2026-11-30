# TESTER – Hạng mục chưa kiểm tra

Dành cho tester. Tệp này là **nơi duy nhất** liệt kê những gì đã dựng nhưng **chưa được kiểm trên thiết bị hoặc chưa chạy thật**. Quy tắc cập nhật cho agent nằm ở `RULES.md` (mục 0, điểm 2–3) và ở phần đầu bên dưới. Kiểm xong một kịch bản: xóa dòng, ghi kết quả vào `LOGGING.md`.

Mục lục: K7 (Quản trị) · K1 (UC01–UC07) · K2 (UC08, UC09, UC11–UC13) · K3 (UC10, UC15–UC17) · K4 (UC18, UC19) · K5 (UC14, UC21, UC22). Khoảng trống trong số mã (K4-03, K4-07, K4-10, K4-12, K4-13, K4-15) là các mã đã kiểm xong và đã xóa khỏi bảng.

---

Quyết định 01/12/2026: ưu tiên dựng toàn bộ frontend trước, kiểm tra theo kịch bản sau (chi tiết ở mục "Quyết định ưu tiên" bên dưới). Mục này là **nơi duy nhất** liệt kê những gì đã dựng nhưng **chưa được kiểm trên thiết bị hoặc chưa chạy thật**, để tester đọc và thực hiện.

**Quy tắc cho mọi model (bắt buộc, áp dụng từ các phiên sau):**
1. Khi dựng hoặc sửa tính năng mà có phần chưa kiểm trên máy (ngoại lệ, mất mạng, thiết bị thứ hai, cử chỉ, nền tảng iOS, dịch vụ ngoài như FCM), **thêm ngay vào bảng bên dưới** trong cùng phiên, theo nhóm UC/pha: mã kịch bản, cách thực hiện hoặc điều kiện dữ liệu, kết quả mong đợi (chữ MSG nguyên văn Phụ lục C nếu có).
2. **Không** ghi "đã kiểm" cho kịch bản chưa chạy thật. Test đơn vị (Jest) không thay được kiểm trên máy; test mock đã nhiều lần che lỗi tích hợp và cử chỉ.
3. Không rải danh sách chưa kiểm ở các mục khác của tệp này; mục khác chỉ trỏ về đây. Báo cáo cho người thực hiện cuối mỗi pha phải nêu phần nào đã thêm vào mục này.
4. Khi một kịch bản được kiểm xong: xóa dòng khỏi bảng và ghi kết quả (ngày, thiết bị, đạt hoặc lỗi) vào nhật ký kiểm tra của pha tương ứng; nếu lỗi, ghi lỗi vào nhật ký (không bỏ lẫn trong bảng này) và sửa theo quy trình bình thường.
5. Lỗi thấy được trên máy nhưng chưa sửa thì ghi vào nhật ký của pha đó dưới tiêu đề "Còn mở", không giấu trong báo cáo hội thoại.

**Gợi ý khi kiểm trên máy (Android SM-G610F, API 27):** khởi động theo mục "Khởi động phiên mới"; thao tác bằng `adb shell input tap/text/keyevent/swipe` (`input text` chỉ nhận ASCII, dùng `%s` cho khoảng trắng); nhấn giữ bằng `adb shell input swipe X Y X Y 900`; Enter = `keyevent 66`; mở thẳng một màn bằng deep link `dichothongminh://<route>?<tham số>`. Giả lập mất mạng: gỡ `adb reverse tcp:58080` **chỉ có tác dụng với kết nối mới** (kết nối đang mở của app vẫn chạy), nên gỡ rồi khởi động lại app; không tắt tiến trình backend của người khác. Đừng chạm vào vùng nút nổi của dev menu (góc phải, khoảng giữa màn). Dữ liệu mẫu: `npm run seed` (mật khẩu `MatKhau123`); khôi phục dữ liệu sau khi thử.

### Nhóm K1 · Tài khoản và nhóm (UC01–UC07)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K1-01 | UC01 · E01 email đã đăng ký | Đăng ký bằng email đã có tài khoản kích hoạt | MSG03, kèm nút "Đăng nhập bằng email này" |
| K1-02 | UC01 · E03 mã hết hạn hoặc sai đủ 5 lần; gửi lại mã | Chờ quá 5 phút, hoặc nhập sai 5 lần; thử "Gửi lại mã" trước và sau 60 giây | Thông báo hết hạn; nút gửi lại mờ tới 60 giây rồi gửi được |
| K1-03 | UC02 · E02, E03, mất kết nối | Đăng nhập tài khoản bị khóa (Quân); đăng nhập khi mất mạng | MSG06; MSG33 |
| K1-04 | UC03 · hết hạn/gửi lại OTP, lỗi token | Đặt lại mật khẩu với mã hết hạn, mã sai, liên kết/token sai | Lỗi theo từng ô, đúng chữ Phụ lục C |
| K1-05 | UC04 · ảnh đại diện | Chụp ảnh bằng camera; chọn ảnh sai định dạng hoặc quá 5 MB (E02) | Tải được; lỗi E02 đúng chữ |
| K1-06 | UC04 · mất mạng khi lưu hồ sơ/cài đặt (E03, E05) | Lưu hồ sơ hoặc đổi cài đặt khi API không tới được | MSG33, dữ liệu giữ nguyên để thử lại |
| K1-07 | UC04 · tài khoản quản trị viên | Đăng nhập `admin` (dùng `scripts/make-admin.sh`) | Ẩn hai công tắc Phân công mua sắm và Hoạt động nhóm |
| K1-08 | UC04 · xóa tài khoản thành công; MSG24 khi xóa | Xóa tài khoản thử (không dùng tài khoản mẫu chính); thử khi là trưởng nhóm còn thành viên | Xóa được và về Màn chào; MSG24 chặn |
| K1-09 | UC05–UC06 · quét QR bằng camera | Quét mã mời hiển thị trên máy khác | Điền mã và vào bước xem trước (nên chọn nơi quét không lộ cảnh xung quanh) |
| K1-10 | UC05 · tạo nhóm kèm ảnh nhóm | Chọn ảnh khi tạo nhóm | Ảnh được tải và gắn vào nhóm |
| K1-11 | UC06 · mã hết hạn, thành viên thứ 10 (MSG09), đã ở nhóm khác (MSG08) | Mã đã hết hạn; nhóm đủ 10 người; người đã thuộc nhóm khác nhập mã | MSG07; MSG09; MSG08 |
| K1-12 | UC06 · chia sẻ mã | Bấm "Chia sẻ" ở màn mời | Mở bảng chia sẻ hệ điều hành; nút có icon chia sẻ (K2.0) |
| K1-13 | UC07 · "Chuyển quyền" ở hộp thoại MSG24 (K2.0) | Trưởng nhóm còn một thành viên khác bấm "Rời nhóm" rồi "Chuyển quyền"; lặp lại khi còn từ hai thành viên | Một thành viên: mở thẳng hộp thoại chuyển quyền cho người đó. Nhiều thành viên: đóng hộp thoại và toast "Chọn thành viên nhận quyền ở trình đơn ⋮ cạnh tên họ." |
| K1-14 | Toàn bộ K1 trên iOS | Build và chạy iPhone thật | Các luồng K1 chạy như Android |

### Nhóm K2 · Mua sắm (UC08)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K2-01 | UC08 · tạo danh sách thành công; link "Hoặc tạo từ danh sách cũ ›" | Nhập tên và ngày hợp lệ rồi "Tạo"; mở link trong sheet khi đã có lịch sử | Mở chi tiết danh sách mới (Đang lập); link mở màn sao chép với nguồn là danh sách hoàn tất gần nhất |
| K2-02 | UC08 · E09 lưu form khi mất kết nối | Mở form thêm mặt hàng (đã tải danh mục đơn vị), điền đủ, ngắt API bằng cách khởi động lại app sau khi gỡ reverse hoặc cách khác không tắt backend, bấm "Lưu" | Banner MSG33 cùng "Thử lại", dữ liệu trên form giữ nguyên; khôi phục mạng rồi "Thử lại" lưu được |
| K2-03 | UC08 · MSG35 ở thao tác có `If-Match` | Hai thiết bị cùng sửa một mặt hàng hoặc cùng đánh dấu mua | Hộp thoại "Dữ liệu đã thay đổi" (backend sửa danh sách thì ghi đè theo trường và không trả 409; chỉ kiểm ở mặt hàng) |
| K2-04 | UC08 · sửa mặt hàng trong form | Chạm mặt hàng chưa mua, đổi lượng và ghi chú, lưu; xóa mặt hàng qua hộp thoại | Cập nhật đúng (ô đơn vị chỉ đọc ở chế độ sửa); mặt hàng bị xóa; mặt hàng đã cất tủ không mở form (MSG32) |
| K2-05 | UC08 · sao chép có sửa số lượng | Ở màn "Tạo từ danh sách cũ" sửa số lượng một dòng sang giá trị sai rồi đúng | Sai: MSG16 dưới dòng đó, không gọi API; đúng: danh sách mới mang số lượng đã sửa |
| K2-06 | UC08 · đổi ngày dự kiến mua | Menu ⋮ → "Đổi ngày dự kiến mua" với ngày quá khứ rồi ngày hợp lệ | MSG02 dưới ô; hợp lệ lưu và toast MSG10 |
| K2-07 | UC08-B · phân công nhiều mặt hàng một lần, thành viên thường | Chọn từ hai mặt hàng trở lên giao cho một người; đăng nhập Đức (thành viên) mở cùng danh sách | Tất cả mặt hàng nhận người được giao; thành viên thường không vào được chế độ chọn nhiều |
| K2-08 | UC08-B · MSG13 mất quyền trưởng nhóm | Trên thiết bị A mở chế độ chọn; trên thiết bị B chuyển quyền trưởng nhóm; trên A bấm "Giao việc" | Hộp thoại "Không có quyền" với MSG13 "Bạn không có quyền thực hiện thao tác này." và nút "Đã hiểu"; không lưu |
| K2-09 | UC08-B · lỗi mạng giữa chừng khi giao | Giao nhiều mặt hàng rồi cắt kết nối giữa chừng | Banner MSG33 trong sheet, phần đã giao được làm mới sau khi thử lại |
| K2-10 | UC08-B · thông báo cho người được giao | Hiếu giao việc cho Đức; mở hộp thư của Đức sau khoảng 5 giây | Thông báo trong hộp thư "Bạn được giao mua k mặt hàng trong danh sách <tên>" (push thật chờ FCM, chưa kiểm được) |
| K2-11 | UC09 · mua thay người được giao (E01/MSG12) | Giao Rau muống cho Đức, Hiếu chạm ô tròn; thử "Hủy" rồi "Mua thay" | Hộp thoại "Mua thay?" đúng chữ MSG12 (đã thấy trên máy); "Hủy" không đổi gì; "Mua thay" đánh dấu và mở thanh nhập, Đức nhận thông báo trong hộp thư |
| K2-12 | UC09 · MSG35 khi người khác vừa đánh dấu (E03) | Hai thiết bị cùng chạm ô tròn một mặt hàng gần như đồng thời | Thiết bị chậm hơn hiện hộp thoại "Dữ liệu đã thay đổi" kèm nút "Xem lại danh sách"; mặt hàng hiện "Đã mua bởi {người kia}", không tạo bản ghi thứ hai |
| K2-13 | UC09 · mất kết nối khi đánh dấu/hoàn tác (E04) | Chạm ô tròn khi API không tới được | Toast MSG33 kèm nút "Thử lại" (8 giây); mặt hàng vẫn Cần mua; "Thử lại" đánh dấu được khi có mạng |
| K2-14 | UC09 · lưu số lượng thực tế và đơn giá | Đánh dấu rồi sửa số lượng (ví dụ 0,8) và đơn giá; nhập số lượng sai ("0,555"); nhập đơn giá không phải số | Dòng "Đã mua bởi … · giờ · thành tiền" đổi theo (số lượng × đơn giá); số lượng sai hiện MSG16 và đơn giá sai hiện "Đơn giá không hợp lệ: nhập số không âm." mà không gọi API; mất mạng khi bấm "Xong" giữ dữ liệu trong sheet và hiện MSG33 |
| K2-15 | UC09 · mua mặt hàng cuối cùng | Đánh dấu mặt hàng chưa mua cuối cùng của danh sách | Danh sách chuyển Hoàn tất (BR08), hiện ở tab Lịch sử; chạm ô tròn không còn hoàn tác được trên danh sách hoàn tất |
| K2-16 | UC09 · hoàn tác mặt hàng đã cất tủ | Cất mặt hàng vào tủ (S14) rồi chạm ô tròn | Toast MSG32, không gọi API |
| K2-17 | UC12 · A1 sắp xếp | Mở "Sắp xếp: Hạn gần nhất", chọn "Tên A → Z" rồi "Ngày nhập mới nhất" | Danh sách đổi thứ tự đúng (A → Z; mới nhập lên đầu), nhãn nút đổi theo lựa chọn |
| K2-18 | UC12 · A1 tab vị trí và bộ lọc kết hợp | Chạm lần lượt các tab vị trí; mở bộ lọc chọn vị trí (nhiều), trạng thái, loại; "Xóa bộ lọc"; bộ lọc cho kết quả rỗng | Danh sách khớp; nhiều vị trí thì không tab nào sáng; thẻ "{tên} ×" bỏ được từng điều kiện; kết quả rỗng hiện "Không có thực phẩm nào khớp bộ lọc." kèm "Xóa bộ lọc" |
| K2-19 | UC12 · E01 tủ trống | Chuyển sang không gian "Cá nhân" (chưa có lô) | Dải thống kê 0 · 0 · 0, khối "Tủ lạnh đang trống" với câu mô tả đúng, không có hàng sắp xếp/lọc/tab vị trí |
| K2-20 | UC12 · mất kết nối ở tab Tủ lạnh, chi tiết thực phẩm, Sắp hết hạn | Mở các màn khi API không tới được | MSG33 kèm "Thử lại"; khôi phục mạng rồi "Thử lại" tải được (tab dùng tải lại mọi truy vấn) |
| K2-21 | UC12 · B2 trạng thái rỗng và lối vào | Khi không còn lô sắp/đã hết hạn mở "Sắp hết hạn" từ thẻ Trang chủ (thẻ chỉ hiện khi có lô nên cần xóa/dùng hết trước hoặc mở bằng deep link `dichothongminh://expiring`) | "Không có thực phẩm sắp hết hạn" / "Mọi thực phẩm trong tủ vẫn còn hạn."; lối vào từ thông báo nhắc (UC14) chờ FCM |
| K2-22 | UC12 · tủ nhiều hơn 100 lô hoặc nhóm | Nạp hơn 100 lô | Hiện tại chỉ lấy trang đầu 100 mục (chưa phân trang): xác nhận có chấp nhận được hay cần cuộn vô hạn |
| K2-23 | UC11 · A cất mặt hàng đã mua vào tủ | Ở danh sách có mặt hàng Đã mua, chạm "Cất N mặt hàng đã mua vào tủ", rà soát rồi "Xác nhận" | Màn "Đã cất vào tủ lạnh" với lô mới (vị trí, HSD, chip), toast "Đã lưu thay đổi.", mặt hàng thành "Đã có trong tủ"; "Xem tủ lạnh" mở tab Tủ lạnh có lô mới, "Về danh sách" quay lại |
| K2-24 | UC11 · A E01 tên tự do, E02 đổi vị trí, E03 MSG14 | Mua mặt hàng tên tự do (vd. "Rau thơm các loại"); đổi vị trí một dòng; sửa hạn thành trước ngày mua | Thẻ cảnh báo kèm "Bỏ qua"/"Chọn thực phẩm" (chọn xong dòng có vị trí và hạn); đổi vị trí tính lại hạn trừ khi đã sửa tay; "Ngày hết hạn không được trước ngày mua." dưới dòng, không gọi API |
| K2-25 | UC11 · A E04 và mất kết nối | Hai thiết bị cùng cất một danh sách; ngắt API rồi "Xác nhận" | Thiết bị sau: chip "Đã có trong tủ" cùng câu "Mặt hàng này đã được cất vào tủ trước đó – không tạo lô thứ hai.", không có lô thứ hai; mất mạng: MSG33 + "Thử lại", dòng giữ nguyên |
| K2-26 | UC11 · A hạn đề xuất khi thực phẩm chưa có hạn gợi ý hoặc gợi ý tên lỗi | Danh sách có mặt hàng của thực phẩm không có hạn gợi ý tại vị trí đã chọn; hoặc mất mạng lúc mở màn | Ô hạn trống kèm "để trống: máy chủ đề xuất" (hành vi của backend khi thiếu hạn gợi ý chưa kiểm: lỗi hay lấy mặc định) |
| K2-27 | UC11 · B thêm thực phẩm nhập tay | Tab Tủ lạnh → "Thêm thực phẩm"; gõ "sữa t", chọn gợi ý, nhập số lượng 2, "Lưu" | Điền sẵn đơn vị, vị trí, hạn đề xuất (BR11); lưu được, toast "Đã lưu thay đổi.", lô xuất hiện ở đúng tab vị trí; nút cũng hiện khi tủ trống |
| K2-28 | UC11 · B E05 thực phẩm mới, E06–E08 | Gõ tên chưa có → "Thêm thực phẩm mới", chọn loại, "Dùng thực phẩm này", lưu; để trống ô; số lượng "0,555"; hạn trước ngày mua | Lô tạo với thực phẩm riêng (hiện trong hàng chờ duyệt UC23); MSG01; MSG16; MSG14 đúng chữ, dưới từng ô |
| K2-29 | UC11 · B E09 hạn đã qua; mất kết nối | Lưu lô với hạn đã qua → "Vẫn lưu"/"Sửa lại"; ngắt API rồi "Lưu" | Hộp thoại "Lưu thực phẩm đã hết hạn?"; "Vẫn lưu" tạo lô Đã hết hạn; "Sửa lại" về biểu mẫu; mất mạng MSG33, dữ liệu giữ nguyên, "Thử lại" lưu được |
| K2-30 | UC11 · bàn phím, ngày và danh sách gợi ý trên máy | Mở màn Thêm thực phẩm và rà soát trên Android thật: bàn phím có che ô, danh sách gợi ý có đè ô dưới, nhập ngày dd/MM/yyyy | Bố cục đúng theo hi-fi B2/B3 (chưa chạy màn nào của K2.5 trên máy) |
| K2-31 | UC13 · B "Đã dùng" theo FEFO | Chi tiết Cà chua (lô 0,4 kg HSD 09/12 và 0,6 kg HSD 14/12) → "Đã dùng", nhập 0,5, "Xác nhận" | Xem trước "hết lô, chuyển Đã dùng hết" và "còn 0,5 kg" đúng hi-fi B2; sau lưu toast "Đã lưu thay đổi.", chỉ còn lô 14/12 với 0,5 kg; nút "Một nửa"/"Hết" điền đúng |
| K2-32 | UC13 · B3a dùng đích danh một lô; E02 vượt lượng | "Chọn lô cụ thể…" hoặc ⋮ → "Dùng lô này"; nhập lượng lớn hơn tổng còn | Chỉ lô đã chọn bị trừ; "Dùng theo FEFO" quay lại; MSG17 "Lượng nhập vượt quá lượng còn lại (1 kg)." kèm lượng còn lại, không gọi API (cần kiểm backend có từ chối thêm khi bị trừ song song) |
| K2-33 | UC13 · E03/E04 chỉ còn lô quá hạn | Chi tiết Đậu phụ (chỉ còn lô HSD 07/12) → "Đã dùng" | Hộp thoại "Chỉ còn lô đã hết hạn"; "Vẫn dùng lô này" mở thanh nhập đích danh lô và trừ được (strategy `lot`); "Chuyển sang Bỏ đi" mở sheet bỏ đi |
| K2-34 | UC13 · C bỏ đi | ⋮ → "Bỏ đi" trên lô có đơn giá (Đậu phụ 8.000 ₫/bìa) và trên lô không có giá | Lượng mặc định bằng toàn bộ, lý do mặc định Hết hạn khi quá hạn; toast "Đã lưu thay đổi. Giá trị lãng phí ước tính …"; lô không giá: "Chưa đủ thông tin giá…"; lô về 0 biến mất khỏi tủ; báo cáo UC21 (K5) ghi nhận lý do |
| K2-35 | UC13 · A sửa lô | ⋮ → "Sửa lô": đổi lượng còn lại, hạn, ghi chú, lưu; nhập "0,555"; hạn trước ngày mua | Lưu được, toast MSG10, chip hạn tính lại; MSG16 và MSG14 dưới ô; đơn vị và ngày mua chỉ đọc |
| K2-36 | UC13 · E01 đổi vị trí hỏi cập nhật hạn | Sửa lô Thịt ba chỉ: đổi Ngăn mát → Ngăn đông | Hộp thoại "Cập nhật ngày hết hạn?" kèm hạn tính từ hôm nay; "Cập nhật hạn" điền ngày mới; "Giữ hạn cũ" giữ nguyên; vị trí không có hạn gợi ý thì không hỏi |
| K2-37 | UC13 · MSG35 và mất kết nối | Hai thiết bị cùng sửa/dùng một lô; ngắt API khi xác nhận | Hộp thoại "Dữ liệu đã thay đổi" (sửa lô dùng If-Match); mất mạng: MSG33 trong sheet/màn, dữ liệu giữ nguyên |
| K2-38 | UC13 · lối vào từ Sắp hết hạn và bố cục | Chạm một lô ở màn Sắp hết hạn; xem các sheet trên Android thật | Mở menu Sửa lô/Dùng lô này/Bỏ đi (thay cho vuốt B2a, chưa làm); bàn phím không che sheet; bố cục sheet đúng hi-fi B2/C2 (chưa chạy màn nào của K2.6 trên máy) |

### Nhóm K3 · Công thức, lịch bữa ăn, bù thiếu (UC15–UC17, UC10)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K3-01 | K3.0 · danh bạ thực phẩm nhiều hơn một trang | Không gian có hơn 100 mục (thực phẩm + công thức + lô) trong kết quả Q01 không từ khóa | `fetchFoodDirectory` đi hết các trang (tối đa 10 trang) và mọi nguyên liệu công thức có tên; chưa thử với dữ liệu lớn |
| K3-02 | K3.0 · phân trang công thức và lịch | Hơn 100 công thức hoặc 100 món trong một khoảng ngày | R01/M01 đi hết cursor, không mất mục; chưa thử |
| K3-03 | K3.0 · nguyên liệu dùng đơn vị khác đơn vị cơ sở (kg, bó) | Công thức có nguyên liệu 1 kg và tủ có lô tính bằng g | "Thiếu x kg" quy đổi đúng (backend trả đối chiếu theo đơn vị cơ sở, đã xác nhận bằng một công thức thử 1 kg; chưa kiểm hiển thị trên giao diện, thuộc K3.1) |
| K3-04 | UC15 · 01 tab Công thức, tim, sao chép | Mở tab Công thức: ba tab, thẻ, chạm tim; tab Công thức mẫu → "Sao chép" | Thẻ đúng "30 phút · 2 khẩu phần"; tim đổi ngay và toast "Đã lưu thay đổi."; mất mạng hoàn lại tim kèm MSG33; Sao chép mở form sửa bản riêng; tab Yêu thích khớp tim (bố cục chưa xem trên máy) |
| K3-05 | UC15 · 02, A1 form tạo/sửa | Tạo công thức (tên, khẩu phần, thời gian, bữa, nguyên liệu qua gợi ý, bước, ghi chú); sửa lại | Lưu được và hiện trong "Của tôi"; sửa điền sẵn tên nguyên liệu; chip bữa chọn một, bấm lại bỏ chọn; bàn phím không che ô; nút ⋮/× và "Thêm nguyên liệu" dùng được trên máy |
| K3-06 | UC15 · E01 lỗi biểu mẫu | Lưu khi trống; số lượng "0,555"; thời gian 2000; khẩu phần ngoài 1–20 | MSG01 ở tên và khối nguyên liệu; MSG16 dưới dòng; MSG02 "Thời gian nấu không hợp lệ…"; không gọi API |
| K3-07 | UC15 · ảnh món (Y03/Y04) | Chọn ảnh JPEG hợp lệ khi tạo và khi sửa; ảnh PNG/JPEG quá 5 MB; ảnh WebP | Ảnh hiện ở thẻ, chi tiết, form (URL ký); lỗi "Ảnh món không hợp lệ: chọn ảnh PNG hoặc JPEG, tối đa 5 MB."; nếu tải ảnh lỗi thì công thức vẫn lưu kèm toast báo; thử xác nhận backend nhận `purpose: recipe` và `imageObjectId` ở PUT |
| K3-08 | UC15 · E02 xóa công thức (MSG19) | ⋮ → Xóa công thức có và không có món dự kiến trong lịch (cần K3.2 để có món) | Hộp thoại "Xóa công thức?" nêu "N món dự kiến trong lịch sẽ chuyển thành món tự do."; sau xóa món tự do giữ tên, món Đã nấu giữ lịch sử |
| K3-09 | UC16 · 01 chi tiết và đối chiếu | Mở "Canh chua cá lóc"; đổi khẩu phần 2 → 4 → 6; công thức có nguyên liệu kg | Chip Đủ/Thiếu x/Không có đúng theo tủ; lượng nhân theo khẩu phần; ghi chú "Sắp hết hạn · Còn N ngày" cho nguyên liệu có lô sắp hết hạn; không gọi trừ kho |
| K3-10 | UC16 · E01 đơn vị không quy đổi | Công thức có nguyên liệu mà đơn vị khác nhóm đại lượng với thực phẩm | Chip "Không xác định", không bị coi là đủ (chưa dựng được dữ liệu thử; hi-fi E01b chưa đối chiếu) |
| K3-11 | UC16 · E02 công thức mẫu chỉ đọc | Mở công thức mẫu | Không có ⋮ Sửa/Xóa; có "Sao chép thành bản riêng" và "Thêm vào lịch"; tim dùng được |
| K3-12 | UC18 · 03 sheet "Thêm vào lịch" từ chi tiết công thức | "Thêm vào lịch" → chọn ngày/bữa/khẩu phần → Thêm | Mặc định hôm nay, bữa phù hợp (hoặc Tối), khẩu phần = số thành viên (Cá nhân: 1); thêm được món Dự kiến, toast MSG10, mở tab Kế hoạch (còn là màn giữ chỗ tới K3.2); ngày ngoài khoảng: "Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới."; món trùng trong bữa chưa xử lý (K3.2) |
| K3-13 | UC17 · A1/B1 tab Kế hoạch tuần và ngày | Mở tab Kế hoạch có dữ liệu thật (cả tuần có món Đã nấu, Dự kiến đủ, Dự kiến thiếu, món tự do); chuyển tuần trước/sau, chạm đầu cột ngày và ô có món | Ô đúng trạng thái (✓ đủ, ! thiếu, xám Ăn ngoài); chế độ ngày hiện thẻ đủ thông tin; nhãn tuần/ngày đúng; đã xem trên máy với dữ liệu trống và dữ liệu vừa thêm (chưa thử món Đã nấu, món tự do) |
| K3-14 | UC17 · A2/E02a thêm món | "+" ở ô trống → thẻ Yêu thích/Tất cả công thức, chọn nhiều món, đổi khẩu phần; "Hoặc nhập tên món tự do" | Dòng Đủ/Thiếu k nguyên liệu; thêm nhiều món một lần; món tự do hiện chip "Món tự do" và không đối chiếu; thẻ Gợi ý báo "Sắp có" (K4); bàn phím không che ô tên tự do (đã thêm món công thức từ thẻ Tất cả công thức trên máy, chưa thử nhập tên tự do vì thao tác gõ bằng adb làm bật trình kiểm tra) |
| K3-15 | UC17 · E03 món trùng trong bữa | Thêm cùng một công thức vào bữa đã có món đó, từ sheet A2 và từ "Thêm vào lịch" ở chi tiết công thức | Hộp thoại "Món đã có trong bữa" với "Thịt kho đã có trong bữa tối T2 08/12 (4 khẩu phần)."; "Tăng khẩu phần" cộng dồn (tối đa 20), "Thêm dòng mới" tạo dòng riêng |
| K3-16 | UC17 · E01b MSG28 | Chạm "+" ở ô quá khứ hoặc quá 28 ngày; đổi ngày ở màn sửa món sang ngoài khoảng; thả món sang ô quá khứ | Toast/lỗi "Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới."; không gọi API |
| K3-17 | UC17 · C2 kéo thả đổi ô | Nhấn giữ ô có món Dự kiến rồi kéo sang ô khác; thả ngoài lưới; thả vào ô quá khứ; món Đã nấu | Đã kéo thật bằng `adb shell input draganddrop` trên Samsung SM-G610F: món "Thịt kho" chuyển từ Tối T3 01/12 sang Trưa T4 02/12, ô nguồn hiện món còn lại, toast MSG10. Chưa thử: bóng món và tooltip trong lúc kéo (chỉ chụp sau khi thả), thả ngoài lưới, ô quá khứ, món Đã nấu (không kéo được), cuộn dọc không kích hoạt kéo, mất mạng khi thả, thiết bị chậm |
| K3-18 | UC17 · C1 sửa món | Sửa món: đổi món sang công thức khác, khẩu phần, bữa, ngày; món tự do đổi tên; 409 khi hai thiết bị cùng sửa | Màn "Sửa món" đúng hi-fi (đã xem trên máy: banner "Với 3 khẩu phần: thiếu Nước mắm 22,5 ml."); lưu chỉ gửi trường đổi kèm If-Match; MSG35 khi 409 |
| K3-19 | UC17 · E02 xóa có hoàn tác | Xóa món ở chế độ ngày hoặc "Xóa khỏi lịch"; chạm "Hoàn tác" trong thời hạn toast | Không hỏi lại; toast "Đã xóa {tên}." kèm "Hoàn tác" tạo lại món cùng nội dung (toast hiện 8 giây, đặc tả 5 giây); món Đã nấu không có Sửa/Xóa |
| K3-20 | UC17 · hiệu năng đối chiếu | Tuần có nhiều món khác công thức/khẩu phần (tối đa 40 cặp) | Ô lưới hiện ✓/! sau vài lần gọi R03; không giật; số yêu cầu chấp nhận được |
| K3-21 | UC10 · A1 khoảng ngày và A2 danh sách đề xuất | Tab Kế hoạch → "Tạo danh sách mua sắm" → sheet "Chọn khoảng ngày" (mặc định tuần đang xem, từ ngày kẹp về hôm nay) → "Tiếp tục"; sửa lượng một dòng, bỏ chọn một dòng | Màn "Nguyên liệu cần mua" đúng thứ tự theo ngày cần dùng, dòng "Dùng cho: món · ngày", ghi chú món Ăn ngoài bị bỏ qua; bố cục ô lượng và bàn phím chưa xem trên máy |
| K3-22 | UC10 · A3 tạo danh sách mới và E02 gộp | "Tạo danh sách"; lần khác "Gộp vào danh sách có sẵn" → chọn danh sách → "Gộp" (có danh sách trùng mặt hàng để thấy cộng dồn BR09) | Mở chi tiết danh sách (Đang lập, tên "Mua cho tuần dd/MM – dd/MM"), toast "Đã lưu thay đổi."; gộp cộng dồn mặt hàng trùng; chưa kiểm số lượng thực tế backend trả khi gộp |
| K3-23 | UC10 · E01b MSG15 và lỗi | Chọn khoảng ngày chỉ có món đủ nguyên liệu; ngày ngoài khoảng 28 ngày; mất mạng khi xem trước hoặc khi tạo | "Không cần mua thêm" + MSG15; MSG28 dưới ô; MSG33 kèm "Thử lại" (backend có tính ngày quá khứ là lỗi hay không: chưa kiểm) |
| K3-24 | UC10 · B2 thêm phần thiếu từ chi tiết công thức | Chi tiết "Canh chua cá lóc" → "Thêm phần thiếu vào danh sách mua sắm" ở khẩu phần 4; chọn danh sách đích khác; "Thêm" → "Mở danh sách" | Me chọn sẵn, Giá đỗ (tùy chọn) không chọn sẵn; danh sách đích mặc định gần hôm nay nhất; toast kèm "Mở danh sách"; sheet và nút trên máy chưa xem |
| K3-25 | UC10 · E03 khác đơn vị, B2a chưa có danh sách, E04 MSG35 | Công thức có nguyên liệu khác nhóm đơn vị với tủ; không gian chưa có danh sách chưa hoàn tất; hai thiết bị đổi trạng thái danh sách đích rồi "Thêm" | Dòng "Chưa xác định được lượng thiếu…" không chọn được; đích "Tạo danh sách mới · hôm nay" và mở danh sách mới; hộp thoại "Dữ liệu đã thay đổi" + "Chọn lại danh sách" (chưa dò xem R08 preview có tự bỏ nguyên liệu khác đơn vị không) |
| K3-26 | Làm mới sau thao tác ở tủ lạnh | Mở chi tiết công thức (Thiếu Me) → cất mặt hàng Me vào tủ hoặc thêm lô Me ở tab Tủ lạnh → quay lại chi tiết công thức và tab Kế hoạch | Chip đối chiếu đổi sang Đủ, ô lịch đổi ! thành ✓ mà không cần kéo làm mới; thẻ sắp hết hạn Trang chủ cập nhật |

### Nhóm K4 · Gợi ý món và xác nhận nấu (UC18, UC19)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K4-01 | K4.0 · nguyên liệu dùng đơn vị không phải cơ sở (bó, hộp, bìa) trong xem trước M06 | Món có nguyên liệu tính theo bó/bìa (đơn vị đếm có hệ số khác 1 so với cái) rồi mở xem trước | Lượng hiển thị theo đơn vị công thức đúng (chỉ đã thử g, kg, quả bằng test logic và backend thật); không lệch tổng trừ |
| K4-02 | K4.0 · khẩu phần làm lượng không biểu diễn chính xác (M05 trả 400 mã 2002) | Chọn khẩu phần 20 ở bộ lọc gợi ý (công thức có 22,5 ml chẳng hạn) | Hiện chữ "Số khẩu phần này không tính được chính xác…", không treo màn (chưa có giao diện, kiểm ở K4.1) |
| K4-06 | UC18 · E01 tủ trống (không gian Cá nhân) | Chọn không gian Cá nhân (không còn lô) → "Gợi ý món ăn" | (Đã thấy trên máy 30/11: câu nhắc, nút, tiêu đề "Công thức mẫu phổ biến".) Còn kiểm: danh sách công thức mẫu có nội dung (DB dev chưa có công thức mẫu, hiện câu "Chưa có công thức mẫu nào.") và nút "Thêm thực phẩm" mở màn nhập tay |
| K4-08 | UC18 · thẻ "Gợi ý cho bạn" ở UC17 · A2 | Tab Kế hoạch → "+" ở một ô bữa; thẻ mặc định là Gợi ý; chọn nhiều món → "Thêm" | Món gợi ý đúng bữa/ngày của ô, nhãn Đủ/Thiếu, chọn và thêm được; tủ trống và MSG31 hiện câu giải thích thay danh sách |
| K4-09 | UC18 · mất kết nối và khẩu phần không tính được | Ngắt API khi mở màn; chọn khẩu phần 20 | MSG33 kèm "Thử lại"; chữ "Số khẩu phần này không tính được chính xác…" |
| K4-11 | UC19 · sửa lượng thực dùng và khẩu phần | Đổi khẩu phần thực tế 3 → 4; sửa lượng một nguyên liệu (kg ↔ g); nhập "0,555" | Xem trước nhân lượng theo khẩu phần; lô ước tính lấp lại theo FEFO; sau xác nhận tủ giảm đúng lượng đã nhập; "0,555" hiện MSG16, không gọi API; bàn phím không che ô và nút |
| K4-14 | UC19 · E02 bỏ qua trừ kho | "Bỏ qua trừ kho" | (Đã kiểm 30/11: món thành Đã nấu với `skippedStock`, tủ không đổi.) Còn kiểm thẻ món ghi "Không trừ kho · Không sửa được" trên lịch ngày |
| K4-16 | UC19 · mất kết nối và hết hạn đồng hồ | Ngắt API khi mở và khi "Xác nhận"; món ngày tương lai mở bằng deep link | MSG33, bảng và lượng đã sửa giữ nguyên, thử lại được; món tương lai báo lỗi chung (chặn ở nút "Đã nấu" từ K4.3) |
| K4-17 | UC19 · 01 nút "Đã nấu" ở lịch ngày | Tab Kế hoạch → Ngày: món Dự kiến có công thức hôm nay/đã qua; món tương lai, món tự do, món Đã nấu | (Đã kiểm 30/11: bố cục ba nút, mở màn xác nhận, thẻ thành Đã nấu "Đã trừ kho · Không sửa được".) Còn kiểm: món tương lai, món tự do và món Đã nấu không có nút |
| K4-18 | UC16/UC19 nút "Đã nấu" ở chi tiết công thức | Chi tiết công thức: (a) chưa có món Dự kiến hôm nay/đã qua dùng công thức; (b) có một món; (c) có từ hai món | (a) nút mờ kèm câu hướng dẫn, (c) hộp chọn "Chọn món đã nấu" rồi mở màn xác nhận — **đã kiểm 30/11 trên máy**; còn kiểm (b) mở thẳng khi chỉ có một món; món lập lịch quá 28 ngày trước không tìm thấy (cửa sổ truy vấn −28 ngày) |
| K4-19 | Làm mới sau khi nấu | Sau xác nhận nấu: mở tab Tủ lạnh, chi tiết công thức, thẻ sắp hết hạn Trang chủ, màn gợi ý | Tủ lạnh và thẻ Trang chủ trừ đúng; chip đối chiếu công thức và gợi ý cập nhật ngay không cần kéo làm mới |
| K5-01 | UC14 · 03 hộp thư theo hi-fi | Hộp thư (chuông): có thông báo hôm nay, hôm qua và cũ hơn; có chưa đọc và đã đọc | Nhóm "Hôm nay"/"Hôm qua"/dd/MM/yyyy; chưa đọc nền xanh nhạt + chấm xanh + tiêu đề đậm; biểu tượng cảnh báo (nhắc hạn), giỏ hàng (báo cáo, phân công), chuông (khác); giờ HH:mm. **Đã kiểm trên Android 30/11/2026** (bố cục, nhóm "Hôm nay", nền xanh nhạt, chấm, giờ; chưa có thông báo nhắc hạn thật để xem biểu tượng cảnh báo) |
| K5-02 | UC14 chạm thông báo | Chạm "Nhắc hạn thực phẩm", "Báo cáo đã sẵn sàng", "Phân công mua sắm", thông báo khác | Mở Sắp hết hạn / Thống kê / tab Mua sắm / không chuyển màn; thông báo chưa đọc thành đã đọc, chấm chuông Trang chủ cập nhật khi quay về. **Đã kiểm 30/11:** chạm "Báo cáo đã sẵn sàng" mở Thống kê và backend ghi đã đọc; còn kiểm nhắc hạn, phân công (cần dữ liệu thật) |
| K5-03 | UC21 ba tab, số liệu đúng backend | Không gian Cá nhân sau `sandbox.mjs report`: tab Mua sắm, Tiêu thụ, Lãng phí, "Tháng này" | **Đã kiểm 30/11:** Mua sắm 357.000 ₫ · 7 lô, Cà chua 3 kg · 80.000 ₫; Lãng phí 6 lô · 79.500 ₫ · 6/29 (21%), lý do 3/3/1, dòng "chưa đủ thông tin giá" và chú thích BR21; Tiêu thụ 16 bữa, 20 lô, cơ cấu Rau củ 96%/khác 4%, chú thích "Không vẽ: 27 cái" (BR16). Sửa trong lúc kiểm: đường xu hướng bỏ vòng tròn ở ngày không dữ liệu |
| K5-04 | UC21 · B2 khoảng tùy chọn quá 12 tháng | Tùy chọn → 01/01/2026 – 30/11/2026 → Áp dụng | **Đã kiểm 30/11:** MSG25 dưới ô, ô Từ ngày viền đỏ, không áp dụng. Còn kiểm: từ > đến, nhập sai định dạng, khoảng hợp lệ |
| K5-05 | UC22 xuất PDF và CSV | Lãng phí → Xuất báo cáo → PDF; Tiêu thụ → CSV; chọn ứng dụng đích hoặc đóng | **Đã kiểm 30/11:** toast "Đang tạo tệp…", bảng chia sẻ mở, quay lại app bình thường; cache máy không còn tệp .pdf/.csv (`run-as find`); backend có thêm thông báo "Báo cáo đã sẵn sàng". **Chưa kiểm:** thất bại xuất (E01, không tái hiện được bằng backend thật), rời màn khi đang tạo (xuất xong trong ~0,6 s), iOS, tab Mua sắm không có nút Xuất (đã thấy), nút mờ khi báo cáo rỗng (E02/E03b), mất mạng MSG33 |


---

## Lỗi và việc còn mở chưa xử lý (trích từ nhật kí)

Nguồn: nhật kí K2.0–K2.1 và K4.4. Khi sửa xong thì xóa dòng và ghi vào `LOGGING.md`.

- App chưa hiển thị gì khi backend trả `overwrittenFields` khác rỗng.
- Header trống (tên không gian, chữ cái avatar) khi mở app lúc mất mạng.
- Lỗi trong sheet tạo danh sách chỉ cập nhật khi bấm lại "Tạo" (còn hiện lỗi cũ khi đang sửa).
- Ngày seed tính theo hôm nay (2026), không khớp mốc 08/12/2025 của hi-fi (đúng quy ước "giữ khoảng cách ngày"; chưa có xác nhận mới).
- Dữ liệu thử còn lại trên DB dev: danh sách "Đi chợ cuối tuần" (04/12) có thêm "dau phu" và Thịt ba chỉ đã cất vào tủ (S14); "Chợ đầu tuần" đã khôi phục tên; danh sách thử "Mua lai t3" đã xóa.
- (K5) Chưa làm mới chuông Trang chủ sau khi xuất báo cáo xong; chưa chặn quản trị viên vào Thống kê (BR23); thông báo phân công và báo cáo không có `spaceId`/`exportId` nên chỉ mở tab Mua sắm và màn Thống kê.
- (K3/K4) Dữ liệu thử còn sót trên DB dev: xem `LOGGING.md` mục K3.2, K4.0, K4.4, K5.0.


### Nhóm K7 · Quản trị (UC23–UC25)

| Mã | Kịch bản | Cách thực hiện / điều kiện | Kết quả mong đợi |
|---|---|---|---|
| K7-01 | K7.0 · định tuyến theo vai trò | Đăng nhập `admin@example.com` (mật khẩu `MatKhau123`, tài khoản có sẵn sau `npm run seed`); đăng xuất rồi đăng nhập Hiếu | Admin vào thẳng Trang Quản trị (UC23 · 01), không có thanh tab, không có bộ chọn không gian; Hiếu vào Trang chủ như cũ. Khởi động lại app khi đang đăng nhập admin vẫn về Trang Quản trị. Cần Metro khởi động lại vì thêm route `admin` |
| K7-02 | K7.0 · menu avatar quản trị viên | Chạm avatar "Q" ở Trang Quản trị | Menu có Hồ sơ cá nhân, Cài đặt, Đổi mật khẩu, Đăng xuất (không có Thống kê); Cài đặt ẩn hai công tắc Phân công mua sắm, Hoạt động nhóm; Hồ sơ và Đổi mật khẩu mở và quay lại đúng Trang Quản trị |
| K7-03 | K7.0 · hub số liệu và bố cục | Mở Trang Quản trị; chạm từng mục khi màn đích chưa có | "2 loại", "N đơn vị · Khối lượng, Thể tích, Số đếm", "10 tham số" khớp DB; chạm mục chưa dựng hiện toast "Mục này chưa có trong bản hiện tại."; bố cục khớp hi-fi (header 30 bold, hàng cách 1 px xám) |
| K7-04 | K7.0 · mất mạng và JWT cũ | Gỡ `adb reverse tcp:58080` rồi mở Trang Quản trị; đổi `system_role` của tài khoản đang đăng nhập bằng `scripts/make-admin.sh` | Hub vẫn hiện (số liệu trống không báo lỗi); sau khi đổi vai trò cần đăng nhập lại mới đổi giao diện (token cũ bị backend từ chối) |
| K7-05 | UC24 · 01 danh sách, tìm kiếm, tab | Đăng nhập admin → Tài khoản người dùng; gõ "quan", xóa chữ bằng nút ×; chạm từng tab; cuộn ngang thanh tab | Danh sách 8 tài khoản (tab đếm đúng); tìm theo email/họ tên sau khoảng 0,3 giây; tab Bị khóa chỉ có Quân (chip "Bị khóa" đỏ), Chờ xác thực có tài khoản `pending-…`; không có kết quả: "Không tìm thấy kết quả phù hợp."; bố cục hàng 10 px, chip không tràn |
| K7-06 | UC24 · 02 chi tiết | Chạm Đức | Hiện avatar chữ Đ, tên, email, chip, "Vai trò hệ thống: Người dùng", "Đăng nhập gần nhất" giờ Việt Nam, banner BR23, nút "Khóa tài khoản" đỏ và "Cấp quyền quản trị"; mở Quân hiện thêm "Lý do khóa" và nút "Mở khóa" |
| K7-07 | UC24 · 03 khóa tài khoản (MSG19) | Chạm "Khóa tài khoản" ở một tài khoản thử (tạo mới, không khóa tài khoản thử trên máy); để trống lý do rồi bấm khóa; nhập lý do rồi khóa; đăng nhập tài khoản đó ở máy khác | Bàn phím không che sheet; trống: "Vui lòng nhập đầy đủ các trường bắt buộc." dưới ô; khóa được, toast "Đã lưu thay đổi.", danh sách đổi sang "Bị khóa"; tài khoản bị khóa không đăng nhập được (MSG06) và phiên cũ bị thu hồi; chủ tài khoản nhận thư (Mailpit `:8025`) |
| K7-08 | UC24 · 3a mở khóa | Mở Quân → "Mở khóa" rồi khóa lại với lý do "Dữ liệu mẫu" | Trạng thái đổi Hoạt động rồi Bị khóa; toast MSG10 |
| K7-09 | UC24 · 3b cấp/thu hồi quyền quản trị | Cấp quyền cho một tài khoản thử, đăng nhập tài khoản đó; sau đó thu hồi; thử thu hồi chính mình khi còn admin khác (KHÔNG làm với `admin@example.com` đang dùng) và khi là admin cuối cùng | Hộp thoại xác nhận trước khi đổi; sau đổi vai trò, phiên của tài khoản bị thu hồi (phải đăng nhập lại) và vào đúng giao diện theo vai trò mới; admin cuối cùng: báo lỗi chữ máy chủ (chưa biết chữ), không đổi |
| K7-10 | UC24 · tự khóa mình | Mở chi tiết chính admin đang đăng nhập | Không có nút "Khóa tài khoản" (chỉ có nút thu hồi quyền); backend 422 nếu gọi |
| K7-11 | UC24 · MSG35 và mất mạng | Hai thiết bị cùng khóa/mở khóa một tài khoản (thiết bị B bằng script); ngắt API rồi bấm khóa/mở khóa | Thiết bị chậm: "Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục." và danh sách làm mới; mất mạng: MSG33, sheet giữ nguyên lý do đã nhập |

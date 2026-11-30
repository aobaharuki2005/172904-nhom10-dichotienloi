This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building

Dự án build dev client cục bộ bằng `npx expo run:android|ios` (Xcode/Gradle trên máy), không dùng EAS cloud. Quy ước chung của dự án, nguồn chuẩn (đặc tả > backend > hi-fi Figma) và quyết định frontend nằm ở `../AGENTS.md`; môi trường máy và cách gỡ ở `../docs/frontend/dev-environment.md`.

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Hạng mục chưa kiểm tra (dành cho tester)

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

## Quy trình multi-agent (THỬ NGHIỆM, người thực hiện chốt 29/11/2026)

> **Trạng thái: thử nghiệm.** Quy tắc này có thể được chỉnh sửa ở các phiên sau, hoặc bị loại bỏ nếu không còn phù hợp với bối cảnh công việc. Khi áp dụng, ghi nhận chỗ hiệu quả và chỗ vướng (chất lượng kết quả Worker, số vòng sửa, chi phí) để người thực hiện đánh giá. Không coi là bắt buộc lâu dài cho tới khi người thực hiện xác nhận.

Khi implement frontend, model đang chạy phiên là **Orchestrator** (điều phối), các việc cụ thể giao cho **Worker** (model nhẹ hơn, mặc định `haiku`, tạo bằng công cụ Agent với `model: "haiku"`). Quy tắc chung ở `../AGENTS.md` (hỏi người thực hiện khi có vấn đề mở, không báo pass khi chưa chạy) áp dụng cho cả hai vai.

**Orchestrator làm**
- Đọc đặc tả, backend, Figma (`get_design_context`), chốt thiết kế và hợp đồng API; chia việc thành các tác vụ nhỏ, độc lập, mỗi tác vụ một bản giao việc (brief).
- Tự làm: quyết định kỹ thuật, diễn giải thiết kế còn nhập nhằng, sửa Figma, cài đặt/build/môi trường/native, chạy Metro và kiểm tra trên thiết bị, commit, cập nhật `AGENTS.md` và tài liệu, trao đổi với người thực hiện. Việc nhỏ (khoảng dưới 10 dòng) tự sửa, không giao.
- Kiểm tra mọi kết quả Worker trả về: đọc diff, tự chạy `npx tsc --noEmit` và `npx jest`, đối chiếu thiết kế/đặc tả, xem trên thiết bị khi là giao diện. Không tin báo cáo của Worker khi chưa tự kiểm.
- Không đạt thì gửi lại Worker kèm lỗi cụ thể (tối đa 2 vòng), sau đó tự sửa hoặc hỏi người thực hiện.

**Worker làm**
- Chỉ làm đúng tác vụ trong brief, chỉ sửa các đường dẫn được liệt kê. Không commit, không push, không cài thêm thư viện, không sửa `AGENTS.md`, `backend/`, `android/`, `ios/`, `package.json`, Figma.
- Thuộc phạm vi giao: viết màn hoặc component từ thông số đã trích sẵn, viết test, sửa lặp lại hàng loạt, tìm kiếm và đọc mã, đối chiếu chữ MSG với Phụ lục C.
- Gặp mâu thuẫn, thiếu thông tin hoặc phải chọn giữa các hướng: **dừng và báo lại**, không tự quyết.

**Brief gồm:** mục tiêu; tệp được tạo/sửa; nguồn thiết kế (node id Figma kèm thông số đã trích: kích thước, màu, chữ, trạng thái); hợp đồng API và kiểu `Schemas[...]` liên quan; component/hook có sẵn cần dùng lại; chữ giao diện nguyên văn (MSG); tiêu chí hoàn thành; lệnh phải chạy (`npx tsc --noEmit`, `npx jest <đường dẫn>`); quy ước (comment hạn chế, tiếng Việt, `@/` alias, không để mã debug).

**Báo cáo của Worker gồm:** tệp đã đổi; lệnh đã chạy và kết quả nguyên văn (kể cả lỗi); chỗ lệch so với brief; câu hỏi/vấn đề mở. Không ghi "pass" cho phần chưa chạy.

**Chạy song song:** chỉ khi các Worker sửa tập tệp rời nhau. Chỉ Orchestrator dùng Metro, adb, thiết bị và backend local.

**Vấn đề mở:** Orchestrator gom lại, liệt kê, hỏi người thực hiện (tối đa 4 câu mỗi lượt, kèm phương án khuyến nghị), áp dụng phương án được chọn và ghi vào `../AGENTS.md`.

**Báo cáo cho người thực hiện:** nêu tác vụ nào giao Worker nào, Orchestrator đã tự kiểm gì (lệnh, kết quả, thiết bị), phần nào chưa kiểm. Phần chưa kiểm phải được thêm vào mục "Hạng mục chưa kiểm tra (dành cho tester)" (xem quy tắc ở mục đó).

**Nhật ký thử nghiệm multi-agent** (cập nhật mỗi lần áp dụng)
- 29/11/2026, UC02 · B (đăng xuất): 2 Worker Haiku chạy song song (A: `AccountSheet` + test; B: test `logout` và tông danger của Dialog), mỗi Worker khoảng 70k token, 1 vòng, không phải gửi lại. Orchestrator tự làm: thiết kế/trích thông số Figma, logic `logout.ts`, Button/Dialog danger, ráp `TabHeader`, kiểm tra trên máy. Kết quả: đạt, test và `tsc` tự chạy lại đều sạch. Vướng: Worker A hỏi lại một điểm đã có trong thiết kế (brief nên đính kèm ảnh/thông số đầy đủ hơn); Worker B phải thêm mock `expo-crypto` cục bộ vì jest-expo trả `undefined` cho `randomUUID` (đã chuyển vào `jest.setup.js` dùng chung, 29/11/2026: `randomUUID` trả UUID tăng dần; test không cần tự mock nữa). Chi phí brief (viết thông số chi tiết) gần bằng tự viết các tệp nhỏ; có lợi hơn với tác vụ lặp lại hoặc nhiều tệp.
- 29/11/2026, UC01: 4 Worker Haiku (màn Đăng ký + test; `OtpInput` + test; test logic đăng ký/OTP; test màn nhập mã), mỗi Worker khoảng 65–80k token, 1 vòng, không phải gửi lại. Orchestrator tự làm: đọc 5 màn Figma và backend, logic `register.ts` (kiểm tra, phân loại lỗi, đồng hồ OTP), màn nhập mã (máy trạng thái E02/E03), sửa `TextButton`/`Checkbox`/`Field`, kiểm tra trên máy. Kết quả: 98 test pass; trên máy phát hiện hai lỗi Worker không thể thấy bằng test (nhãn điều khoản tràn màn, vệt mờ của ô nhập ẩn) và Orchestrator sửa. Nhận xét: kết quả Worker ổn khi brief nêu đủ thông số và giao diện hàm; việc nhiều tệp song song có lợi rõ so với tự viết tuần tự; test đơn vị không thay được việc xem trên thiết bị.
- 29/11/2026, UC03: 4 Worker `flash_lite` (màn quên mật khẩu + test; màn đặt lại + test; màn đổi mật khẩu + test; logic mật khẩu và test OTP). Orchestrator tự làm: đọc đặc tả, backend và 3 màn Figma; mở rộng `Banner` thêm tone success; thêm `verifyResetOtp`, `purpose` cho gửi lại OTP, logic/API trong `password.ts`; nối route, nút Quên mật khẩu và mục Đổi mật khẩu. Khi rà soát đã sửa mock `expo-router`, thêm `await` cho RNTL v13/React 19, thay dynamic import bằng static import sau một vòng yêu cầu Worker sửa, và bỏ import dư. Kết quả: trên Android thật Samsung Galaxy J7 Prime (SM-G610F, Android 8.1/API 27), chạy qua yêu cầu OTP, xác thực OTP từ Mailpit, đặt lại mật khẩu, đăng nhập bằng mật khẩu mới, đổi mật khẩu và đăng nhập lại bằng mật khẩu sau đổi; xác nhận sai mật khẩu hiện lỗi dưới trường; cuối cùng khôi phục mật khẩu Lan về `MatKhau123`. `npx tsc --noEmit && npx jest --runInBand`: TypeScript không lỗi; 17/17 suites, 130/130 tests pass. `npx expo lint` chưa có kết quả: thiếu cấu hình ESLint, CLI bắt đầu tự thiết lập `eslint`/`eslint-config-expo`; dừng bước cài, khôi phục `package.json`, lint chưa chạy. Chưa thử hết hạn/gửi lại OTP, lỗi token, mọi biến thể lỗi trên thiết bị; chưa chạy iOS. Nhận xét `flash_lite`: dựng màn từ brief chi tiết tốt; test cần Orchestrator rà kỹ mock và `await`; một Worker lặp poll task nền thay vì dừng turn.
- 30/11/2026, K2.1 (UC08 lõi): 3 Worker Haiku song song (tab Mua sắm + sheet tạo + lịch sử; chi tiết danh sách + thêm nhanh + menu ⋮; form thêm/sửa mặt hàng + sao chép + chi tiết lịch sử), mỗi Worker khoảng 120–170k token, 1 vòng, không phải gửi lại. Orchestrator tự làm: đọc Figma (ảnh chụp + dump chữ ghi chú), lớp logic/API `shopping.ts` và test, brief chung. Kết quả: tsc và 250 test sạch. Trên máy (Sonnet, sau đó) phát hiện các lỗi test đơn vị không thấy: ba màn tự dựng header thiếu vùng an toàn phía trên, dòng "x/y đã mua" đè chip, hiển thị đơn giá như thành tiền (lỗi của brief: không nêu `unitPrice` là giá theo đơn vị), tab giữ cache cũ nên Lịch sử trống, "Thử lại" không khôi phục khi mở app lúc mất mạng. Nhận xét: Worker làm đúng brief nhưng sai chỗ brief mơ hồ; test dùng mock nên che lỗi tích hợp; brief nên nêu rõ ngữ nghĩa trường dữ liệu và yêu cầu bố cục an toàn (safe area).
- 01/12/2026, K2.2 (UC08-B phân công): Orchestrator tự làm lớp logic/API (`assignItems` giao hoặc bỏ giao từng mặt hàng, `splitAssignable`, `assignedCount`, `assignResultMessage`) và 6 test; 1 Worker Haiku dựng giao diện (chế độ chọn nhiều, `AssignSheet`, hiển thị người được giao, 14 test), khoảng 120k token, 1 vòng, không phải gửi lại. Kết quả: tsc và 270 test sạch. Trên máy phát hiện một lỗi test không thấy: gỡ `onLongPress` ngay khi vào chế độ chọn làm lần nhả tay gọi `onPress` và bỏ chọn mặt hàng vừa nhấn giữ (đã sửa bằng cách giữ `onLongPress` luôn có). Nhận xét: mô phỏng `fireEvent` không tái hiện chuỗi cảm ứng thật, nên thao tác cử chỉ (nhấn giữ, vuốt) cần thử trên máy.
- 01/12/2026, K2.3 (UC09 đánh dấu đã mua): Orchestrator tự làm lớp logic/API (`purchaseItem`, `classifyPurchase`, `undoPurchase`, `savePurchaseDetails`, `needsOnBehalf`, `purchaseSummary`), mở rộng Toast có nút hành động và 9 test; 1 Worker Haiku dựng giao diện (ô tròn bấm được, `PurchaseSheet`, hộp thoại MSG12/MSG35, 14 test), khoảng 140k token, 1 vòng, không phải gửi lại. Kết quả: tsc và 293 test sạch. Trên máy phát hiện hai lỗi bố cục test không thấy: nội dung sheet thiếu padding ngang, và gạch chân mặc định của Android ở ô nhập có viền (`underlineColorAndroid="transparent"` không có tác dụng trên máy này, cách đúng là viền nằm ở `View` bọc ngoài và ô nhập không viền như `Field`; đã sửa cả ở màn sao chép A1 mà lần trước tưởng đã sửa). Nhận xét: brief nên nêu sẵn quy tắc "viền ô nhập đặt ở View bọc" và "nội dung BottomSheet tự thêm padding ngang 16".
- 01/12/2026, K2.4 (UC12 tab Tủ lạnh): Orchestrator tự làm lớp logic/API `fridge.ts` (nhóm gộp P01 summary, lô P01/P07, chữ hạn dùng, quy đổi lượng về đơn vị nhập), hook truy vấn, `FoodRow` dùng chung và 10 test; 3 Worker Haiku song song (tab + sheet sắp xếp/lọc; chi tiết thực phẩm; màn Sắp hết hạn + nối thẻ Trang chủ), khoảng 95–115k token mỗi Worker, 1 vòng, không phải gửi lại. Kết quả: tsc và 331 test sạch. Trên máy chỉ có một lỗi bố cục test không thấy: các dòng ở màn Sắp hết hạn sát mép màn (Worker bỏ qua dặn padding ngang 16, đã sửa). Nhận xét: đưa quy tắc bố cục vào brief chung (viền ô nhập, safe area, padding sheet, xuống dòng chữ) giúp ba màn mới hầu như đúng ngay; brief nên nêu rõ "dòng danh sách cần padding ngang 16" khi component dùng chung không tự có.

## Trạng thái và bước kế tiếp (cập nhật 29/11/2026, để tiếp tục ở phiên mới)

**Đã xong (commit local trên nhánh `frontend`, chưa push):** khung dự án và HTTP client; UC02 (A1 Màn chào, A2 Đăng nhập, B Đăng xuất); khung điều hướng (App Header, thanh tab 5 mục, bộ chọn không gian, Trang chủ A3); UC01 (Đăng ký, Nhập mã OTP, ngoại lệ E01–E03); UC03 (quên mật khẩu A07 → xác thực OTP reset_password → đặt lại A08; đổi mật khẩu A11; nối menu và đăng nhập); script `npm run seed`; UC04 (Hồ sơ A09/A10 kèm ảnh đại diện Y03/Y04, Cài đặt thông báo A12/A13, Hộp thư A17/A18, xóa tài khoản A16; nối menu avatar và chuông; Codex làm dở phần cài đặt/hộp thư, phần còn lại hoàn thiện sau). UC05–UC07 (Gia đình A2/A3/B1, Tạo nhóm B2, Mời thành viên và thu hồi/tạo mã mới, Nhập mã, Xác nhận tham gia, Quét QR, xóa thành viên, chuyển quyền, rời/giải tán nhóm; nối mục "Quản lý nhóm" trong `SpaceSheet`; thêm `expo-camera`, `react-native-qrcode-svg`, Toast dùng chung). Kiểm tra UC04–UC07: `npx tsc --noEmit` sạch, `npx jest --runInBand` 24/24 suites, 175/175 tests pass; đã chạy thử một phần trên Android thật (xem mục "Đã chạy thử" bên dưới). Kiểm tra UC03: `npx tsc --noEmit && npx jest --runInBand` (17/17 suites, 130/130 tests pass; TypeScript không lỗi); luồng reset/đổi đã chạy trên Android thật. Lint chưa chạy vì chưa có cấu hình ESLint; iOS và một số biến thể ngoại lệ chưa kiểm tra trực tiếp. Chi tiết quyết định và điểm lệch ở mục "Frontend" của `../AGENTS.md`.

**Bước kế tiếp:** UC04–UC07 đã dựng và đã chạy thử một phần trên máy thật. K1 còn lại: rà biến thể/ngoại lệ chưa làm (xem dưới), rồi sang K2 theo thứ tự FE-HANDOFF; liên kết mời cần App Links nên để sau.

**Đã chạy thử trên Android thật (29/11/2026, Samsung SM-G610F, API 27; bản dev client build lại cho armeabi-v7a, 13 phút):**
- UC04: hồ sơ (E01 tên ngắn, lưu hợp lệ MSG10, chọn ảnh từ thư viện và tải lên Y03 → PUT → Y04, backend ghi `avatarObjectId`), Cài đặt (ngưỡng nhắc, công tắc, lưu ngay), Hộp thư (thông báo nhắc hạn thật, đánh dấu đã đọc), sheet xóa tài khoản (mật khẩu sai hiện lỗi, **chưa** thử xóa thành công).
- UC05–UC07: màn Gia đình (chưa có nhóm, thành viên, trưởng nhóm), tạo nhóm (E01 tên ngắn, sao chép tủ lạnh), mời (mã, QR, thời hạn, thu hồi), nhập mã (MSG07 từ máy chủ, xem trước, tham gia thật), thành viên rời nhóm, trưởng nhóm duy nhất giải tán, xóa thành viên, chuyển quyền, MSG24 khi trưởng nhóm rời. Dữ liệu mẫu đã khôi phục sau khi thử (Hiếu là trưởng nhóm, Lan chỉ có không gian cá nhân, ngưỡng nhắc của Lan về mặc định; Lan còn ảnh đại diện thử).
- Lỗi phát hiện nhờ chạy máy thật và đã sửa: (1) client không gắn `Idempotency-Key` cho PATCH/POST không khai báo khóa nên lưu hồ sơ và xem trước tham gia nhóm bị 400 → client giờ tự gắn khóa cho mọi thao tác ghi đã xác thực; (2) backend `PUT /me/settings` đặt lại `reminderDays` về mặc định nếu thiếu trường → app luôn gửi kèm ngưỡng hiện tại; (3) bàn phím Android che sheet xóa tài khoản → bật `KeyboardAvoidingView` cho cả Android; (4) banner MSG10 dính ở màn Gia đình → dùng toast; (5) hộp thư hiện mã kỹ thuật `expiry`; (6) danh sách hoạt động quá dài và dùng sai tên loại sự kiện.
- **Chưa thử trên thiết bị:** xem mục "Hạng mục chưa kiểm tra (dành cho tester)", nhóm K1.
- Lệch còn lại: màn mời không có dòng phụ tên nhóm dưới tiêu đề (thiết kế có); "Chia sẻ" chưa có icon; A7 giao diện tiếng Anh, B2/B4 xin quyền thông báo (chờ FCM); ảnh đại diện/ảnh nhóm chưa hiện ở header và danh sách thành viên; điểm lệch kỹ thuật UC05–UC07 (phân loại lỗi theo chữ do mã 4004 dùng chung, tối đa 10 thành viên là hằng số, nút "Chuyển quyền" ở hộp thoại MSG24 chỉ đóng hộp thoại).

**Việc còn treo ngoài K1:** trang Quản trị riêng (UC23–25) làm sau cùng trong K6–K7; push FCM (A14/A15) và Universal/App Links chờ credential; iOS chưa build/chạy thử (Xcode đã có iOS 26.5 SDK nhưng chưa cắm iPhone và chưa thêm Apple ID); lint frontend chưa chạy do chưa có cấu hình ESLint; chưa push nhánh `frontend` (cần người thực hiện bảo).

**Khởi động phiên mới:** `cd backend && make deps && make run` (cần Colima: `colima start`), Metro `cd frontend && npm start < /dev/null` (không đặt `CI=1`), `adb reverse` các cổng 8082, 58080, 59000, mở app bằng `adb shell am start -a android.intent.action.VIEW -d "dichothongminh://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8082" com.nhom7.dichothongminh`; dữ liệu mẫu `npm run seed` (mật khẩu `MatKhau123`). Môi trường: `../docs/frontend/dev-environment.md`. Thêm `PATH` Go và MacPorts theo mục "Biến môi trường" của tài liệu đó. Quy trình multi-agent (thử nghiệm) ở trên.

## Quyết định ưu tiên (người thực hiện chốt 01/12/2026) và nhật ký kiểm tra K2.0–K2.1

**Quyết định:** kiểm tra thủ công trên máy từng tính năng và từng ngoại lệ tốn quá nhiều thời gian (phiên kiểm tra K2.0–K2.1 đã bị ngắt vì lý do này). Từ nay **ưu tiên dựng toàn bộ frontend trước** (K2 → K7), sau đó **xây dựng kịch bản testing cho từng kịch bản có giá trị** và kiểm trên máy theo kịch bản đó. Trong lúc dựng: mỗi bước vẫn phải chạy `npx tsc --noEmit` và `npx jest`; chỉ mở máy thật khi cần xác nhận bố cục hoặc hành vi nền tảng; không rà hết ngoại lệ trên máy sau từng pha. Mọi mục chưa kiểm tra được gom ở mục "Hạng mục chưa kiểm tra (dành cho tester)" (sau mục Rules) cho đợt kiểm thử theo kịch bản.

### Nhật ký kiểm tra K2.0–K2.1 (30/11/2026, Android SM-G610F, API 27, tài khoản Hiếu)

Đã xác nhận trên máy (chụp màn hình): tab Danh sách; tab Lịch sử có dữ liệu và chi tiết lịch sử (C2); "Mua lại" → sao chép (A1: bỏ chọn một mặt hàng, tạo, danh sách mới đúng 3 mặt hàng, không giữ giá); thêm nhanh; form thêm mặt hàng (gợi ý tên, E02/MSG16 đúng chữ, gộp trùng MSG11 đúng chữ "…cộng dồn thành 1,5 kg."); sheet tạo danh sách (E01: MSG01, MSG02); chạm mặt hàng đã cất tủ (MSG32 đúng chữ, chip "Đã có trong tủ"); menu ⋮ (đổi tên có If-Match và toast MSG10, xóa qua dialog); mất kết nối lúc tải (MSG33 + "Thử lại" khôi phục được).

Đã sửa trong phiên này:
1. `seed.mjs`: bỏ qua tài khoản bị khóa (mã 3005) khi đăng nhập; thêm bước tạo 2 danh sách hoàn tất ("Đi chợ cuối tuần", "Chợ giữa tuần") để có dữ liệu Lịch sử. Lưu ý: `unitPrice` là giá theo đơn vị, thành tiền = số lượng thực tế × đơn giá (đúng với `reports.go`); 2 danh sách hoàn tất đã có trong DB dev được sửa đơn giá bằng SQL cục bộ.
2. Dòng "x/y đã mua" không còn đè lên chip trạng thái (dòng thông tin xuống dòng khi hẹp).
3. Dòng mặt hàng đã mua và chi tiết lịch sử hiển thị thành tiền (`lineCost`), không phải đơn giá.
4. Thêm nhanh: chạm "+" khi bàn phím đang mở gửi được ngay (`keyboardShouldPersistTaps`).
5. Danh sách hoàn tất không có nút ⋮ (backend từ chối xóa danh sách hoàn tất, 422; đặc tả chỉ cho xem và sao chép).
6. Tab Mua sắm tải lại khi được focus (trước đó Lịch sử trống do cache cũ); nút "Thử lại" của tab tải lại mọi truy vấn (mở app lúc mất mạng thì hồ sơ và không gian không được tải nên `spaceId` không bao giờ được đặt).
7. Ba màn tự dựng header (chi tiết lịch sử, sao chép, thêm mặt hàng) cộng vùng an toàn phía trên.
8. Ô số lượng ở A1 bỏ gạch chân mặc định của Android.

Không phải lỗi: ký hiệu ₫ hiển thị gạch dưới là đúng hình dạng ký hiệu đồng (hi-fi cũng vậy); nút nổi dev menu chỉ có ở bản dev; MSG35 không xảy ra khi sửa danh sách vì backend ghi đè theo từng trường và trả `overwrittenFields` thay vì 409.

Còn mở (không phải kiểm tra; các kịch bản chưa chạy ở nhóm K2 của mục "Hạng mục chưa kiểm tra (dành cho tester)"):
- App chưa hiển thị gì khi backend trả `overwrittenFields` khác rỗng.
- Header trống (tên không gian, chữ cái avatar) khi mở app lúc mất mạng.
- Lỗi trong sheet tạo danh sách chỉ cập nhật khi bấm lại "Tạo" (còn hiện lỗi cũ khi đang sửa).
- Ngày seed tính theo hôm nay (2026), không khớp mốc 08/12/2025 của hi-fi (đúng quy ước "giữ khoảng cách ngày"; chưa có xác nhận mới).
- Dữ liệu thử còn lại trên DB dev: danh sách "Đi chợ cuối tuần" (04/12) có thêm "dau phu" và Thịt ba chỉ đã cất vào tủ (S14); "Chợ đầu tuần" đã khôi phục tên; danh sách thử "Mua lai t3" đã xóa.

**K2.2 (UC08-B phân công người mua) đã dựng (01/12/2026)** và đã chạy thử trên Android thật: nhấn giữ vào chế độ chọn, sheet chọn người với số mặt hàng đang giao, giao việc kèm toast "Đã giao 1 mặt hàng. Bỏ qua 1 mặt hàng đã mua." (E05), "Bỏ phân công" (E04) và MSG10. Phần chưa thử trên máy (MSG13, lỗi mạng giữa chừng, thông báo tới người được giao, nhiều mặt hàng một lần, thành viên thường) nằm ở mục "Hạng mục chưa kiểm tra (dành cho tester)", nhóm K2. Lệch hi-fi: không vẽ chip "Đã phân công" (hi-fi không nhất quán, dòng "Giao cho …" là nhãn chữ); mặt hàng đã giao hiện avatar chỉ ngoài chế độ chọn.

**K2.3 (UC09 đánh dấu đã mua) đã dựng (01/12/2026)** và đã chạy thử trên Android thật: chạm ô tròn đánh dấu và mở thanh nhập, lưu đơn giá (dòng "Đã mua bởi Hiếu · 06:54 · 20.000 ₫", toast MSG10, mặt hàng xuống cuối), hoàn tác bằng chạm lại ô tròn (E02), hộp thoại "Mua thay?" đúng chữ MSG12 và "Hủy". Phần chưa thử xem K2-11 đến K2-16 ở mục "Hạng mục chưa kiểm tra (dành cho tester)". Lệch hi-fi: chưa có nút "Cho vào tủ lạnh" ở thanh nhập và nút "Cất N mặt hàng đã mua vào tủ" (thuộc UC11, K2.5); ô "Đơn giá" ghi rõ là giá theo đơn vị vì backend tính thành tiền = số lượng thực tế × đơn giá. Sửa kèm theo: gạch chân Android ở ô số lượng (A1 và sheet) và padding ngang của sheet.

**K2.4 (UC12 tab Tủ lạnh) đã dựng (01/12/2026)** và đã chạy thử trên Android thật: tab Tủ lạnh (dải thống kê, tab vị trí cuộn ngang, sắp xếp/lọc, dòng thực phẩm kèm chip), sheet bộ lọc và kết quả lọc "Rau củ ×" kèm huy hiệu số bộ lọc, chi tiết thực phẩm (Cà chua "1 kg · 2 lô", từng lô), màn Sắp hết hạn từ thẻ Trang chủ (không cần khai báo route trong `_layout`). Phần chưa thử xem K2-17 đến K2-22 ở mục tester. Chưa dựng (thuộc pha sau, đã có trong hi-fi UC12): nút "Thêm thực phẩm" và "Cất hàng vừa mua" (UC11, K2.5), nút "Đã dùng" ở chi tiết thực phẩm, thao tác lô ⋮ và vuốt trên lô E02 (UC13, K2.6), khối "Món gợi ý" ở Sắp hết hạn (UC18, K4). Lệch hi-fi: dòng phụ lô ở Sắp hết hạn không có tiền tố "Lô " (P07 không cho biết thực phẩm còn lô khác); tủ trống ẩn cả tab vị trí; dữ liệu tính theo hôm nay (ngày seed 2026).

**K2.5 (UC11 nhập thực phẩm vào tủ) đã dựng (01/12/2026), chưa chạy trên máy:** màn `stock-items` (A2 rà soát vị trí/hạn, E01 tên tự do kèm bộ chọn thực phẩm, E02, E03, kết quả A3, E04) gọi S14; màn `pantry-add` (B thêm tay, gợi ý Q02, E05 thực phẩm mới, E06–E09) gọi P02; nút "Thêm thực phẩm" ở tab Tủ lạnh (cả khi tủ trống) và nút "Cất N mặt hàng đã mua vào tủ" ở chi tiết danh sách. Logic ở `features/fridge/stock.ts`; `tsc` sạch, `npx jest --runInBand` 44 suites/357 tests pass. Làm trực tiếp, không giao Worker. Phần chưa kiểm xem K2-23 đến K2-30. Lệch hi-fi và đặc tả: chưa có nút "Cho vào tủ lạnh" trên từng mặt hàng (UC09 5a; hi-fi chỉ vẽ nút cuối danh sách); ngày nhập bằng ô chữ dd/MM/yyyy kèm icon lịch (không có bộ chọn ngày, theo quy ước màn tạo danh sách); hạn đề xuất tính phía máy khách từ `shelfLives` của Q02 (mặt hàng cất tủ gọi Q02 theo tên); ảnh thực phẩm mới (Y03/Y04, bước 3a) chưa làm; ở A2 không sửa số lượng (backend cho phép, hi-fi không vẽ).

**K2.6 (UC13 điều chỉnh lô) đã dựng (01/12/2026), chưa chạy trên máy:** màn `lot-edit` (A sửa lô qua P03/P04 có If-Match, E01 hỏi cập nhật hạn khi đổi vị trí); `LotActions` (menu ⋮ của lô, sheet "Đã dùng" theo FEFO có xem trước trừ kho, "Chọn lô cụ thể…"/"Dùng theo FEFO" B3a, MSG17, hộp thoại E03 chỉ còn lô quá hạn, sheet "Bỏ đi" kèm lý do và toast giá trị lãng phí); nối vào chi tiết thực phẩm (nút "Đã dùng", ⋮ từng lô, đơn giá theo đơn vị) và màn Sắp hết hạn. Logic ở `features/fridge/adjust.ts`; `tsc` sạch, `npx jest --runInBand` 47 suites/385 tests pass. Làm trực tiếp, không giao Worker. Phần chưa kiểm xem K2-31 đến K2-38. Lệch hi-fi và đặc tả: chưa có cử chỉ vuốt trên lô (UC12 B2a): chạm một lô ở Sắp hết hạn mở menu thao tác thay thế; "Vẫn dùng lô này" mở thanh nhập đích danh lô thay vì trừ ngay (hi-fi E04 chỉ vẽ kết quả); "Đã dùng" ở lô quá hạn dùng `strategy: lot` vì backend từ chối FEFO khi chỉ còn lô quá hạn (BR15); lý do bỏ đi gửi dạng chữ "Hết hạn/Hỏng/Khác"; bộ chọn lô ở "Chọn lô cụ thể…" là danh sách chọn, không phải bố cục riêng của hi-fi.

**Bước kế tiếp:** K3 (lịch bữa ăn, công thức, bù thiếu), rồi K4 → K7 và kịch bản testing.

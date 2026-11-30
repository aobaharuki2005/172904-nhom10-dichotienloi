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
- **Dựng màn từ Figma (áp dụng từ K3.1, quyết định 01/12/2026):** nạp skill `figma-design-to-code` (`../.claude/skills/figma-design-to-code/SKILL.md`, đã thử nạp được) rồi gọi `get_design_context` cho **từng màn** trước khi viết mã, truyền `skillNames: "figma-design-to-code"` (thêm tiền tố `resource:` nếu nạp qua tài nguyên MCP). Không dùng `get_screenshot`/`get_metadata` thay thế (chỉ để định hướng hoặc đối chiếu; các pha K2 đã dựng từ ảnh chụp, không theo quy trình này). Mã trả về (React + Tailwind) chỉ là tham chiếu: chuyển sang React Native, **tái dùng thành phần và token có sẵn** (`Button`, `Field`, `BottomSheet`, `Dialog`, `StatusChip`, `SelectBox`, `colors`, `font`) trước khi viết mới; ưu tiên gợi ý theo thứ tự Code Connect, tài liệu component, ghi chú thiết kế, token, cuối cùng mới tới hex và vị trí tuyệt đối. **Icon và ảnh:** không tự vẽ SVG/path; icon mới lấy từ asset Figma trả về, tải về rồi thêm vào `Icon.tsx` (đường nét xuất từ Figma như các icon hiện có), chỉ dùng lại icon sẵn khi hình khớp rõ (trùng tên chưa đủ); luôn đặt cả rộng và cao cho icon/ảnh. Link asset hết hạn khoảng 7 ngày nên phải tải về chứ không nhúng link. Khi giao Worker, brief kèm kết quả `get_design_context` đã đọc (thông số, ghi chú thiết kế), không để Worker tự suy ra từ ảnh. Lỗi `get_design_context`: đọc thông báo trước khi thử lại; timeout thì gọi trên node nhỏ hơn; không tự dựng từ ảnh chụp khi công cụ còn dùng được.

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

**Bước kế tiếp:** K3 theo mục "Kế hoạch và nhật kí triển khai K3" ở cuối tệp (đang ở bước hỏi người thực hiện các điểm mở rồi dựng K3.0), rồi K4 → K7 và kịch bản testing.

## Kế hoạch và nhật kí triển khai K3

Lập 01/12/2026 (chưa bắt đầu dựng). K3 = **công thức (UC15, UC16), lịch bữa ăn (UC17) và bổ sung nguyên liệu thiếu (UC10)**, thay hai tab giữ chỗ `(app)/recipes.tsx` và `(app)/plan.tsx`. Nguồn: đặc tả (`chapters/c2/pr-cong-thuc.tex`, `pr-ke-hoach.tex`, `pr-mua-sam.tex`, Phụ lục B), backend (`backend/api/openapi.json`, `internal/modules/planning`), hi-fi Figma (file `RlD7y6O8bkxfVWAnRNlSQ6`). Quy ước chung vẫn như các pha K2: `tsc` và `jest` mỗi bước, chỉ mở máy khi cần xác nhận bố cục, phần chưa kiểm ghi vào bảng tester nhóm K3.

### Phạm vi và nguồn thiết kế

| Nhóm | Trang Figma (id) | Màn chính | Ngoại lệ |
|---|---|---|---|
| UC15 công thức (9 màn) | `2281:5266` | 01 Bộ sưu tập (tab Của tôi / Yêu thích / Công thức mẫu, thẻ kèm tim, hàng nét đứt "Tạo công thức"), 02 Tạo công thức, 02b Đã lưu, A1 Sửa công thức, B1 Thẻ Yêu thích | E01 lỗi biểu mẫu (MSG01, MSG02), E02a/E02b chi tiết công thức của tôi và xóa (MSG19), E03 công thức mẫu (chỉ xem, "Sao chép") |
| UC16 xem và đối chiếu (7 màn) | `227:104` | 01 Chi tiết công thức (đối chiếu nguyên liệu, bộ chỉnh khẩu phần, các bước, thanh thao tác), 01b Menu ⋮ (Sửa, Xóa), 02 Đổi khẩu phần | E01a/E01b đơn vị không quy đổi được, E02a danh sách mẫu, E02b công thức mẫu chỉ đọc ("Sao chép thành bản riêng") |
| UC17 lịch bữa ăn (15 màn) | `227:105` | A1 Kế hoạch chế độ tuần, A2 Chọn món, A3 Món đã thêm (Dự kiến), B1 chế độ ngày, C1 Sửa món, C1b Đã lưu, C2/C2b kéo thả món sang ô khác | E01a tuần trước, E01b ngày ngoài giới hạn (MSG28), E02/E02a/E02b xóa có hoàn tác, nhập tên tự do, món đã nấu, E03a/E03b món đã có trong bữa |
| UC10 bù thiếu (15 màn) | `227:103` | Từ lịch: A1 chọn khoảng ngày, A2 danh sách đề xuất, A3 danh sách mới. Từ công thức: B1 chi tiết công thức, B2 chọn nguyên liệu thiếu, B3 đã thêm, B4 Chợ đầu tuần đã thêm Me | E01a/E01b tủ đã đủ nguyên liệu (MSG15), E02/E02c gộp vào danh sách có sẵn, E03a/E03b/E03c khác đơn vị hoặc chưa có danh sách đích, E04 danh sách đích vừa đổi (MSG35) |

Ngoài K3 (để K4): nút "Đã nấu" (→ UC19 · 02 xem trước trừ kho) và gợi ý món (UC18, M05) ở các màn trên. Màn nào đã vẽ nút này vẫn dựng bố cục, nút **ẩn** tới K4 (xem điểm mở 3).

### Hợp đồng API dùng

- Công thức: R01 `GET /spaces/{sid}/recipes` (bộ sưu tập, có công thức mẫu, yêu thích), R02 tạo, R03 chi tiết kèm đối chiếu nguyên liệu với tủ, R04 `PUT` sửa, R05 xóa (giữ tên món đã lập lịch), R06/R07 `PUT/DELETE /me/favorite-recipes/{id}`, R09 sao chép công thức mẫu, R08 `POST …/recipes/{id}/missing-to-list` xem trước và thêm phần thiếu.
- Lịch: M01 `GET /spaces/{sid}/meals` (khoảng ngày), M02 thêm món (`recipeId` hoặc `name`, `date`, `mealSlot`, `servings`), M03 `PATCH` món chưa nấu (`If-Match` bằng `version`), M04 xóa món chưa nấu.
- Bù thiếu từ lịch: S15 `POST …/shopping-lists/generate` (xem trước rồi tạo; gửi dòng đã chọn và `targetListId` hoặc `plannedDate` theo Swagger). Khoảng ngày nằm trong cửa sổ `mealplan.horizonDays` (mặc định 28), sai thì 400 mã 2002 (MSG28).
- Dùng lại: Q02/Q03 (gợi ý thực phẩm, đơn vị) và `FoodPickerSheet`, `ChoiceSheet`, `SelectBox` ở `features/fridge/pickers.tsx`; `BottomSheet`, `Dialog`, `Toast` có nút hành động, `useShoppingLists` (chọn danh sách đích), `parseQuantity`/`formatQuantity`/`todayVn`/`addDays` ở `features/shared/format.ts`.
- Quy tắc nghiệp vụ cần đối chiếu khi dựng: BR17 (công thức), BR18 (cửa sổ lập lịch), BR19/BR20 (yêu thích, lượng đang chờ mua), BR09 (gộp trùng khi thêm vào danh sách). Chữ MSG lấy nguyên văn Phụ lục C, không tự đặt.

### Chia pha

Mỗi pha kết thúc bằng `npx tsc --noEmit`, `npx jest --runInBand`, một commit local và cập nhật mục này cùng bảng tester.

1. **K3.0 · Nền (làm trước, một mạch) — ĐÃ XONG 01/12/2026 (xem nhật kí).** Kiểu `Schemas` và hàm API R01–R09, M01–M04, S15 trong `features/recipes/recipes.ts` và `features/plan/plan.ts` (mẫu như `shopping.ts`, `fridge.ts`), hook truy vấn, nhãn bữa (Sáng/Trưa/Tối), tính tuần (thứ Hai đầu tuần, tuần trước/sau, giới hạn cửa sổ), phân loại lỗi 400/409 thành MSG. Chưa có giao diện; có test logic.
2. **K3.1 · UC15 và UC16 (công thức) — ĐÃ XONG 01/12/2026 (xem nhật kí).** Tab Công thức (ba tab, thẻ, tim R06/R07 cập nhật ngay, hàng "Tạo công thức"); form tạo/sửa dùng chung (tên, khẩu phần chuẩn bằng bộ tăng giảm, thời gian, bữa phù hợp, nguyên liệu với `FoodPickerSheet` và công tắc Bắt buộc/Tùy chọn, các bước, ghi chú, E01 MSG01/MSG02); chi tiết công thức (bộ chỉnh khẩu phần nhân lượng nguyên liệu, chip đủ/thiếu theo R03, E01a/E01b khi không quy đổi được, các bước, thanh thao tác); menu ⋮ Sửa/Xóa (MSG19 nêu số món dự kiến đang dùng); công thức mẫu chỉ đọc và "Sao chép" (R09 rồi mở form sửa); ảnh món qua Y03/Y04; **sheet dùng chung "Thêm … vào lịch" (UC18 · 03: ngày, bữa, khẩu phần, "Thêm")** gắn vào nút "Thêm vào lịch" của chi tiết công thức (gọi M02 từ K3.0; UC18 ở K4 dùng lại).
3. **K3.2 · UC17 (lịch bữa ăn).** Tab Kế hoạch: chế độ tuần và ngày, chuyển tuần, 3 bữa mỗi ngày; A2 chọn món (sheet mở từ dấu "+" ở một ô bữa; ba thẻ Gợi ý cho bạn / Yêu thích / Tất cả công thức, thẻ Gợi ý báo "Sắp có" tới K4) hoặc nhập tên tự do (E02a), E03 món đã có trong bữa, E01b ngày ngoài giới hạn (MSG28); sửa món chưa nấu (C1, `If-Match`), xóa có hoàn tác bằng toast (E02, 8 giây), món đã nấu chỉ xem. Chuyển món sang ô khác (C2): kéo thả thật bằng `react-native-gesture-handler` (xem mục điểm mở). Sheet UC18 · 03 đã dựng ở K3.1, không làm lại.
4. **K3.3 · UC10 (bù thiếu).** Từ lịch: chọn khoảng ngày (A1), danh sách đề xuất kèm chọn dòng (A2), tạo danh sách mới hoặc gộp vào danh sách có sẵn (A3, E02), MSG15 khi tủ đã đủ. Từ công thức: R08 xem trước, chọn nguyên liệu thiếu (B2), đích là danh sách có sẵn hoặc tạo mới (B3, B4), khác đơn vị (E03), MSG35 khi danh sách đích vừa đổi (E04). Mở danh sách kết quả bằng màn chi tiết danh sách đã có.
5. **K3.4 · Nối và hoàn thiện.** Lối vào chéo (thẻ Trang chủ nếu có, "Thêm vào lịch", "Thêm phần thiếu…"), làm mới cache các truy vấn liên quan sau mỗi thao tác ghi, rà `invalidateQueries`, thêm mã K3-xx vào bảng tester, cập nhật mục "Trạng thái" và nhật ký bên dưới.

Phụ thuộc: K3.0 → K3.1 → (K3.2, K3.3 song song được vì sửa tập tệp rời nhau, nhưng K3.2 và K3.3 đều cần chi tiết công thức của K3.1 để gắn lối vào). Dự kiến K3.1 lớn nhất (khoảng 9 + 7 màn).

### Cách làm việc dự kiến

Orchestrator tự làm K3.0 (logic, API, test) và các quyết định còn nhập nhằng; K3.1–K3.3 có thể giao Worker (Haiku) dựng giao diện với brief chia theo màn (tab + thẻ; form tạo/sửa; chi tiết + menu; tab Kế hoạch; luồng bù thiếu), tối đa ba Worker song song cho các tập tệp rời nhau. Brief phải kèm sẵn các quy tắc bố cục rút từ nhật ký multi-agent: viền ô nhập đặt ở `View` bọc, nội dung sheet tự thêm padding ngang 16, dòng danh sách có padding ngang 16, header tự dựng cộng vùng an toàn phía trên, ngữ nghĩa trường dữ liệu (đơn giá theo đơn vị, thành tiền = số lượng × đơn giá). Hai phiên K2.5 và K2.6 đã làm trực tiếp không giao Worker; nếu K3 làm trực tiếp thì ghi rõ vào nhật ký.

### Điểm mở: đã chốt cả bốn (01/12/2026)

1. **Kéo thả món sang ô khác (UC17 · C2): làm kéo thả thật.** Thêm `react-native-gesture-handler` (và `react-native-reanimated` nếu thư viện kéo thả cần) bằng `npx expo install`, bọc `GestureHandlerRootView` ở `_layout`, **build lại dev client** (khoảng 13 phút cho armeabi-v7a, xem `../docs/frontend/dev-environment.md`), thử cử chỉ trên máy thật (bài học K2.2). Làm ở K3.2; trước đó kiểm tra thư viện tương thích Expo SDK 58 và ghi nhật ký môi trường. Cử chỉ vuốt trên lô của UC12 B2a (hoãn ở K2.6) có thể dùng lại cùng thư viện.
2. **Ảnh món: làm Y03/Y04 cho ảnh công thức.** K3.1 mở rộng `features/account/media.ts` (purpose `recipe`, `targetId` là id công thức; JPEG/PNG tối đa 5 MB như ảnh đại diện) và hiện ảnh ở thẻ, chi tiết, form. Cần đối chiếu `imageObjectId` của R02/R04 với Y03 trước khi dựng (ảnh gắn sau khi công thức có id: tạo trước hoặc dùng id UUIDv7 do máy sinh).
3. **Nút "Đã nấu" và khối gợi ý trước K4: ẩn tới K4.** Riêng thẻ "Gợi ý cho bạn" trong sheet UC17 · A2 **giữ đủ ba thẻ** và thẻ Gợi ý hiện "Sắp có" (người thực hiện chọn, không theo khuyến nghị ẩn thẻ); K4 gắn dữ liệu M05 và đặt Gợi ý làm thẻ mặc định như hi-fi. Trước K4 sheet mở sẵn ở thẻ Yêu thích.
4. **"Thêm vào lịch" từ chi tiết công thức (UC16, và các màn chi tiết của UC15 vì cùng bố cục): mở sheet UC18 · 03 dùng chung** với công thức đã chọn, không qua UC17 · A2. **Khẩu phần mặc định = số thành viên của không gian** (không gian Cá nhân: 1), giới hạn 1–20 (BR18), đúng đặc tả UC17 bước 3. **Đã sửa Figma** (xem dưới).

#### Làm rõ mối liên hệ UC15, UC16, UC17 · A2 và UC18 · 03

- **UC15 · Quản lý công thức** (tab Công thức): danh sách, tạo, sửa, xóa, yêu thích; công thức mẫu chỉ xem và "Sao chép". Các màn chi tiết công thức của UC15 (E02a, E02b) dùng cùng bố cục với UC16 · 01, nên cùng thanh thao tác.
- **UC16 · Xem công thức và đối chiếu** (chi tiết công thức): xem, đổi khẩu phần (không trừ kho), đối chiếu nguyên liệu với tủ, rồi ba lối ra: "Thêm phần thiếu…" → UC10 · B2; "Thêm vào lịch" → UC18 · 03; "Đã nấu" → UC19 (K4).
- **UC17 · A2 "Chọn món"** (sheet "Thêm món · Tối T6 12/12"): mở **chỉ từ dấu "+" ở một ô bữa của lịch**. Ngày và bữa đã cố định; chọn một hoặc nhiều món (ba thẻ Gợi ý cho bạn / Yêu thích / Tất cả công thức, hoặc "Hoặc nhập tên món tự do ›"), một khẩu phần chung, "Thêm" → UC17 · A3. Luồng **từ ô bữa đi tới công thức**.
- **UC18 · 03 "Thêm vào lịch"** (sheet "Thêm Canh chua cá lóc vào lịch"): công thức đã cố định; chọn ngày, bữa, khẩu phần, "Thêm" → UC17 · A3 (bước 7a của UC18). Luồng **từ công thức đi tới ô bữa**; mở từ thẻ gợi ý UC18 · 02 và từ nút "Thêm vào lịch" của chi tiết công thức. Hai luồng cùng kết thúc ở UC17 · A3 và gọi cùng M02 `POST /meals`.
- **Mâu thuẫn đã có trong hi-fi (đã sửa 01/12/2026):** ở UC16 · 01 hộp "Chuyển tới" ghi "→ UC17 · A2 Chọn món (điền sẵn công thức)" nhưng tên layer chữ lại ghi "→ UC18 · 03 Thêm vào lịch"; hai ghi chú (Thông tin UC và "Ghi chú · UC16 · 01") cũng mâu thuẫn nhau. Đích đúng ngữ nghĩa là UC18 · 03 vì xuất phát từ một công thức đã biết. Ghi chú: hộp của UC15 (`2399:14896`) thực ra là liên kết "Hủy" → UC16 · 01 và **không** liên quan "Thêm vào lịch" (chỉ tên layer chữ bị sót từ bản cũ, đã sửa); đoạn làm rõ lần trước nói hộp UC15 trỏ UC18 · 03 là nhầm, đã thay bằng mục này.
- **Đã sửa trên Figma 01/12/2026:** UC16 · 01: hộp `2345:17091` (tên layer và chữ → "UC18 · 03 Thêm vào lịch"), tên layer mũi tên `2625:2381`, hai ghi chú (`2345:17099`, Thông tin UC `2345:16966`); UC18 · 03: ghi chú `2345:15570` thêm dòng "sheet dùng chung" và khẩu phần mặc định; UC17 · A2: ghi chú `2345:13166` thêm dòng "điểm vào duy nhất là dấu +"; UC15: tên layer chữ của hộp `2399:14896` khớp nội dung "Hủy". **Mũi tên UC16 đã sinh lại 01/12/2026** bằng `tools/figma/link-arrows.js` (nhóm `2677:2389`, chú giải `2677:2390`; 4 liên kết và 6 hộp; "Thêm vào lịch" → UC18 · 03 màu xanh). Script chưa loại nút "Chevron Left" (vẽ thừa hai mũi tên quay lại ở E01b, E02b, đã xóa tay) và không dò được nguồn của hộp "Thêm phần thiếu…" (đã vẽ bổ sung tay); lần sinh lại sau cần thêm `Chevron Left` vào `BACK` và `BOX_SRC` `{"2345:17088":"2345:16995"}` cho UC16. **Chưa làm:** báo Hiếu (chủ UC15–UC18) về các thay đổi.

**K3.0 được tiếp tục** (hết tạm hoãn).

### Rủi ro cần để ý

- Ngày hi-fi cố định 08/12/2025 còn seed tính theo hôm nay: kiểm tra cửa sổ lập lịch (BR18) và "hôm nay hoặc đã qua" cho món Dự kiến theo ngày hiện tại.
- R03 trả đối chiếu theo đơn vị cơ sở và có công thức mẫu chung: cần hàm quy đổi hiển thị về đơn vị của dòng nguyên liệu như `fridge.ts` đã làm cho lô.
- Mô phỏng `fireEvent` không tái hiện cử chỉ thật (bài học K2.2): bất cứ thao tác vuốt, nhấn giữ hoặc kéo (nếu làm) phải thử trên máy.
- `useShoppingLists` và các khóa truy vấn mới (`recipes`, `meals`) cần được làm mới khi có thao tác chéo (thêm phần thiếu làm đổi danh sách mua sắm; xóa công thức làm đổi lịch).

### Nhật kí triển khai K3

**01/12/2026 · K3.0 Nền (Orchestrator tự làm, không giao Worker, chưa có giao diện).**
- Đã dựng: `features/shared/messages.ts` (MSG33, MSG35, MSG01, MSG10, MSG16, `failureKind`/`failureMessage`); `features/catalog/foods.ts` + `useFoodDirectory` (danh bạ id → thực phẩm); `features/recipes/recipes.ts` (R01–R09, R08 xem trước/xác nhận, biểu mẫu nháp và kiểm tra BR17, nhãn đối chiếu Đủ/Thiếu/Không có/Không xác định, dòng phụ, làm tròn phần thiếu) và `queries.ts` (`useRecipes`, `useFavoriteIds`, `useRecipe`, `useInvalidateRecipes`); `features/plan/plan.ts` (M01–M04, S15 xem trước/xác nhận, tuần/ngày/nhãn, cửa sổ BR18 và MSG28, khẩu phần mặc định, gom món, `findDuplicate` E03, `restoreMeal` hoàn tác) và `queries.ts` (`useMeals`, `useInvalidatePlan`).
- Kiểm tra: `npx tsc --noEmit` sạch; `npx jest --runInBand` 49 suites/408 tests pass (thêm `plan-logic`, `recipes-logic`: 23 test). Thăm dò API thật bằng script ngoài dự án trên backend local (tài khoản Hiếu; mọi thao tác ghi đã khôi phục: chỉ tạo rồi xóa một công thức thử "Thử kg"; không ghi lịch hay danh sách).
- **Phát hiện từ backend thật (ảnh hưởng K3.1–K3.3):**
  1. **API không trả tên nguyên liệu**: `Recipe.ingredients` chỉ có `foodId`, `unitId`, `quantity`, `optional`; hi-fi UC15/UC16 hiện tên. Cách xử lý đã chọn (mặc định hợp lý, không cần hỏi): lấy tên từ danh bạ thực phẩm dựng bằng Q01 tìm kiếm không từ khóa (`GET /spaces/{sid}/search?limit=100`, lọc `type=food`, đi hết cursor); làm mới khi tạo thực phẩm mới (khóa truy vấn `food-directory`). Nguyên liệu mà danh bạ không có thì để trống tên (chưa gặp).
  2. **Yêu thích chỉ biết qua danh sách `source=favorite`** (Recipe không có cờ `favorite`): dùng `useFavoriteIds`; thao tác tim cập nhật lạc quan rồi làm mới.
  3. **`mealSlot` của công thức là một giá trị** (`''`, `breakfast`, `lunch`, `dinner`) trong khi hi-fi vẽ ba chip "Bữa phù hợp" chọn được nhiều và dòng "Bữa trưa, tối". **Điểm mở cho K3.1** (khuyến nghị: chip chọn một, bấm lại để bỏ chọn; ghi lệch hi-fi và đặc tả; dòng thông tin chỉ hiện một bữa). **Đã chốt 01/12/2026 (người thực hiện): dựng chip chọn một bữa, bấm lại để bỏ chọn (về `''`), ghi lệch hi-fi**; hi-fi chỉ mô phỏng tính năng, triển khai thực tế theo backend; dòng thông tin chỉ hiện một bữa.
  4. **Đối chiếu (R03 `comparison`) tính theo đơn vị cơ sở** của nhóm đại lượng (g, ml, cái), `unitId` của dòng là đơn vị cơ sở, còn `ingredients` (khi có `servings`) đã nhân và giữ đơn vị gốc của nguyên liệu; đã xác nhận với nguyên liệu 1 kg. `ingredientViews` quy đổi phần thiếu về đơn vị của nguyên liệu.
  5. **Xem trước S15 khi không thiếu gì** trả `data` chỉ có `suggestedPlannedDate` (không có `lines`) → `isStocked` coi thiếu `lines` là đủ nguyên liệu (MSG15). R08 xem trước có `lines` kèm `shortQty` theo đơn vị cơ sở, `neededBy` và `meals`.
  6. **MSG28 từ máy chủ**: thêm món ngoài khoảng trả 400 mã 2002, chữ "Ngày ngoài khoảng lập kế hoạch" (không phải chữ MSG28): luôn kiểm tra phía máy khách trước (`validateMeal`, cửa sổ mặc định 28 ngày là hằng số vì không có API trả `mealplan.horizonDays`) và hiện MSG28 đúng chữ Phụ lục C.
  7. `SpaceBrief` không có số thành viên: khẩu phần mặc định cần đếm thành viên từ API nhóm (G02/G03; xem `features/groups`) khi dựng sheet thêm vào lịch ở K3.1.
  8. Các kiểu sinh từ OpenAPI cho `MealInput`/`MissingResult` là hợp (anyOf) nên không dùng được `Pick<…>`; dùng kiểu cấu trúc cục bộ.
- Chưa kiểm: xem K3-01 đến K3-03 ở bảng tester. Lệch/ghi chú: chữ MSG19 xóa công thức đã đối chiếu với hi-fi UC15 · E02b ở K3.1.

**01/12/2026 · K3.1 UC15 + UC16 + sheet UC18 · 03 (Orchestrator tự làm, không giao Worker; chưa chạy trên máy).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho UC15 · 01, UC15 · 02, UC16 · 01, sheet UC18 · 03 và nút "Sao chép" (đọc thêm chữ hộp thoại UC15 · E02b bằng `use_figma`); tải 4 SVG nguồn (tim, ảnh, cộng, trừ, ba chấm) và đưa đường nét vào `Icon.tsx` (`heart` có prop `fill`, `plus`, `minus`, `more`; `image` đổi sang đường nét Figma). Các màn còn lại (menu ⋮, E01–E03, 02b, A1, B1) dựng theo cùng bố cục đã đọc, chưa gọi `get_design_context` riêng.
- **Đã dựng:** thành phần chung `Stepper`, `Pill`, `DashedAddRow`, `SegmentedTabs` (khung Gray/01 cao 40 bo 12 theo kit), `MediaImage` (ảnh riêng tư qua URL ký); tab Công thức (`RecipesTab`, `RecipeCard`: ba tab, tim cập nhật ngay, hàng Tạo công thức, công thức mẫu có chip và "Sao chép", rỗng/lỗi/tải lại); `app/recipe-form` (tạo và sửa chung: ảnh, khẩu phần, thời gian, bữa chọn một, nguyên liệu bằng `FoodPickerSheet`, bước, ghi chú, E01); `app/recipe-detail` (UC16: khẩu phần đổi lại gọi R03, chip đối chiếu, ghi chú sắp hết hạn, các bước, menu ⋮ Sửa/Xóa với MSG19, công thức mẫu chỉ đọc kèm "Sao chép thành bản riêng"); `features/plan/AddToPlanSheet` (UC18 · 03 dùng chung: ngày dd/MM/yyyy, bữa, khẩu phần mặc định = số thành viên, MSG28, M02).
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest --runInBand` 53 suites/431 tests pass (thêm `recipes-tab`, `recipe-detail`, `recipe-form`, `add-to-plan-sheet`). Chưa mở máy thật. Mã chưa kiểm: K3-04 đến K3-12.
- **Lệch hi-fi/đặc tả (có chủ ý):** (1) bữa phù hợp chọn một (đã chốt); (2) nút "Thêm phần thiếu vào danh sách mua sắm" của chi tiết công thức **chưa có** (K3.3) và "Đã nấu" ẩn (K4); (3) khẩu phần mặc định ở chi tiết là khẩu phần chuẩn của công thức (hi-fi vẽ 4); (4) dòng nguyên liệu ở form thêm nút × xóa và đổi đơn vị bằng chạm vào đơn vị, các bước sửa trực tiếp tại chỗ kèm nút ×; (5) ảnh món gắn bằng hai bước (tạo công thức rồi tải ảnh rồi PUT `imageObjectId`) vì Y03 cần công thức đã có id; (6) sau lưu trở về trang trước với toast (hi-fi 02b); (7) sheet "Thêm vào lịch" chưa xử lý món trùng trong bữa (E03 của UC17, làm ở K3.2) và sau khi thêm chuyển sang tab Kế hoạch (màn giữ chỗ tới K3.2); (8) chạm tim ở chi tiết dùng danh sách yêu thích để biết trạng thái ban đầu nên tim có thể chậm một nhịp sau khi mở màn.
- **Việc để K3.2/K3.3:** món trùng trong bữa (E03), "Thêm phần thiếu…" và UC10 · B, nối tab Kế hoạch.

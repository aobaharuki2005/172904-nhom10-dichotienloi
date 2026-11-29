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

**Báo cáo cho người thực hiện:** nêu tác vụ nào giao Worker nào, Orchestrator đã tự kiểm gì (lệnh, kết quả, thiết bị), phần nào chưa kiểm.

**Nhật ký thử nghiệm multi-agent** (cập nhật mỗi lần áp dụng)
- 29/11/2026, UC02 · B (đăng xuất): 2 Worker Haiku chạy song song (A: `AccountSheet` + test; B: test `logout` và tông danger của Dialog), mỗi Worker khoảng 70k token, 1 vòng, không phải gửi lại. Orchestrator tự làm: thiết kế/trích thông số Figma, logic `logout.ts`, Button/Dialog danger, ráp `TabHeader`, kiểm tra trên máy. Kết quả: đạt, test và `tsc` tự chạy lại đều sạch. Vướng: Worker A hỏi lại một điểm đã có trong thiết kế (brief nên đính kèm ảnh/thông số đầy đủ hơn); Worker B phải thêm mock `expo-crypto` cục bộ vì jest-expo trả `undefined` cho `randomUUID` (đã chuyển vào `jest.setup.js` dùng chung, 29/11/2026: `randomUUID` trả UUID tăng dần; test không cần tự mock nữa). Chi phí brief (viết thông số chi tiết) gần bằng tự viết các tệp nhỏ; có lợi hơn với tác vụ lặp lại hoặc nhiều tệp.
- 29/11/2026, UC01: 4 Worker Haiku (màn Đăng ký + test; `OtpInput` + test; test logic đăng ký/OTP; test màn nhập mã), mỗi Worker khoảng 65–80k token, 1 vòng, không phải gửi lại. Orchestrator tự làm: đọc 5 màn Figma và backend, logic `register.ts` (kiểm tra, phân loại lỗi, đồng hồ OTP), màn nhập mã (máy trạng thái E02/E03), sửa `TextButton`/`Checkbox`/`Field`, kiểm tra trên máy. Kết quả: 98 test pass; trên máy phát hiện hai lỗi Worker không thể thấy bằng test (nhãn điều khoản tràn màn, vệt mờ của ô nhập ẩn) và Orchestrator sửa. Nhận xét: kết quả Worker ổn khi brief nêu đủ thông số và giao diện hàm; việc nhiều tệp song song có lợi rõ so với tự viết tuần tự; test đơn vị không thay được việc xem trên thiết bị.
- 29/11/2026, UC03: 4 Worker `flash_lite` (màn quên mật khẩu + test; màn đặt lại + test; màn đổi mật khẩu + test; logic mật khẩu và test OTP). Orchestrator tự làm: đọc đặc tả, backend và 3 màn Figma; mở rộng `Banner` thêm tone success; thêm `verifyResetOtp`, `purpose` cho gửi lại OTP, logic/API trong `password.ts`; nối route, nút Quên mật khẩu và mục Đổi mật khẩu. Khi rà soát đã sửa mock `expo-router`, thêm `await` cho RNTL v13/React 19, thay dynamic import bằng static import sau một vòng yêu cầu Worker sửa, và bỏ import dư. Kết quả: trên Android thật Samsung Galaxy J7 Prime (SM-G610F, Android 8.1/API 27), chạy qua yêu cầu OTP, xác thực OTP từ Mailpit, đặt lại mật khẩu, đăng nhập bằng mật khẩu mới, đổi mật khẩu và đăng nhập lại bằng mật khẩu sau đổi; xác nhận sai mật khẩu hiện lỗi dưới trường; cuối cùng khôi phục mật khẩu Lan về `MatKhau123`. `npx tsc --noEmit && npx jest --runInBand`: TypeScript không lỗi; 17/17 suites, 130/130 tests pass. `npx expo lint` chưa có kết quả: thiếu cấu hình ESLint, CLI bắt đầu tự thiết lập `eslint`/`eslint-config-expo`; dừng bước cài, khôi phục `package.json`, lint chưa chạy. Chưa thử hết hạn/gửi lại OTP, lỗi token, mọi biến thể lỗi trên thiết bị; chưa chạy iOS. Nhận xét `flash_lite`: dựng màn từ brief chi tiết tốt; test cần Orchestrator rà kỹ mock và `await`; một Worker lặp poll task nền thay vì dừng turn.

## Trạng thái và bước kế tiếp (cập nhật 29/11/2026, để tiếp tục ở phiên mới)

**Đã xong (commit local trên nhánh `frontend`, chưa push):** khung dự án và HTTP client; UC02 (A1 Màn chào, A2 Đăng nhập, B Đăng xuất); khung điều hướng (App Header, thanh tab 5 mục, bộ chọn không gian, Trang chủ A3); UC01 (Đăng ký, Nhập mã OTP, ngoại lệ E01–E03); UC03 (quên mật khẩu A07 → xác thực OTP reset_password → đặt lại A08; đổi mật khẩu A11; nối menu và đăng nhập); script `npm run seed`; UC04 (Hồ sơ A09/A10 kèm ảnh đại diện Y03/Y04, Cài đặt thông báo A12/A13, Hộp thư A17/A18, xóa tài khoản A16; nối menu avatar và chuông; Codex làm dở phần cài đặt/hộp thư, phần còn lại hoàn thiện sau). UC05–UC07 (Gia đình A2/A3/B1, Tạo nhóm B2, Mời thành viên và thu hồi/tạo mã mới, Nhập mã, Xác nhận tham gia, Quét QR, xóa thành viên, chuyển quyền, rời/giải tán nhóm; nối mục "Quản lý nhóm" trong `SpaceSheet`; thêm `expo-camera`, `react-native-qrcode-svg`, Toast dùng chung). Kiểm tra UC04–UC07: `npx tsc --noEmit` sạch, `npx jest --runInBand` 24/24 suites, 175/175 tests pass; đã chạy thử một phần trên Android thật (xem mục "Đã chạy thử" bên dưới). Kiểm tra UC03: `npx tsc --noEmit && npx jest --runInBand` (17/17 suites, 130/130 tests pass; TypeScript không lỗi); luồng reset/đổi đã chạy trên Android thật. Lint chưa chạy vì chưa có cấu hình ESLint; iOS và một số biến thể ngoại lệ chưa kiểm tra trực tiếp. Chi tiết quyết định và điểm lệch ở mục "Frontend" của `../AGENTS.md`.

**Bước kế tiếp:** UC04–UC07 đã dựng và đã chạy thử một phần trên máy thật. K1 còn lại: rà biến thể/ngoại lệ chưa làm (xem dưới), rồi sang K2 theo thứ tự FE-HANDOFF; liên kết mời cần App Links nên để sau.

**Đã chạy thử trên Android thật (29/11/2026, Samsung SM-G610F, API 27; bản dev client build lại cho armeabi-v7a, 13 phút):**
- UC04: hồ sơ (E01 tên ngắn, lưu hợp lệ MSG10, chọn ảnh từ thư viện và tải lên Y03 → PUT → Y04, backend ghi `avatarObjectId`), Cài đặt (ngưỡng nhắc, công tắc, lưu ngay), Hộp thư (thông báo nhắc hạn thật, đánh dấu đã đọc), sheet xóa tài khoản (mật khẩu sai hiện lỗi, **chưa** thử xóa thành công).
- UC05–UC07: màn Gia đình (chưa có nhóm, thành viên, trưởng nhóm), tạo nhóm (E01 tên ngắn, sao chép tủ lạnh), mời (mã, QR, thời hạn, thu hồi), nhập mã (MSG07 từ máy chủ, xem trước, tham gia thật), thành viên rời nhóm, trưởng nhóm duy nhất giải tán, xóa thành viên, chuyển quyền, MSG24 khi trưởng nhóm rời. Dữ liệu mẫu đã khôi phục sau khi thử (Hiếu là trưởng nhóm, Lan chỉ có không gian cá nhân, ngưỡng nhắc của Lan về mặc định; Lan còn ảnh đại diện thử).
- Lỗi phát hiện nhờ chạy máy thật và đã sửa: (1) client không gắn `Idempotency-Key` cho PATCH/POST không khai báo khóa nên lưu hồ sơ và xem trước tham gia nhóm bị 400 → client giờ tự gắn khóa cho mọi thao tác ghi đã xác thực; (2) backend `PUT /me/settings` đặt lại `reminderDays` về mặc định nếu thiếu trường → app luôn gửi kèm ngưỡng hiện tại; (3) bàn phím Android che sheet xóa tài khoản → bật `KeyboardAvoidingView` cho cả Android; (4) banner MSG10 dính ở màn Gia đình → dùng toast; (5) hộp thư hiện mã kỹ thuật `expiry`; (6) danh sách hoạt động quá dài và dùng sai tên loại sự kiện.
- **Chưa thử trên thiết bị:** quét QR thật bằng camera (đã thử xin quyền, từ chối và đường nhập tay; không bật camera để khỏi chiếu cảnh xung quanh), chụp ảnh bằng camera, ảnh sai định dạng/quá 5 MB (E02), mất mạng khi lưu hồ sơ/cài đặt (E03, E05), tài khoản quản trị viên (ẩn hai công tắc), xóa tài khoản thành công và MSG24 khi xóa, thành viên thứ 10 (MSG09), MSG08 khi đã ở nhóm khác, mã mời hết hạn, tạo nhóm kèm ảnh nhóm, chia sẻ mã (bảng chia sẻ hệ điều hành), iOS.
- Lệch còn lại: màn mời không có dòng phụ tên nhóm dưới tiêu đề (thiết kế có); "Chia sẻ" chưa có icon; A7 giao diện tiếng Anh, B2/B4 xin quyền thông báo (chờ FCM); ảnh đại diện/ảnh nhóm chưa hiện ở header và danh sách thành viên; điểm lệch kỹ thuật UC05–UC07 (phân loại lỗi theo chữ do mã 4004 dùng chung, tối đa 10 thành viên là hằng số, nút "Chuyển quyền" ở hộp thoại MSG24 chỉ đóng hộp thoại).

**Việc còn treo ngoài K1:** trang Quản trị riêng (UC23–25) làm sau cùng trong K6–K7; push FCM (A14/A15) và Universal/App Links chờ credential; iOS chưa build/chạy thử (Xcode đã có iOS 26.5 SDK nhưng chưa cắm iPhone và chưa thêm Apple ID); chưa chạy lại E01, E03 và gửi lại mã của UC01 và E02/E03/offline của UC02 trên máy; lint frontend chưa chạy do chưa có cấu hình ESLint; chưa push nhánh `frontend` (cần người thực hiện bảo).

**Khởi động phiên mới:** `cd backend && make deps && make run` (cần Colima: `colima start`), Metro `cd frontend && npm start < /dev/null` (không đặt `CI=1`), `adb reverse` các cổng 8082, 58080, 59000, mở app bằng `adb shell am start -a android.intent.action.VIEW -d "dichothongminh://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8082" com.nhom7.dichothongminh`; dữ liệu mẫu `npm run seed` (mật khẩu `MatKhau123`). Môi trường: `../docs/frontend/dev-environment.md`. Thêm `PATH` Go và MacPorts theo mục "Biến môi trường" của tài liệu đó. Quy trình multi-agent (thử nghiệm) ở trên.


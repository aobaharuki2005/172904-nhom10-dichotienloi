# LOGGING – Nhật kí chi tiết các phiên làm việc

Ghi chép đầy đủ: kế hoạch từng pha, hợp đồng API, phát hiện từ backend thật, lệch hi-fi/đặc tả, lỗi đã sửa, dữ liệu thử còn sót. Bản tóm tắt ở `RESULT.md`; hạng mục chưa kiểm ở `TESTER.md`; quy tắc ở `RULES.md`. Nội dung dưới đây chuyển nguyên văn từ `AGENTS.md` cũ, chỉ sắp lại theo thứ tự pha.

Mục lục: 1. Nhật ký multi-agent · 2. K1 · 3. Quyết định ưu tiên và nhật kí K2.0–K2.6 · 4. K3 · 5. K4 · 6. K5.

Ghi chú: ngày trong nhật kí giữ như tệp gốc (có chỗ ngày hệ thống 30/11/2026 đứng sau các mục ghi 01–02/12/2026). Thêm mục mới ở cuối tệp theo pha; ghi rõ ngày, thiết bị, lệnh, kết quả.

---

## 1. Nhật ký thử nghiệm multi-agent

- 29/11/2026, UC02 · B (đăng xuất): 2 Worker Haiku chạy song song (A: `AccountSheet` + test; B: test `logout` và tông danger của Dialog), mỗi Worker khoảng 70k token, 1 vòng, không phải gửi lại. Orchestrator tự làm: thiết kế/trích thông số Figma, logic `logout.ts`, Button/Dialog danger, ráp `TabHeader`, kiểm tra trên máy. Kết quả: đạt, test và `tsc` tự chạy lại đều sạch. Vướng: Worker A hỏi lại một điểm đã có trong thiết kế (brief nên đính kèm ảnh/thông số đầy đủ hơn); Worker B phải thêm mock `expo-crypto` cục bộ vì jest-expo trả `undefined` cho `randomUUID` (đã chuyển vào `jest.setup.js` dùng chung, 29/11/2026: `randomUUID` trả UUID tăng dần; test không cần tự mock nữa). Chi phí brief (viết thông số chi tiết) gần bằng tự viết các tệp nhỏ; có lợi hơn với tác vụ lặp lại hoặc nhiều tệp.
- 29/11/2026, UC01: 4 Worker Haiku (màn Đăng ký + test; `OtpInput` + test; test logic đăng ký/OTP; test màn nhập mã), mỗi Worker khoảng 65–80k token, 1 vòng, không phải gửi lại. Orchestrator tự làm: đọc 5 màn Figma và backend, logic `register.ts` (kiểm tra, phân loại lỗi, đồng hồ OTP), màn nhập mã (máy trạng thái E02/E03), sửa `TextButton`/`Checkbox`/`Field`, kiểm tra trên máy. Kết quả: 98 test pass; trên máy phát hiện hai lỗi Worker không thể thấy bằng test (nhãn điều khoản tràn màn, vệt mờ của ô nhập ẩn) và Orchestrator sửa. Nhận xét: kết quả Worker ổn khi brief nêu đủ thông số và giao diện hàm; việc nhiều tệp song song có lợi rõ so với tự viết tuần tự; test đơn vị không thay được việc xem trên thiết bị.
- 29/11/2026, UC03: 4 Worker `flash_lite` (màn quên mật khẩu + test; màn đặt lại + test; màn đổi mật khẩu + test; logic mật khẩu và test OTP). Orchestrator tự làm: đọc đặc tả, backend và 3 màn Figma; mở rộng `Banner` thêm tone success; thêm `verifyResetOtp`, `purpose` cho gửi lại OTP, logic/API trong `password.ts`; nối route, nút Quên mật khẩu và mục Đổi mật khẩu. Khi rà soát đã sửa mock `expo-router`, thêm `await` cho RNTL v13/React 19, thay dynamic import bằng static import sau một vòng yêu cầu Worker sửa, và bỏ import dư. Kết quả: trên Android thật Samsung Galaxy J7 Prime (SM-G610F, Android 8.1/API 27), chạy qua yêu cầu OTP, xác thực OTP từ Mailpit, đặt lại mật khẩu, đăng nhập bằng mật khẩu mới, đổi mật khẩu và đăng nhập lại bằng mật khẩu sau đổi; xác nhận sai mật khẩu hiện lỗi dưới trường; cuối cùng khôi phục mật khẩu Lan về `MatKhau123`. `npx tsc --noEmit && npx jest --runInBand`: TypeScript không lỗi; 17/17 suites, 130/130 tests pass. `npx expo lint` chưa có kết quả: thiếu cấu hình ESLint, CLI bắt đầu tự thiết lập `eslint`/`eslint-config-expo`; dừng bước cài, khôi phục `package.json`, lint chưa chạy. Chưa thử hết hạn/gửi lại OTP, lỗi token, mọi biến thể lỗi trên thiết bị; chưa chạy iOS. Nhận xét `flash_lite`: dựng màn từ brief chi tiết tốt; test cần Orchestrator rà kỹ mock và `await`; một Worker lặp poll task nền thay vì dừng turn.
- 30/11/2026, K2.1 (UC08 lõi): 3 Worker Haiku song song (tab Mua sắm + sheet tạo + lịch sử; chi tiết danh sách + thêm nhanh + menu ⋮; form thêm/sửa mặt hàng + sao chép + chi tiết lịch sử), mỗi Worker khoảng 120–170k token, 1 vòng, không phải gửi lại. Orchestrator tự làm: đọc Figma (ảnh chụp + dump chữ ghi chú), lớp logic/API `shopping.ts` và test, brief chung. Kết quả: tsc và 250 test sạch. Trên máy (Sonnet, sau đó) phát hiện các lỗi test đơn vị không thấy: ba màn tự dựng header thiếu vùng an toàn phía trên, dòng "x/y đã mua" đè chip, hiển thị đơn giá như thành tiền (lỗi của brief: không nêu `unitPrice` là giá theo đơn vị), tab giữ cache cũ nên Lịch sử trống, "Thử lại" không khôi phục khi mở app lúc mất mạng. Nhận xét: Worker làm đúng brief nhưng sai chỗ brief mơ hồ; test dùng mock nên che lỗi tích hợp; brief nên nêu rõ ngữ nghĩa trường dữ liệu và yêu cầu bố cục an toàn (safe area).
- 01/12/2026, K2.2 (UC08-B phân công): Orchestrator tự làm lớp logic/API (`assignItems` giao hoặc bỏ giao từng mặt hàng, `splitAssignable`, `assignedCount`, `assignResultMessage`) và 6 test; 1 Worker Haiku dựng giao diện (chế độ chọn nhiều, `AssignSheet`, hiển thị người được giao, 14 test), khoảng 120k token, 1 vòng, không phải gửi lại. Kết quả: tsc và 270 test sạch. Trên máy phát hiện một lỗi test không thấy: gỡ `onLongPress` ngay khi vào chế độ chọn làm lần nhả tay gọi `onPress` và bỏ chọn mặt hàng vừa nhấn giữ (đã sửa bằng cách giữ `onLongPress` luôn có). Nhận xét: mô phỏng `fireEvent` không tái hiện chuỗi cảm ứng thật, nên thao tác cử chỉ (nhấn giữ, vuốt) cần thử trên máy.
- 01/12/2026, K2.3 (UC09 đánh dấu đã mua): Orchestrator tự làm lớp logic/API (`purchaseItem`, `classifyPurchase`, `undoPurchase`, `savePurchaseDetails`, `needsOnBehalf`, `purchaseSummary`), mở rộng Toast có nút hành động và 9 test; 1 Worker Haiku dựng giao diện (ô tròn bấm được, `PurchaseSheet`, hộp thoại MSG12/MSG35, 14 test), khoảng 140k token, 1 vòng, không phải gửi lại. Kết quả: tsc và 293 test sạch. Trên máy phát hiện hai lỗi bố cục test không thấy: nội dung sheet thiếu padding ngang, và gạch chân mặc định của Android ở ô nhập có viền (`underlineColorAndroid="transparent"` không có tác dụng trên máy này, cách đúng là viền nằm ở `View` bọc ngoài và ô nhập không viền như `Field`; đã sửa cả ở màn sao chép A1 mà lần trước tưởng đã sửa). Nhận xét: brief nên nêu sẵn quy tắc "viền ô nhập đặt ở View bọc" và "nội dung BottomSheet tự thêm padding ngang 16".
- 01/12/2026, K2.4 (UC12 tab Tủ lạnh): Orchestrator tự làm lớp logic/API `fridge.ts` (nhóm gộp P01 summary, lô P01/P07, chữ hạn dùng, quy đổi lượng về đơn vị nhập), hook truy vấn, `FoodRow` dùng chung và 10 test; 3 Worker Haiku song song (tab + sheet sắp xếp/lọc; chi tiết thực phẩm; màn Sắp hết hạn + nối thẻ Trang chủ), khoảng 95–115k token mỗi Worker, 1 vòng, không phải gửi lại. Kết quả: tsc và 331 test sạch. Trên máy chỉ có một lỗi bố cục test không thấy: các dòng ở màn Sắp hết hạn sát mép màn (Worker bỏ qua dặn padding ngang 16, đã sửa). Nhận xét: đưa quy tắc bố cục vào brief chung (viền ô nhập, safe area, padding sheet, xuống dòng chữ) giúp ba màn mới hầu như đúng ngay; brief nên nêu rõ "dòng danh sách cần padding ngang 16" khi component dùng chung không tự có.

---

## 2. K1 · Trạng thái đến 29/11/2026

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

---

## 3. Quyết định ưu tiên (người thực hiện chốt 01/12/2026) và nhật ký kiểm tra K2.0–K2.1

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

**Bước kế tiếp:** K3 đã dựng xong (K3.0–K3.4, xem nhật kí cuối tệp; chưa chạy K3-xx trên máy); K4 đã dựng và kiểm xong phần lớn (còn vài mã trong bảng tester); K5 đã lập kế hoạch (mục "Kế hoạch và nhật kí triển khai K5" cuối tệp). Tiếp theo K4 (UC18 gợi ý món, UC19 xác nhận đã nấu, bật nút "Đã nấu" và thẻ Gợi ý; kế hoạch ở mục "Kế hoạch và nhật kí triển khai K4" cuối tệp), rồi K5 → K7 và kịch bản testing.

---

## 4. Kế hoạch và nhật kí triển khai K3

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
3. **K3.2 · UC17 (lịch bữa ăn) — ĐÃ XONG 01/12/2026 (xem nhật kí).** Tab Kế hoạch: chế độ tuần và ngày, chuyển tuần, 3 bữa mỗi ngày; A2 chọn món (sheet mở từ dấu "+" ở một ô bữa; ba thẻ Gợi ý cho bạn / Yêu thích / Tất cả công thức, thẻ Gợi ý báo "Sắp có" tới K4) hoặc nhập tên tự do (E02a), E03 món đã có trong bữa, E01b ngày ngoài giới hạn (MSG28); sửa món chưa nấu (C1, `If-Match`), xóa có hoàn tác bằng toast (E02, 8 giây), món đã nấu chỉ xem. Chuyển món sang ô khác (C2): kéo thả thật bằng `react-native-gesture-handler` (xem mục điểm mở). Sheet UC18 · 03 đã dựng ở K3.1, không làm lại.
4. **K3.3 · UC10 (bù thiếu) — ĐÃ XONG 02/12/2026 (xem nhật kí).** Từ lịch: chọn khoảng ngày (A1), danh sách đề xuất kèm chọn dòng (A2), tạo danh sách mới hoặc gộp vào danh sách có sẵn (A3, E02), MSG15 khi tủ đã đủ. Từ công thức: R08 xem trước, chọn nguyên liệu thiếu (B2), đích là danh sách có sẵn hoặc tạo mới (B3, B4), khác đơn vị (E03), MSG35 khi danh sách đích vừa đổi (E04). Mở danh sách kết quả bằng màn chi tiết danh sách đã có.
5. **K3.4 · Nối và hoàn thiện — ĐÃ XONG 02/12/2026 (xem nhật kí).** Lối vào chéo (thẻ Trang chủ nếu có, "Thêm vào lịch", "Thêm phần thiếu…"), làm mới cache các truy vấn liên quan sau mỗi thao tác ghi, rà `invalidateQueries`, thêm mã K3-xx vào bảng tester, cập nhật mục "Trạng thái" và nhật ký bên dưới.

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

**01/12/2026 · K3.2 UC17 lịch bữa ăn (Orchestrator tự làm, không giao Worker; đã chạy một phần trên Android thật).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho UC17 · A1 (lưới tuần), B1 (chế độ ngày) và A2 (sheet chọn món); chụp màn C1, E02, E02a, E03a, C2 và đọc chữ các màn ngoại lệ (E01a/b, E02, E02a/b, E03a/b) bằng `use_figma`. Tải SVG nguồn của lock, mark, dấu cộng nhỏ và đưa vào `Icon.tsx`.
- **Đã dựng (`features/plan/`):** `PlanTab` (Tuần/Ngày, chuyển tuần/ngày, tải lỗi/thử lại), `WeekGrid` (lưới 7 × 3: ô trống/đủ/thiếu/món tự do, "+n" khi nhiều món, đầu cột ngày, **kéo thả bằng `PanResponder`**), `MealCard` + `mealInfo` (thẻ ngày: Dự kiến/Đã nấu/Món tự do, Sửa/Xóa, khóa món đã nấu), `AddMealSheet` (A2: ba thẻ, chọn nhiều, khẩu phần, nhập tên tự do E02a, hỏi món trùng E03), `addMeals.ts` (`addWithDuplicates`), hook `useRecipeChecks` (đối chiếu nguyên liệu từng cặp công thức/khẩu phần bằng R03, tối đa 40 cặp, dùng chung cache với chi tiết công thức), `AddToPlanSheet` nay cũng hỏi món trùng; `app/meal-edit` (C1: đổi món/khẩu phần/bữa/ngày, banner thiếu nguyên liệu theo khẩu phần, "Xóa khỏi lịch", chặn món Đã nấu). Tab Kế hoạch đã thay màn giữ chỗ.
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest --runInBand` 56 suites/463 tests pass (thêm `plan-tab`, `add-meal-sheet`, `meal-edit` và mở rộng `plan-logic`, `add-to-plan-sheet`). **Trên Android thật (SM-G610F, tài khoản Hiếu, backend local):** tab tuần hiện đúng, mở sheet A2 với dữ liệu thật (Đủ/Thiếu theo R03), thêm hai món, **kéo thả thật chuyển món sang ô khác** (thao tác bằng `adb shell input draganddrop`), chế độ ngày, màn sửa món; K3-13 đến K3-20 ghi phần còn lại. Hai món thử (Thịt kho 02/12 Trưa, Trứng xào cà chua 01/12 Tối, nhóm Gia đình) còn trên DB dev vì lệnh xóa hàng loạt bị chặn; xóa bằng giao diện nếu cần.
- **Quyết định kỹ thuật:** kéo thả dùng `PanResponder` và `Animated` có sẵn của React Native thay cho `react-native-gesture-handler` đã định ở điểm mở 1 (không thêm thư viện, không phải build lại dev client; vẫn là kéo thả thật: nhấn giữ 350 ms rồi kéo, cuộn của màn cha bị tắt khi đang kéo, ô đích tô nét đứt xanh kèm tooltip "Trưa T5 11/12"). Nếu thử trên máy thấy kém mượt thì mới chuyển sang gesture-handler.
- **Lệch hi-fi/đặc tả:** (1) nút "Tạo danh sách mua sắm" ở đáy lịch chưa có (K3.3) và nút "Đã nấu" ở thẻ ngày ẩn (K4); (2) thẻ "Gợi ý cho bạn" của A2 báo "Sắp có" (đã chốt) và sheet mở sẵn ở thẻ Yêu thích; (3) toast "Hoàn tác" dùng thời hạn 8 giây của Toast chung thay vì 5 giây; (4) A2 có thêm nút "Thêm món" dưới bữa đã có món và liên kết "‹ Chọn từ công thức" khi ở chế độ tên tự do; (5) khẩu phần ở A2 là ô số nhập tay như hi-fi, không có bộ tăng giảm; (6) chạm ô có món ở lưới mở chế độ ngày (không có menu chọn món trong ô); (7) `SegmentedTabs` tự co chữ cho tab dài ("Tất cả công thức") sau khi thấy bị cắt trên máy.
- **Lưu ý khi thử trên máy bằng adb:** `adb shell input text` với tên có khoảng trắng đã làm bật trình kiểm tra phần tử (inspector) của dev client; thoát bằng `am force-stop` rồi mở lại. Cổng Metro 8082 đã có tiến trình khác chạy sẵn, dùng lại.
- **Việc để K3.3:** nút "Tạo danh sách mua sắm" (UC10 · A) và "Thêm phần thiếu…" (UC10 · B).

**02/12/2026 · K3.3 UC10 bù thiếu (Orchestrator tự làm, không giao Worker; chưa chạy trên máy).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho UC10 · A1, A2, B2; đọc chữ/ghi chú các màn A3, E01a/b, E02, E03a/b, E04, B3 bằng `use_figma` (chỉ đọc). Tải SVG icon "info" của banner và thêm vào `Icon.tsx`.
- **Đã dựng:** `features/plan/shortage.ts` (dòng đề xuất từ S15, lỗi MSG16 theo dòng, danh sách đích, tên danh sách, kiểm tra khoảng ngày); `RangeSheet` + nút "Tạo danh sách mua sắm" ở đáy tab Kế hoạch (A1); `app/shopping-from-plan` (A2, tạo mới → mở danh sách, E02 gộp bằng bottom sheet, E01b MSG15, MSG35 "Chọn lại danh sách", MSG33 thử lại); `features/recipes/MissingSheet` (B2, R08) gắn vào nút "Thêm phần thiếu vào danh sách mua sắm" ở chi tiết công thức (E03 nguyên liệu không quy đổi, đích có sẵn hoặc tạo mới, "Mở danh sách"). `MissingResult` đổi sang kiểu cấu trúc vì kiểu sinh bị suy về `unknown`.
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest` 59 suites/483 tests pass (thêm `shortage-logic`, `shopping-from-plan`, `missing-sheet`). Chưa mở máy; mã chưa kiểm: K3-21 đến K3-25.
- **Lệch hi-fi/đặc tả:** (1) hi-fi không vẽ bước chọn khoảng ngày (A1 chỉ có nút) nên thêm sheet "Chọn khoảng ngày" hai ô dd/MM/yyyy; (2) E03 không biết đơn vị tủ nên chữ là "Chưa xác định được lượng thiếu (đơn vị không quy đổi được)"; (3) chi tiết công thức: nút "Thêm phần thiếu…" là nút chính, "Thêm vào lịch" thành nút phụ xếp dọc (hi-fi xếp ngang kèm "Đã nấu", ẩn tới K4); (4) công thức không thiếu gì → toast MSG15, không mở sheet; (5) công thức mới tạo danh sách "Mua cho {tên công thức}" hôm nay.
- **Việc để K3.4:** lối vào chéo còn lại, rà `invalidateQueries`, báo Hiếu thay đổi Figma, chạy trên máy thật.

**02/12/2026 · K3.4 Nối và hoàn thiện (Orchestrator tự làm).**
- **Lối vào chéo rà lại:** "Thêm vào lịch" (chi tiết công thức → sheet UC18 · 03), "Thêm phần thiếu…" (chi tiết công thức → `MissingSheet`), "Tạo danh sách mua sắm" (tab Kế hoạch → `shopping-from-plan`) đều đã nối từ K3.1–K3.3. Trang chủ **không** có thẻ lịch/công thức trong hi-fi nên không thêm.
- **Rà `invalidateQueries`:** phát hiện các thao tác ghi ở tủ lạnh (cất mặt hàng vào tủ `stock-items`, thêm lô `pantry-add`, sửa lô `lot-edit`, dùng/bỏ đi `LotActions`) chưa làm mới đối chiếu nguyên liệu (`['recipe']`, dùng chung với đối chiếu của lịch) và thẻ Trang chủ (`['expiring']`) → đã thêm hai khóa vào cả bốn chỗ. Đã đủ: tạo/xóa/sửa công thức làm mới `recipes`, `recipe`, `meals`, `food-directory`; thao tác lịch làm mới `meals`; thêm phần thiếu làm mới `shopping-lists`, `shopping-list`.
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest` 59 suites/483 tests pass. Chưa có test riêng cho các khóa làm mới mới (chưa kiểm trên máy: sau khi cất đồ vào tủ, mở lại chi tiết công thức thấy chip Đủ/Thiếu đổi ngay).
- **Còn lại của K3:** chạy K3-04 đến K3-25 trên máy thật; chưa báo Hiếu (chủ UC15–UC18) về các thay đổi Figma ngày 01/12/2026; nút "Đã nấu" và thẻ "Gợi ý cho bạn" thuộc K4.

---

## 5. Kế hoạch và nhật kí triển khai K4

Lập 02/12/2026 (chưa bắt đầu dựng). K4 = **gợi ý món từ thực phẩm sẵn có (UC18, tầng 1) và xác nhận đã nấu kèm trừ kho (UC19, tầng 1)**, đồng thời **bật lại** hai thứ K3 đã ẩn: nút "Đã nấu" (chi tiết công thức UC16, thẻ món ở chế độ ngày UC17) và thẻ "Gợi ý cho bạn" (sheet UC17 · A2, đang báo "Sắp có"). Nguồn: đặc tả (`chapters/c2/pr-ke-hoach.tex` UC18 và UC19, mục `ssec:nv05` về công thức điểm, BR12, BR14–BR16, BR18, BR19, MSG10, MSG31, MSG35), backend (`backend/api/openapi.json`: M05, M06; `internal/modules/planning`), hi-fi Figma file `RlD7y6O8bkxfVWAnRNlSQ6` trang UC18 `227:106` và UC19 `227:107`. Quy ước chung như K3: mỗi pha `tsc` và `jest`, một commit local, cập nhật bảng tester (nhóm K4) và nhật kí; nạp skill `figma-design-to-code` và gọi `get_design_context` cho từng màn chính trước khi viết mã.

### Phạm vi và nguồn thiết kế

| Nhóm | Màn Figma (id) | Ngoại lệ |
|---|---|---|
| UC18 gợi ý món (7 màn) | 02 Danh sách món gợi ý `2345:15059` (thẻ món: tên, "Đủ nguyên liệu"/"Thiếu k nguyên liệu", thời gian nấu, chip hổ phách "{tên} · Còn n ngày", "Thêm vào lịch", "Xem công thức"); 01 Bộ lọc `2345:15203` (sheet: bữa, khẩu phần, "Áp dụng"); 03 Thêm vào lịch `2345:15380` (**đã dựng ở K3.1**, `AddToPlanSheet`) | E01a/E01b `2626:2313`/`2345:15578` tủ trống (không gian Cá nhân): banner chữ giao diện + "Công thức mẫu phổ biến"; E02a/E02b `2626:2347`/`2345:15692` không món nào đạt ngưỡng: banner MSG31 + ba món R cao nhất + "Thêm phần thiếu vào danh sách" (→ UC10 · B2, `MissingSheet` đã có). E01a và E02a chỉ là màn minh họa nguồn rẽ (trạng thái đang tải), không dựng riêng |
| UC19 xác nhận đã nấu (8 màn) | 01 Chọn món "Đã nấu" `2260:1851` (chế độ ngày UC17, thẻ món Dự kiến có nút "Đã nấu"); 02 Xem trước trừ kho `2260:2142` (sheet từ 01: khẩu phần thực tế, mỗi nguyên liệu liệt kê lô theo FEFO và lượng trừ, sửa được lượng thực dùng, "Xác nhận", "Bỏ qua trừ kho"); 03 Món đã nấu (khóa) `2260:2264` | E01 `2261:2207` thiếu tồn kho và lô đã hết hạn (dòng "Thiếu 0,2 kg – không có trong tủ", chỉ còn lô hết hạn thì phải tích chọn rõ, "Bỏ qua" dòng thiếu, "Bổ sung tồn kho" → UC11 · B2); E01b `2261:2311` phần thiếu dùng nguồn ngoài tủ ("Hoàn tác"); E02 `2261:2370` bỏ qua trừ kho (thẻ món ghi "Không trừ kho", toast chỉ MSG10); E03 `2261:2461` tồn kho vừa thay đổi (MSG35, "Tải lại bảng xem trước"); E04 `2261:2502` đã nấu trên thiết bị khác (chữ giao diện, không hiện người nấu và giờ nấu) |

Điểm vào theo hi-fi: UC18 từ UC17 · A2 (thẻ Gợi ý), UC12 · B2 (Sắp hết hạn) và "Trang chủ"; UC19 từ thẻ món ở UC17 · B1 và nút "Đã nấu" ở UC16 · 01.

### Hợp đồng API dùng

- **M05** `GET /spaces/{sid}/recipe-suggestions?date&mealSlot&servings&limit` → `{ items: [{ recipe, score, r, e, f, missing: [{foodId, name, daysLeft?}], expiringUsed: [{foodId, name, daysLeft}] }], meta: { fallback: none | empty_pantry | below_threshold, theta } }`. `fallback` quyết định màn thường, E01 (tủ trống, công thức mẫu phổ biến) hay E02 (MSG31 + 3 món R cao nhất). Kết quả được máy chủ lưu đệm 10 phút hoặc đến khi tồn kho đổi (BR19); phía app cần làm mới sau mỗi thao tác ghi ở tủ (khóa mới `['suggestions']` thêm vào danh sách khóa tủ lạnh đã sửa ở K3.4).
- **M06 xem trước** `GET /spaces/{sid}/meals/{mealId}/cook-preview?servings` → `{ meal, servings, lines: [{ foodId, name, unitId, dimension, optional, requiredQuantity, shortQuantity, deductions: [{lotId, expiresOn, quantity}], expiredLots: [{lotId, expiresOn, quantity}] }] }`; lượng tính theo **đơn vị cơ sở** (g/ml/cái) của dòng, nguyên liệu tùy chọn không tự trừ và `shortQuantity` = 0. Đổi khẩu phần thì gọi lại với `servings` mới.
- **M06 xác nhận** `POST /spaces/{sid}/meals/{mealId}/cook` body `{ servings?, skipStock?, lines?: [{foodId, unitId, quantity, lotId? | lotIds?, allowExpired?}] }` → `{ meal, deductions: [{foodId, lotId, unitId, dimension, quantity}], skippedStock, alreadyCooked, cookedAt?, cookedBy? }`. `quantity: 0` = nguyên liệu lấy ngoài tủ (không tạo biến động; dùng cho E01b); `skipStock: true` = "Bỏ qua trừ kho" (E02); `allowExpired: true` kèm lô cụ thể = người dùng tích chọn dùng lô hết hạn (E01, BR15); `alreadyCooked: true` = E04: hiển thị trạng thái đã lưu, không tính là lỗi, không trừ lần hai. Gửi kèm `Idempotency-Key` (kiểm chứng ở K4.0).
- Dùng lại: R03 (`fetchRecipe`, đối chiếu nguyên liệu), `AddToPlanSheet` (UC18 · 03), `MissingSheet` (UC10 · B2), `ingredientViews`/`formatQuantity`/`unitName`/quy đổi về đơn vị hiển thị như `fridge.ts` đã làm cho lô, `defaultServings` + `useSpaceDetail` (khẩu phần mặc định = số thành viên), `Dialog`/`Toast`/`BottomSheet`/`StatusChip`/`Stepper`, `isCookable` (`plan.ts`), `useInvalidatePlan`, danh sách khóa làm mới tủ (K3.4).
- Quy tắc cần đối chiếu: BR19 (R ≥ θ, S = 0,6R + 0,3E + 0,1F, tối đa 10 món, bộ lọc bữa theo `mealSlot` công thức), BR12 (chip "Còn n ngày"), BR15 (FEFO, lô hết hạn không tự trừ), BR14 (một giao dịch, lô về 0 thành Đã dùng hết), BR16, BR18 (món Đã nấu bị khóa). Chữ MSG10, MSG31 và MSG35 lấy nguyên văn Phụ lục C; các câu E01 (UC18), E01b/E04 (UC19) là chữ giao diện lấy nguyên từ hi-fi.

### Điểm mở đã chốt (02/12/2026, người thực hiện)

1. **Lối vào UC18: nối cả ba chỗ** — thẻ "Gợi ý cho bạn" ở UC17 · A2 (thay "Sắp có", làm thẻ mặc định như hi-fi), nút "Gợi ý món" ở màn Sắp hết hạn (UC12 · B2), và **thêm lối vào ở Trang chủ** (thẻ/nút dưới ô tìm kiếm; hi-fi Trang chủ chưa vẽ nên đây là lệch có chủ ý, ghi vào "Lệch" khi dựng và báo Mạnh/Hiếu).
2. **Cách làm việc: Orchestrator tự làm hết** (không giao Worker), như K3.

### Chia pha

Mỗi pha kết thúc bằng `npx tsc --noEmit`, `npx jest`, một commit local, cập nhật bảng tester và nhật kí.

1. **K4.0 · Nền (một mạch, không giao diện).** Kiểu và hàm API M05, M06 xem trước, M06 xác nhận trong `features/plan/suggestions.ts` và `features/plan/cook.ts` (mẫu như `plan.ts`), hook `useSuggestions` (khóa `['suggestions', spaceId, date, slot, servings]`, thêm `['suggestions']` vào mọi danh sách khóa làm mới sau thao tác ghi ở tủ và lịch), `useCookPreview`; logic thuần có test: mô hình thẻ gợi ý (nhãn Đủ/Thiếu k, chip hạn, thời gian nấu), chọn nhánh theo `meta.fallback`, nháp dòng xem trước (đổi đơn vị cơ sở ↔ đơn vị hiển thị, lượng thực dùng sửa được, dòng thiếu, dòng chỉ còn lô hết hạn cần tích chọn, dòng bỏ qua → `quantity: 0`), dựng body POST, phân loại kết quả (xong / `alreadyCooked` / 409 MSG35). **Thăm dò backend thật** bằng script ngoài dự án (tài khoản Hiếu, dữ liệu seed theo ngày hiện tại; **khôi phục sau khi thử**, nhất là tồn kho và trạng thái món): hình dạng thật của M05 ở ba nhánh `fallback`; M06 với món công thức có nguyên liệu kg/g/quả, khi đổi `servings`; hành vi POST khi **không gửi `lines`**, khi gửi `lines` sửa lượng, `lotIds` và `allowExpired`; mã lỗi khi thiếu tồn kho và khi tồn kho đổi (409 hay 400); `Idempotency-Key`; cửa sổ ngày M01 để liệt kê món Dự kiến của một công thức (cho nút "Đã nấu" ở chi tiết công thức); phát hiện nào lệch giả định thì ghi vào nhật kí.
2. **K4.1 · UC18 gợi ý món.** Màn `app/recipe-suggestions` (02): danh sách thẻ theo điểm giảm dần, nút lọc mở sheet 01 (bữa, khẩu phần, "Áp dụng"), "Thêm vào lịch" → `AddToPlanSheet`, "Xem công thức" → chi tiết công thức, trạng thái E01 (tủ trống: banner và "Công thức mẫu phổ biến"), E02 (MSG31, ba món R cao nhất, "Thêm phần thiếu vào danh sách" → `MissingSheet`), mất kết nối (MSG33), đang tải. Thẻ "Gợi ý cho bạn" của `AddMealSheet` (UC17 · A2) dùng cùng dữ liệu theo đúng ngày và bữa của ô đang thêm và thành thẻ mặc định. Lối vào ở Sắp hết hạn và Trang chủ.
3. **K4.2 · UC19 xác nhận đã nấu.** Sheet toàn chiều cao `CookSheet` (02, mở từ nút "Đã nấu"): khẩu phần thực tế (mặc định bằng khẩu phần dự kiến, tối đa 20), mỗi nguyên liệu một khối liệt kê lô theo FEFO với lượng trừ và ô lượng thực dùng, "Xác nhận", "Bỏ qua trừ kho" (E02, có hộp xác nhận nếu hi-fi/đặc tả đòi), dòng thiếu kèm "Bỏ qua" (E01b, hoàn tác được) và "Bổ sung tồn kho" (→ UC11 · B2 rồi quay lại xem trước), lô chỉ còn quá hạn cần tích chọn rõ (E01), 409 → dialog "Dữ liệu đã thay đổi" + "Tải lại bảng xem trước" (E03), `alreadyCooked` → E04, mất kết nối giữ nguyên bảng (MSG33). Sau xác nhận: làm mới lịch, tủ, đối chiếu công thức, thẻ sắp hết hạn; toast MSG10; món chuyển Đã nấu và khóa (03); món bỏ qua trừ kho hiện chip "Không trừ kho".
4. **K4.3 · Nối — ĐÃ XONG 02/12/2026 (xem nhật kí).** Bật nút "Đã nấu" ở `MealCard` (món Dự kiến, hôm nay hoặc đã qua, có công thức) và ở chi tiết công thức UC16 (phải chọn một món Dự kiến dùng công thức đó, hôm nay hoặc đã qua, như đặc tả; không có thì vô hiệu và nêu lý do), nút "Đã nấu" ở thanh thao tác thay phần mờ của hi-fi; hoàn thiện lối vào Trang chủ; bỏ thẻ "Sắp có"; rà `invalidateQueries` cho khóa mới (`suggestions`, `meals`, tủ, `recipe`, `expiring`, và khóa báo cáo K5 khi có).
5. **K4.4 · Hoàn thiện và kiểm trên máy.** Thêm mã K4-xx vào bảng tester (mỗi pha thêm ngay), chạy trên Android thật các luồng chính (gợi ý → thêm vào lịch; đã nấu có trừ FEFO; bỏ qua trừ kho; thiếu tồn kho), cập nhật mục "Trạng thái" và nhật kí bên dưới, báo Hiếu về các lệch/thay đổi Figma nếu có.

Phụ thuộc: K4.0 → (K4.1, K4.2 độc lập nhau về tệp, nhưng làm tuần tự) → K4.3 → K4.4. K4.2 lớn nhất (khoảng 8 màn, logic lô phức tạp).

### Rủi ro cần để ý

- Lượng trong xem trước M06 theo **đơn vị cơ sở** còn hi-fi hiển thị theo đơn vị người dùng (kg, bó…): cần hàm quy đổi hai chiều, làm tròn không làm lệch tổng trừ; công thức nguyên liệu **khác nhóm đơn vị** với tủ (E01 của UC16) trong xem trước.
- Sửa lượng thực dùng rồi gửi `lines`: phải xác nhận `quantity` là đơn vị gì (đơn vị của dòng hay cơ sở) và `lotIds` có bắt buộc cùng `quantity` hay không; sai chỗ này gây trừ sai kho (hậu quả thật), nên thử kỹ ở K4.0 và có test cho hàm dựng body.
- Trừ kho là thao tác ghi thật, khó hoàn tác: thử trên máy phải dùng dữ liệu seed và khôi phục (chạy lại `npm run seed`), ghi vào nhật kí món/lô đã đổi.
- Ngày hi-fi cố định 08/12/2025, seed tính theo hôm nay: "hôm nay hoặc đã qua" và chip "Còn n ngày" phải kiểm theo ngày hiện tại.
- Bộ nhớ đệm gợi ý 10 phút: cần làm mới ngay sau thao tác ghi tủ lạnh và lịch, tránh gợi ý cũ; thẻ A2 và màn 02 dùng chung khóa để không gọi lặp.
- `meta.fallback` có thể trả kết hợp lạ (ví dụ `empty_pantry` ở không gian nhóm): màn phải rơi về nhánh an toàn thay vì lỗi trống.
- Không có API trả người nấu và giờ nấu (E04, thẻ Đã nấu không hiện người nấu).

### Nhật kí triển khai K4

**02/12/2026 · K4.0 Nền (Orchestrator tự làm, chưa có giao diện).**
- **Đã dựng:** `features/plan/suggestions.ts` (M05, nhánh `meta.fallback`, nhãn Đủ/Thiếu k, dòng phụ, chip "Tên · Còn n ngày", MSG31, chữ tủ trống, nhận lỗi khẩu phần), `features/plan/cook.ts` (M06 xem trước và xác nhận, nháp bảng xem trước đổi đơn vị cơ sở ↔ đơn vị công thức, `lineIssue` cho thiếu tồn kho và chỉ còn lô hết hạn, `buildCookBody`, phân loại lỗi), hook `useSuggestions` và `useCookPreview` trong `plan/queries.ts`; khóa `['suggestions']` thêm vào mọi chỗ làm mới tủ lạnh, công thức và lịch.
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest` 61 suites/500 tests pass (thêm `suggestions-logic`, `cook-logic`: 17 test).
- **Thăm dò backend thật** (script ngoài dự án, `/private/tmp/.../scratchpad`, tài khoản Hiếu): đọc-only trên nhóm Gia đình; mọi thao tác ghi làm trong **không gian Cá nhân của Hiếu** bằng thực phẩm dùng chung rồi dọn (tiêu hết lô bằng P05, xóa món Dự kiến và công thức thử). **Còn sót trên DB dev:** 8 món "Thử nấu K4" ở trạng thái Đã nấu (không xóa được món đã nấu) ngày 30/11 trong Cá nhân, và vài dòng nhật ký tiêu thụ; Cá nhân hiện không còn lô nên các kịch bản tủ trống của K2-19 vẫn dùng được, nhưng lịch Cá nhân hôm nay có 8 món Đã nấu. Chạy lại `npm run seed` không dọn được phần này. Nhóm Gia đình chưa bị đổi (hai món Dự kiến của seed vẫn ở ngày 29/11, "Bánh mì" đã Đã nấu từ lần thử trước).
- **Phát hiện từ backend thật (ảnh hưởng K4.1–K4.3):**
  1. **M05 bỏ `daysLeft` khi bằng 0** (thực phẩm hết hạn hôm nay) → coi thiếu là 0, chip "Hết hạn hôm nay".
  2. **M05 không trả "công thức mẫu phổ biến" khi tủ trống**: `fallback: empty_pantry` kèm `items: []` → E01 phải tự lấy công thức mẫu bằng R01 `source=template`. Lọc `mealSlot` làm `below_threshold` chỉ còn các món đúng bữa (có thể chỉ 1 món, không đủ 3). `servings` lớn làm lượng không biểu diễn chính xác → 400 mã 2002 "Không biểu diễn chính xác lượng nguyên liệu" (ví dụ 20).
  3. **M06 xem trước**: lượng theo đơn vị cơ sở (g/ml/cái), mỗi dòng có `deductions` (lô chưa hết hạn theo FEFO, đã trừ đúng 400 + 100 g qua hai lô) và `expiredLots` (lượng khả dụng ở lô hết hạn, không tự trừ), `shortQuantity` > 0 khi thiếu (và `deductions` chỉ phần có trong tủ). Món **trong tương lai** trả 422 mã 4004 "Không xác nhận nấu món trong tương lai" (cả xem trước lẫn POST); món **đã nấu** trả 422 mã 4004 "Món đã nấu" khi xem trước (không phân biệt được hai lỗi theo mã, chỉ theo ngày món). Đổi `servings` ở xem trước nhân lượng đúng.
  4. **M06 POST**: bắt buộc `If-Match` là `version` của món (thiếu → 400 mã 2002, sai → 409). Phản hồi có `meal` (có `cookedAt`, `cookedBy`, `skippedStock`), `deductions` (theo cơ sở), `alreadyCooked`. **Gửi lại cùng `Idempotency-Key` trả đúng phản hồi cũ**; khóa mới trên món đã nấu trả `alreadyCooked: true` kèm `deductions` đã lưu (không trừ lần hai, bất kể `If-Match`). Không có `lines` → backend trừ FEFO đúng lượng công thức; **có `lines` thì chỉ trừ các thực phẩm có dòng** (thực phẩm không có dòng không bị trừ); mỗi thực phẩm **một dòng** (hai dòng cùng thực phẩm → 400 mã 2002 "Dòng trừ kho không hợp lệ", nên không sửa riêng từng lô được); `unitId` của dòng là bất kỳ đơn vị cùng nhóm (đã thử kg và g, tự quy đổi); `quantity: 0` = lấy ngoài tủ, không trừ; `lotId`/`lotIds` giới hạn lô và vẫn FEFO trong tập lô đã chọn; **trừ lô hết hạn chỉ cần chỉ định `lotIds`, `allowExpired` không bắt buộc** (backend không tự chặn, nên app phải bắt người dùng tích chọn theo BR15); `allowExpired` đơn lẻ không kéo lô hết hạn vào FEFO. **Thiếu tồn kho hoặc lượng vượt tồn → 409 mã 4002 "Dữ liệu đã thay đổi"** kèm `current` (tồn hiện có theo lô cơ sở), cùng mã với xung đột phiên bản: app phải tự chặn thiếu tồn kho từ xem trước (E01) còn 409 coi là E03. `skipStock: true` (kể cả kèm `lines`) → món Đã nấu, `deductions` rỗng, `skippedStock: true`. Món đã nấu **có** `cookedBy` và `cookedAt` (khác ghi chú cũ "Meal không lưu"); hi-fi vẫn không hiện, giữ nguyên.
- **Quyết định thiết kế (cho K4.2):** hi-fi UC19 · 02 vẽ ô lượng trừ riêng cho từng lô, nhưng backend chỉ nhận một lượng cho mỗi thực phẩm → UI dùng **một ô "Lượng thực dùng" cho mỗi nguyên liệu**, các lô liệt kê chỉ đọc (lệch hi-fi, ghi vào "Lệch" khi dựng). Đơn vị hiển thị là đơn vị của nguyên liệu trong công thức (lấy từ R03), gửi lên bằng đơn vị cơ sở để tránh làm tròn.
- **Còn mở:** các mã K4-01 đến K4-03 ở bảng tester.

**02/12/2026 · K4.1 UC18 gợi ý món (Orchestrator tự làm; chưa chạy trên máy).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho UC18 · 02 (`2345:15059`) và E02b (`2345:15692`); đọc chữ các màn 01, E01b, E02b bằng `use_figma`. Tải SVG nguồn của nút lọc (`filter`, 40×40) vào `Icon.tsx`; banner cảnh báo dùng icon `alert` có sẵn (đường nét khớp với asset Figma, đã so) với tông Amber.
- **Đã dựng:** `app/recipe-suggestions` (02: tiêu đề, nút lọc, nhãn bộ lọc đang áp dụng, thẻ món, nhánh E01 tủ trống kèm "Thêm thực phẩm" và "Công thức mẫu phổ biến" lấy từ `useRecipes('template')`, nhánh E02 MSG31 kèm "Thêm phần thiếu vào danh sách" mở `MissingSheet`, mất kết nối, khẩu phần không tính được); `features/plan/SuggestionCard`, `SuggestionFilterSheet` (01: Tất cả/Sáng/Trưa/Tối và bộ tăng giảm khẩu phần); `Banner` thêm tông `warning`; thẻ **Gợi ý cho bạn** của `AddMealSheet` (UC17 · A2) dùng dữ liệu M05 theo đúng ngày và bữa của ô và thành **thẻ mặc định**; lối vào: thẻ "Gợi ý món ăn" ở Trang chủ (`HomeSuggestionCard`) và nút "Gợi ý món từ thực phẩm sẵn có" ở cuối màn Sắp hết hạn. "Thêm vào lịch" dùng lại `AddToPlanSheet` (UC18 · 03), "Xem công thức" mở `recipe-detail`.
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest` 62 suites/510 tests pass (thêm `recipe-suggestions`; `add-meal-sheet` cập nhật theo thẻ mặc định mới). Chưa mở máy; mã chưa kiểm: K4-04 đến K4-09.
- **Lệch hi-fi/đặc tả:** (1) Trang chủ và nút ở Sắp hết hạn là lối vào **thêm theo quyết định 02/12/2026**, hi-fi chưa vẽ (báo Mạnh/Hiếu); (2) dòng phụ của thẻ ở E02b hi-fi ghi "Có trứng gà" nhưng M05 không trả thực phẩm đang có, nên chỉ hiện thời gian nấu (và "Dùng …" khi có thực phẩm sắp hết hạn); (3) "Công thức mẫu phổ biến" lấy theo thứ tự R01, tối đa 5 món, dòng phụ là thời gian và tối đa ba tên nguyên liệu; (4) màn 02 mở từ ô bữa nhận `date` và `mealSlot` làm bộ lọc ban đầu nhưng chưa có nút nào dùng (A2 dùng thẻ Gợi ý ngay trong sheet); (5) trong sheet A2 nhãn chỉ "Thiếu k nguyên liệu" (kèm tên khi ở nhánh MSG31), không có chip thực phẩm sắp hết hạn; (6) ảnh món trong thẻ gợi ý lấy `imageObjectId` của công thức (có thể là ảnh riêng tư URL ký, giống thẻ công thức).
- **Việc để K4.2:** sheet xem trước trừ kho UC19 và các ngoại lệ.

**02/12/2026 · K4.2 UC19 xác nhận đã nấu (Orchestrator tự làm; chưa chạy trên máy).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho UC19 · 02 (`2260:2142`) và E01 (`2261:2207`); chữ E01b, E02, E03, E04, 03 đã đọc ở K4 (lập kế hoạch). Hi-fi vẽ UC19 · 02 là **màn đầy đủ** (nút đóng X ở header), không phải sheet → làm route `app/cook` (tham số `mealId`, tùy chọn `servings`); dùng icon `clear` có sẵn cho nút đóng, `alert` cho khối thiếu.
- **Đã dựng:** `app/cook.tsx` (bảng xem trước: khẩu phần thực tế bằng `Stepper` gọi lại xem trước, mỗi nguyên liệu một khối với ô "Lượng thực dùng" và các lô theo FEFO ước tính "trừ 0,4 kg", Còn n ngày hổ phách khi ≤ 3 ngày, khối hổ phách thiếu tồn kho với "Bỏ qua" và "Bổ sung tồn kho" → `/pantry-add`, trạng thái "dùng nguồn ngoài tủ" kèm "Hoàn tác", lô hết hạn có ô tích và chú thích đỏ, nguyên liệu tùy chọn có ô tích, "Xác nhận", "Bỏ qua trừ kho", dialog MSG35 "Tải lại bảng xem trước", E04 bằng toast rồi đóng màn, MSG33 giữ nguyên bảng); bổ sung `features/plan/cook.ts` (`allocateLots`, `lotExpiryNote`, `cookSubtitle`, `COOK_INVALIDATE_KEYS`, `isAlreadyCookedPreview` nhận biết bằng chữ "đã nấu" vì món tương lai cũng 422 mã 4004). Khóa idempotency tạo một lần cho mỗi lần sửa bảng và dùng lại khi thử lại sau mất mạng.
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest` 63 suites/525 tests pass (thêm `cook-screen`, mở rộng `cook-logic`). Chưa mở máy; mã chưa kiểm: K4-10 đến K4-16.
- **Lệch hi-fi/đặc tả:** (1) hi-fi vẽ ô "trừ …" riêng cho từng lô; backend chỉ nhận một lượng cho mỗi thực phẩm nên app dùng **một ô "Lượng thực dùng" cho mỗi nguyên liệu** và các lô chỉ đọc, ước tính theo FEFO (đã chốt ở K4.0); (2) "Xác nhận" luôn bấm được, khi còn thiếu/lô hết hạn chưa xử lý thì báo bằng banner (chữ giao diện) thay vì khóa nút (hi-fi không vẽ trạng thái khóa); (3) không có hộp xác nhận trước khi "Xác nhận" hay "Bỏ qua trừ kho" (đúng hi-fi, nhưng thao tác khó hoàn tác); (4) ngưỡng hổ phách "Còn ≤ 3 ngày" là hằng số (không có API trả ngưỡng nhắc N cho màn này; N mặc định 3); (5) "Bổ sung tồn kho" mở `/pantry-add` (UC11 · B) chứ chưa điền sẵn thực phẩm thiếu; quay lại màn thì xem trước tự tải lại; (6) chưa có lối vào bấm được (nút "Đã nấu" nối ở K4.3), hiện mở bằng deep link.
- **Việc để K4.3:** nút "Đã nấu" ở `MealCard` và chi tiết công thức, thẻ món ghi "Đã trừ kho/Không trừ kho", rà làm mới.

**02/12/2026 · K4.3 Nối nút "Đã nấu" (Orchestrator tự làm; chưa chạy trên máy).**
- **Đã làm:** `MealCard` có nút "Đã nấu" (thứ ba sau Sửa, Xóa) khi `onCook` được truyền; `PlanTab` truyền khi món Dự kiến, có công thức và `isCookable` (hôm nay hoặc đã qua) → mở `/cook`; chi tiết công thức (UC16 · 01) có hàng hai nút "Thêm vào lịch" và "Đã nấu" như hi-fi (nút "Đã nấu" mờ khi không có món nấu được kèm câu hướng dẫn); một món nấu được thì mở thẳng `/cook`, nhiều món thì `ChoiceSheet` "Chọn món đã nấu"; `cookableMeals` (món Dự kiến của công thức, hôm nay hoặc đã qua, mới nhất trước) trong `plan.ts`. Truy vấn lịch ở chi tiết công thức mở rộng thành −28 đến +28 ngày quanh hôm nay (vẫn dùng đếm "N món dự kiến" khi xóa).
- **Rà `invalidateQueries`:** `COOK_INVALIDATE_KEYS` (lịch, xem trước, gợi ý, đối chiếu công thức, các khóa tủ lạnh, thẻ sắp hết hạn) làm mới sau xác nhận nấu; màn xác nhận tự tải lại xem trước khi quay về từ "Bổ sung tồn kho". Khóa báo cáo (K5) sẽ thêm khi dựng UC21. Thẻ món Đã nấu đã hiện "Đã trừ kho"/"Không trừ kho" từ K3.2 (đọc `skippedStock`).
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest` 63 suites/530 tests pass (thêm kịch bản "Đã nấu" ở `plan-tab`, `recipe-detail`, `plan-logic`). Chưa mở máy; mã chưa kiểm: K4-17 đến K4-19.
- **Lệch:** (1) ghi chú K3 nói nút "Đã nấu" ở chi tiết công thức "ẩn" nay đã bật; (2) không có nút "Đã nấu" ở lưới tuần (chạm ô sang chế độ ngày như trước), đúng hi-fi UC19 · 01 chỉ vẽ chế độ ngày; (3) món lập lịch cách đây hơn 28 ngày không hiện ở nút "Đã nấu" của chi tiết công thức (có thể nấu từ lịch ngày).
- **Còn lại của K4:** K4.4 chạy trên máy thật (K4-04 đến K4-19) và hoàn thiện; báo Hiếu/Mạnh về lệch hi-fi (lối vào Trang chủ và Sắp hết hạn cho UC18; một ô lượng mỗi nguyên liệu ở UC19).

**30/11/2026 (ngày hệ thống) · K4.4 Kiểm trên Android thật (SM-G610F, backend local, Metro khởi động lại để nhận route mới).**
- **Cách làm:** `adb` ở `~/Library/Android/sdk/platform-tools` (không có trong PATH của shell, xem `docs/frontend/dev-environment.md`); `adb reverse` 8082/58080/59000; dữ liệu thử dựng bằng script ngoài dự án ở **không gian Cá nhân của Hiếu** (2 công thức "Thử K4 …", lô Cà chua/Trứng gà/Đậu phụ hết hạn, 3 món hôm nay); mở màn bằng deep link `dichothongminh://cook?mealId=…`, `recipe-detail?id=…`, `recipe-suggestions`.
- **Đã kiểm đạt:** K4-04 (danh sách gợi ý nhóm Gia đình đúng bố cục hi-fi), K4-05 (bộ lọc Tối + khẩu phần 4 → nhãn "Bữa tối · 4 khẩu phần"), K4-07 (MSG31 với món "Thịt kho" "Thiếu 1 nguyên liệu: Nước mắm"), K4-10 (nấu mặc định: toast MSG10, thẻ Đã nấu, tủ trừ đúng FEFO 400 + 100 g và trứng, lô về 0 biến mất), K4-12 (thiếu tồn kho: khối hổ phách, banner "chưa xử lý" khi bấm Xác nhận sớm, "Bỏ qua" rồi "Hoàn tác", sau đó xác nhận trừ đúng phần có trong tủ), K4-13 (chỉ còn lô hết hạn: phải tích, trừ đúng 0,5 bìa từ lô quá hạn, lô 2 → 1,5); cùng các phần đã ghi ở các dòng K4-06, K4-14, K4-15, K4-17, K4-18.
- **Lỗi tìm được và đã sửa:** (1) **`parseQuantity` không đọc lại được chữ do `formatQuantity` sinh ra khi từ 1.000 trở lên** ("1.000" bị coi là 3 chữ số thập phân): màn xác nhận hiện "trừ 0 g" và coi lượng mặc định là sai; đây là lỗi chung (cùng cặp hàm dùng ở `PurchaseSheet`, `LotActions`, form công thức, sao chép danh sách, thêm mặt hàng, đề xuất mua từ lịch) → sửa gốc ở `parseQuantity` (nhận dạng "1.250" và "1.250,5", từ chối "1.2500"), có test; (2) `MissingSheet` mở từ màn gợi ý hiện "Cần mua 30 · …" thiếu đơn vị vì tải xem trước khi danh mục chưa có → chờ danh mục; (3) dòng lô hết hạn hiện lượng "trừ 2 bìa" dù chỉ dùng 0,5 → hiện phần dự kiến thật (`allocateExpired`); (4) màn tủ trống để trống dưới "Công thức mẫu phổ biến" khi DB không có công thức mẫu → thêm câu "Chưa có công thức mẫu nào."; (5) câu hướng dẫn nút "Đã nấu" mờ quá dài làm thanh đáy che nội dung → rút gọn.
- **Chưa kiểm trên máy:** K4-01 (đơn vị bó/hộp), K4-02, K4-03 (E03 hai thiết bị), K4-08 (thẻ Gợi ý trong sheet UC17 · A2; thử chạm ô nhưng dòng điều hướng đã sai chỗ), K4-09, K4-11 (sửa lượng/khẩu phần và bàn phím), K4-16, K4-19; "Thêm vào lịch" từ thẻ gợi ý; "Xem công thức" từ thẻ gợi ý.
- **Dữ liệu thử còn sót (DB dev):** không gian Cá nhân của Hiếu có thêm ~20 món "Thử …" Đã nấu ngày 30/11 (không xóa được), 1 món Dự kiến "Thử K4c", 3 công thức "Thử K4 …"/"Thử K4b/c" đã xóa bớt (còn "Thử K4 trứng cà" và "Thử K4 đậu phụ"), lô Đậu phụ hết hạn 1,5 bìa; nhóm Gia đình không bị ghi. Seed nhóm Gia đình: món "Bánh mì" Đã nấu từ trước, hai món Dự kiến cũ ngày 29/11 chưa động tới.
- **Việc để làm tiếp:** hoàn tất các mã K4 chưa kiểm ở trên (cần người thao tác với hai thiết bị cho E03/E04 thật), báo Hiếu/Mạnh các lệch hi-fi của UC18/UC19, rồi sang K5.

**30/11/2026 · K4-03 và K4-15 (E03, E04) kiểm tương tác với người thực hiện: ĐẠT.** Một điện thoại thật (SM-G610F) và "thiết bị B" là script gọi API thật bằng cùng tài khoản. **E04:** điện thoại mở xem trước món Sáng; B xác nhận nấu (trừ 500 g cà chua, 2 trứng); bấm "Xác nhận" trên điện thoại → toast "Món này đã được xác nhận nấu – không trừ kho lần nữa." và đóng màn; tủ giữ nguyên 0,5 kg cà chua, 2 trứng (không trừ lần hai). **E03:** điện thoại mở xem trước món Trưa; B dùng 0,45 kg cà chua (còn 0,05 kg); bấm "Xác nhận" → hộp thoại "Dữ liệu đã thay đổi" kèm "Tải lại bảng xem trước"; bấm nút → bảng tải lại với khối hổ phách "Thiếu 450 g – không có trong tủ"; sau 409 tủ không bị trừ và món vẫn Dự kiến. Còn lại của K4: K4-01, K4-02, K4-08, K4-09, K4-11, K4-16, K4-19 và các dòng đã ghi "còn kiểm" ở K4-06, K4-14, K4-17, K4-18.

---

## 6. Kế hoạch và nhật kí triển khai K5

Lập 30/11/2026 (chưa bắt đầu dựng). K5 = **thống kê và báo cáo (UC21, tầng 1), xuất báo cáo (UC22, tầng 1) và hoàn thiện thông báo nhắc hạn trong app (UC14, tầng 2)**. Nguồn: đặc tả (`chapters/c2/pr-thong-ke.tex` UC21 và UC22, `pr-tu-lanh.tex` UC14, Phụ lục B, MSG25, MSG26, BR16, BR21, BR13, NFR12), backend (`backend/api/openapi.json`: B01–B05, A17, A18; `internal/modules/exports`, `notification`), hi-fi Figma file `RlD7y6O8bkxfVWAnRNlSQ6` trang UC21 `2281:2672`, UC22 `2281:2673`, UC14 `2281:4387`. Quy ước chung như K3/K4: nạp skill `figma-design-to-code` và gọi `get_design_context` cho từng màn chính; mỗi pha `tsc` và `jest`, một commit local, cập nhật bảng tester và nhật kí; kiểm trên máy theo "Phương pháp kiểm thử tương tác hỏi–đáp" ở trên (người thực hiện cầm điện thoại, agent dựng dữ liệu và kiểm chứng ở backend).

**Đã có từ pha trước (không làm lại):** P05/P06 dùng và bỏ lô (K2.6, nguồn dữ liệu cho báo cáo tiêu thụ/lãng phí); hộp thư A17/A18 (`app/inbox.tsx`, chuông và chấm đỏ ở `TabHeader`, K1 UC04); thẻ "Sắp hết hạn" và màn `expiring` (UC12 · B, K2); mục "Thống kê" trong menu avatar đã có nhưng **chưa nối** (AGENTS.md "Menu avatar").

### Phạm vi và nguồn thiết kế

| Nhóm | Màn Figma (id) | Ghi chú |
|---|---|---|
| UC21 thống kê (11 màn) | A1 Menu avatar `2310:1851`; A2 tab Mua sắm (tối giản) `2310:2096`; A3 tab Tiêu thụ `2310:2215`; B1 tab Lãng phí tháng này `2311:2101` (+ B1b đã cuộn `2311:2246`); B2 chọn khoảng tùy chọn (sheet) `2311:2380`; B3 lãng phí khoảng tùy chọn `2311:2634` | Mở từ avatar → "Thống kê"; ba tab Mua sắm/Tiêu thụ/Lãng phí; tab Mua sắm mặc định theo hi-fi A2 (tối giản: tổng chi tiêu, mặt hàng mua nhiều nhất, chi tiêu theo tuần, cơ cấu theo loại, mặt hàng thiếu đơn giá nêu riêng, **không có nút Xuất**); tab Tiêu thụ: chọn khoảng + loại thực phẩm, số bữa đã nấu, xu hướng theo ngày (chỉ nhóm khối lượng, BR16), cơ cấu theo loại, 10 thực phẩm nhiều nhất, "Xuất báo cáo" ở thanh dưới; tab Lãng phí: Tuần này/Tháng này/Tùy chọn (mặc định Tháng này), thẻ chỉ số kèm mức thay đổi so với kỳ trước, giá trị theo tuần, phân bổ theo lý do, "Bị bỏ nhiều nhất" kèm gợi ý giảm lượng mua, "Xuất báo cáo" |
| UC21 ngoại lệ | E01 `2313:2407` khoảng không hợp lệ (MSG25 "Khoảng thời gian không hợp lệ. Vui lòng chọn tối đa 12 tháng." dưới hai ô ngày, ô Từ ngày viền lỗi); E02 `2313:2602` không có dữ liệu (MSG26, thay thẻ/biểu đồ/danh sách); E03a/E03b `2627:3188`/`2313:2692` không có thực phẩm bị bỏ (thông điệp khích lệ, chữ giao diện; nút "Xuất báo cáo" **mờ**) | E03a chỉ là màn minh họa nguồn rẽ |
| UC22 xuất báo cáo (6 màn) | 01 Chọn định dạng (action sheet "PDF – có biểu đồ", "CSV – bảng dữ liệu", "Hủy") `2314:1849`; 01b Đang tạo tệp (toast "Đang tạo tệp PDF…") `2530:2157`; 02 bảng chia sẻ hệ điều hành `2314:2005` | Tên tệp `lang-phi_2025-12-01_2025-12-31` (loại + khoảng); tab Tiêu thụ `tieu-thu_…`; 202 → thăm dò B05 `pending → ready/failed`; rời màn thì backend gửi thông báo "Báo cáo đã sẵn sàng – Tệp báo cáo của bạn đã được tạo. Mở báo cáo để tải về." |
| UC22 ngoại lệ | E01 `2314:2184` kết xuất thất bại (câu lỗi chữ giao diện, "Thử lại" → 01b, "Đóng"); E02 `2314:2339` tệp có lô thiếu đơn giá (nội dung tệp, không phải màn app: dòng "chưa đủ thông tin giá", BR21); E03 `2314:2429` đóng bảng chia sẻ không lưu (không làm gì, xóa tệp tạm) | |
| UC14 nhắc hạn (3 màn) | 01 màn hình khóa – thông báo tổng hợp `2300:1847` (push, **chờ FCM**); 02 Trang chủ chuông có chấm đỏ `2300:1888`; 03 Hộp thư nhóm theo ngày `2300:2019` (chưa đọc: nền xanh nhạt + chấm xanh) | Chạm thông báo nhắc hạn → UC12 · B2 (`/expiring`); thông báo "Báo cáo đã sẵn sàng" cũng ở hộp thư; thông báo phân công chỉ gửi cho người được giao |

### Hợp đồng API dùng

- **B01/B02/B03** `GET /spaces/{sid}/reports/{spending|consumption|waste}?from&to&groupBy(day|week|month, mặc định day)` (B02 thêm `categoryId`, áp cả kỳ này và kỳ trước, số bữa đã nấu vẫn theo toàn kỳ) → `Report { type, from, to, groupBy, totalCost, quantities{mass|volume|count}, lots, unpricedLots, cookedMeals, wasteRate, empty, series[{period, totalCost, quantities}], topFoods[], reasons[], categories[]|null, previous: ReportSummary, change }`. `empty` quyết định MSG26 (E02/E03b); `unpricedLots` cho dòng "chưa đủ thông tin giá" (BR21); `previous` và `change` cho mức thay đổi so với kỳ trước. Khoảng quá 12 tháng bị từ chối (mã lỗi và chữ cần xác nhận ở K5.0).
- **B04** `POST /spaces/{sid}/reports/exports` body `{ reportType(spending|consumption|waste), from, to, format(pdf|csv), groupBy? }` → **202** `Export { exportId, status, expiresAt }`; **B05** `GET …/exports/{exportId}` → `status: pending | ready | failed`, `downloadUrl` (khi ready, URL ký tới S3: máy thật qua `adb reverse 59000`, iPhone qua `S3_PUBLIC_ENDPOINT` ở tệp override), `error` (khi failed). Backend gửi thông báo `Báo cáo đã sẵn sàng` khi xong.
- **A17/A18** đã dùng ở hộp thư; thêm điều hướng theo `type` (`expiry`, `assignment`, và loại của thông báo xuất báo cáo — xác nhận chuỗi `type` thật ở K5.0).
- Dùng lại: `SubHeader`, `SegmentedTabs`, `Pill`, `BottomSheet`, `Field`, `Banner`, `Dialog`, `Toast`, `StatusChip`, `colors` (có token Chart/Series), `formatVnd`, `formatDate`, `parseDate`, `todayVn`, `addDays`, `diffDays`, `useFoodDirectory`, `useCatalog`; Màu biểu đồ theo hi-fi: Rau củ = Chart/Series 2, Thực phẩm khác = Chart/Series 1.
- Quy tắc: BR21 (khoảng ≤ 12 tháng, lô thiếu đơn giá chỉ tính số lượng và nêu riêng), BR16 (không cộng lượng khác nhóm đại lượng; xu hướng tiêu thụ chỉ nhóm khối lượng), BR23 (quản trị viên không có thống kê), NFR04 (nhãn chữ cạnh màu), NFR12 (thông báo luôn có trong hộp thư dù đẩy lỗi). Chữ MSG25 và MSG26 lấy nguyên văn Phụ lục C; câu "Đang tạo tệp {PDF}…", lỗi xuất thất bại và thông điệp khích lệ là chữ giao diện từ hi-fi.

### Điểm mở đã chốt (30/11/2026, người thực hiện)

1. **Biểu đồ: tự vẽ bằng `react-native-svg`** (đã có sẵn; không thêm thư viện biểu đồ, không build lại dev client vì biểu đồ). Cần ba thành phần: cột theo tuần/ngày, đường xu hướng theo ngày, thanh cơ cấu (xếp chồng hoặc vòng); có nhãn chữ cho mọi mục (NFR04) và trạng thái rỗng. Kiểm tra màu/độ tương phản theo skill `dataviz` khi dựng.
2. **Xuất tệp: thêm `expo-file-system` và `expo-sharing`** (`npx expo install`): tải tệp từ `downloadUrl` về bộ nhớ tạm rồi mở bảng chia sẻ hệ điều hành với tệp thật (đúng UC22); **phải build lại dev client Android** (~13 phút armeabi-v7a, xem `../docs/frontend/dev-environment.md`) và ghi vào nhật ký môi trường; iOS làm khi cắm iPhone. Xóa tệp tạm sau khi chia sẻ (E03).

### Chia pha

Mỗi pha kết thúc bằng `npx tsc --noEmit`, `npx jest`, một commit local, cập nhật bảng tester (nhóm K5) và nhật kí.

1. **K5.0 · Nền (một mạch, chưa giao diện).** `features/reports/reports.ts` (kiểu và hàm B01–B05, B04 kèm `Idempotency-Key`, thăm dò B05 có chu kỳ và hạn chờ), `queries.ts` (khóa `['report', spaceId, type, from, to, groupBy, categoryId]`), logic thuần có test: khoảng "Tuần này/Tháng này/Tùy chọn" tính theo ngày hiện tại, kiểm tra BR21 (≤ 12 tháng, từ ≤ đến) và MSG25/MSG26, định dạng tiền (₫) và phần trăm và mức thay đổi (tăng/giảm/không đổi, kỳ trước bằng 0), nhãn tuần "T2 08/12", gộp nhóm đại lượng (kg/ml/cái, BR16), tên tệp theo loại và khoảng, trạng thái xuất. **Thăm dò backend thật** (script ngoài dự án, nhóm Gia đình đọc-only; dữ liệu ghi dùng không gian Cá nhân và khôi phục): hình dạng thật của `Report` ở ba loại (đơn vị của `wasteRate` 0–1 hay %, `change`, `series` theo `groupBy`, `topFoods`, `reasons`, `categories`), mã lỗi và chữ khi khoảng > 12 tháng hoặc từ > đến, `empty` khi không dữ liệu, dữ liệu seed hiện có đủ để vẽ chưa (nếu thiếu: script dựng lô và tiêu thụ/bỏ đi), B04/B05 ở `pdf` và `csv` (thời gian chờ thực tế, tải được `downloadUrl` qua `localhost:59000`, nội dung tệp có dòng "chưa đủ thông tin giá" khi thiếu giá), chuỗi `type` của các thông báo.
2. **K5.1 · Khung Thống kê, tab Lãng phí và chọn khoảng (UC21 · B).** Route `statistics` nối từ menu avatar "Thống kê"; ba tab; thanh chip Tuần này/Tháng này/Tùy chọn và sheet B2 (hai ô dd/MM/yyyy, MSG25 dưới ô, "Áp dụng"); thẻ chỉ số có mức thay đổi so với kỳ trước, biểu đồ cột giá trị theo tuần, phân bổ theo lý do, danh sách "Bị bỏ nhiều nhất" kèm gợi ý giảm lượng mua và dòng "chưa đủ thông tin giá" (B1b), E03b khi không có lô bị bỏ, mất kết nối MSG33; thành phần biểu đồ SVG dùng chung.
3. **K5.2 · Tab Tiêu thụ và Mua sắm (UC21 · A).** Tab Tiêu thụ: bộ lọc khoảng và loại thực phẩm (Rau củ, Thực phẩm khác, Tất cả), số bữa đã nấu, đường xu hướng theo ngày (chỉ nhóm khối lượng), cơ cấu theo loại, 10 thực phẩm nhiều nhất, E02 (MSG26); tab Mua sắm (tối giản): tổng chi tiêu, mặt hàng mua nhiều nhất, chi tiêu theo tuần, cơ cấu theo loại, mặt hàng thiếu đơn giá (BR21), không có nút Xuất.
4. **K5.3 · UC22 xuất báo cáo.** `expo install expo-file-system expo-sharing` rồi **build lại dev client Android**; action sheet 01 (PDF/CSV/Hủy), gửi B04, toast "Đang tạo tệp PDF…" (01b), thăm dò B05, tải tệp về bộ nhớ tạm với tên `lang-phi_từ_đến`/`tieu-thu_…`, mở bảng chia sẻ (02), E01 (failed: câu lỗi + "Thử lại" dùng khóa idempotency mới + "Đóng", không để tệp dở dang), E03 (đóng không lưu: xóa tệp tạm, giữ nguyên màn), rời màn khi đang tạo thì dựa thông báo "Báo cáo đã sẵn sàng" (bước dưới nối sang tải về), nút "Xuất báo cáo" mờ khi `empty` (E03b/E02); quyền/lỗi khi ghi tệp.
5. **K5.4 · UC14 trong app và nối.** Hộp thư: nhóm theo ngày, chưa đọc nền xanh nhạt và chấm xanh (so với `inbox.tsx` hiện có, chỉnh theo hi-fi UC14 · 03), chạm thông báo `expiry` → `/expiring` và đánh dấu đã đọc, chạm thông báo xuất báo cáo → màn Thống kê (hoặc tải lại tệp nếu còn hiệu lực `expiresAt`), thông báo phân công → danh sách mua sắm liên quan; làm mới chuông sau khi đọc; viết sẵn mã đăng ký thiết bị A14/A15 và xử lý nhấn thông báo đẩy nhưng **chưa bật** (chờ Firebase/Apple, ghi "chưa kiểm chứng" như đã chốt); thêm khóa báo cáo (`['report']`) vào danh sách làm mới sau dùng/bỏ lô (`LotActions`) và xác nhận nấu (`COOK_INVALIDATE_KEYS`); rà `invalidateQueries`.
6. **K5.5 · Kiểm trên máy và hoàn thiện.** Dựng dữ liệu bằng script (lô đã bỏ có/không giá, nhiều lý do, nhiều tuần, lô thiếu đơn giá, bữa đã nấu), chạy các luồng chính bằng phương pháp hỏi–đáp (đặc biệt xuất báo cáo bất đồng bộ, rời màn rồi nhận thông báo, thất bại xuất và thử lại), thêm mã K5-xx vào bảng tester ngay trong từng pha, cập nhật "Trạng thái", báo Hiếu/Mạnh các lệch hi-fi.

Phụ thuộc: K5.0 → K5.1 → K5.2 (dùng chung khung và biểu đồ) → K5.3 (cần nút Xuất ở hai tab) → K5.4 → K5.5. K5.1 và K5.3 là hai phần lớn nhất (biểu đồ tự vẽ; xuất tệp kèm build native).

### Rủi ro cần để ý

- **Dữ liệu báo cáo phụ thuộc ngày:** hi-fi vẽ "hôm nay 08/12/2025" còn seed tính theo ngày hiện tại; tuần/tháng/khoảng hiển thị theo ngày thật (khoảng mẫu "01/09 – 08/12" phải tính lại), và dữ liệu seed hiện không có lô bị bỏ nên cần script dựng dữ liệu trước khi thử.
- **Giá trị lãng phí**: tiền (số nguyên ₫) và lô thiếu đơn giá chỉ tính số lượng (BR21), tỷ lệ lãng phí "9% (14/156)" cần xác nhận cách backend tính (`wasteRate`) trước khi hiển thị; không tự tính lại ở app để khỏi lệch.
- **Nhiều nhóm đại lượng**: `quantities` là bản đồ mass/volume/count, không cộng chéo (BR16); biểu đồ xu hướng tiêu thụ chỉ nhóm khối lượng (đổi g sang kg khi lớn) và phải nói rõ phần không vẽ.
- **Biểu đồ tự vẽ**: cần ổn định với `series` rỗng, một điểm, giá trị 0, nhãn dài và chiều rộng 360 dp của máy test; nhãn số chỉ ở hai tuần gần nhất như hi-fi B3 để khỏi chồng chữ.
- **Tệp xuất**: URL ký hết hạn (`expiresAt`), tải qua cổng S3 trên máy (`adb reverse 59000`/IP LAN), quyền ghi tệp tạm và dọn tệp; thăm dò B05 phải có hạn chờ và hủy khi rời màn (không rò rỉ); `Idempotency-Key` mới cho mỗi lần "Thử lại"; iOS chưa kiểm.
- **Build native:** thêm `expo-file-system`/`expo-sharing` làm `android/` sinh lại (đã gitignore) và mất khoảng 13 phút; cần Metro khởi động lại sau khi thêm route `statistics`.
- **Push UC14 chưa kiểm chứng được** tới khi có Firebase/Apple/tên miền; K5 chỉ kiểm hộp thư trong app.

### Nhật kí triển khai K5

**Trạng thái (30/11/2026): K5.0–K5.5 đã dựng và commit local; `tsc` sạch, `jest` 66 suites/567 test đạt; đã kiểm trên Android thật: Thống kê ba tab, B2 quá 12 tháng, xuất PDF/CSV, hộp thư và chạm thông báo báo cáo (K5-01…05). Còn mở: các nhánh chưa kiểm ghi ở K5-04/05, nhắc hạn và phân công thật, iOS, chặn quản trị viên (BR23), báo Hiếu/Mạnh các lệch hi-fi.** Đọc "Nhật kí phiên 30/11/2026" và "Phiên 2" bên dưới rồi tiếp tục từ K5.5.

#### Nhật kí phiên 30/11/2026 (Orchestrator tự làm hết, không giao Worker)

**K5.0 Nền — xong, test đạt.**
- Đã dựng: `features/reports/reports.ts` (kiểu và hàm B01–B05, khoảng Tuần này/Tháng này/Tùy chọn, `isValidRange` đúng như backend, `parseCustomRange` + MSG25, `fillSeries` điền kỳ trống, nhãn trục, `formatBaseQuantity`, thay đổi so với kỳ trước, `reasonCounts`, `categoryShares`, `exportFileName`, `requestExport`, `fetchExport`, `pollExport` có hạn chờ và hủy, `effectiveGroupBy`), `features/reports/queries.ts` (`useReport`, khóa `['report', …]`), màu `colors.chart.series1/2/3`, khóa `['report']` đã thêm vào các chỗ làm mới sau thao tác tủ lạnh (`pantry-add`, `lot-edit`, `stock-items`, `LotActions`) và `COOK_INVALIDATE_KEYS`. Test: `__tests__/reports-logic.test.ts` 15 test đạt; `npx tsc --noEmit` sạch ở thời điểm ghi.
- **Phát hiện từ backend thật (ảnh hưởng UI):**
  1. `wasteRate` là **tỷ lệ 0–1** = số lô bị bỏ / số lô nhập tủ trong kỳ; backend **không trả số lô nhập** nên app suy ra `lots / wasteRate` ("5/50 lô nhập tủ"); khi tỷ lệ bằng 0 chỉ ghi "so với lô nhập tủ" (hi-fi E03b vẽ "0/12" nhưng không tái hiện được).
  2. Khoảng hợp lệ: `to` **gồm cả ngày cuối**; từ > đến **và** quá 12 tháng đều trả 400 mã 2002 với cùng chữ "Khoảng báo cáo tối đa12 tháng" (app tự kiểm trước, dùng MSG25 nguyên văn). `previous` là kỳ liền trước cùng độ dài; `change` là hiệu số (tiền, lô, bữa nấu, tỷ lệ).
  3. `series[].period`: theo tuần = **thứ Hai** đầu tuần (giờ VN), theo tháng = ngày 1; kỳ không có dữ liệu **không có điểm** (app tự điền 0). Số lượng (`quantities`, `topFoods[].quantity`) theo **đơn vị cơ sở** g/ml/cái; `topFoods` tối đa 10 (tiêu thụ, chi tiêu) và **5** (lãng phí); `reasons` sắp theo chữ cái và là **chuỗi tự do** (app gộp về Hết hạn/Hỏng/Khác); `topFoods` không có số lần mua/bỏ, không có lý do theo từng thực phẩm (nên hi-fi "2 lần · …" và "Hết hạn · Gợi ý: …" phải đổi: hiện lượng và tiền, gợi ý chung "mua lượng nhỏ hơn mỗi lần").
  4. `empty` = không có dòng nào trong kỳ (kể cả khi `cookedMeals` > 0). Báo cáo **chi tiêu chỉ tính lô nhập qua danh sách mua sắm có đơn giá** (lô nhập tay không vào), `unpricedLots` của chi tiêu là mua không giá. Lô nhập tay có `purchasedOn` quá khứ không vào chi tiêu.
  5. **Backend không cho ngày dự kiến danh sách mua ở quá khứ** (400 "Ngày mua không được ở quá khứ"), nên mọi lô có giá đều mua "hôm nay": **không dựng được chi tiêu nhiều tuần hay kỳ trước có dữ liệu** bằng API; thời điểm bỏ/dùng lô cũng là giờ hiện tại.
  6. B04/B05: xuất xong sau khoảng **0,6 giây** (PDF và CSV, cả ba loại); `downloadUrl` S3 ký có hạn 15 phút, tải được qua `127.0.0.1:59000`; tệp PDF ~24 KB, CSV có BOM UTF-8, tiêu đề tiếng Việt, có dòng "Lô chưa có giá"; tên tệp do backend đặt (`report-<id>.pdf`), app đổi sang `lang-phi_từ_đến`. Mỗi lần xuất tạo một thông báo hộp thư **loại `activity`** (không phải loại riêng), tiêu đề "Báo cáo đã sẵn sàng", **không có exportId** → chạm thông báo chỉ mở Thống kê, không tải lại tệp được.
- **Script:** `scripts/interactive/sandbox.mjs report` dựng ở không gian Cá nhân của Hiếu: 7 lô có giá (qua danh sách mua → mua → đơn giá → cất vào tủ, tên danh sách "Thử báo cáo …") và 3 lô nhập tay không giá; ghi `.ctx.json`. **Chưa** thêm lệnh `deviceB` cho báo cáo và **chưa** cập nhật `cleanup.mjs`/README cho kịch bản này.
- **Dữ liệu thử còn sót (DB dev, không gian Cá nhân của Hiếu):** các lô báo cáo (đã **bỏ đi** vài lô với lý do Hết hạn/Hỏng/Khác và **dùng** 0,4 kg thịt ba chỉ; không hoàn tác được), 7 danh sách mua "Thử báo cáo …" đã hoàn tất, 4 lần xuất báo cáo → **4 thông báo "Báo cáo đã sẵn sàng" chưa đọc** ở hộp thư của Hiếu.

**K5.1–K5.3 đã viết mã (chưa commit).**
- `features/reports/charts.tsx` (BarChart, LineChart, Donut, StackBar, LegendDot bằng `react-native-svg`/View, nhãn chữ cho mọi mục; quá 8 cột thì bỏ nhãn số), `StatsParts.tsx` (MetricCard, ChartCard, ReportRow, RangeBar, `CustomRangeSheet` UC21 · B2 với MSG25 dưới hai ô, ô Từ ngày viền lỗi), `StatsViews.tsx` (`SpendingView` A2 kèm "Nhóm theo Ngày/Tuần/Tháng", `ConsumptionView` A3 xu hướng chỉ nhóm khối lượng + chú thích phần không vẽ (BR16), `WasteView` B1 và E03b "Tuyệt vời!", E02 MSG26, lỗi mạng MSG33 + "Thử lại"), `app/statistics.tsx` (ba tab, chip khoảng, ô Loại thực phẩm ở tab Tiêu thụ, thanh "Xuất báo cáo" ở Tiêu thụ và Lãng phí, mờ khi rỗng/E03b), nối mục "Thống kê" ở `TabHeader`; `Field` thêm prop `invalid` (viền đỏ không kèm câu lỗi).
- UC22: `exportFiles.ts` (`File.downloadFileAsync` vào `Paths.cache`, `Sharing.shareAsync` với mimeType/UTI, xóa tệp tạm), `exportFlow.ts` (`runExport`: B04 → thăm dò B05 → tải → chia sẻ → xóa tệp tạm; phân loại `shared/failed/offline/timeout/aborted`), màn có sheet chọn PDF/CSV/Hủy, toast "Đang tạo tệp PDF…", hộp thoại thất bại "Thử lại" (khóa idempotency mới mỗi lần)/"Đóng", hủy khi rời màn.
- Đã `npx expo install expo-file-system expo-sharing` (`package.json`, `package-lock.json`; `app.json` giữ nguyên, không cần plugin) và **đã build lại dev client Android thành công** (prebuild + `ORG_GRADLE_PROJECT_reactNativeArchitectures=armeabi-v7a npx expo run:android --no-bundler`, 11 phút 43 giây, APK gửi cài lên SM-G610F; chưa xác nhận bản cài mở được; cần ghi vào `../docs/frontend/dev-environment.md`). iOS chưa build.
- **Lệch hi-fi đã chấp nhận (ghi lại để báo Mạnh/Hiếu):** (1) "42 mặt hàng đã mua" → "N lô đã mua" và thẻ "Mua nhiều nhất" hiện lượng thay vì "6 lần"; (2) "Thực phẩm đã dùng 27 loại" → thẻ "Lô đã dùng" kèm tổng lượng; (3) cơ cấu tiêu thụ theo loại tính theo **khối lượng** (phụ đề nói rõ), cơ cấu chi tiêu theo tiền; (4) dòng "Bị bỏ nhiều nhất" bỏ "N lần" và lý do riêng từng thực phẩm; (5) nhãn trục tuần là ngày thứ Hai ("08/12") thay vì "08–14" (tuần bắt đầu thứ Hai như backend); (6) "Tuần này/Tháng này" là cả tuần/cả tháng (từ thứ Hai đến Chủ nhật, từ ngày 1 đến cuối tháng); (7) ô Loại thực phẩm có nhãn "Loại thực phẩm" (hi-fi không có nhãn); (8) hi-fi tab Mua sắm có "Bảng chi tiết: 10 mặt hàng…" → làm thành mở rộng danh sách ngay trong màn; (9) chưa chặn quản trị viên vào Thống kê (BR23).

**Kiểm tra lúc ghi:** `npx jest src/__tests__/reports-logic.test.ts` 15/15 đạt. `src/__tests__/statistics.test.tsx` (10 ca): 6 đạt; **4 ca đỏ** (tab Lãng phí, hộp B2 khoảng tùy chọn, hai ca xuất báo cáo — đều vì tab Lãng phí) do lỗi môi trường Jest: `TypeError: Cannot read properties of undefined (reading 'loadUnpackersWithCode')` (react-native-reanimated/worklets bị nạp) khi render **`StackBar`** trong `charts.tsx` (`parts.map` → `<View style={[…, { flex: p.value, … }]}>` trong khung `overflow:'hidden'` + `borderRadius`). Đã thử: `LegendDot`, `LineChart`, `Donut` render riêng đều đạt; một số tổ hợp `View` thử tay cũng đạt, tổ hợp gây lỗi chưa tách ra (đang bisect: nghi `StyleSheet.create` với `overflow` + `flex` biến đổi trong danh sách). Cần xác định đây là lỗi test hay lỗi thật trên máy, **chưa chạy toàn bộ `npx jest`**, `tsc` sạch, lint chưa chạy.

**Việc tiếp theo (theo thứ tự):**
1. Tách nguyên nhân lỗi `StackBar` trong Jest (thử bỏ `overflow`/`borderRadius` khỏi khung, dùng `width` phần trăm thay `flex`, hoặc mock tối thiểu) rồi chạy lại `statistics.test.tsx` và toàn bộ `npx tsc --noEmit && npx jest`.
2. Commit local nhánh `frontend` (một commit cho K5.0, một cho K5.1–K5.3) với trailer đúng quy ước.
3. Mở trên máy Android (bản dev client mới): `./scripts/interactive/adb.sh setup`, `adb.sh open "statistics"` ở không gian Cá nhân (đã có dữ liệu), chụp màn, kiểm cả ba tab, bố cục biểu đồ ở 360 dp, B2 nhập sai/đúng khoảng, và **xuất PDF/CSV thật** (tải về `Paths.cache`, bảng chia sẻ, đóng không lưu → tệp tạm bị xóa); mô phỏng `failed` khó nên ghi "chưa kiểm được bằng backend thật" nếu không tái hiện được.
4. K5.4: hộp thư theo hi-fi UC14 · 03 (nhóm theo ngày, chưa đọc nền xanh nhạt + chấm xanh; so với `inbox.tsx`), chạm thông báo `expiry` → `/expiring` + đánh dấu đã đọc, thông báo "Báo cáo đã sẵn sàng" (loại `activity`, nhận biết bằng tiêu đề) → Thống kê, thông báo phân công → danh sách mua sắm; viết sẵn A14/A15 và xử lý nhấn thông báo đẩy nhưng chưa bật.
5. K5.5: bổ sung kịch bản `report` vào `deviceB.mjs`/`cleanup.mjs`/README, kiểm hỏi–đáp (xuất rồi rời màn; đổi dữ liệu trong lúc đang mở), thêm mã K5-xx vào bảng tester, cập nhật "Trạng thái", ghi `dev-environment.md`, báo Hiếu/Mạnh các lệch hi-fi ở trên.

**Hạng mục chưa kiểm tra (tester) nên thêm khi sang pha kiểm máy (chưa thêm vào bảng):** K5-xx cho UC21 ba tab + khoảng + loại thực phẩm + B2/MSG25 + E02/E03b + mất mạng; UC22 PDF/CSV thật trên Android (và iOS khi có), thất bại xuất, đóng bảng chia sẻ không lưu, rời màn khi đang tạo.

**Việc cần làm ở `scripts/interactive/sandbox.mjs` khi vào K5 (ghi để không quên):**
- Hiện `sandbox.mjs` chỉ có kịch bản `cook` (UC19). **Thêm kịch bản `report`** (hoặc `waste`) dựng dữ liệu cho UC21/UC22 trong không gian **Cá nhân** (không đụng nhóm Gia đình), vì seed hiện **không có lô bị bỏ** và ít nhật ký tiêu thụ nên báo cáo sẽ rỗng.
- Dữ liệu cần dựng (dùng `lib.mjs`: `findFood`, `unitId`, `day`; mẫu hàm `lot`, `recipe`, `meal` đã có trong `sandbox.mjs`): (1) lô **bỏ đi** (`POST /spaces/{sid}/lots/{lotId}/discard`, `{quantity, reason}`) với đủ ba lý do hết hạn/hỏng/khác, có và **không có** đơn giá (lô thiếu giá cho BR21 và dòng "chưa đủ thông tin giá"); (2) lô **dùng** (`/consume`) và bữa **đã nấu** (UC19) rải qua nhiều ngày/tuần, cả hai loại thực phẩm Rau củ và Thực phẩm khác; (3) mặt hàng **đã mua** có giá ở danh sách mua sắm cho báo cáo chi tiêu (xem `features/shopping` cho đánh dấu mua và nhập tủ); (4) dữ liệu cũ hơn hôm nay vài tuần cho biểu đồ theo tuần và kỳ trước — **ngày lô/mua trong quá khứ đặt qua `purchasedOn`/`expiresOn` khi tạo lô**, còn thời điểm bỏ đi/dùng do backend lấy theo giờ hiện tại nên kỳ trước có thể trống (xác nhận ở K5.0 và nếu cần thêm cách kiểm chứng riêng); (5) kịch bản rỗng (không dữ liệu) cho E02/E03b — dùng khoảng ngày xa hoặc không gian trống.
- Ghi id lô/món vào `.ctx.json` (khóa `scenario: 'report'`) và thêm lệnh vào `deviceB.mjs` nếu cần (ví dụ `discard <lô> <lượng> <lý do>` để tạo tình huống báo cáo đổi trong lúc màn đang mở); `cleanup.mjs` cần xử lý thêm lô còn lại và danh sách mua sắm thử (tên bắt đầu bằng "Thử").
- Hai kịch bản tương tác nên có sẵn cho K5.5: **xuất báo cáo bất đồng bộ** (bấm Xuất rồi rời màn, nhận thông báo "Báo cáo đã sẵn sàng") và **xuất thất bại** (khó tái hiện: cân nhắc thử với `groupBy`/khoảng không hợp lệ hoặc ghi lại là chưa kiểm được bằng backend thật).
- Quy ước giữ nguyên: script chỉ dùng backend local, tài khoản dev, không commit `.ctx.json`; mỗi kịch bản mới ghi thêm một ví dụ vào `scripts/interactive/README.md`.

#### Nhật kí phiên 2 (30/11/2026): sửa test, commit, K5.4

- **Lỗi test `StackBar` đã tìm ra:** plugin Babel của reanimated bọc biểu thức `p.value` trong thuộc tính `style` thành lời gọi nạp reanimated/worklets (không có trong Jest). Sửa bằng cách gán `const weight = p.value` ngoài `style`; **bài học: không viết `.value` trực tiếp trong `style` ở mã dự án** (trên máy thật plugin cũng chèn xử lý không cần thiết). Đã bỏ `accessibilityRole="image"` thử nghiệm ở `StackBar`.
- Commit local: `K5.0` và `K5.1–K5.3` (hai commit).
- **K5.4 (viết mã, chưa kiểm máy):** `features/account/inbox.ts` (nhóm theo ngày Hôm nay/Hôm qua/dd/MM/yyyy, `inboxKind`/`inboxRoute`, giờ HH:mm), `app/inbox.tsx` dựng lại theo hi-fi UC14 · 03 (hàng 36px biểu tượng tròn, chấm xanh, nền `green.light` khi chưa đọc, viền dưới `gray.g02`; cảnh báo = nhắc hạn, giỏ hàng = báo cáo/phân công, chuông = loại khác), chạm → đánh dấu đã đọc + làm mới chuông (`['notifications','unread']`) + điều hướng: `expiry` → `/expiring`, "Báo cáo đã sẵn sàng" (loại `activity`, nhận bằng tiêu đề) → `/statistics`, `assignment` → `/shopping`, loại khác chỉ đánh dấu. `features/account/push.ts`: `registerDevice` (A14), `unregisterDevice` (A15), `pushRoute` — **viết sẵn, chưa gọi ở đâu, chưa kiểm chứng** (chờ Firebase/Apple). Test: `inbox.test.tsx` (8), `inbox-logic.test.ts` (4).
- **Lệch hi-fi/backend của K5.4:** (1) dòng phụ "Nhóm Gia đình" dưới tiêu đề Thông báo **không có**: thông báo thuộc người dùng, backend không trả `spaceId` ở hộp thư; (2) thông báo phân công và báo cáo không có `spaceId`/`exportId` nên chỉ mở tab Mua sắm (không gian đang chọn) và màn Thống kê, không mở đúng danh sách hay tải lại tệp; (3) hi-fi vẽ thẻ chưa đọc có biểu tượng cùng nền xanh nhạt, đã đúng như hi-fi; (4) "Đánh dấu tất cả đã đọc" và "Tải thêm" là phần có sẵn trước đó, giữ nguyên. Chưa làm mới chuông sau khi xuất báo cáo xong (`statistics.tsx` chưa có QueryClient trong test).

**Việc tiếp theo:** K5.5 (mở K5 trên Android: Thống kê ba tab, B2, xuất PDF/CSV thật, hộp thư K5-01/02; kịch bản `report` cho `deviceB.mjs`/`cleanup.mjs`/README; ghi build vào `../docs/frontend/dev-environment.md`; báo Hiếu/Mạnh các lệch hi-fi của K5.1–K5.4; chặn quản trị viên khỏi Thống kê khi dựng trang Quản trị BR23).

#### Phiên 3 (30/11/2026): K5.5

- Script: `deviceB.mjs` thêm `discard <tên|mã lô> <lượng> [lý do]` và `report [loại]` (số liệu backend để đối chiếu); README thêm ví dụ UC21/UC22; `cleanup.mjs` không đổi (không xóa được lô đã bỏ, nhật ký, danh sách mua đã hoàn tất, thông báo).
- Dev client mới cài và chạy trên SM-G610F; ghi bản dựng vào `../docs/frontend/dev-environment.md`.
- Kiểm trên máy: xem K5-01…K5-05. Phát hiện và sửa: đường xu hướng Tiêu thụ vẽ vòng tròn ở mọi ngày không có dữ liệu (chồng thành chuỗi vòng) → nay chỉ vẽ điểm có dữ liệu khi quá 14 điểm.
- **Chưa làm/chưa kiểm:** thất bại xuất (E01), rời màn khi đang tạo, báo cáo rỗng E02/E03b, mất mạng, iOS; thông báo nhắc hạn và phân công thật; báo Hiếu/Mạnh các lệch hi-fi (mục K5.1–K5.4 ở trên) — người thực hiện cần gửi.

---

## 7. Kế hoạch triển khai K6–K7 (lập 30/11/2026, chưa bắt đầu dựng)

K6–K7 = phần còn lại của FE-HANDOFF sau K5. UC03 (đặt lại/đổi mật khẩu) **đã dựng ở K0** nên không làm lại. Còn lại: **UC20 tìm kiếm và lọc** (người dùng, tầng 3) và **trang Quản trị riêng** (UC23 danh mục dùng chung, UC24 tài khoản, UC25 cấu hình; tầng 3; BR23). K6 = UC20, K7 = Quản trị kèm rà soát cuối (BR23, hồi quy, kịch bản testing). **Thứ tự đã chốt (30/11/2026): làm K7 trước, K6 sau** (thay quyết định 29/11 "Quản trị làm sau cùng").

### Nguồn thiết kế

| UC | Trang Figma | Màn đã vẽ |
|---|---|---|
| UC20 | `2281:2671` | 01 Trang chủ – ô tìm kiếm `2316:1847` (Search Bar dưới header); 02 Kết quả tìm kiếm `2316:1973` (nhóm "Trong tủ lạnh (n)", "Công thức (n)", "Danh mục thực phẩm (n)"; thanh tìm + nút lọc); 03 Bảng lọc `2316:2097` (sheet: Loại thực phẩm, Vị trí lưu trữ, Trạng thái hạn dùng, "Xóa bộ lọc", "Áp dụng"); 04 Kết quả đã lọc `2526:2147` (thẻ "Rau củ ×", "Sắp hết hạn ×"). Hộp "Chuyển tới": chạm thực phẩm → UC12 · A2, chạm công thức → UC16 · 01, chạm mục danh mục → UC11 · B3 (biểu mẫu điền sẵn) |
| UC23 | `239:1840` | 01 Trang Quản trị `2457:2028` (nhóm "Danh mục dùng chung": Thực phẩm dùng chung, Loại mặt hàng, Đơn vị đo, Công thức mẫu; nhóm "Hệ thống": Tài khoản người dùng, Cấu hình hệ thống); 02 Loại mặt hàng `2457:2098` (hàng "Thêm loại mặt hàng", chip Đang dùng); 03 Sửa loại mặt hàng `2457:2187` (ô Tên loại + Bottom CTA). **Chưa vẽ:** Thực phẩm dùng chung, Đơn vị đo, Công thức mẫu (có ở đặc tả UC23 B, C và ghi chú 28/11) |
| UC24 | `239:1841` | 01 Danh sách `2458:1987` (tìm kiếm, tab Tất cả/Hoạt động/Bị khóa/Chờ xác thực, hàng avatar + chip, phân trang); 02 Chi tiết `2458:2081` (vai trò, đăng nhập gần nhất, banner BR23, Bottom CTA); 03 Khóa tài khoản (MSG19) `2458:2160` (sheet lý do) |
| UC25 | `239:1842` | 01 Cấu hình `2459:1883` (10 tham số, miền hợp lệ, chevron); 02 Sửa tham số `2541:2029` (sheet giá trị mới + tóm tắt cũ → mới, "Hủy"/"Xác nhận"); 03 Đã lưu `2541:1927` (toast MSG10) |

### Hợp đồng API dùng

- **Q01** `GET /spaces/{sid}/search?q&categoryId&location&expiryState&limit&cursor` → danh sách hỗn hợp `type = food | recipe | lot` (K3.0 đã dùng không từ khóa để dựng danh bạ thực phẩm ở `features/catalog/foods.ts`). `expiryState` và các giá trị `location` cần xác nhận ở K6.0. Q02/Q03 và `GET /catalog` đã có (`features/catalog/queries.ts`).
- **D01–D11** (`/admin/...`, quản trị viên): `users` (GET `q`, PATCH `{status, systemRole, lockReason}`), `foods` (GET/POST/PUT/DELETE + `POST /foods/{id}/review` duyệt hoặc gộp thực phẩm riêng), `food-categories`, `units`, `recipe-templates` (CRUD), `configs` (GET; **PUT nguyên tử** `{values}`), `audit-logs` (GET). Lưu ý: `AdminFood` trả trường **snake_case** (`category_id`, `default_unit_id`, `owner_space_id`, `merged_into`) khác phần còn lại; `AdminUser` chỉ có `lastLoginAt` (không có ngày tạo); schema loại/đơn vị/công thức mẫu cần đọc ở K7.0.
- Nhận diện quản trị viên: claim `role` trong JWT (`src/api/jwt.ts`, `useSessionStore().role`, đã có từ K0).
- Quy tắc: BR12 (chip hạn), BR22 (tên duy nhất), BR16 (đơn vị cơ sở hệ số 1), BR23 (quản trị viên tách biệt, không thấy dữ liệu nhóm), BR03, MSG02/10/18/19/22/27/24 (xem Phụ lục C; MSG18 "không có kết quả" của UC20, MSG22 ngừng sử dụng thay vì xóa, MSG27 của UC25).

### Chia pha

Mỗi pha: `tsc`, `jest`, một commit local, cập nhật `TESTER.md`, `RESULT.md`, `LOGGING.md`; nạp skill `figma-design-to-code` và `get_design_context` cho từng màn chính.

**K6 · UC20 tìm kiếm và lọc**
1. **K6.0 Nền:** `features/search/search.ts` (Q01, kiểu kết quả, gom nhóm food/recipe/lot theo `type`, phân trang cursor, `expiryState` ↔ chip BR12) + hook `useSearch` (khóa `['search', spaceId, q, filters]`, làm mới như các khóa tủ lạnh/công thức), logic bộ lọc (cùng nhóm "hoặc", khác nhóm "và", đếm theo loại), test. **Thăm dò Q01 thật** (script ngoài dự án, đọc-only): hình dạng từng `type`, các giá trị `location`/`expiryState`, tìm không dấu (`ca chua` → Cà chua, hi-fi 02), thứ tự và giới hạn nhóm, kết quả rỗng (MSG18), đếm theo loại có trong phản hồi hay phải tự đếm.
2. **K6.1 Giao diện:** `SearchBar` ở Trang chủ (hi-fi 01, dưới header; hiện Trang chủ chưa có, thẻ "Gợi ý món ăn" là lối vào thêm ở K4) → route `search` (02: thanh tìm có Quay lại, ô gõ, nút lọc; ba nhóm kết quả với thẻ tái dùng `FoodRow`, thẻ công thức của `RecipeCard`; mục danh mục), sheet lọc (03: `Pill` chọn nhiều, "Xóa bộ lọc", "Áp dụng"), thẻ bộ lọc đang áp dụng có "×" (04), MSG18 + "Xóa bộ lọc", MSG33 + "Thử lại", làm trễ gõ (debounce).
3. **K6.2 Nối:** chạm thực phẩm → `pantry-food` (UC12 · A2), công thức → `recipe-detail`, mục danh mục → `pantry-add` (UC11 · B3) điền sẵn tên; bộ lọc ghi nhớ trong phiên màn hình; rà `invalidateQueries`.

**K7 · Trang Quản trị (UC23–UC25) và hoàn thiện**
4. **K7.0 Nền và vỏ quản trị:** `features/admin/` (kiểu và hàm D01–D11, hook), **định tuyến theo vai trò**: quản trị viên đăng nhập vào `(admin)` **không có thanh tab** (BR23), người dùng thường không vào được `(admin)`; ẩn hai công tắc UC04 (đã có K1-07), chặn Thống kê/Nhóm/tìm kiếm không gian cho quản trị viên; `AdminHome` (UC23 · 01: header "Quản trị", avatar mở menu có Đổi mật khẩu/Đăng xuất như UC02-B). **Thăm dò D01–D11 thật** bằng tài khoản dev (`scripts/make-admin.sh`; chỉ đổi `system_role` trên DB local).
5. **K7.1 UC24 tài khoản:** danh sách (tìm email/họ tên, tab trạng thái có đếm, phân trang), chi tiết (vai trò, đăng nhập gần nhất, banner BR23), khóa với lý do (MSG19), mở khóa, cấp/thu hồi quản trị (xác nhận; không tự thu hồi nếu là quản trị viên cuối cùng), 409/lỗi.
6. **K7.2 UC25 cấu hình:** danh sách 10 tham số kèm miền hợp lệ, sheet sửa kèm tóm tắt "cũ → mới", kiểm tra miền phía máy khách, PUT nguyên tử, toast MSG10, MSG27 theo Phụ lục C; trọng số R+E+F = 1 nếu backend đòi.
7. **K7.3 UC23 danh mục dùng chung:** Loại mặt hàng (A; có hi-fi), Thực phẩm dùng chung và duyệt/gộp thực phẩm riêng, Đơn vị đo (B), Công thức mẫu (C; dùng lại form UC15) — **bốn mục, ba mục chưa có hi-fi** (xem điểm mở 1).
8. **K7.4 Hoàn thiện:** bảng tester K6/K7, kiểm trên máy Android (đăng nhập `admin`, khóa/mở khóa Quân, đổi cấu hình rồi khôi phục), rà BR23 toàn app, cập nhật `RESULT.md`, báo Hiếu/Mạnh các lệch.

Phụ thuộc: K6.0 → K6.1 → K6.2; K7.0 → (K7.1, K7.2, K7.3 độc lập về tệp, làm tuần tự) → K7.4. K6 và K7 độc lập nhau nên có thể đổi thứ tự.

### Điểm mở đã chốt (30/11/2026, người thực hiện)

1. **UC23 thiếu hi-fi:** dựng theo đặc tả (dùng lại mẫu danh sách/form của Loại mặt hàng; Công thức mẫu dùng form UC15), ghi lệch hi-fi, báo Mạnh vẽ bổ sung sau.
2. **Thứ tự:** K7 trước, K6 sau (K7.0–K7.4 rồi K6.0–K6.2).
3. **Hằng số:** giữ hằng số (tối đa 10 thành viên, cửa sổ lập lịch 28 ngày); không đọc từ cấu hình; ghi lệch vào nhật kí.
4. **ESLint:** không làm trong K6–K7, để sau.

### Rủi ro cần để ý

- Ba mục UC23 chưa có hi-fi: dựng theo đặc tả và mẫu màn đã có sẽ lệch Figma; cần quyết định trước (điểm mở 1).
- Thay đổi cấu hình hệ thống là ghi thật trên DB dev (ngưỡng nhắc, θ, số thành viên tối đa…): phải ghi giá trị cũ và **khôi phục** sau khi thử; `θ` và trọng số ảnh hưởng gợi ý UC18, "số thành viên tối đa" ảnh hưởng MSG09 ở UC06 (hiện app đang dùng hằng số 10, và 28 ngày ở BR18; nên đọc từ cấu hình nếu có API công khai, nếu không giữ hằng số).
- Khóa tài khoản thu hồi mọi phiên: không khóa tài khoản dev đang dùng cho thiết bị thử; dùng Quân hoặc tạo tài khoản mới.
- Định tuyến theo vai trò: JWT cũ còn trong SecureStore sau khi đổi `system_role` trên DB (cần đăng nhập lại để đổi `role`).
- Tìm kiếm: Q01 dùng chung với `fetchFoodDirectory` (K3.0), cần tách khóa truy vấn để việc gõ tìm không làm hỏng danh bạ; debounce và hủy yêu cầu cũ.
- ESLint vẫn chưa có (đã chốt để sau).

### Nhật kí triển khai K7

**30/11/2026 · K7.0 Nền và vỏ quản trị (Orchestrator tự làm, không giao Worker; chưa chạy trên máy).**
- **Thăm dò backend thật** (script ngoài dự án, tài khoản `admin@example.com` và Hiếu; chỉ đọc cộng các yêu cầu bị từ chối, không ghi dữ liệu):
  1. Người dùng thường gọi `/admin/*` → 403 mã 3007. **Quản trị viên không có không gian nào**: `GET /spaces` → 404 mã 4001 (nên vỏ Quản trị riêng, không dùng tab, là bắt buộc). `GET /me` của admin dùng được.
  2. D01 `GET /admin/users` chỉ lọc theo `q` (email, họ tên); tham số `status` bị bỏ qua → lọc trạng thái và đếm tab làm ở máy khách (đọc hết các trang, `limit` ≤ 100). Trường: `id, email, fullName, systemRole, status(pending|active|disabled), lastLoginAt, lockReason, version`.
  3. D05 loại mặt hàng chỉ trả `{id, name, active}` (không biểu tượng, vị trí mặc định hay số thực phẩm như đặc tả UC23-A); D06 đơn vị trả `snake_case` (`factor_to_base`, `is_base`, `dimension`, `active`); D07 hiện rỗng (chưa có công thức mẫu); D04 thực phẩm trả `snake_case` (`category_id`, `default_unit_id`, `default_location`, `scope`, `status active|inactive|pending_review`).
  4. D08 có **10 khóa**: `group.maxMembers`=10, `invite.ttlHours`=48, `mealplan.horizonDays`=28, `otp.ttlMinutes`=5, `reminder.defaultDays`=3, `reminder.maxLotsPerNotice`=5, `reminder.runAt`="08:00", `suggest.maxResults`=10, `suggest.theta`=0,6, `suggest.weights`={r:0,6, e:0,3, f:0,1}. D09 PUT bọc trong `values`; ngoài miền → 400 mã 2002 "Tham số ngoài miền cho phép"; rỗng → "Cần ít nhất một tham số"; tổng trọng số khác 1 → "Tổng trọng số phải bằng 1" (chữ chung, app tự kiểm miền theo OpenAPI và dùng MSG27 nguyên văn Phụ lục C). Miền theo OpenAPI: defaultDays 1–7, maxLotsPerNotice 1–10, maxMembers 2–30, ttlHours 1–168, otp 2–15, maxResults 3–30, horizonDays 7–60, runAt `05:00`–`21:00`, theta 0,3–1 (không phải 0–1), weights 0–1 mỗi giá trị.
  5. Hi-fi UC23 · 01 ghi "Cấu hình hệ thống – 10 tham số · chỉ đọc" nhưng đã chốt UC25 sửa được (MSG27, D09): hub hiện "N tham số".
- **Đã dựng:** `features/admin/admin.ts` (kiểu `AdminUser`, `fetchAllPages`, D01 `fetchAdminUsers`, D02 `patchAdminUser` kèm If-Match = `version`, D08/D09 `fetchAdminConfigs`/`putAdminConfigs`, D05/D06 danh sách), `queries.ts` (khóa `['admin', …]`, chỉ bật khi vai trò admin), `AdminHeader` (UC23 · 01: phụ đề, tiêu đề 30 bold, avatar mở `AccountSheet` không có "Thống kê" vì `onStats` tùy chọn nay; đăng xuất dùng hộp thoại MSG19 có sẵn), `app/admin/_layout.tsx` (Stack không tab), `app/admin/index.tsx` (hub: hai nhóm, số loại/đơn vị/tham số lấy từ API; mục chưa có màn đích hiện toast "Mục này chưa có trong bản hiện tại." qua tập `BUILT`, bổ sung theo K7.1–K7.3); `_layout.tsx` gốc: `admin` chỉ khi `signedIn && isAdmin`, `(app)`, hộp thư, nhóm chỉ khi `signedIn && !isAdmin`, hồ sơ/cài đặt/đổi mật khẩu cho cả hai (khối admin và `(app)` khai báo trước để vẫn là màn đầu).
- **Kiểm tra:** `npx tsc --noEmit` sạch; `npx jest --runInBand` 68 suites / 576 tests đạt (thêm `admin-logic` 5, `admin-home` 3, một ca ở `account-sheet`). Chưa mở máy; mã chưa kiểm: K7-01 đến K7-03.
- **Lệch:** (1) K7.0 chỉ dựng hàm API của D01, D02, D05, D06, D08, D09; D03/D04/D07/D10/D11 làm ở K7.3 khi có màn dùng; (2) mô tả hai mục Thực phẩm dùng chung và Công thức mẫu ở hub là chữ chung, không có số lượng như hi-fi (cần đọc nhiều trang; bổ sung ở K7.3 nếu muốn); (3) hi-fi hub ghi "chỉ đọc" cho Cấu hình (xem trên).

**30/11/2026 · K7.1 UC24 Tài khoản người dùng (Orchestrator tự làm, không giao Worker; chưa chạy trên máy).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho UC24 · 01 (`2458:1987`), 02 (`2458:2081`), 03 (`2458:2160`) và ô Thông tin UC (`2458:1976`). Tầng 3: chỉ vẽ màn chính; mở khóa, cấp/thu hồi quyền chỉ là nút trên màn chi tiết (3a, 3b).
- **Thăm dò D02 trên backend thật** (tài khoản admin; Quân khóa rồi mở khóa rồi khóa lại với lý do "Dữ liệu mẫu", đã trả về trạng thái cũ, chỉ tăng `version` 3 → 5 và thêm dòng nhật ký quản trị):
  1. PATCH **bắt buộc `If-Match`** (thiếu → 400 mã 2002 "If-Match phải chứa phiên bản hợp lệ"; sai version → 409 mã 4002). Phản hồi 200 chỉ có `{id, version}` → app đọc lại danh sách.
  2. Khóa **bắt buộc lý do** không rỗng (400 mã 2002 "Cần lý do khóa tài khoản", cả khi chỉ có khoảng trắng). Tự khóa chính mình → 422 mã 4004 "Không thể tự khóa tài khoản quản trị".
  3. **Đổi `systemRole` thu hồi mọi phiên của tài khoản đó** (các yêu cầu tiếp theo trả 401 mã 3001). Backend cho hạ quyền một admin khi còn admin khác (không thử được quy tắc "admin cuối cùng" vì sẽ khóa mất DB dev; chữ lỗi của quy tắc này chưa biết, app dùng chữ máy chủ cho 422).
- **Sự cố khi thăm dò (đã khắc phục):** một script thử nghiệm của tôi đã hạ `admin@example.com` từ `admin` xuống `user` hai lần (có cả lệnh "thử hạ quyền admin cuối cùng" mà không nhận ra còn admin khác; lần hai do lệnh `cd` lỗi nên script cũ chạy lại). Đã khôi phục bằng `scripts/make-admin.sh admin@example.com admin` (xác nhận `system_role=admin`, `status=active`); phiên cũ của admin bị thu hồi nên cần đăng nhập lại. DB dev có thêm vài dòng nhật ký quản trị (`audit-logs`) về các lần đổi này. **Bài học:** không viết script thăm dò có lệnh ghi ngoài danh sách đã định; chạy từng bước và kiểm tra trạng thái trước.
- **Đã dựng:** `features/admin/users.ts` (tab trạng thái và đếm, chip, nhãn vai trò, chữ cái đầu, dòng/giá trị đăng nhập gần nhất theo giờ Việt Nam, MSG19, `availableActions`, `adminActionError`), `LockSheet` (UC24 · 03: tiêu đề "Khóa tài khoản {tên}", chữ MSG19 theo hi-fi, ô "Lý do khóa *" kèm gợi ý "Lý do được ghi vào nhật ký quản trị", "Khóa tài khoản" nền đỏ, "Hủy"), `app/admin/users` (UC24 · 01: ô tìm làm trễ 300 ms gọi D01 với `q`, tab Tất cả/Hoạt động/Bị khóa/Chờ xác thực kèm số lượng cuộn ngang, hàng "Tên · email" kèm "Đăng nhập gần nhất", chip, dòng "Hiển thị 1–n / n tài khoản", MSG18 khi rỗng, MSG33 + "Thử lại"), `app/admin/user` (UC24 · 02: avatar 56, chip, hàng Vai trò hệ thống và Đăng nhập gần nhất, banner BR23, thanh nút Khóa/Mở khóa/Cấp–Thu hồi quyền quản trị), mục "Tài khoản người dùng" ở hub đã nối. Thành phần dùng chung mới: `SearchInput` (ô tìm gõ được, dùng lại ở UC20), `SubHeader` thêm `subtitle`, `Banner` thêm tông `info`, `formatDateVn`/`formatDateTimeVn`, `MSG18`.
- **Kiểm tra:** `npx tsc --noEmit` sạch; test mới `admin-users-logic` (7), `admin-users` (12) và sửa `admin-home`; chạy toàn bộ `npx jest --runInBand`: 70 suites / 596 tests đạt. Chưa mở máy; mã chưa kiểm: K7-05…K7-11.
- **Lệch hi-fi/đặc tả (có chủ ý):** (1) cấp/thu hồi quyền quản trị có **hộp xác nhận kiểu MSG19** (đặc tả 3b và hi-fi chỉ có nút) vì thao tác ảnh hưởng quyền và thu hồi phiên; mở khóa không hỏi lại; (2) màn chi tiết thêm hàng "Lý do khóa" khi tài khoản đang bị khóa (API trả `lockReason`, hi-fi không vẽ); (3) tài khoản **Chờ xác thực** không có nút thao tác (đặc tả chỉ cho khóa/mở khóa/đổi vai trò; backend chỉ nhận `active|disabled`); (4) không có nút "Khóa tài khoản" ở chính tài khoản đang đăng nhập (backend từ chối 422); (5) tab đếm và dòng "Hiển thị 1–n / n" tính trên kết quả đã tìm, không phân trang giao diện (đọc hết các trang, tối đa 1000 tài khoản); (6) chữ "Không tìm thấy tài khoản." ở chi tiết là chữ giao diện; (7) tab Chờ xác thực dùng chip xám.

**30/11/2026 · K7.2 UC25 Cấu hình hệ thống (Orchestrator tự làm, không giao Worker; chưa chạy trên máy).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho UC25 · 01 (`2459:1883`), sheet sửa của UC25 · 02 (`2541:2095`) và ô Thông tin UC (`2459:1872`); UC25 · 03 chỉ khác 01 ở toast MSG10 nên không gọi riêng. Quyết định hi-fi 28/11: bỏ chế độ chỉ đọc, vẽ luồng sửa theo mục "Cấu hình vận hành" (MSG27, D09).
- **Kiểm chứng D09 trên backend thật** (script giới hạn hai khóa, khôi phục và đối chiếu): đổi `group.maxMembers` 10 → 12 đọc lại đúng (200 `{updated:1}`); `suggest.weights` {0,5; 0,3; 0,2} được nhận (tổng làm tròn bằng 1); 99 bị 400 mã 2002 "Tham số ngoài miền cho phép" và giá trị không đổi; khôi phục cả hai khóa (`updated: 2`) và đã đọc lại giống ban đầu (10 và {r 0,6; e 0,3; f 0,1}); không đổi tham số nào khác. Ngưỡng θ theo OpenAPI là **0,3–1** (khớp đặc tả; ghi nhầm "0–1" ở mục K7.0 đã sửa).
- **Đã dựng:** `features/admin/configs.ts` (`CONFIG_DEFS` mười tham số đúng thứ tự hi-fi kèm miền, `displayValue` "3 ngày"/"0,6; 0,3; 0,1", `parseInputs` kiểm miền ở máy khách trước khi gọi D09: số nguyên, giờ `05:00–21:00`, θ tối đa 2 chữ số thập phân nhận dấu phẩy, trọng số mỗi giá trị 0–1 và tổng bằng 1, `msg27` nguyên văn Phụ lục C, `changeSummary` "Thay đổi: 10 → 12. Có hiệu lực cho lần xử lý kế tiếp.", `configSaveError`), `ConfigSheet` (UC25 · 02: tiêu đề tham số, phụ đề "Miền hợp lệ 2–30 · UC06", ô "Giá trị mới *", "Giá trị hiện tại: 10", tóm tắt cũ → mới, "Hủy"/"Xác nhận"; trọng số có ba ô R, E, F), `app/admin/configs` (UC25 · 01: danh sách mười hàng; lưu bằng D09 một tham số mỗi lần, toast MSG10, làm mới danh sách, mất mạng MSG33 + "Thử lại"), mục "Cấu hình hệ thống" ở hub đã nối.
- **Kiểm tra:** `npx tsc --noEmit` sạch; test mới `admin-configs-logic` (10) và `admin-configs` (8), sửa `admin-home`; chạy toàn bộ `npx jest --runInBand`: 72 suites / 614 tests đạt. Chưa mở máy; mã chưa kiểm: K7-12…K7-15.
- **Lệch hi-fi/đặc tả (có chủ ý):** (1) trọng số cần **ba ô** (R, E, F) thay cho một ô "Giá trị mới" của hi-fi; (2) câu tóm tắt bỏ phần chú thích "(sai → MSG27)" của hi-fi, thay bằng MSG27 thật dưới ô khi sai; (3) "Xác nhận" bị tắt khi giá trị chưa đổi (hi-fi không vẽ); (4) sửa **từng tham số một** (đặc tả cho phép nhiều tham số nguyên tử, hi-fi chỉ một ô mỗi lần); (5) "Hủy" có nền Gray/01 như hi-fi nhưng dùng nút secondary với style ghi đè; (6) lịch sử cấu hình (`audit-logs` D10) chưa có màn (không có trong hi-fi); (7) app vẫn dùng hằng số 10 thành viên và 28 ngày (đã chốt không đọc từ cấu hình), nên đổi hai tham số này không đổi hành vi giao diện người dùng cho tới khi chỉnh hằng số: ghi để báo Hiếu/Mạnh.

**30/11/2026 · K7.3 UC23 Danh mục dùng chung (Orchestrator tự làm, không giao Worker; chưa chạy trên máy).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho UC23 · 02 (`2457:2098`), 03 (`2457:2187`) và ô Thông tin UC (`2457:2017`). Hi-fi chỉ vẽ Loại mặt hàng; ghi chú 28/11 nói rõ **Đơn vị đo, Công thức mẫu, Thực phẩm dùng chung dùng cùng giao diện danh sách và biểu mẫu như Loại mặt hàng** (Sub Header có phụ đề "Danh mục dùng chung", hàng "Thêm …" nét đứt, hàng kèm chip, biểu mẫu với thanh nút dưới: "Lưu" + "Ngừng sử dụng"). Ba mục còn lại dựng theo mẫu đó và đặc tả (đã chốt 30/11).
- **Thăm dò D03–D07, D11 trên backend thật** (dữ liệu thử "Thử K73…", dọn sau; xem "Dữ liệu thử còn sót"):
  1. Tên trùng (không phân biệt hoa thường) → **409 mã 4003** "Dữ liệu đã tồn tại" cho loại, đơn vị, thực phẩm → hiện MSG02 dưới ô tên.
  2. **Loại và đơn vị: PUT không cần If-Match** và không có `version` trong danh sách; phản hồi `{id, version}`. **Thực phẩm và công thức mẫu: PUT bắt buộc `If-Match`** (thiếu → 400 mã 2002).
  3. DELETE loại **đang có thực phẩm** → 422 mã 4004 "Dữ liệu không hợp lệ" (kể cả khi thực phẩm đã Ngừng sử dụng) → MSG22 và chỉ ngừng sử dụng (PUT `active:false`). DELETE đơn vị chưa dùng xóa hẳn (200); DELETE thực phẩm là **xóa mềm** (200, trạng thái thành `inactive`, `version` tăng); DELETE công thức mẫu xóa hẳn (`{deleted:true}`).
  4. Đơn vị: hệ số 0 hoặc 5 chữ số thập phân → 400 mã 2002 "Hệ số đơn vị không hợp lệ"; gửi hệ số dạng chuỗi được; **đổi nhóm đại lượng của đơn vị chưa dùng được chấp nhận**; đơn vị cơ sở: `g`, `ml`, `cái` (`is_base`, hệ số 1). Danh sách đơn vị trả snake_case và có đơn vị `bó`, `bìa` hệ số 1 nhóm số đếm.
  5. Thực phẩm: tạo vào loại đã **ngừng sử dụng vẫn được** (backend không chặn); PUT **không gửi `shelfLives` thì giữ nguyên hạn dùng gợi ý** (đã kiểm bằng Q02); danh sách D03 không trả `shelfLives` → app chỉ cho nhập hạn gợi ý khi **thêm mới** (một giá trị cho vị trí mặc định), không sửa được hạn gợi ý của thực phẩm đã có (chưa rõ PUT có thay hay gộp). Hiện 17 thực phẩm, đều dùng chung, đang dùng; **chưa có thực phẩm chờ duyệt** nên `POST …/review` (duyệt, gộp) chỉ kiểm được rằng thực phẩm dùng chung đang dùng trả 409 (đúng vì không ở trạng thái chờ duyệt); luồng duyệt/gộp **chưa kiểm với dữ liệu thật**.
  6. Công thức mẫu: tạo được (trạng thái `draft|published|hidden`, `kind: template`), **nguyên liệu chỉ nhận thực phẩm dùng chung** (thực phẩm riêng → 404), danh sách D07 gồm mọi trạng thái.
- **Đã dựng (chia theo biến thể):**
  - Dùng chung: `features/admin/catalog.ts` (MSG02 theo mẫu, MSG22 nguyên văn, chip Đang dùng/Ngừng sử dụng, `validateName`, `catalogFailure`/`catalogErrorMessage`), `CatalogParts.CatalogRow`, hàm ghi D03–D07/D11 trong `admin.ts`, hook `useAdminFoods`/`useAdminTemplates`.
  - **A · Loại mặt hàng** (`app/admin/categories`, `category`): danh sách chip, form "Tên loại *" (BR22), "Lưu", "Ngừng sử dụng"/"Dùng lại", "Xóa loại mặt hàng" (đang dùng → hộp thoại MSG22 với nút "Ngừng sử dụng").
  - **B · Đơn vị đo** (`features/admin/units.ts`, `app/admin/units`, `unit`): nhóm Khối lượng/Thể tích/Số đếm, dòng phụ "1 lạng = 100 g", hệ số hiển thị không dấu nghìn (1000, 0,0625) để đọc lại đúng, đơn vị cơ sở chỉ đọc hệ số 1 (BR16) không ngừng/xóa, **B3a**: đổi hệ số hoặc nhóm cần xác nhận lần hai, **B3b**: xóa đang dùng → MSG22 → Ngừng sử dụng, hệ số dương tối đa 4 chữ số thập phân (MSG02).
  - **Thực phẩm dùng chung** (`features/admin/foods.ts`, `app/admin/foods`, `food`): tìm theo tên, tab Tất cả/Chờ duyệt/Ngừng sử dụng kèm số lượng, chờ duyệt đứng đầu, chip Chờ duyệt (amber) và "Riêng của nhóm"; form tên, loại, đơn vị, vị trí mặc định, hạn gợi ý (thêm mới); chờ duyệt: "Duyệt thành thực phẩm dùng chung" (approve) và "Gộp vào thực phẩm có sẵn" (merge, chọn đích trong sheet tìm kiếm).
  - **C · Công thức mẫu** (`features/admin/templates.ts`, `app/admin/templates`, `template`): danh sách kèm tóm tắt "N công thức · a công bố, b nháp", chip Công bố/Nháp/Đã ẩn; biểu mẫu theo UC15 (tên, khẩu phần, thời gian, bữa, nguyên liệu, các bước, ghi chú; validate BR17 dùng lại `validateDraft`) kèm chọn trạng thái; nguyên liệu chọn từ thực phẩm dùng chung đang dùng, đơn vị cùng nhóm đại lượng; xóa qua hộp thoại. Hub UC23 · 01 đã nối cả bốn mục.
- **Kiểm tra:** `npx tsc --noEmit` sạch; test mới `admin-catalog-logic` (4), `admin-categories` (5), `admin-units` (11), `admin-foods` (9), `admin-templates` (9), sửa `admin-home`; chạy toàn bộ `npx jest --runInBand`: 77 suites / 653 tests đạt. Chưa mở máy; mã chưa kiểm: K7-16…K7-24.
- **Lệch hi-fi/đặc tả (có chủ ý):** (1) loại mặt hàng chỉ có tên và trạng thái (đặc tả UC23-A nêu biểu tượng, vị trí mặc định, số thực phẩm; API không có); (2) ba mục không có hi-fi nên bố cục tự dựng theo mẫu Loại mặt hàng; (3) "Xóa …" là chữ giao diện (hi-fi chỉ có "Ngừng sử dụng"); chạm Xóa hỏi xác nhận rồi mới gọi DELETE; (4) không hiển thị "số lượt lưu về bộ sưu tập" của công thức mẫu (API không trả); không có ảnh món cho công thức mẫu (chưa có Y03/Y04 cho `purpose` quản trị); (5) hạn dùng gợi ý chỉ nhập khi thêm thực phẩm (xem trên); (6) thực phẩm đang tạo vào loại đã ngừng sử dụng được backend chấp nhận, app chỉ liệt kê loại đang dùng (kèm loại hiện tại khi sửa); (7) danh sách đọc hết các trang một lần (tối đa 1.000 mục) và lọc ở máy khách.
- **Dữ liệu thử còn sót trên DB dev (khi thăm dò D03–D07):** loại **"Thử K73b"** (đã Ngừng sử dụng; loại có thực phẩm tham chiếu nên không xóa được), ba thực phẩm **"Thử K73 món2"**, **"Thử K73 shelf"**, **"Thử K73 x"** (đã xóa mềm, trạng thái Ngừng sử dụng, không xóa hẳn được) và các dòng nhật ký quản trị tương ứng; đơn vị và công thức mẫu thử đã xóa hẳn. Thực phẩm "Thử K73 x" từng được tạo nhầm (một lệnh thăm dò không ghi lại id) và đã dọn bằng cách xóa mềm. Chúng hiện trong tab Ngừng sử dụng/Tất cả ở màn Thực phẩm dùng chung; nên bỏ qua khi kiểm.

**30/11/2026 · K7.4 Hoàn thiện và rà BR23 (Orchestrator tự làm; chưa chạy trên máy).**
- **Rà BR23:** trước đây `_layout` gốc chỉ khai báo vài route trong `Stack.Protected`; các màn còn lại (`cook`, `expiring`, `statistics`, `recipe-*`, `shopping-*`, `lot-edit`, `meal-edit`, `pantry-*`, `stock-items`) tự đăng ký **không có chặn**, nên quản trị viên (và cả người chưa đăng nhập) có thể mở bằng liên kết sâu. Đã chuyển danh sách route sang `features/auth/routeAccess.ts` (nhóm công khai, dùng chung, chỉ người dùng, chỉ quản trị viên) và `_layout` gốc sinh `Stack.Screen` từ đó; thêm test `route-access` kiểm **mỗi tệp trong `src/app` thuộc đúng một nhóm** (thêm màn mới mà quên khai báo thì test đỏ).
- **Kiểm chứng backend (đọc-only):** tài khoản admin gọi được `/me`, `/me/settings`, `/me/notifications`, `/catalog` (nên Hồ sơ, Cài đặt, Đổi mật khẩu dùng chung chạy cho quản trị viên); `/spaces` vẫn 404.
- **Rà làm mới cache:** mọi thao tác ghi ở trang Quản trị làm mới khóa `['admin', …]` tương ứng (users, configs, categories, units, foods, templates); ghi đơn vị còn làm mới `['catalog']` và ghi công thức mẫu làm mới `['recipes']` (chỉ có tác dụng trong phiên của chính quản trị viên). **Lưu ý:** người dùng ở máy khác giữ `useCatalog` tối đa 1 giờ (staleTime), nên loại/đơn vị mới hoặc đã ngừng sử dụng có thể chưa hiện ngay (chấp nhận, ghi cho tester).
- **Tài liệu:** cập nhật dòng "Quản trị viên đăng nhập hiện vào cùng khung tab…" ở `../AGENTS.md` (trang Quản trị đã dựng); thêm K7-25, K7-26 vào `TESTER.md` và sửa K7-03.
- **Kiểm tra:** `npx tsc --noEmit` sạch; thêm `route-access` (2); chạy toàn bộ `npx jest --runInBand`: 78 suites / 655 tests đạt. Chưa mở máy.
- **Còn lại của K7:** kiểm K7-01…K7-26 trên máy (gộp sau); lịch sử cấu hình (`audit-logs` D10) không có hi-fi nên chưa dựng; báo Mạnh các lệch UC23–UC25 (xem K7.1–K7.3).

### Nhật kí triển khai K6

**30/11/2026 · K6.0 Nền tìm kiếm UC20 (Orchestrator tự làm, không giao Worker; chưa có giao diện, chưa chạy trên máy).**
- **Thăm dò Q01 trên backend thật** (script ngoài dự án, chỉ đọc, tài khoản Hiếu, nhóm Gia đình):
  1. Phản hồi `data = {items, facets, filterFacets}`, con trỏ ở `meta.nextCursor` (client đã đọc ra `nextCursor`). `facets` = số kết quả **theo loại trên toàn tập khớp** (`food`, `lot`, `recipe`; loại không có thì vắng khóa, vd. `{"food":0,"lot":6,"recipe":0}`), không phụ thuộc `limit`. `filterFacets` = đếm theo `categoryId`, `location`, `expiryState` trên tập khớp (dùng được cho số đếm trong sheet lọc).
  2. `items` hỗn hợp, **xếp theo tên** (không theo loại); `limit` (≤100, mặc định 20) tính trên tổng số mục nên một trang có thể thiếu loại → app tải trang kế bằng cursor và gom nhóm ở máy khách (`groupResults`, `mergePages`).
  3. Tìm **không dấu và theo tiền tố/chứa**: `ca chua` → Cà chua (thực phẩm), 2 lô, công thức "Trứng xào cà chua"; `Cà` khớp cả Cá lóc, Cá basa (bỏ dấu); `canh` chỉ ra công thức. Không khớp → 200 với ba mảng rỗng (hiện MSG18, không phải lỗi). `q` > 100 ký tự → 400 mã 2002; `location` sai → 400 mã 2002 (app cắt `q` ở 100).
  4. **Bộ lọc loại thực phẩm/vị trí/trạng thái chỉ áp cho lô** (và loại áp cho thực phẩm): có `location` hoặc `expiryState` thì `food` và `recipe` về 0, chỉ còn `lot`; có `categoryId` thì còn `food` và `lot`, không còn `recipe`. Nhiều giá trị cùng nhóm là "hoặc" (`expiryState=expiring,expired` → 7 lô), khác nhóm là "và"; do backend xử lý nên app không tự lọc lại.
  5. **Mục `lot` không có `expiryState`** (chỉ `expiresOn`) → app tự suy ra theo BR12 bằng ngưỡng N của người dùng (`lotExpiryState`: quá hạn nếu còn <0 ngày, sắp hết hạn nếu ≤N ngày); N lấy từ `GET /me/settings` (`reminderDays` rồi `defaultReminderDays`, mặc định 3). Mục `lot` có `name`, `quantity` (chuỗi), `unitId`, `location`, `expiresOn`, `foodId` (chạm → thực phẩm UC12 · A2).
- **Đã dựng:** `features/search/search.ts` (kiểu, `fetchSearchPage` Q01, `normalizeQuery`, `hasCriteria` (ô trống không bộ lọc thì không gọi), `groupResults`, `mergePages`, `lotExpiryState`, `toggleValue`, `removeFilterValue`, `activeFilterTags` cho thẻ "×" hi-fi 04), `features/search/queries.ts` (`useSearch` bằng `useInfiniteQuery`, khóa `['search', spaceId, term, filter]` tách khỏi danh bạ thực phẩm; `useReminderThreshold`). Dùng lại `PantryFilter`/`filterCount` của tủ lạnh; export thêm `filterQuery` ở `fridge.ts`.
- **Kiểm tra:** `npx tsc --noEmit` sạch; test mới `search-logic` (8 ca) đạt.
- **Còn lại:** `invalidateQueries` cho khóa `['search']` ở các thao tác ghi tủ/công thức làm ở K6.2; debounce gõ, `SearchBar`, route và sheet lọc ở K6.1.

**30/11/2026 · K6.1 Giao diện UC20 (Orchestrator tự làm; chưa chạy trên máy).**
- **Quy trình Figma:** nạp skill `figma-design-to-code`, `get_design_context` cho UC20 · 01 (`2316:1847`), 02 (`2316:1973`), 03 (`2316:2097`), 04 (`2526:2147`). Dùng lại `SearchBar` (đã có ở Trang chủ, nay có `onPress`), `SearchInput` (thêm `autoFocus`), `FoodRow`, `Pill`, `FilterSheet` của tủ lạnh (thêm `subtitle`, `dimEmpty`), `Icon` (filter, clear, image, chevron đã có).
- **Đã dựng:** route `app/search.tsx` (thanh Quay lại + ô gõ + nút lọc; làm trễ 300 ms; thẻ lọc `Pill` "Tên ×"; trạng thái gợi ý/đang tải/lỗi MSG33 + "Thử lại"/rỗng MSG18 + "Xóa bộ lọc"; tự tải các trang kế đến hết), `features/search/ResultSections.tsx` (ba nhóm), `features/search/rows.ts` (`buildLotRows`: gộp lô theo thực phẩm khi không lọc vị trí/hạn, từng lô khi có lọc; `foodRowSubtitle`), `useSearch` giữ kết quả cũ khi đổi từ khóa (`keepPreviousData`), route `search` vào `USER_ROUTES`.
- **Kiểm tra:** `tsc` sạch; test mới `search-rows` (4), `search-screen` (7). Chưa mở máy: K6-01…K6-03.
- **Lệch hi-fi/đặc tả (có chủ ý):** (1) thẻ công thức **không có dòng mô tả** ("4 nguyên liệu · đủ nguyên liệu", "thiếu 1: me") vì Q01 chỉ trả tên công thức; (2) số trong tiêu đề nhóm là **số dòng hiển thị** (lô gộp theo thực phẩm), không phải `facets` (đếm theo lô); (3) hi-fi 04 ghi "Lô HSD 09/12/2025"; app dùng định dạng ngắn của `lotSubtitle` ("Lô HSD 09/12 · …"); (4) sheet lọc không có số đếm cho vị trí/hạn (hi-fi cũng không) và loại 0 kết quả bị làm mờ và tắt; (5) hi-fi không vẽ trạng thái chưa nhập/đang tải/lỗi: dùng chữ giao diện "Nhập tên thực phẩm hoặc món ăn để tìm."; (6) mục danh mục mở `/pantry-add` (điền sẵn ở K6.2); (7) hai loại thực phẩm đang có (Rau củ, Thực phẩm khác) nên sheet chỉ có hai chip loại; (8) lọc ghi nhớ chỉ trong phiên màn hình (K6.2 chỉ cần xác nhận).

**30/11/2026 · K6.2 Nối UC20 (Orchestrator tự làm; chưa chạy trên máy).**
- **Điền sẵn UC11 · B3:** chạm mục danh mục mở `/pantry-add` với tham số `foodId`; `pantry-add` tìm thực phẩm trong danh bạ (`useFoodDirectory`, cache 5 phút) rồi gọi `pickFood` một lần (tên, đơn vị, vị trí mặc định, hạn gợi ý theo `shelfLives`). Không có `foodId` (mở từ nơi khác) thì hành vi cũ. Chờ danh bạ tải xong nên có thể trễ một nhịp ngắn khi mở lần đầu.
- **Làm mới cache:** khóa `['search']` thêm vào mọi nơi đã làm mới `['food-lots']` (nhập tủ `pantry-add`, cất hàng đã mua `stock-items`, sửa lô `lot-edit`, dùng/bỏ lô `LotActions`, xác nhận nấu `COOK_INVALIDATE_KEYS`) và vào bộ làm mới công thức (`features/recipes/queries.ts`: thêm/sửa/xóa công thức), vì màn tìm kiếm vẫn nằm dưới màn vừa mở trong ngăn xếp.
- **Bộ lọc ghi nhớ trong phiên màn hình:** trạng thái bộ lọc và từ khóa giữ ở màn `search` suốt lúc còn mở (quay lại từ chi tiết vẫn còn); thoát màn thì bỏ. Không lưu lâu dài (hi-fi không yêu cầu).
- **Kiểm tra:** `tsc` sạch; thêm ca điền sẵn ở `pantry-add` (và mock `useLocalSearchParams`, `useFoodDirectory` cho test cũ), cập nhật `search-screen`. Chưa mở máy: K6-01…K6-03.
- **Còn lại:** thao tác sửa/xóa công thức qua `useInvalidateRecipes` đã bao gồm; thêm thực phẩm riêng mới (E05) làm mới danh bạ qua `['food-suggest']`, chưa làm mới `['search']` ở màn tìm kiếm đang mở (hiếm: thực phẩm mới chỉ hiện sau khi gõ lại).

### Nhật kí kiểm tra K1 trên máy (08/12/2026, Android SM-G610F API 27)

Cách làm: Metro + backend local, `adb reverse` 8082/58080/59000; mất mạng thật giả lập bằng `adb usb` sau khi màn đã tải (gỡ reverse không cắt kết nối đang mở). Camera và quét QR do người thực hiện cầm máy.

**Đạt (đã xóa khỏi TESTER.md):**
- K1-01 UC01 · E01: MSG03 đúng chữ; nút "Đăng nhập bằng email này" chuyển sang Đăng nhập (xem Còn mở a).
- K1-02 UC01 · E03 hết hạn/sai 5 lần, gửi lại mã (nút mờ 60 giây rồi gửi được).
- K1-07 UC04 · quản trị viên: đăng nhập `admin@example.com` vào trang Quản trị không có tab (BR23); Cài đặt chỉ còn Nhắc hạn dùng và Giờ nhắc, ẩn Phân công mua sắm và Hoạt động nhóm.
- K1-08 UC04 · MSG24 chặn xóa tài khoản trưởng nhóm còn thành viên; xóa tài khoản thành công về Màn chào, đăng nhập lại báo sai.
- K1-09 UC06 · quét QR bằng camera: mã được nhận và chuyển sang bước tham gia (có chủ ý, không tự xác nhận).
- K1-10 UC05 · ảnh nhóm tải lên được (xem Còn mở b).
- K1-11 UC06 · MSG07 (mã hết hạn), MSG08 (đã ở nhóm khác), MSG09 (nhóm đủ thành viên; xem Còn mở c).
- K1-12 UC06 · "Chia sẻ" mở bảng chia sẻ hệ điều hành, nút có icon.
- K1-13 UC07 · chuyển quyền ở MSG24, cả biến thể một thành viên và nhiều thành viên.
- Một phần: K1-03 (mất mạng → MSG33 đúng; tài khoản bị khóa hiện "Tài khoản bị khóa"), K1-04 (mã OTP sai → MSG04 đúng), K1-05 (chụp ảnh bằng camera, lưu được), K1-06 (Hồ sơ mất mạng → MSG33). Phần còn lại giữ trong TESTER.md.

**Còn mở (chưa sửa):**
a. (Đã sửa 08/12/2026: truyền `email` qua tham số tới Đăng nhập, ô email điền sẵn.) UC01 · E01: nút "Đăng nhập bằng email này" (`src/app/register.tsx`) không truyền email sang màn Đăng nhập nên ô email trống.
b. (Đã sửa 09/12/2026, xem mục dưới.) Ảnh nhóm và ảnh thành viên: backend lưu `avatarObjectId` nhưng giao diện chỉ hiện chữ cái đầu (`src/app/group.tsx`); đã có trong "Treo kỹ thuật" của RESULT.
c. (Đã sửa 08/12/2026: trưởng nhóm đọc `maxMembers` từ G05 cho màn Gia đình và MSG09 khi tạo mã; người tham gia không có nguồn số nên MSG09 bỏ phần "(N người)"; bỏ `MAX_MEMBERS_DEFAULT`; thành viên thường chỉ thấy số hiện tại, không hiện "/tối đa".) MSG09: số tối đa cố định 10 (`MAX_MEMBERS_DEFAULT` ở `features/groups/groups.ts`), không đọc `group.maxMembers`; khi quản trị đổi cấu hình, chữ MSG09 sai số (đã thử đặt 3).
d. (Đã sửa 08/12/2026: dùng `accountErrorMessage`, mất mạng hiện MSG33.) Cài đặt thông báo (`src/app/settings.tsx`, `account.ts` `saveFailed`) khi mất mạng hiện "Không thể lưu thay đổi. Vui lòng thử lại." thay vì MSG33 như Hồ sơ.
e. (Đã đóng 09/12/2026: MSG06 đạt trên máy.) Kịch bản K1-03 cũ ghi "Quân → MSG06" lệch với app: backend trả 403/3005 "Tài khoản bị khóa" cho tài khoản bị quản trị khóa; MSG06 ứng với 423/3004 (sai mật khẩu quá nhiều lần, khóa tạm 15 phút). Đã sửa kịch bản trong TESTER.
f. (Đã đóng 09/12/2026: kiểm bằng unit test và API, người thực hiện đồng ý.) K1-05 E02 (ảnh sai định dạng/quá 5 MB) không đạt được qua giao diện vì bộ cắt ảnh mã hóa lại ảnh.
g. (Đã sửa 09/12/2026, xem mục dưới.) Mở app lạnh khi mất mạng: header trống, Hồ sơ rỗng, nút Lưu tắt (đã biết, chưa sửa).

Dữ liệu thử còn lại trên DB local: tài khoản k1b, k1c, k1d (@example.com) và các nhóm "K1 …"; `group.maxMembers` đã trả về 10.

### Sửa K1 "Còn mở" b, e, f, g (09/12/2026)

Phương án người thực hiện chốt: g chỉ báo lỗi và "Thử lại" (không lưu bộ nhớ đệm ra máy, vì ngoại tuyến ngoài phạm vi); b chỉ header, Hồ sơ, màn Gia đình; f kiểm bằng unit test và API.

- **g:** `focusManager` nối `AppState` ở `_layout` gốc (app quay lại foreground thì tải lại truy vấn cũ hoặc lỗi). `TabHeader`: hồ sơ hoặc danh sách không gian tải lỗi khi chưa có dữ liệu thì bộ chọn hiện "—", avatar xám, banner MSG33 (hoặc "Không thể tải dữ liệu. Vui lòng thử lại." khi không phải mất mạng) kèm "Thử lại" (tải lại hồ sơ, không gian, hộp thư). Hồ sơ: lỗi thì chỉ hiện banner kèm "Thử lại", không hiện form rỗng; đang tải thì "Đang tải hồ sơ…". Cài đặt: lỗi tải lần đầu có "Thử lại". `Banner` thêm `actionLabel`/`onAction`; câu lỗi tải chung ở `features/home/loadError.ts`. Trang Quản trị (`AdminHeader`) chưa có banner lỗi tải (ngoài phạm vi đã chốt).
- **b:** component `components/Avatar.tsx` (ảnh qua Y05 với khóa `['media-url', id]` dùng chung với `MediaImage`; không có ảnh hoặc lỗi thì chữ cái đầu nền xanh, chưa có tên thì nền xám). Dùng ở `AppHeader`, `AdminHeader`, Hồ sơ (bỏ khóa riêng `['avatar', …]`), màn Gia đình (ảnh nhóm 56 px, ảnh thành viên 36 px). Giữ chữ cái ở `group-join-confirm` (API không trả ảnh), UC24 (quản trị viên không có quyền đọc ảnh người dùng), người được giao ở `ItemRow`.
- **f:** Gọi Y03 thật bằng `curl` (tài khoản Hiếu): `image/jpeg` 6 291 456 byte và `image/gif` đều trả 400/2002 "Ảnh JPEG hoặc PNG tối đa5MB"; `image/jpeg` 1000 byte trả 201. Phát hiện app hiện nguyên câu backend thay vì chữ E02 → thêm `isRejectedImage` (400) trong `media.ts`; Hồ sơ hiện `AVATAR_ERROR` và không gọi PATCH `/me`. Unit test: `validateAvatar` (sai định dạng, quá 5 MB, thiếu `mimeType`, 0 byte, đúng 5 MB) và luồng backend từ chối ảnh.
- **e:** không sửa code.

Kiểm: `npx tsc --noEmit` sạch; `npx jest` 82 suites / 687 tests đạt (thêm `avatar-header.test.tsx`, test mới ở `profile`, `settings`).

Kiểm trên Android SM-G610F (09/12/2026), backend `make run`, Metro riêng cổng 8083 với `EXPO_PUBLIC_API_URL=http://127.0.0.1:58080`:
- b đạt: avatar Hiếu ở header và Hồ sơ hiện ảnh; màn Gia đình hiện ảnh nhóm, ảnh Hiếu, Đức, Mạnh chữ "M", "3/10 thành viên"; quản trị viên không ảnh hiện chữ "Q".
- g đạt: mở app lạnh khi không tới được API → Trang chủ có "—", avatar xám, banner MSG33 kèm "Thử lại"; nối lại rồi "Thử lại" tải đủ; lần khác nối lại rồi đưa app ra nền và mở lại thì tự tải (không cần bấm). Hồ sơ và Cài đặt hiện banner kèm "Thử lại", bấm sau khi nối lại thì tải được.
- K1-06 đạt: đổi ngưỡng nhắc khi mất kết nối → MSG33, giá trị quay về 3 ngày.
- K1-03 (e) đạt: k1b@example.com sai mật khẩu, lần 1–4 trả 401, lần 5 trả 423 → MSG06 đúng chữ, nút Đăng nhập tắt (lần bấm thứ 6 không gửi request).

**Lưu ý khi kiểm:** Metro cổng 8082 đang chạy từ phiên iPhone (09/12) đã nhúng `EXPO_PUBLIC_API_URL=http://192.168.1.220:58080`, nên Android chạy bundle đó luôn "mất mạng" dù có `adb reverse`. Biến `EXPO_PUBLIC_*` gắn lúc đóng gói: đổi máy thử thì khởi động Metro với URL tương ứng (hoặc chạy thêm một Metro ở cổng khác như lần này). Sau `adb usb`, Samsung hiện hộp thoại "Attention" chặn các lần chạm cho tới khi bấm OK. Gỡ `adb reverse` không cắt kết nối keep-alive đang mở; muốn cắt hẳn dùng `adb usb` rồi chỉ nối lại cổng Metro.

**Dữ liệu thử còn lại:** ảnh đại diện mẫu (PNG sọc) của Hiếu, Đức và ảnh Nhóm Gia đình (gắn qua API); k1b@example.com bị khóa tạm 15 phút (tự hết); một đối tượng ảnh `pending` từ lần gọi Y03 hợp lệ (tự hết hạn).

---

### Nhật kí kiểm tra K2 trên máy (09/12/2026, Android SM-G610F API 27)

Kế hoạch (người thực hiện chốt 09/12): 8 vòng, báo sau mỗi vòng; dữ liệu sandbox riêng, giữ seed (UC08/UC09 dùng danh sách "Thử …" trong Nhóm Gia đình, tủ lạnh dùng không gian Cá nhân); Metro Android cổng 8083. Vòng 1 UC08 một máy (K2-01, 04, 05, 06); 2 đánh dấu đã mua (K2-14, 15, 16, 11); 3 phân công (K2-07, 10, 08); 4 cất vào tủ (K2-23, 24, 26, 25-E04); 5 nhập tay (K2-27…30); 6 xem/lọc tủ (K2-17, 18, 19, 21, 22); 7 điều chỉnh lô (K2-31…36, 38); 8 mất mạng và MSG35 (K2-02, 03, 09, 12, 13, 20, 25/29 phần mạng, 37). Lỗi tìm được: ghi "Còn mở", báo trước khi sửa.

Công cụ: `scripts/interactive/sandbox.mjs shopping` (danh sách "Thử mua lập" Đang lập 5 mặt hàng gồm "Rau thơm các loại" tên tự do; "Thử mua đi chợ" có Hành lá đã cất tủ), `lib.mjs` thêm `familySpaceId`, `must`, `mergeCtx`; `adb.sh` dùng cổng 8083 và thêm `launch`.

**Vòng 1 · UC08 một máy**
- K2-01 đạt: "Tạo danh sách" với tên và ngày hôm nay → mở chi tiết "Thu K2-01" Đang lập; link "Hoặc tạo từ danh sách cũ ›" mở màn sao chép với nguồn "Đi chợ cuối tuần · 30/11/2026", đúng danh sách hoàn tất gần nhất ở backend.
- K2-06 đạt: ngày 01/12/2026 → "Ngày dự kiến mua không hợp lệ: không được ở quá khứ." dưới ô (đúng mẫu MSG02); 15/12/2026 lưu được, toast "Đã lưu thay đổi.".
- K2-05 đạt: Cà chua "0,555" → MSG16 nguyên văn dưới dòng đó, không có request; sửa "1,5" thì lỗi biến mất, "Tạo" sinh danh sách "Thu K2-05" có Cà chua 1,5 kg (backend xác nhận: copy rồi PATCH số lượng).
- K2-04 **không đạt** (xem L1): sửa Cà chua (2 kg, ghi chú) → banner "Không thể lưu mặt hàng. Vui lòng thử lại.", backend 400. Phần còn lại đạt: ô đơn vị chỉ đọc; xóa Trứng gà qua hộp thoại "Xóa mặt hàng?" (backend còn 4 mặt hàng); mặt hàng tên tự do "Rau thơm các loại" sửa số lượng lưu được; chạm Hành lá đã cất tủ → toast MSG32 nguyên văn, không mở form.

**Còn mở (vòng 1):**
- L1 (**đã sửa 11/12/2026**: sửa mặt hàng chỉ gửi `name` khi không có `foodId`; Jest thêm ca tên tự do; K2-04 đạt lại trên máy: Cà chua 2 kg + ghi chú lưu được, backend xác nhận) `shopping-item-add.tsx` luôn gửi `name` khi sửa; backend từ chối mọi `name` với mặt hàng thuộc danh mục, kể cả khi không đổi (400/2002 "Không đổi tên thực phẩm danh mục"). Gọi API không có `name` thì 200. Hướng sửa: chỉ gửi `name` khi mặt hàng không có `foodId`; thêm Jest.
- L2 (**đã sửa 11/12/2026**: `shopping-copy.tsx` chừa chỗ cuối theo chiều cao bàn phím và cuộn dòng đang nhập lên sau `keyboardDidShow`; đạt trên máy, ô Cà chua nằm trên bàn phím) màn "Tạo từ danh sách cũ" không cuộn ô số lượng lên khi bàn phím số mở, ô Cà chua (dòng 3/4) bị bàn phím che.

Dữ liệu thử còn lại: danh sách Đang lập "Thu K2-01", "Thu K2-05", "Thử mua lập", "Thử mua đi chợ" (Hành lá đã cất tủ tạo một lô Hành lá ở Ngăn rau củ của Nhóm Gia đình). Danh sách nhầm "Thu K20,555" (do thao tác adb trượt ô) đã xóa.

**Vòng 2 · Đánh dấu đã mua (11/12/2026)**
- K2-16 đạt: chạm ô tròn mặt hàng "Đã có trong tủ" (Hành lá) → toast MSG32 nguyên văn, backend không đổi.
- K2-15 đạt: đánh dấu mặt hàng chưa mua cuối của "Thử mua đi chợ" → danh sách chuyển "Hoàn tất" (backend `purchased` cả hai); sau đó chạm ô tròn Sữa tươi không hoàn tác được (backend vẫn `purchased`); hiện nút "Cất 1 mặt hàng đã mua vào tủ". Chưa xác nhận danh sách hiện ở tab Lịch sử (làm khi kiểm K2-01 lịch sử ở vòng khác nếu cần).
- K2-14 đạt (phần không cần mất mạng): số lượng "0,555" → MSG16 trong sheet, không gọi API; đơn giá "5,5,5" → "Đơn giá không hợp lệ: nhập số không âm."; sửa 0,8 kg × 60.000 → dòng "Đã mua bởi Hiếu · 02:50 · 48.000 ₫", backend `actualQuantity 0.8`, `unitPrice 60000`, toast MSG10. Phần mất mạng gộp vào vòng 8.
- K2-11 đạt một phần: Rau muống giao cho Đức → Hiếu chạm ô → hộp thoại "Mua thay?" đúng MSG12; "Hủy" giữ nguyên (`assigned`); "Mua thay" → `purchased`, `purchasedBy` Hiếu, `assigneeId` vẫn Đức, mở sheet số lượng. **Đức không nhận thông báo mua thay** (xem L4).

**Còn mở (vòng 2):**
- L3 (**đã sửa 11/12/2026**: `parseVnd` chỉ nhận số thuần hoặc nhóm nghìn hợp lệ (1.234.567), lỗi tự xóa khi gõ lại ở `PurchaseSheet`; Jest thêm ca; đạt trên máy: "1.2.3" báo lỗi, lỗi mất khi sửa) đơn giá "1.2.3" được hiểu là 123 (dấu chấm bị coi là phân cách nghìn) và lưu 123 ₫ mà không báo lỗi; chữ "Đơn giá không hợp lệ" còn hiện đỏ sau khi đã sửa thành giá trị đúng cho tới khi bấm Xong (không xóa lỗi khi gõ lại).
- L4 (backend, lệch đặc tả; **người thực hiện chốt 11/12/2026: ghi nhận là lệch đặc tả do lỗi thiết kế backend và yêu cầu backend bổ sung thông báo mua thay; app không sửa**): chương 3 (bảng chuyển trạng thái S12, bước 2a UC09) nói mua thay phải gửi thông báo cho người được giao, nhưng `inventory/shopping.go` (purchase) không đưa sự kiện nào vào hàng đợi; hộp thư của Đức chỉ có thông báo giao việc (19:52), không có thông báo mua thay. Theo quy ước "không sửa backend", cần người thực hiện quyết định (ghi lệch hay yêu cầu backend sửa).

**Vòng 3 · Phân công (11/12/2026)**
- K2-07 đạt: nhấn giữ một mặt hàng mở chế độ chọn ("Đã chọn 1"), chọn thêm Trứng gà và Sữa tươi → "Giao 3 mặt hàng cho" liệt kê Hiếu (Trưởng nhóm), Đức, Mạnh kèm số mặt hàng đang giao → chọn Đức, "Giao việc": backend cả ba `assigned` cho Đức. Đăng nhập Đức (thành viên): cả ba dòng hiện "Giao cho Đức" kèm avatar chữ Đ; nhấn giữ không vào chế độ chọn nhiều (chỉ mở form sửa mặt hàng).
- K2-10 đạt (hộp thư trong app; push thật chờ FCM): hộp thư Đức sau khoảng 5 giây có "Phân công mua sắm — Bạn được giao mua 3 mặt hàng trong danh sách Thử mua lập" (gộp thành một thông báo).
- K2-08 đạt: Hiếu mở chế độ chọn rồi "thiết bị B" chuyển quyền trưởng nhóm sang Đức; Hiếu bấm Phân công → Mạnh → "Giao việc": hộp thoại "Không có quyền" + "Bạn không có quyền thực hiện thao tác này." nút "Đã hiểu"; backend giữ nguyên (Rau thơm vẫn giao cho Đức). Đã trả quyền trưởng nhóm lại cho Hiếu bằng API.
- Quan sát (không phải lỗi): với mặt hàng đã giao, sheet "Giao … cho" mặc định chọn "Bỏ phân công"; thành viên thường vẫn mở được form sửa mặt hàng bằng nhấn giữ (đặc tả không cấm).

**Vòng 4 · Cất vào tủ (11/12/2026)**

Công cụ: `sandbox.mjs stock` dựng ở Nhóm Gia đình hai danh sách "Thử cất C" (Cà chua, Thịt ba chỉ, Sữa tươi đã mua; "Rau thơm các loại" tên tự do chưa mua để người thực hiện đánh dấu mặt hàng cuối) và "Thử cất D" (Cá lóc đã mua, Trứng gà chưa mua, dùng cho E04); `adb.sh open "shopping-list?id=<id>"` mở danh sách bằng deep link.
- K2-23 đạt: nút "Cất 3 mặt hàng đã mua vào tủ" → màn rà soát đúng hi-fi (Cà chua Ngăn rau củ HSD 18/12 = mua + 7 ngày, ghi "đề xuất theo vị trí"); sau khi đánh dấu mặt hàng cuối thì nút thành "Cất 4 …". "Xác nhận" (đã bỏ qua dòng Rau thơm) → màn "Đã cất vào tủ lạnh", 3 lô mới kèm vị trí, HSD, chip "Còn hạn"; backend: ba mặt hàng `stocked` có `lotId`, Rau thơm vẫn `purchased`, danh sách `completed`.
- K2-24 đạt: tên tự do hiện thẻ cam MSG-giao diện "Mặt hàng chưa thuộc danh mục thực phẩm…" kèm "Bỏ qua"/"Chọn thực phẩm"; "Chọn thực phẩm" mở sheet, gõ "Hanh" (không dấu) ra "Hành lá" (Rau củ · bó), chọn xong dòng có Ngăn rau củ + hạn 18/12; nút "Bỏ qua" làm số mặt hàng giảm 4 → 3; hạn 10/12 (trước ngày mua 11/12) → "Ngày hết hạn không được trước ngày mua." dưới dòng, viền đỏ, backend không nhận request stock; "Xác nhận" khi còn dòng tên tự do bị chặn (không gọi API). Đổi vị trí tính lại hạn đã thấy ở Cà chua (xem L5), nhánh "đã sửa tay giữ nguyên" chỉ có Jest.
- K2-26 **không đạt** (xem L5, đã sửa): Cà chua đổi sang Ngăn mát (không có hạn gợi ý) → ô hạn trống ghi "để trống: máy chủ đề xuất", "Xác nhận" → backend 400 mã 2002 "Cần nhập ngày hết hạn cho vị trí này", app chỉ hiện banner chung ở đầu màn.
- K2-25 (phần E04) đạt: màn rà soát Cá lóc đang mở, thiết bị B cất cùng mặt hàng qua API (lô `01a264eb-ce3d…`) → "Xác nhận" hiện chip "Đã có trong tủ" cùng câu "Mặt hàng này đã được cất vào tủ trước đó – không tạo lô thứ hai."; backend chỉ có đúng một lô Cá lóc. Phần mất mạng gộp vào vòng 8.

**Còn mở (vòng 4):**
- L5 (**đã sửa 11/12/2026**: `validateDrafts` chặn dòng có hạn trống ở vị trí không có hạn gợi ý bằng MSG01 "Vui lòng nhập đầy đủ các trường bắt buộc." dưới dòng; nhãn đổi thành "chưa có hạn gợi ý: nhập ngày hết hạn"; thêm `hasSuggestedExpiry` và một ca Jest; đạt trên máy: lỗi hiện dưới Cà chua, không gọi API; nhập 20/12/2026 thì cất được) backend từ chối `stock` khi `expiresOn` trống và vị trí không có hạn gợi ý, app trước đây vẫn gửi và chỉ hiện banner chung.
- L6 (quan sát, **cần người thực hiện quyết định**): danh sách chuyển "Hoàn tất" ngay khi mặt hàng cuối được đánh dấu mua; nút "Cất N mặt hàng…" chỉ còn ở màn chi tiết `shopping-list` (mở được tức thì sau khi đánh dấu hoặc bằng deep link), còn từ tab Lịch sử chỉ mở được màn chỉ xem `shopping-history-detail` ("Chỉ xem… Mua lại") không có nút. Nếu người dùng rời màn trước khi cất thì mặt hàng đã mua nhưng chưa vào tủ không còn lối cất trong giao diện (backend vẫn cho cất, đã thử bằng deep link). Hướng đề xuất: hiện nút cất ở màn lịch sử khi còn mặt hàng `purchased` chưa có `lotId`; chưa sửa vì đặc tả nói danh sách Hoàn tất "chỉ được xem hoặc sao chép".
- L6 **đã tái hiện trên máy và chốt hướng xử lý 11/12/2026**: đánh dấu mặt hàng cuối → nhãn Hoàn tất, nút "Cất 4 mặt hàng…"; rời màn rồi mở danh sách từ Lịch sử → chỉ xem, không nút cất. Người thực hiện chọn **nhắc trước khi rời màn chi tiết** khi còn mặt hàng đã mua chưa có lô (hỏi "Cất vào tủ ngay?"); màn lịch sử giữ chỉ xem. **Đã hiện thực 11/12/2026** ở `shopping-list.tsx`: `usePreventRemove` (từ expo-router) chặn rời màn khi danh sách Hoàn tất còn mặt hàng `purchased`; hộp thoại "Cất vào tủ ngay?" với "Cất vào tủ" (mở màn rà soát) và "Để sau" (bỏ chặn, thực hiện lại thao tác rời); 3 ca Jest mới. Bài học: `navigation.addListener('beforeRemove')` qua `useNavigation` của expo-router **không nhận sự kiện** trên máy (Jest mock che mất), phải dùng `usePreventRemove`. Đạt trên Android thật: phím Back máy, mũi tên ‹, "Để sau", "Cất vào tủ". Dữ liệu thử mới: "Thử cất C" (id 01a2654c-0ce5…, Hoàn tất, 4 mặt hàng đã mua chưa cất) và "Thử cất D" lần hai.
- Quan sát nhỏ: nút "Chọn thực phẩm" xuống hai dòng trong thẻ cam (còn dùng được); hạn gợi ý Thịt ba chỉ ở Ngăn mát là 7 ngày (dữ liệu seed), khác 3 ngày trong dữ liệu mẫu của hi-fi.

Dữ liệu thử còn lại: danh sách "Thử cất tủ A" (1 mặt hàng, Hoàn tất, tạo nhầm khi dựng script), "Thử cất C" (Hoàn tất; ba lô Cà chua 1 kg Ngăn rau củ, Thịt ba chỉ 0,5 kg Ngăn mát, Sữa tươi 2 hộp Cánh tủ, đều HSD 18/12/2026; Rau thơm vẫn Đã mua), "Thử cất D" (Đang mua; lô Cá lóc 500 g HSD 14/12/2026, Trứng gà chưa mua). Hai lần "Xác nhận" bị backend từ chối (L5) không tạo lô nào.

**Vòng 5 · Nhập tay UC11-B (11/12/2026, Android SM-G610F, không gian Cá nhân)**
- K2-27 đạt: gõ "sua t" (không dấu) → gợi ý "Sữa tươi · Thực phẩm khác · hộp"; chọn xong điền sẵn hộp, Cánh tủ, hạn 18/12/2026 (mua 11/12 + 7 ngày) kèm "đề xuất theo vị trí (BR11)"; số lượng 2 → "Lưu" → toast "Đã lưu thay đổi."; backend: lô Sữa tươi 2 hộp, `door`, mua 11/12, hạn 18/12, `fresh`; hiện ở tab Cánh tủ "2 hộp · HSD 18/12 · còn 7 ngày · Còn hạn" (tab đã chọn hiện chip "Cánh tủ ×" và huy hiệu 1).
- K2-28 đạt: để trống rồi Lưu → MSG01 "Vui lòng nhập đầy đủ các trường bắt buộc." dưới cả 5 ô; tên mới "Thu K2-28" → "+ Thêm thực phẩm mới" → màn "Thực phẩm mới" (nhắc lưu riêng và chờ duyệt) → loại "Thực phẩm khác" → "Dùng thực phẩm này"; "0,555" → MSG16 nguyên văn; hạn 10/12 (trước ngày mua 11/12) → MSG14 nguyên văn; ngày gõ dở → "Ngày hết hạn không hợp lệ: nhập theo dd/MM/yyyy."; hạn 20/12/2026 → lưu được; backend: lô Thu K2-28 0,5 kg Ngăn mát hạn 20/12, thực phẩm riêng `pending_review` (admin thấy trong D-danh sách thực phẩm; chưa xem trên giao diện quản trị).
- K2-29 đạt (phần không cần mất mạng): ngày mua 01/12, hạn 05/12 → hộp thoại "Lưu thực phẩm đã hết hạn?" "Ngày hết hạn 05/12/2026 đã qua. Lô sẽ được lưu với trạng thái Đã hết hạn."; "Sửa lại" giữ nguyên form, backend không thêm lô (12); "Vẫn lưu" tạo lô `expired` (13). Phần mất mạng gộp vào vòng 8.
- K2-30 đạt một phần: danh sách gợi ý không đè ô bên dưới; gõ ngày dd/MM/yyyy đạt; **bàn phím che ô Ghi chú (L8, đã sửa)**; biểu tượng lịch chưa thử (còn ở TESTER).

**Còn mở / đã sửa (vòng 5):**
- L7 (**đã sửa 11/12/2026**: `confirmNewFood` xóa cả lỗi `location`; Jest thêm ca "lỗi cũ của vị trí biến mất…", đỏ khi hoàn lại dòng sửa) sau "Dùng thực phẩm này", ô Vị trí tự đặt "Ngăn mát" nhưng vẫn viền đỏ và còn MSG01 cũ cho tới khi bấm Lưu.
- L8 (**đã sửa 11/12/2026**) chạm ô Ghi chú ở cuối form "Thêm thực phẩm" thì bàn phím mở nhưng form không cuộn, ô đang gõ nằm dưới bàn phím (gõ mù). Chỉ `shopping-copy` có xử lý bàn phím nên các form có Ghi chú nhiều dòng cùng nguy cơ. Người thực hiện chốt sửa dùng chung: thêm `components/KeyboardAwareScrollView` (chừa chỗ cuối theo chiều cao bàn phím, sau `keyboardDidShow` đo ô đang focus bằng `TextInput.State.currentlyFocusedInput().measureInWindow` và cuộn lên nếu bị che); thay `ScrollView` ở `pantry-add` (cả hai chế độ), `lot-edit`, `shopping-item-add`, `recipe-form`, `admin/template`; `shopping-copy` giữ cách riêng. Jest: `keyboard-aware-scroll` (2 ca) đạt; toàn bộ 83 suites / 695 tests đạt, `tsc` sạch. Đạt trên Android: `pantry-add`, `lot-edit`, `recipe-form` (ô Ghi chú nằm trên bàn phím, thấy chữ gõ). Chưa kiểm: `shopping-item-add`, `admin/template`, iOS (K2-39, K7-27 ở TESTER). Hạn chế: chỉ cuộn khi bàn phím vừa mở; chuyển ô khi bàn phím đã mở hoặc ô nhiều dòng dài ra thì không cuộn lại.

Dữ liệu thử còn lại (Cá nhân của Hiếu): lô "Thu K2-28" (thực phẩm riêng chờ duyệt, dùng được cho K7-22), lô Sữa tươi 2 hộp (Cánh tủ, hạn 18/12/2026) và 1 hộp (hết hạn 05/12/2026).

**Vòng 6 · Xem và lọc tủ UC12 (11/12/2026, Android SM-G610F, không gian Cá nhân)**

Dữ liệu dựng bằng API (script ngoài dự án): 6 lô mới cho đa dạng vị trí và trạng thái (Cá lóc 500 g Ngăn đông +3 ngày, Thịt ba chỉ 0,5 kg Ngăn đông +10, Trứng gà 10 quả Ngăn mát +15, Hành lá 2 bó Ngăn rau củ +5, Cà chua 0,4 kg Ngăn rau củ +2, Dứa 200 g Kệ bếp +30), cộng các lô cũ; tủ 19 lô · 2 sắp · 11 hết hạn.
- K2-17 đạt: "Tên A → Z" cho Cà chua, Cá lóc, Dứa, Hành lá, Rau muống, Sữa tươi, Thu K2-28… (thứ tự tiếng Việt, dấu huyền trước dấu sắc); "Ngày nhập mới nhất" đưa Dứa (nhập sau cùng) rồi nhóm Cà chua lên đầu; nhãn nút "Sắp xếp: …" đổi theo lựa chọn.
- K2-18 đạt: tab "Ngăn đông" ra đúng 2 lô, chip "Ngăn đông ×" và huy hiệu 1; bộ lọc thêm "Ngăn rau củ" + "Sắp hết hạn" → không tab nào sáng, 3 thẻ, huy hiệu 3, kết quả Cà chua 0,4 kg và Cá lóc; chạm × trên một thẻ bỏ đúng điều kiện đó (huy hiệu 2, kết quả mở rộng); "Rau củ" + "Đã hết hạn" → "Không có thực phẩm nào khớp bộ lọc." kèm "Xóa bộ lọc"; "Xóa bộ lọc" khôi phục toàn danh sách. Sheet bộ lọc hiện số lượng theo loại (Rau củ 8, Thực phẩm khác 11).
- K2-19 đạt: sau khi dùng hết mọi lô, dải thống kê 0 · 0 · 0, "Tủ lạnh đang trống" với câu "Thêm thực phẩm hoặc cất hàng vừa mua để bắt đầu theo dõi hạn dùng.", không có hàng sắp xếp/lọc/tab vị trí, nút "Thêm thực phẩm" vẫn có.
- K2-21 đạt (mở `expiring` khi chỉ còn lô còn hạn): "Không có thực phẩm sắp hết hạn" / "Mọi thực phẩm trong tủ vẫn còn hạn." Thẻ ở Trang chủ chưa chụp riêng.
- K2-22 **không tái hiện, người thực hiện chọn chấp nhận giới hạn (11/12/2026):** `fridge.ts` lấy `limit: 100` cho tóm tắt tủ, danh sách lô, chi tiết thực phẩm và Sắp hết hạn, bỏ qua `nextCursor` mà backend trả (xác nhận bằng gọi `lots/summary?limit=2`). Tủ có hơn 100 thực phẩm khác nhau (hoặc hơn 100 lô của một thực phẩm) sẽ mất im lặng phần còn lại. Không đổi mã.

Quan sát nhỏ: chữ "Xóa bộ lọc" ở trạng thái rỗng căn trái trong khi câu mô tả căn giữa; hai lần chạm trượt của tôi vào Hành lá mở sheet "Đã dùng" nhưng không xác nhận nên không đổi dữ liệu.

Dữ liệu thử: toàn bộ lô của Cá nhân đã được dùng hết bằng API (quy đổi thành nhật ký tiêu thụ, ảnh hưởng số liệu UC21 của Cá nhân); không gian Cá nhân hiện trống; thực phẩm riêng "Thu K2-28" vẫn chờ duyệt.

**Vòng 7 · Điều chỉnh lô UC13 (11/12/2026, Android SM-G610F, không gian Cá nhân)**

Dữ liệu dựng bằng script ngoài dự án (API thật): Cà chua 0,4 kg (+1 ngày) và 0,6 kg (+5), Thịt ba chỉ 0,5 kg, Đậu phụ 2 bìa quá hạn, Sữa tươi 2 hộp có giá 12.000 ₫ (qua danh sách "Thử R7 giá"), thêm Cà chua 1 kg Ngăn rau củ (+2) cho K2-32. Mỗi bước đối chiếu bằng đọc lại lô qua API.
- K2-31 đạt: xem trước đúng hi-fi B2; sau "Xác nhận" lô 0,4 kg hết, lô 0,6 → 0,5 kg (FEFO).
- K2-32 đạt: "Dùng lô này" trên lô 1 kg; nhập 2 → MSG17 (người thực hiện xác nhận, tôi không chụp); nhập 0,3 → xem trước "Lô HSD 13/12: 0,3 kg – còn 0,7 kg", sau Xác nhận backend: lô 1 kg → 0,7 kg, lô 0,5 kg không đổi. Lưu ý phương pháp: người thực hiện trả lời "Đúng" khi chưa bấm Xác nhận (chụp màn hình thấy sheet còn mở, backend không đổi); tôi bấm hộ rồi đối chiếu. Cần dặn rõ "NHẤN" nút và luôn đối chiếu backend trước khi ghi đạt.
- K2-33 đạt phần chính: Đậu phụ chỉ còn lô quá hạn → hộp thoại đúng; "Vẫn dùng lô này" 1 bìa → backend 2 → 1. Chưa thử "Chuyển sang Bỏ đi".
- K2-34 đạt: Sữa tươi có giá mặc định toàn bộ, lý do Hỏng, lưu 1 hộp → còn 1 hộp, toast có giá trị lãng phí; Đậu phụ không giá, mặc định Hết hạn, bỏ hết → lô biến mất; báo cáo lãng phí tháng 12 ghi 2 lô · 12.000 ₫ · 1 lô chưa đủ thông tin giá.
- K2-35 đạt: đơn vị và ngày mua chỉ đọc; "0,555" → MSG16; hạn trước ngày mua → MSG14; lưu 0,4 kg, hạn 15/12, ghi chú "Thu sua lo" (backend `notes` đúng, version tăng). Lần đầu ghi chú trống chỉ vì người thực hiện chưa nhập, không phải lỗi app (PATCH `notes` qua API cũng lưu được).
- K2-36 đạt (một nhánh): seed chỉ có hạn gợi ý Thịt ba chỉ ở Ngăn mát (7 ngày) nên Ngăn mát → Ngăn đông **không** hỏi (đúng thiết kế, kể cả khác hi-fi mẫu 120 ngày); Ngăn đông → Ngăn mát hiện hộp thoại "Cập nhật ngày hết hạn?"; "Cập nhật hạn" đổi hạn thành 18/12/2026 (hôm nay 11/12 + 7), backend khớp. Chưa thử "Giữ hạn cũ".
- K2-37 đạt phần MSG35 ở Sửa lô: thiết bị B (script) đổi ghi chú lô trong lúc form mở; người thực hiện đổi lượng 0,3 và Lưu → hộp thoại "Dữ liệu đã thay đổi" / "Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục." nút "Tải lại" (đã chụp); backend không bị ghi đè (0,4 kg, ghi chú "thiet bi B"); "Tải lại" nạp lại form 0,4 và "thiet bi B". Chưa thử mất mạng (vòng 8) và MSG35 ở sheet Đã dùng/Bỏ đi.
- K2-38 đạt: chạm lô ở Sắp hết hạn mở menu 3 mục; "Dùng lô này" không bị bàn phím che, bố cục không tràn (người thực hiện xác nhận, không chụp).

Không phát hiện lỗi mới của app trong vòng này. Dữ liệu thử (Cá nhân của Hiếu): Cà chua 0,5 kg (hạn 16/12) và 0,7 kg (13/12), Thịt ba chỉ 0,4 kg (ghi chú "thiet bi B", hạn 18/12), Sữa tươi 1 hộp; danh sách "Thử R7 giá" (Hoàn tất); nhật ký tiêu thụ và 2 lô lãng phí tháng 12 (ảnh hưởng UC21 của Cá nhân).

**Vòng 8 · Mất kết nối và MSG35 (11/12/2026, Android SM-G610F, không gian Cá nhân)**

Phương pháp: dữ liệu bằng script (danh sách "Thử R8": Cá lóc đã mua, Hành lá, Trứng gà, sau đó Cà rốt, Dứa; lô Cà chua, Thịt ba chỉ, Sữa tươi, Đậu phụ từ vòng 7). **Cách ngắt API:** `adb reverse --remove tcp:58080` chỉ chặn kết nối mới; lần đầu (K2-02) lưu vẫn thành công qua kết nối cũ nên lượt đó không hợp lệ. Ngắt cứng bằng `adb kill-server && adb start-server` rồi chỉ reverse 8083, 59000; bật lại bằng `adb.sh setup`. Một lần `adb reverse` mất hết sau khi khởi động lại adb (lỗi môi trường của tôi, app báo MSG33 oan), nên luôn chạy lại `setup`.
- K2-13 đạt (phần mất mạng): chạm ô tròn khi mất mạng → toast MSG33, Hành lá vẫn Cần mua. Nhánh "Thử lại" trong 8 giây chưa thử.
- K2-25 đạt sau khi sửa L9: bản đầu **không đạt** (xem L9). Sau sửa: màn rà soát giữ dòng Cá lóc, Xác nhận lúc mất mạng hiện banner MSG33 + "Thử lại"; bật API, "Thử lại" cất được, backend đúng một lô Cá lóc.
- K2-02 đạt (ngắt cứng): form Thêm mặt hàng giữ dữ liệu, banner MSG33; "Thử lại" lưu được, backend đúng một mặt hàng Dứa. (Mặt hàng Cà rốt trong danh sách là kết quả lượt ngắt không hiệu lực.)
- K2-29 đạt: Thêm thực phẩm (Trứng gà 6 quả, Ngăn mát, 25/12/2026) khi mất mạng giữ dữ liệu; "Thử lại" lưu được, backend đúng một lô.
- K2-37 đạt phần mất mạng ở Sửa lô: Thịt ba chỉ lưu 0,3 kg sau "Thử lại" (backend 0,3 kg).
- K2-20 đạt: tab Tủ lạnh (giữ dải thống kê, danh sách thay bằng MSG33 + "Thử lại"), chi tiết thực phẩm và Sắp hết hạn (mở bằng deep link, tiêu đề chi tiết trống vì thiếu tham số `name`) đều hiện MSG33 + "Thử lại"; bật API, "Thử lại" ở Sắp hết hạn tải lại đúng (Cà chua 0,7 kg · HSD 13/12).
- K2-12 đạt: thiết bị B đánh dấu Trứng gà đã mua trong lúc màn cũ còn "cần mua"; chạm ô tròn → hộp thoại MSG35; "Xem lại danh sách" hiện "Đã mua bởi Hiếu", backend một bản ghi mua.
- K2-03 đạt một phần: hộp thoại MSG35 hiện ở Sửa mặt hàng khi người kia đã đổi số lượng (người thực hiện báo đúng). Phát hiện L9b bên dưới.

**Lỗi tìm thấy và đã sửa (vòng 8):**
- L9 (**đã sửa 11/12/2026**): `stock-items.tsx` thay cả màn rà soát bằng thông báo lỗi khi làm mới nền của `useShoppingList` thất bại dù đã có dữ liệu (`isError` vẫn true khi còn `data`); các dòng đã dựng và nút Xác nhận biến mất lúc mất mạng. Sửa: chỉ hiện lỗi toàn màn khi `isError && !data`. Jest thêm một ca (đỏ khi bỏ bản sửa), 83 suites / 697 tests. Các màn khác dùng cùng kiểu `query.isError ? …` (search, expiring, recipe-suggestions, pantry-food, statistics, admin/*): với tab Tủ lạnh hành vi này đúng yêu cầu K2-20 nên không đổi; chưa rà từng màn còn lại.
- L9b (**đã sửa 11/12/2026, chỉ Jest**): ở `shopping-item-add.tsx` (sửa mặt hàng), "Tải lại" sau 409 chỉ làm mới dữ liệu còn ô nhập giữ giá trị cũ; lưu lần nữa đè dữ liệu người kia không cảnh báo (đã xảy ra: Hành lá 3 → 5). Sửa: sau "Tải lại" nạp lại form theo mặt hàng mới (`prefilled.current = false`). Jest thêm một ca (đỏ khi bỏ bản sửa). Trên máy lần lặp không tái hiện được 409 nên chưa kiểm bản sửa ngoài Jest (K2-03 ở TESTER).

Phương pháp: người thực hiện hai lần trả lời "Đúng" trước khi thực sự thao tác (tương tự vòng 7); luôn đối chiếu backend và chụp màn hình trước khi ghi đạt.

Dữ liệu thử còn lại (Cá nhân): danh sách "Thử R8" (Hành lá 7 bó, Cà rốt, Dứa chưa mua; Trứng gà đã mua; Cá lóc đã cất), lô Cá lóc 0,5 kg, Trứng gà 6 quả, Cà chua 0,5/0,7 kg, Thịt ba chỉ 0,3 kg, Sữa tươi 1 hộp.

**Đóng nhánh còn lại của K2 (12/12/2026, Android SM-G610F, không gian Cá nhân và nhóm Gia đình)**
- K2-31 đạt: "Một nửa" và "Hết" điền ô lượng (người thực hiện xác nhận đúng; tôi chỉ thấy sheet ở chế độ FEFO, không chụp giá trị).
- K2-32 đạt: từ "Chọn lô cụ thể…" bấm "Dùng theo FEFO" quay về chế độ FEFO (người thực hiện xác nhận; ảnh sheet chụp ở chế độ FEFO). Trừ song song: backend `consume` không có `If-Match`, trừ theo lượng còn thực tế (lô 0,7 kg bị B trừ 0,3 rồi app trừ 0,2 → còn 0,2 kg, đúng), nên không có lỗi/MSG35 ở sheet.
- K2-33 đạt: "Chuyển sang Bỏ đi" mở đúng sheet Bỏ đi cho lô Đậu phụ quá hạn.
- K2-36 đạt: Ngăn đông → Ngăn mát hỏi, "Giữ hạn cũ" giữ hạn 18/12/2026, vị trí về Ngăn mát (backend khớp).
- K2-37 đạt: mất mạng (ngắt cứng) ở sheet "Đã dùng" và "Bỏ đi" hiện MSG33 + "Thử lại", dữ liệu giữ nguyên; MSG35 ở sheet không áp dụng (xem K2-32). "Thử lại" ở hai sheet này chưa bấm riêng (cùng mã với Sửa lô đã đạt vòng 8).
- K2-13 đạt: ngắt cứng, chạm ô tròn Cà rốt → toast MSG33 + "Thử lại"; bật API và chạm "Thử lại" trong 8 giây → đánh dấu được, backend một bản ghi (làm bằng adb liền mạch vì toast chỉ sống 8 giây; lần đầu chậm quá nên toast hết hạn).
- K2-39 đạt trên Android cho `shopping-item-add` (ô Ghi chú nằm trên bàn phím, thấy chữ gõ; đóng bàn phím thì hết chừa chỗ). iPhone còn lại ở TESTER.
- K2-09 đạt một phần: nhóm Gia đình, danh sách "Thử R9 giao việc" (đã xóa sau khi thử), chọn 3 mặt hàng giao cho Đức khi ngắt cứng → banner MSG33 trong sheet, lựa chọn giữ nguyên; bật API, "Giao việc" lại → cả 3 `assigned` cho Đức. Chưa tái hiện được lỗi giữa chừng (giao một phần rồi mất mạng) vì không canh được thời điểm.
- K2-03 **đóng theo thiết kế backend**, không phải lỗi app: `inventory/version.go` hợp nhất theo từng trường (last-write-wins): chỉ trả 409 khi `If-Match` lớn hơn phiên bản hiện tại; phiên bản cũ vẫn trả 200 kèm `overwrittenFields` (đã thử: `If-Match: 2` khi hiện tại 11 → 200; `99` → 409/4002). Vì thế sửa chồng ở mặt hàng không ra MSG35 (lần đầu thấy hộp thoại chưa lý giải được; hai lần lặp đều lưu thẳng). Việc "app chưa hiển thị gì khi backend trả `overwrittenFields` khác rỗng" vẫn là việc mở (người thực hiện cần quyết định có báo cho người dùng không). Bản sửa L9b (nạp lại form sau "Tải lại") giữ lại, chỉ có Jest.
- K2-11 giữ nguyên (chờ backend gửi thông báo mua thay, L4). K2-30 (bộ chọn ngày, iPhone) và K2-39 (iPhone) cần iPhone, chưa làm.

**Toast `overwrittenFields` và K2-11 (12/12/2026)**
- Người thực hiện chốt: thêm toast khi backend báo ghi đè trường người khác vừa đổi. Hiện thực ở tầng client: `createApiClient` nhận `onOverwritten`, gọi khi phản hồi thành công có `data.overwrittenFields` khác rỗng; `api/index.ts` hiện toast "Đã lưu thay đổi. Một số trường đã được cập nhật từ người khác." (giữ tiền tố MSG10 vì thao tác đã lưu; hoãn một nhịp để thay toast "Đã lưu thay đổi." do màn gọi hiện ngay sau). Phủ mọi thao tác ghi dùng `api.request`. Jest thêm một ca ở `client.test.ts` (có/không có trường ghi đè); 83 suites / 698 tests. Đạt trên Android: thiết bị B đổi Hành lá thành 6, app (phiên bản cũ) lưu thành 8 → toast đúng chữ, backend 8.
- K2-11 **không đóng được từ phía app**: kiểm lại bằng API thật (gán Đức, Hiếu mua thay `onBehalf`, đợi 15 giây): Đức nhận thông báo gán việc nhưng **không** có thông báo mua thay (backend chưa đổi, xem L4). Đã bỏ dòng khỏi bảng và chuyển vào "Lỗi và việc còn mở" ở `TESTER.md` kèm cách kiểm lại. Danh sách thử "Thử K2-11", "Thử K2-11b" ở nhóm Gia đình đã xóa.

### Nhật kí kiểm tra K3 trên máy (12/12/2026, Android SM-G610F API 27, tài khoản Hiếu, không gian Cá nhân)

Phương pháp hỏi–đáp (RULES mục B); Metro Android cổng 8083. Dữ liệu dựng bằng script ngoài dự án (scratchpad) gọi API thật: công thức mẫu "Thử mẫu K3" (admin, Công bố), hai công thức "Thử đủ"/"Thử thiếu", lô Cà chua 1 kg và Trứng 4 quả, 5 món lịch (Đã nấu bỏ trừ kho, Dự kiến đủ, Dự kiến thiếu, món tự do), danh sách "Thử gộp K3".

**Đạt (đã xóa khỏi TESTER):** K3-04 (tab, tim, Sao chép; backend có `favorite` và bản `space` sao), K3-05 (sửa bản sao, ghi chú `abc`; bàn phím không che), K3-06 (sau khi sửa lỗi bên dưới: MSG01, MSG16, MSG02, khẩu phần 25 bị chặn), K3-08 (xóa công thức không/có món: "3 món dự kiến… chuyển thành món tự do", món Đã nấu còn), K3-09 (chip đối chiếu theo tủ thật 1,7 kg/10 quả, ghi chú "Còn 1 ngày" đúng lô 0,2 kg), K3-11, K3-12 (mặc định, MSG28 khi ngày quá xa), K3-13, K3-14 (thêm nhiều món, món tự do, bàn phím), K3-15 (hộp thoại món trùng), K3-16 (MSG28 ô quá khứ), K3-18 một phần (sửa khẩu phần/bữa, backend đúng 3 khẩu phần Trưa), K3-19 (xóa + Hoàn tác, backend có món lại), K3-21, K3-22 (gộp cộng dồn Me 10 → 55 g), K3-23 (MSG15, MSG28), K3-24, K3-25 phần E04, K3-26 (chip và ô lịch đổi ngay), K3-07 một phần (ảnh JPEG khi sửa, `imageObjectId` ở backend).

**Lỗi tìm được và đã sửa:**
1. `parseQuantity("0.555")` hiểu là 555 (dấu chấm tách nghìn) nên K3-06 không báo MSG16 và backend lưu 555 kg Cà chua. Nhóm tách nghìn nay phải bắt đầu bằng chữ số 1–9 (`features/shared/format.ts`); test thêm ở `format.test.ts`.
2. Thêm phần thiếu vào danh sách đã bị thiết bị khác hoàn tất: backend trả **422 mã 4004 "BR08: Danh sách đã hoàn tất"** (không phải 409) nên app chỉ hiện "Không thể thực hiện thao tác". Thêm `isListCompleted` (`features/plan/shortage.ts`), dùng ở `MissingSheet.tsx` và `shopping-from-plan.tsx` để hiện "Dữ liệu đã thay đổi" + "Chọn lại danh sách"; test thêm ở `shortage-logic.test.ts`. Đã xác nhận lại trên máy.

**Phát hiện không phải lỗi:** (a) đổi tên danh sách đích ở thiết bị B không gây xung đột (backend không kiểm phiên bản ở R08), chỉ trạng thái Hoàn tất mới chặn; (b) backend từ chối tạo công thức có nguyên liệu khác nhóm đại lượng (422 mã 4004), nên K3-10 và K3-25 E03 không dựng được bằng dữ liệu thật; (c) khi thiết bị B hoàn tất danh sách thì Me được cất vào tủ, làm chip đối chiếu đổi (sai sót khi dựng kịch bản, đã dọn).

**Còn chưa kiểm:** K3-01/02/03 (dữ liệu lớn, kg/g), K3-07 nhánh lỗi, K3-10, K3-17 các nhánh cử chỉ, K3-18 409, K3-20, K3-23 mất mạng, K3-25 B2a/E03 (xem TESTER).

**Dữ liệu thử còn sót (DB dev):** công thức mẫu "Thử mẫu K3" (Công bố) do admin tạo; trong Cá nhân: công thức "Thử thiếu" và bản sao "Thử mẫu K3" (nếu còn), các món "Thử đủ" tự do, món Đã nấu sáng 12/12; danh sách "Thử gộp K3 (B)" và "Mua cho tuần 12/12 – 13/12" (đã hoàn tất, các lô Me đã tiêu hết), lô Cà chua/Trứng/Me thử, lô Me 100 g thêm ở K3-26.

### Nhật kí kiểm tra K3 trên máy, vòng 2 (12/12/2026, Android SM-G610F, không gian Cá nhân)

**Đạt (đã xóa khỏi TESTER):** K3-01/K3-02 (105 công thức "Thử lớn": danh sách đi hết, cuối là "Thử thiếu"; phân trang lịch: backend trả `nextCursor` ở `meta`, `fetchMeals` đã đọc đúng, kiểm bằng API: 141 món chia 100 + 41; chưa xem trên máy cửa sổ >100 món vì màn tuần chỉ tải ~42 món), K3-03 ("Thiếu 0,7 kg" ở 2 khẩu phần, "Thiếu 1,7 kg" ở 4), K3-18 (409: B đổi khẩu phần sang 7, máy lưu 5 → "Dữ liệu đã thay đổi", backend giữ 7), K3-20 (tuần 42 món khác công thức/khẩu phần: dưới 3 giây, mượt, đủ món), K3-25 B2a (không còn danh sách mở → đích "Tạo danh sách mới · hôm nay", mở danh sách mới), K3-23 mất mạng ở bước xem trước (MSG33 + "Thử lại"), K3-17 (a)(b)(c).

**K3-07:** chọn JPEG 6,4 MB và WebP đều qua được và lưu: bộ chọn ảnh có bước cắt xén nên ảnh được mã hóa lại thành JPEG nhỏ hợp lệ; các nhánh lỗi "quá 5 MB/WebP" không thể kích hoạt từ giao diện (chỉ còn là phòng vệ), đã gỡ khỏi TESTER.

**Chưa kiểm:** K3-17 món Đã nấu/ô quá khứ/mất mạng khi thả (người thực hiện không xác nhận mục d), K3-23 mất mạng khi bấm Tạo, K3-10 và K3-25 E03 (backend chặn dữ liệu).

**Dọn dữ liệu:** đã xóa 105 công thức "Thử lớn" và 139 món do tôi tạo; xóa hai danh sách Cá nhân theo đồng ý của người thực hiện ("Thử R8", "Di cho cuoi tuan"); công thức "Thử kg" còn lại (có ảnh), lô Me đã tiêu hết. Ảnh thử đẩy vào `/sdcard/Pictures` của máy: `thu_lon_6mb.jpg`, `thu_webp.webp`.

### Nhật kí kiểm tra K4–K5 trên máy (12/12/2026, Android SM-G610F API 27, tài khoản Hiếu, không gian Cá nhân)

Phương pháp hỏi–đáp (RULES mục B) nhưng agent tự thao tác bằng `adb` và đối chiếu backend (không cần hỏi người thực hiện vì kết quả đọc được từ ảnh chụp và API). Dữ liệu dựng bằng `sandbox.mjs cook` cộng script ngoài dự án (scratchpad): công thức "Thử bó bìa" (Rau muống bó, Đậu phụ bìa), "Thử đơn" (một món duy nhất hôm nay), "Thử lạng" (Thịt ba chỉ/Cá lóc tính bằng lạng), món tự do, món ngày mai; thông báo phân công tạo bằng cách chuyển quyền trưởng nhóm Gia đình sang Đức, Đức giao mặt hàng cho Hiếu, rồi chuyển quyền trả lại Hiếu (đã khôi phục, backend xác nhận Hiếu là leader).

**Đạt (đã xóa khỏi TESTER):**
- K4-01: xem trước hiển thị "1 bó"/"1 bìa" (khớp backend); "3 lạng"/"2 lạng" quy đổi đúng từ 300 g/200 g; nhân khẩu phần 4 → "6 lạng, trừ 5 lạng, Thiếu 1 lạng" khớp M06 (600 g, thiếu 100 g). Trong seed mọi đơn vị đếm (cái, bó, bìa, hộp, quả) đều có hệ số 1 nên chưa gặp đơn vị đếm hệ số khác 1 (cần quản trị viên tạo, ví dụ "chục").
- K4-06: tủ Cá nhân trống hiện câu nhắc, nút "Thêm thực phẩm" (mở màn nhập tay), tiêu đề "Công thức mẫu phổ biến" và công thức mẫu "Thử mẫu K3" (chip "Công thức mẫu").
- K4-08: thẻ "Gợi ý cho bạn" mặc định ở UC17 · A2, nhãn Đủ/Thiếu nguyên liệu, chọn hai món và "Thêm" → backend có hai món đúng ngày 14/12, bữa Sáng, 1 khẩu phần; tủ trống hiện "Tủ lạnh đang trống. Thêm thực phẩm để nhận gợi ý phù hợp hơn." thay danh sách.
- K4-11: khẩu phần 2 → 4 nhân đúng lượng và lô FEFO lấp lại; "0,555" hiện MSG16 "Số lượng phải là số dương, tối đa hai chữ số thập phân.", ô viền đỏ, không gọi API (món vẫn Dự kiến); sửa Cá lóc 3 → 1,5 lạng rồi xác nhận → backend Cá lóc 500 → 350 g, Thịt ba chỉ 300 → 100 g. Bàn phím: ô lượng nằm trên bàn phím, nút "Xác nhận" bị che khi bàn phím mở (đóng bằng Done để bấm). Màn không có chuyển đơn vị kg ↔ g (đơn vị theo công thức).
- K4-14: thẻ món Đã nấu bỏ trừ kho ghi "2 khẩu phần · Không trừ kho · Không sửa được" ở lịch ngày.
- K4-16: mất mạng khi mở màn nấu → MSG33 "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại." + "Thử lại"; mất mạng khi "Xác nhận" → banner MSG33, bảng và lượng giữ nguyên, có mạng lại xác nhận thành công (Trứng 2 → 1, món `cooked`); món ngày mai mở bằng liên kết sâu → backend 422 mã 4004 "Không xác nhận nấu món trong tương lai", app hiện "Không thể thực hiện thao tác. Vui lòng thử lại." + "Thử lại".
- K4-17: nút "Đã nấu" chỉ có ở món Dự kiến có công thức hôm nay; món Đã nấu (khóa 🔒, không nút), món tự do (chỉ Sửa/Xóa) và món ngày mai (chỉ Sửa/Xóa) không có.
- K4-18: (a) nút mờ + "Chưa có bữa Dự kiến từ hôm nay trở về trước." (b) công thức "Thử đơn" chỉ một món → mở thẳng màn xác nhận "Thử đơn · Tối hôm nay" không qua hộp chọn.
- K4-19: sau nấu từ lịch ngày, tab Tủ lạnh (Trứng 14 → 12 quả, lô Cà chua 13/12 hết, HSD gần nhất 14/12) và thẻ Sắp hết hạn Trang chủ (3 → 2) đổi ngay không cần kéo; chi tiết công thức hiện chip đúng (Cá lóc "Đủ", Thịt ba chỉ "Thiếu 1 lạng"). Màn Gợi ý được làm mới theo `COOK_INVALIDATE_KEYS` (có `['suggestions']`, `['recipe']`); không có thay đổi hiển thị nào để chụp nên chỉ dựa vào mã.
- K4-09 (nửa mất kết nối): MSG33 + "Thử lại" ở màn Gợi ý; có mạng lại "Thử lại" nạp được danh sách.
- K5-01, K5-02: hộp thư (nhóm Hôm nay/Hôm qua/dd/MM/yyyy, nền xanh nhạt + chấm + tiêu đề đậm khi chưa đọc, biểu tượng cảnh báo cho nhắc hạn, giỏ hàng cho báo cáo và phân công, chuông cho loại khác, giờ HH:mm); chạm "Nhắc hạn thực phẩm" mở Sắp hết hạn (đủ 3 lô sắp hết hạn + 1 đã hết hạn), "Quyền trưởng nhóm" không chuyển màn và vẫn ghi đã đọc, "Phân công mua sắm" mở tab Mua sắm; `readAt` ghi đúng ở backend; "Đánh dấu tất cả đã đọc" làm chấm chuông Trang chủ biến mất (14 thông báo đã đọc).
- K5-03: màn Thống kê mở được và khớp backend ở khoảng "Tháng này" (24.000 đ · 3 lô; đối chiếu `deviceB.mjs report`); các con số chi tiết đã kiểm ngày 30/11.
- K5-04: Từ > Đến hiện MSG25 "Khoảng thời gian không hợp lệ. Vui lòng chọn tối đa 12 tháng." (viền đỏ ô Từ ngày); ngày sai ("32/13/2026") hiện "Đến ngày không hợp lệ: nhập theo dd/MM/yyyy."; khoảng hợp lệ 12/12–12/12/2026 áp dụng, số liệu khớp backend (0 đ, 2 lô, Me 210 g); sheet nằm trên bàn phím, nút "Áp dụng" vẫn thấy.
- K5-05 (các nhánh bổ sung): khoảng không dữ liệu → "Chưa có dữ liệu trong khoảng thời gian đã chọn." (MSG26) và nút "Xuất báo cáo" mờ, bấm không tạo báo cáo; mất mạng khi xuất PDF → hộp thoại "Không tạo được báo cáo" + MSG33 + "Thử lại"/"Đóng"; có mạng lại "Thử lại" mở bảng "Chia sẻ báo cáo" và backend thêm thông báo "Báo cáo đã sẵn sàng".

**Không tái hiện được bằng dữ liệu thật (còn ghi ở TESTER, chỉ Jest):**
- K4-02 và nửa sau K4-09: M05 `recipe-suggestions` luôn trả 200 với khẩu phần 1–20 kể cả nguyên liệu 0,01 g và 900.000 g (công thức khẩu phần chuẩn 2), nên không gặp 400 mã 2002.
- K4-18 "món lập lịch quá 28 ngày trước": backend từ chối tạo món ở quá khứ (400 mã 2002 "Ngày ngoài khoảng lập kế hoạch" từ hôm qua trở về trước), nên chỉ gặp khi thời gian trôi qua.

**Phát hiện (không chặn, ghi để xử lý sau):**
1. `cook.tsx`: nếu chuyển món bằng liên kết sâu ngay trên màn Xác nhận đang mở (cùng route, đổi `mealId`), `useRecipe` giữ dữ liệu công thức cũ (`keepPreviousData`) nên đơn vị hiển thị rơi về đơn vị cơ sở (hiện "300 g" thay vì "3 lạng"); mở lại sạch thì đúng. Đường dùng thật (mở màn mới từ lịch hoặc công thức) không dính. Mức thấp.
2. Chi tiết công thức giữ banner MSG33 sau khi mạng đã có lại, khi quay về từ màn nấu đã mở lúc mất mạng (làm mới khi lấy tiêu điểm thất bại lúc còn mất mạng); không tự mất cho tới lần tải kế tiếp. Chưa xác nhận lại sau khi hết; mức thấp.
3. Thông báo "Phân công mua sắm" mở tab Mua sắm của không gian đang chọn (Cá nhân), không phải nhóm Gia đình chứa danh sách (đã biết: thông báo không có `spaceId`).
4. Backend: mỗi người chỉ ở một nhóm gia đình (422 mã 4004 "Bạn đã tham gia một nhóm gia đình"), chỉ trưởng nhóm phân công; thông báo chỉ gửi cho người được giao khác người thao tác. Muốn thử thông báo phân công phải chuyển quyền trưởng nhóm tạm thời.

**Dữ liệu thử còn sót (DB dev):** tủ Cá nhân đã tiêu hết (`cleanup.mjs`); các món Đã nấu của sandbox (Thử lạng, Thử tương tác sáng, Thử đơn, Thử bó bìa) không xóa được; nhật ký tiêu thụ tăng (K5-03 phần Tiêu thụ sẽ đổi so với 30/11); công thức mẫu "Thử mẫu K3" còn; món tự do "Cháo" 14/12 còn; thêm hai thông báo "Quyền trưởng nhóm" và một "Phân công mua sắm" cho Hiếu; đã xóa danh sách "Thử phân công" (nhóm Gia đình), "Mua cho Thử thiếu" và các công thức "Thử …"; quyền trưởng nhóm Gia đình đã trả về Hiếu.

### Nhật kí kiểm tra K7 trên máy, vòng 1 (14/12/2026, Android SM-G610F API 27, đăng nhập `admin@example.com`)

Cách làm: agent điều khiển máy bằng `adb` (chạm, gõ, chụp màn hình) và đối chiếu backend bằng script (`/admin/users`, `/admin/configs`, đăng nhập thử, Mailpit `:58025`); người thực hiện quan sát máy. Chưa dùng `AskUserQuestion` vì các bước đều xác định được bằng ảnh chụp và backend. Phiên bị ngắt giữa K7-13 (xem "Dừng ở đâu").

**Môi trường phải dựng lại đầu phiên:** `frontend/node_modules` không có (chạy `npm ci`); Colima không chạy nên API trả 5000 "Lỗi hệ thống" (`colima start`, rồi `docker compose up -d --wait postgres redis s3 mailpit` trong `backend/`, dữ liệu volume còn nguyên); Metro Android cổng 8083; Mailpit ở cổng host **58025** (không phải 8025). Metro đã tắt cuối phiên.

**Đạt:**
- K7-01 (phần admin): đăng xuất Hiếu rồi đăng nhập admin vào thẳng Trang Quản trị, không có thanh tab, không có bộ chọn không gian.
- K7-02: menu avatar "Quản trị viên" có Hồ sơ cá nhân, Cài đặt, Đổi mật khẩu, Đăng xuất (không có Thống kê); Cài đặt chỉ có Nhắc hạn dùng và Giờ nhắc (08:00, khóa), không có Phân công mua sắm/Hoạt động nhóm; quay lại về Trang Quản trị.
- K7-03 (phần số liệu): hub hiện "3 loại", "10 đơn vị · Khối lượng, Thể tích, Số đếm", "10 tham số" khớp DB. Đã mở Loại mặt hàng, Đơn vị đo, Tài khoản người dùng, Cấu hình hệ thống; chưa mở Thực phẩm dùng chung và Công thức mẫu.
- K7-05: danh sách 13 tài khoản (Hoạt động 9, Bị khóa 1, 3 Chờ xác thực; khớp backend); tìm "quan" ra Quân (chip "Bị khóa" đỏ) và số đếm các tab đổi theo; "zzzz" hiện "Không tìm thấy kết quả phù hợp." và "Hiển thị 0 / 0 tài khoản"; nút × xóa ô tìm. Chưa chạm từng tab và chưa cuộn ngang thanh tab.
- K7-06: chi tiết Đức (avatar chữ, email, "Vai trò hệ thống: Người dùng", "Đăng nhập gần nhất" giờ Việt Nam, banner BR23, "Khóa tài khoản" + "Cấp quyền quản trị"); chi tiết Quân có thêm "Lý do khóa" và nút "Mở khóa".
- K7-07: sheet khóa có bàn phím không che; lý do trống hiện "Vui lòng nhập đầy đủ các trường bắt buộc." viền đỏ; nhập lý do và khóa được, toast "Đã lưu thay đổi."; backend `disabled` kèm `lockReason`; đăng nhập tài khoản bị khóa bằng script trả 403 mã 3005 "Tài khoản bị khóa"; Mailpit có thư "Tài khoản bị khóa" gửi quan@example.com. Chưa kiểm phiên cũ trên máy khác bị thu hồi.
- K7-08: Mở khóa Quân ra "Hoạt động" + toast, khóa lại được.
- K7-09: cấp quyền cho `k1d@example.com` (hộp thoại "Cấp quyền quản trị?", toast, vai trò "Quản trị viên", backend `admin`), thu hồi (hộp thoại "Thu hồi quyền quản trị?", backend về `user`). Admin cuối cùng (đã tạm hạ `fe-it-…` về user): thu hồi chính `admin@example.com` bị từ chối, khung lỗi đỏ "Không thể hạ quyền quản trị viên cuối cùng", vai trò không đổi (xem "Phát hiện" 1). Chưa kiểm: tài khoản vừa đổi vai trò phải đăng nhập lại và vào đúng giao diện.
- K7-10: chi tiết chính admin chỉ có "Thu hồi quyền quản trị", không có "Khóa tài khoản".
- K7-12: 10 tham số (hiện thấy 9 hàng đầu: 3 ngày, 08:00, 10, 48 giờ, 5 phút, 0,6, 0,6; 0,3; 0,1, 10, 28 ngày) khớp DB, dòng phụ miền hợp lệ và UC đúng; hàng thứ 10 (số lô tối đa mỗi thông báo) chưa cuộn tới xem.
- K7-13 (một phần): sheet có "Giá trị hiện tại: 10", với 12 hiện "Thay đổi: 10 → 12. Có hiệu lực cho lần xử lý kế tiếp."; bàn phím số không che nút. **Chưa bấm Xác nhận ở giá trị hợp lệ** nên chưa kiểm toast, danh sách đổi ngay và khôi phục.
- K7-14 (một phần): nhập 31 cho số thành viên và Xác nhận: "Giá trị của Số thành viên tối đa mỗi nhóm phải nằm trong khoảng 2–30." viền đỏ, không lưu. Chưa thử giờ 04:00, θ 0,2, trọng số.
- K7-16: danh sách Rau củ, Thử K73b (Ngừng sử dụng), Thực phẩm khác; thêm "Thu K7 A" được + toast; thêm "thu k7 a" báo "Tên loại không hợp lệ: đã tồn tại, vui lòng nhập tên khác." (so sánh không phân biệt hoa/thường; chưa gõ được "rau củ" có dấu bằng `adb input text`).
- K7-17: Ngừng sử dụng → Dùng lại → Xóa loại chưa dùng ("Thu K7 A" biến mất, toast); xóa "Rau củ" hiện hộp thoại "Không thể xóa" "Dữ liệu danh mục đang được sử dụng nên không thể xóa, chỉ có thể chuyển sang Ngừng sử dụng." (Ngừng sử dụng/Đóng); chỉ bấm Đóng.
- K7-18: ba nhóm, g/ml/cái là "Đơn vị cơ sở", "1 kg = 1000 g", bó/bìa/hộp/quả thuộc Số đếm (trong DB có sẵn "lạng" = 100 g, tổng 10 đơn vị).
- K7-19: hệ số 0 và 1.23456 đều hiện "Hệ số quy đổi không hợp lệ: số dương, tối đa bốn chữ số thập phân."; thêm "tdv" = 50 g được; sửa hệ số thành 120 hiện "Thay đổi quy đổi?" ("Thay đổi hệ số hoặc nhóm đại lượng của đơn vị đang được dùng sẽ ảnh hưởng tới phép quy đổi của lô thực phẩm, danh sách mua sắm và công thức. Bạn có chắc chắn muốn tiếp tục?") rồi lưu; xóa "tdv" (backend còn đúng 10 đơn vị); xóa "bó" (đang dùng) hiện MSG22; đơn vị cơ sở "g": hệ số 1 chỉ đọc kèm "Đơn vị cơ sở của nhóm luôn có hệ số 1 (BR16)", không có Ngừng/Xóa.

**Phát hiện (chưa sửa):**
1. UC24 · thu hồi quyền admin cuối cùng: hộp thoại xác nhận "Thu hồi quyền quản trị?" không tự đóng khi backend từ chối; khung lỗi đỏ nằm phía sau hộp thoại, người dùng chỉ thấy sau khi bấm Hủy. Nên đóng hộp thoại khi có lỗi (hoặc hiện lỗi trong hộp thoại).
2. `TESTER.md` ghi sẵn dữ liệu cũ: danh sách tài khoản nay là 13 (không phải 8), "lạng" đã có sẵn trong đơn vị, có thêm tài khoản admin thứ hai `fe-it-1795927850607@example.com` (đã dùng được cho kịch bản admin cuối cùng). Đã sửa các dòng liên quan.
3. Khi thao tác bằng `adb`: lần chạm đầu sau khi đóng bàn phím thường chỉ làm mất focus, cần chạm lần hai mới mở được dòng; `adb input keyevent 4` khi bàn phím đã đóng sẽ lùi một màn (đã làm nhầm vào màn "Sửa loại mặt hàng Thử K73b" nhưng chưa lưu gì).

**Dừng ở đâu:** K7-13 đang ở sheet số thành viên với giá trị 31 (chưa lưu, đã đóng); cấu hình DB so với đầu phiên không đổi. Tiếp theo: K7-13 (xác nhận 12 rồi trả về 10), K7-14, K7-15, K7-11, K7-20…K7-24 (Thực phẩm dùng chung, Công thức mẫu), K7-25, K7-26, K7-27, K7-04, phần còn lại K7-01/K7-03/K7-05, rồi K6-01…K6-03.

**Dữ liệu thử còn sót trên DB dev (kèm dòng nhật ký quản trị):** `quan@example.com` đã mở khóa rồi khóa lại, lý do đã khôi phục "Dữ liệu mẫu" (có thêm ba thư "Tài khoản bị khóa" trong Mailpit); `k1d@example.com` cấp rồi thu hồi quyền admin (về `user`); loại "Thu K7 A" tạo, ngừng, dùng lại, xóa; đơn vị "tdv" tạo, sửa, xóa; `fe-it-…` hạ về `user` bằng `make-admin.sh` rồi khôi phục `admin` (đã kiểm). Không còn trạng thái đổi so với đầu phiên.

### Nhật kí kiểm tra K7 trên máy, vòng 2 (15/12/2026, Android SM-G610F API 27, đăng nhập `admin@example.com`)

Cách làm: như vòng 1 (agent điều khiển bằng `adb`, đối chiếu backend bằng script; một lần dùng `AskUserQuestion` cho K7-11 MSG35). Môi trường: backend và Docker đã chạy sẵn, Metro Android cổng 8083 do phiên này khởi động. Phiên bị ngắt khi đang chạy `npx jest --runInBand` sau khi sửa `BottomSheet` (**Jest chưa chạy lại sau hai thay đổi mã bên dưới**; `tsc --noEmit` sạch sau cả hai).

**Đạt (có đối chiếu backend):**
- K7-13: số thành viên tối đa 10 → 12, bấm Xác nhận: toast "Đã lưu thay đổi.", danh sách đổi ngay thành 12, backend `group.maxMembers` = 12; đổi về 10 qua giao diện, backend 10.
- K7-14: giờ nhắc 04:00 và θ 0,2 hiện "Giá trị của {tham số} phải nằm trong khoảng …" (05:00–21:00, 0,3–1,0), backend không đổi; trọng số 0,5/0,5/0,5 hiện "Giá trị của Trọng số R, E, F phải nằm trong khoảng 0–1 và có tổng bằng 1."; 0,5/0,3/0,2 lưu được (backend `r 0.5, e 0.3, f 0.2`, hàng danh sách đổi ngay); khôi phục 0,6/0,3/0,1 qua giao diện, backend đúng. Sheet trọng số hiện dòng "Thay đổi: a; b; c → …".
- K7-15: đổi `invite.ttlHours` 48 → 24, tạo mã mời mới ở nhóm Gia đình bằng script: `expiresAt` đúng 24 giờ sau lúc tạo; trả về 48. Ngắt API (kill-server, chỉ reverse 8083/59000), sửa số thành viên 10 → 11, Xác nhận: banner "Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại." trong sheet, giá trị 11 giữ nguyên, backend vẫn 10.
- K7-11: (a) MSG35: màn chi tiết Quân đang "Bị khóa", thiết bị B (script) mở khóa, bấm "Mở khóa" ở màn cũ: khung đỏ **trong màn** (không phải hộp thoại) "Dữ liệu vừa được người khác thay đổi. Vui lòng xem lại trước khi tiếp tục.", trạng thái làm mới thành "Hoạt động" và nút thành "Khóa tài khoản"; (b) mất mạng: sheet khóa giữ lý do đã nhập, banner MSG33, backend vẫn `active`. Đã khóa lại Quân với lý do "Dữ liệu mẫu".
- K7-20: danh sách (Tất cả/Chờ duyệt/Ngừng sử dụng, số đếm đúng), tìm "chua" ra Cà chua, thêm "Thu nam K7" (Rau củ, kg, Ngăn mát, hạn 5 ngày): toast, backend `global/active`, API gợi ý của người dùng trả `shelfLives: {chill: 5}`; tên trùng khác hoa/thường hiện "Tên thực phẩm không hợp lệ: đã tồn tại, vui lòng nhập tên khác."; bộ chọn loại chỉ liệt kê loại đang dùng; bộ chọn đơn vị liệt kê đủ 10 đơn vị.
- K7-21: đổi loại sang "Thực phẩm khác" (version 2), "Ngừng sử dụng" (biến mất khỏi gợi ý của người dùng), "Dùng lại" (hiện lại), "Xóa thực phẩm" có hộp thoại xác nhận, kết quả chuyển Ngừng sử dụng (kể cả thực phẩm chưa dùng). MSG35: mở màn sửa, thiết bị B đổi tên (v5 → v6), bấm Lưu ở màn cũ: khung đỏ cùng chữ MSG35, không ghi đè.
- K7-22 (có dữ liệu thật, tạo bằng script `P02` với `newFood` ở không gian Cá nhân của Hiếu): hai thực phẩm riêng hiện ở tab Chờ duyệt với chip vàng. **Duyệt** "Thu K7 duyet": thành `global/active`, toast. **Gộp** "Thu K7 gop" vào "Cà chua": backend `merged_into` = Cà chua, thực phẩm nguồn Ngừng sử dụng, lô chuyển thành "Cà chua" (cùng `foodId` đích).

**Lỗi tìm thấy và đã sửa trong phiên (chưa kiểm hồi quy đủ):**
1. `admin/food.tsx` dùng `ScrollView` thường nên ô "Hạn dùng gợi ý" (cuối form) nằm sau bàn phím, gõ không thấy chữ. Sửa: dùng `KeyboardAwareScrollView`. Đã kiểm trên máy sau khi tải lại app: ô nằm trên bàn phím, nhập và lưu được. Thiếu: chưa đối chiếu `unit.tsx`/`category.tsx` (ô nhập ở đầu form nên chưa thấy lỗi).
2. `BottomSheet` không giới hạn chiều cao và không cuộn: danh sách dài (sheet Gộp ~15 mục, bộ chọn nguyên liệu của công thức mẫu ~15 thực phẩm) tràn quá màn hình, tiêu đề và ô tìm bị đẩy ra ngoài, các mục đầu không với tới được. Bản vá đầu (cuộn riêng trong sheet Gộp) đã kiểm trên máy: tiêu đề, ô tìm hiện, danh sách cuộn, Gộp được. Sau đó đổi thành sửa chung ở `components/BottomSheet.tsx` (`maxHeight` 92% màn hình, nội dung bọc `ScrollView` `flexGrow 0, flexShrink 1`, `nestedScrollEnabled`) và bỏ bản vá cục bộ. **Bản sửa chung chưa kiểm trên máy và chưa chạy Jest**; nó ảnh hưởng mọi sheet trong app (xem TESTER K7-28).

**Quan sát (chưa coi là lỗi, chưa sửa):**
- Ô tìm ở Thực phẩm dùng chung lọc phía máy không bỏ dấu ("ca" không ra "Cà chua"); khác UC20 (backend bỏ dấu). TESTER K7-20 ghi tìm "cà" (có dấu), `adb input text` không gõ được dấu nên chỉ thử không dấu.
- Dòng phụ của hàng thực phẩm bị cắt "…" khi có chip trạng thái dài ("Ngừng sử dụng"), mất đơn vị ở cuối.
- Ở màn sửa thực phẩm, nút "Xóa thực phẩm" lệch trái và cùng màu xanh với nút phụ (các nút "Ngừng sử dụng"/"Dùng lại" căn giữa); chưa đối chiếu hi-fi.
- `PUT /admin/foods/{id}` bỏ trống `status` thì backend đặt lại `active` (ứng dụng luôn gửi `status`, nên không ảnh hưởng).
- Danh sách Công thức mẫu không trống như TESTER ghi: còn "Thử mẫu K3" (Công bố) từ K3.
- Thao tác `adb`: phím Back khi bàn phím đã đóng sẽ thoát màn; chạm đầu sau khi đóng bàn phím có thể chỉ mất focus; Tab không chuyển ô trên bàn phím số.

**Dừng ở đâu:** K7-23 đang ở form "Thêm công thức mẫu" (đã nhập tên "Thu canh K7", thời gian 20, đang Nháp) và bấm "Thêm nguyên liệu" thì gặp lỗi tràn của `BottomSheet`; chưa lưu gì. Tiếp theo: kiểm bản sửa `BottomSheet` (K7-28), chạy Jest, rồi K7-23, 24, 25, 27, 04 (K7-26 hồi quy) và K6.

**Dữ liệu thử còn sót trên DB dev:** thực phẩm dùng chung "Thu nam K7 B" (đang Dùng, v6; xóa qua giao diện sẽ chuyển Ngừng sử dụng) và "Thu K7 duyet" (đang Dùng, đã duyệt từ riêng); "Thu K7 gop" (Ngừng sử dụng, đã gộp vào Cà chua); ở không gian Cá nhân của Hiếu: lô "Thu K7 duyet" 1 kg HSD 20/12 và lô Cà chua 1 kg HSD 20/12 (từ gộp), `cleanup.mjs` tiêu hết được; mã mời nhóm Gia đình: mã cũ đã hết hạn được thay bằng mã mới rồi thu hồi (nay không có mã hiệu lực); Quân đã mở khóa rồi khóa lại (version tăng, thêm thư "Tài khoản bị khóa" trong Mailpit); `Thu K2-28` vẫn Chờ duyệt (không đụng tới); cấu hình hệ thống đã trả đúng mặc định (kiểm bằng `/admin/configs`). Metro của phiên (cổng 8083) đã tắt cuối phiên.

### Nhật kí kiểm tra K7 trên máy, vòng 3 (15/12/2026, Android SM-G610F API 27, admin rồi Hiếu)

- Jest `--runInBand`: 83 suites, 699 tests đạt; `tsc --noEmit` không lỗi.
- **K7-23 đạt:** thêm "Thu canh K7" (Nháp, 2 nguyên liệu) → Công bố; bộ chọn nguyên liệu đủ tiêu đề cố định, ô tìm, cuộn được. API Hiếu `source=template` thấy cả hai bản Công bố.
- **K7-27 đạt:** ô Ghi chú nằm trên bàn phím, thấy chữ đang gõ.
- **K7-24:** "0,555" → MSG16 ngay tại ô, không gọi API; bước khẩu phần dừng ở 20 (nút "+" vô hiệu nên không nhập được 21); tên 1 ký tự → "Tên món không hợp lệ: 2–100 ký tự."; xóa mẫu đã có bản sao bị backend chặn ("Dữ liệu danh mục đang được sử dụng nên không thể xóa, chỉ có thể chuyển sang Ngừng sử dụng."), bản sao người dùng còn nguyên; xóa mẫu chưa có bản sao thành công. **Chưa kiểm:** lưu khi mất mạng (gỡ `adb reverse 58080` không đủ, kết nối keep-alive cũ vẫn lưu được).
- **K7-25 đạt:** admin mở `statistics`, `group`, `recipe-form`, `cook` đều ở lại Trang Quản trị; chưa đăng nhập đều ở màn Chào; Hiếu mở Thống kê, Gia đình bình thường.
- **K7-04 đạt:** API ngắt (khởi động lại app) hub vẫn hiện, số liệu trống, không báo lỗi. Đổi `system_role` của Hiếu bằng `make-admin.sh`: app tự làm mới token và chuyển sang Trang Quản trị mà không cần đăng nhập lại (khác mô tả cũ "phải đăng nhập lại"); đổi về `user` thì quay lại giao diện người dùng. Vai trò Hiếu đã khôi phục `user`.
- **K7-01 (một phần):** đăng xuất admin (hộp thoại đúng) → màn Chào → đăng nhập Hiếu vào Trang chủ như cũ.
- **K7-28 (một phần):** bộ lọc và sắp xếp tủ lạnh giữ hình dạng; bộ chọn nguyên liệu cuộn tốt. Các sheet còn lại chưa mở.
- Dữ liệu thử còn sót: công thức mẫu "Thu canh K7" (Công bố, 25 phút), bản sao "Ban sao K7-24" ở không gian Cá nhân Hiếu; "Mau xoa K7" đã xóa. Avatar admin trong hub hiện chữ "Q".

### Nhật kí kiểm tra K7 và K6 trên máy, vòng 4 (15/12/2026, Android SM-G610F API 27; Hiếu, admin, k1d, k1c)

- **K6-01 đạt:** "ca chua" (không dấu) ra nhóm "Trong tủ lạnh (1)" và "Danh mục thực phẩm (1)"; × xóa ô; nhóm "Công thức" hiện khi từ khóa khớp (gõ "a" ra 3 công thức). Không gõ được chữ có dấu bằng `adb input text` nên "Cà" chưa thử trực tiếp.
- **K6-02 đạt:** sheet "Bộ lọc" có phụ đề `Áp dụng cho thực phẩm trong kết quả "ca chua"`, "Thực phẩm khác (0)" bị mờ; chọn Rau củ + Còn hạn hiện thẻ "Rau củ ×", "Còn hạn ×", chỉ còn nhóm "Trong tủ lạnh" với dòng "Lô HSD 20/12 · còn 5 ngày"; × bỏ đúng một bộ lọc; "Xóa bộ lọc" trả đủ hai nhóm. Chưa thử "Sắp hết hạn" vì không gian Cá nhân không có lô sắp hết hạn.
- **K6-03 (một phần đạt):** "zzzz" → "Không tìm thấy kết quả phù hợp."; chạm lô → chi tiết thực phẩm (UC12 · A2); chạm công thức → chi tiết công thức; chạm mục danh mục → "Thêm thực phẩm" điền sẵn Cà chua, kg, Ngăn rau củ, hạn 22/12 ("đề xuất theo vị trí (BR11)"); lưu 1 kg xong quay lại tìm kiếm tự cập nhật thành "2 lô · 2 kg". **Chưa kiểm:** mất kết nối (xem TESTER). Lưu ý thao tác: phím Back khi bàn phím đã đóng thoát hẳn app ra màn hình chính (hành vi Android, không phải lỗi app).
- **K7-01 đạt:** khởi động lại (đóng hẳn, mở lại) khi đang là admin vẫn về Trang Quản trị.
- **K7-03 đạt:** chạm "Công thức mẫu" từ hub mở danh sách; quay lại về hub.
- **K7-05 đạt:** tab Hoạt động (9), Bị khóa (1: Quân), Chờ xác thực (3, đều "Chưa đăng nhập"); thanh tab cuộn ngang, chip không tràn; chân trang "Hiển thị 1–3 / 3 tài khoản".
- **K7-07 đạt:** đăng nhập k1d trên máy, khóa bằng `PATCH /admin/users/{id}` (status disabled): ở thao tác kế tiếp app bị đưa về màn Chào. (Khóa bằng API vì admin và k1d dùng chung một máy; luồng khóa trên UI đã đạt 14/12.)
- **K7-09 đạt:** đăng nhập k1c, cấp `systemRole: admin` bằng API: thao tác kế tiếp về màn Chào (phiên bị thu hồi); đăng nhập lại vào Trang Quản trị; hạ về `user` thì phiên lại bị thu hồi. Chưa thử đăng nhập lại sau khi hạ quyền. Khác K7-04 (đổi `system_role` thẳng trên DB, app tự làm mới token): đổi qua API admin thu hồi phiên.
- Dữ liệu thử còn sót: lô "Cà chua" 1 kg thứ hai ở Cá nhân của Hiếu; k1d đã mở khóa, k1c về `user`.

## iOS · build và cài lên iPhone thật (09/12/2026)

Thiết bị: iPhone 11 "Aoba Haruki" (iPhone12,1), iOS 26.7.3, Developer Mode bật. Xcode 26.6.

**Đạt:** `expo prebuild -p ios` + `pod install` (16 phút); build Debug ký bằng Personal Team và cài lên máy; sau khi tin cậy hồ sơ nhà phát triển, người thực hiện xác nhận app mở và chạy được qua Metro `192.168.1.220:8082`. Backend nghe LAN (API 58080, S3 59000) truy cập được từ Mac qua IP LAN (API trả 400 cho đường dẫn gốc, S3 trả 403 là bình thường).

**Chưa kiểm:** chưa chạy luồng nghiệp vụ nào trên iPhone (xem TESTER K1-14); chưa xác nhận bằng chứng riêng rằng API/S3 truy cập được từ iPhone ngoài việc app mở được; chưa thử quyền Mạng cục bộ, camera, ảnh; Jest, `tsc` không chạy trong phiên này vì không đổi mã nguồn.

**Lỗi gặp:** (1) `--port` kèm `--no-bundler` bị `expo run:ios` từ chối. (2) Build lỗi hai lần ở actool (mã 255, không có thông báo) và các script Copy XCFrameworks/RNDeps; Xcode cảnh báo thiếu `com.apple.platform.iphonesimulator`, `Platforms/` không có `iPhoneSimulator.platform`. Sau khi người thực hiện cài lại nền tảng này thì build thành công. (3) Cài xong, `devicectl process launch` bị từ chối (Security) tới khi tin cậy hồ sơ trên iPhone; đây là bước bình thường với Apple ID miễn phí.

**Thay đổi trong repo:** thêm `frontend/dev/compose.lan.yaml` và `frontend/dev/README.md`; `frontend/ios/` sinh mới (gitignore); không sửa `backend/`. Hồ sơ ký Personal Team hết hạn sau 7 ngày, khi đó phải build cài lại.

**Còn mở:** `env_init.sh` chưa theo dõi trong Git (có từ đầu phiên, không phải của phiên này).



### 13/12/2026 · Tích hợp AI, D10 và rà lại email

- UC18 gọi AI01 sau khi người dùng đồng ý gửi dữ liệu cho OpenAI, tiếp tục đọc job bằng AI02 khi còn chờ. Yêu cầu lặp sau lỗi mạng giữ cùng khóa idempotency. Trường hợp thiếu key vẫn xem được gợi ý theo tồn kho. Hộp thư mở lại đúng job sau khi rời màn, với quyền đọc, trạng thái hết hạn và phạm vi nhóm do AI02 kiểm tra.
- D10 bổ sung màn Nhật ký quản trị trong Cấu hình hệ thống, dùng endpoint hiện có với phân trang cursor. Màn dùng các thành phần giao diện hiện có vì chưa có hi-fi.
- Test tích hợp frontend dùng UUID của Node trong môi trường Jest để gọi API và Mailpit thật, kiểm đăng ký, xác thực, refresh, quyền và đọc D10. Bản kiểm trên thiết bị ghi ở TESTER.md.

### 14/12/2026 · Trang chủ theo tác vụ và kiểm quyền

- Kiểm trên Pixel 7 với nhóm mẫu. Ba lối tắt mở đúng biểu mẫu và không tạo dữ liệu kiểm thử. Kiểm đăng nhập admin, hiển thị Trang Quản trị và nội dung Nhật ký quản trị. Ảnh local tại `output/demo/android-trang-chu-moi.png` và `output/demo/android-quan-tri.png`.
- Người dùng mở liên kết vào khu vực quản trị bị chặn. Kiểm API qua Docker với admin, trưởng nhóm, thành viên và khách. API Hộp thư nay chặn admin theo BR23, hồ sơ và cài đặt cá nhân vẫn dùng được.

### 14/12/2026 · Đối chiếu request Trang chủ

- UI UX Pro Max gợi ý làm rõ loading, retry, empty và phản hồi khi chạm. Ô tìm kiếm được tăng tương phản và có nhãn nút. Trạng thái lỗi không che nội dung đã tải từ phần khác.
- Pixel 7 hiển thị đúng số món của nhóm mẫu và trạng thái rỗng ở Cá nhân. Backend Docker không ghi request chi tiết danh sách từ Trang chủ. Dev client vẫn ghi hai nhóm request khởi động trong phép thử mở lại.

## 15/12/2026 · Kiểm nhóm KH trên Android (Samsung SM-G610F, API 27, build dev client, Metro 8083)

Đã đạt (xóa khỏi `TESTER.md`): KH-02 (ba lối tắt; không có danh sách đang mua ở Cá nhân thì mở tab Mua sắm), KH-04 (chip Đã hết hạn đỏ, Hôm nay, Còn 1/2 ngày vàng, kèm chữ; "Xem tủ" mở Sắp hết hạn, "Xem món có thể nấu" mở Gợi ý món ăn, thẻ công thức mở chi tiết; tiêu đề không lặp), KH-05 (đổi Nhóm ↔ Cá nhân và chuyển tab sau khi thêm lô bằng script: Trang chủ cập nhật đúng không gian), KH-08 (admin mở `inbox` và `ai-recommendation` bị đưa về Quản trị, không có chuông, Cài đặt vẫn dùng được), KH-09 (ba biến thể "Về màn chào", "Về Trang chủ", "Về Quản trị"; Back sau "Về Trang chủ" không quay lại màn lỗi), KH-13 (Hiếu "Mua thay" Sữa tươi giao cho Đức, Đức có đúng một thông báo "Mặt hàng đã được mua thay" trong hộp thư). Đạt một phần: KH-01 ("Còn 3 → 2 → 1 món cần mua" khi mua/bỏ qua, không đếm bỏ qua), KH-03 (đang tải; mất API: banner MSG33 "Thử lại", bấm lại sau khi mở API hồi phục), KH-07 (mục "Cập nhật cấu hình 10 → 11" đứng đầu, Tải thêm giữ trang trước, hai lối vào), KH-10 (uiautomator: nút `content-desc` "Tìm thực phẩm, món ăn…", chạm mở màn tìm).

**Chưa kiểm:** KH-06 (cần khóa OpenAI), KH-11 (email), KH-12 (iPad/iPhone), phần còn lại của KH-01/03/07/10 (xem `TESTER.md`).

**Quan sát cần xem lại (chưa sửa):**
1. Nhật ký quản trị hiện UUID thô cho "Quản trị viên" và "Đối tượng" (không có tên/email); trọng số R, E, F hiện JSON thô `{"e":0.3,"f":0.1,"r":0.6}`; mục "Cập nhật tài khoản" không có giá trị cũ → mới. Kỳ vọng ở KH-07 là "người thao tác" đọc được.
2. KH-13: bỏ đánh dấu rồi mua thay lại cùng mặt hàng sinh thông báo thứ hai (hai thông báo cách nhau 90 giây). Nếu "mua lại" trong kịch bản nghĩa là cả hai bước này thì chưa khớp "không tạo thông báo thứ hai"; nếu nghĩa là gọi mua lặp một mặt hàng đã mua thì chưa kiểm.
3. KH-01: khi danh sách đang mua đầu tiên hết món, Trang chủ chuyển sang danh sách đang mua kế tiếp còn món (hiện "Đi chợ cuối tuần · Còn 2 món") thay vì ghi "Chưa có món cần mua"; đúng ý hay không cần chốt.
4. KH-03: mất toàn bộ API thì header hiện "—" và avatar xám, banner là MSG33 + "Thử lại" (không phải "Chưa tải được một số nội dung" + "Thử tải lại"); nên coi là hai trạng thái khác nhau, chưa dựng được lỗi một phần.
5. KH-07: người dùng thường mở `dichothongminh://admin/audit-logs` được đưa về Trang chủ, không hiện màn "Không mở được trang này".
6. Danh sách mua: sau khi đánh dấu lại Cà chua (có ghi chú), dòng này một lúc không có gạch ngang như Rau muống, Thịt ba chỉ (dòng Cà chua trước đó có gạch); chưa lặp lại, nghi dòng chưa vẽ lại sau mutation.
7. Dev menu nổi của dev client che chip ở cạnh phải trên một số màn (chỉ trong bản dev).

**Dữ liệu thử còn sót:** danh sách "Thử mua lập" (nhóm Gia đình): Rau thơm các loại và Trứng gà đã chuyển Bỏ qua (không hoàn tác được), Sữa tươi đã mua bởi Hiếu, Cà chua đánh dấu lại; Đức có hai thông báo "Mặt hàng đã được mua thay"; Nhật ký quản trị thêm hai mục cấu hình "Số món gợi ý tối đa" (10 → 11, 11 → 10, giá trị đã khôi phục là 10); lô thử ở Cá nhân đã tiêu hết bằng `cleanup.mjs` (nhật ký tiêu thụ còn). Phiên cuối: app đăng nhập Hiếu, không gian Cá nhân.

## Rà soát kịch bản tồn đọng · 15/12/2026

**Đóng "chỉ kiểm bằng Jest" (người thực hiện duyệt 15/12/2026):**
- K3-10 (UC16 · E01 đơn vị không quy đổi): backend từ chối tạo công thức có nguyên liệu khác nhóm đại lượng với đơn vị chuẩn của thực phẩm (422 mã 4004, thử 12/12/2026), nên không dựng được dữ liệu thật cho chip "Không xác định". Logic được kiểm bằng Jest; trên máy thật không có đường tới màn này.
- K3-25 (UC10 · E03 khác đơn vị): cùng nguyên nhân với K3-10; dòng "Chưa xác định được lượng thiếu…" chỉ kiểm bằng Jest.
- K4-02 (UC18 · khẩu phần làm lượng không biểu diễn chính xác, M05 trả 400 mã 2002): không tái hiện được (M05 luôn trả 200 với khẩu phần 1–20, kể cả nguyên liệu 0,01 g và 900.000 g, thử 12/12/2026); chữ "Số khẩu phần này không tính được chính xác…" chỉ kiểm bằng Jest. Nếu backend sau này trả 2002 cho M05 thì mở lại.
- Điều kiện mở lại cả ba: backend cho phép dữ liệu hoặc phản hồi tương ứng.

**K2-30 (quyết định 15/12/2026):** UC11 · B dùng **bộ chọn ngày** cho ô Hạn dùng; hi-fi chỉ mang tính minh họa. Việc dựng chưa làm: cần thư viện native (`npx expo install` module bộ chọn ngày theo SDK 58) nên phải build lại dev client Android và iOS; kiểm trên máy theo K2-30 ở `TESTER.md`.

**Ghi nhận cuối ngày:** `npx tsc --noEmit` sạch; Jest `--runInBand` 85 suites / 709 tests đạt (cảnh báo "did not exit one second after the test run": còn tác vụ bất đồng bộ chưa dọn, chưa điều tra).

## Nhật ký kiểm tra bước 1 trên máy · 15/12/2026 (Android SM-G610F API 27, backend local có `OPENAI_API_KEY_FILE`)

Công cụ: `adb` + `uiautomator dump` để đọc chữ/vị trí, chụp màn hình khi cần bố cục. Backend khởi động bằng `OPENAI_API_KEY_FILE=backend/.openai.key` (đã `chmod 600`; tệp loại khỏi Git bằng `.git/info/exclude`).

- **K7-25 (đạt):** người dùng thường (Hiếu) mở được `statistics`, `group`, `recipe-form`; quản trị viên mở bốn liên kết `statistics`, `group`, `recipe-form`, `cook?mealId=…` đều ở lại Trang Quản trị; khi chưa đăng nhập cả bốn về Màn chào.
- **K7-26 (đạt):** năm tab, Thống kê, danh sách mua (Thu K2-05), chi tiết công thức, Nhóm, Hộp thư, Cài đặt, Hồ sơ, Tìm kiếm, Đổi mật khẩu mở và quay lại đúng; đăng xuất (hộp thoại xác nhận) → Màn chào; đăng nhập lại → Trang chủ; khởi động lại app giữ phiên và về Trang chủ.
- **K7-10 (đạt một phần):** chi tiết chính admin chỉ có "Thu hồi quyền quản trị", không có "Khóa tài khoản". Thu hồi khi còn admin khác: backend chấp nhận, phiên bị thu hồi, app về Màn chào (đúng thiết kế). Thu hồi khi là admin cuối cùng: backend từ chối ("Không thể hạ quyền quản trị viên cuối cùng") nhưng **hộp thoại không tự đóng, banner lỗi nằm sau hộp thoại** (lỗi cũ, chưa sửa; ghi ở "Lỗi và việc còn mở" của `TESTER.md`).
- **K7-28 (một phần, đạt các sheet đã mở):** "Tạo danh sách mới" và "Thêm món · Sáng" (bàn phím chữ/số mở): nút Tạo thấy và chạm được; nút Thêm phải cuộn mới thấy; tiêu đề bị cắt dưới thanh trạng thái khi bàn phím mở. "Khóa tài khoản" (bàn phím mở): lý do, nút khóa, Hủy đều thấy. Bộ chọn đơn vị (10 mục): cao ~91%, không tràn. Gộp thực phẩm (23 mục): cao ~92%, một vùng cuộn, cuộn tới mục cuối. Sheet cấu hình (bàn phím số): Hủy/Xác nhận trên bàn phím. Còn lại: sao chép danh sách, "Thiếu".
- **Sự cố khi kiểm:** thu hồi quyền admin@example.com (còn admin khác) hạ tài khoản về `user`; khôi phục bằng `scripts/make-admin.sh admin@example.com admin`. Để thử nhánh bị từ chối đã tạm hạ `fe-it-1795927850607@example.com` về `user` rồi khôi phục `admin`. Hiện cả hai là admin.


### Bước 1 (tiếp) · 15–16/12/2026, Android SM-G610F, backend local
Công cụ phụ (scratchpad, không commit): script tạo tài khoản qua Mailpit, proxy HTTP (đặt `adb reverse 58080` → proxy 58081 để bỏ trường JSON/trả 500/trả danh sách rỗng; đã trả `adb reverse 58080 58080` và tắt proxy), ảnh thử `avatar_red.png`, `avatar_blue.png` trong `/sdcard/Download` (không dùng ảnh cá nhân của máy).
- **K1-15 (đạt):** quản trị viên đổi ảnh (cắt vuông → Lưu): toast "Đã lưu thay đổi." (MSG10 khớp), AdminHeader đổi sang ảnh mới. Người dùng thường (kh03.a): header Trang chủ đổi ngay sang ảnh mới sau khi quay lại.
- **KH-01 (đạt):** backend luôn tự chuyển danh sách sang `completed` khi mua/bỏ qua/xóa hết mặt hàng, nên "đang mua, còn 0" không dựng được bằng API; ép trạng thái `shopping` trên DB local (UPDATE `shopping.shopping_lists`, danh sách "Thử KH-01c" của kh01.a@example.com): thẻ "Tiếp tục mua" hiện "Chưa có món cần mua". Nhánh thiếu `remainingItemCount` (proxy bỏ trường): "Mở danh sách mua sắm".
- **KH-03 (đạt):** lỗi một phần (proxy trả 500 cho `recipe-suggestions`): banner "Chưa tải được một số nội dung." + "Thử tải lại", phần danh sách mua đã tải vẫn hiện; bỏ lỗi rồi bấm Thử tải lại thì gợi ý hiện. Nhánh rỗng: tài khoản mới vẫn thấy 2 công thức mẫu của dữ liệu test (Thu canh K7, Thử mẫu K3) nên dùng proxy trả `items: []`: "Chưa có món gợi ý. Bạn có thể thêm thực phẩm vào tủ rồi thử lại." (giả lập, không phải backend thật).
- **K1-16a (đạt):** đăng ký email đã dùng: MSG03 "Email này đã được sử dụng. Bạn có thể đăng nhập hoặc khôi phục mật khẩu." + nút; bấm thì Đăng nhập điền sẵn email.
- **K1-16c (một phần, có lỗi sửa):** đặt `group.maxMembers=3` qua PUT cấu hình admin (đã trả 10). Phía người nhập mã (kh03.a, mã nhóm đầy): "Nhóm đã đạt số thành viên tối đa." (không số, đúng thiết kế người nhập). Phía trưởng nhóm: `GET invites/current` trả 422 khi nhóm đầy, app hiện câu mất kết nối (lỗi); đã sửa `group-invite.tsx` hiện MSG09 không kèm số (Jest +1, kiểm lại trên máy đạt). Chưa đạt kỳ vọng cũ "3/3" và "(3 người)" vì backend không trả số khi đầy (xem TESTER "Lỗi và việc còn mở").
- **K1-04 (đạt):** token sai (deep link `reset-password?...resetToken=sai-token-xyz`): "Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hiệu lực." (chữ giao diện). Mã OTP quên mật khẩu: đồng hồ "Mã hết hạn sau 04:27" chạy, hết 5 phút thì banner MSG04 + "Mã đã hết hạn. Hãy yêu cầu mã mới để tiếp tục." + "Gửi lại mã" bật.
- **K7-28 (đạt):** sheet "Thêm phần thiếu" của công thức (2 mục, chọn danh sách, nút Thêm) vừa màn hình, không cuộn. Sao chép danh sách là màn đầy đủ `shopping-copy`, không phải sheet: bình thường tốt, bàn phím mở thì che dòng mặt hàng và nút Tạo.
- **Dữ liệu thử còn sót:** tài khoản kh01.a@example.com (3 danh sách "Thử KH-01*" completed + 1 `shopping` ép bằng DB), kh03.a@example.com (ảnh xanh); ảnh admin đổi thành màu đỏ; mật khẩu hieu không đổi (đặt lại bị từ chối); quyền ảnh/media đã cấp cho app trên máy.
- Mốc: `tsc` sạch, Jest 85 suites / 710 tests đạt.

### K7-10 (sửa và kiểm lại) · 16/12/2026
- Quyết định: K1-16c chấp nhận thiếu số tối đa, chỉ hiện "Nhóm đã đạt số thành viên tối đa." (người thực hiện, 16/12).
- Lỗi: hộp thoại "Thu hồi quyền quản trị?" không đóng khi backend từ chối, banner lỗi nằm sau. Sửa `src/app/admin/user.tsx` (`setRoleOpen(false)` trong nhánh lỗi của `apply`); test mới trong `admin-users.test.tsx` (thất bại khi bỏ bản sửa, đạt khi có).
- Máy thật: hạ admin còn lại về user, `admin@example.com` là admin cuối: Thu hồi quyền → backend từ chối, hộp thoại đóng, banner "Không thể hạ quyền quản trị viên cuối cùng" thấy rõ. Đã khôi phục cả hai tài khoản về `admin`. tsc sạch; Jest chạy riêng `admin-users` 13/13 (toàn bộ 711 tests chưa chạy lại sau sửa này).

### Kiểm tra bước 2 (K2-11, K4-AI, KH-06) · 16/12/2026
- Chuẩn bị: tài khoản ngoài nhóm `ngoai@example.com` (MatKhau123, chỉ có không gian Cá nhân, tạo bằng đăng ký + OTP Mailpit). Backend chạy lại **không key** (`OPENAI_API_KEY_FILE=` rỗng ghi đè `.env` qua `scripts/dev.py run`) và **đang để chạy như vậy**; muốn có key: `OPENAI_API_KEY_FILE="$PWD/.openai.key" make run`.
- **K2-11 đạt:** danh sách "Thử K2-11 mua thay" (nhóm Gia đình), Rau muống giao Đức; Hiếu chạm ô → hộp thoại "Mua thay?" đúng MSG12 → mặt hàng `purchased`, `purchasedBy` Hiếu, `assigneeId` Đức. Đức nhận "Mặt hàng đã được mua thay" ở backend và thấy trong Hộp thư trên máy. Lần đầu người thực hiện báo không thấy hộp thoại nhưng thông báo 06:54 chứng tỏ đã gửi `onBehalf`; sau khi hoàn tác bằng API, hộp thoại hiện đúng. Chưa giải thích (nghi nhầm lẫn thao tác), mức thấp.
- **K4-AI:** Hủy giữ màn (đạt). Có key nhưng **chưa gắn thanh toán**: Đồng ý và gửi → "Đang lấy gợi ý AI…" → "Không tạo được gợi ý AI. Bạn có thể thử lại."; DB `ai_jobs`: `failed`, `provider_unavailable` sau 3,6 giây (nguyên nhân: OpenAI từ chối do hết hạn mức; `mealai/openai.go` gom 429 vào `ErrUnavailable`, không phải lỗi app). Không key: "Gợi ý AI hiện chưa khả dụng." (503, không tạo job mới), danh sách gợi ý theo tồn kho vẫn dùng được (đạt). **Nhánh thành công chưa kiểm được.**
- **KH-06:** đạt hai nhánh lỗi bằng liên kết sâu với tài khoản ngoài nhóm: job nhóm Gia đình → "Gợi ý AI đã hết hạn hoặc bạn không còn quyền xem."; thiếu tham số → "Không tìm thấy gợi ý AI.". Nhánh mở từ thông báo hoàn tất chưa kiểm (cần job `ready`).
- Dữ liệu thử còn sót: danh sách "Thử K2-11 mua thay" (Hoàn tất, nhóm Gia đình); 1 job AI `failed`; tài khoản `ngoai@example.com`. Máy đang đăng nhập `ngoai@example.com`.

### Kiểm tra bước 3: ngắt mạng thật · 16/12/2026
- Cách ngắt: `adb kill-server` rồi `adb start-server` và chỉ `adb reverse` 8083, 59000 (khôi phục thêm 58080). Cách này cắt được cả kết nối keep-alive cũ (khác với chỉ gỡ reverse). Người thực hiện thao tác trên Android SM-G610F, agent đối chiếu backend.
- **K3-23 đạt:** Cá nhân của Hiếu, 2 món (17/12, 18/12) dùng "Thử mẫu K3"; màn Nguyên liệu cần mua, sửa Cà chua 1.200 → 1500, "Tạo danh sách" khi mất mạng → MSG33 + "Thử lại", dòng đã sửa giữ 1500. Bật mạng, tạo lại thành công; backend có đúng một danh sách "Mua cho tuần 16/12 – 20/12" (Cà chua 1500 g, Trứng gà 12 quả), không tạo trùng.
- **K6-03 đạt:** gõ "ca" có kết quả (Công thức 1, Danh mục thực phẩm 4); ngắt mạng, đổi từ khóa "trung" → MSG33 + "Thử lại".
- **KH-07 đạt:** Nhật ký quản trị, cuộn tới "Tải thêm", ngắt mạng, chạm → MSG33, các dòng đã tải còn nguyên.
- **K7-24 đạt:** sửa công thức mẫu "Thu canh K7" (25 → 40 phút), Lưu khi mất mạng → MSG33, form giữ nguyên dữ liệu và nguyên liệu; thoát không lưu.
- **Header trống lúc mất mạng (tái hiện, chưa sửa):** force-stop rồi mở app khi API bị ngắt: chip không gian chỉ có mũi tên, avatar trống; có banner MSG33 + "Thử lại"; sau khi có mạng bấm "Thử lại" header hồi phục. Ghi ở "Lỗi và việc còn mở" của TESTER.
- Lưu ý công cụ: chạm vào nút dev tools nổi bật nhầm "Inspect"; khởi động lại app để tắt.
- Dữ liệu thử còn sót: danh sách "Mua cho tuần 16/12 – 20/12" và 2 món lịch (17/12, 18/12) ở Cá nhân của Hiếu. Máy đang đăng nhập admin.

### Kiểm tra bước 4: cử chỉ và trợ năng · 16/12/2026
- **K3-17 đạt** (Cá nhân của Hiếu, tuần 14–20/12; sandbox `cook`, món X nấu qua thiết bị B): nhấn giữ món Đã nấu không kéo được, món giữ nguyên; kéo món Dự kiến thả vào ô quá khứ (Trưa T3 15) → "Chỉ có thể lập kế hoạch từ hôm nay đến 28 ngày tới.", món về chỗ cũ; ngắt mạng thật rồi thả vào Trưa T6 18 → MSG33, món về lại Trưa T4 16.
- **K5-05 rời màn khi đang tạo đạt:** xuất chỉ mất ~0,05–0,6 s nên tạm dừng tiến trình backend bằng `kill -STOP` rồi `kill -CONT`. Lần 1 (đóng 40 s): vượt timeout client 15 s nên báo lỗi kết nối, không tạo bản xuất (đúng thiết kế, không phải lỗi). Lần 2 (đóng 12 s, bảng PDF/CSV mở sẵn, chạm PDF rồi Quay lại): `report.exports` có hai bản `ready`, Hộp thư có hai thông báo "Báo cáo đã sẵn sàng" (chữ "Tệp báo cáo của bạn đã được tạo. Mở báo cáo để tải về."); chạm một thông báo mở Thống kê. Lưu ý: bản xuất thứ nhất được tạo ngay trước lúc đóng (thao tác nhanh hơn dự kiến), nên khoảng đóng chưa chắc phủ đúng lúc yêu cầu đang bay; vẫn kết luận được rằng rời màn không làm mất bản xuất hay thông báo.
- **KH-10 đạt:** tương phản chữ gợi ý `#666666` trên `#F6F6F6` = 5,31:1 (đạt AA 4,5:1). TalkBack bật bằng `adb shell settings put secure enabled_accessibility_services …` (tắt lại bằng `""` và `accessibility_enabled 0`): đọc tên ô và chạm đúp mở màn tìm. Quan sát: máy đọc tiếng Việt bằng giọng tiếng Anh do cấu hình TTS của máy; app không có cách đặt ngôn ngữ đọc trên Android, không coi là lỗi app. VoiceOver (iOS) để bước 6.
- Dữ liệu thử còn sót: bản xuất báo cáo (2) và thông báo ở Cá nhân của Hiếu; món X Đã nấu (hôm nay) và Y Dự kiến từ sandbox `cook` (đã chạy `cleanup.mjs`, món Đã nấu không xóa được); các món "Thử mẫu K3" ngày 17–18/12 và danh sách "Mua cho tuần 16/12 – 20/12".

### Kiểm tra bước 5: email tài khoản (KH-11) · 16/12/2026
- **Mailpit (agent) đạt:** tài khoản thử `kh11@example.com`; ba thư (đăng ký, quên mật khẩu, khóa kèm lý do `Vi phạm <b>điều khoản</b> & "quy định" <script>x</script>`) đều `multipart/alternative` có bản văn bản thuần và HTML, `charset=UTF-8`, `quoted-printable`; HTML có `lang="vi"`, `viewport`, `max-width:560px`; mã OTP đọc rõ ở bản văn bản; lý do khóa trong HTML được thoát (`&lt;b&gt;…&amp;…&#34;…&lt;script&gt;`), không có thẻ thô; bản văn bản thuần giữ nguyên ký tự.
- **SMTP thật qua Mailjet (`in-v3.mailjet.com:25`, nạp từ `backend/.mailjet.env`, quyền 600, đã thêm vào `.git/info/exclude`)**: job `email` thành công mỗi lần (~3,5–4,1 s); nhánh STARTTLS + AUTH hoạt động với máy chủ thật (cổng 25 và 587 đều mở từ máy này; backend chỉ hỗ trợ STARTTLS, không có SSL ngầm 465).
  - `SMTP_FROM` là địa chỉ `@gmail.com`: Gmail không nhận (DMARC). Đổi sang địa chỉ trên tên miền `hicas.vn`: Mailjet báo Delivered cho `aobaharuki0110@gmail.com` và `bao.tg235019@sis.hust.edu.vn` nhưng cả hai hộp thư **không nhận được** (SPF/DKIM của `hicas.vn` lỗi, người thực hiện không có quyền sửa DNS).
  - `tranbaohnth@yahoo.com`: nhận được cả ba thư, **vào Spam**; mở trên điện thoại: bố cục HTML đúng cả ba; lý do khóa hiện nguyên ký tự (không đậm, không mất thẻ). Đạt.
- Phát hiện: backend luôn đổi email về chữ thường, nên không thử được địa chỉ viết hoa/thường như hiển thị ở Outlook; thư gửi tới bản chữ thường.
- Backend đã trả về cấu hình cục bộ (Mailpit, không key OpenAI) sau khi xong.
- Dữ liệu thử còn sót: tài khoản `kh11@example.com` (bị khóa), `tranbaohnth@yahoo.com` (bị khóa), `aobaharuki0110@gmail.com` và `bao.tg235019@sis.hust.edu.vn` (chờ xác thực, chưa kích hoạt được).

### Quyết định cuối phiên 16/12/2026
- Bỏ qua xử lý SPF/DKIM của `hicas.vn` (người thực hiện không có quyền DNS): KH-11 chỉ còn nhánh Gmail/iOS Mail trong `TESTER.md`, làm khi có tên miền gửi đã xác thực.
- Bước 6 (iPhone/iPad: K1-14, K2-30, K2-39, KH-12, K5-05 iOS, K7-24 iPhone) hoãn, chưa ưu tiên.
- Bước 2 nhánh thành công của K4-AI/KH-06 tạm bỏ qua do chưa có hạn mức OpenAI (người thực hiện, 16/12).
- Môi trường cuối phiên: backend chạy cấu hình cục bộ (Mailpit, không key OpenAI) do phiên này khởi động; Metro 8083 và Colima do phiên trước khởi động, để nguyên; máy Android đang đăng nhập admin.

## 17/12/2026 · Kiểm tra Mua sắm trên Pixel 7 giả lập

- Backend Docker local, không gian Cá nhân. Màn Danh sách hiện trang đầu đến mục 50. Bấm “Tải thêm” và cây giao diện hiện mục 51. Đã xóa 104 danh sách dữ liệu thử.
- Test Jest toàn bộ đạt 713. Chưa kiểm Lịch sử và tình huống lỗi trang sau trên thiết bị.

## 17/12/2026 · Staging HTTPS trên Lima VM (Consul + Nomad + Traefik)

- Dựng `dicho-stage`: rootless Docker Compose giữ PostgreSQL/Redis/SeaweedFS/Mailpit (volume dữ liệu mẫu còn nguyên); container compose `app` bỏ để tránh trùng cổng. Consul/Nomad 2.1.1 chạy systemd native, ACL bật, secret runtime + TLS + token Traefik seed vào Consul KV; Traefik 3.6.25 chạy Nomad job, router API lấy từ Consul Catalog. `dicho-migrate` batch job hoàn tất, API/worker/Traefik running.
- Sửa trong lúc dựng: Nomad template destination phải là `local/...`; Traefik dùng `--configfile`; bỏ tag prefix `dicho` cho Consul Catalog; service API/worker đăng ký `address="127.0.0.1"` để tránh IP node không health check được.
- Kiểm host: `curl --cacert ... https://api.dicho.localhost/readyz` → 200; HTTP 80 → 301 HTTPS; dashboard/Consul/Mailpit 401 khi thiếu auth; `files.dicho.localhost` 403; `openssl s_client` Verify return code 0.
- Kiểm API HTTPS: đăng nhập, spaces, recipe suggestions; tạo gợi ý AI `POST /spaces/{sid}/ai-recommendations` (`servings=3, limit=3`) → 202 → poll `ready`, Gemini trả `Trứng xào cà chua`, `Canh chua cá lóc`. `servings=2/4` trả 400 do không biểu diễn chính xác lượng nguyên liệu (ghi nhận, chưa sửa).
- Simulator: thêm CA vào keychain iPhone 18 Pro và iPad mini A20 Pro; Metro mới trên 8086 với `EXPO_PUBLIC_API_URL=https://api.dicho.localhost`. iPhone: đăng xuất/đăng nhập lại qua HTTPS (`hieu@example.com` / `MatKhau123`), chọn `Nhóm Gia đình` thấy dữ liệu, tab Mua sắm tải danh sách, Gợi ý món ăn → `Gợi ý bằng AI` → đồng ý → hiện hai kết quả AI. iPad: đăng nhập `admin@example.com`, trang Quản trị và Nhật ký quản trị hiển thị đúng bản ghi `quan@example.com`.
- Quirk Maestro/iOS: nút `done` của bàn phím để submit form; dialog `Save Password?` của iOS không có trong accessibility tree — chạm theo tọa độ (`40%,61%` trên iPad) để chọn `Not Now`.

## 18/12/2026 · Hướng dẫn nấu bằng hình

Android Pixel 7 mở màn hướng dẫn của “Rau củ xào · Demo pixel” trong không gian Cá nhân. Đã bấm Bước tiếp từ rửa rau sang thái hạt lựu cà rốt, bấm Khung tiếp và thấy khung 2/8. Công thức này được giữ trên backend dev cổng 58080 để mở lại khi demo.

## 18/12/2026 · Hướng dẫn nấu 126 thao tác và staging RAG

### Frontend
- Viết lại kiểm thử `src/__tests__/pixel-cooking.test.tsx` cho 126 mã thao tác: phủ danh sách, khung đầu khác nhau, 126 clip không trùng, hướng dẫn theo nguyên liệu, an toàn thịt sống, nhãn giai đoạn và tìm kiếm thư viện; xoá `src/features/cooking/variants.ts`. Các tệp đã commit `e402016` (và bản sửa giao diện `938fb4f`).
- Chạy lại tại `frontend/`: `npx tsc --noEmit` sạch; `npx jest --runInBand` đạt 87 suites / 727 tests (có cảnh báo open handle vô hại). Không coi Jest là kiểm chứng thiết bị.
- Công cụ xem trước cục bộ `/tmp/cookprev2/preview.js` + `rsvg-convert` đã dùng để soát 126 hoạt cảnh; không đưa vào repo.

### Backend RAG
- Thêm `internal/modules/knowledge`: `corpus.go` (nhúng `data/corpus.json` 10 tài liệu và `data/finetune.jsonl` 42 ví dụ), `embed.go` (băm đặc trưng cục bộ 768 chiều, batch Gemini ≤64), `qdrant.go` (REST collection/upsert/search, tuỳ chọn), `service.go` (đồng bộ checksum, chunk ≤420 rune, tìm kiếm cosine + trùng từ vựng, `Guidance` ≤3 mục ≤600 ký tự), `http.go` (`GET .../knowledge/search` mã `AI03`, kiểm tra thành viên, `limit` 1–20).
- Nối `cmd/server/main.go` + `internal/app`: tự ingest khi khởi động (tuỳ chọn `KNOWLEDGE_INGEST`, `KNOWLEDGE_EMBED_PROVIDER`, `QDRANT_*`). `mealai.Prompt` có `Guidance []string` giới hạn 5 mục / 600 rune; `worker.go` chèn tối đa 3 đoạn từ corpus khi có ứng viên.
- Cập nhật `api/build.py` sinh `api/openapi.json` (79 paths, 107 operations, 221 schemas).
- Kiểm cục bộ: `go build ./...`, `go vet ./...` sạch; `go test ./internal/modules/knowledge ./internal/modules/mealai ./internal/app ./api -count=1` và `go test ./... -count=1` đạt (unit; test build tag integration không chạy cục bộ).

### Triển khai staging Lima VM
- Đồng bộ mã nguồn backend vào `~/dicho-stage/backend` (loại trừ `.env`, `.local`, `compose.override.yaml`), build image `dicho-backend:local` trong VM với rootless Docker.
- Lần đầu chạy `deploy.sh`: migration 052 đã vào `schema_migrations` nhưng bảng `knowledge` rỗng, API log vẫn là tiến trình cũ vì `nomad job run` không đổi spec nên không thay allocation. Đã sửa `backend/deploy/staging/scripts/deploy_jobs.sh` gọi `nomad job restart -on-error=fail` cho `dicho-api`/`dicho-worker` sau khi cài binary mới và chạy lại `deploy.sh --no-trust-simulators`: cả hai job restart, `/readyz` 200.
- Log sau restart: `knowledge corpus ready updatedDocuments=10 model=local-hash-v1 qdrantCollection=""` ở API; worker báo `updatedDocuments=0`. Truy vấn PostgreSQL staging: `knowledge.documents=10`, `knowledge.chunks=40`, `knowledge.chunk_embeddings=40` (768 chiều).
- Thử HTTPS từ host (`curl --cacert ~/.local/share/dicho-dev/vm-stage/dicho-ca.crt --resolve api.dicho.localhost:443:127.0.0.1`, tài khoản `hieu@example.com`, không in token):
  - `GET /it4788/v1/spaces/{sid}/knowledge/search` với `q=bảo quản thực phẩm trong tủ lạnh` trả 200, 3 mục (`an-toan-thuc-pham` 0,583; `bao-quan-thuc-pham` 0,514…), `q=dị ứng hải sản thay thế` trả `di-ung-va-an-toan-mon-an` 0,468; `limit=1` → 1 mục, `limit=20` → 10 mục.
  - Đầu vào sai: thiếu `q` → 400, `limit=21` → 400, `sid` không phải UUID → 404, không Bearer → 401.
  - `POST .../ai-recommendations` với `servings=2` và `servings=4` (ngày 2026-12-19, bữa tối, `limit=3`) đều nhận 202, polling `AI02` đạt `ready` với 1 món và lý do tiếng Việt liên quan thịt ba chỉ sắp hết hạn (xác nhận bản sửa `813d169`; đã dùng 2/10 quota ngày của tài khoản thử).
- Chưa đặt `QDRANT_URL`/`KNOWLEDGE_EMBED_PROVIDER=gemini` trên staging; tìm kiếm dùng PostgreSQL JSONB với embedder cục bộ.

### Kiểm tra tích hợp điều hướng

- Bao phủ hai trường hợp Quay lại từ chi tiết công thức bằng Jest. Trên iPhone, mở Gợi ý bằng AI qua link, bấm Quay lại, thấy Trang chủ và không thấy cảnh báo GO_BACK.
- Đã kiểm luồng mở hướng dẫn Thịt kho và sang bước tiếp theo. Lần thử đóng hướng dẫn chạm nút nổi Expo Dev Client che vùng nút Đóng. Đây là lớp phủ của bản debug.
- Smoke K1–K5 chạy trên API kiểm thử riêng và PostgreSQL dùng một lần, dùng Mailpit, không đổi cấu hình Gmail của app đang chạy. 39 kiểm tra HTTP đạt, gồm OTP, nhóm, mua sắm, nhập kho, lên lịch, nấu, báo cáo, S3, CSV và PDF. Test client tích hợp cũng đạt sau khi trỏ về cùng API thử và chỉ định đúng DB để cấp quyền admin.

### Thiết bị ảo iPhone 18 Pro & iPad mini (iOS 27.3, staging HTTPS)

- **Sửa nhận diện và câu chữ (`actions.ts`)**: chuẩn hoá bớt dấu cho từ khoá khi dựng `DETECT_INDEX`; thêm `cat`/`thai` cho thao tác thái nhỏ để “Cắt rau cải.” không còn rơi về `prep`; tên nguyên liệu viết thường khi đứng giữa câu; tiêu đề bước dùng dạng `Nhãn · Nguyên liệu`; `pixel-cooking.test.tsx` bổ sung kiểm tra “Cắt rau cải.” → `chop` và tiêu đề mới. `tsc` sạch, Jest 87 suites / 729 tests đạt.
- **Môi trường**: dừng Metro 8087 của worktree cũ để dev client không nạp lại bundle cũ; iPhone 18 Pro (`413E655E-88E5-4B8B-8E8C-C67DC3B17FAD`) mở lại `exp+dichothongminh://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8086`, xác nhận có tab “Theo công thức / Thư viện 126 thao tác” và nhãn mới.
- **PC-01 (đạt trên iPhone; iPad đã kiểm bố cục trước đó)**: cuộn hết 126 thao tác tới “Tắt bếp”; gõ không dấu vẫn ra đúng thao tác có dấu: `tat bep` → Tắt bếp, `nau chao` → Nấu cháo, `chien khong dau` → Chiên không dầu, `cat hat luu` → Thái hạt lựu. Mở “Tắt bếp”, “Khung tiếp” 1/8 → 2/8 (nhãn “Vặn núm về vị trí tắt”), “Phát minh họa” chạy tới 8/8 “Kiểm tra lửa đã tắt hẳn” rồi “Tạm dừng”. Mở “Thái hạt lựu”, đổi nguyên liệu Cà chua → Thịt → Chanh chỉ đổi đồ vật/màu, giữ nguyên thao tác và nhãn pha. Không tràn/cắt nút trên iPhone.
- **PC-02 (đạt trên iPhone)**: tạo tạm công thức “Kiểm thử an toàn tạm” trong không gian Cá nhân (`01a28471-0b6f-741c-a135-293b7b4752b4`) gồm “Rửa sạch thịt gà sống.”, “Ướp cà rốt với ớt.”, “Tắt bếp.”; mở bằng `guide=1`: bước 1 hiện “Không rửa thực phẩm sống” + “Lưu ý an toàn”, không có hoạt cảnh/Khung tiếp; bước 2 là “Ướp · Cà rốt” chỉ có chip Cà rốt (không nhận nhầm ớt); bước 3 “Tắt bếp · Cà rốt”. Đã xoá công thức tạm và xác nhận danh sách công thức cá nhân trở lại 2 món mẫu.
- **PC-03 (đạt một phần)**: “Khung tiếp”, “Bước tiếp” hoạt động, giữ vị trí bước khi đổi tab, đóng modal trở lại chi tiết công thức; iPad mini hiển thị đủ bước 6/6, ảnh, chữ, nút, không cắt. Chưa kiểm nhánh Reduce Motion trực tiếp vì `simctl ui` không có tuỳ chọn này.
- **KB-02 (đạt trên iPhone)**: tạo job AI staging `servings=2, limit=1, dinner 2026-12-20` → `ready` với “Thịt kho” và lý do “Thịt ba chỉ đang hết hạn…” (quota ngày đã dùng 3/10). Mở deep link `ai-recommendation` thấy thẻ “Gợi ý từ AI / Thịt kho / Xem cách nấu”; mở công thức không có bước thì hướng dẫn sinh 3 bước “gợi ý theo món”: “Chuẩn bị · Thịt ba chỉ”, “Luộc, nấu · Thịt ba chỉ”, “Bày ra đĩa · Thịt ba chỉ” kèm chip nguyên liệu Thịt ba chỉ/Nước mắm và hoạt cảnh tương ứng. Phần chèn guidance RAG nằm ở prompt worker (kiểm bằng unit test/log, không hiển thị trên UI).
- **Lưu ý dev client**: nút nổi “Tools” của Expo (chỉ bản debug) nằm đè vùng nút “Đóng” của modal hướng dẫn; chạm trúng sẽ mở Dev Menu. Không phải lỗi giao diện app.

### 19/12/2026 · Yêu cầu món bằng AI

- Đồng bộ OpenAPI và kiểu request frontend với trường `preferences`. Job cũ hoặc request bỏ trống tiếp tục được xử lý. Retry giữ khóa khi payload không đổi, tạo khóa mới nếu sửa prompt.
- Giữ bước xin đồng ý trước khi chuyển yêu cầu cho nhà cung cấp. Kiểm trên VM staging với prompt mẫu và yêu cầu 301 ký tự. Gemini trả job ready, API từ chối văn bản quá dài với HTTP 400.

### 19/12/2026 · Bản nháp yêu cầu cho AI

- Chuyển bản nháp lên màn Gợi ý món ăn để component tạo job có thể nhận bộ lọc mới mà ô nhập giữ nội dung trong cùng không gian. Kết quả chỉ hiện nội dung của request đã gửi, kể cả khi người dùng đang sửa bản nháp tiếp theo.
- Bổ sung kiểm tra hồi quy trong các test bộ lọc và tạo job. Metro 8086 trả bundle iOS HTTP 200.

### 19/12/2026 · Bỏ thư viện khỏi giao diện người dùng

- Luồng nấu mở trực tiếp theo từng bước. Giữ các clip, nút Bước trước/Bước tiếp và lưu ý an toàn, đồng thời bỏ nhánh hiển thị thư viện.
- Bổ sung xác nhận giao diện không hiện nút thư viện và ô tìm thao tác trong test hướng dẫn nấu.

### 19/12/2026 · Media và kho công thức staging

- Media mục đích food cho phép admin tải ảnh của danh mục dùng chung, giữ quyền ảnh riêng theo thành viên. Pantry summary trả ID ảnh sẵn sàng mới nhất. Món ăn dùng luồng ảnh và cập nhật có If-Match hiện có.
- Đã chạy migration 053, nạp dữ liệu mẫu qua API, đọc lại ảnh từ S3 và kiểm tra hai job Gemini qua HTTPS. Ảnh được tạo bằng ImageGen.

### 19/12/2026 · Thư viện ảnh pixel-art 100 nguyên liệu

- Thay ô chữ cái đầu ở `FoodRow` (danh sách tủ lạnh, sắp hết hạn, tìm kiếm) và thẻ kết quả UC11 (`stock-items`) bằng `<FoodIcon>` vẽ SVG từ lưới pixel 64×64 (toạ độ vẽ 0..32, raster gấp đôi để pixel nhỏ và nét mảnh hơn); nguyên liệu chưa có ảnh dùng ảnh giỏ rau quả dự phòng, không hiển thị chữ cái. `FoodRow` vẫn ưu tiên ảnh thật khi có `imageObjectId`.
- Thêm `src/features/food-icons/`: `artCanvas.ts` (khung vẽ, tự thêm viền nâu 1 pixel, gộp dải ngang thành đường SVG), 8 tệp vẽ 100 nguyên liệu (36 rau/củ/nấm, 11 trái cây, 12 thịt/trứng, 11 hải sản, 7 đậu, 8 lương thực, 3 sữa, 12 gia vị), `foodArt.ts` (tra theo tên có dấu, không dấu, tên ghép; phân biệt Dứa/Dừa nhờ dấu), `FoodIcon.tsx`. Xoá `initialOf` trong `fridge.ts`.
- Xem trước 100 ảnh bằng `npx tsx scripts/food-icon-sheet.ts` + `rsvg-convert`; tinh chỉnh gừng, thì là, mộc nhĩ ở lưới 64.
- `npx tsc --noEmit` sạch; Jest 88 suites / 739 tests đạt (thêm `food-icons.test.tsx` 8 test, `stock-items.test.tsx` kiểm ảnh thẻ kết quả).
- Kiểm trên thiết bị ảo: iPhone 18 Pro (Nhóm Gia đình) tab Tủ lạnh hiển thị ảnh pixel cho Đậu phụ, Cà chua, Cá lóc, Dứa, Sữa tươi, Thịt ba chỉ, Rau muống, Trứng gà và cuộn danh sách; iPad mini cùng không gian hiển thị đủ hàng, không cắt, ảnh pixel cho các món chưa có ảnh thật. Lần đầu đổi không gian trên iPad gặp màn mất kết nối tạm thời do staging phản hồi chậm; quay lại thì tải được.

### 19/12/2026 · Stringers và bản web

- Tham chiếu Stringers v1.13.0 (a15c61f), Mobile UI Design, Craft Floor và Expo/React Native. Giữ nhận diện hiện có và đưa spacing, breakpoint, kích thước vùng chạm vào theme.
- Expo xuất được bundle web sau khi thêm React Native Web và Metro Runtime theo SDK. Phiên web chỉ lưu trong bộ nhớ. Kiểm được login/profile HTTP qua proxy preview nội bộ; thao tác trình duyệt chưa xác nhận do kênh điều khiển không khả dụng.
- Đã mở Trang chủ trên iPhone, iPad và Pixel 7 giả lập. Worker staging bỏ ứng viên trùng tên và đã trả hai tên món riêng biệt trong job kiểm tra.
- Trên iPad, khi hai bước cùng đủ hiển thị, đã xác nhận cả bước rửa và bước cắt rau muống đến pha cuối. Loại ưu tiên một bước giúp clip thứ hai tự phát. Ảnh kiểm tra có trạng thái “Gom phần đã thái”. TypeScript và 739 test frontend đạt.

### 19/12/2026 · Lưới pixel-art 128×128, 205 nguyên liệu và 62 công thức mẫu

- Nâng lưới `ArtCanvas` từ 64×64 lên 128×128 (`ART_SIZE = 128`, `ART_SCALE = 4`, viền tự động 2px) để nét cong và chi tiết nhỏ rõ hơn; giữ nguyên toạ độ vẽ 0..32 của các hàm cũ.
- Thêm 105 ảnh pixel-art mới trong `art/moreVeg.ts` (29 loại rau/củ/nấm), `art/moreFruit.ts` (20 trái cây), `art/moreProtein.ts` (31 loại thịt/hải sản/đậu hạt), `art/morePantry.ts` (25 lương thực/sữa/gia vị), tổng 205 nguyên liệu; mọi ảnh có viền nâu, >20 dải ngang và >2 lớp màu.
- Cập nhật `scripts/seed-cooking-content.mjs`: tự tạo đơn vị/thực phẩm còn thiếu trong danh mục dùng chung bằng khóa ổn định rồi tạo 50 công thức mẫu mới (tổng 62 công thức mẫu trên staging), dùng tên nguyên liệu khớp thư viện ảnh; giữ nguyên 9 ảnh JPEG mẫu hiện có.
- Đã chạy script với staging HTTPS: 62 công thức mẫu đã công bố, 3 ảnh món và 6 ảnh nguyên liệu đã gắn. Không tạo thêm ảnh JPEG mới vì các job ImageGen báo tài khoản OpenCode API hết số dư.
- `tsc --noEmit` sạch; Jest 88 suites / 739 tests đạt. Xem lại contact sheet 205 ảnh bằng `rsvg-convert`; chưa kiểm ảnh mới trên simulator/Android.

### 19/12/2026 · Bổ sung 66 công thức và 80 thực phẩm vào staging

- Mở rộng `scripts/seed-cooking-content.mjs` thêm 66 công thức (bánh xèo, bún riêu cua, cá ngừ sốt cà, cà ri gà, sườn nướng sốt BBQ, chè, sinh tố, nước ép…), tự tạo thêm 80 thực phẩm và đơn vị `gói`; thêm thử lại khi API trả 429/5xx và phân trang đúng `meta.nextCursor` của `/admin/foods`.
- Chạy lại trên staging HTTPS: 128 công thức mẫu công bố (34 bữa sáng, 39 bữa trưa, 55 bữa tối; 3 món có ảnh JPEG), 151 thực phẩm (150 toàn cục đang hoạt động), 6 ảnh nguyên liệu giữ nguyên.
- Lưu ý: worktree có thay đổi song song khác ở `src/app/*`, `src/components/*` (chưa commit). Lần chạy `tsc --noEmit`/Jest đầy đủ hiện lỗi ở `change-password` (thiếu `contentFrame`, 4 test đỏ) không thuộc thay đổi này; không sửa và không đưa các tệp đó vào commit. Commit `7d33cd5` trước đó đã đạt 88 suites / 739 tests.

### 19/12/2026 · Rà soát UI trên iPad, iPhone và Android

- Dùng Stringers Mobile UI Design và bộ token hiện có cho các thành phần chung. Dùng ảnh bìa lớn khi công thức có ảnh. Công thức chưa có ảnh hiển thị dạng hàng ngắn, giữ thao tác mở, yêu thích và sao chép riêng.
- Đã đi qua năm tab trên iPad mini và Pixel 7. Trên iPad đã mở và đóng sheet tạo danh sách, mở Công thức mẫu và tới lịch tuần. Chụp Trang chủ trên iPhone với cỡ chữ trợ năng và khôi phục cỡ chữ sau khi kiểm.

### 20/12/2026 · Ảnh thật 278 mục, hoạt cảnh nấu 128×128 và dọn Docker local

- Viết lại `scripts/fetch-demo-photos.ts` (Wikipedia vi → en → search) và bổ sung `scripts/fetch-web-photos.ts` (Bing Images, cookie phiên `cc=vn&setlang=vi`, chọn ứng viên theo token tiêu đề, tải ảnh gốc, `sips` về JPEG 418×418, ghi `photos.json` sau mỗi lô).
- Chạy tìm ảnh web: thêm 166 ảnh đầu, sửa 31 ảnh chưa đạt và tinh chỉnh thêm các mục còn lại; manifest cuối có 278 mục / 278 tệp JPEG (9 ImageGen cũ, 87 Wikipedia, 181 Bing, 1 Wikimedia Commons). Toàn bộ 128 công thức và 150 thực phẩm đều có ảnh; không còn tên nào thiếu.
- Rà contact sheet (`/tmp/photo-sheet-1..12.png` và `/tmp/fix-sheet-*.png`): thay ảnh minh họa thực vật/bao bì/sai món của Wikipedia bằng ảnh món thật; các mục còn lại đã kiểm khớp tên. Một số ảnh còn chữ/banner hoặc bao bì sản phẩm nhưng vẫn là ảnh thật đúng mục (Bột gạo, Yến mạch, Cháo đậu gà, Bao bì Bánh tráng đã thay bằng ảnh Wikimedia Commons).
- `photos.json` dùng làm nguồn duy nhất trong `seed-cooking-content.mjs`; thêm `DEMO_REFRESH_PHOTOS=1`. README mô tả hai script và nguồn Wikimedia Commons của Bánh tráng.
- Kiểm mã: `npx tsc --noEmit` sạch; `npx jest src/__tests__/pixel-cooking.test.tsx` 8/8; `npx jest --silent` 88 suites / 739 tests đạt. Script kiểm `/tmp/check-scenes.ts`: 0 run tràn khung ở 800 frame hoạt cảnh chính và 72 frame cảnh cắt.
- Docker: `cd backend && docker compose --profile app down` đã xóa các container local `dicho-dev-*` (app, postgres, s3, redis, mailpit). VM `dicho-stage` giữ 4 container rootless `dicho-stage-{postgres,redis,s3,mailpit}` phục vụ dữ liệu staging; app (`dicho-api`, `dicho-worker`, `dicho-traefik`) chạy bằng systemd/Nomad `raw_exec`, không nằm trong Docker.
- Cập nhật README ghi chú `fetch-web-photos.ts` và cờ `allowRaw` trong `web-queries.json`.
- Nạp staging: lần đầu lỗi 429 ở `bun.jpg` do giới hạn 120 yêu cầu/phút và `GET /media/{id}` không thử lại; đã cho `attachImage`/`list` dùng `callRetry` (chờ tăng dần, thử lại 429/5xx), thêm `DEMO_SKIP_FOODS=1` để chạy tiếp phần công thức. Chạy lại: 150 ảnh nguyên liệu + toàn bộ công thức mẫu; kiểm DB staging: 128/128 công thức mẫu có `image_object_id`, 150/150 thực phẩm dùng chung có ảnh ready (151 target `food` gồm thực phẩm riêng `Rau cải`), 139 media `recipe` ready (gồm bản sao công thức người dùng), `/readyz` 200.

## 20/12/2026 · Trợ lý bữa ăn AI có ngân sách và chi phí tham khảo

### Nghiên cứu nguồn giá

- Đã rà các nguồn khả dụng: Open Prices chỉ có khoảng 4 giá Việt Nam, Numbeo chỉ có giá trung bình theo nhóm, các chuỗi bán lẻ Việt Nam không có API công khai ổn định. Không có API giá bán lẻ chính thức theo từng sản phẩm để dùng trực tiếp.
- Chọn hướng an toàn: bảng giá tham khảo nội bộ cho 150 thực phẩm seed (`reference-vn-market`), backend quy đổi theo đơn vị gốc (g/ml/cái) và tính theo khẩu phần; mọi chỗ hiển thị đều nói rõ đây là ước tính tham khảo, không phải giá thực tế.

### Backend

- Thêm `internal/modules/planning/cost.go`: `CostEstimate` (`total`, `perServing`, `pricedLines`, `totalLines`, `source`), bảng giá, `pricePerBaseUnit`, `estimateCost`, `baseQuantity`; làm tròn nửa ra xa 0, bỏ qua dòng không có giá và trả `nil` nếu không tính được đồng nào.
- `recipes.go`: `Recipe.EstimatedCost` (`omitempty`); `readRecipe` join `catalog.foods` để lấy tên/chiều/ hệ số đơn vị và tính chi phí theo đúng khẩu phần yêu cầu. Vì vậy chi tiết, danh sách, gợi ý và item AI đều có chi phí.
- `suggestions.go`: `Suggest` luôn điền `IngredientNames` (tối đa 30) và tính `EstimatedCost` từ nhu cầu đã nhân khẩu phần; `Missing`/`ExpiringUsed` vẫn là nguồn dữ kiện cho AI.
- `mealai`: `Candidate.Cost` + kiểm tra hợp lệ; prompt hướng dẫn dùng chi phí như ước tính tham khảo và không khẳng định đạt ngân sách khi thiếu giá; worker luôn lấy tập ứng viên rộng nhất (`Limit=0`, `IncludeNearMatches=true`, tối đa 10) nhưng `Prompt.Limit` vẫn là số kết quả người dùng yêu cầu. `Item` trả `missing`/`expiringUsed`; `Job` trả `servings`; `storedChoice` lưu hai mảng này. Job cũ (chỉ có `recipeId`/`reason`) được `Get` bổ sung dữ kiện từ truy vấn gợi ý hiện tại thay vì trả mảng rỗng gây hiểu nhầm “đủ nguyên liệu”.
- **Ngân sách có cấu trúc**: `AIRecommendationInput.budgetPerServing` (VND/khẩu phần, 0 hoặc bỏ qua là không giới hạn, tối đa 1.000.000) được kiểm tra, lưu trong `input` của job và trả lại ở `AIRecommendationJob.budgetPerServing` (tùy chọn để job cũ vẫn đọc được). Worker chuyển ngân sách vào `Prompt.BudgetPerServing`; prompt ưu tiên ứng viên có `cost.perServing` phù hợp và yêu cầu nói rõ khi món vượt ngân sách.
- Cập nhật `api/build.py`/`openapi.json`: thêm schema `CostEstimate`, `Recipe.estimatedCost`, `AIRecommendationItem.missing/expiringUsed`, `AIRecommendationJob.servings`, `budgetPerServing` ở input/job; chạy `python3 api/build.py` (79 paths, 107 operations, 222 schemas) và `npm run gen:api` cho frontend.

### Frontend

- `features/plan/suggestions.ts`: `AI_BUDGET_OPTIONS`, `AI_PREFERENCE_LIMIT`, `referenceCostLabel`, `budgetStatus`; ngân sách gửi thành trường `budgetPerServing` thay vì ghép câu vào `preferences`, nên yêu cầu người dùng vẫn tối đa 300 ký tự. `budgetStatus` chỉ kết luận “trong/vượt ngân sách” khi đủ dữ kiện, còn thiếu giá thì nói rõ số dòng đã tính.
- `features/plan/AIRecommendations.tsx`: chip ngân sách, thẻ kết quả có `MediaImage`, thời gian nấu, lý do, chip thiếu/sắp hết hạn, chip ngân sách, chi phí tham khảo mỗi phần kèm ghi chú khi chỉ tính được một phần; nút “Thêm phần thiếu vào danh sách” (gọi `fetchRecipe` rồi mở `MissingSheet`), “Thêm vào lịch” (`AddToPlanSheet`) và “Xem cách nấu”. Món đủ nguyên liệu chỉ hiện thao tác lịch/hướng dẫn. Job mở từ hộp thư cũng hiện ngân sách đã lưu.
- `SuggestionCard` hiện chi phí tham khảo mỗi phần cho cả danh sách gợi ý thường, không chỉ thẻ AI.
- `recipe-suggestions.tsx` và `ai-recommendation.tsx` truyền handler dùng chung; deep link từ hộp thư cũng thêm được phần thiếu/lịch. `recipe-detail.tsx` hiện chi phí gần dòng mô tả, kèm ghi chú tham khảo và số nguyên liệu đã tính giá.
- Thêm test: ngân sách + thẻ AI + hai thao tác, deep link AI, chi phí trong chi tiết công thức, helper ngân sách.

### Kiểm chứng

- Backend: `gofmt -l` sạch, `go vet ./...` sạch, `go test ./... -count=1` đạt; `go test -tags integration ./internal/modules/mealai ./internal/app ./internal/apicontract -count=1 -timeout 8m` đạt. Test mới/bổ sung: `planning/cost_test.go`, `planning/cost_integration_test.go`, `mealai/ai_enrichment_integration_test.go` (gồm job cũ được bổ sung dữ kiện và ngân sách được lưu/gửi provider), `mealai/service_integration_test.go` (biên ngân sách, JSON input/output).
- Frontend: `npx tsc --noEmit` sạch; `npx jest --runInBand --forceExit` đạt 89 suites / 749 tests. Dùng `--forceExit` vì Jest còn cảnh báo open handle sẵn có; chạy riêng các tệp mới cũng đạt.
- Staging: đồng bộ source vào `~/dicho-stage/backend` (giữ `.env`, `.local`, `compose.override.yaml`), build `dicho-backend:local` bằng rootless Docker, chạy `backend/deploy/staging/deploy.sh --no-trust-simulators`; migration v1, API/worker/Traefik v1 running, `/readyz` 200. Kiểm HTTPS (không in token): gợi ý `servings=3` trả “Thịt kho trứng” với `estimatedCost.total=93300`, `perServing=31100`, 3/3 dòng có giá; chi tiết công thức cùng chi phí; tạo job AI với `budgetPerServing=50000` → pending trả đúng ngân sách, `ready` với `servings=3`, 3 món có `missing`/`expiringUsed`/chi phí (“Trứng xào cà chua” 6.000 ₫/phần, “Đậu Hà Lan xào thịt” 24.000 ₫/phần, “Bắp cải xào thịt” 16.000 ₫/phần).
- **Chưa kiểm**: giao diện ngân sách/thẻ AI/chi phí trên simulator hoặc thiết bị thật; bảng giá mới chỉ là tham khảo, chưa đối chiếu giá thị trường từng vùng; chưa có nguồn giá live.
## 20/12/2026 · Hợp nhất cuối, kiểm thử lại và tạo DOCX gốc Word

### Hợp nhất nhánh

- Merge `origin/release/app-store-readiness` vào `feat/ai-pantry-context-diversity` (`f9670de`), giải quyết xung đột ở API build, `mealai/provider.go`, `service.go`, `worker.go`, `planning/suggestions.go`, `AIRecommendations.tsx`, `recipe-suggestions.tsx` và test. Sau merge, ba commit tiếp theo trên nhánh: `30ed6e1` bỏ giới hạn 10 yêu cầu AI/ngày, `3bda80e` làm mới biểu tượng ứng dụng, `5af58f0` cấu hình SMTP staging qua Consul.
- Sửa fallback khẩu phần của thẻ AI (`job.servings ?? context?.servings ?? recipe.servings`) và phân biệt nhãn trợ năng “Thêm món AI …” / “Thêm phần thiếu của món AI …”.
- Backend giữ đủ hai nhánh tính năng: `CostEstimate`/`budgetPerServing` (chi phí tham khảo, hiển thị không bắt buộc) và prompt tồn kho + bản nháp công thức (`draft`, `context`). OpenAPI tái sinh: 79 paths, 107 operations, 223 schemas.

### Kiểm chứng

- Frontend: `npx tsc --noEmit` sạch; `npx jest --runInBand --forceExit` đạt 89 suites / 753 tests (chạy sau các commit cuối).
- Backend: `gofmt -l .` sạch; `go test ./... -count=1` đạt toàn bộ các gói.
- Staging: Nomad `dicho-api`/`dicho-worker` version 2 running, deployment `successful`; `GET https://api.dicho.localhost/readyz` trả 200; OpenAPI staging có `CostEstimate`, `budgetPerServing`, `draft`, `context` và các schema AI; PostgreSQL/Redis/SeaweedFS/Mailpit healthy. Cấu hình SMTP staging đọc từ Consul (`dicho/runtime/smtp_*`).

### DOCX báo cáo

- Viết bộ chuyển LaTeX → Word bằng `python-docx` (dựng trực tiếp từ cây `main.tex`, dùng `build/main.aux` cho số tham chiếu): bìa, header/footer, heading nhiều cấp, bảng native (header lặp, không tách dòng, bảng ngắn giữ trọn trang), hình đơn/đôi, code block tự co cỡ chữ, công thức dạng bảng không viền, danh mục tham khảo và mục lục field.
- Mở và lưu lại bằng Microsoft Word để cập nhật field TOC/LOF/LOT; kết quả `docs/report/bao-cao.docx` (9,3 MB, 216 trang khi xuất PDF kiểm tra), không còn placeholder “Đang cập nhật mục lục”. Đã kiểm trực quan các trang bìa, mục lục, danh mục, chương, bảng dài, code block, công thức, tài liệu tham khảo và phụ lục.
- Hợp nhất `origin/docs/report-250-pages` (bản báo cáo rút gọn, `e435bbf`) vào nhánh tính năng (`02bdc58`), dựng lại PDF báo cáo (`./run.sh --tectonic`, 250 trang), DOCX (216 trang) và giữ slide 24 trang.

### Chưa kiểm

- Giao diện ngân sách/thẻ AI và luồng “Bắt đầu nấu” mới trên simulator/thiết bị thật.
- Mở lại kết quả AI từ Hộp thư sau khi công việc nền hoàn tất; gợi ý AI trên thiết bị thật.

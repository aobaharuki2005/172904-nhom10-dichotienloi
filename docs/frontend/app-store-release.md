# Chuẩn bị nộp Đi chợ tiện lợi lên App Store

## Thứ tự thực hiện

| Ưu tiên | Hạng mục | Điều kiện hoàn tất |
|---|---|---|
| P0 | Chọn chủ tài khoản, Team ID, bundle ID và khu vực phát hành | Apple Developer Program còn hiệu lực. App Store Connect có bản ghi app. Xác nhận quyền dùng `com.nhom7.dichothongminh` hoặc đổi trước khi tạo bản ghi. |
| P0 | Deploy backend production | API và kho ảnh công khai qua HTTPS, PostgreSQL/Redis riêng, email OTP và reset tới được hộp thư, worker xử lý job. Có tài khoản demo với dữ liệu mẫu và đăng nhập được từ bên ngoài mạng nội bộ. |
| P0 | Hoàn thiện quyền riêng tư | URL chính sách, điều khoản và hỗ trợ do người phát hành cung cấp. Đối chiếu Apple Privacy Labels với manifest trong IPA và mọi SDK. Kiểm kịch bản xóa tài khoản ở Hồ sơ bằng tài khoản dùng một lần, gồm đăng nhập lại và quy trình ẩn danh sau 30 ngày. |
| P0 | Chốt Gemini | Xác nhận nhà cung cấp, điều khoản xử lý dữ liệu, danh mục dữ liệu gửi, thời gian lưu và quyền sử dụng theo gói API. Khi bật, test đồng ý, hủy, kết quả và mở lại từ Hộp thư. Có thể để AI chưa bật ở bản đầu và giữ gợi ý theo tồn kho. |
| P0 | Test bản store trên iPhone và iPad | TestFlight chạy qua HTTPS production. Kiểm đăng nhập, OTP, xóa tài khoản, camera QR, ảnh đại diện, nhóm, mua sắm, chia sẻ báo cáo, bàn phím, xoay và đa nhiệm. Chụp ảnh App Store từ đúng build. |
| P1 | Liên kết mời qua HTTPS | Xác nhận domain mời, cấu hình AASA ở `/.well-known/apple-app-site-association`, Associated Domains trong app và ánh xạ `/join/<mã>` đến màn tham gia. Test trên TestFlight với app đã và chưa cài. |
| P1 | Hoàn thành hồ sơ App Store Connect | Mô tả, icon, screenshots iPhone và iPad theo bộ kích thước Apple yêu cầu, Support URL, Privacy Policy URL, age rating, export compliance, review notes và thông tin liên hệ. |

Quét bằng App Store Compliance commit `ad37ccf`, rule pack 2.5.7. Bản đầu báo thiếu privacy manifest ứng dụng. Mã nguồn hiện khai báo manifest qua Expo, kèm liên kết chính sách và điều khoản trong Đăng ký và Hồ sơ. Hai lý do truy cập API dùng mã khai báo sẵn của React Native cho file trong vùng ứng dụng và UserDefaults. Đối chiếu các reason của Expo và SDK khác trong IPA tạo từ EAS. Kiểm kê Name, Email Address, User ID, Device ID, Photos or Videos và Other User Content là điểm bắt đầu cho App Privacy. Xác nhận thêm hoạt động người dùng, diagnostics, push, email, lưu trữ, Gemini và mọi SDK thực sự đóng gói. [Expo privacy manifests](https://docs.expo.dev/guides/apple-privacy/) · [Apple App Privacy Details](https://developer.apple.com/app-store/app-privacy-details/)

Cảnh báo placeholder trỏ vào ví dụ trong schema API sinh tự động. Cảnh báo OTA cần đối chiếu dependency chuyển tiếp của dev client với IPA release và cấu hình update thực tế. Cảnh báo export encryption cần hoàn thành bằng kiểm kê mã hóa trong bản release và câu trả lời App Store Connect. Cảnh báo liên kết mời vẫn mở cho tới khi kiểm chứng domain và thiết bị. [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) · [Encryption export regulations](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations)

## Deploy backend

1. Chuẩn bị domain HTTPS cho API, kho file và web chính sách/hỗ trợ. Deploy từ commit đã review bằng image `backend/Dockerfile`. `backend/compose.yaml` cung cấp môi trường dev trên loopback. Production dùng PostgreSQL và Redis riêng, HTTPS S3, SMTP giao dịch, FCM project theo yêu cầu cấu hình backend, signing key và queue key lưu trong secret store.
2. Cài biến theo `backend/.env.example`. Dùng `APP_ENV=production` theo cấu hình runtime, `AUTO_MIGRATE=false`, và chạy binary `dicho-migrate` với quyền migration trước khi khởi động API/worker. Giới hạn Postgres, Redis và cổng ops trong mạng nội bộ. Cấu hình `S3_PUBLIC_ENDPOINT` để thiết bị ngoài LAN tải được ảnh và báo cáo qua URL ký. Cấu hình SMTP và thử OTP, reset mật khẩu. Xem [tích hợp mail, AI và push](../backend/runbooks/integrations.md) · [quyền database](../backend/runbooks/database-roles.md).
3. Kiểm tra readiness từ mạng ngoài, đăng nhập với tài khoản demo và xác nhận worker hoàn tất một lượt xuất báo cáo. Giữ môi trường và tài khoản demo hoạt động trong suốt App Review. Cấp thông tin đăng nhập demo trong mục App Review Information, dùng bộ dữ liệu giả.

## Build, TestFlight và gửi review

1. Trong `frontend/`, đăng nhập Expo bằng `npx eas-cli login` và liên kết project bằng `npx eas-cli init`. Tạo các biến public trên environment `production` của EAS. `EXPO_PUBLIC_API_URL` là origin HTTPS của API, `EXPO_PUBLIC_PRIVACY_POLICY_URL` là URL chính sách và `EXPO_PUBLIC_TERMS_URL` là URL điều khoản. Mỗi biến được nhúng vào build. API key Gemini, SMTP và FCM chỉ ở backend.
2. Chọn EAS image đang có SDK được Apple chấp nhận, rồi chạy `npx eas-cli build --platform ios --profile production`. Chọn đúng Apple Team, signing credentials và bundle ID. Xác nhận SDK với Apple và xem manifest cùng provisioning entitlements trong IPA. [Apple upcoming requirements](https://developer.apple.com/support/upcoming-requirements/) · [Expo EAS iOS submit](https://docs.expo.dev/submit/ios/).
3. Upload đúng build qua `npx eas-cli submit --platform ios --profile production --id <EAS_BUILD_ID>`. Đợi xử lý trong App Store Connect và kiểm trên TestFlight iPhone/iPad. Lấy screenshots từ bản đó. [Quy cách screenshots](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).
4. Trong App Store Connect, chọn build đã kiểm, điền thông tin quyền riêng tư, export compliance, age rating và ghi chú cho reviewer. Nêu đường dẫn **Tài khoản → Hồ sơ cá nhân → Xóa tài khoản**, cách thử bằng tài khoản dùng một lần và tính năng AI thực tế của build. Chọn phát hành thủ công nếu cần xem trước trạng thái duyệt. Bấm **Add for Review** rồi **Submit for Review**. [Hướng dẫn App Review](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-app).

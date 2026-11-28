# Bàn giao API cho frontend — Đi Chợ Thông Minh

## Lấy Swagger và chạy local

- [Tải Swagger/OpenAPI 3.1 mới nhất trên `baocao-phucnn`](https://gitlab.nqtuan0192.me/baotg235019/172915-nhom7-dichothongminh/-/raw/baocao-phucnn/backend/api/openapi.json). Import file JSON vào Postman hoặc Swagger Editor. Khi tích hợp, chạy backend và lấy Swagger từ cùng một commit. Backend đang chạy cũng phục vụ file tại `http://127.0.0.1:58080/openapi.json`.
- [Taskflow K1–K7 và ghi chú prototype hi-fi](https://gitlab.nqtuan0192.me/baotg235019/172915-nhom7-dichothongminh/-/blob/baocao/AGENTS.md).

Cần Go 1.26.11 trở lên, Python 3 và Docker Compose. Chạy từ root repo đã checkout `baocao-phucnn`.

```sh
cd backend
make init
make deps
make run
```

Kiểm tra `GET /readyz`. API nghiệp vụ có tiền tố `/it4788/v1`. Đăng ký tài khoản test bằng A01 với `acceptTerms: true`, lấy OTP từ Mailpit tại `http://127.0.0.1:58025`, rồi gọi A02 với `purpose: "register"`. Có thể tạo người dùng thứ hai để test mời nhóm và phân công. [Hướng dẫn backend](https://gitlab.nqtuan0192.me/baotg235019/172915-nhom7-dichothongminh/-/blob/baocao-phucnn/backend/README.md)

Nếu chạy FE web, dùng proxy dev cùng origin để gọi API. Nếu test app trên máy khác, `127.0.0.1` sẽ trỏ về chính máy đang chạy app. Khi đưa backend lên host test, cấu hình cả địa chỉ API và `S3_PUBLIC_ENDPOINT` mà thiết bị có thể truy cập. Giữ nguyên URL đã ký khi upload ảnh hoặc tải báo cáo.

## Dùng một HTTP client chung

- Gửi `X-App-Version: 1.0.0` cho API nghiệp vụ, `Content-Type: application/json` nếu có JSON body, và `Authorization: Bearer <accessToken>` cho đường dẫn cần đăng nhập. Sau A04/A05, cập nhật cả access token và refresh token. Gọi A05 với `refreshToken` và `deviceId`, tránh nhiều request refresh song song.
- Mỗi thao tác ghi cần `Idempotency-Key` theo Swagger dùng một UUID mới. Khi retry đúng thao tác với cùng nội dung, gửi lại UUID cũ. Với route yêu cầu `If-Match`, gửi `version` đã đọc. Khi gặp `409`, đọc lại dữ liệu trước khi người dùng xác nhận lần nữa. Các thao tác xem trước có `dryRun: true` theo Swagger.
- Đọc `data` của phản hồi thành công và `meta.nextCursor` khi có. Đưa `nextCursor` nguyên dạng vào request kế tiếp. Khi lỗi, dùng HTTP status cùng `code`, `message` và giữ `traceId` để tra log. Lượng nhập dùng chuỗi thập phân tối đa hai chữ số như `"0.50"`. Tiền VND dùng số nguyên. Ngày nghiệp vụ định dạng `YYYY-MM-DD` theo giờ Việt Nam.
- Lấy danh sách không gian bằng G01. Truyền `sid` của không gian đang chọn cho đường dẫn `/spaces/{sid}/…`, và tải lại dữ liệu khi người dùng đổi không gian.

## Thứ tự ráp luồng

| Luồng | API và cách tích hợp |
|---|---|
| K1 · Tài khoản và nhóm | A01–A06 cho OTP và phiên, G01–G04 cho không gian, G05–G07 cho mã mời. G07 gọi `dryRun: true` để hiển thị tên nhóm và số thành viên, rồi xác nhận bằng request ghi riêng. A09–A13 cho hồ sơ và nhắc nhở. |
| K2 · Mua sắm và tủ lạnh | S01–S13 cho danh sách, phân công, đánh dấu và hoàn tác đã mua. S14 cho cất hàng đã mua, đọc `results[].outcome` để phân biệt `stocked` và `already_stocked`. P02 cho nhập tay, Q02/Q03 cho tên gợi ý, hạn theo vị trí, danh mục và đơn vị. P01 dùng `/lots/summary` cho danh sách theo thực phẩm. P01/P03/P07 cho các lô và chi tiết. |
| K3 · Lịch bữa ăn, công thức và bù thiếu | R01–R07/R09 cho công thức và yêu thích, M01–M04 cho lịch. S15 xem trước và tạo danh sách theo lịch, R08 xem trước và thêm phần thiếu từ công thức. Khi xác nhận, gửi dòng đã chọn và `targetListId` hoặc `plannedDate` theo Swagger. |
| K4 · Gợi ý món và xác nhận nấu | M05 cho gợi ý, R03 cho đối chiếu nguyên liệu, M06 `GET …/cook-preview` rồi `POST …/cook`. Dùng `deductions` từ POST để hiển thị lượng đã trừ sau khi lưu. Nếu `alreadyCooked: true`, hiển thị dữ liệu lần xác nhận đã lưu. |
| K5 · Thông báo, lãng phí và xuất báo cáo | A17/A18 cho hộp thư và đánh dấu đã đọc. P05/P06 cho dùng hoặc loại bỏ lô. B01–B03 cho thống kê. B04 trả `202` và `exportId`. Gọi B05 đến khi `ready` hoặc `failed`. Khi `ready`, tải `downloadUrl` rồi mở bảng chia sẻ của thiết bị. |
| K6–K7 · Tiện ích và quản trị | A07/A02/A08 cho đặt lại mật khẩu, A11 cho đổi mật khẩu, Q01 cho tìm kiếm và bộ lọc. Tài khoản quản trị dùng D01–D11. |

## Ráp các màn tủ lạnh, xác nhận nấu và thống kê

- **UC19**. Gọi `GET …/meals/{mealId}/cook-preview` với `servings` tùy chọn. Mỗi dòng có `name`, `requiredQuantity`, `shortQuantity`, `deductions` và `expiredLots` theo đơn vị cơ sở. Khi xác nhận, gửi `If-Match` từ `meal.version`. Dùng `lotIds` nếu người dùng chủ động chọn lô. Khi backend trả `409`, gọi lại preview và để người dùng kiểm tra lượng mới.
- **UC12–13**. Gọi `GET …/lots/summary?location=chill&sort=expiry` cho danh sách gộp. Các tab khác đổi `location`; tab Tất cả bỏ tham số. Khi mở chi tiết, gọi `GET …/lots?foodId=<id>&dimension=<dimension>&sort=expiry` cùng bộ lọc vị trí nếu cần. Với P06, hiển thị `estimatedWasteCost` theo VND khi có số, kể cả `0`. Giá trị `null` hoặc vắng mặt trong phản hồi phát lại cũ có thể hiện “Chưa đủ thông tin giá”.
- **UC21**. Gửi `categoryId=<uuid>` cho B02 khi người dùng chọn loại thực phẩm. Bỏ tham số để xem toàn bộ. Tổng tiêu thụ và kỳ trước theo bộ lọc, còn số bữa đã nấu tính theo toàn kỳ. Dùng `empty` để hiện màn không có dữ liệu.
- **UC06 và UC14**. Nhập mã mời và hộp thư có thể test ngay. Chia sẻ URL G05 trả về. Mở app từ URL cần `INVITE_BASE_URL` trỏ tới tên miền đã cấu hình App Links hoặc Universal Links. Push thật cần cấu hình FCM và thiết bị test.

Khi bàn giao một luồng, kèm mã UC/API, SHA backend đã dùng và tình huống đã kiểm tra. Với lỗi API, gửi method, đường dẫn, HTTP status, `code` và `traceId` để đối chiếu log.

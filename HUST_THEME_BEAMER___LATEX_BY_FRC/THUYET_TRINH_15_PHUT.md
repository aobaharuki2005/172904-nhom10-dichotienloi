# Thuyết trình 15 phút (không demo)

24 trang, đánh số ở góc dưới bên phải mỗi slide. Tổng thời lượng nói dự kiến **14 phút 20 giây**, dự phòng **40 giây** cho chuyển người và chuyển slide, vừa đủ 15 phút (không tính hỏi đáp). Bài trình bày không có phần demo trực tiếp; toàn bộ nội dung đi từ thiết kế backend, ứng dụng, kiểm thử đến kết luận. Chương 1--2 vẫn ẩn trong bộ slide.

Số liệu và phạm vi được đồng bộ với báo cáo ngày 20/12/2026: 25 use case, 23 quy tắc nghiệp vụ, 23 yêu cầu phi chức năng; backend 889 ca kiểm thử, bao phủ 85,11%; ứng dụng 88 bộ Jest / 743 ca đạt, 28\,349 dòng mã ứng dụng và 9\,933 dòng kiểm thử.

Gợi ý chia bốn người: trang 1--7 (3:45, kiến trúc backend), trang 8--12 (3:20, xử lý và vận hành backend), trang 13--17 (3:05, triển khai và ứng dụng), trang 18--24 (4:10, kiểm thử và kết luận). Nhóm tự phân công.

| Trang | Nội dung | Thời lượng | Mốc kết thúc |
|---|---|---:|---:|
| 1 | Đề tài và thành viên | 15 giây | 00:15 |
| 2 | Bài toán, phạm vi và điểm nhấn | 40 giây | 00:55 |
| 3 | Yêu cầu kiến trúc và nguyên tắc | 35 giây | 01:30 |
| 4 | Chọn kiến trúc: nguyên khối chia module | 30 giây | 02:00 |
| 5 | Nền tảng công nghệ: thiết kế đích và hiện thực | 40 giây | 02:40 |
| 6 | Kiến trúc tổng thể C4 | 30 giây | 03:10 |
| 7 | 13 module và quy tắc phụ thuộc | 35 giây | 03:45 |
| 8 | Chuỗi xử lý một yêu cầu | 30 giây | 04:15 |
| 9 | Trừ kho FEFO nguyên tử (UC19) | 40 giây | 04:55 |
| 10 | Hộp thư đi, nhắc hạn, định hướng realtime/offline | 50 giây | 05:45 |
| 11 | Thiết kế cơ sở dữ liệu | 35 giây | 06:20 |
| 12 | API và bảo mật | 45 giây | 07:05 |
| 13 | Triển khai, sẵn sàng và lộ trình | 35 giây | 07:40 |
| 14 | Kiến trúc ứng dụng năm tầng | 35 giây | 08:15 |
| 15 | Tổ chức gói và quy mô mã nguồn | 35 giây | 08:50 |
| 16 | Tầng truy cập máy chủ, làm mới token, xác nhận nấu | 45 giây | 09:35 |
| 17 | Điểm khác giữa thiết kế và hiện thực | 35 giây | 10:10 |
| 18 | Chiến lược và số liệu kiểm thử | 45 giây | 10:55 |
| 19 | Kết quả theo 25 use case | 40 giây | 11:35 |
| 20 | UC11 và UC19 | 50 giây | 12:25 |
| 21 | 23 yêu cầu phi chức năng | 30 giây | 12:55 |
| 22 | Kết quả đạt được | 30 giây | 13:25 |
| 23 | Hạn chế và hướng phát triển | 45 giây | 14:10 |
| 24 | Cảm ơn | 10 giây | 14:20 |

## Lời dẫn và điểm nhấn

**Trang 1. Đề tài và thành viên.** Giới thiệu nhóm 7, đề tài “Đi chợ tiện lợi” và bốn thành viên. Nêu phạm vi trình bày: thiết kế backend (Chương 3), xây dựng ứng dụng (Chương 5), kiểm thử (Chương 6) và kết luận; bài trình bày không có demo trực tiếp.

**Trang 2. Bài toán, phạm vi và điểm nhấn.** Nêu bài toán: dữ liệu mua sắm, tồn kho và bữa ăn nằm rải rác, cần quản lý tập trung từ lập danh sách, đi chợ, nhập tủ đến lên lịch và nấu. Phạm vi gồm 25 use case, 23 quy tắc nghiệp vụ và 23 yêu cầu phi chức năng, chia bốn nhóm. Nhấn bốn điểm: một mã nguồn React Native cho Android/iOS; backend Go nguyên khối chia module với PostgreSQL là nguồn sự thật; tồn kho theo lô với FEFO, khóa lạc quan và mã lũy đẳng; gợi ý món theo tồn kho, có nhánh AI tùy chọn và hướng dẫn nấu bằng hoạt cảnh pixel. Nói rõ AI và hướng dẫn nấu là phần mở rộng ngoài 25 use case.

**Trang 3. Yêu cầu kiến trúc và nguyên tắc.** Từ 23 NFR, nhóm rút ra 10 kịch bản chất lượng; ba kịch bản quyết định kiến trúc là thời gian thực (3 giây), ngoại tuyến (gửi lặp áp dụng đúng một lần) và toàn vẹn kho (không lô âm, không trừ trùng). Nguyên tắc: PostgreSQL là nguồn sự thật duy nhất, máy chủ quyết định quyền, mọi thao tác ghi đều lũy đẳng. Bảng bên phải là giả định định cỡ, không phải số đo: 5.000 tài khoản dẫn đến đỉnh 5 yêu cầu/giây, nhân hệ số an toàn 10 thành 50 yêu cầu/giây. Nhắc quy ước chương 3: phần chưa hiện thực được đánh dấu “mục tiêu”.

**Trang 4. Chọn kiến trúc: nguyên khối chia module.** So bốn phương án phân tầng, nguyên khối chia module, microservice và BaaS. Nhóm chọn nguyên khối chia module vì UC11 và UC19 cần một giao dịch ACID cục bộ, quy mô bốn người không cần microservice, còn BaaS khó thể hiện FEFO và đồng bộ xung đột theo từng trường. Cái giá là cả khối nhân bản cùng nhau; giảm bằng kiểm tra phụ thuộc, tách worker riêng và truyền tác dụng phụ bằng sự kiện miền.

**Trang 5. Nền tảng công nghệ: thiết kế đích và hiện thực.** Đọc bảng theo hai cột: cột giữa là thiết kế đích của chương 3, cột phải là cái đã làm. Ứng dụng dùng Expo (React Native) thay vì Flutter và chưa có SQLite; backend Go 1.26 với `net/http`, pgx và SQL viết tay; PostgreSQL có runner di trú riêng, 36 bảng; River chỉ có một queue `default`; Redis chỉ dùng giới hạn tần suất; tìm kiếm không dấu bằng PostgreSQL (`unaccent`, `strpos`) thay cho Elasticsearch; ảnh ở SeaweedFS thay cho MinIO; staging dùng Traefik, chưa có Caddy hay Grafana. Thông báo đẩy mã đã viết nhưng chưa bật; gợi ý AI tùy chọn dùng Gemini hoặc OpenAI.

**Trang 6. Kiến trúc tổng thể C4.** Nói rõ hình là thiết kế đích (Flutter, SQLite, Caddy, MinIO, Elasticsearch, WebSocket); hiện thực: Expo gọi API qua HTTPS, ảnh ở SeaweedFS, chưa có Elasticsearch, WebSocket, SQLite. Phần vẫn đúng: hai bản API không giữ phiên, worker lấy việc từ bảng River trong PostgreSQL nên độ trễ FCM, SMTP không cộng vào phản hồi API; chỉ PostgreSQL là nguồn sự thật.

**Trang 7. 13 module và quy tắc phụ thuộc.** Mỗi module là một ngữ cảnh giới hạn, có schema riêng và chỉ công bố gói `api`. Phụ thuộc luôn hướng xuống, thông tin đi ngược lên bằng sự kiện miền. Ranh giới được cưỡng chế ở ba lớp: ngôn ngữ Go, luật depguard trong CI (mục tiêu, chưa cấu hình) và quyền truy vấn schema. Hiện thực gom thành 7 gói trong `internal/modules`; ứng viên tách dịch vụ đầu tiên là `notification`.

**Trang 8. Chuỗi xử lý một yêu cầu.** Kiểm tra rẻ trước, đắt sau: mã yêu cầu, giới hạn thân 1 MB, phiên bản ứng dụng, xác thực, giới hạn tần suất, phân quyền rồi mới mở giao dịch. Trong module là kiến trúc lục giác với các tầng `api`, `domain`, `app`, `adapter`. Khóa lũy đẳng được chèn ở đầu giao dịch nên lỗi thì rollback cả khóa. Lỗi miền ánh xạ thành mã HTTP tại một nơi, ví dụ 409/4002 xung đột phiên bản.

**Trang 9. Kỹ thuật trọng tâm: trừ kho FEFO (UC19).** Vấn đề: hai người cùng đọc 0,5 kg rồi cùng trừ 0,4 kg thì mất một lần cập nhật. Giải pháp: một giao dịch READ COMMITTED, khóa dòng bằng `SELECT ... FOR UPDATE`, lô sắp theo hạn dùng (FEFO) và nguyên liệu sắp theo `food_id` để tránh bế tắc; `mealplan` điều phối, `pantry` sở hữu tồn kho qua cổng `StockConsumer`. Gửi lại không trừ lần hai. Chi tiết hay: dùng ngày nghiệp vụ theo giờ Việt Nam, vì `current_date` chạy UTC sẽ coi lô hết hạn hôm qua là còn hạn trong khoảng 00:00--07:00.

**Trang 10. Hộp thư đi, nhắc hạn và định hướng realtime, offline.** Nói rõ phần đã làm và phần định hướng. Đã làm: hộp thư đi ghi tác vụ vào `river_job` cùng giao dịch nghiệp vụ, worker gửi sau nên không mất thông báo và không gửi sớm khi giao dịch bị hủy; bộ lập lịch chạy mỗi phút, nhắc hạn duy nhất theo người và ngày, tối đa một thông báo tổng hợp mỗi ngày, lỗi gửi thử lại 3 lần; phân công mua được gộp lùi 5 giây. Định hướng, chưa nghiệm thu: ngoại tuyến dùng SQLite và hàng đợi `pending_ops`, phát lại bằng API thường; thời gian thực dùng WebSocket báo có thay đổi để thiết bị gọi `GET /changes`, Redis Pub/Sub nối các bản API. Không tính hai phần định hướng vào kết quả đạt.

**Trang 11. Thiết kế cơ sở dữ liệu.** Đếm từ 25 tệp migration 001--053: 36 bảng trong 13 schema, mỗi module một schema; ERD trên slide là thiết kế đích. Điều kiện `space_id` trên mọi truy vấn vừa lọc dữ liệu vừa là ranh giới phân quyền. Khóa chính UUIDv7, khóa lạc quan bằng `version` và `If-Match`. Ràng buộc bằng chỉ mục duy nhất từng phần, ví dụ mỗi nhóm một trưởng nhóm. Cuối trang phân vai các kho: PostgreSQL là nguồn sự thật, Redis hiện chỉ giữ giới hạn tần suất, Elasticsearch là mục tiêu (hiện tìm bằng PostgreSQL), kho S3 lưu ảnh và tệp xuất.

**Trang 12. API và bảo mật.** 89 mã nghiệp vụ và AI (86 mã nghiệp vụ cộng AI01--AI03); OpenAPI 3.1 có 93 thao tác trên 79 đường dẫn, 10 nhóm, REST/JSON tại `/it4788/v1`; ứng dụng sinh kiểu TypeScript từ hợp đồng; bản ứng dụng quá cũ nhận HTTP 426; danh sách phân trang theo cursor, danh mục trả ETag/304. Gợi ý AI là tùy chọn của UC18: công việc bất đồng bộ, tối đa 10 lượt mỗi ngày, chỉ gửi tên món và nguyên liệu tối thiểu sau khi người dùng đồng ý. Xác thực: Argon2id, JWT EdDSA sống 30 phút, refresh token xoay vòng; dùng lại mã đã xoay thì thu hồi cả họ phiên (3008), có ân hạn 30 giây; sai mật khẩu 5 lần khóa 15 phút (423/3004). Phân quyền luôn do máy chủ kiểm tra.

**Trang 13. Triển khai, sẵn sàng và lộ trình mở rộng.** Hiện thực: có staging trên máy ảo Lima chạy Consul, Nomad và Traefik, TLS bằng CA nội bộ, bí mật ở Consul KV, di trú chạy bằng job riêng, API cập nhật có `auto_revert`; chưa có production. CI trên GitLab hiện có hai stage (kiểm tra, tích hợp); xây image, quét lỗ hổng, phát hành và phê duyệt production là kế hoạch. Thiết kế đích giai đoạn 1 là một VPS Docker Compose với hai bản API sau Caddy, đủ đỉnh 50 yêu cầu/giây, mục tiêu sẵn sàng 99% khung 06:00--23:00, RPO 5 phút, RTO 1 giờ (pgBackRest chưa cấu hình). Giai đoạn 2 khoảng 50.000 người dùng kích hoạt khi CPU vượt 70% kéo dài hoặc p95 gần 1 giây. Chuyển sang chương 5: backend đã chốt, giờ là phía ứng dụng.

**Trang 14. Kiến trúc ứng dụng năm tầng.** Ứng dụng viết bằng TypeScript trên React Native với Expo, một mã nguồn cho Android và iOS. Năm tầng, mỗi tầng gọi xuống tầng dưới: trình bày, tính năng, trạng thái, truy cập máy chủ, mô-đun nền tảng. TanStack Query giữ dữ liệu máy chủ, Zustand giữ vài trạng thái nhỏ. Kiểu TypeScript sinh từ `openapi.json` nên đổi hợp đồng thì trình biên dịch báo lỗi ngay. Dữ liệu chảy một chiều và thao tác ghi làm mất hiệu lực khóa truy vấn để các màn khác tải lại.

**Trang 15. Tổ chức gói và quy mô mã nguồn.** Đếm tĩnh ngày 20/12/2026: 28\,349 dòng mã ứng dụng và 9\,933 dòng kiểm thử; 56 tệp route, 28 thành phần dùng chung; bao phủ đủ 25 use case, kể cả trang Quản trị riêng không có thanh tab (BR23). Bảng gói có `features/cooking` (hướng dẫn nấu bằng hình pixel, chạy hoàn toàn trên máy, không gọi AI, ngoài 25 use case) và `features/food-icons` (thư viện 205 ảnh nguyên liệu pixel-art). Mã chia theo tính năng thay vì theo loại tệp. Nói thẳng hạn chế: `plan` và `recipes` phụ thuộc vòng nhau và chưa có ESLint để chặn.

**Trang 16. Tầng truy cập máy chủ, làm mới token và xác nhận nấu.** Chỉ có một `ApiClient`: tự gắn `Idempotency-Key` cho thao tác ghi, hỗ trợ `If-Match` và hết thời gian chờ sau 15 giây. Lỗi chuẩn hóa thành `ApiError` ba loại: http, network, timeout; mất mạng hiện MSG33, xung đột phiên bản hiện MSG35. Token nằm trong SecureStore; gặp 401 thì làm mới một lần và nhiều yêu cầu cùng lỗi chỉ gọi làm mới một lần (single-flight); dùng lại refresh token đã xoay thì thu hồi cả họ phiên. Với xác nhận đã nấu (UC19), mã lũy đẳng sinh một lần cho mỗi thao tác nên gửi lại sau mất mạng không trừ kho lần hai; sau khi nấu, ứng dụng làm mất hiệu lực 12 nhóm khóa truy vấn để tủ lạnh và thẻ sắp hết hạn đổi ngay.

**Trang 17. Điểm khác giữa thiết kế và hiện thực.** Đây là trang trung thực quan trọng. Ngoại tuyến và thời gian thực chưa làm: mất mạng thì hiện MSG33 và giữ dữ liệu để thử lại, dữ liệu làm mới khi mở màn, chọn tab hoặc về tiền cảnh. Thông báo đẩy đã viết mã nhưng chưa bật, tạm dùng hộp thư trong ứng dụng. Chỉ có tiếng Việt và giao diện sáng. Gợi ý AI là tùy chọn của UC18, có hộp thoại đồng ý gửi dữ liệu; đã kiểm với Gemini trên staging (2--4 khẩu phần), chưa kiểm trên thiết bị thật. Hướng dẫn nấu bằng hình là phần ngoài 25 use case, chạy trên máy. Báo cáo ghi thẳng các điểm này và không tính chúng vào kết quả đạt.

**Trang 18. Chiến lược và số liệu kiểm thử.** Ngày 20/12/2026: 743 ca Jest trong 88 bộ đều đạt; `tsc --noEmit` không báo lỗi; backend đạt 889 ca, không lỗi, không bỏ qua, bao phủ gộp 85,11% qua `make integration`. Đo tải 1.500 GET trong 30 giây, p95 4,3 / 12,2 / 35,6 / 7,6 ms (chỉ yêu cầu đọc, cục bộ). Phân biệt kết quả tự động, thiết bị Android thật và iPhone/iPad mô phỏng. Phương pháp hỏi--đáp hai tác nhân: điện thoại thao tác thật, “thiết bị B” là script gọi API để tạo xung đột và ngắt mạng thật.

**Trang 19. Kết quả theo 25 use case.** Backend đạt 25/25 với một test PostgreSQL thật cho mỗi use case. Trên Android thật có 22 đạt, 3 một phần: UC14 (thông báo đẩy chưa bật), UC18 (gợi ý AI nhánh thành công đã đạt trên iOS simulator với Gemini 3 khẩu phần và API staging 2--4 khẩu phần, chưa kiểm trên thiết bị thật), UC22 (lỗi xuất không tái hiện được). iOS thật chưa kiểm theo luồng: iPhone 11 mới dựng và mở được ứng dụng, một số luồng đã chạy trên simulator. Các mục thiếu dịch vụ ngoài (FCM, APNs, App Links, SPF/DKIM, backend production, nộp App Store) không được tính là đạt.

**Trang 20. UC11 và UC19.** Hai chức năng rủi ro cao nhất về dữ liệu. UC11: cất ba mặt hàng thành ba lô đúng vị trí và hạn gợi ý; hai thiết bị cùng cất một mặt hàng chỉ ra một lô; mất mạng rồi thử lại không tạo lô trùng. Kiểm thử tìm được lỗi thật (K2-26): backend báo 400 nhưng ứng dụng chỉ hiện banner chung, đã sửa để lỗi hiện đúng ô. UC19: trừ đúng FEFO theo hai lô cà chua; tồn kho đổi khi màn đang mở thì hiện “Dữ liệu đã thay đổi” và kho không bị trừ sai; đã nấu ở thiết bị khác thì không trừ lần hai. Ba cơ chế phối hợp: `If-Match`, `Idempotency-Key` và khóa dòng FEFO.

**Trang 21. Yêu cầu phi chức năng.** Trong 23 yêu cầu: 7 đạt, 9 một phần, 2 chưa đạt (chế độ tối và cỡ chữ, tiếng Anh), 2 chưa đo (số lần chạm, thời gian khởi động), 3 ngoài phạm vi (ngoại tuyến, thời gian thực). NFR19 (nền tảng) ở mức một phần: Android 8.1 đạt, iOS mới có simulator. Nguyên tắc của báo cáo: chỉ ghi đạt khi có kết quả kiểm thử đi kèm.

**Trang 22. Kết quả đạt được.** Tóm tắt năm kết quả: phân tích và đặc tả (25 use case, 23 quy tắc nghiệp vụ, 23 yêu cầu phi chức năng), backend (889 ca, bao phủ 85,11%), giao diện hi-fi (261 màn hình), ứng dụng (28\,349 dòng mã, 9\,933 dòng kiểm thử, 743 ca Jest đạt, kèm gợi ý AI tùy chọn và hướng dẫn nấu bằng hình) và kiểm thử trên Android thật cùng một số luồng iOS simulator.

**Trang 23. Hạn chế và hướng phát triển.** Hạn chế: iOS thật chưa kiểm theo luồng, chưa có production và chưa nộp App Store; thông báo đẩy và liên kết mời chưa bật; gợi ý AI đã kiểm với Gemini trên staging (2--4 khẩu phần; 3 khẩu phần qua iOS simulator), chưa kiểm trên thiết bị thật và chưa kiểm mở lại kết quả từ Hộp thư sau job nền; chưa có chế độ tối và tiếng Anh; còn nợ kỹ thuật (ESLint, phụ thuộc vòng). Hướng phát triển theo thứ tự ưu tiên: kiểm chứng trên iPhone và iPad thật; bật Firebase, APNs, App Links, SPF/DKIM và dựng production; ngoại tuyến và thời gian thực; quét mã vạch, nhận diện ảnh, đa ngôn ngữ, chế độ tối; ESLint và kiểm thử trên CI.

**Trang 24. Cảm ơn.** Cảm ơn thầy và các bạn, mời đặt câu hỏi.

## Câu hỏi có thể gặp

- **Vì sao chương 3 ghi Flutter mà ứng dụng dùng React Native?** Chương 3 là thiết kế ban đầu; khi hiện thực nhóm chọn Expo (React Native) với TypeScript, kiểu sinh trực tiếp từ OpenAPI. Điểm khác được ghi ở khối “Hiện trạng hiện thực” của chương 3 và ở chương 5, mục 5.5.
- **Vì sao slide ghi Elasticsearch, MinIO, Caddy mà mã không có?** Đó là thiết kế đích của chương 3. Hiện thực: tìm kiếm không dấu bằng PostgreSQL (`unaccent`, `strpos`), ảnh ở SeaweedFS, staging dùng Traefik. Báo cáo giữ thiết kế và ghi riêng phần hiện thực.
- **Vì sao không dùng microservice?** Quy mô bốn người và giao dịch UC11, UC19 cần ACID cục bộ; ranh giới được giữ bằng module, và notification là ứng viên tách đầu tiên.
- **FEFO là gì?** Ưu tiên trừ lô hết hạn sớm trong các lô hợp lệ.
- **Gửi lại yêu cầu có trừ kho hai lần không?** Không: `Idempotency-Key` được chèn đầu giao dịch, gửi lại trả kết quả cũ.
- **Ngoại tuyến và thời gian thực đã làm chưa?** Chưa; backend đã có cơ sở (mã lũy đẳng, `If-Match`, UUIDv7), ứng dụng cần thêm cơ sở dữ liệu cục bộ, hàng đợi lệnh và WebSocket.
- **Có kiểm thử trên iOS không?** Có trên iOS simulator (iPhone, iPad) qua staging HTTPS ngày 17--18/12; chưa kiểm theo luồng trên iPhone hay iPad thật, mới dựng và mở được trên iPhone 11.
- **Gợi ý AI gửi gì ra ngoài?** Chỉ ngày, bữa, khẩu phần và danh sách món ứng viên (tên công thức, độ đáp ứng, tên nguyên liệu thiếu hoặc sắp hết hạn); không gửi mã người dùng hay email; người dùng phải đồng ý trước; tối đa 10 lượt mỗi người mỗi ngày; AI chỉ xếp hạng trong số ứng viên, không đổi tồn kho hay lịch.
- **Gợi ý AI đã kiểm những khẩu phần nào?** Ba khẩu phần qua giao diện iOS simulator ngày 17/12/2026; hai và bốn khẩu phần qua API staging ngày 18/12/2026 sau bản sửa làm tròn lượng nguyên liệu; yêu cầu “Ưu tiên món rau có thể nấu trong 20 phút” với hai khẩu phần ngày 20/12/2026 trả ba món, công thức đầu có bốn bước. Chưa kiểm trên thiết bị thật và chưa kiểm mở lại kết quả từ Hộp thư sau job nền.
- **Hướng dẫn nấu bằng hình có dùng AI không?** Không: nhận dạng thao tác từ câu hướng dẫn và dựng hoạt cảnh pixel đều chạy trên máy; đây là chức năng ngoài 25 use case.
- **Số liệu kiểm thử được ghi nhận khi nào?** Backend và frontend được chạy lại ngày 20/12/2026 trên mã nguồn dùng cho báo cáo: Jest 88 bộ / 743 ca; backend 889 ca, bao phủ 85,11%.
- **Vì sao không demo trực tiếp?** Bài trình bày 15 phút tập trung vào thiết kế, hiện thực và kiểm chứng; ứng dụng đã được kiểm thử trên Android thật và iOS simulator, báo cáo có ảnh chụp bản dựng ở Chương 4.
- **Đo tải có đại diện cho thực tế không?** Không: chỉ yêu cầu đọc, chạy cục bộ, không có ghi, TLS hay mạng di động.

## Biên dịch và nguồn ảnh

Nội dung nằm trực tiếp trong `Slide_HUST.tex`, dùng theme và nền HUST gốc. Sơ đồ nhúng từ `figures/diagrams/*.png`; các sơ đồ chương 3 vẫn vẽ thiết kế đích và được ghi chú ngay trên slide. Chương 1 và 2 được ẩn bằng chú thích trong tệp; bỏ dấu `%` để hiện lại (cần chỉnh lại thời lượng).

```bash
bash build-slides.sh
```

PDF: `output/pdf/slide.pdf`. Cần Tectonic và Arial. Tệp trung gian trong `build/slides/`; PDF và tệp build không đưa vào Git. Sau lần cập nhật 20/12/2026, cần biên dịch lại và kiểm tra tràn chữ ở các trang có bảng dày (3, 5, 12, 15, 18).

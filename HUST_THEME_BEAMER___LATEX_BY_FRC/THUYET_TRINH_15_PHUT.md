# Thuyết trình chương 3, 5, 6 và kết luận trong 15 phút

25 trang (số trang ghi ở góc dưới bên phải mỗi slide). Nội dung nói dự kiến 14 phút 30 giây, dự phòng khoảng 30 giây cho chuyển người và chuyển slide. Không tính hỏi đáp. Chương 1 và 2 đang ẩn trong bộ slide, nên bài nói bắt đầu từ thiết kế backend. Bộ slide và kịch bản đã được cập nhật ngày 20/12/2026 cho khớp báo cáo sau khi đối chiếu với mã nguồn: các trang chương 3 nay tách rõ **thiết kế đích** và **hiện thực**.

Gợi ý chia bốn người: trang 1–7 (kiến trúc backend), 8–13 (kỹ thuật và vận hành backend), 14–18 (chương 5), 19–25 (chương 6 và kết luận). Nhóm tự phân công.

| Trang | Nội dung | Thời lượng | Mốc kết thúc |
|---|---|---:|---:|
| 1 | Đề tài và thành viên | 15 giây | 00:15 |
| 2 | Yêu cầu kiến trúc và quy mô | 35 giây | 00:50 |
| 3 | Nền tảng công nghệ: thiết kế đích và hiện thực | 35 giây | 01:25 |
| 4 | Chọn kiến trúc | 30 giây | 01:55 |
| 5 | Kiến trúc tổng thể C4 | 25 giây | 02:20 |
| 6 | 13 module và quy tắc phụ thuộc | 35 giây | 02:55 |
| 7 | Chuỗi xử lý một yêu cầu | 30 giây | 03:25 |
| 8 | Kỹ thuật 1: trừ kho FEFO (UC19) | 35 giây | 04:00 |
| 9 | Kỹ thuật 2, 3: ngoại tuyến, hộp thư đi | 40 giây | 04:40 |
| 10 | Kỹ thuật 4, 5: thời gian thực, nhắc hạn | 40 giây | 05:20 |
| 11 | Cơ sở dữ liệu | 40 giây | 06:00 |
| 12 | API và bảo mật | 35 giây | 06:35 |
| 13 | Triển khai và mở rộng | 40 giây | 07:15 |
| 14 | Kiến trúc ứng dụng (Chương 5) | 40 giây | 07:55 |
| 15 | Gói và quy mô mã nguồn | 35 giây | 08:30 |
| 16 | Thiết kế lớp: tầng truy cập máy chủ | 35 giây | 09:05 |
| 17 | Làm mới token và xác nhận nấu | 40 giây | 09:45 |
| 18 | Điểm khác giữa thiết kế và hiện thực | 35 giây | 10:20 |
| 19 | Chiến lược và số liệu kiểm thử | 35 giây | 10:55 |
| 20 | Kết quả theo 25 use case | 40 giây | 11:35 |
| 21 | UC11 và UC19 | 50 giây | 12:25 |
| 22 | 23 yêu cầu phi chức năng | 35 giây | 13:00 |
| 23 | Kết quả đạt được | 35 giây | 13:35 |
| 24 | Hạn chế và hướng phát triển | 45 giây | 14:20 |
| 25 | Cảm ơn | 10 giây | 14:30 |

## Lời dẫn và điểm nhấn

**Trang 1. Đề tài và thành viên.** Giới thiệu nhóm 7, đề tài “Đi chợ tiện lợi” và bốn thành viên. Nêu phạm vi phần trình bày: thiết kế backend (Chương 3), xây dựng ứng dụng (Chương 5), kiểm thử (Chương 6) và kết luận.

**Trang 2. Yêu cầu kiến trúc và quy mô.** Từ 23 yêu cầu phi chức năng, nhóm rút ra 10 kịch bản chất lượng; ba kịch bản quyết định kiến trúc là thời gian thực, ngoại tuyến và toàn vẹn kho. Nguyên tắc: PostgreSQL là nguồn sự thật duy nhất, máy chủ quyết định quyền, mọi thao tác ghi lũy đẳng. Bảng bên phải là giả định để định cỡ: 5.000 tài khoản dẫn đến đỉnh 5 yêu cầu/giây, nhân hệ số an toàn 10 thành 50 yêu cầu/giây. Nhấn mạnh đây là giả định thiết kế, không phải số đo. Nói luôn quy ước của chương 3: phần nào chưa hiện thực được đánh dấu “mục tiêu”, kèm khối “Hiện trạng hiện thực”.

**Trang 3. Nền tảng công nghệ: thiết kế đích và hiện thực.** Bảng có hai cột để so sánh. Cột giữa là thiết kế ở chương 3, cột phải là cái đã làm: ứng dụng dùng Expo (React Native) thay vì Flutter và chưa có SQLite; backend Go 1.26 với `net/http`, pgx và SQL viết tay; PostgreSQL với runner di trú riêng; River giữ một queue; Redis chỉ dùng giới hạn tần suất; tìm kiếm không dấu bằng PostgreSQL (`unaccent`, `strpos`) thay cho Elasticsearch; ảnh lưu SeaweedFS thay cho MinIO; staging dùng Traefik, chưa có Caddy hay Grafana. Cuối trang: thông báo đẩy mã đã viết nhưng chưa bật, và gợi ý AI là tùy chọn dùng Gemini hoặc OpenAI.

**Trang 4. Chọn kiến trúc.** So bốn phương án: phân tầng, nguyên khối chia module, microservice, BaaS. Nhóm chọn nguyên khối chia module vì nhập tủ và xác nhận nấu chỉ cần một giao dịch PostgreSQL, và quy mô bốn người không cần microservice. Cái giá là cả khối nhân bản cùng nhau; cách giảm là kiểm tra phụ thuộc, tách worker riêng và truyền tác dụng phụ bằng sự kiện miền.

**Trang 5. Kiến trúc tổng thể C4.** Nói rõ hình là thiết kế đích (Flutter, SQLite, Caddy, MinIO, Elasticsearch, WebSocket); hiện thực: Expo gọi API qua HTTPS, ảnh ở SeaweedFS, chưa có Elasticsearch, WebSocket, SQLite. Phần vẫn đúng: hai bản API không giữ phiên, worker lấy tác vụ từ bảng River trong PostgreSQL nên độ trễ FCM, SMTP không cộng vào phản hồi API, chỉ PostgreSQL là nguồn sự thật.

**Trang 6. 13 module và quy tắc phụ thuộc.** Mỗi module là một ngữ cảnh giới hạn, có schema riêng và chỉ công bố gói api. Phụ thuộc luôn hướng xuống, thông tin đi ngược lên bằng sự kiện miền. Ranh giới được cưỡng chế ở ba lớp: ngôn ngữ Go, luật depguard trong CI (mục tiêu, chưa cấu hình), và quyền truy vấn schema. Hiện thực gom thành 7 gói trong `internal/modules`; ứng viên tách dịch vụ đầu tiên là notification.

**Trang 7. Chuỗi xử lý một yêu cầu.** Kiểm tra rẻ trước, đắt sau: mã yêu cầu, giới hạn thân, phiên bản ứng dụng, xác thực, giới hạn tần suất, phân quyền rồi mới mở giao dịch. Khóa lũy đẳng được chèn ở đầu giao dịch nên lỗi thì rollback cả khóa. Lỗi miền ánh xạ thành mã HTTP tại một nơi, ví dụ 409/4002 xung đột phiên bản.

**Trang 8. Kỹ thuật 1: trừ kho FEFO (UC19).** Vấn đề: hai người cùng đọc 0,5 kg rồi cùng trừ 0,4 kg thì mất một lần cập nhật. Giải pháp: một giao dịch, khóa dòng bằng SELECT FOR UPDATE, lô sắp theo hạn dùng và nguyên liệu sắp theo food_id để tránh bế tắc. Gửi lại không trừ lần hai. Một chi tiết hay: dùng ngày nghiệp vụ theo giờ Việt Nam, vì current_date chạy UTC sẽ coi lô hết hạn hôm qua là còn hạn trong khoảng 00:00–07:00.

**Trang 9. Kỹ thuật 2, 3: ngoại tuyến và hộp thư đi.** Nói rõ ngay: ngoại tuyến là định hướng, không nghiệm thu. Thiết kế dùng SQLite và hàng đợi pending_ops, phát lại bằng API thường; bảng khóa lũy đẳng xử lý ba trường hợp (cùng băm đã xong thì phát lại phản hồi, khác băm thì từ chối 2002, lỗi thì rollback). Phần đã hiện thực là hộp thư đi: giao dịch nghiệp vụ chèn tác vụ vào river_job, worker gửi sau, nên không mất hay gửi sớm thông báo khi giao dịch bị hủy.

**Trang 10. Kỹ thuật 4, 5: thời gian thực và nhắc hạn.** Thời gian thực (WebSocket, FCM, Pub/Sub) cũng là định hướng; WebSocket chỉ gửi gợi ý để thiết bị gọi GET /changes. Phần đã làm: gộp thông báo phân công chạy lùi 5 giây nên nhiều phân công chỉ báo một lần; nhắc hạn là tác vụ định kỳ, duy nhất theo người và ngày, tối đa một thông báo tổng hợp mỗi người mỗi ngày, lỗi gửi thử lại ba lần.

**Trang 11. Thiết kế cơ sở dữ liệu.** Đếm từ migration 001–051: 33 bảng trong 12 schema, mỗi module một schema; ERD trên slide là thiết kế đích. Điều kiện space_id trên mọi truy vấn vừa lọc dữ liệu vừa là ranh giới phân quyền. Khóa chính UUIDv7, khóa lạc quan bằng version và If-Match. Ràng buộc bằng chỉ mục duy nhất từng phần, ví dụ mỗi nhóm một trưởng nhóm. Cuối trang phân vai các kho: PostgreSQL là nguồn sự thật, Redis tạm thời và hiện chỉ giữ giới hạn tần suất, Elasticsearch là mục tiêu (hiện tìm bằng PostgreSQL), kho S3 lưu ảnh và tệp xuất.

**Trang 12. API và bảo mật.** 88 mã API gồm 86 mã nghiệp vụ cộng AI01, AI02, 10 nhóm, REST/JSON, hợp đồng OpenAPI 3.1; ứng dụng sinh kiểu TypeScript từ hợp đồng; bản ứng dụng quá cũ nhận HTTP 426; danh sách phân trang theo cursor. Gợi ý AI là tùy chọn của UC18: công việc bất đồng bộ, tối đa 10 lượt mỗi ngày, chỉ gửi tên món và nguyên liệu tối thiểu, sau khi người dùng đồng ý. Xác thực: Argon2id, JWT EdDSA sống 30 phút, refresh token xoay vòng, dùng lại mã đã xoay thì thu hồi cả họ phiên, sai mật khẩu 5 lần khóa 15 phút. Phân quyền luôn do máy chủ kiểm tra; ẩn nút trên giao diện không thay thế điều đó.

**Trang 13. Triển khai và lộ trình mở rộng.** Hiện thực: có staging trên máy ảo Lima chạy Consul, Nomad và Traefik, TLS bằng CA nội bộ, API tự quay lui khi cập nhật lỗi; chưa có production. CI trên GitLab hiện chỉ có hai stage (kiểm tra, tích hợp); xây image, phát hành và phê duyệt production là kế hoạch. Thiết kế đích giai đoạn 1 là một VPS Docker Compose với hai bản API sau Caddy, đủ đỉnh 50 yêu cầu/giây, mục tiêu sẵn sàng 99% trong khung 06:00–23:00, RPO 5 phút, RTO 1 giờ (pgBackRest chưa cấu hình). Giai đoạn 2 khoảng 50.000 người dùng kích hoạt khi CPU vượt 70% kéo dài hoặc p95 gần 1 giây. Chuyển sang chương 5: backend đã chốt, giờ là phía ứng dụng.

**Trang 14. Kiến trúc ứng dụng (Chương 5).** Ứng dụng viết bằng TypeScript trên React Native với Expo, một mã nguồn cho Android và iOS. Năm tầng, mỗi tầng gọi xuống tầng dưới: trình bày, tính năng, trạng thái, truy cập máy chủ, mô-đun nền tảng. TanStack Query giữ dữ liệu máy chủ, Zustand giữ vài trạng thái nhỏ. Kiểu TypeScript sinh từ openapi.json nên đổi hợp đồng thì trình biên dịch báo lỗi ngay. Dữ liệu chảy một chiều và thao tác ghi làm mất hiệu lực khóa truy vấn để các màn khác tải lại.

**Trang 15. Gói và quy mô mã nguồn.** Khoảng 21.000 dòng mã và 9.300 dòng kiểm thử (đếm tĩnh ngày 20/12), 56 tệp route, 28 thành phần dùng chung, bao phủ đủ 25 use case, kể cả trang Quản trị riêng không có thanh tab (BR23). Bảng gói có thêm `features/cooking`: hướng dẫn nấu bằng hình pixel, chạy hoàn toàn trên máy, không gọi AI, nằm ngoài 25 use case. Mã chia theo tính năng thay vì theo loại tệp. Nói thẳng một hạn chế: plan và recipes phụ thuộc vòng nhau và chưa có ESLint để chặn.

**Trang 16. Thiết kế lớp: tầng truy cập máy chủ.** Chỉ có một ApiClient. Nó tự gắn Idempotency-Key cho thao tác ghi, hỗ trợ If-Match và hết thời gian chờ sau 15 giây. Lỗi được chuẩn hóa thành ApiError ba loại: http, network, timeout, từ đó giao diện hiện MSG33 khi mất mạng và MSG35 khi xung đột phiên bản. Token nằm trong SecureStore; gặp 401 thì làm mới một lần và nhiều yêu cầu cùng lỗi chỉ gọi làm mới một lần.

**Trang 17. Làm mới token và xác nhận nấu.** Hình trái: yêu cầu gặp 401, làm mới token rồi gửi lại. Hình phải: luồng xác nhận đã nấu từ màn hình đến backend. Mã lũy đẳng sinh một lần cho mỗi thao tác nên gửi lại sau mất mạng không trừ kho lần hai. Sau khi nấu, ứng dụng làm mất hiệu lực 12 nhóm khóa truy vấn để tủ lạnh và thẻ sắp hết hạn đổi ngay. Hình nhỏ, không đọc chi tiết; chỉ chỉ vào các mũi tên chính.

**Trang 18. Điểm khác giữa thiết kế và hiện thực.** Đây là trang trung thực quan trọng. Ngoại tuyến và thời gian thực chưa làm: mất mạng thì hiện MSG33 và giữ dữ liệu để thử lại, dữ liệu làm mới khi mở màn, chọn tab hoặc về tiền cảnh. Thông báo đẩy đã viết mã nhưng chưa bật, tạm dùng hộp thư trong ứng dụng. Chỉ có tiếng Việt và giao diện sáng. Gợi ý AI là tùy chọn của UC18, có hộp thoại đồng ý gửi dữ liệu; nhánh thành công đã kiểm với Gemini trên staging. Hướng dẫn nấu bằng hình là phần ngoài 25 use case, chạy trên máy. Báo cáo ghi thẳng các điểm này và không tính chúng vào kết quả đạt.

**Trang 19. Chiến lược và số liệu kiểm thử.** Jest ứng dụng 87 bộ, 718 ca đều đạt ngày 18/12/2026 theo nhật ký RESULT.md, chưa chạy lại ngày 20/12; tsc không lỗi ở lần kiểm 16/12. Backend 830 ca Go, bao phủ 86,40%, đo ngày 16/11 và lấy từ nhật ký tiến độ, chưa chạy lại. Đo tải 1.500 yêu cầu GET trong 30 giây, 0 lỗi, p95 từ 4 đến 36 ms, nhưng chỉ là yêu cầu đọc đo cục bộ. Trên Android thật (Android 8.1) các nhóm kịch bản K1–K7 và KH đã chạy với backend thật. Từ 17–18/12 có thêm iOS simulator (iPhone, iPad) và Pixel 7 emulator chạy qua staging HTTPS, lái bằng Maestro. Phương pháp hỏi–đáp hai tác nhân: điện thoại do người thực hiện thao tác, “thiết bị B” là script gọi API để tạo xung đột.

**Trang 20. Kết quả theo 25 use case.** Backend đạt 25/25 với một test PostgreSQL thật cho mỗi use case. Trên Android thật có 22 đạt, 3 một phần: UC14 (thông báo đẩy chưa bật), UC18 (gợi ý AI nhánh thành công đã đạt trên iOS simulator với Gemini nhưng chưa kiểm trên thiết bị thật), UC22 (lỗi xuất không tái hiện được). iOS thật chưa kiểm theo luồng: iPhone 11 mới dựng và mở được ứng dụng, một số luồng đã chạy trên simulator. Các mục thiếu dịch vụ ngoài (FCM, APNs, App Links, SPF/DKIM, backend production, nộp App Store) không được tính là đạt.

**Trang 21. UC11 và UC19.** Hai chức năng rủi ro cao nhất về dữ liệu. UC11: cất ba mặt hàng thành ba lô đúng vị trí và hạn gợi ý; hai thiết bị cùng cất một mặt hàng chỉ ra một lô; mất mạng rồi thử lại không tạo lô trùng. Kiểm thử tìm được lỗi thật (K2-26): backend báo 400 nhưng ứng dụng chỉ hiện banner chung, đã sửa để lỗi hiện đúng ô. UC19: trừ đúng FEFO theo hai lô cà chua; tồn kho đổi khi màn đang mở thì hiện “Dữ liệu đã thay đổi” và kho không bị trừ sai; đã nấu ở thiết bị khác thì không trừ lần hai. Ba cơ chế phối hợp: If-Match, Idempotency-Key và khóa dòng FEFO.

**Trang 22. Yêu cầu phi chức năng.** Trong 23 yêu cầu: 7 đạt, 9 một phần, 2 chưa đạt (chế độ tối và cỡ chữ, tiếng Anh), 2 chưa đo (số lần chạm, thời gian khởi động), 3 ngoài phạm vi (ngoại tuyến, thời gian thực). NFR19 (nền tảng) ở mức một phần: Android 8.1 đạt, iOS mới có simulator. Nguyên tắc của báo cáo: chỉ ghi đạt khi có kết quả kiểm thử đi kèm.

**Trang 23. Kết quả đạt được.** Tóm tắt năm kết quả: phân tích và đặc tả (25 use case, 23 quy tắc nghiệp vụ, 23 yêu cầu phi chức năng), backend (830 ca, bao phủ 86,40%), giao diện hi-fi (261 màn hình), ứng dụng (khoảng 21.000 dòng, 718 ca Jest đạt, kèm gợi ý AI tùy chọn và hướng dẫn nấu bằng hình) và kiểm thử trên Android thật cùng một số luồng iOS simulator.

**Trang 24. Hạn chế và hướng phát triển.** Hạn chế: iOS thật chưa kiểm theo luồng, chưa có production và chưa nộp App Store; thông báo đẩy và liên kết mời chưa bật; gợi ý AI mới kiểm với Gemini trên staging (3 khẩu phần), chưa trên thiết bị thật; chưa có chế độ tối và tiếng Anh; còn nợ kỹ thuật (ESLint, phụ thuộc vòng). Hướng phát triển theo thứ tự ưu tiên: kiểm chứng trên iPhone và iPad thật; bật Firebase, APNs, App Links, SPF/DKIM và dựng production; ngoại tuyến và thời gian thực; quét mã vạch, nhận diện ảnh, đa ngôn ngữ, chế độ tối; ESLint và kiểm thử trên CI.

**Trang 25. Cảm ơn.** Cảm ơn thầy và các bạn, mời đặt câu hỏi.

## Câu hỏi có thể gặp

- **Vì sao chương 3 ghi Flutter mà ứng dụng dùng React Native?** Chương 3 là thiết kế ban đầu; khi hiện thực nhóm chọn Expo (React Native) với TypeScript, kiểu sinh trực tiếp từ OpenAPI. Điểm khác được ghi ở khối “Hiện trạng hiện thực” của chương 3 và ở chương 5, mục 5.5.
- **Vì sao slide ghi Elasticsearch, MinIO, Caddy mà mã không có?** Đó là thiết kế đích của chương 3. Hiện thực: tìm kiếm không dấu bằng PostgreSQL (`unaccent`, `strpos`), ảnh ở SeaweedFS, staging dùng Traefik. Báo cáo giữ thiết kế và ghi riêng phần hiện thực.
- **Vì sao không dùng microservice?** Quy mô bốn người và giao dịch UC11, UC19 cần ACID cục bộ; ranh giới được giữ bằng module, và notification là ứng viên tách đầu tiên.
- **FEFO là gì?** Ưu tiên trừ lô hết hạn sớm trong các lô hợp lệ.
- **Gửi lại yêu cầu có trừ kho hai lần không?** Không: Idempotency-Key được chèn đầu giao dịch, gửi lại trả kết quả cũ.
- **Ngoại tuyến và thời gian thực đã làm chưa?** Chưa; backend đã có cơ sở (mã lũy đẳng, If-Match, UUIDv7), ứng dụng cần thêm cơ sở dữ liệu cục bộ, hàng đợi lệnh và WebSocket.
- **Có kiểm thử trên iOS không?** Có trên iOS simulator (iPhone, iPad) qua staging HTTPS ngày 17–18/12; chưa kiểm theo luồng trên iPhone hay iPad thật, mới dựng và mở được trên iPhone 11.
- **Gợi ý AI gửi gì ra ngoài?** Chỉ ngày, bữa, khẩu phần và danh sách món ứng viên (tên công thức, độ đáp ứng, tên nguyên liệu thiếu hoặc sắp hết hạn); không gửi mã người dùng hay email; người dùng phải đồng ý trước; tối đa 10 lượt mỗi người mỗi ngày; AI chỉ xếp hạng trong số ứng viên, không đổi tồn kho hay lịch.
- **Hướng dẫn nấu bằng hình có dùng AI không?** Không: nhận dạng thao tác từ câu hướng dẫn và dựng hoạt cảnh pixel đều chạy trên máy; đây là chức năng ngoài 25 use case.
- **Số liệu backend có chạy lại không?** Số 830 ca và 86,40% lấy từ nhật ký ngày 16/11/2026; Jest ứng dụng 87 bộ/718 ca lấy từ nhật ký ngày 18/12/2026, chưa chạy lại ngày 20/12.
- **Đo tải có đại diện cho thực tế không?** Không: chỉ yêu cầu đọc, chạy cục bộ, không có ghi, TLS hay mạng di động.

## Biên dịch và nguồn ảnh

Nội dung nằm trực tiếp trong `Slide_HUST.tex`, dùng theme và nền HUST gốc. Sơ đồ nhúng từ `figures/diagrams/*.png`; các sơ đồ chương 3 vẫn vẽ thiết kế đích và được ghi chú ngay trên slide. Chương 1 và 2 được ẩn bằng chú thích trong tệp; bỏ dấu `%` để hiện lại (cần chỉnh lại thời lượng).

```bash
bash build-slides.sh
```

PDF: `output/pdf/slide.pdf`. Cần Tectonic và Arial. Tệp trung gian trong `build/slides/`; PDF và tệp build không đưa vào Git. Slide chưa được biên dịch sau lần cập nhật 20/12/2026; cần xem lại tràn chữ ở các trang 3, 5, 6, 12, 13, 15, 18, 19.

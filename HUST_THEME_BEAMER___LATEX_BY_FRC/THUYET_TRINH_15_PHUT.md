# Thuyết trình chương 3, 5, 6 và kết luận trong 15 phút

28 trang (số trang ghi ở góc dưới bên phải mỗi slide). Nội dung nói dự kiến 14 phút 05 giây, dự phòng khoảng 55 giây cho chuyển người và chuyển slide. Không tính hỏi đáp. Chương 1 và 2 đang ẩn trong bộ slide, nên bài nói bắt đầu từ thiết kế backend.

Gợi ý chia bốn người: trang 1–13 (kiến trúc và kỹ thuật backend), 14–16 (kiến trúc ứng dụng, mẫu thiết kế, SOLID), 17–21 (Chương 5), 22–28 (Chương 6 và kết luận). Nhóm tự phân công.

| Trang | Nội dung | Thời lượng | Mốc kết thúc |
|---|---|---:|---:|
| 1 | Đề tài và thành viên | 15 giây | 00:15 |
| 2 | Yêu cầu kiến trúc và quy mô | 30 giây | 00:45 |
| 3 | Nền tảng công nghệ | 25 giây | 01:10 |
| 4 | Chọn kiến trúc | 25 giây | 01:35 |
| 5 | Kiến trúc tổng thể C4 | 25 giây | 02:00 |
| 6 | 13 module và quy tắc phụ thuộc | 30 giây | 02:30 |
| 7 | Chuỗi xử lý một yêu cầu | 30 giây | 03:00 |
| 8 | Kỹ thuật 1: trừ kho FEFO (UC19) | 30 giây | 03:30 |
| 9 | Kỹ thuật 2, 3: chống gửi trùng, gửi thông báo sau khi lưu | 30 giây | 04:00 |
| 10 | Kỹ thuật 4, 5: thời gian thực, nhắc hạn | 30 giây | 04:30 |
| 11 | Cơ sở dữ liệu | 30 giây | 05:00 |
| 12 | API và bảo mật | 30 giây | 05:30 |
| 13 | Triển khai và mở rộng | 30 giây | 06:00 |
| 14 | Kiến trúc ứng dụng (Chương 5) | 35 giây | 06:35 |
| 15 | Mẫu thiết kế đã áp dụng | 45 giây | 07:20 |
| 16 | Nguyên lý SOLID trong dự án | 45 giây | 08:05 |
| 17 | Gói và quy mô mã nguồn | 30 giây | 08:35 |
| 18 | Thiết kế lớp: tầng truy cập máy chủ | 30 giây | 09:05 |
| 19 | Làm mới token và xác nhận nấu | 30 giây | 09:35 |
| 20 | Hướng dẫn nấu bằng hình | 35 giây | 10:10 |
| 21 | Điểm khác giữa thiết kế và hiện thực | 25 giây | 10:35 |
| 22 | Chiến lược và số liệu kiểm thử | 30 giây | 11:05 |
| 23 | Kết quả theo 25 use case | 35 giây | 11:40 |
| 24 | UC11 và UC19 | 40 giây | 12:20 |
| 25 | 23 yêu cầu phi chức năng | 30 giây | 12:50 |
| 26 | Kết quả đạt được | 30 giây | 13:20 |
| 27 | Hạn chế và hướng phát triển | 35 giây | 13:55 |
| 28 | Cảm ơn | 10 giây | 14:05 |

## Lời dẫn và điểm nhấn

**Trang 1. Đề tài và thành viên.** Giới thiệu nhóm 10, học phần Thiết kế xây dựng phần mềm (IT4490), lớp 172904, đề tài “Hệ thống đi chợ tiện lợi” và bốn thành viên: Nguyễn Thị Bạch Tuyết, Trần Gia Bảo, Nguyễn Ngọc Tùng, Trương Quang Mạnh. Nêu phạm vi phần trình bày: thiết kế backend (Chương 3), mẫu thiết kế và SOLID, xây dựng ứng dụng (Chương 5), kiểm thử (Chương 6) và kết luận.

**Trang 2. Yêu cầu kiến trúc và quy mô.** Từ 23 yêu cầu phi chức năng, nhóm rút ra 10 kịch bản chất lượng; ba kịch bản quyết định kiến trúc là thời gian thực, ngoại tuyến và toàn vẹn kho. Nguyên tắc: PostgreSQL là nguồn sự thật duy nhất, máy chủ quyết định quyền, mọi thao tác ghi đều chống gửi trùng (idempotency). Bảng bên phải là giả định để định cỡ: 5.000 tài khoản dẫn đến đỉnh 5 yêu cầu/giây, nhân hệ số an toàn 10 thành 50 yêu cầu/giây. Nhấn mạnh đây là giả định thiết kế, không phải số đo.

**Trang 3. Nền tảng công nghệ.** Đi qua bảng: Go với pgx; PostgreSQL 16; River làm hàng đợi tác vụ; Redis; tìm kiếm tiếng Việt không dấu; MinIO cho ảnh và tệp xuất; Caddy và Docker Compose. Lưu ý dòng đầu: thiết kế chương 3 chọn Flutter, nhưng thực tế ứng dụng dùng Expo (React Native); phần này giải thích ở chương 5.

**Trang 4. Chọn kiến trúc.** So bốn phương án: phân tầng, nguyên khối chia module, microservice, BaaS. Nhóm chọn nguyên khối chia module vì nhập tủ và xác nhận nấu chỉ cần một giao dịch PostgreSQL, và quy mô bốn người không cần microservice. Cái giá là cả khối nhân bản cùng nhau; cách giảm là kiểm tra phụ thuộc, tách worker riêng và truyền tác dụng phụ bằng sự kiện miền.

**Trang 5. Kiến trúc tổng thể C4.** Đi từ ứng dụng React Native qua Caddy tới hai bản API không giữ phiên, rồi worker và các kho dữ liệu. Ứng dụng chưa có SQLite cục bộ vì ngoại tuyến mới là định hướng. Worker lấy tác vụ từ bảng River trong PostgreSQL nên độ trễ FCM, SMTP không cộng vào phản hồi API. Chỉ PostgreSQL là nguồn sự thật; Redis và thành phần tìm kiếm mất thì chỉ suy giảm.

**Trang 6. 13 module và quy tắc phụ thuộc.** Mỗi module là một ngữ cảnh giới hạn, có schema riêng và chỉ công bố gói api. Phụ thuộc luôn hướng xuống, thông tin đi ngược lên bằng sự kiện miền. Ranh giới được cưỡng chế ở ba lớp: ngôn ngữ Go, luật depguard trong CI, và quyền truy vấn schema. Ứng viên tách dịch vụ đầu tiên là notification.

**Trang 7. Chuỗi xử lý một yêu cầu.** Kiểm tra rẻ trước, đắt sau: mã yêu cầu, giới hạn thân, phiên bản ứng dụng, xác thực, giới hạn tần suất, phân quyền rồi mới mở giao dịch. Chống gửi trùng ngay từ đầu: mỗi thao tác ghi mang một mã riêng, gửi lại cùng mã thì máy chủ trả kết quả cũ chứ không làm lại; thao tác lỗi thì mã bị hủy theo nên người dùng vẫn thử lại được. Lỗi miền ánh xạ thành mã HTTP tại một nơi, ví dụ 409/4002 xung đột phiên bản.

**Trang 8. Kỹ thuật 1: trừ kho FEFO (UC19).** Vấn đề: hai người cùng đọc 0,5 kg rồi cùng trừ 0,4 kg thì mất một lần cập nhật. Giải pháp: một giao dịch, khóa dòng bằng SELECT FOR UPDATE, lô sắp theo hạn dùng và nguyên liệu sắp theo food_id để tránh bế tắc. Gửi lại không trừ lần hai nhờ mã chống gửi trùng. Một chi tiết hay: dùng ngày nghiệp vụ theo giờ Việt Nam, vì current_date chạy UTC sẽ coi lô hết hạn hôm qua là còn hạn trong khoảng 00:00–07:00.

**Trang 9. Kỹ thuật 2, 3: chống gửi trùng và gửi thông báo sau khi lưu.** Chống gửi trùng (idempotency): mỗi lần bấm lưu hoặc xác nhận, ứng dụng gắn một mã riêng cho thao tác. Mất mạng rồi bấm Thử lại thì dữ liệu đang nhập được giữ nguyên và ứng dụng gửi lại đúng mã cũ; máy chủ nhận ra mã đã xử lý nên trả kết quả cũ, không tạo bản ghi mới. Ví dụ đời thường: giống mã vận đơn, gửi lại cùng mã thì bưu điện biết là đơn cũ, không giao hai lần. Kiểm thử cho thấy cất hàng vào tủ không sinh hai lô, xác nhận nấu không trừ kho hai lần. Hai người cùng sửa một thứ: ai lưu trước được ghi nhận, người sau thấy hộp thoại “Dữ liệu đã thay đổi” để tải lại. Gửi thông báo sau khi lưu xong: thư và thông báo chỉ gửi khi dữ liệu đã lưu thành công, thao tác bị hủy thì không gửi nhầm. Nói rõ: chế độ dùng hoàn toàn không cần mạng rồi đồng bộ sau chỉ là định hướng phát triển, chưa có trong sản phẩm.

**Trang 10. Kỹ thuật 4, 5: thời gian thực và nhắc hạn.** Thời gian thực (WebSocket, FCM, Pub/Sub) cũng là định hướng; WebSocket chỉ gửi gợi ý để thiết bị gọi GET /changes. Phần đã làm: gộp thông báo phân công chạy lùi 5 giây nên nhiều phân công chỉ báo một lần; nhắc hạn là tác vụ định kỳ, duy nhất theo người và ngày, tối đa một thông báo tổng hợp mỗi người mỗi ngày, lỗi gửi thử lại ba lần.

**Trang 11. Thiết kế cơ sở dữ liệu.** 29 bảng trong 12 schema, mỗi module một schema. Điều kiện space_id trên mọi truy vấn vừa lọc dữ liệu vừa là ranh giới phân quyền. Khóa chính UUIDv7, số lượng numeric(12,2), khóa lạc quan bằng version và If-Match. Ràng buộc bằng chỉ mục duy nhất từng phần, ví dụ mỗi nhóm một trưởng nhóm. Cuối trang phân vai bốn kho: PostgreSQL là nguồn sự thật, Redis tạm thời, Elasticsearch dẫn xuất, MinIO lưu ảnh và tệp xuất.

**Trang 12. API và bảo mật.** 88 mã API, 10 nhóm theo module, REST/JSON, hợp đồng OpenAPI 3.1; bản ứng dụng quá cũ nhận HTTP 426. Xác thực: Argon2id, JWT EdDSA sống 30 phút, refresh token xoay vòng, dùng lại mã đã xoay thì thu hồi cả họ phiên, sai mật khẩu 5 lần khóa 15 phút. Phân quyền luôn do máy chủ kiểm tra; ẩn nút trên giao diện không thay thế điều đó.

**Trang 13. Triển khai và lộ trình mở rộng.** Giai đoạn 1 là một VPS chạy Docker Compose, đủ cho đỉnh 50 yêu cầu/giây; Kubernetes chưa đáng chi phí ở quy mô này. CI/CD trên GitLab, production cần phê duyệt thủ công. Mục tiêu sẵn sàng 99% trong khung 06:00–23:00, sao lưu WAL liên tục với RPO 5 phút, RTO 1 giờ. Giai đoạn 2 khoảng 50.000 người dùng kích hoạt khi CPU vượt 70% kéo dài hoặc p95 gần 1 giây. Bổ sung ngày 17/12: nhóm dựng môi trường kiểm chứng nội bộ trên máy ảo Lima với Consul, Nomad, Traefik HTTPS nội bộ, và gọi được Gemini thật. Chuyển sang chương 5: backend đã chốt, giờ là phía ứng dụng.

**Trang 14. Kiến trúc ứng dụng (Chương 5).** Ứng dụng viết bằng TypeScript trên React Native với Expo, một mã nguồn cho Android và iOS. Năm tầng, mỗi tầng gọi xuống tầng dưới: trình bày, tính năng, trạng thái, truy cập máy chủ, mô-đun nền tảng. TanStack Query giữ dữ liệu máy chủ, Zustand giữ vài trạng thái nhỏ. Kiểu TypeScript sinh từ openapi.json nên đổi hợp đồng thì trình biên dịch báo lỗi ngay. Dữ liệu chảy một chiều và thao tác ghi làm mất hiệu lực khóa truy vấn để các màn khác tải lại.

**Trang 15. Mẫu thiết kế đã áp dụng.** Backend: Strategy kết hợp Adapter cho nhà cung cấp AI (mealai.Provider với NewOpenAI, NewGemini; chọn theo AI_PROVIDER), EmailSender/PushSender (SMTP, FCM), Store (S3Store); các cổng StockPort, StockInPort, CatalogPort, RecipePort, ListComposer; Chain of Responsibility cho chuỗi middleware Auth → scopeGuard → rate → Idempotency; Factory và Composition Root ở NewSystem, main.go; Publish–Subscribe kết hợp Outbox khi Enqueue ghi tác vụ River trong cùng giao dịch; Facade platform.DB, Value Object kernel.Quantity. Ứng dụng: Adapter createApiClient + TokenStore; Factory/Builder buildCookingScript, buildCookingScene; Strategy theo dữ liệu với 100 thao tác nấu (17 chuyển động nền + 83 biến thể trong variants.ts); Observer với TanStack Query và Zustand; Facade/Repository ở features/*/queries.ts; hàm thuần tách khỏi giao diện. Nhấn mạnh lý do: thêm Gemini chỉ thêm một tệp và một nhánh chọn, không sửa Service hay worker; thêm kỹ thuật nấu chủ yếu thêm dữ liệu.

**Trang 16. Nguyên lý SOLID.** Nói theo ngôn ngữ đời thường, không đi vào mã. S – mỗi phần một việc: tính số lượng, gửi thông báo, gọi AI, vẽ hình nấu ăn được tách riêng. O – thêm mới không sửa cũ: thêm Gemini bên cạnh OpenAI, thêm thao tác nấu mới mà không sửa phần đang chạy. L – thay được cho nhau: đổi qua lại OpenAI và Gemini; khi kiểm thử dùng bản giả thay dịch vụ thật. I – chỉ đòi đúng thứ cần: mỗi điểm kết nối nhỏ gọn, chỉ vài chức năng cần thiết. D – dựa vào chuẩn, không dựa vào hãng: phần nghiệp vụ chỉ biết “dịch vụ gửi thư”, “dịch vụ AI”, nhà cung cấp cụ thể được chọn ở một chỗ khi khởi động. Chốt lại lợi ích: thêm tính năng ít ảnh hưởng phần cũ, dễ kiểm thử, dễ đổi nhà cung cấp. Nếu thầy hỏi chi tiết, dẫn chứng trong mã nằm ở mục 3.6.3 của báo cáo.

**Trang 17. Gói và quy mô mã nguồn.** Khoảng 21.000 dòng mã và 9.300 dòng kiểm thử, 56 tệp route, 28 thành phần dùng chung, bao phủ đủ 25 use case, kể cả trang Quản trị riêng không có thanh tab (BR23). Mã chia theo tính năng thay vì theo loại tệp; thêm gói features/cooking (8 tệp, khoảng 1.998 dòng) cho hướng dẫn nấu bằng hình. Nói thẳng một hạn chế: plan và recipes phụ thuộc vòng nhau và chưa có ESLint để chặn.

**Trang 18. Thiết kế lớp: tầng truy cập máy chủ.** Chỉ có một ApiClient. Nó tự gắn Idempotency-Key cho thao tác ghi, hỗ trợ If-Match và hết thời gian chờ sau 15 giây. Lỗi được chuẩn hóa thành ApiError ba loại: http, network, timeout, từ đó giao diện hiện MSG33 khi mất mạng và MSG35 khi xung đột phiên bản. Token nằm trong SecureStore; gặp 401 thì làm mới một lần và nhiều yêu cầu cùng lỗi chỉ gọi làm mới một lần.

**Trang 19. Làm mới token và xác nhận nấu.** Hình trái: yêu cầu gặp 401, làm mới token rồi gửi lại. Hình phải: luồng xác nhận đã nấu từ màn hình đến backend. Mã chống gửi trùng sinh một lần cho mỗi thao tác nên gửi lại sau mất mạng không trừ kho lần hai. Sau khi nấu, ứng dụng làm mất hiệu lực 12 nhóm khóa truy vấn để tủ lạnh và thẻ sắp hết hạn đổi ngay. Hình nhỏ, không đọc chi tiết; chỉ chỉ vào các mũi tên chính.

**Trang 20. Hướng dẫn nấu bằng hình (bổ sung 18/12).** Lối vào từ chi tiết công thức (“Xem hướng dẫn nấu bằng hình”) và từ gợi ý AI (“Xem cách nấu”). Mỗi bước có hoạt cảnh pixel phát lặp lại; đổi nguyên liệu để xem hình và câu hướng dẫn tương ứng; dừng, bước từng khung hoặc sang bước tiếp; bước không nhận diện được vẫn hiện văn bản gốc; lượng, thời gian, nhiệt độ giữ nguyên như công thức; chế độ giảm chuyển động dùng khung tĩnh. Bộ dữ liệu: 100 thao tác = 17 chuyển động nền + 83 biến thể; cảnh cận cảnh 96×60 cho rắc gia vị, bốn mức bếp và cắt rau; xuất 104 cặp GIF/PNG, 12 sprite. Mã nguồn: variants.ts (dữ liệu), actions.ts (nhận diện, kịch bản), scene.ts + closeup/stoveScene/cutScene (hàm thuần dựng hình), CookingCoach.tsx (trình phát), scripts/pixel-dataset (xuất dữ liệu duyệt). Đã kiểm: Jest 87 bộ, 718 ca (có kiểm 100 thao tác và chuỗi khung hình), Android thật mở công thức demo, sang bước thái hạt lựu và chuyển khung. Còn kiểm: giảm chuyển động, xoay màn hình, tăng cỡ chữ và iOS.

**Trang 21. Điểm khác giữa thiết kế và hiện thực.** Đây là trang trung thực quan trọng. Ngoại tuyến và thời gian thực chưa làm: mất mạng thì hiện MSG33 và giữ dữ liệu để thử lại, dữ liệu làm mới khi mở màn, chọn tab hoặc về tiền cảnh. Thông báo đẩy đã viết mã nhưng chưa bật, tạm dùng hộp thư trong ứng dụng. Chỉ có tiếng Việt và giao diện sáng. Gợi ý AI: backend hỗ trợ hai nhà cung cấp OpenAI/Gemini chọn theo cấu hình; nhánh thành công đã kiểm với Gemini thật trên máy ảo iOS ngày 17/12, chưa kiểm trên Android thật. Hướng dẫn nấu bằng hình là phần bổ sung ngoài thiết kế gốc, không đổi API. Báo cáo ghi thẳng các điểm này và không tính chúng vào kết quả đạt.

**Trang 22. Chiến lược và số liệu kiểm thử.** Ngày 18/12/2026 nhóm chạy lại: tsc không lỗi, Jest 87 bộ, 718 ca đều đạt. Backend 830 ca Go, bao phủ 86,40%, đo ngày 16/11 và lấy từ nhật ký tiến độ, chưa chạy lại. Đo tải 1.500 yêu cầu GET trong 30 giây, 0 lỗi, p95 từ 4 đến 36 ms, nhưng chỉ là yêu cầu đọc đo cục bộ. Trên Android thật (Android 8.1) các nhóm kịch bản K1–K7 và KH đã chạy với backend thật. Ngày 17/12 kiểm chứng staging HTTPS trên máy ảo Lima: /readyz đạt, máy ảo iPhone/iPad chạy Trang chủ, Mua sắm, Gợi ý AI Gemini thật, trang Quản trị trên iPad. Phương pháp hỏi–đáp hai tác nhân: điện thoại do người thực hiện thao tác, “thiết bị B” là script gọi API để tạo xung đột.

**Trang 23. Kết quả theo 25 use case.** Backend đạt 25/25 với một test PostgreSQL thật cho mỗi use case. Trên Android thật có 22 đạt, 3 một phần: UC14 (thông báo đẩy chưa bật), UC18 (gợi ý theo tồn kho đạt; gợi ý AI đã kiểm nhánh thành công với Gemini thật trên máy ảo iOS 17/12, chưa kiểm Android thật), UC22 (lỗi xuất không tái hiện được). iOS mới kiểm một phần trên máy ảo iPhone 18 Pro và iPad mini; kết luận trên thiết bị thật vẫn chỉ là Android 8.1. Các mục thiếu dịch vụ ngoài (FCM, APNs, App Links, SPF/DKIM) không được tính là đạt.

**Trang 24. UC11 và UC19.** Hai chức năng rủi ro cao nhất về dữ liệu. UC11: cất ba mặt hàng thành ba lô đúng vị trí và hạn gợi ý; hai thiết bị cùng cất một mặt hàng chỉ ra một lô; mất mạng rồi thử lại không tạo lô trùng. Kiểm thử tìm được lỗi thật (K2-26): backend báo 400 nhưng ứng dụng chỉ hiện banner chung, đã sửa để lỗi hiện đúng ô. UC19: trừ đúng FEFO theo hai lô cà chua; tồn kho đổi khi màn đang mở thì hiện “Dữ liệu đã thay đổi” và kho không bị trừ sai; đã nấu ở thiết bị khác thì không trừ lần hai. Ba cơ chế phối hợp: If-Match, Idempotency-Key và khóa dòng FEFO.

**Trang 25. Yêu cầu phi chức năng.** Trong 23 yêu cầu: 7 đạt, 9 một phần (NFR19 iOS mới kiểm một phần trên máy ảo), 2 chưa đạt (chế độ tối và cỡ chữ, tiếng Anh), 2 chưa đo (số lần chạm, thời gian khởi động), 3 ngoài phạm vi (ngoại tuyến, thời gian thực). Nguyên tắc của báo cáo: chỉ ghi đạt khi có kết quả kiểm thử đi kèm.

**Trang 26. Kết quả đạt được.** Tóm tắt các kết quả: phân tích và đặc tả (25 use case, 23 quy tắc nghiệp vụ, 23 yêu cầu phi chức năng), backend (830 ca, bao phủ 86,40%, Strategy/Adapter cho AI và dịch vụ ngoài), giao diện hi-fi (261 màn hình), ứng dụng (khoảng 21.000 dòng, 87 bộ và 718 ca Jest đạt ngày 18/12, hướng dẫn nấu bằng hình 100 thao tác) và kiểm thử (Android thật, staging HTTPS với Gemini thật trên máy ảo iOS ngày 17/12).

**Trang 27. Hạn chế và hướng phát triển.** Hạn chế: iOS mới kiểm một phần trên máy ảo; thông báo đẩy và liên kết mời chưa bật; gợi ý AI mới kiểm với Gemini thật trên máy ảo iOS, chưa kiểm Android thật và Hộp thư; hướng dẫn nấu bằng hình còn kiểm giảm chuyển động, xoay màn hình và iOS; chưa có chế độ tối và tiếng Anh; còn nợ kỹ thuật (ESLint, phụ thuộc vòng). Hướng phát triển theo thứ tự ưu tiên: kiểm chứng đủ trên iPhone và iPad; bật Firebase, APNs, App Links, SPF/DKIM; ngoại tuyến và thời gian thực; mở rộng AI và hướng dẫn nấu vào phạm vi chính thức, đa ngôn ngữ, chế độ tối; ESLint và kiểm thử trên CI.

**Trang 28. Cảm ơn.** Cảm ơn thầy và các bạn, mời đặt câu hỏi.

## Câu hỏi có thể gặp

- **Vì sao chương 3 ghi Flutter mà ứng dụng dùng React Native?** Chương 3 là thiết kế ban đầu; khi hiện thực nhóm chọn Expo (React Native) với TypeScript, kiểu sinh trực tiếp từ OpenAPI. Điểm khác được ghi ở chương 5, mục 5.5.
- **Nhóm áp dụng những mẫu thiết kế nào và vì sao?** Strategy kết hợp Adapter cho nhà cung cấp AI và dịch vụ ngoài (thêm Gemini không sửa Service/worker); Chain of Responsibility cho chuỗi middleware HTTP; Factory và Composition Root thủ công ở NewSystem, main.go; Publish–Subscribe kết hợp Transactional Outbox cho tác vụ bền vững trong giao dịch; Adapter, Facade, Repository, Observer và Strategy theo dữ liệu ở ứng dụng. Lý do chung: đổi cài đặt hoặc thêm tính năng khu trú ở một tệp, kiểm thử thay được bằng bản giả, không kéo thêm hạ tầng.
- **SOLID thể hiện ở đâu?** S: chia tách trách nhiệm giữa Quantity/Money, Handle, Provider, Service/worker, và giữa actions.ts/scene.ts/CookingCoach.tsx. O: thêm Gemini chỉ thêm gemini.go + nhánh chọn trong ai_config.go; thêm thao tác nấu là thêm dữ liệu variants.ts. L: các cài đặt Provider, EmailSender, PushSender, Store, TokenStore thay thế nhau được. I: các giao diện nhỏ một mục đích như EmailSender, Reporter, Store, Planner, TokenStore. D: service nhận giao diện qua hàm khởi tạo, gốc lắp ghép tiêm cài đặt cụ thể; màn hình phụ thuộc hook và api, client nhận fetch và TokenStore tiêm từ ngoài. Giới hạn: service backend vẫn nhận *platform.DB và cổng còn dùng pgx.Tx.
- **Vì sao không dùng microservice?** Quy mô bốn người và giao dịch UC11, UC19 cần ACID cục bộ; ranh giới được giữ bằng module và depguard, và notification là ứng viên tách đầu tiên.
- **FEFO là gì?** Ưu tiên trừ lô hết hạn sớm trong các lô hợp lệ.
- **Lũy đẳng (idempotency) là gì?** Là chống gửi trùng: gửi lại cùng một thao tác nhiều lần vẫn chỉ có tác dụng như một lần, giống mã vận đơn của bưu điện.
- **Gửi lại yêu cầu có trừ kho hai lần không?** Không: mỗi thao tác mang một mã chống gửi trùng (Idempotency-Key), máy chủ ghi nhận mã ngay đầu giao dịch nên gửi lại chỉ trả kết quả cũ.
- **Ngoại tuyến và thời gian thực đã làm chưa?** Chưa; backend đã có cơ sở (mã chống gửi trùng, If-Match, UUIDv7), ứng dụng cần thêm cơ sở dữ liệu cục bộ, hàng đợi lệnh và WebSocket.
- **Có kiểm thử trên iOS không?** Đã kiểm một phần trên máy ảo iPhone 18 Pro và iPad mini trỏ staging HTTPS ngày 17/12 (Trang chủ, Mua sắm, Gợi ý AI Gemini thật, trang Quản trị trên iPad); chưa kiểm đủ từng luồng trên máy iOS thật.
- **Gợi ý AI đã chạy được chưa?** Đã kiểm nhánh thành công với Gemini thật trên staging máy ảo iOS ngày 17/12; chưa kiểm trên Android thật, chưa kiểm lại kết quả từ Hộp thư, và phụ thuộc hạn mức của nhà cung cấp.
- **Hướng dẫn nấu bằng hình hoạt động thế nào?** 100 thao tác được định nghĩa thành dữ liệu (17 chuyển động nền + 83 biến thể); bước công thức được nhận diện theo cụm từ tiếng Việt không dấu; bộ dựng hàm thuần trả khung hình pixel; bước không nhận diện được vẫn hiện văn bản gốc; kết quả kiểm: Jest đạt 87 bộ, 718 ca, đã thử trên Android thật một kịch bản.
- **Số liệu backend có chạy lại không?** Số 830 ca và 86,40% lấy từ nhật ký ngày 16/11/2026; Jest ứng dụng chạy lại ngày 18/12/2026.
- **Đo tải có đại diện cho thực tế không?** Không: chỉ yêu cầu đọc, chạy cục bộ, không có ghi, TLS hay mạng di động.

## Biên dịch và nguồn ảnh

Nội dung nằm trực tiếp trong `Slide_HUST.tex`, dùng theme và nền HUST gốc. Sơ đồ nhúng từ `figures/diagrams/*.png`. Chương 1 và 2 được ẩn bằng chú thích trong tệp; bỏ dấu `%` để hiện lại (cần chỉnh lại thời lượng).

```bash
bash build-slides.sh
```

PDF: `output/pdf/slide.pdf`. Cần Tectonic và Arial. Tệp trung gian trong `build/slides/`; PDF và tệp build không đưa vào Git.

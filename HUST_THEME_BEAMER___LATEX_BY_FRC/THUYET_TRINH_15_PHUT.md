# Thuyết trình chương 3, 5, 6 và kết luận trong 15 phút

28 trang (số trang ghi ở góc dưới bên phải mỗi slide). Nội dung nói dự kiến 14 phút 05 giây, dự phòng khoảng 55 giây cho chuyển người và chuyển slide. Không tính hỏi đáp. Chương 1 và 2 đang ẩn trong bộ slide, nên bài nói bắt đầu từ thiết kế backend.

Gợi ý chia bốn người: trang 1–13 (kiến trúc và kỹ thuật backend), 14–16 (kiến trúc ứng dụng, mẫu thiết kế, SOLID), 17–21 (Chương 5), 22–28 (Chương 6 và kết luận). Nhóm tự phân công.

| Trang | Nội dung | Thời lượng | Mốc kết thúc |
|---|---|---:|---:|
| 1 | Đề tài và thành viên | 15 giây | 00:15 |
| 2 | Yêu cầu kiến trúc và quy mô | 30 giây | 00:45 |
| 3 | Nền tảng công nghệ đang dùng | 25 giây | 01:10 |
| 4 | Chọn kiến trúc: một khối chia mô-đun | 25 giây | 01:35 |
| 5 | Kiến trúc tổng thể C4 | 25 giây | 02:00 |
| 6 | Chia mô-đun và quy tắc phụ thuộc | 30 giây | 02:30 |
| 7 | Chuỗi xử lý một yêu cầu | 30 giây | 03:00 |
| 8 | Kỹ thuật 1: trừ kho theo hạn dùng khi nấu (UC19) | 30 giây | 03:30 |
| 9 | Kỹ thuật 2, 3: chống gửi trùng, gửi thông báo sau khi lưu | 30 giây | 04:00 |
| 10 | Kỹ thuật 4, 5: gộp thông báo phân công, nhắc hạn dùng | 30 giây | 04:30 |
| 11 | Cơ sở dữ liệu | 30 giây | 05:00 |
| 12 | API và bảo mật | 30 giây | 05:30 |
| 13 | Triển khai và mở rộng | 30 giây | 06:00 |
| 14 | Kiến trúc ứng dụng (Chương 5) | 35 giây | 06:35 |
| 15 | Mẫu thiết kế đã áp dụng | 45 giây | 07:20 |
| 16 | Nguyên lý SOLID trong dự án | 45 giây | 08:05 |
| 17 | Gói và quy mô mã nguồn | 30 giây | 08:35 |
| 18 | Thiết kế lớp: tầng truy cập máy chủ | 30 giây | 09:05 |
| 19 | Tự gia hạn đăng nhập và xác nhận nấu | 30 giây | 09:35 |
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

**Trang 2. Yêu cầu kiến trúc và quy mô.** Từ 23 yêu cầu phi chức năng, nhóm rút ra 10 tình huống cần bảo đảm; ba tình huống quyết định kiến trúc là cập nhật tức thời giữa các máy (định hướng), mạng chập chờn và đúng số lượng trong tủ. Nguyên tắc: PostgreSQL là nơi lưu dữ liệu chính thức duy nhất, máy chủ quyết định ai được làm gì, mọi thao tác ghi đều chống gửi trùng (idempotency). Bảng bên phải là giả định để chọn cấu hình máy: 5.000 tài khoản dẫn đến đỉnh 5 lượt gọi/giây, nhân 10 để dự phòng thành 50 lượt/giây. Nhấn mạnh đây là giả định, không phải số đo.

**Trang 3. Nền tảng công nghệ đang dùng.** Đi qua bảng theo đúng hệ thống đang chạy: ứng dụng React Native (Expo) viết bằng TypeScript; máy chủ viết bằng Go, một chương trình chạy hai vai trò là trả lời ứng dụng và chạy việc nền; PostgreSQL lưu dữ liệu và đảm nhận cả tìm kiếm tiếng Việt không dấu; River là hàng đợi việc nền chạy ngay trên PostgreSQL; Redis là bộ nhớ tạm để giới hạn số lần gọi; ảnh và tệp xuất lưu trên kho tương thích S3; gợi ý món dùng OpenAI hoặc Gemini. Nói rõ dòng ghi chú: thiết kế ban đầu ở Chương 3 còn có Flutter, Elasticsearch, MinIO, Caddy, khi xây dựng nhóm dùng các công nghệ trong bảng; thông báo đẩy FCM đã viết mã nhưng chưa bật.

**Trang 4. Chọn kiến trúc.** So bốn phương án: một khối nhiều lớp, một khối chia mô-đun, nhiều dịch vụ nhỏ (microservices) và dịch vụ dựng sẵn như Firebase. Nhóm chọn một khối chia mô-đun vì nhập tủ và xác nhận nấu phải lưu trọn vẹn nhiều bảng trong một lần, dùng chung một cơ sở dữ liệu làm việc này dễ nhất; nhiều dịch vụ nhỏ thì quá nặng cho nhóm bốn người; dịch vụ dựng sẵn khó thể hiện quy tắc “hết hạn trước, dùng trước”. Cái giá là cả hệ thống chạy chung một khối; cách giảm là tách việc nền sang tiến trình riêng và giữ các mô-đun ít gọi thẳng vào nhau.

**Trang 5. Kiến trúc tổng thể C4.** Nói rõ hình là sơ đồ thiết kế ở Chương 3, phần chữ mô tả hệ thống đang chạy. Ứng dụng gọi máy chủ qua HTTPS, ảnh tải thẳng lên kho lưu trữ. Máy chủ API kiểm tra quyền, xử lý nghiệp vụ, ghi vào PostgreSQL; không giữ trạng thái đăng nhập trong bộ nhớ nên chạy thêm bản được. Bộ chạy việc nền lấy việc từ hàng đợi: gửi thư, nhắc hạn, xuất báo cáo, gợi ý AI, nên việc chậm không bắt ứng dụng chờ. Dịch vụ bên ngoài gồm máy chủ thư, OpenAI hoặc Gemini, và FCM (chưa bật).

**Trang 6. Chia mô-đun và quy tắc phụ thuộc.** Chương 3 thiết kế 13 mô-đun; khi viết mã, nhóm gom các mô-đun gần nhau thành 7 gói: accounts (tài khoản, nhóm, danh mục, quản trị), inventory (tủ lạnh, mua sắm), planning (công thức, lịch bữa ăn, gợi ý, thống kê, tìm kiếm), exports, mealai, media, notification. Dữ liệu vẫn chia 12 nhóm bảng theo thiết kế. Các gói ít gọi thẳng nhau: chỉ exports và mealai dùng planning, còn lại trao đổi qua các “cổng” chung được lắp ở một chỗ khi khởi động. Go không cho hai gói phụ thuộc vòng. Notification dễ tách thành dịch vụ riêng nhất vì phần lớn việc chạy từ hàng đợi.

**Trang 7. Chuỗi xử lý một yêu cầu.** Kiểm tra nhanh trước, việc nặng sau: phiên bản ứng dụng, kích thước dữ liệu tối đa 1 MB, đăng nhập, quyền theo vai trò, giới hạn số lần gọi, chống gửi trùng, rồi mới xử lý nghiệp vụ. Chống gửi trùng: mỗi thao tác ghi mang một mã riêng, gửi lại cùng mã thì máy chủ trả kết quả cũ; thao tác lỗi thì mã bị hủy theo nên vẫn thử lại được. Mỗi thao tác ghi đi qua một khuôn chung: lưu dữ liệu, ghi lịch sử, xếp việc nền trong cùng một lần lưu. Mọi lỗi được báo theo một kiểu thống nhất kèm câu tiếng Việt.

**Trang 8. Kỹ thuật 1: trừ kho theo hạn dùng khi nấu (UC19).** Vấn đề: hai người cùng thấy 0,5 kg rồi cùng trừ 0,4 kg thì số trong tủ sai. Giải pháp: khi xác nhận nấu, hệ thống khóa tạm các lô của nguyên liệu, trừ lô hết hạn trước dùng trước (FEFO) rồi mới mở khóa; người thứ hai phải chờ và thấy số đã cập nhật. Phần kế hoạch bữa ăn điều phối, phần tủ lạnh tự trừ kho qua cổng tồn kho, tất cả trong một lần lưu. Gửi lại không trừ lần hai nhờ mã chống gửi trùng. Chi tiết đáng nhớ: ngày tính theo giờ Việt Nam, nếu tính theo giờ quốc tế thì từ 0 giờ đến 7 giờ sáng lô hết hạn hôm qua vẫn bị coi là còn hạn.

**Trang 9. Kỹ thuật 2, 3: chống gửi trùng và gửi thông báo sau khi lưu.** Chống gửi trùng (idempotency): mỗi lần bấm lưu hoặc xác nhận, ứng dụng gắn một mã riêng cho thao tác. Mất mạng rồi bấm Thử lại thì dữ liệu đang nhập được giữ nguyên và ứng dụng gửi lại đúng mã cũ; máy chủ nhận ra mã đã xử lý nên trả kết quả cũ, không tạo bản ghi mới. Ví dụ đời thường: giống mã vận đơn, gửi lại cùng mã thì bưu điện biết là đơn cũ, không giao hai lần. Kiểm thử cho thấy cất hàng vào tủ không sinh hai lô, xác nhận nấu không trừ kho hai lần. Hai người cùng sửa một thứ: ai lưu trước được ghi nhận, người sau thấy hộp thoại “Dữ liệu đã thay đổi” để tải lại. Gửi thông báo sau khi lưu xong: thư và thông báo chỉ gửi khi dữ liệu đã lưu thành công, thao tác bị hủy thì không gửi nhầm. Nói rõ: chế độ dùng hoàn toàn không cần mạng rồi đồng bộ sau chỉ là định hướng phát triển, chưa có trong sản phẩm.

**Trang 10. Kỹ thuật 4, 5: gộp thông báo phân công và nhắc hạn dùng.** Trưởng nhóm giao nhiều món liền nhau thì hệ thống chờ 5 giây rồi gửi một thông báo “Bạn được giao mua k mặt hàng” thay vì nhiều thông báo rời. Nhắc hạn: đến giờ nhắc (mặc định 08:00) hệ thống gom các lô sắp hết hạn của từng người thành một thông báo, mỗi người tối đa một thông báo nhắc mỗi ngày, gửi lỗi thì thử lại tối đa 3 lần. Thông báo hiện trong hộp thư của ứng dụng; thông báo đẩy ra màn hình điện thoại đã viết mã nhưng chưa bật. Nói rõ: cập nhật tức thời giữa các máy chưa làm, dữ liệu làm mới khi mở màn, chọn tab hoặc quay lại ứng dụng.

**Trang 11. Thiết kế cơ sở dữ liệu.** 33 bảng trong 12 nhóm bảng (schema), mỗi mảng nghiệp vụ một nhóm; báo cáo Chương 3 ghi 29 bảng theo thiết kế, số 33 đếm từ các tệp tạo bảng hiện tại. Truy vấn dữ liệu gia đình luôn lọc theo mã nhóm nên không lộ dữ liệu nhóm khác. Mã bản ghi UUIDv7, số lượng lưu chính xác, mỗi bản ghi có số phiên bản để chặn hai người ghi đè nhau. Một số quy tắc đặt ngay trong cơ sở dữ liệu: mỗi nhóm một trưởng nhóm, mỗi người một nhóm gia đình, mỗi nhóm một mã mời còn hiệu lực. Cuối trang: PostgreSQL là dữ liệu chính thức, Redis là bộ nhớ tạm, kho S3 lưu ảnh và tệp xuất.

**Trang 12. API và bảo mật.** 106 thao tác API theo hợp đồng OpenAPI (báo cáo Chương 3 đánh 88 mã theo thiết kế). Dữ liệu nhóm nằm dưới /spaces/{sid}, máy chủ kiểm tra người gọi có là thành viên. Đổi trạng thái như đánh dấu đã mua, xác nhận nấu là lệnh riêng có kiểm tra điều kiện; xóa là xóa mềm; ứng dụng quá cũ được yêu cầu cập nhật. Đăng nhập: mật khẩu mã hóa một chiều Argon2id; phiên 30 phút, tự gia hạn bằng mã làm mới 30 ngày đổi mới sau mỗi lần dùng; mã cũ bị dùng lại thì thu hồi cả phiên; sai mật khẩu 5 lần khóa 15 phút; lỗi đăng nhập không tiết lộ email có tồn tại. Phân quyền luôn kiểm tra ở máy chủ; quản trị viên không truy cập được dữ liệu gia đình.

**Trang 13. Triển khai và lộ trình mở rộng.** Tách rõ phần đã làm và phần thiết kế. Đã làm: chạy trên máy cá nhân bằng Docker Compose (PostgreSQL, Redis, kho S3 SeaweedFS, máy chủ thư thử Mailpit, máy chủ ứng dụng); môi trường chạy thử trên máy ảo ngày 17/12 với Nomad, Consul, Traefik và HTTPS nội bộ, iPhone và iPad ảo kết nối được; GitLab CI tự kiểm tra mã, hợp đồng API, quét lộ khóa bí mật và chạy kiểm thử tích hợp với dịch vụ thật. Thiết kế cho bản chính thức, chưa triển khai: giai đoạn 1 một máy chủ thuê đủ 50 lượt gọi/giây, mục tiêu hoạt động 99% từ 6 giờ đến 23 giờ, mất tối đa 5 phút dữ liệu và khôi phục trong 1 giờ; giai đoạn 2 khoảng 50.000 người dùng thì tách cơ sở dữ liệu và thêm bản API. Chuyển sang chương 5.

**Trang 14. Kiến trúc ứng dụng (Chương 5).** Ứng dụng viết bằng TypeScript trên React Native với Expo, một mã nguồn cho Android và iOS. Năm tầng, mỗi tầng gọi xuống tầng dưới: trình bày, tính năng, trạng thái, truy cập máy chủ, mô-đun nền tảng. TanStack Query giữ dữ liệu máy chủ, Zustand giữ vài trạng thái nhỏ. Kiểu TypeScript sinh từ openapi.json nên đổi hợp đồng thì trình biên dịch báo lỗi ngay. Dữ liệu chảy một chiều và thao tác ghi làm mất hiệu lực khóa truy vấn để các màn khác tải lại.

**Trang 15. Mẫu thiết kế đã áp dụng.** Đọc theo hai nhóm. Máy chủ: Strategy kết hợp Adapter (gợi ý AI dùng chung một giao diện, OpenAI và Gemini là hai cách cài đặt chọn bằng cấu hình; gửi thư, thông báo đẩy, lưu ảnh cũng đổi nhà cung cấp được); cổng kết nối giữa tủ lạnh, danh mục, công thức, soạn danh sách; Chain of Responsibility cho chuỗi bước kiểm tra mỗi yêu cầu; Factory và Composition Root để khởi tạo, lắp ghép ở một chỗ; Publish–Subscribe kết hợp Outbox để việc như gửi thư chỉ chạy sau khi lưu xong; Facade và Value Object cho lưu dữ liệu và tính số lượng, tiền chính xác. Ứng dụng: Adapter cho bộ phận gọi máy chủ chung; Factory và Builder dựng kịch bản nấu; Strategy theo dữ liệu với 100 thao tác nấu; Observer để các màn tự tải lại; hàm thuần tách khỏi giao diện. Vị trí trong mã và lý do chọn nằm ở mục 3.6.1, 3.6.2 của báo cáo.

**Trang 16. Nguyên lý SOLID.** Nói theo ngôn ngữ đời thường, không đi vào mã. S – mỗi phần một việc: tính số lượng, gửi thông báo, gọi AI, vẽ hình nấu ăn được tách riêng. O – thêm mới không sửa cũ: thêm Gemini bên cạnh OpenAI, thêm thao tác nấu mới mà không sửa phần đang chạy. L – thay được cho nhau: đổi qua lại OpenAI và Gemini; khi kiểm thử dùng bản giả thay dịch vụ thật. I – chỉ đòi đúng thứ cần: mỗi điểm kết nối nhỏ gọn, chỉ vài chức năng cần thiết. D – dựa vào chuẩn, không dựa vào hãng: phần nghiệp vụ chỉ biết “dịch vụ gửi thư”, “dịch vụ AI”, nhà cung cấp cụ thể được chọn ở một chỗ khi khởi động. Chốt lại lợi ích: thêm tính năng ít ảnh hưởng phần cũ, dễ kiểm thử, dễ đổi nhà cung cấp. Nếu thầy hỏi chi tiết, dẫn chứng trong mã nằm ở mục 3.6.3 của báo cáo.

**Trang 17. Gói và quy mô mã nguồn.** Khoảng 21.000 dòng mã và 9.300 dòng kiểm thử, 56 tệp route, 28 thành phần dùng chung, bao phủ đủ 25 use case, kể cả trang Quản trị riêng không có thanh tab (BR23). Mã chia theo tính năng thay vì theo loại tệp; thêm gói features/cooking (8 tệp, khoảng 1.998 dòng) cho hướng dẫn nấu bằng hình. Nói thẳng một hạn chế: plan và recipes phụ thuộc vòng nhau và chưa có ESLint để chặn.

**Trang 18. Thiết kế lớp: tầng truy cập máy chủ.** Mọi màn hình gửi yêu cầu qua một bộ phận chung (ApiClient). Bộ phận này tự gắn mã chống gửi trùng cho thao tác ghi, gửi kèm số phiên bản để chống ghi đè, chờ tối đa 15 giây. Lỗi được phân loại thống nhất (mất mạng, quá thời gian, máy chủ báo lỗi) để màn hình hiện đúng câu như “Mất kết nối” kèm nút Thử lại hay “Dữ liệu đã thay đổi”. Mã đăng nhập lưu trong kho bảo mật của điện thoại; hết phiên thì tự gia hạn ngầm, nhiều yêu cầu cùng hết phiên cũng chỉ gia hạn một lần.

**Trang 19. Tự gia hạn đăng nhập và xác nhận nấu.** Hình trái: phiên đăng nhập hết hạn giữa chừng, ứng dụng tự gia hạn ngầm rồi gửi lại yêu cầu, người dùng không phải đăng nhập lại. Hình phải: luồng xác nhận đã nấu từ màn hình đến máy chủ. Mỗi thao tác có một mã chống gửi trùng nên gửi lại sau khi mất mạng không trừ kho lần hai. Nấu xong, ứng dụng báo các màn liên quan tải lại để tủ lạnh và thẻ sắp hết hạn đổi ngay. Hình nhỏ, chỉ chỉ vào các mũi tên chính.

**Trang 20. Hướng dẫn nấu bằng hình (bổ sung 18/12).** Lối vào từ chi tiết công thức (“Xem hướng dẫn nấu bằng hình”) và từ gợi ý AI (“Xem cách nấu”). Mỗi bước có hoạt cảnh pixel phát lặp lại; đổi nguyên liệu để xem hình và câu hướng dẫn tương ứng; dừng, bước từng khung hoặc sang bước tiếp; bước không nhận diện được vẫn hiện văn bản gốc; lượng, thời gian, nhiệt độ giữ nguyên như công thức; chế độ giảm chuyển động dùng khung tĩnh. Bộ dữ liệu: 100 thao tác = 17 chuyển động nền + 83 biến thể; cảnh cận cảnh 96×60 cho rắc gia vị, bốn mức bếp và cắt rau; xuất 104 cặp GIF/PNG, 12 sprite. Mã nguồn: variants.ts (dữ liệu), actions.ts (nhận diện, kịch bản), scene.ts + closeup/stoveScene/cutScene (hàm thuần dựng hình), CookingCoach.tsx (trình phát), scripts/pixel-dataset (xuất dữ liệu duyệt). Đã kiểm: Jest 87 bộ, 718 ca (có kiểm 100 thao tác và chuỗi khung hình), Android thật mở công thức demo, sang bước thái hạt lựu và chuyển khung. Còn kiểm: giảm chuyển động, xoay màn hình, tăng cỡ chữ và iOS.

**Trang 21. Điểm khác giữa thiết kế và hiện thực.** Đây là trang trung thực quan trọng. Ngoại tuyến và thời gian thực chưa làm: mất mạng thì hiện MSG33 và giữ dữ liệu để thử lại, dữ liệu làm mới khi mở màn, chọn tab hoặc về tiền cảnh. Thông báo đẩy đã viết mã nhưng chưa bật, tạm dùng hộp thư trong ứng dụng. Chỉ có tiếng Việt và giao diện sáng. Gợi ý AI: backend hỗ trợ hai nhà cung cấp OpenAI/Gemini chọn theo cấu hình; nhánh thành công đã kiểm với Gemini thật trên máy ảo iOS ngày 17/12, chưa kiểm trên Android thật. Hướng dẫn nấu bằng hình là phần bổ sung ngoài thiết kế gốc, không đổi API. Báo cáo ghi thẳng các điểm này và không tính chúng vào kết quả đạt.

**Trang 22. Chiến lược và số liệu kiểm thử.** Ngày 18/12/2026: kiểm tra kiểu mã ứng dụng không lỗi, kiểm thử tự động ứng dụng 87 bộ, 718 ca đều đạt. Máy chủ: 830 ca kiểm thử tự động, 86,40% mã được kiểm thử chạy qua, số liệu ngày 16/11 lấy từ nhật ký tiến độ, chưa chạy lại. Thử chịu tải: 1.500 yêu cầu đọc trong 30 giây, 0 lỗi, 95% yêu cầu xong trong 4 đến 36 ms tùy chức năng, chỉ đo trên máy cục bộ. Thử dữ liệu ngẫu nhiên hơn 3,2 triệu lần không phát hiện vi phạm quy tắc. Trên Android thật các nhóm kịch bản K1–K7 và KH đã chạy với máy chủ thật; ngày 17/12 môi trường chạy thử HTTPS trên máy ảo chạy được Trang chủ, Mua sắm, Gợi ý AI Gemini thật. Kiểm thử hai người dùng cùng lúc: một điện thoại do người thật thao tác, “thiết bị B” là đoạn mã gọi thẳng máy chủ để tạo tranh chấp.

**Trang 23. Kết quả theo 25 use case.** Backend đạt 25/25 với một test PostgreSQL thật cho mỗi use case. Trên Android thật có 22 đạt, 3 một phần: UC14 (thông báo đẩy chưa bật), UC18 (gợi ý theo tồn kho đạt; gợi ý AI đã kiểm nhánh thành công với Gemini thật trên máy ảo iOS 17/12, chưa kiểm Android thật), UC22 (lỗi xuất không tái hiện được). iOS mới kiểm một phần trên máy ảo iPhone 18 Pro và iPad mini; kết luận trên thiết bị thật vẫn chỉ là Android 8.1. Các mục thiếu dịch vụ ngoài (FCM, APNs, App Links, SPF/DKIM) không được tính là đạt.

**Trang 24. UC11 và UC19.** Hai chức năng rủi ro cao nhất về dữ liệu. UC11: cất ba mặt hàng thành ba lô đúng vị trí và hạn gợi ý; hai thiết bị cùng cất một mặt hàng chỉ ra một lô; mất mạng rồi thử lại không tạo lô trùng. Kiểm thử tìm được lỗi thật (K2-26): máy chủ báo lỗi nhưng ứng dụng chỉ hiện thông báo chung, đã sửa để lỗi hiện đúng ô. UC19: trừ đúng theo hạn dùng qua hai lô cà chua; tồn kho đổi khi màn đang mở thì hiện “Dữ liệu đã thay đổi” và kho không bị trừ sai; đã nấu ở thiết bị khác thì không trừ lần hai. Ba cơ chế phối hợp: chống ghi đè bằng số phiên bản, chống gửi trùng bằng mã thao tác, khóa tạm các lô khi trừ kho.

**Trang 25. Yêu cầu phi chức năng.** Trong 23 yêu cầu: 7 đạt, 9 một phần (NFR19 iOS mới kiểm một phần trên máy ảo), 2 chưa đạt (chế độ tối và cỡ chữ, tiếng Anh), 2 chưa đo (số lần chạm, thời gian khởi động), 3 ngoài phạm vi (ngoại tuyến, thời gian thực). Nguyên tắc của báo cáo: chỉ ghi đạt khi có kết quả kiểm thử đi kèm.

**Trang 26. Kết quả đạt được.** Tóm tắt các kết quả: phân tích và đặc tả (25 use case, 23 quy tắc nghiệp vụ, 23 yêu cầu phi chức năng), backend (830 ca, bao phủ 86,40%, Strategy/Adapter cho AI và dịch vụ ngoài), giao diện hi-fi (261 màn hình), ứng dụng (khoảng 21.000 dòng, 87 bộ và 718 ca Jest đạt ngày 18/12, hướng dẫn nấu bằng hình 100 thao tác) và kiểm thử (Android thật, staging HTTPS với Gemini thật trên máy ảo iOS ngày 17/12).

**Trang 27. Hạn chế và hướng phát triển.** Hạn chế: iOS mới kiểm một phần trên máy ảo; thông báo đẩy và liên kết mời chưa bật; gợi ý AI mới kiểm trên máy ảo iOS, chưa kiểm Android thật và Hộp thư; hướng dẫn nấu bằng hình còn kiểm giảm chuyển động, xoay màn hình và iOS; chưa có chế độ tối và tiếng Anh; ứng dụng chưa có công cụ kiểm tra mã ESLint và hai phần Kế hoạch, Công thức còn phụ thuộc lẫn nhau. Hướng phát triển: kiểm chứng đủ trên iPhone, iPad; bật thông báo đẩy, liên kết mời mở thẳng ứng dụng, xác thực tên miền gửi thư; dùng không cần mạng và cập nhật tức thời giữa các máy; quét mã vạch, đa ngôn ngữ, chế độ tối; thêm công cụ kiểm tra mã và chạy kiểm thử ứng dụng tự động trên CI.

**Trang 28. Cảm ơn.** Cảm ơn thầy và các bạn, mời đặt câu hỏi.

## Câu hỏi có thể gặp

- **Vì sao chương 3 ghi Flutter mà ứng dụng dùng React Native?** Chương 3 là thiết kế ban đầu; khi hiện thực nhóm chọn Expo (React Native) với TypeScript, kiểu sinh trực tiếp từ OpenAPI. Điểm khác được ghi ở chương 5, mục 5.5.
- **Vì sao slide công nghệ khác báo cáo Chương 3?** Chương 3 là thiết kế ban đầu (Flutter, Elasticsearch, MinIO, Caddy, 13 module, 29 bảng, 88 mã API). Khi xây dựng, nhóm dùng React Native, tìm kiếm không dấu ngay trên PostgreSQL, kho tương thích S3, gom thành 7 gói; số 33 bảng và 106 thao tác API đếm từ mã nguồn hiện tại.
- **Nhóm áp dụng những mẫu thiết kế nào và vì sao?** Strategy kết hợp Adapter cho nhà cung cấp AI và dịch vụ ngoài (thêm Gemini không sửa Service/worker); Chain of Responsibility cho chuỗi middleware HTTP; Factory và Composition Root thủ công ở NewSystem, main.go; Publish–Subscribe kết hợp Transactional Outbox cho tác vụ bền vững trong giao dịch; Adapter, Facade, Repository, Observer và Strategy theo dữ liệu ở ứng dụng. Lý do chung: đổi cài đặt hoặc thêm tính năng khu trú ở một tệp, kiểm thử thay được bằng bản giả, không kéo thêm hạ tầng.
- **SOLID thể hiện ở đâu?** S: chia tách trách nhiệm giữa Quantity/Money, Handle, Provider, Service/worker, và giữa actions.ts/scene.ts/CookingCoach.tsx. O: thêm Gemini chỉ thêm gemini.go + nhánh chọn trong ai_config.go; thêm thao tác nấu là thêm dữ liệu variants.ts. L: các cài đặt Provider, EmailSender, PushSender, Store, TokenStore thay thế nhau được. I: các giao diện nhỏ một mục đích như EmailSender, Reporter, Store, Planner, TokenStore. D: service nhận giao diện qua hàm khởi tạo, gốc lắp ghép tiêm cài đặt cụ thể; màn hình phụ thuộc hook và api, client nhận fetch và TokenStore tiêm từ ngoài. Giới hạn: service backend vẫn nhận *platform.DB và cổng còn dùng pgx.Tx.
- **Vì sao không dùng microservice?** Nhóm bốn người, và nhập tủ, xác nhận nấu cần lưu trọn vẹn nhiều bảng trong một lần, dùng chung một cơ sở dữ liệu làm việc này dễ nhất. Ranh giới được giữ bằng cách chia gói và cho các gói trao đổi qua cổng chung; notification là phần dễ tách thành dịch vụ riêng nhất.
- **FEFO là gì?** Ưu tiên trừ lô hết hạn sớm trong các lô hợp lệ.
- **Lũy đẳng (idempotency) là gì?** Là chống gửi trùng: gửi lại cùng một thao tác nhiều lần vẫn chỉ có tác dụng như một lần, giống mã vận đơn của bưu điện.
- **Gửi lại yêu cầu có trừ kho hai lần không?** Không: mỗi thao tác mang một mã chống gửi trùng (Idempotency-Key), máy chủ ghi nhận mã ngay đầu giao dịch nên gửi lại chỉ trả kết quả cũ.
- **Ngoại tuyến và thời gian thực đã làm chưa?** Chưa; backend đã có cơ sở (mã chống gửi trùng, If-Match, UUIDv7), ứng dụng cần thêm cơ sở dữ liệu cục bộ, hàng đợi lệnh và WebSocket.
- **Có kiểm thử trên iOS không?** Đã kiểm một phần trên máy ảo iPhone 18 Pro và iPad mini trỏ staging HTTPS ngày 17/12 (Trang chủ, Mua sắm, Gợi ý AI Gemini thật, trang Quản trị trên iPad); chưa kiểm đủ từng luồng trên máy iOS thật.
- **Gợi ý AI đã chạy được chưa?** Đã kiểm nhánh thành công với Gemini thật trên staging máy ảo iOS ngày 17/12; chưa kiểm trên Android thật, chưa kiểm lại kết quả từ Hộp thư, và phụ thuộc hạn mức của nhà cung cấp.
- **Hướng dẫn nấu bằng hình hoạt động thế nào?** 100 thao tác được định nghĩa thành dữ liệu (17 chuyển động nền + 83 biến thể); bước công thức được nhận diện theo cụm từ tiếng Việt không dấu; bộ dựng hàm thuần trả khung hình pixel; bước không nhận diện được vẫn hiện văn bản gốc; kết quả kiểm: Jest đạt 87 bộ, 718 ca, đã thử trên Android thật một kịch bản.
- **Số liệu backend có chạy lại không?** Số 830 ca và 86,40% lấy từ nhật ký ngày 16/11/2026; Jest ứng dụng chạy lại ngày 18/12/2026.
- **Đo tải có đại diện cho thực tế không?** Không: chỉ gồm yêu cầu đọc, chạy trên máy cục bộ, không có ghi, HTTPS hay mạng di động.

## Biên dịch và nguồn ảnh

Nội dung nằm trực tiếp trong `Slide_HUST.tex`, dùng theme và nền HUST gốc. Sơ đồ nhúng từ `figures/diagrams/*.png`. Chương 1 và 2 được ẩn bằng chú thích trong tệp; bỏ dấu `%` để hiện lại (cần chỉnh lại thời lượng).

```bash
bash build-slides.sh
```

PDF: `output/pdf/slide.pdf`. Cần Tectonic và Arial. Tệp trung gian trong `build/slides/`; PDF và tệp build không đưa vào Git.

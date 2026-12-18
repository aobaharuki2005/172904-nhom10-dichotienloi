# Clip thao tác nấu ăn và bộ vật thể pixel

## Giao diện

- **Gợi ý AI** hiển thị tên món, lý do và nút **Xem cách nấu**. Người dùng vào thẳng trình hướng dẫn của món.
- **Trong mỗi bước**, đặt câu hướng dẫn gốc ngay dưới số bước. Đặt clip ngay dưới câu đó, cùng một vùng với tên thao tác và nguyên liệu đang xem. Khi có hai nguyên liệu, nút đổi vật thể nằm cạnh clip.
- Khung clip trên điện thoại chiếm hết chiều ngang khả dụng. Trên iPad giới hạn khung rộng 448 điểm để giữ tỷ lệ và tránh điểm ảnh bị kéo quá lớn. Căn theo pixel vật lý để các cạnh rõ nét. Điều khiển **Phát clip**, **Tạm dừng** và **Khung tiếp** đặt ngay dưới hình. **Bước trước / Bước tiếp** cố định ở đáy.
- Mỗi bước nhận diện được sẽ phát một lượt khi mở. Khi bật Reduce Motion, trang hiện khung tĩnh và người dùng có thể xem từng khung. Thư viện 100 thao tác được dựng sẵn trong mã và chỉ dùng để tự chọn clip cho bước nấu.
- Khi chưa xác định được hành động, giữ câu gốc và báo chưa có clip. Lượng, thời gian và mức nhiệt vẫn lấy từ công thức.

## Kiến trúc hoạt cảnh

1. Giữ mã chuyển động độc lập với nguyên liệu. Ví dụ `chop` có các nhịp giữ, nhấc dao, hạ dao, gom phần đã cắt. Một timeline phục vụ nhiều vật thể.
2. Thêm vật thể nét riêng cho **rau cải** và **rau muống** trước. Rau cải có bẹ rộng, lá bản lớn có gân. Rau muống có cọng dài và lá hẹp. Mỗi vật thể có hình trước khi cắt và mẩu sau khi cắt. Cảnh cận tay 96×60 cho thấy chỗ dao đi qua thớt.
3. Dùng hai clip cắt để nghiệm thu hình, điểm đặt tay và thứ tự lớp. Kiểm rằng hai nguyên liệu dùng cùng tọa độ lưỡi dao theo từng khung nhưng cho bộ điểm ảnh nguyên liệu khác nhau.
4. Mở rộng theo cụm kỹ thuật. Nhóm cắt dùng thớt và mô hình mẩu cắt. Nhóm rửa dùng bồn và tia nước. Nhóm xào/luộc dùng chảo hoặc nồi và các lớp nguyên liệu phù hợp. Mỗi cụm được duyệt với ít nhất hai nguyên liệu dễ nhầm trước khi bổ sung thêm vật thể.
5. Xuất clip mẫu để duyệt bên ngoài app. Trong app, dựng cảnh theo mã thao tác và vật thể ở thời điểm mở bước để tránh làm sẵn video cho mọi cặp. Giữ mô hình dự phòng đối với vật thể chưa có sprite riêng.

## Kiểm thử và phát hành staging

- Kiểm ánh xạ bước gốc, phủ định, điều chỉnh nhiệt, sprite rau cải và rau muống, tiến độ phát và chế độ giảm chuyển động.
- Thử mở theo đường **Gợi ý AI → Xem cách nấu** và **Chi tiết công thức → Xem hướng dẫn nấu bằng hình** trên điện thoại và máy tính bảng.
- Deploy phần frontend từ worktree đã commit lên Metro staging dùng API HTTPS hiện có. Kiểm app nạp gói mới trên các simulator trước khi báo kết quả.

## Tham chiếu và staging

- [Ảnh tham chiếu nét vẽ](../../frontend/assets/pixel-cooking-art-reference.png) và [GIF từ renderer](../../frontend/assets/pixel-cut-rau-cai-rau-muong.gif). [Prompt dựng bộ dữ liệu](../../frontend/pixel-cooking-dataset-prompt.md).
- Metro staging cổng 8087 chạy mã đã commit và dùng API HTTPS trên VM. Gemini trên staging đã trả về “Canh rau cải · Demo clip” và “Rau muống xào · Demo clip” của tài khoản demo. iPhone 18 Pro đã mở từ kết quả AI, tự phát clip cắt rau cải, xem lại và chuyển khung. iPad mini đã mở clip cắt rau muống từ kết quả AI và đến nút Xem lại clip sau lượt phát đầu tiên. TypeScript và 718 test frontend đạt.

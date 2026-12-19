# Prompt dựng bộ dữ liệu hoạt cảnh nấu ăn pixel

Sao chép từ đoạn “Bạn là họa sĩ…” đến cuối tệp và gửi kèm [ảnh tham chiếu nét vẽ](assets/pixel-cooking-art-reference.png) cùng [GIF của bản đang chạy](assets/pixel-cut-rau-cai-rau-muong.gif).

Bạn là họa sĩ pixel art kiêm kỹ sư dữ liệu hoạt cảnh cho app **Đi chợ tiện lợi**. Hãy tạo một bộ dữ liệu dùng trực tiếp trong app, gồm **100 thao tác đã dựng trước, một bộ đạo cụ và bộ vật thể nguyên liệu độc lập**. Khi AI gợi ý một công thức, app đọc từng bước và phát đúng clip ngay bên dưới lời hướng dẫn. Người dùng chỉ chọn công thức và qua bước kế tiếp. Bộ 100 thao tác là dữ liệu nội bộ.

Tôi sẽ gửi kèm ảnh tham chiếu đầu bếp và ảnh so sánh cắt rau cải với cắt rau muống. Nếu có mã nguồn, đọc `frontend/src/features/cooking/actions.ts`, `variants.ts`, `ingredients.ts`, `scene.ts` và `cutScene.ts` trước. Giữ mã thao tác hiện có để app tiếp tục dùng được. Hãy báo cụ thể các đầu vào còn thiếu, rồi vẫn dựng thử hai clip mẫu với cùng quy ước bên dưới.

## 1. Phong cách và bố cục

- Pixel art 16-bit nguyên bản. Đầu bếp Việt Nam trưởng thành mặc tạp dề kem, áo xanh rêu và khăn đầu xanh. Dùng cùng một khuôn mặt, tỷ lệ tay, bảng màu và góc máy xuyên suốt.
- Khung thử sản xuất **128×80 pixel**, tỷ lệ 8:5, nền bếp ấm giản dị. Khi xuất bản xem thử, phóng **4× hoặc 6× nearest-neighbor**. Cạnh ô pixel phải sắc, tránh blur, anti-aliasing, gradient và chữ cài vào ảnh.
- Máy quay cận tay, dao, nguyên liệu và dụng cụ. Giữ mặt đầu bếp nhìn được ở phía trái, thớt hoặc bếp ở nửa phải. Căn vùng thao tác để dễ đọc ở chiều rộng khoảng 300 điểm trên điện thoại. Dùng đậm nhạt để phân biệt tay, tay cầm và sống lưỡi dao, không chỉ dùng đổi màu.
- Mỗi asset động có layer PNG trong suốt cùng kích thước chuẩn hoặc sprite sheet có tọa độ cắt chính xác, điểm neo và thứ tự che khuất. Nền chỉ xuất một lần theo từng trạm. Ghi vùng pixel và thứ tự xếp lớp trong manifest.
- Tạo asset bằng công cụ dựng có kiểm soát hoặc mã. Có thể dùng AI dựng ảnh tham chiếu phong cách. Khung hình sản xuất phải bám cùng lưới và điểm neo để khi phát không bị nhấp nháy, nhảy góc máy hay đổi hình đầu bếp.

## 2. Tách thao tác khỏi nguyên liệu

Tách ba nhóm dữ liệu.

1. **Chuyển động:** thao tác `chop` có một timeline cho thân người, tay giữ, tay cầm dao, điểm tiếp xúc và sự kiện chuyển từ nguyên liệu nguyên cây sang phần đã cắt.
2. **Vật thể:** `mustard-greens` và `water-spinach` là hai hình độc lập. Mỗi loại có sprite trước khi cắt, phần còn trên thớt và phần đã cắt. Khai báo các điểm neo để đặt vật thể và giữ tay cách lưỡi dao.
3. **Công thức:** ghép tên thao tác và nguyên liệu của bước vào timeline. Ví dụ `chop + mustard-greens` và `chop + water-spinach` phải dùng chung các keyframe tay, dao và camera. Chỉ thay sprite nguyên liệu, phần bị che, mẩu cắt và mô tả.

Làm **cắt rau cải** và **cắt rau muống** trước. Rau cải có bẹ sáng bản to, lá bầu có gân nổi và mẩu lá rộng. Rau muống có cọng tròn dài, lá hẹp nhọn và miếng cọng cắt ngang nhìn thấy phần rỗng. Đặt cạnh nhau trong video để xem hai loại vẫn phân biệt được ở hình đen trắng. Dựng ít nhất 8 tư thế chính và giữ nhịp nhấc dao, hạ dao, chạm thớt, nhấc lại. Kiểm đường dao và vùng tay giữ trên tất cả các khung. Diễn hoạt thao tác an toàn, không minh họa tay đặt trên đường dao.

## 3. Quy mô và kết quả phải xuất

- Kiểm kê đúng **100 mã thao tác** từ repo. Chia lô theo sơ chế, cắt thái, rửa và để ráo, đong nêm, đánh trộn, nấu, trình bày. Giữ riêng các kỹ thuật như cắt khúc, thái sợi, chặt, xào, rắc gia vị, chỉnh lửa nhỏ/vừa/lớn và tắt bếp. Tạo chuyển động và trạng thái kết quả đọc được bằng hình.
- Đợt đầu tạo 2 vật thể rau. Đợt kế chọn thêm các nguyên liệu thực sự có trong danh mục công thức. Mỗi vật thể có bí danh tiếng Việt, hình nguyên, trạng thái sau thao tác áp dụng và ảnh xem trước. Nếu một thao tác không phù hợp với vật thể, ghi rõ tổ hợp bị từ chối.
- Mỗi clip trình diễn trong app dài khoảng **2–4 giây**. Đây là thời lượng hoạt cảnh, không phải thời gian nấu. Nhiệt độ, lượng và số phút lấy nguyên văn từ công thức. Không suy ra các giá trị còn thiếu. Với Reduce Motion, có ảnh đại diện và các khung riêng để bước tay.
- Xuất `actions.json`, `ingredients.json`, `recipes-demo.json`, thư mục PNG tách layer, và ít nhất hai clip mẫu MP4 hoặc WebM cùng GIF xem nhanh. Cung cấp mã render hoặc công cụ ghép để dùng lại mọi clip mà không cần sinh lại ảnh cho mỗi tổ hợp.
- `actions.json` chứa `id`, `labelVi`, `aliasesVi`, `station`, `toolId`, `durationMs`, `timeline`, `allowedIngredientKinds`, `posterFrame` và `instructionTemplateVi`. Mỗi keyframe dùng `atMs`, tọa độ pixel nguyên cho `leftHand`, `rightHand`, `tool` và `ingredientSlot`. Đánh dấu sự kiện `contact` hoặc `ingredientStateChanged` theo thời điểm.
- `ingredients.json` chứa `id`, `nameVi`, `aliasesVi`, `kind`, `states`, `anchors`, `palette` và danh sách file. Dùng mã ASCII ổn định, các file tồn tại và tải được. `recipes-demo.json` có hai công thức mẫu, mỗi công thức ánh xạ một bước cắt tới `{ "actionId": "chop", "ingredientId": "…" }`.

## 4. Nghiệm thu theo đợt

1. Nộp trước hai clip mẫu và bản so sánh 2×4 khung dùng chung timeline. Cho xem PNG ở kích thước hiển thị điện thoại. Nếu hai loại rau chưa nhìn ra bằng hình, sửa sprite rồi mới mở rộng.
2. Chạy script kiểm số lượng mã, đường dẫn tài sản, tọa độ trong khung, thời gian tăng dần, độ trong suốt, ảnh đại diện và khả năng chạy offline. So sánh tự động đường dao giữa hai clip mẫu. Mọi frame phải được căn cùng điểm neo.
3. Mở rộng thành lô 10 thao tác. Với mỗi lô, xuất contact sheet và clip thực, ghi rõ các thao tác hoàn thành, các vật thể đã duyệt và phần còn thiếu. Đánh dấu công việc hoàn thành khi có file ảnh/clip, manifest và kiểm thử đi cùng.
4. Chốt bằng một UI demo hẹp và rộng. Tại **Gợi ý AI → Xem cách nấu**, bước gốc nằm trên clip tự phát một lượt, có xem lại và tạm dừng, nút trước/sau cố định dưới cùng. Bước thiếu dữ liệu hiển thị văn bản gốc. Không hiển thị danh mục kỹ thuật cho người dùng chọn để tìm clip.

Trả về các file thật và hướng dẫn chạy, kèm danh sách giả định. Bắt đầu bằng 2 clip mẫu để duyệt trước khi sản xuất đủ bộ.

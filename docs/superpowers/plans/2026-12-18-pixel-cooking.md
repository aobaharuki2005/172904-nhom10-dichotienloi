# Hướng dẫn nấu ăn bằng nhân vật pixel

Tài liệu đợt đầu. Xem [thiết kế clip tự chọn theo từng bước](2026-12-18-pixel-cooking-clips.md) để biết giao diện và hướng mở rộng hiện tại.

1. Hoàn thiện danh mục 100 thao tác có mã ổn định, trạm, dụng cụ, hướng dẫn và cụm từ tiếng Việt. Dùng 17 nhóm chuyển động nền, thêm khung hình, đạo cụ và hiệu ứng theo thao tác. Kiểm số lượng, nhận diện, màu nguyên liệu và thay đổi khung hình.
2. Dựng trình phát hoạt cảnh trong chi tiết công thức. Dùng nguyên văn bước hiện có, ghép lượng và tên nguyên liệu đã đối chiếu. Bước thiếu hoặc không nhận diện được chỉ hiện văn bản của công thức. Thêm danh mục tra cứu để thử từng thao tác bằng nguyên liệu mẫu. Người dùng bắt đầu chuyển động, có thể dừng hoặc bước từng khung hình.
3. Kiểm từ màn chi tiết công thức và đường vào từ gợi ý AI. Chạy TypeScript, Jest và tạo bản xem trước để đối chiếu hình ảnh. Gemini tiếp tục xếp hạng món từ danh sách ứng viên. Các clip pixel chạy trên thiết bị và dùng dữ liệu công thức hiện có.

Tham khảo [lưới pixel và nội suy](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/image-rendering) và [giảm chuyển động trong React Native](https://reactnative.dev/docs/accessibilityinfo).

## Cách thử

- Trong **Gợi ý bằng AI**, chọn **Xem cách nấu** dưới món. Nút tên món vẫn mở chi tiết công thức. Có thể vào cùng màn qua **Xem hướng dẫn nấu bằng hình** trong chi tiết công thức.
- Chọn **Bước tiếp** để mở kỹ thuật sau, **Phát minh họa** để xem vòng lặp, hoặc **Khung tiếp** để xem chậm. Với bước có nhiều nguyên liệu, chọn tên nguyên liệu để đổi hình và lời hướng dẫn. Thiết bị bật giảm chuyển động dùng nút khung hình.
- **Thư viện 100 thao tác** tìm được theo tên và dụng cụ. Mỗi thao tác có vài nguyên liệu minh họa. Danh mục có 17 chuyển động nền và 83 biến thể, với 100 chuỗi khung hình phân biệt được trên cùng một nguyên liệu.
- Công thức giữ nguyên các số về nhiệt, thời gian và lượng đã nhập. Lượng ghi cạnh tên nguyên liệu là lượng cho cả công thức. Clip là thao tác minh họa và không đặt thời gian hoặc mức nhiệt mới. Bước chưa nhận diện được vẫn có thể đọc, công thức rỗng có thể mở thư viện.
- Môi trường Android local có công thức **Rau củ xào · Demo pixel** trong không gian **Cá nhân** của tài khoản mẫu Hiếu. Kịch bản seed mới có bước nấu cho các công thức mẫu, còn nhóm đã seed chạy theo dữ liệu đang có.

## Mã nguồn và bằng chứng

- `variants.ts` định nghĩa biến thể và cụm nhận diện. `actions.ts` ghép bước công thức với kỹ thuật và đối chiếu tên nguyên liệu. `ingredients.ts` chọn hình và màu. `scene.ts` dựng từng khung trên lưới 64×44, nén các pixel liền màu thành hình chữ nhật. `CookingCoach.tsx` phát cảnh đã dựng trong React Native.
- Jest kiểm 100 mã và chuỗi khung hình, tọa độ pixel, việc thay nguyên liệu, tách bước, ngắt hình minh họa khi thiếu thao tác và nút mở từ gợi ý AI. Android Pixel 7 đã mở công thức demo, sang bước thái hạt lựu và chuyển khung trong hoạt cảnh. Còn xác minh thao tác mới trên iPhone và iPad.

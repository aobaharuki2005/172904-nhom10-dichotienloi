# Bộ dữ liệu hoạt cảnh nấu ăn

Xuất từ cùng renderer mà app dùng ở từng bước công thức. Gói gồm 100 mã thao tác,
104 cặp GIF và PNG xem trước, 12 sprite nguyên liệu nguồn và các lớp trong suốt
của clip cắt rau. GIF phát một lượt. Lượng, thời gian và mức lửa thật vẫn nằm
trong câu hướng dẫn gốc.

## Dựng lại từ mã nguồn

Chạy tại thư mục gốc sau khi cài phụ thuộc frontend bằng `npm ci` trong
`frontend/`. Cần Node và Python 3 với Pillow.

```sh
python3 -m venv output/pixel-dataset-env
output/pixel-dataset-env/bin/python -m pip install Pillow
output/pixel-dataset-env/bin/python frontend/scripts/pixel-dataset/export.py output/pixel-cooking-dataset
```

- `actions.json` chứa ID của app, từ đồng nghĩa tiếng Việt, dụng cụ, các pha,
  thời lượng, số frame và đường dẫn GIF/PNG. Mỗi preview có ID nguyên liệu mẫu
  hoặc `null` nếu thao tác không dùng nguyên liệu. Mẫu diễn giải chuyển động,
  không phải bảng tương thích của mọi thao tác và nguyên liệu.
- `ingredients.json` trỏ đến sprite gốc 8×5, dùng cùng kiểu hình khối ở cảnh
  thông thường. `tools.json` liệt kê tên dụng cụ trong bộ thao tác.
- `leafy-cut-layers.json` chứa thứ tự chồng lớp, tọa độ neo và đường dẫn PNG
  cho từng frame 96×60. Hãy chọn `rau-cai` hoặc `rau-muong`. File của tay
  giữ, tay cắt và dao được dùng chung. Lớp rau và mẩu đã cắt thay theo nguyên liệu.
- `recipe-examples.json` ghi đầu vào và kết quả thật của bộ nhận diện trong
  app, gồm hai bước cắt rau, rắc muối và bật lửa nhỏ.

App dựng trực tiếp bằng `buildCookingScript` và `buildCookingScene`. Gói xuất
dùng để duyệt hoạt cảnh và làm đầu vào cho công cụ đồ họa. Bản vẽ chi tiết có
ở cắt, thái lát và cắt khúc cho hai loại rau, rắc gia vị và chỉnh bốn trạng thái bếp. Các thao tác còn lại dùng phong
cách 64×44 sẵn có. Sprite tách lớp và điểm neo dụng cụ hiện chỉ có ở mẫu cắt
rau, mỗi dụng cụ khác xuất hiện trong các khung hình hoàn chỉnh.

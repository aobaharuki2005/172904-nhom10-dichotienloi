# Ảnh minh họa công thức

Tài sản JPEG 418×418 dùng cho dữ liệu mẫu. Nguồn ảnh gốc, tác giả và giấy phép Wikimedia Commons được ghi trong [photos.json](photos.json). Ảnh nguồn tĩnh
khác với hoạt cảnh theo từng bước nấu.

Để nạp vào cơ sở dữ liệu staging đã có tài khoản demo và danh mục dùng chung,
chạy từ thư mục `frontend`:

```sh
NODE_EXTRA_CA_CERTS="$HOME/.local/share/dicho-dev/vm-stage/dicho-ca.crt" \
EXPO_PUBLIC_API_URL=https://api.dicho.localhost \
node scripts/seed-cooking-content.mjs
```

Script tải ảnh qua API media và URL ký của kho S3, kiểm tra tải xuống, sau đó
gắn ID ảnh vào công thức. Ảnh nguyên liệu dùng bản media sẵn sàng mới nhất
của thực phẩm trong màn Tủ lạnh. Script bỏ qua công thức đã có ảnh và giữ
các công thức mẫu đã tạo trước đó. Với các công thức mẫu chưa có tệp ảnh,
script vẫn tạo công thức và tự tạo thực phẩm/đơn vị còn thiếu trong danh mục
dùng chung bằng khóa ổn định; khi đó giao diện dùng ảnh pixel-art nguyên liệu.

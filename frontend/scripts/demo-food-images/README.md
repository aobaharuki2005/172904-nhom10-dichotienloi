# Ảnh thật cho công thức và nguyên liệu mẫu

Thư mục này chứa ảnh JPEG thật (418×418, cắt giữa bằng `sips`) dùng cho dữ liệu
mẫu của app. Ảnh là ảnh chụp/ảnh món thực tế, khác với hoạt cảnh pixel 128×128
theo từng bước nấu.

- `photos.json` là manifest 278 mục (128 công thức + 150 thực phẩm): mỗi tên
  món/nguyên liệu ánh xạ tới `{ file, source, license?, author?, query?,
  provider?, imageUrl? }`, mỗi mục một tệp JPEG riêng.
- 9 ảnh gốc tạo bằng ImageGen trước đây được giữ nguyên (`source:
  "ImageGen (mẫu gốc)"`): Rau muống, Rau cải, Cà chua, Trứng gà, Thịt ba chỉ,
  Cà rốt, Rau muống xào, Canh rau cải, Trứng xào cà chua.
- Ảnh còn lại được tải từ trang Wikipedia tiếng Việt/tiếng Anh, Wikimedia
  Commons hoặc kết quả tìm kiếm ảnh web (Bing Images) và ghi lại trang nguồn
  trong `source`/`imageUrl`. Ảnh chỉ dùng cho dữ liệu demo; xem giấy phép tại
  trang nguồn trước khi dùng ngoài phạm vi demo. Riêng Bánh tráng dùng ảnh
  `Nems wafer` của David Monniaux trên Wikimedia Commons (CC BY-SA 3.0) vì
  kết quả tìm kiếm web chủ yếu là ảnh bao bì sản phẩm.

## Tìm và tải ảnh

```sh
# 1) Ảnh đại diện bài Wikipedia (vi → en alias → tìm kiếm bài liên quan)
npx -y tsx@4 scripts/fetch-demo-photos.ts

# 2) Bổ sung món còn thiếu / thay ảnh chưa đúng từ tìm kiếm ảnh web
#    Danh sách truy vấn nằm ở scripts/demo-food-images/web-queries.json
npx -y tsx@4 scripts/fetch-web-photos.ts
#    Chỉ tải lại vài món: --only "Tên món 1,Tên món 2" --force
```

Cả hai script bỏ qua tên đã có ảnh trong manifest (trừ khi dùng `--force`),
chuyển ảnh về JPEG vuông 418×418 và ghi manifest ngay sau mỗi ảnh để có thể
chạy tiếp nếu bị gián đoạn. `fetch-web-photos.ts` ưu tiên kết quả có tiêu đề
khớp tên món, rồi mới thử các biến thể truy vấn (`cách làm …`, `… món ngon`).
Một số mục cần ảnh minh họa rõ hơn có thể khai báo `{ "query": …, "allowRaw":
true }` trong `web-queries.json` để nhận kết quả đầu tiên của truy vấn tiếng Anh
(không lọc theo tên tiếng Việt).

## Nạp vào dữ liệu staging

Chạy từ thư mục `frontend` (script đọc trực tiếp `photos.json`):

```sh
NODE_EXTRA_CA_CERTS="$HOME/.local/share/dicho-dev/vm-stage/dicho-ca.crt" \
EXPO_PUBLIC_API_URL=https://api.dicho.localhost \
node scripts/seed-cooking-content.mjs
```

Script tải ảnh qua API media và URL ký của kho S3, kiểm tra tải xuống, sau đó
gắn ID ảnh vào công thức. Ảnh nguyên liệu dùng bản media sẵn sàng mới nhất của
thực phẩm trong màn Tủ lạnh. Mặc định script bỏ qua công thức đã có ảnh và giữ
các công thức mẫu đã tạo trước đó; đặt thêm `DEMO_REFRESH_PHOTOS=1` để thay
ảnh cho cả công thức/thực phẩm đã có (dùng khi cập nhật bộ ảnh mới). Script
tự chờ và thử lại khi API trả 429/5xx (giới hạn 120 yêu cầu/phút cho mỗi tài
khoản); nếu ảnh nguyên liệu đã nạp xong, đặt `DEMO_SKIP_FOODS=1` để chạy tiếp
phần ảnh công thức. Với các
công thức mẫu chưa có tệp ảnh, script vẫn tạo công thức và tự tạo thực phẩm/
đơn vị còn thiếu trong danh mục dùng chung bằng khóa ổn định; khi đó giao diện
dùng ảnh pixel-art nguyên liệu.

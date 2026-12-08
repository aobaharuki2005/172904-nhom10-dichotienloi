# Chạy app trên iPhone thật qua Wi-Fi LAN

iPhone không có `adb reverse`, nên API, S3 và Metro phải truy cập được bằng IP LAN của Mac. Không sửa tệp nào trong `backend/`: S3 mở ra LAN bằng `compose.lan.yaml`, API dùng biến môi trường ghi đè `.env` (`scripts/dev.py` ưu tiên biến môi trường).

```sh
IP=$(ipconfig getifaddr en0)
# backend
cd backend
docker compose -f compose.yaml -f ../frontend/dev/compose.lan.yaml up -d --wait postgres redis s3 mailpit
LISTEN_ADDR=0.0.0.0:58080 S3_PUBLIC_ENDPOINT=http://$IP:59000 make run
# Metro (biến môi trường thắng .env)
cd frontend
EXPO_PUBLIC_API_URL=http://$IP:58080 npm start < /dev/null
```

Mở app trên iPhone; lần đầu iOS hỏi quyền "Mạng cục bộ" thì chọn Cho phép. Mac và iPhone phải cùng mạng Wi-Fi.

Android thật vẫn chạy được với cấu hình này (cùng Wi-Fi), hoặc quay về `adb reverse` và `.env` mặc định.

Build và cài lên iPhone (ký bằng Apple ID trong Xcode > Settings > Accounts):

```sh
npx expo run:ios --device <UDID> --no-bundler
```

Apple ID miễn phí (Personal Team): hồ sơ ký hết hạn sau 7 ngày, phải build cài lại; lần đầu phải tin cậy nhà phát triển trên iPhone ở Cài đặt > Cài đặt chung > VPN & Quản lý thiết bị.

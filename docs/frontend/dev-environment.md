# Môi trường phát triển frontend (máy của Bảo)

Ghi lại mọi thứ đã cài cho pha implement frontend, kèm cách gỡ khi dự án kết thúc. Máy: MacBook Intel (Core i3-8130U, 20 GB RAM), macOS 26.7, Xcode 26.6, Node 24 (nvm). Cập nhật: 29/11/2026.

## Đã cài

| Thành phần | Vị trí | Cách cài | Dùng cho |
|---|---|---|---|
| Go 1.26.11 (darwin-amd64) | `~/.dicho-dev/go` | tarball từ go.dev, kiểm SHA-256 | build và chạy backend |
| Android cmdline-tools 23.0 | `~/Library/Android/sdk/cmdline-tools/latest` | zip từ dl.google.com, kiểm SHA-1 | `sdkmanager`, `avdmanager` |
| System image Android 35 Google Play x86_64, emulator mới | `~/Library/Android/sdk/system-images/android-35`, `…/emulator` | `sdkmanager --install` | dự phòng; hiện test trên máy thật |
| AVD `dicho_pixel` (Pixel 7) | `~/.android/avd/dicho_pixel.*` | `avdmanager create avd` | dự phòng |
| Dự án Expo, `node_modules` | `frontend/node_modules` | `npm install` | app |
| Cache npm của `openapi-typescript`, `expo-doctor` | `~/.npm/_npx` | `npx -y` | sinh kiểu API, chẩn đoán |

Android SDK (`~/Library/Android/sdk`) và Android Studio có sẵn từ trước; chỉ các mục trên là thêm mới.

## Cần bạn chạy (cần mật khẩu admin)

MacPorts 2.12.7 đã có sẵn trên máy. MacPorts không có gói CocoaPods, nên cài Ruby qua MacPorts rồi cài CocoaPods bằng `gem`.

```sh
sudo port selfupdate
sudo port install colima docker docker-compose-plugin ruby34
```

Phần không cần sudo, tôi chạy sau khi bạn cài xong:

```sh
/opt/local/bin/gem3.4 install --user-install cocoapods
colima start --cpu 2 --memory 4 --disk 30
mkdir -p ~/.docker/cli-plugins && ln -sf /opt/local/libexec/docker/cli-plugins/docker-compose ~/.docker/cli-plugins/docker-compose
```

**iOS platform:** Xcode 26.6 trên máy được cài không kèm iOS (`Platforms/` chỉ có macOS, DriverKit; `xcodebuild -downloadPlatform iOS` báo "Could not find platform"). Mở Xcode > Settings > Components > iOS > Get (cần để build cho iPhone thật), rồi Xcode > Settings > Accounts thêm Apple ID để ký app.

Watchman không cài: Metro chạy được mà không cần nó, còn MacPorts phải biên dịch watchman lâu trên máy i3.

## Biến môi trường cho phiên làm việc

Không sửa `~/.zshrc`. Mỗi phiên chạy:

```sh
export PATH="$HOME/.dicho-dev/go/bin:/opt/local/bin:$PATH"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
export PATH="$(/opt/local/bin/ruby3.4 -e 'print Gem.user_dir')/bin:$PATH"   # pod, sau khi cài CocoaPods
```

## Chạy

```sh
# backend (cần Colima đang chạy)
cd backend && make init && make deps && make run
# app
cd frontend && npm install && cp .env.example .env
for p in 8083 58080 59000; do adb reverse tcp:$p tcp:$p; done   # Metro Android 8083 (iOS dùng 8082; 8081 là cổng vận hành của backend), API, S3
npm run android   # máy Android thật cắm USB
npm run ios       # iPhone thật; cần iOS platform trong Xcode và Apple ID ở Xcode > Settings > Accounts
npm test && npm run typecheck
npm run test:integration   # cần backend đang chạy; tạo tài khoản thử trên DB local
```

## Ghi nhận build

- 29/11/2026: `npx expo prebuild -p android` + `./gradlew assembleDebug` thành công (BUILD SUCCESSFUL in 1h 6s, `app-debug.apk` 293 MB). Lần build đầu tải Gradle 9.4.1 và biên dịch C++ của React Native nên mất khoảng 1 giờ trên máy i3; các lần sau dùng cache nhanh hơn nhiều. Chưa cài lên thiết bị.
- iOS: đã build được từ 09/12/2026 (xem mục "Bản dựng iOS 09/12/2026" bên dưới).

- 29/11/2026 (sau khi cài MacPorts): colima 0.10.3, docker 29.10.1, docker-compose-plugin 5.5.1, ruby34 3.4.13; CocoaPods 1.17.0 (`gem3.4 --user-install`); Colima chạy Docker 29.5.2; iOS 26.5 SDK có trong Xcode. Backend `make run` chạy, `/readyz` ok. `npm run test:integration` pass với backend thật.
- Thiết bị Android: Samsung Galaxy J7 Prime (SM-G610F), Android 8.1 (API 27), armeabi-v7a; minSdk của app là 24 nên cài được. Đã cài APK debug và chạy JS bundle (log `Running "main"`); máy cần mở khóa để xem giao diện. Máy 32-bit đời cũ nên chậm; khi build lại có thể chỉ build một ABI: `npx expo run:android --port 8082 -- -PreactNativeArchitectures=armeabi-v7a` (chưa thử).
- **Bản dựng lại 30/11/2026 (K5):** thêm `expo-file-system ~58.0.15` và `expo-sharing ~58.0.24` (xuất báo cáo UC22) cần build native lại: `npx expo prebuild` rồi `ORG_GRADLE_PROJECT_reactNativeArchitectures=armeabi-v7a npx expo run:android --no-bundler` (11 phút 43 giây, cài lên SM-G610F). Mở app bằng `adb shell am start -a android.intent.action.VIEW -d "dichothongminh://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8082"` khi Metro chạy cổng 8082. Gỡ: không có thành phần mới ngoài `node_modules` và `frontend/android`.
- iPhone: đã cắm từ 09/12/2026 (xem mục iOS bên dưới).

- 29/11/2026: sau khi thêm `expo-image-picker` và `expo-camera`, build lại bằng `npx expo prebuild -p android --no-install` rồi `ORG_GRADLE_PROJECT_reactNativeArchitectures=armeabi-v7a npx expo run:android --port 8082 < /dev/null` (biến môi trường thay cho cú pháp `-- -P…`, `expo run:android` không nhận `--`): BUILD SUCCESSFUL in 13m 19s, cài tự động lên SM-G610F; prebuild xóa và sinh lại `android/` (thư mục này bị gitignore). Thao tác máy bằng `adb shell input tap/text/keyevent` và `screencap`; bộ chọn ảnh hệ thống hiện cả ảnh cá nhân trong máy nên chỉ đẩy ảnh thử vào `/sdcard/DCIM` rồi xóa sau khi thử.
- **Bản dựng iOS 09/12/2026 (iPhone 11 "Aoba Haruki", iOS 26.7.3, UDID CoreDevice `7D359EBC-0E2B-5378-87AA-D4F3DF5B61E4`):**
  - Điều kiện: Developer Mode bật; Xcode > Settings > Accounts có Apple ID miễn phí (Personal Team, hồ sơ ký hết hạn sau 7 ngày, khi đó build và cài lại); chọn Team ở Signing & Capabilities của target `DJichotienloi` (ghi `DEVELOPMENT_TEAM` vào `frontend/ios`, thư mục này bị gitignore); iPhone phải Tin cậy hồ sơ nhà phát triển ở Cài đặt > Cài đặt chung > VPN & Quản lý thiết bị.
  - Lệnh: `npx expo prebuild -p ios < /dev/null` (16 phút trên máy i3, gồm `pod install`), rồi `EXPO_PUBLIC_API_URL=http://<IP Mac>:58080 npx expo run:ios --device "Aoba Haruki" --port 8082 < /dev/null`. `--port` và `--no-bundler` không dùng chung được. PATH cần Ruby/CocoaPods như mục "Biến môi trường".
  - **Lỗi gặp và cách xử lý:** build Debug lỗi hai lần ở `CompileAssetCatalogVariant` (actool thoát mã 255 không in lỗi) và các script `[CP] Copy XCFrameworks`/`[RNDeps]`; Xcode báo thiếu `com.apple.platform.iphonesimulator` vì `Platforms/` không có `iPhoneSimulator.platform` (`xcrun --sdk iphonesimulator` báo không tìm thấy SDK; `xcodebuild -downloadPlatform iOS` báo "Could not find platform"). Người thực hiện cài lại `iPhoneSimulator.platform` trong Xcode (Settings > Components, có thêm runtime iOS 26.4.1 bên cạnh 26.5); sau đó build, cài thành công. Nguyên nhân gốc được suy ra từ cảnh báo của Xcode, chưa tách riêng để chứng minh.
  - Cài xong nhưng `devicectl ... process launch` báo lỗi Security cho tới khi tin cậy hồ sơ trên iPhone; sau đó mở app bình thường và kết nối Metro `192.168.1.220:8082`.
  - Mạng LAN: `frontend/dev/compose.lan.yaml` (S3 nghe 0.0.0.0) và `frontend/dev/README.md`; API chạy bằng `LISTEN_ADDR=0.0.0.0:58080 S3_PUBLIC_ENDPOINT=http://<IP Mac>:59000 make run`. Firewall macOS đang tắt. Gỡ: xóa `frontend/ios`, `frontend/dev`, `~/Library/Developer/Xcode/DerivedData/DJichotienloi-*`, gỡ app trên iPhone và hồ sơ nhà phát triển.
- Metro: chạy `npm start < /dev/null` (hoặc nohup) và **không đặt `CI=1`**: CI mode tắt reload nên thiết bị chạy bản cũ dù đã sửa tệp. Sau khi thêm/đổi route, khởi động lại Metro để sinh `.expo/types/router.d.ts`.
- adb nhập chữ: `adb shell input text` chỉ nhận ASCII; Enter = `keyevent 66`.

## Môi trường staging trên Lima VM (17/12/2026)

Stack staging nội bộ chạy trên VM Lima `dicho-stage` để kiểm chứng app với API HTTPS thật (không còn gọi loopback HTTP từ simulator):

- Hạ tầng: Consul 2.1.1 (ACL, service discovery + KV secret/TLS), Nomad 2.1.1 (ACL, chạy `dicho-api`, `dicho-worker`, batch `dicho-migrate`, `dicho-traefik` bằng `raw_exec` tài khoản `dicho`), Traefik 3.6.25 (`127.0.0.1:80/443`). PostgreSQL/Redis/SeaweedFS/Mailpit vẫn là container rootless Docker Compose, giữ nguyên volume dữ liệu mẫu; container compose `app` đã bỏ.
- Endpoint nội bộ (Lima forward 80/443 về host, `*.dicho.localhost` → `127.0.0.1`): `https://api.dicho.localhost`, `https://files.dicho.localhost`, `https://traefik.dicho.localhost`, `https://consul.dicho.localhost`, `https://mail.dicho.localhost` (dashboard/UI dùng basic auth). CA công khai ở `~/.local/share/dicho-dev/vm-stage/dicho-ca.crt`, đã thêm vào keychain hai simulator qua `xcrun simctl keychain <udid> add-root-cert`.
- Gemini: `AI_PROVIDER=gemini`, `GEMINI_MODEL=gemini-3.1-flash-lite`, key file lấy từ Consul KV `dicho/runtime/gemini_api_key` (không lưu trong repo/log).
- Triển khai/kiểm chứng lại từ host: `cd backend/deploy/staging && ./deploy.sh`; runbook chi tiết và lệnh gỡ ở [backend/deploy/staging/README.md](../../backend/deploy/staging/README.md).
- Đã kiểm chứng trên simulator iOS 27.3 (iPhone 18 Pro, iPad mini A20 Pro) với dev build chỉ Metro 8086 (`EXPO_PUBLIC_API_URL=https://api.dicho.localhost`): đăng nhập/đăng xuất, chọn không gian, Trang chủ, Mua sắm, Gợi ý món ăn, Gợi ý AI (Gemini trả `Trứng xào cà chua`, `Canh chua cá lóc`), trang Quản trị và Nhật ký quản trị trên iPad. Chi tiết ở `frontend/.agents/LOGGING.md` và `TESTER.md`.
- Gỡ khi kết thúc: `limactl stop dicho-stage && limactl delete dicho-stage` (xoá cả volume Docker dữ liệu mẫu của VM staging), xoá CA khỏi keychain simulator nếu cần, và `rm -rf ~/.local/share/dicho-dev/vm-stage`.

## Gỡ bỏ khi kết thúc dự án

Chạy theo thứ tự; mỗi lệnh chỉ xóa phần đã liệt kê ở trên.

```sh
# 1. Dữ liệu Docker của backend (xóa volume PostgreSQL/S3 local) rồi máy ảo Colima
cd backend && docker compose --profile app down -v
colima stop && colima delete -f
rm -rf ~/.colima ~/.lima ~/.docker/cli-plugins/docker-compose

# 2. Gói MacPorts đã cài cho dự án (giữ lại MacPorts và các gói có từ trước)
sudo port uninstall --follow-dependencies colima docker docker-compose-plugin ruby34
sudo port reclaim

# 3. CocoaPods và cache
rm -rf ~/.gem/ruby/3.4.0 ~/.cocoapods ~/Library/Caches/CocoaPods

# 4. Go
rm -rf ~/.dicho-dev ~/go/pkg/mod ~/Library/Caches/go-build    # ~/go chỉ xóa nếu không dùng Go cho việc khác

# 5. Android (giữ Android Studio và SDK có từ trước)
rm -rf ~/.android/avd/dicho_pixel.avd ~/.android/avd/dicho_pixel.ini
rm -rf ~/Library/Android/sdk/system-images/android-35 ~/Library/Android/sdk/cmdline-tools/latest
rm -rf ~/.gradle/caches                                         # cache Gradle của bản build Android

# 6. iOS platform/simulator runtime nếu đã tải: Xcode > Settings > Components > xóa iOS
xcrun simctl runtime list && xcrun simctl runtime delete all

# 7. Dự án và cache npm
rm -rf frontend/node_modules frontend/android frontend/ios ~/.npm/_npx

# 8. Trên thiết bị: gỡ app "Đi chợ thông minh"; tắt USB debugging (Android); iPhone: Cài đặt > Cài đặt chung > VPN & Quản lý thiết bị > xóa hồ sơ nhà phát triển
```

## Mac Apple Silicon · VM và Simulator (17/12/2026)

Phiên demo dùng Xcode 27.3, runtime iOS/iPadOS 27.3, iPhone 18 Pro và iPad mini. Backend được dựng trên Lima `dicho-stage` với Ubuntu ARM64. Cấu hình VM và cách vận hành staging HTTPS hiện tại nằm trong [runbook staging](../../backend/deploy/staging/README.md). Nhật ký kiểm trên hai Simulator lưu trong [LOGGING.md](../../frontend/.agents/LOGGING.md).

- Cài Xcode bằng `sudo mas get 497799835` sau khi cài `mas` qua Homebrew. Chọn Xcode bằng `sudo xcode-select --switch /Applications/Xcode.app/Contents/Developer`, đọc và xác nhận license trong Terminal, chạy `sudo xcodebuild -runFirstLaunch` và `xcodebuild -downloadPlatform iOS`.
- Mở giao diện thiết bị qua `open -a /Applications/Xcode.app/Contents/Applications/DeviceHub.app`. Liệt kê thiết bị bằng `xcrun simctl list devices available`.
- Với bản debug dùng Metro, giữ cấu hình ký mặc định của Xcode cho Simulator. Tắt code signing làm SecureStore thiếu entitlement và có thể khiến app kẹt ở lúc đọc phiên. Khi mở từ terminal có thể truyền `--initialUrl http://127.0.0.1:8086/` cho `xcrun simctl launch` sau bundle ID để nạp Metro trực tiếp.
- Bản Docker demo ban đầu dùng API `127.0.0.1:58180` và Mailpit `127.0.0.1:58125`. Đã nạp dữ liệu mẫu, thử đăng nhập, đọc danh sách mua sắm và API nhật ký admin. Sau đó dự án chuyển sang địa chỉ HTTPS theo runbook staging.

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
npm run android   # máy Android thật cắm USB; trước đó: adb reverse tcp:58080 tcp:58080 && adb reverse tcp:59000 tcp:59000
npm run ios       # iPhone thật; cần iOS platform trong Xcode và Apple ID ở Xcode > Settings > Accounts
npm test && npm run typecheck
```

## Ghi nhận build

- 29/11/2026: `npx expo prebuild -p android` + `./gradlew assembleDebug` thành công (BUILD SUCCESSFUL in 1h 6s, `app-debug.apk` 293 MB). Lần build đầu tải Gradle 9.4.1 và biên dịch C++ của React Native nên mất khoảng 1 giờ trên máy i3; các lần sau dùng cache nhanh hơn nhiều. Chưa cài lên thiết bị.
- iOS chưa build được: thiếu iOS platform trong Xcode (xem trên).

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

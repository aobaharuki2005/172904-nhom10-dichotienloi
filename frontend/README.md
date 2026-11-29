# Frontend Đi chợ thông minh

App Expo SDK 58 (React Native 0.88, Expo Router, TypeScript) cho Android và iOS, chạy dưới dạng dev build. Giao diện theo hi-fi Figma; dữ liệu theo `../backend/api/openapi.json`. Hợp đồng API xem `../docs/FE-HANDOFF.md`; cài môi trường và gỡ bỏ xem `../docs/frontend/dev-environment.md`.

## Chạy

```sh
npm install
cp .env.example .env          # EXPO_PUBLIC_API_URL trỏ tới backend mà thiết bị truy cập được
npm run android               # build và cài dev client lên máy Android đang cắm
npm run ios                   # build và cài lên iPhone (cần iOS platform và Apple ID trong Xcode)
npm start                     # chỉ chạy Metro khi dev client đã cài
npm test
npm run typecheck
npm run seed                  # nạp dữ liệu mẫu vào backend local (cần backend + Mailpit đang chạy)
npm run gen:api               # sinh lại src/api/schema.d.ts khi openapi.json đổi
```

## Cấu trúc

- `src/app/`: route Expo Router; mỗi tệp là một màn, `_layout.tsx` là navigator. Không đặt code khác ở đây.
- `src/api/`: HTTP client chung (`client.ts`), lỗi (`errors.ts`), phiên và deviceId trong SecureStore (`session.ts`), kiểu sinh từ OpenAPI (`schema.d.ts`, không sửa tay).
- `src/theme/`: token màu từ Figma.

## Quy ước gọi API

- Dùng `api` từ `@/api`, truyền đường dẫn sau `/it4788/v1`. Client tự gắn `X-App-Version`, `Authorization`, refresh một lần khi 401 rồi thử lại.
- Thao tác ghi: tạo `newIdempotencyKey()` một lần cho mỗi hành động của người dùng và dùng lại khi thử lại. Route có `version` truyền `ifMatch`.
- Lỗi luôn là `ApiError`: `isOffline` → MSG33 (toast + Thử lại); `isConflict` (409) → MSG35, đọc lại dữ liệu; còn lại dùng `code`, giữ `traceId` khi báo lỗi.
- Kiểu dữ liệu lấy từ `Schemas['Tên']`. Không hiển thị trường API không trả.
- Quản trị viên nhận diện bằng `useSessionStore((s) => s.role)` (đọc claim `role` của access token).

## Dữ liệu mẫu (`npm run seed`)

Tạo qua API thật (OTP lấy từ Mailpit), mật khẩu mọi tài khoản `MatKhau123`: hieu@ (trưởng nhóm), duc@, manh@, admin@ (quản trị viên, cấp bằng `scripts/make-admin.sh`), quan@ (bị khóa), cùng đơn vị bó/bìa/hộp/quả, 15 thực phẩm dùng chung, "Nhóm Gia đình" (3 thành viên), 9 lô tủ lạnh, 3 danh sách mua, 4 công thức và lịch hôm nay. Chạy lại an toàn.
Khác mẫu AGENTS.md: ngày tính theo hôm nay (giữ khoảng cách ngày); lô không có giá (API nhập lô không nhận giá); "Bánh mì" là công thức một nguyên liệu vì backend không cho nấu món không có công thức; Lan không nạp sẵn. Login bị giới hạn tần suất (429), script tự chờ và thử lại.

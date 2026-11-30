# Kiểm thử tương tác hỏi–đáp (dev)

Bộ script cho phương pháp mô tả ở `frontend/AGENTS.md` mục "Phương pháp kiểm thử tương tác hỏi–đáp". Dùng khi cần **điện thoại thật + một "thiết bị B" giả lập bằng API** (xung đột 409, dữ liệu cũ trên màn, đã nấu ở thiết bị khác). Chỉ dùng trên backend local, **không** chạy với dữ liệu thật.

Yêu cầu: backend chạy (`localhost:58080`), đã `npm run seed`, Metro chạy (`npx expo start --dev-client --port 8082 < /dev/null`), điện thoại Android cắm USB. Biến môi trường tùy chọn: `EXPO_PUBLIC_API_URL`, `TEST_EMAIL` (mặc định `hieu@example.com`), `TEST_PASSWORD` (`MatKhau123`), `INTERACTIVE_CTX` (tệp ngữ cảnh).

| Tệp | Việc |
|---|---|
| `lib.mjs` | đăng nhập, gọi API (ghi tự gắn `Idempotency-Key`), ngày VN, tìm thực phẩm/đơn vị, đọc/ghi `.ctx.json` |
| `sandbox.mjs <kịch bản>` | dựng dữ liệu trong không gian **Cá nhân** (kịch bản `cook`: lô cà chua 1 kg + trứng 4 quả, công thức "Thử tương tác", hai món Dự kiến X (sáng) và Y (trưa) hôm nay) |
| `deviceB.mjs` | thao tác của "thiết bị B": `cook <X\|Y\|mã>`, `consume <tomato\|eggs\|mã lô> <lượng> [kg\|qua]`, `status` |
| `cleanup.mjs` | tiêu hết lô Cá nhân, xóa món Dự kiến và công thức bắt đầu bằng "Thử" (món Đã nấu không xóa được) |
| `adb.sh` | `setup`, `open "<route>"`, `shot`, `tap`, `swipe`, `back` (tự thêm adb vào PATH) |

## Ví dụ: E04 và E03 của UC19 (đã chạy thật 30/11/2026)

```sh
cd frontend
./scripts/interactive/adb.sh setup
node scripts/interactive/sandbox.mjs cook                      # in id món X, Y
# Trên điện thoại: chọn không gian "Cá nhân"
./scripts/interactive/adb.sh open "cook?mealId=<X>"
./scripts/interactive/adb.sh shot                              # xem màn xem trước
node scripts/interactive/deviceB.mjs cook X                    # B nấu trước → người thực hiện bấm Xác nhận → mong đợi toast E04, tủ không trừ lần hai
./scripts/interactive/adb.sh open "cook?mealId=<Y>"
node scripts/interactive/deviceB.mjs consume tomato 0.45 kg    # B dùng bớt lô → bấm Xác nhận → mong đợi hộp thoại "Dữ liệu đã thay đổi", bảng tải lại có "Thiếu 450 g"
node scripts/interactive/deviceB.mjs status                    # đối chiếu trạng thái backend
node scripts/interactive/cleanup.mjs
```

Agent hỏi người thực hiện bằng `AskUserQuestion` sau mỗi bước ("bấm Xác nhận rồi cho biết điều xảy ra", các lựa chọn là các kết quả có thể xảy ra) rồi đối chiếu bằng `deviceB.mjs status`. Thêm kịch bản mới: viết hàm dựng dữ liệu trong `sandbox.mjs` và lưu id vào ngữ cảnh.

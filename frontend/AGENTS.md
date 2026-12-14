This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

Nội dung hướng dẫn cho agent được tách thành bốn tệp trong `.agents/`. **Đọc `.agents/RULES.md` trước khi làm bất cứ việc gì.**

| Tệp | Nội dung |
|---|---|
| [.agents/RULES.md](.agents/RULES.md) | Quy tắc, quy trình, phương pháp làm việc (Expo, dựng màn từ Figma, kiểm thử hỏi–đáp, multi-agent, khởi động phiên) |
| [.agents/TESTER.md](.agents/TESTER.md) | Hạng mục đã dựng nhưng chưa kiểm trên máy, dành cho tester |
| [.agents/RESULT.md](.agents/RESULT.md) | Kết quả ngắn và bước kế tiếp của từng pha |
| [.agents/LOGGING.md](.agents/LOGGING.md) | Nhật kí chi tiết các phiên (kế hoạch, phát hiện backend, lệch hi-fi, lỗi đã sửa) |

Quy ước chung của dự án (nguồn chuẩn: đặc tả > backend > hi-fi Figma; phạm vi UC; Git) ở `../AGENTS.md`; môi trường máy và cách gỡ ở `../docs/frontend/dev-environment.md`.

Cuối mỗi pha: cập nhật `RESULT.md` và `LOGGING.md`, thêm phần chưa kiểm vào `TESTER.md`, rồi commit local trực tiếp trên nhánh `baocao`.

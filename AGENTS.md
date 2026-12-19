# AGENTS.md – Ghi chú dự án Đi chợ thông minh (nhóm 7)

Tệp này giữ quy ước quy trình, kết quả và lưu ý để các phiên sau (đặc biệt implement frontend và testing) tiếp tục nhất quán. Chi tiết từng vòng làm việc cũ đã được lược bỏ; xem lịch sử Git nếu cần. Cập nhật lần cuối: 20/12/2026 (phạm vi AI, báo cáo đối chiếu mã).

- Người thực hiện: Trần Gia Bảo. Agent: Claude Code.
- Thành viên và phần phụ trách hi-fi: Hiếu (UC08–UC10, UC15–UC19), Bảo (UC11–UC14, UC20–UC22), Mạnh (UC01–UC07, UC23–UC25).

## Nguyên tắc cốt lõi

- Không tự ý quyết định khi gặp vấn đề mở, mâu thuẫn hoặc nhập nhằng: hỏi người thực hiện xác nhận (tối đa 4 câu mỗi lượt, kèm phương án khuyến nghị). Việc thông thường có mặc định hợp lý thì cứ làm và nêu lại trong báo cáo.
- Không đánh dấu pass/done cho test chưa chạy, test bị skip hoặc dịch vụ thật mới chỉ được fake. Báo cáo ghi rõ lệnh, kết quả, giới hạn.
- Comment code hạn chế, chỉ câu ngắn về vai trò function khi cần.
- Không tự biên dịch LaTeX khi không được yêu cầu (người dùng tự compile; xem memory).

## Nguồn chuẩn và thứ tự ưu tiên

Từ 28/11/2026 đặc tả và backend đã chốt, cố định:
1. Đặc tả báo cáo LaTeX: chương 2, 3, Phụ lục B, C (thông điệp MSG), F.
2. Backend đã hiện thực: `backend/api/openapi.json`, `backend/internal/modules`.
3. Hi-fi trên Figma (bản chuẩn của giao diện; lo-fi chỉ là mốc lịch sử).

Quy tắc: backend quyết định dữ liệu nào hiển thị được (UI không hiển thị trường API không trả); đặc tả quyết định luồng và câu chữ. **Không sửa báo cáo LaTeX** để khớp hi-fi; mâu thuẫn xử lý bằng cách sửa hi-fi hoặc ghi vào mục "Lưu ý khi implement". Khi mâu thuẫn mới xuất hiện: liệt kê, hỏi, áp dụng phương án được chọn, ghi lại.

## Phạm vi sản phẩm (đã chốt)

- **25 use case (UC01–UC25)**, bỏ hẳn mã chức năng CN và nhóm NV (chương 1 vẫn dùng NV, MR). Macro LaTeX: `\uc{}`, `\br{}`, `\msg{}`, `\nfr{}`.
- Tầng 1 (ưu tiên, đặc tả và kiểm thử đầy đủ): UC04, UC06, UC10, UC11, UC18, UC19, UC21, UC22. Tầng 2 (chỉ luồng chính + biến thể): UC01, UC02, UC05, UC07, UC08, UC09, UC12, UC13, UC14, UC15, UC16, UC17. Tầng 3 (tối giản, không đặc tả luồng): UC03, UC20, UC23, UC24, UC25.
- Tên UC: UC01 Đăng ký và xác thực; UC02 Đăng nhập và đăng xuất; UC03 Đặt lại và đổi mật khẩu; UC04 Hồ sơ và thiết lập nhắc nhở; UC05 Tạo nhóm và xem thành viên; UC06 Mời và tham gia nhóm bằng mã mời; UC07 Rời nhóm, xóa thành viên, chuyển quyền; UC08 Quản lý danh sách và mặt hàng mua sắm; UC09 Đánh dấu đã mua; UC10 Bổ sung nguyên liệu thiếu; UC11 Nhập thực phẩm vào tủ lạnh; UC12 Xem và lọc tủ lạnh; UC13 Điều chỉnh lô thực phẩm; UC14 Nhắc thực phẩm sắp hết hạn; UC15 Quản lý công thức; UC16 Xem công thức và đối chiếu nguyên liệu; UC17 Quản lý lịch bữa ăn; UC18 Gợi ý món từ thực phẩm sẵn có; UC19 Xác nhận đã nấu; UC20 Tìm kiếm và lọc; UC21 Báo cáo mua sắm, tiêu thụ, lãng phí; UC22 Xuất báo cáo; UC23 Danh mục dùng chung; UC24 Quản lý tài khoản người dùng; UC25 Cấu hình tham số hệ thống.
- Tác nhân: Người dùng, Quản trị viên (độc lập, không kế thừa Người dùng – BR23), phụ: Bộ lập lịch, Dịch vụ thông báo đẩy, Dịch vụ thư điện tử. Quan hệ `extend`: UC11→UC09, UC18→UC17, UC22→UC21; không có `include`.
- **Ngoài phạm vi / định hướng phát triển:** hoạt động ngoại tuyến và đồng bộ thời gian thực (MR10, NFR10, NFR11); quét mã vạch thực phẩm và Open Food Facts (MR04, thực phẩm luôn nhập tay); nhận diện thực phẩm bằng hình ảnh. **Gợi ý món bằng AI (AI01, AI02) là tùy chọn mở rộng của UC18, đã hiện thực** (cập nhật 20/12/2026): backend `mealai` (OpenAI hoặc Gemini, bảng `ai_jobs`, `ai_daily_quotas`), app có nút "Gợi ý bằng AI" kèm hộp thoại đồng ý gửi dữ liệu; nhánh thành công đã kiểm bằng Gemini trên staging/iOS simulator ngày 17/12, chưa kiểm trên thiết bị thật. **Hướng dẫn nấu bằng hình pixel** (`frontend/src/features/cooking`, chạy trên máy, không gọi AI) là phần mở rộng ngoài 25 UC, gắn UC16/UC18/UC19. Các mã MSG23 và API P08 bị bỏ trống, không đánh số lại.
- Quét **QR mời nhóm** (UC06) vẫn thuộc phạm vi (khác quét mã vạch).
- Rời nhóm (UC07): thành viên thường rời được; trưởng nhóm duy nhất thì giải tán nhóm; trưởng nhóm còn thành viên khác phải chuyển quyền trước (MSG24). Phân công người mua vẫn gửi thông báo đẩy.
- Quy ước đặc tả: mỗi UC một bảng `ucspec` (nhãn `tab:UCxx`); thao tác thành phần là biến thể A, B, C; bước biến thể B trở đi có tiền tố chữ (`B3a`, `C2a`). Tầng 1 ở `chapters/c2/pr-*.tex`; tầng 2–3 ở Phụ lục B (`backmatter/pl/b-dac-ta-bo-sung.tex`).

## Quy trình làm việc

- Báo cáo: `./run.sh --tectonic`; slide: `bash build-slides.sh` (chưa có `latexmk`). Sơ đồ: sửa `diagrams/*.puml`, rồi `plantuml -tpng -o ../figures/diagrams <tệp>.puml` trong `diagrams/`; PNG được commit. `sed -i` trên macOS lỗi với đường dẫn dài, dùng Python để sửa hàng loạt. Báo cáo viết tiếng Việt.
- Tồn đọng LaTeX (không sửa nay): ngoại lệ/real-time vẫn còn thiết kế chi tiết ở chương 3 nhưng chỉ đánh dấu "định hướng phát triển"; sơ đồ chương 2 (c2-04, 06, 08, 09, 11, 12, 15, 16) chưa rà sau khi gộp UC; chương 5, 6 và kết luận đã viết 16/12/2026 (cờ `\showpending` trong `main.tex` bật; chưa biên dịch thử, người dùng tự compile); slide chỉ biên dịch chương 3.
- **Backend** (`backend/`, quy trình từ 09/11/2026): đọc `docs/superpowers/plans/2026-11-09-backend.md` và `docs/backend/PROGRESS.md` trước khi tiếp tục; kiểm tra Git để không làm lại tính năng đã commit. Skill coding (obra/superpowers) ở `~/.codex/skills/{writing-plans,test-driven-development,verification-before-completion}/SKILL.md`. Mỗi tính năng: test thất bại trước, code, chạy unit và tích hợp, review, cập nhật báo cáo/checklist, commit với trailer `Feature-ID: Fxx`. Không sửa migration đã commit; nâng cấp bằng migration số mới. Tham chiếu ADR trong plan khi đặc tả mâu thuẫn.
- **Git:** mỗi phần đã verify phải commit và push ngay lên GitLab (nhánh tính năng, ví dụ `baocao-phucnn`), rồi merge và push nhánh chính; xác minh `origin/HEAD` trước khi merge (hiện là `baocao`); không force push; root thực hiện Git tuần tự khi có nhiều agent; dùng worktree riêng nếu working tree còn việc dở. Clone SSH mới phải kế thừa `core.sshCommand` hiện có (ProxyCommand Cloudflare).
- **Bàn giao frontend:** `docs/FE-HANDOFF.md` (hợp đồng API đã kiểm chứng). Mã nguồn ở `frontend/` (làm trực tiếp trên nhánh `baocao` từ 15/12/2026), xem `frontend/README.md`; môi trường máy và cách gỡ ở `docs/frontend/dev-environment.md`.
- **Frontend (pha implement, chốt 29/11/2026):**
  - Khung: Expo + dev build (expo-dev-client, Expo Router), TypeScript, build Xcode/Gradle local. Mặc định: kiểu sinh từ `openapi.json` (`openapi-typescript`), TanStack Query, Zustand (phiên, không gian đang chọn), kiểm tra biểu mẫu tự viết (react-hook-form, zod chưa dùng), secure storage cho token, font Inter, icon SVG xuất từ Figma, chỉ giao diện sáng, chỉ tiếng Việt (backend có `locale: en` nhưng hi-fi không có), Jest + RNTL, fetch giả tiêm vào cho test client (MSW chưa dùng).
  - Cách làm việc: **multi-agent (thử nghiệm, có thể đổi hoặc bỏ)**, model phiên là Orchestrator, Worker (Haiku) làm tác vụ cụ thể rồi trả kết quả để Orchestrator kiểm tra; quy tắc đầy đủ ở `frontend/AGENTS.md`.
  - Phạm vi: cả 25 UC theo thứ tự K1→K7 của FE-HANDOFF; tầng 1 test đầy đủ, tầng 2–3 test luồng chính.
  - Môi trường: cài trên máy này (Intel i3, không Homebrew; dùng **MacPorts** cho Colima/Docker/Ruby, CocoaPods qua `gem`, Go tarball ở `~/.dicho-dev`, không watchman); mọi bước cài và **gỡ bỏ** ghi ở `docs/frontend/dev-environment.md`, cập nhật mỗi khi cài thêm. Test trên **iPhone thật và máy Android thật** (không dùng simulator/emulator).
  - Test dữ liệu: tài khoản quản trị tạo bằng script SQL chỉ cho dev trong `frontend/scripts/` (đổi `system_role` trên DB local, không sửa backend/migration); dữ liệu mẫu nạp bằng script gọi API thật, giữ khoảng cách ngày như mẫu nhưng tính theo ngày hiện tại.
  - Kỹ thuật đã chốt khi dựng khung: Expo SDK 58.1 (RN 0.88, React 19.3, TS 6); `react-dom` khóa theo React của Expo; `openapi-typescript@7.13.0` chạy qua `npx` (`npm run gen:api`) vì chỉ hỗ trợ TS 5; TS 6 cần `types: ["jest"]` trong tsconfig; app id `com.nhom7.dichothongminh`, scheme `dichothongminh`. Test client HTTP dùng fetch giả tiêm vào, chưa dùng MSW.
  - Màn đã dựng (29/11/2026): UC02 · A1 Màn chào (tên ứng dụng theo hi-fi là "Đi chợ tiện lợi"; khẩu hiệu còn "chờ chốt"); UC02 · A2 Đăng nhập kèm E01 (MSG05, mã 3003), E02 (MSG06, mã 3004, nút tắt tới khi đổi email), E03b (MSG34, mã 3009, backend tự gửi lại OTP), mất kết nối (MSG33); UC03 A1/A2 đặt lại mật khẩu qua OTP và B1 đổi mật khẩu đã dựng, test 17 suites/130 tests và luồng chính reset/đổi đã chạy trên Android thật; khung điều hướng (App Header, thanh tab 5 mục, bộ chọn không gian, Trang chủ A3 với thẻ sắp hết hạn); các tab khác vẫn là màn giữ chỗ. Lint chưa chạy do frontend chưa có cấu hình ESLint; iOS và một số biến thể UC03 chưa kiểm tra. Dữ liệu mẫu: `npm run seed` (xem `frontend/README.md`).
  - Quyết định đăng nhập (người thực hiện chốt 29/11/2026): **cả Android và iOS** đều có ô "Ghi nhớ đăng nhập" (mặc định bật; tắt thì phiên chỉ ở bộ nhớ, không lưu SecureStore), nút Đăng nhập có trạng thái đang tải, nút hiện/ẩn mật khẩu (thay biểu tượng khóa). Đã sửa ghi chú hi-fi UC02 · A2 cho khớp (màn hi-fi chưa vẽ ba phần tử này).
  - "Không gian gần nhất": backend chỉ đặt `lastSpaceId` lúc đăng ký (không gian cá nhân), không có API đổi → app nhớ lựa chọn gần nhất trên máy theo từng tài khoản (SecureStore `dicho.space.<userId>`), rơi về `lastSpaceId`, rồi nhóm đầu tiên.
  - UC02 · B Đăng xuất đã dựng (menu avatar B1, hộp thoại MSG19 B2, gọi A06; mất kết nối vẫn xóa phiên trên máy, 4a); mục Đổi mật khẩu trong menu đã nối UC03; Hồ sơ/Cài đặt/Thống kê chưa nối. Hủy đăng ký thiết bị (A15) bổ sung khi bật FCM.
  - UC01 Đăng ký và xác thực (29/11/2026): màn 01 Tạo tài khoản, 02 Nhập mã (6 ô, tự gửi khi đủ, đếm ngược 5 phút, Gửi lại mã mờ 60 giây), 03 Trang chủ cá nhân; ngoại lệ E01 (MSG03, mã 4003, kèm nút "Đăng nhập bằng email này"), E02 (mã sai, MSG04), E03 (hết hạn hoặc sai đủ 5 lần). Lưu ý khi implement: (1) backend trả cùng mã 3006 cho mã sai, hết hạn, đã dùng, quá 5 lần và **không trả thời điểm hết hạn** → app tự đếm 5 phút/60 giây từ lúc gửi và đếm 5 lần sai cục bộ để phân biệt E02/E03; (2) kiểm tra BR01 phía máy khách trước khi gọi API, lỗi từng ô theo mẫu MSG02 ("{Tên trường} không hợp lệ: {yêu cầu}.") vì hi-fi không vẽ; nút Tạo tài khoản tắt tới khi đủ 4 ô và chọn điều khoản (không vẽ trong hi-fi); (3) 429/4290 khi đăng ký hoặc gửi lại hiện MSG30 ("Vui lòng chờ {n} giây…", n từ Retry-After, mặc định 60), mã 4290 dùng chung cho giới hạn tần suất nên không phân biệt được "gửi quá sớm" với giới hạn chung; (4) đăng ký lại email đang Chờ xác thực chỉ gửi lại OTP, không đổi mật khẩu đã đặt lần đầu (backend, BR04); (5) UC01 không có nút hiện/ẩn mật khẩu (hi-fi không vẽ; quyết định hiện/ẩn chỉ áp dụng cho đăng nhập). Dữ liệu thử: tài khoản lan@example.com đã được tạo và kích hoạt trên DB local khi thử máy; muốn chạy lại kịch bản Lan cần xóa tài khoản này hoặc dùng email khác.
  - Quản trị viên vào **trang Quản trị riêng không có thanh tab** (BR23): K7.0–K7.4 đã dựng UC23 (bốn danh mục), UC24, UC25 (30/11/2026, chưa kiểm trên máy; xem `frontend/.agents/`); thứ tự đã đổi: K7 làm trước, K6 (UC20 tìm kiếm) sau.
  - Kết nối thiết bị: Android thật qua `adb reverse` (58080, 59000); iPhone thật qua Wi-Fi LAN bằng tệp override riêng của frontend (`frontend/dev/`, API nghe 0.0.0.0, `S3_PUBLIC_ENDPOINT=http://<IP Mac>:59000`), không sửa tệp trong `backend/`.
  - Đối chiếu hi-fi: chỉ đọc thiết kế (`get_design_context`), **không chụp so** màn trên thiết bị.
  - Git frontend (từ 15/12/2026, ghi đè quy tắc push ở trên cho tới khi người thực hiện đổi): **mọi thay đổi commit trực tiếp trên nhánh `baocao`** (không dùng nhánh `frontend` nữa); chưa push cho tới khi được bảo.
  - Push FCM/APNs và Universal/App Links: viết sẵn code (A14/A15, xử lý URL mời), bật sau; ghi "chưa kiểm chứng" cho tới khi có Firebase project, Apple Developer account, tên miền. Pha này chỉ test hộp thư trong app, nhập mã mời, quét QR.
  - Lệch đã biết: (1) Session/Profile không có vai trò hệ thống, nhận diện quản trị viên bằng claim `role` trong JWT (`backend/internal/modules/accounts/security.go`); (2) hi-fi ghi liên kết mời `dctl.app/moi/…`, backend sinh `INVITE_BASE_URL + /join/{code}` → hiển thị đúng URL G05 trả; (3) AI01/AI02 là tùy chọn mở rộng của UC18, app có gọi (xem mục Ngoài phạm vi); (4) quản trị viên: ẩn hai công tắc Phân công mua sắm, Hoạt động nhóm ở UC04 dù hi-fi chưa vẽ biến thể.

## Figma

- File hi-fi (bản chuẩn): `[DiChoThongMinh] Hi-fi prototype (EDTEAM)`, key `RlD7y6O8bkxfVWAnRNlSQ6`, truy cập Figma MCP bằng tài khoản Education. Lo-fi: file key `jpbCt9Dr0IBODHC0MaxKcC` (mốc lịch sử, không cập nhật ngược). File `bD7yuqkErsP9l4k7xIRS8b` chỉ để tham khảo.
- Ba trang `[Template] … (KHÔNG SỬA VÀO ĐÂY)` là kit gốc. Trang `[Template] Exclusive components for DiChoThongMinh` (`2226:1836`) là bộ component dùng chung, được phép sửa (kiểm tra lại màn đang dùng khi sửa).
- Hi-fi iPhone 375×812, font Inter, màn dựng từ instance. Mỗi UC một trang `<Người phụ trách>_<Nhóm chức năng> (UCxx)`; frame "Thông tin UC" ở (0,0) rộng 1600; section `UCxx · Chính|A|B|C – …` và `UCxx · Ngoại lệ – …`; màn `UCxx · A1 …`, `UCxx · Exx … (MSGxx)`; ghi chú `Ghi chú · <tên màn>` dưới màn (có `Rẽ từ/Sau đó` cho ngoại lệ, dòng `Liên kết:`); hộp "Chuyển tới" `→ UCxx · <số màn> <tên màn>` cho đích ở trang khác (Figma không nối liên kết giữa hai trang).
- Màn ngoại lệ có thể có màn "a" minh họa nguồn rẽ (`Exxa` → `Exxb`) khi nguồn rẽ chưa vẽ, ở trang khác hoặc ngoài app.
- **Mũi tên trực quan hóa liên kết:** nhóm `Liên kết · Mũi tên (tự sinh)` (đã khóa) + frame `Chú giải · Mũi tên liên kết` trên cả 25 trang; xanh `#2563EB` = luồng thành công, cam `#EA580C` = luồng thay thế; chỉ vẽ chiều đi tới (bỏ quay lại, đóng). Là phần phụ trợ, sinh bằng script `tools/figma/link-arrows.js` (đầu tệp có hướng dẫn: dán vào `use_figma`, sửa mảng `CFG`); dời màn hoặc thêm màn thì phải sinh lại.
- Kỹ thuật MCP: `create_session` trước; đọc skill `skill://figma/figma-use/SKILL.md` trước `use_figma`; mỗi lần gọi chỉ chuyển trang một lần; nhân bản màn đang là điểm bắt đầu flow sẽ chép luôn flow (đọc lại `flowStartingPoints`); ID paint style lấy bằng `getLocalPaintStylesAsync()`; kiểu thiết bị trình chiếu chọn tay.

## Kết quả hi-fi (hoàn tất 29/11/2026)

25/25 trang đã vẽ: 261 màn (29/11/2026, sau khi thêm 14 màn kết quả riêng), khoảng 430 liên kết prototype (chưa đếm lại chính xác), 109 flow; kiểm chứng bằng script chỉ đọc: không liên kết hỏng, không trỏ sang trang khác, tên/vị trí màn đúng quy ước, hộp "Chuyển tới" khớp tên màn thật. Chưa chạy thử từng flow trong chế độ Present.

| UC | Id trang | Màn | UC | Id trang | Màn |
|---|---|---|---|---|---|
| UC01 | `239:1836` | 6 | UC14 | `2281:4387` | 3 |
| UC02 | `239:1837` | 9 | UC15 | `2281:5266` | 9 |
| UC03 | `239:1838` | 3 | UC16 | `227:104` | 7 |
| UC04 | `239:1839` | 20 | UC17 | `227:105` | 15 |
| UC05 | `239:1843` | 7 | UC18 | `227:106` | 7 |
| UC06 | `239:1844` | 29 | UC19 | `227:107` | 8 |
| UC07 | `239:1845` | 14 | UC20 | `2281:2671` | 4 |
| UC08 | `227:101` | 24 | UC21 | `2281:2672` | 11 |
| UC09 | `227:102` | 7 | UC22 | `2281:2673` | 6 |
| UC10 | `227:103` | 15 | UC23 | `239:1840` | 3 |
| UC11 | `2223:1836` | 25 | UC24 | `239:1841` | 3 |
| UC12 | `2281:4385` | 12 | UC25 | `239:1842` | 3 |
| UC13 | `2281:4386` | 13 | | | |

Ba trang `Hiếu_Task flow`, `Hiếu_User flow`, `Hiếu_Information Architecture` còn trống.

## Lưu ý khi implement frontend và testing

**Điều hướng và cấu trúc app**
- Thanh tab 5 mục; header có bộ chọn không gian ("Nhóm Gia đình ▾": Cá nhân, Nhóm Gia đình, Quản lý nhóm), chuông hộp thư, avatar. Menu avatar (bottom sheet): Hồ sơ cá nhân (UC04-A), Cài đặt (UC04-B), Đổi mật khẩu (UC03-B), Thống kê (UC21), Đăng xuất (UC02-B). Tìm kiếm UC20 là ô tìm toàn cục trên Trang chủ; màn Tủ lạnh chỉ có nút bộ lọc.
- Quản trị viên vào **trang Quản trị riêng, không có thanh tab** (BR23): Danh mục dùng chung (Thực phẩm dùng chung, Loại mặt hàng, Đơn vị đo, Công thức mẫu – UC23), Tài khoản người dùng (UC24), Cấu hình hệ thống (UC25, **sửa được**, MSG27, API D09). UC04 dùng chung nhưng hai công tắc Phân công mua sắm, Hoạt động nhóm không áp dụng cho quản trị viên (chưa vẽ biến thể).
- Màn chào (UC02 · A1) là lối vào UC01/UC02 và đích sau đăng xuất; kích hoạt tài khoản xong mở Trang chủ cá nhân.

**Dữ liệu và API (UI không hiển thị trường API không trả)**
- Không hiển thị: ngày tham gia thành viên, ngày tạo nhóm, ngày tạo tài khoản; tên người nấu và giờ nấu (`Meal` không lưu). UC24 chỉ có `lastLoginAt`, bộ lọc có "Chờ xác thực". Loại mặt hàng (UC23-A) chỉ có tên và trạng thái Đang dùng/Ngừng sử dụng. UC23-C giữ trạng thái "Đã ẩn".
- Loại thực phẩm theo seed (`migrations/010_accounts.sql`): chỉ **Rau củ** và **Thực phẩm khác** (Cà chua, Rau muống, Hành lá, Giá đỗ là Rau củ). Màu biểu đồ: Rau củ = Chart/Series 2, Thực phẩm khác = Chart/Series 1.
- Lô thực phẩm: trạng thái hạn dùng áp cho **lô**, không cho thực phẩm; luôn hiện nhãn chữ cùng màu (NFR04): Còn hạn/Đủ/Đã nấu/Đang mua = xanh, Sắp hết hạn/Thiếu = vàng, Đã hết hạn/Không có = đỏ, Dự kiến/Đang lập/Đã có trong tủ/Riêng của nhóm = xám. Trừ kho theo FEFO ở cấp thực phẩm; "Dùng lô này" ở cấp lô (UC13-B3a).
- Danh sách mua sắm dùng nhãn "Dự kiến mua" (không phải "Ngày mua").
- UC21 · A3 (tab Tiêu thụ) có "Xuất báo cáo" (`reportType=consumption`); UC22 xuất **bất đồng bộ** `pending → ready/failed` (failed → màn lỗi, "Thử lại"); chọn PDF/CSV bằng action sheet rồi mở bảng chia sẻ hệ điều hành.
- UC16 "Đã nấu" phải chọn một món Dự kiến (hôm nay hoặc đã qua) dùng công thức đó; không có thì vô hiệu (backend chỉ có `meals/{mealId}/cook`). UC16 "Thêm vào lịch" (và nút cùng tên ở các màn chi tiết công thức của UC15) mở sheet **UC18 · 03** (ngày, bữa, khẩu phần với công thức đã chọn, khẩu phần mặc định = số thành viên; chốt 01/12/2026, thay cách hiểu cũ "mở UC17 · A2"); UC17 · A2 chỉ mở từ dấu "+" ở một ô bữa của lịch.
- UC05 · B2 sao chép dữ liệu cá nhân khi tạo nhóm gồm ba lựa chọn `copyPersonalData.lists/lots/recipes`, mặc định không chọn (BR04). Xóa tài khoản (A16, NFR18): nhập lại mật khẩu + xác nhận MSG19, sai mật khẩu là 400 mã 2002, trưởng nhóm còn thành viên bị chặn bằng MSG24.
- UC10 · B nhân từ UC16: dòng nguyên liệu đánh dấu lô sắp hết hạn; biến thể B không cho sửa số lượng.

**Thông điệp**
- Chữ thông báo lấy nguyên văn Phụ lục C (`backmatter/pl/c-thong-diep.tex`); chữ do backend sinh (thông báo đẩy, hộp thư) lấy nguyên văn từ code backend (ví dụ nhắc hạn: tiêu đề "Nhắc hạn thực phẩm", nội dung "Có {n} lô thực phẩm sắp hoặc vừa hết hạn: {tối đa 5 tên} và {k} lô khác"). Câu không có MSG là chữ giao diện: giữ câu như hi-fi, không thêm MSG.
- MSG35 (xung đột phiên bản, lỗi 409): dialog tiêu đề "Dữ liệu đã thay đổi", `{tên}` luôn là "người khác", nút nêu hành động ("Chọn lại danh sách", "Tải lại bảng xem trước"). MSG33 (mất kết nối): toast + "Thử lại", thao tác không được lưu. Không vẽ/implement hàng đợi ngoại tuyến, chỉ báo đồng bộ, cập nhật tự động thời gian thực.
- UC04 · B lưu ngay khi đổi (không có nút Lưu): ngưỡng nhắc N là thanh trượt 1–7, khung giờ nhắc 08:00 chỉ đọc (BR13), tắt nhắc hạn không khóa N (BR12); hiện câu ví dụ ngày nhắc. UC06: một MSG07 cho mã sai/hết hạn/thu hồi; mã mời chỉ dùng ký tự hợp lệ (BR06); "Tạo mã mới" và "Thu hồi" qua dialog MSG19.

**Dữ liệu mẫu (dùng cho seed/test, nhất quán với hi-fi)**
- Hôm nay T2 08/12/2025; ngưỡng nhắc N = 3. "Nhóm Gia đình": Hiếu (Trưởng nhóm, hieu@example.com), Đức, Mạnh (duc@, manh@example.com), 3/10 thành viên. Lan (lan@example.com) là người dùng mới, kịch bản nối tiếp ngày 08/12: UC06-B tham gia Nhóm Gia đình → UC07-A bị Hiếu xóa → UC05-B tạo "Nhóm Bạn cùng phòng" → UC06 · E08 bị chặn MSG08 → UC07 · E03 rời, nhóm giải tán. Quản trị viên avatar "A"; tài khoản Quân (quan@example.com, Bị khóa).
- Mã mời A7K9 2MXQ (hết hạn 10:14 10/12/2025), mã mới R3T8 PL5D, mã hết hạn giả định KD82 PQ4M; liên kết `dctl.app/moi/A7K92MXQ`.
- Danh sách mua: "Đi chợ cuối tuần" (dự kiến 13/12, Đang mua: Rau muống 2 bó chưa mua; Thịt ba chỉ 0,5 kg 60.000 ₫ và Cà chua 1 kg 25.000 ₫ đã mua); "Chợ đầu tuần" (dự kiến hôm nay: Nước mắm, Gạo 5 kg, Hành lá 1 bó đã mua 10.000 ₫, sau UC10 thêm Me 30 g); "Mua cho tuần 08/12 – 14/12" (Đang lập: Cá basa, Cá lóc, Me, Cà rốt).
- Tủ lạnh trước UC11-A: 9 lô, 5 sắp hết hạn, 1 đã hết hạn (Đậu phụ 2 bìa HSD 07/12 8.000 ₫/bìa; Cá lóc 500 g HSD 09/12; Cà chua 1 kg gồm lô 0,4 kg HSD 09/12 và 0,6 kg HSD 14/12; Dứa 200 g HSD 10/12; Sữa tươi 2 hộp HSD 10/12; Thịt ba chỉ 0,5 kg HSD 11/12; Rau muống 2 bó HSD 12/12; Trứng gà 10 quả HSD 15/12). Sau UC11-A thêm Cà chua 1 kg Ngăn rau củ HSD 15/12. Hạn gợi ý: cà chua Ngăn rau củ 7 ngày, thịt miếng Ngăn mát 3 / Ngăn đông 120 ngày, sữa tươi Cánh tủ 7 ngày.
- Công thức "Canh chua cá lóc" (30 phút, chuẩn 2 khẩu phần; ở 4 khẩu phần: Cá lóc 500 g, Dứa 200 g, Cà chua 300 g đủ; Me 30 g, Giá đỗ tùy chọn 100 g không có). Lịch tuần 08–14/12 và ngày 08/12 (UC19): Sáng Bánh mì Đã nấu, Trưa Trứng xào cà chua 3 khẩu phần, Tối Thịt kho 4 khẩu phần Dự kiến. Gợi ý hàng đầu UC18: Canh chua cá lóc (thiếu me), Trứng xào cà chua, Thịt kho.
- Vị trí lưu trữ: Tất cả, Ngăn mát, Ngăn đông, Ngăn rau củ, Cánh tủ, Kệ bếp.
- Số liệu báo cáo mẫu: tháng 12 lãng phí 5 lô · 86.000 ₫ · 10% (5/50), lý do Hết hạn 4 · Hỏng 1 · Khác 0; khoảng 01/09 – 08/12 lý do Hết hạn 10 · Hỏng 3 · Khác 1.
- Trạng thái tủ giả định chỉ dùng cho màn ngoại lệ không tạo được từ sổ dữ liệu (UC10 · E03, UC19 · E01/E01b, UC18 · E01/E02): đã ghi "giả định" trong ghi chú hi-fi.

**Việc còn mở**
- **Đã thực hiện 29/11/2026 trên Figma (14 màn kết quả riêng, thay các màn "minh họa"):**
  - UC11: E01c (bộ chọn thực phẩm, bottom sheet), E01d (rà soát sau khi gắn Hành lá), E01e (kết quả sau khi bỏ qua), E01f (kết quả sau E01d "Xác nhận": 2 lô Hành lá, Cà chua; kèm hộp "Chuyển tới" → UC12 · A1, UC09 · 03), E05c (lô Sữa tươi thanh trùng sau "Lưu").
  - UC10: E02c (Chợ đầu tuần sau khi gộp, 7 mặt hàng), E03c (danh sách mới "Mua cho Canh chua cá lóc" chứa Me 30 g; tên là giả định).
  - UC13: B5 (kết quả sau "Dùng lô này", Cà chua còn 0,8 kg · 2 lô), E04 (dùng lô Đậu phụ quá hạn, giả định dùng 1 bìa).
  - UC06: A3b (xác nhận thu hồi mã A7K9 2MXQ), A3c (không còn mã hiệu lực), A8b (mã mới N6H4 C9ZT sau khi thu hồi), A8c (xác nhận thu hồi N6H4 C9ZT), A8d (không còn mã sau lần thu hồi thứ hai; "Tạo mã mới" quay về A8b làm minh họa vòng lặp).
  - Mỗi màn có ghi chú "Rẽ từ/Sau đó/Liên kết", frame Thông tin UC của 4 trang thêm một dòng, section dời để giữ khoảng 120 px; nhóm mũi tên đã được sinh lại (xem mục dưới).
  - UC06 · B8: chỉ ghi chú (B5 và Thông tin UC) rằng backend gửi thông báo đẩy tới trưởng nhóm; không vẽ màn. Giữ MSG10 theo đặc tả.
- **Mũi tên đã sinh lại 29/11/2026 cho UC06, UC10, UC11, UC13** (có cả màn mới; chú giải sinh lại; không có hộp hay điểm rẽ nào không dò được). Số mũi tên: UC11 43, UC10 13, UC13 22, UC06 38 (UC11 và UC06 sinh lại lần hai sau khi thêm E01f, A8c, A8d). Điểm rẽ khai báo tay: UC11 A2 "Xác nhận" → E04; UC10 B2 "Thêm" → E04; UC06 A2 "Mời thành viên" → E01, E03 và B3 "Tiếp tục" → E08, E09; UC13 không có. Chụp lại hai section (UC11 Ngoại lệ A, UC06 A) thấy đúng; hai trang còn lại chưa chụp.
- **Còn làm sau (chờ Hiếu và Mạnh ổn định thiết kế):** kiểm tra mũi tên toàn bộ 25 trang và chụp lại mọi section. Script sinh mũi tên đã lưu ở `tools/figma/link-arrows.js` (một lần gọi `use_figma` xử lý được nhiều trang; đã chạy tốt với 4 trang; `CFG` trong tệp đang là cấu hình của UC11, UC10, UC13, UC06 – điểm rẽ của các trang khác cần khai báo lại theo dòng "Rẽ từ" trong ghi chú).
- **Đã sửa 01/12/2026 trên Figma (UC15–UC18, để khớp quyết định "Thêm vào lịch" → UC18 · 03):** UC16 · 01 hộp "Chuyển tới" `2345:17091` và chữ, tên layer mũi tên `2625:2381`, ghi chú `2345:17099` và Thông tin UC `2345:16966`; UC18 · 03 ghi chú `2345:15570`; UC17 · A2 ghi chú `2345:13166`; UC15 tên layer hộp `2399:14896` (liên kết "Hủy" → UC16 · 01, không đổi nội dung). Mũi tên UC16 đã sinh lại 01/12/2026 (10 mũi tên: 4 liên kết + 6 hộp, "Thêm vào lịch" → UC18 · 03 màu xanh; nhóm `2677:2389`, chú giải `2677:2390`). Chưa báo Hiếu; kiểm tra mũi tên 25 trang vẫn để sau.
- UC05/UC07: nút quay lại ở màn Gia đình trỏ bằng hộp "Chuyển tới".
- Hiếu chưa có mục ghi chú riêng cho UC08, UC09, UC15–UC18 và chưa duyệt số màn/dữ liệu mới; Hiếu và Mạnh cần được báo các thay đổi dữ liệu mẫu và đánh số (đặc biệt màn "a", đổi tên Exxb).
- Phụ lục B còn lệch so với hi-fi/backend (không sửa): tên UC20 ("Lọc thực phẩm theo danh mục"), UC21 bước 5a vs điều kiện UC22, UC13 tầng 2 vs 3 ở `pr-tu-lanh.tex`, tên UC01 "Xác thực mã OTP", UC23 chỉ ba biến thể dù có bốn danh mục.

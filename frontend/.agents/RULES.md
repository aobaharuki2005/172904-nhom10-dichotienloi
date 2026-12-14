# RULES – Quy tắc làm việc của AI agent trên frontend

Đọc tệp này trước khi làm bất cứ việc gì ở `frontend/`. Quy ước chung của dự án (nguồn chuẩn, phạm vi UC, Git, Figma) nằm ở `../../AGENTS.md`; môi trường máy ở `../../docs/frontend/dev-environment.md`.

Bộ tệp trong `frontend/.agents/`:
- `RULES.md` (tệp này): quy tắc, quy trình, phương pháp.
- `TESTER.md`: hạng mục đã dựng nhưng chưa kiểm trên máy.
- `RESULT.md`: kết quả ngắn và bước kế tiếp của từng pha/phiên.
- `LOGGING.md`: nhật kí chi tiết (kế hoạch, phát hiện từ backend, lệch hi-fi, lỗi đã sửa).

## 0. Quy tắc cốt lõi (tóm tắt, áp dụng mọi phiên)

1. **Chạy `npx tsc --noEmit` và `npx jest --runInBand` ở mỗi bước**; chỉ mở máy thật khi cần xác nhận bố cục hoặc hành vi nền tảng. Lint chưa có cấu hình ESLint (chưa chạy được).
2. **Không ghi "đã kiểm / pass" cho thứ chưa chạy thật.** Test Jest không thay được kiểm trên máy; test mock đã nhiều lần che lỗi tích hợp và cử chỉ.
3. **Hạng mục chưa kiểm phải ghi ngay vào `TESTER.md`** trong cùng phiên (mã kịch bản, cách thực hiện, kết quả mong đợi, chữ MSG nguyên văn). Khi kiểm xong: xóa dòng ở `TESTER.md`, ghi kết quả vào `LOGGING.md`; lỗi tìm thấy ghi vào `LOGGING.md` (mục "Còn mở"), không giấu trong hội thoại.
4. **Mỗi pha xong:** cập nhật `RESULT.md` (ngắn) và `LOGGING.md` (chi tiết), rồi một commit **local** trực tiếp trên nhánh `baocao` (từ 15/12/2026, không dùng nhánh `frontend`; chưa push cho tới khi người thực hiện bảo). Commit kèm trailer attribution theo hệ thống.
5. **Vấn đề mở hoặc mâu thuẫn:** hỏi người thực hiện (tối đa 4 câu mỗi lượt, kèm phương án khuyến nghị); việc có mặc định hợp lý thì cứ làm và nêu lại trong báo cáo. Thứ tự nguồn chuẩn: đặc tả > backend > hi-fi Figma. UI không hiển thị trường API không trả. Không sửa báo cáo LaTeX.
6. **Dựng màn từ Figma:** nạp skill `figma-design-to-code`, gọi `get_design_context` cho từng màn trước khi viết mã (chi tiết ở mục A, "Rules"). Chỉ đọc thiết kế, không chụp so màn trên thiết bị.
7. **Bố cục (bài học nhiều phiên):** viền ô nhập đặt ở `View` bọc ngoài, ô nhập không viền (như `Field`); nội dung `BottomSheet` tự thêm padding ngang 16; dòng danh sách có padding ngang 16; header tự dựng cộng vùng an toàn phía trên; luôn đặt cả rộng và cao cho icon/ảnh; `underlineColorAndroid="transparent"` không đủ trên máy test.
8. **Kỹ thuật (bài học):** không viết `.value` trực tiếp trong `style` (plugin Babel của reanimated chèn mã nạp worklets làm Jest lỗi; gán `const weight = p.value` bên ngoài); `fireEvent` không tái hiện cử chỉ thật nên nhấn giữ/vuốt/kéo phải thử trên máy; client tự gắn `Idempotency-Key` cho mọi thao tác ghi; `PUT /me/settings` luôn gửi kèm ngưỡng nhắc hiện tại; ngày/giờ tính theo `todayVn` (seed theo hôm nay, không theo mốc 08/12/2025 của hi-fi).
9. **Dữ liệu thử:** ưu tiên không gian Cá nhân để không làm bẩn seed nhóm Gia đình; thao tác không hoàn tác được (món Đã nấu, nhật ký tiêu thụ, lô đã bỏ) phải ghi vào "dữ liệu thử còn sót" ở `LOGGING.md`.
10. **Quyết định ưu tiên (01/12/2026):** dựng toàn bộ frontend trước (K2 → K7), sau đó xây kịch bản testing theo từng kịch bản có giá trị và kiểm trên máy theo kịch bản đó; không rà hết ngoại lệ trên máy sau từng pha.
11. Comment code hạn chế, chỉ câu ngắn về vai trò function khi cần; giao diện tiếng Việt; chữ MSG lấy nguyên văn Phụ lục C (`../../backmatter/pl/c-thong-diep.tex`); câu không có MSG là chữ giao diện, giữ như hi-fi. Dùng alias `@/`; không để mã debug.


---

## A. Quy tắc Expo / React Native (nguyên văn từ AGENTS.md cũ)

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

### Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

### Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

### Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

### Building

Dự án build dev client cục bộ bằng `npx expo run:android|ios` (Xcode/Gradle trên máy), không dùng EAS cloud. Quy ước chung của dự án, nguồn chuẩn (đặc tả > backend > hi-fi Figma) và quyết định frontend nằm ở `../AGENTS.md`; môi trường máy và cách gỡ ở `../docs/frontend/dev-environment.md`.

### Rules (dựng màn từ Figma, native)

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
- **Dựng màn từ Figma (áp dụng từ K3.1, quyết định 01/12/2026):** nạp skill `figma-design-to-code` (`../.claude/skills/figma-design-to-code/SKILL.md`, đã thử nạp được) rồi gọi `get_design_context` cho **từng màn** trước khi viết mã, truyền `skillNames: "figma-design-to-code"` (thêm tiền tố `resource:` nếu nạp qua tài nguyên MCP). Không dùng `get_screenshot`/`get_metadata` thay thế (chỉ để định hướng hoặc đối chiếu; các pha K2 đã dựng từ ảnh chụp, không theo quy trình này). Mã trả về (React + Tailwind) chỉ là tham chiếu: chuyển sang React Native, **tái dùng thành phần và token có sẵn** (`Button`, `Field`, `BottomSheet`, `Dialog`, `StatusChip`, `SelectBox`, `colors`, `font`) trước khi viết mới; ưu tiên gợi ý theo thứ tự Code Connect, tài liệu component, ghi chú thiết kế, token, cuối cùng mới tới hex và vị trí tuyệt đối. **Icon và ảnh:** không tự vẽ SVG/path; icon mới lấy từ asset Figma trả về, tải về rồi thêm vào `Icon.tsx` (đường nét xuất từ Figma như các icon hiện có), chỉ dùng lại icon sẵn khi hình khớp rõ (trùng tên chưa đủ); luôn đặt cả rộng và cao cho icon/ảnh. Link asset hết hạn khoảng 7 ngày nên phải tải về chứ không nhúng link. Khi giao Worker, brief kèm kết quả `get_design_context` đã đọc (thông số, ghi chú thiết kế), không để Worker tự suy ra từ ảnh. Lỗi `get_design_context`: đọc thông báo trước khi thử lại; timeout thì gọi trên node nhỏ hơn; không tự dựng từ ảnh chụp khi công cụ còn dùng được.

---

## B. Phương pháp kiểm thử tương tác hỏi–đáp

Dùng khi kịch bản **khó hoặc chưa đáng viết thành kiểm thử tự động**: cần thiết bị thật, cần hai "người dùng" cùng lúc (xung đột 409, đã nấu ở thiết bị khác), cử chỉ, bàn phím, bố cục thật. Người thực hiện cầm điện thoại và trả lời; agent dựng dữ liệu, điều khiển thiết bị thứ hai bằng script và kiểm chứng kết quả ở backend. Đã dùng thành công cho K4-03 và K4-15 (E03, E04) và nhiều kịch bản K4.4.

**Cách làm (từng bước, lặp lại cho mỗi kịch bản):**
1. **Dựng sandbox bằng script ngoài dự án** (thư mục scratchpad, gọi API thật bằng tài khoản dev; đăng nhập `POST /auth/login`, mọi thao tác ghi kèm `Idempotency-Key`). Ưu tiên **không gian Cá nhân** hoặc thực phẩm/công thức riêng để không làm bẩn dữ liệu seed của nhóm Gia đình; ghi lại id (`ctx.json`). Việc thao tác ghi không hoàn tác được (món Đã nấu, nhật ký tiêu thụ) phải ghi vào nhật kí "dữ liệu thử còn sót".
2. **Chuẩn bị máy**: `adb` ở `~/Library/Android/sdk/platform-tools` (không có trong PATH); `adb reverse` 8083, 58080, 59000 (`scripts/interactive/adb.sh setup`); Metro Android `EXPO_PUBLIC_API_URL=http://127.0.0.1:58080 npx expo start --dev-client --port 8083 < /dev/null` (khởi động lại khi thêm route mới); không đặt `CI=1`.
3. **Mở đúng màn bằng deep link** `adb shell am start -a android.intent.action.VIEW -d "dichothongminh://<route>?<tham số>" com.nhom7.dichothongminh` và **chụp màn hình** `adb exec-out screencap -p > tệp.png` rồi đọc ảnh để đối chiếu hi-fi/chữ MSG; thao tác chạm bằng `adb shell input tap/swipe/keyevent` (tọa độ theo ảnh chụp, máy SM-G610F là 1080×1920).
4. **Tạo tình huống bằng "thiết bị B"**: script gọi API thật bằng cùng tài khoản (xác nhận nấu, tiêu thụ một lô, đổi trạng thái danh sách…) *trong lúc* màn trên điện thoại còn hiện dữ liệu cũ.
5. **Hỏi người thực hiện bằng `AskUserQuestion`**: nêu rõ tình huống vừa tạo và yêu cầu một thao tác duy nhất (ví dụ "bấm Xác nhận"); các lựa chọn là các kết quả có thể xảy ra (kết quả đúng đứng đầu, kèm lựa chọn "lỗi khác" và "không phản ứng"). Câu hỏi phải tự đứng được vì người thực hiện có thể không thấy văn bản trước đó.
6. **Đối chiếu bằng nguồn thứ hai**: dùng script đọc trạng thái backend (tủ, món, danh sách) để xác nhận hậu quả thật (không trừ kho hai lần, không ghi khi 409) thay vì chỉ tin lời người trả lời hoặc ảnh chụp.
7. **Ghi kết quả**: xóa dòng khỏi bảng tester, ghi vào nhật kí pha (ngày, thiết bị, kịch bản, kết quả, trạng thái backend sau cùng) và các lỗi tìm được (sửa theo quy trình bình thường, thêm kiểm thử tự động cho phần logic nếu có).

**Ưu điểm:** bắt được lỗi tích hợp mà Jest/mock che (K4.4 tìm ra `parseQuantity` sai từ 1.000, đơn vị thiếu khi danh mục chưa tải, lô hết hạn hiện sai lượng); kiểm chứng được hai tác nhân đồng thời bằng một điện thoại; không phải dựng khung E2E (Detox/Maestro) và không cần simulator; kết quả đối chiếu cả giao diện lẫn dữ liệu.
**Hạn chế và lưu ý:** tốn thời gian của người thực hiện và không lặp lại được (không thay cho hồi quy); "thiết bị B" cùng tài khoản nên không kiểm được quyền khác nhau giữa hai người (cần tài khoản thứ hai, đăng nhập script bằng Đức hoặc Mạnh); cử chỉ nhiều bước và cuộn vẫn khó tọa độ hóa; hai phiên cùng một thiết bị không kiểm được tương tranh thật sự về thời gian (chỉ tái hiện trạng thái cũ, không phải race); iOS chưa có đường này (chưa cắm iPhone). Phần logic thuần nên vẫn có Jest; cách này **bổ sung**, không loại bỏ kiểm thử tự động.
**Khi nào chọn:** kịch bản liên quan hai thiết bị/tác nhân, trạng thái cũ (stale), mất mạng, quyền, hoặc cần mắt người xem bố cục; **không** chọn cho logic thuần túy hay hồi quy lặp lại. **Script dùng lại:** `frontend/scripts/interactive/` (xem `README.md` ở đó): `lib.mjs`, `sandbox.mjs` (kịch bản `cook` dựng dữ liệu ở không gian Cá nhân), `deviceB.mjs` (thiết bị B: `cook`, `consume`, `status`), `cleanup.mjs`, `adb.sh` (setup, open, shot, tap, swipe, back); ngữ cảnh id lưu ở `.ctx.json` (gitignore). Thêm kịch bản mới (ví dụ báo cáo/xuất báo cáo ở K5) bằng cách mở rộng `sandbox.mjs`.

---

## C. Quy trình multi-agent (thử nghiệm)

> **Trạng thái: thử nghiệm.** Quy tắc này có thể được chỉnh sửa ở các phiên sau, hoặc bị loại bỏ nếu không còn phù hợp với bối cảnh công việc. Khi áp dụng, ghi nhận chỗ hiệu quả và chỗ vướng (chất lượng kết quả Worker, số vòng sửa, chi phí) để người thực hiện đánh giá. Không coi là bắt buộc lâu dài cho tới khi người thực hiện xác nhận.

Khi implement frontend, model đang chạy phiên là **Orchestrator** (điều phối), các việc cụ thể giao cho **Worker** (model nhẹ hơn, mặc định `haiku`, tạo bằng công cụ Agent với `model: "haiku"`). Quy tắc chung ở `../AGENTS.md` (hỏi người thực hiện khi có vấn đề mở, không báo pass khi chưa chạy) áp dụng cho cả hai vai.

**Orchestrator làm**
- Đọc đặc tả, backend, Figma (`get_design_context`), chốt thiết kế và hợp đồng API; chia việc thành các tác vụ nhỏ, độc lập, mỗi tác vụ một bản giao việc (brief).
- Tự làm: quyết định kỹ thuật, diễn giải thiết kế còn nhập nhằng, sửa Figma, cài đặt/build/môi trường/native, chạy Metro và kiểm tra trên thiết bị, commit, cập nhật `AGENTS.md` và tài liệu, trao đổi với người thực hiện. Việc nhỏ (khoảng dưới 10 dòng) tự sửa, không giao.
- Kiểm tra mọi kết quả Worker trả về: đọc diff, tự chạy `npx tsc --noEmit` và `npx jest`, đối chiếu thiết kế/đặc tả, xem trên thiết bị khi là giao diện. Không tin báo cáo của Worker khi chưa tự kiểm.
- Không đạt thì gửi lại Worker kèm lỗi cụ thể (tối đa 2 vòng), sau đó tự sửa hoặc hỏi người thực hiện.

**Worker làm**
- Chỉ làm đúng tác vụ trong brief, chỉ sửa các đường dẫn được liệt kê. Không commit, không push, không cài thêm thư viện, không sửa `AGENTS.md`, `backend/`, `android/`, `ios/`, `package.json`, Figma.
- Thuộc phạm vi giao: viết màn hoặc component từ thông số đã trích sẵn, viết test, sửa lặp lại hàng loạt, tìm kiếm và đọc mã, đối chiếu chữ MSG với Phụ lục C.
- Gặp mâu thuẫn, thiếu thông tin hoặc phải chọn giữa các hướng: **dừng và báo lại**, không tự quyết.

**Brief gồm:** mục tiêu; tệp được tạo/sửa; nguồn thiết kế (node id Figma kèm thông số đã trích: kích thước, màu, chữ, trạng thái); hợp đồng API và kiểu `Schemas[...]` liên quan; component/hook có sẵn cần dùng lại; chữ giao diện nguyên văn (MSG); tiêu chí hoàn thành; lệnh phải chạy (`npx tsc --noEmit`, `npx jest <đường dẫn>`); quy ước (comment hạn chế, tiếng Việt, `@/` alias, không để mã debug).

**Báo cáo của Worker gồm:** tệp đã đổi; lệnh đã chạy và kết quả nguyên văn (kể cả lỗi); chỗ lệch so với brief; câu hỏi/vấn đề mở. Không ghi "pass" cho phần chưa chạy.

**Chạy song song:** chỉ khi các Worker sửa tập tệp rời nhau. Chỉ Orchestrator dùng Metro, adb, thiết bị và backend local.

**Vấn đề mở:** Orchestrator gom lại, liệt kê, hỏi người thực hiện (tối đa 4 câu mỗi lượt, kèm phương án khuyến nghị), áp dụng phương án được chọn và ghi vào `../AGENTS.md`.

**Báo cáo cho người thực hiện:** nêu tác vụ nào giao Worker nào, Orchestrator đã tự kiểm gì (lệnh, kết quả, thiết bị), phần nào chưa kiểm. Phần chưa kiểm phải được thêm vào mục "Hạng mục chưa kiểm tra (dành cho tester)" (xem quy tắc ở mục đó).

Nhật ký các lần áp dụng multi-agent nằm ở `LOGGING.md` (mục 1).

---

## D. Khởi động phiên mới

`cd backend && make deps && make run` (cần Colima: `colima start`), **Cổng Metro theo nền tảng (người thực hiện chốt 09/12/2026):** Android dùng cổng **8083** (`EXPO_PUBLIC_API_URL=http://127.0.0.1:58080 npx expo start --dev-client --port 8083 < /dev/null`), iOS dùng cổng **8082** (URL API LAN, xem `frontend/dev/README.md`); phiên làm trên nền tảng nào thì chỉ chạy Metro cổng đó, tắt Metro của nền tảng kia khi bắt đầu và tắt Metro của mình khi kết thúc phiên (biến `EXPO_PUBLIC_*` gắn vào bundle nên dùng nhầm Metro thì app luôn "mất mạng"). Không đặt `CI=1`. Android: `adb reverse` 8083, 58080, 59000, mở app bằng `scripts/interactive/adb.sh launch` (hoặc `adb shell am start -a android.intent.action.VIEW -d "exp+dichothongminh://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8083" com.nhom7.dichothongminh`); dữ liệu mẫu `npm run seed` (mật khẩu `MatKhau123`). Môi trường: `../docs/frontend/dev-environment.md`. Thêm `PATH` Go và MacPorts theo mục "Biến môi trường" của tài liệu đó. Quy trình multi-agent (thử nghiệm) ở trên.

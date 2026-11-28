# Ghi chú phiên làm việc 2026-10-30 15:37

Tệp này ghi lại các quyết định phạm vi và thay đổi đã thực hiện, để các phiên làm việc sau tiếp tục nhất quán. Đọc phần "Thay đổi đã thực hiện so với phiên trước" trước khi sửa chương 1, 2, 3.

- Nguời thực hiện: Trần Gia Bảo
- Thời gian thực hiện: 2026-10-30 15:37
- Agent: Claude Code

## Cách làm việc

- Biên dịch báo cáo: `./run.sh --tectonic` (đã được phép chạy tectonic). Slide: `bash build-slides.sh`. Chưa có `latexmk`, nên không dùng `./run.sh` không tham số.
- Sơ đồ: sửa `diagrams/*.puml`, rồi `plantuml -tpng -o ../figures/diagrams <tệp>.puml` chạy trong `diagrams/`. Ảnh PNG được commit trong `figures/diagrams/`.
- `sed -i` trên macOS lỗi với đường dẫn dài; dùng Python để sửa hàng loạt.
- Ngôn ngữ báo cáo: tiếng Việt. Dùng macro `\uc{UCxx}`, `\br{BRxx}`, `\msg{MSGxx}`, `\nfr{NFRxx}` để tham chiếu.

## Thay đổi đã thực hiện/quyết định

1. **Chức năng ưu tiên phát triển** (chức năng mở rộng): NV01.4, NV01.6, NV02.6, NV02.7, NV03.1, NV04.3, NV05.3, NV05.4, NV07.3, NV07.4. Phần còn lại phải làm nhưng ở mức tối giản, không đặc tả luồng.
2. **Phân tầng use case:** tầng 1 (ưu tiên, đặc tả và kiểm thử đầy đủ), tầng 2 (nền tảng, chỉ luồng chính), tầng 3 (tối giản, yêu cầu đề bài gốc, không đặc tả luồng).
3. **Bỏ khỏi tiêu chí chấp nhận:** hoạt động ngoại tuyến và đồng bộ thời gian thực (MR10, NFR10, NFR11) chuyển thành định hướng phát triển.
4. **Bỏ hẳn quét mã vạch (MR04) và Open Food Facts.** Thực phẩm luôn nhập tay.
5. **Rời nhóm (CN15)** được nâng lên tầng 2, chỉ làm hai trường hợp: thành viên thường rời; trưởng nhóm duy nhất thì giải tán nhóm. Trưởng nhóm còn thành viên khác phải chuyển quyền trước (MSG24).
6. **Phân công người mua vẫn gửi thông báo đẩy** (không cắt). Quyết định này từng bị ghi nhầm là cắt; đã khôi phục.
7. **Quản trị viên là tác nhân độc lập, không kế thừa Người dùng** (tránh vi phạm BR23). Tác nhân phụ còn ba: Bộ lập lịch, Dịch vụ thông báo đẩy, Dịch vụ thư điện tử.
8. Phương án tái cấu trúc đã chọn: **gộp 53 chức năng thành 25 use case** theo mục tiêu người dùng và bỏ hẳn mã cũ (phương án B). Không tạo lại lớp mã trung gian.

## Mô hình use case hiện tại: 25 use case (UC01 đến UC25)

| Mã | Use case | Tầng | Gói |
|---|---|---|---|
| UC01 | Đăng ký và xác thực tài khoản | 2 | Tài khoản |
| UC02 | Đăng nhập và đăng xuất | 2 | Tài khoản |
| UC03 | Đặt lại và đổi mật khẩu | 3 | Tài khoản |
| UC04 | Quản lý hồ sơ và thiết lập nhắc nhở (*) | 1 | Tài khoản |
| UC05 | Tạo nhóm và xem thành viên | 2 | Nhóm |
| UC06 | Mời và tham gia nhóm bằng mã mời (*) | 1 | Nhóm |
| UC07 | Rời nhóm, xóa thành viên và chuyển quyền | 2 | Nhóm |
| UC08 | Quản lý danh sách và mặt hàng mua sắm (gồm sao chép, phân công, lịch sử) | 2 | Mua sắm |
| UC09 | Đánh dấu mặt hàng đã mua | 2 | Mua sắm |
| UC10 | Bổ sung nguyên liệu còn thiếu vào danh sách mua sắm (từ lịch hoặc từ công thức) (*) | 1 | Mua sắm |
| UC11 | Nhập thực phẩm vào tủ lạnh (từ đơn mua hoặc nhập tay) (*) | 1 | Tủ lạnh |
| UC12 | Xem và lọc thực phẩm trong tủ lạnh | 2 | Tủ lạnh |
| UC13 | Điều chỉnh lô thực phẩm (sửa, sử dụng, loại bỏ) | 2 | Tủ lạnh |
| UC14 | Nhắc thực phẩm sắp hết hạn | 2 | Tủ lạnh |
| UC15 | Quản lý công thức nấu ăn | 2 | Công thức |
| UC16 | Xem công thức và đối chiếu nguyên liệu | 2 | Công thức |
| UC17 | Quản lý lịch bữa ăn | 2 | Kế hoạch |
| UC18 | Gợi ý món ăn từ thực phẩm sẵn có (*) | 1 | Kế hoạch |
| UC19 | Xác nhận đã nấu món ăn (*) | 1 | Kế hoạch |
| UC20 | Tìm kiếm và lọc thực phẩm, món ăn | 3 | Tìm kiếm |
| UC21 | Xem báo cáo mua sắm, tiêu thụ và lãng phí (*) | 1 | Thống kê |
| UC22 | Xuất báo cáo (*) | 1 | Thống kê |
| UC23 | Quản lý danh mục dùng chung | 3 | Quản trị |
| UC24 | Quản lý tài khoản người dùng | 3 | Quản trị |
| UC25 | Cấu hình tham số hệ thống | 3 | Quản trị |

Tầng 1: 8 use case. Tầng 2: 12. Tầng 3: 5.

Quan hệ `extend` còn lại: UC11 mở rộng UC09; UC18 mở rộng UC17; UC22 mở rộng UC21. Không còn `include`. Thao tác gọi từ màn hình danh sách là điều hướng, không mô hình hóa bằng `extend`.

Năm kịch bản giá trị (bảng trong `chapters/c2/uc-tong-quan.tex`): K1 gia đình cùng tham gia; K2 đi chợ về cất vào tủ; K3 lập kế hoạch và bù phần thiếu; K4 nấu từ đồ sẵn có; K5 nhìn lại lãng phí.

## Quy ước đặc tả khi một use case gộp nhiều thao tác

- Mỗi use case có **một** bảng `ucspec` (nhãn `tab:UCxx`).
- Thao tác thành phần thành **biến thể A, B, C** trong cùng bảng. Bước của biến thể A giữ nguyên số; bước của biến thể B trở đi có tiền tố chữ (`B3a`, `C2a`). Tham chiếu bước ở chương 3 và phụ lục theo quy ước này.
- Tiêu đề mỗi use case trong gói dùng `\ucgoal{UCxx}{Tên}{tầng}{Tác nhân}{Gộp từ ...}` (định nghĩa trong `config/ucspec.tex`).
- Đặc tả use case tầng 2 và 3 nằm ở Phụ lục B (`backmatter/pl/b-dac-ta-bo-sung.tex`); tầng 1 ở các file `chapters/c2/pr-*.tex`. Đặc tả tầng 3 được giữ để tham khảo, không phải tiêu chí chấp nhận.
- Nhóm nghiệp vụ NV và các chức năng thành phần ban đầu (CN01 đến CN53) **không còn tồn tại** trong tài liệu. Chương 1 vẫn dùng mã NV và MR.

## Các tệp đã thay đổi

- Chương 1: `chuong1.tex` (MR10 và MR04 ghi rõ phạm vi; bảng MR theo mã UC mới; bỏ cơ sở dữ liệu sản phẩm mở khỏi ngữ cảnh).
- Chương 2: `chuong2.tex`, `c2/gioi-thieu.tex` (bảng 25 use case, bảng quan hệ, tác nhân), `c2/uc-tong-quan.tex` (bảng kịch bản), `c2/pr-*.tex` (đặc tả gộp), `c2/phi-chuc-nang.tex` (NFR10, NFR11 là định hướng).
- Chương 3: `c3/*.tex` đã đổi mã UC; đã gỡ toàn bộ thiết kế mã vạch (API P08, mã lỗi 5004, MSG23, `BarcodeService`, khóa Redis, cột `barcode`).
- Phụ lục: B (đặc tả bổ sung), D (truy vết), E (ma trận hiện thực, 25 dòng), C, F, G, H, tài liệu tham khảo.
- Cấu hình: `config/ucspec.tex` (macro `\ucgoal`, tiêu đề luồng tự xuống dòng).
- Sơ đồ: viết lại c2-02, 03, 05, 07, 10, 13, 14, 17, 18, 19; sửa c1-03, 04, 10, c2-01, c3-01, 02, 05b, 23, 26, 32, 39; xóa c3-19.
- Slide, `THUYET_TRINH_10_PHUT.md`, `README.md` đã đồng bộ số lượng và mã UC.

## Những vấn đề khác cần xem xét thêm

- **Ngoại tuyến và thời gian thực** vẫn được thiết kế chi tiết ở chương 3 (`ky-thuat.tex`, `tich-hop-di-dong.tex`, API `/changes`, WebSocket, header `X-Client-Time`). Các mục này chỉ được đánh dấu "Phạm vi: định hướng phát triển". Nếu cần gỡ hẳn thì phải thiết kế lại kiến trúc đồng bộ.
- Mã MSG23 và mã API P08 bị bỏ trống, **không** đánh số lại.
- Các sơ đồ hoạt động và tuần tự chương 2 (c2-04, 06, 08, 09, 11, 12, 15, 16) chưa được rà lại nội dung sau khi gộp use case.
- Ma trận E: ô có nhiều mục ngăn bằng dấu chấm phẩy đã gộp từ nhiều dòng cũ, không tương ứng chính xác từng biến thể.
- Slide chỉ biên dịch phần chương 3; các khung chương 1 và 2 đang bị comment (đã cập nhật mã nhưng chưa bật lại).
- Chương 4, 5, 6 vẫn là khung (`\pending`).
- Cảnh báo căn lề còn lại: tràn 1 pt ở hai dòng tiêu đề bảng ở `c2/gioi-thieu.tex`.

# Nguyên tắc cốt lõi
- Không tự ý đưa ra quyết định mà luôn đặt câu hỏi yêu cầu xác nhận từ người thực hiện, trong trường hợp vấp phải những vấn đề mở hoặc mâu thuẫn, nhập nhằng trong đó sự xác nhận trực tiếp của người thực hiện là cần thiết. 

# Quy trình backend từ 09/11/2026

- Người dùng yêu cầu triển khai backend tại `backend/`, sử dụng sub-agent, tự review plan rồi code, không hỏi lại các lựa chọn thông thường.
- Đọc `docs/superpowers/plans/2026-11-09-backend.md` và báo cáo chung `docs/backend/PROGRESS.md` trước khi tiếp tục; kiểm tra Git để không làm lại tính năng đã commit.
- Skill coding đã cài từ obra/superpowers: `~/.codex/skills/writing-plans/SKILL.md`, `~/.codex/skills/test-driven-development/SKILL.md`, `~/.codex/skills/verification-before-completion/SKILL.md`. Dùng đúng nội dung skill khi lập plan/code/kiểm chứng.
- Mỗi tính năng: test hành vi thất bại trước, code, chạy unit và test tích hợp phù hợp, review, cập nhật báo cáo/checklist, commit với trailer `Feature-ID: Fxx`. Root giữ thao tác Git khi có nhiều agent.
- Không đánh dấu pass/done cho test chưa chạy, test bị skip hoặc dịch vụ thật mới chỉ được fake. Báo cáo ghi rõ lệnh, kết quả, giới hạn và bằng chứng.
- Comment code hạn chế, chỉ câu ngắn về vai trò function khi cần. Tham chiếu ADR trong plan khi đặc tả mâu thuẫn; không sửa âm thầm phạm vi báo cáo LaTeX.

- Từ yêu cầu tiếp theo của người dùng: mỗi phần đã verify phải commit và push ngay lên GitLab nhánh `baocao-phucnn`; root thực hiện Git tuần tự. Không sửa migration đã commit, thêm migration số mới cho nâng cấp.

- Từ yêu cầu13/11/2026: push checkpoint đã verify lên nhánh tính năng rồi merge và push nhánh chính. Xác minh origin/HEAD trước khi merge (hiện là `baocao`); không force push. Dùng worktree riêng nếu working tree còn tính năng đang làm. Clone SSH mới cần kế thừa `core.sshCommand` hiện có để đi qua Cloudflare ProxyCommand.

# Quy trình và quy ước wireflow lo-fi trên Figma (chốt 14/11/2026)

File Figma đang làm việc (từ 14/11/2026): `[DiChoThongMinh] Lo-fi wireframe (EDTEAM)`, file key `jpbCt9Dr0IBODHC0MaxKcC`, bản sao trong team Education, truy cập qua Figma MCP bằng tài khoản Education. File gốc `bD7yuqkErsP9l4k7xIRS8b` (gói Starter, hết lượt gọi MCP) chỉ để tham khảo, không vẽ thêm vào đó. ID trang và component mẫu của hai file giống nhau. Quy ước rút ra từ ba trang UC08, UC09, UC10 của Hiếu, rồi chốt lại các điểm chưa nhất quán. Mọi thành viên (Hiếu, Bảo, Mạnh) áp dụng cho trang mới và khi sửa trang cũ.

## Tổ chức trang

- Mỗi use case một trang, tên trang `<Người phụ trách>_<Nhóm chức năng> (UCxx)`. Tên người phụ trách **chỉ** xuất hiện ở tên trang và khung "Thông tin UC", không ghi trên canvas ở chỗ khác.
- Trên cùng là frame **"Thông tin UC"** (rộng 1600 px), bắt buộc đủ: tiêu đề `UCxx – <tên đúng như bảng 25 use case>`; tác nhân; tầng; phụ trách; quy tắc nghiệp vụ (điều kiện, trạng thái, ràng buộc dữ liệu, mã BR); mục "Cách đọc" và dữ liệu mẫu.
- Dưới đó mỗi luồng là một **section**, đọc từ trái sang phải, các section xếp dọc theo thứ tự: Chính, A, B, C…, rồi Ngoại lệ. Ngoại lệ nhiều thì tách thành nhiều section theo chủ đề.

## Đặt tên

- **Section:** tên layer và nhãn chữ trên canvas giống hệt nhau, dạng `UCxx · Chính – <tên luồng>`, `UCxx · A – <tên biến thể>`, `UCxx · Ngoại lệ – <chủ đề>`. Không dùng P1, P2.
- **Màn hình** đánh số theo biến thể, khớp quy ước bước trong báo cáo: luồng chính `UCxx · 01 <tên>`, `02`…; biến thể `UCxx · A1 <tên>`, `A2`, `B1`…; ngoại lệ `UCxx · E01 <tên> (MSGxx, BRxx)`, `E02`… Số ngoại lệ đếm liên tục trong cả trang, kể cả khi chia nhiều section. UC không có luồng chính riêng (như UC10) thì chỉ có A, B…
- **Layer** dạng `Loại · Nội dung`: `Button · Xong`, `Chip · Đang mua`, `Input · Đơn giá`, `Toast · <nguyên văn>`, `Dialog · <tiêu đề>`, `Mặt hàng · Cà chua`, `Checkbox · trống/chọn`.
- **Ghi chú** dưới màn: `Ghi chú · <tên màn>`; mũi tên `Mũi tên · Chạm "<nút>"`; nhãn `Nhãn mũi tên · …`; vùng chạm `Vùng chạm · <layer được chạm>`.

## Bố cục và ký hiệu

- Màn hình 375×812 (iPhone). Trong section, màn đầu đặt ở x = 80, mỗi màn cách nhau 535 px (80, 615, 1150, 1685…), y = 150. Nhãn section ở (80, 40). Ghi chú đặt ngay dưới màn, y = 986, cùng chiều rộng 375.
- **Vùng chạm** là ô viền nét đứt quanh phần tử được chạm. **Mũi tên** đi từ vùng chạm tới cạnh trên của màn kế tiếp, nhãn mũi tên ghi thao tác (`Chạm "Xong"`, `Chọn Đức → "Giao việc"`).
- **Hộp "Chuyển tới"** (nét đứt) dùng khi đích là màn đã vẽ ở chỗ khác hoặc ở trang UC khác. Nội dung ghi `→ UCxx · <số màn> <tên màn>`, ví dụ `→ UC11 · 01 Nhập từ đơn mua`. Không ghi tên người.
- **Màn ngoại lệ** được vẽ như trạng thái tĩnh (lớp phủ + dialog, hoặc toast), không bắt buộc mũi tên. Dòng đầu của ghi chú **bắt buộc** ghi `Rẽ từ: <số màn>, bước <n>` và `Sau đó: về <số màn>` hoặc `Sau đó: kết thúc`.
- Phong cách lo-fi: đen trắng, nút chính nền đen, nút phụ viền. Thông báo dùng nguyên văn từ danh mục MSG của báo cáo, kèm mã MSG trong tên màn.

## Thành phần giao diện

- Thanh tab: không tạo instance mới từ component `tab-bar / iOS / 5-tabs / handwriting` (bản gốc chỉ hiện "Label" và biểu tượng giữ chỗ). Hãy nhân bản thanh tab đã điền sẵn trên màn của Hiếu (node `455:5996`, trang UC19), rồi in đậm nhãn của tab đang mở.
- Vẽ bằng frame thường, không bắt buộc component. Chỉ các instance có sẵn trong trang `[Template]` (icon, Tab bar, Home indicator, Quay lại, Đóng) được dùng dạng instance.
- Bù lại, kích thước phải thống nhất: nút 48 px cao (toàn chiều rộng 343 px), ô nhập 48 px, chip 24 px, dòng mặt hàng 64 px, lề trái 16 px, dialog 311 px rộng đặt giữa màn. Tên layer bắt buộc theo dạng `Loại · Nội dung`.

## Dữ liệu mẫu chung

- Hôm nay: **T2 08/12/2025**. Không gian: **"Nhóm Gia đình"** gồm Hiếu (Trưởng nhóm), Đức, Mạnh. Người đang thao tác mặc định là Hiếu, trừ khi luồng cần vai trò khác.
- Thực phẩm mẫu: thịt ba chỉ, cà chua, rau muống, trứng gà; danh sách mẫu "Đi chợ cuối tuần", ngày mua 13/12/2025. Thêm dữ liệu mới thì giữ nhất quán với các trang đã có.
- Đây là nhân vật trong dữ liệu mẫu, không phải người phụ trách trang. Vì vậy không ghi tên người phụ trách trong hộp "Chuyển tới" hay ghi chú.

## Phạm vi nội dung

- Được vẽ MSG33 (mất kết nối: toast + "Thử lại", thao tác không được lưu) và MSG35 (dữ liệu vừa bị người khác đổi, phát hiện khi lưu bằng kiểm tra phiên bản).
- **Không** vẽ: hàng đợi ngoại tuyến, chỉ báo đồng bộ, cập nhật tự động theo thời gian thực, quét mã vạch (MR04, MR10, NFR10, NFR11 là định hướng hoặc đã bỏ).
- Số màn theo tầng:
  - Tầng 1: luồng chính, mọi biến thể và **mọi nhánh mở rộng** trong đặc tả, kể cả nhánh không có mã MSG (chốt 14/11/2026). Nhánh chỉ là trạng thái (ví dụ lô nổi bật) có thể thể hiện ngay trong màn chính và nêu trong ghi chú.
  - Tầng 2: luồng chính, các biến thể, tối đa 3 ngoại lệ quan trọng nhất.
  - Tầng 3: 1 đến 3 màn chính, không vẽ ngoại lệ.
  - Trang đã vẽ nhiều hơn mức này thì giữ, không xóa bớt.

## Quy ước bổ sung (chốt 14/11/2026)

- **Mã màu hạn dùng (NFR04) trong lo-fi:** ba mức xám, luôn kèm nhãn chữ. Còn hạn = chip nền trắng viền xám; Sắp hết hạn = chip nền xám nhạt viền đậm; Đã hết hạn = chip nền đen chữ trắng. Màu thật để dành cho bản hi-fi.
- **Câu chữ chưa có mã MSG:** người vẽ được đề xuất câu cụ thể, nhưng phải gắn nhãn `[Chưa có MSG – chờ chốt]` trong màn và ghi chú. Các câu này cần được duyệt rồi bổ sung vào Phụ lục C.
- **Biểu đồ trong lo-fi:** vẽ ô giữ chỗ có nhãn (ví dụ "Biểu đồ đường – xu hướng tiêu thụ theo tuần"), không vẽ dữ liệu giả.
- **Header màn có thanh tab:** thêm biểu tượng chuông (hộp thư thông báo) bên trái avatar. Trang của Hiếu chưa có chuông.
- **UC không có luồng chính riêng** (đặc tả chỉ có biến thể A, B như UC10, UC11, UC12, UC21) thì đặt tên section và màn theo A, B.

## Quyết định thiết kế cho các trang của Bảo (chốt 14/11/2026)

Điều hướng chung:
- Thống kê (UC21) mở từ **menu avatar**; thanh tab không thêm tab mới.
- Tìm kiếm (UC20) là **ô tìm toàn cục trên Trang chủ**. Màn Tủ lạnh chỉ có nút bộ lọc.
- Trang chủ chưa ai phụ trách; các trang chỉ vẽ Trang chủ rút gọn với phần tử liên quan (ô tìm, thẻ "Sắp hết hạn", chuông).

Tủ lạnh (UC11–UC14):
- **UC12 màn Tủ lạnh:** dải thống kê nhanh (tổng lô, sắp hết hạn, đã hết hạn), rồi hàng **tab vị trí ngang cuộn** (Tất cả, Ngăn mát, Ngăn đông, Ngăn rau củ, Cánh tủ, Kệ bếp), rồi danh sách thực phẩm gộp theo tên.
- **Nút "Thêm thực phẩm" (UC11-B1):** dòng "+ Thêm thực phẩm" viền nét đứt ngay dưới tab vị trí, giống ô "+ Thêm món" của Hiếu.
- **Xem lô (UC12 bước 4) và thao tác UC13:** chạm thực phẩm mở **màn chi tiết thực phẩm**, gồm tổng lượng và nút "Đã dùng" cấp thực phẩm (trừ theo FEFO). Bên dưới là từng lô, mỗi lô có menu ⋮ gồm Sửa, Dùng lô này (UC13-B3a), Bỏ đi.
- **UC12-B "Sắp hết hạn":** chỉ mở từ thẻ trên Trang chủ và từ thông báo nhắc (UC14). Dải thống kê trên màn Tủ lạnh chỉ để xem.
- **UC11-A:** nút "Cất N mặt hàng đã mua vào tủ" là thanh cố định dưới màn chi tiết danh sách mua sắm, chỉ hiện khi có mặt hàng Đã mua chưa nhập tủ. Màn rà soát là một màn, mỗi mặt hàng là một thẻ có ô Vị trí và Hạn dùng sửa tại chỗ. Sau "Xác nhận" có **màn kết quả riêng**: lô Sắp hết hạn được làm nổi bật, kèm toast MSG10 và hai nút "Xem tủ lạnh", "Về danh sách".
- **Biểu mẫu nhập tay UC11-B và Sửa lô UC13-A:** màn toàn trang. **"Đã dùng" UC13-B và "Bỏ đi" UC13-C:** bottom sheet.
- **UC13 vẽ theo tầng 3** (1 đến 3 màn chính, không vẽ ngoại lệ): 01 Sửa lô, B1 Đã dùng, C1 Bỏ đi.
- **UC14:** vẽ màn hình khóa có thông báo tổng hợp, Trang chủ có chuông, và Hộp thư. Thông báo dẫn tới `→ UC12 · B2`, không vẽ lại UC12-B. Các nhánh 1a, 4a, 5a, 7a, 7b không có giao diện, chỉ ghi trong ghi chú.

Thống kê (UC21, UC22):
- Tab Mua sắm là **một màn đặt đầu section A** (màn mặc định khi mở Thống kê), có ghi chú "tối giản". Section A là Tiêu thụ, B là Lãng phí.
- **Nút "Xuất báo cáo" chỉ có ở tab Lãng phí**, theo điều kiện trước của UC22.
- Chọn định dạng xuất bằng **action sheet hai mục** (PDF có biểu đồ, CSV bảng dữ liệu), chạm là xuất ngay, rồi mở bảng chia sẻ của hệ điều hành.

Mâu thuẫn trong đặc tả cần sửa ở báo cáo LaTeX (chưa sửa):
- `chapters/c2/pr-tu-lanh.tex` dòng 83 ghi UC13 thuộc tầng 3, trong khi dòng 6 và bảng 25 use case ghi tầng 2. Wireflow tạm vẽ UC13 theo tầng 3.
- UC21 bước 5a cho phép xuất báo cáo từ tab Tiêu thụ, nhưng điều kiện trước của UC22 chỉ cho xuất từ báo cáo lãng phí. Wireflow theo UC22.
- UC12 bước 4a đặt thao tác Đã dùng ở cấp lô, còn UC13-B1 đặt ở cấp thực phẩm. Wireflow dùng cả hai: cấp thực phẩm (FEFO) và "Dùng lô này" (B3a).

## Trạng thái các trang của Bảo (14/11/2026, file EDTEAM)

- Đã vẽ xong cả 7 trang theo các quyết định trên: UC11 (16 màn), UC12 (8), UC13 (3), UC14 (3), UC20 (3), UC21 (9), UC22 (5).
- Câu chữ đang gắn `[Chưa có MSG – chờ chốt]`, cần duyệt rồi bổ sung vào Phụ lục C:
  - UC11 · E04: đã nhập tủ từ thiết bị khác.
  - UC11 · E09: xác nhận lưu lô đã quá hạn.
  - UC12 · E01: câu mô tả khi tủ trống.
  - UC21 · E03: thông điệp khích lệ khi không có lãng phí.
  - UC22 · E01: báo lỗi kết xuất.
- Giả định đã xác nhận (15/11/2026): UC11 · E01 "Bỏ qua" giữ mặt hàng ở trạng thái Đã mua.
- Giả định cần chốt:
  - UC12 · E01: "Cất hàng vừa mua" mở UC11 · A2.
  - UC13 · C1: giá trị lãng phí ước tính hiện ngay trong sheet, trước khi xác nhận.

## Quy trình cho mỗi trang

1. Đọc đặc tả UC (tầng 1 ở `chapters/c2/pr-*.tex`, tầng 2–3 ở `backmatter/pl/b-dac-ta-bo-sung.tex`), lấy các bước, biến thể, BR, MSG.
2. Lập frame "Thông tin UC".
3. Vẽ luồng chính, rồi từng biến thể; gắn vùng chạm, mũi tên, nhãn, ghi chú.
4. Vẽ ngoại lệ theo mức của tầng, ghi "Rẽ từ / Sau đó".
5. Tự kiểm tra theo các quy ước trên: tên section, số màn, tên layer, hộp "Chuyển tới", dữ liệu mẫu, phạm vi.

## Việc tồn đọng trên trang của Hiếu (chưa sửa)

- UC08: đổi số màn 05 → A1, 06–07 → B1–B2, 08–09 → C1–C2; cập nhật hộp "Chuyển tới" tương ứng.
- UC08, UC09, UC10, UC19 (và các trang khác của Hiếu): đổi section "P2 – …" thành "Ngoại lệ – …", màn "P2-NN" thành "ENN"; đổi nhãn canvas "P1 · Luồng chính" cho khớp tên layer "Chính".
- UC09: hộp "UC11 (Đức) – Cho vào tủ lạnh" đổi thành `→ UC11 · <số màn> <tên màn>` khi trang UC11 của Bảo có số màn.
- Mọi màn ngoại lệ: thêm dòng "Rẽ từ / Sau đó" vào ghi chú.
- Frame "Thông tin UC" của UC09, UC10, UC19: kiểm tra đủ mục tầng và phụ trách.

# Hi-fi prototype trên Figma (từ 15/11/2026)

File hi-fi: `[DiChoThongMinh] Hi-fi prototype (EDTEAM)`, file key `RlD7y6O8bkxfVWAnRNlSQ6`, truy cập qua Figma MCP bằng tài khoản Education. Ba trang `[Template] … (KHÔNG SỬA VÀO ĐÂY)` là kit gốc (Mobile UI Kit, Components, GreenMaple Logo), không được sửa. Mọi thành viên áp dụng các quy ước dưới đây khi vẽ trang hi-fi.

## Nguyên tắc chung (chốt 15/11/2026)

- **Hi-fi là bản chuẩn.** Lo-fi giữ nguyên như mốc lịch sử, không cập nhật ngược. Chênh lệch giữa hi-fi và lo-fi ghi trong frame "Thông tin UC" của trang hi-fi và trong file này.
- **Thứ tự ưu tiên khi mâu thuẫn:** đặc tả trong báo cáo (`chapters/c2/pr-*.tex`, Phụ lục B, Phụ lục C) > dữ liệu các trang hi-fi đã duyệt > lo-fi. Không tự quyết: liệt kê mâu thuẫn, hỏi người thiết kế, áp dụng phương án được chọn rồi ghi lại. Chỗ nào đặc tả đã quy định rõ thì áp dụng luôn và ghi vào frame thông tin.
- **Câu chữ:** thông báo lấy nguyên văn từ Phụ lục C (`backmatter/pl/c-thong-diep.tex`). Câu chưa có mã MSG giữ nhãn `[Chưa có MSG – chờ chốt]` ngay trong giao diện và ghi chú. Nhãn giao diện mới (ví dụ chip "Riêng của nhóm") ghi vào danh sách cần duyệt.
- **MSG35:** mọi dialog dùng chung tiêu đề "Dữ liệu đã thay đổi", nội dung nguyên văn MSG35 có tên người đổi, nút ghi rõ hành động ("Chọn lại danh sách", "Tải lại bảng xem trước").
- **Người phụ trách:** frame "Thông tin UC" chỉ ghi chủ trang theo tên trang, kể cả khi người khác vẽ hi-fi.

## Bộ component

- Trang `[Template] Exclusive components for DiChoThongMinh` (id `2226:1836`), đặt ngay sau trang Logo. Được phép sửa và bổ sung; khi sửa một component phải kiểm tra lại các màn đang dùng nó.
- Nội dung: 28 icon (Icon/<Tên>, có Heart, Image), 19 bộ component có variant, 16 component đơn: Chip, Button, Tab Pill, Checkbox, Avatar, Icon Button, Home Indicator, Overlay, Field, Stepper, Quantity Input, Dashed Add Row, Option Row, Date Navigator, Sort Button, Tab Item, Tab Bar, App Header, Sub Header, Bottom CTA Bar, Toast, Dialog, Bottom Sheet Header, Banner, Empty State, Stat Strip, Food Row, Shopping Item Row, Meal Card, Week Cell, Review Card, Batch Row, Shortage Row, Ingredient Row, Suggestion Row.
- Thành phần kit dùng trực tiếp: Status Bar `iOS/Status Bar/Black` (`144:330`), Segmented Control/Left (`151:717`, đổi chữ trực tiếp), bàn phím `iOS/Keyboard/Light/Alphabetic` (`144:925`), Header nhóm (`144:165`).
- Màu bổ sung (paint style): Amber/Primary, Amber/Light, Amber/Dark, Red/Primary, Red/Light, Red/Dark, Green/Light, Green/Dark. Không có variable; tô màu bằng paint style.
- Trạng thái dùng chip, luôn kèm nhãn chữ: Còn hạn, Đủ, Đã nấu, Đang mua = Green; Sắp hết hạn, Thiếu = Amber; Đã hết hạn, Không có = Red; Dự kiến, Đang lập, Đã có trong tủ, Riêng của nhóm = Gray. Nút Danger nền Red/Dark.
- Font Inter gán trực tiếp (text style của kit không đọc được font qua API). Ảnh món: khung giữ chỗ Gray/02 với icon Image, không sinh ảnh.
- Màn hi-fi dựng từ instance, không vẽ khung rời. Bộ chọn (vị trí lưu trữ, đơn vị, loại thực phẩm, danh sách đích) dùng bottom sheet.

## Tổ chức trang hi-fi

- Giữ cấu trúc lo-fi: frame "Thông tin UC" rộng 1600 ở (0, 0); dưới đó các section xếp dọc cách nhau 120 px; nhãn section Inter Semi Bold 32 ở (80, 40); màn 375×812 ở x = 80 + 535·i, y = 150; ghi chú rộng 375 ở y = 986.
- Section: `UCxx · A – …`, `UCxx · B – …`, `UCxx · Ngoại lệ – Biến thể A` / `– Biến thể B` (UC có biến thể), hoặc `UCxx · Chính – …` / `UCxx · Ngoại lệ – <chủ đề>` (UC có luồng chính).
- Màn: `UCxx · A1 <tên>`, `UCxx · Exx <tên> (MSGxx)`. Trang lo-fi của Hiếu dùng `P2-NN`: hi-fi đánh số lại thành `Exx` liên tục trong trang, ghi `Lo-fi: P2-NN` trong ghi chú. Màn hi-fi thêm mới (không có ở lo-fi) đặt hậu tố chữ sau màn gốc: `E01b`, `E05b`.
- Frame "Thông tin UC" gồm: tiêu đề `UCxx – <tên>`; dòng "Tác nhân · Tầng ưu tiên · Phụ trách · (Quan hệ) · Bản hi-fi prototype"; "Quy tắc nghiệp vụ" (BR liên quan); "Cách đọc" (tên các flow, điểm chạm giả lập, hộp "Chuyển tới", chú giải màu, dữ liệu mẫu); "Quyết định riêng của bản hi-fi (ngày)".
- Ghi chú dưới màn `Ghi chú · <tên màn>`: màn ngoại lệ mở đầu bằng `Rẽ từ: … Sau đó: …`; tiếp theo các gạch đầu dòng về bước, BR, MSG; dòng `Liên kết: <phần tử> → <màn>`; dòng `Giả lập: …` nếu có điểm chạm giả lập; `Lo-fi: …` nếu đổi số hoặc khác lo-fi.
- Hộp "Chuyển tới" (nét đứt, nền trắng) đặt cạnh phải màn, ngang phần tử được chạm, gồm dòng `Chạm "<nút>"` (thêm `Exx ·` phía trước nếu hộp không nằm ngay cạnh màn nguồn) và `→ UCxx · <số màn> <tên màn>`. Figma không nối được liên kết prototype giữa hai trang, nên mọi đích ở trang UC khác (kể cả trang đã vẽ hi-fi) đều dùng hộp này.

## Bố cục màn

- Status Bar ở (0, 0) luôn nằm trên cùng. Màn có thanh tab: App Header ở y = 44 (không gian, chuông, avatar, tiêu đề 30), Tab Bar ở y = 728. Màn con và biểu mẫu: Sub Header ở y = 44 (icon Close hoặc Chevron Left), nội dung từ y = 104, lề 16, khoảng cách 12 đến 16.
- Thanh nút cố định: Bottom CTA Bar sát đáy (nút chính, nút phụ kiểu Secondary hoặc Ghost, Home Indicator). Toast đặt cách thanh dưới 12 px. Màn không có thanh dưới thì đặt Home Indicator ở y = 778.
- Màn cuộn: nội dung là frame auto-layout dài hơn 812; frame màn đặt `overflowDirection = VERTICAL` và `numberOfFixedChildren` bằng số layer cố định nằm trên cùng (Status Bar, thanh dưới, toast, overlay, sheet). Hàng tab cuộn ngang: frame clip `overflowDirection = HORIZONTAL` chứa hàng auto-layout; muốn hiện tab ở cuối thì dịch hàng `x = 375 − width`.
- Trạng thái overlay (bottom sheet, dialog) vẽ thành màn riêng: nhân bản màn nền, thêm Overlay rồi sheet (bám đáy, `y = 812 − height`) hoặc Dialog (giữa màn). Liên kết điều hướng sang màn đó, không dùng overlay của prototype.
- Màn dùng lại nền của màn khác thì nhân bản màn đã dựng (`clone`) trước khi nối liên kết, để giữ dữ liệu đồng nhất.

## Liên kết prototype

- Mỗi biến thể có một flow starting point tên `UCxx · A – <tên>`, `UCxx · B – <tên>`. Ngoại lệ không có lối vào từ luồng chính thì có flow riêng `UCxx · Exx <tên>`.
- Ngoại lệ có lối vào hợp lý thì mở bằng điểm chạm giả lập (ví dụ chạm ô Hạn dùng → màn lỗi MSG14); màn lỗi có điểm chạm quay về màn gốc. Ghi rõ ở dòng "Giả lập".
- Chuyển cảnh (EASE_OUT): sang màn sâu hơn `MOVE_IN` trái 0,3 s; quay lại `MOVE_OUT` phải 0,3 s; mở biểu mẫu hoặc màn con từ đáy `MOVE_IN` 0,3 s, đóng `MOVE_OUT` xuống đáy; đổi trạng thái, mở sheet, dialog, màn lỗi `DISSOLVE` 0,2 s.
- Gắn liên kết lên phần tử thật (nút trong Bottom CTA Bar, ô Field trong Review Card, `leading` của Sub Header, `close` của sheet, Overlay). Kiểu thiết bị trình chiếu (iPhone) phải chọn tay trong bảng Prototype.

## Quy trình cho mỗi trang hi-fi

1. Đọc trang lo-fi (lấy toàn bộ chữ bằng script chỉ đọc, chụp từng section), đặc tả UC trong báo cáo, MSG trong Phụ lục C, và sổ dữ liệu mẫu bên dưới.
2. Liệt kê mâu thuẫn giữa lo-fi, đặc tả và các trang hi-fi đã duyệt; hỏi người thiết kế trước khi vẽ (tối đa 4 câu mỗi lượt, có phương án khuyến nghị).
3. Dựng frame "Thông tin UC" và section; dựng màn theo section; chụp kiểm tra từng section và sửa lỗi hiển thị (chữ tràn, xuống dòng, sheet lệch đáy).
4. Nối liên kết và flow; đọc lại số liên kết đã lưu.
5. Cập nhật file này: số màn, liên kết, flow, quyết định khác lo-fi, việc còn mở, thay đổi trên trang component.

## Sổ dữ liệu mẫu hi-fi (giữ nhất quán giữa các trang)

- Hôm nay T2 08/12/2025; "Nhóm Gia đình" (Hiếu – Trưởng nhóm, Đức, Mạnh); người thao tác mặc định Hiếu; ngưỡng nhắc N = 3.
- Danh sách mua sắm:
  - "Đi chợ cuối tuần": dự kiến mua 13/12/2025, Đang mua. Rau muống 2 bó (chưa mua); Thịt ba chỉ 0,5 kg (Hiếu mua 17:25, 60.000 ₫); Cà chua 1 kg (Hiếu mua 17:30, 25.000 ₫). Hai mặt hàng đã mua được cất vào tủ ở UC11-A.
  - "Chợ đầu tuần": dự kiến mua hôm nay, Đang mua.
  - "Mua cho tuần 08/12 – 14/12": tạo ở UC10-A, dự kiến mua 08/12/2025, Đang lập: Cá basa 0,5 kg, Cá lóc 0,5 kg, Me 30 g, Cà rốt 0,3 kg.
- Tủ lạnh (UC11 B1, 9 lô · 5 sắp hết hạn · 1 đã hết hạn, cập nhật 15/11/2026): Đậu phụ 2 bìa HSD 07/12 (Đã hết hạn, 8.000 ₫/bìa); Cá lóc 500 g Ngăn mát HSD 09/12; Cà chua 1 kg, 2 lô, HSD gần nhất 09/12; Dứa 200 g Ngăn mát HSD 10/12; Sữa tươi 2 hộp HSD 10/12; Thịt ba chỉ 0,5 kg Ngăn mát HSD 11/12 (nhập 08/12); Rau muống 2 bó HSD 12/12; Trứng gà 10 quả HSD 15/12. Sau UC11-A có thêm Cà chua 1 kg Ngăn rau củ HSD 15/12. UC12–UC14 dùng trạng thái trước UC11-A.
- Hạn gợi ý: cà chua Ngăn rau củ 7 ngày; thịt miếng Ngăn mát 3 ngày, Ngăn đông 120 ngày; sữa tươi Cánh tủ 7 ngày. Thực phẩm riêng mới tạo chưa có hạn gợi ý.
- Công thức "Canh chua cá lóc": 30 phút, bữa trưa, tối, chuẩn 2 khẩu phần; ở 4 khẩu phần: Cá lóc 500 g (Đủ, sắp hết hạn), Dứa 200 g (Đủ), Cà chua 300 g (Đủ), Me 30 g (Không có), Giá đỗ (tùy chọn) 100 g (Không có).
- Lịch tuần 08–14/12: Sáng T2 Bánh mì; Trưa T2 Trứng xào, T3 Rau xào, T6 Canh rau (thiếu); Tối T2 Thịt kho, T3 Cá kho (thiếu Cá basa), T4 Canh chua (thiếu), T5 Trứng xào, T7 Ăn ngoài (không gắn công thức).
- Thực phẩm riêng của nhóm: "Sữa tươi thanh trùng" (Trứng và sữa, tạo ở UC11-E05).
- Hai lô cà chua cũ: 0,4 kg HSD 09/12 và 0,6 kg HSD 14/12 (dùng ở UC19). Trứng gà 10 quả là một lô HSD 15/12.
- Lịch ngày T2 08/12 (UC19): Sáng "Bánh mì" 2 khẩu phần, Đã nấu; Trưa "Trứng xào cà chua" 3 khẩu phần (cần 0,5 kg cà chua, 4 quả trứng); Tối "Thịt kho" 4 khẩu phần, Dự kiến.
- Màn ngoại lệ được phép dùng trạng thái tủ giả định khi sổ dữ liệu không tạo ra được nhánh đó; ghi rõ "giả định" trong ghi chú và frame thông tin (UC10 · E03 Nước dừa; UC19 · E01, E01b).

## Lưu ý kỹ thuật khi dựng bằng Figma MCP

- Gọi `create_session` trước; trước `use_figma` đọc skill qua MCP resource `skill://figma/figma-use/SKILL.md` (và `figma-generate-design` khi dựng màn, `figma-generate-library` khi sửa component), truyền `skillNames` dạng `resource:…`.
- Mỗi lần gọi chỉ chuyển trang một lần. Lần gọi lỗi được hoàn tác toàn bộ, nhưng vẫn đọc lại canvas trước khi chạy lại.
- Thuộc tính chữ của một bộ variant dùng chung giá trị mặc định, nên trang trưng bày hiện cùng một chữ ở mọi variant; khi dùng instance phải đặt lại. Đặt thuộc tính bằng `setProperties` với khóa tìm theo tên (phần trước dấu `#`).
- Instance lồng được expose (nút trong Bottom CTA Bar và Dialog, Field trong Review Card, chip trong Ingredient Row, Quantity Input trong Suggestion Row và Batch Row, nút trong Empty State) được đặt thuộc tính trực tiếp. `isExposedInstance` chỉ đặt được sau khi instance đã nằm trong component.
- Field hiển thị giá trị một dòng, cắt bằng dấu ba chấm: giữ giá trị ngắn. Chữ giữ chỗ dùng State Empty, hoặc đổi màu chữ giá trị sang Gray/03.
- Sau khi đổi kích thước một component, kiểm tra các sheet đang bám đáy (đặt lại `y = 812 − height`).

## UC11 hi-fi (Bảo, xong 15/11/2026)

- Trang `Bảo_Quản lý thực phẩm trong tủ lạnh (UC11)` (id `2223:1836`): 19 màn, 35 liên kết, 4 flow (A, B, E01, E04).
- Quyết định khác lo-fi:
  - A1 dùng nhãn "Dự kiến mua: 13/12/2025" thay "Ngày mua" (áp dụng cho mọi trang có danh sách mua sắm).
  - E01 "Bỏ qua": mặt hàng vẫn ở trạng thái Đã mua (đã xác nhận). Thêm màn E01b.
  - E05 đồng bộ theo từ khóa "sữa t" (Sữa tươi thanh trùng, Trứng và sữa). Thêm màn E05b; Ngày hết hạn để trống, bắt buộc nhập.
  - E09 "Vẫn lưu" dẫn tới màn E09b (lô Đã hết hạn).
- Food Row kiểu Card: chip nằm dưới dòng thông tin (đã sửa trên trang component).
- Còn mở: nhãn chip "Riêng của nhóm" (E05b) cần duyệt; "Chọn thực phẩm" ở E01 chưa có màn đích; "Xác nhận" ở E01b và "Lưu" ở E05b chưa có màn kết quả riêng; "Xem tủ lạnh", "Về danh sách" chờ trang UC12, UC09 hi-fi.

## UC10 hi-fi (vẽ 15/11/2026, trang của Hiếu)

- Trang `Hiếu_Quản lý danh sách mua sắm (UC10)` (id `227:103`): 10 màn, 15 liên kết, 5 flow (A, B, E01, E03, E04). Ngoại lệ đánh số lại E01–E04 (lo-fi P2-01 → P2-04), tách section theo biến thể.
- Đã duyệt, khác lo-fi:
  - Ngày dự kiến mua đề xuất 08/12/2025 theo bước 5 (lo-fi 09/12).
  - Danh sách đích mặc định ở B2 là "Chợ đầu tuần" (ngày dự kiến mua gần nhất, bước B2).
  - Dữ liệu đồng bộ UC11: Cá kho cần "Cá basa 0,5 kg" thay Thịt ba chỉ; Cà chua ở công thức là Đủ; "Đi chợ cuối tuần" Đang mua.
  - Sheet biến thể B không cho sửa số lượng (bước B3).
- Áp dụng theo đặc tả: A2 hiện banner món không gắn công thức (bước 2a).
- Thêm icon Heart, Image vào bộ component. Bottom Sheet Header cho tiêu đề và phụ đề tự xuống dòng.
- Còn mở: "Gộp" ở E02 và "Thêm" ở E03 chưa có màn kết quả riêng; "Mở danh sách" (B3) chờ trang UC09 hi-fi. Cần báo Hiếu các thay đổi dữ liệu và đánh số.

## UC19 hi-fi (vẽ 15/11/2026, trang của Hiếu)

- Trang `Hiếu_Quản lý kế hoạch bữa ăn (UC19)` (id `227:107`): 8 màn, 13 liên kết, 4 flow (Chính, E01, E03, E04). Ba section: Chính (01–03); Ngoại lệ – Thiếu tồn kho và lô hết hạn (E01, E01b); Ngoại lệ – Bỏ qua trừ kho, xung đột, đã nấu ở thiết bị khác (E02–E04). Lo-fi P2-01 → E01, P2-02 → E02, P2-03 → E03.
- Đã duyệt, khác lo-fi:
  - Bữa sáng T2 là "Bánh mì" Đã nấu (đồng bộ lịch tuần UC10); lo-fi để trống.
  - E01, E01b dùng trạng thái tủ giả định (Cà chua còn 0,3 kg; Trứng gà chỉ còn lô HSD 06/12).
  - Thêm E01b (4a "Bỏ qua": 0,2 kg dùng nguồn ngoài tủ, có Hoàn tác) và E04 (6b: Đức đã xác nhận nấu lúc 11:40, banner).
  - 5a chỉ dùng toast MSG10; thẻ món ghi "Không trừ kho".
  - Dialog MSG35 tiêu đề "Dữ liệu đã thay đổi".
- Câu `[Chưa có MSG – chờ chốt]` mới: UC19 · E01b ("0,2 kg dùng nguồn ngoài tủ."), UC19 · E04 ("Đức đã xác nhận nấu món này lúc 11:40 – không trừ kho lần nữa.").
- "Bổ sung tồn kho" dùng hộp "Chuyển tới → UC11 · B2". Cần báo Hiếu các thay đổi dữ liệu và đánh số.

## UC12–UC14 hi-fi (Bảo, vẽ xong 15/11/2026)

- Trang hi-fi: UC12 `2281:4385`, UC13 `2281:4386`, UC14 `2281:4387`.
- UC12: 9 màn (A1–A3; B1, B2, B2b; E01–E03), 18 liên kết, 3 flow (A, B, E01). B2b là trạng thái đã cuộn của B2 để thấy món gợi ý trên canvas. E02 mở bằng thao tác kéo (On drag) trên dòng Cà chua ở B2. A1 nhân bản từ UC11 · B1.
- UC13: 11 màn (A1; B1–B4; C1–C3; E01–E03), 23 liên kết, 4 flow (A, B, C, E01). Đánh số lại so với lo-fi: 01 → A1, lo-fi B1 → B2, lo-fi C1 → C2; B1, C1 là màn chi tiết thực phẩm dựng lại để prototype liền mạch; chạm ⋮ trên lô đi thẳng tới sheet (giả lập, bỏ qua UC12 · A3). E01 dùng lô Thịt ba chỉ đổi sang Ngăn đông (hạn mới 07/04/2026).
- UC14: 3 màn (01 Màn hình khóa, 02 Trang chủ có chuông, 03 Hộp thư), 2 liên kết, 2 flow (màn hình khóa; hộp thư). Đích UC12 · B2 dùng hộp "Chuyển tới".
- Trang component: thêm Lot Row (3 variant theo Status), Recipe Suggestion Card, Notification Row (Chưa đọc, Đã đọc), Push Notification, Search Bar, Home Expiry Card. Status Bar trắng của kit: `144:379`. Icon ứng dụng lấy ảnh từ trang GreenMaple Logo (`222:1871`).
- Lưu ý kỹ thuật: ID paint style có dấu phẩy ở cuối (`S:<key>,`), lấy bằng `getLocalPaintStylesAsync()` theo tên, không gõ tay. Gọi `resize()` trước rồi mới đặt `primaryAxisSizingMode`/`counterAxisSizingMode = 'AUTO'`. Nhân bản màn từ trang khác thì xóa các liên kết trỏ sang trang cũ (kể cả lớp con của instance). Đặt `flowStartingPoints` thì lọc trùng `nodeId`. Trigger On drag không nhận DISSOLVE.
- Còn mở: UC13 · B4 "Xác nhận" chưa có màn kết quả riêng; UC13 · E03 "Vẫn dùng lô này" không có màn đích; báo cáo LaTeX cần sửa dòng 195 `pr-tu-lanh.tex` (UC13 tầng 2).
- Câu `[Chưa có MSG – chờ chốt]` mới: UC12 · E01 (tủ trống), UC13 · E01 (hỏi cập nhật hạn khi đổi vị trí), UC13 · E03 (hỏi dùng lô quá hạn), UC13 · C3 (toast giá trị lãng phí), UC14 câu nhắc tổng hợp.
- Dữ liệu tủ: bổ sung Cá lóc 500 g Ngăn mát HSD 09/12 (còn 1 ngày) và Dứa 200 g Ngăn mát HSD 10/12 (còn 2 ngày) để tủ đủ 9 lô (Đậu phụ 1, Cà chua 2, Sữa tươi 1, Thịt ba chỉ 1, Rau muống 1, Trứng gà 1, Cá lóc 1, Dứa 1). Thống kê: 9 lô · 5 sắp hết hạn · 1 đã hết hạn. Sửa UC11 · B1 cho khớp (đã duyệt).
- Mốc dữ liệu UC12–14: trạng thái tủ **trước UC11-A** (Cà chua 1 kg, 2 lô 0,4 kg HSD 09/12 và 0,6 kg HSD 14/12).
- UC12-B gợi ý 3 món: Canh chua cá lóc, Trứng xào cà chua, Thịt kho (đồng bộ UC18).
- UC13 vẽ theo **tầng 2**: A, B, C, màn B3a "Dùng lô này", 3 ngoại lệ (B4a MSG17, B4b chỉ còn lô quá hạn, 3a đổi vị trí hỏi cập nhật hạn). Lo-fi `01` đổi thành `A1`.
- UC13-C: giá trị lãng phí hiện **sau khi xác nhận** (bước C4), trong toast kèm MSG10, gắn `[Chưa có MSG – chờ chốt]`. Giả định Đậu phụ cất từ danh sách mua ngày 05/12, 8.000 ₫/bìa.
- UC12 · E01 "Cất hàng vừa mua" → UC11 · A2 (đã xác nhận).
- Menu ⋮ của lô và bộ chọn Sắp xếp dùng bottom sheet (Option Row).
- Câu nhắc UC14: "6 thực phẩm cần dùng sớm: Đậu phụ (quá hạn 1 ngày), Cá lóc (còn 1 ngày), Cà chua (còn 1 ngày), Dứa (còn 2 ngày), Sữa tươi (còn 2 ngày) và 1 thực phẩm khác." Nhãn `[Chưa có MSG – chờ chốt]` hiện trong Hộp thư và ghi chú; màn hình khóa chỉ ghi ở ghi chú.

## UC20–UC22 hi-fi (Bảo, vẽ xong 15/11/2026)

- Trang hi-fi: UC20 `2281:2671`, UC21 `2281:2672`, UC22 `2281:2673`.
- UC20 (tầng 3): 3 màn (01 Trang chủ, 02 Kết quả tìm "ca chua", 03 Bảng lọc), 8 liên kết, 1 flow.
- UC21: 10 màn (A1 menu avatar, A2 tab Mua sắm, A3 tab Tiêu thụ; B1, B1b đã cuộn, B2 sheet khoảng ngày, B3 khoảng 01/09 – 08/12; E01 MSG25, E02 MSG26, E03 không có lô bị bỏ), 29 liên kết, 3 flow (A, B, E03). Ba tab chuyển qua lại bằng thanh tab.
- UC22: 5 màn (01 action sheet, 02 bảng chia sẻ, E01 lỗi kết xuất, E02 xem trước PDF, E03 đóng không lưu), 5 liên kết, 3 flow (Chính, E01, E02). Nền các màn là UC21 · B1 nhân bản; "Hủy", "Đóng", lưu xong dẫn về UC21 · B1 bằng hộp "Chuyển tới".
- Menu avatar gộp với lo-fi UC02 (đã duyệt): Hồ sơ cá nhân, Cài đặt, Đổi mật khẩu, Thống kê, Đăng xuất. Cần báo Mạnh thêm mục Thống kê khi vẽ hi-fi UC02. Hộp "Chuyển tới" trỏ UC04 · Profile, UC04 · Reminder Settings, UC03 · Đổi mật khẩu, UC02 · Logout Confirmation (tên màn lo-fi của Mạnh).
- Tự điều chỉnh dữ liệu cho khớp sổ (ghi trong frame thông tin): tab Tiêu thụ vẽ xu hướng theo ngày, nhóm khối lượng (kg); E02 dùng Tuần này · Hải sản (tuần này đã có bữa nấu); E03 dùng khoảng 24/11 – 30/11/2025 (Đậu phụ bị bỏ 08/12). Khoảng 01/09 – 08/12: Rau muống 6 lần 60.000 ₫, Đậu phụ 3 lần 48.000 ₫, Sữa tươi 2 lần 100.000 ₫, Hành lá 2 lần thiếu giá, Bánh mì 1 lần 23.000 ₫; lý do Hết hạn 10 · Hỏng 3 · Khác 1.
- Biểu đồ: một chuỗi dùng Green/Primary kèm nhãn số; nhiều nhóm dùng paint style mới Chart/Series 1–3 (bảng màu mẫu của skill dataviz, 3 màu đầu đã kiểm tra CVD; script kiểm tra không chạy được vì máy chưa có Node) và Gray/03 cho "Khác". Thịt = Series 1, Rau củ = Series 2, Trứng và sữa = Series 3 ở mọi biểu đồ.
- Trang component: thêm Segmented Tabs (3 mục, variant Active=1/2/3), Metric Card, Report Row; Search Bar thêm thuộc tính "Hiện nút xóa"; Empty State: tiêu đề tự xuống dòng, căn giữa.
- Câu `[Chưa có MSG – chờ chốt]` mới: UC21 · E03 (khích lệ khi không có lãng phí), UC22 · E01 (lỗi kết xuất).
- Còn mở: UC20 không vẽ thẻ bộ lọc đang áp dụng (3a, tầng 3); báo cáo LaTeX cần sửa tên UC20 ở Phụ lục B và bước 5a của UC21.
- UC20 · 02 tìm "ca chua": nhóm Công thức gồm 3 món xếp theo mức khớp: Cà chua nhồi thịt (tiền tố), Trứng xào cà chua (một phần), Canh chua cá lóc (khớp nguyên liệu).
- UC20 · 03 Bảng lọc đặt trên kết quả tìm, số đếm theo kết quả (Rau củ 3, loại khác 0 thì mờ); giữ đủ ba nhóm loại, vị trí, trạng thái hạn dùng.
- Số liệu lãng phí tháng 12: lô thiếu đơn giá là "Hành lá 1 bó" (nhập tay, Hết hạn), thay "Rau thơm các loại". Lý do: Hết hạn 4 · Hỏng 1 · Khác 0; 5 lô · 86.000 ₫ · 10% (5/50).
- Biểu đồ UC21 và tệp PDF UC22 vẽ biểu đồ thật với số liệu mẫu khớp thẻ chỉ số.
- Menu avatar (UC21 · A1) dùng bottom sheet.
- "Bị bỏ nhiều nhất": tối đa 5 mục; tháng 12 có 4 (Hành lá ghi "chưa đủ thông tin giá").
- Tên UC20 theo bảng 25 use case ("Tìm kiếm và lọc thực phẩm, món ăn"); Phụ lục B đặt tên "Lọc thực phẩm theo danh mục" – cần sửa báo cáo.

## Việc chờ ở các trang hi-fi tiếp theo

- Khi vẽ UC08, UC09: dùng nhãn "Dự kiến mua"; các nút dẫn sang UC10, UC11 dùng hộp "Chuyển tới" (không liên kết được giữa các trang).
- Danh sách câu chờ chốt của bản hi-fi cần duyệt rồi bổ sung Phụ lục C: UC11 · E04, UC11 · E09, chip "Riêng của nhóm" (UC11 · E05b), UC19 · E01b, UC19 · E04, UC12 · E01, UC13 · E01, UC13 · E03, UC13 · C3, UC14 câu nhắc, UC21 · E03, UC22 · E01.
- UC16 · 01 và UC17 · A2 (đích của UC12 · B2) đang theo số màn lo-fi; khi vẽ hi-fi UC16, UC17 cần giữ số này hoặc sửa hộp "Chuyển tới" ở UC12.
- Sổ dữ liệu: tủ có thêm Cá lóc 500 g (Ngăn mát, HSD 09/12) và Dứa 200 g (Ngăn mát, HSD 10/12); Đậu phụ có đơn giá 8.000 ₫/bìa (giả định cất từ danh sách mua 05/12). Gợi ý hàng đầu: Canh chua cá lóc (thiếu me), Trứng xào cà chua, Thịt kho.

# Tiến độ hi-fi của Hiếu và Mạnh (quét 28/11/2026)

Nguồn: quét chỉ đọc file `RlD7y6O8bkxfVWAnRNlSQ6` bằng `get_metadata` và `use_figma`, không sửa gì trên Figma. "Liên kết" là tổng số reaction prototype trên màn và các lớp con, tính cả lớp ẩn nên chỉ là số xấp xỉ. Chưa chụp ảnh kiểm tra nội dung từng màn. Trang của Bảo đã ghi ở các mục UC11 đến UC22 phía trên, không quét lại.

Ba trang `Hiếu_Task flow`, `Hiếu_User flow`, `Hiếu_Information Architecture` (id `2408:2123`, `2408:2122`, `2408:2124`) hiện **trống** (0 node).

## Hiếu: UC08–UC10, UC15–UC19 (đúng quy ước hi-fi: section, màn 375×812, flow, liên kết)

| Trang | Id | Màn | Liên kết | Flow | Ghi chú |
|---|---|---|---|---|---|
| UC08 Quản lý danh sách mua sắm | `227:101` | 21 | 26 | 13 | Section: Chính (01–04b), A Sao chép (A1, A1b), B Phân công (B1, B1b, B2), C Lịch sử (C1, C2), 3 section Ngoại lệ (E01–E09). Đã đổi số màn theo quy ước A/B/C. |
| UC09 Đánh dấu đã mua | `227:102` | 7 | 9 | 5 | Chính 01–03; Ngoại lệ E01–E04 (MSG12, MSG35, MSG33, hoàn tác). |
| UC10 Bổ sung nguyên liệu thiếu | `227:103` | 10 | 15 | 5 | Đã ghi ở mục "UC10 hi-fi" phía trên. |
| UC15 Quản lý công thức | `2281:5266` | 8 | 7 | 6 | Chính (01, 02b, 02), A1, B1, Ngoại lệ E01–E03. **A1 (Sửa công thức) và B1 (Yêu thích) chưa có liên kết nào.** |
| UC16 Xem công thức, đối chiếu | `227:104` | 5 | 5 | 3 | Chính 01, 01b, 02 (đổi khẩu phần 4 → 6); E01, E02. |
| UC17 Quản lý lịch bữa ăn | `227:105` | 12 | 16 | 7 | A1–A3, B1, C1, C1b, C2, C2b, E01, E02, E02b, E03. |
| UC18 Gợi ý món ăn | `227:106` | 5 | 7 | 3 | Chính 02, 01, 03 (thứ tự section chưa theo số); E01, E02 (MSG31). |
| UC19 Xác nhận đã nấu | `227:107` | 8 | 13 | 4 | Đã ghi ở mục "UC19 hi-fi" phía trên. |

Nhận xét:
- UC10 và UC19 khớp số liệu đã ghi. UC08, UC09, UC15, UC16, UC17, UC18 **chưa có mục ghi chú riêng** trong file này: cần ghi quyết định khác lo-fi, câu `[Chưa có MSG – chờ chốt]` và việc còn mở của từng trang khi Hiếu xác nhận.
- Việc tồn đọng ở mục "Việc tồn đọng trên trang của Hiếu" (đổi P1/P2, đánh số lại UC08) có vẻ đã được xử lý: tên section và màn đã theo `UCxx · A/B/C/Exx`. Chưa kiểm tra dòng "Rẽ từ / Sau đó", hộp "Chuyển tới" và frame "Thông tin UC" (có ở cả 8 trang, cao 523 đến 714 px).
- UC18 để màn 02 trước màn 01 trong section Chính; kiểm tra lại thứ tự đọc.
- Hộp "Chuyển tới" sang UC11 (UC09, UC10, UC19) cần đối chiếu số màn với trang UC11 của Bảo.

## Mạnh: UC01–UC07, UC23–UC25 (chưa theo quy ước hi-fi của file)

Các trang của Mạnh dùng bộ khung khác hẳn quy ước: **màn Android 360×900** (appbar Roboto, system-bar), tên `UCxx - <tên tiếng Anh>`, không có frame "Thông tin UC", không có section, không đánh số `01/A1/E01`, hầu hết trang chưa có flow starting point, và dùng nhiều lớp "UI Kit / …" thay cho bộ component `[Template] Exclusive components`. Mũi tên và nhãn luồng là vector vẽ tay, ngoài ra có liên kết prototype thật.

| Trang | Id | Màn | Liên kết | Flow | Nội dung |
|---|---|---|---|---|---|
| UC01 Đăng ký và xác thực | `239:1836` | 10 | 49 | 1 (`Flow 1`) | Đăng ký, OTP, thành công, đăng nhập; lỗi dữ liệu, email trùng, OTP sai, OTP hết hạn; gửi lại OTP (2 trạng thái). |
| UC02 Đăng nhập, đăng xuất | `239:1837` | 10 | 76 | 3 | Đăng nhập, lỗi, chưa xác thực, khóa tài khoản, đang tải, hiện mật khẩu, Trang chủ, menu tài khoản, xác nhận đăng xuất, sau đăng xuất. Ba khung "handoff" sang UC01, UC03. |
| UC03 Đặt lại, đổi mật khẩu | `239:1838` | 20 | 117 | 2 (A Quên mật khẩu, B Đổi mật khẩu) | 18 màn UC03 (quên, OTP, đặt lại, đổi, các lỗi, bảo mật tài khoản) và 2 màn UC02 đăng nhập lại sau đặt lại/đổi. |
| UC04 Hồ sơ, nhắc nhở | `239:1839` | 11 | 68 | 0 | Hồ sơ, sửa, lỗi, chọn avatar, thiết lập nhắc nhở (4 trạng thái), hướng dẫn cấp quyền thông báo, Trang chủ trước. |
| UC05 Tạo nhóm, xem thành viên | `239:1843` | 7 | 21 | 0 | Dashboard (có/không có nhóm), tạo nhóm (+lỗi), chi tiết nhóm (2 trạng thái), hoạt động nhóm. Khung đích UC06, UC07 là hộp chữ. |
| UC06 Mời, tham gia nhóm | `239:1844` | 14 màn thật (16 khung, gồm 1 khung ẩn `Navigation Connectors` và 1 khung `.` chứa mũi tên) | 40 | 0 | Nhập mã, quét QR, xem trước nhóm, thành công, 3 lỗi (không hợp lệ, hết hạn, thu hồi), màn mã mời + 5 trạng thái (đã chép, chia sẻ mã, chia sẻ QR, tạo lại mã, xác nhận thu hồi, đã thu hồi). |
| UC07 Rời nhóm, xóa thành viên, chuyển quyền | `239:1845` | 24 (gắn nhãn `Hi-fi`) | 55 | 0 | Quản lý thành viên (nhiều trạng thái trưởng nhóm), xóa, rời, chuyển quyền (Hà, An), giải tán, kết quả, menu hành động, quay về UC05. |
| UC23 Danh mục dùng chung | `239:1840` | 12 màn thật (13 khung, gồm khung `.` chứa mũi tên) | 47 | 0 | Danh mục thực phẩm, đơn vị, công thức mẫu: danh sách, sửa, ngừng dùng/ẩn, xuất bản, xem trước, kết quả. |
| UC24 Quản lý tài khoản người dùng | `239:1841` | 9 màn thật (10 khung, gồm khung `.`) | 39 | 0 | Danh sách, tìm kiếm, chi tiết, khóa (lý do bắt buộc, lỗi thiếu lý do), mở khóa, cấp/thu hồi Admin, chặn Admin cuối cùng, kết quả. |
| UC25 Cấu hình hệ thống | `239:1842` | 1 | 0 | 0 | Màn chỉ đọc giải thích cơ chế cấu hình. Đủ cho tầng 3. |

Vấn đề cần xử lý với các trang của Mạnh (chưa sửa, cần hỏi Mạnh hoặc người thiết kế trước):
1. **Khác quy ước hi-fi**: kích thước màn (360×900 so với 375×812), nền tảng Android so với iPhone, thiếu "Thông tin UC", thiếu section, không đánh số màn, chưa dùng bộ component dùng chung và font Inter. Cần quyết định dựng lại hay chấp nhận ngoại lệ cho các trang UC01–UC07, UC23–UC25 (và khi vẽ UC02 hi-fi phải thêm mục Thống kê vào menu avatar, theo ghi chú ở mục UC20–UC22).
2. **Thiếu flow starting point** ở UC04 đến UC07, UC23 đến UC25. UC01 chỉ có `Flow 1`; UC02 có 3 flow tên `… 1/2/3`.
3. **UC06 có quét mã QR và chia sẻ mã QR** để mời nhóm. Đây khác với quét mã vạch thực phẩm (MR04, đã bỏ), nhưng cần xác nhận đặc tả UC06 (`pr-*.tex`) có yêu cầu QR không; nếu không thì thuộc ngoài phạm vi.
4. **UC23 và UC24 dựng từ khung của UC05 (nhân bản)**: còn nhiều lớp ẩn mang tên cũ (`Group card`, `Leader note`, `Create group`, `Join group (UC06)`), một số màn xác nhận vẫn giữ tên nút cũ (`Submit create group`, `Cancel create`), và màn UC23 · Recipe Preview có nút `Join group`. Nội dung hiển thị là khối chữ, chưa là thành phần giao diện thật. Cần dọn lớp thừa và đổi tên layer.
5. **UC23 trên Figma có phạm vi lớn hơn bảng 25 use case** (danh mục thực phẩm, đơn vị, công thức mẫu; trạng thái Ngừng dùng/Ẩn/Xuất bản): kiểm tra đối chiếu Phụ lục B. UC23 và UC24 là tầng 3, quy ước chỉ vẽ 1 đến 3 màn chính, không ngoại lệ; hiện vẽ 12 và 9 màn.
6. **UC24 · User Detail ghi "Không xem dữ liệu nhóm gia đình"** và có nhánh Admin cuối cùng: đối chiếu BR23 và đặc tả UC24.
7. **UC03 chứa 2 màn UC02** (`Login - Reauthentication After Reset/Change`) như đích điều hướng; theo quy ước nên là hộp "Chuyển tới → UC02 · …".
8. **UC07 có 24 màn nhưng không có flow nào**, dù UC07 là tầng 2 (tối đa 3 ngoại lệ): trang vẽ nhiều hơn mức này thì giữ, không xóa bớt.
9. **UC04 là use case tầng 1** (đặc tả và kiểm thử đầy đủ) nhưng chưa có flow và nhiều màn trạng thái; cần đối chiếu với mọi nhánh mở rộng trong đặc tả (ngưỡng nhắc N, quyền thông báo).
10. Tên trang UC05–UC07 là "Quản lý nhóm GĐ", UC01–UC04 là "Xác thực và quản lý tài khoản", UC23–UC25 là "Quản trị hệ thống": chưa khớp tên trong bảng 25 use case (ví dụ UC05 "Tạo nhóm và xem thành viên"). Tên trang theo quy ước là `<Người phụ trách>_<Nhóm chức năng> (UCxx)` nên có thể giữ.

## Việc tiếp theo đề xuất (chờ xác nhận)

- Hỏi Mạnh: dựng lại hi-fi theo quy ước iPhone 375×812 hay giữ nguyên bản Android; mức ưu tiên UC04, UC06 (tầng 1) trước.
- Bổ sung vào file này các mục ghi chú cho UC08, UC09, UC15–UC18 sau khi Hiếu xác nhận quyết định thiết kế và câu `[Chưa có MSG – chờ chốt]`.
- Nối liên kết cho UC15 · A1, B1; kiểm tra lại thứ tự màn ở UC18.

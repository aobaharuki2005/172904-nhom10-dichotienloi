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
- **Câu chữ chưa có mã MSG:** người vẽ được đề xuất câu cụ thể, nhưng phải gắn nhãn `[Chưa có MSG – chờ chốt]` trong màn và ghi chú. Các câu này cần được duyệt rồi bổ sung vào Phụ lục C. *[Hết hiệu lực 28/11/2026: áp dụng cho hi-fi theo bốn loại a–d, không bổ sung Phụ lục C]*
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
- **Nút "Xuất báo cáo" chỉ có ở tab Lãng phí**, theo điều kiện trước của UC22. *[Hết hiệu lực 28/11/2026: UC21 · A3 cũng có "Xuất báo cáo" theo bước 5a và backend]*
- Chọn định dạng xuất bằng **action sheet hai mục** (PDF có biểu đồ, CSV bảng dữ liệu), chạm là xuất ngay, rồi mở bảng chia sẻ của hệ điều hành.

Mâu thuẫn trong đặc tả cần sửa ở báo cáo LaTeX (chưa sửa): *[Hết hiệu lực 28/11/2026: không sửa LaTeX, hi-fi theo nguồn chuẩn]*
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
- **Từ 28/11/2026, đặc tả và backend đã chốt, cố định:** đặc tả trong báo cáo LaTeX (chương 2, chương 3, Phụ lục B, C, F) và backend đã hiện thực (`backend/api/openapi.json`, code trong `backend/internal/modules`) là nguồn chuẩn. Hi-fi bắt buộc refactor theo hai nguồn này. **Không sửa báo cáo LaTeX** để khớp hi-fi; các mục "cần sửa báo cáo LaTeX" ghi trong file này nay được xử lý bằng cách sửa hi-fi. Chữ do backend sinh (thông báo đẩy, hộp thư) lấy nguyên văn từ code backend. Màn hi-fi không hiển thị dữ liệu mà API không trả về.
- **Câu chữ (sửa 28/11/2026):** thông báo lấy nguyên văn từ Phụ lục C (`backmatter/pl/c-thong-diep.tex`); chữ do backend sinh lấy nguyên văn từ code. Không dùng nhãn `[Chưa có MSG – chờ chốt]` và không thêm MSG vào Phụ lục C: câu không có MSG xử lý theo bốn loại a–d ở mục "Chữ đang gắn `[Chưa có MSG – chờ chốt]`" (phần Refactor).
- **MSG35:** mọi dialog dùng chung tiêu đề "Dữ liệu đã thay đổi", nội dung nguyên văn MSG35 với `{tên}` luôn là "người khác" (lỗi 409 không trả tên, sửa 28/11/2026), nút ghi rõ hành động ("Chọn lại danh sách", "Tải lại bảng xem trước").
- **Người phụ trách:** frame "Thông tin UC" chỉ ghi chủ trang theo tên trang, kể cả khi người khác vẽ hi-fi.

## Bộ component

- Trang `[Template] Exclusive components for DiChoThongMinh` (id `2226:1836`), đặt ngay sau trang Logo. Được phép sửa và bổ sung; khi sửa một component phải kiểm tra lại các màn đang dùng nó.
- Nội dung: 28 icon (Icon/<Tên>, có Heart, Image), 19 bộ component có variant, 16 component đơn: Chip, Button, Tab Pill, Checkbox, Avatar, Icon Button, Home Indicator, Overlay, Field, Stepper, Quantity Input, Dashed Add Row, Option Row, Date Navigator, Sort Button, Tab Item, Tab Bar, App Header, Sub Header, Bottom CTA Bar, Toast, Dialog, Bottom Sheet Header, Banner, Empty State, Stat Strip, Food Row, Shopping Item Row, Meal Card, Week Cell, Review Card, Batch Row, Shortage Row, Ingredient Row, Suggestion Row.
- Bổ sung sau 15/11/2026: Lot Row, Recipe Suggestion Card, Notification Row, Push Notification, Search Bar (có "Hiện nút xóa"), Home Expiry Card (UC12–UC14); Segmented Tabs, Metric Card, Report Row (UC21); Switch, Slider (UC04); QR Code (UC06). Paint style Chart/Series 1–3 cho biểu đồ.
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

- Hôm nay T2 08/12/2025; "Nhóm Gia đình" (Hiếu – Trưởng nhóm, Đức, Mạnh; 3/10 thành viên); người thao tác mặc định Hiếu; ngưỡng nhắc N = 3.
- Loại thực phẩm (seed backend, chốt 28/11/2026): chỉ **Rau củ** (Cà chua, Rau muống, Hành lá, Giá đỗ) và **Thực phẩm khác** (mọi thực phẩm còn lại). Biểu đồ: Rau củ = Chart/Series 2, Thực phẩm khác = Chart/Series 1.
- Người dùng và tài khoản: Lan (lan@example.com, người dùng mới, kịch bản nối tiếp ngày 08/12 ở UC06-B → UC07-A → UC05-B → UC06 · E08 → UC07 · E03); "Nhóm Bạn cùng phòng" do Lan tạo; email hieu@, duc@, manh@example.com; quản trị viên avatar "A"; tài khoản Quân (quan@example.com, Bị khóa, UC24). Màn không hiển thị ngày tham gia, ngày tạo nhóm, ngày tạo tài khoản (API không trả).
- Mã mời: A7K9 2MXQ (hết hạn 10:14 10/12/2025), mã mới R3T8 PL5D, mã hết hạn giả định KD82 PQ4M; liên kết `dctl.app/moi/A7K92MXQ`.
- Danh sách mua sắm:
  - "Đi chợ cuối tuần": dự kiến mua 13/12/2025, Đang mua. Rau muống 2 bó (chưa mua); Thịt ba chỉ 0,5 kg (Hiếu mua 17:25, 60.000 ₫); Cà chua 1 kg (Hiếu mua 17:30, 25.000 ₫). Hai mặt hàng đã mua được cất vào tủ ở UC11-A.
  - "Chợ đầu tuần": dự kiến mua hôm nay, Đang mua. Giả định: Nước mắm 1 chai, Gạo 5 kg, Hành lá 1 bó (Mạnh mua 07:50, 10.000 ₫); sau UC10 · B3 có thêm Me 30 g (UC10 · B4).
  - "Mua cho tuần 08/12 – 14/12": tạo ở UC10-A, dự kiến mua 08/12/2025, Đang lập: Cá basa 0,5 kg, Cá lóc 0,5 kg, Me 30 g, Cà rốt 0,3 kg.
- Tủ lạnh (UC11 B1, 9 lô · 5 sắp hết hạn · 1 đã hết hạn, cập nhật 15/11/2026): Đậu phụ 2 bìa HSD 07/12 (Đã hết hạn, 8.000 ₫/bìa); Cá lóc 500 g Ngăn mát HSD 09/12; Cà chua 1 kg, 2 lô, HSD gần nhất 09/12; Dứa 200 g Ngăn mát HSD 10/12; Sữa tươi 2 hộp HSD 10/12; Thịt ba chỉ 0,5 kg Ngăn mát HSD 11/12 (nhập 08/12); Rau muống 2 bó HSD 12/12; Trứng gà 10 quả HSD 15/12. Sau UC11-A có thêm Cà chua 1 kg Ngăn rau củ HSD 15/12. UC12–UC14 dùng trạng thái trước UC11-A.
- Hạn gợi ý: cà chua Ngăn rau củ 7 ngày; thịt miếng Ngăn mát 3 ngày, Ngăn đông 120 ngày; sữa tươi Cánh tủ 7 ngày. Thực phẩm riêng mới tạo chưa có hạn gợi ý.
- Công thức "Canh chua cá lóc": 30 phút, bữa trưa, tối, chuẩn 2 khẩu phần; ở 4 khẩu phần: Cá lóc 500 g (Đủ, sắp hết hạn), Dứa 200 g (Đủ), Cà chua 300 g (Đủ), Me 30 g (Không có), Giá đỗ (tùy chọn) 100 g (Không có).
- Lịch tuần 08–14/12: Sáng T2 Bánh mì; Trưa T2 Trứng xào, T3 Rau xào, T6 Canh rau (thiếu); Tối T2 Thịt kho, T3 Cá kho (thiếu Cá basa), T4 Canh chua (thiếu), T5 Trứng xào, T7 Ăn ngoài (không gắn công thức).
- Thực phẩm riêng của nhóm: "Sữa tươi thanh trùng" (Thực phẩm khác, tạo ở UC11-E05).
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
- Còn mở: nhãn chip "Riêng của nhóm" (E05b) cần duyệt; "Chọn thực phẩm" ở E01 chưa có màn đích; "Xác nhận" ở E01b và "Lưu" ở E05b chưa có màn kết quả riêng; "Xem tủ lạnh", "Về danh sách" chờ trang UC12, UC09 hi-fi. *[Hết hiệu lực 28/11/2026: chip "Riêng của nhóm" là chữ giao diện (loại c); các nút còn lại xem "Việc còn mở" ở giai đoạn 4]*

## UC10 hi-fi (vẽ 15/11/2026, trang của Hiếu)

- Trang `Hiếu_Quản lý danh sách mua sắm (UC10)` (id `227:103`): 10 màn, 15 liên kết, 5 flow (A, B, E01, E03, E04). *[28/11/2026: 11 màn, 17 liên kết sau khi thêm B4; "Mở danh sách" → B4]* Ngoại lệ đánh số lại E01–E04 (lo-fi P2-01 → P2-04), tách section theo biến thể.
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
- Câu `[Chưa có MSG – chờ chốt]` mới: UC19 · E01b ("0,2 kg dùng nguồn ngoài tủ."), UC19 · E04 ("Đức đã xác nhận nấu món này lúc 11:40 – không trừ kho lần nữa."). *[Hết hiệu lực 28/11/2026: xem "Chữ đang gắn `[Chưa có MSG – chờ chốt]`" ở mục Refactor; nhãn đã gỡ ở giai đoạn 2; E04 bỏ tên và giờ]*
- "Bổ sung tồn kho" dùng hộp "Chuyển tới → UC11 · B2". Cần báo Hiếu các thay đổi dữ liệu và đánh số.

## UC12–UC14 hi-fi (Bảo, vẽ xong 15/11/2026)

- Trang hi-fi: UC12 `2281:4385`, UC13 `2281:4386`, UC14 `2281:4387`.
- UC12: 9 màn (A1–A3; B1, B2, B2b; E01–E03), 18 liên kết, 3 flow (A, B, E01). B2b là trạng thái đã cuộn của B2 để thấy món gợi ý trên canvas. E02 mở bằng thao tác kéo (On drag) trên dòng Cà chua ở B2. A1 nhân bản từ UC11 · B1.
- UC13: 11 màn (A1; B1–B4; C1–C3; E01–E03), 23 liên kết, 4 flow (A, B, C, E01). Đánh số lại so với lo-fi: 01 → A1, lo-fi B1 → B2, lo-fi C1 → C2; B1, C1 là màn chi tiết thực phẩm dựng lại để prototype liền mạch; chạm ⋮ trên lô đi thẳng tới sheet (giả lập, bỏ qua UC12 · A3). E01 dùng lô Thịt ba chỉ đổi sang Ngăn đông (hạn mới 07/04/2026).
- UC14: 3 màn (01 Màn hình khóa, 02 Trang chủ có chuông, 03 Hộp thư), 2 liên kết, 2 flow (màn hình khóa; hộp thư). Đích UC12 · B2 dùng hộp "Chuyển tới".
- Trang component: thêm Lot Row (3 variant theo Status), Recipe Suggestion Card, Notification Row (Chưa đọc, Đã đọc), Push Notification, Search Bar, Home Expiry Card. Status Bar trắng của kit: `144:379`. Icon ứng dụng lấy ảnh từ trang GreenMaple Logo (`222:1871`).
- Lưu ý kỹ thuật: ID paint style có dấu phẩy ở cuối (`S:<key>,`), lấy bằng `getLocalPaintStylesAsync()` theo tên, không gõ tay. Gọi `resize()` trước rồi mới đặt `primaryAxisSizingMode`/`counterAxisSizingMode = 'AUTO'`. Nhân bản màn từ trang khác thì xóa các liên kết trỏ sang trang cũ (kể cả lớp con của instance). Đặt `flowStartingPoints` thì lọc trùng `nodeId`. Trigger On drag không nhận DISSOLVE.
- Còn mở: UC13 · B4 "Xác nhận" chưa có màn kết quả riêng; UC13 · E03 "Vẫn dùng lô này" không có màn đích; báo cáo LaTeX cần sửa dòng 195 `pr-tu-lanh.tex` (UC13 tầng 2). *[Hết hiệu lực 28/11/2026: không sửa LaTeX, hi-fi theo nguồn chuẩn]*
- Câu `[Chưa có MSG – chờ chốt]` mới: UC12 · E01 (tủ trống), UC13 · E01 (hỏi cập nhật hạn khi đổi vị trí), UC13 · E03 (hỏi dùng lô quá hạn), UC13 · C3 (toast giá trị lãng phí), UC14 câu nhắc tổng hợp. *[Hết hiệu lực 28/11/2026: xem "Chữ đang gắn `[Chưa có MSG – chờ chốt]`" ở mục Refactor; nhãn đã gỡ ở giai đoạn 2]*
- Dữ liệu tủ: bổ sung Cá lóc 500 g Ngăn mát HSD 09/12 (còn 1 ngày) và Dứa 200 g Ngăn mát HSD 10/12 (còn 2 ngày) để tủ đủ 9 lô (Đậu phụ 1, Cà chua 2, Sữa tươi 1, Thịt ba chỉ 1, Rau muống 1, Trứng gà 1, Cá lóc 1, Dứa 1). Thống kê: 9 lô · 5 sắp hết hạn · 1 đã hết hạn. Sửa UC11 · B1 cho khớp (đã duyệt).
- Mốc dữ liệu UC12–14: trạng thái tủ **trước UC11-A** (Cà chua 1 kg, 2 lô 0,4 kg HSD 09/12 và 0,6 kg HSD 14/12).
- UC12-B gợi ý 3 món: Canh chua cá lóc, Trứng xào cà chua, Thịt kho (đồng bộ UC18).
- UC13 vẽ theo **tầng 2**: A, B, C, màn B3a "Dùng lô này", 3 ngoại lệ (B4a MSG17, B4b chỉ còn lô quá hạn, 3a đổi vị trí hỏi cập nhật hạn). Lo-fi `01` đổi thành `A1`.
- UC13-C: giá trị lãng phí hiện **sau khi xác nhận** (bước C4), trong toast kèm MSG10, gắn `[Chưa có MSG – chờ chốt]`. Giả định Đậu phụ cất từ danh sách mua ngày 05/12, 8.000 ₫/bìa.
- UC12 · E01 "Cất hàng vừa mua" → UC11 · A2 (đã xác nhận).
- Menu ⋮ của lô và bộ chọn Sắp xếp dùng bottom sheet (Option Row).
- Câu nhắc UC14: "6 thực phẩm cần dùng sớm: Đậu phụ (quá hạn 1 ngày), Cá lóc (còn 1 ngày), Cà chua (còn 1 ngày), Dứa (còn 2 ngày), Sữa tươi (còn 2 ngày) và 1 thực phẩm khác." Nhãn `[Chưa có MSG – chờ chốt]` hiện trong Hộp thư và ghi chú; màn hình khóa chỉ ghi ở ghi chú. *[Hết hiệu lực 28/11/2026: câu nhắc lấy nguyên văn backend `notification/reminder.go`, xem giai đoạn 2]*

## UC20–UC22 hi-fi (Bảo, vẽ xong 15/11/2026)

- Trang hi-fi: UC20 `2281:2671`, UC21 `2281:2672`, UC22 `2281:2673`.
- UC20 (tầng 3): 3 màn (01 Trang chủ, 02 Kết quả tìm "ca chua", 03 Bảng lọc), 8 liên kết, 1 flow.
- UC21: 10 màn (A1 menu avatar, A2 tab Mua sắm, A3 tab Tiêu thụ; B1, B1b đã cuộn, B2 sheet khoảng ngày, B3 khoảng 01/09 – 08/12; E01 MSG25, E02 MSG26, E03 không có lô bị bỏ), 29 liên kết, 3 flow (A, B, E03). Ba tab chuyển qua lại bằng thanh tab.
- UC22: 5 màn (01 action sheet, 02 bảng chia sẻ, E01 lỗi kết xuất, E02 xem trước PDF, E03 đóng không lưu), 5 liên kết, 3 flow (Chính, E01, E02). *[28/11/2026: thêm 01b Đang tạo tệp, nay 6 màn, 7 liên kết, 4 flow]* Nền các màn là UC21 · B1 nhân bản; "Hủy", "Đóng", lưu xong dẫn về UC21 · B1 bằng hộp "Chuyển tới".
- Menu avatar gộp với lo-fi UC02 (đã duyệt): Hồ sơ cá nhân, Cài đặt, Đổi mật khẩu, Thống kê, Đăng xuất. Cần báo Mạnh thêm mục Thống kê khi vẽ hi-fi UC02. Hộp "Chuyển tới" trỏ UC04 · Profile, UC04 · Reminder Settings, UC03 · Đổi mật khẩu, UC02 · Logout Confirmation (tên màn lo-fi của Mạnh).
- Tự điều chỉnh dữ liệu cho khớp sổ (ghi trong frame thông tin): tab Tiêu thụ vẽ xu hướng theo ngày, nhóm khối lượng (kg); E02 dùng Tuần này · Hải sản (tuần này đã có bữa nấu); E03 dùng khoảng 24/11 – 30/11/2025 (Đậu phụ bị bỏ 08/12). Khoảng 01/09 – 08/12: Rau muống 6 lần 60.000 ₫, Đậu phụ 3 lần 48.000 ₫, Sữa tươi 2 lần 100.000 ₫, Hành lá 2 lần thiếu giá, Bánh mì 1 lần 23.000 ₫; lý do Hết hạn 10 · Hỏng 3 · Khác 1.
- Biểu đồ: một chuỗi dùng Green/Primary kèm nhãn số; nhiều nhóm dùng paint style mới Chart/Series 1–3 (bảng màu mẫu của skill dataviz, 3 màu đầu đã kiểm tra CVD; script kiểm tra không chạy được vì máy chưa có Node) và Gray/03 cho "Khác". Thịt = Series 1, Rau củ = Series 2, Trứng và sữa = Series 3 ở mọi biểu đồ. *[Hết hiệu lực 28/11/2026: chỉ còn hai loại, Rau củ = Series 2, Thực phẩm khác = Series 1]*
- Trang component: thêm Segmented Tabs (3 mục, variant Active=1/2/3), Metric Card, Report Row; Search Bar thêm thuộc tính "Hiện nút xóa"; Empty State: tiêu đề tự xuống dòng, căn giữa.
- Câu `[Chưa có MSG – chờ chốt]` mới: UC21 · E03 (khích lệ khi không có lãng phí), UC22 · E01 (lỗi kết xuất). *[Hết hiệu lực 28/11/2026: xem "Chữ đang gắn `[Chưa có MSG – chờ chốt]`" ở mục Refactor; nhãn đã gỡ ở giai đoạn 2]*
- Còn mở: UC20 không vẽ thẻ bộ lọc đang áp dụng (3a, tầng 3); báo cáo LaTeX cần sửa tên UC20 ở Phụ lục B và bước 5a của UC21. *[Hết hiệu lực 28/11/2026: UC20 · 04 có thẻ bộ lọc; không sửa LaTeX, hi-fi theo nguồn chuẩn]*
- UC20 · 02 tìm "ca chua": nhóm Công thức gồm 3 món xếp theo mức khớp: Cà chua nhồi thịt (tiền tố), Trứng xào cà chua (một phần), Canh chua cá lóc (khớp nguyên liệu).
- UC20 · 03 Bảng lọc đặt trên kết quả tìm, số đếm theo kết quả (Rau củ 3, loại khác 0 thì mờ); giữ đủ ba nhóm loại, vị trí, trạng thái hạn dùng.
- Số liệu lãng phí tháng 12: lô thiếu đơn giá là "Hành lá 1 bó" (nhập tay, Hết hạn), thay "Rau thơm các loại". Lý do: Hết hạn 4 · Hỏng 1 · Khác 0; 5 lô · 86.000 ₫ · 10% (5/50).
- Biểu đồ UC21 và tệp PDF UC22 vẽ biểu đồ thật với số liệu mẫu khớp thẻ chỉ số.
- Menu avatar (UC21 · A1) dùng bottom sheet.
- "Bị bỏ nhiều nhất": tối đa 5 mục; tháng 12 có 4 (Hành lá ghi "chưa đủ thông tin giá").
- Tên UC20 theo bảng 25 use case ("Tìm kiếm và lọc thực phẩm, món ăn"); Phụ lục B đặt tên "Lọc thực phẩm theo danh mục" – cần sửa báo cáo. *[Hết hiệu lực 28/11/2026: không sửa LaTeX, hi-fi theo nguồn chuẩn]*

## Việc chờ ở các trang hi-fi tiếp theo

- Khi vẽ UC08, UC09: dùng nhãn "Dự kiến mua"; các nút dẫn sang UC10, UC11 dùng hộp "Chuyển tới" (không liên kết được giữa các trang).
- Danh sách câu chờ chốt của bản hi-fi cần duyệt rồi bổ sung Phụ lục C: UC11 · E04, UC11 · E09, chip "Riêng của nhóm" (UC11 · E05b), UC19 · E01b, UC19 · E04, UC12 · E01, UC13 · E01, UC13 · E03, UC13 · C3, UC14 câu nhắc, UC21 · E03, UC22 · E01. *[Hết hiệu lực 28/11/2026: không duyệt bổ sung Phụ lục C; phân loại a–d, nhãn đã gỡ ở giai đoạn 2]*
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

*[Hết hiệu lực 28/11/2026: cả 10 trang đã dựng lại hi-fi iPhone, bản Android đã xóa; bảng dưới là trạng thái lúc quét. Số hiện tại xem giai đoạn 4.]*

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

*[Đã xử lý 28/11/2026: Mạnh dựng lại iPhone; UC15 · A1, B1 nối liên kết ở giai đoạn 1; UC18 xếp đúng 01–03. Mục ghi chú UC08, UC09, UC15–UC18 vẫn chờ Hiếu.]*

- Hỏi Mạnh: dựng lại hi-fi theo quy ước iPhone 375×812 hay giữ nguyên bản Android; mức ưu tiên UC04, UC06 (tầng 1) trước.
- Bổ sung vào file này các mục ghi chú cho UC08, UC09, UC15–UC18 sau khi Hiếu xác nhận quyết định thiết kế và câu `[Chưa có MSG – chờ chốt]`.
- Nối liên kết cho UC15 · A1, B1; kiểm tra lại thứ tự màn ở UC18.

## Quyết định đã chốt cho phần của Mạnh (28/11/2026)

1. **QR trong UC06: giữ đúng đặc tả.** `pr-nhom.tex` yêu cầu mã QR kèm mã mời (biến thể A) và quét QR để tham gia (B3a). Việc bỏ quét mã vạch chỉ áp dụng cho MR04 (thực phẩm), QR mời nhóm không bị ảnh hưởng. Bỏ các màn vượt đặc tả khi dựng lại: nút "Chia sẻ QR" riêng và sheet "Lưu ảnh QR" (đặc tả chỉ có một nút "Chia sẻ" mở bảng chia sẻ của hệ điều hành, 5a đóng bảng thì không đổi dữ liệu).
2. **UC23 và UC24: dọn tại chỗ, giữ số màn** (UC23 12 màn, UC24 9 màn; quy ước giữ trang vẽ nhiều hơn mức tầng). Xóa layer ẩn thừa của UC05, đổi tên layer và nút cho đúng ngữ cảnh (ví dụ `Join group` → nút xác nhận). Lưu ý: bản dọn này nằm trên khung Android; khi dựng lại iPhone (mục 3) UC23–UC25 làm sau cùng, nên chỉ dọn ở mức đủ dùng.
3. **Android → iPhone: dựng lại theo quy ước hi-fi (375×812, bộ component dùng chung, Thông tin UC, section, đánh số màn, flow).** Thứ tự: tầng 1 (UC04, UC06) trước, rồi tầng 2 (UC01, UC02, UC03, UC05, UC07), cuối cùng tầng 3 (UC23–UC25). Bản Android giữ nguyên làm tham chiếu, không xóa.

Điểm đặc tả cần sửa ở báo cáo LaTeX (chưa sửa): *[Hết hiệu lực 28/11/2026: không sửa LaTeX, hi-fi theo nguồn chuẩn; backend có `/admin/foods` nên UC23 giữ bốn danh mục, UC23-C giữ "Đã ẩn"]*
- `pr-quan-tri.tex` và `gioi-thieu.tex` nói UC23 gồm bốn loại danh mục (thực phẩm, loại, đơn vị, công thức mẫu) nhưng Phụ lục B chỉ có ba biến thể (A loại mặt hàng, B đơn vị đo, C công thức mẫu). Cần chốt có "danh mục thực phẩm dùng chung" riêng hay không.
- Phụ lục B (UC23-C) ghi trạng thái công thức mẫu là Công bố/Nháp, còn Figma UC23 dùng thêm "Đã ẩn" cho thao tác Ẩn: cần thống nhất.

## Dọn UC23 và UC24 (Mạnh, 28/11/2026, bản Android)

- **UC23** (`239:1840`): xóa 28 layer ẩn còn sót từ UC05 (thành viên, hành động trưởng nhóm, ô tên nhóm, chọn avatar, ghi chú trưởng nhóm); đổi tên 113 layer sang dạng `Loại · Nội dung`: `Group card N` → `Thẻ · <tên mục>`, `Role chip / …` → `Chip · <nhãn>`, các nút `Create group`, `Join group (UC06)`, `Join group`, `Submit create group`, `Cancel create`, `Choose avatar`, `Back to dashboard` → `Button · <nhãn hiển thị>`, `Group name field` → `Input · Tên`, `Leader note` → `Ghi chú · Quy tắc`, `UC23 / …` → `Khối · …`. Màn xác nhận dùng `Biểu tượng trạng thái`, `Câu hỏi xác nhận`, `Giải thích`; màn Action Success dùng `Thông báo kết quả`.
- **UC24** (`239:1841`): xóa 122 layer ẩn (khung UC05, UC04, UC02 cũ và các chữ giữ chỗ dạng `[ XÁC NHẬN ]` đã được thay bằng nút thật, khối ẩn `TÁC VỤ & PHÂN TRANG`); đổi tên 61 layer: `UC24 / Button / X` → `Button · X`, `UC24 / Input / X` → `Input · X`, `UC24 / Header` → `Header`, `UC24 / …` → `Khối · …`.
- Chữ hiển thị, vị trí và số màn không đổi (UC23 12 màn, UC24 9 màn). Tên frame màn (`UC23 - …`, `UC24 - …`) giữ nguyên vì sẽ dựng lại iPhone. Liên kết còn lại: UC23 41, UC24 37.
- Liên kết mất khi xóa layer ẩn (vốn không bấm được vì layer ẩn): UC23 · Sample Recipe Management 6 liên kết trên các dòng thành viên ẩn; UC24 · User Detail 2 liên kết trên `Edit profile`, `Reminder settings`.
- Còn mở, xử lý khi dựng lại iPhone:
  - UC23 · Sample Recipe Management chỉ còn liên kết "Quay lại": chưa có lối sang Recipe Preview, Hide Recipe, Publish Recipe dù sơ đồ mũi tên trên trang có vẽ. Màn này và Recipe Preview cũng không có tiêu đề; danh sách công thức chỉ là khối chữ.
  - UC23 · Catalog Dashboard ghi "3 PHÂN HỆ" nhưng chỉ có 2 thẻ (Danh mục thực phẩm, Đơn vị đo lường); công thức mẫu đi qua nút "Đơn vị / Công thức".
  - Nhiều nội dung UC23, UC24 là khối chữ mô tả (`Khối · …`) thay vì thành phần giao diện thật.

## UC04 hi-fi iPhone (Mạnh, quyết định 28/11/2026)

Đối chiếu đặc tả `pr-tai-khoan.tex` với 11 màn Android `239:1839`. Bản Android giữ làm tham chiếu.

Áp dụng theo đặc tả (khác Android):
- B4 lưu ngay khi thay đổi: bỏ nút "Lưu" và màn "Saved". Hiện câu ví dụ theo sổ dữ liệu, dùng Trứng gà HSD 15/12 để ngày nhắc không rơi vào quá khứ: N = 3 → "Bạn sẽ được nhắc từ ngày 12/12 cho thực phẩm hết hạn ngày 15/12."; N = 5 → từ ngày 10/12.
- Ngưỡng N là thanh trượt 1–7 (thêm component Slider), không dùng nút −/+. Khung giờ nhắc 08:00 chỉ đọc (BR13).
- Ba loại thông báo đặt tên theo đặc tả: Nhắc hạn dùng, Phân công mua sắm, Hoạt động nhóm. Tắt nhắc hạn dùng không khóa ngưỡng N (N còn quyết định trạng thái hạn dùng, BR12).
- B3a tắt cả ba loại: cảnh báo `[Chưa có MSG – chờ chốt]`. B4a MSG33, công tắc về giá trị đã lưu.
- A: lưu thành công là toast MSG10 (không có màn thành công riêng); 4a MSG02 "Họ tên không hợp lệ: cần từ 2 đến 50 ký tự."; 3a MSG02 cho ảnh sai định dạng hoặc quá dung lượng, giữ ảnh cũ; chọn ảnh bằng action sheet "Chọn từ thư viện", "Chụp ảnh mới"; 4c MSG33 giữ biểu mẫu.
- Dữ liệu mẫu: Hiếu, `hieu@example.com`, Nhóm Gia đình (thay "Nguyễn Minh Anh").

Đã chốt với người thiết kế:
- Lối vào: menu avatar của UC21 · A1, "Hồ sơ cá nhân" mở biến thể A, "Cài đặt" mở biến thể B; không có màn "Tài khoản" trung gian. Sửa hộp "Chuyển tới" ở UC21 theo số màn mới.
- Hồ sơ là một biểu mẫu sửa tại chỗ, nút "Lưu" ở thanh dưới, chỉ bật khi có thay đổi.
- B2a: banner trong màn Cài đặt thông báo với câu hướng dẫn ngắn và nút "Mở Cài đặt" (không vẽ trang iOS); có màn trạng thái đã cấp quyền.
- 4b: vẽ một màn Hồ sơ bằng tiếng Anh sau khi lưu, toast "Changes saved." gắn `[Chưa có MSG – chờ chốt]`.

### Kết quả dựng UC04 hi-fi (28/11/2026)

- Trang `Mạnh_Xác thực và quản lý tài khoản (UC04)` (`239:1839`): Thông tin UC (`2419:2719`) và 4 section, 16 màn, 29 liên kết, 7 flow.
  - `UC04 · A – Cập nhật hồ sơ`: A1 Menu avatar (nhân bản UC21 · A1), A2 Hồ sơ cá nhân, A3 Chọn nguồn ảnh (action sheet nhân bản từ UC22 · 01), A4 Đã chọn ảnh mới, A5 Đã lưu hồ sơ (MSG10), A6 Chọn English, A7 Giao diện tiếng Anh (4b).
  - `UC04 · B – Thiết lập thông báo nhắc nhở`: B1 Menu avatar, B2 Cài đặt thông báo – chưa cấp quyền, B3 Đổi ngưỡng N = 5 (đã lưu, toast MSG10), B4 Đã cấp quyền thông báo.
  - `UC04 · Ngoại lệ – Biến thể A`: E01 Họ tên không hợp lệ (MSG02), E02 Ảnh không hợp lệ (MSG02), E03 Mất kết nối khi lưu hồ sơ (MSG33).
  - `UC04 · Ngoại lệ – Biến thể B`: E04 Tắt cả ba loại thông báo (B3a), E05 Mất kết nối khi lưu thiết lập (MSG33).
  - Flow: A, B, E01–E05. Giả lập: A2 chạm trường họ tên → E01; B2 chạm thanh trượt = kéo tới 5; "Mở Cài đặt" = bật quyền trong Cài đặt iOS; B4 chạm công tắc Nhắc hạn dùng → E04, Hoạt động nhóm → E05.
  - Bản Android cũ được gói vào section `UC04 · Bản Android (tham chiếu)` (`2419:2717`) ở x = 5200, giữ nguyên liên kết cũ.
- Trang component: thêm **Switch** (`2418:2126`, State=On/Off) và **Slider** (`2418:2204`, Giá trị=1…7, mốc đang chọn in đậm) ở hàng y = 3112.
- Chọn ngôn ngữ dùng hai Tab Pill (Segmented Control của kit có 3 ô). Toast MSG33 tắt icon (icon mặc định là dấu tích).
- Họ tên giữ "Hiếu" ở luồng chính để đồng bộ dữ liệu mẫu; A4 minh họa đổi ảnh. Ảnh mới là khung giữ chỗ Gray/02 với icon Image.
- UC21 · A1: hai hộp "Chuyển tới" đổi thành `→ UC04 · A2 Hồ sơ cá nhân` và `→ UC04 · B2 Cài đặt thông báo`.
- Câu `[Chưa có MSG – chờ chốt]` mới: UC04 · B2 banner quyền thông báo đang tắt, UC04 · E04 (tắt cả ba loại), UC04 · A7 "Changes saved.". *[Hết hiệu lực 28/11/2026: xem "Chữ đang gắn `[Chưa có MSG – chờ chốt]`" ở mục Refactor; nhãn đã gỡ ở giai đoạn 2; A7 là MSG10 tiếng Anh]*
- Còn mở: Quản trị viên dùng chung UC04 nhưng không thuộc nhóm nên hai công tắc Phân công mua sắm, Hoạt động nhóm không áp dụng; chưa vẽ biến thể cho quản trị viên. Toast MSG10 ở B3 là lựa chọn của bản hi-fi (đặc tả B4 chỉ nêu lưu ngay và hiện câu ví dụ).

## UC06 hi-fi iPhone (Mạnh, quyết định 28/11/2026)

Đối chiếu đặc tả `pr-nhom.tex` với 14 màn Android `239:1844`. Bản Android giữ làm tham chiếu.

Áp dụng theo đặc tả (khác Android):
- Một thông điệp lỗi MSG07 cho mã không tồn tại, hết hạn hoặc bị thu hồi, hiện ngay tại ô nhập mã rồi quay lại B3 (thay ba màn lỗi riêng).
- Một nút "Chia sẻ" mở bảng chia sẻ iOS (mã kèm liên kết); bỏ "Tải/Chia sẻ QR", sheet "Lưu ảnh". 5a đóng bảng chia sẻ: mã vẫn còn hiệu lực.
- "Tạo mã mới" và "Thu hồi" đều qua dialog MSG19. Bổ sung các nhánh 2a MSG13, 2b MSG09, 3b mã hết hạn, B3a xin quyền camera, B3b mở liên kết mời, B5a MSG08, B5b MSG09, B7a Hủy.
- B8: chuyển không gian sang nhóm, toast MSG10 (thay màn thành công toàn trang).
- Màn mời của trưởng nhóm bỏ "Tham gia nhóm bằng mã" (BR04). Mã mẫu chỉ dùng ký tự hợp lệ (BR06).

Đã chốt với người thiết kế:
- Màn Gia đình (thuộc UC05) mở từ bộ chọn không gian trên App Header ("Nhóm Gia đình ▾"): sheet gồm Cá nhân, Nhóm Gia đình, Quản lý nhóm. UC06 vẽ màn Gia đình rút gọn; người chưa có nhóm thấy "Tạo nhóm", "Tham gia nhóm". Khi vẽ hi-fi UC05 cần giữ lối vào này.
- Người tham gia ở biến thể B là nhân vật mới **Lan** (chỉ có không gian cá nhân). Sổ dữ liệu: Nhóm Gia đình 3/10 thành viên trước khi Lan vào, 4 sau khi vào.
- Bỏ nút "Sao chép mã"; bảng chia sẻ iOS đã có mục Sao chép.
- Màn xác nhận tham gia (B6) chỉ hiện ba trường của đặc tả: tên nhóm, trưởng nhóm, số thành viên.

### Kết quả dựng UC06 hi-fi (28/11/2026)

- Trang `Mạnh_Quản lý nhóm GĐ (UC06)` (`239:1844`): Thông tin UC (`2428:2065`) và 4 section, 22 màn, 37 liên kết, 10 flow.
  - `UC06 · A – Mời thành viên vào nhóm` (Hiếu): A1 Bộ chọn không gian, A2 Gia đình (UC05, rút gọn), A3 Mời thành viên – mã còn hiệu lực, A4 Bảng chia sẻ iOS, A5 Xác nhận tạo mã mới (MSG19), A6 Mã mới đã tạo (MSG10), A7 Xác nhận thu hồi mã (MSG19), A8 Không còn mã hiệu lực.
  - `UC06 · B – Tham gia nhóm gia đình` (Lan): B1 Bộ chọn không gian, B2 Gia đình – chưa có nhóm (UC05, rút gọn), B3 Nhập mã mời, B4 Xác nhận tham gia, B5 Đã tham gia – Trang chủ của nhóm (MSG10).
  - `UC06 · Ngoại lệ – Biến thể A`: E01 Không còn là trưởng nhóm (MSG13), E02 Nhóm đã đủ thành viên (MSG09), E03 Mã đã hết hạn (3b).
  - `UC06 · Ngoại lệ – Biến thể B`: E04 Xin quyền camera, E05 Quét mã QR (B3a), E06 Mở liên kết mời từ Tin nhắn (B3b), E07 Mã không hợp lệ (MSG07), E08 Đang ở nhóm khác (MSG08), E09 Nhóm đã đủ thành viên (MSG09).
  - Flow: A, B, E01, E02, E03, E04 (B3a), E06 (B3b), E07, E08, E09. Giả lập: B3 chạm ô mã mời → E07; E05 chạm QR = camera nhận mã.
  - Bản Android cũ trong section `UC06 · Bản Android (tham chiếu)` (`2428:2063`) ở x = 5200.
  - Hộp "Chuyển tới" ở B2: `→ UC05 · B2 Tạo nhóm` (đã sửa sau khi vẽ UC05).
- Trang component: thêm **QR Code** (`2427:2150`, mẫu giả 21×21, không mã hóa dữ liệu). Bảng chia sẻ iOS, hộp thoại quyền camera, ứng dụng Tin nhắn và màn quét QR vẽ trực tiếp trong màn, không thành component.
- Sổ dữ liệu bổ sung: Lan (người dùng mới, chỉ có không gian cá nhân); Nhóm Gia đình 3/10 thành viên trước khi Lan vào, 4/10 sau. Mã mời A7K9 2MXQ (tạo 10:14 08/12, hết hạn 10:14 10/12/2025), mã mới R3T8 PL5D, mã hết hạn giả định KD82 PQ4M. Liên kết mời giả `dctl.app/moi/A7K92MXQ`. Giả định ở E01 (Hiếu vừa chuyển quyền), E02, E09 (nhóm 10/10), E08 (Lan thuộc "Nhóm Bạn cùng phòng").
- Lựa chọn của bản hi-fi (đặc tả không nêu): toast MSG10 sau tạo mã mới (A6) và sau thu hồi (A8); tạo mã khi đã hết hạn hoặc không còn mã thì không hỏi MSG19.
- Câu `[Chưa có MSG – chờ chốt]` mới: UC06 · A4 lời mời trong bảng chia sẻ, A8 trạng thái không còn mã, B2 màn Gia đình chưa có nhóm, E04 câu xin quyền camera. *[Hết hiệu lực 28/11/2026: xem "Chữ đang gắn `[Chưa có MSG – chờ chốt]`" ở mục Refactor; nhãn đã gỡ ở giai đoạn 2]*
- Còn mở: A3 "Thu hồi" và A8 "Tạo mã mới" chưa có liên kết (A7 vẽ thu hồi trên mã R3T8 PL5D; mã mới sau A8 không vẽ). Thông báo đẩy tới trưởng nhóm ở B8 không vẽ. Đặc tả dùng MSG10 "Đã lưu thay đổi." cho B8, câu chữ chưa sát nghĩa "đã tham gia nhóm": cân nhắc thêm MSG riêng ở Phụ lục C.

## Đợt tầng 2 của Mạnh và UC03 (quyết định 28/11/2026)

- Đính chính: UC03 thuộc **tầng 3** (bảng 25 use case), không phải tầng 2. Tầng 2 gồm UC01, UC02, UC05, UC07. UC03 làm cùng đợt này ở mức tầng 3 (1–3 màn chính, dùng lại màn OTP của UC01 bằng hộp "Chuyển tới").
- Phạm vi hi-fi đúng mức tầng: luồng chính, biến thể, tối đa 3 ngoại lệ mỗi trang. Các trạng thái Android còn lại nằm trong section tham chiếu, không xóa.
- Ngoại lệ chọn vẽ: UC01 email đã dùng (MSG03), OTP sai (MSG04), OTP hết hạn; UC02 sai thông tin (MSG05), khóa tạm 15 phút, tài khoản chưa xác thực; UC05 tên nhóm không hợp lệ (MSG02), chưa thuộc nhóm (2b); UC07 xóa khi không còn quyền (MSG13), người nhận quyền vừa rời nhóm (B4a), trưởng nhóm rời khi nhóm còn người (MSG24).
- Vẽ một **màn chào** chung ở UC02 (logo GreenMaple, "Đăng nhập", "Tạo tài khoản"); UC01 bắt đầu từ đây qua hộp "Chuyển tới"; đăng xuất quay về màn chào.
- Đăng xuất đi từ mục "Đăng xuất" của menu avatar (không có màn Tài khoản). Cảnh báo thay đổi ngoại tuyến (UC02 bước 2, 2a) không vẽ (định hướng phát triển).
- UC07 gán vai: A Hiếu xóa Lan (Lan có 1 mặt hàng được giao trả về Cần mua); B Hiếu chuyển quyền cho Đức; C Mạnh rời nhóm; C2a Hiếu chọn Rời nhóm → MSG24; C2b giải tán dùng giả định nhóm chỉ còn một người.
- Đặc tả lệch cần sửa ở báo cáo (chưa sửa): Phụ lục B bảng UC01 tên "Xác thực mã OTP" và ghi "được bao gồm bởi UC01 và UC03" (sót từ mô hình cũ); bảng UC02 chỉ đặc tả đăng xuất, bảng UC05 chỉ đặc tả phần xem; đăng nhập và tạo nhóm chỉ có đoạn văn. *[Hết hiệu lực 28/11/2026: không sửa LaTeX, hi-fi theo nguồn chuẩn]*

### Kết quả đợt tầng 2 và UC03 (28/11/2026)

Mỗi trang: bản Android cũ gói vào section `UCxx · Bản Android (tham chiếu)` ở x = 5200; frame Thông tin UC ở (0, 0); màn 375×812 dùng bộ component dùng chung.

| Trang | Id | Màn | Liên kết | Flow | Section và màn |
|---|---|---|---|---|---|
| UC01 | `239:1836` | 6 | 7 | 4 | Chính: 01 Đăng ký, 02 Nhập mã xác thực, 03 Trang chủ – Cá nhân; Ngoại lệ: E01 Email đã được sử dụng (MSG03), E02 Mã xác thực sai (MSG04), E03 Mã hết hạn (MSG04) |
| UC02 | `239:1837` | 8 | 12 | 5 | A Đăng nhập: A1 Màn chào, A2 Đăng nhập, A3 Trang chủ; B Đăng xuất: B1 Menu avatar, B2 Xác nhận đăng xuất; Ngoại lệ: E01 MSG05, E02 Khóa tạm 15 phút (MSG06), E03 Chưa xác thực (MSG34) |
| UC03 (tầng 3) | `239:1838` | 3 | 1 | 2 | A Khôi phục: A1 Quên mật khẩu, A2 Đặt mật khẩu mới; B Đổi mật khẩu: B1. Bước nhập mã dùng lại UC01 · 02 |
| UC05 | `239:1843` | 7 | 7 | 4 | A Xem nhóm: A1 Bộ chọn không gian, A2 Gia đình – trưởng nhóm (2a), A3 Gia đình – thành viên (Mạnh); B Tạo nhóm: B1 Chưa có nhóm (2b), B2 Tạo nhóm, B3 Nhóm vừa tạo (MSG10); Ngoại lệ: E01 Tên nhóm không hợp lệ (MSG02) |
| UC07 | `239:1845` | 13 | 17 | 6 | A Xóa Lan: A1–A4; B Chuyển quyền cho Đức: B1–B3; C Mạnh rời nhóm: C1–C3; Ngoại lệ: E01 MSG13, E02 MSG24, E03 Giải tán nhóm (C2b) |

- Màn chào dùng logo GreenMaple (ảnh từ `222:1873`), là đích sau đăng xuất và lối vào UC01 (hộp "Chuyển tới").
- Màn Gia đình đầy đủ (UC05 · A2) gồm: tên, ảnh nhóm, số thành viên, danh sách có ngày tham gia (trưởng nhóm đầu tiên), hoạt động gần đây, "Rời nhóm"; trưởng nhóm có thêm "Mời thành viên" và trình đơn ⋮. Bỏ màn Group Activity riêng của Android.
- Tạo nhóm có tùy chọn sao chép dữ liệu cá nhân, mặc định không chọn (BR04).
- UC07: thay ngoại lệ B4a (người nhận vừa rời nhóm, đặc tả ghi tối giản) bằng C2b giải tán nhóm, vì quyết định số 5 bắt buộc trường hợp trưởng nhóm duy nhất giải tán. B4a chỉ ghi trong ghi chú B3.
- Hộp "Chuyển tới" đã cập nhật: UC21 · A1 → `UC03 · B1 Đổi mật khẩu`, `UC02 · B2 Xác nhận đăng xuất`; UC06 · B2 → `UC05 · B2 Tạo nhóm`.
- Sổ dữ liệu bổ sung: Lan đăng ký bằng lan@example.com (UC01, UC02 · E03 khi chưa xác thực). Nhóm Gia đình tạo 01/11/2025; Hiếu tham gia 01/11, Đức 02/11, Mạnh 03/11, Lan 08/12/2025. Lan được giao Rau muống 2 bó (Đi chợ cuối tuần) ở UC07 · A. "Nhóm Bạn cùng phòng" do Lan tạo 08/12/2025 (UC05 · B), chỉ có Lan (UC07 · E03, UC06 · E08).
- Lựa chọn của bản hi-fi (đặc tả không nêu): kích hoạt tài khoản xong mở thẳng Trang chủ cá nhân, không có thông báo; tạo nhóm, xóa thành viên, chuyển quyền, rời nhóm dùng toast MSG10; hộp thoại đăng xuất và chuyển quyền theo mẫu MSG19.
- Câu `[Chưa có MSG – chờ chốt]` mới: UC02 · A1 khẩu hiệu màn chào; UC01 · E03 câu nhắc gửi lại mã. *[Hết hiệu lực 28/11/2026: xem "Chữ đang gắn `[Chưa có MSG – chờ chốt]`" ở mục Refactor; nhãn đã gỡ ở giai đoạn 2]*
- Còn mở: nút quay lại trên các màn Gia đình (UC05, UC07) chưa nối liên kết; UC07 · E03 không có màn kết quả riêng; còn tầng 3 UC23–UC25 chưa dựng lại iPhone (UC23, UC24 mới dọn tại chỗ trên bản Android).

## Đợt tầng 3 của Mạnh: UC23–UC25 (quyết định 28/11/2026)

- Mức tầng 3: 1–3 màn chính mỗi trang, không vẽ ngoại lệ. Bản Android (UC23, UC24 đã dọn tại chỗ) gói vào section tham chiếu.
- Quản trị viên sau đăng nhập vào **trang Quản trị riêng, không có thanh tab** (BR23): Danh mục dùng chung (4 mục), Tài khoản người dùng, Cấu hình hệ thống; avatar mở menu rút gọn (Hồ sơ cá nhân, Đổi mật khẩu, Đăng xuất – không vẽ). Trang này vẽ một lần ở UC23 · 01; UC24, UC25 trỏ về bằng hộp "Chuyển tới".
- UC23: màn tổng hiện **bốn danh mục theo chương 2** (Thực phẩm dùng chung, Loại mặt hàng, Đơn vị đo, Công thức mẫu); vẽ 01 Quản trị, 02 Loại mặt hàng, 03 Sửa loại mặt hàng (biến thể A). Cần bổ sung biến thể "thực phẩm dùng chung" vào Phụ lục B. *[Hết hiệu lực 28/11/2026: backend có `/admin/foods`, giữ bốn danh mục; không sửa LaTeX, hi-fi theo nguồn chuẩn]*
- UC24: 01 Danh sách tài khoản, 02 Chi tiết tài khoản, 03 Khóa tài khoản (sheet có lý do, MSG19).
- UC25: **chỉ đọc**, một màn liệt kê 10 tham số (giá trị, miền hợp lệ, use case ảnh hưởng). Đoạn "Cấu hình vận hành" (chỉnh tham số, MSG27) trong `pr-quan-tri.tex` mâu thuẫn với câu "tham số đọc từ tệp cấu hình" – cần sửa báo cáo. *[Hết hiệu lực 28/11/2026: UC25 sửa được (MSG27, API D09), 3 màn, xem giai đoạn 2]*

### Kết quả dựng UC23–UC25 hi-fi (28/11/2026)

| Trang | Id | Màn | Liên kết | Flow | Màn |
|---|---|---|---|---|---|
| UC23 | `239:1840` | 3 | 5 | 1 | 01 Trang Quản trị, 02 Loại mặt hàng, 03 Sửa loại mặt hàng (Rau củ) |
| UC24 | `239:1841` | 3 | 6 | 1 | 01 Tài khoản người dùng, 02 Chi tiết tài khoản – Đức, 03 Khóa tài khoản (sheet có lý do, MSG19) |
| UC25 | `239:1842` | 1 | 0 | 1 | 01 Cấu hình hệ thống (chỉ đọc, 10 tham số) |

- Trang Quản trị (UC23 · 01): header "Quản trị" + avatar A, nhóm Danh mục dùng chung (Thực phẩm dùng chung, Loại mặt hàng, Đơn vị đo, Công thức mẫu) và nhóm Hệ thống (Tài khoản người dùng, Cấu hình hệ thống); hai mục sau dùng hộp "Chuyển tới" sang UC24, UC25. Số lượng trong mô tả là giả định.
- Dữ liệu giả định: 6 loại mặt hàng (Rau củ, Thịt, Hải sản, Trứng và sữa, Đồ khô, Đồ uống – ngừng sử dụng) kèm vị trí mặc định và số thực phẩm; tài khoản Quân (quan@example.com, Bị khóa) để có trạng thái khóa; email duc@, manh@example.com.
- Câu `[Chưa có MSG – chờ chốt]` mới: UC24 · 02 dòng nhắc BR23, UC25 · 01 banner chỉ đọc. *[Hết hiệu lực 28/11/2026: xem "Chữ đang gắn `[Chưa có MSG – chờ chốt]`" ở mục Refactor; nhãn đã gỡ ở giai đoạn 2; banner chỉ đọc đã bỏ]*
- Bản Android UC23–UC25 gói vào section tham chiếu (UC25 ở x = 2400).
- Như vậy cả 10 trang của Mạnh đã dựng lại hi-fi iPhone. Mục "Vấn đề cần xử lý với các trang của Mạnh" phía trên đã giải quyết các điểm 1–9; điểm 10 (tên trang) giữ nguyên.

# Refactor hi-fi theo đặc tả và backend (chốt 28/11/2026)

Nguồn chuẩn: đặc tả LaTeX (chương 2, 3, Phụ lục B, C, F) và backend (`backend/api/openapi.json`, `backend/internal/modules`). Không sửa LaTeX. Rà soát 25 trang hi-fi ngày 28/11/2026 bằng script chỉ đọc; kế hoạch gồm giai đoạn 0 (chốt), 1 (lỗi chặn prototype), 2 (refactor theo nguồn chuẩn), 3 (chuẩn hóa trình bày), 4 (cập nhật file này), 5 (kiểm chứng).

## Quy tắc khi đặc tả và backend khác nhau

- Backend quyết định dữ liệu nào hiển thị được; đặc tả quyết định luồng và câu chữ. Chỗ giản lược theo API ghi vào frame "Thông tin UC" (mục quyết định riêng của bản hi-fi).
- UC05 · A2 và các màn Gia đình: **bỏ ngày tham gia** của thành viên (`Member` không có trường này) và bỏ ngày tạo nhóm.
- UC24: **bỏ ngày tạo tài khoản** (`AdminUser` chỉ có `lastLoginAt`). Danh sách hiện email, họ tên, trạng thái, lần đăng nhập gần nhất; bộ lọc thêm "Chờ xác thực" (`status=pending`).
- UC23-A Loại mặt hàng: **chỉ tên và trạng thái** Đang dùng/Ngừng sử dụng (`AdminCategory` chỉ có `name`, `active`). Bỏ biểu tượng, vị trí mặc định, số thực phẩm.
- MSG35: tiêu đề dialog "Dữ liệu đã thay đổi", nội dung nguyên văn MSG35 với `{tên}` **luôn là "người khác"** ở mọi màn (UC09 · E03, UC10 · E04, UC19 · E03…), vì lỗi 409 không trả tên.

## Xóa tài khoản (A16, NFR18)

- Thêm section `UC04 · Xóa tài khoản (A16)` ở trang UC04: mục trong Hồ sơ cá nhân, sheet nhập lại mật khẩu kèm xác nhận MSG19, ngoại lệ trưởng nhóm còn thành viên bị chặn (MSG24). Sai mật khẩu theo A16: 400, 2002.

## Chữ đang gắn `[Chưa có MSG – chờ chốt]`

Không thêm MSG vào Phụ lục C. Phân loại từng câu:
- (a) Có MSG sẵn: dùng nguyên văn MSG đó. Ví dụ UC04 · A7 là MSG10 ở tiếng Anh (NFR07). (Đính chính: UC01 · E03 nhắc yêu cầu mã mới khi mã hết hạn, không phải MSG30 – MSG30 chỉ dùng khi gửi lại quá sớm; câu này thuộc loại c.)
- (b) Chữ do backend sinh: lấy nguyên văn từ code. Ví dụ UC14 nhắc hạn (`notification/reminder.go`): tiêu đề "Nhắc hạn thực phẩm", nội dung "Có {n} lô thực phẩm sắp hoặc vừa hết hạn: {tối đa 5 tên} và {k} lô khác".
- (c) Đặc tả có tình huống nhưng không gắn MSG (trạng thái rỗng, banner, lời mời chia sẻ, chip, câu hỏi xác nhận): coi là chữ giao diện, bỏ nhãn, giữ câu và liệt kê ở đây khi xử lý.
- (d) Tình huống không có trong đặc tả lẫn backend: bỏ màn.
- Quy tắc cũ "câu chưa có MSG cần duyệt rồi bổ sung Phụ lục C" không còn áp dụng.

## Điểm đã quyết theo nguồn chuẩn (không cần hỏi)

- UC14 · 03: bỏ thông báo "Đức đã giao cho bạn…" (chỉ trưởng nhóm được phân công); dùng thông báo Hiếu thực sự nhận, ví dụ "Thành viên mới – Một thành viên đã tham gia nhóm Nhóm Gia đình". Thông báo phân công gửi người được giao: "Phân công mua sắm – Bạn được giao mua {n} mặt hàng trong danh sách {tên}".
- UC10 · B1 nhân bản lại từ UC16 · 01 (đánh dấu lô sắp hết hạn).
- UC16 · "Thêm vào lịch" → UC17 · A2. "Đã nấu" trên công thức phải chọn một món Dự kiến (hôm nay hoặc đã qua) dùng công thức đó; không có thì vô hiệu (backend chỉ có `meals/{mealId}/cook`).
- UC12 có bảng lọc riêng trên danh sách tủ; UC12 và UC20 có màn kết quả kèm thẻ bộ lọc (Phụ lục B UC20 bước 4).
- UC21 · A3 thêm "Xuất báo cáo" (UC21 bước 5a; backend nhận `reportType=consumption`). Bỏ quyết định 14/11 "chỉ ở tab Lãng phí".
- UC22 thêm trạng thái đang tạo tệp (xuất bất đồng bộ `pending → ready/failed`); `failed` dẫn tới E01.
- UC25 sửa được (mục "Cấu hình vận hành", MSG27, API D09): 01 sửa tham số, 02 xem cũ/mới và xác nhận, 03 đã lưu (MSG10).
- UC05 · B2: ba lựa chọn sao chép Danh sách mua sắm, Tủ lạnh, Công thức (`copyPersonalData.lists/lots/recipes`).
- UC19 · E04: bỏ tên người nấu và giờ (`Meal` không lưu).
- UC23-C giữ trạng thái "Đã ẩn" (backend `hidden`).
- Không vẽ gợi ý món bằng AI (AI01, AI02 là phần mở rộng của backend).

## Dữ liệu mẫu đã chốt ở giai đoạn 0

- **Loại thực phẩm theo seed backend** (`migrations/010_accounts.sql`): chỉ hai loại **Rau củ** và **Thực phẩm khác**. Mọi màn có loại (bộ lọc UC12, UC20 · 03; cơ cấu theo loại ở UC21; danh sách loại UC23 · 02 và 03; loại của thực phẩm mới ở UC11 · E05, E05b) sửa theo hai loại này. Cà chua, Rau muống, Hành lá, Giá đỗ thuộc Rau củ; các thực phẩm còn lại (thịt, cá, trứng, sữa, đậu phụ, dứa, me…) thuộc Thực phẩm khác. Paint style Chart/Series dùng: Rau củ = Series 2, Thực phẩm khác = Series 1.
- **Kịch bản của Lan là một mạch nối tiếp ngày 08/12/2025:** UC06-B Lan tham gia Nhóm Gia đình → UC07-A Hiếu xóa Lan → UC05-B Lan tạo "Nhóm Bạn cùng phòng" → UC06 · E08 Lan thử vào Nhóm Gia đình, bị chặn MSG08 → UC07 · E03 Lan rời, nhóm bị giải tán. Ghi chú các màn liên quan nêu vị trí trong mạch này.

## Kết quả giai đoạn 1 (28/11/2026)

- UC02 · A2: hộp đổi thành `→ UC03 · A1 Quên mật khẩu`.
- UC03 · B1: xóa hộp "Chuyển tới" không trỏ màn nào; kết quả (ở lại màn, toast MSG10, thu hồi phiên khác) chuyển vào ghi chú.
- UC05 · B1: bỏ 2 liên kết prototype sang trang UC06 (nút quay lại, "Tham gia nhóm"); giữ "Tạo nhóm" → B2; ghi chú nêu đích bằng hộp "Chuyển tới".
- UC08 · E08: ghi chú thêm "Rẽ từ / Sau đó".
- UC13: giả lập ô Vị trí lưu trữ ở A1 → E01; hai nút dialog E01 → A1. A1 còn 1 liên kết trong trang, E01 có 2.
- UC15: xóa hộp "Đến từ"; B1 tab "Của tôi" và ♡ Thịt kho → 01; 01 tab "Yêu thích" → B1, tab "Công thức mẫu" → E03; E03 ghi chú thêm "Rẽ từ / Sau đó"; hộp ở A1 ghi `Chạm "Lưu" (kèm Toast MSG10) hoặc nút đóng`. A1 và 02b không có đích trong trang (A1 đi sang UC16 bằng hộp; 02b là màn kết thúc).
- UC16 · E02: ghi chú thêm "Sau đó".

## Kết quả giai đoạn 2 – trang của Bảo (28/11/2026)

Kiểm tra sau khi sửa: 7 trang không còn nhãn `[Chưa có MSG – chờ chốt]`, không còn tên loại cũ trên màn (chỉ còn trong ghi chú lịch sử), không có liên kết hỏng hay trỏ sang trang khác. Số liên kết: UC11 35, UC12 27, UC13 26, UC14 2, UC20 10, UC21 29, UC22 7.

- **UC14:** câu nhắc trên màn hình khóa và hộp thư theo backend ("Nhắc hạn thực phẩm" / "Có 6 lô thực phẩm sắp hoặc vừa hết hạn: Đậu phụ, Cá lóc, Cà chua, Dứa, Sữa tươi và 1 lô khác"). Thông báo "Đức đã giao…" thay bằng "Báo cáo đã sẵn sàng – Tệp báo cáo của bạn đã được tạo. Mở báo cáo để tải về." (Hôm qua 17:10).
- **UC11:** E04 bỏ tên và giờ ("Mặt hàng này đã được cất vào tủ trước đó – không tạo lô thứ hai."); B2 và E05 đổi loại sang Thực phẩm khác; ghi chú sửa "vị trí theo loại" thành vị trí mặc định của thực phẩm (thực phẩm riêng mới chỉ có tên và loại); hộp A3 ghi "(trạng thái tủ trước UC11-A)".
- **UC12:** thêm E04 Bảng lọc trên tủ lạnh (Rau củ 3, Thực phẩm khác 6 theo lô) và E05 Kết quả lọc – Rau củ (thẻ "Rau củ ×"); biểu tượng lọc ở A1, E05 → E04; bỏ hộp sang UC20 · 03; section ngoại lệ đổi tên "…, sắp xếp, lọc", rộng 2675.
- **UC13:** bỏ nhãn chờ chốt ở C3, E01, E03 (chữ giao diện theo C4, 3a, B4b); frame thông tin bỏ câu "cần sửa báo cáo".
- **UC20:** bảng lọc 03 còn Rau củ (3), Thực phẩm khác (0); thêm 04 Kết quả đã lọc (thẻ Rau củ ×, Sắp hết hạn ×; chỉ còn lô Cà chua 0,4 kg vì backend chỉ áp trạng thái hạn dùng cho lô); "Áp dụng" → 04; section rộng 2140.
- **UC21:** biểu đồ cơ cấu A2 (Thực phẩm khác 76%, Rau củ 24%) và A3 (Rau củ 35%, Thực phẩm khác 65%); E02 đổi sang "Tuần này · Rau củ"; A3 có thanh "Xuất báo cáo" và hộp `→ UC22 · 01 Chọn định dạng (báo cáo tiêu thụ)`.
- **UC22:** thêm 01b Đang tạo tệp (toast "Đang tạo tệp PDF…", sau 1,5 giây → 02; chạm toast = failed → E01); PDF/CSV ở 01 và "Thử lại" ở E01 → 01b; 02 dời sang x = 1150; section rộng 1765; frame thông tin ghi lối vào từ tab Tiêu thụ.
- Chữ giao diện đã bỏ nhãn (loại c): UC11 · E04, E09, chip "Riêng của nhóm"; UC12 · E01; UC13 · C3, E01, E03; UC21 · E03; UC22 · E01, 01b toast.

## Kết quả giai đoạn 2 – trang của Hiếu (28/11/2026)

Kiểm tra sau khi sửa: 8 trang không còn nhãn `[Chưa có MSG – chờ chốt]`, không còn MSG35 mang tên người, không có liên kết hỏng hay trỏ sang trang khác. Số liên kết: UC08 26, UC09 9, UC10 17, UC15 11, UC16 5, UC17 16, UC18 7, UC19 13.

- **UC10:** mọi dòng nguyên liệu Cá lóc, Dứa, Cà chua ở biến thể B đồng bộ UC16 · 01 ("Sắp hết hạn · Còn 1 ngày", "Sắp hết hạn · Còn 2 ngày", "Lô 0,4 kg sắp hết hạn · Còn 1 ngày"); nút "Đã nấu" mờ (opacity 0,4), bỏ liên kết; thêm **B4 Chợ đầu tuần – đã thêm Me** (nhân bản UC09 · 03) làm đích của "Mở danh sách" ở B3, bỏ hộp sang UC09 · 03; section B rộng 2140. Dữ liệu giả định của "Chợ đầu tuần": Nước mắm 1 chai, Gạo 5 kg, Hành lá 1 bó (Đã mua bởi Mạnh · 07:50 · 10.000 ₫), thêm Me 30 g → 1/4 đã mua.
- **UC16:** "Thêm vào lịch" → `UC17 · A2 Chọn món (điền sẵn công thức)`; "Đã nấu" mờ ở 01, 01b, 02, E02 (Canh chua cá lóc dự kiến T4, Cá kho dự kiến T3), giữ bật ở E01 (Thịt kho có món Dự kiến Tối T2 hôm nay); hộp "Đã nấu" ghi điều kiện bật.
- **UC15 · E02:** nút "Đã nấu" ở nền mờ theo UC16.
- **UC09 · E03, UC10 · E04, UC19 · E03:** MSG35 "Dữ liệu vừa được người khác thay đổi…".
- **UC19 · E04:** "Món này đã được xác nhận nấu – không trừ kho lần nữa." (bỏ tên và giờ).
- Chữ giao diện đã bỏ nhãn (loại c): UC08 · E05, E08; UC17 · E02, E03; UC18 · E01; UC19 · E01b, E04.

## Kết quả giai đoạn 2 – trang của Mạnh (28/11/2026)

Kiểm tra sau khi sửa (không tính section Android tham chiếu): 10 trang không còn nhãn `[Chưa có MSG – chờ chốt]`, không còn ngày tham gia, ngày tạo nhóm, ngày tạo tài khoản trên màn, không có liên kết hỏng hay trỏ sang trang khác. Số liên kết: UC01 7, UC02 12, UC04 37, UC05 7, UC06 37, UC07 17, UC23 5, UC24 6, UC25 6.

- **UC04:** thêm section `UC04 · C – Xóa tài khoản (A16)` ở y = 6516 (C1 Hồ sơ cá nhân của Mạnh có nút Danger "Xóa tài khoản"; C2 sheet xác nhận theo mẫu MSG19 kèm ô nhập lại mật khẩu, nút Hủy và Xóa tài khoản; hộp `→ UC02 · A1 Màn chào`) và `UC04 · Ngoại lệ – Xóa tài khoản` ở y = 7936 (E06 Hiếu là trưởng nhóm, dialog "Chưa thể xóa tài khoản" với MSG24 nguyên văn, "Đã hiểu" → A2). Thêm 2 flow. A7 ghi rõ "Changes saved." là MSG10 tiếng Anh; B2 banner, E04 là chữ giao diện.
- **UC05:** bỏ ngày tham gia và ngày tạo nhóm ở A2, A3; B2 và E01 có ba lựa chọn sao chép Danh sách mua sắm, Tủ lạnh, Công thức (Checkbox chưa chọn).
- **UC07:** bỏ 44 dòng ngày tham gia và "· tạo 01/11/2025" ở mọi màn Gia đình.
- **UC06:** bỏ nhãn chờ chốt (lời mời chia sẻ, A8, B2, E04 là chữ giao diện).
- **UC23:** loại mặt hàng theo seed (Rau củ, Thực phẩm khác), mỗi dòng chỉ tên và trạng thái; màn sửa chỉ còn Tên, Lưu, Ngừng sử dụng; trang Quản trị ghi "2 loại".
- **UC24:** danh sách hiện "Đăng nhập gần nhất …" thay "Tạo … · đăng nhập …"; chi tiết bỏ dòng Ngày tạo; bộ lọc thêm "Chờ xác thực (0)" (hàng tự xuống dòng).
- **UC25:** bỏ chế độ chỉ đọc; 01 danh sách tham số có mũi tên sửa; 02 sheet sửa "Số thành viên tối đa mỗi nhóm" 10 → 12 kèm giá trị hiện tại, Hủy/Xác nhận; 03 giá trị 12 với toast MSG10. Section đổi tên `UC25 · Chính – Chỉnh tham số`, rộng 1605; flow đổi tên tương ứng.
- **UC01, UC02:** bỏ nhãn chờ chốt (UC01 · E03 câu nhắc mã hết hạn, UC02 · A1 khẩu hiệu là chữ giao diện).

## Xóa bản Android tham chiếu (28/11/2026)

- Theo yêu cầu (Mạnh đã giữ bản sao riêng), đã xóa section `UCxx · Bản Android (tham chiếu)` trên cả 10 trang của Mạnh: UC01 (45 phần tử con), UC02 (55), UC03 (109), UC04 (62), UC05 (50), UC06 (17), UC07 (67), UC23 (14), UC24 (11), UC25 (2). Trước khi xóa đã kiểm tra: không có liên kết prototype hay flow nào từ màn hi-fi trỏ vào các section này.
- Đã bỏ dòng "Bản Android cũ nằm trong section … bên phải" trong frame "Thông tin UC" của 9 trang (UC25 không có). Các câu nhắc tới bản Android như lịch sử quyết định (ví dụ "bỏ màn … của bản Android") được giữ.
- Các mục cũ trong file này nhắc "bản Android giữ nguyên làm tham chiếu, không xóa" không còn hiệu lực. Giai đoạn 3 bỏ việc dời section Android của UC25.

## Kết quả giai đoạn 3 – chuẩn hóa trình bày (28/11/2026)

Chạy cùng một script trên 25 trang (`p3.js` trong scratchpad của phiên; không lưu lâu dài):
- **Khoảng cách section:** section đầu đặt ở `Thông tin UC.y + height + 120`, các section sau cách nhau 120 px. Đã dời section ở cả 25 trang (trước đó khoảng cách từ frame thông tin dao động 84–170 px, còn lệch thêm vì frame thông tin dài ra sau giai đoạn 2).
- **Status Bar luôn trên cùng:** đưa Status Bar thành layer cuối (trên cùng) ở 129 màn, phần lớn là màn có overlay, sheet, dialog, toast, Tab Bar hoặc thanh nút phía trên. Màn cuộn: Status Bar vốn đã nằm trong nhóm layer cố định nên không cần đổi `numberOfFixedChildren` (0 màn phải chỉnh).
- **Tên phụ trách theo tên trang:** "Lê Hiếu" → "Hiếu" (8 trang), "Trần Gia Bảo" → "Bảo" (7 trang); trang của Mạnh đã đúng.
- **Dòng "Liên kết:" tự sinh từ liên kết prototype thật** cho 21 ghi chú còn thiếu: UC09 · 03; UC10 · E01, E03, E04; UC11 · E01, E02, E03, B4, E06–E09, E09b; UC12 · B2b, E02; UC13 · E02; UC19 · E01, E03; UC21 · E01, E02; UC22 · E01. Nhãn lấy theo tên layer `Loại · Nội dung` hoặc chữ đầu tiên của phần tử; `leading` = nút quay lại, `close` = nút đóng, `Overlay` = lớp phủ.

## Kết quả giai đoạn 4 – cập nhật file này (28/11/2026)

- Các quy tắc đang áp dụng đã sửa tại chỗ: "Câu chữ" và "MSG35" (mục Nguyên tắc chung), danh sách component bổ sung, sổ dữ liệu mẫu (hai loại thực phẩm theo seed, Lan, mã mời, "Chợ đầu tuần", không hiển thị ngày API không trả).
- Các ghi chú cũ đã hết hiệu lực được giữ làm lịch sử và gắn nhãn `*[Hết hiệu lực 28/11/2026: …]*`: câu chờ chốt và danh sách cần duyệt Phụ lục C, các mục "cần sửa báo cáo LaTeX", nút xuất chỉ ở tab Lãng phí, màu Thịt/Trứng và sữa, UC25 chỉ đọc, câu nhắc UC14 cũ, bảng trang Android của Mạnh, số màn cũ của UC10, UC22.
- Backend có `/admin/foods`, nên UC23 giữ bốn danh mục (Thực phẩm dùng chung, Loại mặt hàng, Đơn vị đo, Công thức mẫu).

### Trạng thái hiện tại của 25 trang hi-fi (quét chỉ đọc 28/11/2026, sau giai đoạn 3)

Màn là frame 375×812 trong section. Liên kết là số action điều hướng trên màn và lớp con. Trên cả 25 trang: không có liên kết hỏng, không có liên kết trỏ sang trang khác, không còn chữ "Chưa có MSG", trang nào cũng có frame "Thông tin UC".

| UC | Phụ trách | Id trang | Section | Màn | Liên kết | Flow |
|---|---|---|---|---|---|---|
| UC01 | Mạnh | `239:1836` | 2 | 6 | 7 | 4 |
| UC02 | Mạnh | `239:1837` | 3 | 9 | 13 | 5 |
| UC03 | Mạnh | `239:1838` | 2 | 3 | 1 | 2 |
| UC04 | Mạnh | `239:1839` | 6 | 20 | 38 | 9 |
| UC05 | Mạnh | `239:1843` | 3 | 7 | 9 | 4 |
| UC06 | Mạnh | `239:1844` | 4 | 24 | 41 | 10 |
| UC07 | Mạnh | `239:1845` | 4 | 14 | 20 | 6 |
| UC08 | Hiếu | `227:101` | 7 | 24 | 29 | 13 |
| UC09 | Hiếu | `227:102` | 2 | 7 | 9 | 5 |
| UC10 | Hiếu | `227:103` | 4 | 13 | 21 | 5 |
| UC11 | Bảo | `2223:1836` | 4 | 20 | 39 | 4 |
| UC12 | Bảo | `2281:4385` | 3 | 12 | 28 | 3 |
| UC13 | Bảo | `2281:4386` | 4 | 11 | 28 | 4 |
| UC14 | Bảo | `2281:4387` | 1 | 3 | 2 | 2 |
| UC15 | Hiếu | `2281:5266` | 4 | 9 | 12 | 6 |
| UC16 | Hiếu | `227:104` | 2 | 7 | 7 | 3 |
| UC17 | Hiếu | `227:105` | 4 | 15 | 19 | 7 |
| UC18 | Hiếu | `227:106` | 2 | 7 | 9 | 3 |
| UC19 | Hiếu | `227:107` | 3 | 8 | 13 | 4 |
| UC20 | Bảo | `2281:2671` | 1 | 4 | 10 | 1 |
| UC21 | Bảo | `2281:2672` | 3 | 11 | 32 | 3 |
| UC22 | Bảo | `2281:2673` | 2 | 6 | 7 | 3 |
| UC23 | Mạnh | `239:1840` | 1 | 3 | 5 | 1 |
| UC24 | Mạnh | `239:1841` | 1 | 3 | 6 | 1 |
| UC25 | Mạnh | `239:1842` | 1 | 3 | 6 | 1 |
| **Tổng** | | | **73** | **247** | **414** | **109** |

So với số ghi ở các mục trước: UC04 nay 19 màn, 9 flow (thêm C1, C2, E06). Số flow UC12, UC22 trong bảng là sau khi xóa flow trùng ở giai đoạn 5 (lúc quét giai đoạn 4 là 4 và 4, tổng 111). Số liên kết UC05, UC06, UC07, UC10, UC11, UC13 là sau khi nối các nút còn thiếu đích (lúc quét giai đoạn 4 tổng là 375). UC18 đã xếp section Chính theo 01, 02, 03.

### Việc còn mở (chuyển sang giai đoạn 5 hoặc chờ người phụ trách)

- ~~Nút chưa có màn đích trong trang~~: đã xử lý, xem mục "Nối các nút chưa có màn đích".
- ~~Đối chiếu hộp "Chuyển tới"~~ (đạt ở giai đoạn 5): sang UC11 (từ UC09, UC10, UC19), sang UC16 · 01 và UC17 · A2 (từ UC12 · B2), sang UC12, UC09 (từ UC11 · A3 "Xem tủ lạnh", "Về danh sách"). Giai đoạn 5 kiểm tra bằng script: mọi chuỗi `→ UCxx · <số> <tên>` phải khớp tên một màn có thật.
- UC04: quản trị viên dùng chung UC04 nhưng không thuộc nhóm; chưa vẽ biến thể ẩn hai công tắc Phân công mua sắm, Hoạt động nhóm.
- UC06 · B8: thông báo đẩy tới trưởng nhóm không vẽ.
- Hiếu: chưa có mục ghi chú riêng cho UC08, UC09, UC15–UC18 trong file này; ba trang Task flow, User flow, Information Architecture vẫn trống. Cần báo Hiếu và Mạnh các thay đổi dữ liệu mẫu và đánh số ở giai đoạn 2–3.

## Kết quả giai đoạn 5 – kiểm chứng (28/11/2026)

Kiểm tra bằng script chỉ đọc trên cả 25 trang (`check2.js` trong scratchpad của phiên, không lưu lâu dài), rồi chụp 4 section để kiểm tra hiển thị. Chỉ sửa trên Figma hai flow trùng; không sửa màn nào.

Các mục kiểm tra và kết quả:

| Mục kiểm tra | Kết quả |
|---|---|
| Tên màn dạng `UCxx · <số> <tên>`, đúng mã UC của trang | Đạt, 228/228 màn |
| Màn ở y = 150, x = 80 + 535·i trong section | Đạt |
| Mỗi màn có `Ghi chú · <tên màn>` ở y = 986, cùng x | Đạt |
| Màn ngoại lệ (Exx) có "Rẽ từ" và "Sau đó" trong ghi chú | Đạt |
| Màn có liên kết thì ghi chú có dòng "Liên kết" | Đạt |
| Status Bar là layer trên cùng của màn | Đạt |
| Nhãn section trùng tên section; section đầu cách frame "Thông tin UC" 120 px, các section sau cách nhau 120 px | Đạt |
| Liên kết prototype: không hỏng, không trỏ sang trang khác | Đạt, 375 liên kết |
| Flow: nút đích tồn tại, không trùng `nodeId` | Đạt sau khi sửa (xem dưới) |
| Hộp "Chuyển tới" và các chuỗi `→ UCxx · <số> <tên>` trong ghi chú: mã màn tồn tại ở trang đích, tên là phần đầu tên màn thật | Đạt, mọi đích trên 22 trang có hộp (UC07, UC08, UC10 không có) |
| Không còn "Chưa có MSG", "Trứng và sữa", "Hải sản", "Ngày tham gia", "Lê Hiếu", "Trần Gia Bảo", "P2-", "P1 ·" trên màn | Đạt |
| MSG35 nguyên văn với "người khác"; MSG33 nguyên văn Phụ lục C | Đạt |

- **Đã sửa:** xóa flow trùng "UC12 · A – Xem danh sách thực phẩm trong tủ" bắt đầu ở UC12 · E05 và flow trùng "UC22 · Chính – Xuất báo cáo lãng phí" bắt đầu ở UC22 · 01b. Nguyên nhân: nhân bản (`clone`) một màn đang là điểm bắt đầu flow thì Figma chép luôn flow. Nay UC12 có 3 flow (A, B, E01), UC22 có 3 flow (Chính, E01, E02); tổng 109 flow. Lưu ý kỹ thuật: sau khi nhân bản màn, đọc lại `flowStartingPoints` và lọc theo màn.
- **Không phải lỗi:** UC11 · E01 có "Rau thơm các loại · 1 bó". Đây là mặt hàng tên tự do (nhánh của chính E01), khác số liệu lãng phí UC21 đã đổi sang Hành lá.
- **Ảnh chụp kiểm tra** (không thấy chữ tràn, sheet lệch đáy, chồng lấn sai): UC12 · Ngoại lệ (E01–E05), UC22 · Chính (01, 01b, 02), UC25 · Chính (01–03), UC04 · C (C1, C2). Các section khác chưa chụp lại sau giai đoạn 3; giai đoạn 3 chỉ dời section và đổi thứ tự layer Status Bar, không đổi bố cục màn.
- **Giới hạn:** script chỉ so mã và phần đầu tên màn trong hộp "Chuyển tới", không kiểm tra nghĩa của nút được chạm. Chưa chạy thử từng flow trong chế độ Present. Kiểu thiết bị trình chiếu (iPhone) phải chọn tay, script không đọc được.
- **Vẫn mở** (không thuộc phạm vi kiểm chứng, cần người phụ trách quyết định): các nút chưa có màn đích và các việc khác ở mục "Việc còn mở" của giai đoạn 4.

## Nối các nút chưa có màn đích (28/11/2026)

Bảo chốt năm câu hỏi: **không thêm màn mới**. Nút nối sang màn kết quả gần đúng đã có, ghi chú ghi rõ "(minh họa)" và chỗ khác số liệu. Đích ở trang khác dùng hộp "Chuyển tới".

| Trang | Nút | Đích | Ghi chú màn nguồn |
|---|---|---|---|
| UC11 | E01 "Chọn thực phẩm" | B2 (MOVE_IN) | Minh họa bằng bộ chọn của biến thể B; thực tế chọn xong quay về A2 |
| UC11 | E01b "Xác nhận" | A3 | Thực tế chỉ tạo 1 lô Cà chua |
| UC11 | E05b "Lưu" | B4 | B4 là lô của luồng B, số liệu khác |
| UC10 | E02 "Gộp" | A3 | A3 là danh sách mới, không phải danh sách được gộp |
| UC10 | E03 "Thêm" | B3 | B3 thêm vào "Chợ đầu tuần", nhánh B2a tạo danh sách mới |
| UC13 | B4 "Xác nhận" | B3 | B3 là kết quả trừ theo FEFO |
| UC13 | E03 "Vẫn dùng lô này" | B4 | B4 là lô Cà chua HSD 09/12; thực tế là lô Đậu phụ HSD 07/12 |
| UC06 | A3 "Thu hồi" | A7 | A7 hỏi thu hồi R3T8 PL5D; từ A3 là A7K9 2MXQ |
| UC06 | A8 "Tạo mã mới" | A6 | A6 hiện R3T8 PL5D; thực tế là mã khác |
| UC05 | Quay lại ở A3, B3 | A1 (MOVE_OUT) | Như A2 |
| UC07 | Quay lại ở A4, B3 | A1 (MOVE_OUT) | |
| UC07 | Quay lại ở A1, C1 | Hộp `→ UC05 · A1 Bộ chọn không gian` | Dòng "Chuyển tới" trong ghi chú |
| UC07 | E03 "Giải tán nhóm" | Hộp `→ UC07 · C3 Trang chủ – Cá nhân` | Cùng dạng, người dùng là Lan |
| UC07 | E03 "Hủy" | Hộp `→ UC05 · B3 Nhóm vừa tạo` | |

- Chuyển cảnh: kết quả sau xác nhận dùng DISSOLVE 0,2 s; nút quay lại MOVE_OUT phải 0,3 s; E01 "Chọn thực phẩm" MOVE_IN trái 0,3 s. Liên kết gắn lên chính nút (Button trong sheet, nút trong Bottom CTA Bar, `leading`).
- Hộp "Chuyển tới" mới ở UC07 dựng theo mẫu hộp của UC05 (rộng 140, viền nét đứt 6/4 xám, chữ 12 Regular và 14 Semi Bold), đặt cách cạnh phải màn 12 px, ngang phần tử được chạm.
- Sửa kèm:
  - UC10 · Ngoại lệ – Biến thể B nới cao 1300 → 1338 vì ghi chú E03 dài thêm (section cuối trang, không phải dời section nào).
  - UC11 · E05b: câu "chip Riêng của nhóm cần duyệt" đổi thành "chữ giao diện (loại c)".
  - UC07 · A2, B1: phụ đề sheet "Thành viên · tham gia …" đổi thành "Thành viên", vì `Member` không có ngày tham gia. Giai đoạn 2 bỏ sót chỗ này; script giai đoạn 5 chỉ dò chuỗi "Ngày tham gia" nên cũng không bắt được. Mục "Hoạt động gần đây" vẫn giữ ngày, vì `Activity` có `createdAt`.
- Kiểm chứng: quét lại 6 trang (UC05 9, UC06 39, UC07 19, UC10 19, UC11 38, UC13 28 liên kết), không có liên kết hỏng hay trỏ sang trang khác. Chụp lại hai section UC07 (A, Ngoại lệ), các hộp mới hiển thị đúng chỗ. Các trang khác không chụp lại, vì chỉ thêm liên kết và sửa chữ ghi chú, không có chữ tràn khỏi ghi chú (đã kiểm tra bằng script).
- Không còn nút nào trong danh sách giai đoạn 4 chưa có đích.

# Mũi tên trực quan hóa liên kết trên hi-fi (từ 28/11/2026)

Thử trên UC08 trước, chưa áp dụng cho các trang khác. Phần này tách khỏi đợt refactor hi-fi theo đặc tả và backend ở trên.

## Quy ước

- Mũi tên sinh tự động, không vẽ tay, từ hai nguồn:
  - **Liên kết prototype đi tới** (khớp dòng "Liên kết" trong ghi chú).
  - **Mũi tên rẽ** vào màn ngoại lệ, lấy từ dòng "Rẽ từ" trong ghi chú: từ phần tử gây ra nhánh tới màn Exx. Đây không phải liên kết prototype (một nút chỉ có một đích, ví dụ 04 "Lưu" → 04b) nên danh sách điểm rẽ khai báo tay trong script; tên layer thêm hậu tố ` (rẽ)`.
- Mỗi mũi tên gồm `Vùng chạm · <màn> "<nút>"` (viền quanh phần tử, một viền cho mỗi phần tử dù có nhiều mũi tên) và `Mũi tên · <màn> "<nút>" → <màn đích>`.
- **Chỉ vẽ chiều đi tới.** Nút quay lại, đóng (`leading`, `close` của Sub Header và sheet) không vẽ mũi tên, vì làm rối bản vẽ; đích của chúng chỉ ghi ở dòng "Liên kết" trong ghi chú. Nút "Thử lại", "Đã hiểu" trên màn ngoại lệ vẫn vẽ. Ngoại lệ: nút đóng hoặc quay lại mà chính nó gây ra nhánh ngoại lệ (dẫn tới màn Exx, ví dụ UC22 · 02 nút đóng → E03 "đóng không lưu") thì vẫn vẽ, dưới dạng mũi tên rẽ (chốt 28/11/2026). Chạm lớp phủ (`Overlay`) đóng sheet cũng tính là quay lại.
- Màu theo **section của màn đích**: xanh dương `#2563EB` = luồng thành công; cam `#EA580C` = luồng thay thế.
  - Trang **có** section Chính (như UC08): chỉ màn trong section Chính là luồng thành công; biến thể A/B/C và Ngoại lệ là luồng thay thế.
  - Trang **không có** section Chính (chỉ có A/B/C và Ngoại lệ): A/B/C là luồng thành công, Ngoại lệ là luồng thay thế (chốt 28/11/2026).
  - **Hộp "Chuyển tới"** (đích ở trang UC khác): vẽ mũi tên từ phần tử được chạm tới hộp, màu theo loại của màn đích ở trang kia, áp đúng hai quy tắc trên cho trang đích (chốt 28/11/2026).
- Mũi tên rẽ dùng cùng kiểu với mũi tên liên kết. Nét liền dày 2,5, đầu mũi tên `ARROW_LINES`, góc bo 8; vùng chạm viền 1,5 cùng màu.
- **Khi nguồn rẽ chưa được vẽ** (trạng thái nguồn khác dữ liệu các màn đã có), **hoặc nguồn ở trang UC khác hay ngoài ứng dụng** (chốt 28/11/2026): không trỏ mũi tên từ màn gần đúng. Thay vào đó thêm màn minh họa `Exxa` đứng trước, đổi màn ngoại lệ cũ thành `Exxb`, nối liên kết prototype `Exxa → Exxb` (DISSOLVE 0,2 s), dời flow `UCxx · Exx …` sang bắt đầu ở `Exxa`. Ghi chú `Exxa` mở đầu bằng "Rẽ từ: <màn thật>, bước …"; ghi chú `Exxb` ghi "Rẽ từ: Exxa". Nếu trang đã có sẵn màn `Exxb` không liên quan (ví dụ UC11 E01b, UC17 E02b) thì chỉ thêm `Exxa` đứng trước và giữ nguyên tên `Exx`, không đổi tên màn nào (chốt 29/11/2026).
- Định tuyến: màn kế bên phải thì mũi tên thẳng; cùng section thì đi qua khe giữa màn, lên rãnh phía trên màn (y 94–142 trong section), thả xuống cạnh trên màn đích; khác section thì đi vòng lề trái trang (x < 0), vào cạnh trái nếu đích ở cột đầu, còn lại vào cạnh trên qua rãnh. Nút ở nửa dưới màn thoát qua rãnh dưới màn (giữa màn và ghi chú).
- Tất cả nằm trong group cấp trang `Liên kết · Mũi tên (tự sinh)` (đã khóa), kèm frame `Chú giải · Mũi tên liên kết` ở (1680, 0). Dời màn hoặc section thì phải sinh lại (script xóa group và chú giải cũ rồi vẽ lại).
- Lưu ý kỹ thuật: `get_screenshot` không hiện lớp cấp trang chồng lên section; kiểm tra bằng `section.screenshot({contentsOnly:false})` trong `use_figma`. Nhân bản màn đang là điểm bắt đầu flow thì Figma chép luôn flow: đọc `flowStartingPoints` trước khi nhân bản rồi đặt lại toàn bộ danh sách.

## Kết quả trên UC08 (28/11/2026)

- 21 mũi tên: 15 liên kết đi tới và 6 mũi tên rẽ (02 "Tạo" → E01; 04 "Lưu" → E02, E03, E09; B1b "Giao việc" → E06; C1 bộ chuyển không gian "Nhóm Gia đình ▾" → E08).
- Thêm 3 màn minh họa nguồn rẽ, đổi tên màn cũ:
  - `E04a Chọn lại mặt hàng đã giao` (`2576:3372`): nhân bản B1b; Cá basa, Cá lóc "Đã giao cho Đức"; sheet thêm dòng "Bỏ phân công" (Option Row, bước B3a) → `E04b Bỏ phân công`.
  - `E05a Chọn mặt hàng đã mua để giao` (`2576:3512`): nhân bản B1b, danh sách "Đi chợ cuối tuần" (Đang mua, 1/3), chọn Rau muống và Thịt ba chỉ đã mua, giao Đức; "Giao việc" → `E05b Phân công có mặt hàng đã mua`.
  - `E07a Chạm sửa mặt hàng đã nhập tủ` (`2576:3630`): nhân bản E07b bỏ toast MSG32; dòng Thịt ba chỉ → `E07b Sửa mặt hàng đã nhập tủ (MSG32)`.
- Section `Ngoại lệ – Phân công và quyền` nay 5 màn (E04a, E04b, E05a, E05b, E06), rộng 2675; `Ngoại lệ – Trạng thái khác` 4 màn (E07a, E07b, E08, E09), rộng 2140. Flow E04, E05, E07 bắt đầu ở màn "a". Ghi chú B1b sửa "(xem E04a, E04b)"; frame Thông tin UC sửa "E05b, E08".
- Trang UC08: 24 màn, 29 liên kết, 13 flow.
- Bảng "Trạng thái hiện tại của 25 trang hi-fi" (giai đoạn 4) đã cập nhật theo đợt này: UC08 từ 21 lên 24 màn, 26 lên 29 liên kết; tổng 231 màn, 391 liên kết.

## Kế hoạch cho 24 trang còn lại (chốt 28/11/2026)

Thứ tự ưu tiên theo mức độc lập: số UC khác mà trang gọi tới qua hộp "Chuyển tới" (quét chỉ đọc 28/11/2026). Trong mỗi đợt, trang ít màn và ít ngoại lệ làm trước.

| Đợt | Trang (UC được gọi) |
|---|---|
| 0 | Chuẩn bị (xem dưới) |
| 1 – không gọi UC nào | UC10 |
| 2 – gọi 1 UC | UC24 (UC23), UC25 (UC23), UC14 (UC12), UC22 (UC21), UC13 (UC12), UC09 (UC11), UC19 (UC11), UC15 (UC16), UC01 (UC02), UC04 (UC02), UC07 (UC05), UC06 (UC05) |
| 3 – gọi 2 UC | UC23, UC03, UC02, UC05, UC17, UC11 |
| 4 – gọi từ 3 UC | UC20, UC16, UC18, UC21, UC12 |

Đợt 0:
- Viết lại script UC08 thành script dùng chung (tham số: id trang, mã UC, danh sách điểm rẽ khai báo tay; tự nhận biết trang có hay không có section Chính; xử lý hộp "Chuyển tới"). Script chỉ lưu trong scratchpad của phiên; phiên sau dựng lại theo mục "Quy ước" ở trên.
- Quét chỉ đọc cả 25 trang, lập bảng `UCxx · <số màn>` → luồng thành công/thay thế, để tô màu mũi tên tới hộp "Chuyển tới".
- Chạy lại trên UC08: phải giữ nguyên 21 mũi tên.

Mỗi trang:
1. Quét liên kết đi tới, hộp "Chuyển tới", dòng "Rẽ từ" của từng màn ngoại lệ.
2. Phân loại dòng "Rẽ từ":
   - (a) phần tử nguồn có trên màn trong trang, kể cả ca chỉ khác trạng thái máy chủ không nhìn thấy ("giả định", như UC08 E06): vẽ mũi tên rẽ.
   - (b) nguồn đã là liên kết prototype (E01b ← E01, UC12 E05 ← E04): không thêm.
   - (c) nguồn ở trang khác hoặc ngoài ứng dụng: dựng màn `Exxa`. Đã thấy: UC06 E06 (Tin nhắn), UC07 E03 (UC05 · B3), UC15 E02 (UC16 · 01b), UC16 E02 (công thức mẫu).
   - (d) nguồn chưa vẽ (dữ liệu nhìn thấy khác): đề xuất `Exxa`.
3. Hỏi người thiết kế các ca (c), (d) và phần tử nguồn chưa rõ trước khi dựng (tối đa 4 câu mỗi lượt). Ví dụ UC21 E03 có hai nguồn B1 hoặc B3.
4. Dựng các màn `Exxa` được duyệt; dời màn, ghi chú, flow.
5. Sinh mũi tên và chú giải; chụp từng section bằng `section.screenshot({contentsOnly:false})`.
6. Ghi kết quả trang vào mục này; cập nhật bảng trạng thái 25 trang nếu số màn hoặc liên kết đổi.

Số liệu quét (liên kết đi tới / số màn ngoại lệ): UC01 6/3, UC02 9/3, UC03 1/0, UC04 25/6, UC05 5/1, UC06 31/9, UC07 17/3, UC09 7/4, UC10 13/4, UC11 31/12, UC12 19/5, UC13 23/3, UC14 1/0, UC15 9/3, UC16 4/2, UC17 14/4, UC18 2/2, UC19 10/5, UC20 9/0, UC21 23/3, UC22 6/3, UC23 3/0, UC24 5/0, UC25 5/0.

## Kết quả vòng 0 (28/11/2026)

- Phân loại màn trên 25 trang (quét chỉ đọc). Trang có section Chính: UC01, UC08, UC09, UC14, UC15, UC16, UC18, UC19, UC20, UC22, UC23, UC24, UC25; ở các trang này màn mã số (01, 02b…) là luồng thành công, màn A/B/C và Exx là luồng thay thế. Các trang còn lại: màn A/B/C là luồng thành công, Exx là luồng thay thế. Script dùng đúng quy tắc này (danh sách `MAIN_PAGES`) cho cả màn trong trang lẫn đích của hộp "Chuyển tới".
- Script dùng chung `link-arrows.js` (scratchpad của phiên). Tham số: `PAGE_ID`, `BRANCHES = [[id phần tử nguồn, id màn đích, nhãn?]]`, `BOX_SRC = {id hộp: id phần tử nguồn}` (tùy chọn, khi dò tự động sai), `SHOTS` (id section cần chụp). Không vẽ: `leading`, `close`, `Overlay` (chạm lớp phủ đóng sheet) và phần tử có nhãn "Quay lại", "Đóng", "Hủy".
- Hộp "Chuyển tới": script tìm frame cấp section có dòng `→ UCxx · <số màn>`, lấy nhãn `Chạm "<nút>"` (và tiền tố `Exx ·` nếu có) để dò phần tử nguồn trên màn gần nhất bên trái, chọn phần tử cùng nhãn gần độ cao hộp nhất. Hộp nào không dò được thì báo `unresolved`; khi đó khai báo `BOX_SRC`. Phần này chưa chạy thật (UC08, UC10 không có hộp); kiểm chứng ở UC24.
- Chạy lại trên UC08: giữ nguyên 21 mũi tên.

## Kết quả vòng 1 – UC10 (28/11/2026)

- Phân loại "Rẽ từ": E02 ← A2 "Gộp vào danh sách có sẵn" đã là liên kết prototype; E04 ← B2 "Thêm" (B4a, trạng thái máy chủ) là mũi tên rẽ; E01, E03 dựng màn minh họa (đã chốt).
- Thêm 2 màn, đổi tên màn cũ:
  - `E01a Chọn khoảng ngày đã đủ nguyên liệu` (`2587:2843`): nhân bản A1, Date Navigator "T2 08/12 – T2 08/12", các cột T3–CN mờ 30%. Trong ngày T2: Bánh mì đã nấu, Trứng xào và Thịt kho đủ, nên khớp 5a. "Tạo danh sách mua sắm" → `E01b Tủ đã đủ nguyên liệu (MSG15)`.
  - `E03a Công thức có nguyên liệu khác đơn vị` (`2587:3033`): nhân bản B1 ở trạng thái đã cuộn tới danh sách nguyên liệu; thêm dòng Nước dừa 200 ml, chip "Thiếu", ghi chú "Tủ lạnh tính theo quả" (giả định như E03b). "Thêm phần thiếu vào danh sách mua sắm" → `E03b Không quy đổi được, chưa có danh sách`.
- Section `Ngoại lệ – Biến thể A` nay E01a, E01b, E02; `Ngoại lệ – Biến thể B` nay E03a, E03b, E04; cả hai rộng 1605. Flow E01, E03 bắt đầu ở màn "a". Ghi chú E01b, E03b sửa "Rẽ từ", bỏ dòng "Giả lập: mở từ flow"; ghi chú A2 sửa "→ E01b (nguồn rẽ minh họa ở E01a)".
- 13 mũi tên: 12 liên kết đi tới và 1 mũi tên rẽ (B2 "Thêm" → E04). Trang UC10: 13 màn, 21 liên kết, 5 flow (đã cập nhật bảng trạng thái).

## Kết quả vòng 2 (28/11/2026)

Thứ tự đã làm: UC24, UC25, UC14 (không có ngoại lệ), rồi UC22, UC13, UC09, UC19, UC15, UC01, UC04, UC07, UC06. Mọi trang chụp lại từng section bằng `section.screenshot`; không còn điểm rẽ hay hộp "Chuyển tới" nào không dò được.

Bổ sung cho script dùng chung (scratchpad):
- Điểm rẽ khai báo theo mã màn: `{from:'<mã màn nguồn>', linkTo:'<mã màn>'|name:'<regex tên layer>'|text:'<regex chữ>', to:'<mã Exx>', label?}`. `linkTo` lấy phần tử của màn nguồn đang có liên kết tới màn đó (ví dụ nút "Xác nhận" của 02 → 03 cũng là nguồn rẽ của E03, E04).
- Hộp "Chuyển tới": đọc dòng `Chạm …` (nhãn trong ngoặc kép có thể đứng sau chữ khác, ví dụ `Chạm thẻ "Sắp hết hạn"`); hộp "Chạm nút quay lại/đóng/hủy" bỏ qua theo quy ước. Hộp mô tả kết quả, không có thao tác chạm (UC22 "Lưu tệp xong…", "Màn báo cáo giữ nguyên") thì khai báo `BOX_SRC` trỏ vào chính màn nguồn; mũi tên đi từ cạnh phải màn, không vẽ vùng chạm.
- Liên kết gắn lên cả màn (chuyển màn hẹn giờ, UC22 · 01b → 02 sau 1,5 giây): mũi tên đi từ cạnh màn, nhãn "Sau 1,5 giây", không vẽ vùng chạm.

Màn minh họa nguồn rẽ đã dựng (đều nối liên kết a → b, DISSOLVE 0,2 s; flow Exx chuyển sang màn "a"; ghi chú "b" sửa "Rẽ từ: Exxa …"):
- UC15 `E02a Chi tiết công thức của tôi` (`2592:2576`): nhân bản E02b bỏ lớp phủ và hộp thoại; nút ⋮ → E02b (gộp bước chọn "Xóa"). Nguồn thật ở UC16 · 01b.
- UC07 `E03a Gia đình – Nhóm Bạn cùng phòng` (`2592:3458`): nhân bản E03b bỏ hộp thoại; "Rời nhóm" → E03b. Nguồn thật ở UC05 · B3.
- UC04 `E06a Xác nhận xóa tài khoản – Hiếu` (`2592:4775`): nhân bản C2, đổi sang dữ liệu Hiếu (avatar H, họ tên, hieu@example.com trong sheet); "Xóa tài khoản" → E06b (MSG24).
- UC06 `E02a Gia đình – nhóm đã đủ 10/10` (`2592:6754`): nhân bản E02b bỏ hộp thoại; "Mời thành viên" → E02b.
- UC06 `E06a Màn hình khóa – tin nhắn mời từ Hiếu` (`2592:6832`): nhân bản màn hình khóa UC14 · 01 (khác trang), giờ 10:20, thông báo "TIN NHẮN · Hiếu" với lời mời và mã A7K9 2MXQ, biểu tượng xanh giữ chỗ; chạm thông báo → E06b.

Mũi tên rẽ theo từng trang (ngoài các liên kết đi tới):
- UC22: 02 nút đóng → E03; 02 dòng tệp `.pdf` → E02 (xem trước tệp, 2b); hai hộp kết quả → UC21 · B1.
- UC09: 01 ô đánh dấu Rau muống → E03 (6b); 01 ô đánh dấu Cà chua → E04 (6a).
- UC19: 01 "Đã nấu" → E01 (4a, 4b); 02 "Xác nhận" → E03, E04.
- UC15: 02 "Lưu" → E01.
- UC01: 02 ô nhập mã → E02, E03.
- UC04: A3 "Chọn từ thư viện" → E02; A4 "Lưu" → E03.
- UC07: A3 "Xóa khỏi nhóm" → E01.
- UC06: A2 "Mời thành viên" → E01, E03; B3 "Tiếp tục" → E08, E09.
- UC13, UC14, UC24, UC25: không cần mũi tên rẽ (ngoại lệ đã có liên kết, hoặc không có ngoại lệ). UC14: ba hộp sang UC12 · B2 khai báo `BOX_SRC` (thông báo trên màn hình khóa, thẻ "Sắp hết hạn", dòng thông báo trong hộp thư).

Số mũi tên (liên kết + rẽ + hộp): UC24 3, UC25 3, UC14 4, UC22 10, UC13 19, UC09 10, UC19 14, UC15 12, UC01 9, UC04 25, UC07 14, UC06 33. Bảng trạng thái 25 trang đã cập nhật: UC04 20 màn/38 liên kết, UC06 24/41, UC07 14/20, UC15 9/12; tổng 238 màn, 398 liên kết.

~~Còn để ý: nhãn vùng chạm chưa đẹp ("4", "more")~~: đã sửa ở lượt rà soát dưới đây.

### Rà soát vòng 2 (29/11/2026)

Quét chỉ đọc 12 trang của vòng 2 (nhóm mũi tên, chú giải, flow, màn ngoại lệ chưa có mũi tên vào, chữ còn nhắc mã màn cũ), rồi quét chéo cả 25 trang tìm chỗ nhắc `UCxx · Exx` đã đổi tên ở vòng 1–2 và trên UC08.

Đạt, không phải sửa:
- Mọi trang có group mũi tên và chú giải; chú giải không chồng lên frame nào; flow không hỏng, không trùng, không trỏ ra ngoài trang (kể cả UC14, nơi E06a của UC06 được nhân bản từ đó).
- Mọi màn ngoại lệ đều có mũi tên đi vào, trừ các màn "a" (đúng thiết kế: điểm bắt đầu nhánh, như UC08).

Đã sửa:
- Chữ còn nhắc mã cũ: frame Thông tin UC của UC15 ("MSG19 ở E02b"), UC07 ("E03a, E03b dùng Nhóm Bạn cùng phòng"), UC04 ("ngoại lệ E06a, E06b"); ghi chú UC04 · C1 "(xem E06a, E06b)"; ghi chú UC05 · B3 "UC07 · E03a, E03b"; ghi chú UC09 · E02 "UC08 · E07b"; hộp "Chuyển tới" ở UC16 nay trỏ `→ UC15 · E02b Xóa công thức (MSG19)` (cả tên layer hộp). Dòng `• Flow: "UCxx · Exx …"` trong ghi chú màn "a" là tên flow, giữ nguyên.
- Frame Thông tin UC của 6 trang có màn "a" (UC08, UC10, UC15, UC07, UC04, UC06): thêm một dòng cuối mục "Quyết định riêng của bản hi-fi" ghi màn minh họa mới, màn đổi tên và flow bắt đầu ở màn "a". Thay chữ bằng `insertCharacters`/`deleteCharacters` để giữ định dạng.
- Frame Thông tin UC dùng auto-layout nên cao thêm; đã dời mọi section và group mũi tên cùng một khoảng để section đầu lại cách frame 120 px (UC08 +18, UC10 +24, UC15 +18, UC04 +24, UC06 +24, UC07 +48 – UC07 vốn lệch 24 px từ trước).
- Nhãn mũi tên (tên layer): `more` → "⋮", `Heart` → "♡", `QR Code` → "Mã QR"; nhãn chỉ là số thì lấy tên lớp ("Ô mã" ở UC01) hoặc "Thanh trượt (giá trị 3)" (UC04). Sinh lại mũi tên UC01, UC04, UC06, UC13, UC15; số mũi tên không đổi.

Lưu ý quy trình:
- Scratchpad bị dọn giữa hai phiên làm mất `link-arrows.js`; đã dựng lại từ bản chạy vòng 2 kèm luật nhãn mới. Phiên sau nên kiểm tra tệp còn không trước khi chạy.
- Khi dời section (ví dụ vì frame Thông tin UC cao thêm), dời group mũi tên cùng khoảng (mở khóa, dời, khóa lại) hoặc sinh lại mũi tên.

## Kết quả vòng 3 (29/11/2026)

Thứ tự: UC23, UC03 (không có ngoại lệ), UC02, UC05, UC17, UC11. Mọi trang chụp lại từng section; không còn điểm rẽ hay hộp nào không dò được.

Phân loại "Rẽ từ":
- Đã có liên kết sẵn: UC02 E01, E02; UC05 E01; UC17 E02; UC11 E01b, E02, E03, E05, E05b, E06–E09b.
- Mũi tên rẽ (trạng thái máy chủ không nhìn thấy): UC11 A2 "Xác nhận" → E04 (5b, đã nhập từ thiết bị khác).
- Dựng màn minh họa (đã chốt):
  - UC02 `E03a Đăng nhập – tài khoản Lan` (`2613:2410`): nhân bản E03b bỏ hộp thoại (email lan@example.com); "Đăng nhập" → `E03b Tài khoản chưa xác thực (MSG34)`.
  - UC17 `E01a Kế hoạch – tuần trước` (`2614:3407`): nhân bản E01b bỏ toast và viền ô vừa chạm; "+" Tối T5 04/12 → `E01b Ngày ngoài giới hạn (MSG28)`.
  - UC17 `E03a Thêm Thịt kho vào bữa tối T2` (`2614:3597`): nhân bản E03b bỏ hộp thoại; "Thêm" → `E03b Món đã có trong bữa`. Tiêu đề sheet ở cả E03a, E03b sửa "Tối T6 12/12" thành "Tối T2 08/12" cho khớp hộp thoại (trước đó lệch).
  - UC17 `E02a Nhập tên món tự do` (`2614:3850`): nhân bản A2, sheet "Thêm món · Tối T7 13/12" bỏ danh sách công thức, thêm Field (State=Filled) "Tên món tự do *" = "Ăn ngoài", gợi ý "Món không gắn công thức, không đối chiếu nguyên liệu", khẩu phần 3; "Thêm" → `E02b Món tự do` (giữ tên).
  - UC11 `E01a Danh sách có mặt hàng tên tự do` (`2613:4212`): nhân bản A1, Thịt ba chỉ thay bằng "Rau thơm các loại · 1 bó" (Đã mua bởi Hiếu · 17:20 · tên tự do); "Cất 2 mặt hàng đã mua vào tủ" → `E01 Mặt hàng tên tự do` (giữ tên vì đã có E01b).
- Flow UC02 E03, UC17 E01, E02b, E03, UC11 E01 bắt đầu ở màn "a". Frame Thông tin UC của UC02, UC17, UC11 thêm dòng ghi màn mới; dời section và group mũi tên để giữ khoảng 120 px (UC02 +24, UC17 +36, UC11 +24).
- Sửa chữ nhắc mã cũ trong UC17: Thông tin UC "E02, E03b"; ghi chú A3 "→ E01b (nguồn rẽ minh họa ở E01a) … → E03b (… E03a)"; ghi chú C1 "như E01b". Quét UC01, UC03, UC06, UC10, UC12, UC15, UC16, UC18, UC19: không có chỗ nhắc `UC02 · E03`, `UC17 · E01/E03`.
- UC05: hộp "Chạm "⋮ trên thành viên" → UC07 · A2" khai báo `BOX_SRC` là nút ⋮ của Đức ở A2.

Số mũi tên (liên kết + rẽ + hộp): UC23 5, UC03 3, UC02 13, UC05 10, UC17 19, UC11 35. Bảng trạng thái: UC02 9 màn/13 liên kết, UC11 20/39, UC17 15/19; tổng 243 màn, 403 liên kết.

## Kết quả vòng 4 (29/11/2026)

Thứ tự: UC20, UC16, UC18, UC21, UC12. Mọi trang chụp lại từng section; không còn điểm rẽ hay hộp nào không dò được. Bốn ca nguồn rẽ chưa vẽ hoặc ở trang khác đã hỏi Bảo; tất cả chọn dựng màn minh họa `Exxa`.

- UC20 (không có ngoại lệ): 8 mũi tên (5 liên kết, 3 hộp). Ba hộp sang UC12 · A2, UC16 · 01, UC11 · B3 khai báo `BOX_SRC` (hộp ghi "Chạm một công thức", "Chạm một mục danh mục" không có nhãn trong ngoặc kép).
- UC16: thêm `E01a Thịt kho – 2 khẩu phần` (nhân bản E01, lượng giảm một nửa, "+" → E01b) và `E02a Danh sách công thức mẫu` (nhân bản UC15 · E03, "Cá kho" → E02b); E01, E02 đổi thành E01b, E02b. Flow E01, E02 bắt đầu ở màn "a". Section Ngoại lệ rộng 2520. 10 mũi tên (4 liên kết, 6 hộp). Đã xóa liên kết sót trỏ sang UC15 trên E02a.
- UC18: thêm `E01a Gợi ý món – không gian Cá nhân` và `E02a Gợi ý món – tủ gần cạn` (nhân bản màn 02, ẩn thẻ gợi ý, hiện trạng thái đang tải; tự chuyển sau 1,5 giây sang E01b, E02b); E01, E02 đổi thành E01b, E02b. Section Ngoại lệ rộng 2520. 8 mũi tên (4 liên kết gồm 2 hẹn giờ, 4 hộp). Dữ liệu "Cá nhân" và "tủ chỉ còn Trứng gà, Sữa tươi" là giả định, ghi trong ghi chú.
- UC21: thêm `E03a Chọn khoảng 24/11 – 30/11` (nhân bản B2, hai ô ngày điền 24/11/2025 và 30/11/2025, "Áp dụng" → E03b; nền vẫn là dữ liệu B1); E03 đổi thành E03b. Section Ngoại lệ rộng 2140. 29 mũi tên (22 liên kết, 7 hộp).
- UC12: thêm `E01a Tủ lạnh – đang tải` (nhân bản A1, ẩn danh sách, dải thống kê "–", tự chuyển sau 1,5 giây); E01 đổi thành E01b; E02–E05 và các hộp dời sang phải 535 px; section Ngoại lệ rộng 3210. 28 mũi tên (17 liên kết, 11 hộp).
- Mỗi trang có màn "a": flow bắt đầu ở màn "a"; ghi chú "a" mở đầu bằng "Rẽ từ: …" và "Sau đó: …"; ghi chú "b" sửa "Rẽ từ: Exxa"; frame Thông tin UC thêm dòng ghi màn mới; dời section để giữ khoảng 120 px (UC16 +18, UC18 +18, UC21 +24, UC12 +24).
- Cải tiến script dùng chung: bỏ nút `Chevron Left` khỏi mũi tên (nút quay lại của Sub Header dạng Button); liên kết gắn lên cả màn hẹn giờ vẽ từ cạnh phải màn, không vẽ vùng chạm; nhãn `plus` → "+"; khớp nhãn hộp theo tiền tố khi chữ bị rút gọn bằng "…".
- Quét chéo UC10, UC11, UC13, UC14, UC15, UC17, UC19, UC22: không còn chữ nhắc `UC16 · E01/E02`, `UC18 · E01/E02`, `UC21 · E03`, `UC12 · E01` theo mã cũ. Chỗ nhắc `UC12 · E02` ở UC13 vẫn đúng vì E02 không đổi tên.
- Bảng trạng thái đã cập nhật: UC12 12 màn/28 liên kết, UC16 7/7, UC18 7/9, UC21 11/32; tổng 247 màn, 414 liên kết.
- Việc còn mở: vòng 4 đã xong; cả 25 trang có mũi tên. Chưa chạy lại kiểm tra mũi tên toàn bộ 25 trang sau khi dời section; nếu Hiếu hoặc Mạnh dời màn thì cần sinh lại mũi tên (nhóm đã khóa).

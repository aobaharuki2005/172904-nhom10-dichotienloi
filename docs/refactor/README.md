# Hướng dẫn: refactor bằng Claude Code và so sánh trước/sau

Bộ file này gồm:

| File | Dùng để |
|---|---|
| `CLAUDE.md` (gốc repo) | Claude Code tự đọc mỗi phiên: phạm vi, ràng buộc, lệnh test, quy ước commit |
| `.claude/settings.json` | Cho phép sẵn lệnh go/git an toàn; chặn `git push`, `git tag`, sửa `openapi.json`, `migrations/`, LaTeX, frontend |
| `.claude/commands/refactor-*.md` | Lệnh tắt `/refactor-all` (chạy trọn, tiếp tục được), `/refactor-plan`, `/refactor-step Rxx`, `/refactor-report` |
| `docs/refactor/PLAN.md` | Kế hoạch: phạm vi, smell, thiết kế đích (UML), các bước R00–R12 |
| `docs/refactor/course/CHECKLIST.md` | Tiêu chí môn học (phân tầng, coupling/cohesion, SOLID, GRASP, pattern) |
| `docs/refactor/course/slides/` | Chỗ để slide bài giảng |
| `docs/refactor/LOG.md` | Nhật ký từng bước (Claude cập nhật) |
| `docs/refactor/REPORT-TEMPLATE.md` | Mẫu báo cáo cuối |
| `tools/refactor-metrics/` | Công cụ đo chỉ số và sinh sơ đồ lớp PlantUML (chỉ dùng thư viện chuẩn Go) |
| `scripts/refactor/*.sh` | `bootstrap.sh` (tạo nhánh riêng), `check-env.sh`, `measure.sh before/after`, `compare.sh` |

## Bước 0 — Chuẩn bị máy (Windows → dùng WSL2)

Makefile và test của backend dùng bash, `-race` (cần gcc) và Docker. Cách ít lỗi nhất trên Windows là làm mọi thứ **trong WSL2 Ubuntu**:

```powershell
# PowerShell (Admin), một lần
wsl --install -d Ubuntu
```

Cài **Docker Desktop** và bật *Settings → Resources → WSL integration* cho Ubuntu. Sau đó mở Ubuntu:

```bash
sudo apt update && sudo apt install -y git make build-essential python3 poppler-utils plantuml unzip
# Go đúng bản CI dùng
curl -LO https://go.dev/dl/go1.26.11.linux-amd64.tar.gz
sudo rm -rf /usr/local/go && sudo tar -C /usr/local -xzf go1.26.11.linux-amd64.tar.gz
echo 'export PATH=$PATH:/usr/local/go/bin:$HOME/go/bin' >> ~/.bashrc && source ~/.bashrc
```

Cài **Claude Code** trong WSL theo hướng dẫn chính thức (docs.claude.com → Claude Code), rồi đăng nhập bằng lệnh `claude`.

> Clone repo vào thư mục nhà của WSL (`~/…`), **không** đặt trong `/mnt/d/…`: chạy test trên ổ Windows qua WSL chậm hơn nhiều.

## Cách nhanh nhất: một file cho Claude Code

Đặt `REFACTOR-TKXDPM.md` vào gốc repo (hoặc thư mục trống để Claude tự clone), mở `claude` ở đó và gõ:

```
Làm theo @REFACTOR-TKXDPM.md
```

Claude Code sẽ tự giải nén bộ công cụ, tạo nhánh `refactor/tkxdpm`, đo trước, refactor R01–R11, đo sau và viết báo cáo, theo `.claude/commands/refactor-all.md`. Từ phiên sau có thể gõ `/refactor-all` để tiếp tục từ chỗ dừng. Các bước bên dưới là cách làm bằng tay.

## Bước 1 — Nhánh riêng và bộ công cụ

Báo nhóm trước khi làm (repo chung). Sau đó:

```bash
git clone --branch baocao https://github.com/aobaharuki2005/172904-nhom10-dichotienloi.git ~/dichotienloi
cd ~/dichotienloi
unzip ~/refactor-setup.zip -d .          # giải nén bộ file này vào gốc repo
bash scripts/refactor/bootstrap.sh       # tạo nhánh refactor/tkxdpm từ baocao, commit bộ công cụ,
                                         # tag before-refactor, bật Docker, kiểm tra môi trường
```

(Tùy chọn) chép slide bài giảng vào `docs/refactor/course/slides/` rồi commit.

## Bước 2 — Đo trạng thái "trước"

```bash
bash scripts/refactor/measure.sh before
git add docs/refactor/before && git commit -m "docs(refactor): số liệu trước refactor"
```

Mở `docs/refactor/before/tests/summary.txt`. **Mọi test phải đạt ở bản gốc.** Nếu có lỗi, đó là lỗi môi trường (Docker chưa chạy, thiếu `pdftotext`…), phải sửa môi trường trước. Không cho Claude sửa code lúc này.

## Bước 3 — Làm việc với Claude Code

Chạy `claude` ở gốc repo, rồi:

1. `/refactor-plan` — Claude đối chiếu PLAN với code thật, chưa sửa gì. Đọc kỹ đề xuất, trả lời câu hỏi, đồng ý thì cho Claude cập nhật PLAN và commit.
2. Lần lượt `/refactor-step R01`, `/refactor-step R02`, … `R11`. Sau mỗi bước:
   - xem diff: `git show --stat HEAD` và `git show HEAD`
   - nếu không ưng: bảo Claude sửa, hoặc `git revert HEAD`
   - gõ `/clear` trước bước tiếp theo để ngữ cảnh gọn (trạng thái đã nằm trong LOG.md và git)
3. Thời gian ít thì làm xong phạm vi A (R01–R06) trước rồi mới sang B.

## Bước 4 — Đo "sau", so sánh và viết báo cáo

```bash
bash scripts/refactor/measure.sh after
bash scripts/refactor/compare.sh        # sinh docs/refactor/COMPARISON.md
git add docs/refactor && git commit -m "docs(refactor): số liệu sau refactor và so sánh"
```

Trong Claude Code: `/refactor-report` → sinh `docs/refactor/REPORT.md`.

## Đọc kết quả

- `docs/refactor/COMPARISON.md`: bảng chỉ số trước/sau (✅ tốt hơn, ⚠️ xấu hơn), số method từng kiểu, danh sách hàm trộn tầng, kết quả test, `contract_unchanged`, danh sách commit.
- `docs/refactor/{before,after}/uml/`: sơ đồ lớp (`.puml`; có `.png` nếu đã cài plantuml).
- `docs/refactor/{before,after}/metrics.md`: chi tiết 10 hàm phức tạp nhất, bảng kiểu.

## Chạy công cụ đo bằng tay

```bash
cd tools/refactor-metrics
go run . measure ../../backend/internal/modules/inventory "../../backend/internal/modules/accounts::^group"
go run . uml -title inventory ../../backend/internal/modules/inventory > /tmp/inventory.puml
```

Ý nghĩa các chỉ số: CC = độ phức tạp vòng McCabe (1 + số `if/for/case/&&/||`). "Hàm trộn tầng" = hàm vừa đụng HTTP (`*http.Request`, `platform.Write/Decode`) vừa đụng SQL (`Exec/Query/QueryRow` hoặc chuỗi SQL). "Stamp coupling" = hàm phụ nhận `*http.Request` mà không phải handler.

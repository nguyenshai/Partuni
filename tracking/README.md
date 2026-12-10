# PartUni Execution and Tracking

Optional helper for collecting Jira/GitHub evidence. This is not a PartUni application feature and does not replace the Sprint 4 Execution report.

[SCRUM-49](https://vutrung2903.atlassian.net/browse/SCRUM-49) requires the Sprint 3 report format: tasks, board screenshots from 25/11 and 28/11, member commits/PRs, meeting notes, team decisions, issues and open work. Generated output is input for review, not proof that periodic tracking or acceptance is complete.

Keep reports and private evidence outside this repository, in the [team Sprint 4 folder](https://drive.google.com/drive/folders/1NAoIiLNtW2oqZD-F9PynXE_Pa8PC4z9O). Distinguish Jira state, team-reported claims and independently checked evidence. Branch names alone do not identify feature authors; an integration commit can contain existing team code.

Python 3.10 trở lên; chạy offline không cần thư viện ngoài. Thu thập GitHub trực tiếp cần GitHub CLI (`gh`), tài khoản có quyền vào repository và `gh auth login`. Không đưa token hoặc mật khẩu vào source.

## 1 Thu thập bằng chứng

Xuất CSV Jira với các cột tiếng Anh `Issue key`, `Summary`, `Status`, `Assignee`, tùy chọn `Description`. Hoặc dùng snapshot JSON chuẩn hóa có `capturedAt` và `issues[]` với key, summary, status, assignee, description, comments. CSV không chứa thời điểm capture sẽ được ghi unknown; không suy ra từ mtime.

Khi tài khoản gh có quyền vào repo:

```sh
python tracking/tracker.py github --repo nguyenshai/Partuni --since 2026-11-15T17:00:00Z --until 2026-11-28T16:59:59Z --out evidence/github-2026-11-28.json
```

Khoảng trên tương ứng từ 00:00 ngày 16/11 đến hết 28/11 giờ Việt Nam; đổi theo kỳ báo cáo thật. Công cụ lấy commit từ mọi branch hiện truy cập được (bao gồm trung nếu có), loại trùng SHA nhưng giữ danh sách branch; lấy toàn bộ PR và release có quyền xem. Không suy ra dữ liệu branch đã bị xóa, không suy ra số lượng là 0 nếu lỗi truy cập. Lệnh lỗi trả exit code 1 và không tạo snapshot verified giả. Tên output phải mới để không ghi đè bằng chứng cũ.

## 2 Tạo bản tổng hợp

```sh
python tracking/tracker.py build --jira evidence/jira-2026-11-28.csv --github evidence/github-2026-11-28.json --baseline evidence/jira-2026-11-27.json --evidence evidence/screenshots --out reports/tracking-2026-11-28
```

Bỏ --github, --baseline hoặc --evidence nếu chưa có. Nếu không có GitHub, báo cáo ghi UNVERIFIED. Thư mục output phải chưa tồn tại. Output gồm execution.md, tasks.csv, jira.json, github.json và evidence-manifest.json. Ghi chú họp do người tham gia ghi và xác nhận, không tự tạo từ các comment Jira. So sánh snapshot chỉ cho biết khác biệt giữa hai lần lấy dữ liệu, không khẳng định thời điểm chuyển trạng thái chính xác.

Không dùng metadata file hoặc ảnh dựng để thay thế ảnh Jira thật ngày 25/11 và 28/11. Manifest lưu SHA256 để đối chiếu file; captureTime để null cho đến khi có nguồn xác nhận. Công cụ chỉ đọc GitHub; không đổi issue, không commit, không gửi tin nhắn.

## 3 Kiểm tra

```sh
python -m unittest discover -s tracking/tests -v
```

The eight unit tests cover pagination, SHA deduplication, dates, access errors and output handling. GitHub responses are mocked. Real collection requires an authorized account and review of the returned data.

For private inputs, use paths outside the repository for both inputs and `--out`. Do not commit Jira snapshots, internal comments, reports or screenshots. Missing historical screenshots or meeting records must be marked as missing; current screenshots cannot replace historical evidence.

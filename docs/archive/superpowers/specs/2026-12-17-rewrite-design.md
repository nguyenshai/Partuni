# Thiết kế: dựng lại khung PartUni

Ngày: 2026-12-17. Trạng thái: **Trung đã duyệt**. Vì đây là repo nhóm, cần báo cả nhóm trước khi bắt đầu.

## 1. Mục đích
Nhiều thành phần chưa ai nắm rõ hoặc làm sơ sài. Cần một khung rõ ràng, chuyển từng tính năng sang để vừa hiểu vừa sửa.

## 2. Mục tiêu và giới hạn
**Mục tiêu**
- Mỗi tính năng nằm một chỗ; tìm được code mà không cần hỏi người viết.
- Bỏ hết Render và Neon; chỉ còn hướng deploy VPS (`docs/deployment-vps.md`).
- Tài liệu khớp với code.

**Không làm**
- Không thêm tính năng.
- Không đổi công nghệ, API (`docs/api.md`), cấu trúc database hay testID (`docs/test/test-ids.md`).

**Thất bại nếu**
- Tính năng đang chạy bị hỏng, hoặc code mới vẫn không ai giải thích được.

## 3. Các cách đã cân nhắc
| Quyết định | Phương án | Kết quả |
|---|---|---|
| Cách làm lại | Viết mới từ số 0 / **khung mới, chuyển từng tính năng** / sửa tại chỗ | Chọn phương án giữa: luôn có bản chạy được |
| Kiểu khung | **Theo tính năng** / Clean Architecture / theo loại file | Chọn theo tính năng: dễ hiểu nhất, chuyển code cũ sang được |

## 4. Branch
- Làm trên `rewrite`, tạo từ `trung` sau khi phần VPS đã được commit.
- `rewrite` sạch theo nghĩa: khi xong không còn file của khung cũ hay dấu vết Render/Neon. Lịch sử Git được giữ.
- Code được di chuyển và viết lại ngay trên `rewrite`, không giữ hai bản song song. Bản cũ xem ở `main`.

## 5. Khung backend
```
com/partuni/
├── common/            config, security, error, storage
├── auth/  profile/  cv/  company/  admin/
├── job/
│   ├── domain/        JobPosting, enum, repository, specification
│   ├── student/       tìm và xem tin: controller, service, DTO
│   └── recruiter/     quản lý tin: controller, service, DTO
└── application/
    ├── domain/
    ├── student/       nộp đơn, xem đơn của mình
    └── recruiter/     xem ứng viên, duyệt hoặc từ chối
```
Quy tắc:
- `student/` và `recruiter/` không gọi nhau; phần dùng chung nằm ở `domain/`.
- Controller không chứa nghiệp vụ. Service quản lý quyền và transaction.
- Tính năng này không đọc thẳng bảng của tính năng khác (hiện `ApplicationService` đọc `portfolio_link` bằng SQL).
- Danh sách không truy vấn database lặp lại theo từng dòng.

## 6. Khung mobile
```
mobile/app/            chỉ khai báo route, mỗi file trỏ tới một screen
mobile/src/
├── shared/            api/client, components, lib, types (AuthContext nằm ở features/auth/)
└── features/
    └── auth/ jobs/ applications/ cvs/ profile/ company/ postings/ applicants/ admin/
        └── api.ts, types.ts, hooks, components, screens
```
Quy tắc:
- Screen lo giao diện; tải dữ liệu và xử lý hành động nằm trong hook.
- File trên khoảng 200 dòng thì xem lại có nên tách.
- Giữ tên và chữ ký các hàm `api` và `lib` mà test đang dùng; đổi thì sửa test trong cùng commit và báo nhóm.

## 7. Thứ tự chuyển
Đổi ngày 2026-12-17: **dời hết mọi tính năng sang bố cục mới trước** (kế hoạch `docs/archive/superpowers/plans/2026-12-17-rewrite-structure.md`, đã xong). Các bước 2–5 dưới đây giờ là sửa lỗi và hoàn thiện từng phần ngay tại chỗ mới.

| Bước | Nội dung |
|---|---|
| 0 | Chạy test hiện tại, ghi lại số test đạt; thêm `npm test` vào CI |
| 1 | Phần dùng chung và đăng nhập; bỏ cấu hình Render/Neon |
| 2 | Công ty và tin tuyển dụng |
| 3 | Hồ sơ và CV |
| 4 | Ứng tuyển và duyệt đơn |
| 5 | Admin |
| 6 | Viết lại tài liệu |

**Một bước xong khi:** test backend và mobile đạt, số test không giảm, đã thử tính năng trên điện thoại hoặc emulator, và có đoạn tiếng Việt giải thích phần đó hoạt động thế nào.

Lỗi phát hiện dọc đường được ghi thành danh sách. Sửa bằng commit riêng, có test, không trộn với commit di chuyển file.

## 8. Bỏ Render/Neon
Các mục sau có đổi hành vi hoặc cấu hình:
- Xóa profile `render-preview`; workflow build APK chuyển sang `vps-preview`.
- Timeout của app giảm từ 90 giây xuống 30 giây; bỏ thông báo "Server is waking up".
- Bỏ cấu hình pool database dành riêng cho Neon trong `application-prod.yml`.
- Tài liệu chỉ còn nhắc Render/Neon ở lịch sử quyết định trong `docs/decisions.md`.

## 9. Do mình tự quyết, bạn có thể đổi
- Giữ chế độ dữ liệu giả (`EXPO_PUBLIC_USE_MOCKS`) vì test và việc dựng màn hình đang dùng.
- Xóa `backend/Dockerfile` vì VPS không dùng Docker (test vẫn cần Docker).
- Sơ đồ lớp trong `docs/images/` sẽ lỗi thời; ghi chú điều đó thay vì vẽ lại, trừ khi môn học yêu cầu.
- Không đụng `tracking/`.

## 10. Để người làm quyết định
Tên lớp, tên hook, và cách chia component bên trong mỗi tính năng.

# Công ty và tin tuyển dụng hoạt động thế nào

## Luồng chính
1. Nhà tuyển dụng lưu **hồ sơ công ty** (`company/CompanyService`). Lần đầu là tạo, các lần sau là sửa. Bấm lưu hai lần cùng lúc vẫn chỉ có một công ty.
2. Tạo tin: tin mới ở trạng thái **Draft** (nháp). Chưa có hồ sơ công ty thì không tạo được.
3. **Publish** kiểm tra đủ các ô bắt buộc và hạn nộp phải ở tương lai. App kiểm trước, server kiểm lại.
4. Tin đã đăng có thể **Close**; tin đã đóng có thể **Reopen** với hạn mới. Chỉ tin nháp mới xóa được.

Quy tắc nằm trong chính lớp `job/domain/JobPosting` (`publish`, `close`, `reopen`), nên muốn biết "được làm gì ở trạng thái nào" thì đọc một file đó.

## Ai gọi ai ở server
- Sinh viên: `JobController` → `StudentJobService`.
- Nhà tuyển dụng: `RecruiterJobController` → `RecruiterJobService`.
- Hai bên cùng hỏi `JobAccess`: tin này có tồn tại, còn nhận đơn không, có phải của bạn không.

## Phần tin cần biết về đơn ứng tuyển
Tin cần hai thông tin: "tôi đã nộp tin này chưa" và "tin này có bao nhiêu đơn". Trước đây phần tin tự viết SQL đọc bảng đơn. Giờ phần tin chỉ khai báo câu hỏi (`job/domain/JobApplications`), còn phần đơn trả lời (`application/domain/ApplicationsOfJobs`).

Kỹ thuật này gọi là **đảo chiều phụ thuộc**: bên cần thông tin đặt ra giao diện, bên giữ dữ liệu cài đặt nó. Lợi: đổi bảng đơn thì chỉ sửa phần đơn. `ArchitectureTest` sẽ rớt nếu ai viết lại SQL đó trong `job/`.

## Ở app
- `features/company`: một màn hình, một hook.
- `features/postings`: danh sách tin, và màn soạn tin gồm ô nhập (`JobForm`), nút (`JobActions`), xử lý (`useJobEditor`).

# Quản trị tài khoản hoạt động thế nào

- Quản trị viên xem danh sách tài khoản, tìm theo email hoặc tên, lọc theo vai trò và trạng thái.
- **Suspend** (khóa) và **Reactivate** (mở lại). Mỗi lần đổi ghi thêm một dòng lịch sử: ai, lúc nào, lý do. Không nhập lý do thì server ghi lý do mặc định.
- Khóa có hiệu lực ngay: request kế tiếp của người đó nhận 401, không đăng nhập lại được, và tin của họ không còn nhận đơn.
- Không tự khóa được tài khoản của mình.
- Tài khoản quản trị chỉ có trong dữ liệu mẫu, app không đăng ký được.

Code: `backend/.../admin/AdminUserService` và `mobile/src/features/admin`.

## Một ngoại lệ có chủ ý
Quy tắc chung là tính năng này không đọc thẳng bảng của tính năng khác. Danh sách quản trị là ngoại lệ: nó nối bảng tài khoản với hồ sơ sinh viên và công ty để **tìm theo tên** trong một câu truy vấn. Tách ra sẽ phải lọc trong bộ nhớ, chậm và rối hơn. Vì chỉ đọc, không sửa, nên giữ nguyên.

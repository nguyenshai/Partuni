# Ứng tuyển và duyệt đơn hoạt động thế nào

## Sinh viên nộp đơn
Server kiểm tra theo đúng thứ tự này, gặp lỗi đầu tiên thì dừng (`application/student/ApplicationService.apply`):
1. Đã đăng nhập bằng tài khoản sinh viên.
2. Tin tồn tại (tin nháp coi như không có).
3. Đã nộp rồi thì trả lại đơn cũ, kể cả khi tin đã đóng.
4. Tin còn nhận đơn.
5. CV là của bạn và chưa bị xóa; thư xin việc không quá 1000 ký tự.
6. Hồ sơ có tên và email liên hệ hợp lệ.

Mỗi sinh viên chỉ nộp **một đơn cho một tin**, database chặn việc đó. Bấm nộp hai lần thì lần hai nhận lại đơn của lần một.

## Nhà tuyển dụng duyệt
- Chỉ xem được đơn của tin mình đăng. Mở một đơn thuộc tin của người khác thì nhận "không tìm thấy" (404), để không lộ là đơn đó tồn tại. Xem danh sách ứng viên của tin người khác thì nhận "không có quyền" (403).
- Chỉ quyết định được đơn đang **Pending**, một lần. Hai người bấm cùng lúc thì người sau nhận lỗi 409 và app tải lại trạng thái thật.
- Trạng thái và dòng lịch sử được lưu cùng một transaction (hoặc cả hai, hoặc không gì cả).

## Vì sao danh sách không chậm dần
Trước đây mỗi dòng trong danh sách lại hỏi database thêm vài lần (gọi là lỗi **N+1**): 4 đơn tốn 14 câu truy vấn. Giờ server gom mã số lại rồi hỏi một lần cho cả danh sách, nên 1 dòng hay 100 dòng tốn gần như nhau. `ListQueryCountIT` canh việc này.

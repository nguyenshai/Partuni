# Hồ sơ và CV hoạt động thế nào

## Hồ sơ sinh viên
- Mỗi sinh viên có một hồ sơ, tạo sẵn lúc đăng ký.
- **Lưu là thay toàn bộ**, kể cả danh sách link. Một ô sai thì không ô nào được lưu (`profile/ProfileService.replace`).
- App hỏi "Discard changes?" nếu rời màn hình khi còn sửa dở (`features/profile/hooks/useProfile.ts`).

## CV
- Chỉ nhận PDF, tối đa 10 MB. Server tự kiểm tra lại nội dung file (`cv/PdfValidator`).
- File PDF nằm trong database, sau giao diện `CVStorage`.
- **Xóa CV** chỉ ẩn khỏi thư viện. Đơn đã nộp vẫn mở được file đó.

## Ảnh chụp lúc nộp đơn
Khi nộp đơn, server chép hồ sơ và link tại thời điểm đó vào đơn (gọi là **snapshot**). Sửa hồ sơ sau đó không đổi đơn cũ. Phần đơn lấy link qua `ProfileService.portfolioLinks`, không tự đọc bảng.

## Tải file lên khi mạng chậm
App hủy upload sau 90 giây **không gửi thêm được gì**, không phải 90 giây tổng. Mạng chậm mà vẫn đang gửi thì không bị ngắt. Request thường vẫn là 30 giây.

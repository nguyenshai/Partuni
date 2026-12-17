# Bản đồ thư mục: tìm một thứ thì mở ở đâu

Tài liệu này mô tả bố cục sau đợt dời file (nhánh `rewrite`). Đợt này chỉ dời và tách file, không đổi cách app chạy.

## App điện thoại (`mobile/`): mỗi tính năng một thư mục
| Thư mục trong `src/features/` | Màn hình | Ai dùng |
|---|---|---|
| `auth` | đăng nhập, đăng ký, đăng xuất | tất cả |
| `jobs` | danh sách việc, chi tiết việc | sinh viên |
| `applications` | nộp đơn, đơn đã nộp | sinh viên |
| `cvs` | kho CV | sinh viên |
| `profile` | hồ sơ cá nhân | sinh viên |
| `company` | hồ sơ công ty | nhà tuyển dụng |
| `postings` | tin của tôi, soạn tin | nhà tuyển dụng |
| `applicants` | người ứng tuyển, duyệt đơn | nhà tuyển dụng |
| `admin` | danh sách và chi tiết tài khoản | quản trị |

Trong mỗi thư mục:
- `screens/`: phần **vẽ giao diện**.
- `hooks/`: phần **xử lý** (tải dữ liệu, bấm nút thì làm gì). "Hook" là một hàm React giữ trạng thái của màn hình.
- `components/`: mảnh giao diện tách riêng khi màn hình quá dài.
- `api.ts`: các lời gọi lên server.
- `types.ts`: hình dạng dữ liệu chỉ tính năng này dùng.

Hai thư mục còn lại:
- `app/`: chỉ quyết định **đường dẫn**. Mỗi file chỉ trỏ sang một màn hình trong `features/`.
- `src/shared/`: đồ dùng chung (nút, ô nhập, gọi server, định dạng ngày giờ).

**Ví dụ:** muốn sửa nút "Publish" khi soạn tin thì mở `features/postings/components/JobActions.tsx` (nút) và `features/postings/hooks/useJobEditor.ts` (việc nút làm).

## Server (`backend/src/main/java/com/partuni/`): tách theo người dùng ở hai phần lớn
`job` và `application` có cả sinh viên lẫn nhà tuyển dụng, nên chia ba:
- `domain/`: thứ cả hai bên cùng dùng (bảng dữ liệu, quy tắc như "tin còn nhận đơn không").
- `student/`: API của sinh viên.
- `recruiter/`: API của nhà tuyển dụng.

`student` và `recruiter` chỉ được dùng `domain`, không gọi lẫn nhau. Nhờ vậy sửa phần nhà tuyển dụng không làm hỏng phần sinh viên.

Các package nhỏ (`auth`, `cv`, `company`, `profile`, `admin`, `health`, `common`) giữ nguyên.

## Hai test canh bố cục (`mobile/src/__tests__/structure.test.ts`)
- File trong `app/` phải đúng một dòng trỏ sang màn hình.
- Danh sách `testID` (tên để test tự động tìm nút trên màn hình) không được đổi. Nếu bạn cố ý thêm hoặc bớt, cập nhật `testids.txt`.

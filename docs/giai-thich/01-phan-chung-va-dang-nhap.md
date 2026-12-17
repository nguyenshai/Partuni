# Phần dùng chung và đăng nhập

## Bấm "Log in" thì chuyện gì xảy ra

| Bước | Ở đâu | Làm gì |
|---|---|---|
| 1 | `mobile/app/(auth)/sign-in.tsx` | Khai báo đường dẫn, trỏ tới màn hình |
| 2 | `features/auth/screens/SignInScreen.tsx` | Vẽ ô nhập và nút |
| 3 | `features/auth/hooks/useSignInForm.ts` | Nhận cú bấm; `validation.ts` kiểm tra ô trống và email sai |
| 4 | `features/auth/context/AuthContext.tsx` | `signIn`: gọi server rồi giữ phiên đăng nhập |
| 5 | `features/auth/api.ts` → `shared/api/client.ts` | Gửi `POST /auth/login` |
| 6 | Server: `auth/AuthController.java` | Nhận yêu cầu, chuyển cho service |
| 7 | Server: `auth/AuthService.java` | So mật khẩu với bản băm BCrypt, kiểm tra tài khoản có bị khóa, tạo token |
| 8 | App: `features/auth/session.ts` | Lưu token, vai trò, mã người dùng vào kho an toàn của máy |
| 9 | `app/(auth)/_layout.tsx` | Thấy đã đăng nhập thì chuyển tới trang của vai trò đó |

Sai email hoặc mật khẩu: server trả 401. Tài khoản bị khóa: 403. Mật khẩu được kiểm tra trước, nên người gõ sai mật khẩu không biết tài khoản có bị khóa hay không.

## Token là gì và được kiểm tra ra sao

- **Token (JWT):** một chuỗi server ký bằng khóa bí mật `JWT_SECRET`, ghi mã tài khoản và vai trò, hết hạn sau 24 giờ.
- App gửi kèm token trong mọi yêu cầu cần đăng nhập.
- `common/security/JwtAuthFilter.java` kiểm tra chữ ký và hạn, rồi **đọc lại tài khoản từ database**. Nhờ vậy khóa tài khoản có hiệu lực ngay.
- `common/security/SecurityConfig.java` quy định vai trò nào được vào đường dẫn nào.
- App nhận 401 thì xóa phiên và quay về màn hình đăng nhập.

## `shared/` chứa gì

- `shared/api/client.ts`: mọi yêu cầu tới server đi qua đây. Chờ tối đa 30 giây; riêng tải CV lên chỉ hủy khi 90 giây liền không gửi thêm được gì.
- `shared/api/mocks/`: dữ liệu giả để dựng màn hình khi không có server (`EXPO_PUBLIC_USE_MOCKS=true`).
- `shared/components/`: nút, ô nhập, băng báo lỗi, khung màn hình.
- `shared/lib/`: định dạng ngày và tiền, kiểm tra dữ liệu nhập, tải dữ liệu, mở PDF.

Quy tắc: `shared/` không dùng code giao diện hay xử lý của một tính năng. Ngoại lệ duy nhất là dữ liệu giả mượn kiểu dữ liệu của `auth`.

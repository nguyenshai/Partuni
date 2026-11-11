# PartUni – ứng dụng Android (mobile)

PartUni kết nối sinh viên với việc làm thêm và thực tập. Đây là phần **mobile** của dự án (Group 01, lớp 24C01, Introduction to Software Engineering).

- Công nghệ: Expo (React Native), Expo Router, TypeScript, NativeWind v4 (Tailwind CSS 3).
- Mục tiêu: Android 10 trở lên. Không làm iOS.
- Backend: Java Spring Boot (REST), PostgreSQL. Xem thư mục hoặc repo backend của nhóm.

## 1. Cần cài trước

| Công cụ | Ghi chú |
|---|---|
| Node.js bản LTS | Kiểm tra: `node -v` |
| Git | Kiểm tra: `git --version` |
| Visual Studio Code | Nên cài thêm tiện ích **Tailwind CSS IntelliSense** và **ESLint** |
| Điện thoại Android cài **Expo Go** (Google Play) | Điện thoại và máy tính phải **cùng Wi-Fi** |

Không có điện thoại Android thì cài Android Studio và tạo máy ảo (Virtual Device Manager). Cách này nặng máy hơn.

## 2. Chạy dự án lần đầu

Mở Terminal **trong thư mục có file `package.json`** của dự án này.

1. Cài thư viện (các thư viện NativeWind, Reanimated, SecureStore… đã nằm sẵn trong `package.json`, **không cần chạy lại `npx expo install`**):
   ```
   npm install
   ```
2. Tạo file môi trường. File `.env` không có trên GitHub nên ai cũng phải tự tạo:
   - Sao chép `.env.example` thành `.env` (Windows: `copy .env.example .env`).
   - Nếu không có `.env.example`, tạo file `.env` với nội dung:
     ```
     EXPO_PUBLIC_USE_MOCK=true
     EXPO_PUBLIC_API_URL=http://10.0.2.2:8080
     ```
3. Chạy:
   ```
   npx expo start --clear
   ```
4. Mở app:
   - **Điện thoại:** mở Expo Go, chọn *Scan QR code* và quét mã QR trong Terminal.
   - **Máy ảo Android:** bật máy ảo rồi nhấn phím `a` trong Terminal.

**Thành công khi** thấy màn **Welcome back** (đăng nhập).

## 3. Tài khoản thử (chế độ mock)

Khi `EXPO_PUBLIC_USE_MOCK=true`, app không gọi backend mà dùng dữ liệu giả.

| Email | Mật khẩu | Kết quả |
|---|---|---|
| student@test.com | Password1 | Vào các tab của Student: Explore, Applications, Profile |
| recruiter@test.com | Password1 | Vào các tab của Recruiter: Jobs, Applicants |
| suspended@test.com | Password1 | Báo tài khoản bị khóa (403) |
| email mới | từ 8 ký tự | Đăng ký, rồi quay về màn đăng nhập |

Tài khoản đăng ký mới trong chế độ mock chỉ tồn tại trong bộ nhớ, tắt app là mất.

## 4. Nối với backend thật

Sửa file `.env`:

```
EXPO_PUBLIC_USE_MOCK=false
EXPO_PUBLIC_API_URL=<địa chỉ backend>
```

- Backend chạy trên máy tính, dùng máy ảo Android: `http://10.0.2.2:8080`.
- Backend đã deploy (Render): dùng địa chỉ `https://...onrender.com`. APK nộp cho thầy phải dùng địa chỉ `https://`.
- Sau khi sửa `.env`, tắt Terminal (Ctrl+C) và chạy lại `npx expo start --clear`.
- Backend trên Render gói free **ngủ sau 15 phút không có request**, lần gọi đầu có thể mất khoảng 1 phút. Mở trước địa chỉ `/health` để đánh thức.

Hợp đồng API đăng nhập đã thống nhất:

| Endpoint | Gửi | Trả về |
|---|---|---|
| `POST /auth/register` | `fullName, email, password, role` (STUDENT hoặc RECRUITER) | 201 |
| `POST /auth/login` | `email, password` | 200 `{ token, role, userId }` |

Mã lỗi: 400 dữ liệu sai, 401 sai thông tin, 403 tài khoản bị khóa, 409 email đã tồn tại. Các request khác gửi `Authorization: Bearer <token>`.

## 5. Cấu trúc thư mục

| Đường dẫn | Việc |
|---|---|
| `src/app/index.tsx` | Đường dẫn gốc `/`: chuyển tới Sign In, Explore hoặc Jobs tùy vai trò |
| `src/app/_layout.tsx` | Chọn nhóm màn hình theo vai trò, chặn người chưa đăng nhập |
| `src/app/(auth)/` | Sign In, Register |
| `src/app/(student)/` | Các tab của Student |
| `src/app/(recruiter)/` | Các tab của Recruiter |
| `src/api/ApiClient.ts` | Mọi lệnh gọi API: gắn token, đổi lỗi thành thông báo, tự thử lại GET khi mất mạng |
| `src/api/AuthService.ts`, `mockAuth.ts` | Gọi `/auth/*` hoặc dữ liệu giả |
| `src/auth/` | Lưu phiên đăng nhập (SessionStore), trạng thái đăng nhập (AuthContext) |
| `src/components/` | Button, TextField, PlaceholderScreen |
| `src/lib/validation.ts` | Kiểm tra email, họ tên, mật khẩu |

Thêm màn hình mới: tạo file trong thư mục nhóm tương ứng, ví dụ `src/app/(student)/explore.tsx`. Thêm API mới: tạo `XxxService.ts` trong `src/api` và dùng chung `api` từ `client.ts`. Màu dùng các tên đã khai báo trong `tailwind.config.js` (`primary`, `surface`, `ink`, `muted`, `danger`).

## 6. Tiến độ tính năng

| Use case | Trạng thái |
|---|---|
| UC01 Register, UC02 Log in | Xong (mock), chờ nối backend |
| UC06–UC08 Explore, Filter, Job details | Chưa làm |
| UC09 Apply for job | Chưa làm |
| UC10 My applications | Chưa làm |
| UC03, UC04 Profile, CV & Portfolio | Chưa làm |
| UC11–UC15 Recruiter | Chưa làm |
| UC05, UC16–UC19 (P2) | Chưa làm |

Cập nhật bảng này khi hoàn thành.

## 7. Quy ước làm việc

- Luôn `git pull` trước khi bắt đầu làm.
- Mỗi người làm trên nhánh riêng, ví dụ `feature/explore-jobs`, xong thì tạo Pull Request vào `main` để người khác xem.
- Commit nhỏ, mô tả rõ, ví dụ `feat: add job details screen (UC08)`.
- **Không commit** `.env`, `node_modules`, mật khẩu hoặc khóa API.
- Gắn mã task Jira (SCRUM-xx) vào commit hoặc Pull Request nếu có.

## 8. Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `Project root directory not found` | Terminal đang đứng sai thư mục. Dùng `cd` vào thư mục có `package.json`. |
| Màn **Unmatched Route** hoặc **Page could not be found** | Thiếu file `src/app/index.tsx`. Cập nhật code mới nhất (`git pull`). |
| `className` không có tác dụng, giao diện không có màu | Tắt Terminal, chạy lại `npx expo start --clear`. Kiểm tra `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `global.css` có đủ. |
| Điện thoại không kết nối được | Kiểm tra cùng Wi-Fi, hoặc chạy `npx expo start --clear --tunnel`. |
| Lỗi sau khi đổi thư viện | Xóa thư mục `node_modules`, chạy lại `npm install`. |
| Lỗi liên quan phiên bản Reanimated | Gửi log cho Hải. |

Gặp lỗi khác: copy **nguyên đoạn lỗi đầu tiên** gửi vào nhóm.

## 9. Tài liệu liên quan

- Software Architecture Document (SAD) v0.1 – mục 4.1 mô tả cấu trúc app.
- Vision Document v0.2, Use Case Specification, UI/UX Design.
- Tài liệu Expo: https://docs.expo.dev
- NativeWind v4: https://nativewind.dev
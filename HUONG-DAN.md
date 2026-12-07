# Website Tiếng Anh Thầy Cường – Giai đoạn 1

## Có gì trong bản này
- Trang chủ, Tin tức, Học liệu, Luyện đề, Ôn thi, IELTS, Flashcards, Góc giáo viên (cùng các trang công cụ), Trang cá nhân, Quản trị, Làm bài (đề mẫu).
- Đăng nhập bằng Google (Firebase), bước điền thông tin lần đầu, yêu cầu tài khoản giáo viên.
- Quản trị (chỉ tài khoản phamvietcuongpvc070699@gmail.com): duyệt / từ chối giáo viên, xem danh sách người dùng.
- Giao diện điện thoại có menu ☰.
- Tin, học liệu, đề, flashcards đang là **dữ liệu mẫu** (file `assets/data.js`). Giai đoạn 2 sẽ chuyển sang nhập trong trang Quản trị.

## Các file
| File | Vai trò |
|---|---|
| `*.html` | Các trang |
| `assets/style.css` | Màu, font, bố cục chung |
| `assets/app.js` | Đầu trang, menu, chân trang, đăng nhập |
| `assets/data.js` | Dữ liệu mẫu |
| `firebase-config.js` | Kết nối dự án Firebase `tieng-anh-thay-cuong` |
| `firestore.rules` | Quy tắc bảo mật, dán vào Firebase |

## Đưa lên mạng (làm một lần)
1. **Dán quy tắc bảo mật:** Firebase → Firestore Database → tab **Rules** → xóa hết, dán nội dung file `firestore.rules` → **Publish**.
2. **GitHub:** tạo kho mới tên `tienganhthaycuong` (Public) → **Add file → Upload files** → kéo thả **toàn bộ file trong thư mục này** (giữ nguyên thư mục `assets`) → **Commit changes**.
3. **Cloudflare Pages:** Cloudflare → **Compute (Workers & Pages)** → **Create** → tab **Pages** → **Connect to Git** → chọn kho `tienganhthaycuong` → Framework preset: **None**, Build command: để trống, Build output directory: `/` → **Save and Deploy**. Website có địa chỉ dạng `tienganhthaycuong.pages.dev`.
4. **Cho phép đăng nhập Google trên địa chỉ mới:** Firebase → Authentication → **Settings** → **Authorized domains** → **Add domain** → thêm `tienganhthaycuong.pages.dev` (sau này thêm cả `tienganhthaycuong.vn`).

## Cập nhật về sau
Sửa file trên GitHub (hoặc tải file mới lên đè) → Cloudflare tự cập nhật website sau 1–2 phút.

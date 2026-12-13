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
4. **Cho phép đăng nhập Google trên địa chỉ mới:** Firebase → Authentication → **Settings** → **Authorized domains** → **Add domain** → thêm `tienganhthaycuong.pages.dev` và cả `tienganhthaycuong.vn`, `www.tienganhthaycuong.vn`. Từ 13/12/2026 web dùng tên miền chính **tienganhthaycuong.vn** (mua ở iNET, DNS ở Cloudflare); địa chỉ `.pages.dev` và `www` tự chuyển về tên miền chính (xem `functions/_middleware.js`).

## Cập nhật về sau
Sửa file trên GitHub (hoặc tải file mới lên đè) → Cloudflare tự cập nhật website sau 1–2 phút.

## Giai đoạn 2 – Thầy tự nhập nội dung (trang Quản trị)
Đăng nhập bằng email quản trị → bấm **Quản trị** trên đầu trang. Có 5 mục:
- **Tin tức:** tiêu đề, mục, tóm tắt, nội dung (mỗi đoạn một dòng, `**chữ**` để in đậm).
- **Học liệu:** tải file lên Google Drive → Chia sẻ "Bất kỳ ai có đường liên kết" → dán link. Ghi đúng tên **Chuyên đề** giống bên Đề luyện thì bài lý thuyết tự hiện trong trang Luyện đề.
- **Đề luyện:** dán đề từ Word, khung bên phải kiểm tra lỗi và xem trước. Đánh dấu đáp án bằng `*B.`, dòng `Đáp án: B` hoặc bảng `ĐÁP ÁN: 1B 2C…` ở cuối đề.
- **Flashcards:** mỗi dòng một thẻ `từ | phiên âm | từ loại | nghĩa | ví dụ` (hoặc dán từ Excel).
- **Giáo viên & người dùng:** duyệt / bỏ quyền giáo viên.

Học sinh đăng nhập rồi làm bài thì điểm tự lưu, xem ở **Trang cá nhân**.
Lưu ý: đáp án nằm trong dữ liệu đề gửi về máy học sinh (cần để chấm ngay), nên không dùng trang này cho bài kiểm tra lấy điểm chính thức.

## Tạo đề (chuẩn hóa)
Góc giáo viên → **Tạo đề** (quản trị: Quản trị → Đề luyện → Thêm/Sửa cũng mở trang này):
- **Soạn trên web**: chọn 16 dạng bài. Dạng có đoạn văn (📄) chia đôi màn hình: trái đoạn văn (nút "Chèn chỗ trống" tự đánh số và tự thêm câu), phải câu hỏi. Bấm nút tròn để chọn đáp án.
- **Tải file lên**: Word (tốt nhất, nhận đáp án bôi vàng), PDF, ảnh chụp (nhận dạng chữ ngay trên máy). Web tự chia phần, đoán dạng bài; giáo viên kiểm tra rồi mới xuất bản.
- **Soạn bằng văn bản**: cho người quen gõ nhanh.
- **Lưu nháp / Xuất bản**: đề nháp của quản trị không hiện cho học sinh. Nút **Xem trước** mở đề như học sinh làm.

## Cơ sở dữ liệu Cloudflare D1 (từ 12/2026)

Dữ liệu (tin tức, học liệu, đề, flashcards, người dùng, kết quả, bài giao) lưu ở Cloudflare D1 `tatc-db`, gắn vào Pages với tên **DB** (Settings → Bindings). Firebase chỉ còn dùng để đăng nhập Google.

- Máy chủ: `functions/api/[[path]].js` (mọi đường dẫn `/api/...`), thư viện chung `server/lib.js`. Bảng được tạo tự động lần đầu chạy.
- Chuyển dữ liệu cũ: Quản trị → **Hệ thống** → **Bắt đầu chuyển dữ liệu** (chạy lại nhiều lần không bị trùng).
- Giao bài: Đề của tôi → **Giao bài** → gửi link/QR. Kết quả: thẻ **Bài đã giao** → **Kết quả** (`ket-qua.html?giao=MÃ`).
- Thi thật và bài giao được chấm trên máy chủ, học sinh không tải được đáp án khi đang làm.

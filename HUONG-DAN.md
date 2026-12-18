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

## Bảo mật (12/2026)
- **Chống XSS, 3 lớp**: (1) mọi ô nhập bình thường (tên, ghi chú, bài viết, tên lớp…) được thoát ký tự (`esc`) trước khi hiện; (2) nội dung HTML của đề thi, bài viết, bộ thẻ đi qua bộ lọc danh sách cho phép, chỉ giữ thẻ định dạng cơ bản, ở máy chủ khi lưu (`server/sanitize.js`) và ở trình duyệt khi đọc (`assets/sanitize.js`); (3) Content-Security-Policy riêng cho từng trang chỉ cho chạy script có chữ ký SHA-256, nên script lạ chèn vào trang không chạy được.
- **Chống clickjacking**: mọi trang gửi `X-Frame-Options: DENY` và `frame-ancestors 'none'`. Ngoại lệ duy nhất là `lam-bai.html`, chỉ cho chính web này nhúng (khung xem trước đề trong trang Soạn đề). Web khác vẫn không nhúng được.
- **File `_headers` do máy sinh ra**, đừng sửa tay. Sau khi đổi bất kỳ trang nào có `<script>` trực tiếp, chạy lại `python3 tools/csp.py` (thư mục dự án). Nếu quên, trang đó sẽ mất chữ ký script và không chạy.
- Nếu thêm dịch vụ bên ngoài mới (CDN, nhúng video…), thêm địa chỉ vào danh sách trong `csp.py` rồi chạy lại.
- Chế độ đăng nhập thử (`AUTH_MODE=test`) chỉ hoạt động khi địa chỉ là localhost, không bao giờ trên tên miền thật.

## Tải đề về Word (12/2026)
- Trang vào đề (lam-bai.html) có thẻ "Tải đề về (Word)" dành cho tài khoản giáo viên đã được duyệt và quản trị.
- Hai lựa chọn: "Chỉ đề thi" (đề + chỗ ghi họ tên) và "Đề + đáp án + lời giải chi tiết" (thêm trang đáp án và phần lời giải, giữ chữ đậm).
- File tạo ngay trong trình duyệt bằng assets/exam-docx.js (docxExam, tham số key:false = chỉ đề). Không hiện ở bài được giao hay bản xem trước.

## Flashcard cá nhân khi luyện đề (12/2026)
- Luyện tập: bôi đen từ, khung dịch nghĩa có nút "＋ Thêm vào Flashcard" (cần đăng nhập). Từ được lưu vào bảng words của tài khoản, không trùng.
- flashcards.html?bo=mine = bộ "Từ vựng của tôi": lật thẻ, Đã thuộc / Chưa thuộc, Ôn theo lịch (SRS). Thi thật vẫn chặn bôi đen và tra từ.

## Bộ thẻ của tôi (12/2026)
- flashcards.html?bo=mine: mỗi học sinh tạo tối đa 30 bộ thẻ riêng, mỗi bộ tối đa 500 thẻ, cùng định dạng với bộ thẻ của quản trị ("từ | phiên âm | từ loại | nghĩa | ví dụ", dán được từ Excel).
- Có sẵn bộ "Từ đã lưu khi luyện đề" (từ bôi đen khi Luyện tập). Nút "＋ Lấy từ đã lưu khi luyện đề" chép các từ đó vào bộ đang soạn.
- Học: lật thẻ, Đã thuộc / Chưa thuộc, Ôn theo lịch. Dữ liệu ở bảng my_decks (D1), chỉ chủ tài khoản xem được; có trong sao lưu quản trị và bị xóa khi xóa tài khoản.


## Flashcard theo từng đề trong Lịch sử làm bài (12/2026)
- Trang cá nhân → Lịch sử làm bài có liên kết **Flashcard (n)** cạnh mỗi đề; bấm vào để học các từ đã lưu khi làm đề đó.
- Từ mới lưu kèm mã đề (cột `words.ref`); từ cũ chưa có mã được ghép theo tên đề.


## Trang chủ thiết kế lại (12/2026)
- Nội dung nằm trong `tools/gen_pages.py` (biến `index`, phần hero và hai khối `#hoc-sinh`, `#giao-vien`); kiểu dáng ở cuối `assets/style.css` (các lớp `.hm-*`). Sửa xong chạy lại bộ tạo trang rồi `tools/csp.py`.

- Khung minh họa trang chủ dùng ảnh chụp thật của web (`assets/img/home-*.webp`, chụp từ một đề mẫu 40 câu). Khi giao diện đổi nhiều, chụp lại và thay ảnh, tăng số `?v=` trong `tools/gen_pages.py`. Bấm vào ảnh để xem phóng to.

## Thống kê truy cập (Hệ thống)
- Mỗi lần mở trang, `assets/app.js` gửi `POST /api/hit` (mã ngẫu nhiên của trình duyệt + nơi giới thiệu). Bảng D1 `visits(day,vid,pv,src)`: mỗi người một dòng mỗi ngày (giờ VN). Không lưu IP; bỏ qua bot; máy đã mở quan-tri.html không bị tính.
- `GET /api/admin/traffic` trả 30 ngày; hiển thị ở quan-tri.html → Hệ thống → "Lượt truy cập website". Dữ liệu tự xóa sau 120 ngày.
- Lượt hiển thị Google / từ khóa: chỉ có ở Google Search Console (chưa nối).

## Cho phép giáo viên tải đề / bộ thẻ
- Mỗi đề (tao-de.html?pub=…) và bộ thẻ (quan-tri.html → Flashcards) có ô "Cho phép giáo viên tải về", lưu ở trường `dl`. Mặc định tắt.
- Chỉ giáo viên được cấp quyền và quản trị mới thấy nút tải; quản trị luôn tải được. Đề giáo viên tự soạn (đề của tôi) luôn tải được. Học sinh không thấy.
- Đề: Word (chỉ đề / kèm đáp án) và Excel (assets/exam-xlsx.js). Bộ thẻ: Excel. Trước khi tải hiện hộp cam kết bản quyền (`askCopyright` trong assets/dialog.js).

## Làm bài: tạm dừng, lưu bài luyện, thanh chia, cỡ chữ
- Thi thật: nút "Tạm dừng" ở thanh trên, tối đa 3 lần. Tạm dừng thì đồng hồ dừng, đáp án và thời gian đã dùng được lưu theo tài khoản trên máy chủ (bảng exam_pauses). Vào lại đề sẽ hỏi "Làm tiếp bài thi" hoặc "Thi lại từ đầu". Nộp bài thì bản lưu bị xóa.
- Luyện đề: chọn đáp án không hiện đúng sai ngay. Mỗi câu có nút "Xem lời giải". Nộp bài mới hiện kết quả và lời giải cả đề. Thoát giữa chừng sẽ hỏi có lưu để làm tiếp không (lưu trên trình duyệt của máy đó).
- Thanh giữa ngữ liệu và câu hỏi kéo được (chuột, cảm ứng, phím mũi tên trái/phải, nhấp đúp để về mặc định). Nút A−/A+ ở thanh trên đổi cỡ chữ cả hai bên.
- Các trang danh sách hiện số lượng (đề, tài liệu, tin, bộ thẻ, lớp) cạnh tiêu đề.

## AI báo "User location is not supported"
Google chặn Gemini từ một số vùng máy chủ (hay gặp Hồng Kông). Cách xử lý: (1) Cloudflare Pages → dự án → Settings → Functions → Placement → chọn Smart rồi triển khai lại; hoặc (2) tạo AI Gateway và đặt biến GEMINI_BASE = https://gateway.ai.cloudflare.com/v1/<account_id>/<gateway>/google-ai-studio. Kiểm tra bằng /api/dict?test=1.

## Bộ từ vựng gắn với đề thi (tra nghĩa)
- Quản trị > Flashcards > sửa bộ thẻ > ô "Gắn với đề thi": chọn đề. Có thể gắn nhiều bộ thẻ cho một đề.
- Khi học sinh bôi đen hoặc nhấp đúp một từ trong đề đó, web tra bộ từ vựng này trước (nghĩa, phiên âm, từ loại, ví dụ do thầy cô nhập, cả dạng -s/-ed/-ing). Không có thì dùng Google Dịch.
- Khung tra ghi rõ nguồn: "Từ vựng của đề" hoặc "Nghĩa theo Google Dịch".

## Flashcard theo chuyên đề và nút Flashcard ở đề
- Trang Flashcards hiện danh sách bộ thẻ nhóm theo "Chuyên đề" (nhập ở ô Chuyên đề khi tạo/sửa bộ thẻ). Bấm "Học" ở một bộ mới vào giao diện luyện, không hiện các bộ khác.
- Tạo đề (đăng lên Luyện đề): nút "Flashcard" lưu đề rồi mở form tạo bộ thẻ đã gắn sẵn với đề đó.
- Ở danh sách Luyện đề, đề nào có bộ thẻ gắn kèm sẽ có nút "Flashcard" cạnh nút "Làm bài".

## Thanh tìm kiếm
Các trang có danh sách (Luyện đề, Ôn thi, IELTS, Học liệu, Tin tức, Flashcards, Quản trị, Đề của tôi, Lớp học, Trang cá nhân, Kết quả…) tự có ô tìm kiếm phía trên danh sách. Gõ không dấu cũng tìm được, nhiều từ thì phải khớp đủ các từ. Code ở assets/search.js; muốn loại một vùng khỏi tìm kiếm thì thêm thuộc tính data-nosearch.

## Tải đề IELTS (PDF)
- PDF sách Cambridge (có lớp chữ nhận dạng sẵn, trang bị xoay) giờ đọc đúng thứ tự dòng: đã sửa việc tách dòng theo toạ độ trang đang hiển thị.
- Tự bỏ đầu trang/chân trang lặp lại ("Test 1", "Reading", số trang, "➔ p. 127"), tách câu hỏi dính dòng, nhận bảng đáp án kiểu Cambridge ("Listening and Reading answer keys").
- Nên tải từng Test (Listening, Reading, Writing + trang đáp án tương ứng) thay vì cả cuốn sách.

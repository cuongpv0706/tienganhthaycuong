// DỮ LIỆU MẪU – giai đoạn 1.
// Giai đoạn 2: nội dung này sẽ do thầy nhập trong trang Quản trị và lưu trên Firestore.
export const LEVELS = {
  6: 'Lớp 6', 7: 'Lớp 7', 8: 'Lớp 8', 9: 'Lớp 9', 10: 'Lớp 10', 11: 'Lớp 11', 12: 'Lớp 12',
  vao10: 'Ôn thi vào 10', thpt: 'Ôn thi TN THPT', ielts: 'IELTS', bqt: 'Động từ bất quy tắc', cdt: 'Cụm động từ'
};

export const NEWS = [
  { cat: 'Tuyển sinh', title: 'Cấu trúc đề thi vào 10 môn Tiếng Anh: những điểm cần chú ý', sum: 'Tóm tắt các dạng câu hỏi thường gặp và cách phân bổ thời gian làm bài.', featured: true },
  { cat: 'Thông báo', title: 'Cập nhật bộ đề luyện Lớp 9 – chuyên đề Câu bị động', sum: 'Bổ sung đề luyện mới cho chuyên đề Câu bị động.' },
  { cat: 'Kinh nghiệm', title: 'Kinh nghiệm ôn thi vào 10 môn Tiếng Anh trong 3 tháng cuối', sum: 'Lộ trình ôn tập theo tuần và những lỗi học sinh hay mắc.' },
  { cat: 'Kinh nghiệm', title: 'Lập kế hoạch tự học tiếng Anh mỗi ngày 30 phút', sum: 'Gợi ý chia thời gian cho từ vựng, ngữ pháp và luyện đề.' }
];

export const DOCS = {
  9: [
    { type: 'np', title: 'Tóm tắt ngữ pháp: Các thì cơ bản', meta: 'Chuyên đề 1 · PDF' },
    { type: 'np', title: 'Tóm tắt ngữ pháp: Câu bị động', meta: 'Chuyên đề 2 · PDF' },
    { type: 'np', title: 'Tóm tắt ngữ pháp: Câu điều kiện và câu ước', meta: 'Chuyên đề 3 · PDF' },
    { type: 'bt', title: 'Phiếu tự luận: Viết lại câu bị động', meta: 'Chuyên đề 2 · DOCX · có đáp án' },
    { type: 'bt', title: 'Phiếu tự luận: Viết đoạn văn về lễ hội', meta: 'Chuyên đề 3 · DOCX · có bài mẫu' }
  ]
};

export const TOPICS = {
  9: [
    { title: 'Chuyên đề 1. Các thì cơ bản', theory: 'Các thì cơ bản', tests: [['Đề số 01', 12], ['Đề số 02', 30], ['Đề số 03', 40]] },
    { title: 'Chuyên đề 2. Câu bị động', theory: 'Câu bị động', tests: [['Đề số 01', 30], ['Đề số 02', 30]] },
    { title: 'Chuyên đề 3. Câu điều kiện và câu ước', theory: 'Câu điều kiện và câu ước', tests: [['Đề số 01', 30], ['Đề số 02', 30]] },
    { title: 'Chuyên đề 4. Câu trực tiếp – gián tiếp', theory: 'Câu trực tiếp – gián tiếp', tests: [['Đề số 01', 30]] },
    { title: 'Chuyên đề 5. Mệnh đề quan hệ', theory: 'Mệnh đề quan hệ', tests: [['Đề số 01', 30]] }
  ]
};

export const DECKS = {
  9: [
    { name: 'Từ vựng chủ đề Cộng đồng', cards: [
      ['community', '/kəˈmjuːnəti/', 'n', 'cộng đồng', 'Our community has a big festival every spring.'],
      ['craftsman', '/ˈkrɑːftsmən/', 'n', 'thợ thủ công', 'The craftsman makes beautiful baskets by hand.'],
      ['handicraft', '/ˈhændikrɑːft/', 'n', 'đồ thủ công, nghề thủ công', 'Tourists like buying local handicrafts.'],
      ['attraction', '/əˈtrækʃn/', 'n', 'điểm thu hút, sự hấp dẫn', 'The old bridge is a popular attraction.'],
      ['preserve', '/prɪˈzɜːv/', 'v', 'bảo tồn, gìn giữ', 'We should preserve our traditional crafts.']
    ] }
  ]
};

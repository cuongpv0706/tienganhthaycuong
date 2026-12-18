import { ask } from './dialog.js';
// Trình soạn đề trên web: 12 dạng bài chuẩn trong đề thi tiếng Anh phổ thông.
// Dạng có đoạn văn: màn hình chia đôi (ngữ liệu | câu hỏi). Dạng không có đoạn văn: chỉ khung câu hỏi.
// Dữ liệu xuất ra giống định dạng đề cũ (parts) nên dùng chung với Làm bài, Giảng dạy, Trộn đề.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = 'ABCD';

/* ---------- 12 dạng bài chuẩn (theo tài liệu "Các dạng câu hỏi trong tiếng Anh" của Thầy Cường) ----------
   {a}–{b}: số câu đầu–cuối của phần (tự tính); {text}: loại văn bản (dạng 1); {mean}: CLOSEST / OPPOSITE (dạng 8) */
export const TYPES = [
  // số, khóa, tên, có đoạn văn, kiểu câu hỏi, câu yêu cầu chuẩn
  [1, 'cloze', 'Cloze Reading (Đọc điền)', true, 'blank', 'Read the following {text} and choose the option that best fits each of the numbered blanks from {a} to {b}.'],
  [2, 'arrange', 'Arrangement (Sắp xếp hội thoại, lá thư, đoạn văn)', false, 'arrange', 'Choose the best arrangement of utterances or sentences to make a cohesive and coherent exchange or text in each of the following questions from {a} to {b}.'],
  [3, 'reading', 'Reading Comprehension (Đọc hiểu)', true, 'mcq', 'Read the passage and choose the best answer to each of the following questions from {a} to {b}.'],
  [4, 'pron', 'Pronunciation (Phát âm)', false, 'mcq', 'Choose the word whose underlined part is pronounced differently from that of the others in each group.'],
  [5, 'combine', 'Sentence Combination (Ghép câu)', false, 'mcq', 'Choose the sentence that best combines each pair of sentences in the following questions.'],
  [6, 'closest', 'Sentence Transformation (Biến đổi câu)', false, 'mcq', 'Choose the sentence that is closest in meaning to each of the following questions.'],
  [7, 'grammar', 'Short-answer Questions (Trắc nghiệm trả lời ngắn)', false, 'mcq', 'Choose the correct answer to each of the following questions.'],
  [8, 'syn', 'Closest / Opposite Meaning (Từ đồng / trái nghĩa)', false, 'mcq', 'Choose the word(s) {mean} in meaning to the underlined word(s) in each of the following questions.'],
  [9, 'stress', 'Stress (Trọng âm)', false, 'mcq', 'Choose the word that differs from the other three in the position of primary stress in each of the following questions.'],
  [10, 'error', 'Mistakes (Tìm lỗi sai)', false, 'mcq', 'Choose the underlined part that needs correction in each of the following questions.'],
  [11, 'gapfill', 'Gap Filling (Tự luận ngắn)', false, 'write', 'Complete each of the following sentences with the correct form of the words in brackets.'],
  [12, 'rewrite', 'Rewrite Sentences (Viết lại câu tự luận)', false, 'write', 'Rewrite each of the following sentences in such a way that it means almost the same as the original sentence, beginning with the words given.'],
  // IELTS Reading (R1–R12) và Writing (W1–W2)
  [13, 'ie-mcq', 'Multiple Choice (Chọn 1 đáp án)', true, 'mcq', 'Choose the correct letter, A, B, C or D.', 'R1'],
  [14, 'ie-multi', 'Multiple Choice – More Answers (Chọn 2 hoặc 3 đáp án)', true, 'multi', 'Choose {PICK} letters, A–{OX}.', 'R2'],
  [15, 'ie-tfng', 'True / False / Not Given (Đúng / Sai / Không có)', true, 'fixed3', 'Do the following statements agree with the information given in the reading passage? Write TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, NOT GIVEN if there is no information on this.', 'R3'],
  [16, 'ie-ynng', 'Yes / No / Not Given (Quan điểm tác giả)', true, 'fixed3', 'Do the following statements agree with the views of the writer in the reading passage? Write YES if the statement agrees with the views of the writer, NO if the statement contradicts the views of the writer, NOT GIVEN if it is impossible to say what the writer thinks about this.', 'R4'],
  [17, 'ie-info', 'Matching Information (Đoạn nào chứa thông tin)', true, 'match', 'The reading passage has {n} paragraphs, A–{X}. Which paragraph contains the following information? Write the correct letter, A–{X}. NB You may use any letter more than once.', 'R5'],
  [18, 'ie-head', 'Matching Headings (Chọn tiêu đề cho đoạn)', true, 'match', 'The reading passage has {n} paragraphs. Choose the correct heading for each paragraph from the list of headings below. Write the correct number, i–{X}.', 'R6'],
  [19, 'ie-feat', 'Matching Features (Nối nhận định với người / mục)', true, 'match', 'Look at the following statements and the list of people below. Match each statement with the correct person, A–{X}. NB You may use any letter more than once.', 'R7'],
  [20, 'ie-end', 'Matching Sentence Endings (Nối đuôi câu)', true, 'match', 'Complete each sentence with the correct ending, A–{X}, below.', 'R8'],
  [21, 'ie-sumlist', 'Summary Completion – Word List (Tóm tắt, chọn từ)', true, 'boxmatch', 'Complete the summary using the list of words, A–{X}, below.', 'R9'],
  [22, 'ie-complete', 'Notes / Table Completion (Điền từ: ghi chú, bảng, tóm tắt, sơ đồ)', true, 'boxwrite', 'Complete the {what} below. Choose {limit} from the passage for each answer.', 'R10'],
  [23, 'ie-diagram', 'Diagram Label Completion (Điền nhãn sơ đồ)', true, 'boxwrite', 'Label the diagram below. Choose {limit} from the passage for each answer.', 'R11'],
  [24, 'ie-short', 'Short Answer Questions (Trả lời ngắn, hoàn thành câu)', true, 'write', '{shortq} Choose {limit} from the passage for each answer.', 'R12'],
  [25, 'ie-w1', 'Writing Task 1 (Mô tả biểu đồ, quy trình)', false, 'essay', 'You should spend about 20 minutes on this task. Write at least 150 words.', 'W1'],
  [26, 'ie-w2', 'Writing Task 2 (Bài luận)', false, 'essay', 'You should spend about 40 minutes on this task. Write at least 250 words.', 'W2'],
  // IELTS Listening (L1–L6): không có bài đọc, bên trái là bài nghe (audio)
  [27, 'il-mcq', 'Multiple Choice (Chọn 1 đáp án)', false, 'mcq', 'Choose the correct letter, {ABC}.', 'L1'],
  [28, 'il-multi', 'Multiple Choice – More Answers (Chọn 2 hoặc 3 đáp án)', false, 'multi', 'Choose {PICK} letters, A–{OX}.', 'L2'],
  [29, 'il-match', 'Matching (Nối thông tin, chọn từ khung)', false, 'match', '{MATCH}', 'L3'],
  [30, 'il-map', 'Plan / Map / Diagram Labelling (Điền nhãn bản đồ, sơ đồ)', false, 'match', 'Label the {what} below. Write the correct letter, A–{X}, next to Questions {a}–{b}.', 'L4'],
  [31, 'il-complete', 'Form / Note / Table Completion (Điền từ: form, ghi chú, bảng, sơ đồ)', false, 'boxwrite', 'Complete the {what} below. Write {limit} for each answer.', 'L5'],
  [32, 'il-boxlist', 'Flow-chart Completion – Box (Hoàn thành sơ đồ, chọn chữ cái từ khung)', false, 'boxmatch', 'Complete the {what} below. {CHOOSE}', 'L6'],
  [35, 'il-short', 'Sentence Completion / Short Answer (Hoàn thành câu, trả lời ngắn)', false, 'write', '{shortq} Write {limit} for each answer.', 'L7'],
  // Nghe phổ thông
  [33, 'pl-mcq', 'Listening – Multiple Choice (Nghe chọn 1 đáp án)', false, 'mcq', 'Listen and choose the correct answer A, B, C or D to each of the following questions from {a} to {b}.', 'N1'],
  [34, 'pl-tf', 'Listening – True / False (Nghe chọn Đúng / Sai)', false, 'tf', 'Listen and decide whether the statements in questions {a}–{b} are True (T) or False (F).', 'N2'],
  // Dạng cũ: không còn trong danh sách chọn, chỉ để mở và sửa các đề đã tạo trước đây
  [0, 'cloze-sent', 'Điền cụm từ / câu vào đoạn văn (dạng cũ)', true, 'blank', 'Read the following passage and choose the option that best fits each of the numbered blanks from {a} to {b}.'],
  [0, 'tf', 'Đọc hiểu Đúng / Sai (dạng cũ)', true, 'tf', 'Read the passage and decide whether the following statements are True (T) or False (F).'],
  [0, 'open-cloze', 'Đọc điền từ tự luận (dạng cũ)', true, 'blank-write', 'Read the passage and fill in each blank with ONE suitable word.'],
  [0, 'comm', 'Giao tiếp (dạng cũ)', false, 'mcq', 'Choose the most suitable response to complete each of the following exchanges.'],
  [0, 'reorder-words', 'Sắp xếp từ thành câu (dạng cũ)', false, 'write', 'Rearrange the given words/ phrases to make meaningful sentences.'],
].map(([no, key, name, passage, kind, instr, code]) => ({ no, key, name, passage, kind, instr, code: code || String(no), group: !no ? 'old' : code ? ({ W: 'iw', L: 'il', N: 'pl' }[code[0]] || 'ir') : 'pt', listen: /^[LN]/.test(code || '') }));
export const GROUPS = [['pt', 'Tiếng Anh phổ thông'], ['pl', 'Nghe phổ thông'], ['ir', 'IELTS Reading'], ['il', 'IELTS Listening'], ['iw', 'IELTS Writing']];
const IEX = type => /^(ie|il|pl)-/.test(type);   // dạng mới (IELTS, nghe phổ thông): giữ câu yêu cầu chuẩn theo tùy chọn
const LIM = t => t && t.code && /^[RL]/.test(t.code);  // dạng có giới hạn số từ
const NUMLAB = type => type === 'ie-info' || type === 'il-map';   // nhãn chỉ là chữ cái A, B, C… (không có danh sách)
/** Chuyển link bài nghe: YouTube, Google Drive (khung nhúng) hoặc file mp3 (trình phát của web) */
export function audioSrc(u) {
  u = String(u || '').trim(); if (!u) return null;
  let m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); if (m) return { kind: 'yt', src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0` };
  m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/); if (m) return { kind: 'drive', src: `https://drive.google.com/file/d/${m[1]}/preview` };
  if (/^\/api\/audio\//.test(u) || /^https:\/\/\S+$/i.test(u)) return { kind: 'file', src: u };
  return null;
}
export const LIMITS = ['ONE WORD ONLY', 'ONE WORD AND/OR A NUMBER', 'NO MORE THAN TWO WORDS', 'NO MORE THAN TWO WORDS AND/OR A NUMBER', 'NO MORE THAN THREE WORDS', 'NO MORE THAN THREE WORDS AND/OR A NUMBER'];
const NUMW = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv'];
/** Nhãn của danh sách lựa chọn: A, B, C… (tiêu đề đoạn: i, ii, iii…) */
export const labels = p => { const n = NUMLAB(p.type) ? (+p.nlist || 6) : (p.list || []).length; return Array.from({ length: n }, (_, i) => p.type === 'ie-head' ? ROMAN[i] || String(i + 1) : String.fromCharCode(65 + i)); };
export const W2 = p => T[p.type] && T[p.type].kind === 'multi' ? (+p.pick || 2) : 1;   // số câu một mục chiếm (chọn 2 đáp án = 2 câu, chọn 3 = 3 câu)
const PICKW = { 2: 'TWO', 3: 'THREE' };
export const QN = p => p.qs.length * W2(p);                                          // tổng số câu của phần
const BOXKIND = k => k === 'boxmatch' || k === 'boxwrite';
const SRC = t => BOXKIND(t.kind) ? 'box' : 'passage';   // chỗ trống nằm ở đâu
TYPES.forEach(t => { const m = t.name.match(/^(.*?)\s*\((.*)\)\s*$/); t.en = m ? m[1] : t.name; t.vi = m ? m[2] : ''; });
export const T = Object.fromEntries(TYPES.map(t => [t.key, t]));
const nm2 = t => `<span class="tn"><span class="tn-en">${esc(t.en)}</span>${t.vi ? `<span class="tn-vi">${esc(t.vi)}</span>` : ''}</span>`;
export const MAIN = TYPES.filter(t => t.no);
export const TEXT_KINDS = ['advertisement', 'notice', 'announcement', 'leaflet', 'flyer', 'brochure', 'poster', 'email', 'letter', 'article', 'blog post', 'report', 'review', 'story', 'passage', 'text'];
/* ---------- đề mẫu từng dạng (giúp giáo viên nhận diện dạng bài) ---------- */
const O4 = (a, b, c, d) => `<div class="smp-o ${(m => m <= 14 ? 'c4' : m <= 30 ? 'c2' : 'col')(Math.max(...[a, b, c, d].map(x => x.replace(/<[^>]+>/g, '').length)))}"><span><b>A.</b> ${a}</span><span><b>B.</b> ${b}</span><span><b>C.</b> ${c}</span><span><b>D.</b> ${d}</span></div>`;
export const SAMPLES = {
  cloze: `<p class="smp-pass"><b>GREEN CAMPUS CHALLENGE</b><br>Want to make your school greener? Bring <b>(1) _______</b> reusable bottle and a cloth bag instead of choosing single-use products. Last year, our campaign <b>(2) _______</b> over 200 plastic bottles from being thrown away…</p><p><b>Question 1.</b></p>${O4('Ø (no article)', 'an', 'a', 'the')}<p><b>Question 2.</b></p>${O4('was preventing', 'prevents', 'prevented', 'has prevented')}`,
  arrange: `<p><b>Question 1.</b><br>a. Lan: Hello, Minh! It was wonderful! We donated clothes and books to the children.<br>b. Minh: Hi, Lan! How was the volunteer trip last weekend?<br>c. Minh: That sounds like a meaningful experience!</p>${O4('a – c – b', 'b – a – c', 'c – b – a', 'b – c – a')}<p class="faint">Có thể là hội thoại, lá thư (Dear…, Sincerely…) hoặc đoạn văn.</p>`,
  reading: `<p class="smp-pass">In our increasingly connected world, cyber attacks have evolved from rare technical pranks into a serious threat to modern society… (đoạn văn dài nhiều đoạn)</p><p><b>Question 1.</b> The word “those” in paragraph 2 refers to ________.</p>${O4('organisations', 'comparative studies', 'consequences', 'community services')}`,
  pron: `<p><b>Question 1.</b></p>${O4('<u>e</u>ssential', 'res<u>e</u>rve', 'contin<u>e</u>nt', '<u>e</u>cology')}<p class="faint">Phần gạch chân phát âm khác.</p>`,
  combine: `<p><b>Question 1.</b> She is very busy. She can't come to the party.</p><div class="smp-o col"><span><b>A.</b> If she were not so busy, she will come to the party.</span><span><b>B.</b> Unless she is so busy, she will come to the party.</span><span><b>C.</b> Unless she were not so busy, she could come to the party.</span><span><b>D.</b> If she were not so busy, she could come to the party.</span></div>`,
  closest: `<p><b>Question 1.</b> Candidates are not allowed to use their mobile phones during the exam.</p><div class="smp-o col"><span><b>A.</b> Candidates mustn't use their mobile phones during the exam.</span><span><b>B.</b> Candidates don't need to use their mobile phones during the exam.</span><span><b>C.</b> Candidates don't have to use their mobile phones during the exam.</span><span><b>D.</b> Candidates shouldn't use their mobile phones during the exam.</span></div>`,
  grammar: `<p><b>Question 1.</b> He will take the dog out for a walk _______ dinner.</p>${O4('until he finished', 'as soon as he finishes', 'when he was finishing', 'when he will finish')}<p class="faint">Câu ngữ pháp, từ vựng, cụm động từ… chọn 1 đáp án.</p>`,
  syn: `<p><b>Question 1.</b> Daisy is so <u>generous</u>. She is willing to give beggars her money.</p>${O4('loyal', 'careless', 'mean', 'kind')}<p class="faint">Chọn ĐỒNG nghĩa (CLOSEST) hoặc TRÁI nghĩa (OPPOSITE) với từ gạch chân.</p>`,
  stress: `<p><b>Question 1.</b></p>${O4('special', 'tradition', 'asleep', 'official')}<p class="faint">Từ có trọng âm chính khác ba từ còn lại.</p>`,
  error: `<p><b>Question 1.</b> He didn't get the job <u>despite of</u> his <u>experience</u> in the <u>field</u>.</p>${O4('field', 'experience', 'despite of', "didn't get")}<p class="faint">Chọn phần gạch chân cần sửa.</p>`,
  gapfill: `<p><b>Question 1.</b> This is the most beautiful place that I <b>(visit)</b> ________________.</p><p><b>Question 2.</b> My little brother always <b>(annoy)</b> ________________ me while I am doing the homework.</p><p class="faint">Học sinh gõ dạng đúng của từ trong ngoặc.</p>`,
  'ie-mcq': `<p class="smp-pass">A. Early research on sleep focused on… B. In the 1950s, scientists discovered… (bài đọc dài, chia đoạn A, B, C…)</p><p><b>Question 1.</b> What does the writer say about early sleep research?</p><div class="smp-o col"><span><b>A.</b> It relied mainly on animal studies.</span><span><b>B.</b> It ignored the role of dreaming.</span><span><b>C.</b> It was limited by available technology.</span><span><b>D.</b> It produced few reliable results.</span></div>`,
  'ie-multi': `<p class="faint">Câu hỏi trắc nghiệm có <b>2 hoặc 3 đáp án đúng</b> (Choose TWO / THREE letters). Mỗi đáp án đúng tính 1 câu.</p><p><b>Questions 1–2.</b> Which TWO benefits of urban parks does the writer mention?</p><div class="smp-o col"><span><b>A.</b> lower crime rates</span><span><b>B.</b> improved air quality ✓</span><span><b>C.</b> higher property prices</span><span><b>D.</b> better mental health ✓</span><span><b>E.</b> more tourism</span></div><p class="faint">Học sinh chọn đúng 2 phương án.</p>`,
  'ie-tfng': `<p><b>Question 1.</b> The first public library in the city opened in 1850.</p><div class="smp-o c4"><span>TRUE</span><span>FALSE</span><span>NOT GIVEN</span></div><p class="faint">TRUE: khớp thông tin · FALSE: trái thông tin · NOT GIVEN: bài không nói tới.</p>`,
  'ie-ynng': `<p><b>Question 1.</b> Governments should do more to protect small farmers.</p><div class="smp-o c4"><span>YES</span><span>NO</span><span>NOT GIVEN</span></div><p class="faint">Dựa vào <b>quan điểm của tác giả</b>, không phải thông tin trong bài.</p>`,
  'ie-info': `<p><b>Question 1.</b> a reference to a method that failed</p><p><b>Question 2.</b> an example of an unexpected discovery</p><p class="faint">Học sinh chọn đoạn A, B, C… chứa thông tin đó.</p>`,
  'ie-head': `<div class="smp-pass"><b>List of Headings</b><br>i&nbsp; The cost of the project<br>ii&nbsp; An unexpected result<br>iii&nbsp; Public reaction<br>iv&nbsp; Early attempts</div><p><b>Question 1.</b> Paragraph A &nbsp;→ <b>iv</b></p><p><b>Question 2.</b> Paragraph B &nbsp;→ <b>ii</b></p>`,
  'ie-feat': `<div class="smp-pass"><b>List of People</b><br>A&nbsp; John Smith<br>B&nbsp; Maria Lopez<br>C&nbsp; Kenji Tanaka</div><p><b>Question 1.</b> Technology alone cannot solve the problem. → <b>B</b></p>`,
  'ie-end': `<p><b>Question 1.</b> Researchers found that children who read daily</p><div class="smp-pass">A&nbsp; were less likely to use social media.<br>B&nbsp; performed better in mathematics.<br>C&nbsp; preferred printed books.</div>`,
  'ie-sumlist': `<div class="smp-pass">Coffee was first grown in <b>(1)</b> ________ and later spread to Europe, where it became a <b>(2)</b> ________ drink.</div><div class="smp-pass">A&nbsp; Africa&nbsp;&nbsp; B&nbsp; luxury&nbsp;&nbsp; C&nbsp; Asia&nbsp;&nbsp; D&nbsp; cheap&nbsp;&nbsp; E&nbsp; traditional</div><p class="faint">Học sinh chọn chữ cái cho từng chỗ trống.</p>`,
  'ie-complete': `<div class="smp-pass"><b>The history of glass</b><br>• first made in <b>(1)</b> ________<br>• Romans used it for <b>(2)</b> ________<br>• modern glass contains <b>(3)</b> ________</div><p class="faint">Có thể là ghi chú, bảng, tóm tắt hoặc sơ đồ quy trình. Học sinh gõ từ lấy trong bài đọc.</p>`,
  'ie-diagram': `<div class="smp-pass">[Hình sơ đồ máy lọc nước có đánh số 1, 2, 3]</div><p><b>1</b> ________ &nbsp; <b>2</b> ________ &nbsp; <b>3</b> ________</p><p class="faint">Chèn ảnh sơ đồ, học sinh gõ nhãn cho từng số.</p>`,
  'ie-short': `<p><b>Question 1.</b> What material was used for the first bridges? ________</p><p><b>Question 2.</b> The project was delayed because of ________.</p><p class="faint">Trả lời câu hỏi ngắn hoặc hoàn thành câu, giới hạn số từ.</p>`,
  'ie-w1': `<p>The chart below shows the percentage of households in owned and rented accommodation in England and Wales between 1918 and 2011.</p><p class="smp-pass">[Ảnh biểu đồ]</p><p>Summarise the information by selecting and reporting the main features, and make comparisons where relevant.</p><p class="faint">Học sinh viết ít nhất 150 từ, web đếm số từ. Giáo viên chấm band.</p>`,
  'ie-w2': `<p>Some people believe that university students should pay all the cost of their studies. Others think that university education should be free.</p><p>Discuss both these views and give your own opinion.</p><p>Give reasons for your answer and include any relevant examples from your own knowledge or experience.</p><p class="faint">Học sinh viết ít nhất 250 từ. Giáo viên chấm band.</p>`,
  'il-mcq': `<p class="faint">Nghe và chọn 1 đáp án.</p><p><b>11</b> What should volunteers bring on the first day?</p><div class="smp-o col"><span><b>A.</b> a packed lunch</span><span><b>B.</b> a photo ID</span><span><b>C.</b> waterproof boots</span></div>`,
  'il-multi': `<p><b>Questions 21 and 22</b> · Choose TWO letters, A–E.</p><p>Which TWO things did the students find most useful about the field trip?</p><div class="smp-o col"><span><b>A.</b> the guided walk</span><span><b>B.</b> the talk by the ranger ✓</span><span><b>C.</b> the group discussion</span><span><b>D.</b> the hands-on sampling ✓</span><span><b>E.</b> the written handout</span></div><p class="faint">Mỗi đáp án đúng tính 1 câu. Có thể chọn kiểu 2 hoặc 3 đáp án.</p>`,
  'il-match': `<p>What is the speaker's opinion of each of the following apps?</p><div class="smp-pass"><b>Opinions</b><br>A&nbsp; too expensive for students<br>B&nbsp; easy to set up<br>C&nbsp; has useful reminders<br>D&nbsp; often crashes<br>E&nbsp; well designed</div><p><b>Apps</b></p><p><b>25</b> StudyMate ____ &nbsp; <b>26</b> NoteBox ____ &nbsp; <b>27</b> FlashGo ____</p><p class="faint">Học sinh chọn chữ cái trong khung cho từng mục.</p>`,
  'il-map': `<div class="smp-pass">[Ảnh bản đồ công viên, các vị trí đánh chữ A – H]</div><p><b>15</b> Café ____ &nbsp; <b>16</b> Car park ____ &nbsp; <b>17</b> Children's playground ____</p><p class="faint">Học sinh chọn chữ cái trên bản đồ cho từng địa điểm.</p>`,
  'il-complete': `<div class="smp-pass"><b>Riverside Sports Centre – Membership</b><br>Name: Anna <b>(1)</b> ________<br>Membership type: <b>(2)</b> ________<br>Preferred class: yoga on <b>(3)</b> ________ evenings<br>Cost per month: £<b>(4)</b> ________</div><p class="faint">Form, ghi chú, bảng hoặc sơ đồ quy trình. Học sinh nghe và gõ từ / số vào chỗ trống.</p>`,
  'il-boxlist': `<div class="smp-pass"><b>Making paper by hand</b><br>Soak the fibres in <b>(27)</b> ____ ↓<br>Beat them into a <b>(28)</b> ____ ↓<br>Press the sheets under a <b>(29)</b> ____</div><div class="smp-pass">A&nbsp; pulp&nbsp;&nbsp; B&nbsp; water&nbsp;&nbsp; C&nbsp; frame&nbsp;&nbsp; D&nbsp; weight&nbsp;&nbsp; E&nbsp; glue</div><p class="faint">Học sinh chọn chữ cái trong khung cho từng chỗ trống.</p>`,
  'il-short': `<p><b>31</b> The museum was originally built as a ________.</p><p><b>32</b> What did visitors complain about most? ________</p><p class="faint">Hoàn thành câu hoặc trả lời ngắn, giới hạn số từ.</p>`,
  'pl-mcq': `<p class="faint">Học sinh nghe bài rồi chọn đáp án đúng.</p><p><b>Question 1.</b> Where is Lan going this weekend?</p>${O4('to the beach', 'to her grandparents’ house', 'to the cinema', 'to the library')}`,
  'pl-tf': `<p class="faint">Học sinh nghe bài rồi chọn True (Đúng) hoặc False (Sai).</p><p><b>Question 1.</b> The school trip starts at 7 a.m.</p><div class="smp-o c4"><span><b>A.</b> True</span><span><b>B.</b> False</span></div>`,
  rewrite: `<p><b>Question 1.</b> Study hard, and you will pass the exam.<br>→ If you ________________________</p><p><b>Question 2.</b> I can't see Susan off at the airport tonight.<br>→ I wish ________________________</p><p class="faint">Học sinh viết tiếp câu bắt đầu bằng từ cho sẵn.</p>`,
};

/** Câu yêu cầu chuẩn của phần, điền số câu {a}–{b}, loại văn bản, CLOSEST/OPPOSITE */
export function stdInstr(p, a, b) {
  const t = T[p.type]; if (!t) return '';
  const lb = labels(p), X = lb[lb.length - 1] || (p.type === 'ie-head' ? 'v' : 'E'), nParas = NUMLAB(p.type) ? (+p.nlist || 6) : (p.nlist || p.qs && p.qs.length || 5);
  return t.instr.replace('{text}', p.opt && p.type === 'cloze' ? p.opt : 'advertisement').replace('{mean}', p.type === 'syn' && p.opt === 'OPPOSITE' ? 'OPPOSITE' : 'CLOSEST')
    .replace('{PICK}', PICKW[+p.pick || 2]).replace('{OX}', LETTERS[Math.max(4, ...((p.qs || []).map(q => (q.opts || []).length - 1).filter(n => n >= 0)))] || 'E')
    .replace(/\{X\}/g, X).replace('{n} paragraphs', nParas === 1 ? 'one paragraph' : (NUMW[nParas] || nParas) + ' paragraphs').replace('{limit}', p.limit || 'ONE WORD ONLY').replace('{what}', p.type === 'il-map' ? (p.opt || 'map') : p.opt && /-complete$|-boxlist$/.test(p.type) ? p.opt : p.type === 'il-boxlist' ? 'flow-chart' : 'summary')
    .replace('{ABC}', () => { const m = Math.max(3, ...((p.qs || []).map(q => (q.opts || []).length))); return m >= 4 ? 'A, B, C or D' : 'A, B or C'; })
    .replace('{MATCH}', () => { const n = (p.qs || []).length || 4; return (p.lead ? p.lead.trim() + ' ' : '') + (lb.length > n ? `{CHOOSE}` : `Write the correct letter, ${lb.length <= 4 ? lb.slice(0, -1).join(', ') + ' or ' + X : 'A–' + X}, next to Questions {a}–{b}.`); })
    .replace('{CHOOSE}', () => `Choose ${(NUMW[(p.qs || []).length || 4] || (p.qs || []).length).toUpperCase()} answers from the box and write the correct letter, A–${X}, next to Questions {a}–{b}.`)
    .replace('{shortq}', p.opt === 'sentences' ? 'Complete the sentences below.' : 'Answer the questions below.')
    .replace('{a}–{b}', a && b ? (a === b ? `${a}` : `${a}–${b}`) : '1–5').replace(' from {a} to {b}', a && b ? (a === b ? ` ${a}` : ` from ${a} to ${b}`) : '');
}
// câu yêu cầu mặc định của bản trước (để tự nâng cấp đề cũ sang câu yêu cầu chuẩn)
const OLD_INSTR = new Set(['Read the following text and mark the letter A, B, C or D on your answer sheet to indicate the option that best fits each of the numbered blanks.', 'Read the following passage and mark the letter A, B, C or D on your answer sheet to indicate the option that best fits each of the numbered blanks.', 'Read the following passage and mark the letter A, B, C or D on your answer sheet to indicate the correct answer to each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the word whose underlined part differs from the other three in pronunciation in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the word that differs from the other three in the position of primary stress in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the correct answer to each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the word(s) CLOSEST in meaning to the underlined word(s) in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the underlined part that needs correction in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the best arrangement of utterances or sentences to make a cohesive and coherent exchange or text in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the sentence that best combines each pair of sentences in the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the sentence that is closest in meaning to each of the following questions.', 'Rewrite each of the following sentences, using the word(s) given in brackets, so that it has a similar meaning to the first one.']);
const nOpts = k => k === 'tf' ? 2 : k === 'multi' ? 5 : 4;
const LETTERS = 'ABCDEFGHIJ';

/* ---------- làm sạch HTML từ ô soạn thảo / dán từ Word ---------- */
export function clean(html, block = false) {
  const d = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html').body.firstChild;
  const walk = n => [...n.childNodes].map(c => {
    if (c.nodeType === 3) return esc(c.textContent.replace(/ /g, ' '));
    if (c.nodeType !== 1) return '';
    const tg = c.nodeName.toLowerCase(), st = (c.getAttribute('style') || '').toLowerCase(), inner = walk(c);
    if (tg === 'span' && c.classList.contains('blk')) return '<span class="blk"></span>';
    if (tg === 'br') return '<br>';
    if (tg === 'img') { const src = c.getAttribute('src') || ''; return /^(data:image\/(png|jpe?g|webp|gif);base64,|https:\/\/)/i.test(src) ? `<img src="${esc(src)}" alt="">` : ''; }
    if (block && /^(table|thead|tbody|tr)$/.test(tg)) return `<${tg === 'thead' || tg === 'tbody' ? 'tbody' : tg}>${[...c.children].map(x => walk({ childNodes: [x] })).join('')}</${tg === 'thead' || tg === 'tbody' ? 'tbody' : tg}>`;
    if (block && /^(td|th)$/.test(tg)) return `<${tg}>${inner}</${tg}>`;
    let out = inner;
    if (tg === 'b' || tg === 'strong' || /font-weight:\s*(bold|[6-9]00)/.test(st)) out = `<b>${out}</b>`;
    if (tg === 'i' || tg === 'em' || /font-style:\s*italic/.test(st)) out = `<i>${out}</i>`;
    if (tg === 'u' || /text-decoration[^;]*underline/.test(st)) out = `<u>${out}</u>`;
    if (block && /^(p|div|li|h[1-6])$/.test(tg)) return /^h[1-6]$/.test(tg) ? `<h3>${out}</h3>` : `<p>${out}</p>`;
    if (!block && /^(p|div|li)$/.test(tg)) return out + '<br>';
    return out;
  }).join('');
  let h = walk(d).replace(/<(b|i|u)><\/\1>/g, '').replace(/(<br>)+$/, '').replace(/<tbody>(<tbody>)+/g, '<tbody>').replace(/(<\/tbody>)+/g, '</tbody>');
  if (block) { if (!/^<(p|h3|table)>/.test(h.trim()) && h.trim()) h = `<p>${h}</p>`; h = h.replace(/<p>(\s|<br>)*<\/p>/g, ''); }
  return h.trim();
}
const plain = h => new DOMParser().parseFromString('<div>' + (h || '') + '</div>', 'text/html').body.textContent;
// Lời giải: ô nhập là văn bản thường, xuống dòng = <br>, **chữ** = in đậm (giữ nguyên cách trình bày khi lưu và mở lại)
/** HTML → chữ thường, giải mã &#39; &amp; &quot;… (cả bản đã bị mã hóa nhiều lần), để khi lưu lại không bị mã hóa chồng thêm */
const deent = v => { let t = String(v ?? ''), k = 0; while (k++ < 6 && /&(?:amp|#39|quot|lt|gt|nbsp);/.test(t)) t = t.replace(/&nbsp;/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); return t; };
const unesc = h => { let v = plain(h), k = 0; while (k++ < 6 && /&(?:amp|#39|quot|lt|gt|nbsp);|&#\d+;/.test(v)) { const w = plain(v); if (w === v) break; v = w; } return v; };
const expIn = h => plain(String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p[^>]*>/gi, '\n\n').replace(/<\/?(?:b|strong)>/gi, '**'));
const rtText = el => { let o = ''; const w = (n, top) => { for (const c of n.childNodes) { if (c.nodeType === 3) o += c.textContent; else if (c.nodeType === 1) { const t = c.tagName; if (t === 'BR') o += '\n'; else if (t === 'B' || t === 'STRONG' || /bold|[7-9]00/.test(c.style && c.style.fontWeight)) { o += '**'; w(c); o += '**'; } else if (t === 'DIV' || t === 'P') { if (o && !o.endsWith('\n')) o += '\n'; w(c); } else w(c); } } }; w(el); return o.replace(/\u00a0/g, ' ').replace(/\*\*\*\*/g, '').replace(/\n+$/, ''); };
const expOut = t => esc(t || '').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\r?\n/g, '<br>');

/* ---------- chuyển dữ liệu đề cũ (parts) → trạng thái trình soạn ---------- */
function guessType(p) {
  const qs = p.qs, ins = plain(p.instr).toLowerCase(), allW = qs.length && qs.every(q => q[4] && q[4].w);
  const blanks = qs.length && qs.every(q => /^\(\d+\)$/.test(plain(q[0]).trim()));
  if (p.type && T[p.type]) return p.type === 'cloze-sent' ? 'cloze' : p.type === 'comm' ? 'grammar' : p.type;
  if (p.passage) {
    if (blanks) return allW ? 'open-cloze' : 'cloze';
    if (qs.every(q => q[1].length === 2 && /^t(rue)?$/i.test(plain(q[1][0]).trim()))) return 'tf';
    return 'reading';
  }
  if (allW) {
    if (/rewrite|similar|begin|word given|viết lại/.test(ins) || qs.some(q => q[4].stem)) return 'rewrite';
    if (/correct form|bracket|ngoặc|dạng đúng|chia/.test(ins) || qs.some(q => /\([a-z ]{2,25}\)\s*_{2,}|_{2,}/i.test(plain(q[0])))) return 'gapfill';
    return /rearrange|sắp xếp/.test(ins) ? 'reorder-words' : 'gapfill';
  }
  if (/arrangement|arrange|sắp xếp/.test(ins) || qs.some(q => /(^|<br>)\s*[a-e]\.\s/.test(q[0]) && (q[0].match(/<br>/g) || []).length >= 2)) return 'arrange';
  if (/pronounc|phát âm/.test(ins)) return 'pron';
  if (/stress|trọng âm/.test(ins)) return 'stress';
  if (/underlined.*meaning|meaning.*underlined|opposite|closest in meaning to the underlined/.test(ins)) return 'syn';
  if (/incorrect|correction|mistake|error|lỗi sai/.test(ins)) return 'error';
  if (/combine/.test(ins)) return 'combine';
  if (/closest in meaning|same meaning|nghĩa gần/.test(ins)) return 'closest';
  return 'grammar';
}
const blankify = h => (h || '').replace(/\(\s*\d{1,3}\s*\)\s*(?:_{2,}|…+|\.{3,})?/g, '<span class="blk"></span>');

export function fromParts(parts) {
  return (parts || []).map(p => {
    const type = guessType(p), t = T[type], ins = plain(p.instr).trim();
    const opt = type === 'cloze' ? ((ins.match(/read the following ((?:blog )?\w+)/i) || [])[1] || 'advertisement').toLowerCase() : type === 'syn' ? (/opposite/i.test(ins) ? 'OPPOSITE' : 'CLOSEST') : '';
    // đề nhập từ Word / đề cũ (chưa có dạng chuẩn): dùng câu yêu cầu chuẩn của dạng; đề đã soạn: giữ câu thầy cô đã sửa tay
    const auto = !p.type ? !!t.no || !ins : (!ins || OLD_INSTR.has(ins) || ins.replace(/ from \d+ to \d+| \d+(?=\.$)/, '') === stdInstr({ type, opt }));
    const ex = { list: p.list || [], nlist: p.nlist || '', limit: p.limit || (LIM(t) ? (t.group === 'il' ? 'ONE WORD AND/OR A NUMBER' : 'ONE WORD ONLY') : ''), min: p.min || (type === 'ie-w1' ? 150 : type === 'ie-w2' ? 250 : '') };
    const opt2 = IEX(type) ? (p.opt || (type === 'ie-complete' ? 'notes' : type === 'il-complete' ? 'notes' : type === 'il-boxlist' ? 'flow-chart' : type === 'il-map' ? 'map' : '')) : opt;
    const auto2 = IEX(type) ? (p.auto !== undefined ? p.auto : !ins || ins === stdInstr({ type, opt: opt2, ...ex, qs: p.qs })) : auto;
    return {
      type, opt: opt2, auto: auto2, same: !!p.same, pts: +p.pts > 0 ? +p.pts : '', lead: p.lead || '', lt: p.lt || '', it: p.it || '', audio: p.audio || '', plays: p.plays ?? (t.group === 'il' ? 1 : t.listen ? 2 : ''), script: p.script || '', mapimg: p.type === 'il-map' ? p.box || '' : '', ...ex, box: BOXKIND(t.kind) ? unbox(p.box) : '', instr: ins || stdInstr({ type, opt }), passage: t.passage ? (BOXKIND(t.kind) || t.kind === 'match' || t.kind === 'multi' || t.kind === 'fixed3' ? p.passage || '' : blankify(p.passage)) : '',
      pick: t.kind === 'multi' ? (+((p.qs.find(q => q[4] && q[4].multi) || [])[4] || {}).multi || +p.pick || 2) : '',
      qs: p.qs.filter(q => !(q[4] && q[4].multi && q[4].pair > 0)).map(q => {
        const meta = q[4] || {}, x = { text: q[0] || '', opts: [...(q[1] || [])], ans: Array.isArray(q[2]) ? null : q[2], exp: expIn(q[3]), answers: Array.isArray(q[2]) ? [...q[2]] : [], stem: meta.stem || '', kw: meta.kw || '', lv: meta.lv || '' };
        if (t.kind === 'blank' || t.kind === 'blank-write' || BOXKIND(t.kind)) x.text = '';
        if (t.kind === 'write' && !IEX(type)) {}
        if (t.kind === 'multi') { x.ans = null; x.multi = Array.isArray(q[2]) ? q[2].map(Number) : []; x.answers = []; }
        if (t.kind === 'match' || t.kind === 'boxmatch') x.opts = [];
        if (t.kind === 'arrange') x.text = unesc(q[0].replace(/<br\s*\/?>/gi, '\n'));
        if (t.kind === 'write' && !x.kw) { const m = x.text.match(/(?:\s|<br>)*(?:<b>)?\(\s*([A-Za-z](?:[A-Za-z ]|&#39;|[’']){0,20})\s*\)(?:<\/b>)?\s*$/); if (m) { x.kw = plain(m[1]).trim().toUpperCase(); x.text = x.text.slice(0, m.index).replace(/(\s|<br>)+$/, ''); } }
        if (t.kind === 'tf') { x.opts = ['True', 'False']; }
        if (t.kind === 'fixed3') x.opts = FIXED[type];
        while (x.opts.length < (type === 'il-mcq' ? 3 : nOpts(t.kind)) && !['write', 'blank-write', 'match', 'boxmatch', 'boxwrite', 'essay', 'fixed3'].includes(t.kind)) x.opts.push('');
        return x;
      })
    };
  });
}
const OPTS = { 'ie-complete': ['notes', 'table', 'summary', 'flow-chart', 'form'], 'il-complete': ['notes', 'form', 'table', 'flow-chart', 'summary'], 'il-boxlist': ['flow-chart', 'summary', 'notes'], 'il-map': ['map', 'plan', 'diagram'] };
const FIXED = { 'ie-tfng': ['TRUE', 'FALSE', 'NOT GIVEN'], 'ie-ynng': ['YES', 'NO', 'NOT GIVEN'] };
/** gắn mức độ tư duy (B / H / VD) vào phần mô tả của dòng câu hỏi */
const LVUI = q => `<span class="bd-lv" role="group" aria-label="Mức độ tư duy">${[['B', 'Biết'], ['H', 'Hiểu'], ['VD', 'Vận dụng']].map(([k, t]) => `<button type="button" data-lv="${k}" class="${q.lv === k ? 'on' : ''}" title="${t}">${k}</button>`).join('')}</span>`;
const lvRow = (q, r) => { if (!q.lv) return r; const f = x => { x[4] = { ...(x[4] || {}), lv: q.lv }; return x; }; return Array.isArray(r[0]) ? r.map(f) : f(r); };
const newQ = (kind, type) => ({ text: '', opts: kind === 'tf' ? ['True', 'False'] : kind === 'fixed3' ? FIXED[type] : kind === 'multi' ? ['', '', '', '', ''] : ['write', 'blank-write', 'match', 'boxmatch', 'boxwrite', 'essay'].includes(kind) ? [] : ['', '', '', ''], ans: null, multi: [], exp: '', answers: [], stem: '', kw: '' });
// ô tóm tắt / ghi chú: chỗ trống đã đánh số → chỗ trống để soạn
const unbox = h => (h || '').replace(/<div class="mlist">[\s\S]*$/, '').replace(/<b class="gap">\(\d+\)<\/b>\s*_*/g, '<span class="blk"></span>');
export const newPart = type => { const t = T[type], k = t.kind; const q0 = newQ(k, type); if (type === 'il-mcq') q0.opts = ['', '', '']; return { pick: k === 'multi' ? 2 : '', type, opt: type === 'cloze' ? 'advertisement' : type === 'syn' ? 'CLOSEST' : type === 'ie-complete' ? 'notes' : type === 'il-complete' ? 'notes' : type === 'il-boxlist' ? 'flow-chart' : type === 'il-map' ? 'map' : '', auto: true, lead: '', lt: '', it: '', instr: '', passage: '', box: '', audio: '', plays: t.group === 'il' ? 1 : t.listen ? 2 : '', script: '', mapimg: '', list: ['ie-head', 'ie-feat', 'ie-end', 'ie-sumlist', 'il-match', 'il-boxlist'].includes(type) ? ['', '', '', '', ''] : [], nlist: type === 'ie-info' ? 6 : type === 'il-map' ? 8 : '', limit: LIM(t) ? (t.group === 'il' ? 'ONE WORD AND/OR A NUMBER' : 'ONE WORD ONLY') : '', min: type === 'ie-w1' ? 150 : type === 'ie-w2' ? 250 : '', qs: (t.passage && k.startsWith('blank')) || BOXKIND(k) ? [] : [q0] }; };

/* ---------- trạng thái → dữ liệu đề (parts) ---------- */
export function toParts(state) {
  let n = 0;
  return state.map((p, pi) => {
    const t = T[p.type], start = n + 1; n += QN(p);
    let k = 0; const passage = p.same ? '' : t.passage ? (BOXKIND(t.kind) ? p.passage || '' : (p.passage || '').replace(/<span class="blk"><\/span>/g, () => `(${start + k++}) _______`)) : '';
    const lb = labels(p), listBox = (t.kind === 'match' || t.kind === 'boxmatch') && !NUMLAB(p.type) ? `<div class="mlist"><b>${p.type === 'ie-head' ? 'List of Headings' : p.type === 'ie-feat' ? 'List of People' : /^il-/.test(p.type) ? esc(p.lt || '') : p.type === 'ie-sumlist' ? '' : ''}</b>${(p.list || []).map((x, i) => `<div><b>${lb[i]}</b><span>${esc(x)}</span></div>`).join('')}</div>` : '';
    let kb = 0; const box = BOXKIND(t.kind) ? (p.box || '').replace(/<span class="blk"><\/span>/g, () => `<b class="gap">(${start + kb++})</b> ________`) : '';
    return {
      name: `Phần ${pi + 1}`, topic: t.name, type: p.type, same: p.same ? 1 : undefined, pts: +p.pts > 0 ? +p.pts : undefined, opt: p.opt || '', list: p.list || [], nlist: p.nlist || '', limit: p.limit || '', min: p.min || '', lead: p.lead || undefined, lt: p.lt || undefined, it: p.it || undefined, box: (p.type === 'il-map' ? p.mapimg || '' : t.kind === 'boxmatch' ? box + listBox : t.kind === 'match' ? listBox + (p.it ? `<p class="ith"><b>${esc(p.it)}</b></p>` : '') : box) || undefined, audio: t.listen && !p.same && p.audio ? p.audio : undefined, plays: t.listen && !p.same && p.audio ? +p.plays || 0 : undefined, script: t.listen && !p.same && plain(p.script).trim() ? p.script : undefined, instr: esc(p.auto !== false ? stdInstr(p, start, start + QN(p) - 1) : p.instr), passage,
      qs: p.qs.map((q, qi) => lvRow(q, (() => {
        const num = start + qi * W2(p), exp = expOut(q.exp);
        if (t.kind === 'blank') return [`(${num})`, q.opts.map(o => o || ''), q.ans ?? null, exp];
        if (t.kind === 'multi') { const k = +p.pick || 2, A = [...(q.multi || [])].sort((a, b) => a - b), o = q.opts.map(o => o || ''); return Array.from({ length: k }, (_, j) => [q.text, o, A, j ? '' : exp, { multi: k, pair: j }]); }
        if (t.kind === 'match') return [q.text, lb, q.ans ?? null, exp, { sel: 1 }];
        if (t.kind === 'boxmatch') return [`(${num})`, lb, q.ans ?? null, exp, { sel: 1 }];
        if (t.kind === 'boxwrite') return [`(${num})`, [], q.answers.filter(Boolean), exp, { w: 1, stem: '' }];
        if (t.kind === 'essay') return [q.text, [], [], exp, { essay: 1, min: +p.min || 0 }];
        if (t.kind === 'write' && (p.type === 'ie-short' || p.type === 'il-short')) return [q.text, [], q.answers.filter(Boolean), exp, { w: 1, stem: '' }];
        if (t.kind === 'blank-write') return [`(${num})`, [], q.answers.filter(Boolean), exp, { w: 1, stem: '' }];
        if (t.kind === 'write') return [q.text + (q.kw ? ` <b>(${esc(q.kw)})</b>` : ''), [], q.answers.filter(Boolean), exp, { w: 1, stem: q.stem || '', kw: q.kw || '' }];
        if (t.kind === 'arrange') return [q.text.split('\n').map(l => esc(l.trim())).filter(Boolean).join('<br>'), q.opts, q.ans ?? null, exp];
        return [q.text, q.opts.slice(0, t.kind === 'tf' ? 2 : q.opts.length), q.ans ?? null, exp];
      })())).flatMap(x => Array.isArray(x[0]) ? x : [x])
    };
  });
}

/* ---------- kiểm tra ---------- */
/* ---------- dò ký tự lạ trước khi xuất bản ---------- */
const BAD = [
  [/&amp;(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-f]+);/i, 'mã ký tự bị mã hóa chồng', 'html'],
  [/&(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-f]+);/i, 'mã ký tự hiện nguyên chữ', 'text'],
  [/\[\/?[uib]\]/, 'thẻ định dạng [u] [b] [i] còn sót'],
  [/[\uFFFD]/, 'ký tự lỗi �'],
  [/[ÃÂ][\u0080-\u00BF]|â€|áº|á»|Ä[\u2018\u0090\u0091]/, 'chữ bị lỗi font'],
  [/[\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060\uFEFF\u00AD]/, 'ký tự ẩn'],
  [/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/, 'ký tự điều khiển'],
  [/[\uE000-\uF8FF]/, 'ký hiệu đặc biệt của Word'],
  [/\*\*/, 'dấu ** còn sót', 'noexp'],
  [/[A-Za-zÀ-ỹ]\?[A-Za-zÀ-ỹ]/, 'dấu ? chen giữa chữ', 'nourl'],
];
/** Trả về mô tả lỗi đầu tiên của một đoạn nội dung (null nếu sạch). kind: 'html' | 'text' | 'exp' */
function weird(v, kind = 'html') {
  let t = String(v ?? ''); if (!t) return null;
  t = t.replace(/<img[^>]*>/gi, ' ');
  for (const [re, what, only] of BAD) {
    if (only === 'html' && kind !== 'html') continue;
    if (only === 'text' && kind === 'html') continue;
    if (only === 'noexp' && kind === 'exp') continue;
    if (only === 'nourl' && /https?:\/\/|www\.|@/.test(t)) continue;
    const m = t.match(re); if (!m) continue;
    const a = Math.max(0, m.index - 14), ex = t.slice(a, m.index + m[0].length + 14).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    return { what, ex: (a ? '…' : '') + ex };
  }
  return null;
}
export function validate(state) {
  const errs = []; let n = 0, total = 0, missing = 0, pts = 0, anyPts = false;
  state.forEach((p, pi) => {
    const t = T[p.type], start = n + 1; n += QN(p); total += QN(p); if (t.kind !== 'essay') pts += QN(p) * (+p.pts > 0 ? +p.pts : 1); if (+p.pts > 0) anyPts = true;
    [['câu yêu cầu', p.instr, 'html'], ['đoạn văn', p.passage, 'html'], ['khung ghi chú', p.box, 'html'], ['lời thoại', p.script, 'html'], ['danh sách lựa chọn', (p.list || []).join(' | '), 'text']].forEach(([nm, val, kd]) => { const w = weird(val, kd); if (w) errs.push({ pi, weird: 1, msg: `Phần ${pi + 1}: ${nm} có ${w.what}: “${w.ex}”` }); });
    if (!p.qs.length) errs.push({ pi, msg: `Phần ${pi + 1}: chưa có câu hỏi.` });
    if (t.passage && !p.same && !plain(p.passage).trim()) errs.push({ pi, msg: `Phần ${pi + 1}: chưa có đoạn văn.` });
    if (t.kind.startsWith('blank') || BOXKIND(t.kind)) { const b = ((p[SRC(t)] || '').match(/class="blk"/g) || []).length; if (b !== p.qs.length) errs.push({ pi, msg: `Phần ${pi + 1}: ${BOXKIND(t.kind) ? 'khung tóm tắt / ghi chú' : 'đoạn văn'} có ${b} chỗ trống nhưng có ${p.qs.length} câu.` }); }
    if (t.listen && !p.same && !audioSrc(p.audio)) errs.push({ pi, msg: `Phần ${pi + 1}: chưa có bài nghe.` });
    if (p.type === 'il-map' && !/<img/.test(p.mapimg || '')) errs.push({ pi, msg: `Phần ${pi + 1}: chưa có ảnh bản đồ / sơ đồ.` });
    if ((t.kind === 'match' || t.kind === 'boxmatch') && !NUMLAB(p.type) && (p.list || []).filter(x => x.trim()).length < 2) errs.push({ pi, msg: `Phần ${pi + 1}: danh sách lựa chọn cần ít nhất 2 mục.` });
    p.qs.forEach((q, qi) => {
      const num = start + qi * W2(p);
      { const arr = t.kind === 'arrange', fl = [[arr ? 'các ý cần sắp xếp' : 'câu hỏi', q.text, arr ? 'text' : 'html'], ...(q.opts || []).map((o, k) => [`phương án ${'ABCDEFGHIJ'[k]}`, o, 'html']), ['lời giải', q.exp, 'exp'], ['từ gợi ý', q.stem, 'text'], ['đáp án điền', (q.answers || []).join(' | '), 'text']];
        for (const [nm, val, kd] of fl) { const w = weird(val, kd); if (w) errs.push({ pi, qi, weird: 1, msg: `Câu ${num}: ${nm} có ${w.what}: “${w.ex}”` }); }
        (q.opts || []).forEach((o, k) => { if (/^\s*(?:<[^>]+>)*\s*[A-D]\s*[.)]\s+\S/.test(String(o || ''))) errs.push({ pi, qi, weird: 1, msg: `Câu ${num}: phương án ${'ABCDEFGHIJ'[k]} còn nhãn “${plain(o).slice(0, 6)}…” ở đầu, có thể đọc nhầm dòng.` }); }); }
      if (t.kind === 'essay') { if (!plain(q.text).trim() && !/<img/.test(q.text)) errs.push({ pi, qi, msg: `Câu ${num}: chưa có đề bài viết.` }); return; }
      if (t.kind === 'multi') { if (q.opts.some(o => !plain(o).trim())) errs.push({ pi, qi, msg: `Câu ${num}: còn phương án để trống.` }); if ((q.multi || []).length !== (+p.pick || 2)) { missing += +p.pick || 2; errs.push({ pi, qi, msg: `Câu ${num}: cần tích đúng ${+p.pick || 2} đáp án.` }); } if (!plain(q.text).trim()) errs.push({ pi, qi, msg: `Câu ${num}: chưa có nội dung câu hỏi.` }); return; }
      if (t.kind === 'match' || t.kind === 'boxmatch') { if (t.kind === 'match' && !plain(q.text).trim()) errs.push({ pi, qi, msg: `Câu ${num}: chưa có nội dung câu hỏi.` }); if (q.ans == null) { missing++; errs.push({ pi, qi, msg: `Câu ${num}: chưa chọn đáp án đúng.` }); } return; }
      if (t.kind === 'fixed3') { if (!plain(q.text).trim()) errs.push({ pi, qi, msg: `Câu ${num}: chưa có câu nhận định.` }); if (q.ans == null) { missing++; errs.push({ pi, qi, msg: `Câu ${num}: chưa chọn đáp án đúng.` }); } return; }
      if ((t.kind === 'mcq' || t.kind === 'tf' || t.kind === 'write') && !plain(q.text).trim() && p.type !== 'pron' && p.type !== 'stress') errs.push({ pi, qi, msg: `Câu ${num}: chưa có nội dung câu hỏi.` });
      if (t.kind === 'arrange' && !q.text.trim()) errs.push({ pi, qi, msg: `Câu ${num}: chưa có các ý cần sắp xếp.` });
      if (t.kind === 'write' || t.kind === 'blank-write' || t.kind === 'boxwrite') { if (!q.answers.filter(Boolean).length) { missing++; errs.push({ pi, qi, msg: `Câu ${num}: chưa có đáp án.` }); } return; }
      const filled = q.opts.filter(o => plain(o).trim()).length;
      if (filled < Math.min(2, q.opts.length) || q.opts.some(o => !plain(o).trim())) errs.push({ pi, qi, msg: `Câu ${num}: còn phương án để trống.` });
      if (q.ans == null) { missing++; errs.push({ pi, qi, msg: `Câu ${num}: chưa chọn đáp án đúng.` }); }
    });
  });
  return { errs, total, missing, pts: anyPts ? Math.round(pts * 100) / 100 : null };
}

/* ---------- dữ liệu đề → văn bản (chế độ soạn bằng văn bản) ---------- */
export function partsToText(parts) {
  const tx = h => { const d = new DOMParser().parseFromString('<div>' + (h || '') + '</div>', 'text/html').body.firstChild; const w = n => [...n.childNodes].map(c => c.nodeType === 3 ? c.textContent : c.nodeType !== 1 ? '' : c.nodeName === 'BR' ? '\n' : c.nodeName === 'B' || c.nodeName === 'STRONG' ? `**${w(c)}**` : c.nodeName === 'U' ? `[u]${w(c)}[/u]` : c.nodeName === 'I' || c.nodeName === 'EM' ? `[i]${w(c)}[/i]` : w(c)).join(''); return w(d); };
  const out = []; let n = 0;
  parts.forEach((p, pi) => {
    out.push(`# Phần ${pi + 1} · ${p.topic || (T[p.type] || {}).name || ''}`.trim());
    if (p.instr) out.push(plain(p.instr));
    if (p.passage) {
      out.push('[Đoạn văn]');
      const d = new DOMParser().parseFromString('<div>' + p.passage + '</div>', 'text/html').body.firstChild;
      [...d.children].forEach(el => out.push(tx(el.innerHTML)));
      if (!d.children.length) out.push(tx(p.passage));
      out.push('[/Đoạn văn]');
    }
    p.qs.forEach(q => {
      out.push(`${++n}. ${tx(q[0])}`);
      if (q[4] && q[4].w) { if (q[4].stem !== undefined && !/^\(\d+\)$/.test(plain(q[0]).trim())) out.push(`=> ${q[4].stem || ''} _______`); if (q[2].length) out.push('Đáp án: ' + q[2].join(' | ')); }
      else out.push(q[1].map((o, k) => `${k === q[2] ? '*' : ''}${L[k]}. ${tx(o)}`).join('   '));
      if (q[3]) out.push('Giải thích: ' + plain(q[3]));
    });
    out.push('');
  });
  return out.join('\n').trim();
}

/* ---------- giao diện ---------- */
const ICON = { up: '<i class="ic i-arrow-up"></i>', down: '<i class="ic i-arrow-down"></i>', del: '<i class="ic i-trash"></i>', dup: '<i class="ic i-copy"></i>' };
export function mount(root, init, { onChange, uploadAudio } = {}) {
  let state = init && init.length ? init : [];
  let cur = 0;
  const fire = () => { try { refreshInstr(); } catch (e) {} onChange && onChange(state); };
  const starts = () => { const s = []; let n = 0; state.forEach(p => { s.push(n + 1); n += QN(p); }); return s; };
  const curInstr = p => { if (p.auto === false) return p.instr; const i = state.indexOf(p), a = starts()[i]; return stdInstr(p, a, a + QN(p) - 1); };
  const refreshInstr = () => { const p = state[cur], ta = root.querySelector('textarea[data-f="instr"]'); if (p && ta && p.auto !== false && document.activeElement !== ta) ta.value = curInstr(p); };

  function partTabs() {
    const st = starts();
    return `<div class="bd-tabs">${state.map((p, i) => `<button type="button" class="chip ${i === cur ? 'on' : ''}" data-tab="${i}"><b>Phần ${i + 1}</b>${p.same ? ' ↳' : ''} · ${esc(T[p.type].name)} <small>(${p.qs.length ? `câu ${st[i]}–${st[i] + QN(p) - 1}` : 'chưa có câu'})</small></button>`).join('')}<button type="button" class="chip add" data-addpart>＋ Thêm phần</button></div>`;
  }
  let pickSel = 'cloze';
  const sampleBox = key => { const t = T[key]; return `<div class="smp"><div class="smp-h"><b>Dạng ${t.code}. ${esc(t.en)} <span style="font-weight:600;color:var(--mute)">– ${esc(t.vi)}</span></b>${t.passage ? '<span class="tag">Có đoạn văn</span>' : ''}${t.kind === 'write' || t.kind === 'boxwrite' ? '<span class="tag sun">Tự luận: học sinh gõ đáp án</span>' : ''}${t.kind === 'essay' ? '<span class="tag sun">Giáo viên chấm</span>' : ''}</div><p class="smp-i">${esc(stdInstr({ type: key, opt: key === 'syn' ? 'OPPOSITE' : key === 'ie-complete' ? 'notes' : '', list: ['', '', '', '', ''], nlist: key === 'il-map' ? 8 : 6, qs: /^il-(match|boxlist)$/.test(key) ? [1, 2, 3] : [1, 2, 3, 4, 5, 6] }, /^il-(match|boxlist|map)$/.test(key) ? 25 : 1, /^il-(match|boxlist|map)$/.test(key) ? 27 : 2))}</p>${SAMPLES[key] || ''}</div>`; };
  function picker() {
    return `<div class="bd-pick"><h3 style="margin:0 0 4px">Chọn dạng bài cho phần mới</h3><p class="faint" style="margin:0 0 12px">Bấm vào một dạng để xem <b>đề mẫu</b>, rồi bấm <b>Dùng dạng này</b>. Dạng có đoạn văn: màn hình chia đôi, bên trái đoạn văn, bên phải câu hỏi.</p>
      <div class="pick2"><div class="pick-list">${GROUPS.map(([g, gn]) => `<div class="pick-g">${gn}</div>` + MAIN.filter(t => t.group === g).map(t => `<button type="button" class="bd-type ${t.key === pickSel ? 'on' : ''}" data-pick="${t.key}"><b class="no">${t.code}</b>${nm2(t)}</button>`).join('')).join('')}</div>
      <div class="pick-prev"><div id="smpBox">${sampleBox(pickSel)}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn red" data-newtype="${pickSel}" id="smpUse">✓ Dùng dạng này</button>${state.length ? '<button type="button" class="btn" data-cancelpick>Huỷ</button>' : ''}</div></div></div></div>`;
  }


  const rt = (f, html, ph, attrs = '') => `<div class="rt" contenteditable="true" data-f="${f}" data-ph="${esc(ph)}" ${attrs}>${html || ''}</div>`;

  function qCard(p, q, qi, num) {
    const t = T[p.type], k = t.kind, nm = `ans-${cur}-${qi}`;
    const opts = () => `<div class="bd-opts ${q.opts.every(o => plain(o).length < 26) ? 'grid4' : ''}">${q.opts.map((o, oi) => `<div class="bd-opt ${q.ans === oi ? 'ok' : ''}"><label class="bd-radio" title="Chọn ${L[oi]} là đáp án đúng"><input type="radio" name="${nm}" data-ans="${oi}" ${q.ans === oi ? 'checked' : ''}><b>${L[oi]}.</b></label>${k === 'tf' ? `<span>${esc(o)}</span>` : rt(`opt-${oi}`, o, 'Phương án ' + L[oi], 'data-one')}</div>`).join('')}</div>
      ${k === 'mcq' || k === 'blank' || k === 'arrange' ? `<div class="bd-mini"><button type="button" data-optadd ${q.opts.length >= 4 ? 'disabled' : ''}>＋ phương án</button><button type="button" data-optdel ${q.opts.length <= 2 ? 'disabled' : ''}>− phương án</button><span class="faint">Bấm nút tròn để chọn đáp án đúng</span></div>` : ''}`;
    let body = '';
    const lb = labels(p);
    const selAns = () => `<div class="bd-sel"><span>Đáp án đúng:</span>${lb.map((l, li) => `<label class="bd-chip ${q.ans === li ? 'on' : ''}"><input type="radio" name="${nm}" data-ans="${li}" ${q.ans === li ? 'checked' : ''}>${l}</label>`).join('') || '<span class="faint">Nhập danh sách lựa chọn trước.</span>'}</div>`;
    if (k === 'multi') body = rt('text', q.text, 'Câu hỏi, ví dụ: Which TWO benefits does the writer mention?') + `<div class="bd-opts">${q.opts.map((o, oi) => `<div class="bd-opt ${(q.multi || []).includes(oi) ? 'ok' : ''}"><label class="bd-radio" title="Đánh dấu ${LETTERS[oi]} là đáp án đúng"><input type="checkbox" data-multi="${oi}" ${(q.multi || []).includes(oi) ? 'checked' : ''}><b>${LETTERS[oi]}.</b></label>${rt(`opt-${oi}`, o, 'Phương án ' + LETTERS[oi], 'data-one')}</div>`).join('')}</div><div class="bd-mini"><button type="button" data-optadd ${q.opts.length >= 9 ? 'disabled' : ''}>＋ phương án</button><button type="button" data-optdel ${q.opts.length <= 4 ? 'disabled' : ''}>− phương án</button><span class="faint">Tích đúng <b>${+p.pick || 2}</b> ô là ${+p.pick || 2} đáp án đúng.</span></div>`;
    if (k === 'fixed3') body = rt('text', q.text, 'Câu nhận định…') + `<div class="bd-sel">${q.opts.map((o, oi) => `<label class="bd-chip ${q.ans === oi ? 'on' : ''}"><input type="radio" name="${nm}" data-ans="${oi}" ${q.ans === oi ? 'checked' : ''}>${o}</label>`).join('')}</div>`;
    if (k === 'match') body = rt('text', q.text, p.type === 'il-map' ? 'Tên địa điểm, ví dụ: Ticket office' : p.type === 'il-match' ? 'Mục cần nối, ví dụ: Article on invasive lionfish' : p.type === 'ie-head' ? 'Paragraph A' : p.type === 'ie-info' ? 'a reference to a method that failed' : p.type === 'ie-end' ? 'Đầu câu, ví dụ: Researchers found that children who read daily' : 'Nhận định, ví dụ: Technology alone cannot solve the problem.') + selAns();
    if (k === 'boxmatch') body = `<div class="faint">Chỗ trống <b>(${num})</b> trong khung ${p.type === 'il-boxlist' ? esc(p.opt || 'flow-chart') : 'tóm tắt'}</div>` + selAns();
    if (k === 'boxwrite') body = `<div class="faint">Chỗ trống <b>(${num})</b> ${p.type === 'ie-diagram' ? 'trên sơ đồ' : 'trong khung ' + (p.opt || 'notes')}</div>`;
    if (k === 'essay') body = `<div class="bd-tb" style="margin-bottom:6px"><button type="button" data-img="text"><i class="ic i-image"></i> Chèn ảnh</button></div>` + rt('text', q.text, p.type === 'ie-w1' ? 'Đề bài Task 1, ví dụ: The chart below shows… Summarise the information by selecting and reporting the main features…' : 'Đề bài Task 2, ví dụ: Some people believe… Discuss both these views and give your own opinion.', 'data-essay') + `<div class="faint">Học sinh viết ít nhất <b>${+p.min || 150} từ</b>. Bài viết không tự chấm: giáo viên chấm band trong trang Kết quả.</div>`;
    if (k === 'mcq') body = rt('text', q.text, p.type === 'pron' || p.type === 'stress' ? '(Có thể để trống)' : 'Nội dung câu hỏi…') + opts();
    if (k === 'tf') body = rt('text', q.text, 'Câu nhận định…') + opts();
    if (k === 'blank') body = `<div class="faint">Chỗ trống <b>(${num})</b> trong đoạn văn</div>` + opts();
    if (k === 'arrange' && p.type === 'arrange') body = `<div class="faint">Các ý a – e của câu ${num} soạn ở khung <b>NGỮ LIỆU</b> bên trái.</div>` + opts();
    else if (k === 'arrange') body = `<textarea data-f="items" rows="${Math.max(3, q.text.split('\n').length)}" placeholder="Mỗi ý một dòng, ví dụ:&#10;a. Nam: Hi, Lan!&#10;b. Lan: Hello…">${esc(deent(q.text))}</textarea>` + opts();
    if (k === 'write' && (p.type === 'ie-short' || p.type === 'il-short')) body = rt('text', q.text, p.opt === 'sentences' ? 'Câu cần hoàn thành, ví dụ: The project was delayed because of ________.' : 'Câu hỏi, ví dụ: What material was used for the first bridges?');
    else if (k === 'write' && p.type === 'gapfill') body = rt('text', q.text, 'Câu có từ trong ngoặc, ví dụ: This is the most beautiful place that I (visit) ________.');
    else if (k === 'write') body = rt('text', q.text, p.type === 'reorder-words' ? 'in Britain/ the biggest/ London/ city/ is' : 'Câu gốc, ví dụ: Study hard, and you will pass the exam.')
      + `<div class="bd-row">${p.type === 'rewrite' && q.kw ? `<label>Từ gợi ý<input data-f="kw" value="${esc(q.kw)}" placeholder="FOR"></label>` : ''}<label style="flex:2">${p.type === 'rewrite' ? 'Bắt đầu bằng (→)' : 'Gợi ý đầu câu (⇒)'}<input data-f="stem" value="${esc(q.stem)}" placeholder="${p.type === 'rewrite' ? 'If you' : 'Có thể để trống'}"></label></div>`;
    if (k === 'write' || k === 'blank-write' || k === 'boxwrite') body += `${k === 'blank-write' ? `<div class="faint">Chỗ trống <b>(${num})</b> trong đoạn văn</div>` : ''}<label class="bd-ans">Đáp án đúng <small class="faint">(nhiều cách viết đúng: mỗi cách một dòng; chữ trong ngoặc như (that) là có hay không đều đúng)</small><textarea data-f="answers" rows="2" placeholder="${k === 'blank-write' ? 'which' : "We haven't decorated this room for five years."}">${esc(q.answers.join('\n'))}</textarea></label>`;
    const missing = k === 'essay' ? false : k === 'multi' ? (q.multi || []).length !== (+p.pick || 2) : (k === 'write' || k === 'blank-write' || k === 'boxwrite') ? !q.answers.filter(Boolean).length : q.ans == null;
    return `<div class="bd-q ${missing ? 'miss' : ''}" data-qi="${qi}"><div class="bd-qh"><b>Câu ${num}${k === 'multi' ? '–' + (num + (+p.pick || 2) - 1) : ''}</b>${missing ? '<span class="tag red">Chưa có đáp án</span>' : ''}${k === 'essay' ? '<span class="tag sun">Bài viết</span>' : ''}<span class="sp"></span>${/^(ie|il)-/.test(p.type) ? '' : LVUI(q)}<button type="button" data-qup title="Lên">${ICON.up}</button><button type="button" data-qdown title="Xuống">${ICON.down}</button><button type="button" data-qdup title="Nhân bản">${ICON.dup}</button><button type="button" data-qdel title="Xóa câu">${ICON.del}</button></div>${body}
      <details class="bd-exp" ${q.exp ? 'open' : ''}><summary>Lời giải (không bắt buộc)</summary><div class="bd-tb"><button type="button" data-xb title="In đậm (Ctrl+B)"><b>B</b></button></div><div class="rt exp" contenteditable="true" data-f="exp" data-ph="Giải thích vì sao chọn đáp án này. Enter = xuống dòng khi học sinh xem. Bôi đen chữ rồi bấm B để in đậm.">${expOut(q.exp)}</div></details></div>`;
  }
  // danh sách lựa chọn (headings, người, đuôi câu, từ) và khung tóm tắt / ghi chú / bảng / sơ đồ có chỗ trống
  function boxEditor(p, t) {
    let h = '';
    if (p.type === 'il-map') h += `<div class="bd-boxed bd-ed"><div class="bd-colh">ẢNH ${String(p.opt || 'map').toUpperCase()} CÓ ĐÁNH CHỮ CÁI A, B, C…</div><div class="bd-tb"><button type="button" data-img="box"><i class="ic i-image"></i> Chèn ảnh</button></div><div class="faint" style="font-size:12px">Chèn hoặc dán (Ctrl+V) ảnh bản đồ / sơ đồ đã đánh chữ cái. Có thể gõ thêm tiêu đề phía trên ảnh.</div><div class="rt ed boxed" contenteditable="true" data-f="mapimg" data-ph="Ảnh bản đồ…">${p.mapimg || ''}</div></div>`;
    if (BOXKIND(t.kind)) h += `<div class="bd-boxed bd-ed"><div class="bd-colh">${p.type === 'ie-diagram' ? 'SƠ ĐỒ (ẢNH) VÀ CHỖ TRỐNG' : 'KHUNG ' + (p.type === 'ie-sumlist' ? 'SUMMARY' : String(p.opt || 'notes').toUpperCase()) + ' CÓ CHỖ TRỐNG'}</div>
      <div class="bd-tb"><button type="button" data-cmd="bold"><b>B</b></button><button type="button" data-cmd="italic"><i>I</i></button><button type="button" data-cmd="underline"><u>U</u></button><button type="button" data-cmd="h3">Tiêu đề</button><button type="button" data-img="box"><i class="ic i-image"></i> Chèn ảnh</button><button type="button" data-cmd="blank" class="hl">＋ Chèn chỗ trống</button></div>
      <div class="faint" style="font-size:12px">${p.type === 'ie-diagram' ? 'Chèn ảnh sơ đồ đã đánh số, rồi bấm ＋ Chèn chỗ trống cho từng nhãn.' : 'Gõ hoặc dán ghi chú / bảng / tóm tắt từ Word; đặt con trỏ ở chỗ cần điền rồi bấm ＋ Chèn chỗ trống.'}</div>
      <div class="rt ed boxed" contenteditable="true" data-f="box" data-ph="Nội dung khung…">${numberBlanks(p.box, starts()[cur])}</div></div>`;
    if ((t.kind === 'match' || t.kind === 'boxmatch') && !NUMLAB(p.type)) { const lb = labels(p); h += `<div class="bd-boxed"><div class="bd-colh">${/^il-/.test(p.type) ? 'CÁC LỰA CHỌN TRONG KHUNG (BOX)' : p.type === 'ie-head' ? 'LIST OF HEADINGS' : p.type === 'ie-feat' ? 'DANH SÁCH NGƯỜI / MỤC' : p.type === 'ie-end' ? 'CÁC ĐUÔI CÂU' : 'DANH SÁCH TỪ'}</div>${/^il-/.test(p.type) ? `<div class="bd-row">${p.type === 'il-match' ? `<label style="flex:2">Câu dẫn (không bắt buộc)<input data-f="lead" value="${esc(p.lead || '')}" placeholder="What is the students' opinion of each of the following resources?"></label>` : ''}<label>Tiêu đề khung<input data-f="lt" value="${esc(p.lt || '')}" placeholder="${p.type === 'il-match' ? 'Opinions' : 'Có thể để trống'}"></label>${p.type === 'il-match' ? `<label>Tiêu đề các câu<input data-f="it" value="${esc(p.it || '')}" placeholder="Resources"></label>` : ''}</div>` : ''}<p class="faint" style="margin:0;font-size:12.5px">Mỗi dòng một lựa chọn, web tự đánh ${p.type === 'ie-head' ? 'i, ii, iii…' : 'A, B, C…'}. Có thể nhiều lựa chọn hơn số câu.</p><textarea data-f="list" rows="${Math.max(4, (p.list || []).length + 1)}" placeholder="${p.type === 'ie-head' ? 'The cost of the project&#10;An unexpected result&#10;Public reaction' : p.type === 'ie-feat' ? 'John Smith&#10;Maria Lopez&#10;Kenji Tanaka' : p.type === 'ie-end' ? 'were less likely to use social media.&#10;performed better in mathematics.' : 'Africa&#10;luxury&#10;Asia&#10;cheap'}">${esc((p.list || []).join('\n'))}</textarea><div class="faint" style="font-size:12.5px">${lb.length ? 'Nhãn: ' + lb.join(', ') : ''}</div></div>`; }
    return h;
  }
  function questions() {
    const p = state[cur], st = starts()[cur], t = T[p.type];
    return `${boxEditor(p, t)}${p.qs.map((q, qi) => qCard(p, q, qi, st + qi * W2(p))).join('')}${BOXKIND(t.kind) ? '' : '<button type="button" class="btn primary" data-qadd style="align-self:flex-start">＋ Thêm câu</button>'}${t.kind.startsWith('blank') || BOXKIND(t.kind) ? `<p class="faint" style="margin:0">Mỗi lần bấm "Chèn chỗ trống" trong ${BOXKIND(t.kind) ? 'khung ở trên' : 'đoạn văn'} sẽ tự thêm một câu.</p>` : ''}`;
  }
  function partView() {
    const p = state[cur], t = T[p.type];
    const head = `<div class="bd-ph"><b style="font-size:18px;color:var(--navy)">Phần ${cur + 1}</b><select data-settype title="Đổi dạng bài">${[...GROUPS, ['old', 'Dạng cũ']].map(([g, gn]) => { const xs = TYPES.filter(x => x.group === g && (x.no || x.key === p.type)); return xs.length ? `<optgroup label="${gn}">${xs.map(x => `<option value="${x.key}" ${x.key === p.type ? 'selected' : ''}>${x.no ? x.code + '. ' : ''}${esc(x.en)}${x.vi ? ' – ' + esc(x.vi) : ''}</option>`).join('')}</optgroup>` : ''; }).join('')}</select>${p.type === 'cloze' ? `<select data-setopt title="Loại văn bản">${[...new Set([...TEXT_KINDS, p.opt || 'advertisement'])].map(k => `<option ${k === (p.opt || 'advertisement') ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>` : ''}${p.type === 'syn' ? `<select data-setopt title="Đồng nghĩa hay trái nghĩa"><option value="CLOSEST" ${p.opt !== 'OPPOSITE' ? 'selected' : ''}>Đồng nghĩa (CLOSEST)</option><option value="OPPOSITE" ${p.opt === 'OPPOSITE' ? 'selected' : ''}>Trái nghĩa (OPPOSITE)</option></select>` : ''}${T[p.type].kind === 'multi' ? `<select data-setpick title="Số đáp án đúng"><option value="2" ${(+p.pick || 2) === 2 ? 'selected' : ''}>2 đáp án đúng (TWO)</option><option value="3" ${+p.pick === 3 ? 'selected' : ''}>3 đáp án đúng (THREE)</option></select>` : ''}${OPTS[p.type] ? `<select data-setopt title="Loại">${OPTS[p.type].map(k => `<option ${k === (p.opt || OPTS[p.type][0]) ? 'selected' : ''}>${k}</option>`).join('')}</select>` : ''}${p.type === 'ie-short' || p.type === 'il-short' ? `<select data-setopt title="Loại"><option value="questions" ${p.opt !== 'sentences' ? 'selected' : ''}>Trả lời câu hỏi</option><option value="sentences" ${p.opt === 'sentences' ? 'selected' : ''}>Hoàn thành câu</option></select>` : ''}${p.limit !== undefined && LIM(T[p.type]) && ['boxwrite', 'write'].includes(T[p.type].kind) ? `<select data-setlimit title="Giới hạn số từ">${LIMITS.map(k => `<option ${k === (p.limit || 'ONE WORD ONLY') ? 'selected' : ''}>${k}</option>`).join('')}</select>` : ''}${NUMLAB(p.type) ? `<label style="display:inline-flex;align-items:center;gap:6px;font-size:14px">${p.type === 'il-map' ? 'Số chữ cái trên ảnh' : 'Số đoạn'}<input type="number" min="2" max="12" data-setn value="${+p.nlist || 6}" style="width:64px;min-height:38px"></label>` : ''}${T[p.type].kind === 'essay' ? `<label style="display:inline-flex;align-items:center;gap:6px;font-size:14px">Tối thiểu<input type="number" min="50" max="600" step="10" data-setmin value="${+p.min || 150}" style="width:80px;min-height:38px"> từ</label>` : ''}${T[p.type].kind !== 'essay' ? `<label style="display:inline-flex;align-items:center;gap:6px;font-size:14px" title="Để trống: các câu trong đề bằng điểm nhau">Điểm/câu<input type="number" min="0" max="10" step="0.05" data-setpts value="${+p.pts > 0 ? p.pts : ''}" placeholder="tự động" style="width:92px;min-height:38px"></label>` : ''}${SAMPLES[p.type] ? '<button type="button" class="btn" data-sample style="min-height:38px;padding:0 12px;font-size:13.5px"><i class="ic i-eye"></i> Xem đề mẫu</button>' : ''}<span class="sp"></span><button type="button" class="btn" data-pup ${cur === 0 ? 'disabled' : ''}>↑ Lên</button><button type="button" class="btn" data-pdown ${cur === state.length - 1 ? 'disabled' : ''}>↓ Xuống</button><button type="button" class="btn" data-pdel style="border-color:var(--red);color:var(--red)">Xóa phần</button></div>
      <label class="field"><span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">Câu yêu cầu ${p.auto !== false ? '<span class="tag ok" style="font-size:11.5px">Chuẩn · tự điền số câu</span>' : '<span class="tag sun" style="font-size:11.5px">Đã sửa tay</span><button type="button" class="btn" data-stdinstr style="min-height:30px;padding:0 10px;font-size:13px"><i class="ic i-reset"></i> Dùng câu yêu cầu chuẩn</button>'}</span><textarea data-f="instr" rows="2">${esc(curInstr(p))}</textarea></label>`;
    const qcol = `<div class="bd-qcol"><div class="bd-colh">CÂU HỎI</div>${questions()}</div>`;
    if (p.type === 'arrange') return head + `<div class="bd-split"><div class="bd-pcol bd-arrcol"><div class="bd-colh">NGỮ LIỆU · CÁC Ý CẦN SẮP XẾP</div>${arrItems()}</div>${qcol}</div>`;
    if (t.listen) {
      const canL = cur > 0 && T[state[cur - 1].type].listen && T[state[cur - 1].type].group === t.group;
      const shareL = canL ? `<label class="bd-share"><input type="checkbox" data-same ${p.same ? 'checked' : ''}> Dùng chung bài nghe với phần trước <small class="faint">(${t.group === 'il' ? 'cùng một Part, nhiều dạng câu hỏi' : 'cùng một bài nghe'})</small></label>` : '';
      if (p.same && canL) { let j = cur - 1; while (j > 0 && state[j].same) j--; return head + shareL + `<div class="bd-split"><div class="bd-pcol"><div class="bd-colh">BÀI NGHE (DÙNG CHUNG VỚI PHẦN ${j + 1})</div><div class="faint" style="font-size:12.5px">Muốn đổi bài nghe, vào Phần ${j + 1}. Bỏ dấu tích ở trên nếu phần này có bài nghe riêng.</div>${audioPrev(state[j].audio)}</div>${qcol}</div>`; }
      return head + shareL + `<div class="bd-split"><div class="bd-pcol"><div class="bd-colh">BÀI NGHE (AUDIO)</div>${audioCol(p, t)}</div>${qcol}</div>`;
    }
    if (!t.passage) return head + qcol;
    const canShare = t.group === 'ir' && cur > 0 && T[state[cur - 1].type].group === 'ir';
    const shareBox = canShare ? `<label class="bd-share"><input type="checkbox" data-same ${p.same ? 'checked' : ''}> Dùng chung bài đọc với phần trước <small class="faint">(một bài đọc có nhiều dạng câu hỏi)</small></label>` : '';
    if (p.same && canShare) { let j = cur - 1; while (j > 0 && state[j].same) j--; return head + shareBox + `<div class="bd-split"><div class="bd-pcol"><div class="bd-colh">BÀI ĐỌC (DÙNG CHUNG VỚI PHẦN ${j + 1})</div><div class="faint" style="font-size:12.5px">Muốn sửa bài đọc, vào Phần ${j + 1}. Bỏ dấu tích ở trên nếu phần này có bài đọc riêng.</div><div class="rt passage shared">${state[j].passage || '<i class="faint">(Phần ' + (j + 1) + ' chưa có bài đọc)</i>'}</div></div>${qcol}</div>`; }
    return head + shareBox + `<div class="bd-split"><div class="bd-pcol"><div class="bd-colh">${t.group === 'ir' ? 'BÀI ĐỌC (READING PASSAGE)' : 'ĐOẠN VĂN (NGỮ LIỆU)'}</div>
      <div class="bd-tb"><button type="button" data-cmd="bold" title="In đậm (Ctrl+B)"><b>B</b></button><button type="button" data-cmd="italic" title="In nghiêng (Ctrl+I)"><i>I</i></button><button type="button" data-cmd="underline" title="Gạch chân (Ctrl+U)"><u>U</u></button><button type="button" data-cmd="h3">Tiêu đề</button><button type="button" data-cmd="p">Đoạn thường</button>${t.kind.startsWith('blank') ? '<button type="button" data-cmd="blank" class="hl">＋ Chèn chỗ trống</button>' : ''}</div>
      <div class="faint" style="font-size:12px">Web tự lùi đầu dòng và căn đều hai bên khi hiển thị cho học sinh.</div>
      <div class="rt passage" contenteditable="true" data-f="passage" data-ph="Dán hoặc gõ đoạn văn vào đây…${t.kind.startsWith('blank') ? ' Đặt con trỏ ở chỗ cần để trống rồi bấm ＋ Chèn chỗ trống.' : ''}">${numberBlanks(p.passage, starts()[cur])}</div></div>${qcol}</div>`;
  }
  const audioPrev = u => { const a = audioSrc(u); if (!a) return '<div class="faint" style="padding:10px;border:1.5px dashed var(--line);border-radius:10px;text-align:center">Chưa có bài nghe</div>'; return a.kind === 'file' ? `<audio controls preload="metadata" src="${esc(a.src)}" style="width:100%"></audio>` : `<iframe src="${esc(a.src)}" style="width:100%;height:${a.kind === 'yt' ? 200 : 90}px;border:0;border-radius:10px" allow="autoplay; encrypted-media" allowfullscreen></iframe>`; };
  const audioCol = (p, t) => { const a = audioSrc(p.audio); return `<div class="bd-aud">
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn primary" data-upaudio><i class="ic i-upload"></i> Tải file nghe lên (mp3)</button><span class="faint" style="font-size:13px">hoặc dán link Google Drive / YouTube / mp3:</span></div>
      <input data-f="audio" value="${esc(/^\/api\/audio\//.test(p.audio || '') ? '' : p.audio || '')}" placeholder="https://drive.google.com/file/d/…  hoặc  https://youtu.be/…" style="width:100%">
      <div data-audprev>${audioPrev(p.audio)}${/^\/api\/audio\//.test(p.audio || '') ? '<div class="faint" style="font-size:12.5px;margin-top:4px">✓ File đã tải lên web. <button type="button" class="linkbtn" data-rmaudio>Bỏ file này</button></div>' : ''}</div>
      ${a && a.kind !== 'file' ? '<div class="faint" style="font-size:12.5px">Link Drive / YouTube: học sinh tự bấm phát và có thể tua, web không giới hạn được số lần nghe. Muốn giới hạn số lần nghe, hãy tải file mp3 lên.</div>' : ''}
      <label style="display:flex;align-items:center;gap:8px;font-size:14px;flex-wrap:wrap"><span>Khi <b>thi thật</b>, học sinh được nghe</span><select data-setplays>${[[1, '1 lần' + (t.group === 'il' ? ' (chuẩn IELTS)' : '')], [2, '2 lần'], [3, '3 lần'], [0, 'không giới hạn']].map(([v, l]) => `<option value="${v}" ${(+p.plays || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="faint" style="font-size:12.5px">Khi thi thật học sinh không tua, không dừng được bài nghe. Luyện tập và Giảng dạy: nghe tự do.</div>
      <details ${plain(p.script).trim() ? 'open' : ''}><summary style="cursor:pointer;font-weight:700;color:var(--navy)">Lời thoại (transcript) · không bắt buộc</summary><div class="faint" style="font-size:12.5px;margin:4px 0">Học sinh chỉ thấy lời thoại khi xem lời giải sau khi nộp bài, hoặc khi giáo viên giảng dạy.</div><div class="rt passage" contenteditable="true" data-f="script" data-ph="Dán lời thoại bài nghe vào đây…">${p.script || ''}</div></details>
    </div>`; };
  const numberBlanks = (h, st) => { let k = 0; return (h || '').replace(/<span class="blk"><\/span>/g, () => `<span class="blk" contenteditable="false">(${st + k++})</span>`); };

  function render() {
    state.forEach(p => { if (T[p.type] && T[p.type].kind === 'arrange') p.qs.forEach(q => { const d = deent(q.text); if (d !== q.text) q.text = d; }); });   // dọn mã &#39; còn sót ở các ý sắp xếp
    if (!state.length) { root.innerHTML = `<div class="bd">${picker()}</div>`; return; }
    if (cur >= state.length) cur = state.length - 1;
    root.innerHTML = `<div class="bd">${partTabs()}<div class="bd-part">${partView()}</div><div class="bd-pickwrap hide">${picker()}</div></div>`;
  }
  function arrItems() {
    const p = state[cur], st = starts()[cur];
    return p.qs.map((q, qi) => `<div class="bd-arr" data-qi="${qi}"><b>Câu ${st + qi}</b><textarea data-f="items" rows="${Math.max(4, q.text.split('\n').length + 1)}" placeholder="Mỗi ý một dòng, ví dụ:&#10;a. Minh: Hi, Lan! How was the volunteer trip?&#10;b. Lan: Hello, Minh! It was wonderful!&#10;c. Minh: That sounds like a meaningful experience!&#10;(Lá thư: có thể thêm dòng Dear… ở đầu, Sincerely… ở cuối)">${esc(deent(q.text))}</textarea></div>`).join('') || '<p class="faint">Bấm ＋ Thêm câu ở khung bên phải.</p>';
  }
  const rerenderQs = keepBox => { const c = root.querySelector('.bd-qcol'); if (c) { const ed = keepBox && c.querySelector('.bd-boxed.bd-ed'); c.innerHTML = '<div class="bd-colh">CÂU HỎI</div>' + questions(); if (ed) c.querySelector('.bd-boxed.bd-ed').replaceWith(ed); } const ac = root.querySelector('.bd-arrcol'); if (ac) ac.innerHTML = '<div class="bd-colh">NGỮ LIỆU · CÁC Ý CẦN SẮP XẾP</div>' + arrItems(); root.querySelector('.bd-tabs').outerHTML = partTabs(); };
  const renumberPassage = () => { const st = starts()[cur]; root.querySelectorAll('.passage .blk, .boxed .blk').forEach((s, k) => { s.textContent = `(${st + k})`; s.setAttribute('contenteditable', 'false'); }); };
  const syncBlanks = () => {
    const p = state[cur], t = T[p.type]; if (!t.kind.startsWith('blank') && !BOXKIND(t.kind)) return;
    const b = ((p[SRC(t)] || '').match(/class="blk"/g) || []).length;
    if (b > p.qs.length) { while (p.qs.length < b) p.qs.push(newQ(t.kind, p.type)); rerenderQs(true); }
    if (BOXKIND(t.kind) && b < p.qs.length) { p.qs.length = b; rerenderQs(true); }
    renumberPassage();
  };

  // ---- sự kiện ----
  root.addEventListener('mousedown', e => { if (e.target.closest('[data-cmd],.bd-tb button')) e.preventDefault(); });
  root.addEventListener('click', async e => {
    const b = e.target.closest('button,[data-ans],[data-multi]'); if (!b) return;
    const p = state[cur], ds = b.dataset, qEl = b.closest('[data-qi]'), qi = qEl ? +qEl.dataset.qi : -1;
    if (ds.tab != null) { cur = +ds.tab; render(); return; }
    if (ds.lv && qi >= 0) { const q = p.qs[qi]; q.lv = q.lv === ds.lv ? '' : ds.lv; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.lv === q.lv)); fire(); return; }
    if (ds.upaudio != null) { if (!uploadAudio) return toast2('Chưa tải được: trang này chưa hỗ trợ tải file.'); const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*,.mp3,.m4a,.wav,.ogg';
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; if (f.size > 60 * 1024 * 1024) return toast2('File quá lớn (tối đa 60 MB).'); const pi = cur, old = b.textContent; b.disabled = true; b.textContent = 'Đang tải lên… 0%';
        try { const r = await uploadAudio(f, pc => { b.textContent = `Đang tải lên… ${pc}%`; }); state[pi].audio = r.url; if (cur === pi) render(); fire(); toast2('Đã tải file nghe lên.'); } catch (er) { toast2('Chưa tải được file nghe: ' + er.message); b.disabled = false; b.textContent = old; } }; inp.click(); return; }
    if (ds.rmaudio != null) { p.audio = ''; render(); fire(); return; }
    if (ds.stdinstr != null) { p.auto = true; render(); fire(); return; }
    if (ds.img) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; const host = ds.img === 'box' ? b.closest('.bd-ed').querySelector('.rt.ed') : b.closest('.bd-q').querySelector('[data-essay]');
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { const url = await shrink(f); host.focus(); document.execCommand('insertHTML', false, `<img src="${url}" alt="">`); host.dispatchEvent(new Event('input', { bubbles: true })); } catch (er) { toast2('Chưa chèn được ảnh: ' + er.message); } }; inp.click(); return; }
    if (ds.pick) { pickSel = ds.pick; const pk = b.closest('.bd-pick'); pk.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('on', x === b)); pk.querySelector('#smpBox').innerHTML = sampleBox(pickSel); pk.querySelector('#smpUse').dataset.newtype = pickSel; return; }
    if (ds.sample != null) { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="dialog" style="width:min(860px,100%);max-width:860px;max-height:86vh;overflow:auto">${sampleBox(p.type)}<button type="button" class="btn" data-x style="align-self:flex-end">Đóng</button></div>`; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('[data-x]')) m.remove(); }); return; }
    if (ds.addpart != null) { root.querySelector('.bd-pickwrap').classList.remove('hide'); root.querySelector('.bd-pickwrap').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (ds.cancelpick != null) { root.querySelector('.bd-pickwrap').classList.add('hide'); return; }
    if (ds.newtype) { const np = newPart(ds.newtype), last = state[state.length - 1]; if (last && ['ir', 'il'].includes(T[ds.newtype].group) && T[last.type].group === T[ds.newtype].group) np.same = true; state.push(np); cur = state.length - 1; render(); fire(); return; }
    if (ds.xb != null) { const ed = b.closest('details').querySelector('.rt.exp'); ed.focus(); document.execCommand('bold'); ed.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (ds.cmd) {
      const ed = (b.closest('.bd-ed') && b.closest('.bd-ed').querySelector('.rt.ed')) || root.querySelector('.passage'); if (document.activeElement !== ed && !ed.contains(document.getSelection().anchorNode)) ed.focus();
      if (ds.cmd === 'blank') {
        const sel = getSelection(); let r = sel.rangeCount ? sel.getRangeAt(0) : null;
        if (!r || !ed.contains(r.startContainer)) { r = document.createRange(); r.selectNodeContents(ed.lastElementChild || ed); r.collapse(false); }
        r.deleteContents();
        const sp = document.createElement('span'); sp.className = 'blk'; sp.contentEditable = 'false'; sp.textContent = '(?)';
        const after = document.createTextNode('\u00a0'); r.insertNode(after); r.insertNode(sp);
        const before = sp.previousSibling; if (!before || (before.nodeType === 3 && !/\s$/.test(before.textContent))) sp.before(document.createTextNode(' '));
        const nr = document.createRange(); nr.setStart(after, 1); nr.collapse(true); sel.removeAllRanges(); sel.addRange(nr);
      }
      else if (ds.cmd === 'h3' || ds.cmd === 'p') document.execCommand('formatBlock', false, ds.cmd);
      else document.execCommand(ds.cmd);
      ed.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    if (ds.pup != null || ds.pdown != null) { const j = cur + (ds.pup != null ? -1 : 1); [state[cur], state[j]] = [state[j], state[cur]]; cur = j; render(); fire(); return; }
    if (ds.pdel != null) { if (!(await ask(`Xóa Phần ${cur + 1}?`, { message: `Phần này có ${p.qs.length} câu hỏi. Xóa rồi không khôi phục được.`, danger: true, ok: 'Xóa phần' }))) return; state.splice(cur, 1); cur = Math.max(0, cur - 1); render(); fire(); return; }
    if (ds.qadd != null) { p.qs.push(newQ(T[p.type].kind)); if (T[p.type].kind.startsWith('blank')) toast2('Nhớ chèn thêm chỗ trống trong đoạn văn cho câu mới.'); rerenderQs(); fire(); root.querySelector('.bd-q:last-of-type')?.scrollIntoView({ block: 'nearest' }); return; }
    if (qi < 0) return;
    const q = p.qs[qi];
    if (ds.multi != null && qi >= 0) { const qq = p.qs[qi], v = +ds.multi; qq.multi = qq.multi || []; const kk = +p.pick || 2; if (b.checked) { if (qq.multi.length >= kk) { b.checked = false; toast2(`Chỉ chọn ${kk} đáp án.`); return; } qq.multi.push(v); } else qq.multi = qq.multi.filter(x => x !== v); b.closest('.bd-opt').classList.toggle('ok', b.checked); b.closest('.bd-q').classList.toggle('miss', qq.multi.length !== kk); fire(); return; }
    if (ds.ans != null && b.closest('.bd-sel')) { const qq = p.qs[qi]; qq.ans = +ds.ans; b.closest('.bd-sel').querySelectorAll('.bd-chip').forEach((l, k) => l.classList.toggle('on', +l.querySelector('input').dataset.ans === qq.ans)); const el = b.closest('.bd-q'); el.classList.remove('miss'); el.querySelector('.tag.red')?.remove(); fire(); return; }
    if (ds.ans != null) { q.ans = +ds.ans; b.closest('.bd-q').querySelectorAll('.bd-opt').forEach((l, k) => l.classList.toggle('ok', k === q.ans)); const qq = b.closest('.bd-q'); qq.classList.remove('miss'); qq.querySelector('.tag.red')?.remove(); fire(); return; }
    if (ds.optadd != null && T[p.type].kind === 'multi' && q.opts.length < 9) { q.opts.push(''); rerenderQs(); refreshInstr(); fire(); return; }
    if (ds.optdel != null && T[p.type].kind === 'multi' && q.opts.length > 4) { q.opts.pop(); q.multi = (q.multi || []).filter(x => x < q.opts.length); rerenderQs(); refreshInstr(); fire(); return; }
    if (ds.optadd != null && q.opts.length < 4) { q.opts.push(''); rerenderQs(); fire(); return; }
    if (ds.optdel != null && q.opts.length > 2) { q.opts.pop(); if (q.ans >= q.opts.length) q.ans = null; rerenderQs(); fire(); return; }
    if (ds.qup != null && qi > 0) { [p.qs[qi - 1], p.qs[qi]] = [p.qs[qi], p.qs[qi - 1]]; rerenderQs(); fire(); return; }
    if (ds.qdown != null && qi < p.qs.length - 1) { [p.qs[qi + 1], p.qs[qi]] = [p.qs[qi], p.qs[qi + 1]]; rerenderQs(); fire(); return; }
    if (ds.qdup != null) { p.qs.splice(qi + 1, 0, JSON.parse(JSON.stringify(q))); rerenderQs(); fire(); return; }
    if (ds.qdel != null) { if (!(await ask(`Xóa câu ${starts()[cur] + qi}?`, { danger: true, ok: 'Xóa câu' }))) return; p.qs.splice(qi, 1); rerenderQs(); renumberPassage(); fire(); return; }
  });
  root.addEventListener('change', async e => {
    const so = e.target.closest('[data-setopt]'); if (so) { state[cur].opt = so.value; if (OPTS[state[cur].type]) render(); refreshInstr(); fire(); return; }
    const sp = e.target.closest('[data-setpick]'); if (sp) { const p = state[cur]; p.pick = +sp.value; p.qs.forEach(q => { if (q.opts.length < p.pick + 3) while (q.opts.length < (p.pick === 3 ? 7 : 5)) q.opts.push(''); if ((q.multi || []).length > p.pick) q.multi = q.multi.slice(0, p.pick); }); render(); fire(); return; }
    const spl = e.target.closest('[data-setplays]'); if (spl) { state[cur].plays = +spl.value; fire(); return; }
    const sl = e.target.closest('[data-setlimit]'); if (sl) { state[cur].limit = sl.value; refreshInstr(); fire(); return; }
    const sn = e.target.closest('[data-setn]'); if (sn) { state[cur].nlist = Math.max(2, Math.min(12, +sn.value || 6)); rerenderQs(); refreshInstr(); fire(); return; }
    const sa = e.target.closest('[data-same]'); if (sa) { state[cur].same = sa.checked; if (!sa.checked) state[cur].passage = state[cur].passage || ''; render(); fire(); return; }
    const spt = e.target.closest('[data-setpts]'); if (spt) { const v = Math.round((+spt.value || 0) * 100) / 100; state[cur].pts = v > 0 ? v : ''; fire(); return; }
    const sm = e.target.closest('[data-setmin]'); if (sm) { state[cur].min = +sm.value || 150; rerenderQs(); fire(); return; }
    const s = e.target.closest('[data-settype]'); if (!s) return;
    const p = state[cur], from = T[p.type], to = T[s.value];
    if (from.kind !== to.kind && p.qs.length && !(await ask('Đổi dạng bài?', { message: 'Cách nhập câu hỏi sẽ thay đổi. Nội dung câu hỏi được giữ lại nếu phù hợp.', ok: 'Đổi dạng bài', icon: 'warn' }))) { s.value = p.type; return; }
    p.auto = true; const np = newPart(s.value); p.opt = np.opt; if (!p.list || !p.list.length) p.list = np.list; p.nlist = p.nlist || np.nlist; p.limit = p.limit || np.limit; p.min = np.min || p.min; p.box = p.box || ''; p.plays = p.plays ?? np.plays; if (p.plays === '' && np.plays !== '') p.plays = np.plays; p.audio = p.audio || ''; p.script = p.script || ''; p.mapimg = p.mapimg || ''; if (s.value === 'il-map' && !p.nlist) p.nlist = 8; if (T[s.value].kind === 'multi') p.pick = p.pick || 2;
    if (BOXKIND(to.kind) && !BOXKIND(from.kind)) p.qs = [];
    if (from.kind !== to.kind) p.qs.forEach(q => {   // arrange lưu chữ thường (mỗi ý một dòng); các dạng khác lưu HTML
      if (to.kind === 'arrange') q.text = unesc(String(q.text || '').replace(/<br\s*\/?>/gi, '\n'));
      else if (from.kind === 'arrange') q.text = String(q.text || '').split('\n').map(l => esc(l.trim())).filter(Boolean).join('<br>');
    });
    p.qs.forEach(q => { if (to.kind === 'fixed3') { q.opts = FIXED[s.value]; if (q.ans > 2) q.ans = null; } else if (to.kind === 'multi') { while (q.opts.length < 5) q.opts.push(''); q.multi = q.multi || []; } else if (to.kind === 'match' || to.kind === 'boxmatch') q.opts = []; if (to.kind === 'tf') { q.opts = ['True', 'False']; if (q.ans > 1) q.ans = null; } else if ((to.kind === 'mcq' || to.kind.startsWith('blank') || to.kind === 'arrange') && !q.opts.length) q.opts = ['', '', '', '']; });
    if (!to.passage) p.passage = '';
    p.type = s.value; render(); fire();
  });
  root.addEventListener('input', e => {
    const el = e.target.closest('[data-f]'); if (!el) return;
    const p = state[cur], f = el.dataset.f, qEl = el.closest('[data-qi]'), q = qEl ? p.qs[+qEl.dataset.qi] : null;
    if (f === 'instr') { p.instr = el.value; if (p.auto !== false) { p.auto = false; const tg = el.closest('label').querySelector('.tag'); if (tg) { tg.className = 'tag sun'; tg.textContent = 'Đã sửa tay'; } } }
    else if (f === 'passage') { p.passage = clean(el.innerHTML, true); syncBlanks(); }
    else if (f === 'box') { p.box = clean(el.innerHTML, true); syncBlanks(); }
    else if (f === 'mapimg') p.mapimg = clean(el.innerHTML, true);
    else if (f === 'script') p.script = clean(el.innerHTML, true);
    else if (f === 'audio') { p.audio = el.value.trim(); clearTimeout(audT); audT = setTimeout(() => { const pv = root.querySelector('[data-audprev]'); if (pv) pv.innerHTML = audioPrev(p.audio) + (p.audio && !audioSrc(p.audio) ? '<div class="faint" style="color:var(--red)">Link chưa đúng. Dán link Google Drive, YouTube hoặc link file mp3 (https://…).</div>' : ''); }, 600); }
    else if (f === 'lead' || f === 'lt' || f === 'it') { p[f] = el.value; refreshInstr(); }
    else if (f === 'list') { p.list = el.value.split('\n').map(x => x.trim()); while (p.list.length && !p.list[p.list.length - 1]) p.list.pop(); const lb = labels(p); el.parentElement.querySelector('.faint:last-child').textContent = lb.length ? 'Nhãn: ' + lb.join(', ') : ''; p.qs.forEach(q => { if (q.ans != null && q.ans >= lb.length) q.ans = null; }); clearTimeout(listT); listT = setTimeout(() => { const qc = root.querySelector('.bd-qcol'); const keep = document.activeElement; rerenderQs(true); if (keep && keep.dataset.f === 'list') { const ta = root.querySelector('textarea[data-f="list"]'); if (ta && ta !== keep) { ta.value = keep.value; ta.focus(); ta.setSelectionRange(keep.selectionStart, keep.selectionEnd); } } refreshInstr(); }, 700); }
    else if (f === 'text') q.text = clean(el.innerHTML, el.hasAttribute('data-essay'));
    else if (f.startsWith('opt-')) q.opts[+f.slice(4)] = clean(el.innerHTML);
    else if (f === 'items') q.text = el.value;
    else if (f === 'kw') q.kw = el.value.trim().toUpperCase();
    else if (f === 'stem') q.stem = el.value;
    else if (f === 'exp') q.exp = rtText(el);
    else if (f === 'answers') { q.answers = el.value.split('\n').map(x => x.trim()).filter(Boolean); qEl.classList.toggle('miss', !q.answers.length); }
    fire();
  });
  // ô một dòng: Enter không xuống dòng; dán từ Word: giữ in đậm, nghiêng, gạch chân
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-one]')) e.preventDefault(); if ((e.ctrlKey || e.metaKey) && /^[biu]$/i.test(e.key) && e.target.closest('.rt')) { e.preventDefault(); document.execCommand({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()]); e.target.dispatchEvent(new Event('input', { bubbles: true })); } });
  root.addEventListener('paste', e => {
    const el = e.target.closest('.rt'); if (!el) return;
    e.preventDefault();
    const img = [...(e.clipboardData.files || [])].find(f => /^image\//.test(f.type));
    if (img && !el.classList.contains('passage')) { shrink(img, el.classList.contains('boxed') || el.hasAttribute('data-essay') ? 1400 : 900).then(u => { document.execCommand('insertHTML', false, `<img src="${u}" alt="">`); el.dispatchEvent(new Event('input', { bubbles: true })); }, er => toast2('Chưa dán được ảnh: ' + er.message)); return; }
    const html = e.clipboardData.getData('text/html'), txt = e.clipboardData.getData('text/plain');
    const block = el.classList.contains('passage') || el.classList.contains('boxed') || el.hasAttribute('data-essay');
    let ins = html ? clean(html, block) : block ? txt.split(/\r?\n/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('') : esc(txt).replace(/\r?\n/g, el.hasAttribute('data-one') ? ' ' : '<br>');
    if (el.hasAttribute('data-one')) ins = ins.replace(/<br>/g, ' ');
    if (block && el.dataset.f !== 'script' && el.dataset.f !== 'mapimg') ins = blankify(ins).replace(/<span class="blk"><\/span>/g, '<span class="blk" contenteditable="false">(?)</span>');
    document.execCommand('insertHTML', false, ins);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  let listT = null, audT = null;
  // thu nhỏ ảnh (tối đa 1400px, JPEG/WebP) để lưu gọn trong đề
  const shrink = (f, MX = 1400) => new Promise((ok, no) => { if (!/^image\//.test(f.type)) return no(new Error('không phải file ảnh')); const im = new Image(); im.onload = () => { const k = Math.min(1, MX / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); let u = c.toDataURL('image/webp', 0.82); if (!/^data:image\/webp/.test(u)) u = c.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(im.src); if (u.length > 900000) return no(new Error('ảnh quá lớn, hãy cắt nhỏ ảnh')); ok(u); }; im.onerror = () => no(new Error('không đọc được ảnh')); im.src = URL.createObjectURL(f); });
  const toast2 = m => { const t = document.getElementById('toast') || document.querySelector('.toast'); if (window.__toast) window.__toast(m); else if (t) { t.textContent = m; } };

  // thanh B I U nổi phía trên ô đang soạn (câu hỏi, phương án)
  const fl = document.createElement('div'); fl.className = 'bd-float hide';
  fl.innerHTML = '<button type="button" data-fx="bold" title="In đậm (Ctrl+B)"><b>B</b></button><button type="button" data-fx="italic" title="In nghiêng (Ctrl+I)"><i>I</i></button><button type="button" data-fx="underline" title="Gạch chân (Ctrl+U)"><u>U</u></button><button type="button" data-fx="img" title="Chèn ảnh. Cũng có thể dán ảnh bằng Ctrl+V"><i class="ic i-image"></i></button>';
  document.body.appendChild(fl);
  let flFor = null;
  fl.addEventListener('mousedown', e => e.preventDefault());
  fl.addEventListener('click', e => { const b = e.target.closest('[data-fx]'); if (!b || !flFor) return; if (b.dataset.fx === 'img') { const host = flFor, inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { const u = await shrink(f, 900); host.focus(); document.execCommand('insertHTML', false, `<img src="${u}" alt="">`); host.dispatchEvent(new Event('input', { bubbles: true })); } catch (er) { toast2('Chưa chèn được ảnh: ' + er.message); } }; inp.click(); return; } document.execCommand(b.dataset.fx); flFor.dispatchEvent(new Event('input', { bubbles: true })); });
  root.addEventListener('focusin', e => { const el = e.target.closest('.rt'); if (!el || el.classList.contains('passage')) return; flFor = el; const r = el.getBoundingClientRect(); fl.classList.remove('hide'); fl.style.top = (scrollY + r.top - 40) + 'px'; fl.style.left = (scrollX + r.right - 120) + 'px'; });
  root.addEventListener('focusout', e => { setTimeout(() => { if (!root.contains(document.activeElement) || !document.activeElement.closest('.rt') || document.activeElement.classList.contains('passage')) { fl.classList.add('hide'); flFor = null; } }, 100); });

  render();
  return {
    get: () => state,
    set: (s, keepTab) => { state = s; if (!keepTab) cur = 0; render(); },
    focusPart: i => { cur = i; render(); const h = root.querySelector('.bd-qh, .bd-head, .bd-split, [data-f=instr]') || root; h.scrollIntoView({ behavior: 'smooth', block: 'center' }); (root.querySelector('[data-f=instr]') || h).classList.add('bd-flash'); setTimeout(() => root.querySelectorAll('.bd-flash').forEach(x => x.classList.remove('bd-flash')), 2200); },
    focusQ: (pi, qi) => { cur = pi; render(); const el = root.querySelector(`.bd-q[data-qi="${qi}"], .bd-arr[data-qi="${qi}"]`) || root.querySelectorAll('.bd-q')[qi]; if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('bd-flash'); setTimeout(() => el.classList.remove('bd-flash'), 2200); } },
  };
}

/* ---------- gom câu hỏi gửi AI (viết lời giải / soát đáp án) ---------- */
export function aiBatches(state) {
  const out = []; let n = 0;
  state.forEach((p, pi) => {
    const t = T[p.type], start = n + 1; n += QN(p);
    if (!t || t.kind === 'essay') return;
    let base = p; if (p.same) { let j = pi; while (j > 0 && state[j].same) j--; base = state[j]; }
    const lb = labels(p), ctx = [plain(base.passage || ''), plain(base.script || ''), plain(p.box || ''), (p.list || []).length ? 'Box: ' + p.list.map((x, i) => `${lb[i]} ${x}`).join('; ') : ''].filter(x => x.trim()).join('\n\n');
    const items = [];
    p.qs.forEach((q, qi) => {
      const num = start + qi * W2(p), k = t.kind, txt = plain(q.text).trim() || `(${num})`;
      let it = null;
      if (k === 'multi') { if ((q.multi || []).length) it = { kind: 'choose ' + (+p.pick || 2), text: txt, opts: q.opts.map(plain), key: [...q.multi].sort().map(i => LETTERS[i]).join(', ') }; }
      else if (k === 'match' || k === 'boxmatch') { if (q.ans != null) it = { kind: 'matching', text: txt, opts: NUMLAB(p.type) ? [] : (p.list || []).map(String), labels: lb, key: lb[q.ans] }; }
      else if (k === 'write' || k === 'blank-write' || k === 'boxwrite') { if (q.answers.length) it = { kind: 'written answer', text: txt + (q.stem ? ` → ${q.stem} ___` : '') + (q.kw ? ` (keyword: ${q.kw})` : ''), opts: [], key: q.answers.join(' / ') }; }
      else if (k === 'fixed3') { if (q.ans != null) it = { kind: 'statement', text: txt, opts: [], key: q.opts[q.ans] }; }
      else if (q.ans != null) it = { kind: k === 'arrange' ? 'arrangement' : 'multiple choice', text: k === 'arrange' ? q.text : txt, opts: q.opts.map(plain), key: LETTERS[q.ans] };
      if (it) items.push({ n: num, qi, exp: q.exp || '', ...it });
    });
    for (let i = 0; i < items.length; i += 25) out.push({ pi, part: pi + 1, instr: p.auto !== false ? stdInstr(p, start, start + QN(p) - 1) : plain(p.instr), context: ctx.slice(0, 9000), listening: !!t.listen, items: items.slice(i, i + 25) });
  });
  return out;
}

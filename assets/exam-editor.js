// Khung xem trước + hướng dẫn cách viết đề, dùng chung cho Tạo đề (giáo viên).
import { parseExam } from './exam-parse.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const SAMPLE = `# Phần 1 · Ngữ pháp
Choose the best answer (A, B, C or D) to complete each sentence.
1. The new bridge _______ by local workers last year.
A. built
*B. was built
C. is built
D. has built
Giải thích: "last year" → quá khứ đơn; cây cầu "được xây" → bị động **was built**.
2. If it _______ tomorrow, we will stay at home.
A. rains   B. will rain   C. rained   D. raining
Đáp án: A
Giải thích: Câu điều kiện loại 1: If + hiện tại đơn.

# Phần 2 · Đọc điền
Read the passage and choose the best answer for each numbered blank.
[Đoạn văn]
Tet holiday
Tet is the most important festival in Viet Nam. Before Tet, people clean and (3) _______ their houses. Children (4) _______ lucky money from their grandparents.
[/Đoạn văn]
3. (3)
A. decorate  B. decoration  C. decorative  D. decorated
4. (4)
A. give  B. receive  C. send  D. spend

ĐÁP ÁN: 3A 4B`;

export const HELP = `<b style="color:var(--navy)">Cách viết đề</b>
<ul style="margin:0;padding-left:18px;color:var(--mute);font-size:14px;line-height:1.6">
<li>Mỗi câu bắt đầu bằng số: <b>1.</b> hoặc <b>Câu 1:</b></li>
<li>Phương án <b>A. B. C. D.</b> mỗi dòng một phương án hoặc cùng một dòng.</li>
<li>Đáp án đúng: dấu <b>*</b> trước phương án (<b>*B.</b>), dòng <b>Đáp án: B</b>, hoặc bảng <b>ĐÁP ÁN: 1B 2C 3A…</b> ở cuối đề.</li>
<li>Lời giải (không bắt buộc): dòng <b>Giải thích: …</b></li>
<li>Mở phần mới: dòng bắt đầu bằng <b>#</b>, ví dụ <b># Phần 2 · Đọc hiểu</b>. Dòng tiếp theo là hướng dẫn của phần.</li>
<li>Ngữ liệu đọc: đặt giữa <b>[Đoạn văn]</b> và <b>[/Đoạn văn]</b>. Dòng đầu ngắn thành tiêu đề.</li>
<li>Ô trống trong đoạn văn: đặt câu hỏi là <b>(6)</b>, <b>(7)</b>…</li>
<li>In đậm: <b>**chữ**</b>.</li></ul>`;

/** Gắn xem trước trực tiếp: textarea → khung pv. Trả về hàm preview() trả kết quả phân tích. */
export function bindPreview(ta, pv) {
  const preview = () => {
    const src = ta.value;
    if (!src.trim()) { pv.innerHTML = HELP; return null; }
    const r = parseExam(src);
    pv.innerHTML = `<b style="color:${r.errors.length ? 'var(--red)' : 'var(--ok)'}">${r.errors.length ? '⚠ Cần sửa ' + r.errors.length + ' lỗi' : '✓ Đề hợp lệ'}: ${r.total} câu, ${r.parts.length} phần</b>${r.errors.length ? `<ul style="margin:0;padding-left:18px;color:var(--red);font-size:14px">${r.errors.slice(0, 12).map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
     <div style="max-height:560px;overflow:auto;font-size:14px;display:flex;flex-direction:column;gap:10px">${r.parts.map(p => `<div><b>${esc(p.name)}</b>${p.instr ? `<div class="faint"><i>${p.instr}</i></div>` : ''}${p.passage ? `<div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:6px 10px;margin:4px 0;max-height:140px;overflow:auto">${p.passage}</div>` : ''}${p.qs.map(q => `<div style="margin-top:6px">${q[0]}<br>${q[1].map((o, k) => `<span style="margin-right:12px;${k === q[2] ? 'color:var(--ok);font-weight:700' : ''}">${'ABCD'[k]}. ${o}</span>`).join('')}${q[3] ? `<div class="faint" style="font-size:13px">💡 ${q[3]}</div>` : ''}</div>`).join('')}</div>`).join('')}</div>
     <details><summary class="faint" style="cursor:pointer">Xem cách viết đề</summary>${HELP}</details>`;
    return r;
  };
  let tm; ta.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(preview, 300); });
  preview();
  return preview;
}

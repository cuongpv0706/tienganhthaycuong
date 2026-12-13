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
<li>Đáp án đúng: <b>bấm vào phương án đúng ở khung xem trước</b>, hoặc viết dấu <b>*</b> trước phương án (<b>*B.</b>), dòng <b>Đáp án: B</b>, bảng <b>ĐÁP ÁN: 1B 2C 3A…</b> ở cuối đề. File Word: bôi vàng phương án đúng.</li>
<li>Lời giải (không bắt buộc): dòng <b>Giải thích: …</b></li>
<li>Mở phần mới: dòng bắt đầu bằng <b>#</b>, ví dụ <b># Phần 2 · Đọc hiểu</b>. Dòng tiếp theo là hướng dẫn của phần.</li>
<li>Ngữ liệu đọc: đặt giữa <b>[Đoạn văn]</b> và <b>[/Đoạn văn]</b>. Dòng đầu ngắn thành tiêu đề.</li>
<li>Ô trống trong đoạn văn: đặt câu hỏi là <b>(6)</b>, <b>(7)</b>…</li>
<li>In đậm: <b>**chữ**</b>. In nghiêng: <b>[i]chữ[/i]</b>. Gạch chân: <b>[u]chữ[/u]</b>.</li>
<li><b>Câu tự luận</b> (viết lại câu, sắp xếp từ): câu không có phương án A–D. Dòng <b>=&gt; We haven't …</b> là phần gợi ý đầu câu. Đáp án: dòng <b>Đáp án: câu đúng</b> (nhiều cách đúng ngăn bằng <b>|</b>), hoặc nhập ở khung xem trước.</li></ul>`;

/** Đặt đáp án câu thứ qi (tính từ 0) là phương án k: sửa dấu * trong văn bản đề. */
export function setAnswer(src, qi, k) {
  let r = parseExam(src); const locs = r.locs[qi]; if (!locs || !locs[k]) return src;
  const lines = src.split('\n');
  // bỏ dấu * cũ của câu này (xử lý từ phải sang trái để vị trí không lệch)
  [...locs].filter(Boolean).sort((a, b) => b.line - a.line || b.at - a.at).forEach(({ line, at }) => {
    const l = lines[line]; let j = at - 1; while (j >= 0 && l[j] === ' ') j--;
    if (j >= 0 && l[j] === '*') lines[line] = l.slice(0, j) + l.slice(j + 1);
  });
  r = parseExam(lines.join('\n'));
  const t = r.locs[qi][k], l = lines[t.line];
  lines[t.line] = l.slice(0, t.at) + '*' + l.slice(t.at);
  return lines.join('\n');
}

/** Ghi đáp án câu tự luận thứ qi: thay các dòng "Đáp án:" cũ bằng một dòng mới. */
export function setWriteAnswer(src, qi, text) {
  const r = parseExam(src), e = r.ends[qi]; if (!e) return src;
  const lines = src.split('\n'); let end = e.end;
  [...e.ansLines].sort((a, b) => b - a).forEach(li => { lines.splice(li, 1); if (li <= end) end--; });
  if (text.trim()) lines.splice(end + 1, 0, 'Đáp án: ' + text.trim());
  return lines.join('\n');
}

/** Gắn xem trước trực tiếp: textarea → khung pv. Bấm vào phương án trong khung để chọn đáp án đúng.
 *  Trả về hàm preview() trả kết quả phân tích. */
export function bindPreview(ta, pv) {
  const preview = () => {
    const src = ta.value;
    if (!src.trim()) { pv.innerHTML = HELP; return null; }
    const r = parseExam(src), miss = new Set(r.missing), other = r.errors.filter(e => !/chưa có đáp án/.test(e));
    let qi = -1;
    pv.innerHTML = `<b style="color:${r.errors.length ? 'var(--red)' : 'var(--ok)'}">${r.errors.length ? '<i class="ic i-alert"></i> Cần sửa' : '✓ Đề hợp lệ'}: ${r.total} câu, ${r.parts.length} phần</b>
     ${miss.size ? `<div style="background:var(--pink);border:1px solid #F5B8BB;border-radius:10px;padding:8px 12px;font-size:14px;color:var(--red-d)"><b>${miss.size} câu chưa có đáp án.</b> Bấm vào phương án đúng của từng câu ở dưới (câu viền đỏ) để chọn.</div>` : ''}
     ${other.length ? `<ul style="margin:0;padding-left:18px;color:var(--red);font-size:14px">${other.slice(0, 10).map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : ''}
     <div class="pvq" style="max-height:600px;overflow:auto;font-size:14px;display:flex;flex-direction:column;gap:10px">${r.parts.map(p => `<div><b>${esc(p.name)}</b>${p.instr ? `<div class="faint"><i>${p.instr}</i></div>` : ''}${p.passage ? `<div style="background:#fff;border:1px solid var(--line);border-radius:8px;padding:6px 10px;margin:4px 0;max-height:140px;overflow:auto">${p.passage}</div>` : ''}${p.qs.map(q => { qi++; const m = miss.has(qi); const box = `margin-top:6px;padding:6px 8px;border-radius:8px;${m ? 'border:2px solid var(--red);background:#fff' : 'border:2px solid transparent'}`;
       if (q[4] && q[4].w) return `<div style="${box}"><b style="color:var(--navy)">Câu ${qi + 1}.</b> <span class="tag" style="font-size:12px">Tự luận</span> ${q[0]}${q[4].stem ? `<div>⇒ ${esc(q[4].stem)} …</div>` : ''}<label style="display:flex;flex-direction:column;gap:2px;margin-top:4px;font-size:13px;color:var(--mute)">Đáp án (nhiều cách viết đúng thì ngăn bằng dấu |)<input data-wq="${qi}" value="${esc(q[2].join(' | '))}" placeholder="Nhập câu trả lời đúng…" style="min-height:36px;padding:0 10px;border:1px solid ${m ? 'var(--red)' : 'var(--line)'};border-radius:8px;font:inherit;font-size:14px;color:var(--ink)"></label>${q[3] ? `<div class="faint" style="font-size:13px"><i class="ic i-lightbulb"></i> ${q[3]}</div>` : ''}</div>`;
       return `<div style="${box}"><b style="color:var(--navy)">Câu ${qi + 1}.</b> ${q[0]}<div style="display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:4px">${q[1].map((o, k) => `<button type="button" data-q="${qi}" data-k="${k}" title="Bấm để chọn làm đáp án đúng" style="border:1px solid ${!m && k === q[2] ? 'var(--ok)' : 'var(--line)'};background:${!m && k === q[2] ? 'var(--okbg)' : '#fff'};color:${!m && k === q[2] ? 'var(--ok)' : 'inherit'};font-weight:${!m && k === q[2] ? 700 : 400};border-radius:8px;padding:3px 8px;font:inherit;font-size:14px;cursor:pointer;text-align:left">${'ABCD'[k]}. ${o}</button>`).join('')}</div>${q[3] ? `<div class="faint" style="font-size:13px"><i class="ic i-lightbulb"></i> ${q[3]}</div>` : ''}</div>`; }).join('')}</div>`).join('')}</div>
     <details><summary class="faint" style="cursor:pointer">Xem cách viết đề</summary>${HELP}</details>`;
    return r;
  };
  pv.addEventListener('change', e => {
    const inp = e.target.closest('[data-wq]'); if (!inp) return;
    const box = pv.querySelector('.pvq'), top = box ? box.scrollTop : 0;
    ta.value = setWriteAnswer(ta.value, +inp.dataset.wq, inp.value);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    preview(); const nb = pv.querySelector('.pvq'); if (nb) nb.scrollTop = top;
  });
  pv.addEventListener('click', e => {
    const b = e.target.closest('[data-q][data-k]'); if (!b) return;
    const box = pv.querySelector('.pvq'), top = box ? box.scrollTop : 0;
    ta.value = setAnswer(ta.value, +b.dataset.q, +b.dataset.k);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    preview(); const nb = pv.querySelector('.pvq'); if (nb) nb.scrollTop = top;
  });
  let tm; ta.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(preview, 300); });
  preview();
  return preview;
}

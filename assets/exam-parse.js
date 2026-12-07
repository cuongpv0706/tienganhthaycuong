// Chuyển đề dạng văn bản (dán từ Word) thành dữ liệu đề cho trang Làm bài.
//
// Cách viết đề:
//   # Phần 1 · Ngữ pháp                 ← bắt đầu một phần (không bắt buộc)
//   Choose the best answer ...          ← dòng hướng dẫn của phần
//   [Đoạn văn]                          ← ngữ liệu (không bắt buộc)
//   Community gardens                   ← dòng đầu ngắn → thành tiêu đề
//   In many cities ...
//   [/Đoạn văn]
//   1. Câu hỏi ...                      ← câu hỏi bắt đầu bằng số
//   A. ...  B. ...  C. ...  D. ...      ← phương án (mỗi dòng một phương án hoặc cùng một dòng)
//   *B. ...                             ← dấu * trước phương án đúng, HOẶC dòng "Đáp án: B"
//   Giải thích: ...                     ← lời giải (không bắt buộc)
//   ĐÁP ÁN: 1B 2C 3A ...                ← hoặc bảng đáp án ở cuối đề
// Viết **chữ đậm** để in đậm.

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const L = 'ABCD';

export function parseExam(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/ /g, ' ').trim());
  const parts = [], errors = [], key = {};
  let part = null, q = null, inPass = false, pass = [];
  const newPart = name => { part = { name: name || `Phần ${parts.length + 1}`, topic: '', instr: '', passage: '', qs: [] }; part.topic = part.name.replace(/^Phần\s*\d+\s*[·:.\-–]\s*/i, '') || part.name; parts.push(part); q = null; };
  const ensurePart = () => { if (!part) newPart(''); };
  const addOpt = (letter, txt, star) => { if (!q) return; const i = L.indexOf(letter.toUpperCase()); q.opts[i] = txt.trim(); if (star) q.ans = i; };

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l) { if (inPass) pass.push(''); continue; }
    if (/^\[\s*đoạn văn\s*\]$/i.test(l)) { ensurePart(); inPass = true; pass = []; continue; }
    if (/^\[\s*\/\s*đoạn văn\s*\]$/i.test(l)) {
      inPass = false;
      const paras = pass.join('\n').split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean);
      let html = '';
      if (paras.length > 1 && paras[0].length < 80 && !/[.!?]$/.test(paras[0])) html += `<h3>${rich(paras.shift())}</h3>`;
      part.passage = html + paras.map(p => `<p>${rich(p)}</p>`).join('');
      continue;
    }
    if (inPass) { pass.push(l); continue; }
    let m;
    if ((m = l.match(/^ĐÁP ÁN\s*[:：]?\s*(.*)$/i)) && !/^đáp án\s*[:：]\s*[A-D]\s*$/i.test(l)) {
      // bảng đáp án: "1B 2-C 3.A" (có thể kéo dài nhiều dòng)
      let rest = m[1]; let j = i + 1; while (j < lines.length && /^(\d+\s*[.\-:)]?\s*[A-D]\b[\s,;]*)+$/i.test(lines[j])) rest += ' ' + lines[j++]; i = j - 1;
      for (const k of rest.matchAll(/(\d+)\s*[.\-:)]?\s*([A-D])\b/gi)) key[+k[1]] = L.indexOf(k[2].toUpperCase());
      continue;
    }
    if ((m = l.match(/^#\s*(.+)$/))) { newPart(m[1].trim()); continue; }
    if ((m = l.match(/^(?:câu\s*)?(\d+)\s*[.):]\s*(.*)$/i))) {
      ensurePart(); q = { no: +m[1], text: m[2], opts: [], ans: null, exp: '' }; part.qs.push(q); continue;
    }
    if ((m = l.match(/^đáp án\s*[:：]\s*([A-D])\b/i))) { if (q) q.ans = L.indexOf(m[1].toUpperCase()); continue; }
    if ((m = l.match(/^(?:giải thích|lời giải|explanation)\s*[:：]\s*(.*)$/i))) { if (q) q.exp = (q.exp ? q.exp + ' ' : '') + m[1]; continue; }
    // phương án: có thể nhiều phương án trên một dòng
    if (q && /^\*?\s*[A-D]\s*[.)]\s+/i.test(l)) {
      const segs = l.split(/(?=(?:^|\s)\*?\s*[A-D]\s*[.)]\s+)/i).map(s => s.trim()).filter(Boolean);
      for (const sgm of segs) { const mm = sgm.match(/^(\*?)\s*([A-D])\s*[.)]\s+(.*)$/i); if (mm) addOpt(mm[2], mm[3], !!mm[1]); }
      continue;
    }
    if (q && !q.opts.length) { q.text += ' ' + l; continue; }               // câu hỏi dài nhiều dòng
    if (q && q.exp) { q.exp += ' ' + l; continue; }                          // lời giải nhiều dòng
    ensurePart();
    if (!part.qs.length) part.instr = part.instr ? part.instr + ' ' + l : l;  // hướng dẫn
    else errors.push(`Dòng ${i + 1} không hiểu được: "${l.slice(0, 60)}"`);
  }

  let total = 0;
  const out = parts.filter(p => p.qs.length).map(p => ({
    name: p.name, topic: p.topic, instr: rich(p.instr), passage: p.passage,
    qs: p.qs.map(x => {
      total++;
      if (x.ans == null && key[x.no] != null) x.ans = key[x.no];
      const opts = x.opts.filter(o => o != null);
      if (opts.length < 2) errors.push(`Câu ${x.no}: cần ít nhất 2 phương án A, B…`);
      if (x.ans == null) errors.push(`Câu ${x.no}: chưa có đáp án (thêm dấu * hoặc dòng "Đáp án: B").`);
      else if (x.ans >= opts.length) errors.push(`Câu ${x.no}: đáp án ${L[x.ans]} không có trong các phương án.`);
      const text = x.text.trim() || `(${x.no})`;
      return [rich(text), opts.map(rich), x.ans ?? 0, rich(x.exp)];
    })
  }));
  if (!total) errors.push('Chưa tìm thấy câu hỏi nào. Mỗi câu bắt đầu bằng số, ví dụ "1. …".');
  return { parts: out, total, errors };
}

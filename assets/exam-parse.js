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
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[u\](.+?)\[\/u\]/gi, '<u>$1</u>');
const L = 'ABCD';
const INSTR = /^(?:read|mark|choose|circle|select|write|complete|listen|look at|match|rewrite|fill|put|give|find|đọc|chọn|khoanh|viết)\b/i;

const isHead = x => x.length < 120 && (!/[.!?:]$/.test(x) && x.length < 80 || !/\p{Ll}/u.test(x));
const passHtml = paras => { let html = ''; paras = paras.slice(); if (paras.length > 1 && isHead(paras[0])) html += `<h3>${rich(paras.shift())}</h3>`; return html + paras.map(x => /^\((?:adapted|source|theo|nguồn)/i.test(x) ? `<p style="text-align:right"><i>${rich(x)}</i></p>` : `<p>${rich(x)}</p>`).join(''); };

export function parseExam(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/ /g, ' ').trim());
  const parts = [], errors = [], key = {};
  let part = null, q = null, inPass = false, pass = [];
  const newPart = name => { part = { name: name || `Phần ${parts.length + 1}`, topic: '', instr: '', passage: '', auto: [], qs: [] }; part.topic = part.name.replace(/^Phần\s*\d+\s*[·:.\-–]\s*/i, '') || part.name; parts.push(part); q = null; };
  const ensurePart = () => { if (!part) newPart(''); };
  const OPT = /^\*?\s*[A-D]\s*[.)]\s+/;
  const optLine = l => { for (const sgm of l.split(/(?=(?:^|\s)\*?\s*[A-D]\s*[.)]\s+)/).map(s => s.trim()).filter(Boolean)) { const mm = sgm.match(/^(\*?)\s*([A-D])\s*[.)]\s+(.*)$/); if (mm) addOpt(mm[2], mm[3], !!mm[1]); } };
  const addOpt = (letter, txt, star) => { if (!q) return; const i = L.indexOf(letter.toUpperCase()); q.opts[i] = txt.trim(); if (star) { if (q.starred && q.ans !== i) q.multi = true; q.ans = i; q.starred = true; } };

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l) { if (inPass) pass.push(''); continue; }
    if (/^\[\s*đoạn văn\s*\]$/i.test(l)) { ensurePart(); inPass = true; pass = []; continue; }
    if (/^\[\s*\/\s*đoạn văn\s*\]$/i.test(l)) {
      inPass = false;
      part.passage = passHtml(pass.join('\n').split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean));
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
    if ((m = l.match(/^(?:câu|question|q)?\s*(\d+)\s*[.):]\s*(.*)$/i))) {
      ensurePart(); q = { no: +m[1], text: m[2], opts: [], ans: null, exp: '' }; part.qs.push(q);
      if (OPT.test(m[2])) { q.text = ''; optLine(m[2]); }                       // "Question 6. A. … B. …" trên cùng dòng
      continue;
    }
    if ((m = l.match(/^đáp án\s*[:：]\s*([A-D])\b/i))) { if (q) q.ans = L.indexOf(m[1].toUpperCase()); continue; }
    if ((m = l.match(/^(?:giải thích|lời giải|hướng dẫn giải|explanation)\s*[:：.]?\s*(.*)$/i))) { if (q) { q.exp = (q.exp ? q.exp + ' ' : '') + m[1]; q.inExp = true; } continue; }
    if (INSTR.test(l) && part && part.qs.length) { newPart(''); part.instr = l; continue; }   // hướng dẫn mới → phần mới
    // phương án: có thể nhiều phương án trên một dòng
    if (q && OPT.test(l)) { optLine(l); continue; }
    if (q && !q.opts.length) { q.text += '\n' + l; continue; }              // câu hỏi nhiều dòng (vd. câu sắp xếp a–e)
    if (q && (q.exp || q.inExp)) { q.exp = (q.exp ? q.exp + ' ' : '') + l; continue; }   // lời giải nhiều dòng
    ensurePart();
    if (!part.qs.length) { if (!part.instr) part.instr = l; else part.auto.push(l); }   // hướng dẫn, rồi đoạn văn
    else if (q && q.opts.length >= 2) { newPart(''); part.instr = l; }                  // hướng dẫn mới sau câu hỏi → phần mới
    else errors.push(`Dòng ${i + 1} không hiểu được: "${l.slice(0, 60)}"`);
  }

  let total = 0;
  parts.forEach(p => {
    if (p.passage || !p.auto.length) return;
    if (p.auto.length === 1 && p.auto[0].length < 160) { p.instr += ' ' + p.auto[0]; return; }  // hướng dẫn 2 dòng
    p.passage = passHtml(p.auto);
  });
  const out = parts.filter(p => p.qs.length).map(p => ({
    name: p.name, topic: p.topic, instr: rich(p.instr), passage: p.passage,
    qs: p.qs.map(x => {
      total++;
      if (x.ans == null && key[x.no] != null) x.ans = key[x.no];
      const opts = x.opts.filter(o => o != null);
      if (opts.length < 2) errors.push(`Câu ${x.no}: cần ít nhất 2 phương án A, B…`);
      if (x.ans == null) errors.push(`Câu ${x.no}: chưa có đáp án (thêm dấu * hoặc dòng "Đáp án: B").`);
      else if (x.multi) errors.push(`Câu ${x.no}: có nhiều phương án được đánh dấu đúng, kiểm tra lại.`);
      else if (x.ans >= opts.length) errors.push(`Câu ${x.no}: đáp án ${L[x.ans]} không có trong các phương án.`);
      const text = x.text.trim() || `(${x.no})`;
      return [rich(text).replace(/\n/g, '<br>'), opts.map(rich), x.ans ?? 0, rich(x.exp)];
    })
  }));
  if (!total) errors.push('Chưa tìm thấy câu hỏi nào. Mỗi câu bắt đầu bằng số, ví dụ "1. …".');
  return { parts: out, total, errors };
}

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
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[u\](.+?)\[\/u\]/gi, '<u>$1</u>').replace(/\[i\](.+?)\[\/i\]/gi, '<i>$1</i>');
const L = 'ABCD';
/** Lời giải: giữ nguyên từng dòng như file gốc, in đậm nhãn đầu dòng ("Tên kiến thức:", "Đáp án đúng:"…), chừa dòng trống trước mục chính. */
const GAP = /^(?:nghĩa của|đáp án đúng|kiến thức cần nhớ)/i;
const expText = t => String(t || '').split('\n').map(x => x.trim()).filter(Boolean).map((x, i) => {
  x = x.replace(/\*\*/g, '').replace(/^([^:.\/(]{2,30}):(?=\s|$)/, '**$1:**');
  return (i && GAP.test(x.replace(/^\*\*/, '')) ? '\n' : '') + x;
}).join('\n');
const INSTR = /^(?:read|mark|choose|circle|select|write|complete|listen|look at|match|rewrite|rearrange|reorder|combine|finish|transform|fill|put|give|find|use the|đọc|chọn|khoanh|viết|sắp xếp|hoàn thành)\b/i;

const isHead = x => x.length < 120 && (!/[.!?:]$/.test(x) && x.length < 80 || !/\p{Ll}/u.test(x));
const passHtml = paras => { let html = ''; paras = paras.slice(); if (paras.length > 1 && isHead(paras[0])) html += `<h3>${rich(paras.shift())}</h3>`; return html + paras.map(x => /^\((?:adapted|source|theo|nguồn)/i.test(x) ? `<p style="text-align:right"><i>${rich(x)}</i></p>` : `<p>${rich(x)}</p>`).join(''); };

export function parseExam(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/ /g, ' ').trim());
  const parts = [], errors = [], key = {};
  let part = null, q = null, inPass = false, pass = [];
  const back = () => { if (q && q.end === undefined) return; if (q && q.prev !== undefined) q.end = q.prev; };
  const newPart = name => { back(); part = { name: name || `Phần ${parts.length + 1}`, topic: '', instr: '', passage: '', auto: [], qs: [] }; part.topic = part.name.replace(/^Phần\s*\d+\s*[·:.\-–]\s*/i, '') || part.name; parts.push(part); q = null; };
  const ensurePart = () => { if (!part) newPart(''); };
  const OPT = /^\*?\s*[A-D]\s*[.)]\s*(?=\S)/;
  // ghi lại vị trí chữ cái phương án trong dòng để trang soạn đề bấm chọn đáp án
  const optLine = (l, li, base = 0) => {
    // "D.A" (không có dấu cách) cũng được; chữ cái phải theo thứ tự A→B→C→D để không nhầm "7 A.M."
    let want = -1;
    // thiếu dấu chấm ("C nervous") chỉ chấp nhận khi không phải phương án đầu và cách phương án trước ≥ 2 dấu cách/tab
    const ms = [...l.matchAll(/(^|\s)(\*?)\s*([A-D])(?:\s*[.)]\s*(?=\S)|\s+(?=\S))/g)].filter(m => {
      const k = L.indexOf(m[3]), punct = /[.)]/.test(m[0]);
      if (!punct && (want < 1 || l.slice(0, m.index + m[1].length).match(/\s*$/)[0].length + m[0].slice(m[1].length).match(/^\**\s*/)[0].replace(/\*/g, '').length < 2)) return false;
      if (want === -1 || k === want || (punct && k > want)) { want = k + 1; return true; } return false;   // bỏ sót một chữ (ảnh mờ) vẫn giữ đúng vị trí
    });
    ms.forEach((m, k) => {
      const end = k + 1 < ms.length ? ms[k + 1].index : l.length;
      const at = base + m.index + m[0].indexOf(m[3], m[1].length + m[2].length);
      addOpt(m[3], l.slice(m.index + m[0].length, end), !!m[2], { line: li, at });
    });
  };
  const addOpt = (letter, txt, star, loc) => { if (!q) return; const i = L.indexOf(letter.toUpperCase()); q.opts[i] = txt.trim(); (q.locs = q.locs || [])[i] = loc; if (star) { if (q.starred && q.ans !== i) q.multi = true; q.ans = i; q.starred = true; } };

  let keyMode = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (q && l) { q.prev = q.end; q.end = i; }
    if (!l) { if (inPass) pass.push(''); continue; }
    if (/^\[\s*đoạn văn\s*\]$/i.test(l)) { ensurePart(); inPass = true; pass = []; continue; }
    if (/^\[\s*\/\s*đoạn văn\s*\]$/i.test(l)) {
      inPass = false;
      part.passage = passHtml(pass.join('\n').split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean));
      continue;
    }
    if (inPass) { pass.push(l); continue; }
    let m;
    if (keyMode && (m = l.match(/^(?:câu|question)?\s*(\d+)\s*[.):\-]\s*(.+)$/i))) {     // dòng trong bảng đáp án cuối đề
      if (/^[A-D]$/.test(m[2].trim())) key[+m[1]] = L.indexOf(m[2].trim()); else (key['w' + m[1]] = key['w' + m[1]] || []).push(...m[2].split('|').map(x => x.trim()).filter(Boolean));
      continue;
    }
    if (/^(?:ĐÁP ÁN|KEY|ANSWER KEY|HƯỚNG DẪN CHẤM)\s*[:：]?\s*$/i.test(l) && !keyMode) { back(); keyMode = true; q = null; continue; }
    if ((m = l.match(/^ĐÁP ÁN\s*[:：]?\s*(.*)$/i)) && /^(\d+\s*[.\-:)]?\s*[A-D]\b[\s,;]*)+$/i.test(m[1])) {
      // bảng đáp án: "1B 2-C 3.A" (có thể kéo dài nhiều dòng)
      let rest = m[1]; let j = i + 1; while (j < lines.length && /^(\d+\s*[.\-:)]?\s*[A-D]\b[\s,;]*)+$/i.test(lines[j])) rest += ' ' + lines[j++]; i = j - 1;
      for (const k of rest.matchAll(/(\d+)\s*[.\-:)]?\s*([A-D])\b/gi)) key[+k[1]] = L.indexOf(k[2].toUpperCase());
      continue;
    }
    if ((m = l.match(/^#\s*(.+)$/))) { newPart(m[1].trim()); continue; }
    if ((m = l.match(/^(?:câu|question|q)?\s*(\d+)\s*[.):]\s*(.*)$/i)) && !(q && q.inExp && !/^(?:câu|question)/i.test(l) && +m[1] !== q.no + 1)) {   // trong lời giải, "1. …" chỉ là ý nhỏ nếu không phải số câu kế tiếp
      back(); ensurePart(); q = { no: +m[1], text: m[2], opts: [], ans: null, exp: '', end: i }; part.qs.push(q);
      if (OPT.test(m[2])) { q.text = ''; optLine(m[2], i, l.length - m[2].length); }                       // "Question 6. A. … B. …" trên cùng dòng
      continue;
    }
    if ((m = l.match(/^(?:=>|⇒|→|->|➔|➜)\s*(.*)$/)) && q && !q.opts.length) { q.stem = m[1].replace(/[_.…\s]{3,}$|[_…]+$/, '').trim(); q.stemLine = i; continue; }
    if ((m = l.match(/^đáp án\s*[:：]\s*(.+)$/i)) && q) {
      if (q.opts.length) { const k = m[1].trim().match(/^([A-D])\b/); if (k && !q.starred) q.ans = L.indexOf(k[1]); }
      else { (q.wans = q.wans || []).push(...m[1].split('|').map(x => x.trim()).filter(Boolean)); (q.ansLines = q.ansLines || []).push(i); }
      continue;
    }
    if ((m = l.match(/^(?:giải thích|lời giải|hướng dẫn giải|explanation)\s*[:：.]?\s*(.*)$/i)) && !(q && q.inExp && m[1])) { if (q) { if (m[1]) q.exp = (q.exp ? q.exp + '\n' : '') + m[1]; else q.expBlock = true; q.inExp = true; } continue; }
    if (q && q.expBlock) {   // TOÀN BỘ nội dung sau chữ "Lời giải" là lời giải: không đọc lại thành phương án hay hướng dẫn phần mới
      const ok = l.match(/^đáp án đúng\s*[:：]\s*([A-D])\b/i);
      if (ok) q.expAns = L.indexOf(ok[1].toUpperCase());
      if (!(INSTR.test(l) && /\b(letter|answer sheet|following|passage)\b/i.test(l) && l.length > 50 && part && part.qs.length)) { q.exp += (q.exp ? '\n' : '') + l; continue; }
    }
    if (/^D[ẠA]NG\s+\d+\b/i.test(l)) { if (!part || part.qs.length || part.instr || part.passage) newPart(''); q = null; inPass = false; continue; }   // tiêu đề "DẠNG 1: …" → phần mới, không đưa vào đề
    // dòng ngắn như "Write back soon." / "Yours faithfully" nằm trong thân thư của câu sắp xếp: không phải hướng dẫn phần mới
    const inStem = q && !q.opts.length && !q.inExp && !q.exp && l.length < 50 && !/\b(?:following|sentences?|passage|texts?|questions?|letter|each|correct|best|words?|blanks?|gaps?|answers?|forms?|verbs?|brackets|exchange|dialogues?|conversations?|advertisement|leaflet|notice|paragraphs?|rewrite|rearrange|reorder|combine|complete|match|đọc|chọn|khoanh|hoàn thành|sắp xếp)\b/i.test(l);
    if (INSTR.test(l) && !inStem && part && part.qs.length) { newPart(''); part.instr = l; continue; }   // hướng dẫn mới → phần mới
    // phương án: có thể nhiều phương án trên một dòng
    if (q && OPT.test(l)) { optLine(l, i); continue; }
    if (q && !q.opts.length) { q.text += '\n' + l; continue; }              // câu hỏi nhiều dòng (vd. câu sắp xếp a–e)
    if (q && (q.exp || q.inExp)) { q.exp = (q.exp ? q.exp + '\n' : '') + l; continue; }   // lời giải nhiều dòng
    ensurePart();
    if (!part.qs.length) { if (!part.instr) part.instr = l; else part.auto.push(l); }   // hướng dẫn, rồi đoạn văn
    else if (q && q.opts.length >= 2) { newPart(''); part.instr = l; }                  // hướng dẫn mới sau câu hỏi → phần mới
    else errors.push(`Dòng ${i + 1} không hiểu được: "${l.slice(0, 60)}"`);
  }

  let total = 0; const locs = [], missing = [], ends = [];
  parts.forEach(p => {
    if (p.passage || !p.auto.length) return;
    if (p.auto.length === 1 && p.auto[0].length < 160) { p.instr += ' ' + p.auto[0]; return; }  // hướng dẫn 2 dòng
    p.passage = passHtml(p.auto);
  });
  const out = parts.filter(p => p.qs.length).map(p => ({
    name: p.name, topic: p.topic, instr: rich(p.instr), passage: p.passage,
    qs: p.qs.map(x => {
      total++;
      ends.push({ end: Math.max(x.end ?? 0, x.stemLine ?? 0), ansLines: x.ansLines || [] });
      const opts = Array.from({ length: x.opts.length }, (_, k) => x.opts[k] ?? '');
      if (!opts.length) {                                  // câu tự luận (viết lại câu, sắp xếp từ…)
        const wans = x.wans || key['w' + x.no] || [];
        locs.push([]);
        if (!wans.length) { missing.push(total - 1); errors.push(`Câu ${x.no} (tự luận): chưa có đáp án.`); }
        return [rich(x.text.trim()).replace(/\n/g, '<br>'), [], wans, rich(expText(x.exp)).replace(/\n/g, '<br>'), { w: 1, stem: x.stem || '' }];
      }
      if (x.ans == null && key[x.no] != null) x.ans = key[x.no];
      if (x.expAns != null) { if (x.ans == null) x.ans = x.expAns; else if (x.ans !== x.expAns) errors.push(`Câu ${x.no}: đáp án tô màu (${L[x.ans]}) khác dòng "Đáp án đúng" (${L[x.expAns]}), kiểm tra lại.`); }
      if (opts.length < 2) errors.push(`Câu ${x.no}: cần ít nhất 2 phương án A, B…`);
      locs.push(x.locs || []);
      if (x.ans == null) { missing.push(total - 1); errors.push(`Câu ${x.no}: chưa có đáp án.`); }
      else if (x.multi) errors.push(`Câu ${x.no}: có nhiều phương án được đánh dấu đúng, kiểm tra lại.`);
      else if (x.ans >= opts.length) errors.push(`Câu ${x.no}: đáp án ${L[x.ans]} không có trong các phương án.`);
      const text = x.text.trim() || `(${x.no})`;
      return [rich(text).replace(/\n/g, '<br>'), opts.map(rich), x.ans ?? null, rich(expText(x.exp)).replace(/\n/g, '<br>')];
    })
  }));
  if (!total) errors.push('Chưa tìm thấy câu hỏi nào. Mỗi câu bắt đầu bằng số, ví dụ "1. …".');
  return { parts: out, total, errors, locs, missing, ends };
}

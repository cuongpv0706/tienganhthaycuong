// Xuất đề đang soạn ra Word (.docx): mọi dạng bài (phổ thông, IELTS Reading / Listening / Writing) kèm trang đáp án.
// Ảnh trong đề chưa đưa được vào Word: chỗ có ảnh ghi "[Hình ảnh]" để thầy cô dán ảnh vào sau.
import { buildDocx, html } from './docx-write.js';

const L = 'ABCDEFGHIJ';
const plain = h => new DOMParser().parseFromString('<div>' + (h || '') + '</div>', 'text/html').body.textContent;
const img2txt = h => String(h || '').replace(/<img[^>]*>/gi, ' [Hình ảnh] ');
const BODY = 9638;

// HTML khối (đoạn văn, khung ghi chú, bảng, danh sách) → khối Word
function blocksOf(h, { indent = 0 } = {}) {
  const out = [], d = new DOMParser().parseFromString('<div>' + img2txt(h) + '</div>', 'text/html').body.firstChild;
  const inline = [];
  const flush = () => { if (inline.length) { out.push({ p: html(inline.join('')), indent, after: 60, align: 'both' }); inline.length = 0; } };
  for (const el of d.childNodes) {
    if (el.nodeType === 3) { if (el.textContent.trim()) inline.push(el.textContent); continue; }
    if (el.nodeType !== 1) continue;
    const tg = el.tagName;
    if (tg === 'TABLE') { flush(); const rows = [...el.querySelectorAll('tr')].map(tr => [...tr.children].map(td => td.textContent.trim())); if (rows.length) { const nc = Math.max(...rows.map(r => r.length)); out.push({ table: rows.map(r => [...r, ...Array(nc - r.length).fill('')]), widths: Array(nc).fill(Math.floor(BODY / nc)), size: 11 }); } continue; }
    if (el.classList && el.classList.contains('mlist')) { flush(); const t = el.querySelector(':scope>b'); if (t && t.textContent.trim()) out.push({ p: [{ t: t.textContent.trim(), b: true }], align: 'center', before: 60, after: 20 }); el.querySelectorAll(':scope>div').forEach(r => { const [a, b] = r.children; out.push({ p: [{ t: (a ? a.textContent : '') + '\t', b: true }, ...html(b ? b.innerHTML : '')], tabs: [indent + 567], indent: indent + 284, after: 10 }); }); continue; }
    if (tg === 'H3' || tg === 'H2') { flush(); out.push({ p: [{ t: el.textContent, b: true }], align: 'center', after: 40, keep: true }); continue; }
    if (tg === 'P' || tg === 'DIV') { flush(); out.push({ p: html(el.innerHTML), indent, after: 60, align: 'both' }); continue; }
    inline.push(el.outerHTML);
  }
  flush();
  return out;
}
function optionBlocks(opts, labels, hi) {
  const H = k => hi && hi.includes(k), lab = k => ({ t: (labels ? labels[k] : L[k]) + '. ', b: true, hl: H(k) }), len = Math.max(0, ...opts.map(o => plain(o).length));
  if (len <= 22 && opts.length <= 4) return [{ p: opts.flatMap((o, k) => [...(k ? [{ t: '\t' }] : []), lab(k), ...html(img2txt(o)).map(r => H(k) ? { ...r, hl: true, b: true } : r)]), tabs: [1, 2, 3].map(k => Math.round(BODY / 4 * k) + 284), indent: 284, after: 40 }];
  return opts.map((o, k) => ({ p: [lab(k), ...html(img2txt(o)).map(r => H(k) ? { ...r, hl: true, b: true } : r)], indent: 284, after: 30, align: 'both' }));
}

/** parts (định dạng đề của web) → Blob .docx. head.key === false: chỉ đề thi; còn lại: kèm trang đáp án và lời giải. */
export function docxExam(parts, head = {}) {
  const B = [], key = [], hiOf = a => head.key === false ? null : Array.isArray(a) ? a : a == null ? [] : [a];
  if (head.school) head.school.split('\n').filter(Boolean).forEach(l => B.push({ p: [{ t: l, b: true }], align: 'center', after: 0 }));
  B.push({ p: [{ t: head.title || 'ĐỀ KIỂM TRA', b: true, size: 14 }], align: 'center', after: 0 });
  if (head.minutes) B.push({ p: [{ t: `Thời gian làm bài: ${head.minutes} phút`, i: true }], align: 'center', after: 120 });
  B.push({ p: [{ t: 'Họ và tên: ......................................................  Lớp: ..............' }], after: 200 });
  if (head.notice) B.push({ p: [{ t: 'Tài liệu miễn phí từ tienganhthaycuong.vn (GV: Phạm Việt Cường). Nghiêm cấm bán lại, thu phí hay đăng bán trên các sàn/nhóm tài liệu.', i: true, size: 9, color: '7A7A7A' }], align: 'center', after: 120 });
  let n = 0;
  parts.forEach(p => {
    const lis = /^(il|pl)-/.test(p.type || '') || p.audio, ie = /^(ie|il)-/.test(p.type || '');
    const first = n + 1, last = n + p.qs.length;
    if (lis && !p.same) B.push({ p: [{ t: 'LISTENING · Giáo viên phát bài nghe.', i: true }], before: 160, after: 40 });
    if (ie && p.qs.length) B.push({ p: [{ t: `Questions ${first}${last > first ? '–' + last : ''}`, b: true }], before: 160, after: 20, keep: true });
    if (p.instr) B.push({ p: [{ t: plain(p.instr), b: true, i: true }], before: ie ? 0 : 160, after: 80, keep: true, align: 'both' });
    if (p.passage) B.push(...blocksOf(p.passage));
    if (p.box) B.push(...blocksOf(p.box, { indent: 284 }));
    const one = q => {
      n++;
      const [text, opts, ans, , meta0] = q, meta = meta0 || {}, txt = plain(text).trim(), gap = /^\(\d+\)$/.test(txt), F3 = opts.length === 3 && /^(TRUE|YES)$/.test(String(opts[0]).trim());
      const label = ie ? `${n}  ` : `Question ${n}. `;
      if (meta.multi) {
        if (meta.pair) return;
        const k = +meta.multi || 2; n += k - 1;
        B.push({ p: [{ t: `Questions ${n - k + 1}–${n}. `, b: true }, ...html(img2txt(text))], keep: true, before: 60, after: 20 });
        B.push(...optionBlocks(opts, undefined, hiOf(ans)));
        key.push([`${n - k + 1}–${n}`, (Array.isArray(ans) ? ans : []).map(i => L[i]).join(', ')]);
        return;
      }
      if (meta.essay) { B.push(...blocksOf(text)); B.push({ p: [{ t: `(Viết ít nhất ${meta.min || 150} từ)`, i: true }], after: 60 }); for (let i = 0; i < 12; i++) B.push({ p: '.'.repeat(130), after: 0 }); key.push([n, 'Giáo viên chấm']); return; }
      if (meta.w) {
        if (gap) B.push({ p: [{ t: `(${n}) `, b: true }, { t: '.'.repeat(40) }], indent: 284, after: 40 });
        else { B.push({ p: [{ t: label, b: true }, ...html(img2txt(text))], keep: true, before: 60, after: 20 }); B.push({ p: [{ t: (meta.stem !== undefined && !ie ? '=> ' : '') + (meta.stem ? meta.stem + ' ' : '') + '.'.repeat(ie ? 40 : 100) }], indent: 284, after: 60 }); }
        key.push([n, (ans || []).join(' / ')]);
        return;
      }
      if (meta.sel) { B.push({ p: [{ t: label, b: true }, ...html(gap ? '' : img2txt(text)), { t: '  ' + '.'.repeat(14) }], before: 40, after: 30 }); key.push([n, ans == null ? '' : String(opts[ans] ?? '')]); return; }
      if (F3) { B.push({ p: [{ t: label, b: true }, ...html(img2txt(text)), { t: '  ' + '.'.repeat(14) }], before: 40, after: 30, align: 'both' }); key.push([n, ans == null ? '' : opts[ans]]); return; }
      const lines = gap ? [''] : img2txt(text).split(/<br\s*\/?>/i);
      B.push({ p: [{ t: label, b: true }, ...html(lines[0])], keep: true, before: 60, after: 20 });
      lines.slice(1).forEach(l => B.push({ p: html(l), keep: true, indent: 284, after: 20 }));
      B.push(...optionBlocks(opts, undefined, hiOf(ans)));
      key.push([n, ans == null ? '' : L[ans] || '']);
    };
    p.qs.forEach(q => {
      const start = n + 1, at = B.length; one(q);
      if (head.key === false) return;
      const ls = String(q[3] || '').split(/<br\s*\/?>/i).filter(x => plain(x).trim());
      B.push({ p: [{ t: 'Đáp án: ', b: true, color: 'C00000' }, { t: key[key.length - 1] ? String(key[key.length - 1][1] || '(chưa có)') : '', b: true, hl: true }], indent: 284, before: 30, after: ls.length ? 10 : 60, keep: !!ls.length });
      if (ls.length) { B.push({ p: [{ t: 'Lời giải: ', b: true, color: '12357F' }, ...html(ls[0])], indent: 284, after: ls.length > 1 ? 0 : 60, align: 'left' }); ls.slice(1).forEach((x, i) => B.push({ p: html(x), indent: 284, after: i === ls.length - 2 ? 60 : 0, align: 'left' })); }
    });
  });
  B.push({ p: [{ t: '------------ HẾT ------------', b: true }], align: 'center', before: 240 });
  if (head.key !== false) {   // key:false = chỉ đề thi, không kèm đáp án và lời giải
    // trang đáp án
    B.push({ p: [{ t: 'ĐÁP ÁN', b: true, size: 14 }], align: 'center', pageBreak: true, after: 120 });
    const cols = 4, rows = Math.ceil(key.length / cols), tb = [];
    for (let r = 0; r < rows; r++) { const row = []; for (let c = 0; c < cols; c++) { const k = key[c * rows + r]; row.push(k ? `${k[0]}. ${k[1] || '(chưa có)'}` : ''); } tb.push(row); }
    if (tb.length) B.push({ table: tb, widths: Array(cols).fill(Math.floor(BODY / cols)), size: 11 });
  }
  return buildDocx(B);
}

// Trộn đề trắc nghiệm: tạo nhiều mã đề từ một đề gốc, xuất Word.
import { buildDocx, html } from './docx-write.js';

const shuffleArr = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plain = h => new DOMParser().parseFromString('<div>' + (h || '') + '</div>', 'text/html').body.textContent;
// phương án nhắc tới phương án khác ("All of the above", "Both A and B"…) thì không trộn
const FIXED = /\b(all|none|both|neither)\b.*\b(above|of them|and|nor)\b|\b[A-D]\s*(and|&|or|và|hoặc)\s*[A-D]\b|cả\s+[A-D]|tất cả/i;

/** parts: [{name, instr, passage, qs:[[text, opts, ans, exp]]}] → một mã đề */
export function makeVersion(parts, { qs: mixQ = true, opts: mixO = true } = {}) {
  return parts.map(p => {
    const ord = /^(ie|il|pl)-/.test(p.type || '') || !!p.audio || !!p.same, fixO = /^(ie|il)-/.test(p.type || '') || p.type === 'pl-tf';   // bài nghe, IELTS: giữ thứ tự câu (theo bài nghe / bài đọc)
    const keepOrder = !mixQ || ord || !!p.passage || p.qs.some(q => /^\(\d+\)$/.test(plain(q[0]).trim()));
    const order = keepOrder ? p.qs.map((_, i) => i) : shuffleArr(p.qs.map((_, i) => i));
    return { ...p, qs: order.map(i => {
      const [text, opts, ans, exp, meta] = p.qs[i];
      if (meta && meta.w) return [text, [], ans, exp, meta, i];
      const fixed = !mixO || fixO || (meta && (meta.sel || meta.multi || meta.essay)) || opts.length < 2 || opts.some(o => FIXED.test(plain(o)));
      const perm = fixed ? opts.map((_, k) => k) : shuffleArr(opts.map((_, k) => k));
      return [text, perm.map(k => opts[k]), perm.indexOf(ans), exp, meta || null, i];
    }) };
  });
}
export const answers = v => v.flatMap(p => p.qs.map(q => q[4] && q[4].w ? 'TL' : 'ABCD'[q[2]] || '?'));

/* ---------- xuất Word ---------- */
const BODY = 9638;
function optionBlocks(opts) {
  const L = 'ABCD', len = Math.max(...opts.map(o => plain(o).length));
  const lab = k => ({ t: L[k] + '. ', b: true });
  if (len <= 22 && opts.length <= 4) return [{ p: opts.flatMap((o, k) => [...(k ? [{ t: '\t' }] : []), lab(k), ...html(o)]), tabs: [1, 2, 3].map(k => Math.round(BODY / 4 * k) + 284), indent: 284, after: 40 }];
  if (len <= 48) { const out = []; for (let k = 0; k < opts.length; k += 2) out.push({ p: [lab(k), ...html(opts[k]), ...(opts[k + 1] != null ? [{ t: '\t' }, lab(k + 1), ...html(opts[k + 1])] : [])], tabs: [Math.round(BODY / 2) + 284], indent: 284, after: 40 }); return out; }
  return opts.map((o, k) => ({ p: [lab(k), ...html(o)], indent: 284, after: 40, align: 'both' }));
}

function versionBlocks(v, code, head, first) {
  const B = [];
  const top = (head.school || '').split('\n').filter(Boolean);
  top.forEach((l, k) => B.push({ p: [{ t: l, b: true }], align: 'center', after: 0, pageBreak: !first && k === 0 }));
  B.push({ p: [{ t: head.title || 'ĐỀ KIỂM TRA', b: true, size: 14 }], align: 'center', before: top.length ? 120 : 0, after: 0, pageBreak: !first && !top.length });
  if (head.subject) B.push({ p: [{ t: head.subject, b: true }], align: 'center', after: 0 });
  if (head.minutes) B.push({ p: [{ t: `Thời gian làm bài: ${head.minutes} phút (không kể thời gian phát đề)`, i: true }], align: 'center', after: 120 });
  B.push({ p: [{ t: 'Họ và tên: .................................................... Số báo danh: ...................\t' }, { t: `Mã đề: ${code}`, b: true }], tabs: [8000], after: 200 });
  let n = 0;
  for (const p of v) {
    if (p.instr) B.push({ p: [{ t: plain(p.instr), b: true, i: true }], before: 120, after: 80, keep: true, align: 'both' });
    if (p.passage) {
      const d = new DOMParser().parseFromString('<div>' + p.passage + '</div>', 'text/html').body.firstChild;
      for (const el of d.children) B.push(el.tagName === 'H3' ? { p: [{ t: el.textContent, b: true }], align: 'center', after: 40, keep: true } : /right/.test(el.getAttribute('style') || '') ? { p: html(el.innerHTML), align: 'right', after: 60 } : { p: html(el.innerHTML), align: 'both', first: 567, after: 60 });
    }
    for (const q of p.qs) {
      n++;
      const txt = plain(q[0]).trim(), blank = /^\(\d+\)$/.test(txt);
      const lines = blank ? [''] : q[0].split(/<br\s*\/?>/i);
      B.push({ p: [{ t: `Question ${n}. `, b: true }, ...html(lines[0])], keep: true, before: 60, after: 20 });
      lines.slice(1).forEach(l => B.push({ p: html(l), keep: true, indent: 284, after: 20 }));
      if (q[4] && q[4].w) B.push({ p: [{ t: '=> ' + (q[4].stem ? q[4].stem + ' ' : '') + '.'.repeat(Math.max(20, 110 - (q[4].stem || '').length)) }], indent: 284, after: 60 });
      else B.push(...optionBlocks(q[1]));
    }
  }
  B.push({ p: [{ t: '------------ HẾT ------------', b: true }], align: 'center', before: 240 });
  return B;
}

/** Tất cả mã đề trong một file (mỗi mã đề sang trang mới). */
export const docxAll = (versions, codes, head) => buildDocx(versions.flatMap((v, i) => versionBlocks(v, codes[i], head, i === 0)));
export const docxOne = (v, code, head) => buildDocx(versionBlocks(v, code, head, true));

/** Bảng đáp án: cột = mã đề, hàng = câu. */
export function docxKey(versions, codes, head) {
  const keys = versions.map(answers), n = keys[0].length, B = [];
  B.push({ p: [{ t: 'ĐÁP ÁN', b: true, size: 14 }], align: 'center', after: 0 });
  B.push({ p: [{ t: [head.title, head.subject].filter(Boolean).join(' – '), b: true }], align: 'center', after: 160 });
  const hasMc = keys[0].some(a => a !== 'TL'), per = 8; // tối đa 8 mã đề mỗi bảng
  for (let s = 0; hasMc && s < codes.length; s += per) {
    const cs = codes.slice(s, s + per), w = Math.floor(BODY / (cs.length + 1));
    B.push({ table: [['Câu', ...cs.map(c => 'Mã ' + c)], ...Array.from({ length: n }, (_, i) => [String(i + 1), ...cs.map((_, k) => keys[s + k][i])])], widths: Array(cs.length + 1).fill(w), header: true });
  }
  if (hasMc) B.push({ p: [{ t: 'Đáp án trắc nghiệm dạng dòng (dán vào phần mềm chấm):', b: true }], before: 200 });
  if (hasMc) codes.forEach((c, i) => B.push({ p: [{ t: `${c}: `, b: true }, { t: keys[i].map((a, k) => a === 'TL' ? '' : `${k + 1}${a}`).filter(Boolean).join(' ') }], after: 40 }));
  if (keys[0].includes('TL')) {
    B.push({ p: [{ t: 'Đáp án tự luận (TL):', b: true }], before: 200 });
    versions.forEach((v, i) => {
      B.push({ p: [{ t: 'Mã ' + codes[i], b: true, u: true }], before: 80, after: 20 });
      let n = 0; v.forEach(p => p.qs.forEach(q => { n++; if (q[4] && q[4].w) B.push({ p: [{ t: `Câu ${n}: `, b: true }, { t: q[2].length ? q[2].join('  /  ') : '(chưa có đáp án)' }], indent: 284, after: 20 }); }));
    });
  }
  return buildDocx(B);
}

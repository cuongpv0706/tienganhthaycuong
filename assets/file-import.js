// Đọc file đề (Word, PDF, ảnh) thành văn bản theo cách viết đề của trang Tạo đề.
//  - Word (.docx): đọc trực tiếp, nhận đáp án bôi vàng, gạch chân, đánh số tự động.
//  - PDF có chữ: đọc lớp chữ bằng pdf.js (đi kèm website).
//  - Ảnh chụp / PDF scan: nhận dạng chữ (OCR) bằng Tesseract.js, chạy ngay trên máy người dùng.
// PDF và ảnh không giữ được gạch chân, bôi màu → giáo viên bấm chọn đáp án ở bước kiểm tra.
import { docxToText } from './word-import.js';

const PDFJS = new URL('./vendor/pdfjs/pdf.min.mjs', import.meta.url).href;
const PDF_WORKER = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
const TV = new URL('./vendor/tesseract/', import.meta.url).href;   // bộ nhận dạng chữ nằm ngay trên website, không cần tải từ mạng ngoài
const TESS = TV + 'tesseract.min.js';

let pdfjs = null;
async function loadPdf() { if (!pdfjs) { pdfjs = await import(PDFJS); pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER; } return pdfjs; }
function loadScript(src) { return new Promise((ok, no) => { if (window.Tesseract) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Không tải được bộ nhận dạng chữ. Kiểm tra kết nối mạng.')); document.head.appendChild(s); }); }

/** Gom các mảnh chữ của một trang PDF thành dòng (theo toạ độ). */
const hdrKey = t => String(t).toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
export function itemsToLines(items, vp, opts = {}) {
  const rows = [];
  for (const it of items) {
    if (!it.str || !it.str.trim()) continue;
    const t = it.transform; let x = t[4], y = t[5], w = it.width; const h = Math.hypot(t[2], t[3]) || it.height || 10;
    if (vp) {   // trang bị xoay / chữ nằm ngang theo hệ toạ độ khác: đổi sang toạ độ trang đang hiển thị (thẳng đứng)
      const m = vp.transform, a = Math.hypot(t[0], t[1]) || 1, ux = t[0] / a, uy = t[1] / a;
      const P = (px, py) => [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]];
      const [X0, Y0] = P(x, y), [X1] = P(x + ux * w, y + uy * w); x = X0; y = -Y0; w = X1 - X0;
    }
    let r = rows.find(r => Math.abs(r.y - y) < Math.max(2, h * 0.45));
    if (!r && it.str.trim().length <= 3) r = rows.find(r => r.h > h * 1.1 && Math.abs(r.y - y) < r.h * 0.9);   // chữ nhỏ nâng lên (16th, m²) thuộc dòng bên cạnh
    if (!r) rows.push(r = { y, h, parts: [] });
    r.parts.push({ x, w, s: it.str });
  }
  rows.sort((a, b) => b.y - a.y);
  const lines = rows.map(r => {
    r.parts.sort((a, b) => a.x - b.x);
    let out = '', end = null;
    for (const p of r.parts) {
      if (end != null) { const gap = p.x - end; out += gap > r.h * 1.6 ? '   ' : gap > r.h * 0.15 && !/\s$/.test(out) && !/^\s/.test(p.s) ? ' ' : ''; }
      out += p.s; end = p.x + p.w;
    }
    return { s: out.replace(/\s+$/, ''), x0: r.parts[0].x, end };
  }).filter(l => l.s.trim() && !/^\s*(trang\s*)?\d+(\s*\/\s*\d+)?\s*$/i.test(l.s) && !/➔/.test(l.s));   // bỏ số trang và chân trang kiểu "30 ➔ p. 127"
  if (opts.raw) return lines.map(l => l.s);
  if (opts.drop) for (let k = lines.length - 1; k >= 0; k--) if (opts.drop.has(hdrKey(lines[k].s))) lines.splice(k, 1);
  lines.forEach(l => { l.s = l.s.replace(/^(?:Test\s*\d+\s+)?(?:Reading|Listening|Writing)\s+(?=Questions?\s+\d|READING\s+PASSAGE|PART\s*\d)/, '').replace(/^Test\s*\d+\s+(?=LISTENING|READING|WRITING|PART\s*\d|Questions?\s+\d)/, ''); });
  lines.slice(0, 3).forEach(l => { l.s = l.s.replace(/^(?:Test\s*\d+\s+)?(?:Reading|Listening|Writing|Speaking)\s+(?!Passage\b|PART\b|Part\b|Task\b|and\b)(?=[A-Z])/, ''); });   // tiêu đề đầu trang dính vào dòng đầu ("Reading However, …")
  // nối các dòng bị xuống dòng tự động: dòng trước chạm gần lề phải và dòng sau không phải câu hỏi / phương án / ý mới
  const right = Math.max(...lines.map(l => l.end), 0), left = Math.min(...lines.map(l => l.x0), 1e9);
  const NEW = /^(?:(?:questions?|câu)\s*\d|[A-D]\s*[.)]|[a-e]\s*[.)]\s|[●•▪◦✪\-–*]|=>|(?:lời giải|đáp án|giải thích)\b|\(\d+\)|\[|#)/i;
  const out = [];
  for (const l of lines) {
    const prev = out[out.length - 1];
    const mN = l.s.trim().match(/^(\d{1,2})[.)]?\s+\S/); let nextQ = false;
    if (mN) { for (let k2 = out.length - 1; k2 >= 0 && k2 >= out.length - 14 && !nextQ; k2--) { const m3 = out[k2].s.match(/^(?:questions?\s+(\d{1,2})\b|.*\bboxes\s+(\d{1,2})\s*[-–—])/i); if (m3 && +(m3[1] || m3[2]) === +mN[1]) nextQ = true; } }   // câu đầu của nhóm "Questions 37-40"
    if (mN && !nextQ) { for (let k = out.length - 1; k >= 0 && k >= out.length - 8; k--) { const m2 = out[k].s.trim().match(/^(\d{1,2})[.)]?\s+\S/); if (m2) { nextQ = +m2[1] + 1 === +mN[1]; break; } } }   // số câu hỏi liền sau câu trước: dòng mới, không nối
    const mL = l.s.trim().match(/^([A-H])\s+(?=[A-Za-z])/); let nextOpt = false;   // phương án A, B, C, D liền nhau (không có dấu chấm sau chữ cái)
    if (mL) { for (let k = out.length - 1; k >= 0 && k >= out.length - 6; k--) { const t2 = out[k].s.trim(), m4 = t2.match(/^([A-H])\s+\S/); if (m4) { nextOpt = m4[1].charCodeAt(0) + 1 === mL[1].charCodeAt(0); break; } if (mL[1] === 'A' && /(?:[?:]|answer sheet\.?|box \d+\.?|A, B, C(?:,)? or D\.?)$/i.test(t2)) { nextOpt = true; break; } } }
    if (prev && prev.end > left + (right - left) * 0.88 && !NEW.test(l.s.trim()) && !nextQ && !nextOpt && !/^(?:test\s*\d+|reading|listening|writing|answers?|answer\s*keys?|đáp\s*án)$/i.test(prev.s.trim())) { prev.s += (/-$/.test(prev.s) ? '' : ' ') + l.s.trim(); prev.end = l.end; }
    else out.push({ ...l });
  }
  return out.map(l => l.s);
}

/** Sửa lỗi nhận dạng thường gặp: "A," → "A.", "Question1" → "Question 1", dấu gạch dưới bị vỡ… */
const ROM = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv'];
/** Danh sách tiêu đề i, ii, iii… bị nhận dạng sai ("ii" thay "iii", "vy" thay "v"): đánh lại số La Mã theo thứ tự dòng. */
function fixRoman(lines) {
  const R = /^\s*(?:[ivxl]{1,5}|vy)\s*[.,)]\s+(?=\S)/i;
  let i = 0; const out = [...lines];
  while (i < out.length) {
    if (!R.test(out[i])) { i++; continue; }
    let j = i, k = 0; const idx = [];
    while (j < out.length && (R.test(out[j]) || !out[j].trim())) { if (R.test(out[j])) idx.push(j); j++; }
    if (idx.length >= 4) idx.forEach((ix, n) => { if (n < ROM.length) out[ix] = out[ix].replace(R, ROM[n] + '. '); });
    i = j;
  }
  return out;
}
export function cleanOcr(text) {
  return fixRoman(text.split('\n').map(l => l
    .replace(/^\s*(Questions?\s+\d+\s*(?:[-–—]|to)\s*\d+)\s*[;:,]\s*(\S.*)$/i, '$1\n$2')
    .replace(/^\s*\d{1,3}\s*$/, '')
    .replace(/^(\s*\d{1,2}\s*[.)]\s*(?:Paragraph|Section)\s+[A-L])\s*(?:[.…·_-]{2,}|:)?\s*(?:[ivx]{1,5})?\s*$/i, '$1')   // dòng ví dụ "1. Paragraph A ... viii"
  ).join('\n').split('\n').map(l => l
    .replace(/^\s*(?:=+\s*>?|[-—–]+\s*>|»|>|=»)\s*/, '=> ')            // "=", "—>", ">" → "=>"
    .replace(/^(\s*)(Question|Câu|Cau)\s*(\d+)\s*[,:;.]?\s*/i, (m, a, w, n) => `${a}${/^c/i.test(w) ? 'Câu' : 'Question'} ${n}. `)
    .replace(/(^|\s)([A-D])\s*[,:;]\s+(?=\S)/g, (m, a, b, o, str) => /^\s*[A-D]\s*[.,:;)]/.test(str) ? `${a}${b}. ` : m)
    .replace(/(^|\s)([A-D])\s*\.(?=[a-z])/g, '$1$2. ')
    .replace(/[_—–-]{4,}/g, '_______')
    .replace(/\s{2,}/g, '   ')
    .trimEnd())).join('\n');
}

async function ocrImages(sources, onProgress) {
  await loadScript(TESS);
  const total = sources.length; let done = 0;
  const worker = await window.Tesseract.createWorker('eng', 1, { workerPath: TV + 'worker.min.js', corePath: TV, langPath: TV, workerBlobURL: false, logger: m => { if (m.status === 'recognizing text') onProgress?.(`Đang nhận dạng chữ trang ${done + 1}/${total}: ${Math.round(m.progress * 100)}%`); else onProgress?.('Đang chuẩn bị bộ nhận dạng chữ (lần đầu mất khoảng 10–20 giây)…'); } });
  try {
    await worker.setParameters({ preserve_interword_spaces: '1' });
    const out = [];
    for (const src of sources) { const { data } = await worker.recognize(src); out.push(data.text); done++; }
    return out.join('\n');
  } finally { await worker.terminate(); }
}

async function pdfToText(file, onProgress) {
  const lib = await loadPdf();
  const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages = [], raw = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(`Đang đọc trang ${i}/${pdf.numPages}…`);
    const page = await pdf.getPage(i), tc = await page.getTextContent(), vp = page.getViewport({ scale: 1 });
    raw.push({ items: tc.items, vp });
  }
  // đầu trang / chân trang lặp lại ở nhiều trang (tên bài, số trang…): bỏ trước khi ghép dòng
  const cnt = new Map(), need = Math.max(2, Math.ceil(pdf.numPages * 0.6));
  if (pdf.numPages >= 2) raw.forEach(({ items, vp }) => { const ls = itemsToLines(items, vp, { raw: true }), seen = new Set(); [...ls.slice(0, 2), ...ls.slice(-2)].forEach(t => { const k = hdrKey(t); if (k.length >= 3 && !seen.has(k)) { seen.add(k); cnt.set(k, (cnt.get(k) || 0) + 1); } }); });
  const drop = new Set([...cnt].filter(([, n]) => n >= need).map(([k]) => k));
  raw.forEach(({ items, vp }) => pages.push(itemsToLines(items, vp, { drop })));
  const text = pages.map(p => p.join('\n')).join('\n');
  if (text.replace(/\s/g, '').length > 40 * pdf.numPages) return { text, scanned: false };
  // PDF scan (chỉ có ảnh) → vẽ trang ra ảnh rồi nhận dạng chữ
  const imgs = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    onProgress?.(`Trang ${i}/${pdf.numPages} là ảnh scan, đang chuẩn bị nhận dạng…`);
    const page = await pdf.getPage(i), vp = page.getViewport({ scale: 2 });
    const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; imgs.push(c);
  }
  return { text: await ocrImages(imgs, onProgress), scanned: true };
}

/** Bỏ phần đầu đề (Sở, trường…) trước hướng dẫn / câu hỏi đầu tiên; lấy tên đề nếu có. */
function trimHeader(text) {
  let lines = text.split('\n');
  const START = /^(?:#|\[đoạn văn\]|(?:câu|question)\s*\d+|(?:mark|choose|read|circle|select|write|complete|listen|look at|match|rewrite|rearrange|reorder|combine|finish|transform|fill|put|give|find|use the|chọn|khoanh|đọc|viết|sắp xếp|hoàn thành)\b)/i;
  let st = lines.findIndex(l => START.test(l.trim()));
  if (st > 0 && lines.slice(0, st).some(l => /\bquestions?\s+\d+\s*[-–—]|\bpart\s*[1-4]\b|reading\s+passage|writing\s+task|^\s*(?:test\s*\d+\s*)?(?:listening|reading|writing)\s*$/i.test(l.trim()))) st = 0;   // đề IELTS: phần đầu là tiêu đề Part/Passage, đừng cắt
  let title = '';
  if (st > 0) { title = lines.slice(0, st).find(l => /đề|kiểm tra|test|exam|ôn tập|practice/i.test(l) && l.trim().length < 120) || ''; lines = lines.slice(st); }
  lines = lines.filter(l => !/^[-–—*_.\s]*(hết|the end|good luck)[-–—*_.!\s]*$/i.test(l.trim()));
  return { text: lines.join('\n').replace(/\n{3,}/g, '\n\n').trim(), title: title.replace(/\s+/g, ' ').trim() };
}

/**
 * Đọc một hoặc nhiều file (nhiều ảnh = nhiều trang của một đề).
 * Trả về { text, title, images, kind: 'word'|'pdf'|'ocr', notes: [] }
 */
export async function importFiles(files, onProgress) {
  files = [...files]; if (!files.length) throw new Error('Chưa chọn file');
  const name = files[0].name, ext = n => (n.match(/\.(\w+)$/) || [])[1]?.toLowerCase() || '';
  const notes = [];
  if (files.length === 1 && ext(name) === 'docx') { onProgress?.('Đang đọc file Word…'); const r = await docxToText(files[0]); return { ...r, kind: 'word', notes }; }
  if (files.length === 1 && ext(name) === 'doc') throw new Error('File .doc cũ: mở bằng Word → Lưu thành (Save As) → chọn .docx rồi tải lại.');
  if (files.length === 1 && ext(name) === 'pdf') {
    const r = await pdfToText(files[0], onProgress);
    notes.push(r.scanned ? 'PDF dạng ảnh scan: chữ được nhận dạng tự động, có thể sai vài chỗ.' : 'PDF không giữ được gạch chân và bôi màu.');
    const t = trimHeader(r.scanned ? cleanOcr(r.text) : r.text);
    return { ...t, images: 0, kind: r.scanned ? 'ocr' : 'pdf', notes };
  }
  const imgs = files.filter(f => /^image\//.test(f.type) || /^(png|jpe?g|webp|bmp|gif)$/.test(ext(f.name)));
  if (!imgs.length) throw new Error('Chỉ đọc được file Word (.docx), PDF hoặc ảnh (JPG, PNG).');
  notes.push('Chữ trong ảnh được nhận dạng tự động, có thể sai vài chỗ. Ảnh chụp thẳng, rõ nét sẽ cho kết quả tốt hơn.');
  const t = trimHeader(cleanOcr(await ocrImages(imgs, onProgress)));
  return { ...t, images: 0, kind: 'ocr', notes };
}

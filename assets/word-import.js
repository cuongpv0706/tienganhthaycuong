import { ask } from './dialog.js';
// Đọc file Word (.docx) ngay trong trình duyệt, không cần thư viện ngoài.
// Kết quả là văn bản theo cách viết đề của trang Tạo đề:
//  - Phương án được TÔ MÀU NỀN (highlight / shading) → đánh dấu là đáp án đúng (*B.)
//  - Chữ gạch chân → [u]…[/u]; vừa gạch chân vừa in đậm → [u]**…**[/u]
//  - Đánh số tự động của Word (Question 1., A., B.…) được giữ lại.

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const M0 = '\u0001', M1 = '\u0002';

/* ---------- giải nén zip ---------- */
async function unzip(buf, wanted) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = {};
  let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Không phải file .docx hợp lệ');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let k = 0; k < n; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!wanted.includes(name)) continue;
    const start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), data = u8.subarray(start, start + csize);
    if (method === 0) out[name] = new TextDecoder().decode(data);
    else if (method === 8) out[name] = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  return out;
}

/* ---------- đánh số tự động ---------- */
function numbering(xml) {
  const doc = xml ? new DOMParser().parseFromString(xml, 'application/xml') : null, abs = {}, nums = {};
  if (!doc) return () => '';
  for (const a of doc.getElementsByTagNameNS(W, 'abstractNum')) {
    const lv = {}; for (const l of a.getElementsByTagNameNS(W, 'lvl')) {
      const g = t => l.getElementsByTagNameNS(W, t)[0]?.getAttributeNS(W, 'val');
      lv[l.getAttributeNS(W, 'ilvl')] = { fmt: g('numFmt') || 'decimal', text: g('lvlText') ?? '%1.', start: +(g('start') || 1) };
    }
    abs[a.getAttributeNS(W, 'abstractNumId')] = lv;
  }
  for (const nn of doc.getElementsByTagNameNS(W, 'num')) nums[nn.getAttributeNS(W, 'numId')] = nn.getElementsByTagNameNS(W, 'abstractNumId')[0]?.getAttributeNS(W, 'val');
  const cnt = {};
  const f = (fmt, n) => fmt === 'upperLetter' ? String.fromCharCode(64 + ((n - 1) % 26) + 1) : fmt === 'lowerLetter' ? String.fromCharCode(96 + ((n - 1) % 26) + 1) : fmt === 'decimal' || fmt === 'decimalZero' ? String(n) : fmt === 'upperRoman' ? ['I','II','III','IV','V','VI','VII','VIII','IX','X'][n - 1] || n : '';
  return (numId, ilvl) => {
    const a = abs[nums[numId]]; if (!a || !a[ilvl] || a[ilvl].fmt === 'bullet' || a[ilvl].fmt === 'none') return '';
    const key = nums[numId], c = cnt[key] || (cnt[key] = {});
    c[ilvl] = (c[ilvl] ?? a[ilvl].start - 1) + 1;
    Object.keys(c).forEach(k => { if (+k > +ilvl) delete c[k]; });
    return a[ilvl].text.replace(/%(\d)/g, (_, d) => { const L = a[d - 1]; return L ? f(L.fmt, c[d - 1] ?? L.start) : ''; }) + ' ';
  };
}

/* ---------- đọc đoạn văn ---------- */
function paraText(p) {
  let s = '';
  const walk = node => {
    for (const el of node.children) {
      const tag = el.localName;
      if (tag === 'r') {
        const pr = el.getElementsByTagNameNS(W, 'rPr')[0];
        const hl = pr && (pr.getElementsByTagNameNS(W, 'highlight')[0]?.getAttributeNS(W, 'val') || '');
        const shd = pr && (pr.getElementsByTagNameNS(W, 'shd')[0]?.getAttributeNS(W, 'fill') || '');
        const mark = (hl && hl !== 'none') || (shd && !/^(auto|ffffff|)$/i.test(shd));
        const ul = pr && pr.getElementsByTagNameNS(W, 'u')[0]; const und = ul && (ul.getAttributeNS(W, 'val') || 'single') !== 'none';
        let t = '';
        for (const c of el.children) { if (c.localName === 't') t += c.textContent; else if (c.localName === 'tab') t += '   '; else if (c.localName === 'br' || c.localName === 'cr') t += ' '; }
        if (!t) continue;
        const bd = pr && pr.getElementsByTagNameNS(W, 'b')[0]; const bold = bd && !/^(0|false|off)$/i.test(bd.getAttributeNS(W, 'val') || '1');
        if (und && t.trim()) t = t.replace(/^(\s*)(.*?)(\s*)$/, bold ? '$1[u]**$2**[/u]$3' : '$1[u]$2[/u]$3');
        s += mark ? M0 + t + M1 : t;
      } else if (tag === 'hyperlink' || tag === 'ins' || tag === 'smartTag' || tag === 'sdt' || tag === 'sdtContent' || tag === 'fldSimple') walk(el);
    }
  };
  walk(p);
  return s.replace(/\u0002\u0001/g, '').replace(/\[\/u\]\[u\]/g, '').replace(/\*\*\*\*/g, '');
}

/** Đổi đoạn có tô màu thành dấu * trước phương án được tô. */
function marks(line) {
  if (!line.includes(M0)) return line;
  const segs = line.split(/(?=(?:^|\s)[\u0001\u0002]*\s*(?:\[u\])?[A-D]\s*[.)][\u0001\u0002]*\s*(?=\S))|(?=\s{2}[\u0001\u0002]*[B-D][\u0001\u0002]*\s+\S)/);
  const isOpt = segs.map(sg => /^\s*[\u0001\u0002]*\s*(?:\[u\])?[A-D]\s*(?:[.)][\u0001\u0002]*\s*(?=\S)|[\u0001\u0002]*\s+\S)/.test(sg));
  if (!isOpt.some(Boolean)) return line.replace(/[\u0001\u0002]/g, '');
  let inMark = false;
  return segs.map((sg, k) => {
    let marked = false;
    for (const ch of sg) { if (ch === M0) inMark = true; else if (ch === M1) inMark = false; else if (inMark && /\S/.test(ch)) marked = true; }
    const clean = sg.replace(/[\u0001\u0002]/g, '');
    return isOpt[k] && marked ? clean.replace(/^(\s*)(?:\[u\])?([A-D])/, '$1*$2') : clean;
  }).join('');
}

/** Đọc file .docx → { text, title, images } */
export async function docxToText(file) {
  const files = await unzip(await file.arrayBuffer(), ['word/document.xml', 'word/numbering.xml', 'word/styles.xml']);
  if (!files['word/document.xml']) throw new Error('Không tìm thấy nội dung trong file Word');
  const doc = new DOMParser().parseFromString(files['word/document.xml'], 'application/xml');
  const num = numbering(files['word/numbering.xml']);
  // đánh số gắn theo kiểu đoạn (vd. kiểu "List Number")
  const stNum = {};
  if (files['word/styles.xml']) {
    const sd = new DOMParser().parseFromString(files['word/styles.xml'], 'application/xml'), raw = {};
    for (const st of sd.getElementsByTagNameNS(W, 'style')) {
      const np = st.getElementsByTagNameNS(W, 'numPr')[0], g = (el, t) => el?.getElementsByTagNameNS(W, t)[0]?.getAttributeNS(W, 'val');
      raw[st.getAttributeNS(W, 'styleId')] = { numId: g(np, 'numId'), ilvl: g(np, 'ilvl'), base: g(st, 'basedOn') };
    }
    for (const id in raw) { let x = raw[id], k = 0; while (x && !x.numId && x.base && k++ < 10) x = raw[x.base]; if (x && x.numId) stNum[id] = { numId: x.numId, ilvl: raw[id].ilvl || x.ilvl || '0' }; }
  }
  const images = doc.getElementsByTagNameNS(W, 'drawing').length + doc.getElementsByTagNameNS(W, 'pict').length;
  let lines = [];
  for (const p of doc.getElementsByTagNameNS(W, 'p')) {
    let an = p.parentNode, fb = false; while (an && an.nodeType === 1) { if (an.localName === 'Fallback') { fb = true; break; } an = an.parentNode; }
    if (fb) continue;   // bản dự phòng của hộp văn bản
    const ppr = [...p.children].find(c => c.localName === 'pPr');
    const np = ppr && ppr.getElementsByTagNameNS(W, 'numPr')[0], sid = ppr && ppr.getElementsByTagNameNS(W, 'pStyle')[0]?.getAttributeNS(W, 'val');
    let nid = np && np.getElementsByTagNameNS(W, 'numId')[0]?.getAttributeNS(W, 'val'), lvl = np && np.getElementsByTagNameNS(W, 'ilvl')[0]?.getAttributeNS(W, 'val');
    if (!nid && sid && stNum[sid]) { nid = stNum[sid].numId; lvl = lvl || stNum[sid].ilvl; }
    const pre = nid && nid !== '0' ? num(nid, lvl || '0') : '';
    const t = marks(pre + paraText(p)).replace(/ /g, ' ').replace(/[ \t]+$/g, '').replace(/^\s+/, '');
    lines.push(t);
  }
  // bỏ phần đầu trang (tên trường, tên đề…) trước hướng dẫn / câu hỏi đầu tiên
  const START = /^(?:#|\[đoạn văn\]|reading\s+passage|(?:\*\*)?reading\s+passage|(?:\*\*)?writing\s+task|(?:\*\*)?questions?\s+\d+|(?:câu|question)\s*\d+|\d+\s*[.)]|(?:mark|choose|read|circle|select|write|complete|listen|look at|match|rewrite|rearrange|reorder|combine|finish|transform|fill|put|give|find|use the|chọn|khoanh|đọc|viết|sắp xếp|hoàn thành)\b)/i;
  const st = lines.findIndex(l => START.test(l));
  let title = '';
  if (st > 0) {
    const head = lines.slice(0, st).filter(l => /\S/.test(l));
    title = head.find(l => /đề|kiểm tra|test|exam|ôn tập|practice/i.test(l) && l.length < 120) || '';
    lines = lines.slice(st);
  }
  // bỏ dòng "HẾT", "THE END"
  lines = lines.filter(l => !/^[-–—*_.\s]*(hết|the end|good luck)[-–—*_.!\s]*$/i.test(l));
  // "…in brackets.Question 1. …" (thiếu xuống dòng trong file Word) → tách câu hỏi ra dòng riêng
  const text = lines.join('\n').replace(/([.?!:)])[ \t]*(?=(?:Question|Câu)\s+\d{1,3}\s*[.:])/g, '$1\n').replace(/\n{3,}/g, '\n\n').trim();
  return { text, title: title.replace(/\s+/g, ' ').trim(), images };
}

/** Gắn nút "Tải file Word" vào ô nội dung đề. onDone(kết quả) được gọi sau khi điền xong. */
export function bindWordUpload(btn, input, ta, { titleInput, onDone, toast }) {
  btn.onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files[0]; input.value = ''; if (!file) return;
    if (!/\.docx$/i.test(file.name)) { toast('Chỉ đọc được file .docx. File .doc cũ: mở bằng Word → Lưu thành (Save As) → chọn .docx.', true); return; }
    if (ta.value.trim() && !(await ask('Thay nội dung đang có?', { message: 'Nội dung đang soạn sẽ được thay bằng nội dung file Word.', ok: 'Thay nội dung', icon: 'warn' }))) return;
    const old = btn.innerHTML; btn.disabled = true; btn.textContent = 'Đang đọc file…';
    try {
      const r = await docxToText(file);
      ta.value = r.text;
      if (titleInput && !titleInput.value.trim()) titleInput.value = r.title || file.name.replace(/\.docx$/i, '');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      onDone && onDone(r, file);
    } catch (e) { console.error(e); toast('Không đọc được file này: ' + e.message, true); }
    btn.disabled = false; btn.innerHTML = old;
  };
}

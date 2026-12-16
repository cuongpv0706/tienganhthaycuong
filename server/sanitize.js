// Bộ lọc HTML an toàn (danh sách cho phép) dùng ở máy chủ: đề thi, bài viết, bộ thẻ do giáo viên hoặc AI soạn
// chỉ được giữ lại các thẻ định dạng cơ bản. Mọi thẻ/thuộc tính khác (script, iframe, onerror, javascript:…) bị bỏ.
// Bản dành cho trình duyệt nằm ở assets/sanitize.js và dùng chung danh sách này.

export const TAGS = new Set('a abbr b blockquote br caption cite code col colgroup dd del div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s samp small span strong sub sup table tbody td tfoot th thead tr u ul'.split(' '));
const DROP_BLOCK = 'script style iframe frame frameset object embed applet svg math template noscript textarea title head link meta base form select option button audio video source canvas';
const ATTR = new Set('class lang title colspan rowspan alt width height dir align valign start type'.split(' '));
const STYLE_OK = new Set('color background-color text-align font-weight font-style text-decoration width height max-width border border-collapse padding margin vertical-align white-space list-style-type font-size line-height'.split(' '));

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", colon: ':', tab: '\t', newline: '\n', lpar: '(', rpar: ')', sol: '/', bsol: '\\' };
/** Giải mã thực thể trong giá trị thuộc tính giống cách trình duyệt làm (để kiểm tra đúng giao thức). */
const decode = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));?/gi, (m, h, d, n) => {
  if (h) return String.fromCodePoint(Math.min(parseInt(h, 16), 0x10ffff));
  if (d) return String.fromCodePoint(Math.min(+d, 0x10ffff));
  const v = NAMED[n.toLowerCase()]; return v == null ? m : v;
});
const escAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Địa chỉ cho phép: http(s), mailto, đường dẫn nội bộ, #neo; ảnh nhúng data:image (không phải svg). */
export function safeUrl(raw, img) {
  const v = decode(String(raw)).replace(/[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, '');
  if (!v) return null;
  if (/^(https?:|mailto:)/i.test(v)) return v.length < 2000 ? decode(String(raw)).trim() : null;
  if (img && /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=]+$/i.test(v)) return v;
  if (/^\/(?!\/|\\)/.test(v) || /^#/.test(v)) return decode(String(raw)).trim();
  return null;
}
function cleanStyle(raw) {
  const out = [];
  for (const d of decode(String(raw)).split(';')) {
    const i = d.indexOf(':'); if (i < 1) continue;
    const k = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim();
    if (!STYLE_OK.has(k) || !v || v.length > 80) continue;
    if (/[\\@<>"'`{}]|url|expression|javascript|image|var\(|calc\(|attr\(/i.test(v)) continue;
    if (!/^[\w\s#.,%()\-+]+$/.test(v)) continue;
    out.push(k + ':' + v);
  }
  return out.join(';');
}

const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:\s+[^\s"'<>\/=`]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>=`]+))?|\s*\/(?!>))*)\s*(\/?)>/g;
const ATTR_RE = /([^\s"'<>\/=`]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>=`]+)))?/g;

export function cleanHtml(input) {
  let s = String(input == null ? '' : input);
  for (let k = 0; k < 4 && /&amp;(?:amp|#\d+|#x[0-9a-f]+|quot|apos|nbsp|lt|gt);/i.test(s); k++) s = s.replace(/&amp;(amp|#\d+|#x[0-9a-f]+|quot|apos|nbsp|lt|gt);/gi, '&$1;');   // bản cũ lưu lỗi mã hóa chồng
  if (s.indexOf('<') < 0) return s;
  s = s.replace(/<!--[\s\S]*?(?:-->|$)/g, '').replace(/<[!?][^>]*>?/g, '').replace(/\u0000/g, '');
  // bỏ nguyên khối (kể cả nội dung bên trong) của các thẻ nguy hiểm
  for (const t of DROP_BLOCK.split(' ')) {
    s = s.replace(new RegExp('<' + t + '(?:\\s[^>]*)?>[\\s\\S]*?(?:<\\/' + t + '\\s*>|$)', 'gi'), '');
    s = s.replace(new RegExp('<\\/?' + t + '(?:\\s[^>]*)?>', 'gi'), '');
  }
  let out = '', last = 0, m; TAG_RE.lastIndex = 0;
  const text = x => x.replace(/<(?=[a-zA-Z\/!?])/g, '&lt;');   // "<" còn sót (không thành thẻ hợp lệ) bị thoát
  while ((m = TAG_RE.exec(s))) {
    out += text(s.slice(last, m.index)); last = TAG_RE.lastIndex;
    const close = m[1] === '/', tag = m[2].toLowerCase();
    if (!TAGS.has(tag)) continue;                          // thẻ lạ: bỏ thẻ, giữ chữ bên trong
    if (close) { out += '</' + tag + '>'; continue; }
    let attrs = '', am; ATTR_RE.lastIndex = 0; const seen = new Set();
    while ((am = ATTR_RE.exec(m[3]))) {
      const k = am[1].toLowerCase(), v = am[2] ?? am[3] ?? am[4] ?? '';
      if (seen.has(k)) continue; seen.add(k);
      if (k.startsWith('on')) continue;
      if (ATTR.has(k) || /^data-[a-z0-9-]{1,30}$/.test(k) || (k === 'id' && /^[\w-]{1,40}$/.test(v))) {
        if (/^(width|height|colspan|rowspan|start)$/.test(k) && !/^\d{1,4}%?$/.test(v)) continue;
        attrs += ` ${k}="${escAttr(decode(v).slice(0, 300))}"`;
      } else if (k === 'style') { const st = cleanStyle(v); if (st) attrs += ` style="${escAttr(st)}"`; }
      else if (k === 'href' && tag === 'a') { const u = safeUrl(v); if (u) attrs += ` href="${escAttr(u)}"`; }
      else if (k === 'src' && tag === 'img') { const u = safeUrl(v, true); if (u) attrs += ` src="${escAttr(u)}"`; }
    }
    if (tag === 'a') attrs += ' target="_blank" rel="noopener noreferrer"';
    if (tag === 'img') attrs += ' loading="lazy" referrerpolicy="no-referrer"';
    out += '<' + tag + attrs + '>';
  }
  return out + text(s.slice(last));
}

/** Làm sạch mọi chuỗi có chứa "<" trong một đối tượng/mảng (đề thi, bộ thẻ…). Trả về bản sao. */
export function cleanDeep(v, depth = 0) {
  if (typeof v === 'string') return cleanHtml(v);
  if (depth > 12 || v == null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(x => cleanDeep(x, depth + 1));
  const o = {}; for (const k of Object.keys(v)) { if (k === '__proto__') continue; o[k] = cleanDeep(v[k], depth + 1); } return o;
}

/** Nội dung dạng chuỗi: nếu là JSON (đề, bộ thẻ) thì lọc từng chuỗi bên trong rồi ghi lại; nếu là HTML thì lọc trực tiếp. */
export function cleanBody(v) {
  if (v == null) return v;
  if (typeof v !== 'string') return cleanDeep(v);
  const t = v.trimStart();
  if (t[0] === '{' || t[0] === '[') { try { return JSON.stringify(cleanDeep(JSON.parse(v))); } catch (e) { /* không phải JSON: lọc như HTML */ } }
  return cleanHtml(v);
}

/** Địa chỉ liên kết do quản trị nhập (url, link…): chỉ nhận http(s), mailto hoặc đường dẫn tương đối; mọi giao thức khác (javascript:, data:…) bị xóa. */
export function cleanLink(v) {
  if (typeof v !== 'string') return v;
  const t = v.trim(), c = t.replace(/[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, '');
  if (!c) return '';
  if (/^(https?:|mailto:)/i.test(c)) return t.slice(0, 2000);
  if (/^[a-z][a-z0-9+.-]*:/i.test(c) || /^[/\']{2}/.test(c) || /[<>"'`]/.test(t)) return '';
  return t.slice(0, 2000);
}
const LINK_KEYS = /^(url|link|href|src|image|img|photo|cover|thumb|thumbnail|file|audio)$/i;
export function cleanMeta(m, d = 0) {
  if (d > 4 || m == null || typeof m !== 'object') return m;
  if (Array.isArray(m)) return m.map(x => cleanMeta(x, d + 1));
  const o = {}; for (const k of Object.keys(m)) { if (k === '__proto__') continue; const v = m[k]; o[k] = typeof v === 'string' ? (LINK_KEYS.test(k) ? cleanLink(cleanHtml(v)) : cleanHtml(v)) : cleanMeta(v, d + 1); } return o;
}

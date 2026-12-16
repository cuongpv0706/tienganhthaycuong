/* Bộ lọc HTML an toàn phía trình duyệt (danh sách cho phép), cùng quy tắc với server/sanitize.js.
   Dùng cho mọi nội dung HTML do người khác soạn (đề thi, bài viết, bộ thẻ) trước khi đưa vào trang.
   Không chạy bất kỳ mã nào: nội dung được phân tích trong tài liệu "chết" (DOMParser), không tải ảnh, không chạy script. */
(function (g) {
  var TAGS = 'a abbr b blockquote br caption cite code col colgroup dd del div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s samp small span strong sub sup table tbody td tfoot th thead tr u ul'.split(' ');
  var OK = {}; TAGS.forEach(function (t) { OK[t] = 1; });
  var ATTR = { class: 1, lang: 1, title: 1, colspan: 1, rowspan: 1, alt: 1, width: 1, height: 1, dir: 1, align: 1, valign: 1, start: 1, type: 1 };
  var STYLE = 'color background-color text-align font-weight font-style text-decoration width height max-width border border-collapse padding margin vertical-align white-space list-style-type font-size line-height'.split(' ');
  var SOK = {}; STYLE.forEach(function (k) { SOK[k] = 1; });
  function url(v, img) {
    v = String(v || '').replace(/[\u0000-\u0020\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, '');
    if (!v) return null;
    if (/^(https?:|mailto:)/i.test(v)) return v.length < 2000 ? v : null;
    if (img && /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+\/=]+$/i.test(v)) return v;
    if (/^\/(?![\/\\])/.test(v) || /^#/.test(v)) return v;
    return null;
  }
  function style(raw) {
    var out = [];
    String(raw).split(';').forEach(function (d) {
      var i = d.indexOf(':'); if (i < 1) return;
      var k = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim();
      if (!SOK[k] || !v || v.length > 80) return;
      if (/[\\@<>"'`{}]|url|expression|javascript|image|var\(|calc\(|attr\(/i.test(v)) return;
      if (!/^[\w\s#.,%()\-+]+$/.test(v)) return;
      out.push(k + ':' + v);
    });
    return out.join(';');
  }
  function walk(src, dst, doc) {
    for (var n = src.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { dst.appendChild(doc.createTextNode(n.nodeValue)); continue; }
      if (n.nodeType !== 1) continue;
      var tag = n.nodeName.toLowerCase();
      if (!OK[tag]) {
        if (/^(script|style|iframe|frame|frameset|object|embed|applet|svg|math|template|noscript|textarea|title|head|link|meta|base|form|select|option|button|audio|video|source|canvas)$/.test(tag)) continue;
        walk(n, dst, doc); continue;   // thẻ lạ: bỏ thẻ, giữ chữ
      }
      var e = doc.createElement(tag);
      for (var i = 0; i < n.attributes.length; i++) {
        var a = n.attributes[i], k = a.name.toLowerCase(), v = a.value;
        if (k.indexOf('on') === 0) continue;
        if (ATTR[k] || /^data-[a-z0-9-]{1,30}$/.test(k) || (k === 'id' && /^[\w-]{1,40}$/.test(v))) {
          if (/^(width|height|colspan|rowspan|start)$/.test(k) && !/^\d{1,4}%?$/.test(v)) continue;
          e.setAttribute(k, v.slice(0, 300));
        } else if (k === 'style') { var s = style(v); if (s) e.setAttribute('style', s); }
        else if (k === 'href' && tag === 'a') { var u = url(v); if (u) e.setAttribute('href', u); }
        else if (k === 'src' && tag === 'img') { var u2 = url(v, true); if (u2) e.setAttribute('src', u2); }
      }
      if (tag === 'a') { e.setAttribute('target', '_blank'); e.setAttribute('rel', 'noopener noreferrer'); }
      if (tag === 'img') { e.setAttribute('loading', 'lazy'); e.setAttribute('referrerpolicy', 'no-referrer'); }
      walk(n, e, doc); dst.appendChild(e);
    }
  }
  /* Mã ký tự bị mã hóa chồng (I&amp;#39;m, &amp;quot;) do bản cũ lưu lỗi: đưa về một lớp để hiện đúng dấu ' " & */
  function fixEnt(s) { for (var k = 0; k < 4 && /&amp;(?:amp|#\d+|#x[0-9a-f]+|quot|apos|nbsp|lt|gt);/i.test(s); k++) s = s.replace(/&amp;(amp|#\d+|#x[0-9a-f]+|quot|apos|nbsp|lt|gt);/gi, '&$1;'); return s; }
  function cleanHtml(s) {
    s = fixEnt(String(s == null ? '' : s));
    if (s.indexOf('<') < 0) return s;
    var doc = new DOMParser().parseFromString('<!doctype html><body>' + s, 'text/html');   // tài liệu chết: không chạy script, không tải ảnh
    var out = doc.createElement('div'); walk(doc.body, out, doc);
    return fixEnt(out.innerHTML);
  }
  function cleanDeep(v, d) {
    d = d || 0;
    if (typeof v === 'string') return cleanHtml(v);
    if (d > 12 || v == null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(function (x) { return cleanDeep(x, d + 1); });
    var o = {}; Object.keys(v).forEach(function (k) { if (k !== '__proto__') o[k] = cleanDeep(v[k], d + 1); }); return o;
  }
  g.cleanHtml = cleanHtml; g.cleanDeep = cleanDeep;
})(window);

/* Chuyển địa chỉ cũ (tienganhthaycuong.pages.dev) và www về tên miền chính tienganhthaycuong.vn.
   Chỉ chuyển yêu cầu GET/HEAD; các bản xem thử (abc123.tienganhthaycuong.pages.dev) và gọi API kiểu POST giữ nguyên.
   Ngoài ra gắn header bảo mật cho mọi câu trả lời của /api: không cho nhúng khung, không đoán kiểu file,
   và CSP "sandbox" để một file lạ (nếu có) cũng không bao giờ chạy được mã trên tên miền của web. */
const MAIN = 'tienganhthaycuong.vn';
const OLD = new Set(['tienganhthaycuong.pages.dev', 'www.' + MAIN]);
export async function onRequest(ctx) {
  const r = ctx.request, u = new URL(r.url);
  if ((r.method === 'GET' || r.method === 'HEAD') && OLD.has(u.hostname)) {
    u.protocol = 'https:'; u.hostname = MAIN; u.port = '';
    return Response.redirect(u.toString(), 301);
  }
  const res = await ctx.next();
  if (!u.pathname.startsWith('/api/')) return r.method === 'GET' ? await shareMeta(ctx, u, res) : res;
  const h = new Headers(res.headers);
  h.set('x-content-type-options', 'nosniff');
  h.set('x-frame-options', 'DENY');
  h.set('content-security-policy', "default-src 'none'; frame-ancestors 'none'; sandbox");
  h.set('referrer-policy', 'no-referrer');
  h.set('cross-origin-resource-policy', 'same-origin');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

/* Khi dán liên kết một tin, một đề hoặc một bộ thẻ lên Facebook, Zalo...: hiện đúng tên bài thay vì tên chung của trang.
   Chỉ đọc tiêu đề (và tóm tắt tin) của nội dung đã đăng, không đụng tới bản nháp. */
const SHARE = { 'tin-tuc': ['news', 'id', 'Tin tức'], 'lam-bai': ['exam', 'id', 'Làm bài'], 'flashcards': [null, null, 'Flashcards'] };
async function shareMeta(ctx, u, res) {
  try {
    const m = u.pathname.replace(/\.html$/, '').match(/^\/(tin-tuc|lam-bai|flashcards)$/); if (!m || !ctx.env.DB) return res;
    if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
    const P = u.searchParams; let kind, id, label = SHARE[m[1]][2];
    if (m[1] === 'flashcards') { id = P.get('bo') && P.get('bo') !== 'mine' ? P.get('bo') : P.get('exam'); kind = P.get('bo') && P.get('bo') !== 'mine' ? 'deck' : 'exam'; }
    else { kind = SHARE[m[1]][0]; id = P.get('id'); }
    if (!id || id.length > 64 || (m[1] === 'lam-bai' && (P.get('giao') || P.get('mine')))) return res;
    const row = await ctx.env.DB.prepare("SELECT title,meta FROM content WHERE id=? AND kind=? AND status!='draft'").bind(id, kind).first();
    if (!row || !row.title) return res;
    let desc = '';
    if (kind === 'news') { try { desc = String(JSON.parse(row.meta || '{}').sum || ''); } catch (e) {} }
    desc = (desc || (kind === 'exam' ? 'Làm bài trực tuyến miễn phí, có chấm điểm ngay.' : kind === 'deck' ? 'Học từ vựng bằng flashcard miễn phí.' : 'Tiếng Anh Thầy Cường')).slice(0, 200);
    const title = row.title.slice(0, 120) + ' – Tiếng Anh Thầy Cường', url = 'https://tienganhthaycuong.vn' + u.pathname + u.search;
    const set = (a, v) => ({ element: el => el.setAttribute('content', v) });
    return new HTMLRewriter()
      .on('title', { element: el => el.setInnerContent(title) })
      .on('meta[property="og:title"]', set('', title)).on('meta[name="twitter:title"]', set('', title))
      .on('meta[property="og:description"]', set('', desc)).on('meta[name="description"]', set('', desc))
      .on('meta[property="og:url"]', set('', url))
      .on('link[rel="canonical"]', { element: el => el.setAttribute('href', url) })
      .transform(res);
  } catch (e) { return res; }
}

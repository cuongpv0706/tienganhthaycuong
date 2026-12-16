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
  if (!u.pathname.startsWith('/api/')) return res;
  const h = new Headers(res.headers);
  h.set('x-content-type-options', 'nosniff');
  h.set('x-frame-options', 'DENY');
  h.set('content-security-policy', "default-src 'none'; frame-ancestors 'none'; sandbox");
  h.set('referrer-policy', 'no-referrer');
  h.set('cross-origin-resource-policy', 'same-origin');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

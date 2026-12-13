/* Chuyển địa chỉ cũ (tienganhthaycuong.pages.dev) và www về tên miền chính tienganhthaycuong.vn.
   Chỉ chuyển yêu cầu GET/HEAD; các bản xem thử (abc123.tienganhthaycuong.pages.dev) và gọi API kiểu POST giữ nguyên. */
const MAIN = 'tienganhthaycuong.vn';
const OLD = new Set(['tienganhthaycuong.pages.dev', 'www.' + MAIN]);
export async function onRequest(ctx) {
  const r = ctx.request, u = new URL(r.url);
  if ((r.method === 'GET' || r.method === 'HEAD') && OLD.has(u.hostname)) {
    u.protocol = 'https:'; u.hostname = MAIN; u.port = '';
    return Response.redirect(u.toString(), 301);
  }
  return ctx.next();
}

// Đọc / ghi nội dung qua máy chủ dữ liệu của website (/api → Cloudflare D1).
// Giữ nguyên cách gọi cũ (list / getOne / save / remove) để các trang không phải đổi nhiều.
import { api } from './app.js';

const TTL = 5 * 60 * 1000;
const cacheGet = k => { try { const c = JSON.parse(sessionStorage.getItem(k) || 'null'); return c && Date.now() - c.t < TTL ? c.v : null; } catch (e) { return null; } };
const cacheSet = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v })); } catch (e) {} };
export function clearCache() { try { Object.keys(sessionStorage).filter(k => k.startsWith('db:')).forEach(k => sessionStorage.removeItem(k)); } catch (e) {} }
export const sortItems = a => a.sort((x, y) => (x.order ?? 999) - (y.order ?? 999) || (y.createdAt || 0) - (x.createdAt || 0));

const PUB = { news: 'news', docs: 'doc', exams: 'exam', decks: 'deck' };
/** đường dẫn kiểu cũ "users/<uid>/exams" → loại dữ liệu riêng */
const mine = col => { const m = String(col).match(/^users\/[^/]+\/(exams|words|results|decks)$/); return m && m[1]; };
const fix = x => { if (x && x.kind === 'deck') { x.name = x.title; if (x.cards) x.count = x.cards.length; } if (x && Array.isArray(x.data)) x.data = JSON.stringify(x.data); return x; };

/** Danh sách. where: { lop } ; fresh: bỏ qua bộ nhớ tạm (quản trị: kèm cả bản nháp) */
export async function list(col, where = {}, { fresh = false } = {}) {
  const my = mine(col);
  if (my) return (await api('my/' + my)).items;
  const kind = PUB[col]; if (!kind) throw new Error('Không rõ loại dữ liệu: ' + col);
  const qs = `catalog?kind=${kind}${where.lop ? '&lop=' + encodeURIComponent(where.lop) : ''}${fresh ? '&all=1' : ''}`, key = 'db:' + qs;
  if (!fresh) { const c = cacheGet(key); if (c) return c; }
  const out = sortItems((await api(qs)).items.map(fix));
  if (!fresh) cacheSet(key, out);
  return out;
}
/** Một mục đầy đủ. opts.mode: 'luyen' | 'day' để lấy đề kèm đáp án */
export async function getOne(col, id, opts = {}) {
  const my = mine(col);
  try {
    if (my === 'exams') return await api('my/exams/' + encodeURIComponent(id));
    if (my === 'decks') return await api('my/decks/' + encodeURIComponent(id));
    return fix(await api('item/' + encodeURIComponent(id) + (opts.mode ? '?mode=' + opts.mode : '')));
  } catch (e) { if (e.status === 404) return null; throw e; }
}
/** Lưu (thêm mới nếu không có id). Trả về id. */
export async function save(col, id, data) {
  clearCache();
  const my = mine(col);
  if (my === 'exams') return (await api('my/exams' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: { data } })).id;
  if (my === 'decks') return (await api('my/decks' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: data })).id;
  if (my === 'words') { if (id) { await api('my/words/' + id, { method: 'PUT', body: data }); return id; } return (await api('my/words', { method: 'POST', body: data })).id; }
  const kind = PUB[col]; if (!kind) throw new Error('Không rõ loại dữ liệu: ' + col);
  const d = { ...data };
  if (kind === 'exam') { d.body = d.data; delete d.data; }
  if (kind === 'deck') { d.title = d.name; delete d.name; d.count = (d.cards || []).length; d.body = JSON.stringify(d.cards || []); delete d.cards; }
  if (kind === 'news' && d.body == null) d.body = '';
  return (await api('admin/content' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: { kind, data: d } })).id;
}
export async function remove(col, id) {
  clearCache();
  const my = mine(col);
  if (my) return api(`my/${my}/${id}`, { method: 'DELETE' });
  return api('admin/content/' + id, { method: 'DELETE' });
}
export async function myResults() { try { return (await api('my/results')).items; } catch (e) { return []; } }
/** Kết quả được máy chủ lưu khi nộp bài (api('submit')), hàm này giữ lại cho tương thích. */
export async function addResult() {}

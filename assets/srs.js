// Ôn lặp lại theo lịch (kiểu hộp Leitner): thẻ nhớ càng chắc thì càng lâu mới gặp lại.
// Lưu tiến độ trong trình duyệt; nếu đã đăng nhập thì đồng bộ lên máy chủ để dùng được trên nhiều thiết bị.
const KEY = 'tatc:srs', NEWKEY = 'tatc:srsnew';
const GAP = [0, 1, 2, 4, 8, 16, 32];          // số ngày chờ theo "hộp" 1..6
export const NEW_PER_DAY = 10;
export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);

export const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
const store = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
const newCount = () => { try { const o = JSON.parse(localStorage.getItem(NEWKEY) || '{}'); return o.d === today() ? o.n : 0; } catch (e) { return 0; } };
const addNew = () => { try { localStorage.setItem(NEWKEY, JSON.stringify({ d: today(), n: newCount() + 1 })); } catch (e) {} };

/** Số thẻ đến hạn ôn (mọi bộ thẻ) */
export const dueTotal = (d = load()) => Object.values(d).filter(c => c.b >= 1 && c.d <= today()).length;

/** Gộp tiến độ máy chủ với trong máy: thẻ nào cập nhật sau thì thắng */
export async function sync(api) {
  try {
    const r = await api('srs'), srv = r.data || {}, loc = load(), out = { ...srv };
    for (const [k, v] of Object.entries(loc)) if (!out[k] || (v.t || 0) >= (out[k].t || 0)) out[k] = v;
    store(out); return out;
  } catch (e) { return load(); }
}
let pushT = null;
export const push = api => { clearTimeout(pushT); pushT = setTimeout(() => { api('srs', { method: 'PUT', body: { data: load() } }).catch(() => {}); }, 1500); };

/** Hàng đợi hôm nay cho một bộ thẻ: thẻ đến hạn trước, rồi thẻ mới (tối đa NEW_PER_DAY mỗi ngày) */
export function queue(deckId, cards) {
  const d = load(), t = today(), due = [], fresh = [];
  cards.forEach(c => { const s = d[deckId + '|' + c.w]; if (!s) fresh.push(c); else if (s.b >= 1 && s.d <= t) due.push(c); });
  due.sort((a, b) => d[deckId + '|' + a.w].d - d[deckId + '|' + b.w].d);
  return { due, fresh: fresh.slice(0, Math.max(0, NEW_PER_DAY - newCount())), freshLeft: fresh.length, learned: cards.filter(c => (d[deckId + '|' + c.w] || {}).b >= 4).length };
}

/** Chấm một thẻ: 0 = chưa nhớ, 1 = nhớ lơ mơ, 2 = nhớ rõ */
export function rate(deckId, w, level) {
  const d = load(), k = deckId + '|' + w, s = d[k], t = today();
  if (!s) addNew();
  const b = s ? s.b : 0;
  const nb = level === 0 ? 1 : level === 1 ? Math.max(1, b) : Math.min(6, Math.max(b, 1) + (b === 0 ? 2 : 1));
  d[k] = { b: nb, d: level === 0 ? t : t + GAP[nb], t: Date.now() };
  store(d); return d[k];
}
export const gapDays = (b, level) => level === 0 ? 0 : GAP[level === 1 ? Math.max(1, b) : Math.min(6, Math.max(b, 1) + (b === 0 ? 2 : 1))];

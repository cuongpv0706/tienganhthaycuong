// Đọc / ghi nội dung trên Firestore, có lưu tạm 5 phút để tiết kiệm lượt đọc (gói miễn phí 50.000 lượt/ngày).
import { ensureFirebase } from './app.js';

const TTL = 5 * 60 * 1000;
const ms = v => (v && typeof v.toMillis === 'function') ? v.toMillis() : (v || 0);
const norm = d => { const x = { id: d.id, ...d.data() }; x.createdAt = ms(x.createdAt); x.updatedAt = ms(x.updatedAt); return x; };
const cacheGet = k => { try { const c = JSON.parse(sessionStorage.getItem(k) || 'null'); return c && Date.now() - c.t < TTL ? c.v : null; } catch (e) { return null; } };
const cacheSet = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v })); } catch (e) {} };
export function clearCache() { try { Object.keys(sessionStorage).filter(k => k.startsWith('db:')).forEach(k => sessionStorage.removeItem(k)); } catch (e) {} }

/** Sắp xếp: theo "order" (nhỏ trước) rồi mới nhất trước. */
export const sortItems = a => a.sort((x, y) => (x.order ?? 999) - (y.order ?? 999) || y.createdAt - x.createdAt);

/** Lấy danh sách một bộ sưu tập, lọc bằng các điều kiện "bằng" (vd. { lop: '9' }). */
export async function list(col, where = {}, { fresh = false, max = 300 } = {}) {
  const key = 'db:' + col + ':' + JSON.stringify(where);
  if (!fresh) { const c = cacheGet(key); if (c) return c; }
  const fb = await ensureFirebase(); if (!fb) throw new Error('offline');
  const F = fb.F, conds = Object.entries(where).map(([k, v]) => F.where(k, '==', v));
  const snap = await F.getDocs(F.query(F.collection(fb.db, col), ...conds, F.limit(max)));
  const out = sortItems(snap.docs.map(norm));
  cacheSet(key, out); return out;
}
export async function getOne(col, id) {
  const fb = await ensureFirebase(); if (!fb) throw new Error('offline');
  const s = await fb.F.getDoc(fb.F.doc(fb.db, col, id));
  return s.exists() ? norm(s) : null;
}
/** Lưu (thêm mới nếu không có id). Trả về id. */
export async function save(col, id, data) {
  const fb = await ensureFirebase(), F = fb.F;
  const body = { ...data, updatedAt: F.serverTimestamp() };
  delete body.id; clearCache();
  if (id) { await F.setDoc(F.doc(fb.db, col, id), body, { merge: true }); return id; }
  body.createdAt = F.serverTimestamp();
  return (await F.addDoc(F.collection(fb.db, col), body)).id;
}
export async function remove(col, id) {
  const fb = await ensureFirebase(); clearCache();
  await fb.F.deleteDoc(fb.F.doc(fb.db, col, id));
}
/** Kết quả làm bài của một người. */
export async function myResults(uid) {
  const fb = await ensureFirebase(); if (!fb) return [];
  const F = fb.F, snap = await F.getDocs(F.query(F.collection(fb.db, 'users', uid, 'results'), F.limit(500)));
  return snap.docs.map(norm).sort((a, b) => b.createdAt - a.createdAt);
}
export async function addResult(uid, r) {
  const fb = await ensureFirebase(); if (!fb) return;
  const F = fb.F; await F.addDoc(F.collection(fb.db, 'users', uid, 'results'), { ...r, createdAt: F.serverTimestamp() });
}

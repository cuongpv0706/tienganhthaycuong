// Tiếng Anh Thầy Cường – phần dùng chung cho mọi trang:
// đầu trang, menu (máy tính + điện thoại), chân trang, đăng nhập Google, hồ sơ người dùng.
import './search.js';
import { firebaseConfig } from '../firebase-config.js';

export const ADMIN_EMAIL = 'phamvietcuongpvc070699@gmail.com';
const SDK = 'https://www.gstatic.com/firebasejs/11.6.1/';

const GRADES = [6, 7, 8, 9, 10, 11, 12].map(g => ['Lớp ' + g, g]);
const EXAMS = [['Ôn thi vào 10', 'vao10'], ['Ôn thi TN THPT', 'thpt'], ['IELTS', 'ielts']];
export const NAV = [
  { key: 'home', label: 'Trang chủ', href: 'index.html' },
  { key: 'tin', label: 'Tin tức', href: 'tin-tuc.html' },
  { key: 'hoc', label: 'Học liệu', href: 'hoc-lieu.html', cols: [
    ['THEO LỚP', GRADES.map(([l, g]) => [l, 'hoc-lieu.html?lop=' + g])],
    ['ÔN THI', EXAMS.map(([l, k]) => [l, 'hoc-lieu.html?lop=' + k])]] },
  { key: 'luyen', label: 'Luyện đề', href: 'luyen-de.html', cols: [
    ['THEO LỚP', GRADES.map(([l, g]) => [l, 'luyen-de.html?lop=' + g])],
    ['ÔN THI', [['Ôn thi vào 10', 'on-thi.html?ky=vao10'], ['Ôn thi TN THPT', 'on-thi.html?ky=thpt'], ['IELTS', 'ielts.html']]],
    ['LỚP HỌC VÀ AI', [['Lớp của em', 'lop-hoc.html'], ['AI chấm Writing', 'ai-cham-bai.html'], ['AI chấm Speaking', 'ai-cham-noi.html']]]] },
  { key: 'flash', label: 'Flashcards', href: 'flashcards.html', cols: [
    ['THEO LỚP', GRADES.map(([l, g]) => [l, 'flashcards.html?lop=' + g])],
    ['CHỦ ĐỀ', [['Từ vựng ôn thi vào 10', 'flashcards.html?lop=vao10'], ['Từ vựng ôn thi TN THPT', 'flashcards.html?lop=thpt'], ['Từ vựng IELTS', 'flashcards.html?lop=ielts'], ['Động từ bất quy tắc', 'flashcards.html?lop=bqt'], ['Cụm động từ', 'flashcards.html?lop=cdt']]]] },
  { key: 'gv', label: 'Góc giáo viên', href: 'goc-giao-vien.html', right: true, cols: [
    ['CÔNG CỤ', [['Tạo đề', 'tao-de.html'], ['Đề của tôi', 'de-cua-toi.html'], ['Lớp học', 'lop-hoc.html'], ['AI chấm Writing', 'ai-cham-bai.html'], ['AI chấm Speaking', 'ai-cham-noi.html'], ['Chế độ giảng dạy', 'de-cua-toi.html'], ['Giao bài và kết quả', 'de-cua-toi.html?tab=assign'], ['Trộn đề trắc nghiệm', 'tron-de.html'], ['Tiện ích giảng dạy', 'tien-ich.html'], ['Tài liệu giáo viên', 'tai-lieu-giao-vien.html']]]] }
];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export { esc };
export { ask, askText, tell, showCopy } from './dialog.js';
const $ = s => document.querySelector(s);
const chev = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const G = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.4 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-3.9-13.6-9.5l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>';

/* ---------- Đầu trang, chân trang ---------- */
function headerHTML(active) {
  const items = NAV.map(n => {
    if (!n.cols) return `<a href="${n.href}" class="${n.key === active ? 'on' : ''}">${n.label}</a>`;
    const cols = n.cols.map(([t, links]) => `<div class="dd-col"><span>${t}</span>${links.map(([l, h]) => `<a href="${h}">${esc(l)}</a>`).join('')}</div>`).join('');
    return `<div class="dd${n.right ? ' right' : ''}"><a href="${n.href}" class="${n.key === active ? 'on' : ''}" aria-haspopup="true">${n.label}${chev}</a><div class="dd-menu"><div class="dd-panel">${cols}</div></div></div>`;
  }).join('');
  return `<div class="wrap">
  <a class="brand" href="index.html"><img src="assets/logo.png" alt="Logo Tiếng Anh Thầy Cường"><span><b>TIẾNG ANH <span>THẦY CƯỜNG</span></b><small>Better You - Better Life</small></span></a>
  <nav class="nav" aria-label="Menu chính">${items}</nav>
  <button class="theme-btn" type="button" data-theme-btn aria-label="Đổi chế độ sáng / tối"></button>
  <div class="acct" id="acct"><button class="btn pill google" type="button" data-login>${G}<span class="who">Đăng nhập với Google</span></button></div>
  <button class="menu-btn" type="button" id="menuBtn" aria-label="Mở menu"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
</div>`;
}
function footerHTML() {
  return `<div class="wrap">
  <div style="display:flex;gap:16px;align-items:center;flex:1 1 320px"><img src="assets/logo.png" alt="" style="width:84px;height:84px;background:#fff;border-radius:50%"><div><b style="display:block;color:#fff;font-size:20px">Tiếng Anh Thầy Cường</b><i>Better You - Better Life</i></div></div>
  <div class="col" style="flex:1 1 200px"><h4>Khám phá</h4><a href="tin-tuc.html">Tin tức</a><a href="hoc-lieu.html">Học liệu</a><a href="luyen-de.html">Luyện đề</a><a href="flashcards.html">Flashcards</a><a href="goc-giao-vien.html">Góc giáo viên</a><a href="chinh-sach.html">Chính sách bảo vệ dữ liệu</a></div>
  <div class="col" style="flex:1 1 240px"><h4>Liên hệ</h4><a href="https://zalo.me/0985913365" target="_blank" rel="noopener">Zalo: 0985 913 365</a><a href="mailto:tienganhthaycuong.tatc@gmail.com">Email: tienganhthaycuong.tatc@gmail.com</a><a href="https://www.youtube.com/c/Ti%E1%BA%BFngAnhTh%E1%BA%A7yC%C6%B0%E1%BB%9Dng" target="_blank" rel="noopener">YouTube: Tiếng Anh Thầy Cường</a></div>
</div><div class="copy">© ${new Date().getFullYear()} Tiếng Anh Thầy Cường · Website dạy và học tiếng Anh miễn phí</div>`;
}
function mobileNav(active) {
  const el = document.createElement('div');
  el.className = 'mnav hide'; el.id = 'mnav'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Menu');
  el.innerHTML = `<div class="mnav-top"><b style="font-size:17px;color:var(--navy)">Menu</b><button class="menu-btn" style="display:flex" type="button" data-close aria-label="Đóng menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <nav class="mnav-body" aria-label="Menu chính">${NAV.map(n => {
    if (!n.cols) return `<div class="mnav-item"><a href="${n.href}" style="${n.key === active ? 'color:var(--red)' : ''}">${n.label}</a></div>`;
    const subs = n.cols.flatMap(c => c[1]).map(([l, h]) => `<a href="${h}">${esc(l)}</a>`).join('');
    return `<div class="mnav-item"><button type="button" aria-expanded="false" data-acc style="${n.key === active ? 'color:var(--red)' : ''}">${n.label}${chev}</button><div class="mnav-sub hide"><a href="${n.href}" style="grid-column:1/-1;background:var(--soft);color:var(--navy)">Xem tất cả ${n.label}</a>${subs}</div></div>`;
  }).join('')}</nav>
  <div class="mnav-foot" id="mnavFoot"><button class="btn primary block" type="button" data-login>${G}Đăng nhập với Google</button></div>`;
  document.body.appendChild(el);
  el.addEventListener('click', e => {
    const acc = e.target.closest('[data-acc]');
    if (acc) { const sub = acc.nextElementSibling, open = sub.classList.toggle('hide') === false; acc.setAttribute('aria-expanded', open); }
    if (e.target.closest('[data-close]')) el.classList.add('hide');
  });
  $('#menuBtn').addEventListener('click', () => el.classList.remove('hide'));
}

/* ---------- Thông báo, hộp thoại ---------- */
export function toast(msg, err) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg; t.classList.remove('hide');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hide'), 2800);
}
function modal(html, sticky) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="dialog" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(m);
  if (!sticky) m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) m.remove(); });
  return m;
}
export function askLogin(reason) {
  const m = modal(`<img src="assets/logo.png" alt="" style="width:72px;height:72px;align-self:center"><h2>${esc(reason || 'Đăng nhập để tiếp tục')}</h2><p>Em cần đăng nhập để lưu điểm và tiến độ. Chỉ mất vài giây với tài khoản Google.</p><button class="btn google block" type="button" data-login>${G}Đăng nhập với Google</button><button class="btn block" style="border-color:transparent;color:var(--mute)" type="button" data-x>Để sau</button>`);
  m.querySelector('[data-login]').addEventListener('click', () => m.remove());
}

/* ---------- Đăng nhập (Firebase Auth) + máy chủ dữ liệu (/api) ---------- */
let fb = null;
const state = { user: null, profile: null, role: 'guest', ready: false };
const listeners = [];
export function onUser(cb) { listeners.push(cb); if (state.ready) cb(state); }
const emit = () => { state.ready = true; renderAcct(); listeners.forEach(cb => cb(state)); if (state.role === 'admin') usageAlert(); };

/* Cảnh báo cho quản trị khi một hạn mức miễn phí đã dùng từ 70% (kiểm tra tối đa 10 phút/lần) */
async function usageAlert() {
  if (/lam-bai\.html/.test(location.pathname) || document.getElementById('usageBar')) return;
  let u = null;
  try { const c = JSON.parse(sessionStorage.getItem('tatc:usage') || 'null'); if (c && Date.now() - c.t < 10 * 60e3) u = c.u; } catch (e) {}
  if (!u) { try { u = await api('admin/usage'); sessionStorage.setItem('tatc:usage', JSON.stringify({ t: Date.now(), u })); } catch (e) { return; } }
  const hot = (u.metrics || []).filter(m => m.pct != null && m.pct >= 70).sort((a, b) => b.pct - a.pct);
  if (!hot.length) return;
  const key = 'tatc:usageHide:' + u.date + ':' + (hot[0].pct >= 90 ? 90 : 70);
  try { if (sessionStorage.getItem(key)) return; } catch (e) {}
  const red = hot[0].pct >= 90, bar = document.createElement('div'); bar.id = 'usageBar'; bar.setAttribute('role', 'alert');
  bar.style.cssText = `position:sticky;top:0;z-index:60;display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:10px 16px;font-size:14.5px;background:${red ? '#FDECEC' : '#FFF4D6'};color:${red ? '#8F0C12' : '#6B4A00'};border-bottom:2px solid ${red ? '#D3141C' : '#E0A800'}`;
  bar.innerHTML = `<b>${red ? '<i class="ic i-ban"></i> Sắp hết hạn mức miễn phí hôm nay' : '<i class="ic i-alert"></i> Đã dùng trên 70% hạn mức miễn phí hôm nay'}</b><span>${hot.map(m => esc(m.label) + ': <b>' + m.pct + '%</b>').join(' · ')}. Hạn mức làm mới lúc 7:00 sáng.</span><a href="quan-tri.html#system" style="font-weight:700;color:inherit">Xem chi tiết →</a><button type="button" aria-label="Ẩn cảnh báo" style="margin-left:auto;border:0;background:transparent;font-size:20px;cursor:pointer;color:inherit">×</button>`;
  bar.querySelector('button').onclick = () => { bar.remove(); try { sessionStorage.setItem(key, '1'); } catch (e) {} };
  document.body.prepend(bar);
}

/** Gọi máy chủ dữ liệu. Tự gắn mã đăng nhập. Lỗi → throw Error(message) có .status */
/** Lọc HTML trong dữ liệu máy chủ trả về (đề thi, bài viết, bộ thẻ) trước khi trang dùng: lớp bảo vệ thứ hai sau bộ lọc ở máy chủ. */
function scrub(o, d = 0) {
  const clean = window.cleanDeep; if (!clean || o == null || typeof o !== 'object' || d > 4) return o;
  if (Array.isArray(o)) { o.forEach((x, i) => { o[i] = scrub(x, d + 1); }); return o; }
  for (const k of Object.keys(o)) {
    const v = o[k];
    if ((k === 'data' || k === 'body') && typeof v === 'string' && /^\s*[\[{]/.test(v)) { try { o[k] = JSON.stringify(clean(JSON.parse(v))); continue; } catch (e) { /* không phải JSON */ } }
    if (k === 'body' && typeof v === 'string') { o[k] = window.cleanHtml(v); continue; }
    if ((k === 'data' || k === 'parts' || k === 'cards') && v && typeof v === 'object') { o[k] = clean(v); continue; }
    if (v && typeof v === 'object') o[k] = scrub(v, d + 1);
  }
  return o;
}
export async function api(path, { method = 'GET', body } = {}) {
  const h = { 'content-type': 'application/json' };
  try { const u = fb && fb.auth.currentUser; if (u) h.authorization = 'Bearer ' + await u.getIdToken(); } catch (e) {}
  const r = await fetch('/api/' + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw Object.assign(new Error((j && j.error) || ('Lỗi ' + r.status)), { status: r.status, code: r.status });
  return scrub(j);
}
/** Gửi dữ liệu thô (ví dụ file âm thanh) kèm đăng nhập. Trả về JSON. */
export async function apiRaw(path, blob) {
  const h = { 'content-type': blob.type || 'application/octet-stream' };
  try { const u = fb && fb.auth.currentUser; if (u) h.authorization = 'Bearer ' + await u.getIdToken(); } catch (e) {}
  const r = await fetch('/api/' + path, { method: 'POST', headers: h, body: blob });
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw Object.assign(new Error((j && j.error) || ('Máy chủ trả lỗi ' + r.status + '. Em thử lại sau ít phút hoặc ghi âm ngắn hơn.')), { status: r.status });
  return j;
}
/** Tải file nghe (mp3, m4a…) lên kho của web. Trả về { url } */
export async function uploadAudio(file, onProgress) {
  let tok = ''; try { const u = fb && fb.auth.currentUser; if (u) tok = await u.getIdToken(); } catch (e) {}
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open('POST', '/api/audio?name=' + encodeURIComponent(file.name || 'audio'));
    if (tok) x.setRequestHeader('authorization', 'Bearer ' + tok); x.setRequestHeader('content-type', file.type || 'audio/mpeg');
    x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(Math.round(100 * e.loaded / e.total));
    x.onload = () => { let j = null; try { j = JSON.parse(x.responseText); } catch (e) {} x.status < 300 && j ? ok(j) : no(Object.assign(new Error((j && j.error) || ('Lỗi ' + x.status)), { status: x.status })); };
    x.onerror = () => no(new Error('Lỗi mạng khi tải lên')); x.send(file);
  });
}
const mapProfile = p => p && { name: p.name, email: p.email, photo: p.photo, grade: p.grade, province: p.province, school: p.school, role: p.role, teacherRequest: !!p.teacher_request, teachSchool: p.teach_school, createdAt: p.created_at };
export async function refreshProfile() {
  if (!state.user) return null;
  const me = await api('me'); state.profile = mapProfile(me.profile);
  state.role = me.isAdmin ? 'admin' : state.profile?.role === 'teacher' ? 'teacher' : 'student';
  try { sessionStorage.setItem('me:' + state.user.uid, JSON.stringify({ t: Date.now(), profile: state.profile, role: state.role })); } catch (e) {}
  return state.profile;
}

let noOnboard = false, fbPromise = null;
/** Tải Firebase (chỉ phần đăng nhập) một lần. */
export function ensureFirebase(opts = {}) { if (opts.noOnboard) noOnboard = true; return fbPromise || (fbPromise = loadFirebase()); }
async function loadFirebase() {
  try {
    const [appM, authM] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]);
    const app = appM.initializeApp(firebaseConfig);
    fb = { auth: authM.getAuth(app), A: authM };
    fb.auth.languageCode = 'vi';
    authM.onAuthStateChanged(fb.auth, async u => {
      state.user = u; state.profile = null; state.role = 'guest';
      if (u) {
        let cached = null; try { cached = JSON.parse(sessionStorage.getItem('me:' + u.uid) || 'null'); } catch (e) {}
        if (cached && Date.now() - cached.t < 10 * 60e3 && cached.profile) { state.profile = cached.profile; state.role = cached.role; }
        else { try { await refreshProfile(); } catch (e) { console.warn('Không đọc được hồ sơ', e); state.role = (u.email === ADMIN_EMAIL && u.emailVerified) ? 'admin' : 'student'; state.profileError = true; } }
        if (!state.profile && !state.profileError && !noOnboard) onboarding();
      }
      emit();
    });
    return fb;
  } catch (e) {
    console.warn('Không tải được Firebase (đang xem ngoại tuyến?)', e);
    emit();
    return null;
  }
}
export function getDB() { return fb; }

export async function login() {
  if (!fb) { toast('Chưa kết nối được máy chủ đăng nhập. Em thử tải lại trang.', true); return; }
  try { await fb.A.signInWithPopup(fb.auth, new fb.A.GoogleAuthProvider()); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') fb.A.signInWithRedirect(fb.auth, new fb.A.GoogleAuthProvider());
    else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('Đăng nhập chưa được: ' + (e.code || e.message), true);
  }
}
export async function logout() { if (fb) { try { Object.keys(sessionStorage).filter(k => k.startsWith('me:') || k.startsWith('db:')).forEach(k => sessionStorage.removeItem(k)); } catch (e) {} await fb.A.signOut(fb.auth); location.href = 'index.html'; } }

function onboarding() {
  const u = state.user;
  const m = modal(`<img src="assets/logo.png" alt="" style="width:72px;height:72px;align-self:center"><h2>Hoàn tất thông tin</h2><p>Chỉ cần làm một lần. Em có thể sửa lại hoặc xóa tài khoản trong Trang cá nhân.</p>
  <form id="ob" style="display:flex;flex-direction:column;gap:12px">
    <label class="field">Họ và tên<input name="name" required maxlength="80" value="${esc(u.displayName || '')}"></label>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
      <label class="field">Lớp<select name="grade">${[6, 7, 8, 9, 10, 11, 12].map(g => `<option value="${g}">Lớp ${g}</option>`).join('')}<option value="khac">Khác</option></select></label>
      <label class="field">Tỉnh / thành phố<input name="province" maxlength="60" placeholder="Ví dụ: Hải Phòng"></label>
    </div>
    <label class="field">Trường<input name="school" maxlength="120" placeholder="Tên trường của em"></label>
    <label class="check"><input type="checkbox" name="teacher"><span><b style="color:var(--navy)">Tôi là giáo viên</b><br><span class="muted">Gửi yêu cầu dùng Góc giáo viên. Thầy Cường duyệt xong sẽ mở quyền.</span></span></label>
    <label class="field hide" id="obTs">Trường đang dạy<input name="teachSchool" maxlength="120" placeholder="Tên trường thầy cô đang dạy"></label>
    <label class="check" style="background:var(--bg);border-radius:10px;padding:10px"><input type="checkbox" name="consent" required><span>Tôi đã đọc và đồng ý với <a href="chinh-sach.html" target="_blank" rel="noopener"><b>Chính sách bảo vệ dữ liệu cá nhân</b></a>. <span class="muted">Học sinh dưới 16 tuổi: bố mẹ hoặc người giám hộ đã đồng ý cho em sử dụng website.</span></span></label>
    <button class="btn red block" type="submit">Hoàn tất</button>
  </form>`, true);
  const f = m.querySelector('#ob');
  f.teacher.addEventListener('change', () => m.querySelector('#obTs').classList.toggle('hide', !f.teacher.checked));
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    try {
      await api('me', { method: 'PUT', body: { name: d.name.trim(), grade: d.grade, province: d.province.trim(), school: d.school.trim(), teacherRequest: !!d.teacher, teachSchool: (d.teachSchool || '').trim(), consent: !!d.consent } });
      await refreshProfile(); m.remove(); emit();
      toast(d.teacher ? 'Đã lưu. Yêu cầu tài khoản giáo viên đã được gửi.' : 'Chào mừng em đến với Tiếng Anh Thầy Cường!');
    } catch (err) { toast('Chưa lưu được thông tin: ' + err.message, true); }
  });
}

function renderAcct() {
  const box = $('#acct'), foot = $('#mnavFoot'); if (!box) return;
  const u = state.user;
  if (!u) {
    box.innerHTML = `<button class="btn pill google" type="button" data-login>${G}<span class="who">Đăng nhập với Google</span></button>`;
    if (foot) foot.innerHTML = `<button class="btn primary block" type="button" data-login>Đăng nhập với Google</button>`;
    return;
  }
  const name = state.profile?.name || u.displayName || 'Tài khoản';
  const av = u.photoURL ? `<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">` : esc(name.trim().split(/\s+/).pop()[0] || 'A');
  box.innerHTML = `${state.role === 'admin' ? '<a class="btn" href="quan-tri.html">Quản trị</a>' : ''}<a href="ca-nhan.html" style="display:flex;align-items:center;gap:10px;font-weight:600" aria-label="Trang cá nhân"><span class="avatar">${av}</span><span class="who">${esc(name)}</span></a>`;
  if (foot) foot.innerHTML = `<a class="btn primary block" href="ca-nhan.html">Trang cá nhân: ${esc(name)}</a>${state.role === 'admin' ? '<a class="btn block" style="margin-top:8px" href="quan-tri.html">Quản trị</a>' : ''}`;
}

/* ---------- Khởi động trang ---------- */
export function init(active) {
  try {   // đếm lượt truy cập ẩn danh (mã ngẫu nhiên, không lưu IP); máy đã mở trang quản trị thì không tính
    if (/quan-tri/.test(location.pathname)) localStorage.setItem('tatc:self', '1');
    else if (!localStorage.getItem('tatc:self')) {
      let v = localStorage.getItem('tatc:vid'); if (!v) { v = Array.from(crypto.getRandomValues(new Uint8Array(10)), x => (x % 36).toString(36)).join('') + Date.now().toString(36); localStorage.setItem('tatc:vid', v); }
      fetch('/api/hit', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ v, r: document.referrer }) }).catch(() => {});
    }
  } catch (e) {}
  const h = document.createElement('header'); h.className = 'site-header'; h.innerHTML = headerHTML(active); setTimeout(() => window.tatcTheme && window.tatcTheme.paint());
  document.body.prepend(h);
  const f = document.createElement('footer'); f.className = 'site-footer'; f.innerHTML = footerHTML();
  if (!document.getElementById('fab') && !/(tao-de|quan-tri|ket-qua|tron-de|tien-ich|de-cua-toi)\.html/.test(location.pathname)) {   // trang công cụ có thanh nút dưới: không hiện nút nổi
    const fab = document.createElement('div'); fab.id = 'fab';
    fab.innerHTML = `<a class="fab zalo" href="https://zalo.me/0985913365" target="_blank" rel="noopener" aria-label="Nhắn Zalo tư vấn"><span class="ic">Zalo</span><b>Nhắn Zalo tư vấn</b></a>
      <a class="fab call" href="tel:0985913365" aria-label="Gọi 0985 913 365"><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z"/></svg></span><b>0985 913 365</b></a>`;
    document.body.appendChild(fab);
    // tới chân trang (đã có thông tin liên hệ) thì ẩn nút nổi để không che chữ, không lặp thông tin
    try { new IntersectionObserver(es => es.forEach(x => fab.classList.toggle('away', x.isIntersecting)), { rootMargin: '0px 0px -40px 0px' }).observe(f); } catch (e) {}
  }
  document.body.appendChild(f);
  mobileNav(active);
  document.addEventListener('click', e => { if (e.target.closest('[data-login]')) { $('#mnav')?.classList.add('hide'); login(); } });
  document.addEventListener('click', e => {
    const need = e.target.closest('[data-need-login]');
    if (need && !state.user) { e.preventDefault(); askLogin(need.dataset.needLogin || 'Đăng nhập để làm bài'); }
  });
  ensureFirebase();
  return state;
}
/* Thông báo sau khi chuyển trang (ví dụ: lưu đề xong → về danh sách đề) + tô sáng dòng vừa lưu */
(function flash() {
  let f = null; try { f = JSON.parse(sessionStorage.getItem('tatc:flash') || 'null'); sessionStorage.removeItem('tatc:flash'); } catch (e) {}
  if (!f) return;
  import('./dialog.js').then(d => d.tell(f.title, { message: f.msg, icon: 'check', tone: 'ok', ok: 'Xem đề trong danh sách' }));
  if (!f.id) return;
  let n = 0; const t = setInterval(() => {
    const el = document.querySelector(`[data-edit="${f.id}"],[data-give="${f.id}"],[data-del="${f.id}"]`);
    if (el || ++n > 40) { clearInterval(t); }
    if (el) { const row = el.closest('.row') || el; row.classList.add('just-saved'); setTimeout(() => row.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300); setTimeout(() => row.classList.remove("just-saved"), 9000); }
  }, 250);
})();
export const param = k => new URLSearchParams(location.search).get(k);

/* ---------- Bảo vệ nội dung: chặn sao chép, chuột phải, in, lưu trang ----------
   Vẫn cho sao chép / dán trong các ô nhập liệu (ô soạn đề, ô viết câu trả lời…).
   Không chặn được chụp màn hình; đây là lớp ngăn sao chép thông thường. */
(() => {
  if (window.__protected) return; window.__protected = true;
  const elOf = n => n && (n.nodeType === 1 ? n : n.parentElement);
  const EDIT = n => { const el = elOf(n); return !!(el && el.closest && el.closest('input,textarea,select,[contenteditable="true"],.rt')); };
  let last = 0;
  const say = () => { if (Date.now() - last < 2500) return; last = Date.now(); (window.__protectToast || toast)('Nội dung thuộc bản quyền Tiếng Anh Thầy Cường, không sao chép được.'); };
  const NOTE = 'Nội dung thuộc bản quyền Tiếng Anh Thầy Cường (tienganhthaycuong.vn). Nghiêm cấm sao chép, bán lại.';
  const inEdit = e => EDIT(e.target) && (EDIT(document.activeElement) || e.type === 'selectstart');
  const block = e => { if (inEdit(e)) return; e.preventDefault(); e.stopImmediatePropagation(); try { e.clipboardData && e.clipboardData.setData('text/plain', NOTE); } catch (er) {} say(); };
  ['copy', 'cut'].forEach(ev => { document.addEventListener(ev, block, true); window.addEventListener(ev, block, true); });
  ['selectstart', 'dblclick'].forEach(ev => document.addEventListener(ev, e => { const el = elOf(e.target); if (!EDIT(e.target) && !(el && el.closest('.allow-select') && !document.body.classList.contains('nodict'))) e.preventDefault(); }, true));
  document.addEventListener('contextmenu', e => { if (!EDIT(e.target)) e.preventDefault(); }, true);
  document.addEventListener('dragstart', e => { if (!EDIT(e.target)) e.preventDefault(); }, true);
  document.addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && 'ijc'.includes(k)) || (e.metaKey && e.altKey && 'ijc'.includes(k))) { e.preventDefault(); say(); return; }   // phím mở công cụ nhà phát triển (chỉ cản được người dùng thường)
    if ((e.ctrlKey && (k === 'insert')) || (e.shiftKey && k === 'delete' && !EDIT(e.target))) { if (!EDIT(e.target)) { e.preventDefault(); say(); } return; }
    if (!(e.ctrlKey || e.metaKey)) return;
    if (k === 's' || k === 'p' || (k === 'u' && !EDIT(e.target)) || ((k === 'c' || k === 'x' || k === 'a') && !EDIT(e.target))) { e.preventDefault(); say(); }
  }, true);
  const st = document.createElement('style');
  st.textContent = 'html,body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}input,textarea,select,[contenteditable="true"],[contenteditable="true"] *,.rt,.rt *,.allow-select{-webkit-user-select:text;user-select:text}img,svg{-webkit-user-drag:none;user-drag:none}@media print{body>*{display:none!important}body:before{content:"Nội dung thuộc bản quyền Tiếng Anh Thầy Cường – không in được.";display:block;padding:40px;font:18px sans-serif}}';
  document.head.appendChild(st);
})();

// Thư viện dùng chung cho máy chủ (Cloudflare Pages Functions + D1).
export const PROJECT_ID = 'tieng-anh-thay-cuong';
export const ADMIN_EMAIL = 'phamvietcuongpvc070699@gmail.com';

export const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
export const err = (status, message) => json({ error: message }, status);
export const now = () => Date.now();
export const uid8 = (n = 12) => { const a = 'abcdefghijkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => a[x % a.length]).join(''); };

/* ---------- Xác thực đăng nhập Google (Firebase ID token, RS256) ---------- */
const JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let keys = null, keysExp = 0;
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
async function getKeys() {
  if (keys && Date.now() < keysExp) return keys;
  const r = await fetch(JWKS, { cf: { cacheTtl: 3600 } });
  const j = await r.json(); const k = {};
  for (const x of j.keys || []) k[x.kid] = await crypto.subtle.importKey('jwk', x, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  keys = k; keysExp = Date.now() + 3600e3; return k;
}
export async function verifyIdToken(token, project = PROJECT_ID, keyset) {
  const [h, p, s] = String(token || '').split('.'); if (!s) throw new Error('bad-token');
  const head = JSON.parse(new TextDecoder().decode(b64u(h))), pay = JSON.parse(new TextDecoder().decode(b64u(p)));
  if (head.alg !== 'RS256') throw new Error('bad-alg');
  const t = Math.floor(Date.now() / 1000);
  if (pay.aud !== project || pay.iss !== `https://securetoken.google.com/${project}` || !pay.sub || pay.exp < t || pay.iat > t + 300) throw new Error('bad-claims');
  const ks = keyset || await getKeys(), key = ks[head.kid]; if (!key) throw new Error('bad-kid');
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(h + '.' + p));
  if (!ok) throw new Error('bad-signature');
  return { uid: pay.sub, email: pay.email || '', email_verified: !!pay.email_verified, name: pay.name || '', picture: pay.picture || '' };
}
/** Người dùng của yêu cầu (hoặc null). env.AUTH_MODE='test' chỉ dùng khi chạy thử trên máy. */
export async function authUser(request, env) {
  const h = request.headers.get('authorization') || ''; const tok = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!tok) return null;
  try {
    const local = /^(localhost|127\.0\.0\.1)$/.test(new URL(request.url).hostname);   // chế độ thử chỉ chạy trên máy cá nhân, không bao giờ trên tên miền thật
    const test = env.AUTH_MODE === 'test' && local;
    const u = test && tok.startsWith('test:') ? JSON.parse(decodeURIComponent(tok.slice(5))) : await verifyIdToken(tok);
    u.isAdmin = u.email === (test && env.TEST_ADMIN || ADMIN_EMAIL) && u.email_verified;
    return u;
  } catch (e) { return null; }
}

/* ---------- Cơ sở dữ liệu ---------- */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users(uid TEXT PRIMARY KEY, email TEXT, name TEXT, photo TEXT, grade TEXT, province TEXT, school TEXT, role TEXT DEFAULT 'student', teacher_request INTEGER DEFAULT 0, teach_school TEXT, consent_at INTEGER, created_at INTEGER, updated_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS content(id TEXT PRIMARY KEY, kind TEXT, lop TEXT, topic TEXT, title TEXT, status TEXT DEFAULT 'published', ord INTEGER, meta TEXT, body TEXT, src TEXT, created_at INTEGER, updated_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS content_kind ON content(kind, lop)`,
  `CREATE TABLE IF NOT EXISTS my_exams(id TEXT PRIMARY KEY, owner TEXT, title TEXT, lop TEXT, minutes INTEGER, folder TEXT, status TEXT, count INTEGER, src TEXT, data TEXT, created_at INTEGER, updated_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS my_exams_owner ON my_exams(owner)`,
  `CREATE TABLE IF NOT EXISTS words(id TEXT PRIMARY KEY, owner TEXT, term TEXT, ipa TEXT, mean TEXT, src TEXT, created_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS words_owner ON words(owner)`,
  `CREATE TABLE IF NOT EXISTS my_decks(id TEXT PRIMARY KEY, owner TEXT, name TEXT, cards TEXT, count INTEGER, created_at INTEGER, updated_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS my_decks_owner ON my_decks(owner)`,
  `CREATE TABLE IF NOT EXISTS assignments(id TEXT PRIMARY KEY, owner TEXT, owner_name TEXT, exam_id TEXT, title TEXT, class_name TEXT, opens_at INTEGER, closes_at INTEGER, attempts INTEGER, show_answers INTEGER, minutes INTEGER, count INTEGER, data TEXT, closed INTEGER DEFAULT 0, created_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS assign_owner ON assignments(owner)`,
  `CREATE TABLE IF NOT EXISTS results(id TEXT PRIMARY KEY, uid TEXT, name TEXT, email TEXT, school TEXT, grade TEXT, src TEXT, ref TEXT, title TEXT, lop TEXT, mode TEXT, right_n INTEGER, total INTEGER, score REAL, used INTEGER, leaves INTEGER, answers TEXT, created_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS results_uid ON results(uid, created_at)`,
  `CREATE INDEX IF NOT EXISTS results_ref ON results(src, ref)`,
  `CREATE TABLE IF NOT EXISTS classes(id TEXT PRIMARY KEY, owner TEXT, owner_name TEXT, name TEXT, code TEXT, created_at INTEGER)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS classes_code ON classes(code)`,
  `CREATE INDEX IF NOT EXISTS classes_owner ON classes(owner)`,
  `CREATE TABLE IF NOT EXISTS class_members(class_id TEXT, uid TEXT, name TEXT, email TEXT, joined_at INTEGER, PRIMARY KEY(class_id, uid))`,
  `CREATE INDEX IF NOT EXISTS cm_uid ON class_members(uid)`,
  `CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY, src TEXT, ref TEXT, title TEXT, owner TEXT, n INTEGER, qtext TEXT, reason TEXT, note TEXT, uid TEXT, name TEXT, status TEXT DEFAULT 'open', created_at INTEGER, handled_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS reports_owner ON reports(owner, status)`,
  `CREATE TABLE IF NOT EXISTS srs(uid TEXT PRIMARY KEY, data TEXT, updated_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS ai_usage(uid TEXT, day TEXT, n INTEGER DEFAULT 0, PRIMARY KEY(uid, day))`,
  `CREATE TABLE IF NOT EXISTS exam_pauses(uid TEXT, key TEXT, data TEXT, updated_at INTEGER, PRIMARY KEY(uid, key))`,
  `CREATE TABLE IF NOT EXISTS visits(day TEXT, vid TEXT, pv INTEGER DEFAULT 1, src TEXT DEFAULT 'direct', PRIMARY KEY(day, vid))`,
];
let ready = false;
export async function db(env) {
  if (!env.DB) throw Object.assign(new Error('no-db'), { status: 503 });
  if (!ready) { await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))); try { await env.DB.prepare('ALTER TABLE results ADD COLUMN review TEXT').run(); } catch (e) { /* cột đã có */ } try { await env.DB.prepare('ALTER TABLE words ADD COLUMN ref TEXT').run(); } catch (e) { /* cột đã có */ } try { await env.DB.prepare('ALTER TABLE assignments ADD COLUMN shuffle INTEGER DEFAULT 0').run(); } catch (e) { /* cột đã có */ } try { await env.DB.prepare('ALTER TABLE assignments ADD COLUMN class_id TEXT').run(); } catch (e) { /* cột đã có */ } ready = true; }
  return env.DB;
}
export const parse = (s, d = null) => { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } };

/* ---------- Chấm điểm (giống trang Làm bài) ---------- */
const plain = h => String(h || '').replace(/<[^>]+>/g, '');
export const NORM = s => plain(s).toLowerCase().replace(/[’‘`´]/g, "'").replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/\bshan't\b/g, 'shall not').replace(/n't\b/g, ' not').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/'m\b/g, ' am').replace(/[.,!?;:"“”()\[\]…]/g, ' ').replace(/\s+/g, ' ').trim();
export function grade(parts, answers) {
  let n = 0, right = 0, total = 0, got = 0, max = 0; const detail = {}, byPart = [];
  parts.forEach((p, pi) => {
    let pr = 0, pt = 0; const w = +p.pts > 0 ? +p.pts : 1;   // điểm mỗi câu của phần (mặc định các câu bằng điểm nhau)
    p.qs.forEach(q => {
      n++; const a = answers[n], meta = q[4] || {};
      let ok = false;
      if (meta.essay) { detail[n] = { ok: false, essay: true, ans: [], exp: q[3] || '' }; return; }   // bài viết: giáo viên chấm
      total++; pt++; max += w;
      if (meta.multi) {   // "Choose TWO/THREE letters": 2–3 câu liền nhau, mỗi lựa chọn đúng (không trùng nhau) được 1 điểm
        const A = Array.isArray(q[2]) ? q[2].map(Number) : [];
        if (Array.isArray(a)) ok = a.length === A.length && [...a].map(Number).sort().join() === [...A].sort().join();
        else { ok = a !== undefined && a !== null && a !== '' && A.includes(+a); for (let j = 1; ok && j <= (meta.pair || 0); j++) if (+answers[n - j] === +a) ok = false; }
      }
      else if (meta.w) {
        const v = String(a ?? '').trim();
        if (v) { const x = NORM(v), y = NORM((meta.stem ? meta.stem + ' ' : '') + v); ok = (q[2] || []).some(t => [t.replace(/\([^)]*\)/g, ' '), t.replace(/[()]/g, ' ')].some(c => { const z = NORM(c); return z === x || z === y; })); }
      } else ok = a !== undefined && a !== null && a !== '' && +a === q[2];
      if (ok) { right++; pr++; got += w; }
      detail[n] = { ok, ans: q[2], exp: q[3] || '' };
    });
    byPart.push({ name: p.name, topic: p.topic || '', right: pr, total: pt });
  });
  return { right, total, score: max ? Math.round(got / max * 1000) / 100 : 0, points: Math.round(got * 100) / 100, max: Math.round(max * 100) / 100, detail, byPart };
}
/** Bỏ đáp án và lời giải khỏi đề (gửi cho học sinh khi thi). */
export const strip = parts => parts.map(({ script, ...p }) => ({ ...p, qs: p.qs.map(q => [q[0], q[1], q[4] && (q[4].w || q[4].essay) ? [] : null, '', q[4] ? { ...q[4] } : undefined]) }));

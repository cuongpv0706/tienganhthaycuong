// Máy chủ dữ liệu của website: mọi đường dẫn /api/... (trừ /api/dict).
import { json, err, now, uid8, authUser, db, parse, grade, strip, ADMIN_EMAIL } from '../../server/lib.js';
import { cleanBody, cleanMeta } from '../../server/sanitize.js';

const KIND = { news: 'news', docs: 'doc', doc: 'doc', exams: 'exam', exam: 'exam', decks: 'deck', deck: 'deck' };
const LIMIT = { title: 300, text: 2_000_000 };
// Văn bản thường (tên, tiêu đề, ghi chú…): bỏ mọi thứ giống thẻ HTML ngay khi lưu, trang vẫn thoát ký tự khi hiển thị (hai lớp).
const clip = (v, n = 300) => v == null ? null : String(v).replace(/<[a-zA-Z\/!?][^>]*>?/g, '').slice(0, n);

// ---- chuyển dòng CSDL → đối tượng gửi về trình duyệt ----
const itemOut = (r, withBody) => {
  const m = parse(r.meta, {}), o = { id: r.id, kind: r.kind, lop: r.lop, topic: r.topic, title: r.title, status: r.status, order: r.ord, createdAt: r.created_at, updatedAt: r.updated_at, ...m };
  if (withBody) { o.body = r.body; if (r.src != null) o.src = r.src; }
  return o;
};
const myExamOut = (r, full) => { const o = { id: r.id, title: r.title, lop: r.lop, minutes: r.minutes, folder: r.folder, status: r.status, count: r.count, createdAt: r.created_at, updatedAt: r.updated_at }; if (full) { o.src = r.src; o.data = r.data; } return o; };

export async function onRequest(ctx) {
  const { request, env } = ctx;
  try {
    const url = new URL(request.url), seg = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean), M = request.method;
    const D = await db(env), me = await authUser(request, env);
    /* ---- bài nghe (audio) lưu trong Cloudflare R2, binding AUDIO ---- */
    if (seg[0] === 'audio') {
      if (M === 'GET' && seg[1]) {
        if (!env.AUDIO) return err(404, 'Không tìm thấy');
        const key = 'a/' + seg[1].replace(/[^\w.-]/g, ''), rg = request.headers.get('range');
        let range; const m = rg && rg.match(/bytes=(\d*)-(\d*)/);
        if (m) { const h = await env.AUDIO.head(key); if (!h) return err(404, 'Không tìm thấy'); const st = m[1] ? +m[1] : Math.max(0, h.size - +m[2]), en = m[1] && m[2] ? Math.min(+m[2], h.size - 1) : h.size - 1; range = { offset: st, length: en - st + 1 }; }
        const o = await env.AUDIO.get(key, range ? { range } : {}); if (!o) return err(404, 'Không tìm thấy');
        const hd = new Headers({ 'content-type': o.httpMetadata?.contentType || 'audio/mpeg', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable', etag: o.httpEtag });
        if (range) { hd.set('content-range', `bytes ${range.offset}-${range.offset + range.length - 1}/${o.size}`); hd.set('content-length', String(range.length)); return new Response(o.body, { status: 206, headers: hd }); }
        hd.set('content-length', String(o.size)); return new Response(o.body, { headers: hd });
      }
      if (M === 'POST') {
        if (!me) return err(401, 'Cần đăng nhập');
        const pr = await D.prepare('SELECT role FROM users WHERE uid=?').bind(me.uid).first();
        if (!me.isAdmin && pr?.role !== 'teacher') return err(403, 'Chỉ giáo viên');
        if (!env.AUDIO) return err(503, 'Kho lưu bài nghe (R2) chưa được bật. Thầy cô dùng tạm cách dán link Google Drive hoặc YouTube.');
        const ct = (request.headers.get('content-type') || '').toLowerCase(), len = +request.headers.get('content-length') || 0;
        if (!/^audio\//.test(ct)) return err(400, 'Chỉ nhận file âm thanh (mp3, m4a, wav, ogg).');
        if (len > 60 * 1024 * 1024) return err(413, 'File quá lớn (tối đa 60 MB). Hãy nén mp3 ở 64–128 kbps.');
        const ext = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm' }[ct.split(';')[0]] || 'mp3';
        const id = uid8(16) + '.' + ext;
        const buf = await request.arrayBuffer(); if (buf.byteLength > 60 * 1024 * 1024) return err(413, 'File quá lớn (tối đa 60 MB).');
        if (!buf.byteLength) return err(400, 'File rỗng');
        await env.AUDIO.put('a/' + id, buf, { httpMetadata: { contentType: ({ 'audio/mp3': 'audio/mpeg', 'audio/x-m4a': 'audio/mp4', 'audio/x-wav': 'audio/wav' })[ct.split(';')[0]] || ct.split(';')[0].replace(/[^a-z0-9.+\/-]/g, '') }, customMetadata: { owner: me.uid, name: clip(url.searchParams.get('name'), 120) || '' } });
        return json({ url: '/api/audio/' + id, size: buf.byteLength });
      }
      return err(405, 'Không hỗ trợ');
    }
    const body = M === 'GET' || M === 'DELETE' ? {} : await request.json().catch(() => ({}));
    const need = () => { if (!me) throw Object.assign(new Error('Cần đăng nhập'), { status: 401 }); };
    const profile = async () => me ? await D.prepare('SELECT * FROM users WHERE uid=?').bind(me.uid).first() : null;
    const isTeacher = async () => me && (me.isAdmin || (await profile())?.role === 'teacher');
    const admin = () => { need(); if (!me.isAdmin) throw Object.assign(new Error('Chỉ quản trị'), { status: 403 }); };
    const teacher = async () => { need(); if (!(await isTeacher())) throw Object.assign(new Error('Chỉ giáo viên'), { status: 403 }); };
    const [a, b, c] = seg;

    /* ================= Đếm truy cập (không lưu IP, chỉ mã ngẫu nhiên của trình duyệt) ================= */
    if (a === 'hit' && M === 'POST') {
      const v = String(body.v || ''), ua = request.headers.get('user-agent') || '';
      if (!/^[a-z0-9]{12,32}$/.test(v) || /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|monitor/i.test(ua)) return json({ ok: true });
      let host = ''; try { host = new URL(String(body.r || '')).hostname.replace(/^www\./, ''); } catch (e) {}
      const own = url.hostname.replace(/^www\./, '');
      const src = !host || host === own ? 'direct' : /(^|\.)(google|bing|coccoc|duckduckgo|yahoo|yandex|baidu)\./.test(host) || host === 'cc.coccoc.com' ? 'search' : /(^|\.)(facebook|fb|zalo|youtube|youtu|tiktok|instagram|t|twitter|x|messenger|lnkd|linkedin)\.(com|me|be|co|gg|in)$/.test(host) || host === 'l.facebook.com' ? 'social' : 'other';
      const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
      await D.prepare("INSERT INTO visits(day,vid,pv,src) VALUES(?,?,1,?) ON CONFLICT(day,vid) DO UPDATE SET pv=pv+1, src=CASE WHEN visits.src='direct' THEN excluded.src ELSE visits.src END").bind(day, v, src).run();
      if (Math.random() < 0.01) await D.prepare('DELETE FROM visits WHERE day<?').bind(new Date(Date.now() + 7 * 3600e3 - 120 * 864e5).toISOString().slice(0, 10)).run();
      return json({ ok: true });
    }
    if (a === 'admin' && b === 'traffic' && M === 'GET') {
      admin();
      const n = 30, vn = Date.now() + 7 * 3600e3, from = new Date(vn - (n - 1) * 864e5).toISOString().slice(0, 10);
      const { results } = await D.prepare("SELECT day, COUNT(*) AS visitors, SUM(pv) AS views, SUM(src='search') AS search, SUM(src='social') AS social FROM visits WHERE day>=? GROUP BY day").bind(from).all();
      const map = Object.fromEntries(results.map(r => [r.day, r])), days = [];
      for (let i = n - 1; i >= 0; i--) { const d = new Date(vn - i * 864e5).toISOString().slice(0, 10), r = map[d] || {}; days.push({ day: d, visitors: r.visitors || 0, views: r.views || 0, search: r.search || 0, social: r.social || 0 }); }
      const first = await D.prepare('SELECT MIN(day) AS d FROM visits').first();
      return json({ days, since: first && first.d || null });
    }

    /* ================= Hồ sơ ================= */
    if (a === 'me') {
      need();
      if (M === 'GET') { const p = await profile(); return json({ uid: me.uid, email: me.email, isAdmin: me.isAdmin, profile: p, role: me.isAdmin ? 'admin' : p ? p.role : null }); }
      if (M === 'PUT') {
        const p = await profile(), t = now();
        const f = { name: clip(body.name, 80), grade: clip(body.grade, 10), province: clip(body.province, 60), school: clip(body.school, 120) };
        if (!p) {
          if (!body.consent) return err(400, 'Cần đồng ý chính sách bảo vệ dữ liệu');
          await D.prepare('INSERT INTO users(uid,email,name,photo,grade,province,school,role,teacher_request,teach_school,consent_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
            .bind(me.uid, me.email, f.name || me.name, clip(me.picture, 500), f.grade, f.province, f.school, 'student', body.teacherRequest ? 1 : 0, clip(body.teachSchool, 120), t, t, t).run();
        } else {
          await D.prepare('UPDATE users SET name=COALESCE(?,name), grade=COALESCE(?,grade), province=COALESCE(?,province), school=COALESCE(?,school), teacher_request=CASE WHEN ? THEN 1 ELSE teacher_request END, teach_school=COALESCE(?,teach_school), photo=?, updated_at=? WHERE uid=?')
            .bind(f.name, f.grade, f.province, f.school, body.teacherRequest ? 1 : 0, clip(body.teachSchool, 120), clip(me.picture, 500), t, me.uid).run();
        }
        return json({ ok: true, profile: await profile() });
      }
      if (M === 'DELETE') {   // xóa tài khoản và toàn bộ dữ liệu cá nhân
        await D.batch(['DELETE FROM results WHERE uid=?', 'DELETE FROM words WHERE owner=?', 'DELETE FROM my_decks WHERE owner=?', 'DELETE FROM my_exams WHERE owner=?', 'DELETE FROM class_members WHERE uid=?', 'DELETE FROM srs WHERE uid=?', 'DELETE FROM class_members WHERE class_id IN (SELECT id FROM classes WHERE owner=?)', 'DELETE FROM classes WHERE owner=?', 'DELETE FROM users WHERE uid=?'].map(q => D.prepare(q).bind(me.uid)));
        return json({ ok: true });
      }
    }

    /* ================= Nội dung công khai ================= */
    if (a === 'catalog' && M === 'GET') {
      const kind = KIND[url.searchParams.get('kind')], lop = url.searchParams.get('lop'), all = url.searchParams.get('all') && me && me.isAdmin;
      if (!kind) return err(400, 'kind?');
      let q = 'SELECT id,kind,lop,topic,title,status,ord,meta,created_at,updated_at FROM content WHERE kind=?', args = [kind];
      if (lop) { q += ' AND lop=?'; args.push(lop); }
      if (!all) q += " AND status!='draft'";
      q += ' ORDER BY COALESCE(ord,999), created_at DESC LIMIT 500';
      const { results } = await D.prepare(q).bind(...args).all();
      return json({ items: results.map(r => itemOut(r)) }, 200, all ? {} : { 'cache-control': 'public, max-age=60' });
    }
    if (a === 'deckexams' && M === 'GET') {   // đề nào có bộ thẻ gắn kèm: { map: { examId: [{id,name,lop,topic,count}] } }
      const { results } = await D.prepare("SELECT id,lop,topic,title,meta,body FROM content WHERE kind='deck' AND status!='draft' AND meta LIKE '%\"exam\":\"_%'").all();
      const map = {};
      for (const r of results) { const m = parse(r.meta, {}); if (!m.exam) continue; (map[m.exam] = map[m.exam] || []).push({ id: r.id, name: m.name || r.title, lop: r.lop, topic: r.topic, count: parse(r.body, []).length }); }
      return json({ map }, 200, { 'cache-control': 'public, max-age=60' });
    }
    if (a === 'examvocab' && b && M === 'GET') {   // từ vựng của một đề: gộp các bộ thẻ đã gắn với đề đó
      const id = String(b).slice(0, 60);
      const { results } = await D.prepare("SELECT body,meta FROM content WHERE kind='deck' AND status!='draft' AND meta LIKE ?").bind('%"exam":"' + id.replace(/[%_"\\]/g, '') + '"%').all();
      const seen = new Set(), cards = [];
      for (const r of results) { if (parse(r.meta, {}).exam !== id) continue; for (const c of parse(r.body, [])) { const k = String(c.w || '').trim().toLowerCase(); if (!k || seen.has(k)) continue; seen.add(k); cards.push({ w: c.w, ipa: c.ipa || '', pos: c.pos || '', vi: c.vi || '', ex: c.ex || '' }); } }
      return json({ cards }, 200, { 'cache-control': 'public, max-age=60' });
    }
    if (a === 'item' && b && M === 'GET') {
      const r = await D.prepare('SELECT * FROM content WHERE id=?').bind(b).first();
      if (!r || (r.status === 'draft' && !(me && me.isAdmin))) return err(404, 'Không tìm thấy');
      const o = itemOut(r, true);
      if (r.kind === 'exam') {
        const parts = parse(r.body, []), mode = url.searchParams.get('mode');
        o.data = mode === 'luyen' || mode === 'day' || (me && me.isAdmin) ? parts : strip(parts);
        o.graded = mode === 'luyen' || mode === 'day' || (me && me.isAdmin) ? 'client' : 'server';
        delete o.body; if (!(me && me.isAdmin)) delete o.src;
      } else if (r.kind === 'deck') { o.cards = parse(r.body, []); delete o.body; }
      return json(o);
    }

    /* ================= Quản trị nội dung ================= */
    if (a === 'admin') {
      admin();
      if (b === 'content') {
        if (M === 'POST' || M === 'PUT') {
          const kind = KIND[body.kind], id = M === 'PUT' ? c : 'c' + uid8(), t = now();
          if (!kind) return err(400, 'kind?');
          const { lop = null, topic = null, title = '', status = 'published', order = null, body: bd = null, src = null, ...meta } = body.data || {};
          delete meta.kind; delete meta.id;
          const bdc = cleanBody(bd), metac = cleanMeta(meta);
          if (M === 'POST') await D.prepare('INSERT INTO content(id,kind,lop,topic,title,status,ord,meta,body,src,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id, kind, lop, topic, clip(title), status, order, JSON.stringify(metac), bdc, src, t, t).run();
          else await D.prepare('UPDATE content SET lop=?,topic=?,title=?,status=?,ord=?,meta=?,body=COALESCE(?,body),src=COALESCE(?,src),updated_at=? WHERE id=?').bind(lop, topic, clip(title), status, order, JSON.stringify(metac), bdc, src, t, id).run();
          return json({ id });
        }
        if (M === 'DELETE' && c) { await D.prepare('DELETE FROM content WHERE id=?').bind(c).run(); return json({ ok: true }); }
      }
      if (b === 'users') {
        if (M === 'GET') { const { results } = await D.prepare('SELECT uid,email,name,grade,school,province,role,teacher_request,teach_school,created_at FROM users ORDER BY teacher_request DESC, created_at DESC LIMIT 2000').all(); return json({ items: results }); }
        if (M === 'PUT' && c) {
          if (!['student', 'teacher'].includes(body.role || 'student')) return err(400, 'role?');
          await D.prepare('UPDATE users SET role=COALESCE(?,role), teacher_request=?, updated_at=? WHERE uid=?').bind(body.role || null, body.teacherRequest ? 1 : 0, now(), c).run();
          return json({ ok: true });
        }
      }
      if (b === 'stats' && M === 'GET') {
        const q = s => D.prepare(s).first();
        return json({ users: (await q('SELECT COUNT(*) n FROM users')).n, teachers: (await q("SELECT COUNT(*) n FROM users WHERE role='teacher'")).n, results: (await q('SELECT COUNT(*) n FROM results')).n, today: (await D.prepare('SELECT COUNT(*) n FROM results WHERE created_at>?').bind(now() - 864e5).first()).n });
      }
      if (b === 'import' && M === 'POST') {   // chuyển dữ liệu từ Firebase
        const t = now(), st = [];
        for (const x of body.content || []) { const { id, kind, lop = null, topic = null, title = '', status = 'published', order = null, body: bd = null, src = null, createdAt, updatedAt, ...meta } = x; if (!KIND[kind]) continue; st.push(D.prepare('INSERT OR REPLACE INTO content(id,kind,lop,topic,title,status,ord,meta,body,src,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id, KIND[kind], lop, topic, clip(title), status, order, JSON.stringify(cleanMeta(meta)), cleanBody(bd), src, createdAt || t, updatedAt || t)); }
        for (const u of body.users || []) st.push(D.prepare('INSERT OR IGNORE INTO users(uid,email,name,photo,grade,province,school,role,teacher_request,teach_school,consent_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(u.uid, u.email || '', u.name || '', u.photo || '', u.grade || '', u.province || '', u.school || '', u.role === 'teacher' ? 'teacher' : 'student', u.teacherRequest ? 1 : 0, u.teachSchool || '', null, u.createdAt || t, t));
        for (const e of body.myExams || []) st.push(D.prepare('INSERT OR REPLACE INTO my_exams(id,owner,title,lop,minutes,folder,status,count,src,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(e.id, e.owner, clip(e.title), e.lop || '', e.minutes || 45, e.folder || '', e.status || 'published', e.count || 0, e.src || '', cleanBody(typeof e.data === 'string' ? e.data : e.data ? JSON.stringify(e.data) : '[]'), e.createdAt || t, e.updatedAt || t));
        for (const w of body.words || []) st.push(D.prepare('INSERT OR REPLACE INTO words(id,owner,term,ipa,mean,src,created_at) VALUES(?,?,?,?,?,?,?)').bind(w.id, w.owner, w.term || '', w.ipa || '', w.mean || '', w.from || '', w.createdAt || t));
        for (const r of body.results || []) st.push(D.prepare('INSERT OR REPLACE INTO results(id,uid,name,email,school,grade,src,ref,title,lop,mode,right_n,total,score,used,leaves,answers,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(r.id, r.uid, '', '', '', '', 'pub', r.examId || '', r.title || '', r.lop || '', r.mode || 'thi', r.right || 0, r.total || 0, r.score || 0, r.used || 0, r.leaves || 0, null, r.createdAt || t));
        for (let i = 0; i < st.length; i += 50) await D.batch(st.slice(i, i + 50));
        return json({ ok: true, rows: st.length });
      }
    }

    /* ================= Đề riêng của giáo viên + từ vựng ================= */
    if (a === 'my') {
      if (b === 'pause') {   // bài thi thật đang tạm dừng: lưu bài làm + thời gian còn lại
        need(); const key = String(url.searchParams.get('key') || body.key || '').slice(0, 80); if (!/^[a-z]:[\w-]{1,70}$/i.test(key)) return err(400, 'key?');
        if (M === 'GET') { const r = await D.prepare('SELECT data FROM exam_pauses WHERE uid=? AND key=?').bind(me.uid, key).first(); return json({ data: r ? parse(r.data, null) : null }); }
        if (M === 'PUT') { const raw = JSON.stringify(body.data || {}); if (raw.length > 200000) return err(413, 'Quá lớn'); await D.prepare('INSERT INTO exam_pauses(uid,key,data,updated_at) VALUES(?,?,?,?) ON CONFLICT(uid,key) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at').bind(me.uid, key, raw, now()).run(); return json({ ok: true }); }
        if (M === 'DELETE') { await D.prepare('DELETE FROM exam_pauses WHERE uid=? AND key=?').bind(me.uid, key).run(); return json({ ok: true }); }
      }
      need();
      if (b === 'results' && M === 'GET' && c) {
        const r = await D.prepare('SELECT * FROM results WHERE id=? AND uid=?').bind(c, me.uid).first(); if (!r) return err(404, 'Không tìm thấy bài làm');
        let parts = null, show = true, minutes = 45, lop = r.lop;
        if (r.src === 'pub') { const e = await D.prepare("SELECT body,meta,lop FROM content WHERE id=? AND kind='exam'").bind(r.ref).first(); if (e) { parts = parse(e.body, []); minutes = parse(e.meta, {}).minutes || 30; } }
        else if (r.src === 'assign') { const as = await D.prepare('SELECT data,show_answers,minutes FROM assignments WHERE id=?').bind(r.ref).first(); if (as) { parts = parse(as.data, []); show = !!as.show_answers; minutes = as.minutes; } }
        if (!parts) return err(404, 'Đề của bài làm này đã bị xóa nên không xem lại được');
        const answers = parse(r.answers, {}), g = grade(parts, answers);
        return json({ id: r.id, src: r.src, ref: r.ref, title: r.title, lop, mode: r.mode, minutes, used: r.used, leaves: r.leaves, score: r.score, createdAt: r.created_at, answers, showAnswers: show, review: parse(r.review, {}),
          ok: Object.fromEntries(Object.entries(g.detail).map(([k, v]) => [k, v.ok])), data: show ? parts : strip(parts) });
      }
      if (b === 'results' && M === 'GET') { const { results } = await D.prepare('SELECT id,src,ref,title,lop,mode,right_n,total,score,used,leaves,created_at FROM results WHERE uid=? ORDER BY created_at DESC LIMIT 300').bind(me.uid).all(); return json({ items: results.map(r => ({ id: r.id, src: r.src, examId: r.ref, title: r.title, lop: r.lop, mode: r.mode, right: r.right_n, total: r.total, score: r.score, used: r.used, leaves: r.leaves, createdAt: r.created_at })) }); }
      if (b === 'decks') {   // bộ thẻ riêng của học sinh (giống bộ thẻ của quản trị: từ | phiên âm | từ loại | nghĩa | ví dụ)
        need();
        const cards = arr => (Array.isArray(arr) ? arr : []).slice(0, 500).map(x => ({ w: clip(x && x.w, 100) || '', ipa: clip(x && x.ipa, 100) || '', pos: clip(x && x.pos, 30) || '', vi: clip(x && x.vi, 300) || '', ex: clip(x && x.ex, 300) || '' })).filter(x => x.w.trim() && x.vi.trim());
        if (M === 'GET' && !c) { const { results } = await D.prepare('SELECT id,name,count,created_at,updated_at FROM my_decks WHERE owner=? ORDER BY updated_at DESC LIMIT 100').bind(me.uid).all(); return json({ items: results.map(r => ({ id: r.id, name: r.name, count: r.count, createdAt: r.created_at, updatedAt: r.updated_at })) }); }
        if (M === 'GET' && c) { const r = await D.prepare('SELECT * FROM my_decks WHERE id=? AND owner=?').bind(c, me.uid).first(); return r ? json({ id: r.id, name: r.name, cards: parse(r.cards, []), count: r.count }) : err(404, 'Không tìm thấy bộ thẻ'); }
        const t = now();
        if (M === 'POST' || (M === 'PUT' && c)) {
          const cs = cards(body.cards), name = (clip(body.name, 100) || '').trim() || 'Bộ thẻ của tôi';
          if (!cs.length) return err(400, 'Bộ thẻ chưa có thẻ nào (mỗi thẻ cần từ và nghĩa)');
          if (M === 'POST') { const n = (await D.prepare('SELECT COUNT(*) AS n FROM my_decks WHERE owner=?').bind(me.uid).first()).n; if (n >= 30) return err(400, 'Mỗi em tạo tối đa 30 bộ thẻ. Hãy xóa bớt bộ cũ.'); const id = 'd' + uid8(); await D.prepare('INSERT INTO my_decks(id,owner,name,cards,count,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').bind(id, me.uid, name, JSON.stringify(cs), cs.length, t, t).run(); return json({ id }); }
          const r = await D.prepare('UPDATE my_decks SET name=?,cards=?,count=?,updated_at=? WHERE id=? AND owner=?').bind(name, JSON.stringify(cs), cs.length, t, c, me.uid).run(); return json({ id: c });
        }
        if (M === 'DELETE' && c) { await D.prepare('DELETE FROM my_decks WHERE id=? AND owner=?').bind(c, me.uid).run(); return json({ ok: true }); }
      }
      if (b === 'words') {
        if (M === 'GET') { const { results } = await D.prepare('SELECT * FROM words WHERE owner=? ORDER BY created_at DESC LIMIT 1000').bind(me.uid).all(); return json({ items: results.map(w => ({ id: w.id, term: w.term, ipa: w.ipa, mean: w.mean, from: w.src, ref: w.ref || '', createdAt: w.created_at })) }); }
        if (M === 'POST') { const id = 'w' + uid8(); await D.prepare('INSERT INTO words(id,owner,term,ipa,mean,src,ref,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id, me.uid, clip(body.term, 200), clip(body.ipa, 100), clip(body.mean, 500), clip(body.from, 300), clip(body.ref, 80) || '', now()).run(); return json({ id }); }
        if (M === 'PUT' && c) { await D.prepare('UPDATE words SET mean=COALESCE(?,mean) WHERE id=? AND owner=?').bind(clip(body.mean, 500), c, me.uid).run(); return json({ ok: true }); }
        if (M === 'DELETE' && c) { await D.prepare('DELETE FROM words WHERE id=? AND owner=?').bind(c, me.uid).run(); return json({ ok: true }); }
      }
      if (b === 'exams') {
        await teacher();
        if (M === 'GET' && !c) { const { results } = await D.prepare('SELECT id,title,lop,minutes,folder,status,count,created_at,updated_at FROM my_exams WHERE owner=? ORDER BY updated_at DESC LIMIT 1000').bind(me.uid).all(); return json({ items: results.map(r => myExamOut(r)) }); }
        if (M === 'GET' && c) { const r = await D.prepare('SELECT * FROM my_exams WHERE id=? AND owner=?').bind(c, me.uid).first(); return r ? json(myExamOut(r, true)) : err(404, 'Không tìm thấy'); }
        const d = body.data || {}, t = now();
        if (d.data != null && typeof d.data !== 'string') d.data = JSON.stringify(d.data);
        if ((d.data || '').length > LIMIT.text) return err(413, 'Đề quá lớn');
        if (d.data != null) d.data = cleanBody(d.data);
        if (M === 'POST') { const id = 'e' + uid8(); await D.prepare('INSERT INTO my_exams(id,owner,title,lop,minutes,folder,status,count,src,data,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id, me.uid, clip(d.title), clip(d.lop, 10), d.minutes || 45, clip(d.folder, 80), d.status || 'draft', d.count || 0, d.src || '', d.data || '[]', t, t).run(); return json({ id }); }
        if (M === 'PUT' && c) { await D.prepare('UPDATE my_exams SET title=COALESCE(?,title),lop=COALESCE(?,lop),minutes=COALESCE(?,minutes),folder=COALESCE(?,folder),status=COALESCE(?,status),count=COALESCE(?,count),src=COALESCE(?,src),data=COALESCE(?,data),updated_at=? WHERE id=? AND owner=?').bind(d.title != null ? clip(d.title) : null, d.lop ?? null, d.minutes ?? null, d.folder ?? null, d.status ?? null, d.count ?? null, d.src ?? null, d.data ?? null, t, c, me.uid).run(); return json({ id: c }); }
        if (M === 'DELETE' && c) { await D.prepare('DELETE FROM my_exams WHERE id=? AND owner=?').bind(c, me.uid).run(); return json({ ok: true }); }
      }
      if (b === 'assignments' && M === 'GET') {
        await teacher();
        const { results } = await D.prepare('SELECT a.id,a.title,a.class_name,a.opens_at,a.closes_at,a.attempts,a.show_answers,a.minutes,a.count,a.closed,a.created_at,(SELECT COUNT(DISTINCT r.uid) FROM results r WHERE r.src=\'assign\' AND r.ref=a.id) AS students,(SELECT ROUND(AVG(r.score),2) FROM results r WHERE r.src=\'assign\' AND r.ref=a.id) AS avg FROM assignments a WHERE a.owner=? ORDER BY a.created_at DESC LIMIT 500').bind(me.uid).all();
        return json({ items: results });
      }
    }

    /* ================= Giao bài qua link ================= */
    if (a === 'assign') {
      if (M === 'POST' && !b) {
        await teacher();
        const ex = await D.prepare('SELECT * FROM my_exams WHERE id=? AND owner=?').bind(body.examId, me.uid).first();
        if (ex && !parse(ex.data, []).some(p => p.qs && p.qs.length)) return err(400, 'Đề chưa có câu hỏi nào');
        if (!ex) return err(404, 'Không tìm thấy đề');
        const p = await profile(), id = uid8(6), t = now();
        let cls = null; if (body.classId) { cls = await D.prepare('SELECT id,name FROM classes WHERE id=? AND owner=?').bind(body.classId, me.uid).first(); if (!cls) return err(404, 'Không tìm thấy lớp'); }
        if (cls) body.className = cls.name;
        await D.prepare('INSERT INTO assignments(id,owner,owner_name,exam_id,title,class_name,opens_at,closes_at,attempts,show_answers,minutes,count,data,closed,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,0,?)')
          .bind(id, me.uid, clip((p && p.name) || me.name || me.email, 80), ex.id, clip(body.title || ex.title), clip(body.className, 80), body.opensAt || t, body.closesAt || null, Math.max(1, Math.min(20, +body.attempts || 1)), body.showAnswers ? 1 : 0, +body.minutes || ex.minutes || 45, ex.count, cleanBody(ex.data), t).run();
        if (body.shuffle) await D.prepare('UPDATE assignments SET shuffle=1 WHERE id=?').bind(id).run();
        if (cls) await D.prepare('UPDATE assignments SET class_id=? WHERE id=?').bind(cls.id, id).run();
        return json({ id });
      }
      if (b) {
        const as = await D.prepare('SELECT * FROM assignments WHERE id=?').bind(b).first();
        if (!as) return err(404, 'Không tìm thấy bài được giao. Kiểm tra lại đường link.');
        const owner = me && (me.uid === as.owner || me.isAdmin);
        if (M === 'GET' && c === 'results') {
          if (!owner) return err(403, 'Chỉ giáo viên giao bài mới xem được kết quả');
          const { results } = await D.prepare('SELECT id,uid,name,email,school,grade,right_n,total,score,used,leaves,answers,review,created_at FROM results WHERE src=\'assign\' AND ref=? ORDER BY created_at').bind(b).all();
          return json({ assignment: { ...as, data: parse(as.data, []) }, results: results.map(r => ({ ...r, answers: parse(r.answers, {}), review: parse(r.review, {}) })) });
        }
        // giáo viên chấm bài viết: { resultId, n, band, comment }
        if (M === 'PUT' && c === 'review') {
          if (!owner) return err(403, 'Chỉ giáo viên giao bài mới chấm được');
          const r = await D.prepare('SELECT review FROM results WHERE id=? AND src=\'assign\' AND ref=?').bind(body.resultId, b).first(); if (!r) return err(404, 'Không tìm thấy bài làm');
          const rv = parse(r.review, {}); rv[String(+body.n)] = { band: clip(body.band, 10), comment: clip(body.comment, 4000), at: now() };
          await D.prepare('UPDATE results SET review=? WHERE id=?').bind(JSON.stringify(rv), body.resultId).run();
          return json({ ok: true, review: rv });
        }
        if (M === 'GET') {
          const t = now(), state = as.closed ? 'closed' : t < as.opens_at ? 'early' : as.closes_at && t > as.closes_at ? 'late' : 'open';
          let used = 0; if (me) used = (await D.prepare('SELECT COUNT(*) n FROM results WHERE src=\'assign\' AND ref=? AND uid=?').bind(b, me.uid).first()).n;
          const o = { id: as.id, title: as.title, teacher: as.owner_name, className: as.class_name, opensAt: as.opens_at, closesAt: as.closes_at, attempts: as.attempts, used, showAnswers: !!as.show_answers, shuffle: !!as.shuffle, minutes: as.minutes, count: as.count, state, isOwner: !!owner };
          if (owner || (me && state === 'open' && used < as.attempts)) o.data = owner ? parse(as.data, []) : strip(parse(as.data, []));
          return json(o);
        }
        if (M === 'PUT' && owner) { await D.prepare('UPDATE assignments SET closed=COALESCE(?,closed), closes_at=COALESCE(?,closes_at), show_answers=COALESCE(?,show_answers), attempts=COALESCE(?,attempts) WHERE id=?').bind(body.closed == null ? null : body.closed ? 1 : 0, body.closesAt ?? null, body.showAnswers == null ? null : body.showAnswers ? 1 : 0, body.attempts ?? null, b).run(); return json({ ok: true }); }
        if (M === 'DELETE' && owner) { await D.batch([D.prepare('DELETE FROM results WHERE src=\'assign\' AND ref=?').bind(b), D.prepare('DELETE FROM assignments WHERE id=?').bind(b)]); return json({ ok: true }); }
      }
    }



    /* ================= Báo câu sai ================= */
    if (a === 'reports') {
      need();
      const REASONS = ['Đáp án sai', 'Có hơn một đáp án đúng', 'Đề khó hiểu hoặc thiếu dữ kiện', 'Lời giải sai', 'Lỗi chính tả', 'Khác'];
      if (M === 'POST' && !b) {
        const src = body.src === 'assign' ? 'assign' : 'exam', ref = clip(body.ref, 60), qtext = clip(String(body.text || '').replace(/\s+/g, ' ').trim(), 400), reason = REASONS.includes(body.reason) ? body.reason : 'Khác';
        if (!ref || !qtext) return err(400, 'Thiếu thông tin câu hỏi');
        let owner = 'admin', title = clip(body.title, 200);
        if (src === 'assign') { const as = await D.prepare('SELECT owner,title FROM assignments WHERE id=?').bind(ref).first(); if (!as) return err(404, 'Không tìm thấy bài'); owner = as.owner; title = as.title; if (as.owner === me.uid) return err(400, 'Thầy cô là người giao bài này'); }
        const day = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), key = me.uid + ':rp';
        await D.prepare('INSERT OR IGNORE INTO ai_usage(uid,day,n) VALUES(?,?,0)').bind(key, day).run();
        const up = await D.prepare('UPDATE ai_usage SET n=n+1 WHERE uid=? AND day=? AND n<20').bind(key, day).run(); if (!(up.meta?.changes ?? up.changes)) return err(429, 'Hôm nay em đã gửi nhiều báo lỗi rồi. Mai em gửi tiếp nhé.');
        if (await D.prepare("SELECT 1 x FROM reports WHERE uid=? AND src=? AND ref=? AND qtext=? AND status='open'").bind(me.uid, src, ref, qtext).first()) return err(409, 'Em đã báo câu này rồi, thầy cô sẽ xem sớm.');
        const p = await profile();
        await D.prepare('INSERT INTO reports(id,src,ref,title,owner,n,qtext,reason,note,uid,name,status,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').bind('r' + uid8(), src, ref, title, owner, +body.n || 0, qtext, reason, clip(body.note, 600), me.uid, clip((p && p.name) || me.name || me.email, 80), 'open', now()).run();
        return json({ ok: true });
      }
      await teacher();
      const mineQ = me.isAdmin ? '1=1' : 'r.owner=?', bind = me.isAdmin ? [] : [me.uid];
      if (M === 'GET' && !b) {
        const st = url.searchParams.get('status') === 'done' ? "r.status<>'open'" : "r.status='open'";
        const { results } = await D.prepare(`SELECT r.*, (SELECT exam_id FROM assignments x WHERE x.id=r.ref AND r.src='assign') AS exam_id FROM reports r WHERE ${mineQ} AND ${st} ORDER BY r.created_at DESC LIMIT 200`).bind(...bind).all();
        const open = (await D.prepare(`SELECT COUNT(*) n FROM reports r WHERE ${mineQ} AND r.status='open'`).bind(...bind).first()).n;
        return json({ items: results, open });
      }
      if (M === 'PUT' && b) {
        const st = ['open', 'fixed', 'dismissed'].includes(body.status) ? body.status : null; if (!st) return err(400, 'Trạng thái không hợp lệ');
        await D.prepare(`UPDATE reports SET status=?, handled_at=? WHERE id=? AND ${me.isAdmin ? '1=1' : 'owner=?'}`).bind(st, now(), b, ...bind).run(); return json({ ok: true });
      }
      return err(405, 'Không hỗ trợ');
    }

    /* ================= Flashcards ôn lặp lại: đồng bộ tiến độ ================= */
    if (a === 'srs') {
      need();
      if (M === 'GET') { const r = await D.prepare('SELECT data,updated_at FROM srs WHERE uid=?').bind(me.uid).first(); return json({ data: r ? parse(r.data, {}) : {}, updatedAt: r ? r.updated_at : 0 }); }
      if (M === 'PUT') {
        const txt = JSON.stringify(body.data && typeof body.data === 'object' ? body.data : {}); if (txt.length > 400_000) return err(413, 'Dữ liệu ôn tập quá lớn');
        await D.prepare('INSERT INTO srs(uid,data,updated_at) VALUES(?,?,?) ON CONFLICT(uid) DO UPDATE SET data=excluded.data, updated_at=excluded.updated_at').bind(me.uid, txt, now()).run(); return json({ ok: true });
      }
      return err(405, 'Không hỗ trợ');
    }

    /* ================= Lớp học ================= */
    if (a === 'classes') {
      need();
      const CODE = () => uid8(6).toUpperCase();
      const own = async id => { const k = await D.prepare('SELECT * FROM classes WHERE id=?').bind(id).first(); return k && (k.owner === me.uid || me.isAdmin) ? k : null; };
      if (M === 'GET' && !b) {
        const mine = (await isTeacher()) ? (await D.prepare('SELECT c.id,c.name,c.code,c.created_at,(SELECT COUNT(*) FROM class_members m WHERE m.class_id=c.id) AS members,(SELECT COUNT(*) FROM assignments x WHERE x.class_id=c.id) AS assignments FROM classes c WHERE c.owner=? ORDER BY c.created_at DESC LIMIT 100').bind(me.uid).all()).results : [];
        const joined = (await D.prepare('SELECT c.id,c.name,c.owner_name AS teacher,m.joined_at,(SELECT COUNT(*) FROM assignments x WHERE x.class_id=c.id) AS assignments FROM class_members m JOIN classes c ON c.id=m.class_id WHERE m.uid=? ORDER BY m.joined_at DESC LIMIT 100').bind(me.uid).all()).results;
        return json({ mine, joined });
      }
      if (M === 'POST' && !b) {
        await teacher();
        const name = clip(body.name, 60); if (!name || !name.trim()) return err(400, 'Nhập tên lớp');
        if ((await D.prepare('SELECT COUNT(*) n FROM classes WHERE owner=?').bind(me.uid).first()).n >= 50) return err(400, 'Mỗi giáo viên tạo tối đa 50 lớp');
        const p = await profile(), id = 'c' + uid8(8), t = now();
        for (let i = 0; i < 6; i++) { try { const code = CODE(); await D.prepare('INSERT INTO classes(id,owner,owner_name,name,code,created_at) VALUES(?,?,?,?,?,?)').bind(id, me.uid, clip((p && p.name) || me.name || me.email, 80), name.trim(), code, t).run(); return json({ id, code }); } catch (e) { if (i === 5) throw e; } }
      }
      if (M === 'POST' && b === 'join') {
        const code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length < 4) return err(400, 'Nhập mã lớp do thầy cô cung cấp');
        const k = await D.prepare('SELECT id,name,owner FROM classes WHERE code=?').bind(code).first();
        if (!k) return err(404, 'Không tìm thấy lớp với mã này. Kiểm tra lại mã nhé.');
        if (k.owner === me.uid) return err(400, 'Đây là lớp của chính thầy cô');
        const p = await profile();
        await D.prepare('INSERT OR IGNORE INTO class_members(class_id,uid,name,email,joined_at) VALUES(?,?,?,?,?)').bind(k.id, me.uid, clip((p && p.name) || me.name || me.email, 80), me.email || '', now()).run();
        return json({ id: k.id, name: k.name });
      }
      if (b && b !== 'join') {
        const k = await D.prepare('SELECT * FROM classes WHERE id=?').bind(b).first();
        if (!k) return err(404, 'Không tìm thấy lớp');
        const owner = k.owner === me.uid || me.isAdmin;
        const member = owner || !!(await D.prepare('SELECT 1 x FROM class_members WHERE class_id=? AND uid=?').bind(b, me.uid).first());
        if (!member) return err(403, 'Em chưa tham gia lớp này');
        if (M === 'GET' && !c) {
          const as = (await D.prepare('SELECT id,title,opens_at,closes_at,attempts,minutes,count,closed,created_at FROM assignments WHERE class_id=? ORDER BY created_at DESC LIMIT 200').bind(b).all()).results;
          const ids = as.map(x => x.id), ph = ids.map(() => '?').join(',');
          const rs = ids.length ? (await D.prepare(`SELECT uid,ref,MAX(score) AS best,COUNT(*) AS n,MAX(created_at) AS last FROM results WHERE src='assign' AND ref IN (${ph}) ${owner ? '' : 'AND uid=?'} GROUP BY uid,ref`).bind(...ids, ...(owner ? [] : [me.uid])).all()).results : [];
          const o = { id: k.id, name: k.name, teacher: k.owner_name, isOwner: !!owner, assignments: as, results: rs };
          if (owner) { o.code = k.code; o.members = (await D.prepare('SELECT uid,name,email,joined_at FROM class_members WHERE class_id=? ORDER BY name').bind(b).all()).results; }
          return json(o);
        }
        if (M === 'PUT' && !c) { if (!owner) return err(403, 'Chỉ giáo viên của lớp'); let code = k.code; if (body.newCode) { for (let i = 0; i < 6; i++) { try { code = CODE(); await D.prepare('UPDATE classes SET code=? WHERE id=?').bind(code, b).run(); break; } catch (e) { if (i === 5) throw e; } } } if (body.name && body.name.trim()) await D.prepare('UPDATE classes SET name=? WHERE id=?').bind(clip(body.name, 60).trim(), b).run(); return json({ ok: true, code }); }
        if (M === 'DELETE' && !c) {
          if (!owner) return err(403, 'Chỉ giáo viên của lớp');
          await D.batch([D.prepare('UPDATE assignments SET class_id=NULL WHERE class_id=?').bind(b), D.prepare('DELETE FROM class_members WHERE class_id=?').bind(b), D.prepare('DELETE FROM classes WHERE id=?').bind(b)]);
          return json({ ok: true });
        }
        if (M === 'DELETE' && c === 'members' && seg[3]) {
          if (!owner && seg[3] !== me.uid) return err(403, 'Không có quyền');
          await D.prepare('DELETE FROM class_members WHERE class_id=? AND uid=?').bind(b, seg[3]).run(); return json({ ok: true });
        }
        if (M === 'DELETE' && c === 'members') { await D.prepare('DELETE FROM class_members WHERE class_id=? AND uid=?').bind(b, me.uid).run(); return json({ ok: true }); }
      }
      return err(405, 'Không hỗ trợ');
    }

    /* ================= Sao lưu toàn bộ dữ liệu (chỉ quản trị) ================= */
    if (a === 'admin' && b === 'backup' && M === 'GET') {
      admin();
      const out = { app: 'tienganhthaycuong', at: new Date().toISOString(), tables: {} };
      for (const t of ['users', 'content', 'my_exams', 'words', 'my_decks', 'assignments', 'results', 'classes', 'class_members', 'reports']) {
        const rows = []; let off = 0;
        for (;;) { const { results } = await D.prepare('SELECT * FROM ' + t + ' LIMIT 500 OFFSET ?').bind(off).all(); rows.push(...results); if (results.length < 500) break; off += 500; }
        out.tables[t] = rows;
      }
      return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="sao-luu-' + out.at.slice(0, 10) + '.json"', 'cache-control': 'no-store' } });
    }

    /* ================= Kiểm tra nhanh web còn chạy (công khai) ================= */
    if (a === 'health' && M === 'GET') {
      let dbOk = false; try { await D.prepare('SELECT 1').first(); dbOk = true; } catch (e) {}
      return json({ ok: dbOk, db: dbOk, audio: !!env.AUDIO, ai: !!env.GEMINI_API_KEY, time: new Date().toISOString() });
    }

    /* ================= Hạn mức miễn phí của Cloudflare (chỉ quản trị) ================= */
    if (a === 'admin' && b === 'usage' && M === 'GET') {
      admin();
      return json(await usage(env, D));
    }

    /* ================= Nộp bài – chấm trên máy chủ ================= */
    if (a === 'submit' && M === 'POST') {
      const src = body.src, ref = String(body.ref || ''), mode = body.mode === 'luyen' ? 'luyen' : 'thi', answers = body.answers || {};
      let parts, title = '', lop = '', show = true, save = !!me;
      if (src === 'pub') { const r = await D.prepare("SELECT * FROM content WHERE id=? AND kind='exam'").bind(ref).first(); if (!r) return err(404, 'Không tìm thấy đề'); parts = parse(r.body, []); title = r.title; lop = r.lop; }
      else if (src === 'assign') {
        need();
        const as = await D.prepare('SELECT * FROM assignments WHERE id=?').bind(ref).first(); if (!as) return err(404, 'Không tìm thấy bài được giao');
        const t = now(), own = as.owner === me.uid;
        if (!own) {
          if (!(await profile())) return err(403, 'Em cần hoàn tất thông tin tài khoản trước khi nộp bài');
          if (t < as.opens_at - 120e3) return err(403, 'Bài chưa đến giờ mở');
          if (as.closed || (as.closes_at && t > as.closes_at + 120e3)) return err(403, 'Đã hết hạn nộp bài');
        }
        const used = (await D.prepare('SELECT COUNT(*) n FROM results WHERE src=\'assign\' AND ref=? AND uid=?').bind(ref, me.uid).first()).n;
        if (!own && used >= as.attempts) return err(403, 'Em đã hết số lần làm bài');
        if (own) save = false;
        parts = parse(as.data, []); title = as.title; show = !!as.show_answers;
      } else if (src === 'mine') { need(); const r = await D.prepare('SELECT * FROM my_exams WHERE id=? AND owner=?').bind(ref, me.uid).first(); if (!r) return err(404, 'Không tìm thấy đề'); parts = parse(r.data, []); save = false; }
      else return err(400, 'src?');
      const g = grade(parts, answers);
      let id = null;
      if (save) {
        const p = await profile();
        if (p) { id = 'r' + uid8();
        await D.prepare('INSERT INTO results(id,uid,name,email,school,grade,src,ref,title,lop,mode,right_n,total,score,used,leaves,answers,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .bind(id, me.uid, clip((p && p.name) || me.name || '', 80), me.email, clip((p && p.school) || '', 120), clip((p && p.grade) || '', 10), src, ref, clip(title), lop || '', mode, g.right, g.total, g.score, +body.used || 0, +body.leaves || 0, JSON.stringify(answers).slice(0, 200000), now()).run(); }
      }
      return json({ id, right: g.right, total: g.total, score: g.score, byPart: g.byPart, detail: show ? g.detail : Object.fromEntries(Object.entries(g.detail).map(([k, v]) => [k, { ok: v.ok }])), showAnswers: show });
    }

    return err(404, 'Không có đường dẫn này');
  } catch (e) {
    return err(e.status || 500, e.status ? e.message : 'Lỗi máy chủ: ' + e.message);
  }
}


/* ---------- Đo mức dùng trong ngày (giờ UTC) qua Cloudflare GraphQL Analytics ---------- */
const LIMITS = { requests: 100_000, rowsRead: 5_000_000, rowsWritten: 100_000, dbBytes: 500 * 1024 * 1024 };
async function usage(env, D) {
  const day = new Date().toISOString().slice(0, 10), start = day + 'T00:00:00Z', end = new Date().toISOString();
  const out = { date: day, resetHourVN: 7, configured: !!env.CF_API_TOKEN, metrics: [], errors: [] };
  const m = (key, label, used, limit, note) => out.metrics.push({ key, label, used, limit, pct: used == null ? null : Math.round(1000 * used / limit) / 10, note });
  // Dung lượng cơ sở dữ liệu: đọc trực tiếp, không cần mã truy cập
  let size = null; try { const q = await D.prepare('SELECT 1').run(); if (q && q.meta && q.meta.size_after) size = q.meta.size_after; } catch (e) {}
  if (size == null) try { const r = await D.prepare('PRAGMA page_count').first(), ps = await D.prepare('PRAGMA page_size').first(); size = Object.values(r)[0] * Object.values(ps)[0]; } catch (e) {}
  if (!env.CF_API_TOKEN) {
    m('requests', 'Lượt gọi máy chủ hôm nay', null, LIMITS.requests); m('rowsRead', 'Dòng dữ liệu đã đọc hôm nay', null, LIMITS.rowsRead); m('rowsWritten', 'Dòng dữ liệu đã ghi hôm nay', null, LIMITS.rowsWritten);
    m('dbBytes', 'Dung lượng cơ sở dữ liệu', size, LIMITS.dbBytes); return out;
  }
  const acct = env.CF_ACCOUNT_ID || 'e4657c8b567d4953262a05a4766e53d8';
  const gql = async (q, vars) => {
    const r = await fetch('https://api.cloudflare.com/client/v4/graphql', { method: 'POST', headers: { authorization: 'Bearer ' + env.CF_API_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify({ query: q, variables: { a: acct, ...vars } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || (j.errors && j.errors.length)) throw new Error((j.errors && j.errors[0] && j.errors[0].message) || ('HTTP ' + r.status));
    return j.data.viewer.accounts[0] || {};
  };
  const sum = (rows, f) => (rows || []).reduce((t, x) => t + (+((x.sum || {})[f]) || 0), 0);
  const [d1, pf, wk] = await Promise.allSettled([
    gql('query($a:string!,$d:Date!){viewer{accounts(filter:{accountTag:$a}){x:d1AnalyticsAdaptiveGroups(limit:10000,filter:{date:$d}){sum{rowsRead rowsWritten}}}}}', { d: day }),
    gql('query($a:string!,$d:Date!){viewer{accounts(filter:{accountTag:$a}){x:pagesFunctionsInvocationsAdaptiveGroups(limit:10000,filter:{date:$d}){sum{requests}}}}}', { d: day }),
    gql('query($a:string!,$s:Time!,$e:Time!){viewer{accounts(filter:{accountTag:$a}){x:workersInvocationsAdaptive(limit:10000,filter:{datetime_geq:$s,datetime_leq:$e}){sum{requests}}}}}', { s: start, e: end }),
  ]);
  let req = null;
  if (pf.status === 'fulfilled') req = sum(pf.value.x, 'requests'); else out.errors.push('Lượt gọi (Pages): ' + pf.reason.message);
  if (wk.status === 'fulfilled') req = (req || 0) + sum(wk.value.x, 'requests'); else out.errors.push('Lượt gọi (Workers): ' + wk.reason.message);
  m('requests', 'Lượt gọi máy chủ hôm nay', req, LIMITS.requests);
  if (d1.status === 'fulfilled') { m('rowsRead', 'Dòng dữ liệu đã đọc hôm nay', sum(d1.value.x, 'rowsRead'), LIMITS.rowsRead); m('rowsWritten', 'Dòng dữ liệu đã ghi hôm nay', sum(d1.value.x, 'rowsWritten'), LIMITS.rowsWritten); }
  else { out.errors.push('Cơ sở dữ liệu: ' + d1.reason.message); m('rowsRead', 'Dòng dữ liệu đã đọc hôm nay', null, LIMITS.rowsRead); m('rowsWritten', 'Dòng dữ liệu đã ghi hôm nay', null, LIMITS.rowsWritten); }
  m('dbBytes', 'Dung lượng cơ sở dữ liệu', size, LIMITS.dbBytes);
  return out;
}

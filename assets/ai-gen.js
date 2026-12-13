// AI soạn đề: chọn khuôn đề → AI soạn từng phần → thêm vào cuối đề đang soạn để thầy cô duyệt.
import { T, newPart } from './builder.js';

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** Giữ lại thẻ định dạng an toàn (u, b, i, br), còn lại thoát hết */
const safe = s => esc(s).replace(/&lt;(\/?)(u|b|i)&gt;/gi, '<$1$2>').replace(/&lt;br\s*\/?&gt;/gi, '<br>');
const para = s => String(s || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => `<p>${safe(x)}</p>`).join('');
const plainTxt = h => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p>/gi, '\n\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

/* ---------- Khuôn đề (cấu trúc tham khảo, thầy cô chỉnh số câu được) ---------- */
export const TEMPLATES = [
  { id: 'thpt', name: 'Tốt nghiệp THPT (cấu trúc mới · 40 câu · 50 phút)', lop: 'thpt', minutes: 50, pts: 0.25,
    note: 'Theo định hướng đề tốt nghiệp từ 2025: 40 câu trắc nghiệm, 0,25 điểm/câu, không còn câu ngữ âm, trọng âm riêng lẻ. Cấu trúc chi tiết mỗi năm có thể thay đổi nhẹ, thầy cô chỉnh số câu nếu cần.',
    sec: [{ type: 'cloze', n: 6, opt: 'advertisement' }, { type: 'arrange', n: 4 }, { type: 'cloze', n: 6, opt: 'article' }, { type: 'reading', n: 8 }, { type: 'reading', n: 8 }, { type: 'grammar', n: 8 }] },
  { id: 'vao10', name: 'Vào lớp 10 (đại trà · 60 phút)', lop: 'vao10', minutes: 60,
    note: 'Cấu trúc tham khảo gồm ngữ âm, ngữ pháp - từ vựng, đọc hiểu và một phần viết lại câu. Mỗi tỉnh có đề khác nhau, thầy cô chỉnh số câu cho khớp với tỉnh mình.',
    sec: [{ type: 'pron', n: 2 }, { type: 'stress', n: 2 }, { type: 'grammar', n: 8 }, { type: 'syn', n: 2, opt: 'CLOSEST' }, { type: 'error', n: 3 }, { type: 'closest', n: 3 }, { type: 'combine', n: 3 }, { type: 'cloze', n: 6, opt: 'article' }, { type: 'reading', n: 6 }, { type: 'gapfill', n: 4 }, { type: 'rewrite', n: 4 }] },
  { id: 'kt45', name: 'Kiểm tra 45 phút (lớp 6 – 9)', lop: '9', minutes: 45,
    note: 'Đề kiểm tra định kỳ gồm ngữ âm, ngữ pháp, đọc hiểu và viết câu.',
    sec: [{ type: 'pron', n: 2 }, { type: 'stress', n: 2 }, { type: 'grammar', n: 8 }, { type: 'syn', n: 2, opt: 'CLOSEST' }, { type: 'error', n: 2 }, { type: 'cloze', n: 5, opt: 'article' }, { type: 'reading', n: 5 }, { type: 'closest', n: 3 }, { type: 'rewrite', n: 3 }] },
  { id: 'kt15', name: 'Kiểm tra 15 phút (10 câu)', lop: '9', minutes: 15,
    note: 'Đề ngắn, kiểm tra nhanh từ vựng và ngữ pháp của bài.',
    sec: [{ type: 'grammar', n: 6 }, { type: 'syn', n: 2, opt: 'CLOSEST' }, { type: 'error', n: 2 }] },
  { id: 'ielts', name: 'IELTS Reading – 1 bài đọc (13 câu)', lop: 'ielts', minutes: 20,
    note: 'Một bài đọc kiểu Academic, 5 câu chọn đáp án và 8 câu True / False / Not Given dùng chung bài đọc. Nên dán ngữ liệu thật vào ô bên dưới.',
    sec: [{ type: 'ie-mcq', n: 5 }, { type: 'ie-tfng', n: 8, share: true }] },
  { id: 'free', name: 'Tự chọn các phần', lop: '', minutes: 0, note: 'Tự thêm từng phần theo ý thầy cô.', sec: [{ type: 'grammar', n: 10 }] },
];
export const GEN_TYPES = ['cloze', 'reading', 'pron', 'stress', 'grammar', 'syn', 'error', 'combine', 'closest', 'arrange', 'gapfill', 'rewrite', 'ie-mcq', 'ie-tfng'];
const OPTS_CLOZE = ['advertisement', 'notice', 'announcement', 'leaflet', 'flyer', 'brochure', 'poster', 'email', 'letter', 'article', 'blog post', 'report', 'review', 'story'];

/** Kết quả AI → một phần của trình soạn (cùng dạng với newPart) */
export function buildPart(type, opt, res, same) {
  const p = newPart(type), items = res.items || [];
  if (opt) p.opt = opt;
  if (type === 'syn' && opt) p.opt = opt;
  p.auto = true;
  if (T[type].passage) {
    if (same) { p.same = true; p.passage = ''; }
    else if (type === 'cloze') {
      let k = 0; const n = items.length;
      const html = String(res.passage || '').replace(/\(\s*\d+\s*\)\s*_*/g, () => (++k <= n ? '\u0001' : ' '));
      p.passage = para(html).replace(/\u0001/g, '<span class="blk"></span>');
      const marks = (p.passage.match(/class="blk"/g) || []).length;
      if (marks < items.length) items.length = marks;
    } else p.passage = para(res.passage);
  }
  p.qs = items.map(it => {
    const q = { text: '', opts: [], ans: null, exp: String(it.exp || '').trim(), answers: [], stem: '', kw: '' };
    const o = (it.opts || []).map(x => safe(String(x).trim()));
    if (type === 'cloze') { q.opts = o; q.ans = +it.ans; }
    else if (type === 'ie-tfng') { q.text = safe(it.text); q.opts = ['TRUE', 'FALSE', 'NOT GIVEN']; q.ans = +it.ans; }
    else if (type === 'gapfill') { q.text = safe(String(it.text || '').replace(/_{2,}|\.{4,}/g, '________________')); q.kw = String(it.kw || '').trim().toUpperCase(); q.answers = (it.answers || []).map(x => String(x).trim()).filter(Boolean); }
    else if (type === 'rewrite') { q.text = safe(it.text); q.stem = String(it.stem || '').trim(); q.answers = (it.answers || []).map(x => String(x).trim()).filter(Boolean); }
    else if (type === 'arrange') { q.text = String(it.text || '').split(/\\n|\n/).map(x => x.trim()).filter(Boolean).join('\n'); q.opts = o; q.ans = +it.ans; }
    else { q.text = type === 'pron' || type === 'stress' ? '' : safe(it.text); q.opts = o; q.ans = +it.ans; }
    return q;
  });
  return p;
}

const LOPS = [['6', 'Lớp 6'], ['7', 'Lớp 7'], ['8', 'Lớp 8'], ['9', 'Lớp 9'], ['10', 'Lớp 10'], ['11', 'Lớp 11'], ['12', 'Lớp 12'], ['vao10', 'Ôn thi vào 10'], ['thpt', 'Ôn thi tốt nghiệp THPT'], ['ielts', 'IELTS']];
const inp = 'min-height:42px;border:1px solid #D5DCEA;border-radius:10px;padding:0 10px;font:inherit;background:var(--card,#fff);color:inherit';

/** Mở hộp thoại AI soạn đề. deps: { modal, toast, api, B, changed, lop, setMeta } */
export function openAiGen({ modal, toast, api, B, changed, lop, setMeta }) {
  let sec = [], tpl = TEMPLATES[0], running = false;
  const m = modal(`<h2 style="margin:0"><i class="ic i-sparkles"></i> AI soạn đề</h2>
    <p class="muted" style="margin:4px 0 12px">Chọn khuôn đề, lớp và chủ đề. AI soạn từng phần rồi thêm vào <b>cuối đề đang soạn</b>. Thầy cô xem lại từng câu, sửa hoặc xóa trước khi giao cho học sinh.</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <label style="grid-column:1/-1;display:flex;flex-direction:column;gap:4px"><b>Khuôn đề</b><select id="agTpl" style="${inp}">${TEMPLATES.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label>
      <label style="display:flex;flex-direction:column;gap:4px"><b>Lớp / trình độ</b><select id="agLop" style="${inp}">${LOPS.map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <label style="display:flex;flex-direction:column;gap:4px"><b>Chủ đề</b><input id="agTopic" style="${inp}" placeholder="VD: environment, school life, technology…" maxlength="150"></label>
    </div>
    <p class="faint" id="agNote" style="margin:8px 0;font-size:13px"></p>
    <div id="agSec" style="display:flex;flex-direction:column;gap:6px;margin:6px 0"></div>
    <button type="button" class="btn" id="agAdd" style="align-self:flex-start;margin-bottom:10px">＋ Thêm phần</button>
    <label style="display:flex;flex-direction:column;gap:4px"><b>Ngữ liệu thật (không bắt buộc)</b><textarea id="agSrc" rows="4" style="border:1px solid #D5DCEA;border-radius:10px;padding:8px 10px;font:inherit;background:var(--card,#fff);color:inherit" placeholder="Dán bài đọc thật từ trang uy tín (BBC Learning English, National Geographic Kids, VOA…). AI sẽ ra câu hỏi từ bài này. Để trống thì AI tự viết bài đọc mới."></textarea></label>
    <p class="faint" style="margin:6px 0 0;font-size:12.5px">Ngữ liệu do AI viết chỉ là bài tự soạn, không có nguồn. Với đề quan trọng, thầy cô nên dán ngữ liệu thật và ghi nguồn trong đề. Câu ngữ âm, trọng âm do AI soạn dễ sai hơn các câu khác, hãy dùng nút "AI soát đáp án" và tự kiểm tra lại.</p>
    <div id="agLog" class="faint" style="margin:10px 0 0;font-size:13.5px;line-height:1.6"></div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px"><button type="button" class="btn" data-x id="agClose">Đóng</button><button type="button" class="btn red" id="agGo"><i class="ic i-sparkles"></i> Soạn đề</button></div>`, 720);
  const $ = s => m.querySelector(s);
  const draw = () => {
    $('#agNote').textContent = tpl.note || '';
    $('#agSec').innerHTML = sec.map((s, i) => `<div style="display:grid;grid-template-columns:28px 1fr 74px 28px;gap:8px;align-items:center" data-i="${i}">
      <b class="faint" style="text-align:center">${i + 1}</b>
      <select data-k="type" style="${inp}">${GEN_TYPES.map(k => `<option value="${k}" ${k === s.type ? 'selected' : ''}>${esc(T[k].name)}</option>`).join('')}</select>
      <input data-k="n" type="number" min="1" max="20" value="${s.n}" style="${inp};width:74px" aria-label="Số câu">
      <button type="button" class="btn" data-del style="min-height:36px;padding:0 8px" aria-label="Xóa phần"><i class="ic i-x"></i></button>
      ${s.type === 'cloze' ? `<span></span><select data-k="opt" style="${inp}">${OPTS_CLOZE.map(o => `<option ${o === s.opt ? 'selected' : ''}>${o}</option>`).join('')}</select><span></span><span></span>` : ''}
      ${s.type === 'syn' ? `<span></span><select data-k="opt" style="${inp}"><option value="CLOSEST" ${s.opt !== 'OPPOSITE' ? 'selected' : ''}>Đồng nghĩa (CLOSEST)</option><option value="OPPOSITE" ${s.opt === 'OPPOSITE' ? 'selected' : ''}>Trái nghĩa (OPPOSITE)</option></select><span></span><span></span>` : ''}
    </div>`).join('') + `<p class="faint" style="margin:4px 0 0;font-size:13px">Tổng: <b>${sec.reduce((a, s) => a + (+s.n || 0), 0)} câu</b></p>`;
  };
  const load = id => { tpl = TEMPLATES.find(t => t.id === id); sec = tpl.sec.map(s => ({ ...s })); if (tpl.lop) $('#agLop').value = tpl.lop; draw(); };
  $('#agLop').value = LOPS.some(([k]) => k === lop) ? lop : '9';
  load('thpt'); $('#agLop').value = LOPS.some(([k]) => k === lop) ? lop : tpl.lop;
  $('#agTpl').onchange = e => load(e.target.value);
  $('#agAdd').onclick = () => { sec.push({ type: 'grammar', n: 5 }); draw(); };
  $('#agSec').addEventListener('change', e => { const row = e.target.closest('[data-i]'); if (!row) return; const s = sec[+row.dataset.i], k = e.target.dataset.k; if (!k) return; s[k] = k === 'n' ? Math.max(1, Math.min(20, +e.target.value || 1)) : e.target.value; if (k === 'type') { delete s.opt; if (s.type === 'cloze') s.opt = 'article'; if (s.type === 'syn') s.opt = 'CLOSEST'; if (!T[s.type].passage) delete s.share; draw(); } else if (k === 'n') draw(); });
  $('#agSec').addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (!d) return; sec.splice(+d.closest('[data-i]').dataset.i, 1); draw(); });
  m.addEventListener('click', e => { if (running && (e.target === m || e.target.closest('[data-x]'))) { e.stopPropagation(); toast('AI đang soạn, thầy cô chờ xong rồi hãy đóng.', true); } }, true);

  $('#agGo').onclick = async () => {
    if (!sec.length) return toast('Thêm ít nhất một phần.', true);
    running = true; const go = $('#agGo'); go.disabled = true; $('#agClose').disabled = true;
    const log = $('#agLog'), topic = $('#agTopic').value.trim(), src = $('#agSrc').value.trim(), L = $('#agLop').value;
    const st = B.get(), before = st.length; let ok = 0, got = 0, want = 0, lastPass = '', msgs = [];
    for (let i = 0; i < sec.length; i++) {
      const s = sec[i]; want += s.n;
      log.innerHTML = `Đang soạn phần ${i + 1}/${sec.length}: ${esc(T[s.type].name)}…`;
      const share = s.share && lastPass && T[s.type].passage;
      let r = null, err = '';
      for (let t = 0; t < 2 && !r; t++) {
        try { r = await api('ai-exam', { method: 'POST', body: { task: 'generate', type: s.type, count: s.n, lop: L, topic, opt: s.opt || '', source: share ? lastPass : (T[s.type].passage ? src : ''), note: '' } }); }
        catch (e) { err = e.message; if ([401, 403, 501].includes(e.status)) break; }
      }
      if (!r) { msgs.push(`Phần ${i + 1} (${T[s.type].name}): ${err || 'không soạn được'}`); if (/khóa AI|Chỉ giáo viên|Cần đăng nhập/.test(err)) break; continue; }
      const p = buildPart(s.type, s.opt, r, !!share);
      if (!share && T[s.type].passage) lastPass = plainTxt(p.passage).trim() || r.passage;
      if (tpl.pts && p.qs.length) p.pts = tpl.pts;
      st.push(p); ok++; got += p.qs.length;
      if (p.qs.length < s.n) msgs.push(`Phần ${i + 1} (${T[s.type].name}): AI chỉ soạn được ${p.qs.length}/${s.n} câu hợp lệ.`);
      B.set(st, true);
    }
    running = false; go.disabled = false; $('#agClose').disabled = false;
    if (ok) {
      B.focusPart(before); changed();
      if (setMeta && tpl.minutes) setMeta({ minutes: tpl.minutes, lop: L });
      log.innerHTML = `<b style="color:var(--ok,#1a7f37)">Đã thêm ${ok} phần, ${got}/${want} câu vào đề.</b> Thầy cô đóng hộp này để xem lại. Nên bấm "AI soát đáp án" một lần trước khi giao.${msgs.length ? '<br><span style="color:var(--red)">' + msgs.map(esc).join('<br>') + '</span>' : ''}`;
      toast(`AI đã soạn ${got} câu. Thầy cô xem lại trước khi giao.`);
    } else log.innerHTML = `<span style="color:var(--red)">Chưa soạn được. ${msgs.map(esc).join('<br>')}</span>`;
  };
}

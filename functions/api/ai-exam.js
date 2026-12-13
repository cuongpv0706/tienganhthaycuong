// Cloudflare Pages Function: POST /api/ai-exam  (chỉ giáo viên)
// task = "explain": viết lời giải tiếng Việt cho các câu đã có đáp án.
// task = "check":   AI tự làm lại từng câu và báo câu có thể sai đáp án / có hơn 1 đáp án đúng.
// Dùng chung GEMINI_API_KEY với /api/dict. Mỗi lần gửi một nhóm câu (một phần đề).
import { authUser, db } from '../../server/lib.js';

const MODELS = ['gemini-3.1-flash-lite', 'gemma-4-31b-it', 'gemma-4-26b-a4b-it', 'gemini-3-flash'];
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

const fmtItem = it => {
  let s = `#${it.n} [${it.kind}] ${clip(it.text, 600)}`;
  if (it.opts && it.opts.length) s += '\n  Options: ' + it.opts.map((o, i) => `${it.labels ? it.labels[i] : 'ABCDEFGHIJ'[i]}. ${clip(o, 200)}`).join(' | ');
  s += '\n  Answer key: ' + clip(it.key, 200);
  return s;
};
const PROMPT = (task, b) => `You are an experienced English teacher in Vietnam preparing exam materials (Vietnamese school exams and IELTS).
Exam section instruction: "${clip(b.instr, 600)}"
${b.context ? `Section material (passage / notes / transcript, may be truncated):\n"""${clip(b.context, 7000)}"""\n` : ''}${b.listening ? 'This is a LISTENING section: if there is no transcript, judge only what can be judged from the questions; do not claim a key is wrong just because you cannot hear the audio.\n' : ''}
Questions:
${b.items.map(fmtItem).join('\n')}

${task === 'explain'
    ? `For EACH question write a short explanation IN VIETNAMESE (1–3 sentences, for students) of why the answer key is correct: grammar rule, meaning, or the place in the passage (quote a few English words when useful). Do not change the key.
Reply with JSON only: {"items":[{"n":number,"exp":"..."}]}`
    : `Solve EACH question yourself first, then compare with the answer key.
Flag a question when: the key looks wrong, more than one option is acceptable, no option is correct, the question is ambiguous, or (for written answers) other common correct answers are missing from the key.
Reply with JSON only: {"items":[{"n":number,"ai":"your answer (letter or words)","ok":true|false,"note_vi":"short reason in Vietnamese when ok is false, otherwise empty","extra":"other acceptable written answers separated by ' | ' or empty"}]}
Include every question number. Be careful and strict; only set ok=false when you are fairly confident.`}`;

export async function onRequestPost({ request, env }) {
  const me = await authUser(request, env);
  if (!me) return json({ error: 'Cần đăng nhập' }, 401);
  if (!me.isAdmin) { const D = await db(env); const p = await D.prepare('SELECT role FROM users WHERE uid=?').bind(me.uid).first(); if (p?.role !== 'teacher') return json({ error: 'Chỉ giáo viên' }, 403); }
  if (!env.GEMINI_API_KEY) return json({ error: 'Chưa cấu hình khóa AI (GEMINI_API_KEY).' }, 501);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Dữ liệu không hợp lệ' }, 400); }
  const task = b.task === 'check' ? 'check' : 'explain';
  if (!Array.isArray(b.items) || !b.items.length) return json({ items: [] });
  b.items = b.items.slice(0, 30);
  const models = env.GEMINI_MODEL ? [env.GEMINI_MODEL, ...MODELS] : MODELS;
  let lastErr = '';
  for (const model of models) {
    const call = () => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: PROMPT(task, b) }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 6000 } })
    });
    let r = await call();
    if (r.status === 503) { await new Promise(ok => setTimeout(ok, 800)); r = await call(); }
    if (!r.ok) { lastErr = model + ': ' + r.status; continue; }
    const j = await r.json();
    const out = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    const m = out.match(/\{[\s\S]*\}/);
    let data; try { data = JSON.parse(m ? m[0] : out); } catch (e) { lastErr = model + ': parse'; continue; }
    if (!Array.isArray(data.items)) { lastErr = model + ': empty'; continue; }
    return json({ items: data.items, model });
  }
  return json({ error: 'AI đang bận hoặc hết lượt miễn phí hôm nay. Thầy cô thử lại sau ít phút.', detail: lastErr }, 502);
}

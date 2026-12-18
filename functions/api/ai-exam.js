// Cloudflare Pages Function: POST /api/ai-exam  (chỉ giáo viên)
// task = "explain": viết lời giải tiếng Việt cho các câu đã có đáp án.
// task = "generate": soạn một phần đề (bài đọc + câu hỏi) theo dạng bài, lớp, chủ đề.
// task = "check":   AI tự làm lại từng câu và báo câu có thể sai đáp án / có hơn 1 đáp án đúng.
// task = "level":   gắn mức độ tư duy Biết (B) / Hiểu (H) / Vận dụng (VD) cho từng câu.
// Dùng chung GEMINI_API_KEY với /api/dict. Mỗi lần gửi một nhóm câu (một phần đề).
import { authUser, db } from '../../server/lib.js';

const MODELS = ['gemini-3.1-flash-lite', 'gemma-4-31b-it', 'gemma-4-26b-a4b-it'];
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

${task === 'level'
    ? `Classify EACH question by cognitive level, using exactly this rule (the Vietnamese school exam matrix):
- "B" (Biết): the learner only needs to recall and recognise language knowledge: vocabulary, grammar points, sentence structures, pronunciation, stress, fixed expressions.
- "H" (Hiểu): the learner must understand and explain information, concepts or ideas based on what was learned: understanding a sentence or passage, finding stated details, meaning of a word in context, main idea, matching, simple transformation, ordering a short dialogue.
- "VD" (Vận dụng): the learner must use knowledge and skills to solve a problem or a real situation: inference, error finding in context, combining several grammar points, rewriting with a new structure, choosing a response in a communicative situation, summarising or evaluating, writing.
Decide from what the student must DO to answer, not from the topic. If unsure between two levels choose the lower one. Do not give every question the same level unless it truly fits.
Reply with JSON only: {"items":[{"n":number,"lv":"B"|"H"|"VD"}]}`
    : task === 'explain'
    ? `For EACH question write a short explanation IN VIETNAMESE (1–3 sentences, for students) of why the answer key is correct: grammar rule, meaning, or the place in the passage (quote a few English words when useful). Do not change the key.
Reply with JSON only: {"items":[{"n":number,"exp":"..."}]}`
    : `Solve EACH question yourself first, then compare with the answer key.
Flag a question when: the key looks wrong, more than one option is acceptable, no option is correct, the question is ambiguous, or (for written answers) other common correct answers are missing from the key.
Reply with JSON only: {"items":[{"n":number,"ai":"your answer (letter or words)","ok":true|false,"note_vi":"short reason in Vietnamese when ok is false, otherwise empty","extra":"other acceptable written answers separated by ' | ' or empty"}]}
Include every question number. Be careful and strict; only set ok=false when you are fairly confident.`}`;


/* ---------- Sinh đề (task = "generate") ---------- */
const SPEC = {
  cloze: { pass: true, ask: n => `Write ONE original ${'{TEXT}'} passage (110-170 words) with exactly ${n} numbered blanks written as (1), (2) ... (${n}) inside the text (each blank replaces one word or short phrase). Then give ${n} items: item k is blank (k): "opts" = 4 options (A-D, one correct, three plausible distractors testing grammar, vocabulary, collocation or linking words), "ans" = index 0-3 of the correct option, "exp" = Vietnamese explanation. Leave "text" empty.` },
  reading: { pass: true, ask: n => `Write ONE original passage (200-280 words, 3-4 paragraphs separated by blank lines) unless source material is given, then ${n} multiple-choice questions on it: mix main idea, detail, vocabulary in context, reference (pronoun), inference, purpose/tone. Each item: "text" (question), "opts" (4 options), "ans" (index 0-3), "exp" (Vietnamese, point to the sentence in the passage).` },
  pron: { ask: n => `${n} items. Each item has 4 words; in each word wrap the underlined letters in <u></u>; exactly three words have the underlined part pronounced the same and ONE differs. "text" = "", "opts" = the 4 words with <u> tags, "ans" = index of the different one, "exp" = Vietnamese explanation with the IPA of each underlined sound.` },
  stress: { ask: n => `${n} items. Each item has 4 words (2-3 syllables, level-appropriate); three share the same primary-stress position and ONE differs. "text" = "", "opts" = 4 plain words, "ans" = index of the different one, "exp" = Vietnamese explanation with stressed syllable of each word.` },
  grammar: { ask: n => `${n} grammar / vocabulary / collocation / phrasal-verb items. "text" = a sentence with the gap written as _______ , "opts" = 4 options, "ans" = index 0-3, "exp" = Vietnamese explanation of the rule.` },
  syn: { ask: (n, o) => `${n} items. "text" = a sentence in which the target word or phrase is wrapped in <u></u>. "opts" = 4 words/phrases. The task is to choose the word ${o === 'OPPOSITE' ? 'OPPOSITE' : 'CLOSEST'} in meaning to the underlined part. "ans" = index 0-3, "exp" = Vietnamese explanation with the meaning of the underlined word.` },
  error: { ask: n => `${n} items. "text" = a sentence with exactly four parts wrapped in <u></u>; exactly one underlined part contains a grammar or usage error. "opts" = the four underlined parts copied in order, "ans" = index of the wrong one, "exp" = Vietnamese explanation and the corrected form.` },
  combine: { ask: n => `${n} items. "text" = two short sentences separated by a space (e.g. "She is tired. She still goes to work."). "opts" = 4 candidate combined sentences (one correct, others wrong in meaning or grammar), "ans" = index 0-3, "exp" = Vietnamese explanation.` },
  closest: { ask: n => `${n} sentence-transformation items. "text" = an original sentence. "opts" = 4 sentences, ONE with the closest meaning (e.g. conditional, passive, reported speech, wish, comparison, used to, so/such...that), "ans" = index 0-3, "exp" = Vietnamese explanation.` },
  arrange: { ask: n => `${n} items. Each item is a short dialogue or a short letter/paragraph split into 3-5 lettered lines. "text" = the lines separated by \\n and labelled "a. ...", "b. ...", "c. ..." (in scrambled order), "opts" = 4 orders like "b – a – c" (one correct), "ans" = index 0-3, "exp" = Vietnamese explanation of the logical order.` },
  gapfill: { ask: n => `${n} items. "text" = a sentence with the gap written as ________________ , "kw" = the base word to put in the correct form (one word, lowercase), "answers" = array of acceptable answers (the correct form(s) only), "exp" = Vietnamese explanation.` },
  rewrite: { ask: n => `${n} items. "text" = an original sentence, "stem" = the beginning words the student must start the new sentence with (e.g. "If you"), "answers" = array with 1-2 acceptable complete rewritten sentences that keep the same meaning (full sentence including the stem), "exp" = Vietnamese explanation of the structure.` },
  'ie-mcq': { pass: true, ask: n => `Write ONE original passage in the style of IELTS Academic Reading (450-600 words, paragraphs separated by blank lines) unless source material is given, then ${n} multiple-choice questions (choose the correct letter A-D) following the order of the passage. Each item: "text", "opts" (4), "ans" (index 0-3), "exp" (Vietnamese).` },
  'ie-tfng': { pass: true, ask: n => `Write ONE original passage in the style of IELTS Academic Reading (450-600 words, paragraphs separated by blank lines) unless source material is given, then ${n} statements following the order of the passage. Each item: "text" (the statement), "ans" = 0 for TRUE, 1 for FALSE, 2 for NOT GIVEN (use a balanced mix and make NOT GIVEN truly absent from the passage), "exp" (Vietnamese; quote the evidence or say why it is not given), "opts" = [].` },
};
const LEVEL = { '6': 'grade 6 (A1+), Global Success 6', '7': 'grade 7 (A1-A2), Global Success 7', '8': 'grade 8 (A2), Global Success 8', '9': 'grade 9 (A2-B1), Global Success 9', '10': 'grade 10 (B1), Global Success 10', '11': 'grade 11 (B1), Global Success 11', '12': 'grade 12 (B1-B2), Global Success 12', vao10: 'grade 9 preparing for the Vietnamese entrance exam to grade 10 (A2-B1)', thpt: 'grade 12 preparing for the Vietnamese national high school graduation exam (B1-B2)', ielts: 'IELTS 5.5-6.5 (B2)', khac: 'upper-intermediate' };
const GEN_PROMPT = b => {
  const sp = SPEC[b.type];
  return `You are a senior English exam writer for Vietnamese schools. Write exam content for ${LEVEL[b.lop] || LEVEL.khac}.
Topic / theme: ${clip(b.topic, 200) || 'a topic appropriate for the level (school life, environment, technology, health, culture, travel...)'}
${b.opt && b.type === 'cloze' ? 'Text type: ' + clip(b.opt, 30) + '\n' : ''}${Array.isArray(b.similar) && b.similar.length ? `Reinforcement practice: many students answered the questions below WRONGLY. Write NEW items that test the same language points (same grammar structure, vocabulary, collocation or reading skill) but with different sentences and contexts; do not copy these questions:\n${b.similar.slice(0, 8).map((x, i) => `${i + 1}. ${clip(x.text, 220)}${x.opts && x.opts.length ? ' | options: ' + x.opts.slice(0, 4).map(o => clip(o, 60)).join(' / ') : ''} | correct: ${clip(x.key, 80)}`).join('\n')}\n` : ''}${b.note ? 'Teacher notes: ' + clip(b.note, 300) + '\n' : ''}${b.source ? `Use this source passage as the material (do not change its meaning; you may lightly trim it to fit; do not invent facts beyond it):\n"""${String(b.source).slice(0, 7000)}"""\n` : ''}
Task: ${sp.ask(b.count, b.opt).replace('{TEXT}', clip(b.opt, 30) || 'article')}
Rules: natural, accurate English at the stated level; exactly one correct answer unless stated; no offensive content; do not repeat items; make the distractors plausible but clearly wrong. Explanations "exp" are in Vietnamese, 1-2 sentences.
Reply with JSON only: {"passage":"${sp.pass ? 'the passage text' : ''}","items":[{"text":"","opts":[],"ans":0,"exp":"","kw":"","stem":"","answers":[]}]}`;
};
const okItem = (type, it) => {
  if (!it || typeof it !== 'object') return false;
  const o = Array.isArray(it.opts) ? it.opts.filter(x => String(x).trim()) : [];
  if (['gapfill', 'rewrite'].includes(type)) return Array.isArray(it.answers) && it.answers.some(x => String(x).trim()) && String(it.text || '').trim().length > 5;
  if (type === 'ie-tfng') return [0, 1, 2].includes(+it.ans) && String(it.text || '').trim().length > 8;
  const need = type === 'arrange' ? String(it.text || '').trim().length > 10 : ['pron', 'stress', 'cloze'].includes(type) ? true : String(it.text || '').trim().length > 4;
  return need && o.length === 4 && Number.isInteger(+it.ans) && +it.ans >= 0 && +it.ans < 4 && new Set(o.map(x => String(x).trim().toLowerCase())).size === 4;
};

export async function onRequestPost({ request, env }) {
  const me = await authUser(request, env);
  if (!me) return json({ error: 'Cần đăng nhập' }, 401);
  if (!me.isAdmin) { const D = await db(env); const p = await D.prepare('SELECT role FROM users WHERE uid=?').bind(me.uid).first(); if (p?.role !== 'teacher') return json({ error: 'Chỉ giáo viên' }, 403); }
  if (!env.GEMINI_API_KEY) return json({ error: 'Chưa cấu hình khóa AI (GEMINI_API_KEY).' }, 501);
  let b; try { b = await request.json(); } catch (e) { return json({ error: 'Dữ liệu không hợp lệ' }, 400); }
  const task = b.task === 'generate' ? 'generate' : b.task === 'check' ? 'check' : b.task === 'level' ? 'level' : 'explain';
  if (task === 'generate') {
    if (!SPEC[b.type]) return json({ error: 'Dạng bài này chưa hỗ trợ AI soạn.' }, 400);
    b.count = Math.max(1, Math.min(+b.count || 5, 20));
  } else {
    if (!Array.isArray(b.items) || !b.items.length) return json({ items: [] });
    b.items = b.items.slice(0, 30);
  }
  const models = (env.GEMINI_MODEL ? [env.GEMINI_MODEL, ...MODELS] : MODELS).slice(0, task === 'generate' ? 3 : 4);
  let lastErr = '';
  for (const model of models) {
    const call = () => fetch(`${(env.GEMINI_BASE || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '')}/v1beta/models/${model}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(task === 'generate' ? 24000 : 40000), headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: task === 'generate' ? GEN_PROMPT(b) : PROMPT(task, b) }] }], generationConfig: { temperature: task === 'generate' ? 0.8 : 0.2, responseMimeType: 'application/json', maxOutputTokens: task === 'generate' ? 9000 : 6000 } })
    });
    let r, j;
    try {
      r = await call();
      if (r.status === 503) { await new Promise(ok => setTimeout(ok, 800)); r = await call(); }
      if (!r.ok) { let t = ''; try { t = (await r.text()).slice(0, 160).replace(/\s+/g, ' '); } catch (e) {} lastErr = model + ': ' + r.status + (t ? ' ' + t : ''); continue; }
      j = await r.json();
    } catch (e) { lastErr = model + ': ' + (e && e.name === 'TimeoutError' ? 'quá thời gian' : String(e && e.message || e).slice(0, 80)); continue; }
    const out = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    const m = out.match(/\{[\s\S]*\}/);
    let data; try { data = JSON.parse(m ? m[0] : out); } catch (e) { lastErr = model + ': parse'; continue; }
    if (!Array.isArray(data.items)) { lastErr = model + ': empty'; continue; }
    if (task === 'generate') {
      const items = data.items.filter(it => okItem(b.type, it)).slice(0, b.count);
      if (!items.length || (SPEC[b.type].pass && String(data.passage || '').trim().length < 80)) { lastErr = model + ': invalid'; continue; }
      return json({ passage: SPEC[b.type].pass ? String(data.passage || '') : '', items, asked: b.count, model });
    }
    return json({ items: data.items, model });
  }
  return json({ error: 'AI chưa trả lời được (có thể đang bận hoặc hết lượt miễn phí hôm nay). Thầy cô thử lại sau ít phút. Chi tiết: ' + lastErr, detail: lastErr }, 502);
}

// Cloudflare Pages Function: POST /api/dict
// Tra nghĩa tiếng Việt THEO NGỮ CẢNH cho từ / cụm từ được bôi đen, kèm phiên âm Anh-Anh và từ loại trong câu.
// Dùng Gemini. Khóa đặt trong Cloudflare Pages → Settings → Variables and Secrets:
//   GEMINI_API_KEY (bắt buộc, dạng Secret), GEMINI_MODEL (không bắt buộc).
// Kết quả được lưu đệm 30 ngày để tiết kiệm lượt gọi.

// Gói miễn phí (12/2026): gemini-3.1-flash-lite 15 lượt/phút, 500 lượt/ngày; gemma-4-31b-it 30 lượt/phút, 14.400 lượt/ngày.
// Mẫu chính hết lượt (429) → tự chuyển sang mẫu dự phòng.
const MODELS = ['gemini-3.1-flash-lite', 'gemma-4-31b-it', 'gemma-4-26b-a4b-it'];
const ALLOW = [/\.pages\.dev$/, /(^|\.)tienganhthaycuong\.vn$/, /^localhost$/, /^127\.0\.0\.1$/];

const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...extra } });

const PROMPT = (text, context) => `You are an English–Vietnamese dictionary for Vietnamese secondary-school students and teachers.
Selected text: "${text}"
Sentence/context where it appears: "${context}"

Explain the selected text EXACTLY as it is used in this context. Reply with JSON only:
{
 "kind": "word" or "phrase" (phrase = 2+ words, idiom, or a whole clause/sentence),
 "headword": dictionary form (lemma) of the word, or the phrase itself,
 "ipa_uk": British (UK) IPA of the selected text as written, between slashes, e.g. "/ˈfjuːʒn/" (for long sentences use ""),
 "pos": part of speech IN THIS CONTEXT, in Vietnamese: "danh từ", "động từ", "tính từ", "trạng từ", "giới từ", "liên từ", "đại từ", "từ hạn định", "thán từ", "cụm động từ", "thành ngữ", "cụm danh từ", "cụm từ" or "câu",
 "meaning_vi": the Vietnamese meaning that fits THIS context (short, natural; for a phrase/sentence give a natural Vietnamese translation),
 "other_vi": up to 3 other common Vietnamese meanings of the word (empty for phrases),
 "note_vi": optional very short note (e.g. "số nhiều của …", "quá khứ của …", collocation), or ""
}`;


// Dự phòng: Workers AI của Cloudflare (chạy trong tài khoản, không bị Google chặn vùng). Cần Bindings → Workers AI, tên biến AI.
const WAI = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/qwen/qwen2.5-72b-instruct', '@cf/meta/llama-3.1-8b-instruct'];
async function viaWorkersAI(env, prompt) {
  if (!env.AI) return { err: 'no-AI-binding' };
  let last = '';
  for (const m of WAI) {
    try {
      const r = await Promise.race([env.AI.run(m, { messages: [{ role: 'user', content: prompt }], max_tokens: 450, temperature: 0.2 }), new Promise((_, rej) => setTimeout(() => rej(new Error('quá 9 giây')), 9000))]);
      const out = typeof r === 'string' ? r : (r.response ?? r.result?.response ?? '');
      const o = typeof out === 'object' ? JSON.stringify(out) : String(out);
      const mm = o.match(/\{[\s\S]*\}/);
      const data = JSON.parse(mm ? mm[0] : o);
      if (data && data.meaning_vi) return { data, model: m };
      last = m + ': empty';
    } catch (e) { last = m + ': ' + String(e.message || e).slice(0, 100); }
  }
  return { err: last };
}

export async function onRequestPost({ request, env, waitUntil }) {
  // chỉ nhận yêu cầu từ chính website
  const origin = request.headers.get('origin') || request.headers.get('referer') || '';
  let host = ''; try { host = new URL(origin).hostname; } catch (e) {}
  if (!ALLOW.some(r => r.test(host))) return json({ error: 'forbidden' }, 403);
  if (!env.GEMINI_API_KEY && !env.AI) return json({ error: 'no-key' }, 501);

  let body; try { body = await request.json(); } catch (e) { return json({ error: 'bad-request' }, 400); }
  const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const context = String(body.context || '').replace(/\s+/g, ' ').trim().slice(0, 700);
  if (!text || !/[A-Za-z]/.test(text)) return json({ error: 'empty' }, 400);

  // lưu đệm theo (từ, ngữ cảnh)
  const raw = new TextEncoder().encode(text.toLowerCase() + '|' + context.toLowerCase());
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', raw))].map(b => b.toString(16).padStart(2, '0')).join('');
  const cacheKey = new Request('https://cache.local/dict/v1/' + hash);
  const cache = caches.default;
  const hit = await cache.match(cacheKey);
  if (hit) return new Response(hit.body, hit);

  if (env.AI && !env.DICT_GEMINI_FIRST) {   // Workers AI trước: nhanh và không bị Google chặn vùng
    const w0 = await viaWorkersAI(env, PROMPT(text, context));
    if (w0.data) {
      const res0 = json({ ...w0.data, text, model: w0.model }, 200, { 'cache-control': 'public, max-age=2592000' });
      waitUntil(cache.put(cacheKey, res0.clone()));
      return res0;
    }
  }
  const models = env.GEMINI_MODEL ? [env.GEMINI_MODEL, ...MODELS] : MODELS;
  let lastErr = '';
  const call = model => fetch(`${(env.GEMINI_BASE || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '')}/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: PROMPT(text, context) }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json', maxOutputTokens: 1500 } })
    });
  for (const model of (env.GEMINI_API_KEY ? models : [])) {
    let r = await call(model);
    if (r.status === 503) { await new Promise(ok => setTimeout(ok, 700)); r = await call(model); }   // máy chủ Google đang quá tải → thử lại 1 lần
    if (!r.ok) { lastErr = model + ': ' + r.status; if ([400, 401, 403].includes(r.status)) break; continue; }   // sai khóa / bị chặn vùng: các mẫu khác cũng sẽ lỗi như vậy   // hết lượt (429), mẫu không còn (404)… → thử mẫu tiếp theo
    const j = await r.json();
    const out = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    const m = out.match(/\{[\s\S]*\}/);
    let data; try { data = JSON.parse(m ? m[0] : out); } catch (e) { lastErr = model + ': parse'; continue; }
    if (!data.meaning_vi) { lastErr = model + ': empty'; continue; }
    const res = json({ ...data, text, model }, 200, { 'cache-control': 'public, max-age=2592000' });
    waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  }
  const w = await viaWorkersAI(env, PROMPT(text, context));
  if (w.data) {
    const res = json({ ...w.data, text, model: w.model }, 200, { 'cache-control': 'public, max-age=2592000' });
    waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  }
  return json({ error: 'ai-unavailable', detail: lastErr + ' | workers-ai: ' + w.err }, 502);
}

// GET /api/dict?test=1 : kiểm tra khóa và từng mẫu AI (không lộ khóa)
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url);
  if (!u.searchParams.get('test')) return json({ ok: true, info: 'POST {text, context}', hasKey: !!env.GEMINI_API_KEY });
  if (!env.GEMINI_API_KEY) return json({ hasKey: false, hint: 'Chưa có GEMINI_API_KEY hoặc website chưa được cập nhật lại sau khi thêm khóa.' });
  const k = env.GEMINI_API_KEY, res = {};
  for (const model of MODELS) {
    try {
      const r = await fetch(`${(env.GEMINI_BASE || 'https://generativelanguage.googleapis.com').replace(/\/+$/, '')}/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Say OK' }] }], generationConfig: { maxOutputTokens: 20 } }) });
      const t = await r.text(); let msg = ''; try { const j = JSON.parse(t); msg = j.error?.message || (Array.isArray(j.error) ? j.error.map(x => x.message || x.code).join('; ') : '') || t.slice(0, 160); } catch (e) { msg = t.slice(0, 160); }
      res[model] = r.status + (msg ? ' ' + msg.slice(0, 160) : '');
    } catch (e) { res[model] = 'fetch-error ' + e.message; }
  }
  const w = await viaWorkersAI(env, PROMPT('community', 'A community event celebrating people who have overcome challenges.'));
  return json({ hasKey: true, keyPrefix: k.slice(0, 3), keyLength: k.length, models: res, workersAI: w.data ? { ok: true, model: w.model, sample: w.data.meaning_vi, ipa: w.data.ipa_uk } : w });
}

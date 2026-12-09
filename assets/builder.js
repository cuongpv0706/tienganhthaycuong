import { ask } from './dialog.js';
// Trình soạn đề trên web: 12 dạng bài chuẩn trong đề thi tiếng Anh phổ thông.
// Dạng có đoạn văn: màn hình chia đôi (ngữ liệu | câu hỏi). Dạng không có đoạn văn: chỉ khung câu hỏi.
// Dữ liệu xuất ra giống định dạng đề cũ (parts) nên dùng chung với Làm bài, Giảng dạy, Trộn đề.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = 'ABCD';

/* ---------- 12 dạng bài chuẩn (theo tài liệu "Các dạng câu hỏi trong tiếng Anh" của Thầy Cường) ----------
   {a}–{b}: số câu đầu–cuối của phần (tự tính); {text}: loại văn bản (dạng 1); {mean}: CLOSEST / OPPOSITE (dạng 8) */
export const TYPES = [
  // số, khóa, tên, có đoạn văn, kiểu câu hỏi, câu yêu cầu chuẩn
  [1, 'cloze', 'Cloze Reading (Đọc điền)', true, 'blank', 'Read the following {text} and choose the option that best fits each of the numbered blanks from {a} to {b}.'],
  [2, 'arrange', 'Arrangement (Sắp xếp hội thoại, lá thư, đoạn văn)', false, 'arrange', 'Choose the best arrangement of utterances or sentences to make a cohesive and coherent exchange or text in each of the following questions from {a} to {b}.'],
  [3, 'reading', 'Reading Comprehension (Đọc hiểu)', true, 'mcq', 'Read the passage and choose the best answer to each of the following questions from {a} to {b}.'],
  [4, 'pron', 'Pronunciation (Phát âm)', false, 'mcq', 'Choose the word whose underlined part is pronounced differently from that of the others in each group.'],
  [5, 'combine', 'Sentence Combination (Ghép câu)', false, 'mcq', 'Choose the sentence that best combines each pair of sentences in the following questions.'],
  [6, 'closest', 'Sentence Transformation (Biến đổi câu)', false, 'mcq', 'Choose the sentence that is closest in meaning to each of the following questions.'],
  [7, 'grammar', 'Short-answer Questions (Trắc nghiệm trả lời ngắn)', false, 'mcq', 'Choose the correct answer to each of the following questions.'],
  [8, 'syn', 'Closest / Opposite Meaning (Từ đồng / trái nghĩa)', false, 'mcq', 'Choose the word(s) {mean} in meaning to the underlined word(s) in each of the following questions.'],
  [9, 'stress', 'Stress (Trọng âm)', false, 'mcq', 'Choose the word that differs from the other three in the position of primary stress in each of the following questions.'],
  [10, 'error', 'Mistakes (Tìm lỗi sai)', false, 'mcq', 'Choose the underlined part that needs correction in each of the following questions.'],
  [11, 'gapfill', 'Gap Filling (Tự luận ngắn)', false, 'write', 'Complete each of the following sentences with the correct form of the words in brackets.'],
  [12, 'rewrite', 'Rewrite Sentences (Viết lại câu tự luận)', false, 'write', 'Rewrite each of the following sentences in such a way that it means almost the same as the original sentence, beginning with the words given.'],
  // Dạng cũ: không còn trong danh sách chọn, chỉ để mở và sửa các đề đã tạo trước đây
  [0, 'cloze-sent', 'Điền cụm từ / câu vào đoạn văn (dạng cũ)', true, 'blank', 'Read the following passage and choose the option that best fits each of the numbered blanks from {a} to {b}.'],
  [0, 'tf', 'Đọc hiểu Đúng / Sai (dạng cũ)', true, 'tf', 'Read the passage and decide whether the following statements are True (T) or False (F).'],
  [0, 'open-cloze', 'Đọc điền từ tự luận (dạng cũ)', true, 'blank-write', 'Read the passage and fill in each blank with ONE suitable word.'],
  [0, 'comm', 'Giao tiếp (dạng cũ)', false, 'mcq', 'Choose the most suitable response to complete each of the following exchanges.'],
  [0, 'reorder-words', 'Sắp xếp từ thành câu (dạng cũ)', false, 'write', 'Rearrange the given words/ phrases to make meaningful sentences.'],
].map(([no, key, name, passage, kind, instr]) => ({ no, key, name, passage, kind, instr, group: no ? '' : 'old' }));
TYPES.forEach(t => { const m = t.name.match(/^(.*?)\s*\((.*)\)\s*$/); t.en = m ? m[1] : t.name; t.vi = m ? m[2] : ''; });
export const T = Object.fromEntries(TYPES.map(t => [t.key, t]));
const nm2 = t => `<span class="tn"><span class="tn-en">${esc(t.en)}</span>${t.vi ? `<span class="tn-vi">${esc(t.vi)}</span>` : ''}</span>`;
export const MAIN = TYPES.filter(t => t.no);
export const TEXT_KINDS = ['advertisement', 'notice', 'announcement', 'leaflet', 'flyer', 'brochure', 'poster', 'email', 'letter', 'article', 'blog post', 'report', 'review', 'story', 'passage', 'text'];
/* ---------- đề mẫu từng dạng (giúp giáo viên nhận diện dạng bài) ---------- */
const O4 = (a, b, c, d) => `<div class="smp-o ${(m => m <= 14 ? 'c4' : m <= 30 ? 'c2' : 'col')(Math.max(...[a, b, c, d].map(x => x.replace(/<[^>]+>/g, '').length)))}"><span><b>A.</b> ${a}</span><span><b>B.</b> ${b}</span><span><b>C.</b> ${c}</span><span><b>D.</b> ${d}</span></div>`;
export const SAMPLES = {
  cloze: `<p class="smp-pass"><b>GREEN CAMPUS CHALLENGE</b><br>Want to make your school greener? Bring <b>(1) _______</b> reusable bottle and a cloth bag instead of choosing single-use products. Last year, our campaign <b>(2) _______</b> over 200 plastic bottles from being thrown away…</p><p><b>Question 1.</b></p>${O4('Ø (no article)', 'an', 'a', 'the')}<p><b>Question 2.</b></p>${O4('was preventing', 'prevents', 'prevented', 'has prevented')}`,
  arrange: `<p><b>Question 1.</b><br>a. Lan: Hello, Minh! It was wonderful! We donated clothes and books to the children.<br>b. Minh: Hi, Lan! How was the volunteer trip last weekend?<br>c. Minh: That sounds like a meaningful experience!</p>${O4('a – c – b', 'b – a – c', 'c – b – a', 'b – c – a')}<p class="faint">Có thể là hội thoại, lá thư (Dear…, Sincerely…) hoặc đoạn văn.</p>`,
  reading: `<p class="smp-pass">In our increasingly connected world, cyber attacks have evolved from rare technical pranks into a serious threat to modern society… (đoạn văn dài nhiều đoạn)</p><p><b>Question 1.</b> The word “those” in paragraph 2 refers to ________.</p>${O4('organisations', 'comparative studies', 'consequences', 'community services')}`,
  pron: `<p><b>Question 1.</b></p>${O4('<u>e</u>ssential', 'res<u>e</u>rve', 'contin<u>e</u>nt', '<u>e</u>cology')}<p class="faint">Phần gạch chân phát âm khác.</p>`,
  combine: `<p><b>Question 1.</b> She is very busy. She can't come to the party.</p><div class="smp-o col"><span><b>A.</b> If she were not so busy, she will come to the party.</span><span><b>B.</b> Unless she is so busy, she will come to the party.</span><span><b>C.</b> Unless she were not so busy, she could come to the party.</span><span><b>D.</b> If she were not so busy, she could come to the party.</span></div>`,
  closest: `<p><b>Question 1.</b> Candidates are not allowed to use their mobile phones during the exam.</p><div class="smp-o col"><span><b>A.</b> Candidates mustn't use their mobile phones during the exam.</span><span><b>B.</b> Candidates don't need to use their mobile phones during the exam.</span><span><b>C.</b> Candidates don't have to use their mobile phones during the exam.</span><span><b>D.</b> Candidates shouldn't use their mobile phones during the exam.</span></div>`,
  grammar: `<p><b>Question 1.</b> He will take the dog out for a walk _______ dinner.</p>${O4('until he finished', 'as soon as he finishes', 'when he was finishing', 'when he will finish')}<p class="faint">Câu ngữ pháp, từ vựng, cụm động từ… chọn 1 đáp án.</p>`,
  syn: `<p><b>Question 1.</b> Daisy is so <u>generous</u>. She is willing to give beggars her money.</p>${O4('loyal', 'careless', 'mean', 'kind')}<p class="faint">Chọn ĐỒNG nghĩa (CLOSEST) hoặc TRÁI nghĩa (OPPOSITE) với từ gạch chân.</p>`,
  stress: `<p><b>Question 1.</b></p>${O4('special', 'tradition', 'asleep', 'official')}<p class="faint">Từ có trọng âm chính khác ba từ còn lại.</p>`,
  error: `<p><b>Question 1.</b> He didn't get the job <u>despite of</u> his <u>experience</u> in the <u>field</u>.</p>${O4('field', 'experience', 'despite of', "didn't get")}<p class="faint">Chọn phần gạch chân cần sửa.</p>`,
  gapfill: `<p><b>Question 1.</b> This is the most beautiful place that I <b>(visit)</b> ________________.</p><p><b>Question 2.</b> My little brother always <b>(annoy)</b> ________________ me while I am doing the homework.</p><p class="faint">Học sinh gõ dạng đúng của từ trong ngoặc.</p>`,
  rewrite: `<p><b>Question 1.</b> Study hard, and you will pass the exam.<br>→ If you ________________________</p><p><b>Question 2.</b> I can't see Susan off at the airport tonight.<br>→ I wish ________________________</p><p class="faint">Học sinh viết tiếp câu bắt đầu bằng từ cho sẵn.</p>`,
};

/** Câu yêu cầu chuẩn của phần, điền số câu {a}–{b}, loại văn bản, CLOSEST/OPPOSITE */
export function stdInstr(p, a, b) {
  const t = T[p.type]; if (!t) return '';
  return t.instr.replace('{text}', p.opt && p.type === 'cloze' ? p.opt : 'advertisement').replace('{mean}', p.type === 'syn' && p.opt === 'OPPOSITE' ? 'OPPOSITE' : 'CLOSEST')
    .replace(' from {a} to {b}', a && b ? (a === b ? ` ${a}` : ` from ${a} to ${b}`) : '');
}
// câu yêu cầu mặc định của bản trước (để tự nâng cấp đề cũ sang câu yêu cầu chuẩn)
const OLD_INSTR = new Set(['Read the following text and mark the letter A, B, C or D on your answer sheet to indicate the option that best fits each of the numbered blanks.', 'Read the following passage and mark the letter A, B, C or D on your answer sheet to indicate the option that best fits each of the numbered blanks.', 'Read the following passage and mark the letter A, B, C or D on your answer sheet to indicate the correct answer to each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the word whose underlined part differs from the other three in pronunciation in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the word that differs from the other three in the position of primary stress in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the correct answer to each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the word(s) CLOSEST in meaning to the underlined word(s) in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the underlined part that needs correction in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the best arrangement of utterances or sentences to make a cohesive and coherent exchange or text in each of the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the sentence that best combines each pair of sentences in the following questions.', 'Mark the letter A, B, C or D on your answer sheet to indicate the sentence that is closest in meaning to each of the following questions.', 'Rewrite each of the following sentences, using the word(s) given in brackets, so that it has a similar meaning to the first one.']);
const nOpts = k => k === 'tf' ? 2 : 4;

/* ---------- làm sạch HTML từ ô soạn thảo / dán từ Word ---------- */
export function clean(html, block = false) {
  const d = new DOMParser().parseFromString('<div>' + (html || '') + '</div>', 'text/html').body.firstChild;
  const walk = n => [...n.childNodes].map(c => {
    if (c.nodeType === 3) return esc(c.textContent.replace(/ /g, ' '));
    if (c.nodeType !== 1) return '';
    const tg = c.nodeName.toLowerCase(), st = (c.getAttribute('style') || '').toLowerCase(), inner = walk(c);
    if (tg === 'span' && c.classList.contains('blk')) return '<span class="blk"></span>';
    if (tg === 'br') return '<br>';
    let out = inner;
    if (tg === 'b' || tg === 'strong' || /font-weight:\s*(bold|[6-9]00)/.test(st)) out = `<b>${out}</b>`;
    if (tg === 'i' || tg === 'em' || /font-style:\s*italic/.test(st)) out = `<i>${out}</i>`;
    if (tg === 'u' || /text-decoration[^;]*underline/.test(st)) out = `<u>${out}</u>`;
    if (block && /^(p|div|li|h[1-6])$/.test(tg)) return /^h[1-6]$/.test(tg) ? `<h3>${out}</h3>` : `<p>${out}</p>`;
    if (!block && /^(p|div|li)$/.test(tg)) return out + '<br>';
    return out;
  }).join('');
  let h = walk(d).replace(/<(b|i|u)><\/\1>/g, '').replace(/(<br>)+$/, '');
  if (block) { if (!/^<(p|h3)>/.test(h.trim()) && h.trim()) h = `<p>${h}</p>`; h = h.replace(/<p>(\s|<br>)*<\/p>/g, ''); }
  return h.trim();
}
const plain = h => new DOMParser().parseFromString('<div>' + (h || '') + '</div>', 'text/html').body.textContent;

/* ---------- chuyển dữ liệu đề cũ (parts) → trạng thái trình soạn ---------- */
function guessType(p) {
  const qs = p.qs, ins = plain(p.instr).toLowerCase(), allW = qs.length && qs.every(q => q[4] && q[4].w);
  const blanks = qs.length && qs.every(q => /^\(\d+\)$/.test(plain(q[0]).trim()));
  if (p.type && T[p.type]) return p.type === 'cloze-sent' ? 'cloze' : p.type === 'comm' ? 'grammar' : p.type;
  if (p.passage) {
    if (blanks) return allW ? 'open-cloze' : 'cloze';
    if (qs.every(q => q[1].length === 2 && /^t(rue)?$/i.test(plain(q[1][0]).trim()))) return 'tf';
    return 'reading';
  }
  if (allW) {
    if (/rewrite|similar|begin|word given|viết lại/.test(ins) || qs.some(q => q[4].stem)) return 'rewrite';
    if (/correct form|bracket|ngoặc|dạng đúng|chia/.test(ins) || qs.some(q => /\([a-z ]{2,25}\)\s*_{2,}|_{2,}/i.test(plain(q[0])))) return 'gapfill';
    return /rearrange|sắp xếp/.test(ins) ? 'reorder-words' : 'gapfill';
  }
  if (/arrangement|arrange|sắp xếp/.test(ins) || qs.some(q => /(^|<br>)\s*[a-e]\.\s/.test(q[0]) && (q[0].match(/<br>/g) || []).length >= 2)) return 'arrange';
  if (/pronounc|phát âm/.test(ins)) return 'pron';
  if (/stress|trọng âm/.test(ins)) return 'stress';
  if (/underlined.*meaning|meaning.*underlined|opposite|closest in meaning to the underlined/.test(ins)) return 'syn';
  if (/incorrect|correction|mistake|error|lỗi sai/.test(ins)) return 'error';
  if (/combine/.test(ins)) return 'combine';
  if (/closest in meaning|same meaning|nghĩa gần/.test(ins)) return 'closest';
  return 'grammar';
}
const blankify = h => (h || '').replace(/\(\s*\d{1,3}\s*\)\s*(?:_{2,}|…+|\.{3,})?/g, '<span class="blk"></span>');

export function fromParts(parts) {
  return (parts || []).map(p => {
    const type = guessType(p), t = T[type], ins = plain(p.instr).trim();
    const opt = type === 'cloze' ? ((ins.match(/read the following ((?:blog )?\w+)/i) || [])[1] || 'advertisement').toLowerCase() : type === 'syn' ? (/opposite/i.test(ins) ? 'OPPOSITE' : 'CLOSEST') : '';
    // đề nhập từ Word / đề cũ (chưa có dạng chuẩn): dùng câu yêu cầu chuẩn của dạng; đề đã soạn: giữ câu thầy cô đã sửa tay
    const auto = !p.type ? !!t.no || !ins : (!ins || OLD_INSTR.has(ins) || ins.replace(/ from \d+ to \d+| \d+(?=\.$)/, '') === stdInstr({ type, opt }));
    return {
      type, opt, auto, instr: ins || stdInstr({ type, opt }), passage: t.passage ? blankify(p.passage) : '',
      qs: p.qs.map(q => {
        const meta = q[4] || {}, x = { text: q[0] || '', opts: [...(q[1] || [])], ans: Array.isArray(q[2]) ? null : q[2], exp: plain(q[3] || ''), answers: Array.isArray(q[2]) ? [...q[2]] : [], stem: meta.stem || '', kw: meta.kw || '' };
        if (t.kind === 'blank' || t.kind === 'blank-write') x.text = '';
        if (t.kind === 'arrange') x.text = q[0].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
        if (t.kind === 'write' && !x.kw) { const m = x.text.match(/(?:\s|<br>)*(?:<b>)?\(\s*([A-Za-z](?:[A-Za-z ]|&#39;|[’']){0,20})\s*\)(?:<\/b>)?\s*$/); if (m) { x.kw = plain(m[1]).trim().toUpperCase(); x.text = x.text.slice(0, m.index).replace(/(\s|<br>)+$/, ''); } }
        if (t.kind === 'tf') { x.opts = ['True', 'False']; }
        while (x.opts.length < nOpts(t.kind) && t.kind !== 'write' && t.kind !== 'blank-write') x.opts.push('');
        return x;
      })
    };
  });
}
const newQ = kind => ({ text: '', opts: kind === 'tf' ? ['True', 'False'] : kind === 'write' || kind === 'blank-write' ? [] : ['', '', '', ''], ans: null, exp: '', answers: [], stem: '', kw: '' });
export const newPart = type => ({ type, opt: type === 'cloze' ? 'advertisement' : type === 'syn' ? 'CLOSEST' : '', auto: true, instr: stdInstr({ type }), passage: '', qs: T[type].passage && T[type].kind.startsWith('blank') ? [] : [newQ(T[type].kind)] });

/* ---------- trạng thái → dữ liệu đề (parts) ---------- */
export function toParts(state) {
  let n = 0;
  return state.map((p, pi) => {
    const t = T[p.type], start = n + 1; n += p.qs.length;
    let k = 0; const passage = t.passage ? (p.passage || '').replace(/<span class="blk"><\/span>/g, () => `(${start + k++}) _______`) : '';
    return {
      name: `Phần ${pi + 1}`, topic: t.name, type: p.type, opt: p.opt || '', instr: esc(p.auto !== false ? stdInstr(p, start, start + p.qs.length - 1) : p.instr), passage,
      qs: p.qs.map((q, qi) => {
        const num = start + qi, exp = esc(q.exp || '');
        if (t.kind === 'blank') return [`(${num})`, q.opts.map(o => o || ''), q.ans ?? null, exp];
        if (t.kind === 'blank-write') return [`(${num})`, [], q.answers.filter(Boolean), exp, { w: 1, stem: '' }];
        if (t.kind === 'write') return [q.text + (q.kw ? ` <b>(${esc(q.kw)})</b>` : ''), [], q.answers.filter(Boolean), exp, { w: 1, stem: q.stem || '', kw: q.kw || '' }];
        if (t.kind === 'arrange') return [q.text.split('\n').map(l => esc(l.trim())).filter(Boolean).join('<br>'), q.opts, q.ans ?? null, exp];
        return [q.text, q.opts.slice(0, t.kind === 'tf' ? 2 : q.opts.length), q.ans ?? null, exp];
      })
    };
  });
}

/* ---------- kiểm tra ---------- */
export function validate(state) {
  const errs = []; let n = 0, total = 0, missing = 0;
  state.forEach((p, pi) => {
    const t = T[p.type], start = n + 1; n += p.qs.length; total += p.qs.length;
    if (!p.qs.length) errs.push({ pi, msg: `Phần ${pi + 1}: chưa có câu hỏi.` });
    if (t.passage && !plain(p.passage).trim()) errs.push({ pi, msg: `Phần ${pi + 1}: chưa có đoạn văn (ngữ liệu).` });
    if (t.kind.startsWith('blank')) { const b = ((p.passage || '').match(/class="blk"/g) || []).length; if (b !== p.qs.length) errs.push({ pi, msg: `Phần ${pi + 1}: đoạn văn có ${b} chỗ trống nhưng có ${p.qs.length} câu.` }); }
    p.qs.forEach((q, qi) => {
      const num = start + qi;
      if ((t.kind === 'mcq' || t.kind === 'tf' || t.kind === 'write') && !plain(q.text).trim()) errs.push({ pi, qi, msg: `Câu ${num}: chưa có nội dung câu hỏi.` });
      if (t.kind === 'arrange' && !q.text.trim()) errs.push({ pi, qi, msg: `Câu ${num}: chưa có các ý cần sắp xếp.` });
      if (t.kind === 'write' || t.kind === 'blank-write') { if (!q.answers.filter(Boolean).length) { missing++; errs.push({ pi, qi, msg: `Câu ${num}: chưa có đáp án.` }); } return; }
      const filled = q.opts.filter(o => plain(o).trim()).length;
      if (filled < Math.min(2, q.opts.length) || q.opts.some(o => !plain(o).trim())) errs.push({ pi, qi, msg: `Câu ${num}: còn phương án để trống.` });
      if (q.ans == null) { missing++; errs.push({ pi, qi, msg: `Câu ${num}: chưa chọn đáp án đúng.` }); }
    });
  });
  return { errs, total, missing };
}

/* ---------- dữ liệu đề → văn bản (chế độ soạn bằng văn bản) ---------- */
export function partsToText(parts) {
  const tx = h => { const d = new DOMParser().parseFromString('<div>' + (h || '') + '</div>', 'text/html').body.firstChild; const w = n => [...n.childNodes].map(c => c.nodeType === 3 ? c.textContent : c.nodeType !== 1 ? '' : c.nodeName === 'BR' ? '\n' : c.nodeName === 'B' || c.nodeName === 'STRONG' ? `**${w(c)}**` : c.nodeName === 'U' ? `[u]${w(c)}[/u]` : c.nodeName === 'I' || c.nodeName === 'EM' ? `[i]${w(c)}[/i]` : w(c)).join(''); return w(d); };
  const out = []; let n = 0;
  parts.forEach((p, pi) => {
    out.push(`# Phần ${pi + 1} · ${p.topic || (T[p.type] || {}).name || ''}`.trim());
    if (p.instr) out.push(plain(p.instr));
    if (p.passage) {
      out.push('[Đoạn văn]');
      const d = new DOMParser().parseFromString('<div>' + p.passage + '</div>', 'text/html').body.firstChild;
      [...d.children].forEach(el => out.push(tx(el.innerHTML)));
      if (!d.children.length) out.push(tx(p.passage));
      out.push('[/Đoạn văn]');
    }
    p.qs.forEach(q => {
      out.push(`${++n}. ${tx(q[0])}`);
      if (q[4] && q[4].w) { if (q[4].stem !== undefined && !/^\(\d+\)$/.test(plain(q[0]).trim())) out.push(`=> ${q[4].stem || ''} _______`); if (q[2].length) out.push('Đáp án: ' + q[2].join(' | ')); }
      else out.push(q[1].map((o, k) => `${k === q[2] ? '*' : ''}${L[k]}. ${tx(o)}`).join('   '));
      if (q[3]) out.push('Giải thích: ' + plain(q[3]));
    });
    out.push('');
  });
  return out.join('\n').trim();
}

/* ---------- giao diện ---------- */
const ICON = { up: '↑', down: '↓', del: '🗑', dup: '⧉' };
export function mount(root, init, { onChange } = {}) {
  let state = init && init.length ? init : [];
  let cur = 0;
  const fire = () => { try { refreshInstr(); } catch (e) {} onChange && onChange(state); };
  const starts = () => { const s = []; let n = 0; state.forEach(p => { s.push(n + 1); n += p.qs.length; }); return s; };
  const curInstr = p => { if (p.auto === false) return p.instr; const i = state.indexOf(p), a = starts()[i]; return stdInstr(p, a, a + p.qs.length - 1); };
  const refreshInstr = () => { const p = state[cur], ta = root.querySelector('textarea[data-f="instr"]'); if (p && ta && p.auto !== false && document.activeElement !== ta) ta.value = curInstr(p); };

  function partTabs() {
    const st = starts();
    return `<div class="bd-tabs">${state.map((p, i) => `<button type="button" class="chip ${i === cur ? 'on' : ''}" data-tab="${i}"><b>Phần ${i + 1}</b> · ${esc(T[p.type].name)} <small>(${p.qs.length ? `câu ${st[i]}–${st[i] + p.qs.length - 1}` : 'chưa có câu'})</small></button>`).join('')}<button type="button" class="chip add" data-addpart>＋ Thêm phần</button></div>`;
  }
  let pickSel = 'cloze';
  const sampleBox = key => { const t = T[key]; return `<div class="smp"><div class="smp-h"><b>Dạng ${t.no}. ${esc(t.en)} <span style="font-weight:600;color:var(--mute)">– ${esc(t.vi)}</span></b>${t.passage ? '<span class="tag">Có đoạn văn</span>' : ''}${t.kind === 'write' ? '<span class="tag sun">Tự luận: học sinh gõ đáp án</span>' : ''}</div><p class="smp-i">${esc(stdInstr({ type: key, opt: key === 'syn' ? 'OPPOSITE' : '' }, 1, 2))}</p>${SAMPLES[key] || ''}</div>`; };
  function picker() {
    return `<div class="bd-pick"><h3 style="margin:0 0 4px">Chọn dạng bài cho phần mới</h3><p class="faint" style="margin:0 0 12px">Bấm vào một dạng để xem <b>đề mẫu</b>, rồi bấm <b>Dùng dạng này</b>. Dạng có đoạn văn: màn hình chia đôi, bên trái đoạn văn, bên phải câu hỏi.</p>
      <div class="pick2"><div class="pick-list">${MAIN.map(t => `<button type="button" class="bd-type ${t.key === pickSel ? 'on' : ''}" data-pick="${t.key}"><b class="no">${t.no}</b>${nm2(t)}</button>`).join('')}</div>
      <div class="pick-prev"><div id="smpBox">${sampleBox(pickSel)}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn red" data-newtype="${pickSel}" id="smpUse">✓ Dùng dạng này</button>${state.length ? '<button type="button" class="btn" data-cancelpick>Huỷ</button>' : ''}</div></div></div></div>`;
  }


  const rt = (f, html, ph, attrs = '') => `<div class="rt" contenteditable="true" data-f="${f}" data-ph="${esc(ph)}" ${attrs}>${html || ''}</div>`;

  function qCard(p, q, qi, num) {
    const t = T[p.type], k = t.kind, nm = `ans-${cur}-${qi}`;
    const opts = () => `<div class="bd-opts ${q.opts.every(o => plain(o).length < 26) ? 'grid4' : ''}">${q.opts.map((o, oi) => `<div class="bd-opt ${q.ans === oi ? 'ok' : ''}"><label class="bd-radio" title="Chọn ${L[oi]} là đáp án đúng"><input type="radio" name="${nm}" data-ans="${oi}" ${q.ans === oi ? 'checked' : ''}><b>${L[oi]}.</b></label>${k === 'tf' ? `<span>${esc(o)}</span>` : rt(`opt-${oi}`, o, 'Phương án ' + L[oi], 'data-one')}</div>`).join('')}</div>
      ${k === 'mcq' || k === 'blank' || k === 'arrange' ? `<div class="bd-mini"><button type="button" data-optadd ${q.opts.length >= 4 ? 'disabled' : ''}>＋ phương án</button><button type="button" data-optdel ${q.opts.length <= 2 ? 'disabled' : ''}>− phương án</button><span class="faint">Bấm nút tròn để chọn đáp án đúng</span></div>` : ''}`;
    let body = '';
    if (k === 'mcq') body = rt('text', q.text, p.type === 'pron' || p.type === 'stress' ? '(Có thể để trống)' : 'Nội dung câu hỏi… (bôi đen rồi bấm B, I, U hoặc Ctrl+B, Ctrl+I, Ctrl+U)') + opts();
    if (k === 'tf') body = rt('text', q.text, 'Câu nhận định…') + opts();
    if (k === 'blank') body = `<div class="faint">Chỗ trống <b>(${num})</b> trong đoạn văn</div>` + opts();
    if (k === 'arrange' && p.type === 'arrange') body = `<div class="faint">Các ý a – e của câu ${num} soạn ở khung <b>NGỮ LIỆU</b> bên trái.</div>` + opts();
    else if (k === 'arrange') body = `<textarea data-f="items" rows="${Math.max(3, q.text.split('\n').length)}" placeholder="Mỗi ý một dòng, ví dụ:&#10;a. Nam: Hi, Lan!&#10;b. Lan: Hello…">${esc(q.text)}</textarea>` + opts();
    if (k === 'write' && p.type === 'gapfill') body = rt('text', q.text, 'Câu có từ trong ngoặc, ví dụ: This is the most beautiful place that I (visit) ________.');
    else if (k === 'write') body = rt('text', q.text, p.type === 'reorder-words' ? 'in Britain/ the biggest/ London/ city/ is' : 'Câu gốc, ví dụ: Study hard, and you will pass the exam.')
      + `<div class="bd-row">${p.type === 'rewrite' && q.kw ? `<label>Từ gợi ý<input data-f="kw" value="${esc(q.kw)}" placeholder="FOR"></label>` : ''}<label style="flex:2">${p.type === 'rewrite' ? 'Bắt đầu bằng (→)' : 'Gợi ý đầu câu (⇒)'}<input data-f="stem" value="${esc(q.stem)}" placeholder="${p.type === 'rewrite' ? 'If you' : 'Có thể để trống'}"></label></div>`;
    if (k === 'write' || k === 'blank-write') body += `${k === 'blank-write' ? `<div class="faint">Chỗ trống <b>(${num})</b> trong đoạn văn</div>` : ''}<label class="bd-ans">Đáp án đúng <small class="faint">(nhiều cách viết đúng: mỗi cách một dòng; chữ trong ngoặc như (that) là có hay không đều đúng)</small><textarea data-f="answers" rows="2" placeholder="${k === 'blank-write' ? 'which' : "We haven't decorated this room for five years."}">${esc(q.answers.join('\n'))}</textarea></label>`;
    const missing = (k === 'write' || k === 'blank-write') ? !q.answers.filter(Boolean).length : q.ans == null;
    return `<div class="bd-q ${missing ? 'miss' : ''}" data-qi="${qi}"><div class="bd-qh"><b>Câu ${num}</b>${missing ? '<span class="tag red">Chưa có đáp án</span>' : ''}<span class="sp"></span><button type="button" data-qup title="Lên">${ICON.up}</button><button type="button" data-qdown title="Xuống">${ICON.down}</button><button type="button" data-qdup title="Nhân bản">${ICON.dup}</button><button type="button" data-qdel title="Xóa câu">${ICON.del}</button></div>${body}
      <details class="bd-exp" ${q.exp ? 'open' : ''}><summary>Lời giải (không bắt buộc)</summary><textarea data-f="exp" rows="2" placeholder="Giải thích vì sao chọn đáp án này…">${esc(plain(q.exp))}</textarea></details></div>`;
  }
  function questions() {
    const p = state[cur], st = starts()[cur], t = T[p.type];
    return `${p.qs.map((q, qi) => qCard(p, q, qi, st + qi)).join('')}<button type="button" class="btn primary" data-qadd style="align-self:flex-start">＋ Thêm câu</button>${t.kind.startsWith('blank') ? '<p class="faint" style="margin:0">Mỗi lần bấm "Chèn chỗ trống" trong đoạn văn sẽ tự thêm một câu.</p>' : ''}`;
  }
  function partView() {
    const p = state[cur], t = T[p.type];
    const head = `<div class="bd-ph"><b style="font-size:18px;color:var(--navy)">Phần ${cur + 1}</b><select data-settype title="Đổi dạng bài">${TYPES.filter(x => x.no || x.key === p.type).map(x => `<option value="${x.key}" ${x.key === p.type ? 'selected' : ''}>${x.no ? x.no + '. ' : ''}${esc(x.en)}${x.vi ? ' – ' + esc(x.vi) : ''}</option>`).join('')}</select>${p.type === 'cloze' ? `<select data-setopt title="Loại văn bản">${[...new Set([...TEXT_KINDS, p.opt || 'advertisement'])].map(k => `<option ${k === (p.opt || 'advertisement') ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>` : ''}${p.type === 'syn' ? `<select data-setopt title="Đồng nghĩa hay trái nghĩa"><option value="CLOSEST" ${p.opt !== 'OPPOSITE' ? 'selected' : ''}>Đồng nghĩa (CLOSEST)</option><option value="OPPOSITE" ${p.opt === 'OPPOSITE' ? 'selected' : ''}>Trái nghĩa (OPPOSITE)</option></select>` : ''}${SAMPLES[p.type] ? '<button type="button" class="btn" data-sample style="min-height:38px;padding:0 12px;font-size:13.5px">👁 Xem đề mẫu</button>' : ''}<span class="sp"></span><button type="button" class="btn" data-pup ${cur === 0 ? 'disabled' : ''}>↑ Lên</button><button type="button" class="btn" data-pdown ${cur === state.length - 1 ? 'disabled' : ''}>↓ Xuống</button><button type="button" class="btn" data-pdel style="border-color:var(--red);color:var(--red)">Xóa phần</button></div>
      <label class="field"><span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">Câu yêu cầu ${p.auto !== false ? '<span class="tag ok" style="font-size:11.5px">Chuẩn · tự điền số câu</span>' : '<span class="tag sun" style="font-size:11.5px">Đã sửa tay</span><button type="button" class="btn" data-stdinstr style="min-height:30px;padding:0 10px;font-size:13px">↺ Dùng câu yêu cầu chuẩn</button>'}</span><textarea data-f="instr" rows="2">${esc(curInstr(p))}</textarea></label>`;
    const qcol = `<div class="bd-qcol"><div class="bd-colh">CÂU HỎI</div>${questions()}</div>`;
    if (p.type === 'arrange') return head + `<div class="bd-split"><div class="bd-pcol bd-arrcol"><div class="bd-colh">NGỮ LIỆU · CÁC Ý CẦN SẮP XẾP</div>${arrItems()}</div>${qcol}</div>`;
    if (!t.passage) return head + qcol;
    return head + `<div class="bd-split"><div class="bd-pcol"><div class="bd-colh">ĐOẠN VĂN (NGỮ LIỆU)</div>
      <div class="bd-tb"><button type="button" data-cmd="bold" title="In đậm (Ctrl+B)"><b>B</b></button><button type="button" data-cmd="italic" title="In nghiêng (Ctrl+I)"><i>I</i></button><button type="button" data-cmd="underline" title="Gạch chân (Ctrl+U)"><u>U</u></button><button type="button" data-cmd="h3">Tiêu đề</button><button type="button" data-cmd="p">Đoạn thường</button>${t.kind.startsWith('blank') ? '<button type="button" data-cmd="blank" class="hl">＋ Chèn chỗ trống</button>' : ''}</div>
      <div class="faint" style="font-size:12px">Web tự lùi đầu dòng và căn đều hai bên khi hiển thị cho học sinh.</div>
      <div class="rt passage" contenteditable="true" data-f="passage" data-ph="Dán hoặc gõ đoạn văn vào đây…${t.kind.startsWith('blank') ? ' Đặt con trỏ ở chỗ cần để trống rồi bấm ＋ Chèn chỗ trống.' : ''}">${numberBlanks(p.passage, starts()[cur])}</div></div>${qcol}</div>`;
  }
  const numberBlanks = (h, st) => { let k = 0; return (h || '').replace(/<span class="blk"><\/span>/g, () => `<span class="blk" contenteditable="false">(${st + k++})</span>`); };

  function render() {
    if (!state.length) { root.innerHTML = `<div class="bd">${picker()}</div>`; return; }
    if (cur >= state.length) cur = state.length - 1;
    root.innerHTML = `<div class="bd">${partTabs()}<div class="bd-part">${partView()}</div><div class="bd-pickwrap hide">${picker()}</div></div>`;
  }
  function arrItems() {
    const p = state[cur], st = starts()[cur];
    return p.qs.map((q, qi) => `<div class="bd-arr" data-qi="${qi}"><b>Câu ${st + qi}</b><textarea data-f="items" rows="${Math.max(4, q.text.split('\n').length + 1)}" placeholder="Mỗi ý một dòng, ví dụ:&#10;a. Minh: Hi, Lan! How was the volunteer trip?&#10;b. Lan: Hello, Minh! It was wonderful!&#10;c. Minh: That sounds like a meaningful experience!&#10;(Lá thư: có thể thêm dòng Dear… ở đầu, Sincerely… ở cuối)">${esc(q.text)}</textarea></div>`).join('') || '<p class="faint">Bấm ＋ Thêm câu ở khung bên phải.</p>';
  }
  const rerenderQs = () => { const c = root.querySelector('.bd-qcol'); if (c) { c.innerHTML = '<div class="bd-colh">CÂU HỎI</div>' + questions(); } const ac = root.querySelector('.bd-arrcol'); if (ac) ac.innerHTML = '<div class="bd-colh">NGỮ LIỆU · CÁC Ý CẦN SẮP XẾP</div>' + arrItems(); root.querySelector('.bd-tabs').outerHTML = partTabs(); };
  const renumberPassage = () => { const st = starts()[cur]; root.querySelectorAll('.passage .blk').forEach((s, k) => { s.textContent = `(${st + k})`; s.setAttribute('contenteditable', 'false'); }); };
  const syncBlanks = () => {
    const p = state[cur], t = T[p.type]; if (!t.kind.startsWith('blank')) return;
    const b = ((p.passage || '').match(/class="blk"/g) || []).length;
    if (b > p.qs.length) { while (p.qs.length < b) p.qs.push(newQ(t.kind)); rerenderQs(); }
    renumberPassage();
  };

  // ---- sự kiện ----
  root.addEventListener('mousedown', e => { if (e.target.closest('[data-cmd],.bd-tb button')) e.preventDefault(); });
  root.addEventListener('click', async e => {
    const b = e.target.closest('button,[data-ans]'); if (!b) return;
    const p = state[cur], ds = b.dataset, qEl = b.closest('[data-qi]'), qi = qEl ? +qEl.dataset.qi : -1;
    if (ds.tab != null) { cur = +ds.tab; render(); return; }
    if (ds.stdinstr != null) { p.auto = true; render(); fire(); return; }
    if (ds.pick) { pickSel = ds.pick; const pk = b.closest('.bd-pick'); pk.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('on', x === b)); pk.querySelector('#smpBox').innerHTML = sampleBox(pickSel); pk.querySelector('#smpUse').dataset.newtype = pickSel; return; }
    if (ds.sample != null) { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="dialog" style="width:min(860px,100%);max-width:860px;max-height:86vh;overflow:auto">${sampleBox(p.type)}<button type="button" class="btn" data-x style="align-self:flex-end">Đóng</button></div>`; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('[data-x]')) m.remove(); }); return; }
    if (ds.addpart != null) { root.querySelector('.bd-pickwrap').classList.remove('hide'); root.querySelector('.bd-pickwrap').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (ds.cancelpick != null) { root.querySelector('.bd-pickwrap').classList.add('hide'); return; }
    if (ds.newtype) { state.push(newPart(ds.newtype)); cur = state.length - 1; render(); fire(); return; }
    if (ds.cmd) {
      const ed = root.querySelector('.passage'); if (document.activeElement !== ed && !ed.contains(document.getSelection().anchorNode)) ed.focus();
      if (ds.cmd === 'blank') {
        const sel = getSelection(); let r = sel.rangeCount ? sel.getRangeAt(0) : null;
        if (!r || !ed.contains(r.startContainer)) { r = document.createRange(); r.selectNodeContents(ed.lastElementChild || ed); r.collapse(false); }
        r.deleteContents();
        const sp = document.createElement('span'); sp.className = 'blk'; sp.contentEditable = 'false'; sp.textContent = '(?)';
        const after = document.createTextNode('\u00a0'); r.insertNode(after); r.insertNode(sp);
        const before = sp.previousSibling; if (!before || (before.nodeType === 3 && !/\s$/.test(before.textContent))) sp.before(document.createTextNode(' '));
        const nr = document.createRange(); nr.setStart(after, 1); nr.collapse(true); sel.removeAllRanges(); sel.addRange(nr);
      }
      else if (ds.cmd === 'h3' || ds.cmd === 'p') document.execCommand('formatBlock', false, ds.cmd);
      else document.execCommand(ds.cmd);
      ed.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    if (ds.pup != null || ds.pdown != null) { const j = cur + (ds.pup != null ? -1 : 1); [state[cur], state[j]] = [state[j], state[cur]]; cur = j; render(); fire(); return; }
    if (ds.pdel != null) { if (!(await ask(`Xóa Phần ${cur + 1}?`, { message: `Phần này có ${p.qs.length} câu hỏi. Xóa rồi không khôi phục được.`, danger: true, ok: 'Xóa phần' }))) return; state.splice(cur, 1); cur = Math.max(0, cur - 1); render(); fire(); return; }
    if (ds.qadd != null) { p.qs.push(newQ(T[p.type].kind)); if (T[p.type].kind.startsWith('blank')) toast2('Nhớ chèn thêm chỗ trống trong đoạn văn cho câu mới.'); rerenderQs(); fire(); root.querySelector('.bd-q:last-of-type')?.scrollIntoView({ block: 'nearest' }); return; }
    if (qi < 0) return;
    const q = p.qs[qi];
    if (ds.ans != null) { q.ans = +ds.ans; b.closest('.bd-q').querySelectorAll('.bd-opt').forEach((l, k) => l.classList.toggle('ok', k === q.ans)); const qq = b.closest('.bd-q'); qq.classList.remove('miss'); qq.querySelector('.tag.red')?.remove(); fire(); return; }
    if (ds.optadd != null && q.opts.length < 4) { q.opts.push(''); rerenderQs(); fire(); return; }
    if (ds.optdel != null && q.opts.length > 2) { q.opts.pop(); if (q.ans >= q.opts.length) q.ans = null; rerenderQs(); fire(); return; }
    if (ds.qup != null && qi > 0) { [p.qs[qi - 1], p.qs[qi]] = [p.qs[qi], p.qs[qi - 1]]; rerenderQs(); fire(); return; }
    if (ds.qdown != null && qi < p.qs.length - 1) { [p.qs[qi + 1], p.qs[qi]] = [p.qs[qi], p.qs[qi + 1]]; rerenderQs(); fire(); return; }
    if (ds.qdup != null) { p.qs.splice(qi + 1, 0, JSON.parse(JSON.stringify(q))); rerenderQs(); fire(); return; }
    if (ds.qdel != null) { if (!(await ask(`Xóa câu ${starts()[cur] + qi}?`, { danger: true, ok: 'Xóa câu' }))) return; p.qs.splice(qi, 1); rerenderQs(); renumberPassage(); fire(); return; }
  });
  root.addEventListener('change', async e => {
    const so = e.target.closest('[data-setopt]'); if (so) { state[cur].opt = so.value; refreshInstr(); fire(); return; }
    const s = e.target.closest('[data-settype]'); if (!s) return;
    const p = state[cur], from = T[p.type], to = T[s.value];
    if (from.kind !== to.kind && p.qs.length && !(await ask('Đổi dạng bài?', { message: 'Cách nhập câu hỏi sẽ thay đổi. Nội dung câu hỏi được giữ lại nếu phù hợp.', ok: 'Đổi dạng bài', icon: 'warn' }))) { s.value = p.type; return; }
    p.auto = true; p.opt = s.value === 'cloze' ? 'advertisement' : s.value === 'syn' ? 'CLOSEST' : '';
    p.qs.forEach(q => { if (to.kind === 'tf') { q.opts = ['True', 'False']; if (q.ans > 1) q.ans = null; } else if ((to.kind === 'mcq' || to.kind.startsWith('blank') || to.kind === 'arrange') && !q.opts.length) q.opts = ['', '', '', '']; });
    if (!to.passage) p.passage = '';
    p.type = s.value; render(); fire();
  });
  root.addEventListener('input', e => {
    const el = e.target.closest('[data-f]'); if (!el) return;
    const p = state[cur], f = el.dataset.f, qEl = el.closest('[data-qi]'), q = qEl ? p.qs[+qEl.dataset.qi] : null;
    if (f === 'instr') { p.instr = el.value; if (p.auto !== false) { p.auto = false; const tg = el.closest('label').querySelector('.tag'); if (tg) { tg.className = 'tag sun'; tg.textContent = 'Đã sửa tay'; } } }
    else if (f === 'passage') { p.passage = clean(el.innerHTML, true); syncBlanks(); }
    else if (f === 'text') q.text = clean(el.innerHTML);
    else if (f.startsWith('opt-')) q.opts[+f.slice(4)] = clean(el.innerHTML);
    else if (f === 'items') q.text = el.value;
    else if (f === 'kw') q.kw = el.value.trim().toUpperCase();
    else if (f === 'stem') q.stem = el.value;
    else if (f === 'exp') q.exp = el.value;
    else if (f === 'answers') { q.answers = el.value.split('\n').map(x => x.trim()).filter(Boolean); qEl.classList.toggle('miss', !q.answers.length); }
    fire();
  });
  // ô một dòng: Enter không xuống dòng; dán từ Word: giữ in đậm, nghiêng, gạch chân
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-one]')) e.preventDefault(); if ((e.ctrlKey || e.metaKey) && /^[biu]$/i.test(e.key) && e.target.closest('.rt')) { e.preventDefault(); document.execCommand({ b: 'bold', i: 'italic', u: 'underline' }[e.key.toLowerCase()]); e.target.dispatchEvent(new Event('input', { bubbles: true })); } });
  root.addEventListener('paste', e => {
    const el = e.target.closest('.rt'); if (!el) return;
    e.preventDefault();
    const html = e.clipboardData.getData('text/html'), txt = e.clipboardData.getData('text/plain');
    const block = el.classList.contains('passage');
    let ins = html ? clean(html, block) : block ? txt.split(/\r?\n/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('') : esc(txt).replace(/\r?\n/g, el.hasAttribute('data-one') ? ' ' : '<br>');
    if (el.hasAttribute('data-one')) ins = ins.replace(/<br>/g, ' ');
    if (block) ins = blankify(ins).replace(/<span class="blk"><\/span>/g, '<span class="blk" contenteditable="false">(?)</span>');
    document.execCommand('insertHTML', false, ins);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const toast2 = m => { const t = document.getElementById('toast') || document.querySelector('.toast'); if (window.__toast) window.__toast(m); else if (t) { t.textContent = m; } };

  // thanh B I U nổi phía trên ô đang soạn (câu hỏi, phương án)
  const fl = document.createElement('div'); fl.className = 'bd-float hide';
  fl.innerHTML = '<button type="button" data-fx="bold" title="In đậm (Ctrl+B)"><b>B</b></button><button type="button" data-fx="italic" title="In nghiêng (Ctrl+I)"><i>I</i></button><button type="button" data-fx="underline" title="Gạch chân (Ctrl+U)"><u>U</u></button>';
  document.body.appendChild(fl);
  let flFor = null;
  fl.addEventListener('mousedown', e => e.preventDefault());
  fl.addEventListener('click', e => { const b = e.target.closest('[data-fx]'); if (!b || !flFor) return; document.execCommand(b.dataset.fx); flFor.dispatchEvent(new Event('input', { bubbles: true })); });
  root.addEventListener('focusin', e => { const el = e.target.closest('.rt'); if (!el || el.classList.contains('passage')) return; flFor = el; const r = el.getBoundingClientRect(); fl.classList.remove('hide'); fl.style.top = (scrollY + r.top - 40) + 'px'; fl.style.left = (scrollX + r.right - 120) + 'px'; });
  root.addEventListener('focusout', e => { setTimeout(() => { if (!root.contains(document.activeElement) || !document.activeElement.closest('.rt') || document.activeElement.classList.contains('passage')) { fl.classList.add('hide'); flFor = null; } }, 100); });

  render();
  return {
    get: () => state,
    set: (s, keepTab) => { state = s; if (!keepTab) cur = 0; render(); },
    focusPart: i => { cur = i; render(); },
    focusQ: (pi, qi) => { cur = pi; render(); root.querySelectorAll('.bd-q')[qi]?.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
  };
}

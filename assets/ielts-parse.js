// Nhận diện đề IELTS Reading / Writing từ file Word (bố cục như sách Cambridge IELTS):
//   READING PASSAGE 1 · You should spend about… · tiêu đề · các đoạn (có thể đánh A, B, C…)
//   Questions 1–5 · câu yêu cầu · câu hỏi đánh số "1  …" · phương án "A  …" · danh sách (List of Headings…)
//   ANSWER KEY / ĐÁP ÁN ở cuối: "1 TRUE  2 FALSE … 12&13 B, D … 21 nap / short nap"
// Kết quả: { parts, total, errors } theo định dạng đề của website (giống toParts trong builder.js).

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[u\](.+?)\[\/u\]/gi, '<u>$1</u>').replace(/\[i\](.+?)\[\/i\]/gi, '<i>$1</i>');
const bare = s => String(s || '').replace(/\*\*|\[\/?[ui]\]/gi, '').trim();
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv'];
const NUMW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const DASH = '(?:[-–—]|to|and|&)';
const RE_GROUP = new RegExp(`^questions?\\s+(\\d{1,2})(?:\\s*${DASH}\\s*(\\d{1,2}))?\\s*[.:]?$`, 'i');
const RE_PASS = /^(?:reading\s+passage|passage)\s*(\d)?\b|^reading$/i;
const RE_KEY = /^(?:answer\s*keys?|answers?|key|đáp\s*án)\b[\s:]*$|^listening\s+and\s+reading\s+answer\s*keys?\b/i;
const isPass = b => RE_PASS.test(b) && b.length < 40 && !/\b(?:has|have|is|are|contains?|below|above|and|or)\b/i.test(b);
const RE_LIMIT = /(ONE WORD ONLY|ONE WORD AND\/OR A NUMBER|NO MORE THAN (?:ONE|TWO|THREE) WORDS?(?: AND\/OR A NUMBER)?|(?:ONE|TWO|THREE) WORDS? (?:AND\/OR A NUMBER )?ONLY)/i;
const GAP = /(\(?\b(\d{1,2})\)?)\s*(?:[.…·_-]{3,}|_{2,})/g;
const SKIP = /^(?:in boxes|write (?:the correct|your answers|true|yes|no|the appropriate)|on your answer sheet|nb\b|true\b|false\b|not given\b|yes\b|no\b|if the statement|if there is no|if it is impossible|you may use|choose (?:one|no more|two words|three words|one word)|reading passage \d+ has|which (?:paragraph|section) contains|choose the correct heading|look at the following|match each|complete (?:each sentence|the (?:notes|table|summary|flow-chart|form|diagram|sentences))|answer the questions|label the diagram|choose the correct letter|choose (?:two|three) letters|list of|label the (?:map|plan|diagram)|choose \w+ answers from the box|write (?:one|no more|the correct letter)|next to questions?)/i;

export const isIELTS = t => /^\s*(?:reading\s+passage\s*\d|writing\s+task\s*[12]|part\s*[1-4]\s+questions?\s+\d+\s*[-–—]\s*\d+)/im.test(t) || (/^\s*questions?\s+\d+\s*(?:[-–—]|to|and)\s*\d+/im.test(t) && /(NOT GIVEN|List of Headings|correct heading|headings below|Choose TWO letters|from the passage for each answer)/i.test(t));

function keyMap(lines) {
  const key = {};
  lines = lines.map(l => String(l).replace(/\bNOTGIVEN\b/gi, 'NOT GIVEN'));
  lines.forEach(l => {
    const s = bare(l).replace(/\t/g, '   ');
    // "12&13 B, D" / "12-13 B D" / "21-23 A, C, E"
    const RG = /(\d{1,2})\s*(?:&|and|[-–—]|,)\s*(\d{1,2})\s*[.):]?\s+([A-J](?:\s*(?:,|and|&|\s)\s*[A-J]){1,2})\b/gi;
    for (const m of s.matchAll(RG)) { const L = m[3].toUpperCase().match(/[A-J]/g); key['pair' + m[1]] = L; L.forEach((x, j) => key[String(+m[1] + j)] = x); }
    const rest = s.replace(RG, ' ');
    const toks = [...rest.matchAll(/(?:^|\s)(\d{1,2})\s*[.):]?\s+(.+?)(?=\s+\d{1,2}\s*[.):]?\s+\S|$)/g)];
    toks.forEach(m => { const v = m[2].trim().replace(/\s+(?:reading\s+passage|part)\s*\d.*$/i, '').replace(/\s+IN\s*EITHER\s*ORDER.*$/i, '').replace(/\s+questions?\s+\d+.*$/i, '').replace(/\s{2,}/g, ' '); if (v) key[m[1]] = v; });
  });
  return key;
}

export function parseIELTS(text) {
  const raw = String(text || '').replace(/\r/g, '').split('\n').map(l => l.replace(/ /g, ' ').trim());
  const errors = [];
  let ki = raw.findIndex((l, i) => i > 10 && RE_KEY.test(bare(l)));
  // đáp án: có thể chia "Listening" / "Reading" (hai phần đều đánh số 1–40)
  const kl = ki >= 0 ? raw.slice(ki + 1) : [], seg = { R: [], L: [] }; let sk = 'R';
  kl.forEach(l => { const b = bare(l); if (/^(?:test\s*\d+\s*)?listening\b/i.test(b) && b.length < 30) { sk = 'L'; return; } if (/^(?:test\s*\d+\s*)?reading\b/i.test(b) && b.length < 30) { sk = 'R'; return; } seg[sk].push(l); });
  const keyR = keyMap(seg.R), keyL = seg.L.length ? keyMap(seg.L) : keyR;
  let key = keyR;
  const lines = (ki >= 0 ? raw.slice(0, ki) : raw);

  // 1. Chia bài đọc và nhóm câu hỏi
  const passages = []; let P = null, G = null, label = '';
  const newP = (listen = false) => { P = { title: '', paras: [], groups: [], writing: false, listen }; passages.push(P); G = null; label = ''; };
  let inL = false;
  for (const l0 of lines) {
    const l = l0.trim(), b = bare(l); if (!b) continue;
    if (/^(?:test\s*\d+\s*)?listening$/i.test(b)) { inL = true; continue; }
    const pm = b.match(/^(?:listening\s+)?part\s*([1-4])\b\s*(?:questions?\s+(\d{1,2})\s*(?:[-–—]|to)\s*(\d{1,2}))?\s*$/i);
    if (pm && (inL || pm[2])) { inL = true; newP(true); P.part = +pm[1]; if (pm[2]) { G = { a: +pm[2], b: +pm[3], lines: [] }; P.groups.push(G); } continue; }
    if (/^(?:test\s*\d+|reading|writing)$/i.test(b) && P && !P.listen && (P.paras.length || P.groups.length || P.writing)) continue;   // đầu/chân trang lặp lại giữa bài (Test 1, Reading…)
    if (isPass(b)) inL = false;
    if (P && P.listen && /^(?:listening|test\s*\d+|\d{1,3})$/i.test(b)) continue;   // chân trang, số trang
    if (isPass(b)) { newP(); continue; }
    if (/^(?:test\s*\d+\s*)?writing(?:\s+task\s*[12])?$/i.test(b) || /^writing\s+task\s*[12]/i.test(b)) { newP(); P.writing = /task\s*1/i.test(b) ? 1 : /task\s*2/i.test(b) ? 2 : true; continue; }
    if (/^you should spend about/i.test(b) && P && !P.writing) continue;
    const gm = b.match(RE_GROUP);
    if (gm && G && P && G.a === +gm[1] && G.b === +(gm[2] || gm[1]) && G.lines.length) { G.lines.push(l); continue; }   // "…next to / Questions 25–30." xuống dòng: không phải nhóm mới
    if (gm) { if (!P) newP(inL); if (G && !G.lines.length && P.groups[P.groups.length - 1] === G) P.groups.pop(); G = { a: +gm[1], b: +(gm[2] || gm[1]), lines: [] }; P.groups.push(G); continue; }
    if (!P) newP(inL);
    if (G) { const sp = l.split(/\s+(?=[A-J]\s{3,}\S)/); if (sp.length > 1 && /^[A-J]\s/.test(sp[0])) sp.forEach(x => G.lines.push(x)); else G.lines.push(l); continue; }
    if (P.listen) continue;
    if (P.writing) { P.paras.push(l); continue; }
    if (/^[A-J]$/.test(b)) { label = b; continue; }
    if (!P.title && !P.paras.length && b.length < 90 && !/[.?!]$/.test(b)) { P.title = b; continue; }
    P.paras.push((label ? `<b>${label}</b>&nbsp; ` : '') + rich(l)); label = '';
  }

  // 2. Mỗi nhóm câu hỏi → một phần đề
  const parts = []; let total = 0;
  const pushPart = p => { parts.push(p); total += p.qs.length; };
  passages.forEach((P, pi) => {
    if (P.writing) {
      const txt = P.paras.filter(x => !/^you should spend about/i.test(bare(x)) && !/write at least \d+ words/i.test(bare(x)));
      const t1 = P.writing === 1 || /chart|graph|table|diagram|map|process|figures/i.test(txt.join(' '));
      pushPart({ name: `Phần ${parts.length + 1}`, topic: t1 ? 'Writing Task 1' : 'Writing Task 2', type: t1 ? 'ie-w1' : 'ie-w2', instr: t1 ? 'You should spend about 20 minutes on this task. Write at least 150 words.' : 'You should spend about 40 minutes on this task. Write at least 250 words.', passage: '', min: t1 ? 150 : 250, qs: [[txt.map(x => `<p>${rich(x)}</p>`).join(''), [], [], '', { essay: 1, min: t1 ? 150 : 250 }]] });
      return;
    }
    key = P.listen ? keyL : keyR;
    const passHtml = (P.title ? `<h3>${rich(P.title)}</h3>` : '') + P.paras.map(x => `<p>${x}</p>`).join('');
    P.groups.forEach((G, gi) => {
      const all = G.lines.map(l => ({ l, b: bare(l).replace(/\t+/g, '  ') }));
      const head = all.map(x => x.b).join(' ');
      const inRange = n => n >= G.a && n <= G.b;
      const lim = (head.match(RE_LIMIT) || [])[1];
      const NUM = /^(\d{1,2})[.)]?\s+(.+)$/, OPT = /^\*?\s*([A-J])[.)]?\s+(.+)$/, ROM = /^(x{0,1}(?:ix|iv|v?i{0,3}))[.)]?\s+(.+)$/i;
      const LT = P.listen ? (/choose (?:two|three) letters/i.test(head) ? 'il-multi' : /label the (?:map|plan|diagram)/i.test(head) && /correct letter/i.test(head) ? 'il-map' : /complete the sentences|answer the questions/i.test(head) ? 'il-short' : /^complete the/i.test(head.trim()) || /complete the (?:notes|table|summary|flow-?chart|form|diagram)/i.test(head) ? (/from the box|correct letter|list of/i.test(head) ? 'il-boxlist' : 'il-complete') : /complete the sentences|answer the questions/i.test(head) ? 'il-short' : /from the box|correct letter,? A[,–-]/i.test(head) && /next to questions?/i.test(head) ? 'il-match' : 'il-mcq') : '';
      const BASE = { 'il-multi': 'ie-multi', 'il-map': 'ie-info', 'il-boxlist': 'ie-sumlist', 'il-complete': 'ie-complete', 'il-short': 'ie-short', 'il-match': 'ie-feat', 'il-mcq': 'ie-mcq' };
      let type = LT ? BASE[LT] :
        /choose (?:two|three) letters/i.test(head) ? 'ie-multi' :
        /views of the writer|claims of the writer|YES\b.*NO\b.*NOT GIVEN/i.test(head) ? 'ie-ynng' :
        /agree with the information|TRUE\b.*FALSE\b.*NOT GIVEN/i.test(head) ? 'ie-tfng' :
        /list of headings|correct heading/i.test(head) ? 'ie-head' :
        /which (?:paragraph|section|chapter) contains/i.test(head) ? 'ie-info' :
        /correct ending/i.test(head) ? 'ie-end' :
        /list of words|using the list|from the box/i.test(head) ? 'ie-sumlist' :
        /label the diagram/i.test(head) ? 'ie-diagram' :
        /complete the (notes|table|summary|flow[- ]?chart|form|diagram)/i.test(head) ? 'ie-complete' :
        /complete the sentences|answer the questions/i.test(head) ? 'ie-short' :
        /list of (?:people|researchers|scientists|experts|writers|companies|countries|places|theories|studies|findings)|match each|look at the following/i.test(head) ? 'ie-feat' :
        'ie-mcq';
      const opt = LT === 'il-map' ? ((head.match(/label the (map|plan|diagram)/i) || [])[1] || 'map').toLowerCase() : LT === 'il-boxlist' ? ((head.match(/complete the (flow-?chart|summary|notes)/i) || [])[1] || 'flow-chart').toLowerCase().replace('flowchart', 'flow-chart') : type === 'ie-complete' ? (head.match(/complete the (notes|table|summary|flow[- ]?chart|form|diagram)/i) || [])[1]?.toLowerCase().replace(/flow[- ]?chart/, 'flow-chart') || 'notes' : type === 'ie-short' ? (/complete the sentences/i.test(head) ? 'sentences' : 'questions') : '';
      const part = { name: `Phần ${parts.length + 1}`, topic: '', type, same: gi > 0 ? 1 : undefined, lead: '', lt: '', it: '', opt, instr: '', passage: gi === 0 ? passHtml : '', limit: lim ? lim.toUpperCase() : '', list: [], nlist: '', qs: [] };
      const K = n => key[String(n)];
      const ansLetter = (n, labels) => { const v = (K(n) || '').trim(); if (!v) return null; const i = labels.findIndex(x => x.toLowerCase() === v.toLowerCase().replace(/[.)]$/, '')); return i >= 0 ? i : null; };
      const ansWords = n => (K(n) || '').split(/\s*(?:\/|\bOR\b|;)\s*/i).map(x => x.trim()).filter(Boolean);
      const items = [], opts = [], list = []; let box = [], cur = null;
      all.forEach(({ l, b }) => {
        if (/^list of [a-z ]+$/i.test(b) || /^(?:list of headings|list of people)$/i.test(b)) return;
        if (SKIP.test(b) && !(type === 'ie-multi' && /\?$/.test(b))) return;
        if (LT === 'il-match' && !cur && !/^[A-L][.)]?\s+\S/.test(b) && !/^\d/.test(b)) { if (/\?$/.test(b) || b.length > 40) part.lead = (part.lead ? part.lead + ' ' : '') + b; else if (!list.length) part.lt = b; else part.it = b; return; }
        if (LT === 'il-boxlist' && !/^[A-L][.)]?\s+\S/.test(b) && list.length && /^[A-Z][a-z]+$/.test(b)) return;
        let m;
        if (type === 'ie-head' && (m = b.match(ROM)) && m[1] && ROMAN.includes(m[1].toLowerCase()) && !/^\d/.test(b)) { list.push(m[2]); return; }
        if ((m = b.match(NUM)) && inRange(+m[1]) && !(type === 'ie-complete' || type === 'ie-diagram' || type === 'ie-sumlist')) { cur = { n: +m[1], text: m[2], opts: [], star: null }; items.push(cur); return; }
        if (!cur && G.a === G.b && (type === 'ie-mcq' || type === 'ie-short') && !OPT.test(b) && !/^(?:choose|write|circle|do not|answer|tick)\b/i.test(b) && b.length > 12) { cur = { n: G.a, text: b, opts: [], star: null }; items.push(cur); return; }   // câu đơn không đánh số ("Question 26")
        if ((m = b.match(OPT)) && (type === 'ie-mcq' || type === 'ie-multi')) { const tgt = cur || (type === 'ie-multi' ? (cur = { n: G.a, text: '', opts: [], star: null, multi: [] }, items.push(cur), cur) : null); if (tgt) { if (/^\*/.test(b)) (tgt.multi = tgt.multi || []).push(tgt.opts.length); tgt.opts.push(rich(l.replace(/^\*?\s*[A-J][.)]?\s+/, ''))); } return; }
        // danh sách chữ cái (người, đuôi câu, từ): có thể nhiều mục trên một dòng "A cost  B time"
        if (/^[A-L][.)]?\s+\S/.test(b) && /(ie-feat|ie-end|ie-sumlist|ie-info)/.test(type)) { const seg = b.split(/\s{2,}(?=[A-L][.)]?\s+\S)/); seg.forEach(sg => { const mm = sg.match(/^([A-L])[.)]?\s+(.+)$/); if (mm) list.push(mm[2].trim()); }); return; }
        if (type === 'ie-multi' && !cur) { cur = { n: G.a, text: b, opts: [], star: null, multi: [] }; items.push(cur); return; }
        if (type === 'ie-complete' || type === 'ie-diagram' || type === 'ie-sumlist') { if (!box.length && (/^(?:the )?(?:flow[- ]?chart|table|notes?|summary|diagram|form)\b.{0,40}\b(?:below|shows)\b/i.test(b) || /^complete the .+\b(?:using|from|with)\b/i.test(b))) return; box.push(l); return; }
        if (cur && !cur.opts.length) cur.text += ' ' + b;   // câu hỏi xuống dòng
      });
      // dạng điền khung: đánh dấu chỗ trống
      let bi = 0;
      const boxHtml = box.map((l, li) => { if (li === 0 && !GAP.test(bare(l)) && bare(l).length < 70 && !/[.?!:]$/.test(bare(l))) { GAP.lastIndex = 0; return `<p><b>${rich(bare(l))}</b></p>`; } GAP.lastIndex = 0; const t = rich(l).replace(GAP, (all, g, n) => { if (!inRange(+n)) return all; bi++; return `<b class="gap">(${n})</b> ________`; }); return /^[•\-–·]\s*/.test(bare(l)) ? `<p>• ${t.replace(/^(?:•|-|–|·)\s*/, '')}</p>` : `<p>${t}</p>`; }).join('');
      const L = n => Array.from({ length: n }, (_, i) => type === 'ie-head' ? ROMAN[i] : String.fromCharCode(65 + i));
      if (LT === 'il-map') { const mm = head.match(/letter,?\s*A\s*[-–—]\s*([A-L])/i); part.nlist = mm ? mm[1].toUpperCase().charCodeAt(0) - 64 : 8; }
      else if (type === 'ie-info') { const mm = head.match(/has (\w+) (?:paragraphs|sections|chapters)[,.]?\s*A\s*[-–—]\s*([A-L])/i); const m2 = head.match(/has (\w+) (?:paragraphs|sections|chapters)/i), w2 = m2 && (/^\d+$/.test(m2[1]) ? +m2[1] : NUMW[m2[1].toLowerCase()]); const n = mm ? (NUMW[mm[1].toLowerCase()] || (mm[2].charCodeAt(0) - 64)) : (w2 || 6); part.nlist = n; }
      if (type === 'ie-head' || type === 'ie-feat' || type === 'ie-end' || type === 'ie-sumlist') part.list = list;
      const lb = type === 'ie-info' ? L(+part.nlist) : L(list.length);
      if (type === 'ie-complete' || type === 'ie-diagram') {
        for (let n = G.a; n <= G.b; n++) part.qs.push([`(${n})`, [], ansWords(n), '', { w: 1, stem: '' }]);
        part.box = boxHtml; if (bi !== G.b - G.a + 1) errors.push(`Questions ${G.a}–${G.b}: tìm thấy ${bi} chỗ trống trong khung, cần ${G.b - G.a + 1}.`);
      } else if (type === 'ie-sumlist') {
        for (let n = G.a; n <= G.b; n++) part.qs.push([`(${n})`, lb, ansLetter(n, lb), '', { sel: 1 }]);
        part.box = boxHtml + `<div class="mlist"><b></b>${list.map((x, i) => `<div><b>${lb[i]}</b><span>${esc(x)}</span></div>`).join('')}</div>`;
      } else if (type === 'ie-multi') {
        const k = /choose three letters/i.test(head) ? 3 : 2; part.pick = k;
        const it = items[0] || { text: '', opts: [] }, A = key['pair' + G.a] ? key['pair' + G.a].map(x => x.charCodeAt(0) - 65) : (it.multi && it.multi.length === k ? it.multi : Array.from({ length: k }, (_, j) => K(G.a + j)).filter(Boolean).map(x => x.trim().toUpperCase().charCodeAt(0) - 65));
        const o = it.opts.length ? it.opts : Array(k === 3 ? 7 : 5).fill(''), AA = A.length === k ? A.sort((a, b) => a - b) : [];
        for (let j = 0; j < k; j++) part.qs.push([rich(it.text), o, AA, '', { multi: k, pair: j }]);
        if (G.b - G.a + 1 !== k) errors.push(`Questions ${G.a}–${G.b}: dạng chọn ${k} đáp án nhưng nhóm có ${G.b - G.a + 1} câu.`);
      } else {
        items.forEach(it => {
          if (type === 'ie-tfng' || type === 'ie-ynng') { const F = type === 'ie-tfng' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN']; const v = (K(it.n) || '').toUpperCase().replace(/NOTGIVEN/, 'NOT GIVEN').replace(/^T$/, 'TRUE').replace(/^F$/, 'FALSE').replace(/^NG$/, 'NOT GIVEN').replace(/^Y$/, 'YES').replace(/^N$/, 'NO'); const i = F.indexOf(v); part.qs.push([rich(it.text), F, i >= 0 ? i : null, '']); }
          else if (type === 'ie-mcq') { const st = it.multi && it.multi.length === 1 ? it.multi[0] : null; part.qs.push([rich(it.text), it.opts, st ?? ansLetter(it.n, ['A', 'B', 'C', 'D', 'E', 'F']), '']); }
          else if (type === 'ie-short') part.qs.push([rich(it.text).replace(GAP, '________'), [], ansWords(it.n), '', { w: 1, stem: '' }]);
          else part.qs.push([rich(it.text), lb, ansLetter(it.n, lb), '', { sel: 1 }]);
        });
        const got = part.qs.length;
        if (got !== G.b - G.a + 1) errors.push(`Questions ${G.a}–${G.b}: nhận được ${got} câu, cần ${G.b - G.a + 1}.`);
      }
      if (!part.qs.length) return;
      if (LT) { part.type = LT; if (LT === 'il-map') { part.qs.forEach(q => { q[1] = L(+part.nlist); }); errors.push(`Questions ${G.a}–${G.b} (bản đồ / sơ đồ): thầy cô chèn ảnh ${opt} trong trình soạn.`); }
        if (LT === 'il-match' || LT === 'il-boxlist') { part.box = (part.box || '').replace('<div class="mlist"><b></b>', `<div class="mlist"><b>${esc(part.lt || '')}</b>`); if (LT === 'il-match') { part.list = list; const lb2 = L(list.length); part.box = `<div class="mlist"><b>${esc(part.lt || '')}</b>${list.map((x, i) => `<div><b>${lb2[i]}</b><span>${esc(x)}</span></div>`).join('')}</div>` + (part.it ? `<p class="ith"><b>${esc(part.it)}</b></p>` : ''); } }
        part.plays = 1; }
      if (part.same && !parts.length) delete part.same;
      pushPart(part);
    });
  });
  // phần đầu của mỗi bài đọc mang bài đọc; nếu phần đầu bị bỏ (không có câu) thì phần kế tiếp nhận bài đọc
  parts.forEach((p, i) => { if (p.same && (i === 0 || (/^il-/.test(p.type) ? !/^il-/.test(parts[i - 1].type || '') : (!/^ie-/.test(parts[i - 1].type || '') || /^ie-w/.test(parts[i - 1].type))))) delete p.same; });
  return { parts, total, errors, ielts: true };
}

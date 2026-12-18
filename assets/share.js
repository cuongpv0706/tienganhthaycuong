/* Nút Chia sẻ: sao chép liên kết, Facebook, gửi qua ứng dụng của thiết bị.
   Hiện ở: chi tiết tin tức, bộ thẻ Flashcards, và từng đề trong danh sách Luyện đề. */
const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
const page = location.pathname.split('/').pop() || 'index.html';
const q = new URLSearchParams(location.search);
const ORIGIN = 'https://tienganhthaycuong.vn';
let pop = null;

function link(file, params) {
  const u = new URL(ORIGIN + '/' + file);
  for (const k in params) if (params[k]) u.searchParams.set(k, params[k]);
  return u.toString();
}
function toast(t) {
  const d = document.createElement('div'); d.textContent = t; d.setAttribute('role', 'status');
  d.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#0B2559;color:#fff;padding:11px 18px;border-radius:10px;font-size:15px;z-index:3000;box-shadow:0 8px 24px rgba(0,0,0,.25)';
  document.body.appendChild(d); setTimeout(() => d.remove(), 2600);
}
async function copy(url) {
  try { await navigator.clipboard.writeText(url); }
  catch (e) { const t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) {} t.remove(); }
  toast('Đã sao chép liên kết. Em dán vào Zalo, Facebook hoặc nhóm lớp nhé.');
}
function close() { if (pop) { pop.remove(); pop = null; } }
function open(btn, url, title) {
  close();
  pop = document.createElement('div'); pop.setAttribute('role', 'menu');
  pop.style.cssText = 'position:absolute;z-index:1500;min-width:230px;background:var(--card,#fff);color:var(--ink,#1B2A4A);border:1px solid var(--line,#D9E2F2);border-radius:12px;box-shadow:0 12px 32px rgba(10,25,60,.22);padding:6px;display:flex;flex-direction:column';
  const items = [['Sao chép liên kết', () => copy(url)],
    ['Chia sẻ lên Facebook', () => window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url), '_blank', 'noopener,width=620,height=560')]];
  if (navigator.share) items.push(['Gửi qua ứng dụng khác', () => navigator.share({ title, url }).catch(() => {})]);
  for (const [t, f] of items) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('role', 'menuitem');
    b.style.cssText = 'text-align:left;background:none;border:0;padding:10px 12px;border-radius:8px;font:inherit;font-size:15px;color:inherit;cursor:pointer';
    b.onmouseenter = () => b.style.background = 'var(--soft,#EEF3FC)'; b.onmouseleave = () => b.style.background = 'none';
    b.onclick = () => { close(); f(); }; pop.appendChild(b);
  }
  document.body.appendChild(pop);
  const r = btn.getBoundingClientRect(), w = pop.offsetWidth;
  pop.style.top = (window.scrollY + r.bottom + 6) + 'px';
  pop.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - w - 8)) + 'px';
}
function mk(url, title, compact) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn tatc-share';
  b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-label', 'Chia sẻ: ' + title); b.title = 'Chia sẻ';
  b.innerHTML = ICON + (compact ? '' : '<span style="margin-left:7px">Chia sẻ</span>');
  b.style.cssText = 'display:inline-flex;align-items:center;gap:0;flex:none' + (compact ? ';padding:8px 10px' : '');
  b.onclick = e => { e.preventDefault(); e.stopPropagation(); pop ? close() : open(b, url, title); };
  return b;
}
document.addEventListener('click', e => { if (pop && !pop.contains(e.target) && !e.target.closest('.tatc-share')) close(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

function pageLevel() {
  const h1 = document.querySelector('h1'); if (!h1 || document.querySelector('[data-share-page]')) return;
  let url = null;
  if (page === 'tin-tuc.html' && q.get('id')) url = link('tin-tuc.html', { id: q.get('id') });
  else if (page === 'flashcards.html' && (q.get('bo') && q.get('bo') !== 'mine' || q.get('exam'))) url = link('flashcards.html', { lop: q.get('lop'), bo: q.get('bo'), exam: q.get('exam') });
  if (!url || !h1.textContent.trim()) return;
  const b = mk(url, h1.textContent.trim(), false); b.dataset.sharePage = '1'; b.style.marginLeft = '4px';
  h1.after(b);
}
function rows() {
  document.querySelectorAll('.row').forEach(row => {
    if (row.querySelector('.tatc-share')) return;
    const a = row.querySelector('a[href*="lam-bai.html?id="]'); if (!a) return;
    const id = new URL(a.getAttribute('href'), location.href).searchParams.get('id');
    const title = (row.querySelector('.t b, b') || {}).textContent || 'Đề thi';
    a.before(mk(link('lam-bai.html', { id }), title, true));
  });
}
function run() { pageLevel(); rows(); }
new MutationObserver(() => run()).observe(document.body, { childList: true, subtree: true });
run();

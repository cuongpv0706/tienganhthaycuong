/* Thanh tìm kiếm tự động cho các trang có danh sách (đề, tài liệu, tin, bộ thẻ, lớp, quản trị…).
   Gõ không dấu cũng tìm được. Lọc ngay trên danh sách đang hiện, không gọi máy chủ. */
const PAGES = /\/(luyen-de|on-thi|ielts|hoc-lieu|tin-tuc|flashcards|quan-tri|de-cua-toi|lop-hoc|ca-nhan|ket-qua|tron-de|tai-lieu-giao-vien|goc-giao-vien)(\.html)?$/;
if (PAGES.test(location.pathname)) {
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  const SEL = '.row:not(summary), .g-fill > a.card, tbody tr';
  const IN = 'header, footer, nav, aside, form, dialog, .fcx-list, .modal';
  let q = '', input = null, note = null, wrap = null, busy = false;
  const items = () => [...document.querySelectorAll(SEL)].filter(el => !el.closest(IN) && !el.closest('[data-nosearch]'));
  const lca = els => { let a = els[0].parentElement; while (a && !els.every(e => a.contains(e))) a = a.parentElement; return a; };
  const txt = el => norm((el.querySelector('.t') || el).textContent + ' ' + (el.dataset.s || ''));
  function apply(list) {
    const words = norm(q).split(' ').filter(Boolean); let shown = 0;
    list.forEach(el => { const ok = !words.length || words.every(w => txt(el).includes(w)); el.style.display = ok ? '' : 'none'; if (ok) shown++; });
    document.querySelectorAll('details').forEach(d => {
      if (d.closest(IN)) return; const its = [...d.querySelectorAll(SEL)]; if (!its.length) return;
      const vis = its.some(e => e.style.display !== 'none'); d.style.display = vis ? '' : 'none'; if (words.length && vis) d.open = true;
    });
    if (note) note.textContent = words.length ? (shown ? shown + ' kết quả' : 'Không tìm thấy kết quả phù hợp.') : '';
  }
  function make() {
    wrap = document.createElement('div'); wrap.className = 'sx'; wrap.style.cssText = 'margin:0 0 16px;display:flex;flex-direction:column;gap:6px';
    wrap.innerHTML = '<label style="position:relative;display:block"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B7A99" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;left:14px;top:50%;transform:translateY(-50%)" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input type="search" autocomplete="off" aria-label="Tìm kiếm" placeholder="Tìm kiếm… (gõ không dấu cũng được)" style="width:100%;box-sizing:border-box;min-height:46px;border:1px solid #D6DEEE;border-radius:12px;padding:0 14px 0 42px;font:inherit;font-size:16px;background:#fff;color:inherit"></label><small class="faint" role="status" aria-live="polite" style="min-height:1em"></small>';
    input = wrap.querySelector('input'); note = wrap.querySelector('small'); input.value = q;
    input.addEventListener('input', () => { q = input.value; apply(items()); });
  }
  function refresh() {
    if (busy) return; busy = true;
    try {
      const list = items();
      if (!list.length) { if (wrap) wrap.remove(); return; }
      if (!wrap) make();
      const tb = list[0].closest('table');
      const root = tb ? (tb.closest('.tablewrap,.tbl,[data-tw]') || tb).parentElement : list.length > 1 ? lca(list) : list[0].parentElement;
      let anchor = tb ? (tb.closest('.tablewrap,.tbl,[data-tw]') || tb) : list[0]; while (anchor.parentElement && anchor.parentElement !== root) anchor = anchor.parentElement;
      if (wrap.nextElementSibling !== anchor || wrap.parentElement !== root) root.insertBefore(wrap, anchor);
      apply(list);
    } finally { busy = false; }
  }
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(refresh, 80); };
  new MutationObserver(m => { if (m.every(x => wrap && (x.target === wrap || wrap.contains(x.target)))) return; later(); }).observe(document.body, { childList: true, subtree: true });
  later();
}

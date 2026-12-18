/* Thông báo "trang đang hoàn thiện": cửa sổ chào khi có người ghé thăm (mỗi lượt truy cập một lần)
   và lời nhắc ở các mục chưa có nội dung. */
const ZALO = 'https://zalo.me/0985913365';
const MSG = 'Trang web vẫn đang trong quá trình hoàn thiện nên một số tính năng chưa đi vào hoạt động. Nếu em có góp ý về trải nghiệm hay các tính năng, thầy rất mong nhận được phản hồi qua Zalo.';
const path = location.pathname;
const TOOL = /\/(lam-bai|quan-tri|tao-de|de-cua-toi|ket-qua|tron-de|tien-ich|lop-hoc)(\.html)?$/;
const css = (el, s) => { el.style.cssText = s; return el; };

function welcome() {
  try { if (sessionStorage.getItem('tatc:wip')) return; sessionStorage.setItem('tatc:wip', '1'); } catch (e) {}
  const ov = css(document.createElement('div'), 'position:fixed;inset:0;z-index:2000;background:rgba(10,25,60,.55);display:flex;align-items:center;justify-content:center;padding:20px');
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'wipT');
  const box = css(document.createElement('div'), 'background:var(--card,#fff);color:var(--ink,#1B2A4A);border-radius:18px;max-width:480px;width:100%;padding:28px 28px 24px;box-shadow:0 24px 60px rgba(10,25,60,.35);border-top:5px solid var(--red,#D3141C)');
  box.innerHTML = '<h2 id="wipT" style="margin:0 0 6px;font-size:22px;line-height:1.3;color:var(--navy,#12367F)">Chào mừng em đến với Tiếng Anh Thầy Cường</h2>'
    + '<p style="margin:0 0 6px;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--red,#D3141C)">Trang đang hoàn thiện</p>'
    + '<p style="margin:10px 0 0;font-size:16px;line-height:1.65">' + MSG + '</p>'
    + '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px"><a id="wipZ" href="' + ZALO + '" target="_blank" rel="noopener" style="flex:1 1 160px;text-align:center;padding:12px 16px;border-radius:10px;background:var(--navy,#12367F);color:#fff;font-weight:800;text-decoration:none">Góp ý qua Zalo</a>'
    + '<button type="button" id="wipX" style="flex:1 1 120px;padding:12px 16px;border-radius:10px;border:1px solid var(--line,#D5DDEE);background:transparent;color:inherit;font:inherit;font-weight:800;cursor:pointer">Đã hiểu</button></div>';
  ov.append(box); document.body.append(ov);
  const prev = document.activeElement, close = () => { ov.remove(); document.removeEventListener('keydown', key); prev && prev.focus && prev.focus(); };
  const key = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  box.querySelector('#wipX').addEventListener('click', close);
  box.querySelector('#wipX').focus();
}

function mark() {
  document.querySelectorAll('.empty-st, .empty').forEach(el => {
    if (el.dataset.wip || el.closest('header, footer, nav, dialog, .modal') || /đăng nhập/i.test(el.textContent)) return;
    el.dataset.wip = '1';
    const n = css(document.createElement('div'), 'margin:18px auto 0;max-width:460px;width:100%;box-sizing:border-box;text-align:left;padding:12px 16px;border:1px solid var(--line,#D5DDEE);border-left:4px solid var(--red,#D3141C);border-radius:10px;background:var(--card,#fff);grid-column:1/-1;justify-self:center');
    n.innerHTML = '<div style="font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--red,#D3141C);margin-bottom:4px">Đang hoàn thiện</div>'
      + '<div style="font-size:14px;line-height:1.6;color:var(--ink,#1B2A4A)">Mục này sẽ sớm có nội dung. Nếu em có góp ý về trải nghiệm hoặc tính năng, xin nhắn thầy qua Zalo <a href="' + ZALO + '" target="_blank" rel="noopener" style="white-space:nowrap;font-weight:800;color:var(--navy,#12367F);text-decoration:none;border-bottom:1px solid currentColor">0985 913 365</a>.</div>';
    el.append(n);
  });
}

if (!TOOL.test(path)) {
  const go = () => { welcome(); mark(); new MutationObserver(mark).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else setTimeout(go, 400);
}

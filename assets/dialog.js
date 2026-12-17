// Hộp thoại của website (thay cho confirm/prompt/alert của trình duyệt). Hiện giữa màn hình.
const CSS = `
.dg-back{position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(12,39,96,.45);backdrop-filter:blur(3px);animation:dgFade .15s ease-out}
.dg-box{width:min(460px,100%);background:#fff;border-radius:20px;box-shadow:0 24px 60px rgba(12,39,96,.28);padding:28px 26px 22px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;font-family:'Be Vietnam Pro',system-ui,sans-serif;animation:dgPop .18s cubic-bezier(.2,.9,.3,1.2)}
.dg-ic{width:60px;height:60px;border-radius:50%;display:grid;place-items:center;margin-bottom:4px;background:#EAF0FB;color:#12357F}
.dg-ic.danger{background:#FDECEC;color:#D3141C}.dg-ic.ok{background:#E7F6EC;color:#16803C}
.dg-ic svg{width:30px;height:30px}
.dg-t{margin:0;font-size:20px;font-weight:800;color:#12357F;line-height:1.3}
.dg-m{margin:0;color:#475569;font-size:15.5px;line-height:1.6;white-space:pre-line}
.dg-in{width:100%;min-height:46px;margin-top:4px;padding:10px 14px;border:1.5px solid #D5DCEA;border-radius:12px;font:inherit;font-size:16px;color:#0F172A;text-align:left}
textarea.dg-in{min-height:140px;resize:vertical;font-size:14px}
.dg-in:focus{outline:none;border-color:#12357F;box-shadow:0 0 0 3px rgba(18,53,127,.15)}
.dg-act{display:flex;gap:10px;width:100%;margin-top:12px}
.dg-act button{flex:1;min-height:48px;border-radius:12px;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer;border:1.5px solid #D5DCEA;background:#fff;color:#334155}
.dg-act button:hover{background:#F4F7FC}
.dg-act .dg-ok{border-color:#12357F;background:#12357F;color:#fff}.dg-act .dg-ok:hover{background:#0C2760}
.dg-act .dg-ok.ok{border-color:#16803C;background:#16803C}.dg-act .dg-ok.ok:hover{background:#11692F}
.dg-act .dg-ok.danger{border-color:#D3141C;background:#D3141C}.dg-act .dg-ok.danger:hover{background:#A80F15}
.dg-act button:focus-visible{outline:3px solid rgba(18,53,127,.35);outline-offset:2px}
html[data-theme=dark] .dg-box{background:#162035;box-shadow:0 24px 60px rgba(0,0,0,.5)}html[data-theme=dark] .dg-t{color:#DCE6FA}html[data-theme=dark] .dg-m{color:#A9B6CF}html[data-theme=dark] .dg-ic{background:#1E2B47;color:#9DB8FF}html[data-theme=dark] .dg-ic.danger{background:#3A1E26;color:#FF8A8F}
html[data-theme=dark] .dg-in{background:#0F1729;color:#E6ECF7;border-color:#2A3755}html[data-theme=dark] .dg-act button{background:#162035;border-color:#2A3755;color:#C9D7F5}html[data-theme=dark] .dg-act .dg-ok{background:#3D6FDB;border-color:#3D6FDB;color:#fff}html[data-theme=dark] .dg-act .dg-ok.danger{background:#E5484D;border-color:#E5484D}
@keyframes dgFade{from{opacity:0}}@keyframes dgPop{from{opacity:0;transform:scale(.94) translateY(8px)}}
@media (max-width:420px){.dg-act{flex-direction:column-reverse}}`;
const ICON = {
  ask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>',
  danger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
  draft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6M9 15l3 3 3-3"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function css() { if (document.getElementById('dg-css')) return; const s = document.createElement('style'); s.id = 'dg-css'; s.textContent = CSS; document.head.appendChild(s); }

/** Hộp thoại chung. Trả về Promise: true/false (hỏi), chuỗi/null (nhập). */
function open(o) {
  css();
  return new Promise(resolve => {
    const prev = document.activeElement, back = document.createElement('div');
    back.className = 'dg-back';
    const kind = o.danger ? 'danger' : o.tone === 'ok' ? 'ok' : '';
    const input = o.input == null ? '' : o.multiline
      ? `<textarea class="dg-in" ${o.readonly ? 'readonly' : ''} placeholder="${esc(o.placeholder)}">${esc(o.input)}</textarea>`
      : `<input class="dg-in" value="${esc(o.input)}" placeholder="${esc(o.placeholder)}" maxlength="${o.maxlength || 200}">`;
    back.innerHTML = `<div class="dg-box" role="${o.cancel === false ? 'alertdialog' : 'dialog'}" aria-modal="true" aria-labelledby="dgT" aria-describedby="dgM">
      <div class="dg-ic ${kind}">${ICON[o.icon] || (o.danger ? ICON.danger : ICON.ask)}</div>
      <h2 class="dg-t" id="dgT">${esc(o.title)}</h2>${o.message ? `<p class="dg-m" id="dgM">${esc(o.message)}</p>` : ''}${input}
      <div class="dg-act">${o.cancel === false ? '' : `<button type="button" class="dg-no">${esc(o.cancel || 'Huỷ')}</button>`}<button type="button" class="dg-ok ${kind}">${esc(o.ok || 'Đồng ý')}</button></div></div>`;
    document.body.appendChild(back);
    const inp = back.querySelector('.dg-in'), ok = back.querySelector('.dg-ok');
    const done = v => { document.removeEventListener('keydown', key, true); back.remove(); try { prev && prev.focus && prev.focus(); } catch (e) {} resolve(v); };
    const yes = () => {
      if (inp && o.input != null && !o.readonly) { if (o.require && inp.value.trim() !== o.require) { inp.style.borderColor = '#D3141C'; inp.focus(); return; } return done(inp.value); }
      done(o.input != null && !o.readonly ? inp.value : true);
    };
    const no = () => done(o.input != null && !o.readonly ? null : false);
    const key = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); no(); }
      else if (e.key === 'Enter' && !(inp && inp.tagName === 'TEXTAREA')) { e.preventDefault(); e.stopPropagation(); yes(); }
      else if (e.key === 'Tab') { const f = [...back.querySelectorAll('input,textarea,button')]; const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    };
    document.addEventListener('keydown', key, true);
    ok.onclick = yes; back.querySelector('.dg-no')?.addEventListener('click', no);
    back.addEventListener('mousedown', e => { if (e.target === back && o.cancel !== false) no(); });
    setTimeout(() => { if (inp) { inp.focus(); if (o.readonly || o.select) inp.select(); else { const n = inp.value.length; try { inp.setSelectionRange(n, n); } catch (e) {} } } else ok.focus(); }, 30);
  });
}

/** Hỏi Có/Không. ask('Xóa đề?', { danger: true, ok: 'Xóa' }) → Promise<boolean> */
export const ask = (title, o = {}) => open({ title, ...o });
/** Hỏi nhập chữ. askText('Tên lớp mới', { value: 'Lớp ' }) → Promise<string|null> */
export const askText = (title, o = {}) => open({ title, icon: 'edit', ok: 'Lưu', ...o, input: o.value ?? '' });
/** Thông báo một nút. */
export const tell = (title, o = {}) => open({ title, icon: 'info', ok: 'Đã hiểu', cancel: false, ...o });
/** Hiện nội dung để tự sao chép khi trình duyệt chặn sao chép tự động. */
export const showCopy = (title, text) => open({ title, icon: 'copy', message: 'Bôi đen toàn bộ rồi nhấn Ctrl + C để sao chép.', input: text, multiline: true, readonly: true, ok: 'Đóng', cancel: false });

/** Cảnh báo bản quyền trước khi giáo viên tải tài liệu (Word, Excel). → Promise<boolean> */
export const askCopyright = () => open({ title: 'Lưu ý về bản quyền tài liệu', icon: 'warn', ok: 'Tôi đã hiểu và cam kết', cancel: 'Hủy', message: 'Đề thi, đáp án, lời giải và bộ thẻ trên website được Thầy Phạm Việt Cường biên soạn và chia sẻ MIỄN PHÍ để thầy cô dạy học trên lớp.\n\nNghiêm cấm tải về rồi bán lại, thu phí, đăng bán trên sàn thương mại, nhóm Zalo/Facebook hoặc chia sẻ để người khác kiếm lợi. Chỉ dùng cho lớp của mình và nên ghi rõ nguồn: tienganhthaycuong.vn.\n\nTài khoản vi phạm sẽ bị khóa quyền giáo viên, và có thể bị xử lý theo quy định pháp luật về sở hữu trí tuệ.' });

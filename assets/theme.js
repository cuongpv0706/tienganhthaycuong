// Chế độ Sáng / Tối. Mặc định: Sáng. Chạy sớm trong <head> để không bị nháy màu.
(function () {
  var K = 'tatc:theme', d = document.documentElement;
  function get() { try { return localStorage.getItem(K) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; } }
  function paint(t) {
    d.setAttribute('data-theme', t);
    var m = document.querySelector('meta[name="color-scheme"]'); if (m) m.content = t === 'dark' ? 'dark' : 'only light';
    var bs = document.querySelectorAll('[data-theme-btn]');
    for (var i = 0; i < bs.length; i++) { bs[i].setAttribute('aria-pressed', t === 'dark'); bs[i].title = t === 'dark' ? 'Đang ở chế độ tối. Bấm để chuyển sang sáng' : 'Đang ở chế độ sáng. Bấm để chuyển sang tối'; bs[i].innerHTML = t === 'dark' ? SUN : MOON; }
  }
  var MOON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SUN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  window.tatcTheme = {
    get: get,
    set: function (t) { try { localStorage.setItem(K, t); } catch (e) {} paint(t); },
    toggle: function () { this.set(get() === 'dark' ? 'light' : 'dark'); },
    paint: function () { paint(get()); }
  };
  paint(get());
  document.addEventListener('DOMContentLoaded', function () { paint(get()); });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-theme-btn]'); if (b) window.tatcTheme.toggle(); });
  addEventListener('storage', function (e) { if (e.key === K) paint(get()); });
})();

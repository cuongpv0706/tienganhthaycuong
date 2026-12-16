/* Trang chủ: khung minh họa tự chuyển giữa các màn hình của web (Thi thật, Luyện tập, Giảng dạy…). */
(function () {
  var root = document.getElementById('hmDemo'); if (!root) return;
  var slides = [].slice.call(root.querySelectorAll('.hm-s')), dots = document.getElementById('hmDots'),
    title = document.getElementById('hmTitle'), chip = document.getElementById('hmChip'), cur = 0, timer = null, hold = false;
  var DWELL = 4200, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  slides.forEach(function (s, i) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', s.dataset.t); b.innerHTML = '<span>' + s.dataset.t.split(" · ")[1] + '</span>';
    b.addEventListener('click', function () { go(i); restart(); }); dots.appendChild(b);
  });
  function go(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle('on', k === cur); if (k === cur) { s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); } });
    [].forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === cur); d.setAttribute('aria-selected', k === cur); });
    title.textContent = slides[cur].dataset.t; chip.textContent = slides[cur].dataset.c;
  }
  function restart() { clearInterval(timer); if (!reduce) timer = setInterval(function () { if (!hold && !document.hidden) go(cur + 1); }, DWELL); }
  root.addEventListener('mouseenter', function () { hold = true; }); root.addEventListener('mouseleave', function () { hold = false; });
  root.addEventListener('focusin', function () { hold = true; }); root.addEventListener('focusout', function () { hold = false; });
  go(0); restart();
})();
/* Bấm vào ảnh để xem phóng to */
(function () {
  var win = document.querySelector('#hmDemo .hm-win'); if (!win) return;
  win.addEventListener('click', function (e) {
    var img = e.target.closest('.hm-s img'); if (!img || !img.closest('.hm-s.on')) return;
    var z = document.createElement('div'); z.className = 'hm-zoom'; z.innerHTML = '<img alt="">'; z.firstChild.src = img.src; z.firstChild.alt = img.alt;
    z.addEventListener('click', function () { z.remove(); }); document.addEventListener('keydown', function k(ev) { if (ev.key === 'Escape') { z.remove(); document.removeEventListener('keydown', k); } });
    document.body.appendChild(z);
  });
})();

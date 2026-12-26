/* Behaviour of the /secret pages. The 3D hall, the slides, the scroll line and the hint live in hall.js (sources: tools/secret-3d). */
(function () {
  'use strict';
  var site = document.getElementById('site'), S = window.Sarle3D;
  if (!site) return;
  var $ = function (q) { return site.querySelector(q); }, all = function (q) { return Array.prototype.slice.call(site.querySelectorAll(q)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, home = site.dataset.page === 'home';

  // menu on phones
  var burger = $('.burger'), sheet = $('.sheet');
  function menu(on) { burger.classList.toggle('is-open', on); sheet.classList.toggle('is-open', on); burger.setAttribute('aria-expanded', on); burger.setAttribute('aria-label', on ? 'Close menu' : 'Open menu'); }
  burger.addEventListener('click', function () { menu(!sheet.classList.contains('is-open')); });
  site.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a || a.hasAttribute('data-privacy')) return;
    e.preventDefault(); menu(false);
    if (a.hasAttribute('data-call-link')) { walkTo(6.4); return; }
    var to = document.getElementById(a.getAttribute('href').slice(1)); if (to) to.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  });

  if (S) S.page(site);

  // shop: a painting close up
  var close = $('.close-up');
  if (close) {
    var pics = all('.close-up img');
    var see = function (n) { pics.forEach(function (p, i) { p.classList.toggle('on', i === n); }); close.classList.toggle('is-open', n >= 0); };
    all('[data-see]').forEach(function (b) { b.addEventListener('click', function () { see(+b.dataset.see); }); });
    close.addEventListener('click', function () { see(-1); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') see(-1); });
  }

  function walkTo() {}
  if (!home) return;

  // artists
  var who = all('.who'), hover = matchMedia('(hover: hover) and (min-width: 821px)');
  function show(n) { who.forEach(function (w, i) { w.classList.toggle('is-open', i === n); w.querySelector('button').setAttribute('aria-expanded', i === n); }); }
  who.forEach(function (w, i) { w.querySelector('button').addEventListener('click', function () { show(i); }); w.addEventListener('mouseenter', function () { if (hover.matches) show(i); }); });

  // the walk through the hall
  if (!S) return;
  var canvas = document.getElementById('hall'), track = $('.track'), mark = $('[data-mark]'), brand = $('.bar .brand'), call = $('[data-call]'), stills = all('[data-still]');
  var says = all('[data-say]').map(function (el) { return { el: el, a: +el.dataset.from, b: +el.dataset.to }; }), lit = false, shown, house = null;
  function range() { return track.offsetHeight - site.clientHeight; }
  function progress() { return site.scrollTop / Math.max(1, range()); }
  walkTo = function (s) { site.scrollTo({ top: s / S.TOTAL * range(), behavior: calm ? 'auto' : 'smooth' }); };
  function step(s, live) {
    if (live && !lit) { lit = true; canvas.classList.add('on'); }
    if (!lit) { var k = 0; stills.forEach(function (e) { if (s >= +e.dataset.still) k = +e.dataset.still; }); if (k !== shown) { shown = k; stills.forEach(function (e) { e.style.visibility = +e.dataset.still === k ? 'visible' : 'hidden'; }); } }
    says.forEach(function (x) { var v = Math.min(x.a <= 0 ? 1 : (s - x.a) / 0.16, (x.b - s) / 0.16, 1), o = Math.max(0, v).toFixed(3); if (x.o !== o) { x.o = o; x.el.style.opacity = o; x.el.style.visibility = o > 0.01 ? 'visible' : 'hidden'; } });
    var c = Math.min(1, Math.max(0, (s - 5.35) / 0.45)); call.style.visibility = c > 0 ? 'visible' : 'hidden'; call.style.setProperty('--open', (1 - Math.pow(1 - c, 3)).toFixed(4));
    brand.style.opacity = Math.min(1, Math.max(0, (s - 0.6) / 0.25)).toFixed(2); var m = Math.max(0, 1 - s / 0.6); mark.style.opacity = m.toFixed(3); mark.style.visibility = m > 0 ? 'visible' : 'hidden';
  }
  site.addEventListener('scroll', function () { site.classList.toggle('past', site.scrollTop > range() + 24); if (!house) step(progress() * S.TOTAL); }, { passive: true }); step(0);
  S.begin(site, function () {
    return (house = S.house(canvas, { still: calm, area: site, progress: progress, onStep: function (s) { step(s, true); }, tex: function (n) { return $('[data-tex="' + n + '"]'); }, work: function (n) { return $('[data-work="' + n + '"]'); }, works: all('[data-work]').map(function (e) { return e.dataset.work; }) }));
  });
  // a visitor's own picture in the empty frame; it never leaves the device
  var file = $('.pick input'); file.addEventListener('change', function () { var f = file.files[0]; if (!f || f.type.indexOf('image/') !== 0) return; var i = new Image(); i.onload = function () { if (house) house.put(i); $('.pick span').textContent = 'Try another work'; }; i.src = URL.createObjectURL(f); });
  if (location.hash) { var to = document.getElementById(location.hash.slice(1)); if (to) to.scrollIntoView(); }
})();

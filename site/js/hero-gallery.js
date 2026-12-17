/* Hero 3D gallery with lightbox. Touch: horizontal swipe rotates, vertical scrolls the page. */
(function () {
  'use strict';
  var wrap = document.getElementById('hp-gallery-wrap');
  var scene = document.getElementById('hp-carousel');
  if (!wrap || !scene) return;
  var items = Array.prototype.slice.call(scene.querySelectorAll('.hp-gallery-3d__item'));
  var N = items.length;
  var lightbox = document.getElementById('hp-lightbox');
  var lbImg = document.getElementById('hp-lb-img');
  var lbBg = document.getElementById('hp-lb-bg');
  var lbClose = document.getElementById('hp-lb-close');

  var AUTO_SPEED = 0.018, DRAG_FACTOR = 0.22, INERTIA_DECAY = 0.935, INERTIA_STOP = 0.008;
  var RADIUS_LG = 620, RADIUS_MD = 430, RADIUS_SM = 310;

  var START_INDEX = 5; // darkest photo (hero-06) faces the viewer first so the logo reads clearly
  var angle = ((-(360 / N) * START_INDEX) % 360 + 360) % 360, velocity = 0, isDragging = false, dragStartX = 0, dragStartY = 0;
  var dragAngle = 0, prevAngle = 0, dragMoved = false, axis = null, isTouch = false;

  // Sizes are read once and on resize, never inside the animation frame:
  // reading layout right after writing styles forces a full layout every frame.
  var sizes = null;
  function measure() {
    var w = window.innerWidth;
    var r = w > 960 ? RADIUS_LG : (w > 640 ? RADIUS_MD : RADIUS_SM);
    var itemW = items[0] ? items[0].offsetWidth : 0;
    var radius = w <= 640 ? itemW * 2.7 : Math.max(60, Math.min(r, wrap.clientWidth / 2 - itemW * 0.15 - 8));
    sizes = { radius: radius, iw: itemW, ih: items[0] ? items[0].offsetHeight : 0 };
  }
  window.addEventListener('resize', function () { sizes = null; });

  // Only animate while the hero is on screen and the tab is visible.
  var onScreen = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      onScreen = es[0].isIntersecting;
      // CSS loops in the hero (logo glow, "Scroll down" arrow) pause off screen too
      var hero = wrap.closest('.hero');
      if (hero) hero.classList.toggle('is-offscreen', !onScreen);
    }, { rootMargin: '-2px 0px -2px 0px' }).observe(wrap);   // a hero just touching the edge counts as off screen
  }

  // Every card's last written values: a style is written only when it changed,
  // so the browser re-styles as little as possible on each frame (phones).
  var last = items.map(function () { return {}; });
  function set(i, prop, val) {
    if (last[i][prop] !== val) { items[i].style[prop] = val; last[i][prop] = val; }
  }
  function render() {
    if (!sizes) measure();
    var radius = sizes.radius;
    var step = 360 / N;
    var ml = (-sizes.iw / 2) + 'px', mt = (-sizes.ih / 2) + 'px';
    for (var i = 0; i < N; i++) {
      var cardAngle = step * i + angle;
      var rad = cardAngle * Math.PI / 180;
      var cosVal = Math.cos(rad);
      var op = 1;
      if (cosVal < -0.2) {
        var tb = Math.min(1, (-0.2 - cosVal) / 0.3);
        op = (i % 2) ? 1 - tb : 1 - tb * 0.55;
      }
      set(i, 'marginLeft', ml);
      set(i, 'marginTop', mt);
      set(i, 'visibility', op < 0.01 ? 'hidden' : 'visible');
      if (op < 0.01) continue;              // hidden behind the logo: nothing else to move
      var x = Math.sin(rad) * radius;
      var z = cosVal * radius;
      var sc = 0.38 + 0.62 * ((cosVal + 1) / 2);
      set(i, 'transform', 'translate3d(' + x.toFixed(1) + 'px,0,' + z.toFixed(1) + 'px) rotateY(' + (-cardAngle).toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')');
      set(i, 'opacity', op.toFixed(2));
      set(i, 'zIndex', String(Math.round((cosVal + 1) * 50)));
    }
  }

  function loop() {
    if (!onScreen || document.hidden) { requestAnimationFrame(loop); return; }
    if (!isDragging) {
      if (Math.abs(velocity) > INERTIA_STOP) { angle += velocity; velocity *= INERTIA_DECAY; }
      else { velocity = 0; angle += AUTO_SPEED; }
    }
    angle = ((angle % 360) + 360) % 360;
    render();
    requestAnimationFrame(loop);
  }

  function begin(x) {
    isDragging = true; dragMoved = false; dragStartX = x;
    dragAngle = angle; prevAngle = angle; velocity = 0;
    wrap.classList.add('hp-gallery-3d--dragging');
  }
  function drag(x) {
    var delta = x - dragStartX;
    if (Math.abs(delta) > 4) dragMoved = true;
    angle = dragAngle + delta * DRAG_FACTOR;
    velocity = angle - prevAngle;
    prevAngle = angle;
  }
  function end() {
    if (!isDragging) return;
    isDragging = false;
    wrap.classList.remove('hp-gallery-3d--dragging');
  }

  wrap.addEventListener('mousedown', function (e) { if (!isTouch) begin(e.clientX); });
  window.addEventListener('mousemove', function (e) { if (isDragging && !isTouch) drag(e.clientX); });
  window.addEventListener('mouseup', function () { if (!isTouch) end(); });

  wrap.addEventListener('touchstart', function (e) {
    isTouch = true; axis = null; dragMoved = false;
    dragStartX = e.touches[0].clientX; dragStartY = e.touches[0].clientY;
  }, { passive: true });
  wrap.addEventListener('touchmove', function (e) {
    var t = e.touches[0];
    if (axis === null) {
      var dx = Math.abs(t.clientX - dragStartX), dy = Math.abs(t.clientY - dragStartY);
      if (dx < 6 && dy < 6) return;
      axis = dx > dy ? 'x' : 'y';
      if (axis === 'x') begin(t.clientX);
    }
    if (axis !== 'x') return;
    drag(t.clientX);   // CSS touch-action: pan-y keeps the page still on a sideways drag
  }, { passive: true }); // passive: vertical swipes scroll at full speed, never wait for JS
  wrap.addEventListener('touchend', function () { if (axis === 'x') end(); axis = null; }, { passive: true });

  var lbCloseTimer = null;
  function openLightbox(src) {
    if (!lightbox) return;
    clearTimeout(lbCloseTimer);
    lbImg.src = src;
    lightbox.setAttribute('aria-hidden', 'false');
    lightbox.classList.add('hp-gallery-3d__lightbox--open');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('hp-gallery-3d__lightbox--open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lbCloseTimer = setTimeout(function () { lbImg.removeAttribute('src'); }, 380);
  }

  scene.addEventListener('click', function (e) {
    if (dragMoved) { dragMoved = false; return; }
    var item = e.target.closest('.hp-gallery-3d__item');
    if (!item) return;
    var img = item.querySelector('img');
    if (img && img.getAttribute('src')) openLightbox(img.getAttribute('src'));
  });
  if (lbBg) lbBg.addEventListener('click', closeLightbox);
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLightbox(); });
  scene.addEventListener('dragstart', function (e) { e.preventDefault(); });

  render();
  requestAnimationFrame(loop);
})();

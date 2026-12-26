import { house, STOPS, TOTAL } from './house.js';
import { page } from './page.js';
// the 3D starts with the first sign of life (pointer, scroll, touch, key); until then its still picture is shown, so a resting page costs nothing
function begin(root, make) {
  const ev = ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown', 'scroll']; let done = false, tries = 0;
  const go = () => { if (done) return; done = true; off(); const run = () => { if (!make() && ++tries < 3) setTimeout(run, 900 * tries); }; run(); };
  const off = () => ev.forEach((e) => { removeEventListener(e, go); root.removeEventListener(e, go); }); ev.forEach((e) => { addEventListener(e, go, { passive: true }); root.addEventListener(e, go, { passive: true }); });
  if (root.scrollTop > 0) go(); return () => { done = true; off(); };
}
const safe = (f) => (c, o) => { try { return f(c, o); } catch (e) { console.warn('S3D: no 3D here, the still picture stays', e); return null; } };
window.Sarle3D = { house: safe(house), STOPS, TOTAL, page, begin };

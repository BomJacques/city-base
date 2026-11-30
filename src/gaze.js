// Eye gaze in the browser. A web page cannot read an eye tracker: it sees the pointer the device makes from the eyes.
// With the device doing the clicking nothing more is needed. With look and hold, this watches where the pointer rests,
// fills a ring there, and selects.
import { createDwell } from './core/dwell.js';

const ECHO = 900; // milliseconds in which a click from the device, on what has just been selected, is the same choice

/**
 * root: the app; canvas: the street. mode(): 'off', 'device' or 'dwell'. hold(): milliseconds. resting(): true while
 * nothing but the Rest button may be chosen. factor(): how careful to be on the street just now. street(x, y): selects
 * a spot, in screen units from the canvas's corner.
 */
export function createGaze({ root, canvas, mode, hold, resting, factor, street }) {
  const dwell = createDwell();
  const ring = document.createElement('div'); ring.className = 'gaze-ring'; ring.dataset.testid = 'gaze-ring'; ring.hidden = true; root.append(ring);
  let at = null; // where the eyes are, a little smoothed
  let fired = null; // { what, x, y, time }
  let moves = []; // when the pointer has moved lately: proof that it follows the eyes
  let running = false;

  const restButton = (el) => el?.closest?.('[data-gz="rest"]');
  /** What can be chosen under a point. */
  function targetAt(x, y) {
    const el = document.elementFromPoint(x, y); if (!el) return null;
    if (restButton(el)) return { el: restButton(el), key: restButton(el), factor: 1.6 };
    if (resting()) return null;
    if (el === canvas) return { el, key: 'street', spot: true, factor: factor() };
    const one = el.closest('button, input, label.row'); if (!one || one.disabled || !root.contains(one)) return null;
    return { el: one, key: one, factor: one.dataset.slow ? 1.7 : 1, repeat: !!one.dataset.repeat };
  }
  function show(progress, x, y, size) {
    ring.hidden = progress <= 0; if (ring.hidden) return;
    ring.style.setProperty('--p', progress.toFixed(3));
    ring.style.width = ring.style.height = `${size}px`; ring.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`;
  }
  function tick() {
    if (mode() !== 'dwell') { running = false; ring.hidden = true; return; }
    const now = performance.now();
    const target = at && !document.hidden ? targetAt(at.x, at.y) : null;
    const got = dwell.step(target, at?.x ?? 0, at?.y ?? 0, now, hold());
    if (target && !target.spot) {
      const q = target.el.getBoundingClientRect(); show(got.progress >= 1 ? 0 : got.progress, q.x + q.width / 2, q.y + q.height / 2, Math.max(44, Math.min(q.width, q.height) - 10));
    } else show(got.progress >= 1 ? 0 : got.progress, got.x, got.y, 68);
    if (got.fire) {
      fired = { what: target.key, x: got.x, y: got.y, time: now };
      if (target.spot) { const q = canvas.getBoundingClientRect(); street(got.x - q.x, got.y - q.y); }
      else if (target.el.matches('input')) { target.el.focus(); if (target.el.type === 'checkbox') target.el.click(); }
      else target.el.click();
    }
    requestAnimationFrame(tick);
  }
  /** Starts or stops watching, after the mode changes. Nothing is selected until the pointer next moves. */
  function wake() {
    dwell.reset(); at = null; ring.hidden = true;
    if (mode() === 'dwell' && !running) { running = true; requestAnimationFrame(tick); }
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const now = performance.now(); moves.push(now); if (moves.length > 40) moves.shift();
    // (a jump is a new look, and is not smoothed)
    at = at && Math.hypot(e.clientX - at.x, e.clientY - at.y) < 90 ? { x: at.x + (e.clientX - at.x) * 0.45, y: at.y + (e.clientY - at.y) * 0.45 } : { x: e.clientX, y: e.clientY };
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { at = null; });
  window.addEventListener('blur', () => { at = null; });
  // clicks are checked before the buttons hear them
  window.addEventListener('click', (e) => {
    if (mode() === 'off') return;
    const button = e.target.closest?.('button, label.row, input');
    const twice = e.isTrusted && mode() === 'dwell' && fired && button === fired.what && performance.now() - fired.time < ECHO;
    const asleep = resting() && button && !restButton(button);
    if (twice || asleep) { e.stopPropagation(); e.preventDefault(); return; }
    if (e.isTrusted && button) dwell.spend(button, e.clientX, e.clientY);
  }, true);

  return {
    wake,
    /** True for a click from the device on the street spot that look and hold has just selected. */
    echo(x, y) {
      if (mode() !== 'dwell') return false;
      const q = canvas.getBoundingClientRect();
      if (fired?.what === 'street' && performance.now() - fired.time < ECHO && Math.hypot(x + q.x - fired.x, y + q.y - fired.y) < 60) return true;
      dwell.spend('street', x + q.x, y + q.y); return false;
    },
    /** Whether the pointer has been moving about, as it does when it follows the eyes. */
    seeing: () => moves.filter((t) => performance.now() - t < 2500).length >= 4,
    progress: () => (ring.hidden ? 0 : Number(ring.style.getPropertyValue('--p'))),
  };
}

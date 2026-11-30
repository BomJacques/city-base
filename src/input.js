// Fingers, Pencil and mouse. One pointer taps or draws a stroke (or moves the view); two fingers move and zoom.
// A stroke only starts once the pointer has travelled, so that a pinch never leaves blocks behind.
const SLOP = 9; // how far a tap may wander
const PINCH_UNDO = 0.45; // seconds: a stroke younger than this when a second finger lands was the start of a pinch

export function attachInput(el, on) {
  const pointers = new Map(); let mode = 'idle'; let primary = null; let strokeAt = 0; let last = null; let speed = { x: 0, y: 0 };
  const at = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const fingers = () => [...pointers.values()].filter((p) => p.type === 'touch');
  const spread = () => { const [a, b] = fingers(); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }; };

  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (e.pointerType === 'pen') {
      on.pen();
      // the Pencil takes over from a hand already resting on the glass
      const resting = [...pointers.values()].filter((p) => p.type === 'touch');
      if (resting.length) { if (mode === 'stroke') on.strokeCancel(); for (const p of resting) pointers.delete(p.id); mode = 'idle'; primary = null; }
    }
    // a resting hand is ignored while the Pencil is down
    if (e.pointerType === 'touch' && [...pointers.values()].some((p) => p.type === 'pen')) return;
    const p = { ...at(e), id: e.pointerId, type: e.pointerType };
    p.startX = p.x; p.startY = p.y;
    pointers.set(e.pointerId, p);
    try { el.setPointerCapture(e.pointerId); } catch { /* the pointer has already gone */ }
    on.stop();
    if (e.pointerType === 'touch' && fingers().length === 2) {
      if (mode === 'stroke') { if (performance.now() / 1000 - strokeAt < PINCH_UNDO) on.strokeCancel(); else on.strokeEnd(); }
      mode = 'pinch'; last = spread(); on.hover(null); return;
    }
    if (pointers.size > 1) return;
    primary = e.pointerId; last = { x: p.x, y: p.y, t: e.timeStamp }; speed = { x: 0, y: 0 };
    // (with eye gaze there is no dragging: a pointer that wanders between down and up still means that one spot)
    mode = !on.still?.() && on.pans(e) ? 'pan' : 'pending';
    if (mode === 'pending') on.hover(p.x, p.y);
  });

  el.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse' && !pointers.size) { const q = at(e); on.hover(q.x, q.y); } return; }
    Object.assign(p, at(e));
    if (mode === 'pinch') {
      if (fingers().length < 2) return;
      const now = spread(); on.pan(now.x - last.x, now.y - last.y); on.zoom(now.x, now.y, now.d / last.d); last = now; return;
    }
    if (e.pointerId !== primary) return;
    if (mode === 'pending' && !on.still?.() && Math.hypot(p.x - p.startX, p.y - p.startY) > SLOP) {
      mode = 'stroke'; strokeAt = performance.now() / 1000; on.strokeStart(p.startX, p.startY); last = { x: p.startX, y: p.startY };
    }
    // (with every point the Pencil reported in between, for a smooth drawn line)
    if (mode === 'stroke') { on.strokeTo(p.x, p.y, (e.getCoalescedEvents?.() ?? []).map(at)); on.hover(p.x, p.y); }
    if (mode === 'pan') {
      const dt = Math.max(8, e.timeStamp - (last.t ?? e.timeStamp)) / 1000; const dx = p.x - last.x; const dy = p.y - last.y;
      on.pan(dx, dy); speed = { x: speed.x * 0.4 + (dx / dt) * 0.6, y: speed.y * 0.4 + (dy / dt) * 0.6 }; last = { x: p.x, y: p.y, t: e.timeStamp };
    }
  });

  const up = (e, cancelled) => {
    const p = pointers.get(e.pointerId); if (!p) return;
    pointers.delete(e.pointerId);
    if (mode === 'pinch') { if (!pointers.size) mode = 'idle'; else if (fingers().length >= 2) last = spread(); else mode = 'wait'; return; }
    if (e.pointerId === primary) {
      if (mode === 'pending' && !cancelled) on.tap(p.startX, p.startY);
      else if (mode === 'stroke') on.strokeEnd();
      else if (mode === 'pan' && !cancelled && e.timeStamp - last.t < 90 && p.type !== 'mouse') on.fling(speed.x, speed.y);
      mode = pointers.size ? 'wait' : 'idle'; primary = null;
    }
    if (!pointers.size) mode = 'idle';
    if (p.type !== 'mouse') on.hover(null);
  };
  el.addEventListener('pointerup', (e) => up(e, false));
  el.addEventListener('pointercancel', (e) => up(e, true));
  el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pointers.size) on.hover(null); });
  el.addEventListener('wheel', (e) => {
    e.preventDefault(); const p = at(e); const unit = e.deltaMode === 1 ? 16 : 1;
    if (e.shiftKey) on.pan(-(e.deltaY || e.deltaX) * unit, 0); else on.zoom(p.x, p.y, Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0016)));
  }, { passive: false });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  // Safari's own page zoom would fight the pinch
  for (const name of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(name, (e) => e.preventDefault(), { passive: false });
}

// The pen, developed: lay buildings straight onto the street by drawing them, Townscaper fashion. Still a test, apart
// from Longland St. Built to stay quick however many buildings there are:
//   - each building is painted once onto its own picture, and only repainted when it changes
//   - the finished street sits on one canvas and the stroke being drawn on another above it, so drawing costs the same
//     with two buildings or two hundred
//   - pen movements are only collected as they arrive; everything is drawn once per frame
import { dist, box, inside, interpret, tapPart, touching } from '../src/core/shapes.js';
import { DRAWN_STYLES as STYLES, canvasOf, plan, paintBuilding, frameOf } from '../src/art/drawn.js';

const STORE = 'longland.pen.v1';
const clock = () => performance.now() / 1000;
let buildings = []; let next = 1; const undone = []; const redone = [];
const ui = { style: 0, colour: 0, erase: false, penSeen: false };
const base = document.getElementById('base'); const ink = document.getElementById('ink');
const bc = base.getContext('2d', { alpha: false }); const ic = ink.getContext('2d');
let view = { w: 0, h: 0, ratio: 2 }; let cam = { x: 0, y: -0.9, s: 62 }; // x: world at the middle; y: world at the foot of the screen
const SX = (x) => view.w / 2 + (x - cam.x) * cam.s; const SY = (y) => view.h - (y - cam.y) * cam.s;
const WX = (sx) => cam.x + (sx - view.w / 2) / cam.s; const WY = (sy) => cam.y + (view.h - sy) / cam.s;

// ---- each building's own picture ----
const pictures = new WeakMap();
function pictureOf(b, others, into, fine = view.ratio) {
  const p = plan(b); const f = frameOf(p);
  const k = Math.min(cam.s * fine, 2000 / Math.max(f.w, f.h));
  const canvas = into ?? canvasOf(1, 1); canvas.width = Math.ceil(f.w * k); canvas.height = Math.ceil(f.h * k);
  paintBuilding(canvas.getContext('2d'), b, k, f.ox, f.oy, others);
  return { canvas, k, ...f };
}
/** The picture is good while it was made near the size now wanted. */
const sharp = (pic) => { const want = Math.min(cam.s * view.ratio, 2000 / Math.max(pic.w, pic.h)); return Math.abs(pic.k - want) / want < 0.16; };
const onScreen = (pic) => SX(pic.ox) < view.w && SX(pic.ox + pic.w) > 0 && SY(pic.oy) < view.h && SY(pic.oy - pic.h) > 0;

// An iPad allows only so much canvas, so a picture no longer needed is emptied at once.
function release(b) { const pic = pictures.get(b); if (pic) { pic.canvas.width = 0; pictures.delete(b); } }
const BUDGET = 36e6; // pixels kept in all before the ones out of sight are given up
function thrift() {
  let held = 0; for (const b of buildings) { const pic = pictures.get(b); if (pic) held += pic.canvas.width * pic.canvas.height; }
  for (const b of buildings) { if (held <= BUDGET) return; const pic = pictures.get(b); if (pic && !onScreen(pic)) { held -= pic.canvas.width * pic.canvas.height; release(b); } }
}

// ---- the street canvas ----
let moving = false; // while the view is being pushed about, old pictures are stretched rather than repainted
function drawStreet() {
  const now = clock(); let more = false; let painted = 0;
  bc.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
  const ground = SY(0);
  const sky = bc.createLinearGradient(0, ground - cam.s * 12, 0, ground); sky.addColorStop(0, '#5f87a8'); sky.addColorStop(0.62, '#a4c2c8'); sky.addColorStop(1, '#f0d8ae'); bc.fillStyle = sky; bc.fillRect(0, 0, view.w, view.h);
  for (const [i, b] of buildings.entries()) {
    // only what is on screen is painted; a stretched picture is sharpened a few at a time
    if (!onScreen(frameOf(plan(b)))) continue;
    let pic = pictures.get(b);
    if (!pic) { pic = pictureOf(b, buildings.slice(0, i)); pictures.set(b, pic); }
    else if (!moving && !sharp(pic)) { if (painted < 3) { release(b); pic = pictureOf(b, buildings.slice(0, i)); pictures.set(b, pic); painted++; } else more = true; }
    // a new building springs up from its foot
    const age = b.born ? now - b.born : 1; let grow = 1;
    if (age < 0.32) { const t = age / 0.32 - 1; grow = 0.82 + 0.18 * (1 + 2.7 * t * t * t + 1.7 * t * t); more = true; } else if (b.born) b.born = 0;
    const foot = SY(pic.oy - pic.h); const tall = pic.h * cam.s * grow;
    bc.drawImage(pic.canvas, SX(pic.ox), foot - tall, pic.w * cam.s, tall);
  }
  bc.fillStyle = '#c4b6a0'; bc.fillRect(0, ground, view.w, cam.s * 0.4); bc.fillStyle = '#e4dac2'; bc.fillRect(0, ground + cam.s * 0.4, view.w, cam.s * 0.06); bc.fillStyle = '#3a3946'; bc.fillRect(0, ground + cam.s * 0.46, view.w, view.h);
  thrift();
  return more;
}

// ---- the stroke, and the building showing under it as it is drawn ----
let stroke = null; // { raw: world points, shown: the preview picture, at: when it was made, cost }
const scrap = canvasOf(1, 1); const times = [];
function drawInk() {
  ic.setTransform(view.ratio, 0, 0, view.ratio, 0, 0); ic.clearRect(0, 0, view.w, view.h);
  if (!stroke) return;
  const now = performance.now();
  // the real cost of a preview shows in how late the next frame is, and the next preview waits in proportion
  if (stroke.painted) { stroke.due = now + Math.min(260, Math.max(30, (now - stroke.painted) * 2)); stroke.painted = 0; }
  if (!ui.erase && now >= stroke.due) {
    const meant = meaning(stroke.raw);
    if (meant && meant.kind !== 'tap') {
      const b = { style: ui.style, colour: ui.colour, design: next, round: meant.round, parts: [meant.part] };
      // (coarser than the finished building, which is painted properly when the pen lifts)
      stroke.shown = pictureOf(b, buildings, scrap, 1); stroke.painted = now;
    } else { stroke.shown = null; stroke.due = now + 30; }
  }
  const pic = stroke.shown;
  if (pic) { ic.globalAlpha = 0.94; ic.drawImage(pic.canvas, SX(pic.ox), SY(pic.oy), pic.w * cam.s, pic.h * cam.s); ic.globalAlpha = 1; }
  ic.lineCap = 'round'; ic.lineJoin = 'round'; ic.beginPath(); stroke.raw.forEach(([x, y], i) => (i ? ic.lineTo(SX(x), SY(y)) : ic.moveTo(SX(x), SY(y))));
  ic.strokeStyle = 'rgba(24, 28, 56, 0.5)'; ic.lineWidth = 5; ic.stroke(); ic.strokeStyle = ui.erase ? '#e0584a' : '#fff3cf'; ic.lineWidth = 2.5; ic.stroke();
}

let queued = false; let streetDue = true; let last = 0;
function request(street = false) { streetDue ||= street; if (!queued) { queued = true; requestAnimationFrame(frame); } }
function frame(t) {
  queued = false;
  if (stroke && last) times.push(t - last); last = stroke ? t : 0;
  if (streetDue) { streetDue = false; if (drawStreet()) request(true); }
  drawInk();
  document.querySelector('.hint').hidden = buildings.length > 0 || !!stroke;
}

// ---- changing the street ----
const asData = () => JSON.stringify(buildings.map(({ id, style, colour, design, round, parts }) => ({ id, style, colour, design, round, parts })), (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v));
function fromData(text) {
  const keep = new Map(buildings.map((b) => [JSON.stringify([b.id, b.design, b.parts.length]), b]));
  buildings = JSON.parse(text).map((d) => keep.get(JSON.stringify([d.id, d.design, d.parts.length])) ?? d);
  next = Math.max(next, 1, ...buildings.map((b) => b.id + 1));
}
let saveTimer = 0;
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify({ cam, buildings: JSON.parse(asData()) })); } catch { /* not allowed here */ } }, 400); };
function change(make) {
  const before = asData(); const was = buildings.slice(); make();
  if (asData() === before) return;
  undone.push(before); if (undone.length > 80) undone.shift(); redone.length = 0;
  // anything standing on stumps may now stand differently
  const changed = [...buildings.filter((b) => !was.includes(b)), ...was.filter((b) => !buildings.includes(b))].map((b) => plan(b));
  for (const b of was) if (!buildings.includes(b)) release(b);
  for (const b of buildings) { const p = plan(b); if (p.y0 > 0.2 && changed.some((q) => q.x0 < p.x1 && q.x1 > p.x0)) release(b); }
  buttons(); save(); request(true);
}
/** A tap is a few points of the screen at any zoom, since a Pencil rarely lands without sliding a little. */
const meaning = (raw) => interpret(raw, buildings, Math.max(0.35, 10 / cam.s));
/** Puts a part on the street: joined to any building of its style and colour that it touches. */
function lay(part, round, onto) {
  const near = buildings.filter((b) => b.style === ui.style && b.colour === ui.colour && b.parts.some((p) => touching(p, part)));
  const host = near[0] ?? null;
  const built = host
    ? { id: host.id, style: host.style, colour: host.colour, design: host.design, round: false, parts: [...near.flatMap((b) => b.parts), part], born: clock() }
    : { id: next++, style: ui.style, colour: ui.colour, design: next + (onto ? 0 : 1), round: !!round, parts: [part], born: clock() };
  // (a joined building needs a number of its own for undo to tell it apart)
  if (host) built.design = host.design + 12;
  const at = host ? buildings.indexOf(host) : buildings.length;
  buildings = buildings.filter((b) => !near.includes(b)); buildings.splice(Math.min(at, buildings.length), 0, built);
}
const buildingAt = (x, y) => [...buildings].reverse().find((b) => inside(b.parts, x, y));
function finish(raw) {
  if (ui.erase) { change(() => { const hit = new Set(raw.map(([x, y]) => buildingAt(x, y)).filter(Boolean)); buildings = buildings.filter((b) => !hit.has(b)); }); return; }
  const meant = meaning(raw); if (!meant) return;
  change(() => {
    if (meant.kind !== 'tap') return lay(meant.part, meant.round);
    const b = buildingAt(meant.x, meant.y);
    // a tap on a building changes its look; a tap on the sky adds a little to the street
    if (b) { buildings = buildings.map((o) => (o === b ? { ...o, design: o.design + 1, born: 0 } : o)); return undefined; }
    const { part, onto } = tapPart(buildings, meant.x, meant.y); return lay(part, false, onto);
  });
}

// ---- Pencil, fingers and mouse ----
const pointers = new Map(); let mode = 'idle'; let primary = null; let before = null; let space = false;
const local = (e) => { const r = ink.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const worldPoint = (e) => { const q = local(e); return [WX(q.x), Math.max(0, WY(q.y))]; };
function look(to) {
  const s = Math.max(14, Math.min(190, to.s)); cam = { s, x: Math.max(-90, Math.min(90, to.x)), y: Math.max(-1.2 - 40 / s, Math.min(26, to.y)) }; save(); request(true);
}
function zoomAt(sx, sy, k) { const s = Math.max(14, Math.min(190, cam.s * k)); const wx = WX(sx); const wy = WY(sy); look({ s, x: wx - (sx - view.w / 2) / s, y: wy - (view.h - sy) / s }); }
const two = () => { const [a, b] = [...pointers.values()].filter((p) => p.type === 'touch'); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }; };
const settle = () => { if (moving) { moving = false; request(true); } };
ink.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (e.pointerType === 'pen') {
    ui.penSeen = true;
    // the Pencil takes over from a hand already resting on the glass
    const resting = [...pointers].filter(([, p]) => p.type === 'touch');
    if (resting.length) { for (const [id] of resting) pointers.delete(id); stroke = null; mode = 'idle'; settle(); }
  }
  if (e.pointerType === 'touch' && [...pointers.values()].some((p) => p.type === 'pen')) return;
  pointers.set(e.pointerId, { ...local(e), type: e.pointerType });
  try { ink.setPointerCapture(e.pointerId); } catch { /* gone */ }
  if ([...pointers.values()].filter((p) => p.type === 'touch').length === 2) { stroke = null; mode = 'pinch'; moving = true; before = two(); request(); return; }
  if (pointers.size > 1) return;
  primary = e.pointerId;
  if (e.button === 1 || e.button === 2 || space || (e.pointerType === 'touch' && ui.penSeen)) { mode = 'pan'; moving = true; before = local(e); return; }
  mode = 'draw'; times.length = 0; stroke = { raw: [worldPoint(e)], shown: null, due: 0 }; request();
});
ink.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId); if (!p) return;
  Object.assign(p, local(e));
  if (mode === 'pinch') { if ([...pointers.values()].filter((q) => q.type === 'touch').length < 2) return; const now = two(); cam.x -= (now.x - before.x) / cam.s; cam.y += (now.y - before.y) / cam.s; zoomAt(now.x, now.y, now.d / before.d); before = now; return; }
  if (e.pointerId !== primary) return;
  if (mode === 'pan') { const q = local(e); look({ s: cam.s, x: cam.x - (q.x - before.x) / cam.s, y: cam.y + (q.y - before.y) / cam.s }); before = q; return; }
  if (mode === 'draw' && stroke) {
    // only gathered here: drawing happens once a frame
    const many = e.getCoalescedEvents?.() ?? []; for (const m of many.length ? many : [e]) { const q = worldPoint(m); if (dist(q, stroke.raw.at(-1)) > 2.5 / cam.s) stroke.raw.push(q); }
    request();
  }
});
const up = (e) => {
  if (!pointers.delete(e.pointerId)) return;
  if (mode === 'pinch') { if (!pointers.size) { mode = 'idle'; settle(); } return; }
  if (e.pointerId === primary) {
    if (mode === 'draw' && stroke) { const raw = stroke.raw; stroke = null; if (e.type !== 'pointercancel') finish(raw); if (times.length > 4) { const t = times.slice().sort((a, b) => a - b); document.getElementById('speed').textContent = `${t[t.length >> 1].toFixed(0)} ms a frame`; } request(); }
    primary = null;
  }
  if (!pointers.size) { mode = 'idle'; settle(); }
};
ink.addEventListener('pointerup', up); ink.addEventListener('pointercancel', up);
ink.addEventListener('wheel', (e) => { e.preventDefault(); const q = local(e); if (e.shiftKey) look({ ...cam, x: cam.x + e.deltaY / cam.s }); else { moving = true; zoomAt(q.x, q.y, Math.exp(-e.deltaY * 0.0016)); clearTimeout(ink.wheelTimer); ink.wheelTimer = setTimeout(settle, 160); } }, { passive: false });
for (const name of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(name, (e) => e.preventDefault(), { passive: false });

// ---- buttons ----
const $ = (q) => [...document.querySelectorAll(q)]; const el = (id) => document.getElementById(id);
function buttons() {
  for (const b of $('[data-style]')) b.setAttribute('aria-pressed', +b.dataset.style === ui.style && !ui.erase);
  for (const [i, b] of $('[data-colour]').entries()) { b.style.background = STYLES[ui.style].colours[i]; b.setAttribute('aria-pressed', i === ui.colour && !ui.erase); }
  el('erase').setAttribute('aria-pressed', ui.erase); el('undo').disabled = !undone.length; el('redo').disabled = !redone.length;
}
for (const b of $('[data-style]')) b.onclick = () => { ui.style = +b.dataset.style; ui.erase = false; buttons(); };
for (const b of $('[data-colour]')) b.onclick = () => { ui.colour = +b.dataset.colour; ui.erase = false; buttons(); };
el('erase').onclick = () => { ui.erase = !ui.erase; buttons(); };
const step = (from, to) => { const was = from.pop(); if (was === undefined) return; to.push(asData()); const had = buildings; fromData(was); for (const b of had) if (!buildings.includes(b)) release(b); for (const b of buildings) if (plan(b).y0 > 0.2) release(b); buttons(); save(); request(true); };
el('undo').onclick = () => step(undone, redone); el('redo').onclick = () => step(redone, undone);
el('clear').onclick = () => change(() => { buildings = []; });
el('fit').onclick = () => { if (!buildings.length) return look({ x: 0, y: -0.9, s: view.w / 12 }); const q = box(buildings.flatMap((b) => b.parts.flat())); const s = Math.min(view.w / (q.x1 - q.x0 + 2), (view.h - 20) / (q.y1 + 2.6)); look({ s, x: (q.x0 + q.x1) / 2, y: -0.9 }); };
window.addEventListener('keydown', (e) => { if (e.code === 'Space') space = true; if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); step(e.shiftKey ? redone : undone, e.shiftKey ? undone : redone); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') space = false; });

let started = false;
new ResizeObserver(() => {
  const w = ink.clientWidth; const h = ink.clientHeight; if (!w || !h) return; const ratio = Math.min(2, window.devicePixelRatio || 1);
  view = { w, h, ratio }; for (const c of [base, ink]) { c.width = Math.round(w * ratio); c.height = Math.round(h * ratio); }
  if (!started) {
    started = true; cam = { x: 0, y: -0.9, s: Math.max(40, w / 12) };
    try { const was = JSON.parse(localStorage.getItem(STORE)); if (was?.buildings) { fromData(JSON.stringify(was.buildings)); if (was.cam?.s) cam = was.cam; } } catch { buildings = []; }
  }
  streetDue = false; drawStreet(); buttons(); request(true);
}).observe(ink);
window.__pen = { buildings: () => buildings.map((b) => { const p = plan(b); return { style: b.style, sort: p.sort, parts: b.parts.length, x0: +p.x0.toFixed(2), x1: +p.x1.toFixed(2), y0: +p.y0.toFixed(2), y1: +p.y1.toFixed(2) }; }), camera: () => ({ ...cam }), screenOf: (x, y) => { const r = ink.getBoundingClientRect(); return { x: SX(x) + r.left, y: SY(y) + r.top }; } };

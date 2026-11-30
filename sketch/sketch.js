// A throwaway test of one idea: draw a building's outline and let the game turn it into architecture.
// It is not part of Longland St. It borrows the app's stand-in windows, doors and walls, and nothing else.
// World units are floors: y up from the street.
import { PIECES } from '../src/core/pieces.js';
import { paintPiece } from '../src/art/standin.js';

const STYLES = {
  brick: { name: 'Brick', colours: ['#b4674c', '#c49058', '#d9c8a2'], wall: 'wall-brick', windows: ['win-sash', 'win-arch', 'win-tall', 'win-round', 'win-shutter'], crown: 'win-arch', ground: ['gnd-shop', 'gnd-door', 'gnd-shop-blind', 'gnd-shop-split'], awning: '#8a3d3c' },
  flats: { name: 'Flats', colours: ['#ddcca6', '#cf957b', '#a9bba4'], wall: 'wall-flats', windows: ['win-slider', 'win-louvre', 'win-pair', 'win-balcony', 'win-small'], crown: 'win-small', ground: ['gnd-garage', 'gnd-flat-door', 'gnd-flat-window'], awning: null },
  office: { name: 'Office', colours: ['#a9a699', '#8697a1', '#c3ad8a'], wall: 'wall-office', windows: ['win-curtain', 'win-ribbon', 'win-grid', 'win-fins', 'win-punched'], crown: 'win-deco', ground: ['gnd-lobby', 'gnd-office-door', 'gnd-podium'], awning: null },
};
const TIDY = { loose: { smooth: 2, straight: 0.05, snap: 5 }, tidy: { smooth: 5, straight: 0.14, snap: 11 }, crisp: { smooth: 8, straight: 0.3, snap: 18 } };

const canvas = document.querySelector('canvas'); const c = canvas.getContext('2d');
const ui = { style: 'brick', tidy: 'tidy' };
const buildings = []; let stroke = null; let view = { w: 0, h: 0, s: 80, ground: 0, ratio: 2 };

// ---- the pieces, painted once, tinted where the app tints them ----
const kept = new Map();
function piece(name, tint) {
  const id = `${name}|${tint ?? ''}`; if (kept.has(id)) return kept.get(id);
  const p = PIECES[name]; const one = document.createElement('canvas'); one.width = Math.round(p.w * 320); one.height = Math.round(p.h * 320);
  const o = one.getContext('2d'); o.scale(one.width / p.w, one.height / p.h); paintPiece(o, name);
  if (tint) {
    const shape = document.createElement('canvas'); shape.width = one.width; shape.height = one.height; shape.getContext('2d').drawImage(one, 0, 0);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'multiply'; o.fillStyle = tint; o.fillRect(0, 0, one.width, one.height); o.globalCompositeOperation = 'destination-in'; o.drawImage(shape, 0, 0);
  }
  kept.set(id, one); return one;
}
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `#${[16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))).toString(16).padStart(2, '0')).join('')}`; };

// ---- from a rough stroke to an outline ----
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Evenly spaced points along a stroke. */
function resample(pts, step = 0.08) {
  const out = [pts[0]]; let last = pts[0];
  for (const p of pts.slice(1)) {
    let d = dist(last, p);
    while (d >= step) { last = [last[0] + ((p[0] - last[0]) * step) / d, last[1] + ((p[1] - last[1]) * step) / d]; out.push(last); d = dist(last, p); }
  }
  if (dist(out.at(-1), pts.at(-1)) > 0.01) out.push(pts.at(-1));
  return out;
}
/** Where the stroke turns sharply: those places stay sharp. */
function corners(p) {
  const reach = 4; const turn = p.map((_, i) => {
    if (i < reach || i >= p.length - reach) return 0;
    const a = Math.atan2(p[i][1] - p[i - reach][1], p[i][0] - p[i - reach][0]); const b = Math.atan2(p[i + reach][1] - p[i][1], p[i + reach][0] - p[i][0]);
    let d = Math.abs(b - a); if (d > Math.PI) d = Math.PI * 2 - d; return d;
  });
  const found = [0];
  for (let i = 1; i < p.length - 1; i++) if (turn[i] > 0.85 && turn[i] === Math.max(...turn.slice(Math.max(0, i - reach), i + reach + 1)) && i - found.at(-1) > reach) found.push(i);
  found.push(p.length - 1); return found;
}
/** Straight stretches become straight (level or upright if nearly so); curved stretches are smoothed but stay curved. */
function tidy(raw, how) {
  const p = resample(raw); if (p.length < 3) return p;
  const cut = corners(p); const out = [];
  for (let k = 0; k + 1 < cut.length; k++) {
    let part = p.slice(cut[k], cut[k + 1] + 1);
    const a = part[0]; const b = part.at(-1); const len = dist(a, b) || 1e-6;
    const bulge = Math.max(...part.map((q) => Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / len));
    if (bulge < how.straight + len * how.straight * 0.12) part = [a, b];
    else for (let n = 0; n < how.smooth * 3; n++) part = part.map((q, i) => (i === 0 || i === part.length - 1 ? q : [(part[i - 1][0] + q[0] * 2 + part[i + 1][0]) / 4, (part[i - 1][1] + q[1] * 2 + part[i + 1][1]) / 4]));
    out.push(...(out.length ? part.slice(1) : part));
  }
  // a long nearly upright (or level) stretch inside a curve is ruled straight, easing into the curve at its ends
  for (const [axis, other] of [[0, 1], [1, 0]]) {
    let from = 0;
    for (let i = 1; i <= out.length; i++) {
      const steady = i < out.length && Math.abs(out[i][axis] - out[i - 1][axis]) <= Math.abs(out[i][other] - out[i - 1][other]) * Math.tan(((how.snap + 4) * Math.PI) / 180);
      if (steady) continue;
      if (i - from > 8 && Math.abs(out[i - 1][other] - out[from][other]) > 1) {
        const mid = out.slice(from, i).map((q) => q[axis]).sort((m, n) => m - n)[Math.floor((i - from) / 2)];
        for (let k = from; k < i; k++) { const ease = Math.min(1, Math.min(k - from, i - 1 - k) / 5); out[k][axis] += (mid - out[k][axis]) * (from === 0 && k - from < 5 || i === out.length && i - 1 - k < 5 ? 1 : ease); }
      }
      from = i;
    }
  }
  // level and upright where nearly so
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1]; const b = out[i]; if (dist(a, b) < 0.5) continue;
    const angle = (Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) * 180) / Math.PI;
    if (angle < how.snap) { const y = (a[1] + b[1]) / 2; a[1] = y; b[1] = y; } else if (angle > 90 - how.snap) { const x = (a[0] + b[0]) / 2; a[0] = x; b[0] = x; }
  }
  return out;
}
/** A stroke made into a building: a loop is closed on itself; an open line is taken as a roofline and dropped to the street. */
function outline(raw) {
  const how = TIDY[ui.tidy]; const first = raw[0]; const last = raw.at(-1);
  const length = raw.reduce((n, q, i) => n + (i ? dist(raw[i - 1], q) : 0), 0);
  const loop = dist(first, last) < Math.min(1.1, length * 0.18);
  let pts = tidy(raw, how);
  pts = pts.map(([x, y]) => [x, y < 0.35 ? 0 : y]);
  if (!loop) { const a = pts[0]; const b = pts.at(-1); if (a[1] > 0) pts.unshift([a[0], 0]); if (b[1] > 0) pts.push([b[0], 0]); }
  const xs = pts.map((q) => q[0]); const ys = pts.map((q) => q[1]);
  if (Math.max(...xs) - Math.min(...xs) < 0.7 || Math.max(...ys) - Math.min(...ys) < 0.6) return null;
  return pts;
}

// ---- architecture inside an outline ----
/** The stretches of x that are inside the shape at one height. */
function across(pts, y) {
  const xs = [];
  for (let i = 0; i < pts.length; i++) { const a = pts[i]; const b = pts[(i + 1) % pts.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])); }
  xs.sort((m, n) => m - n); const out = []; for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]); return out;
}
const overlap = (A, B) => A.flatMap(([a, b]) => B.map(([p, q]) => [Math.max(a, p), Math.min(b, q)]).filter(([m, n]) => n > m));
/** Where a window can go on a floor: inside the shape from its sill to its head, clear of the edges. */
const room = (pts, floor, low = 0.2, high = 0.82) => [low, 0.5, high].map((h) => across(pts, floor + h)).reduce(overlap);

const X = (x) => x * view.s + view.w / 2 - 6 * view.s;
const Y = (y) => view.ground - y * view.s;
function path(pts) { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(X(x), Y(y)) : p.moveTo(X(x), Y(y)))); p.closePath(); return p; }
const put = (name, x, y, w, h, tint) => c.drawImage(piece(name, tint), X(x), Y(y + h), w * view.s, h * view.s);

function drawBuilding(b) {
  const s = STYLES[b.style]; const wall = s.colours[b.colour]; const pts = b.pts; const shape = path(pts);
  const xs = pts.map((q) => q[0]); const ys = pts.map((q) => q[1]); const x0 = Math.min(...xs); const x1 = Math.max(...xs); const y0 = Math.min(...ys); const y1 = Math.max(...ys);
  // legs under anything held in the air
  if (y0 > 0.1) {
    /** Where the outline of a shape is at one x. */
    const heights = (o, x) => o.map((q, i) => [q, o[(i + 1) % o.length]]).filter(([a, e]) => (a[0] <= x) !== (e[0] <= x)).map(([a, e]) => a[1] + ((e[1] - a[1]) * (x - a[0])) / (e[0] - a[0]));
    const legs = [];
    for (let x = x0 + 0.3; x < x1 - 0.2; x += 1.1) {
      const under = heights(pts, x); if (!under.length) continue; const top = Math.min(...under);
      const foot = Math.max(0, ...buildings.slice(0, buildings.indexOf(b)).flatMap((o) => heights(o.pts, x)).filter((y) => y < top));
      legs.push({ x, top, foot });
    }
    c.strokeStyle = '#4f5b68';
    const strut = (ax, ay, bx, by, wide) => { c.lineWidth = view.s * wide; c.beginPath(); c.moveTo(X(ax), Y(ay)); c.lineTo(X(bx), Y(by)); c.stroke(); };
    for (const [i, l] of legs.entries()) {
      strut(l.x, l.foot, l.x, l.top, 0.07);
      const n = legs[i + 1]; if (!n) continue;
      for (let y = Math.max(l.foot, n.foot); y + 0.9 < Math.min(l.top, n.top); y += 0.9) { strut(l.x, y, n.x, y + 0.9, 0.035); strut(l.x, y + 0.9, n.x, y + 0.9, 0.045); }
    }
  }
  c.save(); c.clip(shape);
  // wall
  for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) put(s.wall, x, y, 1.005, 1.005, wall);
  // a soft fall of light across the whole front
  const g = c.createLinearGradient(X(x0), 0, X(x1), 0); g.addColorStop(0, 'rgba(255, 240, 205, 0.18)'); g.addColorStop(0.55, 'rgba(255, 240, 205, 0)'); g.addColorStop(1, 'rgba(22, 28, 58, 0.28)'); c.fillStyle = g; c.fill(shape);
  // floors of windows, spaced to suit the width at each height
  const top = Math.ceil(y1);
  for (let f = Math.floor(y0); f < top; f++) {
    const spaces = room(pts, f);
    const highest = !room(pts, f + 1).length;
    for (const [a, e] of spaces) {
      const wide = e - a - 0.16; if (wide < 0.62) continue;
      const n = Math.max(1, Math.floor((wide + 0.18) / 1.02)); const bay = wide / n;
      for (let i = 0; i < n; i++) {
        const w = Math.max(0.78, Math.min(1.18, bay)); const x = a + 0.08 + bay * i + (bay - w) / 2;
        if (f === 0) put(s.ground[i === Math.floor((n - 1) / 2) ? 1 : (i % 2) * 2 % s.ground.length], x, 0, w, 1);
        else if ((b.design % 3 === 1 && n >= 3 && i === Math.floor(n / 2)) || (b.design % 4 === 3 && n >= 4 && (i === 0 || i === n - 1))) continue; // plain wall to rest the eye
        else put(highest && b.curved ? s.crown : s.windows[b.design % s.windows.length], x, f, w, 1);
      }
      if (f === 0 && s.awning) { c.fillStyle = 'rgba(22, 28, 58, 0.35)'; c.fillRect(X(a), Y(0.74), (e - a) * view.s, 0.16 * view.s); for (let x = a; x < e; x += 1) put('awning', x, 0.7, Math.min(1, e - x), 0.25, s.awning); }
    }
    // a round window where only a little room is left under a curve
    if (!spaces.some(([a, e]) => e - a >= 0.78)) for (const [a, e] of room(pts, f, 0.25, 0.65)) if (e - a > 0.55 && f > 0) put('win-round', (a + e) / 2 - 0.45, f, 0.9, 0.9);
    if (f > 0 && b.style !== 'office') for (const [a, e] of across(pts, f + 0.01)) { c.fillStyle = shade(wall, 1.2); c.fillRect(X(a), Y(f + 0.035), (e - a) * view.s, 0.035 * view.s); c.fillStyle = 'rgba(22, 28, 58, 0.22)'; c.fillRect(X(a), Y(f), (e - a) * view.s, 0.025 * view.s); }
  }
  // parapet and edges follow the line that was drawn, each run of it in one go
  c.lineCap = 'butt'; c.lineJoin = 'round';
  const facing = pts.map((a, i) => {
    const e = pts[(i + 1) % pts.length]; const mx = (a[0] + e[0]) / 2; const my = (a[1] + e[1]) / 2; const len = dist(a, e) || 1;
    let nx = (e[1] - a[1]) / len; let ny = -(e[0] - a[0]) / len;
    if (across(pts, my + ny * 0.03).some(([p, q]) => mx + nx * 0.03 > p && mx + nx * 0.03 < q)) { nx = -nx; ny = -ny; }
    return my < 0.05 && ny < 0 ? null : ny > 0.35 ? 'top' : nx > 0.35 ? 'right' : nx < -0.35 ? 'left' : 'under';
  });
  const start = Math.max(0, facing.findIndex((f, i) => f !== facing.at(i - 1)));
  const runs = [];
  for (let k = 0; k < pts.length; k++) {
    const i = (start + k) % pts.length; const f = facing[i];
    if (!runs.length || runs.at(-1).f !== f) runs.push({ f, line: [pts[i]] });
    runs.at(-1).line.push(pts[(i + 1) % pts.length]);
  }
  const trace = (line, colour, wide) => { c.strokeStyle = colour; c.lineWidth = wide * view.s; c.beginPath(); line.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); };
  for (const r of runs) {
    if (r.f === 'right') trace(r.line, 'rgba(22, 28, 58, 0.35)', 0.16);
    if (r.f === 'left') trace(r.line, shade(wall, 1.3), 0.09);
    if (r.f === 'under') trace(r.line, '#3a3644', 0.22);
  }
  for (const r of runs) if (r.f === 'top') { trace(r.line, 'rgba(22, 28, 58, 0.3)', 0.46); trace(r.line, shade(wall, 0.9), 0.36); trace(r.line, shade(wall, 1.28), 0.14); }
  c.restore();
  c.strokeStyle = shade(wall, 0.55); c.lineWidth = Math.max(1, view.s * 0.018); c.stroke(shape);
}

function draw() {
  c.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
  const sky = c.createLinearGradient(0, 0, 0, view.ground); sky.addColorStop(0, '#5f87a8'); sky.addColorStop(0.6, '#a4c2c8'); sky.addColorStop(1, '#f0d8ae'); c.fillStyle = sky; c.fillRect(0, 0, view.w, view.h);
  for (const b of buildings) drawBuilding(b);
  c.fillStyle = '#bfb29d'; c.fillRect(0, view.ground, view.w, view.s * 0.42); c.fillStyle = '#e4dac2'; c.fillRect(0, view.ground + view.s * 0.42, view.w, view.s * 0.06); c.fillStyle = '#35354233'; c.fillRect(0, view.ground, view.w, 2); c.fillStyle = '#3a3946'; c.fillRect(0, view.ground + view.s * 0.48, view.w, view.h);
  if (stroke && stroke.length > 1) { c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); stroke.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.strokeStyle = 'rgba(24, 28, 56, 0.55)'; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#fff3cf'; c.lineWidth = 3; c.stroke(); }
  document.querySelector('.hint').hidden = buildings.length > 0 || !!stroke;
}

// ---- drawing with a finger, Pencil or mouse ----
const at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - view.w / 2) / view.s + 6, Math.max(0, (view.ground - (e.clientY - r.top)) / view.s)]; };
let pointer = null;
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (pointer !== null) return; pointer = e.pointerId; try { canvas.setPointerCapture(pointer); } catch { /* gone */ } stroke = [at(e)]; draw(); });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== pointer) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) stroke.push(at(q)); draw(); });
const up = (e) => {
  if (e.pointerId !== pointer) return; pointer = null; const raw = stroke; stroke = null;
  const length = raw.reduce((n, q, i) => n + (i ? dist(raw[i - 1], q) : 0), 0);
  if (length < 0.35) { // a tap: the building under it takes its next windows
    const [x, y] = raw[0]; const b = [...buildings].reverse().find((o) => across(o.pts, y).some(([p, q]) => x > p && x < q)); if (b) { b.design++; if (b.design % 5 === 0) b.colour = (b.colour + 1) % 3; }
  } else {
    const pts = outline(raw);
    if (pts) { const raw2 = resample(raw, 0.2); buildings.push({ pts, raw, style: ui.style, colour: buildings.length % 3, design: buildings.length, curved: pts.length > raw2.length * 0.5 }); }
  }
  draw();
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
for (const name of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(name, (e) => e.preventDefault(), { passive: false });

const press = () => { for (const b of document.querySelectorAll('[data-style]')) b.setAttribute('aria-pressed', b.dataset.style === ui.style); for (const b of document.querySelectorAll('[data-tidy]')) b.setAttribute('aria-pressed', b.dataset.tidy === ui.tidy); };
for (const b of document.querySelectorAll('[data-style]')) b.onclick = () => { ui.style = b.dataset.style; press(); };
// changing how tidy it is redraws what you drew, so the difference can be seen
for (const b of document.querySelectorAll('[data-tidy]')) b.onclick = () => { ui.tidy = b.dataset.tidy; for (const o of buildings) o.pts = outline(o.raw) ?? o.pts; press(); draw(); };
document.getElementById('undo').onclick = () => { buildings.pop(); draw(); };
document.getElementById('clear').onclick = () => { buildings.length = 0; draw(); };
new ResizeObserver(() => {
  const w = canvas.clientWidth; const h = canvas.clientHeight; const ratio = Math.min(3, window.devicePixelRatio || 1);
  view = { w, h, s: Math.max(48, w / 12), ground: h - Math.max(48, w / 12) * 1.1, ratio }; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); draw();
}).observe(canvas);
press();
window.__sketch = { buildings: () => buildings.map((b) => ({ n: b.pts.length, curved: b.curved, style: b.style })) };

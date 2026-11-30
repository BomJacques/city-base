// A second throwaway test: paint a building and watch it turn into architecture under the brush, Townscaper fashion,
// with a fantasy Australian bent. Not part of Longland St; it borrows the app's stand-in windows and doors.
//
// The paint is held on a fine hidden grid (eight cells to a floor). Each patch of one colour is a building: its outline
// is traced smoothly, its shape decides what sort of building it is, and the details settle into it as it grows.
import { PIECES } from '../src/core/pieces.js';
import { paintPiece } from '../src/art/standin.js';
import { popIn, popOut } from '../src/core/sequence.js';
import { unit } from '../src/core/random.js';

const STYLES = [
  { name: 'Timber', wall: 'boards', roof: 'tin', colours: ['#e6d9b5', '#a8bfa8', '#9fb9c6', '#d99a86'], roofs: ['#9a4a3c', '#8f9a9e', '#4d6f66', '#9a4a3c'], windows: ['win-french', 'win-shutter', 'win-sash'], door: 'gnd-door', shop: 'gnd-shop-split' },
  { name: 'Brick', wall: 'wall-brick', roof: 'parapet', colours: ['#b4674c', '#c49058', '#d9c8a2', '#9d5549'], windows: ['win-sash', 'win-arch', 'win-tall'], door: 'gnd-door', shop: 'gnd-shop' },
  { name: 'Render', wall: 'wall-render', roof: 'bands', colours: ['#e3cfa4', '#d9a08c', '#a9c4b6', '#c9b6cf'], windows: ['win-small', 'win-louvre', 'win-awning'], door: 'gnd-flat-door', shop: 'gnd-flat-window' },
  { name: 'Glass', wall: 'wall-office', roof: 'metal', colours: ['#8697a1', '#a9a699', '#c3ad8a', '#8f8296'], windows: ['win-curtain', 'win-fins', 'win-grid'], door: 'gnd-office-door', shop: 'gnd-lobby' },
];
const CELL = 0.125; const WIDE = 12; const TALL = 18; const NX = Math.round(WIDE / CELL); const NY = Math.round(TALL / CELL);
const paint = new Uint8Array(NX * NY); const turns = new Map(); // design chosen by tapping, remembered where it was tapped
const codeOf = (style, colour) => 1 + style * 4 + colour;
const ui = { style: 0, colour: 0, brush: 'round', size: 0.75, erase: false };
const undo = [];

const canvas = document.querySelector('canvas'); const screen = canvas.getContext('2d'); let c = screen;
let view = { w: 0, h: 0, s: 64, ground: 0, left: 0, ratio: 2 };
const X = (x) => view.left + x * view.s; const Y = (y) => view.ground - y * view.s;
const clock = () => performance.now() / 1000;

// ---- pieces ----
const kept = new Map();
function piece(name, tint) {
  const id = `${name}|${tint ?? ''}`; if (kept.has(id)) return kept.get(id);
  const p = PIECES[name]; const one = document.createElement('canvas'); one.width = Math.round(p.w * 300); one.height = Math.round(p.h * 300);
  const o = one.getContext('2d'); o.scale(one.width / p.w, one.height / p.h); paintPiece(o, name);
  if (tint) {
    const shape = document.createElement('canvas'); shape.width = one.width; shape.height = one.height; shape.getContext('2d').drawImage(one, 0, 0);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'multiply'; o.fillStyle = tint; o.fillRect(0, 0, one.width, one.height); o.globalCompositeOperation = 'destination-in'; o.drawImage(shape, 0, 0);
  }
  kept.set(id, one); return one;
}
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `#${[16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))).toString(16).padStart(2, '0')).join('')}`; };

// ---- painting on the hidden grid ----
function stamp(x, y, code) {
  const r = ui.size; const reach = (dx, dy) => (ui.brush === 'round' && !ui.erase ? Math.hypot(dx, dy) <= r : ui.erase ? Math.hypot(dx, dy) <= r * 0.8 : Math.max(Math.abs(dx), Math.abs(dy)) <= r * 0.9);
  // paint near the street runs down to it
  const down = code && y - r < 0.6;
  for (let j = Math.max(0, Math.floor((down ? 0 : y - r) / CELL)); j <= Math.min(NY - 1, Math.ceil((y + r) / CELL)); j++) {
    for (let i = Math.max(0, Math.floor((x - r) / CELL)); i <= Math.min(NX - 1, Math.ceil((x + r) / CELL)); i++) {
      const dx = (i + 0.5) * CELL - x; const dy = (j + 0.5) * CELL - y;
      if (reach(dx, dy) || (down && dy < 0 && Math.abs(dx) <= r * 0.92)) paint[j * NX + i] = code;
    }
  }
}
const along = (a, b, code) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / CELL)); for (let k = 0; k <= n; k++) stamp(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, code); };
/** A stroke that comes back to where it began is filled in. */
function fillLoop(pts, code) {
  for (let j = 0; j < NY; j++) {
    const y = (j + 0.5) * CELL; const xs = [];
    for (let k = 0; k < pts.length; k++) { const a = pts[k]; const b = pts[(k + 1) % pts.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])); }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil(xs[k] / CELL - 0.5)); i < Math.min(NX, xs[k + 1] / CELL - 0.5); i++) paint[j * NX + i] = code;
  }
}

// ---- from paint to buildings ----
/** Connected patches of one colour. */
function patches() {
  const seen = new Uint8Array(NX * NY); const out = [];
  for (let at = 0; at < paint.length; at++) {
    if (!paint[at] || seen[at]) continue;
    const code = paint[at]; const cells = [at]; seen[at] = 1; let x0 = NX; let x1 = 0; let y0 = NY; let y1 = 0;
    for (let k = 0; k < cells.length; k++) {
      const q = cells[k]; const i = q % NX; const j = (q / NX) | 0; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j;
      for (const n of [i > 0 ? q - 1 : -1, i < NX - 1 ? q + 1 : -1, q - NX, q + NX]) if (n >= 0 && n < paint.length && !seen[n] && paint[n] === code) { seen[n] = 1; cells.push(n); }
    }
    if (cells.length > 12) out.push({ code, cells, x0, x1, y0, y1 });
  }
  return out;
}
/** The smooth outline (and the outlines of any holes) of a patch: marching squares over a softened copy of it. */
function trace(p) {
  const pad = 4; const w = p.x1 - p.x0 + 1 + pad * 2; const h = p.y1 - p.y0 + 1 + pad * 2;
  let f = new Float32Array(w * h);
  for (const q of p.cells) f[(((q / NX) | 0) - p.y0 + pad) * w + (q % NX) - p.x0 + pad] = 1;
  // the street cuts the paint off flat: what is under it counts as the same as the lowest row
  if (p.y0 === 0) for (let j = 2; j < pad; j++) for (let i = 0; i < w; i++) f[j * w + i] = f[pad * w + i];
  for (let pass = 0; pass < 3; pass++) {
    const g = new Float32Array(w * h);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const q = j * w + i; g[q] = (f[q] * 4 + (f[q - 1] + f[q + 1] + f[q - w] + f[q + w]) * 2 + f[q - w - 1] + f[q - w + 1] + f[q + w - 1] + f[q + w + 1]) / 16; }
    f = g;
  }
  const points = new Map(); const joins = new Map();
  const edge = (i, j, upright) => {
    const id = `${upright ? 'v' : 'h'}${i},${j}`;
    if (!points.has(id)) {
      const a = f[j * w + i]; const b = f[upright ? (j + 1) * w + i : j * w + i + 1]; const t = (0.5 - a) / (b - a || 1e-6);
      points.set(id, [(p.x0 - pad + i + 0.5 + (upright ? 0 : t)) * CELL, Math.max(0, (p.y0 - pad + j + 0.5 + (upright ? t : 0)) * CELL)]);
    }
    return id;
  };
  const join = (a, b) => { for (const [m, n] of [[a, b], [b, a]]) { if (!joins.has(m)) joins.set(m, []); joins.get(m).push(n); } };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const k = (f[j * w + i] > 0.5 ? 1 : 0) | (f[j * w + i + 1] > 0.5 ? 2 : 0) | (f[(j + 1) * w + i + 1] > 0.5 ? 4 : 0) | (f[(j + 1) * w + i] > 0.5 ? 8 : 0);
    if (k === 0 || k === 15) continue;
    const bottom = () => edge(i, j, false); const top = () => edge(i, j + 1, false); const left = () => edge(i, j, true); const right = () => edge(i + 1, j, true);
    const table = { 1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[right, top]], 5: [[left, top], [bottom, right]], 6: [[bottom, top]], 7: [[left, top]], 8: [[top, left]], 9: [[top, bottom]], 10: [[left, bottom], [right, top]], 11: [[top, right]], 12: [[right, left]], 13: [[right, bottom]], 14: [[bottom, left]] };
    for (const [a, b] of table[k]) join(a(), b());
  }
  const loops = []; const used = new Set();
  for (const start of joins.keys()) {
    if (used.has(start)) continue;
    const loop = []; let at = start; let from = null;
    while (at && !used.has(at)) { used.add(at); loop.push(points.get(at)); const next = joins.get(at).find((n) => n !== from && !used.has(n)); from = at; at = next; }
    if (loop.length > 6) loops.push(loop.map((q, i) => { const a = loop.at(i - 1); const b = loop[(i + 1) % loop.length]; return [(a[0] + q[0] * 2 + b[0]) / 4, (a[1] + q[1] * 2 + b[1]) / 4]; }));
  }
  return loops;
}
const areaOf = (l) => Math.abs(l.reduce((n, a, i) => { const b = l[(i + 1) % l.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const around = (l) => l.reduce((n, a, i) => n + Math.hypot(l[(i + 1) % l.length][0] - a[0], l[(i + 1) % l.length][1] - a[1]), 0);
function across(loops, y) {
  const xs = [];
  for (const l of loops) for (let i = 0; i < l.length; i++) { const a = l[i]; const b = l[(i + 1) % l.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])); }
  xs.sort((m, n) => m - n); const out = []; for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]); return out;
}
const overlap = (A, B) => A.flatMap(([a, b]) => B.map(([p, q]) => [Math.max(a, p), Math.min(b, q)]).filter(([m, n]) => n > m));
const room = (loops, floor, low = 0.2, high = 0.82) => [low, 0.5, high].map((h) => across(loops, floor + h)).reduce(overlap);

/** What sort of building a shape wants to be. */
function sort(b) {
  const w = b.right - b.left; const h = b.top - b.bottom; const outer = b.outer;
  const round = (4 * Math.PI * areaOf(outer)) / around(outer) ** 2;
  if (w < 1.7 && h < 1.7) return 'oculus';
  if (round > 0.885 && w / h > 0.78 && w / h < 1.28 && w > 2.2) return 'rotunda';
  if (h / w > 2.1) return 'tower';
  if (w / h > 1.55) return 'long';
  return 'house';
}

/** Everything that goes into one building: details that settle into place, and runs (verandahs) drawn along floors. */
function furnish(b) {
  const s = STYLES[b.style]; const out = []; const runs = [];
  const add = (name, x, y, w = PIECES[name].w, h = PIECES[name].h, tint) => out.push({ name, x, y, w, h, tint, home: b.code });
  const w = b.right - b.left; const cx = (b.left + b.right) / 2;
  const design = b.turn;
  const main = s.windows[design % s.windows.length]; const other = s.windows[(design + 1) % s.windows.length];
  /** A round window of a given width, centred on a point. */
  const oculus = (x, y, d) => { const size = d / 0.46; add('win-round', x - size / 2, y - size * 0.56, size, size); };
  if (b.sort === 'oculus') { oculus(cx, (b.bottom + b.top) / 2, Math.min(w, b.top - b.bottom) * 0.5); return { out, runs }; }
  if (b.sort === 'rotunda') {
    const cy = (b.top + b.bottom) / 2; const R = Math.min(w, b.top - b.bottom) / 2;
    oculus(cx, cy, Math.min(1.9, R * 0.62));
    // windows ride round the rose in rings
    for (const [part, every, d] of [[0.65, 1.05, 0.5], [0.83, 1.1, 0.34]]) {
      const r = R * part; if (r < 1.25 || (part > 0.7 && R < 3)) continue;
      const n = Math.floor((Math.PI * 2 * r) / every);
      for (let k = 0; k < n; k++) { const a = Math.PI / 2 + (k * Math.PI * 2) / n; const x = cx + Math.cos(a) * r; const y = cy + Math.sin(a) * r; if (b.bottom < 0.2 && y < 1.15) continue; oculus(x, y, d); }
      runs.push({ kind: 'ring', x: cx, y: cy, r: r + d * 0.75 });
    }
    if (b.bottom < 0.2) for (const [a, e] of room(b.loops, 0)) { if (e - a < 1) continue; add(s.door, cx - 0.5, 0); if (e - a > 3.2) { add(s.shop, cx - 1.65, 0); add(s.shop, cx + 0.65, 0); } }
    out.push({ name: 'finial', x: cx - 0.2, y: b.top - 0.06, w: 0.4, h: 0.9, home: b.code });
    return { out, runs };
  }
  const big = w > 5.5 && b.top - b.bottom > 4.2;
  for (let f = Math.floor(b.bottom + 0.05); f < Math.ceil(b.top); f++) {
    const highest = !room(b.loops, f + 1).length;
    for (const [a, e] of room(b.loops, f)) {
      const wide = e - a - 0.14; if (wide < 0.6) continue;
      const most = b.sort === 'tower' ? 2 : 99;
      const n = Math.min(most, Math.max(1, Math.floor((wide + 0.2) / (b.style === 3 ? 0.98 : 1.08)))); const bay = wide / n;
      for (let i = 0; i < n; i++) {
        const size = Math.max(0.76, Math.min(b.style === 3 ? 1.2 : 1.08, bay)); const x = a + 0.07 + bay * i + (bay - size) / 2;
        const middle = i === Math.floor((n - 1) / 2);
        if (f === 0) add(middle ? s.door : s.shop, x, 0, size, 1);
        else if (big && middle) { if (f % 2) oculus(x + size / 2, f + 0.52, f % 4 === 1 ? 0.62 : 0.4); }
        else if (big && n >= 5 && (i === Math.floor((n - 1) / 2) - 1 || i === Math.floor((n - 1) / 2) + 1)) continue;
        else if (big && n >= 7 && f % 3 !== 1 && (i === 1 || i === n - 2)) continue;
        else if (n >= 3 && middle && design % 3 === 2) oculus(x + size / 2, f + 0.52, 0.5);
        else if (n >= 5 && (i === 1 || i === n - 2) && design % 4 === 1) continue; // plain wall to rest the eye
        else add(highest && b.style !== 3 ? (b.style === 0 ? main : 'win-arch') : (b.sort === 'tower' && f % 3 === 0 ? other : main), x, f, size, 1);
      }
      // verandahs: timber houses and long fronts get a lace rail along their floors, and a roofed one on the street
      if (f >= 1 && (b.style === 0 ? b.top - b.bottom < 3.6 || f === 1 || f % 3 === 1 : b.sort === 'tower' && f % 3 === 0)) runs.push({ kind: 'rail', a: a - 0.1, b: e + 0.1, y: f });
      if (f === 0 && (b.style === 0 || b.style === 1) && b.sort !== 'tower') runs.push({ kind: 'verandah', a: a - 0.12, b: e + 0.12 });
    }
    if (f > 0 && !room(b.loops, f).some(([a, e]) => e - a >= 0.74)) for (const [a, e] of room(b.loops, f, 0.28, 0.66)) if (e - a > 0.5) oculus((a + e) / 2, f + 0.47, 0.36);
  }
  if (b.sort === 'tower' || (b.style === 2 && b.sort === 'house')) {
    const high = b.outer.reduce((m, q) => (q[1] > m[1] ? q : m));
    const flat = across(b.loops, b.top - 0.12).reduce((n, [a, e]) => n + e - a, 0);
    if (flat < w * 0.75) out.push({ name: 'finial', x: (flat > 0 ? cx : high[0]) - 0.2, y: b.top - 0.06, w: 0.4, h: 0.9, home: b.code });
  }
  return { out, runs };
}

let buildings = []; let live = []; let known = new Map();
/** Reads the paint again, and moves each detail towards its new place; new ones pop in, lost ones shrink away.
 *  A patch the brush has not touched keeps everything it had, so only the one being painted is worked out afresh. */
function rebuild() {
  const kept = known; known = new Map();
  buildings = patches().map((p) => {
    let turn = Math.floor(unit('turn', p.code) * 12); let sum = 0; let mix = 0;
    for (const q of p.cells) { sum += q; mix = (mix + Math.imul(q + 1, 0x9e3779b1)) | 0; if (turns.has(q)) turn += turns.get(q); }
    const mark = `${p.code}|${p.cells.length}|${sum}|${mix}|${turn}`;
    const same = kept.get(mark); if (same) { known.set(mark, same); kept.delete(mark); return same; }
    const loops = trace(p); if (!loops.length) return null;
    const outer = loops.reduce((m, l) => (areaOf(l) > areaOf(m) ? l : m)); const xs = outer.map((q) => q[0]); const ys = outer.map((q) => q[1]);
    const style = ((p.code - 1) / 4) | 0; const colour = (p.code - 1) % 4;
    const b = { code: p.code, style, colour, loops, outer, cells: p.cells, left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys), turn };
    known.set(mark, b);
    b.sort = sort(b);
    // something painted nearly round is made truly round, and everything in it is set out from its middle
    if (b.sort === 'rotunda' || (b.sort === 'oculus' && (4 * Math.PI * areaOf(outer)) / around(outer) ** 2 > 0.82)) {
      const R = Math.sqrt(areaOf(outer) / Math.PI); const mx = (b.left + b.right) / 2; const my = (b.bottom + b.top) / 2;
      const circle = Array.from({ length: 96 }, (_, k) => [mx + Math.cos((k / 96) * Math.PI * 2) * R, Math.max(0, my + Math.sin((k / 96) * Math.PI * 2) * R)]);
      b.loops = [circle, ...loops.filter((l) => l !== outer)]; b.outer = circle; Object.assign(b, { left: mx - R, right: mx + R, bottom: Math.max(0, my - R), top: my + R });
    }
    Object.assign(b, furnish(b)); return b;
  }).filter(Boolean).sort((a, b) => a.bottom - b.bottom);
  for (const gone of kept.values()) release(gone);
  const now = clock(); const free = new Set(live.filter((d) => !d.gone));
  for (const b of buildings) for (const t of b.out) {
    let best = null; let near = 0.85;
    for (const d of free) if (d.name === t.name && d.home === t.home) { const dist = Math.hypot(d.tx - t.x, d.ty - t.y) + Math.abs(d.tw - t.w); if (dist < near) { near = dist; best = d; } }
    if (best) { free.delete(best); Object.assign(best, { tx: t.x, ty: t.y, tw: t.w, th: t.h, tint: t.tint }); } else live.push({ ...t, tx: t.x, ty: t.y, tw: t.w, th: t.h, born: now + unit(t.name, t.x.toFixed(1), t.y.toFixed(1)) * 0.12 });
  }
  for (const d of free) d.gone = now;
}

// ---- drawing ----
const pathOf = (loops) => { const p = new Path2D(); for (const l of loops) { l.forEach(([x, y], i) => (i ? p.lineTo(X(x), Y(y)) : p.moveTo(X(x), Y(y)))); p.closePath(); } return p; };
/** A piece already shrunk to about the size it is shown, which is much quicker to place every frame. */
function small(name, tint, tall) {
  const high = Math.min(300, Math.ceil(tall / 24) * 24); const id = `${name}|${tint ?? ''}|${high}`; let one = kept.get(id); if (one) return one;
  const big = piece(name, tint); one = document.createElement('canvas'); one.width = Math.max(1, Math.round((big.width * high) / 300 / PIECES[name].h)); one.height = Math.max(1, Math.round((big.height * high) / 300 / PIECES[name].h));
  one.getContext('2d').drawImage(big, 0, 0, one.width, one.height); kept.set(id, one); return one;
}
const put = (name, x, y, w, h, tint) => c.drawImage(small(name, tint, (h / PIECES[name].h) * view.s * Math.min(2, view.ratio)), X(x), Y(y + h), w * view.s, h * view.s);
const line = (ax, ay, bx, by, colour, wide) => { c.strokeStyle = colour; c.lineWidth = wide * view.s; c.beginPath(); c.moveTo(X(ax), Y(ay)); c.lineTo(X(bx), Y(by)); c.stroke(); };
const rect = (x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(X(x), Y(y + h), w * view.s, h * view.s); };
const disc = (x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(X(x), Y(y), r * view.s, 0, Math.PI * 2); c.fill(); };

/** Stumps and braces under anything held up in the air, down to the street or the roof below. */
function stumps(b) {
  if (b.bottom < 0.2) return;
  const feet = []; const n = Math.max(2, Math.round((b.right - b.left) / 1.15));
  for (let i = 0; i < n; i++) {
    const x = b.left + 0.3 + ((b.right - b.left - 0.6) * i) / (n - 1);
    const heights = (loops) => loops.flatMap((l) => l.map((q, k) => [q, l[(k + 1) % l.length]]).filter(([a, e]) => (a[0] <= x) !== (e[0] <= x)).map(([a, e]) => a[1] + ((e[1] - a[1]) * (x - a[0])) / (e[0] - a[0])));
    const own = heights(b.loops); if (!own.length) continue; const top = Math.min(...own);
    const foot = Math.max(0, ...buildings.filter((o) => o !== b).flatMap((o) => heights(o.loops)).filter((y) => y < top - 0.1));
    feet.push({ x, top: top + 0.05, foot });
  }
  const timber = b.style < 2; const dark = timber ? '#5a3f2e' : '#4a5563'; const pale = timber ? '#9a7352' : '#9ba6ad';
  for (const [i, f] of feet.entries()) {
    const o = feet[i + 1];
    if (o) { const low = Math.max(f.foot, o.foot); for (let y = low; y + 0.5 < Math.min(f.top, o.top); y += 1.2) { const up = Math.min(Math.min(f.top, o.top), y + 1.2); line(f.x, y + 0.08, o.x, up - 0.08, dark, 0.05); line(o.x, y + 0.08, f.x, up - 0.08, dark, 0.05); line(f.x, up, o.x, up, dark, 0.06); } }
    line(f.x, f.foot, f.x, f.top, dark, 0.13); line(f.x - 0.025, f.foot, f.x - 0.025, f.top, pale, 0.035);
    rect(f.x - 0.13, f.foot, 0.26, 0.1, '#a9a49a');
  }
}

const walls = new Map();
/** One floor's square of wall: weatherboards, or the stand-in texture for the style. */
function wallTile(s, colour) {
  if (s.wall !== 'boards') return piece(s.wall, colour);
  let one = walls.get(colour); if (one) return one;
  one = document.createElement('canvas'); one.width = one.height = 270; const o = one.getContext('2d'); o.fillStyle = colour; o.fillRect(0, 0, 270, 270);
  for (let y = 0; y < 270; y += 30) { o.fillStyle = shade(colour, 0.8); o.fillRect(0, y, 270, 5); o.fillStyle = shade(colour, 1.1); o.fillRect(0, y + 5, 270, 3); }
  walls.set(colour, one); return one;
}

function drawBuilding(b) {
  const s = STYLES[b.style]; const wall = s.colours[b.colour]; const shape = pathOf(b.loops);
  const tile = wallTile(s, wall); const pattern = c.createPattern(tile, 'repeat'); const f = view.s / tile.width; pattern.setTransform(new DOMMatrix([f, 0, 0, f, X(0), Y(0)])); c.fillStyle = pattern; c.fill(shape, 'evenodd');
  c.save(); c.clip(shape, 'evenodd');
  const g = c.createLinearGradient(X(b.left), 0, X(b.right), 0); g.addColorStop(0, 'rgba(255, 240, 205, 0.22)'); g.addColorStop(0.5, 'rgba(255, 240, 205, 0)'); g.addColorStop(1, 'rgba(22, 28, 58, 0.3)'); c.fillStyle = g; c.fill(shape, 'evenodd');
  if (b.sort === 'rotunda' || b.sort === 'oculus') {
    const cx = (b.left + b.right) / 2; const cy = (b.top + b.bottom) / 2; const R = Math.min(b.right - b.left, b.top - b.bottom) / 2;
    const dome = c.createRadialGradient(X(cx - R * 0.4), Y(cy + R * 0.45), R * 0.1 * view.s, X(cx), Y(cy), R * 1.15 * view.s); dome.addColorStop(0, 'rgba(255, 244, 214, 0.28)'); dome.addColorStop(0.65, 'rgba(255, 244, 214, 0)'); dome.addColorStop(1, 'rgba(22, 28, 58, 0.34)'); c.fillStyle = dome; c.fill(shape, 'evenodd');
    for (const r of b.runs) if (r.kind === 'ring') for (const [k, colour, wide] of [[0.03, 'rgba(22, 28, 58, 0.25)', 0.05], [0, shade(wall, 1.28), 0.055]]) { c.strokeStyle = colour; c.lineWidth = wide * view.s; c.beginPath(); c.arc(X(r.x + k), Y(r.y - k), r.r * view.s, 0, Math.PI * 2); c.stroke(); }
  } else for (let f = Math.ceil(b.bottom + 0.3); f < b.top - 0.3; f++) for (const [a, e] of across(b.loops, f + 0.01)) { rect(a, f, e - a, 0.04, shade(wall, 1.2)); rect(a, f - 0.028, e - a, 0.028, 'rgba(22, 28, 58, 0.22)'); }

  // the roof follows the painted line, each run of it drawn in one go
  for (const loop of b.loops) {
    const hole = loop !== b.outer; const facing = loop.map((a, i) => {
      const e = loop[(i + 1) % loop.length]; const mx = (a[0] + e[0]) / 2; const my = (a[1] + e[1]) / 2; const len = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; let nx = (e[1] - a[1]) / len; let ny = -(e[0] - a[0]) / len;
      if (across(b.loops, my + ny * 0.03).some(([p, q]) => mx + nx * 0.03 > p && mx + nx * 0.03 < q)) { nx = -nx; ny = -ny; }
      return my < 0.04 ? null : ny > 0.4 ? 'top' : ny < -0.5 ? 'under' : nx > 0 ? 'right' : 'left';
    });
    const begin = Math.max(0, facing.findIndex((f, i) => f !== facing.at(i - 1))); const runs = [];
    for (let k = 0; k < loop.length; k++) { const i = (begin + k) % loop.length; if (!runs.length || runs.at(-1).f !== facing[i]) runs.push({ f: facing[i], line: [loop[i]] }); runs.at(-1).line.push(loop[(i + 1) % loop.length]); }
    c.lineJoin = 'round'; c.lineCap = 'butt';
    const run = (pts, colour, wide, dash = []) => { c.setLineDash(dash.map((d) => d * view.s)); c.strokeStyle = colour; c.lineWidth = wide * view.s; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); c.setLineDash([]); };
    for (const r of runs) {
      if (hole && r.f) { run(r.line, 'rgba(22, 28, 58, 0.4)', 0.3); run(r.line, shade(wall, 1.3), 0.17); run(r.line, shade(wall, 0.8), 0.025); continue; }
      if (r.f === 'right') run(r.line, 'rgba(22, 28, 58, 0.34)', 0.17);
      if (r.f === 'left') run(r.line, shade(wall, 1.32), 0.1);
      if (r.f === 'under') { run(r.line, '#33303e', 0.28); run(r.line, shade(wall, 1.1), 0.06); }
    }
    // (little scraps of roof are left off)
    if (!hole) for (const r of runs) if (r.f === 'top' && around(r.line) / 2 > 0.4) {
      if (s.roof === 'tin') { const roof = s.roofs[b.colour]; run(r.line, 'rgba(22, 28, 58, 0.35)', 0.82); run(r.line, roof, 0.7); run(r.line, shade(roof, 1.35), 0.7, [0.035, 0.1]); run(r.line, shade(roof, 0.7), 0.7, [0.018, 0.117]); run(r.line, shade(roof, 1.5), 0.1); }
      else if (s.roof === 'parapet') { run(r.line, 'rgba(22, 28, 58, 0.3)', 0.6); run(r.line, shade(wall, 0.9), 0.48); run(r.line, '#e6d9bb', 0.36, [0.09, 0.11]); run(r.line, shade(wall, 0.92), 0.22); run(r.line, '#eadfc4', 0.13); }
      else if (s.roof === 'bands') { run(r.line, 'rgba(22, 28, 58, 0.25)', 0.66); run(r.line, shade(wall, 1.22), 0.54); run(r.line, '#5f8f88', 0.34); run(r.line, shade(wall, 1.22), 0.24); run(r.line, '#fff3d6', 0.08); }
      else { run(r.line, 'rgba(22, 28, 58, 0.3)', 0.4); run(r.line, '#5d6b7a', 0.28); run(r.line, '#e3e9ea', 0.09); }
    }
  }
  c.restore();
  c.strokeStyle = shade(wall, 0.5); c.lineWidth = Math.max(1, view.s * 0.022); c.stroke(shape);
}

function drawRun(b, r) {
  const roof = STYLES[b.style].roofs?.[b.colour] ?? '#6f4a52';
  if (r.kind === 'rail') for (let x = r.a; x < r.b - 0.05; x += 1) { const w = Math.min(1, r.b - x); const p = piece(b.style === 0 ? 'balc-lace' : 'balc-steel'); c.drawImage(p, 0, 0, p.width * w, p.height, X(x), Y(r.y + 0.39), w * view.s, 0.43 * view.s); }
  if (r.kind === 'verandah') {
    rect(r.a, 0.56, r.b - r.a, 0.2, 'rgba(22, 28, 58, 0.3)');
    // a bullnose roof of corrugated iron on turned posts
    c.fillStyle = roof; c.beginPath(); c.moveTo(X(r.a + 0.14), Y(1.04)); c.lineTo(X(r.b - 0.14), Y(1.04)); c.quadraticCurveTo(X(r.b + 0.1), Y(0.98), X(r.b + 0.06), Y(0.74)); c.lineTo(X(r.a - 0.06), Y(0.74)); c.quadraticCurveTo(X(r.a - 0.1), Y(0.98), X(r.a + 0.14), Y(1.04)); c.fill();
    c.beginPath(); for (let x = r.a + 0.1; x < r.b - 0.05; x += 0.13) { c.moveTo(X(x), Y(0.76)); c.lineTo(X(x), Y(1.02)); } c.strokeStyle = shade(roof, 1.32); c.lineWidth = 0.028 * view.s; c.stroke();
    rect(r.a - 0.06, 0.72, r.b - r.a + 0.12, 0.05, '#efe6cf');
    const n = Math.max(1, Math.round((r.b - r.a) / 1.1));
    for (let i = 0; i <= n; i++) { const x = r.a + 0.04 + ((r.b - r.a - 0.08) * i) / n; line(x, 0, x, 0.73, '#2b3340', 0.07); line(x - 0.014, 0, x - 0.014, 0.73, '#8f9ca6', 0.018); if (i < n) { c.strokeStyle = '#efe6cf'; c.lineWidth = 0.03 * view.s; c.beginPath(); c.moveTo(X(x), Y(0.54)); c.quadraticCurveTo(X(x + 0.04), Y(0.7), X(x + 0.24), Y(0.72)); c.stroke(); } }
  }
}

function drawDetail(d, now) {
  let k = null;
  if (d.gone) k = popOut(now - d.gone); else k = popIn(now - d.born);
  if (!k) return;
  const w = d.w * k.scale; const h = d.h * k.scale; const x = d.x + (d.w - w) / 2; const y = d.y + (d.h - h) * 0.4;
  c.globalAlpha = k.alpha;
  if (d.name === 'finial') { const mx = x + w / 2; line(mx, y, mx, y + h * 0.8, '#3a4450', 0.07 * k.scale); disc(mx, y + h * 0.22, 0.14 * k.scale, '#c9a45c'); disc(mx - 0.04, y + h * 0.22 + 0.04, 0.05 * k.scale, '#f2dca0'); disc(mx, y + h * 0.55, 0.075 * k.scale, '#c9a45c'); disc(mx, y + h * 0.86, 0.05 * k.scale, '#c9a45c'); } else put(d.name, x, y, w, h, d.tint);
  c.globalAlpha = 1;
}

// ---- each building's own pictures: its walls and roof, and each thing that runs in front of them ----
const pictures = new Map();
function release(b) { const had = pictures.get(b); if (had) for (const one of [had.body, ...had.front]) one.at.width = 0; pictures.delete(b); }
/** Paints a part of a building on a canvas of its own, k pixels to a screen point, using the same drawing as the screen. */
function layer(k, x0, y0, x1, y1, draw) {
  const one = document.createElement('canvas'); one.width = Math.ceil((x1 - x0) * view.s * k); one.height = Math.ceil((y1 - y0) * view.s * k);
  const was = view; c = one.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); view = { ...was, left: -x0 * was.s, ground: y1 * was.s };
  draw(); view = was; c = screen; return { at: one, x: x0, y: y1, k };
}
const show = (one) => c.drawImage(one.at, X(one.x), Y(one.y), one.at.width / one.k, one.at.height / one.k);
/** While the brush is down a changing building is painted coarser, and it is sharpened when the brush lifts. */
function picturesOf(b) {
  const full = Math.min(2, view.ratio); const had = pictures.get(b);
  if (had && (stroke || had.k === full)) return had;
  release(b); const k = stroke ? 1 : full;
  const made = {
    k,
    body: layer(k, b.left - 0.5, Math.max(-0.1, b.bottom - 0.4), b.right + 0.5, b.top + 0.6, () => drawBuilding(b)),
    front: b.runs.filter((r) => r.kind !== 'ring').map((r) => (r.kind === 'verandah' ? layer(k, r.a - 0.15, -0.05, r.b + 0.15, 1.1, () => drawRun(b, r)) : layer(k, r.a - 0.05, r.y - 0.08, r.b + 0.05, r.y + 0.46, () => drawRun(b, r)))),
  };
  pictures.set(b, made); return made;
}

let stroke = null; let dirty = true; let queued = false; let due = 0; let heavy = 0;
function request() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
function frame() {
  queued = false; const now = clock(); const began = performance.now();
  // working out a very big building can take a while, so then it is done less often and the brush stays quick
  if (heavy) { due = began + Math.min(240, Math.max(0, began - heavy - 20) * 1.5); heavy = 0; }
  if (dirty && (!stroke || began >= due)) { rebuild(); dirty = false; heavy = began; }
  c.setTransform(view.ratio, 0, 0, view.ratio, 0, 0); c.clearRect(0, 0, view.w, view.h);
  for (const b of buildings) stumps(b);
  for (const b of buildings) show(picturesOf(b).body);
  for (const d of live) drawDetail(d, now);
  for (const b of buildings) for (const one of picturesOf(b).front) show(one);
  let moving = false;
  for (const d of live) { for (const [a, t] of [['x', 'tx'], ['y', 'ty'], ['w', 'tw'], ['h', 'th']]) { if (Math.abs(d[t] - d[a]) > 0.004) { d[a] += (d[t] - d[a]) * 0.26; moving = true; } else d[a] = d[t]; } if (d.gone ? now - d.gone < 0.26 : now - d.born < 0.5) moving = true; }
  live = live.filter((d) => !d.gone || now - d.gone < 0.26);
  c.fillStyle = '#c4b6a0'; c.fillRect(0, view.ground, view.w, view.s * 0.4); c.fillStyle = '#e4dac2'; c.fillRect(0, view.ground + view.s * 0.4, view.w, view.s * 0.06); c.fillStyle = '#3a3946'; c.fillRect(0, view.ground + view.s * 0.46, view.w, view.h);
  if (stroke) { const [x, y] = stroke.at(-1); c.strokeStyle = ui.erase ? '#c0392b' : '#fff3cf'; c.lineWidth = 2.5; c.beginPath(); if (ui.brush === 'round' || ui.erase) c.arc(X(x), Y(y), ui.size * (ui.erase ? 0.8 : 1) * view.s, 0, Math.PI * 2); else c.rect(X(x - ui.size * 0.9), Y(y + ui.size * 0.9), ui.size * 1.8 * view.s, ui.size * 1.8 * view.s); c.stroke(); }
  document.querySelector('.hint').hidden = buildings.length > 0 || !!stroke;
  if (moving || stroke || dirty) request();
}

// ---- finger, Pencil or mouse ----
const at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - view.left) / view.s, Math.max(0, (view.ground - (e.clientY - r.top)) / view.s)]; };
let pointer = null; let before = null; let moved = 0;
const code = () => (ui.erase ? 0 : codeOf(ui.style, ui.colour));
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (pointer !== null) return; pointer = e.pointerId; try { canvas.setPointerCapture(pointer); } catch { /* gone */ } stroke = [at(e)]; before = paint.slice(); moved = 0; request(); });
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== pointer) return;
  const q = at(e); const last = stroke.at(-1); moved += Math.hypot(q[0] - last[0], q[1] - last[1]); stroke.push(q);
  if (moved > 0.2) { if (stroke.length > 1 && moved - Math.hypot(q[0] - last[0], q[1] - last[1]) <= 0.2) for (let i = 1; i < stroke.length; i++) along(stroke[i - 1], stroke[i], code()); else along(last, q, code()); dirty = true; }
  request();
});
const up = (e) => {
  if (e.pointerId !== pointer) return; pointer = null; const pts = stroke; stroke = null;
  if (moved <= 0.2) {
    const [x, y] = pts[0]; const q = Math.min(NY - 1, Math.floor(y / CELL)) * NX + Math.max(0, Math.min(NX - 1, Math.floor(x / CELL)));
    // a tap changes the building under it; on empty sky it dabs on a little more
    if (paint[q] && !ui.erase) turns.set(q, (turns.get(q) ?? 0) + 1); else stamp(x, y, code());
  } else {
    const gap = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]);
    if (moved > 5 && gap < Math.max(1, ui.size * 1.6) && areaOf(pts) > ui.size ** 2 * 5) fillLoop(pts, code());
  }
  if (paint.some((v, i) => v !== before[i])) { undo.push(before); if (undo.length > 60) undo.shift(); }
  dirty = true; request();
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
for (const name of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(name, (e) => e.preventDefault(), { passive: false });

// ---- buttons ----
const $ = (q) => [...document.querySelectorAll(q)];
function press() {
  for (const b of $('[data-style]')) b.setAttribute('aria-pressed', +b.dataset.style === ui.style && !ui.erase);
  for (const [i, b] of $('[data-colour]').entries()) { b.style.background = STYLES[ui.style].colours[i]; b.setAttribute('aria-pressed', i === ui.colour && !ui.erase); }
  for (const b of $('[data-brush]')) b.setAttribute('aria-pressed', b.dataset.brush === ui.brush);
  for (const b of $('[data-size]')) b.setAttribute('aria-pressed', +b.dataset.size === ui.size);
  document.getElementById('erase').setAttribute('aria-pressed', ui.erase);
}
for (const b of $('[data-style]')) b.onclick = () => { ui.style = +b.dataset.style; ui.erase = false; press(); };
for (const b of $('[data-colour]')) b.onclick = () => { ui.colour = +b.dataset.colour; ui.erase = false; press(); };
for (const b of $('[data-brush]')) b.onclick = () => { ui.brush = b.dataset.brush; ui.erase = false; press(); };
for (const b of $('[data-size]')) b.onclick = () => { ui.size = +b.dataset.size; press(); };
document.getElementById('erase').onclick = () => { ui.erase = !ui.erase; press(); };
document.getElementById('undo').onclick = () => { const was = undo.pop(); if (was) { paint.set(was); dirty = true; request(); } };
document.getElementById('clear').onclick = () => { undo.push(paint.slice()); paint.fill(0); turns.clear(); dirty = true; request(); };
new ResizeObserver(() => {
  const w = canvas.clientWidth; const h = canvas.clientHeight; const ratio = Math.min(3, window.devicePixelRatio || 1);
  const s = Math.max(30, Math.min(w / WIDE, h / 11)); view = { w, h, s, ground: h - s * 0.95, left: (w - s * WIDE) / 2, ratio }; canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); canvas.style.background = `linear-gradient(#5f87a8 0px, #a4c2c8 ${view.ground * 0.62}px, #f0d8ae ${view.ground}px)`; for (const b of [...pictures.keys()]) release(b); request();
}).observe(canvas);
press();
window.__paint = { buildings: () => buildings.map((b) => ({ sort: b.sort, style: b.style, details: b.out.length })), busy: () => queued };

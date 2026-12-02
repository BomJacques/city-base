// Paints a drawn building: any outline, made into architecture. Shared by the Pen and Shape play modes and the pen test.
// World units are floors, y up from the street. A building is { style, colour, design, round, parts: [outline, ...] }.
import { PIECES } from '../core/pieces.js';
import { paintPiece } from './standin.js';
import { dist, lengthOf, box, across, inPart, heights, roofBelow, signedArea } from '../core/shapes.js';
import { paintSketched } from './sketched.js';
import { paintPainted } from './paintedhouse.js';

export const DRAWN_STYLES = [
  { name: 'Timber', wall: 'boards', roof: 'tin', colours: ['#e6d9b5', '#a8bfa8', '#9fb9c6', '#d99a86'], roofs: ['#9a4a3c', '#8f9a9e', '#4d6f66', '#9a4a3c'], windows: ['win-french', 'win-shutter', 'win-sash'], door: 'gnd-door', shop: 'gnd-shop-split' },
  { name: 'Brick', wall: 'wall-brick', roof: 'parapet', colours: ['#b4674c', '#c49058', '#d9c8a2', '#9d5549'], windows: ['win-sash', 'win-arch', 'win-tall'], door: 'gnd-door', shop: 'gnd-shop' },
  { name: 'Render', wall: 'wall-render', roof: 'bands', colours: ['#e3cfa4', '#d9a08c', '#a9c4b6', '#c9b6cf'], windows: ['win-small', 'win-louvre', 'win-awning', 'win-slider'], door: 'gnd-flat-door', shop: 'gnd-flat-window' },
  { name: 'Glass', wall: 'wall-office', roof: 'metal', colours: ['#8697a1', '#a9a699', '#c3ad8a', '#8f8296'], windows: ['win-curtain', 'win-fins', 'win-grid'], door: 'gnd-office-door', shop: 'gnd-lobby' },
];
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `#${[16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))).toString(16).padStart(2, '0')).join('')}`; };

// ---- pieces and wall textures, made once for each size ----
const made = new Map();
export function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
function remember(id, make) { let v = made.get(id); if (!v) { v = make(); made.set(id, v); if (made.size > 260) made.delete(made.keys().next().value); } return v; }
function piece(name, px) {
  const size = Math.max(16, Math.min(384, Math.ceil(px / 24) * 24));
  return remember(`p|${name}|${size}`, () => { const p = PIECES[name]; const one = canvasOf(Math.round(p.w * size), Math.round(p.h * size)); const o = one.getContext('2d'); o.scale(one.width / p.w, one.height / p.h); paintPiece(o, name); return one; });
}
/** One floor's square of wall. */
function wallTile(style, colour, k) {
  const size = Math.max(16, Math.min(320, Math.round(k / 16) * 16));
  return remember(`w|${style}|${colour}|${size}`, () => {
    const s = DRAWN_STYLES[style]; const tint = s.colours[colour]; const one = canvasOf(size, size); const o = one.getContext('2d');
    o.fillStyle = tint; o.fillRect(0, 0, size, size);
    if (s.wall === 'boards') for (let i = 0; i < 9; i++) { o.fillStyle = shade(tint, 0.8); o.fillRect(0, (i * size) / 9, size, Math.max(1, size * 0.018)); o.fillStyle = shade(tint, 1.1); o.fillRect(0, (i * size) / 9 + size * 0.018, size, Math.max(1, size * 0.012)); }
    else { const art = canvasOf(size, size); const a = art.getContext('2d'); a.scale(size, size); paintPiece(a, s.wall); o.globalCompositeOperation = 'multiply'; o.drawImage(art, 0, 0); }
    return one;
  });
}

// ---- what a building is made into ----
const planned = new WeakMap();
/** Its box, its sort, the details in it and whatever runs along it. */
export function plan(b) {
  const had = planned.get(b); if (had) return had;
  if (b.family === 'sketch' || b.family === 'paint') { const q = box(b.parts.flat()); const flat = { ...q, w: q.x1 - q.x0, h: q.y1 - q.y0, sort: 'sketch', details: [], runs: [] }; planned.set(b, flat); return flat; }
  const s = DRAWN_STYLES[b.style]; const q = box(b.parts.flat()); const w = q.x1 - q.x0; const h = q.y1 - q.y0;
  const sort = b.round && b.parts.length === 1 ? (w < 1.9 ? 'oculus' : 'rotunda') : h / w > 2.1 ? 'tower' : w / h > 1.55 ? 'long' : 'house';
  const details = []; const runs = []; const parts = b.parts;
  const add = (name, x, y, dw = PIECES[name].w, dh = PIECES[name].h) => details.push({ name, x, y, w: dw, h: dh });
  const oculus = (x, y, d) => { const size = d / 0.46; add('win-round', x - size / 2, y - size * 0.56, size, size); };
  const cx = (q.x0 + q.x1) / 2; const design = b.design;
  const main = s.windows[design % s.windows.length]; const other = s.windows[(design + 1) % s.windows.length];
  const room = (f, lo = 0.2, hi = 0.82) => [lo, 0.5, hi].map((k) => across(parts, f + k)).reduce((A, B) => A.flatMap(([a, e]) => B.map(([m, n]) => [Math.max(a, m), Math.min(e, n)]).filter(([m, n]) => n > m)));
  if (sort === 'oculus') oculus(cx, (q.y0 + q.y1) / 2, Math.min(w, h) * 0.5);
  else if (sort === 'rotunda') {
    const cy = (q.y0 + q.y1) / 2; const R = w / 2;
    oculus(cx, cy, Math.min(1.9, R * 0.62));
    for (const [at, every, d] of [[0.65, 1.05, 0.5], [0.83, 1.1, 0.34]]) {
      const r = R * at; if (r < 1.2 || (at > 0.7 && R < 3)) continue;
      const n = Math.floor((Math.PI * 2 * r) / every);
      for (let k = 0; k < n; k++) { const a = Math.PI / 2 + (k * Math.PI * 2) / n; const x = cx + Math.cos(a) * r; const y = cy + Math.sin(a) * r; if (q.y0 < 0.2 && y < 1.2) continue; oculus(x, y, d); }
      runs.push({ kind: 'ring', x: cx, y: cy, r: r + d * 0.75 });
    }
    if (q.y0 < 0.2) { add(s.door, cx - 0.5, 0); if (R > 2.2) { add(s.shop, cx - 1.65, 0); add(s.shop, cx + 0.65, 0); } }
    details.push({ name: 'finial', x: cx - 0.2, y: q.y1 - 0.06, w: 0.4, h: 0.9 });
  } else {
    const big = w > 5.5 && h > 4.2;
    // floors count from the foot of the building, so that one standing on a roof has its own
    const lift = q.y0 < 0.2 ? 0 : q.y0 - Math.floor(q.y0) > 0.15 ? q.y0 - Math.floor(q.y0) : 0;
    for (let f = Math.floor(q.y0 - lift + 0.05) + lift; f < q.y1; f++) {
      const highest = !room(f + 1).length; const ground = f < 0.2;
      for (const [a, e] of room(f)) {
        const wide = e - a - 0.14; if (wide < 0.6) continue;
        const n = Math.min(sort === 'tower' ? 2 : 60, Math.max(1, Math.floor((wide + 0.2) / (b.style === 3 ? 0.98 : 1.1)))); const bay = wide / n; const mid = (n - 1) >> 1;
        for (let i = 0; i < n; i++) {
          const size = Math.max(0.76, Math.min(b.style === 3 ? 1.2 : 1.08, bay)); const x = a + 0.07 + bay * i + (bay - size) / 2;
          if (ground) add(i === mid ? s.door : s.shop, x, 0, size, 1);
          else if (big && i === mid) { if (Math.round(f) % 2) oculus(x + size / 2, f + 0.52, Math.round(f) % 4 === 1 ? 0.62 : 0.4); }
          else if (big && n >= 5 && Math.abs(i - mid) === 1) continue;
          else if (n >= 3 && i === mid && design % 4 === 2) oculus(x + size / 2, f + 0.52, 0.5);
          else if (n >= 4 && design % 4 === 3 && (i === 0 || i === n - 1)) continue;
          else add(highest && b.style !== 3 ? (b.style === 0 ? main : 'win-arch') : (sort === 'tower' && Math.round(f) % 3 === 0 ? other : main), x, f, size, 1);
        }
        if (!ground && (b.style === 0 ? h < 3.6 || Math.round(f) % 3 === 1 : sort === 'tower' && Math.round(f) % 3 === 0)) runs.push({ kind: 'rail', a: a - 0.1, b: e + 0.1, y: f });
        if (ground && (b.style === 0 || b.style === 1) && sort !== 'tower') runs.push({ kind: 'verandah', a: a - 0.12, b: e + 0.12 });
      }
      if (!ground && !room(f).some(([a, e]) => e - a >= 0.74)) for (const [a, e] of room(f, 0.28, 0.66)) if (e - a > 0.5) oculus((a + e) / 2, f + 0.47, 0.36);
    }
    if (sort === 'tower' || (b.style === 2 && sort === 'house')) {
      const flat = across(parts, q.y1 - 0.12).reduce((m, [a, e]) => m + e - a, 0);
      if (flat < w * 0.7) { const high = b.parts.flat().reduce((m, p) => (p[1] > m[1] ? p : m)); details.push({ name: 'finial', x: (flat > 0 ? cx : high[0]) - 0.2, y: q.y1 - 0.06, w: 0.4, h: 0.9 }); }
    }
  }
  const out = { ...q, w, h, sort, details, runs }; planned.set(b, out); return out;
}

// ---- painting one building ----
/** Paints a building into a context, k pixels to a floor, with the world point (ox, oy) at its top left. note, if
 *  given, is told where each window and front goes. */
export function paintBuilding(c, b, k, ox, oy, others, stumps = true, note = null) {
  if (b.family === 'sketch') return paintSketched(c, b, k, ox, oy, others, stumps, note);
  if (b.family === 'paint') return paintPainted(c, b, k, ox, oy, note);
  const s = DRAWN_STYLES[b.style]; const wall = s.colours[b.colour]; const p = plan(b);
  const X = (x) => (x - ox) * k; const Y = (y) => (oy - y) * k;
  const rect = (x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(X(x), Y(y + h), w * k, h * k); };
  const line = (ax, ay, bx, by, colour, wide) => { c.strokeStyle = colour; c.lineWidth = wide * k; c.beginPath(); c.moveTo(X(ax), Y(ay)); c.lineTo(X(bx), Y(by)); c.stroke(); };
  const disc = (x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(X(x), Y(y), r * k, 0, Math.PI * 2); c.fill(); };
  const trace = (pts, close) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); if (close) c.closePath(); };

  // stumps under anything held up in the air
  if (p.y0 > 0.2 && stumps) {
    const timber = b.style < 2; const dark = timber ? '#5a3f2e' : '#4a5563'; const pale = timber ? '#9a7352' : '#9ba6ad';
    const n = Math.max(2, Math.round(p.w / 1.2)); const feet = [];
    for (let i = 0; i < n; i++) { const x = p.x0 + 0.3 + ((p.w - 0.6) * i) / (n - 1); const own = heights(b.parts, x); if (!own.length) continue; const top = Math.min(...own); const foot = roofBelow(others, x, top - 0.05); if (top - foot > 0.1) feet.push({ x, top: top + 0.05, foot }); }
    for (const [i, f] of feet.entries()) {
      const o = feet[i + 1];
      if (o) { const low = Math.max(f.foot, o.foot); const high = Math.min(f.top, o.top); for (let y = low; y + 0.5 < high; y += 1.2) { const up = Math.min(high, y + 1.2); line(f.x, y + 0.08, o.x, up - 0.08, dark, 0.05); line(o.x, y + 0.08, f.x, up - 0.08, dark, 0.05); line(f.x, up, o.x, up, dark, 0.06); } }
      line(f.x, f.foot, f.x, f.top, dark, 0.13); line(f.x - 0.025, f.foot, f.x - 0.025, f.top, pale, 0.035); rect(f.x - 0.13, f.foot, 0.26, 0.1, '#a9a49a');
    }
  }

  c.save(); c.beginPath(); for (const part of b.parts) { part.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.closePath(); } c.clip('nonzero');
  const tile = wallTile(b.style, b.colour, k); const pattern = c.createPattern(tile, 'repeat'); const f = k / tile.width;
  pattern.setTransform(new DOMMatrix([f, 0, 0, f, X(0), Y(p.y0)])); c.fillStyle = pattern; c.fillRect(X(p.x0), Y(p.y1), p.w * k, p.h * k);
  const g = c.createLinearGradient(X(p.x0), 0, X(p.x1), 0); g.addColorStop(0, 'rgba(255, 240, 205, 0.22)'); g.addColorStop(0.5, 'rgba(255, 240, 205, 0)'); g.addColorStop(1, 'rgba(22, 28, 58, 0.3)'); c.fillStyle = g; c.fillRect(X(p.x0), Y(p.y1), p.w * k, p.h * k);
  if (p.sort === 'rotunda' || p.sort === 'oculus') {
    const mx = (p.x0 + p.x1) / 2; const my = (p.y0 + p.y1) / 2; const R = p.w / 2;
    const dome = c.createRadialGradient(X(mx - R * 0.4), Y(my + R * 0.45), R * 0.1 * k, X(mx), Y(my), R * 1.15 * k); dome.addColorStop(0, 'rgba(255, 244, 214, 0.28)'); dome.addColorStop(0.65, 'rgba(255, 244, 214, 0)'); dome.addColorStop(1, 'rgba(22, 28, 58, 0.34)'); c.fillStyle = dome; c.fillRect(X(p.x0), Y(p.y1), p.w * k, p.h * k);
    for (const r of p.runs) if (r.kind === 'ring') for (const [d, colour, wide] of [[0.03, 'rgba(22, 28, 58, 0.25)', 0.05], [0, shade(wall, 1.28), 0.055]]) { c.strokeStyle = colour; c.lineWidth = wide * k; c.beginPath(); c.arc(X(r.x + d), Y(r.y - d), r.r * k, 0, Math.PI * 2); c.stroke(); }
  } else for (let y = p.y0 + 1; y < p.y1 - 0.3; y++) for (const [a, e] of across(b.parts, y + 0.01)) { rect(a, y, e - a, 0.04, shade(wall, 1.2)); rect(a, y - 0.028, e - a, 0.028, 'rgba(22, 28, 58, 0.22)'); }

  // the roof and edges follow the drawn line, leaving out whatever is hidden inside another part
  const seen = []; const circular = p.sort === 'rotunda' || p.sort === 'oculus';
  // a circle has one rim all the way round, and a cap that thins away to either side
  if (circular) {
    const mx = (p.x0 + p.x1) / 2; const my = (p.y0 + p.y1) / 2; const R = p.w / 2; const roof = s.roofs?.[b.colour] ?? (b.style === 3 ? '#5d6b7a' : b.style === 2 ? '#5f8f88' : '#7a4a45');
    const rim = (r, colour, wide) => { c.strokeStyle = colour; c.lineWidth = wide * k; c.beginPath(); c.arc(X(mx), Y(my), r * k, 0, Math.PI * 2); c.stroke(); };
    rim(R - 0.06, shade(wall, 1.2), 0.16); rim(R - 0.16, 'rgba(22, 28, 58, 0.2)', 0.05);
    const deep = Math.min(0.62, R * 0.34);
    const cap = (drop, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(X(mx), Y(my), R * k, -Math.PI * 0.93, -Math.PI * 0.07); c.quadraticCurveTo(X(mx), Y(my + (R - drop) * 2 - R * Math.sin(Math.PI * 0.07)), X(mx - R * Math.cos(Math.PI * 0.07)), Y(my + R * Math.sin(Math.PI * 0.07))); c.fill(); };
    cap(deep + 0.1, 'rgba(22, 28, 58, 0.28)'); cap(deep, shade(wall, 1.28)); cap(deep - 0.09, roof);
    c.save(); c.setLineDash([0.04 * k, 0.16 * k]); c.strokeStyle = shade(roof, 1.35); c.lineWidth = deep * 0.9 * k; c.beginPath(); c.arc(X(mx), Y(my), (R - deep * 0.36) * k, -Math.PI * 0.78, -Math.PI * 0.22); c.stroke(); c.restore();
  }
  for (const outline of circular ? [] : b.parts) {
    // each side is cut into short lengths, so that only the length actually covered by another part is hidden
    const part = outline.flatMap((a, i) => { const e = outline[(i + 1) % outline.length]; const n = Math.max(1, Math.ceil(dist(a, e) / 0.2)); return Array.from({ length: n }, (_, j) => [a[0] + ((e[0] - a[0]) * j) / n, a[1] + ((e[1] - a[1]) * j) / n]); });
    const turn = signedArea(part) > 0 ? 1 : -1; const rest = b.parts.filter((o) => o !== outline);
    const facing = part.map((a, i) => {
      const e = part[(i + 1) % part.length]; const len = dist(a, e); if (len < 1e-4) return null;
      const nx = ((e[1] - a[1]) / len) * turn; const ny = (-(e[0] - a[0]) / len) * turn; const mx = (a[0] + e[0]) / 2; const my = (a[1] + e[1]) / 2;
      if (my < 0.04 || rest.some((o) => inPart(o, mx + nx * 0.06, my + ny * 0.06) || inPart(o, mx - nx * 0.02 + nx * 0.03, my + ny * 0.01))) return null;
      return ny > 0.4 ? 'top' : ny < -0.5 ? 'under' : nx > 0 ? 'right' : 'left';
    });
    const begin = Math.max(0, facing.findIndex((v, i) => v !== facing.at(i - 1))); let run = null;
    for (let j = 0; j < part.length; j++) { const i = (begin + j) % part.length; if (!run || run.f !== facing[i]) { run = { f: facing[i], pts: [part[i]] }; if (facing[i]) seen.push(run); } run.pts.push(part[(i + 1) % part.length]); }
  }
  c.lineJoin = 'round'; c.lineCap = 'butt';
  const run = (pts, colour, wide, dash) => { if (dash) c.setLineDash(dash.map((d) => d * k)); c.strokeStyle = colour; c.lineWidth = wide * k; trace(pts); c.stroke(); if (dash) c.setLineDash([]); };
  for (const r of seen) {
    if (r.f === 'right') run(r.pts, 'rgba(22, 28, 58, 0.34)', 0.17);
    if (r.f === 'left') run(r.pts, shade(wall, 1.32), 0.1);
    if (r.f === 'under') { run(r.pts, '#33303e', 0.28); run(r.pts, shade(wall, 1.1), 0.06); }
  }
  // a level timber top gets a pitched roof standing on it (painted after the walls), not a band across the top floor
  const pitched = [];
  for (const r of seen) if (r.f === 'top' && lengthOf(r.pts) > 0.4) {
    const q = box(r.pts);
    if (s.roof === 'tin' && q.y1 - q.y0 < 0.08 && q.x1 - q.x0 > 0.6) pitched.push(q);
    else if (s.roof === 'tin') { const roof = s.roofs[b.colour]; run(r.pts, 'rgba(22, 28, 58, 0.35)', 0.82); run(r.pts, roof, 0.7); run(r.pts, shade(roof, 1.35), 0.7, [0.035, 0.1]); run(r.pts, shade(roof, 0.7), 0.7, [0.018, 0.117]); run(r.pts, shade(roof, 1.5), 0.1); }
    else if (s.roof === 'parapet') { run(r.pts, 'rgba(22, 28, 58, 0.3)', 0.6); run(r.pts, shade(wall, 0.9), 0.48); run(r.pts, '#e6d9bb', 0.36, [0.09, 0.11]); run(r.pts, shade(wall, 0.92), 0.22); run(r.pts, '#eadfc4', 0.13); }
    else if (s.roof === 'bands') { run(r.pts, 'rgba(22, 28, 58, 0.25)', 0.66); run(r.pts, shade(wall, 1.22), 0.54); run(r.pts, '#5f8f88', 0.34); run(r.pts, shade(wall, 1.22), 0.24); run(r.pts, '#fff3d6', 0.08); }
    else { run(r.pts, 'rgba(22, 28, 58, 0.3)', 0.4); run(r.pts, '#5d6b7a', 0.28); run(r.pts, '#e3e9ea', 0.09); }
  }
  c.restore();
  c.strokeStyle = shade(wall, 0.5); c.lineWidth = Math.max(1, k * 0.022); for (const r of seen) { trace(r.pts); c.stroke(); }
  if (circular) for (const part of b.parts) { trace(part, true); c.stroke(); }
  for (const q of pitched) {
    // a hip or a gable, changing as the building is tapped
    const roof = s.roofs[b.colour]; const w = q.x1 - q.x0; const y = q.y1; const gable = w < 3.4 && b.design % 2 === 1;
    const rise = gable ? Math.min(0.98, w * 0.36) : Math.min(0.58, w * 0.3); const mx = (q.x0 + q.x1) / 2; const lean = Math.min(0.5, w * 0.24);
    const shape = gable ? [[q.x0 - 0.14, y - 0.03], [mx, y + rise], [q.x1 + 0.14, y - 0.03]] : [[q.x0 - 0.14, y - 0.03], [q.x0 + lean, y + rise], [q.x1 - lean, y + rise], [q.x1 + 0.14, y - 0.03]];
    c.save(); trace(shape, true); c.fillStyle = roof; c.fill(); c.clip();
    c.beginPath(); for (let x = q.x0 - 0.1; x < q.x1 + 0.1; x += 0.13) { c.moveTo(X(x), Y(y)); c.lineTo(X(x), Y(y + rise)); } c.strokeStyle = shade(roof, 1.32); c.lineWidth = 0.028 * k; c.stroke();
    const dusk = c.createLinearGradient(X(q.x0), 0, X(q.x1), 0); dusk.addColorStop(0, 'rgba(255, 240, 205, 0.18)'); dusk.addColorStop(1, 'rgba(22, 28, 58, 0.32)'); c.fillStyle = dusk; c.fillRect(X(q.x0 - 0.2), Y(y + rise), (w + 0.4) * k, (rise + 0.1) * k);
    c.restore();
    if (gable) {
      const inner = [[q.x0 + 0.08, y + 0.04], [mx, y + rise - 0.16], [q.x1 - 0.08, y + 0.04]];
      trace(inner, true); c.fillStyle = shade(wall, 1.04); c.fill(); c.strokeStyle = '#efe6cf'; c.lineWidth = 0.055 * k; c.stroke();
      if (rise > 0.6) { disc(mx, y + rise * 0.36, 0.15, '#efe6cf'); disc(mx, y + rise * 0.36, 0.1, '#35506a'); line(mx - 0.1, y + rise * 0.36, mx + 0.1, y + rise * 0.36, '#efe6cf', 0.025); line(mx, y + rise * 0.36 - 0.1, mx, y + rise * 0.36 + 0.1, '#efe6cf', 0.025); }
    } else line(q.x0 + lean, y + rise, q.x1 - lean, y + rise, shade(roof, 1.45), 0.07);
    c.strokeStyle = shade(roof, 0.55); c.lineWidth = Math.max(1, k * 0.022); trace(shape); c.stroke();
    rect(q.x0 - 0.16, y - 0.07, w + 0.32, 0.07, '#efe6cf');
  }

  for (const d of p.details) {
    if (d.name === 'finial') { const mx = d.x + d.w / 2; line(mx, d.y, mx, d.y + d.h * 0.8, '#3a4450', 0.07); disc(mx, d.y + d.h * 0.22, 0.14, '#c9a45c'); disc(mx - 0.04, d.y + d.h * 0.22 + 0.04, 0.05, '#f2dca0'); disc(mx, d.y + d.h * 0.55, 0.075, '#c9a45c'); disc(mx, d.y + d.h * 0.86, 0.05, '#c9a45c'); continue; }
    c.drawImage(piece(d.name, d.h * k), X(d.x), Y(d.y + d.h), d.w * k, d.h * k); note?.(d.name, d.x, d.y, d.w, d.h);
  }
  const roofColour = s.roofs?.[b.colour] ?? '#6f4a52';
  for (const r of p.runs) {
    const y = r.y ?? 0;
    if (r.kind === 'rail') { const art = piece(b.style === 0 ? 'balc-lace' : 'balc-steel', k); for (let x = r.a; x < r.b - 0.05; x += 1) { const w = Math.min(1, r.b - x); c.drawImage(art, 0, 0, art.width * w, art.height, X(x), Y(y + 0.39), w * k, 0.43 * k); } }
    if (r.kind === 'verandah') {
      rect(r.a, 0.56, r.b - r.a, 0.2, 'rgba(22, 28, 58, 0.3)');
      c.fillStyle = roofColour; c.beginPath(); c.moveTo(X(r.a + 0.14), Y(1.04)); c.lineTo(X(r.b - 0.14), Y(1.04)); c.quadraticCurveTo(X(r.b + 0.1), Y(0.98), X(r.b + 0.06), Y(0.74)); c.lineTo(X(r.a - 0.06), Y(0.74)); c.quadraticCurveTo(X(r.a - 0.1), Y(0.98), X(r.a + 0.14), Y(1.04)); c.fill();
      c.beginPath(); for (let x = r.a + 0.1; x < r.b - 0.05; x += 0.13) { c.moveTo(X(x), Y(0.76)); c.lineTo(X(x), Y(1.02)); } c.strokeStyle = shade(roofColour, 1.32); c.lineWidth = 0.028 * k; c.stroke();
      rect(r.a - 0.06, 0.72, r.b - r.a + 0.12, 0.05, '#efe6cf');
      const n = Math.max(1, Math.round((r.b - r.a) / 1.1));
      for (let i = 0; i <= n; i++) { const x = r.a + 0.04 + ((r.b - r.a - 0.08) * i) / n; line(x, 0, x, 0.73, '#2b3340', 0.07); line(x - 0.014, 0, x - 0.014, 0.73, '#8f9ca6', 0.018); if (i < n) { c.strokeStyle = '#efe6cf'; c.lineWidth = 0.03 * k; c.beginPath(); c.moveTo(X(x), Y(0.54)); c.quadraticCurveTo(X(x + 0.04), Y(0.7), X(x + 0.24), Y(0.72)); c.stroke(); } }
    }
  }
}

// the room a picture of a building needs round it: for roofs above and stumps below
export const frameOf = (p) => ({ ox: p.x0 - 0.7, oy: p.y1 + 1.1, w: p.w + 1.4, h: p.y1 + 1.1 - (p.y0 > 0.2 ? -0.1 : p.y0 - 0.1) });

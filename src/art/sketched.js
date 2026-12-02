// The Pen play mode's buildings, drawn as in the first drawing test: the outline you draw is the building, in brick,
// flats or office, with the app's own windows and doors, a parapet that follows your line and plain legs under
// anything in the air. World units are floors, y up from the street.
import { PIECES } from '../core/pieces.js';
import { paintPiece } from './standin.js';
import { dist, box, across, heights } from '../core/shapes.js';

// (the first three are city buildings; the last three are houses: the outline drawn is the house, walls filled in, its roof
//  along the top lines, with the windows and doors of the houses of the street fitted to it)
export const SKETCH_STYLES = [
  { name: 'Brick', colours: ['#b4674c', '#c49058', '#d9c8a2'], wall: 'wall-brick', windows: ['win-sash', 'win-arch', 'win-tall', 'win-round', 'win-shutter'], crown: 'win-arch', ground: ['gnd-shop', 'gnd-door', 'gnd-shop-blind', 'gnd-shop-split'], awning: '#8a3d3c' },
  { name: 'Flats', colours: ['#ddcca6', '#cf957b', '#a9bba4'], wall: 'wall-flats', windows: ['win-slider', 'win-louvre', 'win-pair', 'win-balcony', 'win-small'], crown: 'win-small', ground: ['gnd-garage', 'gnd-flat-door', 'gnd-flat-window'], awning: null },
  { name: 'Office', colours: ['#a9a699', '#8697a1', '#c3ad8a'], wall: 'wall-office', windows: ['win-curtain', 'win-ribbon', 'win-grid', 'win-fins', 'win-punched'], crown: 'win-deco', ground: ['gnd-lobby', 'gnd-office-door', 'gnd-podium'], awning: null },
  { name: 'Timber house', house: true, colours: ['#efe3bf', '#bcd8c0', '#afcbdd'], wall: 'wall-board', windows: ['win-slider', 'win-pair', 'win-sash', 'win-small', 'win-shutter'], crown: 'win-small', ground: ['win-slider', 'gnd-house-door', 'win-pair'], roof: '#9c4438' },
  { name: 'Fibro house', house: true, colours: ['#c2c3ba', '#e3b7a8', '#efd88a'], wall: 'wall-fibro', windows: ['win-slider', 'win-louvre', 'win-pair', 'win-small', 'win-sash'], crown: 'win-small', ground: ['win-louvre', 'gnd-house-door', 'win-slider'], roof: '#aeb6ba' },
  { name: 'Brick house', house: true, colours: ['#ab5844', '#dcbf8a', '#8a5c46'], wall: 'wall-brick', windows: ['win-sash', 'win-pair', 'win-slider', 'win-arch', 'win-small'], crown: 'win-arch', ground: ['win-sash', 'gnd-house-door', 'win-pair'], roof: '#7d5240' },
];

const kept = new Map();
export function piece(name, tint) {
  const id = `${name}|${tint ?? ''}`; if (kept.has(id)) return kept.get(id);
  const p = PIECES[name]; const one = document.createElement('canvas'); one.width = Math.round(p.w * 320); one.height = Math.round(p.h * 320);
  const o = one.getContext('2d'); o.scale(one.width / p.w, one.height / p.h); paintPiece(o, name);
  if (tint) {
    const shape = document.createElement('canvas'); shape.width = one.width; shape.height = one.height; shape.getContext('2d').drawImage(one, 0, 0);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'multiply'; o.fillStyle = tint; o.fillRect(0, 0, one.width, one.height); o.globalCompositeOperation = 'destination-in'; o.drawImage(shape, 0, 0);
  }
  kept.set(id, one); return one;
}
export const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `#${[16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k))).toString(16).padStart(2, '0')).join('')}`; };
const overlap = (A, B) => A.flatMap(([a, b]) => B.map(([p, q]) => [Math.max(a, p), Math.min(b, q)]).filter(([m, n]) => n > m));

/** Paints one into a context, k pixels to a floor, with the world point (ox, oy) at its top left. */
export function paintSketched(c, b, k, ox, oy, others, stumps = true, note = null) {
  const s = SKETCH_STYLES[b.style]; const wall = s.colours[b.colour]; const parts = b.parts; const pts = parts[0];
  const X = (x) => (x - ox) * k; const Y = (y) => (oy - y) * k;
  const shape = new Path2D(); pts.forEach(([x, y], i) => (i ? shape.lineTo(X(x), Y(y)) : shape.moveTo(X(x), Y(y)))); shape.closePath();
  const put = (name, x, y, w, h, tint) => { c.drawImage(piece(name, tint), X(x), Y(y + h), w * k, h * k); note?.(name, x, y, w, h); };
  const room = (floor, low = 0.2, high = 0.82) => [low, 0.5, high].map((at) => across(parts, floor + at)).reduce(overlap);
  const { x0, y0, x1, y1 } = box(pts);

  // legs under anything held in the air, down to the street or to a roof beneath
  if (y0 > 0.1 && stumps) {
    const legs = [];
    for (let x = x0 + 0.3; x < x1 - 0.2; x += 1.1) {
      const own = heights(parts, x); if (!own.length) continue; const top = Math.min(...own);
      const foot = Math.max(0, ...others.flatMap((o) => heights(o.parts, x)).filter((y) => y < top + 0.05));
      legs.push({ x, top, foot: Math.min(foot, top) });
    }
    c.strokeStyle = '#4f5b68'; c.lineCap = 'butt';
    const strut = (ax, ay, bx, by, wide) => { c.lineWidth = k * wide; c.beginPath(); c.moveTo(X(ax), Y(ay)); c.lineTo(X(bx), Y(by)); c.stroke(); };
    for (const [i, l] of legs.entries()) {
      if (l.top - l.foot > 0.1) strut(l.x, l.foot, l.x, l.top, 0.07);
      const n = legs[i + 1]; if (!n) continue;
      for (let y = Math.max(l.foot, n.foot); y + 0.9 < Math.min(l.top, n.top); y += 0.9) { strut(l.x, y, n.x, y + 0.9, 0.035); strut(l.x, y + 0.9, n.x, y + 0.9, 0.045); }
    }
  }
  c.save(); c.clip(shape);
  // wall: one square of it to a floor
  const tile = piece(s.wall, wall); const pattern = c.createPattern(tile, 'repeat'); const f = k / tile.width;
  pattern.setTransform(new DOMMatrix([f, 0, 0, f, X(0), Y(0)])); c.fillStyle = pattern; c.fill(shape);
  // a soft fall of light across the whole front
  const g = c.createLinearGradient(X(x0), 0, X(x1), 0); g.addColorStop(0, 'rgba(255, 240, 205, 0.18)'); g.addColorStop(0.55, 'rgba(255, 240, 205, 0)'); g.addColorStop(1, 'rgba(22, 28, 58, 0.28)'); c.fillStyle = g; c.fill(shape);
  // floors of windows, spaced to suit the width at each height
  for (let floor = Math.floor(y0); floor < Math.ceil(y1); floor++) {
    const spaces = room(floor); const highest = !room(floor + 1).length;
    for (const [a, e] of spaces) {
      const wide = e - a - 0.16; if (wide < 0.62) continue;
      const n = Math.max(1, Math.floor((wide + 0.18) / 1.02)); const bay = wide / n;
      for (let i = 0; i < n; i++) {
        const w = Math.max(0.78, Math.min(1.18, bay)); const x = a + 0.08 + bay * i + (bay - w) / 2;
        if (floor === 0) put(s.ground[i === Math.floor((n - 1) / 2) ? 1 : ((i % 2) * 2) % s.ground.length], x, 0, w, 1);
        else if ((b.design % 3 === 1 && n >= 3 && i === Math.floor(n / 2)) || (b.design % 4 === 3 && n >= 4 && (i === 0 || i === n - 1))) continue; // plain wall to rest the eye
        else put(highest && b.curved ? s.crown : s.windows[b.design % s.windows.length], x, floor, w, 1);
      }
      if (floor === 0 && s.awning) { c.fillStyle = 'rgba(22, 28, 58, 0.35)'; c.fillRect(X(a), Y(0.74), (e - a) * k, 0.16 * k); for (let x = a; x < e; x += 1) put('awning', x, 0.7, Math.min(1, e - x), 0.25, s.awning); }
    }
    // a round window where only a little room is left under a curve
    if (!spaces.some(([a, e]) => e - a >= 0.78)) for (const [a, e] of room(floor, 0.25, 0.65)) if (e - a > 0.55 && floor > 0) put('win-round', (a + e) / 2 - 0.45, floor, 0.9, 0.9);
    if (floor > 0 && !s.roof && b.style !== 2) for (const [a, e] of across(parts, floor + 0.01)) { c.fillStyle = shade(wall, 1.2); c.fillRect(X(a), Y(floor + 0.035), (e - a) * k, 0.035 * k); c.fillStyle = 'rgba(22, 28, 58, 0.22)'; c.fillRect(X(a), Y(floor), (e - a) * k, 0.025 * k); }
  }
  // parapet and edges follow the line that was drawn, each run of it in one go
  c.lineCap = 'butt'; c.lineJoin = 'round';
  const facing = pts.map((a, i) => {
    const e = pts[(i + 1) % pts.length]; const mx = (a[0] + e[0]) / 2; const my = (a[1] + e[1]) / 2; const len = dist(a, e) || 1;
    let nx = (e[1] - a[1]) / len; let ny = -(e[0] - a[0]) / len;
    if (across(parts, my + ny * 0.03).some(([p, q]) => mx + nx * 0.03 > p && mx + nx * 0.03 < q)) { nx = -nx; ny = -ny; }
    return my < 0.05 && ny < 0 ? null : ny > 0.35 ? 'top' : nx > 0.35 ? 'right' : nx < -0.35 ? 'left' : 'under';
  });
  const start = Math.max(0, facing.findIndex((v, i) => v !== facing.at(i - 1)));
  const runs = [];
  for (let j = 0; j < pts.length; j++) {
    const i = (start + j) % pts.length;
    if (!runs.length || runs.at(-1).f !== facing[i]) runs.push({ f: facing[i], line: [pts[i]] });
    runs.at(-1).line.push(pts[(i + 1) % pts.length]);
  }
  const trace = (line, colour, wide) => { c.strokeStyle = colour; c.lineWidth = wide * k; c.beginPath(); line.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); };
  for (const r of runs) {
    if (r.f === 'right') trace(r.line, 'rgba(22, 28, 58, 0.35)', 0.16);
    if (r.f === 'left') trace(r.line, shade(wall, 1.3), 0.09);
    if (r.f === 'under') trace(r.line, '#3a3644', 0.22);
  }
  for (const r of runs) if (r.f === 'top') {
    if (s.roof) { trace(r.line, 'rgba(22, 28, 58, 0.3)', 0.5); trace(r.line, s.roof, 0.4); trace(r.line, shade(s.roof, 1.3), 0.07); trace(r.line, '#efe8d8', 0.03); }
    else { trace(r.line, 'rgba(22, 28, 58, 0.3)', 0.46); trace(r.line, shade(wall, 0.9), 0.36); trace(r.line, shade(wall, 1.28), 0.14); }
  }
  c.restore();
  c.strokeStyle = shade(wall, 0.55); c.lineWidth = Math.max(1, k * 0.018); c.stroke(shape);
}

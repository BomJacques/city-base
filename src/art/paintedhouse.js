// A house painted on part by part (core/painted.js), drawn from its columns: stumps, slab or deck at the base; walls with
// windows and a front door; a hipped roof over each run of rooms that has a roof painted, a low skillion over a room that has
// not; verandahs and carports under roofs on posts. Flat cut-out shapes, sun from the upper left, as the rest of the art.
// World units are blocks, y up from the street.
import { columnsOf, COL, BITS, PAINT_STYLES } from '../core/painted.js';
import { piece, shade } from './sketched.js';

const IRON = '#aeb6ba'; const TIMBER = '#a98a66'; const POST = '#efe8d8'; const STUMP = '#8a6a4c'; const DARK = 'rgba(24, 28, 56, 0.5)';

/** Paints one into a context, k pixels to a block, with the world point (ox, oy) at its top left. note(name, x, y, w, h)
 *  is told where each window is, for the lights at night. */
export function paintPainted(c, b, k, ox, oy, note = null) {
  const s = PAINT_STYLES[b.style] ?? PAINT_STYLES[0]; const wallColour = s.colours[b.colour % s.colours.length]; const roofColour = s.roof;
  const X = (x) => (x - ox) * k; const Y = (y) => (oy - y) * k;
  const rect = (x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(X(x), Y(y + h), w * k, h * k); };
  const poly = (pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.closePath(); c.fill(); };
  const line = (x0, y0, x1, y1, colour, wide) => { c.strokeStyle = colour; c.lineWidth = wide * k; c.beginPath(); c.moveTo(X(x0), Y(y0)); c.lineTo(X(x1), Y(y1)); c.stroke(); };
  const put = (name, x, y, w, h, tint) => { c.drawImage(piece(name, tint), X(x), Y(y + h), w * k, h * k); note?.(name, x, y, w, h); };

  const cols = columnsOf(b); const at = new Map(cols);
  const has = (col, part) => ((at.get(col) ?? 0) & BITS[part]) !== 0;
  const wall = (col) => has(col, 'wall'); const raised = (col) => wall(col) && has(col, 'base');
  // how high things are in a column: the floor, the wall top (eaves)
  const floor = (col) => (raised(col) ? 0.5 : 0.06);
  const storey = 0.82;
  const upper = (col) => wall(col) && has(col, 'upper');
  const lowTop = (col) => (raised(col) ? 1.32 : 0.92);
  const eave = (col) => (wall(col) ? lowTop(col) + (upper(col) ? storey : 0) : null);
  // a verandah or carport roof sits at the eaves of the nearest wall, or at a low height on its own
  const nearEave = (col) => { for (let d = 1; d < 12; d++) { for (const n of [col - d, col + d]) if (wall(n)) return lowTop(n); } return 0.92; };
  const nearFloor = (col) => { for (let d = 1; d < 12; d++) { for (const n of [col - d, col + d]) if (wall(n)) return floor(n); } return 0.06; };
  const x = (col) => col * COL;
  const runsBy = (test, same) => { const out = []; for (const [col] of cols) { if (!test(col)) continue; const last = out.at(-1); if (last && last[1] === col - 1 && same(last[0], col)) last[1] = col; else out.push([col, col]); } return out; };

  // ---- the base ----
  for (const [col] of cols) {
    const x0 = x(col);
    if (raised(col)) {
      rect(x0, 0, COL, 0.5, DARK); rect(x0 + 0.04, 0, 0.06, 0.5, STUMP); rect(x0 + 0.04, 0, 0.02, 0.5, '#ab8862');
      for (let xx = x0 + 0.14; xx < x0 + COL - 0.02; xx += 0.07) rect(xx, 0.04, 0.026, 0.42, 'rgba(217, 210, 192, 0.55)');
    } else if (wall(col)) rect(x0, 0, COL, 0.06, '#c9c4b6');
    else if (has(col, 'base')) {
      // a deck: boards at the floor height of the house beside it, with its posts
      const f = Math.max(0.14, nearFloor(col)); rect(x0, f - 0.05, COL, 0.05, TIMBER); rect(x0, f - 0.05, COL, 0.012, '#c9a97a');
      if (f > 0.2) { rect(x0, 0, COL, f - 0.05, 'rgba(24, 28, 56, 0.35)'); rect(x0 + 0.02, 0, 0.05, f - 0.05, STUMP); }
    } else if (has(col, 'roof')) rect(x0, 0, COL, 0.035, '#c9c4b6');
  }

  // ---- walls, in runs of one floor height ----
  const wallRuns = runsBy(wall, (a, bb) => raised(a) === raised(bb));
  const upperRuns = runsBy(upper, (a, bb) => raised(a) === raised(bb));
  // the front door: in the wall beside a verandah, else in the middle of the longest run
  const verandah = (col) => !wall(col) && has(col, 'roof') && has(col, 'base');
  let door = null;
  for (const [col] of cols) if (wall(col) && (verandah(col - 1) || verandah(col + 1))) { door = col; break; }
  if (door === null && wallRuns.length) { const [a, e] = wallRuns.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p)); door = Math.floor((a + e) / 2); }
  const tile = piece(s.wall, wallColour); const pattern = c.createPattern(tile, 'repeat'); const f = k / tile.width / 1.4; pattern.setTransform(new DOMMatrix([f, 0, 0, f, X(0), Y(0)]));
  const storeys = [...wallRuns.map((r) => [...r, false]), ...upperRuns.map((r) => [...r, true])];
  for (const [a, e, up] of storeys) {
    const x0 = x(a); const w = (e - a + 1) * COL; const y0 = up ? lowTop(a) : floor(a); const y1 = up ? lowTop(a) + storey : lowTop(a);
    c.fillStyle = pattern; c.fillRect(X(x0), Y(y1), w * k, (y1 - y0) * k);
    const g = c.createLinearGradient(X(x0), 0, X(x0 + w), 0); g.addColorStop(0, 'rgba(255, 240, 205, 0.16)'); g.addColorStop(0.6, 'rgba(255, 240, 205, 0)'); g.addColorStop(1, 'rgba(22, 28, 58, 0.24)'); c.fillStyle = g; c.fillRect(X(x0), Y(y1), w * k, (y1 - y0) * k);
    rect(x0, y0, 0.025, y1 - y0, shade(wallColour, 1.25)); rect(x0 + w - 0.03, y0, 0.03, y1 - y0, shade(wallColour, 0.75));
    // windows: one across each pair of columns, a narrow one in a column on its own; the door takes its column
    for (let col = a; col <= e; col++) {
      if (!up && col === door) {
        const dx = x(col) + COL / 2 - 0.13; rect(dx - 0.025, y0, 0.31, 0.64, '#e9e4d8'); rect(dx, y0, 0.26, 0.6, ['#2f5d46', '#9c4438', '#4f6f9a'][b.colour % 3]); rect(dx + 0.06, y0 + 0.3, 0.14, 0.2, '#38566a'); c.fillStyle = '#e0bd6c'; c.beginPath(); c.arc(X(dx + 0.21), Y(y0 + 0.28), 0.012 * k, 0, Math.PI * 2); c.fill();
        if (raised(col)) for (let i = 0; i < 5; i++) rect(dx - 0.05 - i * 0.05, y0 - (i + 1) * 0.1, 0.36 + i * 0.1, 0.03, TIMBER);
        continue;
      }
      if (up) rect(x(col), y0 - 0.02, COL, 0.03, shade(wallColour, 1.15));
      const pair = col < e && (up || col + 1 !== door);
      const ww = pair ? 0.88 : 0.42; const wx = pair ? x(col) + COL - ww / 2 : x(col) + COL / 2 - ww / 2; const wh = Math.min(0.66, (y1 - y0) * 0.8); const wy = y0 + (y1 - y0) * 0.12;
      put(s.windows[(b.design + col) % s.windows.length], wx, wy, ww, wh);
      if (pair) col++;
    }
  }

  // ---- roofs ----
  // a room with a roof painted over it: a hipped roof over each run of them at one height
  const roofed = (col) => wall(col) && has(col, 'roof');
  for (const [a, e] of runsBy(roofed, (p, q) => eave(p) === eave(q))) {
    const x0 = x(a) - 0.14; const x1 = x(e + 1) + 0.14; const w = x1 - x0; const base = eave(a);
    // (a gable faces the street with its peak in the middle; a low roof is a flat hip; otherwise a hip)
    const gable = s.roofKind === 'gable'; const ridge = base + (s.roofKind === 'low' ? Math.min(0.3, 0.12 + w * 0.04) : gable ? Math.min(0.75, 0.2 + w * 0.16) : Math.min(0.62, 0.22 + w * 0.1)); const inset = gable ? w / 2 : Math.min(w * 0.42, 0.62);
    rect(x0 + 0.06, base - 0.07, w - 0.12, 0.07, 'rgba(24, 28, 56, 0.32)');
    if (gable) { poly([[x0, base], [x0 + w / 2, ridge], [x1, base]], roofColour); poly([[x0 + 0.12, base], [x0 + w / 2, ridge - 0.08], [x1 - 0.12, base]], shade(wallColour, 0.96)); line(x0, base, x0 + w / 2, ridge, '#f1ece0', 0.03); line(x0 + w / 2, ridge, x1, base, '#d8d2c4', 0.03); }
    else poly([[x0, base], [x0 + inset, ridge], [x1 - inset, ridge], [x1, base]], roofColour);
    for (let yy = base + 0.07; yy < ridge - 0.03; yy += 0.07) { const t = (yy - base) / (ridge - base); line(x0 + inset * t + 0.02, yy, x1 - inset * t - 0.02, yy, 'rgba(24, 28, 56, 0.18)', 0.008); }
    poly([[x1 - inset, ridge], [x1, base], [x1 - inset * 0.7, base]], 'rgba(24, 28, 56, 0.18)');
    line(x0 + inset, ridge - 0.006, x1 - inset, ridge - 0.006, 'rgba(255, 240, 220, 0.55)', 0.016); rect(x0, base, w, 0.026, '#efe8d8');
    rect(x1 - 0.1, floor(e), 0.025, base - floor(e), '#aab4b8');
  }
  // a room with no roof painted: a low skillion, falling away from the house
  for (const [a, e] of runsBy((col) => wall(col) && !has(col, 'roof'), (p, q) => eave(p) === eave(q))) {
    const x0 = x(a) - 0.06; const x1 = x(e + 1) + 0.06; const base = eave(a); const leftHigh = roofed(a - 1) || wall(a - 1);
    poly([[x0, base + (leftHigh ? 0.14 : 0.04)], [x1, base + (leftHigh ? 0.04 : 0.14)], [x1, base - 0.02], [x0, base - 0.02]], IRON);
    line(x0, base + (leftHigh ? 0.14 : 0.04), x1, base + (leftHigh ? 0.04 : 0.14), 'rgba(255, 255, 255, 0.5)', 0.012);
  }
  // a roof on posts with no room under it: a verandah (with a deck) or a carport
  for (const [a, e] of runsBy((col) => !wall(col) && has(col, 'roof'), (p, q) => has(p, 'base') === has(q, 'base'))) {
    const x0 = x(a) - 0.04; const x1 = x(e + 1) + 0.04; const top = nearEave(a); const deck = has(a, 'base');
    const wallLeft = wall(a - 1); const wallRight = wall(e + 1); const high = top - 0.02; const low = top - 0.16;
    const y0 = wallLeft ? high : low; const y1 = wallRight ? high : wallLeft ? low : high;
    rect(x0 + 0.04, Math.min(y0, y1) - 0.1, x1 - x0 - 0.08, 0.06, 'rgba(24, 28, 56, 0.3)');
    poly([[x0, y0], [x1, y1], [x1, y1 - 0.07], [x0, y0 - 0.07]], deck ? '#b6beb8' : IRON);
    for (let xx = x0 + 0.06; xx < x1 - 0.04; xx += 0.08) { const t = (xx - x0) / (x1 - x0); line(xx, y0 + (y1 - y0) * t, xx, y0 + (y1 - y0) * t - 0.07, 'rgba(24, 28, 56, 0.16)', 0.006); }
    const fl = deck ? Math.max(0.14, nearFloor(a)) : 0.03;
    const posts = [x(a) + 0.03, ...Array.from({ length: Math.floor((e - a + 1) / 3) }, (_, i) => x(a + 3 * (i + 1)) - 0.03), x(e + 1) - 0.07].filter((p) => !(wallLeft && p < x(a) + 0.1) && !(wallRight && p > x(e + 1) - 0.12));
    for (const p of posts) { const t = (p - x0) / (x1 - x0); rect(p, fl, 0.045, y0 + (y1 - y0) * t - 0.07 - fl, POST); rect(p, fl, 0.014, y0 + (y1 - y0) * t - 0.07 - fl, '#ffffff'); }
    if (deck) { rect(x(a), fl + 0.22, (e - a + 1) * COL, 0.022, POST); for (let xx = x(a) + 0.04; xx < x(e + 1) - 0.02; xx += 0.06) rect(xx, fl, 0.012, 0.22, 'rgba(239, 232, 216, 0.9)'); }
  }
  // an open deck: a rail along it
  for (const [a, e] of runsBy((col) => !wall(col) && !has(col, 'roof') && has(col, 'base'), () => true)) {
    const fl = Math.max(0.14, nearFloor(a)); rect(x(a), fl + 0.2, (e - a + 1) * COL, 0.02, POST); for (let xx = x(a) + 0.04; xx < x(e + 1) - 0.02; xx += 0.09) rect(xx, fl, 0.014, 0.2, POST);
  }
}

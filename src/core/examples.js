// Ready-made streets: one that shows what can be built, and a large one to check speed on a device.
import { addBlock, WIDTH } from './city.js';
import { unit, pick } from './random.js';
import { STYLE_IDS } from './styles.js';

/** Adds a block of bays x0..x1, floors y0..y1. */
const box = (city, changes, style, x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) changes.push(...addBlock(city, x, y, style)); };

const BEFORE = 15; const AFTER = 14; // how far the example reaches either side of its middle

/** The middle of the clear stretch of district nearest to a place, wide enough for the example; null if there is none. */
export function clearStretch(city, near) {
  const used = new Set([...city.cells.values()].map((c) => c.x));
  const from = BEFORE; const to = WIDTH - 1 - AFTER; const want = Math.max(from, Math.min(to, Math.round(near)));
  for (let d = 0; d <= WIDTH; d++) for (const m of [want - d, want + d]) {
    if (m < from || m > to) continue;
    let clear = true; for (let x = m - BEFORE; x <= m + AFTER && clear; x++) clear = !used.has(x);
    if (clear) return m;
  }
  return null;
}

/** A short street, on the clear stretch nearest the place asked for. Nothing is added if there is no room. */
export function exampleStreet(city, near = WIDTH / 2) {
  const out = []; const m = clearStretch(city, near); if (m === null) return out;
  // a house up on stumps
  box(city, out, 'flats', m - 14, m - 12, 1, 2);
  // rooms high up on their own legs
  box(city, out, 'office', m - 10, m - 9, 5, 7);
  // a row of shops, stepping up
  box(city, out, 'brick', m - 7, m - 1, 0, 1); box(city, out, 'brick', m - 4, m - 2, 2, 2);
  // flats across a lane, joined by a bridge
  box(city, out, 'flats', m + 1, m + 4, 0, 3); box(city, out, 'office', m, m, 2, 2); box(city, out, 'brick', m - 1, m - 1, 2, 2);
  // a tower with short and long overhangs
  box(city, out, 'office', m + 7, m + 9, 0, 9); box(city, out, 'office', m + 5, m + 6, 7, 7); box(city, out, 'office', m + 10, m + 13, 5, 6);
  return out;
}

/** Fills most of the district: for checking how smoothly a large city runs. */
export function bigCity(city) {
  const out = [];
  for (let x = 1; x < WIDTH - 4;) {
    const style = pick(STYLE_IDS, 'big', x); const wide = 2 + Math.floor(unit('wide', x) * 4);
    const tall = style === 'office' ? 16 + Math.floor(unit('tall', x) * 20) : style === 'flats' ? 8 + Math.floor(unit('tall', x) * 12) : 3 + Math.floor(unit('tall', x) * 6);
    const x1 = Math.min(WIDTH - 2, x + wide - 1);
    box(city, out, style, x, x1, 0, tall - 1);
    if (unit('sky', x) < 0.45 && tall + 5 < 38) box(city, out, pick(STYLE_IDS, 'float', x), x, x1, tall + 2, tall + 4);
    x = x1 + 1 + Math.floor(unit('gap', x) * 2);
  }
  return out;
}

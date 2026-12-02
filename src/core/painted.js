// Painting a house on, part by part: the same mechanic as Longland St's blocks (tap or drag where you want building), but
// the street does not go up in floors. A house is a row of narrow columns, half a bay wide, and each column has three
// parts you can paint: the base (stumps or a deck, low down), the wall (a room), and the roof (high up). The game works
// out the rest from what is painted next to what:
//   wall + roof            a room under the main pitched roof (hipped over each run of them)
//   wall, no roof          a room under a low skillion: an extension, a sleep-out
//   base under a wall      the house stands up on stumps (a high-set, a Queenslander)
//   roof, no wall, + base  a verandah: deck, posts and rail under its own roof
//   roof, no wall, no base a carport: posts and a slab
//   base alone             an open deck
// Windows, the front door, steps, gutters and downpipes are fitted by the game. Columns next to one another are one house;
// painting between two houses joins them. A painted house is kept as a drawn building of family 'paint' ({ cells: {
// column: bits } }), so it saves and undoes like any other. No drawing and no browser here.
import { setDrawn, WIDTH } from './city.js';
import { thingsOn } from './street.js';
import { isLot, widthOf } from './lots.js';

import { PAINT_STYLES } from './paintstyles.js';
export { PAINT_STYLES, PAINT_KINDS } from './paintstyles.js';

/** How wide a column is, in bays. */
export const COL = 0.5;
/** The parts of a column, from the ground up: the height band a tap must be in to paint it. */
export const ROWS = [['base', 0, 0.45], ['wall', 0.45, 1.3], ['roof', 1.3, 3.4]];
/** upper: a second storey over a room (paint high again over a room that has its roof: the roof goes up a floor). */
export const BITS = { base: 1, wall: 2, roof: 4, upper: 8 };
export const rowAt = (y) => ROWS.find(([, a, b]) => y >= a - 0.6 * (a === 0) && y < b)?.[0] ?? null;
export const colAt = (x) => Math.floor(x / COL);
export const isPainted = (b) => b?.family === 'paint';
/** The columns of a painted house, sorted, as [column, bits]. */
export const columnsOf = (b) => Object.entries(b.cells ?? {}).map(([c, v]) => [Number(c), v]).sort((p, q) => p[0] - q[0]);
const spanOf = (b) => { const cols = columnsOf(b).map(([c]) => c); return [Math.min(...cols), Math.max(...cols)]; };
/** The outline a painted house is kept with: its columns' width and the height of a house, with room for eaves. */
export function partsOf(cells) {
  const cols = Object.keys(cells).map(Number); const x0 = Math.min(...cols) * COL - 0.18; const x1 = (Math.max(...cols) + 1) * COL + 0.18;
  return [[[x0, 0], [x1, 0], [x1, 3.1], [x0, 3.1]]];
}
export const paintedList = (city, layer = 0) => [...city.drawn.values()].filter((b) => isPainted(b) && (b.layer ?? 0) === layer).sort((a, b) => a.order - b.order);

/** Paints the part under a point: { changes, why } (why: what stopped it, to say). */
export function paintAt(city, wx, wy, layer = 0, style = 0, colour = -1) {
  const row = rowAt(wy); const col = colAt(wx); if (!row || wx < 0 || wx >= WIDTH) return { changes: [] };
  const mid = (col + 0.5) * COL;
  if (thingsOn(city, layer).some((t) => isLot(t.kind) && Math.abs(t.x - mid) < widthOf(t) / 2 + COL / 2 - 0.05)) return { changes: [], why: 'A house already stands here: paint beside it' };
  const near = paintedList(city, layer).filter((b) => { const [a, e] = spanOf(b); return col >= a - 1 && col <= e + 1; });
  let bit = BITS[row];
  // (high over a room that has its roof already: a second storey, and the roof sits on that; two storeys at most)
  const had = near.find((o) => o.cells[col])?.cells[col] ?? 0;
  if (row === 'roof' && had & BITS.wall && had & BITS.roof && !(had & BITS.upper) && wy < 2.25) bit = BITS.upper;
  // (the house's own style decides: a high-set or Queenslander room stands on stumps; an Upstairs room roofed has a floor over it)
  const st = PAINT_STYLES[near[0]?.style ?? style] ?? PAINT_STYLES[0];
  if (bit === BITS.wall && st.raised) bit |= BITS.base;
  if (bit === BITS.roof && had & BITS.wall && st.storeys === 2) bit |= BITS.upper;
  if (!near.length) {
    const id = city.next++; const cells = { [col]: bit };
    return { changes: [setDrawn(city, id, { id, order: id, ...(layer ? { layer } : {}), family: 'paint', style, colour: colour >= 0 ? colour : id % (PAINT_STYLES[style] ?? PAINT_STYLES[0]).colours.length, design: id, round: false, cells, parts: partsOf(cells) })] };
  }
  const [main, ...rest] = near;
  if (!rest.length && ((main.cells[col] ?? 0) & bit)) return { changes: [] };
  const cells = { ...main.cells }; for (const o of rest) for (const [c, v] of Object.entries(o.cells)) cells[c] = (cells[c] ?? 0) | v;
  cells[col] = (cells[col] ?? 0) | bit;
  return { changes: [setDrawn(city, main.id, { ...main, cells, parts: partsOf(cells) }), ...rest.map((o) => setDrawn(city, o.id, null))] };
}
/** Takes away the part under a point (or the whole column, if that part is not there). */
export function eraseAt(city, wx, wy, layer = 0) {
  const col = colAt(wx); const b = paintedList(city, layer).find((o) => o.cells[col]); if (!b) return [];
  const row = rowAt(wy); const has = b.cells[col];
  // (between the floors of a two-storey part, the upper storey; above it, the roof)
  const part = row === 'roof' && has & BITS.upper && wy < 2.15 ? 'upper' : row;
  const left = part && has & BITS[part] ? has & ~BITS[part] : 0;
  const cells = { ...b.cells }; if (left) cells[col] = left; else delete cells[col];
  return [setDrawn(city, b.id, Object.keys(cells).length ? { ...b, cells, parts: partsOf(cells) } : null)];
}

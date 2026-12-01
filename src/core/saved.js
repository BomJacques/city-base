// Favourite buildings: taking a copy of one, and stamping it down again somewhere else. A saved building keeps its
// shape, each block's windows and fittings, and each section's design, colours, wear and shop. No browser here.
import { coversColumn, cellAt, key, inside, placeBlock, setPref, setDrawn, WIDTH, HEIGHT } from './city.js';
import { blockStyle } from './styles.js';
import { box } from './shapes.js';

export const MOST_SAVED = 8;
const LOOK = { facade: 'design', top: 'parapet', balcony: 'balcony', ground: 'shop', colour: 'colour', accent: 'accent', awning: 'awning', wear: 'wear', trade: 'trade', name: 'name' };

/** The blocks of the building a block belongs to: whatever stands on or under it, and its own style side to side. */
export function buildingAt(city, x, y, layer = 0) {
  const start = cellAt(city, x, y, layer); if (!start) return [];
  const seen = new Set([start]); const list = [start];
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const o = cellAt(city, c.x + dx, c.y + dy, layer);
      if (o && !seen.has(o) && (dy || o.style === c.style)) { seen.add(o); list.push(o); }
    }
  }
  return list.sort((a, b) => a.order - b.order);
}

/** A copy of the block building at (x, y), as it looks now; null if there is none. */
export function capture(city, dressed, x, y, layer = 0) {
  const cells = buildingAt(city, x, y, layer); if (!cells.length) return null;
  const x0 = Math.min(...cells.map((c) => c.x)); const y0 = Math.min(...cells.map((c) => c.y));
  const sections = []; const index = new Map();
  const made = cells.map((c) => {
    const spot = dressed.spots.get(key(layer, c.x, c.y)); const section = dressed.sections.get(spot.section);
    if (!index.has(spot.section)) {
      const pref = {};
      for (const [name, from] of Object.entries(LOOK)) if (section.look[from] !== undefined) pref[name] = section.look[from];
      if (section.look.hand !== undefined) pref.shut = section.look.hand;
      index.set(spot.section, sections.length); sections.push({ style: c.style, pref, ...(section.style !== c.style ? { look: section.style } : {}) });
    }
    const set = { extra: spot.extra, pipe: spot.pipe };
    // (what depends on where it stands is left to be worked out again: a shut front, a door across a corner)
    if (!(c.y === 0 && section.look.shut) && spot.window !== 'gnd-corner-door') set.window = spot.window;
    return { dx: c.x - x0, dy: c.y - y0, style: c.style, section: index.get(spot.section), colour: c.colour, set };
  });
  return { w: Math.max(...made.map((c) => c.dx)) + 1, h: Math.max(...made.map((c) => c.dy)) + 1, y0, cells: made, sections };
}

const shift = (line, dx) => line.map(([x, y]) => [x + dx, y]);
const moved = (b, dx) => ({ ...b, parts: b.parts.map((p) => shift(p, dx)), ...(b.lasso ? { lasso: { level: b.lasso.level, raw: shift(b.lasso.raw, dx) } } : {}) });

/** A copy of a Pen or Quick building. */
export function captureDrawn(building) {
  const q = box(building.parts.flat()); const x0 = Math.floor(q.x0);
  const { id, order, layer, ...rest } = building;
  return { w: Math.ceil(q.x1) - x0, h: Math.ceil(q.y1), y0: 0, drawn: moved(rest, -x0) };
}

/** Where a stamp would go for a tap on bay x, floor y: { x, y, w, h }. A building that stood on the street goes back
 *  onto it when tapped low down. */
export function footprint(saved, x, y) {
  return { x: x - Math.floor((saved.w - 1) / 2), y: saved.drawn ? 0 : saved.y0 === 0 && y <= 1 ? 0 : y, w: saved.w, h: saved.h };
}
/** Whether there is room: nothing in the way and all of it within the district. */
export function fits(city, saved, x, y, layer = 0) {
  const at = footprint(saved, x, y);
  if (saved.drawn) return at.x >= 0 && at.x + at.w <= WIDTH;
  return saved.cells.every((c) => inside(at.x + c.dx, at.y + c.dy) && !cellAt(city, at.x + c.dx, at.y + c.dy, layer) && !coversColumn(city, at.x + c.dx));
}

/** Puts a saved building down. Returns { changes, label }; no changes if there is no room. */
export function stamp(city, saved, x, y, layer = 0) {
  if (!fits(city, saved, x, y, layer)) return { changes: [], label: 'No room for it there' };
  const at = footprint(saved, x, y);
  if (saved.drawn) {
    const id = city.next++;
    return { changes: [setDrawn(city, id, { ...moved(saved.drawn, at.x), id, order: id, ...(layer ? { layer } : {}) })], label: '' };
  }
  const changes = []; const wings = [];
  for (const c of saved.cells) {
    const order = city.next++; wings[c.section] ??= order;
    changes.push(...placeBlock(city, { layer, x: at.x + c.dx, y: at.y + c.dy, style: c.style, wing: wings[c.section], colour: c.colour, order, set: { ...c.set } }));
  }
  for (const [i, s] of saved.sections.entries()) if (wings[i] !== undefined) changes.push(...setPref(city, `s:${layer}:${s.look ?? s.style}:${wings[i]}`, { ...s.pref }));
  return { changes, label: '' };
}

/** The saved buildings read back from storage; anything that makes no sense is left out. */
export function readSaved(list) {
  const whole = (n, below) => Number.isInteger(n) && n >= 0 && n < below;
  const line = (l) => Array.isArray(l) && l.length >= 2 && l.length <= 4000 && l.every((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));
  return (Array.isArray(list) ? list : []).filter((s) => {
    if (!s || !whole(s.w, WIDTH + 1) || !whole(s.h, HEIGHT + 1) || !s.w || !whole(s.y0, HEIGHT)) return false;
    if (s.drawn) return Array.isArray(s.drawn.parts) && s.drawn.parts.length > 0 && s.drawn.parts.length <= 200 && s.drawn.parts.every(line) && Number.isInteger(s.drawn.style) && Number.isInteger(s.drawn.colour);
    return Array.isArray(s.sections) && Array.isArray(s.cells) && s.cells.length > 0 && s.cells.length <= WIDTH * HEIGHT && s.sections.every((q) => q && blockStyle(q.style) && q.pref && typeof q.pref === 'object')
      && s.cells.every((c) => c && blockStyle(c.style) && whole(c.dx, s.w) && whole(c.dy, s.h) && whole(c.section, s.sections.length) && whole(c.colour, blockStyle(c.style).walls.length) && c.set && typeof c.set === 'object');
  }).slice(0, MOST_SAVED);
}

// Side streets: a road that leaves the front street and runs back into the distance, with the sides of buildings along
// it. Beside the five rows the sides are the buildings you made there; further on the game has its own, the same every
// time for the same street, so that a street can one day be walked into and found as it looked. No drawing and no
// browser here.
//
// Depth is counted in rows: 0 is the front street, 4 the last row you can build on, and a side street goes on to
// SIDE.depth. A point is x (bays along the front street), y (floors above that depth's ground) and d.
import { SIDE_WIDE, coversColumn, cellAt, LAYERS } from './city.js';
import { SCALE, RISE, HAZE } from './layers.js';
import { groupOf } from './street.js';
import { STYLES } from './styles.js';
import { unit, pick } from './random.js';

export const SIDE = { kind: 'side-street', wide: SIDE_WIDE, road: 2.1, depth: 22, crest: 5.4 };
const LAST = LAYERS - 1;

export const sideStreets = (city) => [...city.street.values()].filter((t) => t.kind === SIDE.kind).sort((a, b) => a.x - b.x);
/** From where to where along the front street one takes up. */
export const span = (t) => [t.x - SIDE.wide / 2, t.x + SIDE.wide / 2];
export const inGap = (sides, x) => sides.some((t) => x > t.x - SIDE.wide / 2 && x < t.x + SIDE.wide / 2);

/** The city as it is to be dressed: whatever stands where a side street runs is set aside (not taken away: move or
 *  erase the street and it is there again). */
export function setAside(city) {
  const sides = sideStreets(city); if (!sides.length) return city;
  const cells = new Map([...city.cells].filter(([, c]) => !coversColumn(city, c.x)));
  const street = new Map([...city.street].filter(([, t]) => t.kind !== SIDE.kind && !(groupOf(t.kind) !== 'road' && inGap(sides, t.x))));
  return { ...city, cells, street };
}

// ---- the shape of the distance ----
const between = (list, d) => { const i = Math.max(0, Math.min(list.length - 2, Math.floor(d))); return list[i] + (list[i + 1] - list[i]) * (d - i); };
/** How large things are at a depth, beside the front: the rows' own sizes, then on towards nothing. */
export const scaleAt = (d) => (d <= LAST ? between(SCALE, d) : SCALE[LAST] / (1 + 0.3 * (d - LAST)));
/** How high the ground stands there: up the rows' steps, then more gently to a crest. */
export const groundAt = (d) => (d <= LAST ? between(RISE, d) : RISE[LAST] + (SIDE.crest - RISE[LAST]) * (1 - scaleAt(d) / SCALE[LAST]));
export const hazeAt = (d) => (d <= LAST ? between(HAZE, d) : Math.min(0.86, HAZE[LAST] + (d - LAST) * 0.009));
/** Where a point shows on the screen. */
export function project(cam, view, x, y, d) {
  const s = scaleAt(d);
  return [view.w / 2 + (x - cam.x) * cam.zoom * s, view.h / 2 - (y * s + groundAt(d) - cam.y) * cam.zoom];
}

// ---- what stands along it ----
/** The length of a building's side beside one of the rows, and of one of the game's own further on. */
export const NEAR_DEEP = 0.82; export const FAR_DEEP = 1.05;
const HIGH = { brick: [2, 3], flats: [2, 5], office: [5, 10] };

/**
 * Everything along one side street: { near: [{ side, d0, d1, floors: [{ y, style, colour, top }] }],
 * fill and far: [{ side, d0, d1, wide, style, colour, floors }], trees: [{ side, d, kind }] }. side: -1 left, 1 right.
 * near: your buildings beside it. fill: the game's own, on a row behind the front where you have built nothing near
 * the road; it goes as soon as you build there. far: the game's own, past the last row.
 * colourOf(layer, x, y): the wall colour a block has been dressed in, if known.
 */
export function lotsOf(city, t, colourOf = () => null) {
  const [x0, x1] = span(t); const near = []; const fill = []; const trees = []; const far = [];
  /** One of the game's own buildings, the same every time for this street, side and place along it. */
  const own = (side, i, d0, deep, lower = false) => {
    const u = (what) => unit('side', what, t.id, side, i);
    const style = pick(lower ? ['brick', 'brick', 'flats'] : ['brick', 'brick', 'flats', 'flats', 'office'], 'sidestyle', t.id, side, i); const [low, high] = HIGH[style];
    return { side, d0, d1: d0 + deep, wide: 2 + Math.floor(u('wide') * (lower ? 2 : 3)), style, colour: STYLES[style].walls[Math.floor(u('colour') * STYLES[style].walls.length)], floors: low + Math.floor(u('high') ** 1.6 * (high - low + 1)) };
  };
  /** Is there nothing of yours on this row within a few bays of the road, on this side? */
  const open = (side, bay, layer) => ![...city.cells.values()].some((c) => c.layer === layer && (c.x - bay) * side >= 0 && (c.x - bay) * side < 5);
  for (const side of [-1, 1]) {
    // the bay of buildings next to the road on this side
    const bay = Math.floor(side < 0 ? x0 - 0.5 : x1 + 0.5);
    for (let layer = 0; layer < LAYERS; layer++) {
      const floors = [];
      for (const c of city.cells.values()) {
        if (c.layer !== layer || c.x !== bay || coversColumn(city, c.x)) continue;
        floors.push({ y: c.y, style: c.style, colour: colourOf(layer, c.x, c.y) ?? STYLES[c.style].walls[c.colour], top: !cellAt(city, c.x, c.y + 1, layer) });
      }
      if (floors.length) near.push({ side, d0: layer, d1: layer + NEAR_DEEP, floors: floors.sort((a, b) => a.y - b.y) });
      // (the front row is left to you)
      else if (layer > 0 && open(side, bay, layer)) fill.push(own(side, -layer, layer, NEAR_DEEP, true));
      else trees.push({ side, d: layer + 0.45, kind: pick(['tree-frangipani', 'tree-jacaranda', 'tree-palm'], 'sidetree', t.id, side, layer) });
    }
    for (let i = 0, d = LAYERS; d + FAR_DEEP < SIDE.depth; i++, d += FAR_DEEP + 0.12) far.push(own(side, i, d, FAR_DEEP));
  }
  // the street ends among trees on the crest
  for (let i = 0; i < 5; i++) trees.push({ side: 0, d: SIDE.depth - 0.2, x: (i - 2) * 0.8, kind: pick(['tree-jacaranda', 'tree-fig', 'tree-palm'], 'sideend', t.id, i) });
  far.sort((a, b) => b.d0 - a.d0);
  return { near, fill, far, trees };
}

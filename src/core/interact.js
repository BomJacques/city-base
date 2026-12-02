// What people do in the street besides walk along it: sit on a bench, eat an ice cream, post a letter, look in a shop
// window, go into a shop or home and come out again, and play in the park: children on the swings, the slippery dip and
// the rocket, grown-ups at the picnic table, the shelter, the war memorial and the garden bed. Where each can be done, and
// what it looks like at a moment. Rules only: no drawing and no browser here (core/motion.js moves the people, and
// render/moving.js poses them).
import { isLot, isPark, lotWide, widthOf, LOTS } from './lots.js';

/** Things along the footpath to stop at: how the person stands (a pose, see render/moving.js), how many seconds, the
 *  chance that someone passing stops, and how many can be there at once. sit: they sit down. */
export const SPOTS = {
  'street-bench': { pose: 'sit', secs: [9, 28], share: 0.3, seats: 2, sit: true },
  'foot-table': { pose: 'sit', secs: [10, 26], share: 0.3, seats: 2, sit: true },
  'foot-icecream': { pose: 'drink', secs: [4, 9], share: 0.3, seats: 1 },
  'street-phone': { pose: 'drink', secs: [6, 16], share: 0.25, seats: 1 },
  'street-postbox': { pose: 'water', secs: [1.4, 3], share: 0.3, seats: 1 },
  'foot-bubbler': { pose: 'water', secs: [2, 4], share: 0.35, seats: 1 },
  'foot-posters': { pose: 'look', secs: [3, 8], share: 0.3, seats: 2 },
  'street-aframe': { pose: 'look', secs: [2, 5], share: 0.22, seats: 2 },
  'foot-rack': { pose: 'look', secs: [3, 9], share: 0.28, seats: 2 },
  'foot-crates': { pose: 'look', secs: [3, 8], share: 0.28, seats: 2 },
  'foot-flowers': { pose: 'look', secs: [3, 8], share: 0.3, seats: 2 },
};
/** A shop window to look into (the goods on show are 'show-' pieces). */
export const WINDOW = { pose: 'look', secs: [2.5, 7], share: 0.14, seats: 2 };

/** Pieces that are a way in: a shop's, or a home's or workplace's. */
export const SHOP_DOORS = new Set(['gnd-shop', 'gnd-shop-split', 'gnd-shop-blind', 'gnd-shop-tiled', 'gnd-shop-arch', 'gnd-shop-recess', 'gnd-shop-strips', 'gnd-shop-deco', 'gnd-shop-doors', 'gnd-door', 'gnd-corner-door']);
export const HOME_DOORS = new Set(['gnd-flat-door', 'gnd-house-door', 'gnd-house-stair', 'gnd-lobby', 'gnd-office-door']);
/** How far up from the footpath's edge a door is stood at. */
export const DOORSTEP = -0.03;

/** The doors of a lot, from its left, in blocks (a shop or hall opens to anyone; the rest are somebody's home). */
export const LOT_DOORS = {
  'house-timber': [[0.7, 'home']], 'house-fibro': [[1.35, 'home']], 'house-highset': [[1.7, 'home']], 'house-triple': [[1.85, 'home']], 'house-modern': [[2.47, 'home']],
  'house-brick': [[0.55, 'home']], 'house-upstairs': [[1.98, 'home']], 'house-queenslander': [[2.1, 'home']], 'house-duplex': [[1.62, 'home'], [2.98, 'home']],
  'place-cornershop': [[1.25, 'shop']], 'place-hall': [[1.4, 'shop'], [1.85, 'shop']], 'place-servo': [[2.8, 'shop']],
};

/** What can be done at each piece of a park, in blocks from its left: where to stand, how many can, who (children, or
 *  grown-ups), for how long, and the kind of doing (see playAt). */
export const PLAY = {
  'park-swings': { kids: true, secs: [10, 26], mode: 'swing', spots: [{ x: 0.48 }, { x: 0.98 }] },
  'park-slide': { kids: true, secs: [14, 30], mode: 'slide', spots: [{ x: 0.2 }] },
  'park-rocket': { kids: true, secs: [9, 22], mode: 'climb', spots: [{ x: 0.37 }] },
  'park-picnic': { kids: false, secs: [14, 32], mode: 'picnic', spots: [{ x: 0.17, dir: 1 }, { x: 0.68, dir: -1 }] },
  'park-shelter': { kids: false, secs: [12, 30], mode: 'bench', spots: [{ x: 0.72, dir: 1 }, { x: 1.2, dir: -1 }] },
  'park-memorial': { kids: false, secs: [6, 14], mode: 'bow', spots: [{ x: -0.26, dir: 1 }] },
  'park-garden': { kids: false, secs: [7, 18], mode: 'tend', spots: [{ f: 0.3 }, { f: 0.7 }] },
};
/** The slippery dip's slide, in its own picture's blocks (from its left, up from the ground): a curve from the platform to
 *  the foot. */
const SLIDE = [[0.48, 0.65], [0.78, 0.47], [0.86, 0.11], [1.26, 0.13]];
const along = (t) => { const u = 1 - t; const [a, b, c, d] = SLIDE; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };

/**
 * Where someone playing is, and how, t seconds in: { dx, dy (from where they stand, in blocks, to the right of a piece that
 * faces right, and up), pose, dir (1 or -1 across the piece, or 0 for the way they were set facing), sway (a swing's
 * angle) }.
 */
export function playAt(mode, t) {
  if (mode === 'swing') { const s = Math.sin(t * 2.3); return { dx: 0.05 * s, dy: 0.13 - 0.02 * Math.abs(s), pose: 'swing', dir: 0, sway: s }; }
  if (mode === 'slide') {
    const u = t % 5.6;
    if (u < 2.3) { const k = u / 2.3; return { dx: 0.02 + 0.1 * k, dy: 0.69 * k, pose: 'climb', dir: 1 }; }
    if (u < 2.9) return { dx: 0.18 + 0.1 * ((u - 2.3) / 0.6), dy: 0.55, pose: 'sit', dir: 1 };
    if (u < 4.1) { const [x, y] = along((u - 2.9) / 1.2); return { dx: x - 0.2, dy: y - 0.07, pose: 'sit', dir: 1 }; }
    const k = (u - 4.1) / 1.5; return { dx: 1.06 - 1.04 * k, dy: 0, pose: 'walk', dir: -1 };
  }
  if (mode === 'climb') { const u = (t % 7.5) / 7.5; const up = u < 0.45 ? u / 0.45 : u < 0.55 ? 1 : u < 0.95 ? 1 - (u - 0.55) / 0.4 : 0; return { dx: 0.12 * Math.sin(t * 0.9), dy: 0.82 * up, pose: 'lean', dir: 0 }; }
  if (mode === 'picnic') return { dx: 0, dy: 0, pose: Math.sin(t * 0.55) > 0.7 ? 'wave' : 'sit', dir: 0 };
  if (mode === 'bench') return { dx: 0, dy: 0.1, pose: 'sit', dir: 0 };
  if (mode === 'bow') return { dx: 0, dy: 0, pose: 'water', dir: 0 };
  return { dx: 0, dy: 0, pose: t % 9 < 5 ? 'water' : 'look', dir: 0 }; // tending a garden
}

/** The spots, doors and playgrounds of the street, from its dressed pieces and its placed lots:
 *  { spots: [{ key, x, pose, secs, share, seats, sit }], doors: [{ x, kind: 'shop' | 'home' }], play: [{ id, kind, x, w, flip }] }. */
export function placesOf(items, city) {
  const spots = []; const doors = []; const play = [];
  for (const it of items) {
    if (!it.front && !SHOP_DOORS.has(it.piece) && !HOME_DOORS.has(it.piece) && !it.piece.startsWith('show-')) continue;
    const mid = it.x + it.w / 2; const s = SPOTS[it.piece] ?? (it.piece.startsWith('show-') ? WINDOW : null);
    if (s && it.front !== false) spots.push({ ...s, key: `${it.piece}${mid.toFixed(2)}`, x: mid, window: s === WINDOW });
    else if (SHOP_DOORS.has(it.piece)) doors.push({ x: mid, kind: 'shop' });
    else if (HOME_DOORS.has(it.piece)) doors.push({ x: mid, kind: 'home' });
  }
  for (const t of city?.street?.values() ?? []) {
    if (t.layer !== 0 || !isLot(t.kind)) continue;
    const wide = widthOf(t); const left = t.x - wide / 2;
    for (const [x, kind] of LOT_DOORS[t.kind] ?? []) doors.push({ x: left + (t.flip ? wide - x : x), kind });
    if (isPark(t.kind) && PLAY[t.kind]) play.push({ id: t.id, kind: t.kind, x: left, w: wide, flip: !!t.flip });
  }
  return { spots, doors, play };
}
export { LOTS };

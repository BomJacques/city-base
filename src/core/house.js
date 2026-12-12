// Adding to a house and making it tidier or messier: what a tap does to the house under it. A house is a placed lot
// (street.js); its `adds` and `mess` are in adds.js. Every edit is a list of changes, as everywhere, so it can be undone.
// No drawing and no browser here.
import { setStreet, WIDTH } from './city.js';
import { LOT_GIVE, isLot, lotWide, widthOf, bodyWide, LOTS } from './lots.js';
import { leftWidth, ADDS, addW, addWhere, isAdd, sideOf, MOST_PER_SIDE, MOST_ADDS, MESS_NAMES, MESS_MOST, GRASS_NAMES, messOf, grassOf } from './adds.js';
import { unit } from './random.js';
import { thingsOn, lotBlocked } from './street.js';

/** The things that work on a house rather than being put down: adding a piece, taking one off, tidying and messing. */
export const MESS_ACTIONS = { 'mess-up': 'Messier', 'mess-down': 'Tidier', 'mess-rundown': 'Run down', 'mess-spotless': 'Spotless', 'mess-trash': 'Trash it', 'mess-fire': 'Set alight', 'mess-dozer': 'Bulldoze', 'mess-mow': 'Mow the lawn', 'mess-grow': 'Let the lawn grow' };
export const isMessAction = (kind) => Object.hasOwn(MESS_ACTIONS, kind);
export const isHouseAction = (kind) => isAdd(kind) || kind === 'add-off' || kind === 'add-auto' || kind === 'add-draw' || isMessAction(kind);
/** Whether a placed thing is a house (the things that can be added to). */
export const isHouse = (t) => isLot(t.kind) && LOTS[t.kind][0] === 'house';

/** The house a point is over, on a layer: along its width (with its additions) and up to a little over its roof. */
export function houseAt(city, wx, wy, layer = 0) {
  if (wy < -1.2 || wy > 3.2) return null;
  const found = thingsOn(city, layer).filter((t) => isHouse(t) && Math.abs(wx - t.x) <= widthOf(t) / 2 + 0.05);
  return found.sort((a, b) => Math.abs(a.x - wx) - Math.abs(b.x - wx))[0] ?? null;
}

/** Whether a house as it would be, a bit wider, has room where it stands. */
function roomFor(city, t, after) {
  const half = widthOf(after) / 2;
  if (after.x - half < 0 || after.x + half > WIDTH) return false;
  for (const o of thingsOn(city, t.layer)) {
    if (o.id === t.id || !isLot(o.kind)) continue;
    if (Math.abs(after.x - o.x) < (widthOf(after) + widthOf(o)) / 2 - LOT_GIVE) return false;
  }
  return !lotBlocked(city, t.kind, after.x, t.layer, widthOf(after));
}
const count = (t) => (t.adds ?? []).length;
const nameOf = (k) => ADDS[k][0];

/** What a tap with an add-on chosen does to the house at (wx, wy): { changes, label }. A side piece goes on the side
 *  nearest the tap (the other side if that one is full or has no room); a verandah or yard piece is put on, or taken
 *  off if it is there already. */
export function addToHouse(city, kind, wx, wy, layer = 0, size = null) {
  const t = houseAt(city, wx, wy, layer); if (!t) return { changes: [], label: 'Tap a house to add to it' };
  if (kind === 'add-off') {
    if (!count(t)) return { changes: [], label: 'Nothing has been added to this house' };
    const adds = t.adds.slice(0, -1); const gone = t.adds.at(-1);
    const after = { ...t, adds }; let x = t.x;
    // (taking a side piece off narrows the lot: the house stays where it is)
    if (addWhere(gone.k) === 'side') x += gone.side === 'L' ? addW(gone) / 2 : -addW(gone) / 2;
    after.x = x; if (!after.adds.length) delete after.adds;
    return { changes: [setStreet(city, t.id, after)], label: `${nameOf(gone.k)} taken off` };
  }
  const where = addWhere(kind);
  if (count(t) >= MOST_ADDS && !(t.adds ?? []).some((a) => a.k === kind && where !== 'side')) return { changes: [], label: 'This house has had enough added to it' };
  if (where !== 'side') {
    const has = (t.adds ?? []).findIndex((a) => a.k === kind);
    if (has >= 0) { const adds = t.adds.filter((_, i) => i !== has); const after = { ...t, adds }; if (!adds.length) delete after.adds; return { changes: [setStreet(city, t.id, after)], label: `${nameOf(kind)} taken off` }; }
    const at = where === 'yard' ? 0.1 + 0.8 * ((t.id * 0.37 + (t.adds ?? []).length * 0.29) % 1) : 0;
    return { changes: [setStreet(city, t.id, { ...t, adds: [...(t.adds ?? []), { k: kind, at, v: Math.floor(unit('addv', t.id, (t.adds ?? []).length, kind) * 1000) }] })], label: `${nameOf(kind)} added` };
  }
  const near = wx < t.x ? 'L' : 'R';
  for (const side of [near, near === 'L' ? 'R' : 'L']) {
    if (sideOf(t, side).length >= MOST_PER_SIDE) continue;
    const w = size?.w ?? ADDS[kind][2]; const after = { ...t, x: t.x + (side === 'L' ? -w / 2 : w / 2), adds: [...(t.adds ?? []), { k: kind, side, ...(size ? { w: size.w, h: size.h } : {}), v: Math.floor(unit('addv', t.id, (t.adds ?? []).length, kind) * 1000) }] };
    if (roomFor(city, t, after)) return { changes: [setStreet(city, t.id, after)], label: `${nameOf(kind)} added on the ${side === 'L' ? 'left' : 'right'}` };
  }
  return { changes: [], label: 'There is no room beside this house' };
}

/**
 * One tap, and the game adds what suits the house, with variety: a house in good order gets extensions, carports, a verandah or
 * a granny flat, a messy one gets sheds and lean-tos, a ruin only tin; it prefers what the house has least of, and puts it on the
 * side tapped if there is room (else the other, else tries something smaller). No menu to dive into.
 */
export function autoAdd(city, wx, wy, layer = 0) {
  const t = houseAt(city, wx, wy, layer); if (!t) return { changes: [], label: 'Tap a house to add to it' };
  const m = messOf(t); const have = (k) => (t.adds ?? []).filter((a) => a.k === k).length;
  const pool = m >= 6 ? ['add-leanto', 'add-shed', 'add-tank'] : m >= 3 ? ['add-shed', 'add-leanto', 'add-tank', 'add-trampoline', 'add-hoist', 'add-carport'] : ['add-extension', 'add-carport', 'add-verandah', 'add-granny', 'add-shed', 'add-tank', 'add-trampoline', 'add-hoist', 'add-leanto'];
  const order = pool.filter((k) => ADDS[k][1] === 'side' || have(k) === 0).map((k, i) => [have(k) + unit('autoadd', t.id, (t.adds ?? []).length, k) * 0.9 + i * 0.01, k]).sort((a, b) => a[0] - b[0]);
  for (const [, k] of order) { const got = addToHouse(city, k, wx, wy, layer); if (got.changes.length) return got; }
  return { changes: [], label: 'There is no room beside this house' };
}

/**
 * Draw on: a stroke drawn beside a house (round the shape of what is wanted, or a line for a lean-to) is built there as an
 * addition of that size, as Pen draws a building in Longland St. A wide low shape is a carport, a wide tall one a granny flat, a
 * small one a shed, and any other an extension. pts: the stroke in blocks of the street (y up from the ground).
 */
export function drawAddition(city, pts, layer = 0) {
  if (!pts || pts.length < 3) return { changes: [], label: 'Draw round the addition, beside a house' };
  const xs = pts.map((p) => p.x); const ys = pts.map((p) => Math.max(0, p.y));
  const b = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; const bw = b.x1 - b.x0; const bh = b.y1 - b.y0; const cx = (b.x0 + b.x1) / 2;
  if (bw < 0.4 || bh < 0.25) return { changes: [], label: 'Draw it a little bigger' };
  const t = thingsOn(city, layer).filter((h) => isHouse(h) && cx >= h.x - widthOf(h) / 2 - 1.6 && cx <= h.x + widthOf(h) / 2 + 1.6).sort((p, q) => Math.abs(p.x - cx) - Math.abs(q.x - cx))[0];
  if (!t) return { changes: [], label: 'Draw beside a house' };
  if (b.y0 > LOTS[t.kind][3] * 0.6 && Math.abs(cx - t.x) < widthOf(t) / 2) return { changes: [], label: 'Going up comes later: draw beside the house' };
  const first = pts[0]; const last = pts.at(-1); const closed = Math.hypot(first.x - last.x, first.y - last.y) < Math.max(0.35, 0.28 * Math.hypot(bw, bh));
  // (painted over the house itself: along the front, low, a verandah; a small shape in the yard, a tank, a trampoline or a hoist)
  const body = { x0: t.x - widthOf(t) / 2 + leftWidth(t), x1: t.x - widthOf(t) / 2 + leftWidth(t) + bodyWide(t) };
  if (cx > body.x0 && cx < body.x1) {
    if (b.y1 <= 1.3 && bw >= bodyWide(t) * 0.55) return addToHouse(city, 'add-verandah', t.x, 0.5, layer);
    if (bw < 1.1 && b.y1 < 1.1) return addToHouse(city, bh > bw * 1.3 ? 'add-tank' : bw >= 0.7 && bh < 0.55 ? 'add-trampoline' : 'add-hoist', t.x, 0.5, layer);
    return { changes: [], label: 'Draw beside the house to add a room, or low along its front for a verandah' };
  }
  const q = (v) => Math.round(v * 4) / 4; const w = Math.max(0.6, Math.min(3, q(bw))); const h = Math.max(0.5, Math.min(1.8, q(bh)));
  const kind = !closed ? 'add-leanto' : w >= 1.7 && h >= 1.0 ? 'add-granny' : w >= 1.3 && h < 1.0 ? 'add-carport' : w < 1.0 && h < 1.1 ? 'add-shed' : 'add-extension';
  return addToHouse(city, kind, cx < t.x ? t.x - 0.1 : t.x + 0.1, 0.5, layer, { w, h });
}

/** Any placed building that can be run down: a house, or a corner shop, hall or servo (not a park piece). */
export const isBuildingLot = (t) => isLot(t.kind) && (LOTS[t.kind][0] === 'house' || LOTS[t.kind][0] === 'place');
/** The placed building a point is over, on a layer: along its width and up to a little over its roof. */
export function buildingAt(city, wx, wy, layer = 0) {
  if (wy < -1.2 || wy > 3.2) return null;
  const found = thingsOn(city, layer).filter((t) => isBuildingLot(t) && Math.abs(wx - t.x) <= widthOf(t) / 2 + 0.05);
  return found.sort((a, b) => Math.abs(a.x - wx) - Math.abs(b.x - wx))[0] ?? null;
}

/** What a tap with Messier, Tidier, Run down or Spotless does to the building at the point (a house or any other placed building). */
export function messHouse(city, kind, wx, wy, layer = 0) {
  const t = buildingAt(city, wx, wy, layer); if (!t) return { changes: [], label: 'Tap a building' };
  if (kind === 'mess-mow' || kind === 'mess-grow') {
    const g = grassOf(t); const to = kind === 'mess-mow' ? 0 : Math.min(3, g + 1);
    if (to === g) return { changes: [], label: kind === 'mess-mow' ? 'Already mown' : 'It cannot grow any longer' };
    return { changes: [setStreet(city, t.id, { ...t, grass: to })], label: `Lawn: ${GRASS_NAMES[to].toLowerCase()}` };
  }
  // (Spotless clears away what a fire left, and the house is built again)
  if (t.burnt && kind === 'mess-spotless') { const { burnt, ...rest } = t; return { changes: [setStreet(city, t.id, { ...rest, mess: 0 })], label: 'Built again' }; }
  if (t.burnt) return { changes: [], label: t.burnt === 2 ? 'It fell down: Spotless builds it again' : 'Burnt out: Spotless builds it again' };
  const was = messOf(t);
  const to = kind === 'mess-up' ? Math.min(MESS_MOST, was + 1) : kind === 'mess-down' ? Math.max(0, was - 1) : kind === 'mess-rundown' ? 4 : kind === 'mess-trash' ? 7 : 0;
  if (to === was) return { changes: [], label: `Already ${MESS_NAMES[was].toLowerCase()}` };
  return { changes: [setStreet(city, t.id, { ...t, mess: to })], label: MESS_NAMES[to] };
}

/** Where a house with all its additions stands, for the mark shown on it: the x range. */
export const wholeSpan = (t) => [t.x - widthOf(t) / 2, t.x + widthOf(t) / 2];
export { bodyWide, lotWide };

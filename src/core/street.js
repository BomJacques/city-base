// The street itself: what you can put on it with the Street tool, where each thing stands, and how it is picked up
// again. A placed thing is { id, layer, kind, x (its middle, in bays), flip, look }. No drawing and no browser here.
import { setStreet, setPref, setDetail, cellAt, key, coversColumn, WIDTH, SIDE_WIDE } from './city.js';
import { LOTS, LOT_GROUPS, LOT_FLOORS, LOT_GIVE, isLot, isPark, lotColours, lotWide, lotTakes, widthOf } from './lots.js';
import { box as boundsOf } from './shapes.js';
import { PIECES } from './pieces.js';
import { TRADES, FRONTS, PIECE_NAMES } from './styles.js';
import { drawnAt } from './drawn.js';
import { unit } from './random.js';
import { ADDS, isAdd } from './adds.js';
import { PAINT_STYLES } from './paintstyles.js';

export const PAINTS = ['#b4544a', '#5f87a8', '#e6d9b5', '#6f8a6a', '#8c93a0', '#c9a14a', '#7a4a52']; // vehicles
export const MOST_THINGS = 3000;
/** The piece a kind is drawn with: a yard tree is an ordinary tree, planted in a yard. */
export const pieceOf = (kind) => (kind.startsWith('yard:') ? kind.slice(5) : kind);
export const isYard = (kind) => kind.startsWith('yard:');
/** Trees may be layered: one planted where another stands goes in front of it (up to four deep). */
export const isTree = (kind) => pieceOf(kind).startsWith('tree-');
export const MOST_TIERS = 3;

/** The palette: each group is a row of the street. [piece, name] */
export const GROUPS = [
  // (the last two work on what is already there: any sign that can be written on, and a shop)
  { id: 'shop', name: 'Shops', items: [...TRADES.map((t) => [`shop-${t.id}`, t.name]), ['shop-name', 'Write a sign'], ['shop-shut', 'Open or shut']] },
  // what you do to a house: add to it, or make it tidier or messier (see house.js)
  { id: 'add', name: 'Add to house', items: [['add-auto', 'Add something'], ['add-draw', 'Draw an addition'], ...Object.entries(ADDS).map(([k, a]) => [k, a[0]]), ['add-off', 'Take off last']] },
  { id: 'mess', name: 'Tidy or mess', items: [['mess-up', 'Messier'], ['mess-down', 'Tidier'], ['mess-rundown', 'Run down'], ['mess-spotless', 'Spotless'], ['mess-trash', 'Trash it'], ['mess-fire', 'Set alight'], ['mess-dozer', 'Bulldoze'], ['mess-mow', 'Mow the lawn'], ['mess-grow', 'Let the lawn grow']] },
  // trees planted in a yard, by the fence between two houses, with their crowns over both yards
  { id: 'yard', name: 'Yard trees', items: [['yard:tree-melaleuca', 'Melaleuca'], ['yard:tree-jacaranda', 'Jacaranda'], ['yard:tree-poinciana', 'Poinciana'], ['yard:tree-fig', 'Fig'], ['yard:tree-frangipani', 'Frangipani'], ['yard:tree-palm', 'Palm']] },
  { id: 'path', name: 'Footpath', items: [
    ['pot-single', 'Flower pot'], ['pot-trio', 'Three pots'], ['pot-barrel', 'Barrel planter'],
    ['street-aframe', 'A-frame'], ['foot-posters', 'Headlines'], ['foot-icecream', 'Ice cream'], ['foot-crates', 'Fruit crates'], ['foot-flowers', 'Flowers'], ['foot-rack', 'Clothes rack'],
    ['foot-table', 'Café table'], ['foot-boxes', 'Cartons'], ['street-bench', 'Bench'], ['street-bin', 'Wheelie bin'], ['foot-bin', 'Council bin'], ['street-postbox', 'Post box'],
    ['street-phone', 'Phone box'], ['foot-bubbler', 'Bubbler'], ['foot-bikes', 'Bike rack'], ['foot-planter', 'Planter'], ['foot-bollard', 'Bollard'], ['foot-dog', 'Dog'],
  ] },
  { id: 'tall', name: 'Trees and poles', items: [
    ['tree-melaleuca', 'Melaleuca'], ['tree-jacaranda', 'Jacaranda'], ['tree-poinciana', 'Poinciana'], ['tree-fig', 'Fig tree'], ['tree-palm', 'Palm'], ['tree-frangipani', 'Frangipani'], ['street-lamp', 'Street lamp'],
    ['power-pole', 'Power pole'], ['post-street', 'Street sign'], ['post-lights', 'Traffic lights'], ['post-crossing', 'Crossing sign'], ['post-parking', 'Parking sign'], ['bus-stop', 'Bus stop'], ['post-taxi', 'Taxi rank'],
  ] },
  { id: 'road', name: 'Road', items: [
    ['side-street', 'Side street'], ['car-sedan', 'Sedan'], ['car-ute', 'Ute'], ['car-wagon', 'Wagon'], ['car-van', 'Van'], ['car-taxi', 'Taxi'], ['car-bus', 'Bus'], ['car-bike', 'Motorbike'], ['road-crossing', 'Crossing'],
  ] },
  // whole lots, put down with one tap (see lots.js)
  ...LOT_GROUPS.map(([id, name]) => (id === 'house' ? { id, name, items: [...PAINT_STYLES.map((s, i) => [`paint:${i}`, s.name]), ['draw-house', 'Draw a house']] } : { id, name, items: Object.entries(LOTS).filter(([, l]) => l[0] === id).map(([kind, l]) => [kind, l[1]]) })),
  // (the whole houses as stamps: not on the buttons any more, but the street's own houses are still of these kinds)
  { id: 'houselots', name: 'House stamps', hidden: true, items: Object.entries(LOTS).filter(([, l]) => l[0] === 'house').map(([kind, l]) => [kind, l[1]]) },
];
const KINDS = new Map(GROUPS.flatMap((g) => g.items.map(([kind, name]) => [kind, { group: g.id, name }])));
export const isKind = (kind) => KINDS.has(kind);
export const kindName = (kind) => KINDS.get(kind)?.name ?? '';
export const groupOf = (kind) => KINDS.get(kind)?.group;
export const isShop = (kind) => groupOf(kind) === 'shop';
export const tradeOf = (kind) => TRADES.findIndex((t) => `shop-${t.id}` === kind);
/** Something done to a shop, as against a kind of shop. */
export const isAction = (kind) => kind === 'shop-name' || kind === 'shop-shut' || isAdd(kind) || kind === 'add-off' || kind === 'add-auto' || kind === 'add-draw' || kind === 'draw-house' || kind === 'draw-blocks' || kind.startsWith('paint:') || kind.startsWith('mess-');
export const NAME_LONGEST = 28;
export const cleanName = (text) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_LONGEST);
/** What a closed shop has pulled across its front: the same along the whole of it. */
export const shutter = (seed) => (unit('shutter', seed) < 0.6 ? 'gnd-shop-roller' : 'gnd-shop-grille');
/** Vehicles painted in a colour of their own. */
export const painted = (kind) => ['car-sedan', 'car-ute', 'car-wagon', 'car-van', 'car-bike'].includes(kind);
/** Things with lettering on them cannot be turned round. */
const ONE_WAY = new Set(['place-cornershop', 'place-hall', 'place-servo', 'side-street', 'bus-stop', 'car-bus', 'car-taxi', 'post-taxi', 'foot-posters', 'foot-icecream', 'post-street', 'post-parking', 'road-crossing', 'street-postbox']);

/** A freestanding shop front, for a building that has none of its own: this many bays wide. */
export const SHOP_WIDE = 1.6;

/** Where a thing stands: its row (things in one row make room for each other), its foot, how far forward, and size. */
export function stand(kind) {
  if (isYard(kind)) { const { w, h } = PIECES[pieceOf(kind)]; return { row: 'yardtree', y: 0, z: 22.5, w, h }; }
  if (isShop(kind)) return { row: 'shop', y: 0, z: 63, w: SHOP_WIDE, h: 0.97 };
  // (a lot stands back from the footpath, behind whatever is on it)
  if (isLot(kind)) return { row: 'lot', y: 0, z: isPark(kind) ? 21 : 20, w: lotWide(kind), h: LOTS[kind][3] };
  // (a side street is not a thing standing on the road: it is picked up by its mouth)
  if (kind === 'side-street') return { row: 'side', y: -0.6, z: 0, w: SIDE_WIDE, h: 0.6 };
  const { w, h } = PIECES[kind];
  if (kind === 'road-crossing') return { row: 'paint', y: -2.02, z: 70, w, h };
  if (kind.startsWith('car-')) return { row: 'road', y: kind === 'car-bus' ? -1.2 : -1.12, z: 72, w, h };
  if (groupOf(kind) === 'tall') return kind === 'power-pole' || kind === 'bus-stop' ? { row: 'tall', y: -0.12, z: kind === 'bus-stop' ? 69 : 68, w, h } : { row: 'tall', y: -0.08, z: kind.startsWith('tree-') ? 66 : 65, w, h };
  return { row: 'path', y: -0.07, z: 67, w, h };
}
/** How much of the footpath or road a thing takes at its foot: trees spread overhead, but stand on a trunk. */
const footWide = (kind) => { const s = stand(kind); return s.row === 'tall' || s.row === 'yardtree' ? Math.min(s.w, 0.8) : s.w; };
export const snap = (x) => Math.max(0, Math.min(WIDTH, Math.round(x * 4) / 4));
/** Where a thing goes if put at x: most things to the nearest quarter bay; a side street over whole bays. */
export const placeAt = (kind, x) => (kind === 'side-street' ? Math.max(SIDE_WIDE / 2, Math.min(WIDTH - SIDE_WIDE / 2, Math.floor(x) + 0.5)) : snap(x));
/** How far apart a drag lays them. */
export const spacing = (kind) => Math.max(0.5, Math.ceil((footWide(kind) + (stand(kind).row === 'road' ? 0.5 : 0.15)) * 4) / 4);
// (lots may stand side by side, but not run into one another)
const crowd = (a, ax, b, bx, aw = footWide(a), bw = footWide(b)) => { const row = stand(a).row; if (row !== stand(b).row) return false; const both = (aw + bw) / 2; return Math.abs(ax - bx) < (row === 'lot' ? both - LOT_GIVE : both * 0.62); };

/** Whether something already built stands where a lot would go: blocks or a drawn building down at the ground, or a
 *  side street. */
export function lotBlocked(city, kind, x, layer = 0, w) {
  const t = { kind, x, w }; const half = widthOf(t) / 2;
  for (let bay = Math.floor(x - half); bay <= Math.floor(x + half); bay++) {
    if (!lotTakes(t, bay, bay + 1)) continue;
    if (coversColumn(city, bay)) return true;
    for (let y = 0; y < LOT_FLOORS; y++) if (cellAt(city, bay, y, layer)) return true;
  }
  for (const b of city.drawn.values()) { if ((b.layer ?? 0) !== layer) continue; const q = boundsOf(b.parts.flat()); if (q.y0 < LOT_FLOORS && lotTakes(t, q.x0, q.x1)) return true; }
  return false;
}
/**
 * Where a lot tapped in at x goes. Tapped on one that is there, it takes its place. Where it would run into one beside
 * (tapped close to it, or wider than the one it replaces) it moves along to stand next to that one, if there is room.
 */
export function lotSpot(city, kind, x, layer = 0) {
  const at = snap(x); const wide = lotWide(kind); const lots = thingsOn(city, layer).filter((t) => isLot(t.kind));
  const on = lots.find((t) => Math.abs(t.x - x) < widthOf(t) / 2); const others = lots.filter((t) => t !== on);
  for (const t of others.filter((o) => crowd(o.kind, o.x, kind, at)).sort((a, b) => Math.abs(a.x - at) - Math.abs(b.x - at))) {
    const apart = (wide + widthOf(t)) / 2 - LOT_GIVE; const next = at >= t.x ? Math.ceil((t.x + apart) * 4) / 4 : Math.floor((t.x - apart) * 4) / 4;
    if (next >= 0 && next <= WIDTH && Math.abs(next - at) <= wide && (!on || crowd(on.kind, on.x, kind, next, widthOf(on))) && !others.some((o) => crowd(o.kind, o.x, kind, next, widthOf(o))) && !lotBlocked(city, kind, next, layer)) return next;
  }
  return at;
}

export function box(kind, x, w) { const s = stand(kind); const wide = w ?? s.w; return { x0: x - wide / 2, x1: x + wide / 2, y0: s.y, y1: s.y + s.h }; }
/** The part of a thing a finger can pick it up by. */
function grip(kind, x, w) {
  const b = box(kind, x, w); const wide = Math.max(0.36, Math.min(b.x1 - b.x0, stand(kind).row === 'tall' || stand(kind).row === 'yardtree' ? 1.2 : Infinity));
  return { x0: x - wide / 2, x1: x + wide / 2, y0: b.y0 - 0.06, y1: Math.max(b.y1, b.y0 + 0.4) };
}
const within = (b, x, y) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;

export const thingsOn = (city, layer) => [...city.street.values()].filter((t) => t.layer === layer);

/** The fences that two neighbouring houses share: where the ground between two houses (no more than FENCE_GAP bays apart,
 *  with their additions) is shared out between them. [{ x (the middle of the gap), a, b (the two houses), gap }] */
export const FENCE_GAP = 3;
export function fenceLines(city, layer = 0) {
  const houses = thingsOn(city, layer).filter((t) => isLot(t.kind) && LOTS[t.kind][0] === 'house').sort((p, q) => p.x - q.x); const out = [];
  for (let i = 0; i + 1 < houses.length; i++) {
    const a = houses[i]; const b = houses[i + 1]; const from = a.x + widthOf(a) / 2; const to = b.x - widthOf(b) / 2; const gap = to - from;
    if (gap >= -0.01 && gap <= FENCE_GAP) out.push({ x: (from + to) / 2, a, b, gap: Math.max(0, gap) });
  }
  return out;
}
/** Where a yard tree goes: on the nearest fence between two houses if one is within 1.5 bays, else where it is put. */
export function yardSpot(city, x, layer = 0) {
  const near = fenceLines(city, layer).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
  return near && Math.abs(near.x - x) <= 1.5 ? near.x : snap(x);
}

/** A garden bed fits the space it is put in: this wide at most, and not narrower than this. */
export const GARDEN = { min: 0.5, most: 8, margin: 0.04 };
/** The free ground round x on a layer, between what is built or placed there: [from, to] in bays, or null if x is inside
 *  something. (Blocks and drawn buildings count on their lowest two floors, side streets on every floor.) */
export function gapAround(city, x, layer = 0) {
  const spans = [];
  for (const t of thingsOn(city, layer)) if (isLot(t.kind)) spans.push([t.x - widthOf(t) / 2, t.x + widthOf(t) / 2]);
  for (const c of city.cells.values()) if (c.layer === layer && c.y < LOT_FLOORS) spans.push([c.x, c.x + 1]);
  for (const t of city.street.values()) if (t.kind === 'side-street') spans.push([t.x - SIDE_WIDE / 2, t.x + SIDE_WIDE / 2]);
  for (const b of city.drawn.values()) { if ((b.layer ?? 0) !== layer) continue; const q = boundsOf(b.parts.flat()); if (q.y0 < LOT_FLOORS) spans.push([q.x0, q.x1]); }
  let from = 0; let to = WIDTH;
  for (const [a, b] of spans) { if (x > a + 0.02 && x < b - 0.02) return null; if (b <= x + 0.02) from = Math.max(from, b); else if (a >= x - 0.02) to = Math.min(to, a); }
  return [from, to];
}
/** Where a lot tapped in at x goes, and how wide it is: { x, w, tight }. A garden bed in a gap fills it (up to GARDEN.most
 *  wide; in a larger one it keeps its own size, kept clear of what is there); tight: no room. */
export function lotPlace(city, kind, x, layer = 0) {
  const w = lotWide(kind);
  if (kind === 'park-garden') {
    const gap = gapAround(city, x, layer);
    if (gap) {
      const room = gap[1] - gap[0] - GARDEN.margin * 2;
      if (room < GARDEN.min) return { x: snap(x), w: Math.max(0.1, room), tight: true };
      if (room <= GARDEN.most) return { x: (gap[0] + gap[1]) / 2, w: Math.round(room * 100) / 100 };
      const half = w / 2 + GARDEN.margin; return { x: Math.max(gap[0] + half, Math.min(gap[1] - half, snap(x))), w };
    }
  }
  return { x: lotSpot(city, kind, x, layer), w };
}

/** The placed thing under a point: the one furthest forward, then the nearest. */
export function thingAt(city, wx, wy, layer = 0, only = () => true) {
  return thingsOn(city, layer).filter((t) => only(t) && within(grip(t.kind, t.x, isLot(t.kind) ? widthOf(t) : t.w), wx, wy)).sort((a, b) => stand(b.kind).z - stand(a.kind).z || Math.abs(a.x - wx) - Math.abs(b.x - wx))[0] ?? null;
}

/** What the game itself puts along the street, which the Erase tool can take away and a placed thing can replace. */
export const STREET_TYPES = ['wares', 'street', 'tree', 'pole', 'powerpole', 'busstop', 'car'];
// (behind: a building stands at that spot, so the game's poles and trees are only picked up by their feet, and the rest
// of them leaves the building to be tapped)
export function ownAt(links, wx, wy, behind = false) {
  const found = links.filter((l) => STREET_TYPES.includes(l.type) && l.choice !== 'none' && within(grip(l.choice, l.x0 + 0.5), wx, wy) && !(behind && stand(l.choice).row === 'tall' && wy > 0.3));
  return found.sort((a, b) => stand(b.choice).z - stand(a.choice).z)[0] ?? null;
}
/** Whether something of the game's own has to make room for a placed thing. */
// (a bus shelter takes up the footpath as well as its post)
export const givesWay = (link, placed) => STREET_TYPES.includes(link.type) && link.choice !== 'none' && placed.some((t) => !isShop(t.kind) && ((isLot(t.kind) && link.type !== 'car' && Math.abs(t.x - link.x0 - 0.5) < widthOf(t) / 2) || crowd(t.kind, t.x, link.choice, link.x0 + 0.5)
  || (link.choice === 'bus-stop' && stand(t.kind).row === 'path' && Math.abs(t.x - link.x0 - 0.5) < (stand(t.kind).w + PIECES['bus-stop'].w) / 2)));

/** Puts a thing down, taking away whatever placed thing it would stand on. Returns the changes. */
export function addThing(city, kind, x, layer = 0) {
  if (!isKind(kind) || isAction(kind) || !Number.isFinite(x)) return [];
  const put = isLot(kind) ? lotPlace(city, kind, x, layer) : null; const at = put ? put.x : isYard(kind) ? yardSpot(city, x, layer) : placeAt(kind, x); const wide = put && put.w !== lotWide(kind) ? put.w : undefined; const changes = [];
  if (put && (put.tight || lotBlocked(city, kind, at, layer, put.w))) return [];
  let tier = 0;
  for (const t of thingsOn(city, layer)) {
    // (a tree where a tree stands is layered in front of it, not put in its place)
    if (isTree(kind) && isTree(t.kind) && stand(t.kind).row === stand(kind).row && Math.abs(t.x - at) < 0.9) { tier = Math.max(tier, (t.tier ?? 0) + 1); continue; }
    if (!crowd(t.kind, t.x, kind, at, isLot(t.kind) ? widthOf(t) : undefined, put?.w)) continue;
    if (t.kind === kind && t.x === at && t.w === wide) return [];
    changes.push(setStreet(city, t.id, null));
  }
  if (tier > MOST_TIERS) return [];
  if (city.street.size >= MOST_THINGS) return changes;
  const id = city.next++;
  // (some cars face the other way, and some houses are built as the mirror of their neighbours)
  const turned = (kind.startsWith('car-') && unit('facing', id) < 0.3) || (groupOf(kind) === 'house' && unit('mirror', id) < 0.35);
  const made = { id, layer, kind, x: at, ...(tier ? { tier } : {}), ...(groupOf(kind) === 'house' ? { mess: unit('mess', id) < 0.3 ? 2 : 1 } : {}), ...(wide ? { w: wide } : {}), flip: !ONE_WAY.has(kind) && !isShop(kind) && turned, look: painted(kind) ? Math.floor(unit('paint', id) * PAINTS.length) : isShop(kind) ? Math.floor(unit('front', id) * FRONTS.length) : lotColours(kind) ? Math.floor(unit('lot', id) * lotColours(kind).length) : 0 };
  changes.push(setStreet(city, id, made));
  return changes;
}

/** Taps a placed thing round to its next look: another shop front, another colour, or facing the other way. */
export function turnThing(city, id) {
  const t = city.street.get(id); if (!t) return { changes: [], label: '' };
  let after; let label;
  if (isShop(t.kind) && t.shut) { after = { ...t }; delete after.shut; label = 'Open'; }
  else if (isShop(t.kind)) { const look = (t.look + 1) % FRONTS.length; after = { ...t, look }; label = PIECE_NAMES[FRONTS[look]]; }
  else if (painted(t.kind) || lotColours(t.kind)) {
    // round the colours one way, then the same facing the other
    const many = (lotColours(t.kind) ?? PAINTS).length; const look = (t.look + 1) % many; after = { ...t, look, flip: look === 0 && !ONE_WAY.has(t.kind) ? !t.flip : t.flip }; label = `${kindName(t.kind)}: colour ${look + 1} of ${many}`;
  } else if (!ONE_WAY.has(t.kind)) { after = { ...t, flip: !t.flip }; label = `${kindName(t.kind)} turned round`; }
  else return { changes: [], label: kindName(t.kind) };
  return { changes: [setStreet(city, id, after)], label };
}

export function moveThing(city, id, x) {
  const t = city.street.get(id); if (!t || placeAt(t.kind, x) === t.x) return [];
  // (a lot stops where it would run into another, or into something built)
  if (isLot(t.kind)) { const at = placeAt(t.kind, x); if (lotBlocked(city, t.kind, at, t.layer, t.w) || thingsOn(city, t.layer).some((o) => o.id !== id && isLot(o.kind) && crowd(o.kind, o.x, t.kind, at, widthOf(o), widthOf(t)))) return []; }
  return [setStreet(city, id, { ...t, x: placeAt(t.kind, x) })];
}
export const removeThing = (city, id) => (city.street.has(id) ? [setStreet(city, id, null)] : []);

/**
 * The shop at a spot: { thing } for one given to a drawn building, { section, id } for the foot of a row of blocks
 * (tapped anywhere up its front), { drawn } for a drawn building without one, or null.
 */
export function shopAt(city, dressed, wx, wy, layer = 0) {
  if (wy < -0.6) return null;
  const there = thingAt(city, wx, wy, layer);
  if (there && isShop(there.kind)) return { thing: there };
  const drawn = wy < 3 && drawnAt(city, wx, Math.max(0.05, Math.min(wy, 0.5)), layer);
  if (drawn) {
    const own = thingsOn(city, layer).find((t) => isShop(t.kind) && Math.abs(t.x - wx) <= SHOP_WIDE / 2);
    return own ? { thing: own } : { drawn };
  }
  const x = Math.floor(wx);
  const spot = cellAt(city, x, 0, layer) && dressed.spots.get(key(layer, x, 0));
  const section = spot && dressed.sections.get(spot.section);
  return section ? { section, id: spot.section } : null;
}
const trading = (at) => !!at && (!!at.thing || at.section?.look.trade !== undefined);

/**
 * Opens a shop of the chosen kind on whatever stands at a spot. A row of blocks takes it over (tapped again, it tries
 * another front); a drawn building, which has no shop front of its own, is given one. 'shop-shut' shuts or opens the
 * shop that is there; 'shop-name' hands it back as ask, for its name to be typed and given to nameShop.
 */
export function openShop(city, dressed, kind, wx, wy, layer = 0) {
  const trade = tradeOf(kind); if (trade < 0 && !isAction(kind)) return { changes: [], label: '' };
  const at = shopAt(city, dressed, wx, wy, layer);
  // (whether a trade keeps its shutters down at this hour, left to itself)
  const late = (t) => !!dressed.closed?.has(t);
  /** Opens a shut shop of your own, holding it open if the hour would shut it. */
  const opened = (thing, t) => { const after = { ...thing }; if (late(t)) after.shut = false; else delete after.shut; return { changes: [setStreet(city, after.id, after)], label: late(t) ? 'Open late' : 'Open' }; };
  if (isAction(kind)) {
    if (!trading(at)) return { changes: [], label: kind === 'shop-name' ? 'Tap a shop to name its sign' : 'Tap a shop to shut or open it' };
    if (kind === 'shop-name') return { changes: [], label: '', ask: at };
    if (at.thing) {
      const t = tradeOf(at.thing.kind);
      if (at.thing.shut ?? late(t)) return opened(at.thing, t);
      return { changes: [setStreet(city, at.thing.id, { ...at.thing, shut: true })], label: 'Shut' };
    }
    const t = at.section.look.trade; const pref = { ...city.prefs.get(at.id), trade: t }; const was = at.section.look.shut;
    if (!was) pref.shut = 1; else if (late(t)) pref.shut = 0; else delete pref.shut;
    return { changes: setPref(city, at.id, pref), label: !was ? 'Shut' : late(t) ? 'Open late' : 'Open' };
  }
  const asleep = late(trade) ? `${kindName(kind)}: shut at this hour. Tap again to open it` : kindName(kind);
  if (at?.thing) {
    if (at.thing.kind === kind) return at.thing.shut ?? late(trade) ? opened(at.thing, trade) : turnThing(city, at.thing.id);
    // (another trade takes down the old name)
    const after = { ...at.thing, kind }; delete after.name; delete after.shut;
    return { changes: [setStreet(city, after.id, after)], label: asleep };
  }
  if (at?.drawn) return { changes: addThing(city, kind, wx, layer), label: asleep };
  if (!at) return { changes: [], label: wy < -0.6 ? '' : 'Shops go on the ground floor of a building' };
  const { section } = at; const pref = { ...city.prefs.get(at.id) }; const changes = [];
  const same = section.look.trade === trade; let label = same ? kindName(kind) : asleep;
  if (!same) delete pref.name;
  else if (!section.look.shut) { pref.ground = FRONTS[(FRONTS.indexOf(section.look.shop) + 1) % FRONTS.length]; label = PIECE_NAMES[pref.ground]; }
  else label = late(trade) ? 'Open late' : 'Open';
  if (same && section.look.shut && late(trade)) pref.shut = 0; else if (!(same && pref.shut === 0)) delete pref.shut;
  pref.trade = trade;
  // bays that had their own front follow the shop again
  for (const c of section.cells) if (c.y === 0 && c.set.window !== undefined) changes.push(...setDetail(city, c.x, c.y, 'window', null, layer));
  changes.push(...setPref(city, at.id, pref));
  return { changes, label };
}

/** Words for a billboard or a painted wall, as two lines: split at a slash if there is one, otherwise between words
 *  so that the two come out about as long as each other. One word alone is the second, larger line. */
export function signLines(text) {
  const clean = cleanName(text); const slash = clean.indexOf('/');
  if (slash >= 0) return [clean.slice(0, slash).trim(), clean.slice(slash + 1).trim()];
  const words = clean.split(' '); if (words.length < 2) return ['', clean];
  let at = 1; let best = Infinity;
  for (let i = 1; i < words.length; i++) { const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length); if (d < best) { best = d; at = i; } }
  return [words.slice(0, at).join(' '), words.slice(at).join(' ')];
}
/** The sign under a point that can be written on (a shop's own goes with its shop): the one furthest forward, as a
 *  placed piece, or null. */
export function signAt(items, wx, wy) {
  let found = null;
  for (const i of items) if (i.sign && wx >= i.x && wx <= i.x + i.w && wy >= i.y && wy <= i.y + i.h && (!found || i.z >= found.z)) found = i;
  return found;
}
/** Writes on such a sign, by what it is remembered by. Empty words give it back the game's own. Returns the changes. */
export function writeSign(city, by, text) {
  const words = cleanName(text);
  if (by.startsWith('t:')) {
    const t = city.street.get(Number(by.slice(2))); if (!t || (t.name ?? '') === words) return [];
    const after = { ...t, name: words }; if (!words) delete after.name;
    return [setStreet(city, t.id, after)];
  }
  if (!by.startsWith('w:') || (city.prefs.get(by) ?? '') === words) return [];
  return setPref(city, by, words || null);
}

/** Writes a shop's sign. An empty name gives it back the game's own. */
export function nameShop(city, at, text) {
  if (!trading(at)) return [];
  const name = cleanName(text);
  if (at.thing) {
    const t = city.street.get(at.thing.id); if (!t || (t.name ?? '') === name) return [];
    const after = { ...t, name }; if (!name) delete after.name;
    return [setStreet(city, t.id, after)];
  }
  const pref = { ...city.prefs.get(at.id) }; if ((pref.name ?? '') === name) return [];
  pref.trade = at.section.look.trade; if (name) pref.name = name; else delete pref.name;
  return setPref(city, at.id, pref);
}

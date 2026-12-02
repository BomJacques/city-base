// An evolving city: left to itself, the street builds more of itself, a little at a time. It starts in the furthest rows
// and comes forward as they fill; new buildings go up in gaps, then grow wider and taller, taller towards the middle and
// as the city matures; houses, park things and small buildings fill spaces between. It only ever adds to what it built
// itself (its blocks are marked `auto`): a building that has anything of yours in it is left alone, and so is everything
// you built, so you can delete or add to what it made, and it will go round.
// The houses change too, now and then, whoever built them: people add to them (a shed, a carport, a verandah), lawns grow
// and are mown, and tidy and messy spread, a house taking after its neighbours (a run-down one drags the next doors down
// faster than a tidy one lifts them). No drawing and no browser here.
import { WIDTH, HEIGHT, LAYERS, addBlock, cellAt, joined, coversColumn, coversLot, setStreet } from './city.js';
import { LOTS, isLot, lotWide, widthOf } from './lots.js';
import { addThing, lotBlocked, thingsOn } from './street.js';
import { ADDS, messOf, grassOf, MESS_MOST } from './adds.js';
import { addToHouse, isHouse } from './house.js';
import { unit } from './random.js';

/** Seconds between one thing being built and the next, for each pace. */
export const EVOLVE_PACES = { slow: 14, steady: 6, fast: 2 };
export const EVOLVE_NAMES = [['off', 'Off'], ['slow', 'Slow'], ['steady', 'Steady'], ['fast', 'Fast']];
/** It stops growing at this many blocks, so that a city left running for a very long time stays light enough to run. */
export const EVOLVE_MOST = 4000;
/** How much of the ground of each layer (front to back) is built on before the rows nearer than it get their turn. */
const WANT = [0.3, 0.45, 0.5, 0.55, 0.55];
/** The widest a building it makes goes, in bays. */
const WIDEST = 6;

const HOUSES = Object.keys(LOTS).filter((k) => LOTS[k][0] === 'house');
const PARKS = Object.keys(LOTS).filter((k) => LOTS[k][0] === 'park' && k !== 'park-garden');
const PLACES = Object.keys(LOTS).filter((k) => LOTS[k][0] === 'place');

const roll = (city, ...parts) => unit('evolve', city.next, ...parts);
// ---- the houses ----
/** How far along the street a neighbour counts, in bays. */
const NEAR = 8;
const housesOn = (city, layer) => thingsOn(city, layer).filter(isHouse);
/** Mess spreads: a house moves one step towards the average of the houses near it. */
function spread(city, layer) {
  const houses = housesOn(city, layer); if (houses.length < 2) return [];
  const t = houses[Math.floor(homeRoll(city, 'who', layer) * houses.length)];
  const near = houses.filter((o) => o !== t && Math.abs(o.x - t.x) < NEAR);
  if (!near.length) return [];
  const avg = near.reduce((n, o) => n + messOf(o), 0) / near.length; const here = messOf(t); const worst = Math.max(...near.map(messOf));
  // (the worst house near counts for more going down than the best does going up)
  const pull = avg * 0.6 + worst * 0.4 > here + 0.5 ? 1 : avg < here - 0.9 && homeRoll(city, 'lift', layer) < 0.6 ? -1 : 0;
  if (!pull || (pull > 0 && homeRoll(city, 'slip', layer) > 0.7)) return [];
  return [setStreet(city, t.id, { ...t, mess: Math.max(0, Math.min(MESS_MOST, here + pull)) })];
}
/** Someone adds to a house: a messier house gets a shed or a lean-to, a tidy one a verandah or a granny flat. */
function add(city, layer) {
  const houses = housesOn(city, layer); if (!houses.length) return [];
  const t = houses[Math.floor(homeRoll(city, 'adder', layer) * houses.length)]; const m = messOf(t);
  // (a house in good order gets a proper extension, a carport or a granny flat; one that has been let go gets tin sheds and lean-tos)
  const list = m >= 3 ? ['add-shed', 'add-leanto', 'add-tank', 'add-shed', 'add-leanto'] : ['add-extension', 'add-extension', 'add-extension', 'add-carport', 'add-carport', 'add-granny', 'add-verandah', 'add-shed', 'add-tank', 'add-trampoline', 'add-hoist'];
  const kind = list[Math.floor(homeRoll(city, 'kind', layer) * list.length)];
  // (a verandah or yard thing already there would be taken off: leave it)
  if ((t.adds ?? []).some((a) => a.k === kind) && ADDS[kind][1] !== 'side') return [];
  // (restraint: the more a house already has, the less likely it gets more, and a house with a lot on it is left to settle)
  const have = (t.adds ?? []).length; if (homeRoll(city, 'enough', layer) < Math.min(0.92, have * 0.14)) return [];
  const side = homeRoll(city, 'side', layer) < 0.5 ? -1 : 1;
  return addToHouse(city, kind, t.x + side * Math.max(0.2, widthOf(t) / 2 - 0.3), 0.5, layer).changes;
}
/** Lawns: where the house is kept up the lawn is mown when it gets long; where it is not, it grows. */
function lawns(city, layer) {
  const houses = housesOn(city, layer); if (!houses.length) return [];
  const t = houses[Math.floor(homeRoll(city, 'lawn', layer) * houses.length)]; const g = grassOf(t); const m = messOf(t);
  // (a kept-up lawn grows a little and is mown again; a neglected one only grows)
  if (m <= 2) return g >= 2 ? [setStreet(city, t.id, { ...t, grass: 0 })] : homeRoll(city, 'grow', layer) < 0.5 ? [setStreet(city, t.id, { ...t, grass: g + 1 })] : [];
  return g < 3 && homeRoll(city, 'grow', layer) < 0.7 ? [setStreet(city, t.id, { ...t, grass: g + 1 })] : [];
}
const homeRoll = (city, ...parts) => unit('evolvehome', city.next, city.settings.age ?? 0, ...parts);
/** Now and then a step for the houses instead of the buildings: changes, or none. */
function homeStep(city) {
  const layers = [...new Set([...city.street.values()].filter(isHouse).map((t) => t.layer))].sort();
  if (!layers.length || homeRoll(city, 'homes') > 0.4) return [];
  const layer = layers[Math.floor(homeRoll(city, 'which') * layers.length)];
  const order = [['spread', 3, spread], ['add', 4, add], ['lawns', 1.2, lawns]].map(([name, weight, fn]) => [-Math.log(homeRoll(city, name, layer) + 1e-9) / weight, fn]).sort((a, b) => a[0] - b[0]);
  for (const [, fn] of order) { const changes = fn(city, layer); if (changes.length) return changes; }
  return [];
}

const middle = (x) => 1 - Math.abs(x - WIDTH / 2) / (WIDTH / 2);

/** Whether a bay of a layer has nothing at the ground: no block, lot, drawn building or side street. */
const free = (city, x, layer) => x >= 0 && x < WIDTH && !cellAt(city, x, 0, layer) && !coversColumn(city, x) && !coversLot(city, x, 0, layer) && !lotBlocked(city, 'park-garden', x + 0.5, layer, 0.9);
/** The runs of free bays on a layer, as [from, how many], at least `least` long. */
function runs(city, layer, least) {
  const out = []; let x = 0;
  while (x < WIDTH) { if (!free(city, x, layer)) { x++; continue; } let e = x; while (e < WIDTH && free(city, e, layer)) e++; if (e - x >= least) out.push([x, e - x]); x = e; }
  return out;
}
/** How much of each layer's ground is built on, 0 to 1. */
function fills(city) {
  const cols = Array.from({ length: LAYERS }, () => new Set());
  for (const c of city.cells.values()) if (c.y === 0) cols[c.layer].add(c.x);
  for (const t of city.street.values()) if (isLot(t.kind)) for (let x = Math.floor(t.x - widthOf(t) / 2 + 0.01); x < t.x + widthOf(t) / 2 - 0.01; x++) cols[t.layer]?.add(x);
  return cols.map((s) => s.size / WIDTH);
}
/** The buildings of a layer that it made all of itself, as lists of blocks. */
function ownBuildings(city, layer) {
  const seen = new Set(); const out = [];
  for (const c of city.cells.values()) {
    if (c.layer !== layer || c.y !== 0 || seen.has(c)) continue;
    const b = joined(city, c); for (const o of b) seen.add(o);
    if (b.every((o) => o.auto)) out.push(b);
  }
  return out;
}
const marked = (changes) => { for (const c of changes) if (c.after && !c.street) c.after.auto = true; return changes; };
const stack = (city, layer, x, floors, style) => { const out = []; for (let y = 0; y < floors; y++) { const got = addBlock(city, x, y, style, layer); if (!got.length) break; out.push(...got); } return marked(out); };
/** The tallest a building may go: more towards the middle of the street, and more the older the city (a floor more for
 *  every 150 steps it has had, so a city left running never quite comes to a stop). */
let own = 0; let age = 0; // (how many blocks it has made, and how many steps it has had: set at the start of each step)
const tallest = (city, x) => Math.min(HEIGHT - 1, 1 + Math.round(middle(x) ** 1.4 * (1 + 8 * Math.min(1, own / 300))) + Math.floor(age / 150));

function seed(city, layer) {
  const list = runs(city, layer, 2); if (!list.length) return [];
  const [x0, len] = list[Math.floor(roll(city, 'run', layer) * list.length)];
  const w = Math.min(len, 2 + Math.floor(roll(city, 'wide', layer) * 3));
  let at = x0 + Math.floor(roll(city, 'at', layer) * (len - w + 1));
  // (a lane left between buildings where there is room, and no joining on to anyone else's)
  const other = (x) => { const c = cellAt(city, x, 0, layer); return c && !c.auto; };
  if (other(at - 1)) { if (at + w < x0 + len) at++; else return []; }
  if (other(at + w)) { if (at > x0) at--; else return []; }
  if (other(at - 1) || other(at + w)) return [];
  const m = at + w / 2; const c = middle(m); const r = roll(city, 'style', layer);
  const style = r < 0.06 ? 'health' : c > 0.5 && r < 0.2 + c * 0.45 ? 'business' : 'home';
  const floors = roll(city, 'floors', layer) < 0.25 ? 2 : 1;
  const out = []; for (let x = at; x < at + w; x++) out.push(...stack(city, layer, x, floors, style));
  return out;
}
function rise(city, layer) {
  const list = ownBuildings(city, layer).filter((b) => b.some((o) => o.y + 1 < tallest(city, o.x)));
  if (!list.length) return [];
  const b = list[Math.floor(roll(city, 'which', layer) * list.length)]; const top = Math.max(...b.map((o) => o.y));
  const out = [];
  for (const o of b) if (o.y === top && top + 1 < tallest(city, o.x) && top + 1 < HEIGHT) out.push(...marked(addBlock(city, o.x, top + 1, o.style, layer)));
  return out;
}
function widen(city, layer) {
  const list = ownBuildings(city, layer).filter((b) => new Set(b.filter((o) => o.y === 0).map((o) => o.x)).size < WIDEST);
  if (!list.length) return [];
  const b = list[Math.floor(roll(city, 'which', layer) * list.length)]; const xs = b.filter((o) => o.y === 0).map((o) => o.x);
  const side = roll(city, 'side', layer) < 0.5 ? -1 : 1; const edge = side < 0 ? Math.min(...xs) : Math.max(...xs); const nx = edge + side;
  if (!free(city, nx, layer) || cellAt(city, nx + side, 0, layer)) return [];
  const floors = b.filter((o) => o.x === edge).length; const style = b[0].style;
  return stack(city, layer, nx, Math.min(floors, tallest(city, nx)), style);
}
function lot(city, layer) {
  const r = roll(city, 'kind', layer); const list = r < 0.6 ? HOUSES : r < 0.85 ? PARKS : PLACES;
  const kind = list[Math.floor(roll(city, 'what', layer) * list.length)]; const w = lotWide(kind);
  const where = runs(city, layer, Math.ceil(w + 0.4)); if (!where.length) return [];
  const [x0, len] = where[Math.floor(roll(city, 'spot', layer) * where.length)];
  const x = Math.round((x0 + w / 2 + 0.1 + roll(city, 'along', layer) * (len - w - 0.2)) * 4) / 4;
  if (lotBlocked(city, kind, x, layer)) return [];
  if (thingsOn(city, layer).some((t) => isLot(t.kind) && Math.abs(t.x - x) < (widthOf(t) + w) / 2 + 0.05)) return [];
  const got = addThing(city, kind, x, layer);
  return got.some((c) => c.before) ? [] : got;
}

/**
 * One small step of the city's own building: the changes (empty if there is nothing it can add). The same city and the
 * same moment give the same step.
 */
export function evolveStep(city) {
  age = city.settings.age = (city.settings.age ?? 0) + 1;
  const home = homeStep(city); if (home.length) return home;
  if (city.cells.size >= EVOLVE_MOST) return [];
  own = 0; for (const c of city.cells.values()) if (c.auto) own++;
  // (the older the city, the more of the ground it fills, so that it does not come to a stop)
  const more = 0.4 * Math.min(1, Math.max(own, age) / 1500);
  const fill = fills(city); const open = []; for (let l = LAYERS - 1; l >= 0; l--) if (fill[l] < WANT[l] + more) open.push(l);
  // (the furthest layer that is not yet built up, mostly; sometimes one nearer, so it does not go row by row)
  const first = open.length ? (roll(city, 'layer') < 0.78 ? open[0] : open[Math.floor(roll(city, 'mix') * open.length)]) : Math.floor(roll(city, 'any') * LAYERS);
  const layers = [first, ...(open.length ? open : [0, 1, 2, 3, 4]).filter((l) => l !== first)];
  for (const layer of layers) {
    const sparse = fill[layer] < 0.12;
    const doing = open.includes(layer)
      ? [['seed', sparse ? 5 : 2], ['rise', 3], ['widen', 2], ['lot', 1.5]] : [['rise', 3], ['widen', 1]];
    const order = doing.map(([name, weight]) => [name, -Math.log(roll(city, name, layer) + 1e-9) / weight]).sort((a, b) => a[1] - b[1]).map(([name]) => name);
    for (const name of order) {
      const changes = { seed, rise, widen, lot }[name](city, layer);
      if (changes.length) return changes;
    }
  }
  return [];
}

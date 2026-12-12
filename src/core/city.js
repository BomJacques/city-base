// The city itself: blocks on a grid, one window bay wide and one floor high. No drawing and no browser here.
// x counts bays from the left end of the district, y counts floors up from the street (0 is the ground floor).
// Every edit is a list of changes { key, before, after }, so that it can be undone. A change marked pref is to one of the
// remembered choices (a section's facade, or something between buildings) rather than to a block.
import { unit } from './random.js';
import { STYLES, FAMILY_IDS, FAMILIES, blockStyle, stageOf } from './styles.js';
import { isLot, lotTakes, LOT_FLOORS } from './lots.js';
import { isAdd } from './adds.js';

export const WIDTH = 96;
export const HEIGHT = 40;
export const LAYERS = 5;
export const DRAWN_KINDS = 4; // Quick buildings come in four styles of four colours
export const SKETCH_KINDS = 3; // Pen buildings come in three colours each
export const SKETCH_STYLE_COUNT = 6; // and six styles: Brick, Flats and Office, then three houses (Timber, Fibro and Brick)
export const VERSION = 1;
export const SUPPORT_CHOICES = ['auto', 'steel', 'timber', 'iron'];

export const key = (layer, x, y) => `${layer},${x},${y}`;
export const inside = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT;
// (insides: what has been built down each side street, by the side street's number: { at: where it was, city })
export const createCity = (name = 'My street') => ({ name, cells: new Map(), prefs: new Map(), drawn: new Map(), street: new Map(), insides: new Map(), next: 1, settings: { support: 'auto', connect: true, things: true, fill: 'all' } });
export const cellAt = (city, x, y, layer = 0) => city.cells.get(key(layer, x, y));
/** How many bays a side street takes (see sidestreet.js), and whether one runs through a column of bays. Nothing is
 *  built there, on any row. */
export const SIDE_WIDE = 3;
export const coversColumn = (city, x) => { for (const t of city.street.values()) if (t.kind === 'side-street' && x + 1 > t.x - SIDE_WIDE / 2 && x < t.x + SIDE_WIDE / 2) return true; return false; };

/** Whether a house, park or small building stands where a block would go. */
export const coversLot = (city, x, y, layer = 0) => { if (y >= LOT_FLOORS) return false; for (const t of city.street.values()) if (t.layer === layer && isLot(t.kind) && lotTakes(t, x, x + 1)) return true; return false; };

const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** How many bays a section of one style grows to before the next one starts: each section has its own. */
export const wingWidth = (style, wing) => { const [low, high] = blockStyle(style).wingWidth; return low + Math.floor(unit('wingwidth', style, wing) * (high - low + 1)); };

/**
 * Which section a new block belongs to, and its colour. Buildings are made of sections a few bays wide, each with its own
 * windows, parapet and shopfront. A block on top of (or under) one of its own style carries that section on; beside one,
 * it widens the section until it is wide enough, then starts the next in the same colour. Nothing already built changes.
 */
function section(city, cell) {
  const { layer, x, y, style, order } = cell;
  const near = (dx, dy) => { const o = cellAt(city, x + dx, y + dy, layer); return o && o.style === style ? o : null; };
  const stacked = near(0, -1) ?? near(0, 1);
  if (stacked) return { wing: stacked.wing, colour: stacked.colour };
  const beside = [near(-1, 0), near(1, 0)].filter(Boolean).sort((a, b) => a.order - b.order);
  for (const n of beside) {
    const columns = new Set([x]);
    for (const c of city.cells.values()) if (c.layer === layer && c.style === style && c.wing === n.wing) columns.add(c.x);
    if (columns.size <= wingWidth(style, n.wing)) return { wing: n.wing, colour: n.colour };
  }
  return { wing: order, colour: beside[0]?.colour ?? Math.floor(unit('colour', style, x, y) * blockStyle(style).walls.length) };
}

/** The cells of the same style joined to this one, side to side or floor to floor. */
export function joined(city, start) {
  const seen = new Set([start]); const list = [start];
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    for (const [dx, dy] of SIDES) {
      const o = cellAt(city, c.x + dx, c.y + dy, c.layer);
      if (o && o.style === c.style && !seen.has(o)) { seen.add(o); list.push(o); }
    }
  }
  return list;
}

/**
 * The city as it is to be dressed: every block of a growing family takes the kind its building has grown into, by the
 * highest floor of all that touches it (see grown.js). Blocks of other styles are as they are.
 */
export function grown(city) {
  let cells = null; const seen = new Set();
  for (const [k, c] of city.cells) {
    if (!Object.hasOwn(FAMILIES, c.style) || seen.has(c)) continue;
    const building = joined(city, c); const style = stageOf(c.style, 1 + Math.max(...building.map((o) => o.y)));
    cells ??= new Map(city.cells);
    for (const o of building) { seen.add(o); cells.set(key(o.layer, o.x, o.y), { ...o, style }); }
  }
  return cells ? { ...city, cells } : city;
}

/** Every building on a layer: matching blocks that touch are one. The oldest block names it. */
export function buildings(city, layer = 0) {
  const seen = new Set(); const out = [];
  for (const cell of city.cells.values()) {
    if (cell.layer !== layer || seen.has(cell)) continue;
    const cells = joined(city, cell);
    for (const c of cells) seen.add(c);
    const oldest = cells.reduce((a, b) => (b.order < a.order ? b : a));
    let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
    for (const c of cells) { x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); }
    out.push({ id: oldest.order, style: oldest.style, cells, x0, x1, y0, y1 });
  }
  return out.sort((a, b) => a.id - b.id);
}

const put = (city, k, cell) => { if (cell) city.cells.set(k, cell); else city.cells.delete(k); };

/** Replaces one place on the grid and notes the change. */
function change(city, changes, k, after) {
  const before = city.cells.get(k) ?? null;
  put(city, k, after);
  changes.push({ key: k, before, after });
}

/** Adds a block. Returns the changes, or an empty list if the place is taken or off the grid. */
export function addBlock(city, x, y, style, layer = 0) {
  if (!inside(x, y) || !blockStyle(style) || cellAt(city, x, y, layer) || coversColumn(city, x) || coversLot(city, x, y, layer)) return [];
  const changes = []; const cell = { layer, x, y, style, order: city.next++ };
  change(city, changes, key(layer, x, y), { ...cell, ...section(city, cell), set: {} });
  return changes;
}

/** Puts a block down exactly as given (a saved building being stamped), if its place is free. */
export function placeBlock(city, cell) {
  if (!inside(cell.x, cell.y) || cellAt(city, cell.x, cell.y, cell.layer) || coversColumn(city, cell.x) || coversLot(city, cell.x, cell.y, cell.layer)) return [];
  const changes = []; change(city, changes, key(cell.layer, cell.x, cell.y), cell); return changes;
}

/** The style a new block takes. choice: a style, or 'height' (shops at the street, flats above, offices higher up), or
 *  'surprise' (whatever it touches carries on; a new building is anyone's guess). */
export function styleFor(city, choice, x, y, layer = 0) {
  if (choice === 'height') return y < 2 ? 'brick' : y < 6 ? 'flats' : 'office';
  if (choice !== 'surprise') return choice;
  const near = cellAt(city, x, y - 1, layer) ?? cellAt(city, x - 1, y, layer) ?? cellAt(city, x + 1, y, layer) ?? cellAt(city, x, y + 1, layer);
  if (near && unit('surprise', x, y, city.next) < 0.85) return near.style;
  return FAMILY_IDS[Math.floor(unit('surprisewhat', x, y, city.next) * FAMILY_IDS.length)];
}

export function removeBlock(city, x, y, layer = 0) {
  if (!cellAt(city, x, y, layer)) return [];
  const changes = []; change(city, changes, key(layer, x, y), null); return changes;
}

/** Fixes one detail of a block ('window', 'extra' or 'pipe'); null hands it back to the game. */
export function setDetail(city, x, y, name, value, layer = 0) {
  const cell = cellAt(city, x, y, layer); if (!cell) return [];
  const set = { ...cell.set }; if (value === null) delete set[name]; else set[name] = value;
  const changes = []; change(city, changes, key(layer, x, y), { ...cell, set }); return changes;
}

const keep = (city, k, value) => { if (value === null) city.prefs.delete(k); else city.prefs.set(k, value); };

/** Remembers a choice for a section ('s:...', an object) or for a link between buildings ('l:...', a word); null forgets it. */
export function setPref(city, k, after) {
  const before = city.prefs.get(k) ?? null; keep(city, k, after); return [{ pref: true, key: k, before, after }];
}

/** Whether anything has been built or put down on a street. */
export const hasBuilt = (city) => !!city && (city.cells.size > 0 || city.drawn.size > 0 || city.street.size > 0);
/**
 * The street down a side street: a city of its own, made empty the first time. It stays with its side street when that
 * is moved. If the street was erased, one laid again in the same place finds what was there.
 */
export function insideCity(main, id) {
  const t = main.street.get(id); if (!t) return null;
  let q = main.insides.get(id);
  if (!q) {
    const left = [...main.insides].find(([k, o]) => !main.street.has(k) && o.at === t.x);
    if (left) { main.insides.delete(left[0]); q = left[1]; } else { q = { at: t.x, city: createCity('Side street') }; q.city.settings = { ...main.settings }; }
    main.insides.set(id, q);
  }
  q.at = t.x; return q.city;
}
const keepInside = (city, id, q) => { if (q) city.insides.set(id, q); else city.insides.delete(id); };

/** Takes everything down, as one change that can be undone. */
export function clearAll(city) {
  const changes = []; for (const k of [...city.cells.keys()]) change(city, changes, k, null);
  for (const k of [...city.prefs.keys()]) changes.push(...setPref(city, k, null));
  for (const id of [...city.drawn.keys()]) changes.push(setDrawn(city, id, null));
  for (const id of [...city.street.keys()]) changes.push(setStreet(city, id, null));
  // (and what is down its side streets)
  for (const [id, q] of [...city.insides]) { keepInside(city, id, null); changes.push({ inside: true, key: id, before: q, after: null }); }
  return changes;
}

const keepDrawn = (city, id, b) => { if (b) city.drawn.set(id, b); else city.drawn.delete(id); };
/** Puts, replaces or (with null) removes one drawn building. A building is never altered, only replaced. */
export function setDrawn(city, id, after) { const before = city.drawn.get(id) ?? null; keepDrawn(city, id, after); return { drawn: true, key: id, before, after }; }

const keepStreet = (city, id, t) => { if (t) city.street.set(id, t); else city.street.delete(id); };
/** Puts, replaces or (with null) takes away one thing placed on the street (see street.js). */
export function setStreet(city, id, after) { const before = city.street.get(id) ?? null; keepStreet(city, id, after); return { street: true, key: id, before, after }; }

const redo = (city, c, value) => (c.pref ? keep : c.drawn ? keepDrawn : c.street ? keepStreet : c.inside ? keepInside : put)(city, c.key, value);
export function applyChanges(city, changes) { for (const c of changes) redo(city, c, c.after); }
export function revertChanges(city, changes) { for (let i = changes.length - 1; i >= 0; i--) redo(city, changes[i], changes[i].before); }

// ---- saving: plain readable JSON ----
const short = (line) => line.map(([x, y]) => [Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
const isLine = (l, least) => Array.isArray(l) && l.length >= least && l.length <= 4000 && l.every((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]) && q[0] >= -1 && q[0] <= WIDTH + 1 && q[1] >= -1 && q[1] <= HEIGHT + 1);
export function toData(city) {
  const cells = [...city.cells.values()].sort((a, b) => a.order - b.order).map(({ layer, x, y, style, wing, colour, order, set, auto }) => ({ layer, x, y, style, wing, colour, order, ...(Object.keys(set).length ? { set: { ...set } } : {}), ...(auto ? { auto: true } : {}) }));
  const prefs = Object.fromEntries([...city.prefs].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, typeof v === 'object' ? { ...v } : v]));
  const drawn = [...city.drawn.values()].sort((a, b) => a.order - b.order).map((b) => ({ ...b, parts: b.parts.map(short), ...(b.lasso ? { lasso: { level: b.lasso.level, raw: short(b.lasso.raw) } } : {}) }));
  const street = [...city.street.values()].sort((a, b) => a.id - b.id).map((t) => ({ ...t }));
  const insides = [...city.insides].filter(([, q]) => hasBuilt(q.city)).sort(([a], [b]) => a - b).map(([id, q]) => ({ id, at: city.street.get(id)?.x ?? q.at, city: toData(q.city) }));
  return { app: 'longland-st', version: VERSION, name: city.name, settings: { ...city.settings }, cells, prefs, ...(drawn.length ? { drawn } : {}), ...(street.length ? { street } : {}), ...(insides.length ? { insides } : {}) };
}

/** A city from saved data. Anything that makes no sense is left out; null if it is not a city at all. */
export function fromData(data, down = false) {
  if (!data || data.app !== 'longland-st' || !Array.isArray(data.cells) || data.version > VERSION) return null;
  const city = createCity(typeof data.name === 'string' ? data.name.slice(0, 60) : 'My street');
  if (SUPPORT_CHOICES.includes(data.settings?.support)) city.settings.support = data.settings.support;
  if (data.settings?.connect === false) city.settings.connect = false;
  if (data.settings?.things === false) city.settings.things = false;
  // (how many steps the evolving city has had: see evolve.js)
  if (Number.isInteger(data.settings?.age) && data.settings.age > 0) city.settings.age = Math.min(data.settings.age, 1e7);
  // (how much building goes in under things held in the air: see infill.js)
  if (['half', 'short', 'none'].includes(data.settings?.fill)) city.settings.fill = data.settings.fill;
  // remembered choices: what each may hold is checked again where it is used
  for (const [k, v] of Object.entries(data.prefs && typeof data.prefs === 'object' ? data.prefs : {})) {
    if (k.startsWith('l:') && typeof v === 'string') city.prefs.set(k, v);
    else if (k.startsWith('w:') && typeof v === 'string' && v) city.prefs.set(k, v.slice(0, 28));
    else if (k.startsWith('s:') && v && typeof v === 'object') city.prefs.set(k, Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'string' || Number.isInteger(x))));
  }
  for (const c of data.cells) {
    if (!c || !blockStyle(c.style) || !inside(c.x, c.y) || !Number.isInteger(c.layer) || c.layer < 0 || c.layer >= LAYERS) continue;
    const order = Number.isInteger(c.order) && c.order > 0 ? c.order : city.next;
    const colour = Number.isInteger(c.colour) && c.colour >= 0 && c.colour < blockStyle(c.style).walls.length ? c.colour : 0;
    const set = {};
    if (typeof c.set?.window === 'string') set.window = c.set.window;
    if (typeof c.set?.extra === 'string') set.extra = c.set.extra;
    if (typeof c.set?.pipe === 'boolean') set.pipe = c.set.pipe;
    const cell = { layer: c.layer, x: c.x, y: c.y, style: c.style, order };
    // a city saved before there were sections is given them, block by block in the order it was built
    const wing = Number.isInteger(c.wing) && c.wing > 0 ? c.wing : section(city, cell).wing;
    city.cells.set(key(c.layer, c.x, c.y), { ...cell, wing, colour, set, ...(c.auto === true ? { auto: true } : {}) });
    city.next = Math.max(city.next, order + 1);
  }
  for (const b of Array.isArray(data.drawn) ? data.drawn : []) {
    const whole = (n, below) => Number.isInteger(n) && n >= 0 && n < below;
    const kinds = b?.family === 'paint' ? 9 : b?.family === 'sketch' ? SKETCH_KINDS : DRAWN_KINDS; const styles = b?.family === 'sketch' ? SKETCH_STYLE_COUNT : kinds;
    if (!b || !(b.id > 0) || !Number.isInteger(b.id) || !whole(b.style, styles) || !whole(b.colour, kinds) || !Array.isArray(b.parts) || !b.parts.length || b.parts.length > 200 || !b.parts.every((p) => isLine(p, 3))) continue;
    const made = { id: b.id, order: Number.isInteger(b.order) && b.order > 0 ? b.order : b.id, style: b.style, colour: b.colour, design: Number.isInteger(b.design) && b.design >= 0 ? b.design : 0, round: !!b.round, parts: b.parts.map(short) };
    if (b.family === 'sketch') { made.family = 'sketch'; made.curved = !!b.curved; }
    // (a house painted on part by part: its columns and what is painted in each)
    if (b.family === 'paint' && b.cells && typeof b.cells === 'object') { made.family = 'paint'; made.cells = Object.fromEntries(Object.entries(b.cells).filter(([c, v]) => /^\d{1,3}$/.test(c) && Number.isInteger(v) && v > 0 && v < 16).slice(0, 400)); if (!Object.keys(made.cells).length) continue; }
    if (Number.isInteger(b.layer) && b.layer > 0 && b.layer < LAYERS) made.layer = b.layer;
    if (b.lasso && typeof b.lasso.level === 'string' && isLine(b.lasso.raw, 2)) made.lasso = { level: b.lasso.level, raw: short(b.lasso.raw) };
    city.drawn.set(made.id, made);
    city.next = Math.max(city.next, made.id + 1);
  }
  // (what each kind is gets checked where it is drawn: see street.js)
  for (const t of Array.isArray(data.street) ? data.street : []) {
    if (!t || !Number.isInteger(t.id) || !(t.id > 0) || typeof t.kind !== 'string' || !Number.isFinite(t.x) || t.x < 0 || t.x > WIDTH || !Number.isInteger(t.layer) || t.layer < 0 || t.layer >= LAYERS) continue;
    city.street.set(t.id, { id: t.id, layer: t.layer, kind: t.kind.slice(0, 40), x: t.x, ...(t.kind === 'park-garden' && Number.isFinite(t.w) && t.w >= 0.4 && t.w <= 12 ? { w: Math.round(t.w * 100) / 100 } : {}), flip: !!t.flip, look: Number.isInteger(t.look) && t.look >= 0 && t.look < 100 ? t.look : 0,
      ...(typeof t.name === 'string' && t.name ? { name: t.name.slice(0, 28) } : {}), ...(typeof t.shut === 'boolean' ? { shut: t.shut } : {}),
      ...(Number.isInteger(t.mess) && t.mess >= 0 && t.mess <= 9 ? { mess: t.mess } : {}), ...(Number.isInteger(t.tier) && t.tier > 0 && t.tier <= 3 ? { tier: t.tier } : {}), ...(Number.isInteger(t.grass) && t.grass >= 0 && t.grass <= 3 ? { grass: t.grass } : {}), ...(t.burnt === 1 || t.burnt === 2 ? { burnt: t.burnt } : {}), ...(Array.isArray(t.adds) ? { adds: t.adds.filter((a) => a && isAdd(a.k)).slice(0, 40).map((a) => ({ k: a.k, ...(Number.isInteger(a.v) && a.v >= 0 && a.v < 100000 ? { v: a.v } : {}), ...(Number.isFinite(a.w) && a.w >= 0.5 && a.w <= 3.2 ? { w: Math.round(a.w * 100) / 100 } : {}), ...(Number.isFinite(a.h) && a.h >= 0.4 && a.h <= 1.9 ? { h: Math.round(a.h * 100) / 100 } : {}), ...(a.side === 'L' || a.side === 'R' ? { side: a.side } : {}), ...(Number.isFinite(a.at) ? { at: Math.max(0, Math.min(1, a.at)) } : {}) })) } : {}) });
    city.next = Math.max(city.next, t.id + 1);
  }
  // (side streets lead off the main street only)
  for (const q of !down && Array.isArray(data.insides) ? data.insides : []) {
    if (!q || !Number.isInteger(q.id) || !(q.id > 0) || !Number.isFinite(q.at)) continue;
    const inner = fromData(q.city, true); if (!inner) continue;
    city.insides.set(q.id, { at: q.at, city: inner }); city.next = Math.max(city.next, q.id + 1);
  }
  return city;
}

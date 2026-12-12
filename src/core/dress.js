// How buildings dress themselves. A building is made of sections a few bays wide (see city.js). Each section follows one
// facade design (styles.js): which bays are glazed and which are left as plain wall to rest the eye, its windows, top,
// shopfront, awning and balconies. Where it meets other things it changes to suit. Everything can be tapped through:
// one bay at a time, or a whole section. Works out a list of pieces to place; the same city always gives the same list.
//
// A placed piece: { piece, x, y, w, h (blocks; x, y is the bottom left), tint (colour or null), z (higher is in front),
//                   stage (place in the building order: 1 wall, 2 windows and doors, 3 details, roof and awning), cell (key),
//                   flip (mirrored left to right), shade (walls only: lightness at each corner, from the top left round) }
import { cellAt, key, joined, grown, setDetail, setPref, WIDTH, HEIGHT } from './city.js';
import { STYLES, EXTRAS, PANELS, BALCONIES, TOP_NAMES, AWNINGS, AWNING_NAMES, LINKS, LINK_NAMES, PIECE_NAMES, TRADES, SIGNS, ADVERTS, DISPLAYS, FRONTS, GLASS, FITS, WEAR_NAMES, likeOf } from './styles.js';
import { wearOf, servicesOf } from './walls.js';
import { planInfill } from './infill.js';
import { box as boundsOf } from './shapes.js';
import { PAINT_STYLES } from './paintstyles.js';
import { LOTS, isLot, lotColours, trimOf, PARKED, DRIVES, CAR_WAYS, widthOf, bodyWide } from './lots.js';
import { ADDS, sidePlaces, sidePlacesRight, leftWidth, messOf, grassOf, packLook } from './adds.js';
import { thingsOn, pieceOf, fenceLines, isShop, isKind, isAction, tradeOf, stand, painted, givesWay, cleanName, shutter, STREET_TYPES, SHOP_WIDE, PAINTS } from './street.js';
import { PIECES, MESS_PIECES } from './pieces.js';
import { spans } from './scaffold.js';
import { surroundings } from './near.js';
import { findAlleys, alleyThings, ALLEY } from './alleys.js';
import { unit, pick } from './random.js';

const DOOR = { brick: 'gnd-door', flats: 'gnd-flat-door', office: 'gnd-office-door' };
const TONES = [0.9, 0.96, 1, 1, 1.07];
const SHUT = ['gnd-shop-roller', 'gnd-shop-grille'];
// how a wall's colour has fared: [lightness, how far toward the colour of old dirt]
const FADE = [[1.045, 0], [1, 0], [0.98, 0.11], [0.93, 0.22]];
/** Windows that fill their bay too fully to hang anything on. */
const NO_EXTRAS = new Set(['win-balcony', 'win-stair', 'win-plant', 'win-core', 'gnd-podium']);
const NO_AIRCON = new Set(['win-ribbon', 'win-curtain', 'win-french', 'win-wide']);
export const sectionKey = (c) => `s:${c.layer}:${c.style}:${c.wing}`;

/** A colour made lighter (more than 1) or darker. */
export function tone(hex, by) {
  const n = parseInt(hex.slice(1), 16);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * by))).toString(16).padStart(2, '0')).join('')}`;
}
/** Part way from one colour to another. */
function blend(a, b, t) {
  const m = parseInt(a.slice(1), 16); const n = parseInt(b.slice(1), 16);
  return `#${[16, 8, 0].map((s) => Math.round(((m >> s) & 255) * (1 - t) + ((n >> s) & 255) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Every choice a block's window can be tapped through. special: the facade of a bridge or overhang, if it is one. */
export const windowChoices = (style, y, special = null) => (y === 0 ? [...STYLES[style].ground, 'blank'] : [...STYLES[style].windows, ...(special ? [special] : []), 'blank']);

/** Sideways runs of cells that pass a test: a Map from cell to [place in run, length]. */
function runs(cells, test) {
  const rows = new Map();
  for (const c of cells) if (test(c)) { if (!rows.has(c.y)) rows.set(c.y, []); rows.get(c.y).push(c); }
  const out = new Map();
  for (const row of rows.values()) {
    row.sort((a, b) => a.x - b.x);
    let from = 0;
    for (let i = 1; i <= row.length; i++) {
      if (i < row.length && row[i].x === row[i - 1].x + 1) continue;
      for (let k = from; k < i; k++) out.set(row[k], [k - from, i - from]);
      from = i;
    }
  }
  return out;
}

/** Whether a design leaves a bay plain: null, 'blank', or 'spine'. i is the bay's place among the section's n bays. */
export function restAt(pattern, i, n, y, top) {
  const inner = i > 0 && i < n - 1;
  if (pattern === 'ends') return n >= 3 && !inner ? 'blank' : null;
  if (pattern === 'spine') return n >= 3 && i === Math.floor((n - 1) / 2) ? 'spine' : null;
  if (pattern === 'sidewall') return n >= 3 && i >= n - Math.max(1, Math.floor(n / 3)) ? 'spine' : null;
  if (pattern === 'pairs') return n >= 3 && i % 3 === 2 ? 'blank' : null;
  if (pattern === 'alternate') return n >= 2 && i % 2 === 1 ? 'blank' : null;
  if (pattern === 'attic') return top >= 2 && y === top ? 'blank' : null;
  if (pattern === 'field') return n >= 3 && top >= 2 && y < top && inner ? 'blank' : null;
  return null;
}

/** What one section has: its design, with anything the player has chosen laid over it. Cells are given oldest first.
 *  Sections of one block of flats or one tower share its windows and parapet (family: the oldest section of the
 *  building); every section of shops is its own. */
function lookOf(style, wing, cells, pref = {}, family = wing) {
  const s = STYLES[style]; const some = (what) => unit(what, style, wing); const from = (list, what) => pick(list, what, style, wing);
  const like = likeOf(style); const columns = [...new Set(cells.map((c) => c.x))];
  const bays = columns.slice().sort((a, b) => a - b);
  const top = Math.max(...cells.map((c) => c.y));
  const design = s.designs[pref.facade] ? pref.facade : Math.floor(some('design') * s.designs.length);
  const d = s.designs[design];
  const kin = s.designs[pref.facade] || family === wing ? d : s.designs[Math.floor(unit('design', style, family) * s.designs.length)];
  // the bay that gets the door, the stair or the lift: the second to be built, so that it stays put as more is added
  const centre = columns[1] ?? columns[0];
  const low = cells.filter((c) => c.y === 0);
  // (a front one bay wide shows a shop instead of its door once a shop has been chosen for it)
  const door = low.length < 2 && s.shops.includes(pref.ground) ? null : (like === 'flats') && low.some((c) => c.x === centre) ? centre : (low[1] ?? low[0])?.x;
  const colour = Number.isInteger(pref.colour) && s.walls[pref.colour] ? pref.colour : cells[0].colour % s.walls.length;
  // a shop chosen for it with the Street tool: blocks that are not shops open one too
  const trade = Number.isInteger(pref.trade) && TRADES[pref.trade] ? pref.trade : undefined;
  const opened = trade !== undefined && !s.trades;
  const accent = Number.isInteger(pref.accent) && s.accents[pref.accent] ? pref.accent : Math.floor(some('accent') * s.accents.length);
  const column = d.column === 'stair' ? (columns.length >= 3 && top >= 2 ? centre : null) : d.column === 'core' ? (columns.length >= 4 ? centre : null) : d.column === 'balcony' ? (columns.length >= 2 ? centre : null) : null;
  // where a single stack of balconies goes: a glazed bay with nothing else running up it
  const stack = [centre, ...columns].find((x) => x !== column && !restAt(d.pattern, bays.indexOf(x), bays.length, 1, top))
    ?? (d.column === 'balcony' ? column : columns.find((x) => x !== column)) ?? centre;
  return {
    design, d, bays, top, door, centre, colour, accent, column, stack,
    tone: from(TONES, 'tone'),
    main: s.mains.includes(pref.windows) ? pref.windows : kin.window,
    upper: s.mains.includes(pref.windows) ? pref.windows : kin.upper ?? kin.window,
    // (a tall tower carried its plant room on the roof)
    parapet: s.tops.includes(pref.top) ? pref.top : like === 'office' && top >= 6 && kin.top === 'plain' ? 'plant' : kin.top,
    balcony: BALCONIES.some((b) => b.id === pref.balcony) ? pref.balcony : d.balcony ?? shade(style, some('hoods')),
    shop: opened ? (FRONTS.includes(pref.ground) ? pref.ground : 'gnd-shop') : s.shops.includes(pref.ground) ? pref.ground : from(!s.trades ? s.shops : some('shut') < 0.09 ? SHUT : s.shops.filter((f) => !SHUT.includes(f)), 'shop'),
    trade, chosen: trade !== undefined,
    // shut: for now, by your hand (1; 0 holds it open) or by the hour
    name: cleanName(pref.name) || undefined, shut: pref.shut === 1, hand: pref.shut === 0 || pref.shut === 1 ? pref.shut : undefined,
    // awnings hung on rods were the rule; posts stayed under old iron-lace verandahs
    awning: AWNINGS.includes(pref.awning) ? pref.awning : d.balcony === 'verandah' ? 'posted' : 'hung',
    fins: like === 'office' && some('fins') < 0.35,
    pipeLeft: some('pipeside') < 0.5,
  };
}

/** What a design with no balconies of its own may still have over its windows: [chance as a running total, arrangement]. */
const SHADES = { brick: [[0.14, 'tin'], [0.19, 'lattice']], flats: [[0.15, 'tin'], [0.24, 'louvres']], office: [] };
const shade = (style, u) => SHADES[style]?.find(([to]) => u < to)?.[1] ?? 'none';

/** Towers change their wall tone every eleven floors. Fixed by height, so it never shifts. */
const zone = (y) => Math.floor(y / 11) % 2 === 1;

/** The window (or ground floor front) a section gives a block, left to itself: [piece, whether it is a rest].
 *  besideRoof: a lower roof is right next to this floor, so there is a way out onto it. */
function ownWindow(c, w, special, besideRoof) {
  if (special) return [special, false];
  const s = STYLES[c.style]; const like = likeOf(c.style);
  // a house: a door and windows at the ground, or, high-set, a stair up to the door
  if (s.pitched) {
    const raised = w.d.highset && w.top >= 1;
    const car = w.d.garage ? 'gnd-garage' : w.d.carport ? 'gnd-carport' : null;
    if (c.y === 0) return raised ? [c.x === w.door ? 'gnd-house-stair' : 'gnd-house-under', false] : c.x === w.door ? [s.door, false] : [car && c.x === w.bays.at(-1) && w.bays.length > 2 ? car : w.main, false];
    return [raised && c.y === 1 && c.x === w.door ? 'win-house-door' : w.main, false];
  }
  if (besideRoof) return [like === 'brick' ? 'win-french' : 'win-roofdoor', false];
  const i = w.bays.indexOf(c.x);
  const rest = restAt(w.d.pattern, i, w.bays.length, c.y, w.top);
  if (c.y === 0) return c.x === w.door ? [s.door ?? DOOR[like], false] : rest === 'spine' && like === 'flats' ? ['blank', true] : [w.shop, false];
  if (like === 'flats' && c.x === w.column) return [w.d.column === 'stair' ? 'win-stair' : 'win-balcony', false];
  if (like === 'office') {
    // a tower: its own base above the lobby, plant floors high up, a lift shaft in a wide one
    if (w.top >= 4 && c.y === 1) return [w.d.base, PANELS.includes(w.d.base)];
    if ((w.top >= 7 && c.y === w.top) || (c.y % 11 === 10 && c.y < w.top - 4)) return ['win-plant', false];
    if (c.x === w.column) return ['win-core', false];
  }
  if (rest) return [rest === 'spine' && PANELS.includes(w.d.spine) ? w.d.spine : 'blank', true];
  return [w.top >= 2 && c.y === w.top ? w.upper : w.main, false];
}

/** How each thing that comes and goes is placed: how far forward, how high its foot is, and whether every bay gets one.
 *  Roof things stand behind the parapet; street things on the footpath. */
const THINGS = {
  washing: { z: 35, y: (l) => l.y, each: true },
  lamp: { z: 36, y: (l, p) => l.y + 1 - p.h - 0.03 },
  garden: { z: 47, y: (l) => l.y + 0.04, each: true },
  terrace: { z: 47, y: (l) => l.y + 0.04 },
  aerial: { z: 53, y: (l) => l.y + 0.04 },
  pole: { z: 65, y: () => -0.08 },
  powerpole: { z: 68, y: () => -0.12 },
  busstop: { z: 69, y: () => -0.12 },
  car: { z: 72, y: () => -1.12 },
  'kit-brick': { z: 47, y: (l) => l.y + 0.02 }, 'kit-flats': { z: 47, y: (l) => l.y + 0.02 }, 'kit-office': { z: 47, y: (l) => l.y + 0.02 },
  hoarding: { z: 47 },
  wares: { z: 67, y: () => -0.07 },
  tree: { z: 66, y: () => -0.08 },
  street: { z: 67, y: () => -0.07 },
};

/** The pieces on top of a roof, for the section's choice. middle: this is the bay in the middle of its stretch of roof. */
function topPiece(style, choice, middle) {
  if (choice === 'sunroom') return middle ? 'top-office-glass' : 'top-flats';
  const like = likeOf(style);
  if (like === 'brick') return choice === 'balusters' ? 'top-brick-balusters' : choice === 'signboard' ? 'top-brick-sign' : middle && choice === 'pediment' ? 'top-brick-crest' : middle && choice === 'gable' ? 'top-brick-gable' : middle && choice === 'curve' ? 'top-brick-curve' : 'top-brick';
  if (like === 'flats') return choice === 'eave' ? 'top-flats-eave' : choice === 'breeze' ? 'top-flats-breeze' : 'top-flats';
  return choice === 'glass' ? 'top-office-glass' : middle && choice === 'crown' ? 'top-office-crest' : middle && choice === 'plant' ? 'top-office-plant' : middle && choice === 'mast' ? 'top-mast' : middle && choice === 'point' ? 'top-office-point' : 'top-office';
}

/** The whole of one layer: { items: placed pieces from back to front, spots: Map of cell key to what is on that block,
 *  sections: Map of section key to { style, look, x0, x1, y0, y1 }, links }.
 *  closed: the trades shut at this hour (see daylight.js), whose shops pull their shutters unless you hold them open. */
export function dress(asked, layer = 0, closed = null) {
  const city = grown(asked); const items = []; const spots = new Map(); const fits = [];
  const at = (x, y) => cellAt(city, x, y, layer);
  const cells = [...city.cells.values()].filter((c) => c.layer === layer).sort((a, b) => a.order - b.order);

  const grouped = new Map();
  for (const c of cells) { const id = sectionKey(c); if (!grouped.has(id)) grouped.set(id, []); grouped.get(id).push(c); }
  const sections = new Map(); const roofs = new Map();
  /** Which way a ground floor bay faces a street corner (1 or -1): three or more open bays that side. */
  const cornerOf = (x) => [1, -1].find((d) => !at(x + d, 0) && !at(x + d * 2, 0) && !at(x + d * 3, 0));
  // which section each block of flats or tower takes after
  const families = new Map();
  for (const c of cells) { if (STYLES[c.style].own || families.has(c)) continue; for (const o of joined(city, c)) families.set(o, c.wing); }
  for (const [id, list] of grouped) {
    const look = lookOf(list[0].style, list[0].wing, list, city.prefs.get(id), families.get(list[0]));
    look.wear = wearOf(list[0].style, list[0].wing, city.next - list[0].order, city.prefs.get(id)?.wear);
    look.burnt = [1, 2].includes(city.prefs.get(id)?.burnt) ? city.prefs.get(id).burnt : 0; // (what a fire left: 1 burnt out, 2 collapsed)
    // posts stayed on street corners too
    if (STYLES[list[0].style].trades && !AWNINGS.includes(city.prefs.get(id)?.awning) && list.some((c) => c.y === 0 && cornerOf(c.x))) look.awning = 'posted';
    sections.set(id, { style: list[0].style, look, x0: look.bays[0], x1: look.bays.at(-1) + 1, y0: Math.min(...list.map((c) => c.y)), y1: look.top + 1, cells: list });
    for (const [c, run] of runs(list, (q) => !at(q.x, q.y + 1))) roofs.set(c, run);
  }
  const trading = (c) => c.y === 0 && (!!STYLES[c.style].trades || sections.get(sectionKey(c)).look.chosen);
  const awnings = runs(cells, trading);
  // each row of shops has a trade and a year, unlike those next door that were there before it
  const given = [];
  for (const s of [...sections.values()].filter((s) => STYLES[s.style].trades).sort((a, b) => a.cells[0].wing - b.cells[0].wing)) {
    const beside = given.filter((o) => o.x0 <= s.x1 + 1 && o.x1 >= s.x0 - 1);
    for (const [what, count] of [['trade', SIGNS.length], ['year', 3]]) {
      if (what === 'trade' && s.look.chosen) continue;
      let n = Math.floor(unit(what, s.cells[0].wing) * count);
      for (let k = 0; k < count && beside.some((o) => o.look[what] === n); k++) n = (n + 1) % count;
      s.look[what] = n;
    }
    given.push(s);
  }
  if (closed?.size) for (const s of sections.values()) if (closed.has(s.look.trade) && s.look.hand !== 0) s.look.shut = true;

  // floors that bridge a gap, or hang a short way out from a wall
  const special = new Map();
  for (const s of spans((x, y) => at(x, y), WIDTH, HEIGHT)) if (s.kind === 'bridge' || s.kind === 'strut') for (let x = s.a; x <= s.b; x++) special.set(at(x, s.y), s.kind === 'bridge' ? 'bridge' : 'over');

  // soft differences of tone, a few bays across, so that no two stretches of wall are quite alike
  const lattice = new Map();
  const point = (i, j) => { const k = i * 1000 + j; let v = lattice.get(k); if (v === undefined) { v = unit('mottle', i, j); lattice.set(k, v); } return v; };
  const light = (x, y) => {
    const u = x / 2.6; const v = y / 2.2; const i = Math.floor(u); const j = Math.floor(v); const a = u - i; const b = v - j;
    const mix = (point(i, j) * (1 - a) + point(i + 1, j) * a) * (1 - b) + (point(i, j + 1) * (1 - a) + point(i + 1, j + 1) * a) * b;
    return (0.9 + 0.18 * mix) * (0.95 + 0.05 * Math.min(1, y / 2));
  };
  const place = (cell, piece, px, py, z, stage, tint = null, flip = false) => { const it = { piece, x: px, y: py, w: PIECES[piece].w, h: PIECES[piece].h, tint, z, stage, cell }; if (flip) it.flip = true; items.push(it); return it; };
  /** A sign that can be written on: remembers by what, and reads your words if it has some. */
  const writable = (it, by) => { it.sign = by; const said = city.prefs.get(by); if (typeof said === 'string' && said) it.words = cleanName(said); };
  /** A section's wall colour, as the years have left it. */
  const faded = (base, w) => { const [light_, dirt] = FADE[w.wear]; return blend(tone(base, w.tone * light_), '#8f877a', dirt); };
  const wallColour = (c) => { const w = sections.get(sectionKey(c)).look; return faded((w.d.walls ?? STYLES[c.style].walls)[w.colour], w); };

  // different buildings side by side leave a slim alley between them; their edges draw in to make it
  const alleys = findAlleys(city, layer);
  const squeeze = (it, x) => {
    const l = alleys.has(x) ? ALLEY : 0; const r = alleys.has(x + 1) ? ALLEY : 0; if (!l && !r) return;
    it.x = x + l + (it.x - x) * (1 - l - r); it.w *= 1 - l - r;
  };

  // what is round the buildings is needed first: some of it changes what the walls do. Whatever you have placed on the
  // street yourself has its room first.
  const placed = thingsOn(city, layer).filter((t) => isKind(t.kind) && !isAction(t.kind));
  // whatever holds floors up fills its bays: nothing of the game's own goes there, bar what runs along the front
  const fill = planInfill(city, layer);
  const filled = (l) => { for (let x = l.x0; x < l.x1; x++) for (let y = l.y; y < l.y + (l.h ?? 1); y++) if (fill.covered.has(`${x},${y}`)) return true; return false; };
  const own = surroundings(city, layer).filter((l) => ['powerpole', 'busstop', 'car'].includes(l.type) || !filled(l));
  for (const f of fill.items) { const it = place(f.id, f.piece, f.x, f.y, f.z, 3, f.tint, f.flip); it.w = f.w; it.h = f.h; }
  // most shops put something out in front
  if (city.settings.things !== false) {
    for (const [id, s] of sections) {
      if (s.look.trade === undefined || s.look.shut) continue;
      const front = s.cells.filter((c) => c.y === 0).sort((a, b) => a.x - b.x); if (!front.length) continue;
      const wing = s.cells[0].wing; if (!s.look.chosen && unit('wares', s.style, wing) > 0.65) continue;
      const near = front[Math.floor(unit('waresat', s.style, wing) * front.length)];
      const link = `l:${layer}:wares:${id}`; const kept = city.prefs.get(link);
      own.unshift({ id: link, type: 'wares', x0: near.x, x1: near.x + 1, y: 0, h: 1, near, choice: LINKS.wares.includes(kept) ? kept : TRADES[s.look.trade].wares });
    }
  }
  const links = own.filter((l) => !givesWay(l, placed));
  const trees = new Set(links.filter((l) => l.type === 'tree' && l.choice !== 'none').map((l) => l.x0));
  const skyBays = new Set(); for (const l of links) if (l.type === 'sky' && l.choice !== 'none') for (let x = l.x0; x < l.x1; x++) skyBays.add(`${x},${l.y}`);

  for (const c of cells) {
    const { x, y, style } = c; const k = key(layer, x, y); const s = STYLES[style];
    const id = sectionKey(c); const w = sections.get(id).look;
    const like = likeOf(style); const base = (w.d.walls ?? s.walls)[w.colour]; const accent = s.accents[w.accent];
    const wallTint = faded(base, w); const trim = tone(wallTint, 1.14); const worn = w.wear;
    const add = (piece, px, py, z, stage, tint = null) => place(k, piece, px, py, z, stage, tint);
    const left = at(x - 1, y); const right = at(x + 1, y); const above = at(x, y + 1); const below = at(x, y - 1);
    // a side is open if nothing is there, or only an alley
    const openLeft = !left || alleys.has(x); const openRight = !right || alleys.has(x + 1); const first_ = items.length;
    const sameLeft = left?.style === style ? left : null; const sameRight = right?.style === style ? right : null;
    /** Where this section meets another of the same style on its left. */
    const join = !!sameLeft && sameLeft.wing !== c.wing;
    const kind = special.get(c); const facade = kind ? `${kind}-${likeOf(style)}` : null;
    const podium = like === 'office' && w.top >= 4 && y < 2;

    // ---- window, blank panel, or whatever is on the ground floor ----
    const besideRoof = y > 0 && [-1, 1].some((d) => !at(x + d, y) && at(x + d, y - 1) && !alleys.has(x + (d > 0 ? 1 : 0)));
    const shopping = y === 0 && w.chosen && !s.trades && c.x !== w.door;
    const [auto, resting] = shopping ? [w.shop, false] : ownWindow(c, w, facade, besideRoof);
    const choices = windowChoices(style, y, facade);
    // a shop on a street corner has its door across the corner
    const faces = like === 'brick' && y === 0 ? cornerOf(x) : undefined; const corner = faces !== undefined && at(x - faces, 0)?.style === style ? faces : undefined;
    const front = choices.includes(c.set.window) ? c.set.window : corner !== undefined && w.shop !== 'gnd-shop-roller' ? 'gnd-corner-door' : auto;
    // a shop that is shut for the day pulls something across each of its windows
    const window = y === 0 && w.shut && (front === 'gnd-corner-door' || STYLES.brick.shops.includes(front)) ? shutter(c.wing) : front;
    const rest = window === 'blank' || PANELS.includes(window);

    // ---- the wall ----
    const stairs = window === 'win-stair';
    const painted = resting && w.d.spine === 'accent' && restAt(w.d.pattern, w.bays.indexOf(x), w.bays.length, y, w.top) === 'spine';
    const wall = podium ? 'wall-podium' : like === 'office' ? 'wall-office' : stairs || painted ? (like === 'brick' ? 'wall-render' : 'wall-flats')
      : w.d.finish === 'board' ? 'wall-board' : w.d.finish === 'fibro' ? 'wall-fibro' : w.d.finish === 'brick' ? (unit('bond', x, y) < 0.5 ? 'wall-brick' : 'wall-brick-b') : like === 'brick' ? 'wall-render' : 'wall-flats';
    const colour = stairs ? tone(base, 1.18) : painted ? blend(wallTint, accent, 0.28) : podium ? tone(base, w.tone * 0.8) : like === 'office' && zone(y) ? tone(base, w.tone * 0.91) : wallTint;
    const face = add(wall, x, y, 10, 1, colour);
    face.shade = [light(x, y + 1), light(x + 1, y + 1), light(x + 1, y), light(x, y)];
    if (y > 0 && !below) add('under-floor', x, y - 0.06, 14, 1);
    if (window !== 'blank') { const it = add(window, x, y, 20, 2, window === 'panel-recess' ? tone(colour, 1.06) : window === 'panel-breeze' ? trim : window === 'panel-slats' ? accent : null); if (window === 'gnd-corner-door' && corner < 0) it.flip = true; }
    // a garage, carport or car park under a building has its own way over the footpath to the road
    if (y === 0 && CAR_WAYS.includes(window)) { const d = add('driveway', x, -0.56, 20.4, 3); d.w = 1; }
    // what the shop has in its window
    const display = y === 0 && w.trade !== undefined && DISPLAYS[window];
    if (display) {
      const [dx, dy, dw, dh] = display; const flipped = window === 'gnd-corner-door' && corner < 0;
      const it = add(`show-${TRADES[w.trade].id}`, x + (flipped ? 1 - dx - dw : dx), y + dy, 21, 2); it.w = dw; it.h = dh;
    }

    // ---- now and then something to be seen in a window, or one boarded up ----
    const glass = y > 0 && GLASS[window];
    if (glass && worn === 3 && like !== 'office' && unit('boarded', x, y) < 0.16) {
      const it = add('boards', x + glass[0] - 0.02, y + glass[1] + glass[3] * 0.12, 21, 2); it.w = glass[2] + 0.04; it.h = glass[3] * 0.76;
    } else if (glass && unit('life', x, y) < 0.3) {
      const [gx, gy, gw, gh] = glass;
      const what = pick(like === 'office' ? ['in-blind', 'in-blind', 'in-plant', 'in-person'] : ['in-blind', 'in-curtain', 'in-curtain', 'in-cat', 'in-plant', 'in-lamp', 'in-person'], 'inside', x, y);
      // blinds and curtains hang across the glass; the rest sit on the sill, off to one side
      if (what === 'in-blind') { const high = gh * (0.3 + unit('drawn', x, y) * 0.4); const it = add(what, x + gx, y + gy + gh - high, 21, 2); it.w = gw; it.h = high; }
      else if (what === 'in-curtain') { const it = add(what, x + gx, y + gy, 21, 2, accent); it.w = gw; it.h = gh; }
      else {
        const k_ = Math.min(1, gw / PIECES[what].w, gh / PIECES[what].h); const wide = PIECES[what].w * k_;
        const it = add(what, x + gx + (gw - wide) * unit('where', x, y), y + gy, 21, 2); it.w = wide; it.h = PIECES[what].h * k_;
      }
    }

    // ---- weather and wear ----
    if (!kind) {
      const old = like !== 'office'; const often = [0, 1, 1.5, 1.8][worn]; const some_ = (what) => unit(what, x, y);
      if ((old || worn >= 2) && !above && some_('streaks') < 0.4 * often) add('streaks', x, y + 0.45, 22, 1);
      if (old && y === 0 && unit('grime', x) < 0.55 * often) add('grime', x, 0, 23, 1);
      if (old && y > 0 && some_('patch') < (rest ? 0.18 : 0.07) * often) add('patch', x + 0.05 + some_('patchx') * 0.4, y + 0.03 + some_('patchy') * 0.55, 12, 1);
      if (worn >= 2) {
        const bad = worn === 3;
        if (old && some_('peel') < (bad ? 0.65 : 0.38)) add('peel', x + 0.03 + some_('peelx') * 0.5, y + 0.04 + some_('peely') * 0.58, 12, 1);
        // rust runs down from under a window
        if (!rest && y > 0 && some_('rust') < (bad ? 0.5 : 0.24)) add('rust', x + (some_('rustx') < 0.5 ? 0.18 : 0.68), y - 0.08, 22, 3);
        if (bad && some_('mould') < (y === 0 || !above ? 0.6 : 0.16)) add('mould', x + 0.1, y === 0 ? 0 : y + 0.6, 23, 1);
        if (old && bad && some_('crack') < 0.24) add('crack', x + (some_('crackx') < 0.5 ? 0.04 : 0.66), y + 0.3 + some_('cracky') * 0.2, 12, 1);
      }
    }

    // ---- courses and hoods that run along a section ----
    if (w.d.bands && !kind) {
      if (like === 'brick') {
        if (y === 1 && below) add('band', x, y - 0.02, 24, 3, trim);
        if (y === w.top && y >= 2) add('band', x, y - 0.03, 24, 3, trim);
      } else if (like === 'flats') { if (y > 0 && !stairs && window !== 'win-balcony') add('hood', x, y + 0.84, 24, 3, trim); }
      else if (y >= 5 && y % 4 === 1) add('hood', x, y - 0.05, 24, 3, trim);
    }

    // ---- where things meet ----
    if (openLeft) add('edge-light', x, y, 30, 1);
    if (openRight) add('edge-shade', x + 1 - PIECES['edge-shade'].w, y, 30, 1);
    if (!openLeft && !sameLeft) add('party', x - 0.05, y, 31, 1);
    if (like === 'brick') {
      // brick piers between shops and at the free ends of anything two floors or more
      if (join) add('pier-brick', x - 0.07, y, 32, 1, trim);
      if (openLeft && w.top >= 1) add('pier-brick', x, y, 32, 1, trim);
      if (openRight && w.top >= 1) add('pier-brick', x + 1 - 0.14, y, 32, 1, trim);
      if (join && !above) add('pier-cap', x - 0.1, y + 0.98, 52, 3, trim);
      if (openLeft && w.top >= 1 && !above) add('pier-cap', x - 0.03, y + 0.98, 52, 3, trim);
      if (openRight && w.top >= 1 && !above) add('pier-cap', x + 1 - 0.17, y + 0.98, 52, 3, trim);
    } else if (like === 'flats') { if (join && !s.pitched) add('joint-flats', x - 0.035, y, 32, 1); }
    else if (!podium && sameLeft && (join || (w.fins && !kind))) add('fin-office', x - 0.055, y, 32, 1, trim);
    if (podium && y === 1 && above) add('canopy', x, y + 0.9, 46, 3);
    // a building put on top of one of another style stands on a heavy slab
    if (below && below.style !== style) add('slab', x, y - 0.06, 45, 1);

    // ---- balconies, boxes, sunshades, air-conditioners and vents ----
    let extra = 'none';
    if (y > 0 && !kind) {
      const arrangement = BALCONIES.find((b) => b.id === w.balcony); const free = !rest && !NO_EXTRAS.has(window);
      // a single stack goes up its own bay even if that is plain wall or a recess; the others only sit under windows
      const stacked = arrangement.where === 'column' && x === w.stack && !['win-stair', 'win-plant', 'win-core'].includes(window);
      const fits = arrangement.piece && (stacked || (free && (arrangement.where === 'every' || (arrangement.where === 'first' && y === 1) || (arrangement.where === 'alternate' && y % 2 === 1))));
      if (fits) extra = arrangement.piece;
      else if (free) {
        const u = unit('extra', x, y);
        // (more air-conditioners hang on the service side, by an alley)
        if (u < s.extras.aircon * (alleys.has(x) || alleys.has(x + 1) ? 2.2 : 1) && !NO_AIRCON.has(window)) extra = unit('aircon', x, y) < 0.6 ? 'aircon-box' : 'aircon-slim';
        else if (u > 1 - s.extras.vent) extra = 'vent';
      }
    }
    if (EXTRAS.includes(c.set.extra)) extra = c.set.extra;
    if (extra === 'aircon-box') add(extra, x + 0.5, y + 0.02, 40, 3);
    else if (extra === 'aircon-slim') add(extra, x + 0.24, y + 0.03, 40, 3);
    else if (extra === 'vent') add(extra, x + 0.73, y + 0.05, 40, 3);
    else if (extra === 'window-box') add(extra, x + 0.2, y + 0.12, 40, 3);
    else if (extra === 'hood-canvas') add(extra, x + 0.12, y + 0.7, 40, 3, accent);
    else if (extra === 'hood-tin') add(extra, x + 0.09, y + 0.69, 40, 3, blend(tone(accent, 1.25), '#8a6248', [0, 0, 0.2, 0.45][worn]));
    else if (extra === 'screen-louvre') add(extra, x + 0.08, y + 0.15, 40, 3);
    else if (extra !== 'none') add(extra, x, y - 0.04, 43, 3, extra === 'balc-solid' ? trim : null);

    // ivy takes to plain wall low down when there is a tree close by
    if (rest && y <= 1 && [-3, -2, -1, 1, 2, 3].some((d) => trees.has(x + d)) && unit('ivy', x, y) < 0.8) add('ivy', x, y, 25, 3);

    // ---- downpipes: down one open side of a section, and at the joints between flats ----
    const onSide = w.pipeLeft ? !sameLeft : !sameRight;
    const between = !onSide && join && like === 'flats' && !s.pitched;
    // (a pipe gives way where a skyway lands against the wall)
    const landed = skyBays.has(`${x + (w.pipeLeft ? -1 : 1)},${y}`);
    const pipe = typeof c.set.pipe === 'boolean' ? c.set.pipe : !kind && !landed && (onSide || between);
    const leftHand = between || (onSide ? w.pipeLeft : c.set.pipe === true && !sameLeft ? true : w.pipeLeft);
    const pipeX = leftHand ? x + 0.045 : x + 0.865;
    if (pipe) {
      add('pipe', pipeX, y, 41, 3);
      if (above?.style !== style) add('pipe-head', pipeX - 0.045, y + 0.83, 42, 3);
      if (y === 0) add('pipe-foot', pipeX - 0.015, y, 42, 3);
    }
    spots.set(k, { window, choices, extra, pipe, pipeX, section: id, roof: !above, awning: trading(c) });

    // ---- the top ----
    if (!above) {
      const [i, n] = roofs.get(c); const middle = i === Math.floor((n - 1) / 2);
      if (kind) add(like === 'office' ? 'top-office' : 'top-flats', x, y + 1, 50, 3, wallTint);
      else if (s.pitched) {
        // a pitched roof over the run of bays: sloped at each end, in the section's roof colour
        const made = `pitch-${w.parapet === 'iron' ? 'iron' : w.parapet === 'gable' ? 'gable' : 'tile'}-${n === 1 ? 'one' : i === 0 || i === n - 1 ? 'end' : 'mid'}`;
        const it = add(made, n === 1 ? x - 0.08 : i === 0 ? x - 0.08 : x, y + 0.98, 50, 3, accent);
        if (i === n - 1 && n > 1) it.flip = true;
      } else {
        let top = topPiece(style, w.parapet, middle);
        // many parapets carry the year the shops went up
        if (middle && /top-brick-(crest|gable|curve)/.test(top) && unit('dated', c.wing) < 0.5) top = `top-brick-date-${'abc'[w.year]}`;
        add(top, x, y + 1, 50, 3, wallTint);
        if (like === 'flats' && x === w.column && w.d.column === 'stair') add('core-top', x + 0.1, y + 1.1, 49, 3, tone(base, 1.18));
      }
      // a roof you can step out on: a terrace by choice, or where a taller part stands beside it
      if (like !== 'brick' && !s.pitched && !kind && ((like === 'flats' && w.parapet === 'rail') || at(x - 1, y + 1) || at(x + 1, y + 1))) add('roof-rail', x, y + 1.08, 48, 3);
    }

    // ---- a low fence along the front of a house, open at its door ----
    if (s.pitched && y === 0 && w.d.fence && window !== 'gnd-garage' && window !== 'gnd-carport' && window !== s.door && window !== 'gnd-house-stair') add(w.d.fence, x, -0.01, 61, 3);
    // a verandah along the front, over the windows and the door
    if (s.pitched && y === 0 && w.d.verandah && window !== 'gnd-garage' && window !== 'gnd-carport' && window !== 'gnd-house-under') add('gnd-house-verandah', x, 0, 60, 3);

    // ---- awnings over shops: each section has its own colour and kind ----
    if (trading(c) && w.awning !== 'none') {
      // canvas fades, and iron rusts
      const cloth = w.wear === 3 ? blend(accent, '#7d5a42', 0.5) : w.wear === 2 ? blend(accent, '#a89e90', 0.28) : accent;
      const [i, n] = awnings.get(c); const first = i === 0 || join; const last = i === n - 1 || (sameRight && sameRight.wing !== c.wing);
      if (w.awning === 'posted') {
        add('awning-shade', x, 0.5, 60, 3);
        if (first || (i % 2 === 0 && !last)) add('post', x + 0.015, 0, 61, 3);
        if (last) add('post', x + 0.895, 0, 61, 3);
        add('awning', x, 0.7, 62, 3, cloth);
      } else {
        add('awning-shade', x, 0.55, 60, 3);
        add('awning-flat', x, 0.76, 62, 3, cloth);
        // some are striped canvas, and some let down a blind against the afternoon sun
        if (unit('stripes', c.wing) < 0.35) add('awning-stripe', x, 0.76, 62, 3);
        if (unit('blind', c.wing) < 0.2 && DISPLAYS[window]) add('blind-drop', x, 0.56, 59, 3, tone(cloth, 1.25));
        if (first) add('tie', x + 0.03, 0.94, 63, 3);
        if (last) add('tie', x + 0.83, 0.94, 63, 3);
      }
    }
    for (let i = first_; i < items.length; i++) squeeze(items[i], x);

    // ---- meters, wires and lamps, on an open side clear of the downpipe ----
    if (!kind && !podium) {
      const clearOf = (side) => (side < 0 ? openLeft && !(pipe && leftHand) : openRight && !(pipe && !leftHand));
      const onAlley = (side) => alleys.has(side < 0 ? x : x + 1);
      const side = [-1, 1].find((d) => clearOf(d) && onAlley(d)) ?? [-1, 1].find(clearOf) ?? [-1, 1].find(onAlley) ?? 0;
      for (const f of servicesOf({ x, y, style: like, window, side, alley: side !== 0 && onAlley(side) })) {
        const id_ = `l:${layer}:fit-${f.type}:${x}:${y}`; const kept = city.prefs.get(id_);
        const choice = FITS[f.type].includes(kept) ? kept : f.auto;
        const box_ = { x: f.x, w: f.w }; squeeze(box_, x);
        if (choice !== 'none') {
          const px = choice === f.auto ? box_.x : side < 0 ? box_.x : box_.x + box_.w - PIECES[choice].w;
          const it = place(k, choice, px, f.y, 41, 3); if (choice === f.auto) it.w = box_.w;
        }
        fits.push({ id: id_, type: f.type, choice, side, x: box_.x, y: f.y, w: box_.w, h: f.h });
      }
    }
    if (alleys.has(x) || alleys.has(x + 1)) { const at_ = { x: spots.get(k).pipeX, w: 0 }; squeeze(at_, x); spots.get(k).pipeX = at_.x; }
  }

  // ---- each row of shops: its sign on the awning, its date on the parapet, an old advert on a blank wall ----
  for (const section of sections.values()) {
    const { style, look, x0, x1, cells: own } = section; if (look.trade === undefined) continue;
    const wing = own[0].wing; const near = own.find((c) => c.y === 0);
    const edge = (x) => (alleys.has(x) ? ALLEY : 0.05);
    const from = x0 + edge(x0); const room = x1 - edge(x1) - from;
    if (near && (look.awning !== 'none' || look.chosen)) {
      const wide = Math.min(1.6, room); const it = place(key(layer, near.x, near.y), SIGNS[look.trade], from + (room - wide) / 2, look.awning === 'posted' ? 0.73 : 0.745, 64, 3);
      it.w = wide; if (look.name) it.words = look.name;
    }
    // a signwall design carries a painted advert across the bays it leaves blank
    if (likeOf(style) === 'brick' && look.d.pattern === 'field' && look.top >= 2 && x1 - x0 >= 3) {
      const wide = Math.min(1.8, x1 - x0 - 2); const high = own.find((c) => c.y === 1 && c.x === x0 + 1);
      if (high && wide >= 0.9) { const it = place(key(layer, high.x, high.y), ADVERTS[Math.floor(unit('advert', wing) * ADVERTS.length)], (x0 + x1 - wide) / 2, 1.08, 26, 3); it.w = wide; it.h = wide * 0.44; writable(it, `w:ad:${layer}:${wing}`); }
    }
  }

  // ---- the boards of surgeries, medical centres and hospitals ----
  const boards = new Set(); const middleOf = (s) => (s.x0 + s.x1) / 2;
  for (const first of sections.values()) {
    if (!STYLES[first.style].sign || boards.has(first.cells[0])) continue;
    const whole = new Set(joined(city, first.cells[0])); for (const c of whole) boards.add(c);
    const middle = [...whole].reduce((n, c) => n + c.x + 0.5, 0) / whole.size;
    // (a hospital's stands on its highest part)
    const parts = [...sections.values()].filter((s) => s.style === first.style && s.cells.some((c) => whole.has(c)));
    const section = parts.sort((a, b) => b.y1 - a.y1 || Math.abs(middleOf(a) - middle) - Math.abs(middleOf(b) - middle))[0];
    const { style, look, x0, x1, cells: own } = section; const sign = STYLES[style].sign;
    const low = own.filter((c) => c.y === 0); const near = low.find((c) => c.x === look.door) ?? low[0] ?? own[0];
    const p = PIECES[sign]; const wide = Math.min(p.w, x1 - x0 - 0.1); const high = (p.h * wide) / p.w;
    // a plate by the door; a board over the entry; a hospital's stands on its roof
    const [px, py, z] = style === 'surgery' ? [near.x + 0.5 - wide / 2, 0.76, 64] : style === 'medical' ? [(x0 + x1 - wide) / 2, 0.86, 64] : [(x0 + x1 - wide) / 2, look.top + 1.16, 54];
    const it = place(key(layer, near.x, near.y), sign, px, py, z, 3); it.w = wide; it.h = high;
  }

  // ---- what stands in the alleys ----
  for (const [x, floors] of alleys) {
    for (const t of alleyThings(x, floors, { cross: city.settings.connect !== false, things: city.settings.things !== false })) {
      const it = place(key(layer, x, t.floor), t.piece, t.x, t.y, t.z, 3);
      if (t.w) { it.w = t.w; it.h = t.h; }
    }
  }

  // ---- arcades, passages, skyways and side balconies, and the things that come and go ----
  for (const l of links) {
    if (l.choice === 'none') continue;
    const k = key(layer, l.near.x, l.near.y);
    const add = (piece, px, py, z, tint = null, flip = false) => place(k, piece, px, py, z, 3, tint, flip);
    if (l.type === 'side') { add(l.choice, l.side > 0 ? l.x0 : l.x1 - PIECES[l.choice].w, l.y - 0.05, 47, null, l.side < 0); continue; }
    if (THINGS[l.type]) {
      const { z, y, each } = THINGS[l.type]; const piece = PIECES[l.choice];
      const kit = l.type.startsWith('kit-');
      if ((l.type === 'aerial' || kit) && sections.get(sectionKey(l.near)).look.parapet === 'mast') continue;
      // (nothing else fits where a stair head stands)
      if (kit && items.some((i) => i.cell === k && i.piece === 'core-top')) continue;
      const before = items.length;
      if (l.type === 'hoarding') {
        const under = items.filter((i) => /^(top|core-top)/.test(i.piece) && i.x < l.x1 - 0.1 && i.x + i.w > l.x0 + 0.1 && i.y > l.y - 0.5 && i.y < l.y + 0.5);
        const high = under.length ? under.map((i) => i.y + i.h) : [l.y + 0.2];
        const bx = (l.x0 + l.x1) / 2 - piece.w / 2; const foot = Math.min(...high) - 0.1; const stand_ = Math.max(...high) - 0.1;
        writable(add(l.choice, bx, stand_, z), `w:${l.id}`);
        // raised over a stair head or a pediment, its legs carry on down to the parapet
        if (stand_ - foot > 0.05) for (const leg of [0.16, 0.86, 1.56]) { const it = add('post', bx + leg, foot, z - 0.1); it.h = stand_ - foot + 0.04; }
        continue;
      }
      const along = STREET_TYPES.includes(l.type);
      if (each) for (let x = l.x0; x < l.x1; x++) add(l.choice, x, y(l, piece), z);
      else if (l.type === 'car') add(l.choice, l.x0 + 0.5 - piece.w / 2, y(l, piece), z, PAINTS[Math.floor(unit('paint', l.x0) * PAINTS.length)], unit('facing', l.x0) < 0.3);
      else {
        const roof = l.type === 'aerial' || kit ? items.find((i) => i.cell === k && i.piece.startsWith('top-')) : null;
        add(l.choice, (l.x0 + l.x1) / 2 - piece.w / 2, y(l, piece) + (roof ? roof.h - 0.12 : 0), z);
      }
      // things on a roof stay on their own side of an alley
      if (kit || ['aerial', 'garden', 'terrace'].includes(l.type)) for (let i = before; i < items.length; i++) squeeze(items[i], Math.floor(items[i].x + items[i].w / 2));
      if (along) for (let i = before; i < items.length; i++) { items[i].front = true; if (items[i].piece === 'post-street') writable(items[i], `w:${l.id}`); }
      continue;
    }
    for (let x = l.x0; x < l.x1; x++) {
      if (l.type === 'tunnel') add('tunnel-mid', x, 0, 15);
      else add(l.choice, x, l.y, l.type === 'sky' ? 16 : 15);
    }
    const other = at(l.x1, l.y);
    if (l.type === 'arcade') { add('arcade-post', l.x0 - 0.03, 0, 33); add('arcade-post', l.x1 - 0.09, 0, 33); }
    else if (l.type === 'sky') { add('sky-brace', l.x0, l.y - 0.2, 17); add('sky-brace', l.x1 - PIECES['sky-brace'].w, l.y - 0.2, 17, null, true); }
    else { add(l.choice, l.x0, 0, 33, wallColour(l.near)); add(l.choice, l.x1 - PIECES[l.choice].w, 0, 33, wallColour(other ?? l.near), true); }
  }

  // ---- what you have placed on the street ----
  for (const t of placed) {
    const at_ = stand(t.kind); const k = `t:${t.id}`;
    const add = (piece, px, py, z, w, h, tint = null, flip = false) => { const it = place(k, piece, px, py, z, 3, tint, flip); if (w) it.w = w; if (h) it.h = h; it.front = true; it.kept = true; return it; };
    if (isLot(t.kind)) {
      // a lot stands behind whatever is along the street: its walls in their colour, and the rest over them
      const colours = lotColours(t.kind); const wide = bodyWide(t); const total = widthOf(t); const left = t.x - total / 2; const x = left + leftWidth(t);
      const m = messOf(t); const gr = grassOf(t); const bt = t.burnt ?? 0; const look = packLook(m, gr, bt); const tintOf = colours ? (bt ? blend(colours[t.look % colours.length], '#1f1b19', 0.82) : blend(colours[t.look % colours.length], '#7d7a70', m * 0.09)) : null;
      const body = place(k, bt === 2 ? 'rubble-lot' : t.kind, x, 0, at_.z, 3, bt === 2 ? null : tintOf, t.flip); body.kept = true; body.w = wide; body.mess = look;
      if (colours && bt !== 2) { const trim = place(k, trimOf(t.kind), x, 0, at_.z + 0.5, 3, null, t.flip); trim.kept = true; trim.mess = look; }
      // (the driveway crosses the footpath to the kerb, where the kerb is dropped to let a car over)
      for (const [from, dw] of DRIVES[t.kind] ?? []) { const d = place(k, 'driveway', x + (t.flip ? wide - from - dw : from), -0.56, at_.z + 0.4, 3, null, t.flip); d.w = dw; d.kept = true; d.mess = look; }
      for (const [piece, from, up, cw] of PARKED[t.kind] ?? []) {
        const car = place(k, piece, x + (t.flip ? wide - from - cw : from), up, at_.z + 0.6, 3, PAINTS[Math.floor(unit('parked', t.id) * PAINTS.length)], t.flip);
        car.h = (PIECES[piece].h * cw) / PIECES[piece].w; car.w = cw; car.kept = true;
      }
      // what has been added to it: pieces at its sides, a verandah over its front, things in the yard
      const variantOf = (e, i) => (e && e.v !== undefined ? e.v : Math.floor(unit('addv', t.id, i) * 1000));
      const parts = [{ x0: x, x1: x + wide, h: LOTS[t.kind][3] * 0.6 }];
      for (const [piece, from, aw, e] of bt === 2 ? [] : [...sidePlaces(t), ...sidePlacesRight(t, wide)]) {
        const a = place(k, piece, left + from, 0, at_.z + 0.2, 3, null, false); a.w = aw; if (e?.h) a.h = e.h; a.mess = packLook(m, gr, variantOf(e, from)); a.kept = true; parts.push({ x0: left + from, x1: left + from + aw, h: e?.h ?? ADDS[piece][3] });
        if (piece === 'add-carport') { const d = place(k, 'driveway', left + from + (aw - 1.0) / 2, -0.56, at_.z + 0.4, 3, null, false); d.w = 1.0; d.kept = true; d.mess = look; }
      }
      for (const a of bt === 2 ? [] : t.adds ?? []) {
        if (a.k === 'add-verandah') { const v = place(k, a.k, x, 0, at_.z + 0.7, 3, null, false); v.w = wide; v.mess = packLook(m, gr, variantOf(a, 99)); v.kept = true; }
        else if (ADDS[a.k][1] === 'yard') { const y = place(k, a.k, x + a.at * (wide - ADDS[a.k][2]), 0, at_.z + 0.35, 3, null, false); y.kept = true; }
      }
      // where two parts of the house meet, the game fits a downpipe and flashing
      parts.sort((p, q) => p.x0 - q.x0);
      for (let i = 0; i + 1 < parts.length; i++) {
        const p = parts[i]; const q = parts[i + 1]; if (Math.abs(q.x0 - p.x1) > 0.05) continue;
        const tall = Math.min(1.4, Math.max(p.h, q.h)); const low = Math.min(p.h, q.h) * 0.65;
        const j = place(k, 'add-join', p.x1 - 0.07, 0, at_.z + 0.75, 3, null, false); j.w = 0.14; j.mess = packLook(m, gr, Math.round(tall * 10) * 20 + Math.round(low * 10)); j.kept = true;
      }
      // mess: more of it the messier the house, each in its own place
      const scatter = (piece, n, z, up = 0) => { for (let i = 0; i < n; i++) { const p = place(k, piece, left + unit('messx', t.id, piece, i) * (total - MESS_PIECES[piece][0]), up, z, 3, null, unit('messf', t.id, piece, i) < 0.5); p.kept = true; } };
      if (m >= 1) scatter('mess-bin', m >= 3 ? 2 : 1, at_.z + 0.8);
      if (m >= 2) { scatter('mess-bags', Math.min(m - 1, 6), at_.z + 0.85); scatter('mess-weeds', Math.min(m - 1, 6), at_.z + 0.75); }
      if (m >= 3) { scatter('mess-junk', m >= 8 ? 3 : m >= 5 ? 2 : 1, at_.z + 0.82); scatter('mess-fridge', m >= 7 ? 2 : 1, at_.z + 0.78); }
      if (m >= 4) { scatter('mess-car', m >= 7 ? 2 : 1, at_.z + 0.84); scatter('mess-heap', Math.min(m - 3, 5), at_.z + 0.9); }
      if (m >= 3) scatter('mess-litter', Math.min(m - 2, 7), 67.5, -0.07);
      // lights: a porch light by the door, fairy lights along a verandah, little garden lights across the yard (not at a house that has been let go)
      if (m <= 4) { const pl = place(k, 'light-porch', x + wide * (0.1 + 0.25 * unit('porch', t.id)), 0.7, at_.z + 0.9, 3, null, false); pl.kept = true; }
      if (m <= 3 && (t.adds ?? []).some((a) => a.k === 'add-verandah')) { const ls = place(k, 'light-string', x, 0.74, at_.z + 0.95, 3, null, false); ls.w = wide; ls.kept = true; }
      if (m <= 3) for (let i = 0; i < 3; i++) { const st = place(k, 'light-stake', left + total * (0.18 + 0.32 * i + 0.1 * unit('stake', t.id, i)), 0.0, at_.z + 0.88, 3, null, false); st.kept = true; }
      continue;
    }
    if (!isShop(t.kind)) {
      const it = add(pieceOf(t.kind), t.x - at_.w / 2, at_.y, at_.z + (t.tier ?? 0) * 0.4, 0, 0, painted(t.kind) ? PAINTS[t.look % PAINTS.length] : null, t.flip);
      if (t.kind.startsWith('pot-')) it.mess = packLook(0, 0, Math.floor(unit('pot', t.id) * 1000));
      if (t.kind === 'post-street') { it.sign = `t:${t.id}`; if (t.name) it.words = cleanName(t.name); }
      continue;
    }
    // a shop front of its own: two bays of window, an awning and the sign
    const left = t.x - SHOP_WIDE / 2; const trade = TRADES[tradeOf(t.kind)]; const half = SHOP_WIDE / 2;
    for (const [i, open] of [FRONTS[t.look % FRONTS.length], 'gnd-shop-split'].entries()) {
      const front = t.shut ?? closed?.has(tradeOf(t.kind)) ? shutter(t.id) : open;
      add(front, left + i * half, 0, 57, half, 0.97);
      const d = DISPLAYS[front]; if (d && i === 0) add(`show-${trade.id}`, left + d[0] * half, d[1] * 0.97, 58, d[2] * half, d[3] * 0.97);
    }
    const colour = STYLES.brick.accents[t.id % STYLES.brick.accents.length];
    add('awning-shade', left, 0.55, 60, SHOP_WIDE); add('awning-flat', left, 0.76, 62, SHOP_WIDE, 0, colour);
    const sign = add(`sign-${trade.id}`, left + 0.05, 0.745, 64, SHOP_WIDE - 0.1); if (t.name) sign.words = cleanName(t.name);
  }

  // a house painted on, or drawn with the Pen in a house style, has a yard: lawn along its foot, a fence across the front with a gate, a letterbox, a shrub (in front of the drawn house)
  for (const b of city.drawn.values()) {
    if ((b.layer ?? 0) !== layer || !(b.family === 'paint' || (b.family === 'sketch' && b.style >= 3))) /* (Pen styles from 3 on are houses: art/sketched.js) */ continue;
    const q = boundsOf(b.parts.flat()); if (q.y0 > 0.1) continue;
    const x0 = q.x0 - 0.35; const w = q.x1 - q.x0 + 0.7; const fence = b.family === 'paint' ? { 'wall-brick': 2, 'wall-fibro': 1 }[PAINT_STYLES[b.style]?.wall] ?? 0 : b.style - 3; const look = packLook(0, 0, fence);
    for (const [piece, h, z] of [['yard-lawn', 0.16, 61], ['yard-garden', 0.5, 61.5], ['yard-fence', 0.34, 62]]) { const e = place(`d:${b.id}`, piece, x0, -0.02, z, 3, null, false); e.w = w; e.h = h; e.mess = look; e.front = true; e.kept = true; }
  }
  // the fence two neighbouring houses share, along the boundary: a post and palings, worn as the worse of the two
  for (const f of fenceLines(city, layer)) {
    const fm = Math.max(messOf(f.a), messOf(f.b)); const e = place(`f:${f.a.id}.${f.b.id}`, 'fence-shared', f.x - 0.06, 0, 21.5, 3, null, false); e.w = 0.12; e.mess = packLook(fm, 0); e.kept = true;
  }

  // wires run from each power pole to the next
  const poles = [...links.filter((l) => l.type === 'powerpole' && l.choice !== 'none').map((l) => ({ x: l.x0 + 0.5, k: key(layer, l.near.x, l.near.y) })),
    ...placed.filter((t) => t.kind === 'power-pole').map((t) => ({ x: t.x, k: `t:${t.id}` }))].sort((a, b) => a.x - b.x);
  for (let i = 0; i + 1 < poles.length; i++) {
    const a = poles[i]; const b = poles[i + 1]; if (b.x - a.x > 8.5 || b.x - a.x < 0.5) continue;
    const it = place(a.k, 'power-wires', a.x, 2.62, 71, 3); it.w = b.x - a.x; it.front = true; it.kept = true;
  }

  // ---- what a fire left of a block-built building: a burnt-out shell (charred walls, black holes where the windows were), or a heap ----
  const burnt = new Map([...sections].filter(([, s]) => s.look.burnt).map(([id, s]) => [id, s.look.burnt]));
  if (burnt.size) {
    const char = (tint) => blend(tint ?? '#9a9488', '#1e1a18', 0.8);
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; const id = typeof it.cell === 'string' ? spots.get(it.cell)?.section : undefined; const b = id && burnt.get(id); if (!b) continue;
      if (b === 2 || /^(in-|show-|awning|sign-|aircon|hood-|boards)/.test(it.piece)) { items.splice(i, 1); continue; }
      if (/^(win-|gnd-)/.test(it.piece)) { const g = GLASS[it.piece] ?? [0.12, 0.1, 0.76, 0.8]; it.piece = 'burnt-hole'; it.x += g[0]; it.y += g[1]; it.w = g[2]; it.h = g[3]; it.tint = null; continue; }
      if (/^(wall-|top-|pier|under-floor|parapet|roof)/.test(it.piece) || it.tint) it.tint = char(it.tint);
    }
    for (const [id, s] of sections) {
      const b = burnt.get(id); if (!b) continue;
      for (const c of s.cells) {
        const kc = key(layer, c.x, c.y);
        if (b === 2) { if (c.y === 0) { const r = place(kc, unit('rubble', c.x) < 0.5 ? 'rubble-a' : 'rubble-b', c.x, 0, 22, 3, null, unit('rubbleflip', c.x) < 0.5); r.kept = true; } }
        else { const w = place(kc, 'burnt-wash', c.x, c.y, 23, 3); w.kept = true; }
      }
    }
  }

  items.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  return { items, spots, sections, links, fits, held: fill.held, scaffold: fill.scaffold, stumps: fill.stumps, closed };
}

/** What is under a point on a block: { x, y, slot: 'window' | 'extra' | 'pipe' | 'top' | 'awning' }, or null if there is no block there. */
export function detailAt(city, dressed, wx, wy, layer = 0) {
  const x = Math.floor(wx); const y = Math.floor(wy);
  const spot = cellAt(city, x, y, layer) && dressed.spots.get(key(layer, x, y)); if (!spot) return null;
  const up = wy - y;
  const slot = spot.awning && up >= 0.68 && up <= 0.93 ? 'awning' : spot.roof && up > (spot.awning ? 0.93 : 0.82) ? 'top'
    : Math.abs(wx - (spot.pipeX + PIECES.pipe.w / 2)) <= 0.11 ? 'pipe' : y > 0 && up < 0.32 ? 'extra' : 'window';
  return { x, y, slot };
}

/** Taps one detail of one block round to its next choice. The top and the awning belong to the whole section. */
export function cycleDetail(city, dressed, at, layer = 0) {
  const spot = dressed.spots.get(key(layer, at.x, at.y));
  if (!cellAt(city, at.x, at.y, layer) || !spot) return { changes: [], label: '' };
  if (at.slot === 'top' || at.slot === 'awning') return cycleSection(city, dressed, at, at.slot, layer);
  if (at.slot === 'pipe') return { changes: setDetail(city, at.x, at.y, 'pipe', !spot.pipe, layer), label: spot.pipe ? 'Downpipe removed' : 'Downpipe added' };
  const list = at.slot === 'extra' ? EXTRAS : spot.choices;
  const next = list[(list.indexOf(spot[at.slot]) + 1) % list.length];
  return { changes: setDetail(city, at.x, at.y, at.slot, next, layer), label: PIECE_NAMES[next] };
}

/** The kinds of change that apply to a whole section at once. */
export const SECTION_KINDS = ['facade', 'windows', 'top', 'balcony', 'ground', 'colour', 'awning', 'wear'];

/** Taps a whole section round to its next facade, windows, top, balconies, ground floor, wall colour or awning. */
export function cycleSection(city, dressed, at, what, layer = 0) {
  const spot = dressed.spots.get(key(layer, at.x, at.y)); const section = spot && dressed.sections.get(spot.section);
  if (!section) return { changes: [], label: '' };
  const { style, look, cells } = section; const s = STYLES[style]; const changes = [];
  const pref = { ...city.prefs.get(spot.section) };
  const next = (list, now) => list[(list.indexOf(now) + 1) % list.length];
  /** Single bays that had their own choice follow the section again, so that the change shows everywhere. */
  const release = (names, test = () => true) => { for (const c of cells) for (const n of names) if (c.set[n] !== undefined && test(c)) changes.push(...setDetail(city, c.x, c.y, n, null, layer)); };
  let label = '';
  if (what === 'facade') {
    const facade = (look.design + 1) % s.designs.length;
    for (const n of Object.keys(pref)) if (!['colour', 'accent', 'trade', 'name', 'shut', 'wear', 'burnt'].includes(n)) delete pref[n];
    pref.facade = facade; release(['window', 'extra']); label = `Facade: ${s.designs[facade].name}`;
  } else if (what === 'windows') {
    pref.windows = next(s.mains, look.main); release(['window'], (c) => c.y > 0); label = PIECE_NAMES[pref.windows];
  } else if (what === 'top') {
    pref.top = next(s.tops, look.parapet); label = TOP_NAMES[pref.top];
  } else if (what === 'balcony') {
    if (look.top < 1) return { changes: [], label: 'Balconies start on the first floor' };
    const ids = BALCONIES.map((b) => b.id); pref.balcony = next(ids, look.balcony); release(['extra']); label = BALCONIES.find((b) => b.id === pref.balcony).name;
  } else if (what === 'ground') {
    if (section.y0 > 0) return { changes: [], label: 'This part has no ground floor' };
    pref.ground = next(s.shops, look.shop); release(['window'], (c) => c.y === 0); label = PIECE_NAMES[pref.ground];
  } else if (what === 'colour') {
    pref.colour = (look.colour + 1) % s.walls.length; label = `Wall colour ${pref.colour + 1} of ${s.walls.length}`;
  } else if (what === 'wear') {
    pref.wear = (look.wear + 1) % WEAR_NAMES.length; label = WEAR_NAMES[pref.wear];
  } else if (what === 'awning') {
    pref.awning = next(AWNINGS, look.awning); if (pref.awning === AWNINGS[0]) pref.accent = (look.accent + 1) % s.accents.length; label = AWNING_NAMES[pref.awning];
  }
  changes.push(...setPref(city, spot.section, pref));
  return { changes, label };
}

/**
 * Messier, Tidier, Run down, Spotless and Trash it on a block-built building: the whole section at the point is worn a step
 * more or less, or set to run-down (3) or fresh paint (0). Returns null where there is no building. (Trash it is as far as
 * wear goes: faded walls, boarded windows, streaks and rust.)
 */
export function messSection(city, dressed, kind, wx, wy, layer = 0) {
  const spot = dressed.spots.get(key(layer, Math.floor(wx), Math.floor(wy))); const section = spot && dressed.sections.get(spot.section);
  if (!section) return null;
  if (section.look.burnt && kind === 'mess-spotless') { const { burnt, ...rest } = city.prefs.get(spot.section) ?? {}; return { changes: setPref(city, spot.section, { ...rest, wear: 0 }), label: 'Built again' }; }
  if (section.look.burnt) return { changes: [], label: section.look.burnt === 2 ? 'It fell down: Spotless builds it again' : 'Burnt out: Spotless builds it again' };
  const was = section.look.wear;
  const to = kind === 'mess-up' ? Math.min(3, was + 1) : kind === 'mess-down' ? Math.max(0, was - 1) : kind === 'mess-rundown' || kind === 'mess-trash' ? 3 : 0;
  if (to === was) return { changes: [], label: `Already ${WEAR_NAMES[was].toLowerCase()}` };
  return { changes: setPref(city, spot.section, { ...city.prefs.get(spot.section), wear: to }), label: WEAR_NAMES[to] };
}

/** Taps something the game built between buildings round to its next kind, or off. */
export function cycleLink(city, link) {
  const list = LINKS[link.type]; const choice = list[(list.indexOf(link.choice) + 1) % list.length];
  return { changes: setPref(city, link.id, choice), label: LINK_NAMES[link.type][choice] };
}

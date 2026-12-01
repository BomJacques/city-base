// Things that come and go according to what is near them, as in Townscaper. Nobody places them: each rule looks at the
// blocks round a spot, so building something brings some in and takes others away. Pure rules; every thing can be tapped
// to another kind or switched off, like the links between buildings (links.js).
//
//   washing   a line strung across a gap of one or two bays between homes, every third floor
//   lamp      hung under a bridge or an overhang
//   garden    on a roof of up to four bays shut in by something taller on both sides
//   terrace   chairs, pots or an umbrella on a roof beside something taller
//   aerial    on a roof that stands higher than everything within three bays
//   street    a bin, bench, post box, phone box or sign beside a wall that faces open ground
//   tree      where there are at least three open bays next to a building
//   pole      a street lamp where there are five or more
//   powerpole timber poles at even spacing along the front footpath, wherever there are buildings
//   busstop   now and then along a built stretch
//   car       parked at the kerb here and there in front of buildings
//   hoarding  now and then on a roof two or more bays wide, well apart from the next
//   kit-*     odds and ends on other roofs, to suit the building under: chimneys, tanks, a clothes hoist, antennas, a cat
// (the last four of the street also follow buildings drawn with the Pen or Quick)
import { cellAt, WIDTH } from './city.js';
import { LINKS, STYLES, likeOf } from './styles.js';
import { spans } from './scaffold.js';
import { findLinks, ARCADE_SPAN } from './links.js';
import { unit, pick } from './random.js';
import { drawnList } from './drawn.js';
import { box } from './shapes.js';

export const WASH_SPAN = 2;
export const GARDEN_SPAN = 4;
export const AERIAL_CLEAR = 3; // how far round an aerial's roof must be lower
export const POLE_EVERY = 8; // bays between power poles
const BUS_EVERY = 29;

const STREET = {
  brick: ['street-aframe', 'street-postbox', 'street-phone', 'foot-bin', 'foot-bubbler', 'foot-dog'],
  flats: ['street-bin', 'street-postbox', 'street-bench', 'street-bin', 'foot-planter', 'foot-bikes'],
  office: ['street-bench', 'street-phone', 'foot-bin', 'street-postbox', 'foot-planter', 'foot-bikes', 'foot-bollard'],
};
const TREES = ['tree-jacaranda', 'tree-palm', 'tree-frangipani', 'tree-poinciana', 'tree-fig'];
/** The order things are found in under a finger: small things before the big ones behind them. */
const ORDER = ['car', 'busstop', 'powerpole', 'wares', 'street', 'pole', 'tree', 'terrace', 'aerial', 'hoarding', 'kit-brick', 'kit-flats', 'kit-office', 'garden', 'lamp', 'washing', 'sky', 'arcade', 'tunnel', 'side'];

/** The things on a layer, in the same form as links: { id, type, x0, x1, y, h (rows it takes up), near, choice }. */
export function findThings(city, layer = 0, links = []) {
  if (city.settings.things === false) return [];
  const at = (x, y) => cellAt(city, x, y, layer);
  const cells = [...city.cells.values()].filter((c) => c.layer === layer).sort((a, b) => a.y - b.y || a.x - b.x);
  const out = [];
  const add = (type, x0, x1, y, near, auto, h = 1) => {
    const id = `l:${layer}:${type}:${x0}:${y}`; const kept = city.prefs.get(id);
    out.push({ id, type, x0, x1, y, h, near, choice: LINKS[type].includes(kept) ? kept : auto });
  };
  const taken = new Set(); // bays a skyway already fills
  for (const l of links) if (l.type === 'sky' && l.choice !== 'none') for (let x = l.x0; x < l.x1; x++) taken.add(`${x},${l.y}`);
  const free = (x0, x1, y) => { for (let x = x0; x < x1; x++) if (at(x, y) || taken.has(`${x},${y}`)) return false; return true; };

  // ---- washing, across narrow gaps ----
  const rows = new Map(); for (const c of cells) { if (!rows.has(c.y)) rows.set(c.y, []); rows.get(c.y).push(c); }
  for (const [y, row] of rows) {
    if (y < 1) continue;
    for (let i = 0; i + 1 < row.length; i++) {
      const a = row[i]; const b = row[i + 1]; const x0 = a.x + 1; const x1 = b.x;
      if (x1 - x0 < 1 || x1 - x0 > WASH_SPAN || !free(x0, x1, y)) continue;
      const homes = likeOf(a.style) === 'flats' || likeOf(b.style) === 'flats'; const shops = likeOf(a.style) === 'brick' && likeOf(b.style) === 'brick';
      if ((!homes && !shops) || y % 3 !== Math.floor(unit('washfloor', x0, x1) * 3)) continue;
      add('washing', x0, x1, y, a, homes ? pick(['wash-clothes', 'wash-sheets'], 'wash', x0, y) : 'wash-bunting');
    }
  }

  // ---- lamps under bridges and overhangs ----
  for (const s of spans((x, y) => at(x, y), WIDTH, 40)) {
    if (s.kind !== 'bridge' && s.kind !== 'strut') continue;
    const x = Math.floor((s.a + s.b) / 2); const y = s.y - 1;
    if (!at(x, y)) add('lamp', x, x + 1, y, at(x, s.y), unit('lamp', x, y) < 0.5 ? 'lamp-hang' : 'lamp-lantern');
  }

  // ---- roofs: gardens where shut in, a terrace beside something taller ----
  // (nothing stands on a pitched roof)
  const roofs = cells.filter((c) => !at(c.x, c.y + 1) && !STYLES[c.style]?.pitched);
  for (let i = 0; i < roofs.length; i++) {
    const first = roofs[i]; let j = i; while (j + 1 < roofs.length && roofs[j + 1].y === first.y && roofs[j + 1].x === roofs[j].x + 1) j++;
    const last = roofs[j]; const y = first.y + 1; i = j;
    const left = !!at(first.x - 1, y); const right = !!at(last.x + 1, y);
    if (!left && !right) continue;
    const long = last.x - first.x + 1;
    if (left && right && long <= GARDEN_SPAN) { if (free(first.x, last.x + 1, y)) add('garden', first.x, last.x + 1, y, first, pick(['garden-green', 'garden-pergola'], 'garden', first.x, y)); continue; }
    for (const c of [left ? first : null, right ? last : null]) {
      if (c && free(c.x, c.x + 1, y)) add('terrace', c.x, c.x + 1, y, c, pick(['roof-umbrella', 'roof-chairs', 'roof-plants'], 'terrace', c.x, y));
    }
  }

  // ---- aerials on whatever stands highest round about ----
  const tops = new Array(WIDTH).fill(-1); for (const c of cells) tops[c.x] = Math.max(tops[c.x], c.y);
  for (let a = 0; a < WIDTH; a++) {
    const h = tops[a]; if (h < 2) continue;
    let b = a; while (b + 1 < WIDTH && tops[b + 1] === h) b++;
    let highest = true;
    for (let d = 1; d <= AERIAL_CLEAR; d++) highest = highest && (tops[a - d] ?? -1) < h && (tops[b + d] ?? -1) < h;
    if (highest) { const x = a + Math.floor(unit('aerialat', a, h) * (b - a + 1)); if (free(x, x + 1, h + 1)) add('aerial', x, x + 1, h + 1, at(x, h), pick(['aerial-yagi', 'aerial-dish', 'aerial-vane'], 'aerial', x, h)); }
    a = b;
  }

  // ---- a hoarding here and there, on a wide roof with nothing else on it ----
  let lastBoard = -20;
  for (const c of roofs.slice().sort((a, b) => a.x - b.x || b.y - a.y)) {
    const next = at(c.x + 1, c.y); const y = c.y + 1;
    if (y < 2 || !next || likeOf(c.style) === 'office' || likeOf(next.style) === 'office' || !roofs.includes(next) || at(c.x + 1, y) || c.x - lastBoard < 10 || unit('hoarding', c.x, y) >= 0.3) continue;
    if (!free(c.x, c.x + 2, y) || !free(c.x, c.x + 2, y + 1) || out.some((t) => t.y === y && t.x0 < c.x + 2 && t.x1 > c.x)) continue;
    lastBoard = c.x; add('hoarding', c.x, c.x + 2, y, c, pick(['hoarding-paint', 'hoarding-soap', 'hoarding-drink'], 'board', c.x, y), 2);
  }

  // ---- odds and ends on the other roofs, never two side by side ----
  for (const c of roofs.slice().sort((a, b) => a.x - b.x || a.y - b.y)) {
    const y = c.y + 1; const type = `kit-${likeOf(c.style)}`;
    if (unit('kit', c.x, y) >= { brick: 0.2, flats: 0.28, office: 0.34 }[likeOf(c.style)] || !free(c.x, c.x + 1, y)) continue;
    if (out.some((t) => t.y <= y && t.y + t.h > y && t.x0 <= c.x && t.x1 > c.x) || out.some((t) => t.type.startsWith('kit-') && t.y === y && Math.abs(t.x0 - c.x) < 2)) continue;
    add(type, c.x, c.x + 1, y, c, pick(LINKS[type].slice(0, -1), 'kitwhat', c.x, y));
  }

  // ---- the open ground beside buildings ----
  const open = (x) => x >= 0 && x < WIDTH && tops[x] < 0;
  const used = new Set(); const trees = [];
  for (const c of cells) {
    if (c.y !== 0) continue;
    for (const side of [1, -1]) {
      let n = 0; while (n < 9 && open(c.x + side * (n + 1))) n++;
      if (!n) continue;
      const end = c.x + side * (n + 1);
      if (n <= ARCADE_SPAN && at(end, 0)) continue; // a lane: the arcade has it
      const bay = (d) => c.x + side * d;
      const put = (type, x, auto, high) => { used.add(x); add(type, x, x + 1, 0, c, auto, high); };
      if (!used.has(bay(1)) && unit('street', c.x, side) < 0.7) put('street', bay(1), pick(STREET[likeOf(c.style)], 'streetkind', c.x, side), 1);
      if (n >= 3 && !used.has(bay(2)) && unit('tree', c.x, side) < 0.7 && trees.every((t) => Math.abs(t - bay(2)) >= 2)) { trees.push(bay(2)); put('tree', bay(2), pick(TREES, 'treekind', c.x, side), 3); }
      if (n >= 5 && !used.has(bay(4)) && unit('pole', c.x, side) < 0.6) put('pole', bay(4), 'street-lamp', 2);
    }
  }
  // ---- along the front street, in front of whatever is built ----
  if (layer === 0) {
    const ground = new Map(); for (const c of cells) if (c.y === 0) ground.set(c.x, c);
    for (const b of drawnList(city, 0)) {
      const q = box(b.parts.flat()); if (q.y0 >= 1) continue;
      for (let x = Math.max(0, Math.floor(q.x0 + 0.3)); x < Math.min(WIDTH, q.x1 - 0.3); x++) if (!ground.has(x)) ground.set(x, { layer: 0, x, y: 0, style: 'brick' });
    }
    const beside = (x, reach) => { for (let d = 0; d <= reach; d++) for (const at_ of [x - d, x + d]) if (ground.has(at_)) return ground.get(at_); return null; };
    for (let x = 3; x < WIDTH; x += POLE_EVERY) { const c = beside(x, 4); if (c) add('powerpole', x, x + 1, 0, c, 'power-pole', 3); }
    // (never on the same spot as a pole)
    // (it stands in an open bay close by where there is one, so as not to hide a shop)
    const onPole = (x) => (x - 3) % POLE_EVERY === 0;
    for (let at_ = 14; at_ < WIDTH; at_ += BUS_EVERY) {
      const open_ = [0, 1, -1, 2, -2, 3, -3].map((d) => at_ + d).find((x) => !ground.has(x) && !onPole(x) && beside(x, 2));
      const x = open_ ?? (onPole(at_) ? at_ + 2 : at_); const c = beside(x, 2); if (c) add('busstop', x, x + 1, 0, c, 'bus-stop', 1);
    }
    let last = -9;
    for (let x = 1; x < WIDTH - 1; x++) {
      const c = beside(x, 1); if (!c || x - last < 4 || unit('car', x) >= 0.2) continue;
      last = x; add('car', x, x + 1, 0, c, pick(['car-sedan', 'car-ute', 'car-wagon', 'car-sedan', 'car-van'], 'carkind', x), 1);
    }
  }
  return out;
}

/** Everything round the buildings: the links between them and the things that come and go, with clashes settled. */
export function surroundings(city, layer = 0) {
  const links = findLinks(city, layer); const things = findThings(city, layer, links);
  // a washing line takes the place of a side balcony in the same bay
  const washed = new Set(); for (const t of things) if (t.type === 'washing' && t.choice !== 'none') for (let x = t.x0; x < t.x1; x++) washed.add(`${x},${t.y}`);
  return [...things, ...links.filter((l) => l.type !== 'side' || !washed.has(`${l.x0},${l.y}`))].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
}

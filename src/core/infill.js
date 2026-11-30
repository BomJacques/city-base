// Buildings instead of scaffolding. Any floor with nothing under it, in blocks or under a Pen or Quick building, is
// held up by more building, worked out afresh from the city each time, so that it comes and goes as scaffolding does
// and anything built there simply takes its place:
//   brackets  stone or concrete under a short overhang
//   arch      under a bridge between two buildings, with a pier down each wall where it is not far to fall
//   mixed     rooms with windows and doors, here and there a way through: plain, in their own older colours
//   rooms, arches, piers   the same, one kind all through (chosen with the Change tool)
//   stumps    a house raised a floor off the street keeps its timber stumps
//   scaffold  scaffolding, where the setting or the player asks for it
// Pure rules: names of pieces and where they go.
import { cellAt, setPref, WIDTH, HEIGHT } from './city.js';
import { spans } from './scaffold.js';
import { drawnList, under } from './drawn.js';
import { box, heights, roofBelow } from './shapes.js';
import { unit, pick } from './random.js';

export const FILL_SETTINGS = ['all', 'half', 'short', 'none'];
export const TREATMENTS = ['auto', 'rooms', 'arches', 'piers', 'scaffold'];
export const TREATMENT_NAMES = { auto: 'The game’s choice', rooms: 'Rooms', arches: 'Arches', piers: 'Piers', scaffold: 'Scaffolding' };

const WALLS = ['#a89a84', '#b08a72', '#8f9a8c', '#bcae90', '#948795', '#979ea2', '#a77c68'];
const STONE = '#c6b294'; const CONCRETE = '#b3b2aa';
const UPPER = ['win-small', 'win-louvre', 'win-pair', 'win-sash', 'win-small', 'win-awning', 'panel-slats', 'blank'];
const STREET_FRONT = ['gnd-flat-window', 'gnd-garage', 'gnd-flat-door', 'gnd-shop-roller', 'blank'];

/** Every stretch held in the air on a layer: { id, kind, a, b, y, left, right, drawn?, cols: [{ c, x0, x1, foot, top }] },
 *  one column to each bay with room under it. */
export function stretches(city, layer = 0) {
  const at = (x, y) => cellAt(city, x, y, layer); const drawn = drawnList(city, layer); const out = [];
  for (const s of spans(at, WIDTH, HEIGHT)) {
    if (s.kind === 'tunnel') continue;
    const cols = [];
    for (let c = s.a; c <= s.b; c++) {
      let foot = s.y - 1; while (foot >= 0 && !at(c, foot)) foot--;
      foot = Math.max(foot + 1, drawn.length ? roofBelow(drawn, c + 0.5, s.y) : 0);
      if (s.y - foot > 0.2) cols.push({ c, x0: c, x1: c + 1, foot, top: s.y });
    }
    out.push({ ...s, id: `l:${layer}:fill:${s.a}:${s.y}`, cols });
  }
  for (const b of drawn) {
    const q = box(b.parts.flat()); if (q.y0 <= 0.2) continue;
    const others = under(city, b); const cols = [];
    for (let c = Math.floor(q.x0); c < q.x1; c++) {
      const x0 = Math.max(c, q.x0 + 0.08); const x1 = Math.min(c + 1, q.x1 - 0.08); if (x1 - x0 < 0.3) continue;
      // how low the building's own underside comes across this bay
      const own = [x0 + 0.05, (x0 + x1) / 2, x1 - 0.05].map((x) => Math.min(...heights(b.parts, x))).filter(Number.isFinite);
      if (!own.length) continue;
      // (carried up behind the building, which stands in front)
      const top = Math.max(...own); const foot = roofBelow(others, (x0 + x1) / 2, Math.min(...own));
      if (top - foot > 0.2) cols.push({ c, x0, x1, foot, top });
    }
    if (cols.length) out.push({ id: `l:${layer}:fill:d${b.id}`, drawn: b.id, kind: 'legs', left: false, right: false, a: cols[0].c, b: cols.at(-1).c, y: Math.ceil(q.y0), cols });
  }
  return out;
}

/** What holds one stretch up. setting: how much the game fills in; chosen: what the player has asked for here. */
export function treat(s, setting = 'all', chosen) {
  if (chosen !== 'auto' && TREATMENTS.includes(chosen)) return chosen;
  if (setting === 'none') return 'scaffold';
  const deep = Math.max(0, ...s.cols.map((c) => c.top - c.foot));
  // a house raised a floor off the street stands on stumps, as they do in Brisbane
  if (s.kind === 'legs' && !s.left && !s.right && s.cols.every((c) => c.foot === 0) && deep <= 1.3) return setting === 'all' ? 'stumps' : 'scaffold';
  if (s.kind === 'strut') return 'brackets';
  if (s.kind === 'bridge') return 'arch';
  return setting === 'all' || (setting === 'half' && deep <= 3) ? 'mixed' : 'scaffold';
}

/**
 * Everything that holds up one layer: { items: [{ piece, x, y, w, h, z, tint, flip, id }], held: [{ id, treatment, cols }],
 * covered: Set of 'x,floor' now filled, scaffold: Map of 'a,y' to the material of each block stretch left to scaffolding,
 * stumps: Set of drawn buildings that stand on their own legs }.
 */
export function planInfill(city, layer = 0) {
  const items = []; const held = []; const covered = new Set(); const scaffold = new Map(); const stumps = new Set();
  const setting = city.settings.fill ?? 'all';
  const taken = new Set(); // 'x,floor' filled by an earlier column, to leave out the edges between them
  const all = stretches(city, layer);
  for (const s of all) for (const c of s.cols) for (let r = Math.floor(c.foot); r < c.top - 0.01; r++) taken.add(`${c.c},${r}`);
  for (const s of all) {
    const treatment = treat(s, setting, city.prefs.get(s.id));
    held.push({ id: s.id, treatment, cols: s.cols });
    if (treatment === 'scaffold' || treatment === 'stumps') {
      if (s.drawn) stumps.add(s.drawn); else scaffold.set(`${s.a},${s.y}`, treatment === 'stumps' ? 'timber' : city.settings.support);
      continue;
    }
    const style = s.drawn ? null : cellAt(city, s.a, s.y, layer)?.style;
    const stone = style === 'brick' ? STONE : CONCRETE;
    const put = (piece, x, y, w, h, z, tint = null, flip = false) => items.push({ piece, x, y, w, h, z, tint, flip, id: s.id });
    const cover = (c, from) => { for (let r = Math.floor(from); r < c.top - 0.01; r++) covered.add(`${c.c},${r}`); };
    const first = s.cols[0]; const last = s.cols.at(-1);

    if (treatment === 'brackets' && !s.drawn && (s.left || s.right)) {
      const span = s.b - s.a + 1; const wide = span * 0.9; const high = Math.min(0.95, 0.5 + 0.22 * span);
      put('fill-bracket', s.left ? s.a : s.b + 1 - wide, s.y - high, wide, high, 33, stone, !s.left);
      for (const c of s.cols) cover(c, s.y - 1);
    } else if (treatment === 'arch' || treatment === 'brackets') {
      // one arch from end to end; piers go down the walls where it is not far
      const x0 = first.x0; const x1 = last.x1; const top = Math.min(...s.cols.map((c) => c.top));
      put('fill-span', x0, top - 0.62, x1 - x0, 0.62, 15, stone);
      for (const [c, x] of [[first, x0], [last, x1 - 0.17]]) if (c.top - c.foot <= 3.2 && c.top - c.foot > 0.5) put('fill-pier', x, c.foot, 0.17, top - c.foot - 0.12, 33, stone);
      for (const c of s.cols) cover(c, c.top - 1);
    } else if (treatment === 'piers') {
      const posts = [];
      for (let i = 0; i < s.cols.length; i += 2) posts.push([s.cols[i], s.cols[i].x0 + 0.13]);
      posts.push([last, last.x1 - 0.13]);
      for (const [i, [c, x]] of posts.entries()) {
        put('fill-pier', x - 0.13, c.foot, 0.26, c.top - c.foot, 15, stone);
        const next = posts[i + 1]; if (next && next[1] - x > 0.4) { const top = Math.min(c.top, next[0].top); put('fill-span', x, top - 0.4, next[1] - x, 0.4, 16, stone); }
      }
      for (const c of s.cols) cover(c, c.foot);
    } else {
      for (const [i, c] of s.cols.entries()) {
        const w = c.x1 - c.x0; const deep = c.top - c.foot;
        // a few bays at a time are built alike, as if added bit by bit
        const group = Math.floor((c.c - s.a) / 3);
        const wall = unit('fillwall', s.id, group) < 0.45 ? 'wall-brick' : 'wall-render';
        const colour = pick(WALLS, 'fillcolour', s.id, group);
        // (now and then an open end of a long stretch is left to a pier)
        const open = treatment === 'mixed' && s.cols.length >= 3 && ((i === 0 && !s.left) || (i === s.cols.length - 1 && !s.right)) && unit('fillpier', s.id, c.c) < 0.3;
        cover(c, c.foot);
        if (open) { put('fill-pier', i === 0 ? c.x0 : c.x1 - 0.28, c.foot, 0.28, deep, 15, stone); put('fill-span', c.x0, c.top - 0.45, w, 0.45, 16, stone); continue; }
        if (treatment === 'arches') {
          const floors = Math.max(1, Math.round(deep / 1.15)); const step = deep / floors;
          for (let n = 0; n < floors; n++) put('fill-arch', c.x0, c.foot + n * step, w, step, 10, stone);
        } else {
          for (let r = c.foot; r < c.top - 0.01; r += 1) {
            const h = Math.min(1, c.top - r);
            if (treatment === 'mixed' && r === c.foot && h > 0.7 && unit('passage', c.c, s.y) < 0.28) { put('fill-arch', c.x0, r, w, h, 10, colour); continue; }
            put(wall, c.x0, r, w, h, 10, colour);
            if (h >= 0.6) {
              const what = pick(r < 0.5 ? STREET_FRONT : UPPER, 'fillwindow', c.c, Math.round(r * 10));
              if (what !== 'blank') put(what, c.x0, r, w, h, 20, what === 'panel-slats' ? '#8a6e58' : null);
            }
            if (unit('fillpatch', c.c, Math.round(r * 10)) < 0.22) put('patch', c.x0 + w * 0.15, r + h * 0.2, w * 0.5, h * 0.34, 12);
          }
          if (unit('fillstreak', c.c, s.y) < 0.5) put('streaks', c.x0, c.top - Math.min(0.55, deep), w, Math.min(0.55, deep), 22);
        }
        put('slab', c.x0, c.top - 0.07, w, 0.13, 45);
      }
      // light along the open left side of each column, shade down its right
      for (const c of s.cols) for (let r = Math.floor(c.foot); r < c.top - 0.01; r++) {
        const y = Math.max(r, c.foot); const h = Math.min(r + 1, c.top) - y; if (h < 0.1) continue;
        const open = (dx) => !taken.has(`${c.c + dx},${r}`) && !cellAt(city, c.c + dx, r, layer);
        if (open(-1)) put('edge-light', c.x0, y, 0.08, h, 30);
        if (open(1)) put('edge-shade', c.x1 - 0.13, y, 0.13, h, 30);
      }
    }
  }
  return { items, held, covered, scaffold, stumps };
}

/** The support under a point, whatever it is made of, or null. */
export const heldAt = (held, wx, wy) => held.find((h) => h.cols.some((c) => wx >= c.x0 && wx < c.x1 && wy >= c.foot && wy < c.top)) ?? null;
/** The outline of one, for showing which was tapped. */
export function heldBox(h) {
  const x0 = Math.min(...h.cols.map((c) => c.x0)); const y0 = Math.min(...h.cols.map((c) => c.foot));
  return { x: x0, y: y0, w: Math.max(...h.cols.map((c) => c.x1)) - x0, h: Math.max(...h.cols.map((c) => c.top)) - y0 };
}

/** Taps a support round to its next kind. */
export function cycleHeld(city, h) {
  const now = city.prefs.get(h.id) ?? 'auto'; const next = TREATMENTS[(TREATMENTS.indexOf(now) + 1) % TREATMENTS.length];
  return { changes: setPref(city, h.id, next === 'auto' ? null : next), label: TREATMENT_NAMES[next] };
}

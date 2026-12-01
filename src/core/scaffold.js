// What holds the buildings up. Adapted from the Machine Base support planner, reworked for blocks on a grid.
// Any stretch of floor with nothing under it gets one structure:
//   tunnel  a first floor over a lane of up to three bays between two buildings: it needs nothing (see links.js)
//   strut   a short overhang (one or two bays) joined to a building on one side: braces back to its wall
//   bridge  up to five bays between two buildings: a girder with a brace at each end
//   legs    everything else: uprights down to the street or the roof below, with braced bays, decks, ladders and cloth
// Pure numbers. Nothing here ever passes through a block: legs stop at the first roof under them.
import { likeOf } from './styles.js';
import { unit } from './random.js';

export const MATERIALS = ['steel', 'timber', 'iron'];
export const BRIDGE_SPAN = 5;
export const STRUT_SPAN = 2;
export const TUNNEL_SPAN = 3;

/** What the game chooses when left to itself. */
export function autoMaterial(style, gap) {
  if (gap <= 1) return 'timber';
  if (likeOf(style) === 'office') return 'steel';
  if (likeOf(style) === 'brick') return 'iron';
  return gap <= 3 ? 'timber' : 'steel';
}

/**
 * occupied(x, y) gives the style of the block there, or a false value.
 * Returns [{ id, kind, material, x0, x1, y, parts }], each part one of:
 *   { part: 'upright' | 'beam' | 'brace' | 'plank' | 'rail' | 'ladder', ax, ay, bx, by, stage }   a length from a to b
 *   { part: 'foot' | 'cap' | 'joint', ax, ay, stage }                                             a fitting at a point
 *   { part: 'cloth', ax, ay, bx, by, stage }                                                      a panel from corner to corner
 */
export function planSupports(occupied, { width, height, material = 'auto', take }) {
  const occ = (x, y) => (x >= 0 && x < width && y >= 0 && y < height ? occupied(x, y) : null);
  // (take: asked of each stretch, the material to scaffold it in, or nothing where building holds it instead)
  return spans(occ, width, height).filter((s) => s.kind !== 'tunnel').flatMap((s) => { const m = take ? take(s) : material; return m ? [support(occ, s, m)] : []; });
}

/** Every stretch of floor with nothing under it: bays a to b on floor y, whether a building holds each end, and its kind. */
export function spans(occupied, width, height) {
  const occ = (x, y) => (x >= 0 && x < width && y >= 0 && y < height ? occupied(x, y) : null);
  const out = [];
  for (let y = 1; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!occ(x, y) || occ(x, y - 1)) continue;
      const a = x; while (occ(x + 1, y) && !occ(x + 1, y - 1)) x++;
      // a neighbour on the same floor, outside the stretch, necessarily has something under it
      const left = !!occ(a - 1, y); const right = !!occ(x + 1, y); const long = x - a + 1;
      const kind = left && right ? (y === 1 && long <= TUNNEL_SPAN ? 'tunnel' : long <= BRIDGE_SPAN ? 'bridge' : 'legs') : (left || right) && long <= STRUT_SPAN ? 'strut' : 'legs';
      out.push({ a, b: x, y, left, right, kind });
    }
  }
  return out;
}

function support(occ, { a, b, y, left, right, kind }, chosen) {
  const span = b - a + 1;
  /** The height of whatever is first under this floor in a column. */
  const ground = (c) => { for (let k = y - 1; k >= 0; k--) if (occ(c, k)) return k + 1; return 0; };
  const column = (x) => Math.max(a, Math.min(b, Math.floor(x)));
  let lowest = y; for (let c = a; c <= b; c++) lowest = Math.min(lowest, ground(c));
  const material = MATERIALS.includes(chosen) ? chosen : autoMaterial(occ(a, y), y - lowest);
  const parts = [];
  const line = (part, ax, ay, bx, by, stage) => parts.push({ part, ax, ay, bx, by, stage });
  const point = (part, ax, ay, stage) => parts.push({ part, ax, ay, stage });
  const under = y - 0.07;
  /** Braces from a building's wall out under the floor. dir 1: the wall is on the left. */
  const bracket = (wall, dir, reach, drop, stage) => {
    line('upright', wall + dir * 0.05, y - drop - 0.05, wall + dir * 0.05, under, stage);
    line('brace', wall + dir * 0.05, y - drop, wall + dir * reach, y - 0.1, stage + 1);
    point('joint', wall + dir * 0.06, y - drop, stage + 1); point('joint', wall + dir * reach, y - 0.1, stage + 2);
  };

  if (kind === 'strut') {
    const wall = left ? a : b + 1; const dir = left ? 1 : -1; const drop = Math.min(0.92, 0.55 + 0.2 * span);
    bracket(wall, dir, span * 0.84, drop, 0);
    if (span === 2) line('brace', wall + dir * 0.05, y - drop * 0.5, wall + dir * 0.85, y - 0.1, 2);
  } else if (kind === 'bridge') {
    const low = y - 0.38;
    line('beam', a, low, b + 1, low, 1);
    for (let i = 0; i <= span; i++) { const x = Math.max(a + 0.05, Math.min(b + 0.95, a + i)); line('upright', x, low, x, under, 2); point('joint', x, low, 3); }
    for (let i = 0; i < span; i++) line('brace', a + i, i % 2 ? under : low, a + i + 1, i % 2 ? low : under, 3);
    bracket(a, 1, 0.62, 0.9, 0); bracket(b + 1, -1, 0.62, 0.9, 0);
  } else {
    const first = a + 0.14; const last = b + 0.86; const xs = [];
    if (left && right) { const n = Math.ceil(span / 3); for (let i = 1; i < n; i++) xs.push(a + (span * i) / n); }
    else if (left) for (let x = last; x > a + 1; x -= 2) xs.unshift(x);
    else if (right) for (let x = first; x < b; x += 2) xs.push(x);
    else { const n = Math.max(1, Math.ceil((last - first) / 2)); for (let i = 0; i <= n; i++) xs.push(first + ((last - first) * i) / n); }
    for (const x of xs) {
      const foot = Math.max(ground(column(x - 0.08)), ground(column(x + 0.08)));
      line('upright', x, foot, x, under, 0); point('foot', x, foot, 0);
      if (material === 'timber') point('cap', x, y - 0.14, 2);
      for (const d of [-1, 1]) { const to = x + d * 0.36; if (to > a && to < b + 1) { line('brace', x, y - 0.46, to, y - 0.1, 2); point('joint', to, y - 0.1, 3); } }
    }
    if (left) bracket(a, 1, 0.8, 0.8, 1);
    if (right) bracket(b + 1, -1, 0.8, 0.8, 1);
    // the bays between uprights, and between an upright and a wall
    const posts = [...(left ? [a + 0.05] : []), ...xs, ...(right ? [b + 0.95] : [])];
    let laddered = false;
    for (let i = 0; i + 1 < posts.length; i++) {
      const p = posts[i]; const q = posts[i + 1];
      let low = 0; for (let c = column(p - 0.08); c <= column(q + 0.08); c++) low = Math.max(low, ground(c));
      const tall = y - low; if (tall < 0.5) continue;
      const n = Math.max(1, Math.round(tall)); const step = tall / n;
      for (let k = 0; k < n; k++) {
        const from = low + step * k; const to = low + step * (k + 1); const stage = 1 + k;
        if (k < n - 1) line('beam', p, to, q, to, stage);
        // braces start just above the floor of their bay, so that nothing pokes into the footpath or the roof below
        const sill = from + 0.07;
        if (material === 'iron') { line('brace', p, sill, q, to - 0.06, stage); line('brace', q, sill, p, to - 0.06, stage); }
        else if ((k + Math.floor(unit('brace', a, y, i) * 2)) % 2) line('brace', p, sill, q, to - 0.06, stage);
        else line('brace', q, sill, p, to - 0.06, stage);
        if (material === 'steel' && tall >= 3 && unit('cloth', p, from) < 0.3) line('cloth', p, from, q, to, stage + 2);
      }
      // plank decks with a rail every second floor, and a ladder up to the highest
      if (tall >= 2.5) for (let d = y - 2; d > low + 0.8; d -= 2) { line('plank', p - 0.08, d, q + 0.08, d, 1 + Math.floor(d - low)); line('rail', p, d, q, d, 2 + Math.floor(d - low)); }
      if (!laddered && tall >= 2) {
        const x = p + Math.min(0.46, (q - p) / 2); const top = tall >= 2.8 ? y - 1.65 : under - 0.05;
        line('ladder', x, low, x, top, 3); laddered = true;
      }
    }
  }
  line('beam', a, under, b + 1, under, 4);
  return { id: `${kind}:${material}:${a}-${b}:${y}`, kind, material, x0: a, x1: b + 1, y, parts };
}

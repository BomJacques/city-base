// What goes between buildings: a narrow lane is left open (an arcade can be chosen for it), and the game builds a
// passage where a floor spans one,
// skyways between facing walls, and small balconies out into a gap. They live only in empty places, so building there
// takes them away. Pure rules; each can be tapped to another kind or switched off, and the choice is remembered.
import { cellAt, WIDTH } from './city.js';
import { LINKS, STYLES, likeOf } from './styles.js';
import { unit } from './random.js';

export const ARCADE_SPAN = 3; // widest lane that gets an arcade or a passage
export const SKY_SPAN = 4; // widest gap a skyway crosses
const SKY_EVERY = 8; // floors between skyways in the same gap

const SIDE = { brick: 'side-lace', flats: 'side-solid' }; // offices had none

/**
 * Every link on a layer: [{ id, type: 'arcade' | 'tunnel' | 'sky' | 'side', x0, x1 (one past the last bay), y,
 * side (-1 or 1, side balconies only), near: the block it hangs from, choice }]. A choice of 'none' draws nothing but
 * stays in the list, so that it can be brought back.
 */
export function findLinks(city, layer = 0) {
  if (city.settings.connect === false) return [];
  const at = (x, y) => cellAt(city, x, y, layer);
  const rows = new Map();
  for (const c of city.cells.values()) if (c.layer === layer) { if (!rows.has(c.y)) rows.set(c.y, []); rows.get(c.y).push(c); }
  const out = [];
  const link = (type, x0, x1, y, near, auto, side) => {
    const id = side ? `l:${layer}:side:${near.x}:${y}:${side}` : `l:${layer}:${type}:${x0}:${y}`;
    const kept = city.prefs.get(id);
    out.push({ id, type, x0, x1, y, side, near, choice: LINKS[type].includes(kept) ? kept : auto });
  };
  const gaps = new Map(); const bridged = new Set();

  for (const y of [...rows.keys()].sort((a, b) => a - b)) {
    const row = rows.get(y).sort((a, b) => a.x - b.x);
    for (let i = 0; i + 1 < row.length; i++) {
      const left = row[i]; const right = row[i + 1]; const x0 = left.x + 1; const x1 = right.x; const wide = x1 - x0;
      if (wide < 1) continue;
      const clear = (floor) => { for (let x = x0; x < x1; x++) if (at(x, floor)) return false; return true; };
      if (y === 0 && wide <= ARCADE_SPAN) {
        let covered = true; for (let x = x0; x < x1; x++) covered = covered && !!at(x, 1);
        if (covered) link('tunnel', x0, x1, 0, left, likeOf(left.style) === 'brick' ? 'tunnel-arch' : 'tunnel-square');
        // a lane stays an open alley; an arcade across it is a choice
        else link('arcade', x0, x1, 0, left, 'none');
      } else if (y >= 2 && wide <= SKY_SPAN && clear(y - 1) && clear(y + 1)) {
        const k = `${x0}:${x1}`; if (!gaps.has(k)) gaps.set(k, []); gaps.get(k).push({ y, left, right, x0, x1 });
      }
    }
  }
  // one skyway low down in each gap, and another every few floors above it: fixed by height, so building up never moves one
  for (const floors of gaps.values()) {
    const { x0, x1 } = floors[0];
    const from = 2 + Math.floor(unit('skyfloor', x0, x1) * 2);
    for (const f of floors) {
      if (f.y < from || (f.y - from) % SKY_EVERY !== 0) continue;
      const styles = [f.left.style, f.right.style];
      // walkways mostly joined offices; between other buildings one is a choice
      if (styles.some((q) => STYLES[q]?.pitched)) continue;
      const office = styles.map(likeOf).includes('office');
      link('sky', x0, x1, f.y, f.left, office ? 'sky-glass' : 'none');
      if (office) for (let x = x0; x < x1; x++) bridged.add(`${x},${f.y}`);
    }
  }
  // side balconies: a few walls that face a gap get one every third floor
  for (const c of city.cells.values()) {
    if (c.layer !== layer || c.y < 1 || !at(c.x, c.y - 1)) continue;
    for (const side of [-1, 1]) {
      const nx = c.x + side;
      // only into a real gap: nothing in that bay, and no roof just under it to get in the way
      if (nx < 0 || nx >= WIDTH || at(nx, c.y) || at(nx, c.y - 1) || bridged.has(`${nx},${c.y}`) || unit('side', c.x, side) >= 0.3) continue;
      if (c.y % 3 !== (unit('sidefloor', c.x, side) < 0.5 ? 1 : 2)) continue;
      if (!STYLES[c.style]?.pitched) link('side', nx, nx + 1, c.y, c, SIDE[likeOf(c.style)] ?? 'none', side);
    }
  }
  return out;
}

/** The link under a point (in blocks), or null. A side balcony only takes the half of its bay next to the wall. */
export function linkAt(links, wx, wy) {
  const x = Math.floor(wx); const y = Math.floor(wy);
  return links.find((l) => y >= l.y && y < l.y + (l.h ?? 1) && x >= l.x0 && x < l.x1 && (l.type !== 'side' || (l.side > 0 ? wx - x < 0.5 : wx - x > 0.5))) ?? null;
}

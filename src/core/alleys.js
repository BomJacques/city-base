// Alleys: where two different buildings stand side by side, each gives up a little of its edge and a slim alley opens
// between them by itself. No drawing and no browser here.
import { WIDTH } from './city.js';
import { unit } from './random.js';

export const ALLEY = 0.14; // bays each side gives up: the alley is twice this

/**
 * The alleys of a layer: Map from x (the alley between bay x - 1 and bay x) to the floors, lowest first, on which two
 * buildings face each other there. Bays that share any floor in one style are one building, with no alley.
 */
export function findAlleys(city, layer = 0) {
  const columns = new Map();
  for (const c of city.cells.values()) if (c.layer === layer) { if (!columns.has(c.x)) columns.set(c.x, new Map()); columns.get(c.x).set(c.y, c.style); }
  const out = new Map();
  for (let x = 1; x < WIDTH; x++) {
    const left = columns.get(x - 1); const right = columns.get(x); if (!left || !right) continue;
    const shared = [...left.keys()].filter((y) => right.has(y)).sort((a, b) => a - b);
    if (shared.length && shared.every((y) => left.get(y) !== right.get(y))) out.set(x, shared);
  }
  return out;
}

/**
 * What stands in one alley, open at street level with now and then something across it higher up:
 * [{ piece, x, y, w, h, z, floor }] with sizes left out where the piece's own will do.
 */
export function alleyThings(x, floors, { cross = true, things = true } = {}) {
  const out = floors.map((y) => ({ piece: 'alley-dark', x: x - ALLEY, y, w: ALLEY * 2, h: 1, z: 5, floor: y }));
  const low = floors[0];
  if (things) {
    const onLeft = unit('alleypipe', x) < 0.5;
    for (const y of floors) out.push({ piece: 'pipe', x: onLeft ? x - ALLEY + 0.015 : x + ALLEY - 0.065, y, w: 0.05, h: 1, z: 17, floor: y });
    if (low === 0 && unit('alleybin', x) < 0.65) out.push({ piece: 'alley-bin', x: onLeft ? x - 0.03 : x - ALLEY + 0.03, y: 0, z: 18, floor: 0 });
    if (unit('alleylamp', x) < 0.6) out.push({ piece: 'alley-lamp', x: x - 0.08, y: low + 0.62, z: 19, floor: low });
  }
  // one thing across, on an upper floor, in a bit over half of them
  const upper = floors.filter((y) => y >= 1);
  if (cross && upper.length && unit('alleycross', x) < 0.6) {
    const y = upper[Math.floor(unit('alleyfloor', x) * upper.length)];
    const piece = unit('alleykind', x) < 0.55 ? 'alley-washing' : 'alley-walk';
    out.push({ piece, x: x - (piece === 'alley-walk' ? 0.22 : 0.17), y: y + (piece === 'alley-walk' ? 0.2 : 0.48), z: 46, floor: y });
  }
  return out;
}

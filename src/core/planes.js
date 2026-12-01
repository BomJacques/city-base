// Planes crossing the sky, far off: where each is at a time, and which of its lights is on. By day they are seen as
// planes; after dark only their blinking red and green lights. No drawing and no browser here.
import { unit } from './random.js';

/** Each plane: its picture, the seconds from one crossing to its next, how long a crossing takes, how high (as a
 *  share of the screen from the top), which way it flies, how large it looks, how far into its round it starts, and
 *  how long one blink of its lights takes. */
export const PLANES = [
  { kind: 'plane-jet', every: 70, takes: 46, high: 0.17, dir: 1, size: 1, from: 18, blink: 1.3 },
  { kind: 'plane-prop', every: 112, takes: 74, high: 0.3, dir: -1, size: 0.72, from: 96, blink: 1.75 },
  { kind: 'plane-jet', every: 167, takes: 96, high: 0.09, dir: -1, size: 0.5, from: 150, blink: 2.2 },
];
/** How far past each side of the screen a crossing starts and ends. */
const OVER = 0.08;

/** The planes in the sky after t seconds: [{ kind, x (0 at the left of the screen, 1 at the right), y, dir, size, red,
 *  green }]. */
export function planesAt(t) {
  const out = [];
  for (const [i, p] of PLANES.entries()) {
    const since = t + p.from; const round = Math.floor(since / p.every); const at = since - round * p.every; if (at >= p.takes) continue;
    const along = at / p.takes; const x = -OVER + (1 + OVER * 2) * along; const turn = (since / p.blink) % 1;
    // (each crossing a little higher or lower than the last, and climbing gently)
    const y = p.high + (unit('plane', i, round) - 0.5) * 0.07 - along * 0.025;
    out.push({ kind: p.kind, x: p.dir > 0 ? x : 1 - x, y, dir: p.dir, size: p.size, red: turn < 0.38, green: turn >= 0.5 && turn < 0.88 });
  }
  return out;
}

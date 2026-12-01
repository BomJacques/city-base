// What is on the outside of the walls, and how time has treated them. Pure rules.
//
// Services (meters, conduit, junction boxes, wires, dishes, door lamps) go on a building's open sides, mostly by an
// alley. Each has an id kept like any other choice, so that the Change tool can tap it to another or take it away.
//
// Wear runs from fresh paint to run-down. A section starts somewhere by its age and style, goes a step further once
// plenty has been built since, and stays wherever the player sets it.
import { setPref } from './city.js';
import { FITS, FIT_NAMES, likeOf } from './styles.js';
import { PIECES } from './pieces.js';
import { unit, pick } from './random.js';

/** Blocks built since, after which a section looks a step older. */
export const AGED = 160;
/** How likely each starting state is: [fresh, weathered, peeling, run-down], as running totals. Old brick shops have
 *  had the longest to weather, office towers the least. */
const START = { brick: [0.14, 0.72, 0.93, 1], flats: [0.24, 0.82, 1, 1], office: [0.68, 1, 1, 1] };

/** A section's wear, 0 to 3. since: how many blocks have been built after its first. */
export function wearOf(style, wing, since, chosen) {
  if (Number.isInteger(chosen) && chosen >= 0 && chosen <= 3) return chosen;
  const u = unit('wear', style, wing); const start = START[likeOf(style)].findIndex((to) => u < to);
  return Math.min(3, start + (since > AGED ? 1 : 0));
}

/** Doors with room for a lamp beside them. */
const DOORS = new Set(['gnd-door', 'gnd-flat-door', 'gnd-office-door', 'gnd-shop-doors']);

/**
 * The services on one block: [{ type, auto, x, y, w, h }], by the box each takes. side: the open side they go on
 * (-1 left, 1 right, 0 none); alley: whether that side is on an alley.
 */
export function servicesOf({ x, y, style, window, side, alley }) {
  const out = [];
  const at = (type, auto, dy, inset = 0.03) => {
    const p = PIECES[auto === 'none' ? FITS[type][0] : auto];
    out.push({ type, auto, x: side < 0 ? x + inset : x + 1 - inset - p.w, y: y + dy, w: p.w, h: p.h });
  };
  if (y === 0 && DOORS.has(window) && unit('doorlamp', x) < 0.6) { const p = PIECES['fit-lamp']; out.push({ type: 'lamp', auto: 'fit-lamp', x: x + 0.17, y: 0.6, w: p.w, h: p.h }); }
  if (!side || style === 'office') return out;
  // meters at the foot, on the service side
  if (y === 0 && (alley || style === 'flats') && unit('meters', x, side) < 0.72) at('low', pick(['fit-gas', 'fit-meter'], 'meterkind', x, side), 0.04);
  // a conduit climbs the first floors beside an alley
  if (alley && y >= 1 && y <= 2 && unit('conduit', x, side) < 0.5) at('run', 'fit-conduit', 0, 0.13);
  if (y >= 1 && unit('boxes', x, y) < (alley ? 0.24 : 0.1)) {
    const what = pick(style === 'flats' ? ['fit-junction', 'fit-cable', 'fit-dish'] : ['fit-junction', 'fit-cable', 'fit-cable'], 'boxkind', x, y);
    at('box', what, what === 'fit-cable' ? 0.78 : 0.5, what === 'fit-cable' ? 0 : 0.03);
  }
  return out;
}

/** The service under a point, even one that has been taken away (so that it can be brought back), or null. */
export function fitAt(fits, wx, wy) {
  const near = fits.filter((f) => {
    const wide = Math.max(0.22, Math.min(f.w, 0.36)); const high = Math.max(0.26, f.h);
    // (a long wire is picked up by the end against the wall's edge)
    const cx = f.w > 0.5 ? (f.side < 0 ? f.x + wide / 2 : f.x + f.w - wide / 2) : f.x + f.w / 2;
    return Math.abs(wx - cx) <= wide / 2 && wy >= f.y + f.h / 2 - high / 2 && wy <= f.y + f.h / 2 + high / 2;
  });
  return near.sort((a, b) => a.w * a.h - b.w * b.h)[0] ?? null;
}

/** Taps a service round to its next kind, or off. */
export function cycleFit(city, fit) {
  const list = FITS[fit.type]; const choice = list[(list.indexOf(fit.choice) + 1) % list.length];
  return { changes: setPref(city, fit.id, choice), label: FIT_NAMES[fit.type][choice] };
}

// Side streets: a road that leaves the front street and goes back up the rows into the distance, drawn flat like
// everything else: no narrowing to a point, and nothing built along it by the game. Going down one opens a street of
// its own to build on (see insideCity in city.js). No drawing and no browser here.
import { SIDE_WIDE, coversColumn } from './city.js';
import { SCALE, RISE } from './layers.js';
import { groupOf } from './street.js';
import { isLot, lotTakes } from './lots.js';

export const SIDE = { kind: 'side-street', wide: SIDE_WIDE, road: 2.1 };

export const sideStreets = (city) => [...city.street.values()].filter((t) => t.kind === SIDE.kind).sort((a, b) => a.x - b.x);
/** From where to where along the front street one takes up. */
export const span = (t) => [t.x - SIDE.wide / 2, t.x + SIDE.wide / 2];
export const inGap = (sides, x) => sides.some((t) => x > t.x - SIDE.wide / 2 && x < t.x + SIDE.wide / 2);

/** The city as it is to be dressed: whatever stands where a side street runs is set aside (not taken away: move or
 *  erase the street and it is there again). */
export function setAside(city) {
  const sides = sideStreets(city); if (!sides.length) return city;
  const cells = new Map([...city.cells].filter(([, c]) => !coversColumn(city, c.x)));
  const inWay = (t) => (isLot(t.kind) ? sides.some((s) => lotTakes(t, ...span(s))) : groupOf(t.kind) !== 'road' && inGap(sides, t.x));
  const street = new Map([...city.street].filter(([, t]) => t.kind !== SIDE.kind && !inWay(t)));
  return { ...city, cells, street };
}

/** The stretch of road that climbs to a row (1 and further back) up its step of hillside, in the front street's
 *  measure: from the height of the ground of the row in front to the row's own, drawn as large as the row is. The road
 *  stays straight above its mouth and does not slide with the rows, so that it is always in one piece; buildings on
 *  the rows pass in front of it. */
export const stepOf = (layer) => ({ y0: RISE[layer - 1], y1: RISE[layer], size: SCALE[layer] });

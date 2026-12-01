// How many people live and work in what has been built, for the ticker. Each bay on each floor holds a few, by its
// style; a drawn building holds them by its size. Side streets count too. No drawing and no browser here.
import { box } from './shapes.js';
import { lotHolds } from './lots.js';
import { grown } from './city.js';
import { STYLES } from './styles.js';

/** People to one bay of one floor. The street floor of a row of shops holds fewer: whoever minds the shop. */
export const HOLDS = { brick: 3, flats: 4, office: 6, house: 1.5, units: 3, tower: 5, commercial: 4, surgery: 1, medical: 2, hospital: 4 };
export const SHOP_FLOOR = 1;
/** People to one bay by one floor of a drawn building's outline. */
export const DRAWN_HOLDS = 3;

export function population(city) {
  let n = 0;
  for (const c of grown(city).cells.values()) n += STYLES[c.style]?.trades && c.y === 0 ? SHOP_FLOOR : HOLDS[c.style] ?? 3;
  for (const b of city.drawn.values()) { const q = box(b.parts.flat()); n += Math.max(1, Math.round((q.x1 - q.x0) * (q.y1 - q.y0) * DRAWN_HOLDS * 0.8)); }
  for (const t of city.street?.values() ?? []) n += lotHolds(t.kind);
  for (const q of city.insides?.values() ?? []) n += population(q.city);
  return Math.round(n);
}

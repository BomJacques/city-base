// For the tests: a quiet row of houses along the front (one tidy, one let go, a few added to), with trees, a lamp, a pole,
// bins and a car, made with the same calls the player uses.
import { addThing } from '../src/core/street.js';
import { addToHouse } from '../src/core/house.js';
import { setStreet } from '../src/core/city.js';

const HOUSES = [['house-queenslander', 42.5, 1], ['house-fibro', 49, 2], ['house-brick', 56, 0], ['house-timber', 62.5, 7], ['house-highset', 69, 2], ['house-triple', 75.5, 1]];
const OTHER = [['tree-melaleuca', 44.6], ['tree-melaleuca', 47.3], ['tree-melaleuca', 53.1], ['tree-melaleuca', 59.4], ['tree-melaleuca', 65.6], ['tree-melaleuca', 72.2], ['tree-melaleuca', 78.5], ['power-pole', 50.5], ['street-lamp', 69.5], ['tree-frangipani', 41.5], ['street-bin', 47.25], ['street-bin', 63.5], ['street-postbox', 54.5], ['car-sedan', 58], ['foot-dog', 70.75]];

export function starterStreet(city) {
  const ids = [];
  for (const [kind, x, mess] of HOUSES) {
    const made = addThing(city, kind, x, 0); const t = made.find((c) => c.after)?.after; if (!t) continue;
    setStreet(city, t.id, { ...t, mess, flip: false }); ids.push(t.id);
  }
  const at = (i) => city.street.get(ids[i]);
  // (something added to a few of them, as it happens in streets)
  if (at(0)) addToHouse(city, 'add-verandah', at(0).x, 0.5, 0);
  if (at(1)) addToHouse(city, 'add-carport', at(1).x + 1, 0.5, 0);
  if (at(3)) { addToHouse(city, 'add-shed', at(3).x + 1.5, 0.5, 0); addToHouse(city, 'add-leanto', at(3).x - 1.5, 0.5, 0); }
  if (at(4)) addToHouse(city, 'add-tank', at(4).x, 0.5, 0);
  for (const [kind, x] of OTHER) addThing(city, kind, x, 0);
}

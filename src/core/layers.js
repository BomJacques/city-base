// The five depths of the street. Layer 0 is the front; each one back is drawn smaller, stands a step higher, as
// Brisbane's hills do, turns paler and bluer, and shows less. Because it is smaller it also slides more slowly as you
// move along, just as far things do. No drawing and no browser here.
import { LAYERS } from './city.js';

/** The size of each layer beside the front one, which is also how far it moves for every step the front one does. */
export const SCALE = [1, 0.82, 0.68, 0.57, 0.48];
/** How many floors each layer's ground stands above the street. */
export const RISE = [0, 0.9, 1.8, 2.7, 3.6];
/** How much of each layer's colour is taken over by the haze. The last two are close to silhouettes. */
export const HAZE = [0, 0.22, 0.42, 0.62, 0.74];
/** The camera's blur, in screen units: back is added with each row behind the one being worked on, far to the sky and
 *  the distance. Set apart, in the menu. */
export const BLUR_CHOICES = [['off', 'Off'], ['soft', 'Soft'], ['medium', 'Medium'], ['strong', 'Strong']];
export const BACK_BLUR = { off: 0, soft: 1.1, medium: 2.4, strong: 4.4 };
export const FAR_BLUR = { off: 0, soft: 1.6, medium: 3.8, strong: 7.5 };
/** How solid a layer in front of the one being worked on is. */
export const GHOST = 0.2;

/** The camera for one layer: smaller further back, the middle of the screen over the same place on every layer, and
 *  its ground standing where the front's would be RISE floors up. */
export const layerCamera = (cam, layer) => ({ x: cam.x, y: (cam.y - RISE[layer]) / SCALE[layer], zoom: cam.zoom * SCALE[layer] });

/** Small things left off further back, by place in front-to-back order (see dress.js): weather, courses, pipes, vents,
 *  air-conditioners and street things on the third layer; everything but walls, windows, tops, awnings and trees beyond. */
const LESS = new Set([12, 22, 23, 24, 41, 42, 65, 67]);
const LEAST = new Set([5, 10, 15, 16, 20, 45, 50, 52, 62, 66]);
// (whatever you put there yourself stays, however far back)
export const simplify = (items, layer) => (layer < 2 ? items : layer === 2 ? items.filter((i) => i.kept || !LESS.has(i.z)) : items.filter((i) => i.kept || LEAST.has(i.z)));

/** Whether anything is built on each layer. */
export function used(city) {
  const out = Array.from({ length: LAYERS }, () => false);
  for (const c of city.cells.values()) out[c.layer] = true;
  for (const b of city.drawn.values()) out[b.layer ?? 0] = true;
  for (const t of city.street.values()) out[t.layer] = true;
  return out;
}
/** The furthest layer whose ground needs showing: the furthest with something on it, or the one being worked on. */
export const furthest = (city, active) => Math.max(active, used(city).lastIndexOf(true));

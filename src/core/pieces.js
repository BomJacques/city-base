// Every drawn piece, by name, with its size in blocks (one block = one window bay by one floor). Nothing here draws:
// this list is what a painted sprite sheet, or another program, has to match.
//   tint: drawn in greys and coloured by the game    tile: repeats along x, y or both, so its edges are carried into the margin
//   scale: soft or smooth pieces are held smaller on the graphics chip
import { LOTS } from './lots.js';
import { ADDS } from './adds.js';

/** What a messy yard has in it (see core/adds.js and art/suburb.js), and what is added to a house. Each is painted on its own. */
export const MESS_PIECES = { 'mess-bin': [0.2, 0.34], 'mess-bags': [0.42, 0.24], 'mess-weeds': [0.6, 0.34], 'mess-junk': [0.8, 0.42], 'mess-fridge': [0.3, 0.56], 'mess-car': [1.15, 0.5], 'mess-heap': [0.95, 0.36], 'mess-litter': [0.7, 0.1] };
const P = (w, h, more = {}) => ({ w, h, ...more });
//   move: something that moves, kept on a sheet of its own   pivot: where it is pinned to turn, from its top left
const M = (w, h, px, py, more = {}) => P(w, h, { move: true, pivot: [px, py], ...more });
export const PIECES = {
  // whole lots (core/lots.js): too big for the sheet of pieces, so each is painted by itself when it is first seen (own)
  ...Object.fromEntries(Object.entries(LOTS).flatMap(([name, [group, , w, h]]) => (group === 'park' ? [[name, P(w, h, { own: true, ...(name === 'park-garden' ? { wide: true } : {}) })]] : [[name, P(w, h, { own: true, tint: true })], [`${name}-trim`, P(w, h, { own: true })]]))),
  ...Object.fromEntries(Object.entries(ADDS).map(([name, [, , w, h]]) => [name, w ? P(w, h, { own: true }) : P(1, h, { own: true, wide: true })])),
  // (where two parts of a house meet: a downpipe and flashing, fitted by the game: see dress.js)
  'add-join': P(0.14, 1.4, { own: true }),
  // (the lawn, fence and garden in front of a house drawn with the Pen: as wide as the house, by its style)
  'yard-lawn': P(1, 0.16, { own: true, wide: true }), 'yard-fence': P(1, 0.34, { own: true, wide: true }), 'yard-garden': P(1, 0.5, { own: true, wide: true }),
  // (flower pots for the verge, drawn in their own look each; and small lights that glow at night)
  'pot-single': P(0.3, 0.36, { own: true }), 'pot-trio': P(0.95, 0.34, { own: true }), 'pot-barrel': P(0.5, 0.3, { own: true }),
  'light-porch': P(0.1, 0.15, { own: true }), 'light-string': P(1, 0.16, { own: true, wide: true }), 'light-stake': P(0.07, 0.2, { own: true }), 'fence-shared': P(0.12, 0.62, { own: true }),
  ...Object.fromEntries(Object.entries(MESS_PIECES).map(([name, [w, h]]) => [name, P(w, h, { own: true })])),
  // ---- people, in jointed pieces ----
  'p-thigh': M(0.075, 0.17, 0.0375, 0.018, { tint: true }), 'p-shin': M(0.11, 0.17, 0.036, 0.014, { tint: true }), 'p-shin-bare': M(0.11, 0.17, 0.036, 0.014, { tint: true }),
  'p-upper': M(0.06, 0.135, 0.03, 0.02, { tint: true }), 'p-fore': M(0.05, 0.135, 0.025, 0.014, { tint: true }), 'p-torso': M(0.13, 0.23, 0.064, 0.205, { tint: true }), 'p-skirt': M(0.17, 0.16, 0.085, 0.018, { tint: true }),
  'p-head': M(0.14, 0.16, 0.062, 0.145, { tint: true }), 'p-hair-short': M(0.14, 0.16, 0.062, 0.145, { tint: true }), 'p-hair-long': M(0.14, 0.16, 0.062, 0.145, { tint: true }), 'p-hair-bun': M(0.14, 0.16, 0.062, 0.145, { tint: true }),
  'p-hat-sun': M(0.14, 0.16, 0.062, 0.145), 'p-hat-cap': M(0.14, 0.16, 0.062, 0.145), 'p-hat-hard': M(0.14, 0.16, 0.062, 0.145), 'p-helmet': M(0.14, 0.16, 0.062, 0.145, { tint: true }), 'p-vest': M(0.13, 0.23, 0.064, 0.205),
  'p-bag': M(0.1, 0.13, 0.05, 0.004), 'p-hammer': M(0.05, 0.11, 0.025, 0.09), 'p-driver': M(0.2, 0.2, 0.1, 0.2),
  'p-hair-set': M(0.14, 0.16, 0.062, 0.145, { tint: true }),
  // ---- the same people seen face on and from behind, as when they cross the road ----
  'p-torso-front': M(0.15, 0.23, 0.075, 0.205, { tint: true }), 'p-torso-back': M(0.15, 0.23, 0.075, 0.205, { tint: true }), 'p-head-front': M(0.14, 0.16, 0.07, 0.145, { tint: true }), 'p-head-back': M(0.14, 0.16, 0.07, 0.145, { tint: true }),
  'p-hair-front-short': M(0.14, 0.16, 0.07, 0.145, { tint: true }), 'p-hair-front-long': M(0.14, 0.16, 0.07, 0.145, { tint: true }), 'p-hair-front-bun': M(0.14, 0.16, 0.07, 0.145, { tint: true }), 'p-hair-front-set': M(0.14, 0.16, 0.07, 0.145, { tint: true }),
  'p-hair-back-short': M(0.14, 0.16, 0.07, 0.145, { tint: true }), 'p-hair-back-long': M(0.14, 0.16, 0.07, 0.145, { tint: true }), 'p-hair-back-bun': M(0.14, 0.16, 0.07, 0.145, { tint: true }), 'p-hair-back-set': M(0.14, 0.16, 0.07, 0.145, { tint: true }),
  'p-hat-cap-front': M(0.14, 0.16, 0.07, 0.145), 'p-hat-cap-back': M(0.14, 0.16, 0.07, 0.145), 'p-leg-front': M(0.08, 0.31, 0.04, 0.015, { tint: true }), 'p-leg-front-bare': M(0.08, 0.31, 0.04, 0.015, { tint: true }),
  // (a powered chair face on or from behind, pinned on the ground between its wheels)
  'pc-front-back': M(0.2, 0.46, 0.1, 0.46), 'pc-front-base': M(0.3, 0.2, 0.15, 0.2, { tint: true }), 'pc-front-wheels': M(0.34, 0.34, 0.17, 0.34),
  // ---- wheelchairs: each pinned on the ground under the sitter's hips ----
  'wc-frame': M(0.4, 0.4, 0.14, 0.4), 'wc-wheel': M(0.27, 0.27, 0.135, 0.135), 'wc-caster': M(0.08, 0.08, 0.04, 0.04),
  'pc-base': M(0.44, 0.22, 0.18, 0.22, { tint: true }), 'pc-seat': M(0.24, 0.5, 0.11, 0.5), 'pc-arm': M(0.22, 0.1, 0.06, 0.05), 'pc-wheel': M(0.18, 0.18, 0.09, 0.09),
  // ---- wheels, bus doors and crossing lamps; vehicles seen from their other side ----
  'wheel-spin': M(0.15, 0.15, 0.075, 0.075), 'ride-bicycle': M(0.8, 0.43, 0.4, 0.43, { tint: true, scale: 0.7 }), 'car-bus-back': M(4, 1.4, 2, 1.4, { scale: 0.34 }), 'car-taxi-back': M(2, 0.84, 1, 0.84, { scale: 0.45 }), 'car-fire-back': M(3.4, 1.3, 1.7, 1.3, { scale: 0.45 }), 'car-lamp-head': M(0.12, 0.08, 0.06, 0.04, { scale: 0.5 }), 'car-lamp-tail': M(0.08, 0.08, 0.04, 0.04, { scale: 0.5 }),
  'bus-doorway': M(0.56, 0.82, 0, 0.82, { scale: 0.45 }), 'bus-leaf': M(0.28, 0.82, 0, 0.82, { scale: 0.45 }), 'lamp-amber': M(0.15, 0.15, 0.075, 0.075, { scale: 0.5 }), 'lamp-green': M(0.15, 0.15, 0.075, 0.075, { scale: 0.5 }), 'lamp-off': M(0.15, 0.15, 0.075, 0.075, { scale: 0.5 }),
  // ---- work trucks, facing right: wheels are drawn on ----
  'truck-flatbed': M(2.4, 0.96, 1.2, 0.96, { scale: 0.5 }), 'truck-mixer': M(2.4, 1.2, 1.2, 1.2, { scale: 0.5 }), 'truck-tipper': M(2.3, 1.0, 1.15, 1.0, { scale: 0.5 }),
  // ---- birds ----
  'ibis-body': M(0.32, 0.18, 0.17, 0.12), 'ibis-neck': M(0.2, 0.22, 0.035, 0.2), 'ibis-leg': M(0.07, 0.15, 0.02, 0.012), 'ibis-wing': M(0.27, 0.18, 0.23, 0.045),
  // (what an ibis has pulled out of a bin, lying at its foot)
  'ibis-scraps': M(0.5, 0.1, 0.25, 0.095),
  magpie: M(0.28, 0.18, 0.14, 0.176), 'magpie-wing': M(0.2, 0.14, 0.17, 0.035), pigeon: M(0.22, 0.15, 0.11, 0.147), 'pigeon-wing': M(0.16, 0.11, 0.135, 0.025), lorikeet: M(0.2, 0.14, 0.1, 0.137), 'lorikeet-wing': M(0.15, 0.11, 0.125, 0.025),
  // ---- cranes and hoists ----
  'crane-mast': M(0.4, 1, 0.2, 1, { scale: 0.55, tile: 'y' }), 'crane-jib': M(1, 0.32, 0, 0.29, { scale: 0.55, tile: 'x' }), 'crane-cab': M(0.62, 0.55, 0.31, 0.55, { scale: 0.55 }), 'crane-apex': M(0.4, 0.75, 0.2, 0.75, { scale: 0.55 }),
  'crane-weight': M(0.7, 0.44, 0.35, 0, { scale: 0.45 }), 'crane-line': M(0.025, 1, 0.0125, 0, { tile: 'y' }), 'crane-trolley': M(0.26, 0.12, 0.13, 0.02, { scale: 0.55 }), 'crane-hook': M(0.14, 0.2, 0.07, 0, { scale: 0.6 }),
  'crane-load': M(0.62, 0.4, 0.31, 0, { scale: 0.55 }), 'hoist-rail': M(0.1, 1, 0.05, 1, { scale: 0.55, tile: 'y' }), 'hoist-deck': M(0.46, 0.46, 0.22, 0.445, { scale: 0.55 }),

  // walls and edges
  'wall-brick': P(1, 1, { tint: true, tile: 'xy' }), 'wall-brick-b': P(1, 1, { tint: true, tile: 'xy' }), 'wall-render': P(1, 1, { scale: 0.7, tint: true, tile: 'xy' }),
  'wall-flats': P(1, 1, { scale: 0.7, tint: true, tile: 'xy' }), 'wall-office': P(1, 1, { scale: 0.7, tint: true, tile: 'xy' }), 'wall-podium': P(1, 1, { scale: 0.75, tint: true, tile: 'xy' }),
  // where sections and buildings meet
  'pier-brick': P(0.14, 1, { tint: true, tile: 'y' }), 'pier-cap': P(0.2, 0.24, { tint: true }), 'fin-office': P(0.11, 1, { tint: true, tile: 'y' }),
  'joint-flats': P(0.07, 1, { tile: 'y' }), party: P(0.11, 1, { tile: 'y' }), slab: P(1, 0.13, { tile: 'x' }), 'roof-rail': P(1, 0.3, { tile: 'x' }),
  band: P(1, 0.08, { tint: true, tile: 'x' }), hood: P(1, 0.1, { tint: true, tile: 'x' }), canopy: P(1, 0.17, { tile: 'x' }),
  // weather
  streaks: P(1, 0.55, { scale: 0.6 }), grime: P(1, 0.34, { scale: 0.6, tile: 'x' }), patch: P(0.5, 0.34),
  'edge-light': P(0.08, 1, { tile: 'y' }), 'edge-shade': P(0.13, 1, { tile: 'y' }), 'under-floor': P(1, 0.12, { tile: 'x' }),
  // windows
  'win-sash': P(1, 1), 'win-arch': P(1, 1), 'win-shutter': P(1, 1), 'win-slider': P(1, 1), 'win-louvre': P(1, 1), 'win-pair': P(1, 1),
  'win-ribbon': P(1, 1), 'win-grid': P(1, 1), 'win-slot': P(1, 1),
  'win-tall': P(1, 1), 'win-balcony': P(1, 1), 'win-stair': P(1, 1), 'win-plant': P(1, 1, { scale: 0.75 }), 'win-core': P(1, 1),
  'win-triple': P(1, 1), 'win-french': P(1, 1), 'win-round': P(1, 1), 'win-small': P(1, 1), 'win-wide': P(1, 1), 'win-awning': P(1, 1),
  'win-punched': P(1, 1), 'win-curtain': P(1, 1), 'win-fins': P(1, 1), 'win-deco': P(1, 1),
  // blank bays with a little interest (coloured by the game)
  'panel-recess': P(1, 1, { tint: true }), 'panel-breeze': P(1, 1, { tint: true, scale: 0.75 }), 'panel-slats': P(1, 1, { tint: true, scale: 0.75 }),
  // balconies and things round a window
  'balc-lace': P(1, 0.52, { tile: 'x' }), 'balc-timber': P(1, 0.52, { tile: 'x' }), 'balc-steel': P(1, 0.52, { tile: 'x' }), 'balc-solid': P(1, 0.52, { tint: true, tile: 'x' }), 'balc-planter': P(1, 0.52, { tile: 'x' }),
  'window-box': P(0.62, 0.2), 'hood-canvas': P(0.78, 0.24, { tint: true }),
  // between buildings
  'arcade-iron': P(1, 1.2, { scale: 0.72 }), 'arcade-timber': P(1, 1.2, { scale: 0.72 }), 'arcade-glass': P(1, 1.2, { scale: 0.72 }), 'arcade-post': P(0.12, 1.02),
  'tunnel-mid': P(1, 1, { scale: 0.6, tile: 'x' }), 'tunnel-arch': P(0.46, 1, { tint: true }), 'tunnel-square': P(0.24, 1, { tint: true }),
  'sky-glass': P(1, 1, { scale: 0.76, tile: 'x' }), 'sky-timber': P(1, 1, { scale: 0.76, tile: 'x' }), 'sky-concrete': P(1, 1, { scale: 0.76, tile: 'x' }), 'sky-brace': P(0.34, 0.34),
  'side-lace': P(0.38, 0.62), 'side-solid': P(0.38, 0.62), 'side-plants': P(0.38, 0.62),
  // things that come and go with their surroundings
  'win-roofdoor': P(1, 1), ivy: P(1, 1, { scale: 0.7 }),
  'wash-clothes': P(1, 1, { scale: 0.62, tile: 'x' }), 'wash-sheets': P(1, 1, { scale: 0.62, tile: 'x' }), 'wash-bunting': P(1, 1, { scale: 0.62, tile: 'x' }),
  'lamp-hang': P(0.32, 0.48), 'lamp-lantern': P(0.26, 0.52),
  'garden-green': P(1, 0.7, { scale: 0.75, tile: 'x' }), 'garden-pergola': P(1, 0.95, { scale: 0.75, tile: 'x' }),
  'roof-umbrella': P(0.92, 0.9, { scale: 0.7 }), 'roof-chairs': P(0.92, 0.6), 'roof-plants': P(0.92, 0.66),
  'aerial-yagi': P(0.54, 0.95), 'aerial-dish': P(0.6, 0.62), 'aerial-vane': P(0.44, 0.72),
  'alley-dark': P(0.28, 1), 'alley-bin': P(0.18, 0.3), 'alley-lamp': P(0.16, 0.2), 'alley-walk': P(0.44, 0.56, { scale: 0.75 }), 'alley-washing': P(0.34, 0.3, { scale: 0.75 }),
  'street-bin': P(0.36, 0.56), 'street-bench': P(0.8, 0.42), 'street-postbox': P(0.34, 0.62), 'street-phone': P(0.52, 0.96), 'street-aframe': P(0.34, 0.42),
  'tree-poinciana': P(2.4, 1.9, { scale: 0.45 }), 'tree-fig': P(2.5, 2.7, { scale: 0.4 }),
  'tree-melaleuca': P(1.2, 1.5, { scale: 0.55 }), 'tree-jacaranda': P(1.9, 2.3, { scale: 0.5 }), 'tree-palm': P(1.4, 2.7, { scale: 0.5 }), 'tree-frangipani': P(1.4, 1.5, { scale: 0.55 }), 'street-lamp': P(0.5, 2.1, { scale: 0.7 }),
  // floors that bridge a gap or hang out from a wall
  'bridge-brick': P(1, 1, { scale: 0.8 }), 'bridge-flats': P(1, 1, { scale: 0.8 }), 'bridge-office': P(1, 1, { scale: 0.8 }), 'over-brick': P(1, 1, { scale: 0.8 }), 'over-flats': P(1, 1, { scale: 0.8 }), 'over-office': P(1, 1, { scale: 0.8 }),
  // ground floor
  'gnd-shop': P(1, 1), 'gnd-door': P(1, 1), 'gnd-shop-split': P(1, 1), 'gnd-flat-door': P(1, 1), 'gnd-carport': P(1, 1, { scale: 0.75 }), 'gnd-flat-window': P(1, 1),
  'gnd-lobby': P(1, 1), 'gnd-office-door': P(1, 1), 'gnd-shop-blind': P(1, 1), 'gnd-shop-tiled': P(1, 1), 'gnd-podium': P(1, 1),
  'gnd-shop-roller': P(1, 1), 'gnd-garage': P(1, 1, { scale: 0.75 }), 'gnd-colonnade': P(1, 1),
  'gnd-shop-arch': P(1, 1, { scale: 0.62 }), 'gnd-shop-recess': P(1, 1, { scale: 0.62 }), 'gnd-shop-strips': P(1, 1, { scale: 0.62 }), 'gnd-shop-deco': P(1, 1, { scale: 0.62 }), 'gnd-shop-doors': P(1, 1, { scale: 0.62 }), 'gnd-shop-grille': P(1, 1, { scale: 0.62 }),
  'gnd-flat-fence': P(1, 1, { scale: 0.62 }), 'gnd-flat-under': P(1, 1, { scale: 0.62 }), 'gnd-office-stone': P(1, 1, { scale: 0.62 }),
  // what is in each shop's window
  ...Object.fromEntries(['butcher', 'milkbar', 'newsagent', 'hair', 'bottle', 'vet', 'doctor', 'chemist', 'bakery', 'grocer', 'video', 'chips', 'opshop', 'laundry', 'cafe', 'florist'].map((t) => [`show-${t}`, P(0.78, 0.4, { scale: 0.46 })])),
  // more along the footpath
  'foot-posters': P(0.36, 0.5, { scale: 0.52 }), 'foot-icecream': P(0.3, 0.52, { scale: 0.52 }), 'foot-crates': P(0.72, 0.42, { scale: 0.46 }), 'foot-flowers': P(0.62, 0.44, { scale: 0.46 }),
  'foot-rack': P(0.68, 0.56, { scale: 0.46 }), 'foot-table': P(0.8, 0.52, { scale: 0.46 }), 'foot-boxes': P(0.52, 0.4, { scale: 0.46 }), 'foot-bin': P(0.28, 0.46, { scale: 0.52 }),
  'foot-bubbler': P(0.26, 0.48, { scale: 0.52 }), 'foot-bikes': P(0.8, 0.46, { scale: 0.46 }), 'foot-planter': P(0.6, 0.44, { scale: 0.46 }), 'foot-bollard': P(0.12, 0.36, { scale: 0.52 }), 'foot-dog': P(0.4, 0.34, { scale: 0.52 }),
  // hoods, screens and services on the walls
  'hood-tin': P(0.82, 0.24, { tint: true, scale: 0.5 }), 'screen-louvre': P(0.84, 0.62, { scale: 0.45 }), 'balc-lattice': P(1, 0.52, { scale: 0.6, tile: 'x' }),
  'fit-gas': P(0.22, 0.34, { scale: 0.55 }), 'fit-meter': P(0.18, 0.26, { scale: 0.55 }), 'fit-junction': P(0.13, 0.16, { scale: 0.55 }), 'fit-conduit': P(0.06, 1, { scale: 0.55, tile: 'y' }),
  'fit-cable': P(1, 0.18, { scale: 0.45 }), 'fit-lamp': P(0.12, 0.17, { scale: 0.55 }), 'fit-dish': P(0.22, 0.24, { scale: 0.55 }),
  // more for the roofs
  'roof-hoist': P(1.1, 0.95, { scale: 0.42 }), 'roof-tank': P(0.7, 0.85, { scale: 0.42 }), 'roof-chimney': P(0.31, 0.62, { scale: 0.45 }), 'roof-whirly': P(0.26, 0.42, { scale: 0.5 }),
  'roof-skylight': P(0.66, 0.34, { scale: 0.45 }), 'roof-cat': P(0.36, 0.3, { scale: 0.5 }), 'roof-cooling': P(0.82, 0.72, { scale: 0.42 }), 'roof-antenna': P(0.56, 1.25, { scale: 0.4 }), 'roof-whip': P(0.3, 1.34, { scale: 0.4 }),
  // wear
  peel: P(0.44, 0.34, { scale: 0.4 }), rust: P(0.14, 0.4, { scale: 0.4 }), mould: P(0.8, 0.4, { scale: 0.34 }), crack: P(0.3, 0.5, { scale: 0.4 }), boards: P(0.5, 0.4, { scale: 0.4 }),
  // what holds floors up
  'fill-bracket': P(1, 0.9, { tint: true, scale: 0.5 }), 'fill-span': P(1, 0.62, { tint: true, scale: 0.55 }), 'fill-pier': P(0.3, 1, { tint: true, scale: 0.45, tile: 'y' }), 'fill-arch': P(1, 1, { tint: true, scale: 0.55 }),
  // seen in a window
  'in-blind': P(0.5, 0.3, { scale: 0.4 }), 'in-curtain': P(0.4, 0.5, { tint: true, scale: 0.4 }), 'in-cat': P(0.18, 0.2, { scale: 0.5 }), 'in-plant': P(0.2, 0.22, { scale: 0.5 }), 'in-lamp': P(0.2, 0.24, { scale: 0.5 }), 'in-person': P(0.24, 0.32, { scale: 0.5 }),
  // hoardings on the roofs
  'hoarding-paint': P(1.8, 1.05, { scale: 0.36 }), 'hoarding-soap': P(1.8, 1.05, { scale: 0.36 }), 'hoarding-drink': P(1.8, 1.05, { scale: 0.36 }),
  'post-taxi': P(0.34, 1.05, { scale: 0.46 }),
  // signs on posts
  'post-street': P(0.8, 1.3, { scale: 0.46 }), 'post-lights': P(0.3, 1.75, { scale: 0.46 }), 'post-crossing': P(0.42, 1.15, { scale: 0.46 }), 'post-parking': P(0.26, 0.98, { scale: 0.46 }),
  // tops
  'top-brick': P(1, 0.32, { tint: true, tile: 'x' }), 'top-brick-crest': P(1, 0.62, { tint: true }), 'top-flats': P(1, 0.16, { tint: true, tile: 'x' }),
  'top-office': P(1, 0.22, { tint: true, tile: 'x' }), 'top-office-crest': P(1, 0.52, { tint: true }),
  'top-brick-gable': P(1, 0.56, { tint: true }), 'top-brick-balusters': P(1, 0.36, { tint: true, tile: 'x' }), 'top-flats-eave': P(1, 0.2, { tint: true, tile: 'x' }), 'core-top': P(0.8, 0.5, { tint: true }),
  'top-brick-curve': P(1, 0.58, { tint: true }), 'top-brick-sign': P(1, 0.6, { tint: true, tile: 'x' }), 'top-flats-breeze': P(1, 0.34, { tint: true, tile: 'x' }),
  'top-office-glass': P(1, 0.62, { tint: true, tile: 'x' }), 'top-office-plant': P(1, 0.5, { tint: true }), 'top-office-point': P(1, 0.72, { tint: true }), 'top-mast': P(1, 1.3, { scale: 0.68, tint: true }),
  // street awnings
  // houses that grow: boards, a pitched roof in pieces, a front door, what is under a high-set house, front fences
  'wall-board': P(1, 1, { scale: 0.3, tint: true, tile: 'xy' }),
  'pitch-tile-end': P(1.08, 0.5, { scale: 0.38, tint: true }), 'pitch-tile-mid': P(1, 0.5, { scale: 0.38, tint: true, tile: 'x' }), 'pitch-tile-one': P(1.16, 0.5, { scale: 0.38, tint: true }),
  'pitch-iron-end': P(1.08, 0.46, { scale: 0.38, tint: true }), 'pitch-iron-mid': P(1, 0.46, { scale: 0.38, tint: true, tile: 'x' }), 'pitch-iron-one': P(1.16, 0.46, { scale: 0.38, tint: true }),
  'wall-fibro': P(1, 1, { tint: true, scale: 0.3, tile: 'xy' }), 'gnd-house-verandah': P(1, 1, { scale: 0.5 }), 'fence-wire': P(1, 0.26, { scale: 0.4, tile: 'x' }), 'fence-hedge': P(1, 0.3, { scale: 0.4, tile: 'x' }),
  'pitch-gable-end': P(1.08, 0.34, { tint: true, scale: 0.38 }), 'pitch-gable-mid': P(1, 0.34, { tint: true, scale: 0.38, tile: 'x' }), 'pitch-gable-one': P(1.16, 0.34, { tint: true, scale: 0.38 }),
  'gnd-house-door': P(1, 1, { scale: 0.5 }), 'gnd-house-under': P(1, 1, { scale: 0.4 }), 'gnd-house-stair': P(1, 1, { scale: 0.45 }), 'win-house-door': P(1, 1, { scale: 0.45 }),
  'fence-picket': P(1, 0.26, { scale: 0.45, tile: 'x' }), 'fence-brick': P(1, 0.22, { scale: 0.4, tile: 'x' }),
  'sign-surgery': P(0.76, 0.2, { scale: 0.6 }), 'sign-medical': P(1.6, 0.24, { scale: 0.45 }), 'sign-hospital': P(1.8, 0.52, { scale: 0.35 }),
  awning: P(1, 0.25, { tint: true, tile: 'x' }), 'awning-flat': P(1, 0.2, { tint: true, tile: 'x' }), 'awning-stripe': P(1, 0.2, { scale: 0.45, tile: 'x' }), 'blind-drop': P(1, 0.2, { scale: 0.45, tint: true, tile: 'x' }), 'awning-shade': P(1, 0.22, { tile: 'x' }), post: P(0.09, 0.72), tie: P(0.14, 0.3),
  // shop signs, dated parapets and painted wall adverts
  'sign-butcher': P(1.6, 0.2, { scale: 0.62 }), 'sign-milkbar': P(1.6, 0.2, { scale: 0.62 }), 'sign-newsagent': P(1.6, 0.2, { scale: 0.62 }), 'sign-hair': P(1.6, 0.2, { scale: 0.62 }),
  'sign-bottle': P(1.6, 0.2, { scale: 0.62 }), 'sign-vet': P(1.6, 0.2, { scale: 0.62 }), 'sign-doctor': P(1.6, 0.2, { scale: 0.62 }), 'sign-chemist': P(1.6, 0.2, { scale: 0.62 }),
  ...Object.fromEntries(['bakery', 'grocer', 'video', 'chips', 'opshop', 'laundry', 'cafe', 'florist'].map((t) => [`sign-${t}`, P(1.6, 0.2, { scale: 0.62 })])),
  'top-brick-date-a': P(1, 0.62, { tint: true, scale: 0.7 }), 'top-brick-date-b': P(1, 0.62, { tint: true, scale: 0.7 }), 'top-brick-date-c': P(1, 0.62, { tint: true, scale: 0.7 }),
  'advert-tea': P(1.8, 0.8, { scale: 0.5 }), 'advert-soap': P(1.8, 0.8, { scale: 0.5 }), 'advert-fizz': P(1.8, 0.8, { scale: 0.5 }), 'gnd-corner-door': P(1, 1),
  // along the street
  'power-pole': P(0.6, 3.3, { scale: 0.5 }), 'power-wires': P(1, 0.4, { scale: 0.45 }), 'bus-stop': P(1.1, 1.25, { scale: 0.5 }),
  'car-taxi': P(2, 0.84, { scale: 0.45 }), 'car-van': P(2.1, 0.98, { tint: true, scale: 0.45 }), 'car-bus': P(4, 1.4, { scale: 0.34 }), 'car-bike': P(0.9, 0.6, { tint: true, scale: 0.48 }), 'road-crossing': P(1.5, 1.44, { scale: 0.22 }),
  'car-police': P(2, 0.72, { scale: 0.55 }), 'car-sedan': P(2, 0.72, { tint: true, scale: 0.55 }), 'car-ute': P(2.05, 0.74, { tint: true, scale: 0.55 }), 'car-wagon': P(1.95, 0.76, { tint: true, scale: 0.55 }),
  // wall details
  'aircon-box': P(0.44, 0.3), 'aircon-slim': P(0.52, 0.22), vent: P(0.2, 0.2),
  pipe: P(0.09, 1, { tile: 'y' }), 'pipe-head': P(0.18, 0.17), 'pipe-foot': P(0.18, 0.14),
  // scaffolding
  'steel-member': P(0.5, 0.075, { tile: 'x' }), 'timber-member': P(0.5, 0.14, { tile: 'x' }), 'iron-member': P(0.5, 0.115, { tile: 'x' }),
  'steel-joint': P(0.14, 0.14), 'timber-joint': P(0.1, 0.1), 'iron-joint': P(0.17, 0.17),
  'steel-foot': P(0.24, 0.08), 'timber-foot': P(0.3, 0.13), 'iron-foot': P(0.24, 0.1), 'timber-cap': P(0.28, 0.07),
  plank: P(1, 0.08, { tile: 'x' }), rail: P(1, 0.36, { tile: 'x' }), ladder: P(0.24, 0.5, { tile: 'y' }), cloth: P(1, 1, { scale: 0.6, tile: 'xy' }),
  // street and sky
  footpath: P(1, 0.42, { tile: 'x' }), kerb: P(1, 0.14, { tile: 'x' }), driveway: P(1.2, 0.56, { own: true }), road: P(2, 1.5, { scale: 0.42, tile: 'x' }), cloud: P(4, 1, { own: true }),
  // clouds to be painted: places for them on the painting sheets, not yet shown in the sky
  'plane-jet': P(2.6, 0.85, { own: true }), 'plane-prop': P(2, 0.8, { own: true }),
  'cloud-puff': P(3, 1.4, { own: true }), 'cloud-small': P(1.8, 0.6, { own: true }), 'cloud-streak': P(5, 0.6, { own: true }),
  dust: P(0.5, 0.5, { scale: 0.5 }), white: P(0.1, 0.1, { tile: 'xy' }),
  // light after dark: a soft glow, a headlamp's beam and the moon
  sun: P(1, 1, { own: true }), glow: P(1, 1, { scale: 0.14 }), beam: P(2.2, 0.6, { scale: 0.1 }), moon: P(1, 1, { scale: 0.24 }),
  // ---- fire and clearing up (core/fire.js, core/cleanup.js): last, so that nothing painted before them moves on the sheets ----
  'car-fire': P(3.4, 1.3, { scale: 0.45 }),
  'fire-a': M(0.5, 0.9, 0.25, 0.9), 'fire-b': M(0.5, 0.9, 0.25, 0.9), 'fire-c': M(0.5, 0.9, 0.25, 0.9), 'smoke': M(0.6, 0.6, 0.3, 0.55), 'spray': M(0.08, 0.08, 0.04, 0.04),
  'burnt-hole': P(1, 1), 'burnt-wash': P(1, 1), 'rubble-a': P(1, 0.4), 'rubble-b': P(1, 0.5), 'rubble-lot': P(1, 0.6, { own: true, wide: true }),
  'dozer': M(2, 1.05, 1, 1.05, { scale: 0.5 }), 'dozer-blade': M(1, 1, 0.06, 0.08, { scale: 0.5 }), 'truck-semi': M(5.6, 1.3, 2.8, 1.3, { scale: 0.45 }), 'semi-load': M(3, 0.55, 1.5, 0.55, { scale: 0.5 }),
};
/** Pieces with glass: each also gets a picture of the light that comes out of it at night, named 'lit-' and its name. */
export const LIT = [
  'gnd-house-door', 'win-house-door',
  'win-sash', 'win-arch', 'win-shutter', 'win-slider', 'win-louvre', 'win-pair', 'win-ribbon', 'win-grid', 'win-slot', 'win-tall', 'win-balcony', 'win-stair', 'win-core', 'win-roofdoor',
  'win-triple', 'win-french', 'win-round', 'win-small', 'win-wide', 'win-awning', 'win-punched', 'win-curtain', 'win-fins', 'win-deco',
  'gnd-shop', 'gnd-door', 'gnd-shop-split', 'gnd-flat-door', 'gnd-flat-window', 'gnd-lobby', 'gnd-office-door', 'gnd-shop-blind', 'gnd-shop-tiled', 'gnd-podium', 'gnd-colonnade',
  'gnd-shop-arch', 'gnd-shop-recess', 'gnd-shop-strips', 'gnd-shop-deco', 'gnd-shop-doors', 'gnd-office-stone', 'gnd-corner-door',
  'bridge-office', 'bridge-brick', 'over-office', 'over-brick', 'over-flats', 'sky-glass', 'sky-timber', 'sky-concrete', 'car-bus',
];

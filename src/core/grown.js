// The kinds of building that growing blocks turn into: houses, units and residential towers; commercial buildings; a
// doctor's surgery, a medical centre and a hospital. Plain data, laid out as the styles in styles.js, which take these
// in. like: which of the first three styles' rules each follows ('brick' shops, 'flats', 'office'); own: every section
// dresses by itself; pitched: it wears a pitched roof; trades: shops at the street; office: lit as offices are at
// night; door: its ground floor entry; sign: the board it puts up. What they are based on is in RESEARCH-flats.md.
const PANELS = ['panel-recess', 'panel-breeze', 'panel-slats'];
const ROOFS = ['#b5563b', '#7d5240', '#8d979c', '#4f7d62', '#9c4438'];
const TIMBER = ['#efe3bf', '#bcd8c0', '#afcbdd', '#e3b7a8', '#f1eee2'];
const BRICKS = ['#dcbf8a', '#ab5844', '#8a5c46', '#c49058', '#9d5549'];
const HOUSE_WINDOWS = ['win-pair', 'win-slider', 'win-shutter', 'win-sash', 'win-small', 'win-triple', 'win-wide'];
const HOUSE_GROUND = ['gnd-house-door', 'gnd-house-under', 'gnd-house-stair', 'gnd-garage', 'gnd-carport', ...HOUSE_WINDOWS];
const house = {
  like: 'flats', own: true, pitched: true, door: 'gnd-house-door', accents: ROOFS,
  windows: [...HOUSE_WINDOWS, 'win-house-door', ...PANELS], mains: HOUSE_WINDOWS, ground: HOUSE_GROUND, shops: HOUSE_WINDOWS, tops: ['tile', 'iron', 'gable'],
  extras: { aircon: 0.04, vent: 0.02 },
};

export const GROWN = {
  house: {
    ...house, name: 'House', walls: TIMBER, wingWidth: [3, 4],
    designs: [
      { name: 'Weatherboard', finish: 'board', window: 'win-pair', pattern: 'all', top: 'tile', fence: 'fence-picket' },
      { name: 'High-set', finish: 'board', window: 'win-triple', pattern: 'all', top: 'iron', highset: true, balcony: 'tin' },
      { name: 'Brick veneer', finish: 'brick', walls: BRICKS, window: 'win-slider', pattern: 'all', top: 'tile', fence: 'fence-brick' },
      { name: 'Iron cottage', finish: 'board', window: 'win-sash', pattern: 'all', top: 'iron', balcony: 'tin', fence: 'fence-picket' },
      { name: 'Shutters', finish: 'board', window: 'win-shutter', pattern: 'all', top: 'tile', fence: 'fence-picket' },
      { name: 'Two-storey brick', finish: 'brick', walls: BRICKS, window: 'win-slider', pattern: 'all', top: 'iron', fence: 'fence-brick', garage: true },
      { name: 'Fibro cottage', finish: 'fibro', window: 'win-sash', pattern: 'all', top: 'iron', fence: 'fence-wire', verandah: true },
      { name: 'Queenslander', finish: 'board', window: 'win-triple', pattern: 'all', top: 'iron', highset: true, balcony: 'verandah', fence: 'fence-picket' },
      { name: 'Verandah cottage', finish: 'board', window: 'win-shutter', pattern: 'all', top: 'tile', fence: 'fence-picket', verandah: true },
      { name: 'Flat roof 60s', finish: 'brick', walls: BRICKS, window: 'win-slider', pattern: 'all', top: 'gable', fence: 'fence-hedge', carport: true },
      { name: 'Hedge and render', finish: 'render', window: 'win-pair', pattern: 'all', top: 'gable', fence: 'fence-hedge' },
      { name: 'Brick 70s carport', finish: 'brick', walls: BRICKS, window: 'win-wide', pattern: 'all', top: 'tile', fence: 'fence-brick', carport: true },
    ],
  },
  surgery: {
    ...house, name: "Doctor's surgery", sign: 'sign-surgery', walls: ['#f1eee2', '#e8e0c8', '#dfe6e0', '#efe3bf', '#d8dde6'], wingWidth: [2, 3],
    designs: [
      { name: 'Consulting rooms', finish: 'board', window: 'win-sash', pattern: 'all', top: 'tile', fence: 'fence-picket' },
      { name: 'Brick rooms', finish: 'brick', walls: BRICKS, window: 'win-pair', pattern: 'all', top: 'iron', fence: 'fence-brick' },
      { name: 'Verandah rooms', finish: 'board', window: 'win-shutter', pattern: 'all', top: 'tile', fence: 'fence-picket', verandah: true },
      { name: 'Fibro rooms', finish: 'fibro', window: 'win-sash', pattern: 'all', top: 'iron', fence: 'fence-wire' },
    ],
  },
  units: {
    like: 'flats', name: 'Units', walls: ['#dcbf8a', '#ab5844', '#c9b49a', '#8a5c46', '#d9d4c4'], accents: ['#6e8f9c', '#9a5a46', '#58705a', '#b9a77c', '#4a5a72'], wingWidth: [3, 5],
    windows: ['win-slider', 'win-louvre', 'win-pair', 'win-awning', 'win-small', 'win-wide', 'win-balcony', 'win-stair', 'win-roofdoor', ...PANELS],
    mains: ['win-slider', 'win-louvre', 'win-pair', 'win-awning', 'win-small', 'win-wide'],
    ground: ['gnd-flat-door', 'gnd-carport', 'gnd-garage', 'gnd-flat-under', 'gnd-flat-window'], shops: ['gnd-carport', 'gnd-garage', 'gnd-flat-under'], tops: ['coping', 'eave', 'breeze'],
    designs: [
      { name: 'Brick six-pack', finish: 'brick', window: 'win-slider', pattern: 'sidewall', spine: 'accent', top: 'eave', balcony: 'steel' },
      { name: 'Breeze stair', finish: 'brick', window: 'win-slider', pattern: 'spine', spine: 'panel-breeze', top: 'eave' },
      { name: 'Cream brick', finish: 'brick', window: 'win-pair', pattern: 'all', top: 'coping', balcony: 'alternate', bands: true },
      { name: 'Rendered units', finish: 'render', window: 'win-louvre', pattern: 'ends', column: 'balcony', top: 'eave', balcony: 'steel' },
      { name: 'Garage six-pack', finish: 'brick', window: 'win-slider', pattern: 'all', top: 'coping', balcony: 'steel', bands: true },
      { name: 'Planter balconies', finish: 'render', window: 'win-wide', pattern: 'sidewall', spine: 'accent', top: 'eave', balcony: 'planters' },
    ],
    extras: { aircon: 0.18, vent: 0.05 },
  },
  tower: {
    like: 'flats', name: 'Residential tower', door: 'gnd-lobby', walls: ['#e6e0d0', '#d9c8a2', '#b9c4c4', '#cfb7a2', '#c8c4ba'], accents: ['#3f7f86', '#b8623f', '#d9a23a', '#4f6c9c', '#6a8a5a'], wingWidth: [3, 5],
    windows: ['win-wide', 'win-pair', 'win-slider', 'win-ribbon', 'win-stair', 'win-core', 'win-roofdoor', ...PANELS],
    mains: ['win-wide', 'win-slider', 'win-pair', 'win-ribbon'],
    ground: ['gnd-lobby', 'gnd-colonnade', 'gnd-flat-under', 'gnd-flat-door', 'gnd-garage'], shops: ['gnd-lobby', 'gnd-colonnade', 'gnd-flat-under'], tops: ['sunroom', 'coping', 'eave'],
    designs: [
      { name: 'Stacked balconies', finish: 'render', window: 'win-wide', pattern: 'all', column: 'stair', top: 'sunroom', balcony: 'steel' },
      { name: 'Coloured panels', finish: 'render', window: 'win-wide', pattern: 'spine', spine: 'accent', top: 'coping', balcony: 'alternate', bands: true },
      { name: 'Brick and slab', finish: 'brick', window: 'win-slider', pattern: 'pairs', top: 'sunroom', balcony: 'steel', bands: true },
      { name: 'Sun slats', finish: 'render', window: 'win-pair', pattern: 'spine', spine: 'panel-slats', top: 'eave', balcony: 'alternate' },
      { name: 'Slab and balconies', finish: 'brick', window: 'win-wide', pattern: 'ends', column: 'stair', top: 'coping', balcony: 'steel' },
      { name: 'Planters and glass', finish: 'render', window: 'win-wide', pattern: 'all', top: 'sunroom', balcony: 'planters' },
    ],
    extras: { aircon: 0.08, vent: 0.02 },
  },
  commercial: {
    like: 'brick', name: 'Commercial building', trades: true, office: true, door: 'gnd-office-door', walls: ['#d9d2bd', '#b9c4c0', '#d3b59a', '#c7bfae', '#aab6c2'], accents: ['#4b5b6b', '#6b4b3e', '#3f625c', '#8a3d3c', '#7a6a4a'], wingWidth: [3, 5],
    windows: ['win-ribbon', 'win-punched', 'win-grid', 'win-slot', 'win-tall', 'win-deco', ...PANELS], mains: ['win-ribbon', 'win-punched', 'win-grid', 'win-slot', 'win-tall', 'win-deco'],
    ground: ['gnd-shop', 'gnd-office-door', 'gnd-shop-split', 'gnd-shop-deco', 'gnd-shop-tiled', 'gnd-shop-recess', 'gnd-shop-roller', 'gnd-shop-grille'],
    shops: ['gnd-shop', 'gnd-shop-split', 'gnd-shop-deco', 'gnd-shop-tiled', 'gnd-shop-recess', 'gnd-shop-roller'], tops: ['plain', 'signboard', 'balusters'],
    designs: [
      { name: 'Ribbon floors', finish: 'render', window: 'win-ribbon', pattern: 'all', top: 'signboard', bands: true },
      { name: 'Punched brick', finish: 'brick', window: 'win-punched', pattern: 'all', top: 'plain', bands: true },
      { name: 'Deco chambers', finish: 'render', window: 'win-deco', pattern: 'ends', top: 'balusters', bands: true },
      { name: 'Office grid', finish: 'render', window: 'win-grid', pattern: 'all', top: 'plain' },
    ],
    extras: { aircon: 0.1, vent: 0.03 },
  },
  medical: {
    like: 'flats', name: 'Medical centre', sign: 'sign-medical', office: true, door: 'gnd-office-door', walls: ['#eef0ea', '#e3d9c0', '#d7e2e0', '#c9b8a0', '#e8e4d8'], accents: ['#2f7f86', '#3a6a9a', '#4f8a6a', '#6a7a8a', '#8a5a6a'], wingWidth: [3, 5],
    windows: ['win-pair', 'win-wide', 'win-slider', 'win-ribbon', 'win-small', 'win-stair', 'win-roofdoor', ...PANELS], mains: ['win-pair', 'win-wide', 'win-slider', 'win-ribbon', 'win-small'],
    ground: ['gnd-office-door', 'gnd-flat-window', 'gnd-lobby', 'gnd-carport'], shops: ['gnd-flat-window', 'gnd-lobby'], tops: ['coping', 'eave'],
    designs: [
      { name: 'Clinic', finish: 'render', window: 'win-pair', pattern: 'all', top: 'coping', bands: true },
      { name: 'Brick clinic', finish: 'brick', window: 'win-wide', pattern: 'ends', top: 'eave', balcony: 'louvres' },
    ],
    extras: { aircon: 0.1, vent: 0.04 },
  },
  hospital: {
    like: 'office', name: 'Hospital', sign: 'sign-hospital', office: true, door: 'gnd-office-door', walls: ['#eef0ea', '#e6e2d6', '#dfe6ea', '#d9cfba', '#e4e8e4'], accents: ['#2f7f86', '#3a6a9a', '#4f8a6a', '#6a7a8a', '#9a5a46'], wingWidth: [3, 6],
    windows: ['win-ribbon', 'win-punched', 'win-fins', 'win-grid', 'win-slot', 'win-plant', 'win-core', 'gnd-podium', 'win-roofdoor', ...PANELS], mains: ['win-ribbon', 'win-punched', 'win-fins', 'win-grid'],
    ground: ['gnd-lobby', 'gnd-office-door', 'gnd-podium', 'gnd-colonnade'], shops: ['gnd-lobby', 'gnd-podium', 'gnd-colonnade'], tops: ['plain', 'plant'],
    designs: [
      { name: 'Ward block', finish: 'render', window: 'win-ribbon', pattern: 'all', top: 'plant', base: 'gnd-podium', bands: true },
      { name: 'Fins and core', finish: 'render', window: 'win-fins', pattern: 'ends', column: 'core', top: 'plain', base: 'gnd-podium' },
    ],
    extras: { aircon: 0.02, vent: 0.02 },
  },
};

/** The growing buildings of the Build menu: [from how many floors, which kind]. The whole building, every block of it
 *  that touches, takes the kind of its highest floor. */
export const FAMILIES = {
  home: { name: 'Homes', walls: TIMBER, wingWidth: [3, 4], stages: [[1, 'house'], [3, 'units'], [4, 'flats'], [8, 'tower']] },
  business: { name: 'Business', walls: GROWN.commercial.walls, wingWidth: [2, 4], stages: [[1, 'brick'], [3, 'commercial'], [6, 'office']] },
  health: { name: 'Health', walls: GROWN.medical.walls, wingWidth: [2, 4], stages: [[1, 'surgery'], [3, 'medical'], [5, 'hospital']] },
};
export const FAMILY_IDS = Object.keys(FAMILIES);
export const stageOf = (family, floors) => FAMILIES[family].stages.findLast(([from]) => floors >= from)[1];

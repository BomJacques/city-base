// The building styles, as plain data: colours, how wide their sections grow, what can be chosen, and the facade designs.
//   windows: everything that can fill an upper bay (windows and blank panels)    mains: those a whole section can take
//   ground: every ground floor choice    shops: what a section may put either side of its door    tops: parapets and roofs
//
// A facade design: finish ('brick' or 'render'), window, upper (top floor window), pattern (where the wall is left blank),
// spine (what fills a blank stretch the pattern calls 'spine'; 'accent' paints it another tone), column ('stair',
// 'balcony' or 'core' up one bay), top, balcony (an arrangement below), bands (courses or hoods), base (tower's first floor).
//
// Patterns: all (every bay glazed), ends (blank end bays), spine (a blank bay up the middle), sidewall (a blank end wall),
// pairs (two bays, then a blank one), alternate (every other bay), attic (blank top floor), field (a blank field framed by windows).
import { GROWN, FAMILIES } from './grown.js';
export { FAMILIES, FAMILY_IDS, stageOf } from './grown.js';
export const PANELS = ['panel-recess', 'panel-breeze', 'panel-slats'];

export const STYLES = {
  brick: {
    name: 'Brick shops',
    walls: ['#b4674c', '#c49058', '#d9c8a2', '#9d5549', '#b7b29c'],
    accents: ['#3d7068', '#8a3d3c', '#3a5578', '#c99a45', '#5d6b3f', '#6a4a66'],
    wingWidth: [2, 4],
    windows: ['win-sash', 'win-arch', 'win-shutter', 'win-tall', 'win-triple', 'win-french', 'win-round', 'win-small', ...PANELS],
    mains: ['win-sash', 'win-arch', 'win-shutter', 'win-tall', 'win-triple', 'win-french', 'win-round', 'win-small'],
    ground: ['gnd-shop', 'gnd-door', 'gnd-shop-split', 'gnd-shop-blind', 'gnd-shop-tiled', 'gnd-shop-roller', 'gnd-shop-arch', 'gnd-shop-recess', 'gnd-shop-strips', 'gnd-shop-deco', 'gnd-shop-doors', 'gnd-shop-grille'],
    shops: ['gnd-shop', 'gnd-shop-split', 'gnd-shop-blind', 'gnd-shop-tiled', 'gnd-shop-roller', 'gnd-shop-arch', 'gnd-shop-recess', 'gnd-shop-strips', 'gnd-shop-deco', 'gnd-shop-doors', 'gnd-shop-grille'],
    tops: ['plain', 'pediment', 'gable', 'balusters', 'curve', 'signboard'],
    designs: [
      { name: 'Classic shops', finish: 'brick', window: 'win-sash', upper: 'win-arch', pattern: 'all', top: 'pediment', bands: true },
      { name: 'Painted signwall', finish: 'render', window: 'win-small', pattern: 'field', top: 'signboard' },
      { name: 'Arched pairs', finish: 'brick', window: 'win-arch', pattern: 'pairs', top: 'plain', bands: true },
      { name: 'Shutters', finish: 'render', window: 'win-shutter', pattern: 'alternate', top: 'balusters' },
      { name: 'Centre panel', finish: 'brick', window: 'win-tall', pattern: 'spine', spine: 'panel-recess', top: 'curve', bands: true },
      { name: 'Iron verandah', finish: 'render', window: 'win-french', pattern: 'all', top: 'gable', balcony: 'verandah' },
      { name: 'Warehouse', finish: 'brick', window: 'win-round', upper: 'win-small', pattern: 'ends', top: 'plain' },
      { name: 'Quiet attic', finish: 'brick', window: 'win-triple', pattern: 'attic', top: 'gable', bands: true },
    ],
    extras: { aircon: 0.12, vent: 0.07 },
  },
  flats: {
    name: 'Walk-up flats',
    walls: ['#ddcca6', '#cf957b', '#a9bba4', '#c2a983', '#c8c4ba'],
    accents: ['#6e8f9c', '#9a5a46', '#58705a', '#b9a77c', '#7a6378'],
    wingWidth: [3, 5],
    windows: ['win-slider', 'win-louvre', 'win-pair', 'win-wide', 'win-awning', 'win-small', 'win-balcony', 'win-stair', 'win-roofdoor', ...PANELS],
    mains: ['win-slider', 'win-louvre', 'win-pair', 'win-wide', 'win-awning', 'win-small'],
    ground: ['gnd-flat-door', 'gnd-carport', 'gnd-flat-window', 'gnd-garage', 'gnd-flat-fence', 'gnd-flat-under'],
    shops: ['gnd-carport', 'gnd-flat-window', 'gnd-garage', 'gnd-flat-fence', 'gnd-flat-under'],
    tops: ['coping', 'eave', 'breeze', 'rail'],
    designs: [
      { name: 'Six-pack', finish: 'render', window: 'win-slider', pattern: 'sidewall', spine: 'accent', top: 'coping', bands: true },
      { name: 'Stair tower', finish: 'brick', window: 'win-louvre', pattern: 'all', column: 'stair', top: 'eave' },
      { name: 'Balcony stack', finish: 'render', window: 'win-pair', pattern: 'ends', column: 'balcony', top: 'coping' },
      { name: 'Breeze screen', finish: 'render', window: 'win-awning', pattern: 'spine', spine: 'panel-breeze', top: 'breeze' },
      { name: 'Long balconies', finish: 'brick', window: 'win-wide', pattern: 'all', balcony: 'steel', top: 'eave' },
      { name: 'Blank end', finish: 'brick', window: 'win-slider', pattern: 'sidewall', spine: 'accent', top: 'rail' },
      { name: 'Quiet', finish: 'render', window: 'win-small', pattern: 'alternate', top: 'coping' },
      { name: 'Sun slats', finish: 'render', window: 'win-louvre', pattern: 'spine', spine: 'panel-slats', top: 'eave', bands: true, balcony: 'alternate' },
    ],
    extras: { aircon: 0.2, vent: 0.05 },
  },
  office: {
    name: 'Office tower',
    walls: ['#a9a699', '#8697a1', '#c3ad8a', '#b9b6ad', '#8f8296'],
    accents: ['#4b5b6b', '#6b4b3e', '#3f625c', '#7a6a4a'],
    wingWidth: [3, 6],
    windows: ['win-ribbon', 'win-grid', 'win-slot', 'win-punched', 'win-curtain', 'win-fins', 'win-deco', 'win-plant', 'win-core', 'gnd-podium', 'win-roofdoor', ...PANELS],
    mains: ['win-ribbon', 'win-grid', 'win-slot', 'win-punched', 'win-curtain', 'win-fins', 'win-deco'],
    ground: ['gnd-lobby', 'gnd-office-door', 'gnd-podium', 'gnd-shop', 'gnd-colonnade', 'gnd-office-stone'],
    shops: ['gnd-lobby', 'gnd-podium', 'gnd-shop', 'gnd-colonnade', 'gnd-office-stone'],
    tops: ['plain', 'crown', 'glass', 'plant', 'mast', 'point'],
    designs: [
      { name: 'Ribbon bands', finish: 'render', window: 'win-ribbon', pattern: 'attic', top: 'plain', base: 'gnd-podium' },
      { name: 'Core and grid', finish: 'render', window: 'win-grid', pattern: 'ends', column: 'core', top: 'crown', base: 'gnd-podium' },
      { name: 'Slots and end wall', finish: 'render', window: 'win-slot', pattern: 'sidewall', spine: 'accent', top: 'plant', base: 'win-slot' },
      { name: 'Punched concrete', finish: 'render', window: 'win-punched', pattern: 'alternate', top: 'plain', bands: true, base: 'win-grid' },
      { name: 'Glass curtain', finish: 'render', window: 'win-curtain', pattern: 'spine', spine: 'panel-recess', top: 'glass', base: 'gnd-podium' },
      { name: 'Precast panels', finish: 'render', window: 'win-punched', upper: 'win-deco', pattern: 'pairs', top: 'crown', base: 'panel-recess' },
      { name: 'Sun fins', finish: 'render', window: 'win-fins', pattern: 'all', top: 'mast', bands: true, base: 'gnd-podium' },
      { name: 'Post-modern', finish: 'render', window: 'win-deco', pattern: 'field', top: 'point', base: 'gnd-podium' },
    ],
    extras: { aircon: 0.02, vent: 0.03 },
  },
};
/** The three a block can be asked for by name, from before there were buildings that grow. */
export const STYLE_IDS = Object.keys(STYLES);
// (and the kinds that growing buildings turn into)
Object.assign(STYLES.brick, { trades: true, own: true });
STYLES.office.office = true;
Object.assign(STYLES, GROWN);
/** What a block can be: a style of its own, or one of the families that grow. */
export const blockStyle = (id) => (Object.hasOwn(STYLES, id) ? STYLES[id] : Object.hasOwn(FAMILIES, id) ? FAMILIES[id] : null);
/** Which of the first three styles' rules a style follows. */
export const likeOf = (style) => STYLES[style]?.like ?? style;

/** What can sit below or around one window. */
export const EXTRAS = ['none', 'aircon-box', 'aircon-slim', 'vent', 'window-box', 'hood-canvas', 'hood-tin', 'screen-louvre', 'balc-lace', 'balc-timber', 'balc-steel', 'balc-solid', 'balc-planter', 'balc-lattice'];

/** How a whole section can carry balconies. where: the first floor up, every floor, every other floor, or one bay. */
export const BALCONIES = [
  { id: 'none', name: 'No balconies' },
  { id: 'verandah', name: 'Iron lace verandah', piece: 'balc-lace', where: 'first' },
  { id: 'steel', name: 'Steel balconies', piece: 'balc-steel', where: 'every' },
  { id: 'alternate', name: 'Every other floor', piece: 'balc-solid', where: 'alternate' },
  { id: 'stack', name: 'Timber balcony stack', piece: 'balc-timber', where: 'column' },
  { id: 'planters', name: 'Planter boxes', piece: 'balc-planter', where: 'every' },
  { id: 'boxes', name: 'Window boxes', piece: 'window-box', where: 'every' },
  { id: 'canvas', name: 'Canvas sunshades', piece: 'hood-canvas', where: 'every' },
  { id: 'tin', name: 'Iron window hoods', piece: 'hood-tin', where: 'every' },
  { id: 'louvres', name: 'Louvre sun screens', piece: 'screen-louvre', where: 'every' },
  { id: 'lattice', name: 'Timber lattice', piece: 'balc-lattice', where: 'first' },
];

export const TOP_NAMES = {
  plain: 'Plain parapet', pediment: 'Stepped pediment', gable: 'Gable', balusters: 'Balusters', curve: 'Curved parapet', signboard: 'Blank signboard',
  coping: 'Flat coping', eave: 'Wide eave', breeze: 'Breeze-block parapet', rail: 'Roof terrace',
  crown: 'Stepped crown', glass: 'Glass top floor', plant: 'Louvred cap', mast: 'Radio mast', point: 'Pointed top',
  tile: 'Tiled roof', iron: 'Iron roof', sunroom: 'Glass room on top',
};

export const AWNINGS = ['posted', 'hung', 'none'];
export const AWNING_NAMES = { posted: 'Posted awning', hung: 'Hung awning', none: 'No awning' };

/** What the game builds by itself between buildings, and the choices each can be tapped through. */
export const LINKS = {
  arcade: ['arcade-iron', 'arcade-timber', 'arcade-glass', 'none'],
  tunnel: ['tunnel-arch', 'tunnel-square', 'none'],
  sky: ['sky-glass', 'sky-timber', 'sky-concrete', 'none'],
  side: ['side-lace', 'side-solid', 'side-plants', 'none'],
  // things that come and go with their surroundings (near.js)
  washing: ['wash-clothes', 'wash-sheets', 'wash-bunting', 'none'],
  lamp: ['lamp-hang', 'lamp-lantern', 'none'],
  garden: ['garden-green', 'garden-pergola', 'none'],
  terrace: ['roof-umbrella', 'roof-chairs', 'roof-plants', 'none'],
  aerial: ['aerial-yagi', 'aerial-dish', 'aerial-vane', 'none'],
  street: ['street-bin', 'street-bench', 'street-postbox', 'street-phone', 'street-aframe', 'foot-bin', 'foot-planter', 'foot-bubbler', 'foot-bikes', 'foot-bollard', 'foot-dog', 'none'],
  // what a shop puts out on the footpath
  wares: ['street-aframe', 'foot-posters', 'foot-icecream', 'foot-crates', 'foot-flowers', 'foot-rack', 'foot-table', 'foot-boxes', 'foot-planter', 'none'],
  tree: ['tree-jacaranda', 'tree-palm', 'tree-frangipani', 'tree-poinciana', 'tree-fig', 'none'],
  pole: ['street-lamp', 'none'],
  powerpole: ['power-pole', 'none'],
  busstop: ['bus-stop', 'none'],
  car: ['car-sedan', 'car-ute', 'car-wagon', 'car-van', 'car-taxi', 'none'],
  hoarding: ['hoarding-paint', 'hoarding-soap', 'hoarding-drink', 'none'],
  // odds and ends on a roof, to suit the building under it
  'kit-brick': ['roof-chimney', 'roof-whirly', 'roof-skylight', 'roof-tank', 'roof-cat', 'none'],
  'kit-flats': ['roof-hoist', 'roof-tank', 'roof-whirly', 'roof-chairs', 'roof-plants', 'roof-cat', 'none'],
  'kit-office': ['roof-cooling', 'roof-antenna', 'roof-whip', 'roof-tank', 'roof-whirly', 'none'],
};
/** The services on the outsides of walls, and the choices each can be tapped through (walls.js). */
export const FITS = {
  low: ['fit-gas', 'fit-meter', 'none'], run: ['fit-conduit', 'none'], box: ['fit-junction', 'fit-cable', 'fit-dish', 'none'], lamp: ['fit-lamp', 'none'],
};
export const FIT_NAMES = {
  low: { 'fit-gas': 'Gas meter', 'fit-meter': 'Meter box', none: 'No meter' }, run: { 'fit-conduit': 'Conduit', none: 'No conduit' },
  box: { 'fit-junction': 'Junction box', 'fit-cable': 'Wires', 'fit-dish': 'Dish', none: 'Bare wall' }, lamp: { 'fit-lamp': 'Door lamp', none: 'No lamp' },
};
export const WEAR_NAMES = ['Fresh paint', 'Weathered', 'Peeling', 'Run-down'];
/** The shops a row can hold; each section of brick shops is one. wares: what it puts out on the footpath. */
export const TRADES = [
  { id: 'butcher', name: 'Butcher', wares: 'street-aframe' }, { id: 'milkbar', name: 'Milk bar', wares: 'foot-icecream' },
  { id: 'newsagent', name: 'Newsagent', wares: 'foot-posters' }, { id: 'hair', name: 'Hairdresser', wares: 'foot-planter' },
  { id: 'bottle', name: 'Bottle shop', wares: 'foot-boxes' }, { id: 'vet', name: 'Vet', wares: 'foot-planter' },
  { id: 'doctor', name: 'Doctor', wares: 'foot-planter' }, { id: 'chemist', name: 'Chemist', wares: 'street-aframe' },
  { id: 'bakery', name: 'Bakery', wares: 'foot-table' }, { id: 'grocer', name: 'Fruit shop', wares: 'foot-crates' },
  { id: 'video', name: 'Video hire', wares: 'street-aframe' }, { id: 'chips', name: 'Fish & chips', wares: 'foot-table' },
  { id: 'opshop', name: 'Op shop', wares: 'foot-rack' }, { id: 'laundry', name: 'Laundrette', wares: 'foot-boxes' },
  { id: 'cafe', name: 'Café', wares: 'foot-table' }, { id: 'florist', name: 'Florist', wares: 'foot-flowers' },
];
export const SIGNS = TRADES.map((t) => `sign-${t.id}`);
/** Shop fronts, and where in each the window display sits: [from the left, from the street, wide, high], or null. */
export const DISPLAYS = {
  'gnd-shop': [0.11, 0.2, 0.78, 0.4], 'gnd-shop-split': [0.095, 0.2, 0.47, 0.34], 'gnd-shop-blind': [0.11, 0.185, 0.78, 0.24],
  'gnd-shop-tiled': [0.1, 0.17, 0.28, 0.25], 'gnd-shop-arch': [0.16, 0.2, 0.68, 0.36], 'gnd-shop-recess': [0.085, 0.21, 0.28, 0.34],
  'gnd-shop-strips': [0.09, 0.2, 0.46, 0.34], 'gnd-shop-deco': [0.11, 0.22, 0.5, 0.34], 'gnd-shop-doors': null, 'gnd-shop-roller': null,
  'gnd-shop-grille': null, 'gnd-corner-door': [0.09, 0.2, 0.4, 0.3],
};
/** The glass of the upper windows that something can be seen behind: [from the left, from the floor, wide, high]. */
export const GLASS = {
  'win-sash': [0.286, 0.31, 0.408, 0.47], 'win-arch': [0.296, 0.3, 0.408, 0.31], 'win-shutter': [0.386, 0.31, 0.228, 0.46],
  'win-slider': [0.13, 0.32, 0.74, 0.4], 'win-tall': [0.206, 0.29, 0.208, 0.49], 'win-triple': [0.156, 0.33, 0.688, 0.44],
  'win-small': [0.376, 0.42, 0.248, 0.3], 'win-wide': [0.11, 0.09, 0.78, 0.72], 'win-french': [0.296, 0.27, 0.408, 0.55],
  'win-punched': [0.32, 0.38, 0.36, 0.34], 'win-grid': [0.145, 0.26, 0.29, 0.56], 'win-ribbon': [0.05, 0.37, 0.4, 0.42],
};
export const FRONTS = ['gnd-shop', 'gnd-shop-split', 'gnd-shop-blind', 'gnd-shop-tiled', 'gnd-shop-arch', 'gnd-shop-recess', 'gnd-shop-strips', 'gnd-shop-deco'];
export const ADVERTS = ['advert-tea', 'advert-soap', 'advert-fizz'];
export const LINK_NAMES = {
  arcade: { 'arcade-iron': 'Iron and glass arcade', 'arcade-timber': 'Timber walkway', 'arcade-glass': 'Glass canopy arcade', none: 'No arcade' },
  tunnel: { 'tunnel-arch': 'Arched passage', 'tunnel-square': 'Square passage', none: 'Open passage' },
  sky: { 'sky-glass': 'Glass skyway', 'sky-timber': 'Timber skyway', 'sky-concrete': 'Concrete skyway', none: 'No skyway' },
  side: { 'side-lace': 'Iron side balcony', 'side-solid': 'Solid side balcony', 'side-plants': 'Planted side balcony', none: 'No side balcony' },
  washing: { 'wash-clothes': 'Washing', 'wash-sheets': 'Sheets out', 'wash-bunting': 'Bunting', none: 'No line' },
  lamp: { 'lamp-hang': 'Hanging lamp', 'lamp-lantern': 'Lantern', none: 'No lamp' },
  garden: { 'garden-green': 'Roof garden', 'garden-pergola': 'Pergola', none: 'Bare roof' },
  terrace: { 'roof-umbrella': 'Umbrella', 'roof-chairs': 'Deck chairs', 'roof-plants': 'Pot plants', none: 'Bare roof' },
  aerial: { 'aerial-yagi': 'TV aerial', 'aerial-dish': 'Satellite dish', 'aerial-vane': 'Weathervane', none: 'No aerial' },
  street: { 'street-bin': 'Wheelie bin', 'street-bench': 'Bench', 'street-postbox': 'Post box', 'street-phone': 'Phone box', 'street-aframe': 'Footpath sign', 'foot-bin': 'Council bin', 'foot-planter': 'Planter', 'foot-bubbler': 'Bubbler', 'foot-bikes': 'Bike rack', 'foot-bollard': 'Bollard', 'foot-dog': 'Dog', none: 'Clear footpath' },
  wares: { 'street-aframe': 'Footpath sign', 'foot-posters': 'Headline poster', 'foot-icecream': 'Ice cream sign', 'foot-crates': 'Fruit crates', 'foot-flowers': 'Flower buckets', 'foot-rack': 'Clothes rack', 'foot-table': 'Café table', 'foot-boxes': 'Cartons', 'foot-planter': 'Planter', none: 'Clear footpath' },
  tree: { 'tree-jacaranda': 'Jacaranda', 'tree-palm': 'Palm', 'tree-frangipani': 'Frangipani', 'tree-poinciana': 'Poinciana', 'tree-fig': 'Fig tree', none: 'No tree' },
  pole: { 'street-lamp': 'Street lamp', none: 'No lamp' },
  powerpole: { 'power-pole': 'Power pole', none: 'No pole' },
  busstop: { 'bus-stop': 'Bus stop', none: 'No bus stop' },
  car: { 'car-sedan': 'Sedan', 'car-ute': 'Ute', 'car-wagon': 'Station wagon', 'car-van': 'Van', 'car-taxi': 'Taxi', none: 'Empty kerb' },
  hoarding: { 'hoarding-paint': 'Paint hoarding', 'hoarding-soap': 'Soap hoarding', 'hoarding-drink': 'Lemonade hoarding', none: 'No hoarding' },
  'kit-brick': { 'roof-chimney': 'Chimney', 'roof-whirly': 'Roof vent', 'roof-skylight': 'Skylight', 'roof-tank': 'Water tank', 'roof-cat': 'Cat', none: 'Bare roof' },
  'kit-flats': { 'roof-hoist': 'Clothes hoist', 'roof-tank': 'Water tank', 'roof-whirly': 'Roof vent', 'roof-chairs': 'Deck chairs', 'roof-plants': 'Pot plants', 'roof-cat': 'Cat', none: 'Bare roof' },
  'kit-office': { 'roof-cooling': 'Cooling tower', 'roof-antenna': 'Mobile antenna', 'roof-whip': 'Radio aerial', 'roof-tank': 'Water tank', 'roof-whirly': 'Roof vent', none: 'Bare roof' },
};

/** What each choice is called when it is tapped through. */
export const PIECE_NAMES = {
  'win-sash': 'Sash window', 'win-arch': 'Arched window', 'win-shutter': 'Shuttered window', 'win-tall': 'Pair of tall windows', 'win-triple': 'Three-light window', 'win-french': 'French doors', 'win-round': 'Round window', 'win-small': 'Small window',
  'win-slider': 'Sliding window', 'win-louvre': 'Louvres', 'win-pair': 'Pair of windows', 'win-wide': 'Sliding doors', 'win-awning': 'Awning window', 'win-balcony': 'Recessed balcony', 'win-stair': 'Stair screen', 'win-roofdoor': 'Door to the roof',
  'win-ribbon': 'Ribbon window', 'win-grid': 'Grid windows', 'win-slot': 'Slot windows', 'win-punched': 'Punched window', 'win-curtain': 'Curtain wall', 'win-fins': 'Sun fins', 'win-deco': 'Arched office window', 'win-plant': 'Plant room louvres', 'win-core': 'Lift shaft',
  'panel-recess': 'Blank panel', 'panel-breeze': 'Breeze blocks', 'panel-slats': 'Timber slats',
  'gnd-shop': 'Shop window', 'gnd-door': 'Shop door', 'gnd-shop-split': 'Shop window with door', 'gnd-shop-blind': 'Shop with blind', 'gnd-shop-tiled': 'Tiled shopfront', 'gnd-shop-roller': 'Roller shutter',
  'gnd-flat-door': 'Flats entry', 'gnd-carport': 'Carport', 'gnd-flat-window': 'Ground floor window', 'gnd-garage': 'Garage door',
  'gnd-shop-arch': 'Arched shopfront', 'gnd-shop-recess': 'Recessed doorway', 'gnd-shop-strips': 'Strip curtain door', 'gnd-shop-deco': 'Curved glass shopfront', 'gnd-shop-doors': 'Timber double doors', 'gnd-shop-grille': 'Closed grille',
  'gnd-flat-fence': 'Brick front fence', 'gnd-flat-under': 'Undercroft', 'gnd-office-stone': 'Stone entrance',
  'gnd-house-door': 'Front door', 'gnd-house-verandah': 'Verandah', 'gnd-house-under': 'Under the house', 'gnd-house-stair': 'Front stairs', 'win-house-door': 'Door at the top of the stairs',
  'gnd-corner-door': 'Corner door', 'gnd-lobby': 'Lobby glass', 'gnd-office-door': 'Office doors', 'gnd-podium': 'Tall glazing', 'gnd-colonnade': 'Colonnade',
  'bridge-brick': 'Covered walkway', 'bridge-flats': 'Open walkway', 'bridge-office': 'Glass bridge',
  'over-brick': 'Sleepout', 'over-flats': 'Closed-in balcony', 'over-office': 'Glass box',
  blank: 'Plain wall', none: 'Nothing', 'aircon-box': 'Box air-conditioner', 'aircon-slim': 'Slim air-conditioner', vent: 'Vent',
  'window-box': 'Window box', 'hood-canvas': 'Canvas sunshade', 'hood-tin': 'Iron window hood', 'screen-louvre': 'Louvre screen', 'balc-lattice': 'Lattice balcony', 'balc-lace': 'Iron lace balcony', 'balc-timber': 'Timber balcony', 'balc-steel': 'Steel balcony', 'balc-solid': 'Solid balcony', 'balc-planter': 'Planter balcony',
};

// Where every piece sits on the sheets for painting (in Procreate or anything else that opens layered files). One
// block is 512 pixels; a sheet is 4096 square, ruled into cells of 128, with its top two rows kept for its name. Sheets are
// arranged by type. The places are published in art/sheets/layout.json: once there, a piece never moves, so that
// painting is not wasted; new pieces take empty cells or new sheets. No drawing and no browser here.
import { PIECES, LIT } from './pieces.js';
import { SCENES, RIDGE, SUBURB } from './distance.js';

export const SHEET = 4096; export const BLOCK = 512; export const CELL = 128; export const CELLS = SHEET / CELL;
export const PAD = 24; export const LABEL = 40; // clear space round a piece, and under it for its name
export const TITLE_ROWS = 2;
/** Pixels to a unit on the sheets of distant scenery. */
export const FAR = 150;

/** The sheets, by type, in order: [folder, name, which pieces, how much larger than a block's 512 pixels they are
 *  painted]. Small things are drawn larger so that there is room to paint them. The first rule a piece meets is its
 *  own. */
export const TYPES = [
  ['1 Buildings', 'Walls and edges', /^(wall-|pier-|fin-|joint-|party$|slab$|band$|hood$|canopy$|roof-rail$|edge-|under-floor)/],
  ['1 Buildings', 'Windows', /^(win-|panel-|in-)/],
  ['1 Buildings', 'Wall details', /^(window-box|hood-canvas|hood-tin|screen-louvre|aircon-|vent$|pipe|fit-)/, 2],
  ['1 Buildings', 'Ground floors and awnings', /^(gnd-|awning|blind-drop|post$|tie$)/],
  ['1 Buildings', 'Roofs', /^(top-|core-top|roof-|aerial-|garden-|hoarding-|pitch-)/],
  ['1 Buildings', 'Balconies and between buildings', /^(balc-|side-|arcade-|tunnel-|sky-|bridge-|over-|alley-|wash-|lamp-hang|lamp-lantern|fill-)/],
  ['1 Buildings', 'Wear and weather', /^(streaks|grime|patch|peel|rust|mould|crack|boards|ivy)$/],
  ['1 Buildings', 'Houses', /^house-/],
  ['1 Buildings', 'Small buildings', /^place-/],
  ['1 Buildings', 'Additions to houses', /^(add-|yard-)/],
  ['3 Street', 'Mess and rubbish', /^mess-/],
  ['2 Shops', 'Shop windows and signs', /^(show-|sign-|advert-)/],
  ['3 Street', 'Street things', /^(street-|foot-|footpath|post-|bus-stop|power-|kerb|driveway|road|fence-|pot-|light-)/],
  ['3 Street', 'Trees', /^tree-/],
  ['3 Street', 'Parks', /^park-/],
  ['4 Vehicles', 'Fire engine', /^car-fire/],
  ['4 Vehicles', 'Fire engine and demolition', /^(car-fire|truck-semi|dozer|semi-)/],
  ['4 Vehicles', 'Vehicles and lamps', /^(car-|truck-|plane-|wheel-spin|ride-bicycle|bus-|lamp-(amber|green|off))/],
  ['5 People', 'People and wheelchairs', /^(p-|wc-|pc-)/, 4],
  ['6 Birds', 'Birds', /^(ibis|magpie|pigeon|lorikeet)/, 4],
  ['7 Construction', 'Scaffolding cranes and hoists', /^(steel-|timber-|iron-|plank$|rail$|ladder$|cloth$|crane-|hoist-)/],
  ['8 Sky and light', 'Sky and light', /^(cloud|dust|sun|glow|beam|moon)/],
  ['8 Sky and light', 'Fire and smoke', /^(fire-|smoke$|spray$)/],
  ['1 Buildings', 'Fire damage and clearing', /^(burnt-|rubble-)/],
];
export const BACKGROUNDS = ['9 Backgrounds', 'Distant scenery'];
/** A few pieces to try first, to see that painting comes through: copies of ones on the other sheets. */
export const TEST = ['0 Paint test', 'Paint test', ['wall-brick', 'wall-render', 'win-sash', 'top-brick-crest', 'gnd-shop', 'show-grocer', 'sign-grocer', 'car-sedan', 'tree-frangipani', 'p-head', 'p-torso', 'p-upper']];
/** Not for painting: flat colour used by the program. */
export const UNPAINTED = ['white'];

export const typeOf = (name) => TYPES.findIndex(([, , test]) => test.test(name));
export const scaleOf = (name) => TYPES[typeOf(name)]?.[3] ?? 1;
const LEAST = 3; // cells across, so that a name can be read
/** How many cells across and down a piece's place takes, painted scale times larger. */
export const cellsFor = (w, h, scale = 1) => ({ cols: Math.max(LEAST, Math.ceil((Math.round(w * BLOCK * scale) + PAD * 2) / CELL)), rows: Math.ceil((Math.round(h * BLOCK * scale) + PAD * 2 + LABEL) / CELL) });

/** What there is to know about a piece at a place: its box in pixels and how it is used. */
function entry(name, col, row) {
  const p = PIECES[name]; const scale = scaleOf(name); const { cols, rows } = cellsFor(p.w, p.h, scale); const px = BLOCK * scale;
  return {
    name, x: col * CELL + PAD, y: row * CELL + PAD, w: Math.round(p.w * px), h: Math.round(p.h * px), blocks: [p.w, p.h], cells: [col, row, cols, rows], ...(scale > 1 ? { scale } : {}),
    ...(p.pivot ? { pivot: [Math.round(p.pivot[0] * px), Math.round(p.pivot[1] * px)] } : {}), ...(p.tile ? { tile: p.tile } : {}), ...(p.tint ? { tint: true } : {}), ...(LIT.includes(name) ? { glass: true } : {}),
  };
}
const taken = (sheet, col, row, cols, rows) => sheet.pieces.some((q) => !(col + cols <= q.cells[0] || q.cells[0] + q.cells[2] <= col || row + rows <= q.cells[1] || q.cells[1] + q.cells[3] <= row));
/** Puts a piece in the first free place on one of these sheets; false if none has room. */
function place(sheets, name) {
  const { cols, rows } = cellsFor(PIECES[name].w, PIECES[name].h, scaleOf(name));
  for (const sheet of sheets) for (let row = TITLE_ROWS; row + rows <= CELLS; row++) for (let col = 0; col + cols <= CELLS; col++) if (!taken(sheet, col, row, cols, rows)) { sheet.pieces.push(entry(name, col, row)); return true; }
  return false;
}
const fresh = (folder, name) => ({ folder, name, pieces: [] });

/**
 * The layout: { version, block, sheets: [{ folder, name, pieces }] }. before: a layout already published, whose places
 * are kept. A piece that has changed size since is given a new place, and its old one is left empty.
 */
export function layout(before = null) {
  const sheets = (before?.sheets ?? []).map((s) => ({ ...s, pieces: s.pieces.slice() }));
  const main = () => sheets.filter((s) => s.name !== TEST[1] && s.name !== BACKGROUNDS[1]);
  const placed = new Set();
  for (const s of main()) s.pieces = s.pieces.map((q) => {
    const p = PIECES[q.name];
    if (!p || q.retired || p.w !== q.blocks[0] || p.h !== q.blocks[1]) return { ...q, retired: true };
    placed.add(q.name); return { ...entry(q.name, q.cells[0], q.cells[1]) };
  });
  // (the tallest first, which packs closest; pieces of one height stay in the order they are listed in)
  const tall = (name) => cellsFor(PIECES[name].w, PIECES[name].h, scaleOf(name)).rows;
  for (const name of Object.keys(PIECES).sort((a, b) => tall(b) - tall(a))) {
    if (placed.has(name) || UNPAINTED.includes(name)) continue;
    const t = typeOf(name); if (t < 0) throw new Error(`no sheet type for ${name}`);
    const [folder, title] = TYPES[t]; const own = sheets.filter((s) => s.name === title);
    if (!place(own, name)) { const sheet = fresh(folder, title); sheets.push(sheet); if (!place([sheet], name)) throw new Error(`${name} is too big for a sheet`); }
  }
  if (!sheets.some((s) => s.name === TEST[1])) { const sheet = fresh(TEST[0], TEST[1]); for (const name of TEST[2]) place([sheet], name); sheets.push(sheet); }
  // the distance: wide pictures one above another
  const far = [{ id: 'ridge', ...RIDGE }, { id: 'suburb', ...SUBURB }, ...SCENES].sort((a, b) => b.h - a.h);
  const have = new Set(sheets.filter((s) => s.name === BACKGROUNDS[1]).flatMap((s) => s.pieces.map((q) => q.name)));
  const top = TITLE_ROWS * CELL + PAD; const below = (sheet) => Math.max(top - PAD - LABEL, ...sheet.pieces.map((o) => o.y + o.h)) + LABEL + PAD;
  for (const q of far) {
    if (have.has(q.id)) continue;
    const w = Math.round(q.w * FAR); const h = Math.round(q.h * FAR);
    let sheet = sheets.find((s) => s.name === BACKGROUNDS[1] && below(s) + h + LABEL <= SHEET);
    if (!sheet) { sheet = fresh(...BACKGROUNDS); sheets.push(sheet); }
    sheet.pieces.push({ name: q.id, x: PAD, y: below(sheet), w, h, units: [q.w, q.h], scene: true });
  }
  const order = [TEST[1], ...TYPES.map(([, title]) => title), BACKGROUNDS[1]];
  sheets.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  return { version: 1, block: BLOCK, size: SHEET, sheets: sheets.map((s) => ({ ...s, file: fileOf(sheets, s) })) };
}
/** A sheet's file, without its ending: '1 Buildings/Windows 2'. */
function fileOf(sheets, sheet) {
  const own = sheets.filter((s) => s.name === sheet.name);
  return `${sheet.folder}/${sheet.name}${own.length > 1 ? ` ${own.indexOf(sheet) + 1}` : ''}`;
}

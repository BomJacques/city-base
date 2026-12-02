// What a house is added to with, and how messy it is. A house is a placed lot (see lots.js); it carries `adds` (a list
// of pieces added to it) and `mess` (0 spotless to 5 rundown). Pieces added to a side make the lot wider, so the
// neighbours have to leave room; a verandah and yard things stand on the lot without taking more ground.
// No drawing and no browser here, and nothing here imports another module (lots.js uses it).

/** Every add-on, by name: [name on the button, where it goes, wide (blocks), high]. Where: 'side' (next to the house, on
 *  either side), 'front' (over the front of the house) or 'yard' (in the front yard). */
export const ADDS = {
  'add-extension': ['Extension', 'side', 1.25, 1.3],
  'add-carport': ['Carport', 'side', 1.5, 1.0],
  'add-granny': ['Granny flat', 'side', 1.9, 1.3],
  'add-shed': ['Shed', 'side', 0.95, 0.85],
  'add-leanto': ['Lean-to', 'side', 0.8, 0.8],
  'add-verandah': ['Verandah', 'front', 0, 1.0],
  'add-tank': ['Water tank', 'yard', 0.4, 0.62],
  'add-trampoline': ['Trampoline', 'yard', 0.85, 0.4],
  'add-hoist': ['Hills hoist', 'yard', 0.8, 0.8],
};
export const isAdd = (kind) => Object.hasOwn(ADDS, kind);
export const addWhere = (kind) => ADDS[kind]?.[1];
/** How many a house may carry on each side, and in all. */
export const MOST_PER_SIDE = 10;
export const MOST_ADDS = 30;

/** The pieces on one side of a house, nearest the house first. */
export const sideOf = (t, side) => (t.adds ?? []).filter((a) => a.side === side && addWhere(a.k) === 'side');
/** How much wider a house is made by what has been added to its sides. */
/** How wide and how high a piece added to a side is: its kind's own size, or the size it was drawn at. */
export const addW = (a) => a.w ?? ADDS[a.k][2];
export const addH = (a) => a.h ?? ADDS[a.k][3];
export const addedWidth = (t) => (t.adds ?? []).reduce((n, a) => n + (addWhere(a.k) === 'side' ? addW(a) : 0), 0);
export const leftWidth = (t) => sideOf(t, 'L').reduce((n, a) => n + addW(a), 0);

/** Where each side piece stands: [piece, from the left edge of the whole lot, wide]. */
export function sidePlaces(t) {
  const out = []; let at = leftWidth(t);
  for (const a of sideOf(t, 'L')) { at -= addW(a); out.push([a.k, at, addW(a), a]); }
  return out;
}
/** Where each side piece on the right stands, given how wide the house itself is. */
export function sidePlacesRight(t, bodyWide) {
  const out = []; let at = leftWidth(t) + bodyWide;
  for (const a of sideOf(t, 'R')) { out.push([a.k, at, addW(a), a]); at += addW(a); }
  return out;
}

export const MESS_NAMES = ['Spotless', 'Tidy', 'Lived in', 'Messy', 'Run down', 'Wrecked', 'Derelict', 'Trashed', 'Condemned', 'Ruin'];
export const MESS_MOST = 9;
/** How messy a house is: 0 to 9. 0 to 5 as before (tidy to wrecked, with boards and junk); 6 to 9 are derelict, trashed, condemned and a ruin: roofs open, walls broken, everything overgrown. */
export const messOf = (t) => Math.max(0, Math.min(MESS_MOST, t.mess ?? 0));
/** How long the lawn is, 0 (mown, in stripes) to 3 (a jungle of weeds and seed heads). A lawn nobody has mown follows the mess. */
export const GRASS_NAMES = ['Mown', 'Short', 'Long', 'Overgrown'];
export const grassOf = (t) => Math.max(0, Math.min(3, t.grass ?? [0, 0, 1, 2, 3, 3, 3, 3, 3, 3][messOf(t)]));
/** What a picture is painted with, in one number: the mess (0 to 5), the grass (0 to 3) and a variant (0 and up, whatever the piece uses it for). */
export const packLook = (mess, grass, variant = 0) => mess + 10 * grass + 100 * variant;
export const unpackLook = (n) => ({ mess: n % 10, grass: Math.floor(n / 10) % 10, variant: Math.floor(n / 100) });

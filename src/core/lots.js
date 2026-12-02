// Whole lots put down with one tap: post-war houses with their front yards, pieces of a small park, and small
// buildings of the suburbs. A house or building is two pictures of one size: its walls, drawn in greys and coloured by
// the game, and over them the rest (roof, windows, stairs, fence and garden). What they are based on is in
// RESEARCH-houses.md; none copies a real house. No drawing and no browser here.

import { addedWidth } from './adds.js';

const CREAM = '#efe3bf'; const OFF = '#f1eee2'; const PRIMROSE = '#efd88a'; const MINT = '#bcd8c0'; const SKY = '#afcbdd'; const PINK = '#e3b7a8'; const SAGE = '#a3b595'; const FIBRO = '#c2c3ba';
const CREAM_BRICK = '#dcbf8a'; const RED_BRICK = '#ab5844'; const BROWN_BRICK = '#8a5c46';

/** Every lot, by name: [its group, its name on the button, w, h (blocks), who lives or works there, wall colours (none
 *  for a thing that is not coloured)]. */
export const LOTS = {
  'house-timber': ['house', 'Timber 50s', 3.8, 1.75, 4, [CREAM, MINT, SKY, OFF, PRIMROSE, PINK]],
  'house-fibro': ['house', 'Fibro 50s', 3.0, 1.62, 3, [FIBRO, PINK, MINT, PRIMROSE, SKY]],
  'house-highset': ['house', 'High-set 40s', 3.5, 2.3, 5, [CREAM, SAGE, SKY, OFF, PRIMROSE]],
  'house-triple': ['house', 'Triple 60s', 4.4, 1.62, 4, [CREAM_BRICK, RED_BRICK, BROWN_BRICK]],
  'house-modern': ['house', 'Modern 60s', 4.4, 1.5, 4, [CREAM_BRICK, OFF, BROWN_BRICK, SKY]],
  'house-brick': ['house', 'Brick 70s', 4.8, 1.55, 4, [BROWN_BRICK, CREAM_BRICK, RED_BRICK]],
  'house-upstairs': ['house', 'Upstairs 70s', 4.0, 2.35, 6, [BROWN_BRICK, RED_BRICK, CREAM_BRICK]],
  'house-queenslander': ['house', 'Queenslander', 4.2, 2.4, 6, [CREAM, SAGE, SKY, OFF, PRIMROSE]],
  'house-duplex': ['house', 'Duplex 70s', 4.6, 1.6, 6, [BROWN_BRICK, CREAM_BRICK, RED_BRICK]],
  'park-swings': ['park', 'Swings', 1.5, 0.82, 0],
  'park-slide': ['park', 'Slippery dip', 1.35, 0.85, 0],
  'park-rocket': ['park', 'Rocket', 0.75, 1.35, 0],
  'park-shelter': ['park', 'Shelter shed', 1.9, 1.15, 0],
  'park-picnic': ['park', 'Picnic table', 1.15, 0.5, 0],
  'park-memorial': ['park', 'War memorial', 0.8, 1.45, 0],
  'park-garden': ['park', 'Garden bed', 1.8, 0.32, 0],
  'place-cornershop': ['place', 'Corner shop', 3.2, 1.95, 4, [CREAM, OFF, SAGE, SKY]],
  'place-hall': ['place', 'Church hall', 3.4, 2.0, 1, [OFF, CREAM, FIBRO]],
  'place-servo': ['place', 'Servo', 4.6, 1.55, 2, [OFF, SKY, PRIMROSE]],
};
export const LOT_GROUPS = [['house', 'Houses'], ['park', 'Parks'], ['place', 'Small buildings']];
export const isLot = (kind) => Object.hasOwn(LOTS, kind);
export const lotColours = (kind) => LOTS[kind]?.[5] ?? null;
export const lotHolds = (kind) => LOTS[kind]?.[4] ?? 0;
export const lotWide = (kind) => LOTS[kind]?.[2] ?? 0;
/** How wide a placed lot is: its own width where it was fitted to a space (a garden bed), else its kind's. */
export const widthOf = (t) => (t.w ?? lotWide(t.kind)) + addedWidth(t);
/** How wide the house itself is, without what has been added to its sides. */
export const bodyWide = (t) => t.w ?? lotWide(t.kind);
/** Vehicles standing at a house, drawn from the vehicles' own pictures: [piece, from the left, up from the ground, wide],
 *  in blocks, for the house the way it is drawn. */
// (the cars that live at a house are not part of it: they come and go, see residents.js)
export const PARKED = {};
/** The driveway of a house: where it crosses the footpath to the street, [from the left, wide], in blocks, for the house
 *  the way it is drawn (at its garage or carport where it has one, else beside the house). */
export const DRIVES = {
  'house-timber': [[0.3, 1.0]], 'house-fibro': [[1.95, 1.0]], 'house-highset': [[1.4, 1.2]], 'house-triple': [[3.1, 1.0]], 'house-modern': [[3.0, 1.3]],
  'house-brick': [[0.1, 1.2]], 'house-upstairs': [[0.1, 1.2]], 'house-queenslander': [[3.0, 1.1]], 'house-duplex': [[0.25, 1.2], [3.2, 1.2]],
  // the servo: a way in and a way out past the pumps, and one across to the workshop doors
  'place-servo': [[0.05, 0.85], [1.1, 0.85], [2.85, 1.55]],
};
/** The ground floor fronts a car goes through, in a building you build or the city builds: each gets its own driveway over the footpath. */
export const CAR_WAYS = ['gnd-garage', 'gnd-carport', 'gnd-flat-under', 'gnd-house-under'];
export const isPark = (kind) => LOTS[kind]?.[0] === 'park';
/** The name of the piece drawn over a lot's walls, and the lot such a piece belongs to. */
export const trimOf = (kind) => `${kind}-trim`;
export const lotOfTrim = (piece) => (piece.endsWith('-trim') && isLot(piece.slice(0, -5)) ? piece.slice(0, -5) : null);
/** How many floors of room a lot takes: nothing is built through it. */
export const LOT_FLOORS = 2;
/** How far two things may run into each other's edges and still count as apart. */
export const LOT_GIVE = 0.1;
/** Whether a lot with its middle at x takes any of the stretch from x0 to x1. */
export const lotTakes = (t, x0, x1) => t.x - widthOf(t) / 2 < x1 - LOT_GIVE && t.x + widthOf(t) / 2 > x0 + LOT_GIVE;

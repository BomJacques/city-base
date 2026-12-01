// What colour the lights are after dark, which signs and billboards are lit and how, and the small lights that flash
// slowly here and there. Rules and seeded chance only: the same thing in the same place (key) always gets the same.
// Colours are [r, g, b].
import { unit } from './random.js';

export const RED = [255, 66, 54]; export const AMBER = [255, 176, 48]; export const GREEN = [72, 255, 136];
export const BLUE = [84, 158, 255]; export const PINK = [255, 92, 196]; export const AQUA = [76, 240, 232];
export const VIOLET = [176, 120, 255]; export const WARM_WHITE = [255, 228, 180];

/** Picks from [[how often, what], ...] by a number from 0 up to 1. */
function pick(list, at) {
  let left = at * list.reduce((n, [share]) => n + share, 0);
  for (const [share, what] of list) { left -= share; if (left < 0) return what; }
  return list.at(-1)[1];
}

// ---- windows ----
/** Rooms at home: mostly warm, now and then a coloured shade or a cold tube, and here and there a television. */
export const HOME = [[22, [255, 188, 100]], [20, [255, 214, 140]], [14, [255, 164, 92]], [12, [255, 232, 188]], [8, [255, 140, 128]], [7, [196, 232, 160]], [9, [206, 228, 255]], [8, [120, 170, 255]]];
/** Offices: tubes, some cold, some greenish, a few warm. */
export const OFFICE = [[40, [214, 232, 255]], [25, [204, 255, 226]], [25, [255, 236, 196]], [10, [255, 206, 140]]];
export const windowTone = (office, at) => pick(office ? OFFICE : HOME, at);
/** The light inside a shop. */
export const SHOP = [[30, [255, 214, 142]], [18, [214, 255, 232]], [18, [240, 244, 255]], [12, [255, 178, 196]], [12, [255, 178, 90]], [10, [166, 230, 255]]];
export const shopTone = (at) => pick(SHOP, at);

// ---- street lamps ----
/** The old orange sodium lamps and the blue-white mercury ones, side by side as they were. */
export const lampTone = (at) => (at < 0.58 ? [255, 164, 70] : [188, 224, 255]);

// ---- signs and billboards ----
/** Each trade's own colour, for its sign and window. */
export const TRADE_TONES = {
  butcher: [255, 88, 92], milkbar: AQUA, newsagent: BLUE, hair: PINK, bottle: GREEN, vet: [90, 240, 200], doctor: [226, 238, 255], chemist: [120, 255, 150],
  bakery: [255, 170, 70], grocer: [180, 255, 90], video: VIOLET, chips: [255, 214, 60], opshop: [210, 160, 255], laundry: [120, 200, 255], cafe: [255, 150, 80], florist: [255, 130, 170],
};
export const tradeTone = (piece) => TRADE_TONES[piece.replace(/^(sign|show)-/, '')] ?? WARM_WHITE;
const BILLBOARD = [[40, 'lamps'], [25, 'bulbs'], [18, 'neon'], [17, null]];
const SHOPSIGN = [[26, 'neon'], [22, 'lamps'], [18, 'box'], [34, null]];
const PAINTED = [[60, 'lamps'], [40, null]];
const BRIGHT = [RED, AMBER, GREEN, BLUE, PINK, AQUA, VIOLET];

/**
 * How a sign or billboard is lit after dark, or null for one left dark: { style, colour }. lamps: little lamps that
 * wash it; bulbs: a border of bulbs, swelling slowly in turn; neon: a coloured tube round it; box: lit from inside.
 */
export function signLight(piece, key) {
  // (a medical centre and a hospital are always lit from inside)
  if (piece === 'sign-medical' || piece === 'sign-hospital') return { style: 'box', colour: [240, 246, 255] };
  const list = piece.startsWith('hoarding-') ? BILLBOARD : piece.startsWith('advert-') ? PAINTED : piece.startsWith('sign-') ? SHOPSIGN : null;
  if (!list) return null;
  const style = pick(list, unit('signlight', key, piece)); if (!style) return null;
  const at = unit('signtone', key, piece);
  const colour = style === 'lamps' ? WARM_WHITE : style === 'box' ? [240, 246, 255]
    : piece.startsWith('sign-') ? tradeTone(piece) : BRIGHT[Math.floor(at * BRIGHT.length)];
  return { style, colour };
}

// ---- small flashing lights ----
const ANY = [RED, AMBER, GREEN, BLUE, PINK, AQUA];
/** Which pieces may carry one: [which, how many in a hundred, from where to where across it, the same up it (as
 *  shares, from its foot), its colours]. */
const CARRIERS = [
  [/^sign-/, 12, [0.93, 0.97], [0.42, 0.58], ANY],
  [/^top-/, 7, [0.12, 0.88], [0.72, 0.9], ANY],
  [/^awning/, 5, [0.1, 0.9], [0.12, 0.28], [AMBER, PINK, AQUA]],
  [/^hoarding-/, 45, [0.06, 0.94], [0.97, 0.99], [RED, AMBER]],
  [/^power-pole$/, 24, [0.44, 0.52], [0.93, 0.97], [RED, AMBER]],
  [/^post-crossing$/, 100, [0.46, 0.54], [0.93, 0.97], [AMBER]],
  [/^post-taxi$/, 60, [0.46, 0.54], [0.93, 0.97], [GREEN]],
  [/^street-phone$/, 45, [0.46, 0.54], [0.9, 0.95], [BLUE]],
  [/^(house|place)-.*-trim$/, 30, [0.14, 0.86], [0.34, 0.56], ANY],
];
/** The quickest and slowest a light goes round, in seconds. */
export const EVERY = [1.8, 5.4];

/** The flashing light a piece carries, or null: { across, up, colour, every (seconds), from (where in its round it
 *  starts, 0 to 1) }. */
export function blinkerOn(piece, key) {
  const c = CARRIERS.find(([which]) => which.test(piece)); if (!c) return null;
  const [, share, across, up, colours] = c; const roll = (what) => unit('blinker', key, piece, what);
  if (roll('has') * 100 >= share) return null;
  const between = ([a, b], what) => a + (b - a) * roll(what);
  return { across: between(across, 'across'), up: between(up, 'up'), colour: colours[Math.floor(roll('colour') * colours.length)], every: between(EVERY, 'every'), from: roll('from') };
}
/** How bright it is at a time, 0 to 1: it swells and fades over half its round, and is out for the other half. */
export function pulse(light, t) {
  const at = (t / light.every + light.from) % 1;
  return at < 0.5 ? Math.sin(at * 2 * Math.PI) ** 2 : 0;
}

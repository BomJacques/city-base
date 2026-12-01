// The night sky: stars that drift slowly across it, now and then a shooting star, and a satellite going quietly over.
// Places are shares of the screen (across from the left, down from the top). Rules and seeded chance only.
import { unit } from './random.js';

export const STAR_COUNT = 110;
/** The stars go round in a strip this much wider than the screen: once a day with the clock, and on top of that this
 *  much of the screen's width a second, so that they are seen to move while the hour stands still. */
export const STAR_STRIP = 1.3; export const STAR_DRIFT = 1 / 420;
/** Where star i is at an hour, t seconds on: { x, y, size (0 to 1), bright (0 to 1) }. They rise a little toward the
 *  middle of the sky and sink again, left to right, as the sun and moon do. */
export function starAt(i, hour, t) {
  const round = unit('starx', i) + hour / 24 + (t * STAR_DRIFT) / STAR_STRIP; const along = round - Math.floor(round);
  const x = along * STAR_STRIP - (STAR_STRIP - 1) / 2;
  return { x, y: unit('stary', i) * 0.62 + 0.05 - Math.sin(Math.PI * along) * 0.07, size: unit('stars', i), bright: unit('starb', i) };
}

/** A shooting star comes once in each stretch of this many seconds, at a time of its own, and is soon gone. */
export const METEOR = { every: 26, lasts: 0.9 };
/** The shooting star to be seen at a time, or null: { x, y (its head), dx, dy (its whole way), tail (how long the
 *  streak is, as a share of the way), strength }. */
export function meteorAt(t) {
  const round = Math.floor(t / METEOR.every); const roll = (what) => unit('meteor', round, what);
  // (the first comes soon, so that it is not missed)
  const start = round === 0 ? 5 : 1 + roll('when') * (METEOR.every - METEOR.lasts - 2);
  const along = (t - round * METEOR.every - start) / METEOR.lasts; if (along < 0 || along >= 1) return null;
  const way = roll('way') < 0.5 ? -1 : 1; const long = 0.14 + roll('long') * 0.14;
  const dx = way * long; const dy = long * (0.35 + roll('steep') * 0.5);
  const x = 0.18 + roll('x') * 0.64; const y = 0.05 + roll('y') * 0.24;
  return { x: x + dx * along, y: y + dy * along, dx, dy, tail: Math.min(along, 0.55) * (1 - along * 0.4), strength: Math.sin(Math.PI * Math.min(1, along * 1.1 + 0.05)) };
}

/** A satellite crosses once in each stretch of this many seconds: a small steady light that glints now and then. */
export const SATELLITE = { every: 140, takes: 55, from: 128 };
/** The satellite to be seen at a time, or null: { x, y, strength }. */
export function satelliteAt(t) {
  const since = t + SATELLITE.from; const round = Math.floor(since / SATELLITE.every); const at = since - round * SATELLITE.every; if (at >= SATELLITE.takes) return null;
  const roll = (what) => unit('satellite', round, what); const along = at / SATELLITE.takes; const way = roll('way') < 0.5 ? -1 : 1;
  const x = -0.05 + 1.1 * along; const high = 0.06 + roll('high') * 0.2; const slope = (roll('slope') - 0.5) * 0.24;
  const glint = Math.max(0, Math.sin(at * 0.9 + roll('glint') * 7)) ** 12;
  // (it fades as it comes into the sunlight and out of it)
  return { x: way > 0 ? x : 1 - x, y: high + slope * (along - 0.5), strength: Math.min(1, along * 8, (1 - along) * 8) * (0.6 + 0.4 * glint) };
}

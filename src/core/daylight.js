// The time of day: what colour the light and sky are, which lamps and windows are lit, which shops are open and how
// busy the street is, for any hour from 0 up to 24. No drawing and no browser here.
import { TRADES } from './styles.js';

/** The hour the game opens at: broad morning, when everything looks as it was painted. */
export const MORNING = 10;
/** Seconds of real time to an hour of the street's, while the day is playing: about four minutes a day. */
export const HOUR_TAKES = 10;
export const wrapHour = (h) => ((h % 24) + 24) % 24;
export const CHOICES = [['dawn', 'Dawn', 6.25], ['morning', 'Morning', MORNING], ['midday', 'Midday', 13], ['golden', 'Late', 17.25], ['dusk', 'Dusk', 18.75], ['night', 'Night', 22]];
/** '6:45 pm' and the like. */
export function clockText(hour) {
  const total = Math.round(wrapHour(hour) * 60) % 1440; const h = Math.floor(total / 60); const m = total % 60;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/** The heights, in floors above the street, at which the sky's colours are given. */
export const SKY_AT = [-2, 1.2, 3.4, 6.5, 12, 24, 55];

// how things look at some hours; between them one turns gradually into the next
const PLAIN = {
  light: [1, 1, 1], far: [1, 1, 1], sky: ['#f0d8ae', '#ecd9b4', '#cdd4c3', '#a4c2c8', '#82abc1', '#6894b3', '#456c93'],
  air: '#9dbccd', glow: '#f4dfba', glowing: 0.45, cloud: '#ffffff', lamps: 0, stars: 0,
};
// (the city's own glow, plum along the horizon, rising through violet and ink blue)
const NIGHT = {
  light: [0.5, 0.55, 0.8], far: [0.3, 0.35, 0.58], sky: ['#6a4b70', '#4d4274', '#31396a', '#212f5a', '#17254b', '#10193b', '#090f27'],
  air: '#2c3560', glow: '#e08a70', glowing: 0.34, cloud: '#47527e', lamps: 1, stars: 1,
};
// (in the small hours the glow dies down and the night turns teal)
const SMALL_HOURS = {
  light: [0.46, 0.57, 0.77], far: [0.25, 0.37, 0.54], sky: ['#2f5a68', '#274c6a', '#203c62', '#192e54', '#122345', '#0c1936', '#070f24'],
  air: '#22425c', glow: '#5fa89c', glowing: 0.24, cloud: '#3f5a74', lamps: 1, stars: 1,
};
const KEYS = [
  [0, NIGHT], [2.5, SMALL_HOURS], [3.5, SMALL_HOURS], [4.75, NIGHT],
  [5.5, { light: [0.62, 0.6, 0.8], far: [0.5, 0.48, 0.68], sky: ['#c98f8a', '#b98a9a', '#8f7fa6', '#6b719f', '#515f90', '#37477a', '#222f5e'], air: '#6d6f98', glow: '#f2a98a', glowing: 0.4, cloud: '#b595b0', lamps: 0.85, stars: 0.35 }],
  [6.5, { light: [0.96, 0.84, 0.8], far: [0.94, 0.8, 0.8], sky: ['#ffd0a0', '#f8cdab', '#dfc3bd', '#b6bac8', '#8ea8c4', '#6c8db3', '#47689a'], air: '#b3b3c8', glow: '#ffc89a', glowing: 0.55, cloud: '#ffd9cf', lamps: 0.2, stars: 0 }],
  [7.75, PLAIN], [11, PLAIN],
  [13, { light: [1.04, 1.04, 1.03], far: [1.02, 1.03, 1.04], sky: ['#e6e0c4', '#dce2d2', '#bcd6d8', '#93c0d6', '#6ea8d0', '#4f8cc0', '#33659f'], air: '#a6c6da', glow: '#eef0e0', glowing: 0.35, cloud: '#ffffff', lamps: 0, stars: 0 }],
  [15, PLAIN],
  [17.25, { light: [1.06, 0.9, 0.72], far: [1.04, 0.84, 0.7], sky: ['#ffc680', '#fbca8e', '#e8c7a2', '#bfbcb4', '#90a8bd', '#6a8cb0', '#456694'], air: '#c3b0ac', glow: '#ffbe78', glowing: 0.55, cloud: '#ffdcb4', lamps: 0.15, stars: 0 }],
  [18.25, { light: [0.92, 0.7, 0.7], far: [0.84, 0.6, 0.68], sky: ['#ff9d6c', '#f49a7e', '#d68e97', '#a581a6', '#7571a2', '#4d578c', '#2d3a6c'], air: '#a283a4', glow: '#ff955c', glowing: 0.6, cloud: '#f59f96', lamps: 0.7, stars: 0.1 }],
  [19.25, { light: [0.66, 0.63, 0.84], far: [0.52, 0.5, 0.74], sky: ['#8f6c96', '#7a6594', '#5c5a8c', '#454f82', '#343f72', '#232f5e', '#151f47'], air: '#4c507e', glow: '#d98a8c', glowing: 0.4, cloud: '#7a6c9a', lamps: 1, stars: 0.5 }],
  [20.5, NIGHT], [24, NIGHT],
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const hex = (a, b, t) => {
  if (a === b) return a;
  const p = parseInt(a.slice(1), 16); const q = parseInt(b.slice(1), 16);
  return `#${[16, 8, 0].map((s) => Math.round(mix((p >> s) & 255, (q >> s) & 255, t)).toString(16).padStart(2, '0')).join('')}`;
};
/** A value from [hour, value] pairs running from 0 to 24. */
export function along(pairs, hour) {
  const h = wrapHour(hour); let i = 0; while (i + 2 < pairs.length && pairs[i + 1][0] <= h) i++;
  const [a, x] = pairs[i]; const [b, y] = pairs[i + 1];
  return mix(x, y, clamp((h - a) / (b - a || 1), 0, 1));
}

/** The look of an hour: { light, far (the multipliers for the street and for the distance), sky (a colour for each
 *  height in SKY_AT), air, glow, glowing, cloud, lamps (0 to 1, how lit up the street is), stars }. */
export function daylight(hour) {
  const h = wrapHour(hour); let i = 0; while (i + 2 < KEYS.length && KEYS[i + 1][0] <= h) i++;
  const [a, from] = KEYS[i]; const [b, to] = KEYS[i + 1]; const t = clamp((h - a) / (b - a || 1), 0, 1);
  if (from === to) return from;
  const three = (k) => from[k].map((v, n) => mix(v, to[k][n], t));
  return {
    light: three('light'), far: three('far'), sky: from.sky.map((c, n) => hex(c, to.sky[n], t)),
    air: hex(from.air, to.air, t), glow: hex(from.glow, to.glow, t), glowing: mix(from.glowing, to.glowing, t), cloud: hex(from.cloud, to.cloud, t), lamps: mix(from.lamps, to.lamps, t), stars: mix(from.stars, to.stars, t),
  };
}

// ---- windows ----
const HOMES = [[0, 0.16], [1.5, 0.09], [4.5, 0.06], [5.75, 0.2], [6.5, 0.26], [7.75, 0], [16.5, 0], [17.5, 0.18], [18.5, 0.46], [20, 0.62], [21.5, 0.5], [23, 0.28], [24, 0.16]];
const OFFICES = [[0, 0.05], [5.5, 0.05], [6.75, 0.14], [8, 0], [16, 0], [17.25, 0.4], [18.75, 0.52], [20.5, 0.26], [23, 0.08], [24, 0.05]];
/** What share of the windows have a light on. */
export const litShare = (office, hour) => along(office ? OFFICES : HOMES, hour);

// ---- shops ----
/** When each trade opens and shuts. All are open in the middle of the morning. */
export const OPENING = {
  butcher: [7, 17.5], milkbar: [6.5, 20.5], newsagent: [5.5, 18.5], hair: [8.5, 17.5], bottle: [10, 21.5], vet: [8, 18], doctor: [8, 17.5], chemist: [8, 20],
  bakery: [5, 15.5], grocer: [7, 19], video: [10, 23], chips: [10, 21.5], opshop: [9, 16.5], laundry: [6, 22], cafe: [6.5, 16.5], florist: [8, 17.5],
};
export const isOpen = (id, hour) => { const [a, b] = OPENING[id]; const h = wrapHour(hour); return h >= a && h < b; };
/** The trades (by their place in TRADES) that are shut at an hour. */
export const closedAt = (hour) => new Set(TRADES.flatMap((t, i) => (isOpen(t.id, hour) ? [] : [i])));

// ---- the street's own day ----
const PEOPLE = [[0, 0.12], [4.5, 0.06], [6, 0.4], [7.75, 1], [18, 1], [19.5, 0.8], [21.5, 0.45], [23, 0.2], [24, 0.12]];
const TRAFFIC = [[0, 0.22], [4, 0.15], [6, 0.7], [8, 1.25], [9.75, 1], [16, 1], [17.25, 1.3], [19, 0.8], [21, 0.5], [23, 0.3], [24, 0.22]];
const BIRDS = [[0, 0], [5, 0], [6.25, 1], [18, 1], [19.25, 0], [24, 0]];
const OUTSIDE = [[0, 0.12], [2, 0.04], [5.5, 0.1], [7.5, 0.8], [10, 1], [16.5, 1], [18.5, 1.3], [20.5, 1], [22, 0.45], [24, 0.12]];
/** How the hour changes the number of walkers, vehicles, birds about (against roosting) and people on balconies, each
 *  as a share of the usual. */
export const streetAt = (hour) => ({ people: along(PEOPLE, hour), traffic: along(TRAFFIC, hour), birds: along(BIRDS, hour), outside: along(OUTSIDE, hour) });

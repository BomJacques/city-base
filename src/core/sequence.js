// The order things go up in, and how long each step takes (seconds at normal speed). A later polish stage will let the
// speed be changed, so everything that moves while building takes its timing from here.
export const REVEAL = [
  { from: 0, to: 0.12 }, // 0: frame (not drawn yet)
  { from: 0.04, to: 0.24 }, // 1: walls
  { from: 0.28, to: 0.5 }, // 2: windows and doors
  { from: 0.46, to: 0.72 }, // 3: details, roof and awning
  { from: 0.62, to: 0.86 }, // 4: signs (later)
];
export const SITE_TIME = 1.45; // how long the scaffold round a new block lasts
export const SUPPORT_STEP = 0.09; // between the stages of a support that stays
export const SUPPORT_GROW = 0.22;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => 1 - (1 - t) * (1 - t);

// Things that come or go because of what was built near them pop in just after, and shrink away.
export const POP_IN = { wait: 0.12, time: 0.34 };
export const POP_OUT = 0.24;
/** Size and strength of something popping in: it overshoots a little before it settles. Nothing until its turn. */
export function popIn(age) {
  const t = clamp01((age - POP_IN.wait) / POP_IN.time); if (t <= 0) return null;
  const u = t - 1; return { scale: 0.45 + 0.55 * (1 + 2.7 * u * u * u + 1.7 * u * u), alpha: clamp01(t * 2.5) };
}
export function popOut(age) { const t = clamp01(age / POP_OUT); return t >= 1 ? null : { scale: 1 - 0.55 * t * t, alpha: 1 - t }; }

/** How far a stage of a new block has appeared, 0 to 1. */
export const reveal = (stage, age) => { const r = REVEAL[stage] ?? REVEAL[3]; return ease(clamp01((age - r.from) / (r.to - r.from))); };

/** The temporary scaffold round one new block: uprights, planks, a brace and shade cloth, each with when it comes and goes. */
export function siteParts(x, y) {
  const line = (part, ax, ay, bx, by, up, down) => ({ part, ax, ay, bx, by, up, down });
  return [
    line('upright', x + 0.03, y, x + 0.03, y + 1.12, 0, 1.12), line('upright', x + 0.97, y, x + 0.97, y + 1.12, 0.03, 1.15),
    line('plank', x - 0.04, y + 0.02, x + 1.04, y + 0.02, 0.1, 1.06), line('beam', x, y + 0.52, x + 1, y + 0.52, 0.14, 0.98),
    line('brace', x + 0.03, y + 0.02, x + 0.97, y + 0.52, 0.18, 0.95), line('plank', x - 0.04, y + 1.04, x + 1.04, y + 1.04, 0.22, 0.9),
    line('cloth', x + 0.05, y + 0.08, x + 0.95, y + 1.0, 0.2, 0.62),
  ];
}

/** After the quick work of a new block, its building stays wrapped in scaffold and covers while work goes on round it:
 *  hold: seconds after the last block nearby; off: how long the covers take to come down; near: how many bays off
 *  still counts as the same job; most: the largest change that is wrapped at all (a whole street at once is not). */
export const WRAP = { hold: 9, off: 1.6, near: 4, most: 150, rise: 0.8 };
/** How a wrapped block looks at a time: born, when it went in; last, when anything last went in near it. Returns
 *  { up: how far the scaffold has risen (0 to 1), cover: how much of the cover is still on, from the foot (0 to 1) },
 *  or null once it is all down. */
export function wrapState(born, last, now) {
  const down = (now - last - WRAP.hold) / WRAP.off; if (down >= 1) return null;
  const up = clamp01((now - born - 0.35) / WRAP.rise); const cover = clamp01((now - born - 0.7) / WRAP.rise) * (1 - clamp01(down * 1.35));
  return { up: up * (1 - clamp01((down - 0.55) / 0.45)), cover };
}

/** A temporary part at a given age: { grow: how much of its length, alpha }, or null if not there. */
export function siteState(part, age) {
  if (age < part.up || age > part.down + 0.28) return null;
  const grow = ease(clamp01((age - part.up) / 0.16));
  const gone = clamp01((age - part.down) / 0.28);
  return gone >= 1 ? null : { grow: grow * (1 - gone * gone), alpha: 1 - gone * 0.6 };
}

const LAST_STAGE = 18; // very tall supports do not take longer than this
/** When a part of a lasting support is fully grown, in seconds after it is first wanted. */
export const supportDone = (stage) => Math.min(stage, LAST_STAGE) * SUPPORT_STEP + SUPPORT_GROW;
/** How much of it has grown, given how long ago it was first wanted. */
export const supportGrow = (stage, age) => ease(clamp01((age - Math.min(stage, LAST_STAGE) * SUPPORT_STEP) / SUPPORT_GROW));

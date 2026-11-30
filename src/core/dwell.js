// Look and hold: the rules, with no browser. What the eyes are on is a target { key, spot, factor, repeat }:
//   key     what it is: the same button, or the street
//   spot    place matters (the street), so the gaze has to stay within reach of one point
//   factor  how much longer than usual to hold, for things better not done by accident
//   repeat  carries on while it is looked at (the arrows that move the view)
// Holding still on a target fills a ring and then selects it, once. It has to be looked away from before it can be
// selected again, so that nothing happens twice while someone is only looking at what they did.

export const HOLDS = { short: 600, medium: 1000, long: 1600 }; // milliseconds
export const REACH = 42; // screen units a steady gaze wanders about one spot
export const SHOW_AFTER = 0.25; // of the hold, before the ring begins: a glance shows nothing
export const AGAIN = 0.6; // of the hold, from one repeat to the next
const GAP = 700; // a longer silence than this (the page was away) starts the hold afresh

export function createDwell({ reach = REACH } = {}) {
  let on = null; // { key, x, y, since, seen, spent }
  let done = null; // what was last selected, until it is looked away from
  let last = 0;
  const near = (a, key, x, y, spot) => a && a.key === key && (!spot || Math.hypot(x - a.x, y - a.y) <= reach);
  return {
    reset() { on = null; done = null; },
    /** Counts as already selected: for something chosen another way, such as a click from the device. */
    spend(key, x, y) { done = { key, x, y }; if (on) on.spent = true; },
    /** What the eyes are on at time t (milliseconds), at (x, y): a target or null. Returns { progress, fire, x, y }. */
    step(target, x, y, t, hold) {
      const gone = t - last > GAP; last = t;
      if (!target) { on = null; done = null; return { progress: 0, fire: false, x, y }; }
      if (!near(on, target.key, x, y, target.spot)) {
        if (!near(done, target.key, x, y, target.spot)) done = null;
        on = { key: target.key, x, y, since: t, seen: 1, spent: !!done };
      } else {
        if (gone) on.since = t;
        // the spot settles on the middle of where the eyes have been
        if (target.spot) { on.seen = Math.min(on.seen + 1, 24); on.x += (x - on.x) / on.seen; on.y += (y - on.y) / on.seen; }
      }
      if (on.spent) return { progress: 0, fire: false, x: on.x, y: on.y };
      const need = hold * (target.factor ?? 1); const held = t - on.since;
      if (held >= need) {
        if (target.repeat) on.since = t - need * (1 - AGAIN);
        else { on.spent = true; done = { key: target.key, x: on.x, y: on.y }; }
        return { progress: 1, fire: true, x: on.x, y: on.y };
      }
      return { progress: Math.max(0, (held / need - SHOW_AFTER) / (1 - SHOW_AFTER)), fire: false, x: on.x, y: on.y };
    },
  };
}

// How loud each sound of the street is, from what is going on: traffic by the cars in sight, birds by day, a magpie at
// dawn, crickets and now and then a dog at night, wind, building work, a plane going over. Each is from 0 to 1. No sound
// and no browser here.
import { streetAt } from './daylight.js';

export const SOUNDS = ['traffic', 'birds', 'magpie', 'crickets', 'wind', 'hammer', 'plane', 'dog'];
export const QUIET = Object.fromEntries(SOUNDS.map((n) => [n, 0]));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/**
 * hour; pace (0 for Still, then 0.45, 1 and 1.9); vehicles: how many are in sight; working: workers in sight; plane: a
 * plane is in the sky; day: the look of the hour (daylight.js). On Still everything that moves is hushed.
 */
export function soundMix({ hour, pace, vehicles = 0, working = 0, plane = false, day }) {
  const going = pace > 0 ? Math.min(1.2, pace) : 0; const light = clamp(1 - day.lamps * 1.4); const s = streetAt(hour);
  return {
    traffic: clamp(vehicles / 9) * going * (0.35 + 0.65 * clamp(s.traffic)),
    birds: light * clamp(s.birds) * Math.min(1, going),
    // (a magpie sings the morning in)
    magpie: clamp(1 - Math.abs(hour - 6.5) / 1.7) * Math.min(1, going),
    crickets: clamp((day.lamps - 0.25) / 0.55) * 0.85,
    wind: 0.25 + 0.2 * light,
    hammer: working > 0 ? Math.min(1, 0.5 + working / 3) * going : 0,
    plane: plane ? light * Math.min(1, going) : 0,
    dog: clamp((day.lamps - 0.85) * 6) * (hour >= 22 || hour < 4 ? 1 : 0.25),
  };
}

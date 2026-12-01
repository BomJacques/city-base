// Where the sun and the moon are at an hour. Both rise on the left, where the stand-ins are lit from in the morning,
// and set on the right. No drawing and no browser here.
import { wrapHour } from './daylight.js';

export const SUN = { rise: 5.6, set: 18.75 };
export const MOON = { rise: 17.6, set: 6.4 };
/** How far past its rising and setting a body is still followed, as a share of its way: it is then under the horizon,
 *  and comes up from behind the hills. */
const UNDER = 0.05;

/** { along: how far through its way (0 at rising, 1 at setting), up: its height, 1 at the highest, 0 on the horizon
 *  and below 0 under it }, or null while it is down. */
function arc({ rise, set }, hour) {
  const span = wrapHour(set - rise); let since = wrapHour(hour - rise); if (since > 12 + span / 2) since -= 24;
  const along = since / span;
  return along < -UNDER || along > 1 + UNDER ? null : { along, up: Math.sin(Math.PI * along) };
}
export const sunAt = (hour) => arc(SUN, hour);
export const moonAt = (hour) => arc(MOON, hour);
/** How much of the colour of rising and setting is about: all of it with the sun on the horizon, none once it is well
 *  up or well down. */
export const sunWarmth = (sun) => (sun ? Math.max(0, Math.min(1, 1 - sun.up / 0.5)) * Math.max(0, Math.min(1, 1 + sun.up / 0.2)) : 0);

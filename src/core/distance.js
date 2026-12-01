// What lies far behind the district, and where it shows. It changes as you travel: each scene stands behind its own
// stretch of the street and slides past much more slowly than the buildings. No drawing and no browser here.
import { WIDTH } from './city.js';

/** at: the bay of the street it stands behind; w, h: its size in distance units; sink: how far its foot goes below the
 *  horizon. In order from one end of the street to the other. */
export const SCENES = [
  { id: 'mountains', name: 'Glass House Mountains', at: 5, w: 22, h: 8, sink: 0.6 },
  { id: 'masts', name: 'Hills with television masts', at: 23, w: 20, h: 7, sink: 0.6 },
  { id: 'bridge', name: 'River and bridge', at: 43, w: 22, h: 6, sink: 1.2 },
  { id: 'islands', name: 'Islands on the bay', at: 59, w: 18, h: 3.2, sink: 1.2 },
  { id: 'refinery', name: 'Refinery', at: 74, w: 16, h: 6, sink: 0.8 },
  { id: 'towers', name: 'Office towers', at: 91, w: 18, h: 9, sink: 0.6 },
];
/** The low blue range that runs the whole way along, behind everything else. */
export const RIDGE = { w: 24, h: 3.4, sink: 0.4 };
/** Suburbs on the low country between the horizon and the street: houses and trees, nearer than the scenes. */
export const SUBURB = { w: 20, h: 2.4 };

/** Screen units to a unit of distance: follows the zoom, within limits, so that near and far views both have scenery. */
export const farScale = (cam, view) => Math.max(view.w / 62, Math.min(view.w / 30, cam.zoom * 0.5));

/**
 * The height of the horizon on the screen. streetY: where the street is. A few floors above the street while it can be
 * seen; looking up the towers, it sinks much more slowly than the street does.
 */
export function horizon(cam, view, streetY) {
  const above = Math.max(28, Math.min(view.h * 0.12, cam.zoom * 1.8));
  return streetY <= view.h ? streetY - above : view.h - above + (streetY - view.h) * 0.22;
}

/** Each scene's rectangle on the screen, those in sight only: [{ id, x, y, w, h }] with y at the top. */
export function inSight(cam, view, streetY) {
  const s = farScale(cam, view); const base = horizon(cam, view, streetY);
  return SCENES.map((q) => ({ id: q.id, x: view.w / 2 + (q.at - cam.x) * s - (q.w * s) / 2, y: base + (q.sink - q.h) * s, w: q.w * s, h: q.h * s }))
    .filter((r) => r.x < view.w && r.x + r.w > 0 && r.y < view.h && r.y + r.h > 0);
}
/** The scene behind a bay of the street. */
export const sceneAt = (x) => SCENES.reduce((best, q) => (Math.abs(q.at - x) < Math.abs(best.at - x) ? q : best), SCENES[0]);
export const inDistrict = (q) => q.at >= 0 && q.at <= WIDTH;

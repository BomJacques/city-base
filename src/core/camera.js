// Where we are looking. x, y is the point of the city (in blocks, y upwards) at the middle of the screen; zoom is screen
// units per block. view is the size of the screen area: { w, h }.
import { WIDTH, HEIGHT } from './city.js';

export const GROUND_DEPTH = 2; // the most that can be seen below the street: both lanes of the road
/** How far below the street a view this many blocks high can see. A very close one keeps its room for the buildings. */
export const groundDepth = (tall) => Math.max(1.5, Math.min(GROUND_DEPTH, 1.5 + (tall - 4.4) * 0.85));
const MARGIN = 3;

export const zoomLimits = (view) => ({ min: Math.max(3.5, view.w / (WIDTH + MARGIN * 2)), max: Math.max(120, Math.min(view.w / 3.2, view.h / 3.2)) });

/** Keeps the view over the district: the street never rises more than needed above the bottom of the screen. */
export function clampCamera(cam, view) {
  const { min, max } = zoomLimits(view);
  const zoom = Math.max(min, Math.min(max, cam.zoom));
  const half = view.w / zoom / 2; const tall = view.h / zoom / 2;
  const x = half * 2 >= WIDTH + MARGIN * 2 ? WIDTH / 2 : Math.max(-MARGIN + half, Math.min(WIDTH + MARGIN - half, cam.x));
  const low = -groundDepth(tall * 2) + tall; const high = HEIGHT + 3 - tall;
  const y = high <= low ? low : Math.max(low, Math.min(high, cam.y));
  return { x, y, zoom };
}

export const toScreen = (cam, view, x, y) => ({ x: view.w / 2 + (x - cam.x) * cam.zoom, y: view.h / 2 - (y - cam.y) * cam.zoom });
export const toWorld = (cam, view, sx, sy) => ({ x: cam.x + (sx - view.w / 2) / cam.zoom, y: cam.y - (sy - view.h / 2) / cam.zoom });

/** The four views. across and high: about how many bays and floors each shows; City takes in the whole district. */
export const LEVELS = [
  { id: 'street', name: 'Street', across: 4.5, high: 5 },
  { id: 'floors', name: 'Floors', across: 10, high: 10 },
  { id: 'roofs', name: 'Roofs', across: 10, high: 10 },
  { id: 'city', name: 'City' },
];
export function levelZoom(id, view) {
  const { min, max } = zoomLimits(view); const q = LEVELS.find((l) => l.id === id);
  return q.across ? Math.max(min, Math.min(max, view.w / q.across, view.h / q.high)) : min;
}
/** The camera for a view, from where the camera is now. skyline: how high the roofs in sight reach (for Roofs, which
 *  is framed on them; the others have the street near the bottom). */
export function levelCamera(id, cam, view, skyline = 0, focus = null) {
  // (with something being worked on, Street is as close as takes in the whole of it, and every view but the whole city is centred on it)
  const zoom = focus && id === 'street' ? Math.min(levelZoom(id, view), view.w / (focus.w + 1.4)) : levelZoom(id, view); const tall = view.h / zoom;
  const ground = -groundDepth(tall) + tall / 2;
  const y = id === 'roofs' ? Math.max(ground, skyline - tall * 0.12) : ground;
  if (focus && id !== 'city') return clampCamera({ x: focus.x, y: focus.y + 0.7, zoom }, view);
  return clampCamera({ x: id === 'city' ? WIDTH / 2 : cam.x, y, zoom }, view);
}
/** Which of the views a camera is nearest to. */
export function levelAt(cam, view) {
  const between = (a, b) => Math.sqrt(levelZoom(a, view) * levelZoom(b, view));
  if (cam.zoom <= between('floors', 'city')) return 'city';
  if (cam.zoom > between('street', 'floors') * 1.001) return 'street';
  return cam.y - view.h / cam.zoom / 2 < 0.2 ? 'floors' : 'roofs';
}

/** Zooms so that the point under (sx, sy) stays there. */
export function zoomAt(cam, view, sx, sy, factor) {
  const { min, max } = zoomLimits(view);
  const zoom = Math.max(min, Math.min(max, cam.zoom * factor));
  const at = toWorld(cam, view, sx, sy);
  return clampCamera({ zoom, x: at.x - (sx - view.w / 2) / zoom, y: at.y + (sy - view.h / 2) / zoom }, view);
}

/** The opening view: about seven bays across, with the street near the bottom. */
export function startCamera(view) {
  const zoom = Math.max(62, view.w / 7);
  return clampCamera({ x: WIDTH / 2, y: -groundDepth(view.h / zoom) + view.h / zoom / 2, zoom }, view);
}

/** A view that takes in everything built, with some sky round it. */
export function fitCamera(cells, view) {
  if (!cells.length) return startCamera(view);
  const x0 = Math.min(...cells.map((c) => c.x)) - 1; const x1 = Math.max(...cells.map((c) => c.x)) + 2; const top = Math.max(...cells.map((c) => c.y)) + 3;
  const zoom = Math.min(view.w / (x1 - x0), view.h / (top + GROUND_DEPTH), view.w / 5);
  const { min } = zoomLimits(view); const z = Math.max(min, zoom);
  return clampCamera({ x: (x0 + x1) / 2, y: -groundDepth(view.h / z) + view.h / z / 2, zoom: z }, view);
}

// ---- keeping what is being worked on in view ----
/** A box { x0, x1, y0, y1 } of the street (blocks, y up from the ground) as the camera sees it. */
export const boxCentre = (b) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, w: b.x1 - b.x0, h: b.y1 - b.y0 });
/** The view that takes in the whole of a box, its ground and a little air round it, as close as that allows: for a house
 *  and its yard and additions, when the game opens. */
export function frameBox(b, view) {
  const c = boxCentre(b); const { min, max } = zoomLimits(view);
  const zoom = Math.max(min, Math.min(max, view.w / 4.2, view.w / (c.w + 1.6), view.h / (c.h + 2.6)));
  return clampCamera({ x: c.x, y: c.y + 0.7, zoom }, view);
}
/** The camera that keeps a box in sight with some room at its edges, moving as little as it can (zooming out only if it
 *  no longer fits); null if it is in sight already. */
export function followBox(cam, view, b) {
  const need = Math.max((b.x1 - b.x0 + 0.4) / ((view.w / cam.zoom) * 0.84), (b.y1 - b.y0 + 0.4) / ((view.h / cam.zoom) * 0.84));
  const zoom = need > 1 ? cam.zoom / need : cam.zoom; const w = view.w / zoom; const h = view.h / zoom; const mx = w * 0.08; const my = h * 0.08;
  let { x, y } = cam;
  if (b.x0 < x - w / 2 + mx) x = b.x0 - mx + w / 2; else if (b.x1 > x + w / 2 - mx) x = b.x1 + mx - w / 2;
  if (b.y1 > y + h / 2 - my) y = b.y1 + my - h / 2; else if (b.y0 < y - h / 2 + my) y = b.y0 - my + h / 2;
  const next = clampCamera({ x, y, zoom }, view);
  return Math.abs(next.x - cam.x) < 1e-6 && Math.abs(next.y - cam.y) < 1e-6 && Math.abs(next.zoom - cam.zoom) < 1e-6 ? null : next;
}
/** Zooms towards a box: the box ends up in the middle of the screen (a little low, so that its sky is not wasted) at the new zoom. */
export function zoomToward(cam, view, b, factor) {
  const { min, max } = zoomLimits(view); const zoom = Math.max(min, Math.min(max, cam.zoom * factor)); const c = boxCentre(b);
  return clampCamera({ x: c.x, y: c.y + 0.06 * (view.h / zoom), zoom }, view);
}

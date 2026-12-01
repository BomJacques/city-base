// Draws side streets, flat: a straight road going up from its mouth, row by row, a step narrower each time, with its
// footpaths. Where it goes comes from core/sidestreet.js.
import { SIDE, stepOf } from '../core/sidestreet.js';
import { rgb } from './gl.js';

const PATH = '#c2b59b'; const KERB = '#9d968a'; const ROAD = '#4b4957'; const DASH = '#d9cf9e';

export function createSides() {
  let r; let X; let Y;
  function flat(colour, x0, y0, x1, y1) {
    const p = r.places.white; r.quad(X(x0), Y(y1), X(x1), Y(y1), X(x1), Y(y0), X(x0), Y(y0), p.u0, p.v0, p.u1, p.v1, rgb(colour));
  }
  const strip = (x, y0, y1, size = 1) => {
    const half = (SIDE.road / 2) * size;
    flat(KERB, x - half - 0.08 * size, y0, x + half + 0.08 * size, y1);
    flat(ROAD, x - half, y0, x + half, y1);
    for (let y = y0 + 0.08 * size; y < y1 - 0.05 * size; y += 0.42 * size) flat(DASH, x - 0.035 * size, y, x + 0.035 * size, Math.min(y1, y + 0.22 * size));
  };
  return {
    /** tools: the renderer and the way to place things on what is being drawn now. */
    begin(tools) { ({ r, X, Y } = tools); },
    /** With a row behind the front, over its hillside and before its buildings. Placed by the front street's view. */
    step(list, layer) {
      const { y0, y1, size } = stepOf(layer);
      for (const t of list) { flat(PATH, t.x - (SIDE.wide / 2) * size, y0, t.x + (SIDE.wide / 2) * size, y1); strip(t.x, y0, y1, size); }
    },
    /** Where it meets the front street: road in place of footpath. */
    mouth(list) { for (const t of list) strip(t.x, -0.57, 0); },
  };
}

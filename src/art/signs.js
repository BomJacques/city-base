// Signs with your own lettering. Each is painted once and kept on the graphics chip while it is in use.
import { PIECES } from '../core/pieces.js';
import { paintSign } from './standin.js';

const MOST = 120;

export function createSigns() {
  const held = new Map(); // oldest used first
  return {
    /** Draws a sign (piece) reading words over a rectangle of the screen. */
    draw(r, piece, words, x, y, w, h) {
      const k = `${piece}|${words}`; let tex = held.get(k);
      if (tex) held.delete(k);
      else {
        const c = document.createElement('canvas'); c.width = 640; c.height = Math.max(64, Math.round((640 * PIECES[piece].h) / PIECES[piece].w));
        const g = c.getContext('2d'); g.scale(c.width / PIECES[piece].w, c.height / PIECES[piece].h); paintSign(g, piece, words);
        tex = r.upload(c);
      }
      held.set(k, tex);
      if (held.size > MOST) { const [old, gone] = held.entries().next().value; held.delete(old); r.drop(gone); }
      r.picture(tex, x, y, w, h);
    },
    /** The graphics chip lost everything: start again. */
    reset() { held.clear(); },
  };
}

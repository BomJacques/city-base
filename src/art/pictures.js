// The pieces too big for the sheet (whole houses and their like: marked own in core/pieces.js). Each is painted by
// itself when first seen, about as sharp as it is being looked at, and kept on the graphics chip. A wall painted in
// greys is coloured as it is drawn, so one picture serves every colour.
import { PIECES } from '../core/pieces.js';
import { unpackLook } from '../core/adds.js';
import { paintPiece } from './standin.js';

/** Pixels to a block that pictures are painted at. */
export const SIZES = [64, 128, 256, 384];
const MOST = 16e6; // pixels held before the longest unseen are let go
const AT_ONCE = 2; // new sizes painted in one frame, once there is something to show meanwhile
/** The size to paint at for a piece seen at so many pixels to a block. */
export const sizeFor = (seen) => SIZES.find((s) => s >= seen * 0.85) ?? SIZES.at(-1);

export function createPictures() {
  const kept = new Map(); let held = 0; let frame = 0; let made = 0; let waiting = false;

  function paint(r, name, lit, size, wide, mess = 0) {
    const p = PIECES[name]; const w = wide ?? p.w; const c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w * size)); c.height = Math.max(4, Math.round(p.h * size));
    const o = c.getContext('2d'); o.scale(c.width / w, c.height / p.h); paintPiece(o, name, lit, wide || mess ? { ...(wide ? { wide } : {}), ...unpackLook(mess) } : null);
    const one = { tex: r.upload(c), px: c.width * c.height, used: frame }; held += one.px; c.width = 0; c.height = 0;
    return one;
  }
  /** Lets go of whatever has gone longest unseen, never anything of this frame's. */
  function trim(r) {
    while (held > MOST) {
      let oldest = null;
      for (const [k, q] of kept) if (q.used < frame && (!oldest || q.used < oldest[1].used)) oldest = [k, q];
      if (!oldest) return;
      r.drop(oldest[1].tex); held -= oldest[1].px; kept.delete(oldest[0]);
    }
  }
  /** The picture of a piece for a size on screen: painted now if there is nothing at all to show for it, or a few a
   *  frame otherwise, with the nearest size standing in. */
  function get(r, name, lit, seen, wide, mess = 0) {
    const base = `${name}|${lit ? 1 : 0}|${wide ? Math.round(wide * 50) : ''}|${mess}|`; const size = sizeFor(seen); let q = kept.get(base + size);
    if (!q) {
      const other = SIZES.map((s) => [s, kept.get(base + s)]).filter(([, v]) => v).sort(([a], [b]) => Math.abs(a - size) - Math.abs(b - size))[0]?.[1];
      if (other && made >= AT_ONCE) { waiting = true; q = other; } else { made++; q = paint(r, name, lit, size, wide, mess); kept.set(base + size, q); }
    }
    q.used = frame; return q.tex;
  }

  return {
    /** Before a frame. */
    begin() { frame++; made = 0; waiting = false; },
    /** After it: true if a sharper picture is still to come, so another frame is wanted. */
    end(r) { trim(r); return waiting; },
    /** Draws a piece over a rectangle of the screen. seen: device pixels to a block. */
    draw(r, name, x, y, w, h, seen, tint, alpha = 1, flip = false, wide = null, mess = 0) { r.picture(get(r, name, false, seen, wide, mess), x, y, w, h, tint, alpha, flip); },
    /** Adds the light that comes out of a piece's glass. */
    glow(r, name, x, y, w, h, seen, tint, strength, flip = false, wide = null, mess = 0) { if (strength > 0.01) r.pictureGlow(get(r, name, true, seen, wide, mess), x, y, w, h, tint, strength, flip); },
    /** The graphics chip has been taken away and given back: its pictures went with it. */
    reset() { kept.clear(); held = 0; },
    get count() { return kept.size; },
    get pixels() { return held; },
  };
}

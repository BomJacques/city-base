// Puts every piece on one picture for the graphics chip, and says where each one is.
import { PIECES, LIT } from '../core/pieces.js';
import { paintPiece } from './standin.js';

const MARGIN = 10; // clear space round each piece, so that neighbours do not bleed in when drawn small

/** Paints a piece on its own sheet, and finds how much of it is not empty (repeating pieces are kept whole). */
function paintAlone(name, p, res) {
  const w = Math.max(4, Math.round(p.w * res * (p.scale ?? 1))); const h = Math.max(4, Math.round(p.h * res * (p.scale ?? 1)));
  const one = document.createElement('canvas'); one.width = w; one.height = h;
  const o = one.getContext('2d', { willReadFrequently: !p.tile }); o.scale(w / p.w, h / p.h); paintPiece(o, p.lit ?? name, !!p.lit);
  let box = { x0: 0, y0: 0, x1: w, y1: h };
  if (!p.tile && name !== 'cloud' && name !== 'dust') {
    const px = o.getImageData(0, 0, w, h).data; let x0 = w; let y0 = h; let x1 = 0; let y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1; }
    if (x1 > x0) box = { x0: Math.max(0, x0 - 1), y0: Math.max(0, y0 - 1), x1: Math.min(w, x1 + 1), y1: Math.min(h, y1 + 1) };
  }
  return { name, p, one, full: { w, h }, box, w: box.x1 - box.x0, h: box.y1 - box.y0 };
}

/** Orders to try the pieces in: no one of them packs every set best. */
const ORDERS = [(a, b) => b.h - a.h || b.w - a.w, (a, b) => b.w * b.h - a.w * a.h, (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h, (a, b) => b.w - a.w || b.h - a.h];

/** Fits the pieces on the sheet, tallest first, each as low as it will go against the outline of those already there
 *  (a "skyline" packer). Gives each a place; false if they do not fit. */
export function arrange(list, size, order = ORDERS[0]) {
  list.sort((a, b) => order(a, b) || a.name.localeCompare(b.name));
  const line = [{ x: 0, y: 0, w: size }]; // how high each stretch across the sheet is filled
  for (const q of list) {
    // (soft pieces, such as the night's lights, need less room round them)
    const clear = q.p?.margin ?? MARGIN; const w = q.w + clear * 2; const h = q.h + clear * 2; let best = null;
    for (let i = 0; i < line.length && line[i].x + w <= size; i++) {
      let y = 0; for (let j = i; j < line.length && line[j].x < line[i].x + w; j++) y = Math.max(y, line[j].y);
      if (y + h <= size && (!best || y < best.y)) best = { i, x: line[i].x, y };
    }
    if (!best) return false;
    q.x = best.x + clear; q.y = best.y + clear;
    const end = best.x + w; let j = best.i; while (j < line.length && line[j].x < end) j++;
    const last = line[j - 1]; const rest = last.x + last.w > end ? [{ x: end, y: last.y, w: last.x + last.w - end }] : [];
    line.splice(best.i, j - best.i, { x: best.x, y: best.y + h, w }, ...rest);
  }
  return true;
}

/** { canvas, res (pixels per block), places: { name: { u0, v0, u1, v1, and l, r, t, b: the part of the piece drawn } } }
 *  Things that move are kept on a second, smaller sheet of their own: buildMoving. */
export const buildAtlas = (maxSize = 4096) => sheetOf(Math.min(4096, maxSize), false);
export const buildMoving = (maxSize = 4096) => sheetOf(Math.min(2048, maxSize), true);
function sheetOf(size, moving) {
  let res = 384; let list;
  for (;;) {
    const night = moving ? [] : LIT.map((name) => [`lit-${name}`, { w: PIECES[name].w, h: PIECES[name].h, scale: 0.2, lit: name, margin: 4 }]);
    list = [...Object.entries(PIECES).filter(([, p]) => !!p.move === moving), ...night].map(([name, p]) => paintAlone(name, p, res));
    if (ORDERS.some((order) => arrange(list, size, order)) || res <= 64) break;
    for (const q of list) { q.one.width = 0; q.one.height = 0; }
    res -= 32;
  }
  const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
  const c = canvas.getContext('2d');
  const places = {};
  for (const q of list) {
    const { x, y, w, h, p, one, box, full } = q;
    c.drawImage(one, box.x0, box.y0, w, h, x, y, w, h);
    // a repeating piece carries its far edge into the margin, so that copies meet without a seam
    if (p.tile?.includes('x')) { const m = Math.min(MARGIN, w); c.drawImage(one, w - m, 0, m, h, x - m, y, m, h); c.drawImage(one, 0, 0, m, h, x + w, y, m, h); }
    if (p.tile?.includes('y')) {
      const m = Math.min(MARGIN, h); const side = p.tile.includes('x') ? Math.min(MARGIN, w) : 0;
      c.drawImage(canvas, x - side, y + h - m, w + side * 2, m, x - side, y - m, w + side * 2, m); c.drawImage(canvas, x - side, y, w + side * 2, m, x - side, y + h, w + side * 2, m);
    }
    places[q.name] = { u0: x / size, v0: y / size, u1: (x + w) / size, v1: (y + h) / size, l: box.x0 / full.w, r: box.x1 / full.w, t: box.y0 / full.h, b: box.y1 / full.h };
    one.width = 0; one.height = 0;
  }
  // flat colour is taken from the very middle of the white piece
  const white = places.white;
  if (white) { const u = (white.u0 + white.u1) / 2; const v = (white.v0 + white.v1) / 2; places.white = { u0: u, v0: v, u1: u, v1: v, l: 0, r: 1, t: 0, b: 1 }; }
  return { canvas, res, places };
}

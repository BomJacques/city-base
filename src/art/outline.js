// The outline of a lot as it is drawn: how high its roof and walls stand at each point along it, found by painting it
// once and reading the picture. Flames rest on this, so they follow the roof and stay inside the walls (see render/moving.js).
import { PIECES } from '../core/pieces.js';
import { paintPiece } from './standin.js';

const PX = 20; const cache = new Map();

/** { at(u): height in blocks above the ground at u (0 to 1 along the lot), 0 where nothing stands } for a lot kind. */
export function outlineOf(kind) {
  let made = cache.get(kind); if (made) return made;
  const p = PIECES[kind]; const W = Math.max(4, Math.round(p.w * PX)); const H = Math.max(4, Math.round(p.h * PX));
  const tops = new Float32Array(W);
  try {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.scale(W / p.w, H / p.h);
    const look = { mess: 0, grass: 0, variant: 0 };
    paintPiece(ctx, kind, false, look); paintPiece(ctx, `${kind}-trim`, false, look);
    const px = ctx.getImageData(0, 0, W, H).data;
    for (let x = 0; x < W; x++) { let y = 0; while (y < H && px[(y * W + x) * 4 + 3] < 110) y++; tops[x] = ((H - y) / H) * p.h; }
    c.width = 0; c.height = 0;
  } catch { tops.fill(p.h * 0.6); }
  // (an aerial or a chimney is thin: the middle of a few neighbours leaves it out)
  const calm = new Float32Array(W); const reach = Math.max(2, Math.round(W / 40));
  for (let x = 0; x < W; x++) { const near = []; for (let k = -reach; k <= reach; k++) near.push(tops[Math.min(W - 1, Math.max(0, x + k))]); near.sort((a, b) => a - b); calm[x] = near[Math.floor(near.length / 2)]; }
  made = { w: p.w, h: p.h, at: (u) => calm[Math.min(W - 1, Math.max(0, Math.floor(u * W)))] };
  cache.set(kind, made); return made;
}

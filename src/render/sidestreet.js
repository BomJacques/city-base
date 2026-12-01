// Draws side streets in perspective: the road climbing away, and the sides of buildings made of the same pieces as
// their fronts, laid on slant. Where it all is comes from core/sidestreet.js.
import { PIECES, LIT } from '../core/pieces.js';
import { SIDE, span, scaleAt, hazeAt, project } from '../core/sidestreet.js';
import { litShare } from '../core/daylight.js';
import { unit, pick } from '../core/random.js';
import { rgb } from './gl.js';

const GLAZED = new Set(LIT);
const WINDOWS = { brick: ['win-sash', 'win-arch', 'win-sash'], flats: ['win-louvre', 'win-slider', 'win-awning'], office: ['win-ribbon', 'win-grid', 'win-ribbon'] };
const GROUND = { brick: ['gnd-door', 'gnd-shop', 'gnd-shop-split'], flats: ['gnd-flat-window', 'gnd-flat-door', 'gnd-flat-window'], office: ['gnd-office-stone', 'gnd-office-door', 'gnd-office-stone'] };
const WARM = { r: 255, g: 205, b: 130 };
const PATH = '#c2b59b'; const KERB = '#9d968a'; const ROAD = '#4b4957'; const DASH = '#d9cf9e';
const BAYS = 2; // how many windows long a side is

export function createSides() {
  let r; let cam; let view; let day; let air; let homes = 0; let offices = 0;
  const at = (x, y, d) => project(cam, view, x, y, d);
  const hazed = (d, solid) => r.air(air, hazeAt(d), solid);
  /** A flat colour over four points: far left, far right, near right, near left. */
  function flat(colour, a, b, c, e) { const p = r.places.white; r.quad(a[0], a[1], b[0], b[1], c[0], c[1], e[0], e[1], p.u0, p.v0, p.u1, p.v1, rgb(colour)); }

  /** A piece laid on a face: pos(u, v) says where a spot of the face shows, u in bays along it and v in floors. The
   *  piece covers bay u and stands on floor v, in strips so that it narrows properly. */
  function lay(piece, pos, u, v, tint, glow = 0) {
    const p = r.places[piece]; if (!p) return;
    const { w, h } = PIECES[piece.startsWith('lit-') ? piece.slice(4) : piece]; const strips = 3;
    const low = v + h * (1 - p.b); const high = v + h * (1 - p.t);
    for (let k = 0; k < strips; k++) {
      const f0 = k / strips; const f1 = (k + 1) / strips; const a = u + w * (p.l + (p.r - p.l) * f0); const b = u + w * (p.l + (p.r - p.l) * f1);
      const u0 = p.u0 + (p.u1 - p.u0) * f0; const u1 = p.u0 + (p.u1 - p.u0) * f1;
      const q = [pos(a, high), pos(b, high), pos(b, low), pos(a, low)];
      if (glow) r.glowQuad(q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1], u0, p.v0, u1, p.v1, WARM, glow);
      else r.quad(q[0][0], q[0][1], q[1][0], q[1][1], q[2][0], q[2][1], q[3][0], q[3][1], u0, p.v0, u1, p.v1, tint);
    }
  }
  const shades = new Map(); const shade = (hex, k) => { const key = `${hex}|${k}`; let c = shades.get(key); if (!c) { const q = rgb(hex); shades.set(key, c = { r: q.r * k, g: q.g * k, b: q.b * (k + 0.03) }); } return c; };

  /** One floor of a face, so many bays long: wall, glazing, and a ledge if nothing is above. */
  function storey(pos, bays, y, style, colour, top, k, seed) {
    const sunless = k < 1 ? { r: 255 * k, g: 255 * k, b: 255 * Math.min(1, k + 0.04) } : undefined;
    for (let i = 0; i < bays; i++) {
      lay(`wall-${style}`, pos, i, y, shade(colour, k));
      const list = y === 0 ? GROUND[style] : WINDOWS[style]; const piece = y === 0 ? pick(list, 'sideground', ...seed, i) : list[Math.floor(unit('sidewindow', ...seed) * list.length)];
      lay(piece, pos, i, y, sunless);
      if (day.lamps > 0.02 && GLAZED.has(piece)) {
        // windows come on one by one, as on the fronts; ground floors with the lamps
        const lit = y === 0 ? day.lamps : Math.max(0, Math.min(1, ((style === 'office' ? offices : homes) - unit('sidelit', ...seed, y, i)) * 14));
        if (lit > 0.01) lay(`lit-${piece}`, pos, i, y, undefined, lit * 0.78);
      }
      if (top) lay('slab', pos, i, y + 0.94, undefined);
    }
  }

  /** The face turned to the road, if we are on the side of it that sees it: x along the edge, from d0 to d1. */
  function sideFace(t, side, d0, d1, floors, solid) {
    const x = span(t)[side < 0 ? 0 : 1];
    if (side < 0 ? x >= cam.x : x <= cam.x) return;
    // (near to far runs the same way across the screen on both sides, so that nothing is lettered backwards)
    const pos = (u, v) => at(x, v, side < 0 ? d0 + ((d1 - d0) * u) / BAYS : d1 - ((d1 - d0) * u) / BAYS);
    hazed((d0 + d1) / 2, solid);
    for (const f of floors) storey(pos, BAYS, f.y, f.style, f.colour, f.top, 0.8, [t.id, side, Math.round(d0 * 10), f.y]);
  }
  /** The front of one of the game's own buildings further up the street. */
  function frontFace(t, lot, solid) {
    const edge = span(t)[lot.side < 0 ? 0 : 1]; const x = lot.side < 0 ? edge - lot.wide : edge;
    const pos = (u, v) => at(x + u, v, lot.d0);
    hazed(lot.d0, solid);
    for (let y = 0; y < lot.floors; y++) storey(pos, lot.wide, y, lot.style, lot.colour, y === lot.floors - 1, 1, [t.id, lot.side, Math.round(lot.d0 * 10), 'front']);
  }
  /** One of the game's own buildings: its side, then its front. */
  function whole(t, lot, solid) {
    const floors = Array.from({ length: lot.floors }, (_, y) => ({ y, style: lot.style, colour: lot.colour, top: y === lot.floors - 1 }));
    sideFace(t, lot.side, lot.d0, lot.d1, floors, solid); frontFace(t, lot, solid);
  }
  function tree(t, q, solid) {
    const x = q.side ? span(t)[q.side < 0 ? 0 : 1] + q.side * 0.55 : t.x + q.x; const { w, h } = PIECES[q.kind]; const p = r.places[q.kind];
    const [x0, y0] = at(x - w / 2 + w * p.l, h * (1 - p.t), q.d); const [x1, y1] = at(x - w / 2 + w * p.r, h * (1 - p.b), q.d);
    hazed(q.d, solid); r.quad(x0, y0, x1, y0, x1, y1, x0, y1, p.u0, p.v0, p.u1, p.v1);
  }
  /** The road, its footpaths and its dashes from one depth to another, in short lengths. */
  function road(t, from, to, solid) {
    const [x0, x1] = span(t); const half = SIDE.road / 2;
    for (let a = to - 0.5; a > from - 0.5; a -= 0.5) {
      const d0 = Math.max(from, a); const d1 = Math.min(to, a + 0.5); if (d1 - d0 < 0.01) continue;
      hazed((d0 + d1) / 2, solid);
      const strip = (colour, l, rr, e0 = d0, e1 = d1) => flat(colour, at(l, 0, e1), at(rr, 0, e1), at(rr, 0, e0), at(l, 0, e0));
      strip(PATH, x0, x1);
      strip(KERB, t.x - half - 0.08, t.x + half + 0.08);
      strip(ROAD, t.x - half, t.x + half);
      for (let e = Math.ceil(d0 / 0.5) * 0.5; e < d1; e += 0.5) strip(DASH, t.x - 0.04, t.x + 0.04, e + 0.06, Math.min(d1, e + 0.28));
    }
  }

  return {
    /** Before a frame. list: [{ t, lots }]; air_: the haze's colour. */
    begin(tools, list, air_, hour) { ({ r, cam, view, day } = tools); this.list = list; air = air_; homes = litShare(false, hour); offices = litShare(true, hour); },
    /** Past the last row: the road to the crest and the game's own buildings, furthest first. */
    beyond(solid = 1) {
      for (const { t, lots } of this.list) {
        road(t, 4, SIDE.depth, solid);
        for (const q of lots.trees.filter((o) => o.side === 0)) tree(t, q, solid);
        // (those too small to be seen are left out)
        for (const lot of lots.far) if (scaleAt(lot.d0) * cam.zoom >= 3) whole(t, lot, solid);
      }
    },
    /** Beside a row: the sides of what is built there (and a tree where nothing is). */
    beside(layer, solid = 1) {
      for (const { t, lots } of this.list) {
        for (const q of lots.trees) if (q.side && Math.floor(q.d) === layer) tree(t, q, solid);
        for (const q of lots.near) if (q.d0 === layer) sideFace(t, q.side, q.d0, q.d1, q.floors, solid);
        for (const lot of lots.fill) if (lot.d0 === layer) whole(t, lot, solid);
      }
    },
    /** The road from a row to the one behind it, up that row's step of hillside. */
    climb(layer, solid = 1) { if (layer < 4) for (const { t } of this.list) road(t, layer, layer + 1, solid); },
    /** Where it meets the front street: road in place of footpath. */
    mouth() {
      hazed(0, 1);
      for (const { t } of this.list) {
        const half = SIDE.road / 2; const p = (x, y) => at(x, y, 0);
        flat(ROAD, p(t.x - half, 0), p(t.x + half, 0), p(t.x + half + 0.22, -0.57), p(t.x - half - 0.22, -0.57));
      }
    },
  };
}

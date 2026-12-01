// The lights that come on after dark, added over the darkened street as each piece is drawn: windows, shop fronts,
// signs and lamps. When and how many comes from core/daylight.js; this only places the light.
import { LIT } from '../core/pieces.js';
import { litShare } from '../core/daylight.js';
import { lotOfTrim } from '../core/lots.js';
import { FRONTS, STYLES } from '../core/styles.js';
import { unit } from '../core/random.js';

const GLAZED = new Set(LIT);
const SHOPS = new Set([...FRONTS, ...STYLES.brick.shops, 'gnd-corner-door']);
const BETWEEN = /^(sky|bridge|over)-/;
const WARM = [{ r: 255, g: 190, b: 105 }, { r: 255, g: 214, b: 142 }, { r: 255, g: 170, b: 92 }, { r: 255, g: 230, b: 180 }];
const SET = { r: 130, g: 180, b: 255 }; // a television
const LAMP = { r: 255, g: 192, b: 110 }; const SIGN = { r: 255, g: 240, b: 215 }; const RED = { r: 255, g: 70, b: 50 };
/** Where each lamp's light is in its piece (from the left and from the top, as shares of it) and how far it spreads. */
const LAMPS = { 'street-lamp': [0.72, 0.075, 1.5], 'lamp-hang': [0.5, 0.74, 0.9], 'lamp-lantern': [0.5, 0.62, 0.75], 'fit-lamp': [0.5, 0.55, 0.55], 'alley-lamp': [0.5, 0.6, 0.65] };

/** Lots that keep hours of their own: when they open and shut, and where a roof of their own is lit from underneath
 *  (from the left and the ground, in blocks). */
const OPEN = { 'place-cornershop': [6.5, 20.5], 'place-servo': [6, 22, [1.07, 0.7]] };

export function createNight() {
  let r; let X; let Y; let z; let cellOf; let pictures; let day = null; let hour = 12; let homes = 0; let offices = 0; let t = 0;

  /** Adds a piece's own shape, in a colour of light, over a rectangle of the city. */
  function shine(name, x, y, w, h, tint, strength, flip = false) {
    const p = r.places[name]; if (!p || strength <= 0.01) return;
    const x0 = X(x + w * (flip ? 1 - p.r : p.l)); const x1 = X(x + w * (flip ? 1 - p.l : p.r)); const y0 = Y(y + h * (1 - p.t)); const y1 = Y(y + h * (1 - p.b));
    r.glow(x0, y0, x1, y1, flip ? p.u1 : p.u0, p.v0, flip ? p.u0 : p.u1, p.v1, tint, strength);
  }
  /** A round or oval glow about a point. */
  const halo = (x, y, w, h, tint, strength, name = 'glow') => shine(name, x - w / 2, y - h / 2, w, h, tint, strength);
  /** The windows of a house or small building: a shop's by its hours, a home's in its own turn, all together. */
  function lot(it, kind) {
    const open = OPEN[kind]; const shop = !!open && hour >= open[0] && hour < open[1];
    const u = (it.u ??= unit('lotlit', it.cell)); const a = shop ? day.lamps * 0.92 : Math.max(0, Math.min(1, (homes * 1.5 - u) * 14)) * 0.82;
    if (a > 0.01) pictures.glow(r, it.piece, X(it.x), Y(it.y + it.h), it.w * z, it.h * z, z * r.ratio, shop ? WARM[1] : WARM[Math.floor(unit('hue', it.cell) * 3)], a, it.flip);
    if (shop && open[2] && day.lamps > 0.02) { halo(it.x + open[2][0], it.y + open[2][1], 2.6, 1.5, SIGN, day.lamps * 0.3); halo(it.x + open[2][0], it.y - 0.12, 2.8, 0.7, WARM[1], day.lamps * 0.3); }
  }
  /** How lit one window is: each comes on and goes off in its own turn. */
  const window_ = (it, office) => Math.max(0, Math.min(1, ((office ? offices : homes) - (it.u ??= unit('lit', it.cell, it.piece))) * 14));

  return {
    /** Before a frame. cell(k): the block a piece belongs to, if it is a block's. */
    set(day_, hour_, time) { day = day_; hour = hour_; t = time; homes = litShare(false, hour); offices = litShare(true, hour); },
    begin(tools) { ({ r, X, Y, z, cell: cellOf, pictures } = tools); },
    get on() { return !!day && (day.lamps > 0.02 || homes > 0 || offices > 0); },
    /** Just after a piece is drawn: whatever light it gives. */
    item(it) {
      const p = it.piece; const lamps = day.lamps;
      const kind = lotOfTrim(p); if (kind) return lot(it, kind);
      if (GLAZED.has(p)) {
        if (SHOPS.has(p)) {
          // a shop that is open has its lights on, and spills them onto the footpath
          if (lamps <= 0.02) return;
          shine(`lit-${p}`, it.x, it.y, it.w, it.h, WARM[1], lamps * 0.92, it.flip);
          if (z > 14) halo(it.x + it.w / 2, it.y - 0.12, it.w * 1.7, 0.62, WARM[0], lamps * 0.3);
          return;
        }
        const block = cellOf(it.cell); const office = block?.style === 'office';
        const common = p === 'gnd-lobby' || p === 'gnd-office-door' || p === 'gnd-colonnade' || p === 'win-stair' || BETWEEN.test(p);
        const a = common ? lamps * 0.75 : window_(it, office);
        if (a <= 0) return;
        const u = (it.hue ??= unit('hue', it.cell, p));
        shine(`lit-${p}`, it.x, it.y, it.w, it.h, !office && !common && u > 0.93 ? SET : office ? WARM[3] : WARM[Math.floor(u * 3)], a * 0.82, it.flip);
        return;
      }
      if (lamps <= 0.02) return;
      const lamp = LAMPS[p];
      if (lamp) {
        const x = it.x + it.w * (it.flip ? 1 - lamp[0] : lamp[0]); const y = it.y + it.h * (1 - lamp[1]); const far = lamp[2];
        // (a wide faint bloom, a warmer middle and the bulb itself: all smooth)
        halo(x, y, far * 1.9, far * 1.9, LAMP, lamps * 0.16); halo(x, y, far, far, LAMP, lamps * 0.46); halo(x, y, 0.2, 0.2, SIGN, lamps * 0.9);
        // (a pool of light on the ground under a street lamp)
        if (p === 'street-lamp') halo(x, -0.18, 2.6, 0.8, LAMP, lamps * 0.4);
      } else if (p.startsWith('show-')) shine(p, it.x, it.y, it.w, it.h, LAMP, lamps * 0.5, it.flip);
      else if (p.startsWith('sign-') && !it.words) shine(p, it.x, it.y, it.w, it.h, SIGN, lamps * 0.3, it.flip);
      else if (p === 'roof-antenna' || p === 'top-mast') { if ((t + (it.u ??= unit('blink', it.cell))) % 2.4 < 1.2) halo(it.x + it.w / 2, it.y + it.h - 0.05, 0.4, 0.4, RED, lamps * 0.9); }
    },
    /** The windows of a drawn building: [{ name, x, y, w, h }]. */
    drawn(windows, b, project) {
      const office = b.family === 'sketch' ? b.style === 2 : b.style === 3;
      for (const [i, q] of windows.entries()) {
        if (!GLAZED.has(q.name)) continue;
        const a = SHOPS.has(q.name) ? day.lamps * 0.9 : Math.max(0, Math.min(1, ((office ? offices : homes) - unit('lit', b.id, i)) * 14)) * 0.82;
        if (a <= 0.01) continue;
        const p = r.places[`lit-${q.name}`]; const [x0, y0] = project(q.x + q.w * p.l, q.y + q.h * (1 - p.t)); const [x1, y1] = project(q.x + q.w * p.r, q.y + q.h * (1 - p.b));
        r.glow(x0, y0, x1, y1, p.u0, p.v0, p.u1, p.v1, office ? WARM[3] : WARM[Math.floor(unit('hue', b.id, i) * 3)], a);
      }
    },
  };
}

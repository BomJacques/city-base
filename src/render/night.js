// The lights that come on after dark, added over the darkened street as each piece is drawn: windows, shop fronts,
// signs, billboards, lamps and the small lights that flash. When and how many comes from core/daylight.js, colours and
// choices from core/nightlights.js; this places the light.
import { PIECES } from '../core/pieces.js';
import { LIT } from '../core/pieces.js';
import { litShare } from '../core/daylight.js';
import { lotOfTrim } from '../core/lots.js';
import { FRONTS, STYLES } from '../core/styles.js';
import { windowTone, shopTone, lampTone, tradeTone, signLight, blinkerOn, pulse, WARM_WHITE, RED } from '../core/nightlights.js';
import { unit } from '../core/random.js';

const GLAZED = new Set(LIT);
const SHOPS = new Set([...FRONTS, ...STYLES.brick.shops, 'gnd-corner-door']);
const BETWEEN = /^(sky|bridge|over)-/;
const tints = new WeakMap();
/** [r, g, b] as the renderer takes it. */
const C = (tone) => { let c = tints.get(tone); if (!c) tints.set(tone, c = { r: tone[0], g: tone[1], b: tone[2] }); return c; };
const LAMP = [255, 192, 110]; const SIGN = [255, 240, 215];
/** Where each lamp's light is in its piece (from the left and from the top, as shares of it), how far it spreads and
 *  its colour (a street lamp's is sodium or mercury). */
const LAMPS = { 'light-porch': [0.5, 0.62, 0.62, [255, 196, 120]], 'light-stake': [0.5, 0.2, 0.3, [255, 244, 210]], 'street-lamp': [0.72, 0.075, 1.5, null], 'lamp-hang': [0.5, 0.74, 0.9, LAMP], 'lamp-lantern': [0.5, 0.62, 0.75, [255, 112, 72]], 'fit-lamp': [0.5, 0.55, 0.55, [255, 214, 150]], 'alley-lamp': [0.5, 0.6, 0.65, [196, 255, 222]] };
/** The board of each kind of sign within its piece: from how far up to how far up, as shares from its foot. */
const BOARDS = { hoarding: [0.28, 0.98], advert: [0.02, 0.98], sign: [0.06, 0.9] };

/** Lots that keep hours of their own: when they open and shut, and where a roof of their own is lit from underneath
 *  (from the left and the ground, in blocks). */
const STRING = [[255, 90, 80], [255, 210, 80], [140, 230, 90], [90, 170, 255], [255, 120, 190]];
const OPEN = { 'place-cornershop': [6.5, 20.5], 'place-servo': [6, 22, [1.07, 0.7]] };

export function createNight() {
  let r; let X; let Y; let z; let cellOf; let pictures; let day = null; let hour = 12; let homes = 0; let offices = 0; let t = 0; let moving = true;

  /** Adds a piece's own shape, in a colour of light, over a rectangle of the city. */
  function shine(name, x, y, w, h, tone, strength, flip = false) {
    const p = r.places[name]; if (!p || strength <= 0.01) return;
    const x0 = X(x + w * (flip ? 1 - p.r : p.l)); const x1 = X(x + w * (flip ? 1 - p.l : p.r)); const y0 = Y(y + h * (1 - p.t)); const y1 = Y(y + h * (1 - p.b));
    r.glow(x0, y0, x1, y1, flip ? p.u1 : p.u0, p.v0, flip ? p.u0 : p.u1, p.v1, C(tone), strength);
  }
  /** A round or oval glow about a point. */
  const halo = (x, y, w, h, tone, strength) => shine('glow', x - w / 2, y - h / 2, w, h, tone, strength);
  /** A thin bright tube: never thinner than a pixel. */
  function tube(x, y, w, h, tone, strength) {
    const p = r.places.white; const x0 = X(x); const y0 = Y(y + h);
    r.glow(x0, y0, Math.max(x0 + 1, X(x + w)), Math.max(y0 + 1, Y(y)), p.u0, p.v0, p.u1, p.v1, C(tone), strength);
  }
  /** The windows of a house or small building: a shop's by its hours, a home's in its own turn, all together. */
  function lot(it, kind) {
    const open = OPEN[kind]; const shop = !!open && hour >= open[0] && hour < open[1];
    const u = (it.u ??= unit('lotlit', it.cell)); const a = shop ? day.lamps * 0.92 : Math.max(0, Math.min(1, (homes * 1.5 - u) * 14)) * 0.82;
    const hue = (it.hue ??= unit('hue', it.cell));
    // (in some homes the television is on: a cold blue light that flickers)
    const tv = !shop && unit('tv', it.cell) < 0.3; const flick = tv && moving ? 0.7 + 0.3 * Math.abs(Math.sin(t * 7 + unit('tvp', it.cell) * 6) * Math.sin(t * 1.9)) : 1;
    if (a > 0.01) pictures.glow(r, it.piece, X(it.x), Y(it.y + it.h), it.w * z, it.h * z, z * r.ratio, C(shop ? shopTone(hue) : tv ? [150, 190, 255] : windowTone(false, hue)), a * flick, it.flip, PIECES[it.piece]?.wide ? it.w : null, it.mess);
    if (shop && open[2] && day.lamps > 0.02) { halo(it.x + open[2][0], it.y + open[2][1], 2.6, 1.5, SIGN, day.lamps * 0.3); halo(it.x + open[2][0], it.y - 0.12, 2.8, 0.7, shopTone(hue), day.lamps * 0.35); }
  }
  /** How lit one window is: each comes on and goes off in its own turn. */
  const window_ = (it, office) => Math.max(0, Math.min(1, ((office ? offices : homes) - (it.u ??= unit('lit', it.cell, it.piece))) * 14));

  /** A sign or billboard, if it is one of those that are lit: by little lamps, a border of bulbs, neon or from inside. */
  function sign(it, lamps) {
    const s = it.light === undefined ? (it.light = signLight(it.piece, it.cell)) : it.light; if (!s) return;
    const [low, high] = BOARDS[it.piece.slice(0, it.piece.indexOf('-'))];
    const { x, y, w, h } = it; const mid = x + w / 2; const foot = y + h * low; const tall = h * (high - low); const top = foot + tall; const c = s.colour;
    // (your own words are not in the stand-in's shape, so only the light round them is added)
    const face = (strength) => (it.words ? halo(mid, foot + tall / 2, w * 1.15, tall * 1.4, c, strength * 0.5) : shine(it.piece, x, y, w, h, c, strength, it.flip));
    if (s.style === 'box') { face(lamps * 0.72); halo(mid, foot + tall / 2, w * 1.35, tall * 2.4, c, lamps * 0.14); return; }
    if (s.style === 'lamps') {
      // painted walls are lit from above, everything else from below
      const above = it.piece.startsWith('advert-'); const n = w > 1.3 ? 3 : 2; const at = above ? top : foot;
      face(lamps * 0.5);
      for (let i = 0; i < n; i++) {
        const lx = x + (w * (i + 0.5)) / n;
        halo(lx, at + (above ? -1 : 1) * tall * 0.3, (w / n) * 1.5, tall * 1.15, c, lamps * 0.34); halo(lx, at, 0.15, 0.15, c, lamps * 0.95);
      }
      return;
    }
    if (s.style === 'neon') {
      face(lamps * 0.4); halo(mid, foot + tall / 2, w * 1.5, tall * 2.2, c, lamps * 0.2);
      for (const edge of [foot, top]) { tube(x + 0.01, edge - 0.011, w - 0.02, 0.022, c, lamps * 0.95); halo(mid, edge, w * 1.15, 0.2, c, lamps * 0.5); }
      for (const edge of [x + 0.015, x + w - 0.015]) { tube(edge - 0.011, foot, 0.022, tall, c, lamps * 0.95); halo(edge, foot + tall / 2, 0.2, tall * 1.2, c, lamps * 0.5); }
      return;
    }
    // bulbs round the edge, swelling one after another, slowly
    face(lamps * 0.3);
    const across = Math.max(3, Math.round(w / 0.17)); const up = Math.max(1, Math.round(tall / 0.17));
    let i = 0;
    const bulb = (bx, by) => {
      const k = moving ? 0.5 + 0.5 * Math.cos(Math.PI * 2 * (t / 2.4 - (i % 3) / 3)) : 0.8; i++;
      halo(bx, by, 0.15, 0.15, c, lamps * (0.25 + 0.75 * k)); halo(bx, by, 0.055, 0.055, WARM_WHITE, lamps * k);
    };
    for (let a = 0; a <= across; a++) bulb(x + (w * a) / across, top);
    for (let b = 1; b < up; b++) bulb(x + w, top - (tall * b) / up);
    for (let a = across; a >= 0; a--) bulb(x + (w * a) / across, foot);
    for (let b = 1; b < up; b++) bulb(x, foot + (tall * b) / up);
  }

  /** Whatever steady light a piece gives. */
  function light(it) {
    const p = it.piece; const lamps = day.lamps;
    const kind = lotOfTrim(p); if (kind) return lot(it, kind);
    if (GLAZED.has(p)) {
      const block = cellOf(it.cell);
      if (SHOPS.has(p)) {
        // a shop that is open has its lights on, and spills them onto the footpath: one colour along the whole shop
        if (lamps <= 0.02) return;
        const tone = (it.tone ??= shopTone(unit('shoptone', block ? `${block.style}${block.wing}` : it.cell)));
        shine(`lit-${p}`, it.x, it.y, it.w, it.h, tone, lamps * 0.92, it.flip);
        if (z > 14) halo(it.x + it.w / 2, it.y - 0.12, it.w * 1.7, 0.62, tone, lamps * 0.36);
        return;
      }
      const office = !!STYLES[block?.style]?.office;
      const common = p === 'gnd-lobby' || p === 'gnd-office-door' || p === 'gnd-colonnade' || p === 'win-stair' || BETWEEN.test(p);
      const a = common ? lamps * 0.75 : window_(it, office);
      if (a <= 0) return;
      shine(`lit-${p}`, it.x, it.y, it.w, it.h, (it.tone ??= windowTone(office || common, unit('hue', it.cell, p))), a * 0.82, it.flip);
      return;
    }
    if (lamps <= 0.02) return;
    if (p === 'light-string') {
      // (fairy lights: coloured bulbs along each swag, twinkling)
      const n = Math.max(2, Math.round(it.w / 0.6)); const seg = it.w / n;
      for (let i = 0; i < n; i++) for (let k = 1; k < 6; k++) {
        const tt = k / 6; const bx = it.x + seg * i + seg * tt; const by = it.y + it.h * (1 - (0.01 + 0.095 * 4 * tt * (1 - tt) * 1.05 + 0.012) / 0.16);
        const c = STRING[(i * 5 + k) % STRING.length]; const tw = moving ? 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7 + k * 2.3) : 0.8;
        halo(bx, by, 0.16, 0.16, c, lamps * 0.5 * tw); halo(bx, by, 0.05, 0.05, c, lamps * tw);
      }
      return;
    }
    const lamp = LAMPS[p];
    if (lamp) {
      const x = it.x + it.w * (it.flip ? 1 - lamp[0] : lamp[0]); const y = it.y + it.h * (1 - lamp[1]); const far = lamp[2];
      const tone = lamp[3] ?? (it.tone ??= lampTone(unit('lamptone', it.cell, Math.round(it.x * 2))));
      // (a wide faint bloom, a warmer middle and the bulb itself: all smooth)
      halo(x, y, far * 1.9, far * 1.9, tone, lamps * 0.17); halo(x, y, far, far, tone, lamps * 0.48); halo(x, y, 0.2, 0.2, SIGN, lamps * 0.9);
      // (a pool of light on the ground under a street lamp)
      if (p === 'street-lamp') halo(x, -0.18, 2.6, 0.8, tone, lamps * 0.46);
    } else if (p.startsWith('show-')) shine(p, it.x, it.y, it.w, it.h, tradeTone(p), lamps * 0.5, it.flip);
    else if (p.startsWith('sign-') || p.startsWith('hoarding-') || p.startsWith('advert-')) {
      // (every shop sign catches a little light; some are lit up properly)
      if (p.startsWith('sign-') && !it.words) shine(p, it.x, it.y, it.w, it.h, SIGN, lamps * 0.16, it.flip);
      sign(it, lamps);
    } else if (p === 'roof-antenna' || p === 'top-mast') { if ((t + (it.u ??= unit('blink', it.cell))) % 2.4 < 1.2) halo(it.x + it.w / 2, it.y + it.h - 0.05, 0.4, 0.4, RED, lamps * 0.9); }
  }
  /** The small light that flashes slowly on a few things. */
  function flash(it) {
    const b = it.flash === undefined ? (it.flash = blinkerOn(it.piece, it.cell)) : it.flash; if (!b) return;
    const k = (moving ? pulse(b, t) : 0.6) * day.lamps; if (k <= 0.02) return;
    const x = it.x + it.w * (it.flip ? 1 - b.across : b.across); const y = it.y + it.h * b.up; const size = Math.max(0.24, 11 / z);
    halo(x, y, size * 2.2, size * 2.2, b.colour, k * 0.45); halo(x, y, size * 0.6, size * 0.6, b.colour, k);
  }

  return {
    /** Before a frame. moving: whether the street is on the move (held still, nothing flashes). */
    set(day_, hour_, time, moving_ = true) { day = day_; hour = hour_; t = time; moving = moving_; homes = litShare(false, hour); offices = litShare(true, hour); },
    /** cell(k): the block a piece belongs to, if it is a block's. */
    begin(tools) { ({ r, X, Y, z, cell: cellOf, pictures } = tools); },
    get on() { return !!day && (day.lamps > 0.02 || homes > 0 || offices > 0); },
    /** Just after a piece is drawn: whatever light it gives. */
    item(it) { light(it); if (day.lamps > 0.05) flash(it); },
    /** The windows of a drawn building: [{ name, x, y, w, h }]. */
    drawn(windows, b, project) {
      const office = b.family === 'sketch' ? b.style === 2 : b.style === 3;
      for (const [i, q] of windows.entries()) {
        if (!GLAZED.has(q.name)) continue;
        const shop = SHOPS.has(q.name);
        const a = shop ? day.lamps * 0.9 : Math.max(0, Math.min(1, ((office ? offices : homes) - unit('lit', b.id, i)) * 14)) * 0.82;
        if (a <= 0.01) continue;
        const p = r.places[`lit-${q.name}`]; const [x0, y0] = project(q.x + q.w * p.l, q.y + q.h * (1 - p.t)); const [x1, y1] = project(q.x + q.w * p.r, q.y + q.h * (1 - p.b));
        r.glow(x0, y0, x1, y1, p.u0, p.v0, p.u1, p.v1, C(shop ? shopTone(unit('shoptone', b.id)) : windowTone(office, unit('hue', b.id, i))), a);
      }
    },
  };
}

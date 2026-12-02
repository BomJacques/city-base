// Stand-in pictures of the distance: flat shapes in the blues of far things, paler the further off. Each is painted
// once and kept on the graphics chip. Shapes are in units of distance with the origin at the top left (y downwards).
// They suggest real places without copying any one of them; no names or brands.
import { SCENES, RIDGE, SUBURB, farScale, horizon, inSight } from '../core/distance.js';
import { unit } from '../core/random.js';

const SHARP = 44; // pixels to a unit

function pen(c) {
  const g = {
    c,
    rect(x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); },
    poly(points, fill) { c.fillStyle = fill; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); },
    /** A shape of straight and bent edges: ['M'|'L', x, y] or ['Q', cx, cy, x, y]. */
    shape(steps, fill) { c.fillStyle = fill; c.beginPath(); for (const [kind, ...v] of steps) { if (kind === 'M') c.moveTo(...v); else if (kind === 'L') c.lineTo(...v); else c.quadraticCurveTo(...v); } c.closePath(); c.fill(); },
    line(x0, y0, x1, y1, colour, width) { c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); },
    disc(x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); },
  };
  return g;
}
/** Low rounded country from one side to the other, fading out at both ends. */
function hills(g, name, w, h, top, rise, colour, ends = true) {
  const steps = [['M', 0, h], ['L', 0, ends ? h - 0.15 : top + rise / 2]]; const n = Math.round(w / 2.4);
  for (let i = 0; i < n; i++) {
    const a = (w * i) / n; const b = (w * (i + 1)) / n; const edge = ends ? Math.min(1, Math.min(i + 0.5, n - i - 0.5) / 2) : 1;
    const peak = h - (h - (top + unit(name, i, 'peak') * rise)) * edge; const next = ends && i === n - 1 ? h - 0.15 : h - (h - (top + rise * (ends || i < n - 1 ? 0.55 + unit(name, i, 'dip') * 0.35 : 0.5))) * edge;
    steps.push(['Q', (a + b) / 2, peak - 0.35 * edge, b, next]);
  }
  steps.push(['L', w, h]); g.shape(steps, colour);
}
const water = (g, w, top, h) => {
  g.rect(0, top, w, h - top, '#8fb2c1'); g.rect(0, top, w, 0.07, '#d8e3dc');
  for (let i = 0; i < 70; i++) { const y = top + 0.15 + unit('wave', i, 'y') ** 1.3 * (h - top - 0.25); g.rect(unit('wave', i, 'x') * (w - 1.2), y, 0.3 + unit('wave', i, 'w'), 0.035, i % 3 ? 'rgba(232, 240, 230, 0.5)' : 'rgba(78, 112, 140, 0.35)'); }
  // thin out to nothing at the sides
  const c = g.c; c.save(); c.globalCompositeOperation = 'destination-out';
  for (const [x0, x1] of [[0, 2.4], [w, w - 2.4]]) { const fade = c.createLinearGradient(x0, 0, x1, 0); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = fade; c.fillRect(Math.min(x0, x1), 0, 2.4, h); }
  c.restore();
};

export const PAINT = {
  suburb(g, w, h) {
    // rises and dips of green, with old timber houses and their iron roofs among the trees
    const tree = (x, y, r, i) => { g.disc(x, y, r, i % 3 ? '#6f9183' : '#648778'); g.disc(x - r * 0.3, y - r * 0.35, r * 0.55, '#7d9d8a'); };
    for (const [row, base, size] of [[0, 1.15, 0.7], [1, 1.75, 1]]) {
      const steps = [['M', 0, h], ['L', 0, base]]; const n = 8; for (let i = 0; i < n; i++) steps.push(['Q', (w * (i + 0.5)) / n, base - 0.15 - unit('rise', row, i) * 0.4, (w * (i + 1)) / n, base]); steps.push(['L', w, h]);
      g.shape(steps, row ? '#86a692' : '#92b0a8');
      for (let i = 0; i < 34; i++) {
        const x = 0.35 + unit('lot', row, i) * (w - 0.7); const y = base - 0.12 + unit('lotup', row, i) * 0.3;
        if (unit('what', row, i) < 0.42) {
          const wide = (0.42 + unit('wide', row, i) * 0.4) * size; const tall = 0.24 * size; const roof = ['#a8776a', '#8f9aa4', '#b4968a', '#7c8f96'][Math.floor(unit('roof', row, i) * 4)];
          if (unit('stumps', row, i) < 0.5) for (const at of [0.08, 0.5, 0.88]) g.rect(x + wide * at, y, 0.04 * size, 0.14 * size, '#5d7469');
          g.rect(x, y - tall, wide, tall, ['#dcd8c4', '#c3d3c4', '#d9c9b4', '#cbd6d8'][Math.floor(unit('wall', row, i) * 4)]); g.poly([[x - 0.05, y - tall], [x + wide * 0.25, y - tall - 0.2 * size], [x + wide * 0.75, y - tall - 0.2 * size], [x + wide + 0.05, y - tall]], roof);
          for (let k = 0; k < 2; k++) g.rect(x + wide * (0.18 + k * 0.45), y - tall * 0.72, wide * 0.18, tall * 0.42, '#6d8794');
        } else tree(x, y - 0.1 * size, (0.12 + unit('crown', row, i) * 0.16) * size, i);
      }
    }
    // fading into the land at its foot
    const c = g.c; c.save(); c.globalCompositeOperation = 'destination-out'; const fade = c.createLinearGradient(0, h - 0.65, 0, h); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = fade; c.fillRect(0, h - 0.65, w, 0.65); c.restore();
  },
  ridge(g, w, h) { hills(g, 'ridge', w, h, 0.7, 1.4, '#a3bcc7', false); },
  mountains(g, w, h) {
    // steep old volcanic stumps standing alone out of the low country
    const plug = (x, wide, tall, lean, colour, shade) => {
      const foot = h - 0.08; // (right down into the land, so no foot is left in the air where the land thins at the ends)
      g.shape([['M', x - wide, foot], ['Q', x - wide * 0.45, foot - tall * 0.25, x - wide * 0.3 + lean, foot - tall * 0.8], ['Q', x - wide * 0.18 + lean, foot - tall * 1.03, x + lean * 1.2, foot - tall], ['Q', x + wide * 0.22 + lean, foot - tall * 0.98, x + wide * 0.26 + lean * 0.6, foot - tall * 0.62], ['Q', x + wide * 0.5, foot - tall * 0.2, x + wide, foot]], colour);
      g.shape([['M', x + lean * 1.2, foot - tall], ['Q', x + wide * 0.22 + lean, foot - tall * 0.98, x + wide * 0.26 + lean * 0.6, foot - tall * 0.62], ['Q', x + wide * 0.5, foot - tall * 0.2, x + wide, foot], ['L', x + wide * 0.28, foot], ['Q', x + wide * 0.18, foot - tall * 0.5, x + lean * 1.2, foot - tall]], shade);
    };
    plug(4.4, 2.6, 4.3, -0.2, '#7f9db5', '#7391ac'); plug(9.6, 3.4, 6.6, 0.5, '#5f819e', '#547491'); plug(14.4, 2.2, 3.6, -0.5, '#6c8ca8', '#61819e'); plug(17.8, 1.8, 5.1, 0.35, '#7694ae', '#6a89a5');
    hills(g, 'foot', w, h, h - 2.1, 0.8, '#6f94a4'); hills(g, 'foot2', w, h, h - 1.2, 0.5, '#6d8f8c');
  },
  masts(g, w, h) {
    // television masts on the highest ground, banded, with their lights; their feet go down below where the hills will be
    // painted over them, so each stands in the ground
    for (const [x, top] of [[6.8, 0.6], [10.2, 0.35], [13.1, 1.3]]) {
      const foot = 4.9; const tall = foot - top; g.line(x - 0.34, foot, x - 0.03, top, '#4f6c86', 0.07); g.line(x + 0.34, foot, x + 0.03, top, '#4f6c86', 0.07);
      for (let y = foot - 0.25; y > top + 0.2; y -= 0.42) { const half = 0.34 * ((y - top) / tall); g.line(x - half, y, x + half * 0.8, y - 0.36, '#4f6c86', 0.035); g.line(x - half, y, x + half, y, '#4f6c86', 0.035); }
      for (let y = top; y < top + tall * 0.55; y += 0.5) g.rect(x - 0.05, y, 0.1, 0.24, '#c9807a'); g.disc(x, top - 0.06, 0.1, '#f4a08e');
    }
    hills(g, 'coot', w, h, 3.4, 1.5, '#6a8ca0');
    hills(g, 'coot2', w, h, h - 1.7, 0.7, '#65877f'); for (let i = 0; i < 60; i++) g.disc(2 + unit('bush', i, 'x') * (w - 4), h - 1.1 + unit('bush', i, 'y') * 0.8, 0.12 + unit('bush', i, 'r') * 0.16, '#5b7c74');
  },
  bridge(g, w, h) {
    hills(g, 'bank', w, h, 3.1, 0.7, '#83a2ad');
    water(g, w, h - 1.9, h);
    // a long steel bridge with two high towers of latticework
    const steel = '#52708a'; const deck = h - 2.7;
    // (headlands at both ends for the deck to land on, as the banks fade out at the sides)
    for (const side of [1, -1]) { const at = (x) => (side > 0 ? x : w - x); g.shape([['M', at(0), h], ['L', at(0), h - 1.7], ['Q', at(0.6), deck + 0.2, at(1.5), deck + 0.1], ['L', at(3.4), deck + 0.14], ['Q', at(4.9), deck + 0.25, at(5.8), h - 1.8], ['L', at(5.8), h]], '#7b9ca8'); }
    for (const x of [7.2, 14.8]) { g.rect(x - 0.28, deck, 0.56, h - 1.5 - deck, '#6d8798'); g.rect(x - 0.42, h - 1.7, 0.84, 0.25, '#5d7689'); }
    const top = (x) => { const near = Math.min(Math.abs(x - 7.2), Math.abs(x - 14.8)); const between = x > 7.2 && x < 14.8; return deck - Math.max(between ? 0.55 : 0.12, 2.3 - near * (between ? 0.55 : 0.62)); };
    let last = null;
    for (let x = 3.4; x <= 18.61; x += 0.475) { const y = top(x); if (last) { g.line(last[0], last[1], x, y, steel, 0.13); g.line(last[0], deck, x, y, steel, 0.05); g.line(last[0], last[1], x, deck, steel, 0.05); } g.line(x, y, x, deck, steel, 0.055); last = [x, y]; }
    g.rect(1.2, deck - 0.06, w - 2.4, 0.2, steel); for (const x of [4.6, 17.4]) g.rect(x, deck, 0.14, 1.5, '#6d8798');
    // a ferry
    g.shape([['M', 9.4, h - 0.85], ['L', 11.6, h - 0.85], ['L', 11.3, h - 0.55], ['L', 9.7, h - 0.55]], '#e8e4d4'); g.rect(9.9, h - 1.12, 1.2, 0.28, '#d9d5c6'); g.rect(10.8, h - 1.36, 0.18, 0.26, '#b9604f'); g.rect(8.2, h - 0.6, 1.2, 0.04, 'rgba(240, 244, 236, 0.7)');
  },
  islands(g, w, h) {
    water(g, w, h - 1.8, h);
    for (const [x, wide, tall, colour] of [[4, 3.2, 1.15, '#6f93a8'], [10.6, 4.4, 0.75, '#7ea0b2'], [15, 1.7, 0.55, '#8aaaba']]) {
      g.shape([['M', x - wide, h - 1.62], ['Q', x - wide * 0.4, h - 1.7 - tall * 1.5, x + wide * 0.15, h - 1.68 - tall * 0.6], ['Q', x + wide * 0.6, h - 1.7 - tall * 0.7, x + wide, h - 1.62]], colour);
      g.rect(x - wide * 0.85, h - 1.64, wide * 1.7, 0.07, '#e6e0c6');
    }
    for (const [x, y, s] of [[7.4, h - 1.15, 1], [13.1, h - 1.4, 0.7], [2.6, h - 0.7, 1.25]]) { g.poly([[x, y - 0.75 * s], [x + 0.02, y - 0.1 * s], [x + 0.38 * s, y - 0.1 * s]], '#f4efdd'); g.poly([[x - 0.05, y - 0.62 * s], [x - 0.05, y - 0.1 * s], [x - 0.3 * s, y - 0.1 * s]], '#e2ddcb'); g.rect(x - 0.34 * s, y - 0.1 * s, 0.76 * s, 0.1 * s, '#5d6f84'); }
  },
  refinery(g, w, h) {
    water(g, w, h - 1.1, h);
    const dark = '#5e7387'; const mid = '#7990a1'; const pale = '#a9bcc4'; const foot = h - 1.0;
    g.rect(1.6, foot - 0.12, w - 3.2, 0.3, '#6a8089');
    // storage tanks, columns, pipe racks and the chimneys with their flare
    for (const [x, wide, tall] of [[2.3, 1.5, 0.9], [4.2, 1.1, 0.65], [12.2, 1.8, 1.05]]) { g.rect(x, foot - tall, wide, tall, pale); g.rect(x + wide * 0.65, foot - tall, wide * 0.35, tall, mid); g.shape([['M', x, foot - tall], ['Q', x + wide / 2, foot - tall - 0.34, x + wide, foot - tall]], '#c2d0d4'); }
    for (const [x, wide, tall] of [[6.1, 0.42, 3.3], [7.0, 0.3, 2.4], [7.7, 0.55, 2.8], [9.9, 0.34, 3.7], [10.7, 0.26, 2.0]]) { g.rect(x, foot - tall, wide, tall, mid); g.rect(x + wide * 0.65, foot - tall, wide * 0.35, tall, dark); for (let y = foot - tall + 0.3; y < foot; y += 0.55) g.rect(x - 0.12, y, wide + 0.24, 0.06, dark); g.disc(x + wide / 2, foot - tall, wide / 2, mid); }
    for (const y of [foot - 0.55, foot - 1.15]) { g.line(5.6, y, 11.6, y, dark, 0.08); } for (let x = 5.7; x < 11.7; x += 0.75) g.line(x, foot, x, foot - 1.15, dark, 0.05);
    for (const [x, tall] of [[8.8, 4.5], [13.9, 3.4]]) { g.rect(x, foot - tall, 0.17, tall, dark); g.rect(x - 0.03, foot - tall, 0.23, 0.12, '#c9807a'); }
    g.shape([['M', 8.88, foot - 4.52], ['Q', 8.55, foot - 4.95, 9.05, foot - 5.35], ['Q', 9.0, foot - 5.0, 9.22, foot - 4.88], ['Q', 9.18, foot - 4.65, 8.88, foot - 4.52]], '#f0a85e');
    for (let i = 0; i < 9; i++) g.disc(14.0 + i * 0.28 + unit('smoke', i) * 0.15, foot - 3.55 - i * 0.14, 0.14 + i * 0.045, `rgba(230, 232, 224, ${0.55 - i * 0.045})`);
  },
  towers(g, w, h) {
    hills(g, 'behind', w, h, h - 2.2, 0.8, '#8ba8b4');
    // glass office blocks of the time, banded and flat topped, with a crane over one still going up
    const tower = (x, wide, tall, body, band, crown) => {
      const top = h - 0.4 - tall; g.rect(x, top, wide, tall, body); g.rect(x + wide * 0.68, top, wide * 0.32, tall, 'rgba(36, 62, 92, 0.28)');
      for (let y = top + 0.28; y < h - 0.6; y += 0.3) g.rect(x, y, wide, 0.1, band); g.rect(x + wide * 0.12, top, 0.09, tall, 'rgba(240, 246, 240, 0.35)');
      if (crown === 'steps') { g.rect(x + wide * 0.14, top - 0.35, wide * 0.72, 0.35, body); g.rect(x + wide * 0.3, top - 0.65, wide * 0.4, 0.3, body); }
      if (crown === 'point') g.poly([[x, top], [x + wide / 2, top - 0.8], [x + wide, top]], body);
      if (crown === 'mast') { g.rect(x + wide * 0.2, top - 0.2, wide * 0.6, 0.2, body); g.line(x + wide / 2, top - 0.2, x + wide / 2, top - 1.3, '#4f6c86', 0.06); }
    };
    tower(2.6, 1.7, 4.2, '#7d9bb2', '#93b0c2'); tower(4.6, 1.5, 6.4, '#62829f', '#7c9cb4', 'steps'); tower(6.4, 1.9, 3.6, '#89a5b8', '#9db8c6'); tower(8.5, 1.6, 7.0, '#587999', '#7494ae', 'mast');
    tower(10.4, 2.0, 5.0, '#7394ad', '#8cabbf'); tower(12.6, 1.4, 5.9, '#668aa6', '#80a1b9', 'point'); tower(14.3, 1.7, 3.2, '#84a2b5', '#98b3c3');
    const top = h - 0.4 - 3.2; g.line(15.2, top, 15.2, top - 2.1, '#4f6c86', 0.07); g.line(13.6, top - 2.1, 16.4, top - 2.1, '#4f6c86', 0.07); g.line(15.2, top - 2.55, 13.7, top - 2.1, '#4f6c86', 0.025); g.line(15.2, top - 2.55, 16.3, top - 2.1, '#4f6c86', 0.025); g.line(15.2, top - 2.1, 15.2, top - 2.55, '#4f6c86', 0.05); g.line(13.9, top - 2.1, 13.9, top - 1.2, '#4f6c86', 0.025);
    hills(g, 'park', w, h, h - 0.9, 0.35, '#6e918c');
  },
};

/** Paints one scene onto its own canvas, so many pixels to a unit. */
export function paintScene(id, sharp = SHARP) {
  const q = id === 'ridge' ? RIDGE : id === 'suburb' ? SUBURB : SCENES.find((s) => s.id === id);
  const c = document.createElement('canvas'); c.width = Math.round(q.w * sharp); c.height = Math.round(q.h * sharp);
  const ctx = c.getContext('2d'); ctx.scale(sharp, sharp); PAINT[id](pen(ctx), q.w, q.h);
  return c;
}

// where lights show in each distant scene after dark: [across, down, size, colour] in the scene's own units
// (colour: one, or several to choose among)
const scatter = (name, n, x0, x1, y0, y1, size, colour) => Array.from({ length: n }, (_, i) => [x0 + unit(name, i, 'x') * (x1 - x0), y0 + unit(name, i, 'y') * (y1 - y0), size * (0.7 + unit(name, i, 's') * 0.6), Array.isArray(colour) ? colour[Math.floor(unit(name, i, 'c') * colour.length)] : colour]);
const AMBER = { r: 255, g: 196, b: 112 }; const PALE = { r: 220, g: 232, b: 255 }; const BEACON = { r: 255, g: 74, b: 52 }; const FLAME = { r: 255, g: 150, b: 60 };
const ROSE = { r: 255, g: 142, b: 128 }; const MINT = { r: 170, g: 255, b: 208 }; const SKYBLUE = { r: 132, g: 188, b: 255 };
const TOWN = [AMBER, AMBER, AMBER, PALE, ROSE, MINT, SKYBLUE];
const LIGHTS = {
  suburb: scatter('suburbl', 26, 0.4, 19.6, 0.85, 1.75, 0.16, TOWN),
  mountains: scatter('farml', 5, 3, 19, 6.9, 7.4, 0.12, AMBER),
  masts: [...[[6.8, 0.54], [10.2, 0.29], [13.1, 1.24]].map(([x, y]) => [x, y, 0.5, BEACON]), ...scatter('mastl', 12, 3, 17, 5.6, 6.5, 0.13, AMBER)],
  bridge: [...Array.from({ length: 22 }, (_, i) => [1.6 + i * 0.9, 3.18, 0.2, AMBER]), [7.2, 1.0, 0.34, BEACON], [14.8, 1.0, 0.34, BEACON], ...scatter('bankl', 10, 2, 20, 3.5, 3.9, 0.12, PALE)],
  islands: scatter('isle', 6, 2, 16, 1.5, 1.65, 0.12, AMBER),
  refinery: [...scatter('works', 24, 2.4, 13.6, 2.2, 4.8, 0.15, PALE), [8.9, 0.1, 1.1, FLAME], [13.98, 1.62, 0.3, BEACON]],
  towers: [...scatter('towerl', 90, 2.8, 15.8, 2.4, 8.2, 0.13, [AMBER, AMBER, PALE, MINT, SKYBLUE]), [9.3, 0.28, 0.32, BEACON]],
};

export function createDistance() {
  const held = new Map();
  /** The lights of one scene standing at a rectangle on the screen, s screen units to its unit. */
  const lit = (r, id, x, y, s, strength, t) => {
    const p = r.places.glow;
    for (const [lx, ly, size, colour] of LIGHTS[id] ?? []) {
      const cx = x + lx * s; const cy = y + ly * s; const half = Math.max(1.4, size * s);
      const k = colour === BEACON ? 0.3 + 0.7 * (0.5 + 0.5 * Math.cos((Math.PI * 2 * t) / (2.6 + (lx % 3) * 0.8) + lx)) : 1;
      r.glow(cx - half, cy - half, cx + half, cy + half, p.u0, p.v0, p.u1, p.v1, colour, strength * k);
    }
  };
  const texture = (r, id) => { if (!held.has(id)) held.set(id, r.upload(paintScene(id))); return held.get(id); };
  return {
    /** Draws what is far off. streetY: where the street is on the screen. fade, solid: drawing colours of the renderer. */
    draw(r, cam, view, streetY, rgb, day, t = 0) {
      const lamps = day?.lamps ?? 0;
      const base = horizon(cam, view, streetY); const s = farScale(cam, view);
      // the low country between the horizon and the street
      const foot = Math.min(view.h, streetY);
      if (base < foot) r.fade(0, base, view.w, foot - base, rgb('#a7c0b6'), rgb('#7f9c86'));
      // the far range, repeated, sliding slowest of all
      const wide = RIDGE.w * s; const from = -(((cam.x * s * 0.45) % wide) + wide) % wide;
      if (base + RIDGE.sink * s > 0 && base - RIDGE.h * s < view.h) for (let x = from; x < view.w; x += wide) r.picture(texture(r, 'ridge'), x, base + (RIDGE.sink - RIDGE.h) * s, wide + 0.5, RIDGE.h * s);
      for (const q of inSight(cam, view, streetY)) { r.picture(texture(r, q.id), q.x, q.y, q.w, q.h); if (lamps > 0.05) lit(r, q.id, q.x, q.y, q.w / SCENES.find((o) => o.id === q.id).w, lamps * 0.85, t); }
      // the suburbs, part way down the low country, sliding a little faster than what is behind them
      const gap = streetY - base; if (gap < 44) return;
      const tall = Math.min(SUBURB.h * s, gap * 1.1); const across = SUBURB.w * (tall / SUBURB.h); const top = base + gap * 0.42 - tall * 0.45;
      if (top < view.h && top + tall > 0) for (let x = -(((cam.x * s * 1.35) % across) + across) % across; x < view.w; x += across) { r.picture(texture(r, 'suburb'), x, top, across + 0.5, tall); if (lamps > 0.05) lit(r, 'suburb', x, top, tall / SUBURB.h, lamps * 0.8, t); }
    },
    /** The graphics chip lost everything: start again. */
    reset() { held.clear(); },
  };
}

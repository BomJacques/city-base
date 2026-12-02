// The stand-in art: flat cut-out shapes with a low morning sun from the upper left. Each function paints one named piece,
// in units of blocks with the origin at its top left (y downwards). Painted sheets will take their place later.
// Pieces marked tint in core/pieces.js are drawn in light greys and coloured by the game.
import { unit } from '../core/random.js';
import { drawStreet } from './street.js';
import { drawWalls } from './walls.js';
import { drawMoving } from './moving.js';
import { drawLights } from './lights.js';
import { drawHouses } from './houses.js';
import { drawSuburb } from './suburb.js';
import { signLines } from '../core/street.js';

const FRAME = '#ece4cf'; const FRAME_SHADE = '#bfb49c'; const INK = '#1b2231';
const shadow = (a) => `rgba(24, 28, 56, ${a})`;
const light = (a) => `rgba(255, 244, 214, ${a})`;

/** lit: paint only the light that would come out of the piece at night: its glass, less whatever stands in front. */
function painter(c, lit = false) {
  const g = {
    c, lit,
    /** The fill for a pane of glass; paneDone() follows it. */
    paneFill(fill, y, h) { if (!lit) return fill; c.globalCompositeOperation = 'source-over'; return g.grad(0, y, 0, y + h, ['#ffffff', '#f2e6d2', '#d8c4a8']); },
    paneDone() { if (lit) c.globalCompositeOperation = 'destination-out'; },
    pane(x, y, w, h, fill) { g.rect(x, y, w, h, g.paneFill(fill, y, h)); g.paneDone(); },
    rect(x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); },
    poly(points, fill) { c.fillStyle = fill; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); },
    line(x0, y0, x1, y1, colour, width = 0.008) { c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); },
    disc(x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); },
    grad(x0, y0, x1, y1, stops) { const grd = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => grd.addColorStop(i / (stops.length - 1), s)); return grd; },
    /** Scattered flecks, the same every time. */
    fleck(name, n, x, y, w, h, colour, size = 0.008) { for (let i = 0; i < n; i++) g.rect(x + unit(name, i, 'x') * (w - size), y + unit(name, i, 'y') * (h - size), size, size * (0.5 + unit(name, i, 's')), colour); },
    /** A pane of glass: dark above, paler below, with a slanting reflection. */
    glass(x, y, w, h, seed = 0) {
      g.pane(x, y, w, h, g.grad(x, y, x, y + h, ['#22344a', '#38566a', '#6d8c91']));
      if (lit) return;
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      const at = x + w * (0.15 + 0.5 * unit('glint', seed, x));
      g.poly([[at, y], [at + w * 0.2, y], [at - w * 0.15, y + h], [at - w * 0.35, y + h]], 'rgba(214, 232, 230, 0.16)');
      g.poly([[at + w * 0.3, y], [at + w * 0.36, y], [at + w * 0.01, y + h], [at - w * 0.05, y + h]], 'rgba(214, 232, 230, 0.12)');
      c.restore();
    },
    /** What a messy house does to a window: cracked glass at 3, boards over it from 4 (in the light pass they stop it shining). */
    ruin(x, y, w, h) {
      const m = g.mess ?? 0; if (m < 3 || w < 0.1) return; const u = unit('ruin', Math.round(x * 100), Math.round(y * 100));
      if (m === 3) { if (u < 0.5) { g.line(x + w * 0.3, y + h * 0.1, x + w * 0.5, y + h * 0.5, 'rgba(255,255,255,0.8)', 0.008); g.line(x + w * 0.5, y + h * 0.5, x + w * 0.8, y + h * 0.4, 'rgba(255,255,255,0.8)', 0.006); g.line(x + w * 0.5, y + h * 0.5, x + w * 0.4, y + h * 0.9, 'rgba(255,255,255,0.8)', 0.006); } return; }
      if (u < (m === 4 ? 0.7 : m >= 7 ? 1 : 0.9)) for (const [a, b] of [[0.18, 0.1], [0.5, -0.08], [0.78, 0.06]]) { g.poly([[x - 0.02, y + h * a], [x + w + 0.02, y + h * (a + b)], [x + w + 0.02, y + h * (a + b) + h * 0.16], [x - 0.02, y + h * a + h * 0.16]], '#8a7a5a'); g.line(x - 0.02, y + h * a + 0.004, x + w + 0.02, y + h * (a + b) + 0.004, 'rgba(255,255,255,0.25)', 0.006); }
    },
    /** A framed window with its shadow thrown down and to the right. */
    window(x, y, w, h, { frame = FRAME, rim = 0.026, across = 1, down = 1, seed = 0 } = {}) {
      g.rect(x + 0.035, y + 0.035, w, h, shadow(0.34));
      g.rect(x, y, w, h, frame);
      g.glass(x + rim, y + rim, w - rim * 2, h - rim * 2, seed);
      g.rect(x + rim, y + rim, w - rim * 2, 0.022, shadow(0.45)); g.rect(x + rim, y + rim, 0.018, h - rim * 2, shadow(0.35));
      for (let i = 1; i <= across; i++) g.rect(x + (w * i) / (across + 1) - 0.009, y, 0.018, h, frame);
      for (let i = 1; i <= down; i++) g.rect(x, y + (h * i) / (down + 1) - 0.009, w, 0.018, frame);
      g.ruin(x, y, w, h);
    },
    sill(x, y, w, colour = FRAME) { g.rect(x + 0.025, y + 0.035, w, 0.032, shadow(0.3)); g.rect(x, y, w, 0.045, colour); g.rect(x, y + 0.033, w, 0.012, FRAME_SHADE); },
  };
  return g;
}

/** Light strikes the top of a tube or beam, which lies along x. */
const bar = (g, h, top, mid, low) => g.rect(0, 0, 0.5, h, g.grad(0, 0, 0, h, [low, top, mid, mid, low]));

const DRAW = {
  // ---- walls (tinted) ----
  'wall-brick'(g) {
    g.rect(0, 0, 1, 1, '#ffffff');
    for (let row = 0; row < 12; row++) {
      const y = row / 12; const shift = row % 2 ? 0.1 : 0;
      for (let i = -1; i < 5; i++) {
        const x = i * 0.2 + shift; const u = unit('brick', row, ((i % 5) + 5) % 5);
        g.rect(x + 0.006, y + 0.006, 0.188, 1 / 12 - 0.011, u < 0.14 ? '#cfc7c7' : u > 0.86 ? '#f1ece8' : '#e2dcda');
      }
    }
  },
  'wall-flats'(g) {
    g.rect(0, 0, 1, 1, '#f6f4f0'); g.fleck('render', 160, 0, 0, 1, 0.9, 'rgba(120, 100, 90, 0.16)');
    g.rect(0, 0.885, 1, 0.018, '#ffffff'); g.rect(0, 0.903, 1, 0.075, '#d9d5d3'); g.rect(0, 0.978, 1, 0.022, '#aaa5ac');
  },
  'wall-board'(g) {
    g.rect(0, 0, 1, 1, '#f5f3ee'); for (let y = 0.07; y < 1; y += 0.083) { g.rect(0, y, 1, 0.012, '#cfcac4'); g.rect(0, y + 0.012, 1, 0.006, '#ffffff'); }
    g.fleck('board', 40, 0, 0, 1, 1, 'rgba(120, 110, 100, 0.12)', 0.012);
  },
  'wall-fibro'(g) {
    g.rect(0, 0, 1, 1, '#f4f2ee'); for (const x of [0.25, 0.75]) { g.rect(x - 0.016, 0, 0.032, 1, '#e4e0da'); g.rect(x - 0.016, 0, 0.006, 1, '#ffffff'); g.rect(x + 0.012, 0, 0.005, 1, '#c9c4bd'); }
    g.rect(0, 0.5, 1, 0.01, '#cdc9c3'); g.fleck('fibro', 40, 0, 0, 1, 1, 'rgba(120, 112, 104, 0.12)', 0.01);
  },
  'wall-office'(g) {
    g.rect(0, 0, 1, 1, '#e8e8e6'); g.fleck('agg', 220, 0, 0, 1, 1, 'rgba(90, 90, 100, 0.2)', 0.007);
    g.rect(0, 0.82, 1, 0.18, '#cfcfd2'); g.rect(0, 0.815, 1, 0.012, '#ffffff'); g.rect(0, 0.985, 1, 0.015, '#a9a9b2');
    g.rect(0, 0, 0.012, 1, '#bcbcc4'); g.rect(0.012, 0, 0.01, 1, '#fbfbf8');
  },
  'wall-brick-b'(g) {
    g.rect(0, 0, 1, 1, '#ffffff');
    for (let row = 0; row < 12; row++) {
      const y = row / 12; const shift = row % 2 ? 0.1 : 0;
      for (let i = -1; i < 5; i++) {
        const x = i * 0.2 + shift; const u = unit('brickb', row, ((i % 5) + 5) % 5);
        g.rect(x + 0.006, y + 0.006, 0.188, 1 / 12 - 0.011, u < 0.22 ? '#d4cdcc' : u > 0.8 ? '#f3efeb' : '#e2dcda');
      }
    }
  },
  'wall-render'(g) {
    g.rect(0, 0, 1, 1, '#f4f1ec'); g.fleck('render2', 90, 0, 0, 1, 1, 'rgba(120, 104, 96, 0.14)', 0.01);
    for (const y of [0.04, 0.9]) { g.rect(0, y, 1, 0.012, '#ffffff'); g.rect(0, y + 0.012, 1, 0.01, '#cfcac8'); }
  },
  'wall-podium'(g) {
    g.rect(0, 0, 1, 1, '#d6d2d2'); g.fleck('stone', 320, 0, 0, 1, 1, 'rgba(60, 56, 70, 0.3)', 0.009); g.fleck('stone2', 120, 0, 0, 1, 1, 'rgba(255, 255, 255, 0.5)', 0.008);
    for (const y of [0, 0.5]) { g.rect(0, y, 1, 0.014, '#8f8a94'); g.rect(0, y + 0.014, 1, 0.01, '#f4f0ee'); }
    g.rect(0.5, 0, 0.012, 0.5, '#8f8a94'); g.rect(0, 0.5, 0.012, 0.5, '#8f8a94');
  },

  // ---- where sections and buildings meet ----
  'pier-brick'(g) {
    g.rect(0, 0, 0.115, 1, '#f6f2ee'); g.rect(0.115, 0, 0.025, 1, '#8d8690'); g.rect(0, 0, 0.014, 1, '#ffffff'); g.rect(0.098, 0, 0.017, 1, '#cdc6c6');
    for (let y = 0; y < 0.99; y += 1 / 12) g.rect(0, y, 0.115, 0.007, '#d6cfcd');
  },
  'pier-cap'(g) { g.rect(0.02, 0.08, 0.16, 0.16, '#e9e4e1'); g.rect(0, 0.05, 0.2, 0.05, '#ffffff'); g.rect(0, 0.1, 0.2, 0.018, '#8f8892'); g.poly([[0.04, 0.05], [0.1, 0], [0.16, 0.05]], '#f6f2ee'); g.rect(0.15, 0.12, 0.03, 0.12, '#a9a2aa'); },
  'fin-office'(g) { g.rect(0, 0, 0.08, 1, '#f1f1ee'); g.rect(0, 0, 0.016, 1, '#ffffff'); g.rect(0.062, 0, 0.018, 1, '#b4b4be'); g.rect(0.08, 0, 0.03, 1, '#74747f'); },
  'joint-flats'(g) { g.rect(0, 0, 0.07, 1, shadow(0.12)); g.rect(0.025, 0, 0.022, 1, shadow(0.55)); g.rect(0.047, 0, 0.009, 1, light(0.5)); },
  party(g) { g.rect(0, 0, 0.1, 1, '#b4ab9b'); g.rect(0, 0, 0.018, 1, '#ddd3bf'); g.rect(0.078, 0, 0.022, 1, '#7d7570'); g.rect(0.1, 0, 0.011, 1, shadow(0.4)); for (const y of [0.24, 0.74]) { g.disc(0.05, y, 0.016, '#5a5560'); g.disc(0.045, y - 0.005, 0.006, '#d8d0c0'); } },
  slab(g) { g.rect(0, 0, 1, 0.13, '#aaa295'); g.rect(0, 0, 1, 0.025, '#e2d9c4'); g.rect(0, 0.085, 1, 0.025, '#7a7370'); g.rect(0, 0.11, 1, 0.02, shadow(0.55)); for (let x = 0.12; x < 1; x += 0.25) g.disc(x, 0.055, 0.011, '#55505c'); },
  'roof-rail'(g) { for (let x = 0.03; x < 1; x += 0.1667) { g.rect(x, 0.03, 0.016, 0.27, '#4a5563'); g.rect(x, 0.03, 0.005, 0.27, '#b5bfc4'); } g.rect(0, 0.02, 1, 0.028, '#566271'); g.rect(0, 0.02, 1, 0.008, '#c9d2d5'); g.rect(0, 0.17, 1, 0.012, '#566271'); },
  band(g) { g.rect(0, 0, 1, 0.02, '#ffffff'); g.rect(0, 0.02, 1, 0.038, '#f1ece8'); g.rect(0, 0.058, 1, 0.022, '#948d96'); for (let x = 0.025; x < 1; x += 0.125) g.rect(x, 0.058, 0.04, 0.016, '#e7e1de'); },
  hood(g) { g.rect(0, 0, 1, 0.045, '#ffffff'); g.rect(0, 0.045, 1, 0.025, '#d3ced0'); g.rect(0, 0.07, 1, 0.03, '#807a86'); },
  canopy(g) { g.rect(0, 0, 1, 0.1, '#3a4356'); g.rect(0, 0, 1, 0.018, '#93a2b4'); g.rect(0, 0.078, 1, 0.022, '#d9ad60'); g.rect(0, 0.1, 1, 0.07, g.grad(0, 0.1, 0, 0.17, [shadow(0.55), shadow(0)])); },

  // ---- weather ----
  streaks(g) {
    for (let i = 0; i < 11; i++) {
      const x = 0.05 + unit('streak', i) * 0.88; const w = 0.012 + unit('streakw', i) * 0.035; const h = 0.16 + unit('streakh', i) * 0.38;
      g.rect(x, 0, w, h, g.grad(0, 0, 0, h, ['rgba(62, 44, 40, 0.3)', 'rgba(62, 44, 40, 0)']));
    }
  },
  grime(g) { g.rect(0, 0, 1, 0.34, g.grad(0, 0, 0, 0.34, ['rgba(52, 40, 44, 0)', 'rgba(52, 40, 44, 0.16)', 'rgba(52, 40, 44, 0.38)'])); g.fleck('grime', 70, 0, 0.18, 1, 0.16, 'rgba(36, 28, 32, 0.3)', 0.012); },
  patch(g) {
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4; i++) {
      const u = unit('patch', row, i); if (u < 0.3 || (row === 0 && i === 3) || (row === 3 && i === 0)) continue;
      g.rect(i * 0.12 + (row % 2 ? 0.05 : 0), row * (1 / 12) + 0.003, 0.108, 1 / 12 - 0.008, u > 0.65 ? light(0.22) : 'rgba(80, 36, 28, 0.17)');
    }
  },

  'edge-light'(g) { g.rect(0, 0, 0.08, 1, g.grad(0, 0, 0.08, 0, [light(0.5), light(0)])); g.rect(0, 0, 0.012, 1, light(0.55)); },
  'edge-shade'(g) { g.rect(0, 0, 0.13, 1, g.grad(0, 0, 0.13, 0, [shadow(0), shadow(0.16), shadow(0.4)])); g.rect(0.118, 0, 0.012, 1, shadow(0.55)); },
  'under-floor'(g) {
    g.rect(0, 0, 1, 0.12, '#3a3644'); g.rect(0, 0, 1, 0.02, '#8d8190');
    for (let i = 0; i < 4; i++) { g.rect(i * 0.25 + 0.06, 0.04, 0.09, 0.065, '#575061'); g.rect(i * 0.25 + 0.06, 0.04, 0.09, 0.012, '#80758a'); }
  },

  // ---- windows ----
  'win-sash'(g) {
    g.rect(0.23, 0.115, 0.56, 0.085, shadow(0.25)); g.rect(0.21, 0.095, 0.56, 0.08, '#d9c9a6');
    for (let i = 1; i < 9; i++) g.line(0.21 + i * 0.0622, 0.095, 0.21 + i * 0.0622, 0.175, '#a8977a');
    g.window(0.26, 0.19, 0.46, 0.53, { across: 1, down: 1, seed: 1 });
    g.poly([[0.286, 0.216], [0.44, 0.216], [0.286, 0.43]], 'rgba(232, 214, 168, 0.5)');
    g.sill(0.21, 0.72, 0.56);
  },
  'win-arch'(g) {
    const c = g.c; const arch = (dx, dy, inset, fill) => { c.fillStyle = fill; c.beginPath(); c.moveTo(0.27 + inset + dx, 0.73 - inset + dy); c.lineTo(0.27 + inset + dx, 0.38 + dy); c.arc(0.5 + dx, 0.38 + dy, 0.23 - inset, Math.PI, 0); c.lineTo(0.73 - inset + dx, 0.73 - inset + dy); c.closePath(); c.fill(); };
    arch(0.005, -0.005, -0.05, '#d9c9a6'); arch(0.035, 0.035, 0, shadow(0.34)); arch(0, 0, 0, FRAME);
    c.save(); c.beginPath(); c.moveTo(0.296, 0.704); c.lineTo(0.296, 0.38); c.arc(0.5, 0.38, 0.204, Math.PI, 0); c.lineTo(0.704, 0.704); c.closePath(); c.clip(); g.glass(0.29, 0.16, 0.42, 0.56, 2); g.rect(0.29, 0.16, 0.018, 0.56, shadow(0.4)); c.restore();
    g.rect(0.491, 0.2, 0.018, 0.52, FRAME); g.rect(0.28, 0.38, 0.44, 0.022, FRAME); g.rect(0.28, 0.55, 0.44, 0.016, FRAME);
    for (const a of [-2.35, -0.8]) g.line(0.5, 0.385, 0.5 + Math.cos(a) * 0.2, 0.385 + Math.sin(a) * 0.2, FRAME, 0.016);
    g.poly([[0.47, 0.09], [0.53, 0.09], [0.52, 0.165], [0.48, 0.165]], FRAME); g.sill(0.22, 0.73, 0.56);
  },
  'win-shutter'(g) {
    g.window(0.36, 0.2, 0.28, 0.52, { across: 0, down: 2, seed: 3 });
    for (const x of [0.17, 0.665]) {
      g.rect(x + 0.03, 0.235, 0.165, 0.52, shadow(0.34)); g.rect(x, 0.2, 0.165, 0.52, '#3f6a66'); g.rect(x + 0.018, 0.22, 0.13, 0.48, '#4d7d76');
      for (let y = 0.245; y < 0.69; y += 0.045) { g.rect(x + 0.022, y, 0.122, 0.016, '#2f524f'); g.rect(x + 0.022, y + 0.016, 0.122, 0.008, '#78a39a'); }
      g.rect(x, 0.45, 0.165, 0.02, '#2f524f');
    }
    g.sill(0.15, 0.72, 0.7);
  },
  'win-slider'(g) {
    g.rect(0.09, 0.225, 0.87, 0.07, shadow(0.34)); g.rect(0.06, 0.165, 0.88, 0.065, '#e4ddca'); g.rect(0.06, 0.215, 0.88, 0.016, FRAME_SHADE);
    g.window(0.11, 0.25, 0.78, 0.46, { frame: '#c5cacb', rim: 0.02, across: 1, down: 0, seed: 4 });
    g.poly([[0.13, 0.27], [0.34, 0.27], [0.25, 0.45], [0.2, 0.69], [0.13, 0.69]], '#bf9a52');
    for (const x of [0.17, 0.215, 0.26]) g.line(x, 0.27, x - 0.035, 0.69, 'rgba(92, 66, 30, 0.5)', 0.012);
    g.rect(0.11, 0.37, 0.78, 0.01, '#c5cacb'); g.sill(0.08, 0.71, 0.84, '#e4ddca');
  },
  'win-louvre'(g) {
    g.rect(0.285, 0.235, 0.48, 0.52, shadow(0.34)); g.rect(0.25, 0.2, 0.48, 0.52, '#c5cacb');
    g.rect(0.27, 0.22, 0.44, 0.48, '#1f2c3d');
    for (let i = 0; i < 8; i++) { const y = 0.222 + i * 0.06; for (const x of [0.275, 0.498]) { g.pane(x, y, 0.207, 0.043, g.grad(x, y, x, y + 0.043, ['#9cb8bb', '#4a6a7b'])); g.rect(x, y, 0.207, 0.007, '#d4e2df'); } }
    g.rect(0.482, 0.2, 0.016, 0.52, '#c5cacb'); g.sill(0.21, 0.72, 0.56, '#e4ddca');
  },
  'win-pair'(g) {
    g.rect(0.15, 0.2, 0.77, 0.56, shadow(0.3)); g.rect(0.11, 0.17, 0.78, 0.56, '#e4ddca');
    for (const [i, x] of [0.15, 0.53].entries()) {
      g.window(x, 0.21, 0.32, 0.48, { frame: '#c5cacb', rim: 0.018, across: 0, down: 1, seed: 5 + i });
      g.rect(x + 0.02, 0.23, 0.28, i ? 0.2 : 0.1, i ? '#c9bfae' : '#8f5f55'); for (let y = 0.25; y < (i ? 0.43 : 0.33); y += 0.032) g.rect(x + 0.02, y, 0.28, 0.006, shadow(0.3));
    }
    g.sill(0.1, 0.73, 0.8, '#e4ddca');
  },
  'win-ribbon'(g) {
    g.rect(0, 0.66, 1, 0.065, shadow(0.34));
    g.rect(0, 0.17, 1, 0.5, '#2b3646'); g.glass(0, 0.2, 1, 0.44, 7);
    g.rect(0, 0.2, 1, 0.035, shadow(0.45));
    for (let x = 0; x <= 1.001; x += 0.25) g.rect(x - 0.01, 0.17, 0.02, 0.5, '#aab4b8');
    g.rect(0, 0.32, 1, 0.012, '#8d999f'); g.rect(0, 0.155, 1, 0.025, '#d3d6d2'); g.rect(0, 0.645, 1, 0.025, '#d3d6d2');
  },
  'win-grid'(g) {
    for (const [i, x] of [0.1, 0.56].entries()) {
      g.rect(x - 0.03, 0.09, 0.4, 0.69, '#d7d6d0'); g.rect(x, 0.12, 0.34, 0.63, '#343d4c'); g.glass(x + 0.045, 0.165, 0.295, 0.585, 8 + i);
      g.rect(x + 0.045, 0.165, 0.295, 0.05, shadow(0.45)); g.rect(x + 0.185, 0.12, 0.016, 0.63, '#8d999f'); g.rect(x, 0.36, 0.34, 0.014, '#8d999f'); g.rect(x - 0.03, 0.75, 0.4, 0.035, '#eeece4');
    }
  },
  'win-slot'(g) {
    for (const [i, x] of [0.16, 0.45, 0.74].entries()) { g.rect(x - 0.025, 0.07, 0.16, 0.73, '#d7d6d0'); g.rect(x, 0.095, 0.11, 0.68, '#333c4b'); g.glass(x + 0.03, 0.12, 0.08, 0.655, 11 + i); g.rect(x - 0.025, 0.775, 0.16, 0.025, '#eeece4'); }
  },

  'win-tall'(g) {
    g.rect(0.17, 0.095, 0.7, 0.075, shadow(0.22)); g.rect(0.15, 0.08, 0.7, 0.07, '#d9c9a6');
    for (const [i, x] of [0.18, 0.56].entries()) { g.window(x, 0.17, 0.26, 0.57, { across: 0, down: 2, seed: 20 + i }); g.rect(x - 0.015, 0.15, 0.29, 0.025, '#c9b690'); }
    g.sill(0.14, 0.74, 0.72);
  },
  'win-balcony'(g) {
    g.rect(0.05, 0.1, 0.9, 0.87, '#e4ddca'); g.rect(0.085, 0.135, 0.83, 0.835, g.grad(0, 0.13, 0, 0.97, ['#151b29', '#333649', '#4b4450']));
    g.window(0.16, 0.2, 0.44, 0.7, { frame: '#8e9699', rim: 0.016, across: 1, down: 0, seed: 22 });
    g.poly([[0.18, 0.22], [0.3, 0.22], [0.24, 0.86], [0.18, 0.86]], '#a9674f');
    g.rect(0.085, 0.135, 0.83, 0.075, shadow(0.55)); g.rect(0.915, 0.135, 0.02, 0.835, shadow(0.4));
    g.rect(0.68, 0.5, 0.1, 0.2, '#41584a'); g.disc(0.73, 0.47, 0.08, '#4f7058'); g.disc(0.79, 0.52, 0.05, '#628567'); g.rect(0.69, 0.66, 0.09, 0.08, '#9a5a46');
    g.rect(0.05, 0.67, 0.9, 0.04, '#566271'); g.rect(0.05, 0.67, 0.9, 0.01, '#c9d2d5'); g.rect(0.05, 0.72, 0.9, 0.25, '#d8d0bb'); g.rect(0.05, 0.72, 0.9, 0.018, '#f1ebda');
    for (let x = 0.1; x < 0.92; x += 0.1) g.rect(x, 0.74, 0.012, 0.2, '#bdb39e'); g.rect(0.05, 0.945, 0.9, 0.025, '#938a7c'); g.rect(0.09, 0.97, 0.9, 0.025, shadow(0.4));
  },
  'win-stair'(g) {
    g.rect(0.18, 0, 0.68, 1, shadow(0.25)); g.rect(0.16, 0, 0.66, 1, '#e4ddca'); g.rect(0.2, 0, 0.58, 1, '#2a3346');
    for (let row = 0; row < 8; row++) for (let i = 0; i < 4; i++) {
      const x = 0.215 + i * 0.14; const y = row * 0.125 + 0.012; const u = unit('block', row, i);
      g.pane(x, y, 0.12, 0.101, u < 0.2 ? '#6f9597' : u > 0.82 ? '#a8c2bd' : '#86aaa9'); g.rect(x, y, 0.12, 0.016, '#c9dcd6'); g.rect(x + 0.104, y, 0.016, 0.101, '#52737c');
    }
    g.rect(0.2, 0, 0.026, 1, shadow(0.35)); g.rect(0.16, 0, 0.012, 1, light(0.6));
  },
  'win-plant'(g) {
    g.rect(0.04, 0.17, 0.95, 0.62, shadow(0.25)); g.rect(0.02, 0.15, 0.96, 0.6, '#c9cbc8'); g.rect(0.05, 0.18, 0.9, 0.54, '#2c3242');
    for (let y = 0.19; y < 0.7; y += 0.062) { g.rect(0.05, y, 0.9, 0.03, '#8b939c'); g.rect(0.05, y, 0.9, 0.007, '#c6ced2'); }
    for (const x of [0.34, 0.65]) g.rect(x, 0.15, 0.022, 0.6, '#c9cbc8');
  },
  'win-core'(g) {
    g.rect(0.08, 0, 0.84, 1, shadow(0.07)); for (const x of [0.08, 0.9]) { g.rect(x, 0, 0.018, 1, shadow(0.35)); g.rect(x + 0.018, 0, 0.012, 1, light(0.4)); }
    g.rect(0.45, 0.24, 0.13, 0.42, shadow(0.3)); g.rect(0.435, 0.22, 0.13, 0.42, '#d7d6d0'); g.glass(0.455, 0.24, 0.09, 0.38, 24);
    for (const x of [0.2, 0.8]) for (const y of [0.1, 0.8]) g.disc(x, y, 0.012, shadow(0.45));
  },

  // ---- a door out onto a roof, and ivy ----
  'win-roofdoor'(g) {
    g.rect(0.27, 0.2, 0.52, 0.07, shadow(0.34)); g.rect(0.24, 0.155, 0.52, 0.06, '#e4ddca'); g.rect(0.24, 0.2, 0.52, 0.016, FRAME_SHADE);
    g.rect(0.31, 0.25, 0.4, 0.73, shadow(0.3)); g.rect(0.28, 0.23, 0.4, 0.74, '#d9d1bc'); g.rect(0.305, 0.255, 0.35, 0.715, '#4f7068'); g.rect(0.34, 0.3, 0.28, 0.07, '#e8c479');
    g.glass(0.35, 0.42, 0.26, 0.28, 80); g.rect(0.473, 0.42, 0.014, 0.28, '#4f7068'); g.rect(0.34, 0.75, 0.28, 0.17, '#5d827a'); g.disc(0.62, 0.74, 0.015, '#e0bd6c'); g.rect(0.24, 0.965, 0.48, 0.035, '#bdb4a2');
    g.rect(0.76, 0.34, 0.07, 0.09, '#2b3040'); g.disc(0.795, 0.385, 0.024, '#f4d690');
  },
  ivy(g) {
    for (let i = 0; i < 150; i++) {
      const u = unit('ivyx', i); const v = unit('ivyy', i) ** 0.6; const x = 0.04 + u * 0.9; const reach = 0.38 + 0.5 * Math.abs(Math.sin(u * 7.3));
      const y = 1 - v * reach; g.disc(x, Math.min(0.97, y), 0.018 + unit('ivyr', i) * 0.026, ['#3f5c42', '#547552', '#6c8c5c', '#33503c'][i % 4]);
    }
    for (const x of [0.2, 0.55, 0.78]) g.line(x, 1, x + 0.06, 0.45, '#3d4a34', 0.01);
  },

  // ---- lines across gaps ----
  'wash-clothes'(g) {
    g.line(0, 0.2, 0.5, 0.26, '#2f3442', 0.012); g.line(0.5, 0.26, 1, 0.2, '#2f3442', 0.012);
    g.poly([[0.08, 0.215], [0.14, 0.22], [0.2, 0.215], [0.25, 0.3], [0.2, 0.33], [0.19, 0.46], [0.09, 0.46], [0.08, 0.33], [0.03, 0.3]], '#a9534a');
    g.poly([[0.34, 0.24], [0.5, 0.255], [0.5, 0.55], [0.44, 0.55], [0.42, 0.36], [0.4, 0.55], [0.34, 0.55]], '#46607c');
    g.rect(0.58, 0.25, 0.14, 0.2, '#d9b45e'); g.rect(0.58, 0.4, 0.14, 0.02, '#b78f3c'); g.poly([[0.79, 0.23], [0.93, 0.215], [0.91, 0.38], [0.81, 0.39]], '#e8e0cc');
    for (const [x, y] of [[0.1, 0.215], [0.18, 0.215], [0.36, 0.245], [0.48, 0.255], [0.6, 0.25], [0.7, 0.245], [0.81, 0.23], [0.91, 0.22]]) g.rect(x - 0.008, y - 0.018, 0.016, 0.035, '#c99a6a');
  },
  'wash-sheets'(g) {
    g.line(0, 0.18, 0.5, 0.24, '#2f3442', 0.012); g.line(0.5, 0.24, 1, 0.18, '#2f3442', 0.012);
    g.poly([[0.05, 0.19], [0.46, 0.235], [0.48, 0.66], [0.34, 0.63], [0.2, 0.67], [0.07, 0.62]], '#ece5d2'); g.poly([[0.2, 0.205], [0.28, 0.215], [0.3, 0.64], [0.2, 0.67]], 'rgba(90, 90, 130, 0.14)');
    g.poly([[0.56, 0.235], [0.93, 0.19], [0.9, 0.55], [0.76, 0.58], [0.58, 0.54]], '#8aa6b6'); for (let x = 0.62; x < 0.9; x += 0.09) g.rect(x, 0.23, 0.025, 0.32, 'rgba(240, 236, 224, 0.55)');
  },
  'wash-bunting'(g) {
    g.line(0, 0.14, 0.5, 0.25, '#2f3442', 0.011); g.line(0.5, 0.25, 1, 0.14, '#2f3442', 0.011);
    for (let i = 0; i < 6; i++) { const x = 0.04 + i * 0.163; const y = 0.14 + 0.11 * (1 - Math.abs(x + 0.06 - 0.5) * 2); g.poly([[x, y], [x + 0.12, y + 0.006], [x + 0.06, y + 0.17]], ['#a9534a', '#e8dcbc', '#46766c', '#d9b45e', '#46607c'][i % 5]); }
  },

  // ---- lamps under floors ----
  'lamp-hang'(g) { g.line(0.16, 0, 0.16, 0.2, '#2b303c', 0.014); g.disc(0.16, 0.34, 0.15, 'rgba(244, 208, 130, 0.22)'); g.poly([[0.12, 0.19], [0.2, 0.19], [0.29, 0.31], [0.03, 0.31]], '#2f4a46'); g.rect(0.03, 0.3, 0.26, 0.018, '#6f938a'); g.disc(0.16, 0.34, 0.038, '#f8e0a0'); },
  'lamp-lantern'(g) { g.line(0.13, 0, 0.13, 0.16, '#2b303c', 0.012); g.disc(0.13, 0.31, 0.125, 'rgba(244, 208, 130, 0.22)'); g.poly([[0.13, 0.13], [0.23, 0.2], [0.03, 0.2]], '#2b303c'); g.rect(0.055, 0.2, 0.15, 0.22, '#f2cf86'); g.rect(0.055, 0.2, 0.15, 0.022, '#2b303c'); g.rect(0.055, 0.4, 0.15, 0.025, '#2b303c'); for (const x of [0.055, 0.12, 0.19]) g.rect(x, 0.2, 0.015, 0.22, '#2b303c'); g.disc(0.13, 0.45, 0.018, '#2b303c'); },

  // ---- roofs ----
  'garden-green'(g) {
    for (let i = 0; i < 34; i++) g.disc(0.04 + unit('gx', i) * 0.92, 0.28 + unit('gy', i) * 0.24, 0.05 + unit('gr', i) * 0.08, ['#46664a', '#5b7f55', '#739260', '#3a5540'][i % 4]);
    for (let i = 0; i < 9; i++) g.disc(0.06 + unit('gbx', i) * 0.88, 0.24 + unit('gby', i) * 0.22, 0.02, i % 2 ? '#d9727a' : '#e8c46e');
    g.rect(0, 0.5, 1, 0.2, '#9a6a4c'); g.rect(0, 0.5, 1, 0.035, '#c99a6a'); for (let x = 0.08; x < 1; x += 0.25) g.rect(x, 0.545, 0.012, 0.15, '#6f4a35');
  },
  'garden-pergola'(g) {
    for (const x of [0.04, 0.54]) { g.rect(x, 0.14, 0.05, 0.81, '#7a5136'); g.rect(x, 0.14, 0.014, 0.81, '#b5855c'); }
    g.rect(0, 0.1, 1, 0.065, '#8a5d3d'); g.rect(0, 0.1, 1, 0.014, '#c99a6a'); for (let x = 0.02; x < 1; x += 0.125) g.rect(x, 0.05, 0.035, 0.05, '#7a5136');
    for (let i = 0; i < 30; i++) g.disc(0.03 + unit('px', i) * 0.94, 0.1 + unit('py', i) ** 2 * 0.24, 0.028 + unit('pr', i) * 0.032, ['#46664a', '#5b7f55', '#739260'][i % 3]);
    for (let i = 0; i < 6; i++) g.disc(0.1 + unit('pfx', i) * 0.8, 0.16 + unit('pfy', i) * 0.14, 0.018, '#a98ab4');
    g.rect(0.18, 0.68, 0.26, 0.04, '#c99a6a'); g.rect(0.2, 0.72, 0.025, 0.2, '#6f4a35'); g.rect(0.4, 0.72, 0.025, 0.2, '#6f4a35');
  },
  'roof-umbrella'(g) {
    g.rect(0.355, 0.18, 0.022, 0.72, '#d9d6cc'); const c = g.c;
    c.fillStyle = '#b05a4c'; c.beginPath(); c.moveTo(0.02, 0.36); c.quadraticCurveTo(0.37, -0.1, 0.72, 0.36); c.closePath(); c.fill();
    for (const [a, b] of [[0.14, 0.27], [0.45, 0.58]]) g.poly([[0.366, 0.13], [a, 0.36], [b, 0.36]], '#ecdfc0');
    g.disc(0.366, 0.12, 0.022, '#d9d6cc');
    g.poly([[0.55, 0.62], [0.6, 0.62], [0.68, 0.76], [0.88, 0.76], [0.88, 0.8], [0.65, 0.8]], '#3d7068'); for (const x of [0.67, 0.85]) g.rect(x, 0.79, 0.022, 0.11, '#4a5563'); g.rect(0.2, 0.7, 0.2, 0.025, '#d9d6cc');
  },
  'roof-chairs'(g) {
    for (const [x, f, d] of [[0.03, '#46607c', 1], [0.58, '#b78f3c', -1]]) { const m = x + 0.15; g.poly([[m - 0.15 * d, 0.14], [m - 0.1 * d, 0.13], [m + 0.04 * d, 0.4], [m + 0.17 * d, 0.4], [m + 0.17 * d, 0.45], [m, 0.45]], f); g.line(m - 0.04 * d, 0.4, m - 0.12 * d, 0.58, '#7a5136', 0.022); g.line(m + 0.1 * d, 0.43, m + 0.13 * d, 0.58, '#7a5136', 0.022); }
    g.rect(0.39, 0.36, 0.14, 0.025, '#d9d6cc'); g.rect(0.45, 0.38, 0.02, 0.2, '#8e999f'); g.rect(0.43, 0.28, 0.035, 0.08, '#c96d4c');
  },
  'roof-plants'(g) {
    for (const [x, w, top, f] of [[0.04, 0.2, 0.18, '#9a5a46'], [0.34, 0.24, 0.05, '#46607c'], [0.68, 0.2, 0.26, '#b78f3c']]) {
      const m = x + w / 2;
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.12 + 0.76 * (i / 8)); g.line(m, 0.45, m + Math.cos(a) * w * 0.75, 0.45 + Math.sin(a) * (0.45 - top), i % 2 ? '#547552' : '#6c8c5c', 0.032); }
      g.poly([[x, 0.43], [x + w, 0.43], [x + w * 0.82, 0.64], [x + w * 0.18, 0.64]], f); g.rect(x - 0.008, 0.42, w + 0.016, 0.035, '#e4ddca');
    }
  },
  'aerial-yagi'(g) {
    g.rect(0.25, 0.08, 0.026, 0.87, '#5d6572'); g.rect(0.05, 0.16, 0.44, 0.018, '#6f7884'); for (let i = 0; i < 6; i++) { const x = 0.07 + i * 0.08; g.rect(x, 0.06 + (i % 2) * 0.012, 0.014, 0.22 - i * 0.012, '#6f7884'); }
    g.rect(0.12, 0.42, 0.3, 0.016, '#6f7884'); for (const x of [0.14, 0.27, 0.39]) g.rect(x, 0.36, 0.013, 0.13, '#6f7884'); g.line(0.26, 0.6, 0.06, 0.93, '#5d6572', 0.008); g.line(0.26, 0.6, 0.48, 0.93, '#5d6572', 0.008);
  },
  'aerial-dish'(g) { g.line(0.3, 0.6, 0.3, 0.34, '#5d6572', 0.035); g.line(0.3, 0.46, 0.14, 0.6, '#5d6572', 0.016); g.line(0.3, 0.46, 0.46, 0.6, '#5d6572', 0.016); const c = g.c; c.save(); c.translate(0.28, 0.27); c.rotate(-0.55); c.fillStyle = '#d6d4cc'; c.beginPath(); c.ellipse(0, 0, 0.24, 0.17, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#b4b2ac'; c.beginPath(); c.ellipse(0.015, 0.015, 0.18, 0.12, 0, 0, Math.PI * 2); c.fill(); c.restore(); g.line(0.3, 0.28, 0.47, 0.12, '#5d6572', 0.012); g.disc(0.475, 0.115, 0.028, '#4a5563'); },
  'aerial-vane'(g) { const iron = '#3a4450'; g.rect(0.21, 0.14, 0.022, 0.58, iron); g.rect(0.08, 0.44, 0.28, 0.016, iron); g.disc(0.08, 0.448, 0.02, iron); g.disc(0.36, 0.448, 0.02, iron); g.rect(0.06, 0.24, 0.3, 0.018, iron); g.poly([[0.42, 0.249], [0.33, 0.2], [0.33, 0.3]], iron); g.poly([[0.02, 0.18], [0.13, 0.249], [0.02, 0.32], [0.07, 0.249]], iron); g.disc(0.22, 0.12, 0.035, '#c9a45c'); },

  // ---- on the footpath ----
  'street-bin'(g) { g.rect(0.06, 0.12, 0.25, 0.37, '#2f5246'); g.rect(0.06, 0.12, 0.05, 0.37, '#46705f'); g.rect(0.26, 0.12, 0.05, 0.37, '#233e36'); g.poly([[0.03, 0.07], [0.33, 0.07], [0.34, 0.13], [0.02, 0.13]], '#d9b445'); g.rect(0.03, 0.065, 0.3, 0.016, '#f0d476'); g.disc(0.27, 0.5, 0.05, '#1b2231'); g.disc(0.27, 0.5, 0.018, '#8e999f'); g.rect(0.08, 0.48, 0.05, 0.06, '#1b2231'); },
  'street-bench'(g) { for (const y of [0.03, 0.11]) { g.rect(0.03, y, 0.74, 0.055, '#a9774a'); g.rect(0.03, y, 0.74, 0.012, '#d6a974'); } g.rect(0.01, 0.22, 0.78, 0.05, '#b5855c'); g.rect(0.01, 0.22, 0.78, 0.012, '#dcb384'); for (const x of [0.07, 0.69]) { g.rect(x, 0.03, 0.035, 0.38, '#2f3a44'); g.rect(x - 0.02, 0.39, 0.075, 0.025, '#2f3a44'); } },
  // an Australian street posting box in feel: red, a hood over the slot, white lettering, a collection plate and a
  // dark base. No logo is copied.
  'street-postbox'(g) {
    const c = g.c;
    const body = (colour, x0, x1, top, bottom) => { c.fillStyle = colour; c.beginPath(); c.moveTo(x0, bottom); c.lineTo(x0, top + 0.09); c.quadraticCurveTo(x0, top, x0 + 0.09, top); c.lineTo(x1 - 0.09, top); c.quadraticCurveTo(x1, top, x1, top + 0.09); c.lineTo(x1, bottom); c.closePath(); c.fill(); };
    g.rect(0.07, 0.55, 0.2, 0.065, '#2f3340'); g.rect(0.04, 0.595, 0.26, 0.025, '#22252f');
    body('#c02a26', 0.035, 0.305, 0.03, 0.55);
    g.rect(0.035, 0.14, 0.05, 0.41, '#d8473c'); g.rect(0.255, 0.14, 0.05, 0.41, '#8e1f22');
    // the hood and the slot under it
    body('#cf352e', 0.015, 0.325, 0.02, 0.165); g.rect(0.015, 0.15, 0.31, 0.022, '#8e1f22'); g.rect(0.075, 0.185, 0.19, 0.032, '#241417'); g.rect(0.075, 0.217, 0.19, 0.008, '#e0675a');
    c.save(); c.scale(0.001, 0.001); c.font = '700 74px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff4e6'; c.fillText('POST', 170, 318); c.restore();
    g.rect(0.07, 0.338, 0.2, 0.012, '#fff4e6');
    g.rect(0.095, 0.385, 0.15, 0.095, '#efe6cf'); g.rect(0.11, 0.405, 0.12, 0.01, '#6d6a66'); g.rect(0.11, 0.428, 0.12, 0.01, '#6d6a66'); g.rect(0.11, 0.451, 0.08, 0.01, '#6d6a66');
  },
  // a slim alley between two buildings: shadow deepening to the ground, and the little things in it
  'alley-dark'(g) { g.rect(0, 0, 0.28, 1, 'rgba(30, 32, 54, 0.46)'); g.rect(0, 0, 0.07, 1, 'rgba(20, 20, 38, 0.3)'); g.rect(0.21, 0, 0.07, 1, 'rgba(20, 20, 38, 0.16)'); },
  'alley-bin'(g) { g.rect(0.02, 0.06, 0.13, 0.2, '#3d6152'); g.rect(0.02, 0.06, 0.035, 0.2, '#557d6a'); g.rect(0, 0.03, 0.17, 0.045, '#d9b443'); g.disc(0.13, 0.265, 0.032, '#1b2231'); },
  'alley-lamp'(g) { g.line(0.08, 0, 0.08, 0.07, '#2b303c', 0.012); g.disc(0.08, 0.12, 0.075, 'rgba(244, 208, 130, 0.3)'); g.poly([[0.045, 0.06], [0.115, 0.06], [0.15, 0.11], [0.01, 0.11]], '#2f4a46'); g.disc(0.08, 0.125, 0.026, '#fbe6ac'); },
  'alley-walk'(g) { g.rect(0, 0.06, 0.44, 0.42, '#cdbf9f'); g.rect(0, 0.02, 0.44, 0.06, '#8f4b3f'); for (const x of [0.06, 0.25]) { g.rect(x, 0.13, 0.13, 0.2, '#efe6cf'); g.rect(x + 0.015, 0.145, 0.1, 0.17, '#35506a'); g.rect(x + 0.058, 0.145, 0.012, 0.17, '#efe6cf'); } g.rect(0, 0.4, 0.44, 0.08, '#a8987c'); g.poly([[0, 0.48], [0.12, 0.48], [0, 0.56]], '#4a3a30'); g.poly([[0.44, 0.48], [0.32, 0.48], [0.44, 0.56]], '#4a3a30'); },
  'alley-washing'(g) { g.line(0, 0.04, 0.34, 0.08, '#2b303c', 0.008); g.poly([[0.05, 0.05], [0.14, 0.06], [0.13, 0.22], [0.06, 0.2]], '#e8e2d0'); g.poly([[0.16, 0.062], [0.22, 0.068], [0.23, 0.26], [0.17, 0.27]], '#b4544a'); g.poly([[0.25, 0.07], [0.31, 0.076], [0.3, 0.18], [0.26, 0.19]], '#5f87a8'); },
  'street-phone'(g) { g.poly([[0.02, 0.14], [0.06, 0.04], [0.46, 0.04], [0.5, 0.14]], '#d98c3c'); g.rect(0.06, 0.035, 0.4, 0.022, '#f0b46a'); g.rect(0.04, 0.14, 0.44, 0.08, '#2f5878'); g.rect(0.1, 0.165, 0.32, 0.028, '#e8e4d8'); for (const x of [0.05, 0.44]) { g.rect(x, 0.22, 0.032, 0.72, '#8e999f'); g.rect(x, 0.22, 0.009, 0.72, '#c9d2d5'); } g.rect(0.085, 0.22, 0.355, 0.52, 'rgba(150, 196, 204, 0.42)'); g.rect(0.19, 0.34, 0.15, 0.2, '#39424e'); g.rect(0.21, 0.36, 0.11, 0.05, '#7c8a94'); g.line(0.215, 0.46, 0.17, 0.62, '#1b2231', 0.016); g.rect(0.2, 0.43, 0.05, 0.11, '#1b2231'); g.rect(0.085, 0.74, 0.355, 0.17, '#5d6b78'); g.rect(0.03, 0.93, 0.46, 0.03, '#3a4450'); },
  'street-aframe'(g) { g.line(0.06, 0.41, 0.15, 0.05, '#7a5136', 0.028); g.line(0.28, 0.41, 0.19, 0.05, '#7a5136', 0.028); g.poly([[0.08, 0.09], [0.26, 0.09], [0.29, 0.34], [0.05, 0.34]], '#2f3a44'); for (const [y, w, f] of [[0.14, 0.12, '#e8dcbc'], [0.19, 0.14, '#e8c46e'], [0.25, 0.09, '#e8dcbc']]) g.rect(0.17 - w / 2, y, w, 0.022, f); },
  'street-lamp'(g) { g.rect(0.1, 0.2, 0.042, 1.86, '#2f3a44'); g.rect(0.1, 0.2, 0.012, 1.86, '#8e9ca4'); g.rect(0.065, 1.9, 0.11, 0.18, '#2f3a44'); const c = g.c; c.strokeStyle = '#2f3a44'; c.lineWidth = 0.032; c.beginPath(); c.moveTo(0.12, 0.22); c.quadraticCurveTo(0.14, 0.04, 0.36, 0.1); c.stroke(); g.disc(0.39, 0.2, 0.11, 'rgba(244, 214, 144, 0.2)'); g.poly([[0.31, 0.08], [0.45, 0.1], [0.46, 0.16], [0.3, 0.15]], '#2f3a44'); g.rect(0.33, 0.15, 0.11, 0.028, '#f6e2a8'); g.disc(0.121, 0.19, 0.03, '#2f3a44'); },

  // ---- trees ----
  'tree-jacaranda'(g) {
    g.poly([[0.86, 2.3], [0.9, 1.45], [0.62, 1.02], [0.7, 0.99], [0.95, 1.3], [0.98, 0.85], [1.05, 0.86], [1.04, 1.28], [1.32, 0.95], [1.39, 1.0], [1.05, 1.5], [1.06, 2.3]], '#5a4038'); g.rect(0.9, 1.5, 0.05, 0.8, '#7d5c4c');
    for (let i = 0; i < 70; i++) { const a = unit('ja', i) * Math.PI * 2; const d = Math.sqrt(unit('jd', i)); g.disc(0.95 + Math.cos(a) * d * 0.76, 0.68 + Math.sin(a) * d * 0.5, 0.09 + unit('jr', i) * 0.12, ['#8a74ad', '#9d88bd', '#775f9a', '#b19fca'][i % 4]); }
    for (let i = 0; i < 26; i++) g.disc(0.5 + unit('jfx', i) * 0.9, 1.15 + unit('jfy', i) * 1.12, 0.012, '#9d88bd');
  },
  'tree-palm'(g) {
    for (let i = 0; i < 17; i++) { const y = 2.7 - (i + 1) * 0.115; const bend = Math.sin(i / 17 * 1.5) * 0.12; g.poly([[0.62 + bend, y], [0.76 + bend, y], [0.775 + bend, y + 0.12], [0.605 + bend, y + 0.12]], i % 2 ? '#8a6e52' : '#755a44'); }
    const c = g.c;
    for (const [ex, ey, qx, qy] of [[0.04, 0.95, 0.2, 0.3], [1.36, 1.0, 1.3, 0.34], [0.14, 0.42, 0.45, 0.14], [1.28, 0.4, 1.0, 0.1], [0.75, 0.04, 0.62, 0.3], [0.34, 1.14, 0.3, 0.62], [1.2, 1.2, 1.28, 0.66]]) {
      c.strokeStyle = ex < 0.8 ? '#547552' : '#46664a'; c.lineWidth = 0.075; c.beginPath(); c.moveTo(0.78, 0.7); c.quadraticCurveTo(qx, qy, ex, ey); c.stroke();
      for (let t = 0.25; t < 0.95; t += 0.14) { const x = (1 - t) ** 2 * 0.78 + 2 * (1 - t) * t * qx + t * t * ex; const y = (1 - t) ** 2 * 0.7 + 2 * (1 - t) * t * qy + t * t * ey; g.line(x, y, x + (ex - 0.75) * 0.08, y + 0.17 * (1 - t * 0.5), '#5b7f55', 0.022); }
    }
    g.disc(0.74, 0.74, 0.075, '#8a6e52'); g.disc(0.82, 0.78, 0.055, '#a98a5e');
  },
  'tree-frangipani'(g) {
    for (const [a, b] of [[[0.7, 1.5], [0.68, 0.95]], [[0.68, 0.98], [0.3, 0.55]], [[0.68, 0.95], [1.08, 0.56]], [[0.68, 0.95], [0.72, 0.4]]]) g.line(a[0], a[1], b[0], b[1], '#a39484', 0.085);
    for (const [x, y] of [[0.3, 0.48], [0.72, 0.32], [1.1, 0.5]]) { for (let i = 0; i < 22; i++) { const a = unit('fa', x, i) * Math.PI * 2; const d = Math.sqrt(unit('fd', y, i)); g.disc(x + Math.cos(a) * d * 0.24, y + Math.sin(a) * d * 0.17, 0.06 + unit('fr', x, i) * 0.05, ['#4c6e4c', '#648856', '#3d5a42'][i % 3]); } for (let i = 0; i < 6; i++) { const fx = x - 0.2 + unit('ffx', x, i) * 0.4; const fy = y - 0.14 + unit('ffy', y, i) * 0.26; g.disc(fx, fy, 0.035, '#f2ead4'); g.disc(fx, fy, 0.012, '#e8c04e'); } }
  },

  // ---- floors that bridge a gap or hang out from a wall ----
  'bridge-brick'(g) {
    g.rect(0, 0.12, 1, 0.07, '#e4dbc2'); g.rect(0, 0.19, 1, 0.45, '#2a3346'); g.glass(0, 0.21, 1, 0.41, 30);
    for (let x = 0; x <= 1.001; x += 0.2) g.rect(x - 0.011, 0.19, 0.022, 0.45, '#e4dbc2'); g.rect(0, 0.33, 1, 0.016, '#e4dbc2'); g.rect(0, 0.19, 1, 0.045, shadow(0.4));
    g.rect(0, 0.64, 1, 0.045, '#f1e9d2'); g.rect(0, 0.69, 1, 0.23, '#43665f');
    for (let x = 0; x < 1; x += 0.25) { g.line(x, 0.7, x + 0.25, 0.91, '#e4dbc2', 0.022); g.line(x + 0.25, 0.7, x, 0.91, '#e4dbc2', 0.022); }
    g.rect(0, 0.91, 1, 0.045, '#f1e9d2'); g.rect(0, 0.955, 1, 0.02, shadow(0.4));
  },
  'bridge-flats'(g) {
    g.rect(0, 0.13, 1, 0.5, g.grad(0, 0.13, 0, 0.63, ['#151b29', '#31364a', '#46414e'])); g.rect(0, 0.13, 1, 0.06, shadow(0.55)); g.rect(0, 0.09, 1, 0.045, '#e4ddca');
    for (const x of [0.02, 0.5]) g.rect(x, 0.13, 0.035, 0.5, '#c9c1ac'); g.rect(0, 0.46, 1, 0.025, '#8e999f');
    g.rect(0, 0.62, 1, 0.34, '#ddd4bd');
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = i / 6 + 0.015; const y = 0.65 + r * 0.145; g.rect(x, y, 0.137, 0.125, '#c8bea6'); g.disc(x + 0.068, y + 0.062, 0.042, '#363a4c'); g.rect(x + 0.062, y + 0.014, 0.012, 0.096, '#c8bea6'); }
    g.rect(0, 0.62, 1, 0.025, '#f4eedd'); g.rect(0, 0.95, 1, 0.025, shadow(0.4));
  },
  'bridge-office'(g) {
    g.rect(0, 0.07, 1, 0.86, '#2c3648'); g.glass(0, 0.11, 1, 0.78, 32);
    for (let x = 0; x <= 1.001; x += 0.5) g.rect(x - 0.014, 0.07, 0.028, 0.86, '#c6cdcd');
    for (const x of [0, 0.5]) { g.line(x, 0.89, x + 0.5, 0.11, '#aeb8bc', 0.024); g.line(x, 0.89, x + 0.5, 0.11, '#e3e9ea', 0.007); }
    g.rect(0, 0.07, 1, 0.045, '#dde1de'); g.rect(0, 0.885, 1, 0.055, '#dde1de'); g.rect(0, 0.94, 1, 0.02, shadow(0.45));
  },
  'over-brick'(g) {
    g.rect(0.02, 0.07, 0.96, 0.9, '#e2d8bd'); for (let y = 0.09; y < 0.96; y += 0.052) g.rect(0.02, y, 0.96, 0.009, '#bdb091');
    g.rect(0.06, 0.22, 0.9, 0.45, shadow(0.25)); g.rect(0.05, 0.2, 0.9, 0.45, '#f1e9d2');
    for (let i = 0; i < 3; i++) { const x = 0.075 + i * 0.29; g.rect(x, 0.225, 0.27, 0.4, '#243044'); for (let y = 0.23; y < 0.6; y += 0.058) g.pane(x + 0.008, y, 0.254, 0.04, g.grad(0, y, 0, y + 0.04, ['#9cb8bb', '#4a6a7b'])); }
    g.rect(0.02, 0.06, 0.96, 0.05, '#8a3d3c'); g.rect(0.02, 0.06, 0.96, 0.012, '#c07668'); g.rect(0.02, 0.65, 0.96, 0.035, '#f6f0dc'); g.rect(0.02, 0.685, 0.96, 0.02, shadow(0.35)); g.rect(0.02, 0.06, 0.014, 0.91, light(0.5)); g.rect(0.955, 0.06, 0.025, 0.91, shadow(0.35));
  },
  'over-flats'(g) {
    g.rect(0.03, 0.09, 0.95, 0.88, '#ddd6c2'); g.window(0.07, 0.17, 0.86, 0.43, { frame: '#c5cacb', rim: 0.018, across: 3, down: 0, seed: 34 }); g.rect(0.09, 0.19, 0.2, 0.39, 'rgba(191, 154, 82, 0.75)');
    g.rect(0.03, 0.66, 0.95, 0.2, '#6e8f9c'); g.rect(0.03, 0.66, 0.95, 0.016, '#b5ccd1'); for (let x = 0.12; x < 0.95; x += 0.17) g.rect(x, 0.68, 0.012, 0.18, '#53727f');
    g.rect(0.03, 0.09, 0.95, 0.035, '#f4eedd'); g.rect(0.03, 0.09, 0.016, 0.88, light(0.5)); g.rect(0.95, 0.09, 0.03, 0.88, shadow(0.32));
  },
  'over-office'(g) {
    g.rect(0.02, 0.06, 0.97, 0.91, '#c9cfcf'); g.rect(0.075, 0.115, 0.86, 0.8, '#2c3648'); g.glass(0.09, 0.13, 0.83, 0.77, 36);
    for (const x of [0.36, 0.64]) g.rect(x, 0.115, 0.018, 0.8, '#aab4b8'); g.rect(0.075, 0.64, 0.86, 0.018, '#aab4b8'); g.rect(0.09, 0.13, 0.83, 0.06, shadow(0.45));
    g.rect(0.02, 0.06, 0.97, 0.02, '#eef1ee'); g.rect(0.955, 0.06, 0.035, 0.91, shadow(0.3));
  },

  // ---- more windows ----
  'win-triple'(g) {
    g.rect(0.14, 0.14, 0.76, 0.07, shadow(0.22)); g.rect(0.11, 0.12, 0.78, 0.065, '#d9c9a6');
    g.window(0.13, 0.2, 0.74, 0.5, { across: 2, down: 0, seed: 50 }); g.rect(0.13, 0.32, 0.74, 0.016, FRAME); g.sill(0.09, 0.7, 0.82);
  },
  'win-french'(g) {
    g.rect(0.255, 0.1, 0.52, 0.07, shadow(0.22)); g.rect(0.23, 0.085, 0.54, 0.065, '#d9c9a6');
    g.window(0.27, 0.15, 0.46, 0.8, { across: 1, down: 0, seed: 51 }); g.rect(0.27, 0.33, 0.46, 0.022, FRAME); g.rect(0.29, 0.76, 0.2, 0.17, '#5a7d76'); g.rect(0.51, 0.76, 0.2, 0.17, '#5a7d76'); g.disc(0.47, 0.66, 0.011, '#e0bd6c'); g.disc(0.53, 0.66, 0.011, '#e0bd6c');
  },
  'win-round'(g) {
    g.disc(0.52, 0.46, 0.215, shadow(0.25)); g.disc(0.5, 0.44, 0.22, '#d9c9a6'); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.line(0.5 + Math.cos(a) * 0.17, 0.44 + Math.sin(a) * 0.17, 0.5 + Math.cos(a) * 0.22, 0.44 + Math.sin(a) * 0.22, '#a8977a'); }
    g.disc(0.5, 0.44, 0.165, FRAME); const c = g.c; c.save(); c.beginPath(); c.arc(0.5, 0.44, 0.14, 0, Math.PI * 2); c.clip(); g.glass(0.36, 0.3, 0.28, 0.28, 52); g.rect(0.36, 0.3, 0.28, 0.05, shadow(0.4)); c.restore(); g.rect(0.492, 0.29, 0.016, 0.3, FRAME); g.rect(0.35, 0.432, 0.3, 0.016, FRAME);
  },
  'win-small'(g) { g.rect(0.33, 0.2, 0.4, 0.055, shadow(0.22)); g.rect(0.31, 0.185, 0.38, 0.055, '#d9c9a6'); g.window(0.35, 0.25, 0.3, 0.36, { across: 0, down: 1, seed: 53 }); g.sill(0.31, 0.61, 0.38); },
  'win-wide'(g) {
    g.window(0.09, 0.16, 0.82, 0.78, { frame: '#c5cacb', rim: 0.02, across: 2, down: 0, seed: 54 }); g.poly([[0.11, 0.18], [0.3, 0.18], [0.22, 0.52], [0.24, 0.92], [0.11, 0.92]], '#b8a06a'); g.poly([[0.89, 0.18], [0.72, 0.18], [0.78, 0.92], [0.89, 0.92]], '#a9674f');
    for (const x of [0.14, 0.18, 0.84]) g.line(x, 0.19, x - 0.015, 0.9, shadow(0.3), 0.012); g.rect(0.07, 0.94, 0.86, 0.03, '#d8d0bb');
  },
  'win-awning'(g) {
    g.window(0.2, 0.25, 0.6, 0.45, { frame: '#c5cacb', rim: 0.02, across: 1, down: 0, seed: 55 });
    g.poly([[0.2, 0.4], [0.8, 0.4], [0.86, 0.55], [0.14, 0.55]], '#c5cacb'); g.poly([[0.23, 0.42], [0.77, 0.42], [0.82, 0.53], [0.18, 0.53]], '#6f8f99'); g.line(0.3, 0.43, 0.26, 0.52, 'rgba(230, 244, 242, 0.5)', 0.02); g.rect(0.14, 0.55, 0.72, 0.02, shadow(0.45)); g.sill(0.17, 0.7, 0.66, '#e4ddca');
  },
  'win-punched'(g) {
    g.poly([[0.24, 0.18], [0.76, 0.18], [0.7, 0.25], [0.3, 0.25]], shadow(0.5)); g.poly([[0.24, 0.18], [0.3, 0.25], [0.3, 0.64], [0.24, 0.72]], shadow(0.35)); g.poly([[0.76, 0.18], [0.76, 0.72], [0.7, 0.64], [0.7, 0.25]], light(0.35)); g.poly([[0.24, 0.72], [0.3, 0.64], [0.7, 0.64], [0.76, 0.72]], light(0.65));
    g.rect(0.3, 0.25, 0.4, 0.39, '#39465b'); g.glass(0.32, 0.27, 0.36, 0.35, 56); g.rect(0.32, 0.27, 0.36, 0.05, shadow(0.45)); g.rect(0.495, 0.25, 0.012, 0.39, '#aab4b8');
  },
  'win-curtain'(g) {
    g.rect(0, 0, 1, 1, '#2f3c50'); g.glass(0, 0.02, 1, 0.66, 57); g.glass(0, 0.7, 1, 0.28, 58); g.rect(0, 0.7, 1, 0.28, 'rgba(40, 52, 74, 0.4)');
    for (let x = 0; x <= 1.001; x += 0.3333) g.rect(x - 0.009, 0, 0.018, 1, '#b9c3c8'); g.rect(0, 0, 1, 0.014, '#cdd5d6'); g.rect(0, 0.675, 1, 0.02, '#b9c3c8'); g.rect(0, 0.98, 1, 0.02, '#8e9aa4');
  },
  'win-fins'(g) {
    g.rect(0.04, 0.1, 0.92, 0.74, '#323d4e'); g.glass(0.05, 0.11, 0.9, 0.72, 59); g.rect(0.05, 0.11, 0.9, 0.05, shadow(0.4));
    for (const x of [0.1, 0.36, 0.62, 0.88]) { g.rect(x + 0.03, 0.11, 0.05, 0.74, shadow(0.35)); g.rect(x - 0.025, 0.06, 0.055, 0.82, '#e6e3da'); g.rect(x - 0.025, 0.06, 0.014, 0.82, '#ffffff'); g.rect(x + 0.016, 0.06, 0.014, 0.82, '#aaa8a6'); }
    g.rect(0.02, 0.85, 0.96, 0.03, '#d3d0c8');
  },
  'win-deco'(g) {
    const c = g.c; const arch = (inset, fill, dx = 0) => { c.fillStyle = fill; c.beginPath(); c.moveTo(0.22 + inset + dx, 0.76 - inset * 0.6 + dx); c.lineTo(0.22 + inset + dx, 0.4 + dx); c.arc(0.5 + dx, 0.4 + dx, 0.28 - inset, Math.PI, 0); c.lineTo(0.78 - inset + dx, 0.76 - inset * 0.6 + dx); c.closePath(); c.fill(); };
    arch(0, shadow(0.3), 0.025); arch(0, '#d6b3a2'); arch(0.045, '#8f6f78'); arch(0.07, '#323d4e');
    c.save(); c.beginPath(); c.moveTo(0.31, 0.7); c.lineTo(0.31, 0.4); c.arc(0.5, 0.4, 0.19, Math.PI, 0); c.lineTo(0.69, 0.7); c.closePath(); c.clip(); g.glass(0.3, 0.2, 0.4, 0.52, 60); c.restore();
    g.rect(0.492, 0.21, 0.016, 0.5, '#d3d9da'); g.rect(0.31, 0.41, 0.38, 0.016, '#d3d9da'); g.poly([[0.455, 0.1], [0.545, 0.1], [0.525, 0.2], [0.475, 0.2]], '#6f8f99'); g.rect(0.2, 0.76, 0.6, 0.045, '#d6b3a2');
  },

  // ---- blank bays with a little interest (tinted) ----
  'panel-recess'(g) {
    g.rect(0.13, 0.13, 0.74, 0.72, '#dedada'); g.rect(0.13, 0.13, 0.74, 0.035, '#8f8892'); g.rect(0.13, 0.13, 0.028, 0.72, '#a39da6'); g.rect(0.13, 0.82, 0.74, 0.03, '#ffffff'); g.rect(0.845, 0.13, 0.025, 0.72, '#f6f2ee');
    g.rect(0.21, 0.22, 0.58, 0.54, '#ece8e6'); g.fleck('panel', 90, 0.22, 0.23, 0.56, 0.52, 'rgba(96, 84, 90, 0.18)', 0.012); g.rect(0.21, 0.22, 0.58, 0.014, '#b9b2ba');
  },
  'panel-breeze'(g) {
    g.rect(0.07, 0.06, 0.86, 0.9, '#f1ede9');
    for (let row = 0; row < 5; row++) for (let i = 0; i < 5; i++) { const x = 0.095 + i * 0.164; const y = 0.085 + row * 0.172; g.rect(x, y, 0.148, 0.156, '#e3dfdc'); g.disc(x + 0.074, y + 0.078, 0.052, '#55505f'); g.disc(x + 0.084, y + 0.088, 0.03, '#393644'); g.rect(x + 0.068, y + 0.016, 0.012, 0.125, '#e3dfdc'); g.rect(x + 0.012, y + 0.072, 0.125, 0.012, '#e3dfdc'); }
    g.rect(0.07, 0.06, 0.86, 0.018, '#ffffff'); g.rect(0.07, 0.945, 0.86, 0.018, '#8f8892');
  },
  'panel-slats'(g) {
    g.rect(0.08, 0.1, 0.84, 0.82, '#6d6873');
    for (let x = 0.095; x < 0.9; x += 0.075) { g.rect(x, 0.1, 0.052, 0.82, '#e8e4e2'); g.rect(x, 0.1, 0.012, 0.82, '#ffffff'); g.rect(x + 0.04, 0.1, 0.012, 0.82, '#aaa4ac'); }
    for (const y of [0.1, 0.5, 0.9]) { g.rect(0.06, y, 0.88, 0.025, '#f4f0ee'); g.rect(0.06, y + 0.025, 0.88, 0.012, '#827c86'); }
  },

  // ---- balconies, window boxes and sunshades ----
  'balc-lace'(g) {
    const iron = '#26403c'; const pale = '#6f938a';
    g.rect(0, 0.42, 1, 0.07, '#d8cdb2'); g.rect(0, 0.485, 1, 0.03, shadow(0.55));
    g.rect(0, 0.07, 1, 0.034, iron); g.rect(0, 0.07, 1, 0.009, pale); g.rect(0, 0.39, 1, 0.03, iron); g.rect(0, 0.17, 1, 0.012, iron);
    for (let i = 0; i < 8; i++) { const x = i * 0.125 + 0.0625; g.line(x, 0.1, x, 0.4, iron, 0.012); const c = g.c; c.strokeStyle = iron; c.lineWidth = 0.011; c.beginPath(); c.arc(x, 0.285, 0.044, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(x + 0.062, 0.135, 0.028, 0, Math.PI * 2); c.stroke(); g.disc(x, 0.285, 0.012, pale); }
    for (const x of [0, 0.5]) { g.rect(x + 0.004, 0.02, 0.028, 0.41, iron); g.disc(x + 0.018, 0.035, 0.022, iron); }
  },
  'balc-timber'(g) {
    g.rect(0, 0.42, 1, 0.075, '#6d4a33'); g.rect(0, 0.42, 1, 0.014, '#b58a62'); g.rect(0, 0.49, 1, 0.025, shadow(0.5));
    for (const x of [0, 0.333, 0.666]) { g.line(x + 0.03, 0.14, x + 0.333, 0.4, '#efe6cf', 0.026); g.line(x + 0.333, 0.14, x + 0.03, 0.4, '#efe6cf', 0.026); g.rect(x, 0.07, 0.04, 0.35, '#e5dabd'); g.rect(x + 0.028, 0.07, 0.012, 0.35, '#b5a888'); }
    g.rect(0, 0.09, 1, 0.045, '#f6efdb'); g.rect(0, 0.135, 1, 0.014, '#a99b7c'); g.rect(0, 0.39, 1, 0.025, '#e5dabd');
  },
  'balc-steel'(g) {
    g.rect(0, 0.42, 1, 0.07, '#cfc9b8'); g.rect(0, 0.42, 1, 0.014, '#eee8d6'); g.rect(0, 0.485, 1, 0.03, shadow(0.55));
    g.rect(0.02, 0.16, 0.96, 0.24, 'rgba(120, 170, 176, 0.5)'); g.poly([[0.2, 0.16], [0.34, 0.16], [0.2, 0.4], [0.08, 0.4]], 'rgba(226, 244, 240, 0.35)');
    for (let x = 0; x <= 1.001; x += 0.25) { g.rect(x - 0.01, 0.1, 0.02, 0.32, '#47525f'); g.rect(x - 0.01, 0.1, 0.006, 0.32, '#bcc6ca'); } g.rect(0, 0.09, 1, 0.035, '#566271'); g.rect(0, 0.09, 1, 0.01, '#d3dbdd');
  },
  'balc-solid'(g) {
    g.rect(0, 0.13, 1, 0.3, '#e6e2e0'); g.rect(0, 0.09, 1, 0.055, '#ffffff'); g.rect(0, 0.145, 1, 0.018, '#a29ca6'); g.rect(0, 0.43, 1, 0.06, '#c4bec4'); g.rect(0, 0.485, 1, 0.032, shadow(0.55));
    for (const x of [0.05, 0.55]) { g.rect(x, 0.22, 0.4, 0.14, '#d3cdd1'); g.rect(x, 0.22, 0.4, 0.014, '#9f98a2'); g.rect(x, 0.35, 0.4, 0.012, '#f8f4f2'); }
  },
  'balc-planter'(g) {
    g.rect(0, 0.42, 1, 0.07, '#cfc9b8'); g.rect(0, 0.485, 1, 0.03, shadow(0.5));
    g.rect(0.04, 0.26, 0.92, 0.17, '#9a5a46'); g.rect(0.02, 0.24, 0.96, 0.04, '#c07c60'); g.rect(0.04, 0.4, 0.92, 0.03, '#6f3d32');
    for (let i = 0; i < 26; i++) { const x = 0.07 + unit('leafx', i) * 0.86; const y = 0.13 + unit('leafy', i) * 0.12; g.disc(x, y, 0.03 + unit('leafr', i) * 0.035, ['#46664a', '#5b7f55', '#739260', '#3a5540'][i % 4]); }
    for (let i = 0; i < 7; i++) g.disc(0.1 + unit('bloomx', i) * 0.8, 0.12 + unit('bloomy', i) * 0.1, 0.017, i % 2 ? '#d9a0a8' : '#e8c46e');
  },
  'window-box'(g) {
    g.rect(0.05, 0.1, 0.56, 0.09, shadow(0.35)); g.rect(0.02, 0.09, 0.56, 0.085, '#8f5442'); g.rect(0.01, 0.08, 0.58, 0.025, '#bb7a60');
    for (let i = 0; i < 18; i++) g.disc(0.06 + unit('boxx', i) * 0.48, 0.045 + unit('boxy', i) * 0.04, 0.022 + unit('boxr', i) * 0.018, ['#46664a', '#5b7f55', '#739260'][i % 3]);
    for (let i = 0; i < 6; i++) g.disc(0.08 + unit('flx', i) * 0.44, 0.035 + unit('fly', i) * 0.04, 0.012, i % 2 ? '#d9727a' : '#e8c46e');
  },
  'hood-canvas'(g) {
    g.poly([[0.06, 0.02], [0.72, 0.02], [0.77, 0.15], [0.01, 0.15]], '#f2eeea'); for (let i = 0; i < 4; i++) { const x = 0.06 + i * 0.176; g.poly([[x + 0.044, 0.02], [x + 0.11, 0.02], [x + 0.115, 0.15], [x + 0.03, 0.15]], '#b9b2ba'); }
    for (let i = 0; i < 8; i++) g.disc(0.058 + i * 0.095, 0.15, 0.047, i % 2 ? '#b9b2ba' : '#f2eeea'); g.rect(0.05, 0.015, 0.68, 0.02, '#8f8892'); g.rect(0.04, 0.2, 0.7, 0.035, shadow(0.25));
  },

  // ---- arcades between buildings ----
  'arcade-iron'(g) {
    const c = g.c; g.rect(0, 0.38, 1, 0.82, g.grad(0, 0.38, 0, 1.2, ['#2b2b3c', '#4d3f44', '#7b6048']));
    c.fillStyle = 'rgba(168, 208, 208, 0.55)'; c.beginPath(); c.moveTo(0, 0.45); c.quadraticCurveTo(0.5, -0.12, 1, 0.45); c.closePath(); c.fill();
    c.strokeStyle = '#26403c'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(0, 0.45); c.quadraticCurveTo(0.5, -0.12, 1, 0.45); c.stroke();
    for (const t of [0.18, 0.34, 0.5, 0.66, 0.82]) g.line(0.5, 0.45, t, 0.45 - 0.285 * 4 * t * (1 - t), '#26403c', 0.014);
    g.rect(0, 0.43, 1, 0.05, '#26403c'); g.rect(0, 0.43, 1, 0.012, '#7da096'); for (let x = 0.04; x < 1; x += 0.12) g.disc(x, 0.505, 0.02, '#26403c');
    for (const x of [0.1, 0.62]) { g.rect(x, 0.66, 0.28, 0.38, '#1b2231'); g.rect(x + 0.02, 0.68, 0.24, 0.34, g.grad(0, 0.68, 0, 1.02, ['#c99a5c', '#6b4a3c'])); g.rect(x + 0.13, 0.68, 0.012, 0.34, '#1b2231'); g.rect(x, 0.62, 0.28, 0.045, '#8a3d3c'); }
    g.line(0.5, 0.47, 0.5, 0.64, '#151b29', 0.012); g.disc(0.5, 0.68, 0.075, 'rgba(244, 204, 124, 0.25)'); g.disc(0.5, 0.67, 0.032, '#f6d892');
    g.rect(0, 1.1, 1, 0.1, '#a8947a'); for (let x = 0; x < 1; x += 0.125) g.poly([[x, 1.15], [x + 0.0625, 1.1], [x + 0.125, 1.15], [x + 0.0625, 1.2]], '#6d5a54');
  },
  'arcade-timber'(g) {
    g.rect(0, 0.4, 1, 0.8, g.grad(0, 0.4, 0, 1.2, ['#22273a', '#3d3a4a', '#6a5a50']));
    g.poly([[0, 0.34], [0.5, 0.12], [1, 0.34], [1, 0.42], [0.5, 0.2], [0, 0.42]], '#8a5d3d'); g.poly([[0, 0.34], [0.5, 0.12], [1, 0.34], [1, 0.355], [0.5, 0.135], [0, 0.355]], '#c99a6a');
    g.rect(0.47, 0.2, 0.06, 0.26, '#7a5136'); g.rect(0, 0.44, 1, 0.085, '#8a5d3d'); g.rect(0, 0.44, 1, 0.016, '#c99a6a'); g.rect(0, 0.51, 1, 0.025, shadow(0.5));
    for (let x = 0.02; x < 1; x += 0.1) g.line(x, 0.53, x + 0.06, 0.62, '#6f4a32', 0.014);
    g.rect(0.2, 0.74, 0.6, 0.3, '#1b2231'); for (let x = 0.22; x < 0.78; x += 0.095) { g.rect(x, 0.76, 0.06, 0.26, '#7a8c80'); g.rect(x, 0.76, 0.06, 0.01, '#b5c4b4'); }
    g.disc(0.5, 0.62, 0.028, '#f6d892'); g.rect(0, 1.1, 1, 0.1, '#8f8578'); g.rect(0, 1.1, 1, 0.016, '#bfb4a0');
  },
  'arcade-glass'(g) {
    g.rect(0, 0.42, 1, 0.78, g.grad(0, 0.42, 0, 1.2, ['#25344a', '#3f5666', '#8a7658']));
    g.poly([[0, 0.5], [0, 0.34], [1, 0.12], [1, 0.28]], 'rgba(190, 224, 224, 0.7)'); g.poly([[0.2, 0.46], [0.34, 0.26], [0.44, 0.24], [0.3, 0.44]], 'rgba(255, 255, 255, 0.35)');
    g.line(0, 0.34, 1, 0.12, '#dfe5e4', 0.03); g.line(0, 0.5, 1, 0.28, '#dfe5e4', 0.045); for (const x of [0.02, 0.34, 0.66]) g.line(x, 0.34 - x * 0.22, x, 0.5 - x * 0.22, '#dfe5e4', 0.016);
    for (const x of [0.08, 0.38, 0.68]) { g.rect(x, 0.66, 0.24, 0.44, 'rgba(18, 26, 40, 0.75)'); g.rect(x + 0.015, 0.68, 0.21, 0.4, 'rgba(160, 196, 200, 0.28)'); g.rect(x + 0.112, 0.66, 0.012, 0.44, '#9fadb2'); }
    g.rect(0, 0.6, 1, 0.03, '#e8c479'); g.rect(0, 1.1, 1, 0.1, '#b9b6ae'); for (let x = 0; x < 1; x += 0.25) g.rect(x, 1.1, 0.008, 0.1, '#8d8a84');
  },
  'arcade-post'(g) { g.rect(0.03, 0.4, 0.055, 0.62, '#2d3a44'); g.rect(0.03, 0.4, 0.016, 0.62, '#8e9ca4'); g.rect(0, 0.38, 0.12, 0.05, '#2d3a44'); g.rect(0, 0.38, 0.12, 0.012, '#aab6bc'); g.rect(0.01, 0.97, 0.1, 0.05, '#2d3a44'); },

  // ---- passages under a floor ----
  'tunnel-mid'(g) {
    g.rect(0, 0, 1, 1, g.grad(0, 0, 0, 1, ['#0f1320', '#1e2233', '#3a3440']));
    g.rect(0, 0, 1, 0.09, '#5b5560'); g.rect(0, 0.09, 1, 0.022, shadow(0.8)); g.rect(0, 0.015, 1, 0.012, '#8d8590');
    g.disc(0.5, 0.25, 0.2, 'rgba(240, 200, 120, 0.1)'); g.disc(0.5, 0.25, 0.09, 'rgba(240, 200, 120, 0.16)'); g.disc(0.5, 0.17, 0.025, '#f4d690'); g.rect(0.48, 0.11, 0.04, 0.04, '#2b2f3e');
    for (const y of [0.45, 0.6, 0.75]) g.rect(0, y, 1, 0.008, 'rgba(140, 130, 150, 0.14)'); g.rect(0, 0.88, 1, 0.12, '#4c4650'); g.rect(0, 0.88, 1, 0.014, '#7d7480');
  },
  'tunnel-arch'(g) {
    const c = g.c; c.fillStyle = '#e4dfdd'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0.46, 0); c.lineTo(0.46, 0.1); c.quadraticCurveTo(0.13, 0.16, 0.12, 0.56); c.lineTo(0.12, 1); c.lineTo(0, 1); c.closePath(); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(0.46, 0.115); c.quadraticCurveTo(0.145, 0.175, 0.135, 0.56); c.lineTo(0.135, 1); c.stroke();
    for (const [x0, y0, x1, y1] of [[0.36, 0, 0.31, 0.14], [0.2, 0.02, 0.2, 0.22], [0.02, 0.1, 0.15, 0.34], [0, 0.42, 0.12, 0.48]]) g.line(x0, y0, x1, y1, '#aaa3ab', 0.012);
    g.rect(0, 0.56, 0.15, 0.035, '#ffffff'); g.rect(0, 0.595, 0.15, 0.014, '#8f8892'); g.rect(0, 0.93, 0.15, 0.07, '#b9b3ba');
  },
  'tunnel-square'(g) { g.rect(0, 0, 0.14, 1, '#e4dfdd'); g.rect(0, 0, 0.02, 1, '#ffffff'); g.rect(0.115, 0, 0.025, 1, '#948d96'); g.rect(0.14, 0.05, 0.1, 0.09, '#d8d3d3'); g.poly([[0.14, 0.14], [0.22, 0.14], [0.14, 0.25]], '#bdb6bd'); g.rect(0, 0.04, 0.24, 0.022, '#ffffff'); g.rect(0, 0.9, 0.16, 0.1, '#bdb6bd'); },

  // ---- skyways ----
  'sky-glass'(g) {
    g.rect(0, 0.1, 1, 0.8, '#2c3648'); g.glass(0, 0.16, 1, 0.62, 70);
    for (let x = 0; x <= 1.001; x += 0.25) g.rect(x - 0.009, 0.12, 0.018, 0.7, '#c9d1d2'); g.rect(0, 0.5, 1, 0.014, '#c9d1d2');
    g.rect(0, 0.08, 1, 0.07, '#dfe4e2'); g.rect(0, 0.08, 1, 0.018, '#ffffff'); g.rect(0, 0.78, 1, 0.1, '#aab6bc'); g.rect(0, 0.78, 1, 0.018, '#dfe4e2'); g.rect(0, 0.88, 1, 0.045, '#4a5563'); g.rect(0, 0.925, 1, 0.025, shadow(0.45));
  },
  'sky-timber'(g) {
    g.poly([[0, 0.16], [0, 0.04], [1, 0.04], [1, 0.16]], '#7b4038'); for (let x = 0; x < 1; x += 0.0625) g.rect(x, 0.045, 0.02, 0.11, '#9c574a'); g.rect(0, 0.15, 1, 0.025, '#4e2c2a');
    g.rect(0, 0.175, 1, 0.43, '#222a3c'); g.glass(0, 0.19, 1, 0.4, 71); for (let x = 0; x <= 1.001; x += 0.25) g.rect(x - 0.014, 0.175, 0.028, 0.43, '#efe6cf'); g.rect(0, 0.34, 1, 0.016, '#efe6cf');
    g.rect(0, 0.6, 1, 0.3, '#d9ceb0'); for (let x = 0.02; x < 1; x += 0.072) g.rect(x, 0.62, 0.008, 0.27, '#b3a586'); g.rect(0, 0.6, 1, 0.035, '#f6efdb'); g.rect(0, 0.88, 1, 0.055, '#6d4a33'); g.rect(0, 0.935, 1, 0.025, shadow(0.45));
  },
  'sky-concrete'(g) {
    g.rect(0, 0.1, 1, 0.8, '#c2bcae'); g.rect(0, 0.1, 1, 0.09, '#ddd7c6'); g.rect(0, 0.1, 1, 0.018, '#f2ecda'); g.rect(0, 0.19, 1, 0.02, shadow(0.4));
    for (const x of [0.1, 0.6]) { g.rect(x, 0.3, 0.3, 0.32, '#8f897f'); g.rect(x + 0.018, 0.32, 0.264, 0.28, '#273146'); g.glass(x + 0.03, 0.335, 0.24, 0.25, 72); }
    g.rect(0, 0.72, 1, 0.014, '#938d82'); g.rect(0, 0.87, 1, 0.06, '#8f897f'); g.rect(0, 0.93, 1, 0.025, shadow(0.45)); g.fleck('skyc', 60, 0, 0.12, 1, 0.74, 'rgba(70, 60, 60, 0.2)');
  },
  'sky-brace'(g) { g.line(0.04, 0.32, 0.31, 0.06, '#39424e', 0.05); g.line(0.034, 0.31, 0.3, 0.054, '#9ba6ad', 0.012); g.rect(0, 0.02, 0.05, 0.32, '#4a5563'); g.rect(0, 0.02, 0.34, 0.045, '#4a5563'); g.rect(0, 0.02, 0.34, 0.012, '#bcc6ca'); g.disc(0.045, 0.31, 0.024, '#2d3440'); g.disc(0.3, 0.06, 0.02, '#2d3440'); },

  // ---- balconies out into a gap (drawn for a wall on the left) ----
  'side-lace'(g) {
    const iron = '#26403c'; g.line(0.02, 0.61, 0.27, 0.47, iron, 0.028); g.rect(0, 0.43, 0.36, 0.055, '#d8cdb2'); g.rect(0, 0.48, 0.36, 0.022, shadow(0.55));
    g.rect(0, 0.1, 0.36, 0.03, iron); g.rect(0, 0.4, 0.36, 0.028, iron); for (let x = 0.06; x < 0.36; x += 0.1) { g.line(x, 0.12, x, 0.42, iron, 0.012); const c = g.c; c.strokeStyle = iron; c.lineWidth = 0.01; c.beginPath(); c.arc(x, 0.29, 0.036, 0, Math.PI * 2); c.stroke(); } g.rect(0.33, 0.06, 0.028, 0.37, iron); g.disc(0.344, 0.07, 0.022, iron);
  },
  'side-solid'(g) { g.poly([[0, 0.48], [0.3, 0.48], [0, 0.61]], '#a89f8c'); g.rect(0, 0.16, 0.35, 0.28, '#ddd5c0'); g.rect(0, 0.13, 0.37, 0.05, '#f4eedc'); g.rect(0, 0.18, 0.35, 0.015, '#a89f8c'); g.rect(0.31, 0.18, 0.04, 0.26, '#b7ae99'); g.rect(0, 0.43, 0.36, 0.06, '#c3baa5'); g.rect(0, 0.485, 0.36, 0.022, shadow(0.5)); },
  'side-plants'(g) {
    g.line(0.02, 0.6, 0.24, 0.47, '#4a5563', 0.026); g.rect(0, 0.44, 0.34, 0.05, '#aab6bc'); g.rect(0, 0.485, 0.34, 0.02, shadow(0.5)); g.rect(0.31, 0.22, 0.022, 0.23, '#4a5563'); g.rect(0, 0.23, 0.35, 0.022, '#4a5563');
    g.rect(0.07, 0.34, 0.22, 0.11, '#9a5a46'); for (let i = 0; i < 16; i++) g.disc(0.06 + unit('sidex', i) * 0.25, 0.14 + unit('sidey', i) * 0.2, 0.028 + unit('sider', i) * 0.028, ['#46664a', '#5b7f55', '#739260'][i % 3]);
  },

  // ---- more ground floors ----
  'gnd-shop-roller'(g) {
    g.rect(0.05, 0.28, 0.9, 0.06, '#d8cbaa'); g.rect(0.07, 0.34, 0.86, 0.66, '#5a5a66'); g.rect(0.09, 0.36, 0.82, 0.1, '#8b8f96'); g.rect(0.09, 0.36, 0.82, 0.016, '#c4c8cc');
    for (let y = 0.46; y < 0.975; y += 0.043) { g.rect(0.1, y, 0.8, 0.03, '#a2a6aa'); g.rect(0.1, y, 0.8, 0.007, '#cfd2d4'); g.rect(0.1, y + 0.03, 0.8, 0.013, '#6d7078'); }
    g.rect(0.47, 0.9, 0.06, 0.035, '#3a3a46'); g.poly([[0.2, 0.55], [0.34, 0.55], [0.25, 0.75], [0.14, 0.75]], 'rgba(120, 60, 60, 0.2)'); g.rect(0.07, 0.975, 0.86, 0.025, '#bdb4a2');
  },
  'gnd-garage'(g) {
    g.rect(0.08, 0.22, 0.84, 0.065, '#e4ddca'); g.rect(0.08, 0.285, 0.84, 0.025, shadow(0.4)); g.rect(0.1, 0.31, 0.8, 0.69, '#4f5560');
    for (let y = 0.33; y < 0.96; y += 0.165) { g.rect(0.13, y, 0.74, 0.15, '#a9b0b2'); g.rect(0.13, y, 0.74, 0.016, '#d5dadb'); g.rect(0.13, y + 0.134, 0.74, 0.016, '#727a80'); for (const x of [0.2, 0.55]) g.rect(x, y + 0.05, 0.25, 0.055, '#979ea2'); }
    g.rect(0.47, 0.76, 0.06, 0.018, '#39404a'); g.rect(0.1, 0.985, 0.8, 0.015, '#8f8578');
  },
  'gnd-colonnade'(g) {
    g.rect(0, 0.06, 1, 0.94, g.grad(0, 0.06, 0, 1, ['#141a28', '#2a3144', '#554a46'])); g.rect(0, 0.06, 1, 0.07, '#b9b6ae'); g.rect(0, 0.13, 1, 0.03, shadow(0.6));
    g.pane(0.12, 0.42, 0.76, 0.5, 'rgba(100, 140, 156, 0.28)'); for (const x of [0.38, 0.62]) g.rect(x, 0.42, 0.012, 0.5, 'rgba(190, 206, 210, 0.4)'); g.rect(0.12, 0.42, 0.76, 0.012, 'rgba(190, 206, 210, 0.5)'); g.disc(0.5, 0.24, 0.035, '#f4d690'); g.disc(0.5, 0.26, 0.1, 'rgba(244, 214, 144, 0.14)');
    for (const x of [0.02, 0.84]) { g.rect(x, 0.13, 0.14, 0.87, '#c9c6bc'); g.rect(x, 0.13, 0.035, 0.87, '#ece9de'); g.rect(x + 0.11, 0.13, 0.03, 0.87, '#8f8c86'); g.rect(x - 0.012, 0.93, 0.164, 0.07, '#a9a69e'); }
    g.rect(0, 0.97, 1, 0.03, '#9d968a');
  },

  // ---- more tops (tinted) ----
  'top-brick-curve'(g) {
    const c = g.c; c.fillStyle = '#e4dedc'; c.beginPath(); c.moveTo(0, 0.58); c.lineTo(0, 0.4); c.lineTo(0.1, 0.4); c.bezierCurveTo(0.16, 0.0, 0.84, 0.0, 0.9, 0.4); c.lineTo(1, 0.4); c.lineTo(1, 0.58); c.closePath(); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, 0.415); c.lineTo(0.11, 0.415); c.bezierCurveTo(0.17, 0.035, 0.83, 0.035, 0.89, 0.415); c.lineTo(1, 0.415); c.stroke();
    g.rect(0.24, 0.3, 0.52, 0.15, '#f6f2ee'); g.rect(0.24, 0.43, 0.52, 0.02, '#9d969c'); g.disc(0.5, 0.21, 0.035, '#ffffff'); g.rect(0, 0.47, 1, 0.025, '#ffffff'); g.rect(0, 0.555, 1, 0.025, '#aaa3a8');
  },
  'top-brick-sign'(g) {
    g.rect(0, 0.07, 1, 0.53, '#e4dedc'); g.rect(0, 0.02, 1, 0.055, '#ffffff'); g.rect(0, 0.075, 1, 0.022, '#9d969c');
    g.rect(0, 0.16, 1, 0.3, '#f8f4ee'); g.rect(0, 0.15, 1, 0.018, '#8f8892'); g.rect(0, 0.455, 1, 0.022, '#ffffff'); g.fleck('signboard', 60, 0, 0.18, 1, 0.26, 'rgba(120, 100, 90, 0.2)', 0.014);
    for (let x = 0.03; x < 1; x += 0.125) g.rect(x, 0.51, 0.05, 0.035, '#c9c2c6'); g.rect(0, 0.575, 1, 0.025, '#aaa3a8');
  },
  'top-flats-breeze'(g) { g.rect(0, 0.03, 1, 0.31, '#e4e0de'); for (let i = 0; i < 6; i++) { const x = i / 6 + 0.014; g.rect(x, 0.09, 0.139, 0.17, '#f0ece9'); g.disc(x + 0.07, 0.175, 0.05, '#5a5563'); g.rect(x + 0.064, 0.1, 0.012, 0.15, '#f0ece9'); } g.rect(0, 0, 1, 0.055, '#ffffff'); g.rect(0, 0.055, 1, 0.018, '#948d96'); g.rect(0, 0.29, 1, 0.05, '#c4bec4'); },
  'top-office-glass'(g) {
    g.rect(0, 0.12, 1, 0.5, '#dcdcda'); g.rect(0, 0.17, 1, 0.36, '#3c4a5c'); g.rect(0.0, 0.19, 1, 0.32, g.grad(0, 0.19, 0, 0.51, ['#4a6478', '#94b0b2'])); g.poly([[0.2, 0.19], [0.38, 0.19], [0.22, 0.51], [0.06, 0.51]], 'rgba(255, 255, 255, 0.22)');
    for (let x = 0; x <= 1.001; x += 0.25) g.rect(x - 0.009, 0.17, 0.018, 0.36, '#e8e8e4'); g.rect(0, 0.04, 1, 0.09, '#e6e6e2'); g.rect(0, 0.04, 1, 0.022, '#ffffff'); g.rect(0, 0.125, 1, 0.02, '#8d8d98'); g.rect(0, 0.58, 1, 0.04, '#b9b9c0');
  },
  'top-office-plant'(g) { g.rect(0.06, 0.08, 0.88, 0.34, '#cfcfd2'); g.rect(0.04, 0.04, 0.92, 0.055, '#ffffff'); for (let y = 0.14; y < 0.38; y += 0.048) { g.rect(0.12, y, 0.76, 0.022, '#6f6f7e'); g.rect(0.12, y + 0.022, 0.76, 0.008, '#ececec'); } g.rect(0.88, 0.095, 0.06, 0.325, '#a5a5b0'); g.rect(0, 0.4, 1, 0.1, '#d4d4d6'); g.rect(0, 0.4, 1, 0.025, '#ffffff'); g.rect(0, 0.475, 1, 0.025, '#8d8d98'); },
  'top-office-point'(g) {
    g.poly([[0.04, 0.55], [0.5, 0.04], [0.96, 0.55]], '#d6d4d4'); const c = g.c; c.strokeStyle = '#ffffff'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.05, 0.54); c.lineTo(0.5, 0.055); c.lineTo(0.95, 0.54); c.stroke();
    g.disc(0.5, 0.37, 0.11, '#ffffff'); g.disc(0.5, 0.37, 0.078, '#6a6a7a'); g.rect(0.493, 0.29, 0.014, 0.16, '#d6d4d4'); g.rect(0.42, 0.363, 0.16, 0.014, '#d6d4d4'); g.rect(0, 0.54, 1, 0.18, '#d4d4d6'); g.rect(0, 0.54, 1, 0.035, '#ffffff'); g.rect(0, 0.69, 1, 0.03, '#8d8d98'); for (let x = 0.05; x < 1; x += 0.2) g.rect(x, 0.6, 0.09, 0.065, '#b9b9c2');
  },
  'top-mast'(g) {
    const steel = '#7c7c8a'; for (const [a, b] of [[0.4, 0.485], [0.6, 0.515]]) g.line(a, 1.1, b, 0.1, steel, 0.022);
    for (let y = 1.02; y > 0.22; y -= 0.13) { const t = (1.1 - y) / 1.0; const u = (1.1 - (y - 0.13)) / 1.0; g.line(0.4 + 0.085 * t, y, 0.6 - 0.085 * u, y - 0.13, steel, 0.011); g.line(0.6 - 0.085 * t, y, 0.4 + 0.085 * u, y - 0.13, steel, 0.011); }
    g.rect(0.49, 0.02, 0.02, 0.12, steel); g.disc(0.5, 0.04, 0.028, '#ff9a8a'); g.rect(0.36, 0.42, 0.12, 0.012, steel); g.rect(0.34, 0.37, 0.022, 0.11, steel); g.rect(0.52, 0.58, 0.14, 0.012, steel); g.disc(0.68, 0.585, 0.045, steel);
    g.rect(0, 1.12, 1, 0.18, '#d4d4d6'); g.rect(0, 1.1, 1, 0.045, '#ffffff'); g.rect(0, 1.275, 1, 0.025, '#8d8d98');
  },

  // ---- ground floor ----
  'gnd-shop'(g) {
    g.rect(0.045, 0.3, 0.93, 0.7, shadow(0.3));
    g.rect(0.05, 0.28, 0.9, 0.06, '#d8cbaa'); g.rect(0.07, 0.34, 0.86, 0.49, FRAME);
    g.pane(0.095, 0.365, 0.81, 0.44, g.grad(0, 0.365, 0, 0.8, ['#161d2b', '#2d3140', '#4a3f3c']));
    g.disc(0.33, 0.47, 0.13, 'rgba(240, 196, 120, 0.16)'); g.disc(0.33, 0.47, 0.03, '#efcf8c'); g.line(0.33, 0.365, 0.33, 0.44, INK);
    g.poly([[0.55, 0.365], [0.7, 0.365], [0.45, 0.805], [0.3, 0.805]], 'rgba(210, 228, 230, 0.12)');
    g.rect(0.49, 0.34, 0.018, 0.49, FRAME); g.rect(0.07, 0.43, 0.86, 0.016, FRAME);
    g.rect(0.07, 0.83, 0.86, 0.17, '#2f5a55'); for (let x = 0.07; x < 0.92; x += 0.086) g.rect(x + 0.004, 0.845, 0.077, 0.13, '#3a6d66'); g.rect(0.07, 0.83, 0.86, 0.018, '#8bb0a6');
  },
  'gnd-door'(g) {
    g.rect(0.05, 0.28, 0.9, 0.06, '#d8cbaa');
    g.rect(0.25, 0.34, 0.5, 0.66, '#d8cbaa'); g.rect(0.28, 0.37, 0.44, 0.63, '#171b28');
    g.rect(0.34, 0.45, 0.34, 0.52, '#6e3f35'); g.rect(0.38, 0.49, 0.12, 0.28, '#3d5566'); g.rect(0.53, 0.49, 0.12, 0.28, '#3d5566'); g.rect(0.505, 0.45, 0.014, 0.52, '#2a1c1e');
    g.rect(0.38, 0.81, 0.12, 0.12, '#84503f'); g.rect(0.53, 0.81, 0.12, 0.12, '#84503f'); g.disc(0.49, 0.73, 0.014, '#e0bd6c'); g.disc(0.535, 0.73, 0.014, '#e0bd6c');
    g.rect(0.34, 0.39, 0.34, 0.045, '#e8c479'); g.poly([[0.28, 0.37], [0.34, 0.45], [0.34, 0.97], [0.28, 1]], '#252a3a');
    g.rect(0.22, 0.965, 0.56, 0.035, '#bdb4a2');
    for (const x of [0.08, 0.81]) { g.rect(x + 0.02, 0.43, 0.11, 0.37, shadow(0.3)); g.window(x, 0.41, 0.11, 0.36, { rim: 0.015, across: 0, down: 1, seed: 13 }); }
  },
  'gnd-shop-split'(g) {
    g.rect(0.05, 0.28, 0.9, 0.06, '#d8cbaa');
    g.rect(0.075, 0.355, 0.55, 0.5, shadow(0.3)); g.rect(0.06, 0.34, 0.54, 0.49, FRAME); g.pane(0.082, 0.362, 0.496, 0.446, g.grad(0, 0.36, 0, 0.8, ['#171e2c', '#313446', '#4d433f']));
    for (const [x, w, h, f] of [[0.12, 0.11, 0.2, '#6d5962'], [0.26, 0.07, 0.13, '#8b7a50'], [0.37, 0.15, 0.09, '#50666b']]) { g.rect(x, 0.808 - h, w, h, f); g.rect(x, 0.808 - h, w, 0.012, light(0.35)); }
    g.poly([[0.34, 0.362], [0.45, 0.362], [0.22, 0.808], [0.11, 0.808]], 'rgba(210, 228, 230, 0.13)'); g.rect(0.06, 0.44, 0.54, 0.014, FRAME);
    g.rect(0.06, 0.83, 0.54, 0.17, '#8a3f3d'); for (let x = 0.06; x < 0.59; x += 0.09) g.rect(x + 0.004, 0.846, 0.081, 0.13, '#a4504a');
    g.rect(0.65, 0.34, 0.29, 0.66, FRAME); g.rect(0.675, 0.365, 0.24, 0.635, '#171b28'); g.window(0.695, 0.45, 0.2, 0.52, { frame: '#a99f8a', rim: 0.018, across: 0, down: 1, seed: 14 }); g.rect(0.7, 0.385, 0.19, 0.045, '#e8c479'); g.disc(0.72, 0.72, 0.012, '#e0bd6c'); g.rect(0.63, 0.968, 0.33, 0.032, '#bdb4a2');
  },
  'gnd-flat-door'(g) {
    g.rect(0.3, 0.29, 0.49, 0.07, shadow(0.34)); g.rect(0.25, 0.22, 0.5, 0.065, '#e4ddca'); g.rect(0.25, 0.27, 0.5, 0.018, FRAME_SHADE);
    g.rect(0.33, 0.33, 0.34, 0.65, '#e4ddca'); g.rect(0.355, 0.355, 0.29, 0.625, '#74503c'); g.rect(0.355, 0.355, 0.29, 0.07, shadow(0.4));
    g.pane(0.4, 0.46, 0.2, 0.2, '#45606e'); g.rect(0.49, 0.46, 0.012, 0.2, '#74503c'); g.disc(0.6, 0.72, 0.016, '#e0bd6c');
    for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) { const x = 0.06 + q * 0.105; const y = 0.45 + r * 0.13; g.rect(x, y, 0.095, 0.115, '#e4ddca'); g.disc(x + 0.047, y + 0.057, 0.034, '#2a3044'); g.rect(x + 0.043, y + 0.015, 0.009, 0.085, '#e4ddca'); }
    for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { g.rect(0.73 + q * 0.11, 0.5 + r * 0.075, 0.095, 0.062, '#8f9a9c'); g.rect(0.745 + q * 0.11, 0.52 + r * 0.075, 0.062, 0.008, INK); }
    g.rect(0.27, 0.97, 0.46, 0.03, '#bdb4a2');
  },
  'gnd-house-door'(g) {
    g.rect(0.2, 0.24, 0.66, 0.07, shadow(0.34)); g.poly([[0.17, 0.2], [0.83, 0.2], [0.88, 0.28], [0.12, 0.28]], '#9c4438'); g.line(0.17, 0.235, 0.83, 0.235, shadow(0.2), 0.008);
    g.rect(0.33, 0.31, 0.34, 0.64, '#ece4cf'); g.rect(0.355, 0.335, 0.29, 0.615, '#2f5d46'); g.pane(0.41, 0.4, 0.18, 0.2, '#45606e'); g.rect(0.495, 0.4, 0.012, 0.2, '#2f5d46'); g.disc(0.6, 0.68, 0.016, '#e0bd6c');
    g.rect(0.27, 0.945, 0.46, 0.025, '#e4ddca'); g.rect(0.23, 0.97, 0.54, 0.03, '#bdb4a2');
    for (const x of [0.25, 0.72]) g.rect(x, 0.28, 0.03, 0.69, '#ece4cf');
  },
  'gnd-house-verandah'(g) {
    const post = '#efe8d8';
    g.rect(0, 0.08, 1, 0.06, '#8d979c'); g.rect(0, 0.08, 1, 0.018, '#d9dde0'); g.rect(0, 0.14, 1, 0.05, shadow(0.34));
    // iron lace frieze under the roof, and a rail with balusters
    for (let x = 0.06; x < 1; x += 0.12) { g.disc(x, 0.2, 0.045, post); g.disc(x, 0.2, 0.018, 'rgba(24, 28, 56, 0.4)'); } g.rect(0, 0.17, 1, 0.022, post);
    g.rect(0, 0.64, 1, 0.025, post); for (let x = 0.07; x < 0.95; x += 0.075) g.rect(x, 0.665, 0.014, 0.275, post);
    for (const x of [0.0, 0.955]) { g.rect(x, 0.17, 0.045, 0.78, post); g.rect(x, 0.17, 0.014, 0.78, '#ffffff'); }
    g.rect(0, 0.94, 1, 0.06, '#bdb4a2'); g.rect(0, 0.94, 1, 0.012, '#d9d2c0');
  },
  'gnd-house-under'(g) {
    g.rect(0, 0.06, 1, 0.94, g.grad(0, 0.06, 0, 1, ['#171b2a', '#2c3040', '#454450'])); g.rect(0, 0, 1, 0.07, '#e9e2d0'); g.rect(0, 0.07, 1, 0.03, shadow(0.5));
    for (const x of [0.02, 0.9]) { g.rect(x, 0.07, 0.08, 0.93, '#8a6a4c'); g.rect(x, 0.07, 0.025, 0.93, '#ab8862'); g.rect(x - 0.012, 0.07, 0.104, 0.03, '#c9cdd0'); }
    for (let x = 0.16; x < 0.86; x += 0.075) g.rect(x, 0.52, 0.03, 0.46, 'rgba(217, 210, 192, 0.75)'); g.rect(0.14, 0.5, 0.74, 0.03, '#efe8d8');
  },
  'gnd-house-stair'(g) {
    g.rect(0, 0.06, 1, 0.94, g.grad(0, 0.06, 0, 1, ['#171b2a', '#2c3040', '#454450'])); g.rect(0, 0, 1, 0.07, '#e9e2d0'); g.rect(0, 0.07, 1, 0.03, shadow(0.5));
    for (const x of [0.02, 0.9]) { g.rect(x, 0.07, 0.08, 0.93, '#8a6a4c'); g.rect(x, 0.07, 0.025, 0.93, '#ab8862'); }
    for (let i = 0; i < 10; i++) { const x = 0.66 - i * 0.058; const y = 0.1 + i * 0.092; g.rect(x - 0.02, y, 0.2, 0.03, '#b4906c'); g.rect(x - 0.02, y + 0.03, 0.2, 0.012, '#6f5138'); }
    g.line(0.78, 0.02, 0.2, 0.9, '#efe8d8', 0.028); for (let i = 0; i < 4; i++) g.line(0.76 - i * 0.18, 0.05 + i * 0.272, 0.76 - i * 0.18, 0.2 + i * 0.272, '#efe8d8', 0.02);
  },
  'win-house-door'(g) {
    g.rect(0.2, 0.2, 0.66, 0.065, shadow(0.34)); g.poly([[0.18, 0.17], [0.82, 0.17], [0.86, 0.24], [0.14, 0.24]], '#9c4438');
    g.rect(0.34, 0.28, 0.32, 0.72, '#ece4cf'); g.rect(0.365, 0.305, 0.27, 0.695, '#2f4666'); g.pane(0.42, 0.38, 0.16, 0.22, '#45606e'); g.rect(0.494, 0.38, 0.012, 0.22, '#2f4666'); g.disc(0.59, 0.68, 0.015, '#e0bd6c');
    g.rect(0.12, 0.68, 0.22, 0.018, '#efe8d8'); g.rect(0.66, 0.68, 0.22, 0.018, '#efe8d8'); for (let x = 0.13; x < 0.34; x += 0.05) g.rect(x, 0.68, 0.014, 0.32, '#efe8d8'); for (let x = 0.68; x < 0.88; x += 0.05) g.rect(x, 0.68, 0.014, 0.32, '#efe8d8');
  },
  'gnd-carport'(g) {
    g.rect(0.04, 0.2, 0.92, 0.8, g.grad(0, 0.2, 0, 1, ['#10141f', '#262a3a', '#3b3a47']));
    g.rect(0.04, 0.2, 0.92, 0.045, '#e4ddca'); g.rect(0.04, 0.245, 0.92, 0.02, shadow(0.6));
    g.rect(0.47, 0.245, 0.065, 0.755, '#b7b0a0'); g.rect(0.47, 0.245, 0.018, 0.755, '#d8d1bd');
    g.poly([[0.07, 1], [0.2, 0.9], [0.42, 0.9], [0.4, 1]], '#464453'); g.poly([[0.57, 1], [0.66, 0.91], [0.9, 0.91], [0.93, 1]], '#464453');
    g.line(0.1, 0.35, 0.4, 0.35, '#4c4a5c', 0.016); g.rect(0.72, 0.62, 0.13, 0.17, '#33405a'); g.rect(0.72, 0.62, 0.13, 0.014, '#5d6c8c');
  },
  'gnd-flat-window'(g) {
    g.window(0.15, 0.33, 0.7, 0.4, { frame: '#c5cacb', rim: 0.02, across: 1, down: 0, seed: 15 });
    g.rect(0.17, 0.35, 0.32, 0.12, '#a8704f');
    for (let x = 0.19; x < 0.85; x += 0.073) g.rect(x, 0.32, 0.011, 0.43, '#232838'); g.rect(0.15, 0.4, 0.7, 0.012, '#232838'); g.rect(0.15, 0.66, 0.7, 0.012, '#232838');
    g.sill(0.12, 0.74, 0.76, '#e4ddca'); g.rect(0, 0.93, 1, 0.07, '#a79d8e'); g.rect(0, 0.93, 1, 0.012, '#cfc5b1');
  },
  'gnd-lobby'(g) {
    g.rect(0.02, 0.08, 0.96, 0.92, '#2b3344');
    g.pane(0.045, 0.105, 0.91, 0.855, g.grad(0, 0.1, 0, 0.96, ['#1c2a3d', '#3a4e5c', '#7d6a50']));
    g.pane(0.13, 0.2, 0.74, 0.028, '#f0d59a'); g.rect(0.13, 0.228, 0.74, 0.05, 'rgba(240, 213, 154, 0.2)');
    g.rect(0.12, 0.7, 0.3, 0.14, '#51384a'); g.rect(0.12, 0.7, 0.3, 0.016, '#b08a62'); g.rect(0.7, 0.55, 0.035, 0.34, '#28384a'); g.disc(0.717, 0.53, 0.07, '#35584c');
    g.poly([[0.5, 0.105], [0.7, 0.105], [0.36, 0.96], [0.16, 0.96]], 'rgba(206, 228, 232, 0.14)');
    for (const x of [0.02, 0.325, 0.65, 0.955]) g.rect(x, 0.08, 0.025, 0.92, '#c6cdcd');
    g.rect(0.02, 0.36, 0.96, 0.016, '#c6cdcd'); g.rect(0, 0.96, 1, 0.04, '#9d968a'); g.rect(0, 0.96, 1, 0.01, '#d4ccb9');
  },
  'gnd-office-door'(g) {
    g.rect(0.05, 0.1, 0.9, 0.9, '#2b3344'); g.pane(0.075, 0.12, 0.85, 0.85, g.grad(0, 0.12, 0, 0.97, ['#1c2a3d', '#40525e', '#7d6a50']));
    for (const x of [0.05, 0.255, 0.49, 0.725, 0.93]) g.rect(x, 0.1, 0.02, 0.9, '#c6cdcd');
    g.rect(0.14, 0.31, 0.79, 0.055, shadow(0.5)); g.rect(0.1, 0.22, 0.8, 0.09, '#39465b'); g.rect(0.1, 0.22, 0.8, 0.018, '#8c9cae'); g.rect(0.1, 0.292, 0.8, 0.018, '#d6a95c');
    g.rect(0.44, 0.58, 0.012, 0.2, '#e6d3a0'); g.rect(0.565, 0.58, 0.012, 0.2, '#e6d3a0');
    g.poly([[0.3, 0.37], [0.42, 0.37], [0.2, 0.97], [0.08, 0.97]], 'rgba(206, 228, 232, 0.13)'); g.rect(0, 0.965, 1, 0.035, '#9d968a');
  },

  'gnd-shop-blind'(g) {
    g.rect(0.05, 0.28, 0.9, 0.06, '#d8cbaa'); g.rect(0.075, 0.355, 0.88, 0.62, shadow(0.3)); g.rect(0.06, 0.34, 0.88, 0.62, '#6a4534');
    g.pane(0.095, 0.375, 0.81, 0.45, g.grad(0, 0.37, 0, 0.82, ['#161d2b', '#33303f', '#54453c']));
    for (const [x, w, h, f] of [[0.15, 0.2, 0.13, '#80606a'], [0.4, 0.14, 0.2, '#5b7478'], [0.6, 0.22, 0.1, '#8f7c52']]) { g.rect(x, 0.825 - h, w, h, f); g.disc(x + w / 2, 0.825 - h - 0.02, 0.03, f); }
    for (let i = 0; i < 9; i++) g.rect(0.095 + i * 0.09, 0.375, 0.09, 0.19, i % 2 ? '#e8dcbc' : '#a9553f');
    for (let i = 0; i < 9; i++) g.disc(0.14 + i * 0.09, 0.565, 0.045, i % 2 ? '#e8dcbc' : '#a9553f');
    g.rect(0.095, 0.375, 0.81, 0.04, shadow(0.4)); g.rect(0.49, 0.6, 0.016, 0.23, '#6a4534'); g.rect(0.06, 0.825, 0.88, 0.02, '#c99a6a');
    for (let x = 0.09; x < 0.9; x += 0.21) { g.rect(x, 0.865, 0.18, 0.1, '#533528'); g.rect(x, 0.865, 0.18, 0.012, '#9a6d4f'); }
  },
  'gnd-shop-tiled'(g) {
    g.rect(0.02, 0.28, 0.96, 0.72, '#3f6f66'); for (let row = 0; row < 9; row++) for (let i = 0; i < 10; i++) g.rect(0.035 + i * 0.092, 0.3 + row * 0.078, 0.082, 0.069, unit('tile', row, i) < 0.2 ? '#497d72' : '#43766c');
    g.rect(0.02, 0.28, 0.96, 0.05, '#e4d3a4'); g.rect(0.02, 0.325, 0.96, 0.016, '#1f3a38');
    const c = g.c;
    for (const [i, x] of [0.09, 0.61].entries()) {
      const w = 0.3;
      c.fillStyle = '#e8ddc0'; c.beginPath(); c.moveTo(x - 0.025, 0.86); c.lineTo(x - 0.025, 0.52); c.arc(x + w / 2, 0.52, w / 2 + 0.025, Math.PI, 0); c.lineTo(x + w + 0.025, 0.86); c.closePath(); c.fill();
      c.save(); c.beginPath(); c.moveTo(x, 0.84); c.lineTo(x, 0.52); c.arc(x + w / 2, 0.52, w / 2, Math.PI, 0); c.lineTo(x + w, 0.84); c.closePath(); c.clip(); g.glass(x, 0.36, w, 0.48, 38 + i); g.disc(x + w / 2, 0.5, 0.025, '#efcf8c'); for (let k = 0; k < 3; k++) g.rect(x + 0.04 + k * 0.085, 0.73 - unit('pot', k, i) * 0.07, 0.055, 0.2, '#6d5560'); c.restore();
    }
    g.rect(0.435, 0.5, 0.13, 0.5, '#161b29'); g.rect(0.455, 0.54, 0.09, 0.43, '#6e4336'); g.rect(0.47, 0.57, 0.06, 0.2, '#47606e'); g.disc(0.525, 0.8, 0.01, '#e0bd6c'); g.rect(0.4, 0.97, 0.2, 0.03, '#bdb4a2');
  },
  'gnd-podium'(g) {
    g.rect(0.035, 0.05, 0.93, 0.92, shadow(0.25)); g.rect(0.02, 0.035, 0.94, 0.92, '#39465b'); g.glass(0.05, 0.065, 0.88, 0.86, 40);
    g.rect(0.12, 0.2, 0.76, 0.02, 'rgba(240, 213, 154, 0.75)'); g.rect(0.12, 0.22, 0.76, 0.05, 'rgba(240, 213, 154, 0.16)');
    for (const x of [0.33, 0.64]) g.rect(x, 0.05, 0.022, 0.89, '#b9c2c5'); g.rect(0.02, 0.63, 0.94, 0.02, '#b9c2c5'); g.rect(0.05, 0.065, 0.88, 0.04, shadow(0.4)); g.rect(0.02, 0.935, 0.94, 0.025, '#d8dcd8');
  },

  // ---- tops (tinted) ----
  'top-brick'(g) {
    g.rect(0, 0.07, 1, 0.25, '#e4dedc');
    for (let row = 0; row < 2; row++) for (let i = -1; i < 5; i++) g.rect(i * 0.2 + (row ? 0.1 : 0) + 0.006, 0.16 + row * 0.08 + 0.006, 0.188, 0.07, '#d6cfcd');
    for (let x = 0.03; x < 1; x += 0.1) g.rect(x, 0.085, 0.05, 0.045, '#f4f0ec');
    g.rect(0, 0, 1, 0.06, '#ffffff'); g.rect(0, 0.06, 1, 0.025, '#9d969c'); g.rect(0, 0.3, 1, 0.02, '#aaa3a8');
  },
  'top-brick-crest'(g) {
    const outline = [[0, 0.37], [0.12, 0.37], [0.12, 0.23], [0.27, 0.23], [0.27, 0.14]];
    g.c.fillStyle = '#e4dedc'; g.c.beginPath(); g.c.moveTo(0, 0.62); for (const [x, y] of outline) g.c.lineTo(x, y); g.c.quadraticCurveTo(0.5, -0.06, 0.73, 0.14); for (const [x, y] of outline.slice().reverse()) g.c.lineTo(1 - x, y); g.c.lineTo(1, 0.62); g.c.fill();
    g.c.strokeStyle = '#ffffff'; g.c.lineWidth = 0.045; g.c.beginPath(); g.c.moveTo(0, 0.385); for (const [x, y] of outline.slice(1)) g.c.lineTo(x, y + 0.015); g.c.quadraticCurveTo(0.5, -0.045, 0.73, 0.155); for (const [x, y] of outline.slice(1).reverse()) g.c.lineTo(1 - x, y + 0.015); g.c.lineTo(1, 0.385); g.c.stroke();
    g.disc(0.5, 0.29, 0.1, '#ffffff'); g.disc(0.5, 0.29, 0.07, '#6c6674'); for (const y of [0.26, 0.29, 0.32]) g.rect(0.44, y - 0.006, 0.12, 0.012, '#c9c3c8');
    g.rect(0.2, 0.43, 0.6, 0.1, '#f6f2ee'); g.rect(0.2, 0.52, 0.6, 0.012, '#9d969c'); g.rect(0, 0.585, 1, 0.035, '#aaa3a8');
  },
  // a low roof seen side on, with square ends (a gable or a skillion): iron ribs
  ...Object.fromEntries([['end', 1.08, 0.04, 0], ['mid', 1, 0, 0], ['one', 1.16, 0.04, 0.04]].map(([name, w, left, right]) => [`pitch-gable-${name}`, (g) => {
    const top = 0.09; const eave = 0.3; g.rect(0.04, eave, w - 0.08, 0.04, shadow(0.3)); g.poly([[0, eave], [left, top], [w - right, top], [w, eave]], '#e4e6e8');
    for (let x = 0.05; x < w - 0.02; x += 0.1) g.line(x, top + 0.012, x, eave - 0.01, 'rgba(60, 64, 80, 0.3)', 0.011);
    g.rect(0, eave - 0.02, w, 0.03, '#ffffff'); g.rect(0, eave + 0.01, w, 0.012, '#b9b2ac'); g.rect(0, top - 0.005, w, 0.02, 'rgba(255, 255, 255, 0.85)');
  }])),
  // pitched roofs, drawn pale for the game to colour: tiles in courses, iron in ribs
  ...Object.fromEntries(['tile', 'iron'].flatMap((made) => {
    const high = made === 'tile' ? 0.5 : 0.46;
    const roof = (g, w, left, right) => {
      const ridge = 0.06; const eave = high - 0.05;
      const shape = [[0, eave], [left, ridge], [w - right, ridge], [w, eave]];
      g.rect(left ? 0.06 : 0, eave, w - (left ? 0.06 : 0) - (right ? 0.06 : 0), 0.05, shadow(0.3)); g.poly(shape, made === 'tile' ? '#e8e2df' : '#e4e6e8');
      const edge = (y, from) => (from ? from * (1 - (y - ridge) / (eave - ridge)) : 0);
      if (made === 'tile') for (let y = ridge + 0.07; y < eave - 0.02; y += 0.07) g.line(edge(y, left), y, w - edge(y, right), y, 'rgba(70, 40, 40, 0.32)', 0.011);
      else for (let x = 0.05; x < w - 0.02; x += 0.1) { const top = x < left ? eave - (eave - ridge) * (x / left) : x > w - right ? eave - (eave - ridge) * ((w - x) / right) : ridge; g.line(x, top + 0.015, x, eave - 0.012, 'rgba(60, 64, 80, 0.3)', 0.011); }
      if (right) g.poly([[w - right, ridge], [w, eave], [w - right * 0.65, eave]], shadow(0.2));
      g.line(left, ridge + 0.008, w - right, ridge + 0.008, 'rgba(255, 255, 255, 0.85)', 0.022); g.rect(0, eave - 0.012, w, 0.032, '#ffffff'); g.rect(0, eave + 0.02, w, 0.012, '#b9b2ac');
    };
    return [[`pitch-${made}-end`, (g) => roof(g, 1.08, 0.42, 0)], [`pitch-${made}-mid`, (g) => roof(g, 1, 0, 0)], [`pitch-${made}-one`, (g) => roof(g, 1.16, 0.36, 0.36)]];
  })),
  'fence-picket'(g) { for (let x = 0.01; x < 0.99; x += 0.083) g.poly([[x, 0.26], [x, 0.045], [x + 0.022, 0.015], [x + 0.044, 0.045], [x + 0.044, 0.26]], '#f1ecdd'); g.rect(0, 0.09, 1, 0.022, '#d8d0bc'); g.rect(0, 0.19, 1, 0.022, '#d8d0bc'); },
  'fence-wire'(g) { for (const x of [0.02, 0.52]) g.rect(x, 0.03, 0.022, 0.23, '#d8d4c8'); g.line(0, 0.04, 1, 0.04, '#d8d4c8', 0.016); for (let x = 0; x < 1; x += 0.07) { g.line(x, 0.05, x + 0.07, 0.25, 'rgba(225, 228, 225, 0.6)', 0.005); g.line(x + 0.07, 0.05, x, 0.25, 'rgba(225, 228, 225, 0.6)', 0.005); } },
  'fence-hedge'(g) { for (let x = 0.04; x < 1.04; x += 0.11) { g.disc(x, 0.19, 0.105, '#4e7a4c'); g.disc(x + 0.02, 0.14, 0.085, '#6f9a5c'); } g.rect(0, 0.2, 1, 0.1, '#4e7a4c'); g.rect(0, 0.27, 1, 0.03, shadow(0.3)); },
  'fence-brick'(g) { g.rect(0, 0.05, 1, 0.17, '#9a5a46'); for (let y = 0.09; y < 0.22; y += 0.045) g.line(0, y, 1, y, shadow(0.2), 0.007); for (let x = 0.12; x < 1; x += 0.25) g.rect(x, 0.09, 0.05, 0.09, '#4a2f26'); g.rect(0, 0.025, 1, 0.032, '#d9d2c0'); },
  'top-flats'(g) { g.rect(0, 0, 1, 0.05, '#ffffff'); g.rect(0, 0.05, 1, 0.09, '#dcd8d6'); g.rect(0, 0.14, 1, 0.02, '#8f8a94'); g.rect(0, 0.05, 0.01, 0.09, '#b9b5ba'); },
  'top-office'(g) { g.rect(0, 0.04, 1, 0.18, '#d4d4d6'); for (let x = 0.02; x < 1; x += 0.125) { g.rect(x, 0.06, 0.05, 0.13, '#efefec'); g.rect(x + 0.05, 0.06, 0.016, 0.13, '#9b9ba6'); } g.rect(0, 0, 1, 0.045, '#ffffff'); g.rect(0, 0.195, 1, 0.025, '#8d8d98'); },
  'top-office-crest'(g) {
    g.rect(0.1, 0.16, 0.8, 0.36, '#cfcfd2'); g.rect(0.1, 0.16, 0.8, 0.035, '#ffffff'); g.rect(0.84, 0.195, 0.06, 0.325, '#a5a5b0');
    g.rect(0.25, 0, 0.5, 0.17, '#e0e0de'); g.rect(0.25, 0, 0.5, 0.03, '#ffffff'); g.rect(0.7, 0.03, 0.05, 0.14, '#a5a5b0');
    for (let y = 0.24; y < 0.42; y += 0.045) g.rect(0.2, y, 0.56, 0.018, '#7d7d8c');
    g.rect(0, 0.4, 1, 0.12, '#d4d4d6'); g.rect(0, 0.4, 1, 0.035, '#ffffff'); g.rect(0, 0.495, 1, 0.025, '#8d8d98');
  },
  'top-brick-gable'(g) {
    g.poly([[0, 0.56], [0, 0.42], [0.06, 0.38], [0.5, 0.03], [0.94, 0.38], [1, 0.42], [1, 0.56]], '#e4dedc');
    const c = g.c; c.strokeStyle = '#ffffff'; c.lineWidth = 0.055; c.beginPath(); c.moveTo(0, 0.43); c.lineTo(0.07, 0.4); c.lineTo(0.5, 0.055); c.lineTo(0.93, 0.4); c.lineTo(1, 0.43); c.stroke();
    c.strokeStyle = '#948d96'; c.lineWidth = 0.016; c.beginPath(); c.moveTo(0.08, 0.44); c.lineTo(0.5, 0.105); c.lineTo(0.92, 0.44); c.stroke();
    g.disc(0.5, 0.31, 0.09, '#ffffff'); g.disc(0.5, 0.31, 0.062, '#6c6674'); g.rect(0.494, 0.25, 0.012, 0.12, '#cdc7cc'); g.rect(0.44, 0.304, 0.12, 0.012, '#cdc7cc');
    g.rect(0.45, 0, 0.1, 0.05, '#ffffff'); g.rect(0, 0.47, 1, 0.025, '#ffffff'); g.rect(0, 0.535, 1, 0.025, '#aaa3a8');
  },
  'top-brick-balusters'(g) {
    g.rect(0, 0.26, 1, 0.1, '#e4dedc'); g.rect(0, 0.25, 1, 0.025, '#ffffff'); g.rect(0, 0.335, 1, 0.025, '#aaa3a8');
    for (let x = 0.07; x < 0.95; x += 0.125) { g.rect(x, 0.09, 0.05, 0.17, '#e9e4e2'); g.disc(x + 0.025, 0.17, 0.037, '#e9e4e2'); g.rect(x + 0.036, 0.09, 0.014, 0.17, '#a9a2aa'); }
    g.rect(0, 0.04, 1, 0.055, '#ffffff'); g.rect(0, 0.085, 1, 0.015, '#948d96');
  },
  'top-flats-eave'(g) { g.rect(0, 0.02, 1, 0.075, '#ffffff'); g.rect(0, 0.095, 1, 0.05, '#c9c4c8'); g.rect(0, 0.145, 1, 0.055, '#77717d'); for (let x = 0.1; x < 1; x += 0.25) g.rect(x, 0.145, 0.07, 0.04, '#b9b4ba'); },
  'core-top'(g) {
    g.rect(0.04, 0.1, 0.72, 0.4, '#e4e0dd'); g.rect(0, 0.05, 0.8, 0.07, '#ffffff'); g.rect(0, 0.115, 0.8, 0.018, '#948d96'); g.rect(0.66, 0.13, 0.1, 0.37, '#aca6ae');
    g.rect(0.18, 0.2, 0.24, 0.3, '#6c6674'); for (let y = 0.23; y < 0.48; y += 0.045) g.rect(0.2, y, 0.2, 0.016, '#c4bfc6');
    g.disc(0.55, 0.27, 0.045, '#6c6674'); g.rect(0.3, 0, 0.012, 0.06, '#6c6674');
  },

  // ---- awnings ----
  awning(g) {
    g.rect(0, 0, 1, 0.16, g.grad(0, 0, 0, 0.16, ['#ffffff', '#dcd8d8']));
    for (let x = 0; x < 0.99; x += 0.0625) { g.rect(x + 0.034, 0.018, 0.017, 0.14, '#aba5ad'); g.rect(x + 0.008, 0.018, 0.012, 0.14, '#ffffff'); }
    g.rect(0, 0, 1, 0.018, '#8d8791'); g.rect(0, 0.155, 1, 0.082, '#bab4bb'); g.rect(0, 0.155, 1, 0.014, '#ffffff'); g.rect(0, 0.195, 1, 0.01, '#f2eee8'); g.rect(0, 0.236, 1, 0.014, '#5f5a68');
  },
  'awning-flat'(g) {
    g.rect(0, 0, 1, 0.2, '#e6e2e0'); g.rect(0, 0, 1, 0.022, '#8d8791'); g.rect(0, 0.022, 1, 0.02, '#ffffff'); g.rect(0, 0.055, 1, 0.1, '#c9c3c8'); g.rect(0, 0.075, 1, 0.012, '#ffffff'); g.rect(0, 0.128, 1, 0.012, '#ffffff'); g.rect(0, 0.16, 1, 0.016, '#ffffff'); g.rect(0, 0.18, 1, 0.02, '#5f5a68');
  },
  tie(g) { g.line(0.04, 0.025, 0.1, 0.3, '#26303c', 0.018); g.line(0.034, 0.025, 0.094, 0.3, '#93a0a8', 0.005); g.disc(0.04, 0.03, 0.028, '#26303c'); g.disc(0.036, 0.026, 0.009, '#b9c3c8'); },
  'awning-shade'(g) { g.rect(0, 0, 1, 0.22, g.grad(0, 0, 0, 0.22, [shadow(0.62), shadow(0.36), shadow(0)])); },
  post(g) {
    g.rect(0.022, 0, 0.042, 0.72, '#26303c'); g.rect(0.022, 0, 0.012, 0.72, '#7d8a92'); g.rect(0, 0.69, 0.09, 0.03, '#26303c'); g.rect(0.01, 0.18, 0.068, 0.025, '#26303c');
    g.c.strokeStyle = '#26303c'; g.c.lineWidth = 0.012; g.c.beginPath(); g.c.arc(0.058, 0.12, 0.028, -0.4, 4.4); g.c.stroke();
  },

  // ---- wall details ----
  'aircon-box'(g) {
    g.rect(0.035, 0.035, 0.4, 0.23, shadow(0.42)); g.rect(0, 0, 0.4, 0.23, '#c4bda8'); g.rect(0, 0, 0.4, 0.028, '#e6e0cc'); g.rect(0, 0.205, 0.4, 0.025, '#8f8977');
    g.rect(0.025, 0.05, 0.25, 0.14, '#5d5d5f'); for (let y = 0.062; y < 0.185; y += 0.027) g.rect(0.032, y, 0.236, 0.012, '#aaa592');
    g.rect(0.3, 0.05, 0.075, 0.14, '#a9a391'); g.disc(0.337, 0.085, 0.017, '#4b4a4e'); g.disc(0.337, 0.14, 0.017, '#4b4a4e');
    g.poly([[0.07, 0.23], [0.1, 0.23], [0.092, 0.3], [0.084, 0.3]], 'rgba(96, 60, 36, 0.42)'); g.poly([[0.31, 0.23], [0.325, 0.23], [0.32, 0.275]], 'rgba(96, 60, 36, 0.34)');
  },
  'aircon-slim'(g) {
    g.rect(0.03, 0.03, 0.49, 0.17, shadow(0.4)); g.rect(0, 0, 0.48, 0.17, '#d4d3ca'); g.rect(0, 0, 0.48, 0.022, '#f1efe4'); g.rect(0, 0.148, 0.48, 0.022, '#999a96');
    for (let x = 0.025; x < 0.3; x += 0.028) g.rect(x, 0.04, 0.012, 0.09, '#737880'); g.rect(0.33, 0.045, 0.125, 0.045, '#8a9396'); g.disc(0.43, 0.115, 0.01, '#c96d4c');
    g.line(0.43, 0.17, 0.465, 0.215, '#4b505a', 0.013);
  },
  vent(g) {
    g.disc(0.112, 0.112, 0.085, shadow(0.4)); g.disc(0.095, 0.095, 0.088, '#cabfa6'); g.disc(0.095, 0.095, 0.065, '#42455a');
    for (const y of [0.062, 0.095, 0.128]) g.rect(0.04, y - 0.008, 0.11, 0.016, '#a59c88');
  },
  pipe(g) {
    g.rect(0.045, 0, 0.045, 1, shadow(0.34)); g.rect(0.012, 0, 0.048, 1, g.grad(0.012, 0, 0.06, 0, ['#8b97a0', '#a9b4ba', '#5b6672', '#3b4453']));
    for (const y of [0.18, 0.68]) { g.rect(0, y, 0.072, 0.03, '#333b4a'); g.rect(0, y, 0.072, 0.007, '#97a2aa'); }
  },
  'pipe-head'(g) { g.poly([[0.05, 0.06], [0.17, 0.06], [0.14, 0.17], [0.08, 0.17]], shadow(0.35)); g.poly([[0.015, 0.02], [0.17, 0.02], [0.125, 0.14], [0.065, 0.14]], '#56616e'); g.rect(0.005, 0, 0.175, 0.03, '#8f9ba3'); },
  'pipe-foot'(g) { g.c.strokeStyle = '#56616e'; g.c.lineWidth = 0.048; g.c.beginPath(); g.c.moveTo(0.05, 0); g.c.quadraticCurveTo(0.05, 0.1, 0.17, 0.105); g.c.stroke(); g.rect(0.02, 0.01, 0.065, 0.025, '#333b4a'); },

  // ---- scaffolding ----
  'steel-member'(g) { bar(g, 0.075, '#d7e0e2', '#8a979f', '#353f4b'); g.rect(0, 0, 0.5, 0.008, '#2a313d'); g.rect(0, 0.067, 0.5, 0.008, '#222833'); },
  'timber-member'(g) {
    bar(g, 0.14, '#b58a5c', '#7c5738', '#3f2a22'); g.rect(0, 0, 0.5, 0.012, '#33231f'); g.rect(0, 0.128, 0.5, 0.012, '#271a19');
    for (const [x, y, w] of [[0.02, 0.05, 0.17], [0.23, 0.085, 0.2], [0.3, 0.042, 0.13], [0.05, 0.103, 0.1]]) g.rect(x, y, w, 0.006, 'rgba(48, 28, 20, 0.55)');
  },
  'iron-member'(g) {
    const dark = '#2f433f'; const pale = '#789188';
    for (let i = 0; i < 4; i++) { const x = i * 0.125; g.line(x, 0.015, x + 0.125, 0.1, dark, 0.015); g.line(x, 0.1, x + 0.125, 0.015, dark, 0.015); g.disc(x + 0.0625, 0.0575, 0.012, pale); }
    for (const y of [0, 0.088]) { g.rect(0, y, 0.5, 0.027, dark); g.rect(0, y + 0.004, 0.5, 0.007, pale); }
  },
  'steel-joint'(g) { g.rect(0.025, 0.025, 0.09, 0.09, '#2d3440'); g.rect(0.035, 0.035, 0.07, 0.07, '#707b86'); g.disc(0.07, 0.07, 0.018, '#232934'); g.rect(0.035, 0.035, 0.07, 0.012, '#c3ccd0'); },
  'timber-joint'(g) { g.disc(0.05, 0.05, 0.028, '#241b1c'); g.disc(0.045, 0.045, 0.012, '#8e7a68'); },
  'iron-joint'(g) { g.poly([[0.085, 0], [0.17, 0.085], [0.085, 0.17], [0, 0.085]], '#2c3d3a'); for (const [x, y] of [[0.085, 0.04], [0.13, 0.085], [0.085, 0.13], [0.04, 0.085], [0.085, 0.085]]) g.disc(x, y, 0.011, '#8aa298'); },
  'steel-foot'(g) { g.rect(0, 0.045, 0.24, 0.035, '#7b5a3c'); g.rect(0, 0.045, 0.24, 0.008, '#b08a60'); g.rect(0.055, 0.022, 0.13, 0.025, '#39424e'); g.rect(0.095, 0, 0.05, 0.025, '#39424e'); },
  'timber-foot'(g) { g.poly([[0.05, 0.01], [0.25, 0.01], [0.3, 0.13], [0, 0.13]], '#8e8a84'); g.poly([[0.05, 0.01], [0.13, 0.01], [0.1, 0.13], [0, 0.13]], '#b3aea4'); },
  'iron-foot'(g) { g.poly([[0.08, 0], [0.16, 0], [0.19, 0.065], [0.05, 0.065]], '#33453f'); g.rect(0, 0.062, 0.24, 0.038, '#27352f'); g.rect(0, 0.062, 0.24, 0.008, '#6f877c'); },
  'timber-cap'(g) { g.rect(0, 0.012, 0.28, 0.026, '#c3ccca'); g.rect(0, 0.012, 0.28, 0.007, '#eef2ec'); g.poly([[0, 0.03], [0.035, 0.03], [0.005, 0.07]], '#8f9a9c'); g.poly([[0.28, 0.03], [0.245, 0.03], [0.275, 0.07]], '#8f9a9c'); },
  plank(g) { g.rect(0, 0, 1, 0.08, '#a9774a'); g.rect(0, 0, 1, 0.016, '#d6a974'); g.rect(0, 0.058, 1, 0.022, '#5f4030'); for (const [x, y, w] of [[0.06, 0.03, 0.2], [0.4, 0.042, 0.28], [0.75, 0.028, 0.18]]) g.rect(x, y, w, 0.006, '#7c5437'); g.rect(0.5, 0, 0.008, 0.058, '#5f4030'); },
  rail(g) { for (const x of [0.012, 0.5]) { g.rect(x, 0.015, 0.024, 0.345, '#454f5c'); g.rect(x, 0.015, 0.007, 0.345, '#aab4ba'); } for (const y of [0.012, 0.17]) { g.rect(0, y, 1, 0.024, '#5b6672'); g.rect(0, y, 1, 0.007, '#c0cace'); } },
  ladder(g) { for (let i = 0; i < 3; i++) { const y = (i + 0.5) / 6; g.rect(0.04, y, 0.16, 0.026, '#9c7b4e'); g.rect(0.04, y, 0.16, 0.007, '#dcbd85'); } for (const x of [0.02, 0.19]) { g.rect(x, 0, 0.03, 0.5, '#6d5236'); g.rect(x, 0, 0.009, 0.5, '#c8a870'); } },
  cloth(g) {
    g.rect(0, 0, 1, 1, 'rgba(52, 120, 104, 0.62)');
    for (let i = 0; i < 20; i++) { g.rect(i * 0.05, 0, 0.008, 1, 'rgba(18, 56, 56, 0.4)'); g.rect(0, i * 0.05, 1, 0.006, 'rgba(160, 214, 190, 0.2)'); }
    for (const x of [0.12, 0.45, 0.8]) g.poly([[x, 0], [x + 0.1, 0], [x + 0.04, 1], [x - 0.04, 1]], 'rgba(180, 224, 204, 0.12)');
  },

  // ---- street and sky ----
  footpath(g) { g.rect(0, 0, 1, 0.42, g.grad(0, 0, 0, 0.42, ['#d2c6ae', '#b5aa98'])); g.fleck('path', 130, 0, 0.02, 1, 0.38, 'rgba(70, 58, 60, 0.28)'); g.rect(0, 0, 1, 0.014, '#efe5cb'); g.line(0.07, 0, 0, 0.42, '#8f8579', 0.01); g.line(1.07, 0, 1, 0.42, '#8f8579', 0.01); },
  driveway(g) {
    const slab = g.grad(0, 0, 0, 0.56, ['#e0d8c6', '#c9c0ad']);
    g.poly([[0, 0.56], [0.15, 0.4], [0.15, 0], [1.05, 0], [1.05, 0.4], [1.2, 0.56]], slab);
    g.rect(0.15, 0, 0.9, 0.014, '#f0e8d2');
    for (const y of [0.2, 0.4]) g.line(0.15, y, 1.05, y, 'rgba(110, 100, 90, 0.35)', 0.008);
    g.line(0.6, 0, 0.6, 0.4, 'rgba(110, 100, 90, 0.3)', 0.008);
    // the dropped kerb: the slope down to the gutter, with its dark edge
    g.line(0.15, 0.4, 0, 0.56, 'rgba(110, 100, 90, 0.45)', 0.012); g.line(1.05, 0.4, 1.2, 0.56, 'rgba(110, 100, 90, 0.45)', 0.012);
    g.rect(0, 0.54, 1.2, 0.02, '#4a4650'); g.fleck('drive', 60, 0.15, 0.02, 0.9, 0.38, 'rgba(70, 58, 60, 0.2)');
    // (a drive that has been let go: oil, cracks, then weeds through the slab, and in the end broken up)
    const m = g.mess ?? 0; if (m >= 2) { for (let i = 0; i < m; i++) { const x = 0.2 + unit('dcrack', i) * 0.8; g.line(x, 0.02, x + (unit('dc2', i) - 0.5) * 0.2, 0.2 + unit('dc3', i) * 0.18, 'rgba(50, 44, 40, 0.6)', 0.008); } if (m >= 3) g.disc(0.5, 0.22, 0.12, 'rgba(30, 26, 30, 0.3)'); if (m >= 4) for (let i = 0; i < m * 2; i++) { const x = 0.16 + unit('dw', i) * 0.88; const y = 0.04 + unit('dwy', i) * 0.34; g.poly([[x, y + 0.05], [x + 0.012, y - 0.03 - unit('dwh', i) * 0.05], [x + 0.03, y + 0.05]], i % 2 ? '#8fa75a' : '#a39a5a'); } if (m >= 7) g.poly([[0.5, 0.12], [0.62, 0.08], [0.7, 0.2], [0.52, 0.26]], 'rgba(40, 32, 26, 0.75)'); }
  },
  kerb(g) { g.rect(0, 0, 1, 0.05, '#e4dac2'); g.rect(0, 0.05, 1, 0.09, '#8b8179'); g.rect(0, 0.12, 1, 0.02, '#3d3944'); g.rect(0, 0, 0.01, 0.12, '#6d6560'); },
  road(g) { g.rect(0, 0, 2, 1.5, g.grad(0, 0, 0, 1.5, ['#585560', '#3a3946', '#262735'])); g.fleck('road', 420, 0, 0, 2, 1.5, 'rgba(200, 188, 180, 0.15)', 0.012); g.rect(0.25, 0.72, 0.9, 0.055, '#d9cfae'); g.rect(0, 0, 2, 0.05, shadow(0.45)); },
  cloud(g) {
    const c = g.c; c.fillStyle = 'rgba(244, 233, 208, 0.9)'; c.beginPath(); c.moveTo(0.1, 0.82);
    c.bezierCurveTo(0.35, 0.55, 0.75, 0.62, 0.9, 0.6); c.bezierCurveTo(1.0, 0.28, 1.5, 0.22, 1.7, 0.45); c.bezierCurveTo(1.9, 0.05, 2.6, 0.12, 2.65, 0.5); c.bezierCurveTo(3.0, 0.38, 3.3, 0.55, 3.35, 0.65); c.bezierCurveTo(3.6, 0.66, 3.8, 0.72, 3.92, 0.82); c.closePath(); c.fill();
    g.rect(0.45, 0.88, 2.9, 0.045, 'rgba(244, 233, 208, 0.6)'); c.fillStyle = 'rgba(176, 170, 184, 0.35)'; c.fillRect(0.5, 0.74, 3.1, 0.08);
  },
  'cloud-puff'(g) {
    const white = 'rgba(244, 233, 208, 0.9)';
    for (const [x, y, r] of [[0.55, 1.0, 0.3], [1.05, 0.72, 0.46], [1.7, 0.6, 0.52], [2.25, 0.88, 0.36], [2.55, 1.08, 0.22]]) g.disc(x, y, r, white);
    g.rect(0.3, 1.0, 2.42, 0.3, white); g.rect(0.45, 1.18, 2.1, 0.08, 'rgba(176, 170, 184, 0.35)');
  },
  'cloud-small'(g) {
    const white = 'rgba(244, 233, 208, 0.9)';
    for (const [x, y, r] of [[0.45, 0.38, 0.15], [0.8, 0.27, 0.23], [1.2, 0.34, 0.18]]) g.disc(x, y, r, white);
    g.rect(0.2, 0.38, 1.38, 0.13, white); g.rect(0.35, 0.46, 1.05, 0.04, 'rgba(176, 170, 184, 0.35)');
  },
  'cloud-streak'(g) { for (const [x, y, w, a] of [[0.1, 0.16, 3.4, 0.75], [1.1, 0.28, 3.8, 0.9], [0.55, 0.42, 2.3, 0.55]]) g.poly([[x, y + 0.035], [x + w * 0.2, y], [x + w * 0.85, y + 0.015], [x + w, y + 0.055], [x + w * 0.55, y + 0.085], [x + w * 0.12, y + 0.07]], `rgba(244, 233, 208, ${a})`); },
  // planes, side on, flying to the right (made-up liveries)
  'plane-jet'(g) {
    g.poly([[0.18, 0.38], [0.05, 0.03], [0.34, 0.03], [0.72, 0.38]], '#b5473e'); g.poly([[0.1, 0.16], [0.4, 0.16], [0.46, 0.22], [0.13, 0.22]], '#f1ddb0');
    g.poly([[0.12, 0.34], [0.5, 0.34], [2.18, 0.34], [2.4, 0.41], [2.55, 0.5], [2.4, 0.58], [2.1, 0.62], [0.78, 0.62], [0.28, 0.47]], '#e9ecee'); g.poly([[0.28, 0.47], [0.78, 0.62], [2.1, 0.62], [2.4, 0.58], [2.5, 0.53], [0.7, 0.53]], '#b9c2c8');
    g.rect(0.55, 0.47, 1.92, 0.035, '#2f7f78'); for (let x = 0.72; x < 2.16; x += 0.105) g.rect(x, 0.39, 0.045, 0.048, '#3b4a63'); g.poly([[2.24, 0.37], [2.36, 0.4], [2.41, 0.45], [2.24, 0.45]], '#27344a');
    g.poly([[1.18, 0.53], [1.55, 0.53], [1.0, 0.82], [0.82, 0.82]], '#9aa5ad'); g.poly([[1.28, 0.62], [1.7, 0.62], [1.74, 0.66], [1.7, 0.74], [1.28, 0.74]], '#8b949c'); g.rect(1.66, 0.63, 0.05, 0.1, '#3b3f4c');
    g.poly([[0.2, 0.38], [0.58, 0.42], [0.3, 0.52], [0.1, 0.52]], '#9aa5ad');
  },
  'plane-prop'(g) {
    g.poly([[0.12, 0.42], [0.05, 0.1], [0.27, 0.1], [0.52, 0.4]], '#2f5a8f'); g.poly([[0.1, 0.4], [0.44, 0.43], [0.22, 0.52], [0.02, 0.52]], '#e0b04a');
    g.poly([[0.1, 0.38], [1.1, 0.32], [1.62, 0.34], [1.84, 0.44], [1.86, 0.56], [1.5, 0.62], [0.7, 0.6]], '#e9e4d6'); g.rect(0.45, 0.46, 1.38, 0.045, '#2f5a8f'); for (const x of [0.86, 1.06, 1.26]) g.rect(x, 0.37, 0.1, 0.07, '#3b4a63'); g.poly([[1.46, 0.36], [1.62, 0.37], [1.72, 0.45], [1.46, 0.45]], '#27344a');
    g.rect(0.8, 0.2, 0.82, 0.07, '#e0b04a'); g.line(1.0, 0.27, 1.14, 0.34, '#7d858c', 0.022); g.line(1.45, 0.27, 1.34, 0.34, '#7d858c', 0.022);
    g.line(1.9, 0.26, 1.9, 0.74, 'rgba(60, 64, 80, 0.55)', 0.035); g.disc(1.88, 0.5, 0.045, '#5a5c66');
    for (const x of [0.98, 1.5]) { g.line(x, 0.58, x + 0.02, 0.7, '#7d858c', 0.025); g.disc(x + 0.02, 0.71, 0.065, '#2a2c34'); }
  },
  dust(g) { const grd = g.c.createRadialGradient(0.25, 0.25, 0.02, 0.25, 0.25, 0.25); grd.addColorStop(0, 'rgba(236, 222, 196, 0.9)'); grd.addColorStop(0.6, 'rgba(220, 206, 186, 0.5)'); grd.addColorStop(1, 'rgba(220, 206, 186, 0)'); g.c.fillStyle = grd; g.c.fillRect(0, 0, 0.5, 0.5); },
  white(g) { g.rect(0, 0, 0.1, 0.1, '#ffffff'); },
};

// ---- lettering: painted large and scaled down, as fonts will not go very small ----
function words(g, text, x, y, size, colour, wide, weight = 700, face = 'Arial, Helvetica, sans-serif') {
  const c = g.c; c.save(); c.translate(x, y); c.scale(0.001, 0.001);
  c.font = `${weight} ${Math.round(size * 1000)}px ${face}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = colour;
  c.fillText(text, 0, 0, wide * 1000); c.restore();
}
const SERIF = 'Georgia, "Times New Roman", serif';
// invented names; no real brands
const SIGNS = {
  'sign-butcher': ["HARTE'S BUTCHERY", '#8f2d2a', '#f4ead0'], 'sign-milkbar': ["DOT'S MILK BAR", '#2f6a74', '#fbe7a6'],
  'sign-newsagent': ['VALLEY NEWSAGENCY', '#244a78', '#f4ead0'], 'sign-hair': ['HAIR BY CARMEL', '#6a3f68', '#f6dfe6'],
  'sign-bottle': ['CORNER BOTTLE SHOP', '#2f4a33', '#e9d58a'], 'sign-vet': ['LANGTON VETERINARY', '#ece2c6', '#2f6a55'],
  'sign-doctor': ['DR. R. OKAFOR', '#ece2c6', '#28303f'], 'sign-chemist': ['MERIDIAN CHEMIST', '#f2ead6', '#a32f33'],
};
/** Each trade's sign board: its colours, which a name of your own is lettered in too. */
const BOARDS = {};
function lettered(g, name, text) {
  const [back, ink] = BOARDS[name];
  g.rect(0.02, 0.03, 1.58, 0.17, shadow(0.3)); g.rect(0, 0, 1.58, 0.17, back);
  g.rect(0.018, 0.016, 1.544, 0.006, ink); g.rect(0.018, 0.148, 1.544, 0.006, ink); words(g, text, 0.79, 0.088, 0.105, ink, 1.46);
}
function board(name, text, back, ink) { BOARDS[name] = [back, ink]; DRAW[name] = (g) => lettered(g, name, text); }
for (const [name, [text, back, ink]] of Object.entries(SIGNS)) board(name, text, back, ink);
/** Billboards, painted walls and the street sign: how each is painted with words of your own. (g, its two lines,
 *  the words as typed.) */
const LETTERING = {};
/** A sign with other lettering, painted as paintPiece paints. */
export function paintSign(ctx, piece, text) { ctx.save(); if (BOARDS[piece]) lettered(painter(ctx), piece, text); else LETTERING[piece]?.(painter(ctx), signLines(text), text); ctx.restore(); }
for (const [name, year] of [['top-brick-date-a', '1912'], ['top-brick-date-b', '1926'], ['top-brick-date-c', '1938']]) DRAW[name] = (g) => {
  DRAW['top-brick-crest'](g); g.rect(0.25, 0.27, 0.5, 0.2, '#f4efe2'); g.rect(0.25, 0.45, 0.5, 0.02, shadow(0.28)); words(g, year, 0.5, 0.372, 0.15, '#4a3f38', 0.44, 700, SERIF);
};
for (const [name, lines, back, ink] of [['advert-tea', ['ROYAL PALM', 'TEA'], '#2f5a55', '#f1ddb0'], ['advert-soap', ['SUNDOWN', 'SOAP FLAKES'], '#a8503c', '#f4e6c8'], ['advert-fizz', ['DRINK', 'BIG FIZZ'], '#c9a14a', '#33405c']]) {
  LETTERING[name] = (g, [top, big]) => {
    g.c.globalAlpha = 0.82; g.rect(0, 0, 1.8, 0.8, back); g.rect(0.04, 0.04, 1.72, 0.012, ink); g.rect(0.04, 0.748, 1.72, 0.012, ink);
    if (top && big) { words(g, top, 0.9, 0.26, 0.22, ink, 1.62, 700, SERIF); words(g, big, 0.9, 0.56, 0.24, ink, 1.62, 800); } else words(g, big || top, 0.9, 0.4, 0.34, ink, 1.62, 800);
    // paint that has flaked in the weather
    g.fleck(name, 90, 0, 0, 1.8, 0.8, 'rgba(230, 220, 200, 0.5)', 0.022); g.c.globalAlpha = 1;
  };
  DRAW[name] = (g) => LETTERING[name](g, lines);
}
// a corner shop's door, set back across the corner (drawn for a right-hand corner)
DRAW['gnd-corner-door'] = (g) => {
  g.rect(0.04, 0.17, 0.5, 0.66, '#ece4cf'); g.glass(0.075, 0.205, 0.43, 0.59, 3); g.rect(0.28, 0.17, 0.018, 0.66, '#ece4cf'); g.rect(0.04, 0.83, 0.5, 0.13, '#35604f'); g.rect(0.04, 0.83, 0.5, 0.02, light(0.3));
  g.rect(0.58, 0.12, 0.42, 0.88, '#241c22'); g.poly([[0.58, 0.12], [0.72, 0.2], [0.72, 0.96], [0.58, 1]], '#4a3a3c'); g.rect(0.72, 0.2, 0.22, 0.76, '#7a4a38'); g.glass(0.755, 0.25, 0.15, 0.4, 5); g.disc(0.91, 0.68, 0.014, '#d9b45a');
  g.rect(0.58, 0.96, 0.42, 0.04, '#c9bfa8'); g.rect(0.965, 0.12, 0.035, 0.84, '#d9cfb6'); g.rect(0, 0.08, 1, 0.035, '#d9cfb6');
};
// ---- along the street ----
DRAW['power-pole'] = (g) => {
  g.rect(0.26, 0.14, 0.085, 3.16, '#6b5240'); g.rect(0.26, 0.14, 0.024, 3.16, '#9a7a5c'); g.fleck('pole', 40, 0.26, 0.2, 0.08, 3, 'rgba(40, 28, 20, 0.45)', 0.014);
  for (const [y, w] of [[0.18, 0.56], [0.42, 0.44]]) { g.rect(0.3 - w / 2, y, w, 0.04, '#58443a'); for (const x of [-0.46, -0.24, 0.24, 0.46]) g.rect(0.3 + x * w - 0.014, y - 0.05, 0.028, 0.05, '#cfd8d6'); }
  g.rect(0.34, 0.62, 0.13, 0.26, '#8e999f'); g.rect(0.34, 0.62, 0.04, 0.26, '#c2cccf'); g.rect(0.25, 2.3, 0.105, 0.12, '#e8dcbc');
};
DRAW['power-wires'] = (g) => {
  const c = g.c; c.strokeStyle = 'rgba(28, 30, 44, 0.75)'; c.lineWidth = 0.011;
  for (const [y, sag] of [[0.03, 0.13], [0.07, 0.17], [0.27, 0.12]]) { c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(0.5, y + sag * 2, 1, y); c.stroke(); }
};
DRAW['bus-stop'] = (g) => {
  g.rect(0.08, 0.28, 0.045, 0.97, '#7d8890'); g.rect(0.02, 0.02, 0.28, 0.3, '#f4efe2'); g.rect(0.02, 0.2, 0.28, 0.05, '#2f5f9a'); g.rect(0.02, 0.25, 0.28, 0.035, '#e0832f'); words(g, 'BUS', 0.16, 0.11, 0.11, '#1f2a44', 0.24, 800);
  g.rect(0.34, 0.42, 0.76, 0.06, '#3f625c'); g.rect(0.34, 0.42, 0.76, 0.018, '#8fb3a8'); for (const x of [0.38, 1.04]) g.rect(x, 0.48, 0.03, 0.77, '#46505c');
  g.rect(0.41, 0.52, 0.63, 0.5, 'rgba(160, 200, 205, 0.3)'); g.rect(0.44, 0.98, 0.58, 0.06, '#a9764a'); g.rect(0.48, 1.04, 0.03, 0.21, '#46505c'); g.rect(0.95, 1.04, 0.03, 0.21, '#46505c');
};
const wheel = (g, x, y) => { g.disc(x, y, 0.135, '#1b1d28'); g.disc(x, y, 0.066, '#9aa3aa'); g.disc(x, y, 0.024, '#4a525c'); };
/** A boxy car of the time: body in the tint, side on. */
const car = (g, w, h, cab, bed = false) => {
  const base = h - 0.13; g.rect(0.05, h - 0.04, w - 0.1, 0.04, shadow(0.3));
  g.poly(cab, '#e6e6e6'); const [a, b, c_, d] = cab; g.poly([[a[0] + 0.07, a[1] - 0.02], [b[0] + 0.045, b[1] + 0.05], [c_[0] - 0.045, c_[1] + 0.05], [d[0] - 0.07, d[1] - 0.02]], '#2e4256'); g.rect((b[0] + c_[0]) / 2 - 0.018, b[1] + 0.03, 0.036, a[1] - b[1] - 0.04, '#e6e6e6');
  g.poly([[0.02, base - 0.19], [0.1, base - 0.25], [w - 0.08, base - 0.25], [w - 0.01, base - 0.16], [w - 0.01, base], [0.02, base]], '#e9e9e9'); g.rect(0.02, base - 0.07, w - 0.03, 0.07, '#b9b9c0'); g.rect(0.02, base - 0.14, w - 0.03, 0.014, '#7d7d88');
  if (bed) { g.rect(0.08, base - 0.29, d[0] === undefined ? 0 : a[0] - 0.14, 0.05, '#c9c9ce'); }
  g.rect(0.015, base - 0.17, 0.05, 0.06, '#b23a30'); g.rect(w - 0.06, base - 0.15, 0.05, 0.055, '#f4e2a0'); wheel(g, 0.4, base + 0.01); wheel(g, w - 0.38, base + 0.01);
};
DRAW['car-sedan'] = (g) => car(g, 2, 0.72, [[0.46, 0.36], [0.64, 0.08], [1.3, 0.08], [1.55, 0.36]]);
// the police car: white with a blue band, a light bar on the roof and a badge on the door
DRAW['car-police'] = (g) => {
  car(g, 2, 0.72, [[0.46, 0.36], [0.64, 0.08], [1.3, 0.08], [1.55, 0.36]]);
  g.rect(0.04, 0.37, 1.92, 0.07, '#2f5d9a'); g.rect(0.04, 0.37, 1.92, 0.012, '#8fb4e8'); g.rect(0.78, 0.02, 0.4, 0.07, '#23252b'); g.rect(0.78, 0.02, 0.2, 0.06, '#e0483e'); g.rect(0.98, 0.02, 0.2, 0.06, '#4a7be0');
  words(g, 'POLICE', 1.12, 0.31, 0.055, '#1f3a68', 0.3, 800);
};
DRAW['car-ute'] = (g) => car(g, 2.05, 0.74, [[0.98, 0.38], [1.07, 0.08], [1.52, 0.08], [1.74, 0.38]], true);
DRAW['car-wagon'] = (g) => car(g, 1.95, 0.76, [[0.1, 0.4], [0.17, 0.08], [1.3, 0.08], [1.55, 0.4]]);

// the boards of surgeries, medical centres and hospitals (a blue H: the red cross is a protected sign)
DRAW['sign-surgery'] = (g) => { g.rect(0.012, 0.018, 0.748, 0.182, shadow(0.3)); g.rect(0, 0, 0.748, 0.182, '#2f5d46'); g.rect(0.012, 0.012, 0.724, 0.006, '#e8d9a8'); g.rect(0.012, 0.164, 0.724, 0.006, '#e8d9a8'); words(g, 'DOCTOR’S SURGERY', 0.374, 0.093, 0.075, '#f4ead0', 0.69, 800); };
DRAW['sign-medical'] = (g) => { g.rect(0.02, 0.03, 1.58, 0.21, shadow(0.3)); g.rect(0, 0, 1.58, 0.21, '#f4f6f2'); g.rect(0, 0.17, 1.58, 0.04, '#2f7f86'); g.rect(0.04, 0.03, 0.13, 0.12, '#2f7f86'); g.disc(0.105, 0.09, 0.034, '#f4f6f2'); words(g, 'MEDICAL CENTRE', 0.87, 0.092, 0.11, '#1f4a52', 1.3, 800); };
DRAW['sign-hospital'] = (g) => {
  for (const x of [0.3, 1.46]) g.rect(x, 0.36, 0.04, 0.16, '#5a5c66'); g.rect(0.02, 0.04, 1.76, 0.34, shadow(0.28)); g.rect(0, 0, 1.76, 0.34, '#f4f6f2'); g.rect(0.04, 0.04, 0.26, 0.26, '#2f5f9a'); words(g, 'H', 0.17, 0.175, 0.21, '#ffffff', 0.2, 800); words(g, 'HOSPITAL', 1.03, 0.175, 0.19, '#1f3a62', 1.34, 800);
};
// shop fronts and windows, footpath things, posts, more trees and vehicles
drawStreet(DRAW, { words, board, shadow, light, FRAME, FRAME_SHADE, INK, SERIF, LETTERING });
// houses with their front yards, park things and small buildings
drawHouses(DRAW, { words, shadow, FRAME, INK, SERIF });
drawSuburb(DRAW, { shadow, FRAME, INK });
// hoods and screens, services, roof things and wear
drawWalls(DRAW, { shadow, light, INK });
// people, birds, wheels, lamps and the building site (last, since it turns some of the vehicles round)
drawMoving(DRAW, { words, INK });
drawLights(DRAW);

export const DRAWN = Object.keys(DRAW);

/** Paints one piece at the origin of a 2D context already scaled to blocks. */
/** extra: what a piece that comes in several sizes is told (wide: how wide, in blocks). */
export function paintPiece(ctx, name, lit = false, extra = null) { ctx.save(); ctx.lineCap = 'butt'; if (lit) ctx.globalCompositeOperation = 'destination-out'; DRAW[name](extra ? Object.assign(painter(ctx, lit), extra) : painter(ctx, lit)); ctx.restore(); }

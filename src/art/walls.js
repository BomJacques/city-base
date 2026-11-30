// Stand-in art for the outsides of walls and the tops of roofs, and for wear. Same rules as standin.js (flat cut-out
// shapes, sun from the upper left, units of blocks, y downwards), which hands in its drawing helpers. No brand names.
import { unit } from '../core/random.js';

export function drawWalls(DRAW, { shadow, light, INK }) {
  const any = (list, ...seed) => list[Math.floor(unit(...seed) * list.length)];
  const arc = (g, x, y, r, a, b, colour, width) => { const c = g.c; c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const oval = (g, x, y, rx, ry, fill, turn = 0) => { const c = g.c; c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); c.fill(); };
  const STEEL = '#8e999f'; const STEEL_LIGHT = '#c8d1d4'; const STEEL_DARK = '#525c66';

  // ---- hoods, screens and lattice ----
  DRAW['hood-tin'] = (g) => {
    g.poly([[0.07, 0.02], [0.75, 0.02], [0.82, 0.16], [0, 0.16]], '#e4dfdc'); for (let x = 0.1; x < 0.76; x += 0.075) g.line(x, 0.025, x + (x - 0.41) * 0.18, 0.155, '#9a949c', 0.016);
    g.rect(0, 0.155, 0.82, 0.028, '#b4adb2'); g.rect(0.07, 0.015, 0.68, 0.014, '#ffffff');
    for (const [x, d] of [[0.05, 1], [0.77, -1]]) { g.line(x, 0.17, x + d * 0.005, 0.235, '#5f5a68', 0.016); g.line(x, 0.232, x + d * 0.07, 0.175, '#5f5a68', 0.012); }
  };
  DRAW['screen-louvre'] = (g) => {
    g.rect(0.03, 0.03, 0.81, 0.59, shadow(0.18)); for (const x of [0, 0.4, 0.8]) g.rect(x, 0, 0.04, 0.6, '#c9c4b6');
    for (let y = 0.03; y < 0.58; y += 0.082) { g.poly([[0.02, y], [0.82, y], [0.82, y + 0.032], [0.02, y + 0.048]], '#e4dfce'); g.rect(0.02, y + 0.04, 0.8, 0.012, shadow(0.4)); }
  };
  DRAW['balc-lattice'] = (g) => {
    g.rect(0, 0.05, 1, 0.035, '#efe6cf'); g.rect(0, 0.4, 1, 0.045, '#efe6cf');
    const c = g.c; c.save(); c.beginPath(); c.rect(0, 0.085, 1, 0.315); c.clip();
    for (let x = -0.4; x < 1.2; x += 0.105) { g.line(x, 0.08, x + 0.33, 0.41, '#ddd2b8', 0.016); g.line(x + 0.33, 0.08, x, 0.41, '#ddd2b8', 0.016); }
    c.restore(); for (let x = 0; x <= 1.001; x += 0.5) g.rect(x - 0.022, 0.03, 0.044, 0.43, '#f6efdc'); g.rect(0, 0.445, 1, 0.05, '#8f8068'); g.rect(0, 0.49, 1, 0.025, shadow(0.45));
  };

  // ---- services on the walls ----
  DRAW['fit-gas'] = (g) => {
    g.line(0.03, 0.34, 0.03, 0.1, '#7a6a52', 0.018); g.line(0.03, 0.1, 0.07, 0.1, '#7a6a52', 0.018); g.line(0.17, 0.1, 0.2, 0.1, '#7a6a52', 0.018); g.line(0.2, 0.1, 0.2, 0.02, '#7a6a52', 0.018);
    g.rect(0.06, 0.07, 0.12, 0.17, '#aab4a8'); g.rect(0.06, 0.07, 0.12, 0.022, '#d5ddd0'); g.rect(0.082, 0.11, 0.076, 0.045, '#e9e6d6'); g.rect(0.09, 0.125, 0.045, 0.012, INK); g.disc(0.12, 0.2, 0.018, '#7d887c');
  };
  DRAW['fit-meter'] = (g) => { g.rect(0.015, 0.015, 0.165, 0.245, shadow(0.3)); g.rect(0, 0, 0.165, 0.245, '#b9b4a4'); g.rect(0, 0, 0.165, 0.022, '#dcd7c6'); g.rect(0.025, 0.045, 0.115, 0.09, '#3a4552'); g.disc(0.082, 0.09, 0.032, '#e9e6d6'); g.line(0.082, 0.09, 0.1, 0.072, INK, 0.007); g.rect(0.07, 0.17, 0.025, 0.045, '#6a6458'); };
  DRAW['fit-junction'] = (g) => { g.rect(0.012, 0.012, 0.115, 0.145, shadow(0.3)); g.rect(0, 0, 0.115, 0.145, '#8f968f'); g.rect(0, 0, 0.115, 0.016, '#c0c8c0'); for (const [x, y] of [[0.022, 0.03], [0.09, 0.03], [0.022, 0.115], [0.09, 0.115]]) g.disc(x, y, 0.007, '#4a524c'); g.rect(0.045, 0.145, 0.022, 0.015, '#4a524c'); };
  DRAW['fit-conduit'] = (g) => { g.rect(0.032, 0, 0.026, 1, shadow(0.28)); g.rect(0.012, 0, 0.024, 1, STEEL); g.rect(0.012, 0, 0.008, 1, STEEL_LIGHT); for (const y of [0.18, 0.68]) g.rect(0, y, 0.05, 0.018, STEEL_DARK); };
  DRAW['fit-cable'] = (g) => {
    const c = g.c; c.strokeStyle = '#23252f'; c.lineWidth = 0.011;
    for (const [y, sag] of [[0.025, 0.07], [0.06, 0.1]]) { c.beginPath(); c.moveTo(0.01, y); c.quadraticCurveTo(0.26, y + sag, 0.5, y + 0.012); c.quadraticCurveTo(0.76, y + sag * 0.8, 0.99, y); c.stroke(); }
    for (const x of [0.01, 0.5, 0.99]) g.rect(x - 0.012, 0.012, 0.024, 0.065, '#4a424a');
  };
  DRAW['fit-lamp'] = (g) => { g.disc(0.06, 0.1, 0.058, 'rgba(244, 214, 144, 0.22)'); g.rect(0.042, 0, 0.036, 0.04, INK); g.poly([[0.02, 0.04], [0.1, 0.04], [0.085, 0.14], [0.035, 0.14]], '#f4d690'); g.rect(0.02, 0.035, 0.08, 0.014, INK); g.rect(0.032, 0.14, 0.056, 0.018, INK); };
  DRAW['fit-dish'] = (g) => { g.line(0.19, 0.22, 0.13, 0.13, STEEL_DARK, 0.018); oval(g, 0.11, 0.1, 0.095, 0.082, shadow(0.25), -0.5); oval(g, 0.095, 0.09, 0.092, 0.078, '#d9dcd6', -0.5); oval(g, 0.088, 0.085, 0.06, 0.048, '#eef0ea', -0.5); g.line(0.1, 0.1, 0.19, 0.04, STEEL_DARK, 0.01); g.disc(0.19, 0.04, 0.016, STEEL_DARK); };

  // ---- more for the roofs (feet at the bottom) ----
  DRAW['roof-hoist'] = (g) => {
    // a rotary clothes line with the washing out
    g.rect(0.53, 0.22, 0.035, 0.73, STEEL); g.rect(0.53, 0.22, 0.012, 0.73, STEEL_LIGHT); g.rect(0.47, 0.92, 0.16, 0.03, STEEL_DARK);
    for (const x of [0.04, 1.06]) g.line(0.55, 0.24, x, 0.34, STEEL, 0.016); g.line(0.55, 0.24, 0.3, 0.19, STEEL_DARK, 0.012); g.line(0.55, 0.24, 0.8, 0.19, STEEL_DARK, 0.012);
    g.line(0.04, 0.34, 0.3, 0.19, '#6a747e', 0.007); g.line(0.3, 0.19, 0.8, 0.19, '#6a747e', 0.007); g.line(0.8, 0.19, 1.06, 0.34, '#6a747e', 0.007);
    for (const [x, y, w, h, f] of [[0.08, 0.335, 0.13, 0.26, '#e9e2d0'], [0.25, 0.305, 0.1, 0.19, '#c9605a'], [0.68, 0.3, 0.11, 0.31, '#6f93a8'], [0.84, 0.32, 0.14, 0.2, '#e9c46a'], [0.36, 0.2, 0.1, 0.15, '#f4efe2']]) { g.rect(x, y, w, h, f); g.rect(x + w * 0.7, y, w * 0.3, h, shadow(0.12)); g.rect(x + 0.015, y - 0.012, 0.015, 0.03, '#a9764a'); }
  };
  DRAW['roof-tank'] = (g) => {
    for (const x of [0.1, 0.55]) { g.rect(x, 0.62, 0.045, 0.23, STEEL_DARK); } g.line(0.12, 0.82, 0.57, 0.65, STEEL_DARK, 0.018);
    g.rect(0.06, 0.16, 0.58, 0.48, '#9aa8ac'); for (let x = 0.08; x < 0.63; x += 0.062) g.rect(x, 0.16, 0.022, 0.48, '#c2ced0'); g.rect(0.5, 0.16, 0.14, 0.48, shadow(0.22));
    for (const y of [0.2, 0.55]) g.rect(0.05, y, 0.6, 0.022, '#6f7c82'); g.poly([[0.05, 0.16], [0.35, 0.03], [0.65, 0.16]], '#b5c0c2'); g.rect(0.33, 0, 0.04, 0.05, STEEL_DARK);
  };
  DRAW['roof-chimney'] = (g) => { g.rect(0.07, 0.16, 0.17, 0.46, '#9c5c48'); for (let y = 0.2; y < 0.6; y += 0.06) g.rect(0.07, y, 0.17, 0.01, '#7a4638'); g.rect(0.19, 0.16, 0.05, 0.46, shadow(0.3)); g.rect(0.045, 0.11, 0.22, 0.06, '#c9b690'); for (const x of [0.075, 0.17]) { g.rect(x, 0.015, 0.06, 0.1, '#b8704f'); g.rect(x - 0.008, 0.008, 0.076, 0.022, '#8a4e38'); } };
  DRAW['roof-whirly'] = (g) => { g.rect(0.09, 0.22, 0.08, 0.2, STEEL); g.rect(0.09, 0.22, 0.025, 0.2, STEEL_LIGHT); g.rect(0.06, 0.39, 0.14, 0.03, STEEL_DARK); oval(g, 0.13, 0.15, 0.115, 0.095, '#aab6ba'); for (let i = -3; i <= 3; i++) oval(g, 0.13 + i * 0.03, 0.15, 0.008, 0.085 - Math.abs(i) * 0.008, i < 0 ? '#e4ecee' : '#6f7c82'); g.rect(0.07, 0.045, 0.12, 0.025, STEEL_DARK); g.disc(0.13, 0.04, 0.02, STEEL_LIGHT); };
  DRAW['roof-skylight'] = (g) => { g.poly([[0.02, 0.33], [0.12, 0.07], [0.54, 0.07], [0.64, 0.33]], '#e4ddca'); g.poly([[0.07, 0.3], [0.15, 0.1], [0.51, 0.1], [0.59, 0.3]], '#3f5a70'); g.poly([[0.2, 0.1], [0.3, 0.1], [0.19, 0.3], [0.1, 0.3]], light(0.3)); for (const x of [0.27, 0.39]) g.line(x, 0.09, x + (x - 0.33) * 0.5, 0.31, '#e4ddca', 0.014); g.rect(0, 0.31, 0.66, 0.03, '#a9a294'); };
  DRAW['roof-cat'] = (g) => { oval(g, 0.2, 0.21, 0.1, 0.085, '#3a3440'); g.disc(0.11, 0.12, 0.058, '#3a3440'); g.poly([[0.056, 0.1], [0.065, 0.025], [0.11, 0.075]], '#3a3440'); g.poly([[0.164, 0.1], [0.155, 0.025], [0.11, 0.075]], '#3a3440'); g.disc(0.09, 0.115, 0.009, '#e9d58a'); g.disc(0.13, 0.115, 0.009, '#e9d58a'); arc(g, 0.27, 0.2, 0.065, -1.4, 1.3, '#3a3440', 0.028); g.rect(0.1, 0.275, 0.04, 0.025, '#e9e2d0'); g.rect(0.17, 0.275, 0.04, 0.025, '#e9e2d0'); };
  DRAW['roof-cooling'] = (g) => { for (const x of [0.1, 0.66]) g.rect(x, 0.62, 0.05, 0.1, STEEL_DARK); g.rect(0.04, 0.18, 0.74, 0.46, '#b9bfbc'); g.rect(0.04, 0.18, 0.74, 0.025, '#e2e8e4'); g.rect(0.62, 0.18, 0.16, 0.46, shadow(0.22)); for (let y = 0.26; y < 0.6; y += 0.055) g.rect(0.08, y, 0.4, 0.026, '#6f787a'); oval(g, 0.41, 0.16, 0.24, 0.07, '#8e999a'); oval(g, 0.41, 0.15, 0.19, 0.045, '#3a424c'); for (const a of [0.3, 2.4, 4.5]) g.line(0.41, 0.15, 0.41 + Math.cos(a) * 0.17, 0.15 + Math.sin(a) * 0.036, STEEL_LIGHT, 0.016); g.rect(0.55, 0.3, 0.18, 0.2, '#9aa29f'); };
  DRAW['roof-antenna'] = (g) => {
    g.rect(0.265, 0.1, 0.03, 1.15, STEEL); g.rect(0.265, 0.1, 0.01, 1.15, STEEL_LIGHT); for (const x of [0.05, 0.51]) g.line(0.28, 0.75, x, 1.24, STEEL_DARK, 0.014);
    for (const [x, y] of [[0.08, 0.14], [0.4, 0.1], [0.24, 0.46]]) { g.rect(x + 0.012, y + 0.012, 0.075, 0.3, shadow(0.25)); g.rect(x, y, 0.075, 0.3, '#dfe2dc'); g.rect(x, y, 0.022, 0.3, '#ffffff'); }
    g.line(0.12, 0.2, 0.28, 0.22, STEEL_DARK, 0.012); g.line(0.42, 0.18, 0.28, 0.2, STEEL_DARK, 0.012); g.disc(0.28, 0.08, 0.026, '#c9453f');
  };
  DRAW['roof-whip'] = (g) => { g.line(0.15, 1.3, 0.15, 0.25, STEEL, 0.026); g.line(0.15, 0.25, 0.15, 0.02, STEEL_DARK, 0.011); g.line(0.06, 1.3, 0.04, 0.55, STEEL_DARK, 0.012); g.line(0.24, 1.3, 0.27, 0.7, STEEL_DARK, 0.012); for (const y of [0.55, 0.85]) g.line(0.05, y, 0.26, y, STEEL, 0.012); g.disc(0.15, 0.025, 0.018, '#c9453f'); g.rect(0.02, 1.29, 0.26, 0.05, STEEL_DARK); };

  // ---- what holds floors up (drawn in light greys, coloured by the game) ----
  const curve = (g, pts, fill) => { const c = g.c; c.fillStyle = fill; c.beginPath(); for (const [kind, ...v] of pts) { if (kind === 'M') c.moveTo(...v); else if (kind === 'L') c.lineTo(...v); else c.quadraticCurveTo(...v); } c.closePath(); c.fill(); };
  DRAW['fill-bracket'] = (g) => {
    // a stone corbel curving out from the wall on its left, under a flat head
    curve(g, [['M', 0, 0.1], ['L', 0.94, 0.1], ['L', 0.94, 0.2], ['Q', 0.28, 0.24, 0.2, 0.9], ['L', 0, 0.9]], '#d9d5d2');
    curve(g, [['M', 0.2, 0.9], ['Q', 0.28, 0.24, 0.94, 0.2], ['L', 0.94, 0.25], ['Q', 0.34, 0.3, 0.25, 0.9]], '#8d8791');
    g.rect(0, 0, 1, 0.11, '#f4f1ee'); g.rect(0, 0.095, 1, 0.025, '#9b959c'); for (const [x, y] of [[0.1, 0.34], [0.34, 0.19], [0.09, 0.6]]) g.disc(x, y, 0.035, '#bdb7ba'); g.rect(0, 0.1, 0.045, 0.8, '#f4f1ee'); g.rect(0, 0.86, 0.27, 0.04, '#b6b0b4');
  };
  DRAW['fill-span'] = (g) => {
    curve(g, [['M', 0, 0], ['L', 1, 0], ['L', 1, 0.62], ['L', 0.93, 0.62], ['Q', 0.5, -0.1, 0.07, 0.62], ['L', 0, 0.62]], '#d9d5d2');
    curve(g, [['M', 0.07, 0.62], ['Q', 0.5, -0.1, 0.93, 0.62], ['L', 0.88, 0.62], ['Q', 0.5, 0.01, 0.12, 0.62]], '#8d8791');
    g.rect(0, 0, 1, 0.075, '#f4f1ee'); g.rect(0, 0.07, 1, 0.022, '#9b959c'); g.poly([[0.46, 0.092], [0.54, 0.092], [0.525, 0.235], [0.475, 0.235]], '#efebe8');
    for (const x of [0.16, 0.3, 0.7, 0.84]) g.line(x, 0.1, x + (x - 0.5) * 0.18, 0.2, '#b6b0b4', 0.01);
  };
  DRAW['fill-pier'] = (g) => {
    g.rect(0, 0, 0.3, 1, '#d9d5d2'); g.rect(0, 0, 0.07, 1, '#f4f1ee'); g.rect(0.22, 0, 0.08, 1, '#a9a3a9');
    for (let y = 0; y < 1; y += 0.2) { g.rect(0, y, 0.3, 0.012, '#9b959c'); g.rect(0, y + 0.012, 0.22, 0.008, '#f1eeeb'); }
  };
  DRAW['fill-arch'] = (g) => {
    g.rect(0, 0, 1, 1, '#d9d5d2'); for (let y = 0.02; y < 1; y += 0.14) g.rect(0, y, 1, 0.008, '#bdb7ba');
    // the way through, dark, with a ring of stones over it
    curve(g, [['M', 0.1, 1], ['L', 0.1, 0.5], ['Q', 0.5, -0.18, 0.9, 0.5], ['L', 0.9, 1]], '#efebe8');
    curve(g, [['M', 0.16, 1], ['L', 0.16, 0.52], ['Q', 0.5, -0.06, 0.84, 0.52], ['L', 0.84, 1]], '#4a4458');
    curve(g, [['M', 0.16, 1], ['L', 0.16, 0.52], ['Q', 0.3, 0.28, 0.42, 0.25], ['L', 0.28, 0.5], ['L', 0.28, 1]], '#2f2b40');
    g.rect(0.16, 0.93, 0.68, 0.07, '#6a6472'); for (const x of [0.04, 0.9]) g.rect(x, 0.5, 0.07, 0.035, '#9b959c'); g.rect(0, 0.97, 1, 0.03, '#a9a3a9');
  };

  // ---- wear ----
  const blot = (g, name, n, cx, cy, rx, ry, colours, r) => { for (let i = 0; i < n; i++) { const a = unit(name, i, 'a') * Math.PI * 2; const d = Math.sqrt(unit(name, i, 'd')); oval(g, cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, r * (0.5 + unit(name, i, 'r')), r * 0.7 * (0.5 + unit(name, i, 's')), any(colours, name, i, 'c'), a); } };
  DRAW['peel'] = (g) => {
    const flake = [[0.04, 0.12], [0.13, 0.05], [0.2, 0.09], [0.31, 0.03], [0.4, 0.13], [0.35, 0.2], [0.41, 0.28], [0.27, 0.31], [0.2, 0.26], [0.09, 0.3], [0.11, 0.2]];
    g.poly(flake.map(([x, y]) => [x + 0.008, y + 0.012]), shadow(0.3)); g.poly(flake, 'rgba(168, 150, 132, 0.92)'); g.poly(flake.map(([x, y]) => [0.21 + (x - 0.21) * 0.62, 0.17 + (y - 0.17) * 0.62]), 'rgba(138, 104, 88, 0.85)');
    g.line(0.13, 0.05, 0.16, 0.11, 'rgba(250, 244, 228, 0.8)', 0.012); g.line(0.31, 0.03, 0.29, 0.09, 'rgba(250, 244, 228, 0.7)', 0.01); blot(g, 'peelbits', 8, 0.22, 0.17, 0.2, 0.15, ['rgba(168, 150, 132, 0.8)'], 0.014);
  };
  DRAW['rust'] = (g) => { const c = g.c; for (const [x, h, w, a] of [[0.05, 0.38, 0.035, 0.5], [0.085, 0.26, 0.025, 0.4], [0.03, 0.2, 0.018, 0.35]]) { c.fillStyle = g.grad(0, 0, 0, h, [`rgba(150, 76, 34, ${a + 0.2})`, `rgba(160, 90, 44, ${a})`, 'rgba(160, 90, 44, 0)']); c.fillRect(x - w / 2, 0.01, w, h); } blot(g, 'rusthead', 12, 0.065, 0.025, 0.055, 0.018, ['rgba(128, 62, 28, 0.85)', 'rgba(170, 92, 40, 0.8)'], 0.016); };
  DRAW['mould'] = (g) => { blot(g, 'mould', 70, 0.4, 0.28, 0.36, 0.1, ['rgba(42, 62, 46, 0.42)', 'rgba(58, 74, 48, 0.36)', 'rgba(30, 40, 40, 0.35)'], 0.04); blot(g, 'mouldup', 26, 0.34, 0.16, 0.22, 0.12, ['rgba(48, 66, 46, 0.3)'], 0.022); };
  DRAW['crack'] = (g) => { const way = [[0.08, 0.01], [0.13, 0.09], [0.1, 0.16], [0.18, 0.24], [0.15, 0.33], [0.22, 0.4], [0.2, 0.49]]; for (let i = 0; i + 1 < way.length; i++) { g.line(way[i][0] + 0.006, way[i][1], way[i + 1][0] + 0.006, way[i + 1][1], light(0.35), 0.006); g.line(...way[i], ...way[i + 1], 'rgba(40, 30, 36, 0.75)', 0.009 - i * 0.001); } g.line(0.18, 0.24, 0.27, 0.27, 'rgba(40, 30, 36, 0.6)', 0.005); };
  DRAW['boards'] = (g) => {
    for (const [y, tilt] of [[0.04, 0.02], [0.16, -0.015], [0.28, 0.01]]) { g.poly([[0, y + tilt + 0.012], [0.5, y - tilt + 0.012], [0.5, y - tilt + 0.092], [0, y + tilt + 0.092]], shadow(0.3)); g.poly([[0, y + tilt], [0.5, y - tilt], [0.5, y - tilt + 0.082], [0, y + tilt + 0.082]], '#9a7654'); g.line(0.02, y + tilt + 0.012, 0.48, y - tilt + 0.012, '#c09c74', 0.009); for (const x of [0.04, 0.46]) g.disc(x, y + 0.042, 0.009, '#3a3038'); }
    g.line(0.04, 0.06, 0.46, 0.34, '#7a5a3e', 0.045);
  };
}

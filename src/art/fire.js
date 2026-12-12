// Stand-in art for fire: flames, smoke and water, what a fire leaves (a black hole where a window was, soot, a heap of
// rubble) and the burnt-out look of a whole lot. Same rules as standin.js: flat cut-out shapes, units of blocks, y down.
import { unit } from '../core/random.js';

export function drawFire(DRAW) {
  const COAL = '#17120f'; const ASH = '#3a3532'; const TIMBER = '#2a1f18'; const TIN = '#6b6f73';
  const tongue = (g, cx, base, w, h, lean, outer, mid, core) => {
    const l = cx - w / 2; const r = cx + w / 2; const tip = cx + lean * w;
    g.poly([[l, base], [l + w * 0.05, base - h * 0.45], [cx - w * 0.1, base - h * 0.62], [tip, base - h], [cx + w * 0.16, base - h * 0.6], [r - w * 0.04, base - h * 0.42], [r, base]], outer);
    g.poly([[l + w * 0.22, base], [cx - w * 0.12, base - h * 0.5], [tip * 0.5 + cx * 0.5, base - h * 0.74], [cx + w * 0.14, base - h * 0.45], [r - w * 0.22, base]], mid);
    g.poly([[l + w * 0.36, base], [cx, base - h * 0.4], [r - w * 0.36, base]], core);
  };
  // ---- the flames: three frames, drawn to be cycled and mixed ----
  DRAW['fire-a'] = (g) => { tongue(g, 0.25, 0.9, 0.46, 0.84, 0.18, '#e0521f', '#f7931e', '#ffe27a'); tongue(g, 0.1, 0.9, 0.2, 0.46, -0.2, '#e0521f', '#f7931e', '#ffe27a'); };
  DRAW['fire-b'] = (g) => { tongue(g, 0.26, 0.9, 0.44, 0.9, -0.2, '#e0521f', '#f7931e', '#ffe27a'); tongue(g, 0.4, 0.9, 0.18, 0.5, 0.25, '#d9431a', '#f48a1f', '#ffe27a'); };
  DRAW['fire-c'] = (g) => { tongue(g, 0.25, 0.9, 0.5, 0.74, 0.05, '#e0521f', '#f7931e', '#ffe27a'); tongue(g, 0.14, 0.9, 0.18, 0.55, 0.3, '#d9431a', '#f48a1f', '#ffe27a'); tongue(g, 0.38, 0.9, 0.16, 0.42, -0.3, '#d9431a', '#f48a1f', '#ffe27a'); };
  DRAW['smoke'] = (g) => { for (const [x, y, r, c] of [[0.3, 0.42, 0.26, 'rgba(50,48,52,0.9)'], [0.18, 0.3, 0.17, 'rgba(70,68,72,0.9)'], [0.42, 0.28, 0.2, 'rgba(62,60,64,0.9)'], [0.3, 0.2, 0.15, 'rgba(84,82,86,0.9)']]) g.disc(x, y, r, c); };
  DRAW['spray'] = (g) => { g.disc(0.04, 0.04, 0.036, 'rgba(190,225,255,0.95)'); g.disc(0.032, 0.032, 0.014, '#ffffff'); };

  // ---- what a fire leaves on a block-built building ----
  DRAW['burnt-hole'] = (g) => {
    g.rect(0, 0, 1, 1, COAL); g.rect(0, 0, 1, 0.1, '#2c2420'); g.rect(0, 0, 0.07, 1, '#2c2420'); g.rect(0.93, 0, 0.07, 1, '#2c2420');
    g.poly([[0.1, 1], [0.18, 0.6], [0.32, 0.8], [0.45, 0.5], [0.6, 0.78], [0.78, 0.55], [0.9, 1]], '#0c0908');
    g.line(0.5, 0.1, 0.5, 0.55, '#3a2a20', 0.05);
  };
  DRAW['burnt-wash'] = (g) => {
    g.rect(0, 0, 1, 1, 'rgba(18,13,10,0.34)'); g.fleck('wash', 40, 0, 0, 1, 1, 'rgba(10,8,6,0.35)', 0.03);
    for (let i = 0; i < 4; i++) g.rect(0.12 + i * 0.22 + unit('wash', i) * 0.06, 0, 0.07, 0.35 + unit('wash', i, 'h') * 0.4, 'rgba(10,8,6,0.3)');
  };
  const heap = (g, w, h, seed) => {
    const pts = [[0, h]]; const n = Math.max(5, Math.round(w * 6));
    for (let i = 1; i < n; i++) { const t = i / n; pts.push([t * w, h - h * (0.25 + 0.7 * Math.sin(Math.PI * t)) * (0.55 + 0.45 * unit(seed, i))]); }
    pts.push([w, h]); g.poly(pts, ASH);
    g.fleck(`${seed}c`, Math.round(w * 40), 0.02, h * 0.3, w - 0.04, h * 0.7, COAL, 0.035);
    for (let i = 0; i < Math.round(w * 4); i++) { const x = 0.05 + unit(seed, 'bx', i) * (w - 0.2); const y = h - 0.04 - unit(seed, 'by', i) * h * 0.55; g.rect(x, y, 0.07 + unit(seed, 'bw', i) * 0.08, 0.04, ['#6a3e30', '#7b4a38', '#4a2c24'][i % 3]); }
    for (let i = 0; i < Math.round(w * 3); i++) { const x = 0.04 + unit(seed, 'tx', i) * (w - 0.2); const y = h - 0.03 - unit(seed, 'ty', i) * h * 0.5; const a = (unit(seed, 'ta', i) - 0.5) * 1.4; g.line(x, y, x + Math.sin(a) * 0.3, y - Math.cos(a) * 0.22, TIMBER, 0.03); }
  };
  DRAW['rubble-a'] = (g) => heap(g, 1, 0.4, 'ra');
  DRAW['rubble-b'] = (g) => { heap(g, 1, 0.5, 'rb'); g.poly([[0.55, 0.5], [0.62, 0.22], [0.78, 0.18], [0.84, 0.5]], '#4a2c24'); };

  // ---- a lot that has burnt to the ground: a heap, a chimney still standing, tin sheets, the old fence ----
  DRAW['rubble-lot'] = (g) => {
    const W = g.wide ?? 3; const H = 0.6; heap(g, W, H, 'rl');
    const cx = W * (0.25 + 0.5 * unit('chimney', Math.round(W * 10))); g.rect(cx, H - 0.54, 0.16, 0.54, '#5a3a30'); g.rect(cx - 0.02, H - 0.57, 0.2, 0.04, '#2a2220'); g.fleck('chim', 12, cx, H - 0.5, 0.16, 0.46, COAL, 0.03);
    for (let i = 0; i < Math.max(2, Math.round(W)); i++) { const x = 0.2 + unit('tin', i) * (W - 0.6); g.poly([[x, H - 0.12], [x + 0.5, H - 0.3 - unit('tin', i, 'h') * 0.12], [x + 0.54, H - 0.25], [x + 0.06, H - 0.05]], TIN); g.line(x + 0.05, H - 0.1, x + 0.5, H - 0.27, '#8a8e92', 0.012); }
    for (let i = 0; i < Math.round(W * 5); i++) g.rect(0.04 + i * (W - 0.1) / (W * 5), H - 0.06 - unit('post', i) * 0.1, 0.025, 0.1 + unit('post', i, 'h') * 0.12, '#1d1612');
  };

  // ---- clearing up: a bulldozer (facing right; its blade is a piece of its own, pinned to its arm), a semi-trailer truck and its load ----
  const YELLOW = '#e8b520'; const DEEP = '#b88a10'; const STEEL = '#8b9199'; const BLACK = '#23252a';
  DRAW['dozer'] = (g) => {
    const G = 1.05;
    // tracks: a dark belt over rollers
    g.poly([[0.1, G - 0.16], [0.22, G - 0.33], [1.62, G - 0.33], [1.78, G - 0.16], [1.7, G], [0.18, G]], BLACK);
    for (const x of [0.3, 0.62, 0.95, 1.28, 1.52]) { g.disc(x, G - 0.15, 0.085, '#4a4e55'); g.disc(x, G - 0.15, 0.03, '#8b9199'); }
    g.disc(0.22, G - 0.17, 0.13, '#3a3d43'); g.disc(1.64, G - 0.17, 0.12, '#3a3d43');
    for (let x = 0.14; x < 1.74; x += 0.1) g.rect(x, G - 0.012, 0.05, 0.012, '#5a5e66');
    // body, hood and the cab with its roof and pillars
    g.rect(0.28, G - 0.56, 1.34, 0.26, YELLOW); g.rect(0.28, G - 0.34, 1.34, 0.04, DEEP);
    g.poly([[0.82, G - 0.56], [0.86, G - 0.7], [1.6, G - 0.68], [1.64, G - 0.56]], YELLOW); g.rect(1.45, G - 0.66, 0.16, 0.08, DEEP);
    for (let y = G - 0.65; y < G - 0.58; y += 0.03) g.rect(1.47, y, 0.12, 0.012, BLACK);
    g.rect(0.3, G - 0.93, 0.56, 0.4, YELLOW); g.rect(0.38, G - 0.86, 0.4, 0.26, '#3c5666'); g.rect(0.38, G - 0.86, 0.4, 0.07, 'rgba(255,255,255,0.25)');
    g.rect(0.26, G - 0.98, 0.66, 0.05, '#7a7d84'); g.rect(0.3, G - 0.95, 0.04, 0.1, '#7a7d84'); g.rect(0.86, G - 0.95, 0.04, 0.1, '#7a7d84');
    g.rect(1.3, G - 0.98, 0.05, 0.3, '#3a3d43'); g.rect(1.28, G - 1.02, 0.09, 0.05, '#3a3d43');
    g.disc(1.64, G - 0.37, 0.05, DEEP);
  };
  DRAW['dozer-blade'] = (g) => {
    g.line(0.06, 0.1, 0.52, 0.6, DEEP, 0.075); g.line(0.1, 0.06, 0.55, 0.56, YELLOW, 0.04);
    g.poly([[0.48, 0.34], [0.7, 0.26], [0.9, 0.36], [0.88, 0.92], [0.7, 0.98], [0.5, 0.78]], STEEL); g.poly([[0.7, 0.26], [0.9, 0.36], [0.88, 0.5], [0.7, 0.42]], '#aab0b8');
    for (let y = 0.5; y < 0.9; y += 0.12) g.line(0.86, y, 0.95, y + 0.04, '#cfd3d8', 0.02);
    g.disc(0.06, 0.09, 0.045, '#3a3d43');
  };
  DRAW['truck-semi'] = (g) => {
    const G = 1.3; const BODY = '#2f6aa8'; const STRIPE = '#f2f0ea';
    // the trailer: chassis, a steel box with ribs, rails along the top, the rear light, a landing leg
    g.rect(0.1, G - 0.3, 3.7, 0.06, BLACK);
    g.rect(0.1, G - 0.88, 3.62, 0.58, '#7a8794'); g.rect(0.1, G - 0.9, 3.62, 0.05, '#a5afb9');
    for (let x = 0.28; x < 3.6; x += 0.3) g.rect(x, G - 0.84, 0.03, 0.5, 'rgba(30,38,48,0.35)');
    g.rect(0.1, G - 0.5, 3.62, 0.03, 'rgba(255,255,255,0.18)'); g.rect(0.1, G - 0.84, 0.05, 0.1, '#d2392f');
    g.rect(3.1, G - 0.3, 0.05, 0.2, '#5a5e66'); g.rect(3.04, G - 0.12, 0.17, 0.03, '#5a5e66');
    for (const x of [0.55, 0.95, 1.35]) { g.rect(x - 0.17, G - 0.3, 0.34, 0.05, BLACK); }
    // the cab: a deep box over the engine, a slanted windscreen, a door, a stack, a bumper and a lamp
    g.rect(3.78, G - 0.3, 1.72, 0.06, BLACK);
    g.poly([[3.95, G - 0.3], [3.95, G - 1.0], [4.05, G - 1.1], [5.0, G - 1.1], [5.34, G - 0.7], [5.4, G - 0.3]], BODY);
    g.poly([[4.98, G - 1.04], [5.28, G - 0.72], [5.0, G - 0.72]], '#4c7690'); g.rect(4.2, G - 1.0, 0.7, 0.3, '#4c7690'); g.rect(4.2, G - 1.0, 0.7, 0.07, 'rgba(255,255,255,0.28)');
    g.rect(3.95, G - 0.52, 1.45, 0.06, STRIPE); g.line(4.62, G - 1.0, 4.62, G - 0.34, 'rgba(10,20,30,0.45)', 0.015); g.rect(4.52, G - 0.64, 0.08, 0.025, '#d8dde2');
    g.rect(5.4, G - 0.52, 0.16, 0.26, '#3a3d43'); g.rect(5.36, G - 0.34, 0.22, 0.06, '#c9ced3'); g.disc(5.46, G - 0.58, 0.05, '#fff2c0');
    g.rect(3.98, G - 1.5 + 0.4, 0.06, 0.5, '#bfc5cb'); g.rect(3.96, G - 1.5 + 0.38, 0.1, 0.04, '#9aa0a6');
    for (const x of [4.25, 4.65, 5.15]) { g.rect(x - 0.2, G - 0.34, 0.4, 0.05, BLACK); }
  };
  DRAW['semi-load'] = (g) => {
    const H = 0.55; g.poly([[0.05, H], [0.12, H - 0.18], [0.45, H - 0.34], [0.9, H - 0.46], [1.4, H - 0.5], [1.95, H - 0.4], [2.45, H - 0.3], [2.85, H - 0.14], [2.95, H]], '#2a2523');
    for (let i = 0; i < 26; i++) { const x = 0.15 + unit('sl', i, 'x') * 2.6; const top = H - 0.46 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 0.05) / 2.9))); const y = top + unit('sl', i, 'y') * (H - top - 0.08); g.rect(x, y, 0.08 + unit('sl', i, 'w') * 0.12, 0.05 + unit('sl', i, 'h') * 0.04, ['#6a3e30', '#7b4a38', '#4a2c24', '#6b6f73', '#3a3532'][i % 5]); }
    for (let i = 0; i < 5; i++) { const x = 0.3 + unit('sb', i) * 2.2; g.line(x, H - 0.08, x + (unit('sb', i, 'a') - 0.5) * 0.6, H - 0.44 + unit('sb', i, 'b') * 0.1, '#2a1f18', 0.03); }
  };
}

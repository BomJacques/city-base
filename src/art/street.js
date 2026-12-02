// Stand-in art for the street: shop fronts, what is in the windows, footpath things, posts, trees and vehicles.
// Same rules as standin.js (flat cut-out shapes, sun from the upper left, units of blocks, y downwards), which hands in
// its drawing helpers. Names and headlines are invented: no real brands or mastheads.
import { unit } from '../core/random.js';

export function drawStreet(DRAW, { words, board, shadow, light, FRAME, FRAME_SHADE, INK, SERIF, LETTERING }) {
  const any = (list, ...seed) => list[Math.floor(unit(...seed) * list.length)];
  const arc = (g, x, y, r, a, b, colour, width) => { const c = g.c; c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const oval = (g, x, y, rx, ry, fill, turn = 0) => { const c = g.c; c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); c.fill(); };
  /** A rectangle with an arched head. */
  const arched = (g, x, y, w, h, fill) => { const c = g.c; c.fillStyle = fill; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w * 0.28); c.quadraticCurveTo(x + w / 2, y - w * 0.18, x + w, y + w * 0.28); c.lineTo(x + w, y + h); c.closePath(); c.fill(); };
  const dim = (g, x, y, w, h) => g.pane(x, y, w, h, g.grad(0, y, 0, y + h, ['#161d2b', '#2d3140', '#4a3f3c']));
  const glint = (g, x, y, w, h) => g.poly([[x + w * 0.6, y], [x + w * 0.8, y], [x + w * 0.35, y + h], [x + w * 0.15, y + h]], 'rgba(210, 228, 230, 0.12)');
  const head = (g) => g.rect(0.05, 0.28, 0.9, 0.06, '#d8cbaa');
  const door = (g, x, y, w, h, wood = '#6e4336') => { g.rect(x, y, w, h, '#171b28'); g.rect(x + 0.02, y + 0.03, w - 0.04, h - 0.03, wood); g.rect(x + 0.05, y + 0.08, w - 0.1, h * 0.42, '#47606e'); g.disc(x + w - 0.06, y + h * 0.66, 0.012, '#e0bd6c'); };

  // ---- more shop fronts (1 x 1: the bay's ground floor, from y 0.28 down) ----
  DRAW['gnd-shop-arch'] = (g) => {
    g.rect(0.04, 0.27, 0.92, 0.73, '#d8c9a8'); g.rect(0.04, 0.27, 0.92, 0.025, '#efe3c4');
    arched(g, 0.1, 0.31, 0.8, 0.55, '#4f6b58'); arched(g, 0.13, 0.345, 0.74, 0.5, g.paneFill('#1d2535', 0.345, 0.5)); g.paneDone(); g.rect(0.13, 0.62, 0.74, 0.22, 'rgba(110, 88, 70, 0.35)'); glint(g, 0.13, 0.42, 0.74, 0.42);
    g.rect(0.13, 0.45, 0.74, 0.016, '#4f6b58'); for (const x of [0.37, 0.615]) g.rect(x, 0.36, 0.016, 0.1, '#4f6b58'); g.rect(0.492, 0.45, 0.016, 0.39, '#4f6b58');
    g.rect(0.08, 0.84, 0.84, 0.04, '#efe3c4'); g.rect(0.1, 0.88, 0.8, 0.12, '#4f6b58'); for (const x of [0.14, 0.52]) g.rect(x, 0.9, 0.34, 0.07, '#678a72');
  };
  DRAW['gnd-shop-recess'] = (g) => {
    head(g); g.rect(0.05, 0.34, 0.9, 0.66, FRAME);
    for (const x of [0.07, 0.63]) { dim(g, x, 0.36, 0.3, 0.47); glint(g, x, 0.36, 0.3, 0.47); g.rect(x, 0.835, 0.3, 0.165, '#7d4a3e'); g.rect(x, 0.835, 0.3, 0.018, '#c79a80'); }
    g.rect(0.39, 0.36, 0.22, 0.64, '#12151f'); g.poly([[0.37, 0.36], [0.43, 0.42], [0.43, 0.92], [0.37, 0.97]], '#33414f'); g.poly([[0.63, 0.36], [0.57, 0.42], [0.57, 0.92], [0.63, 0.97]], '#26303c');
    door(g, 0.43, 0.42, 0.14, 0.5, '#8a5a3c'); g.poly([[0.37, 1], [0.43, 0.92], [0.57, 0.92], [0.63, 1]], '#c9bda2'); for (let i = 0; i < 4; i++) g.rect(0.44 + i * 0.033, 0.945, 0.016, 0.02, '#6f5a4a');
  };
  DRAW['gnd-shop-strips'] = (g) => {
    head(g); g.rect(0.05, 0.34, 0.56, 0.66, FRAME); dim(g, 0.075, 0.365, 0.51, 0.45); glint(g, 0.075, 0.365, 0.51, 0.45); g.rect(0.325, 0.34, 0.016, 0.48, FRAME);
    g.rect(0.05, 0.83, 0.56, 0.17, '#b8863f'); for (let x = 0.07; x < 0.58; x += 0.1) g.rect(x, 0.85, 0.075, 0.12, '#caa05a');
    g.rect(0.65, 0.34, 0.3, 0.66, FRAME); g.rect(0.675, 0.365, 0.25, 0.635, '#171b28');
    // the plastic strip curtain
    for (let i = 0; i < 12; i++) { const x = 0.677 + i * 0.0205; g.rect(x, 0.38, 0.015, 0.575 + unit('strip', i) * 0.025, ['#c9493f', '#e2b93f', '#3f8f7a', '#e9e2d0', '#4a6fa8'][i % 5]); }
    g.rect(0.67, 0.365, 0.26, 0.03, '#a99f8a'); g.rect(0.63, 0.97, 0.34, 0.03, '#bdb4a2');
  };
  DRAW['gnd-shop-deco'] = (g) => {
    g.rect(0.03, 0.27, 0.94, 0.73, '#20262f'); g.rect(0.03, 0.3, 0.94, 0.018, '#d5dcdc'); g.rect(0.03, 0.33, 0.94, 0.01, '#d5dcdc');
    const c = g.c; c.fillStyle = '#c9d1d1'; c.beginPath(); c.moveTo(0.07, 0.84); c.lineTo(0.07, 0.37); c.lineTo(0.56, 0.37); c.quadraticCurveTo(0.68, 0.37, 0.68, 0.5); c.lineTo(0.68, 0.84); c.fill();
    c.fillStyle = g.paneFill(g.grad(0, 0.39, 0, 0.82, ['#16202f', '#334250', '#5a4c46']), 0.39, 0.43); c.beginPath(); c.moveTo(0.09, 0.82); c.lineTo(0.09, 0.39); c.lineTo(0.555, 0.39); c.quadraticCurveTo(0.66, 0.39, 0.66, 0.51); c.lineTo(0.66, 0.82); c.fill(); g.paneDone();
    glint(g, 0.09, 0.39, 0.55, 0.43); g.poly([[0.6, 0.41], [0.63, 0.45], [0.63, 0.8], [0.6, 0.8]], 'rgba(230, 244, 244, 0.28)');
    for (const y of [0.87, 0.9, 0.93]) g.rect(0.06, y, 0.64, 0.01, '#8c989c');
    door(g, 0.73, 0.38, 0.2, 0.6, '#35554f'); g.rect(0.71, 0.36, 0.24, 0.016, '#d5dcdc'); g.rect(0.03, 0.975, 0.94, 0.025, '#a9a294');
  };
  DRAW['gnd-shop-doors'] = (g) => {
    head(g); g.rect(0.14, 0.34, 0.72, 0.66, '#d8cbaa'); g.rect(0.17, 0.365, 0.66, 0.635, '#2a1e1c');
    arc(g, 0.5, 0.52, 0.14, Math.PI, 0, '#c9a46a', 0.014); g.pane(0.19, 0.385, 0.62, 0.14, 'rgba(120, 160, 170, 0.35)'); for (const a of [-0.9, 0, 0.9]) g.line(0.5, 0.52, 0.5 + Math.sin(a) * 0.14, 0.52 - Math.cos(a) * 0.14, '#c9a46a', 0.01);
    for (const x of [0.19, 0.51]) { g.rect(x, 0.545, 0.3, 0.435, '#7a4a38'); g.rect(x, 0.545, 0.3, 0.014, '#b07a58'); g.pane(x + 0.045, 0.585, 0.21, 0.2, '#41596a'); g.rect(x + 0.145, 0.585, 0.012, 0.2, '#7a4a38'); g.rect(x + 0.045, 0.825, 0.21, 0.11, '#935c44'); }
    g.disc(0.475, 0.8, 0.014, '#e0bd6c'); g.disc(0.525, 0.8, 0.014, '#e0bd6c'); g.rect(0.1, 0.975, 0.8, 0.025, '#bdb4a2');
  };
  DRAW['gnd-shop-grille'] = (g) => {
    head(g); g.rect(0.07, 0.34, 0.86, 0.66, FRAME); dim(g, 0.095, 0.365, 0.81, 0.58);
    g.rect(0.095, 0.4, 0.81, 0.016, '#8c969c'); g.rect(0.095, 0.9, 0.81, 0.016, '#8c969c');
    // an expanding grille, pulled across for the night
    for (let x = 0.1; x < 0.9; x += 0.075) { g.line(x, 0.4, x + 0.075, 0.9, '#9aa5aa', 0.009); g.line(x + 0.075, 0.4, x, 0.9, '#9aa5aa', 0.009); g.rect(x - 0.004, 0.37, 0.009, 0.575, '#c2cbcd'); }
    g.rect(0.46, 0.62, 0.08, 0.07, '#d9b445'); arc(g, 0.5, 0.622, 0.026, Math.PI, 0, '#8c969c', 0.012); g.rect(0.07, 0.945, 0.86, 0.055, '#7a6a5c');
  };
  DRAW['gnd-flat-fence'] = (g) => {
    g.window(0.2, 0.28, 0.6, 0.38, { frame: '#d3d8d6', rim: 0.02, across: 2, down: 0, seed: 21 }); g.sill(0.17, 0.665, 0.66, '#e4ddca');
    g.rect(0, 0.74, 1, 0.26, '#9c5c48'); for (let r = 0; r < 4; r++) for (let x = (r % 2) * 0.06 - 0.06; x < 1; x += 0.12) g.rect(x + 0.004, 0.752 + r * 0.062, 0.11, 0.052, unit('fence', r, x) < 0.5 ? '#b06b52' : '#a5634c');
    g.rect(0, 0.72, 1, 0.035, '#d9cfba'); g.rect(0.1, 0.78, 0.16, 0.09, '#3f625c'); g.rect(0.125, 0.8, 0.11, 0.012, INK);
    for (let i = 0; i < 9; i++) g.disc(0.56 + unit('hedge', i) * 0.36, 0.7 + unit('hedgey', i) * 0.05, 0.045 + unit('hedger', i) * 0.03, any(['#46664a', '#5b7f55', '#739260'], 'hedgec', i));
  };
  DRAW['gnd-flat-under'] = (g) => {
    g.rect(0, 0.18, 1, 0.82, g.grad(0, 0.18, 0, 1, ['#0f131e', '#242838', '#45414a'])); g.rect(0, 0.18, 1, 0.05, '#e4ddca'); g.rect(0, 0.23, 1, 0.025, shadow(0.6));
    for (const x of [0.04, 0.9]) { g.rect(x, 0.23, 0.06, 0.77, '#b7b0a0'); g.rect(x, 0.23, 0.018, 0.77, '#d8d1bd'); }
    g.line(0.1, 0.44, 0.9, 0.47, '#c9c4b8', 0.008);
    for (const [x, w, h, f] of [[0.18, 0.13, 0.2, '#b8b0c0'], [0.35, 0.09, 0.15, '#c9805f'], [0.5, 0.18, 0.12, '#7d9aa8'], [0.74, 0.1, 0.22, '#d9cda8']]) g.rect(x, 0.455, w, h, f);
    g.rect(0.24, 0.8, 0.26, 0.17, '#8e999f'); g.rect(0.24, 0.8, 0.26, 0.018, '#c2cccf'); g.disc(0.37, 0.89, 0.05, '#47606e'); g.rect(0.62, 0.82, 0.14, 0.15, '#5f7560');
  };
  DRAW['gnd-office-stone'] = (g) => {
    g.rect(0, 0.06, 1, 0.94, '#a9a294'); for (let r = 0; r < 7; r++) for (let x = (r % 2) * 0.16 - 0.16; x < 1; x += 0.32) g.rect(x + 0.004, 0.068 + r * 0.134, 0.31, 0.124, unit('stone', r, x) < 0.5 ? '#bcb5a6' : '#b4ad9e');
    arched(g, 0.2, 0.2, 0.6, 0.76, '#e0d8c6'); arched(g, 0.25, 0.26, 0.5, 0.7, '#171b28');
    for (const x of [0.27, 0.505]) { g.rect(x, 0.45, 0.225, 0.51, '#6b5434'); g.rect(x + 0.04, 0.5, 0.145, 0.3, '#8a7048'); g.pane(x + 0.07, 0.54, 0.085, 0.18, '#42586a'); }
    g.disc(0.475, 0.74, 0.016, '#f0d476'); g.disc(0.525, 0.74, 0.016, '#f0d476'); g.rect(0.13, 0.955, 0.74, 0.045, '#8f887a'); g.rect(0, 0.06, 1, 0.04, '#d9d2c0');
  };

  // ---- what is in the windows (0.78 x 0.4, goods standing on the bottom) ----
  const shelf = (g, y) => { g.rect(0.01, y, 0.76, 0.016, '#c9b088'); g.rect(0.01, y + 0.016, 0.76, 0.012, shadow(0.5)); };
  const pot = (g, x, y, w, h, f) => { g.rect(x, y - h, w, h, f); g.rect(x, y - h, w * 0.25, h, light(0.25)); };
  const show = {
    butcher(g) {
      g.rect(0.04, 0.02, 0.7, 0.012, '#c2cbcd');
      for (let i = 0; i < 6; i++) { const x = 0.09 + i * 0.12; g.line(x, 0.025, x, 0.06, '#c2cbcd', 0.006); if (i % 2) for (let k = 0; k < 4; k++) oval(g, x + (k % 2 ? 0.012 : -0.012), 0.08 + k * 0.04, 0.019, 0.027, '#b5584a', k % 2 ? 0.5 : -0.5); else { oval(g, x, 0.13, 0.04, 0.075, '#8f3a34'); oval(g, x - 0.008, 0.12, 0.012, 0.045, '#e0b8a8'); } }
      for (const [x, f] of [[0.03, '#a53f38'], [0.28, '#c4685a'], [0.53, '#8f3a34']]) { g.rect(x, 0.31, 0.22, 0.07, '#eae6dc'); for (let k = 0; k < 4; k++) oval(g, x + 0.035 + k * 0.05, 0.315, 0.028, 0.022, f); g.rect(x + 0.08, 0.335, 0.06, 0.03, '#f7edc0'); }
    },
    milkbar(g) {
      shelf(g, 0.18); for (let i = 0; i < 6; i++) { const x = 0.05 + i * 0.12; g.rect(x, 0.07, 0.075, 0.11, 'rgba(214, 232, 230, 0.35)'); for (let k = 0; k < 9; k++) g.disc(x + 0.015 + unit('lolly', i, k) * 0.045, 0.11 + unit('lollyy', i, k) * 0.055, 0.012, any(['#e0574a', '#f0c23c', '#5fb08a', '#e88ab0', '#f4efe2'], 'lc', i, k)); g.rect(x + 0.008, 0.052, 0.06, 0.02, '#c2cbcd'); }
      g.poly([[0.1, 0.25], [0.19, 0.25], [0.17, 0.39], [0.12, 0.39]], '#e88ab0'); g.disc(0.145, 0.245, 0.045, '#f6d8e0'); g.line(0.15, 0.24, 0.19, 0.19, '#e0574a', 0.012);
      g.poly([[0.34, 0.27], [0.4, 0.27], [0.37, 0.39]], '#c99a52'); g.disc(0.37, 0.245, 0.04, '#f4e6c8'); g.disc(0.37, 0.205, 0.028, '#e0a0a8');
      g.rect(0.5, 0.27, 0.22, 0.12, '#2f6a74'); words(g, 'SHAKES', 0.61, 0.33, 0.045, '#fbe7a6', 0.19);
    },
    newsagent(g) {
      for (let r = 0; r < 3; r++) { for (let i = 0; i < 6; i++) { const x = 0.03 + i * 0.125; const y = 0.02 + r * 0.13; g.rect(x, y, 0.1, 0.115, any(['#c9493f', '#e2b93f', '#3f7f9a', '#e9e2d0', '#7a5f9a', '#5f9a6a'], 'mag', r, i)); g.rect(x + 0.012, y + 0.012, 0.076, 0.022, '#f4efe2'); g.disc(x + 0.05, y + 0.07, 0.025, any(['#2f3a44', '#e8b890', '#f4efe2'], 'magp', r, i)); } g.rect(0.01, 0.135 + r * 0.13, 0.76, 0.012, '#6b564a'); }
    },
    hair(g) {
      for (const [x, hair] of [[0.06, '#8a4a2a'], [0.3, '#e0bd6c']]) { g.rect(x, 0.05, 0.18, 0.24, '#e9e2d0'); g.rect(x + 0.015, 0.065, 0.15, 0.21, '#8fa8b0'); oval(g, x + 0.09, 0.155, 0.065, 0.075, hair); oval(g, x + 0.095, 0.17, 0.035, 0.048, '#e8b890'); g.poly([[x + 0.04, 0.275], [x + 0.095, 0.22], [x + 0.15, 0.275]], '#7a3f68'); }
      shelf(g, 0.36); for (let i = 0; i < 5; i++) pot(g, 0.52 + i * 0.048, 0.36, 0.032, 0.07 + unit('spray', i) * 0.06, any(['#d98ab0', '#8fb3c8', '#e9d58a'], 'sprayc', i));
    },
    bottle(g) {
      for (const base of [0.18, 0.37]) { shelf(g, base); for (let i = 0; i < 10; i++) { const x = 0.04 + i * 0.073; const f = any(['#2f5a3a', '#7a4a24', '#a8702c', '#4a2a2f', '#cfe0d8'], 'wine', base, i); pot(g, x, base, 0.045, 0.1, f); g.rect(x + 0.013, base - 0.145, 0.019, 0.05, f); g.rect(x + 0.006, base - 0.07, 0.033, 0.035, '#efe6cc'); } }
    },
    vet(g) {
      // a cat and a dog waiting in the window
      oval(g, 0.19, 0.31, 0.065, 0.085, '#cfc8c4'); g.disc(0.19, 0.2, 0.048, '#cfc8c4'); g.poly([[0.145, 0.19], [0.155, 0.12], [0.19, 0.165]], '#cfc8c4'); g.poly([[0.235, 0.19], [0.225, 0.12], [0.19, 0.165]], '#cfc8c4'); arc(g, 0.27, 0.32, 0.06, -1.2, 1.6, '#cfc8c4', 0.022); g.disc(0.172, 0.195, 0.009, INK); g.disc(0.208, 0.195, 0.009, INK);
      oval(g, 0.52, 0.31, 0.09, 0.08, '#c99a5a'); g.disc(0.47, 0.2, 0.06, '#d9ad6a'); oval(g, 0.415, 0.21, 0.022, 0.055, '#9a6a3a', 0.3); oval(g, 0.525, 0.21, 0.022, 0.055, '#9a6a3a', -0.3); g.disc(0.47, 0.225, 0.012, INK); g.rect(0.46, 0.34, 0.03, 0.05, '#c99a5a'); g.rect(0.56, 0.34, 0.03, 0.05, '#c99a5a');
      g.rect(0.63, 0.35, 0.09, 0.022, '#efe6cc'); for (const x of [0.63, 0.72]) { g.disc(x, 0.35, 0.018, '#efe6cc'); g.disc(x, 0.375, 0.018, '#efe6cc'); }
    },
    doctor(g) {
      for (let y = 0.015; y < 0.27; y += 0.03) { g.rect(0.02, y, 0.74, 0.018, '#d9d2bc'); g.rect(0.02, y + 0.018, 0.74, 0.005, shadow(0.4)); }
      for (const x of [0.18, 0.58]) g.rect(x, 0.01, 0.008, 0.27, '#a99f8a');
      g.rect(0.3, 0.3, 0.18, 0.075, '#c9a44a'); g.rect(0.31, 0.31, 0.16, 0.055, '#e0c470'); words(g, 'SURGERY', 0.39, 0.338, 0.032, '#3a2f20', 0.14);
      g.rect(0.62, 0.33, 0.07, 0.06, '#9a5a46'); for (let i = 0; i < 8; i++) g.disc(0.6 + unit('fern', i) * 0.11, 0.26 + unit('ferny', i) * 0.07, 0.025, '#5b7f55');
    },
    chemist(g) {
      shelf(g, 0.37);
      // the old show bottles of coloured water
      for (const [x, f] of [[0.09, '#c9453f'], [0.39, '#3f7fb0'], [0.69, '#4f9a62']]) { g.disc(x, 0.25, 0.075, f); g.disc(x - 0.025, 0.225, 0.022, 'rgba(255, 255, 255, 0.45)'); g.rect(x - 0.018, 0.12, 0.036, 0.065, f); g.disc(x, 0.1, 0.028, '#e9e2d0'); g.rect(x - 0.035, 0.32, 0.07, 0.05, '#c9a44a'); }
      for (const base of [0.2, 0.37]) for (let i = 0; i < 3; i++) { pot(g, 0.18 + i * 0.045, base, 0.032, 0.065, '#e9e2d0'); pot(g, 0.48 + i * 0.045, base, 0.032, 0.055, '#c9dcd8'); }
    },
    bakery(g) {
      shelf(g, 0.18); shelf(g, 0.37);
      for (let i = 0; i < 4; i++) { const x = 0.11 + i * 0.185; oval(g, x, 0.135, 0.075, 0.048, '#c9893f'); oval(g, x, 0.12, 0.06, 0.028, '#e0a85a'); for (const d of [-0.03, 0, 0.03]) g.line(x + d - 0.012, 0.135, x + d + 0.012, 0.105, '#f4d89a', 0.008); }
      g.poly([[0.04, 0.29], [0.28, 0.29], [0.25, 0.37], [0.07, 0.37]], '#8a5f34'); for (let i = 0; i < 5; i++) oval(g, 0.07 + i * 0.045, 0.265, 0.016, 0.06, '#d99a4a', 0.5);
      for (let i = 0; i < 4; i++) { const x = 0.37 + i * 0.1; g.rect(x, 0.33, 0.065, 0.04, '#e9c68a'); g.rect(x, 0.315, 0.065, 0.022, any(['#e88ab0', '#f4efe2', '#7a4a30'], 'cake', i)); g.disc(x + 0.032, 0.31, 0.01, '#c9453f'); }
    },
    grocer(g) {
      const heap = (x, y, f, r = 0.027) => { for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) { const px = x + i * r * 1.8 + row * r * 0.9; g.disc(px, y - row * r * 1.5, r, f); g.disc(px - r * 0.3, y - row * r * 1.5 - r * 0.3, r * 0.3, light(0.4)); } };
      shelf(g, 0.19); heap(0.06, 0.16, '#e8912f'); heap(0.31, 0.16, '#c9453f'); heap(0.56, 0.16, '#7fa845'); shelf(g, 0.37); heap(0.06, 0.34, '#e2c23f');
      oval(g, 0.41, 0.33, 0.11, 0.05, '#3f6f3f'); for (const d of [-0.05, 0, 0.05]) g.line(0.41 + d, 0.285, 0.41 + d * 1.4, 0.375, '#2a4f2f', 0.012);
      for (let i = 0; i < 4; i++) arc(g, 0.63 + i * 0.018, 0.27 + i * 0.012, 0.07, 0.5, 2.3, '#f0d03f', 0.022);
    },
    video(g) {
      for (const base of [0.14, 0.26, 0.38]) { shelf(g, base - 0.01); for (let x = 0.03; x < 0.46; x += 0.032) g.rect(x, base - 0.105 + unit('tape', base, x) * 0.015, 0.026, 0.095 - unit('tape', base, x) * 0.015, any(['#20242f', '#c9453f', '#e9e2d0', '#3f6fa8', '#e2b93f'], 'tapec', base, x)); }
      g.rect(0.5, 0.03, 0.25, 0.34, '#1d2140'); g.disc(0.625, 0.15, 0.06, '#f4a04a'); g.poly([[0.52, 0.26], [0.6, 0.17], [0.68, 0.26]], '#6a3f68'); words(g, 'NEW', 0.625, 0.295, 0.05, '#fbe7a6', 0.2, 800); words(g, 'RELEASE', 0.625, 0.34, 0.036, '#fbe7a6', 0.22);
    },
    chips(g) {
      g.rect(0.08, 0.04, 0.36, 0.16, '#e9e2d0'); oval(g, 0.24, 0.12, 0.09, 0.045, '#3f7fa8'); g.poly([[0.32, 0.12], [0.39, 0.08], [0.39, 0.165]], '#3f7fa8'); g.disc(0.19, 0.108, 0.009, INK);
      g.rect(0.02, 0.28, 0.74, 0.11, '#aab6bc'); g.rect(0.02, 0.28, 0.74, 0.016, '#e2ecef');
      for (let i = 0; i < 4; i++) { const x = 0.08 + i * 0.12; g.poly([[x, 0.28], [x + 0.075, 0.28], [x + 0.06, 0.22], [x + 0.015, 0.22]], '#efe6cc'); for (let k = 0; k < 5; k++) g.rect(x + 0.012 + k * 0.011, 0.18 + unit('chip', i, k) * 0.03, 0.007, 0.055, '#f0c85a'); }
      g.disc(0.64, 0.25, 0.032, '#f0d03f'); g.disc(0.69, 0.255, 0.028, '#e2c23f');
    },
    opshop(g) {
      // a dressmaker's form, a hat and a lamp
      g.poly([[0.12, 0.08], [0.2, 0.1], [0.24, 0.07], [0.27, 0.15], [0.22, 0.19], [0.28, 0.34], [0.07, 0.34], [0.14, 0.19], [0.09, 0.15]], '#b5557a'); g.rect(0.172, 0.34, 0.014, 0.05, '#6b564a');
      oval(g, 0.4, 0.34, 0.09, 0.022, '#c9a45a'); oval(g, 0.4, 0.315, 0.045, 0.045, '#d9b86a'); g.rect(0.356, 0.318, 0.09, 0.016, '#7a3f3a');
      g.poly([[0.55, 0.1], [0.67, 0.1], [0.71, 0.2], [0.51, 0.2]], '#e9c46a'); g.rect(0.603, 0.2, 0.014, 0.17, '#8a6a3a'); oval(g, 0.61, 0.375, 0.05, 0.014, '#8a6a3a');
      for (let i = 0; i < 3; i++) pot(g, 0.71, 0.38 - i * 0.032, 0.06, 0.028, any(['#5f87a8', '#c9453f', '#6f8a6a'], 'book', i));
    },
    laundry(g) {
      for (let i = 0; i < 3; i++) { const x = 0.03 + i * 0.25; g.rect(x, 0.12, 0.22, 0.27, '#e6e9e6'); g.rect(x, 0.12, 0.22, 0.065, '#bfc8c8'); g.disc(x + 0.05, 0.152, 0.014, '#46606e'); g.rect(x + 0.1, 0.145, 0.085, 0.014, '#7d8890'); g.disc(x + 0.11, 0.28, 0.072, '#8c989c'); g.disc(x + 0.11, 0.28, 0.055, '#33506a'); arc(g, x + 0.11, 0.28, 0.034, 0.4 + i, 2.6 + i, any(['#e88ab0', '#e2c23f', '#f4efe2'], 'suds', i), 0.022); }
      words(g, '$2 WASH', 0.39, 0.055, 0.06, '#fbe7a6', 0.4, 800);
    },
    cafe(g) {
      g.rect(0.46, 0.13, 0.24, 0.17, '#c2cbcd'); g.rect(0.46, 0.13, 0.24, 0.04, '#e6ecec'); for (const x of [0.5, 0.62]) { g.rect(x, 0.21, 0.04, 0.025, '#46505c'); g.rect(x + 0.008, 0.255, 0.024, 0.03, '#f4efe2'); } g.disc(0.58, 0.19, 0.016, '#c9453f'); shelf(g, 0.3);
      g.rect(0.07, 0.25, 0.28, 0.012, '#e6ecec'); g.poly([[0.12, 0.25], [0.3, 0.25], [0.27, 0.17], [0.15, 0.17]], '#7a4a30'); g.rect(0.14, 0.16, 0.14, 0.022, '#f4e2c8'); g.disc(0.21, 0.145, 0.014, '#c9453f'); arc(g, 0.21, 0.25, 0.15, Math.PI, 0, 'rgba(220, 235, 238, 0.7)', 0.008); g.rect(0.2, 0.26, 0.02, 0.04, '#aab6bc');
      for (let i = 0; i < 5; i++) { const x = 0.08 + i * 0.13; g.rect(x, 0.335, 0.05, 0.04, '#f4efe2'); arc(g, x + 0.055, 0.352, 0.012, -1.4, 1.4, '#f4efe2', 0.007); g.rect(x - 0.012, 0.375, 0.076, 0.01, '#d8d2c2'); }
    },
    florist(g) {
      const bunch = (x, base, f, tall) => { for (let i = 0; i < 9; i++) { const px = x + 0.01 + unit('stem', x, i) * 0.1; const py = base - tall - unit('bloom', x, i) * 0.09; g.line(x + 0.06, base - 0.05, px, py, '#4f7a46', 0.007); g.disc(px, py, 0.022, f); g.disc(px, py, 0.008, '#f4e2a0'); } g.poly([[x + 0.02, base - 0.09], [x + 0.1, base - 0.09], [x + 0.085, base], [x + 0.035, base]], '#8e999f'); };
      shelf(g, 0.37); bunch(0.02, 0.37, '#e0574a', 0.19); bunch(0.2, 0.37, '#f4efe2', 0.13); bunch(0.38, 0.37, '#9a6ac0', 0.2); bunch(0.56, 0.37, '#f0a03c', 0.14);
    },
  };
  for (const [id, paint] of Object.entries(show)) DRAW[`show-${id}`] = paint;

  // ---- more shop signs ----
  for (const [id, text, back, ink] of [
    ['bakery', 'CRUST BAKEHOUSE', '#a8622f', '#fbeed0'], ['grocer', 'GUM TREE FRUIT & VEG', '#3f6f3a', '#f6efc8'], ['video', 'REWIND VIDEO', '#2a2d52', '#f4c24a'], ['chips', 'REEF FISH & CHIPS', '#e9e2cc', '#2f6a96'],
    ['opshop', 'SECOND TURN OP SHOP', '#8a4a6a', '#f6e6d0'], ['laundry', 'SUDS LAUNDRETTE', '#4f93a8', '#f4f4ea'], ['cafe', 'CAFÉ LORIKEET', '#5a3a2e', '#f0d8a8'], ['florist', 'PETALS FLORIST', '#e8c6c0', '#5a2f4a'],
  ]) board(`sign-${id}`, text, back, ink);
  DRAW['awning-stripe'] = (g) => { for (let x = 0; x < 1; x += 0.25) { g.rect(x, 0.015, 0.11, 0.1, 'rgba(250, 244, 226, 0.5)'); g.disc(x + 0.055, 0.118, 0.045, 'rgba(250, 244, 226, 0.4)'); } };
  DRAW['blind-drop'] = (g) => { g.rect(0, 0, 1, 0.14, '#d9d4d0'); g.rect(0, 0, 1, 0.018, '#8f8890'); for (let x = 0.06; x < 1; x += 0.125) g.disc(x, 0.14, 0.055, '#d9d4d0'); g.rect(0, 0.1, 1, 0.014, '#b4acb0'); };

  // ---- more along the footpath (feet at the bottom) ----
  const legs = (g, xs, y0, y1, colour = '#4a525c', wide = 0.018) => { for (const x of xs) g.rect(x - wide / 2, y0, wide, y1 - y0, colour); };
  DRAW['foot-posters'] = (g) => {
    g.line(0.04, 0.5, 0.08, 0.02, '#3a424c', 0.018); g.line(0.32, 0.5, 0.28, 0.02, '#3a424c', 0.018);
    g.rect(0.055, 0.03, 0.25, 0.38, '#f4f0e4'); g.rect(0.055, 0.03, 0.25, 0.065, '#c9453f'); words(g, 'DAILY', 0.18, 0.064, 0.042, '#f4f0e4', 0.21);
    words(g, 'STORM', 0.18, 0.17, 0.078, '#1f2230', 0.22, 800); words(g, 'LASHES', 0.18, 0.255, 0.066, '#1f2230', 0.22, 800); words(g, 'CITY', 0.18, 0.34, 0.082, '#1f2230', 0.22, 800);
  };
  DRAW['foot-icecream'] = (g) => {
    legs(g, [0.06, 0.24], 0.05, 0.5, '#7d8890'); g.rect(0.02, 0.47, 0.26, 0.04, '#46505c'); g.rect(0.04, 0.06, 0.22, 0.34, '#f6e3b8'); g.rect(0.04, 0.06, 0.22, 0.014, '#fff4d8');
    g.poly([[0.1, 0.21], [0.2, 0.21], [0.15, 0.37]], '#c99a52'); g.disc(0.15, 0.19, 0.062, '#e88aa0'); g.disc(0.15, 0.135, 0.046, '#f7f1e0'); g.disc(0.165, 0.108, 0.014, '#c9453f');
  };
  const crate = (g, x, y, w, h) => { g.rect(x, y, w, h, '#a9764a'); for (const dy of [0.012, h * 0.5, h - 0.028]) g.rect(x, y + dy, w, 0.014, '#7a5136'); g.rect(x, y, 0.018, h, '#c9986a'); };
  DRAW['foot-crates'] = (g) => {
    g.rect(0.03, 0.39, 0.66, 0.025, shadow(0.3)); for (const [x, y, f] of [[0.03, 0.27, '#e8912f'], [0.37, 0.27, '#7fa845'], [0.2, 0.13, '#c9453f']]) { for (let i = 0; i < 9; i++) g.disc(x + 0.035 + (i % 5) * 0.062 + (i > 4 ? 0.03 : 0), y - 0.012 - (i > 4 ? 0.035 : 0), 0.032, f); crate(g, x, y, 0.32, 0.14); }
    g.rect(0.52, 0.06, 0.15, 0.08, '#f4efe2'); words(g, '99c', 0.595, 0.101, 0.055, '#8a2f2a', 0.12, 800); g.rect(0.585, 0.135, 0.014, 0.06, '#7a5136');
  };
  DRAW['foot-flowers'] = (g) => {
    for (const [x, base, f] of [[0.04, 0.43, '#e0574a'], [0.2, 0.3, '#f0c23c'], [0.36, 0.43, '#9a6ac0'], [0.46, 0.31, '#f4efe2']]) { for (let i = 0; i < 11; i++) { const px = x + unit('fl', x, i) * 0.13; const py = base - 0.17 - unit('fly', x, i) * 0.1; g.line(x + 0.065, base - 0.08, px, py, '#4f7a46', 0.009); g.disc(px, py, 0.027, f); g.disc(px, py, 0.009, '#f4e2a0'); } g.poly([[x + 0.015, base - 0.13], [x + 0.13, base - 0.13], [x + 0.11, base], [x + 0.035, base]], '#7d8c93'); g.rect(x + 0.015, base - 0.13, 0.115, 0.018, '#bcc8cc'); }
  };
  DRAW['foot-rack'] = (g) => {
    legs(g, [0.05, 0.63], 0.07, 0.52); g.rect(0.04, 0.07, 0.6, 0.018, '#9aa3aa'); g.disc(0.07, 0.53, 0.024, INK); g.disc(0.61, 0.53, 0.024, INK);
    for (let i = 0; i < 7; i++) { const x = 0.085 + i * 0.075; const h = 0.22 + unit('coat', i) * 0.14; g.poly([[x + 0.025, 0.085], [x + 0.075, 0.13], [x + 0.065, 0.13 + h], [x - 0.005, 0.13 + h], [x - 0.008, 0.13]], any(['#b5557a', '#3f6f8a', '#c9a14a', '#5f7560', '#c9605a', '#e6d9b5', '#4a4a6a'], 'coatc', i)); }
  };
  DRAW['foot-table'] = (g) => {
    const chair = (x, d) => { g.rect(x, 0.31, 0.17, 0.025, '#3f625c'); legs(g, [x + 0.012, x + 0.158], 0.31, 0.51, '#2f4a46'); const back = d > 0 ? x : x + 0.152; g.rect(back, 0.1, 0.018, 0.22, '#2f4a46'); g.rect(back - 0.01, 0.1, 0.04, 0.1, '#4f7a72'); };
    chair(0.02, 1); chair(0.61, -1);
    g.rect(0.25, 0.23, 0.3, 0.03, '#e6e2d6'); g.rect(0.25, 0.255, 0.3, 0.014, shadow(0.4)); g.rect(0.386, 0.26, 0.028, 0.24, '#7d8890'); g.rect(0.32, 0.485, 0.16, 0.02, '#46505c');
    for (const x of [0.29, 0.45]) { g.rect(x, 0.185, 0.05, 0.045, '#f4efe2'); g.rect(x - 0.012, 0.225, 0.074, 0.01, '#c9c4b4'); }
  };
  DRAW['foot-boxes'] = (g) => {
    for (const [x, y, w, h] of [[0.03, 0.22, 0.22, 0.17], [0.06, 0.07, 0.17, 0.15]]) { g.rect(x, y, w, h, '#c49a68'); g.rect(x, y, w, 0.016, '#e2bc8a'); g.rect(x + w * 0.42, y, 0.032, h, '#8a6f4a'); }
    g.rect(0.28, 0.2, 0.21, 0.19, '#3f6fa8'); for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) g.rect(0.295 + q * 0.048, 0.222 + r * 0.052, 0.03, 0.036, '#23405f'); g.rect(0.28, 0.2, 0.21, 0.016, '#7fa4d0');
  };
  DRAW['foot-bin'] = (g) => {
    g.rect(0.04, 0.12, 0.2, 0.32, '#3f625c'); for (let x = 0.055; x < 0.23; x += 0.034) g.rect(x, 0.14, 0.012, 0.28, '#5f877e'); g.rect(0.02, 0.1, 0.24, 0.035, '#2c4642'); oval(g, 0.14, 0.095, 0.1, 0.04, '#4f7a72'); g.rect(0.1, 0.11, 0.08, 0.025, INK); g.rect(0.05, 0.43, 0.18, 0.03, '#2c4642'); g.rect(0.08, 0.23, 0.12, 0.06, '#e9e2cc');
  };
  DRAW['foot-bubbler'] = (g) => {
    g.rect(0.095, 0.21, 0.07, 0.26, '#8e999f'); g.rect(0.095, 0.21, 0.022, 0.26, '#c2cccf'); g.rect(0.06, 0.455, 0.14, 0.025, '#5c656c'); g.poly([[0.03, 0.17], [0.23, 0.17], [0.19, 0.23], [0.07, 0.23]], '#aab6bc'); g.rect(0.025, 0.155, 0.21, 0.022, '#dfe8ea');
    g.rect(0.18, 0.11, 0.022, 0.05, '#8e999f'); arc(g, 0.145, 0.12, 0.045, Math.PI * 1.1, Math.PI * 1.9, '#bfe0ea', 0.012);
  };
  const bicycle = (g, x, y, f) => { for (const w of [x, x + 0.34]) { arc(g, w, y, 0.11, 0, Math.PI * 2, '#22252f', 0.024); g.disc(w, y, 0.014, '#9aa3aa'); } g.line(x, y, x + 0.15, y, f, 0.018); g.line(x + 0.15, y, x + 0.09, y - 0.14, f, 0.018); g.line(x, y, x + 0.09, y - 0.14, f, 0.018); g.line(x + 0.09, y - 0.14, x + 0.27, y - 0.15, f, 0.018); g.line(x + 0.15, y, x + 0.27, y - 0.15, f, 0.018); g.line(x + 0.34, y, x + 0.25, y - 0.21, f, 0.018); g.rect(x + 0.055, y - 0.168, 0.07, 0.024, '#22252f'); g.line(x + 0.25, y - 0.21, x + 0.31, y - 0.22, '#22252f', 0.018); };
  DRAW['foot-bikes'] = (g) => { for (let x = 0.08; x < 0.75; x += 0.13) arc(g, x + 0.04, 0.34, 0.07, Math.PI, 0, '#7d8890', 0.018); g.rect(0.04, 0.43, 0.72, 0.016, '#5c656c'); bicycle(g, 0.19, 0.33, '#c9453f'); };
  DRAW['foot-planter'] = (g) => {
    for (let i = 0; i < 26; i++) g.disc(0.08 + unit('bush', i) * 0.44, 0.1 + unit('bushy', i) * 0.18, 0.045 + unit('bushr', i) * 0.03, any(['#46664a', '#5b7f55', '#739260'], 'bushc', i));
    for (let i = 0; i < 7; i++) g.disc(0.1 + unit('bud', i) * 0.4, 0.09 + unit('budy', i) * 0.16, 0.018, any(['#e0574a', '#f0c23c', '#f4efe2'], 'budc', i));
    g.poly([[0.03, 0.27], [0.57, 0.27], [0.53, 0.43], [0.07, 0.43]], '#b5ada0'); g.rect(0.02, 0.255, 0.56, 0.035, '#dcd4c4'); g.fleck('planter', 30, 0.08, 0.3, 0.44, 0.11, 'rgba(60, 50, 50, 0.3)');
  };
  DRAW['foot-bollard'] = (g) => { g.rect(0.035, 0.07, 0.05, 0.29, '#3a424c'); g.rect(0.035, 0.07, 0.016, 0.29, '#6d7880'); g.disc(0.06, 0.065, 0.036, '#4a545e'); g.rect(0.03, 0.12, 0.06, 0.028, '#e9d58a'); };
  DRAW['foot-dog'] = (g) => {
    oval(g, 0.17, 0.24, 0.1, 0.07, '#a96f3f', -0.35); oval(g, 0.12, 0.28, 0.065, 0.055, '#96602f'); g.disc(0.27, 0.13, 0.058, '#b57a46'); oval(g, 0.33, 0.155, 0.04, 0.024, '#c99a6a'); g.disc(0.362, 0.148, 0.013, INK); g.disc(0.285, 0.115, 0.01, INK);
    oval(g, 0.235, 0.14, 0.022, 0.055, '#7a4a26', 0.35); for (const x of [0.23, 0.28]) g.rect(x, 0.25, 0.03, 0.085, '#b57a46'); g.rect(0.06, 0.315, 0.1, 0.025, '#a96f3f'); arc(g, 0.07, 0.25, 0.055, 1.9, 3.9, '#a96f3f', 0.022); g.rect(0.23, 0.175, 0.07, 0.018, '#c9453f');
  };

  // ---- signs on posts ----
  const post = (g, x, y, h) => { g.rect(x - 0.018, y, 0.036, h - y, '#7d8890'); g.rect(x - 0.018, y, 0.012, h - y, '#c2cccf'); };
  // (a name of your own takes one blade; with a slash, two)
  LETTERING['post-street'] = (g, lines, typed) => {
    const names = typed.includes('/') ? lines : [typed];
    post(g, 0.4, 0.06, 1.3); for (const [i, [y, x]] of [[0.05, 0.03], [0.21, 0.13]].entries()) { if (!names[i]) continue; g.rect(x, y, 0.66, 0.13, '#234a38'); g.rect(x + 0.012, y + 0.012, 0.636, 0.106, '#2f6248'); words(g, names[i], x + 0.33, y + 0.07, 0.072, '#f4f0e0', 0.6, 800); }
    g.disc(0.4, 0.04, 0.026, '#c2cccf');
  };
  DRAW['post-street'] = (g) => LETTERING['post-street'](g, ['LONGLAND ST', 'FERN LANE'], 'LONGLAND ST / FERN LANE');
  DRAW['post-lights'] = (g) => {
    post(g, 0.15, 0.5, 1.75); g.rect(0.02, 0.04, 0.26, 0.58, '#d9b445'); g.rect(0.055, 0.075, 0.19, 0.51, '#1d1f28');
    for (const [y, f] of [[0.17, '#e8503f'], [0.33, '#6a5528'], [0.49, '#245a3f']]) { g.disc(0.15, y, 0.062, f); arc(g, 0.15, y, 0.07, Math.PI * 1.05, Math.PI * 1.95, '#3a3d48', 0.026); }
    g.disc(0.15, 0.17, 0.022, '#ffd0b8'); g.rect(0.08, 0.98, 0.14, 0.18, '#d9b445'); g.disc(0.15, 1.07, 0.032, '#3a424c');
  };
  DRAW['post-crossing'] = (g) => {
    post(g, 0.21, 0.35, 1.15); g.poly([[0.21, 0.01], [0.41, 0.21], [0.21, 0.41], [0.01, 0.21]], '#1d1f28'); g.poly([[0.21, 0.032], [0.388, 0.21], [0.21, 0.388], [0.032, 0.21]], '#f0c93c');
    g.disc(0.225, 0.11, 0.028, '#1d1f28'); g.line(0.215, 0.14, 0.2, 0.23, '#1d1f28', 0.038); g.line(0.2, 0.23, 0.15, 0.31, '#1d1f28', 0.026); g.line(0.2, 0.23, 0.255, 0.31, '#1d1f28', 0.026); g.line(0.215, 0.16, 0.27, 0.2, '#1d1f28', 0.018); g.line(0.215, 0.16, 0.16, 0.2, '#1d1f28', 0.018);
  };
  DRAW['post-parking'] = (g) => {
    post(g, 0.13, 0.3, 0.98); g.rect(0.015, 0.02, 0.23, 0.36, '#f4f0e4'); g.rect(0.03, 0.035, 0.2, 0.33, '#e9f0e4'); words(g, '2P', 0.13, 0.12, 0.12, '#2f6a48', 0.18, 800); words(g, '8am-6pm', 0.13, 0.235, 0.044, '#2f6a48', 0.18); g.line(0.055, 0.31, 0.2, 0.31, '#2f6a48', 0.022); g.poly([[0.045, 0.31], [0.085, 0.28], [0.085, 0.34]], '#2f6a48');
  };

  // ---- more trees ----
  const crown = (g, name, n, cx, cy, rx, ry, colours, r) => { for (let i = 0; i < n; i++) { const a = unit(name, i, 'a') * Math.PI * 2; const d = Math.sqrt(unit(name, i, 'd')); const x = cx + Math.cos(a) * d * rx; const y = cy + Math.sin(a) * d * ry; g.disc(x, y, r * (0.6 + unit(name, i, 'r') * 0.7), colours[y < cy - ry * 0.25 ? 2 : y > cy + ry * 0.3 ? 0 : Math.floor(unit(name, i, 'c') * 3)]); } };
  DRAW['tree-poinciana'] = (g) => {
    for (const [x1, y1, w] of [[0.55, 0.7, 0.07], [1.15, 0.6, 0.08], [1.8, 0.72, 0.06]]) g.line(1.2, 1.35, x1, y1, '#6b5240', w); g.rect(1.13, 1.2, 0.14, 0.7, '#6b5240'); g.rect(1.13, 1.2, 0.045, 0.7, '#94765a');
    crown(g, 'poinleaf', 150, 1.2, 0.66, 1.05, 0.42, ['#3f5f40', '#55784a', '#6f9258'], 0.12); crown(g, 'poinred', 120, 1.2, 0.54, 1.06, 0.36, ['#a8362c', '#d1482f', '#ee7a3c'], 0.085);
  };
  // a small melaleuca (paperbark): a pale, peeling, leaning trunk, and a loose weeping crown of narrow grey-green leaves with
  // cream bottlebrush flowers
  DRAW['tree-melaleuca'] = (g) => {
    const H = 1.5; g.poly([[0.52, H], [0.56, 0.95], [0.52, 0.55], [0.6, 0.5], [0.64, 0.56], [0.62, 0.95], [0.68, H]], '#d8ceb6');
    g.rect(0.56, 0.6, 0.012, 0.8, '#fbf6e6'); for (let i = 0; i < 16; i++) g.rect(0.53 + unit('mb', i) * 0.1, 0.6 + unit('mc', i) * 0.8, 0.03, 0.012 + unit('md', i) * 0.015, i % 3 ? '#a79b84' : '#8a7d68');
    g.line(0.58, 0.6, 0.3, 0.36, '#cfc4ac', 0.03); g.line(0.6, 0.55, 0.9, 0.3, '#cfc4ac', 0.03); g.line(0.6, 0.5, 0.62, 0.2, '#cfc4ac', 0.028);
    const clumps = [[0.3, 0.38, 0.2], [0.9, 0.34, 0.2], [0.6, 0.2, 0.24], [0.42, 0.5, 0.17], [0.78, 0.5, 0.17], [0.18, 0.55, 0.13], [1.0, 0.52, 0.12]];
    for (const [x, y, r] of clumps) { for (let i = 0; i < 26; i++) { const a = unit('mx', x, i) * Math.PI * 2; const d = Math.sqrt(unit('my', y, i)) * r; const px = x + Math.cos(a) * d * 1.25; const py = y + Math.sin(a) * d * 0.8; g.line(px, py, px + (unit('mz', x, i) - 0.5) * 0.04, py + 0.1 + unit('mw', y, i) * 0.1, i % 3 ? '#7f9a78' : '#9bb08a', 0.02); } }
    for (const [x, y] of [[0.32, 0.5], [0.88, 0.46], [0.6, 0.34], [0.45, 0.62], [0.78, 0.6], [0.14, 0.62]]) { g.line(x, y, x + 0.01, y + 0.1, '#efe7c4', 0.026); g.line(x, y, x + 0.01, y + 0.1, '#d8cf9e', 0.01); }
  };
  DRAW['tree-fig'] = (g) => {
    g.poly([[0.98, 2.7], [1.1, 2.35], [1.08, 1.6], [1.42, 1.6], [1.4, 2.35], [1.55, 2.7], [1.34, 2.55], [1.26, 2.7], [1.16, 2.52]], '#7a6a58'); g.line(1.14, 1.7, 1.14, 2.6, '#9a8a74', 0.05); for (const [x, y] of [[0.65, 1.2], [1.85, 1.2]]) g.line(1.25, 1.75, x, y, '#7a6a58', 0.1);
    for (const x of [0.55, 0.78, 1.8]) g.line(x, 1.4, x + 0.03, 2.05, 'rgba(122, 106, 88, 0.7)', 0.014);
    crown(g, 'fig', 260, 1.25, 0.9, 1.13, 0.76, ['#25402f', '#35573a', '#4f7448'], 0.15);
  };

  // ---- more vehicles ----
  const wheel = (g, x, y, r = 0.135) => { g.disc(x, y, r, '#1b1d28'); g.disc(x, y, r * 0.49, '#9aa3aa'); g.disc(x, y, r * 0.18, '#4a525c'); };
  DRAW['car-van'] = (g) => {
    g.rect(0.06, 0.93, 1.98, 0.04, shadow(0.3)); g.poly([[0.05, 0.84], [0.05, 0.08], [0.12, 0.04], [1.5, 0.04], [1.66, 0.1], [1.86, 0.42], [2.06, 0.5], [2.08, 0.84]], '#e9e9e9'); g.rect(0.05, 0.72, 2.03, 0.12, '#b9b9c0');
    g.poly([[1.5, 0.13], [1.63, 0.15], [1.8, 0.43], [1.5, 0.43]], '#2e4256'); g.rect(1.2, 0.13, 0.24, 0.3, '#2e4256'); for (const x of [0.62, 1.14]) g.rect(x, 0.09, 0.012, 0.65, '#8d8d98'); g.rect(0.05, 0.56, 2.02, 0.016, '#9a9aa4'); g.rect(0.045, 0.5, 0.05, 0.12, '#b23a30'); g.rect(2.02, 0.54, 0.05, 0.08, '#f4e2a0');
    wheel(g, 0.42, 0.84); wheel(g, 1.68, 0.84);
  };
  DRAW['car-bus'] = (g) => {
    g.rect(0.08, 1.35, 3.84, 0.045, shadow(0.3)); g.poly([[0.04, 1.2], [0.04, 0.16], [0.14, 0.06], [3.8, 0.06], [3.93, 0.18], [3.97, 0.62], [3.97, 1.2]], '#f2efe6');
    // white with slanting blue and orange stripes, as the council's buses had
    for (const [x, w, f] of [[0.5, 0.34, '#2f5f9a'], [0.9, 0.16, '#e0832f'], [1.12, 0.07, '#2f5f9a']]) g.poly([[x, 1.2], [x + 0.42, 0.72], [x + 0.42 + w, 0.72], [x + w, 1.2]], f);
    g.rect(0.04, 1.02, 3.93, 0.025, '#2f5f9a'); g.rect(0.04, 1.14, 3.93, 0.06, '#9a9aa4'); for (let x = 0.18; x < 2.95; x += 0.4) { g.pane(x, 0.32, 0.34, 0.36, '#2e4256'); g.rect(x, 0.32, 0.34, 0.07, '#4a6478'); }
    for (const x of [3.04, 3.34]) { g.pane(x, 0.32, 0.26, 0.82, '#2e4256'); g.rect(x + 0.12, 0.32, 0.016, 0.82, '#aab6bc'); }
    g.poly([[3.66, 0.32], [3.84, 0.32], [3.9, 0.7], [3.66, 0.7]], '#2e4256'); g.rect(2.9, 0.1, 0.9, 0.17, '#1d1f28'); words(g, '412 CITY', 3.35, 0.19, 0.11, '#f4d66a', 0.82, 800); g.rect(0.05, 0.9, 0.06, 0.14, '#b23a30'); g.rect(3.9, 0.94, 0.07, 0.09, '#f4e2a0');
    wheel(g, 0.68, 1.2, 0.18); wheel(g, 3.12, 1.2, 0.18);
  };
  DRAW['car-bike'] = (g) => {
    g.rect(0.08, 0.565, 0.74, 0.03, shadow(0.3)); g.line(0.18, 0.44, 0.4, 0.34, '#4a525c', 0.05); g.line(0.72, 0.44, 0.62, 0.17, '#9aa3aa', 0.045);
    g.poly([[0.2, 0.25], [0.42, 0.28], [0.52, 0.2], [0.65, 0.22], [0.62, 0.36], [0.45, 0.42], [0.36, 0.34], [0.14, 0.3]], '#e9e9e9'); g.rect(0.22, 0.23, 0.22, 0.05, '#22252f'); g.rect(0.36, 0.36, 0.22, 0.1, '#5c656c'); g.line(0.1, 0.46, 0.36, 0.45, '#c2cccf', 0.035); g.line(0.57, 0.14, 0.67, 0.16, '#22252f', 0.026); g.disc(0.665, 0.24, 0.038, '#f4e2a0');
    wheel(g, 0.18, 0.45, 0.125); wheel(g, 0.72, 0.45, 0.125);
  };
  // stripes painted across the road, seen at a slant
  DRAW['road-crossing'] = (g) => {
    for (let i = 0; i < 6; i++) { const y = 0.1 + i * 0.22; const lean = (1.44 - y) * 0.16; g.poly([[0.06 + lean, y], [1.22 + lean + 0.03, y], [1.22 + lean, y + 0.12], [0.06 + lean - 0.03, y + 0.12]], 'rgba(233, 228, 206, 0.9)'); }
    g.fleck('crossing', 90, 0.05, 0.1, 1.35, 1.22, 'rgba(70, 68, 80, 0.45)', 0.02);
  };

  // ---- what can be seen in a window ----
  DRAW['in-blind'] = (g) => { g.rect(0, 0, 0.5, 0.29, '#d9cfb4'); for (let y = 0.02; y < 0.28; y += 0.036) g.rect(0, y, 0.5, 0.008, 'rgba(90, 70, 50, 0.35)'); g.rect(0, 0.27, 0.5, 0.025, '#b8aa8c'); };
  DRAW['in-curtain'] = (g) => {
    for (const d of [0, 1]) { const m = (x) => (d ? 0.4 - x : x); g.poly([[m(0), 0], [m(0.17), 0], [m(0.12), 0.18], [m(0.055), 0.3], [m(0.1), 0.5], [m(0), 0.5]], '#e6e0dc'); for (const x of [0.03, 0.08]) g.line(m(x), 0.01, m(x * 0.5), 0.48, 'rgba(40, 30, 50, 0.25)', 0.012); }
    g.rect(0, 0, 0.4, 0.02, '#a9a0a4');
  };
  DRAW['in-cat'] = (g) => { oval(g, 0.09, 0.14, 0.05, 0.06, '#e8dccb'); g.disc(0.09, 0.07, 0.036, '#e8dccb'); g.poly([[0.056, 0.065], [0.062, 0.018], [0.09, 0.045]], '#e8dccb'); g.poly([[0.124, 0.065], [0.118, 0.018], [0.09, 0.045]], '#e8dccb'); g.disc(0.077, 0.066, 0.006, INK); g.disc(0.103, 0.066, 0.006, INK); arc(g, 0.135, 0.15, 0.038, -1.2, 1.7, '#e8dccb', 0.018); };
  DRAW['in-plant'] = (g) => { for (let i = 0; i < 11; i++) oval(g, 0.04 + unit('leaf', i) * 0.12, 0.03 + unit('leafy', i) * 0.11, 0.032, 0.018, any(['#5b8f55', '#78a860', '#46754a'], 'leafc', i), unit('leaft', i) * 3); g.poly([[0.055, 0.14], [0.145, 0.14], [0.128, 0.22], [0.072, 0.22]], '#c06a48'); };
  DRAW['in-lamp'] = (g) => { g.disc(0.1, 0.1, 0.095, 'rgba(246, 200, 120, 0.22)'); g.poly([[0.065, 0.045], [0.135, 0.045], [0.17, 0.13], [0.03, 0.13]], '#f4c870'); g.rect(0.092, 0.13, 0.016, 0.085, '#8a6a3a'); g.rect(0.06, 0.215, 0.08, 0.018, '#8a6a3a'); };
  DRAW['in-person'] = (g) => { g.disc(0.12, 0.085, 0.055, '#d6a884'); oval(g, 0.115, 0.055, 0.058, 0.038, '#5a3a2a', -0.2); g.poly([[0.02, 0.32], [0.045, 0.19], [0.095, 0.15], [0.145, 0.15], [0.2, 0.19], [0.22, 0.32]], '#7d9aa8'); };

  // ---- hoardings on the roofs: invented goods ----
  for (const [name, back, ink, top, big] of [['paint', '#2f6a7a', '#f6e7b8', 'KOOKABURRA', 'PAINTS'], ['soap', '#c9694a', '#fdf0d4', 'SUNDOWN', 'SOAP'], ['drink', '#d9b23f', '#2d4a38', 'LORIKEET', 'LEMONADE']]) {
    LETTERING[`hoarding-${name}`] = (g, [above, below]) => {
      for (const x of [0.18, 0.88, 1.58]) { g.rect(x, 0.7, 0.045, 0.35, '#4a4650'); g.line(x + 0.02, 0.74, x + 0.28 > 1.78 ? x - 0.24 : x + 0.28, 1.03, '#4a4650', 0.018); }
      g.rect(0.02, 0.02, 1.76, 0.74, '#e9e0c8'); g.rect(0.065, 0.065, 1.67, 0.65, back); g.rect(0.02, 0.76, 1.76, 0.035, '#6a6258');
      if (above && below) { words(g, above, 0.9, 0.24, 0.2, ink, 1.5, 800, SERIF); words(g, below, 0.9, 0.52, 0.28, ink, 1.52, 800); } else words(g, below || above, 0.9, 0.39, 0.36, ink, 1.52, 800);
      g.fleck(name, 60, 0.07, 0.07, 1.66, 0.62, 'rgba(240, 232, 214, 0.4)', 0.025);
      for (const x of [0.45, 1.35]) { g.rect(x - 0.012, 0, 0.024, 0.05, '#4a4650'); g.rect(x - 0.05, 0, 0.1, 0.025, '#8a8590'); }
    };
    DRAW[`hoarding-${name}`] = (g) => LETTERING[`hoarding-${name}`](g, [top, big]);
  }

  // ---- a taxi rank and a taxi ----
  DRAW['post-taxi'] = (g) => { post(g, 0.17, 0.25, 1.05); g.rect(0.01, 0.02, 0.32, 0.3, '#1d1f28'); g.rect(0.025, 0.035, 0.29, 0.27, '#f2c23a'); words(g, 'TAXI', 0.17, 0.125, 0.11, '#1d1f28', 0.26, 800); words(g, 'RANK', 0.17, 0.24, 0.07, '#1d1f28', 0.24, 800); };
  DRAW['car-taxi'] = (g) => {
    g.rect(0.05, 0.8, 1.9, 0.04, shadow(0.3)); g.rect(0.86, 0.02, 0.34, 0.14, '#1d1f28'); g.rect(0.875, 0.03, 0.31, 0.11, '#f7f1d8'); words(g, 'TAXI', 1.03, 0.09, 0.085, '#1d1f28', 0.27, 800);
    g.poly([[0.46, 0.48], [0.64, 0.17], [1.38, 0.17], [1.6, 0.48]], '#eeb52c'); g.poly([[0.54, 0.46], [0.69, 0.22], [0.98, 0.22], [0.98, 0.46]], '#2e4256'); g.poly([[1.04, 0.46], [1.04, 0.22], [1.34, 0.22], [1.52, 0.46]], '#2e4256');
    g.poly([[0.02, 0.52], [0.1, 0.46], [1.92, 0.46], [1.99, 0.55], [1.99, 0.71], [0.02, 0.71]], '#f2bd32'); g.rect(0.02, 0.64, 1.97, 0.07, '#b98a1e'); for (let x = 0.62; x < 1.4; x += 0.12) g.rect(x, 0.545, 0.06, 0.045, '#1d1f28');
    g.rect(0.015, 0.54, 0.05, 0.06, '#b23a30'); g.rect(1.94, 0.56, 0.05, 0.055, '#f4e2a0'); wheel(g, 0.4, 0.72); wheel(g, 1.62, 0.72);
  };
}

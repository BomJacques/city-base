// Stand-in art for whole lots: post-war houses with their front yards, park things and small suburban buildings (see
// core/lots.js and RESEARCH-houses.md). Same rules as standin.js (flat cut-out shapes, sun from the upper left, units
// of blocks, y downwards, the ground along the bottom edge). A house or building is two pictures: its walls in light
// greys, which the game colours, and over them everything else. Made-up composites: no real house and no real brand.

import { unit } from '../core/random.js';
import { LOTS } from '../core/lots.js';

export function drawHouses(DRAW, { words, shadow, FRAME, INK, SERIF }) {
  const ALLOY = '#c9cdd0'; const TILE = '#b5563b'; const TILE_B = '#7d5240'; const IRON = '#aeb6ba'; const CHARCOAL = '#5a5c60';
  const GRASS = '#86a766'; const LEAF = '#557f52'; const LEAF_B = '#6f9a5c'; const TIMBER = '#9a6a42'; const PIPE = '#4f6f9a';

  // ---- walls, drawn pale for the game to colour ----
  const boards = (g, x, y, w, h) => { g.rect(x, y, w, h, '#f3f1ec'); for (let at = y + 0.045; at < y + h - 0.005; at += 0.045) g.rect(x, at, w, 0.007, '#d3cfca'); g.rect(x, y, 0.03, h, '#ffffff'); g.rect(x + w - 0.035, y, 0.035, h, '#cbc6c2'); };
  const panels = (g, x, y, w, h, gap = 0.22) => { g.rect(x, y, w, h, '#f2f1ed'); for (let at = x; at < x + w; at += gap) g.rect(at, y, 0.016, h, '#cfccc7'); g.rect(x, y + h * 0.52, w, 0.012, '#d6d3ce'); };
  const bricks = (g, x, y, w, h, name) => {
    g.rect(x, y, w, h, '#cfc8c5');
    for (let row = 0; row * 0.05 < h - 0.004; row++) { const top = y + row * 0.05; for (let at = x - (row % 2) * 0.055, i = 0; at < x + w; at += 0.11, i++) { const a = Math.max(x, at + 0.006); const b = Math.min(x + w, at + 0.11); if (b > a) g.rect(a, top + 0.006, b - a, Math.min(0.044, y + h - top - 0.006), (row * 7 + i * 3 + name) % 9 === 0 ? '#d9d1ce' : (row * 5 + i + name) % 11 === 0 ? '#f6f2ef' : '#eae5e2'); } }
  };

  // ---- the rest ----
  /** A hipped roof from the eaves up to a shorter ridge, with its courses and the shade under it. */
  const hip = (g, left, right, eave, ridge, in_, colour) => {
    g.rect(left + 0.05, eave, right - left - 0.1, 0.07, shadow(0.34));
    g.poly([[left, eave], [left + in_, ridge], [right - in_, ridge], [right, eave]], colour);
    for (let y = ridge + 0.07; y < eave - 0.02; y += 0.07) { const t = (y - ridge) / (eave - ridge); g.line(left + in_ * (1 - t) + 0.02, y, right - in_ * (1 - t) - 0.02, y, shadow(0.2), 0.009); }
    g.poly([[right - in_, ridge], [right, eave], [right - in_ * 0.7, eave]], shadow(0.2)); g.line(left + in_, ridge + 0.006, right - in_, ridge + 0.006, 'rgba(255, 240, 220, 0.55)', 0.016); g.rect(left, eave - 0.022, right - left, 0.026, '#efe8d8');
  };
  /** A gable end seen face on, in corrugated iron. */
  const gable = (g, left, right, eave, peak, colour) => {
    const mid = (left + right) / 2; g.rect(left + 0.05, eave, right - left - 0.1, 0.06, shadow(0.3));
    g.poly([[left, eave], [mid, peak], [right, eave]], colour); g.poly([[mid, peak], [right, eave], [mid + (right - mid) * 0.35, eave]], shadow(0.18));
    g.line(left, eave, mid, peak, '#f1ece0', 0.03); g.line(mid, peak, right, eave, '#d8d2c4', 0.03); g.rect(left, eave - 0.015, right - left, 0.022, '#e6e0d0');
  };
  /** A long shallow roof of iron, with its ribs. */
  const sheet = (g, left, right, eave, ridge, colour, slope = 0.06) => {
    g.rect(left + 0.05, eave, right - left - 0.1, 0.055, shadow(0.3)); g.poly([[left, eave], [left + slope, ridge], [right - slope, ridge], [right, eave]], colour);
    for (let x = left + 0.09; x < right - 0.06; x += 0.085) g.line(x, ridge + 0.012, x - 0.012, eave - 0.012, shadow(0.2), 0.008); g.rect(left, eave - 0.02, right - left, 0.024, '#e9e4d8'); g.line(left + slope, ridge + 0.006, right - slope, ridge + 0.006, 'rgba(255, 255, 255, 0.5)', 0.012);
  };
  const casements = (g, x, y, w, h, n, seed) => { g.window(x, y, w, h, { across: n - 1, down: 0, seed }); g.rect(x - 0.015, y - 0.035, w + 0.03, 0.03, FRAME); g.sill(x - 0.015, y + h - 0.012, w + 0.03); };
  const slider = (g, x, y, w, h, seed, across = 1) => g.window(x, y, w, h, { frame: ALLOY, rim: 0.016, across, down: 0, seed });
  const hood = (g, x, y, w, colour) => { g.rect(x + 0.02, y + 0.07, w, 0.05, shadow(0.3)); g.poly([[x, y + 0.02], [x + w, y + 0.02], [x + w + 0.03, y + 0.085], [x - 0.03, y + 0.085]], colour); g.line(x, y + 0.045, x + w, y + 0.045, shadow(0.2), 0.008); };
  const door = (g, x, base, h, colour, pane = true) => { g.rect(x - 0.025, base - h - 0.025, 0.31, h + 0.025, FRAME); g.rect(x, base - h, 0.26, h, colour); if (pane) g.glass(x + 0.06, base - h + 0.07, 0.14, h * 0.32, x * 9); g.disc(x + 0.22, base - h * 0.45, 0.012, '#e0bd6c'); };
  const stumps = (g, x0, x1, top, base, n) => { g.rect(x0, top, x1 - x0, base - top, 'rgba(24, 28, 56, 0.5)'); for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0 - 0.07) * i) / (n - 1); g.rect(x, top, 0.07, base - top, '#8a6a4c'); g.rect(x, top, 0.022, base - top, '#ab8862'); g.rect(x - 0.012, top, 0.094, 0.025, '#c9cdd0'); } };
  const battens = (g, x0, x1, top, base) => { g.rect(x0, top, x1 - x0, base - top, 'rgba(24, 28, 56, 0.42)'); for (let x = x0; x < x1 - 0.02; x += 0.07) g.rect(x, top, 0.028, base - top, '#d9d2c0'); g.rect(x0, top, x1 - x0, 0.025, '#efe8d8'); };
  const stairs = (g, x0, y0, x1, y1, colour = '#a98a66') => {
    const n = Math.max(3, Math.round((y1 - y0) / 0.085));
    for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n; const y = y0 + ((y1 - y0) * (i + 1)) / n; g.rect(Math.min(x, x + (x1 - x0) / n) - 0.01, y - 0.028, Math.abs((x1 - x0) / n) + 0.035, 0.028, colour); }
    g.line(x0, y0 + 0.02, x1, y1 - 0.01, '#6f5138', 0.03); g.line(x0, y0 - 0.2, x1, y1 - 0.22, FRAME, 0.022); for (let i = 0; i <= 3; i++) g.line(x0 + ((x1 - x0) * i) / 3, y0 + ((y1 - y0) * i) / 3 - 0.2, x0 + ((x1 - x0) * i) / 3, y0 + ((y1 - y0) * i) / 3, FRAME, 0.018);
  };
  const shrub = (g, x, base, r, flower) => { for (const [dx, dy, k] of [[-0.8, -0.55, 0.75], [0.1, -0.9, 1], [0.9, -0.55, 0.7], [0, -0.35, 0.9]]) g.disc(x + dx * r, base + dy * r, r * k, dx < 0 ? LEAF_B : LEAF); if (flower) for (const [dx, dy] of [[-0.7, -0.8], [0.2, -1.3], [0.8, -0.7], [0.1, -0.5]]) g.disc(x + dx * r, base + dy * r, r * 0.16, flower); };
  const letterbox = (g, x, base, colour = '#c9453f') => { g.rect(x + 0.045, base - 0.2, 0.025, 0.2, '#7a5a3e'); g.rect(x, base - 0.27, 0.115, 0.085, colour); g.rect(x, base - 0.27, 0.115, 0.02, shadow(0.25)); g.rect(x + 0.025, base - 0.235, 0.065, 0.012, INK); };
  const pickets = (g, x0, x1, base, h = 0.24) => { const m = g.mess ?? 0; for (let x = x0; x < x1 - 0.02; x += 0.075) if (!(m >= 4 && ((x * 37) % 1) < 0.14 * (m - 3))) g.poly([[x, base], [x, base - h + 0.025], [x + 0.019, base - h], [x + 0.038, base - h + 0.025], [x + 0.038, base]], '#f1ecdd'); g.rect(x0, base - h * 0.68, x1 - x0, 0.018, '#d8d0bc'); g.rect(x0, base - h * 0.25, x1 - x0, 0.018, '#d8d0bc'); };
  const wire = (g, x0, x1, base, h = 0.24) => { for (let x = x0; x <= x1; x += 0.4) g.rect(x, base - h, 0.022, h, '#d8d4c8'); g.line(x0, base - h + 0.01, x1, base - h + 0.01, '#d8d4c8', 0.016); for (let x = x0; x < x1; x += 0.07) { g.line(x, base - h + 0.02, x + 0.07, base - 0.02, 'rgba(225, 228, 225, 0.55)', 0.004); g.line(x + 0.07, base - h + 0.02, x, base - 0.02, 'rgba(225, 228, 225, 0.55)', 0.004); } };
  const wall = (g, x0, x1, base, h, colour, cap) => { g.rect(x0, base - h, x1 - x0, h, colour); for (let y = base - h + 0.05; y < base; y += 0.05) g.line(x0, y, x1, y, shadow(0.18), 0.006); g.rect(x0, base - h - 0.02, x1 - x0, 0.028, cap); };
  const lawn = (g, w, h) => {
    const m = g.mess ?? 0; const gr = g.grass ?? [0, 0, 1, 2, 3, 3, 3, 3, 3, 3][m]; g.rect(0, h - 0.035, w, 0.035, gr >= 3 ? '#a39a5a' : GRASS);
    if (gr === 0 && !g.lit) for (let x = 0; x < w; x += 0.22) g.rect(x, h - 0.035, 0.11, 0.035, 'rgba(255,255,255,0.12)');
    for (let x = 0.05; x < w; x += 0.17) g.poly([[x, h - 0.035], [x + 0.02, h - 0.062 - gr * 0.01], [x + 0.04, h - 0.035]], LEAF_B);
    // (the lawn as long as it has been left: short, long, then weeds and seed heads)
    if (gr >= 1 && !g.lit) for (let x = 0.02; x < w; x += 0.075 - gr * 0.012) { const hh = 0.02 + gr * 0.03 * (0.5 + 0.5 * Math.sin(x * 53)); g.poly([[x, h - 0.03], [x + 0.012, h - 0.03 - hh], [x + 0.03, h - 0.03]], gr >= 3 && x % 0.3 < 0.15 ? '#b9ad62' : x % 0.2 < 0.1 ? '#7e9a4e' : '#9bb06a'); if (gr >= 3 && x % 0.45 < 0.075) g.disc(x + 0.012, h - 0.03 - hh, 0.01, '#e9e2b4'); }
  };
  const hoist = (g, x, base) => { g.rect(x - 0.012, base - 0.72, 0.024, 0.72, '#b7c0c4'); for (const dx of [-0.34, 0.34]) { g.line(x, base - 0.66, x + dx, base - 0.76, '#b7c0c4', 0.018); g.line(x, base - 0.5, x + dx, base - 0.76, '#97a0a6', 0.008); } g.line(x - 0.34, base - 0.76, x + 0.34, base - 0.76, '#97a0a6', 0.006); for (const [dx, w, c] of [[-0.31, 0.11, '#f4f0e4'], [-0.17, 0.09, '#c9695a'], [0.07, 0.13, '#8fb4d0'], [0.23, 0.08, '#e9d58a']]) g.rect(x + dx, base - 0.755, w, 0.17, c); };
  const aerial = (g, x, top, h = 0.34) => { g.line(x, top + h, x, top, '#8d969c', 0.014); for (const [y, w] of [[0.02, 0.16], [0.07, 0.13], [0.12, 0.1]]) g.line(x - w / 2, top + y, x + w / 2, top + y, '#8d969c', 0.01); };
  const tank = (g, x, base, h = 0.5) => { g.rect(x, base - h, 0.34, h, '#aab4b8'); for (let y = base - h + 0.06; y < base; y += 0.07) g.line(x, y, x + 0.34, y, shadow(0.2), 0.01); g.rect(x, base - h, 0.08, h, 'rgba(255, 255, 255, 0.3)'); g.rect(x - 0.015, base - h - 0.03, 0.37, 0.035, '#8d969c'); };

  /**
   * What neglect does to a house, a little more at each step of the mess (2 to 9): rain streaks, peeling paint, rust and moss,
   * a sagging gutter, missing tiles, a tarp over the roof, graffiti, soot, then holes in the roof and walls and in the end a roof
   * fallen in and vines over it all. (Windows are boarded and lawns grown over in standin.js and above.)
   */
  const damage = (g, name) => {
    const m = g.mess ?? 0; if (m < 2 || g.lit || !LOTS[name]) return;
    const W = LOTS[name][2]; const H = LOTS[name][3]; const u = (k, i) => unit(name + k, i);
    const roofBot = H * 0.42; const wallTop = H * 0.44; const wallBot = H * 0.88;
    const along = (k, i, pad = 0.25) => pad + u(k, i) * (W - pad * 2);
    for (let i = 0; i < m * 3; i++) g.rect(along('st', i), wallTop + u('sy', i) * (wallBot - wallTop) * 0.5, 0.011, 0.1 + u('sl', i) * 0.28, 'rgba(60,50,35,' + (0.1 + 0.015 * m) + ')');
    if (m >= 3) {
      g.fleck(name + 'stain', 12 * m, 0, 0.1, W, H * 0.8, 'rgba(70,52,30,0.16)', 0.035);
      for (let i = 0; i < Math.min(12, m * 2); i++) { const x = along('pp', i); const y = wallTop + u('py', i) * (wallBot - wallTop) * 0.85; const w = 0.06 + u('pw', i) * 0.1; const h = 0.04 + u('ph', i) * 0.07; g.poly([[x, y + h], [x + w * 0.2, y], [x + w, y + h * 0.3], [x + w * 0.8, y + h]], 'rgba(92,70,50,0.45)'); g.poly([[x + 0.012, y + h - 0.012], [x + w * 0.25, y + 0.014], [x + w * 0.8, y + h * 0.4]], 'rgba(238,230,212,0.5)'); }
    }
    if (m >= 4) {
      for (let i = 0; i < m; i++) g.rect(along('ru', i, 0.3), roofBot - 0.03, 0.013, 0.12 + u('rl', i) * 0.22, 'rgba(150,80,40,0.45)');
      g.fleck(name + 'moss', 24, 0.1, H * 0.14, W - 0.2, roofBot - H * 0.14, 'rgba(60,90,50,0.3)', 0.03);
      g.line(0.1, roofBot + 0.02, W * 0.5, roofBot + 0.05 + (m - 4) * 0.012, 'rgba(50,50,56,0.65)', 0.016); g.line(W * 0.5, roofBot + 0.05 + (m - 4) * 0.012, W - 0.1, roofBot + 0.02 + (m - 4) * 0.03, 'rgba(50,50,56,0.65)', 0.016);
    }
    if (m >= 5) for (let i = 0; i < (m - 3) * 2; i++) { const x = along('mt', i, 0.4); const y = H * 0.16 + u('my', i) * (roofBot - H * 0.2); g.poly([[x, y + 0.05], [x + 0.03, y], [x + 0.14, y], [x + 0.11, y + 0.05]], 'rgba(30,24,24,0.7)'); }
    if (m >= 6) {
      // a blue tarp over the worst of the roof, roped down
      const x = 0.3 + u('tx', 0) * W * 0.35; const w = W * 0.3; g.poly([[x, roofBot - 0.04], [x + w * 0.2, H * 0.17], [x + w * 0.85, H * 0.2], [x + w, roofBot - 0.06]], '#3f6fb0'); g.poly([[x + w * 0.2, H * 0.17], [x + w * 0.85, H * 0.2], [x + w * 0.6, roofBot - 0.05]], 'rgba(255,255,255,0.14)');
      for (let i = 1; i < 4; i++) g.line(x + (w * i) / 4, H * 0.19, x + (w * i) / 4 - 0.02, roofBot - 0.05, 'rgba(230,235,245,0.55)', 0.007);
      // graffiti tags on the wall: looped scrawls in a few paint colours
      for (let i = 0; i < Math.min(5, m - 4); i++) { const x0 = along('gx', i, 0.3); const y0 = wallTop + 0.1 + u('gy', i) * (wallBot - wallTop - 0.25); const c = ['#e43f78', '#2fb6d8', '#f2c23a', '#8cd24a', '#ffffff'][i % 5]; for (let k = 0; k < 6; k++) g.line(x0 + k * 0.035, y0 + (k % 2 ? 0.1 : 0), x0 + (k + 1) * 0.035, y0 + (k % 2 ? 0 : 0.1), c, 0.014); g.line(x0, y0 + 0.13, x0 + 0.22, y0 + 0.12, c, 0.01); }
    }
    if (m >= 7) {
      // soot above a window, and a hole in the roof with the rafters showing
      const sx = along('so', 0, 0.5); g.disc(sx, wallTop + 0.2, 0.17, 'rgba(18,16,14,0.32)'); g.disc(sx, wallTop + 0.08, 0.11, 'rgba(18,16,14,0.4)');
      const hx = along('ho', 0, 0.6); g.poly([[hx, roofBot - 0.04], [hx + 0.05, H * 0.2], [hx + 0.34, H * 0.19], [hx + 0.42, roofBot - 0.02]], '#1b1613'); for (let i = 0; i < 4; i++) g.line(hx + 0.05 + i * 0.1, H * 0.2, hx + 0.02 + i * 0.11, roofBot - 0.03, '#6f5138', 0.018);
    }
    if (m >= 8) {
      // a hole in the wall, jagged, and vines climbing it
      const wx = along('wh', 0, 0.5); g.poly([[wx, wallBot], [wx - 0.02, wallTop + 0.3], [wx + 0.07, wallTop + 0.22], [wx + 0.12, wallTop + 0.34], [wx + 0.2, wallTop + 0.25], [wx + 0.26, wallBot]], '#16130f');
      for (let i = 0; i < 6; i++) { const x = along('vi', i, 0.2); g.line(x, wallBot, x + (u('vj', i) - 0.5) * 0.2, wallTop + 0.05 + u('vk', i) * 0.3, '#3f6a3a', 0.016); g.disc(x + 0.02, wallTop + 0.1 + u('vk', i) * 0.3, 0.025, '#4f8a44'); }
    }
    if (m >= 9) {
      // the roof has fallen in over half the house
      const cx = W * (0.28 + 0.2 * u('co', 0)); g.poly([[cx, roofBot], [cx + 0.1, H * 0.2], [cx + W * 0.26, H * 0.25], [cx + W * 0.3, roofBot], [cx + W * 0.18, roofBot + 0.06], [cx + 0.1, roofBot + 0.04]], '#120f0c');
      for (let i = 0; i < 5; i++) g.line(cx + 0.1 + i * (W * 0.06), H * 0.16 + i * 0.03, cx + 0.2 + i * (W * 0.05), roofBot + 0.06, '#7a5a3e', 0.022);
    }
  };

  /** What a fire leaves of a house that is still standing (g.variant 1): the walls black, the windows empty holes, the roof burnt through to its rafters, soot above every opening. */
  const charred = (g, name) => {
    if (g.lit || !LOTS[name]) return;
    const W = LOTS[name][2]; const H = LOTS[name][3]; const u = (k, i) => unit(name + k, i); const roofBot = H * 0.42;
    // (everything here goes over what is already painted, and no further: roof, windows and doors, never the air round them)
    const c = g.c; c.save(); c.globalCompositeOperation = 'source-atop';
    g.rect(0, 0, W, H, 'rgba(12,9,7,0.6)'); g.fleck(name + 'soot', 70, 0, 0, W, H, 'rgba(6,5,4,0.55)', 0.05);
    // the roof gone through from the middle: a black gap, and the ribs of the rafters
    const hx = W * (0.18 + 0.2 * u('hole', 0)); const hw = W * (0.42 + 0.12 * u('hole', 1));
    g.poly([[hx, roofBot + 0.03], [hx + hw * 0.1, H * 0.18], [hx + hw * 0.9, H * 0.16], [hx + hw, roofBot + 0.03]], '#050403');
    for (let i = 0; i < 7; i++) { const x = hx + hw * 0.08 + i * hw * 0.125; g.line(x, roofBot, x + (u('rf', i) - 0.5) * 0.1, H * 0.2, '#2a1d15', 0.026); }
    c.restore();
  };

  /** A lot in two pictures: walls(g) in pale greys, and rest(g) over them. */
  const lot = (name, walls, rest) => {
    DRAW[name] = walls;
    // (a messy house is stained and streaked; one that has burnt keeps no lit windows and is charred through)
    DRAW[`${name}-trim`] = (g) => { if (g.variant === 1) { if (!g.lit) { rest(g); charred(g, name); } return; } rest(g); damage(g, name); };
  };

  // ---- 1950s low-set timber house, with a wing that steps forward (3.8 x 1.75) ----
  lot('house-timber', (g) => { boards(g, 0.22, 0.72, 2.3, 0.78); boards(g, 2.4, 0.74, 1.14, 0.8); g.poly([[2.4, 0.74], [2.97, 0.4], [3.54, 0.74]], '#f3f1ec'); }, (g) => {
    const H = 1.75; stumps(g, 0.25, 2.4, 1.5, H, 5); battens(g, 2.4, 3.54, 1.54, H);
    hip(g, 0.08, 2.75, 0.74, 0.2, 0.55, TILE); aerial(g, 0.8, 0.0, 0.22); gable(g, 2.26, 3.7, 0.76, 0.26, TILE); g.rect(2.9, 0.52, 0.14, 0.1, '#3a3436'); for (let y = 0.54; y < 0.62; y += 0.025) g.rect(2.9, y, 0.14, 0.008, '#d8d0bc');
    // the porch let into the front, with its door and short stair
    g.rect(0.42, 0.78, 0.62, 0.72, 'rgba(24, 28, 56, 0.3)'); door(g, 0.58, 1.5, 0.62, '#2f5d46'); g.rect(0.36, 1.48, 0.74, 0.045, FRAME); stairs(g, 0.42, 1.5, 0.1, H - 0.01); g.rect(1.0, 0.78, 0.04, 0.72, FRAME);
    casements(g, 1.28, 0.92, 0.94, 0.38, 3, 4); casements(g, 2.64, 0.92, 0.66, 0.4, 2, 7);
    lawn(g, 3.8, H); pickets(g, 1.12, 2.6, H); shrub(g, 2.3, H - 0.02, 0.13, '#e46a8a'); shrub(g, 3.55, H - 0.02, 0.16); pickets(g, 3.1, 3.8, H); letterbox(g, 0.96, H);
  });

  // ---- 1950s fibro cottage under an iron gable (3.0 x 1.62) ----
  lot('house-fibro', (g) => { panels(g, 0.2, 0.66, 2.14, 0.76); g.poly([[0.2, 0.66], [1.27, 0.22], [2.34, 0.66]], '#f2f1ed'); for (const x of [0.64, 0.9, 1.15, 1.4, 1.65]) g.line(x, 0.66 - (x < 1.27 ? x - 0.2 : 2.34 - x) * 0.41, x, 0.66, '#cfccc7', 0.016); }, (g) => {
    const H = 1.62; stumps(g, 0.23, 2.32, 1.42, H, 5);
    gable(g, 0.05, 2.49, 0.68, 0.12, IRON); g.disc(1.27, 0.45, 0.07, '#3a3a40'); g.rect(1.2, 0.44, 0.14, 0.012, FRAME);
    casements(g, 0.36, 0.86, 0.62, 0.36, 2, 2); hood(g, 0.34, 0.76, 0.66, '#9c4438'); door(g, 1.22, 1.42, 0.62, '#9c4438'); hood(g, 1.14, 0.7, 0.42, '#9c4438'); casements(g, 1.74, 0.86, 0.44, 0.36, 2, 5);
    g.rect(1.14, 1.42, 0.42, 0.04, FRAME); for (let i = 0; i < 3; i++) g.rect(1.18 - i * 0.025, 1.46 + i * 0.055, 0.34 + i * 0.05, 0.03, '#a98a66');
    lawn(g, 3.0, H); hoist(g, 2.64, H - 0.02); wire(g, 0.0, 1.06, H); wire(g, 1.62, 2.96, H); letterbox(g, 1.62, H, '#4f6f9a'); shrub(g, 0.2, H - 0.02, 0.11, '#f2c23a');
  });

  // ---- 1940s high-set timber house: a box on stumps with a stair up the front (3.5 x 2.3) ----
  lot('house-highset', (g) => { boards(g, 0.3, 0.7, 2.9, 0.82); }, (g) => {
    const H = 2.3; stumps(g, 0.34, 3.16, 1.52, H, 6); battens(g, 0.34, 1.4, 1.56, H - 0.02);
    // the washtubs and a bike underneath
    g.rect(2.46, 1.98, 0.36, 0.2, '#b7c0c4'); g.rect(2.46, 1.98, 0.36, 0.035, '#e6eaec'); g.rect(2.5, 2.18, 0.03, 0.1, '#5a5c60'); g.rect(2.75, 2.18, 0.03, 0.1, '#5a5c60');
    for (const x of [1.72, 2.08]) { g.disc(x, 2.15, 0.12, '#23252e'); g.disc(x, 2.15, 0.09, '#8a8e96'); g.disc(x, 2.15, 0.075, '#4a4c5a'); } g.line(1.72, 2.15, 1.9, 1.98, '#c9453f', 0.02); g.line(1.9, 1.98, 2.08, 2.15, '#c9453f', 0.02);
    g.rect(0.28, 1.5, 2.94, 0.05, '#e9e2d0');
    hip(g, 0.1, 3.4, 0.72, 0.18, 0.7, IRON); aerial(g, 2.5, 0.0, 0.2);
    casements(g, 0.46, 0.92, 0.66, 0.4, 3, 3); hood(g, 0.42, 0.8, 0.74, '#9c4438'); casements(g, 2.32, 0.92, 0.7, 0.4, 3, 8); hood(g, 2.28, 0.8, 0.78, '#9c4438');
    door(g, 1.55, 1.5, 0.64, '#2f4666'); hood(g, 1.42, 0.7, 0.52, '#9c4438'); g.rect(1.4, 1.48, 0.62, 0.05, FRAME);
    stairs(g, 1.56, 1.52, 0.72, H - 0.02);
    lawn(g, 3.5, H); wire(g, 0.0, 0.52, H); wire(g, 1.0, 3.46, H); letterbox(g, 0.56, H); shrub(g, 3.28, H - 0.02, 0.17, '#e4574a');
  });

  // ---- 1960s triple-fronted brick veneer: three fronts stepping forward (4.4 x 1.62) ----
  lot('house-triple', (g) => { bricks(g, 0.2, 0.7, 1.34, 0.86, 1); bricks(g, 1.5, 0.76, 1.3, 0.8, 4); bricks(g, 2.76, 0.84, 1.34, 0.72, 7); }, (g) => {
    const H = 1.62; for (const x of [1.5, 2.76]) g.rect(x, 0.76, 0.06, 0.8, shadow(0.3));
    hip(g, 1.34, 2.98, 0.78, 0.28, 0.48, TILE_B); hip(g, 0.04, 1.72, 0.72, 0.16, 0.5, TILE); hip(g, 2.6, 4.28, 0.86, 0.4, 0.5, TILE);
    g.rect(0.36, 0.5, 0.13, 0.18, '#8a4a3a'); g.rect(0.34, 0.48, 0.17, 0.035, '#c9bfae'); aerial(g, 3.4, 0.12, 0.3);
    g.window(0.38, 0.92, 0.96, 0.4, { across: 3, down: 0, seed: 2 }); g.sill(0.36, 1.31, 1.0);
    door(g, 1.72, 1.52, 0.66, '#7a4a2e'); g.glass(2.06, 0.94, 0.09, 0.56, 3); g.rect(1.6, 1.5, 0.82, 0.045, '#c9c4b6'); g.rect(1.66, 1.545, 0.7, 0.035, '#b3ad9e');
    g.window(2.3, 0.98, 0.36, 0.34, { across: 1, down: 0, seed: 5 }); g.window(2.98, 1.0, 0.9, 0.36, { across: 2, down: 0, seed: 9 }); g.sill(2.96, 1.35, 0.94);
    lawn(g, 4.4, H); wall(g, 0, 1.6, H, 0.17, '#a4503c', '#d9d2c0'); wall(g, 2.55, 3.7, H, 0.17, '#a4503c', '#d9d2c0'); g.rect(3.74, H - 0.03, 0.66, 0.03, '#c9c4b6'); shrub(g, 0.24, H - 0.17, 0.1, '#f4f0e4'); shrub(g, 2.5, H - 0.02, 0.13, '#e46a8a'); letterbox(g, 1.66, H, '#3f8a82');
  });

  // ---- 1960s long flat-roofed house with screen blocks and a carport (4.4 x 1.5); its car is a vehicle of its own ----
  lot('house-modern', (g) => { bricks(g, 0.18, 0.62, 2.85, 0.82, 2); }, (g) => {
    const H = 1.5;
    // the carport at the right, with a car's width of shade under it
    g.rect(3.03, 0.6, 1.25, 0.86, 'rgba(24, 28, 56, 0.28)'); for (const x of [3.42, 4.2]) g.rect(x, 0.56, 0.055, 0.9, '#e9e4d8');
    sheet(g, 0.0, 4.38, 0.64, 0.46, CHARCOAL, 0.12); g.rect(0.0, 0.62, 4.38, 0.055, '#efe9da');
    g.window(0.36, 0.76, 1.22, 0.58, { frame: '#e9e4d8', across: 3, down: 0, seed: 1 });
    // a wall of patterned blocks to breathe through
    g.rect(1.7, 0.7, 0.5, 0.72, '#e6dfcd'); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { g.disc(1.76 + i * 0.125, 0.76 + j * 0.12, 0.038, '#5a5560'); g.disc(1.76 + i * 0.125, 0.76 + j * 0.12, 0.013, '#e6dfcd'); }
    door(g, 2.34, 1.42, 0.68, '#2f9a96', false); g.glass(2.66, 0.74, 0.1, 0.68, 6); g.disc(2.47, 1.0, 0.04, '#e9c25a'); g.rect(2.24, 1.42, 0.66, 0.04, '#c9c4b6');
    lawn(g, 4.4, H); wall(g, 0, 1.5, H, 0.12, '#dcbf8a', '#8f8a7e'); wire(g, 1.55, 2.2, H, 0.2); g.rect(3.08, H - 0.035, 1.2, 0.035, '#c9c4b6');
    // a palm by the path
    g.line(0.14, H, 0.2, 0.72, '#8a6a4c', 0.05); for (const [dx, dy, c] of [[-0.19, 0.09, LEAF], [0.23, 0.08, LEAF], [-0.18, -0.06, LEAF_B], [0.2, -0.08, LEAF_B], [-0.07, -0.17, LEAF], [0.08, -0.17, LEAF_B]]) g.poly([[0.2, 0.69], [0.2 + dx * 0.55, 0.72 + dy * 0.55 - 0.07], [0.2 + dx, 0.72 + dy], [0.2 + dx * 0.5, 0.72 + dy * 0.5 + 0.015], [0.2, 0.75]], c); g.disc(0.2, 0.74, 0.035, '#7a5a3e'); letterbox(g, 2.96, H, '#e0832f');
  });

  // ---- 1970s low brick on a slab, with arches and a carport (4.8 x 1.55) ----
  lot('house-brick', (g) => { bricks(g, 0.16, 0.66, 3.5, 0.85, 5); }, (g) => {
    const H = 1.55;
    g.rect(3.66, 0.66, 1.0, 0.85, 'rgba(24, 28, 56, 0.3)'); g.rect(4.58, 0.66, 0.1, 0.85, '#8a5c46'); g.rect(4.58, 0.66, 0.03, 0.85, '#b0826a');
    // arches across the entry
    g.rect(0.3, 0.8, 1.0, 0.71, 'rgba(24, 28, 56, 0.32)'); door(g, 0.41, 1.51, 0.62, '#4e342a', false); g.glass(0.92, 0.98, 0.2, 0.46, 3); g.rect(0.92, 0.98, 0.2, 0.46, 'rgba(224, 150, 40, 0.42)');
    for (const x of [0.3, 0.78]) { const c = g.c; c.strokeStyle = '#9a6a50'; c.lineWidth = 0.075; c.beginPath(); c.arc(x + 0.26, 1.02, 0.26, Math.PI, 0); c.stroke(); } for (const x of [0.27, 0.755, 1.24]) g.rect(x, 1.0, 0.075, 0.51, '#9a6a50');
    hip(g, 0.0, 4.78, 0.7, 0.2, 0.95, TILE_B); aerial(g, 3.0, 0.0, 0.22);
    slider(g, 1.56, 0.86, 0.9, 0.5, 4, 2); slider(g, 2.74, 0.98, 0.58, 0.34, 8); g.rect(1.54, 1.36, 0.94, 0.035, '#8f8a7e'); g.rect(2.72, 1.32, 0.62, 0.035, '#8f8a7e');
    lawn(g, 4.8, H); wall(g, 1.4, 3.5, H, 0.17, '#8a5c46', '#c9b89a'); for (let x = 2.08; x < 2.84; x += 0.13) g.rect(x, H - 0.13, 0.055, 0.09, '#4a2f26'); g.rect(3.72, H - 0.035, 0.84, 0.035, '#c9c4b6'); shrub(g, 3.44, H - 0.18, 0.11, '#e0832f'); letterbox(g, 0.06, H, '#7b7a3a');
  });

  // ---- 1970s two floors: brick below with the garage, sheeting and a deck above (4.0 x 2.35) ----
  lot('house-upstairs', (g) => { bricks(g, 0.22, 1.5, 3.5, 0.82, 3); }, (g) => {
    const H = 2.35;
    g.rect(0.22, 0.62, 3.5, 0.82, '#e4d6ae'); for (let x = 0.38; x < 3.7; x += 0.17) { g.rect(x, 0.62, 0.016, 0.82, '#bfae84'); g.rect(x + 0.016, 0.62, 0.012, 0.82, '#f1e7c6'); }
    sheet(g, 0.02, 3.96, 0.64, 0.4, IRON, 0.18); g.rect(0.2, 1.44, 3.56, 0.075, '#efe9da'); aerial(g, 3.2, 0.1, 0.3);
    slider(g, 0.4, 0.82, 0.72, 0.42, 2); slider(g, 1.42, 0.78, 0.86, 0.66, 5, 2); slider(g, 2.7, 0.82, 0.76, 0.42, 7);
    // the deck and its metal rail
    g.rect(1.2, 1.42, 1.36, 0.07, '#d9d2c0'); g.rect(1.22, 1.14, 1.32, 0.025, '#3a3e48'); for (let x = 1.24; x < 2.55; x += 0.11) g.rect(x, 1.14, 0.014, 0.28, '#3a3e48'); for (const x of [1.24, 2.48]) g.rect(x, 1.49, 0.06, 0.83, '#8a8e96');
    // garage, laundry window and the front door
    g.rect(0.42, 1.68, 1.1, 0.64, '#4a4448'); g.rect(0.45, 1.71, 1.04, 0.61, '#e6e0d0'); for (let y = 1.8; y < 2.3; y += 0.1) g.rect(0.45, y, 1.04, 0.012, '#b3ad9e'); g.rect(0.94, 2.14, 0.07, 0.03, '#8a8e96');
    door(g, 1.86, 2.32, 0.64, '#7b7a3a'); slider(g, 2.76, 1.72, 0.62, 0.32, 9);
    lawn(g, 4.0, H); wall(g, 2.5, 3.5, H, 0.16, '#7a503b', '#c9b89a'); g.rect(0.4, H - 0.03, 1.18, 0.03, '#c9c4b6'); shrub(g, 3.74, H - 0.02, 0.19, '#c04a8a'); letterbox(g, 2.28, H, '#c9453f');
  });

  // ---- a Queenslander: high-set, iron lace verandah right across, stairs up the front (4.2 x 2.4) ----
  lot('house-queenslander', (g) => { boards(g, 0.3, 0.86, 3.6, 0.92); }, (g) => {
    const H = 2.4; const deck = 1.78; const post = '#efe8d8';
    stumps(g, 0.34, 3.86, deck, H, 8); battens(g, 0.34, 1.8, deck + 0.04, H - 0.02); battens(g, 2.7, 3.86, deck + 0.04, H - 0.02);
    hip(g, 0.1, 4.1, 0.8, 0.12, 0.85, IRON); aerial(g, 3.2, 0.0, 0.14); g.rect(2.4, 0.5, 0.18, 0.28, '#8a4a3a'); g.rect(2.37, 0.48, 0.24, 0.035, '#c9bfae');
    // the windows and the door set back under the verandah
    for (const x of [0.58, 1.38, 3.0]) { g.window(x, 1.02, 0.5, 0.58, { across: 1, down: 1, seed: x * 3 }); hood(g, x - 0.05, 0.86, 0.6, '#9c4438'); }
    g.rect(2.2, 1.0, 0.5, 0.78, FRAME); g.rect(2.24, 1.04, 0.42, 0.74, '#2f4666'); g.glass(2.3, 1.12, 0.3, 0.34, 5); g.disc(2.6, 1.5, 0.016, '#e0bd6c');
    // the verandah: a roof, a lace frieze, posts and a rail that stops at the stairs
    g.rect(0.12, 0.84, 3.96, 0.09, shadow(0.34)); g.poly([[0.04, 0.82], [4.16, 0.82], [4.2, 0.94], [0.0, 0.94]], '#8d979c'); g.rect(0.04, 0.82, 4.12, 0.025, '#d9dde0');
    for (let x = 0.12; x < 4.1; x += 0.14) { g.disc(x, 1.0, 0.05, post); g.disc(x, 1.0, 0.02, 'rgba(24, 28, 56, 0.4)'); } g.rect(0.1, 0.96, 4.0, 0.025, post);
    for (const x of [0.12, 1.1, 2.1, 2.62, 3.4, 4.02]) g.rect(x, 0.98, 0.05, deck - 0.98, post);
    for (const [a, b] of [[0.14, 2.1], [2.64, 4.04]]) { g.rect(a, 1.5, b - a, 0.03, post); for (let x = a + 0.05; x < b - 0.02; x += 0.09) g.rect(x, 1.53, 0.016, deck - 1.53, post); }
    g.rect(0.05, deck, 4.1, 0.07, '#e9e2d0'); g.rect(0.05, deck, 4.1, 0.018, '#ffffff');
    stairs(g, 2.38, deck + 0.04, 1.86, H - 0.02);
    lawn(g, 4.2, H); pickets(g, 0.0, 1.5, H, 0.26); pickets(g, 2.7, 4.2, H, 0.26); shrub(g, 1.9, H - 0.02, 0.15, '#e46a8a'); shrub(g, 3.95, H - 0.02, 0.17); letterbox(g, 1.6, H);
    g.line(0.28, H, 0.34, 1.0, '#8a6a4c', 0.05); for (const [dx, dy, c] of [[-0.2, 0.08, LEAF], [0.24, 0.07, LEAF], [-0.12, -0.12, LEAF_B], [0.14, -0.13, LEAF_B]]) g.poly([[0.31, 0.98], [0.31 + dx * 0.55, 1.02 + dy * 0.55 - 0.06], [0.31 + dx, 1.02 + dy], [0.31 + dx * 0.5, 1.02 + dy * 0.5 + 0.015], [0.31, 1.06]], c);
  });

  // ---- a 1970s brick duplex: two front doors, a garage at each end, one low roof (4.6 x 1.6) ----
  lot('house-duplex', (g) => { bricks(g, 0.16, 0.64, 4.28, 0.92, 6); }, (g) => {
    const H = 1.6; sheet(g, 0.0, 4.6, 0.7, 0.36, '#aeb6ba', 0.22); aerial(g, 1.4, 0.0, 0.2); aerial(g, 3.2, 0.0, 0.2);
    g.rect(0.16, 0.7, 4.28, 0.06, '#efe9da');
    for (const [gx, d, win] of [[0.28, 1.34, 1.78], [3.32, 2.7, 2.28]]) {
      // a garage door, an entry with its slim window, and a wide window
      g.rect(gx - 0.03, 0.88, 1.12, 0.69, '#4a4448'); g.rect(gx, 0.91, 1.06, 0.66, '#e6e0d0'); for (let y = 1.0; y < 1.55; y += 0.1) g.rect(gx, y, 1.06, 0.012, '#b3ad9e'); g.rect(gx + 0.46, 1.38, 0.14, 0.03, '#8a8e96');
    }
    for (const x of [1.5, 2.86]) { door(g, x, 1.57, 0.62, x < 2 ? '#2f9a96' : '#c9453f'); g.glass(x + 0.34, 0.97, 0.09, 0.6, x); slider(g, x - 0.18 + (x < 2 ? 0.6 : -0.78), 1.0, 0.62, 0.36, x * 2); }
    g.rect(2.28, 0.64, 0.05, 0.93, '#8a5c46');
    lawn(g, 4.6, H); wall(g, 1.4, 2.0, H, 0.15, '#8a5c46', '#c9b89a'); wall(g, 2.6, 3.2, H, 0.15, '#8a5c46', '#c9b89a'); g.rect(0.2, H - 0.035, 1.1, 0.03, '#c9c4b6'); g.rect(3.3, H - 0.035, 1.1, 0.03, '#c9c4b6');
    letterbox(g, 1.3, H, '#4f6f9a'); letterbox(g, 3.2, H, '#c9453f'); shrub(g, 2.3, H - 0.02, 0.12, '#f4f0e4'); shrub(g, 4.4, H - 0.02, 0.15, '#e0832f');
  });

  // ---- park things ----
  DRAW['park-swings'] = (g) => {
    const H = 0.82; lawn(g, 1.5, H);
    for (const x of [0.12, 1.38]) { g.line(x - 0.1, H - 0.02, x, 0.06, PIPE, 0.04); g.line(x + 0.1, H - 0.02, x, 0.06, PIPE, 0.04); } g.line(0.1, 0.07, 1.4, 0.07, PIPE, 0.05); g.line(0.12, 0.058, 1.38, 0.058, 'rgba(255, 255, 255, 0.4)', 0.012);
    for (const [x, lift] of [[0.48, 0], [0.98, 0.05]]) { g.line(x - 0.08, 0.09, x - 0.08 + lift, 0.56, '#c9cdd0', 0.008); g.line(x + 0.08, 0.09, x + 0.08 + lift, 0.56, '#c9cdd0', 0.008); g.rect(x - 0.11 + lift, 0.55, 0.22, 0.035, '#c9453f'); }
  };
  DRAW['park-slide'] = (g) => {
    const H = 0.85; lawn(g, 1.35, H);
    for (const x of [0.14, 0.34]) g.line(x, H - 0.02, x + 0.08, 0.14, PIPE, 0.032); for (let y = 0.24; y < 0.8; y += 0.1) g.line(0.15 + (0.8 - y) * 0.11, y, 0.35 + (0.8 - y) * 0.11, y, '#c9cdd0', 0.022);
    g.rect(0.2, 0.16, 0.3, 0.045, '#c9453f'); g.line(0.22, 0.17, 0.22, 0.03, '#c9453f', 0.02); g.line(0.46, 0.17, 0.46, 0.03, '#c9453f', 0.02); g.line(0.22, 0.04, 0.46, 0.04, '#c9453f', 0.02);
    const c = g.c; c.strokeStyle = '#cdd6da'; c.lineWidth = 0.075; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.48, 0.2); c.bezierCurveTo(0.78, 0.38, 0.86, 0.74, 1.26, 0.72); c.stroke(); c.strokeStyle = '#f2f6f8'; c.lineWidth = 0.018; c.beginPath(); c.moveTo(0.49, 0.18); c.bezierCurveTo(0.8, 0.36, 0.88, 0.71, 1.24, 0.7); c.stroke(); c.lineCap = 'butt';
    g.line(0.9, 0.58, 0.9, H - 0.02, PIPE, 0.025);
  };
  DRAW['park-rocket'] = (g) => {
    const H = 1.35; lawn(g, 0.75, H);
    g.poly([[0.375, 0.02], [0.52, 0.3], [0.23, 0.3]], '#c9453f'); for (const x of [0.23, 0.375, 0.52]) g.line(x, 0.3, x + (x - 0.375) * 0.15, 1.12, '#e6e2da', 0.03); for (let y = 0.34; y < 1.12; y += 0.11) g.line(0.21, y, 0.54, y, '#c9453f', 0.022);
    g.rect(0.22, 0.66, 0.31, 0.045, '#4f6f9a'); for (const k of [-1, 1]) g.poly([[0.375 + k * 0.17, 0.92], [0.375 + k * 0.34, H - 0.03], [0.375 + k * 0.14, H - 0.03], [0.375 + k * 0.14, 1.1]], '#4f6f9a'); g.line(0.375, 1.12, 0.375, H - 0.04, '#e6e2da', 0.03);
  };
  DRAW['park-shelter'] = (g) => {
    const H = 1.15; lawn(g, 1.9, H); g.rect(0.2, H - 0.07, 1.5, 0.05, '#c9c4b6');
    g.rect(0.5, 0.66, 0.9, 0.04, TIMBER); g.rect(0.5, 0.82, 0.9, 0.045, TIMBER); for (const x of [0.54, 1.32]) g.rect(x, 0.62, 0.035, 0.46, '#6f5138');
    for (const x of [0.26, 1.58]) { g.rect(x, 0.42, 0.06, H - 0.48, '#2f5d46'); g.line(x + 0.03, 0.62, x + 0.18, 0.43, '#2f5d46', 0.025); g.line(x + 0.03, 0.62, x - 0.12, 0.43, '#2f5d46', 0.025); }
    hip(g, 0.02, 1.88, 0.44, 0.1, 0.56, '#9c4438'); g.disc(0.95, 0.09, 0.032, '#efe8d8');
  };
  DRAW['park-picnic'] = (g) => {
    const H = 0.5; lawn(g, 1.15, H);
    for (const k of [-1, 1]) g.line(0.42 + k * 0.2, H - 0.02, 0.42 - k * 0.06, 0.18, '#6f5138', 0.035); g.rect(0.12, 0.15, 0.62, 0.05, '#b4864a'); g.rect(0.12, 0.15, 0.62, 0.015, '#d9ad62'); g.rect(0.04, 0.32, 0.78, 0.04, TIMBER);
    g.rect(0.34, 0.07, 0.09, 0.08, '#c9453f'); g.disc(0.55, 0.11, 0.035, '#e9d58a'); g.rect(0.92, 0.17, 0.18, H - 0.2, '#2f5d46'); g.rect(0.9, 0.14, 0.22, 0.045, '#23463a'); g.rect(0.945, 0.2, 0.03, H - 0.26, '#4f7d62');
  };
  DRAW['park-memorial'] = (g) => {
    const H = 1.45; lawn(g, 0.8, H);
    g.rect(0.08, H - 0.1, 0.64, 0.07, '#a9a69c'); g.rect(0.14, H - 0.18, 0.52, 0.09, '#bdb9ae'); g.rect(0.22, 0.62, 0.36, H - 0.8, '#d3cfc2'); g.rect(0.22, 0.62, 0.08, H - 0.8, '#e6e2d6'); g.rect(0.18, 0.56, 0.44, 0.08, '#bdb9ae');
    for (let i = 0; i < 5; i++) g.rect(0.29, 0.74 + i * 0.065, 0.22, 0.012, '#8f8a7e'); g.disc(0.4, 1.1, 0.05, '#4f7d62');
    // a soldier at rest on top
    g.disc(0.4, 0.14, 0.045, '#8f9488'); g.poly([[0.33, 0.11], [0.47, 0.11], [0.45, 0.08], [0.35, 0.08]], '#7a7f74'); g.poly([[0.34, 0.19], [0.46, 0.19], [0.48, 0.4], [0.32, 0.4]], '#8f9488'); for (const x of [0.35, 0.415]) g.rect(x, 0.39, 0.045, 0.18, '#7a7f74'); g.line(0.49, 0.16, 0.47, 0.56, '#6a6f66', 0.022);
  };
  DRAW['park-garden'] = (g) => {
    // (as wide as the space it was put in: shrubs along it, as many as fit)
    const H = 0.32; const W = g.wide ?? 1.8; lawn(g, W, H); g.rect(0.04, H - 0.09, W - 0.08, 0.07, '#7a5a3e'); g.rect(0.02, H - 0.1, W - 0.04, 0.022, '#c9b89a');
    const n = Math.max(1, Math.round((W - 0.1) / 0.29)); const step = (W - 0.16) / n; const flowers = ['#e46a8a', '#f2c23a', '#f4f0e4', '#e4574a', '#8f7fd0', '#e0832f'];
    for (let i = 0; i < n; i++) shrub(g, 0.08 + step * (i + 0.5), H - 0.07, Math.min(0.1, step * 0.36) * (i % 2 ? 0.85 : 1), flowers[(i * 5) % flowers.length]);
  };

  // ---- small buildings ----
  lot('place-cornershop', (g) => { boards(g, 0.14, 0.52, 2.1, 1.43); boards(g, 2.2, 1.02, 0.86, 0.93); g.rect(0.14, 0.34, 2.1, 0.2, '#f3f1ec'); }, (g) => {
    const H = 1.95; hip(g, 2.06, 3.18, 1.06, 0.62, 0.34, IRON);
    // the parapet with its name, and the home beside and above
    g.rect(0.1, 0.3, 2.18, 0.05, '#efe8d8'); g.rect(0.42, 0.14, 1.54, 0.2, '#efe8d8'); g.rect(0.46, 0.17, 1.46, 0.15, '#2f5d46'); words(g, 'CORNER STORE', 1.19, 0.247, 0.1, '#f4ead0', 1.36, 800);
    casements(g, 0.42, 0.62, 0.5, 0.32, 2, 2); casements(g, 1.42, 0.62, 0.5, 0.32, 2, 6);
    g.rect(0.1, 1.06, 2.18, 0.3, shadow(0.34)); g.poly([[0.08, 1.04], [2.28, 1.04], [2.36, 1.17], [0.0, 1.17]], '#c9453f'); for (let x = 0.16; x < 2.2; x += 0.24) g.poly([[x, 1.04], [x + 0.12, 1.04], [x + 0.13, 1.17], [x - 0.005, 1.17]], '#f1ecdd'); g.rect(0.0, 1.17, 2.36, 0.035, '#8f2a26');
    for (const x of [0.06, 2.28]) g.rect(x, 1.2, 0.035, H - 1.22, '#e9e4d8');
    g.window(0.26, 1.34, 0.72, 0.42, { frame: '#2f5d46', across: 2, down: 0, seed: 3 }); door(g, 1.1, 1.92, 0.58, '#2f5d46'); g.window(1.48, 1.34, 0.62, 0.42, { frame: '#2f5d46', across: 1, down: 0, seed: 8 });
    for (const [i, c] of ['#e4574a', '#f2c23a', '#8fb4d0', '#e46a8a'].entries()) { g.disc(0.38 + i * 0.16, 1.68, 0.035, c); g.disc(1.6 + i * 0.13, 1.7, 0.03, c); }
    casements(g, 2.4, 1.3, 0.46, 0.34, 2, 5); lawn(g, 3.2, H); pickets(g, 2.4, 3.2, H, 0.2); g.rect(0.2, H - 0.2, 0.17, 0.17, '#f4efe2'); words(g, 'ICES', 0.285, H - 0.115, 0.055, '#c9453f', 0.15, 800);
  });
  lot('place-hall', (g) => { panels(g, 0.3, 0.84, 2.8, 1.16, 0.26); g.poly([[0.3, 0.84], [1.7, 0.2], [3.1, 0.84]], '#f2f1ed'); }, (g) => {
    const H = 2.0; stumps(g, 0.33, 3.07, 1.82, H, 6);
    gable(g, 0.12, 3.28, 0.86, 0.08, '#9c4438'); g.rect(1.62, 0.36, 0.16, 0.3, FRAME); g.rect(1.665, 0.4, 0.07, 0.22, '#3a3436'); g.rect(1.69, 0.0, 0.022, 0.14, '#8a6a4c'); g.rect(1.65, 0.035, 0.1, 0.022, '#8a6a4c');
    for (const x of [0.48, 1.0, 2.2, 2.72]) { g.window(x, 1.06, 0.2, 0.52, { across: 0, down: 2, seed: x }); g.poly([[x, 1.065], [x + 0.1, 0.93], [x + 0.2, 1.065]], FRAME); g.poly([[x + 0.035, 1.052], [x + 0.1, 0.964], [x + 0.165, 1.052]], g.paneFill('#38566a', 0.964, 0.09)); g.paneDone(); }
    door(g, 1.4, 1.82, 0.7, '#4e342a', false); door(g, 1.72, 1.82, 0.7, '#4e342a', false); g.poly([[1.24, 1.02], [2.16, 1.02], [2.22, 1.1], [1.18, 1.1]], '#efe8d8'); g.rect(1.24, 1.82, 0.92, 0.045, FRAME); for (let i = 0; i < 3; i++) g.rect(1.3 - i * 0.04, 1.865 + i * 0.045, 0.8 + i * 0.08, 0.03, '#c9c4b6');
    lawn(g, 3.4, H); pickets(g, 0.0, 1.1, H, 0.2); pickets(g, 2.3, 3.4, H, 0.2); g.rect(0.5, H - 0.42, 0.34, 0.22, '#efe8d8'); g.rect(0.53, H - 0.39, 0.28, 0.16, '#2f4666'); words(g, 'HALL', 0.67, H - 0.31, 0.07, '#f4ead0', 0.25, 800, SERIF); for (const x of [0.54, 0.78]) g.rect(x, H - 0.2, 0.025, 0.18, '#7a5a3e');
  });
  lot('place-servo', (g) => { panels(g, 1.9, 0.72, 2.6, 0.83, 0.52); g.rect(1.9, 0.56, 2.6, 0.18, '#f2f1ed'); }, (g) => {
    const H = 1.55; g.rect(1.86, 0.54, 2.68, 0.04, '#e9e4d8'); g.rect(2.06, 0.6, 2.3, 0.13, '#c9453f'); words(g, 'SERVICE · REPAIRS', 3.21, 0.667, 0.075, '#f4efe2', 2.1, 800);
    // the office's glass and two workshop doors
    g.window(2.02, 0.84, 0.66, 0.6, { frame: ALLOY, rim: 0.018, across: 1, down: 0, seed: 4 });
    for (const x of [2.86, 3.66]) { g.rect(x - 0.03, 0.82, 0.72, 0.73, '#8a8e96'); g.rect(x, 0.85, 0.66, 0.7, '#4a4e58'); for (let y = 0.9; y < 1.34; y += 0.075) g.rect(x, y, 0.66, 0.05, '#c9cdd0'); g.rect(x, 1.35, 0.66, 0.02, '#8a8e96'); }
    // the canopy over the pumps
    for (const x of [0.42, 1.62]) g.rect(x, 0.5, 0.055, H - 0.52, '#e9e4d8'); g.rect(0.12, 0.36, 1.9, 0.15, '#f4efe2'); g.rect(0.12, 0.45, 1.9, 0.045, '#c9453f'); g.rect(0.16, 0.51, 1.82, 0.05, shadow(0.3));
    for (const x of [0.72, 1.18]) { g.rect(x, 0.96, 0.2, H - 1.0, '#c9453f'); g.rect(x + 0.025, 1.0, 0.15, 0.14, '#f4efe2'); g.rect(x + 0.045, 1.03, 0.11, 0.035, INK); g.disc(x + 0.1, 0.92, 0.06, '#f4efe2'); g.disc(x + 0.1, 0.92, 0.03, '#f2c23a'); g.line(x + 0.2, 1.18, x + 0.25, 1.38, '#2a2c34', 0.016); }
    g.rect(0.55, H - 0.045, 1.0, 0.045, '#c9c4b6'); g.rect(0.1, 0.06, 0.04, 0.46, '#8a8e96'); g.rect(0.0, 0.02, 0.62, 0.22, '#f2c23a'); words(g, 'SUNRAY', 0.31, 0.135, 0.11, '#8f2a26', 0.55, 800);
  });
}

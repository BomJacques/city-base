// Stand-in art for the suburb: what gets added to a house (extension, carport, granny flat, shed, lean-to, verandah, water
// tank, trampoline, clothes hoist) and what a messy yard holds (bins, bags, weeds, an old couch, a fridge, a car on
// bricks, a rubbish heap, litter). Same rules as houses.js: flat cut-out shapes, sun from the upper left, units of
// blocks, y down, the ground along the bottom edge. Each is a picture of its own. When a house is messy (g.mess, 0 to
// 5) what is added to it is worn too. Made-up composites: no real house and no real brand.

import { unit } from "../core/random.js";

export function drawSuburb(DRAW, { shadow, FRAME, INK }) {
  const GRASS = '#86a766'; const LEAF = '#557f52'; const LEAF_B = '#6f9a5c'; const IRON = '#aeb6ba'; const TIMBER = '#9a6a42'; const CHAR = '#5a5c60';
  const grassLen = (g) => g.grass ?? [0, 0, 1, 2, 3, 3, 3, 3, 3, 3][g.mess ?? 0];
  /** The lawn along the foot of a piece: mown in stripes, short, long, or overgrown with weeds and seed heads. */
  const lawn = (g, w, h) => {
    const gr = grassLen(g); g.rect(0, h - 0.035, w, 0.035, gr >= 3 ? '#a39a5a' : GRASS);
    if (gr === 0 && !g.lit) for (let x = 0; x < w; x += 0.22) g.rect(x, h - 0.035, 0.11, 0.035, 'rgba(255,255,255,0.12)');
    for (let x = 0.05; x < w; x += 0.17) g.poly([[x, h - 0.035], [x + 0.02, h - 0.062 - gr * 0.01], [x + 0.04, h - 0.035]], LEAF_B);
    if (gr >= 1 && !g.lit) for (let x = 0.02; x < w; x += 0.075 - gr * 0.012) { const hh = 0.02 + gr * 0.03 * (0.5 + 0.5 * Math.sin(x * 53)); g.poly([[x, h - 0.03], [x + 0.012, h - 0.03 - hh], [x + 0.03, h - 0.03]], gr >= 3 && x % 0.3 < 0.15 ? '#b9ad62' : x % 0.2 < 0.1 ? '#7e9a4e' : '#9bb06a'); if (gr >= 3 && x % 0.45 < 0.075) g.disc(x + 0.012, h - 0.03 - hh, 0.01, '#e9e2b4'); }
  };
  // (what each add-on is made in, by its variant: walls, roof, and how many windows)
  const WALLS = [['#cfd8bd', '#aeb89a'], ['#e6dfc4', '#c6bfa4'], ['#d9c9b0', '#bba98f'], ['#c9d3d8', '#a9b5bb']];
  const ROOFS = [IRON, '#c0bdb4', '#8fa0a0', '#a8574a'];
  const made = (g) => { const v = g.variant ?? 0; return { wall: WALLS[v % 4], roof: ROOFS[Math.floor(v / 4) % 4], panes: 1 + (Math.floor(v / 16) % 3), post: ['#e9e4d8', '#6f8a74', '#c9453f', '#7a5a3e'][Math.floor(v / 64) % 4] }; };
  const boards = (g, x, y, w, h, base = '#d7dcc4', line = '#b9bfa4') => { g.rect(x, y, w, h, base); for (let at = y + 0.05; at < y + h - 0.005; at += 0.05) g.rect(x, at, w, 0.007, line); g.rect(x, y, 0.03, h, 'rgba(255,255,255,0.45)'); g.rect(x + w - 0.035, y, 0.035, h, 'rgba(24,28,56,0.12)'); };
  /** A shallow iron roof from (x0, y0) down to (x1, y1), with its ribs, and the shade under it. */
  const iron = (g, x0, y0, x1, y1, thick = 0.07, colour = IRON) => {
    g.poly([[x0, y0 + 0.02], [x1, y1 + 0.02], [x1, y1 + 0.02 + thick * 0.9], [x0, y0 + 0.02 + thick * 0.9]], shadow(0.3));
    g.poly([[x0, y0], [x1, y1], [x1, y1 + thick], [x0, y0 + thick]], colour);
    for (let x = x0 + 0.06; x < x1 - 0.02; x += 0.08) { const t = (x - x0) / (x1 - x0); g.line(x, y0 + (y1 - y0) * t, x, y0 + (y1 - y0) * t + thick, shadow(0.18), 0.008); }
    g.line(x0, y0 + 0.004, x1, y1 + 0.004, 'rgba(255,255,255,0.55)', 0.012);
  };
  const post = (g, x, top, base, colour = '#e9e4d8') => { g.rect(x, top, 0.05, base - top, colour); g.rect(x, top, 0.016, base - top, 'rgba(255,255,255,0.5)'); };
  const stumps = (g, x0, x1, top, base) => { g.rect(x0, top, x1 - x0, base - top, 'rgba(24,28,56,0.5)'); for (let x = x0; x < x1 - 0.05; x += 0.4) g.rect(x, top, 0.06, base - top, '#8a6a4c'); };
  /** Rust, grime and long grass at the foot, the messier the house. */
  const worn = (g, w, h, top = 0.2) => {
    const m = g.mess ?? 0; if (m < 3 || g.lit) return;
    g.fleck('grimeA', 10 * m, 0, top, w, h - top, 'rgba(70,52,30,0.2)', 0.03);
    for (let x = 0.03; x < w - 0.05; x += 0.1) { const hh = 0.04 + (Math.sin(x * 40) + 1) * 0.04 * (m - 2); g.poly([[x, h], [x + 0.02, h - hh], [x + 0.045, h]], m >= 4 ? '#a0a35a' : LEAF_B); }
    if (m >= 4) g.rect(0, h - 0.05, w, 0.012, 'rgba(60,40,20,0.3)');
    // (rust and holes in the roof, a tarp, then soot and a roof fallen in: the same steps as the house)
    if (m >= 5) { g.fleck('wornrust', 10, 0, top, w, 0.3, 'rgba(150,80,40,0.5)', 0.025); g.poly([[w * 0.3, top + 0.03], [w * 0.38, top], [w * 0.5, top + 0.05], [w * 0.4, top + 0.1]], 'rgba(30,24,24,0.7)'); }
    if (m >= 6) { g.poly([[w * 0.55, top + 0.1], [w * 0.62, top - 0.02], [w * 0.95, top + 0.02], [w * 0.98, top + 0.12]], '#3f6fb0'); const c = ['#e43f78', '#2fb6d8', '#f2c23a'][Math.floor(w * 10) % 3]; for (let k = 0; k < 4; k++) g.line(w * 0.2 + k * 0.03, top + 0.32 + (k % 2 ? 0.08 : 0), w * 0.2 + (k + 1) * 0.03, top + 0.32 + (k % 2 ? 0 : 0.08), c, 0.012); }
    if (m >= 8) g.poly([[w * 0.1, top + 0.05], [w * 0.5, top - 0.04], [w * 0.9, top + 0.1], [w * 0.6, top + 0.25]], '#120f0c');
  };
  const car = (g, x, base, w, colour) => {
    const h = w * 0.34; g.rect(x + 0.02, base - 0.03, w - 0.04, 0.03, shadow(0.32));
    g.poly([[x, base - 0.05], [x, base - h * 0.55], [x + w * 0.12, base - h * 0.62], [x + w * 0.26, base - h], [x + w * 0.7, base - h], [x + w * 0.86, base - h * 0.62], [x + w, base - h * 0.55], [x + w, base - 0.05]], colour);
    g.poly([[x + w * 0.3, base - h * 0.93], [x + w * 0.48, base - h * 0.93], [x + w * 0.48, base - h * 0.62], [x + w * 0.22, base - h * 0.62]], '#38566a'); g.poly([[x + w * 0.52, base - h * 0.93], [x + w * 0.68, base - h * 0.93], [x + w * 0.82, base - h * 0.62], [x + w * 0.52, base - h * 0.62]], '#38566a');
    for (const c of [0.22, 0.78]) { g.disc(x + w * c, base - 0.05, w * 0.085, '#23252b'); g.disc(x + w * c, base - 0.05, w * 0.04, '#aab0b4'); }
  };

  // ---- the yard of a house drawn with the Pen: lawn, a fence by its style (picket, wire or low brick) with a gate in the middle, and a garden ----
  DRAW['yard-lawn'] = (g) => { const W = g.wide ?? 4; const H = 0.16; g.rect(0, H - 0.1, W, 0.1, GRASS); for (let x = 0.05; x < W; x += 0.14) g.poly([[x, H - 0.1], [x + 0.02, H - 0.15], [x + 0.045, H - 0.1]], LEAF_B); for (let x = 0; x < W; x += 0.3) g.rect(x, H - 0.1, 0.15, 0.1, 'rgba(255,255,255,0.1)'); };
  DRAW['yard-fence'] = (g) => {
    const W = g.wide ?? 4; const H = 0.34; const style = g.variant ?? 0; const gate = [W / 2 - 0.36, W / 2 + 0.36]; const inGate = (x) => x > gate[0] && x < gate[1];
    if (style === 0) { for (let x = 0.02; x < W - 0.03; x += 0.075) if (!inGate(x)) g.poly([[x, H], [x, H - 0.22], [x + 0.018, H - 0.25], [x + 0.036, H - 0.22], [x + 0.036, H]], '#f1ecdd'); for (const y of [0.13, 0.27]) { g.rect(0, y, gate[0], 0.016, '#d8d0bc'); g.rect(gate[1], y, W - gate[1], 0.016, '#d8d0bc'); } }
    else if (style === 1) { for (let x = 0; x <= W; x += 0.4) if (!inGate(x)) g.rect(x, H - 0.26, 0.02, 0.26, '#d8d4c8'); for (const [a, b] of [[0, gate[0]], [gate[1], W]]) { g.line(a, H - 0.25, b, H - 0.25, '#d8d4c8', 0.014); for (let x = a; x < b - 0.07; x += 0.07) { g.line(x, H - 0.24, x + 0.07, H - 0.03, 'rgba(225,228,225,0.55)', 0.004); g.line(x + 0.07, H - 0.24, x, H - 0.03, 'rgba(225,228,225,0.55)', 0.004); } } }
    else { for (const [a, b] of [[0, gate[0]], [gate[1], W]]) { g.rect(a, H - 0.16, b - a, 0.16, '#a9604a'); g.rect(a, H - 0.18, b - a, 0.025, '#d9d2c0'); for (let y = H - 0.14; y < H; y += 0.05) g.line(a, y, b, y, 'rgba(0,0,0,0.18)', 0.005); } for (const x of [gate[0] - 0.05, gate[1]]) { g.rect(x, H - 0.24, 0.05, 0.24, '#b4705a'); g.rect(x - 0.01, H - 0.26, 0.07, 0.025, '#d9d2c0'); } }
    if (style !== 2) for (const x of [gate[0] - 0.03, gate[1] - 0.01]) g.rect(x, H - 0.3, 0.04, 0.3, '#e9e4d8');
  };
  DRAW['yard-garden'] = (g) => {
    const W = g.wide ?? 4; const H = 0.5; const flowers = ['#e46a8a', '#f2c23a', '#f4f0e4', '#e4574a', '#8f7fd0'];
    // a path from the gate to the door, a letterbox by the fence on the right, and shrubs left and right
    g.poly([[W / 2 - 0.2, H], [W / 2 + 0.2, H], [W / 2 + 0.12, H - 0.16], [W / 2 - 0.12, H - 0.16]], '#d9d4c6');
    for (const [x, r] of [[0.4, 0.13], [W - 0.5, 0.12], [W * 0.28, 0.09]]) { for (const [dx, dy, k] of [[-0.8, -0.55, 0.75], [0.1, -0.9, 1], [0.9, -0.55, 0.7], [0, -0.35, 0.9]]) g.disc(x + dx * r, H - 0.12 + dy * r, r * k, dx < 0 ? LEAF_B : LEAF); for (let i = 0; i < 4; i++) g.disc(x + (i - 1.5) * r * 0.5, H - 0.12 - r * (0.6 + (i % 2) * 0.5), r * 0.15, flowers[(i + Math.round(x * 10)) % 5]); }
    const lx = W * 0.72; g.rect(lx + 0.045, H - 0.3, 0.025, 0.3, '#7a5a3e'); g.rect(lx, H - 0.38, 0.115, 0.085, '#c9453f'); g.rect(lx, H - 0.38, 0.115, 0.02, 'rgba(24,28,56,0.25)');
  };

  // ---- an extension: a boxy room tacked on, in different boards from the house, under its own shallow roof ----
  DRAW['add-extension'] = (g) => {
    const W = 1.25; const H = 1.3; const base = H - 0.1;
    const v = made(g); stumps(g, 0.08, 1.2, base, H); boards(g, 0.05, 0.5, 1.15, base - 0.5, v.wall[0], v.wall[1]);
    iron(g, -0.02, 0.4, 1.27, 0.5, 0.075, v.roof);
    g.window(0.22, 0.68, 0.46, 0.3, { across: v.panes, down: 0, seed: 3 }); g.rect(0.2, 0.64, 0.5, 0.03, FRAME);
    g.rect(0.82, 0.58, 0.25, base - 0.58, '#7a5a3e'); g.rect(0.85, 0.62, 0.19, 0.4, '#8f6c4a'); g.disc(1.0, 0.95, 0.014, '#e0bd6c');
    g.rect(0.04, 0.5, 0.025, base - 0.5, '#8f9684'); g.rect(1.16, 0.5, 0.025, base - 0.5, '#8f9684'); g.rect(1.17, 0.5, 0.05, 0.62, '#b3b8bb');
    g.rect(0.55, 0.28, 0.4, 0.12, '#e9e4d8'); g.rect(0.6, 0.2, 0.1, 0.1, '#e9e4d8');
    lawn(g, W, H); worn(g, W, H);
  };
  // ---- a carport: iron roof on four posts, a car under it ----
  DRAW['add-carport'] = (g) => {
    const W = 1.5; const H = 1.0;
    g.rect(0.05, H - 0.05, 1.4, 0.05, '#c9c4b6'); g.rect(0.3, H - 0.05, 0.4, 0.02, 'rgba(60,50,40,0.35)');
    for (const x of [0.04, 1.42]) post(g, x, 0.3, H - 0.04, made(g).post); post(g, 0.7, 0.3, H - 0.04, 'rgba(233,228,216,0.0)');
    iron(g, -0.04, 0.26, 1.54, 0.34, 0.08, made(g).roof); g.rect(0.0, 0.38, W, 0.04, shadow(0.3));
    g.rect(0.02, 0.26, 1.46, 0.02, '#e9e4d8'); lawn(g, W, H); worn(g, W, H, 0.5);
  };
  // ---- a granny flat: a small separate unit on stumps, with a hood over the door and steps ----
  DRAW['add-granny'] = (g) => {
    const W = 1.9; const H = 1.3; const base = H - 0.2;
    const v = made(g); stumps(g, 0.1, 1.8, base, H); boards(g, 0.08, 0.42, 1.74, base - 0.42, v.wall[0], v.wall[1]);
    g.poly([[0.0, 0.42], [0.95, 0.12], [1.9, 0.42]], v.roof === IRON ? '#9a4a3c' : v.roof); for (let y = 0.2; y < 0.4; y += 0.06) g.line(0.1 + (y - 0.12) * 0.1, y, 1.8 - (y - 0.12) * 0.1, y, shadow(0.18), 0.008);
    g.rect(0.0, 0.405, 1.9, 0.03, '#efe8d8'); g.window(0.2, 0.62, 0.55, 0.34, { across: 2, down: 0, seed: 7 }); g.window(1.35, 0.62, 0.35, 0.34, { across: 1, down: 0, seed: 9 });
    g.rect(0.9, 0.55, 0.3, base - 0.55, FRAME); g.rect(0.93, 0.58, 0.24, base - 0.58, '#4f6f9a'); g.rect(0.98, 0.65, 0.14, 0.22, '#38566a'); g.disc(1.12, 0.95, 0.014, '#e0bd6c');
    g.poly([[0.85, 0.5], [1.25, 0.5], [1.3, 0.58], [0.8, 0.58]], '#c9453f'); for (let i = 0; i < 4; i++) g.rect(0.82 - i * 0.04, base + i * 0.045, 0.46 + i * 0.08, 0.03, '#a98a66');
    g.rect(1.52, 0.14, 0.1, 0.12, '#8a8e96'); g.rect(1.45, 0.3, 0.3, 0.07, '#9fa5a9'); g.rect(1.47, 0.32, 0.26, 0.03, '#6f757a');
    lawn(g, W, H); worn(g, W, H);
  };
  // ---- a shed: a Colorbond box with a roller door ----
  DRAW['add-shed'] = (g) => {
    const W = 0.95; const H = 0.85; const col = ['#6f8a74', '#8a9aa6', '#a58a6a', '#7a8a62'][(g.variant ?? 0) % 4];
    g.rect(0.05, 0.28, 0.85, H - 0.3, col); for (let x = 0.09; x < 0.9; x += 0.07) g.rect(x, 0.28, 0.012, H - 0.3, 'rgba(0,0,0,0.13)'); g.rect(0.05, 0.28, 0.04, H - 0.3, 'rgba(255,255,255,0.22)');
    g.poly([[0.0, 0.3], [0.475, 0.08], [0.95, 0.3]], '#cfd4d6'); g.poly([[0.475, 0.08], [0.95, 0.3], [0.7, 0.3]], shadow(0.16)); g.line(0.0, 0.3, 0.475, 0.08, '#f1ece0', 0.025);
    g.rect(0.18, 0.4, 0.58, H - 0.43, '#c9cdd0'); for (let y = 0.42; y < H - 0.04; y += 0.05) g.rect(0.18, y, 0.58, 0.028, '#dfe3e5'); g.rect(0.18, H - 0.07, 0.58, 0.035, '#8d969c');
    g.rect(0.08, 0.34, 0.07, 0.07, '#d9d2c0'); lawn(g, W, H); worn(g, W, H);
  };
  // ---- a lean-to: sheets of iron on timber posts against the side of the house, a bike and junk under it ----
  DRAW['add-leanto'] = (g) => {
    const W = 0.8; const H = 0.8;
    iron(g, 0.0, 0.18, 0.8, 0.32, 0.06, '#c0c6c8'); iron(g, 0.0, 0.24, 0.34, 0.3, 0.04, '#9aa2a6');
    g.rect(0.0, 0.2, 0.06, H - 0.22, '#7a5a3e'); g.rect(0.72, 0.3, 0.05, H - 0.32, '#7a5a3e'); g.rect(0.0, 0.2, 0.8, 0.03, '#6f5138');
    g.rect(0.06, 0.32, 0.66, H - 0.34, 'rgba(24,28,56,0.34)');
    g.disc(0.24, H - 0.12, 0.09, 'rgba(30,30,36,0)'); g.line(0.15, H - 0.04, 0.24, H - 0.2, '#c9453f', 0.018); g.line(0.24, H - 0.2, 0.34, H - 0.04, '#c9453f', 0.018);
    for (const x of [0.15, 0.34]) { g.disc(x, H - 0.08, 0.075, 'rgba(0,0,0,0)'); }
    g.rect(0.46, H - 0.3, 0.2, 0.28, '#8a6a4c'); g.rect(0.5, H - 0.4, 0.18, 0.12, '#a98a66'); g.rect(0.42, H - 0.2, 0.06, 0.18, '#4f6f9a');
    lawn(g, W, H); worn(g, W, H, 0.3);
  };
  // ---- a verandah: a shallow iron roof on posts, with a timber valance, across the whole front of the house ----
  DRAW['add-verandah'] = (g) => {
    const W = g.wide ?? 3; const H = 1.0;
    iron(g, -0.04, 0.06, W + 0.04, 0.18, 0.09, '#b6beb8'); g.rect(0.0, 0.3, W, 0.03, shadow(0.3));
    for (let x = 0.04; x < W - 0.04; x += 0.09) g.rect(x, 0.27, 0.012, 0.08, '#efe8d8');
    g.rect(0, 0.25, W, 0.025, '#efe8d8');
    const n = Math.max(2, Math.round(W / 0.85)); for (let i = 0; i <= n; i++) post(g, 0.02 + (i * (W - 0.1)) / n, 0.27, H - 0.03, '#efe8d8');
    g.rect(0, H - 0.07, W, 0.05, '#a98a66'); g.rect(0, H - 0.07, W, 0.015, '#c9a97a'); g.rect(0, 0.62, W, 0.02, '#efe8d8');
    for (let x = 0.08; x < W - 0.1; x += 0.07) g.rect(x, 0.64, 0.012, 0.28, 'rgba(239,232,216,0.9)');
    if (!g.lit && (g.mess ?? 0) >= 3) g.fleck('verandahgrime', 14, 0, 0.1, W, 0.8, 'rgba(70,52,30,0.22)', 0.03);
  };
  // ---- a water tank: round corrugated iron on a stand ----
  DRAW['add-tank'] = (g) => {
    const H = 0.62; g.rect(0.04, 0.4, 0.04, H - 0.4, '#7a5a3e'); g.rect(0.32, 0.4, 0.04, H - 0.4, '#7a5a3e'); g.rect(0.02, 0.36, 0.36, 0.04, '#6f5138');
    g.rect(0.0, 0.06, 0.4, 0.3, '#98a4a8'); for (let x = 0.02; x < 0.4; x += 0.045) g.rect(x, 0.06, 0.012, 0.3, 'rgba(0,0,0,0.12)'); g.rect(0.0, 0.06, 0.09, 0.3, 'rgba(255,255,255,0.3)'); g.rect(0.31, 0.06, 0.09, 0.3, shadow(0.2));
    g.poly([[0.0, 0.06], [0.2, 0.0], [0.4, 0.06]], '#7f8a8e'); g.line(0.36, 0.34, 0.36, H - 0.04, '#4f6f9a', 0.016); if ((g.mess ?? 0) >= 4 && !g.lit) g.fleck('tankrust', 14, 0, 0.08, 0.4, 0.3, 'rgba(150,80,40,0.55)', 0.025); lawn(g, 0.4, H);
  };
  // ---- a trampoline in its net ----
  DRAW['add-trampoline'] = (g) => {
    const H = 0.4; g.rect(0.04, 0.2, 0.75, 0.03, '#2a2c34'); for (const x of [0.06, 0.4, 0.74]) g.line(x, 0.22, x - 0.01, H - 0.03, '#8d969c', 0.02);
    for (const x of [0.05, 0.78]) g.line(x, 0.2, x, 0.0, '#2f5d46', 0.014); g.line(0.05, 0.0, 0.78, 0.0, '#2f5d46', 0.012);
    for (let x = 0.08; x < 0.78; x += 0.05) g.line(x, 0.0, x + 0.012, 0.2, 'rgba(47,93,70,0.45)', 0.004); lawn(g, 0.85, H);
  };
  // ---- a Hills hoist with the washing out ----
  DRAW['add-hoist'] = (g) => {
    const H = 0.8; const x = 0.4; g.rect(x - 0.012, 0.1, 0.024, H - 0.1, '#b7c0c4');
    for (const dx of [-0.36, 0.36]) { g.line(x, 0.14, x + dx, 0.06, '#b7c0c4', 0.018); g.line(x, 0.32, x + dx, 0.06, '#97a0a6', 0.008); }
    g.line(x - 0.36, 0.06, x + 0.36, 0.06, '#97a0a6', 0.006);
    for (const [dx, w, c] of [[-0.33, 0.1, '#f4f0e4'], [-0.2, 0.08, '#c9695a'], [-0.08, 0.1, '#8fb4d0'], [0.07, 0.12, '#e9d58a'], [0.22, 0.09, '#f4f0e4']]) g.rect(x + dx, 0.065, w, 0.2, c);
    lawn(g, 0.8, H);
  };

  // ---- where two parts of a house meet: a downpipe down the taller wall, and lead flashing over the lower roof ----
  // (variant: the taller part's height in tenths of a block times 20, plus the lower roof's height in tenths)
  DRAW['add-join'] = (g) => {
    const v = g.variant ?? 0; const tall = Math.floor(v / 20) / 10; const low = (v % 20) / 10; const H = 1.4; const top = H - Math.max(0.3, tall); const roof = H - Math.max(0.1, low);
    g.rect(0.045, top + 0.04, 0.03, H - top - 0.04, '#aab4b8'); g.rect(0.045, top + 0.04, 0.01, H - top - 0.04, 'rgba(255,255,255,0.45)'); g.rect(0.03, top + 0.02, 0.06, 0.04, '#8d969c');
    for (let y = top + 0.3; y < H - 0.1; y += 0.4) g.rect(0.035, y, 0.05, 0.015, '#6f777c');
    g.rect(0.03, H - 0.07, 0.06, 0.03, '#8d969c');
    g.poly([[0.0, roof + 0.05], [0.14, roof - 0.04], [0.14, roof + 0.01], [0.0, roof + 0.1]], '#8d969c'); g.line(0.0, roof + 0.05, 0.14, roof - 0.04, 'rgba(255,255,255,0.5)', 0.008);
    if (!g.lit && (g.mess ?? 0) >= 3) g.fleck('joinrust', 5, 0.03, top, 0.08, H - top, 'rgba(150,80,40,0.5)', 0.015);
  };
  // ---- the fence two houses share, seen end on along the boundary: palings that run back from the street, worn as the worse house ----
  DRAW['fence-shared'] = (g) => {
    const H = 0.62; const m = g.mess ?? 0;
    for (let i = 0; i < 3; i++) { const x = 0.01 + i * 0.035; const lean = m >= 4 && i === 1 ? 0.03 : 0; g.rect(x + lean, H - 0.5 + i * 0.03, 0.03, 0.5 - i * 0.03, '#efe9d8'); g.rect(x + lean, H - 0.5 + i * 0.03, 0.008, 0.5 - i * 0.03, '#ffffff'); }
    g.rect(0.0, H - 0.34, 0.12, 0.018, '#c9c3b0'); g.rect(0.0, H - 0.14, 0.12, 0.018, '#c9c3b0'); g.rect(0.04, H - 0.52, 0.045, 0.52, '#8a7a5a'); g.rect(0.04, H - 0.52, 0.045, 0.02, '#c9b89a');
    if (!g.lit && m >= 3) { g.fleck('fencegrime', 6, 0, H - 0.5, 0.12, 0.5, 'rgba(70,52,30,0.3)', 0.02); } if (m >= 4) g.rect(0.075, H - 0.2, 0.05, 0.2, 'rgba(255,255,255,0)');
    lawn(g, 0.12, H);
  };

  // ---- flower pots for the verge: terracotta, three together, and a half barrel; flowers of a colour each, by variant ----
  const FLOWERS = ['#e46a8a', '#f2c23a', '#f4f0e4', '#e4574a', '#8f7fd0', '#e0832f'];
  const pot = (g, x, base, w, h, c) => { g.poly([[x - w / 2, base - h], [x + w / 2, base - h], [x + w * 0.38, base], [x - w * 0.38, base]], '#b5603f'); g.rect(x - w * 0.56, base - h - 0.02, w * 1.12, 0.035, '#c9764f'); g.rect(x - w / 2, base - h, w * 0.12, h, 'rgba(255,255,255,0.14)'); g.rect(x - w * 0.5, base - h - 0.012, w, 0.03, '#3a2a1e'); };
  const bloom = (g, x, y, r, c, seed) => { for (let i = 0; i < 9; i++) { const a = unit('bl', seed, i) * Math.PI * 2; const d = Math.sqrt(unit('bd', seed, i)) * r; g.disc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * 0.3, i % 4 ? c : FLOWERS[(seed + i) % FLOWERS.length]); } g.disc(x, y + r * 0.2, r * 0.7, 'rgba(70,110,60,0.55)'); for (let i = 0; i < 5; i++) { const a = unit('bm', seed, i) * Math.PI * 2; const d = Math.sqrt(unit('bn', seed, i)) * r; g.disc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * 0.3, c); } };
  DRAW['pot-single'] = (g) => { const c = FLOWERS[(g.variant ?? 0) % 6]; const H = 0.36; g.rect(0.14, 0.12, 0.02, 0.1, '#4f7d52'); pot(g, 0.15, H, 0.2, 0.17, c); bloom(g, 0.15, 0.1, 0.12, c, g.variant ?? 0); };
  DRAW['pot-trio'] = (g) => { const v = g.variant ?? 0; const H = 0.34; for (const [i, [x, h, r]] of [[0.17, 0.14, 0.1], [0.46, 0.2, 0.13], [0.77, 0.12, 0.09]].entries()) { const c = FLOWERS[(v + i * 2) % 6]; pot(g, x, H, 0.2, h, c); bloom(g, x, H - h - 0.07, r, c, v + i); } };
  DRAW['pot-barrel'] = (g) => { const c = FLOWERS[(g.variant ?? 0) % 6]; const H = 0.3; g.rect(0.04, 0.12, 0.42, H - 0.12, '#8a6a42'); g.rect(0.04, 0.12, 0.42, 0.015, '#a98a66'); for (const y of [0.16, 0.26]) g.rect(0.035, y, 0.43, 0.014, '#4a4046'); for (let x = 0.08; x < 0.46; x += 0.07) g.rect(x, 0.13, 0.006, H - 0.14, 'rgba(0,0,0,0.18)'); bloom(g, 0.25, 0.06, 0.2, c, g.variant ?? 0); bloom(g, 0.14, 0.09, 0.1, FLOWERS[((g.variant ?? 0) + 3) % 6], (g.variant ?? 0) + 7); };
  // ---- small lights: a porch light by the door, fairy lights in swags along a verandah, a solar light on a stake ----
  DRAW['light-porch'] = (g) => { g.rect(0.04, 0.02, 0.025, 0.1, '#5a5c60'); g.rect(0.0, 0.02, 0.1, 0.03, '#5a5c60'); g.poly([[0.015, 0.05], [0.085, 0.05], [0.075, 0.13], [0.025, 0.13]], '#f4e2a0'); g.rect(0.02, 0.05, 0.015, 0.08, 'rgba(255,255,255,0.45)'); };
  DRAW['light-string'] = (g) => { const W = g.wide ?? 3; const n = Math.max(2, Math.round(W / 0.6)); const seg = W / n; for (let i = 0; i < n; i++) { const x0 = i * seg; g.c.strokeStyle = 'rgba(40,40,46,0.7)'; g.c.lineWidth = 0.006; g.c.beginPath(); g.c.moveTo(x0, 0.01); g.c.quadraticCurveTo(x0 + seg / 2, 0.2, x0 + seg, 0.01); g.c.stroke(); for (let k = 1; k < 6; k++) { const t = k / 6; const bx = x0 + seg * t; const by = 0.01 + 0.09 * 4 * t * (1 - t) * 1.05; g.disc(bx, by + 0.012, 0.014, ['#e4574a', '#f2c23a', '#8cd24a', '#4aa6e0', '#e46aa8'][(i * 5 + k) % 5]); } } };
  DRAW['light-stake'] = (g) => { g.rect(0.03, 0.08, 0.012, 0.12, '#4a4e54'); g.disc(0.035, 0.06, 0.03, '#f4f0d0'); g.disc(0.035, 0.06, 0.016, '#ffffff'); };

  // ======== what a messy yard holds ========
  DRAW['mess-bin'] = (g) => { const H = 0.34; g.rect(0.02, 0.08, 0.16, H - 0.1, '#2f5d46'); g.rect(0.0, 0.05, 0.2, 0.05, '#c9b53f'); g.rect(0.02, 0.08, 0.04, H - 0.1, 'rgba(255,255,255,0.22)'); g.disc(0.04, H - 0.02, 0.02, '#23252b'); g.disc(0.16, H - 0.02, 0.02, '#23252b'); g.rect(0.07, 0.15, 0.06, 0.03, 'rgba(255,255,255,0.4)'); };
  DRAW['mess-bags'] = (g) => {
    const H = 0.24; for (const [x, y, r, c] of [[0.1, H - 0.1, 0.1, '#1d2026'], [0.26, H - 0.09, 0.09, '#2a2d34'], [0.19, H - 0.17, 0.08, '#23252b'], [0.35, H - 0.07, 0.07, '#e9e4d8']]) { g.disc(x, y, r, c); g.disc(x - r * 0.3, y - r * 0.3, r * 0.3, 'rgba(255,255,255,0.14)'); g.rect(x - 0.015, y - r - 0.02, 0.03, 0.03, c); }
  };
  DRAW['mess-weeds'] = (g) => {
    const H = 0.34; for (let i = 0; i < 12; i++) { const x = 0.04 + i * 0.045; const hh = 0.14 + 0.18 * ((Math.sin(i * 7.3) + 1) / 2); g.poly([[x - 0.02, H], [x + 0.005 * (i % 3 - 1), H - hh], [x + 0.025, H]], i % 3 ? '#a0a35a' : '#7e9a4e'); }
    for (const x of [0.15, 0.36, 0.5]) g.disc(x, H - 0.3, 0.012, '#e9d58a');
  };
  DRAW['mess-junk'] = (g) => {
    const H = 0.42; g.rect(0.08, H - 0.2, 0.46, 0.2, '#7a3a3c'); g.rect(0.08, H - 0.32, 0.46, 0.14, '#8a4446'); g.rect(0.02, H - 0.26, 0.1, 0.26, '#6a2f31'); g.rect(0.5, H - 0.26, 0.1, 0.26, '#6a2f31'); g.rect(0.12, H - 0.2, 0.38, 0.03, 'rgba(0,0,0,0.2)'); g.fleck('couch', 8, 0.1, H - 0.3, 0.4, 0.28, 'rgba(230,210,190,0.35)', 0.02);
    g.poly([[0.6, H], [0.64, 0.02], [0.8, 0.0], [0.78, H]], '#d8d0b6'); g.fleck('mat', 10, 0.62, 0.04, 0.16, 0.36, 'rgba(100,80,40,0.35)', 0.03); g.line(0.7, 0.02, 0.7, H, 'rgba(0,0,0,0.15)', 0.006);
  };
  DRAW['mess-fridge'] = (g) => { const H = 0.56; g.rect(0.02, 0.02, 0.24, H - 0.02, '#e1e3df'); g.rect(0.02, 0.02, 0.05, H - 0.02, 'rgba(255,255,255,0.5)'); g.rect(0.02, 0.22, 0.24, 0.012, '#9aa0a2'); g.rect(0.22, 0.08, 0.02, 0.1, '#7d8486'); g.rect(0.22, 0.28, 0.02, 0.14, '#7d8486'); g.fleck('rust', 8, 0.02, 0.1, 0.24, 0.44, 'rgba(150,80,40,0.45)', 0.02); g.poly([[0.26, 0.24], [0.34, 0.3], [0.34, H], [0.26, H]], '#bfc3bf'); };
  DRAW['mess-car'] = (g) => {
    const H = 0.5; const w = 1.15; for (const x of [0.2, 0.78]) { g.rect(x, H - 0.1, 0.16, 0.1, '#a5574a'); g.rect(x, H - 0.1, 0.16, 0.02, '#c9b8a8'); g.rect(x + 0.04, H - 0.04, 0.08, 0.005, 'rgba(0,0,0,0.3)'); }
    const h = 0.34; const base = H - 0.1;
    g.poly([[0.02, base], [0.02, base - h * 0.55], [0.14, base - h * 0.62], [0.3, base - h], [0.8, base - h], [0.97, base - h * 0.62], [1.12, base - h * 0.55], [1.12, base]], '#6f8a8c');
    g.poly([[0.34, base - h * 0.93], [0.54, base - h * 0.93], [0.54, base - h * 0.62], [0.26, base - h * 0.62]], '#2a3c48'); g.poly([[0.58, base - h * 0.93], [0.78, base - h * 0.93], [0.92, base - h * 0.62], [0.58, base - h * 0.62]], '#2a3c48');
    g.fleck('carrust', 22, 0.02, base - h, w - 0.04, h, 'rgba(140,70,40,0.55)', 0.03); g.line(0.62, base - h * 0.62, 0.9, base - h * 0.2, 'rgba(0,0,0,0.3)', 0.006);
    g.poly([[0.06, base - h * 0.55], [0.34, base - h * 0.55], [0.3, base - h * 0.82], [0.1, base - h * 0.72]], '#5a7274');
  };
  DRAW['mess-heap'] = (g) => {
    const H = 0.36; g.poly([[0.0, H], [0.12, H - 0.18], [0.3, H - 0.3], [0.5, H - 0.34], [0.72, H - 0.24], [0.88, H - 0.12], [0.95, H]], '#2a2d34');
    for (const [x, y, w, h, c] of [[0.1, H - 0.2, 0.18, 0.1, '#d8d0b6'], [0.4, H - 0.4, 0.14, 0.14, '#c9a97a'], [0.62, H - 0.28, 0.2, 0.12, '#e9e4d8'], [0.25, H - 0.1, 0.2, 0.1, '#7a3a3c']]) { g.rect(x, y, w, h, c); g.rect(x, y, w, 0.014, 'rgba(255,255,255,0.3)'); }
    g.line(0.3, H - 0.1, 0.62, H - 0.45, TIMBER, 0.03); g.line(0.7, H - 0.12, 0.52, H - 0.42, '#6f5138', 0.025); g.disc(0.8, H - 0.08, 0.04, '#23252b'); g.fleck('heap', 14, 0.05, H - 0.3, 0.85, 0.28, 'rgba(200,190,160,0.5)', 0.02);
  };
  DRAW['mess-litter'] = (g) => { const H = 0.1; for (let i = 0; i < 9; i++) { const x = 0.03 + i * 0.075; g.rect(x, H - 0.02 - (i % 3) * 0.015, 0.04, 0.02, ['#e9e4d8', '#c9453f', '#b9bfa4', '#4f6f9a', '#d8d0b6'][i % 5]); } g.disc(0.3, H - 0.03, 0.02, '#b7c0c4'); g.disc(0.55, H - 0.025, 0.018, '#c9453f'); };
}

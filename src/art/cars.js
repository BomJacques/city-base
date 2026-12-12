// Stand-in art for the road vehicles: sedan, wagon, ute, van, taxi, police car, fire engine, bus, motorbike and the three work
// trucks. Same rules as standin.js (flat cut-out shapes, low sun from the upper left, units of blocks, y downwards, facing
// right), but drawn from curved outlines (SVG path text) with shading laid over each body, so that a car reads as a car:
// a roofline, a glasshouse with pillars and a reflection, wheel arches that frame the wheels, a sill, bumpers and lamps.
//
// Pieces marked tint (sedan, wagon, ute, van, bike) are drawn in light greys and coloured by the game, which multiplies the
// whole picture, so their lamps are drawn as dark housings here and the game lays the true-colour lenses ('car-lamp-head',
// 'car-lamp-tail') over them. Their wheels turn as 'wheel-spin' laid over the static wheel drawn here.
// Where each vehicle's wheels, driver and lamps are is listed in render/moving.js (WHEELS, SEATS, LAMPS).

const CHASSIS = '#1b1c23';

export function drawCars(DRAW, { words, shadow }) {
  // ---- tools ----
  const fill = (g, d, colour) => { g.c.fillStyle = colour; g.c.fill(new Path2D(d)); };
  const stroke = (g, d, colour, wide = 0.008, cap = 'round') => { const c = g.c; c.strokeStyle = colour; c.lineWidth = wide; c.lineCap = cap; c.lineJoin = 'round'; c.stroke(new Path2D(d)); c.lineCap = 'butt'; };
  /** Paints inside the outline d only. */
  const within = (g, d, paint) => { const c = g.c; c.save(); c.clip(new Path2D(d)); paint(); c.restore(); };
  const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  /** A static tyre and rim: the game lays a turning hub over the middle of it. */
  const wheel = (g, x, y, r = 0.135) => {
    g.disc(x, y, r, '#14151c'); g.disc(x, y, r * 0.86, '#242632'); g.disc(x, y, r * 0.6, '#c9d1d5'); g.disc(x, y, r * 0.5, '#8c959c');
    g.c.strokeStyle = 'rgba(255,255,255,0.16)'; g.c.lineWidth = r * 0.09; g.c.beginPath(); g.c.arc(x, y, r * 0.93, Math.PI * 1.05, Math.PI * 1.55); g.c.stroke();
    for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; g.disc(x + Math.cos(a) * r * 0.32, y + Math.sin(a) * r * 0.32, r * 0.05, '#4a525c'); }
    g.disc(x, y, r * 0.16, '#555d66');
  };
  /** The glass: dark above, paler below, a slanting reflection, and a rubber seal round it. (In the light picture it shines.) */
  const glass = (g, d, y0, y1, seal = '#15171f') => {
    const c = g.c; const back = g.paneFill(g.grad(0, y0, 0, y1, ['#1e2d42', '#35566c', '#7fa2a8']), y0, y1 - y0); c.fillStyle = back; c.fill(new Path2D(d)); g.paneDone();
    if (g.lit) return;
    stroke(g, d, seal, 0.013, 'butt');
  };
  /** A pane's reflection: two pale slanting bars across x0..x1 (the glass shape clips them). */
  const streaks = (g, d, x0, x1, y0, y1) => within(g, d, () => {
    const w = x1 - x0; const s = (a, b) => g.poly([[x0 + w * a, y0 - 0.02], [x0 + w * (a + b), y0 - 0.02], [x0 + w * (a + b) - (y1 - y0) * 0.5, y1 + 0.02], [x0 + w * a - (y1 - y0) * 0.5, y1 + 0.02]], 'rgba(220,238,236,0.2)');
    s(0.45, 0.16); s(0.7, 0.06);
  });
  const handle = (g, x, y, long = 0.07) => { g.rect(x, y + 0.007, long, 0.016, shadow(0.3)); g.rect(x, y, long, 0.015, '#f2f2f4'); g.rect(x, y, long, 0.004, '#ffffff'); };
  /** A door's shut line, with a pale edge beside it. */
  const seam = (g, d, a = 0.45) => { stroke(g, d, shadow(a), 0.008, 'butt'); g.c.save(); g.c.translate(0.007, 0); stroke(g, d, 'rgba(255,255,255,0.3)', 0.005, 'butt'); g.c.restore(); };
  const bumper = (g, d, y0, y1) => { fill(g, d, '#4b4d58'); within(g, d, () => { g.rect(0, y0, 3, 0.018, 'rgba(255,255,255,0.28)'); g.rect(0, y1 - 0.03, 3, 0.03, 'rgba(0,0,0,0.3)'); }); };

  /**
   * A car, side on. o: w, h, paint (the body colour: pale grey if the game is to colour it), body (the outline), sill (its lowest
   * edge), belt (the line the windows sit on), top (the roof), wheels [x...] and wy (their centre), arch, panes [outline...],
   * seams [outline...], handles [[x, y]...]. Returns where its parts are, for details to hang on.
   */
  const saloon = (g, o) => {
    const { w, h, paint, body, sill, belt, top, wheels, wy, panes, seams = [], handles = [], r = 0.135, arch = r + 0.033, shoulder = belt + 0.07 } = o;
    // under the car: a soft shadow, and the dark gap between the wheels
    g.rect(0.06, h - 0.032, w - 0.12, 0.032, shadow(0.22)); g.rect(0.14, h - 0.018, w - 0.28, 0.018, shadow(0.2));
    g.rect(0.12, sill - 0.04, w - 0.24, 0.075, CHASSIS);
    fill(g, body, paint);
    within(g, body, () => {
      g.rect(0, top, w, 0.06, g.grad(0, top, 0, top + 0.06, ['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']));
      g.rect(0, shoulder, w, sill - shoulder, g.grad(0, shoulder, 0, sill, ['rgba(24,28,56,0)', 'rgba(24,28,56,0.3)']));
      // the crease along the flank: a pale lip above a dark groove
      g.rect(0, shoulder - 0.004, w, 0.011, 'rgba(255,255,255,0.55)'); g.rect(0, shoulder + 0.007, w, 0.01, 'rgba(24,28,56,0.2)');
      // the sill panel
      g.rect(0, sill - 0.05, w, 0.05, 'rgba(18,20,40,0.42)'); g.rect(0, sill - 0.052, w, 0.007, 'rgba(255,255,255,0.28)');
      o.decorate?.(g); // (stripes and lettering that belong on the panel, under the wheel arches)
      // wheel arches: a dark well, and a pale flared lip
      for (const x of wheels) { g.disc(x, wy, arch, CHASSIS); g.disc(x, wy, arch - 0.012, '#0f1016'); g.c.strokeStyle = 'rgba(255,255,255,0.4)'; g.c.lineWidth = 0.012; g.c.beginPath(); g.c.arc(x, wy, arch + 0.01, Math.PI * 1.0, Math.PI * 2.0); g.c.stroke(); }
    });
    for (const x of wheels) wheel(g, x, wy, r);
    for (const d of seams) seam(g, d);
    for (const p of panes) glass(g, p, belt - 0.22, belt);
    for (const [x, y] of handles) handle(g, x, y);
    return o;
  };

  // ---- the sedan: a Commodore-style family car (the game colours it) ----
  const SEDAN = {
    w: 2, h: 0.72, sill: 0.625, belt: 0.335, top: 0.07, wheels: [0.4, 1.62], wy: 0.58,
    body: 'M0.07 0.625L0.04 0.6L0.03 0.47C0.03 0.41 0.06 0.38 0.12 0.372L0.47 0.357C0.545 0.28 0.575 0.15 0.68 0.095C0.72 0.075 0.78 0.07 0.84 0.07L1.12 0.07C1.2 0.07 1.27 0.1 1.33 0.15L1.55 0.357L1.86 0.395C1.94 0.405 1.985 0.425 1.99 0.47L1.99 0.58L1.965 0.625Z',
    panes: ['M0.585 0.335C0.615 0.245 0.65 0.16 0.71 0.125L0.985 0.12L0.985 0.335Z', 'M1.045 0.335L1.045 0.12L1.14 0.12C1.2 0.12 1.245 0.14 1.285 0.18L1.455 0.335Z'],
    seams: ['M0.63 0.37L0.62 0.585', 'M1.015 0.34L1.015 0.6', 'M1.43 0.36L1.4 0.585'], handles: [[0.9, 0.4], [1.29, 0.4]],
  };
  const sedanBody = (g, paint, o = {}) => {
    const s = { ...SEDAN, ...o, paint };
    saloon(g, s);
    streaks(g, s.panes[0], 0.58, 0.99, 0.12, 0.335); streaks(g, s.panes[1], 1.04, 1.46, 0.12, 0.335);
    // rear seat headrests behind the glass, and the pillar between the two windows
    within(g, s.panes[0], () => { g.c.fillStyle = 'rgba(10,14,26,0.5)'; g.c.fill(new Path2D(rr(0.84, 0.19, 0.075, 0.2, 0.03))); });
  };
  const lampHousings = (g, tail, head) => { fill(g, tail, '#3b3138'); fill(g, head, '#d8d8d4'); }; // (the game lays the true colours over these)
  const mirror = (g, x, y, paint) => { fill(g, `M${x} ${y + 0.03}L${x + 0.012} ${y + 0.002}Q${x + 0.05} ${y - 0.008} ${x + 0.062} ${y + 0.012}L${x + 0.06} ${y + 0.03}Z`, paint); g.rect(x + 0.02, y + 0.008, 0.038, 0.012, 'rgba(255,255,255,0.35)'); g.rect(x, y + 0.026, 0.062, 0.006, shadow(0.4)); };
  const aerial = (g, x, y) => stroke(g, `M${x} ${y}L${x - 0.05} ${y - 0.24}`, 'rgba(30,32,44,0.8)', 0.006, 'butt');

  /** The bumpers and the real lamps of a car that is not tinted (a tinted car has its lamps laid over it by the game). */
  const carEnds = (g) => {
    bumper(g, 'M0.1 0.53L0.03 0.53C0.013 0.53 0.01 0.6 0.022 0.628C0.028 0.652 0.05 0.655 0.08 0.655L0.17 0.655L0.17 0.6Z', 0.53, 0.655);
    bumper(g, 'M1.9 0.54L1.97 0.54C1.99 0.54 1.995 0.6 1.985 0.628C1.98 0.652 1.96 0.655 1.93 0.655L1.84 0.655L1.84 0.6Z', 0.54, 0.655);
    fill(g, 'M0.03 0.405L0.1 0.392L0.1 0.46L0.032 0.472Z', '#c8382f'); fill(g, 'M1.87 0.402L1.975 0.425L1.987 0.468L1.87 0.462Z', '#fff4cc'); g.rect(1.9, 0.432, 0.07, 0.012, '#f0a03c');
  };
  DRAW['car-sedan'] = (g) => {
    sedanBody(g, '#ececee');
    bumper(g, 'M0.1 0.53L0.03 0.53C0.013 0.53 0.01 0.6 0.022 0.628C0.028 0.652 0.05 0.655 0.08 0.655L0.17 0.655L0.17 0.6Z', 0.53, 0.655);
    bumper(g, 'M1.9 0.54L1.97 0.54C1.99 0.54 1.995 0.6 1.985 0.628C1.98 0.652 1.96 0.655 1.93 0.655L1.84 0.655L1.84 0.6Z', 0.54, 0.655);
    lampHousings(g, 'M0.03 0.405L0.1 0.392L0.1 0.46L0.032 0.472Z', 'M1.87 0.402L1.975 0.425L1.987 0.468L1.87 0.462Z');
    mirror(g, 1.46, 0.3, '#dcdce0'); aerial(g, 0.46, 0.365);
    g.rect(0.12, 0.485, 0.05, 0.02, 'rgba(24,28,56,0.35)'); // the fuel flap
    g.rect(0.28, 0.42, 1.45, 0.006, 'rgba(24,28,56,0.12)');
  };
  // the police car: white with a blue band of checks, a light bar on the roof and lettering on the door
  DRAW['car-police'] = (g) => {
    sedanBody(g, '#f4f6f6', { decorate: (g) => {
      g.rect(0, 0.46, 2, 0.065, '#2c5ea2'); g.rect(0, 0.46, 2, 0.012, '#6f9ee0'); for (let x = 0; x < 2; x += 0.1) g.rect(x, 0.525, 0.05, 0.026, '#f4f6f6');
    } });
    carEnds(g); mirror(g, 1.46, 0.3, '#e6e8e8');
    // the light bar and a roof aerial, the lettering and a badge on the door
    g.rect(0.85, 0.045, 0.34, 0.03, '#1d2028'); fill(g, 'M0.86 0.045C0.86 0.01 0.9 0.005 0.95 0.005L1.0 0.005L1.0 0.046Z', '#d9453c'); fill(g, 'M1.0 0.005L1.08 0.005C1.13 0.005 1.18 0.01 1.18 0.046L1.0 0.046Z', '#3f74dc');
    g.rect(0.88, 0.012, 0.07, 0.008, 'rgba(255,255,255,0.55)'); g.rect(1.04, 0.012, 0.07, 0.008, 'rgba(255,255,255,0.45)');
    words(g, 'POLICE', 1.22, 0.495, 0.046, '#ffffff', 0.3, 800);
    g.disc(0.78, 0.5, 0.026, '#f2d36a'); g.disc(0.78, 0.5, 0.017, '#2c5ea2');
    aerial(g, 0.46, 0.365);
  };

  // ---- the taxi: the same body, yellow, with a checked band and a roof sign (sign where the other-side picture expects it) ----
  DRAW['car-taxi'] = (g) => {
    g.c.save(); g.c.translate(0, 0.12);
    sedanBody(g, '#f4bd2b', { decorate: (g) => { for (let x = 0.12; x < 1.9; x += 0.06) for (const [i, y] of [[0, 0.452], [1, 0.472]]) if (((x / 0.06) | 0) % 2 === i) g.rect(x, y, 0.06, 0.02, '#1b1c22'); } });
    carEnds(g); mirror(g, 1.46, 0.3, '#f4bd2b'); aerial(g, 0.46, 0.365);
    g.c.restore();
    g.rect(0.9, 0.105, 0.22, 0.03, '#1b1c22'); g.rect(0.88, 0.02, 0.3, 0.1, '#1d1f28'); g.rect(0.892, 0.03, 0.276, 0.08, '#f7f1d8'); g.rect(0.892, 0.03, 0.276, 0.012, '#ffffff'); words(g, 'TAXI', 1.03, 0.072, 0.07, '#1d1f28', 0.25, 800);
  };

  // ---- the wagon: a Falcon-style station wagon, a long roof ending in a near-upright tailgate ----
  const WAGON = {
    w: 1.95, h: 0.76, sill: 0.665, belt: 0.36, top: 0.08, wheels: [0.4, 1.57], wy: 0.62,
    body: 'M0.07 0.665L0.04 0.64L0.03 0.45C0.03 0.41 0.05 0.385 0.1 0.38L0.125 0.375C0.14 0.25 0.155 0.13 0.2 0.1C0.22 0.087 0.26 0.08 0.3 0.08L1.17 0.08C1.25 0.08 1.32 0.11 1.37 0.16L1.5 0.385L1.8 0.415C1.88 0.425 1.925 0.445 1.93 0.49L1.93 0.6L1.905 0.665Z',
    panes: ['M0.18 0.352C0.19 0.27 0.205 0.17 0.235 0.13L0.51 0.125L0.51 0.352Z', 'M0.565 0.352L0.565 0.125L0.93 0.125L0.93 0.352Z', 'M0.985 0.352L0.985 0.125L1.2 0.125C1.26 0.125 1.3 0.145 1.33 0.185L1.43 0.352Z'],
    seams: ['M0.6 0.39L0.6 0.63', 'M0.96 0.36L0.96 0.64', 'M1.4 0.385L1.38 0.62', 'M0.15 0.4L0.135 0.6'], handles: [[0.8, 0.41], [1.2, 0.41]],
  };
  DRAW['car-wagon'] = (g) => {
    const s = { ...WAGON, paint: '#ececee' }; saloon(g, s);
    s.panes.forEach((p, i) => streaks(g, p, [0.18, 0.56, 0.98][i], [0.51, 0.93, 1.43][i], 0.125, 0.352));
    // roof rails
    g.rect(0.3, 0.062, 0.9, 0.014, '#7d7f8a'); g.rect(0.3, 0.062, 0.9, 0.004, 'rgba(255,255,255,0.6)'); for (const x of [0.34, 0.74, 1.14]) g.rect(x, 0.068, 0.022, 0.016, '#55575f');
    bumper(g, 'M0.1 0.55L0.03 0.55C0.013 0.55 0.01 0.62 0.022 0.65C0.028 0.675 0.05 0.68 0.08 0.68L0.17 0.68L0.17 0.62Z', 0.55, 0.68);
    bumper(g, 'M1.86 0.55L1.92 0.55C1.94 0.55 1.945 0.62 1.935 0.65C1.93 0.675 1.91 0.68 1.88 0.68L1.8 0.68L1.8 0.62Z', 0.55, 0.68);
    lampHousings(g, 'M0.03 0.4L0.085 0.395L0.085 0.52L0.034 0.53Z', 'M1.82 0.422L1.925 0.446L1.935 0.49L1.82 0.485Z');
    mirror(g, 1.4, 0.325, '#dcdce0');
  };

  // ---- the ute: a Falcon-style cab with a tray, and a tradie's ladder on a rack ----
  const UTE = {
    w: 2.05, h: 0.74, sill: 0.645, belt: 0.335, top: 0.09, wheels: [0.4, 1.67], wy: 0.6, shoulder: 0.4,
    body: 'M0.07 0.645L0.04 0.62L0.035 0.35L0.06 0.325L0.99 0.325L1.0 0.2C1.0 0.12 1.03 0.092 1.09 0.09L1.43 0.09C1.5 0.09 1.55 0.12 1.6 0.17L1.73 0.37L1.98 0.395C2.01 0.4 2.03 0.43 2.035 0.48L2.035 0.58L2.01 0.645Z',
    panes: ['M1.05 0.315L1.05 0.145C1.05 0.13 1.065 0.125 1.09 0.125L1.28 0.125L1.28 0.315Z', 'M1.33 0.315L1.33 0.125L1.42 0.125C1.47 0.125 1.5 0.145 1.53 0.18L1.63 0.315Z'],
    seams: ['M1.3 0.33L1.3 0.62', 'M1.7 0.37L1.7 0.6'], handles: [[1.2, 0.4]],
  };
  DRAW['car-ute'] = (g) => {
    const s = { ...UTE, paint: '#ececee' };
    // the ladder and its rack go behind the cab roof; draw the rack posts first
    saloon(g, s);
    streaks(g, s.panes[0], 1.05, 1.28, 0.125, 0.315); streaks(g, s.panes[1], 1.33, 1.63, 0.125, 0.315);
    // the tray: pressed ribs, a rail along its top, the tailgate and the headboard
    within(g, s.body, () => {
      g.rect(0.04, 0.325, 0.95, 0.018, 'rgba(255,255,255,0.45)'); g.rect(0.04, 0.343, 0.95, 0.008, 'rgba(24,28,56,0.3)');
      for (const y of [0.44, 0.5]) g.rect(0.075, y, 0.9, 0.007, 'rgba(24,28,56,0.2)');
      g.rect(0.075, 0.33, 0.014, 0.3, 'rgba(24,28,56,0.38)'); g.rect(0.99, 0.2, 0.012, 0.13, 'rgba(24,28,56,0.35)');
    });
    // the rack and the ladder
    for (const x of [0.17, 0.86]) { g.rect(x, 0.07, 0.022, 0.26, '#6f717c'); g.rect(x, 0.07, 0.007, 0.26, 'rgba(255,255,255,0.4)'); }
    for (const x of [1.1, 1.36]) { g.rect(x, 0.062, 0.02, 0.03, '#6f717c'); }
    g.rect(0.14, 0.04, 1.4, 0.014, '#aab2b6'); g.rect(0.14, 0.078, 1.4, 0.014, '#aab2b6'); g.rect(0.14, 0.04, 1.4, 0.004, 'rgba(255,255,255,0.7)');
    for (let x = 0.2; x < 1.5; x += 0.075) g.rect(x, 0.05, 0.012, 0.03, '#c6ced2');
    g.rect(0.14, 0.092, 1.4, 0.006, shadow(0.25));
    bumper(g, 'M0.1 0.53L0.03 0.53C0.013 0.53 0.01 0.6 0.022 0.628C0.028 0.652 0.05 0.655 0.08 0.655L0.17 0.655L0.17 0.6Z', 0.53, 0.655);
    bumper(g, 'M1.95 0.54L2.02 0.54C2.04 0.54 2.045 0.6 2.035 0.628C2.03 0.652 2.01 0.655 1.98 0.655L1.89 0.655L1.89 0.6Z', 0.54, 0.655);
    lampHousings(g, 'M0.035 0.38L0.1 0.372L0.1 0.43L0.036 0.44Z', 'M1.92 0.402L2.025 0.425L2.037 0.468L1.92 0.462Z');
    mirror(g, 1.64, 0.295, '#dcdce0');
  };

  // ---- the van: a HiAce-style cab-over van with a sliding door and a roof rack ----
  const VAN = {
    w: 2.1, h: 0.98, sill: 0.8, belt: 0.43, top: 0.045, wheels: [0.42, 1.68], wy: 0.84, shoulder: 0.5, arch: 0.17,
    body: 'M0.08 0.8L0.05 0.78L0.05 0.12C0.05 0.07 0.08 0.045 0.13 0.045L1.55 0.045C1.62 0.045 1.68 0.07 1.72 0.11L1.9 0.44C1.92 0.47 1.95 0.48 1.98 0.49L2.05 0.51C2.08 0.52 2.09 0.54 2.09 0.58L2.09 0.74L2.065 0.8Z',
    panes: ['M1.4 0.41L1.4 0.13L1.57 0.13C1.61 0.13 1.64 0.15 1.66 0.18L1.8 0.41Z', 'M0.82 0.4L0.82 0.14L1.26 0.14L1.26 0.4Z'],
    seams: ['M0.62 0.1L0.62 0.78', 'M1.32 0.1L1.32 0.78', 'M0.15 0.1L0.15 0.7'], handles: [[1.2, 0.5], [1.66, 0.5]],
  };
  DRAW['car-van'] = (g) => {
    const s = { ...VAN, paint: '#ececee' };
    // roof rack and its load first
    saloon(g, s);
    streaks(g, s.panes[0], 1.4, 1.8, 0.13, 0.41); streaks(g, s.panes[1], 0.82, 1.26, 0.14, 0.4);
    // the sliding door's rail and its edge
    g.rect(0.6, 0.095, 0.74, 0.012, 'rgba(24,28,56,0.35)'); g.rect(0.6, 0.78, 0.74, 0.01, 'rgba(24,28,56,0.3)');
    within(g, s.body, () => { g.rect(0.05, 0.56, 2.1, 0.01, 'rgba(24,28,56,0.18)'); });
    // the rack, with pipes lashed on it
    for (const x of [0.25, 0.8, 1.35]) { g.rect(x, 0.015, 0.02, 0.04, '#6f717c'); }
    g.rect(0.2, 0.01, 1.28, 0.014, '#8a8d98'); g.rect(0.2, 0.01, 1.28, 0.004, 'rgba(255,255,255,0.55)');
    bumper(g, 'M0.1 0.68L0.03 0.68C0.013 0.68 0.01 0.76 0.022 0.79C0.028 0.815 0.05 0.82 0.08 0.82L0.17 0.82L0.17 0.76Z', 0.68, 0.82);
    bumper(g, 'M1.99 0.66L2.07 0.66C2.09 0.66 2.095 0.76 2.085 0.79C2.08 0.815 2.06 0.82 2.03 0.82L1.94 0.82L1.94 0.76Z', 0.66, 0.82);
    lampHousings(g, 'M0.052 0.5L0.112 0.5L0.112 0.7L0.052 0.7Z', 'M1.99 0.5L2.075 0.52L2.088 0.58L2.0 0.575Z');
    mirror(g, 1.74, 0.36, '#cdced4'); g.rect(1.95, 0.6, 0.12, 0.05, '#4b4d58');
  };

  /** A painted panel, shaded: a pale top edge and a darker lower half. */
  const panel = (g, d, paint, y0, y1) => { fill(g, d, paint); within(g, d, () => { g.rect(0, y0, 9, 0.05, g.grad(0, y0, 0, y0 + 0.05, ['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)'])); g.rect(0, (y0 + y1) / 2, 9, (y1 - y0) / 2, g.grad(0, (y0 + y1) / 2, 0, y1, ['rgba(24,28,56,0)', 'rgba(24,28,56,0.3)'])); }); };

  // ---- the Brisbane city bus: white, with slanting blue and orange stripes, doors at the front (the game opens them) ----
  DRAW['car-bus'] = (g) => {
    const body = 'M0.04 1.22L0.04 0.17C0.04 0.1 0.08 0.06 0.15 0.06L3.78 0.06C3.9 0.06 3.965 0.12 3.97 0.22L3.975 0.56L3.975 1.22Z';
    g.rect(0.1, 1.372, 3.8, 0.028, shadow(0.26)); g.rect(0.3, 1.385, 3.4, 0.015, shadow(0.2));
    g.rect(0.12, 1.1, 3.76, 0.14, CHASSIS);
    panel(g, body, '#f3f0e7', 0.06, 1.2);
    within(g, body, () => {
      // slanting stripes, as the council's buses had
      for (const [x, w, f] of [[0.62, 0.34, '#2f5f9a'], [1.02, 0.16, '#e0832f'], [1.24, 0.07, '#2f5f9a']]) g.poly([[x, 1.25], [x + 0.46, 0.74], [x + 0.46 + w, 0.74], [x + w, 1.25]], f);
      g.rect(0, 1.03, 4, 0.03, '#2f5f9a'); g.rect(0, 1.06, 4, 0.012, 'rgba(255,255,255,0.5)');
      g.rect(0, 1.12, 4, 0.1, '#8d909c'); g.rect(0, 1.12, 4, 0.01, 'rgba(255,255,255,0.4)');
      g.rect(0, 0.06, 4, 0.05, g.grad(0, 0.06, 0, 0.11, ['rgba(255,255,255,0.7)', 'rgba(255,255,255,0)']));
      g.rect(0, 0.72, 4, 0.5, g.grad(0, 0.72, 0, 1.22, ['rgba(24,28,56,0)', 'rgba(24,28,56,0.16)']));
      // the rear engine louvres and the wheel arches
      for (let y = 0.8; y < 1.02; y += 0.045) g.rect(0.1, y, 0.4, 0.02, 'rgba(30,32,48,0.55)');
      for (const x of [0.68, 3.12]) { g.disc(x, 1.2, 0.235, CHASSIS); g.disc(x, 1.2, 0.222, '#0f1016'); g.c.strokeStyle = 'rgba(255,255,255,0.5)'; g.c.lineWidth = 0.014; g.c.beginPath(); g.c.arc(x, 1.2, 0.244, Math.PI, Math.PI * 2); g.c.stroke(); }
    });
    // the window band, the glass of each pane lit from within at night
    g.rect(0.14, 0.3, 2.86, 0.43, '#1d2330');
    for (let x = 0.2; x < 2.95; x += 0.4) { glass(g, `M${x} 0.33L${x + 0.34} 0.33L${x + 0.34} 0.68L${x} 0.68Z`, 0.33, 0.68, '#1d2330'); streaks(g, `M${x} 0.33L${x + 0.34} 0.33L${x + 0.34} 0.68L${x} 0.68Z`, x, x + 0.34, 0.33, 0.68); g.rect(x, 0.33, 0.34, 0.03, 'rgba(0,0,0,0.25)'); g.rect(x + 0.22, 0.3, 0.1, 0.02, 'rgba(255,255,255,0.15)'); }
    // the doors: two glass leaves in a dark frame, a step beneath
    g.rect(3.0, 0.3, 0.64, 0.85, '#1d2330'); g.rect(3.0, 1.1, 0.64, 0.05, '#2b2d38'); g.rect(3.0, 1.095, 0.64, 0.012, '#d9d4c8');
    for (const x of [3.04, 3.32]) { glass(g, `M${x} 0.32L${x + 0.28} 0.32L${x + 0.28} 1.08L${x} 1.08Z`, 0.32, 1.08, '#1d2330'); streaks(g, `M${x} 0.32L${x + 0.28} 0.32L${x + 0.28} 1.08L${x} 1.08Z`, x, x + 0.28, 0.32, 1.08); }
    g.rect(3.315, 0.32, 0.012, 0.76, '#aab6bc'); g.rect(3.04, 0.7, 0.56, 0.015, 'rgba(255,255,255,0.25)');
    // the driver's window and the windscreen
    glass(g, 'M3.68 0.3L3.9 0.3L3.935 0.7L3.68 0.7Z', 0.3, 0.7, '#1d2330'); streaks(g, 'M3.68 0.3L3.9 0.3L3.935 0.7L3.68 0.7Z', 3.68, 3.93, 0.3, 0.7);
    // destination blind (the other-side picture puts the same board on its own side)
    g.rect(2.9, 0.1, 0.9, 0.17, '#15171e'); g.rect(2.9, 0.1, 0.9, 0.012, 'rgba(255,255,255,0.18)'); words(g, '412 CITY', 3.35, 0.19, 0.11, '#f4d66a', 0.82, 800);
    // front: lamps, bumper, indicators and the mirror arm; rear: lamps and bumper
    g.rect(3.9, 0.92, 0.07, 0.1, '#fff4cc'); g.rect(3.9, 0.92, 0.07, 0.02, '#ffffff'); g.rect(3.92, 0.88, 0.05, 0.03, '#f0a03c'); g.rect(3.86, 1.1, 0.12, 0.13, '#33353f'); g.rect(3.86, 1.1, 0.12, 0.015, 'rgba(255,255,255,0.25)');
    g.rect(0.04, 0.84, 0.05, 0.2, '#c8382f'); g.rect(0.04, 0.84, 0.05, 0.03, '#ff7a66'); g.rect(0.04, 1.1, 0.13, 0.13, '#33353f');
    g.rect(3.945, 0.3, 0.03, 0.14, '#2a2c36');
    for (const x of [0.68, 3.12]) wheel(g, x, 1.2, 0.18);
  };

  // ---- the motorbike: a commuter bike with a coloured tank and a rider's seat (the game seats the rider at x 0.31) ----
  DRAW['car-bike'] = (g) => {
    g.rect(0.08, 0.57, 0.74, 0.03, shadow(0.25));
    // swing arm, engine, exhaust
    stroke(g, 'M0.18 0.45L0.38 0.4', '#3a3e48', 0.04); fill(g, 'M0.33 0.3L0.56 0.31L0.58 0.46L0.4 0.48L0.32 0.42Z', '#3d414c'); for (let x = 0.36; x < 0.55; x += 0.035) g.rect(x, 0.33, 0.014, 0.12, 'rgba(255,255,255,0.18)');
    g.rect(0.4, 0.36, 0.12, 0.05, '#6c727c'); fill(g, 'M0.14 0.47L0.52 0.485L0.54 0.5L0.14 0.495Z', '#c6ced2'); fill(g, 'M0.1 0.44L0.34 0.46L0.34 0.5L0.1 0.5Z', '#a9b1b6'); g.rect(0.1, 0.44, 0.24, 0.012, 'rgba(255,255,255,0.5)');
    // the front: raked forks, the mudguard, the lamp and handlebars
    stroke(g, 'M0.72 0.45L0.62 0.18', '#9aa3aa', 0.042); stroke(g, 'M0.72 0.45L0.62 0.18', 'rgba(255,255,255,0.35)', 0.012);
    fill(g, 'M0.58 0.3C0.64 0.3 0.72 0.31 0.78 0.34L0.78 0.37C0.7 0.34 0.64 0.33 0.58 0.33Z', '#e9e9ec');
    stroke(g, 'M0.58 0.14L0.68 0.17', '#1d1f26', 0.03); g.disc(0.665, 0.235, 0.04, '#d9d6c8'); g.disc(0.675, 0.235, 0.026, '#fff4cc'); g.disc(0.64, 0.245, 0.04, '#3b3f4a');
    // fuel tank, seat and tail
    fill(g, 'M0.32 0.27C0.34 0.2 0.46 0.17 0.56 0.2C0.62 0.22 0.64 0.27 0.6 0.31L0.36 0.33Z', '#ececee'); fill(g, 'M0.36 0.22C0.42 0.19 0.5 0.19 0.56 0.21L0.4 0.25Z', 'rgba(255,255,255,0.6)'); g.rect(0.36, 0.31, 0.24, 0.02, 'rgba(24,28,56,0.35)');
    fill(g, 'M0.12 0.27C0.2 0.25 0.32 0.25 0.38 0.27L0.38 0.31L0.18 0.315C0.14 0.315 0.11 0.3 0.12 0.27Z', '#20232c'); fill(g, 'M0.1 0.25L0.2 0.24L0.2 0.28L0.1 0.28Z', '#e9e9ec'); g.rect(0.09, 0.25, 0.03, 0.03, '#7a2a2a');
    g.rect(0.3, 0.32, 0.03, 0.12, '#4a525c');
    wheel(g, 0.18, 0.45, 0.125); wheel(g, 0.72, 0.45, 0.125);
  };

  // ---- the work trucks: a cab with a door, windscreen, lamps and steps, a chassis with a tank and mudflaps ----
  const TYRE = 0.15;
  const tyre = (g, x, y) => { g.disc(x, y, TYRE, '#14151c'); g.disc(x, y, TYRE * 0.84, '#262833'); g.disc(x, y, TYRE * 0.62, '#9aa3aa'); g.disc(x, y, TYRE * 0.5, '#6f7882'); g.c.strokeStyle = 'rgba(255,255,255,0.14)'; g.c.lineWidth = 0.012; g.c.beginPath(); g.c.arc(x, y, TYRE * 0.92, Math.PI * 1.05, Math.PI * 1.55); g.c.stroke(); };
  /** A cab-over cab whose rear edge is at x, standing on a chassis at floor. Faces right. */
  const truckCab = (g, x, f, paint, dark) => {
    const d = `M${x} ${f - 0.02}L${x} ${f - 0.7}C${x} ${f - 0.74} ${x + 0.03} ${f - 0.76} ${x + 0.07} ${f - 0.76}L${x + 0.45} ${f - 0.76}C${x + 0.5} ${f - 0.76} ${x + 0.54} ${f - 0.74} ${x + 0.57} ${f - 0.7}L${x + 0.67} ${f - 0.4}L${x + 0.67} ${f - 0.02}Z`;
    panel(g, d, paint, f - 0.76, f - 0.02);
    within(g, d, () => { g.rect(x, f - 0.19, 0.7, 0.19, dark); g.rect(x, f - 0.2, 0.7, 0.012, 'rgba(255,255,255,0.3)'); g.rect(x + 0.6, f - 0.62, 0.1, 0.3, 'rgba(24,28,56,0.14)'); g.disc(x + 0.28, f + 0.08, 0.2, CHASSIS); g.disc(x + 0.28, f + 0.08, 0.185, '#0f1016'); });
    const win = `M${x + 0.1} ${f - 0.4}L${x + 0.1} ${f - 0.68}L${x + 0.42} ${f - 0.68}C${x + 0.46} ${f - 0.68} ${x + 0.49} ${f - 0.66} ${x + 0.51} ${f - 0.62}L${x + 0.6} ${f - 0.4}Z`;
    glass(g, win, f - 0.68, f - 0.4); streaks(g, win, x + 0.1, x + 0.6, f - 0.68, f - 0.4);
    seam(g, `M${x + 0.08} ${f - 0.74}L${x + 0.08} ${f - 0.2}`); seam(g, `M${x + 0.6} ${f - 0.6}L${x + 0.6} ${f - 0.22}`);
    handle(g, x + 0.45, f - 0.36, 0.06); g.rect(x + 0.64, f - 0.34, 0.035, 0.08, '#fff4cc'); g.rect(x + 0.64, f - 0.25, 0.035, 0.03, '#f0a03c');
    g.rect(x + 0.64, f - 0.18, 0.06, 0.09, '#4b4d58'); g.rect(x + 0.56, f - 0.03, 0.13, 0.05, '#33353f'); g.rect(x + 0.56, f - 0.03, 0.13, 0.006, 'rgba(255,255,255,0.3)'); g.rect(x + 0.0, f - 0.03, 0.06, 0.05, '#33353f');
    g.rect(x + 0.26, f - 0.8, 0.14, 0.04, '#f0a03c'); g.rect(x + 0.26, f - 0.8, 0.14, 0.01, 'rgba(255,255,255,0.5)'); // beacon
    g.rect(x + 0.62, f - 0.58, 0.07, 0.1, '#2a2c36');
  };
  /** The chassis rails, a fuel tank, mudflaps and rear lamps, with a mudguard over each axle. */
  const truckBase = (g, x0, x1, f, axles, tank = true) => {
    g.rect(x0 + 0.06, f + 0.088, x1 - x0 - 0.1, 0.03, shadow(0.2));
    g.rect(x0, f - 0.04, x1 - x0, 0.1, '#262830'); g.rect(x0, f - 0.04, x1 - x0, 0.012, 'rgba(255,255,255,0.18)');
    if (tank) { g.rect(1.2, f + 0.02, 0.42, 0.11, '#6a7076'); g.rect(1.2, f + 0.02, 0.42, 0.03, 'rgba(255,255,255,0.3)'); g.rect(1.2, f + 0.1, 0.42, 0.03, 'rgba(24,28,56,0.3)'); }
    for (const a of axles) { tyre(g, a, f + 0.08); }
    for (const a of axles) { stroke(g, `M${a - 0.2} ${f + 0.06}C${a - 0.2} ${f - 0.17} ${a + 0.2} ${f - 0.17} ${a + 0.2} ${f + 0.06}`, '#2a2c36', 0.03, 'butt'); }
    g.rect(x0 - 0.01, f - 0.06, 0.05, 0.18, '#c8382f'); g.rect(x0 - 0.01, f - 0.06, 0.05, 0.03, '#ff7a66'); g.rect(x0 + 0.04, f + 0.03, 0.22, 0.05, '#2a2c36');
  };
  const deck = (g, x0, x1, f, col) => { g.rect(x0, f - 0.15, x1 - x0, 0.12, col); g.rect(x0, f - 0.15, x1 - x0, 0.025, 'rgba(255,255,255,0.35)'); g.rect(x0, f - 0.05, x1 - x0, 0.025, 'rgba(24,28,56,0.3)'); };

  DRAW['truck-flatbed'] = (g) => {
    const f = 0.74; truckCab(g, 1.74, f, '#e8e4d8', '#8f8a7e'); truckBase(g, 0.04, 2.36, f, [0.36, 0.76, 2.02]);
    // (the wheel centres are at f: the game lays turning hubs at 0.14 above the ground)
    deck(g, 0.04, 1.72, f, '#b9893f');
    for (let i = 0; i < 4; i++) { g.rect(0.14, f - 0.2 - i * 0.052, 1.02, 0.048, i % 2 ? '#d1a263' : '#bb8d4e'); g.rect(0.14, f - 0.2 - i * 0.052, 1.02, 0.01, 'rgba(255,255,255,0.25)'); g.rect(1.12, f - 0.2 - i * 0.052, 0.04, 0.048, '#8a6236'); }
    for (const y of [0.2, 0.27, 0.34]) { g.rect(1.22, f - y - 0.028, 0.48, 0.05, '#aeb6bb'); g.rect(1.22, f - y - 0.028, 0.48, 0.012, 'rgba(255,255,255,0.5)'); g.rect(1.22, f - y + 0.014, 0.48, 0.008, 'rgba(24,28,56,0.3)'); }
    for (const x of [0.42, 0.9]) { g.rect(x, f - 0.42, 0.03, 0.31, '#2f6a45'); g.rect(x, f - 0.42, 0.012, 0.31, 'rgba(255,255,255,0.3)'); }
    g.rect(1.7, f - 0.58, 0.06, 0.52, '#5a5e68'); g.rect(1.7, f - 0.58, 0.02, 0.52, 'rgba(255,255,255,0.25)'); // the headboard
  };
  DRAW['truck-tipper'] = (g) => {
    const f = 0.78; truckCab(g, 1.66, f, '#e8892e', '#9a5420'); truckBase(g, 0.04, 2.26, f, [0.36, 0.76, 1.92]);
    // the tub, tipped a little by its ram, with the gravel heaped in it
    oval2(g, 0.8, f - 0.52, 0.72, 0.2, '#9d8c6c'); oval2(g, 0.6, f - 0.58, 0.3, 0.12, '#b8a688'); for (const [x, y] of [[0.4, 0.6], [0.7, 0.67], [1.05, 0.6], [1.25, 0.53], [0.9, 0.56]]) g.disc(x, f - y, 0.028, '#6f624a');
    const tub = `M0.06 ${f - 0.52}L1.58 ${f - 0.52}L1.52 ${f - 0.08}L0.14 ${f - 0.08}Z`;
    panel(g, tub, '#dd7a2a', f - 0.52, f - 0.08);
    within(g, tub, () => { g.rect(0, f - 0.54, 3, 0.06, '#f4a255'); for (const x of [0.42, 0.82, 1.22]) { g.rect(x, f - 0.47, 0.04, 0.4, 'rgba(24,28,56,0.28)'); g.rect(x + 0.04, f - 0.47, 0.012, 0.4, 'rgba(255,255,255,0.3)'); } g.rect(0, f - 0.14, 3, 0.07, 'rgba(24,28,56,0.3)'); });
    stroke(g, `M1.2 ${f - 0.04}L1.46 ${f - 0.34}`, '#9aa3aa', 0.035); g.rect(1.58, f - 0.64, 0.05, 0.6, '#5a5e68'); g.rect(0.04, f - 0.12, 0.05, 0.12, '#f0a03c');
  };
  DRAW['truck-mixer'] = (g) => {
    const f = 0.98; truckCab(g, 1.74, f, '#d9453f', '#8f2a26'); truckBase(g, 0.04, 2.36, f, [0.36, 0.76, 2.02]);
    // the drum, tipped up at the back, with its red spiral, and the chute and ladder
    const drum = `M0.22 ${f - 0.64}L0.5 ${f - 0.88}C0.7 ${f - 0.92} 0.95 ${f - 0.88} 1.05 ${f - 0.84}L1.5 ${f - 0.52}L1.52 ${f - 0.3}L1.1 ${f - 0.1}L0.5 ${f - 0.16}L0.2 ${f - 0.4}Z`;
    panel(g, drum, '#ebe7de', f - 0.9, f - 0.1);
    within(g, drum, () => {
      for (const [a, b] of [[0.42, 0.62], [0.74, 0.98], [1.08, 1.3]]) g.poly([[a, f - 0.9 + (a - 0.42) * 0.12], [a + 0.12, f - 0.9 + (a - 0.42) * 0.16], [b + 0.12, f - 0.1], [b, f - 0.1]], '#d9453f');
      g.rect(0, f - 0.9, 3, 0.04, 'rgba(255,255,255,0.5)'); g.poly([[0.2, f - 0.6], [0.5, f - 0.88], [0.52, f - 0.84], [0.22, f - 0.56]], 'rgba(255,255,255,0.7)');
    });
    stroke(g, `M0.24 ${f - 0.62}L0.5 ${f - 0.86}`, '#ffffff', 0.03, 'butt');
    fill(g, `M0.06 ${f - 0.7}L0.26 ${f - 0.64}L0.22 ${f - 0.46}L0.08 ${f - 0.52}Z`, '#8f969e'); stroke(g, `M0.12 ${f - 0.48}L0.02 ${f - 0.12}`, '#8f969e', 0.035);
    g.rect(0.5, f - 0.14, 0.08, 0.14, '#454854'); g.rect(1.2, f - 0.16, 0.08, 0.16, '#454854'); g.rect(1.64, f - 0.66, 0.06, 0.64, '#5a5e68'); g.rect(1.64, f - 0.66, 0.02, 0.64, 'rgba(255,255,255,0.25)');
    stroke(g, `M0.4 ${f - 0.02}L0.4 ${f - 0.7}`, 'rgba(255,255,255,0)', 0.01);
  };
  const oval2 = (g, x, y, rx, ry, colour) => { const c = g.c; c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); };

  // ---- the fire engine: a red pumper with the cab at the front, a ladder on the roof, a hose reel and roller-door lockers ----
  DRAW['car-fire'] = (g) => {
    const red = '#c9342d'; const h = 1.3; const f = 1.1; // (wheel centres at f)
    g.rect(0.1, h - 0.03, 3.2, 0.03, shadow(0.24)); g.rect(0.3, h - 0.016, 2.8, 0.016, shadow(0.2));
    g.rect(0.12, 0.92, 3.1, 0.2, CHASSIS);
    // the locker body
    const bodyD = 'M0.06 1.02L0.06 0.34C0.06 0.3 0.09 0.28 0.13 0.28L2.38 0.28L2.38 1.02Z';
    panel(g, bodyD, red, 0.28, 1.02);
    within(g, bodyD, () => {
      g.rect(0, 0.28, 3, 0.03, 'rgba(255,255,255,0.45)'); g.rect(0, 0.96, 3, 0.07, 'rgba(18,20,40,0.45)');
      // locker doors: roller shutters of fine slats, framed in aluminium
      for (const [x0, x1] of [[0.62, 1.12], [1.17, 1.62], [1.88, 2.34]]) {
        g.rect(x0, 0.5, x1 - x0, 0.42, '#b9bec3'); for (let y = 0.52; y < 0.92; y += 0.03) g.rect(x0 + 0.02, y, x1 - x0 - 0.04, 0.012, 'rgba(60,66,76,0.35)');
        g.rect(x0, 0.5, x1 - x0, 0.02, '#e6eaec'); g.rect(x0, 0.92, x1 - x0, 0.015, 'rgba(24,28,56,0.5)'); g.rect(x0 + (x1 - x0) / 2 - 0.05, 0.86, 0.1, 0.02, '#2a2c36');
      }
      // the pump panel: dials and valves between two lockers
      g.rect(1.66, 0.5, 0.18, 0.42, '#2a2d36'); for (const [x, y] of [[1.75, 0.58], [1.75, 0.7]]) { g.disc(x, y, 0.045, '#e8ecee'); g.disc(x, y, 0.036, '#1f232c'); g.line(x, y, x + 0.02, y - 0.026, '#f4d66a', 0.007); } g.rect(1.69, 0.8, 0.12, 0.05, '#c9a24a');
      // the gold stripe and white lettering
      g.rect(0, 0.4, 3, 0.012, '#f2d36a'); g.rect(0, 0.425, 3, 0.04, '#f4f1e6'); g.rect(0, 0.465, 3, 0.012, '#f2d36a');
    });
    words(g, 'FIRE RESCUE', 1.34, 0.445, 0.043, '#b0231e', 1.6, 800);
    // the hose reel at the rear: a drum of coiled hose on its frame
    g.disc(0.34, 0.7, 0.24, '#1f232c'); g.disc(0.34, 0.7, 0.215, '#3a3f4b'); for (const r of [0.19, 0.15, 0.11, 0.07]) { g.c.strokeStyle = 'rgba(210,60,52,0.9)'; g.c.lineWidth = 0.035; g.c.beginPath(); g.c.arc(0.34, 0.7, r, 0, Math.PI * 2); g.c.stroke(); } g.disc(0.34, 0.7, 0.045, '#d9dde0'); g.disc(0.34, 0.7, 0.02, '#4a525c'); g.line(0.34, 0.7, 0.34 + 0.15, 0.7 - 0.15, 'rgba(255,255,255,0.18)', 0.012);
    // the roof: a ladder on brackets, a hose, and amber lamps
    for (const x of [0.22, 0.7, 1.3, 1.9, 2.26]) g.rect(x, 0.2, 0.025, 0.09, '#6a6e78');
    g.rect(0.14, 0.15, 2.2, 0.022, '#b8c0c4'); g.rect(0.14, 0.215, 2.2, 0.022, '#b8c0c4'); g.rect(0.14, 0.15, 2.2, 0.006, 'rgba(255,255,255,0.8)');
    for (let x = 0.2; x < 2.3; x += 0.085) g.rect(x, 0.165, 0.016, 0.05, '#d5dadc');
    g.rect(0.14, 0.24, 2.2, 0.03, '#d9b83a'); g.rect(0.14, 0.24, 2.2, 0.008, 'rgba(255,255,255,0.5)');
    g.rect(2.28, 0.2, 0.06, 0.06, '#f0a03c'); g.rect(0.1, 0.22, 0.05, 0.06, '#f0a03c');
    // the cab, set forward: a short bonnet-less front with a raked windscreen
    const cab = 'M2.36 1.02L2.36 0.3C2.36 0.2 2.4 0.18 2.5 0.18L3.06 0.18C3.14 0.18 3.2 0.2 3.23 0.26L3.36 0.5L3.38 1.02Z';
    panel(g, cab, red, 0.18, 1.02);
    within(g, cab, () => { g.rect(2.3, 0.96, 1.2, 0.07, 'rgba(18,20,40,0.45)'); g.rect(2.3, 0.18, 1.2, 0.03, 'rgba(255,255,255,0.4)'); g.rect(2.3, 0.78, 1.2, 0.012, '#f2d36a'); g.rect(2.3, 0.8, 1.2, 0.035, '#f4f1e6'); g.rect(2.3, 0.835, 1.2, 0.012, '#f2d36a'); });
    const winA = 'M2.46 0.64L2.46 0.28L2.84 0.28L2.84 0.64Z'; const winB = 'M2.89 0.64L2.89 0.28L3.07 0.28C3.11 0.28 3.14 0.3 3.16 0.33L3.29 0.64Z';
    glass(g, winA, 0.28, 0.64); glass(g, winB, 0.28, 0.64); streaks(g, winA, 2.46, 2.84, 0.28, 0.64); streaks(g, winB, 2.89, 3.29, 0.28, 0.64);
    seam(g, 'M2.865 0.28L2.865 0.96'); seam(g, 'M2.42 0.3L2.42 0.96'); seam(g, 'M3.3 0.5L3.3 0.96');
    handle(g, 2.78, 0.7, 0.06); handle(g, 3.16, 0.7, 0.06);
    // the light bar, the grille, lamps, the bumper and mirror
    g.rect(2.62, 0.13, 0.44, 0.05, '#1d2028'); fill(g, 'M2.64 0.13C2.64 0.09 2.7 0.085 2.76 0.085L2.84 0.085L2.84 0.13Z', '#ee4b3f'); fill(g, 'M2.84 0.085L2.92 0.085C2.98 0.085 3.04 0.09 3.04 0.13L2.84 0.13Z', '#4a80e8'); g.rect(2.67, 0.095, 0.1, 0.008, 'rgba(255,255,255,0.7)'); g.rect(2.9, 0.095, 0.1, 0.008, 'rgba(255,255,255,0.6)');
    g.rect(3.34, 0.7, 0.04, 0.12, '#fff4cc'); g.rect(3.34, 0.7, 0.04, 0.02, '#ffffff'); g.rect(3.34, 0.84, 0.04, 0.05, '#f0a03c');
    g.rect(3.3, 0.92, 0.14, 0.12, '#cfd5d9'); g.rect(3.3, 0.92, 0.14, 0.02, '#ffffff'); g.rect(3.3, 1.02, 0.14, 0.02, 'rgba(24,28,56,0.35)');
    stroke(g, 'M3.28 0.5L3.38 0.46L3.4 0.7', '#2a2c36', 0.022, 'butt'); g.rect(3.26, 0.55, 0.06, 0.12, '#2a2c36');
    g.rect(0.06, 0.82, 0.045, 0.14, '#ee4b3f'); g.rect(0.06, 0.82, 0.045, 0.025, '#ff9a88');
    // running boards, steps, mudguards and wheels
    g.rect(2.3, 1.0, 1.1, 0.04, '#cfd5d9'); g.rect(0.06, 1.0, 2.28, 0.03, '#8d939b');
    for (const x of [0.75, 1.17, 2.72]) { g.disc(x, f, 0.285, CHASSIS); }
    // the three tyres: two close together under the locker body, one under the cab
    for (const x of [0.75, 1.17, 2.72]) { g.disc(x, f, 0.2, '#14151c'); g.disc(x, f, 0.17, '#262833'); g.disc(x, f, 0.12, '#c9d1d5'); g.disc(x, f, 0.1, '#8c959c'); for (let i = 0; i < 6; i++) { const a = (i * Math.PI * 2) / 6; g.disc(x + Math.cos(a) * 0.065, f + Math.sin(a) * 0.065, 0.012, '#4a525c'); } g.disc(x, f, 0.03, '#555d66'); }
    for (const x of [0.75, 1.17, 2.72]) { g.c.strokeStyle = red; g.c.lineWidth = 0.035; g.c.beginPath(); g.c.arc(x, f, 0.27, Math.PI * 1.02, Math.PI * 1.98); g.c.stroke(); g.c.strokeStyle = 'rgba(255,255,255,0.35)'; g.c.lineWidth = 0.008; g.c.beginPath(); g.c.arc(x, f, 0.285, Math.PI * 1.05, Math.PI * 1.95); g.c.stroke(); }
  };

  // ---- the bicycle: wheels with spokes, a frame in the tint, mudguards, a chain ring and a saddle (the rider is posed to fit) ----
  DRAW['ride-bicycle'] = (g) => {
    for (const x of [0.16, 0.64]) {
      g.disc(x, 0.29, 0.128, '#1b1d28'); g.disc(x, 0.29, 0.108, '#e9edee'); g.disc(x, 0.29, 0.1, 'rgba(0,0,0,0)');
      const c = g.c; c.save(); c.beginPath(); c.arc(x, 0.29, 0.103, 0, Math.PI * 2); c.clip(); c.clearRect(x - 0.11, 0.29 - 0.11, 0.22, 0.22); c.restore();
      stroke(g, `M${x + 0.128} 0.29A0.128 0.128 0 1 1 ${x - 0.128} 0.29A0.128 0.128 0 1 1 ${x + 0.128} 0.29`, '#1b1d28', 0.03, 'butt');
      stroke(g, `M${x + 0.105} 0.29A0.105 0.105 0 1 1 ${x - 0.105} 0.29A0.105 0.105 0 1 1 ${x + 0.105} 0.29`, 'rgba(205,214,218,0.9)', 0.008, 'butt');
      for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.line(x, 0.29, x + Math.cos(a) * 0.105, 0.29 + Math.sin(a) * 0.105, 'rgba(205,214,218,0.55)', 0.004); }
      g.disc(x, 0.29, 0.018, '#9aa3aa'); g.disc(x, 0.29, 0.008, '#4a525c');
    }
    // mudguards over each wheel, in the frame colour
    stroke(g, 'M0.04 0.2C0.08 0.12 0.22 0.1 0.26 0.2', '#e6e6e6', 0.016); stroke(g, 'M0.52 0.2C0.58 0.11 0.7 0.11 0.75 0.2', '#e6e6e6', 0.016);
    const tube = (a, b, c, d) => { g.line(a, b, c, d, '#e6e6e6', 0.024); g.line(a - 0.004, b - 0.004, c - 0.004, d - 0.004, 'rgba(255,255,255,0.7)', 0.007); };
    tube(0.16, 0.29, 0.38, 0.29); tube(0.38, 0.29, 0.3, 0.12); tube(0.16, 0.29, 0.31, 0.15); tube(0.31, 0.15, 0.56, 0.13); tube(0.38, 0.29, 0.57, 0.14); tube(0.64, 0.29, 0.55, 0.08);
    // chain ring and chain, saddle, handlebar grip, bell and lamp, a rear rack
    g.line(0.16, 0.305, 0.38, 0.305, 'rgba(30,32,40,0.8)', 0.008); g.disc(0.38, 0.29, 0.04, '#3b3f4a'); g.disc(0.38, 0.29, 0.028, '#8a929a'); g.disc(0.38, 0.29, 0.012, '#3b3f4a');
    fill(g, 'M0.23 0.095C0.25 0.085 0.33 0.085 0.35 0.1L0.34 0.115L0.25 0.115Z', '#20232c'); g.rect(0.29, 0.115, 0.012, 0.03, '#8a929a');
    g.line(0.55, 0.08, 0.63, 0.065, '#20232c', 0.026); g.disc(0.555, 0.065, 0.012, '#c9ced2'); g.disc(0.6, 0.06, 0.013, '#e8d26a');
    g.rect(0.02, 0.14, 0.17, 0.014, '#8a929a'); g.line(0.04, 0.154, 0.1, 0.27, '#8a929a', 0.01);
  };

  // the other-side picture of the fire engine: mirrored, with its lettering put back the right way round
  DRAW['car-fire-back'] = (g) => {
    const c = g.c; c.save(); c.translate(3.4, 0); c.scale(-1, 1); DRAW['car-fire'](g); c.restore();
    g.rect(1.22, 0.425, 1.7, 0.04, '#f4f1e6'); words(g, 'FIRE RESCUE', 2.06, 0.445, 0.043, '#b0231e', 1.6, 800);
  };

  // the lamp lenses laid over a coloured car by the game: true colours, which the body's tint would have muddied
  DRAW['car-lamp-head'] = (g) => {
    fill(g, 'M0.008 0.012L0.108 0.03L0.116 0.06L0.01 0.064Z', '#fff7d2'); g.rect(0.012, 0.016, 0.09, 0.012, '#ffffff'); g.rect(0.012, 0.052, 0.1, 0.01, 'rgba(240,196,90,0.9)');
  };
  DRAW['car-lamp-tail'] = (g) => {
    fill(g, 'M0.01 0.012L0.07 0.002L0.07 0.066L0.012 0.074Z', '#df3b30'); g.rect(0.014, 0.014, 0.054, 0.012, '#ff7a66'); g.rect(0.014, 0.052, 0.054, 0.012, '#f0a03c');
  };
}

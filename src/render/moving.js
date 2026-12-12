// Draws everything that moves, at the right depth among the pieces of the front street. Where it all is, and what it is
// doing, comes from core/motion.js; this only poses and places the pieces.
import { PIECES } from '../core/pieces.js';
import { outlineOf } from '../art/outline.js';
import { playAt } from '../core/interact.js';
import { LANES, LEG, appearance, legPose, legTo, pushStroke, STROKE, folk, crew, lamp, ROWS, facing, PEOPLE_SIZE, TRUCKS } from '../core/motion.js';
import { PAINTS, painted } from '../core/street.js';
import { rgb } from './gl.js';

const SKIN = ['#f0c9a8', '#e2ab84', '#bd8560', '#8d5f40', '#f8dcc6'];
// (the last of each of these three is the lady in blue's own, which nobody else is given)
const HAIR = ['#4a362c', '#7a5535', '#d8a860', '#2c2830', '#c4c0bc', '#b0532f', '#fbfaf6'];
const SHIRT = ['#c05a4e', '#5f8fb4', '#eaddb6', '#6f9470', '#8f98a8', '#d4a948', '#85505a', '#e0906c', '#f4f1e8', '#3f7fd0'];
const TROUSER = ['#47526a', '#6a584c', '#8c8274', '#3a4054', '#9a8862', '#586b60', '#355fae'];
const LADY = { skin: 0, hair: 6, shirt: 9, legs: 6, skirt: false, style: 'set', hat: null, bag: false, tall: 1 };
const SHELLS = ['#c0483e', '#4673b8', '#4f8a64', '#7a589a', '#d09a34']; // powered chairs
/** The far arm and leg are in shadow. */
const shades = new Map(); const dim = (hex) => { let c = shades.get(hex); if (!c) { const { r, g, b } = rgb(hex); shades.set(hex, c = { r: r * 0.7, g: g * 0.7, b: b * 0.74 }); } return c; };
const looks = new Map(); const lookOf = (seed) => { let a = looks.get(seed); if (!a) { if (looks.size > 3000) looks.clear(); looks.set(seed, a = appearance(seed)); } return a; };

const SOLE = 0.014; // how far a shoe reaches below the ankle
const HEAD = { r: 255, g: 240, b: 205 }; const TAIL = { r: 255, g: 62, b: 44 }; const WINDOW = { r: 255, g: 214, b: 142 };
const SIGNAL = { red: TAIL, amber: { r: 255, g: 180, b: 50 }, green: { r: 80, g: 230, b: 150 } };
const SHADED = { r: 150, g: 152, b: 165 }; // the far wheel of a chair
const CHEST = 0.165; const NECK = 0.182; const ARM = 0.092; const STAND = (LEG.thigh + LEG.shin) * 0.975;
/** Wheels of each vehicle, from the top left of its piece facing right: [x, ...], y, and radius. */
const VEHICLES_W = { 'car-sedan': 2, 'car-wagon': 1.95, 'car-ute': 2.05, 'car-van': 2.1 };
const WHEELS = { 'car-police': [[0.4, 1.62], 0.58, 0.135], 'car-sedan': [[0.4, 1.62], 0.58, 0.135], 'car-ute': [[0.4, 1.67], 0.6, 0.135], 'car-wagon': [[0.4, 1.57], 0.62, 0.135], 'car-van': [[0.42, 1.68], 0.84, 0.135], 'car-taxi': [[0.4, 1.62], 0.7, 0.135], 'car-bus': [[0.68, 3.12], 1.2, 0.18], 'car-bike': [[0.18, 0.72], 0.45, 0.125], 'car-fire': [[0.75, 1.17, 2.72], 1.1, 0.2] };
/** Where a coloured (tinted) car's lamp lenses go, true colour over the tinted body: [headlamp, tail lamp], from the top left of its piece, facing right. */
const LAMPS = { 'car-sedan': [[1.93, 0.435], [0.065, 0.432]], 'car-wagon': [[1.875, 0.463], [0.057, 0.462]], 'car-ute': [[1.98, 0.437], [0.067, 0.408]], 'car-van': [[2.04, 0.54], [0.082, 0.6]] };
/** Where a driver's head and shoulders show: from the top left, facing right. */
const SEATS = { 'car-sedan': [1.2, 0.345], 'car-ute': [1.42, 0.36], 'car-wagon': [1.2, 0.38], 'car-van': [1.6, 0.43], 'car-taxi': [1.2, 0.455], 'car-bus': [3.76, 0.68], 'car-fire': [3.05, 0.64] };

export function createMovers() {
  let bv = null; // the punch-up, if there is one (core/brawl.js)
  let fv = null; // fires burning and fire engines on the way (core/fire.js)
  let cv = null; // the bulldozer and the trucks clearing a burnt building (core/cleanup.js)
  let parked = []; // the cars standing at their houses (core/residents.js)
  let r; let X; let Y; let z; let seen; let sprite;
  let m = null; let world = null; let pace = 1;
  let out = new Map(); let site = { men: [], hoists: [] }; let lampAt = []; let dark = 0;
  /** Adds light from the main sheet: a headlamp, a lit window, a beacon. */
  function shine(name, x, y, w, h, tint, strength, flip = false) {
    const p = r.places[name]; const x0 = X(x + w * (flip ? 1 - p.r : p.l)); const x1 = X(x + w * (flip ? 1 - p.l : p.r));
    r.glow(x0, Y(y + h * (1 - p.t)), x1, Y(y + h * (1 - p.b)), flip ? p.u1 : p.u0, p.v0, flip ? p.u0 : p.u1, p.v1, tint, strength);
  }
  const halo = (x, y, size, tint, strength) => shine('glow', x - size / 2, y - size / 2, size, size, tint, strength);
  /** A vehicle's lamps, and a bus lit up inside. */
  function lamps(v) {
    const { dir, y } = LANES[v.lane]; const front = v.x + dir * (v.w / 2 - 0.05); const back = v.x - dir * (v.w / 2 - 0.05);
    const high = v.kind === 'car-bus' ? 0.4 : v.kind === 'bicycle' ? 0.3 : v.kind === 'car-bike' ? 0.34 : 0.27;
    const strong = v.kind === 'bicycle' ? dark * 0.5 : dark;
    r.moving(false);
    if (v.kind === 'car-bus') shine('lit-car-bus', v.x - v.w / 2, y, v.w, PIECES['car-bus'].h, WINDOW, dark * 0.75, dir < 0);
    shine('beam', dir > 0 ? front : front - 2.2, y + high - 0.4, 2.2, 0.6, HEAD, strong * 0.5, dir < 0);
    halo(front, y + high, 0.34, HEAD, strong); halo(back, y + high, 0.28, TAIL, strong * 0.85);
    r.moving(true);
  }

  /** A moving piece pinned at (wx, wy), turned (clockwise on the screen) and mirrored about its pivot. */
  function part(name, wx, wy, angle = 0, flip = false, tint = undefined, alpha = 1, size = 1, tall = 1, wide = 1) {
    const def = PIECES[name]; const p = r.movers[name]; const [ox, oy] = def.pivot;
    const cos = angle ? Math.cos(angle) : 1; const sin = angle ? Math.sin(angle) : 0; const sx = X(wx); const sy = Y(wy); const kx = (flip ? -1 : 1) * size * wide * z; const ky = size * tall * z;
    const ax = (p.l * def.w - ox) * kx; const bx = (p.r * def.w - ox) * kx; const ay = (p.t * def.h - oy) * ky; const by = (p.b * def.h - oy) * ky;
    r.quad(sx + ax * cos - ay * sin, sy + ax * sin + ay * cos, sx + bx * cos - ay * sin, sy + bx * sin + ay * cos, sx + bx * cos - by * sin, sy + bx * sin + by * cos, sx + ax * cos - by * sin, sy + ax * sin + by * cos, p.u0, p.v0, p.u1, p.v1, typeof tint === 'string' ? rgb(tint) : tint, alpha);
  }
  /** A cable or rope from one point to another. */
  const rope = (ax, ay, bx, by, alpha = 1) => part('crane-line', ax, ay, Math.atan2(ax - bx, ay - by), false, undefined, alpha, 1, Math.hypot(bx - ax, by - ay));

  /** A person, feet at (x, y). pose: walk, stand, look, lean, wave, drink, water, hammer, sit, pedal, ride or seated.
   *  seat, for seated: { hip, lean, tilt, near, far, armNear, armFar, glance, frame(), side(), arm() }, the last three
   *  drawing the chair behind them, beside them and under their near arm. */
  function person(x, y, dir, who, pose, { phase = 0, t = 0, alpha = 1, size = 1, worker = false, helmet = false, pedal = null, seat = null } = {}) {
    const s = size * who.tall * PEOPLE_SIZE; const flip = dir < 0;
    const skin = SKIN[who.skin]; const shirt = worker ? '#5f6f8a' : SHIRT[who.shirt]; const legs = worker ? '#6a5f4c' : TROUSER[who.legs]; const bare = who.skirt && !worker;
    const walking = pose === 'walk'; const near = walking ? legPose(phase) : null; const far = walking ? legPose(phase + 0.5) : null;
    let hip = walking ? near.hip : STAND; let lean = walking ? 0.05 : 0.02; let tilt = 0;
    let legNear = walking ? [near.thigh, near.shin] : [0.07, 0.04]; let legFar = walking ? [far.thigh, far.shin] : [-0.08, -0.05];
    const swing = walking ? 0.42 * Math.cos(2 * Math.PI * phase) : 0;
    let armNear = walking ? [-swing, -swing + 0.25 + Math.max(0, -swing) * 0.4] : [0.06, 0.14]; let armFar = walking ? [swing, swing + 0.25 + Math.max(0, swing) * 0.4] : [-0.06, 0.04];
    if (pose === 'look') tilt = -0.42;
    else if (pose === 'lean') { lean = 0.36; armNear = [0.55, 1.6]; armFar = [0.5, 1.45]; tilt = -0.2; }
    else if (pose === 'wave') armNear = [2.3, 2.75 + 0.45 * Math.sin(t * 9)];
    else if (pose === 'drink') armNear = Math.sin(t * 1.3) > 0.55 ? [0.7, 2.75] : [0.35, 1.45];
    else if (pose === 'water') { lean = 0.14; armNear = [0.75, 1.3 + 0.12 * Math.sin(t * 3)]; tilt = 0.2; }
    else if (pose === 'hammer') { lean = 0.22; armNear = [0.75, 1.35 + 1.05 * Math.abs(Math.sin(t * 4.6))]; armFar = [0.8, 1.25]; tilt = 0.18; legNear = [0.3, -0.05]; legFar = [-0.2, -0.25]; hip = STAND * 0.97; }
    else if (pose === 'sit') { hip = 0.17; lean = -0.1; legNear = [1.42, 0.06]; legFar = [1.3, -0.12]; armNear = [0.25, 1.25]; armFar = [0.2, 1.1]; }
    else if (pose === 'pedal') { hip = pedal.hip; lean = 0.55; legNear = pedal.near; legFar = pedal.far; armNear = [0.85, 1.25]; armFar = [0.75, 1.15]; tilt = -0.3; }
    else if (pose === 'ride') { hip = 0.17; lean = 0.42; legNear = [1.25, 0.15]; legFar = [1.1, 0.05]; armNear = [0.8, 1.35]; armFar = [0.75, 1.25]; tilt = -0.2; }
    // (a punch-up, and a neighbour on the phone: see core/brawl.js)
    else if (pose === 'swing') { const k = Math.abs(Math.sin(t * 5.2)); lean = 0.28 + 0.18 * k; armNear = [0.9 + 1.0 * k, 1.3 + 1.1 * k]; armFar = [0.5, 1.15]; tilt = 0.1; legNear = [0.35, -0.05]; legFar = [-0.28, -0.25]; hip = STAND * 0.96; }
    else if (pose === 'shove') { lean = 0.34 + 0.1 * Math.sin(t * 4); armNear = [1.5, 1.6]; armFar = [1.4, 1.5]; legNear = [0.4, -0.05]; legFar = [-0.3, -0.3]; hip = STAND * 0.95; }
    else if (pose === 'grapple') { lean = 0.26 + 0.08 * Math.sin(t * 7); armNear = [1.25, 1.9 + 0.2 * Math.sin(t * 6)]; armFar = [1.15, 1.8]; legNear = [0.3, 0]; legFar = [-0.25, -0.2]; hip = STAND * 0.95; }
    else if (pose === 'stagger') { lean = -0.3; tilt = -0.15; armNear = [-0.7, -0.3 + 0.2 * Math.sin(t * 8)]; armFar = [-0.55, -0.2]; legNear = [-0.35, -0.1]; legFar = [0.3, 0.1]; }
    else if (pose === 'shout') { lean = 0.08; armNear = [2.6, 2.9 + 0.25 * Math.sin(t * 6)]; armFar = [2.4, 2.7 + 0.25 * Math.sin(t * 6 + 1)]; tilt = -0.2; }
    else if (pose === 'phone') { lean = 0.05; armNear = [0.7, 2.75]; armFar = [0.3, 1.2]; tilt = -0.12; }
    else if (seat) ({ hip, lean, tilt, near: legNear, far: legFar, armNear, armFar } = seat);
    // (standing and walking, the soles rest on the ground)
    const lift = pose === 'pedal' || pose === 'ride' || pose === 'sit' || seat ? 0 : SOLE;
    const at = (f, u) => [x + dir * f * s, y + (u + lift) * s];
    const down = ([f, u], angle, length) => [f + Math.sin(angle) * length, u - Math.cos(angle) * length];
    const limb = (name, point, angle, tint) => { const [px, py] = at(...point); part(name, px, py, -dir * angle, flip, tint, alpha, s); };
    const trunk = [Math.sin(lean), Math.cos(lean)];
    const shoulder = [trunk[0] * CHEST, hip + trunk[1] * CHEST];
    const arm = (angles, shade) => { const elbow = down(shoulder, angles[0], ARM); limb('p-upper', shoulder, angles[0], shade ? dim(shirt) : shirt); limb('p-fore', elbow, angles[1], shade ? dim(skin) : skin); return down(elbow, angles[1], ARM); };
    const leg = (angles, shade) => {
      const from = [0, hip]; const knee = down(from, angles[0], LEG.thigh); const colour = bare ? skin : legs;
      limb('p-thigh', from, angles[0], shade ? dim(colour) : colour); limb(bare ? 'p-shin-bare' : 'p-shin', knee, angles[1], shade ? dim(colour) : colour);
    };
    seat?.frame();
    arm(armFar, true); leg(legFar, true); if (!seat) leg(legNear, false);
    const [hx, hy] = at(0, hip);
    if (bare) part('p-skirt', hx, hy + 0.012 * s, -dir * (legNear[0] + legFar[0]) * 0.35, flip, shirt === SHIRT[who.shirt] ? TROUSER[(who.legs + 2) % TROUSER.length] : shirt, alpha, s);
    part('p-torso', hx, hy, dir * lean, flip, shirt, alpha, s);
    if (worker) part('p-vest', hx, hy, dir * lean, flip, undefined, alpha, s);
    // (the head can be turned to look back over a shoulder)
    const way = seat?.glance ? -dir : dir; const turned = way < 0;
    const [nx, ny] = at(trunk[0] * NECK, hip + trunk[1] * NECK); const turn = way * (lean * 0.35 + tilt);
    part('p-head', nx, ny, turn, turned, skin, alpha, s);
    part(`p-hair-${worker || helmet ? 'short' : who.style}`, nx, ny, turn, turned, HAIR[who.hair], alpha, s);
    const hat = worker ? 'hard' : helmet ? null : who.hat; if (hat) part(`p-hat-${hat}`, nx, ny, turn, turned, undefined, alpha, s);
    // riders wear a helmet of their own colour
    if (helmet) part('p-helmet', nx, ny, turn, turned, SHIRT[(who.shirt + 4) % SHIRT.length], alpha, s);
    if (seat) { seat.side(); leg(legNear, false); seat.arm?.(); }
    const hand = arm(armNear, false);
    const [px, py] = at(...hand);
    if (pose === 'hammer') part('p-hammer', px, py, dir * (armNear[1] - 0.9), flip, undefined, alpha, s);
    else if (who.bag && !worker && (walking || pose === 'stand')) part('p-bag', px, py, 0, flip, undefined, alpha, s);
  }

  /** Someone walking (or waiting) face on or from behind, feet at (x, y). view: 'front' or 'back'. */
  function faceOn(x, y, who, view, { phase = 0, walking = true, alpha = 1, size = 1 } = {}) {
    const s = size * who.tall * PEOPLE_SIZE; const front = view === 'front';
    const skin = SKIN[who.skin]; const shirt = SHIRT[who.shirt]; const legs = TROUSER[who.legs];
    const turn = 2 * Math.PI * phase; const hip = STAND + (walking ? 0.006 * Math.cos(2 * turn) : 0);
    const at = (f, u) => [x + f * s, y + (u + SOLE) * s];
    // each foot in turn comes off the ground, and the arm across from it swings
    const lift = [-1, 1].map((side) => (walking ? Math.max(0, side * Math.sin(turn)) : 0));
    const arm = (i) => {
      const side = i ? 1 : -1; const long = 1 - 0.14 * lift[1 - i]; const out = 0.13; const back = 0.04;
      const [sx, sy] = at(side * 0.056, hip + CHEST - 0.012);
      const ex = sx + side * Math.sin(out) * ARM * long * s; const ey = sy - Math.cos(out) * ARM * long * s;
      part('p-upper', sx, sy, -side * out, !front, shirt, alpha, s, long);
      part('p-fore', ex, ey, -side * back, !front, skin, alpha, s, long);
      return [ex + side * Math.sin(back) * ARM * long * s, ey - Math.cos(back) * ARM * long * s];
    };
    const hands = [arm(0), arm(1)];
    for (const i of lift[0] > lift[1] ? [1, 0] : [0, 1]) {
      const [lx, ly] = at((i ? 1 : -1) * 0.027, hip);
      part(who.skirt ? 'p-leg-front-bare' : 'p-leg-front', lx, ly, 0, false, who.skirt ? skin : legs, alpha, s, ((hip + SOLE) / 0.287) * (1 - 0.15 * lift[i]));
    }
    const [hx, hy] = at(0, hip);
    if (who.skirt) part('p-skirt', hx, hy + 0.012 * s, 0, false, TROUSER[(who.legs + 2) % TROUSER.length], alpha, s);
    part(`p-torso-${view}`, hx, hy, 0, false, shirt, alpha, s);
    headOn(...at(0, hip + NECK), who, view, alpha, s);
    if (who.bag) part('p-bag', hands[1][0], hands[1][1], 0, false, undefined, alpha, s);
  }
  /** Head, hair and hat, face on or from behind. */
  function headOn(x, y, who, view, alpha, s) {
    part(`p-head-${view}`, x, y, 0, false, SKIN[who.skin], alpha, s);
    part(`p-hair-${view}-${who.style}`, x, y, 0, false, HAIR[who.hair], alpha, s);
    if (who.hat) part(who.hat === 'cap' ? `p-hat-cap-${view}` : `p-hat-${who.hat}`, x, y, 0, false, undefined, alpha, s);
  }
  /** A powered chair and its rider, face on or from behind. */
  function chairOn(p, view, alpha, size) {
    const s = size * PEOPLE_SIZE; const who = lookOf(p.look); const front = view === 'front'; const hip = 0.215;
    const skin = SKIN[who.skin]; const shirt = SHIRT[who.shirt]; const legs = TROUSER[who.legs]; const shell = SHELLS[p.id % SHELLS.length];
    const at = (f, u) => [p.x + f * s, p.y + u * s];
    const piece = (name, tint) => part(name, p.x, p.y, 0, false, tint, alpha, s);
    const arms = () => { for (const side of [-1, 1]) { const [sx, sy] = at(side * 0.058, hip + CHEST - 0.012); const out = 0.34; part('p-upper', sx, sy, -side * out, !front, shirt, alpha, s); part('p-fore', sx + side * Math.sin(out) * ARM * s, sy - Math.cos(out) * ARM * s, -side * 0.2, !front, skin, alpha, s, 0.75); } };
    const body = () => { const [hx, hy] = at(0, hip); part(`p-torso-${view}`, hx, hy, 0, false, shirt, alpha, s); headOn(...at(0, hip + NECK), who, view, alpha, s); };
    if (front) {
      piece('pc-front-back'); body(); piece('pc-front-base', shell);
      // the lap, and the shins down to the footplate
      for (const side of [-1, 1]) part('p-leg-front', ...at(side * 0.036, hip), 0, false, legs, alpha, s, 0.54);
      part('p-skirt', ...at(0, hip + 0.014), 0, false, legs, alpha, s, 0.34);
      piece('pc-front-wheels'); arms();
    } else { body(); arms(); piece('pc-front-back'); piece('pc-front-base', shell); piece('pc-front-wheels'); }
  }

  // ---- traffic ----
  function vehicle(v) {
    const { dir, y } = LANES[v.lane]; const left = v.x - v.w / 2;
    if (v.kind === 'bicycle') {
      r.moving(true);
      part('ride-bicycle', v.x, y, 0, dir < 0, PAINTS[v.paint], 1, PEOPLE_SIZE);
      const turn = v.rolled / (0.1 * PEOPLE_SIZE); const hip = 0.345; const back = -0.09;
      // each foot goes round with its pedal, and the knee follows
      const bend = (a) => {
        const dx = -0.02 + 0.065 * Math.cos(a) - back; const dy = 0.14 - 0.065 * Math.sin(a) - hip; const d = Math.min(0.279, Math.hypot(dx, dy));
        const knee = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, d / 0.28)));
        const kx = 0.14 * Math.cos(knee); const ky = 0.14 * Math.sin(knee); return [Math.atan2(kx, -ky), Math.atan2(dx - kx, -(dy - ky))];
      };
      person(v.x + dir * back * PEOPLE_SIZE, y, dir, lookOf(v.seed), 'pedal', { helmet: true, pedal: { hip, near: bend(turn), far: bend(turn + Math.PI) }, size: 1 });
      if (dark > 0.02) lamps(v);
      return;
    }
    const name = dir < 0 && v.kind === 'car-bus' ? 'car-bus-back' : dir < 0 && v.kind === 'car-taxi' ? 'car-taxi-back' : v.kind;
    const h = PIECES[v.kind].h;
    if (name !== v.kind) { r.moving(true); part(name, v.x, y); } else { r.moving(false); sprite(v.kind, left, y, v.w, h, painted(v.kind) ? rgb(PAINTS[v.paint]) : undefined, 1, 1, dir < 0); r.moving(true); }
    const across = (px) => (dir > 0 ? left + px : left + v.w - px);
    const seat = SEATS[v.kind]; if (seat) part('p-driver', across(seat[0]), y + h - seat[1], 0, dir < 0);
    const [xs, wy, radius] = WHEELS[v.kind]; for (const px of xs) part('wheel-spin', across(px), y + h - wy, (dir * v.rolled) / radius, false, undefined, 1, radius / 0.135);
    // (a coloured car's lamps are laid over it in their own colours: the tint would have muddied them)
    const lens = LAMPS[v.kind]; if (lens) { part('car-lamp-head', across(lens[0][0]), y + h - lens[0][1], 0, dir < 0); part('car-lamp-tail', across(lens[1][0]), y + h - lens[1][1], 0, dir < 0); }
    if (v.kind === 'car-bike') person(v.x - dir * 0.14, y + 0.17 + 0.17 * (1 - PEOPLE_SIZE), dir, lookOf(v.seed), 'ride', { helmet: true });
    if (v.door > 0 && dir > 0) {
      const x0 = left + 3.04; const foot = y + h - 1.14; const k = 1 - 0.76 * v.door;
      part('bus-doorway', x0, foot, 0, false, undefined, Math.min(1, v.door * 3));
      part('bus-leaf', x0, foot, 0, false, undefined, 1, 1, 1, k); part('bus-leaf', x0 + 0.56 - 0.28 * k, foot, 0, false, undefined, 1, 1, 1, k);
    }
    if (dark > 0.02) lamps(v);
  }
  /** The police car at the kerb, facing the way it is going, its wheels turning and its lights flashing red and blue. */
  function policeCar(c) {
    const left = c.x - 1; const h = PIECES['car-police'].h; const y = c.y;
    r.moving(false); sprite('car-police', left, y, 2, h, undefined, 1, 1, c.dir < 0); r.moving(true);
    const across = (px) => (c.dir > 0 ? left + px : left + 2 - px);
    for (const px of WHEELS['car-police'][0]) part('wheel-spin', across(px), y + h - WHEELS['car-police'][1], (c.dir * c.rolled) / 0.135, false);
    const dark_ = Math.max(dark, 0.45); const a = c.flash ? { r: 255, g: 50, b: 50 } : { r: 70, g: 120, b: 255 }; const b2 = c.flash ? { r: 70, g: 120, b: 255 } : { r: 255, g: 50, b: 50 };
    halo(across(0.95), y + h + 0.02, 0.9, a, dark_ * 0.8); halo(across(1.15), y + h + 0.02, 0.9, b2, dark_ * 0.8);
  }
  /** The fire engine at the kerb or on its way, its wheels turning and its lights flashing red and white. */
  function fireEngine(c) {
    const def = PIECES['car-fire']; if (!def) return;
    const w = def.w; const h = def.h; const left = c.x - w / 2; const y = c.y;
    r.moving(false); sprite('car-fire', left, y, w, h, undefined, 1, 1, c.dir < 0); r.moving(true);
    const across = (px) => (c.dir > 0 ? left + px : left + w - px); const wheels = WHEELS['car-fire'];
    if (wheels) for (const px of wheels[0]) part('wheel-spin', across(px), y + h - wheels[1], (c.dir * c.rolled) / wheels[2], false, undefined, 1, wheels[2] / 0.135);
    const dark_ = Math.max(dark, 0.45); const a = c.flash ? { r: 255, g: 50, b: 40 } : { r: 255, g: 235, b: 220 }; const b2 = c.flash ? { r: 255, g: 235, b: 220 } : { r: 255, g: 50, b: 40 };
    halo(across(w * 0.36), y + h + 0.02, 1.0, a, dark_ * 0.85); halo(across(w * 0.5), y + h + 0.02, 1.0, b2, dark_ * 0.85);
  }
  /** Someone from the engine: a person in the pose given. */
  const fireman = (p) => person(p.x, p.y, p.dir, lookOf(p.look), p.pose, { phase: p.phase, t: p.t, alpha: p.alpha, worker: true });
  /** The bulldozer, its blade on its arm: down to push the rubble, up to tip it into the truck. */
  function dozer(d) {
    const flip = d.dir < 0; const shake = d.moving ? 0.006 * Math.sin(m.t * 38) : 0.003 * Math.sin(m.t * 30);
    r.moving(true); part('dozer', d.x, 0.02 + shake, 0, flip);
    part('dozer-blade', d.x + d.dir * 0.66, 0.39 + shake, flip ? -d.blade : d.blade, flip);
    if (d.dust) for (let i = 0; i < 4; i++) { const u = (m.t * 0.9 + i / 4) % 1; part('smoke', d.x + d.dir * (1.5 + u * 0.5), 0.1 + u * 0.5, 0, false, undefined, 0.45 * (1 - u), 0.4 + u * 0.8); }
    r.moving(false);
  }
  /** A semi-trailer truck at the kerb, with as much rubble on it as it has been given. */
  function semi(q) {
    const { w } = PIECES['truck-semi']; const y = q.y; const left = q.x - w / 2; r.moving(true);
    part('truck-semi', q.x, y, 0, q.dir < 0);
    for (const px of [0.55, 0.95, 1.35, 4.25, 4.65, 5.15]) part('wheel-spin', q.dir > 0 ? left + px : left + w - px, y + 0.14, (q.dir * q.rolled) / 0.135, false, undefined, 1, 1.8);
    if (q.load > 0.02) part('semi-load', q.dir > 0 ? left + 1.9 : left + w - 1.9, y + 0.84, 0, q.dir < 0, undefined, 1, 1, 0.18 + 0.82 * q.load);
    r.moving(false);
    if (dark > 0.02) { halo(q.x + q.dir * (w / 2 - 0.1), y + 0.28, 0.4, HEAD, dark); halo(q.x - q.dir * (w / 2 - 0.1), y + 0.3, 0.3, TAIL, dark * 0.85); }
  }
  const GLOW = { r: 255, g: 150, b: 60 };
  /** Flames up a burning building, a glow at night, the water going on it, and the smoke over it. */
  function blaze() {
    if (!fv) return; r.moving(true); const t = m.t;
    for (const f of fv.fires) {
      const w = f.x1 - f.x0; if (!seen(f.x0 - 1, -0.2, w + 2, f.top + 3.5)) continue;
      const cx = (f.x0 + f.x1) / 2; const rows = Math.max(1, Math.ceil(f.top - 0.2));
      if (!f.out) {
        // flames rest on the building itself: along the foot, up the walls a floor at a time, and along the roof as it takes
        const flame = (x, base, size, seed, a) => part(['fire-a', 'fire-b', 'fire-c'][Math.floor(t * 7 + seed) % 3], x, base, Math.sin(t * 3 + seed) * 0.07, Math.floor(seed) % 2 === 0, undefined, a, size, 1 + 0.15 * Math.sin(t * 9 + seed));
        const big = 0.4 + 0.28 * f.heat; const reach = f.heat * f.top; const roofing = f.char > 0.2 || f.heat > 0.85;
        if (f.lot) {
          const o = outlineOf(f.lot); const bx = f.body.x; const bw = f.body.w; const high = (wx) => { const u = (wx - bx) / bw; return o.at(f.flip ? 1 - u : u); };
          const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + f.n * 17.3) * 43758.5453; return v - Math.floor(v); };
          const n = Math.max(4, Math.ceil(bw / 0.3)); const a0 = Math.min(1, f.heat * 1.6);
          for (let i = 0; i < n; i++) {
            // (not evenly: each in its own place, its own size, some missing)
            const wx = bx + (i + 0.1 + 0.8 * rnd(i, 1)) * (bw / n); const ty = Math.min(high(wx - 0.12), high(wx), high(wx + 0.12)); if (ty < 0.6) continue;
            const sz = big * (0.55 + 0.9 * rnd(i, 2)); const seed = i * 5.9 + f.n; const tall = 0.8 + 0.7 * rnd(i, 3);
            // the roof's slope under this flame: the flame stands on it, leaning to follow
            const slope = (high(wx + 0.18) - high(wx - 0.18)) / 0.36; const lean = -Math.atan(slope) * 0.7;
            if (rnd(i, 4) < 0.45 * (0.4 + f.heat)) part(['fire-a', 'fire-b', 'fire-c'][Math.floor(t * 7 + seed) % 3], wx, 0.02, Math.sin(t * 3 + seed) * 0.07, rnd(i, 5) < 0.5, undefined, a0, sz * 0.9, tall);
            for (let b = 0.4 + 0.3 * rnd(i, 6); b < ty - 0.5 && b <= reach + 0.1; b += 0.45 + 0.4 * rnd(i, b * 10)) if (rnd(i, b * 7) < 0.55) part(['fire-b', 'fire-c', 'fire-a'][Math.floor(t * 6 + seed + b * 3) % 3], wx + 0.1 * Math.sin(seed + b), b, Math.sin(t * 2.5 + seed + b) * 0.08, rnd(i, b * 3) < 0.5, undefined, a0, sz * 0.8, tall * 0.9);
            if (roofing && rnd(i, 7) < 0.4 + 0.6 * f.char) part(['fire-c', 'fire-a', 'fire-b'][Math.floor(t * 6 + seed) % 3], wx, ty - 0.03 - Math.abs(slope) * 0.12, lean + Math.sin(t * 2.6 + seed) * 0.08, rnd(i, 8) < 0.5, undefined, Math.min(1, f.char * 1.8 + 0.2), sz * (0.55 + 0.5 * f.char), tall);
          }
        } else if (f.cells) {
          const have = new Set(f.cells.map(([x, y]) => `${x},${y}`));
          for (const [cx, cy] of f.cells) {
            if (cy > reach - 0.1 && cy > 0) continue; const seed = cx * 3.7 + cy * 5.3 + f.n; const a = Math.min(1, f.heat * 1.6);
            for (const k of [0.28, 0.72]) flame(cx + k + 0.08 * Math.sin(seed + k * 9), cy + 0.06, big * (0.8 + 0.3 * Math.sin(seed * 1.7 + k)), seed + k * 11, a);
            if (roofing && !have.has(`${cx},${cy + 1}`)) for (const k of [0.3, 0.7]) flame(cx + k, cy + 0.97, big * (0.6 + 0.5 * f.char), seed + k * 13, Math.min(1, f.char * 1.8 + 0.2));
          }
        }
      }
      // smoke leaning down the street on the wind, thicker the hotter it burns
      const puffs = 7;
      for (let i = 0; i < puffs; i++) {
        const u = (t * 0.2 + i / puffs) % 1; const a = (1 - u) * 0.5 * Math.min(1, (f.out ? 0.5 : f.heat + 0.2)) * f.fade * Math.min(1, u * 8);
        if (a > 0.02) part('smoke', cx + (Math.sin(i * 2.1) * w * 0.3) + u * 2.4, f.top + 0.1 + u * 2.6, 0, false, undefined, a, 0.6 + u * 1.2);
      }
      if (!f.out) { r.moving(false); halo(cx, f.top * 0.5, w + 3, GLOW, f.heat * (0.12 + 0.55 * dark)); r.moving(true); }
    }
    // the water: a stream arcing from the nozzle to the flames
    for (const e of fv.engines) {
      if (!e.spray) continue;
      const hand = e.men.find((q) => q.pose === 'water'); const x0 = hand ? hand.x + hand.dir * 0.25 : e.x + e.dir * 1.5; const y0 = 0.5; const x1 = e.spray.to; const y1 = 0.35 + e.spray.top * 0.45;
      const n = 16;
      for (let i = 0; i < n; i++) { const u = (t * 1.7 + i / n) % 1; part('spray', x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 0.8 * Math.sin(Math.PI * u) * Math.min(1, Math.abs(x1 - x0) / 5 + 0.3), 0, false, undefined, 0.95, 2.4 + 1.2 * u); }
    }
    r.moving(false);
  }
  /** A resident's car standing at its house, small, with its nose to the street. */
  function parkedCar(c) {
    const k = VEHICLES_W[c.kind] ?? 2; const w = 1.25; const h = (PIECES[c.kind].h * w) / PIECES[c.kind].w; r.moving(false);
    sprite(c.kind, c.x - w / 2, c.carport ? 0.01 : 0.0, w, h, painted(c.kind) ? rgb(PAINTS[c.paint]) : undefined, 1, 1, c.flip); r.moving(true);
  }
  /** Someone in a scuffle, a neighbour or an officer: a person in the pose given. */
  function scuffler(p) { person(p.x, p.y, p.dir, lookOf(p.look), p.pose, { phase: p.phase, t: p.t, alpha: p.alpha, ...(String(p.id).startsWith('o') ? { worker: false } : {}) }); }
  /** A work truck, side on: its body, then its wheels turning. Wheels: from the left, facing right. */
  function truck(q) {
    const { w, h } = PIECES[q.kind]; const left = q.x - w / 2; const y = TRUCKS.kerb;
    part(q.kind, q.x, y, 0, q.dir < 0, undefined, q.alpha);
    for (const px of [0.36, 0.76, w - 0.38]) part('wheel-spin', q.dir > 0 ? left + px : left + w - px, y + 0.14, (q.dir * q.rolled) / 0.14, false, undefined, q.alpha, 1.35);
    if (dark > 0.02 && q.state !== 'there') { r.moving(false); halo(q.x + q.dir * (w / 2 - 0.05), y + 0.3, 0.34, HEAD, dark * q.alpha); r.moving(true); }
  }
  // ---- wheelchairs ----
  /** The lady in blue, who faces one way and rolls the other, pushing with the near foot; the far one rests. */
  function lady(a) {
    const face = -a.dir; const flip = face < 0; const stroke = pushStroke(a.phase); const hip = 0.2;
    const k = PEOPLE_SIZE; const at = (f) => a.x + face * f * k; const roll = (a.dir * a.rolled) / (0.12 * k);
    const effort = a.state === 'go' && stroke.pushing ? Math.sin((Math.PI * a.phase) / STROKE.push) : 0;
    person(a.x, a.y, face, LADY, 'seated', { seat: {
      hip, lean: 0.03 + 0.1 * effort, tilt: a.state === 'look' ? -0.35 : 0.06, glance: a.glance,
      near: legTo(stroke.foot, SOLE + stroke.lift - hip), far: legTo(0.2, 0.075 + SOLE - hip), armNear: [0.12, 1.15 + 0.1 * effort], armFar: [0.08, 1.05],
      frame: () => { part('wc-wheel', at(-0.062), a.y + 0.132 * k, roll, false, SHADED, 1, k); part('wc-frame', a.x, a.y, 0, flip, undefined, 1, k); },
      side: () => { part('wc-caster', at(0.132), a.y + 0.037 * k, roll * 3, false, undefined, 1, k); part('wc-wheel', at(-0.04), a.y + 0.123 * k, roll, false, undefined, 1, k); },
    } });
  }
  function powered(p, alpha) {
    const k = PEOPLE_SIZE; const face = p.dir; const flip = face < 0; const hip = 0.215; const at = (f) => p.x + face * f * k; const roll = (face * p.gone) / (0.085 * k);
    const shell = SHELLS[p.id % SHELLS.length]; const looking = p.state === 'look';
    const foot = legTo(0.2, 0.052 + SOLE - hip); const who = lookOf(p.look);
    person(p.x, p.y, face, who, 'seated', { alpha, size: 1 / who.tall, t: m.t + p.id, seat: {
      hip, lean: -0.05, tilt: looking ? -0.35 : 0.02, near: foot, far: legTo(0.19, 0.056 + SOLE - hip), armNear: [0.22, 1.35], armFar: [0.15, 1.2],
      frame: () => { part('pc-wheel', at(-0.03), p.y + 0.095 * k, roll, false, SHADED, alpha, k); part('pc-base', p.x, p.y, 0, flip, shell, alpha, k); part('pc-seat', p.x, p.y, 0, flip, undefined, alpha, k); },
      side: () => { part('wc-caster', at(-0.125), p.y + 0.037 * k, roll * 2, false, undefined, alpha, k); part('wc-caster', at(0.14), p.y + 0.037 * k, roll * 2, false, undefined, alpha, k); part('pc-wheel', at(0.005), p.y + 0.085 * k, roll, false, undefined, alpha, k); },
      arm: () => part('pc-arm', at(0.0), p.y + 0.258 * k, 0, flip, undefined, alpha, k),
    } });
  }

  const AFOOT = new Set(['walk', 'board', 'cross', 'leave', 'enter', 'emerge', 'rejoin']);
  /** A child on the swings, the dip or the rocket, or a grown-up at a table, a bench, the memorial or the garden. */
  function playing(p, alpha, size) {
    const a = playAt(p.play.mode, p.timer + p.id * 0.37); const f = p.play.flip ? -1 : 1; const who = lookOf(p.look);
    const x = p.x + a.dx * f; const y = p.y + a.dy; const dir = a.dir ? a.dir * f : p.dir; const t = m.t + p.id; const opts = { t, alpha, size };
    if (a.pose === 'swing') {
      const s = a.sway; person(x, y, dir, who, 'seated', { ...opts, seat: { hip: 0.17, lean: -0.1 + 0.3 * s, tilt: 0, near: [1.3 + 0.3 * s, 0.1 + 0.5 * Math.max(0, -s)], far: [1.2 + 0.25 * s, -0.1], armNear: [0.1, 1.1], armFar: [0.05, 1.0], glance: false, frame() {}, side() {} } });
    } else if (a.pose === 'walk') person(x, y, dir, who, 'walk', { ...opts, phase: (p.timer * 1.4) % 1 });
    else person(x, y, dir, who, a.pose === 'climb' ? 'lean' : a.pose, opts);
  }
  function pedestrian(p) {
    const alpha = Math.max(0, Math.min(1, p.fade)); const view = facing(p);
    if (p.state === 'inside') return;
    // nearer the road, a little bigger (and a child is smaller)
    const size = (1 + Math.max(0, ROWS[1] - p.y) * 0.075) * (p.kid ? 0.68 : 1);
    if (p.state === 'visit' && p.act === 'do') return playing(p, alpha, size);
    if (p.state === 'use') return person(p.x, p.y, p.dir, lookOf(p.look), p.use.pose, { t: m.t + p.id, alpha, size });
    if (p.chair) return view ? chairOn(p, view, alpha, size) : powered(p, alpha);
    if (view) return faceOn(p.x, p.y, lookOf(p.look), view, { phase: p.phase, walking: p.state === 'cross', alpha, size });
    person(p.x, p.y, p.dir, lookOf(p.look), AFOOT.has(p.state) ? 'walk' : p.state === 'look' ? 'look' : 'stand', { phase: p.phase, t: m.t + p.id, alpha: Math.max(0, Math.min(1, p.fade)), size });
  }

  // ---- birds ----
  function bird(b) {
    // (one about to take off still sits for a moment)
    const airborne = b.state === 'fly' && b.flight.age > 0; const dir = b.dir; const flip = dir < 0;
    const wing = airborne ? 0.75 + 1.05 * Math.sin(b.flap * 2 * Math.PI) : 0;
    const peck = !airborne && b.act === 'peck' ? Math.max(0, Math.sin((m.t + b.seed * 7) * 6.5)) : 0;
    // head down in a bin, rummaging
    const dig = !airborne && b.on === 'bin' && b.act === 'feed' ? 0.84 + 0.16 * Math.sin((m.t + b.seed * 5) * 7.5) : 0;
    const hop = !airborne && b.act === 'walk' && b.kind !== 'ibis' ? 0.028 * Math.abs(Math.sin(b.flap * 2 * Math.PI)) : 0;
    if (b.kind === 'ibis') {
      const step = !airborne && b.act === 'walk' ? 0.38 * Math.sin(b.flap * 2 * Math.PI) : 0;
      const hipY = b.y + 0.132 - dig * 0.035;
      for (const side of [-1, 1]) part('ibis-leg', b.x + dir * side * 0.022, hipY, airborne ? dir * (1.35 + side * 0.08) : -dir * side * step, flip, undefined, 1);
      part('ibis-neck', b.x + dir * 0.09, hipY + 0.045 - dig * 0.02, dir * (airborne ? 1.15 : dig ? dig * 2.75 : peck * 1.75), flip);
      part('ibis-body', b.x, hipY + 0.015, airborne ? 0 : dir * (dig * 0.55 + peck * 0.22), flip);
      if (airborne) part('ibis-wing', b.x + dir * 0.06, hipY + 0.06, dir * wing, flip);
      return;
    }
    part(b.kind, b.x, b.y + hop, dir * peck * 0.62, flip);
    if (airborne) part(`${b.kind}-wing`, b.x + dir * 0.025, b.y + hop + 0.085, dir * wing, flip);
  }

  // ---- the building site ----
  function crane(c) {
    const up = c.up * c.up * (3 - 2 * c.up); const high = c.h * up; if (high < 0.2) return;
    const alpha = Math.min(1, c.up * 3);
    for (let y = 0; y < high - 0.01; y += 1) part('crane-mast', c.x, y, 0, false, undefined, alpha, 1, Math.min(1, high - y));
    // (a jib swinging round, seen from the side, grows shorter and longer)
    const dir = c.dir; const long = 5.4 * (0.74 + 0.26 * Math.cos(c.t * 0.22)); const back = long * 0.38; const deck = high + 0.12;
    for (let i = 0; i < long - 0.01; i++) part('crane-jib', c.x + dir * i, deck, 0, dir < 0, undefined, alpha, 1, 1, Math.min(1, long - i));
    for (let i = 0; i < back - 0.01; i++) part('crane-jib', c.x - dir * i, deck, 0, dir > 0, undefined, alpha, 1, 1, Math.min(1, back - i));
    part('crane-weight', c.x - dir * (back - 0.3), deck, 0, false, undefined, alpha);
    const peak = deck + 1.05;
    part('crane-apex', c.x, deck + 0.28, 0, false, undefined, alpha);
    rope(c.x, peak, c.x + dir * long * 0.82, deck + 0.28, alpha); rope(c.x, peak, c.x - dir * (back - 0.1), deck + 0.26, alpha);
    part('crane-cab', c.x + dir * 0.12, deck - 0.42, 0, dir < 0, undefined, alpha);
    const along = c.x + dir * long * (0.4 + 0.52 * (0.5 + 0.5 * Math.sin(c.t * 0.34)));
    const low = Math.min((c.over ?? 0) + 0.65, deck - 0.9); const hook = low + (deck - 0.75 - low) * (0.5 + 0.5 * Math.sin(c.t * 0.55));
    part('crane-trolley', along, deck, 0, false, undefined, alpha);
    rope(along, deck - 0.08, along, hook, alpha);
    part('crane-hook', along, hook, 0, false, undefined, alpha);
    // loaded on the way down to the roof; empty coming back
    if (Math.cos(c.t * 0.55) < 0.25) part('crane-load', along, hook - 0.16, 0, false, undefined, alpha);
    if (dark > 0.02) { r.moving(false); if (c.t % 2.2 < 1.2) halo(c.x, peak - 0.04, 0.55, TAIL, dark * alpha); halo(c.x + dir * 0.18, deck - 0.2, 1.1, WINDOW, dark * alpha * 0.4); r.moving(true); }
  }

  return {
    /** Before a frame: what there is, and which part of the street is on screen. */
    set(motion, world_, pace_, left, right, lamps_ = 0, brawl = null, parked_ = [], fire = null, clean = null) {
      bv = brawl; fv = fire; cv = clean; parked = parked_; m = motion; world = world_; pace = pace_; dark = Math.max(0, Math.min(1, (lamps_ - 0.15) / 0.7));
      out = new Map(); for (const q of folk(m, world, pace, left, right)) out.set(q.id, q);
      site = crew(m, world);
      lampAt = world.crossings.filter((c) => c.lights);
    },
    /** At the start of the layer's drawing, handed the way to place things. */
    begin(tools) { ({ r, X, Y, z, seen, sprite } = tools); },
    /** Just before a piece of the street is drawn: whoever is behind it, on a balcony, behind a parapet or among the
     *  roof chairs. */
    behind(it) {
      // an ibis at a bin is drawn first, so that the bin hides its head when it is down inside
      if (z >= 9 && it.piece.endsWith('bin')) {
        const b = m.birds.find((o) => o.state === 'sit' && o.on === 'bin' && o.bin === it.id);
        if (b) { r.moving(true); bird(b); part('ibis-scraps', it.x + it.w / 2 + b.dir * 0.14, it.y + 0.005, 0, b.dir < 0); r.moving(false); }
        return;
      }
      const q = out.get(it.id); if (!q || z < 9) return;
      r.moving(true);
      person(q.x, q.y + (q.kind === 'balcony' ? 0.04 : 0), q.dir, lookOf(q.look), q.pose, { t: q.t, alpha: q.alpha, size: q.kind === 'balcony' ? 0.96 : 1 });
      r.moving(false);
    },
    /** Just after a set of traffic lights is drawn: the lamp that is lit now. */
    lights(it) {
      const mid = it.x + it.w / 2; const c = lampAt.find((q) => Math.abs(q.x - mid) < 2.3); if (!c) return;
      const colour = lamp(c.x, m.t);
      const up = (v) => it.y + it.h * (1 - v / 1.75); const k = it.w / 0.3; const where = colour === 'red' ? 0.17 : colour === 'amber' ? 0.33 : 0.49;
      if (colour !== 'red') { r.moving(true); part('lamp-off', mid, up(0.17), 0, false, undefined, 1, k); part(`lamp-${colour}`, mid, up(where), 0, false, undefined, 1, k); r.moving(false); }
      if (dark > 0.02) halo(mid, up(where), 0.65 * k, SIGNAL[colour], dark * 0.85);
    },
    /** Behind the buildings of the front street. */
    cranes() {
      if (!m.cranes.length) return;
      r.moving(true); for (const c of m.cranes) if (seen(c.x - 6, -1, 12, c.h + 3)) crane(c); r.moving(false);
    },
    /** On the faces and roofs of the buildings. */
    onWalls() {
      for (const q of site.men) if (q.plank !== undefined && seen(q.plank, q.y - 0.2, 1, 1)) sprite('plank', q.plank - 0.02, q.y - 0.075, 1.04, 0.08, undefined, q.alpha);
      r.moving(true);
      for (const h of site.hoists) {
        if (!seen(h.x - 0.4, 0, 0.9, h.h + 1)) continue;
        for (let y = 0; y < h.h - 0.01; y += 1) part('hoist-rail', h.x, y, 0, false, undefined, h.alpha, 1, Math.min(1, h.h - y));
        part('hoist-deck', h.x + 0.02, 0.03 + h.at * (h.h - 0.55), 0, false, undefined, h.alpha);
      }
      if (z >= 9) {
        for (const q of site.men) if (seen(q.x - 0.5, q.y, 1, 1)) person(q.x, q.y, q.dir, lookOf(q.look), q.pose, { phase: q.t * 0.9, t: q.t, alpha: q.alpha, worker: true });
      }
      r.moving(false);
    },
    /** Along the footpath: people, and birds on the ground, the further ones first. */
    footpath() {
      if (z < 9) return;
      const list = [];
      for (const p of m.walkers) if (p.y > -0.6 && seen(p.x - 0.4, p.y, 0.8, 0.8)) list.push([p.y, p, pedestrian]);
      for (const b of m.birds) if (b.state === 'sit' && b.on === 'ground' && seen(b.x - 0.3, b.y, 0.6, 0.6)) list.push([b.y, b, bird]);
      if (m.lady && seen(m.lady.x - 0.4, m.lady.y, 0.8, 0.8)) list.push([m.lady.y, m.lady, lady]);
      for (const c of parked) if (seen(c.x - 0.7, 0, 1.4, 0.6)) list.push([0.02, c, parkedCar]);
      if (bv) for (const p of [...bv.fighters, ...(bv.neighbour ? [bv.neighbour] : []), ...bv.officers]) if (seen(p.x - 0.5, p.y, 1, 0.9)) list.push([p.y, p, scuffler]);
      if (!list.length) return;
      list.sort((a, b) => b[0] - a[0]);
      r.moving(true); for (const [, q, draw] of list) draw(q); r.moving(false);
    },
    /** On the road: both lanes, and whoever is crossing, the further ones first. */
    road() {
      const list = [];
      for (const v of m.vehicles) if (seen(v.x - v.w / 2, LANES[v.lane].y, v.w, 1.5)) list.push([LANES[v.lane].y, v, vehicle]);
      for (const p of m.walkers) if (p.y <= -0.6 && seen(p.x - 0.4, p.y, 0.8, 0.8)) list.push([p.y, p, pedestrian]);
      for (const q of m.trucks) if (seen(q.x - 1.3, TRUCKS.kerb, 2.6, 1.4)) list.push([TRUCKS.kerb, q, truck]);
      if (bv?.car && seen(bv.car.x - 1.2, bv.car.y, 2.4, 1.2)) list.push([bv.car.y, bv.car, policeCar]);
      if (cv) { for (const d of cv.dozers) if (seen(d.x - 1.4, 0, 2.8, 1.2)) list.push([0.02, d, dozer]); for (const q of cv.trucks) if (seen(q.x - 3, q.y, 6, 1.5)) list.push([q.y, q, semi]); }
      if (fv) for (const e of fv.engines) { if (seen(e.x - 2.4, e.y, 4.8, 1.6)) list.push([e.y, e, fireEngine]); for (const q of e.men) if (seen(q.x - 0.5, q.y, 1, 0.9)) list.push([-0.6, q, fireman]); }
      list.sort((a, b) => b[0] - a[0]);
      for (const [, q, draw] of list) { if (draw !== vehicle) r.moving(true); draw(q); }
      r.moving(false);
    },
    /** Flames, water and smoke over a burning building. */
    blaze,
    /** Over everything on the front street: birds in trees, on roofs and wires, and in the air. */
    air() {
      if (z < 9) return;
      r.moving(true);
      for (const b of m.birds) if ((b.state === 'fly' || (b.state === 'sit' && b.on !== 'ground' && b.on !== 'bin')) && seen(b.x - 0.3, b.y - 0.1, 0.6, 0.6)) bird(b);
      r.moving(false);
    },
  };
}

// Draws everything that moves, at the right depth among the pieces of the front street. Where it all is, and what it is
// doing, comes from core/motion.js; this only poses and places the pieces.
import { PIECES } from '../core/pieces.js';
import { LANES, LEG, appearance, legPose, folk, crew, lamp, ROWS } from '../core/motion.js';
import { PAINTS, painted } from '../core/street.js';
import { rgb } from './gl.js';

const SKIN = ['#f0c9a8', '#e2ab84', '#bd8560', '#8d5f40', '#f8dcc6'];
const HAIR = ['#4a362c', '#7a5535', '#d8a860', '#2c2830', '#c4c0bc', '#b0532f'];
const SHIRT = ['#c05a4e', '#5f8fb4', '#eaddb6', '#6f9470', '#8f98a8', '#d4a948', '#85505a', '#e0906c', '#f4f1e8'];
const TROUSER = ['#47526a', '#6a584c', '#8c8274', '#3a4054', '#9a8862', '#586b60'];
/** The far arm and leg are in shadow. */
const shades = new Map(); const dim = (hex) => { let c = shades.get(hex); if (!c) { const { r, g, b } = rgb(hex); shades.set(hex, c = { r: r * 0.7, g: g * 0.7, b: b * 0.74 }); } return c; };
const looks = new Map(); const lookOf = (seed) => { let a = looks.get(seed); if (!a) { if (looks.size > 3000) looks.clear(); looks.set(seed, a = appearance(seed)); } return a; };

const SOLE = 0.014; // how far a shoe reaches below the ankle
const CHEST = 0.165; const NECK = 0.182; const ARM = 0.092; const STAND = (LEG.thigh + LEG.shin) * 0.975;
/** Wheels of each vehicle, from the top left of its piece facing right: [x, ...], y, and radius. */
const WHEELS = { 'car-sedan': [[0.4, 1.62], 0.6, 0.135], 'car-ute': [[0.4, 1.67], 0.62, 0.135], 'car-wagon': [[0.4, 1.57], 0.64, 0.135], 'car-van': [[0.42, 1.68], 0.84, 0.135], 'car-taxi': [[0.4, 1.62], 0.72, 0.135], 'car-bus': [[0.68, 3.12], 1.2, 0.18], 'car-bike': [[0.18, 0.72], 0.45, 0.125] };
/** Where a driver's head and shoulders show: from the top left, facing right. */
const SEATS = { 'car-sedan': [1.2, 0.345], 'car-ute': [1.42, 0.36], 'car-wagon': [1.2, 0.38], 'car-van': [1.6, 0.43], 'car-taxi': [1.2, 0.455], 'car-bus': [3.76, 0.68] };

export function createMovers() {
  let r; let X; let Y; let z; let seen; let sprite;
  let m = null; let world = null; let pace = 1;
  let out = new Map(); let site = { men: [], hoists: [] }; let lampAt = [];

  /** A moving piece pinned at (wx, wy), turned (clockwise on the screen) and mirrored about its pivot. */
  function part(name, wx, wy, angle = 0, flip = false, tint = undefined, alpha = 1, size = 1, tall = 1, wide = 1) {
    const def = PIECES[name]; const p = r.movers[name]; const [ox, oy] = def.pivot;
    const cos = angle ? Math.cos(angle) : 1; const sin = angle ? Math.sin(angle) : 0; const sx = X(wx); const sy = Y(wy); const kx = (flip ? -1 : 1) * size * wide * z; const ky = size * tall * z;
    const ax = (p.l * def.w - ox) * kx; const bx = (p.r * def.w - ox) * kx; const ay = (p.t * def.h - oy) * ky; const by = (p.b * def.h - oy) * ky;
    r.quad(sx + ax * cos - ay * sin, sy + ax * sin + ay * cos, sx + bx * cos - ay * sin, sy + bx * sin + ay * cos, sx + bx * cos - by * sin, sy + bx * sin + by * cos, sx + ax * cos - by * sin, sy + ax * sin + by * cos, p.u0, p.v0, p.u1, p.v1, typeof tint === 'string' ? rgb(tint) : tint, alpha);
  }
  /** A cable or rope from one point to another. */
  const rope = (ax, ay, bx, by, alpha = 1) => part('crane-line', ax, ay, Math.atan2(ax - bx, ay - by), false, undefined, alpha, 1, Math.hypot(bx - ax, by - ay));

  /** A person, feet at (x, y). pose: walk, stand, look, lean, wave, drink, water, hammer, sit, pedal or ride. */
  function person(x, y, dir, who, pose, { phase = 0, t = 0, alpha = 1, size = 1, worker = false, helmet = false, pedal = null } = {}) {
    const s = size * who.tall; const flip = dir < 0;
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
    // (standing and walking, the soles rest on the ground)
    const lift = pose === 'pedal' || pose === 'ride' || pose === 'sit' ? 0 : SOLE;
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
    arm(armFar, true); leg(legFar, true); leg(legNear, false);
    const [hx, hy] = at(0, hip);
    if (bare) part('p-skirt', hx, hy + 0.012 * s, -dir * (legNear[0] + legFar[0]) * 0.35, flip, shirt === SHIRT[who.shirt] ? TROUSER[(who.legs + 2) % TROUSER.length] : shirt, alpha, s);
    part('p-torso', hx, hy, dir * lean, flip, shirt, alpha, s);
    if (worker) part('p-vest', hx, hy, dir * lean, flip, undefined, alpha, s);
    const [nx, ny] = at(trunk[0] * NECK, hip + trunk[1] * NECK); const turn = dir * (lean * 0.35 + tilt);
    part('p-head', nx, ny, turn, flip, skin, alpha, s);
    part(`p-hair-${worker || helmet ? 'short' : who.style}`, nx, ny, turn, flip, HAIR[who.hair], alpha, s);
    const hat = worker ? 'hard' : helmet ? null : who.hat; if (hat) part(`p-hat-${hat}`, nx, ny, turn, flip, undefined, alpha, s);
    // riders wear a helmet of their own colour
    if (helmet) part('p-helmet', nx, ny, turn, flip, SHIRT[(who.shirt + 4) % SHIRT.length], alpha, s);
    const hand = arm(armNear, false);
    const [px, py] = at(...hand);
    if (pose === 'hammer') part('p-hammer', px, py, dir * (armNear[1] - 0.9), flip, undefined, alpha, s);
    else if (who.bag && !worker && (walking || pose === 'stand')) part('p-bag', px, py, 0, flip, undefined, alpha, s);
  }

  // ---- traffic ----
  function vehicle(v) {
    const { dir, y } = LANES[v.lane]; const left = v.x - v.w / 2;
    if (v.kind === 'bicycle') {
      r.moving(true);
      part('ride-bicycle', v.x, y, 0, dir < 0, PAINTS[v.paint], 1);
      const turn = v.rolled / 0.1; const hip = 0.345; const back = -0.09;
      // each foot goes round with its pedal, and the knee follows
      const bend = (a) => {
        const dx = -0.02 + 0.065 * Math.cos(a) - back; const dy = 0.14 - 0.065 * Math.sin(a) - hip; const d = Math.min(0.279, Math.hypot(dx, dy));
        const knee = Math.atan2(dy, dx) + Math.acos(Math.max(-1, Math.min(1, d / 0.28)));
        const kx = 0.14 * Math.cos(knee); const ky = 0.14 * Math.sin(knee); return [Math.atan2(kx, -ky), Math.atan2(dx - kx, -(dy - ky))];
      };
      person(v.x + dir * back, y, dir, lookOf(v.seed), 'pedal', { helmet: true, pedal: { hip, near: bend(turn), far: bend(turn + Math.PI) }, size: 1 });
      return;
    }
    const name = dir < 0 && v.kind === 'car-bus' ? 'car-bus-back' : dir < 0 && v.kind === 'car-taxi' ? 'car-taxi-back' : v.kind;
    const h = PIECES[v.kind].h;
    if (name !== v.kind) { r.moving(true); part(name, v.x, y); } else { r.moving(false); sprite(v.kind, left, y, v.w, h, painted(v.kind) ? rgb(PAINTS[v.paint]) : undefined, 1, 1, dir < 0); r.moving(true); }
    const across = (px) => (dir > 0 ? left + px : left + v.w - px);
    const seat = SEATS[v.kind]; if (seat) part('p-driver', across(seat[0]), y + h - seat[1], 0, dir < 0);
    const [xs, wy, radius] = WHEELS[v.kind]; for (const px of xs) part('wheel-spin', across(px), y + h - wy, (dir * v.rolled) / radius, false, undefined, 1, radius / 0.135);
    if (v.kind === 'car-bike') person(v.x - dir * 0.14, y + 0.17, dir, lookOf(v.seed), 'ride', { helmet: true });
    if (v.door > 0 && dir > 0) {
      const x0 = left + 3.04; const foot = y + h - 1.14; const k = 1 - 0.76 * v.door;
      part('bus-doorway', x0, foot, 0, false, undefined, Math.min(1, v.door * 3));
      part('bus-leaf', x0, foot, 0, false, undefined, 1, 1, 1, k); part('bus-leaf', x0 + 0.56 - 0.28 * k, foot, 0, false, undefined, 1, 1, 1, k);
    }
  }
  const AFOOT = new Set(['walk', 'board', 'cross', 'leave']);
  function pedestrian(p) {
    // nearer the road, a little bigger
    const size = 1 + Math.max(0, ROWS[1] - p.y) * 0.075;
    person(p.x, p.y, p.dir, lookOf(p.look), AFOOT.has(p.state) ? 'walk' : p.state === 'look' ? 'look' : 'stand', { phase: p.phase, t: m.t + p.id, alpha: Math.max(0, Math.min(1, p.fade)), size });
  }

  // ---- birds ----
  function bird(b) {
    // (one about to take off still sits for a moment)
    const airborne = b.state === 'fly' && b.flight.age > 0; const dir = b.dir; const flip = dir < 0;
    const wing = airborne ? 0.75 + 1.05 * Math.sin(b.flap * 2 * Math.PI) : 0;
    const peck = !airborne && b.act === 'peck' ? Math.max(0, Math.sin((m.t + b.seed * 7) * 6.5)) : 0;
    const hop = !airborne && b.act === 'walk' && b.kind !== 'ibis' ? 0.028 * Math.abs(Math.sin(b.flap * 2 * Math.PI)) : 0;
    if (b.kind === 'ibis') {
      const step = !airborne && b.act === 'walk' ? 0.38 * Math.sin(b.flap * 2 * Math.PI) : 0;
      const hipY = b.y + 0.132;
      for (const side of [-1, 1]) part('ibis-leg', b.x + dir * side * 0.022, hipY, airborne ? dir * (1.35 + side * 0.08) : -dir * side * step, flip, undefined, 1);
      part('ibis-neck', b.x + dir * 0.09, hipY + 0.045, dir * (airborne ? 1.15 : peck * 1.75), flip);
      part('ibis-body', b.x, hipY + 0.015, airborne ? 0 : dir * peck * 0.22, flip);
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
  }

  return {
    /** Before a frame: what there is, and which part of the street is on screen. */
    set(motion, world_, pace_, left, right) {
      m = motion; world = world_; pace = pace_;
      out = new Map(); for (const q of folk(m, world, pace, left, right)) out.set(q.id, q);
      site = crew(m, world);
      lampAt = world.crossings.filter((c) => c.lights);
    },
    /** At the start of the layer's drawing, handed the way to place things. */
    begin(tools) { ({ r, X, Y, z, seen, sprite } = tools); },
    /** Just before a piece of the street is drawn: whoever is behind it, on a balcony, behind a parapet or among the
     *  roof chairs. */
    behind(it) {
      const q = out.get(it.id); if (!q || z < 9) return;
      r.moving(true);
      person(q.x, q.y + (q.kind === 'balcony' ? 0.04 : 0), q.dir, lookOf(q.look), q.pose, { t: q.t, alpha: q.alpha, size: q.kind === 'balcony' ? 0.96 : 1 });
      r.moving(false);
    },
    /** Just after a set of traffic lights is drawn: the lamp that is lit now. */
    lights(it) {
      const mid = it.x + it.w / 2; const c = lampAt.find((q) => Math.abs(q.x - mid) < 2.3); if (!c) return;
      const colour = lamp(c.x, m.t); if (colour === 'red') return;
      const up = (v) => it.y + it.h * (1 - v / 1.75); const k = it.w / 0.3;
      r.moving(true); part('lamp-off', mid, up(0.17), 0, false, undefined, 1, k); part(`lamp-${colour}`, mid, up(colour === 'amber' ? 0.33 : 0.49), 0, false, undefined, 1, k); r.moving(false);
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
      for (const p of m.walkers) if (p.y > -0.6 && seen(p.x - 0.4, p.y, 0.8, 0.8)) list.push([p.y, p, false]);
      for (const b of m.birds) if (b.state === 'sit' && b.on === 'ground' && seen(b.x - 0.3, b.y, 0.6, 0.6)) list.push([b.y, b, true]);
      if (!list.length) return;
      list.sort((a, b) => b[0] - a[0]);
      r.moving(true); for (const [, q, isBird] of list) if (isBird) bird(q); else pedestrian(q); r.moving(false);
    },
    /** On the road: both lanes, and whoever is crossing, the further ones first. */
    road() {
      const list = [];
      for (const v of m.vehicles) if (seen(v.x - v.w / 2, LANES[v.lane].y, v.w, 1.5)) list.push([LANES[v.lane].y, v, true]);
      for (const p of m.walkers) if (p.y <= -0.6 && seen(p.x - 0.4, p.y, 0.8, 0.8)) list.push([p.y, p, false]);
      list.sort((a, b) => b[0] - a[0]);
      for (const [, q, isVehicle] of list) if (isVehicle) vehicle(q); else { r.moving(true); pedestrian(q); }
      r.moving(false);
    },
    /** Over everything on the front street: birds in trees, on roofs and wires, and in the air. */
    air() {
      if (z < 9) return;
      r.moving(true);
      for (const b of m.birds) if ((b.state === 'fly' || (b.state === 'sit' && b.on !== 'ground')) && seen(b.x - 0.3, b.y - 0.1, 0.6, 0.6)) bird(b);
      r.moving(false);
    },
  };
}

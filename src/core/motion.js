// Everything that moves on the front street: traffic on the road, people on the footpath, balconies and roofs, birds,
// and the workers, cranes and hoists that turn up where you are building. Rules and seeded chance only: no drawing and
// no browser here. Distances are in blocks (one window bay by one floor), times in seconds, y upwards from the footpath.
import { WIDTH } from './city.js';
import { unit } from './random.js';
import { box } from './shapes.js';
import { isLot, widthOf } from './lots.js';
import { PLAY, DOORSTEP, placesOf } from './interact.js';
import { streetAt, MORNING } from './daylight.js';

/** Trucks that come to a building site: where each stands (by the kerb), how fast it drives, from how far off, and
 *  the blocks put up before a second one is sent. */
export const TRUCKS = { kerb: -1.16, speed: 2.4, from: 12, second: 6, most: 4, linger: 3 };
export const TRUCK_KINDS = { 'truck-flatbed': 2.4, 'truck-mixer': 2.4, 'truck-tipper': 2.3 };
/** How busy each setting is, beside Steady. Still holds everything where it is. */
export const PACES = { still: 0, calm: 0.45, steady: 1, busy: 1.9 };

/** The two lanes, by the height of a vehicle's wheels. Australians drive on the left: seen from across the street, the
 *  far lane goes right and the near lane left. */
export const LANES = [{ y: -1.5, dir: 1 }, { y: -1.97, dir: -1 }];
const ENDS = 8; // traffic comes and goes this far past the ends of the district
export const VEHICLES = {
  'car-sedan': { w: 2, speed: 2.6, share: 28 }, 'car-wagon': { w: 1.95, speed: 2.5, share: 16 }, 'car-ute': { w: 2.05, speed: 2.4, share: 16 }, 'car-van': { w: 2.1, speed: 2.3, share: 10 },
  'car-taxi': { w: 2, speed: 2.8, share: 8 }, 'car-bus': { w: 4, speed: 2, share: 10 }, 'car-bike': { w: 0.9, speed: 3.1, share: 6 }, bicycle: { w: 0.75, speed: 1.25, share: 6 },
};
export const PAINT_COUNT = 7;
export const BUS_WAIT = 4.6;
/** Crossing lights: green, amber, then red for the cars while people walk over. */
export const CYCLE = { green: 13, amber: 2, red: 8 };
const ROUND = CYCLE.green + CYCLE.amber + CYCLE.red;
export const lamp = (x, t) => { const at = (t + unit('lights', x) * ROUND) % ROUND; return at < CYCLE.green ? 'green' : at < CYCLE.green + CYCLE.amber ? 'amber' : 'red'; };

/** Footpath rows (two, so that people pass one another) and how long a step is. */
export const ROWS = [-0.16, -0.33];
export const STEP = 0.17;
/** How large people are drawn beside the first stand-ins: a little smaller, to suit the height of a floor. Their steps
 *  shorten with them. */
export const PEOPLE_SIZE = 0.85;
const MOST_WALKERS = 44;

export const BIRD_KINDS = ['ibis', 'pigeon', 'magpie', 'lorikeet'];
const GROUND = -0.38;

// how long the people and machines of a building site stay after the last block goes in
export const WORKERS_STAY = 16;
export const HOIST_STAY = 24;
export const CRANE_STAY = 30;
export const CRANE_RISE = 1.8;
export const CRANE_AFTER = 4; // blocks put up close together before a crane comes
export const MOST_CRANES = 2;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * (3 - 2 * t);

// ---- what there is to move among ----
const BALCONY = /^(balc|side)-/;
const FLAT_TOPS = new Set(['top-flats', 'top-office', 'top-brick', 'top-flats-eave', 'top-flats-breeze', 'top-brick-balusters']);
const TERRACES = new Set(['roof-chairs', 'roof-umbrella', 'roof-plants']);

/** What the moving things need to know about the front street, from its dressing (see dress.js). */
export function worldOf(dressed, city) {
  // tops: floors of blocks in each bay; heights: the same, with Pen and Quick buildings counted (for cranes)
  const w = { balconies: [], roofs: [], terraces: [], stops: [], crossings: [], trees: [], bins: [], wires: [], planks: [], built: [], tops: new Map(), heights: new Map(), spots: [], doors: [], play: [] };
  for (const it of dressed.items) {
    const p = it.piece; const mid = it.x + it.w / 2;
    // (a person's feet: on the floor of the balcony, or on the roof behind its parapet)
    if (!it.front && BALCONY.test(p) && p !== 'balc-planter') w.balconies.push({ id: it.id, x: it.x, w: it.w, y: it.y + 0.05 });
    else if (!it.front && FLAT_TOPS.has(p)) w.roofs.push({ id: it.id, x: it.x, w: it.w, y: it.y, h: it.h });
    else if (TERRACES.has(p)) w.terraces.push({ id: it.id, x: it.x, w: it.w, y: it.y });
    else if (p === 'bus-stop') w.stops.push(mid);
    else if (p === 'road-crossing' || p === 'post-lights') w.crossings.push({ x: mid, lights: p === 'post-lights' });
    else if (it.front && p.startsWith('tree-')) w.trees.push({ x: mid, y: it.y + it.h * 0.86, w: it.w });
    // (the rim of each bin, where an ibis can stand)
    else if (p === 'street-bin' || p === 'foot-bin' || p === 'alley-bin') w.bins.push({ id: it.id, x: mid, y: it.y + it.h });
    else if (p === 'power-wires') w.wires.push({ x0: it.x, x1: it.x + it.w, y: it.y, h: it.h });
  }
  // lights beside a crossing work it
  w.crossings.sort((a, b) => a.x - b.x);
  for (let i = w.crossings.length - 2; i >= 0; i--) {
    const a = w.crossings[i]; const b = w.crossings[i + 1];
    if (b.x - a.x < 2.2) { const painted = a.lights ? b : a; w.crossings.splice(i, 2, { x: painted.x, lights: a.lights || b.lights }); }
  }
  for (const s of dressed.supports ?? []) for (const part of s.parts) if (part.part === 'plank' && part.bx - part.ax >= 0.9) w.planks.push({ x0: part.ax, x1: part.bx, y: part.ay });
  const ground = new Set();
  for (const c of city.cells.values()) if (c.layer === 0) { if (c.y === 0) ground.add(c.x); w.tops.set(c.x, Math.max(w.tops.get(c.x) ?? 0, c.y + 1)); }
  for (const [x, high] of w.tops) w.heights.set(x, high);
  for (const b of city.drawn.values()) {
    if (b.layer) continue; const q = box(b.parts.flat());
    for (let x = Math.max(0, Math.floor(q.x0 + 0.3)); x < Math.min(WIDTH, q.x1 - 0.3); x++) { if (q.y0 < 1) ground.add(x); w.heights.set(x, Math.max(w.heights.get(x) ?? 0, Math.ceil(q.y1))); }
  }
  // (houses and parks are places to walk past too, a floor high at most)
  for (const t of city.street?.values() ?? []) {
    if (t.layer || !isLot(t.kind)) continue;
    for (let x = Math.max(0, Math.floor(t.x - widthOf(t) / 2 + 0.3)); x < Math.min(WIDTH, t.x + widthOf(t) / 2 - 0.3); x++) { ground.add(x); w.heights.set(x, Math.max(w.heights.get(x) ?? 0, 1)); }
  }
  // what there is to do: places to stop, doors to go in by, and playgrounds
  Object.assign(w, placesOf(dressed.items, city));
  w.built = [...ground].sort((a, b) => a - b);
  return w;
}
/** How high a point of a wire is, part of the way along it. */
export const wireHeight = (wire, x) => { const t = clamp((x - wire.x0) / (wire.x1 - wire.x0), 0, 1); return wire.y + wire.h * (1 - (0.04 + 0.52 * t * (1 - t)) / 0.4); };

export const createMotion = (seed = 1) => ({ seed, n: 0, t: 0, next: 1, filled: false, day: streetAt(MORNING), vehicles: [], walkers: [], birds: [], sites: [], cranes: [], trucks: [], looks: [], spawnIn: [0, 0] });
const rand = (m) => unit('move', m.seed, m.n++);
const between = (m, a, b) => a + rand(m) * (b - a);
const one = (m, list) => list[Math.floor(rand(m) * list.length)];

// ---- traffic ----
/** How many vehicles a lane holds. An empty street has little to come for. */
export const laneTarget = (world, pace) => Math.round(((WIDTH + ENDS * 2) / (world.built.length ? 16 : 40)) * pace);

function pickKind(m) {
  const all = Object.entries(VEHICLES); let at = rand(m) * all.reduce((s, [, v]) => s + v.share, 0);
  for (const [kind, v] of all) { at -= v.share; if (at <= 0) return kind; }
  return 'car-sedan';
}
function vehicle(m, lane, x, kind = pickKind(m)) {
  const v = VEHICLES[kind];
  return { id: m.next++, kind, lane, x, w: v.w, top: v.speed * between(m, 0.88, 1.1), v: 0, rolled: 0, paint: Math.floor(rand(m) * PAINT_COUNT), wait: 0, door: 0, served: new Set(), seed: rand(m) };
}
const inLane = (m, lane) => { const { dir } = LANES[lane]; return m.vehicles.filter((v) => v.lane === lane).sort((a, b) => (b.x - a.x) * dir); };

/** Is there room to walk over: the cars held at red, or none coming close. */
export function safeToCross(m, c) {
  if (c.lights) return lamp(c.x, m.t) === 'red' && !m.vehicles.some((v) => Math.abs(v.x - c.x) < v.w / 2 + 0.35);
  return !m.vehicles.some((v) => { const ahead = (c.x - v.x) * LANES[v.lane].dir; return v.v > 0.2 ? ahead > -v.w / 2 - 0.35 && ahead < v.w / 2 + 3.6 : Math.abs(v.x - c.x) < v.w / 2 + 0.35; });
}

function traffic(m, dt, world, pace) {
  const target = laneTarget(world, pace * m.day.traffic);
  const crossing = new Set(m.walkers.filter((p) => p.state === 'cross').map((p) => p.at));
  for (const [lane, { dir }] of LANES.entries()) {
    const list = inLane(m, lane);
    for (const [i, v] of list.entries()) {
      let want = v.top; const front = v.x + (dir * v.w) / 2; const ahead = list[i - 1];
      if (ahead) { const gap = (ahead.x - v.x) * dir - (ahead.w + v.w) / 2; if (gap < 2.6) want = Math.min(want, Math.max(0, (gap - 0.45) * 1.5)); }
      for (const c of world.crossings) {
        const short = (c.x - dir * 1.05 - front) * dir; if (short < -0.12 || short > 4.5) continue;
        const colour = c.lights ? lamp(c.x, m.t) : null;
        // (amber lets through whoever is too close to stop)
        if (crossing.has(c.x) || colour === 'red' || (colour === 'amber' && short > 1.3)) want = Math.min(want, Math.max(0, short * 1.4));
      }
      // buses pull up at the stops on our side of the road
      if (v.kind === 'car-bus' && dir > 0 && v.wait <= 0) {
        for (const s of world.stops) {
          const key = Math.round(s * 4); if (v.served.has(key)) continue;
          const short = (s + 1.1 - front) * dir; if (short < -0.3 || short > 5) continue;
          want = Math.min(want, Math.max(0, short * 1.1));
          if (short < 0.12 && v.v < 0.2) { v.served.add(key); v.wait = BUS_WAIT; v.at = s; v.called = false; }
        }
      }
      if (v.wait > 0) {
        want = 0; v.v = 0; v.wait -= dt;
        const open = BUS_WAIT - v.wait; v.door = clamp(Math.min((open - 0.35) / 0.5, (v.wait - 0.3) / 0.5), 0, 1);
        if (!v.called && v.door >= 1) { v.called = true; board(m, v); }
        if (v.wait <= 0) { v.wait = 0; v.door = 0; }
      }
      v.v += clamp(want - v.v, -8 * dt, 1.8 * dt); v.v = Math.max(0, v.v);
      let step = v.v * dt;
      // never into the one ahead
      if (ahead) step = Math.min(step, Math.max(0, (ahead.x - v.x) * dir - (ahead.w + v.w) / 2 - 0.15));
      v.x += dir * step; v.rolled += step;
    }
    // another comes in at the end of the road once there is room
    m.spawnIn[lane] -= dt;
    const entry = dir > 0 ? -ENDS : WIDTH + ENDS;
    if (list.length < target && m.spawnIn[lane] <= 0 && !list.some((v) => Math.abs(v.x - entry) < 6)) {
      m.vehicles.push(Object.assign(vehicle(m, lane, entry), { v: 2 }));
      m.spawnIn[lane] = between(m, 1, 7) / Math.max(0.3, pace * m.day.traffic);
    }
  }
  m.vehicles = m.vehicles.filter((v) => (LANES[v.lane].dir > 0 ? v.x < WIDTH + ENDS + 1 : v.x > -ENDS - 1));
}
/** The doors are open: whoever waits gets on, and now and then someone gets off. */
function board(m, bus) {
  const door = bus.x + bus.w * 0.33;
  for (const p of m.walkers) if (p.state === 'wait' && Math.abs(p.at - bus.at) < 0.01) { p.state = 'board'; p.to = door; p.timer = 0; }
  if (rand(m) < 0.6) m.walkers.push(walker(m, door, { fade: 0, y: ROWS[1] }));
}

// ---- people ----
export const SKINS = 5; export const HAIRS = 6; export const SHIRTS = 9; export const TROUSERS = 6;
/** What someone looks like, from one number between 0 and 1. */
export function appearance(seed) {
  const n = (name, count) => Math.floor(unit(name, seed) * count);
  const skirt = unit('skirt', seed) < 0.36;
  return {
    skin: n('skin', SKINS), hair: n('haircolour', HAIRS), shirt: n('shirt', SHIRTS), legs: n('legs', TROUSERS), skirt,
    style: ['short', 'short', 'long', 'bun'][n('style', 4)], hat: unit('hat', seed) < 0.22 ? (unit('brim', seed) < 0.6 ? 'sun' : 'cap') : null,
    bag: unit('bag', seed) < 0.28, tall: 0.9 + unit('tall', seed) * 0.18,
  };
}
// (chair: 'power' for someone in a powered wheelchair, who goes a little faster than most walk)
function walker(m, x, more = {}) {
  const speed = more.chair ? between(m, 0.48, 0.66) : between(m, 0.3, 0.52); const id = m.next++;
  // (about one in seven is a child, who plays in the park)
  return { id, kid: !more.chair && unit('kid', id) < 0.15, x, y: one(m, ROWS), dir: rand(m) < 0.5 ? -1 : 1, speed, phase: rand(m), state: 'walk', timer: 0, far: between(m, 6, 28), gone: 0, fade: 0, look: rand(m), done: new Set(), ...more };
}
/** How someone is seen: 'front' coming over the road towards us (or waiting to), 'back' going over it away from us,
 *  and otherwise null, from the side. */
export const facing = (p) => (p.state === 'queue' ? 'front' : p.state === 'cross' ? (p.up ? 'back' : 'front') : null);
export const walkerTarget = (world, pace) => (world.built.length ? Math.min(MOST_WALKERS, Math.round((2 + world.built.length * 0.28) * pace)) : 0);
/** How many people in powered wheelchairs are about, besides those walking: one, or two on a crowded street. */
export const chairTarget = (world, pace) => (world.built.length && pace > 0 ? (walkerTarget(world, pace) >= 28 ? 2 : 1) : 0);

// ---- the lady in blue ----
/** The lady in blue moves the chair backwards with one foot: planted near the seat, it pushes out until the leg is nearly straight,
 *  then swings back for the next push while the chair rolls on a little. Seconds a stroke, the share spent pushing, how
 *  far ahead of the hips the foot starts and ends, and how far the chair coasts. */
export const STROKE = { time: 1.7, push: 0.55, from: 0.045, to: 0.2, coast: 0.05 };
const SPAN = STROKE.to - STROKE.from;
export const STRIDE = SPAN + STROKE.coast;
const rolledBy = (u) => (u < STROKE.push ? SPAN * smooth(u / STROKE.push) : SPAN + STROKE.coast * (1 - (1 - (u - STROKE.push) / (1 - STROKE.push)) ** 2));
/** Part of the way through a stroke (0 to 1): how far the chair has rolled, and where the pushing foot is, ahead of the
 *  hips and off the ground. */
export function pushStroke(u) {
  const w = ((u % 1) + 1) % 1; const pushing = w < STROKE.push; const travel = rolledBy(w);
  if (pushing) return { pushing, travel, foot: STROKE.from + travel, lift: 0 };
  const back = (w - STROKE.push) / (1 - STROKE.push);
  return { pushing, travel, foot: STROKE.to - SPAN * smooth(back), lift: 0.045 * Math.sin(Math.PI * back) };
}
export const HOME_ROOM = 5.5; // how far the lady goes from the home stretch of footpath before turning back
export const LADY_ROW = -0.27;
/** Where the lady in blue is to be found: near where you are looking, or the nearest building to there. */
function resident(world, focus) {
  let home = clamp(focus ?? (world.built.length ? world.built[Math.floor(world.built.length / 2)] : WIDTH / 2), 2, WIDTH - 2);
  if (world.built.length) { const near = world.built.reduce((a, b) => (Math.abs(b - home) < Math.abs(a - home) ? b : a)); if (Math.abs(near - home) > 6) home = near; }
  // dir is the way of travel; the lady faces the other way
  return { x: home - 1.5, home, dir: 1, y: LADY_ROW, phase: 0, rolled: 0, state: 'go', timer: 0, until: 0, turn: false, glance: false };
}
function ladysDay(m, dt) {
  const a = m.lady; a.timer += dt; a.glance = false;
  if (a.state !== 'go') { if (a.timer > a.until) { if (a.turn) { a.dir = -a.dir; a.turn = false; } a.state = 'go'; a.timer = 0; } return; }
  // (a look over the shoulder now and then, to see the way)
  a.glance = m.t % 5.2 < 1.2;
  const was = a.phase; const next = was + dt / STROKE.time;
  const moved = (next < 1 ? rolledBy(next) - rolledBy(was) : STRIDE - rolledBy(was) + rolledBy(next - 1)) * PEOPLE_SIZE;
  a.x += a.dir * moved; a.rolled += moved; a.phase = next % 1;
  if (next < 1) return;
  if ((a.x - a.home) * a.dir > HOME_ROOM || (a.dir > 0 ? a.x > WIDTH - 1 : a.x < 1)) { a.state = 'rest'; a.timer = 0; a.until = between(m, 2, 4); a.turn = true; }
  else if (rand(m) < 0.08) { a.state = 'rest'; a.timer = 0; a.until = between(m, 2.5, 6); }
}

function people(m, dt, world, pace) {
  const target = walkerTarget(world, pace * m.day.people);
  const lo = world.built.length ? world.built[0] - 3 : 0; const hi = world.built.length ? world.built.at(-1) + 4 : WIDTH;
  for (const p of m.walkers) {
    p.timer += dt;
    if (p.state !== 'board' && p.state !== 'leave' && p.state !== 'enter' && p.state !== 'inside') p.fade = Math.min(1, p.fade + dt / 0.6);
    if (p.state === 'walk') {
      const was = p.x; const step = p.speed * dt; p.x += p.dir * step; p.gone += step; p.phase = (p.phase + step / (STEP * 2 * PEOPLE_SIZE)) % 1;
      if ((p.x < lo && p.dir < 0) || (p.x > hi && p.dir > 0)) p.dir = -p.dir;
      const passed = (x) => (was - x) * (p.x - x) <= 0;
      // some stop for the bus, some cross over
      for (const s of world.stops) if (!p.chair && passed(s) && !p.done.has(`s${s}`)) { p.done.add(`s${s}`); if (rand(m) < 0.3) { p.state = 'wait'; p.at = s; p.x = s + between(m, -0.45, 0.5); p.timer = 0; } }
      if (p.state === 'walk') for (const c of world.crossings) if (passed(c.x) && !p.done.has(`c${c.x}`)) { p.done.add(`c${c.x}`); if (rand(m) < 0.25) { p.state = 'queue'; p.at = c.x; p.x = c.x + between(m, -0.35, 0.35); p.timer = 0; } }
      // and now and then somebody stops a moment
      if (p.state === 'walk' && rand(m) < dt * 0.018) { p.state = 'stand'; p.timer = 0; p.until = between(m, 1.5, 5); }
      // something to do on the way: stop at a bench or a window, play in the park, pop into a shop
      if (p.state === 'walk' && !p.chair) interact(m, p, world, passed);
      // home, or through a door
      if (p.state === 'walk' && p.gone > p.far) {
        const door = world.doors.find((q) => Math.abs(q.x - p.x) < 2.4);
        if (door && rand(m) < dt * 1.5) goIn(p, door, false);
        else if (world.doors.length ? p.gone > p.far + 9 : world.built.includes(Math.floor(p.x)) || p.gone > p.far + 10) p.state = 'leave';
      }
    } else if (p.state === 'use') {
      if (p.timer > p.until) p.state = 'rejoin';
    } else if (p.state === 'visit') {
      const q = p.play;
      if (p.act === 'to') {
        const dx = q.x - p.x; p.dir = Math.sign(dx) || p.dir; p.x += clamp(dx, -dt * 0.5, dt * 0.5); p.y += clamp(PLAY_Y - p.y, -dt * 0.25, dt * 0.25); p.phase = (p.phase + dt * 1.4) % 1;
        if (Math.abs(dx) < 0.03 && Math.abs(PLAY_Y - p.y) < 0.01) { p.act = 'do'; p.timer = 0; p.dir = q.dir; }
      } else if (p.timer > q.secs) p.state = 'rejoin';
    } else if (p.state === 'rejoin') {
      p.y += clamp(p.row - p.y, -dt * 0.3, dt * 0.3); p.x += p.dir * dt * 0.22; p.phase = (p.phase + dt * 1.4) % 1;
      if (Math.abs(p.row - p.y) < 0.01) { p.y = p.row; p.state = 'walk'; p.use = null; p.play = null; }
    } else if (p.state === 'enter') {
      // across to the door, and in
      const dx = p.door.x - p.x; p.dir = Math.sign(dx) || p.dir; p.x += clamp(dx, -dt * 0.55, dt * 0.55); p.y = Math.min(DOORSTEP, p.y + dt * 0.3);
      if (Math.abs(dx) > 0.05 || p.y < DOORSTEP) p.phase = (p.phase + dt * 1.4) % 1;
      else { p.fade -= dt / 0.5; if (p.fade <= 0) { if (p.back) { p.state = 'inside'; p.timer = 0; p.until = between(m, 7, 24); p.fade = 0; } else p.fade = -1; } }
    } else if (p.state === 'inside') {
      if (p.timer > p.until) { p.state = 'emerge'; p.timer = 0; p.fade = 0; }
    } else if (p.state === 'emerge') {
      p.y = Math.max(p.row, p.y - dt * 0.3); p.phase = (p.phase + dt * 1.4) % 1; if (p.y <= p.row + 0.005) { p.y = p.row; p.state = 'walk'; }
    } else if (p.state === 'stand' || p.state === 'look') {
      if (p.timer > p.until) p.state = 'walk';
    } else if (p.state === 'wait') {
      if (p.timer > 45 || !world.stops.some((s) => Math.abs(s - p.at) < 0.01)) p.state = 'walk';
    } else if (p.state === 'board') {
      p.x += clamp(p.to - p.x, -dt * 0.9, dt * 0.9); p.phase = (p.phase + dt * 1.4) % 1; p.y = Math.max(-0.55, p.y - dt * 0.2);
      if (Math.abs(p.to - p.x) < 0.5) p.fade -= dt / 0.6;
    } else if (p.state === 'queue') {
      const c = world.crossings.find((q) => q.x === p.at);
      if (!c || p.timer > 40) p.state = 'walk'; else if (p.timer > 0.6 && safeToCross(m, c)) p.state = 'cross';
    } else if (p.state === 'cross') {
      p.y += (p.up ? 1 : -1) * dt * 0.46; p.phase = (p.phase + (dt * 0.46) / (STEP * 2 * PEOPLE_SIZE)) % 1;
      if (p.up && p.y >= ROWS[1]) { p.y = ROWS[1]; p.state = 'walk'; p.up = false; } else if (!p.up && p.y < -2.45) p.fade = -1;
    } else if (p.state === 'leave') {
      p.fade -= dt / 0.6; p.x += p.dir * p.speed * dt * 0.3;
    }
  }
  m.walkers = m.walkers.filter((p) => p.fade >= 0);
  // someone comes over from the other side now and then
  for (const c of world.crossings) if (world.built.length && rand(m) < dt * 0.035 * pace * m.day.people && m.walkers.length < MOST_WALKERS && safeToCross(m, c)) m.walkers.push(walker(m, c.x + between(m, -0.3, 0.3), { state: 'cross', at: c.x, up: true, y: -2.4, fade: 1, done: new Set([`c${c.x}`]) }));
  const walking = m.walkers.filter((p) => p.state !== 'leave' && !p.chair).length;
  // (many come out of a door; the rest turn up on the footpath)
  if (walking < target && rand(m) < dt * 1.4) {
    if (world.doors.length && rand(m) < 0.55) { const d = one(m, world.doors); m.walkers.push(walker(m, d.x, { state: 'emerge', y: DOORSTEP, row: one(m, ROWS), fade: 0 })); }
    else m.walkers.push(walker(m, one(m, world.built) + between(m, 0.15, 0.85)));
  }
  else if (walking > target + 2) { const p = m.walkers.find((q) => q.state === 'walk' && !q.chair); if (p) p.state = 'leave'; }
  const wanted = chairTarget(world, pace * m.day.people); const rolling = m.walkers.filter((p) => p.state !== 'leave' && p.chair).length;
  if (rolling < wanted && rand(m) < dt * 0.8) m.walkers.push(walker(m, one(m, world.built) + between(m, 0.15, 0.85), { chair: 'power' }));
  else if (rolling > wanted + 1) { const p = m.walkers.find((q) => q.state === 'walk' && q.chair); if (p) p.state = 'leave'; }
}

/** How far from the footpath's edge people stand to play. */
const PLAY_Y = -0.03;
const goIn = (p, door, back) => Object.assign(p, { state: 'enter', door, back, row: p.y, timer: 0 });
/** Someone walking past: they may stop at something, play in a park, or step into a shop. passed(x): whether they have just
 *  walked by x. */
function interact(m, p, world, passed) {
  const day = m.day.outside;
  for (const s of world.spots) {
    if (!passed(s.x) || p.done.has(s.key)) continue; p.done.add(s.key);
    const there = m.walkers.filter((q) => q.use?.key === s.key && q.state === 'use').length;
    if (there >= s.seats || rand(m) >= s.share * day) continue;
    const side = there ? 1 : -1;
    Object.assign(p, { state: 'use', use: s, timer: 0, until: between(m, s.secs[0], s.secs[1]), row: p.y, x: s.x + side * (s.sit ? 0.22 : 0.38), y: s.sit ? -0.02 : -0.12, dir: s.sit ? (rand(m) < 0.5 ? -1 : 1) : -side });
    return;
  }
  for (const park of world.play) {
    const spec = PLAY[park.kind];
    if (!spec || spec.kids !== p.kid || p.x < park.x - 0.2 || p.x > park.x + park.w + 0.2 || p.done.has(`p${park.id}`)) continue;
    p.done.add(`p${park.id}`);
    if (day < 0.5 || rand(m) >= 0.55) continue;
    const taken = new Set(m.walkers.filter((q) => q.play?.park === park.id).map((q) => q.play.spot));
    const i = spec.spots.findIndex((_, k) => !taken.has(k)); if (i < 0) continue;
    const spot = spec.spots[i]; const off = spot.f !== undefined ? spot.f * park.w : spot.x; const dir = spot.dir ?? (rand(m) < 0.5 ? -1 : 1);
    Object.assign(p, { state: 'visit', act: 'to', row: p.y, timer: 0, play: { park: park.id, spot: i, mode: spec.mode, x: park.x + (park.flip ? park.w - off : off), flip: park.flip, secs: between(m, spec.secs[0], spec.secs[1]), dir: park.flip ? -dir : dir } });
    return;
  }
  for (const d of world.doors) {
    if (d.kind !== 'shop' || !passed(d.x) || p.done.has(`d${d.x.toFixed(2)}`)) continue; p.done.add(`d${d.x.toFixed(2)}`);
    if (rand(m) < 0.1 * day) { goIn(p, d, true); return; }
  }
}

/** Who is out on the balconies and roofs just now, between x0 and x1. They come out for a while and go in again. */
export function folk(m, world, pace, x0 = -Infinity, x1 = Infinity) {
  const out = []; const p = pace || 1;
  const spot = (s, kind, share) => {
    if (s.x > x1 || s.x + s.w < x0) return;
    const period = 34 + unit('period', s.id) * 46; const at = m.t / period + unit('offset', s.id); const turn = Math.floor(at);
    if (unit('home', s.id, turn) >= share) return;
    const into = (at - turn) * period; const alpha = clamp(Math.min(into / 1.2, (period - into) / 1.2), 0, 1);
    const x = s.x + s.w * (0.26 + unit('along', s.id, turn) * 0.48);
    const near = m.looks.find((l) => Math.abs(l.x - x) < 6);
    const beat = Math.floor(m.t / 5.5 + unit('beat', s.id));
    const poses = kind === 'terrace' ? ['sit', 'sit', 'sit', 'wave'] : kind === 'roof' ? ['stand', 'stand', 'wave', 'drink'] : ['lean', 'lean', 'lean', 'stand', 'drink', 'wave', 'water'];
    const pose = near ? 'look' : poses[Math.floor(unit('pose', s.id, turn, beat) * poses.length)];
    out.push({ id: s.id, kind, x, y: s.y, pose, dir: near ? Math.sign(near.x - x) || 1 : unit('facing', s.id, turn) < 0.5 ? -1 : 1, alpha, look: unit('who', s.id, turn), t: m.t + unit('beat', s.id) * 9 });
  };
  const out_ = m.day.outside;
  for (const s of world.balconies) spot(s, 'balcony', Math.min(0.55, 0.2 * p) * out_);
  for (const s of world.roofs) spot(s, 'roof', Math.min(0.2, 0.06 * p) * out_);
  for (const s of world.terraces) spot(s, 'terrace', Math.min(0.7, 0.35 * p) * out_);
  return out;
}

// ---- birds ----
export function birdTargets(world, pace) {
  const k = Math.min(1.5, pace); const built = world.built.length;
  return {
    ibis: Math.round((built ? 2 + Math.min(4, world.bins.length * 0.4) : 1) * k),
    pigeon: Math.round((built ? 5 + Math.min(10, built * 0.2) : 0) * k),
    magpie: Math.round((built ? 3 + Math.min(5, built * 0.08) : 2) * k),
    lorikeet: Math.round(Math.min(8, world.trees.length * 1.2) * k),
  };
}
/** How far to one side of a bin's middle an ibis stands, to reach down into it. */
export const BIN_REACH = 0.1;
/** Somewhere for a bird of this kind to be, near x: on the ground, a roof, a wire, in a tree or, for an ibis, on the
 *  rim of a bin. roost: for the night, up off the ground if there is anywhere to go. */
export function perch(m, world, kind, x, roost = false) {
  const near = (list, at) => { const close = list.filter((q) => Math.abs(at(q) - x) < 12); return close.length ? one(m, close) : list.length ? one(m, list) : null; };
  const ground = () => ({ x: clamp(x + between(m, -7, 7) + between(m, -0.6, 0.6), 0.2, WIDTH - 0.2), y: GROUND + between(m, -0.06, 0.06), on: 'ground' });
  /** A bin nobody is at, to eat from. */
  const bin = () => {
    const taken = new Set(m.birds.filter((b) => b.on === 'bin' || b.flight?.on === 'bin').map((b) => (b.state === 'fly' ? b.flight.bin : b.bin)));
    const q = near(world.bins.filter((o) => !taken.has(o.id)), (o) => o.x); if (!q) return null;
    const face = rand(m) < 0.5 ? -1 : 1; return { x: q.x - face * BIN_REACH, y: q.y - 0.02, on: 'bin', bin: q.id, face };
  };
  const roof = () => { const r = near(world.roofs, (q) => q.x); return r && { x: r.x + r.w * between(m, 0.15, 0.85), y: r.y + r.h - 0.025, on: 'roof' }; };
  const wire = () => { const w = near(world.wires, (q) => q.x0); if (!w) return null; const at = between(m, w.x0 + 0.3, w.x1 - 0.3); return { x: at, y: wireHeight(w, at), on: 'wire' }; };
  const tree = () => { const t = near(world.trees, (q) => q.x); return t && { x: t.x + t.w * between(m, -0.28, 0.28), y: t.y - between(m, 0, 0.35), on: 'tree' }; };
  const choices = roost ? { ibis: [tree, tree, roof], pigeon: [roof, roof, wire], magpie: [tree, wire, roof], lorikeet: [tree, tree, tree] }[kind]
    : { ibis: [ground, ground, ground, ground, roof], pigeon: [ground, ground, roof, wire], magpie: [roof, wire, ground, tree], lorikeet: [tree, tree, tree, wire] }[kind];
  // by day an ibis goes to a bin if there is one to be had
  if (kind === 'ibis' && !roost && world.bins.length && rand(m) < 0.9) { const found = bin(); if (found) return found; }
  const first = choices[Math.floor(rand(m) * choices.length)]();
  return first ?? (roost ? tree() ?? roof() ?? wire() : null) ?? ground();
}
function fly(m, b, to, delay = 0) {
  const far = Math.hypot(to.x - b.x, to.y - b.y);
  b.state = 'fly'; b.dir = to.x < b.x ? -1 : 1; b.flight = { x0: b.x, y0: b.y, x1: to.x, y1: to.y, arc: Math.min(2.4, 0.35 + far * 0.16), time: 0.45 + far / 3.6, age: -delay, on: to.on, bin: to.bin, face: to.face };
}
function settle(m, b, on, at = null) {
  b.state = on === 'away' ? 'away' : 'sit'; b.on = on; b.timer = 0; b.until = on === 'away' ? between(m, 7, 18) : between(m, 7, 26); b.act = 'idle'; b.actFor = between(m, 0.4, 2);
  b.bin = on === 'bin' ? at.bin : undefined;
  // (at a bin it stays to eat, head first)
  if (on === 'bin') { b.dir = at.face; b.until = between(m, 14, 40); b.act = 'feed'; b.actFor = between(m, 1.5, 4); }
}
function bird(m, world, kind, x) {
  const at = perch(m, world, kind, x);
  const b = { id: m.next++, kind, x: at.x, y: at.y, dir: rand(m) < 0.5 ? -1 : 1, flap: rand(m), seed: rand(m) };
  settle(m, b, at.on, at); return b;
}
/** Whether what a bird was sitting on is still there. */
const holds = (world, b) => (b.on === 'roof' ? world.roofs.some((r) => b.x >= r.x - 0.05 && b.x <= r.x + r.w + 0.05 && Math.abs(r.y + r.h - 0.025 - b.y) < 0.05)
  : b.on === 'wire' ? world.wires.some((w) => b.x >= w.x0 && b.x <= w.x1 && Math.abs(wireHeight(w, b.x) - b.y) < 0.1)
    : b.on === 'bin' ? world.bins.some((q) => q.id === b.bin)
      : b.on === 'tree' ? world.trees.some((t) => Math.abs(t.x - b.x) < t.w * 0.4 && b.y < t.y + 0.1 && b.y > t.y - 0.5) : true);

function birds(m, dt, world, pace) {
  // after dark they go to roost, and stay put unless something disturbs them
  const awake = m.day.birds; const night = awake < 0.5;
  const full = birdTargets(world, pace); const targets = Object.fromEntries(Object.entries(full).map(([k, n]) => [k, Math.round(n * (0.4 + 0.6 * awake))]));
  for (const b of m.birds) {
    if (b.state === 'fly') {
      const f = b.flight; f.age += dt; if (f.age <= 0) continue;
      const s = Math.min(1, f.age / f.time); const e = smooth(s);
      b.x = f.x0 + (f.x1 - f.x0) * e; b.y = f.y0 + (f.y1 - f.y0) * e + Math.sin(Math.PI * s) * f.arc; b.flap = (b.flap + dt * (b.kind === 'ibis' ? 2.6 : 7)) % 1;
      if (s >= 1) settle(m, b, f.on, f);
      continue;
    }
    b.timer += dt;
    if (b.state === 'away') { if (b.timer > b.until) { const to = perch(m, world, b.kind, clamp(b.home ?? b.x, 0, WIDTH), night); fly(m, b, to); } continue; }
    if (!holds(world, b)) { fly(m, b, perch(m, world, b.kind, b.x, night)); continue; }
    if (night) {
      b.act = 'idle';
      if (b.on === 'ground' && (world.roofs.length || world.wires.length || world.trees.length) && rand(m) < dt * 0.5) fly(m, b, perch(m, world, b.kind, b.x, true));
      continue;
    }
    b.actFor -= dt;
    if (b.actFor <= 0) {
      if (b.on === 'bin') {
        // mostly head down in it; now and then up for a look round
        b.act = b.act === 'feed' ? 'idle' : 'feed'; b.actFor = b.act === 'feed' ? between(m, 2, 6) : between(m, 0.6, 1.6);
      } else {
        b.act = b.on === 'ground' ? one(m, ['peck', 'peck', 'walk', 'idle']) : one(m, ['idle', 'idle', 'peck']); b.actFor = between(m, 0.5, 2.4);
        if (rand(m) < 0.3) b.dir = -b.dir;
      }
    }
    if (b.act === 'walk') { b.x = clamp(b.x + b.dir * dt * (b.kind === 'ibis' ? 0.22 : 0.14), 0.1, WIDTH - 0.1); b.flap = (b.flap + dt * 1.8) % 1; }
    if (b.timer > b.until) fly(m, b, perch(m, world, b.kind, b.x + between(m, -5, 5)));
  }
  for (const kind of BIRD_KINDS) {
    const own = m.birds.filter((b) => b.kind === kind);
    if (!night && own.length < targets[kind] && rand(m) < dt * 0.8) {
      // newcomers fly in from above
      const x = world.built.length ? one(m, world.built) : between(m, 4, WIDTH - 4); const to = perch(m, world, kind, x);
      const b = bird(m, world, kind, x); b.x = to.x + between(m, -6, 6); b.y = to.y + between(m, 5, 9); fly(m, b, to); m.birds.push(b);
    } else if (own.length > targets[kind]) { const b = own.find((q) => q.state === 'sit'); if (b && rand(m) < dt) m.birds.splice(m.birds.indexOf(b), 1); }
  }
}

// ---- building ----
/** Something has just been built at these places: [{ x, y, layer }]. Birds take off, people look up, and on the front
 *  street workers arrive. */
export function noticed(m, spots) {
  if (!spots.length) return;
  const near = (x) => spots.find((s) => Math.abs(s.x + 0.5 - x) < 6);
  for (const b of m.birds) {
    const s = b.state === 'sit' && near(b.x); if (!s) continue;
    const away = b.x >= s.x + 0.5 ? 1 : -1; const delay = rand(m) * 0.35; b.home = clamp(b.x + away * between(m, 6, 12), 0.5, WIDTH - 0.5);
    // off out of the way, for a while
    fly(m, b, { x: b.x + away * between(m, 3, 8), y: Math.max(b.y, s.y) + between(m, 4, 9), on: 'away' }, delay);
  }
  for (const p of m.walkers) {
    if (p.state !== 'walk' && p.state !== 'stand') continue;
    const s = near(p.x); if (!s) continue;
    p.state = 'look'; p.timer = 0; p.until = between(m, 1.6, 3.2); p.dir = Math.sign(s.x + 0.5 - p.x) || 1;
  }
  if (m.lady && near(m.lady.x)) Object.assign(m.lady, { state: 'look', timer: 0, until: between(m, 1.8, 3.2), glance: false });
  m.looks = [...spots.slice(-6).map((s) => ({ x: s.x + 0.5, y: s.y, until: m.t + 3 })), ...m.looks].slice(0, 12);
  for (const s of spots) {
    if (s.layer !== 0) continue;
    let site = m.sites.find((q) => s.x >= q.x0 - 4 && s.x <= q.x1 + 4);
    if (!site) m.sites.push(site = { id: m.next++, x0: s.x, x1: s.x, born: m.t, count: 0, recent: [], low: true });
    // (a house or a park counts for a few blocks' work, but wants no crane)
    site.x0 = Math.min(site.x0, s.x); site.x1 = Math.max(site.x1, s.x); site.count += s.weight ?? 1; site.last = m.t; if (!s.low) site.low = false;
    site.recent = [{ x: s.x, y: s.y }, ...site.recent.filter((q) => q.x !== s.x)].slice(0, 3);
  }
}
const topOf = (world, x0, x1) => { let top = 0; for (let x = Math.floor(x0); x <= Math.floor(x1); x++) top = Math.max(top, world.heights.get(x) ?? 0); return top; };

/** Trucks drive in to a site with something going up, stand at the kerb while the work lasts, and drive off. */
function haul(m, dt, world) {
  for (const s of m.sites) {
    if (s.count < 2 || m.t - s.born < 0.8 || m.t - s.last > WORKERS_STAY) continue;
    const here = m.trucks.filter((q) => q.site === s.id);
    const wanted = s.count >= TRUCKS.second ? 2 : 1;
    if (here.length >= wanted || m.trucks.length >= TRUCKS.most) continue;
    // the first brings materials from the left; a second, for a bigger job, comes from the right with concrete or fill
    const side = here.some((q) => q.dir > 0) ? -1 : 1; const kind = !here.length ? 'truck-flatbed' : unit('truck', s.id) < 0.6 ? 'truck-mixer' : 'truck-tipper';
    const stop = clamp(side > 0 ? s.x0 - 1.3 : s.x1 + 2.3, 1.3, WIDTH - 1.3);
    m.trucks.push({ id: m.next++, site: s.id, kind, dir: side, x: stop - side * TRUCKS.from, stop, state: 'come', rolled: 0, gone: 0, alpha: 0 });
  }
  for (const q of m.trucks) {
    const site = m.sites.find((s) => s.id === q.site);
    const done = !site || m.t - site.last > WORKERS_STAY + TRUCKS.linger;
    if (q.state === 'come') {
      // easing to a stop
      const left = (q.stop - q.x) * q.dir; const step = Math.min(left, Math.max(0.35, Math.min(TRUCKS.speed, left * 1.2)) * dt);
      q.x += q.dir * step; q.rolled += step; q.alpha = Math.min(1, q.alpha + dt / 0.5);
      if (left - step < 0.005) { q.x = q.stop; q.state = 'there'; }
    } else if (q.state === 'there') { if (done) q.state = 'go'; }
    else { const v = Math.min(TRUCKS.speed, 0.4 + q.gone * 1.1) * dt; q.x += q.dir * v; q.rolled += v; q.gone += v; if (q.gone > TRUCKS.from - 1) q.alpha -= dt / 0.6; }
  }
  m.trucks = m.trucks.filter((q) => q.state !== 'go' || q.alpha > 0);
}

function works(m, dt, world) {
  m.looks = m.looks.filter((l) => l.until > m.t);
  // a site whose building has all been taken away again is over
  m.sites = m.sites.filter((s) => m.t - s.last < CRANE_STAY && topOf(world, s.x0, s.x1) > 0);
  for (const s of m.sites) {
    if (s.low || s.count < CRANE_AFTER || m.cranes.some((c) => c.site === s.id) || m.cranes.filter((c) => !c.leaving).length >= MOST_CRANES) continue;
    // it stands on whichever side has less built
    const right = topOf(world, s.x1 + 2, s.x1 + 3); const left = topOf(world, s.x0 - 3, s.x0 - 2);
    const dir = right <= left ? -1 : 1; const x = clamp(dir < 0 ? s.x1 + 2.6 : s.x0 - 1.6, 0.5, WIDTH - 0.5);
    m.cranes.push({ id: m.next++, site: s.id, x, dir, h: topOf(world, x - 6, x + 6) + 2.4, up: 0, leaving: false, t: rand(m) * 20 });
  }
  for (const c of m.cranes) {
    const s = m.sites.find((q) => q.id === c.site);
    c.leaving = !s; c.t += dt; c.up = clamp(c.up + (c.leaving ? -dt : dt) / CRANE_RISE, 0, 1);
    if (s) { c.h += (topOf(world, c.x - 6, c.x + 6) + 2.4 - c.h) * Math.min(1, dt * 2); c.over = topOf(world, s.x0, s.x1); }
  }
  m.cranes = m.cranes.filter((c) => c.up > 0 || !c.leaving);
}

/** The workers and goods hoists to be seen: on the newest of what you built, and on any scaffold that stays. */
export function crew(m, world) {
  const men = []; const hoists = [];
  for (const s of m.sites) {
    const age = m.t - s.last; const since = m.t - s.born;
    if (age < WORKERS_STAY && since > 0.9) {
      const alpha = clamp(Math.min((since - 0.9) / 0.5, (WORKERS_STAY - age) / 1.2), 0, 1);
      for (const [i, at] of s.recent.slice(0, s.count > 2 ? 2 : 1).entries()) {
        const top = world.tops.get(at.x); if (!top) continue;
        const sway = Math.sin(m.t * 0.7 + i * 2.1 + s.id);
        const hammering = Math.sin(m.t * 0.9 + i * 3 + s.id) > -0.3;
        men.push({ id: `w${s.id}.${i}`, x: at.x + 0.5 + sway * (hammering ? 0.04 : 0.22), y: top + 0.04, plank: at.x, dir: Math.cos(m.t * 0.7 + i * 2.1 + s.id) < 0 ? -1 : 1, pose: hammering ? 'hammer' : 'walk', alpha, look: unit('worker', s.id, i), t: m.t + i });
      }
    }
    const newest = s.recent[0]; const high = newest ? world.tops.get(newest.x) ?? 0 : 0;
    if (age < HOIST_STAY && high >= 4 && since > 1.2) hoists.push({ id: s.id, x: newest.x + 0.93, h: high, at: 0.5 - 0.5 * Math.cos(m.t * 0.65 + s.id), alpha: clamp(Math.min((since - 1.2) / 0.6, (HOIST_STAY - age) / 1.2), 0, 1) });
  }
  for (const q of world.planks) {
    if (unit('plankman', q.x0, q.y) >= 0.16) continue;
    const len = q.x1 - q.x0 - 0.3; const beat = (m.t * 0.22) / len + unit('plankat', q.x0, q.y); const tri = Math.abs((beat % 2) - 1);
    const hammering = Math.sin(m.t * 0.5 + unit('plankwork', q.x0, q.y) * 9) > 0.35;
    men.push({ id: `p${q.x0}.${q.y}`, x: q.x0 + 0.15 + len * tri, y: q.y + 0.03, dir: beat % 2 < 1 ? -1 : 1, pose: hammering ? 'hammer' : 'walk', alpha: 1, look: unit('worker', q.x0, q.y), t: m.t });
  }
  return { men, hoists };
}

// ---- walking ----
export const LEG = { thigh: 0.14, shin: 0.14 };
/** The thigh and shin (angles from straight down, forward positive) that put a foot dx ahead of the hip and dy below
 *  it (negative), with the knee forward. */
export function legTo(dx, dy) {
  const far = Math.hypot(dx, dy); const d = clamp(far, 0.03, LEG.thigh + LEG.shin - 1e-4); const x = (dx * d) / far; const y = (dy * d) / far;
  const knee = Math.atan2(y, x) + Math.acos(clamp((LEG.thigh ** 2 + d * d - LEG.shin ** 2) / (2 * LEG.thigh * d), -1, 1));
  const kx = LEG.thigh * Math.cos(knee); const ky = LEG.thigh * Math.sin(knee);
  return [Math.atan2(kx, -ky), Math.atan2(x - kx, -(y - ky))];
}
/**
 * A walking leg part of the way through its cycle (0 to 1), after the walk in Walk Base: a planted foot keeps its place
 * on the ground, the other swings through, and the knee is found from where the foot is. Angles are from straight down,
 * forward positive; hip is its height above the feet.
 */
export function legPose(u, step = STEP) {
  const duty = 0.6; const d = step * duty; const w = ((u % 1) + 1) % 1;
  let x; let y = 0;
  if (w < duty) x = d - (2 * d * w) / duty; else { const s = (w - duty) / (1 - duty); x = -d + 2 * d * smooth(s); y = 0.042 * Math.sin(Math.PI * s); }
  const reach = (LEG.thigh + LEG.shin) * 0.99;
  const hip = Math.sqrt(reach * reach - d * d) + 0.006 * Math.cos(4 * Math.PI * (w - 0.3));
  let dy = y - hip; let dist = Math.hypot(x, dy); const most = LEG.thigh + LEG.shin - 1e-6;
  if (dist > most) { x *= most / dist; dy *= most / dist; dist = most; }
  const knee = Math.atan2(dy, x) + Math.acos(clamp((LEG.thigh ** 2 + dist ** 2 - LEG.shin ** 2) / (2 * LEG.thigh * dist), -1, 1));
  const kx = LEG.thigh * Math.cos(knee); const ky = LEG.thigh * Math.sin(knee);
  return { thigh: Math.atan2(kx, -ky), shin: Math.atan2(x - kx, -(dy - ky)), hip, foot: { x, y: y } };
}

// ---- the whole ----
/** The street as it is found: already under way, not filling up from nothing. */
function fill(m, world, pace, focus) {
  m.filled = true; m.lady = resident(world, focus);
  for (const lane of [0, 1]) {
    const n = laneTarget(world, pace * m.day.traffic); const gap = (WIDTH + ENDS * 2) / Math.max(1, n);
    for (let i = 0; i < n; i++) m.vehicles.push(Object.assign(vehicle(m, lane, -ENDS + gap * i + between(m, 0, Math.max(0, gap - 6))), { v: 2 }));
  }
  for (let i = walkerTarget(world, pace * m.day.people); i > 0; i--) m.walkers.push(walker(m, one(m, world.built) + between(m, -1.5, 2.5), { fade: 1, gone: between(m, 0, 5) }));
  // (the first of those in chairs starts where you are looking)
  for (let i = 0; i < chairTarget(world, pace * m.day.people); i++) m.walkers.push(walker(m, i ? one(m, world.built) + between(m, -1.5, 2.5) : m.lady.home + between(m, 1.5, 3), { fade: 1, gone: between(m, 0, 5), chair: 'power' }));
  const targets = birdTargets(world, pace);
  for (const kind of BIRD_KINDS) for (let i = 0; i < targets[kind]; i++) m.birds.push(bird(m, world, kind, world.built.length ? one(m, world.built) : between(m, 4, WIDTH - 4)));
}

/** Moves everything on by dt seconds, at a pace from PACES, as the street is at that hour. focus: where along the
 *  street you are looking when it first comes to life. */
export function step(m, dt, world, pace = 1, hour = null, focus = null) {
  if (hour !== null) m.day = streetAt(hour);
  if (!m.filled) fill(m, world, pace || 1, focus);
  // (the first building on an empty street brings its own people and birds along, at their own speed)
  if (!(dt > 0) || !(pace > 0)) return;
  m.t += dt;
  traffic(m, dt, world, pace); people(m, dt, world, pace); ladysDay(m, dt); birds(m, dt, world, pace); works(m, dt, world); haul(m, dt, world);
}

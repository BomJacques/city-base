// A scuffle in the yard of a run-down house, and what the street does about it. Now and then, at a house that has been let
// go (mess 4 or 5), two or three people have a punch-up on the lawn: shoving, swinging, staggering, someone shouting. A
// neighbour comes out to their fence and rings the police. A police car arrives, the fighters scatter, two officers stand
// in the yard a while, then the car goes. How long the police take depends on the street: where the houses round about are
// tidy they come quickly; where the whole street has gone downhill they take much longer. It is all flat cut-out people
// (no blood, nothing graphic). Rules and seeded chance only: no drawing and no browser here. Times in seconds.
import { unit } from './random.js';
import { thingsOn } from './street.js';
import { isHouse } from './house.js';
import { widthOf, bodyWide } from './lots.js';
import { messOf, leftWidth } from './adds.js';

export const BRAWL = {
  /** Houses this messy or worse have them. */
  minMess: 4,
  /** Chance a second, with a run-down house in the street (more at a wrecked one, and in the evening). */
  rate: 1 / 70,
  /** Seconds of quiet after one before another can start. */
  cooldown: 60,
  /** How long after it starts the neighbour rings. */
  callAfter: 5,
  /** Seconds the police take, from the call: a street of tidy houses (mess 0) to one of wrecks (mess 5). */
  quick: 7, slow: 34,
  /** How far off the car starts, its speed in bays a second, and where it stands (by the kerb). */
  from: 16, speed: 3.4, kerb: -1.16,
  /** Seconds the officers stay in the yard. */
  linger: 8,
  /** How far along the street counts as round about. */
  near: 12,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const createBrawl = () => ({ n: 0, cool: 20, now: null, done: 0 });

/** How long the police take to come to a house, in seconds from the call: the messier the houses round about, the longer. */
export function response(city, house) {
  const houses = thingsOn(city, house.layer).filter((t) => isHouse(t) && t !== house && Math.abs(t.x - house.x) < BRAWL.near);
  const around = houses.length ? houses.reduce((n, t) => n + messOf(t), 0) / houses.length : 2.5;
  return BRAWL.quick + (BRAWL.slow - BRAWL.quick) * clamp(around / 5, 0, 1);
}
/** The house and its yard: where the front lawn starts and how wide it is. */
const yardOf = (t) => ({ x0: t.x - widthOf(t) / 2 + leftWidth(t), w: bodyWide(t) });

function begin(b, city, t, hour, forced = null) {
  const bad = thingsOn(city, 0).filter((h) => isHouse(h) && messOf(h) >= BRAWL.minMess); if (!bad.length && !forced) return;
  const u = (k) => unit('brawl', b.n, k);
  const house = forced ?? bad[Math.floor(u('house') * bad.length)]; const yard = yardOf(house); const people = u('people') < 0.4 ? 3 : 2;
  const mid = yard.x0 + yard.w * (0.3 + 0.4 * u('mid'));
  // the neighbour who rings: the nearest house on either side, standing at the fence between
  const next = thingsOn(city, 0).filter((h) => isHouse(h) && h !== house && Math.abs(h.x - house.x) < BRAWL.near).sort((a, c) => Math.abs(a.x - house.x) - Math.abs(c.x - house.x))[0];
  const side = next ? Math.sign(next.x - house.x) || 1 : u('side') < 0.5 ? -1 : 1;
  const fence = next ? (side > 0 ? yard.x0 + yard.w + 0.15 : yard.x0 - 0.15) : null;
  const call = BRAWL.callAfter; const arrive = call + response(city, house); const drive = BRAWL.from / BRAWL.speed;
  const way = u('way') < 0.5 ? 1 : -1;
  b.now = { id: b.n, house: house.id, t0: t, mid, people, who: [0, 1, 2].map((i) => Math.floor(u(`who${i}`) * 1e6)), call, arrive, leave: arrive + BRAWL.linger, drive, way, fence, side, hour,
    park: clamp(yard.x0 + yard.w * 0.5, 1, 95), officers: [Math.floor(u('o1') * 1e6), Math.floor(u('o2') * 1e6)] };
}

/** Moves the brawl on by dt seconds. */
export function stepBrawl(m, dt, city, pace, hour) {
  const b = (m.brawl ??= createBrawl());
  if (!(dt > 0) || !(pace > 0)) return;
  if (b.now) {
    const q = b.now; const age = m.t - q.t0;
    // (the house is gone, or has been tidied, or the street changed: it ends)
    const house = city.street.get(q.house);
    if (!house || age > q.leave + q.drive + 1) { b.now = null; b.cool = BRAWL.cooldown; b.done++; return; }
    if (messOf(house) < BRAWL.minMess && age < q.arrive - 1) { q.arrive = Math.min(q.arrive, age + 1); }
    return;
  }
  b.cool -= dt; if (b.cool > 0) return;
  const evening = hour >= 17 || hour < 3 ? 1.8 : 1;
  const wrecked = thingsOn(city, 0).filter((h) => isHouse(h) && messOf(h) >= BRAWL.minMess); if (!wrecked.length) return;
  const worst = Math.max(...wrecked.map(messOf));
  if (unit('brawl', b.n, 'roll', Math.floor(m.t * 4)) < dt * BRAWL.rate * pace * evening * (worst >= 5 ? 1.6 : 1)) { b.n++; begin(b, city, m.t, hour); }
}

/** Starts one at once (for a test): the brawl at a house. */
export function startBrawl(m, city, houseId) {
  const b = (m.brawl ??= createBrawl()); const t = city.street.get(houseId); if (!t) return false;
  b.n++; begin(b, city, m.t, 12, t); return !!b.now;
}

const POSES = ['swing', 'shove', 'grapple', 'swing', 'shove'];
/** What is to be seen now, or null: { fighters, neighbour, officers, car, phase }. Each person: { id, x, y, dir, pose, look, t, alpha }. */
export function brawlView(m, city) {
  const q = m.brawl?.now; if (!q) return null;
  const age = m.t - q.t0; const house = city.street.get(q.house); if (!house) return null;
  const yard = yardOf(house); const out = { phase: age < q.call ? 'brawl' : age < q.arrive ? 'called' : age < q.leave ? 'police' : 'gone', fighters: [], neighbour: null, officers: [], car: null };
  const scatter = clamp((age - (q.arrive - 0.6)) / 2.6, 0, 1); const arrival = clamp(age / 0.8, 0, 1) * (1 - scatter);
  if (arrival > 0.01) {
    const beat = Math.floor(age / 1.3);
    for (let i = 0; i < q.people; i++) {
      const pair = i < 2; const sway = Math.sin(age * 2.3 + i * 2);
      const dir = i === 0 ? 1 : i === 1 ? -1 : q.mid > yard.x0 + yard.w / 2 ? -1 : 1;
      const fleeing = scatter > 0;
      // the two in the middle trade blows; a third shouts from the edge
      const who = i === 0 || i === 1 ? POSES[Math.floor(unit('beat', q.id, beat, i) * POSES.length)] : 'shout';
      const x0 = q.mid + (i === 0 ? -0.16 + 0.05 * sway : i === 1 ? 0.16 - 0.05 * sway : (dir < 0 ? 0.62 : -0.62));
      const run = fleeing ? (i % 2 ? 1 : -1) * scatter * 2.2 : 0;
      const pose = fleeing ? 'walk' : pair && Math.sin(age * 3 + i * 3) > 0.7 ? 'stagger' : who;
      out.fighters.push({ id: `f${q.id}.${i}`, x: clamp(x0 + run, yard.x0 - 1, yard.x0 + yard.w + 1), y: 0.03, dir: fleeing ? (i % 2 ? 1 : -1) : dir, pose, look: q.who[i], t: age + i * 0.7, phase: age * 1.1 + i * 0.3, alpha: arrival });
    }
  }
  // the neighbour comes to the fence, rings, and watches
  if (q.fence !== null && age > q.call - 1.2 && age < q.leave + 1) {
    const walk = clamp((age - (q.call - 1.2)) / 1.4, 0, 1); const ringing = age < q.call + 5;
    out.neighbour = { id: `n${q.id}`, x: q.fence + q.side * (1 - walk) * 0.7, y: 0.03, dir: -q.side, pose: walk < 1 ? 'walk' : ringing ? 'phone' : 'look', look: Math.floor(unit('neighbour', q.id) * 1e6), t: age, phase: age * 1.1, alpha: clamp(Math.min(walk * 2, (q.leave + 1 - age) / 1), 0, 1) };
  }
  // the car drives in from one side, stands at the kerb, and drives off the way it was going
  const from = q.park - q.way * BRAWL.from; const dirn = q.way; const comeT = q.arrive - q.drive; const goneT = q.leave;
  let x = null; let moving = false;
  if (age >= comeT && age < q.arrive) { const u = (age - comeT) / q.drive; x = from + (q.park - from) * (1 - (1 - u) * (1 - u)); moving = true; }
  else if (age >= q.arrive && age < goneT) x = q.park;
  else if (age >= goneT && age < goneT + q.drive) { const u = (age - goneT) / q.drive; x = q.park + dirn * BRAWL.from * u * u; moving = true; }
  if (x !== null) out.car = { x, dir: dirn, y: BRAWL.kerb, moving, flash: Math.floor(m.t * 4) % 2, rolled: x * 1.0 };
  // two officers get out, go up the yard, stand about, and go back
  if (age > q.arrive + 0.8 && age < q.leave - 0.6) {
    const into = clamp((age - q.arrive - 0.8) / 1.6, 0, 1); const back = clamp((q.leave - 0.6 - age) / 1.4, 0, 1); const walk = Math.min(into, back);
    for (let i = 0; i < 2; i++) {
      const at = q.park + (i ? 0.45 : -0.45) * (0.4 + walk * 0.6);
      out.officers.push({ id: `o${q.id}.${i}`, x: at, y: walk < 0.98 ? -0.2 + 0.23 * walk : 0.03, dir: i ? -1 : 1, pose: walk < 0.98 ? 'walk' : i ? 'stand' : 'look', look: q.officers[i], t: age, phase: age * 1.1 + i * 0.5, alpha: 1 });
    }
  }
  return out;
}

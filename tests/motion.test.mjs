// What moves on the street, without a screen: traffic, people, birds and the building site.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, WIDTH } from '../src/core/city.js';
import { dress } from '../src/core/dress.js';
import { exampleStreet, bigCity } from '../src/core/examples.js';
import { addThing } from '../src/core/street.js';
import { PIECES } from '../src/core/pieces.js';
import { groundDepth, clampCamera, startCamera, levelCamera, toScreen } from '../src/core/camera.js';
import { facing, LANES, PACES, ROWS, STEP, LEG, CRANE_AFTER, CRANE_STAY, WORKERS_STAY, worldOf, createMotion, step, noticed, folk, crew, lamp, legPose, legTo, laneTarget, walkerTarget, chairTarget, birdTargets, appearance, pushStroke, noticed as built_, STROKE, STRIDE, HOME_ROOM, LADY_ROW } from '../src/core/motion.js';

const world = (city) => { const d = dress(city, 0); for (const it of d.items) it.id = `0|${it.piece}|${it.x.toFixed(3)}|${it.y.toFixed(3)}`; return worldOf(d, city); };
/** The example street with lights, a crossing and a bus stop put down. */
function street(more = []) {
  const city = createCity(); exampleStreet(city, WIDTH / 2);
  const mid = Math.round(WIDTH / 2);
  for (const [kind, x] of [['post-lights', mid - 8], ['road-crossing', mid - 7], ['road-crossing', mid + 14], ['bus-stop', mid + 6], ['tree-jacaranda', mid + 22], ...more]) addThing(city, kind, x);
  return { city, mid, w: world(city) };
}
const run = (m, w, seconds, pace = 1, each) => { for (let i = 0; i < seconds * 20; i++) { step(m, 0.05, w, pace); each?.(); } };

test('the street is found as it is: balconies, roofs, stops, crossings, wires and trees', () => {
  const { w } = street();
  assert.ok(w.roofs.length > 3 && w.wires.length > 0 && w.trees.length > 0 && w.built.length > 10, JSON.stringify([w.roofs.length, w.wires.length, w.trees.length, w.built.length]));
  assert.ok(w.stops.length >= 1); assert.equal(w.crossings.length, 2, JSON.stringify(w.crossings));
  assert.deepEqual(w.crossings.map((c) => c.lights), [true, false]);
  const city = createCity(); bigCity(city); assert.ok(world(city).balconies.length > 10);
  const empty = world(createCity()); assert.equal(empty.built.length, 0); assert.equal(walkerTarget(empty, 1), 0); assert.equal(birdTargets(empty, 1).pigeon, 0); assert.ok(laneTarget(empty, 1) > 0 && laneTarget(empty, 1) < laneTarget(street().w, 1));
});

test('traffic keeps to the left, keeps its distance, comes and goes, and is busier when asked', () => {
  const { w } = street();
  assert.ok(LANES[0].y > LANES[1].y && LANES[0].dir === 1 && LANES[1].dir === -1);
  for (const pace of [PACES.calm, PACES.steady, PACES.busy]) {
    const m = createMotion(3); const seen = new Set(); let worst = Infinity;
    const before = new Map();
    run(m, w, 150, pace, () => {
      for (const lane of [0, 1]) {
        const list = m.vehicles.filter((v) => v.lane === lane).sort((a, b) => a.x - b.x);
        for (let i = 0; i + 1 < list.length; i++) worst = Math.min(worst, list[i + 1].x - list[i].x - (list[i].w + list[i + 1].w) / 2);
      }
      for (const v of m.vehicles) { seen.add(v.id); const was = before.get(v.id); if (was !== undefined) assert.ok((v.x - was) * LANES[v.lane].dir >= -1e-9, 'nothing goes backwards'); before.set(v.id, v.x); }
    });
    assert.ok(worst > 0, `overlap ${worst} at ${pace}`);
    assert.ok(seen.size > m.vehicles.length, 'new ones come in');
    assert.ok(m.vehicles.length >= laneTarget(w, pace) && m.vehicles.length <= laneTarget(w, pace) * 2 + 2, `${m.vehicles.length} for ${laneTarget(w, pace)}`);
  }
  assert.ok(laneTarget(w, PACES.calm) < laneTarget(w, 1) && laneTarget(w, 1) < laneTarget(w, PACES.busy));
});

test('cars stop for the red light and for people on the crossing: nobody is ever driven through', () => {
  const { w } = street(); let crossed = 0; let stopped = 0; const who = new Set();
  for (const seed of [1, 2, 3]) {
    const m = createMotion(seed);
    run(m, w, 240, PACES.busy, () => {
      for (const p of m.walkers) {
        if (p.state !== 'cross') continue;
        who.add(`${seed}.${p.id}`);
        for (const v of m.vehicles) {
          const lane = LANES[v.lane];
          // (feet within the band of road a vehicle covers)
          if (p.y > lane.y - 0.15 && p.y < lane.y + 0.3) assert.ok(Math.abs(v.x - p.x) > v.w / 2 - 0.02, `${v.kind} on a walker at ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`);
        }
      }
      for (const v of m.vehicles) if (v.v < 0.05 && w.crossings.some((c) => c.lights && lamp(c.x, m.t) === 'red' && Math.abs(c.x - LANES[v.lane].dir * 1.05 - (v.x + (LANES[v.lane].dir * v.w) / 2)) < 0.4)) stopped++;
    });
    crossed = who.size;
  }
  assert.ok(crossed > 5, `crossed ${crossed}`); assert.ok(stopped > 20, `stopped ${stopped}`);
  const colours = new Set(); for (let t = 0; t < 30; t++) colours.add(lamp(40, t)); assert.deepEqual([...colours].sort(), ['amber', 'green', 'red']);
});

test('buses stop at the stops, open their doors, take on who is waiting and go', () => {
  const { w } = street(); const m = createMotion(5); let open = 0; const waiting = new Set(); const boarded = new Set(); const stoppedBuses = new Set(); const left = new Set();
  run(m, w, 600, PACES.busy, () => {
    for (const v of m.vehicles) {
      if (v.kind === 'car-bus' && v.door >= 1) { open++; assert.equal(v.lane, 0); assert.ok(v.v === 0 && w.stops.some((s) => Math.abs(v.x + v.w / 2 - s - 1.1) < 0.35), `door open away from a stop at ${v.x}`); stoppedBuses.add(v.id); }
      if (stoppedBuses.has(v.id) && v.wait <= 0 && v.v > 1) left.add(v.id);
    }
    for (const p of m.walkers) { if (p.state === 'wait') waiting.add(p.id); if (p.state === 'board') boarded.add(p.id); }
  });
  assert.ok(open > 50 && stoppedBuses.size > 2, `${open} ${stoppedBuses.size}`); assert.ok(left.size > 1); assert.ok(waiting.size > 3 && boarded.size > 0, `${waiting.size} ${boarded.size}`);
});

test('people walk the footpath by the buildings, and no one comes to an empty street', () => {
  const { w } = street(); const m = createMotion(2); run(m, w, 120, 1);
  const walking = m.walkers.filter((p) => p.state !== 'leave');
  assert.ok(Math.abs(walking.length - walkerTarget(w, 1)) <= 8, `${walking.length} for ${walkerTarget(w, 1)}`);
  for (const p of m.walkers) { assert.ok(p.x > w.built[0] - 9 && p.x < w.built.at(-1) + 10, `far off at ${p.x}`); if (p.state === 'walk') assert.ok(ROWS.includes(p.y)); assert.ok(p.fade <= 1); }
  const none = createMotion(2); run(none, world(createCity()), 60, 1); assert.equal(none.walkers.length, 0); assert.ok(none.birds.length > 0, 'a few birds all the same');
  const looks = new Set(); for (let i = 0; i < 80; i++) { const a = appearance(i / 80); looks.add(JSON.stringify(a)); assert.ok(a.tall > 0.85 && a.tall < 1.12); } assert.ok(looks.size > 70);
});

test('some people come out on balconies and roofs, and go in again', () => {
  const city = createCity(); bigCity(city); const w = world(city); const m = createMotion(4); const ever = new Set(); let most = 0;
  run(m, w, 1, 1);
  for (let t = 0; t < 400; t += 4) { m.t = t; const out = folk(m, w, 1); most = Math.max(most, out.filter((q) => q.kind === 'balcony').length); for (const q of out) { ever.add(q.id); assert.ok(q.alpha >= 0 && q.alpha <= 1 && PIECES[q.id.split('|')[1]]); } }
  assert.ok(most > 0 && most < w.balconies.length * 0.5, `${most} of ${w.balconies.length}`); assert.ok(ever.size > most * 2, 'different balconies at different times');
  m.t = 100; const few = folk(m, w, PACES.calm).length; assert.ok(folk(m, w, PACES.busy).length > few);
  const part = folk(m, w, 1, 20, 30); assert.ok(part.every((q) => q.x > 18 && q.x < 32) && part.length < folk(m, w, 1).length);
});

test('building near them sends birds off and turns heads, and the birds come back', () => {
  const { w } = street(); const m = createMotion(7); run(m, w, 30, 1);
  const sitting = m.birds.filter((b) => b.state === 'sit'); assert.ok(sitting.length > 3);
  const at = sitting[0].x; const near = sitting.filter((b) => Math.abs(b.x - Math.floor(at) - 0.5) < 6);
  const walker = m.walkers.find((p) => p.state === 'walk'); walker.x = at + 1;
  noticed(m, [{ x: Math.floor(at), y: 0, layer: 0 }]);
  assert.ok(near.every((b) => b.state === 'fly'), 'all take off'); assert.equal(walker.state, 'look'); assert.equal(walker.dir, -1);
  assert.ok(folk(m, w, PACES.busy).filter((q) => Math.abs(q.x - Math.floor(at) - 0.5) < 6).every((q) => q.pose === 'look'));
  const far = m.birds.filter((b) => !near.includes(b) && b.state === 'sit').length;
  run(m, w, 3, 1); assert.ok(far >= 0 && near.some((b) => b.state === 'away' || Math.abs(b.x - at) > 2));
  run(m, w, 60, 1); assert.ok(near.filter((b) => b.state !== 'away').length === near.length, 'and are back');
  assert.ok(m.walkers.every((p) => p.state !== 'look'));
});

test('workers arrive where you build, a crane joins a bigger job, and all of them leave', () => {
  const city = createCity(); const m = createMotion(9); let w = world(city);
  const put = (x, y) => { addBlock(city, x, y, 'flats'); w = world(city); noticed(m, [{ x, y, layer: 0 }]); step(m, 0.05, w, 1); };
  put(40, 0); run(m, w, 1.5, 1);
  assert.equal(crew(m, w).men.length, 1); assert.equal(m.cranes.length, 0); assert.ok(Math.abs(crew(m, w).men[0].y - 1) < 0.2, 'on top of the new block');
  for (let y = 1; y <= CRANE_AFTER; y++) put(40, y);
  run(m, w, 3, 1);
  assert.equal(m.cranes.length, 1); assert.ok(m.cranes[0].up === 1 && m.cranes[0].h > CRANE_AFTER + 2);
  const c = crew(m, w); assert.ok(c.men.length >= 1 && c.hoists.length === 1 && c.hoists[0].h === CRANE_AFTER + 1);
  assert.ok(Math.abs(m.cranes[0].x - 40.5) > 1, 'beside the job, not in it');
  run(m, w, WORKERS_STAY, 1); assert.equal(crew(m, w).men.length, 0); assert.equal(m.cranes.length, 1);
  run(m, w, CRANE_STAY, 1); assert.equal(m.cranes.length, 0); assert.equal(m.sites.length, 0);
  // building taken away again ends the job; building further back brings nobody
  put(60, 0); for (const k of [...city.cells.keys()]) city.cells.delete(k); w = world(city); run(m, w, 0.2, 1); assert.equal(m.sites.length, 0);
  noticed(m, [{ x: 20, y: 0, layer: 2 }]); assert.equal(m.sites.length, 0);
});

test('both lanes are in sight, except very close up, where the buildings keep the room', () => {
  const view = { w: 810, h: 900 };
  for (const id of ['street', 'floors', 'city']) { const c = levelCamera(id, startCamera(view), view); assert.ok(toScreen(c, view, c.x, LANES[1].y).y <= view.h + 1, id); }
  assert.equal(groundDepth(3.6), 1.5); assert.equal(groundDepth(10), 2); assert.ok(groundDepth(4.7) > 1.5 && groundDepth(4.7) < 2);
  const low = clampCamera({ x: 40, y: -99, zoom: 153 }, { w: 1280, h: 550 }); assert.ok(Math.abs(toScreen(low, { w: 1280, h: 550 }, 40, -1.5).y - 550) < 1, 'as before when close');
});

test('held still, nothing moves; and the same street moves the same way each time', () => {
  const { w } = street(); const m = createMotion(1); step(m, 0, w, 1); const was = JSON.stringify(m, (k, v) => (v instanceof Set ? [...v] : v));
  run(m, w, 5, PACES.still); assert.equal(JSON.stringify(m, (k, v) => (v instanceof Set ? [...v] : v)), was);
  const a = createMotion(1); const b = createMotion(1); run(a, w, 20); run(b, w, 20);
  assert.deepEqual(a.vehicles.map((v) => v.x), b.vehicles.map((v) => v.x)); assert.deepEqual(a.birds.map((v) => v.x), b.birds.map((v) => v.x));
});

test('a walking foot keeps its place on the ground, the other swings through, and knees bend one way', () => {
  const travel = STEP * 2; let first = null;
  for (let u = 0; u < 1; u += 0.02) {
    const p = legPose(u);
    // the foot, worked out again from the hip, the thigh and the shin
    const x = Math.sin(p.thigh) * LEG.thigh + Math.sin(p.shin) * LEG.shin; const y = p.hip - Math.cos(p.thigh) * LEG.thigh - Math.cos(p.shin) * LEG.shin;
    assert.ok(y > -0.012 && y < 0.06, `foot at ${y} when ${u}`); assert.ok(p.thigh - p.shin > -1e-6, 'knee forward');
    if (u < 0.6) { const ground = x + u * travel; first ??= ground; assert.ok(Math.abs(ground - first) < 0.012 && Math.abs(y) < 0.012, `slides ${ground - first} at ${u}`); }
  }
  assert.ok(legPose(0.8).foot.y > 0.03);
});

test('the lady in blue rolls backwards, a foot planted on the ground for each push', () => {
  let was = pushStroke(0); assert.ok(was.pushing && was.travel === 0 && was.lift === 0);
  for (let u = 0.01; u < 1; u += 0.01) {
    const now = pushStroke(u); assert.ok(now.travel >= was.travel - 1e-9, 'never the other way');
    // planted: the foot gains on the chair by just what the chair rolls away from it
    if (now.pushing) assert.ok(Math.abs((now.foot - now.travel) - STROKE.from) < 1e-9 && now.lift === 0);
    assert.ok(now.foot >= STROKE.from - 1e-9 && now.foot <= STROKE.to + 1e-9 && now.lift >= 0 && now.lift < 0.05);
    // and the leg can reach it from the seat, knee forward
    const [thigh, shin] = legTo(now.foot, 0.014 + now.lift - 0.2); const x = Math.sin(thigh) * LEG.thigh + Math.sin(shin) * LEG.shin; const y = -Math.cos(thigh) * LEG.thigh - Math.cos(shin) * LEG.shin;
    assert.ok(Math.abs(x - now.foot) < 0.004 && Math.abs(y - (0.014 + now.lift - 0.2)) < 0.006 && thigh > shin, `${u}: ${x} ${y}`);
    was = now;
  }
  assert.ok(Math.abs(pushStroke(0.999).travel - STRIDE) < 0.002 && Math.abs(pushStroke(0.999).foot - STROKE.from) < 0.002);
  const { w } = street(); const m = createMotion(3); step(m, 0, w, 1, null, WIDTH / 2);
  const a = m.lady; assert.ok(a && Math.abs(a.home - WIDTH / 2) < 1 && a.y === LADY_ROW, 'found where you are looking');
  let went = 0; let turned = 0; let rested = 0; let dir = a.dir; let x = a.x;
  run(m, w, 600, 1, () => {
    assert.equal(m.lady, a, 'always the same one'); const d = a.x - x; assert.ok(d * a.dir >= -1e-9 && Math.abs(d) < 0.05);
    went += Math.abs(d); x = a.x; if (a.dir !== dir) { turned++; dir = a.dir; } if (a.state === 'rest') rested++;
    assert.ok(Math.abs(a.x - a.home) < HOME_ROOM + 1.8, `far from home: ${a.x}`);
  });
  assert.ok(went > 30 && turned >= 3 && rested > 20, `${went} ${turned} ${rested}`);
  built_(m, [{ x: Math.floor(a.x), y: 0, layer: 0 }]); assert.equal(a.state, 'look');
  const held = a.x; run(m, w, 1, 1); assert.equal(a.x, held); run(m, w, 4, 1); assert.equal(a.state === 'look', false);
  const bare = createMotion(3); step(bare, 0, world(createCity()), 1, null, 30); assert.ok(bare.lady && Math.abs(bare.lady.home - 30) < 0.1, 'there even on an empty street');
});

test('a few people go about in powered wheelchairs: along the footpath, across at crossings, never queuing for a bus', () => {
  const { w } = street(); assert.equal(chairTarget(world(createCity()), 1), 0); assert.ok(chairTarget(w, 1) === 1 && chairTarget(w, 1.9) <= 2 && chairTarget(w, 0) === 0);
  const states = new Set(); let most = 0; let near = false;
  for (const seed of [1, 2, 3, 4]) {
    const m = createMotion(seed); step(m, 0, w, 1, null, WIDTH / 2);
    near ||= m.walkers.some((p) => p.chair && Math.abs(p.x - m.lady.home) < 6);
    let frames = 0; let withOne = 0;
    run(m, w, 300, PACES.busy, () => { const chairs = m.walkers.filter((p) => p.chair); frames++; if (chairs.length) withOne++; most = Math.max(most, chairs.length); for (const p of chairs) states.add(p.state); });
    assert.ok(withOne > frames * 0.8, `${withOne} of ${frames}`);
  }
  assert.ok(near); assert.ok(most >= 1 && most <= 3, `${most}`); assert.ok(states.has('walk') && states.has('cross'), [...states].join()); assert.ok(!states.has('wait') && !states.has('board'), [...states].join());
});

test('people crossing the road are seen face on coming towards us and from behind going away, and from the side otherwise', () => {
  const { w } = street(); const seen = new Set(); let wrong = 0;
  for (const seed of [1, 2, 3]) {
    const m = createMotion(seed); const before = new Map();
    run(m, w, 300, PACES.busy, () => {
      for (const p of m.walkers) {
        const view = facing(p); const was = before.get(p.id);
        if (p.state === 'cross' && was?.state === 'cross' && Math.abs(p.y - was.y) > 1e-6 && view !== (p.y < was.y ? 'front' : 'back')) wrong++;
        if (!['cross', 'queue'].includes(p.state)) assert.equal(view, null, p.state);
        if (view) seen.add(`${view}.${p.chair ? 'chair' : 'foot'}`);
        before.set(p.id, { state: p.state, y: p.y });
      }
    });
  }
  assert.equal(wrong, 0); for (const k of ['front.foot', 'back.foot']) assert.ok(seen.has(k), [...seen].join());
});

test('ibis go to the bins by day, one to a bin, put their heads in, and leave if the bin is taken away', () => {
  const M = Math.round(WIDTH / 2); const { city } = street([['street-bin', M + 4], ['foot-bin', M + 11], ['street-bin', M - 4]]); const w = world(city);
  assert.ok(w.bins.length >= 3 && w.bins.every((q) => q.id && q.y > 0 && Number.isFinite(q.x)));
  let fed = 0; let looked = 0; const used = new Set(); let m;
  for (const seed of [1, 2, 3, 4]) {
    m = createMotion(seed);
    run(m, w, 90, 1, () => {
      const at = m.birds.filter((b) => b.state === 'sit' && b.on === 'bin');
      assert.equal(new Set(at.map((b) => b.bin)).size, at.length, 'one to a bin');
      for (const b of at) { assert.equal(b.kind, 'ibis'); const q = w.bins.find((o) => o.id === b.bin); assert.ok(Math.abs(b.x - q.x) < 0.2 && Math.abs(b.y - q.y) < 0.05); assert.equal(Math.sign(q.x - b.x), b.dir, 'facing into it'); used.add(b.bin); if (b.act === 'feed') fed++; else looked++; }
    });
    if (m.birds.some((b) => b.on === 'bin' && b.state === 'sit')) break;
  }
  assert.ok(used.size >= 1 && fed > looked && looked > 0, `${used.size} bins, ${fed} head down, ${looked} looking`);
  const without = { ...w, bins: [] }; run(m, without, 20, 1);
  assert.ok(!m.birds.some((b) => b.state === 'sit' && b.on === 'bin'), 'none left sitting on nothing');
  assert.equal(chairTarget(w, 1), 1); assert.ok(chairTarget(w, PACES.busy) <= 2);
});

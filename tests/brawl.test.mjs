// The punch-up at a run-down house, and the police who come to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity } from '../src/core/city.js';
import { addThing } from '../src/core/street.js';
import { starterStreet } from './houses-street.mjs';
import { createMotion } from '../src/core/motion.js';
import { stepBrawl, brawlView, startBrawl, response, BRAWL } from '../src/core/brawl.js';
import { messOf } from '../src/core/adds.js';

const houses = (city) => [...city.street.values()].filter((t) => t.kind.startsWith('house-'));
const setMess = (city, t, mess) => city.street.set(t.id, { ...t, mess });

test('a brawl only starts at a house that has been let go, and happens by itself in time', () => {
  const tidy = createCity(); addThing(tidy, 'house-brick', 40); const m0 = createMotion(1);
  for (let i = 0; i < 4000; i++) { m0.t += 0.5; stepBrawl(m0, 0.5, tidy, 1, 12); } assert.equal(m0.brawl.now, null); assert.equal(m0.brawl.done, 0);
  const city = createCity(); starterStreet(city); const m = createMotion(1); let started = 0; let was = false;
  for (let i = 0; i < 8000; i++) { m.t += 0.5; stepBrawl(m, 0.5, city, 1, 20); if (m.brawl.now && !was) started++; was = !!m.brawl.now; }
  assert.ok(started >= 3, String(started));
  const house = city.street.get(startBrawl(createMotion(2), city, houses(city).find((t) => messOf(t) >= 5).id) && houses(city).find((t) => messOf(t) >= 5).id); assert.ok(house);
});

test('it runs in order: a scuffle, the neighbour rings, the police come, the fighters scatter, the officers go in and out', () => {
  const city = createCity(); starterStreet(city); const bad = houses(city).find((t) => messOf(t) >= 5); const m = createMotion(1);
  assert.ok(startBrawl(m, city, bad.id)); const q = m.brawl.now; const seen = new Set();
  for (let t = 0; t < q.leave + q.drive + 2; t += 0.25) {
    m.t = q.t0 + t; stepBrawl(m, 0.25, city, 1, 12); const v = brawlView(m, city); if (!v) break; seen.add(v.phase);
    if (t > 1.5 && t < q.arrive - 3) assert.ok(v.fighters.length >= 2 && v.fighters.every((f) => ['swing', 'shove', 'grapple', 'stagger', 'shout'].includes(f.pose)), `${t} ${JSON.stringify(v.fighters.map((f) => f.pose))}`);
    if (t > q.call + 2 && t < Math.min(q.arrive - 2, q.call + 4.5) && v.neighbour) assert.equal(v.neighbour.pose, 'phone');
    if (v.car) assert.ok(Math.abs(v.car.x - q.park) <= BRAWL.from + 0.01);
    if (t > q.arrive + 4 && t < q.leave - 2) { assert.equal(v.fighters.length, 0); assert.equal(v.officers.length, 2); assert.ok(v.car && v.car.x === q.park && !v.car.moving); }
  }
  assert.deepEqual([...seen], ['brawl', 'called', 'police', 'gone']); assert.equal(m.brawl.now, null); assert.equal(m.brawl.done, 1);
});

test('the police are quick in a tidy street and slow in a run-down one', () => {
  const make = (mess) => { const c = createCity(); for (const x of [36, 42, 48]) addThing(c, 'house-brick', x); const hs = houses(c); for (const t of hs) setMess(c, c.street.get(t.id), mess); setMess(c, c.street.get(hs[1].id), 5); return [c, c.street.get(hs[1].id)]; };
  const [a, ha] = make(0); const [b, hb] = make(5); assert.ok(response(a, ha) < response(b, hb) - 15, `${response(a, ha)} ${response(b, hb)}`);
  assert.ok(response(a, ha) >= BRAWL.quick && response(b, hb) <= BRAWL.slow);
});

test('tidying the house stops it, and it stays still while the street is held', () => {
  const city = createCity(); starterStreet(city); const bad = houses(city).find((t) => messOf(t) >= 5); const m = createMotion(1); startBrawl(m, city, bad.id);
  const was = JSON.stringify(brawlView(m, city)); stepBrawl(m, 1, city, 0, 12); assert.equal(JSON.stringify(brawlView(m, city)), was);
  setMess(city, city.street.get(bad.id), 0); m.t += 3; stepBrawl(m, 1, city, 1, 12); assert.ok(m.brawl.now.arrive <= 4.1, String(m.brawl.now.arrive));
  city.street.delete(bad.id); stepBrawl(m, 1, city, 1, 12); assert.equal(m.brawl.now, null);
});

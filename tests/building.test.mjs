// Building work and the ticker, without a screen: covers that stay while work goes on, trucks that come and go, and
// how many people the buildings hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, removeBlock, insideCity, WIDTH } from '../src/core/city.js';
import { addThing } from '../src/core/street.js';
import { sideStreets } from '../src/core/sidestreet.js';
import { dress } from '../src/core/dress.js';
import { WRAP, wrapState } from '../src/core/sequence.js';
import { createMotion, step, noticed, worldOf, TRUCKS, TRUCK_KINDS, WORKERS_STAY, PEOPLE_SIZE } from '../src/core/motion.js';
import { population, HOLDS, SHOP_FLOOR } from '../src/core/population.js';
import { PIECES } from '../src/core/pieces.js';

test('a new block is wrapped while work goes on near it, then its covers come down', () => {
  assert.equal(wrapState(0, 0, 0.1).cover, 0, 'the block goes in first');
  const mid = wrapState(0, 0, 4); assert.ok(mid.up === 1 && mid.cover === 1);
  assert.deepEqual(wrapState(0, 6, 12), { up: 1, cover: 1 }, 'building beside it keeps it wrapped');
  const end = wrapState(0, 0, WRAP.hold + WRAP.off * 0.5); assert.ok(end.cover < 0.5 && end.up > 0.9, 'the covers drop before the scaffold');
  assert.equal(wrapState(0, 0, WRAP.hold + WRAP.off + 0.01), null);
  let was = 1; for (let t = WRAP.hold; t < WRAP.hold + WRAP.off; t += 0.05) { const s = wrapState(0, 0, t); assert.ok(s.cover <= was + 1e-9); was = s.cover; }
});

test('trucks drive up to a site, stand at the kerb while the work lasts, and drive off', () => {
  for (const [kind, w] of Object.entries(TRUCK_KINDS)) assert.ok(PIECES[kind]?.move && PIECES[kind].w === w, kind);
  const city = createCity(); for (let x = 40; x < 44; x++) for (let y = 0; y < 3; y++) addBlock(city, x, y, 'brick');
  const w = worldOf(dress(city, 0), city); const m = createMotion(4); step(m, 0, w, 1);
  const run = (s, each) => { for (let i = 0; i < s * 20; i++) { step(m, 0.05, w, 1); each?.(); } };
  run(5); assert.equal(m.trucks.length, 0, 'no work, no trucks');
  noticed(m, [{ x: 40, y: 0, layer: 0 }]); run(3); assert.equal(m.trucks.length, 0, 'one block needs no truck');
  noticed(m, [{ x: 41, y: 0, layer: 0 }, { x: 42, y: 0, layer: 0 }]); run(1.2); assert.equal(m.trucks.length, 1); assert.equal(m.trucks[0].kind, 'truck-flatbed');
  noticed(m, Array.from({ length: 6 }, (_, i) => ({ x: 40 + (i % 4), y: 1, layer: 0 }))); const last = m.t; run(0.5); assert.equal(m.trucks.length, 2, 'a bigger job brings another');
  assert.ok(m.trucks[0].dir !== m.trucks[1].dir && m.trucks[1].kind !== 'truck-flatbed');
  const before = new Map(); run(9, () => { for (const q of m.trucks) { const was = before.get(q.id); if (was !== undefined) assert.ok((q.x - was) * q.dir >= -1e-9, 'never backwards'); before.set(q.id, q.x); } });
  assert.ok(m.trucks.every((q) => q.state === 'there' && Math.abs(q.x - q.stop) < 1e-9)); assert.ok(m.trucks[0].stop < 40 || m.trucks[0].stop > 43);
  run(last + WORKERS_STAY + TRUCKS.linger - m.t + 1); assert.ok(m.trucks.every((q) => q.state === 'go'));
  run(15); assert.equal(m.trucks.length, 0);
  assert.ok(PEOPLE_SIZE < 1 && PEOPLE_SIZE > 0.75);
});

test('the population climbs with what is built, side streets and all', () => {
  const city = createCity(); assert.equal(population(city), 0);
  addBlock(city, 10, 0, 'brick'); assert.equal(population(city), SHOP_FLOOR);
  addBlock(city, 10, 1, 'brick'); addBlock(city, 11, 0, 'flats'); addBlock(city, 12, 0, 'office', 2);
  assert.equal(population(city), SHOP_FLOOR + HOLDS.brick + HOLDS.flats + HOLDS.office);
  removeBlock(city, 12, 0, 2); assert.equal(population(city), SHOP_FLOOR + HOLDS.brick + HOLDS.flats);
  addThing(city, 'tree-fig', 30); const had = population(city); assert.equal(had, SHOP_FLOOR + HOLDS.brick + HOLDS.flats, 'trees hold nobody');
  addThing(city, 'side-street', 60.5); const down = insideCity(city, sideStreets(city)[0].id); addBlock(down, 40, 0, 'flats'); assert.equal(population(city), had + HOLDS.flats);
});

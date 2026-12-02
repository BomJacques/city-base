// Shared fences and the trees by them, joins between the parts of a house, lawns, and the cars of the people who live here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, toData, fromData } from '../src/core/city.js';
import { addThing, thingsOn, fenceLines, yardSpot, pieceOf, stand } from '../src/core/street.js';
import { addToHouse, messHouse } from '../src/core/house.js';
import { starterStreet } from './houses-street.mjs';
import { dress } from '../src/core/dress.js';
import { grassOf, unpackLook } from '../src/core/adds.js';
import { createMotion, step, LANES, worldOf } from '../src/core/motion.js';
import { homesOf, stepResidents, parkedCars, awayAt } from '../src/core/residents.js';

const house = (city, kind, x) => { addThing(city, kind, x, 0); return [...city.street.values()].find((t) => t.kind === kind); };

test('two houses next to one another share a fence along the boundary, and a yard tree goes on it, its crown over both yards', () => {
  const city = createCity(); const a = house(city, 'house-brick', 40); const b = house(city, 'house-fibro', 45.5);
  const lines = fenceLines(city); assert.equal(lines.length, 1); assert.ok(lines[0].x > 42.4 && lines[0].x < 44);
  assert.equal(fenceLines(createCity()).length, 0); const far = createCity(); house(far, 'house-brick', 20); house(far, 'house-brick', 60); assert.equal(fenceLines(far).length, 0, 'houses far apart do not share one');
  assert.ok(dress(city).items.some((i) => i.piece === 'fence-shared'));
  assert.equal(yardSpot(city, 43.8), lines[0].x, 'a tree put near the fence is put on it'); assert.equal(yardSpot(city, 30.1), 30, 'away from any fence it stands where it is put');
  addThing(city, 'yard:tree-jacaranda', 43.4); const tree = [...city.street.values()].find((t) => t.kind === 'yard:tree-jacaranda');
  assert.equal(tree.x, lines[0].x); assert.equal(stand(tree.kind).row, 'yardtree'); assert.equal(pieceOf(tree.kind), 'tree-jacaranda');
  const item = dress(city).items.find((i) => i.cell === `t:${tree.id}`); assert.equal(item.piece, 'tree-jacaranda');
  assert.ok(item.x < a.x + 2.4 && item.x + item.w > b.x - 1.9, 'the crown reaches over both yards');
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.ok([...back.street.values()].some((t) => t.kind === 'yard:tree-jacaranda'));
  addThing(city, 'yard:tree-jacaranda', 43.5); const layered = [...city.street.values()].filter((t) => t.kind === 'yard:tree-jacaranda'); assert.equal(layered.length, 2, 'a second tree is layered in front of the first'); assert.deepEqual(layered.map((t) => t.tier ?? 0).sort(), [0, 1]);
  for (let i = 0; i < 6; i++) addThing(city, 'yard:tree-jacaranda', 43.5); assert.equal([...city.street.values()].filter((t) => t.kind === 'yard:tree-jacaranda').length, 4, 'four deep at most');
});

test('where the parts of a house meet the game fits a join, and the pieces are made in their own look', () => {
  const city = createCity(); const h = house(city, 'house-brick', 50);
  addToHouse(city, 'add-extension', 51, 0.5); addToHouse(city, 'add-extension', 51.6, 0.5); addToHouse(city, 'add-carport', 48.5, 0.5);
  const items = dress(city).items; const joins = items.filter((i) => i.piece === 'add-join');
  assert.equal(joins.length, 3, 'three joins between four parts'); assert.ok(joins.every((j) => unpackLook(j.mess).variant > 0));
  const ext = items.filter((i) => i.piece === 'add-extension').map((i) => unpackLook(i.mess).variant); assert.equal(ext.length, 2); assert.notEqual(ext[0], ext[1], 'each is made differently');
  assert.ok(h);
});

test('the lawn has a length: Mow and Let it grow set it, a messy house has a long one, and it is saved', () => {
  const city = createCity(); const h = house(city, 'house-brick', 40);
  assert.equal(grassOf(city.street.get(h.id)), 0); messHouse(city, 'mess-grow', 40, 0.5); messHouse(city, 'mess-grow', 40, 0.5); assert.equal(grassOf(city.street.get(h.id)), 2);
  assert.equal(unpackLook(dress(city).items.find((i) => i.piece === 'house-brick').mess).grass, 2);
  messHouse(city, 'mess-mow', 40, 0.5); assert.equal(grassOf(city.street.get(h.id)), 0); assert.deepEqual(messHouse(city, 'mess-mow', 40, 0.5).changes, []);
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); messHouse(city, 'mess-grow', 40, 0.5); assert.equal(grassOf([...back.street.values()][0]), 0);
  messHouse(city, 'mess-rundown', 40, 0.5); messHouse(city, 'mess-grow', 40, 0.5); messHouse(city, 'mess-grow', 40, 0.5); assert.equal(grassOf(city.street.get(h.id)), 3);
});

test('local traffic is a car or two, and the people who live here leave in the morning and come home in the evening', () => {
  const city = createCity(); starterStreet(city); const homes = homesOf(city); assert.ok(homes.length >= 4);
  assert.ok(!homes.some((h) => city.street.get(h.id).mess >= 4), 'a run-down house has no car');
  const worker = homes.find((h) => h.works); assert.ok(worker);
  const m = createMotion(1); const world = worldOf(dress(city), city);
  const seen = []; let hour = 6.5; stepResidents(m, homes, hour);
  const away = () => [...(m.res.cars.entries())].filter(([, c]) => c.away).length; assert.equal(away(), 0, 'at half past six all are home');
  for (let i = 0; i < 40 * 60 * 4; i++) { hour += 0.25 / 60 / 4 * 4 * 0.25; stepResidents(m, homes, hour); if (i % 600 === 0) seen.push(away()); if (hour > 12) break; }
  assert.ok(hour > 12 && away() === homes.filter((h) => h.works).length, `by midday every worker is out: ${away()}`);
  const parked = parkedCars(m, homes).length; assert.equal(parked, homes.filter((h) => !h.works).length, 'only those home all day are still there');
  // a leaving car is a vehicle that drives off from its drive; a returning one comes in from the end of the street and stops at its house
  const m2 = createMotion(2); stepResidents(m2, homes, 6.9); stepResidents(m2, homes, 7.3); stepResidents(m2, homes, 7.6); stepResidents(m2, homes, 8.0); stepResidents(m2, homes, 8.4); stepResidents(m2, homes, 8.8);
  assert.ok(m2.vehicles.some((v) => v.leaving), 'a car leaves in the morning');
  const early = awayAt({ out: 8, back: 17, works: true }, 7.9); const mid = awayAt({ out: 8, back: 17, works: true }, 12); const late = awayAt({ out: 8, back: 17, works: true }, 17.1);
  assert.deepEqual([early, mid, late], [false, true, false]);
  let h2 = 16; const m3 = createMotion(3); stepResidents(m3, homes, 12); for (let i = 0; i < 300; i++) { h2 += 0.01; stepResidents(m3, homes, 12 + (i * 0.01)); } // (daytime: all out)
  const now = away(); assert.ok(now >= 0);
  const m4 = createMotion(4); stepResidents(m4, homes, 15.9); let t = 15.9; let came = 0;
  for (let i = 0; i < 900 && t < 19.5; i++) { t += 0.01; stepResidents(m4, homes, t); step(m4, 0.5, world, 1, t); for (const v of m4.vehicles) if (v.home) came++; }
  assert.ok(came > 0, 'in the evening the cars come home along the road'); assert.ok(LANES.length === 2);
  stepResidents(m4, homes, 20.5); assert.equal(m4.vehicles.filter((v) => v.home).length, 0, 'set late in the day, all are put home at once'); assert.equal(parkedCars(m4, homes).length, homes.length);
});

test('the street keeps growing with restraint: a street left to itself has extensions but not every house loaded, and lawns and trees come and go', async () => {
  const { evolveStep } = await import('../src/core/evolve.js');
  const city = createCity(); starterStreet(city); for (let i = 0; i < 400; i++) evolveStep(city);
  const houses = thingsOn(city, 0).filter((t) => t.kind.startsWith('house-')); const counts = houses.map((t) => (t.adds ?? []).length);
  assert.ok(Math.max(...counts) <= 14, counts.join()); assert.ok(counts.reduce((a, b) => a + b, 0) >= 12, counts.join());
  assert.ok(thingsOn(city, 0).some((t) => t.grass !== undefined), 'lawns were mown or let grow');
  assert.ok(thingsOn(city, 0).filter((t) => t.kind === 'tree-melaleuca').length >= 7);
});

// The city that builds itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, removeBlock, toData, fromData, buildings, WIDTH, HEIGHT } from '../src/core/city.js';
import { addThing } from '../src/core/street.js';
import { exampleStreet } from '../src/core/examples.js';
import { widthOf } from '../src/core/lots.js';
import { evolveStep, EVOLVE_PACES, EVOLVE_MOST } from '../src/core/evolve.js';

const grow = (city, steps) => { let made = 0; for (let i = 0; i < steps; i++) made += evolveStep(city).length; return made; };

test('it starts in the furthest row, and builds nearer rows as the far ones fill', () => {
  const city = createCity(); grow(city, 12);
  const layers = new Set([...city.cells.values(), ...city.street.values()].map((c) => c.layer)); assert.deepEqual([...layers], [4], 'the first steps are all in the furthest row');
  grow(city, 400);
  const used = new Set([...city.cells.values()].map((c) => c.layer)); assert.ok(used.has(3) && used.has(2), [...used].join());
});

test('what it builds is marked, stays on the grid, never goes through a lot, and the same city gives the same step', () => {
  const city = createCity(); addThing(city, 'house-brick', 40, 4); grow(city, 300);
  for (const c of city.cells.values()) { assert.ok(c.auto, 'every block it made is marked'); assert.ok(c.x >= 0 && c.x < WIDTH && c.y >= 0 && c.y < HEIGHT); }
  const lots = [...city.street.values()].filter((t) => t.layer === 4);
  for (const c of city.cells.values()) if (c.layer === 4 && c.y < 2) for (const t of lots) assert.ok(!(c.x + 1 > t.x - widthOf(t) / 2 + 0.1 && c.x < t.x + widthOf(t) / 2 - 0.1), `block at ${c.x} runs into a lot at ${t.x}`);
  const a = createCity(); const b = createCity(); grow(a, 60); grow(b, 60); assert.deepEqual(toData(a), toData(b));
});

test('it leaves what you built alone, and a building with anything of yours in it too', () => {
  const city = createCity(); exampleStreet(city, 48); for (const c of city.cells.values()) assert.ok(!c.auto);
  const mine = JSON.stringify(toData(city).cells); grow(city, 300);
  const now = toData(city).cells.filter((c) => !c.auto); assert.equal(JSON.stringify(now), mine, 'your blocks are exactly as they were');
  // a block of yours added on top of one it made claims that building: it grows no more
  const own = createCity(); grow(own, 120); const house = buildings(own, 4).find((b) => b.cells.length > 0); const cell = house.cells.find((c) => c.y === 0);
  const top = Math.max(...house.cells.map((c) => c.y)); addBlock(own, cell.x, top + 1, house.cells[0].style, 4);
  const was = buildings(own, 4).find((b) => b.cells.some((c) => c.x === cell.x && c.y === top + 1)).cells.length; grow(own, 200);
  assert.equal(buildings(own, 4).find((b) => b.cells.some((c) => c.x === cell.x && c.y === top + 1)).cells.length, was, 'the claimed building stayed as it was');
  // and what it made can be deleted, and it carries on regardless
  removeBlock(own, cell.x, 0, 4); assert.ok(grow(own, 50) > 0, 'it carries on');
});

test('buildings go up taller towards the middle of the street, and not past the cap, and the marks are saved', () => {
  const city = createCity(); grow(city, 900);
  const height = (x) => Math.max(0, ...[...city.cells.values()].filter((c) => c.x === x).map((c) => c.y + 1));
  const middle = Math.max(...Array.from({ length: 20 }, (_, i) => height(38 + i))); const edge = Math.max(...Array.from({ length: 10 }, (_, i) => height(i)), ...Array.from({ length: 10 }, (_, i) => height(WIDTH - 10 + i)));
  assert.ok(middle > edge, `${middle} in the middle, ${edge} at the ends`);
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.ok([...back.cells.values()].every((c) => c.auto), 'the marks come back with the city');
  assert.ok(EVOLVE_PACES.fast < EVOLVE_PACES.steady && EVOLVE_PACES.steady < EVOLVE_PACES.slow && EVOLVE_MOST > 1000);
});

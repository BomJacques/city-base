// Clearing up: the bulldozer comes to a burnt building, knocks it down, loads semi-trailer trucks, and the lot ends bare.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock } from '../src/core/city.js';
import { addThing } from '../src/core/street.js';
import { ruinTargets, sendDozer, stepClean, clearChanges, cleanView, CLEAN } from '../src/core/cleanup.js';

const run = (city, m, seconds, auto = false) => {
  const events = [];
  for (let i = 0; i < seconds * 4; i++) { m.t += 0.25; for (const ev of stepClean(m, 0.25, ruinTargets(city, new Map()), 1, { auto })) { events.push(ev.type); clearChanges(city, ev); } }
  return events;
};

test('the bulldozer flattens a burnt shell, then the lot is cleared', () => {
  const city = createCity('t'); addThing(city, 'house-timber', 20, 0); const t = [...city.street.values()][0]; city.street.set(t.id, { ...t, burnt: 1, mess: 9 });
  const m = { t: 0 }; sendDozer(m, ruinTargets(city, new Map())[0], 0);
  const events = run(city, m, 120);
  assert.deepEqual(events, ['flatten', 'clear']);
  assert.equal(city.street.size, 0, 'the lot is bare');
});

test('trucks come one to a load, and each leaves loaded', () => {
  const city = createCity('t'); addThing(city, 'house-queenslander', 30, 0); const t = [...city.street.values()][0]; city.street.set(t.id, { ...t, burnt: 2, mess: 9 });
  const m = { t: 0 }; sendDozer(m, ruinTargets(city, new Map())[0], 0);
  const seen = new Map();
  for (let i = 0; i < 400; i++) { m.t += 0.25; stepClean(m, 0.25, [], 1, { auto: false }); for (const q of cleanView(m)?.trucks ?? []) seen.set(q.id, Math.max(seen.get(q.id) ?? 0, q.load)); }
  assert.ok(seen.size >= 2, 'more than one truck for a big lot');
  assert.ok([...seen.values()].every((l) => l === 1), 'every truck left full');
});

test('left alone, a burnt building is cleared a few seconds after the fire, one at a time', () => {
  const city = createCity('t'); for (const x of [20, 30]) addThing(city, 'house-brick', x, 0);
  for (const t of [...city.street.values()]) city.street.set(t.id, { ...t, burnt: 1, mess: 9 });
  const m = { t: 0 }; const events = run(city, m, 200, true);
  assert.equal(events.filter((e) => e === 'clear').length, 2); assert.equal(city.street.size, 0);
  assert.ok(CLEAN.delay > 0);
});

test('a block-built burnt building is taken away block by block', () => {
  const city = createCity('t'); for (let x = 10; x < 13; x++) for (let y = 0; y < 2; y++) addBlock(city, x, y, 'flats', 0);
  const cells = [...city.cells.values()]; assert.equal(cells.length, 6);
  const target = { id: 's:0:flats:1', kind: 'section', cells: cells.map((c) => [c.x, c.y]), x0: 10, x1: 13, top: 2, burnt: 1 };
  const m = { t: 0 }; sendDozer(m, target, 0);
  for (let i = 0; i < 400; i++) { m.t += 0.25; for (const ev of stepClean(m, 0.25, [], 1, { auto: false })) clearChanges(city, ev); }
  assert.equal(city.cells.size, 0);
});

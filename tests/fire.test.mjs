// Fire: it spreads to buildings close by, leaves a shell or a heap, fire engines come and put it out, and what is left saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, toData, fromData, setPref } from '../src/core/city.js';
import { addThing } from '../src/core/street.js';
import { messHouse } from '../src/core/house.js';
import { fireTargets, lightFire, stepFire, applyBurnt, fireView, FIRE } from '../src/core/fire.js';

const street = (kinds) => { const city = createCity('t'); for (const [k, x] of kinds) addThing(city, k, x, 0); return city; };
const run = (city, seconds, { engines = true, start = 0 } = {}) => {
  const m = { t: 0 }; const first = [...city.street.values()][start]; lightFire(m, fireTargets(city, new Map()), `t:${first.id}`, 12);
  const seen = []; let engine = false;
  for (let i = 0; i < seconds * 4; i++) {
    m.t += 0.25; if (!engines) m.fire.engines = [];
    const done = stepFire(m, 0.25, city, fireTargets(city, new Map()), 1, 12, { auto: false }); if (!engines) { m.fire.engines = []; }
    for (const e of done) { seen.push(e); applyBurnt(city, e); }
    if (m.fire.engines.length) engine = true;
  }
  return { m, seen, engine };
};

test('a fire with nobody to stop it burns a house right out, or down', () => {
  const city = street([['house-timber', 20]]);
  const { seen } = run(city, 200, { engines: false });
  assert.equal(seen.length, 1); assert.ok(seen[0].burnt >= 1);
  const t = [...city.street.values()][0]; assert.equal(t.burnt, seen[0].burnt); assert.equal(t.mess, 9);
});

test('fire jumps to close neighbours and not to far ones', () => {
  // (a row of timber houses, 1 bay apart, and one house far off: some of the row catches, the far one never does)
  const city = street([['house-timber', 20], ['house-fibro', 24.5], ['house-timber', 29], ['house-fibro', 33.5], ['house-timber', 38], ['house-fibro', 42.5], ['house-brick', 90]]);
  const { seen } = run(city, 400, { engines: false });
  const kinds = seen.map((e) => city.street.get(e.thing).x);
  assert.ok(kinds.length >= 2, 'it spread along the row');
  assert.ok(!kinds.includes(90), 'the far house did not catch');
});

test('a fire engine comes, sprays, and saves a building put out early', () => {
  const city = street([['house-brick', 20]]);
  const { m, seen, engine } = run(city, 120);
  assert.ok(engine, 'an engine came');
  assert.ok(seen.length === 1 && seen[0].burnt === 0, 'the fire was put out before it took the house');
  assert.equal([...city.street.values()][0].burnt, undefined);
  assert.ok(m.fire.engines.every((e) => e.leave), 'and it drove off again');
});

test('the same fire goes the same way every time', () => {
  const a = street([['house-timber', 20], ['house-fibro', 24.5]]); const b = street([['house-timber', 20], ['house-fibro', 24.5]]);
  assert.deepEqual(run(a, 200).seen, run(b, 200).seen);
});

test('what a fire left is saved, and Spotless builds it again', () => {
  const city = street([['house-timber', 20]]); const t = [...city.street.values()][0];
  applyBurnt(city, { id: `t:${t.id}`, kind: 'lot', thing: t.id, burnt: 2 });
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); const b = [...back.street.values()][0];
  assert.equal(b.burnt, 2);
  const got = messHouse(city, 'mess-spotless', 20, 0.5, 0); for (const c of got.changes) assert.ok(c);
  assert.equal(city.street.get(t.id).burnt, undefined); assert.equal(got.label, 'Built again');
});

test('a block-built building keeps its burnt look in the section choices', () => {
  const city = createCity('t'); setPref(city, 's:0:flats:1', { burnt: 1 });
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.equal(back.prefs.get('s:0:flats:1').burnt, 1);
});

test('the view shows engines driving in, standing, and leaving', () => {
  const city = street([['house-brick', 20]]); const { m } = run(city, 30);
  const v = fireView(m); assert.ok(v && v.fires.length === 1);
  assert.ok(v.engines.length >= 1 && v.engines.every((e) => Number.isFinite(e.x)));
  assert.ok(FIRE.from > 0);
});

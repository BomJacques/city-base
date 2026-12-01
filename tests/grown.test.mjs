// Buildings that grow: homes, business and health.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, removeBlock, cellAt, grown, toData, fromData, key } from '../src/core/city.js';
import { STYLES, FAMILIES, FAMILY_IDS, stageOf } from '../src/core/styles.js';
import { PIECES } from '../src/core/pieces.js';
import { dress } from '../src/core/dress.js';
import { population } from '../src/core/population.js';
import { capture, stamp, readSaved } from '../src/core/saved.js';
import { DRAWN } from '../src/art/standin.js';

const block = (city, style, x0, x1, y0, y1, layer = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) addBlock(city, x, y, style, layer); };
const kinds = (city, layer = 0) => [...new Set([...grown(city).cells.values()].filter((c) => c.layer === layer).map((c) => c.style))];
const pieces = (city) => dress(city).items.map((i) => i.piece);

test('each family grows through its kinds as the building gets taller, the whole of it at once', () => {
  for (const [family, ladder] of [['home', [[1, 'house'], [2, 'house'], [3, 'units'], [4, 'flats'], [7, 'flats'], [8, 'tower'], [20, 'tower']]], ['business', [[1, 'brick'], [3, 'commercial'], [6, 'office']]], ['health', [[1, 'surgery'], [3, 'medical'], [5, 'hospital']]]]) {
    for (const [floors, kind] of ladder) {
      assert.equal(stageOf(family, floors), kind);
      const city = createCity(); block(city, family, 10, 14, 0, 0); block(city, family, 12, 12, 1, floors - 1);
      assert.deepEqual(kinds(city), [kind], `${family} of ${floors}`);
      assert.ok([...city.cells.values()].every((c) => c.style === family), 'what was asked for is what is kept');
    }
  }
});

test('buildings apart grow on their own, and one shrinks back when its top is taken off', () => {
  const city = createCity(); block(city, 'home', 10, 12, 0, 0); block(city, 'home', 20, 22, 0, 4);
  assert.deepEqual(kinds(city).sort(), ['flats', 'house']);
  for (let y = 4; y > 1; y--) for (let x = 20; x <= 22; x++) removeBlock(city, x, y);
  assert.deepEqual(kinds(city), ['house']);
  const old = createCity(); block(old, 'brick', 5, 8, 0, 9); assert.deepEqual(kinds(old), ['brick'], 'blocks of the first three styles stay as they were');
  assert.equal(grown(old), old);
});

test('every kind is drawn from pieces that exist, with a drawing for each', () => {
  for (const id of FAMILY_IDS) for (const [floors, kind] of FAMILIES[id].stages) {
    assert.ok(STYLES[kind].walls.length >= FAMILIES[id].walls.length, kind);
    for (let seed = 0; seed < 6; seed++) {
      const city = createCity(); block(city, id, 4 + seed * 9, 8 + seed * 9, 0, floors); const made = dress(city);
      for (const i of made.items) { assert.ok(PIECES[i.piece], `${kind}: ${i.piece}`); assert.ok(DRAWN.includes(i.piece), `${i.piece} is drawn`); assert.ok(i.tint === null || /^#[0-9a-f]{6}$/.test(i.tint), `${kind} ${i.piece} ${i.tint}`); }
    }
  }
});

test('a house has a pitched roof and a door; health buildings put up their boards', () => {
  const home = createCity(); block(home, 'home', 10, 13, 0, 0); const house = pieces(home);
  assert.ok(house.some((p) => /^pitch-/.test(p)) && !house.some((p) => /^top-|awning|^sign-/.test(p)), house.join());
  assert.ok(house.some((p) => p === 'gnd-house-door' || p === 'gnd-house-stair'));
  for (const [floors, sign] of [[1, 'sign-surgery'], [3, 'sign-medical'], [6, 'sign-hospital']]) { const city = createCity(); block(city, 'health', 10, 13, 0, floors - 1); assert.ok(pieces(city).includes(sign), sign); }
  const shops = createCity(); block(shops, 'business', 10, 14, 0, 3); assert.ok(pieces(shops).some((p) => /^awning/.test(p)), 'shops stay at the street of a commercial building');
});

test('people are counted by what the building is, and it is saved, copied and stamped as what was asked for', () => {
  const city = createCity(); block(city, 'home', 10, 13, 0, 0); const low = population(city); block(city, 'home', 10, 13, 1, 8); assert.ok(population(city) > low * 12);
  const again = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.deepEqual(kinds(again), ['tower']); assert.equal(again.cells.get(key(0, 10, 0)).style, 'home');
  const copy = capture(city, dress(city), 11, 0); assert.equal(readSaved([JSON.parse(JSON.stringify(copy))]).length, 1);
  stamp(city, copy, 40, 0); assert.equal(cellAt(city, 40, 0).style, 'home'); assert.deepEqual(kinds(city), ['tower']);
});

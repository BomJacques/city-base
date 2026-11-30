// Alleys without a screen: where they open, what stands in them, and drawn buildings leaving room.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, WIDTH } from '../src/core/city.js';
import { findAlleys, alleyThings, ALLEY } from '../src/core/alleys.js';
import { dress } from '../src/core/dress.js';
import { findLinks } from '../src/core/links.js';
import { addDrawn, addSketch, drawnList, SLIM } from '../src/core/drawn.js';
import { box } from '../src/core/shapes.js';

const build = (list) => { const city = createCity(); for (const [style, x, y] of list) addBlock(city, x, y, style); return city; };
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

test('an alley opens between different buildings side by side, and nowhere else', () => {
  const city = build([['brick', 10, 0], ['brick', 10, 1], ['brick', 11, 0], ['flats', 12, 0], ['flats', 12, 1], ['flats', 12, 2], ['office', 20, 0]]);
  assert.deepEqual([...findAlleys(city)], [[12, [0]]]);
  // bays that share a floor of one style are one building, whatever is stacked on them
  const one = build([['brick', 5, 0], ['brick', 6, 0], ['office', 5, 1], ['flats', 6, 1]]);
  assert.equal(findAlleys(one).size, 0);
  assert.equal(findAlleys(build([['brick', 5, 0], ['flats', 6, 1]])).size, 0);
});

test('both sides draw in, so that nothing of either building is left in the alley', () => {
  const city = build([['brick', 10, 0], ['brick', 10, 1], ['flats', 11, 0], ['flats', 11, 1]]);
  const items = dress(city).items; const walls = items.filter((i) => i.z === 10);
  for (const w of walls) { const left = w.cell.split(',')[1] === '10'; assert.ok(left ? w.x + w.w <= 11 - ALLEY + 1e-9 : w.x >= 11 + ALLEY - 1e-9, `${w.cell} ${w.x} ${w.w}`); }
  assert.equal(items.filter((i) => i.piece === 'alley-dark').length, 2);
  assert.ok(!items.some((i) => i.piece === 'party'));
  const same = dress(build([['brick', 10, 0], ['brick', 11, 0]])).items;
  assert.ok(same.filter((i) => i.z === 10).every((w) => w.w === 1) && !same.some((i) => i.piece.startsWith('alley-')));
});

test('alleys hold little at the street and now and then something across higher up', () => {
  let crossed = 0;
  for (let x = 1; x < 80; x++) {
    const things = alleyThings(x, [0, 1, 2]);
    assert.ok(things.filter((t) => t.floor === 0).every((t) => !['alley-walk', 'alley-washing'].includes(t.piece)));
    if (things.some((t) => ['alley-walk', 'alley-washing'].includes(t.piece))) crossed++;
    assert.ok(alleyThings(x, [0, 1, 2], { cross: false, things: false }).every((t) => t.piece === 'alley-dark'));
  }
  assert.ok(crossed > 25 && crossed < 70, String(crossed));
});

test('a lane left between buildings stays open', () => {
  const city = build([['brick', 4, 0], ['flats', 7, 0]]);
  assert.deepEqual(findLinks(city).filter((l) => l.type === 'arcade').map((l) => l.choice), ['none']);
  assert.ok(!dress(city).items.some((i) => i.piece.startsWith('arcade-')));
});

test('drawn buildings leave an alley, unless laid well over one another or joined', () => {
  const city = createCity(); addBlock(city, 9, 0, 'brick'); addBlock(city, 9, 1, 'brick');
  const a = addDrawn(city, rect(10, 0, 13, 2), { style: 0, colour: 0 });
  assert.ok(Math.abs(box(city.drawn.get(a.id).parts[0]).x0 - (10 + SLIM)) < 1e-9);
  const b = addDrawn(city, rect(13, 0, 15, 2), { style: 1, colour: 0 }); assert.ok(Math.abs(box(city.drawn.get(b.id).parts[0]).x0 - (13 + SLIM)) < 1e-9);
  const joined = addDrawn(city, rect(15, 0, 16, 1), { style: 1, colour: 0 }); assert.equal(city.drawn.get(joined.id).parts.length, 2); assert.equal(box(city.drawn.get(joined.id).parts[1]).x0, 15);
  const over = addSketch(city, { part: rect(11, 0, 14, 4) }, { style: 0, level: 'tidy', raw: [[11, 0], [14, 4]] }); assert.equal(box(city.drawn.get(over.id).parts[0]).x0, 11);
  const above = addDrawn(city, rect(10, 5, 12, 6), { style: 2, colour: 0 }); assert.equal(box(city.drawn.get(above.id).parts[0]).x0, 10);
  assert.equal(drawnList(city).length, 4); assert.ok(WIDTH > 16);
});

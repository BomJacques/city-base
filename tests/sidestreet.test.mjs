// Side streets, without a screen: what they take up, what is set aside for them, how they climb the rows, and the
// street of its own down each one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, coversColumn, toData, fromData, cellAt, placeBlock, insideCity, hasBuilt, clearAll } from '../src/core/city.js';
import { addThing, moveThing, removeThing, thingAt, stand, spacing } from '../src/core/street.js';
import { SIDE, sideStreets, span, inGap, setAside, stepOf } from '../src/core/sidestreet.js';
import { SCALE, RISE } from '../src/core/layers.js';
import { createHistory } from '../src/core/history.js';
import { dress } from '../src/core/dress.js';
import { capture, stamp, fits } from '../src/core/saved.js';

const box = (city, style, x0, x1, top, layer = 0) => { for (let y = 0; y <= top; y++) for (let x = x0; x <= x1; x++) addBlock(city, x, y, style, layer); };
function town() { const city = createCity(); for (let layer = 0; layer < 5; layer++) box(city, 'brick', 18, 23, 2, layer); box(city, 'flats', 30, 33, 3, 2); return city; }
const again = (city) => fromData(JSON.parse(JSON.stringify(toData(city))));

test('a side street lies over whole bays, one to a place, and is picked up by its mouth', () => {
  const city = createCity(); addThing(city, 'side-street', 20.9);
  const [t] = sideStreets(city); assert.equal(t.x, 20.5); assert.deepEqual(span(t), [19, 22]);
  assert.deepEqual([18, 19, 20, 21, 22].map((x) => coversColumn(city, x)), [false, true, true, true, false]);
  assert.equal(thingAt(city, 20.2, -0.3)?.id, t.id); assert.equal(thingAt(city, 20.2, 1.5), null);
  addThing(city, 'side-street', 21.6); assert.equal(sideStreets(city).length, 1, 'one on top of another takes its place');
  addThing(city, 'side-street', 30); assert.equal(sideStreets(city).length, 2);
  moveThing(city, sideStreets(city)[1].id, 0.2); assert.equal(sideStreets(city)[0].x, SIDE.wide / 2, 'never off the end of the district');
  assert.ok(stand('side-street').w === SIDE.wide && spacing('side-street') >= SIDE.wide);
});

test('nothing is built in its way, and what was there is set aside, not taken away', () => {
  const city = town(); const before = city.cells.size; const saved = capture(city, dress(city, 0), 18, 0, 0);
  assert.equal(setAside(city), city, 'with no side street the city is itself');
  addThing(city, 'street-bench', 20.5); addThing(city, 'car-ute', 20); addThing(city, 'side-street', 20.5);
  assert.equal(city.cells.size, before);
  const seen = setAside(city); assert.equal(cellAt(seen, 20, 0, 0), undefined); assert.ok(cellAt(seen, 18, 0, 3) && cellAt(seen, 22, 2, 4));
  for (let layer = 0; layer < 5; layer++) assert.ok(dress(seen, layer).items.every((i) => i.x + i.w / 2 < 19 || i.x + i.w / 2 > 22 || i.piece === 'power-wires' || i.front), `row ${layer}`);
  assert.deepEqual([...seen.street.values()].map((t) => t.kind), ['car-ute'], 'the car drives on; the bench waits');
  city.cells.delete('0,20,0');
  assert.deepEqual(addBlock(city, 20, 0, 'brick', 0), []); assert.deepEqual(addBlock(city, 21, 8, 'office', 3), []);
  assert.deepEqual(placeBlock(city, { layer: 0, x: 20, y: 7, style: 'brick', wing: 1, colour: 0, order: 999, set: {} }), []);
  if (saved) { assert.equal(fits(city, saved, 20, 9), false); assert.deepEqual(stamp(city, saved, 20, 9).changes, []); }
  assert.equal(sideStreets(again(city))[0].x, 20.5);
  assert.ok(inGap(sideStreets(city), 20.2) && !inGap(sideStreets(city), 23));
  removeThing(city, sideStreets(city)[0].id); assert.equal(cellAt(setAside(city), 19, 1, 0)?.style, 'brick');
});

test('it climbs straight up from its mouth in one piece, a step narrower at each row', () => {
  let top = 0; let size = 1;
  for (let n = 1; n < 5; n++) {
    const q = stepOf(n); assert.equal(q.y0, top, `row ${n} starts where the one before ends`); assert.ok(q.y1 > q.y0);
    assert.ok(q.y1 === RISE[n] && q.size === SCALE[n] && q.size < size, 'to the ground of the row, as large as the row');
    top = q.y1; size = q.size;
  }
});

test('down a side street is a street of its own: empty to begin with, kept with the side street, and saved', () => {
  const main = town(); addThing(main, 'side-street', 10.5); const [t] = sideStreets(main);
  assert.equal(insideCity(main, 999999), null);
  const down = insideCity(main, t.id);
  assert.ok(down.cells.size === 0 && down.street.size === 0 && down.drawn.size === 0 && !hasBuilt(down), 'nothing is built for you');
  assert.equal(insideCity(main, t.id), down); assert.ok(!('insides' in toData(main)), 'an empty one is not worth saving');
  main.settings.things = false; box(down, 'flats', 40, 43, 2); addThing(down, 'tree-fig', 50);
  assert.ok(hasBuilt(down)); assert.equal(main.cells.size, town().cells.size, 'the Main Street is not touched');
  const back = again(main); const [u] = sideStreets(back); const found = insideCity(back, u.id);
  assert.equal(found.cells.size, 12); assert.equal(found.street.size, 1);
  assert.ok(back.next > u.id && addBlock(back, 70, 0, 'brick').length === 1);
  moveThing(back, u.id, 60); assert.equal(insideCity(back, u.id), found, 'it goes with its street');
  // a side street down a side street is not kept
  const deep = toData(main); deep.insides[0].city.insides = [{ id: 5, at: 3, city: toData(town()) }];
  assert.equal([...fromData(deep).insides.values()][0].city.insides.size, 0);
  assert.equal(fromData({ ...toData(main), insides: [null, { id: 'x', at: 1 }, { id: 3, at: 2, city: 'no' }] }).insides.size, 0);
});

test('erasing a side street loses nothing, and Start again takes it all, and both can be undone', () => {
  const main = town(); const history = createHistory(); history.add(addThing(main, 'side-street', 10.5)); const [t] = sideStreets(main);
  const down = insideCity(main, t.id); box(down, 'brick', 40, 41, 1);
  history.add(removeThing(main, t.id)); history.undo(main); assert.equal(insideCity(main, t.id), down);
  history.add(removeThing(main, t.id));
  const saved = again(main); assert.equal(saved.insides.size, 1, 'kept even while the street is gone');
  addThing(saved, 'side-street', 10.5); assert.equal(insideCity(saved, sideStreets(saved)[0].id).cells.size, 4, 'a street laid there again finds it');
  assert.equal(saved.insides.size, 1);
  addThing(saved, 'side-street', 60); assert.equal(insideCity(saved, sideStreets(saved)[1].id).cells.size, 0, 'one laid somewhere else is new');
  const all = createHistory(); all.add(clearAll(saved)); assert.equal(saved.insides.size, 0); assert.equal(saved.cells.size, 0);
  all.undo(saved); assert.equal(saved.insides.size, 2); assert.ok(saved.cells.size > 0);
});

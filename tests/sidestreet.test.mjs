// Side streets, without a screen: what they take up, what is set aside for them, the shape of their distance and what
// stands along them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, coversColumn, toData, fromData, cellAt, placeBlock, WIDTH } from '../src/core/city.js';
import { addThing, moveThing, removeThing, thingAt, stand, spacing } from '../src/core/street.js';
import { SIDE, sideStreets, span, inGap, setAside, scaleAt, groundAt, hazeAt, project, lotsOf } from '../src/core/sidestreet.js';
import { SCALE, RISE, HAZE, layerCamera } from '../src/core/layers.js';
import { exampleStreet } from '../src/core/examples.js';
import { dress } from '../src/core/dress.js';
import { capture, stamp, fits } from '../src/core/saved.js';

const box = (city, style, x0, x1, top, layer = 0) => { for (let y = 0; y <= top; y++) for (let x = x0; x <= x1; x++) addBlock(city, x, y, style, layer); };
function town() { const city = createCity(); for (let layer = 0; layer < 5; layer++) box(city, 'brick', 18, 23, 2, layer); box(city, 'flats', 30, 33, 3, 2); return city; }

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
  const again = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.equal(sideStreets(again)[0].x, 20.5);
  removeThing(city, sideStreets(city)[0].id); assert.equal(cellAt(setAside(city), 19, 1, 0)?.style, 'brick');
});

test('its distance meets the rows exactly, then draws on towards a crest', () => {
  for (let n = 0; n < 5; n++) { assert.equal(scaleAt(n), SCALE[n]); assert.ok(Math.abs(groundAt(n) - RISE[n]) < 1e-9); assert.ok(Math.abs(hazeAt(n) - HAZE[n]) < 1e-9); }
  for (let d = 0.25; d <= SIDE.depth; d += 0.25) { assert.ok(scaleAt(d) < scaleAt(d - 0.25), `smaller at ${d}`); assert.ok(groundAt(d) >= groundAt(d - 0.25) - 1e-9, `higher at ${d}`); assert.ok(hazeAt(d) >= hazeAt(d - 0.25) - 1e-9 && hazeAt(d) < 0.9); }
  assert.ok(groundAt(SIDE.depth) < SIDE.crest && scaleAt(SIDE.depth) < 0.1);
  const cam = { x: 30, y: 4, zoom: 80 }; const view = { w: 1000, h: 700 };
  for (const n of [0, 2, 4]) { const c = layerCamera(cam, n); const [sx, sy] = project(cam, view, 33, 2, n); assert.ok(Math.abs(sx - (500 + (33 - c.x) * c.zoom)) < 1e-6 && Math.abs(sy - (350 - (2 - c.y) * c.zoom)) < 1e-6, 'a point beside a row is where the row draws it'); }
  assert.ok(Math.abs(project(cam, view, 33, 0, SIDE.depth)[0] - 500) < Math.abs(project(cam, view, 33, 0, 0)[0] - 500) / 8, 'it closes towards the middle of the view');
});

test('along it stand the sides of your buildings, the game own ones where you have built nothing, and the same every time', () => {
  const city = town(); addThing(city, 'side-street', 25.5); const [t] = sideStreets(city);
  const lots = lotsOf(city, t);
  assert.deepEqual(lots.near.filter((q) => q.side < 0).map((q) => q.d0), [0, 1, 2, 3, 4], 'the row of shops ends at the road on every row');
  assert.ok(lots.near.every((q) => q.floors.length === 3 && q.floors.at(-1).top && !q.floors[0].top));
  assert.deepEqual(lots.fill.map((q) => `${q.side}:${q.d0}`), ['1:1', '1:3', '1:4'], 'on the other side only where nothing of yours is near, never in the front row');
  assert.ok(lots.far.length > 20 && lots.far.every((q) => q.d0 >= 5 && q.d1 < SIDE.depth && q.floors >= 2));
  assert.ok(lots.far.every((q, i) => !i || q.d0 <= lots.far[i - 1].d0), 'furthest first');
  assert.deepEqual(lotsOf(city, t), lots);
  moveThing(city, t.id, 26.5); assert.deepEqual(lotsOf(city, sideStreets(city)[0]).far.map((q) => [q.style, q.floors]), lots.far.map((q) => [q.style, q.floors]), 'moved, it takes its buildings with it');
  assert.ok(inGap(sideStreets(city), 26) && !inGap(sideStreets(city), 29));
  const big = createCity(); exampleStreet(big, WIDTH / 2); addThing(big, 'side-street', 48.4); assert.ok(lotsOf(big, sideStreets(big)[0]).near.length >= 2);
});

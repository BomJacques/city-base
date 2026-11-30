// The five layers without a screen: where each is seen from, what it shows, and that each keeps to itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, removeBlock, cellAt, toData, fromData, WIDTH, LAYERS } from '../src/core/city.js';
import { SCALE, RISE, HAZE, layerCamera, simplify, used, furthest } from '../src/core/layers.js';
import { addDrawn, addSketch, drawnAt, drawnList, blockMasses, footing } from '../src/core/drawn.js';
import { dress } from '../src/core/dress.js';
import { createHistory } from '../src/core/history.js';
import { toScreen, toWorld } from '../src/core/camera.js';

const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

test('each layer back is smaller, moves less, stands higher and is hazier', () => {
  for (const list of [SCALE, RISE, HAZE]) assert.equal(list.length, LAYERS);
  for (let n = 1; n < LAYERS; n++) { assert.ok(SCALE[n] < SCALE[n - 1]); assert.ok(RISE[n] > RISE[n - 1]); assert.ok(HAZE[n] > HAZE[n - 1]); }
  const cam = { x: WIDTH / 2 + 10, y: 6, zoom: 80 }; const view = { w: 800, h: 900 }; const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`);
  assert.deepEqual(layerCamera(cam, 0), cam);
  for (let n = 1; n < LAYERS; n++) {
    const eye = layerCamera(cam, n); near(eye.zoom, 80 * SCALE[n]);
    // its ground shows where the front's would be so many floors up, and the middle of the screen is the same place
    near(toScreen(eye, view, cam.x, 0).y, toScreen(cam, view, cam.x, RISE[n]).y); near(toScreen(eye, view, cam.x, 0).x, 400);
    // moving along slides it in proportion to its size
    near(toScreen(eye, view, 50, 0).x - toScreen(layerCamera({ ...cam, x: cam.x + 3 }, n), view, 50, 0).x, 3 * 80 * SCALE[n]);
    // what is tapped is what is under the finger
    const p = toScreen(eye, view, 61.5, 2.5); const w = toWorld(eye, view, p.x, p.y); near(w.x, 61.5); near(w.y, 2.5);
  }
});

test('blocks on one layer take no notice of another', () => {
  const city = createCity(); const history = createHistory();
  history.add(addBlock(city, 10, 0, 'brick')); history.add(addBlock(city, 10, 0, 'office', 2)); history.add(addBlock(city, 11, 1, 'flats', 2));
  assert.equal(cellAt(city, 10, 0).style, 'brick'); assert.equal(cellAt(city, 10, 0, 2).style, 'office');
  assert.ok(dress(city, 0).items.length && dress(city, 2).items.length); assert.equal(dress(city, 1).items.length, 0);
  assert.ok(dress(city, 0).items.every((i) => i.cell.startsWith('0,')));
  history.add(removeBlock(city, 10, 0, 2)); assert.ok(cellAt(city, 10, 0)); history.undo(city); assert.ok(cellAt(city, 10, 0, 2));
  assert.deepEqual(used(city), [true, false, true, false, false]); assert.equal(furthest(city, 0), 2); assert.equal(furthest(city, 4), 4);
});

test('further layers show less, but never lose a wall or a window', () => {
  const city = createCity(); for (let x = 10; x < 18; x++) for (let y = 0; y < 5; y++) addBlock(city, x, y, x < 14 ? 'brick' : 'flats');
  const items = dress(city).items; const counts = [0, 1, 2, 3, 4].map((n) => simplify(items, n).length);
  assert.equal(counts[0], items.length); assert.equal(counts[1], items.length); assert.ok(counts[2] < counts[1]); assert.ok(counts[3] < counts[2]); assert.equal(counts[4], counts[3]);
  for (const z of [10, 20, 50]) assert.equal(simplify(items, 4).filter((i) => i.z === z).length, items.filter((i) => i.z === z).length);
});

test('drawn buildings join, stand, are picked and are saved layer by layer', () => {
  const city = createCity(); addBlock(city, 5, 0, 'brick', 3); addBlock(city, 5, 1, 'brick', 3);
  addDrawn(city, rect(10, 0, 12, 2), { style: 0, colour: 0 }); addDrawn(city, rect(12, 0, 14, 2), { style: 0, colour: 0, layer: 3 });
  assert.equal(city.drawn.size, 2);
  const joined = addDrawn(city, rect(14, 0, 15, 1), { style: 0, colour: 0, layer: 3 }); assert.equal(city.drawn.size, 2); assert.equal(city.drawn.get(joined.id).layer, 3);
  assert.equal(drawnAt(city, 13, 1), null); assert.equal(drawnAt(city, 13, 1, 3).id, joined.id); assert.equal(drawnList(city, 3).length, 1);
  assert.equal(blockMasses(city).length, 0); assert.equal(blockMasses(city, 0, WIDTH, 3).length, 1);
  const up = addDrawn(city, rect(5, 4, 6, 5), { style: 1, colour: 0, layer: 3 }); assert.equal(footing(city, city.drawn.get(up.id)), '2.00 2.00');
  const sketch = addSketch(city, { part: rect(20, 0, 22, 3) }, { style: 1, level: 'tidy', raw: [[20, 0], [22, 3]], layer: 1 });
  assert.equal(city.drawn.get(sketch.id).layer, 1);
  const data = JSON.parse(JSON.stringify(toData(city))); assert.deepEqual(toData(fromData(data)), toData(city));
  data.drawn[0].layer = 99; assert.equal(fromData(data).drawn.get(data.drawn[0].id).layer, undefined);
});

// The Pen and Quick play modes without a screen: what a stroke means, joining, standing, undo and saving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, clearAll, toData, fromData, WIDTH } from '../src/core/city.js';
import { interpret, tapPart, lasso, box } from '../src/core/shapes.js';
import { addDrawn, addSketch, turnDrawn, removeDrawn, retidy, drawnAt, drawnList, ground, footing, blockMasses } from '../src/core/drawn.js';
import { createHistory } from '../src/core/history.js';

const line = (pts, n = 24) => pts.slice(1).flatMap((b, i) => Array.from({ length: n }, (_, k) => [pts[i][0] + ((b[0] - pts[i][0]) * k) / n, pts[i][1] + ((b[1] - pts[i][1]) * k) / n])).concat([pts.at(-1)]);
const ring = (x, y, r) => Array.from({ length: 49 }, (_, k) => [x + Math.cos(-Math.PI / 2 + (k / 48) * Math.PI * 2) * r, y + Math.sin(-Math.PI / 2 + (k / 48) * Math.PI * 2) * r]);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

test('what a Pen stroke means', () => {
  assert.equal(interpret(line([[5, 1], [5.1, 1]]), []).kind, 'tap');
  const row = interpret(line([[4, 1.9], [9, 2.1]]), []); assert.equal(row.kind, 'row'); assert.deepEqual([box(row.part).y0, box(row.part).y1], [0, 2]);
  const tower = interpret(line([[12, 0.2], [12.1, 7]]), []); assert.equal(tower.kind, 'tower'); assert.equal(box(tower.part).y0, 0);
  const circle = interpret(ring(20, 6, 2), []); assert.ok(circle.round); assert.ok(box(circle.part).y0 > 3.5);
  const roof = interpret(line([[30, 1], [32, 3.5], [34, 1]]), []); assert.equal(roof.kind, 'outline'); assert.equal(box(roof.part).y0, 0);
});

test('a lasso keeps the shape, and tidies it as much as asked', () => {
  const wobbly = line([[10, 0], [10.1, 2], [10, 4], [12, 4.1], [14, 3.9], [14.1, 2], [14, 0]]).map(([x, y], i) => [x + Math.sin(i * 1.7) * 0.03, Math.max(0, y + Math.cos(i * 2.3) * 0.03)]);
  const [loose, tidy, crisp] = ['loose', 'tidy', 'crisp'].map((l) => lasso(wobbly, l));
  for (const got of [loose, tidy, crisp]) { const q = box(got.part); assert.equal(q.y0, 0); assert.ok(Math.abs(q.x1 - q.x0 - 4) < 0.4 && Math.abs(q.y1 - 4) < 0.4); }
  assert.ok(crisp.part.length < loose.part.length, `${loose.part.length} ${crisp.part.length}`);
  assert.equal(lasso(ring(20, 6, 2), 'tidy').round, true); assert.equal(lasso(ring(20, 6, 2), 'loose').round, false);
  assert.equal(lasso(line([[1, 1], [1.2, 1.1]]), 'tidy'), null);
});

test('Pen pieces of one style and colour join; shapes and other colours stay apart', () => {
  const city = createCity();
  const a = addDrawn(city, rect(10, 0, 12, 2), { style: 1, colour: 0 });
  addDrawn(city, rect(12, 0, 14, 1), { style: 1, colour: 0 });
  assert.equal(city.drawn.size, 1); assert.equal(drawnList(city)[0].parts.length, 2); assert.equal(drawnList(city)[0].order, a.id);
  addDrawn(city, rect(14, 0, 16, 1), { style: 1, colour: 1 });
  addDrawn(city, rect(11, 0, 13, 3), { style: 1, colour: 0, join: false, lasso: { level: 'tidy', raw: [[11, 0], [13, 3]] } });
  assert.equal(city.drawn.size, 3);
  assert.equal(drawnAt(city, 12, 0.5).lasso.level, 'tidy'); // the one in front
});

test('drawn buildings stay inside the district', () => {
  const city = createCity(); addDrawn(city, rect(-3, 0, 2, 2), { style: 0, colour: 0 });
  assert.equal(box(drawnList(city)[0].parts[0]).x0, 0);
  assert.equal(addDrawn(city, rect(WIDTH + 1, 0, WIDTH + 3, 2), { style: 0, colour: 0 }).id, null);
});

test('drawn buildings stand on blocks and line up with them', () => {
  const city = createCity(); addBlock(city, 5, 0, 'brick'); addBlock(city, 6, 0, 'brick'); addBlock(city, 5, 1, 'brick'); addBlock(city, 6, 1, 'brick');
  assert.equal(blockMasses(city).length, 1);
  const { part } = tapPart(ground(city), 6, 2.5); assert.deepEqual([box(part).x0, box(part).x1, box(part).y0, box(part).y1], [5, 7, 2, 3]);
  const high = addDrawn(city, rect(5, 4, 7, 6), { style: 0, colour: 0 });
  const standing = footing(city, city.drawn.get(high.id)); assert.equal(standing, '2.00 2.00');
  addBlock(city, 5, 2, 'brick'); assert.notEqual(footing(city, city.drawn.get(high.id)), standing);
});

test('undo, redo, changing, neatening and clearing', () => {
  const city = createCity(); const history = createHistory();
  const got = lasso(line([[10, 0], [10.1, 3], [13, 3.4], [13.1, 0]]), 'loose');
  const made = addDrawn(city, got.part, { style: 2, colour: 1, join: false, lasso: { level: 'loose', raw: line([[10, 0], [10.1, 3], [13, 3.4], [13.1, 0]]) } }); history.add(made.changes);
  history.add(turnDrawn(city, made.id)); assert.equal(city.drawn.get(made.id).design, made.id + 1);
  history.add(retidy(city, made.id, 'crisp')); assert.equal(city.drawn.get(made.id).lasso.level, 'crisp');
  history.add(removeDrawn(city, made.id)); assert.equal(city.drawn.size, 0);
  history.undo(city); assert.equal(city.drawn.get(made.id).lasso.level, 'crisp');
  history.undo(city); assert.equal(city.drawn.get(made.id).lasso.level, 'loose');
  history.redo(city); assert.equal(city.drawn.get(made.id).lasso.level, 'crisp');
  addBlock(city, 1, 0, 'brick'); history.add(clearAll(city)); assert.equal(city.drawn.size + city.cells.size, 0);
  history.undo(city); assert.equal(city.drawn.size, 1);
});

test('saving keeps drawn buildings and leaves out nonsense', () => {
  const city = createCity(); addDrawn(city, rect(10, 0, 12, 2), { style: 3, colour: 2 }); addDrawn(city, lasso(ring(20, 6, 2), 'tidy').part, { style: 0, colour: 0, round: true, join: false, lasso: { level: 'tidy', raw: ring(20, 6, 2) } });
  const data = JSON.parse(JSON.stringify(toData(city))); const back = fromData(data);
  assert.deepEqual(toData(back), toData(city)); assert.ok(back.next > Math.max(...back.drawn.keys()));
  data.drawn.push({ id: 90, style: 9, colour: 0, parts: [rect(0, 0, 1, 1)] }, { id: 91, style: 0, colour: 0, parts: [[[0, 0], ['x', 1], [1, 1]]] }, null);
  assert.equal(fromData(data).drawn.size, 2);
  assert.equal('drawn' in toData(createCity()), false);
});

test('Pen buildings take turns at colour, never join, change on a tap and are saved as Pen buildings', () => {
  const city = createCity(); const raw = line([[10, 0], [10.1, 3], [13, 3.4], [13.1, 0]]);
  const made = [0, 1, 2, 3].map((i) => addSketch(city, lasso(raw, 'tidy', false), { style: 0, level: 'tidy', raw: raw.map(([x, y]) => [x + i * 2, y]) }).id);
  assert.deepEqual(made.map((id) => city.drawn.get(id).colour), [0, 1, 2, 0]);
  addDrawn(city, rect(10, 0, 12, 2), { style: 0, colour: 0 });
  assert.equal(city.drawn.size, 5);
  for (let i = 0; i < 5; i++) turnDrawn(city, made[0]);
  assert.equal(city.drawn.get(made[0]).design, 5); assert.equal(city.drawn.get(made[0]).colour, 1);
  const circle = addSketch(city, lasso(ring(30, 6, 2), 'crisp', false), { style: 2, level: 'crisp', raw: ring(30, 6, 2) }).id;
  retidy(city, circle, 'tidy'); assert.equal(city.drawn.get(circle).round, false);
  const data = JSON.parse(JSON.stringify(toData(city))); assert.deepEqual(toData(fromData(data)), toData(city));
  data.drawn.find((b) => b.id === circle).style = 6; assert.equal(fromData(data).drawn.size, 5);
});

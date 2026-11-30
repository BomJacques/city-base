// Buildings instead of scaffolding, without a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, removeBlock, cellAt, toData, fromData, WIDTH, HEIGHT } from '../src/core/city.js';
import { dress } from '../src/core/dress.js';
import { stretches, treat, planInfill, heldAt, heldBox, cycleHeld, TREATMENTS, TREATMENT_NAMES, FILL_SETTINGS } from '../src/core/infill.js';
import { planSupports } from '../src/core/scaffold.js';
import { addDrawn, addSketch } from '../src/core/drawn.js';
import { surroundings } from '../src/core/near.js';
import { createHistory } from '../src/core/history.js';
import { PIECES } from '../src/core/pieces.js';
import { DRAWN } from '../src/art/standin.js';
import { STYLE_IDS } from '../src/core/styles.js';
import { unit } from '../src/core/random.js';

const block = (city, style, x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) addBlock(city, x, y, style); return city; };
const kinds = (city, layer = 0) => planInfill(city, layer).held.map((h) => h.treatment);
const scaffolds = (city, layer = 0) => { const d = dress(city, layer); return planSupports((x, y) => cellAt(city, x, y, layer)?.style, { width: WIDTH, height: HEIGHT, take: (s) => d.scaffold.get(`${s.a},${s.y}`) }); };
/** A tower with a short overhang, a bridge to a second tower, a high floating block and a house a floor off the street. */
const town = () => {
  const city = createCity();
  block(city, 'flats', 10, 11, 0, 6); block(city, 'flats', 12, 12, 4, 4); // overhang
  block(city, 'office', 16, 17, 0, 6); block(city, 'office', 18, 20, 5, 5); block(city, 'office', 21, 22, 0, 6); // bridge
  block(city, 'brick', 30, 34, 6, 7); // in the air
  block(city, 'brick', 44, 46, 1, 1); // a house off the street
  return city;
};

test('the new pieces are drawn and the choices named', () => {
  for (const p of ['fill-bracket', 'fill-span', 'fill-pier', 'fill-arch']) assert.ok(PIECES[p] && DRAWN.includes(p), p);
  for (const t of TREATMENTS) assert.ok(TREATMENT_NAMES[t], t);
});

test('overhangs get brackets, bridges an arch, tall gaps rooms, and a low house keeps its stumps', () => {
  const city = town(); // (from the lowest up)
  assert.deepEqual(kinds(city), ['stumps', 'brackets', 'arch', 'mixed']);
  const left = scaffolds(city); assert.equal(left.length, 1); assert.equal(left[0].material, 'timber'); assert.equal(left[0].x0, 44);
  const items = dress(city).items;
  assert.ok(items.some((i) => i.piece === 'fill-bracket')); assert.ok(items.some((i) => i.piece === 'fill-span')); assert.ok(items.some((i) => i.piece === 'fill-arch' || i.piece === 'fill-pier' || (i.piece.startsWith('wall-') && i.x >= 30 && i.y < 6)));
});

test('the setting says how much is filled in', () => {
  const count = (fill) => { const city = town(); city.settings.fill = fill; return kinds(city).filter((k) => k !== 'scaffold' && k !== 'stumps').length; };
  assert.deepEqual(FILL_SETTINGS.map(count), [3, 2, 2, 0]);
  const half = town(); half.settings.fill = 'half'; block(half, 'flats', 60, 62, 2, 2); assert.equal(kinds(half).at(-1), 'scaffold', 'stumps are scaffold then');
  assert.ok(kinds(half).includes('brackets') && kinds(half).includes('arch'));
  const none = town(); none.settings.fill = 'none'; assert.equal(scaffolds(none).length, planSupports((x, y) => cellAt(none, x, y)?.style, { width: WIDTH, height: HEIGHT }).length);
  assert.equal(planInfill(none).items.length, 0);
  assert.equal(fromData(toData(none)).settings.fill, 'none'); assert.equal(fromData(toData(town())).settings.fill, 'all');
});

test('filled parts stay within their own bays, never cover a block, and are worked out the same each time', () => {
  for (let seed = 0; seed < 60; seed++) {
    const city = createCity(); for (let i = 0; i < 30 + seed * 5; i++) addBlock(city, Math.floor(unit(seed, i, 'x') * 24), Math.floor(unit(seed, i, 'y') ** 1.4 * 16), STYLE_IDS[Math.floor(unit(seed, i, 's') * 3)]);
    const plan = planInfill(city);
    for (const h of plan.held) for (const c of h.cols) for (let r = Math.floor(c.foot); r < c.top; r++) assert.equal(cellAt(city, c.c, r), undefined, `seed ${seed}: ${h.id}`);
    for (const it of plan.items) {
      const h = plan.held.find((o) => o.id === it.id); const q = heldBox(h);
      assert.ok(it.x >= q.x - 0.15 && it.x + it.w <= q.x + q.w + 0.15 && it.y >= q.y - 0.07 && it.y + it.h <= q.y + q.h + 0.07, `seed ${seed}: ${it.piece} strays from ${it.id}`);
      assert.ok(it.w > 0 && it.h > 0, it.piece);
    }
    for (const t of surroundings(city)) if (!['powerpole', 'busstop', 'car'].includes(t.type)) { const d = dress(city); if (d.links.some((l) => l.id === t.id)) for (let x = t.x0; x < t.x1; x++) assert.ok(!plan.covered.has(`${x},${t.y}`), `seed ${seed}: ${t.id} in a filled bay`); }
    if (seed < 10) assert.deepEqual(planInfill(city).items, plan.items);
  }
});

test('anything built there takes its place, and taking it away brings it back', () => {
  const city = createCity(); block(city, 'flats', 30, 32, 4, 4); const before = planInfill(city).items.length; assert.ok(before > 5);
  const history = createHistory(); for (let y = 0; y < 4; y++) history.add(addBlock(city, 31, y, 'brick'));
  assert.ok(planInfill(city).items.every((i) => i.x + i.w <= 31.2 || i.x >= 31.8));
  for (let y = 0; y < 4; y++) { history.add(addBlock(city, 30, y, 'brick')); history.add(addBlock(city, 32, y, 'brick')); }
  assert.equal(planInfill(city).items.length, 0);
  removeBlock(city, 32, 3); assert.ok(planInfill(city).items.length > 0);
});

test('a tap finds what holds a floor up and goes round rooms, arches, piers and scaffolding, which is saved', () => {
  const city = createCity(); block(city, 'office', 30, 34, 5, 6);
  const at = () => heldAt(planInfill(city).held, 32.5, 2.5); assert.equal(heldAt(planInfill(city).held, 32.5, 5.5), null); assert.equal(heldAt(planInfill(city).held, 40, 2), null);
  const seen = [];
  for (let i = 0; i < TREATMENTS.length; i++) { const r = cycleHeld(city, at()); assert.ok(r.label); seen.push(at().treatment); }
  assert.deepEqual(seen, ['rooms', 'arches', 'piers', 'scaffold', 'mixed']); assert.equal(city.prefs.size, 0);
  cycleHeld(city, at()); cycleHeld(city, at()); assert.equal(kinds(fromData(JSON.parse(JSON.stringify(toData(city)))))[0], 'arches');
  // asked for by name, it comes whatever the setting
  city.settings.fill = 'none'; assert.equal(kinds(city)[0], 'arches'); assert.equal(scaffolds(city).length, 0);
});

test('Pen and Quick buildings are held up the same way, and a low one keeps its legs', () => {
  const city = createCity();
  addDrawn(city, [[10, 3], [14, 3], [14, 5], [10, 5]], { style: 0, colour: 0 });
  addDrawn(city, [[20, 0.7], [23, 0.7], [23, 2], [20, 2]], { style: 0, colour: 1 });
  addSketch(city, { part: [[30, 4], [34, 4], [34, 6], [30, 6]] }, { style: 0, level: 'tidy', raw: [[30, 4], [34, 6]] });
  assert.equal(stretches(city).length, 3);
  const plan = planInfill(city); assert.deepEqual(plan.held.map((h) => h.treatment), ['mixed', 'stumps', 'mixed']); assert.equal(plan.stumps.size, 1);
  assert.ok(plan.items.some((i) => i.x >= 9.9 && i.x < 14 && i.y < 3));
  assert.ok(plan.items.every((i) => i.y + i.h <= 5));
  assert.equal(planInfill(city, 1).items.length, 0);
  city.settings.fill = 'none'; assert.equal(planInfill(city).items.length, 0); assert.equal(planInfill(city).stumps.size, 3);
  // standing on a roof, there is nothing to hold
  const on = createCity(); block(on, 'brick', 10, 13, 0, 2); addDrawn(on, [[10, 3], [14, 3], [14, 5], [10, 5]], { style: 0, colour: 0 }); assert.equal(planInfill(on).items.length, 0);
});

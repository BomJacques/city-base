// Adding to a house, mess, how both are drawn and saved, and the street that changes by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, toData, fromData, WIDTH } from '../src/core/city.js';
import { createHistory } from '../src/core/history.js';
import { addThing, thingsOn, thingAt, lotBlocked } from '../src/core/street.js';
import { addToHouse, messHouse, houseAt } from '../src/core/house.js';
import { widthOf, bodyWide } from '../src/core/lots.js';
import { ADDS, messOf, unpackLook } from '../src/core/adds.js';
import { starterStreet } from './houses-street.mjs';
import { dress } from '../src/core/dress.js';
import { evolveStep } from '../src/core/evolve.js';
import { PIECES } from '../src/core/pieces.js';

const one = (city, kind = 'house-brick', x = 40) => { addThing(city, kind, x, 0); return [...city.street.values()].find((t) => t.kind === kind); };

test('a piece added to a side makes the house wider, on the side tapped, and taking it off puts the house back', () => {
  const city = createCity(); const history = createHistory(); const h = one(city); const w = widthOf(h); const left = h.x - w / 2; const right = h.x + w / 2;
  history.add(addToHouse(city, 'add-carport', h.x + 1, 0.5).changes); let t = city.street.get(h.id);
  assert.equal(widthOf(t), w + ADDS['add-carport'][2]); assert.ok(Math.abs(t.x - widthOf(t) / 2 - left) < 1e-9, 'the left edge stays put'); assert.deepEqual(t.adds.map(({ k, side }) => [k, side]), [['add-carport', 'R']]);
  history.add(addToHouse(city, 'add-shed', h.x - 1, 0.5).changes); t = city.street.get(h.id); assert.ok(Math.abs(t.x + widthOf(t) / 2 - (right + ADDS['add-carport'][2])) < 1e-9, 'the right edge stays put');
  assert.equal(bodyWide(t), w);
  history.add(addToHouse(city, 'add-off', t.x, 0.5).changes); history.add(addToHouse(city, 'add-off', t.x, 0.5).changes);
  t = city.street.get(h.id); assert.equal(widthOf(t), w); assert.ok(Math.abs(t.x - h.x) < 1e-9); assert.equal(t.adds, undefined);
  history.undo(city); assert.equal(city.street.get(h.id).adds.length, 1);
});

test('a house with additions keeps off its neighbours: no room means no piece, and a verandah or yard thing is a toggle', () => {
  const city = createCity(); const c = one(city, 'house-fibro', 33.2); const a = one(city, 'house-brick', 40); const b = [...city.street.values()].length && one(city, 'house-timber', 45.0);
  const got = addToHouse(city, 'add-granny', a.x + 1, 0.5); assert.deepEqual(got.changes.length, 1, 'it goes on the free side instead'); assert.equal(city.street.get(a.id).adds[0].side, 'L');
  assert.deepEqual(addToHouse(city, 'add-granny', a.x + 1, 0.5).changes, [], 'no more room on either side'); assert.match(addToHouse(city, 'add-granny', a.x + 1, 0.5).label, /room/); assert.ok(c);
  for (const k of ['add-verandah', 'add-tank']) {
    assert.equal(addToHouse(city, k, b.x, 0.5).changes.length, 1); assert.ok(city.street.get(b.id).adds.some((x) => x.k === k));
    assert.equal(addToHouse(city, k, b.x, 0.5).changes.length, 1); assert.ok(!(city.street.get(b.id).adds ?? []).some((x) => x.k === k), k);
  }
  assert.equal(addToHouse(city, 'add-shed', 10, 0.5).changes.length, 0, 'tapped away from any house');
  const end = createCity(); const e = one(end, 'house-brick', 2.6); addToHouse(end, 'add-carport', e.x - 1, 0.5); assert.equal(end.street.get(e.id).adds[0].side, 'R', 'it goes on the side that is on the street');
});

test('a side takes as many pieces as there is room for, and the whole is found by a tap on any part', () => {
  const city = createCity(); const h = one(city, 'house-brick', 50);
  const edge = () => city.street.get(h.id).x + widthOf(city.street.get(h.id)) / 2 - 0.3;
  for (const k of ['add-shed', 'add-leanto', 'add-shed', 'add-leanto', 'add-shed']) addToHouse(city, k, edge(), 0.5);
  const t = city.street.get(h.id); assert.deepEqual(t.adds.map((a) => a.side), ['R', 'R', 'R', 'R', 'R'], 'they stack outwards, as far as there is room');
  for (let i = 0; i < 40; i++) addToHouse(city, 'add-shed', edge(), 0.5); assert.ok(city.street.get(h.id).adds.length >= 15 && city.street.get(h.id).adds.length <= 30, String(city.street.get(h.id).adds.length));
  assert.equal(houseAt(city, t.x + widthOf(t) / 2 - 0.1, 0.5, 0)?.id, h.id); assert.equal(thingAt(city, t.x + widthOf(t) / 2 - 0.1, 0.5, 0)?.id, h.id);
});

test('mess goes from 0 to 5, a step at a time, and is shown by more of it in the yard', () => {
  const city = createCity(); const h = one(city); const up = () => messHouse(city, 'mess-up', h.x, 0.5);
  messHouse(city, 'mess-spotless', h.x, 0.5); assert.equal(messOf(city.street.get(h.id)), 0);
  const count = () => dress(city).items.filter((i) => i.piece.startsWith('mess-')).length;
  const seen = [count()]; for (let i = 0; i < 12; i++) { up(); seen.push(count()); }
  assert.equal(messOf(city.street.get(h.id)), 9); assert.deepEqual(messHouse(city, 'mess-up', h.x, 0.5).changes, []);
  assert.ok(seen[5] > seen[2] && seen[2] > seen[0], seen.join()); for (let i = 1; i < seen.length; i++) assert.ok(seen[i] >= seen[i - 1], seen.join());
  messHouse(city, 'mess-rundown', h.x, 0.5); assert.equal(messOf(city.street.get(h.id)), 4); messHouse(city, 'mess-down', h.x, 0.5); assert.equal(messOf(city.street.get(h.id)), 3);
  const body = dress(city).items.find((i) => i.piece === 'house-brick'); assert.equal(unpackLook(body.mess).mess, 3); assert.equal(unpackLook(body.mess).grass, 2, 'a messy lawn is long');
});

test('what is added and the mess are saved, and drawn: every piece has a picture and the house wears its additions', () => {
  const city = createCity(); starterStreet(city);
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.deepEqual([...back.street.values()], [...city.street.values()]);
  for (const k of Object.keys(ADDS)) assert.ok(PIECES[k]?.own, k);
  const items = dress(city).items; const pieces = new Set(items.map((i) => i.piece));
  for (const k of ['add-verandah', 'add-carport', 'add-shed', 'add-leanto', 'add-tank', 'mess-weeds', 'mess-heap', 'mess-car']) assert.ok(pieces.has(k), k);
  for (const t of city.street.values()) if (t.adds) { const body = items.find((i) => i.cell === `t:${t.id}` && i.piece === t.kind); assert.ok(body && Math.abs(body.w - bodyWide(t)) < 1e-9); }
  assert.ok(!lotBlocked(city, 'house-brick', 90), 'the rest of the street is free');
});

test('left alone the street changes: mess spreads from a run-down house, houses get additions, and the same street gives the same steps', () => {
  const make = () => { const c = createCity(); one(c, 'house-brick', 40); one(c, 'house-fibro', 46); one(c, 'house-timber', 52); const t = [...c.street.values()].at(-1); c.street.set(t.id, { ...t, mess: 5 }); return c; };
  const a = make(); const b = make(); let steps = 0; for (let i = 0; i < 300; i++) { const x = evolveStep(a); evolveStep(b); steps += x.length; }
  assert.deepEqual(toData(a), toData(b)); assert.ok(steps > 40, String(steps));
  const houses = thingsOn(a, 0).filter((t) => t.kind.startsWith('house-')); assert.ok(houses.length >= 3);
  const mid = houses.find((t) => t.kind === 'house-fibro'); assert.ok(messOf(mid) >= 2, `the middle house took after its neighbour: ${messOf(mid)}`);
  for (const t of houses) assert.ok(t.x - widthOf(t) / 2 >= -0.001 && t.x + widthOf(t) / 2 <= WIDTH + 0.001);
  for (let i = 0; i < houses.length; i++) for (let j = i + 1; j < houses.length; j++) assert.ok(Math.abs(houses[i].x - houses[j].x) >= (widthOf(houses[i]) + widthOf(houses[j])) / 2 - 0.11, 'no two overlap');
});

test('draw on: a shape drawn beside a house is built there at that size, by its shape, and the house grows to take it', async () => {
  const { drawAddition } = await import('../src/core/house.js'); const { addW, addH } = await import('../src/core/adds.js');
  const rect = (x0, y0, x1, y1) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }, { x: x0 + 0.05, y: y0 + 0.03 }];
  const city = createCity(); const h = one(city, 'house-brick', 40); const right = h.x + widthOf(h) / 2;
  assert.deepEqual(drawAddition(city, [{ x: 1, y: 0 }], 0).changes, []); assert.equal(drawAddition(city, rect(10, 0, 12, 1), 0).changes.length, 0, 'away from any house');
  assert.match(drawAddition(city, rect(h.x - 1, 2.4, h.x + 1, 3.2), 0).label, /later/, 'drawn up in the air over the house');
  const wide = drawAddition(city, rect(right + 0.1, 0, right + 2.5, 0.7), 0); assert.equal(wide.changes.length, 1); let t = city.street.get(h.id);
  assert.equal(t.adds[0].k, 'add-carport'); assert.equal(t.adds[0].side, 'R'); assert.equal(addW(t.adds[0]), 2.5); assert.equal(addH(t.adds[0]), 0.75);
  assert.ok(Math.abs(widthOf(t) - (bodyWide(t) + 2.5)) < 1e-9, 'the house grows by what was drawn');
  const edge = () => { const u = city.street.get(h.id); return u.x + widthOf(u) / 2; };
  drawAddition(city, rect(edge() + 0.1, 0, edge() + 0.8, 0.6), 0); assert.equal(city.street.get(h.id).adds.at(-1).k, 'add-shed');
  drawAddition(city, rect(edge() + 0.1, 0, edge() + 1.5, 1.2), 0); assert.equal(city.street.get(h.id).adds.at(-1).k, 'add-extension');
  drawAddition(city, rect(edge() + 0.1, 0, edge() + 2.0, 1.4), 0); assert.equal(city.street.get(h.id).adds.at(-1).k, 'add-granny');
  const line = [{ x: edge() + 0.1, y: 0 }, { x: edge() + 0.4, y: 0.7 }, { x: edge() + 0.9, y: 0.8 }]; drawAddition(city, line, 0); assert.equal(city.street.get(h.id).adds.at(-1).k, 'add-leanto', 'an open line is a lean-to');
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.equal(addW(back.street.get(h.id).adds[0]), 2.5);
  const items = dress(city).items.filter((i) => i.cell === `t:${h.id}` && i.piece === 'add-carport'); assert.equal(items[0].w, 2.5); assert.equal(items[0].h, 0.75);
});
test('one tap adds what suits the house: variety, nothing repeated until the rest are used, tin only for a ruin', async () => {
  const { autoAdd } = await import('../src/core/house.js');
  const city = createCity(); const h = one(city, 'house-brick', 40); const kinds = [];
  for (let i = 0; i < 6; i++) { const t = city.street.get(h.id); const got = autoAdd(city, t.x + 1, 0.5, 0); assert.equal(got.changes.length, 1); }
  const ks = city.street.get(h.id).adds.map((a) => a.k); assert.ok(new Set(ks).size >= 5, ks.join()); kinds.push(...ks);
  const ruin = createCity(); const r = one(ruin, 'house-brick', 40); ruin.street.set(r.id, { ...r, mess: 8 }); for (let i = 0; i < 4; i++) autoAdd(ruin, ruin.street.get(r.id).x + 1, 0.5, 0);
  assert.ok(ruin.street.get(r.id).adds.every((a) => ['add-leanto', 'add-shed', 'add-tank'].includes(a.k)), ruin.street.get(r.id).adds.map((a) => a.k).join());
});

test('run down, trash and tidy work on any building: a servo or corner shop, and a tower built block by block', async () => {
  const { messSection } = await import('../src/core/dress.js');
  const { addBlock, key } = await import('../src/core/city.js');
  const city = createCity(); const shop = one(city, 'place-cornershop', 30); const servo = one(city, 'place-servo', 60);
  assert.equal(messHouse(city, 'mess-rundown', shop.x, 0.5).changes.length, 1); assert.equal(messOf(city.street.get(shop.id)), 4);
  assert.equal(messHouse(city, 'mess-trash', servo.x, 0.5).changes.length, 1); assert.equal(messOf(city.street.get(servo.id)), 7);
  assert.equal(messHouse(city, 'mess-spotless', servo.x, 0.5).changes.length, 1); assert.equal(messOf(city.street.get(servo.id)), 0);
  // (a park piece is not a building)
  const swings = one(city, 'park-swings', 90); assert.equal(messHouse(city, 'mess-rundown', swings.x, 0.4).changes.length, 0);
  // a tower built block by block: its section is worn a step more, or run down at once, or cleaned up
  const tower = createCity(); for (let y = 0; y < 4; y++) for (let x = 10; x < 13; x++) addBlock(tower, x, y, 'brick');
  const history = createHistory(); const wear = () => { const d = dress(tower); return d.sections.get(d.spots.get(key(0, 11, 1)).section).look.wear; };
  history.add(messSection(tower, dress(tower), 'mess-spotless', 11.5, 1.5).changes); assert.equal(wear(), 0);
  history.add(messSection(tower, dress(tower), 'mess-up', 11.5, 1.5).changes); assert.equal(wear(), 1);
  history.add(messSection(tower, dress(tower), 'mess-trash', 11.5, 1.5).changes); assert.equal(wear(), 3);
  assert.equal(messSection(tower, dress(tower), 'mess-rundown', 11.5, 1.5).changes.length, 0, 'already as run-down as it goes');
  history.add(messSection(tower, dress(tower), 'mess-down', 11.5, 1.5).changes); assert.equal(wear(), 2);
  assert.equal(messSection(tower, dress(tower), 'mess-rundown', 40, 0.5), null, 'nothing is built there');
});

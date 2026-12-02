// Whole lots: houses with their front yards, park pieces and small buildings.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, setDetail, coversLot, toData, fromData, clearAll, WIDTH } from '../src/core/city.js';
import { LOTS, LOT_GROUPS, DRIVES, isLot, lotColours, lotHolds, lotOfTrim, trimOf } from '../src/core/lots.js';
import { GROUPS, isKind, kindName, groupOf, stand, addThing, turnThing, moveThing, lotSpot, lotBlocked, thingAt, lotPlace, gapAround } from '../src/core/street.js';
import { PIECES } from '../src/core/pieces.js';
import { dress } from '../src/core/dress.js';
import { population } from '../src/core/population.js';
import { setAside } from '../src/core/sidestreet.js';
import { createMotion, worldOf, step, noticed, PACES } from '../src/core/motion.js';
import { createHistory } from '../src/core/history.js';
import { simplify } from '../src/core/layers.js';

const things = (city) => [...city.street.values()];
const only = (city, kind) => things(city).find((t) => t.kind === kind);

test('every lot is on the Street tool, in its own row, with a short name and its pictures', () => {
  // (houses are painted on, a part at a time, from the Houses row: the whole houses are kept as kinds, off the buttons)
  for (const [id, name] of LOT_GROUPS) assert.ok(GROUPS.some((g) => g.id === id && g.name === name && g.items.length));
  for (const [kind, [group, name, w, h]] of Object.entries(LOTS)) {
    assert.ok(isKind(kind)); assert.equal(groupOf(kind), group === 'house' ? 'houselots' : group); assert.equal(kindName(kind), name); assert.ok(name.length <= 12, `${name} fits its button`);
    assert.deepEqual([PIECES[kind].w, PIECES[kind].h, PIECES[kind].own], [w, h, true]);
    assert.equal(!!PIECES[trimOf(kind)], !!lotColours(kind), `${kind}: coloured things are in two pictures`);
    if (lotColours(kind)) assert.equal(lotOfTrim(trimOf(kind)), kind);
  }
  assert.equal(Object.values(LOTS).filter(([g]) => g === 'house').length, 9);
  assert.equal(lotOfTrim('house-timber'), null);
});

test('one tap puts down a whole house, coloured, behind whatever is on the footpath', () => {
  const city = createCity(); addThing(city, 'house-timber', 20.1); addThing(city, 'street-bench', 20);
  assert.equal(things(city).length, 2); const house = only(city, 'house-timber'); assert.equal(house.x, 20);
  assert.ok(house.look < lotColours('house-timber').length);
  assert.ok(stand('house-timber').z < stand('street-bench').z);
  assert.equal(thingAt(city, 20, 0.2).kind, 'street-bench'); assert.equal(thingAt(city, 20, 0.2, 0, (t) => isLot(t.kind)).kind, 'house-timber');
  const items = dress(city).items; const walls = items.find((i) => i.piece === 'house-timber'); const rest = items.find((i) => i.piece === 'house-timber-trim');
  assert.ok(walls.tint && !rest.tint && walls.z < rest.z && !walls.front && walls.y === 0);
  assert.ok(simplify(items, 4).includes(walls), 'it shows on the furthest row too');
});

test('tapped again it goes round its colours, then comes back the other way round; lettering never turns', () => {
  const city = createCity(); addThing(city, 'house-fibro', 10); addThing(city, 'place-hall', 30); addThing(city, 'park-swings', 50);
  const house = only(city, 'house-fibro'); const flip = house.flip; const many = lotColours('house-fibro').length;
  for (let i = 0; i < many; i++) turnThing(city, house.id);
  assert.deepEqual([only(city, 'house-fibro').look, only(city, 'house-fibro').flip], [house.look, !flip]);
  const hall = only(city, 'place-hall'); for (let i = 0; i < lotColours('place-hall').length; i++) turnThing(city, hall.id);
  assert.equal(only(city, 'place-hall').flip, false);
  const swings = only(city, 'park-swings'); turnThing(city, swings.id); assert.equal(only(city, 'park-swings').flip, !swings.flip);
});

test('houses stand side by side: tapped beside one it moves along, tapped on one it takes its place', () => {
  const city = createCity(); addThing(city, 'house-timber', 20);
  const at = lotSpot(city, 'house-fibro', 17); assert.ok(at < 17 && at >= 16, `${at}`);
  addThing(city, 'house-fibro', 17); assert.equal(things(city).length, 2);
  // a wider one tapped onto the first takes its place, and leaves the neighbour standing
  addThing(city, 'house-brick', 19);
  assert.deepEqual(things(city).map((t) => t.kind).sort(), ['house-brick', 'house-fibro']);
  assert.ok(only(city, 'house-brick').x > 19 && only(city, 'house-fibro').x === at);
});

test('a house and a building never share ground, either way round', () => {
  const city = createCity(); addBlock(city, 30, 0, 'brick'); addBlock(city, 40, 3, 'brick');
  assert.ok(lotBlocked(city, 'house-timber', 31)); assert.deepEqual(addThing(city, 'house-timber', 31), []);
  assert.equal(lotBlocked(city, 'house-timber', 40), false, 'floors high up are no bother');
  addThing(city, 'house-timber', 10);
  assert.ok(coversLot(city, 10, 0) && coversLot(city, 9, 1) && !coversLot(city, 10, 2) && !coversLot(city, 14, 0) && !coversLot(city, 10, 0, 1));
  assert.deepEqual(addBlock(city, 10, 0, 'brick'), []); assert.ok(addBlock(city, 10, 2, 'brick').length); assert.ok(addBlock(city, 14, 0, 'brick').length);
  addThing(city, 'side-street', 60.5); assert.deepEqual(addThing(city, 'park-swings', 60.5), []);
});

test('a dragged house stops short of its neighbour', () => {
  const city = createCity(); addThing(city, 'house-timber', 20); addThing(city, 'house-brick', 30);
  const house = only(city, 'house-brick');
  assert.deepEqual(moveThing(city, house.id, 22), []); assert.ok(moveThing(city, house.id, 26).length); assert.equal(only(city, 'house-brick').x, 26);
});

test('a side street sets aside what it runs through, and erasing it brings them back', () => {
  const city = createCity(); addThing(city, 'house-brick', 20); addThing(city, 'house-timber', 40);
  addThing(city, 'side-street', 23.5);
  const shown = [...setAside(city).street.values()].map((t) => t.kind);
  assert.deepEqual(shown, ['house-timber']); assert.equal(city.street.size, 3);
});

test('people live in houses, and it is all saved, undone and cleared like anything else', () => {
  const city = createCity(); const history = createHistory();
  history.add(addThing(city, 'house-highset', 12)); history.end(); history.add(addThing(city, 'park-garden', 24, 2)); history.end();
  assert.equal(population(city), lotHolds('house-highset'));
  const again = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.deepEqual(things(again), things(city));
  history.undo(city); assert.equal(things(city).length, 1); history.redo(city); assert.equal(things(city).length, 2);
  clearAll(city); assert.equal(things(city).length, 0);
});

test('a lot brings the street to life: people walk by, a truck comes, no crane', () => {
  const city = createCity(); addThing(city, 'house-brick', WIDTH / 2);
  const world = worldOf(dress(city), city); assert.ok(world.built.includes(WIDTH / 2));
  const m = createMotion(1);
  noticed(m, [{ x: WIDTH / 2, y: 0, layer: 0, low: true, weight: 3 }]);
  for (let i = 0; i < 80; i++) step(m, 0.05, world, PACES.steady, 10, WIDTH / 2);
  assert.ok(m.trucks.length >= 1); assert.equal(m.cranes.length, 0);
  // blocks put up on the same job still bring one
  for (let y = 0; y < 5; y++) addBlock(city, 53, y, 'flats');
  noticed(m, [0, 1, 2, 3, 4].map((y) => ({ x: 53, y, layer: 0 })));
  const grown = worldOf(dress(city), city); for (let i = 0; i < 20; i++) step(m, 0.05, grown, PACES.steady, 10, WIDTH / 2);
  assert.ok(m.cranes.length >= 1);
});

test('the game keeps its own street things out of front yards', () => {
  const city = createCity(); for (let x = 20; x < 24; x++) for (let y = 0; y < 3; y++) addBlock(city, x, y, 'brick');
  addThing(city, 'house-timber', 27);
  assert.ok(dress(city).links.every((l) => l.type === 'car' || l.choice === 'none' || !['wares', 'street', 'tree', 'pole', 'powerpole', 'busstop'].includes(l.type) || Math.abs(l.x0 + 0.5 - 27) >= 1.9));
});

test('a garden bed fills the gap it is put in, and stays its own size in the open', () => {
  const city = createCity(); addThing(city, 'house-timber', 10); addThing(city, 'house-fibro', 18);
  // (the timber house ends at 11.9, the fibro cottage begins at 16.5)
  const gap = gapAround(city, 14, 0); assert.ok(Math.abs(gap[0] - 11.9) < 1e-9 && Math.abs(gap[1] - 16.5) < 1e-9, gap.join());
  const bed = addThing(city, 'park-garden', 13.5); assert.equal(bed.length, 1); const made = only(city, 'park-garden');
  assert.ok(Math.abs(made.w - (4.6 - 0.08)) < 0.011 && Math.abs(made.x - 14.2) < 1e-9, `${made.w} ${made.x}`);
  assert.ok(!lotBlocked(city, 'park-garden', made.x, 0, made.w), 'it does not run into its neighbours');
  const again = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.equal([...again.street.values()].find((t) => t.kind === 'park-garden').w, made.w);
  // in the open it keeps the size it has; a tiny gap has no room
  const open = createCity(); assert.equal(lotPlace(open, 'park-garden', 40, 0).w, 1.8);
  const tight = createCity(); addThing(tight, 'house-timber', 10); addThing(tight, 'house-fibro', 13.7); assert.equal(lotPlace(tight, 'park-garden', 12.1, 0).tight, true); assert.deepEqual(addThing(tight, 'park-garden', 12.1), []);
  // a wide gap is not filled whole: the bed keeps its own size, clear of what is there
  const wide = createCity(); addThing(wide, 'house-timber', 10); addThing(wide, 'house-fibro', 40); const big = lotPlace(wide, 'park-garden', 12.2, 0); assert.equal(big.w, 1.8); assert.ok(big.x - 0.9 >= 11.9);
});

test('every house has a driveway across the footpath, inside its own width, and it is put down with the house', () => {
  for (const [kind, v] of Object.entries(LOTS)) {
    if (v[0] !== 'house' && kind !== 'place-servo') { assert.ok(!DRIVES[kind], kind); continue; }
    assert.ok(DRIVES[kind]?.length, `${kind} has no driveway`);
    for (const [from, wide] of DRIVES[kind]) assert.ok(from >= 0 && from + wide <= v[2] + 1e-9, `${kind} driveway runs past the lot`);
  }
  const city = createCity(); addThing(city, 'house-duplex', 20); addThing(city, 'park-swings', 30);
  const drives = dress(city).items.filter((p) => p.piece === 'driveway');
  assert.equal(drives.length, 2); for (const d of drives) assert.ok(d.y <= -0.55 && PIECES.driveway);
});

test('a servo has a way in and a way out, and a garage or carport you build has its own driveway', () => {
  const city = createCity(); addThing(city, 'place-servo', 20);
  assert.equal(dress(city).items.filter((p) => p.piece === 'driveway').length, 3, 'in, out, and across to the workshop');
  const built = createCity(); addBlock(built, 40, 0, 'flats'); addBlock(built, 41, 0, 'flats'); setDetail(built, 40, 0, 'window', 'gnd-garage');
  const ways = dress(built).items.filter((p) => p.piece === 'driveway'); assert.equal(ways.length, 1, 'one driveway, at the garage door');
  assert.ok(ways[0].y <= -0.55 && ways[0].x === 40);
});

// The automatic rules without a screen: shops, awnings, dates, adverts, matching blocks and the front street.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, clearAll, toData, fromData } from '../src/core/city.js';
import { dress } from '../src/core/dress.js';
import { bigCity } from '../src/core/examples.js';
import { findThings, POLE_EVERY } from '../src/core/near.js';
import { findLinks } from '../src/core/links.js';
import { SIGNS, TRADES, DISPLAYS, FRONTS, LINKS, LINK_NAMES, PIECE_NAMES, STYLES } from '../src/core/styles.js';
import { signLines, signAt, writeSign, GROUPS, stand, isAction, nameShop, shopAt, isShop, isKind, tradeOf, painted, addThing, turnThing, moveThing, removeThing, openShop, thingAt, ownAt, spacing, pieceOf } from '../src/core/street.js';
import { PIECES } from '../src/core/pieces.js';
import { DRAWN } from '../src/art/standin.js';
import { createHistory } from '../src/core/history.js';
import { simplify, used } from '../src/core/layers.js';
import { addDrawn } from '../src/core/drawn.js';

import { cycleSection } from '../src/core/dress.js';
import { arrange } from '../src/art/atlas.js';
import { GLASS } from '../src/core/styles.js';

const build = (list) => { const city = createCity(); for (const [style, x, y] of list) addBlock(city, x, y, style); return city; };
const block = (style, x0, x1, y0, y1) => { const out = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([style, x, y]); return out; };

test('every row of shops has one sign a section, and awnings hang unless on a corner or under iron lace', () => {
  const d = dress(build(block('brick', 10, 30, 0, 2)));
  const brick = [...d.sections.values()];
  assert.equal(d.items.filter((i) => SIGNS.includes(i.piece)).length, brick.filter((s) => s.look.awning !== 'none').length);
  for (const s of brick) {
    const corner = s.x0 === 10 || s.x1 === 31;
    assert.equal(s.look.awning, corner || s.look.d.balcony === 'verandah' ? 'posted' : 'hung', `${s.x0}`);
  }
  assert.equal(d.items.filter((i) => i.piece === 'gnd-corner-door').length, [10, 30].filter((x) => d.spots.get(`0,${x},0`).window === 'gnd-corner-door').length);
});

test('a block of flats or a tower shares its windows from end to end', () => {
  for (const style of ['flats', 'office']) {
    const d = dress(build(block(style, 10, 28, 0, 3))); const looks = [...d.sections.values()].map((s) => s.look);
    assert.ok(looks.length > 2); assert.equal(new Set(looks.map((l) => l.main)).size, 1, style);
  }
});

test('walkways appear by themselves only to offices', () => {
  const towers = (a, b) => build([...block(a, 4, 5, 0, 8), ...block(b, 8, 9, 0, 8)]);
  assert.ok(findLinks(towers('office', 'flats')).some((l) => l.type === 'sky' && l.choice === 'sky-glass'));
  assert.ok(findLinks(towers('flats', 'brick')).filter((l) => l.type === 'sky').every((l) => l.choice === 'none'));
});

test('poles, wires and parked cars run along a built front street only', () => {
  const city = build(block('flats', 10, 40, 0, 1)); const things = findThings(city);
  const poles = things.filter((t) => t.type === 'powerpole'); assert.ok(poles.length >= 3); assert.ok(poles.every((p) => (p.x0 - 3) % POLE_EVERY === 0));
  assert.ok(things.some((t) => t.type === 'car'));
  assert.equal(dress(city).items.filter((i) => i.piece === 'power-wires').length, poles.length - 1);
  const back = createCity(); for (let x = 10; x < 40; x++) addBlock(back, x, 0, 'flats', 2);
  assert.ok(findThings(back, 2).every((t) => !['powerpole', 'busstop', 'car'].includes(t.type)));
  assert.equal(findThings(createCity()).length, 0);
});

// ---- the Street tool ----
test('everything that can be put on the street has a drawing, and so has every shop window and sign', () => {
  const drawn = new Set(DRAWN);
  for (const g of GROUPS) for (const [kind, name] of g.items) { assert.ok(name, kind); if (kind === 'side-street' || (isAction(kind) && !isShop(kind))) continue; else if (!isShop(kind)) assert.ok(PIECES[pieceOf(kind)] && drawn.has(pieceOf(kind)), kind); else assert.ok(isAction(kind) || tradeOf(kind) >= 0, kind); }
  for (const t of TRADES) { for (const piece of [`sign-${t.id}`, `show-${t.id}`]) assert.ok(PIECES[piece] && drawn.has(piece), piece); assert.ok(LINKS.wares.includes(t.wares), t.id); }
  for (const f of [...FRONTS, ...STYLES.brick.ground, ...STYLES.flats.ground, ...STYLES.office.ground]) assert.ok(PIECES[f] && drawn.has(f) && PIECE_NAMES[f], f);
  for (const f of FRONTS) assert.ok(DISPLAYS[f], f);
  for (const type of ['wares', 'street', 'tree', 'car']) for (const choice of LINKS[type]) assert.ok(LINK_NAMES[type][choice], choice);
});

test('a thing goes where it is put, makes room in its own row only, and can be turned, moved and taken away', () => {
  const city = createCity(); const history = createHistory();
  history.add(addThing(city, 'foot-crates', 10.1)); history.add(addThing(city, 'tree-fig', 10)); history.add(addThing(city, 'car-ute', 10));
  assert.deepEqual([...city.street.values()].map((t) => t.x), [10, 10, 10]);
  history.add(addThing(city, 'street-bench', 10.25));
  assert.deepEqual([...city.street.values()].map((t) => t.kind).sort(), ['car-ute', 'street-bench', 'tree-fig']);
  assert.deepEqual(addThing(city, 'street-bench', 10.25), []); assert.deepEqual(addThing(city, 'nonsense', 3), []);
  const bench = thingAt(city, 10.25, 0.1); assert.equal(bench.kind, 'street-bench');
  assert.equal(thingAt(city, 10, 1.8).kind, 'tree-fig'); assert.equal(thingAt(city, 10, -0.9).kind, 'car-ute'); assert.equal(thingAt(city, 30, 0), null); assert.equal(thingAt(city, 10.25, 0.1, 1), null);
  history.add(turnThing(city, bench.id).changes); assert.equal(city.street.get(bench.id).flip, true);
  const ute = thingAt(city, 10, -0.9); const colour = ute.look; history.add(turnThing(city, ute.id).changes); assert.notEqual(city.street.get(ute.id).look, colour); assert.ok(painted(ute.kind));
  history.add(moveThing(city, bench.id, 20.4)); assert.equal(city.street.get(bench.id).x, 20.5);
  history.add(removeThing(city, bench.id)); assert.equal(city.street.size, 2);
  history.undo(city); history.undo(city); assert.equal(city.street.get(bench.id).x, 10.25);
  history.redo(city); assert.equal(city.street.get(bench.id).x, 20.5);
  for (const g of GROUPS) for (const [kind] of g.items) if (!isAction(kind) || isShop(kind)) assert.ok(spacing(kind) >= 0.5 && stand(kind).w > 0, kind);
});

test('placed things are saved, cleared with everything else, show on every layer, and are drawn', () => {
  const city = createCity(); addThing(city, 'car-bus', 12); addThing(city, 'post-lights', 15, 3); addThing(city, 'power-pole', 30); addThing(city, 'power-pole', 36);
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.deepEqual([...back.street.values()], [...city.street.values()]); assert.equal(back.next, city.next);
  assert.deepEqual(used(city).slice(0, 4), [true, false, false, true]);
  const front = dress(city).items; assert.ok(front.some((i) => i.piece === 'car-bus' && i.front)); assert.equal(front.filter((i) => i.piece === 'power-wires').length, 1);
  assert.ok(simplify(dress(city, 3).items, 3).some((i) => i.piece === 'post-lights'));
  assert.equal(dress(fromData({ app: 'longland-st', version: 1, cells: [], street: [{ id: 1, layer: 0, kind: 'gone', x: 4 }, { id: 2, layer: 0, kind: 'foot-dog', x: 999 }] })).items.length, 0);
  const changes = clearAll(city); assert.equal(city.street.size, 0); assert.ok(changes.length >= 4);
});

test('the game’s own street things give way to yours, and can be found to take away', () => {
  const city = build(block('flats', 10, 40, 0, 1)); const car = dress(city).links.find((l) => l.type === 'car');
  assert.equal(ownAt(dress(city).links, car.x0 + 0.5, -0.8).id, car.id);
  // a pole in front of a building is picked up by its foot; higher up the building is what gets tapped
  const pole = dress(city).links.find((l) => l.type === 'powerpole' && l.x0 > 12 && l.x0 < 38);
  assert.equal(ownAt(dress(city).links, pole.x0 + 0.5, 1.5, true), null); assert.equal(ownAt(dress(city).links, pole.x0 + 0.5, 0.15, true)?.type !== undefined, true); assert.equal(ownAt(dress(city).links, pole.x0 + 0.5, 2.5)?.id, pole.id);
  addThing(city, 'car-bus', car.x0 + 0.5);
  assert.ok(!dress(city).links.some((l) => l.id === car.id));
});

test('a shop is opened on a row of blocks, with its sign, window and wares; tapped again it tries another front', () => {
  for (const style of ['brick', 'flats', 'office']) {
    const city = build(block(style, 10, 12, 0, 2)); const kind = 'shop-grocer';
    let d = dress(city); openShop(city, d, kind, 11.5, 0.4);
    d = dress(city);
    assert.ok(d.items.some((i) => i.piece === 'sign-grocer'), style); assert.ok(d.items.some((i) => i.piece === 'show-grocer'), style);
    assert.ok(d.items.some((i) => i.piece === 'foot-crates' && i.front), `${style} wares`);
    const section = d.sections.get(d.spots.get('0,11,0').section); const was = section.look.shop; assert.ok(FRONTS.includes(was), was);
    // tapping higher up the building does the same
    openShop(city, d, kind, 11.5, 2.4); d = dress(city);
    assert.notEqual(d.sections.get(d.spots.get('0,11,0').section).look.shop, was, style);
    openShop(city, d, 'shop-video', 11.5, 0.4); d = dress(city);
    assert.ok(d.items.some((i) => i.piece === 'sign-video')); assert.ok(!d.items.some((i) => i.piece === 'sign-grocer'));
  }
  const empty = createCity(); const got = openShop(empty, dress(empty), 'shop-vet', 5, 0.4); assert.deepEqual(got.changes, []); assert.ok(got.label);
});

test('a drawn building is given a shop front of its own', () => {
  const city = createCity(); const changes = addDrawn(city, [[10, 0], [14, 0], [14, 3], [10, 3]], { style: 0, colour: 0 }).changes;
  assert.ok(changes.length); openShop(city, dress(city), 'shop-cafe', 12, 0.5);
  const d = dress(city); assert.ok(d.items.some((i) => i.piece === 'sign-cafe' && i.front)); assert.ok(d.items.some((i) => i.piece === 'show-cafe'));
  const shop = [...city.street.values()][0]; assert.ok(isKind(shop.kind));
  const look = shop.look; openShop(city, d, 'shop-cafe', 12, 0.5); assert.notEqual(city.street.get(shop.id).look, look);
});

// ---- names, shut shops, windows, hoardings ----
const lookAt = (d, x) => d.sections.get(d.spots.get(`0,${x},0`).section).look;
const signs = (d) => d.items.filter((i) => SIGNS.includes(i.piece));

test('a name of your own goes on the sign, is saved, outlasts a new facade, and goes when the trade changes', () => {
  const city = build(block('brick', 10, 11, 0, 2)); openShop(city, dress(city), 'shop-vet', 11.5, 0.4);
  let d = dress(city); const asked = openShop(city, d, 'shop-name', 11.5, 0.4); assert.deepEqual(asked.changes, []); assert.ok(asked.ask);
  const history = createHistory(); history.add(nameShop(city, asked.ask, '   PAWS   &   CLAWS  ')); d = dress(city);
  assert.deepEqual(signs(d).map((i) => [i.piece, i.words]), [['sign-vet', 'PAWS & CLAWS']]);
  const back = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.equal(signs(dress(back))[0].words, 'PAWS & CLAWS');
  cycleSection(city, d, { x: 11, y: 0 }, 'facade'); d = dress(city); assert.equal(signs(d)[0].words, 'PAWS & CLAWS');
  nameShop(city, shopAt(city, d, 11.5, 0.4), 'x'.repeat(80)); assert.equal(signs(dress(city))[0].words.length, 28);
  nameShop(city, shopAt(city, dress(city), 11.5, 0.4), ''); assert.equal(signs(dress(city))[0].words, undefined); assert.equal(signs(dress(city))[0].piece, 'sign-vet');
  history.undo(city); nameShop(city, shopAt(city, dress(city), 11.5, 0.4), 'TWO');
  openShop(city, dress(city), 'shop-cafe', 11.5, 0.4); assert.equal(signs(dress(city))[0].words, undefined);
});

test('a shop is shut and opened again: shutters down, nothing on show or on the footpath, the sign stays', () => {
  for (const style of ['brick', 'flats']) {
    const city = build(block(style, 10, 12, 0, 1)); openShop(city, dress(city), 'shop-grocer', 11.5, 0.4);
    openShop(city, dress(city), 'shop-shut', 11.5, 0.4); let d = dress(city);
    assert.ok(lookAt(d, 11).shut); assert.ok(d.items.some((i) => /gnd-shop-(roller|grille)/.test(i.piece)), style);
    assert.ok(!d.items.some((i) => i.piece === 'show-grocer' || i.piece === 'foot-crates'), style); assert.ok(d.items.some((i) => i.piece === 'sign-grocer'));
    openShop(city, d, 'shop-shut', 11.5, 0.4); d = dress(city); assert.ok(!lookAt(d, 11).shut); assert.ok(d.items.some((i) => i.piece === 'show-grocer') || !DISPLAYS[lookAt(d, 11).shop]);
    openShop(city, d, 'shop-shut', 11.5, 0.4); openShop(city, dress(city), 'shop-grocer', 11.5, 0.4); assert.ok(!lookAt(dress(city), 11).shut, 'tapping its trade opens it');
  }
  const home = build(block('flats', 10, 12, 0, 1)); const got = openShop(home, dress(home), 'shop-shut', 11.5, 0.4); assert.deepEqual(got.changes, []); assert.ok(got.label);
});

test('a drawn building’s shop front can be named and shut', () => {
  const city = createCity(); addDrawn(city, [[10, 0], [14, 0], [14, 3], [10, 3]], { style: 0, colour: 0 });
  openShop(city, dress(city), 'shop-cafe', 12, 0.5);
  nameShop(city, openShop(city, dress(city), 'shop-name', 12, 0.5).ask, 'THE NOOK'); openShop(city, dress(city), 'shop-shut', 12, 2);
  const d = dress(fromData(JSON.parse(JSON.stringify(toData(city)))));
  assert.equal(signs(d)[0].words, 'THE NOOK'); assert.ok(!d.items.some((i) => i.piece === 'show-cafe')); assert.equal(d.items.filter((i) => /gnd-shop-(roller|grille)/.test(i.piece)).length, 2);
});

test('some windows show something inside, always within the glass', () => {
  const city = build([...block('brick', 4, 30, 0, 4), ...block('flats', 40, 66, 0, 4)]); const d = dress(city);
  const inside = d.items.filter((i) => i.piece.startsWith('in-')); const windows = d.items.filter((i) => GLASS[i.piece]);
  assert.ok(inside.length > windows.length * 0.12 && inside.length < windows.length * 0.5, `${inside.length} of ${windows.length}`);
  assert.ok(new Set(inside.map((i) => i.piece)).size >= 5);
  for (const i of inside) { const w = windows.find((o) => o.cell === i.cell); const [gx, gy, gw, gh] = GLASS[w.piece]; assert.ok(i.x >= w.x + gx - 1e-6 && i.x + i.w <= w.x + gx + gw + 1e-6 && i.y >= w.y + gy - 1e-6 && i.y + i.h <= w.y + gy + gh + 1e-6, i.piece); }
  assert.deepEqual(dress(city).items.filter((i) => i.piece.startsWith('in-')).map((i) => [i.piece, i.x]), inside.map((i) => [i.piece, i.x]));
});

test('hoardings stand well apart on wide clear roofs', () => {
  const city = createCity(); for (let x = 2; x < 94; x++) for (let y = 0; y < 3; y++) addBlock(city, x, y, 'brick');
  const boards = findThings(city).filter((t) => t.type === 'hoarding'); assert.ok(boards.length >= 1);
  for (const b of boards) { assert.equal(b.y, 3); assert.equal(b.x1 - b.x0, 2); }
  for (let i = 1; i < boards.length; i++) assert.ok(boards[i].x0 - boards[i - 1].x0 >= 10);
  const d = dress(city);
  for (const i of d.items.filter((i) => i.piece.startsWith('hoarding-'))) assert.ok(d.items.filter((o) => /^(top|core-top)/.test(o.piece) && o.x < i.x + i.w - 0.3 && o.x + o.w > i.x + 0.3).every((o) => o.y + o.h <= i.y + 0.11), 'clear of the roof');
  assert.ok(d.items.some((i) => i.piece.startsWith('hoarding-')));
  const towers = createCity(); for (let x = 2; x < 94; x++) for (let y = 0; y < 3; y++) addBlock(towers, x, y, 'office'); assert.ok(findThings(towers).every((t) => t.type !== 'hoarding'));
});

test('poles and parked cars run beside drawn buildings too', () => {
  const city = createCity(); addDrawn(city, [[10, 0], [30, 0], [30, 3], [10, 3]], { style: 0, colour: 0 });
  const things = findThings(city); assert.ok(things.filter((t) => t.type === 'powerpole').length >= 2); assert.ok(things.some((t) => t.type === 'car'));
  assert.ok(dress(city).items.some((i) => i.piece === 'power-pole' && i.front));
});

test('the picture sheet packs pieces without overlap', () => {
  const list = Array.from({ length: 200 }, (_, i) => ({ name: `p${i}`, w: 20 + ((i * 37) % 300), h: 20 + ((i * 91) % 250) }));
  assert.ok(arrange(list, 4096));
  for (const [i, a] of list.entries()) { assert.ok(a.x >= 10 && a.x + a.w <= 4086 && a.y + a.h <= 4086); for (const b of list.slice(i + 1)) assert.ok(a.x + a.w + 20 <= b.x || b.x + b.w + 20 <= a.x || a.y + a.h + 20 <= b.y || b.y + b.h + 20 <= a.y, `${a.name} ${b.name}`); }
  assert.equal(arrange([{ name: 'big', w: 5000, h: 10 }], 4096), false);
});

test('billboards, painted walls and street signs take your own words, keep them, and give the old ones back', () => {
  assert.deepEqual(signLines("Big Dave's Meat Pies"), ["Big Dave's", 'Meat Pies']); assert.deepEqual(signLines('PIES'), ['', 'PIES']);
  assert.deepEqual(signLines('  Dave  / hot pies '), ['Dave', 'hot pies']); assert.ok(signLines('x'.repeat(80))[1].length <= 28);
  // a big city has billboards and painted walls of its own; a street sign is put down
  const city = createCity(); bigCity(city); addThing(city, 'post-street', 3);
  // (many separate rows of shops: one of their designs carries a painted wall)
  for (let x = 1; x + 6 < 96; x += 8) for (let y = 0; y < 4; y++) for (let k = x; k < x + 6; k++) addBlock(city, k, y, 'brick', 1);
  for (const c of city.cells.values()) if (c.layer === 1) city.prefs.set('s:1:brick:' + c.wing, { facade: STYLES.brick.designs.findIndex((d) => d.name === 'Painted signwall') });
  let layer = 0; const items = () => dress(city, layer).items; const first = (re) => { for (layer of [0, 1]) { const found = items().find((i) => re.test(i.piece) && i.sign); if (found) return found; } return null; };
  for (const re of [/^hoarding-/, /^advert-/, /^post-street$/]) {
    const sign = first(re); assert.ok(sign, `${re}`); assert.equal(sign.words, undefined);
    assert.equal(signAt(items(), sign.x + sign.w / 2, sign.y + sign.h / 2)?.sign, sign.sign);
    const changes = writeSign(city, sign.sign, '  My   own words  '); assert.equal(changes.length, 1);
    assert.equal(items().find((i) => i.sign === sign.sign).words, 'My own words');
    assert.equal(writeSign(city, sign.sign, 'My own words').length, 0, 'the same again is no change');
    const back = fromData(JSON.parse(JSON.stringify(toData(city)))); assert.equal(dress(back, layer).items.find((i) => i.sign === sign.sign)?.words, 'My own words', `${re} saved`);
    const history = createHistory(); history.add(writeSign(city, sign.sign, '')); assert.equal(items().find((i) => i.sign === sign.sign).words, undefined);
    history.undo(city); assert.equal(items().find((i) => i.sign === sign.sign).words, 'My own words');
  }
  assert.deepEqual(writeSign(city, 'x:nothing', 'a'), []); assert.deepEqual(writeSign(city, 't:99999', 'a'), []); assert.equal(signAt(items(), -50, -50), null);
});


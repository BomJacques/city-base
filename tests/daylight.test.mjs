// The time of day, without a screen: light and sky, windows, shop hours and the street's own day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { daylight, closedAt, isOpen, litShare, streetAt, clockText, wrapHour, along, OPENING, MORNING, CHOICES, SKY_AT } from '../src/core/daylight.js';
import { createCity, addBlock, toData, fromData, WIDTH } from '../src/core/city.js';
import { dress } from '../src/core/dress.js';
import { openShop, addThing, snap } from '../src/core/street.js';
import { capture } from '../src/core/saved.js';
import { TRADES, SIGNS } from '../src/core/styles.js';
import { exampleStreet } from '../src/core/examples.js';
import { PIECES, LIT } from '../src/core/pieces.js';
import { DRAWN } from '../src/art/standin.js';
import { createMotion, worldOf, step } from '../src/core/motion.js';

const hours = Array.from({ length: 24 * 20 }, (_, i) => i / 20);

test('mid-morning looks as it was painted; night is darker but light enough to build; every turn is gradual', () => {
  const am = daylight(MORNING); assert.deepEqual(am.light, [1, 1, 1]); assert.equal(am.lamps, 0); assert.equal(am.stars, 0); assert.equal(am.sky.length, SKY_AT.length);
  const night = daylight(23); assert.ok(night.light[0] < 0.6 && Math.min(...night.light) >= 0.45 && night.light[2] > night.light[0], 'blue, not black'); assert.equal(night.lamps, 1); assert.equal(night.stars, 1);
  assert.ok(daylight(17.5).light[0] > daylight(17.5).light[2] + 0.2, 'a warm late afternoon');
  let was = daylight(23.95);
  for (const h of hours) {
    const now = daylight(h);
    for (let i = 0; i < 3; i++) { assert.ok(Math.abs(now.light[i] - was.light[i]) < 0.06, `light jumps at ${h}`); assert.ok(Math.abs(now.far[i] - was.far[i]) < 0.08, `distance jumps at ${h}`); }
    assert.ok(Math.abs(now.lamps - was.lamps) < 0.09 && now.lamps >= 0 && now.lamps <= 1, `lamps at ${h}`);
    for (const c of [...now.sky, now.air, now.glow, now.cloud]) assert.match(c, /^#[0-9a-f]{6}$/);
    was = now;
  }
  assert.deepEqual(daylight(34), daylight(10)); assert.deepEqual(daylight(-1), daylight(23)); assert.equal(wrapHour(-0.5), 23.5); assert.equal(along([[0, 0], [24, 24]], 7), 7);
  assert.equal(clockText(0), '12:00 am'); assert.equal(clockText(12.5), '12:30 pm'); assert.equal(clockText(18.75), '6:45 pm'); assert.equal(clockText(23.9999), '12:00 am');
  assert.ok(CHOICES.every(([, , h]) => h >= 0 && h < 24));
});

test('windows are dark by day, most are lit in the evening, and few in the small hours', () => {
  for (const office of [false, true]) { assert.equal(litShare(office, 12), 0); assert.ok(litShare(office, 19) > 0.4); assert.ok(litShare(office, 3) < 0.12 && litShare(office, 3) > 0); }
  assert.ok(litShare(false, 21) > litShare(true, 21), 'homes stay up later than offices');
});

test('every shop keeps hours: all open mid-morning, nearly all shut in the middle of the night', () => {
  assert.deepEqual(Object.keys(OPENING).sort(), TRADES.map((t) => t.id).sort());
  assert.equal(closedAt(MORNING).size, 0, [...closedAt(MORNING)].map((i) => TRADES[i].id).join());
  assert.equal(closedAt(2).size, TRADES.length);
  assert.ok(isOpen('bakery', 6) && !isOpen('bakery', 18) && isOpen('video', 22) && !isOpen('doctor', 20));
});

const shops = () => {
  const city = createCity(); for (let x = 40; x < 46; x++) { addBlock(city, x, 0, 'brick'); addBlock(city, x, 1, 'brick'); }
  return city;
};
const frontsAt = (d) => d.items.filter((i) => /^gnd-shop|^gnd-corner/.test(i.piece)).map((i) => i.piece);
const shutters = (d) => frontsAt(d).filter((p) => p === 'gnd-shop-roller' || p === 'gnd-shop-grille').length;

test('at night the shutters come down and the footpath is cleared; you can hold a shop open late', () => {
  const city = shops(); const day = dress(city, 0, closedAt(MORNING)); const night = dress(city, 0, closedAt(2));
  assert.ok(shutters(night) > shutters(day), `${shutters(night)} ${shutters(day)}`);
  assert.ok([...night.sections.values()].every((s) => s.look.trade === undefined || s.look.shut));
  assert.equal(night.items.filter((i) => i.piece.startsWith('show-')).length, 0, 'nothing on show');
  assert.ok(night.links.filter((l) => l.type === 'wares').length === 0);
  assert.deepEqual(dress(city, 0).items.map((i) => i.piece), day.items.map((i) => i.piece), 'by day, as before');
  // tap the shop open with the Street tool
  const trade = [...night.sections.values()].find((s) => s.look.trade !== undefined); const x = trade.x0 + 0.5;
  const got = openShop(city, night, 'shop-shut', x, 0.4); assert.equal(got.label, 'Open late');
  const after = dress(city, 0, closedAt(2)); const open = [...after.sections.values()].find((s) => s.x0 === trade.x0 && s.look.trade !== undefined);
  assert.equal(open.look.shut, false); assert.ok(after.items.some((i) => i.piece === `show-${TRADES[open.look.trade].id}`));
  // saved with the city, and shut again by hand
  assert.deepEqual(Object.values(toData(city).prefs).map((p) => p.shut), [0]); assert.equal(Object.values(toData(fromData(toData(city))).prefs)[0].shut, 0);
  assert.equal(openShop(city, after, 'shop-shut', x, 0.4).label, 'Shut');
  assert.equal(openShop(city, dress(city, 0, closedAt(MORNING)), 'shop-shut', x, 0.4).label, 'Open', 'by day it simply opens');
});

test('choosing a shop out of hours says it is shut; tapping again opens it; saving a building at night keeps no shutters', () => {
  const city = shops(); const late = closedAt(2); const bakery = TRADES.findIndex((t) => t.id === 'bakery');
  const first = openShop(city, dress(city, 0, late), 'shop-bakery', 42.5, 0.4); assert.match(first.label, /shut at this hour/);
  const second = openShop(city, dress(city, 0, late), 'shop-bakery', 42.5, 0.4); assert.equal(second.label, 'Open late');
  const d = dress(city, 0, late); const s = [...d.sections.values()].find((q) => q.look.trade === bakery); assert.equal(s.look.shut, false);
  openShop(city, d, 'shop-bakery', 42.5, 0.4); assert.equal([...dress(city, 0, late).sections.values()].find((q) => q.look.trade === bakery).look.shut, false, 'another front, still open');
  const other = shops(); const kept = capture(other, dress(other, 0, late), 42, 0, 0);
  assert.ok(kept && Object.values(kept.prefs ?? kept.sections ?? {}).every((p) => p.shut !== 1), JSON.stringify(kept).slice(0, 300));
});

test('a shop front you placed keeps hours too, and its open state is saved', () => {
  const city = createCity(); addThing(city, 'shop-video', snap(30)); addThing(city, 'shop-bakery', snap(34));
  const signs = (h) => dress(city, 0, closedAt(h)).items.filter((i) => i.piece.startsWith('show-')).map((i) => i.piece);
  assert.deepEqual(signs(MORNING).sort(), ['show-bakery', 'show-video']); assert.deepEqual(signs(22), ['show-video']); assert.deepEqual(signs(3), []);
  const got = openShop(city, dress(city, 0, closedAt(22)), 'shop-shut', 34, 0.4); assert.equal(got.label, 'Open late');
  assert.deepEqual(signs(22).sort(), ['show-bakery', 'show-video']); assert.equal(fromData(toData(city)).street.size, 2);
  assert.ok([...fromData(toData(city)).street.values()].some((t) => t.shut === false));
});

test('late at night the street is quiet and the birds are roosting; by morning it is busy again', () => {
  const city = createCity(); exampleStreet(city, WIDTH / 2); addThing(city, 'tree-jacaranda', WIDTH / 2 + 22);
  const d = dress(city, 0); for (const it of d.items) it.id = `0|${it.piece}|${it.x}|${it.y}`; const w = worldOf(d, city);
  assert.ok(streetAt(3).people < 0.2 && streetAt(3).traffic < 0.3 && streetAt(3).birds === 0 && streetAt(MORNING).people === 1);
  const run = (m, hour, seconds) => { for (let i = 0; i < seconds * 20; i++) step(m, 0.05, w, 1, hour); };
  const m = createMotion(4); run(m, MORNING, 60); const busy = { v: m.vehicles.length, p: m.walkers.length };
  run(m, 2, 120);
  assert.ok(m.vehicles.length < busy.v * 0.6 && m.walkers.length < busy.p, `${m.vehicles.length}/${busy.v} ${m.walkers.length}/${busy.p}`);
  const down = m.birds.filter((b) => b.state === 'sit' && b.on === 'ground'); assert.equal(down.length, 0, `${down.length} still on the ground`);
  run(m, MORNING, 90); assert.ok(m.walkers.length >= busy.p - 3 && m.birds.some((b) => b.on === 'ground'));
});

test('every piece with glass has a night picture, and the lights are drawn', () => {
  assert.deepEqual(LIT.filter((n) => !PIECES[n] || !DRAWN.includes(n)), []);
  assert.ok(['glow', 'glow-dots', 'beam', 'moon'].every((n) => PIECES[n] && DRAWN.includes(n)));
  assert.equal(new Set(LIT).size, LIT.length); assert.ok(SIGNS.length === TRADES.length);
});

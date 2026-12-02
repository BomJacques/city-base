// What people do besides walk: sit, eat an ice cream, play in the park, go into shops and homes and come out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, WIDTH } from '../src/core/city.js';
import { dress } from '../src/core/dress.js';
import { addThing } from '../src/core/street.js';
import { exampleStreet } from '../src/core/examples.js';
import { PLAY, SPOTS, playAt, placesOf, LOT_DOORS } from '../src/core/interact.js';
import { LOTS } from '../src/core/lots.js';
import { worldOf, createMotion, step, PACES } from '../src/core/motion.js';

const town = () => {
  const city = createCity(); exampleStreet(city, 48);
  for (const [kind, x] of [['street-bench', 40.5], ['foot-icecream', 44.5], ['street-phone', 52.5], ['house-timber', 70], ['house-brick', 75.5], ['park-swings', 81], ['park-slide', 83.5], ['park-picnic', 86], ['park-shelter', 88.8], ['park-memorial', 91], ['park-garden', 93.5], ['park-rocket', 79.5]]) addThing(city, kind, x);
  const d = dress(city, 0); for (const it of d.items) it.id = `0|${it.piece}|${it.x.toFixed(3)}|${it.y.toFixed(3)}`;
  return { city, d, world: worldOf(d, city) };
};

test('the street knows its places to stop, its doors, and its playgrounds', () => {
  const { world } = town();
  assert.ok(world.spots.some((s) => s.sit) && world.spots.some((s) => s.pose === 'drink') && world.spots.some((s) => s.window), 'benches, ice cream and shop windows');
  assert.ok(world.doors.some((q) => q.kind === 'shop') && world.doors.some((q) => q.kind === 'home'), 'shop doors and homes');
  assert.deepEqual(world.play.map((q) => q.kind).sort(), ['park-garden', 'park-memorial', 'park-picnic', 'park-rocket', 'park-shelter', 'park-slide', 'park-swings']);
  for (const q of world.play) assert.ok(PLAY[q.kind] && q.w > 0);
  assert.ok(Object.keys(SPOTS).every((p) => SPOTS[p].secs[0] < SPOTS[p].secs[1] && SPOTS[p].share > 0 && SPOTS[p].seats > 0));
  // every house has a door, shown mirrored when the house is
  for (const kind of Object.keys(LOTS).filter((k) => k.startsWith('house-') || k.startsWith('place-'))) assert.ok(LOT_DOORS[kind]?.length, kind);
  const mirror = createCity(); addThing(mirror, 'house-fibro', 20); const [t] = mirror.street.values(); t.flip = true;
  assert.ok(Math.abs(placesOf([], mirror).doors[0].x - (20 - 1.5 + (3 - 1.35))) < 1e-9);
});

test('every kind of play stays within its own piece and goes round and round', () => {
  for (const [kind, spec] of Object.entries(PLAY)) {
    for (let t = 0; t < 40; t += 0.1) {
      const a = playAt(spec.mode, t); assert.ok(Number.isFinite(a.dx + a.dy) && a.dy >= -0.01 && a.dy < 1.2 && Math.abs(a.dx) < 1.4 && typeof a.pose === 'string', `${kind} ${t}`);
    }
  }
  // the slide: up the ladder, over the top, down the curve, and back
  assert.ok(playAt('slide', 2.2).dy > 0.6 && playAt('slide', 3.5).dy < playAt('slide', 3).dy && playAt('slide', 4.05).dx > 0.9 && playAt('slide', 5.5).dx < 0.2);
  assert.ok(playAt('climb', 0.45 * 7.5).dy > 0.7 && playAt('climb', 7).dy < 0.2);
});

test('over a long afternoon people sit, eat, play, and go in and out of doors, and nobody goes astray', () => {
  const { world } = town(); const m = createMotion(3); const seen = new Set(); const modes = new Set(); let kids = 0; let most = 0;
  for (let i = 0; i < 9000; i++) {
    step(m, 0.1, world, PACES.busy, 11, 60);
    for (const p of m.walkers) {
      seen.add(p.state); if (p.play) modes.add(p.play.mode); if (p.state === 'visit' && p.kid) kids++;
      assert.ok(Number.isFinite(p.x + p.y + p.fade), `${p.state}`); if (p.state === 'visit') assert.ok(p.play && Number.isFinite(p.play.x));
      if (p.state === 'use') assert.ok(p.use && p.y > -0.3 && p.y < 0.01);
    }
    most = Math.max(most, m.walkers.length);
  }
  for (const state of ['use', 'visit', 'enter', 'inside', 'emerge', 'rejoin']) assert.ok(seen.has(state), `someone was ${state}`);
  assert.ok(modes.size >= 4, [...modes].join()); assert.ok(kids > 0, 'children play'); assert.ok(most <= 60, `${most}`);
  // (and once their time is up they walk on)
  assert.ok(m.walkers.every((p) => p.state !== 'use' || p.timer <= p.until + 1));
});

test('at night the parks are empty', () => {
  const { world } = town(); const m = createMotion(5); let visits = 0;
  for (let i = 0; i < 3000; i++) { step(m, 0.1, world, PACES.busy, 23.5, 60); visits += m.walkers.filter((p) => p.state === 'visit').length; }
  assert.equal(visits, 0);
});

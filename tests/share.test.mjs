// Keeping a city as a file, and the sounds of the street.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, toData } from '../src/core/city.js';
import { addThing } from '../src/core/street.js';
import { exampleStreet } from '../src/core/examples.js';
import { makeBackup, readBackup, BACKUP_KIND } from '../src/core/backup.js';
import { capture } from '../src/core/saved.js';
import { dress } from '../src/core/dress.js';
import { soundMix, SOUNDS } from '../src/core/soundmix.js';
import { daylight } from '../src/core/daylight.js';

test('a city goes into a file and comes back as it was, with its saved buildings', () => {
  const city = createCity('Test'); exampleStreet(city, 48); addThing(city, 'house-timber', 70); addBlock(city, 10, 0, 'home'); addBlock(city, 10, 1, 'home');
  const saved = [capture(city, dress(city), 10, 0)];
  const text = JSON.stringify(makeBackup(city, saved, new Date('2026-12-02T10:00:00Z')));
  const got = readBackup(text); assert.ok(!got.error, got.error); assert.deepEqual(toData(got.city), toData(city)); assert.equal(got.buildings.length, 1); assert.equal(got.when, '2026-12-02T10:00:00.000Z');
  // a street saved by the game itself, without the wrapper, reads too
  assert.deepEqual(toData(readBackup(JSON.stringify(toData(city))).city), toData(city));
});

test('anything that is not a city file is refused, and says why', () => {
  for (const text of ['', 'not json', '[]', '{"kind":"longland-st-city"}', JSON.stringify({ kind: BACKUP_KIND, city: { app: 'longland-st', version: 99, cells: [] } }), JSON.stringify({ app: 'other' }), 'x'.repeat(41e6)]) {
    const got = readBackup(text); assert.ok(got.error && !got.city, text.slice(0, 30));
  }
  const empty = readBackup(JSON.stringify(makeBackup(createCity()))); assert.ok(!empty.error && empty.city.cells.size === 0);
});

test('the street sounds follow the hour and what is in sight; Still hushes what moves', () => {
  const mix = (hour, more = {}) => soundMix({ hour, pace: 1, vehicles: 6, day: daylight(hour), ...more });
  assert.deepEqual(Object.keys(mix(12)).sort(), [...SOUNDS].sort()); for (const h of [0, 6, 12, 18, 23]) assert.ok(Object.values(mix(h)).every((v) => v >= 0 && v <= 1), `${h}`);
  assert.ok(mix(12).birds > 0.5 && mix(12).crickets === 0 && mix(23).birds === 0 && mix(23).crickets > 0.5, 'birds by day, crickets by night');
  assert.ok(mix(6.5).magpie > 0.9 && mix(14).magpie === 0);
  assert.ok(mix(12, { vehicles: 12 }).traffic > mix(12, { vehicles: 2 }).traffic && mix(12, { vehicles: 0 }).traffic === 0);
  assert.ok(mix(12, { working: 2 }).hammer > 0 && mix(12).hammer === 0 && mix(12, { plane: true }).plane > 0 && mix(23, { plane: true }).plane === 0);
  const still = mix(12, { pace: 0, working: 3, plane: true }); assert.equal(still.traffic + still.birds + still.hammer + still.plane, 0); assert.ok(still.wind > 0);
});

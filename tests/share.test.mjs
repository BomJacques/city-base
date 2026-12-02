// Keeping a city as a file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, toData } from '../src/core/city.js';
import { addThing } from '../src/core/street.js';
import { exampleStreet } from '../src/core/examples.js';
import { makeBackup, readBackup, BACKUP_KIND } from '../src/core/backup.js';
import { capture } from '../src/core/saved.js';
import { dress } from '../src/core/dress.js';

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

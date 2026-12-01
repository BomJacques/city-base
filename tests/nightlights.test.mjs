// The sun and moon, and the lights after dark.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sunAt, moonAt, sunWarmth, SUN, MOON } from '../src/core/sky.js';
import { signLight, blinkerOn, pulse, windowTone, shopTone, EVERY } from '../src/core/nightlights.js';
import { daylight } from '../src/core/daylight.js';
import { starAt, meteorAt, satelliteAt } from '../src/core/stars.js';

test('the sun crosses by day and the moon by night, each rising on the left and setting on the right', () => {
  assert.ok(sunAt(12).up > 0.95 && sunAt(8).along < sunAt(12).along && sunAt(12).along < sunAt(17).along);
  assert.equal(sunAt(23), null); assert.equal(moonAt(12), null);
  assert.ok(moonAt(19).along < moonAt(23).along && moonAt(23).along < moonAt(3).along && moonAt(0).up > 0.95);
  for (const [body, at] of [[sunAt, SUN], [moonAt, MOON]]) assert.ok(Math.abs(body(at.rise).up) < 0.01 && Math.abs(body(at.set).up) < 0.01);
  assert.ok(sunWarmth(sunAt(SUN.set)) > 0.9 && sunWarmth(sunAt(12)) === 0 && sunWarmth(null) === 0);
  assert.ok(daylight(23).stars === 1 && moonAt(23));
});

test('some signs and billboards are lit, in more than one way, and each always the same', () => {
  for (const piece of ['hoarding-soap', 'sign-cafe', 'advert-tea']) {
    const all = Array.from({ length: 200 }, (_, i) => signLight(piece, `0,${i},3`));
    assert.ok(all.some((s) => s) && all.some((s) => !s), piece);
    assert.deepEqual(signLight(piece, '0,7,3'), signLight(piece, '0,7,3'));
  }
  assert.ok(new Set(Array.from({ length: 200 }, (_, i) => signLight('hoarding-paint', i)?.style)).size === 4);
  assert.equal(signLight('win-sash', 1), null);
  assert.ok(new Set(Array.from({ length: 100 }, (_, i) => windowTone(false, i / 100))).size >= 6 && new Set(Array.from({ length: 100 }, (_, i) => shopTone(i / 100))).size >= 5);
});

test('only a few things flash, slowly, each at its own rate', () => {
  const lights = Array.from({ length: 400 }, (_, i) => blinkerOn('top-brick', i)).filter(Boolean);
  assert.ok(lights.length > 8 && lights.length < 60, `${lights.length}`);
  assert.ok(lights.every((b) => b.every >= EVERY[0] && b.every <= EVERY[1]) && new Set(lights.map((b) => b.every)).size > 5);
  const b = lights[0]; const seen = Array.from({ length: 200 }, (_, i) => pulse(b, i * 0.05));
  assert.ok(Math.max(...seen) > 0.95 && Math.min(...seen) === 0);
  assert.equal(blinkerOn('wall-brick', 1), null);
});

test('the stars drift, with a shooting star and a satellite only now and then', () => {
  const a = starAt(3, 22, 0); assert.ok(starAt(3, 22, 30).x !== a.x && Math.abs(starAt(3, 22, 30).x - a.x) < 0.12, 'slowly');
  for (let i = 0; i < 40; i++) { const m = starAt(i, 23.999, 5); const n = starAt(i, 0.001, 5); assert.ok(Math.abs(m.x - n.x) < 0.01 || Math.abs(Math.abs(m.x - n.x) - 1.3) < 0.01, 'no jump at midnight'); }
  const times = Array.from({ length: 6000 }, (_, i) => i * 0.1);
  const meteors = times.filter((t) => meteorAt(t)).length / times.length; const sats = times.filter((t) => satelliteAt(t)).length / times.length;
  assert.ok(meteors > 0.01 && meteors < 0.08, `${meteors}`); assert.ok(sats > 0.3 && sats < 0.75, `${sats}`);
  assert.ok(meteorAt(5.4) && !meteorAt(2));
});

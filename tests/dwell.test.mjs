// Look and hold, without a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDwell, HOLDS, REACH, SHOW_AFTER, AGAIN } from '../src/core/dwell.js';

const button = { key: 'build' }; const other = { key: 'erase' }; const street = { key: 'street', spot: true };
/** Watches a target from time a to b, every 20 ms; the times at which it was selected. */
const watch = (d, target, x, y, a, b, hold = 1000, wander = () => [0, 0]) => { const fired = []; for (let t = a; t <= b; t += 20) { const [dx, dy] = wander(t); if (d.step(target, x + dx, y + dy, t, hold).fire) fired.push(t); } return fired; };

test('holding on a button selects it once, after the hold, with the ring showing only after a glance', () => {
  const d = createDwell();
  assert.equal(d.step(button, 10, 10, 0, 1000).progress, 0);
  assert.equal(d.step(button, 10, 10, 1000 * SHOW_AFTER - 10, 1000).progress, 0);
  const half = d.step(button, 12, 9, 625, 1000); assert.ok(half.progress > 0.45 && half.progress < 0.55 && !half.fire);
  assert.deepEqual(watch(d, button, 10, 10, 640, 6000), [1000]);
});

test('it has to be looked away from before it can be selected again', () => {
  const d = createDwell();
  assert.equal(watch(d, button, 0, 0, 0, 3000).length, 1);
  watch(d, other, 0, 0, 3020, 3200);
  assert.deepEqual(watch(d, button, 0, 0, 3220, 5000), [4220]);
  watch(d, null, 0, 0, 5020, 5200); assert.equal(watch(d, button, 0, 0, 5220, 7000).length, 1);
});

test('on the street the gaze may wander a little, but a new spot starts again', () => {
  const d = createDwell(); const jitter = (t) => [Math.sin(t) * REACH * 0.4, Math.cos(t * 1.7) * REACH * 0.4];
  assert.equal(watch(d, street, 300, 300, 0, 2500, 1000, jitter).length, 1);
  // wandering within the same spot does not select it twice; moving to another does select that
  assert.equal(watch(d, street, 300 + REACH * 0.5, 300, 2520, 4000).length, 0);
  assert.equal(watch(d, street, 300 + REACH * 4, 300, 4020, 5600).length, 1);
  // and going back is a new choice
  assert.equal(watch(d, street, 300, 300, 5620, 7200).length, 1);
  // eyes that keep moving select nothing
  assert.equal(watch(createDwell(), street, 0, 0, 0, 5000, 1000, (t) => [t * 0.3, 0]).length, 0);
});

test('arrows repeat, careful things take longer, and a pause away starts the hold afresh', () => {
  const arrows = watch(createDwell(), { key: 'left', repeat: true }, 0, 0, 0, 3000);
  assert.equal(arrows[0], 1000); assert.ok(arrows.length >= 4); for (let i = 1; i < arrows.length; i++) assert.ok(Math.abs(arrows[i] - arrows[i - 1] - 1000 * AGAIN) <= 20);
  assert.deepEqual(watch(createDwell(), { key: 'clear', factor: 1.7 }, 0, 0, 0, 3000), [1700]);
  const d = createDwell(); watch(d, button, 0, 0, 0, 800); assert.deepEqual(watch(d, button, 0, 0, 60000, 61500), [61000]);
});

test('what the device has clicked counts as chosen, and the holds run from short to long', () => {
  const d = createDwell(); watch(d, button, 0, 0, 0, 400); d.spend('build', 0, 0); assert.equal(watch(d, button, 0, 0, 420, 3000).length, 0);
  const fresh = createDwell(); fresh.spend('street', 50, 50); assert.equal(watch(fresh, street, 55, 52, 0, 2000).length, 0);
  fresh.reset(); assert.equal(watch(fresh, street, 55, 52, 2020, 4000).length, 1);
  assert.ok(HOLDS.short < HOLDS.medium && HOLDS.medium < HOLDS.long);
});

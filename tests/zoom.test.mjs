// The four views and the distance behind the street, without a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, levelZoom, levelCamera, levelAt, clampCamera, toScreen, toWorld, zoomLimits, startCamera } from '../src/core/camera.js';
import { SCENES, inSight, horizon, farScale, sceneAt, inDistrict } from '../src/core/distance.js';
import { PAINT } from '../src/art/distance.js';
import { WIDTH } from '../src/core/city.js';

const SCREENS = [{ w: 810, h: 900 }, { w: 390, h: 640 }, { w: 1280, h: 600 }, { w: 1920, h: 860 }];

test('four views, each closer than the next, with the street at the bottom and the whole district in the last', () => {
  assert.deepEqual(LEVELS.map((l) => l.id), ['street', 'floors', 'roofs', 'city']);
  for (const view of SCREENS) {
    const cam = startCamera(view);
    assert.ok(levelZoom('street', view) > levelZoom('floors', view) && levelZoom('floors', view) > levelZoom('city', view), `${view.w}`);
    assert.equal(levelZoom('floors', view), levelZoom('roofs', view));
    for (const id of ['street', 'floors', 'city']) {
      const to = levelCamera(id, cam, view); assert.deepEqual(clampCamera(to, view), to);
      const street = toScreen(to, view, to.x, 0).y; assert.ok(street < view.h && street > view.h * 0.4, `${id} ${view.w}: ${street}`);
      assert.equal(levelAt(to, view), id, `${id} ${view.w}`);
    }
    const city = levelCamera('city', cam, view); assert.ok(toScreen(city, view, 0, 0).x >= -1 && toScreen(city, view, WIDTH, 0).x <= view.w + 1);
    assert.ok(view.w / levelZoom('floors', view) >= 9.9);
  }
});

test('Roofs frames the skyline, and Street and Floors stay where you are along the street', () => {
  const view = { w: 810, h: 900 }; const cam = { x: 20, y: 5, zoom: 60 };
  const roofs = levelCamera('roofs', cam, view, 24); const top = toScreen(roofs, view, roofs.x, 24).y;
  assert.ok(top > view.h * 0.2 && top < view.h * 0.55, String(top)); assert.equal(levelAt(roofs, view), 'roofs');
  assert.equal(levelCamera('roofs', cam, view, 1).y, levelCamera('floors', cam, view).y);
  for (const id of ['street', 'floors', 'roofs']) assert.equal(levelCamera(id, cam, view, 10).x, 20);
  assert.ok(zoomLimits(view).max >= levelZoom('street', view));
});

test('the distance changes as you travel: every scene shows from its own stretch, behind the street', () => {
  assert.equal(SCENES.length, 6); assert.ok(SCENES.every(inDistrict)); for (const q of SCENES) assert.ok(PAINT[q.id], q.id); assert.ok(PAINT.ridge && PAINT.suburb);
  for (let i = 0; i + 1 < SCENES.length; i++) assert.ok(SCENES[i].at < SCENES[i + 1].at);
  for (const view of SCREENS) for (const zoom of [levelZoom('floors', view), levelZoom('street', view)]) {
    for (const q of SCENES) {
      const cam = clampCamera({ x: q.at, y: 0, zoom }, view); const street = toScreen(cam, view, 0, 0).y;
      assert.ok(inSight(cam, view, street).some((r) => r.id === q.id), `${q.id} at ${view.w}`);
    }
    const ends = [1, WIDTH - 1].map((x) => { const cam = clampCamera({ x, y: 0, zoom }, view); return inSight(cam, view, toScreen(cam, view, 0, 0).y).map((r) => r.id); });
    assert.ok(ends[0].includes('mountains') && !ends[0].includes('towers'), `${view.w} ${ends[0]}`); assert.ok(ends[1].includes('towers') && !ends[1].includes('mountains'), `${view.w} ${ends[1]}`);
  }
  // all the way along, something is in sight
  const view = SCREENS[0]; for (let x = 4; x < WIDTH - 4; x++) { const cam = { x, y: 4, zoom: 81 }; assert.ok(inSight(cam, view, toScreen(cam, view, 0, 0).y).length >= 1, String(x)); }
  assert.equal(sceneAt(0).id, 'mountains'); assert.equal(sceneAt(WIDTH).id, 'towers'); assert.equal(sceneAt(44).id, 'bridge');
});

test('far things slide more slowly than the street, and the horizon stays above it, sinking gently when you look up', () => {
  for (const view of SCREENS) for (const zoom of [levelZoom('street', view), levelZoom('floors', view)]) {
    const cam = { x: 40, y: 3, zoom }; assert.ok(farScale(cam, view) < zoom * 0.75, `${view.w} ${zoom}`);
    const low = view.h * 0.9; assert.ok(horizon(cam, view, low) < low);
    const a = horizon(cam, view, view.h); const b = horizon(cam, view, view.h + 400);
    assert.ok(b > a && b - a < 200); assert.ok(Math.abs(horizon(cam, view, view.h + 0.01) - a) < 0.1);
  }
  assert.ok(toWorld({ x: 0, y: 0, zoom: 10 }, SCREENS[0], 0, 0));
});

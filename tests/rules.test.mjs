// The rules without a screen: blocks, merging, dressing, supports, undo, saving, camera.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createCity, addBlock, removeBlock, setDetail, clearAll, buildings, cellAt, key, toData, fromData, wingWidth, WIDTH, HEIGHT } from '../src/core/city.js';
import { dress, detailAt, cycleDetail, cycleSection, cycleLink, windowChoices, restAt, sectionKey, SECTION_KINDS } from '../src/core/dress.js';
import { planSupports, spans } from '../src/core/scaffold.js';
import { findLinks, linkAt, ARCADE_SPAN, SKY_SPAN } from '../src/core/links.js';
import { findThings, surroundings, WASH_SPAN, GARDEN_SPAN, AERIAL_CLEAR } from '../src/core/near.js';
import { DRAWN } from '../src/art/standin.js';
import { createHistory } from '../src/core/history.js';
import { hash32, unit } from '../src/core/random.js';
import { PIECES } from '../src/core/pieces.js';
import { STYLES, STYLE_IDS, EXTRAS, PIECE_NAMES, PANELS, BALCONIES, TOP_NAMES, AWNINGS, LINKS, LINK_NAMES, likeOf } from '../src/core/styles.js';
import { exampleStreet, bigCity } from '../src/core/examples.js';
import { clampCamera, startCamera, toScreen, toWorld, zoomAt, zoomLimits, fitCamera, GROUND_DEPTH } from '../src/core/camera.js';
import { siteParts, siteState, reveal, popIn, popOut, SITE_TIME } from '../src/core/sequence.js';

const rules = JSON.parse(fs.readFileSync(new URL('./cases/rules.json', import.meta.url), 'utf8'));
const build = (blocks, material = 'auto') => { const city = createCity(); city.settings.support = material; for (const [style, x, y] of blocks) addBlock(city, x, y, style); return city; };
const plan = (city) => planSupports((x, y) => cellAt(city, x, y)?.style, { width: WIDTH, height: HEIGHT, material: city.settings.support });

test('repeatable numbers match the written list', () => {
  for (const [text, want] of rules.hashes) assert.equal(hash32(text), want, JSON.stringify(text));
  for (let i = 0; i < 500; i++) { const u = unit('x', i); assert.ok(u >= 0 && u < 1); }
});

for (const c of rules.cases) test(c.name, () => {
  const city = build(c.blocks, c.material);
  assert.equal(buildings(city).length, c.buildings);
  assert.deepEqual(plan(city).map((s) => [s.kind, s.material, s.x0, s.x1, s.y]), c.supports);
  if (c.links) assert.deepEqual(findLinks(city).filter((l) => l.type !== 'side').map((l) => [l.type, l.x0, l.x1, l.y, l.choice]), c.links);
});

/** Random towns, with plenty of things in mid-air. */
function scatter(seed, n = 260) {
  const city = createCity();
  for (let i = 0; i < n; i++) addBlock(city, Math.floor(unit(seed, i, 'x') * 24), Math.floor(unit(seed, i, 'y') ** 1.4 * 16), STYLE_IDS[Math.floor(unit(seed, i, 's') * 3)]);
  return city;
}

test('every floor with nothing under it is held, and nothing passes through a block', () => {
  for (let seed = 0; seed < 60; seed++) {
    const city = scatter(seed, 40 + seed * 6); const supports = plan(city);
    const occ = (x, y) => !!cellAt(city, x, y);
    const passages = spans((x, y) => occ(x, y), WIDTH, HEIGHT).filter((s) => s.kind === 'tunnel');
    for (const c of city.cells.values()) if (c.y > 0 && !occ(c.x, c.y - 1)) assert.equal(supports.filter((s) => s.y === c.y && c.x >= s.x0 && c.x < s.x1).length, passages.some((s) => s.y === c.y && c.x >= s.a && c.x <= s.b) ? 0 : 1, `seed ${seed}: ${c.x},${c.y}`);
    for (const s of supports) {
      assert.ok(s.parts.some((p) => p.part === 'beam'), s.id);
      for (const p of s.parts) {
        const pts = p.bx === undefined ? [[p.ax, p.ay]] : Array.from({ length: 21 }, (_, i) => [p.ax + ((p.bx - p.ax) * i) / 20, p.ay + ((p.by - p.ay) * i) / 20]);
        // (a rail or a plank may touch a wall by a few centimetres; nothing goes further in than that)
        for (const [x, y] of pts) {
          const cx = Math.floor(x); const cy = Math.floor(y);
          const deep = x - cx > 0.1 && x - cx < 0.9 && y - cy > 0.1 && y - cy < 0.9;
          assert.ok(!(deep && occ(cx, cy)), `seed ${seed}: ${s.id} ${p.part} at ${x.toFixed(2)},${y.toFixed(2)}`);
        }
        assert.ok(pts.every(([x, y]) => x >= s.x0 - 0.1 && x <= s.x1 + 0.1 && y >= -1e-9 && y <= s.y + 1e-9), `seed ${seed}: ${s.id} ${p.part} strays`);
      }
      if (s.kind === 'legs') assert.ok(s.parts.some((p) => p.part === 'upright' && p.stage === 0), `${s.id} has no leg`);
    }
  }
});

test('tall legs carry decks and a ladder; stumps stay plain', () => {
  const tall = plan(build([['office', 5, 8], ['office', 6, 8]]))[0];
  for (const part of ['upright', 'brace', 'plank', 'rail', 'ladder', 'foot', 'beam']) assert.ok(tall.parts.some((p) => p.part === part), part);
  const short = plan(build([['flats', 5, 1], ['flats', 6, 1]]))[0];
  assert.ok(!short.parts.some((p) => ['plank', 'ladder', 'cloth'].includes(p.part)));
  assert.ok(short.parts.some((p) => p.part === 'cap'));
});

test('legs stand on the roof below rather than the street', () => {
  const city = build([['brick', 5, 0], ['brick', 6, 0], ['brick', 5, 1], ['brick', 6, 1], ['office', 5, 5], ['office', 6, 5]]);
  const legs = plan(city)[0].parts.filter((p) => p.part === 'upright' && p.stage === 0);
  assert.ok(legs.length >= 2 && legs.every((p) => p.ay === 2 && p.by > 4.8));
});

const row = (style, from, to, y = 0) => Array.from({ length: to - from + 1 }, (_, i) => [style, from + i, y]);

test('a long building is made of sections, none wider than its style allows', () => {
  for (const style of STYLE_IDS) {
    const city = build(row(style, 4, 40)); const sections = new Map();
    for (const c of city.cells.values()) sections.set(c.wing, [...(sections.get(c.wing) ?? []), c]);
    assert.ok(sections.size >= 6, `${style}: ${sections.size}`);
    for (const [wing, list] of sections) {
      assert.ok(list.length <= wingWidth(style, wing), `${style} section ${wing} is ${list.length} wide`);
      assert.ok(Math.max(...list.map((c) => c.x)) - Math.min(...list.map((c) => c.x)) === list.length - 1, 'a section is one stretch');
      assert.equal(new Set(list.map((c) => c.colour)).size, 1);
    }
    assert.equal(new Set([...city.cells.values()].map((c) => c.colour)).size, 1, 'one colour along a building laid in one go');
  }
});

test('a floor added on top carries the section below on', () => {
  const city = build([...row('brick', 4, 15), ...row('brick', 4, 15, 1), ...row('brick', 4, 15, 2)]);
  for (let x = 4; x <= 15; x++) for (const y of [1, 2]) { assert.equal(cellAt(city, x, y).wing, cellAt(city, x, 0).wing); assert.equal(cellAt(city, x, y).colour, cellAt(city, x, 0).colour); }
});

test('building on never repaints or reshapes what is already there', () => {
  for (let seed = 0; seed < 25; seed++) {
    const city = createCity();
    for (let i = 0; i < 90; i++) {
      const before = new Map([...city.cells].map(([k, c]) => [k, `${c.wing}:${c.colour}`]));
      addBlock(city, Math.floor(unit(seed, i, 'x') * 14), Math.floor(unit(seed, i, 'y') * 6), STYLE_IDS[Math.floor(unit(seed, i, 's') * 3)]);
      for (const [k, was] of before) assert.equal(`${city.cells.get(k).wing}:${city.cells.get(k).colour}`, was, `seed ${seed}`);
    }
  }
  // two buildings of different colours joined up keep their own
  const city = build([['flats', 2, 0], ['flats', 20, 0]]);
  for (let x = 3; x < 20; x++) addBlock(city, x, 0, 'flats');
  assert.equal(buildings(city).length, 1);
  assert.equal(cellAt(city, 2, 0).colour, cellAt(build([['flats', 2, 0]]), 2, 0).colour); assert.equal(cellAt(city, 20, 0).colour, cellAt(build([['flats', 20, 0]]), 20, 0).colour);
});

test('extending a street leaves the windows already there alone', () => {
  for (const style of STYLE_IDS) {
    const city = build([...row(style, 10, 17), ...row(style, 10, 17, 1), ...row(style, 10, 17, 2)]);
    const before = dress(city);
    for (let y = 0; y < 3; y++) for (let x = 18; x <= 26; x++) addBlock(city, x, y, style);
    const after = dress(city);
    // (only the section at the join, which may still be widening, is allowed to change)
    for (const c of city.cells.values()) if (c.x < 18 && c.wing !== cellAt(city, 17, 0).wing) assert.equal(after.spots.get(key(0, c.x, c.y)).window, before.spots.get(key(0, c.x, c.y)).window, `${style} ${c.x},${c.y}`);
  }
});

test('a long facade is not one thing repeated', () => {
  for (const style of STYLE_IDS) {
    const city = createCity(); for (let y = 0; y < 8; y++) for (let x = 4; x < 36; x++) addBlock(city, x, y, style);
    const d = dress(city);
    const columns = new Set(); for (let x = 4; x < 36; x++) columns.add([0, 3, 7].map((y) => d.spots.get(key(0, x, y)).window).join());
    assert.ok(columns.size >= 4, `${style}: ${[...columns].join(' | ')}`);
    assert.ok(new Set([...d.items.filter((i) => i.z === 10)].map((i) => i.tint)).size >= 2, `${style} wall tones`);
    assert.ok(d.items.filter((i) => i.z === 10).every((i) => i.shade.length === 4 && i.shade.every((v) => v > 0.8 && v < 1.12)));
  }
  // neighbouring walls agree on the light along their shared edge, so there is no seam
  const city = build([...row('office', 4, 8)]); const walls = dress(city).items.filter((i) => i.z === 10).sort((a, b) => a.x - b.x);
  for (let i = 1; i < walls.length; i++) { assert.equal(walls[i].shade[0], walls[i - 1].shade[1]); assert.equal(walls[i].shade[3], walls[i - 1].shade[2]); }
});

test('bridges, overhangs, joins and stacked styles look the part', () => {
  const tower = (x) => [0, 1, 2].map((y) => ['office', x, y]);
  const bridge = build([...tower(4), ...tower(8), ...row('flats', 5, 7, 2)]);
  let d = dress(bridge);
  for (const x of [5, 6, 7]) { const s = d.spots.get(key(0, x, 2)); assert.equal(s.window, 'bridge-flats'); assert.equal(s.extra, 'none'); assert.equal(s.pipe, false); assert.ok(s.choices.includes('bridge-flats')); }
  const over = build([...tower(4), ['office', 5, 2]]); assert.equal(dress(over).spots.get(key(0, 5, 2)).window, 'over-office');
  // taking the other tower away turns a bridge back into an ordinary floor
  removeBlock(bridge, 8, 0); removeBlock(bridge, 8, 1); removeBlock(bridge, 8, 2);
  assert.ok(!dress(bridge).spots.get(key(0, 5, 2)).window.startsWith('bridge'));
  d = dress(build([['brick', 4, 0], ['flats', 5, 0], ['office', 4, 1]]));
  assert.ok(d.items.some((i) => i.piece === 'alley-dark') && !d.items.some((i) => i.piece === 'party'), 'an alley between styles side by side');
  assert.ok(d.items.some((i) => i.piece === 'slab'), 'a slab under a style stacked on another');
  const joined = dress(build(row('brick', 4, 16))); assert.ok(joined.items.filter((i) => i.piece === 'pier-brick').length >= 4, 'piers between shops');
});

test('nothing is laid twice or off the grid', () => {
  const city = build([['brick', 2, 0]]);
  for (const [x, y] of [[2, 0], [-1, 0], [WIDTH, 0], [3, -1], [3, HEIGHT], [3.5, 0]]) assert.equal(addBlock(city, x, y, 'brick').length, 0);
  assert.equal(addBlock(city, 3, 0, 'castle').length, 0);
  assert.equal(removeBlock(city, 9, 9).length, 0);
});

test('undo and redo put everything back, a stroke at a time', () => {
  const city = createCity(); const h = createHistory(); const snap = () => JSON.stringify(toData(city).cells);
  const empty = snap();
  h.begin(); for (let x = 0; x < 5; x++) h.add(addBlock(city, x, 0, 'flats')); h.end();
  const five = snap();
  h.add(setDetail(city, 2, 0, 'window', 'blank'));
  h.add(removeBlock(city, 0, 0)); h.add(clearAll(city));
  assert.equal(city.cells.size, 0);
  h.undo(city); h.undo(city); h.undo(city); assert.equal(snap(), five);
  h.undo(city); assert.equal(snap(), empty); assert.equal(h.canUndo, false);
  h.redo(city); assert.equal(snap(), five);
  h.add(addBlock(city, 7, 0, 'brick')); assert.equal(h.canRedo, false);
  h.begin(); h.add(addBlock(city, 8, 0, 'brick')); h.cancel(city); assert.equal(cellAt(city, 8, 0), undefined);
});

test('a saved city comes back the same, and nonsense is left out', () => {
  const city = createCity('Test'); exampleStreet(city); setDetail(city, [...city.cells.values()][0].x, [...city.cells.values()][0].y, 'pipe', true); city.settings.support = 'iron';
  // a city saved before there were sections is given the same ones
  const old = toData(city); for (const c of old.cells) delete c.wing;
  assert.deepEqual(toData(fromData(old)), toData(city));
  const data = JSON.parse(JSON.stringify(toData(city))); const back = fromData(data);
  assert.deepEqual(toData(back), data); assert.equal(back.next, city.next);
  assert.deepEqual(dress(back).items, dress(city).items);
  assert.equal(fromData(null), null); assert.equal(fromData({ app: 'other', cells: [] }), null); assert.equal(fromData({ ...data, version: 99 }), null);
  const bad = fromData({ ...data, settings: { support: 'jelly' }, cells: [...data.cells, { layer: 0, x: -4, y: 0, style: 'brick' }, { layer: 9, x: 1, y: 1, style: 'brick' }, null, { layer: 0, x: 90, y: 0, style: 'tent' }] });
  assert.equal(bad.cells.size, city.cells.size); assert.equal(bad.settings.support, 'auto');
});

test('dressing uses only listed pieces, every ground floor has a door, every top has a roof', () => {
  const city = createCity(); bigCity(city); const { items, spots } = dress(city);
  assert.ok(city.cells.size > 1400, `${city.cells.size}`);
  assert.ok(items.every((i) => PIECES[i.piece] && Number.isFinite(i.x + i.y + i.w + i.h) && i.stage >= 1 && i.stage <= 3), items.find((i) => !PIECES[i.piece])?.piece);
  assert.ok(items.every((i, n) => !n || items[n - 1].z <= i.z), 'back to front');
  assert.equal(spots.size, city.cells.size);
  const doors = ['gnd-door', 'gnd-flat-door', 'gnd-office-door', 'gnd-corner-door'];
  for (const b of buildings(city)) if (b.y0 === 0) assert.ok(b.cells.some((c) => c.y === 0 && doors.includes(spots.get(key(0, c.x, c.y)).window)), `building ${b.id}`);
  const tops = new Set(items.filter((i) => i.piece.startsWith('top-')).map((i) => i.cell));
  for (const c of city.cells.values()) {
    const above = cellAt(city, c.x, c.y + 1);
    if (!above) assert.ok(tops.has(key(0, c.x, c.y)), `roof at ${c.x},${c.y}`);
  }
  assert.ok(items.some((i) => i.piece === 'awning') && items.some((i) => i.piece === 'post') && items.some((i) => i.piece.startsWith('aircon')) && items.some((i) => i.piece === 'pipe'));
});

test('the same city always dresses the same way', () => {
  const a = createCity(); exampleStreet(a); const b = fromData(toData(a));
  assert.deepEqual(dress(a), dress(b));
});

test('tapping goes round every choice and each is remembered', () => {
  const city = build([['flats', 4, 0], ['flats', 4, 1], ['flats', 4, 2]]);
  for (const [slot, y, list] of [['window', 1, windowChoices('flats', 1)], ['window', 0, windowChoices('flats', 0)], ['extra', 2, EXTRAS]]) {
    const seen = new Set();
    for (let i = 0; i < list.length; i++) { const d = dress(city); const r = cycleDetail(city, d, { x: 4, y, slot }); assert.ok(r.changes.length && r.label); seen.add(dress(city).spots.get(key(0, 4, y))[slot]); }
    assert.equal(seen.size, list.length, `${slot} on floor ${y}`);
  }
  const before = dress(city).spots.get(key(0, 4, 1)).pipe;
  cycleDetail(city, dress(city), { x: 4, y: 1, slot: 'pipe' });
  assert.equal(dress(city).spots.get(key(0, 4, 1)).pipe, !before);
  for (const id of [...Object.entries(STYLES).flatMap(([n, s]) => [...s.windows, ...s.ground, `bridge-${likeOf(n)}`, `over-${likeOf(n)}`]), ...EXTRAS, 'blank']) { assert.ok(PIECE_NAMES[id], id); if (id !== 'blank' && id !== 'none') assert.ok(PIECES[id], `${id} has no piece`); }
});

test('a tap finds the pipe, the air-conditioner spot or the window', () => {
  const city = build([['flats', 4, 0], ['flats', 4, 1]]); const d = dress(city); const s = d.spots.get(key(0, 4, 1));
  assert.equal(detailAt(city, d, s.pipeX + 0.05, 1.6).slot, 'pipe');
  assert.equal(detailAt(city, d, 4.5, 1.6).slot, 'window');
  assert.equal(detailAt(city, d, 4.6, 1.15).slot, 'extra');
  assert.equal(detailAt(city, d, 4.5, 0.15).slot, 'window');
  assert.equal(detailAt(city, d, 6.5, 0.5), null);
});

test('the example street shows every kind of support', () => {
  const city = createCity(); exampleStreet(city); const kinds = new Set(plan(city).map((s) => s.kind));
  assert.deepEqual([...kinds].sort(), ['bridge', 'legs', 'strut']);
});

test('the example goes on clear ground, or not at all', () => {
  const city = createCity(); exampleStreet(city, 48); const first = city.cells.size;
  exampleStreet(city, 48); assert.equal(city.cells.size, first * 2);
  assert.equal(new Set(plan(city).map((s) => s.kind)).size, 3);
  const full = createCity(); bigCity(full); assert.equal(exampleStreet(full).length, 0);
});

test('a large city is worked out quickly enough to follow a finger', () => {
  const city = createCity(); bigCity(city);
  const start = performance.now(); for (let i = 0; i < 10; i++) { dress(city); plan(city); }
  const each = (performance.now() - start) / 10;
  assert.ok(each < 60, `${each.toFixed(1)} ms for ${city.cells.size} blocks`);
});

test('the camera keeps to the district and zooms about the point given', () => {
  const view = { w: 810, h: 900 }; const cam = startCamera(view);
  assert.ok(Math.abs(toScreen(cam, view, 48, -GROUND_DEPTH).y - 900) < 1e-6, 'the street starts near the bottom');
  const far = clampCamera({ x: -500, y: 500, zoom: 1 }, view); const { min, max } = zoomLimits(view);
  assert.equal(far.zoom, min); assert.equal(far.x, WIDTH / 2);
  assert.equal(clampCamera({ ...cam, zoom: 9999 }, view).zoom, max);
  const at = toWorld(cam, view, 300, 700); const near = zoomAt(cam, view, 300, 700, 1.4); const now = toScreen(near, view, at.x, at.y);
  assert.ok(Math.abs(now.x - 300) < 1e-6 && Math.abs(now.y - 700) < 1e-6);
  const fit = fitCamera([{ x: 40, y: 0 }, { x: 52, y: 20 }], view);
  for (const [x, y] of [[40, 0], [53, 21]]) { const p = toScreen(fit, view, x, y); assert.ok(p.x >= 0 && p.x <= 810 && p.y >= 0 && p.y <= 900, `${x},${y}`); }
});

test('building goes up in order and the temporary scaffold comes down', () => {
  assert.ok(reveal(1, 0.15) > reveal(2, 0.15) && reveal(2, 0.4) > reveal(3, 0.4));
  assert.equal(reveal(3, SITE_TIME), 1);
  const parts = siteParts(3, 2);
  assert.ok(parts.every((p) => siteState(p, SITE_TIME + 0.2) === null), 'nothing left standing');
  assert.ok(parts.filter((p) => siteState(p, 0.5)).length === parts.length - 0, 'all up in the middle');
});

test('every piece has a drawing, and everything that can be chosen has a name', () => {
  assert.deepEqual(Object.keys(PIECES).filter((n) => !DRAWN.includes(n)), []);
  assert.deepEqual(DRAWN.filter((n) => !PIECES[n]), []);
  for (const [style, s] of Object.entries(STYLES)) {
    for (const d of s.designs) {
      for (const w of [d.window, d.upper ?? d.window]) assert.ok(s.mains.includes(w), `${style} ${d.name}: ${w}`);
      assert.ok(s.tops.includes(d.top) && TOP_NAMES[d.top], `${style} ${d.name}: ${d.top}`);
      assert.ok(!d.balcony || BALCONIES.some((b) => b.id === d.balcony), d.name);
      assert.ok(!d.spine || d.spine === 'accent' || PANELS.includes(d.spine), d.name);
    }
    for (const w of [...s.mains, ...s.shops]) assert.ok([...s.windows, ...s.ground].includes(w), `${style}: ${w}`);
  }
  for (const [type, list] of Object.entries(LINKS)) for (const c of list) { assert.ok(LINK_NAMES[type][c]); if (c !== 'none') assert.ok(PIECES[c], c); }
});

test('designs leave wall to rest the eye, but never a whole narrow front', () => {
  for (const p of ['ends', 'spine', 'sidewall', 'pairs', 'alternate', 'attic', 'field']) assert.equal(restAt(p, 0, 1, 1, 1), null, p);
  assert.equal(restAt('ends', 0, 4, 1, 2), 'blank'); assert.equal(restAt('ends', 1, 4, 1, 2), null);
  assert.equal(restAt('spine', 1, 3, 1, 2), 'spine'); assert.equal(restAt('field', 1, 4, 1, 3), 'blank'); assert.equal(restAt('field', 1, 4, 3, 3), null);
  const city = createCity(); bigCity(city); const d = dress(city);
  const upper = [...city.cells.values()].filter((c) => c.y > 0).map((c) => d.spots.get(key(0, c.x, c.y)).window);
  const share = upper.filter((w) => w === 'blank' || PANELS.includes(w)).length / upper.length;
  assert.ok(share > 0.15 && share < 0.5, `${(share * 100).toFixed(0)}% plain`);
  const seen = new Set([...d.sections.values()].map((s) => `${s.style}:${s.look.design}`));
  assert.ok(seen.size >= 20, `${seen.size} designs in use`);
});

test('a whole section can be tapped through every facade, and one tap undoes it', () => {
  for (const style of STYLE_IDS) {
    const city = build([...row(style, 4, 6), ...row(style, 4, 6, 1), ...row(style, 4, 6, 2)]);
    setDetail(city, 5, 2, 'window', 'blank');
    const first = dress(city).sections.get(dress(city).spots.get(key(0, 5, 1)).section).look.design;
    const faces = new Set(); const h = createHistory();
    for (let i = 0; i < STYLES[style].designs.length; i++) {
      const r = cycleSection(city, dress(city), { x: 5, y: 1 }, 'facade'); h.add(r.changes); assert.match(r.label, /^Facade: /);
      const d = dress(city); const s = d.sections.get(d.spots.get(key(0, 5, 1)).section);
      faces.add(JSON.stringify(d.items.map((it) => [it.piece, it.tint, it.x, it.y])));
      assert.equal(s.look.design, (first + i + 1) % STYLES[style].designs.length);
    }
    assert.equal(faces.size, STYLES[style].designs.length, `${style}: every design looks different`);
    assert.equal(cellAt(city, 5, 2).set.window, undefined, 'the single bay follows its section again');
    for (let i = 0; i < STYLES[style].designs.length; i++) h.undo(city);
    assert.equal(cellAt(city, 5, 2).set.window, 'blank'); assert.equal(city.prefs.size, 0);
  }
});

test('windows, tops, balconies, ground floors, colours, awnings and wear go round for a whole section, and are saved', () => {
  for (const style of STYLE_IDS) {
    // (two bays: no section is narrower than that)
    const city = build([...row(style, 4, 5), ...row(style, 4, 5, 1), ...row(style, 4, 5, 2)]);
    const s = STYLES[style];
    const counts = { windows: s.mains.length, top: s.tops.length, balcony: BALCONIES.length, ground: s.shops.length, colour: s.walls.length, awning: AWNINGS.length, wear: 4 };
    const read = { windows: 'main', top: 'parapet', balcony: 'balcony', ground: 'shop', colour: 'colour', awning: 'awning', wear: 'wear' };
    for (const what of SECTION_KINDS.filter((k) => k !== 'facade')) {
      const seen = new Set();
      for (let i = 0; i < counts[what]; i++) {
        const r = cycleSection(city, dress(city), { x: 4, y: 0 }, what); assert.ok(r.changes.length && r.label, `${style} ${what}`);
        const d = dress(city); const look = d.sections.get(d.spots.get(key(0, 4, 0)).section).look; seen.add(look[read[what]]);
        for (const x of [4, 5]) assert.equal(d.spots.get(key(0, x, 1)).section, d.spots.get(key(0, 4, 0)).section);
      }
      assert.equal(seen.size, counts[what], `${style} ${what}`);
    }
    const data = JSON.parse(JSON.stringify(toData(city))); const back = fromData(data);
    assert.deepEqual(toData(back), data); assert.deepEqual(dress(back).items, dress(city).items);
  }
  const low = build(row('flats', 4, 6, 3));
  assert.equal(cycleSection(low, dress(low), { x: 4, y: 3 }, 'ground').changes.length, 0);
  const flat = build(row('flats', 4, 6));
  assert.equal(cycleSection(flat, dress(flat), { x: 4, y: 0 }, 'balcony').changes.length, 0);
});

test('a section balcony choice puts balconies on, and tapping the top changes the roof', () => {
  const city = build([...row('flats', 4, 8), ...row('flats', 4, 8, 1), ...row('flats', 4, 8, 2)]);
  const id = sectionKey(cellAt(city, 4, 0));
  city.prefs.set(id, { facade: 0, balcony: 'steel' });
  assert.ok(dress(city).items.filter((i) => i.piece === 'balc-steel').length >= 4);
  city.prefs.set(id, { facade: 0, balcony: 'none' });
  assert.equal(dress(city).items.filter((i) => i.piece.startsWith('balc-')).length, 0);
  const d = dress(city); const at = detailAt(city, d, 4.5, 2.95); assert.equal(at.slot, 'top');
  const before = d.sections.get(id).look.parapet; const r = cycleDetail(city, d, at);
  assert.ok(r.changes.length); assert.notEqual(dress(city).sections.get(id).look.parapet, before);
  const shop = build(row('brick', 4, 6)); assert.equal(detailAt(shop, dress(shop), 4.5, 0.8).slot, 'awning');
});

test('what the game builds between buildings keeps to empty places and its own rules', () => {
  for (let seed = 0; seed < 60; seed++) {
    const city = scatter(seed, 50 + seed * 5);
    for (const l of findLinks(city)) {
      for (let x = l.x0; x < l.x1; x++) assert.equal(cellAt(city, x, l.y), undefined, `seed ${seed}: ${l.id} sits on a block`);
      if (l.type === 'arcade' || l.type === 'tunnel') { assert.ok(l.y === 0 && l.x1 - l.x0 <= ARCADE_SPAN && cellAt(city, l.x0 - 1, 0) && cellAt(city, l.x1, 0)); }
      if (l.type === 'tunnel') for (let x = l.x0; x < l.x1; x++) assert.ok(cellAt(city, x, 1));
      if (l.type === 'sky') assert.ok(l.y >= 2 && l.x1 - l.x0 <= SKY_SPAN && cellAt(city, l.x0 - 1, l.y) && cellAt(city, l.x1, l.y));
      if (l.type === 'side') assert.ok(l.y >= 1 && cellAt(city, l.x0 - l.side, l.y) && !cellAt(city, l.x0, l.y - 1));
    }
    assert.equal(new Set(findLinks(city).map((l) => l.id)).size, findLinks(city).length);
  }
});

test('towers facing each other get skyways that stay put as they grow', () => {
  const city = createCity(); const tower = (x, from, to) => { for (let y = from; y < to; y++) { addBlock(city, x, y, 'office'); addBlock(city, x + 1, y, 'office'); } };
  tower(10, 0, 9); tower(14, 0, 9);
  const low = findLinks(city).filter((l) => l.type === 'sky');
  assert.ok(low.length >= 1 && low[0].y <= 3 && low[0].x0 === 12 && low[0].x1 === 14);
  tower(10, 9, 24); tower(14, 9, 24);
  const high = findLinks(city).filter((l) => l.type === 'sky');
  assert.ok(high.length >= 2); assert.deepEqual(high[0], { ...low[0], near: high[0].near }); assert.ok(high[1].y - high[0].y >= 6);
});

test('a link can be tapped through its kinds, switched off, brought back, built over and turned off altogether', () => {
  const city = build([...row('brick', 4, 5), ...row('brick', 8, 9)]);
  const seen = []; const h = createHistory();
  for (let i = 0; i < LINKS.arcade.length; i++) {
    const l = linkAt(findLinks(city), 6.5, 0.5); const r = cycleLink(city, l); h.add(r.changes); assert.ok(r.label);
    seen.push(linkAt(findLinks(city), 6.5, 0.5).choice);
    assert.equal(dress(city).items.some((it) => it.piece.startsWith('arcade-')), seen.at(-1) !== 'none');
  }
  assert.equal(new Set(seen).size, LINKS.arcade.length);
  h.undo(city); assert.equal(linkAt(findLinks(city), 6.5, 0.5).choice, seen.at(-2));
  assert.deepEqual(toData(fromData(JSON.parse(JSON.stringify(toData(city))))), JSON.parse(JSON.stringify(toData(city))));
  addBlock(city, 6, 0, 'flats'); assert.equal(findLinks(city).some((l) => l.type === 'arcade' && l.x0 <= 6 && l.x1 > 6), false);
  city.settings.connect = false; assert.deepEqual(findLinks(city), []);
  assert.equal(fromData(toData(city)).settings.connect, false);
  clearAll(city); assert.equal(city.prefs.size, 0);
});

test('a tap always shows something: a one-bay shopfront, and a balcony stack beside a stair tower', () => {
  const shop = build([['brick', 4, 0]]);
  const seen = new Set([dress(shop).spots.get(key(0, 4, 0)).window]);
  for (let i = 0; i < STYLES.brick.shops.length; i++) { cycleSection(shop, dress(shop), { x: 4, y: 0 }, 'ground'); const w = dress(shop).spots.get(key(0, 4, 0)).window; assert.ok(!seen.has(w) || seen.size > STYLES.brick.shops.length, w); seen.add(w); }
  assert.ok(seen.size >= STYLES.brick.shops.length);
  const flats = build([...row('flats', 4, 6), ...row('flats', 4, 6, 1), ...row('flats', 4, 6, 2), ...row('flats', 4, 6, 3)]);
  const id = sectionKey(cellAt(flats, 4, 0));
  for (let facade = 0; facade < STYLES.flats.designs.length; facade++) {
    flats.prefs.set(id, { facade, balcony: 'stack' });
    assert.ok(dress(flats).items.some((i) => i.piece === 'balc-timber'), STYLES.flats.designs[facade].name);
  }
});

const things = (city, type) => findThings(city, 0, findLinks(city)).filter((t) => t.type === type);
const block = (style, x0, x1, y0, y1) => { const out = []; for (let y = y0; y <= y1; y++) out.push(...row(style, x0, x1, y)); return out; };

test('washing appears across a narrow gap between homes, and goes when the gap is filled or widens', () => {
  const city = build([...block('flats', 4, 5, 0, 8), ...block('flats', 7, 8, 0, 8)]);
  const lines = things(city, 'washing');
  assert.ok(lines.length >= 2 && lines.every((l) => l.x0 === 6 && l.x1 === 7 && l.y >= 1 && (l.y - lines[0].y) % 3 === 0));
  const y = lines[0].y; addBlock(city, 6, y, 'flats');
  assert.ok(!things(city, 'washing').some((l) => l.y === y));
  const wide = build([...block('flats', 4, 5, 0, 8), ...block('flats', 5 + WASH_SPAN + 2, 11, 0, 8)]);
  assert.equal(things(wide, 'washing').length, 0);
  assert.equal(things(build([...block('office', 4, 5, 0, 8), ...block('office', 7, 8, 0, 8)]), 'washing').length, 0);
});

test('a roof shut in on both sides becomes a garden; beside one taller part it gets a terrace and a door', () => {
  const notch = build([...block('flats', 4, 4, 0, 3), ...block('flats', 5, 6, 0, 1), ...block('flats', 7, 7, 0, 3)]);
  assert.deepEqual(things(notch, 'garden').map((g) => [g.x0, g.x1, g.y]), [[5, 7, 2]]);
  assert.equal(things(notch, 'terrace').length, 0);
  removeBlock(notch, 7, 3); removeBlock(notch, 7, 2);
  assert.equal(things(notch, 'garden').length, 0, 'the garden goes when one side comes down');
  assert.deepEqual(things(notch, 'terrace').map((g) => [g.x0, g.y]), [[5, 2]]);
  const d = dress(notch);
  assert.equal(d.spots.get(key(0, 4, 2)).window, 'win-roofdoor', 'a door onto the roof');
  assert.notEqual(d.spots.get(key(0, 4, 1)).window, 'win-roofdoor');
  removeBlock(notch, 4, 3); removeBlock(notch, 4, 2);
  assert.equal(things(notch, 'terrace').length, 0);
  assert.notEqual(dress(notch).spots.get(key(0, 4, 1)).window, 'win-roofdoor');
  assert.equal(things(build([...block('flats', 4, 4, 0, 3), ...block('flats', 5, 5 + GARDEN_SPAN, 0, 1), ...block('flats', 6 + GARDEN_SPAN, 6 + GARDEN_SPAN, 0, 3)]), 'garden').length, 0, 'too long to be shut in');
});

test('an aerial stands on whatever is highest round about, and leaves when something taller comes near', () => {
  const city = build(block('brick', 10, 11, 0, 3));
  assert.equal(things(city, 'aerial').length, 1); assert.equal(things(city, 'aerial')[0].y, 4);
  for (let y = 0; y < 7; y++) addBlock(city, 11 + AERIAL_CLEAR, y, 'office');
  const now = things(city, 'aerial'); assert.equal(now.length, 1); assert.equal(now[0].x0, 11 + AERIAL_CLEAR);
});

const FRONT = ['powerpole', 'busstop', 'car'];

test('open ground beside a wall gets street things and trees; a lane gets its arcade instead', () => {
  let seen = new Set();
  for (let x = 6; x < 80; x += 9) {
    const city = build(block('flats', x, x + 1, 0, 2));
    for (const t of findThings(city, 0, [])) {
      if (!['street', 'tree', 'pole'].includes(t.type)) continue;
      assert.ok(t.y === 0 && (t.x0 < x || t.x0 > x + 1)); seen.add(t.type);
    }
  }
  assert.deepEqual([...seen].sort(), ['pole', 'street', 'tree']);
  const lane = build([['flats', 10, 0], ['flats', 13, 0]]);
  // (what is up on the roofs does not count)
  assert.ok(findThings(lane, 0, []).filter((t) => !FRONT.includes(t.type) && !t.type.startsWith('kit-')).every((t) => t.x0 < 10 || t.x0 > 13), 'nothing in the lane');
});

test('ivy grows on plain wall near a tree and goes with the tree', () => {
  for (let x = 6; x < 80; x += 1) {
    const city = build(block('brick', x, x + 3, 0, 2));
    for (const c of city.cells.values()) if (c.y === 1) setDetail(city, c.x, c.y, 'window', 'blank');
    const trees = things(city, 'tree'); if (!trees.length || !dress(city).items.some((i) => i.piece === 'ivy')) continue;
    for (const t of trees) city.prefs.set(t.id, 'none');
    assert.ok(!dress(city).items.some((i) => i.piece === 'ivy')); return;
  }
  assert.fail('no ivy anywhere');
});

test('things keep to empty places, never clash, can be tapped off, and can be turned off altogether', () => {
  const found = new Set();
  for (let seed = 0; seed < 80; seed++) {
    const city = scatter(seed, 20 + seed * 4);
    const all = surroundings(city);
    for (const t of all) {
      found.add(t.type);
      // (poles, bus stops and parked cars stand along the front, in front of whatever is there)
      if (FRONT.includes(t.type)) { assert.equal(t.y, 0); continue; }
      for (let x = t.x0; x < t.x1; x++) assert.equal(cellAt(city, x, t.y), undefined, `seed ${seed}: ${t.id} sits on a block`);
      if (['street', 'tree', 'pole'].includes(t.type)) assert.ok([...city.cells.values()].every((c) => c.x !== t.x0), `seed ${seed}: ${t.id} under a building`);
    }
    assert.equal(new Set(all.map((t) => t.id)).size, all.length, `seed ${seed}`);
    for (const t of all.filter((t) => t.type === 'washing')) assert.ok(!all.some((o) => (o.type === 'side' || o.type === 'sky') && o.y === t.y && o.x0 < t.x1 && o.x1 > t.x0 && o.choice !== 'none'), `seed ${seed}: washing clashes`);
  }
  // lines and lamp posts need their own sorts of town
  for (const town of [build([...block('flats', 4, 5, 0, 8), ...block('flats', 7, 8, 0, 8)]), ...Array.from({ length: 8 }, (_, i) => build(block('flats', 6 + i * 9, 7 + i * 9, 0, 2)))]) for (const t of surroundings(town)) found.add(t.type);
  // (what shops put out comes with the shops: see street.test.mjs)
  const missing = Object.keys(LINKS).filter((t) => t !== 'wares' && !found.has(t)); assert.deepEqual(missing, []);
  const city = build(block('flats', 20, 21, 0, 2)); const t = surroundings(city)[0];
  const r = cycleLink(city, t); assert.ok(r.label); assert.notEqual(surroundings(city).find((o) => o.id === t.id).choice, t.choice);
  city.settings.things = false; assert.ok(surroundings(city).every((o) => ['arcade', 'tunnel', 'sky', 'side'].includes(o.type)));
  assert.equal(fromData(toData(city)).settings.things, false);
});

test('popping in starts after a moment, overshoots and settles; popping out shrinks away', () => {
  assert.equal(popIn(0), null); assert.ok(popIn(0.3).scale > 0.9); assert.ok(popIn(0.34).scale > 1);
  assert.ok(Math.abs(popIn(1).scale - 1) < 1e-9 && popIn(1).alpha === 1);
  assert.ok(popOut(0.05).scale > popOut(0.2).scale); assert.equal(popOut(1), null);
});

// Walls, roofs, wear, mixed building and saved buildings, without a screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCity, addBlock, cellAt, key, toData, fromData, styleFor, HEIGHT, WIDTH } from '../src/core/city.js';
import { dress, cycleSection } from '../src/core/dress.js';
import { wearOf, fitAt, cycleFit, AGED } from '../src/core/walls.js';
import { capture, captureDrawn, stamp, fits, footprint, readSaved, buildingAt, MOST_SAVED } from '../src/core/saved.js';
import { addDrawn } from '../src/core/drawn.js';
import { openShop, nameShop, shopAt } from '../src/core/street.js';
import { findThings } from '../src/core/near.js';
import { createHistory } from '../src/core/history.js';
import { STYLES, STYLE_IDS, FITS, FIT_NAMES, LINKS, LINK_NAMES, BALCONIES, EXTRAS, PIECE_NAMES, WEAR_NAMES, blockStyle } from '../src/core/styles.js';
import { PIECES } from '../src/core/pieces.js';
import { DRAWN } from '../src/art/standin.js';

const block = (city, style, x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) addBlock(city, x, y, style); return city; };
// buildings side by side (with alleys between) and some apart
const town = () => { const city = createCity(); for (let i = 0; i < 12; i++) block(city, STYLE_IDS[i % 3], 4 + i * 5 + Math.floor(i / 4) * 4, 8 + i * 5 + Math.floor(i / 4) * 4, 0, 2 + (i % 4)); return city; };
const lookAt = (d, x, y = 0) => d.sections.get(d.spots.get(key(0, x, y)).section).look;

test('every new piece is drawn, and every new choice has a name', () => {
  const drawn = new Set(DRAWN);
  for (const [type, list] of Object.entries(FITS)) for (const c of list) { assert.ok(FIT_NAMES[type][c], c); if (c !== 'none') assert.ok(PIECES[c] && drawn.has(c), c); }
  for (const type of ['kit-brick', 'kit-flats', 'kit-office']) for (const c of LINKS[type]) { assert.ok(LINK_NAMES[type][c], c); if (c !== 'none') assert.ok(PIECES[c] && drawn.has(c), c); }
  for (const b of BALCONIES) if (b.piece) assert.ok(EXTRAS.includes(b.piece) && PIECES[b.piece] && drawn.has(b.piece) && PIECE_NAMES[b.piece], b.id);
  for (const p of ['peel', 'rust', 'mould', 'crack', 'boards']) assert.ok(PIECES[p] && drawn.has(p), p);
});

test('wear starts by style and age, goes a step further once much has been built since, and stays where it is put', () => {
  const average = (style) => { let n = 0; for (let wing = 1; wing <= 600; wing++) n += wearOf(style, wing, 0); return n / 600; };
  assert.ok(average('brick') > average('flats') && average('flats') > average('office'), `${average('brick')} ${average('flats')} ${average('office')}`);
  for (let wing = 1; wing < 200; wing++) { const young = wearOf('brick', wing, 0); assert.equal(wearOf('brick', wing, AGED + 1), Math.min(3, young + 1)); assert.equal(wearOf('brick', wing, 10000, 0), 0); }
  const city = block(createCity(), 'brick', 10, 11, 0, 2);
  const worn = () => dress(city).items.filter((i) => ['peel', 'rust', 'mould', 'crack', 'boards'].includes(i.piece)).length;
  const history = createHistory(); const set = (n) => { while (lookAt(dress(city), 10).wear !== n) history.add(cycleSection(city, dress(city), { x: 10, y: 0 }, 'wear').changes); };
  set(0); assert.equal(worn(), 0); assert.ok(!dress(city).items.some((i) => ['streaks', 'grime', 'patch'].includes(i.piece)));
  const clean = dress(city).items.find((i) => i.piece.startsWith('wall-')).tint;
  set(3); assert.ok(worn() >= 4, String(worn())); assert.notEqual(dress(city).items.find((i) => i.piece.startsWith('wall-')).tint, clean);
  const r = cycleSection(city, dress(city), { x: 10, y: 0 }, 'wear'); assert.equal(r.label, WEAR_NAMES[0]);
  set(2); cycleSection(city, dress(city), { x: 10, y: 0 }, 'facade'); assert.equal(lookAt(dress(city), 10).wear, 2, 'a new facade keeps it');
  assert.equal(lookAt(dress(fromData(JSON.parse(JSON.stringify(toData(city))))), 10).wear, 2);
});

test('services keep to open sides and their own bays, and can be tapped to another, taken away and brought back', () => {
  const city = town(); const d = dress(city);
  assert.deepEqual([...new Set(d.fits.map((f) => f.type))].sort(), ['box', 'lamp', 'low', 'run']);
  for (const f of d.fits) {
    const cx = Math.floor(f.x + f.w / 2); const c = cellAt(city, cx, Math.floor(f.y + 0.01)); assert.ok(c, f.id);
    if (f.type !== 'lamp') { assert.ok(c.style !== 'office', f.id); assert.notEqual(cellAt(city, cx + f.side, c.y)?.style, c.style, `${f.id} is on an inside wall`); }
    assert.ok(f.x >= cx - 0.01 && f.x + f.w <= cx + 1.01, f.id);
  }
  const f = d.fits.find((o) => o.type === 'low' && o.choice !== 'none'); const at = [f.x + f.w / 2, f.y + f.h / 2];
  assert.equal(fitAt(d.fits, ...at).id, f.id); assert.equal(fitAt(d.fits, 1, 1), null);
  const seen = new Set();
  for (let i = 0; i < FITS.low.length; i++) { const now = fitAt(dress(city).fits, ...at); assert.ok(now, 'still found when taken away'); assert.ok(cycleFit(city, now).label); seen.add(fitAt(dress(city).fits, ...at).choice); }
  assert.equal(seen.size, FITS.low.length);
  cycleFit(city, fitAt(dress(city).fits, ...at)); const kept = fitAt(dress(city).fits, ...at).choice;
  assert.equal(fitAt(dress(fromData(JSON.parse(JSON.stringify(toData(city))))).fits, ...at).choice, kept);
});

test('roofs carry odds and ends that suit the building, never two side by side or on top of other things', () => {
  const city = createCity(); block(city, 'brick', 2, 30, 0, 0); block(city, 'flats', 34, 62, 0, 1); block(city, 'office', 66, 92, 0, 3);
  const things = findThings(city); const kits = things.filter((t) => t.type.startsWith('kit-'));
  for (const style of STYLE_IDS) assert.ok(kits.some((k) => k.type === `kit-${style}`), style);
  for (const k of kits) {
    assert.equal(k.type, `kit-${cellAt(city, k.x0, k.y - 1).style}`); assert.ok(!cellAt(city, k.x0, k.y)); assert.ok(LINKS[k.type].includes(k.choice));
    assert.ok(!things.some((o) => o !== k && o.y === k.y && o.x0 <= k.x0 && o.x1 > k.x0), k.id);
    assert.ok(!kits.some((o) => o !== k && o.y === k.y && Math.abs(o.x0 - k.x0) < 2), k.id);
  }
  assert.ok(dress(city).items.some((i) => i.piece.startsWith('roof-')));
});

test('building by height mixes shops, flats and offices; a surprise carries on what it touches', () => {
  const city = createCity();
  assert.deepEqual([0, 1, 2, 5, 6, 20].map((y) => styleFor(city, 'height', 3, y)), ['brick', 'brick', 'flats', 'flats', 'office', 'office']);
  assert.equal(styleFor(city, 'office', 3, 0), 'office');
  let same = 0; const made = new Set();
  for (let x = 2; x < 90; x += 4) {
    const s = styleFor(city, 'surprise', x, 0); assert.ok(blockStyle(s)); made.add(s); addBlock(city, x, 0, s);
    for (let y = 1; y < 5; y++) { const next = styleFor(city, 'surprise', x, y); if (next === cellAt(city, x, y - 1).style) same++; addBlock(city, x, y, next); }
  }
  assert.equal(made.size, 3); assert.ok(same > 60, String(same));
});

test('a saved building stamps down with the same shape, windows, colours, wear and shop', () => {
  const city = createCity(); block(city, 'brick', 10, 14, 0, 1); block(city, 'flats', 11, 13, 2, 4); block(city, 'office', 20, 21, 0, 3);
  openShop(city, dress(city), 'shop-vet', 11, 0.4); nameShop(city, shopAt(city, dress(city), 11, 0.4), 'PAWS');
  cycleSection(city, dress(city), { x: 11, y: 3 }, 'wear'); cycleSection(city, dress(city), { x: 12, y: 3 }, 'facade');
  assert.equal(buildingAt(city, 10, 0).length, 19); assert.equal(buildingAt(city, 20, 0).length, 8); assert.equal(buildingAt(city, 50, 0).length, 0);
  const saved = capture(city, dress(city), 12, 3); assert.deepEqual([saved.w, saved.h, saved.y0, saved.cells.length], [5, 5, 0, 19]);
  assert.equal(capture(city, dress(city), 50, 0), null);
  const [back] = readSaved(JSON.parse(JSON.stringify([saved]))); assert.deepEqual(back, JSON.parse(JSON.stringify(saved)));
  const history = createHistory(); const put = stamp(city, back, 42, 1); assert.ok(put.changes.length); history.add(put.changes);
  assert.deepEqual(footprint(back, 42, 1), { x: 40, y: 0, w: 5, h: 5 });
  const after = dress(city);
  for (const c of saved.cells) {
    const a = after.spots.get(key(0, 10 + c.dx, c.dy)); const b = after.spots.get(key(0, 40 + c.dx, c.dy)); assert.ok(b, `${c.dx},${c.dy}`);
    assert.deepEqual([b.window, b.extra, b.pipe], [a.window, a.extra, a.pipe], `${c.dx},${c.dy}`);
    const la = lookAt(after, 10 + c.dx, c.dy); const lb = lookAt(after, 40 + c.dx, c.dy);
    for (const n of ['design', 'colour', 'accent', 'parapet', 'wear', 'trade', 'name', 'awning', 'shop']) assert.equal(lb[n], la[n], `${n} at ${c.dx},${c.dy}`);
  }
  assert.equal(after.items.filter((i) => i.words === 'PAWS').length, 2);
  // no room: nothing happens
  assert.equal(stamp(city, back, 42, 0).changes.length, 0); assert.equal(stamp(city, back, 0, 0).changes.length, 0); assert.equal(stamp(city, back, 60, HEIGHT - 2).changes.length, 0); assert.ok(!fits(city, back, WIDTH - 1, 0));
  history.undo(city); assert.equal(cellAt(city, 40, 0), undefined); history.redo(city); assert.ok(cellAt(city, 40, 0));
  // up in the air, and on another layer
  assert.ok(stamp(city, back, 60, 8).changes.length); assert.ok(cellAt(city, 58, 8)); assert.ok(stamp(city, back, 42, 0, 2).changes.length); assert.ok(cellAt(city, 40, 0, 2));
});

test('a drawn building can be saved and stamped, and nonsense in storage is left out', () => {
  const city = createCity(); addDrawn(city, [[10.2, 0], [14, 0], [14, 3], [10.2, 3]], { style: 1, colour: 2 });
  const saved = captureDrawn([...city.drawn.values()][0]); assert.deepEqual([saved.w, saved.h], [4, 3]);
  const [back] = readSaved(JSON.parse(JSON.stringify([saved]))); assert.ok(stamp(city, back, 31, 6, 1).changes.length);
  const made = [...city.drawn.values()].at(-1); assert.equal(made.layer, 1); assert.equal(made.colour, 2); assert.ok(Math.abs(Math.min(...made.parts.flat().map((q) => q[0])) - 30.2) < 0.01);
  assert.equal(readSaved(null).length, 0);
  assert.equal(readSaved([null, {}, { w: 1, h: 1, y0: 0, cells: [{ style: 'gone' }], sections: [] }, { w: 2, h: 2, y0: 0, drawn: { parts: 'x' } }]).length, 0);
  assert.equal(readSaved(Array.from({ length: 20 }, () => saved)).length, MOST_SAVED);
});

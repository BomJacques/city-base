// The sheets for painting, without a screen: every piece has one place by type, published places stay, and the
// layered file is written as the format asks.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { layout, typeOf, scaleOf, TYPES, TEST, BACKGROUNDS, UNPAINTED, SHEET, CELL, BLOCK, TITLE_ROWS } from '../src/core/sheets.js';
import { PIECES } from '../src/core/pieces.js';
import { SCENES } from '../src/core/distance.js';
import { encodePsd, packRow } from '../src/core/psd.js';

const plan = layout();
const main = (l) => l.sheets.filter((s) => s.name !== TEST[1] && s.name !== BACKGROUNDS[1]);
const live = (sheets) => sheets.flatMap((s) => s.pieces.filter((q) => !q.retired).map((q) => ({ ...q, sheet: s.file })));
const apart = (list) => list.every((a, i) => list.slice(i + 1).every((b) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y));

test('every piece has one place, on a sheet of its own type', () => {
  const placed = live(main(plan)).map((q) => q.name).sort();
  assert.deepEqual(placed, Object.keys(PIECES).filter((n) => !UNPAINTED.includes(n)).sort());
  for (const s of main(plan)) for (const q of s.pieces) assert.equal(s.name, TYPES[typeOf(q.name)][1], q.name);
  for (const [n, type] of [['wall-brick', 'Walls and edges'], ['win-sash', 'Windows'], ['p-head', 'People and wheelchairs'], ['car-bus', 'Vehicles and lamps'], ['bus-stop', 'Street things'], ['post', 'Ground floors and awnings'], ['post-taxi', 'Street things'], ['lamp-hang', 'Balconies and between buildings'], ['lamp-green', 'Vehicles and lamps'], ['roof-rail', 'Walls and edges'], ['ibis-leg', 'Birds']]) assert.equal(TYPES[typeOf(n)][1], type, n);
  assert.deepEqual(live(plan.sheets.filter((s) => s.name === BACKGROUNDS[1])).map((q) => q.name).sort(), ['ridge', 'suburb', ...SCENES.map((q) => q.id)].sort());
});

test('pieces stay on the sheet, clear of its name and of each other, at their size', () => {
  for (const s of plan.sheets) {
    assert.ok(apart(s.pieces), s.file);
    for (const q of s.pieces) {
      assert.ok(q.x >= 0 && q.y >= TITLE_ROWS * CELL && q.x + q.w <= SHEET && q.y + q.h + 30 <= SHEET, `${s.file} ${q.name}`);
      if (q.scene) continue;
      const k = BLOCK * (q.scale ?? 1); assert.equal(q.w, Math.round(PIECES[q.name].w * k), q.name); assert.equal(q.h, Math.round(PIECES[q.name].h * k), q.name);
      if (PIECES[q.name].pivot) assert.ok(Math.abs(q.pivot[0] - PIECES[q.name].pivot[0] * k) <= 0.5);
    }
  }
  assert.equal(scaleOf('p-head'), 4); assert.equal(scaleOf('wall-brick'), 1); assert.ok(plan.sheets[0].name === TEST[1] && plan.sheets[0].pieces.length === TEST[2].length);
  assert.equal(new Set(plan.sheets.map((s) => s.file)).size, plan.sheets.length);
});

test('a published place never moves; a new or resized piece takes an empty one', () => {
  const published = JSON.parse(JSON.stringify(plan));
  assert.deepEqual(layout(published), plan);
  // as if one piece were new, and another had been a different size when published
  const older = JSON.parse(JSON.stringify(plan)); const windows = older.sheets.find((s) => s.name === 'Windows');
  const gone = windows.pieces.splice(2, 1)[0]; const resized = windows.pieces[0]; resized.blocks = [0.5, 0.5];
  const now = layout(older);
  const at = (l, name) => live(main(l)).find((q) => q.name === name);
  for (const q of live(main(older))) if (q.name !== resized.name) assert.deepEqual([at(now, q.name).x, at(now, q.name).y, at(now, q.name).sheet], [q.x, q.y, q.sheet], q.name);
  assert.ok(at(now, gone.name)); const moved = at(now, resized.name); assert.ok(moved.x !== resized.x || moved.y !== resized.y);
  assert.ok(now.sheets.find((s) => s.name === 'Windows').pieces.some((q) => q.retired && q.name === resized.name), 'the old place is left empty');
  for (const s of now.sheets) assert.ok(apart(s.pieces), s.file);
});

test('the layout in the repository is the one the program would keep', () => {
  const path = new URL('../art/sheets/layout.json', import.meta.url);
  if (!fs.existsSync(path)) return;
  const published = JSON.parse(fs.readFileSync(path, 'utf8')); const now = layout(published);
  for (const q of live(published.sheets)) assert.ok(live(now.sheets).some((o) => o.name === q.name && o.sheet === q.sheet && o.x === q.x && o.y === q.y), `${q.name} has moved: lay it out again with care`);
});

/** PackBits, read back by the book. */
function unpack(bytes) { const out = []; for (let i = 0; i < bytes.length;) { const n = bytes[i++]; if (n < 128) { for (let k = 0; k <= n; k++) out.push(bytes[i++]); } else if (n > 128) { const v = bytes[i++]; for (let k = 0; k < 257 - n; k++) out.push(v); } } return out; }

test('rows pack and unpack, and a layered file says what it holds', () => {
  const rows = [new Uint8Array(1000), Uint8Array.from({ length: 700 }, (_, i) => (i * 7) % 251), Uint8Array.from([1, 1, 2, 2, 2, 3, 4, 4, 4, 4, 5]), Uint8Array.from({ length: 129 }, () => 9), Uint8Array.from([8])];
  for (const row of rows) { const out = new Uint8Array(row.length * 2 + 4); const n = packRow(row, out, 0); assert.deepEqual(unpack(out.subarray(0, n)), [...row]); }
  assert.ok(packRow(rows[0], new Uint8Array(64), 0) <= 16, 'a blank row is tiny');
  const red = new Uint8Array(4 * 3 * 4); for (let i = 0; i < red.length; i += 4) red.set([200, 10, 20, 255], i);
  const file = Buffer.from(encodePsd(8, 6, [{ name: 'Paint here', x: 2, y: 1, w: 4, h: 3, rgba: red }], new Uint8Array(8 * 6 * 4)));
  assert.equal(file.toString('latin1', 0, 4), '8BPS'); assert.deepEqual([file.readUInt16BE(4), file.readUInt16BE(12), file.readUInt32BE(14), file.readUInt32BE(18), file.readUInt16BE(22), file.readUInt16BE(24)], [1, 3, 6, 8, 8, 3]);
  const info = 26 + 4 + 4; assert.equal(file.readUInt32BE(info + 4) % 2, 0); assert.equal(file.readInt16BE(info + 8), 1);
  assert.deepEqual([0, 4, 8, 12].map((o) => file.readInt32BE(info + 10 + o)), [1, 2, 4, 6]);
  assert.ok(file.includes(Buffer.from('Paint here')));
});

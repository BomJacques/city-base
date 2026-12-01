// Makes the sheets for painting: art/sheets/<type>/<name>.psd (layered, for Procreate), an overview picture, notes on
// how to paint, art/sheets/layout.json (where every piece is: published places are kept) and art/Longland-sheets.zip.
// Usage: node sheets.mjs [folder whose node_modules holds esbuild and playwright] [--fresh]
// --fresh lays everything out again: only for before anyone has painted.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { layout, BACKGROUNDS, TEST } from './src/core/sheets.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const need = createRequire(path.join(process.argv[2] ?? here, 'x.js'));
const esbuild = need('esbuild'); const { chromium } = need('playwright');
const out = path.join(here, 'art', 'sheets'); const kept = path.join(out, 'layout.json');
const before = fs.existsSync(kept) ? JSON.parse(fs.readFileSync(kept, 'utf8')) : null;
const plan = layout(process.argv.includes('--fresh') ? null : before);

const entry = `
import { paintSheet } from './art/sheet.js';
window.make = async (sheet) => {
  const made = paintSheet(sheet);
  const url = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(new Blob([made.psd])); });
  return { psd: url.slice(url.indexOf(',') + 1), small: made.small };
};
window.overview = async (list) => {
  const T = 480; const GAP = 24; const ACROSS = 5; const folders = [...new Set(list.map((s) => s.folder))];
  const rows = folders.map((f) => Math.ceil(list.filter((s) => s.folder === f).length / ACROSS));
  const c = document.createElement('canvas'); c.width = ACROSS * (T + GAP) + GAP; c.height = 100 + rows.reduce((a, n) => a + 64 + n * (T + 44), 0);
  const g = c.getContext('2d'); g.fillStyle = '#f2efe8'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#1d1f27'; g.font = '700 44px "Segoe UI", sans-serif'; g.fillText('Longland St: sheets for painting, by type', GAP, 62);
  let y = 100;
  for (const [i, folder] of folders.entries()) {
    g.fillStyle = '#1d1f27'; g.font = '700 32px "Segoe UI", sans-serif'; g.fillText(folder, GAP, y + 40); y += 64;
    for (const [k, s] of list.filter((q) => q.folder === folder).entries()) {
      const x = GAP + (k % ACROSS) * (T + GAP); const top = y + Math.floor(k / ACROSS) * (T + 44);
      const img = new Image(); img.src = s.small; await img.decode(); g.drawImage(img, x, top, T, T);
      g.fillStyle = '#44464f'; g.font = '500 22px "Segoe UI", sans-serif'; g.fillText(s.file.split('/')[1] + '  (' + s.count + ')', x, top + T + 28);
    }
    y += rows[i] * (T + 44);
  }
  return c.toDataURL('image/png').split(',')[1];
};
`;
const js = (await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(here, 'src'), loader: 'js' }, bundle: true, format: 'iife', write: false, logLevel: 'warning' })).outputFiles[0].text;
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
await page.addScriptTag({ content: js });

fs.mkdirSync(out, { recursive: true });
const files = []; const small = [];
for (const sheet of plan.sheets) {
  const made = await page.evaluate((s) => window.make(s), sheet);
  const name = `${sheet.file}.psd`; const to = path.join(out, name); fs.mkdirSync(path.dirname(to), { recursive: true });
  const bytes = Buffer.from(made.psd, 'base64'); fs.writeFileSync(to, bytes); files.push([name, bytes]);
  small.push({ folder: sheet.folder, file: sheet.file, count: sheet.pieces.filter((q) => !q.retired).length, small: made.small });
  console.log(`${name}: ${sheet.pieces.length} pieces, ${(bytes.length / 1024 / 1024).toFixed(1)} MB`);
}
const picture = Buffer.from(await page.evaluate((l) => window.overview(l), small), 'base64');
// sheets made last time that no longer exist
for (const s of before?.sheets ?? []) if (!plan.sheets.some((n) => n.file === s.file)) fs.rmSync(path.join(out, `${s.file}.psd`), { force: true });
await browser.close();
if (errors.length) throw new Error(errors.join('\n'));

const count = plan.sheets.filter((s) => s.name !== TEST[1]).reduce((n, s) => n + s.pieces.filter((q) => !q.retired).length, 0);
const notes = `Longland St: sheets for painting

${plan.sheets.length} layered files, sorted by type. ${count} pieces. Each file is ${plan.size} x ${plan.size} pixels; one block (one window bay
by one floor) is ${plan.block} pixels; people and birds are drawn four times larger and wall details twice, to give
room to paint. Start with "${TEST[0]}".

ON THE IPAD
1. Save the zip to Files and tap it to unpack it.
2. In Procreate tap Import and pick a .psd file.
3. The layers, from the bottom: Backdrop, Stand-ins, Paint here, Guide.
4. Paint on "Paint here", inside the boxes. Keep the Guide on top; lock it if you like.
5. To finish: hide Backdrop, Stand-ins and Guide, then Share > PNG. Keep the file's name.

Too few layers on your iPad at this size? Say so, and I can make half-size sheets.

WHAT THE GUIDE SHOWS
- A box for each piece, with its name and size in blocks. Paint outside a box is not used.
- Orange dashes: that side repeats, so its edges must join up with themselves.
- Red cross: where a moving piece is pinned to turn. Keep joints round about it.
- "game colours it": the stand-in is shown in a sample colour.
- "glass lights up": at night light comes from where the stand-in's glass is, so keep glass about there.

HOUSES, SMALL BUILDINGS AND CLOUDS
- A house or small building has two boxes of one size, painted one over the other in the game: its walls (named
  for the house; the game colours them, so paint them pale) and the one ending "-trim" (roof, windows, doors,
  stairs, fence and garden, in the colours you want). Park pieces have one box each.
- The sky has no clouds until yours are painted: four boxes on "Sky and light".

KEY COLOURS (a first proposal, to be settled with the paint test)
Red wall or body, green trim, blue accent, cyan roof and metal, yellow glass, magenta lamps and lit
windows, black fine lines and deepest shade, white highlights. A darker shade of a key colour becomes
that colour in shadow. Use a hard-edged brush. The distant scenery is painted as you want it to look.

NOT YET
The game cannot load painted sheets yet. Paint the test sheet first; once it loads and the colours
come through as you want, paint the rest. A piece never moves once published; new pieces go in empty
places or new sheets.
`;
const extra = [['How to paint.txt', Buffer.from(notes, 'utf8')], ['Overview.png', picture], ['layout.json', Buffer.from(`${JSON.stringify(plan, null, 1)}\n`, 'utf8')]];
for (const [name, bytes] of extra) fs.writeFileSync(path.join(out, name), bytes);

/** A zip of these [name, bytes], written by hand: nothing else is needed for it. */
function zip(list) {
  const parts = []; const index = []; let at = 0;
  for (const [name, bytes] of list) {
    const packed = zlib.deflateRawSync(bytes, { level: 9 }); const label = Buffer.from(name, 'utf8'); const crc = zlib.crc32(bytes);
    const head = Buffer.alloc(30); head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(8, 8); head.writeUInt16LE(0x5981, 12); head.writeUInt32LE(crc, 14); head.writeUInt32LE(packed.length, 18); head.writeUInt32LE(bytes.length, 22); head.writeUInt16LE(label.length, 26);
    const row = Buffer.alloc(46); row.writeUInt32LE(0x02014b50, 0); row.writeUInt16LE(20, 4); head.copy(row, 6, 4, 30); row.writeUInt32LE(at, 42);
    parts.push(head, label, packed); index.push(row, label); at += 30 + label.length + packed.length;
  }
  const table = Buffer.concat(index); const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10); end.writeUInt32LE(table.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, table, end]);
}
const bundle = zip([...extra, ...files].map(([name, bytes]) => [`Longland sheets/${name}`, bytes]));
fs.writeFileSync(path.join(here, 'art', 'Longland-sheets.zip'), bundle);
console.log(`${plan.sheets.length} sheets (${plan.sheets.filter((s) => s.name === BACKGROUNDS[1]).length} of distant scenery), ${count} pieces; art/Longland-sheets.zip ${(bundle.length / 1024 / 1024).toFixed(1)} MB`);

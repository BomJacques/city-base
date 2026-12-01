// Makes art/longland-pieces.png: every drawn piece once, grouped, with its name and size in blocks. It is the checklist for
// the sprite sheet to come (not yet the sheet to paint on: that has fixed slots and key colours, and comes with it).
// Usage: node pieces.mjs <folder whose node_modules holds esbuild and playwright>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const nodeDir = process.argv[2] ?? here;
const need = createRequire(path.join(nodeDir, 'x.js'));
const esbuild = need('esbuild'); const { chromium } = need('playwright');

const entry = `
import { PIECES } from './core/pieces.js';
import { paintPiece } from './art/standin.js';
const GROUPS = [
  ['Windows and blank panels', /^(win|panel)-/],
  ['Ground floors', /^gnd-/],
  ['Parapets and roof tops', /^(top-|core-top)/],
  ['Balconies and wall details', /^(balc-|window-box|hood-canvas|aircon-|vent$|pipe)/],
  ['Between buildings: arcades, passages, skyways, side balconies, bridges, overhangs', /^(arcade-|tunnel-|sky-|side-|bridge-|over-)/],
  ['Round the buildings: trees, street things, roof life, lines and lamps', /^(wash-|lamp-|roof-(umbrella|chairs|plants)|garden-|aerial-|tree-|street-|ivy$)/],
  ['Walls, piers and courses', /^(wall-|pier-|fin-|joint-|party$|slab$|band$|hood$|canopy$|roof-rail$|edge-|under-floor)/],
  ['Awnings', /^(awning|post$|tie$)/],
  ['Scaffolding', /(-member$|-joint$|-foot$|^timber-cap|^plank$|^rail$|^ladder$|^cloth$)/],
  ['Street, sky and weather', /^(footpath|kerb|road|cloud|streaks|grime|patch|dust)/],
  ['Light after dark', /^(glow|beam$|moon$)/],
];
const SAMPLE = { brick: '#b4674c', flats: '#cf957b', office: '#9aa3a8', other: '#c3ad8a', awning: '#8a3d3c' };
const tintFor = (n) => /awning|hood-canvas/.test(n) ? SAMPLE.awning : /brick/.test(n) ? SAMPLE.brick : /flats|core-top/.test(n) ? SAMPLE.flats : /office|mast|fin|podium/.test(n) ? SAMPLE.office : SAMPLE.other;
function picture(name, unit) {
  const p = PIECES[name]; const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(p.w * unit)); c.height = Math.max(2, Math.round(p.h * unit));
  const o = c.getContext('2d'); o.scale(c.width / p.w, c.height / p.h); paintPiece(o, name);
  if (p.tint) {
    const shape = document.createElement('canvas'); shape.width = c.width; shape.height = c.height; shape.getContext('2d').drawImage(c, 0, 0);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'multiply'; o.fillStyle = tintFor(name); o.fillRect(0, 0, c.width, c.height); o.globalCompositeOperation = 'destination-in'; o.drawImage(shape, 0, 0);
  }
  return c;
}
const W = 2400; const U = 190; const GAP = 22; const names = Object.keys(PIECES).filter((n) => n !== 'white');
const left = new Set(names); const moving = names.filter((n) => PIECES[n].move && left.delete(n));
const groups = GROUPS.map(([title, test]) => [title, names.filter((n) => left.has(n) && test.test(n) && left.delete(n))]);
groups.push(['Moving things: people, wheels and lamps, birds, cranes and hoists (their own sheet)', moving]);
if (left.size) groups.push(['Other', [...left]]);
const places = []; let y = 90;
for (const [title, list] of groups) {
  places.push({ title: title + ' (' + list.length + ')', y }); y += 28;
  let x = GAP; let row = 0;
  for (const n of list) {
    const p = PIECES[n]; const w = Math.max(150, p.w * U * (p.scale ? 0.6 : 1)); const h = p.h * U * (p.scale ? 0.6 : 1);
    if (x + w + GAP > W) { x = GAP; y += row + 48; row = 0; }
    places.push({ n, x, y, w, h }); x += w + GAP; row = Math.max(row, h);
  }
  y += row + 80;
}
const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = y;
const g = sheet.getContext('2d'); g.fillStyle = '#f2efe8'; g.fillRect(0, 0, W, y);
g.fillStyle = '#1d1f27'; g.font = '600 38px "Segoe UI", sans-serif'; g.fillText('Longland St: ' + names.length + ' pieces', GAP, 54);
g.font = '18px "Segoe UI", sans-serif'; g.fillStyle = '#62636d'; g.fillText('Stand-in drawings. Sizes are in blocks (one window bay by one floor). A dot marks pieces the game colours.', 520, 50);
for (const q of places) {
  if (q.title) { g.fillStyle = '#1d1f27'; g.font = '600 25px "Segoe UI", sans-serif'; g.fillText(q.title, GAP, q.y); continue; }
  const p = PIECES[q.n]; const s = p.scale ? 0.6 : 1;
  const cw = p.w * U * s; const x = q.x + (q.w - cw) / 2;
  g.fillStyle = '#b4c9cb'; g.fillRect(x, q.y, cw, q.h);
  g.drawImage(picture(q.n, U * s * 2), x, q.y, cw, q.h);
  g.fillStyle = '#1d1f27'; g.font = '15px "Segoe UI", sans-serif'; g.textAlign = 'center';
  g.fillText((p.tint ? '\\u25cf ' : '') + q.n, q.x + q.w / 2, q.y + q.h + 19);
  g.fillStyle = '#7a7b86'; g.font = '13px "Segoe UI", sans-serif'; g.fillText(p.w + ' x ' + p.h, q.x + q.w / 2, q.y + q.h + 36); g.textAlign = 'left';
}
window.sheet = { url: sheet.toDataURL('image/png'), count: names.length, w: W, h: y };
`;
const js = (await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(here, 'src'), loader: 'js' }, bundle: true, format: 'iife', write: false, logLevel: 'warning' })).outputFiles[0].text;
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.setContent('<!doctype html><meta charset="utf-8"><body></body>');
await page.addScriptTag({ content: js });
const sheet = await page.evaluate(() => window.sheet);
await browser.close();
if (!sheet || errors.length) throw new Error(errors.join('\n') || 'no sheet was made');
fs.mkdirSync(path.join(here, 'art'), { recursive: true });
const out = path.join(here, 'art', 'longland-pieces.png');
fs.writeFileSync(out, Buffer.from(sheet.url.split(',')[1], 'base64'));
console.log(`art/longland-pieces.png: ${sheet.count} pieces, ${sheet.w} x ${sheet.h}`);

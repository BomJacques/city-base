// Longland St through the real page on an upright tablet: building by tap and drag, changing details, pinching, undo,
// the menu, saving, and that the picture is really drawn.
// Usage: node tests/ui.mjs <chromium|webkit> <folder whose node_modules holds playwright> [shotDir]
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [name, pwDir, shots] = process.argv.slice(2);
const pw = createRequire(path.join(pwDir, 'x.js'))('playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = pathToFileURL(path.join(root, 'LonglandSt.html')).href;
let fails = 0; let count = 0;
const check = (label, ok, detail = '') => { count++; if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`.slice(0, 260)); };

const browser = await pw[name].launch();
const errors = [];
const context = await browser.newContext({ viewport: { width: 810, height: 1080 }, deviceScaleFactor: 2, hasTouch: true });
const page = await context.newPage(); page.setDefaultTimeout(8000);
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url); await page.waitForFunction(() => window.__longland); await page.waitForTimeout(400);

const ev = (fn, arg) => page.evaluate(fn, arg);
const wait = (ms) => page.waitForTimeout(ms);
const q = (id) => page.locator(`[data-testid="${id}"]`);
const count_ = () => ev(() => window.__longland.count());
const cells = () => ev(() => window.__longland.data().cells);
const cam = () => ev(() => window.__longland.camera());
/** The middle of a block on the screen. */
const at = (x, y, dx = 0.5, dy = 0.5) => ev(([a, b]) => window.__longland.screenOf(a, b), [x + dx, y + dy]);
const tap = async (x, y, dx, dy) => { const p = await at(x, y, dx, dy); await page.touchscreen.tap(p.x, p.y); await wait(60); };
/** One finger drawn from block to block. */
const swipe = async (a, b, type = 'touch') => { const p = await at(...a); const r = await at(...b); await pointers([[1, type, p, r]]); };
/** Pointers moved together: [id, type, from, to][]; downs in order, then moves, then ups. */
const pointers = (list, steps = 12, gap = 0) => ev(async ([list, steps, gap]) => {
  const canvas = document.querySelector('[data-testid="view"]');
  const send = (type, id, kind, p) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 100 + id, pointerType: kind, clientX: p.x, clientY: p.y, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true, isPrimary: id === 1 }));
  const frame = () => new Promise((r) => setTimeout(r, 16));
  for (const [id, kind, from] of list) { send('pointerdown', id, kind, from); if (gap) await new Promise((r) => setTimeout(r, gap)); }
  for (let i = 1; i <= steps; i++) { for (const [id, kind, from, to] of list) send('pointermove', id, kind, { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps }); await frame(); }
  await new Promise((r) => setTimeout(r, 120));
  for (const [id, kind, , to] of list) send('pointerup', id, kind, to);
}, [list, steps, gap]);
const colours = async () => {
  const png = await page.locator('[data-testid="view"]').screenshot();
  return ev(async (src) => { const img = new Image(); img.src = src; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const d = c.getContext('2d'); d.drawImage(img, 0, 0); const px = d.getImageData(0, 0, c.width, c.height).data; const seen = new Set(); for (let i = 0; i < px.length; i += 4 * 53) seen.add(`${px[i] >> 3},${px[i + 1] >> 3},${px[i + 2] >> 3}`); return seen.size; }, `data:image/png;base64,${png.toString('base64')}`);
};
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, `ls-${n}-${name}.png`) }); };

const stats = await ev(() => window.__longland.stats());
check('it opens on an empty street, drawn by the graphics chip', (await count_()) === 0 && stats.error === 0 && stats.res >= 256 && (await q('hint').isVisible()) && (await colours()) > 20, stats);
const m = Math.round((await cam()).x);

// ---------- building ----------
await tap(m, 0); await wait(100);
check('a tap lays one block, and the hint goes', (await count_()) === 1 && (await cells())[0].style === 'brick' && !(await q('hint').isVisible()));
await swipe([m - 3, 1], [m - 1, 1]); check('one finger drawn along lays a row', (await count_()) === 4, await count_());
await q('undo').click(); check('undo takes the whole stroke back', (await count_()) === 1);
await q('redo').click(); check('redo lays it again', (await count_()) === 4);
await swipe([m - 3, 0], [m - 1, 0]); await q('style-flats').click(); await swipe([m + 2, 3], [m + 3, 3]);
const under_ = await ev(() => window.__longland.held());
check('blocks in mid-air are held up by building', under_.length === 1 && under_[0].treatment === 'mixed' && (await ev(() => window.__longland.supports())).length === 0, under_);
await wait(250); await shot('going-up');
await wait(2200);
check('building settles, and the loop rests', !(await ev(() => window.__longland.busy())));
const frames = async () => (await ev(() => window.__longland.stats())).frames;
const life = await ev(() => window.__longland.motion()); const f0 = await frames(); await wait(2000); const f1 = await frames(); const life2 = await ev(() => window.__longland.motion());
check('the street has a life of its own: traffic and birds, moving', life.pace === 'steady' && f1 - f0 > 20 && f1 - f0 < 90 && life.vehicles.length > 3 && life.birds.length > 0 && life2.vehicles.some((v) => life.vehicles.some((u) => u.id === v.id && Math.abs(u.x - v.x) > 0.5)), { framesInTwoSeconds: f1 - f0, vehicles: life2.vehicles.length, birds: life2.birds.length });
await q('menu').click(); await q('pace-still').click(); await q('menu').click(); await wait(400);
const held_ = await ev(() => window.__longland.motion()); const still = await frames(); await wait(2500);
check('held still, nothing moves and nothing is redrawn', (await frames()) - still <= 1 && JSON.stringify((await ev(() => window.__longland.motion())).vehicles) === JSON.stringify(held_.vehicles));
await q('menu').click(); await q('pace-steady').click(); await q('menu').click();
await q('style-office').click(); await tap(m - 1, 4); await tap(m, 4);
await shot('built');

// ---------- details ----------
const spot = () => ev((x) => window.__longland.spot(x, 3), m + 2);
const before = await spot(); const n0 = await count_();
await tap(m + 2, 3, 0.5, 0.6); const after = await spot();
check('tapping a window changes it and says what it is now', after.window !== before.window && (await count_()) === n0 && (await q('toast').isVisible()), `${before.window} to ${after.window}: ${await q('toast').textContent()}`);
await tap(m + 2, 3, 0.66, 0.16); check('tapping below the window changes the air-conditioner spot', (await spot()).extra !== after.extra, (await spot()).extra);
const pipeAt = (await spot()).pipeX - (m + 2) + 0.045; const had = (await spot()).pipe;
await tap(m + 2, 3, pipeAt, 0.6); check('tapping the side takes the downpipe off or puts one on', (await spot()).pipe !== had);
await q('undo').click(); check('a detail can be undone', (await spot()).pipe === had);

// ---------- changing a whole section ----------
await q('tool-change').click();
const sec = () => ev((x) => window.__longland.section(x, 1), m - 2);
const s0 = await sec(); const n3 = await count_();
await tap(m - 2, 1); const s1 = await sec();
check('with Change, a tap moves the whole section to its next facade', s1.design !== s0.design && (await count_()) === n3 && /Facade/.test(await q('toast').textContent()), await q('toast').textContent());
for (const [kind, field] of [['windows', 'windows'], ['top', 'top'], ['balcony', 'balcony'], ['ground', 'ground'], ['colour', 'colour']]) {
  await q(`kind-${kind}`).click(); const a = await sec(); await tap(m - 2, 1); const b = await sec();
  check(`and its ${kind}`, a[field] !== b[field], `${a[field]} to ${b[field]}: ${await q('toast').textContent()}`);
}
await q('undo').click(); await q('kind-facade').click();
let c2 = await cam(); const view2 = await q('view').boundingBox(); await pointers([[1, 'touch', { x: view2.x + 500, y: view2.y + 200 }, { x: view2.x + 380, y: view2.y + 200 }]]); await wait(700);
check('a drag with Change only looks around', (await cam()).x > c2.x + 0.5 && (await count_()) === n3);
await pointers([[1, 'touch', { x: view2.x + 380, y: view2.y + 200 }, { x: view2.x + 500, y: view2.y + 200 }]]); await wait(700);
await q('tool-build').click();

// ---------- moving and zooming ----------
const view = await q('view').boundingBox(); const mid = { x: view.x + view.width / 2, y: view.y + view.height / 2 };
let c0 = await cam(); const n1 = await count_();
await pointers([[1, 'touch', { x: mid.x - 60, y: mid.y }, { x: mid.x - 180, y: mid.y }], [2, 'touch', { x: mid.x + 60, y: mid.y }, { x: mid.x + 180, y: mid.y }]], 14, 40);
let c1 = await cam();
check('two fingers apart zoom in, and leave no block behind', c1.zoom > c0.zoom * 1.8 && (await count_()) === n1, { from: c0.zoom, to: c1.zoom });
await pointers([[1, 'touch', { x: mid.x - 150, y: mid.y }, { x: mid.x - 50, y: mid.y }], [2, 'touch', { x: mid.x + 50, y: mid.y }, { x: mid.x + 150, y: mid.y }]]);
check('two fingers together move the view', (await cam()).x < c1.x - 0.2 && (await count_()) === n1);
await q('tool-move').click(); c0 = await cam(); await pointers([[1, 'touch', mid, { x: mid.x - 150, y: mid.y }]]); await wait(900);
check('with Move chosen, one finger moves the view and builds nothing', (await cam()).x > c0.x + 0.5 && (await count_()) === n1 && !(await q('style-brick').isVisible()));
await q('zoom-fit').click(); await wait(600);
const inView = async () => { for (const c of await cells()) { const p = await at(c.x, c.y); if (p.x < view.x || p.x > view.x + view.width || p.y < view.y || p.y > view.y + view.height) return false; } return true; };
check('Show everything brings all the blocks into view', await inView());
c0 = await cam(); await q('zoom-in').click(); await wait(500); const street = (await at(m, 0, 0, 0)).y;
check('zoom in keeps the street on screen', (await cam()).zoom > c0.zoom * 1.3 && street > view.y && street <= view.y + view.height, street);
await q('zoom-out').click(); await wait(500); await q('zoom-fit').click(); await wait(600);

// ---------- erasing ----------
await q('tool-erase').click(); await tap(m, 4); check('erase takes one block', (await count_()) === n1 - 1);
await swipe([m - 3, 1], [m - 1, 1]); check('erase drawn along takes a row', (await count_()) === n1 - 4);
await q('undo').click(); await q('undo').click(); check('both come back', (await count_()) === n1);

// ---------- Pencil ----------
await q('tool-build').click(); const n2 = await count_(); await swipe([m - 3, 3], [m - 2, 3], 'pen');
check('a Pencil stroke builds, and from then on fingers move the view', (await count_()) === n2 + 2 && (await ev(() => window.__longland.ui().fingerMoves)));
c0 = await cam(); await pointers([[1, 'touch', mid, { x: mid.x + 120, y: mid.y }]]); await wait(900);
check('a finger then moves instead of building', (await count_()) === n2 + 2 && (await cam()).x < c0.x - 0.4);
await q('menu').click(); await q('finger-build').click();
check('the menu gives fingers back to building', !(await ev(() => window.__longland.ui().fingerMoves)));

// ---------- menu ----------
// (the scaffolding itself, which the menu can still ask for)
await q('fill-none').click(); await q('support-timber').click(); check('scaffolding can be all timber', (await ev(() => window.__longland.supports())).every((s) => s.material === 'timber'));
await q('support-auto').click(); await q('example').click(); await wait(3200); await q('zoom-fit').click(); await wait(600);
const kinds = new Set((await ev(() => window.__longland.supports())).map((s) => s.kind));
check('the example street goes in, with overhangs, bridges and legs', (await count_()) > n2 + 80 && kinds.has('strut') && kinds.has('bridge') && kinds.has('legs'), [...kinds]);
await shot('example');

const shut = async () => { if (await q('menu-panel').isVisible()) await q('menu').click(); };
const menu = async (item) => { if (!(await q('menu-panel').isVisible())) await q('menu').click(); await q(item).click(); };
await menu('fill-all'); await shut();
// ---------- between buildings ----------
await q('zoom-fit').click(); await wait(600);
const kindsOfLink = new Set((await ev(() => window.__longland.links())).map((l) => l.type));
check('arcades and walkways appear between the buildings', kindsOfLink.has('arcade'), [...kindsOfLink]);
const between = async () => (await ev(() => window.__longland.links())).filter((l) => ['arcade', 'tunnel', 'sky', 'side'].includes(l.type));
await q('tool-change').click();
const lane = (await ev(() => window.__longland.links())).find((l) => l.type === 'arcade');
await tap(lane.x0, 0); const turned = (await ev(() => window.__longland.links())).find((l) => l.id === lane.id);
check('tapping an arcade with Change makes it another kind', turned && turned.choice !== lane.choice, `${lane.choice} to ${turned?.choice}`);
await shot('change');
await menu('connect-off'); check('the menu can leave the gaps empty', (await between()).length === 0);
await menu('connect-on'); check('and bring them back, as they were', (await ev(() => window.__longland.links())).find((l) => l.id === lane.id)?.choice === turned.choice);
await shut(); await q('tool-build').click();

// ---------- things that come and go ----------
await menu('clear'); await q('clear').click(); await shut(); await q('zoom-fit').click(); await wait(900);
await q('style-flats').click(); const mm = Math.round((await cam()).x);
const have = async () => new Set((await ev(() => window.__longland.links())).map((l) => l.type));
await tap(mm - 2, 0); await wait(1900);
const alone = await have();
check('one house on an open street brings things beside it', alone.has('street') || alone.has('tree'), [...alone]);
await tap(mm + 1, 0); await wait(60);
const during = await ev(() => window.__longland.popping()); await wait(1900);
const neighbours = await have();
check('a second house close by turns the open ground into an arcade, popping things out and in', neighbours.has('arcade') && during.out + during.in > 0, { during, now: [...neighbours] });
check('and the popping finishes', await ev(() => { const p = window.__longland.popping(); return p.in === 0 && p.out === 0; }));
await menu('things-off'); await wait(400);
check('the menu can turn the little things off', [...(await have())].every((t) => ['arcade', 'tunnel', 'sky', 'side'].includes(t)), [...(await have())]);
await menu('things-on'); await wait(400);
await menu('example'); await wait(3200);

await shut(); await q('style-office').click();

// ---------- saving ----------
const saved = await ev(() => window.__longland.data()); const view1 = await cam(); await wait(500);
await page.reload(); await page.waitForFunction(() => window.__longland); await wait(600);
const again = await ev(() => window.__longland.data());
check('the city, the view and the choices come back after closing', JSON.stringify(again) === JSON.stringify(saved) && Math.abs((await cam()).zoom - view1.zoom) < 0.01 && (await ev(() => window.__longland.ui().style)) === 'office', { blocks: again.cells.length });
await q('menu').click(); await q('clear').click(); const asked = await q('clear').textContent(); const held = await count_(); await q('clear').click();
check('Start again asks first, then clears', /again/i.test(asked) && held > 0 && (await count_()) === 0, asked);
await q('undo').click(); check('and Undo brings it all back', (await count_()) === saved.cells.length);

// ---------- unreadable saves ----------
// (spoilt just before the page's own code runs, once)
await page.addInitScript(() => { if (sessionStorage.getItem('spoil')) { sessionStorage.removeItem('spoil'); localStorage.setItem('longlandst.v1', '{broken'); } });
await ev(() => sessionStorage.setItem('spoil', '1'));
await page.reload(); await page.waitForFunction(() => window.__longland); await wait(400);
check('a save that cannot be read is kept aside, not written over', (await count_()) === 0 && (await ev(() => localStorage.getItem('longlandst.v1.unread'))) === '{broken');

// ---------- a big city ----------
await q('menu').click(); await q('show-speed').check(); await q('big').click(); await wait(4500); await q('zoom-fit').click(); await wait(2500);
const big = await ev(() => window.__longland.stats()); const speed = await q('speed').textContent();
check('a big city of well over a thousand blocks draws without error', (await count_()) > 1400 && big.error === 0 && big.drawn > 3000, speed);
await shot('big');
await q('show-speed').uncheck().catch(async () => { await q('menu').click(); await q('show-speed').uncheck(); });

// ---------- sizes ----------
for (const [w, h, label] of [[390, 844, 'a phone'], [1180, 820, 'a sideways tablet']]) {
  await page.setViewportSize({ width: w, height: h }); await wait(500);
  const fit = await ev(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { over: document.documentElement.scrollWidth > innerWidth, dock: r('.dock').bottom <= innerHeight + 1, stage: r('.stage').height, small: [...document.querySelectorAll('.bar button, .dock button, .zoom button')].filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect()).filter((b) => b.width < 43.5 || b.height < 43.5).length }; });
  check(`it fits ${label}, with controls large enough for a finger`, !fit.over && fit.dock && fit.stage > h * 0.55 && fit.small === 0, fit);
  await shot(w < 500 ? 'phone' : 'wide');
}

check('no errors anywhere', errors.length === 0, errors.slice(0, 3));
console.log(`${count - fails} of ${count} checks passed (${name})`);
await browser.close();
process.exit(fails ? 1 : 0);

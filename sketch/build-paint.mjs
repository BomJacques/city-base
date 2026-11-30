// Builds PaintTest.html beside the app: a throwaway test of painting buildings, in one offline file.
// Usage: node sketch/build-paint.mjs <folder whose node_modules holds esbuild>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const esbuild = createRequire(path.join(process.argv[2] ?? here, 'x.js'))('esbuild');
const js = (await esbuild.build({ entryPoints: [path.join(here, 'paint.js')], bundle: true, format: 'esm', target: 'es2022', minify: true, write: false, logLevel: 'warning' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Paint test</title>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<style>
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; overflow: hidden; background: #f6f4f0; color: #1d1f27; font: 14px/1.35 -apple-system, "Segoe UI", Roboto, system-ui, sans-serif; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
body { position: fixed; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
header, footer { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; padding: 6px 8px; }
footer { justify-content: space-between; }
h1 { flex: 1; margin: 0 0 0 6px; font-size: 15px; }
button { min-height: 44px; min-width: 44px; padding: 0 12px; font: inherit; color: inherit; background: #fff; border: 1px solid #d9d5cd; border-radius: 8px; touch-action: manipulation; }
button[aria-pressed="true"] { background: #e3ebfb; border-color: #2b5fc4; color: #2b5fc4; font-weight: 600; }
button[data-colour] { width: 44px; padding: 0; border-radius: 22px; border: 3px solid #fff; box-shadow: 0 0 0 1px #d9d5cd; }
button[data-colour][aria-pressed="true"] { box-shadow: 0 0 0 3px #2b5fc4; }
main { position: relative; min-height: 0; }
canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
.hint { position: absolute; left: 50%; top: 24%; transform: translateX(-50%); width: max-content; max-width: calc(100% - 32px); margin: 0; padding: 12px 18px; text-align: center; background: rgba(250, 244, 228, .92); border-radius: 8px; pointer-events: none; font-size: 15px; }
.group { display: flex; gap: 4px; }
footer button { padding: 0 9px; }
</style>
</head>
<body>
<header><h1>Paint test</h1><button id="erase">Erase</button><button id="undo">Undo</button><button id="clear">Clear</button></header>
<main><canvas></canvas><p class="hint">Paint a building and watch it take shape.<br>Draw a loop to fill it: try a circle.<br>Erase to carve arches. Tap a building to change it.</p></main>
<footer>
<div class="group">${['Timber', 'Brick', 'Render', 'Glass'].map((n, i) => `<button data-style="${i}">${n}</button>`).join('')}</div>
<div class="group">${[0, 1, 2, 3].map((i) => `<button data-colour="${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>
<div class="group"><button data-brush="round">Round</button><button data-brush="square">Square</button></div>
<div class="group"><button data-size="0.45">S</button><button data-size="0.75">M</button><button data-size="1.2">L</button></div>
</footer>
<script type="module">${js}</script>
</body>
</html>
`;
const out = path.join(here, '..', 'PaintTest.html');
fs.writeFileSync(out, html);
console.log(`PaintTest.html ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);

// Builds DrawingTest.html beside the app: a throwaway test of drawing buildings, in one offline file.
// Usage: node sketch/build.mjs <folder whose node_modules holds esbuild>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const esbuild = createRequire(path.join(process.argv[2] ?? here, 'x.js'))('esbuild');
const js = (await esbuild.build({ entryPoints: [path.join(here, 'sketch.js')], bundle: true, format: 'esm', target: 'es2022', minify: true, write: false, logLevel: 'warning' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Drawing test</title>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<style>
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; overflow: hidden; background: #f6f4f0; color: #1d1f27; font: 14px/1.35 -apple-system, "Segoe UI", Roboto, system-ui, sans-serif; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
body { position: fixed; inset: 0; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
header, footer { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 6px 8px; }
h1 { flex: 1; margin: 0 0 0 6px; font-size: 15px; }
button { min-height: 44px; padding: 0 14px; font: inherit; color: inherit; background: #fff; border: 1px solid #d9d5cd; border-radius: 8px; touch-action: manipulation; }
button[aria-pressed="true"] { background: #e3ebfb; border-color: #2b5fc4; color: #2b5fc4; font-weight: 600; }
main { position: relative; min-height: 0; }
canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
.hint { position: absolute; left: 50%; top: 26%; transform: translateX(-50%); width: max-content; max-width: calc(100% - 32px); margin: 0; padding: 12px 18px; text-align: center; background: rgba(250, 244, 228, .92); border-radius: 8px; pointer-events: none; font-size: 15px; }
.group { display: flex; gap: 4px; }
.group + .group { margin-left: auto; }
</style>
</head>
<body>
<header><h1>Drawing test</h1><button id="undo">Undo</button><button id="clear">Clear</button></header>
<main><canvas></canvas><p class="hint">Draw a roofline: start at the street, go up, across and down.<br>Or draw a closed shape in the air.<br>Domes, arches and slopes are welcome. Tap a building to change it.</p></main>
<footer>
<div class="group"><button data-style="brick">Brick</button><button data-style="flats">Flats</button><button data-style="office">Office</button></div>
<div class="group"><button data-tidy="loose">Loose</button><button data-tidy="tidy">Tidy</button><button data-tidy="crisp">Crisp</button></div>
</footer>
<script type="module">${js}</script>
</body>
</html>
`;
const out = path.join(here, '..', 'DrawingTest.html');
fs.writeFileSync(out, html);
console.log(`DrawingTest.html ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);

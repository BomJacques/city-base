// Builds LonglandSt.html, the whole app in one file with no server and no network.
// Usage: node build.mjs [folder whose node_modules holds esbuild]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const nodeDir = process.argv[2] ?? process.env.ESBUILD_DIR ?? here;
const esbuild = createRequire(path.join(nodeDir, 'x.js'))('esbuild');

const js = (await esbuild.build({
  entryPoints: [path.join(here, 'src/app.js')], bundle: true, format: 'esm', target: 'es2022', minify: true, write: false, logLevel: 'warning',
})).outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const css = fs.readFileSync(path.join(here, 'src/app.css'), 'utf8');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Longland St</title>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="description" content="A cozy side-view city builder. Runs on this device, with no network.">
<meta name="robots" content="noindex, nofollow">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#f6f4f0">
<style>
${css}
</style>
</head>
<body>
<div id="app"></div>
<noscript>Longland St needs JavaScript. It runs entirely on this device.</noscript>
<script type="module">${js}</script>
</body>
</html>
`;
const out = path.join(here, 'LonglandSt.html');
fs.writeFileSync(out, html);
console.log(`LonglandSt.html ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);

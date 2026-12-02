// Packages the built LonglandSt.html as a static site: site/ is the folder to publish (GitHub Pages, or any static host).
// It adds an installable manifest, an offline cache and icons. All paths are relative, so it works at the root of a domain
// or under /repo-name/. Static hosts like GitHub Pages cannot set headers, so the security policy goes in the page itself.
// Usage: node package.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'site');
const src = fs.readFileSync(path.join(here, 'LonglandSt.html'), 'utf8');
const ICONS = ['icon-180.png', 'icon-192.png', 'icon-512.png'];

fs.rmSync(out, { recursive: true, force: true });
const SONGS = path.join(here, 'music');
fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
for (const f of ICONS) fs.copyFileSync(path.join(here, 'icons', f), path.join(out, 'icons', f));
if (fs.existsSync(SONGS)) fs.cpSync(SONGS, path.join(out, 'music'), { recursive: true });

// Inline script and style are needed because the app is one file; nothing is loaded from elsewhere and nothing leaves
// the device. (frame-ancestors cannot be set from a page, so it is left out.)
const csp = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  "media-src 'self' blob:", "connect-src 'self' blob: data:", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'none'",
].join('; ');

const head = (html, after, added) => { if (!html.includes(after)) throw new Error(`The page head has changed: ${after} is missing.`); return html.replace(after, () => `${after}\n${added}`); };
let html = head(src, '<meta charset="utf-8">', `<meta http-equiv="Content-Security-Policy" content="${csp}">\n<meta name="referrer" content="no-referrer">`);
html = head(html, '<meta name="theme-color" content="#f6f4f0">', [
  '<link rel="manifest" href="manifest.webmanifest">', '<link rel="icon" href="icons/icon-192.png">', '<link rel="apple-touch-icon" href="icons/icon-180.png">',
  '<meta name="apple-mobile-web-app-title" content="Longland St">', '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
].join('\n'));
// (the last closing tag: the program itself may mention one)
const end = html.lastIndexOf('</body>');
html = `${html.slice(0, end)}<script>
// Offline cache, only where the browser allows it (HTTPS, or localhost). Without it the app still runs.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // A page left open (or brought back from the home screen) asks for a newer version, and moves to it by itself. The
  // city is saved as the page is left, so nothing is lost. (Not on the very first visit, when there is no old copy.)
  var had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (had) location.reload(); had = true; });
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      document.addEventListener('visibilitychange', function () { if (!document.hidden) reg.update().catch(function () {}); });
    }).catch(function () {});
  });
}
</script>
${html.slice(end)}`;
fs.writeFileSync(path.join(out, 'index.html'), html);

const hash = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12);
fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({
  name: 'Longland St', short_name: 'Longland St', description: 'A cozy side-view city builder: a Brisbane-style street of the 1990s. Runs on this device.',
  start_url: './', scope: './', display: 'standalone', background_color: '#f6f4f0', theme_color: '#f6f4f0', orientation: 'any',
  icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }],
}, null, 2));

fs.writeFileSync(path.join(out, 'sw.js'), `// Longland St offline cache. The version changes whenever the page changes, so an update replaces the old copy.
const VERSION = 'longlandst-${hash}';
const FILES = ['./', 'index.html', 'manifest.webmanifest', ${ICONS.map((f) => `'icons/${f}'`).join(', ')}];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('longlandst-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // The songs are left to the browser: they are long and played in pieces (range requests), which a cache of whole files cannot answer.
  if (/\\.mp3$/i.test(new URL(req.url).pathname)) return;
  // The page itself: network first (checked with the server, not the browser's ten minute cache), so an update shows on the first open. The cache is for when there is no connection.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('index.html', copy)); } return res; }).catch(() => caches.match('index.html')));
    return;
  }
  // Everything else: cache first, so it opens with no network; fall back to the network and keep what it returns.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match('index.html'))));
});
`);

fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
fs.writeFileSync(path.join(out, '.nojekyll'), ''); // GitHub Pages: serve the files as they are
fs.writeFileSync(path.join(out, '404.html'), '<!doctype html><meta charset="utf-8"><title>Not found</title><meta http-equiv="refresh" content="0; url=./"><p>That page is not here. <a href="./">Open Longland St</a>.</p>\n');
console.log(`site/ written (offline cache version longlandst-${hash})`);
for (const f of fs.readdirSync(out, { recursive: true })) console.log(f);

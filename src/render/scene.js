// Draws one frame: sky and street, then each layer from the back: its hillside, the supports that stay, the buildings,
// anything still going up.
import { PIECES } from '../core/pieces.js';
import { WIDTH } from '../core/city.js';
import { reveal, siteParts, siteState, supportGrow, popIn, popOut, wrapState } from '../core/sequence.js';
import { unit } from '../core/random.js';
import { RISE, SCALE, HAZE, GHOST, layerCamera } from '../core/layers.js';
import { SKY_AT, daylight, MORNING } from '../core/daylight.js';
import { rgb } from './gl.js';
import { planesAt } from '../core/planes.js';
import { sunAt, moonAt, sunWarmth } from '../core/sky.js';
import { STAR_COUNT, starAt, meteorAt, satelliteAt } from '../core/stars.js';
import { horizon } from '../core/distance.js';

const MOONLIGHT = { r: 226, g: 232, b: 255 };
const MOON_LOW = { r: 255, g: 214, b: 170 }; const SUN_LOW = { r: 255, g: 142, b: 62 }; const SUN_HIGH = { r: 255, g: 244, b: 208 };
const METEOR_LIGHT = { r: 255, g: 246, b: 226 }; const SATELLITE_LIGHT = { r: 235, g: 244, b: 255 };
const SUNSET = { r: 255, g: 122, b: 56 }; const AFTERGLOW = { r: 255, g: 84, b: 140 };
const between = (a, b, k) => ({ r: a.r + (b.r - a.r) * k, g: a.g + (b.g - a.g) * k, b: a.b + (b.b - a.b) * k });
const PORT = { r: 255, g: 62, b: 48 }; const STARBOARD = { r: 70, g: 255, b: 120 };
const TREES = ['tree-jacaranda', 'tree-frangipani', 'tree-jacaranda', 'tree-palm'];
const RANK = { upright: 0, brace: 1, beam: 2, ladder: 4, plank: 5, rail: 6, foot: 7, cap: 7, joint: 8, cloth: 9 };

export function drawScene(r, scene, now) {
  const { cam, view } = scene;
  // each layer is seen from its own place and at its own size: eye, z, and what of it is on screen
  let eye; let z; let left; let right; let bottom; let top;
  const from_ = (at) => { eye = at; z = at.zoom; left = at.x - view.w / 2 / z - 1; right = at.x + view.w / 2 / z + 1; bottom = at.y - view.h / 2 / z - 1.2; top = at.y + view.h / 2 / z + 1.2; };
  from_(cam);
  const X = (x) => view.w / 2 + (x - eye.x) * z;
  const Y = (y) => view.h / 2 - (y - eye.y) * z;
  const seen = (x, y, w = 1, h = 1) => x < right && x + w > left && y < top && y + h > bottom;
  const places = r.places;

  /** A piece with its bottom left at (x, y). part: how much of its height to show, from the bottom (repeating pieces only).
   *  Only the part of a piece that has anything in it is drawn. */
  function sprite(name, x, y, w = PIECES[name].w, h = PIECES[name].h, tint, alpha = 1, part = 1, flip = false, mess = 0) {
    // (a whole house and its like is a picture of its own)
    if (PIECES[name].own) { scene.pictures.draw(r, name, X(x), Y(y + h), w * z, h * z, z * r.ratio, tint, alpha, flip, PIECES[name].wide ? w : null, mess); return; }
    const p = places[name];
    const x0 = X(x + w * (flip ? 1 - p.r : p.l)); const x1 = X(x + w * (flip ? 1 - p.l : p.r));
    const y0 = Y(y + h * (part < 1 ? part : 1 - p.t)); const y1 = Y(y + h * (part < 1 ? 0 : 1 - p.b));
    r.quad(x0, y0, x1, y0, x1, y1, x0, y1, flip ? p.u1 : p.u0, part < 1 ? p.v1 - (p.v1 - p.v0) * part : p.v0, flip ? p.u0 : p.u1, p.v1, tint, alpha);
  }
  /** A length of a repeating piece from a to b, as thick as the piece (or as given). */
  function strip(name, ax, ay, bx, by, alpha = 1, thick = PIECES[name].h) {
    const p = places[name]; const step = PIECES[name].w; const len = Math.hypot(bx - ax, by - ay); if (len < 0.01) return;
    const dx = (bx - ax) / len; const dy = (by - ay) / len; const nx = -dy * thick / 2; const ny = dx * thick / 2;
    for (let s = 0; s < len - 0.001; s += step) {
      const e = Math.min(len, s + step); const px = ax + dx * s; const py = ay + dy * s; const qx = ax + dx * e; const qy = ay + dy * e;
      r.quad(X(px + nx), Y(py + ny), X(qx + nx), Y(qy + ny), X(qx - nx), Y(qy - ny), X(px - nx), Y(py - ny), p.u0, p.v0, p.u0 + (p.u1 - p.u0) * ((e - s) / step), p.v1, undefined, alpha);
    }
  }
  /** A piece repeated upwards (ladders). */
  function stack(name, x, y0, y1, alpha = 1) {
    const { w, h } = PIECES[name];
    for (let y = y0; y < y1 - 0.001; y += h) sprite(name, x - w / 2, y, w, h, undefined, alpha, Math.min(1, (y1 - y) / h));
  }
  /** A new house or small building under wraps: poles along its front, covers rising to its eaves. */
  function wrappedLot(at, s, member, thick) {
    const x0 = at.x + 0.08; const x1 = at.x + at.w - 0.08; const high = at.h * 0.92;
    const u = unit('wraplot', at.x); const tint = u < 0.6 ? undefined : u < 0.82 ? { r: 120, g: 165, b: 255 } : { r: 255, g: 150, b: 90 };
    if (s.cover > 0.01) { panel('cloth', x0, at.y, x1, at.y + s.cover * high * 0.9, 0.84, tint); strip('plank', x0, at.y + s.cover * high * 0.9, x1, at.y + s.cover * high * 0.9, 0.5, 0.035); }
    if (s.up <= 0.01) return;
    const poles = Math.max(2, Math.round((x1 - x0) / 1.1) + 1);
    for (let i = 0; i < poles; i++) { const x = x0 + ((x1 - x0) * i) / (poles - 1); strip(member, x, at.y, x, at.y + high * s.up, 0.95, thick); }
    const end = x0 + (x1 - x0) * s.up;
    strip('plank', x0 - 0.04, at.y + 0.03, end, at.y + 0.03, 0.95);
    if (s.up > 0.55) { strip('plank', x0 - 0.04, at.y + high * 0.52, x1 + 0.04, at.y + high * 0.52, 0.95); strip(member, x0, at.y + 0.04, x0 + (x1 - x0) / (poles - 1), at.y + high * 0.5, 0.8, thick * 0.55); }
    if (s.up > 0.9) strip('rail', x0, at.y + high, x1, at.y + high, 0.8, 0.07);
  }
  /** Scaffold and covers round whatever on this row is still being worked on. */
  function wrapped(n) {
    if (!scene.works?.size) return;
    const member = `${scene.siteMaterial}-member`; const thick = PIECES[member].h * 0.8;
    for (const [cell, q] of scene.works) {
      if (q.lot !== undefined) {
        const at = scene.lotXY(q.lot); if (!at || at.layer !== n || !seen(at.x, at.y, at.w, at.h)) continue;
        const s = wrapState(q.born, q.last, now); if (s) wrappedLot(at, s, member, thick);
        continue;
      }
      const at = scene.cellXY(cell); if (!at || at.layer !== n || !seen(at.x - 0.2, at.y, 1.4, 1.4)) continue;
      const s = wrapState(q.born, q.last, now); if (!s) continue;
      const { x, y } = at;
      // green mesh for the most part, a blue or an orange tarp here and there, and now and then a bay left open
      const u = unit('wrap', x, y); const tint = u < 0.62 ? undefined : u < 0.8 ? { r: 120, g: 165, b: 255 } : u < 0.9 ? { r: 255, g: 150, b: 90 } : null;
      if (tint !== null && s.cover > 0.01) {
        panel('cloth', x + 0.02, y, x + 0.98, y + s.cover * 0.98, 0.86, tint);
        // (its loose top edge)
        strip('plank', x + 0.02, y + s.cover * 0.98, x + 0.98, y + s.cover * 0.98, 0.5, 0.035);
      }
      if (s.up <= 0.01) continue;
      for (const side of [0.03, 0.97]) strip(member, x + side, y, x + side, y + 1.1 * s.up, 0.95, thick);
      strip('plank', x - 0.04, y + 0.03, x + 0.04 + 1.0 * s.up, y + 0.03, 0.95);
      if (s.up > 0.55) { strip(member, x, y + 0.52, x + 1, y + 0.52, 0.9, thick * 0.8); strip(member, x + 0.03, y + 0.04, x + 0.97, y + 0.52, 0.8, thick * 0.55); }
      if (s.up > 0.9 && !scene.works.has(scene.above?.(cell))) { strip('plank', x - 0.04, y + 1.05, x + 1.04, y + 1.05, 0.95); strip('rail', x, y + 1.28, x + 1, y + 1.28, 0.8, 0.07); }
    }
  }

  /** A repeating panel over a rectangle. */
  function panel(name, x0, y0, x1, y1, alpha, tint = undefined) {
    const p = places[name]; const { w, h } = PIECES[name];
    for (let x = x0; x < x1 - 0.001; x += w) for (let y = y1; y > y0 + 0.001; y -= h) {
      const wide = Math.min(w, x1 - x); const tall = Math.min(h, y - y0);
      r.quad(X(x), Y(y), X(x + wide), Y(y), X(x + wide), Y(y - tall), X(x), Y(y - tall), p.u0, p.v0, p.u0 + (p.u1 - p.u0) * (wide / w), p.v0 + (p.v1 - p.v0) * (tall / h), tint, alpha);
    }
  }
  const solid = (x, y, w, h, colour, alpha) => r.fade(X(x), Y(y + h), w * z, h * z, rgb(colour), rgb(colour), alpha);

  // ---- sky, coloured for the hour (and so not dimmed by it) ----
  const day = scene.day ?? daylight(MORNING); const SKY = SKY_AT.map((high, i) => [high, day.sky[i]]);
  // the camera's blur: the sky, the distance and the rows behind the one being worked on go off screen first
  const blur = scene.blur ?? { back: 0, far: 0 }; let softening = blur.far > 0 || (blur.back > 0 && scene.far > scene.active);
  if (softening) r.softStart(0.5);
  r.light();
  const [ceiling, deepest] = SKY.at(-1);
  if (top > ceiling) r.fade(0, 0, view.w, Y(ceiling) + 0.5, rgb(deepest), rgb(deepest));
  for (let i = 0; i + 1 < SKY.length; i++) {
    const [low, a] = SKY[i]; const [high, b] = SKY[i + 1];
    if (high < bottom || low > top) continue;
    r.fade(0, Y(high), view.w, (high - low) * z + 0.5, rgb(b), rgb(a));
  }
  // stars, drifting slowly across (and hardly shifting as you move along the street)
  if (day.stars > 0.01) {
    const p = places.glow; const wide = view.w * 1.3; const flown = scene.flown ?? 0;
    for (let i = 0; i < STAR_COUNT; i++) {
      const star = starAt(i, scene.hour ?? MORNING, flown);
      const sx = ((((star.x * view.w - cam.x * 1.6 + view.w * 0.15) % wide) + wide) % wide) - view.w * 0.15; const sy = star.y * view.h;
      const size = 1.4 + star.size ** 3 * 4; r.glow(sx - size, sy - size, sx + size, sy + size, p.u0, p.v0, p.u1, p.v1, MOONLIGHT, day.stars * (0.35 + star.bright * 0.65));
    }
    const dot = (x, y, size, colour, strength) => r.glow(x - size, y - size, x + size, y + size, p.u0, p.v0, p.u1, p.v1, colour, strength);
    const sat = day.stars > 0.35 ? satelliteAt(flown) : null;
    if (sat) { dot(sat.x * view.w, sat.y * view.h, 7, SATELLITE_LIGHT, day.stars * sat.strength * 0.65); dot(sat.x * view.w, sat.y * view.h, 3, SATELLITE_LIGHT, Math.min(1, day.stars * sat.strength * 1.25)); }
    const meteor = day.stars > 0.35 ? meteorAt(flown) : null;
    if (meteor) {
      // a head, and a streak behind it that thins away
      const w = places.white; const hx = meteor.x * view.w; const hy = meteor.y * view.h; const bx = -meteor.dx * view.w * meteor.tail; const by = -meteor.dy * view.h * meteor.tail;
      const length = Math.hypot(bx, by) || 1; const nx = -by / length; const ny = bx / length; const pieces = 12;
      for (let k = 0; k < pieces; k++) {
        const a = k / pieces; const b = (k + 1) / pieces; const thick = (u) => 1.5 * (1 - u);
        r.glowQuad(hx + bx * a + nx * thick(a), hy + by * a + ny * thick(a), hx + bx * b + nx * thick(b), hy + by * b + ny * thick(b), hx + bx * b - nx * thick(b), hy + by * b - ny * thick(b), hx + bx * a - nx * thick(a), hy + by * a - ny * thick(a), w.u0, w.v0, w.u1, w.v1, METEOR_LIGHT, day.stars * meteor.strength * (1 - a) ** 1.4);
      }
      dot(hx, hy, 7, METEOR_LIGHT, day.stars * meteor.strength * 0.8); dot(hx, hy, 2.5, METEOR_LIGHT, day.stars * meteor.strength);
    }
  }
  // the sun and the moon cross the sky from left to right, rising and setting behind the distance
  const hour = scene.hour ?? MORNING; const skyline = horizon(cam, view, Y(0)); const peak = Math.min(view.h * 0.15, skyline - 130);
  const place = (body) => [view.w * (0.07 + 0.86 * body.along) - (cam.x - WIDTH / 2) * 0.6, skyline - body.up * (skyline - peak)];
  const bloom = (x, y, w, h, colour, strength) => { const p = places.glow; if (strength > 0.01) r.glow(x - w / 2, y - h / 2, x + w / 2, y + h / 2, p.u0, p.v0, p.u1, p.v1, colour, strength); };
  const sun = sunAt(hour);
  if (sun) {
    const [x, y] = place(sun); const warm = sunWarmth(sun); const size = Math.max(38, Math.min(84, Math.min(view.w, view.h) * 0.075));
    const colour = between(SUN_LOW, SUN_HIGH, Math.max(0, Math.min(1, sun.up * 1.8)));
    // the colour of rising and setting, spread along the horizon under it
    bloom(x, skyline, view.w * 1.15, view.h * 0.52, SUNSET, warm * 0.5); bloom(x, skyline - view.h * 0.12, view.w * 1.6, view.h * 0.75, AFTERGLOW, warm * 0.2);
    bloom(x, y, size * 4.6, size * 4.6, colour, 0.3 + warm * 0.25);
    scene.pictures.draw(r, 'sun', x - size / 2, y - size / 2, size, size, size * r.ratio, colour);
  }
  const moon = moonAt(hour); const moonlit = Math.max(day.stars, day.lamps * 0.75);
  if (moon && moonlit > 0.02) {
    const [x, y] = place(moon); const q = places.moon; const size = Math.max(54, Math.min(view.w, view.h) * 0.13); const x0 = x - size / 2; const y0 = y - size / 2;
    r.glow(x0 + size * q.l, y0 + size * q.t, x0 + size * q.r, y0 + size * q.b, q.u0, q.v0, q.u1, q.v1, between(MOON_LOW, MOONLIGHT, Math.max(0, Math.min(1, moon.up * 2))), moonlit * 0.94);
  }
  // (no clouds yet: they are to be painted, on the Sky and light sheet)
  r.fade(0, Y(1.7), view.w, 1.7 * z, rgb(day.glow), rgb(day.glow), 0, day.glowing);

  // ---- the distance ----
  r.light(day.far);
  scene.distance?.(r, cam, view, Y(0), rgb, day, scene.flown ?? 0);
  // planes, far off: seen by day, and after dark only by their blinking red and green lights
  for (const plane of planesAt(scene.flown ?? 0)) {
    const px = view.w * plane.x - (cam.x - WIDTH / 2) * 0.6; const py = view.h * plane.y;
    const piece = PIECES[plane.kind]; const w = Math.max(42, Math.min(76, view.w * 0.055)) * plane.size * (piece.w / 2.6); const h = (w * piece.h) / piece.w;
    const seenBy = Math.max(0, 1 - day.lamps * 1.6); const lit = Math.min(1, day.lamps * 1.5);
    if (seenBy > 0.01) scene.pictures.draw(r, plane.kind, px - w / 2, py - h / 2, w, h, (w / piece.w) * r.ratio, undefined, seenBy, plane.dir < 0);
    if (lit <= 0.01) continue;
    const p = places.glow;
    for (const [on, colour, side] of [[plane.red, PORT, -1], [plane.green, STARBOARD, 1]]) {
      if (!on) continue;
      const x = px + side * w * 0.13;
      for (const [size, strength] of [[16, 0.45], [6, 1]]) r.glow(x - size / 2, py - size / 2, x + size / 2, py + size / 2, p.u0, p.v0, p.u1, p.v1, colour, lit * strength);
    }
  }
  if (softening) r.soften(blur.far);
  r.light(day.light);
  const night = scene.night?.on ? scene.night : null;

  // ---- street ----
  const ground = () => {
    const from = Math.floor(left) - 1; const to = Math.ceil(right) + 1;
    for (let x = from; x < to; x++) { sprite('footpath', x, -0.42); sprite('kerb', x, -0.56); }
    for (let x = from - ((from % 2) + 2) % 2; x < to; x += 2) sprite('road', x, -2.06);
    if (bottom < -2.06) solid(left, bottom, right - left, -2.06 - bottom, '#262735', 1);
  };
  // (the front street is in focus, so with blur it waits until the soft picture is down)
  if (!softening) ground();

  // ---- side streets: their mouths with the front street, the rest row by row ----
  const sides = scene.sides?.list.length ? scene.sides : null;
  sides?.draw.begin({ r, X, Y });
  if (sides && !softening) sides.draw.mouth(sides.list);

  /** The step of hillside a layer stands on, down to the street, with trees along its bank. */
  function hill(n) {
    const high = RISE[n]; if (bottom > high || top < 0) return;
    r.fade(0, Y(high), view.w, high * z + 0.5, rgb('#8da37c'), rgb('#5f7560'));
    r.fade(0, Y(high), view.w, Math.max(1.5, 0.04 * z), rgb('#c9cfa6'), rgb('#c9cfa6'), 0.45);
    // (the trees slide with their own layer)
    const front = eye; from_(layerCamera(cam, n)); const drop = (high - RISE[n - 1]) / SCALE[n]; // the bank, in this layer's floors
    // (some canopies reach over the crest, so that it does not read as a ruled line)
    for (let i = Math.floor((left - 2) / 1.15); i * 1.15 < right + 1; i++) {
      if (unit('hill', n, i) < 0.28) continue;
      const name = TREES[Math.floor(unit('hilltree', n, i) * TREES.length)]; const tall = 0.6 + unit('hillsize', n, i) ** 2 * 0.8;
      const wide = (PIECES[name].w / PIECES[name].h) * tall;
      sprite(name, i * 1.15 + unit('hillx', n, i) * 0.6, -Math.min(drop * 0.94, tall * 0.72), wide, tall);
    }
    from_(front);
  }

  // ---- the layers, back to front ----
  const movers = scene.movers; movers?.begin({ r, X, Y, z: cam.zoom, seen, sprite });
  const air = rgb(day.air); const active = scene.active;
  for (let n = scene.far; n >= 0; n--) {
    if (softening && n <= active) { r.softEnd(); r.air(air); from_(cam); ground(); sides?.draw.mouth(sides.list); softening = false; }
    const layer = scene.layers[n]; const solidity = n < active ? GHOST : 1;
    // the one being worked on is hazed only half as much, so that the work can be seen
    r.air(air, n === active ? HAZE[n] / 2 : HAZE[n], solidity);
    from_(cam);
    if (n > 0) hill(n);
    // (a side street climbs this row's step of hillside, straight above its mouth)
    if (n > 0 && sides) { from_(cam); sides.draw.step(sides.list, n); }
    from_(layerCamera(cam, n));
    night?.begin({ r, X, Y, z, cell: scene.cellXY, pictures: scene.pictures });
    // ---- supports that stay ----
    for (const s of layer.supports) {
      if (s.x1 < left || s.x0 > right || s.y < bottom - 1) continue;
      const member = `${s.material}-member`; const thick = PIECES[member].h;
      for (const part of s.sorted ??= s.parts.slice().sort((a, b) => RANK[a.part] - RANK[b.part])) {
        const grow = supportGrow(part.stage, now - (scene.partBorn.get(part.key) ?? -100)); if (grow <= 0) continue;
        if (part.bx === undefined) {
          const name = part.part === 'foot' ? `${s.material}-foot` : part.part === 'cap' ? 'timber-cap' : `${s.material}-joint`;
          const { w, h } = PIECES[name]; sprite(name, part.ax - w / 2, part.part === 'foot' ? part.ay : part.ay - h / 2, w, h, undefined, grow);
          continue;
        }
        const bx = part.ax + (part.bx - part.ax) * grow; const by = part.ay + (part.by - part.ay) * grow;
        if (part.part === 'cloth') panel('cloth', part.ax, part.by - (part.by - part.ay) * grow, part.bx, part.by, 0.7);
        else if (part.part === 'ladder') stack('ladder', part.ax, part.ay, by);
        else if (part.part === 'plank') strip('plank', part.ax, part.ay, bx, by);
        else if (part.part === 'rail') { const p = places.rail; for (let x = part.ax; x < bx - 0.001; x += 1) { const w = Math.min(1, bx - x); r.quad(X(x), Y(part.ay + 0.36), X(x + w), Y(part.ay + 0.36), X(x + w), Y(part.ay), X(x), Y(part.ay), p.u0, p.v0, p.u0 + (p.u1 - p.u0) * w, p.v1); } }
        else strip(member, part.ax, part.ay, bx, by, 1, part.part === 'brace' ? thick * 0.72 : thick);
      }
    }

    // ---- blocks being taken away ----
    for (const g of scene.gone) {
        if (g.layer !== n) continue;
      const age = (now - g.born) / 0.4; if (age >= 1 || !seen(g.x, g.y)) continue;
      sprite(g.wall, g.x + age * 0.08, g.y, 1 - age * 0.16, 1, rgb(g.tint), 1 - age, 1 - age * 0.7);
      for (let i = 0; i < 4; i++) { const s = 0.35 + age * 0.7; sprite('dust', g.x + unit('dust', g.x, g.y, i) * 0.9 - s / 2 + 0.05, g.y + unit('dusty', g.x, g.y, i) * 0.5 - s / 2 + age * 0.3, s, s, undefined, (1 - age) * 0.8); }
    }

    /** A piece drawn smaller or fainter about the middle of its foot. */
    const popped = (it, { scale, alpha }) => sprite(it.piece, it.x + (it.w * (1 - scale)) / 2, it.y + (it.h * (1 - scale)) * 0.35, it.w * scale, it.h * scale, it.tint ? rgb(it.tint) : undefined, alpha, 1, it.flip, it.mess);

    /** Buildings and what is round them; or, with front, what stands along the street in front of everything built. */
    const things = (front) => {
      // (what moves along the footpath comes before the first thing that stands on the road)
      let walked = !(front && movers && n === 0);
      for (const it of layer.items) {
        if (!!it.front !== front) continue;
        if (!walked && it.z >= 70) { walked = true; movers.footpath(); }
        if (!seen(it.x, it.y, it.w, it.h)) continue;
        if (movers && n === 0) {
          if (!front || it.piece.endsWith('bin')) movers.behind(it);
          if (front && it.piece === 'post-lights') { sprite(it.piece, it.x, it.y, it.w, it.h, undefined, 1, 1, it.flip); movers.lights(it); continue; }
        }
        if (it.words) { scene.sign(r, it.piece, it.words, X(it.x), Y(it.y + it.h), it.w * z, it.h * z); night?.item(it); continue; }
        const born = scene.born.get(it.cell);
        const tint = it.tint ? rgb(it.tint) : undefined;
        const came = scene.fresh.size ? scene.fresh.get(it.id) : undefined;
        if (came !== undefined) { const p = popIn(now - came); if (p) popped(it, p); continue; }
        if (born === undefined) {
          if (!it.shade) { sprite(it.piece, it.x, it.y, it.w, it.h, tint, 1, 1, it.flip, it.mess); night?.item(it); continue; }
          const p = places[it.piece]; const x0 = X(it.x); const x1 = X(it.x + it.w); const y0 = Y(it.y + it.h); const y1 = Y(it.y);
          r.shaded(x0, y0, x1, y0, x1, y1, x0, y1, p.u0, p.v0, p.u1, p.v1, tint, it.shade); continue;
        }
        const k = reveal(it.stage, now - born); if (k <= 0) continue;
        if (it.stage === 1 && it.z === 10) sprite(it.piece, it.x, it.y, it.w, it.h, tint, 1, k);
        else sprite(it.piece, it.x, it.y + (1 - k) * 0.09, it.w, it.h, tint, k, 1, it.flip, it.mess);
      }
      if (!walked) movers.footpath();
      // (and those on their way out)
      for (const gone of scene.leaving) { if (gone.layer !== n || !!gone.item.front !== front) continue; const p = popOut(now - gone.born); if (p && seen(gone.item.x, gone.item.y, gone.item.w, gone.item.h)) popped(gone.item, p); }
    };
    if (n === 0) movers?.cranes();
    things(false);
    // ---- buildings drawn with the Pen or Quick stand in front of the blocks of their layer ----
    scene.drawn?.(r, n);
    wrapped(n);
    if (n === 0) movers?.onWalls();
    if (n === 0) movers?.blaze();
    things(true);
    if (n === 0) movers?.road();

    // ---- the scaffold round anything new ----
    const site = `${scene.siteMaterial}-member`; const thick = PIECES[site].h * 0.85;
    for (const [cell, born] of scene.born) {
      const at = scene.cellXY(cell); if (!at || at.layer !== n || !seen(at.x - 0.2, at.y, 1.4, 1.3)) continue;
      for (const part of siteParts(at.x, at.y)) {
        const s = siteState(part, now - born); if (!s) continue;
        const bx = part.ax + (part.bx - part.ax) * s.grow; const by = part.ay + (part.by - part.ay) * s.grow;
        if (part.part === 'cloth') panel('cloth', part.ax, part.by - (part.by - part.ay) * s.grow, part.bx, part.by, s.alpha * 0.55);
        else if (part.part === 'plank') strip('plank', part.ax, part.ay, bx, by, s.alpha);
        else strip(site, part.ax, part.ay, bx, by, s.alpha, part.part === 'brace' ? thick * 0.7 : thick);
      }
    }
    if (n === 0) movers?.air();
    // (each row's blur is shared by everything behind it, so the further off, the softer)
    if (softening && n > active) r.soften(blur.back);
  }
  r.air(air);
  from_(layerCamera(cam, active));

  // ---- where the finger or pointer is ----
  r.light();
  const mark = scene.mark;
  if (mark) {
    const { x, y, w, h, colour, fill } = mark; const t = Math.max(2 / z, 0.025);
    solid(x, y, w, h, colour, fill);
    solid(x, y, w, t, colour, 0.95); solid(x, y + h - t, w, t, colour, 0.95); solid(x, y + t, t, h - t * 2, colour, 0.95); solid(x + w - t, y + t, t, h - t * 2, colour, 0.95);
  }
}

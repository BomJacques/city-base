// The browser side of the Pen and Quick play modes. Each drawn building is painted once, put on the graphics chip and
// repainted only when it changes; the stroke being drawn, and the building it would make, sit on a canvas above.
import { drawnList, ground, under, footing, addDrawn, addSketch } from './core/drawn.js';
import { interpret, tapPart, lasso, lengthOf, dist, box } from './core/shapes.js';
import { canvasOf, plan, paintBuilding, frameOf } from './art/drawn.js';
import { layerCamera } from './core/layers.js';

const BUDGET = 30e6; // pixels of drawn buildings held before the ones out of sight are given up
const LARGEST = 2000; // the longest side of one building's picture

/** legs(b): whether a building stands on its own stumps, or has something built in under it. */
export function createDrawnLayer(renderer, over, legs = () => true) {
  const pictures = new Map(); // building → its picture on the chip
  const born = new Map(); // building → when it was drawn
  const scratch = canvasOf(1, 1); const trial = canvasOf(1, 1);
  const ink = over.getContext('2d');
  let stroke = null;
  let frameNo = 0; let sharpened = 0;

  /** Changes when a building's stumps need painting again. */
  const stance = (city, b) => `${footing(city, b)}|${legs(b)}`;
  const release = (b) => { const had = pictures.get(b); if (had) { renderer.drop(had.tex); pictures.delete(b); } };
  function paint(canvas, city, b, k) {
    const f = frameOf(plan(b)); const fine = Math.min(k, LARGEST / Math.max(f.w, f.h));
    canvas.width = Math.ceil(f.w * fine); canvas.height = Math.ceil(f.h * fine);
    // (where its windows are, for lighting them at night)
    const windows = [];
    paintBuilding(canvas.getContext('2d'), b, fine, f.ox, f.oy, under(city, b), legs(b), (name, x, y, w, h) => windows.push({ name, x, y, w, h }));
    return { k: fine, ...f, windows };
  }
  const seen = (f, cam, view) => {
    const x = view.w / 2 + (f.ox - cam.x) * cam.zoom; const y = view.h / 2 - (f.oy - cam.y) * cam.zoom;
    return x < view.w && x + f.w * cam.zoom > 0 && y < view.h && y + f.h * cam.zoom > 0;
  };

  /** What the stroke would add: { part, ... }, { kind: 'tap' }, or null. */
  function meant(city, cam) {
    const tap = Math.max(0.35, 10 / cam.zoom);
    if (stroke.kind === 'pen') return lengthOf(stroke.raw) < tap ? { kind: 'tap' } : lasso(stroke.raw, stroke.level, false);
    return interpret(stroke.raw, ground(city, stroke.layer), tap);
  }
  const piece = (got, style, colour, city, layer) => ({ id: 0, order: city.next, layer, style, colour, design: city.next, round: !!got.round, parts: [got.part] });

  return {
    get drawing() { return !!stroke; },
    get previewing() { return !!stroke?.shown; },
    /** The graphics chip lost everything: start again. */
    reset() { pictures.clear(); },
    /** After any change: lets go of buildings that have gone, and any whose stumps now stand differently. */
    sync(city, now, fresh = true) {
      const there = new Set(city.drawn.values());
      for (const [b] of pictures) if (!there.has(b) || pictures.get(b).footing !== stance(city, b)) release(b);
      // (a Pen building simply appears; a Quick one springs up)
      for (const b of there) if (!born.has(b)) born.set(b, fresh && !b.family ? now : -100);
      for (const [b] of born) if (!there.has(b)) born.delete(b);
    },
    /** Starts a frame; draw() then follows for each layer, and finish() ends it. */
    start() { frameNo++; sharpened = 0; },
    /** Draws one layer's buildings, as its camera sees them. True while something is still springing up or waiting to
     *  be sharpened. */
    draw(r, city, layer, cam, view, ratio, now, settled, night) {
      let more = false;
      const want = cam.zoom * ratio;
      for (const b of drawnList(city, layer)) {
        const f = frameOf(plan(b)); if (!seen(f, cam, view)) continue;
        let pic = pictures.get(b);
        const best = Math.min(want, LARGEST / Math.max(f.w, f.h));
        const stale = pic && Math.abs(pic.k - best) / best > 0.16;
        if (stale && !settled) more = true;
        if (!pic || (stale && settled && sharpened < 2)) {
          if (pic) { release(b); sharpened++; }
          const made = paint(scratch, city, b, want); pic = { ...made, tex: r.upload(scratch), size: scratch.width * scratch.height, footing: stance(city, b) }; pictures.set(b, pic);
        } else if (stale) more = true;
        pic.used = frameNo;
        // a new building springs up from its foot
        const age = now - (born.get(b) ?? -100); let grow = 1;
        if (age < 0.32) { const t = age / 0.32 - 1; grow = 0.82 + 0.18 * (1 + 2.7 * t * t * t + 1.7 * t * t); more = true; }
        const tall = pic.h * cam.zoom * grow; const foot = view.h / 2 - (pic.oy - pic.h - cam.y) * cam.zoom;
        r.picture(pic.tex, view.w / 2 + (pic.ox - cam.x) * cam.zoom, foot - tall, pic.w * cam.zoom, tall);
        if (night?.on && grow === 1) night.drawn(pic.windows, b, (x, y) => [view.w / 2 + (x - cam.x) * cam.zoom, view.h / 2 - (y - cam.y) * cam.zoom]);
      }
      return more;
    },
    finish() {
      let held = 0; for (const pic of pictures.values()) held += pic.size;
      for (const [b, pic] of pictures) { if (held <= BUDGET) break; if (pic.used !== frameNo) { held -= pic.size; release(b); } }
    },

    // ---- the stroke ----
    begin(kind, options, point) { stroke = { kind, ...options, raw: [point], shown: null, due: 0, painted: 0 }; },
    add(points, cam) { if (!stroke) return; for (const q of points) if (dist(q, stroke.raw.at(-1)) > 2.5 / cam.zoom) stroke.raw.push(q); },
    cancel() { stroke = null; },
    /** Lifts the pen. Returns { tap: [x, y] } for a stroke too short to be anything, else { changes, id }. */
    end(city, cam) {
      if (!stroke) return { changes: [] };
      const got = meant(city, cam); const { kind, style, colour, level, layer, raw } = stroke; stroke = null;
      if (!got) return { changes: [] };
      if (got.kind === 'tap') return { tap: raw[0], changes: [] };
      return kind === 'pen' ? addSketch(city, got, { style, level, raw, layer }) : addDrawn(city, got.part, { style, colour, round: got.round, layer });
    },
    /** A tap on empty sky in Quick: a small house, another floor, or a pod in the air. */
    tap(city, x, y, style, colour, layer) { const { part } = tapPart(ground(city, layer), x, y); return addDrawn(city, part, { style, colour, layer }); },
    /** The canvas above the street: the line under the pen and a first look at what it will make. */
    ink(city, front, view, ratio) {
      const cam = layerCamera(front, stroke?.layer ?? 0);
      const W = Math.round(view.w * ratio); const H = Math.round(view.h * ratio);
      if (!stroke) { if (over.width) { over.width = 0; over.height = 0; } return; }
      if (over.width !== W || over.height !== H) { over.width = W; over.height = H; }
      ink.setTransform(ratio, 0, 0, ratio, 0, 0); ink.clearRect(0, 0, view.w, view.h);
      const X = (x) => view.w / 2 + (x - cam.x) * cam.zoom; const Y = (y) => view.h / 2 - (y - cam.y) * cam.zoom;
      const now = performance.now();
      // the real cost of a preview shows in how late the next frame is, and the next preview waits in proportion
      if (stroke.painted) { stroke.due = now + Math.min(260, Math.max(30, (now - stroke.painted) * 2)); stroke.painted = 0; }
      if (stroke.kind === 'quick' && now >= stroke.due) {
        const got = meant(city, cam);
        // (coarser than the finished building, which is painted properly when the pen lifts)
        if (got?.part) { stroke.shown = paint(trial, city, piece(got, stroke.style, stroke.colour, city, stroke.layer), cam.zoom); stroke.painted = now; } else { stroke.shown = null; stroke.due = now + 30; }
      }
      const f = stroke.shown;
      if (f) { ink.globalAlpha = 0.94; ink.drawImage(trial, X(f.ox), Y(f.oy), f.w * cam.zoom, f.h * cam.zoom); ink.globalAlpha = 1; }
      ink.lineCap = 'round'; ink.lineJoin = 'round'; ink.beginPath(); stroke.raw.forEach(([x, y], i) => (i ? ink.lineTo(X(x), Y(y)) : ink.moveTo(X(x), Y(y))));
      const thick = stroke.kind === 'pen' ? 6 : 5;
      ink.strokeStyle = 'rgba(24, 28, 56, 0.55)'; ink.lineWidth = thick; ink.stroke(); ink.strokeStyle = '#fff3cf'; ink.lineWidth = thick / 2; ink.stroke();
    },
    /** For the browser checks. */
    describe: (city) => drawnList(city).map((b) => { const p = plan(b); const q = box(b.parts.flat()); return { id: b.id, layer: b.layer ?? 0, family: b.family ?? 'quick', style: b.style, colour: b.colour, design: b.design, sort: p.sort, parts: b.parts.length, points: b.parts[0].length, lasso: b.lasso?.level ?? null, x0: +q.x0.toFixed(2), x1: +q.x1.toFixed(2), y0: +q.y0.toFixed(2), y1: +q.y1.toFixed(2) }; }),
  };
}

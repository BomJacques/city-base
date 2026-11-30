// Drawn buildings: those made in the Pen and Quick play modes. They are kept with the city and share its undo.
// No drawing and no browser here. A building is { id, order, style, colour, design, round, parts, lasso? }; one made
// with the Pen also has family 'sketch' and curved, and keeps the stroke that made it (lasso). One behind the front has
// its layer (1 to 4); a building only ever joins, stands on or lines up with its own layer.
import { WIDTH, HEIGHT, SKETCH_KINDS, setDrawn } from './city.js';
import { box, inside, touching, roofBelow, signedArea, lasso } from './shapes.js';

/** Back to front: all of them, or those on one layer. */
export const drawnList = (city, layer) => [...city.drawn.values()].filter((b) => layer === undefined || (b.layer ?? 0) === layer).sort((a, b) => a.order - b.order);
export const drawnAt = (city, x, y, layer = 0) => drawnList(city, layer).reverse().find((b) => inside(b.parts, x, y)) ?? null;
const on = (layer) => (layer ? { layer } : {});

/** The blocks as one plain mass, so that drawn things can stand on them and line up with them. */
export function blockMasses(city, x0 = 0, x1 = WIDTH, layer = 0) {
  const columns = new Map();
  for (const c of city.cells.values()) if (c.layer === layer && c.x + 1 > x0 && c.x < x1) { if (!columns.has(c.x)) columns.set(c.x, []); columns.get(c.x).push(c.y); }
  const parts = [];
  for (const [x, floors] of columns) {
    floors.sort((a, b) => a - b); let from = floors[0];
    for (let i = 1; i <= floors.length; i++) {
      if (floors[i] === floors[i - 1] + 1) continue;
      const to = floors[i - 1] + 1; parts.push([[x, from], [x + 1, from], [x + 1, to], [x, to]]); from = floors[i];
    }
  }
  return parts.length ? [{ block: true, parts }] : [];
}
/** Everything a stroke can line up with or stand on. */
export const ground = (city, layer = 0) => [...blockMasses(city, 0, WIDTH, layer), ...drawnList(city, layer)];
/** What a building's stumps could stand on: the blocks, and drawn buildings behind it. */
export const under = (city, b) => { const q = box(b.parts.flat()); return [...blockMasses(city, q.x0, q.x1, b.layer ?? 0), ...drawnList(city, b.layer ?? 0).filter((o) => o.order < b.order)]; };
/** Changes when what is under a building changes, so that its stumps can be drawn again. Empty for one on the street. */
export function footing(city, b) {
  const q = box(b.parts.flat()); if (q.y0 <= 0.2) return '';
  const below = under(city, b); const n = Math.max(2, Math.round((q.x1 - q.x0) / 1.2));
  return Array.from({ length: n }, (_, i) => roofBelow(below, q.x0 + 0.3 + ((q.x1 - q.x0 - 0.6) * i) / (n - 1), q.y0).toFixed(2)).join(' ');
}

export const SLIM = 0.28; // the alley left between drawn buildings
/**
 * Leaves a slim alley where a new piece would stand hard against another building: it is drawn a little narrower.
 * A piece laid well over another was meant to be there, and is left as drawn.
 */
function apart(city, part, layer, joining) {
  const q = box(part); let low = q.x0; let high = q.x1;
  const others = [...blockMasses(city, q.x0 - 1, q.x1 + 1, layer), ...drawnList(city, layer).filter((o) => !joining.includes(o))].flatMap((o) => o.parts);
  for (const other of others) {
    const o = box(other); if (Math.min(q.y1, o.y1) - Math.max(q.y0, o.y0) < 0.5) continue; // not side by side
    if (o.x0 < q.x0 && o.x1 > q.x0 - SLIM && o.x1 < q.x0 + 0.4) low = Math.max(low, o.x1 + SLIM);
    if (o.x1 > q.x1 && o.x0 < q.x1 + SLIM && o.x0 > q.x1 - 0.4) high = Math.min(high, o.x0 - SLIM);
  }
  if ((low === q.x0 && high === q.x1) || high - low < 0.8) return part;
  return part.map(([x, y]) => [low + ((x - q.x0) * (high - low)) / (q.x1 - q.x0), y]);
}
/** A shape kept inside the district; null if nothing worth keeping is left. */
function within(part) {
  const out = part.map(([x, y]) => [Math.max(0, Math.min(WIDTH, x)), Math.max(0, Math.min(HEIGHT, y))]);
  return Math.abs(signedArea(out)) < 0.35 ? null : out;
}

/** Adds a Pen building: the shape that was drawn, by itself, in front. Colours and windows take turns. */
export function addSketch(city, got, { style, level, raw, layer = 0 }) {
  const inside_ = within(got.part); if (!inside_) return { changes: [], id: null };
  const kept = apart(city, inside_, layer, []);
  const id = city.next++; const count = [...city.drawn.values()].filter((b) => b.family === 'sketch').length;
  const made = { id, order: id, ...on(layer), family: 'sketch', style, colour: count % SKETCH_KINDS, design: count, round: false, curved: !!got.curved, parts: [kept], lasso: { level, raw } };
  return { changes: [setDrawn(city, id, made)], id };
}
/**
 * Adds a Quick piece. It joins any Quick building of its style and colour that it touches. Returns { changes, id }.
 */
export function addDrawn(city, part, { style, colour, round = false, join = true, lasso: from, layer = 0 }) {
  const wanted = within(part); if (!wanted) return { changes: [], id: null };
  const near = join ? drawnList(city, layer).filter((b) => !b.lasso && !b.family && b.style === style && b.colour === colour && b.parts.some((p) => touching(p, wanted))) : [];
  const kept = apart(city, wanted, layer, near);
  const id = city.next++;
  const made = near.length
    // (a joined building keeps its windows and its place in front or behind)
    ? { id, order: near[0].order, ...on(layer), style, colour, design: near[0].design + 12, round: false, parts: [...near.flatMap((b) => b.parts), kept] }
    : { id, order: id, ...on(layer), style, colour, design: id, round, parts: [kept], ...(from ? { lasso: from } : {}) };
  return { changes: [...near.map((b) => setDrawn(city, b.id, null)), setDrawn(city, id, made)], id };
}
/** The next look for a building: new windows and, for a Pen building, every fifth time a new colour too. */
export function turnDrawn(city, id) {
  const b = city.drawn.get(id); if (!b) return [];
  const design = b.design + 1;
  return [setDrawn(city, id, { ...b, design, ...(b.family === 'sketch' && design % 5 === 0 ? { colour: (b.colour + 1) % SKETCH_KINDS } : {}) })];
}
export const removeDrawn = (city, id) => (city.drawn.has(id) ? [setDrawn(city, id, null)] : []);
/** Draws a Pen shape again from the stroke that made it, more or less tidily. */
export function retidy(city, id, level) {
  const b = city.drawn.get(id); if (!b?.lasso || b.lasso.level === level) return [];
  const got = lasso(b.lasso.raw, level, b.family !== 'sketch'); const part = got && within(got.part); if (!part) return [];
  return [setDrawn(city, id, { ...b, round: got.round, parts: [part], lasso: { ...b.lasso, level } })];
}

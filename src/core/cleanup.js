// Clearing what a fire left. A bulldozer drives in, knocks a burnt-out shell down, and scoops the rubble into semi-trailer
// trucks that come to the kerb one after another and drive off loaded; then the lot is bare (or the block-built building gone).
// Rules and timing only, like fire.js: what is to be seen comes from cleanView(), and what is left is written by clearChanges().
import { thingsOn } from './street.js';
import { setStreet, setPref, removeBlock } from './city.js';
import { isBuildingLot } from './house.js';
import { LOTS, widthOf, bodyWide } from './lots.js';
import { leftWidth } from './adds.js';
import { unit } from './random.js';

export const CLEAN = {
  /** Seconds after a fire before the bulldozer is sent for. */
  delay: 14,
  /** How far off the machines start (bays), and how fast the bulldozer and the trucks go (bays a second). */
  from: 15, speed: 2.3, truckFrom: 16, truckSpeed: 3,
  /** Scoops to a truck, seconds to a scoop, seconds a truck takes from slot to slot, seconds to roll in and to leave. */
  scoops: 3, scoop: 3.2, slot: 15, truckIn: 5.5, truckOut: 5,
  kerb: -1.16,
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => 1 - (1 - u) * (1 - u);
export const createClean = () => ({ jobs: [], wait: 0, n: 0 });

/** Buildings that have burnt (or been flattened): [{ id, kind, thing?, x0, x1, top, cells? }], for the bulldozer to be sent to. */
export function ruinTargets(city, sections, layer = 0) {
  const out = [];
  for (const t of thingsOn(city, layer)) {
    if (!isBuildingLot(t) || !t.burnt) continue;
    const w = widthOf(t); out.push({ id: `t:${t.id}`, kind: 'lot', thing: t.id, x0: t.x - w / 2, x1: t.x + w / 2, top: LOTS[t.kind][3], burnt: t.burnt });
  }
  for (const [id, s] of sections ?? []) if (s.look.burnt) out.push({ id, kind: 'section', cells: s.cells.map((c) => [c.x, c.y]), x0: s.x0, x1: s.x1, top: s.y1, burnt: s.look.burnt });
  return out;
}

/** How a job runs: the loads (a truck each), the times everything happens, from the job's own clock u. */
function plan(j) {
  const width = j.target.x1 - j.target.x0; const loads = clamp(1 + Math.floor(width / 4) + (j.target.top >= 3 ? 1 : 0), 1, 3);
  const arrive = CLEAN.from / CLEAN.speed; const work = CLEAN.scoops * CLEAN.scoop;
  return { loads, arrive, work, end: arrive + (loads - 1) * CLEAN.slot + work, centre: (j.target.x0 + j.target.x1) / 2, span: Math.max(0.5, width / 2 - 0.9) };
}

/** Sends the bulldozer to a building (after `delay` seconds). Returns the job, or null if it is on its way already. */
export function sendDozer(m, target, delay = CLEAN.delay) {
  const C = (m.clean ??= createClean()); if (C.jobs.some((j) => j.target.id === target.id)) return null;
  C.n++; const j = { n: C.n, target, t0: m.t + delay, way: unit('dozer', C.n) < 0.5 ? 1 : -1, flat: !!(target.burnt === 2), cleared: false };
  C.jobs.push(j); return j;
}

/**
 * Moves the jobs on. Returns what to do to the city: [{ type: 'flatten' | 'clear', target }]. ruins: what has burnt (ruinTargets),
 * for the bulldozer to be sent to by itself (auto) one at a time, a few seconds after each fire.
 */
export function stepClean(m, dt, ruins, pace, { auto = true } = {}) {
  const C = (m.clean ??= createClean()); const out = [];
  if (!(pace > 0) || !(dt > 0)) return out;
  for (const j of C.jobs) {
    const u = m.t - j.t0; if (u < 0) continue; const p = plan(j);
    if (!j.flat && u >= p.arrive + p.work * 0.9 + 1) { j.flat = true; out.push({ type: 'flatten', target: j.target }); }
    if (!j.cleared && u >= p.end) { j.cleared = true; out.push({ type: 'clear', target: j.target }); }
  }
  C.jobs = C.jobs.filter((j) => { const u = m.t - j.t0; const p = plan(j); return u < p.end + Math.max(CLEAN.from / CLEAN.speed, CLEAN.truckOut) + 1; });
  if (auto && ruins.length && !C.jobs.some((j) => !j.cleared)) {
    const next = ruins.find((r) => !C.jobs.some((j) => j.target.id === r.id));
    if (next) { C.wait += dt; if (C.wait >= CLEAN.delay) { C.wait = 0; sendDozer(m, next, 0); } } else C.wait = 0;
  } else C.wait = 0;
  return out;
}

/** What to write to the city for a step of a job. Placed buildings go; block-built ones lose their blocks. No Undo step: see app.js. */
export function clearChanges(city, ev) {
  const t = ev.target;
  if (ev.type === 'flatten') {
    if (t.kind === 'lot') { const o = city.street.get(t.thing); return o && o.burnt !== 2 ? [setStreet(city, o.id, { ...o, burnt: 2, mess: 9 })] : []; }
    const pref = { ...city.prefs.get(t.id) }; if (pref.burnt === 2) return []; return setPref(city, t.id, { ...pref, burnt: 2 });
  }
  if (t.kind === 'lot') return city.street.has(t.thing) ? [setStreet(city, t.thing, null)] : [];
  const changes = []; for (const [x, y] of t.cells) changes.push(...removeBlock(city, x, y, 0));
  if (city.prefs.has(t.id)) changes.push(...setPref(city, t.id, null));
  return changes;
}

/**
 * What is to be seen: { dozers: [{ id, x, dir, mode, blade, rolled, dust }], trucks: [{ id, x, dir, y, moving, load, rolled }] }, or null.
 * Trucks and the bulldozer face the way they drive; the bulldozer faces the pile.
 */
export function cleanView(m) {
  const C = m.clean; if (!C?.jobs.length) return null;
  const dozers = []; const trucks = [];
  for (const j of C.jobs) {
    const u = m.t - j.t0; if (u < 0) continue; const p = plan(j); const way = j.way; const c = p.centre;
    // ---- the bulldozer ----
    const park = c - way * p.span; let x = null; let dir = way; let blade = -0.5; let mode = 'drive'; let moving = true; let dust = 0;
    if (u < p.arrive) { x = park - way * CLEAN.from * (1 - ease(u / p.arrive)); blade = -0.6; }
    else if (u < p.end) {
      mode = 'work'; const w = u - p.arrive; const slot = Math.min(p.loads - 1, Math.floor(w / CLEAN.slot)); const ts = w - slot * CLEAN.slot;
      if (ts < CLEAN.scoops * CLEAN.scoop) {
        const i = Math.floor(ts / CLEAN.scoop); const ph = (ts % CLEAN.scoop) / CLEAN.scoop; const side = (slot * CLEAN.scoops + i) % 2 ? 1 : -1;
        x = c + side * p.span * (0.5 + 0.5 * Math.cos(2 * Math.PI * ph)); dir = -side;
        blade = ph < 0.15 ? -0.5 + (0.75 * ph) / 0.15 : ph < 0.45 ? 0.25 : ph < 0.55 ? 0.25 - (1.0 * (ph - 0.45)) / 0.1 : ph < 0.75 ? -0.75 : -0.75 + (0.5 * (ph - 0.75)) / 0.25;
        dust = ph > 0.15 && ph < 0.45 ? 1 : 0;
      } else { x = c + p.span * 0.2; dir = -1; blade = -0.4; moving = false; }
    } else { const e = (u - p.end) / (CLEAN.from / CLEAN.speed); x = c + way * 0 + way * CLEAN.from * ease(clamp(e, 0, 1)); dir = way; blade = -0.6; }
    if (x !== null) dozers.push({ id: `d${j.n}`, x, dir, mode, blade, rolled: x, dust, moving });
    // ---- the trucks, one to each load ----
    for (let i = 0; i < p.loads; i++) {
      const slotAt = p.arrive + i * CLEAN.slot; const park = c + way * 1.0; const from = park - way * CLEAN.truckFrom;
      const inAt = slotAt - CLEAN.truckIn; const leaveAt = slotAt + CLEAN.scoops * CLEAN.scoop + 0.4; const v = u - inAt; let tx = null; let isMoving = true;
      if (u < inAt || u > leaveAt + CLEAN.truckOut + 0.5) continue;
      if (u < slotAt) tx = from + (park - from) * ease((u - inAt) / CLEAN.truckIn);
      else if (u < leaveAt) { tx = park; isMoving = false; }
      else { const e = clamp((u - leaveAt) / CLEAN.truckOut, 0, 1); tx = park + way * CLEAN.truckFrom * e * e; }
      const ts = clamp(u - slotAt, 0, CLEAN.scoops * CLEAN.scoop); const done = Math.floor(ts / CLEAN.scoop) + ((ts % CLEAN.scoop) / CLEAN.scoop > 0.55 ? 1 : 0);
      void v; trucks.push({ id: `k${j.n}.${i}`, x: tx, dir: way, y: CLEAN.kerb, moving: isMoving, load: clamp(done / CLEAN.scoops, 0, 1), rolled: tx });
    }
  }
  return dozers.length || trucks.length ? { dozers, trucks } : null;
}

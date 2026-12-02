// The cars of the people who live in the street, and their day. Most leave for work in the morning (between 7 and half past
// 8) and come back in the evening (between half past 4 and 7); some are home all day, and a house that has been let go has no
// car. A car that leaves drives out of the drive and away along the road; one that comes home drives in from the end of the
// street, and stops at its house. Pass the hour round and the cars follow. Rules and seeded chance only: no drawing and no
// browser here.
import { unit } from './random.js';
import { thingsOn } from './street.js';
import { isHouse } from './house.js';
import { DRIVES, widthOf, bodyWide } from './lots.js';
import { sidePlaces, sidePlacesRight, leftWidth, messOf } from './adds.js';
import { LANES, VEHICLES, PAINT_COUNT } from './motion.js';

/** When people go and come, in hours: the earliest and the spread. */
export const DAY = { out: [7, 1.6], back: [16.6, 2.4], stayHome: 0.25, ends: 8 };
const KINDS = ['car-sedan', 'car-wagon', 'car-ute', 'car-sedan', 'car-van'];

/** The cars that live in the street: [{ id, x (where it stands, the middle), carport, kind, paint, flip, out, back, works }]. */
export function homesOf(city, layer = 0) {
  const out = [];
  for (const t of thingsOn(city, layer)) {
    if (!isHouse(t) || messOf(t) >= 4) continue;
    const wide = bodyWide(t); const left = t.x - widthOf(t) / 2; const body = left + leftWidth(t);
    const port = [...sidePlaces(t), ...sidePlacesRight(t, wide)].find(([k]) => k === 'add-carport');
    let x; let carport = false;
    if (port) { x = left + port[1] + port[2] / 2; carport = true; }
    else { const drive = DRIVES[t.kind]?.[0]; if (!drive) continue; x = body + (t.flip ? wide - drive[0] - drive[1] : drive[0]) + drive[1] / 2; }
    const u = (k) => unit('home', t.id, k);
    out.push({ id: t.id, x, carport, kind: KINDS[Math.floor(u('kind') * KINDS.length)], paint: Math.floor(u('paint') * PAINT_COUNT), flip: u('flip') < 0.5,
      out: DAY.out[0] + DAY.out[1] * u('out'), back: DAY.back[0] + DAY.back[1] * u('back'), works: u('works') >= DAY.stayHome });
  }
  return out;
}
/** Whether a home's car is away at an hour. */
export const awayAt = (h, hour) => h.works && hour >= h.out && hour < h.back;

/** Moves the cars on. hour: the hour of the day. A change of the hour of up to half an hour is a day going by (the car
 *  drives); a bigger one is the clock being set, and the cars are put where they belong at once. */
export function stepResidents(m, homes, hour) {
  const r = (m.res ??= { cars: new Map(), hour: null });
  const delta = r.hour === null ? 99 : Math.min(Math.abs(hour - r.hour), 24 - Math.abs(hour - r.hour)); r.hour = hour;
  const snap = delta > 0.5;
  const ids = new Set(homes.map((h) => h.id));
  for (const id of [...r.cars.keys()]) if (!ids.has(id)) r.cars.delete(id);
  // (a car on its way home to a house that has gone, or been let go, just drives on)
  for (const h of homes) {
    const want = awayAt(h, hour); let c = r.cars.get(h.id);
    if (!c) { c = { away: want, trip: null }; r.cars.set(h.id, c); if (want) { /* it is already out */ } continue; }
    if (snap) { c.trip = null; m.vehicles = m.vehicles.filter((v) => v.home?.id !== h.id); c.away = want; continue; }
    if (c.trip) continue;
    if (want && !c.away) {
      // out of the drive and away: into the lane when it is clear
      const lane = unit('homelane', h.id) < 0.5 ? 0 : 1;
      if (m.vehicles.some((v) => v.lane === lane && Math.abs(v.x - h.x) < 3)) continue;
      const v = vehicleAt(m, h, lane, h.x, 0.3); v.leaving = h.id; m.vehicles.push(v); c.away = true; c.trip = null;
    } else if (!want && c.away) {
      // in from the end of the street
      const lane = unit('homelane', h.id) < 0.5 ? 0 : 1; const { dir } = LANES[lane]; const entry = dir > 0 ? -DAY.ends : 96 + DAY.ends;
      if (m.vehicles.some((v) => v.lane === lane && Math.abs(v.x - entry) < 6)) continue;
      const v = vehicleAt(m, h, lane, entry, 2); v.home = { id: h.id, x: h.x }; m.vehicles.push(v); c.trip = h.id;
    }
  }
  // arrivals: a car that has reached its house is put away
  for (const v of [...m.vehicles]) {
    if (!v.home) continue; const { dir } = LANES[v.lane];
    if ((v.x - v.home.x) * dir >= 0) { m.vehicles.splice(m.vehicles.indexOf(v), 1); const c = r.cars.get(v.home.id); if (c) { c.away = false; c.trip = null; } }
  }
  // (a car that was seen to leave is gone from the house; one still on the road coming home is not yet parked)
}
function vehicleAt(m, h, lane, x, speed) {
  const k = VEHICLES[h.kind];
  return { id: m.next++, kind: h.kind, lane, x, w: k.w, top: k.speed * (0.9 + 0.2 * unit('homespeed', h.id)), v: speed, rolled: 0, paint: h.paint, wait: 0, door: 0, served: new Set(), seed: unit('homeseed', h.id) };
}
/** The cars standing at their houses now: [{ id, x, kind, paint, flip, carport }]. */
export function parkedCars(m, homes) {
  const r = m.res; if (!r) return [];
  return homes.filter((h) => { const c = r.cars.get(h.id); return c && !c.away && !c.trip; });
}

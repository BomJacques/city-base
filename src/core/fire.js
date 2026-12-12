// Fire. A building catches (by accident, or when you set it alight), the flames grow, and it spreads to buildings close
// by that burn easily. Someone rings, and a fire engine comes (sooner where the street is well kept) and puts it out, or
// does not get there in time. What is left stays: a burnt-out shell, or a collapsed heap of rubble, kept on the thing itself
// (`burnt` 1 or 2 on a placed building, on the section's choices for one built block by block), so it saves and is drawn
// like any other look. The blaze itself is only in the moving part of the game (like the punch-up in brawl.js) and is not
// saved. Rules and seeded chance only: no drawing and no browser here. Times in seconds.
import { unit } from './random.js';
import { thingsOn } from './street.js';
import { setStreet, setPref } from './city.js';
import { isBuildingLot } from './house.js';
import { LOTS, widthOf, bodyWide } from './lots.js';
import { likeOf } from './styles.js';
import { messOf, leftWidth, MESS_MOST } from './adds.js';

export const FIRE = {
  /** Seconds for the flames to take hold, and how long a building takes to burn right down with nobody to stop it. */
  grow: 6, base: 18,
  /** Seconds after it starts that someone rings, and how long a fire engine takes from the call (street of tidy houses to a street of wrecks). */
  callAfter: 5, quick: 5, slow: 26,
  /** How far off the engine starts, how fast it goes (bays a second), where it stands (by the kerb), how far its water reaches. */
  from: 18, speed: 3.6, kerb: -1.2, reach: 9,
  /** How much one engine's water takes off the heat each second, and how long it keeps going after the fire is out. */
  douse: 0.16, packUp: 4,
  /** How far apart (bays) two buildings can be for fire to jump, and how readily it does. */
  jump: 2.2, spread: 0.12,
  /** The char that makes a building a shell rather than just scorched, and the chance a burnt-out one falls in. */
  shell: 0.55,
  /** Seconds of quiet after a fire before another can start by itself, and the chance a second (before messy streets and the evening). */
  cooldown: 120, rate: 1 / 900,
  /** How long smoke hangs about after a fire is out. */
  smoulder: 9,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const createFire = () => ({ n: 0, cool: 40, fires: [], engines: [], cooled: new Map(), events: [], seed: Math.floor(unit('fire', 'seed') * 4294967296) });
/** The next chance roll, 0 to 1: a small generator that carries on from where it was (the same every time for the same run). */
function roll(F) { F.seed = (F.seed + 0x6d2b79f5) >>> 0; let t = F.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

/** How readily each kind of building burns, 0 to 1. */
function flammable(kind) {
  if (/timber|fibro|highset|queenslander/.test(kind)) return kind.includes('fibro') ? 0.8 : 1;
  if (kind === 'place-servo') return 0.9;
  if (kind === 'place-hall') return 0.7;
  if (kind.startsWith('place-')) return 0.6;
  return 0.55;
}
const FLAM_SECTION = { brick: 0.5, flats: 0.4, office: 0.25 };

/**
 * What can burn on a layer: [{ id, kind: 'lot' | 'section', x0, x1, top, flam, mess }]. Placed buildings (houses, the corner
 * shop, hall and servo) and block-built sections (as dress() works them out), leaving out any that are burnt already.
 */
export function fireTargets(city, sections, layer = 0) {
  const out = [];
  for (const t of thingsOn(city, layer)) {
    if (!isBuildingLot(t) || t.burnt) continue;
    const w = widthOf(t); const left = t.x - w / 2; out.push({ id: `t:${t.id}`, thing: t.id, kind: 'lot', lot: t.kind, flip: !!t.flip, body: { x: left + leftWidth(t), w: bodyWide(t) }, x0: left, x1: left + w, top: LOTS[t.kind][3], flam: flammable(t.kind), mess: messOf(t) });
  }
  for (const [id, s] of sections ?? []) {
    if (s.look.burnt) continue;
    out.push({ id, kind: 'section', cells: s.cells.map((c) => [c.x, c.y]), x0: s.x0, x1: s.x1, top: s.y1, flam: FLAM_SECTION[likeOf(s.style)] ?? 0.4, mess: 0 });
  }
  return out;
}
/** Seconds a building takes to burn down if nothing stops it: timber and small ones fast, concrete and tall ones slowly. */
const burnTime = (t) => FIRE.base + (1 - t.flam) * 40 + t.top * 4;

/** How long the engine takes to come, from the call: quick where the buildings round about are tidy, slow where they are not. */
function response(targets, t) {
  const near = targets.filter((o) => o.id !== t.id && Math.abs((o.x0 + o.x1) / 2 - (t.x0 + t.x1) / 2) < 12);
  const around = near.length ? near.reduce((n, o) => n + o.mess, 0) / near.length : 2;
  return FIRE.quick + (FIRE.slow - FIRE.quick) * clamp(around / 5, 0, 1);
}

const mid = (f) => (f.x0 + f.x1) / 2;
const gapBetween = (a, b) => Math.max(0, b.x0 - a.x1, a.x0 - b.x1);

/** Sets a building alight: the fire it becomes, or null (already burning, burnt, or not there). */
export function lightFire(m, targets, id, hour = 12) {
  const f0 = (m.fire ??= createFire()); const t = targets.find((o) => o.id === id);
  if (!t || f0.fires.some((f) => f.target.id === id && f.state === 'burn')) return null;
  f0.n++; const f = { n: f0.n, target: t, t0: m.t, heat: 0.05, char: 0, state: 'burn', outAt: 0, burn: burnTime(t), hour, called: false, spread: 0 };
  f0.fires.push(f); return f;
}

/**
 * Moves the fires on by dt seconds. Returns what became of any building this step: [{ id, kind, thing?, burnt: 0 | 1 | 2 }]
 * (burnt 0: only scorched; 1: burnt out; 2: collapsed), for applyBurnt() to write onto the city.
 */
export function stepFire(m, dt, city, targets, pace, hour, { auto = true } = {}) {
  const F = (m.fire ??= createFire()); const done = [];
  if (!(dt > 0) || !(pace > 0)) return done;
  F.cool -= dt;
  // (a building that has gone, or has become something else, takes its fire with it)
  for (const f of F.fires) if (f.state === 'burn' && !targets.some((o) => o.id === f.target.id)) f.state = 'out', f.outAt = m.t, f.lost = true;

  // ---- starting by itself: rarer when it is tidy, likelier where it is a mess, and in the evening ----
  if (auto && F.cool <= 0 && !F.fires.some((f) => f.state === 'burn') && targets.length) {
    const worst = Math.max(...targets.map((o) => o.mess)); const evening = hour >= 17 || hour < 4 ? 1.5 : 1;
    if (roll(F) < dt * FIRE.rate * pace * evening * (1 + worst / 3)) {
      const pool = targets.filter((o) => !(F.cooled.get(o.id) > m.t));
      if (pool.length) {
        // (the likeliest are messy and easily burnt)
        const weights = pool.map((o) => o.flam * (1 + o.mess)); const total = weights.reduce((a, b) => a + b, 0); let at = roll(F) * total; let pick = pool[0];
        for (const [i, o] of pool.entries()) { at -= weights[i]; if (at <= 0) { pick = o; break; } }
        lightFire(m, targets, pick.id, hour);
      }
    }
  }

  // ---- fire engines: called after a few seconds, they drive in, spray, pack up and go ----
  for (const f of F.fires) {
    if (f.state !== 'burn' || f.called || m.t - f.t0 < FIRE.callAfter) continue;
    f.called = true; const drive = FIRE.from / FIRE.speed; const wait = response(targets, f.target); const way = unit('engine', f.n, 'way') < 0.5 ? 1 : -1;
    const count = f.target.top >= 3 || f.burn > 45 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      F.engines.push({ id: `e${f.n}.${i}`, fire: f.n, arrive: m.t + wait + i * 6, drive, way, park: clamp(mid(f.target) + (i ? way * -2.6 : 0), 1, 95), leave: 0, idle: 0, spraying: false, aim: f.n, men: [Math.floor(unit('man', f.n, i, 1) * 1e6), Math.floor(unit('man', f.n, i, 2) * 1e6)] });
    }
  }
  for (const e of F.engines) {
    if (e.leave) continue;
    // (it puts its water on the nearest fire in reach that is burning, once it has stopped and got out its hose)
    const burning = F.fires.filter((f) => f.state === 'burn' && gapBetween({ x0: e.park, x1: e.park }, f.target) <= FIRE.reach).sort((a, b) => gapBetween({ x0: e.park, x1: e.park }, a.target) - gapBetween({ x0: e.park, x1: e.park }, b.target));
    e.spraying = m.t >= e.arrive + 1 && burning.length > 0; if (burning.length) e.aim = burning[0].n;
    if (m.t >= e.arrive) {
      if (burning.length) e.idle = 0;
      else if (!e.idle) e.idle = m.t;
      else if (m.t - e.idle >= FIRE.packUp) e.leave = m.t;
    }
  }
  F.engines = F.engines.filter((e) => !e.leave || m.t < e.leave + e.drive + 0.5);

  // ---- the flames: grow, take the building, and spread ----
  for (const f of F.fires) {
    if (f.state !== 'burn') continue;
    const wet = F.engines.filter((e) => e.spraying && !e.leave && e.aim === f.n).length;
    f.heat = clamp(f.heat + dt * (wet ? -FIRE.douse * wet : 1 / FIRE.grow), 0, 1);
    f.char = clamp(f.char + (dt / f.burn) * f.heat, 0, 1);
    // jumping to what is close by
    for (const o of targets) {
      if (o.id === f.target.id || F.fires.some((g) => g.target.id === o.id && g.state === 'burn') || F.cooled.get(o.id) > m.t) continue;
      const gap = gapBetween(f.target, o); if (gap > FIRE.jump) continue;
      const near = F.engines.some((e) => e.spraying && !e.leave && gapBetween({ x0: e.park, x1: e.park }, o) <= FIRE.reach);
      const p = dt * FIRE.spread * f.heat * o.flam * (1 + o.mess / 5) * (1 - gap / (FIRE.jump + 0.4)) * (near ? 0.3 : 1) * (1 + f.target.top / 8);
      if (roll(F) < p) { lightFire(m, targets, o.id, hour); f.spread++; }
    }
    // what is left of it
    const out = f.heat <= 0; const fallen = f.char >= 1;
    if (out || fallen) {
      f.state = 'out'; f.outAt = m.t;
      let burnt = 0;
      if (fallen) burnt = unit('collapse', f.n) < (f.target.flam >= 0.8 ? 0.7 : f.target.top >= 4 ? 0.45 : 0.25) ? 2 : 1;
      else if (f.char >= FIRE.shell) burnt = 1;
      f.burnt = burnt; done.push({ id: f.target.id, kind: f.target.kind, thing: f.target.thing, burnt, target: f.target });
      if (!burnt) F.cooled.set(f.target.id, m.t + 240);
    }
  }
  const last = F.fires.length;
  F.fires = F.fires.filter((f) => f.state === 'burn' || m.t - f.outAt < FIRE.smoulder);
  if (last && !F.fires.some((f) => f.state === 'burn') && done.length) F.cool = FIRE.cooldown;
  return done;
}

/** Writes what a fire left onto the city: the changes for a placed building (burnt: 1 or 2, and as messy as a ruin) or a section. */
export function applyBurnt(city, ev) {
  if (ev.kind === 'lot') {
    const t = city.street.get(ev.thing); if (!t) return [];
    if (!ev.burnt) return [setStreet(city, t.id, { ...t, mess: Math.min(MESS_MOST - 1, (t.mess ?? 0) + 2) })];
    return [setStreet(city, t.id, { ...t, burnt: ev.burnt, mess: MESS_MOST })];
  }
  const pref = { ...city.prefs.get(ev.id) };
  if (!ev.burnt) pref.wear = 3; else pref.burnt = ev.burnt;
  return setPref(city, ev.id, pref);
}

/**
 * What is to be seen now, or null: { fires: [{ n, x0, x1, top, heat, char, out, fade }],
 * engines: [{ id, x, dir, y, moving, flash, rolled, spray: { from, to, on } | null, men: [...] }] }.
 */
export function fireView(m) {
  const F = m.fire; if (!F || (!F.fires.length && !F.engines.length)) return null;
  const fires = F.fires.map((f) => ({ n: f.n, lot: f.target.lot, flip: f.target.flip, body: f.target.body, cells: f.target.cells, x0: f.target.x0, x1: f.target.x1, top: f.target.top, heat: f.heat, char: f.char, out: f.state !== 'burn', fade: f.state === 'burn' ? 1 : clamp(1 - (m.t - f.outAt) / FIRE.smoulder, 0, 1), age: m.t - f.t0 }));
  const engines = [];
  for (const e of F.engines) {
    const comeT = e.arrive - e.drive; const age = m.t;
    const from = e.park - e.way * FIRE.from; let x = null; let moving = false;
    if (age >= comeT && age < e.arrive) { const u = (age - comeT) / e.drive; x = from + (e.park - from) * (1 - (1 - u) * (1 - u)); moving = true; }
    else if (age >= e.arrive && (!e.leave || age < e.leave)) x = e.park;
    else if (e.leave && age >= e.leave && age < e.leave + e.drive) { const u = (age - e.leave) / e.drive; x = e.park + e.way * FIRE.from * u * u; moving = true; }
    if (x === null) continue;
    const f = F.fires.find((g) => g.n === e.aim); const out = e.spraying && f && !e.leave ? { from: e.park, to: clamp(mid(f.target), f.target.x0, f.target.x1), top: f.target.top } : null;
    const men = []; const out_ = !moving && x === e.park ? clamp((age - e.arrive - 0.4) / 1.2, 0, 1) * (e.leave ? clamp(1 - (age - e.leave + 1.5) / 1.5, 0, 1) : 1) : 0;
    if (out_ > 0.01) for (let i = 0; i < 2; i++) men.push({ id: `${e.id}.m${i}`, x: e.park - 0.5 + i * 0.85 + (out ? clamp(out.to - e.park, -1.2, 1.2) * 0.3 : 0), y: 0.03, dir: out ? Math.sign(out.to - e.park) || e.way : -e.way, pose: out ? (i ? 'water' : 'stand') : 'stand', look: e.men[i], t: age, phase: age, alpha: out_ });
    engines.push({ id: e.id, x, dir: e.way, y: FIRE.kerb, moving, flash: Math.floor(m.t * 4) % 2, rolled: x, spray: out, men });
  }
  return { fires, engines };
}

/** How many fires are burning now. */
export const burning = (m) => (m.fire?.fires ?? []).filter((f) => f.state === 'burn').length;

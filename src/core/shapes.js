// Geometry for the pen: turning a rough stroke into a footprint, and asking questions of a building made of several
// footprints. No drawing here. World units are floors; x to the right, y up from the street. A part is a closed outline.
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const lengthOf = (pts) => pts.reduce((n, q, i) => n + (i ? dist(pts[i - 1], q) : 0), 0);
export const signedArea = (l) => l.reduce((n, a, i) => { const b = l[(i + 1) % l.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const perimeter = (l) => l.reduce((n, a, i) => n + dist(a, l[(i + 1) % l.length]), 0);
export const box = (pts) => { let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; };

/** The stretches of x inside one outline at a height. */
function slice(l, y, out) {
  const xs = [];
  for (let i = 0; i < l.length; i++) { const a = l[i]; const b = l[(i + 1) % l.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])); }
  xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) out.push([xs[i], xs[i + 1]]); return out;
}
/** The stretches of x inside any of the parts at a height. */
export function across(parts, y) {
  const all = []; for (const p of parts) slice(p, y, all);
  if (parts.length < 2) return all;
  all.sort((a, b) => a[0] - b[0]);
  const out = []; for (const [a, b] of all) { const last = out.at(-1); if (last && a <= last[1] + 0.03) last[1] = Math.max(last[1], b); else out.push([a, b]); }
  return out;
}
export const inPart = (l, x, y) => slice(l, y, []).some(([a, b]) => x > a && x < b);
export const inside = (parts, x, y) => parts.some((p) => inPart(p, x, y));
/** Heights at which the parts' outlines cross one x. */
export function heights(parts, x) {
  const ys = [];
  for (const l of parts) for (let i = 0; i < l.length; i++) { const a = l[i]; const b = l[(i + 1) % l.length]; if ((a[0] <= x) !== (b[0] <= x)) ys.push(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])); }
  return ys;
}
/** The top of whatever is under a point (a roof, or the street). */
export function roofBelow(buildings, x, y) {
  let top = 0; for (const b of buildings) for (const h of heights(b.parts, x)) if (h <= y + 0.12 && h > top) top = h; return top;
}

// ---- tidying a stroke ----
export function resample(pts, step = 0.1) {
  const out = [pts[0]]; let last = pts[0];
  for (const p of pts.slice(1)) {
    let d = dist(last, p);
    while (d >= step) { last = [last[0] + ((p[0] - last[0]) * step) / d, last[1] + ((p[1] - last[1]) * step) / d]; out.push(last); d = dist(last, p); }
  }
  if (dist(out.at(-1), pts.at(-1)) > 0.01) out.push(pts.at(-1));
  return out;
}
function corners(p, reach = 3, sharp = 0.8) {
  const turn = p.map((_, i) => {
    if (i < reach || i >= p.length - reach) return 0;
    const a = Math.atan2(p[i][1] - p[i - reach][1], p[i][0] - p[i - reach][0]); const b = Math.atan2(p[i + reach][1] - p[i][1], p[i + reach][0] - p[i][0]);
    let d = Math.abs(b - a); if (d > Math.PI) d = Math.PI * 2 - d; return d;
  });
  const found = [0];
  for (let i = 1; i < p.length - 1; i++) {
    if (turn[i] <= sharp || i - found.at(-1) <= reach) continue;
    let most = true; for (let k = Math.max(0, i - reach); k <= Math.min(p.length - 1, i + reach) && most; k++) most = turn[k] <= turn[i];
    if (most) found.push(i);
  }
  found.push(p.length - 1); return found;
}
/** Straight stretches become straight (level or upright if nearly so); curved ones are smoothed but stay curved. */
export function tidy(raw) {
  const p = resample(raw); if (p.length < 3) return p.map((q) => q.slice());
  const cut = corners(p); const out = [];
  for (let k = 0; k + 1 < cut.length; k++) {
    let part = p.slice(cut[k], cut[k + 1] + 1);
    const a = part[0]; const b = part.at(-1); const len = dist(a, b) || 1e-6;
    // (a stroke that ends where it began has no chord to measure from)
    let bulge = 0; for (const q of part) bulge = Math.max(bulge, len < 0.4 ? dist(a, q) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / len);
    if (bulge < 0.14 + len * 0.018) part = [a, b];
    else for (let n = 0; n < 10; n++) part = part.map((q, i) => (i === 0 || i === part.length - 1 ? q : [(part[i - 1][0] + q[0] * 2 + part[i + 1][0]) / 4, (part[i - 1][1] + q[1] * 2 + part[i + 1][1]) / 4]));
    for (let i = out.length ? 1 : 0; i < part.length; i++) out.push(part[i].slice());
  }
  // a long nearly upright stretch inside a curve is ruled straight, easing into the curve at its ends
  let from = 0;
  for (let i = 1; i <= out.length; i++) {
    if (i < out.length && Math.abs(out[i][0] - out[i - 1][0]) <= Math.abs(out[i][1] - out[i - 1][1]) * 0.27) continue;
    if (i - from > 7 && Math.abs(out[i - 1][1] - out[from][1]) > 1) {
      const mid = out.slice(from, i).map((q) => q[0]).sort((m, n) => m - n)[(i - from) >> 1];
      for (let k = from; k < i; k++) { const ease = (from === 0 && k < from + 4) || (i === out.length && k > i - 5) ? 1 : Math.min(1, Math.min(k - from, i - 1 - k) / 4); out[k][0] += (mid - out[k][0]) * ease; }
    }
    from = i;
  }
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1]; const b = out[i]; if (dist(a, b) < 0.5) continue;
    const slope = Math.abs(b[1] - a[1]) / (Math.abs(b[0] - a[0]) || 1e-9);
    if (slope < 0.19) a[1] = b[1] = (a[1] + b[1]) / 2; else if (slope > 5.1) a[0] = b[0] = (a[0] + b[0]) / 2;
  }
  return out;
}

/** Something drawn nearly round is made truly round: the circle, or null if it is not nearly round. */
function roundOf(pts) {
  const q = box(pts); const area = Math.abs(signedArea(pts)); const aspect = (q.x1 - q.x0) / (q.y1 - q.y0);
  if ((4 * Math.PI * area) / perimeter(pts) ** 2 <= 0.86 || aspect <= 0.75 || aspect >= 1.33) return null;
  const R = Math.sqrt(area / Math.PI); const mx = (q.x0 + q.x1) / 2; const my = Math.max((q.y0 + q.y1) / 2, R * 0.92);
  return Array.from({ length: 72 }, (_, k) => [mx + Math.cos((k / 72) * Math.PI * 2) * R, Math.max(0, my + Math.sin((k / 72) * Math.PI * 2) * R)]);
}
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const ccw = (pts) => (signedArea(pts) < 0 ? pts.reverse() : pts);

/** Edges line up with neighbours, flat tops meet floor lines, and feet meet the street. */
function neaten(pts, buildings) {
  const b = box(pts);
  const sides = buildings.flatMap((o) => o.parts.flatMap((p) => { const q = box(p); return [q.x0, q.x1]; }));
  for (const [edge, near] of [[b.x0, (x) => x < b.x0 + 0.22], [b.x1, (x) => x > b.x1 - 0.22]]) {
    let best = null; for (const s of sides) if (Math.abs(s - edge) < 0.3 && (best === null || Math.abs(s - edge) < Math.abs(best - edge))) best = s;
    if (best !== null) for (const q of pts) if (near(q[0])) q[0] += best - edge;
  }
  const top = pts.filter((q) => q[1] > b.y1 - 0.1);
  const flat = top.length > 1 && Math.max(...top.map((q) => q[0])) - Math.min(...top.map((q) => q[0])) > (b.x1 - b.x0) * 0.55;
  if (flat && Math.abs(Math.round(b.y1) - b.y1) < 0.35 && Math.round(b.y1) > b.y0 + 0.5) for (const q of top) q[1] = Math.round(b.y1);
  return pts;
}

/**
 * What a stroke means. { kind: 'tap', x, y } or { kind: 'loop' | 'row' | 'tower' | 'outline', part }, or null.
 * A level line lays a row, an upright one raises a tower, a loop is its own shape, and anything else is a roofline that
 * drops to the street or to the roof beneath it.
 */
export function interpret(raw, buildings, tap = 0.35) {
  const length = lengthOf(raw);
  if (length < tap) return { kind: 'tap', x: raw[0][0], y: raw[0][1] };
  const b = box(raw); const w = b.x1 - b.x0; const h = b.y1 - b.y0;
  const cx = (b.x0 + b.x1) / 2;
  const seat = (x, y) => { const under = roofBelow(buildings, x, y); return under < 0.45 ? 0 : under; };
  if (h < 0.75 && w >= 1) {
    const y = raw.reduce((n, q) => n + q[1], 0) / raw.length; const base = seat(cx, y - 0.4);
    const top = Math.max(Math.round(y), Math.floor(base + 0.4) + 1);
    return { kind: 'row', part: ccw(neaten(rect(b.x0, base, b.x1, top), buildings)) };
  }
  if (w < 0.75 && h >= 1.1) {
    let base = seat(cx, b.y0 + 0.3); if (b.y0 - base > 0.9) base = Math.floor(b.y0);
    return { kind: 'tower', part: ccw(neaten(rect(cx - 0.95, base, cx + 0.95, Math.max(base + 1, Math.round(b.y1))), buildings)) };
  }
  const first = raw[0]; const last = raw.at(-1);
  const loop = length > 2.4 && dist(first, last) < Math.min(1.1, length * 0.17);
  let pts = tidy(raw).map(([x, y]) => [x, y < 0.4 ? 0 : y]);
  if (!loop) {
    const a = pts[0]; const z = pts.at(-1);
    const base = Math.min(seat(a[0], a[1]), seat(z[0], z[1]));
    if (a[1] > base + 0.05) pts.unshift([a[0], base]); if (z[1] > base + 0.05) pts.push([z[0], base]);
  }
  const q = box(pts);
  if (q.x1 - q.x0 < 0.7 || q.y1 - q.y0 < 0.6) return null;
  if (Math.abs(signedArea(pts)) < 0.5) return null;
  const circle = loop ? roundOf(pts) : null;
  if (circle) return { kind: 'loop', round: true, part: circle };
  return { kind: loop ? 'loop' : 'outline', part: ccw(neaten(pts, buildings)) };
}

// ---- the lasso: the shape you draw is the shape you get, tidied as much as you ask ----
export const TIDY = { loose: { smooth: 2, straight: 0.05, snap: 5 }, tidy: { smooth: 5, straight: 0.14, snap: 11 }, crisp: { smooth: 8, straight: 0.3, snap: 18 } };
/** Straight stretches are ruled, curves smoothed, and nearly level or upright lines made so, by the amounts in how. */
function ruled(raw, how) {
  const p = resample(raw, 0.08); if (p.length < 3) return p.map((q) => q.slice());
  const cut = corners(p, 4, 0.85); const out = [];
  for (let k = 0; k + 1 < cut.length; k++) {
    let part = p.slice(cut[k], cut[k + 1] + 1);
    const a = part[0]; const b = part.at(-1); const len = dist(a, b) || 1e-6;
    let bulge = 0; for (const q of part) bulge = Math.max(bulge, len < 0.4 ? dist(a, q) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / len);
    if (bulge < how.straight + len * how.straight * 0.12) part = [a, b];
    else for (let n = 0; n < how.smooth * 3; n++) part = part.map((q, i) => (i === 0 || i === part.length - 1 ? q : [(part[i - 1][0] + q[0] * 2 + part[i + 1][0]) / 4, (part[i - 1][1] + q[1] * 2 + part[i + 1][1]) / 4]));
    for (let i = out.length ? 1 : 0; i < part.length; i++) out.push(part[i].slice());
  }
  // a long nearly upright (or level) stretch inside a curve is ruled straight, easing into the curve at its ends
  for (const [axis, other] of [[0, 1], [1, 0]]) {
    let from = 0;
    for (let i = 1; i <= out.length; i++) {
      if (i < out.length && Math.abs(out[i][axis] - out[i - 1][axis]) <= Math.abs(out[i][other] - out[i - 1][other]) * Math.tan(((how.snap + 4) * Math.PI) / 180)) continue;
      if (i - from > 8 && Math.abs(out[i - 1][other] - out[from][other]) > 1) {
        const mid = out.slice(from, i).map((q) => q[axis]).sort((m, n) => m - n)[Math.floor((i - from) / 2)];
        for (let k = from; k < i; k++) { const ease = (from === 0 && k - from < 5) || (i === out.length && i - 1 - k < 5) ? 1 : Math.min(1, Math.min(k - from, i - 1 - k) / 5); out[k][axis] += (mid - out[k][axis]) * ease; }
      }
      from = i;
    }
  }
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1]; const b = out[i]; if (dist(a, b) < 0.5) continue;
    const angle = (Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) * 180) / Math.PI;
    if (angle < how.snap) a[1] = b[1] = (a[1] + b[1]) / 2; else if (angle > 90 - how.snap) a[0] = b[0] = (a[0] + b[0]) / 2;
  }
  return out;
}
/** A lassoed shape: a loop is closed on itself; an open line is a roofline dropped to the street. { part, round } or null. */
export function lasso(raw, level = 'tidy', circles = true) {
  const how = TIDY[level] ?? TIDY.tidy; const length = lengthOf(raw);
  const loop = dist(raw[0], raw.at(-1)) < Math.min(1.1, length * 0.18);
  const pts = ruled(raw, how).map(([x, y]) => [x, y < 0.35 ? 0 : y]);
  if (!loop) { const a = pts[0]; const b = pts.at(-1); if (a[1] > 0) pts.unshift([a[0], 0]); if (b[1] > 0) pts.push([b[0], 0]); }
  const q = box(pts); if (q.x1 - q.x0 < 0.7 || q.y1 - q.y0 < 0.6 || Math.abs(signedArea(pts)) < 0.4) return null;
  const circle = circles && loop && level !== 'loose' ? roundOf(pts) : null;
  if (circle) return { part: circle, round: true };
  // (a line with many bends in it gets the crowning windows along its top)
  return { part: ccw(pts), round: false, curved: pts.length > resample(raw, 0.2).length * 0.5 };
}

/** What a tap on empty sky adds: a floor on the roof under it, a small house by the street, or a pod in the air. */
export function tapPart(buildings, x, y) {
  const base = roofBelow(buildings, x, y); const under = base > 0 ? buildings.find((o) => heights(o.parts, x).some((h) => Math.abs(h - base) < 0.01)) : null;
  if (under && y - base < 1.7) {
    const spans = across(under.parts, base - 0.15); const span = spans.find(([a, e]) => x >= a - 0.2 && x <= e + 0.2) ?? [x - 1, x + 1];
    const wide = Math.min(2, span[1] - span[0]); const left = Math.max(span[0], Math.min(span[1] - wide, x - wide / 2));
    return { onto: under, part: rect(left, base, left + wide, base + 1) };
  }
  if (base === 0 && y < 3.2) return { part: ccw(neaten(rect(x - 1, 0, x + 1, Math.max(1, Math.round(y + 0.4))), buildings)) };
  return { part: rect(x - 1, Math.floor(y), x + 1, Math.floor(y) + 1) };
}

/** Do two parts overlap or touch? */
export function touching(a, b, near = 0.07) {
  const p = box(a); const q = box(b);
  if (p.x0 > q.x1 + near || q.x0 > p.x1 + near || p.y0 > q.y1 + near || q.y0 > p.y1 + near) return false;
  const close = (l, m) => {
    for (let i = 0; i < l.length; i++) {
      const s = l[i]; const e = l[(i + 1) % l.length]; const n = Math.max(1, Math.ceil(dist(s, e) / 0.15));
      for (let k = 0; k < n; k++) {
        const x = s[0] + ((e[0] - s[0]) * k) / n; const y = s[1] + ((e[1] - s[1]) * k) / n;
        for (const [dx, dy] of [[0, 0], [near, 0], [-near, 0], [0, near], [0, -near]]) if (inPart(m, x + dx, y + dy)) return true;
      }
    }
    return false;
  };
  return close(a, b) || close(b, a);
}

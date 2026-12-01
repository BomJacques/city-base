// Writes a layered Photoshop file (8-bit RGB), which Procreate and most painting programs open with their layers.
// Rows are packed with the simple run-length scheme the format calls PackBits. No browser needed.

/** Packs one row of bytes onto out from place o; returns the new place. */
export function packRow(row, out, o) {
  const n = row.length; let i = 0;
  while (i < n) {
    let run = 1; while (i + run < n && run < 128 && row[i + run] === row[i]) run++;
    if (run > 2) { out[o++] = 257 - run; out[o++] = row[i]; i += run; continue; }
    const from = i; while (i < n && i - from < 128 && !(i + 2 < n && row[i] === row[i + 1] && row[i] === row[i + 2])) i++;
    out[o++] = i - from - 1; for (let k = from; k < i; k++) out[o++] = row[k];
  }
  return o;
}
/** One colour of an RGBA picture (c: 0 red, 1 green, 2 blue, 3 solidity), packed: { counts per row, bytes }. */
function channel(rgba, w, h, c) {
  const counts = new Uint16Array(h); const row = new Uint8Array(w); const out = new Uint8Array(h * (w + Math.ceil(w / 128) + 2)); let o = 0;
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) row[x] = rgba[(y * w + x) * 4 + c]; const was = o; o = packRow(row, out, o); counts[y] = o - was; }
  return { counts, bytes: out.slice(0, o) };
}

function writer() {
  const chunks = []; let length = 0;
  const bytes = (b) => { chunks.push(b); length += b.length; };
  const number = (size, v) => { const b = new Uint8Array(size); for (let i = 0; i < size; i++) b[i] = Math.floor(v / 256 ** (size - 1 - i)) & 255; bytes(b); };
  return {
    bytes, u8: (v) => number(1, v), u16: (v) => number(2, v & 0xffff), u32: (v) => number(4, v >>> 0),
    text: (s) => bytes(Uint8Array.from(s, (ch) => ch.charCodeAt(0) & 255)),
    counts: (list) => { const b = new Uint8Array(list.length * 2); list.forEach((v, i) => { b[i * 2] = v >> 8; b[i * 2 + 1] = v & 255; }); bytes(b); },
    get length() { return length; },
    join() { const all = new Uint8Array(length); let at = 0; for (const c of chunks) { all.set(c, at); at += c.length; } return all; },
  };
}

/**
 * A file of width by height. layers, from the bottom up: { name, x, y, w, h, rgba (w * h * 4 bytes), hidden }.
 * flat: the whole picture as it looks, width * height * 4 bytes, for programs that show no layers.
 */
export function encodePsd(width, height, layers, flat) {
  const done = layers.map((l) => ({ ...l, name: l.name.slice(0, 255), channels: [3, 0, 1, 2].map((c) => ({ id: c === 3 ? -1 : c, ...channel(l.rgba, l.w, l.h, c) })) }));
  const info = writer(); info.u16(done.length);
  for (const l of done) {
    info.u32(l.y); info.u32(l.x); info.u32(l.y + l.h); info.u32(l.x + l.w); info.u16(4);
    for (const c of l.channels) { info.u16(c.id); info.u32(2 + c.counts.length * 2 + c.bytes.length); }
    info.text('8BIMnorm'); info.u8(255); info.u8(0); info.u8(l.hidden ? 2 : 0); info.u8(0);
    const named = Math.ceil((1 + l.name.length) / 4) * 4;
    info.u32(8 + named); info.u32(0); info.u32(0); info.u8(l.name.length); info.text(l.name); info.bytes(new Uint8Array(named - 1 - l.name.length));
  }
  for (const l of done) for (const c of l.channels) { info.u16(1); info.counts(c.counts); info.bytes(c.bytes); }
  if (info.length % 2) info.u8(0);

  const file = writer();
  file.text('8BPS'); file.u16(1); file.bytes(new Uint8Array(6)); file.u16(3); file.u32(height); file.u32(width); file.u16(8); file.u16(3);
  file.u32(0); file.u32(0); // no colour table, no extras
  file.u32(4 + info.length + 4); file.u32(info.length); file.bytes(info.join()); file.u32(0);
  const whole = [0, 1, 2].map((c) => channel(flat, width, height, c));
  file.u16(1); for (const c of whole) file.counts(c.counts); for (const c of whole) file.bytes(c.bytes);
  return file.join();
}

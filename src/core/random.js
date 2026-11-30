// Repeatable numbers: the same city looks the same every time it is opened, and in any program that follows this recipe
// (32-bit FNV-1a over the text, then a short mix; every step is unsigned 32-bit arithmetic).
export function hash32(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
/** From 0 up to (not including) 1, for the words and numbers given. */
export const unit = (...parts) => hash32(parts.join(':')) / 4294967296;
/** One of a list. */
export const pick = (list, ...parts) => list[Math.floor(unit(...parts) * list.length)];

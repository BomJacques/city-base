// A city as a file to keep: everything built, and the saved buildings. Read back with care: anything that makes no sense
// is refused and nothing is changed. No browser here.
import { toData, fromData } from './city.js';
import { readSaved } from './saved.js';

export const BACKUP_KIND = 'longland-st-city';
/** The biggest file read, in characters. A city of every bay on every row is a few million. */
export const MOST_TEXT = 40e6;

/** What goes in the file. */
export const makeBackup = (root, saved = [], when = new Date()) => ({ kind: BACKUP_KIND, version: 1, saved: when.toISOString(), city: toData(root), buildings: saved });

/** The city and saved buildings in a file's text: { city, buildings, when }, or { error: what to tell the person }. */
export function readBackup(text) {
  if (typeof text !== 'string' || text.length > MOST_TEXT) return { error: 'That file is too big for a city' };
  let data; try { data = JSON.parse(text); } catch { return { error: 'That is not a Longland St city file' }; }
  // (a city saved by the game itself, without the wrapper, is read too)
  const wrapped = data?.kind === BACKUP_KIND; const bare = data?.app === 'longland-st';
  if (!wrapped && !bare) return { error: 'That is not a Longland St city file' };
  const city = fromData(wrapped ? data.city : data);
  if (!city) return { error: 'That city file could not be read: it may come from a newer version' };
  return { city, buildings: wrapped ? readSaved(data.buildings) : [], when: wrapped && typeof data.saved === 'string' ? data.saved : null };
}

// The day set to music: three songs make one day of the street, so the sky moves with the music. Industrial Park is the
// day, from just after sunrise to late afternoon; Remembering an Oval is the evening, the light going gold, the sunset,
// dusk; Black Sol is the night, running on past the small hours to the dawn, which brings the day round again.
// Each song is stretched evenly over its hours. No audio and no browser here.
import { wrapHour } from './daylight.js';

/** The hour the first song begins at. */
export const DAY_STARTS = 7;
/** The songs in order: file, name, length in seconds, the hours it plays over (24 in all), and how much louder or
 *  quieter than the file to play it, so that they sit at one level (measured on the files themselves). */
export const TRACKS = [
  { id: 'industrial-park', title: 'Industrial Park', file: 'music/industrial-park.mp3', length: 243.0, hours: 10, gain: 0.58 },
  { id: 'remembering-an-oval', title: 'Remembering an Oval', file: 'music/remembering-an-oval.mp3', length: 192.3, hours: 4, gain: 0.44 },
  { id: 'black-sol', title: 'Black Sol', file: 'music/black-sol.mp3', length: 129.5, hours: 10, gain: 2.99 },
];
/** How long a whole day takes at the music's pace, in seconds. */
export const DAY_SECONDS = TRACKS.reduce((n, t) => n + t.length, 0);

const starts = TRACKS.reduce((list, t, i) => [...list, i ? list[i - 1] + TRACKS[i - 1].hours : 0], []);
/** The hour of the street at a moment of a song. length: the song's real length, where the browser knows it. */
export function hourAt(index, seconds, length = TRACKS[index].length) {
  const t = TRACKS[index]; const share = Math.max(0, Math.min(1, seconds / (length > 0 ? length : t.length)));
  return wrapHour(DAY_STARTS + starts[index] + share * t.hours);
}
/** Where in the songs an hour is: { index, share } (how far through that song, 0 to 1). */
export function positionOf(hour) {
  const since = wrapHour(hour - DAY_STARTS);
  let index = TRACKS.length - 1; for (let i = 0; i < TRACKS.length; i++) if (since < starts[i] + TRACKS[i].hours) { index = i; break; }
  return { index, share: Math.max(0, Math.min(0.9999, (since - starts[index]) / TRACKS[index].hours)) };
}

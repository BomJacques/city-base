// The songs behind the street. One audio element plays them in turn; the day follows where it is (see core/musicday.js).
// Where the page is served over the web the sound goes through Web Audio, so that each song can be set to the same level
// (iPads ignore an element's own volume) and so that a film can carry it. Opened from a file it plays plainly.
import { TRACKS, hourAt, positionOf } from './core/musicday.js';

const VOLUME = 0.8;

export function createMusic() {
  const el = new Audio(); el.preload = 'auto';
  let ctx = null; let gain = null; let sink = null; let index = 0; let want = false; let failed = false; let seekTo = 0; let resume = false;
  const level = () => { const g = TRACKS[index].gain * VOLUME; if (gain && ctx) gain.gain.setTargetAtTime(g, ctx.currentTime, 0.05); else el.volume = Math.min(1, g); };
  function connect() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (ctx || !AC || !/^https?:$/.test(location.protocol)) return;
    try { ctx = new AC(); const from = ctx.createMediaElementSource(el); gain = ctx.createGain(); sink = ctx.createMediaStreamDestination(); from.connect(gain); gain.connect(ctx.destination); gain.connect(sink); }
    catch { ctx = null; gain = null; sink = null; }
  }
  function load(i, share) { index = i; seekTo = share; el.src = TRACKS[i].file; level(); }
  function go() { const p = el.play(); p?.catch?.((e) => { if (e?.name !== 'AbortError') failed = true; }); }
  el.addEventListener('loadedmetadata', () => { if (seekTo > 0 && Number.isFinite(el.duration)) el.currentTime = seekTo * el.duration; seekTo = 0; });
  el.addEventListener('ended', () => { if (!want) return; load((index + 1) % TRACKS.length, 0); go(); });
  el.addEventListener('error', () => { failed = true; });
  return {
    /** Starts, or carries on, at an hour of the day (from a tap: browsers will not start sound otherwise). */
    play(hour) {
      failed = false; want = true; connect(); ctx?.resume?.();
      const at = positionOf(hour);
      if (at.index !== index || !el.src) load(at.index, at.share);
      else if (Number.isFinite(el.duration) && el.duration > 0) el.currentTime = at.share * el.duration; else seekTo = at.share;
      level(); go();
    },
    pause() { want = false; resume = false; el.pause(); },
    /** The hour the music is at: a number while it plays, null while it starts or waits, undefined where it cannot play
     *  (the clock then goes on by itself). */
    hour() {
      if (failed) return undefined;
      if (!want || el.paused || el.seeking || el.readyState < 2) return null;
      return hourAt(index, el.currentTime, Number.isFinite(el.duration) ? el.duration : undefined);
    },
    title: () => (want && !failed ? TRACKS[index].title : ''),
    /** A page put away stops the sound, and brings it back when seen again. */
    hide(away) { if (away) { if (want && !el.paused) { resume = true; el.pause(); } } else if (resume) { resume = false; go(); } },
    /** The sound as a stream, for a film (only where it goes through Web Audio). */
    stream: () => sink?.stream ?? null,
    state: () => ({ want, failed, index, paused: el.paused, routed: !!gain, time: el.currentTime }),
  };
}

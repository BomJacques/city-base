// Sound for the street, made as it plays with the browser's Web Audio (no sound files): a bed of traffic, wind and crickets
// that swells and fades with the levels given (core/soundmix.js), and little one-off sounds on top: birds, a magpie, a dog,
// the knock of a hammer, a plop when something goes down. The browser only lets sound begin after a tap, so it starts on the
// first one. Everything also goes to a stream, so that a film can carry it.
import { QUIET } from './core/soundmix.js';

const WITH = { traffic: 0.2, wind: 0.045, crickets: 0.03, plane: 0.07 };
const rand = (a, b) => a + Math.random() * (b - a);

export function createAudio() {
  let ctx = null; let master = null; let compressor = null; let recorded = null; let on = true; let timer = 0; let levels = { ...QUIET }; let nextKnock = 0; const beds = {};

  /** A looping bed of noise. kind: white, or brown (deep, like distant traffic). */
  const buffers = {};
  function noise(kind) {
    if (!buffers[kind]) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const data = buffer.getChannelData(0); let last = 0;
      for (let i = 0; i < data.length; i++) { const white = Math.random() * 2 - 1; if (kind === 'brown') { last = (last + 0.02 * white) / 1.02; data[i] = last * 3.5; } else data[i] = white; }
      buffers[kind] = buffer;
    }
    const source = ctx.createBufferSource(); source.buffer = buffers[kind]; source.loop = true; source.start(); return source;
  }
  const level = (initial = 0) => { const g = ctx.createGain(); g.gain.value = initial; return g; };

  function build() {
    const Context = window.AudioContext ?? window.webkitAudioContext; if (!Context) return false;
    ctx = new Context(); master = level(on ? 0.7 : 0); compressor = ctx.createDynamicsCompressor(); master.connect(compressor); compressor.connect(ctx.destination);
    // traffic: deep noise, a little unsteady
    const traffic = level(); const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 360; noise('brown').connect(low); low.connect(traffic); traffic.connect(master); beds.traffic = traffic;
    // wind: noise through a band that wanders
    const wind = level(); const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 520; band.Q.value = 0.5; noise('white').connect(band); band.connect(wind); wind.connect(master); beds.wind = wind;
    const drift = ctx.createOscillator(); drift.frequency.value = 0.08; const depth = level(240); drift.connect(depth); depth.connect(band.frequency); drift.start();
    // a plane going over: a low rumble and a drone
    const plane = level(); const rumble = ctx.createBiquadFilter(); rumble.type = 'lowpass'; rumble.frequency.value = 170; noise('brown').connect(rumble); rumble.connect(plane);
    const drone = ctx.createOscillator(); drone.frequency.value = 84; drone.type = 'sine'; const droneLevel = level(0.25); drone.connect(droneLevel); droneLevel.connect(plane); drone.start(); plane.connect(master); beds.plane = plane;
    // crickets: a high note, switched on and off very fast, in bursts
    const crickets = level(); const carrier = ctx.createOscillator(); carrier.frequency.value = 4350; const pulse = level(0.35); const quick = ctx.createOscillator(); quick.type = 'square'; quick.frequency.value = 23;
    const quickDepth = level(0.35); quick.connect(quickDepth); quickDepth.connect(pulse.gain); const burst = level(0.5); const slow = ctx.createOscillator(); slow.frequency.value = 0.7; const slowDepth = level(0.5); slow.connect(slowDepth); slowDepth.connect(burst.gain);
    carrier.connect(pulse); pulse.connect(burst); burst.connect(crickets); crickets.connect(master); for (const o of [carrier, quick, slow]) o.start(); beds.crickets = crickets;
    timer = setInterval(tick, 250); return true;
  }

  /** A short sound: a note that slides from one pitch to another, or a burst of noise through a filter. */
  function note(from, to, seconds, volume, type = 'sine', pan = 0) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, ctx.currentTime); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), ctx.currentTime + seconds);
    const g = level(0); g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(volume, ctx.currentTime + Math.min(0.02, seconds / 4)); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    o.connect(g); if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(master); } else g.connect(master);
    o.start(); o.stop(ctx.currentTime + seconds + 0.05);
  }
  function burst(seconds, volume, frequency, q = 1) {
    const source = noise('white'); const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = frequency; band.Q.value = q; const g = level(0);
    g.gain.setValueAtTime(volume, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds); source.connect(band); band.connect(g); g.connect(master); source.stop(ctx.currentTime + seconds + 0.05);
  }
  const chirp = () => { const f = rand(2300, 4600); const pan = rand(-0.8, 0.8); for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++) setTimeout(() => ctx && note(f, f * rand(0.7, 1.5), rand(0.06, 0.12), 0.05, 'sine', pan), i * 120); };
  const warble = () => { const f = rand(620, 820); for (let i = 0; i < 6; i++) setTimeout(() => ctx && note(f * rand(0.9, 1.5), f * rand(0.8, 1.7), 0.16, 0.07, 'triangle', -0.3), i * 170); };
  const bark = () => { for (let i = 0; i < 2; i++) setTimeout(() => { if (!ctx) return; note(rand(260, 330), 170, 0.14, 0.05, 'sawtooth', 0.6); burst(0.1, 0.05, 700, 2); }, i * 260); };

  /** Every quarter of a second: the one-off sounds the levels call for. */
  function tick() {
    if (!ctx || !on || ctx.state !== 'running') return;
    if (Math.random() < levels.birds * 0.5) chirp();
    if (Math.random() < levels.magpie * 0.06) warble();
    if (Math.random() < levels.dog * 0.012) bark();
    if (levels.hammer > 0.05 && ctx.currentTime > nextKnock) { burst(0.07, 0.1 * levels.hammer, 1900, 5); setTimeout(() => ctx && burst(0.05, 0.06 * levels.hammer, 1500, 5), 130); nextKnock = ctx.currentTime + rand(0.7, 1.6); }
  }
  const apply = () => { if (!ctx) return; for (const [name, g] of Object.entries(beds)) g.gain.setTargetAtTime((levels[name] ?? 0) * WITH[name], ctx.currentTime, 0.5); };

  return {
    /** Starts, or carries on, from a tap (the browser will not before). */
    start() { if (!ctx && !build()) return; if (ctx.state === 'suspended' && on && !document.hidden) ctx.resume().catch(() => {}); },
    get on() { return on; },
    set on(v) {
      on = !!v; if (!ctx) return; master.gain.setTargetAtTime(on ? 0.7 : 0, ctx.currentTime, 0.15);
      if (on) { ctx.resume().catch(() => {}); apply(); } else setTimeout(() => { if (!on && ctx) ctx.suspend().catch(() => {}); }, 400);
    },
    /** The sounds of the moment, each 0 to 1 (see soundmix.js). */
    set levels(l) { levels = { ...QUIET, ...l }; apply(); },
    /** Stops while the page is out of sight. */
    hide(hidden) { if (!ctx) return; if (hidden) ctx.suspend().catch(() => {}); else if (on) ctx.resume().catch(() => {}); },
    /** A sound for something done: 'build', 'erase', or 'tap'. */
    pop(kind) {
      if (!ctx || !on || ctx.state !== 'running') return;
      if (kind === 'build') note(rand(380, 440), rand(560, 660), 0.09, 0.06); else if (kind === 'erase') { burst(0.12, 0.09, 420, 0.8); note(200, 90, 0.12, 0.05); } else note(600, 520, 0.05, 0.03);
    },
    /** A stream of everything heard, for a film to carry (or null where the browser cannot). */
    stream() {
      this.start(); if (!ctx) return null;
      if (!recorded && ctx.createMediaStreamDestination) { recorded = ctx.createMediaStreamDestination(); compressor.connect(recorded); }
      return recorded?.stream ?? null;
    },
    get running() { return !!ctx && ctx.state === 'running'; },
    close() { clearInterval(timer); ctx?.close(); ctx = null; },
  };
}

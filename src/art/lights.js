// What shines after dark, drawn in white on nothing so that the game can colour it and add it to what is behind: a
// soft glow, the same broken into dots as in a printed picture, a headlamp's beam and the moon.
export function drawLights(DRAW) {
  const radial = (g, x, y, r, stops) => { const c = g.c; const grd = c.createRadialGradient(x, y, 0, x, y, r); for (const [at, a] of stops) grd.addColorStop(at, `rgba(255, 255, 255, ${a})`); c.fillStyle = grd; c.fillRect(x - r, y - r, r * 2, r * 2); };
  DRAW.glow = (g) => radial(g, 0.5, 0.5, 0.5, [[0, 1], [0.25, 0.62], [0.55, 0.22], [1, 0]]);
  DRAW['glow-dots'] = (g) => {
    // dots on a slanting grid, shrinking towards the edge
    const gap = 0.062;
    for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
      const x = 0.5 + (i - j) * gap * 0.707; const y = 0.5 + (i + j) * gap * 0.707; const far = Math.hypot(x - 0.5, y - 0.5) / 0.5;
      if (far < 0.98) g.disc(x, y, gap * 0.52 * (1 - far) + 0.002, `rgba(255, 255, 255, ${0.9 - far * 0.35})`);
    }
  };
  DRAW.beam = (g) => {
    const c = g.c; c.save(); c.beginPath(); c.moveTo(0, 0.22); c.lineTo(2.2, 0.0); c.lineTo(2.2, 0.6); c.lineTo(0, 0.34); c.closePath(); c.clip();
    const grd = c.createLinearGradient(0, 0, 2.2, 0); grd.addColorStop(0, 'rgba(255, 255, 255, 0.85)'); grd.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)'); grd.addColorStop(1, 'rgba(255, 255, 255, 0)'); c.fillStyle = grd; c.fillRect(0, 0, 2.2, 0.6); c.restore();
  };
  DRAW.moon = (g) => { radial(g, 0.5, 0.5, 0.5, [[0, 0.34], [0.5, 0.1], [1, 0]]); g.disc(0.5, 0.5, 0.2, '#ffffff'); for (const [x, y, r] of [[0.44, 0.44, 0.045], [0.57, 0.54, 0.06], [0.47, 0.6, 0.028]]) g.disc(x, y, r, 'rgba(176, 186, 214, 0.55)'); };
}

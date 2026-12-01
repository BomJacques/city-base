// What shines after dark, drawn in white on nothing so that the game can colour it and add it to what is behind: a
// soft glow, a headlamp's beam, the moon, and the sun's disc.
export function drawLights(DRAW) {
  const radial = (g, x, y, r, stops) => { const c = g.c; const grd = c.createRadialGradient(x, y, 0, x, y, r); for (const [at, a] of stops) grd.addColorStop(at, `rgba(255, 255, 255, ${a})`); c.fillStyle = grd; c.fillRect(x - r, y - r, r * 2, r * 2); };
  DRAW.glow = (g) => radial(g, 0.5, 0.5, 0.5, [[0, 1], [0.25, 0.62], [0.55, 0.22], [1, 0]]);
  DRAW.beam = (g) => {
    const c = g.c; c.save(); c.beginPath(); c.moveTo(0, 0.22); c.lineTo(2.2, 0.0); c.lineTo(2.2, 0.6); c.lineTo(0, 0.34); c.closePath(); c.clip();
    const grd = c.createLinearGradient(0, 0, 2.2, 0); grd.addColorStop(0, 'rgba(255, 255, 255, 0.85)'); grd.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)'); grd.addColorStop(1, 'rgba(255, 255, 255, 0)'); c.fillStyle = grd; c.fillRect(0, 0, 2.2, 0.6); c.restore();
  };
  DRAW.sun = (g) => radial(g, 0.5, 0.5, 0.5, [[0, 1], [0.78, 1], [0.86, 0.9], [1, 0]]);
  DRAW.moon = (g) => { radial(g, 0.5, 0.5, 0.5, [[0, 0.34], [0.5, 0.1], [1, 0]]); g.disc(0.5, 0.5, 0.2, '#ffffff'); for (const [x, y, r] of [[0.44, 0.44, 0.045], [0.57, 0.54, 0.06], [0.47, 0.6, 0.028]]) g.disc(x, y, r, 'rgba(176, 186, 214, 0.55)'); };
}

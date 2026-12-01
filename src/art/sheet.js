// Paints one sheet for painting over (see core/sheets.js for where everything goes): a backdrop to see pale pieces
// against, the stand-ins as the game shows them, an empty layer to paint on, and a guide on top.
import { PIECES } from '../core/pieces.js';
import { lotColours } from '../core/lots.js';
import { paintPiece } from './standin.js';
import { paintScene } from './distance.js';
import { encodePsd } from '../core/psd.js';
import { SHEET, CELL, FAR, TEST, BACKGROUNDS } from '../core/sheets.js';

export const LAYERS = ['Backdrop (hide before export)', 'Stand-ins (hide before export)', 'Paint here', 'Guide (hide before export)'];
const BACKDROP = '#93a3a6'; const INK = '#14161f';
/** The key colours proposed in the plan: paint with these where the game is to choose the colour. */
export const KEYS = [['#ff0000', 'Wall or body'], ['#00ff00', 'Trim'], ['#0000ff', 'Accent'], ['#00ffff', 'Roof, metal'], ['#ffff00', 'Glass'], ['#ff00ff', 'Lamps, lit'], ['#000000', 'Lines, deep shade'], ['#ffffff', 'Highlights']];

/** Colours to show the pieces the game colours in, so that they can be recognised. */
function sample(name) {
  const is = (re) => re.test(name);
  if (lotColours(name)) return lotColours(name)[0];
  if (is(/^p-(head|fore|shin-bare|leg-front-bare)/)) return '#e2ab84';
  if (is(/^p-hair/)) return '#7a5535';
  if (is(/^p-(torso|upper)/)) return '#5f8fb4';
  if (is(/^p-(thigh|shin|skirt|leg)/)) return '#56607a';
  if (is(/helmet/)) return '#c05a4e';
  if (is(/^(car-|ride-)/)) return '#6f93ad';
  if (is(/^pc-(base|front-base)/)) return '#4673b8';
  if (is(/awning|hood-canvas|blind/)) return '#8a3d3c';
  if (is(/^pitch-/)) return '#b5563b';
  if (is(/wall-board|wall-fibro/)) return '#efe3bf';
  if (is(/brick/)) return '#b4674c';
  if (is(/flats|core-top/)) return '#cf957b';
  if (is(/office|mast|fin|podium/)) return '#9aa3a8';
  return '#c3ad8a';
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/** One stand-in at the size it is to be painted. */
function standIn(q) {
  const p = PIECES[q.name]; const one = canvas(q.w, q.h); const o = one.getContext('2d'); o.scale(q.w / p.w, q.h / p.h); paintPiece(o, q.name);
  if (p.tint) {
    const shape = canvas(q.w, q.h); shape.getContext('2d').drawImage(one, 0, 0);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'multiply'; o.fillStyle = sample(q.name); o.fillRect(0, 0, q.w, q.h); o.globalCompositeOperation = 'destination-in'; o.drawImage(shape, 0, 0);
  }
  return one;
}
/** Lettering that reads on anything: dark with a pale edge. */
function words(c, text, x, y, size, wide, weight = 600) {
  c.font = `${weight} ${size}px "Segoe UI", -apple-system, sans-serif`; c.textBaseline = 'alphabetic';
  c.lineJoin = 'round'; c.lineWidth = Math.max(4, size * 0.22); c.strokeStyle = 'rgba(255, 255, 255, 0.92)'; c.strokeText(text, x, y, wide); c.fillStyle = INK; c.fillText(text, x, y, wide);
}
const TILES = { x: 'repeats sideways', y: 'repeats upward', xy: 'repeats both ways' };

function guide(c, sheet, title) {
  words(c, `Longland St  ·  ${title}`, 40, 92, 62, 2300, 700);
  words(c, 'Paint on "Paint here". Before saving the picture, hide the Backdrop, Stand-ins and Guide layers.', 40, 150, 32, 2300, 500);
  const scales = new Set(sheet.pieces.map((q) => q.scale ?? 1)); const scale = scales.size === 1 ? [...scales][0] : 0;
  const size = scale === 1 ? 'One block is 512 pixels.' : scale ? `Painted ${scale} times larger: one block is ${512 * scale} pixels.` : 'Small pieces are drawn larger.';
  words(c, sheet.name === BACKGROUNDS[1] ? 'Distant scenery is painted in the colours you want to see.' : `${size} Paint inside the boxes. Nothing moves once published.`, 40, 198, 32, 2300, 500);
  if (sheet.name !== BACKGROUNDS[1]) {
    words(c, 'Key colours (a first proposal, for what the game should colour):', 2440, 70, 30, 1600, 600);
    KEYS.forEach(([colour, name], i) => { const x = 2440 + (i % 4) * 400; const y = 96 + Math.floor(i / 4) * 70; c.fillStyle = '#ffffff'; c.fillRect(x - 3, y - 3, 58, 58); c.fillStyle = colour; c.fillRect(x, y, 52, 52); words(c, name, x + 66, y + 37, 28, 320, 500); });
  }
  for (const q of sheet.pieces) {
    if (q.retired) continue;
    // (the box is drawn just outside the piece, so that nothing inside is covered)
    c.setLineDash([]); c.lineWidth = 2; c.strokeStyle = 'rgba(255, 255, 255, 0.9)'; c.strokeRect(q.x - 4, q.y - 4, q.w + 8, q.h + 8); c.strokeStyle = INK; c.strokeRect(q.x - 2, q.y - 2, q.w + 4, q.h + 4);
    if (q.cells) { const [col, row, cols, rows] = q.cells; c.setLineDash([6, 10]); c.strokeStyle = 'rgba(20, 22, 31, 0.28)'; c.strokeRect(col * CELL + 1, row * CELL + 1, cols * CELL - 2, rows * CELL - 2); c.setLineDash([]); }
    if (q.tile) {
      c.setLineDash([14, 10]); c.lineWidth = 5; c.strokeStyle = '#e8590c'; c.beginPath();
      if (q.tile.includes('x')) for (const x of [q.x - 9, q.x + q.w + 9]) { c.moveTo(x, q.y); c.lineTo(x, q.y + q.h); }
      if (q.tile.includes('y')) for (const y of [q.y - 9, q.y + q.h + 9]) { c.moveTo(q.x, y); c.lineTo(q.x + q.w, y); }
      c.stroke(); c.setLineDash([]);
    }
    if (q.pivot) {
      const x = q.x + q.pivot[0]; const y = q.y + q.pivot[1];
      for (const [colour, wide] of [['#ffffff', 6], ['#e0131a', 2.5]]) { c.strokeStyle = colour; c.lineWidth = wide; c.beginPath(); c.moveTo(x - 16, y); c.lineTo(x + 16, y); c.moveTo(x, y - 16); c.lineTo(x, y + 16); c.stroke(); c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.stroke(); }
    }
    const wide = q.cells ? q.cells[2] * CELL - q.x + q.cells[0] * CELL - 8 : SHEET - q.x - 40;
    words(c, q.name, q.x, q.y + q.h + 28, q.scene ? 30 : 22, wide, 700);
    const notes = [q.units ? '' : `${q.blocks[0]} × ${q.blocks[1]}`, q.tint ? 'game colours it' : '', q.tile ? TILES[q.tile] : '', q.glass ? 'glass lights up' : ''].filter(Boolean).join(' · ');
    if (notes) words(c, notes, q.x, q.y + q.h + 51, 18, wide, 500);
  }
}

/** The part of a layer that holds anything. */
function trimmed(name, source) {
  const { width: w, height: h } = source; const data = source.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w; let y0 = h; let x1 = 0; let y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; if (y >= y1) y1 = y + 1; }
  if (x1 <= x0) return { name, x: 0, y: 0, w, h, rgba: data };
  return { name, x: x0, y: y0, w: x1 - x0, h: y1 - y0, rgba: source.getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data };
}

/** { psd: the file's bytes, small: a little picture of the sheet } for one sheet of the layout. */
export function paintSheet(sheet, size = 480) {
  const make = () => { const c = canvas(SHEET, SHEET); return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [back, b] = make(); b.fillStyle = BACKDROP; b.fillRect(0, 0, SHEET, SHEET);
  const [stand, s] = make();
  for (const q of sheet.pieces) {
    if (q.retired) continue;
    if (q.scene) s.drawImage(paintScene(q.name, FAR), q.x, q.y, q.w, q.h); else s.drawImage(standIn(q), q.x, q.y);
  }
  const [top, t] = make(); const [kind, own] = [sheet.folder.slice(2), sheet.file.split('/')[1]]; guide(t, sheet, kind === own ? own : `${kind}  ·  ${own}`);
  const [flat, f] = make(); for (const layer of [back, stand, top]) f.drawImage(layer, 0, 0);
  const empty = new Uint8Array(SHEET * SHEET * 4);
  const layers = [{ name: LAYERS[0], x: 0, y: 0, w: SHEET, h: SHEET, rgba: b.getImageData(0, 0, SHEET, SHEET).data }, trimmed(LAYERS[1], stand), { name: LAYERS[2], x: 0, y: 0, w: SHEET, h: SHEET, rgba: empty }, trimmed(LAYERS[3], top)];
  const psd = encodePsd(SHEET, SHEET, layers, f.getImageData(0, 0, SHEET, SHEET).data);
  const small = canvas(size, size); small.getContext('2d').drawImage(flat, 0, 0, size, size);
  for (const c of [back, stand, top, flat]) c.width = c.height = 0;
  return { psd, small: small.toDataURL('image/png'), test: sheet.name === TEST[1] };
}

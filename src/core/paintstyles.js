// The styles a house is painted in (see painted.js). Kept apart so the street's palette can list them. No drawing here.
import { LOTS } from './lots.js';

/** The styles a house is painted in: the post-war houses of the street (RESEARCH-houses.md), as materials and ways of
 *  building rather than whole stamps. raised: rooms painted in it stand up on stumps. storeys: a roof painted over a room
 *  gives a second storey under it. roofKind: hip, gable (a gable end faces the street) or low (a low hip). */
export const PAINT_STYLES = [
  { kind: 'house-timber', name: 'Timber 50s', wall: 'wall-board', roof: '#b5563b', roofKind: 'hip', windows: ['win-pair', 'win-sash'] },
  { kind: 'house-fibro', name: 'Fibro 50s', wall: 'wall-fibro', roof: '#aeb6ba', roofKind: 'gable', windows: ['win-louvre', 'win-slider'] },
  { kind: 'house-highset', name: 'High-set 40s', wall: 'wall-board', roof: '#aeb6ba', roofKind: 'hip', windows: ['win-sash', 'win-pair'], raised: true },
  { kind: 'house-triple', name: 'Triple 60s', wall: 'wall-brick', roof: '#b5563b', roofKind: 'hip', windows: ['win-slider', 'win-pair'] },
  { kind: 'house-modern', name: 'Modern 60s', wall: 'wall-brick', roof: '#7d5240', roofKind: 'low', windows: ['win-slider'] },
  { kind: 'house-brick', name: 'Brick 70s', wall: 'wall-brick', roof: '#7d5240', roofKind: 'hip', windows: ['win-slider', 'win-pair'] },
  { kind: 'house-upstairs', name: 'Upstairs 70s', wall: 'wall-brick', roof: '#7d5240', roofKind: 'hip', windows: ['win-slider', 'win-pair'], storeys: 2 },
  { kind: 'house-queenslander', name: 'Queenslander', wall: 'wall-board', roof: '#aeb6ba', roofKind: 'hip', windows: ['win-sash', 'win-shutter'], raised: true },
  { kind: 'house-duplex', name: 'Duplex 70s', wall: 'wall-brick', roof: '#7d5240', roofKind: 'hip', windows: ['win-slider', 'win-pair'] },
].map((s) => ({ ...s, colours: LOTS[s.kind][5] }));
export const PAINT_KINDS = PAINT_STYLES.length;

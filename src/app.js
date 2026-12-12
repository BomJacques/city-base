// Longland St: the page, the tools, saving, and the loop that draws.
import { grown, hasBuilt, insideCity, coversColumn, coversLot, createCity, setDrawn, styleFor, cellAt, key, inside, addBlock, removeBlock, clearAll, setPref, toData, fromData, WIDTH, HEIGHT, LAYERS, SUPPORT_CHOICES, DRAWN_KINDS, SKETCH_KINDS, SKETCH_STYLE_COUNT } from './core/city.js';
import { isAdd } from './core/adds.js';
import { paintAt, eraseAt, rowAt, colAt, isPainted, COL, ROWS, PAINT_STYLES } from './core/painted.js';
import { drawAddition, autoAdd, addToHouse, messHouse, houseAt, buildingAt, isHouseAction, isMessAction } from './core/house.js';
import { GROUPS, isTree, pieceOf, isYard, yardSpot, PAINTS, NAME_LONGEST, isAction, shopAt, nameShop, isKind, isShop, groupOf, tradeOf, painted, stand, box as thingBox, snap, placeAt, lotPlace, lotBlocked, signAt, writeSign, spacing, thingAt, ownAt, addThing, turnThing, moveThing, removeThing, openShop } from './core/street.js';
import { isLot, isPark, lotColours, widthOf, trimOf, LOTS } from './core/lots.js';
import { createPictures } from './art/pictures.js';
import { BLUR_CHOICES, BACK_BLUR, FAR_BLUR, layerCamera, simplify, used, furthest, RISE, SCALE } from './core/layers.js';
import { drawnAt, turnDrawn, removeDrawn, retidy, under } from './core/drawn.js';
import { fitAt, cycleFit } from './core/walls.js';
import { FILL_SETTINGS, heldAt, heldBox, cycleHeld } from './core/infill.js';
import { capture, captureDrawn, stamp, fits, footprint, readSaved, MOST_SAVED } from './core/saved.js';
import { TIDY, box } from './core/shapes.js';
import { DRAWN_STYLES, canvasOf, plan, paintBuilding, frameOf } from './art/drawn.js';
import { SKETCH_STYLES } from './art/sketched.js';
import { createDrawnLayer } from './drawlayer.js';
import { STYLES, FAMILIES, FAMILY_IDS, LINK_NAMES, TRADES } from './core/styles.js';
import { dress, detailAt, cycleDetail, cycleSection, cycleLink, messSection } from './core/dress.js';
import { linkAt } from './core/links.js';
import { planSupports } from './core/scaffold.js';
import { createHistory } from './core/history.js';
import { followBox, zoomToward, boxCentre, clampCamera, startCamera, fitCamera, toWorld, toScreen, zoomAt, LEVELS, levelZoom, levelCamera, levelAt } from './core/camera.js';
import { sceneAt } from './core/distance.js';
import { createDistance } from './art/distance.js';
import { WRAP, wrapState, SITE_TIME, supportDone, POP_IN, POP_OUT } from './core/sequence.js';
import { exampleStreet, bigCity } from './core/examples.js';
import { PIECES } from './core/pieces.js';
import { paintPiece } from './art/standin.js';
import { buildAtlas, buildMoving } from './art/atlas.js';
import { createSigns } from './art/signs.js';
import { makeBackup, readBackup } from './core/backup.js';
import { createRenderer, rgb } from './render/gl.js';
import { drawScene } from './render/scene.js';
import { attachInput } from './input.js';
import { createGaze } from './gaze.js';
import { HOLDS } from './core/dwell.js';
import { stepBrawl, brawlView, startBrawl } from './core/brawl.js';
import { homesOf, stepResidents, parkedCars } from './core/residents.js';
import { PACES, createMotion, worldOf, step as stepMotion, noticed, folk, crew } from './core/motion.js';
import { createMovers } from './render/moving.js';
import { createMusic } from './music.js';
import { evolveStep, EVOLVE_PACES, EVOLVE_NAMES } from './core/evolve.js';
import { stepFire, fireTargets, lightFire, applyBurnt, fireView } from './core/fire.js';
import { stepClean, ruinTargets, sendDozer, clearChanges, cleanView } from './core/cleanup.js';
import { DAY_SECONDS } from './core/musicday.js';
import { daylight, closedAt, wrapHour, clockText, CHOICES, MORNING, HOUR_TAKES } from './core/daylight.js';
import { createNight } from './render/night.js';
import { createSides } from './render/sidestreet.js';
import { population } from './core/population.js';
import { setAside, sideStreets, inGap } from './core/sidestreet.js';

const STORE = 'longlandst.v1';
/** Saved buildings are kept apart from the street, so that starting again leaves them. */
const STORE_SAVED = 'longlandst.saved';
/** What Build can put down: a building that grows, a way of choosing one, or a saved building. (Parks is a short way to
 *  the Street tool's park things.) */
const STYLE_CHOICES = [...FAMILY_IDS, 'height', 'surprise', 'saved'];
const CHOICE_NAMES = { height: 'By height', surprise: 'Surprise', saved: 'Saved', parks: 'Parks', ...Object.fromEntries(FAMILY_IDS.map((id) => [id, FAMILIES[id].name])) };
const MENU = [...FAMILY_IDS, 'parks', 'height', 'surprise', 'saved'];
/** The Build row in labelled sections: what you build with, and the quick ways of building. */
const MENU_SECTIONS = [['Buildings', FAMILY_IDS], ['Places', ['parks']], ['Quick ways', ['height', 'surprise', 'saved']]];
/** The Street rows in labelled sections, so nothing is one long row of the same kind of button. */
const STREET_SECTIONS = (() => {
  const by = (ids) => ids.map((id) => GROUPS.find((g) => g.id === id)).filter((g) => g && !g.hidden);
  const named = [['Shops', ['shop']], ['House and yard', ['house', 'add', 'mess', 'yard']], ['Street', ['path', 'tall', 'road']], ['Places', ['park', 'place']]];
  const used = new Set(named.flatMap(([, ids]) => ids)); const rest = GROUPS.filter((g) => !g.hidden && !used.has(g.id));
  return named.map(([name, ids], i) => [name, [...by(ids), ...(i === named.length - 1 ? rest : [])]]);
})();
/** What the three old buttons have become. */
const WAS = { brick: 'business', flats: 'home', office: 'business' };
/** What each growing building turns into, said when it is chosen. */
const GROWS = { home: 'Homes: a house, units at 3 floors, flats from 4, a tower from 8', business: 'Business: shops, a commercial building at 3 floors, offices from 6', health: 'Health: a surgery, a medical centre at 3 floors, a hospital from 5' };
const TOOLS = ['build', 'street', 'change', 'erase', 'move'];
/** The play modes: three ways of building on the same street. */
const MODES = [['blocks', 'Blocks'], ['pen', 'Pen'], ['quick', 'Quick']];
const HINTS = {
  blocks: 'Tap above the street to build.<br>Drag to lay several. Two fingers move and zoom.',
  pen: 'Draw round a shape and it fills with building.<br>An open line drops to the street. Tap a building for new windows.<br>Loose, Tidy and Crisp set how neat it comes out.',
  gaze: 'Choose a spot above the street to build.<br>The arrows move the view. Rest stops choosing, to look around.',
  quick: 'Tap: a small house, or another floor on a roof.<br>Level line: a row. Upright line: a tower.<br>Any other line: a roofline. Loop: that shape.',
};
/** What the Change tool can tap through, a section at a time. */
const KINDS = [['facade', 'Facade'], ['windows', 'Windows'], ['top', 'Top'], ['balcony', 'Balconies'], ['ground', 'Ground'], ['colour', 'Colour'], ['wear', 'Wear'], ['save', 'Save']];
const clock = () => performance.now() / 1000;
/** Eye gaze: off, the device clicks, or look and hold. */
const GAZE_MODES = [['off', 'Off'], ['device', 'Device clicks'], ['dwell', 'Look and hold']];
const GAZE_ZOOM = 96; // the smallest a block is shown when eye gaze comes on, so that one is easy to look at
/** How busy the street is. */
const PACE_CHOICES = [['still', 'Still'], ['calm', 'Calm'], ['steady', 'Steady'], ['busy', 'Busy']];
const DEPTHS = [...Array(LAYERS).keys()];
const DEPTH_NAMES = ['Front layer', 'Second layer', 'Third layer: less detail', 'Fourth layer: nearly silhouettes', 'Back layer: nearly silhouettes'];

const icon = (d) => `<svg class="icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  undo: icon('<path d="M9 7 4 12l5 5"/><path d="M4 12h10a5 5 0 0 1 0 10h-2"/>'), redo: icon('<path d="m15 7 5 5-5 5"/><path d="M20 12H10a5 5 0 0 0 0 10h2"/>'),
  menu: icon('<path d="M4 7h16M4 12h16M4 17h16"/>'), plus: icon('<path d="M12 5v14M5 12h14"/>'), minus: icon('<path d="M5 12h14"/>'),
  street: icon('<path d="M3 20h18M7 20V9M17 20v-6"/><circle cx="7" cy="6" r="3"/><path d="M14 14h6l-1-4h-4Z"/>'),
  fit: icon('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'), fill: icon('<path d="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5"/>'), build: icon('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 8v8M8 12h8"/>'),
  change: icon('<path d="M4 9a8 8 0 0 1 13.5-3.5L20 8M20 3v5h-5M20 15a8 8 0 0 1-13.5 3.5L4 16M4 21v-5h5"/>'),
  erase: icon('<path d="m7 20-4-4a2 2 0 0 1 0-3l9-9a2 2 0 0 1 3 0l5 5a2 2 0 0 1 0 3l-8 8Z"/><path d="m8.5 8.5 7 7M7 20h13"/>'),
  move: icon('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>'),
};

const app = document.getElementById('app');
app.innerHTML = `
<div class="start" data-testid="start" role="dialog" aria-modal="true" aria-labelledby="start-title">
  <div class="start-card">
    <h1 id="start-title">Longland St</h1>
    <p class="lead">A cosy street of the 1990s to build, and to watch.</p>
    <div class="opt"><span>Music</span><div class="seg"><button data-music="on" data-testid="start-music-on">On</button><button data-music="off" data-testid="start-music-off">Off</button></div></div>
    <div class="opt"><span>The day</span><div class="seg"><button data-run="run" data-testid="start-run-run">Runs</button><button data-run="held" data-testid="start-run-held">Held</button></div></div>
    <div class="opt"><span>Evolving city</span><div class="seg">${EVOLVE_NAMES.map(([v, n]) => `<button data-evolve="${v}" data-testid="start-evolve-${v}">${n}</button>`).join('')}</div></div>
    <div class="opt"><span>Eye gaze</span><div class="seg">${GAZE_MODES.map(([v, n]) => `<button data-gaze="${v}" data-testid="start-gaze-${v}">${n}</button>`).join('')}</div></div>
    <div class="opt"><span>Full screen</span><div class="seg"><button data-launchfull="on" data-testid="start-full-on">On</button><button data-launchfull="off" data-testid="start-full-off">Off</button></div></div>
    <button class="go" data-testid="start-go">Start</button>
    <p class="credit">All music written and recorded by Bom Jacques. <a href="https://open.spotify.com/artist/550iY30iunGOc2KTG2Cma7" target="_blank" rel="noopener noreferrer" data-testid="start-spotify">Listen on Spotify</a></p>
    <p class="small">Everything here is in the menu too, any time.</p>
  </div>
</div>
<header class="bar">
  <h1>Longland St</h1>
  <div class="seg modes" role="group" aria-label="Play mode">${MODES.map(([v, n]) => `<button data-mode="${v}" data-testid="mode-${v}">${n}</button>`).join('')}</div>
  <button class="reset" data-testid="reset" aria-label="Reset: clear the street">Reset</button>
  <button class="ib" data-testid="undo" aria-label="Undo">${ICONS.undo}</button>
  <button class="ib" data-testid="redo" aria-label="Redo">${ICONS.redo}</button>
  <button class="ib" data-testid="fill" aria-label="Full screen">${ICONS.fill}</button>
  <button class="ib" data-testid="menu" aria-label="Menu" aria-expanded="false">${ICONS.menu}</button>
</header>
<nav class="rail" data-testid="gaze-rail" aria-label="Eye gaze controls">
  ${[['left', '&#9664; Left', 'pan'], ['right', 'Right &#9654;', 'pan'], ['up', '&#9650; Up', 'pan'], ['down', 'Down &#9660;', 'pan'], ['closer', 'Closer', ''], ['further', 'Further', ''], ['undo', 'Undo', ''], ['redo', 'Redo', ''], ['layer', 'Layer 1', ''], ['menu', 'Menu', ''], ['time', 'Time', ''], ['rest', 'Rest', '']].map(([v, n, kind]) => `<button data-gz="${v}" data-testid="gz-${v}"${kind === 'pan' ? ' data-repeat="1"' : ''}>${n}</button>`).join('')}
</nav>
<main class="stage">
  <canvas data-testid="view" aria-label="The street"></canvas>
  <canvas class="over" data-testid="over" width="0" height="0" aria-hidden="true"></canvas>
  <div class="layers" role="group" aria-label="Layer to build on"><span>Back</span>${DEPTHS.slice().reverse().map((n) => `<button data-layer="${n}" data-testid="layer-${n}" aria-label="${DEPTH_NAMES[n]}">${n + 1}</button>`).join('')}<span>Front</span></div>
  <div class="seg levels" role="group" aria-label="How close">${LEVELS.map((l) => `<button data-level="${l.id}" data-testid="level-${l.id}">${l.name}</button>`).join('')}</div>
  <button class="clock" data-testid="clock" aria-expanded="false" aria-label="Time of day"></button>
  <div class="daybox" data-testid="daybox" role="group" aria-label="Time of day" hidden>
    <div class="dayrow"><button data-testid="play">Play</button><input type="range" min="0" max="23.75" step="0.25" data-testid="hour" aria-label="Hour"><output data-testid="hour-text"></output></div>
    <p class="playing" data-testid="now-playing" hidden></p>
    <div class="dayrow dayquick"><button data-testid="day-music"></button><button data-testid="day-evolve"></button><button data-testid="day-pace"></button></div>
    <div class="seg times">${CHOICES.map(([id, name, h]) => `<button data-hour="${h}" data-testid="time-${id}">${name}</button>`).join('')}</div>
    <button class="eyes-only" data-testid="day-close">Close</button>
  </div>
  <div class="zoom">
    <button class="ib" data-testid="zoom-in" aria-label="Zoom in">${ICONS.plus}</button>
    <button class="ib" data-testid="zoom-out" aria-label="Zoom out">${ICONS.minus}</button>
    <button class="ib" data-testid="zoom-fit" aria-label="Show everything built">${ICONS.fit}</button>
  </div>
  <p class="hint" data-testid="hint"></p>
  <div class="fullbar" data-testid="fullbar" hidden>
    <button data-testid="photo-full">Photo</button><button data-testid="record-full" data-film="1">Record</button><button data-testid="music-full">Music</button><button data-testid="leave">Exit full screen</button>
  </div>
  <div class="enters" data-testid="enters"></div>
  <p class="people" data-testid="people" aria-live="off"><span>Population</span> <b data-testid="people-count">0</b></p>
  <button class="back" data-testid="back-main" hidden>&#9664; Back to Main Street</button>
  <div class="toast" data-testid="toast" role="status" hidden></div>
  <output class="speed" data-testid="speed" hidden></output>
  <form class="namebox" data-testid="namebox" hidden>
    <input data-testid="name-input" maxlength="${NAME_LONGEST}" placeholder="Name on the sign" aria-label="Name on the sign" autocomplete="off" autocorrect="off" autocapitalize="characters" enterkeyhint="done">
    <button type="submit" data-testid="name-done">Done</button><button type="button" data-testid="name-cancel">Cancel</button>
  </form>
  <div class="menu" data-testid="menu-panel" hidden>
    <details class="mg" data-sec="share" data-testid="sec-share" open><summary>Keep and share</summary>
    <fieldset class="share"><legend>Keep and share</legend>
      <button class="row" data-testid="photo">Take a photo of the view</button>
      <button class="row" data-testid="record">Record a short film</button>
      <button class="row by-hand" data-testid="save-file">Save the city as a file</button>
      <button class="row by-hand" data-testid="load-file">Load a city file</button>
      <button class="row by-hand" data-testid="bring-back" hidden>Bring back the street I replaced</button>
      <input type="file" accept=".json,application/json" hidden data-testid="file-in">
      <p>A photo or a film goes to Photos or Files on an iPad. A city file keeps everything, to load again here or on another device.</p>
    </fieldset>
    </details>
    <details class="mg" data-sec="day" data-testid="sec-day"><summary>Music and the day</summary>
    <fieldset><legend>Music</legend><div class="seg"><button data-music="on" data-testid="music-on">On</button><button data-music="off" data-testid="music-off">Off</button></div><p>Three songs set the pace of the day: morning to late afternoon, then sunset, then night to the dawn. Press Play on the clock. A whole day takes about ${Math.round(DAY_SECONDS / 60)} minutes with the music, and less without.</p><p class="credit" data-testid="music-credit">All music written and recorded by Bom Jacques. <a href="https://open.spotify.com/artist/550iY30iunGOc2KTG2Cma7" target="_blank" rel="noopener noreferrer" data-testid="spotify">Listen on Spotify</a></p></fieldset>
    <fieldset><legend>Movement</legend><div class="seg">${PACE_CHOICES.map(([v, n]) => `<button data-pace="${v}" data-testid="pace-${v}">${n}</button>`).join('')}</div><p>Traffic, people, birds, and workers where you build. Still holds everything where it is.</p></fieldset>
    </details>
    <details class="mg" data-sec="city" data-testid="sec-city"><summary>The city builds</summary>
    <fieldset><legend>Evolving city</legend><div class="seg">${EVOLVE_NAMES.map(([v, n]) => `<button data-evolve="${v}" data-testid="evolve-${v}">${n}</button>`).join('')}</div><p>Left open, the city builds itself: it starts in the far rows and comes forward, with new buildings, houses and parks, growing wider and taller, tallest towards the middle. It only adds to what it built itself, so what you build is left alone, except that houses get added to, lawns grow, and mess spreads between neighbours. Delete or add to anything.</p></fieldset>
    <fieldset><legend>Between buildings</legend><div class="seg"><button data-connect="on" data-testid="connect-on">Things up high</button><button data-connect="off" data-testid="connect-off">Plain alleys</button></div><p>Different buildings leave a slim alley between them. Washing and walkways can cross it.</p></fieldset>
    <fieldset><legend>Fires</legend><div class="seg"><button data-fires="on" data-testid="fires-on">Can start</button><button data-fires="off" data-testid="fires-off">None</button></div><p>Now and then a building catches, more often a messy one and at night. Fire jumps to buildings close by, the fire engine comes, and what burns can be left a black shell or fall in. Set alight, in Tidy or mess, starts one yourself; Spotless builds it again. Still life holds fires too.</p></fieldset>
    <fieldset><legend>Clearing up</legend><div class="seg"><button data-cleanup="on" data-testid="cleanup-on">Bulldozer comes</button><button data-cleanup="off" data-testid="cleanup-off">Leave ruins</button></div><p>A while after a fire a bulldozer arrives, knocks down what is left and loads it into semi-trailer trucks, which drive it away. The lot is then bare. Bulldoze, in Tidy or mess, sends it to any building you tap.</p></fieldset>
    <fieldset><legend>Little things</legend><div class="seg"><button data-things="on" data-testid="things-on">Come and go</button><button data-things="off" data-testid="things-off">None</button></div><p>Trees, washing, lamps, roof gardens and street things appear to suit what is near them.</p></fieldset>
    <fieldset><legend>Held up by</legend><div class="seg">${[['all', 'Buildings'], ['half', 'Some'], ['short', 'Short gaps'], ['none', 'Scaffold']].map(([v, n]) => `<button data-fill="${v}" data-testid="fill-${v}">${n}</button>`).join('')}</div><p>What goes under overhangs, bridges and floating parts. Change can set any one of them.</p></fieldset>
    <fieldset class="by-hand"><legend>Scaffolding</legend><div class="seg">${[['auto', 'Auto'], ['steel', 'Steel tube'], ['timber', 'Timber'], ['iron', 'Iron']].map(([v, n]) => `<button data-support="${v}" data-testid="support-${v}">${n}</button>`).join('')}</div></fieldset>
    </details>
    <details class="mg" data-sec="camera" data-testid="sec-camera"><summary>Camera and fingers</summary>
    <fieldset class="by-hand"><legend>Camera blur: rows behind</legend><div class="seg">${BLUR_CHOICES.map(([v, n]) => `<button data-blur="${v}" data-testid="blur-${v}">${n}</button>`).join('')}</div></fieldset>
    <fieldset class="by-hand"><legend>Camera blur: sky and distance</legend><div class="seg">${BLUR_CHOICES.map(([v, n]) => `<button data-blurfar="${v}" data-testid="blurfar-${v}">${n}</button>`).join('')}</div><p>The row you are working on stays sharp.</p></fieldset>
    <fieldset class="by-hand"><legend>One finger</legend><div class="seg"><button data-finger="build" data-testid="finger-build">Builds</button><button data-finger="move" data-testid="finger-move">Moves the view</button></div><p>With a Pencil, the Pencil builds and fingers move.</p></fieldset>
    </details>
    <details class="mg" data-sec="gaze" data-testid="sec-gaze"><summary>Eye gaze</summary>
    <fieldset class="eyes"><legend>Eye gaze</legend><div class="seg">${GAZE_MODES.map(([v, n]) => `<button data-gaze="${v}" data-testid="gaze-${v}">${n}</button>`).join('')}</div><p>For a Tobii or other eye gaze device: big buttons and no dragging. <span data-testid="gaze-seen"></span></p></fieldset>
    <fieldset class="eyes hold"><legend>How long to hold</legend><div class="seg">${Object.keys(HOLDS).map((v) => `<button data-hold="${v}" data-testid="hold-${v}">${v[0].toUpperCase()}${v.slice(1)} (${HOLDS[v] / 1000} s)</button>`).join('')}</div></fieldset>
    </details>
    <button class="row" data-testid="example">Add an example street</button>
    <button class="row by-hand" data-testid="big">Add a big city (speed check)</button>
    <label class="row by-hand"><input type="checkbox" data-testid="show-speed"> Show speed</label>
    <button class="row eyes-only" data-testid="full-screen">Fill the screen</button>
    <button class="row danger" data-testid="clear" data-slow="1">Start again</button>
    <button class="row eyes-only" data-testid="menu-close">Close the menu</button>
    <p>Your city saves itself on this device.</p>
  </div>
</main>
<footer class="dock">
  <div class="seg tools" role="group" aria-label="Tool">${[['build', 'Build'], ['street', 'Street'], ['change', 'Change'], ['erase', 'Erase'], ['move', 'Move']].map(([v, n]) => `<button data-tool="${v}" data-testid="tool-${v}">${ICONS[v]}<span>${n}</span></button>`).join('')}</div>
  <div class="palette">
  <div class="styles" role="group" aria-label="Building style">${MENU_SECTIONS.map(([, ids]) => ids.map((id) => `<button data-style="${id}" data-testid="style-${id}"><canvas width="96" height="96"></canvas><span>${CHOICE_NAMES[id]}</span></button>`).join('')).join('<i class="sep"></i>')}</div>
  <div class="saved" role="group" aria-label="Saved buildings" data-testid="saved"></div>
  <div class="seg kinds" role="group" aria-label="What to change">${KINDS.map(([v, n]) => `<button data-kind="${v}" data-testid="kind-${v}">${n}</button>`).join('')}</div>
  <div class="seg drawn sketch" role="group" aria-label="Pen building style">${SKETCH_STYLES.map((s, i) => `<button data-sketch="${i}" data-testid="sketch-${i}">${s.name}</button>`).join('')}</div>
  <div class="seg drawn quick" role="group" aria-label="Quick building style">${DRAWN_STYLES.map((s, i) => `<button data-look="${i}" data-testid="look-${i}">${s.name}</button>`).join('')}</div>
  <div class="swatches" role="group" aria-label="Colour">${Array.from({ length: DRAWN_KINDS }, (_, i) => `<button data-colour="${i}" data-testid="colour-${i}" aria-label="Colour ${i + 1}"></button>`).join('')}</div>
  <div class="seg tidy" role="group" aria-label="How neat">${Object.keys(TIDY).map((v) => `<button data-tidy="${v}" data-testid="tidy-${v}">${v[0].toUpperCase()}${v.slice(1)}</button>`).join('')}</div>
  <div class="groups" role="group" aria-label="Part of the street">${STREET_SECTIONS.map(([, buttons]) => buttons.map((g) => `<button data-group="${g.id}" data-testid="group-${g.id}">${g.name}</button>`).join('')).join('<i class="sep"></i>')}</div>
  ${GROUPS.filter((g) => !g.hidden).map((g) => `<div class="picks" data-picks="${g.id}" role="group" aria-label="${g.name}">${g.items.map(([kind, name]) => `<button data-pick="${kind}" data-testid="pick-${kind}"><canvas width="128" height="88"></canvas><span>${name}</span></button>`).join('')}<button class="more" data-more="${g.id}" data-testid="more-${g.id}">More &#9654;</button></div>`).join('')}
  <p class="tip" data-testid="tip" hidden></p>
  </div>
</footer>
<p class="resting" data-testid="resting">Resting. Look at <b>Wake</b> to carry on.</p>`;

const $ = (q) => app.querySelector(q);
const $$ = (q) => [...app.querySelectorAll(q)];
const el = (id) => $(`[data-testid="${id}"]`);
const canvas = el('view'); const stage = $('.stage');

// ---- what is kept ----
const ui = { focus: null, tool: 'build', style: 'home', change: 'facade', fingerMoves: false, penSeen: false, speed: false, fav: 0, mode: 'blocks', sketch: 0, look: 0, colour: 0, tidy: 'tidy', layer: 0, gaze: 'off', hold: 'medium', pace: 'steady', blur: 'off', blurFar: 'off', hour: MORNING, music: 'on', evolve: 'off', fires: 'on', cleanup: 'on', run: 'run', launchFull: 'off', group: 'shop', picks: Object.fromEntries(GROUPS.map((g) => [g.id, g.items[0][0]])) };
let resting = false; // eye gaze: nothing but Wake can be chosen
const pages = {}; // eye gaze: which page of each row of the palette is showing
const gazing = () => ui.gaze !== 'off';
/** What the Street tool is holding. */
const chosen = () => ui.picks[ui.group];
let lastShape = null; // the shape just drawn with the Pen, which the neatness buttons redraw
// root: the Main Street. city: the street being built on, which is the Main Street or one down a side street
let root = createCity(); let city = root; let savedView = null; let canSave = true;
let away = null; // while down a side street: { id, and the Main Street's cam, history and layer to come back to }
function load() {
  let text = null;
  try { text = localStorage.getItem(STORE); } catch { canSave = false; return; }
  if (!text) return;
  try {
    const data = JSON.parse(text); const got = fromData(data.city);
    if (!got) throw new Error('not a city');
    root = city = got; savedView = data.view;
    if (TOOLS.includes(data.ui?.tool)) ui.tool = data.ui.tool;
    const style = WAS[data.ui?.style] ?? data.ui?.style; if (STYLE_CHOICES.includes(style)) ui.style = style;
    if (Number.isInteger(data.ui?.fav) && data.ui.fav >= 0 && data.ui.fav < MOST_SAVED) ui.fav = data.ui.fav;
    if (KINDS.some(([k]) => k === data.ui?.change)) ui.change = data.ui.change;
    ui.fingerMoves = !!data.ui?.fingerMoves; ui.penSeen = !!data.ui?.penSeen; ui.speed = !!data.ui?.speed;
    if (MODES.some(([m]) => m === data.ui?.mode)) ui.mode = data.ui.mode;
    for (const [k, n] of [['look', DRAWN_KINDS], ['colour', DRAWN_KINDS], ['sketch', SKETCH_STYLE_COUNT]]) if (Number.isInteger(data.ui?.[k]) && data.ui[k] >= 0 && data.ui[k] < n) ui[k] = data.ui[k];
    if (Object.hasOwn(TIDY, data.ui?.tidy)) ui.tidy = data.ui.tidy;
    if (DEPTHS.includes(data.ui?.layer)) ui.layer = data.ui.layer;
    if (Object.hasOwn(HOLDS, data.ui?.hold)) ui.hold = data.ui.hold;
    if (Object.hasOwn(PACES, data.ui?.pace)) ui.pace = data.ui.pace;
    if (Object.hasOwn(BACK_BLUR, data.ui?.blur)) ui.blur = data.ui.blur;
    if (Object.hasOwn(FAR_BLUR, data.ui?.blurFar)) ui.blurFar = data.ui.blurFar;
    if (Number.isFinite(data.ui?.hour) && data.ui.hour >= 0 && data.ui.hour < 24) ui.hour = data.ui.hour;
    if (data.ui?.music === 'on' || data.ui?.music === 'off') ui.music = data.ui.music;
    if (data.ui?.evolve === 'off' || Object.hasOwn(EVOLVE_PACES, data.ui?.evolve)) ui.evolve = data.ui.evolve;
    if (data.ui?.fires === 'on' || data.ui?.fires === 'off') ui.fires = data.ui.fires;
    if (data.ui?.cleanup === 'on' || data.ui?.cleanup === 'off') ui.cleanup = data.ui.cleanup;
    if (data.ui?.run === 'run' || data.ui?.run === 'held') ui.run = data.ui.run;
    if (data.ui?.launchFull === 'on' || data.ui?.launchFull === 'off') ui.launchFull = data.ui.launchFull;
    if (GROUPS.some((g) => g.id === data.ui?.group && !g.hidden)) ui.group = data.ui.group;
    if (Number.isInteger(data.ui?.focus)) ui.focus = data.ui.focus;
    for (const g of GROUPS) { const k = data.ui?.picks?.[g.id]; if (isKind(k) && groupOf(k) === g.id) ui.picks[g.id] = k; }
  } catch {
    // kept to one side rather than written over
    try { localStorage.setItem(`${STORE}.unread`, text); } catch { canSave = false; }
  }
}
let saved = []; // saved buildings, newest first
function loadSaved() { try { saved = readSaved(JSON.parse(localStorage.getItem(STORE_SAVED))); } catch { saved = []; } }
function keepSaved() { try { localStorage.setItem(STORE_SAVED, JSON.stringify(saved)); } catch { toast('Could not save on this device'); } }
let saveTimer = 0; let warned = false;
function save() {
  clearTimeout(saveTimer); saveTimer = 0; if (!canSave || !cam) return;
  // (the game always opens on the Main Street)
  try { localStorage.setItem(STORE, JSON.stringify({ city: toData(root), view: away ? away.cam : cam, ui: away ? { ...ui, layer: away.layer } : ui })); } catch { if (!warned) toast('Could not save on this device'); warned = true; }
}
const saveSoon = () => { if (!saveTimer) saveTimer = setTimeout(save, 300); };

// ---- the scene ----
let history = createHistory();
const born = new Map(); const partBorn = new Map(); let gone = [];
const works = new Map(); // blocks still wrapped while work goes on: { born, last }
/** A new house or small building is wrapped like new blocks (a park piece is simply set down). */
function wrapLot(id) { const t = city.street.get(id); if (ui.pace !== 'still' && t && !isPark(t.kind)) { const now = clock(); works.set(`t:${id}`, { born: now, last: now, lot: id }); } }
/** Where a wrapped lot stands now. */
function lotXY(id) { const t = city.street.get(id); return t && isLot(t.kind) ? { x: t.x - widthOf(t) / 2, y: 0, w: widthOf(t), h: LOTS[t.kind][3], layer: t.layer } : null; }
/** New blocks are wrapped, and whatever is being worked on near them stays wrapped as long. */
function wrapUp(keys) {
  if (ui.pace === 'still' || !keys.length || keys.length > WRAP.most) return;
  const now = clock(); const spots = keys.map((k) => city.cells.get(k)).filter(Boolean);
  for (const [k, q] of works) { const c = city.cells.get(k); if (c && spots.some((o) => o.layer === c.layer && Math.abs(o.x - c.x) <= WRAP.near)) q.last = now; }
  for (const k of keys) works.set(k, { born: now, last: now });
}
const fresh = new Map(); let leaving = [];
const MOST_POPS = 260; // a change bigger than this (a whole street at once) simply appears
const bare = () => ({ items: [], shown: [], spots: new Map(), sections: new Map(), links: [], fits: [], held: [], stumps: new Set(), supports: [] });
const depths = DEPTHS.map(bare); let growUntil = 0; let grownCells = new Map(); // the blocks as the kinds they are now
const sideDraw = createSides(); let sides = []; // the side streets of the street being built on
// ---- what moves ----
let parkedNow = []; let motion = createMotion(1); const movers = createMovers(); // (parkedNow: residents' cars at their houses)
let around = null; let steppedAt = 0; let ticking = false;
// ---- the time of day ----
const music = createMusic(); const night = createNight(); let playing = false; let day = daylight(MORNING); let closed = closedAt(MORNING);
/** The dressing of the layer being worked on. */
const here = () => depths[ui.layer];

/** Works out the dressing and the supports again, for the layers that changed. Parts of supports that are new grow
 *  into place. */
function recompute(animate = true, which = DEPTHS) {
  const now = clock(); const came = []; const went = [];
  // (what stands where a side street runs is set aside)
  const seen_ = setAside(city); const gaps = sideStreets(city);
  // (growing blocks are dressed as whatever their building has become)
  const asNow = grown(seen_); grownCells = grown(city).cells;
  for (const n of which) {
    const was = depths[n]; const made = dress(seen_, n, closed);
    if (gaps.length) { made.items = made.items.filter((i) => i.piece === 'power-wires' || !inGap(gaps, i.x + i.w / 2)); made.links = made.links.filter((l) => !inGap(gaps, l.x0 + 0.5) || stand(l.choice === 'none' ? 'street-bin' : l.choice)?.row === 'road'); }
    const shown = simplify(made.items, n);
    pops(n, was.shown, shown, came, went);
    const supports = planSupports((x, y) => cellAt(asNow, x, y, n)?.style, { width: WIDTH, height: HEIGHT, take: (s) => made.scaffold.get(`${s.a},${s.y}`) });
    for (const s of supports) for (const p of s.parts) {
      p.key = `${n}:${s.material}:${p.part}:${p.ax.toFixed(2)}:${p.ay.toFixed(2)}:${p.bx?.toFixed(2)}:${p.by?.toFixed(2)}`;
      if (!partBorn.has(p.key)) { partBorn.set(p.key, animate ? now : -100); if (animate) growUntil = Math.max(growUntil, now + supportDone(p.stage)); }
    }
    depths[n] = { ...made, shown, supports };
  }
  if (which.includes(0) || !around) around = worldOf(depths[0], seen_);
  sides = gaps;
  const wanted = new Set(depths.flatMap((d) => d.supports.flatMap((s) => s.parts.map((p) => p.key))));
  for (const k of [...partBorn.keys()]) if (!wanted.has(k)) partBorn.delete(k);
  if (!animate || came.length + went.length > MOST_POPS) { fresh.clear(); leaving = []; return; }
  for (const it of came) fresh.set(it.id, now);
  for (const { item, layer } of went) { fresh.delete(item.id); leaving.push({ item, layer, born: now }); }
}

/** Finds what has come and gone round a layer's buildings since last time, so that it can pop in or shrink away.
 *  Walls are left out (blocks have their own way of arriving and leaving), as is whatever belongs to a new block. */
function pops(layer, old, now_, came, went) {
  const before = new Map(old.map((i) => [i.id, i]));
  for (const it of now_) {
    it.id = `${layer}|${it.piece}|${it.x.toFixed(3)}|${it.y.toFixed(3)}${it.flip ? '|f' : ''}`;
    if (!before.delete(it.id) && it.z !== 10 && !born.has(it.cell)) came.push(it);
  }
  for (const item of before.values()) if (item.z !== 10) went.push({ item, layer });
}

/** Starts the little animations for blocks that have appeared or gone. */
function show(changes) {
  const first = new Map(); for (const c of changes) if (!c.pref && !c.drawn && !c.street && !c.inside && !first.has(c.key)) first.set(c.key, c.before); // (what was built down a side street is not a block here)
  for (const [k, before] of first) {
    const after = city.cells.get(k);
    if (after && !before) born.set(k, clock());
    if (!after) works.delete(k);
    // what the block looked like is still in the old dressing, since this is worked out before it is redone
    if (!after && before) { born.delete(k); const wall = depths[before.layer].items.find((i) => i.cell === k && i.z === 10); if (wall && gone.length < 80) gone.push({ x: before.x, y: before.y, layer: before.layer, wall: wall.piece, tint: wall.tint, born: clock() }); }
  }
  wrapUp([...first].filter(([k, before]) => !before && city.cells.has(k)).map(([k]) => k));
  // (not many at once: a whole street arriving is not building)
  const lots = changes.filter((c) => c.street && !c.before && c.after && isLot(c.after.kind)); if (lots.length <= 6) for (const c of lots) wrapLot(c.key);
}
/** The layers whose blocks a change touches: all of them for a setting or a remembered choice. */
// (a side street runs through every row)
const touched = (changes) => (!changes || changes.some((c) => c.pref || (c.street && (c.before ?? c.after)?.kind === 'side-street')) ? DEPTHS : [...new Set(changes.map((c) => (c.after ?? c.before).layer ?? 0))]);
function changed(changes) {
  if (changes?.some((c) => c.street && c.before?.kind === 'side-street' && !c.after && hasBuilt(city.insides.get(c.key)?.city))) toast('What you built down there is kept: lay a street here again to find it', 3.4);
  if (changes) show(changes); recompute(true, touched(changes)); if (changes) notice(changes); art?.sync(city, clock()); buttons(); countPeople(); saveSoon(); request();
}
const MOST_NOTICED = 150; // (a whole city arriving at once is not building)
/** Tells whatever moves where something has just been built: blocks, and drawn buildings a bay at a time. */
function notice(changes) {
  if (ui.pace === 'still') return;
  const spots = []; const done = new Set();
  for (const c of changes) {
    if (c.street && !c.before && c.after && isLot(c.after.kind)) { spots.push({ x: Math.floor(c.after.x), y: 0, layer: c.after.layer, low: true, weight: isPark(c.after.kind) ? 2 : 3 }); continue; }
    if (c.pref || c.street || c.before || !c.after || done.has(c.key)) continue;
    done.add(c.key);
    if (c.drawn) {
      const b = city.drawn.get(c.key); if (!b) continue; const q = box(b.parts.flat());
      for (let x = Math.floor(q.x0 + 0.3); x < q.x1 - 0.3; x++) spots.push({ x, y: Math.max(0, Math.floor(q.y1) - 1), layer: b.layer ?? 0 });
    } else if (city.cells.has(c.key)) spots.push({ x: c.after.x, y: c.after.y, layer: c.after.layer });
  }
  if (spots.length && spots.length <= MOST_NOTICED) noticed(motion, spots);
}
function edit(changes) {
  if (!changes.length) return false;
  const was = grownCells; history.add(changes); changed(changes);
  { const put = changes.filter((c) => c.street && c.after).at(-1); if (put) focusOn(put.after.id); else { const cell = changes.filter((c) => !c.street && !c.pref && !c.drawn && c.after && Number.isFinite(c.after.x)).at(-1); if (cell && cam && view.w) { const next = followBox(cam, view, { x0: cell.after.x - 1, x1: cell.after.x + 2, y0: Math.max(-0.3, cell.after.y - 0.5), y1: cell.after.y + 2 }); if (next) glide(next); } } }
  // (say so when a growing building turns into the next kind)
  for (const c of changes) {
    if (c.pref || c.street || c.drawn || c.before || !c.after || !FAMILIES[c.after.style]) continue;
    const now = grownCells.get(c.key); const near = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dx, dy]) => was.get(key(c.after.layer, c.after.x + dx, c.after.y + dy))).find((o) => o && city.cells.get(key(o.layer, o.x, o.y))?.style === c.after.style);
    if (now && near && now.style !== near.style) { toast(`Now: ${STYLES[now.style].name}`, 2.2); break; }
  }
  return true;
}

/** Sets the clock. Shops whose hours have turned pull their shutters or open up. */
function moveHour(h) {
  ui.hour = wrapHour(h); day = daylight(ui.hour);
  const next = closedAt(ui.hour);
  const turned = new Set([...[...next].filter((i) => !closed.has(i)), ...[...closed].filter((i) => !next.has(i))]);
  if (turned.size) {
    closed = next;
    // (only the layers with such a shop are worked out again)
    const which = DEPTHS.filter((n) => [...depths[n].sections.values()].some((s) => turned.has(s.look.trade)) || [...city.street.values()].some((t) => t.layer === n && turned.has(tradeOf(t.kind))));
    for (const d of depths) d.closed = next;
    if (which.length) { recompute(true, which); art?.sync(city, clock()); }
  }
  clockFace();
}
function setHour(h) { moveHour(h); saveSoon(); request(); }
let faced = '';
function clockFace() {
  const song = playing && ui.music === 'on' ? music.title() : '';
  const text = clockText(ui.hour); const now = `${text}|${playing}|${ui.hour}|${song}`; if (now === faced) return; faced = now;
  el('now-playing').hidden = !song; el('now-playing').textContent = song ? `\u266a ${song}` : '';
  el('clock').textContent = `${playing ? '\u25b6' : day.lamps > 0.5 ? '\u263e' : '\u2600'} ${text}`;
  el('hour-text').textContent = text; if (document.activeElement !== el('hour') || playing) el('hour').value = ui.hour;
  el('play').textContent = playing ? 'Pause' : 'Play'; el('play').setAttribute('aria-pressed', playing);
  for (const b of $$('[data-hour]')) b.setAttribute('aria-pressed', !playing && Math.abs(+b.dataset.hour - ui.hour) < 0.01);
}
// the menu and the day panel are see-through until they are used, and stay clear for a moment after the last touch
const wake = {};
for (const id of ['menu-panel', 'daybox']) {
  const box = el(id); let fade = 0;
  const use = () => { box.classList.add('live'); clearTimeout(fade); fade = setTimeout(() => box.classList.remove('live'), 2500); };
  wake[id] = use;
  for (const name of ['pointerdown', 'pointermove', 'focusin', 'wheel', 'touchstart']) box.addEventListener(name, use, { passive: true });
}
function showDay(open) { if (open) closeMenu(); el('daybox').hidden = !open; el('clock').setAttribute('aria-expanded', open); if (open) wake.daybox(); }

// ---- view ----
let view = { w: 0, h: 0 }; let cam = null; let fling = null; let tween = null;
/** The camera for the layer being worked on: everything tapped or drawn is placed through it. */
const eye = () => layerCamera(cam, ui.layer);
const world = (sx, sy) => toWorld(eye(), view, sx, sy);
let movedAt = -1; // drawn buildings are stretched while the view moves, and sharpened once it rests
function look(next) { const was = cam; cam = clampCamera(next, view); if (was && Math.abs(was.zoom - cam.zoom) > 1e-6) movedAt = clock(); saveSoon(); request(); }
const drawingTool = () => ui.tool === 'build' && ui.mode !== 'blocks';
/** Build is putting down a saved building. */
const stamping = () => ui.tool === 'build' && ui.mode === 'blocks' && ui.style === 'saved';
/** A point of the street under the screen, for drawing: never below the ground. */
const dot = (sx, sy) => { const w = world(sx, sy); return [w.x, Math.max(0, w.y)]; };
function glide(to) { fling = null; tween = { from: cam, to, start: clock() }; request(); }
/** The thing being worked on (the house last tapped or changed, or what was last put down): its ground, yard and additions as a box of the street, or null. */
function focusBox() {
  const t = ui.focus !== null ? city.street.get(ui.focus) : null; if (!t) return null;
  if (isLot(t.kind)) return { x0: t.x - widthOf(t) / 2, x1: t.x + widthOf(t) / 2, y0: -0.3, y1: LOTS[t.kind][3] + 0.3 };
  const q = thingBox(t.kind, t.x, t.w); return { x0: q.x0, x1: q.x1, y0: Math.min(q.y0, -0.3), y1: q.y1 };
}
/** Makes a thing the one being worked on, and brings the view round to it if it is not in sight. */
function focusOn(id, follow = true) {
  if (!city.street.has(id)) return; ui.focus = id; saveSoon();
  const b = focusBox(); if (!b || !cam || !view.w || !follow) return; const next = followBox(cam, view, b); if (next) glide(next);
}
let pressed = null; // the view last asked for by its button, while the camera stays as it left it
/** The view the buttons show as chosen. */
const viewLevel = () => (!cam ? null : pressed && Math.abs(pressed.to.zoom - cam.zoom) < 1e-6 && Math.abs(pressed.to.y - cam.y) < 1e-6 ? pressed.id : tween ? pressed?.id ?? levelAt(cam, view) : levelAt(cam, view));
let marked = null;
function markLevel() { const now = viewLevel(); if (now === marked) return; marked = now; for (const b of $$('[data-level]')) b.setAttribute('aria-pressed', b.dataset.level === now); }
/** How high the roofs reach in the part of the street a view of this zoom would show, as seen from the front. */
function skyline(zoom) {
  const half = view.w / zoom / 2;
  return Math.max(0, ...places().filter((p) => p.x + 1 > cam.x - half && p.x < cam.x + half).map((p) => p.y + 1));
}
/** Each view opens the tool that suits it; any other can still be chosen. */
const SUITS = { street: 'street', floors: 'build', roofs: 'change', city: 'move' };
const SAYS = { street: 'Street: shop fronts and the footpath', floors: 'Floors: build', roofs: 'Roofs: tap a roof to change it', city: 'City: drag to look along it' };
function setLevel(id) {
  const fb = focusBox(); const to = levelCamera(id, cam, view, skyline(levelZoom(id, view)), fb ? boxCentre(fb) : null);
  pressed = { id, to };
  // (Change is for blocks, so Pen and Quick keep drawing; eye gaze has no Move)
  let tool = SUITS[id]; if (tool === 'change' && ui.mode !== 'blocks') tool = 'build'; if (tool === 'move' && gazing()) tool = ui.tool;
  if (tool !== ui.tool) setTool(tool);
  if (tool === 'change') { ui.change = 'top'; buttons(); }
  toast(tool === 'build' && ui.mode !== 'blocks' ? `${LEVELS.find((l) => l.id === id).name}: draw` : SAYS[id], 2);
  glide(to);
}

// ---- tools ----
let mark = null; let flash = null; let lastStroke = null; let dragFrom = null;
function markFor(sx, sy) {
  if (ui.tool === 'move' || drawingTool()) return null;
  const w = world(sx, sy); const x = Math.floor(w.x); const y = Math.floor(w.y);
  if (ui.tool === 'street') return streetMark(w);
  if (stamping()) {
    const one = saved[ui.fav]; if (!one || w.y < -0.7) return null;
    const room = fits(city, one, x, Math.max(0, y), ui.layer);
    return { ...footprint(one, x, Math.max(0, y)), colour: room ? '#ffe9a8' : '#c0392b', fill: room ? 0.14 : 0.18 };
  }
  // what stands on the street is in front of everything else
  const held = thingAt(city, w.x, w.y, ui.layer); const own = held ? null : ownHere(w);
  if (held || own) return thingMark(held ? held.kind : own.choice, held ? held.x : own.x0 + 0.5, ui.tool === 'erase' ? '#c0392b' : '#ffe9a8', held?.w);
  if (!inside(x, y)) return null;
  const sketch = drawnAt(city, w.x, w.y, ui.layer);
  if (sketch && isPainted(sketch)) { if (ui.tool === 'erase') edit(eraseAt(city, w.x, w.y, ui.layer)); return; }
  if (sketch) { const q = box(sketch.parts.flat()); return { x: q.x0, y: q.y0, w: q.x1 - q.x0, h: q.y1 - q.y0, colour: ui.tool === 'erase' ? '#c0392b' : '#ffe9a8', fill: ui.tool === 'erase' ? 0.18 : 0.07 }; }
  const there = cellAt(city, x, y, ui.layer);
  if (ui.tool === 'erase') return { x, y, w: 1, h: 1, colour: '#c0392b', fill: there ? 0.3 : 0.06 };
  if (ui.tool === 'change') { const f = fitUnder(w); if (f) return fitMark(f); const t = changeTarget(w); if (t) return t.link ? linkMark(t.link) : sectionMark(t.x, t.y); const h = heldUnder(w); return h ? heldMark(h) : null; }
  if (!there) return { x, y, w: 1, h: 1, colour: '#fff6dc', fill: 0.2 };
  return detailMark(detailAt(city, here(), w.x, w.y, ui.layer));
}
/** The meter, wire or lamp under a point, for the Change tool (too small to be seen far back). */
const fitUnder = (w) => (ui.change !== 'wear' && ui.change !== 'save' && ui.layer < 2 ? fitAt(here().fits, w.x, w.y) : null);
const fitMark = (f) => ({ x: f.x - 0.03, y: f.y - 0.03, w: f.w + 0.06, h: f.h + 0.06, colour: '#ffe9a8', fill: 0.12 });
/** What holds a floor up, under a point, for the Change tool. */
const heldUnder = (w) => (ui.change !== 'wear' && ui.change !== 'save' && !cellAt(city, Math.floor(w.x), Math.floor(w.y), ui.layer) ? heldAt(here().held, w.x, w.y) : null);
const heldMark = (h) => ({ ...heldBox(h), colour: '#ffe9a8', fill: 0.1 });
/** Keeps a copy of a building among the saved ones. */
function keepBuilding(one, mark_) {
  if (!one) return;
  saved = [one, ...saved].slice(0, MOST_SAVED); ui.fav = 0; keepSaved(); renderSaved(); saveSoon();
  if (mark_) { flash = { mark: mark_, until: clock() + 0.5 }; request(); }
  toast('Saved. Choose Build, then Saved, to put it down again.', 3.2);
}
function stampAt(w) {
  if (!saved[ui.fav]) return toast('Nothing saved yet: choose Change, then Save, and tap a building', 3.2);
  if (w.y < -0.7) return;
  const got = stamp(city, saved[ui.fav], Math.floor(w.x), Math.max(0, Math.floor(w.y)), ui.layer);
  if (!edit(got.changes) && got.label) toast(got.label, 2);
}
/** What the Change tool has under it: a block, something between buildings, or the parapet standing above a block. */
function changeTarget(w) {
  const x = Math.floor(w.x); const y = Math.floor(w.y);
  if (cellAt(city, x, y, ui.layer)) return { x, y };
  const parapet = cellAt(city, x, y - 1, ui.layer) && w.y - y < 0.65 ? { x, y: y - 1 } : null;
  // with Top chosen, the parapet comes before anything standing on that roof
  if (parapet && ui.change === 'top' && w.y - y < 0.45) return parapet;
  const link = linkAt(here().links, w.x, w.y);
  return link ? { link } : parapet;
}
/** An outline round the whole of the section a block is in. */
function sectionMark(x, y) {
  const s = here().sections.get(here().spots.get(key(ui.layer, x, y))?.section); if (!s) return null;
  return { x: s.x0, y: s.y0, w: s.x1 - s.x0, h: s.y1 - s.y0, colour: '#ffe9a8', fill: 0.07 };
}
function linkMark(l) {
  if (!l) return null;
  const x = l.type !== 'side' ? l.x0 : l.side > 0 ? l.x0 : l.x0 + 0.55;
  return { x, y: l.y, w: l.type === 'side' ? 0.45 : l.x1 - l.x0, h: l.h ?? 1, colour: '#ffe9a8', fill: 0.1 };
}
function detailMark(d) {
  if (!d) return null;
  if (d.slot === 'top' || d.slot === 'awning') {
    const m = sectionMark(d.x, d.y); if (!m) return null;
    return { ...m, y: d.slot === 'top' ? m.y + m.h - 0.15 : 0.66, h: d.slot === 'top' ? 0.6 : 0.32 };
  }
  const spot = here().spots.get(key(ui.layer, d.x, d.y));
  const box = d.slot === 'pipe' ? [spot.pipeX - 0.04, 0.02, 0.17, 0.96] : d.slot === 'extra' ? [0.1, 0.02, 0.8, 0.3] : [0.08, d.y === 0 ? 0.02 : 0.3, 0.84, d.y === 0 ? 0.62 : 0.56];
  return { x: d.slot === 'pipe' ? box[0] : d.x + box[0], y: d.y + box[1], w: box[2], h: box[3], colour: '#ffe9a8', fill: 0.08 };
}
// ---- the street ----
/** An outline round something on the street, or where it would go. */
function thingMark(kind, x, colour = '#ffe9a8', wide) { const q = thingBox(kind, x, wide); return { x: q.x0, y: q.y0, w: q.x1 - q.x0, h: q.y1 - q.y0, colour, fill: colour === '#c0392b' ? 0.18 : 0.1 }; }
/** Is this a height at which the chosen thing would be put down? */
const level = (kind, y) => { const row = stand(kind).row; return row === 'road' || row === 'paint' || row === 'side' ? y > -2.3 && y < 1.2 : y > -1 && y < (row === 'tall' ? 4 : row === 'lot' ? 3 : 2.2); };
/** The thing the Street tool has under a point: with a lot chosen, a lot comes before what stands in front of it. */
const underStreet = (kind, w) => (isLot(kind) ? thingAt(city, w.x, w.y, ui.layer, (t) => isLot(t.kind)) : null) ?? thingAt(city, w.x, w.y, ui.layer);
const TAKEN = 'Something is built there already: erase it first';
function streetMark(w) {
  const kind = chosen();
  if (kind.startsWith('paint:')) { const r = ROWS.find(([n]) => n === rowAt(w.y)); return r ? { x: colAt(w.x) * COL, y: r[1], w: COL, h: Math.min(r[2], 2.4) - r[1], colour: '#ffe9a8', fill: 0.14 } : null; }
  if (isMessAction(kind)) { const b = buildingAt(city, w.x, w.y, ui.layer); if (b) return thingMark(b.kind, b.x, '#ffe9a8', widthOf(b)); return cellAt(city, Math.floor(w.x), Math.floor(w.y), ui.layer) ? sectionMark(Math.floor(w.x), Math.floor(w.y)) : null; }
  if (isHouseAction(kind)) { const h = houseAt(city, w.x, w.y, ui.layer); return h ? thingMark(h.kind, h.x, '#ffe9a8', widthOf(h)) : null; }
  const sign = kind === 'shop-name' && signAt(here().items, w.x, w.y);
  if (sign) return { x: sign.x, y: sign.y, w: sign.w, h: sign.h, colour: '#ffe9a8', fill: 0.14 };
  if (isShop(kind)) {
    const x = Math.floor(w.x);
    if (cellAt(city, x, 0, ui.layer) && w.y > -0.6) return sectionFoot(x);
    return drawnAt(city, w.x, Math.max(0.05, Math.min(w.y, 0.5)), ui.layer) ? thingMark(kind, snap(w.x)) : null;
  }
  const held = underStreet(kind, w);
  if (held && held.kind === kind) return thingMark(held.kind, held.x, undefined, held.w);
  if (!level(kind, w.y) || w.x < 0 || w.x > WIDTH) return null;
  if (!isLot(kind)) return thingMark(kind, isYard(kind) ? yardSpot(city, w.x, ui.layer) : snap(w.x));
  const put = lotPlace(city, kind, w.x, ui.layer);
  return thingMark(kind, put.x, put.tight || lotBlocked(city, kind, put.x, ui.layer, put.w) ? '#c0392b' : '#ffe9a8', put.w);
}
/** The ground floor of the section standing at x. */
function sectionFoot(x) { const m = sectionMark(x, 0); return m && { ...m, y: 0, h: 1 }; }
/** Can what is chosen be put on this layer? Says why not. */
function allowed(kind) {
  if (kind === 'side-street' && away) { toast('Side streets lead off the Main Street only, for now', 2.6); return false; }
  if (groupOf(kind) === 'road' && ui.layer > 0) { toast('Vehicles and crossings go on the front street: layer 1', 2.6); return false; }
  return true;
}
/** A drag paints each part once: passing over a roof again in the same drag does not put a storey on it (a tap does). */
let paintedNow = new Set();
const paintOnce = (wx, wy) => { const k = `${colAt(wx)}:${rowAt(wy)}`; if (paintedNow.has(k)) return []; paintedNow.add(k); return paintAt(city, wx, wy, ui.layer, paintStyle()).changes; };
const paintStyle = () => (ui.picks.house?.startsWith('paint:') ? Math.min(PAINT_STYLES.length - 1, +ui.picks.house.slice(6) || 0) : 0);
/** What can burn on the front street now. */
const burnable = () => fireTargets(root, depths[0].sections, 0);
/** Sets the building under the point alight. */
function setAlight(w) {
  if (away) return toast('Fires start on the Main Street only, for now', 2.6);
  if (ui.layer !== 0) return toast('Fires start on the front street: layer 1', 2.6);
  if (ui.fires === 'off') return toast('Fires are off: turn them on in the menu', 2.6);
  const at = burnable().find((o) => w.x >= o.x0 - 0.05 && w.x <= o.x1 + 0.05 && w.y <= o.top + 0.4 && w.y >= -1.2);
  if (!at) { const b = buildingAt(city, w.x, w.y, 0); return toast(b?.burnt || depths[0].spots.get(key(0, Math.floor(w.x), Math.floor(w.y))) ? 'Already burnt: Spotless builds it again' : 'Tap a building', 2.2); }
  if (!lightFire(motion, burnable(), at.id, ui.hour)) return toast('It is alight already', 1.6);
  if (!PACES[ui.pace]) toast('Life is still, so the fire waits: turn Life on to watch it', 3.2); else toast('Fire!', 1.8);
  request();
}
/** Sends the bulldozer to the building under the point: one that has burnt, or any other (it knocks that down too). */
function sendBulldozer(w) {
  if (away) return toast('The bulldozer works on the Main Street only, for now', 2.6);
  if (ui.layer !== 0) return toast('The bulldozer works on the front street: layer 1', 2.6);
  const at = [...ruinTargets(root, depths[0].sections, 0), ...burnable()].find((o) => w.x >= o.x0 - 0.05 && w.x <= o.x1 + 0.05 && w.y <= o.top + 0.4 && w.y >= -1.2);
  if (!at) return toast('Tap a building', 2.2);
  if (!sendDozer(motion, at, 0.5)) return toast('The bulldozer is there already', 1.8);
  toast(PACES[ui.pace] ? 'The bulldozer is on its way' : 'Life is still, so the bulldozer waits: turn Life on to watch it', 3);
  request();
}
/** A step of the clearing up: the shell comes down, then the lot is bare. Written without a step for Undo, like a fire. */
function afterClean(ev) {
  const changes = clearChanges(root, ev); if (!changes.length) return;
  toast(ev.type === 'clear' ? 'The site is cleared' : 'The bulldozer has knocked it down', 2.6);
  changed(changes);
}
/** What a fire has left: written to the street without a step for Undo, as the evolving city does. */
function afterFire(done) {
  const changes = []; for (const ev of done) changes.push(...applyBurnt(root, ev));
  if (!changes.length) return;
  const worst = Math.max(...done.map((e) => e.burnt));
  toast(worst === 2 ? 'A building has burnt down' : worst === 1 ? 'A building is burnt out' : 'The fire is out: it was saved', 3);
  changed(changes);
}
/** A tap with the Street tool: puts the chosen thing down, or taps the same thing round to its next look. */
function streetTap(w) {
  const kind = chosen(); if (!allowed(kind)) return;
  if (kind.startsWith('paint:')) { const got = paintAt(city, w.x, w.y, ui.layer, paintStyle()); if (got.why) toast(got.why, 2.4); edit(got.changes); return; }
  if (kind === 'mess-fire') return setAlight(w);
  if (kind === 'mess-dozer') return sendBulldozer(w);
  if (isMessAction(kind)) {
    // (run down, trash, tidy: any building, a stamped-on one or one built block by block)
    const at = buildingAt(city, w.x, w.y, ui.layer); if (at) focusOn(at.id, false);
    const got = !at && kind !== 'mess-mow' && kind !== 'mess-grow' ? messSection(city, here(), kind, w.x, w.y, ui.layer) : null;
    return turn(got ?? messHouse(city, kind, w.x, w.y, ui.layer), () => streetMark(w));
  }
  if (isHouseAction(kind)) { const at = houseAt(city, w.x, w.y, ui.layer); if (at) focusOn(at.id, false); const got = kind === 'add-auto' || kind === 'add-draw' ? autoAdd(city, w.x, w.y, ui.layer) : (isMessAction(kind) ? messHouse : addToHouse)(city, kind, w.x, w.y, ui.layer); return turn(got, () => streetMark(w)); }
  // billboards, painted walls and street signs are written on directly
  const sign = kind === 'shop-name' && signAt(here().items, w.x, w.y); if (sign) return askName(null, w, sign);
  if (isShop(kind)) { const got = openShop(city, here(), kind, w.x, w.y, ui.layer); return got.ask ? askName(got.ask, w) : turn(got, () => streetMark(w)); }
  const held = underStreet(kind, w);
  if (held && held.kind === kind && !isTree(kind)) return turn(turnThing(city, held.id), () => thingMark(held.kind, held.x, undefined, held.w));
  if (!level(kind, w.y)) return toast('Tap down along the street', 2);
  if (isLot(kind) && w.x >= 0 && w.x <= WIDTH) { const put = lotPlace(city, kind, w.x, ui.layer); if (put.tight) return toast('There is no room for a garden bed there', 2.4); if (lotBlocked(city, kind, put.x, ui.layer, put.w)) return toast(TAKEN, 2.4); }
  if (w.x >= 0 && w.x <= WIDTH && edit(addThing(city, kind, w.x, ui.layer)) && kind === 'side-street') sideSaid(w.x);
}
/** A side street has just gone in: say what became of anything that was in its way. */
function sideSaid(x) {
  const at = placeAt('side-street', x); const hid = [...city.cells.values()].some((c) => c.x + 1 > at - 1.5 && c.x < at + 1.5) || [...city.street.values()].some((t) => isLot(t.kind) && Math.abs(t.x - at) < 1.5 + widthOf(t) / 2 - 0.1);
  toast(hid ? 'Buildings in its way are set aside. Move or erase the street to bring them back' : 'Press Go down this street to build on it', 3.2);
}
/** A drag with the Street tool: one that starts on a thing carries it along; any other lays the chosen thing. */
let laying = null;
function streetStroke(sx, sy) {
  const w = world(sx, sy);
  if (chosen().startsWith('paint:')) {
    // (painting a house on along the drag, a part at a time)
    if (!laying) paintedNow = new Set();
    const from = laying?.paint ?? w; const steps = Math.max(1, Math.ceil(Math.hypot(w.x - from.x, w.y - from.y) / 0.2)); const changes = [];
    for (let i = 0; i <= steps; i++) changes.push(...paintOnce(from.x + ((w.x - from.x) * i) / steps, from.y + ((w.y - from.y) * i) / steps));
    laying = { paint: w }; edit(changes); return;
  }
  if (chosen() === 'add-draw') {
    // (draw on: the stroke is kept, and shown as the box it will fill; the addition is built when the finger lifts)
    laying ??= { draw: [] }; laying.draw.push({ x: w.x, y: w.y });
    const xs = laying.draw.map((p) => p.x); const ys = laying.draw.map((p) => Math.max(0, p.y)); const x0 = Math.min(...xs); const y0 = Math.min(...ys);
    mark = { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0, colour: '#ffe9a8', fill: 0.14 }; request(); return;
  }
  if (!laying) {
    let held = isHouseAction(chosen()) ? null : underStreet(chosen(), w);
    // (a house is big: it is only carried along while houses and the like are being placed, or by the Erase tool)
    if (held && isLot(held.kind) && !isLot(chosen())) held = null;
    laying = held ? { id: held.id, off: held.x - w.x } : { last: null, shops: new Set() };
  }
  if (laying.id !== undefined) { edit(moveThing(city, laying.id, w.x + laying.off)); return; }
  const kind = chosen(); if (!allowed(kind) || kind === 'shop-name' || isHouseAction(kind)) return;
  if (kind === 'side-street') {
    // one at a time: the drag then carries it
    if (!level(kind, w.y) || w.x < 0 || w.x > WIDTH || !edit(addThing(city, kind, w.x, 0))) return;
    const made = [...city.street.values()].find((t) => t.kind === kind && t.x === placeAt(kind, w.x)); if (made) laying = { id: made.id, off: 0 };
    sideSaid(w.x); return;
  }
  if (isShop(kind)) {
    // each row of shops passed over takes the chosen trade, once
    const x = Math.floor(w.x); const spot = w.y > -0.6 && cellAt(city, x, 0, ui.layer) && here().spots.get(key(ui.layer, x, 0));
    if (!spot || laying.shops.has(spot.section)) return;
    laying.shops.add(spot.section); if (isAction(kind) || here().sections.get(spot.section).look.trade !== tradeOf(kind)) edit(openShop(city, here(), kind, w.x, w.y, ui.layer).changes);
    return;
  }
  if (!level(kind, w.y) || w.x < 0 || w.x > WIDTH) return;
  const gap = spacing(kind); let x = laying.last;
  if (x === null) { x = snap(w.x); edit(addThing(city, kind, x, ui.layer)); }
  else while (Math.abs(w.x - x) >= gap) { x = snap(x + Math.sign(w.x - x) * gap); edit(addThing(city, kind, x, ui.layer)); }
  laying.last = x;
}
/** The game's own thing under a point, leaving a building behind it to be tapped above the footpath. */
const ownHere = (w) => ownAt(here().links, w.x, w.y, !!cellAt(city, Math.floor(w.x), Math.floor(w.y), ui.layer) || !!drawnAt(city, w.x, w.y, ui.layer));
/** Takes away whatever stands on the street under a point; true if something did. own: the game's own things too. */
function clearStreet(w, own) {
  const held = thingAt(city, w.x, w.y, ui.layer); if (held) { edit(removeThing(city, held.id)); return true; }
  const link = own && ownHere(w); if (link) { turn({ changes: setPref(city, link.id, 'none'), label: LINK_NAMES[link.type].none }, () => null); return true; }
  return false;
}

// ---- a name for a shop's sign ----
let naming = null; // where the sign being named is: { w, layer }
function askName(at, w, sign = null) {
  naming = { w, layer: ui.layer, by: sign?.sign }; el('namebox').hidden = false; el('toast').hidden = true;
  const input = el('name-input'); input.value = sign ? sign.words ?? '' : at.thing?.name ?? at.section?.look.name ?? '';
  input.placeholder = sign && sign.piece !== 'post-street' ? 'Words (use / for a second line)' : sign ? 'Street name (use / for two)' : 'Name on the sign';
  input.focus(); input.select();
}
function closeName() { if (!naming) return; naming = null; el('namebox').hidden = true; el('name-input').blur(); }
el('namebox').addEventListener('submit', (e) => {
  e.preventDefault(); if (!naming) return;
  const { w, layer, by } = naming; const text = el('name-input').value; closeName();
  edit(by ? writeSign(city, by, text) : nameShop(city, shopAt(city, depths[layer], w.x, w.y, layer), text));
});
el('name-cancel').addEventListener('click', closeName);

/** Makes a tapped change, and shows what it was. */
function turn({ changes, label }, mark_) {
  const done = edit(changes);
  if (done) flash = { mark: mark_(), until: clock() + 0.5 };
  if (label) toast(label);
}
function tap(sx, sy) {
  closeMenu(); if (ui.tool === 'move') return;
  const w = world(sx, sy); const x = Math.floor(w.x); const y = Math.floor(w.y);
  if (ui.tool === 'street') return streetTap(w);
  if (stamping()) return stampAt(w);
  if (ui.tool === 'erase' && clearStreet(w, true)) return;
  if (ui.tool === 'change' && ui.change === 'save') {
    const drawn = drawnAt(city, w.x, w.y, ui.layer);
    if (drawn) { const q = box(drawn.parts.flat()); return keepBuilding(captureDrawn(drawn), { x: q.x0, y: q.y0, w: q.x1 - q.x0, h: q.y1 - q.y0, colour: '#ffe9a8', fill: 0.2 }); }
    const t = changeTarget(w);
    if (!t || t.link) return toast('Tap a building to save it', 2);
    return keepBuilding(capture(city, here(), t.x, t.y, ui.layer), sectionMark(t.x, t.y));
  }
  if (ui.tool === 'change') {
    const held = thingAt(city, w.x, w.y, ui.layer); if (held) return turn(turnThing(city, held.id), () => thingMark(held.kind, held.x, undefined, held.w));
    const own = ownHere(w); if (own) return turn(cycleLink(city, own), () => thingMark(own.choice, own.x0 + 0.5));
  }
  // a drawn building is in front of the blocks, so it is the one tapped: it goes, or it takes its next look
  const sketch = drawnAt(city, w.x, w.y, ui.layer);
  if (sketch) { edit(ui.tool === 'erase' ? removeDrawn(city, sketch.id) : turnDrawn(city, sketch.id)); return; }
  if (drawingTool()) {
    if (w.y < -0.7 || w.x < 0 || w.x > WIDTH) return;
    if (inside(x, y) && cellAt(city, x, y, ui.layer)) return toast('That is a block building: choose Blocks to change it', 2.6);
    if (ui.mode === 'quick') edit(art.tap(city, w.x, Math.max(0, w.y), ui.look, ui.colour, ui.layer).changes);
    return;
  }
  if (!inside(x, y)) return;
  if (ui.tool === 'erase') { edit(removeBlock(city, x, y, ui.layer)); return; }
  const there = cellAt(city, x, y, ui.layer);
  if (ui.tool === 'change') {
    const f = fitUnder(w); if (f) return turn(cycleFit(city, f), () => fitMark(f));
    const t = changeTarget(w);
    if (!t) { const h = heldUnder(w); if (h) turn(cycleHeld(city, h), () => heldMark(h)); return; }
    if (t.link) return turn(cycleLink(city, t.link), () => linkMark(t.link));
    return turn(cycleSection(city, here(), t, ui.change, ui.layer), () => sectionMark(t.x, t.y));
  }
  if (!there && coversColumn(city, x)) return toast('A side street runs here', 2);
  if (!there && coversLot(city, x, y, ui.layer)) return toast(TAKEN, 2.4);
  if (!there) { edit(addBlock(city, x, y, styleFor(city, ui.style, x, y, ui.layer), ui.layer)); return; }
  const at = detailAt(city, here(), w.x, w.y, ui.layer);
  turn(cycleDetail(city, here(), at, ui.layer), () => detailMark(at));
}
/** Lays or clears every block along the line the pointer has travelled. */
function strokeTo(sx, sy) {
  const w = world(sx, sy); const from = lastStroke ?? w; const steps = Math.max(1, Math.ceil(Math.hypot(w.x - from.x, w.y - from.y) / 0.2));
  const changes = [];
  for (let i = 0; i <= steps; i++) {
    const wx = from.x + ((w.x - from.x) * i) / steps; const wy = from.y + ((w.y - from.y) * i) / steps;
    const x = Math.floor(wx); const y = Math.floor(wy);
    // (a drag takes away only what was put there: the game's own things go when their buildings do)
    const held = ui.tool === 'erase' ? thingAt(city, wx, wy, ui.layer) : null;
    if (held) { changes.push(...removeThing(city, held.id)); continue; }
    const sketch = ui.tool === 'erase' ? drawnAt(city, wx, wy, ui.layer) : null;
    if (sketch) { changes.push(...(isPainted(sketch) ? eraseAt(city, wx, wy, ui.layer) : removeDrawn(city, sketch.id))); continue; }
    if (!inside(x, y)) continue;
    changes.push(...(ui.tool === 'erase' ? removeBlock(city, x, y, ui.layer) : addBlock(city, x, y, styleFor(city, ui.style, x, y, ui.layer), ui.layer)));
  }
  lastStroke = w; edit(changes);
}
function stepBack(redo) { closeName(); const step = redo ? history.redo(city) : history.undo(city); if (!step) return; changed(redo ? step : step.map((c) => ({ ...c, before: c.after, after: c.before })).reverse()); }

// ---- the population ticker ----
let counted = 0; let counting = 0; let countedAt = 0;
/** Sets the ticker climbing (or falling) to the number of people the buildings hold, side streets and all. */
function countPeople(at = false) {
  const target = population(root);
  if (at) counted = target;
  const show_ = () => { el('people-count').textContent = Math.round(counted).toLocaleString('en-AU'); };
  show_(); if (counting || counted === target) return;
  countedAt = clock();
  const tick = () => {
    const now = clock(); const dt = Math.min(0.1, now - countedAt); countedAt = now; const to = population(root);
    // quickly when far off, then one person at a time
    const step = Math.max(14 * dt, Math.abs(to - counted) * Math.min(1, dt * 2.6));
    counted = Math.abs(to - counted) <= step ? to : counted + Math.sign(to - counted) * step; show_();
    counting = counted === to ? 0 : requestAnimationFrame(tick);
  };
  counting = requestAnimationFrame(tick);
}

// ---- down a side street and back ----
const kept = new Map(); // by side street: its undo steps and where we were looking
/** Changes which street is being built on: everything drawn, moving or half done is put away and worked out afresh. */
function goTo(next, steps, to, layer) {
  if (art.drawing) art.cancel(); closeMenu(); closeName(); history.end();
  city = next; history = steps; ui.layer = layer;
  born.clear(); works.clear(); partBorn.clear(); gone = []; fresh.clear(); leaving = []; growUntil = 0; mark = null; flash = null; laying = null; lastShape = null; lastStroke = null; dragFrom = null; fling = null; tween = null;
  for (const n of DEPTHS) depths[n] = bare();
  motion = createMotion(1); around = null; steppedAt = 0; sides = [];
  art.reset(); recompute(false); art.sync(city, clock(), false);
  cam = to ? clampCamera(to, view) : places().length ? fitCamera(places(), view) : startCamera(view);
  buttons(); saveSoon(); request();
}
function goDown(id) {
  if (away || !city.street.has(id)) return;
  const sub = insideCity(root, id); const was = kept.get(id);
  away = { id, cam: { ...cam }, history, layer: ui.layer };
  goTo(sub, was?.history ?? createHistory(), was?.cam, 0);
  toast(hasBuilt(sub) ? 'Down the side street' : 'An empty street: build what you like on it', 2.8);
}
function comeBack() {
  if (!away) return; const { id, cam: to, history: steps, layer } = away;
  kept.set(id, { history, cam: { ...cam } }); away = null;
  goTo(root, steps, to, layer);
}
el('back-main').addEventListener('click', comeBack);
const doors = new Map(); // a button at the mouth of each side street
/** Keeps a button at the mouth of each side street in sight. */
function placeDoors() {
  const wanted = away ? [] : sides;
  for (const [id, b] of doors) if (!wanted.some((t) => t.id === id)) { b.remove(); doors.delete(id); }
  for (const t of wanted) {
    let b = doors.get(t.id);
    if (!b) {
      b = document.createElement('button'); b.textContent = 'Go down this street \u25B2'; b.dataset.testid = `enter-${t.id}`; b.addEventListener('click', () => goDown(t.id));
      el('enters').append(b); doors.set(t.id, b);
    }
    // (it stands over the road, just above the mouth, where nothing can be built; the mouth is left free for dragging)
    const at = toScreen(cam, view, t.x, 0.55); const off = at.x < -20 || at.x > view.w + 20 || at.y < -40 || at.y > view.h;
    b.hidden = off; if (!off) { b.style.left = `${Math.round(at.x)}px`; b.style.top = `${Math.round(Math.max(30, Math.min(at.y, view.h - 34)))}px`; }
  }
  el('back-main').hidden = !away;
}

/** A click or tap on the street (look and hold has its own way in). */
const clicked = (sx, sy) => { if (!resting && !gaze?.echo(sx, sy)) tap(sx, sy); };
attachInput(canvas, {
  still: gazing,
  pans: (e) => full || ui.tool === 'move' || e.button === 1 || e.button === 2 || space || (e.pointerType === 'touch' && ui.fingerMoves),
  pen: () => { if (ui.penSeen) return; ui.penSeen = true; ui.fingerMoves = true; buttons(); saveSoon(); toast('Pencil builds, fingers move. Change this in the menu.', 3.2); },
  stop: () => { fling = null; tween = null; closeMenu(); closeName(); },
  tap: (sx, sy) => (full ? offerExit() : clicked(sx, sy)),
  // with the Change tool a drag only looks around
  strokeStart: (sx, sy) => {
    if (ui.tool === 'change' || stamping()) { dragFrom = { sx, sy }; return; }
    if (ui.tool === 'street') { history.begin(); laying = null; streetStroke(sx, sy); return; }
    if (drawingTool()) { mark = null; art.begin(ui.mode, { style: ui.mode === 'pen' ? ui.sketch : ui.look, colour: ui.colour, level: ui.tidy, layer: ui.layer }, dot(sx, sy)); buttons(); request(); return; }
    history.begin(); lastStroke = null; strokeTo(sx, sy);
  },
  strokeTo: (sx, sy, between) => {
    if (art.drawing) { art.add((between?.length ? between : [{ x: sx, y: sy }]).map((q) => dot(q.x, q.y)), eye()); requestInk(); return; }
    if (ui.tool === 'street') return streetStroke(sx, sy);
    if (ui.tool !== 'change' && !stamping()) return strokeTo(sx, sy); look({ ...cam, x: cam.x - (sx - dragFrom.sx) / cam.zoom, y: cam.y + (sy - dragFrom.sy) / cam.zoom }); dragFrom = { sx, sy }; mark = null;
  },
  strokeEnd: () => {
    if (art.drawing) {
      const got = art.end(city, eye());
      // too short a stroke to draw anything counts as a tap
      if (got.tap) { const p = toScreen(eye(), view, got.tap[0], got.tap[1]); tap(p.x, p.y); } else if (edit(got.changes) && ui.mode === 'pen') lastShape = got.id;
      buttons(); request(); return;
    }
    if (laying?.draw) { const got = drawAddition(city, laying.draw, ui.layer); mark = null; if (edit(got.changes) && got.label) toast(got.label, 2.4); else if (got.label) toast(got.label, 2.6); }
    history.end(); lastStroke = null; laying = null; buttons();
  },
  strokeCancel: () => { if (art.drawing) { art.cancel(); buttons(); request(); return; } const had = history.cancel(city); lastStroke = null; laying = null; for (const c of had) { born.delete(c.key); works.delete(c.key); } recompute(true, touched(had)); art.sync(city, clock()); buttons(); saveSoon(); request(); },
  pan: (dx, dy) => look({ ...cam, x: cam.x - dx / cam.zoom, y: cam.y + dy / cam.zoom }),
  fling: (vx, vy) => { if (Math.hypot(vx, vy) > 120) { fling = { vx, vy, t: clock() }; request(); } },
  zoom: (sx, sy, f) => {
    // (towards what is being worked on, while it is in sight: it stays where it is and the rest closes in or falls away)
    const b = focusBox(); const c = b && boxCentre(b); const p = c && toScreen(cam, view, c.x, c.y);
    if (p && p.x > 0 && p.x < view.w && p.y > 0 && p.y < view.h) look(zoomAt(cam, view, p.x, p.y, f)); else look(zoomAt(cam, view, sx, sy, f));
  },
  hover: (sx, sy) => { if (full) { mark = null; if (sx !== null) offerExit(); return; } if (art.drawing) return; mark = sx === null || (ui.tool === 'change' && dragFrom) ? null : { sx, sy }; if (sx === null) dragFrom = null; request(); },
});

// ---- buttons, menu and messages ----
function buttons() {
  el('undo').disabled = !history.canUndo; el('redo').disabled = !history.canRedo; el('reset').disabled = !hasBuilt(root);
  for (const b of $$('[data-tool]')) b.setAttribute('aria-pressed', b.dataset.tool === ui.tool);
  for (const b of $$('[data-style]')) b.setAttribute('aria-pressed', b.dataset.style === ui.style);
  for (const b of $$('[data-support]')) b.setAttribute('aria-pressed', b.dataset.support === city.settings.support);
  for (const b of $$('[data-fill]')) b.setAttribute('aria-pressed', b.dataset.fill === city.settings.fill);
  for (const b of $$('[data-finger]')) b.setAttribute('aria-pressed', (b.dataset.finger === 'move') === ui.fingerMoves);
  for (const b of $$('[data-connect]')) b.setAttribute('aria-pressed', (b.dataset.connect === 'on') === (city.settings.connect !== false));
  for (const b of $$('[data-kind]')) b.setAttribute('aria-pressed', b.dataset.kind === ui.change);
  for (const b of $$('[data-fires]')) b.setAttribute('aria-pressed', b.dataset.fires === ui.fires);
  for (const b of $$('[data-cleanup]')) b.setAttribute('aria-pressed', b.dataset.cleanup === ui.cleanup);
  for (const b of $$('[data-things]')) b.setAttribute('aria-pressed', (b.dataset.things === 'on') === (city.settings.things !== false));
  const blocks = ui.mode === 'blocks';
  for (const b of $$('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === ui.mode);
  for (const b of $$('[data-look]')) b.setAttribute('aria-pressed', +b.dataset.look === ui.look);
  for (const b of $$('[data-sketch]')) b.setAttribute('aria-pressed', +b.dataset.sketch === ui.sketch);
  for (const [i, b] of $$('[data-colour]').entries()) { b.style.background = DRAWN_STYLES[ui.look].colours[i]; b.setAttribute('aria-pressed', i === ui.colour); }
  for (const b of $$('[data-tidy]')) b.setAttribute('aria-pressed', b.dataset.tidy === ui.tidy);
  for (const b of $$('[data-music]')) b.setAttribute('aria-pressed', b.dataset.music === ui.music);
  for (const b of $$('[data-evolve]')) b.setAttribute('aria-pressed', b.dataset.evolve === ui.evolve);
  for (const b of $$('[data-run]')) b.setAttribute('aria-pressed', b.dataset.run === ui.run);
  for (const b of $$('[data-launchfull]')) b.setAttribute('aria-pressed', b.dataset.launchfull === ui.launchFull);
  el('music-full').textContent = ui.music === 'on' ? 'Music on' : 'Music off';
  el('tool-change').hidden = !blocks; el('tool-build').querySelector('span').textContent = blocks ? 'Build' : 'Draw';
  const street = ui.tool === 'street'; $('.groups').hidden = !street;
  for (const b of $$('[data-group]')) b.setAttribute('aria-pressed', b.dataset.group === ui.group);
  for (const row of $$('[data-picks]')) row.hidden = !street || row.dataset.picks !== ui.group;
  for (const b of $$('[data-pick]')) b.setAttribute('aria-pressed', b.dataset.pick === chosen());
  $('.styles').hidden = !blocks || ui.tool !== 'build';
  el('saved').hidden = !stamping();
  for (const b of $$('[data-fav]')) b.setAttribute('aria-pressed', +b.dataset.fav === ui.fav);
  $('.kinds').hidden = !blocks || ui.tool !== 'change';
  for (const q of ['.quick', '.swatches']) $(q).hidden = !(drawingTool() && ui.mode === 'quick');
  for (const q of ['.sketch', '.tidy']) $(q).hidden = !(drawingTool() && ui.mode === 'pen');
  const tip = el('tip'); tip.hidden = ui.tool !== 'erase' && ui.tool !== 'move';
  tip.textContent = ui.tool === 'erase' ? 'Tap or drag to take things and buildings away.' : 'Drag to look around. Pinch to zoom.';
  const built = used(city);
  for (const b of $$('[data-layer]')) { const n = +b.dataset.layer; b.setAttribute('aria-pressed', n === ui.layer); b.classList.toggle('built', built[n]); }
  const hint = el('hint'); const which = gazing() ? 'gaze' : ui.mode; if (hint.dataset.mode !== which) { hint.dataset.mode = which; hint.innerHTML = HINTS[which]; }
  hint.hidden = !!art?.drawing || street || (blocks ? city.cells.size + city.drawn.size + city.street.size > 0 : city.drawn.size > 0);
  el('show-speed').checked = ui.speed; el('speed').hidden = !ui.speed;
  // eye gaze
  app.classList.toggle('gaze', gazing()); app.classList.toggle('asleep', resting);
  if (gazing()) for (const d of $$('.mg')) d.open = true;
  for (const b of $$('[data-gaze]')) b.setAttribute('aria-pressed', b.dataset.gaze === ui.gaze);
  for (const b of $$('[data-hold]')) b.setAttribute('aria-pressed', b.dataset.hold === ui.hold);
  for (const b of $$('[data-pace]')) b.setAttribute('aria-pressed', b.dataset.pace === ui.pace);
  el('day-music').textContent = ui.music === 'on' ? 'Music on' : 'Music off'; el('day-evolve').textContent = ui.evolve === 'off' ? 'Builds: off' : `Builds: ${ui.evolve}`; el('day-pace').textContent = `Life: ${ui.pace}`;
  for (const b of $$('[data-blur]')) b.setAttribute('aria-pressed', b.dataset.blur === ui.blur);
  for (const b of $$('[data-blurfar]')) b.setAttribute('aria-pressed', b.dataset.blurfar === ui.blurFar);
  $('.hold').hidden = ui.gaze !== 'dwell';
  el('gz-undo').disabled = !history.canUndo; el('gz-redo').disabled = !history.canRedo;
  el('gz-layer').textContent = `Layer ${ui.layer + 1}`; el('gz-rest').textContent = resting ? 'Wake' : 'Rest'; el('gz-rest').setAttribute('aria-pressed', resting);
  turnPages();
}
/** With eye gaze a row of the palette shows as many big choices as fit, and More brings the next lot. */
function turnPages() {
  for (const row of $$('[data-picks]')) {
    const picks = [...row.querySelectorAll('[data-pick]')]; const more = row.querySelector('.more');
    const wide = row.clientWidth; const each = 104; const all = !gazing() || row.hidden || !wide || picks.length * each <= wide;
    const per = all ? picks.length : Math.max(3, Math.floor((wide - each) / each));
    const count = Math.ceil(picks.length / per); const page = (pages[row.dataset.picks] ?? 0) % count;
    for (const [i, b] of picks.entries()) b.classList.toggle('turned', Math.floor(i / per) !== page);
    more.hidden = all;
  }
}
let toastTimer = 0;
/** With eye gaze there is no tapping or dragging to speak of. */
const byEye = (text) => text.replace(' Drag a thing to move it.', '').replace('Tap or drag along', 'Look along').replace('or drag along a row ', '').replace(/Tap/g, 'Choose').replace(/tap/g, 'choose');
function toast(text, seconds = 1.5) { const t = el('toast'); t.textContent = gazing() ? byEye(text) : text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, seconds * 1000); }
let sure = false;
function closeMenu() { el('menu-panel').hidden = true; el('menu').setAttribute('aria-expanded', 'false'); sure = false; el('clear').textContent = 'Start again'; }

el('clock').addEventListener('click', () => showDay(el('daybox').hidden));
el('day-close').addEventListener('click', () => showDay(false));
el('play').addEventListener('click', () => { playing = !playing; keepTime(); faced = ''; clockFace(); saveSoon(); request(); });
el('hour').addEventListener('input', (e) => { playing = false; keepTime(); setHour(+e.target.value); });
for (const b of $$('[data-hour]')) b.addEventListener('click', () => { playing = false; keepTime(); faced = ''; setHour(+b.dataset.hour); });
/** The music goes with the day: it plays while the day plays, from the hour it is, and is quiet while the day is held. */
function keepTime() { if (playing && ui.music === 'on') music.play(ui.hour); else music.pause(); }
const setMusic = (v) => { ui.music = v; keepTime(); faced = ''; buttons(); clockFace(); saveSoon(); };
for (const b of $$('[data-music]')) b.addEventListener('click', () => setMusic(b.dataset.music));
el('music-full').addEventListener('click', () => { setMusic(ui.music === 'on' ? 'off' : 'on'); offerExit(); });
// ---- an evolving city: left open and alone, it builds itself, a step at a time (see core/evolve.js) ----
let evolveWait = 0; let held = false;
for (const name of ['pointerdown']) window.addEventListener(name, () => { held = true; }, { capture: true, passive: true });
for (const name of ['pointerup', 'pointercancel']) window.addEventListener(name, () => { held = false; }, { capture: true, passive: true });
setInterval(() => {
  // (not while hidden, while a finger or pen is down, or while down a side street)
  if (ui.evolve === 'off' || !started || document.hidden || held || away) { evolveWait = 0; return; }
  evolveWait += 0.5; if (evolveWait < EVOLVE_PACES[ui.evolve]) return;
  evolveWait = 0; const changes = evolveStep(root); if (changes.length) changed(changes); else saveSoon();
}, 500);
for (const b of $$('[data-evolve]')) b.addEventListener('click', () => {
  const was = ui.evolve; ui.evolve = b.dataset.evolve; evolveWait = 0; buttons(); saveSoon();
  if (was === 'off' && ui.evolve !== 'off' && started) toast('Left alone, the city builds itself, from the back forward', 3.6);
});
// ---- the opening screen: choices before anyone starts. Its button is a tap, so the music may start with it. (A browser
// driven by a test goes straight in; ?start shows the screen all the same.) ----
let started = !!navigator.webdriver && !/[?&]start\b/.test(location.search);
el('start').hidden = started; el('start-go').textContent = hasBuilt(root) ? 'Continue' : 'Start';
for (const b of $$('[data-run]')) b.addEventListener('click', () => { ui.run = b.dataset.run; buttons(); saveSoon(); });
for (const b of $$('[data-launchfull]')) b.addEventListener('click', () => { ui.launchFull = b.dataset.launchfull; buttons(); saveSoon(); });
el('start-go').addEventListener('click', () => {
  started = true; el('start').hidden = true;
  if (ui.run === 'run') { playing = true; keepTime(); faced = ''; clockFace(); }
  if (ui.launchFull === 'on') fillScreen(true);
  saveSoon(); request();
});
if (!started) el('start-go').focus();
el('menu').addEventListener('click', () => { if (!el('menu-panel').hidden) return closeMenu(); showDay(false); el('menu-panel').hidden = false; el('menu').setAttribute('aria-expanded', 'true'); wake['menu-panel'](); });
el('undo').addEventListener('click', () => stepBack(false));
el('redo').addEventListener('click', () => stepBack(true));
const setTool = (t) => { closeName(); ui.tool = t; mark = null; dragFrom = null; buttons(); saveSoon(); request(); if (t === 'change') toast('Tap a building, or anything on or round it.', 2.6); if (t === 'street') streetHelp(); };
const HELP = { ...Object.fromEntries(PAINT_STYLES.map((s, i) => [`paint:${i}`, `${s.name}: tap or drag to paint a house on. Low for stumps or a deck, the middle for rooms, high for roof; high again over a roofed room for upstairs.`])), 'add-draw': 'Draw round an addition beside a house: a wide low shape is a carport, a small one a shed, a line a lean-to.', 'add-auto': 'Tap a house and the game adds what suits it: no menu needed.', 'add-off': 'Tap a house to take off the last thing added to it.', 'mess-up': 'Tap any building to make it messier.', 'mess-down': 'Tap any building to tidy it.', 'mess-rundown': 'Tap any building to run it down: stains, boards and junk (a house gets long grass too).', 'mess-spotless': 'Tap any building to clean it right up.', 'mess-trash': 'Tap any building to trash it: a derelict house is open to the weather; a block-built one is fully run-down.', 'side-street': 'Tap the road to start a side street, then press Go down this street.', 'shop-name': 'Tap any sign to write your own words: a shop, billboard, painted wall or street sign.', 'shop-shut': 'Tap a shop to shut it, or to open it again.' };
const streetHelp = () => toast((away && chosen() === 'side-street' ? 'Side streets lead off the Main Street only, for now' : HELP[chosen()]) ?? (isShop(chosen()) ? 'Tap a building to open the shop. Tap again for another front.' : isHouseAction(chosen()) ? 'Tap a house.' : chosen().startsWith('paint:') ? 'Tap or drag to paint a house on.' : isLot(chosen()) ? (lotColours(chosen()) ? 'Tap along the street to put it down. Tap it again for another colour.' : 'Tap along the street to put it down. Tap it again to turn it round.') : 'Tap or drag along the street. Drag a thing to move it.'), 3);
// (the menu keeps one section open at a time, except for eye gaze, which lays them all out)
for (const d of $$('.mg')) d.addEventListener('toggle', () => { if (d.open && !gazing()) for (const o of $$('.mg')) if (o !== d) o.open = false; });
for (const b of $$('[data-group]')) b.addEventListener('click', () => { closeName(); ui.group = b.dataset.group; mark = null; buttons(); saveSoon(); streetHelp(); request(); });
for (const b of $$('[data-pick]')) b.addEventListener('click', () => { closeName(); if (b.dataset.pick === 'draw-house') { ui.mode = 'pen'; if (ui.sketch < 3) ui.sketch = 3; setTool('build'); toast('Draw round a house and it is built to fit, with its yard. The house styles are at the end of the Pen styles. Street goes back.', 4); return; }
    ui.picks[ui.group] = b.dataset.pick; buttons(); saveSoon(); if (isAction(chosen()) || isLot(chosen())) streetHelp(); });
/** Chooses the layer to build on. The ones in front of it turn see-through. */
const setLayer = (n) => { if (!DEPTHS.includes(n)) return; closeMenu(); closeName(); ui.layer = n; lastShape = null; mark = null; dragFrom = null; flash = null; buttons(); saveSoon(); request(); toast(DEPTH_NAMES[n]); };
for (const b of $$('[data-layer]')) b.addEventListener('click', () => setLayer(+b.dataset.layer));
const setMode = (m) => { closeMenu(); closeName(); ui.mode = m; if (m !== 'blocks' && (ui.tool === 'change' || ui.tool === 'move')) ui.tool = 'build'; lastShape = null; mark = null; dragFrom = null; buttons(); saveSoon(); request(); };
for (const b of $$('[data-mode]')) b.addEventListener('click', () => setMode(b.dataset.mode));
for (const b of $$('[data-look]')) b.addEventListener('click', () => { ui.look = +b.dataset.look; buttons(); saveSoon(); });
for (const b of $$('[data-sketch]')) b.addEventListener('click', () => { ui.sketch = +b.dataset.sketch; buttons(); saveSoon(); });
for (const b of $$('[data-colour]')) b.addEventListener('click', () => { ui.colour = +b.dataset.colour; buttons(); saveSoon(); });
// a neatness redraws the shape just made, so that the difference can be seen, and sets how the next ones come out
for (const b of $$('[data-tidy]')) b.addEventListener('click', () => { ui.tidy = b.dataset.tidy; if (lastShape !== null) edit(retidy(city, lastShape, ui.tidy)); const next = [...city.drawn.values()].find((o) => o.id === lastShape); if (!next) lastShape = null; buttons(); saveSoon(); });
for (const b of $$('[data-kind]')) b.addEventListener('click', () => {
  ui.change = b.dataset.kind; buttons(); saveSoon();
  if (ui.change === 'wear') toast('Tap a building: round from fresh paint to run-down', 2.8);
  if (ui.change === 'save') toast('Tap a building to save it', 2.4);
});
// (the day panel's quick buttons step round the same choices as the menu)
const stepper = (id, list, now, press) => el(id).addEventListener('click', () => { const i = list.indexOf(now()); el(press(list[(i + 1) % list.length])).click(); });
stepper('day-music', ['on', 'off'], () => ui.music, (v) => `music-${v}`);
stepper('day-evolve', EVOLVE_NAMES.map(([v]) => v), () => ui.evolve, (v) => `evolve-${v}`);
stepper('day-pace', PACE_CHOICES.map(([v]) => v), () => ui.pace, (v) => `pace-${v}`);
for (const b of $$('[data-pace]')) b.addEventListener('click', () => { ui.pace = b.dataset.pace; buttons(); saveSoon(); request(); });
for (const b of $$('[data-blur]')) b.addEventListener('click', () => { ui.blur = b.dataset.blur; buttons(); saveSoon(); request(); });
for (const b of $$('[data-blurfar]')) b.addEventListener('click', () => { ui.blurFar = b.dataset.blurfar; buttons(); saveSoon(); request(); });
for (const b of $$('[data-fires]')) b.addEventListener('click', () => { ui.fires = b.dataset.fires; buttons(); saveSoon(); });
for (const b of $$('[data-cleanup]')) b.addEventListener('click', () => { ui.cleanup = b.dataset.cleanup; buttons(); saveSoon(); });
for (const b of $$('[data-things]')) b.addEventListener('click', () => { city.settings.things = b.dataset.things === 'on'; changed(); });
for (const b of $$('[data-connect]')) b.addEventListener('click', () => { city.settings.connect = b.dataset.connect === 'on'; changed(); });
for (const b of $$('[data-tool]')) b.addEventListener('click', () => setTool(b.dataset.tool));
for (const b of $$('[data-style]')) b.addEventListener('click', () => {
  // (parks are put down with the Street tool)
  if (b.dataset.style === 'parks') { ui.group = 'park'; setTool('street'); return; }
  ui.style = b.dataset.style; mark = null; buttons(); saveSoon(); request();
  if (GROWS[ui.style]) toast(GROWS[ui.style], 3.6);
  if (ui.style === 'height') toast('Shops at the street, flats above them, offices higher up', 2.8);
  if (ui.style === 'surprise') toast('Each new building is a surprise', 2.4);
});
/** The row of saved buildings, with a way to let the chosen one go. */
function renderSaved() {
  const row = el('saved'); ui.fav = Math.max(0, Math.min(ui.fav, saved.length - 1));
  row.innerHTML = saved.length
    ? `${saved.map((_, i) => `<button data-fav="${i}" data-testid="fav-${i}" aria-label="Saved building ${i + 1}" aria-pressed="${i === ui.fav}"><canvas width="128" height="128"></canvas></button>`).join('')}<button class="forget" data-testid="forget">Forget</button>`
    : '<p class="tip">To save a building: choose Change, then Save, and tap it.</p>';
  for (const [i, b] of [...row.querySelectorAll('[data-fav]')].entries()) { savedPicture(b.querySelector('canvas'), saved[i]); b.addEventListener('click', () => { ui.fav = i; buttons(); saveSoon(); }); }
  row.querySelector('.forget')?.addEventListener('click', () => { saved.splice(ui.fav, 1); keepSaved(); renderSaved(); buttons(); toast('Forgotten', 1.2); });
}
for (const b of $$('[data-fill]')) b.addEventListener('click', () => { if (FILL_SETTINGS.includes(b.dataset.fill)) city.settings.fill = b.dataset.fill; changed(); });
for (const b of $$('[data-support]')) b.addEventListener('click', () => { if (SUPPORT_CHOICES.includes(b.dataset.support)) city.settings.support = b.dataset.support; changed(); });
for (const b of $$('[data-finger]')) b.addEventListener('click', () => { ui.fingerMoves = b.dataset.finger === 'move'; buttons(); saveSoon(); });
el('example').addEventListener('click', () => { closeMenu(); ui.layer = 0; const added = exampleStreet(city, cam.x); if (!edit(added)) return toast('There is no clear stretch of street left'); glide(fitCamera(added.filter((c) => c.after).map((c) => c.after), view)); });
el('big').addEventListener('click', () => { closeMenu(); ui.layer = 0; if (edit(bigCity(city))) { glide(fitCamera([...city.cells.values()], view)); toast('Undo takes the big city away again', 2.6); } });
el('clear').addEventListener('click', () => {
  if (!sure) { sure = true; el('clear').textContent = 'Tap again to clear everything (Undo brings it back)'; return; }
  closeMenu(); edit(clearAll(city));
});
// ---- Reset, beside Undo: the whole street goes, on a second tap ----
let armed = 0;
function disarm() { clearTimeout(armed); armed = 0; el('reset').textContent = 'Reset'; el('reset').classList.remove('sure'); }
el('reset').addEventListener('click', () => {
  closeMenu(); closeName();
  if (!armed) { armed = setTimeout(disarm, 6000); el('reset').textContent = 'Clear all?'; el('reset').classList.add('sure'); toast(away ? 'Tap Clear all? again: this wipes the whole city, not only this side street' : 'Tap Clear all? again to wipe the street', 3); return; }
  // (Reset always wipes the whole city: from down a side street it comes back to the main street first)
  disarm(); if (away) comeBack();
  if (edit(clearAll(root))) toast('All cleared. Undo brings it back', 2.8);
});
// (tapping anything else calls it off)
document.addEventListener('pointerdown', (e) => { if (armed && !el('reset').contains(e.target)) disarm(); }, true);
// ---- full screen: nothing but the street, to look at ----
let full = false; let fading = 0;
const browserFull = () => document.fullscreenElement ?? document.webkitFullscreenElement;
/** Shows the way out for a few seconds. */
function offerExit() { const b = el('fullbar'); b.classList.remove('faded'); clearTimeout(fading); fading = setTimeout(() => b.classList.add('faded'), 4000); }
function fillScreen(on) {
  if (on === full) return; full = on; app.classList.toggle('full', on); el('fullbar').hidden = !on; mark = null; flash = null;
  if (on) {
    closeMenu(); closeName(); showDay(false); offerExit(); toast('Drag to look around. Tap for the way out.', 3.2);
    // (the browser's own frame goes too, where the browser allows it: not every phone does)
    const page_ = document.documentElement; const ask = page_.requestFullscreen ?? page_.webkitRequestFullscreen;
    try { ask?.call(page_)?.catch?.(() => {}); } catch { /* the panels are hidden all the same */ }
  } else {
    clearTimeout(fading);
    if (browserFull()) { try { (document.exitFullscreen ?? document.webkitExitFullscreen).call(document)?.catch?.(() => {}); } catch { /* the browser has already left */ } }
  }
  request();
}
el('fill').addEventListener('click', () => fillScreen(true));
el('leave').addEventListener('click', () => fillScreen(false));
// (leaving the browser's full screen by its own button, a swipe or Escape leaves this one too)
for (const name of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(name, () => { if (full && !browserFull()) fillScreen(false); });
// ---- a photo, a short film, and the city as a file ----
let photo = false; let film = null;
const when = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
/** Gives a file to the person: through the share sheet on a touch screen (to Photos or Files), as a download elsewhere. */
async function giveFile(blob, name, what) {
  const file = new File([blob], name, { type: blob.type });
  try { if ('ontouchstart' in window && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'Longland St' }); toast(`${what} shared`, 2); return; } }
  catch (e) { if (e?.name === 'AbortError') return; }
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000); toast(`${what} saved as ${name}`, 3.4);
}
function takePhoto() { if (photo) return; closeMenu(); photo = true; mark = null; flash = null; request(); }
el('photo').addEventListener('click', takePhoto); el('photo-full').addEventListener('click', () => { takePhoto(); offerExit(); });
/** The words on the film buttons: how long it has run, or what they do. */
function labelFilm() {
  const secs = film ? Math.floor(clock() - film.since) : 0; const stop = `Stop ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  el('record').textContent = film ? stop : 'Record a short film'; el('record-full').textContent = film ? stop : 'Record';
}
function stopFilm() { if (!film) return; clearTimeout(film.end); clearInterval(film.tick); try { film.rec.stop(); } catch { film = null; labelFilm(); } }
function recordFilm() {
  if (film) { stopFilm(); return; }
  if (!canvas.captureStream || !window.MediaRecorder) { toast('This browser cannot record a film', 3.2); return; }
  closeMenu();
  const type = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported?.(t));
  const video = canvas.captureStream(30); for (const t of music.stream()?.getAudioTracks() ?? []) video.addTrack(t);
  let rec; try { rec = new MediaRecorder(video, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 8e6 }); } catch { toast('This browser cannot record a film', 3.2); return; }
  const parts = []; rec.ondataavailable = (e) => { if (e.data?.size) parts.push(e.data); };
  rec.onstop = () => { const kind = rec.mimeType || type || 'video/webm'; const blob = new Blob(parts, { type: kind }); film = null; labelFilm(); if (blob.size) giveFile(blob, `longland-st-${when()}.${kind.includes('mp4') ? 'mp4' : 'webm'}`, 'Film'); };
  rec.start(500); film = { rec, since: clock(), end: setTimeout(stopFilm, 60000), tick: setInterval(labelFilm, 500) }; labelFilm(); request(); toast('Recording for up to a minute. Press Stop to finish', 3.2);
}
el('record').addEventListener('click', recordFilm); el('record-full').addEventListener('click', () => { recordFilm(); offerExit(); });
// the city as a file, and a file as the city (what it replaces is kept, once, to bring back)
const hasReplaced = () => { try { return !!localStorage.getItem(`${STORE}.replaced`); } catch { return false; } };
const showReplaced = () => { el('bring-back').hidden = !hasReplaced(); };
function replaceCity(got, said) {
  try { if (hasBuilt(root)) localStorage.setItem(`${STORE}.replaced`, JSON.stringify({ city: toData(root), saved })); } catch { /* nothing to keep it in */ }
  closeMenu(); root = got.city; away = null; kept.clear(); if (got.buildings.length) { saved = got.buildings; keepSaved(); renderSaved(); }
  goTo(root, createHistory(), null, 0); showReplaced(); toast(said, 3.6);
}
el('save-file').addEventListener('click', () => { closeMenu(); giveFile(new Blob([JSON.stringify(makeBackup(root, saved))], { type: 'application/json' }), `longland-st-city-${when()}.json`, 'City'); });
el('load-file').addEventListener('click', () => el('file-in').click());
el('file-in').addEventListener('change', async (e) => {
  const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
  const got = readBackup(await file.text()); if (got.error) { toast(got.error, 3.4); return; }
  replaceCity(got, 'City loaded. What was here before is kept in the menu');
});
el('bring-back').addEventListener('click', () => {
  try { const was = JSON.parse(localStorage.getItem(`${STORE}.replaced`)); const got = readBackup(JSON.stringify({ kind: 'longland-st-city', version: 1, city: was.city, buildings: was.saved })); if (got.error) toast(got.error, 3); else replaceCity(got, 'The street you replaced is back'); }
  catch { toast('Nothing to bring back'); }
});
// ---- eye gaze ----
function setGaze(mode) {
  if (!GAZE_MODES.some(([m]) => m === mode)) return;
  const was = gazing(); ui.gaze = mode; resting = false; mark = null; closeName();
  if (gazing()) { ui.mode = 'blocks'; lastShape = null; if (ui.tool === 'move') ui.tool = 'build'; }
  if (mode === 'off') closeMenu();
  buttons(); saveSoon(); gaze?.wake();
  // blocks big enough to look at, once the screen has taken its new shape
  if (gazing() && !was) requestAnimationFrame(() => { if (cam && cam.zoom < GAZE_ZOOM) zoomStep(GAZE_ZOOM / cam.zoom); buttons(); });
}
for (const b of $$('[data-gaze]')) b.addEventListener('click', () => setGaze(b.dataset.gaze));
for (const b of $$('[data-hold]')) b.addEventListener('click', () => { ui.hold = b.dataset.hold; buttons(); saveSoon(); });
for (const b of $$('[data-more]')) b.addEventListener('click', () => { pages[b.dataset.more] = (pages[b.dataset.more] ?? 0) + 1; turnPages(); });
const nudge = (dx, dy) => glide(clampCamera({ ...cam, x: cam.x + (dx * view.w * 0.22) / cam.zoom, y: cam.y + (dy * view.h * 0.22) / cam.zoom }, view));
const RAIL = {
  left: () => nudge(-1, 0), right: () => nudge(1, 0), up: () => nudge(0, 1), down: () => nudge(0, -1),
  closer: () => zoomStep(1.3), further: () => zoomStep(1 / 1.3), undo: () => stepBack(false), redo: () => stepBack(true),
  layer: () => setLayer((ui.layer + 1) % LAYERS), menu: () => el('menu').click(), time: () => showDay(el('daybox').hidden),
  rest: () => { resting = !resting; showDay(false); closeMenu(); closeName(); mark = null; buttons(); request(); },
};
for (const b of $$('[data-gz]')) b.addEventListener('click', () => RAIL[b.dataset.gz]());
el('menu-close').addEventListener('click', closeMenu);
el('full-screen').addEventListener('click', async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); closeMenu(); }
  catch { toast('The browser wants a real click for this: or press F11', 3.2); }
});
/** Says in the menu whether the pointer is following the eyes, which look and hold needs. */
setInterval(() => { if (el('menu-panel').hidden || !gaze) return; el('gaze-seen').textContent = ui.gaze === 'dwell' ? (gaze.seeing() ? 'The pointer is moving: the game can see it.' : 'The pointer is not moving. Look and hold needs it to follow the eyes.') : ''; }, 600);
el('show-speed').addEventListener('change', (e) => { ui.speed = e.target.checked; buttons(); saveSoon(); request(); });
/** Zoom buttons hold the street where it is when it is in sight, so that zooming in does not leave only sky. */
const zoomStep = (f) => { const fb = focusBox(); if (fb) return glide(zoomToward(cam, view, fb, f)); const street = toScreen(cam, view, 0, 0).y; glide(zoomAt(cam, view, view.w / 2, street > 0 && street < view.h * 1.1 ? Math.min(street, view.h * 0.88) : view.h / 2, f)); };
el('zoom-in').addEventListener('click', () => zoomStep(1.5));
el('zoom-out').addEventListener('click', () => zoomStep(1 / 1.5));
/** Everything built, as places for the view to take in. */
/** How high something on a layer shows, as a place on the front (across, the middle of the screen is the same on all). */
const raised = (layer, p) => ({ x: p.x, y: Math.ceil(p.y * SCALE[layer] + RISE[layer]) });
const places = () => [...[...city.cells.values()].map((c) => raised(c.layer, c)), ...[...city.street.values()].map((t) => raised(t.layer, { x: Math.floor(t.x), y: 0 })), ...[...city.drawn.values()].flatMap((b) => { const q = box(b.parts.flat()); return [raised(b.layer ?? 0, { x: Math.floor(q.x0), y: 0 }), raised(b.layer ?? 0, { x: Math.ceil(q.x1) - 1, y: Math.ceil(q.y1) - 1 })]; })];
el('zoom-fit').addEventListener('click', () => glide(fitCamera(places(), view)));
for (const b of $$('[data-level]')) b.addEventListener('click', () => { closeMenu(); setLevel(b.dataset.level); });

let space = false;
window.addEventListener('keydown', (e) => {
  // (typing a name is only typing)
  if (e.target === el('name-input')) { if (e.key === 'Escape') closeName(); return; }
  if (e.code === 'Space') { space = true; e.preventDefault(); return; }
  const k = e.key.toLowerCase();
  // (in full screen nothing is built: only the way out)
  if (full) { if (k === 'escape' || k === 'f') fillScreen(false); return; }
  if (k === 'f' && !e.metaKey && !e.ctrlKey && !gazing()) return fillScreen(true);
  if ((e.metaKey || e.ctrlKey) && (k === 'z' || k === 'y')) { e.preventDefault(); stepBack(k === 'y' || e.shiftKey); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (k === 'b') setTool('build'); if (k === 's') setTool('street'); if (k === 'c' && ui.mode === 'blocks') setTool('change'); if (k === 'e') setTool('erase'); if (k === 'v') setTool('move');
  if (['1', '2', '3'].includes(k) && ui.mode === 'blocks') { ui.style = FAMILY_IDS[+k - 1]; setTool('build'); }
  if (k === '[') setLayer(ui.layer + 1); if (k === ']') setLayer(ui.layer - 1);
  if (k === 'escape') { showDay(false); closeMenu(); if (resting) { resting = false; buttons(); } }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') space = false; });
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { music.hide(document.hidden); if (document.hidden) save(); else request(); });

/** One piece painted on its own, at so many pixels to a block. */
function pieceCanvas(name, unit, tint, wide = 0, mess = 0) {
  const p = PIECES[name]; const pw = wide || p.w; const one = document.createElement('canvas'); one.width = Math.max(1, Math.round(pw * unit)); one.height = Math.max(1, Math.round(p.h * unit));
  const o = one.getContext('2d'); o.scale(one.width / pw, one.height / p.h); paintPiece(o, name, false, wide || mess ? { ...(wide ? { wide } : {}), mess } : null);
  if (tint) {
    // coloured as the graphics chip does it: multiplied, keeping the piece's own outline
    const shape = document.createElement('canvas'); shape.width = one.width; shape.height = one.height; shape.getContext('2d').drawImage(one, 0, 0);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'multiply'; o.fillStyle = tint; o.fillRect(0, 0, one.width, one.height); o.globalCompositeOperation = 'destination-in'; o.drawImage(shape, 0, 0);
  }
  return one;
}

/** The little pictures on the Street tool's buttons: a shop shows its window, anything else the whole of itself. */
function streetThumbnails() {
  for (const b of $$('[data-pick]')) {
    const kind = b.dataset.pick.startsWith('paint:') ? PAINT_STYLES[+b.dataset.pick.slice(6)].kind : pieceOf(b.dataset.pick); const canvas_ = b.querySelector('canvas'); const c = canvas_.getContext('2d'); const W = canvas_.width; const H = canvas_.height;
    if (kind === 'draw-house') { c.strokeStyle = '#4a4638'; c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(W * 0.2, 62); c.lineTo(W * 0.2, 36); c.lineTo(W * 0.5, 16); c.lineTo(W * 0.8, 36); c.lineTo(W * 0.8, 62); c.closePath(); c.stroke(); c.setLineDash([]); c.font = '700 20px Arial, sans-serif'; c.fillStyle = '#4a4638'; c.textAlign = 'center'; c.fillText('✎', W / 2, 46); continue; }
    if (isHouseAction(kind) && !isAdd(kind)) {
      // taking off, tidying and messing: little pictures of what they leave behind
      const parts = { 'add-auto': [], 'add-draw': [], 'add-off': [], 'mess-up': ['mess-bags', 'mess-bin'], 'mess-down': ['street-bin'], 'mess-rundown': ['mess-car'], 'mess-spotless': [], 'mess-trash': ['mess-fridge', 'mess-heap'], 'mess-mow': [], 'mess-grow': [] }[kind] ?? [];
      c.fillStyle = kind === 'mess-spotless' ? '#dcebd2' : kind === 'mess-down' ? '#cfe3c4' : '#d9d3c0'; c.fillRect(0, H - 22, W, 22); let at = 8;
      for (const n of parts) { const p = PIECES[n]; const u = Math.min(60, (H - 14) / p.h); c.drawImage(pieceCanvas(n, u), at, H - 6 - p.h * u); at += p.w * u + 6; }
      c.fillStyle = '#4a4638'; c.font = '700 26px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (kind === 'add-off') c.fillText('✕', W / 2, 36); if (kind === 'add-auto') { c.font = '700 34px Arial, sans-serif'; c.fillText('+', W / 2, 38); } if (kind === 'add-draw') { c.strokeStyle = '#4a4638'; c.lineWidth = 3; c.setLineDash([6, 5]); c.strokeRect(W * 0.26, 18, W * 0.48, 38); c.setLineDash([]); c.font = '700 22px Arial, sans-serif'; c.fillText('✎', W / 2, 38); } if (kind === 'mess-spotless') c.fillText('✨', W / 2, 36); if (kind === 'mess-mow') { c.fillStyle = '#86a766'; c.fillRect(0, H - 30, W, 8); c.fillStyle = '#4a4638'; c.fillText('✂', W / 2, 36); } if (kind === 'mess-grow') { c.fillStyle = '#b9ad62'; for (let x = 6; x < W; x += 9) c.fillRect(x, H - 40 - (x * 7) % 14, 3, 22); } if (kind === 'mess-down') c.fillText('⇩', W - 26, 30); if (kind === 'mess-up') c.fillText('⇧', W - 26, 30);
      continue;
    }
    if (isAdd(kind)) { const p = PIECES[kind]; const wide = kind === 'add-verandah' ? 2.4 : 0; const u = Math.min((W - 8) / (wide || p.w), (H - 6) / p.h, 110); c.fillStyle = '#d9e6d2'; c.fillRect(0, H - 8, W, 8); c.drawImage(pieceCanvas(kind, u, null, wide), (W - (wide || p.w) * u) / 2, H - 4 - p.h * u); continue; }
    if (kind === 'shop-name') {
      // a blank board with room for any name
      c.fillStyle = '#2f6a74'; c.fillRect(8, 24, W - 16, 40); c.fillStyle = '#fbe7a6'; c.font = '700 22px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ABC...', W / 2, 45);
      continue;
    }
    if (kind === 'side-street') {
      // a road going up between two buildings
      const rect = (colour, x, y, w, h) => { c.fillStyle = colour; c.fillRect(x, y, w, h); }; const m = W / 2;
      rect('#b9d0cf', 0, 0, W, H); rect('#8da37c', 0, H * 0.42, W, H * 0.58);
      rect('#c2b59b', m - 26, H * 0.3, 52, H * 0.7); rect('#4b4957', m - 17, H * 0.3, 34, H * 0.7); for (let y = H * 0.34; y < H; y += 16) rect('#d9cf9e', m - 2, y, 4, 9);
      rect('#b4674c', 8, H * 0.28, m - 36, H * 0.6); rect('#9aa3a8', m + 28, H * 0.14, m - 36, H * 0.74);
      for (const x of [16, 34, m + 36, m + 54]) for (const y of [H * 0.4, H * 0.62]) rect('#2f3a52', x, y, 10, 13);
      continue;
    }
    if (kind === 'shop-shut') { const unit = H - 4; c.drawImage(pieceCanvas('gnd-shop-roller', unit / 0.74), (W - unit / 0.74) / 2, 2 - (unit / 0.74) * 0.27); continue; }
    if (isShop(kind)) {
      // the window with its goods, close up
      const id = TRADES[tradeOf(kind)].id; const d = PIECES[`show-${id}`]; const unit = Math.min((W - 8) / d.w, (H - 8) / d.h);
      c.fillStyle = '#2a3040'; c.fillRect(0, 0, W, H); c.drawImage(pieceCanvas(`show-${id}`, unit), (W - d.w * unit) / 2, (H - d.h * unit) / 2);
      continue;
    }
    const p = PIECES[kind]; const unit = Math.min((W - 8) / p.w, (H - 6) / p.h, 150);
    if (lotColours(kind)) { for (const [name, tint] of [[kind, lotColours(kind)[0]], [trimOf(kind), null]]) c.drawImage(pieceCanvas(name, unit, tint), (W - p.w * unit) / 2, H - 3 - p.h * unit); continue; }
    if (stand(kind).row === 'road' || stand(kind).row === 'paint') { c.fillStyle = '#4a4855'; c.fillRect(0, stand(kind).row === 'paint' ? 0 : H - 14, W, H); }
    c.drawImage(pieceCanvas(kind, unit, painted(kind) ? PAINTS[1] : null), (W - p.w * unit) / 2, H - 3 - p.h * unit);
  }
}

/** A saved building in a small square, painted from the same art as the street. */
function savedPicture(canvas_, one) {
  const c = canvas_.getContext('2d'); const W = canvas_.width; const H = canvas_.height; c.clearRect(0, 0, W, H);
  const spare = createCity(); spare.settings.things = false;
  if (one.drawn) {
    const b = { ...one.drawn, id: 1, order: 1 }; setDrawn(spare, 1, b);
    const f = frameOf(plan(b)); const k = Math.min(W / f.w, H / f.h); const flat = canvasOf(Math.ceil(f.w * k), Math.ceil(f.h * k));
    paintBuilding(flat.getContext('2d'), b, k, f.ox, f.oy, under(spare, b)); c.drawImage(flat, (W - flat.width) / 2, H - flat.height);
    return;
  }
  const left = 10; stamp(spare, one, left + Math.floor((one.w - 1) / 2), one.y0, 0);
  const wide = one.w + 0.2; const high = one.h + 0.7; const unit = Math.min(W / wide, H / high);
  const x0 = (W - wide * unit) / 2 + 0.1 * unit; const made = new Map();
  for (const it of dress(spare, 0).items) {
    const k = `${it.piece}|${it.tint}`; if (!made.has(k)) made.set(k, pieceCanvas(it.piece, unit, it.tint));
    const x = x0 + (it.x - left) * unit; const y = H - (it.y - one.y0 + it.h) * unit;
    c.save(); if (it.flip) { c.translate(2 * x + it.w * unit, 0); c.scale(-1, 1); } c.drawImage(made.get(k), x, y, it.w * unit, it.h * unit); c.restore();
  }
}

/** The little pictures on the style buttons, painted from the same pieces as the street. */
function thumbnails() {
  // the three ways of choosing
  const small = (id) => $(`[data-style="${id}"] canvas`).getContext('2d');
  const stack = small('height');
  for (const [i, [wall, window_, tint]] of [['wall-brick', 'win-sash', STYLES.brick.walls[0]], ['wall-flats', 'win-slider', STYLES.flats.walls[2]], ['wall-office', 'win-ribbon', STYLES.office.walls[1]]].entries()) { stack.drawImage(pieceCanvas(wall, 32, tint), 32, 64 - i * 32); stack.drawImage(pieceCanvas(window_, 32), 32, 64 - i * 32); }
  const guess = small('surprise');
  for (const [i, [wall, tint]] of [['wall-brick', STYLES.brick.walls[1]], ['wall-flats', STYLES.flats.walls[1]], ['wall-office', STYLES.office.walls[4]], ['wall-render', STYLES.brick.walls[2]]].entries()) guess.drawImage(pieceCanvas(wall, 48, tint), (i % 2) * 48, Math.floor(i / 2) * 48);
  guess.font = '700 64px Georgia, serif'; guess.textAlign = 'center'; guess.textBaseline = 'middle'; guess.lineWidth = 10; guess.strokeStyle = '#1b2231'; guess.fillStyle = '#fbe7a6'; guess.strokeText('?', 48, 52); guess.fillText('?', 48, 52);
  const keep = small('saved'); keep.fillStyle = '#2f5a55';
  keep.beginPath(); keep.moveTo(26, 14); keep.lineTo(70, 14); keep.lineTo(70, 82); keep.lineTo(48, 64); keep.lineTo(26, 82); keep.closePath(); keep.fill();
  // a house, a shop and a health building, and a swing for the parks
  for (const [id, wall, tint, window_, top, roof] of [['home', 'wall-board', STYLES.house.walls[0], 'win-pair', 'pitch-tile-one', STYLES.house.accents[0]], ['business', 'wall-brick', STYLES.brick.walls[0], 'win-sash', 'top-brick', STYLES.brick.walls[0]], ['health', 'wall-flats', STYLES.hospital.walls[0], 'win-pair', 'top-flats', STYLES.hospital.walls[0]]]) {
    const c = small(id); const unit = 72; const x = 12; const wallY = 94 - unit;
    c.drawImage(pieceCanvas(wall, unit, tint), x, wallY); c.drawImage(pieceCanvas(window_, unit), x, wallY);
    const q = PIECES[top]; c.drawImage(pieceCanvas(top, unit, roof), x + ((1 - q.w) * unit) / 2, wallY - Math.round(q.h * unit) + (id === 'home' ? 3 : 0));
    if (id === 'health') { c.fillStyle = '#2f5f9a'; c.fillRect(34, 2, 28, 24); c.fillStyle = '#ffffff'; c.font = '800 20px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H', 48, 15); }
  }
  const swing = small('parks'); const q = PIECES['park-swings']; const unit = 90 / q.w; swing.drawImage(pieceCanvas('park-swings', unit), 3, 82 - q.h * unit);
}

// ---- the loop ----
let queued = false; let wasMoving = false; let sharpening = false; let frames = 0; let drawn = 0; let drawMs = 0; let lastFrame = 0; const gaps = [];
let sceneDue = true;
function requestInk() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
function request() { sceneDue = true; requestInk(); }
function frame() {
  queued = false; if (!cam || renderer.lost) return;
  const now = clock();
  if (fling) { const dt = Math.min(0.05, now - fling.t); fling.t = now; look({ ...cam, x: cam.x - (fling.vx * dt) / cam.zoom, y: cam.y + (fling.vy * dt) / cam.zoom }); const k = Math.exp(-dt * 4.5); fling.vx *= k; fling.vy *= k; if (Math.hypot(fling.vx, fling.vy) < 20) fling = null; }
  if (tween) { const t = Math.min(1, (now - tween.start) / 0.35); const k = 1 - (1 - t) ** 3; const mix = (a, b) => a + (b - a) * k; look({ x: mix(tween.from.x, tween.to.x), y: mix(tween.from.y, tween.to.y), zoom: tween.from.zoom * (tween.to.zoom / tween.from.zoom) ** k }); if (t >= 1) tween = null; }
  for (const [k, t] of born) if (now - t > SITE_TIME + 0.1) born.delete(k);
  for (const [k, q] of works) if (!wrapState(q.born, q.last, now) || !(q.lot !== undefined ? city.street.has(q.lot) : city.cells.has(k))) works.delete(k);
  gone = gone.filter((g) => now - g.born < 0.4);
  for (const [k, t] of fresh) if (now - t > POP_IN.wait + POP_IN.time) fresh.delete(k);
  leaving = leaving.filter((g) => now - g.born < POP_OUT);
  if (flash && now > flash.until) flash = null;

  // (a photo is drawn at up to three times the screen's pixels, if the graphics chip allows)
  const ratio = photo ? Math.max(1, Math.min(3, 4096 / Math.max(view.w, view.h), Math.sqrt(12e6 / (view.w * view.h)))) : Math.min(2, window.devicePixelRatio || 1);
  // while a line is being drawn and nothing else moves, the street stays as it is and only the line is repainted
  if (art.drawing && !sceneDue && !moves(now)) { art.ink(city, cam, view, ratio); requestInk(); return; }
  sceneDue = false;
  const start = performance.now();
  renderer.begin(view.w, view.h, ratio);
  sharpening = false; art.start();
  const settled = !tween && !fling && now - movedAt > 0.18;
  // (a long gap, as after a pause, counts as a short step)
  const passed = steppedAt ? Math.min(0.1, now - steppedAt) : 0;
  if (playing) { const heard = ui.music === 'on' ? music.hour() : undefined; if (heard === undefined) moveHour(ui.hour + passed / HOUR_TAKES); else if (heard !== null) moveHour(heard); }
  const pace = PACES[ui.pace]; stepMotion(motion, pace ? passed : 0, around, pace, ui.hour, cam.x); if (!away) { stepBrawl(motion, pace ? passed : 0, root, pace, ui.hour); if (ui.fires !== 'off' || motion.fire?.fires.length) { const done = stepFire(motion, pace ? passed : 0, root, burnable(), pace, ui.hour, { auto: ui.fires !== 'off' && started }); if (done.length) afterFire(done); } if (ui.cleanup !== 'off' || motion.clean?.jobs.length) { for (const ev of stepClean(motion, pace ? passed : 0, ruinTargets(root, depths[0].sections, 0), pace, { auto: ui.cleanup !== 'off' && started })) afterClean(ev); } const homes = homesOf(root); if (pace) stepResidents(motion, homes, ui.hour); parkedNow = pace ? parkedCars(motion, homes) : parkedNow; } steppedAt = now;
  const reach = view.w / cam.zoom / 2 + 1; movers.set(motion, around, pace, cam.x - reach, cam.x + reach, day.lamps, away ? null : brawlView(motion, root), away ? [] : parkedNow, away ? null : fireView(motion), away ? null : cleanView(motion));
  night.set(day, ui.hour, now, !!pace); pictures.begin();
  drawScene(renderer, {
    movers, day, night, hour: ui.hour, time: now, flown: motion.t, sides: { list: sides, draw: sideDraw }, blur: { back: gazing() ? 0 : BACK_BLUR[ui.blur], far: gazing() ? 0 : FAR_BLUR[ui.blurFar] },
    cam, view, born, partBorn, gone, fresh, leaving, active: ui.layer, far: sides.length ? DEPTHS.length - 1 : furthest(city, ui.layer),
    layers: depths.map((d) => ({ items: d.shown, supports: d.supports })),
    siteMaterial: city.settings.support === 'auto' ? 'steel' : city.settings.support, works, pictures, lotXY,
    above: (k) => { const c = city.cells.get(k); return c && key(c.layer, c.x, c.y + 1); },
    cellXY: (k) => (city.cells.has(k) ? grownCells.get(k) ?? city.cells.get(k) : undefined),
    mark: photo ? null : flash?.mark ?? (mark ? markFor(mark.sx, mark.sy) : null),
    drawn: (r, n) => { if (art.draw(r, city, n, layerCamera(cam, n), view, ratio, now, settled, night)) sharpening = true; },
    sign: signs.draw, distance: distance.draw,
  }, now);
  art.finish();
  drawn = renderer.end(); frames++;
  // (the picture is taken now, before the frame is shown: the chip does not keep it)
  if (photo) { photo = false; canvas.toBlob((blob) => { if (blob) giveFile(blob, `longland-st-${when()}.png`, 'Photo'); }, 'image/png'); request(); }

  if (pictures.end(renderer)) request();
  placeDoors();
  markLevel();
  art.ink(city, cam, view, ratio);
  drawMs = drawMs * 0.9 + (performance.now() - start) * 0.1;
  if (ui.speed) {
    if (lastFrame && now - lastFrame < 0.25) { gaps.push(now - lastFrame); if (gaps.length > 60) gaps.shift(); }
    const fps = gaps.length ? gaps.length / gaps.reduce((a, b) => a + b, 0) : 0;
    if (frames % 15 === 0) el('speed').textContent = `${fps.toFixed(0)} frames a second · ${drawMs.toFixed(1)} ms to draw · ${city.cells.size} blocks · ${drawn} pieces on screen`;
  }
  lastFrame = now;
  // one more frame after the last thing moves, so that it is drawn finished
  const moving = moves(now);
  if (moving || wasMoving || ui.speed || film) request(); else if (art.drawing) requestInk(); else if (pace || playing) idle();
  wasMoving = moving;
}
/** The next picture when only the street's own life is moving: thirty a second is plenty, and kinder to a battery.
 *  (Not while a line is being drawn, so that the pen keeps up.) */
function idle() {
  if (ticking) return; ticking = true;
  // (counted off the screen's own refreshes: a timer is too coarse on some computers)
  const wait = () => requestAnimationFrame(() => { if (clock() - steppedAt < 0.029) return wait(); ticking = false; if (!queued && !art.drawing) { sceneDue = true; frame(); } });
  wait();
}
/** Is anything on the street still on the move? */
// (covers on a building being worked on need no frames of their own: the street is moving anyway, and it holds while a
// line is being drawn)
const moves = (now) => born.size > 0 || gone.length > 0 || fresh.size > 0 || leaving.length > 0 || now < growUntil || !!fling || !!tween || !!flash || sharpening;

// ---- start ----
load();
const signs = createSigns(); const distance = createDistance(); const pictures = createPictures();
const renderer = createRenderer(canvas, buildAtlas, () => { art.reset(); signs.reset(); distance.reset(); pictures.reset(); request(); }, buildMoving);
const art = renderer ? createDrawnLayer(renderer, el('over'), (b) => depths[b.layer ?? 0].stumps.has(b.id)) : null;
const gaze = renderer ? createGaze({
  root: app, canvas, mode: () => ui.gaze, hold: () => HOLDS[ui.hold], resting: () => resting,
  // taking away is worth a longer look
  factor: () => (ui.tool === 'erase' ? 1.5 : 1), street: (x, y) => tap(x, y),
}) : null;
if (!renderer) {
  stage.innerHTML = '<p class="cannot">This browser cannot draw the street (it needs WebGL 2). A recent Safari, Chrome, Edge or Firefox will do it.</p>';
} else {
  day = daylight(ui.hour); closed = closedAt(ui.hour);
  loadSaved(); showReplaced(); thumbnails(); streetThumbnails(); renderSaved(); clockFace(); recompute(false); art.sync(city, clock(), false); buttons(); countPeople(true);
  if (!canSave) toast('This browser will not let the city be saved', 4);
  new ResizeObserver(() => {
    const w = stage.clientWidth; const h = stage.clientHeight; if (!w || !h) return;
    if (!cam) { view = { w, h }; cam = savedView && Number.isFinite(savedView.x + savedView.y + savedView.zoom) ? clampCamera(savedView, view) : places().length ? fitCamera(places(), view) : startCamera(view); }
    // the street stays the same distance from the bottom when the screen changes shape
    else { const y = cam.y + (h - view.h) / 2 / cam.zoom; view = { w, h }; cam = clampCamera({ ...cam, y }, view); }
    queued = false; frame(); turnPages();
  }).observe(stage);
  gaze.wake();
}

// for the browser checks
window.__longland = {
  data: () => toData(root), inside: () => away?.id ?? null, count: () => city.cells.size, camera: () => ({ ...cam }), ui: () => ({ ...ui }),
  // (places on the layer being worked on)
  screenOf: (x, y) => { const p = toScreen(eye(), view, x, y); const r = canvas.getBoundingClientRect(); return { x: p.x + r.left, y: p.y + r.top }; },
  spot: (x, y) => here().spots.get(key(ui.layer, x, y)) ?? null,
  links: () => here().links.map(({ id, type, x0, x1, y, side, choice }) => ({ id, type, x0, x1, y, side, choice })),
  section: (x, y) => { const s = here().sections.get(here().spots.get(key(ui.layer, x, y))?.section); return s ? { design: s.look.design, windows: s.look.main, top: s.look.parapet, balcony: s.look.balcony, ground: s.look.shop, colour: s.look.colour, awning: s.look.awning, x0: s.x0, x1: s.x1 } : null; },
  shown: () => depths.map((d) => d.shown.length),
  supports: () => here().supports.map((s) => ({ id: s.id, kind: s.kind, material: s.material, x0: s.x0, x1: s.x1, y: s.y, parts: s.parts.length })),
  busy: () => born.size > 0 || !!tween || !!fling,
  popping: () => ({ in: fresh.size, out: leaving.length }),
  street: () => [...city.street.values()].map((t) => ({ ...t })),
  own: () => here().links.filter((l) => l.choice !== 'none').map(({ type, x0, choice }) => ({ type, x0, choice })),
  gaze: () => ({ mode: ui.gaze, hold: ui.hold, resting, progress: gaze.progress(), seeing: gaze.seeing() }),
  level: () => viewLevel(), scene: () => sceneAt(cam.x).id,
  held: () => here().held.map(({ id, treatment }) => ({ id, treatment })),
  motion: () => ({ pace: ui.pace, t: motion.t, vehicles: motion.vehicles.map(({ id, kind, lane, x, v, door }) => ({ id, kind, lane, x, v, door })), walkers: motion.walkers.map(({ id, x, y, state, chair }) => ({ id, x, y, state, chair })), lady: motion.lady && { x: motion.lady.x, y: motion.lady.y, dir: motion.lady.dir, state: motion.lady.state, phase: motion.lady.phase }, birds: motion.birds.map(({ id, kind, x, y, state, on }) => ({ id, kind, x, y, state, on })), sites: motion.sites.length, cranes: motion.cranes.length, trucks: motion.trucks.map(({ kind, x, dir, state }) => ({ kind, x, dir, state })), wrapped: works.size, balconies: around.balconies.length, stops: around.stops.length, crossings: around.crossings.length }),
  residents: () => ({ homes: homesOf(root).map((h) => ({ id: h.id, x: h.x, out: h.out, back: h.back, works: h.works })), away: [...(motion.res?.cars ?? [])].filter(([, c]) => c.away).map(([id]) => id), coming: motion.vehicles.filter((v) => v.home).length, leaving: motion.vehicles.filter((v) => v.leaving).length }),
  brawl: () => brawlView(motion, root), startBrawl: (id) => startBrawl(motion, root, id), brawlAt: (t) => { motion.t = t; },
  folk: () => folk(motion, around, PACES[ui.pace]).map(({ kind, x, y, pose }) => ({ kind, x, y, pose })), crew: () => { const c = crew(motion, around); return { men: c.men.length, hoists: c.hoists.length }; },
  saved: () => saved.length, fits: () => here().fits.map((f) => ({ ...f })),
  signs: () => depths.flatMap((d) => d.items.filter((i) => i.words).map((i) => i.words)),
  drawn: () => art.describe(city), drawing: () => art.drawing, preview: () => art.previewing,
  look: (to) => { fling = null; tween = null; look({ ...cam, ...to }); },
  evolve: () => { evolveWait = 1e9; const changes = evolveStep(root); if (changes.length) changed(changes); return changes.length; },
  ignite: (x) => { const o = burnable().find((q) => x >= q.x0 && x <= q.x1); return o ? !!lightFire(motion, burnable(), o.id, ui.hour) : null; },
  fire: () => ({ view: fireView(motion), burning: (motion.fire?.fires ?? []).filter((f) => f.state === 'burn').length }),
  dozer: (x) => { const o = [...ruinTargets(root, depths[0].sections, 0), ...burnable()].find((q) => x >= q.x0 && x <= q.x1); return o ? !!sendDozer(motion, o, 0.1) : null; },
  clean: () => ({ view: cleanView(motion), jobs: (motion.clean?.jobs ?? []).length }),
  warp: (seconds) => { for (let t = 0; t < seconds; t += 0.25) { motion.t += 0.25; const done = stepFire(motion, 0.25, root, burnable(), PACES[ui.pace] || 1, ui.hour, { auto: false }); if (done.length) afterFire(done); for (const ev of stepClean(motion, 0.25, ruinTargets(root, depths[0].sections, 0), PACES[ui.pace] || 1, { auto: false })) afterClean(ev); } },
  music: () => ({ on: ui.music, ...music.state(), title: music.title() }),
  day: () => ({ hour: ui.hour, playing, lamps: day.lamps, closed: closed.size }), setHour: (h) => setHour(h),
  people: () => motion.walkers.map((p) => ({ id: p.id, state: p.state, act: p.act, kid: p.kid, x: p.x, y: p.y, mode: p.play?.mode, use: p.use?.key })),
  lots: () => ({ pictures: pictures.count, pixels: pictures.pixels, wrapped: [...works.values()].filter((q) => q.lot !== undefined).length, trucks: motion.trucks.length, cranes: motion.cranes.length }),
  stats: () => ({ frames, drawn, drawMs, res: renderer?.res, error: renderer?.gl.getError() }),
};

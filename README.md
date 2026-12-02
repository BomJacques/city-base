# Longland St

A cozy side-view city builder set in a Brisbane-style city of the 1990s. One offline HTML file; iPad upright first. The plan is in [ROADMAP.md](ROADMAP.md).

## Play it online

<https://bomjacques.github.io/city-base/>

On an iPad, open it in Safari and use **Share, Add to Home Screen**; after the first visit it also opens without a network. The street saves itself in the browser, so the web page and a copy of `LonglandSt.html` each keep their own. Every push to `main` builds, tests and publishes the page (see `.github/workflows/pages.yml`).

## Three ways to build

The switch at the top chooses the play mode. All three share one street, one undo and one save.

| Mode | Do this | You get |
| --- | --- | --- |
| **Blocks** | Tap or drag the sky | One window bay at a time (below) |
| **Pen** | Draw round a shape (an open line drops to the street) | That shape in Brick, Flats or Office; **Loose, Tidy, Crisp** set how neat, and redraw the last one. Only the line shows until you lift |
| **Quick** | Tap near the street, or just above a roof | A small house, or another floor |
| | Level line, upright line | A row, a tower |
| | Any other line, or a loop or circle | A roofline dropped to what is below, or that shape |

In Quick: choose Timber, Brick, Render or Glass and one of four colours. In any mode, tap a drawn building for another look; **Erase** takes away whatever you touch. Drawn buildings stand in front of blocks and on block roofs.

## People and the world

People do more than walk (`core/interact.js`): they sit on benches and at café tables, eat an ice cream, use the phone box, post a letter, drink at a bubbler, read the posters, browse racks and crates, and look into shop windows. They go into shops and come out again, and homes and workplaces are where many of them appear and disappear. Children (one in seven) play on the swings, the slippery dip and the rocket climber; grown-ups use the picnic table, the shelter, the war memorial and the garden bed. The parks are empty at night. **Still** holds them all.

## Opening screen

Each time the page opens, a card over the street asks before anything starts: **Music** On or Off, **The day** Runs or Held (running, it starts the music and the sky moves; held, it waits for Play), **Evolving city** Off, Slow, Steady or Fast, **Eye gaze** Off, Device clicks or Look and hold, and **Full screen**. The choices are kept for next time, and the same ones are in the menu. The button says Start, or Continue where a street is already built. Its tap is what lets the browser play the music. A browser driven by a test goes straight in; add `?start` to the address to see the card there.

## Music

Three songs in `music/` play behind the street and set the pace of the day. **Industrial Park** is the day (7 am to 5 pm), **Remembering an Oval** is the evening (sunset and dusk, 5 to 9 pm), and **Black Sol** is the night through to the dawn (9 pm to 7 am), so the sky follows the music and the day goes round again when the songs do. A whole day is about nine and a half minutes.

Press **Play** on the clock to start both. Picking a time, or pausing, moves or stops the music with it. **Music: Off** in the menu (or the Music button in full screen) keeps the day going without it, at the older pace of four minutes a day. A film carries the music where the browser allows it. The songs are not part of the single page file: keep the `music/` folder beside it (the packaged site has it already). All the music is written and recorded by Bom Jacques; the menu says so, with a link to the artist on Spotify (https://open.spotify.com/artist/550iY30iunGOc2KTG2Cma7).

## Evolving city

**Menu, Evolving city: Slow, Steady or Fast** (Off to begin with). Left open, the city builds itself, one small step every 14, 6 or 2 seconds: it starts in the furthest row and comes forward as the far rows fill; new buildings (homes, business, the odd surgery) go up in gaps, then grow wider and taller, tallest towards the middle of the street and taller as the city ages; houses, park things and small buildings fill spaces. Nothing is built while a finger is down, while the page is hidden, or while you are down a side street.

It only ever adds to what it built itself (those blocks are marked in the saved file as `auto`). Everything you built is left alone, and so is any building you have put even one block on, so you can delete or add to what it made and it carries on round you. Houses are the exception: whoever built them, they get added to, their lawns grow and are mown, and tidy and messy spread between neighbours. It stops at 4000 blocks. What it builds is not in Undo: Reset and Erase work as usual. Its rules are in `core/evolve.js`.

## Photo, film and keeping your city

**Menu, Keep and share** (and the **Photo** and **Record** buttons in full screen):
- **Take a photo** saves the view as a picture, up to three times as sharp as the screen, without buttons or outlines. On an iPad it opens the share sheet: **Save Image** puts it in Photos.
- **Record a short film** records the street, without sound, for up to a minute; press **Stop** to finish. Where the browser can record in MP4 it does, else WebM.
- **Save the city as a file** keeps everything built, and your saved buildings, in a `.json` file. **Load a city file** replaces the street with one, and keeps the one it replaced to **Bring back the street I replaced** (once).

## Full screen

The button with two arrows, at the top, hides every panel, and the browser's own frame where the browser allows it, leaving the street. It is for looking: drag to move, pinch to zoom, nothing is built. Tap for **Exit full screen** (it fades after a few seconds); Escape leaves too. With eye gaze use **Fill the screen** in the menu, which keeps the large controls.

## Reset

**Reset**, beside Undo, clears the street you are on (blocks, drawn buildings and street things). It asks first: tap **Clear all?** to go ahead. **Undo** brings everything back. With eye gaze, use **Start again** in the menu.

## Buildings that grow

**Build** now offers **Homes**, **Business** and **Health** (blocks go down as before). The whole building, every block that touches, becomes the kind its highest floor calls for, and shrinks back if you take the top off.

| | 1 to 2 floors | 3 | 4 to 5 | 6 to 7 | 8 and up |
| --- | --- | --- | --- | --- | --- |
| Homes | House (weatherboard, high-set, brick; pitched roof, door, fence) | Units | Walk-up flats | Walk-up flats | Residential tower |
| Business | Shops (one bay makes a corner shop) | Commercial building | Commercial building | Office tower | Office tower |
| Health | Doctor's surgery | Medical centre | Hospital | Hospital | Hospital |

Leave a bay's gap to keep a house beside a tower. **Parks** is a short way to the park things in the Street tool. **By height**, **Surprise** and **Saved** stay; streets built with the old Brick shops, Walk-up flats and Office tower stay as they were. Research is in `RESEARCH-houses.md` and `RESEARCH-flats.md`.

## Layers

Five depths, chosen on the strip at the top left (**1** is the front). Everything (building in any mode, changing, erasing, tapping) works on the chosen layer; the layers in front of it turn see-through. Further layers are smaller, stand a step higher like hills, slide more slowly as you move, turn paler and show less. Undo and saving cover all layers. Keys: `[` further back, `]` nearer.

## What the game decides

- **Shops:** a sign for each section, awnings on rods (posts on corners and iron-lace verandahs), a corner door at a street corner, a year on many parapets, a painted advert on signwall fronts.
- **Blocks of flats and towers:** one kind of window from end to end; tall plain towers get a plant room.
- **Walkways** only beside offices.
- **In windows:** now and then a blind, curtains, a cat, a plant, a lamp or someone looking out.
- **Hoardings:** here and there on a wide roof of shops or flats, well apart. Change taps through them or takes one down.
- **Poles, bus stops and parked cars** also run beside Pen and Quick buildings on the front layer.
- **Front street:** power poles and wires every eight bays beside buildings, now and then a bus stop or a parked car. **Little things: None** in the menu removes them.

## The Street tool

**Street** puts things along the street yourself, in all three modes.

- **Shops** (16): tap anywhere up a building to open that shop at its foot, with its sign, window display, awning and something on the footpath. Tap again for another shop front; choose another shop to swap it. Drag along a row to open several. A Pen or Quick building is given a two-bay shop front.
- **Write a sign** (at the end of Shops): tap a shop and type its sign, up to 28 characters. Leave it empty to give the sign back to the game. Choosing another trade takes the name down.
- **Open or shut:** tap a shop, or drag along a row, to pull the shutters or grilles across; tap again to open. A shut shop has nothing out on the footpath.
- **Footpath** (18), **Trees and poles** (13), **Road** (8): tap to put one down, drag along the street to lay several. Drag a thing to move it. Tap it again (with the same thing chosen, or with Change) to turn it round or paint a vehicle another colour; lettered things have one look.
- Your things take the place of the game's own in the same spot. **Erase** takes either away; where a building stands behind one of the game's poles or trees, tap its foot.
- Vehicles and crossings go on the front street only. Further layers take shops, footpath things, trees and poles.

## Houses, parks and small buildings

Three more rows in the Street tool. Parks and small buildings go down whole with one tap, front yard and all. Houses are painted on.

- **Houses** (9 styles): Timber 50s, Fibro 50s, High-set 40s, Triple 60s, Modern 60s, Brick 70s, Upstairs 70s, Queenslander, Duplex 70s. Made-up composites of Australian post-war houses (what they draw on is in `RESEARCH-houses.md`). Pick a style, then tap or drag to paint a house on a part at a time, in half-bay columns: low down for stumps or a deck, the middle for rooms, high up for roof. A roof with no room under it is a verandah (on a deck) or a carport; a room with no roof gets a skillion. Tap high again over a roofed room for an upstairs (two storeys at most). High-set and Queenslander rooms stand on stumps by themselves; Upstairs 70s rooms get their upstairs when roofed. Windows, door, steps, gutters, the lawn, the fence (by the walls: pickets, wire or a low brick wall) and the letterbox are fitted by the game. **Erase** takes a part off. (From Sportsground Street: `src/core/painted.js`, `paintstyles.js`, `art/paintedhouse.js`.)
- **Draw a house**, at the end of the Houses row, opens the Pen on its three house styles (Timber, Fibro and Brick house): draw round a house and it is built to fit, with its yard.
- The whole houses (the 9 kinds as one picture) are no longer on the buttons, but the city still builds them by itself, and saved streets keep theirs. On those: **Add to house** puts on an extension, carport, granny flat, shed, lean-to, verandah, tank, trampoline or hoist (or **Add something** chooses one; **Draw an addition** reads a shape drawn beside it). **Tidy or mess** runs from spotless to trashed in ten steps, with rubbish, weeds, boarded windows, rust, a tarp, graffiti and holes, and mows or grows the lawn. Neighbouring houses share a fence. A run-down house can have a punch-up in its yard, and the neighbours or the police come. Each has residents' cars that leave in the morning and come home in the evening. With **Evolving city** on, houses also get added to, lawns grow and are mown, and mess spreads between neighbours.
- **Yard trees** go on the fence between two houses, overhanging both yards; trees can be layered, one in front of another. **Footpath** has flower pots; houses that are kept up have a porch light, garden lights and (with a verandah) fairy lights at night.
- **Parks** (7): swings, slippery dip, rocket climber, shelter shed, picnic table, war memorial, garden bed.
- **Small buildings** (3): corner shop, church hall, servo.
- A **garden bed** fits the space it is put in: tapped in the gap between two buildings (or houses, or the end of the street) it fills it, from a hand's width to eight bays; in a larger gap it keeps its own size.
- Tap a house or building again (or use **Change**) for another wall colour; after the last colour, houses turn the other way round. Park pieces just turn round.
- Tapped close beside one, the next moves along to stand next to it. Tapped on one, it takes its place. Drag to move (with a house, park or small building chosen); **Erase** takes it away.
- They go on all five rows and down side streets. Footpath things, trees and poles go in front of them. Blocks and houses never share ground: nothing is built through a house below its second floor, and no house goes through a building. Pen and Quick buildings may be drawn in front.
- At night windows light up house by house; the corner shop and servo keep shop hours. New ones go up under covers, a truck arrives, and the people living there join the population.

## Side streets

In the Street tool, under **Road**, choose **Side street** and tap the front road. A road goes straight up from there over the rows, drawn flat, a step narrower at each.

- **Go down this street**, the button over its mouth, opens a street of its own. It is empty: nothing is built there for you. Build on it with every tool, on all five rows. **Back to Main Street** returns you where you were.
- Each side street keeps its own street and its own undo, and is saved with your city. The game always opens on the Main Street.
- It takes three bays on every row. Buildings in its way are **set aside**, not destroyed: move the street (drag its mouth) or erase it and they are back. Nothing new can be built in its way. Rows behind slide past it as you move along, and may hide part of it.
- Erasing a side street keeps what you built down it: lay one in the same place to find it. **Start again** on the Main Street clears everything, and can be undone.
- Not yet: what you build down a side street does not show from the Main Street; no side streets off side streets; Pen and Quick buildings do not make way for them.

## Writing on signs

**Street**, **Shops**, **Write a sign**, then tap a sign: a shop's, a rooftop billboard, a painted wall or a street name. Type your words; a slash makes a second line (or a second street blade). Leave it empty to get the game's own back. Painted walls come with the "Painted signwall" front (Change, facade); **Change** also swaps a billboard's design.

## Building work

A new block is wrapped in scaffold and covers (green mesh, now and then a blue or orange tarp) while work goes on near it; they come down a few seconds after the last block. A flatbed truck brings materials, and a bigger job brings a concrete mixer or tipper too; they drive off when the work is done. On **Still** none of this shows.

## Population

The ticker under the clock climbs as you build and falls when you take things away: a few people to each bay of each floor (offices most, a shop floor fewest), with drawn buildings by their size and side streets counted too.

## Updates

The web page moves to a newer published version by itself when it is opened, reloaded or brought back to the front; your city is kept.

## Camera blur

In the menu: **rows behind** and **sky and distance**, each Off, Soft, Medium or Strong. The row you are working on stays sharp, and each row further back is softer. Off to begin with, and hidden with eye gaze.

## Four views and the distance

The buttons at the top right jump between views; pinching and + and − still zoom freely, and never change the tool.

| View | Shows (iPad upright) | Opens |
| --- | --- | --- |
| **Street** | About 4 bays, close up | The Street tool |
| **Floors** | About 10 bays, street at the bottom | Build |
| **Roofs** | About 10 bays, framed on the skyline | Change, with Top (Pen and Quick keep drawing) |
| **City** | The whole district | Move |

Any other tool can still be chosen in each view. Eye gaze keeps its own Closer and Further.

Far behind the street the scenery changes as you travel, from one end to the other: the Glass House Mountains, hills with television masts, the river and bridge, islands on the bay, a refinery and office towers, with a low blue range and suburbs of timber houses along the way. It slides much more slowly than the street. The pictures are stand-ins that suggest real places without copying them (`src/art/distance.js`).

## Movement

The front street has its own life. **Menu, Movement:** Still, Calm, Steady (to begin with) or Busy. Still holds everything where it is and stops redrawing.

| What | Does |
| --- | --- |
| Traffic | Sedans, wagons, utes, panel vans, taxis, buses, motorbikes and bicycles in two lanes, keeping left. They queue, and stop at red lights and for people crossing |
| Buses | Pull up at bus stops, open their doors, and take on whoever is waiting |
| Lights and crossings | Put down **Traffic lights** or a **Crossing** with the Street tool. Lights change by themselves; people cross when it is safe. Coming over the road they are seen face on, and from behind going away |
| People | Walk the footpath by the buildings, stop for a bus, come and go through doors. Some come out on balconies, roof terraces and roofs for a while |
| Wheelchairs | One person in a powered wheelchair, two on a crowded street. An older lady in blue, with white hair, rolls backwards in a manual chair, pushing with one foot and looking back over a shoulder; there is one of her, found near where you were looking when the street came to life |
| Birds | Ibis round the bins, pigeons, magpies and lorikeets on the footpath, roofs, wires and trees. By day ibis go to the bins and eat from them, head down inside, with the scraps lying about |
| When you build | Birds nearby take off and come back later; people look up. A worker or two arrives on top of what you added. Four or more blocks bring a tower crane, and a tall one a goods hoist. All leave within half a minute of your last block |

Movement is on the front layer only (building further back still turns heads and startles birds). On any scaffolding that stays, a worker may walk the planks. The rules are in `src/core/motion.js`; the walk follows Walk Base's.

## Time of day

The clock under the view buttons opens a slider, **Play** and six times: Dawn, Morning, Midday, Late, Dusk and Night. The street opens mid-morning and remembers the time; Play runs a day in about four minutes.

| After dark | |
| --- | --- |
| Sky | Warm late afternoon, pink dusk, deep blue night with stars and a moon. Dim enough to glow, light enough to build |
| Lights | Windows come on in their own turn and go off late (offices earlier than homes), lamps glow softly, open shops spill light on the footpath, signs and distant towers, masts and bridge light up |
| Traffic | Headlamps, tail lights, buses lit inside, working signal lamps, a red lamp on cranes |
| Shops | Each trade keeps its own hours (`src/core/daylight.js`); outside them the shutter or grille comes down and nothing stands on the footpath |
| Street | Fewer people and vehicles late at night, more on balconies in the evening, birds go to roost |

A shop shut by the hour can be held open: tap it with **Open or shut** (or with its own trade). One you open this way stays open; one you shut stays shut.

## Sun, moon and night lights

The sun rises on the left about 5.30 am, crosses the sky and sets on the right about 6.45 pm, with warm colour along the horizon at both ends; the moon follows the same way through the night. Press **Play** on the clock to watch them.

After dark: windows and shops in several colours; orange and blue-white street lamps; some shop signs, billboards and painted walls lit, by little lamps, borders of bulbs, neon or from inside; and a few small lights flashing slowly, each at its own rate. The night sky glows plum in the evening and turns teal in the small hours. The stars drift slowly across, now and then one shoots, and a satellite goes quietly over. On **Still** nothing flashes or moves.

## Planes

Now and then a plane crosses the sky, far off. After dark only its red and green lights are seen, blinking in turn, each plane at its own rate. On **Still** they hang where they are.

## Sheets for painting

The sky has no clouds for now: they are to be painted. The **Sky and light** sheets have four places for them (a long bank, a puff, a small one and a streak). They will show once the game can load painted sheets.

`art/sheets/`, made by `node sheets.mjs <folder with esbuild and playwright>` (the app itself does not need Playwright), holds one layered file (PSD, for Procreate) for each type: buildings (walls and edges, windows, wall details, ground floors and awnings, roofs, balconies and links, wear, **houses**, **small buildings**), shops and signs, street things, trees and **parks**, vehicles, people and wheelchairs, birds, construction, sky and light, distant scenery, and a small **Paint test** to try first. `art/Longland-sheets.zip` is the lot, with `How to paint.txt` and an overview picture.

- Every vehicle is on the **Vehicles and lamps** sheets, planes too. Still elsewhere: wheelchairs with the people, cranes with the construction, boats in the distant scenery, and the bicycle under the high-set house in that house's drawing.
- 4096 pixels square; one block is 512 pixels. People and birds are drawn four times larger, wall details twice.
- Layers from the bottom: Backdrop, Stand-ins, **Paint here**, Guide. Hide the others before saving a PNG.
- `art/sheets/layout.json` says where every piece is. Once there it does not move; new pieces take empty places or new sheets. `--fresh` lays them out again, only for before anything is painted.
- A house or small building is two pieces of one size, painted one over the other: its walls (pale greys; the game colours them) and the one ending `-trim` (roof, windows, doors, fence and garden, in their own colours).
- **The game cannot load painted sheets yet.** The key colours printed on the sheets are a proposal, to be settled with the paint test.

## Eye gaze

For a Tobii Dynavox I-Series or any other device that turns the eyes into a pointer. A web page cannot read an eye tracker itself.

- **Opt in** from the menu: **Eye gaze, Device clicks** or **Look and hold**. The game always starts with eye gaze off; the hold time is remembered.
- **Screen:** tools down the left, big arrows, Closer, Further, Undo, Redo, Layer, Menu, **Time** and **Rest** down the right, one row of large choices along the bottom with **More** for the rest. Blocks are shown large.
- **No dragging:** one spot at a time. A click that wanders still counts as one spot.
- **Device clicks:** use the device's own dwell or switch clicking.
- **Look and hold** (menu): rest the eyes and a ring fills, then it selects. Short 0.6 s, Medium 1 s, Long 1.6 s. It selects once until you look away; arrows keep going; erasing and starting again take longer. It needs the pointer to move with the eyes, and the menu says whether it does. Turn the device's own clicking off for this, or leave it: a click on what was just selected is ignored.
- **Rest** stops all choosing until you look at **Wake**. The street carries on, to be watched.
- **Not by eye yet:** Pen and Quick drawing, dragging a street thing to move it (take it away and put it down again).

## Held up by buildings

Anything with nothing under it is held up by more building, in all three modes. It comes and goes as you build, and whatever you put there takes its place.

| Under | Appears |
| --- | --- |
| A short overhang | A curved stone or concrete bracket |
| A bridge between two buildings | One arch, with a pier down each wall where it is not far |
| Anything higher or wider | Rooms with windows and doors in their own older colours, here and there a way through or a pier |
| A house raised one floor off the street | Timber stumps, as before |

- **Change** and tap one to go round rooms, arches, piers, scaffolding and back to the game's choice.
- **Menu, Held up by:** Buildings (nearly all), Some (tall gaps stay scaffolded), Short gaps (brackets and arches only), Scaffold (as it used to be).
- Scaffolding still goes up round anything new while it is built. The rules are in `src/core/infill.js`.

## Walls, roofs and wear

All of this arrives by itself; **Change** taps any of it to another kind or takes it away.

- **Services** on open sides, mostly by alleys: gas meters and meter boxes, conduit, junction boxes, sagging wires, small dishes, and lamps beside doors.
- **Over windows:** some shops and flats get corrugated iron hoods, louvre sun screens or timber lattice (also under **Change, Balconies**).
- **Roofs:** chimneys, vents, skylights, water tanks, a rotary clothes line, cooling towers, antennas and now and then a cat, to suit the building under them.
- **Wear:** fresh paint, weathered, peeling, run-down. Old brick shops start the most weathered and office towers the least; a building looks a step older once plenty has been built since. **Change, Wear** sets it by hand.

## Ways to build blocks

Beside the three styles: **By height** (shops at the street, flats above, offices from the sixth floor up), **Surprise** (what you touch carries on; each new building is anyone's guess) and **Saved**.

**Saved buildings:** **Change, Save** and tap a building (blocks or drawn) to keep a copy, up to eight. **Build, Saved**, pick one and tap to put it down again, with the same shape, windows, colours, wear and shop. An outline shows where it will go; red means no room. A drag looks around. **Forget** lets the chosen one go. Saved buildings stay when you start the street again.

## Alleys

Where two different buildings stand side by side, each draws in its edge and a slim alley opens between them: shadow, a downpipe, sometimes a bin and a lamp, and sometimes washing or a small walkway across higher up. Bays that share a floor in one style are one building. Drawn buildings are made a little narrower to leave the same room, unless laid well over one another on purpose. **Between buildings** in the menu can leave the alleys plain. A wider lane stays open; Change can still put an arcade across it.

## Blocks

| Do this | With fingers | With a mouse |
| --- | --- | --- |
| Add a block | Tap the sky above the street | Click |
| Lay several | Drag | Drag |
| Change one detail | With **Build**, tap a window, below it, the pipe side, the roof edge or an awning | Click |
| Change a whole section | Choose **Change**, pick Facade, Windows, Top, Balconies, Ground or Colour, tap | The same |
| Change an arcade, skyway, passage or side balcony | With **Change**, tap it (one choice is none) | The same |
| Take blocks away | Choose **Erase**, tap or drag | The same |
| Look around | Two fingers, or choose **Move** | Right-drag, or hold Space and drag |
| Zoom | Pinch, or the + and − buttons | Wheel |
| Undo, redo | Buttons at the top | Ctrl+Z, Ctrl+Shift+Z |

- Three styles: brick shops, walk-up flats, office tower. Matching blocks that touch become one building.
- Each style has eight **facade designs**, most of which leave plain wall, blank panels, breeze blocks or slats to rest the eye.
- **Between buildings** lanes stay open (an arcade can be chosen with Change); the game adds a passage where a first floor spans one, skyways across gaps of up to four bays, and small balconies into gaps. The menu can turn these off.
- **Little things come and go** with what is near them, and pop in or shrink away as you build. The rules are in `src/core/near.js`:

| Appears | When | Goes when |
| --- | --- | --- |
| Washing or bunting | A gap of one or two bays between homes or shops, every third floor | The gap is filled or widens |
| Lamp | Under a bridge or overhang | Something is built under it |
| Roof garden | A roof of up to four bays shut in by taller parts on both sides | One side comes down |
| Umbrella, chairs or pots | A roof beside something taller | The taller part goes |
| Door to the roof | A floor beside a lower roof | The roof goes |
| Aerial, dish or weathervane | The highest roof within three bays | Something as tall is built nearby |
| Bin, bench, post box, phone box, sign | A wall facing open ground | The ground is built on or becomes a lane |
| Tree | Three or more open bays beside a building | The space closes up |
| Street lamp | Five or more open bays | The space closes up |
| Ivy | Plain wall low down near a tree | The tree goes |
- A building is made of **sections** a few bays wide. Each section has its own windows, tone, parapet, shopfront and awning: brick piers between shops, glass-block stair towers in the flats, tall glazing, lift shafts and plant floors in the towers. Building on never repaints what is there; only the section you add to adjusts (its parapet and top floor move up, a stair tower appears once it is three bays wide and three floors high, a tower gets its tall base at five floors).
- Where things connect: a floor between two buildings becomes a walkway or glass bridge, a short overhang a sleepout or box balcony, different styles get a party wall or a slab between them, and flat roofs beside a taller part get a rail.
- With **Held up by: Scaffold**, braces hold a short overhang, a girder spans two buildings, and otherwise legs with decks and ladders go down.
- A short burst of scaffolding goes up round each new block.
- With an Apple Pencil, the Pencil builds and fingers move the view.
- The menu has the scaffolding material, an example street, a big city to check speed, a speed readout and Start again.
- The city saves itself in the browser. City files and several cities come in Phase 7.

## Feel tests (separate from the app)

| File | What it tries | Build |
| --- | --- | --- |
| `PenTest.html` | **The one being developed.** Draw buildings straight onto the street: tap, level line, upright line, roofline or loop. Two fingers move and zoom; saves itself | `node sketch/build-pen.mjs <esbuild folder>` |
| `PaintTest.html` | Paint a building with a brush; kept as a possible play mode | `node sketch/build-paint.mjs <esbuild folder>` |
| `DrawingTest.html` | The first outline test, replaced by the pen test | `node sketch/build.mjs <esbuild folder>` |

In the pen test each building is painted once onto its own canvas and repainted only when it changes; the stroke is drawn on a second canvas, once per frame. `sketch/shapes.js` holds what a stroke means, with no drawing in it.

## Build and test

```
npm install                                  # esbuild, once
node build.mjs <folder whose node_modules holds esbuild, if not this one>
npm test
npm run package                              # site/, the web page
node tests/ui.mjs <chromium|webkit> <folder whose node_modules holds playwright> [folder for screenshots]
node pieces.mjs <folder whose node_modules holds esbuild and playwright>   # art/longland-pieces.png
```

## Files

| Where | What |
| --- | --- |
| `src/core/` | The rules, with no drawing: blocks, merging, sections and saved choices (`city.js`), styles and facade designs (`styles.js`), how facades are composed (`dress.js`), arcades and walkways (`links.js`), things that come and go (`near.js`), supports (`scaffold.js`), building order (`sequence.js`), the list of pieces (`pieces.js`), camera, undo, examples |
| `src/art/` | The stand-in pieces (`standin.js`) and the picture they are packed onto (`atlas.js`) |
| `src/render/` | The graphics-chip renderer and the scene |
| `src/core/layers.js` | Where each layer is seen from, its haze and what it leaves off |
| `src/core/daylight.js`, `src/render/night.js`, `src/art/lights.js` | The hour: light, sky, lit windows, shop hours and how busy the street is; placing the lights; the glow pieces |
| `src/core/shapes.js`, `src/core/drawn.js` | What a drawn stroke means; drawn buildings in the city |
| `src/art/sketched.js`, `src/art/drawn.js` | Painting Pen buildings, and Quick buildings |
| `src/drawlayer.js` | Showing drawn buildings, and the line under the pen |
| `src/core/lots.js`, `src/art/houses.js`, `src/art/pictures.js` | Houses, parks and small buildings: what they are, their stand-in art, and painting each one as it is needed |
| `src/core/motion.js`, `src/art/moving.js`, `src/render/moving.js` | What moves: its rules, its pieces (on a second picture of their own) and how they are posed and placed |
| `src/app.js`, `src/input.js` | Screens, saving, touch, Pencil and mouse |
| `tests/cases/rules.json` | Building rules as inputs and expected results, for checking another version of the program (such as a Godot one) |

The support planner is adapted from Machine Base and reworked for blocks. Nothing outside this folder was changed.

## Not done yet

- The newest additions have not been confirmed on a real iPad.
- Drawn and block buildings do not react to each other beyond standing on one another.
- Nothing moves on the layers further back. The summer storm (the rest of Phase 8) is still to come.
- Stand-in art is painted by code at 384 pixels a block, so the closest zoom is slightly soft. Painted sheets (512) come in Phase 2.
- Colour changing and halftone come in Phase 2.

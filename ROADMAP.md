# Longland St: plan

Status on 1 December 2026: **Phases 1, 1b, 3a, 3b, 4, 5, 5b and 6 are built**, with the time of day and lighting from Phase 8 and an eye gaze option. Your check of the automatic rules is still wanted before the Change button loses those jobs. Still to come: the summer storm, Phase 2 (sprite sheet, when you think the detail is in), Phase 7 (keeping and sharing) and Phase 9 (polish).

A cozy side-view city builder set in a Brisbane-style city of the 1990s, drawn like a 1940s picture. You build upward from an empty street; the game fits the windows, pipes and scaffolding itself; your own art replaces mine.

On this computer the folder is called `citybase/`.

---

## What you decided

| Area | Decision |
| --- | --- |
| Mood | Graphically between Dystopika and SUMMERHOUSE. Noir cut-out detail, realistic and minimal, no round "Nintendo" shapes. |
| Games to look at | Flashback, Impossible Mission, Another World, Star Fox (Super Nintendo), high-res Alone in the Dark, Tiny Tower / Project Highrise. Townscaper for how building behaves. |
| Art | Flat, almost vector. 1940s to 1960s Disney as the reference. As much building detail as possible, like a film background. |
| Colour | A few muted colours, faded Brisbane sun. Halftone dots for shading, with sliders for dot size and shape. You can change all colours. |
| Place | 1990s Australian city, Brisbane-ish. References from Queensland State Archives on Flickr. |
| Your art | Painted in Procreate on a sprite sheet, in key colours, one block = 512 pixels. Loaded in the app, or built in. |
| Silhouettes | Detail up close; fading to silhouettes further back. |
| Depth | Five layers you can build on, less detail further out. Chosen from a strip at the screen edge. |
| Distance | Blue sky, darker blue Glass House Mountains, hills with TV masts, islands on the water, river and bridge, refinery, 1990s office towers, storm clouds. |
| Foreground | Street objects; heavy noir framing as an option. |
| Camera | Portrait iPad first. Pinch, plus buttons for four zooms. Each zoom has its own tools. |
| Size | A long district, about 10 screens wide at middle zoom and up to about 40 storeys. |
| Building | One tap adds one window bay. Same style merges, as in Townscaper. Details assemble themselves; you can adjust them. |
| First buildings | Brick shop rows, walk-up flats, office towers. Strip shops: butcher, milk bar, newsagent, hairdresser, bottle shop, vet, doctor, pharmacy. |
| Scaffolding | Appears while building; stays under overhangs, bridges, floating blocks and open undercrofts. Steel tube, timber stumps, iron lattice; ladders, decks, shade cloth, workers, cranes and hoists. |
| Movement | Traffic first. People passing by. Day birds. Moving things drawn as jointed cut-out pieces. |
| Light and weather | Morning first, time slider in a later phase. Clear sky and summer storm. |
| Sound | Silent for now. |
| Construction | Buttons for instant, normal and slow; slow shows the full building sequence. A polish stage. |
| Play | Pure free play. Sign editing and saved buildings. |
| Saving and pictures | Saves itself, many cities, city files. Export the view, a whole-city poster, layers for Procreate, a moving loop. |
| Family | Separate from Machine Base. Online as a web page once playable, and only after asking you. |
| Later | You may move to Godot once it works as a web page. |

---

## Added: eye gaze (1 December 2026)

"Can we add an eye gaze functionality option for use on a tobii device?" Your picks: TD I-Series (Windows); the device's clicking and the game's own look-and-hold, switchable; Blocks and Street first; large (not extra large) targets. **Built, not yet tried on a device.** Then: "I want eye gaze as a opt in function in the menu, not start up into eye gaze": it is chosen in the menu and the game always starts with it off. Later: Pen drawing by eye, moving a placed thing by eye.

## Phases

Each phase ends with something to try. The next starts when you say so.

**Order changed on 30 November 2026.** The sprite sheet waits "as there is a lot more detail to add". The phase numbers are kept so older notes still match.

| Order | Phase | State |
| --- | --- | --- |
| 1 | 1. Building feel (blocks) | Built |
| 2 | 1b. Pen and Quick play modes | Built |
| 3 | 3a. Layers (from Phase 3) | Built |
| 4 | 4. Automatic rules, shops and street | Built; your check of the rules, then Change goes |
| 5 | 5. Walls, roofs and fine control | Built |
| 6 | 5b. Buildings instead of scaffolding | Built |
| 7 | 3b. Zoom and distance (the rest of Phase 3) | Built |
| 8 | 6. Movement | Built; your iPad check |
| 9 | 2. Sprite sheet, your art and the look | When the detail is in |
| 10 | 7. Keeping and sharing | |
| 11 | 8. Time of day and storm | Lighting built, your iPad check; storm to come |
| 12 | 9. Polish | |

If you want to change colours or try halftone before painting, that part of Phase 2 can come earlier on its own.

### Phase 1: Building feel

**You will see:** an upright page with a morning sky, a bare street and simple silhouette-style stand-in pieces.

**You can try:**
- Tap or drag to add window bays in three styles: brick shop rows, walk-up flats, office towers.
- Watch matching blocks merge into one building.
- Windows, air-conditioners, downpipes and vents fit themselves. Tap one to change or remove it.
- Erase and undo.
- Build overhangs, bridges, floating blocks and open undercrofts. Scaffolding rises as you build, then stays only where it is needed: steel tube, timber stumps or iron lattice, with ladders, decks and shade cloth.
- Drag to look around and pinch to zoom. One depth layer for now. Your city saves itself.

**Also in this phase:** a first set of reference photos, each with its licence checked and listed.

**Sprite sheet:** nothing to paint yet. Every stand-in is already a named piece, so Phase 2 can swap it for your art. `art/longland-pieces.png` (made by `pieces.mjs`) shows them all.

**Moving layers:** scaffold uprights, rails, planks and cloth go up and come down one after another. Workers and cranes arrive in Phase 6.

**Added after your first look (30 November 2026):** "variation in the facade on a bigger scale... variations when connecting other structures, not wild changes, things that make sense". Buildings are now made of sections a few bays wide, each with its own windows, tone, parapet, shopfront and awning; piers, stair towers, balconies, tall tower bases, lift shafts and plant floors; and walkways, sleepouts, party walls, slabs and roof rails where things connect. A simple balcony arrived early; more balcony choices stay in Phase 5. This means more pieces for the sprite sheet in Phase 2.

**Added after your second look (30 November 2026):** "add blank space on building to visually rest... between buildings we need arcades auto built in, same with sky ways, tunnels, balconies... apply that function to the whole facade, tops, balconies". Done: eight facade designs for each style, most leaving plain wall; arcades, passages, skyways and side balconies that build themselves between buildings (a passage here means a way through at street level, not underground); and a Change tool that taps a whole section through its facade, windows, top, balconies, ground floor and colour. Balconies and several roof tops arrived early from Phase 5, and sign boards are blank until Phase 4.

**Added after your third look (30 November 2026):** "start with objects appearing and disappearing based on the proximity to other things - like townscaper", as a first step toward the drawing working "more logically". Done: washing, lamps, roof gardens and terraces, doors onto roofs, aerials, street things, trees, street lamps and ivy appear and go by rule, and pop in or shrink away. Several trees and street objects arrived early from Phase 4. The rules are listed in the README.

**At the end:** I ask before putting it online. You said not yet then; you asked for it to go to GitHub on 1 December 2026.

### Phase 1b: Play modes

Added 30 November 2026: "definitely needs to be a play mode... I also like the lasso type shape fill with the loose, tidy, crisp options, incorporate those 2 modes into the main".

A switch at the top chooses how you build. All three share one street, one undo and one save.

- **Blocks:** tap a window bay at a time.
- **Pen:** as in your first drawing test ("I liked the pen draw mode from the first iteration better"). Draw round any shape and it fills with brick, flats or office; an open line drops to the street. Only your line shows until you lift. Loose, Tidy and Crisp; choosing one redraws the shape you just made. Tap a building for new windows and colours.
- **Quick:** the later pen test. Tap or draw straight to a building: house, extra floor, row, tower, roofline, circle. Touching pieces of one style and colour join.

Not joined up yet: drawn buildings stand in front of block buildings; they stand on block roofs, but the arcades and little street things do not react to them.

Possible later play mode: **Paint** (the brush test, `PaintTest.html`).

### Phase 2: Sprite sheet, your art and the look

**Sheets prepared 1 December 2026** (your request: laid out by type). They are in `art/sheets/` and replace the slot layout described under Sprite sheet below: cells of 128 pixels in place of 512 slots, one set of sheets per type. Still to build: loading painted sheets into the game, the colours and the halftone.

**You will see:** the faded Brisbane morning colours, halftone shadows and sky, and the stand-ins redrawn to the sheet.

**You can try:**
- Paint one wall and one window first, as a test that Procreate colours come through cleanly.
- Take the sheet into Procreate, paint over it, load it in the app and see it swap.
- Go back to the stand-ins at any time.
- Tap a colour to change it, for one building or the whole city.
- Set halftone size, strength and dot shape.

**Sprite sheet:** sheets 1 to 3 (buildings, scaffolding, first wall details). **You can start painting after this phase.**

### Phase 3: Depth, zoom and distance

Split on 30 November 2026 into **3a, layers (built)** and 3b, zoom and distance (later).

**What you chose for the layers:**

| Question | Your answer | As built |
| --- | --- | --- |
| How many, and how to pick | Five, from a strip at the side | Strip at the top left, 1 (front) to 5 (back); a dot marks a layer with something on it |
| Moving along the street | Further layers slide slower | Further back moves less, and turns paler and bluer |
| Where they stand | Step up like hills | Each layer stands 0.9 of a floor higher, on a green terrace with trees |
| Working further back | Front layers turn see-through | They fade; the layer you are on is hazed only half as much |
| Filling | Only what you build | Nothing appears on a layer by itself (terraces and the usual little things aside) |

All three play modes build on every layer. The third layer leaves off small details; the fourth and fifth keep walls, windows, roofs, awnings and trees.

**Changed after your iPad try:** "details need to become smaller in the distance. Feels good on iPad". Each layer back is now drawn smaller (about 82, 68, 57 and 48 percent of the front), and slides in proportion. This replaces "same size".

**You will see:** a deep city fading into blue haze and dots, with mountains, islands, river, bridge, refinery, towers, masts and clouds behind it.

**You can try:**
- Build on five layers, picked from the side strip; layers in front turn see-through.
- Layers 1 and 2 show full detail, 3 shows less, 4 and 5 are mostly silhouettes with window marks.
- Four zooms, by pinch or button:

| Zoom | About how much shows (iPad upright) | Tools |
| --- | --- | --- |
| Street | 4 bays across | Shop fronts, street objects, fine details |
| Floors | 10 bays across | Floors, balconies, ladders |
| Roofs | 10 bays, framed on the skyline | Roofs and billboards |
| City | The whole district | Blocking out shapes, looking |

- Switch noir framing on or off.

**Sprite sheet:** the distance sheet and framing pieces.

**3b built 1 December 2026.** Your choices: each view opens the tool that suits it, the scenery changes as you travel, and no noir framing for now. Dots and halftone stay with Phase 2; storm clouds with Phase 8.

### Phase 4: Automatic rules, shops and street

#### Automatic and accurate

Added 30 November 2026: "we need to work towards not needing a change button and making it automatic and accurate". You use Change for all four areas below, and accurate means **true to 1990s Brisbane**.

**Built already, alleys:** where two different buildings meet, a slim alley opens by itself, in all three modes. A gap you leave stays open too (an arcade is now only a choice). Alleys are open at street level with pipes, bins and a lamp; washing or a walkway sometimes crosses higher up.

**First pass built** ("When that is done move to next task"). The rules are from general knowledge, **not yet checked against photos**; correct anything that looks wrong.

| Area | Now decided by the game |
| --- | --- |
| Windows and fronts | Sections of one block of flats or one tower share their windows and parapet; shop sections each keep their own. More air-conditioners on the alley side |
| Roofs | About half the pediments, gables and curved parapets carry a year (1912, 1926, 1938). Towers of seven floors or more with a plain top get a plant room |
| Shops and awnings | Awnings hang from rods; posts only on street corners and under iron-lace verandahs. Corner shops have a corner door. One sign to a shop section, unlike its older neighbours. Signwall fronts get a painted advert |
| Balconies and links | Walkways appear by themselves only where an office is on one side. Offices get no side balconies |

Not automated yet: balconies stacking in columns on flats beyond what the designs already do, verandahs on timber buildings, arcades in long shop rows (arcades stay off, since you chose open gaps).

**Still to come:** your check of each area on the iPad, then Change loses that choice; when all four are right the Change button goes.

#### Shops and street

**Built in the first pass:** eight shop signs with invented names (butcher, milk bar, newsagency, hairdresser, bottle shop, vet, doctor, chemist), three painted adverts, corner doors, timber power poles with wires, bus stops, and parked sedans, utes and wagons. They follow block buildings on the front layer.

**Built second, the Street tool** (1 December 2026: "Street level design needs more variety, can't seem to easily add"). Choose from a palette and tap or drag onto the street: 16 shops each with a window display, 18 footpath things, 12 trees and poles, a bus, van, motorbike, cars and a crossing. Nine more shop and ground floor fronts, striped awnings and drop blinds, shop wares on the footpath, poinciana and fig trees.

**Built third** (1 December 2026, "Yes continue"): your own sign names, shops that shut and open, things seen in windows, rooftop hoardings, taxi and taxi rank, and poles, bus stops and parked cars beside Pen and Quick buildings.

**Left:** your check of the automatic rules, after which the Change button's four jobs go. Lights in windows after dark belong with Phase 8. Pen and Quick buildings do not add their own signs or footpath things; the Street tool does that.

**You can try:**
- The eight strip shops, with posted or hung awnings, fascia boards, window lettering and window displays.
- Footpath clutter: A-frame boards, headline posters, ice cream signs, crates, plastic strip curtains.
- Tap to open or close a shop: roller shutter, grille, flip sign.
- Lit rooms and shadows seen through windows.
- Australian street pieces that keep the feel of the real branding (see [REFERENCES.md](REFERENCES.md)): Australia Post boxes first, then Telecom phone boxes, bus stops, street signs, crossings, power poles and wires, lamps, traffic lights, wheelie bins, benches, bubblers, bike racks, planters, parked vehicles. No hydrants.
- Jacaranda, poinciana, frangipani, palm and fig trees.
- Painted wall adverts and rooftop hoardings.
- Signs: the game invents names, you type your own, or you draw them on the sheet. No real brands on shop signs. Street pieces such as post boxes evoke the real look (colours, shape, layout) without copying logos.

**Sprite sheet:** shops, street and signs.

**Moving layers:** shutter box and repeating slat, grille, flip sign.

### Phase 5: Walls, roofs and fine control

**Built 1 December 2026.** Your choices: wall and roof things arrive by themselves (no placing them by hand; Change swaps or removes them), wear is automatic and can be adjusted, and a saved building stamps down whole. A choice you tap stays, which does the job of locking a detail. The rotary clothes line carries no brand name. Wear shows on block buildings only, not yet on Pen and Quick ones.

**You can try:**
- Balconies, window hoods, lattice and louvres.
- Gas meters, conduit, junction boxes and wires.
- Aerials, dishes, early mobile antennas.
- Roof life: Hills Hoist, chairs, planter boxes, a cat.
- A wear slider for each building: fresh paint to peeling paint, rust and mould.
- Lock a detail, or place one by hand.
- Three ways to choose a style: pick then build, let height decide, or surprise mix.
- Save a favourite building and stamp it down again.

**Sprite sheet:** the rest of the wall details and the roof pieces.

### Phase 5b: Buildings instead of scaffolding

**Built 1 December 2026.** Your choices: infill rooms, arches and passages, brackets and piers (no stair towers); a mixed, older look; the game fills nearly everything, with a menu setting; all three modes. Low houses keep timber stumps. Water tanks, signs and gantries on scaffolding are not built.

Added 30 November 2026: "eventually... remove the scaffolding ala townscaper and just replace it with other types of buildings. Things that need obvious scaffolding remain but I don't want it to all be on stilts... same behaviour as the current scaffolds, just less... scaffold-y".

**You can try:**
- Build an overhang, bridge or floating piece and the game puts building under it instead of stilts: infill rooms, arches and passages, stair towers, stepped bases, corbels and oriel supports, piers with shops between.
- These come and go by the same rules as today's supports: they appear when something needs holding and leave when it no longer does.
- **Draw over and through them.** Anything you build takes their place, in all three modes.
- Scaffolding stays only where it reads naturally: while something is being built, timber stumps under houses, water tanks, signs and gantries.
- A setting to choose how much the game fills in.

**To settle before building:** which kinds of infill you like, whether it takes the colour of the building above or its own, and whether the Pen and Quick buildings get it at the same time (they use their own stumps now).

### Phase 6: Movement

In this order:
1. Traffic: buses that stop at your bus stops, cars, utes, panel vans, motorbikes, bicycles, crossing lights.
2. People walking by.
3. Ibis, magpies, pigeons and lorikeets.
4. Workers on the scaffolding, tower cranes and goods hoists.

**Sprite sheet:** the moving sheet. Layers are listed below.

**Built 1 December 2026.** Your choices: all four, a steady street (with a menu setting), people on balconies and roofs as well as the footpath, and things reacting when you build. People and traffic are on the front layer only. The stand-in pieces differ a little from the list below (no separate walk and wait figures, hand with the forearm, shoe with the shin): the list will be matched to `src/core/pieces.js` when the sheet is made in Phase 2.

### Asked for on 1 December 2026

- **People crossing the road face on**, not sideways. Built that day: face on coming towards you (and waiting to cross), from behind going away; powered wheelchairs too.
- **Streets that travel into the distance.** First built in perspective with building sides and game-made buildings. Your change the same day: keep the flat 2D look, no perspective; no pre-made buildings; go down the street and design it yourself, with a way back. Rebuilt that way.
- **Camera blur for the rows and the background**, adjustable. Built that day in the menu.
- **Ibis eating out of bins; fewer wheelchairs, keeping the older lady.** Built that day.
- Open: whether what is built down a side street should show from the Main Street, and side streets off side streets.

### Asked for later on 1 December 2026

- Built that day (not yet published when noted): lamp light without dots; your own words on any sign; scaffold and covers while building; work trucks; smaller people; a population ticker; the page updating itself.
- **Godot is parked.** You want to finish the artwork.

### Houses, parks and small buildings (built 1 December 2026, not yet published when noted)

- Seven post-war houses of the 1940s to 1970s, seven park pieces and three small buildings, in three new Street tool rows; on all five rows and down side streets. Painting sheets include them.
- Assumed, as the two questions were not answered: **one tap places a whole house**, and **front yards come with each house**. Say if you would rather build houses bay by bay or lay yards yourself.
- Not yet: Pen and Quick buildings do not make way for houses; nobody uses the swings.
- Also asked that day: the sky clouds are taken out, to be painted instead (four places on the Sky and light sheet). They show once painted sheets can be loaded.

### Planes (built 1 December 2026, not yet published when noted)

- Planes cross the sky; after dark only their blinking red and green lights show. Two places for them on the Sky and light sheet.

### Night lights, sun and moon (built 1 December 2026, not yet published when noted)

- More colours of light after dark, and more tones in the night sky.
- Lights on some signs and billboards.
- A few small lights flashing slowly, each at its own rate.
- The sun and moon cross the sky with the hour.

### Buildings that grow (built 1 December 2026, not yet published when noted)

- Your choices: block by block; the whole building changes with its height; Homes, Business and Health replace the old three buttons.
- Homes: house, units, flats, residential tower. Business: shops, commercial building, office tower. Health: surgery, medical centre, hospital.
- Not yet: Pen and Quick buildings do not grow in this way.

### Keeping, sound and more houses (built 2 December 2026)

- Photo of the view (up to three times the screen), a short film with sound (MP4 where the browser can, else WebM), the city as a `.json` file to load again, and the street a load replaced kept once to bring back. Several named cities are still to come.
- Music: done on 2 December. The first try, sounds made as it played (traffic, birds, crickets), was taken out because the birds sounded silly. Three of the maker's own songs now play behind the street and set the pace of the day (core/musicday.js, music.js): the day, the evening, the night to dawn. Levels are measured on the files and set in TRACKS. **Publishing the site puts the three mp3 files on GitHub Pages where anyone can download them**: the maker decides that. Later: more songs (a table of hours and songs), a volume control, music for the inside views.
- Houses that grow: 12 designs, units 6, towers 6, surgery 4. Two more whole houses (Queenslander, Duplex 70s).
- **People and the world (built 2 December):** stopping at benches, an ice cream, the phone box, shop windows; shops and homes by their doors; children on the swings, dip and rocket; grown-ups at the picnic table, shelter, memorial and garden. Still to come: people getting in and out of cars and taxis, walking dogs, queueing at shops, sitting at windows, and a way to see who lives where.
- Garden beds now fit the gap they are put in (between houses, buildings or the street's ends).

### Phase 7: Keeping and sharing

**You can try:**
- Several named cities, and city files for backup or moving to another device.
- Save a sharp picture of the view, or a poster of the whole district.
- Save each depth layer as a see-through picture to paint over in Procreate.
- Save a short moving loop.

### Phase 8: Time of day and storm

**You can try:**
- A slider from morning to night, or let it run.
- Windows and lamps light up with a soft glow (dotted at first; changed to smooth on 1 December 2026, as the dots did not work); shops open and close by the hour.
- A summer storm: rolling cloud, rain, lightning and a wet, reflecting street.

**Sprite sheet:** lamp glow, storm clouds and lightning, added in empty slots.

**Moving layers:** lamp glow; three cloud layers, three lightning shapes; the Phase 4 shutters, grilles and signs now follow the clock. Rain and reflections are drawn by the program.

**Lighting built 1 December 2026.** Your choices: a slider and Play, a warm and cozy night, shops and street life following the clock, and the storm afterwards. Night pictures of windows are made from the stand-in art by the program, so painted sheets will light up the same way. A few soft pieces (trees, blank panels, a roof umbrella, garage and carport fronts) are held a little smaller to make room on the picture sheet.

---

### Phase 9: Polish

Added on 30 November 2026: "construction speed controls, slower shows construction".

**You can try:**
- Three buttons: **instant**, **normal** and **slow**.
- Slow shows the full sequence: scaffold up, frame and floors, walls, windows, details, signs, then scaffold down. Scaffolding that holds up an overhang or floating block stays.

**Sprite sheet:** a bare frame and a floor slab for each of the three styles. Their slots on sheet 1 are kept empty from Phase 2 and filled here.

**Groundwork from Phase 1:** buildings are made of separate pieces, and each piece records its place in the building order, so this can be added without redoing earlier work.

**Moving layers:** listed below under "Building under construction".

---

## Sprite sheet

**Size.** Square sheets of 4096 pixels, holding 8 x 8 slots of 512. One slot is one window bay by one floor, about 3 m by 3 m. A person is a little over half a floor tall; a bus is about four bays long. If your iPad allows too few Procreate layers at that size, the sheets can be halved to 2048.

**How you paint.**
1. Each sheet comes as a guide picture (slot grid, piece names, pivot dots) and a stand-in picture.
2. Keep the guide on a locked layer and paint on layers above it.
3. Hide the guide and export a PNG with a see-through background.
4. Load it in the app.

**Key colours** (a first proposal, settled by the paint test). Use a hard-edged brush.

| Paint with | Becomes |
| --- | --- |
| Red | Main wall or body |
| Green | Trim: frames, rails, edges |
| Blue | Accent: awnings, doors, stripes |
| Cyan | Roof and metal |
| Yellow | Glass |
| Magenta | Lamps and lit windows |
| Black | Fine lines and deepest shadow |
| White | Highlights |
| A darker shade of a key colour | Halftone shadow in that colour |

**Promise:** once a slot is published it never moves. New pieces go in empty slots or new sheets, so your painting is not wasted.

| Sheet | Pieces | Phase |
| --- | --- | --- |
| 1. Buildings | For each of three styles: walls, edges, piers and joints, parapets and tops, windows, shopfronts and doors, bridge and overhang floors; later a bare frame and floor slab | 2, 9 |
| 2. Scaffolding | Repeating upright, beam and brace in three materials; clamps, feet, planks, rails, ladder, shade cloth | 2 |
| 3. Wall details | Air-conditioners, downpipes, vents; later balconies, hoods, louvres, pipes, wires | 2, 5 |
| 4. Distance | Wide strips: mountains, hills and masts, islands, river, bridge, refinery, towers, clouds; noir framing | 3 |
| 5. Shops | Shop bays, doors, awnings, fascias, eight window displays, shutters, footpath clutter | 4 |
| 6. Street | Street furniture, poles, signs, trees, parked vehicles | 4 |
| 7. Signs and roofs | Hoarding frames and faces, wall adverts, lettering; later aerials and roof life | 4, 5 |
| 8. Moving | Vehicles, people, birds, workers, crane, hoist | 6 |

---

## Layers for moving things

Listed back to front. A pivot dot on the guide shows where each turning piece is pinned. A piece used twice is drawn once.

| Thing | Layers | How it moves |
| --- | --- | --- |
| Bus | shadow, body, driver and passengers, glass, two door leaves, wheel (used twice), lights, destination board | Wheels turn, body dips on stopping, doors open |
| Car, ute, panel van | shadow, body, driver, glass, wheel (used twice), lights, ute load | Wheels turn |
| Motorbike, bicycle | frame, wheel (used twice), pedals and crank, jointed rider | Wheels and pedals turn |
| Crossing lights | pole, box, red, amber, green, walk and wait figures | Lamps change |
| Person | far arm, far leg, hips, torso, near leg, head, hair or hat, near arm, bag. Pieces: head, hat, torso, hips, upper arm, forearm and hand, thigh, shin and foot | Jointed walk, borrowing the walking motion from Walk Base. Far limbs reuse the near drawings, darker |
| Worker | as a person, plus hard hat, work boots, hammer | Walks decks, climbs, hammers |
| Ibis | far leg, far wing, tail, body, near leg, neck and head, near wing | Struts, pecks, flaps |
| Magpie, pigeon, lorikeet | far wing, tail, body, legs, head, near wing | Hops and flies |
| Tower crane | mast section (repeats), cab, counter-jib and weight, jib, trolley, hook, load; cable drawn by the program | Trolley runs, hook rises, jib swings |
| Goods hoist | rail (repeats), top pulley, platform, load; cable drawn by the program | Platform rises and falls |
| Shade cloth | one mesh panel | The program ripples it |
| Building under construction (Phase 9) | frame and floor slab, walls, windows and doors, details, signs, with scaffold uprights, rails, planks and cloth in front | Layers appear in building order, then the temporary scaffold comes down |

---

## Later (not in the nine phases)

- Queenslander houses with tin roofs.
- Corner pub, old cinema, car park and arcade, hall or station.
- Neon and light boxes; flat roof tanks and plant; steel fire stairs.
- People with routines; wind in washing, awnings and palms; blinking mast lights.
- Night animals, pets, ferries, planes.
- Saved colour palettes and more atmosphere sliders.
- Sound and music.
- More city styles.
- Godot (below).

---

## Keeping the door open to Godot

Decided from the start, so that a move later does not mean starting over:

- Building rules (merging, detail choice, scaffolding) are kept apart from drawing, with tests that list inputs and expected results. A Godot version can be checked against the same list.
- Cities are plain readable files (JSON).
- Art is PNG sheets with a separate list of slot names, sizes, pivots and layer order. Godot can use the same pictures and list.
- The same simple "seeded" randomness, so a saved city looks the same in both.
- Recolouring, halftone and fog are drawn by the graphics chip, in a way that can be rewritten as Godot shaders.

What would be redone in Godot: the program code, controls and screens.
One catch: an iPad **app** from Godot has to be exported on a Mac with Xcode ([Godot documentation](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html)). This computer runs Windows.

---

## How it will be built

- Plain modules in `src/`, bundled by `build.mjs` into one offline HTML file; `package.mjs` for the web page, as with Machine Base.
- Fingers and Apple Pencil on iPad, mouse on a computer.
- Controls plain and compact, as in your other apps (not styled 1940s).
- Its own copy of the Machine Base scaffolding, reworked for blocks. Walk Base, Vehicle Base and Machine Base are not edited.
- A short set of automatic tests for each phase; you judge feel and looks on the iPad.
- Nothing is committed, pushed or published without asking.

### Things to watch

| Risk | What I would do |
| --- | --- |
| Five layers with halftone may be slow on an iPad | Redraw only what changes; check speed on your iPad from Phase 1 |
| Large sheets use a lot of iPad memory | Cut sheets into pieces and keep smaller copies for far layers |
| Soft Procreate edges may muddy key colours | Paint test at the start of Phase 2 |
| Many archive photos may be older than the 1990s, or not free to reuse | Check each licence; use them as drawing reference; keep credits |

Reference photos and their licences are listed in [REFERENCES.md](REFERENCES.md). The eight 1990s State Archives photos checked on Flickr are marked "All rights reserved". 1940s to 1960s Disney sets the mood; no Disney drawings or characters are copied.

---

## Feel tests, 30 November 2026

- You liked the paint test and may keep it as a **play mode**.
- You prefer **drawing straight to a building** for laying places out, "like Townscaper", and asked to develop the pen. It became `PenTest.html`: no more slowing as buildings are added, taps and simple lines lay things quickly, and touching pieces of one style and colour join.
- Decided the same day: the pen and the first test's lasso are **play modes inside the app** (Phase 1b), beside block building. You said the pen works well on your iPad.

---

## Please check these readings

1. **Houses:** you want tin roofs on houses only, but houses are not among your first three building types, so both are under Later.
2. **Colours and halftone:** you asked for adjustable colours and dots, but ticked only sign editing and saved buildings for the first version. Simple controls are in Phase 2; saved palettes are Later.
3. **Choosing styles:** I read "lets off those as options" as "offer all three".
4. **Edges:** I read your note about the auto-built scaffolding as: edges come from shapes, fine lines only on small detail, and every repeating part is a paintable tile.
5. **Ladders** arrive with the scaffolding in Phase 1; steel fire stairs are Later.
6. **iPad model** was not asked: a recent one is assumed until the Phase 1 speed check.
- Evolving city: first version done on 2 December (core/evolve.js, menu Evolving city). Later ideas: it could also lay trees, cars, bus stops and shops along the front street; side streets of its own; districts with their own character (a market end, a quiet end); a sped-up film of the city growing; seasons or years; marking what it made in a faint colour while you decide what to keep.

# Blackthorn Manor

A first-person atmospheric horror exploration game. You inherit a country house
that stopped in 1974. There is no combat and nothing chases you: the whole game
is finding electrical power and switching it on, and every light you restore
shows you more of what the family did to their daughter. The gates shut and
bolt behind you on the way in; getting them open again is the way out.

## Two houses

The title screen offers two worlds (your choice is remembered):

- **Blackthorn Manor**: the haunted house, described below.
- **Halcyon House**: a modern glass house on a lake, at the top of a long lit
  drive behind automatic gates. Nothing in it is haunted; it is there to
  explore and to play with. Every light inside and out can be switched (Tab
  for the panel, 1–0 for the ten groups of outdoor lighting, G for the
  gates), the doors slide open as you walk up, and the weather, the time,
  snow and fireworks all work there too. Inside: smart scenes, colours and
  brightness, frosted privacy glass and blinds, a glass lift to the roof, a
  cinema, a car gallery, a wellness wing (gym, sauna, steam room, cold
  plunge), a wine room, a games room with a golf simulator, security cameras
  you can look through, a robot vacuum and a house that talks. Outside: an
  infinity pool and hot tub, a roof terrace with a fire pit and a helicopter,
  a fountain show to music, a pool pavilion with an outdoor kitchen, a
  floodlit sport court, a putting green, a guest house, a yoga deck and
  sprinklers at dawn. All of it on the side panel (Tab).

  The house is dressed from research into 2026 lakeside houses: real
  surfaces (oak boards, stacked stone, veined marble, travertine, soapstone,
  timber battens, bouclé, leather, granite setts), furniture built from its
  parts (sofas with cushions, beds with pillows and throws, a waterfall
  island over a fluted base, cinema recliners, a 9 ft pool table, a power
  rack, wine on pegs), and layered warm light (2700K downlights, coves,
  lamps, grazers on the stone, a cascade of globes in the atrium). Every
  room is lived-in: a grand piano you can play, the table laid for ten, two
  arcade cabinets you can play, table football, a jukebox, a breakfast
  table, a shoe wall, a TV that rises from a cabinet, towels and robes. Sources
  for the sizes and finishes: Minotti and B&B Italia (sofas), Victoria +
  Albert and Hansgrohe (bath, shower), Savaria (glass lift), Trackman and
  Harvia (golf bay, sauna), Rogue and Technogym (gym), Visual Comfort
  (chandelier sizing), Kichler, Hydrel and the IDA (landscape lighting),
  Houzz, Dimensions.com and Living Etc (room layouts and clearances).

## Play

Open `blackthorn-manor.html` in a browser. It is one self-contained file
(Three.js r128 is inlined), runs offline from `file://`, and makes no network
requests. There is no build step.

| Key | Action |
| --- | --- |
| Mouse | Look around (click the view to capture the mouse) |
| W / A / S / D | Move and step sideways |
| Left Shift | Run (hold with W) |
| ← / → | Turn without the mouse |
| R / F | Look up / down without the mouse |
| Space | Jump |
| C | Crouch (hold): under smoke, under low beams |
| E | Interact: switches, doors (open and close), documents, appliances |
| T | Torch (starts off) |
| P | Phone (objective and documents) |
| Q | A clue: the next thing to do, and exactly where it is |
| J | Journal: every document you have read, to read again, and what is in your pockets |
| L | Show / hide the lighting panel |
| O / I | Master switches: all outside supply (the lodge), all inside supply (MAIN) |
| G | Open or close the main gates from anywhere (needs the lodge supply) |
| K | Lock or unlock the side gate from anywhere (needs the lodge supply) |
| V / X / Z | Every door / every window / every pair of curtains in the house, open or closed, from anywhere |
| F9 | The flood (a test run); F9 again runs the pumps. Swimming: Space up, C down |
| 1 – 0 | Switch an estate lighting group from anywhere (while no panel is open) |
| Esc | Pause: mouse sensitivity, invert, volume, field of view, graphics, screen effects, motion blur, objective, start again |

**Graphics** can be left on Auto (the game watches how fast it is running and
settles on Low, Medium or High by itself) or set by hand. **Ultra** is a
fourth level for a powerful computer, and is only ever chosen by hand: the
picture is drawn finer than the screen and scaled down, the sun's shadows are
twice as sharp and reach further, every tree is drawn whole out to twice the
distance, surfaces stay sharp at a glancing angle, and the mirrors are drawn at
twice the size.

Settings are remembered between visits in the same browser.

### Screen effects
On Medium and High graphics the picture goes through a film-style finish: lamps,
fires and lit windows glow (bloom), the sun or moon throws light shafts past
trees and through windows, bright lamps give a soft lens flare, the air above a
fire shimmers, colours get a gentle grade with a vignette and fine grain, and
edges are smoothed (FXAA). High adds soft shadows in corners and under furniture
(ambient occlusion), motion blur when you turn or run, and focus: look closely at
a note or a keyhole and what lies behind it goes soft. Turn them all off with
*Screen effects* in the pause menu, or just the blur with *Motion blur*. Low
graphics draws the plain picture.

### Real materials
Every surface is now photographed from the real thing rather than drawn. Stone,
brick, slate, gravel, grass, bark, floorboards, parquet, plaster, tile, leather,
linen and velvet each use a scanned photograph with three layers: colour, relief
(the bumps and joints catch the light as you move a lamp across them) and gloss
(polished wood and glazed tile shine, plaster and stone stay matt). Metals behave
as metal: brass, iron and chrome take their colour from what they reflect. Papered
walls, panelling and patterned carpets keep the pattern drawn for the house, with
the grain of real plaster, mahogany or wool worked into it. Long walls and lawns
are broken up with slow changes of tone so the photograph never visibly repeats,
and outdoor stone weathers darker towards the ground. On an old graphics chip the
game keeps the photographed colour and leaves out the relief and gloss layers.

The photographs are from [Poly Haven](https://polyhaven.com) and are in the public
domain (CC0); the list is under *Credits* below. They are packed inside the game
file, so it still runs offline from one file.

### Real objects
The furniture is no longer put together from boxes. A hundred and two pieces in the
manor are real objects, modelled or scanned from real furniture, each with its
own photographed colour, relief and gloss: the sofas and armchairs, the dining
chairs and the two tall carved ones at the ends of the long table, the beds,
wardrobes, chests of drawers, bedside tables, washstands, consoles, trunks,
benches and lamp stands. So are the barrels in the cellar, the boulders under
the pool slide, the garden furniture round the pool (see *The pool garden*),
and the lounge chairs in Halcyon House.

- **Nothing about where you can walk has changed.** Each real piece is set down
  in the box the game already used for that piece of furniture.
- **It is the size it really is.** A chair is a chair's size, whatever room was
  left for it; tables and cupboards give a little in width and depth to suit
  their place, never far enough to look wrong.
- **It is put the way a person would put it.** Cupboards and chests stand with
  their backs to the wall, chairs are drawn up to their table, armchairs are
  turned to the fire or to the low table between them, and a bed has its head
  to the wall.
- **What stood on the old piece stands on the new one.** A table or a chest is
  stood so that its top is exactly where the old top was, so the lamp, the
  candle and the letter left on it are still on it. Where a real piece would
  not do (a kettle that would hang in the air past the end of a shorter top, a
  shape under a dust sheet) the old built piece is kept: three in the manor. A
  letter left on a sofa now lies on the real sofa's seat.

The models are from [Poly Haven](https://polyhaven.com), in the public domain
(CC0), and are listed under *Credits*. Each was thinned to a few thousand
triangles, with smaller maps, and packed into the game file, which still runs
offline from the one file. Copies of the same piece are drawn together; the
busiest view in the house draws about a hundred and twenty more things than it
did, on a budget of its own.

**The small things are real too.** A hundred and fifty models are on board now,
and most of the new ones are the things that stand about a house: the
chandeliers and the hall lantern, candelabra, brass candlesticks and oil lamps
(each still the light it was: the flame and the bulb are where they were),
mantel clocks, a marble bust, china vases and jugs, the gilt frames round the
paintings and two whole old paintings, looking-glasses, the copper pans over the
range and the pots on it, stoneware crocks and milk churns in the pantry and
the dairy cellar, the tea set left on the trolley (full size, with that week's
television paper on the table by the armchair), suitcases, a spinning wheel
and a wheelchair in the attic, a chess set, the stone cat, the statue in the
chapel. In the coach house: the Rover under its real cover, steel racking, a
vice, a tool box, jerry cans, a sack truck, old tyres, a step ladder, a
dartboard, the enamelled lamp over the bench and a hose reel by the side door.
Over the front door, inside, hangs a trophy of arms: two real swords crossed
behind a shield. The boathouse has a real lifebuoy on its wall, and a long
green-shaded lamp hangs on its chains over the billiard table in the cellar,
with two iron stools drawn up to the drinks cabinet. In the boot room real
wellingtons stand in pairs along the skirting and kicked off by the bench,
beside a long rack of pigeonholes with a basket, a sun hat and a watering can
put down on it. A
second longcase clock, long stopped, stands in the upstairs corridor (the one
that still goes is in the hall); there is a portable television on a little
table in the flat over the coach house; and the tea table in the drawing room
is a carved one. Every one of the hundred and fifty models is used somewhere,
and the tests check that none is carried for nothing.

- **Each one comes to rest.** After the house is furnished, every small real
  thing is let down (or lifted) onto whatever is actually under it: the real
  table top, the shelf, the floor. Things that hang (clocks, pans, pictures,
  swords) are hung against their wall instead. None is left in the air, and
  the tests check it.
- **Shelves are shelves.** The pantry, the linen room and the store rooms have
  open shelving with boards you can see between, and the bookcases are rebuilt
  with real rows of books.

**What has no free scan was made by hand, properly.** Nobody has given away a
scan of a roll-top bath, a high-cistern lavatory, a kitchen range, a suit of
armour or a library globe, so these were rebuilt as carefully shaped pieces
rather than boxes:

- the **bathrooms**: a roll-top bath that is hollow, on brass feet, with
  standpipe taps; a pedestal basin with a bowl you can see into and two pillar
  taps; a lavatory with a mahogany seat and lid, a high cistern on iron
  brackets, the brass flush pipe and the chain; a plain looking-glass over a
  marble shelf;
- the **kitchen range**: black cast iron the length of the wall, the fire
  behind its bars with the ash door under it, two ovens and two hot closets
  with strap hinges and brass latches, round lids in the hot plate, a brass
  rail, and the flue turning back into the chimney;
- the two **suits of armour**: helm with visor and comb, breastplate, pauldrons
  and arms, legs with knee cops, pointed feet, and a halberd;
- the **library globe**: a real map on a ball that leans as the Earth does,
  inside a brass meridian and a mahogany horizon ring on a turned stand;
- the **family portraits**: painted as half-length portraits in oils, each
  sitter as the plate under the frame says (the founder in his wig, the
  Victorian with his beard, the young officer in khaki), and their eyes still
  move when you are not looking;
- **Eleanor's shooting brake**: a shaped body with wheel arches, a raked screen
  and tailgate, twin lamps, chrome and number plates, in place of a red box;
- the **television** (surround, speaker cloth, knobs, an aerial), the silver
  **centrepiece** on the dining table, and the **dress form** in the attic;
- the **garden floodlights** (on the pond's cascade and on the front of the
  house): a black lamp head with cooling fins and a lens, tilted in a yoke on
  a short stem, in place of a grey block;
- **Eleanor's rosette** from the Pony Club: pleated blue ribbon round a cream
  card centre, with two tails;
- the **towels**: in both houses a towel now goes up the back of its rail,
  over it and down the front, a finger thick, creased and with an uneven hem,
  where it used to be a flat board; the brass rail in the manor's bathroom
  stands on brackets; and the two robes in Halcyon's spa hang in folds from
  their hooks;
- the **coats** on the hall stand, by the back door and in the boot room: each
  hangs from its collar, shoulders slumped, in a few long folds with its
  sleeves empty at its sides, where it used to be a board with a ball on top;
- the **grand piano** in the drawing room: under its dust sheet it now has a
  piano's own shape (square across the keyboard, the long curved side, the
  narrow tail, the step down over the keys); it stands with its keyboard to
  the room, and its buttoned stool is left out in front of it.

**Then every room was searched for things that were not what they claimed to
be.** Four checks were written for this and run over both houses: one finds
anything standing on nothing, one finds things buried behind a wall's finish,
one finds small things sealed inside a solid block where nobody can see them,
and one lists every piece of furniture that is drawn as a plain box. What
they found was put right:

- the **cellar**: the boiler was a featureless block whose flue came up
  through the floor of the stair hall. It is now a sectional cast-iron boiler
  on a brick plinth, with firing, ashpit and cleaning doors, a maker's plate,
  a gauge, lagged pipes with a red-wheeled valve, and a flue that turns into
  the wall; its coal is a heap of lumps in the corner beside it, a shovel
  stood in it and a bucket by. (The coal used to lie in the billiard room,
  under the cue rack.) The **gate switch**, which every note in the house
  says is "in the cellar, by the boiler", was twenty metres away on the far
  wall of the billiard room; it is on the wall beside the boiler now, and the
  cellar's light switch is at the foot of the stairs where a hand looks for
  it;
- **shelves and racks**: the jars in the cellar and the hat boxes in the
  attic were sealed inside solid blocks, and are now on open shelves and in a
  stack of round boxes with lids; the kitchen plate rack was sunk in the
  wall; a second wine rack fills the wine cellar's other wall;
- the **grandfather clock**: its weights and pendulum hung inside a solid
  trunk. The trunk is a hollow case now, so the brass weights (one lower than
  the other) and the swinging pendulum show behind the glass of its door, and
  the columns of the hood stand free at its corners;
- the **lodge**: the stove's fire door was sealed inside it (the stove now
  has legs, a top plate with hob rings, an ash drawer and a flue collar), and
  the filing cabinet was a metal box with a cupboard's wooden doors (now steel
  drawers with pulls and card holders);
- the **yard coal store** was a block of brick with a black panel painted on
  it: now a brick bunker under a boarded lid, open at the front above two
  coal boards, the coal heaped inside;
- **crates** (boarded, with battens and a framed lid), the **greenhouse
  staging** (a slatted bench with pots and a watering can under it), the
  **gallery's ottomans** (two scanned leather ones) and its **pedestals**
  (foot, shaft and moulded cap), the **tack chest** (a scanned chest);
- the **tack room**: saddles with a shaped seat, cut flaps over a white
  numnah, girth straps, and stirrup irons hanging on their leathers; bridles
  on pegs; the wheel brace hung on a nail instead of floating off the wall;
- the **nursery**: seated china dolls with hair, arms, legs and shoes, where
  there was a cone with a ball on it; the rocking horse's body now points the
  way its legs do;
- **wall finishes**: twelve stretches of outside wall had lost their paper,
  dado and skirting (the finish was being laid inside the brickwork) and have
  them back. The white tiles in the kitchen and bathroom, the embossed brown
  dado and the cream embossed paper on the stairs were drawn many times too
  large (one tile came out 1.6 m across); they are tile-sized and
  hand-sized now, and the two embossed patterns were redrawn;
- the **refrigerator**: its handle and its pilot lamp were hanging in mid-air
  in the kitchen, where it once stood, while the cabinet itself was in the
  pantry. They are back on it, and it has a door, a chrome pull, hinges, a
  maker's strip and a kick strip;
- the **radiogram** was a plain dark box with a record lying on top: now a
  walnut cabinet on four legs, its speaker behind cloth and gilt bars, a
  dial, knobs and push keys, and its lid stood open on a stay over the record
  deck and the pick-up arm;
- **Eleanor's drawings** were blank sheets: they are crayon drawings now (a
  house with the sun out, a pony, a girl, an apple tree, and the big house
  under a black sky with one window lit);
- the **weathervane** had never been on the roof at all: its turning part had
  been built inside the clock tower's masonry and its spindle and compass
  arms left at the very centre of the map, where they hung out of the cellar
  ceiling as an iron cross. It now stands on the rod at the top of the spire:
  four compass arms with a ball on each, an arrow with a head and a tail fin,
  and a gilt cockerel riding it, all turning to the wind;
- the nursery **rocking chair** was a board on two planks: now bow rockers,
  turned legs and stretchers, a spindle back under a crest rail and two arms
  (it still rocks, with the doll in it);
- the two **lecterns** (library and chapel) were small tall tables with a
  closed book on top: each is now a stepped foot, a turned pillar and a sloped
  desk with a ledge, and the book lies open on it with a ribbon down the page;
- **lamps**: every caged lamp that hung in mid-air now has a conduit or a
  flex to the ceiling, and the conservatory lanterns hang on chains;
- **small things**: knockers on the front doors; wicker linen baskets, woven;
  the porch wind chimes out of the stone pier they were hanging in; a glazed
  conservatory door where there was a black slab; the mangle's hand wheel;
  the box of matches in the pantry out of the wall it was buried in;
  bars set in the reveal of Eleanor's window; her drawings and the height
  marks by her door out from behind the wallpaper; the gas meter, the bell
  board, the cue rack and the scoring board back on their walls;
- the **kitchen sink** stood on a plain white block, and the main stopcock
  ("red handle, under the sink") was drawn inside that block. It is a painted
  cupboard now: three doors with china knobs over a dark kick space, and the
  bay under the sink left open on the waste and its trap, the two supplies,
  and the stopcock on the rising main with a red wheel. The kitchen clock was
  hidden behind a wall cupboard and now hangs above them;
- the **stables**: the yard trough was a block of stone with its water sealed
  inside (now a hollow stone trough with water standing in it and a stand pipe
  over the end), and each loose box's hay rack was a shut wooden box (now iron
  bars leaning out from the wall with the hay standing out of the top);
- **blocks that were meant to be things**: the boot room **sink** was a bare
  block of wood (now a deep stoneware trough on two brick piers, a brass tap
  on the wall over it, and a grooved draining board on a frame under the
  window, with the soap and a scrubbing brush); the pantry's **meat safe** was
  a wooden box (now a cupboard on short legs with perforated zinc in its doors
  and ends); the cellar **copper** was a cube of brick with a disc on it (it
  has its fire door and ash hole, soot over the door, a wooden lid and an iron
  flue); the **library steps** were a solid block (three baize-covered treads
  between stepped sides, and a pole to hold); the toy chest in Eleanor's room
  was a plain block (a blanket box with a plinth, panels, a lid and handles);
- the **kitchen dresser** was a cupboard with plates and mugs hanging in the
  air in front of its doors. It is a dresser now: cupboards and drawers below
  a board top, and an open rack above with the plates stood on its two
  shelves, leaning back behind a rail, and the mugs on the top;
- in the **pantry** the lamp's glass chimney came up through the slate shelf
  over the meat safe (the shelf is shorter and sits on iron brackets), the
  pail stood half inside a sack and the boots were two black bricks (a real
  bucket and a real pair of boots now). **Fallen plaster** all over the house
  was neat white tiles laid flat: it lies in thin broken pieces with crumbs;
- **hung inside the wall**: the child's portrait in Eleanor's bedroom (an
  empty gilt frame showed), the door of the housemaid's cupboard upstairs
  (only its knob showed; it has a frame and two panels now) and the coat
  hooks in the stair hall. Ninety window shutters that had been drawn inside
  the walls beside the windows, where the curtains hang, were taken out.
- **laid under the floor, or inside the ceiling**: the entrance hall's
  patterned **tile floor** had been laid a finger *under* the stone slab the
  hall stands on, so the hall floor showed blank cream; it lies on top now and
  shows. The hall rug, the gallery runner, the bathroom mats and two rugs at
  Halcyon were under their floors in the same way. All thirty-six **damp
  stains** on the ceilings were inside the ceiling plaster and had never been
  seen; they show now, under it. Fallen plaster lay half sunk in the carpets
  and tiles and now rests on whatever the floor is covered with;
- the **carpets** of the big rooms were plain red with thin orange lines
  across them, one square of pattern repeated to the walls. Each has a design
  of its own now, drawn whole and laid over it: a wide flowered border between
  guard stripes, a field of small flowers and sprigs, a scalloped medallion in
  the middle with a pendant at each end, quarter-medallions in the corners and
  a fringe at the two ends, in three colourings (a red Turkey carpet for the
  library and Eleanor's sitting room, a blue one for the back sitting room,
  the dining room and a bedroom, a pale one for the drawing room and the best
  bedroom), a little worn where people walked. The hall, the lodge, the flat
  over the garage and two bedrooms have small ones. What is left of the plain
  carpet has a small trellis figure instead of the big diamond;
- the **estate plan** in the lodge was a blank sheet behind its own frame, and
  the one in the stair hall only a card with a title: both are now the real
  surveyor's plan, the same one the map (M) shows, with every place named.
  The calendar beside it had been hidden behind the plan's frame; it is a
  tradesman's calendar now ("Pardoe & Son, Electrical & Horological"), open
  at October 1974 with the days crossed off to the 21st;
- the lodge's **gate control box** had its levers sticking out through its
  shut door and its labels hanging in the air. It is a steel box on the wall
  now: open the door, and the two levers are inside on a black plate, each
  with its card;
- the dining room **sideboard** was a plain brown block facing the wrong way
  (its drawers were on its end). It is a mahogany sideboard now: a pedestal
  each end with a panelled door, the middle set back with a pair of doors, a
  drawer over each with brass knobs, a plinth, a moulded top and a brass rail
  along the back; it stands clear of the window curtains, which had come down
  through its top;
- **small things**: the pantry's three sacks were smooth white balls with a
  lid and read as jars (they are hessian sacks now, slumped and tied at the
  neck); hay and straw were a plain fawn colour (they are stalks now, with
  loose ones sticking out of the racks, and twine round the bales); switch
  labels in the kitchen and bathroom were behind the wall tiles; the hall's
  wall lamps had their back plates inside the wall; the flower border along
  the east front ran on through the conservatory, over its tiled floor. The
  conservatory's armchair was plain white blocks (it is a woven wicker tub
  chair now, with cushions), and the decanters on the sideboard were faint
  balls of glass with a pink puck inside (they are turned cut glass now, with
  a stopper, and port standing dark in the bottom of each).
- **things lying where they should**: measuring what was under every loose
  thing found three faults that ran through the whole house. Written notes
  were slabs a centimetre thick hung up to three centimetres over their
  tables (each is a few sheets now, and the game lays every one on whatever
  is truly under it once the furniture is in). Flat round things had been
  built standing on edge, so the courtyard drain was half buried in the
  cobbles, the hall's letter tray stood up through its table, the birdcages
  had no floor and the lid of the transformer on the lane pole was a fin
  (all lie flat now, and the cage has a tray, a perch and a ring to hang
  by). And no room had a ceiling rose, because the search that placed them
  looked for a mark the lights did not carry: the reception rooms, the
  bedrooms and the landings have a moulded plaster rose over the pendant
  again, a boss in a ring of sixteen leaves;
- **the same round found**: the lodge telephone hanging behind the window
  curtain with its dial to the wall (it is on the wall between the curtain
  and the door now); the gallery's candle stand in the middle of the runner
  (it stands against the wall between two portraits); the fire buckets drawn
  as red lampshades (they are hollow buckets now, with a rolled rim, a wire
  handle, FIRE lettered round the side and sand in them, hung from iron
  hooks, and the extinguisher has its band, cap and hose); the hay bales as
  three metre-wide blocks (four bales of the size a man lifts, bound the
  long way with two strings); the watering can and the stable buckets as
  grey drums (both are the scanned ones); the shooting brake's wipers and
  the card under one of them buried inside the bonnet (they lie on the
  screen); the knitting as a red slab on the floor with two rods stood in it
  (a basket, three balls of wool and the needles through one); and the
  sodden letters the flood leaves on the cellar floor hanging a finger over
  the flags;
- **doors and doorways**: measuring every door against the opening it hangs
  in showed that not one filled its frame. The doors between rooms stopped
  10 cm short of the head, the front doors, the lodge door and the chapel
  door up to 20 cm, with daylight over the top of them (a leaf is made to
  fit its doorway now, whatever height it was given). No outside doorway had
  a threshold either: the floors stop at the inner face of the wall and the
  paving at the outer, so a strip of bare ground, grass and all, showed
  under the front doors, the lodge door, the garage doors and the rest
  (each has a dressed stone sill through the wall now, and every door
  between rooms a hardwood strip, where tiles had met parquet across a gap). Door leaves hang a finger
  clear of those, so they swing over the carpets and tiles and not through
  them. Windows have a painted board and apron inside over the weathered
  stone of the sill, and the front doors are framed in dressed stone
  outside and in joinery inside, instead of the rubble of the walls;
- **the walk after that found**: the steel door of each switchboard drawn
  turned the wrong way about, so that it stood loose in the room a step from
  the cabinet it belonged to (each hangs on two hinges at the cabinet's side
  now, and the lodge's is hung on the corner side, clear of the curtain);
  moss on the yard cobbles, the tennis court and the lane's edge lying as
  square green mats (soft ragged patches now, thinning to crumbs at the
  edge); the child's footprints on the landing lying under the carpet runner
  (they are on it); Eleanor's sampler hung behind a shutter and a curtain;
  the lodge's bar heater standing under a curtain that hung through it (it
  is under the window now); the linen shelves standing across the landing
  window with its curtain through the sheets, and a wardrobe in each of two
  bedrooms with a curtain through its corner (all three moved clear); the
  two umbrella stands as solid drums with a pair of rods stood on the lid
  (each is a tube on a drip tray now, with two furled umbrellas and a stick
  leaning in it); the coat stands built as side tables two metres high (a
  turned post on a round foot with eight bentwood hooks, a bowler on the
  top), the lodge keeper's coat as a cream box, and the coats themselves
  without collar, lapels or buttons (they have all three, and the overcoats
  are dark loden and not the pale green of the cushions); the barometer
  hanging in the open archway of the hall with nothing behind it (the house
  has one barometer now, a banjo case with a dial and a thermometer, on the
  wall by the front door); the dinner gong hanging in its frame by nothing
  (two cords); the kitchen's fire bucket hung across the casing of the
  pantry door, a hand into the doorway (moved along the wall); the stone
  head over the lodge door hanging 20 cm down across the top of its own
  doorway (lifted over it); fallen leaves lying as tan cards up to 30 cm
  long, 260 of them on the lane and six under every tree (drifts of small
  pointed leaves now, most of them toward the lane's edges); the lane's
  potholes as one rectangle of earth with a rectangle of water on it (a
  ragged patch of broken road with a soft-edged pool lying in it); the
  hall's oak panelling in panels a metre and a quarter square, so that a
  wall of it read as a row of enormous doors (62 cm panels now, as old
  wainscot has, in the hall and on the balcony above it); a band of
  bare plaster between the casing of a low door and the wallpaper above it
  (the back door, the kitchen door, the attic door: the paper comes down to
  the casing); the yard coat by the back door and the keeper's in the lodge
  in cream, like a doctor's (drab canvas); and the mossy
  rubble of the garden walls used indoors, for the plinth under the suit of
  armour (oak) and the pantry's cold shelf (marble).

At Halcyon the same checks found the spa's cold plunge and its stone basin
drawn as solid blocks with the water sealed inside them (both are hollow now,
the water standing in them), the robes and their hooks half inside the wall,
and roof planters whose soil could not be seen (they have a rim, and the soil
lies a finger below it). The neon sign over the bar was being added to the
pale wall behind it, so whatever colour it was set to it burned out white and
could not be read by night: it is laid over the wall now, in tubes a finger
thick, and keeps its colour. The gym's light keypad was inside the mirror,
five of the master suite's ceiling lights were inside a partition wall, and
the guest house's porch light was inside the canopy over the door: all three
are where they can be seen.

**Halcyon House has its own real things**, modern ones, and none of the old
house's: leather armchairs in oak frames beside the lounge chairs, turned
wooden bar stools at the kitchen island, the wine room, the bar upstairs and
the pool pavilion, a round marble table on bent black steel in front of the
curved sofa, white bottle vases with a few bare twigs in each, a wooden bowl
of apples, pears and lemons on the island, three black enamel pendants low
over the bar, a concrete-topped coffee table and an architect's lamp in the
security room, oak side tables, a leather ottoman at the foot of the guest
bed, a chess set on the landing (beside a globe that now has a map on it),
two photographs over the writing desk, a folding café table and two slatted
chairs on a square of flags outside the guest house, and two heat-pump units
on a pad against the cinema's blind wall. The nine security cameras are real
ones, white bullet cameras under their hoods, each still looking where its
picture in the security room is taken from, and each fixed to something: a
steel post at the gate, by the drive and at the jetty, a short mast on the
roof, an arm out from the garage wall, a rod down from the atrium roof. The
infinity pool has the same water as the old house's pool (see *The pool
garden*): clear to the tiles, moving, mirroring the sky, and lit from under by
the colour chosen on the panel. Its far edge is tiled like the rest and lies
just under the surface, so the water runs out over it into the trough. The
sign over the bar upstairs is neon tube bent into letters; it has a light of
its own on the panel (*Bar sign*) and glows in whatever colour that is set to.

With all of this the game file is now about 44 MB.

### Real gardens
The grounds used to be the garden of a house left to die: bare trees, cones for
firs, green boxes for hedges and a few blobs for shrubs. They have been
replanted, and every tree, shrub, flower, fern and tuft of grass is now a real
plant, scanned from life.

The planting follows how English country-house gardens are actually laid out
(English Heritage, the National Trust, the Royal Horticultural Society and
Country Life on Victorian gardens and borders):

- **An avenue** of trees lines the drive, with clipped box and flower beds
  between them, so the house is framed as you walk up to it.
- **Specimen trees** stand alone on the lawns, old and spreading, with ferns
  and flowers in the shade under them; firs and pines close the view behind.
- **Herbaceous borders** run along the front and the sides of the house: one
  kind of flower to a drift, the drifts repeated along the border, low plants
  at the front, shrubs at the back against the wall, and leaves covering the
  soil between. Nothing tall is planted under a window.
- **The walled garden** behind the house is a formal one: beds edged in
  clipped box, each planted in two colours round a shrub at its heart.
- **Ivy** climbs the house, the garden walls and the gravestones in sheets of
  real leaves, thick at the foot and trailing at the top, and keeps clear of
  the windows and doors.
- **The pond** has sedge standing in its shallows, celandine and ferns on its
  bank, and an old tree leaning over the water.
- **The glass house and the conservatory** hold what such houses held: orange
  trees in tubs, a Guiana chestnut grown up into the roof, ferns and foliage
  plants on the staging.
- **The forest** beyond the wall is real firs and pines, and the lane has
  grass verges with ferns in them.

Leaves let the sun through, throw their own cut-out shadows on the grass, and
move: a tree sways from its foot, a flower nods, ivy and hedges only shiver.
In snow the crowns go white from the top.

**Halcyon House** is planted the way modern gardens are (the Royal
Horticultural Society, Homes & Gardens and Gardens Illustrated on modern and
minimal gardens): few kinds of plant, repeated, in masses, with clean edges.

- **An avenue** of trees comes up both sides of the drive, each one lit from
  its foot at night.
- **Long beds** are cut out of the lawn beside the drive, round the forecourt
  and down both boundaries: mulched, edged in steel, with ornamental grass
  massed waist-high down the middle and one kind of flower in a ribbon along
  each edge. The next bed has a different flower.
- **Groves** of three many-stemmed trees stand close together in round beds
  on the lawns, with grass and flowers under them.
- **An evergreen screen** of firs closes the garden in down each side.
- **Clipped box balls** and hedges stand by the door, and the olives and figs
  in the big pots indoors and on the roof are real scanned shrubs.

A garden is thousands of plants, so the game draws only the ones you can see.
A tree near you is drawn whole; a distant one is drawn as a simple version
made from the same scan; flowers and grass far across the lawn are not drawn
at all. A tree behind you still throws its shadow in front of you.

Not everything has a free scan to be had. There is none of a willow, a rose,
a clipped hedge, a reed or a water lily, so: the hedges are the game's own
clipped shapes covered in real scanned leaves; the sedge at the water's edge is
real scanned grass drawn tall; the old tree by the pond stands in for the
willow; and the water lilies are built by hand, but as lilies: round pads with
the V cut where the stalk joins, veined, in rafts of three or four, bright
when young and bronzed when old, and blooms of three rings of pointed petals,
white or pink, round a yellow heart. The bigger stones on the pond's bank are
real ones, scanned, green with moss. The plants are listed under *Credits*.

### The pool garden
The sunken garden west of the avenue is now a real swimming-pool garden, built
from what pool builders, garden designers and lighting designers say makes one
look right (Homes & Gardens, HGTV, Gardenista, River Pools, and the makers of
pool jets and lights: Jandy, Hayward and Pentair).

- **Clear water.** You see down through it to a tiled floor that slopes from
  a shallow end, with three wide steps and handrails, to a deep end with a
  ladder. A band of small dark tiles runs along the waterline. The sun lays a
  moving net of light on the bottom, colours turn bluer with depth, ripples
  bend what lies under them, rain rings the surface, and in a hard frost it
  ices over.
- **Two pools and a water stair.** A raised stone basin spills over its lip
  and runs down four stone steps in white water into the swimming pool below.
- **Six jets** leap from the kerb in smooth glassy arcs, the kind real pools
  have, and land in spreading rings.
- **The slide** is a moulded blue trough with water running down it. A steel
  ladder climbs to its platform on the lawn above; it swings round over a
  rockery of real boulders, with ferns and grasses in the cracks.
- **Stone.** Pale paving, rounded limestone coping stones round both pools,
  dressed-stone walls round the garden with ivy trailing down them.
- **Somewhere to sit.** The terrace was widened to make room beside the water:
  - a *sun terrace*: four teak loungers in pairs, each pair with a parasol, a
    side table, rolled towels and a lantern;
  - a *fire circle*: two garden sofas and a rocking chair round a stone fire
    pit you can light, a stack of logs by the wall, and strings of festoon
    lamps overhead;
  - a table and four chairs beside the upper pool, and a bench between two
    pots in the quiet corner.
  It is set out the way designers advise: loungers side by side facing the
  water with a clear walk between them and the edge, and the fire a safe
  distance back from the pool.
- **Planting.** Beds run along the foot of all four walls, in drifts of
  flowers, ferns, grasses and shrubs; big clay pots stand at the foot of the
  steps and the corners; young firs screen the west side, shrubs line the rim
  above, and old trees overhang two corners.
- **Light after dark** (the pool lights, key `6`). Lamps under the water make
  both pools glow. Low hooded path lights stand along the beds, a line of
  light runs under the rim of the upper pool, lights are let into the garden
  steps, the trees are lit from their feet, small lamps pick out the water
  stair and the slide, and the lanterns on the tables are lit. Everything is
  warm, low and shielded, so you see the garden and not the lamps.

The pumps (the WATER switches on the side panel) run the water stair, the
slide and the jets. The sofas, the rocking chair, the cushions, the table and
chairs, the bench, the fire pit, the lanterns, the clay pots and the boulders
are real scanned objects. No free scan exists of a sun lounger or a parasol,
so those two are built by hand.

### The gate, the lodge and the lane
The way in used to be a gap in a rubble wall with a gate of plain bars, and a
brick box beside it. It is now built the way the entrances to real country
houses were, from the records of ones that survive (the listings of Historic
England and the Irish buildings survey) and from what lighting designers say
about lighting an entrance.

- **The gateway.** Two tall piers of dressed stone, each on a stepped plinth,
  with sunk panels, a cornice and a pointed cap, and a lantern standing on top.
  Between them hangs a pair of real wrought-iron gates with scrolled tops.
  Either side, a low wall carries iron railings with spear heads out to a
  smaller pier, so you see into the park before you enter it. The estate wall
  has a stone coping and buttresses along the lane, and the house's name is cut
  in a slate on the left-hand pier. The gates work exactly as before.
- **The gate lodge** is the same building, dressed as such lodges were: a steep
  slate roof with a clay ridge, fretted white bargeboards and finials on the
  gables, a tall brick chimney with two pots over the stove, stone corners, a
  stone band under the eaves and stone heads over the door and windows, and an
  open timber porch with its own little gable over the door. A flagged path
  runs from the lane to the step. By the door: a bench, two planters in flower,
  the keeper's boots, his spade against the wall, a bucket and a watering can.
  Ivy climbs the gable, and a cottage border runs along the wall.
- **Inside**, someone lived here. Stone flags underfoot; a round table laid for
  tea under the garden window with two painted chairs; a kettle on the stove
  and the coal bucket beside it; a proper desk. In the back room: an iron
  bedstead with its mattress, blanket and pillow, an alarm clock on the chest
  of drawers, a crate and a pair of boots.
- **Light after dark** (the estate lights, on the panel in the lodge). The two
  pier lanterns are lit; small lights let into the ground wash up the faces of
  the piers; the first trees of the avenue are lit from their feet; the porch
  lantern hangs in the porch; and the lamp posts along the drive, round the
  turning circle and through the gardens are all now a real Victorian post
  with a glazed lantern. It follows the designers' rules: matching lanterns
  on both piers, warm light, nothing glaring, and the house lit at the far
  end of the drive as the place you are going.
- **The lane and the wood.** The floor of the forest is fallen needles, not
  bare earth. Along the edge of the wood lie fallen logs, stumps, dead trunks
  caught up in their neighbours, mossed stones in groups and dry brash, with
  ferns at the feet of the trees. Under the tall trees there is now an
  understory, which is what makes a wood look like one: evergreen bushes in
  clumps and young firs of every height. And the wood no longer has a far
  side you can see out of: behind the last real trees, right round the estate
  and across the lane at both ends, stand the painted depths of the forest
  (two screens of dark firs, one behind the other, so they slide against each
  other as you walk). Far off, where the sun's shadows are no longer drawn,
  the floor of the wood keeps the shade of its trees instead of lying in full
  sun like a carpet. The verges of the lane are no longer mown lawn: long
  grass stands along the edge of the wood and round the feet of the poles,
  with bracken and small flowers in it. The foot of the estate wall is planted
  the length of the lane with ferns, grasses and small flowers, with ivy over
  the wall, and there is a post box let into the wall by the lodge.

The gates, the lanterns and lamp posts, the logs, stumps, stones and brash, the
bed, the table and chairs, the tea set, the kettle, the boots, the hat, the
bucket, the planters, the crate, the watering can, the spade and the clock are
real scanned objects, and the forest floor is a photograph, all from Poly Haven
(see *Credits*). There is no free scan of cow parsley or the other white
flowers of an English lane, so the verge has the celandine and periwinkle the
gardens use.

These pieces cost more to draw than the boxes they replaced (a scanned lamp
post is three thousand triangles), so the game now draws real pieces by the
patch of ground they stand on, only when that patch is in view, and leaves
the small ones out altogether from far away. It draws fewer of them in a
frame than it did before the new ones were added. The young trees and bushes
under the wood are likewise not drawn from across the estate, and the painted
depths of the forest are a single draw.

### Light
The lamps were always real lights; now the daylight and the moonlight are too.

- **Sun and moon shadows.** The sun (and at night the moon) casts shadows from
  the house, the towers, the trees and the lamp posts, and its light comes in at
  the windows and lies in patches on the floor. Lightning throws the same
  shadows for an instant.
- **A clear day is mostly sun.** The sun is strong and the sky only fills the
  shadows, so shadows read as shadows and sunlit stone stands out. Under cloud it
  is the other way round: the sun all but goes and the whole sky glows, flat and
  soft. Dusk and dawn have a low, warm sun that throws long shadows.
- **Under the sky or under a roof.** Each surface knows which it is, so a room
  is lit by what comes through its windows whether you are standing in it or
  looking in from the lawn. Ceilings are no longer black by day. A room has the
  same warm daylight whatever the sky outside is doing, a little less under
  cloud; lamps left on by day add only a little to it.
- **Bounced light.** A small picture of everything round you is redrawn a few
  times a second and used as the light that has bounced: a sunlit floor lifts
  the ceiling, lamplit plaster fills the corners, the torch's patch on one wall
  softly lights the rest of the room, and polished wood, brass and glazed tile
  reflect what is really there.
- **Your eye adjusts.** Step from the sun into the hall and the picture opens
  up over a few seconds; step back out and it closes quickly. Dark rooms are
  easier to see in than before, without the lamps looking burnt out. In the
  modern house, where the ceilings are white and the floors pale, the eye closes
  further indoors, so the rooms keep their shape instead of washing out.

Medium and High graphics draw all of it. Low keeps the roof-and-sky lighting and
the eye, which cost nothing, and leaves out the shadows and the bounced light.

### Sky
The sky used to be one flat colour. Now it is a sky.

- **Blue that deepens overhead** and pales toward the horizon, where it is
  exactly the haze the far trees fade into, so land and sky meet without a line.
- **The sun** has a disc and a glow round it, wide and warm when it is low: at
  dusk it sets red through the trees and lights the cloud from underneath.
- **Cloud.** Fair-weather cloud drifts over on a clear day, bright on the sun's
  side and grey beneath. Rain, storm, fog and snow bring a low grey lid, mottled
  and moving, and when the storm clears it tears open as the moon comes out.
  Lightning lights the lid from inside.
- **Night** is dark overhead and a little lighter along the horizon, with the
  stars and the moon over it.

Every weather, every hour (and time passing by itself) and every end of the
world gets its own sky, worked out from what the weather already decides. You
see the same sky through the windows, in the mirrors and on the security
screens. It costs one extra thing to draw.

The fir trees are no longer plain cones: they are real firs and pines (see
*Real gardens*), so the forest has a ragged edge against that sky.

### Rain, water and your own body
In rain everything the sky can reach gets wet: stone, brick, gravel and slate go
dark and shine, lamplight smears across the drive, puddles gather on flat open
ground with rings spreading where the drops land, and splashes jump off the
ground around you. Lawns, moss, hedges and ivy soak the rain up instead: they go
darker and richer, with only a few puddles in the lowest places, and do not
shine like wet stone. Never indoors or under a roof; when the rain stops it
slowly dries. The lake, the pond and the fountain mirror the sky at a glancing angle and
ring with the rain. With the torch on you see it in your gloved right hand, the
fingers curled round the barrel; with the oil lamp lit you carry it in your left;
look down and there are your legs and round-toed boots, stepping as you walk. On High graphics a lit hearth or candles near you
cast their own flickering shadows too.

### Title screen

While the game loads a dark screen shows a progress bar. The title then sits over a slow camera flight round the manor in tonight's weather, with film bars top and bottom. The Settings button on the title opens the same settings as Esc does in play (graphics, screen effects, motion blur, brightness, field of view and the rest), so you can set things up before you start.

### Disasters and the end of the world (the lighting panel, L)

**DISASTERS** — nine things that really happen to old houses, each started
from the panel (and put right from it again), or now and then by themselves
if *Random disasters* is switched on (it starts off). Nothing kills you.

- **House fire**: a chimney fire in the drawing room. Smoke fills each room
  from the ceiling down — hold C to crouch under it. It spreads through open
  doors in about a minute and is held back for twenty by a shut one. Carry a
  fire bucket (hall, kitchen) or an extinguisher (kitchen, landing, cellar)
  to it and press E; P calls 999 on your phone and the brigade comes.
- **Lightning on the tower**: bulbs blow all over the house, the bell tolls by
  itself, the attic catches fire.
- **Gas leak**: an old gas bracket in the back sitting room. You smell it; a
  switch, the oil lamp or a lit fire in a room full of it sets it off. Turn it
  off at the meter in the cellar and open the windows.
- **Burst pipes**: water through the ceilings; buckets under the drips, the
  stopcock under the kitchen sink. Leave it and a ceiling comes down.
- **Gale damage**: slates, a chimney pot, and the ash through the
  conservatory roof.
- **Rotten floor**: the landing floor gives way under you and drops you —
  unhurt — into the corridor below.
- **Earth tremor**: the house shakes, dust falls, the clock stops, the hall
  wall cracks.
- **The lake bursts its banks**: the water comes over the grounds; wind up the
  sluice at the south end of the lake.
- **Grass fire**: a ring of fire across the west lawns, stopped by paths,
  gravel and water; beat it out with the fire beater from the stables wall.

Each one turns up something for Eleanor's story.

**END OF THE WORLD** — nine scenarios, each with a warning, the thing
itself, a stretch to get through and an ending card: the 1974 four-minute
warning (get below ground), a distant asteroid strike, a supervolcano's ash,
a solar superstorm that kills every electric light (live by fire and
candle), the great flood (climb to the clock tower), the big freeze (stay by
a fire), a meteor storm, the sun going out, and the haunted ending — the
clocks run backwards and the dead walk, until you ring the bell at the gates
and set Eleanor free. Choose one again to call it off.

It begins in your own car, coming up Blackthorn Lane after midnight with the
radio playing: an old abandoned country road through miles of pine forest,
the bridge behind you under the river, the nearest town a hundred and fifty
kilometres away, and no signal. You are at the wheel of a modern SUV, the
cluster and the radio touchscreen glowing, the wipers going. A tyre blows with a
bang and starts slapping round; then something under the bonnet pops and fizzes,
the dash flickers, and smoke pours out. You pull over at the gates, the engine
dies, and the screens, the headlights and the radio fade out together. When you
get out the tyre is in shreds and the battery is dead. Press E, Space, Enter or
Escape to skip the arrival.

The lodge's telephone is dead. The gate box in the lodge has a lever that
releases the gates; past the contact in the drive they swing shut and bolt
behind you. Step into the hall and the front doors swing shut on their own
and lock: every outer door of the house is locked, and the house only lets you
go when the gates open (or you find the house keys). The way out is the gate
motor switch in the cellar (Eleanor's journal in the attic tells you where).
Then the coach house — its key is on the kitchen hooks — for the spare wheel
and the car battery, carried one at a time to your car; and the wheel needs a
jack (in the coach house) and a wheel brace (in the stables' tack room). Fit
them, turn the key, and drive. A plan of the house on the library wall,
with Eleanor's notes in the margins, says where everything is; Q gives a clue
whenever you are stuck.

The cellar is flooded nearly to the top of its steps, and the gate switch is
down there: pull the SUMP PUMPS lever at the top of the cellar stairs and the
water drains away slowly, leaving letters, a doll and a chair on the floor. On
the storm night the flood comes back a while after you read the journal — up
across the whole estate to the roof — and the same lever drains it. The storm
can also, rarely, trip one circuit (reset it at the pantry fuse board). The
main rooms have brass dimmer knobs beside their switches.

Secrets, for explorers: a doll's house of the manor in the nursery whose
little windows light as the real rooms do; the hall telephone that rings,
once, long into the night; the drawing-room piano that plays a few notes by
itself and stops when you come in; a red book on the library bookcase that
swings the whole case out onto a hidden ladder and a room on no plan of the
house; gallery portraits that are not quite as they were when you look back;
and will-o'-the-wisps over the lake on foggy nights.

An oil lamp on the pantry's meat safe can be carried (T then turns between
the lamp, the torch and nothing); candelabra on the dining-room sideboard and
the drawing-room mantel can be lit from it. A cast-iron conservatory leans
on the east side of the house outside the drawing-room window — geometric
tiles, slatted staging, a Guiana chestnut grown into the roof, a tree fern,
orange trees, a vine, broken panes and rain loud on the glass — with its own
lights.
The period detail follows research into Victorian and Gothic Revival houses
(the Victorian Society, Building Conservation, the V&A, the National Trust,
Historic England): disused gas brackets either side of the chimney breasts,
pale rectangles where pictures hung, marble-topped washstands with jug and
bowl, a dinner gong, a 1970s two-bar fire, black mould in damp corners, and
a child's footprints in the dust. The panel's SHOW section turns the
floodlights warm white, red, blue, green or purple.

The weather (pause menu, or the panel) now also has a blizzard, hail that
bounces and rattles, a gale that thrashes the trees, sleet, freezing fog that
frosts the lawns, and dry thunder. The panel's SKY row brings on the northern
lights, shooting stars or a moonbow — and they come by themselves now and
then: the lights on a clear night, a shooting star, a moonbow over the lake
as the storm goes away. Once in the storm, lightning splits the old oak on the
west lawn and it burns. A weathervane on the clock tower turns to the wind,
and wind chimes ring in the porch.

Doors open and close (the front doors inwards, the lodge door, the kitchen,
back and side doors, every room door). Sash windows slide up and let the rain
in; curtains draw and open, and some rooms are found with them drawn. Every
main room has a fireplace you can light and a candle you can light and snuff:
when the storm takes the power, that is your light. Behind the house is a
walled kitchen courtyard with two steel storm doors over steps down to the
cellar, bolted from inside. The clock tower over the hall is electric: with
the attic circuit on it ticks, chimes the quarters and strikes the hours, its
dial lit from behind on its own switch; a ladder from the attic goes up to the
clock room and the belfry. In the hall the grandfather clock was electrified with the house: with the
hall circuit on its pendulum swings and it chimes the quarters on its rods.
The garage has an up-and-over door you can pull down and lift again. At the east end of the back corridor a 1931 cage lift
runs from the cellar to the attic on the house supply: call it, step in, press
a floor, and the brass gate rattles shut behind you.

The lighting panel on the right of the screen has the two master switches, then
every estate group and every room's lights, with what is on, lit, warming up or without supply. It
works from anywhere, but a light still needs its supply: the lodge for the
estate, the hall circuit or MAIN for the house.

In the gatekeeper's lodge, the main switch powers the estate, and the estate
lighting panel under the window controls every outdoor group: `1` street
lighting, `2` gate lights, `3` floodlights (house and yard), `4` drive lamps,
`5` garden lights, `6` pool lights, `7` pond lights, `8` garage lights, `9` shed
lights, `0` cemetery lights, `A` everything on or off.

Everything starts dark, the lane's street lights included. The wiring is old, so
lights that get power together come on one at a time: the one nearest you
first, each warming up to full brightness before the next one starts. Every
room in the house, and every estate group, works through its own lights side
by side with the others. The fittings are fifty years old: bulbs sputter and warm up slowly, tubes strobe before they
hold, and each time a light is switched on it may blow (a flare, a bang, dead
for good) or come on but never stop flickering.

The lodge and the house are furnished, and their appliances work on real
circuits: televisions, fans, radios, kettles that boil and click off, bar
heaters that glow, a fridge whose compressor cycles, a radiogram, and electric
clocks that stop when the power does. Walk up to one and press E to switch it.

At the fuse board: `M` throws MAIN, `1`–`6` switch HALL, GROUND, EAST, WEST,
ATTIC, CELLAR. The gate motor switch is in the cellar, on the CELLAR circuit.

## Desktop app

`desktop/` wraps the game in its own window with Electron, so it runs like an installed game: no browser, full screen with F11 or Alt+Enter, saves and settings kept by the app.

- Windows: unzip `Blackthorn-Manor-Windows.zip` anywhere and double-click `Blackthorn Manor.exe`. The first time, Windows SmartScreen may say it does not recognise the app (it is not signed): choose More info, then Run anyway.
- To build it yourself (needs Node.js): `cd desktop`, `npm install`, then `npm run build:win`, `npm run build:mac` or `npm run build:linux`. The app appears in `desktop/dist/`. `npm start` runs it straight away.
- On GitHub: the Desktop app workflow (Actions tab, Run workflow) builds all three; each is a download on the run's page.

The app copies the built `blackthorn-manor.html` in when it is made, so build the game first.

## Building

The game is written in `src/` (one file per system, loaded in name order) and
assembled into the single `blackthorn-manor.html` with Three.js r128 from
`vendor/` inlined:

    python3 src/assemble.py blackthorn-manor.html

The photographed materials in `assets/tex/` (colour `_a.webp`, relief `_n.jpg`,
and `_r.jpg` holding shading, gloss and metal; `manifest.json` lists them) are
packed into the same file as data. So are the real objects in `assets/models/`:
each one's shape (`.bin`: positions as 16-bit steps across its bounding box,
normals, mapping and 16-bit indices) and its own three maps; `manifest.json`
gives each one's box, the height of its flat top and how much of its plan that
top covers. The plants in `assets/plants/` are packed the same way: each
piece's shape (`.bin`), its leaves on one sheet with their cut-out (`_a.webp`),
and for wood its bark; `manifest.json` gives each piece's box, how it moves in
the wind and which sheet it shares.

## Tests

```
node tests/run.js            # every suite
node tests/run.js circuits   # one suite
```

`tests/harness.js` stubs the DOM, WebGL and Web Audio, and loads every
`<script>` in `blackthorn-manor.html` into a Node `vm` context. The WebGL stub
is complete enough for `THREE.WebGLRenderer` to run its real render path, so
draw-call counts are what the renderer actually issues.

| Suite | Checks |
| --- | --- |
| builds | Boots and runs with no frame errors or network use; 27 house windows; light count constant |
| arrival | The old road, poles and forest; the floor of the wood, its understory and painted depths, and the long grass of the verges; the gateway (real iron gates, a lantern on each pier, lights in the ground) and the lodge's porch lantern; real pieces drawn by the patch; a blowout, a pop and smoke under the bonnet; the SUV pulls over, stalls, its lights and radio die; you get out and walk; skippable |
| hud | The side lighting panel switches estate groups and rooms from anywhere; number keys; L; walking and running speeds |
| appliances | Lodge and house appliances: switching, boiling, cycling, clocks stopping, coming back by themselves |
| circuits | Lodge → estate lights and hall → MAIN, start-up behaviours, storm trip, appliances, fire, blown and faulty bulbs |
| playthrough | The whole game from the lane to the ending: the gates locking behind you, the storm, the gate motor, walking out; every leg walked by flood-fill under the current state |
| controls | The whole game again, played only with the keyboard (an autopilot steers with A/D/W and presses E) |
| reachability | Flood-fill over all four levels: every switch, door, ladder and readable can be reached and selected |
| doorways | Every wall gap walks through clear at full width, both directions |
| paths | The drive and every garden path walk clear at full width |
| furniture | No furniture penetrates a wall |
| windows | Every window can be seen out of |
| readables | No readable item is shadowed by a nearby control |
| budgets | Draw calls under 2,200 from every interactable and key viewpoint, at most 150 more for real pieces and 130 for plants; no more than 160 models, 330,000 triangles of them, 125 hand-shaped pieces and 70,000 triangles of built shapes; canonical geometry only; no tree is a plain cone or built tiers; every leaf piece throws a cut-out shadow; only the plants in view are drawn, the distant trees in their far form, fewer at a lower graphics level, the young trees under the wood not at all from across the estate, and never more than 900,000 triangles of them in a frame |
| real pieces | Every packed model unpacks whole; each piece stands on the floor inside its box, near its real size and in shape, square to the room; chairs face their table, cupboards and beds have their backs to a wall; everything resting on a real top has the top under it; nothing real under a dust sheet; every small real thing has come to rest on something and none is left in the air; nothing in the world has a broken position or size; without the models the house is furnished as before; the modern house has its own real things and none of the old house's; every model on board is used somewhere |
| random | 10,000 random interactions with no exceptions |
| quality | Adaptive quality steps on the median frame time and never above High by itself; Ultra is a fourth level chosen in the menu, and stays; one bad frame cannot stop the loop |
| wet and body | Rain soaks the open ground and dries after; grass, moss, hedges, ivy and leaves soak it up while stone, gravel, slate and brick take a shining film; the torch, lamp and feet appear when they should |
| screen effects | The effects pipeline runs at every quality level, adds no scene draw calls, follows the menu switches, and shimmers over a lit fire |
| light | Every lit surface knows roof from sky; sun and moon the same indoors and out; a clear day is mostly sun and an overcast one mostly sky; a room keeps its own warm daylight, and a fill of its own for one frame; the sun's shadow map redrawn only when you move; the bounce probe drawn a face at a time and never read while drawn; the eye opens indoors and at night, and closes further in the modern house's pale rooms; both passes inside their own draw budget |
| sky | One sky shape drawn round whichever camera is looking, behind everything, writing no depth, unseen by the light's probe, one draw a frame; a clear day blue and deepest overhead with the horizon the haze's own colour, the sun where the light comes from, cloud bright above and grey beneath; a lid under rain; a low warm sun at dusk; dark overhead on a clear night with stars and moon; lightning lights the cloud; a tinted haze tints the whole sky; no sky under water; cloud detail follows the quality setting |

## How it is put together

The HTML holds one `<script>` per system, in load order:

- `bm-10-power` — the electricity model. `PowerGrid` (circuits, breakers,
  storm trip), `LightRecord` (every light is data),
  start-up sequences and the nine light types.
- `bm-20-physics` — collision as data: walls and furniture boxes, floor rects,
  ramps and arcs (the curved stairs), sliding movement, occlusion rays and the
  flood-fill used by the tests.
- `bm-30-build` — canonical geometry scaled per mesh, procedural textures
  mapped in world space, walls with real door and window openings, fittings
  and interactables.
- `bm-40-grounds`, `bm-41-mansion`, `bm-43-appliances`, `bm-44-haunted` — the world,
  including the garden (`bm-44-haunted`: the trees, the borders, the ivy, the crows).
- `bm-40b-lodge` — the gate lodge's dress: its roof, gables, chimney, porch and
  stone dressings, and the things of the keeper's life inside and out.
- `bm-49-road` — the lane, the power poles and the forest: the trees, and the
  floor of the wood (logs, stumps, stones, ferns, the understory).
- `bm-33-plants` — the scanned plants: each kind's wood and leaves, the wind in
  them, the beds and borders they are planted in, the leaves hung on hedges and
  walls, and the field that draws only the plants in view (the distant trees
  in their simple form).
- `bm-45-gothic` — the Gothic Revival exterior: corner towers and spires, the clock
  tower, steep slate roof, gables, buttresses, window hoods, gargoyles, the porch;
  angels, the mausoleum, the well and the swing in the grounds.
- `bm-46-dressing` — the interior's decay and furnishings: dust sheets, cobwebs,
  damp, peeling paper, drapes, candelabras, clock, armour, portraits, dolls.
- `bm-50-fx` — the pool of 8 point and 2 spot lights reassigned each frame,
  occluded coronas, zone fog, rain, lightning, mist, the torch beam and the
  mirrors.
- `bm-32-models` — real objects: unpacks the models the build packed into the
  page, gives each its own material, and settles the furniture once the house is
  built (which real piece, how it is fitted to its box, which way it faces,
  whether it will carry what stands on it; the built piece if not).
- `bm-55-optimize` — start-up de-duplication and instancing, and adaptive
  quality. Real pieces are instanced by the patch of ground they stand on, each
  patch with its own bounds, so only the patches in view are drawn.
- `bm-49zn-wet` — wet surfaces, puddles, ripples, water reflections and rain
  splashes, using the snow's map of what can see the sky.
- `bm-56-post` — screen effects: the scene drawn once into a colour + depth
  target, then ambient occlusion, bloom, light shafts, focus, motion blur, lens
  flare, heat shimmer, film grade and FXAA as full-screen passes.
- `bm-57-body` — your hands (torch, oil lamp) and feet, in a small scene of
  their own drawn after the world.
- `bm-58-light` — daylight and moonlight: per-pixel roof-or-sky from the snow's
  sky map, one sun/moon shadow map that follows you and is redrawn only when
  needed, a cube-map probe of the scene (three cubes in rotation, one face per
  frame or two) for bounced light and reflections, and eye adaptation. Its passes
  are counted apart from the frame's own draw calls and have their own budget.
- `bm-59-dome` — the sky: one shape drawn at the far plane round whichever
  camera is looking, after the solid world, with the gradient, the sun and the
  cloud worked out per pixel from the weather's own haze, sun and cloud cover.
- `bm-60-audio` — the Web Audio synth.
- `bm-70-game` — the player, input, interaction, story, UI and frame loop.

## Credits

Photographed materials: [Poly Haven](https://polyhaven.com), CC0 (public domain). With thanks to the people who made them:

- Asphalt 02 (`asphalt_02`), by Rob Tuytel
- Bark Brown 02 (`bark_brown_02`), by Rob Tuytel
- Blue Metal Plate (`blue_metal_plate`), by Rob Tuytel
- Castle Wall Slates (`castle_wall_slates`), by Rob Tuytel
- Cobblestone Floor 08 (`cobblestone_floor_08`), by Rob Tuytel
- Dirty Carpet (`dirty_carpet`), by Rohit Seervi
- Dirty Concrete (`dirty_concrete`), by Rob Tuytel
- Fabric Leather 01 (`fabric_leather_01`), by Rob Tuytel
- Floor Tiles 06 (`floor_tiles_06`), by Rob Tuytel
- Forest Leaves 04 (`forest_leaves_04`), by Rob Tuytel
- Gravel Floor 02 (`gravel_floor_02`), by Dimitrios Savva, Jenelle van Heerden
- Grey Roof Tiles 02 (`grey_roof_tiles_02`), by Rob Tuytel
- Herringbone Parquet (`herringbone_parquet`), by Jenelle van Heerden, Sergej Majboroda
- Large Floor Tiles 02 (`large_floor_tiles_02`), by Rob Tuytel
- Leafy Grass (`leafy_grass`), by Charlotte Baglioni
- Marble 01 (`marble_01`), by Rob Tuytel
- Medieval Blocks 03 (`medieval_blocks_03`), by Rob Tuytel
- Medieval Red Brick (`medieval_red_brick`), by Rob Tuytel
- Oak Veneer 01 (`oak_veneer_01`), by Jenelle van Heerden
- Old Planks 02 (`old_planks_02`), by Rob Tuytel
- Old Wood Floor (`old_wood_floor`), by Guillaume Monsergent
- Painted Plaster Wall (`painted_plaster_wall`), by Amal Kumar
- Plastered Wall 04 (`plastered_wall_04`), by Rob Tuytel
- Rock Surface (`rock_surface`), by Amal Kumar
- Roof Slates 02 (`roof_slates_02`), by Rob Tuytel
- Rough Linen (`rough_linen`), by Rico Cilliers, colormass
- Rusty Metal 02 (`rusty_metal_02`), by Rob Tuytel
- Sapele Veneer (`sapele_veneer`), by Jenelle van Heerden
- Sparse Grass (`sparse_grass`), by Amal Kumar
- Velour Velvet (`velour_velvet`), by Rico Cilliers, colormass
- Walnut Veneer (`walnut_veneer`), by Jenelle van Heerden
- White Plaster 02 (`white_plaster_02`), by Rob Tuytel
- Wood Cabinet Worn Long (`wood_cabinet_worn_long`), by Dimitrios Savva, Rico Cilliers
- Wood Floor Worn (`wood_floor_worn`), by Dimitrios Savva

Real objects: [Poly Haven](https://polyhaven.com), CC0 (public domain). With thanks to the people who made them:

- Alarm Clock 01 (`alarm_clock_01`), by James Ray Cock, Yann Kervran
- Antique Ceramic Vase 01 (`antique_ceramic_vase_01`), by James Ray Cock
- Antique Estoc (`antique_estoc`), by James Ray Cock, Ulan Cabanilla
- Arm Chair 01 (`ArmChair_01`), by Kirill Sannikov
- Bar Chair Round 01 (`bar_chair_round_01`), by Dairon Sanchez
- Bench Vice 01 (`bench_vice_01`), by Antanas Kep, Yann Kervran
- Book Encyclopedia Set 01 (`book_encyclopedia_set_01`), by John Malcolm
- Boulder 01 (`boulder_01`), by Rico Cilliers
- Brass Candleholders (`brass_candleholders`), by Tina
- Brass Goblets (`brass_goblets`), by Tina
- Brass Pan 01 (`brass_pan_01`), by Rico Cilliers
- Brass Pot 01 (`brass_pot_01`), by Rico Cilliers
- Brass Pot 02 (`brass_pot_02`), by Rico Cilliers
- Brass Vase 01 (`brass_vase_01`), by Rico Cilliers
- Brass Vase 03 (`brass_vase_03`), by Rico Cilliers
- Caged Hanging Light (`caged_hanging_light`), by Ulan Cabanilla
- Cardboard Box 01 (`cardboard_box_01`), by Rahul Chaudhary
- Ceramic Pot (`ceramic_pot`), by Aron Łyczek
- Ceramic Vase 01 (`ceramic_vase_01`), by James Ray Cock
- Ceramic Vase 02 (`ceramic_vase_02`), by James Ray Cock
- Chandelier 02 (`Chandelier_02`), by Kirill Sannikov
- Chandelier 03 (`Chandelier_03`), by Kirill Sannikov
- Chess Set (`chess_set`), by Riley Queen
- Classic Console 01 (`ClassicConsole_01`), by Kirill Sannikov
- Classic Nightstand 01 (`ClassicNightstand_01`), by Kirill Sannikov
- Coffee Table Round 01 (`coffee_table_round_01`), by Ulan Cabanilla
- Concrete Cat Statue (`concrete_cat_statue`), by Rico Cilliers, Riley Queen
- Covered Car (`covered_car`), by MP
- Dartboard (`dartboard`), by Satyaki Mandal
- Dead Tree Trunk (`dead_tree_trunk`), by Rob Tuytel
- Dead Tree Trunk 02 (`dead_tree_trunk_02`), by Jenelle van Heerden, Rico Cilliers
- Desk Lamp Arm 01 (`desk_lamp_arm_01`), by Kuutti Siitonen, Yann Kervran
- Dining Chair 02 (`dining_chair_02`), by James Ray Cock
- Dry Branches Medium 01 (`dry_branches_medium_01`), by Rico Cilliers
- Exterior Aircon Unit (`exterior_aircon_unit`), by Monsta3D
- Fancy Picture Frame 01 (`fancy_picture_frame_01`), by Rico Cilliers, Rob Tuytel
- Fancy Picture Frame 02 (`fancy_picture_frame_02`), by Rico Cilliers, Rob Tuytel
- Fishermans Hat (`fishermans_hat`), by PierreB3D
- Food Apple 01 (`food_apple_01`), by Oliver Harries
- Gallinera Chair (`gallinera_chair`), by Ulan Cabanilla
- Garden chair and table, from Outdoor Table Chair Set 01 (`outdoor_table_chair_set_01`), by James Ray Cock
- Garden Hose Wall Mounted 01 (`garden_hose_wall_mounted_01`), by Kuutti Siitonen
- Gothic Bed 01 (`GothicBed_01`), by Kirill Sannikov
- Gothic Cabinet 01 (`GothicCabinet_01`), by Kirill Sannikov
- Gothic Coffee Table (`gothic_coffee_table`), by Ulan Cabanilla
- Gothic Commode 01 (`GothicCommode_01`), by Kirill Sannikov
- Gothic Statue (`gothic_statue`), by Benny Weimer
- Green Chair 01 (`GreenChair_01`), by Kirill Sannikov
- Hand Truck (`hand_truck`), by Mutanzom3D
- Hanging Industrial Lamp (`hanging_industrial_lamp`), by Kuutti Siitonen
- Hanging Picture Frame 02 (`hanging_picture_frame_02`), by James Ray Cock
- Hanging Picture Frame 03 (`hanging_picture_frame_03`), by James Ray Cock
- Horse Head (`horse_head`), by Tina
- Horse Statue 01 (`horse_statue_01`), by Rico Cilliers
- Industrial Wall Lamp (`industrial_wall_lamp`), by Kuutti Siitonen
- Jug 01 (`jug_01`), by Kuutti Siitonen
- Kite Shield (`kite_shield`), by Ulan Cabanilla
- Lantern 01 (`Lantern_01`), by Rajil Jose Macatangay
- Lantern Chandelier 01 (`lantern_chandelier_01`), by Kirill Sannikov
- Large Iron Gate (`large_iron_gate`), by Josh Dean
- Lemon (`lemon`), by Kuutti Siitonen
- Lifebuoy (`lifebuoy`), by Hank Kaamura
- Lion Head (`lion_head`), by Tina
- Magnifying Glass 01 (`magnifying_glass_01`), by Nazar Borodavka
- Mantel Clock 01 (`mantel_clock_01`), by Rico Cilliers, Yann Kervran
- Marble Bust 01 (`marble_bust_01`), by Rico Cilliers
- Metal Jerrycan (`metal_jerrycan`), by Sean Buckley
- Metal Jug (`metal_jug`), by Anzor Lezhava
- Metal Stool 01 (`metal_stool_01`), by Ulan Cabanilla
- Metal Toolbox (`metal_toolbox`), by Mateusz Sadek
- Metal Trash Can (`metal_trash_can`), by GurJas Studios
- Mid Century Lounge Chair (`mid_century_lounge_chair`), by Kuutti Siitonen
- Modern Arm Chair 01 (`modern_arm_chair_01`), by Vibrant Nordic
- Modern Ceiling Lamp 01 (`modern_ceiling_lamp_01`), by James Ray Cock
- Modern Coffee Table 01 (`modern_coffee_table_01`), by Amin
- Modern Wooden Cabinet (`modern_wooden_cabinet`), by Patrik Pangerl
- Mousetrap (`mousetrap`), by GreenPixel
- Old Bed Frame (`old_bed_frame`), by Luca B
- Old Tyre (`old_tyre`), by MP
- Ornate Mirror 01 (`ornate_mirror_01`), by James Ray Cock
- Ottoman 01 (`Ottoman_01`), by Caspian Fortune
- Painted Wooden Bench (`painted_wooden_bench`), by Kirill Sannikov
- Painted Wooden Cabinet (`painted_wooden_cabinet`), by Kirill Sannikov
- Painted Wooden Chair 01 (`painted_wooden_chair_01`), by Kuutti Siitonen
- Painted Wooden Chair 02 (`painted_wooden_chair_02`), by Kirill Sannikov
- Painted Wooden Sofa (`painted_wooden_sofa`), by Kirill Sannikov
- Pears Asian 01 (`food_pears_asian_01`), by Amal Kumar
- Planter Box 01 (`planter_box_01`), by James Ray Cock
- Planter Pot Clay (`planter_pot_clay`), by Amal Kumar
- Pocket Watch (`pocket_watch`), by PierreB3D
- Pot Enamel 01 (`pot_enamel_01`), by Kuutti Siitonen
- Rock Moss Set 01 (`rock_moss_set_01`), by Kless Gyzen
- Rockingchair 01 (`Rockingchair_01`), by Jorge Camacho
- Round Spectacles (`round_spectacles`), by Sean Buckley
- Round Wooden Table 02 (`round_wooden_table_02`), by Ulan Cabanilla
- Rubber Boots (`rubber_boots`), by L
- Rusted Spade 01 (`rusted_spade_01`), by Blemonade
- Security Camera 01 (`security_camera_01`), by Alexander Otterbeck, Yann Kervran
- Side Table 01 (`side_table_01`), by James Ray Cock
- Side Table Tall 01 (`side_table_tall_01`), by James Ray Cock
- Small Wooden Table 01 (`small_wooden_table_01`), by Ulan Cabanilla
- Sofa 02 (`sofa_02`), by Kirill Sannikov
- Sofa 03 (`sofa_03`), by Fran Calvente
- Spinning Wheel 01 (`spinning_wheel_01`), by Sofia Pahaoja
- Standing Picture Frame 01 (`standing_picture_frame_01`), by James Ray Cock
- Standing Picture Frame 02 (`standing_picture_frame_02`), by James Ray Cock
- Steel Frame Shelves 01 (`steel_frame_shelves_01`), by James Ray Cock
- Stone Fire Pit (`stone_fire_pit`), by Sebastian Platen
- Street Lamp 01 and 02 (`street_lamp_01`, `street_lamp_02`), by Josh Dean
- Tea Set 01 (`tea_set_01`), by James Ray Cock, Jurita Burger, Rico Cilliers
- Television 02 (`television_02`), by Benny Weimer
- Throw Pillows 01 (`throw_pillows_01`), by Serhii Khromov
- Treasure Chest (`treasure_chest`), by Rico Cilliers
- Tree Stump 01 and 02 (`tree_stump_01`, `tree_stump_02`), by Rob Tuytel
- Vintage Day Bed (`vintage_day_bed`), by Aron Łyczek
- Vintage Electric Kettle (`vintage_electric_kettle`), by SV Garip
- Vintage Grandfather Clock 01 (`vintage_grandfather_clock_01`), by James Ray Cock, Yann Kervran
- Vintage Oil Lamp (`vintage_oil_lamp`), by Monsta3D
- Vintage Suitcase (`vintage_suitcase`), by Maximilian Schuster
- Wall Clock (`wall_clock`), by PierreB3D
- Watering Can Metal 01 (`watering_can_metal_01`), by Charles Nderitu
- Wheelchair 01 (`wheelchair_01`), by Garreth Dean
- Wicker Basket 01 (`wicker_basket_01`), by Kuutti Siitonen
- Wicker Basket 02 (`wicker_basket_02`), by Kuutti Siitonen
- Wine Barrel 01 (`wine_barrel_01`), by James Ray Cock
- Wooden Bowl 01 (`wooden_bowl_01`), by Oliver Harries
- Wooden Bowl 02 (`wooden_bowl_02`), by Kuutti Siitonen
- Wooden Bucket 01 (`wooden_bucket_01`), by James Ray Cock
- Wooden Candlestick (`wooden_candlestick`), by Josh Dean
- Wooden Chair 01 (`WoodenChair_01`), by Jake Mobley
- Wooden Crate 01 (`wooden_crate_01`), by James Ray Cock
- Wooden Cutting Board (`wooden_cutting_board`), by Kuutti Siitonen
- Wooden Ladder (`wooden_ladder`), by Miroslav Turura
- Wooden Spoon (`wooden_spoon`), by Ronnie Barter
- Wooden Stool 01 (`wooden_stool_01`), by Kuutti Siitonen
- Wooden Table 01 (`WoodenTable_01`), by Ethan Place
- Wooden Table 02 (`wooden_table_02`), by Serhii Khromov
- Wooden Table 03 (`WoodenTable_03`), by Gabriel Radić

Real plants: [Poly Haven](https://polyhaven.com), CC0 (public domain). With thanks to the people who made them:

- Anthurium Botany 01 (`anthurium_botany_01`), by Rob Tuytel and Rico Cilliers
- Calathea Orbifolia 01 (`calathea_orbifolia_01`), by Rob Tuytel and Rico Cilliers
- Celandine 01 (`celandine_01`), by Rob Tuytel and Rico Cilliers
- Didelta Spinosa (`didelta_spinosa`), by Jenelle van Heerden
- Fern 02 (`fern_02`), by Rob Tuytel and Rico Cilliers
- Fir Tree 01 (`fir_tree_01`), by Rob Tuytel and Rico Cilliers
- Flower Gazania (`flower_gazania`), by James Ray Cock and Jenelle van Heerden
- Grass Medium 01 (`grass_medium_01`), by Rob Tuytel and Rico Cilliers
- Island Tree 01, 02 and 03 (`island_tree_01`, `island_tree_02`, `island_tree_03`), by Rob Tuytel and Rico Cilliers
- Jacaranda Tree (`jacaranda_tree`), by Rob Tuytel and Rico Cilliers
- Leipoldtia Schultzei (`leipoldtia_schultzei`), by Jenelle van Heerden
- Othonna Cerarioides (`othonna_cerarioides`), by James Ray Cock and Jenelle van Heerden
- Pachira Aquatica 01 (`pachira_aquatica_01`), by Rob Tuytel and Rico Cilliers
- Periwinkle Plant (`periwinkle_plant`), by Amal Kumar
- Pine Tree 01 (`pine_tree_01`), by Rob Tuytel and Rico Cilliers
- Potted Plant 01 and 02 (`potted_plant_01`, `potted_plant_02`), by Rico Cilliers
- Searsia Lucida (`searsia_lucida`), by James Ray Cock and Jenelle van Heerden
- Tree Small 02 (`tree_small_02`), by Rico Cilliers

Ivy leaves: Leaf Set 017 (`LeafSet017`) from [ambientCG](https://ambientcg.com), CC0 (public domain).

Three.js r128 (MIT licence) is included in `vendor/`.

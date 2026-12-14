# What's new in Leterlabs Studio

Every release, newest first. Entries below the Leterlabs fork entries are the upstream Maker Forge release history, kept as the record of the engine this studio inherits. The [README](README.md) describes the app as it is now, and the
[user manual](MANUAL.md) explains how to use it. Developer notes for each release are in [HANDOFF.md](HANDOFF.md).

## Unreleased — Leterlabs Studio (this fork)

Rebranded fork of Maker Forge 0.71.1, presented as **Leterlabs Studio by Dwirafa Studio**. The Maker Forge engine, project format and `makerforge.*` storage keys are kept compatible.

**New**
- **Nine letter styles** on Make → Sign: Solid, Front-lit channel, Halo, Face, Ledge frame, Neon, plus **Side-lit** (translucent returns, opaque cap with a lit border), **Double layer** (full base + inset top in two colours, glued) and **Trimless** (flush face, no ledge). Separate filaments for returns, caps and top layers; keyhole/screw mounts through back plates; LED strip length worked out.
- **Four more letter styles** on Make → Sign: **Printed back** (the back as its own printed part in its own filament, keyholes and wire holes through it), **Full 3D** (returns frame the letter; diffuser face cap and back cap both fit inside on 45° ledges), **Hollow back** (open back, printed standoffs) and **Thin-edge** (a thin acrylic face in a printed frame, edge-lit, with a plywood back cut from the files). A new **Back filament** setting follows the new back parts.
- **True-size SVG and DXF cut files** for every sign style, written from the model's own millimetre contours (`signInfo.cad`) on named layers (`FACE`, `WALLS`, `BACK`, `LEDGE`, `BASE`, `TOP`, `LETTERS`, `BOARD`, `FRAME`, `WALL`, `PLYBACK`), in the panel preview and in the export ZIP under `cad/letters*`. No traced screenshots, no fake G-code.
- **24 signage fonts** (OFL, built in as subsets): Monoton, Bungee Shade/Inline/Hairline/Outline, Audiowide, Russo One, Black Ops One, Staatliches, Squada One, Rubik Mono One, Zen Dots, Michroma, Archivo Black, Wallpoet, Faster One, Rammetto One, Shrikhand, Saira Stencil One, Teko, Passion One, Chakra Petch, Rajdhani and Rye.
- Letter-pipeline **design diagram** in [docs/leterlabs-architecture.svg](docs/leterlabs-architecture.svg) (source: `.html`), and the module notes in [docs/leterlabs-sign-module.md](docs/leterlabs-sign-module.md).

**Fixed**
- Nothing this time: the pinned solid-letter keyhole support note (~45 mm²) and the channel-ledge tracing were verified unchanged in behaviour, and the new styles are support-free apart from that known solid keyhole roof.

## 0.71.1

Safer on its website, next to Maker Forge Bench.

**New**
- On forge.retr0plus.se the browser now checks everything Maker Forge writes into its page (Trusted Types): HTML is cleaned of
  anything that could run, and only Maker Forge's own helper code may start. Nothing changes for you: the app's own pages,
  objects and tools all pass through unchanged. A copy opened from your computer works as before.

**Fixed**
- Nothing you would notice: this release makes the app safer to share a website with Maker Forge Bench, where the two keep
  their saved work side by side.
## 0.71.0

From the workshop: the fume extractor.

**New**
- **Fume extractor**, the maker's own solder fume extractor (*Sir Sucks-a-Lot*, Retr0Plus95/Solder-Fume-Extractor) as an object:
  - one or two 80 to 140 mm fans in a printed duct, a tray for the mesh and carbon pad behind the front grille;
  - an electronics bay with the display (1602 LCD or OLED), the speed knob and the switch on the front panel, the board on the rear
    cap, the power socket and vents beside it;
  - bars or honeycomb grilles, printed feet, and a name raised along the side;
  - shown put together, or as the four parts laid out to print, none needing support;
  - checks, what you'll need and how to put it together, also in the download.

**Fixed**
- Nothing this time.

## 0.70.0

From the workshop: the maker's own boxes.

**New**
- **Three quick starts from the workshop**, the maker's own project boxes as they made them, each credited to its project:
  - **RGB lamp controller**, the box for their ESP32 RGB lamp controller;
  - **Bench supply (left)** and **(right)**, the two halves of their four-channel bench supply's case, which bolt together.
  - They show under **From the workshop** and **Electronics**, and *psu* or *esp32* in Find finds them.

**Fixed**
- A big box whose box and lid each fit the bed, but not side by side, was called "bigger than the print bed". Now each goes on a
  plate of its own, as a box in parts does, and the download has a file for each plate.
- With a colour scheme, the outlines of a box's other plates (⊞) stayed teal; they take the scheme's colour like the bed.

## 0.69.1

A fix for the website's copy.

**Fixed**
- On the website, Start from's new Find box and its chips could show as blank white boxes on many rows after the update (the
  browser had kept the last release's styles). The page now notices old styles and fetches its own.

## 0.69.0

Colours, and finding things faster.

**New**
- **Colour schemes** (Settings → Look):
  - **Retr0+**: the website's deep violet, purple and gold, with its perfboard behind the model;
  - **Forest**, **Sunset**, **Rose**, **Ocean** and **Graphite**, each light and dark;
  - **your own colour** from a colour picker.
  - The 3D view's bed follows the colours.
- **Behind the model:** perfboard dots, a grid, a blueprint or plain, besides the soft light.
- **Start from:**
  - a **Find** box: type *lamp* or *box* and only what matches stays, and Enter opens it;
  - **chips** for each kind, with **From the workshop** for the maker's own projects;
  - **Recently** at the top;
  - **New** badges;
  - **small pictures**, three to a row.
- **The objects are grouped by what they are for**: Names and signs, From a picture, Gifts and décor, Electronics, Workshop and repair, and Hobbies and outdoors. "Functional" had grown to eight.
- The arrow nock's Shape page has its own icon.

**Fixed**
- Nothing this time.

## 0.68.0

The arrow nocks, remade on the owner's own design.

**New**
- **Arrow nocks follow the owner's own parametric nock** (their OpenSCAD design), in its own groups:
  - **shaft sizes** from 5 mm to 3/8 in, or your own;
  - **slip-over**, **tapered** (any angle) or **push-in**;
  - **crush ribs** or **glue grooves** for the fit;
  - a **throat** with a lead-in and snap;
  - a head that **tapers** to the ear tips, with **flats** either side of the slot and a rounded tip;
  - the cock-vane **ridge** at any angle;
  - **your initials and arrow numbers** along the side, engraved or raised;
  - printed **upright**, **tilted 45°** or **on its side**.
- Kept from 0.67: the fit test (now numbered 1 to 5 on the side) and the weight in grains.
- Projects saved with 0.67's nocks open with their settings carried over.

**Fixed**
- Nothing this time.

## 0.67.0

Arrow nocks.

**New**
- **Arrow nocks** (Functional, in the object list), made to your shafts and your bowstring:
  - pushed into a hollow carbon or aluminium shaft, slipped onto a wooden shaft's 11° taper, or sleeved over the shaft's end;
  - the shaft's sizes, the bowstring's serving, the snap on the string, the groove's depth and the head's length;
  - a ridge to line up with the cock feather;
  - up to 24 at a time, or a fit test of five sizes, numbered by bumps on their sides.
  - The panel gives each nock's weight in grains and checks the ears, the snap and the fit on the shaft.
  - They print standing up with no support.
- Maker Forge now takes in the owner's own projects as they are finished: the plan for the bench supply, the RGB lamp controller
  and the solder fume extractor is on the roadmap (0.68).

**Fixed**
- Nothing this time.

## 0.66.0

The bird house.

**New**
- **A bird house** (Functional, in the object list):
  - sized for its bird: blue tits to starlings, or an open front for robins and wrens;
  - the hole high enough that a cat can't reach in, with a guard round it, and no perch;
  - the front slides out for cleaning, with ridges inside so the fledglings can climb out;
  - the roof slopes down to the front, and the house hangs flat from one keyhole or two.
- **A camera in the loft:**
  - an ESP32-CAM looks down at the nest, and an AM312 motion sensor wakes it;
  - one or two 18650 cells with a charge board, or a USB-C socket, and a solar panel on the roof;
  - the switch and the charging port are on the side, so you can reach them with the house hung up;
  - the panel says how long a charge lasts.
  - **Download birdhouse-camera.ino:** it takes three photos onto the microSD card for each visit, then sleeps.
- The checks (the floor, the hole's height, what the camera sees), what you'll need and the steps. Every part prints without
  support.
- The flower lamp's and the bird house's **Print and put together** and **sketch** pages have their own icons on the side rail.

**Fixed**
- In the project box maker, **Copy the list**, **Copy the steps**, **Copy the wiring list** and **Copy the pins** (or the ESPHome starter) said nothing when the browser refused to copy (the page not in front, or copying not allowed). They now say so, and point to the download.

## 0.65.0

The flower lamp's power and servos.

**New**
- **Power the flower lamp your way:**
  - the board's own USB, as before;
  - a **USB-C socket** or a **DC jack** in the base's wall;
  - or a battery: **one or two 18650 cells**, **three AA cells** or a **LiPo cell**.
- **A battery's place in the base:**
  - it sits in a cradle on the floor, and a holder stands on its edge where the base is tall enough, so the base grows little;
  - a **push switch** goes in the wall;
  - an 18650 or LiPo charges through a **charge-and-boost board** with its USB-C port in the wall.
  - The panel says about how long a battery lasts, lit and waiting.
- **More servos:** a **DS3218** standard servo, and **your own servo**: type its sizes, and the bracket, the base and the crank follow.
- What you'll need, the steps and the picture of the lamp include the power parts. Every part still prints without support.

**Fixed**
- Nothing this time.

## 0.64.2

The bobble head, fixed and support-free.

**New**
- **Floating parts are caught.** The checks now say when a part, or a group of parts that touch, would print above the bed. The print check only looked at whether the whole print floated.
- **The bobble head prints without support on the head and body.** Under **Head extras**, the head is **shaped to print** underneath: a cone under the chin, a skirt under a cap's brim. The weight pocket's roof is pointed. The example needed about 1000 mm² of support; now only the spring's coils need any. **Round** keeps the perfectly round head, and older projects open as they were.

**Fixed**
- A picture on the bobble head's head (the example's face) printed in mid-air, where the head sits when the figure is put together, instead of on the head laid out beside the body. A picture now goes wherever the part it's on goes to print.
- The bobble head's post printed 11 mm above the bed, and its spring neck 0.9 mm.

## 0.64.1

Less support, and truer print checks.

**New**
- **The print check looks at what the files hold.** Once each colour has been joined into one solid (a moment after each change), the **Printability** check runs again on those solids, so it checks exactly what you'll print, and finishes sooner on models of many overlapping pieces (the flower lamp in a fifth of the time). The page says *Checked: each colour as one solid, as in the files*.
- **Raised pictures on a side print without support.** A picture standing out more than 0.8 mm from an upright face steps back in underneath, and a photo relief rises no more steeply than about 40° going up. From the front they look the same. The **Tea light** quick start needed about 100 mm² of support; it needs none now.
- **Pictures on the Start sidebar** for the mechanisms, the mechanical parts, the flower lamp, fix-it parts and signs, which showed only an emoji.

**Fixed**
- Raised words, icons or pictures on a project box's wall deeper than 0.8 mm needed support (64 mm² for a word raised 2 mm), though the panel said they didn't. They now step back in underneath at 45°.
- **Make it all fit** couldn't fix a board on a box's wall that reached down into the floor, and said nothing could. It now moves the board up the wall and makes the box taller if it must.
- A name curved the other way (**Curve the name** below 0°) began right of the middle and curled up and over, instead of bending evenly into a smile. A long curved name was also drawn coarser than it needed, and past about 30 letters at 120° it could not be built at all.

## 0.64.0

The blooming flower lamp.

**New**
- **Blooming flower lamp** (Functional): a tulip, rose or lotus of 5 to 14 petals that opens and lights up when you touch it, and closes when you touch it again. One servo moves every petal through links from a runner inside the bud, and the crank in the base goes past its dead centre at each end, so the flower **holds itself open or closed with the servo off**.
- **The lamp and its parts:** the view shows the lamp put together, with **Bloom** and **Open and close** to watch it move, or the parts laid out on your bed to print. Every part prints with no support; the petals stand on their hinge.
- **Checks over the whole travel:** petal on petal, petals on the head, the runner and the links inside the bud, the runner above the LEDs, the rod through the ring. It says how well it holds itself, too.
- **What you'll need**, the steps to put it together, the crank's travel angle by angle, and an **Arduino/ESP32 sketch** to download (touch to bloom and fade in, again to fade out and close; the servo off at rest). The export has the sketch and the steps.
- The parts library has two new travel calculators: an **over-centre crank** (the offset that puts its dead centres just inside the servo's 180°) and a petal's lever.

**Fixed**
- Nothing this time.

## 0.63.0

The mechanical parts library.

**New**
- **Mechanical parts** (Functional): 26 parts to build things from, each made from its settings and printing with no support. It covers servo mounts (SG90, MG90S, MG996R), a printed servo horn and a horn-to-rod link; standoffs and fastener samples; board trays (ESP32 DevKit, ESP32-CAM, Nano, Pro Mini), a USB-C panel, a cable strain relief and a vent panel; NeoPixel ring holders, a 5 mm LED bezel, an LED filament holder and a diffuser; pin, print-in-place and living hinges; a push rod, a four-bar and a crank and slider; a spur gear and a rack; a snap fit, a bushing, a bearing seat, a shaft coupler, a flexure spring and a fan mount.
- **Printer clearance** on every fit (0.2 mm to start), with a button to the fit test that finds yours.
- **About this part** under its settings: what you'll need with it, its connectors (where other parts attach), and for a linkage its travel, servo angle by angle. The four-bar says when its links would jam; the snap fit works out its strain; the gear gives the distance to the gear it meshes with.
- New shapes for the generators to build with: loft between outlines, sweep an outline along a path, and a thin shell from a curved surface (a petal), each closed and ready to print.
- A plan for Maker Forge Bench 2.0 to use the parts: `docs/bench-2.md`.

**Fixed**
- Nothing this time.

## 0.62.9

The bird house set, and a box that hangs on one screw.

**New**
- **One keyhole in the floor** (Mounting): the box hangs on a single screw, its floor against a wall or a ceiling. The screw's head is held in a closed pocket inside, so the box stays sealed, and it prints without support. Its place can be moved.
- **Make it all fit** now slides a part in the lid (a motion sensor, a switch) beside a board it would hang down onto, and only makes the box taller when there's no room.
- The **bird house recipes**, as the owner uses them: **Bird house battery** stands on the bird house's floor (no screw ears); **Bird house camera** has the motion sensor in its lid beside the camera (the sensor's wire then stays in the camera box) and hangs on one keyhole. Both have rounded edges.

**Fixed**
- A part in the lid (a motion sensor, a switch, a pot) was never checked against the boards under it: a motion sensor's 20 mm body could sit on the board's parts and nothing said so. The lid's parts are now checked and shown in the 3D view, as the walls' parts always were.
- A recipe with a smallest size moved its board out from under the camera holder it had just lined up over it.
- The mini motion sensor (AM312 / HC-SR505) was taken as 12 mm deep behind its hole; with its pins it is about 20 mm (12 × 25 mm overall).

## 0.62.8

A cover over plugs, for boxes outdoors.

**New**
- **Cover over it, for plugs** (Openings page, each wall opening): a printed hood that screws on over a port with its cable plugged in, like an outdoor socket's: a roof, two sides and a short front, open underneath so cables leave downwards and rain runs off. You can still plug in from the front. Openings on the same wall share one; its depth is a setting (30 mm takes a USB plug). It prints roof-down beside the box without support and is held by two M3 self-tapping screws into ribs inside the wall.

**Fixed**
- Nothing this time.

## 0.62.7

Plugs reach a board held in a cradle.

**Fixed**
- A board held by its edges in a cradle, with a USB or other port on the edge facing a wall opening, had the cradle's rim (1.2 mm above the board), a crush rib and a corner seat between the port and the opening: the plug stopped against them. This happened to the ESP32 DevKit when its ports were added, and to a small charger board with a micro-USB socket under it. The rim, rib and seat now open in front of every wall opening beside the board; the other sides still hold it.

## 0.62.6

Sturdier project files and tall pictures.

**Fixed**
- A circuit board, cookie cutter, lightbox or picture decal made from a very tall, thin picture (a hundred times taller than wide) could run the page out of memory, more so with a circuit board's hatched copper on. Each now works on at most 2 million points, so the page stays responsive.
- A project file with a setting far out of range for a circuit board, photo frame, lightbox, jigsaw, cookie cutter, outline trace, name plate, lithophane or shell could freeze the page. A circuit board's border of 100 000 mm with its hatch on used all the memory. Each of these 63 settings is now held to its slider's range when a project opens, as most others already were.

## 0.62.5

A fix found by the print check on the quick starts.

**Fixed**
- On a name keychain or double-sided tag whose name starts with a straight-sided letter (E, B, D, …), the keyring hole came within about 0.2 mm of that letter. On a double-sided tag that left a strip of plate between the hole and the name set into the back too thin to print; on the front the letter hung over the hole's edge. The hole now moves out just far enough to stay 1.5 nozzle widths clear of the letters on both faces (about 0.4 mm on the quick starts).

## 0.62.4

Cleaner colours on jigsaw puzzles.

**Fixed**
- A puzzle's picture could leave strips of colour thinner than the nozzle where a cut ran close to a colour's edge: the Jigsaw puzzle quick start had three, 0.19 to 0.35 mm wide, and a 300-piece puzzle eighteen. A slicer drops strips that thin and leaves a pit in the top. Each piece now gives such a strip to the colour beside it, so the quick starts have none.

## 0.62.3

Another fix found by trying random settings on every object.

**Fixed**
- A long name curved on a name plate, such as "Maximilian Johnson" at 10 mm letters curved 120°, didn't build at all ("that name is too long at this letter height"). It now builds, drawn on a slightly coarser grid.

## 0.62.2

A fix found by trying random settings on every object.

**Fixed**
- A picture raised low on the tea light's wall reached up to half a millimetre below the bed, because the wall leans out at its foot. The picture now stops at the bed.

## 0.62.1

A fix for Undo and Redo, found by trying random settings on every object and undoing each one.

**Fixed**
- Undo or Redo could make a picture disappear from the model: the example picture beside a name plate's name, and a project box's lid logo. A picture's image is now taken back from where it is kept, so Undo brings back exactly what was there.

## 0.62.0

A bug hunt, with a new tool that tries random settings on every object.

- **New boxes print without support.** Round holes in a new box's walls are now pointed, cut flat: 45° sides and a flat top 1 mm over the circle. That's a short bridge, so the hole needs no support, and a button's or gland's flange still covers it all round. The Project box quick start needed 25 mm² of support under its pilot light and button holes; now it needs none. Boxes you saved keep the holes they had.
- **Picking Round keeps your openings.** A round box gets a lid that twists onto a neck at the top of the wall, and an opening reaching that neck was left out. Now it is lowered to clear the neck when there's room under it, and the app says which ones moved. The default box's push button used to be left out; now it and the pilot light are lowered a little.

**Fixed**
- Picking Round for a project box left out any opening that reached the twist lid's neck (the default box's push button), instead of lowering it.
- The Project box quick start needed support under its round wall holes.

## 0.61.0

The engine, steps four and five: features that follow a shape, and curves that stay true at any size.

- **Wall styles on shaped boxes.** A band of another filament, and grooves or hexagons, now go all the way round a round, hexagonal or octagonal box. The pattern is evenly spaced, with no seam, and keeps clear of the openings, their labels and art. It stays off a hexagon's or octagon's corners and below a twist lid's neck. Each prints without support. Before, they were left out of every shape but a rectangle.
- **Big circles are smoother.** Every circle now has enough sides to stay within 0.025 mm of the true curve (a sixteenth of a nozzle), and never fewer than before. A 120 mm fan opening gets about 110 sides instead of 48, which strayed 0.13 mm from the circle. Small holes keep their sides, so the default objects are unchanged.

![A round box with a gold band and grooves, and a hexagonal one with hexagons and a red band](docs/images/box-shape-style.jpg)

**Fixed**
- A wall texture or band chosen for a round, hexagonal or octagonal box was left out.
- On an object about as tall as it is deep (the fuse holder), the height and depth labels in the 3D view were drawn on top of each other: the height's is now over the top of its line.
- While a slider was dragged, the print check and the joining could start on the rough preview; they now wait for the exact model.

## 0.60.0

The engine, step three: the model follows a slider as you drag it.

- **A rough preview while you drag.** On a name plate, sign, business card or jigsaw, the model used to change only after you let go of a slider; with a slow build it could lag a second behind. Now each step of the drag builds a rough model at half the detail at once: 9 to 26 updates during a 2.5-second drag, where there was at most one. The exact model is built a moment after you let go.
- A single change (typing a number, picking from a list) is built exactly, as before. Quick objects such as project boxes are always built exactly.
- **Before you print**, the print check, the weights and every download use the exact model. A download asked for mid-drag waits for it.
- An exact build that a newer change has made pointless now stops part way, so the model catches up sooner.

**Fixed**
- Dragging a slider on a slow object showed no change until you let go.

## 0.59.0

The engine, step two: a change redoes only what it changed.

- **Faster changes on lettered, traced and painted objects.** The slow steps (measuring and tracing a name's letters, a sign's outlines, a picture's colours, a relief's depth, a painted model's mesh) are now kept by what went into them. A change that doesn't touch them reuses them instead of working them out again. Moving a slider in Chromium:

  | Change | Before | Now |
  |---|---|---|
  | Name plate's thickness | 0.6–0.9 s | 0.4–0.5 s |
  | Sign's depth | 0.7–0.9 s | 0.5–0.65 s |
  | Relief's base | about 0.9 s | about 0.15 s |
  | The painted vase, rebuilt | about 1 s | about 0.2 s |

- Every object comes out exactly as before, to the last number. The first build of a new name, picture or model takes as long as it did.
- The store keeps to the device's memory (about 100 MB on a typical phone or laptop, more on a big computer) and forgets the oldest steps first.

**Fixed**
- Nothing users had reported: this release makes changes faster.

## 0.58.0

The engine, step one: every colour is one solid.

- **One solid per colour.** Objects are built from pieces that often overlap: a screw post reaching into a box's wall, letters standing in a plate, a cookie cutter's blade in its handle. A moment after each change, the app now joins each colour's pieces into one solid, on a second helper thread so the page never waits. The 3MF, OBJ and STL files hold that solid, with no faces left inside the plastic, and so do the files for each plate of a box made in parts and each keychain in a batch.
- **Exact weight.** The grams, metres and cost come from the joined solid, so an overlap is counted once. Before, they read high: about 6% on a cookie cutter, 3% on plastic canvas and a frame for a photo, under 1% on a project box.
- **Before you print** says how many pieces were joined. The zip's `README.txt` says each colour is one solid, or why the pieces weren't joined.
- The joining uses the cutting tool (0.6 MB, downloaded once in the background and checked before it runs). Without it (offline, or a website that blocks it), the files are made as before and slicers join the pieces as they load.
- Pieces that touch nothing (a jigsaw's pieces, a lid beside its box) are left as they are, so joining a puzzle or a business card takes a moment, not minutes.

**Fixed**
- Weights, filament lengths and costs counted overlapping pieces twice, so they read up to 6% high.
- The README's version badge said 0.53.1.

## 0.57.1

An inline fuse holder you print, with nothing to buy.

- **Inline fuse holder** (under Fix-it parts): a body and a cap that screw together over a 5 × 20 mm or 6.3 × 32 mm fuse, or a size you type. The contacts are the wires' own bare ends, wound into a flat coil and tinned at the bottom of each part: no clips, springs or screws.
- The cap stops on the body's neck with each coil pressed 0.2 mm, so the fuse is held firmly and can't be crushed, and a coil can't pull out through its hole. The fuse stands 6 mm out of the body, so it is easy to take out.
- Set the wire's thickness, how thick the coils are, fluted or hexagonal, and the outside size. Both parts print standing, without support: the thread's flanks are at about 42°.

![The fuse holder's body (left) and cap](docs/images/fit-fuse.jpg)

**Fixed**
- Nothing users had reported: this release adds the fuse holder.

## 0.57.0

Project boxes in new shapes: round with a lid that twists on, hexagonal, octagonal, a sloped console, a clamshell.

- **Box shapes** (under the box's size): **Round** (as wide as it is deep, with a **twist-on lid** that screws onto a neck; or oval), **Hexagon**, **Octagon**, **Sloped top** (a console: set the front's height, the lid lies on the slope) and **Clamshell** (two halves on a lip, screwed from under the floor or pressed together).
- Every opening and label is cut square to its own face: round holes stay round on a curved wall, labels follow it, and a sloped lid's holes, screws and countersinks are square to the lid.
- Each shape prints without support: the twist lid's thread has 42° flanks, the sloped lid prints face down, a clamshell's halves print open side up.
- The plan of the inside draws the shape; openings that can't be on it (across a hexagon's point, up by the twist lid's neck) are left out with a word; what only a rectangular box has yet (levels, dividers, wall textures and a few more) is listed.
- The walls, top and lid are made as true solids by the cutting tool (0.6 MB, downloaded once, as for engraved art), and a box that did not change is not cut again.

![Round with a twist-on lid, a hexagon, an octagon, a sloped console and a clamshell](docs/images/box-shapes.jpg)

**Fixed**
- Nothing users had reported: this release adds the shapes. (A rectangular box is built exactly as in 0.56.0.)

## 0.56.0

Project boxes: battery life, boxes for outdoors, nut pockets, printed plungers and windows, templates for a bought box, and boards from EasyEDA and Eagle.

- **Battery life:** how long the batteries run what is in the box (and what it powers outside), always on or waking now and then, with what uses most of it. The bird house battery box: about a month on the 126090.

![The Battery life page](docs/images/box-battery.jpg)

- **Nut pockets:** the lid's screws go into M2–M4 nuts slid into pockets in the corner posts: no soldering iron.
- **Print the gasket in TPU:** a ring for the lid's groove, so there is no cord to buy.
- **Outdoors** (its own page): round holes that seal, a rain hood over any wall opening, a breather vent against condensation, and a solar panel's place and cable hole on the lid.

![A box for outdoors with a rain hood over its motion sensor](docs/images/box-outdoors.jpg)

- **Mounts:** a 1/4-inch tripod nut, or magnets, under the floor.
- **Scales round knobs:** ticks, 0 to 10, or MIN to MAX, cut round a pot, an encoder or a rotary switch.
- **Printed plungers and light pipes** for buttons and LEDs on a board behind a wall or the lid, **clear windows** over LEDs and screens (in a clear filament), and **a flexing button** in the lid.
- **Templates and drawings:** each face at true size with its openings, to print and tape on a bought box and drill, and as a DXF for CAD or a laser cutter.
- **Boards from EasyEDA and Eagle** as well as KiCad, **a board measured from a photo** (click its corners, holes and ports), and **your own parts**: boards you import or measure, kept in your browser for every project.
- **A firmware starter:** an ESPHome file (or Arduino pins) made from the wiring plan, in the download.
- **A QR code on anything:** the Art tab's **A QR code** puts a code (a link, text or a WiFi login) on any object, in two filaments: name plates, signs, box lids, keychains.

![A name keychain with a QR code](docs/images/qr-art.jpg)

- **Fix what it can** (Export → Printability): one button that runs what the object can fix by itself: a project box's Make it all fit, an imported model's repair, and the turn that needs the least support.
- **Calibration in one place, per material:** every test print (the box card, the moving parts' fit test, the phone case rim, the lithophane strip) is on the printer's Fits page, and what you pick is kept for the material you printed it in: PETG and TPU fit differently from PLA. The moving parts' gap is kept with the printer too, so new mechanisms and fix-it parts start with it.

**Fixed**
- Arrange put boards in cradles and batteries in strap trays 3 mm apart, so their rims overlapped; each now leaves room for its rim.
- An opening on a side with screw ears had to keep clear of the whole ear up to its fins' old height; it now keeps clear of the ear's plate and its two fins as they are. When a board's own port still lands on an ear, Make it all fit slides the board along the wall, or moves to four ears near the corners.
- Make it all fit could move a board's own port opening along the wall, away from the port it was for: it now leaves it in front of the port and moves the board, or the ears, instead.
- An imported board's USB-C connector named TYPE-C, and tactile buttons named SW-TH, TS or KEY-6X6, were not recognised: they become a port and panel buttons now (KiCad as well).

## 0.55.0

Project boxes: boards on the walls and the lid, wiring, your own boards from KiCad, heat, recipes and style.

- **Boards on a wall or under the lid:** any board with screw holes can stand on standoffs from a wall or hang under the lid, its parts facing in, or out through a window (cut for you, or holes for a KiCad board's LEDs, buttons and knobs). The wall's standoffs are teardrops, so nothing needs support.
- **Wiring:** say what connects to what; each wire is drawn in the plan through the levels' cable passes, with a length to cut, and the download has wiring.txt.

![The plan with wires between a barrel jack, a buck converter, an Uno, a relay and a Pi on the back wall](docs/images/box-wiring.jpg)

- **Import a board from KiCad:** a .kicad_pcb file becomes a board, with its outline, mounting holes, edge connectors as ports, and its LEDs, buttons and knobs.
- **The parts' real shapes:** common boards show their sockets, headers, relays and heatsinks, and the checks use them.
- **Heat and air:** how warm the parts run, what the box can shed, and the vents or fan it needs, added in one click.
- **Recipes:** a weather station, an ESP32 sensor box, a bench power supply, an LED strip controller, a Raspberry Pi server or a guitar pedal, in one click.
- **Style:** a chamfered or rounded lid edge, grooved or hexagon walls, and a band of another colour.
- **The plan:** drag openings too, distances to the walls and neighbours, snapping (Alt to drag freely), and Tab between parts.
- **Calibrate once, every box fits:** the calibration card has every way a box holds a part in three sizes (crush ribs, snap clips, the rim, snap pins, heat-insert holes, screw standoffs, strap loops). Pick the one that fitted best on each row, and your printer remembers it: every box after uses your sizes. The small test box can keep its lid gap and openings' clearance for every new box, and all the fits are numbers on the Colours tab.

![The calibration card: cradles with ribs, clips and the rim alone, strap loops, snap pins, insert holes and screw standoffs, each in three sizes](docs/images/box-calibration.jpg)

- **A bird house camera, in two recipes:** a battery box (an 8000 mAh 126090 LiPo on strap loops, a TP4056 charger with USB-C through the wall, an MT3608 boost, a small dome motion sensor) and a camera box (an ESP32-CAM in snap clips), both with a gasket and screw ears.

![The bird house battery box: the LiPo on strap loops, the charger and the boost converter in cradles, the motion sensor's hole in front](docs/images/box-birdhouse.jpg)

- **A camera holder in the lid:** the lens hole and a frame inside that holds an OV2640 camera with its lens through the lid, printed without support.
- **What sticks out behind the wall:** switches, jacks, sockets, pilot lights, pots and motion sensors show their body inside the box, the box says when one meets a board, and Make it all fit moves the wall out.
- **Make it all fit** also lowers an opening that reaches behind the lid's lip, or makes the box taller when it cannot go lower.
- **Round holes, pointed and cut flat:** a third choice for round holes in the walls: 45° sides and a flat top just 1 mm over the circle, so they print without support and a cable gland's flange or a sensor's lip still seals all round. The bird house boxes use it.
- **The 126090 LiPo** (8000 mAh) is in the batteries.

**Fixed**
- A saved project, opened again, lost a module's strap loops, a level's brackets on the front and back walls, and the link between the main board and its port openings (so they no longer followed it, and Arrange made them again); modules more than 150 mm from the middle came back nearer.
- A fan in a wall only counted for cooling when the parts gave off over 15 W.
- The version in the header said v0.53.1 in 0.54.0: it now always shows the version you have.
- The little fins under screw ears ended in a knife-edge where they met the wall: the print check counted it as walls thinner than the nozzle, and a slicer could leave it out. They now end in a small step.
- A board in a cradle put close to a wall for its ports left a sliver of its rim standing between the board and the wall, and on a thin wall the rim reached through to the outside. The rim now stops at the wall.
- The print check saw thin walls where two parts of one piece overlapped (a board's rim on a battery tray's, for one), as if the overlap were a gap. It now reads them the way slicers do.
- The bench power supply recipe put its inlet, switch and sockets right in front of the power supply: their bodies had no room behind the front wall. The box is now deep enough.
- A label too long for its place next to an opening was simply left out: it now goes above the opening, and is only dropped when there is no room there either (Label every opening and the recipes).

## 0.54.0

Project boxes: room for what you add, a plan of the inside, a parts catalogue with pictures, assembly steps, and a lot less fiddling.

- **The box grows sensibly:** a part or an opening that doesn't fit makes the box bigger on the side it needs, by just enough, and everything already in it stays put. Or choose **Stays this size**.
- **New parts go where there is room:** on the floor or a level, either way round, clear of the other parts, posts, dividers and cable channels.
- **Shrink to fit what's in it**, **Inside sizes**, and **Make it all fit** for every problem at once, listed at the top.
- **Board mounts lists every part**, with its size, its floor, how much room is taken and its own problems. **Duplicate**, **Centre it**, and **Remove this board**.
- **Port openings follow their board** when it moves, turns or is arranged, with their labels; another board swaps them for its own.
- A full wall makes room for one more opening; levels stay in height order with their parts; a new level goes over the parts under it; a new divider splits the biggest room; a turned part slides back inside.
- **Plan of the inside:** the box from above, to scale, floor by floor: every part with its name, holes and ports, the posts, dividers, channels and openings. Click a part to pick it, drag it, or nudge it with the arrow keys (R turns it, D copies it, Delete takes it out).
- **Browse the parts and the openings, with pictures:** every board, module and battery drawn at one scale with its holes and ports, every opening as the hole it cuts; search, then add straight from the window.
- **Names over the parts in the 3D view**, and the part you pick shown in amber.
- **How to put it together:** numbered steps from your box, on the page and as how-to-assemble.txt in the download. What you'll need now lists the openings' parts too, and copies as CSV for a spreadsheet.
- **Strap loops:** a battery's strap can run through loops on the floor instead of slots, so the floor stays closed.

![The plan of the inside: a Uno with its holes and ports, a relay, a buck converter and a battery, the corner posts, a divider and the openings in the walls](docs/images/box-plan.jpg)

- **Level brackets on the front and back walls**, and Arrange moves a post you put out from under a board.

**Fixed**
- Adding a module could more than double the box's width (a relay made a 100 mm Uno box 218 mm wide), and could land on a corner screw post.
- Moving or turning a board out of the box grew it on both sides by twice what it needed.
- A third level in a shallow box was listed but never built, without a word.
- With levels typed out of height order, "Level 1" on the Inside page and "On: Level 1" under Board mounts were different shelves.
- Removing a level left the main board and dividers on it pointing at the wrong level.
- Two dividers added in a row landed in the same place.
- Arrange it for me threw away the labels on the board's port openings.
- Pressing Add this board's ports after the board moved left the old openings behind, and picking another board kept the old board's port holes.
- A duplicated port opening was taken away by the next Arrange.
- A new opening on a full wall was pushed onto another one and left out.
- A board couldn't be put more than 120 mm from the middle (150 for a module), in boxes up to 300 mm wide.
- A box made smaller than its board had no one-click way back.
- When the box grew to make room, the corner posts, a level's posts and the cable channels (which move out with the walls) were looked for where they had been, so a new part could land on one.
- A new part could go on a board that was sticking out of the box, or be dropped in the middle when dividers left every room too small one way.
- A level's posts or the corner posts that only fit the bigger box could appear under the part the box grew for.
- A copied opening put on a busy wall could push the openings after it out.
- An opening that could not fit even in a bigger box still made the box bigger (and wider and taller), and was left off the end of the wall.
- A new opening on a crowded floor or lid only looked for room sideways, never front to back.

## 0.53.1

**Fixed**
- The note under a board in a cradle still said it was a loose fit held by a dab of glue, under the new grip choices; it now says how it sits, and a board on snap pins says so too.

## 0.53.0

Project boxes: boards held without glue or screws.

- **Snug fit:** a board's cradle now has small ribs inside that press lightly on its edges, so it pushes in and stays. No glue.
- **Snap clips:** or a springy clip on each long side that clicks over the board.
- **Snap pins:** a board with holes can sit on printed split pins instead of screws.

![An ESP32 in a cradle with ribs, a relay held by snap clips, and a Raspberry Pi on snap pins](docs/images/grips.jpg)

**Fixed**
- A board in a cradle was a loose drop-in fit that needed glue to stay put.

## 0.52.0

Project boxes: drag things into place in the 3D view.

- **✋ Move things with the mouse:** drag a board (on any floor), a word, icon or picture on a wall, or a post you put, straight in the 3D view. Drag anywhere else to turn the view; Undo puts it back.

## 0.51.0

Project boxes: a gasket groove, and a battery you change from outside.

- **Gasket groove:** a screwed or magnet lid can have a groove for a silicone or EPDM cord over the walls, for a dust- and splash-proof box.
- **A battery under a door:** a battery can sit over an opening in the floor, on a door that screws on from underneath, so it's changed without opening the box.

![The floor from underneath: the recess and opening for a battery door, and the door beside it](docs/images/battery-door.jpg)

## 0.50.0

Project boxes: a hinged lid.

- **Hinged at the back:** a press-fit lid can turn on knuckles along the back, with a length of 1.75 mm filament as the pin. Everything prints without support, and What you'll need lists the pin. Add snap catches or a finger pull to keep it shut and lift it.

![A box with a blue lid on a hinge at the back: three knuckles on the box and two on the lid, on a filament pin](docs/images/hinge.jpg)

## 0.49.0

Project boxes: Arrange it for me works with rooms, and dividers can stand on a level.

- **Arranging in rooms:** with dividers in the box, every board is put inside a room, never across a divider, the main board in the room by the walls its ports face. The smallest box moves its dividers with it.
- **Dividers on a level:** a divider can stand on level 1, 2 or 3, in a groove printed on the level, as well as on the floor.

![A box arranged into three rooms: a buck converter and a relay in one, the ESP32 in the middle, a small converter and a LiPo in the third](docs/images/rooms.jpg)

**Fixed**
- **Arrange it for me** ignored the dividers, so it could put a board right across one.

## 0.48.0

Project boxes: a parts list, a floor to screw things to, names on the floor, and printed extras.

- **What you'll need:** the screws (with their lengths), heat inserts, magnets, rubber feet, straps, fans and boards your box takes, in one list you can copy.
- **Mounting holes in the floor:** a grid of 3.2 mm holes wherever nothing else is, for whatever you add later.
- **Board names on the floor:** each board's name engraved beside it, so they go back in the right place.
- **Printed extras:** snap-in covers for the cable channels, spacers of any height, and zip-tie mounts that screw down.
- **Snap catches** for a press-fit lid: bumps on its lip click into grooves in the walls.
- **A finger pull** to lift a press-fit or magnet lid, and **your own battery size** for a pack that isn't in the list.
- A hint when a warm part (a power supply, a converter, a Raspberry Pi) is in a box without a vent or a fan.

![A project box with a grid of mounting holes in the floor, ARDUINO UNO and BUCK engraved beside the boards, a finger pull in the front wall, a cable channel with its cover, spacers and zip-tie mounts](docs/images/box-extras.jpg)

**Fixed**
- The battery's note on the Make tab still described the four corner fences from before 0.46.

## 0.47.0

Project boxes: art, words and icons on any face, engraved, inlaid or raised.

- **Art, words and icons on the box:** a name, a word, any of the 54 icons or the Art tab's picture on the lid, the floor, the front, the back or a side. Each one can be engraved, inlaid flush in another filament, or raised on a wall, at the size and place you choose, upright or turned, in any of the app's fonts.
- **Label every opening:** one click names each opening (USB-C, HDMI, DC IN, ON/OFF, PUSH, LED…), engraved under it.

![A project box with WEATHER inlaid in orange on the front, a sun icon, engraved USB-C and PUSH labels, a raised Wi-Fi icon on the side, and a cloud and Station 1 inlaid in the lid](docs/images/box-art.jpg)

## 0.46.0

Project boxes: screw mounts you can move, so the bottom floor is free, and neater holders for boards and batteries.

- **Levels held your way:** posts in the corners, **screw brackets on the side walls** (nothing on the floor under them), **posts where you put them** (two to six, in the gaps between your boards), or ledges.
- **Short lid posts:** only the top of each corner screw post, over a 45° cone, so boards can go right into the corners.
- **Neater holders:** a board's cradle and a battery's strap tray are one low rim with rounded corners now, with finger gaps (and gaps for the strap), instead of four separate L-shaped corners.
- A board under a post or a bracket is named, and **Arrange it for me** keeps boards clear of them.

![A box with a Raspberry Pi in a cradle, a LiPo and two 18650 cells in strap trays, short lid posts and the screw brackets for a level on the side walls](docs/images/mounts.jpg)

**Fixed**
- With two levels on posts, the upper level's posts ran through the lower level, so it couldn't go in. They now stand on the lower level.
- A board on the floor could sit where a level's post stands without a warning, and **Arrange it for me** could put one there.

## 0.45.0

Project boxes: every floor for mounting, batteries of all sizes, rooms, and cables between the floors.

- **Floors 2 and 3:** the main board can go on a level too. Each level can have a grid of 3.2 mm mounting holes (every 10, 15 or 20 mm, wherever nothing else is), zip-tie anchors, and its own cable pass to the floor above: a slot at the back, front or a side, or a hole in each corner, small or large.
- **Batteries:** 38 now, from tiny LiPo pouches to wide 5000 and 8000 mAh ones, RC packs (2S 1300 to 4S 5000), 18650 holders for 1 to 4 cells, 21700, 26650, AA, AAA, C, D, coin cells and lead-acid. Each lies in a **strap tray**: corner fences and slots for a hook-and-loop strap (or zip ties), on the floor or on a level.
- **Cable channels up the walls:** C-shaped ducts on the inside of a wall from the floor to the top, the levels notched round them.
- **Rooms:** two, three in a row or four in a cross in one go; dividers that cross slot into each other; a choice of cable notch (small, large, one at each end, or none).

![The box with a battery tray, two cable channels and a divider; level 1 with mounting holes, zip-tie anchors and cradles](docs/images/floors.jpg)

**Fixed**
- A board on a level next to a wall had its cradle hanging over the level's edge, which needed support; the wall holds it there now.
- **Arrange it for me** with a sliding lid could put a board's ports above the front wall, so their openings were left out; the box is now tall enough under the lid.

## 0.44.0

Click to colour: fix or colour a model from its photo by clicking on the parts.

- **✨ Click to colour** on the Paint tab's photo card: click a part of the photo (the shirt, the hair, a boot) and an AI (Segment Anything, 14 MB, downloaded once, running on your computer) outlines it. Click more of it to add, or leave a bit out; then **Paint it** in a filament and that part of the model takes it.
- **Right through** paints the back of that part as well, as seen from straight behind: a shirt from a front photo, front and back.
- Each outline is a step on the Paint list, kept with the project (it opens offline), and it follows the photo when the photo is lined up again.

![Two clicks on the shirt in the photo, and the shirt painted on the model](docs/images/click-colour.jpg)

**Fixed**
- No bug fixes in this release: the new tool was tested on the photo test's figure with the real AI, in Node and in Chromium.

## 0.43.0

Move freely while you paint, a multicolour icon maker, and project boxes filled in from a description, with optional AI help.

- **Moving while you paint:** no more switching to Turn view. Drag beside the model to turn it, right-drag or hold **Space** to turn it anywhere, drag with the middle button to slide it. On a touch screen one finger beside the model turns it, two fingers zoom and slide, and the new **✋ Move** button in the view frees it until pressed again.
- **Make an icon** on the Art tab: up to four of 54 simple icons on a badge (circle, rounded square, hexagon, shield or none), each in its own filament, with an optional ring and a word underneath. Ready-made ideas, a searchable grid, and a gap that keeps a small icon on a big one readable. On a project box it is inlaid into the lid.
- **Describe your project** on a project box's Make tab: type what goes in it and the boards are arranged in the smallest box that fits your bed, the box grows for its openings, and each opening goes on a sensible face. Five ready-made descriptions to start from.
- **AI help (optional)** in Settings: your own Claude API key, or a free model on your computer with Ollama. **Plan it with AI** also picks faces, levels and a lid icon; **Design it with AI** makes an icon from a description. The AI answers only with names from the app's lists, and everything is checked before use. Only the words you type are sent.

![The icon maker: a fan with a snowflake on a hexagon badge, inlaid into a project box's lid](docs/images/icon-maker.jpg)

**Fixed**
- A brush stroke started straight after turning the view slid under the brush while the view glided to a stop; the view now stops the moment you start painting.
- Two fingers on a touch screen painted a dab before zooming; a stroke just begun is now taken back when the second finger lands.
- **Arrange it for me** could make a long, thin box (65 × 152 mm) to save a little floor; it now prefers squarer boxes.

## 0.42.0

Project boxes: **Arrange it for me**.

- **Arrange it for me (smallest box)** in **Board mounts** packs every board and module on its floor (or its level), 3 mm apart, each turned whichever way packs best, and makes the box as small as that allows while still fitting your printer's bed. The main board goes against the walls its ports face, and its port openings move with it. The height follows the tallest part.
- **Arrange in this box** does the same without changing the box's size, or says it is too small and suggests the first button.
- Boards stay clear of the corner screw posts. Undo puts everything back.

![Five boards on top of each other, then arranged in a 130 × 101 mm box with the Arduino's ports against the left wall](docs/images/arrange.jpg)

**Fixed**
- No bug fixes in this release: 60 random sets of boards were arranged and built with nothing overlapping, on a post or outside the box.

## 0.41.0

Project boxes that print without support.

- **Pointed tops by themselves:** a port opening in a wall whose top would be a bridge longer than your printer's bridge limit (a USB-A port, an Ethernet socket) gets a 45° pointed top. Each opening's top is **Auto**, **Flat** or **Pointed**; openings in saved projects keep theirs.
- **Fan grilles of slots:** upright slots with pointed tops inside the fan's circle, now the default. Rings and honeycomb are still there.
- **Honeycomb in a wall** uses flat-topped cells: each top is a short bridge instead of a shallow roof.
- **Vent slots in a wall** have pointed tops.

![A 60 mm fan grille in a wall: rings need 317 mm² of support, slots need none](docs/images/fan-grilles.jpg)

**Fixed**
- The PSU box quick start needed about 630 mm² of support (its fan grille, vents, inlet and switches); it now needs about 184 mm². What's left is under the IEC inlet, the rocker switch and the meter, whose flat tops stay hidden by their bezels.
- A USB-A port, a fan grille or a honeycomb vent in a wall needed support; they print without now. The power bank box quick start went from 73 to 47 mm².
- A fan's screw holes in a wall needed a little support; they are teardrops now (hidden by the fan).
## 0.40.0

Project boxes: the inside. Levels, dividers, a fan inside, and your parts shown in place.

- **Your parts shown inside, see-through** (not printed): each board, the room its parts take and its ports. The box now warns when parts reach the lid or a level above, and names a board's port with no opening in front of it.
- **Levels** (a second floor, up to three): a shelf at the height you choose, printed flat as its own plate. It stands on four posts it screws to, or rests on ledges along the side walls. A slot for cables and air slots are options. Extra boards and modules can go **on a level**, their standoffs or cradles on its plate.
- **Dividers** (up to four): plates that slide into grooves on the walls and floor, across or front to back, printed flat. Each can hold a **fan** (40 to 140 mm, with its grille and screw holes) and have a cable notch. A 120 mm fan in a divider blows from one room to the other.
- **Zip-tie anchors** on the floor, along the back, the sides or all round, keeping clear of boards and posts.
- When the box, lid, levels and dividers don't fit one bed together, each goes on a plate of its own and the print check measures each.

![A box with a level at the top, a divider holding a 120 mm fan and the parts shown see-through](docs/images/box-inside.jpg)

**Fixed**
- No bug fixes in this release.
## 0.39.0

Project boxes: many more parts, and boards held the way they need.

- **Over 60 boards and modules** in **Board mounts**: Arduino, Raspberry Pi, ESP32 and ESP8266 boards, Teensy, STM32, Feather, micro:bit; converters, chargers and Mean Well supplies; relays and motor drivers; sensors, readers, radios and amplifiers; battery holders.
  - A board with holes sits on standoffs. One without holes sits in a **cradle**: a seat under each corner and a low fence round it, so it drops in. **By its edges** uses a cradle for any board.
- **Several boards in one box**: **Add another board or module** (up to 12), each with its own place, height and mounts. Two that overlap are named.
- **Add this board's ports**: the board slides against the walls its ports face, and an opening goes in for each port at the right height (Arduino, Raspberry Pi, ESP32 and ESP8266 boards, XIAO, Teensy and others).
- **76 more openings** (about 150 in all): USB-B, micro- and mini-HDMI, keystone jacks, D-sub and XLR with their screws, antenna and aviation connectors, fuse holders; more buttons, slide-pot slots, a footswitch; LED rings, sticks and strips; e-paper and more TFT screens, the Pi 7-inch touch screen; gas, distance and light sensors; speakers from 40 to 77 mm; cable glands.
- **A search box** over both lists: type "esp8266", "neopixel" or "gland m20"; Enter adds the first match.

![A box with an Arduino Uno and its ports, a relay and a buck converter in cradles, and an L298N on standoffs](docs/images/boards.jpg)

**Fixed**
- No bug fixes in this release: 120 random boxes with the new boards, modules and openings, built in a real browser, came out clean.
## 0.38.0

The tracer and the photo relief, updated, and imported models kept in your browser.

- **Edges on a traced part** (step 5, **Shape it for printing**):
  - a **chamfered** or **rounded** top edge, so the part is nicer to hold;
  - a **bottom chamfer** (0.3–0.5 mm): the first layer's squish (elephant's foot) no longer makes a part traced to fit too big;
  - **Countersink the round holes**, so flat screw heads sit flush. A clearance hole for an M2 to M4 screw takes that screw's head.
- **A photo relief in the photo's colours**: its face is painted with the loaded filaments nearest the photo, and the border, sides and back stay in the relief's own filament.
- **A stand for a photo relief**, to put it on a desk.
- **Imported models are kept in this browser**: a model comes back with your saved work and from the recent list, instead of asking for the file again. The last four are kept, up to 300 MB, and never leave your computer. **Clear saved work in this browser** forgets them.

![A traced bracket with a rounded edge and countersunk holes; a photo relief in the photo's colours on its stand](docs/images/tracer-relief.jpg)

**Fixed**
- Opening your saved work, or a project from the recent list, made with an imported model asked you to open the model's file again. It now comes back by itself (in the same browser).

## 0.37.0

Signs, plaques and photo frames, updated: a real frame for a photo, and stands.

- **A frame for a photo** (the **Frame for a photo** quick start, or **For a photo** on a photo frame):
  - pick the photo's size (wallet, 9 × 13, 10 × 15, 13 × 18 cm, A6, A5, square or your own), upright or sideways, and how wide the frame is round it;
  - the photo and a clear sheet go in from the back and a back panel presses in after them;
  - the window's edge is bevelled at 45° like a mount board, so nothing needs support;
  - a stand that plugs into the back, and keyholes to hang it on two screws.
- **A stand to hold it up** for a plaque, a frame without a photo and a sign on a board (a desk sign): a low base with a slot, leaning it back 10°.

![A frame for a 10 × 15 cm photo with its back panel and stand; a plaque and a desk sign, each with its stand](docs/images/frames-stands.jpg)

**Fixed**
- Nothing broken turned up in signs, plaques or frames this time (110 random builds of each, checked in a real browser).

## 0.36.0

The name keychain, the double-sided tag and business cards, updated.

- **A magnet in the back** of a name keychain or tag (**Magnet** page): a pocket for a 5 to 12 mm round magnet, so the name sticks to a fridge, a whiteboard or a toolbox. One or two, placed where the plate is deepest; the magnet is glued in after printing.
- **Your own text on the back** of a double-sided tag, such as "If found, call…" or a second name, instead of the mirrored name. It is set flush into the back and sized to fit.
- **A tagline** on business cards, under the title.

![Two tags seen from below: one with its own text on the back, one with two magnet pockets and a credit](docs/images/tag-backs.jpg)

**Fixed**
- The credit on the back of a keychain was left out ("too big to fit") on many names, script names especially. It was only ever tried at the middle of the name's outline, which is often a narrow neck or a gap. It now goes where it fits, nearest the middle.
- On a business card in a font with capitals only (Bebas Neue, the default, or Bungee), **Name in capitals** did nothing. The switch is replaced by a note with those fonts.

## 0.35.0

Paint that ends exactly where you painted it.

- **Sharp edges** (on the Paint tab's **Paint detail** page, on unless you turn it off):
  - Each brush stroke, eraser stroke, box or lasso and painted picture is cut into the model. A colour now ends exactly where you painted it, instead of at the nearest triangle.
  - A round dab prints round, a stroke's edge is smooth, and a picture's colour edges run where the picture's do, even with coarse paint detail.
  - The download carries the cut model, so the slicer shows the same edges.
  - A big model is cut a moment after you stop painting, and always before a download.
- **A stroke follows the line you drew**, so a fast stroke no longer leaves gaps between its dabs.
- **Painted pictures are read finer** (240 pixels across instead of 160) when Sharp edges is on.

**Fixed**
- A double-sided tag's back name stood below the plate, so the plate printed in the air round the letters. The name is now flush in the back, in its own filament, and the tag lies flat (**Back letter height** is now **Back letter depth**).
- The print check said a print needed no support when part of it reached below the bed, as that tag did.
- Letters set into the back of a tag (the double-sided name, the credit) left slivers of plate thinner than the nozzle between close strokes; those gaps are filled now.

![The double-sided tag seen from below, through the bed: the mirrored name and hearts set flush into its back](docs/images/double-sided-back.jpg)

![The same strokes on coarse triangles: jagged on the left, smooth with Sharp edges on the right](docs/images/paint-sharp.jpg)

## 0.34.0

A project box bigger than your printer's bed is now made in parts that screw together.

- **Split into parts** (Make tab, project box). A box longer than the bed is cut across its longer side into parts that each fit, and the lid with it.
  - Inside each join both parts have a flange: heat inserts in one, clearance holes in the other, M3 screws (or M2, M2.5, M4) through from inside.
  - With a screwed or magnet lid the flanges also take two more lid screws or magnets each side of every join, so each part of the lid holds down on its own.
  - The joins move to keep clear of openings, labels, posts, standoffs, the board and the mounts (ears, tabs, loops, hooks). When one can't, the app names the opening in the way. Ears or loops that stick out count in each part's size.
  - **When it's bigger than the bed** is the usual choice; **Always** splits even a box that fits, into 2 to 8 parts; **Never** keeps it in one piece.
  - The page says how the parts go together, how many inserts and screws you need and how long the screws are, and what prints on each plate. **⊞** lays the parts out on their plates, and the download has a 3mf for each plate, an STL for each part and `how-it-goes-together.txt`.
  - The parts need no more support than the one-piece box: the screw holes have pointed tops.
- **Before you print** checks each plate of a box in parts against the bed. For a box bigger than the bed with splitting switched off, it says the box can be made in parts.

**Fixed**
- No bug fixes in this release.

## 0.33.0

Many more openings for project boxes, and ways to mount them.

- **About 30 new openings**, and **Add an opening** now lists all of them in groups (ports and power, buttons and switches, lights, screens and meters, sensors and cameras, sound, fans and vents, mounting and your own sizes). Among them:
  - an **ESP32-CAM** (or XIAO ESP32-S3 Sense) camera lens, and a Raspberry Pi camera with its screws;
  - **motion sensors**: the HC-SR501 dome with its two screws, and the mini AM312 / HC-SR505;
  - the HC-SR04 distance sensor's two eyes;
  - a **USB-C charging board's** port (TP4056 and IP5306 type), a DC jack on a board, XT60, a 3.5 mm audio jack and an SMA antenna socket;
  - slide switches, rotary encoders, key switches, a joystick, 30 mm arcade buttons and big toggles;
  - 0.91 and 1.3-inch OLEDs, TFT screens, an LED matrix, 4-digit displays and a volt and amp meter;
  - light, IR, temperature and microphone holes, and **speaker and buzzer grilles**.
- **Mounting** for project boxes (none of them need supports):
  - **Screw ears**, two or four.
  - **Hanging tabs** rising above the back, with a slot for a screw or nail.
  - **A DIN rail clip** that screws under the floor.
  - **Strap loops** on the back for a zip tie or a strap.
  - **Hooks for an IKEA SKÅDIS board**, and **pegs for pegboard**.

![Six ways to mount a project box: screw ears, hanging tabs, a DIN rail clip, strap loops, SKÅDIS hooks and pegboard pegs](docs/images/box-mounts.jpg)

## 0.32.0

Signs, a 3D relief from any photo with AI depth, and a model doctor for imported models.

- **Signs** (a new object under **Personalise**, and the **Light-up letters**, **Neon sign** and **House number** quick starts):
  - **Solid letters**, with keyholes or pin holes in their backs.
  - **Lit letters**: hollow, for an LED strip round the inside, with faces that print flat in white and drop onto a ledge (sloped at 45°, so no supports), a hole in each for the wires and a keyhole to hang it.
  - **Neon style**: a groove for silicone LED neon strip along each letter, on a board.
  - Letters on their own, joined by a rail, on a board or on a board that follows the text. The panel works out how much LED strip you need.
- **A 3D relief from a photo** (a new object under **From a picture**, and the **Photo relief** quick start).
  - Press **Work out the depth with AI** and the app works out how near each part of the photo is: nearer parts stand higher, so a face, a pet or a landscape becomes a real relief.
  - The depth model (27 MB) downloads the first time it is asked for and is checked before it runs. It runs in your browser: photos are not sent anywhere. The depth is saved with the project.
  - Plaque, round, arch or heart, with a border and a hanging hole; or rising with brightness instead.
- **The model doctor** (an imported model's Make tab):
  - It says what is wrong with a model: holes, triangles the wrong way round, shells, flat or doubled triangles.
  - **Repair it** closes it up.
  - **Simplify** keeps the shape with a half, a quarter or a tenth of the triangles.
  - Paint and the model's own colours stay, and **Back to the original** undoes it.

**Fixed**
- An engraved name on a plate that came out in separate pieces lost its engraving: the plate stayed solid over the letters.

## 0.31.0

Parts that fit: gears, bolts and nuts, hinges, snap-fits and a fit test, replacement parts from your calipers, and a keychain with a surname and your credit on the back.

![Two gears meshed, 24 and 12 teeth, with the panel saying how far apart to put their shafts](docs/images/fit-gears.jpg)

- **Mechanisms** (a new object under **Functional**, and the **Gear pair** and **Bolt and nut** quick starts):
  - **Gears**: a pair of spur gears with true involute teeth, any number of teeth and any tooth size. The panel says how far apart to put the shafts. Shaft holes can be round, D-shaped or hexagonal, with a hub. **Meshed, to check** shows them turning together.
  - **Bolt and nut**: ISO metric threads from M3 to M30, or your own diameter and pitch, with a hex head, a knob head or none. Both print standing, with no supports.
  - **Print-in-place hinge**: two leaves and their pin, printed already joined. Its knuckle holes have pointed tops, so they print without supports.
  - **Snap-fit clip**: two arms that squeeze through a slot and spring back behind it, printed flat so they bend without snapping.
  - **Fit test**: a peg and a plate of holes from tight to loose, each with its gap printed beside it. The first hole the peg slides through is your printer's **fit gap**. Set it once and every mechanism and fix-it part leaves that much play.
- **Fix-it parts** (a new object, and the **Replacement knob** quick start). Measure with calipers and type the sizes:
  - a knob (fluted, knurled, star or smooth) for a D or round shaft, or to grip a nut;
  - a leg cap or tube plug;
  - a shelf support (the pin prints lying down so it doesn't snap off);
  - a battery cover with tabs and a latch;
  - a cable clip for up to eight cables, with screw holes or a tape pad;
  - spacers and washers.

  Up to 24 at a time.
- **Keychains**:
  - **A second line** under the name, smaller: a surname. In a list of names, `Emma | Svensson` puts the surname on a second line.
  - **A credit on the back**: a short line such as your website, mirrored so it reads with the tag turned over, for keychains you give away. It is printed flush in a second colour in the first layers, or engraved. It shrinks to fit inside the edge and clear of the ring hole.

**Fixed**
- Engraved names lost the middles of closed letters: an engraved "Bob" came out as "Dob" with solid o and b.

## 0.30.0

Colour from a photo, far more accurate: the colours follow the model's own shape, and a photo whose figure stands a little differently is bent to fit.

- **Follow the model's shape** (under **Finishing**, on by default). The colours are worked out for the whole model at once instead of one little triangle at a time: edges between colours settle into the model's own folds and seams (a hem, a sock top, the line round a boot), and ragged edges and stray specks go. A big model still colours in a few seconds, in the background.
- **The sides a photo can't see take the colour on the other side of the same part:** the back of a leg from its front, the back of a sleeve from its front. They used to take the nearest colour.
- **Bend the photo a little to fit the model** (for each photo whose figure was found with the AI or fixed by hand, on by default). When the figure in the photo stands a little differently from the model, as in an artist's picture of it, the photo is bent by a few pixels so its outline meets the model's before the colours are read. The card says how much closer the outlines came.
- On the test figure a front photo alone now gets 91% of the surface right (85% before), and front and back together 98%.

**Fixed**
- The back of a figure coloured from one front photo came out as a patchwork of colours.
- Legs and arms came out with grey patches where the photo's pose differed a little from the model's.
- The top of a figure's base, seen at a low angle in the photo, came out in streaks.
- Colour edges came out ragged, with specks of other colours along them.

## 0.29.0

Pictures: backgrounds taken away properly, and pictures that print the size and shape you drew them.

- **✂ Take the background away.** A logo or drawing on one plain colour now loses its background by that colour: straight away, with nothing to download. Inside the letters too, with smooth edges in the picture's own colours. **Inside it too** or **Only round it**, and **How different a colour can be and still go**, change it, and **Put the background back** undoes it. On the Art tab and beside a keychain's name.
- **A badge or sticker:** once the background is gone, the patch of colour the picture sits on can go too (**Take the green round it away too**), leaving only what is on it.
- **The AI cut-out falls back on the colours.** When it finds no subject in a picture on a plain colour, or can't be downloaded, the background is taken away by its colour instead. On a plain background its edges now come from the colours, sharper and with no rim.
- **Pictures wrap round round objects.** On the side of a cylinder, a sphere, a round pen pot or a vase, a picture goes round it like a label: its width measured round the curve, its height along the side. **Project it straight on** is still there to choose, and wrapping can be chosen on imported models too.
- **Width and Height.** A picture's height can be set too, and the width follows (a name 12 mm tall). New text is trimmed to its letters, so its width and height are the letters' own.
- **Take this colour away too:** once a picture's background is gone, any of its other main colours can go as well, everywhere in it.
- **Only the background is left out.** The colour round most of a picture's edge is its background: it prints nothing and the preview shows it see-through. Every other colour now prints right up to the picture's edge. **Print the background too** prints it as well. A picture with a see-through edge already (a cut-out, a PNG logo) has nothing left out, and a picture that is all background says so.
- **Jigsaw pictures:** a strip of a colour thinner than the nozzle takes the colour beside it, instead of printing as a sliver.
- **Fine detail is kept.** Lines two steps of the **Edge quality** wide print at their full width, and small dots, like the dot on an i, are kept.
- **Colour from a photo:** when the AI figure finder finds no clear figure in a photo, the outline found by its colours stays, and the card says so.

**Fixed**
- The AI cut-out found "no clear subject" in a logo on a plain colour (white letters on green) and left the background on.
- Colours touching a picture's edge were left out of the print (a flag, a sky, a letter at the edge), though the preview showed them.
- A rim of a third filament ran round letters and shapes where two colours meet: black lettering on white printed with a teal or red outline.
- Lines two cells wide printed a quarter too thin, and small dots were lost.
- On cylinders and other round objects, the edges of a picture came out up to 43% wider than drawn.
- A keychain's picture kept a thin rim of its background colour round it.
- Colour from a photo: when the AI found no figure, the photo lost its outline altogether.
- In the Split preview of a mirrored picture, the photo half was the wrong way round, so a click there could leave out the wrong colour.
- A cut-out picture's soft edge counted towards its width, so it printed a little smaller than set.
- New text came out about 5% narrower than its width said: the width included a margin round the letters.
- A logo on a clear background that filled its picture (rounded corners, an app icon) lost its main colour, taken for its background.

## 0.28.0

Business cards: printed in colour, with QR codes you can scan straight off the card, and an NFC tag sealed inside if you like.

- **A new object: Business card** (also a quick start). A bank card's size by default (85.6 × 54 mm), or European, US, Japanese, Australian, square, mini, a bag tag or your own size, lying or upright.
- **Your name, title, company and up to 8 lines of details,** each line with a small icon picked from what it looks like (phone, email, web, @handle, address). Two fonts, sizes, capitals, spacing and alignment. Five layouts: words left and code right, the other way round, centred, a band holding the logo and the code, or just the name (the rest on the back).
- **QR codes on the front, the back or both,** each with its own job: a web address, a contact card made from your details (a phone saves you with one tap), a call, a text message, an email, Wi-Fi or any text. Square, rounded or dotted, with square, rounded or round corner eyes, and your initials in the middle if you like. The app picks the strongest error correction that keeps the squares printable and says how big they come out; a light patch goes behind a code on a dark card; it warns about a code that is too fine, too pale or the wrong way round.
- **A logo:** the picture from the Art tab in its own colours or one, or your initials in a circle, hexagon, diamond, square or shield.
- **Flashy:** a border (line, double, thick frame, corners, dashes, dots), a band of colour with a straight, slanted, wavy or curved edge, and 15 patterns (stripes, chevrons, honeycomb, waves, banknote guilloche, contour lines, a sunburst, carbon weave, circuit traces, confetti and more), over all or part of a face, fading across it, kept clear of the words and the code.
- **Prints flat in one go.** Face down by default: the front is flush in the card's first layers, as smooth as the bed. The face on top is flush, raised or engraved. For one-filament printers, everything raised in one colour needs a single swap.
- **An NFC tag inside:** a pocket for a 20 to 38 mm sticker, a coin tag or your own size, with a mark to tap. The card grows thicker if the tag needs room. Before you print, the Export tab and `nfc-tag.txt` in the download say before which layer to pause and drop it in.
- A keyring or lanyard hole, up to 12 copies on the bed, and a card for each name in a list.

**Fixed**
- Nothing from earlier versions this time.

## 0.27.0

Cutting: pictures and text engraved or inlaid into an object, and an imported model cut flat so it stands.

- **Engrave or inlay a picture or text into an object.** On the Art tab, **How it prints** now offers **Raised**, **Engraved** and **Inlaid**. Engraved cuts the picture into the surface, in the object's own colour. Inlaid cuts it in and fills it with the picture's colours, flush with the surface. **Depth** sets how deep. It works on every object a picture can go on, imported models too: a name in the side of a figure's base, a logo inlaid in a box or a vase.
- **Cut an imported model flat.** **Cut it flat** on the Make tab cuts off the bottom of the model, so it stands on a flat face: a bust, or a figure on round feet. Paint and pictures stay where they were on the model.
- An imported model keeps its own colours and painting through a cut: the walls and floor of an engraving, and a new flat bottom, take the colour round them.
- The cutting tool (Manifold, 0.6 MB) downloads the first time it is needed, and is checked before it runs. **Before you print** says when an engraving is deeper than the model is thick, and when a model has gaps in its surface and can't be cut, with how to repair it.

**Fixed**
- The licence notes for the AI figure finder's model (`models/LICENSE.md`) ended with another project's copyright line.

## 0.26.1

Pictures in the back of a phone case, found from the owner's screenshots and a look at every phone.

- **A phone case turns over by itself when its back has a picture,** so you see the picture. It prints face down on the bed, so the right way up it was hidden under the case. The **⟳** button turns it back.
- **The Art tab shows a case's or a lid's picture in the colours it prints in,** and a click on a colour leaves it out. The preview was blank.
- **The app says when a picture won't come out well inlaid:** a photo (shading and fine detail are lost in a few filaments), or colours far from every loaded filament. It points to **Match to artwork** and the AI cut-out. These messages, and the case's others, now also show on the Art tab and under **Before you print**.
- **Phone cases no longer ask for supports for their button and port openings** when the slicer can bridge them. The print check now sees that the rounded ends of a slot hold its top, as any wall would. On the iPhone 17 Pro case the area flagged went from 115 to 68 mm²: what's left is the two right-hand button openings (15 and 17 mm, over the 10 mm bridge setting), and the message now says to leave supports off there.

**Fixed**
- On the Pixel 8 and 8a, whose camera bar runs right across the back, a picture in the back sat inside solid case: it looked shredded and flickering, and would have printed muddled.
- A part of a picture inside a gap of another (a dot in a ring, the middle of a letter) was covered by case or lid in the print. This affected phone cases and project box lids.
- Gaps between two colours of a picture narrower than the nozzle left strips of case or lid too thin to print (0.19 mm between the cells of a honeycomb). They now take the colour beside them.
- The "Fine detail is thinner than the nozzle" check also warned about pictures that were switched off.
- **Match to artwork** with a picture in a case's back or a box's lid turned the case itself into one of the picture's colours (a black case became white) and spent a filament on the picture's background. It now keeps the case's filament, leaves the background out and names the other filaments after their colours. The photo message has a button for it.

## 0.26.0

- **Printers that load one filament at a time can print painted colours.** The Export tab's **Colour swap heights** now follows the paint too: each height band or stripe becomes a pause to swap the spool, given as the layer the slicer's slider shows. The print files include `colour-changes.txt` with the same list and how to add the pauses in PrusaSlicer, Bambu Studio and OrcaSlicer. A colour that only shares its layers with another (a spot of paint on the side of a vase) can't be printed that way, and the check names it.
- **Hide or name a paint step.** In the Paint list, **◉** hides a step for now (it is left out of the model and the print, and the Export tab reminds you), and **✎** gives it a name such as "Eyes" or "Hair".
- **Resizing an imported model is instant.** Its **Scale (%)** no longer rebuilds the model; the paint and any pictures on it grow and shrink with it. On a 373 000-triangle figure coloured from a photo, changing its size froze the page for 4.2 s; now for under a tenth of a second (measured in Chromium).
- Projects saved with an earlier version open the same: pictures placed on a resized imported model keep their size and place.
- **Colouring a big model from a photo freezes the page less.** Finding the light in the photo, evening it out and reading the colours onto the model now happen on a helper thread, with exactly the same result. On the same figure, adding its photo froze the page for up to 2.4 s at a time (about 4 s in all); now about 1 s at a time (2 s in all), most of it getting the model ready for paint, which happens once. Changing the number of colours: 1.0 s → 0.35 s.

**Fixed**
- **The print files could keep the paint from before.** After a paint change that left the model's shape alone (a fill, a box or lasso, recolouring, Undo, a height band's colour, Auto colour settings, the colours from a photo), the downloaded files, the colour-change count and the swap heights still had the earlier paint, while the 3D view showed the new one. Brush strokes came through. This was there since version 0.17.
- On a one-filament printer, the colour swap heights left out painted colours (height bands, stripes), and listed a colour that comes back higher up only once.
- Those heights were where each part starts. For a name sunk into its plate that is below the plate's top, so the swap came too early and the top of the plate printed in the name's colour. The swap now comes at the first layer above the plate.

## 0.25.2

A bug hunt: every setting of every quick start and object tried at its lowest and highest in a real browser, every tab and section tapped on a phone-sized screen, and the owner's own way of working (import a figure, colour it from a photo) on a copy of the Maker Forge website. All of them came through without an error; these are the problems found on the way.

**Fixed**
- On a website that does not allow helper threads (such as the Maker Forge page on retr0plus.se), lining a photo up with a big model froze the page for up to 5 seconds at once; it now pauses between steps (2 s at most, as in the downloaded file).
- On a website that blocks downloads from other sites, the AI figure finder could not load its engine. It now looks for it in the `models` folder next to the page first, and the message says which files go there.
- "Bigger than the print bed" measured the parts where the view showed them, not where they print: a layered lightbox laid out wider than the bed passed the check, and **Explode** could make a model that fits look too tall.

## 0.25.1

- **Much less freezing.** Building a model now does the same work in far less time, and takes short breaks so the page keeps responding. Measured in Chrome on every quick start, the longest freeze while opening one and while moving its first slider:
  - Name keychain: 2.8 s → 0.4 s to open, 1.4 s → 0.3 s per slider change;
  - Double-sided tag: 1.2 s → 0.25 s, 1.2 s → 0.23 s;
  - Kids' puzzle: 3.4 s → 0.3 s to open;
  - Lithophane: 1.7 s → 0.2 s to open, 0.8 s → 0.3 s per slider change;
  - Trace a part: 0.8 s → 0.2 s, 0.5 s → 0.2 s;
  - Plastic canvas: 0.7 s → 0.1 s, 0.7 s → 0.1 s;
  - over all 22 quick starts, the longest freeze is now under half a second (it was 3.4 s).
- Opening a quick start no longer builds the model twice when nothing changed in between (puzzles, lithophanes, boxes, phone cases).
- Pictures are kept with your project in the background instead of while you wait, and a big model's closed-mesh check is about seven times quicker.
- **Big imported models** freeze less too. On a 373 000-triangle figure coloured from a photo:
  - adding the photo: 3.1 s → 2.1 s;
  - opening the Export tab: 0.7 s → 0.2 s;
  - changing a picture's width: 0.9 s → 0.6 s.

  Changing such a model's size still freezes for about 4 seconds; that is next.

**Fixed**
- On a website with strict security settings, such as the Maker Forge page on retr0plus.se, and so on phones visiting it, every model failed with "Cannot read properties of undefined (reading 'coverageField')". The app now starts there too; downloading `index.html` always worked.
- The plastic canvas printed its picture twice: as stitches and again as a flat picture laid over them.
- On a plastic canvas, each hanging hole overlapped a stitch hole, which left slivers of plastic inside the hanging hole.
- On a plastic canvas with **Leave the background open**, the open squares overlapped the stitch holes and the panel came out jumbled; the open squares now keep the bars between them, like real canvas.
- A plastic canvas with many stitches took seconds to build (3.5 s at 90 across); now about 0.4 s.

## 0.25.0

- **Pick any earlier version.** Every version is now on the [Releases page](https://github.com/Retr0Plus95/Maker-Forge/releases) as a file to download and open, with what changed in it. The About dialog (ⓘ) links to it.
- **No long freeze while a photo is lined up.** Lining a photo up with the model now runs on the helper thread. On a 370 000-triangle figure the page used to freeze for 7.5 seconds; now it stays usable, with at most 2 seconds of freeze while the colours are painted.
- **More accurate colour from a photo.** On five test product photos (lit hard from one side, taken from close by, a grey copy of the figure behind), the parts each photo shows came out 94.5% right instead of 91.8%, and the whole figure 80.6% instead of 76.9%.

**Fixed**
- A model with artwork on it could stop building, with "Could not build the model: Cannot read properties of undefined". Artwork that cannot be laid on the model is now left out, and the message says which and why, so the rest of the model still builds.
- Black paint in half shade (hair, boots) took the colour round it, like the socks' red, when colouring from a photo.
- Red in deep shade could still take a filament of its own when the light came from the other side, pushing out another colour, such as the hair's.
- A second figure standing against the first in a photo pulled the line-up off by up to 10°.

## 0.24.2

- **Bambu Studio's message about our files, explained.** Opening the Bambu 3mf as a project, Bambu Studio says *"The 3mf is not from Bambu Lab, load geometry data and color data only"*. Its own source code shows it says this about every 3mf made by another app; the model, its paint and each part's filament still load, and your printer settings are kept. To skip the message, drag the file in and choose **Import geometry only**. The Slicer notes, the notes in the download and the manual now say so.

**Fixed**
- On a phone, the Export tab's last four section buttons (Share a link, Project file, Slicer notes, Help) and the Make tab's last one sat past the edge of the screen; the buttons now wrap onto a second row.
- The export notes said Bambu Studio takes the filament colours from the file. It doesn't for files from other apps: it keeps the filaments you have set up.

## 0.24.1

- **More accurate colour from a photo**, worked out on a real case: a figurine of a footballer in a red and green kit and its product picture, where the shaded half of the shirt, arms and legs came out green, the face partly green and the top of the base in stripes.
  - **Light and shadow are evened out.** The app finds where the light came from, using the model's own shape, and takes the shading out before it reads the colours, so the red in shade is read as red. Shades of a strong colour no longer take a filament of their own, and pixels too dark to read are left out. The photo card says where the light came from. **Even out light and shadow** turns it off; projects saved before this version keep it off.
  - **Other things in the picture are left out of lining up**: icons and labels beside the figure, and a second figure standing behind it, which the AI figure finder marks too.
  - **The angle is looked for both as from far away and as from close by**, then how close. The footballer's picture now lines up from the front with the outline matching 85%, where it lined up as from 22° to the side at 71%.
  - On five test photos lit hard from one side and taken from close by, the parts the photo shows came out 94% right instead of 81%.

**Fixed**
- The top of a base seen from a little above was guessed from its front, which painted it in stripes; it is now read from the photo.
- Along the edges of a figure found by the AI, the background was read as a colour (grey along arms and legs).
- **Line it up again** and the side buttons did not read the colours again, so after hand fixes a colour could be left out.
- Finding the figure by colour lost it in front of a busy background more often than it needed to: on a test photo in front of a bookshelf, 76% of the model now comes out right instead of 54%.

## 0.24

- **Close-up photos.** When colouring a model from a photo, a phone held near a small figure makes its near parts look bigger, and the photo did not line up well. Now the app works out how close the camera was as it lines the photo up, and allows for it. On rendered close-ups of the test figure (the camera 1.7 and 2 times the figure's height away), the share of the surface coloured right went from 65% to 84% and from 68% to 87%. Photos from far away line up exactly as before.
- **How close was the camera?** on the photo card shows what was worked out, and lets you choose **Far away or zoomed in**, **Arm's length** or **Close up** by hand. It is saved with the project.

**Fixed**
- Colouring from a photo taken close to the model lined it up badly, so parts of the model took the wrong colours.

## 0.23

- **Faster and lighter.**
  - The 3D view is drawn only when something changes, instead of 60 times a second, so a Maker Forge left open no longer keeps a laptop's or phone's graphics busy (and its battery and fan).
  - Finding the spot on the model under the pointer (the brush and its preview, Pick colour, measuring, placing a picture) now uses a tree of boxes round the triangles. On the painted vase (359 000 triangles) it takes about 0.015 ms instead of 4 to 15 ms, so the brush keeps up on big models, and on phones too.
  - The printability check runs on a helper thread (a Web Worker) made from the app itself, so the page stays free while it works. Where a browser cannot start one, it runs on the page as before.
  - The check that every part is a closed mesh runs once per part, not twice after every change.

**Fixed**
- Nothing that users would notice was reported or found broken since 0.22.

## 0.22

- **Works on phones and tablets.**
  - On a phone held upright, the model sits at the top and the settings scroll below it; **‹** gives the model the whole screen.
  - **Start from** is a button in the top bar that opens the quick starts over the page, on phones, tablets and narrow windows.
  - The top bar folds its less-used buttons into a **⋯** menu, with names beside each, whenever they do not fit.
  - The seven view buttons fold into one when the 3D view is narrow.
  - Notices run across the bottom of the model instead of covering it.
- The same happens with big text: at 150% text on a laptop, Start from becomes a drawer rather than squeezing the model.

**Fixed**
- On a phone, most of the settings were cut off and could not be scrolled to.
- Below 1100 pixels wide (tablets, phones, small windows), Start from could not be opened, so the quick starts, the examples and the list of objects could not be reached; **Change the object** did nothing you could see.
- On tablets and on phones held sideways, **Download files**, Settings, the manual and About were past the right edge of the screen.
- On narrow screens the view buttons ran off the side of the 3D view, or wrapped into two rows over the model.
- On a phone, closing the settings panel (‹) jumbled the layout.

## 0.21

- **Cut out the subject with AI.** A photo with a background (a pet on a sofa, a person in a room) shows **✨ Cut out the subject with AI** on the Art tab and on a keychain's picture. The AI figure finder takes the background away and trims the picture to the subject, so only the subject prints. It downloads once (about 19 MB, checked before it runs) and works on your computer: the photo is not sent anywhere. **Put the background back** undoes it. In a test photo of a figure in front of a bookshelf, 88% of the kept picture was the figure.
- **Fix the figure by hand.** When colouring from a photo, **Figure it found** shows what the app takes for the figure, with the background darkened. **Take away** and **Add to the figure** paint over the photo to correct it, then **Line it up again** uses your fixes. On the bookshelf test photo, where finding the figure by colour got 45% of it right, strokes over the photo (big ones across the background, then a small brush near the edges) got 91%; the photo then lined up to within 0.6%, and 82% of the model's surface came out the right colour instead of 54%. The fixes are saved with the project, and work on top of the AI figure finder too.
- **Models that come with colours.** GLB and glTF files, and OBJ files with colours on their corners or with an MTL file and pictures, now open with their colours: what AI model makers (Meshy, Tripo, Rodin and others), scans and most 3D apps export. The model opens already painted in as many filaments as your printer loads. Choose the number of colours, let the app set your filaments to the model's colours or keep your own, and tidy away lone specks. The colours are read from the picture across each triangle, so detail inside large triangles comes through when the paint detail is finer. GLB sizes in metres become millimetres, and a model far too small or too big is made 80 mm across. Compressed GLB files (Draco, meshopt) and files whose data is kept in a separate file get a clear message.

## 0.20

- **An example for every button.** Every quick start and every object in the Start from sidebar now opens with a finished example, drawn for Maker Forge: a mountain patch, a winged car badge, a Christmas bauble, a forest lantern, a pixel-art cat, a bobble head with a face, a gingerbread cookie cutter, a bracket traced from a photo, a sunset lightbox, an LED-heart circuit board, a family photo frame, hot-air balloon and whale jigsaws, a lighthouse lithophane, a night-lake lamp, logos on the project boxes, a retro-sunset phone case, a fox, a contour-map plaque, a cactus pot, a honey-bee coaster, and a painted vase and planet. Add your own picture and it takes the example's place, with the same settings; the example's filaments are only used while you have not changed yours.
- **Pictures on the Start buttons.** Each button shows a small 3D render of its example.
- **A user manual**, [MANUAL.md](MANUAL.md), also inside the app: press **?** in the top bar.
- **Turn over** (⟳ above the model) shows the side that prints on the bed, where a phone case's picture and a box lid's logo are.
- **Faster name plates.** A name plate's working canvas was four times taller than it needed to be: a keychain with a picture now builds in about 2 seconds instead of 8.
- Fixed: a backlit lightbox left out every colour that touched the edge of the photo (a sky, a field), and its parts were laid out 294 mm long, too long for a 256 mm bed (the stand now lies beside the frame); the top layer of a name plate covered a picture beside the name that was meant to print in its own colours.

![Eighteen of the examples](docs/images/examples-gallery.jpg)

## 0.19

- **More ways to paint.** On the Paint tab's **Brush and fill** page:
  - **Pick colour** (key I) takes a colour from the model.
  - **Recolour** (key R) changes every part of one colour into another in one click.
  - **Box or lasso** (key A) paints everything inside a box or a loop you draw over the model: the side you see, or right through.
  - The brush **lights up what it will paint** before you press.
  - **Repeat round the middle** copies every stroke 2 to 12 times round the model, for vases, mandalas and wheels.
  - The **smart brush** stops at sharp edges, so painting a face does not spill round the corner.
- **Edges and hollows.** A new automatic colour: ridges and edges in one filament and hollows in another, for worn paint, stone and wood.
- **Pictures round a model.** The picture step can wrap a picture round the model like a label on a mug, or over it like a map on a globe.
- **Layers and colour changes.** A new Paint page counts the colour changes in the print, layer by layer, and estimates the filament they flush away and the time they take. Your printer sets the figures (a tool changer wastes far less than an AMS), and you can change them. A slider cuts the model open at any layer to show its colours. A painted figure can easily need hundreds of changes; now you see it before you print.
- **Patterns for colour.** Easy reading can put a pattern on each filament (stripes, lines, dots, hatching, checks) on the model and on the swatches, so filaments can be told apart without colour.

| Box select on the vase | Patterns on each filament | Colour changes, layer by layer |
| --- | --- | --- |
| ![A gold square painted on a vase by dragging a box](docs/images/painter-box.jpg) | ![The footballer figure with a different pattern on each colour](docs/images/painter-patterns.jpg) | ![The Layers page with the figure cut at 60 mm](docs/images/painter-layers.jpg) |

## 0.18.1

- **AI figure finder for busy backgrounds.** Colouring from a photo finds the figure by its colour against the background, which fails on a shelf, a desk or a patterned wall. On the photo card, **Busy background? Find the figure with AI** runs a small AI model (U²-Net, 4.6 MB) that marks the photo's main object, then lines the photo up from that. Nothing loads until you press it: then it downloads once (about 19 MB with its runtime, ONNX Runtime Web), every file is checked against its known fingerprint before it runs, and it works on your computer (your photos are not sent anywhere). Its result is saved with the project, so a reopened project colours the same without it. In tests with one front photo of a figure in front of a bookshelf, finding it by colour got 48 to 58% of the surface right; with the AI, 83 to 85% (87% on a plain background).
- Lining up picks the angle more steadily (a turn away from the side you chose has to fit clearly better), and a thin rim of background round a slightly misplaced outline no longer takes a filament of its own.

## 0.18

- **Colour a model from a photo.** Import a plain model (a figurine, a bust, a toy), open the **Paint** tab and drop a coloured photo of it on **From a photo of the model**. The app finds the figure in the photo, lines it up with the model's outline by itself (size, place, a slight turn, and the angle the photo was taken from), picks your filaments from the photo's colours (light and shade count as one colour; 2 to 8 colours, starting from the number your printer loads) and colours the model. The colour only goes where the photo really sees (the face does not come out on the back of the head); what no photo shows takes the nearest colour, and small specks are cleaned up while small details such as eyes stay. Add a photo from the back or a side for those parts (up to six photos). Fine-tune by dragging the photo, with the arrow buttons or keys, or by picking the side it was taken from; **Colours it reads** shows each colour in the filament it prints in. Then touch up with the brush and fill: they paint on top. The photos are saved in the project file.

| A plain figure coloured from a photo of its front and one of its back |
| --- |
| ![The Paint tab with the back photo lined up (yellow outline) and the coloured figure](docs/images/painter-photo.jpg) |

## 0.17.2

- **Every font is built in.** The 34 lettering fonts and the Easy reading font are inside `index.html`, so the page never downloads a font (and never talks to Google).
- **Saved projects keep imported models.** A project file now holds the model you imported and its paint. The autosave and share links still leave the model out and tell you which file to open again; opening the same file brings the paint back. Undo after opening a second model brings back the first.
- Fixed: a picture on a photo frame landed in the window and printed nothing (it now goes on the border); the arrow keys on the tab bar also moved your artwork; unticking "Show the paint" also left the paint out of the exported files without a word (it is now "Use the paint", with a warning); the phone case's Art tab showed placement controls that did nothing; damaged project files could crash a build.

## 0.17

- **Colour painter.** A new **Paint** tab colours any model, made here or imported, in up to eight filaments: **height bands** cut straight into the mesh, a **colour fade** between two filaments layer by layer, **stripes**, **tops and sides**, **separate pieces**, **smooth areas** split at sharp edges, a **picture projected** through the model, **random blobs**, or by hand with a **brush, fill and eraser** (mirror strokes for symmetrical models, keys 1 to 8 for colours). Painting follows the model when a setting changes. The paint goes into the 3mf files as slicer paint (`paint_color` for Bambu Studio and OrcaSlicer, `mmu_segmentation` for PrusaSlicer), so there is nothing to paint again in the slicer.
- **Import STL, OBJ and 3MF.** 3mf files from Bambu Studio, OrcaSlicer and PrusaSlicer keep their painting, the filament each part prints in, and the filament colours, so a model painted elsewhere can be repainted here.
- **Phone cases** for 75 phones, from the iPhone SE to the iPhone 18 Pro Max and Galaxy S26 Ultra (sizes from the makers' spec sheets): a snug TPU case or a bumper, a quick **fit test rim**, holes for the buttons and the port, a camera opening, a lip that prints without support, and a picture inlaid in the back in several colours.
- **39 printers**, grouped by maker, including the Bambu X2D, H2S, H2C and P2S, Prusa CORE One, Creality K2, Elegoo Centauri Carbon, Snapmaker U1 and more. Your printer is remembered for every new project.
- **Easy reading.** The **Aa** button makes text and buttons bigger (up to 175%), switches on high contrast, uses a font drawn for low vision (Atkinson Hyperlegible), keeps messages up longer and can read them aloud; 🔊 reads the open page aloud. Every slider has a **↺ default** button and every page a **Reset this page** button.
- **Project boxes:** round holes are round again (pointed tops are an option), and choosing a fan, display or board bigger than the box makes the box grow to fit instead of quietly leaving it out.
- **Pilot lights** wherever an LED goes: a printed **jewel lens** for a plain 3 or 5 mm LED (print it in a clear or coloured see-through filament), or holes sized for bought chrome-bezel LED holders and metal pilot lights from 8 to 22 mm.
- Fixed: reopening a saved project quietly changed four settings (charm size, picture size, artwork outline width and the plastic canvas pixel count).

| Colour fade and stripes on the Paint tab | Brush with mirrored strokes |
| --- | --- |
| ![A vase fading from navy to orange with white stripes](docs/images/painter-fade.jpg) | ![A sphere in height bands with mirrored brush strokes](docs/images/painter-brush.jpg) |
| **Phone case** for an iPhone 17 Pro | **A picture inlaid in the case's back** |
| ![A phone case with button and port openings](docs/images/phone-case.jpg) | ![The case turned over, a star inlaid in two colours](docs/images/phone-case-back.jpg) |
| **39 printers**, your Bambu X2D remembered | **Easy reading:** bigger text, high contrast, clear letters |
| ![The printer picker grouped by maker](docs/images/printers.jpg) | ![The app at 130% with high contrast](docs/images/easy-reading.jpg) |
| **A PSU box with a 120 mm fan**: round grille, the box grew to fit | **Pilot lights** with printed jewel lenses |
| ![A PSU box with a round 120 mm fan grille](docs/images/psu-box-fan.jpg) | ![Four red jewel lenses in front of the power bank box](docs/images/pilot-lights.jpg) |

## 0.16

- **Project boxes grew up.** Engraved labels beside any opening ("USB-C", "ON/OFF", "12V"), magnet lids, a sliding lid on 45° rails, stick-on-foot recesses, ports that open to the top edge so the lid closes them, pointed tops for wide ports, your logo inlaid into the lid in its own colours, and a **fit test**: a small box with your walls, lid, screws and one of each opening, to try before the real print. The stock boxes now print without support.
- **Tracer:** SVG logos are drawn sharp and keep the size stated in the file; hairlines can be thickened to a printable width; multi-colour logos keep their colours on a body in your main filament; back plates get a hanging hole, a keychain loop or countersunk screw holes placed clear of the shape.
- **Name plates from a list:** paste names (or a spreadsheet column) and each gets its own plate, packed onto the bed.
- **Measure and look inside:** a measuring tape that snaps to corners, a section view that cuts the model at any height, and rulers in inches when you work in inches.
- **Share a link** that opens the same design for someone else (pictures stay on your machine).
- **Lithophane test strip:** steps from 0.6 to 3.2 mm, numbered, to choose thicknesses for your filament.
- **Checked in a real browser:** `npm run check:browser` opens the app in Chromium and walks every object and page. It found and fixed a name plate bug that only real fonts showed: plates with charms were clipped and printed with holes under the letters.

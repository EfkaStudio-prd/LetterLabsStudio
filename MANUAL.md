# Leterlabs Studio user manual

Leterlabs Studio by Dwirafa Studio turns names, photos, logos and measurements into multi-colour parts you can 3D print. It runs in your web browser, on your own computer: nothing is uploaded, and there is no account to make. It keeps the inherited project format, so projects saved by the original studio open here unchanged.

This manual walks through the app from the first click to a finished print. The same text is inside the app: press **?** in the top bar.

![The app with the iron-on patch example open](docs/manual/overview.jpg)

## Contents

1. [Getting started](#1-getting-started)
2. [Start from: quick starts, objects and examples](#2-start-from-quick-starts-objects-and-examples)
3. [Make: the object itself](#3-make-the-object-itself)
4. [Art: pictures and text](#4-art-pictures-and-text)
5. [Colours: your filaments and your printer](#5-colours-your-filaments-and-your-printer)
6. [Paint: colouring a whole model](#6-paint-colouring-a-whole-model)
7. [Export: checks and files](#7-export-checks-and-files)
8. [The 3D view](#8-the-3d-view)
9. [Saving, opening and sharing](#9-saving-opening-and-sharing)
10. [Easy reading](#10-easy-reading)
11. [Keyboard shortcuts](#11-keyboard-shortcuts)
12. [Printing tips](#12-printing-tips)
13. [When something goes wrong](#13-when-something-goes-wrong)
14. [Privacy](#14-privacy)

## 1. Getting started

Open `index.html` in a recent browser (Chrome, Edge, Firefox or Safari). That is the whole install. Keep the file anywhere you like; it works from your desktop or a USB stick. The first time, it needs the internet for a moment to fetch three small code libraries.

The screen has five areas:

- **The top bar.** The five tabs, **Make · Art · Colours · Paint · Export**, then Undo and Redo, **Aa** (Easy reading), light or dark, Settings, **?** (this manual), About, and **Download files**.
- **The page icons** down the left edge. Each tab's settings are split into pages; click an icon to open that page. The first icon of every tab holds the everyday settings.
- **The panel** next to them, with the settings of the open page. Every slider has a **↺** button that puts it back to where it started, and every page has **Reset this page** at the bottom. The **🔊** button reads the page aloud.
- **The 3D view** in the middle: the model as it will print, sitting on your printer's bed. The line at the top says its size and whether it is ready to print.
- **Start from** on the right: every quick start and every object, each with a picture of what it makes.

The line along the bottom says what the app is doing. Click it to see a log of everything that happened.

### On a phone or tablet

Leterlabs Studio works on phones and tablets too. On a narrower screen, or with bigger text from **Aa**, the layout changes to fit:

- **Start from** becomes a button in the top bar. It opens the quick starts and objects over the page, and closes once you have chosen one (or with **✕**).
- The less-used buttons in the top bar (Redo, **Aa**, light or dark, Settings, the manual and About) move into the **⋯** menu.
- The seven view buttons fold into one, **◱▾**.
- On a phone held upright, the model sits at the top and the settings scroll below it. The page icons run in a row between the two. **‹** hides the settings so the model gets the whole screen; tap any page icon to bring them back. Turn the phone on its side and the settings sit beside the model instead.
- In the 3D view, drag with one finger to turn the model and use two fingers to zoom and move it. While you paint, one finger on the model paints and one finger beside it turns the model; two fingers zoom and move it, and **✋ Move** (bottom left of the view) frees the view until you press it again.

A computer is still the easiest place for detailed work, but every setting, and **Download files**, is within reach on a phone.

### Your first print in five steps

1. Click a button under **Start from**, for example **Iron-on patch**. A finished example appears.
2. On the **Art** tab, add your own picture. It takes the example's place, with the same settings.
3. On the **Colours** tab, choose your printer and set the filament colours to the spools you have loaded.
4. On the **Export** tab, read **Before you print**. Fix anything red.
5. Press **Download files**. Open the 3mf file from the zip in your slicer and print.

## 2. Start from: quick starts, objects and examples

The **Start from** sidebar has two kinds of button.

- **Quick starts** set everything up for one product: the object, its size, the filaments that suit it and a tip on how to print it. *Car badge*, for example, makes a 95 × 32 mm plate and reminds you that PLA softens in a hot car.
- **Objects** are the makers behind the quick starts: a flat shape, a name plate, a jigsaw, a lithophane and so on. Choosing one keeps your pictures and colours and changes only the object.

Finding things (new in 0.69):

- **Find** at the top: type what you want to make (*keychain*, *box*, *lamp*, *arrow*) and only what matches stays. **Enter** opens the first one.
- The **chips** under it show one kind at a time: **Names and signs**, **From a picture**, **Gifts and décor**, **Electronics**, **Workshop
  and repair**, **Hobbies and outdoors**, **Basic shapes**, or **From the workshop**: the maker's own projects (the flower lamp, the bird
  house, the arrow nocks, the fume extractor (new in 0.71) and, new in 0.70, their boxes, below). **All** shows everything again.
- **From the workshop's boxes** (new in 0.70) are the maker's own project boxes, exactly as they made them, to print or to change:
  - **RGB lamp controller**: the box for their ESP32 RGB lamp controller ([Retr0Plus95/ESP32-LED-RGB-](https://github.com/Retr0Plus95/ESP32-LED-RGB-)),
    171 × 91 × 50 mm, a 90 × 70 mm board on M2.5 posts, the IR receiver, a status light and the on/off button in front, USB, 12 V and the
    LED strip's cable at the back;
  - **Bench supply (left)** and **(right)**: the two halves of their four-channel bench supply's case
    ([Retr0Plus95/FOUR-CHANNEL-PSU](https://github.com/Retr0Plus95/FOUR-CHANNEL-PSU)), each 151.5 × 222 × 122 mm, bolted together round a
    big opening where they meet: the display, the channels' knobs, buttons and lights, the openings for four screwed-on output plates, the mains inlet, the switch and
    two fans. Each half and its lid print on a plate of their own (they don't fit a 256 mm bed side by side). Search *psu* or *esp32*.

![The owner's three boxes: the RGB lamp controller's box, and the bench supply's left and right halves with their lids](docs/images/workshop-boxes.jpg)
- **Recently** at the top lists what you opened last in this browser, and the newest objects carry a **New** badge.
- **Small pictures** (Settings) puts three to a row.

![The Start from sidebar, each button with a picture of its example](docs/manual/start-sidebar.jpg)

### The examples

While you have no pictures of your own, every button opens with a finished example, so you can see what it makes before you start: a mountain patch, a winged car badge, a Christmas bauble, a pixel-art cat, a circuit board with an LED heart, a hot-air balloon jigsaw, a lighthouse lithophane, a phone case with a retro sunset, a black and gold business card, and more. The example's picture is marked **Example** on the Art tab.

- **Add your own picture** and it takes the example's place, with all the same settings. On a phone case or a project box, your picture goes onto the back or the lid, just as the example did.
- The example also picks **filaments** that match its picture, but only while you have not changed them yourself. Undo (Ctrl+Z) brings your old colours back.
- The vase and the planet show off the **Paint** tab instead: their colours are painted on, and you can change or clear them there.
- A phone case, the project boxes and a business card carry their picture on the side that prints on the bed, so they open **turned over** to show it. A phone case also turns over by itself whenever you put a picture in its back. The **⟳** button above the model turns it back, and the case stays that way until you open something else.

The example pictures are free to use under the MIT licence, like the rest of the app.

### What each quick start makes

| Quick start | What it makes | What you add |
| --- | --- | --- |
| Name keychain | A name with a border, a ring hole and charms | Type a name; optionally a small picture beside it |
| Business card | A card the size of a bank card, with a QR code and, if you like, an NFC tag inside | Your name and details; optionally a logo |
| Double-sided tag | A tag that reads from both sides | A name |
| Iron-on patch | A thin, flexible badge to sew or iron on | A logo or drawing |
| Car badge | A long badge for a car or a bike | A logo |
| Ornament | A round bauble with a hanging hole | A picture |
| Tea light | A lantern to put over an LED tea light | A silhouette, or a photo as a glowing relief |
| Plastic canvas | A square-by-square mosaic, like cross-stitch | A small picture or pixel art |
| Bobble head | A head on a spring neck and a body | A face |
| Cookie cutter | A cutter that follows a picture's outline | A silhouette |
| Trace a part | A copy of a flat part from a photo of it | A photo of the part on white paper |
| Lightbox | A backlit picture panel with a frame and stand | A photo or drawing |
| Circuit board | A decorative board with raised copper | A schematic or PCB screenshot |
| Photo frame | A frame with a picture on its border | A small picture or words |
| Frame for a photo | A frame for a 10 × 15 cm photo, with a back panel, a stand and keyholes | Your photo, printed at 10 × 15 cm |
| Jigsaw puzzle | A puzzle that prints in one go | A picture |
| Kids' puzzle | Twelve chunky pieces in a tray | A bold picture |
| Lithophane | A picture that appears when light shines through | A photo |
| Lithophane lamp | A lithophane cylinder for an LED tea light | A wide photo |
| Project box | An electronics box with a screwed lid | Optionally a logo for the lid |
| Power bank box | A box for 18650 cells and a charger | Optionally a logo |
| PSU box | A box for a mains power supply module | Nothing |
| Raspberry Pi case | A case with standoffs for a Pi | Nothing |
| Phone case | A TPU case for one of 75 phones | Optionally a picture for the back |
| Gear pair | Two spur gears that mesh, with shaft holes | The number of teeth and the tooth size |
| Bolt and nut | A threaded bolt and a nut that screws onto it | A metric size, or your own |
| Replacement knob | A knob for a D-shaped or round shaft | The shaft's size, from calipers |
| Light-up letters | Hollow letters for an LED strip, with faces that drop in | Your text |
| Neon sign | A channel for LED neon strip along each letter, on a board | Your text (capitals and digits) |
| House number | Solid numbers with keyholes in their backs | Your number |
| Photo relief | A plaque whose surface rises with a photo, from AI depth | A photo of a face, a pet or a place |

## 3. Make: the object itself

The **Make** tab holds the settings of the object you chose: its size, shape, thickness, holes and everything particular to it. The first page, **Basics**, has the ones most people need. The other pages hold the rest; a short line at the top of each page says what it is for.

At the bottom of the Basics page:

- **Object filament** says which of your filaments the object prints in.
- **Change the object** opens the Start from sidebar.
- **Size and mirror** scales the whole model, or mirrors it. Paint stays on the same spots when you do.

An imported model has its own **Scale (%)** on the Make tab. Changing it is instant, even on a big model: the paint and any pictures or text on it grow and shrink with it.

**Cut it flat** (an imported model's Make tab) cuts off the bottom of the model so it stands on a flat face: handy for a bust, or a figure on round feet. Set how much as a share of the model's height; the line under the slider says how many millimetres that is at its size. Paint and pictures stay where they were on the model. The first time, the app downloads its cutting tool (0.6 MB, checked before it runs).

Some objects in brief:

- **Name plate and keychain.** 34 lettering fonts, charms (♥ ★ and any emoji) on either side, a picture beside the name, raised or engraved letters, the name curved up to 120° either way (into an arch, or the other way into a smile), a top layer in a second colour, and a mirrored name set flush into the back for double-sided tags (it prints in the first layers in its own filament, so the tag lies flat). The ring hole keeps clear of the letters on both faces: it moves out a little when the name starts or ends with a straight-sided letter. **A keychain for every name** on the Export tab makes one per name from a list.
  - **Second line**: a surname (or anything) under the name, smaller. Set its size as a share of the name's, and the gap between the lines. In **A list of names**, write `Emma | Svensson` to give that name a second line.
  - **Credit on the back**: a short line of text on the back, such as your website or shop, for keychains you give away. It is mirrored, so it reads when the tag is turned over. **In a colour, flush** prints it in the first layers in a second filament, face down on the bed; **Engraved** cuts it into the bottom. It shrinks to fit inside the plate's edge and clear of the ring hole, and moves aside from the middle of the name if it fits better there; the slider says when it was made smaller. A double-sided tag has its name on the back, so it takes no credit.
  - **Something on the back too** (a double-sided tag): the name mirrored, or **your own text**, such as "If found, call…" or a second name, in the name's font. Either is set flush into the back in its own filament, so the tag lies flat. Your own text is as big as the name or smaller, until it fits 1.2 mm inside the edge.
  - **Magnet**: a round pocket in the back for a 5 to 12 mm neodymium magnet, so the name sticks to a fridge, a whiteboard or a toolbox. The pocket opens on the bottom, 0.3 mm wider and 0.2 mm deeper than the magnet: press it in after printing with a drop of glue. One or two magnets, placed where the plate is deepest, clear of the edge, the ring hole and any letters on the back. The panel says when the plate is too thin or too small for the one you picked.
- **Photo frame.** A frame of your size with a picture on its border, or a frame **for a photo**: pick the photo's size (wallet, 9 × 13, 10 × 15, 13 × 18 cm, A6, A5, square or your own), upright or sideways.
  - The frame is the photo plus the width you choose round it. The window shows the photo less the overlap you set (4 mm hides its edges).
  - It prints face up. The photo and a clear sheet (1 mm acrylic or 0.5 mm PET, cut to the photo's size, or none) go in from the back, then the **back panel** presses in after them. The notch at the bottom of the pocket lets you lift the panel out with a fingernail.
  - The window's edge is bevelled at 45°, like a mount board, which is also why nothing needs support.
  - **A stand**: a leg that plugs into a socket on the back panel, printed in the frame's window. **Keyholes**: two raised blocks on the panel to hang it on two screws.
  - A frame without a photo, a plaque and a sign on a board can each have **a stand to hold it up**: a low base with a slot their bottom edge slides into, leaning back 10°.

  ![A frame for a 10 × 15 cm photo with its back panel and stand; a plaque and a desk sign, each with its stand](docs/images/frames-stands.jpg)
- **Photo to 3D tracer.** Photograph a flat part on plain paper, shot from straight above. Give one real measurement, or let the sheet of paper be the ruler. Round holes become true circles. The outline also downloads as SVG and DXF.
  - **Edges** (step 5): a **chamfered** or **rounded** top edge, nicer to hold; a **bottom chamfer** (0.3–0.5 mm) so the first layer's squish doesn't make a fitted part too big; and **Countersink the round holes**, so flat screw heads sit flush (a screw's clearance hole, M2 to M4, takes that screw's head; any other round hole widens to twice its size). For the shape on its own, in one colour.
- **Lithophane.** Flat, curved or a cylinder, with a rectangle, arch, oval or heart outline. The **test strip** prints steps from 0.6 to 3.2 mm, so you can choose thicknesses for your filament.
- **Jigsaw puzzle.** Choose the number of pieces, the style of the knobs and the gap. **Shuffle** draws a new cut. A frame or a tray can print with it. A strip of a picture's colour thinner than the nozzle takes the colour beside it, so it doesn't print as a sliver. That includes a strip left where a cut runs close to a colour's edge.
- **Project box.** Openings for USB, buttons, switches, fans, displays and pilot lights, each with an optional engraved label. Screwed, magnet or sliding lids. Rectangular, round (with a twist-on lid), hexagonal, octagonal, with a sloped top, or a clamshell (new in 0.57). **Fit test** prints a small box with one of each opening, to try before the real thing; **The holders, on a card** (new in 0.55) is the **calibration card**: every way a box holds a part, each in three sizes (1 the tightest, 3 the loosest, 2 your printer's fit now), labelled on the card: cradles with crush ribs, with snap clips and with the rim alone (push the two 25 × 18 mm tiles in), snap pins (push the plate with the hole over them), heat-insert holes, a scrap of wall with sideways screw standoffs, and strap loops for your strap. Print it in the filament you will use for the box, try each, then pick the one that fitted best on each row under **Which fitted best?** (1, 2 or 3). Your printer remembers the picks (this browser keeps them for every new project, and a project file carries them), and **every box after uses them**: the room round a board, how hard the ribs and clips grip, the snap pins, the screw and insert holes and the strap loops. None fitted just right? Pick the closest, press **Make a new card round my picks** and print that one: each card moves on from the last. The small test box has **Keep these gaps for every new box**, so its lid gap and openings' clearance become where every new box starts. All of them are numbers too, on the Colours tab under **Fits (from the calibration card)**.

    ![The calibration card: three sizes of each holder, labelled 1 to 3, and its tiles in front](docs/images/box-calibration.jpg)

  - **Start from a recipe** (new in 0.55): a whole box in one click, from eight: a weather station, an ESP32 sensor box, a bench power supply, an LED strip controller, a Raspberry Pi server, a guitar pedal, and a bird house camera in two boxes: **Bird house battery** (an 8000 mAh 126090 LiPo on strap loops, a TP4056 charger with its USB-C through the wall, an MT3608 boost to 5 V, a cable gland to the camera box, and a flat floor to stand on the bird house's floor) and **Bird house camera** (an ESP32-CAM in snap clips, its camera in a holder in the lid with a small dome motion sensor beside it, so the sensor's wire stays in the camera box; the lid faces the nest, and one keyhole in the floor hangs it on one screw). Both have a gasket and rounded edges (changed in 0.62.9: the battery box had screw ears and the motion sensor). Each comes with its boards arranged, its openings on the faces that suit them and labelled, and a lid, walls, feet and mounting to match. Undo puts your box back.

    ![The bird house camera box: the ESP32-CAM in snap clips in the box, and the lid with the camera's frame and the motion sensor's hole beside it](docs/images/box-birdhouse.jpg)
  - **Describe your project** (new in 0.43) fills the box in from a few words: type what goes in it ("ESP32, a 4-channel relay, LM2596 buck converter, OLED, two buttons, 60 mm fan, cable gland") and press **Fill it in from the words**. Each part is matched to a board, module or opening; the boards are arranged in the smallest box that fits your bed, the box grows for its openings, and each opening goes on a sensible face (screens in the lid, where they print without support; fans and vents on a side; sockets and glands at the back; the rest on the front), moving to the next face when one is full. It says what it found and what it didn't recognise. The ready-made buttons (**ESP32 sensor box**, **Relay controller**, **Fan-cooled box**, **Battery LED controller**, **Bench power supply**) fill the words in for you. With **AI help** set up (see [AI help](#ai-help)), **Plan it with AI** also picks faces, levels and a lid icon. It starts the box's boards and openings again; Undo puts them back.

    ![Describe your project: a box filled in from one line of words](docs/images/describe-box.jpg)
  - **Plan of the inside** (new in 0.54, its own page): the box seen from above, to scale, one floor at a time (**Floor**, **Level 1**…). Every board, module and battery is drawn with its name, its screw holes and its ports; round it the corner posts, a level's posts or brackets, dividers, cable channels, and the openings as orange marks in the walls (and dashed on the floor). A part with something to fix is red; one on another floor is dashed.
    - **Click a part** to pick it: its size, its problems and its settings come up under the plan (across, front to back, turned, which floor, Centre it, Duplicate, Remove).
    - **Drag it** to move it, in 0.5 mm steps. With the plan picked, the **arrow keys** move it 1 mm (**Shift**: 5 mm), **R** turns it, **D** copies it beside it, **Delete** takes it out and **Escape** lets go.
    - **⤢ See it bigger** opens the plan in a window. The picked part is amber in the 3D view too, and each part has its **name over it** there (switch it off on the plan's page or the Inside page). Picking a part in the 3D view (with ✋ Move things) picks it in the plan.

      ![The plan of the inside: an Arduino Uno with its holes and ports, a relay, a buck converter and a battery, the corner posts, a divider and the openings in the walls](docs/images/box-plan.jpg)
  - **Browse the parts, with pictures** (Board mounts) and **Browse the openings, with pictures** (Openings): every board, module and battery drawn from above at one scale (so a XIAO looks small beside a power supply), with its screw holes, its ports, its size, how tall it stands and how it's held; every opening drawn as the hole it cuts. Search and pick a group at the top. **Add to the box** (where there is room), **As the main board**, or **Add** an opening on the face chosen at the top. The window stays open, so you can add several.

      ![The parts catalogue: relay modules drawn to scale with their sizes, Add to the box and As the main board](docs/images/box-parts.jpg)
  - **Boards on a wall or under the lid** (new in 0.55): any board with screw holes can be **Mounted on** the front, back or a side wall, or under the lid, instead of the floor. It stands on standoffs from that face: on a wall they lie sideways as the wall prints, so each is a teardrop pointing down with a pointed top inside its screw hole (no support); under the lid they stand up as the lid prints. **Its parts face into the box**, or **the wall** (or **the lid**) for a screen or LEDs behind a window: **Cut a window in front of it** adds a window the board's size, and a board from KiCad gets **Cut holes for its LEDs, buttons and knobs** in front of each. Along the wall and the height of its middle place it. A board on a wall is drawn in the plan and the 3D view, and anything it runs into is named (a part under it, a level, the corner posts).

    ![A Raspberry Pi standing on the back wall of a box on four sideways standoffs, seen in the 3D view with the parts named](docs/images/box-wall.jpg)
  - **Wiring** (new in 0.55, its own page): say what connects to what, from a part or an opening to another, with a pin name at each end (5V, VCC, IN1…) and a colour. Each wire is drawn in the plan along the floor and through the levels' cable passes, with a length to cut (10% and 20 mm to spare); the page totals each colour. The download has `wiring.txt`, and How to put it together points to it.

    ![The plan with five wires: from a barrel jack to a buck converter and on to an Uno, the Uno to a relay, and up to a Pi on the back wall](docs/images/box-wiring.jpg)
  - **Import a board (KiCad, EasyEDA, Eagle)** (KiCad new in 0.55, the others in 0.56, Board mounts): pick a `.kicad_pcb`, an Eagle `.brd` or an EasyEDA Standard `.json` (the PCB saved as JSON). Each is read the same way. Its outline (Edge.Cuts), its mounting holes (MountingHole footprints, or unplated holes of 2.5 mm and more), the connectors at its edges (USB, barrel jack, RJ45, HDMI, audio, SD, SMA) as ports, and its LEDs, buttons, knobs and switches as panel parts become a board of its own, kept in the project. It goes in as the main board (with its port openings) or beside it. Set how tall its parts stand under Board mounts.
  - **The parts' real shapes** (new in 0.55): common boards (Uno, Mega, Nano, Pi, ESP32 DevKits, relay modules, the LM2596 and the L298N) have their sockets, headers, relays, capacitors and heatsinks drawn in the plan, the catalogue and the 3D view, and checked one by one: an Uno's USB-B socket reaching past its edge into the next part is named, and a level's bracket over the low end of a Pi is fine where one over its USB sockets is not.
  - **Heat and air** (new in 0.55, its own page): how warm each part runs (typical, in watts: change it for yours), how much a closed box sheds through its walls, the open area of its vents and grilles, and what it needs: about 3 cm² of vents per watt over that, half low on one wall and half high on the other, or above 15 W a fan. **Add the vents** sizes them from their real open area; **Add a fan instead** puts a fan high on one side and a vent low on the other. Rules of thumb, not a simulation.
  - **Shape** (new in 0.57, under the box's size): **Rectangle**, **Round**, **Hexagon**, **Octagon**, **Sloped top** or **Clamshell**. A shaped box is laid out as any box is (openings, labels, boards, the checks), then its walls, top and lid are made as solids by the cutting tool (0.6 MB, downloaded once, as for engraved art), and every opening and label is cut square to its own face, so a round hole stays round on a round wall and a label follows the curve. Picking **Round** gives the box a lid that twists onto a neck at the top of the wall; since 0.62 any opening reaching that neck is lowered to clear it when there's room, and the app says which.
    - **Round**: picked first, it is made as wide as it is deep, with a **twist-on lid**: it screws onto a neck at the top of the box (a 4 mm thread, 3 mm on a small box, its flanks at about 42°, so neither part needs support; the lid has grip ridges round its edge, and the lid gap is the thread's). Make the width and depth different for an **oval** box (with a press-fit or screwed lid). Openings can't reach up to the neck.
    - **Hexagon**: flat at the front and back, pointed at the sides (the width that makes it even is given under it). An opening on the left or right goes on one of the two faces either side of the point: one across the point is left out, saying so.
    - **Octagon**: a rectangle with its corners cut off (**Corners cut off**, 0 for even sides). Openings sit on the four long sides.
    - **Sloped top** (a console): set the **Height at the front**; the top slopes up to the box's height at the back, 40° at most. The lid lies on the slope and prints face down; its openings, labels, screws and countersinks are square to it, and the screws go into posts that lean with them. Openings on the walls that run into the slope are pointed out.
    - **Clamshell**: two halves meeting on a lip half the wall thick (**Height of the lower half**; the lid's lip height sets the lip). Each prints open side up. A screwed one takes screws from under the floor, through the lower half's posts (their heads in pockets with 45° roofs) into the upper half's.
    - On a round, hexagonal or octagonal box a wall opening's place along the wall is measured round it from the middle of its side, and the **Plan of the inside** draws the shape. What only a rectangle's walls carry (levels, dividers, cable channels, mounting ears and loops, boards on a wall, rain hoods, clear windows, inlaid art, the magnet and sliding lids) is listed as left out; art on these boxes is engraved, and rubber feet and magnets under the floor go in the shape's corners. If the cutting tool can't be downloaded the box is shown as a rectangle, saying why.
    - **The style on a shaped box** (new in 0.61): the band of another filament and the grooves or hexagons follow a round, hexagonal or octagonal box all the way round, evenly spaced with no seam, kept clear of the openings, their labels and art, off a hexagon's or octagon's corners and below a twist lid's neck.

      ![A round box with a gold band and grooves, and a hexagonal one with hexagons and a red band](docs/images/box-shape-style.jpg)

    ![The six shapes: round with a twist-on lid, a hexagon, an octagon, a sloped console, a clamshell and a rectangle](docs/images/box-shapes.jpg)
  - **Style** (new in 0.55, its own page): a **chamfered** or **rounded** lid edge (the lid's outer top edge, in 0.2 mm steps; rounded prints best up to 2 mm), **grooves** or **hexagons** cut into the walls round the openings and labels (pointed tops, so no support), and **a band of another colour** inlaid round the box at the height you choose.
  - **The plan's tools** (new in 0.55): drag an opening along its wall (or anywhere on the floor) and pick it to see its settings; the picked part shows its **distances** to the walls and its nearest neighbours; a dragged part **snaps** to the others' edges and middles, 3 mm from them, the walls and the middle (hold **Alt** to drag freely); **Tab** and **Shift+Tab** step through the parts and openings. A part on a wall slides along it with the arrows that point along it, and goes up and down with the other two (and Page Up, Page Down).
  - **Room for what you add** (new in 0.54): the box's size behaves sensibly when you add things.
    - **Grows to fit what I add** / **Stays this size**, under the size fields. Growing, a board, module or opening that doesn't fit makes the box bigger **on the side it needs, by just enough**; what's already in it keeps its place against the walls (the box stays centred, so the numbers shift by half the growth). Staying, it is left out with a warning.
    - A new board or module goes **where there is room**: either way round, on the floor or a level, clear of the other parts, the corner screw posts, a level's posts or brackets, dividers and cable channels. Only when nothing is free does the box grow. **Duplicate** puts a copy beside the part.
    - **Inside sizes** (beside **Outside sizes**): type the room your parts need; the walls and the floor are added.
    - **Shrink to fit what's in it**: the smallest box round everything where it is, without rearranging it (use **Arrange it for me** to pack it too).
    - The box's problems are listed together at the top, with **Make it all fit**: every part that sticks out gets room, and every opening off its face or on top of another moves or gets room, even with **Stays this size** (you asked for it). Since 0.55 it also lowers an opening that reaches behind the lid's lip (or makes the box taller when it cannot go lower), and moves a wall out when a switch's or a jack's body behind it meets a board. Since 0.64.1, a board on a wall that reaches down into the floor moves up the wall, and the box gets taller if it must.
    - **Board mounts** lists every part, its size, its floor, whether it fits, and how much of each floor is taken. Each part shows its own problems under it (on a screw post, over another part, under a level's post…). **Centre it**, and **Remove this board** for the main board (its port openings go too).
    - The main board's **port openings follow it** when it moves, turns, or is dragged, and after Arrange, keeping their labels. Picking another board swaps them for its own. A turned part that sticks out slides back inside if it can.
    - A wall full of openings grows along its length for one more. Levels are listed by height (a level raised over another swaps places with it, its parts with it), a new level goes over the parts under it (the box gets taller if it must), and a new divider splits the biggest room.

  - **Add an opening** lists about 150 parts in groups: ports and power, buttons and switches, lights, screens and meters, sensors and cameras, sound, fans and vents, and mounting and your own sizes. **Type in the search box above it** to find one: every word you type must match its name, its group or a word it's known by ("esp8266", "neopixel", "gland m20"). Enter adds the first match. Among them:
    - an ESP32-CAM or XIAO ESP32-S3 Sense camera lens, and a Raspberry Pi camera with its four screws;
    - (new in 0.55) **Camera holder in the lid** for an OV2640 (the ESP32-CAM's camera): the lens hole, and on the lid's inside a three-sided frame that holds the 8.5 mm square camera with its lens through the hole, open on one side for its ribbon cable (towards the front; **Turn** points it right). The frame prints standing up from the lid, so no support. Unclip the camera from the ESP32-CAM, slide it into the frame (a dab of glue holds it) and the board can sit anywhere below on its cable. It shows in the 3D view; the box says when the frame would touch the lid's lip or a board's parts;

      ![The camera holder on the lid's inside: the lens hole in a three-sided frame](docs/images/box-camholder.jpg)

    - motion sensors: the HC-SR501 dome with its two screws, and the small AM312 / HC-SR505;
    - the HC-SR04 distance sensor's two eyes;
    - a USB-C charging board's port (TP4056 and IP5306 type), a DC jack on a board, XT60, a 3.5 mm audio jack and an SMA antenna socket;
    - slide switches, rotary encoders, key switches, a thumb joystick, big arcade buttons and M12 toggles;
    - small OLEDs, TFT screens, an 8×8 LED matrix, 4-digit displays and a volt and amp meter;
    - light, IR, temperature and microphone holes, and a speaker or buzzer grille of small round holes;
    - (new in 0.39) USB-B, mini-USB, micro- and mini-HDMI, stacked USB-A, full-size SD, keystone jacks, RJ11, D-sub 9, 15 and 25 and XLR with their screws, 6.35 mm jacks, RCA, BNC, F and N antenna sockets, GX12/GX16 and M8/M12 connectors, fuse holders and an IEC inlet with fuse and switch;
    - 19 and 25 mm buttons, a 24 mm arcade button, key and rotary switches, a guitar-pedal footswitch, slide-potentiometer slots, a trimmer screwdriver hole and a reset pinhole;
    - WS2812 LED rings (12, 16 and 24 LEDs, a window in four arcs so the middle stays joined), an LED stick, an LED strip window, light pipes and an 8×32 LED matrix;
    - e-paper (1.54 to 4.2-inch), small ST7789 and ILI9341 TFTs, a round GC9A01, a 3.5-inch TFT, a 128×64 LCD, a 5-inch HDMI screen and the Raspberry Pi 7-inch touch screen;
    - gas, waterproof distance, laser distance, light and gesture sensors, a MEMS microphone hole and a sensor vent; speakers from 40 to 77 mm and a piezo disc;
    - PG and metric cable glands, a grommet and zip-tie slots.
  - **Round holes in the walls** (Print and colours page): **Round**, **Pointed top** (a 45° teardrop point, so the top never sags) or, new in 0.55, **Pointed, cut flat**: 45° sides and a flat top just 1 mm over the circle, a short bridge, so it prints without support and a cable gland's flange or a sensor's lip still covers it all round. Use it for boxes outdoors. New boxes start with it (since 0.62), so their round holes need no support.
  - **A board from a photo** (new in 0.56, Board mounts): for a board with no file: a photo of it from straight above (on a cutting mat, or beside a ruler). Click two opposite corners, type its real width and depth (measure with a ruler), then click each mounting hole's middle (and pick its screws) and each port where it meets the edge (pick which). **Make the board** puts it in the box as a board of your own; save it to your parts to use it again.
  - **Your parts** (new in 0.56, Board mounts): **Save “…” to my parts** keeps an imported board in this browser, and **Save my measured board to my parts** keeps the one you typed the size and hole spacing of (**My own board**). **Add from my parts** puts a copy into any project (the project keeps its copy, so it opens anywhere); **Remove it from my parts** takes it out of the list.
  - **For a button or an LED on a board behind a wall or the lid** (new in 0.56), on the opening's settings: **Print a plunger for it** (a tactile button cap opening) makes a printed button that goes through the hole: a cap 1.5 mm proud outside, a flange inside that keeps it in, and a stem as long as you say to the switch. **Print the light pipe** (a light pipe opening) does the same as a rod in your clear filament. Both print standing up, in front of the box. **A clear window in it** (LEDs, lights and screens) fills the outside 0.8 mm of the hole with your clear filament, printed with the box or the lid in one go: it lets the light through and keeps dust out. The filament: one named clear, transparent or natural; else the box's, so load one.
  - **Flexing button in the lid** (new in 0.56, an opening): no hole: a slot 0.8 mm wide round three sides frees a tongue (9 × 16 mm, yours to change) that bends when you press it, and a nub under its tip presses the board's button (say how far). Thin lids and PETG bend best.
  - **Scale round the knob** (new in 0.56, for a pot, an encoder or a rotary switch): ticks, **0 to 10** or **MIN to MAX** cut round it over 270°, just outside a knob of the size you give. Left out with a word when it would run into something.
  - (new in 0.55) **What a part takes up behind the wall:** switches, jacks, sockets, pilot lights, buttons, pots and motion sensors have a typical body depth. It is shown in the 3D view as a block behind the opening, and the box says when one meets a board (a rocker switch's body is about 20 mm deep). **Make it all fit** moves that wall out by enough. Since 0.62.9 the same goes for parts in the lid, hanging down from it (a motion sensor's body is about 20 mm long): **Make it all fit** first slides such an opening beside the board, and makes the box taller only when there's no room. A board's own ports (added with **Add this board's ports**) are part of the board and not counted.
  - Sizes are for typical parts, and the clearance on the Print and colours page is added on top. Modules differ between makers, so measure yours with calipers; the screens marked "check yours" vary most. A microwave radar sensor (RCWL-0516) needs no hole: it sees through plastic.
  - **Board mounts** holds the electronics (new in 0.39: over 60 boards and modules, with a search like the openings):
    - Arduino (Uno, Leonardo, Mega, Due, Nano, Micro, Pro Mini, MKR), Raspberry Pi (5/4/3, 3 A+, Zero, Pico), ESP32 and ESP8266 boards (DevKits, S3, C3 SuperMini, ESP32-CAM, XIAO, NodeMCU, D1 mini, T-Display), Teensy, STM32 pills, Feather, ItsyBitsy and micro:bit;
    - LiPo pouches from 110 to 8000 mAh, among them the 126090 (8000 mAh, 60 × 90 × 12.6 mm, about 94 mm long with its protection board; new in 0.55);
    - modules: buck and boost converters, TP4056 and power-bank boards, battery protection boards, Mean Well LRS power supplies, relay modules (1 to 8 channels), L298N, TB6612, stepper drivers, MOSFET and servo drivers, HX711, RTC, SD card, RFID and NFC readers, GPS, MP3 player, amplifiers, sensors, radios; and batteries (new in 0.45: 38 of them): LiPo pouches from 110 to 8000 mAh (the wide 805060, 906090 and 1260100 too), RC LiPo packs from 2S 1300 to 4S 5000 mAh, 18650 holders for 1 to 4 cells, 21700 and 26650 holders, AA (1 to 6 cells), AAA, C and D holders, 9 V and 12 V 23A, coin-cell holders and 12 V lead-acid batteries.
    - A battery lies in a **strap tray**: a low rim round it, with a gap where each strap passes, and slots through the floor (or the level) either side, for a 20 mm hook-and-loop strap round it (zip ties for a small one). **Through loops (floor closed)** (new in 0.54) stands a loop on the floor each side instead: the strap runs under the battery and through both, so the floor stays closed (a splash-proof box with a gasket). The loops' roofs are 45° gables, so they print without support. **Corner cradle** holds it by its edges instead. Measure yours: battery sizes differ between makers.
    - A board with holes sits on **standoffs** under them. One without holes (most small modules, and boards whose holes differ between makers) sits in a **cradle**: a seat under each corner and a low rim all round it (new in 0.46: one rim with rounded corners and a finger gap in each long side, instead of four L-shaped corners), 0.3 mm clear, so it drops in. A small pocket at each inside corner keeps the board's sharp corner from catching. **By its edges** uses a cradle for a board with holes too. In front of an opening in the wall beside the board, the rim, its rib and the seat under that edge are left out (new in 0.62.7), so a plug reaches a port on the board's edge, above the board or under it. Those marked "check yours" vary between makers: measure yours, and use **My own board** if it differs.
    - **How it's held** (new in 0.53), for a board in a cradle: **Snug fit (ribs)**, the default, puts small ribs inside the rim that press 0.15 mm into the board's edges, so it pushes in and stays without glue (they taper at the top to guide it in); **Snap clips** puts a springy clip in the middle of each long side whose 45° hook clicks over the board's top edge (PETG springs best); **Loose** is the rim alone, for a dab of glue. A board on standoffs has **Screws** or **Snap pins (no screws)**: printed split pins that squeeze through its holes and click over it, so there's nothing to buy.

      ![An ESP32 in a cradle with ribs, a relay held by snap clips, and a Raspberry Pi on snap pins](docs/images/grips.jpg)
    - **Add another board or module** puts more in the same box (up to 12), each with its own position, height and standoffs or cradle, where there is room (see Room for what you add). Two that take the same place are named.
    - **Add this board's ports** (Arduino Uno, Leonardo, Mega, Raspberry Pi 5/4/3, 3 A+, Zero, Pico, Nano, ESP32 and ESP8266 boards, XIAO, Teensy, STM32, Feather, TP4056) slides the board against the walls its ports face and adds an opening for each port, at the height the board puts it. Check them against your board: makers move ports about.
    - **✋ Move things with the mouse in the 3D view** (new in 0.52): switch it on (Board mounts, the Art page, or a level with posts where you put them) and drag a board (on its own floor or level), a word, icon or picture on a wall, or a post you put. It follows the pointer in 0.5 mm steps and the box is rebuilt as you go; drag anywhere else to turn the view as usual. The numbers on the panel change with it, and Undo puts it back.
    - **Arrange it for me** (new in 0.42) lays them all out for you. **Arrange it for me (smallest box)** packs every board and module on its floor or level, 3 mm apart and clear of the corner screw posts, with the main board against the walls its ports face (its port openings move with it), then makes the box as small as that allows while still fitting your printer's bed. **Arrange in this box** keeps the box's size, or tells you it is too small. Undo puts everything back.
  - **Inside: levels and dividers** (new in 0.40):
    - **Show the parts inside** draws each board, the room its parts take (a relay's cube, a heatsink, a USB socket) and its ports see-through in the box. They aren't printed. The box warns when parts reach the lid or the level above, and names a port with no opening in front of it.
    - **Add a level** puts in a second floor (up to three): a shelf at the height you set, printed flat as its own plate. It can have a slot for cables and air slots. Put extra boards on it with **On** in Board mounts. **It is held by** (new in 0.46):
      - **4 posts in the corners**, screwed (M3 self-tapping). The first level's posts stand on the floor; a level above stands its posts on the level under it, printed on that plate and 9 mm further in, clear of its screws;
      - **Brackets on the side walls**, screwed: a screw boss on each side wall under the plate, over a 45° slope, so nothing stands on the floor under it. **On the front and back walls** (new in 0.54) puts them there instead, clear of the corners, so the side walls stay free;
      - **Posts where I put them**: two to six posts, each where you type it, in the gaps between your boards;
      - **Ledges on the side walls**: 45° ledges it rests on, no screws.
      A board under a post or a bracket is named, and **Arrange it for me** keeps the boards clear of them; a post you put that a board ends up over is moved to the nearest free place (new in 0.54).
    - **Short lid posts** (new in 0.46, on the Lid page): **Short posts (floor free)** keeps only the top of each corner screw post, over a 45° cone into the corner, so a board can go right into the corner under it. Arrange it for me uses the corners too.

      ![A box with a Raspberry Pi in a cradle, a LiPo and two 18650 cells in strap trays, short lid posts and the screw brackets for a level on the side walls](docs/images/mounts.jpg)
    - **Add a divider** splits the box (up to four), across or front to back. The plate slides into grooves on the walls and the floor and prints flat. It can hold a fan (40 to 140 mm) and have a notch for cables. It stands up to the lid, or under the lowest level.
    - **Zip-tie anchors** are little bridges on the floor for tying cables down, along the back, the sides or all round.
    - **Floors 2 and 3** (new in 0.45): put the main board on a level with **On** under Board mounts (extra boards and batteries have their own **On**). Each level can have **Mounting holes**, 3.2 mm every 10, 15 or 20 mm wherever nothing else is, for M3 bolts and nuts or self-tapping screws, so anything screws on; **Zip-tie anchors** along its back; and its own way for **cables to the floor above**: a slot at the back, the front or a side, or a hole in each corner, small or large (for a plug or a bundle).
    - **Cable channels up the walls** (new in 0.45): **Add a cable channel up a wall** puts a C-shaped duct on the inside of the back, front or a side wall, printed with the box, from the floor to the top. Press the wires in and they stay tidy past every level; the levels are notched round it. Arrange it for me keeps the boards clear of it.
    - **Arranging in rooms** (new in 0.49): with dividers in the box, **Arrange it for me** puts each board inside a room, never across a divider. The main board goes in the room that touches the walls its ports face. **Arrange it for me (smallest box)** moves the dividers with the box, so a third stays a third; **Arrange in this box** keeps them where they are, or says the rooms are too small.
    - **Dividers on a level** (new in 0.49): **Stands on** puts a divider on a level instead of the floor. It stands in a groove printed on the level (two ribs along its line) and reaches up to the next level or the lid, which keep its top in place. Dividers on the same level lock together where they cross.

      ![A box arranged into three rooms: a buck converter and a relay in one, the ESP32 in the middle, a small converter and a LiPo in the third](docs/images/rooms.jpg)
    - **Rooms** (new in 0.45): **Make rooms in one go** sets up the dividers for two rooms (front and back, or side by side), three in a row or four in a cross. Dividers that cross lock together: each has a slot half way, one from the top and one from the bottom, so they slide into each other. **Cables pass under it**: a small or a large notch in the middle, a notch at each end, or none (a closed room).

      ![The box with a battery tray, two cable channels and a divider; level 1 with mounting holes, zip-tie anchors and cradles](docs/images/floors.jpg)
    - When it all doesn't fit one bed, each part goes on a plate of its own.
  - **Art, words and icons on the box** (new in 0.47): put a name, a word, any of the 54 icons or the Art tab's picture on any face: the lid, the floor, the front, the back or a side.
    - **Add words**, **Add an icon** or **Add the Art tab picture**, then choose the face, the size, where it goes (across and up from the middle of the face) and whether it is turned.
    - **Engraved** cuts it into the face (one filament; paint it in for contrast). **Inlaid** fills that pocket flush in another filament, smooth to the touch. **Raised** stands it out of a wall (walls only: the lid and the floor print face down, so there it is inlaid). Raised more than 0.8 mm, its underside steps back in at 45° (since 0.64.1), so it prints with the wall, without support.
    - The words use any of the app's fonts. The picture is split into your filaments like the lid logo.
    - Art that would cover an opening, or run off the face, is left out and the warning says why. **Copy** makes another one just below.
    - **Label every opening** names each opening that has no label yet (USB-C, HDMI, DC IN, ON/OFF, PUSH, LED…), engraved under it; change any of them on the Openings page.

      ![A project box with WEATHER inlaid in orange on the front, a sun icon, engraved USB-C and PUSH labels, a raised Wi-Fi icon on the side, and a cloud and Station 1 inlaid in the lid](docs/images/box-art.jpg)
  - **Floor, names and extras** (new in 0.48):
    - **Mounting holes in the floor:** 3.2 mm holes every 10, 15 or 20 mm wherever nothing else is (boards, posts, openings, channels, dividers, anchors), for M3 bolts or self-tapping screws, so you can screw in whatever you add later.
    - **Each board's name engraved on the floor beside it**, 0.4 mm deep, so every board goes back in its place.
    - **Covers for the cable channels:** a strip for each channel with a tongue that presses between its lips, printed flat.
    - **Spacers** (printed tubes, any height, for M2 to M4 screws) and **zip-tie mounts** that screw down, printed flat in front of the box.
  - **A finger pull** (on the Lid page): a notch in the top of the front wall, so a press-fit or magnet lid lifts off easily. The lid's lip has a gap over it.
  - **Gasket groove** (new in 0.51, a screwed or magnet lid, on the Lid page): a groove in the lid's inside face over the middle of the walls, for a 1.5, 2, 2.5 or 3 mm silicone or EPDM cord. The screws squeeze the cord onto the walls' tops, keeping out dust and splashes (not water under pressure). It needs walls at least the cord's size + 1.5 mm thick. What you'll need gives the cord's length.

    ![A lid seen from inside, with the gasket groove running round it over the walls](docs/images/gasket.jpg)
  - **A battery under a door** (new in 0.51): pick **Under a door** for a battery on the floor. It sits over an opening in the floor, on a printed door that screws on from underneath with two M2 screws into posts at its ends, so you change the battery without opening the box. The door sits flush in a recess and prints flat in front of the box. A door that would reach the walls, a floor under 1.6 mm, or a battery on a level gets a strap tray instead, with a note why.

    ![The floor from underneath: the recess and opening for a battery door, and the door beside it](docs/images/battery-door.jpg)
  - **Hinged at the back** (new in 0.50, a press-fit lid, on the Lid page): five knuckles along the back, three on the box and two on the lid, turn on a length of 1.75 mm filament pushed through them as the pin (trim it flush). They print without support: the lid's lie on the bed, the box's have a 45° slope under them. The top of the back is kept for them, so a back opening up there, or hanging tabs, strap loops or hooks on the back, are named. Add snap catches or a finger pull to keep it shut and lift it.

    ![A box with a blue lid on a hinge at the back: three knuckles on the box and two on the lid, on a filament pin](docs/images/hinge.jpg)
  - **Snap catches** (a press-fit lid, on the Lid page): four small 45° bumps on the lid's lip click into grooves inside the front and back walls, so the lid holds without screws. They need a lip at least 3 mm tall.
  - **My own battery or pack** (in the battery list): type its length, width and thickness and it gets a strap tray or a cradle like the others.
  - **How the lid is held** (Lid page): heat inserts, **Nuts** (new in 0.56: each corner post gets a pocket for an M2–M4 hex nut 3 mm under its top, open to the inside so the nut slides in, with a roof that steps in at 45°, so no support and no soldering iron), self-tapping screws, or no screws. **Print the gasket in TPU** (new in 0.56, with a gasket groove) adds a ring the cord's width to print in TPU and press into the groove, standing half the cord proud, instead of buying cord.
  - **Battery life** (new in 0.56, its own page, with a battery in the box): about how long the batteries run, from their energy (from each one's mAh and cells; type yours) and what the parts draw awake (the Heat page's watts) and asleep (typical deep-sleep draws; type yours). **Always on** or **Wakes now and then** (how many times a day, how long each time), what the box powers outside it (a camera box beside a battery box), and which part uses most of it. It counts 80% of the battery and a converter's loss. Rules of thumb: test with a USB power meter.

    ![The Battery life page: about 29 days on the 126090 LiPo, waking 20 times a day, with what uses most of it](docs/images/box-battery.jpg)

  - **Outdoors** (new in 0.56, its own page): everything a box out in the rain needs in one place: the gasket, **Round holes that seal** (pointed and cut flat), **Rain hoods** over the wall openings (a little 45° roof outside each, so it prints without support; one by one on the Openings page), **Add a breather vent** (an M12 membrane plug low on a wall: damp air out, water kept out) and **Solar panel in the lid** (five common sizes or yours): its outline cut 0.4 mm into the lid's outside to place it by, with a 5 mm hole under it for the wires; bed the panel in clear silicone.

    ![A box for outdoors: a rain hood over the motion sensor's dome, round holes that seal, a breather low on the front and screw ears](docs/images/box-outdoors.jpg)

  - **Cover over it, for plugs** (new in 0.62.8, each wall opening on the Openings page, for a box outdoors): a printed hood that screws on over a port with a cable plugged in, like an outdoor socket's. It has a roof, two sides down to the bottom of the box and a front that stops just above the lowest port, so you can still plug in; it is open underneath, so the cables leave downwards and rain runs off. Openings with a cover on the same wall share one. **Cover depth** (15–60 mm, 30 by default) is its room for a plug and the cable's bend. It prints roof-down beside the box without support, and two M3 self-tapping screws go through its tabs into ribs inside the wall (What you'll need lists them). A covered opening's label stays on the wall under it. The box must hang upright, floor down (hanging tabs or a strap, not screw ears on its sides), for the cover to open downwards.

    ![A box for a power bank with its plug cover printed beside it: a roof on the bed, two sides, a short front and a screw tab each side](docs/images/plug-cover.jpg)

  - **Templates and drawings** (new in 0.56, its own page): **Drilling templates (SVG)** draws each face with its openings at true size, as they are cut, with a red cross and the distances from the left and bottom (or front) edges at each opening's middle, and a 50 mm bar. Print it at 100% (not fit to page), check the bar, tape it on a bought box and drill. **The faces (DXF)** is the same for CAD or a laser cutter. The download has both, in cad/.

    ![Drilling templates: the front, back, left side and lid at true size, each opening with a red cross and its distances, and a 50 mm bar](docs/images/box-templates.jpg)

  - **A firmware starter** (new in 0.56, Wiring page): with an ESP32 or ESP8266 board wired up, an ESPHome file with a component for each part wired to it (relays, motion sensors and buttons, LEDs, a DHT or a BME280, the ESP32-CAM's camera); for other boards the pins as Arduino #defines. **Copy** it, or find esphome.yaml / pins.h in the download. Check every pin before you flash it.
  - **What you'll need**: a list of the screws (with their lengths), heat inserts, magnets, rubber feet, straps, fans and boards the box takes, worked out from the box as it is, and (new in 0.54) the parts that go in the openings: sockets, switches, screens, sensors, cable glands, an LED for each pilot light (a board's own ports aren't counted: they come with it). **Copy the list** puts it on the clipboard for your shopping list; **Copy for a spreadsheet (CSV)** as two columns.
  - **How to put it together** (new in 0.54): numbered steps worked out from the box: what to print, the heat inserts, magnets, gasket and feet, each board as it is held (screws, snap pins, clips, ribs, strap, door), the cable channels, the dividers (and their fans), each level with its boards, the lenses, the openings' parts, and the lid. **Copy the steps**; the download has them as `how-to-assemble.txt`, with What you'll need.
  - A board that gets warm (a power supply, a converter, a Raspberry Pi, a motor driver) in a box with no vent or fan gets a hint to add one.

    ![A project box with a grid of mounting holes in the floor, ARDUINO UNO and BUCK engraved beside the boards, a finger pull in the front wall, a cable channel with its cover, spacers and zip-tie mounts](docs/images/box-extras.jpg)
  - **Printing without support** (new in 0.41): a port opening in a wall gets a pointed top by itself when its top edge would be a bridge longer than your printer's bridge limit (set on the Printer page): **Top: auto**, **Flat** or **Pointed** on each opening. Fan grilles in walls default to **Slots**, upright slots with pointed tops; **Honeycomb** in a wall uses flat-topped cells; vent slots have pointed tops. All of them print without support.
  - **Mounting** hangs the box up:
    - **Screw ears:** two or four tabs at floor level, each with a screw hole and a 45° fin each side.
    - **DIN rail:** a clip for 35 mm rail, as in a fuse box. It prints flat beside the box; screw it under the floor from inside with two M3 × 8 mm screws, and slide it onto the rail from one end.
    - **Strap loops:** loops on the back for a zip tie or a hook-and-loop strap, running across (round a post or a bike frame) or up (round a handlebar).
    - **Hanging tabs:** one or two tapered tabs on the back rising above the lid, like a picture-hanging plate, each with an upright slot for a screw or nail. The slot is above the lid, so you can reach the screw.
    - **Hooks for IKEA SKÅDIS:** flat hooks 40 mm apart (or 80, 120…). Tip the box, push the hooks through two slots in a row, and let it down.
    - **Pegs for pegboard:** for boards with 1/4-inch holes on a 1-inch grid, up to 6 mm thick. They go in the same way.
    - **A tripod nut** (new in 0.56): a 1/4-inch (1/4-20) nut presses into the floor from below, in a boss in the middle of the floor inside, so the box screws onto a tripod, a camera clamp or a GoPro adapter. Keep the middle of the floor clear for the boss; the box says when a board is over it.
    - **Magnets on the back** (new in 0.56): four pockets under the floor for magnets (8 × 3 mm by default; pick yours), so the box holds onto a fridge, a car or a steel shelf. The floor needs to be the magnet's thickness plus 0.8 mm; the page says.
    - **One keyhole in the floor** (new in 0.62.9): the box hangs on a single screw, its floor against a wall (back edge up) or a ceiling. The screw's head goes in through the round hole and the box slides down onto it; the head is held in a closed pocket on the floor's inside, so the box stays sealed. Its place is set across and front to back; a board can go over the pocket (it stands 4.7 mm up from the floor), and the box says when a battery or a low board sits on it.
    - None of them need supports. To hang the box on screws through its back wall, add a **Wall-mount keyhole** opening on the back instead.
  - **Split into parts**: a box bigger than your printer's bed is made in parts that screw together, each small enough for the bed. It is cut across its longer side. Inside each join both parts have a flange: the first part's has holes for heat inserts (or pilot holes, with **Self-tapping** screws), the next part's has clearance holes, and screws go through from inside. The lid is cut at the same places, and with a screwed or magnet lid the flanges also take two more lid screws (or magnets) each side of every join, so each part of the lid holds down on its own.
  - **When it's bigger than the bed** (the usual choice) splits only when it has to, into as few parts as fit. **Always** splits it into the number of parts you set (2 to 8), even if it fits. **Never** keeps it in one piece. **Screws for the joins** sets the screw size (M3 unless you change it).
  - The joins move to keep clear of openings, labels, posts, standoffs, feet, the board and the mounts; ears or loops that stick out count in each part's size. When one can't (a vent as long as the box, say), the app says which opening is in the way. A box with a sliding lid isn't split.
  - The page says how the parts go together, how many inserts and screws to buy and their length, and what prints on each plate. **⊞** above the model lays the parts out on their plates; the download has a file for each plate (see Export).
  - The flanges are set inside the walls, so the parts are exactly as long as the box between the joins. Press the inserts in before you put the parts together.
- **Phone case.** Pick your phone; the sizes come from the makers' spec sheets. Print the **fit test rim** first. Print the case in TPU.
  - **A picture in the back** (Make tab, **Picture on the back**) is set flush into the back's first layers, in your loaded filaments. It works best with a logo, a drawing or text in a few flat colours. A photo is reduced to flat areas of your filaments and can look rough; the app says so. **Colours → Match to artwork** (or the button under the message on the Art tab) sets your other filaments to the picture's colours, keeping the case's own, and **Art → Cut out the subject with AI** takes a photo's background away.
  - The Art tab shows the picture in the colours it prints in. Click a colour there to leave it out.
  - Gaps between two colours narrower than the nozzle are filled with the colour beside them, so no strip of case too thin to print is left.
  - The check under **Before you print** may say the case needs a little support: that is the top edge of the button and port openings. Slicers bridge them; leave supports off, or they fill the openings.

### Business cards

A card the size of a bank card (85.6 × 54 mm), or a European, US, Japanese, Australian, square or mini card, a bag tag or a size of your own, lying or upright. It prints flat in one go.

![A business card: the front, with a gold border, a logo, icons and a QR code, and the back, with a contact card's code on a banknote pattern](docs/manual/business-card.jpg)

- **Name and details.** Your name, title, a tagline under the title (a little smaller, on the front), company and up to 8 lines of details. Each line gets a small icon from what it looks like: a phone number, an email address, a web address, an @handle or an address. Pick a font for the name and one for the rest, their sizes (the height of a capital), capitals, letter spacing, the space between lines and how they line up. A short or full line can go under the name.
- **Layouts.** Words on the left and the code on the right, the other way round, centred, a band down the side holding the logo and the code, or just the name and title (the rest goes on the back). On an upright card the code goes at the foot. Everything can be nudged.
- **QR code.** On the front, the back or both sides, each with its own job: a web address, a contact card (made from your details, so a phone saves you in its contacts with one tap), a phone call, a text message, an email, a Wi-Fi network or any text. Square, rounded or dotted squares, square, rounded or round corner eyes, and your initials in the middle if you like. A light patch goes behind a code on a dark card. The page says how big each square comes out: keep them at 1.5 nozzle widths or more (0.6 mm for a 0.4 mm nozzle). A contact card holds a lot, so it needs a bigger code than a link. Test the code with your phone's camera on the model before printing.
- **Logo.** The picture from the Art tab, in its own colours or in one, or your initials in a circle, hexagon, diamond, square or shield.
- **Flashy extras.** A border (a line, a double line, a thick frame, corners, dashes or dots), a band of colour along a side with a straight, slanted, wavy or curved edge, and 15 patterns: stripes, pinstripes, chevrons, a grid, dots, halftone dots, honeycomb, triangles, waves, banknote guilloche, contour lines, a sunburst, carbon weave, circuit traces and confetti. A pattern can cover a face or part of it, fade across it, and keeps clear of the words and the code.
- **How it prints** (**Printing the card**). Face down, the front prints flush in the card's first layers, as smooth as your bed (a textured plate gives it its texture). The face on top can be flush, raised or engraved: flush keeps the card flat both sides, so it slides into a wallet. Light colours over a dark card need 0.6 mm or more to look solid. With a one-filament printer, **Everything raised in one colour** needs a single swap.
- **NFC tag.** A pocket inside the card for an NFC sticker (20, 25, 30 or 38 mm), a coin tag, or a tag of your own size: in the middle, behind the logo or the code, or where you put it, with a small mark on the card to tap. Write the tag first with a free app such as NFC Tools. The card is made thicker if the tag needs room. The printer must pause once: **Before you print**, the Export tab and **nfc-tag.txt** in the download say before which layer. Add a pause there in your slicer, press the tag in when it stops (a sticker without its backing paper), and carry on: the next layer seals it in.
- **A keyring or lanyard hole**, up to 12 **copies** on the bed, and **a card for each name** in a list (one a line, `Name | Title`).

### Signs

Under **Personalise**: house numbers, shop signs and room names, lit or not. Type up to four lines of text, pick a font and the letter height. It prints lying on its back. Pick a **letter style** from the thirteen cards; the panel explains the one you chose and changes the settings to suit it. Besides the general lettering fonts there are 24 signage faces, from thin hairline and stencil to heavy display type and neon script.

- **Solid.** Thick letters to screw or hang on a wall. On their own, each has a **keyhole** in its back (a screw in the wall, its head 5 mm out, and the letter hangs on it; letters 12 mm thick or more), or **holes for pins** (8 mm or more).
- **Front-lit.** Hollow channel letters for an LED strip stuck round the inside of the walls. Each has a hole in its back for the wires and a keyhole to hang it from (the screw's head goes into the hollow and slides up). The **faces** print flat beside them, 1 mm thick in white or natural (the **Face filament**), and drop onto a ledge just inside the top. The ledge slopes at 45°, so nothing needs supports. The panel says how much LED strip you need.
- **Halo.** A closed face with returns and an open back, for back-lit letters that spill light onto the wall. Mount them on standoffs or a raceway. Screw holes go through the face; hide the screws behind the letters.
- **Face.** Flat face panels only, for printing thin or cutting from acrylic. Pair them with the **Ledge frame** style, or fit them into a metal or acrylic channel.
- **Ledge frame.** The frame on its own: walls with an inner ledge, open at both sides, so a face or a back panel drops onto the ledge. Set the **Ledge width** and **Ledge thickness**. The download has the outer edge and the opening.
- **Neon.** A groove for silicone LED neon strip (6 or 8 mm wide) along each letter, between two walls, on a board. It uses a single-line font, so capitals, digits and - + / . only. Holes at the ends of each stroke let the strip pass to the back; the panel works out the strip's length.
- **Side-lit.** A closed letter with translucent returns and an opaque face cap that leaves a thin lit border round the edge. Print the returns and back in clear or frost and the face in the body colour; the cap overlaps the returns by 0.5 mm and glues on after the strip is in. The panel works out the strip's length.
- **Double layer.** A full base layer and an inset top face, in two colours. The two parts print flat and are glued together; the top can be a different filament. Set the **Top layer thickness** and **Top layer inset**. The base keeps the keyhole or pin pockets, hidden by the top.
- **Trimless.** A flush face with no ledge, over a back plate printed with the walls. The face covers the walls completely, so there is no rim; print the face in white or frost and the walls in the body colour, then glue the face on after wiring.
- **Printed back.** Channel letters whose **back is its own printed part** in its own filament: keyholes and wire holes go straight through it, the returns (another filament) carry the sloping ledge, and the diffuser faces drop in from the front. Choose the **Back filament** and **Back thickness**.
- **Full 3D.** Returns frame the letter on every side, and both caps fit **inside** them: a diffuser face cap in front, held by a 45° ledge, and a back cap behind on the same kind of ledge, carrying the keyholes and wire holes. Print the returns face down and the caps flat; glue the back cap in, wire, then drop the face in.
- **Hollow back.** A diffuser face on returns with the **back left open**: the strip lights the face from inside and the wiring stays reachable. Two printed **standoffs** (set the **Standoff length**) hold the sign off the wall, or hang it on a raceway.
- **Thin-edge.** A thin acrylic face in a printed frame: the sheet drops onto the inner ledge, so only its glowing **edge** shows. The **plywood back** is cut from the `PLYBACK` layer and screws to the frame from behind (drill 2 mm pilots). Set the **Acrylic thickness** and **Plywood thickness**; the frame prints in the **Frame filament**.
- **Backing.** Separate letters, letters **joined by a rail**, **on a board**, or on a **board round the text** that follows the letters. A board gets screw holes at its top corners (lit letters on a board still hang from inside each letter). The styles without a back use separate parts.
- **Cut files.** Every style keeps its outlines, so the Sign panel and the download include **true-size SVG and DXF** files in millimetres. Each part has its own named layer (`FACE`, `WALLS`, `BACK`, `LEDGE`, `BASE`, `TOP`, `LETTERS`, `BOARD`, `FRAME`, `WALL`, `PLYBACK`); the `LABELS` layer holds only the part names, so switch it off before cutting. The files come from the model's own contours, not from a picture of the 3D view.

A sign wider than your bed says so: make the letters smaller, or print separate letters.

### A 3D relief from a photo

Under **From a picture**: a plaque, medallion, arch or heart whose surface rises with a photo. It prints face up, with no supports; fine layers (0.12 mm) show the detail best.

- **AI depth** (the default). Press **Work out the depth with AI**: the app downloads a depth model the first time (27 MB, checked before it runs) and works out how near each part of the photo is, in about ten seconds. Nearer parts stand higher, so a face, a pet or a landscape becomes a real relief, not one where a dark jumper is a hole. The depth is kept with the picture, so a saved project opens without running it again. Until you press the button, the relief rises with brightness.
- **Brightness** instead: light parts stand higher (**Invert** for dark).
- **Carve it (tame the jumps)** works as a carver does: each part keeps its own shape (a head stays round) and the big jumps between near and far, such as a figure in front of a wall, are made small. At 0 the depth is used as it is, and a figure stands on a flat-topped step. **Use the whole height for the subject** finds where the background ends, keeps it at the base and spreads the subject's depth over the whole relief.
- **Relief height** is how far the nearest part stands above the **Base**. **Keep the background flat** leaves the farthest share at the base, **Contrast** shapes the curve, **Smoothing** softens it and **Detail** sets how fine the surface is.
- A **border** (at a share of the relief's height) and a **hole to hang it**.
- **The photo's colours**: the relief's face is painted with the loaded filaments nearest the photo, so a multi-colour printer prints the photo on its own relief. The border, sides and back stay in the relief's own filament; turn colours off on the Art tab to leave them out.
- **A stand to put it on a desk**: a low base whose slot takes the relief's bottom edge.

### The model doctor

An imported model's Make tab has a **Model doctor** page. It says how many triangles the model has, how many separate shells, and whether it has holes, triangles the wrong way round, edges shared by more than two triangles, or flat and doubled triangles: the usual faults of a model from a download, a scanner or an AI maker.

- **Repair it** joins points that should meet, removes flat and doubled triangles, turns every triangle to face outwards and fills the holes. A model that comes back a closed solid prints, cuts and paints properly.
- **Simplify** (half, a quarter or a tenth of the triangles) keeps the shape with fewer triangles. A model straight from a scanner or an AI maker is often far finer than a print can show, and a smaller one makes everything faster.
- Both keep the model's paint and own colours (a triangle filling a hole takes none). **Back to the original**, or Undo, brings the old one back.

### Mechanisms and fix-it parts

Parts that move or fit something you already have. Both are under **Functional** in the Start from sidebar. Measure with calipers and type the sizes; everything prints in the way that needs no supports.

**The fit gap** (the **Fit** page of both) is the play left between parts that move, slide or screw together: a nut on a bolt, a pin in its knuckle, a knob on its shaft. Printers differ, so print the **fit test** once: a plate of holes from tight to loose, each with its gap printed beside it, and a peg. The first hole the peg slides through without forcing is your fit gap. Set it, and every mechanism and fix-it part uses it. A raised dot on the plate marks the hole for the gap now set.

**Mechanisms**

- **Gears (a pair).** Spur gears with true involute teeth. Set the teeth on each and the tooth size (the module: both gears must have the same one to mesh), the thickness, a shaft hole (round, D-shaped or a hexagon, with the fit gap added) and a hub. The panel says how far apart to put the shafts and the ratio. **Meshed, to check** shows them turning together; print them **Apart**. Gears under 13 teeth turn less smoothly.
- **Bolt and nut.** ISO metric threads from M3 to M30, or your own diameter and pitch, with a hex head, a knob head or none (a threaded rod), and a hex nut with the fit gap of play. Both print standing. Threads under 6 mm come out rough with a 0.4 mm nozzle.
- **Print-in-place hinge.** Two leaves joined by knuckles round a pin, printed already assembled: break it free with a gentle twist. Set the length, the leaves, the number of knuckles, the knuckle and pin sizes and screw holes. The holes in the knuckles have pointed tops so they print without supports. The print check marks the pin's underside: it prints over a gap as narrow as the fit gap, which a print-in-place hinge needs. Below 0.25 mm the knuckles may fuse.
- **Snap-fit clip.** A clip with two arms that squeeze through a slot in a plate and spring back behind it. It prints flat, so the arms bend along their layers and don't snap. Set the width, the arm thickness, how far the hooks catch, extra arm length (longer bends more easily) and the plate's thickness.
- **Fit test.** See above. The peg's size, how many holes, the smallest gap and the step can be set, and an M8 test bolt and nut can come with it.

**Fix-it parts**

- **Knob.** Fluted, knurled, star or smooth, for a D shaft (set the flat), a round shaft, or a nut or bolt head held in a hexagon. It prints upside down, on its top, with an optional pointer line cut into the top.
- **Leg cap or tube plug.** A cap that goes over the end of a round or square leg, or a ribbed plug that pushes into a tube, with a sole to stand on.
- **Shelf support.** A pin for the hole in the cabinet's side (usually 5 mm) with a pad the shelf rests on and an optional lip. It prints lying down, so its layers run along the pin and it doesn't snap off. Make four (**How many**).
- **Battery cover.** Type the opening's size: a plate with a rim that sits just inside the opening, tabs that slide under the case at one end and a latch at the other.
- **Cable clip.** For one to eight cables side by side, with screw holes or a pad for double-sided tape. The arch prints over the cable with a short flat bridge.
- **Spacer or washer.** Round or hexagonal, with a hole for the screw (the fit gap is added).
- **Inline fuse holder.** A body and a cap that screw together over a 5 × 20 mm or 6.3 × 32 mm glass fuse, or your own size
  (**Other**). There is nothing to buy: the contacts are the wires themselves. Push each wire in through the hole in the
  closed end and out of the open end, strip about 20 mm, twist and tin the strands, wind them into a flat coil no wider than
  the fuse, and pull it back so it lies flat at the bottom. Put the fuse in and screw the cap on until it stops: each coil is
  then pressed 0.2 mm, so the fuse is held firmly and can't be crushed. Set **Wire thickness** (one wire, across its
  insulation), **Coil thickness** (how thick your flattened coils are), fluted or hexagonal, and the outside size. Both parts
  print standing on their closed ends without support. On mains, use a fuse rated for 250 V and unplug before opening it.

**How many** makes up to 24 copies, laid out on the bed.

### Mechanical parts

New in 0.63: a library of parts to build things from, each made from its settings (**Mechanical parts** in the object list, under Functional). Pick a **Part**, set it, and print it: every part prints as it lies, with no support. Under its settings, **About this part** says what it is, what you'll need with it (the servo, the screws, the bearing), its **connectors** (the places other parts attach, which future generators use to put parts together) and, for a linkage, its **travel**.

![Six parts from the library: an SG90 servo mount, a printed servo horn, an ESP32 board tray open at one end, a NeoPixel ring holder, a pin hinge and a spur gear](docs/images/parts-library.jpg)

- **Printer clearance** (Fit, 0.2 mm to start): added to every fit, so pockets, holes and seats come out the right size on your printer. **Print the fit test** opens the fit test from Mechanisms: print it, find the gap that turns freely, and use that.
- **Servos:** a **servo mount** for an SG90, MG90S or MG996R (the servo drops through the pocket and rests on its tabs, with pilot holes for its own screws); a printed **servo horn** that presses onto the servo's spline, with holes along its arm; a **horn-to-rod link**.
- **Fasteners:** **standoffs** (M2, M2.5 or M3; round or hex; for a heat insert, a self-tapping screw or a screw through) and **fastener samples**: a clearance hole, a pilot hole, a heat-insert hole, a nut trap and a countersink side by side, to try your screws in.
- **Electronics:** a **board tray** for an ESP32 DevKit, ESP32-CAM, Arduino Nano or Pro Mini (the board drops onto corner seats inside a low rim, open at the end its plug goes in), a **USB-C panel**, a **cable strain relief** boot (print it in TPU), a **vent panel**.
- **Lights:** a **NeoPixel ring holder** (12, 16 or 24 LEDs, with a gap for the wires), a **5 mm LED bezel**, an **LED filament holder**, and a **diffuser**: a dome never shallower than 50°, so it prints without support, its wall 0.8–1.2 mm so it glows in white PETG or PLA, or a flat disc.
- **Hinges:** a **pin hinge** (a piece of filament as the pin, or printed in place, in one piece) and a **living hinge** for PETG.
- **Linkages,** each with its travel worked out over the servo's turn, angle by angle: a **push rod** (servo horn → rod → output lever), a **four-bar** linkage (it says whether a link can turn all the way round, and when the links can't reach and would jam), and a **crank and slider** (its stroke in mm).
- **Gears:** a **spur gear** (module, teeth, a round or D bore, a hub; it gives the distance to the gear it meshes with) and a **rack**.
- **Fits:** a **snap fit** with its catch (it works out the strain at the arm's root and says when it's too stiff for the plastic), a **bushing**, a **bearing seat** for a 608, 623, 625 or 688 bearing, a **shaft coupler** (round or D bores, with channels for grub screws), a **flexure spring** (a flat zigzag that prints lying down, or the bobble head's coil, which needs support) and a **fan mount** for a 40, 60 or 80 mm fan.

Typical sizes vary between makers (servos by up to a millimetre): check yours, and tune the printer clearance with the fit test.

### The blooming flower lamp

New in 0.64: a lamp whose petals open and light up when you touch it, and close again when you touch it a second time
(**Blooming flower lamp** in the object list, under Functional). One small servo in the base does the moving, and the flower
**stays open or closed with the servo switched off**.

![The flower lamp: a tulip closed, the tulip open, a rose and a lotus open](docs/images/flower-lamp.jpg)

- **The lamp or Parts to print:** the view shows the lamp put together, or the parts laid out on your bed. The files you
  export are always the parts laid out to print. **Bloom** opens the picture of the lamp, and **Open and close** plays it.
- **Flower:** a tulip, a rose or a lotus, with 5 to 14 **petals**, its **diameter** closed, the **petal wall** (0.8–1.2 mm:
  in translucent PETG or PLA the petals glow) and the **stem's height**. **Opens by** sets how far the petals open; 0 keeps
  the flower's own (a tulip opens 32°, a rose 45°, a lotus 55°). A tulip opens 45° at most and a rose 60°: further, their
  petals would come down on their links.
- **Servo** (SG90, MG90S, MG996R or DS3218), the **NeoPixel ring** (12, 16 or 24 LEDs), the **board** (ESP32 DevKit, Arduino
  Nano or Pro Mini) and **Switch it with** (a touch pad of copper tape, or a push button). The base grows to hold them.
- **My own servo** (new in 0.65): type its sizes, from calipers or its data sheet: the body's length, width and height, how far
  across its mounting tabs and between their holes, the tabs' height, and where its shaft is. The bracket, the base and the
  crank follow (a servo 17 mm wide or more gets the standard horn). Sizes that can't go together are made to, and it says so.
- **Power** (new in 0.65): the board's own **USB** through a notch in the wall; a **USB-C socket** or a **DC jack** (5.5 ×
  2.1 mm, 5 V) in the wall; or a battery: **one or two 18650 cells**, **three AA cells** or a **LiPo cell**. A battery sits in
  a cradle on the base's floor (a holder stands on its edge where the base is tall enough, so the base grows little), with a
  latching **push switch** in the wall; an 18650 or LiPo is charged through a **charge-and-boost board** whose USB-C port is
  in the wall, and which gives 5 V. The panel says about how long a battery lasts lit, and waiting in the dark. The parts in
  the wall sit in flat panels; round holes are teardrops, so the base still prints upside down with no support. The board's
  own USB stays reachable for the sketch.

  ![Inside two bases, cut away: two 18650 cells standing in their cradle with the charge board at the back wall, the ESP32 in its tray and the servo; and a DS3218 standard servo with a DC jack in the wall](docs/images/flower-power.jpg)

- **Petals' filament:** put the petals in a second, translucent filament; the rest prints in the first.
- **How it works:** the petals hinge on the head with pins cut from filament. A small runner high inside the bud has a link to
  each petal; a 4 mm rod through the stem pulls it down and the petals open. In the base the servo turns a crank that goes
  4° past its dead centre at each end, so the petals' weight pushes it further into its end, never back: that's what holds
  the flower open or closed with no power.
- **Checks over the whole travel:** the petals clear each other, the head, the runner and their links all the way, the runner
  stays above the LEDs, and the rod and the LED's wires pass through the ring. It also says how well it holds itself.
- **What you'll need**, **Print and put together** (every part prints with no support), and **The crank and the travel**
  (servo angle by angle: how far the rod moves and the petals open).
- **The sketch:** **Download flower-lamp.ino** for the Arduino IDE (it uses the Adafruit NeoPixel library, and ESP32Servo or
  Servo). Touch: the flower opens as the light fades in; again: the light fades out and it closes. The servo is switched off at
  rest. The export has it too, with **how-to-assemble.txt**.

Typical sizes for the servo, the ring and the board: check yours, and tune the printer clearance with the fit test.

### The bird house

New in 0.66: a nest box sized for its bird, with a loft under the roof for a camera that looks down at the nest (**Bird
house** in the object list, under Functional). It hangs flat on a wall or a tree from a keyhole in the back.

![The bird house: put together, with the solar panel on the roof and the switch and charging port on its right-hand side; the loft from above with the roof off (the battery, the camera, the motion sensor at the front, the charge board and the switch on the right); and cut down the middle, the camera looking down at the nest](docs/images/birdhouse.jpg)

- **The house or Parts to print:** the view shows the house put together, or the parts laid out on your bed. The files you
  export are always the parts laid out to print.
- **For:** a blue tit or coal tit (25 mm hole), a great tit or tree sparrow (28 mm), a house sparrow (32 mm), a starling (45 mm),
  or an open front for robins and wrens. Each has its floor size, and the hole's bottom at least 125 mm over the floor (150 for a
  starling) so a cat's paw can't reach the chicks. There is no perch: perches help predators, not the birds.
- **More room inside** and **Taller inside** make the house bigger; **Walls** sets their thickness; **Guard round the hole** adds a
  tube round the hole so a woodpecker or a cat can't reach in; **Roof over the front** and **Roof slope**. The roof slopes down to
  the front, so rain runs off over the hole and away from the wall.
- **Hang it by** one keyhole or two. Each has a pocket behind it for the screw's head, closed on the inside.
- **Camera** (an ESP32-CAM, face down in a frame in the loft, its lens in a window in the ceiling), **Motion sensor** (an AM312,
  its dome down through the ceiling towards the entrance), **Power** (one or two 18650 cells with a charge board and a switch, a
  USB-C socket for a 5 V cable, or none) and **Solar panel** (a small or large 5 V panel in a frame glued on the roof; it needs a
  battery). The switch and the charging port are on the right-hand side under the roof's edge, so you can reach them with the
  house hung up, and the back stays flat. With no camera there is nothing to power, so the sensor, the battery and the panel are
  left out.
- **Visits a day:** with a camera on a battery, the panel says about how long a charge lasts, and how much a sunny day's sun
  brings with a panel (typical figures, not measured).
- **Roof's filament:** the roof and the panel's frame can print in another filament.
- **How it goes together:** the front slides down grooves in the sides, ridges on its inside help the fledglings climb out, and a
  notch at its top lets you lift it. The loft sits on the body, screwed to four corner columns, which also holds the front in. The
  roof's rim fits over the loft and two screws hold it. To clean it out in autumn, take off the roof and the loft and slide the
  front up. Drain holes in the floor and slots under the roof let it breathe.
- **Checks:** the floor is big enough for the bird, the hole is high enough, and the camera sees the whole floor.
  **What you'll need**, **Print and put together** (print it in PETG or ASA in a light colour; every part prints with no support).
- **The camera's sketch:** **Download birdhouse-camera.ino** for the Arduino IDE (board: AI Thinker ESP32-CAM). It sleeps until the
  motion sensor sees a bird, takes three photos onto the microSD card and sleeps again (with no sensor, a photo every 10 minutes).
  After a power cut it carries on numbering after the last photo, and the board's white flash stays off. The export has it too,
  with **how-to-assemble.txt**.

It is dim inside a nest box: an OV2640 camera without its infrared filter (sold as night vision) with one or two 850 nm infrared
LEDs takes clearer pictures without disturbing the birds. Put the house up before the nesting season, and check the hole size and
the height to hang it for birds where you live.

### The fume extractor

New in 0.71: the owner's own solder fume extractor, *Sir Sucks-a-Lot* ([Retr0Plus95/Solder-Fume-Extractor](https://github.com/Retr0Plus95/Solder-Fume-Extractor)),
as a maker (**Fume extractor** in the object list, under Workshop and repair, and From the workshop). One or two fans, one behind the other in
a printed duct, pull the fumes through an aluminium mesh and an activated-carbon pad held in a tray behind the front grille. Under the fans,
an electronics bay: the display, the speed knob and the power switch on the front panel, the board on standoffs on the rear cap, and the
power socket and a few vents beside it. The owner's board, wiring and firmware (an ATmega328P that sets both fans' speed and reads their
speed back on a 1602 display) are in their repository.

- **Fan size** 80, 92, 120 or 140 mm, and **one or two fans**. The duct is 10 mm wider than the fans, so the corner screws clear the fans'
  rounded corners.
- **Carbon pad** thickness: the tray is made to hold it with the mesh.
- **Electronics bay**: its height, the **display** (a 1602 LCD or a 0.96 inch OLED, or none), the **knob**, the **switch** (a rocker, a
  round rocker or a mini toggle), **power in** at the back (a 5.5 × 2.1 mm DC socket or USB-C) and your **board's size**. The display goes
  beside the knob and switch, or above them when the bay is narrow (with an 80 or 92 mm fan). No bay makes it shorter; the fans' cable
  then leaves through a hole in the rear cap.
- **Grilles**: bars or honeycomb; **feet**: two printed rails, or none for stick-on rubber feet; a **name** raised along the right-hand side.
- **The extractor** shows it put together (with the fans, the pad, the board, the display, the knob and the switch); **Parts to print** shows
  the four parts laid out: the duct on its back, the panels and the tray flat, none needing support. The front panel and rear cap print in
  the **panels' filament**.
- **Checks**: the fans and the tray clear the corner screws, the air gets through the grilles, the display, knob and switch fit the bay, the
  board and socket fit, and there is room between the board and the display. **What you'll need** lists the fans, the pad and mesh, the
  heat inserts and screws, the fans' M4 bolts, the display, the knob and the socket. The download has how-to-assemble.txt.

![The fume extractor put together, orange with a white front panel, a 1602 display, a knob and a switch; and its four parts laid out to print](docs/images/fume-extractor.jpg)

It reduces the fumes you breathe; it doesn't replace airing the room. Keep it close to the joint and change the pad when the smell comes through.

### Arrow nocks

New in 0.67, remade in 0.68 on the owner's own design (their parametric OpenSCAD nock): nocks for the end of an arrow, made to your
shafts and your bowstring (**Arrow nocks** in the object list, under Functional). The settings are in the design's own groups, one page each.

![Arrow nocks: a slip-over on a shaft, a tapered nock on a wooden shaft, a push-in nock in a carbon shaft, and a fit test of five with engraved numbers](docs/images/arrow-nocks.jpg)

- **Arrow shaft:** a common **shaft size** (5 to 9.53 mm, with 9/32, 5/16, 11/32 and 3/8 in) or **Custom** and its outside diameter;
  for a push-in nock, the shaft's **inside diameter**.
- **Mount:** **slip-over** (glue it, or press it on), a **tapered socket** for wooden shafts (the taper's angle: usually 10 to 11°),
  or **push-in** (a pin into a hollow shaft). A socket has its **clearance** (about 0.1 mm for glue), **depth** and **wall**, with a
  chamfered mouth and a pointed ceiling so it prints without support inside. A pin has its **length** and **press fit**, and the
  push-in nock its **head length**.
- **Retention:** **crush ribs** inside the socket or on the pin, for a glue-free press fit, and **glue grooves** that hold glue
  (not on a tapered socket).
- **String throat:** its **width** (your string's centre serving), its **depth** from the ear tips, a **lead-in** chamfer so the
  string slides in, and **snap**: the throat a little narrower just above the round seat, so the string clicks in.
- **Shape:** the **overall length**, the **diameter at the ear tips** (the head tapers to it, with a rounded tip), and **flats**
  on the taper either side of the slot.
- **Cock vane index:** a raised **ridge** you can nock by feel, at any **angle** (0 is square to the string).
- **Label:** **text along the side** (your initials) and **arrow numbers** (1, 2, 3…), **engraved** or **raised**, at a letter
  height of your choice; text too long for the side is made smaller, and the panel says so. Engraved letters are cut in when the
  cutting tool has loaded (the first time, a moment after the first build); until then they are shown raised.
- **Print:** **upright** (neat, the weakest ears), **tilted 45°** (the design's choice: strong ears, no support), or **on its side**
  (the strongest ears; the flat under the head may want a little support). **How many**, up to 24, or a **fit test** instead:
  five nocks 0.05 mm apart on the fit, numbered 1 (the loosest) to 5.
- The panel gives each nock's size and **weight in grains**, and checks the ears (at least 1.2 mm), the plastic between the socket
  and the throat, and that a push-in nock stops on the shaft.

Use PETG or nylon, 0.12 mm layers and 100% infill. A nock is a wear part: check every one before you shoot and replace any that is
cracked or loose, because a nock that breaks can make the bow dry-fire.

## 4. Art: pictures and text

The **Art** tab puts pictures and words on the object.

![The Art tab with the patch picture split into its filaments](docs/manual/art-tab.jpg)

- **Add a logo or photo**: click the box or drop files on it. PNG, JPG, SVG and WebP all work. SVG files keep their real size.
- **Add text**: words in any of the fonts. The text is trimmed to its letters, so its width and height are the letters' own.
- **Make an icon** (new in 0.43): a multicolour icon from up to four of 54 simple icons (power, bolt, USB, Wi-Fi, fan, thermometer, drop, sun, warning, chip, gear and more) on a badge (circle, rounded square, hexagon, shield or none), with an optional ring and a word underneath. Start from an idea (**Power box**, **Cooling**, **Weather station**, **Smart home**…), or pick each icon from the grid (with a search box), its filament, size, place and turn. **A gap round icons laid over others** keeps a small icon on a big one readable. Each part prints in the filament you pick, and the icon follows your filaments if you change their colours. On a project box it goes on the lid as the lid logo (**Put it on the lid**). With **AI help** set up, **Design it with AI** puts one together from a description such as "a fan with a small snowflake, blue and white".
- **A QR code** (new in 0.56): a code on any object, as a picture made from what it says: a web link, any text, or **A WiFi login** (type your network's name and password in). **How much of it can be lost and still read** (least to most: more needs smaller squares), and **a quiet border** round it (phones read it better). It says how big each square comes out at the width you give it, and warns under twice your nozzle: make it wider, or the text shorter. It prints like any picture, the dark squares in your darkest filament. Test it with your phone's camera on the screen before printing.

  ![A name keychain with a QR code beside the name](docs/images/qr-art.jpg)


  ![The icon maker: a fan with a snowflake on a hexagon badge, inlaid into a project box's lid](docs/images/icon-maker.jpg)
- The list shows every picture. Click one to select it; the buttons below duplicate, reorder, rename or remove it. When you add a new picture, the earlier ones are switched off so they do not land on top of each other; click a thumbnail to switch one back on.

**The preview** has three modes: **Photo** (the picture as it is), **Colours** (the picture split into your filaments, as it prints) and **Split** (half and half). Click a colour in the preview to leave it out of the print. The picture's background, the colour round most of its edge, is left out by itself and shows as a checked pattern; every other colour prints, right up to the picture's edge. A picture whose edge is already partly see-through (a cut-out, a PNG logo with clear corners, text) has nothing left out. A picture all in one colour is all background, and the Art tab says so.

**Size and place.** Set the width, the rotation and which side it goes on. Click the model in the 3D view to move the picture there, or nudge it with the arrow keys (0.5 mm, or 2 mm with Shift).

**Width** and **Height** go together: set either one and the other follows the picture's shape (a name 12 mm tall, say).

On the side of a round object (a cylinder, a sphere, a round pen pot, a vase), a picture is **wrapped round it** like a label: its width is measured round the curve and its height along the side, so a 50 mm picture goes 50 mm round and a 40 mm tall one reaches 40 mm up a sphere's surface. **Project it straight on** is the other choice, as from a projector: the picture then gets bigger where the surface turns away. That suits a small picture, or an imported model that isn't round; on imported models wrapping is there to choose too.

**How it prints:**

- **Flat colour**: each colour is a raised layer of one height. Best for logos and drawings.
- **Stepped**: each filament a little higher than the last, for depth.
- **Photo relief and lithophane**: brightness becomes thickness.

On an object, a flat or stepped picture can also be cut into it. Choose under **How it prints**:

![The How it prints page with Inlaid chosen: a bee and honeycomb set flush into a coaster](docs/manual/art-cut.jpg)

- **Raised**: the picture stands out from the surface. On an upright side (since 0.64.1), a picture standing out more than 0.8 mm steps back in underneath, and a photo relief rises no more steeply than about 40° going up and starts low at its bottom edge, so neither needs support. The picture looks the same from the front.
- **Engraved**: the picture is cut into the surface, in the object's own colour. **Depth** sets how deep.
- **Inlaid**: the picture is cut in and filled with its own colours, flush with the surface. A colour that is the object's own stays part of the object. Three or four layers deep (0.6 to 0.8 mm) is enough for the colours to show.

This works on every object a picture can go on, imported models too. The first time, the app downloads its cutting tool (0.6 MB, checked before it runs). **Before you print** says when an engraving is deeper than the model is thick.

**Colours.** A picture prints in the filament closest to each of its colours. Where two colours meet, the blend between them takes one of the two, so no rim of a third filament runs round the letters (black on white blends to grey, which could be nearest a red). You can print it all in one filament, leave colours out, **Drop the background colour** (that filament everywhere in the picture), **Print the background too** (a patch of it round the picture, out to its edges), add an **outline** that holds separate pieces together, adjust brightness, contrast and saturation, and snap it to squares for a pixel look.

On some objects the picture *becomes* the object: a cookie cutter, a lightbox, a jigsaw, a tracer, a circuit board, a lithophane. Their size and shape are then set on the Make tab, and the Art tab shows only what they use.

**Taking a picture's background away.** A picture with a background shows buttons under the preview (a keychain's picture shows them on the Make tab too). Both trim the picture to what is left, so only that prints, and **Put the background back** returns the picture as it was.

- **✂ Take the background away**, for a logo or drawing on one plain colour (shown beside the button): it goes by its colour, straight away, with nothing to download. It also clears that colour inside the picture, such as the holes in letters, unless it is a big patch on white (the white inside a drawing's outline stays). **Inside it too** or **Only round it** switches that, and **How different a colour can be and still go** takes more or less. The edges stay smooth, in the picture's own colours, with no rim of the background.
- **✨ Cut out with AI**, for a photo, even one with a busy background, such as a pet on a sofa. The first time, it downloads the AI figure finder (about 19 MB, checked before it runs); after that it works straight away, and the picture never leaves your computer. The AI is made for photos: if it finds no subject in a picture on a plain colour, or can't be downloaded, the background is taken away by its colour instead.
- A badge or sticker: once its background is gone, what is left can sit on a patch of one colour. **Take the green round it away too** (or whichever colour it is) takes that off as well, so only what is on the patch prints. A picture that has a clear background already, on such a patch, shows the same button.
- **Take this colour away too** lists the picture's other main colours once its background is gone: click one and it goes everywhere in the picture (a white highlight, a second background colour), up to four.

**Tips for good pictures:** bold shapes and a few flat colours print best. Lines thinner than about two steps of the picture's **Edge quality** (half a millimetre at Standard) are dropped, because a nozzle could not print them; choose **High** or **Ultra** for fine lines. The colour round most of the picture's edge is taken to be its background and left out.

## 5. Colours: your filaments and your printer

**Loaded filaments.** One row per spool: its colour, name, material and price per kilo. Set these to the spools you really have loaded; slot 1 is the first spool in your AMS or first extruder. **Add filament** goes up to eight. **Palettes** fill in a set of colours at once, and **Match to artwork** picks colours from the selected picture.

**Printer.** Choose your printer from the list (39 models, grouped by maker). It sets the bed size, the nozzle and how many colours the printer loads at once, and the app remembers it for every new project. **Fits (from the calibration card)** (new in 0.55; since 0.56 for each material, and with every test print: **Project boxes: the calibration card** and **Moving parts: the fit test** open them ready to print) are your printer's clearances, as numbers: the room round a board in a cradle, how far crush ribs press in and snap clips reach over, how much thinner snap pins are than their hole, what is added to self-tapping and heat-insert holes, the room under a strap loop, a new box's lid gap and openings' clearance, and the gap for moving parts (new in 0.56: **Keep … for every new part** on a mechanism's Fit page sets it). The calibration card sets them (see Project box); you can type them here too. They are kept for the material of what you are making (the Colours tab's material for its filament): calibrate each material you use. For a printer that loads one colour at a time, the Export tab lists the layers at which to pause and swap the spool by hand (see **Colour swap heights** in section 7).

## 6. Paint: colouring a whole model

The **Paint** tab colours the whole surface of a model, made here or imported (STL, OBJ, 3MF, GLB or glTF). It works in up to eight filaments.

**Models that come with colours.** Models from AI model makers (Meshy, Tripo, Rodin and others), from scans and from most 3D apps often carry their colours, as a GLB file, or an OBJ with colours on its corners or an MTL file and a picture. Choose **Import a model** in the Start from sidebar (or **Open a different model** on the Make tab). For an OBJ with an MTL file and pictures, choose the OBJ, the MTL and the pictures together. The model opens already painted: the step **The model's own colours** turns its colours into as many filaments as your printer loads.

- **Number of colours** sets how many filaments it uses.
- **Set my filaments to its colours** changes your loaded filaments to match the model; **Use my loaded filaments** keeps your spools and paints each part in the nearest one.
- **Tidy single stray triangles** removes lone specks of colour that would each cost a colour change.

GLB files are measured in metres; the app turns them into millimetres. A model that would be smaller than 10 mm or bigger than 500 mm across is made 80 mm across, and the app says so; change the size on the Make tab. Compressed GLB files (Draco or meshopt) cannot be opened: export them again without compression.

![The Paint tab with the painted vase example](docs/manual/paint-tab.jpg)

**Auto colour** paints the model for you, and follows it when its size or shape changes:

- **Height bands**: colours stacked in layers.
- **Colour fade**: one filament fading into another, layer by layer.
- **Stripes**, **tops and sides**, **separate pieces**, **smooth areas** split at sharp edges.
- **Edges and hollows**: ridges in one colour and hollows in another, for worn paint, stone and wood.
- **A picture**, projected through the model, wrapped round it like a label, or over it like a map on a globe.
- **Random blobs**, for camouflage or planets.
- **From a photo of the model**: drop a photo of a real figure and the app lines it up and colours the model from it. If the background is busy, **Find the figure with AI** (a one-time download of about 19 MB) finds it for you. If the AI finds no clear figure in a photo, the outline found by its colours stays, and the card says so.

**Light and shadow.** A photo lit from one side shows one paint as two colours: red in the light and almost black in the shade. With **Even out light and shadow** (on for new photos) the app works out where the light came from, using the model's own shape, and evens it out before reading the colours. The card says where it found the light. Pixels too dark to read are left out, and those parts take the colour round them.

**Photos taken close up.** A phone held near a small figure makes the parts nearest it look bigger: the head of a figure photographed from above, or the front of its base. When a photo is lined up, the app also works out how close the camera was and allows for it; the photo card says what it found ("taken from about 1.7 times the model's height away"). If it guessed wrong, choose **How close was the camera?**: **Far away or zoomed in**, **Arm's length** or **Close up**, or **Work it out** again.

**Following the model's shape.** With **Follow the model's shape** (under **Finishing**, on for new photos) the colours are worked out for the whole model at once rather than one little triangle at a time. Edges between colours settle into the model's own folds and seams (a hem, the top of a sock, the line round a boot), ragged edges and stray specks go, and the parts no photo sees take the colour on the other side of the same part: the back of a leg from its front, the back of a sleeve from its front. On a big model this takes a few seconds, while you carry on.

![A test figure coloured from one front photo, seen from behind: before, a patchwork; now, a red shirt, white shorts and skin legs, close to its real colours](docs/images/photo-shape.jpg)

**A photo whose figure stands a little differently.** A drawing or an AI-made picture of the figure rarely has exactly the model's pose: the legs a little wider, the arms a little lower. When the figure was found with the AI (or fixed by hand), **Bend the photo a little to fit the model** (on by default) bends the photo by a few pixels so its outline meets the model's before the colours are read; the card says how much closer the outlines came ("the outlines overlap 96%, from 82% as lined up"). The colours themselves are still picked from the photo as it is.

**Tips for a good result.** The photo works best when it shows the very model you imported. If the picture has a second figure or other things touching the figure, paint them out with **Take away** (below) and press **Line it up again**. One photo only shows the front: the back is a good guess at best, so add a photo of the back if you have one, or touch it up with the brush and fill. With few filaments, dark details such as an open mouth or dark hair take the darkest colour there is; one more colour, or the brush, sorts that out.

**Click to colour** (new in 0.44): the quickest way to fix what the photo got wrong, or to colour a model part by part. On the photo card, choose **✨ Click to colour** and click on a part of the photo: the shirt, the hair, a boot. An AI (Segment Anything) outlines it in pink; click more of it to add (a second boot, the other sleeve), or choose **Click leaves out** (or Alt-click) to take a bit away. Pick a filament under **Paint it in** and press **Paint it**: the part of the model the outline covers takes that filament. **Right through** paints the back of that part too, as seen from straight behind (good for a shirt or shorts from a front photo). Each painted outline is a step on the **Paint list**, kept with the project, and it follows the photo if you line the photo up again. The first click downloads the AI (14 MB, once, checked before it runs) and reads the photo, which takes a few seconds; every click after that takes a fraction of a second. It all runs on your computer: the photo is not sent anywhere.

![Two clicks on the shirt in the photo, and the shirt painted on the model](docs/images/click-colour.jpg)

**Fixing the figure by hand.** On the photo card, **Figure it found** darkens everything the app takes for background. If it took in some background, or missed a part of the figure, choose what dragging on the photo does: **Take away** paints background out, **Add to the figure** paints a missed part in. Start with a big brush away from the figure, then use a small one near its edges. The colours use your fixes straight away; press **Line it up again** to line the photo up with them too. **Undo the last fix** and **Clear my fixes** take them off, and **Move the photo** goes back to dragging the photo into place. The fixes are saved with the project.

**Brush and fill** paint by hand:

| Tool | Key | What it does |
| --- | --- | --- |
| Brush | B | Paints where you drag. It lights up what it will paint before you press. |
| Fill | F | Fills one smooth area. |
| Eraser | E | Takes paint off. |
| Pick colour | I | Takes a colour from the model. |
| Recolour | R | Changes every part of one colour into another. |
| Box or lasso | A | Paints everything inside a box or a loop you draw: the side you see, or right through. |
| Move the view | V | Drag turns the model instead of painting. The **✋ Move** button in the view does the same and takes you back to your brush. |

**Moving while you paint** (new in 0.43): you don't need to switch tools. Drag **beside the model** to turn it, **right-drag** to turn it too, **hold Space** and drag anywhere, drag with the **middle button** to slide it, and **scroll** to zoom. On a touch screen, one finger beside the model turns it and two fingers zoom and slide; a stroke you started just before putting the second finger down is taken back. The view stops gliding the moment you start painting, so a stroke made straight after turning lands where you put it.

Keys **1** to **8** pick a filament, **[** and **]** make the brush smaller or bigger. **Mirror** paints both sides at once, **Repeat round the middle** copies each stroke 2 to 12 times round the model, and the **smart brush** stops at sharp edges.

**Paint list** shows every step in order; a later step paints over an earlier one. **◉** hides a step for now: it is left out of the model and the print until you press **◌** to show it again, and the Export tab reminds you. **✎** gives a step a name, such as "Eyes" or "Hair"; press Enter to keep it or Escape to leave it as it was. **Layers and colour changes** counts how many times the printer swaps colour, how much filament that flushes away and how long it takes, and can cut the model open at any layer. **Paint detail** decides how finely the model is split: finer follows small shapes better but makes bigger files. **Sharp edges** (on unless you turn it off) cuts each brush stroke, eraser stroke and painted picture into the model, so a colour ends exactly where you painted it rather than at the nearest triangle: a round dab prints round and a picture's colour edges run where the picture's do, even with coarse detail. A big model is cut a moment after you stop painting, and always before a download; until then it shows the triangles painted as before.

![The same strokes on coarse triangles: jagged on the left, smooth with Sharp edges on the right](docs/images/paint-sharp.jpg)


The paint goes into the 3mf files as slicer paint, so there is nothing to paint again in Bambu Studio, OrcaSlicer or PrusaSlicer.

## 7. Export: checks and files

![The Export tab: checks, material and time, and the files](docs/manual/export-tab.jpg)

**Before you print** lists what the app checked: that every part is closed, fits on your bed, has no walls thinner than your nozzle, uses no more colours than your printer loads, and so on. Fix anything red first; yellow items are advice. The **Printability** page shows where the model needs support, and **Optimize** turns it to need the least.

**Fix what it can** (new in 0.56, on the Printability page) does in one go what the object can fix by itself: a project box's **Make it all fit**, an imported model's repair (when the model doctor finds holes or flipped faces), and **Optimize for printing** when it needs support. It says what it did; Undo takes it back.

**Material and time** gives the grams, metres and cost of each filament and a rough print time.

**One solid per colour** (new in 0.58). Every object is built from pieces, and many of them overlap: a screw post reaching into a box's wall, letters standing in a plate, a cookie cutter's blade in its handle. A moment after each change, the app joins the pieces of each colour into one solid, on a helper thread so nothing waits. Then the files hold one clean solid per colour, with nothing left inside the plastic, and the weight counts every overlap once: a cookie cutter used to read about 6% heavier than it prints, a project box under 1% (other objects lie in between). **Before you print** says how many pieces were joined. Since 0.64.1 the **Printability** check runs again on the joined solids, so it checks exactly what the files hold (the page then says *Checked: each colour as one solid, as in the files*). With a brim it stays on the pieces, since the brim joins the solid. The joining uses the cutting tool (0.6 MB, downloaded once, checked before it runs). If it can't be downloaded, the files are made as before, slicers join the pieces as they load, and the zip's `README.txt` says why.

**Colour swap heights** is for printers that load one colour at a time. It lists the colour to start with, then each layer where the printer should pause so you can load the next spool. Painted colours count too: each height band or stripe is a swap. To add the pauses:

- **PrusaSlicer**: slice, move the layer slider in the preview to each height and click the **+** beside it.
- **Bambu Studio** and **OrcaSlicer**: slice, move the layer slider to each height, right-click it and choose **Add pause** (or **Change filament**).

The heights are the top of the first layer in the new colour, as the slider shows them. A layer that has two colours at once (the foot of a name sunk into its plate, say) prints in the colour already loaded. A colour that only ever shares its layers with another, such as a spot of paint on the side of a vase, can't be printed this way: the check names it, so print it as a separate part or paint it in bands.

**Files.** **Download print files** makes a zip with:

- `model-bambu.3mf` for Bambu Studio (drag it in and choose **Import geometry only**), and `model-prusa-orca.3mf` for PrusaSlicer and OrcaSlicer, with every part assigned to its filament;
- a coloured OBJ, one STL per filament and one merged STL;
- printing notes and the project file;
- for a one-colour-at-a-time printer, `colour-changes.txt`: where to pause and which spool to load;
- for a project box made in parts, a pair of 3mf files for each plate (`plates/plate-1-bambu.3mf`, `plates/plate-1-prusa-orca.3mf` and so on), an STL for each part, and `how-it-goes-together.txt`. Print the plates one at a time; the model files above hold every plate side by side.

Also on this tab: **A keychain for every name**, **Share a link**, the **Project file** buttons and **Slicer notes**.

## 8. The 3D view

- **Drag** to turn the model, **right-drag** (or two fingers) to move it, and **scroll** (or pinch) to zoom.
- On the Art tab, **click the model** to move the selected picture there.

The buttons above the model:

| Button | What it does |
| --- | --- |
| ◱ ▣ ▤ ▥ ◧ ◨ ⊟ | Look from an angle, from above, the front, behind, the left, the right or below |
| ⟳ Turn over | Shows the model upside down, to see the side that prints on the bed (the files do not change) |
| ◇ Wireframe | Shows the triangles |
| ⊞ Layout | Lays the parts out as they print, side by side |
| 📏 Rulers | Shows the size on the model |
| ↔ Measure | Click two points to measure between them; it snaps to corners |
| ✂ Section | Cuts the model open at a height, to look inside |
| ◎ Save a picture | Downloads a PNG of the view |

On a narrow screen the seven view buttons fold into one, **◱▾**, which opens them.

The **Explode** slider pulls a model with several parts apart.

The view is only drawn again when something changes, so an open Leterlabs Studio left alone does not keep your computer's or phone's graphics busy. Clicking or brushing on a big model is quick however many triangles it has, and the printability check works in the background while you carry on.

## 9. Saving, opening and sharing

- Your work is **saved in this browser** as you go, and comes back when you open the app again. Settings can turn this off.
- An **imported model** is kept in this browser too (the last four, up to 300 MB), so it comes back with your work, from the recent list and from a share link opened in the same browser. It never leaves your computer. **Clear saved work in this browser** in Settings forgets them.
- **Ctrl+S** (or **Save project** on the Export tab) downloads a project file (`.json`) with everything in it, pictures and imported models included. **Open project** opens one again. The last three projects you saved or downloaded files for are listed there too, to open with one click.
- **Share a link** puts your design in a link to send to someone. Pictures are left out of links; send the project file for those.
- **Start over** clears everything for a new project.

### Colours and look (Settings ⚙ → Look)

New in 0.69. These stay in this browser, for every project.

- **Match system, Light or Dark.**
- **Colours:** Leterlabs Studio's own teal, **Retr0+ (the website)**: the deep violet, purple and gold of forge.retr0plus.se, always dark,
  with faint scanlines over the view. Or **Forest**, **Sunset**, **Rose**, **Ocean**, **Graphite**, or **Your colour** from a colour picker
  (the text on it turns dark or light to stay readable). The bed in the 3D view takes the colour too.
- **Behind the model:** soft light (as before), **perfboard dots** (like the website), a **grid**, a **blueprint**, or plain.
- **Big or small pictures** in Start from.

![Leterlabs Studio in the Retr0+ colours, with the perfboard behind the model](docs/images/look-retro.jpg)

High contrast (Easy reading) works with every scheme; with Retr0+ it uses the website's own high-contrast colours.

## 10. Easy reading

The **Aa** button in the top bar:

- makes all text and buttons bigger, up to 175%;
- switches on high contrast;
- uses Atkinson Hyperlegible, a font drawn for people with low vision;
- keeps messages on screen longer, or until you click them, and can read them aloud;
- can put a **pattern** on each filament (stripes, dots, hatching) on the model and the swatches, so colours can be told apart without seeing colour.

The **🔊** button reads the open page aloud. Everything can be reached from the keyboard: Tab moves between controls and the arrow keys move between tabs and page icons. Your Easy reading choices are kept in this browser.

## 11. Keyboard shortcuts

| Keys | What they do |
| --- | --- |
| Ctrl+Z | Undo |
| Ctrl+Shift+Z or Ctrl+Y | Redo |
| Ctrl+S | Save the project file |
| Delete | Remove the selected picture (Art tab) |
| Arrow keys | Nudge the selected picture 0.5 mm (Art tab); with Shift, 2 mm |
| 1 to 8 | Pick a filament (Paint tab) |
| [ and ] | Smaller or bigger brush (Paint tab) |
| B F E I R A V | Brush, fill, eraser, pick colour, recolour, box or lasso, move the view (Paint tab) |
| Escape | Close a window |

On a Mac, use Cmd instead of Ctrl.

## 12. Printing tips

- **Flat pieces** print face down on the bed with no supports.
- **Iron-on patches** in TPU flex with the fabric. **Car badges** in ASA or PETG: PLA softens in a hot car. **Keychains** in PETG last longer in a pocket.
- **Lithophanes** print standing up, in white PLA at 100% infill. Light them with an LED only.
- **Tea lights and lamps**: LED tea lights only, never a real flame.
- **Jigsaws** print assembled: snap the pieces apart afterwards. A gap of 0.2 to 0.3 mm suits a 0.4 mm nozzle.
- **Phone cases** print in TPU so they snap on. Print the fit test rim first.
- **Bobble heads**: print the spring in TPU. The head prints standing on the flat under its chin: since 0.64.2 it's **shaped to print** underneath (a cone under the chin, a skirt under a cap's brim), so it needs no support; choose **Round** under **Head extras** for a perfectly round head, with support. The weight pocket in the base has a pointed roof, so the body needs none either.
- **Mains boxes**: use a certified, enclosed power supply module, earth the inlet and print in PETG or ASA.
- **Cookie cutters**: PETG, two walls, no infill. Wash by hand.
- **Colour changes cost filament.** A picture with many small colour areas across many layers flushes a lot of filament on an AMS. The Paint tab's Layers page shows how much before you print.

## 13. When something goes wrong

**"Things to check" in the status line.** Open the Export tab: each item says what is wrong and what to do.

**The picture prints in the wrong colours.** Each colour goes to the nearest filament. Set your filaments on the Colours tab to what you have loaded, or leave colours out on the Art tab.

**Part of the picture is missing.** The colour round most of the picture's edge is taken as its background and left out (the preview shows it as a checked pattern); tick **Print the background too** to print it. Very thin lines (under about two steps of the picture's **Edge quality**) are also dropped, because the nozzle cannot print them: a higher **Edge quality** keeps them.

**The model looks empty.** Some objects are made from a picture (cookie cutter, lightbox, jigsaw, tracer, circuit board, lithophane): add one on the Art tab.

**An opened project has no model.** Projects saved in the browser and share links leave out imported models. Open the same model file again and its paint comes back.

**"Could not build the model" or "This artwork could not be laid on the model".** The message says what went wrong and where. Undo (Ctrl+Z) takes back the last change; artwork that cannot be laid on the model is left out until you move or remove it on the Art tab. If it keeps happening, a screenshot of the message helps the developers find it.

**"Leterlabs Studio could not start".** A website that serves Leterlabs Studio with very strict security settings can block the part of the app that makes the shapes. Download `index.html` again from where you got it and open that file instead.

**"This model has gaps in its surface, so it can't be cut".** Engraving, inlays and **Cut it flat** need a closed model. Until then the picture is shown raised. Repair the model and open it again: in Bambu Studio or OrcaSlicer, right-click it, choose **Fix model**, and export it as STL or 3MF.

**"The cutting tool could not be downloaded".** Engraving, inlays, cutting flat, box shapes and joining each colour's pieces into one solid download a small tool once (0.6 MB). Check the internet connection, then change any setting to try again (the files download without it: their pieces are joined by the slicer instead). A website that blocks downloads from other sites needs `manifold.js` and `manifold.wasm` in a `models` folder next to `index.html`.

**"The AI figure finder could not be loaded".** It downloads once from the internet (about 19 MB). A website that blocks downloads from other sites needs its files in a `models` folder next to `index.html` (the file `models/LICENSE.md` on GitHub says which). Finding the figure by colour, and the downloaded `index.html`, work without that.

**I want an earlier version.** Published versions of this studio are on the [Releases page](https://github.com/EfkaStudio-prd/LetterLabsStudio/releases) (also linked from About, ⓘ); until a version is published there, download the current `index.html` from the repository. Projects saved in one version open in later ones.

**The app feels slow.** Since 0.59 the slow steps (measuring and tracing letters and outlines, a picture's colours, a relief's depth, a painted model's mesh) are kept, so a change that doesn't touch them, such as a plate's thickness or a sign's depth, takes about half the time it did, a relief's about a sixth. The first build of a new name or picture still takes as long. Since 0.60, while you drag a slider on a name plate, sign, business card or jigsaw, the model follows the slider as a rough preview (half the detail), and the exact model is built a moment after you let go; the checks and downloads always use the exact one. In Settings, lower **Maximum preview detail**. On the Paint tab, choose coarser **Paint detail**. Some websites do not let the app use a helper thread, so the printability check works on the page itself there and changes take a little longer than in the downloaded file.

**My slicer shows one colour.** Open the 3mf that matches your slicer (see Export → Slicer notes). In Bambu Studio, if the 3mf will not open, import `model.obj` and accept the colour dialog.

**Bambu Studio says "The 3mf is not from Bambu Lab, load geometry data and color data only".** That is normal: Bambu Studio says it about every 3mf made by another app, and the model, its paint and each part's filament still load. To skip the message, drag the file in and choose **Import geometry only** (or use File → Import). Your own printer and filament settings stay as they are, so set the filament colours in Bambu Studio's filament list.

## 14. Privacy

Leterlabs Studio runs entirely on your computer. Your pictures, photos, models and projects are never uploaded. The page loads three code libraries from jsDelivr, a public service for open-source code, so that service sees the page was opened; the fonts are built in. The cutting tool (0.6 MB) downloads in the background after the first model is built, to join each colour's pieces into one solid; the AI figure finder downloads only when you ask for it. Both come from the same place as the page where it has its own copy (else from jsDelivr), are checked before they run, and run on your computer. There are no accounts, no tracking and no adverts. **AI help** is off unless you set it up: then the words you type for it go to Anthropic (with your own key) or to Ollama on your own computer (below).

Leterlabs Studio is based on Maker Forge and open source under the MIT licence.

### AI help

Optional, and off until you set it up in **Settings (⚙) → AI help**. It powers **Plan it with AI** for project boxes and **Design it with AI** in the icon maker. Without it, both still work from the words you type and the ready-made ideas.

- **Claude (your API key):** paste a key from console.anthropic.com. Using it is billed to your Anthropic account. The key goes only from this page to Anthropic; it is never put in a project, a share link or an exported file. It is forgotten when you close the page unless you tick **Remember the key in this browser**. **Model** is `claude-opus-5-5` unless you change it.
- **On this computer (Ollama):** free and offline. Install Ollama from ollama.com, run `ollama pull llama3.2` (or another model, named under **Model**), and let this page talk to it: set the `OLLAMA_ORIGINS` setting to this page's address (shown in Settings) and restart Ollama. Small models make more mistakes.
- **Test it** asks for a one-line hello, to check it works.
- What is sent: the words you type, the lists of board, opening and icon names, and your filament colours. Never pictures, models or projects. The AI never makes the shape itself: it answers with names from the app's lists, every value is checked like a project file, and the app lays everything out.
- On a website with strict security settings the AI may be blocked; the downloaded file always works.

# Leterlabs Studio by Dwirafa Studio

**A single-file letter and signage studio.** Design solid letters, front-lit channel signs, halo letters, side-lit and trimless shells, two-colour stacked letters, acrylic faces and ledge frames, then export **true-size SVG and DXF** cut files for a laser or CNC, plus printable 3MF, STL and OBJ. The shared engine also makes keychains, business cards, patches, lithophanes, project boxes and more.

Free and open source (MIT). One HTML file: no install, no account, no uploads. It runs on your own computer, tablet or phone, even offline.

> **This repository is a rebranded fork.** [EfkaStudio-prd/LetterLabsStudio](https://github.com/EfkaStudio-prd/LetterLabsStudio) is forked from [Retr0Plus95/Maker-Forge](https://github.com/Retr0Plus95/Maker-Forge) at 0.71.1 and presented as **Leterlabs Studio by Dwirafa Studio**, keeping the Maker Forge engine and its MIT attribution. Internal names stay compatible by design — the `MakerForge` object, the `"Maker Forge"` project key and the `makerforge.*` storage keys — so projects saved by either build open unchanged here.

[![Licence: MIT](https://img.shields.io/badge/licence-MIT-2a9d8f)](LICENSE)
[![Version 0.71.1](https://img.shields.io/badge/version-0.71.1-1f6f8b)](CHANGELOG.md)
[![Runs in the browser](https://img.shields.io/badge/runs%20in-your%20browser-e9c46a)](#get-started-in-a-minute)
[![Exports 3MF, STL, OBJ, SVG, DXF](https://img.shields.io/badge/exports-3MF%20·%20STL%20·%20OBJ%20·%20SVG%20·%20DXF-d1495b)](#printers-and-slicers)

**[Get started](#get-started-in-a-minute)** · **[User manual](MANUAL.md)** · **[What's new](CHANGELOG.md)** · **[Examples](#what-you-can-make)** · **[FAQ](#questions)**

![Leterlabs Studio with the iron-on patch example: the settings on the left, the 3D preview in the middle and the Start from sidebar on the right](docs/manual/overview.jpg)

---

## What's new in this fork: the Leterlabs sign module

The sign work lives on the Make → Sign page and is built around one rule: **the traced millimetre contours are the single source for every product** — the printable mesh, the true-size SVG/DXF cut files and the guidance in the panel. Cut files are never traced from the 3D preview or a screenshot, and there is no fake G-code: no slicer/CAM engine is bundled, so exports stay honest (mesh for printers, contours for laser/CNC).

![Leterlabs Studio letter pipeline: text and built-in fonts are traced by buildSign into signInfo.cad polygons in millimetres, the single source for the printable mesh, the true-size SVG and DXF cut files, and the 3D preview](docs/leterlabs-architecture.svg)

<sub>Design diagram — source: [docs/leterlabs-architecture.html](docs/leterlabs-architecture.html) · module notes: [docs/leterlabs-sign-module.md](docs/leterlabs-sign-module.md)</sub>

**Thirteen letter styles**, each printing flat on its back and needing no supports:

| Style | Geometry | Parts (filaments) | Cut-file layers |
| --- | --- | --- | --- |
| **Solid** | Thick letters; keyhole or pin pockets in the back | Letters | `LETTERS` (`BACK` on a board) |
| **Front-lit** | Hollow channel letters; diffuser faces drop onto a 45° ledge | Letters + Diffuser faces | `FACE`, `WALLS`, `BACK`, `LEDGE` |
| **Halo** | Closed face with returns, open back for back-light spill | Halo letters | `FACE`, `WALLS` |
| **Face** | Flat face panels to print thin or cut from acrylic | Face panels | `FACE` |
| **Ledge frame** | Frame only: walls with an inner ledge, open both sides | Ledge frames | `FRAME`, `WALL` |
| **Neon** | Groove for silicone LED neon strip on a board round the text | Board + Walls | `BOARD`, `WALLS` |
| **Side-lit** | Back plate + translucent returns; opaque cap overlaps the returns by 0.5 mm, leaving a lit border | Returns and backs + Face caps | `FACE`, `WALLS`, `BACK` |
| **Trimless** | Back plate printed with the walls; full-size face sits flush, no ledge | Trimless bodies + Face caps | `FACE`, `WALLS`, `BACK` |
| **Double layer** | Full base + inset top face, printed flat in two colours and glued | Base letters + Top letters | `BASE`, `TOP` |
| **Printed back** | Channel letters with the back printed as its own part, holes straight through it; faces drop in | Printed backs + Returns + Diffuser faces | `FACE`, `WALLS`, `BACK`, `LEDGE` |
| **Full 3D** | Returns frame the letter; diffuser face cap and back cap both fit **inside** on 45° ledges | Return frames + Diffuser faces + Back caps | `FACE`, `WALLS`, `BACK`, `LEDGE` |
| **Hollow back** | Diffuser face on returns, back open for wiring; printed standoffs | Hollow-back letters + Mount standoffs | `FACE`, `WALLS` |
| **Thin-edge** | Thin acrylic face in a printed frame, edge-lit; plywood back cut from the files | Edge frame (sheet and plywood cut from the files) | `FACE`, `WALLS`, `LEDGE`, `PLYBACK` |

Side-lit and trimless mount through the back plate (keyholes or screw holes, heads inside the hollow letter) and can add a wire hole per letter; double layer keeps its keyhole/pin pockets in the base, hidden by the top. The panel works out the LED strip length for the lit styles. Every style also offers separate letters, a joining rail, or a board.

**24 signage faces were added** (all OFL, built in as WOFF2 subsets — the browser only decodes the subsets a sign uses):

- *Advertising batch:* Monoton, Bungee Shade, Bungee Inline, Audiowide, Russo One, Black Ops One, Staatliches, Squada One, Rubik Mono One, Zen Dots, Michroma, Archivo Black.
- *Signage batch:* Bungee Hairline, Bungee Outline, Wallpoet, Faster One, Rammetto One, Shrikhand, Saira Stencil One, Teko 700, Passion One 700, Chakra Petch 700, Rajdhani 700, Rye.

Together with the original lettering fonts that makes 58 families in `FONTS` (plus Atkinson Hyperlegible for Easy reading), packed as 171 subset files. Licences per font: [fonts/LICENSES.md](fonts/LICENSES.md) — check them before commercial production runs.

**Clean-room styles, not copies:** Printed back, Full 3D (caps inside), Hollow back and Thin-edge (acrylic + plywood) are built here from the behaviours a style catalogue like Akson3D advertises, with our own geometry, guidance and cut layers. **Double LED** and **Two-tone front** follow once their catalogue cards are known in full.

---

## What you can make

Every button in the **Start from** sidebar opens with a finished example, so you can see what it makes before you add anything. Drop in your own picture and it takes the example's place. Any object can carry text, an icon or (new in 0.56) a QR code from the Art tab, and **Fix what it can** on the Export tab runs the fixes each object knows. Your printer's fits (the calibration test prints) are kept per material and used everywhere.

![Eighteen examples: a mountain patch, a winged car badge, a phone case with a retro sunset, a hot-air balloon jigsaw, an LED-heart circuit board, a bobble head, a Christmas ornament, a pixel cat on plastic canvas, a lighthouse lithophane, a sunset lightbox, a honey-bee coaster, a contour-map plaque, a whale puzzle, a forest tea light, a painted vase, a painted planet, a project box with a logo and a cactus pot](docs/images/examples-gallery.jpg)

| Make | From | Good to know |
| --- | --- | --- |
| **Name keychains, name tags, bag tags** | A name, with charms (♥ ★ any emoji) and a small picture | 34 fonts, raised or engraved letters, a surname on a second line, a credit on the back (your website, for keychains you give away), double-sided tags, one keychain per name from a list |
| **Signs: house numbers, shop signs, neon** | Your text | Solid letters with keyholes; front-lit, side-lit and trimless lit letters for an LED strip; two-colour stacked letters; a groove for LED neon strip; letters on their own, on a rail or a board; the strip's length worked out |
| **3D reliefs from photos** | A photo of a face, a pet or a place | An AI depth model (in your browser, downloaded when asked for) makes nearer parts stand higher; plaque, round, arch or heart; or rising with brightness |
| **Gears, bolts and nuts, hinges, snap-fits** | A few numbers | Involute spur gears with the shafts' distance worked out; ISO metric threads M3 to M30 or your own; a hinge that prints already assembled; a snap-fit clip; a fit test that finds your printer's play, used by every part |
| **Blooming flower lamps** | A few choices | Touch it and the petals open and light up; a tulip, a rose or a lotus; it holds itself open or closed with the servo off; four servos or your own; the board's USB, a USB-C socket, a DC jack or a battery with its charge board and switch; the sketch for the board |
| **Bird houses with a camera** | The bird | Sized for blue tits to starlings, or an open front; the front slides out for cleaning; a loft under the roof for an ESP32-CAM looking down at the nest, a motion sensor, an 18650 battery or USB-C power and a solar panel; how long the battery lasts; the camera's sketch |
| **Arrow nocks** (the owner's own design) | Your shafts and bowstring | Slip-over, tapered or push-in, shaft sizes from 5 mm to 3/8 in; crush ribs or glue grooves; the throat's snap and lead-in; flats and a tapered head; the cock-vane ridge at any angle; initials and arrow numbers, engraved or raised; upright, tilted or on its side; a fit test; the weight in grains |
| **Fix-it parts** | Sizes from your calipers | Knobs for D or round shafts, leg caps and tube plugs, shelf supports, battery covers, cable clips, spacers and washers, an inline fuse holder, up to 24 at a time |
| **Business cards** | Your name and details, and a logo | Bank-card size or any other; QR codes (a link, a contact card, Wi-Fi and more) read straight from the print; an NFC tag sealed inside; borders, bands and 15 patterns; flush colours face down, raised or engraved; a card for each name in a list |
| **Iron-on and sew-on patches** | A logo or drawing | Thin and flexible in TPU |
| **Car and bike badges** | A logo | Long badge shape; ASA or PETG |
| **Christmas ornaments and baubles** | A picture | Round, star or heart, with a hanging hole |
| **Phone cases** | A picture inlaid in the back | 75 phones, iPhone SE to iPhone 18 Pro Max, Galaxy S26, Pixel 11; fit test rim; TPU |
| **Lithophanes and lithophane lamps** | A photo | Flat, curved or cylinder for an LED tea light; test strip |
| **Jigsaw puzzles and kids' puzzles** | A picture | Prints assembled in one go; frame or tray; shuffle the cut |
| **Cookie cutters** | A silhouette | Follows the picture's outline |
| **Lightboxes and paper-cut shadow boxes** | A photo | Backlit colour panel or stacked layers, frame, stand, LED channel |
| **Circuit-board art (PCB look)** | A schematic or PCB screenshot | Raised copper on solder mask, mounting holes, edge fingers |
| **Plastic canvas, mosaics, pixel art** | A small picture | One square per stitch |
| **Bobble heads** | A face | Printed spring neck |
| **Tea lights and lanterns** | A silhouette or a photo | LED only |
| **Photo frames, plaques, coasters, cylinders, spheres, vases** | A picture, or paint | Frames for a photo (10 × 15 cm, A5 and others) with a back panel, stand and keyholes; stands for plaques and desk signs; turned shapes: vase, egg, cone, dome, ring |
| **Project boxes and electronics enclosures** | Openings and a lid logo | About 150 openings (with a search): USB-C and charging boards, buttons, switches, fans, displays, pilot lights, the ESP32-CAM, motion and distance sensors, speaker grilles; labels; screw ears, hanging tabs, a DIN rail clip, strap loops, SKÅDIS hooks or pegboard pegs; Raspberry Pi case, power bank box, PSU box; fit test; a box bigger than your bed is made in parts that screw together; over 60 boards and modules on standoffs (screws or printed snap pins) or in cradles (snug ribs or snap clips, no glue), several in one box, a board's ports added for you; levels (up to three floors, held by corner posts, screw brackets on the walls or posts where you put them, each with mounting holes, zip-tie anchors and cable passes), short lid posts that leave the corners free, cable channels up the walls, rooms with interlocking dividers and a fan (on the floor or a level, and Arrange it for me keeps every board inside a room), 38 batteries in strap trays (LiPo pouches, RC packs, 18650 and more), the parts shown inside; **Arrange it for me** (the smallest box that holds them); **Describe your project** fills the box in from a line of words; a multicolour icon for the lid; words, icons and pictures on any face, engraved, inlaid or raised, and every opening labelled in one click; a list of the screws, inserts and parts it takes; snap catches and a hinge for a press-fit lid; a gasket groove; a battery under a door in the floor; boards, art and posts dragged into place in the 3D view; **a plan of the inside** to see and move every part and opening, a catalogue of the parts and openings drawn to scale, their names in the 3D view; boards on the walls or under the lid; wiring with lengths to cut; your own boards from KiCad; heat and vent advice; one-click recipes; chamfered or rounded lids, grooved or hexagon walls and a coloured band; the box grows on one side, by just enough, when something does not fit, Shrink to fit and Make it all fit; **a calibration card** whose results every box uses (your printer's fits); how long the batteries last; nut pockets instead of heat inserts; a gasket you print in TPU; rain hoods, a breather and a solar panel on the lid for boxes outdoors; a tripod nut or magnets under the floor; scales round knobs; printed button plungers, light pipes and clear windows; a flexing button in the lid; a camera holder in the lid; drilling templates and DXF drawings of the faces (for a bought box too); boards from KiCad, EasyEDA and Eagle or measured from a photo, and your own parts kept for every project; an ESPHome or Arduino starter from the wiring; step-by-step assembly instructions; a floor grid of mounting holes, board names on the floor, channel covers, spacers and zip-tie mounts; optional AI help (your own Claude key, or Ollama on your computer) |
| **Replacement parts from a photo** | A photo of a flat part on paper | Photo to 3D tracer, true circles for holes, SVG and DXF outlines |
| **Your own model, painted** | An STL, OBJ, 3MF, GLB or glTF | Up to 8 colours, by hand, automatically or from a photo (click a part of the photo and an AI outlines it: Paint it); turn the view while you paint without switching tools; text and pictures raised, engraved or inlaid; cut flat to stand |
| **AI-made 3D models, in colour** | A GLB, or an OBJ with its MTL and pictures, from Meshy, Tripo, Rodin or any 3D app | Opens in its own colours, turned into the filaments you have |

---

## Why Leterlabs Studio

- **Multi-colour without painting in the slicer.** Every colour of your picture becomes its own part, assigned to its own filament, so the 3MF opens in Bambu Studio, OrcaSlicer or PrusaSlicer ready to print on an AMS, AMS lite, MMU3, CFS or ACE. One-colour printers get a list of the layers at which to pause and swap filament, painted colours included, and a `colour-changes.txt` that says how to add the pauses in each slicer.
- **Printer-aware checks.** Choose your printer (39 models) and the app checks that the design fits the bed, uses no more colours than the printer loads, has no walls thinner than the nozzle and needs no surprise supports. It estimates grams, cost and time, including the filament flushed at every colour change.
- **Engrave, inlay and cut.** Text and pictures can stand out, be cut into the surface, or be set in flush in their own colours, on anything from a coaster to an imported figure. An imported model can be cut flat at the bottom so it stands.
- **Photo to 3D.** Trace a real part from a photo, turn a photo into a lithophane or a relief, or colour a 3D model from a photo of the real thing, its colour edges following the model's own folds and seams (with an optional small AI model that finds the figure on a busy background, the photo bent to fit when its pose differs a little, and a brush to fix what it found by hand).
- **AI where it helps, on your computer.** Cut the subject out of a photo with one click, so only your pet or your face prints on a keychain or a badge. Open a textured model from an AI 3D generator and print it in its own colours. The AI runs in your browser; nothing is sent anywhere.
- **Private.** Nothing is uploaded, ever. No account, no tracking, no adverts.
- **On a phone or tablet too.** On a phone the model sits on top and the settings scroll below it; Start from and the less-used buttons open from the top bar. Every setting, and **Download files**, is within reach on a small screen.
- **Easy to read.** Bigger text up to 175%, high contrast, a font made for low vision, messages read aloud, and patterns that tell filaments apart without colour.

---

## Screenshots

| Start from: every button shows its example | Art: your picture split into your filaments |
| --- | --- |
| ![The Start from sidebar with a 3D picture on every button](docs/manual/start-sidebar.jpg) | ![The Art tab with the mountain patch split into navy, cream, marigold and teal](docs/manual/art-tab.jpg) |
| **Business card**: the front, face down on the bed | **The back**: a contact card's QR code on a banknote pattern |
| ![A black business card with a gold border, a flame logo, a gold name, details with icons and a QR code](docs/images/business-card.jpg) | ![The back of the card: a cream QR code patch on a red guilloche pattern, with Scan to save my details under it](docs/images/business-card-back.jpg) |
| **Lit letters**: hollow, for an LED strip, with faces that drop in | **Neon style**: a groove for LED neon strip on a board round the text |
| ![Charcoal channel letters spelling BAR, hollow, with their white faces printed flat beside them](docs/images/sign-lit.jpg) | ![The word PLAY in red walls with a groove for LED neon, on a charcoal board that follows the letters](docs/images/sign-neon.jpg) |
| **3D relief from a photo**: AI depth, carved so a head stays round | **Model doctor**: holes, flipped triangles and shells found, repaired and simplified |
| ![An arch-shaped relief of a bobble head figure: the head a dome, the body standing out, made from a picture with the AI depth model](docs/images/relief-ai.jpg) | See [the manual](MANUAL.md#the-model-doctor) |
| **Mechanisms**: two gears meshed, with the shafts' distance worked out | **Bolt and nut**: ISO threads that print standing, with your printer's play |
| ![Two yellow spur gears meshed, 24 and 12 teeth, with D-shaped shaft holes and hubs; the panel says to put the shafts 27 mm apart](docs/images/fit-gears.jpg) | ![A red M10 bolt with a hex head beside its nut](docs/images/fit-bolt.jpg) |
| **Mechanical parts**: 26 parts to build with, servo mounts to gears, each with its connectors and BOM | **Fix-it parts**: a replacement knob for a D shaft, printed on its top |
| ![Six parts from the library: an SG90 servo mount, a printed servo horn, an ESP32 board tray, a NeoPixel ring holder, a pin hinge and a spur gear](docs/images/parts-library.jpg) | ![A dark fluted knob with a D-shaped hole, upside down as it prints](docs/images/fit-knob.jpg) |
| **Keychain**: a surname on a second line, and a credit on the back | **Blooming flower lamp**: touch it and the petals open and light up; it holds itself with the servo off |
| ![The Emma keychain with Svensson on a second line under the name](docs/images/fit-name.jpg) | ![The flower lamp: a tulip closed, the tulip open, a rose and a lotus open](docs/images/flower-lamp.jpg) |
| **Bird house**: a camera in the loft looking down at the nest, solar charged | **The flower lamp's power**: a battery, its charge board and a switch in the base |
| ![The bird house put together, its loft from above with the camera, battery and motion sensor, and cut down the middle](docs/images/birdhouse.jpg) | ![Inside two flower lamp bases: two 18650 cells with the charge board at the wall, and a DS3218 servo with a DC jack](docs/images/flower-power.jpg) |
| **Arrow nocks** (the owner's design): slip-over, tapered, push-in; a fit test numbered by engraving | **Colours**: Retr0+ (the website's purple board), five more, or your own |
| ![Three arrow nocks on their shafts, and a fit test of five with engraved numbers](docs/images/arrow-nocks.jpg) | ![Leterlabs Studio in the Retr0+ colours, with the perfboard behind the model](docs/images/look-retro.jpg) |
| **From the workshop**: the owner's RGB lamp controller box and bench supply case, as quick starts | **Fume extractor**: the owner's Sir Sucks-a-Lot, one or two fans, a carbon filter, a display and a knob |
| ![The owner's three boxes: the RGB lamp controller's box, and the bench supply's left and right halves with their lids](docs/images/workshop-boxes.jpg) | ![The fume extractor put together, orange with a white front panel, and its four parts laid out to print](docs/images/fume-extractor.jpg) |
| **Phone case** with a picture inlaid in the back | **Paint** any model: a fade, stripes and bands |
| ![A phone case turned over to show a retro sunset inlaid in its back](docs/images/phone-case-example.jpg) | ![The Paint tab with a vase painted in teal, gold and apricot](docs/manual/paint-tab.jpg) |
| **Trace a part** from a photo on paper | **Lightbox** with a backlit colour panel, frame and stand |
| ![A bracket traced from a photo, with its holes found](docs/images/tracer-example.jpg) | ![A sunset lightbox laid out as it prints, fitting a 256 mm bed](docs/images/lightbox-example.jpg) |
| **Colours**: the filaments you have loaded | **Export**: checks, material, time and files |
| ![The Colours tab with four filaments for the jigsaw](docs/manual/colours-tab.jpg) | ![The Export tab with the car badge ready to print](docs/manual/export-tab.jpg) |
| **Engrave or inlay** text and pictures, into imported models too: a number set flush in a figure's shirt, the figure cut flat to stand | **Inlaid**: a picture set flush into a coaster, in its own colours |
| ![A footballer figure in its own colours, cut flat at the feet, with a dark 10 inlaid flush in the white patch on its back](docs/images/cut-figure.jpg) | ![The Art tab's How it prints page with Inlaid chosen, and a bee and honeycomb inlaid flush into a hexagonal coaster](docs/manual/art-cut.jpg) |
| **Models with their own colours**: a GLB like AI model makers give | **Fix the figure by hand**: the background darkened, brush strokes to correct it |
| ![A footballer figure opened from a GLB with a colour picture, painted in its six colours on the Paint tab](docs/images/model-colours.jpg) | ![The photo card with a bookshelf photo: the figure found, the background darkened, and the Take away and Add to the figure brushes](docs/images/photo-fix.jpg) |
| **The user manual**, built in (press ?) | **Easy reading**: bigger text and high contrast |
| ![The user manual window inside the app](docs/manual/help.jpg) | ![The app at 130% text size with high contrast](docs/images/easy-reading.jpg) |

**Colour from a photo** follows the model's shape: one photo of the front, and the back the photo can't see comes out right too.

![The test figure: its front photo; seen from behind as coloured before version 0.30, a patchwork with blue legs; as coloured now, a red shirt, white shorts and skin legs; and its real colours](docs/images/photo-shape.jpg)

**A QR code on anything** (new in 0.56): a link, text or a WiFi login on a keychain, a sign or a box lid, printed in two filaments and read straight from the print.

![A name keychain with a QR code tag beside the name, black squares on cream](docs/images/qr-art.jpg)

**Project boxes in any shape**: round with a lid that twists on, hexagonal, octagonal, a sloped console or a clamshell, every opening cut square to its own face, each printing without support (new in 0.57).

![Round with a twist-on lid, a hexagon, an octagon, a sloped console and a clamshell](docs/images/box-shapes.jpg)

**Project boxes that fit your printer**: print the calibration card once (every way a box holds a part, three sizes of each), pick what fitted best, and every box after uses your sizes (new in 0.55).

![The calibration card: cradles with ribs, clips and the rim alone, strap loops, snap pins, insert holes and screw standoffs, each in three sizes](docs/images/box-calibration.jpg)

**Project boxes, described in words**: type what goes in it and the boards are arranged, the openings placed, and an icon made for the lid (new in 0.43).

![The icon maker: a fan with a snowflake on a hexagon badge, inlaid into a project box's lid](docs/images/icon-maker.jpg)

**Sharp paint edges**: each stroke, box, lasso and painted picture is cut into the model, so a colour ends where you painted it.

![The same strokes on coarse triangles: jagged on the left, smooth with Sharp edges on the right](docs/images/paint-sharp.jpg)

**On a phone**: the model on top with the settings below, Start from, and the ⋯ menu.

![Three phone screens: the iron-on patch with its settings below it, the Start from quick starts over the page, and the menu with Redo, Easy reading, Light or dark, Settings, User manual and About](docs/images/phone.jpg)

More pictures of the painter, phone cases, project boxes and printers are in [What's new](CHANGELOG.md).

---

## Get started in a minute

1. **Get the app.** Download [`index.html`](index.html) (on GitHub: open it, then **Download raw file**), or clone this repository. Open it in Chrome, Edge, Firefox or Safari. That is the whole install. Versions published from this repository will be on its [Releases page](https://github.com/EfkaStudio-prd/LetterLabsStudio/releases); until then, the current build is the `index.html` in this repository.
2. **Pick something** under **Start from**: a keychain, a business card, a patch, a puzzle, a phone case. A finished example appears.
3. **Add your picture** on the **Art** tab. It takes the example's place.
4. **Choose your printer** and set your filament colours on the **Colours** tab.
5. **Download files** on the **Export** tab and open the 3MF in your slicer.

The [user manual](MANUAL.md) walks through every tab, tool and setting, with printing tips and answers to common problems. The same manual is inside the app behind the **?** button.

---

## Printers and slicers

**Slicers:** Bambu Studio, OrcaSlicer and PrusaSlicer open the 3MF with every part on its own filament; painted models keep their paint (`paint_color` and `mmu_segmentation`). Any slicer can use the STL per colour or the coloured OBJ.

**Printers (39):** Bambu Lab A1 mini, A1, P1P, P1S, X1C, X1E, P2S, X2D, H2S, H2D and H2C (AMS, AMS lite, AMS 2 Pro); Prusa MK3S+, MK4, MK4S, CORE One, CORE One L, XL and MINI (MMU3); Creality Ender 3, K1, K1C, K1 Max, Hi Combo and K2 (CFS); Elegoo Neptune 4 and Centauri Carbon; Anycubic Kobra 2, Kobra 3 Combo and Kobra S1 Combo (ACE Pro); Qidi Q2 and Plus4; Snapmaker U1; Flashforge AD5X; Sovol SV08; Voron 2.4; and a custom profile. Each sets the bed size, nozzle, layer height, how many colours it loads and what a colour change costs.

**Files:** 3MF (two flavours: Bambu, and PrusaSlicer / OrcaSlicer), STL per filament, merged STL, coloured OBJ, SVG and DXF outlines from the tracer, the project file (JSON) and a share link.

---

## Questions

**Is it free?** Yes. Leterlabs Studio is free and open source under the MIT licence, with no account and no paid tier.

**Do I need to install anything?** No. It is one HTML file that runs in your web browser, on Windows, macOS, Linux and ChromeOS, and on tablets and phones. It works offline once the page has loaded its three small code libraries.

**Does it work on a phone?** Yes. On a phone the model sits at the top and the settings scroll below it; **Start from** and the less-used buttons open from the top bar, and **Download files** is always on the screen. A bigger screen is easier for detailed painting.

**Are my photos uploaded?** No. Everything happens on your computer. The optional AI figure finder (also used to cut out a photo's subject) downloads its model once when you ask for it, and runs on your computer too.

**How do I make a multi-colour keychain for a Bambu Lab AMS?** Click **Name keychain**, type the name, choose your Bambu printer on the Colours tab, and download the files. Open `model-bambu.3mf` in Bambu Studio: each colour is already on its own AMS slot.

**Can I turn an image or logo into an STL or 3MF?** Yes. Add a PNG, JPG, SVG or WebP on the Art tab: its colours become separate parts on any object, or the picture becomes a cookie cutter, a lithophane, a jigsaw, a lightbox or a traced part.

**Can I colour an existing STL?** Yes. Import an STL, OBJ or 3MF and paint it on the Paint tab, by hand, automatically, or from a photo of the real object. 3MF files painted in Bambu Studio, OrcaSlicer or PrusaSlicer keep their paint.

**Can I 3D print a model from an AI generator like Meshy, Tripo or Rodin in colour?** Yes. Export it as a GLB (or an OBJ with its MTL file and pictures) and open it with **Import a model**. It opens already painted in its own colours, in as many filaments as your printer loads; choose fewer colours, or use the filaments you have loaded. Compressed GLB files (Draco or meshopt) need exporting again without compression.

**Can I remove the background from a picture?** Yes. On the Art tab, or beside a name on a keychain, **✂ Take the background away** removes a logo's or drawing's plain background by its colour, inside the letters too, with nothing to download; **✨ Cut out with AI** does it for a photo, even a busy one. Either way the picture is trimmed to what is left, so only that prints, and **Put the background back** undoes it.

**My printer only has one extruder.** Choose it on the Colours tab: the Export tab lists the layer heights at which to pause and swap filament.

**Can I use the example pictures?** Yes. They come from Maker Forge and are MIT licensed like the rest of the app.

---

## For developers

Leterlabs Studio is plain JavaScript with no framework and no build toolchain beyond one small Python script. This repository — [EfkaStudio-prd/LetterLabsStudio](https://github.com/EfkaStudio-prd/LetterLabsStudio) — is a fork of Maker Forge (MIT) and keeps the same layout. To track upstream fixes you can also add it as a remote:

```bash
git clone https://github.com/EfkaStudio-prd/LetterLabsStudio.git
cd LetterLabsStudio
git remote add upstream https://github.com/Retr0Plus95/Maker-Forge.git   # optional
npm install          # test dependencies only
python3 build.py     # packs src/core.js, src/examples.js, the fonts, the manual and the Start pictures into index.html
```

| Path | What it is |
| --- | --- |
| `src/core.js` | The geometry library (no DOM, runs in Node): tracing, offsets, triangulation, closed solids, painting, 3MF/STL/OBJ writers |
| `src/app.html` | The interface, the object generators and the exports |
| `src/examples.js` | The example pictures (drawn in code) and which Start button opens which |
| `MANUAL.md` | The user manual, also built into the app |
| `docs/leterlabs-sign-module.md` | The Leterlabs sign module: architecture rules, size budget, verification and known limits |
| `docs/leterlabs-architecture.html` / `.svg` | The letter-pipeline design diagram (HTML source and the SVG embedded above) |
| `tools-*.js` | Headless tests (jsdom and a software canvas), a real-browser check (Playwright), and the tools that render the Start pictures and the screenshots |
| `HANDOFF.md` | Architecture notes, known issues and the history of every session |

Tests (see [CLAUDE.md](CLAUDE.md) for which to run after which change):

```bash
node tools-smoke-test.js index.html              # every tab, button, quick start and export
node tools-audit.js index.html                   # every control to both ends; flags controls that change nothing
npm run test:project                             # saved projects come back unchanged; hostile files are tamed
npm run test:paint && npm run test:photo         # the colour painter and colour from a photo
npm run test:sharp && npm run test:frame         # paint edges cut into the model; frames for a photo
npm run test:enclosure && npm run test:phonecase # project boxes and phone cases
npm run test:jigsaw && npm run test:litho        # puzzles and lithophanes
npm run test:tracer && npm run test:print        # traced parts against known sizes; printability
npm run test:cut                                 # engraving, inlays and cutting flat (Manifold from models/)
npm run test:card                                # business cards: every QR code read back from the printed card
npm run test:fit                                 # gears, threads, hinges, fix-it parts, the keychain's second line and credit
npm run test:sign && npm run test:relief         # signs (all nine styles, cut layers, mounts); the relief (and the depth model, if a copy is in models/)
node tools-audit.js index.html sign              # every sign control moved to both ends; dead controls flagged
npm run test:doctor                              # the model doctor: what is wrong with a mesh, repairing and simplifying
npm run check:browser                            # the real app in Chromium: layout, fonts, errors, screenshots
node tools-thumbs.js index.html                  # re-render the Start pictures after changing an example
node tools-screenshots.js index.html             # re-take the README and manual screenshots
```

Every exported part is a closed, outward-facing, NaN-free mesh sitting on the bed; `PRCore.checkMesh(solid).open === 0` is the invariant the tests hold every generator to.

### How it works

```
image / text  ->  mask per filament (colour quantisation, k-means palette)
                      |
                      +-- distance transform  ->  offsets: plates, halos, inset accents
                      |
                  marching squares  ->  loops  ->  Chaikin  ->  Douglas-Peucker
                      |
                  earcut + conforming refinement  ->  2D triangulation
                      |
                  surface projection (binned ray casting against the object)
                      |
                  top + bottom + boundary walls  ->  closed solid per filament
                      |
                  engraved or inlaid: Manifold cuts it into the object (and keeps
                  what it cut out, for an inlay)
                      |
                  3mf / obj / stl with extruder assignment
```

Signs follow the same discipline with their own pipeline (see the [design diagram](#whats-new-in-this-fork-the-leterlabs-sign-module)): `buildSign` traces the signed-distance field of the rendered text into polygons in millimetres and keeps them in `signInfo.cad`. The printable parts are extrusions of those polygons, and `MakerForge.signCAD` writes the true-size SVG/DXF from the very same list — mesh, cut files and the strip-length/mounting advice can never drift apart, and a prettier preview never changes an export. Detail and limits: [docs/leterlabs-sign-module.md](docs/leterlabs-sign-module.md).

Keeping it quick on big models and small devices:

- The 3D view is drawn only when something it shows has changed.
- Picking a point on the model goes through a bounding volume hierarchy (`meshBVH`, `bvhRaycast`).
- The printability check runs in a Web Worker made from the page's own copy of `src/core.js`, and falls back to the page where a worker cannot start.

Two 3MF flavours are written: `model-prusa-orca.3mf` uses the PrusaSlicer volume convention (`Metadata/Slic3r_PE_model.config`) plus core `basematerials` colours, which PrusaSlicer and OrcaSlicer read directly. `model-bambu.3mf` uses Bambu's layout: one object per filament assembled with components, extruders in `Metadata/model_settings.config` and spool colours in `Metadata/project_settings.config`.

### Security

Everything runs locally; the threats worth defending are a hostile **project file** and a compromised **CDN**. Every project file passes through `sanitizeProject` (prototype-pollution keys stripped, numbers finite and clamped, colours and images validated, text length-capped, fonts and object types whitelisted), and each test suite throws a hostile file at it. User text reaches the page only through `textContent` or `esc()`. The three runtime libraries (three.js r128, earcut 2.2.4, JSZip 3.10.1, from jsDelivr) are pinned by version and Subresource Integrity hash; the fonts are built in. The AI figure finder's runtime and model, and Manifold (which engraves and cuts), load only when asked for, and each file is checked against a SHA-256 fingerprint before it runs.

### Known limitations

- Engraving, inlays and cutting flat need a closed model: a model with gaps in its surface has to be repaired first (a slicer's **Fix model** does it). On a very big model (300 000 triangles and more) each change to engraved artwork takes about a second.
- Compressed GLB files (Draco, meshopt, KTX2 pictures) cannot be opened yet; export them again without compression.
- Artwork projected onto a cylinder covers about 120° before the edges fall away; the painter can wrap a picture all the way round.
- Cost and material figures assume solid parts, so treat them as a worst case.
- Phone camera and button positions are careful estimates: print the fit test rim first.
- Tested headlessly and in Chromium; real prints of every example have not all been made yet.

---

## Licence

MIT: see [LICENSE](LICENSE). Leterlabs Studio is a rebranded fork of [Retr0Plus95/Maker-Forge](https://github.com/Retr0Plus95/Maker-Forge); the original Maker Forge copyright and this fork's changes are both kept in the licence file. The example pictures are part of the app and share its licence. The fonts in `fonts/`, also built into `index.html`, keep their own licences (SIL Open Font License 1.1, or Apache 2.0 for five of them): see [fonts/LICENSES.md](fonts/LICENSES.md). The AI figure finder's model in `models/` is U²-Net, and the copy of Manifold there (which engraves and cuts) is Manifold 3.5.4, both under the Apache License 2.0: see [models/LICENSE.md](models/LICENSE.md).

<sub>Keywords: multi-colour 3D printing, 3D printed business card, business card generator, QR code business card, NFC business card, vCard QR code, multi-color 3D print, multicolor, 3MF generator, image to STL, photo to STL, logo to 3D print, SVG to STL, keychain generator, name tag maker, sign maker, channel letters, LED sign, neon sign, house number, photo to relief, depth map, bas-relief, mesh repair, STL repair, fix STL, simplify mesh, decimate, gear generator, spur gear, bolt and nut, thread generator, metric thread, print-in-place hinge, snap fit, fit test, tolerance test, replacement knob, D shaft knob, shelf pin, battery cover, cable clip, spacer, leg cap, inline fuse holder, 5x20 fuse holder, fix-it parts, lithophane maker, lithophane lamp, jigsaw puzzle generator, cookie cutter generator, phone case generator, iPhone case STL, project box generator, electronics enclosure, split model for print bed, large enclosure in parts, ESP32-CAM case, PIR sensor case, DIN rail enclosure, SKÅDIS, pegboard, Raspberry Pi case, PCB art, lightbox, shadow box, plastic canvas, pixel art, bobble head, iron-on patch, car badge, Christmas ornament, color painting, GLB to 3MF, glTF to 3MF, GLB to STL, AI 3D model printing, Meshy, Tripo, Rodin, textured model to multi-colour, OBJ vertex colors, remove background, background remover, logo background removal, AI cut-out, wrap picture around cylinder, Bambu Lab AMS, AMS lite, Prusa MMU3, Creality CFS, Anycubic ACE, Bambu Studio, OrcaSlicer, PrusaSlicer, TPU, PETG, PLA, free, open source, browser-based, offline, no install, works on phone, mobile, tablet, iPad, Android.</sub>

# Leterlabs Studio

Leterlabs Studio by Dwirafa Studio: a rebranded fork of Maker Forge (MIT). Browser-based studio for
multi-colour 3D printing and letter/signage work (keychains, name plates, signs with true-size SVG/DXF,
photo tracing, jigsaw puzzles, lithophanes, enclosures, and more). Runs entirely client-side as one HTML file.
The inherited project format and internal names (`MakerForge`, the `"Maker Forge"` project key, `makerforge.*`
storage keys) are kept compatible on purpose — see README.md.

**Full history, architecture notes, known bugs and the roadmap are in `HANDOFF.md`.** Read its
"Project overview", "Unfinished", "Known bugs and issues" and "Suggested plan" sections before starting
new work, and read the relevant "Session N" section before touching that feature.

## Layout

- `src/core.js` – geometry library, no DOM, exposed as `window.PRCore`. Runs in Node for tests.
- `src/app.html` – UI, state, generators, export. Contains the placeholders `/*CORE*/` and `/*FONTS*/{}`.
- `build.py` – inlines `src/core.js`, `src/examples.js`, the Start pictures (`examples/start-thumbs.json`), the manual
  (`MANUAL.md`, as HTML) and the fonts in `fonts/` (with their licences) into `src/app.html` → `index.html`.
- `src/examples.js` – the example pictures (drawn in code) and which Start button opens which (Session 19).
- `ROADMAP.md` – the plan from 0.58 to 2.5 (parametric at 2.0, the library and marketplace after); pick the next release from it.
- `MANUAL.md` – the user manual, also shown inside the app; `CHANGELOG.md` – what's new, for users.
- `fonts/` – the built-in fonts as WOFF2 files and `LICENSES.md`, copied from the @fontsource packages by
  `npm run fonts` (`tools-fonts.js`). Run it after adding a font to `FONTS`.
- `index.html` – the built single-file app. **Generated: edit `src/`, never `index.html` directly.**
- `tools-*.js` – headless tests (jsdom + a software canvas stub in `tools-test-env.js`), plus
  `tools-browser-check.js`, which runs the app in real Chromium, and `tools-after-squash.js` (see Conventions);
  `tools-partshot.js` renders chosen parts alone for the manual's pictures, `tools-boxdrag-check.js` drags a box's board with the real mouse.
- `.github/workflows/after-squash.yml` – after each squash merge, brings the open pull requests built on it up to date.
- `.github/workflows/release.yml` + `tools-release.js` – after each merge to `main`, every version on `main` without a
  GitHub Release gets one, with its `index.html` as `leterlabs-studio-<version>.html` (`npm run release:dry` to preview).
  So a release needs no more than the version bump in `package.json` and its CHANGELOG.md section.

## Setup

```
npm install          # dev deps only: jsdom, three@0.128.0, earcut@2.2.4, jszip@3.10.1, onnxruntime-web@1.30.0 (tests), @fontsource/* (npm run fonts)
python3 build.py
```

## Always run after changes

```
python3 build.py && node tools-smoke-test.js index.html && node tools-audit.js index.html <generator>
```

Plus, depending on what changed:

- tracer work → `npm run test:tracer`
- anything touching geometry or export → `npm run test:print`
- jigsaw work, or `traceField` / `fieldToPolys` → `npm run test:jigsaw`
- lithophane work, or `heightSheet` / `ringField` / `checkMesh` → `npm run test:litho`
- enclosure work → `npm run test:enclosure` (it runs `tools-grip-test.js` too: crush ribs, snap clips and snap pins; and `tools-boxdrag-test.js`: dragging boards, art and posts in the 3D view; and `tools-sealdoor-test.js`: the gasket groove and the battery door; and `tools-hinge-test.js`: the hinged lid; and `tools-rooms-test.js`: Arrange inside rooms, dividers on a level; and `tools-boxextras-test.js`: snap catches, the finger pull, board names on the floor, the floor grid, channel covers, spacers and tie mounts, your own battery, the airflow hint, What you'll need; and `tools-boxart-test.js`: words, icons and the Art tab picture on every face, engraved, inlaid or raised, Label every opening; and `tools-mounts-test.js`: the rim round a board or battery, short lid posts, levels on wall brackets or posts where you put them, a level's posts on the level under it, boards under posts, Arrange; and `tools-floors-test.js`: batteries and strap trays, the main board on a level, level mounting holes, cable passes and anchors, cable channels, crossing dividers and rooms; and `tools-boards-test.js`: every board and module, cradles, several boards, a board's ports, the search; and `tools-inside-test.js`: levels, dividers and fans, the see-through parts and their checks, zip-tie anchors, plates; and `tools-boxprint-test.js`: support-free openings, grilles and vents, the quick starts' support; and `tools-boxroom-test.js`: a part added where there is room, the box growing on one side, ports that follow their board, Shrink to fit, Make it all fit, levels in order; and `tools-boxview-test.js`: the plan of the inside, the parts catalogue, names in 3D, How to put it together, strap loops, front and back brackets; and `tools-boxpro-test.js`: boards on a wall or the lid, the plan's tools, wiring, KiCad import, parts' shapes, heat, recipes, style, the holders' fit test, a saved project keeping it all; and `tools-boxcal-test.js`: the calibration card and your printer's fits in every box, the bird house recipes, the camera holder in the lid, what panel parts take up behind a wall; and `tools-boxplus-test.js`: battery life, nut pockets, the TPU gasket, outdoors, the tripod nut and magnets, knob scales, the firmware starter, plungers, light pipes, windows, the flexing button, templates, Eagle and EasyEDA, your parts; after changing how parts or openings are placed, also `node tools-boxfuzz.js index.html`, random clicking with checks, `SEED=` for another run; and `tools-arrange-test.js`: Arrange it for me, the smallest box, in the box as it is, levels, 60 random sets)
- painter work, or `meshEditor` / the paint steps / 3mf or OBJ reading and writing → `npm run test:paint`; sharp paint edges
  (`cutField`, `strokeField`, `pictureFields`, `areaField`, `sharpenPart` and the `pc.sharp` mesh) → `npm run test:sharp` (`CORE=1` for the core only)
- phone case work, or `PHONES` / `heightSheet` → `npm run test:phonecase`
- pictures on objects (placement, the Art tab, `makeWrapProjector`, `buildCellMap`, `dropCellBackground`, `maskToPolys`' `keep`), taking a
  picture's background away (`cutoutByColour`, `pictureBackground`, `plateColour`, the cut-out buttons), or the keys that move artwork →
  `npm run test:art` (its test pictures, with their true coverage, are in `tools-cutout-pictures.js`)
- colour from a photo (the `photo*` functions in `src/core.js`, the Paint tab's photo step) or the AI figure finder
  (`AI_FIGURE`, `models/`) → `npm run test:photo` (`CORE=1` for the engine only; the test figure and its photos are in
  `tools-photo-figure.js`; the model runs in Node through the `onnxruntime-web` dev dependency). The photo steps on the
  helper thread (the `photoPaint` job, `photoHelperMin`) only run in a real browser: `npm run check:browser` colours a
  model there and again on the page, and compares every triangle
- opening models with their own colours (GLB/glTF, OBJ with vertex colours or an MTL picture: `parseGLB`, `parseGLTF`,
  `parseOBJColours`, `modelTriColours`, the Paint tab's "model" step) or the AI cut-out → `npm run test:aimodel` for
  the models (`CORE=1` for the readers only) and `npm run test:photo` for the cut-out
- picking (`meshBVH`, `bvhRaycast`, `boxedRaycast`), the helper thread (`onHelper`, the `prcore` script) or the draw loop
  (`viewSnapshot`) → `npm run test:speed` (`CORE=1` for the core only) and `npm run check:browser` (the only place
  with a real Web Worker)
- `edt`, `checkMesh`, `triangulate` (its strips for many holes) or `rectUnion` → `CORE=1 npm run test:speed`: each is
  checked number by number against the old way (Session 28)
- how the app starts (the `makerForge()` starter at the end of `src/app.html`, which loads the `prcore` script itself
  when a page's security policy blocks it, as the owner's website does) → `npm run check:browser`, and serve a copy
  the way the website does (Session 28 in `HANDOFF.md`); the styles' release stamp (`:root{--mf-styles:…}`, written by `build.py`)
  and `freshStyles`, which fetches the website's `app.css` again when a browser kept an older one → `node tools-stylecache-check.js index.html`
  (Chromium, part of `check:browser`; `OLD=` an older `index.html` to use its styles as the kept copy)
- new settings, `sanitizeProject`, `LIMITS` / `LIMITS_AT`, or `DEFAULTS` → `npm run test:project` (every quick start and object
  must come back unchanged from a saved project, and out-of-range values must not make a build run away)
- after any generator change → `node tools-print-survey.js index.html` (look for new warnings) and `npm run fingerprint` (each object's and quick start's parts: triangles, volume and size against `tools-fingerprints.json`; it lists what moved. When the change is meant, `npm run fingerprint:update` and commit the file)
- writing HTML or starting a script or worker (`TT`, the Trusted Types policies at the top of the page's script), or how the website's rules
  meet the app → `CSP=site npm run check:browser` (the website's rules with Trusted Types; any of the app's HTML the cleaner changes is an error)
- anything visual, text or fonts, the 3D view or view tools → `npm run check:browser` (Chromium via Playwright;
  screenshots and `report.html` land in `browser-check/`, which is git-ignored)
- an example (`src/examples.js`) or anything that changes how an example looks → `npm run thumbs` (then build again)
  and, if the README or manual shows it, `npm run screenshots`
- cutting (`cutBase` / `cutSolid` / `cutFlat` / `cutSources` / `cutCorners` in `src/core.js`, engraved or inlaid artwork,
  an imported model cut flat, `cutLoad` and `AI_FIGURE.manifold`) → `npm run test:cut` (`CORE=1` for the library only; Manifold
  runs in Node from its copy in `models/`, not an npm package: that one brings 60 others, `sharp` among them) and
  `CUT=inlay node tools-audit.js index.html box art`; the real download and run is in `npm run check:browser`
- business cards (`buildCard`, `cardFace`, `cardOne` and the other `card*` functions in `src/app.html`) or the QR code encoder (`qrEncode`,
  `qrPayload` in `src/core.js`) → `npm run test:card` (it runs `tools-qrart-test.js` too: a QR code as an Art item on any object, read back from its geometry; `CORE=1` for the encoder only; every code is read back with the `jsqr` dev
  dependency, from the printed card's geometry) and `ONLY=card npm run check:browser` (the same with real fonts)
- the mechanical parts library (`PARTS`, `part`, `partClean`, `snap`, `partTravel` in `src/core.js`; `buildMechParts`, `partsFields` in `src/app.html`) → `npm run test:parts` (`CORE=1` for the library only:
  every part at each setting's ends, connectors, clearance, travel calculators, cleaning) and `node tools-audit.js index.html parts`
- the flower lamp (`flowerMake`, `flowerPlan`, `petalSolid`, `flowerHead`, `flowerBase`, `flowerInfo`, `flowerSketch`, `overCentre`, `petalAngle`, its power and servos: `FLOWER_POWER`, `FLOWER_WALL`, `flowerServo`, `flowerPower*` in `src/core.js`;
  `buildFlower`, `flowerFields`, `flowerSceneMeshes` in `src/app.html`) → `npm run test:flower` (`CORE=1` for the library only: every setting at its ends, the
  checks over the travel, support-free parts, the sketch) and `ONLY=flower npm run check:browser` (the export's sketch and steps, and the lamp's pictures)
- mechanisms or fix-it parts (`buildMech`, `buildFixit`, the `fit*` helpers, `state.base.fit`), `gearOutline` / `threadSolid` in
  `src/core.js`, the keychain's second line or credit, or the print check's `surfaceBelow` → `npm run test:fit` (`CORE=1` for the
  gears and threads only) and `npm run test:print`
- the bird house (`BIRDS`, `BIRD_SETTINGS`, `birdClean`, `birdPlan`, `birdBody`, `birdFront`, `birdLoft`, `birdRoof`, `birdMake`, `birdInfo`, `birdSketch` in `src/core.js`;
  `buildBirdhouse`, `birdFields`, `birdSceneMeshes` in `src/app.html`) → `npm run test:bird` (`CORE=1` for the library only: every setting at its ends for each bird,
  support-free parts, the hole, keyholes, side ports, lens window and roof screws checked with rays, nothing behind the back, the sketch) and `ONLY=birdhouse npm run check:browser`
- arrow nocks, the owner's own design (`NOCK_SETTINGS`, `NOCK_PRESETS`, `nockShown`, `nockClean`, `nockPlan`, `nockR`, `nockF`, `nockH`, `nockWrap`, `nockSolid`, `nockMake`, `nockInfo` in `src/core.js`;
  `buildNock`, `cutNockLabels`, `nockFields` in `src/app.html`) → `npm run test:nock` (`CORE=1` for the library only: every setting at its ends for each mount and
  orientation, support upright and tilted, the seat, throat, flats, socket, pin, ribs, grooves and ridge checked with rays, engraving with Manifold, the fit test, a 0.67 project)
- the fume extractor (`FUME_SETTINGS`, `FUME_FANS`, `FUME_DISPLAYS`, `FUME_SWITCHES`, `fumeClean`, `fumePlan`, `fumeGrille`, `fumeBody`, `fumeFront`, `fumeRear`, `fumeTray`, `fumeMake`, `fumeInfo` in `src/core.js`;
  `buildFume`, `fumeFields`, `fumeSceneMeshes` in `src/app.html`) → `npm run test:fume` (`CORE=1` for the library only: every setting at its ends, support-free parts,
  the corner screws, the fans' bolts, the air's way, the display and the knob checked with rays) and `ONLY=fume npm run check:browser`
- the owner's boxes as quick starts (the From the workshop entries in `PRESETS`, `PRESET_WORDS`), or a box's parts put on plates when they
  don't fit the bed side by side → `npm run test:workshop` and `npm run test:enclosure`
- colour schemes and Start from (`SCHEMES`, `BACKDROPS`, `lookFields`, the `prefs` loader and `applyPrefs`; `OBJECT_GROUPS`, `START_CATS`, `PRESET_CAT`,
  `OBJECT_WORDS`, `WORKSHOP`, `NEW_OBJECTS`, `renderStarts`, `filterStarts`, `rememberStart` in `src/app.html`) → `npm run test:look` and `npm run check:browser`
  (and `npm run screenshots` when Start from changes, for the manual's picture). Keep `#presetGallery button[data-k]`: the tools find the quick starts that way
- photo frames and stands (`frameDims`, `buildPhotoFrame`, `slotStand`, `standFor`) → `npm run test:frame`; signs (`buildSign`, `signMounts`, `withHoles`) → `npm run test:sign`; a relief from a photo (`buildRelief`, `depthOf`, `depthField`,
  `AI_FIGURE.depth`, `ortRuntime`) → `npm run test:relief` (it runs the real depth model when `models/depth-anything-v2-small-int8.onnx`
  is there: not in the repository, 27 MB, the URL and SHA-256 are in `AI_FIGURE`) and `npm run test:photo` (the shared runtime);
  the model doctor (`meshReport`, `repairMesh`, `simplifyMesh` in `src/core.js`, `doctor*` in `src/app.html`) → `npm run test:doctor`
  (`CORE=1` for the core only)
- one solid per colour (`joinSolid` in `src/core.js`; `joinList`, `runJoin`, `exportPartsJoined`, the `joiner` thread and the
  helper's `join` job in `src/app.html`), `manifoldOf` or `cutBytes` → `npm run test:join` (`CORE=1` for the core only) and
  `npm run check:browser` (the only place with a real Web Worker)
- the steps kept by what went into them (`memoized`, `hashView`, the wrapped list at the end of `src/core.js`, `C.memo`) or the painted
  mesh kept by content (`paintByContent`, `solidSig` in `src/app.html`) → `npm run test:memo` (`CORE=1` for the core only) and
  `npm run fingerprint` (every object must come out the same). A core step added to the wrapped list must not change its inputs
- how builds are scheduled (`schedule`, `rebuildAll`'s modes, rough builds: `ROUGH_TYPES`, `roughFor`, `buildRough` in a generator,
  `exactModel`, `buildYield`) → `npm run test:rough` and the smoke test
- a circle's sides (`C.segsFor`, the page's `circ()` for every fixed count of 16 or more) → `CORE=1 npm run test:memo` and `npm run fingerprint`;
  a local helper named `circ` must not shadow the page's where the page's is meant (two do, Session 71)
- a bug hunt, or after changing how a panel's controls reach the build → `node tools-fuzz.js index.html` (random settings on every
  object, `OBJ=`, `SEED=`, `RUNS=`, `STEPS=`; slow, not in a suite)
- `tools-after-squash.js` or `.github/workflows/after-squash.yml` → `npm run test:squash`
- the icon maker (`ICONS`, `iconCanvas`, `cleanIcon`, `iconPanel`), AI help (`AI`, `aiAsk`, `aiFromWords`, `aiCleanPlan`) or "Describe your project" (`encApplyPlan`,
  `encPlaceOpening`, `encLogoSpot`) → `npm run test:iconai` (no key needed: the AI and `fetch` are stand-ins) and `npm run test:enclosure`;
  moving the view while painting (`paintControls`, `stopGlide`, `cancelStroke`) → `node tools-paintmove-check.js index.html` (Chromium; part of `check:browser`)
- click to colour (`samInput`, `samPrompt`, `samMask`, `maskRLE`, `photoMaskTris` in `src/core.js`; `samLoad`, `samSelect`, `photoAreaTris`, the `photoarea`
  step, `photoClickPanel` in `src/app.html`) → `npm run test:clickcolour` (`CORE=1` for the engine; `STANDIN=1` for a quick stand-in network) and
  `node tools-clickcolour-check.js index.html` (Chromium, part of `check:browser`). Both use the real SlimSAM from `models/` when its two files are there
  (not in the repository: URLs and SHA-256 in `AI_FIGURE.sam` / `.samDecoder` and `models/LICENSE.md`), else skip or stand in
- a change a user would notice → update `MANUAL.md` and `CHANGELOG.md`

Smoke test options: `QUICK=1`, `ONLY=tracer,board`, `PAGES=0-3`, `VERBOSE=1`. Lithophane and jigsaw
tests accept `CORE=1` for the fast geometry-only part.

## Conventions

- Keep the app a single self-contained file with no build toolchain beyond `build.py`.
  Runtime libraries load from CDNs (three.js r128, OrbitControls, earcut 2.2.4, JSZip 3.10.1; ONNX Runtime Web 1.30.0
  only when the AI figure finder is asked for, and Manifold 3.5.4 in the background after the first build, to join each
  colour's pieces into one solid (Session 68; before, only when a cut was asked for), each checked by SHA-256 in `AI_FIGURE`). The fonts are
  built in (`fonts/`, packed by `build.py`, used by `fontFaceCSS` in `src/app.html`); the page never downloads a font.
- Every new generator control must actually change the model (the audit flags "dead controls").
- Every loaded project goes through `sanitizeProject`: clamp numbers, never inject markup.
  New settings need clamping and a hostile-project test like the existing ones.
- Exported meshes must be closed, outward-facing, NaN-free and sitting on the bed.
- UI text is plain and friendly, written for makers rather than engineers.
- Bump `version` in `package.json` for each release and add a "Session N" section to `HANDOFF.md`
  describing what changed, what was tested and anything left unfinished.
- Open a new pull request for every version release (the owner asked for this in Session 20).
- The owner merges with **Squash and merge** and wants to keep it (Session 25). Start each new branch from the latest
  `main`. A branch started on another, unmerged branch shows false conflicts once that one is squash-merged: then run
  `git fetch origin && node tools-after-squash.js` on it and push. It merges `main` in from the right starting point,
  so only `main`'s newer changes come in. Don't merge `main` by hand (a plain merge can quietly undo the branch's own
  changes), and don't rebase or force-push. The GitHub Action does the same for open pull requests after every merge,
  and comments on any with real conflicts.
- Every release note, the `CHANGELOG.md` entry and the pull request description alike, lists that release's bug fixes
  under **Fixed**, one line each, as a user would notice them (asked for in Session 21).
- Updating ONNX Runtime Web, Manifold or the model means new SHA-256 values in `AI_FIGURE` (`src/app.html`) and in `models/LICENSE.md`.
  Every file the page downloads by itself is listed in `AI_FIGURE` in its `name:{ urls:[...], sha256:"..." }` form (Manifold
  too, though it is not part of the figure finder): the owner's website hosts its own copy of each file it finds there.
- The owner's website (forge.retr0plus.se) updates itself from `main`: the Website repository's
  `tools/import-maker-forge.py` finds `AI_FIGURE`, the runtime's address line and `<script id="prcore">` by pattern and
  stops if they change shape, so keep them as they are or say so in the pull request. Website work is done in the
  Website repository's own session, not from here (the owner, Session 30).
- Tests run headlessly only; say clearly when something still needs checking in a real browser,
  slicer or on a real print.
- Every project the owner finishes becomes part of Maker Forge (the owner, Session 90): an object, a quick start or a recipe,
  credited to its repository (`Retr0Plus95/...`). The list and the plan are in ROADMAP.md under 0.68 "From the workshop".

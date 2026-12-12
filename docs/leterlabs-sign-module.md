# Leterlabs Studio by Dwirafa Studio — letter module

Status: working draft on branch `letterlabs`, built with `python3 build.py`.

## What it adds

- Six letter styles on the Make → Sign page: solid, front-lit channel, halo (back-lit,
  open back), flat face panel, ledge frame, and neon groove.
- Twelve OFL advertising faces: Monoton, Bungee Shade, Bungee Inline, Audiowide,
  Russo One, Black Ops One, Staatliches, Squada One, Rubik Mono One, Zen Dots,
  Michroma and Archivo Black.
- True-size SVG and DXF cut files for the sign parts, on named layers
  (`FACE`, `WALLS`, `BACK`, `LEDGE`, `LETTERS`, `BOARD`, `FRAME`, `WALL`).
- The same files in the export ZIP under `cad/letters*`, plus one file per part.
- An inline preview of the cut file in the Sign panel.

## Architecture rules

1. **One source of truth.** `buildSign` keeps its traced polygons in `signInfo.cad`.
   SVG and DXF are written from those polygons in millimetres. They are never traced
   from the 3D preview and never guessed from a screenshot.
2. **Preview, mesh and cut files are separate products.** Three.js draws the preview;
   STL/3MF/OBJ carry the mesh; SVG/DXF carry the 2D contours. A nicer preview never
   changes an export.
3. **No fake G-code.** Leterlabs Studio has no slicer or CAM engine. The app reports an
   estimated print time and material only. Real G-code needs a slicer/CAM step
   (for example the Kiri:Moto API) and is not part of this module.
4. **Light by default.** No new runtime dependency. Fonts are embedded by
   `tools-fonts.js`; the browser decodes only the subsets a sign uses.

## Size and speed budget

| Item | Budget | Current |
| --- | --- | --- |
| Built `index.html` | about 6 MB | 5.73 MiB |
| Twelve new fonts (all subsets) | 400 KB | 363 KB |
| Time to build one cut SVG/DXF | under 20 ms | about 3 ms for a 2-letter 60 mm sign |
| Preview data URI | under 200 KB typical | 146 KB, cached per build |

The preview is cached in a `WeakMap` keyed by the build's CAD list, decoded with
`loading="lazy"` and `decoding="async"`, and rebuilt only when the sign changes.
The export itself runs on the click, not during a drag.

## References and what to borrow later

| Reference | What it does | Use here |
| --- | --- | --- |
| [Barbatronic/enseigne3d](https://github.com/Barbatronic/enseigne3d) | Text → multicolour relief letters, bed-aware splits, M3 joints, STL/3MF. MIT. | Good model for splitting a long sign across the bed and for screw joints. It does **not** generate acrylic faces or DXF. |
| [Maker.js](https://github.com/microsoft/maker.js) | 2D CAD library: lines, arcs, circles, layers, DXF/SVG export. | The layer table follows its model. Current sign contours are polylines from tracing, so POLYLINE is the honest format; arcs and circles can come later for drilled holes. |
| [Jack000/SVGnest](https://github.com/Jack000/SVGnest) | Nesting of vector parts, including part-in-part. MIT. | Later: pack face panels onto a 600 × 400 mm acrylic sheet. It produces a layout, not G-code. |
| [sameer/svg2gcode](https://github.com/sameer/svg2gcode) | SVG paths → plotter/laser G-code, with feed, tool-on/off and arc options. | Later: a laser/plotter profile for the face panels. It is a 2D path converter, not a router CAM for pockets or depth passes. |

## Verification

```bash
python3 build.py
npm run test:sign
node tools-smoke-test.js index.html
```

`test:sign` now also checks the halo, face and frame styles, the cut layers of every
style, the named SVG layers with `LABELS` kept apart, the DXF `$INSUNITS`/layer table,
and that the cut coordinates come from the model contours. The smoke test covers every
tab, preset, object and export path; `check:browser` checks the gallery and preview in
real Chromium.

## Known limits

- Halo and frame screw/ledge positions are sensible defaults, not yet a per-style
  parameter schema.
- No GLB yet: STL, 3MF and OBJ cover printing and sharing; GLB would need the
  GLTFExporter bundled and is not worth the weight until asked for.
- No nesting yet: parts are laid side by side with a 12 mm gap.
- No sheet-size check for the cut layout; a very long sign can produce a wide sheet.

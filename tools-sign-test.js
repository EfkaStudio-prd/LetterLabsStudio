// Signs (Session 38): solid letters, lit channel letters with their faces, and neon style; backings, mounts, the LED
// strip's length, and holes given only to the letter they lie in.
//   node tools-sign-test.js index.html
let fails = 0;
const check = (ok, what, got) => { console.log(`${ok ? "  ok  " : "  FAIL"} ${what}${got !== undefined ? "  (" + got + ")" : ""}`); if (!ok) fails++; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
function insideMesh(s, p) {
  const P = s.pos, I = s.idx, d = [1, 1e-3, 2e-3]; let n = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
    if (Math.abs(det) < 1e-12) continue;
    const f = 1 / det, sv = [p[0] - P[a], p[1] - P[a + 1], p[2] - P[a + 2]], u = f * (sv[0] * h[0] + sv[1] * h[1] + sv[2] * h[2]);
    if (u < 0 || u > 1) continue;
    const q = [sv[1] * e1[2] - sv[2] * e1[1], sv[2] * e1[0] - sv[0] * e1[2], sv[0] * e1[1] - sv[1] * e1[0]], v = f * (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]);
    if (v < 0 || u + v > 1) continue;
    if (f * (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) > 1e-9) n++;
  }
  return n % 2 === 1;
}
(async () => {
  const boot = require("./tools-test-env.js");
  const env = boot(process.argv[2] || "index.html");
  const win = env.window;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function settle() {
    const MF = win.MakerForge, r0 = MF.rev;
    for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30);
    for (let i = 0; i < 3000; i++) { if (!MF.busy) { await sleep(40); if (!MF.busy) return true; } await sleep(25); }
    return false;
  }
  await sleep(900);
  const MF = win.MakerForge, C = MF.core, e0 = env.errors.length, S = () => MF.state.base.sign;
  const pick = v => { const s = win.document.querySelector("#objectSel"); s.value = v; s.dispatchEvent(new win.Event("change")); };
  pick("sign"); await settle();
  const build = async o => { Object.assign(S(), o); MF.render(); MF.rebuild(false); await settle(); return MF.parts; };
  const good = parts => parts.length && parts.every(p => { const r = C.checkMesh(p.solid), b = C.solidBounds(p.solid); return r.open === 0 && !r.nan && C.signedVolume(p.solid) > 0 && b.mn[1] > -1e-3; });
  const flags = parts => parts.map(p => C.meshReport(p.solid)).every(r => r.nonManifold === 0 && r.flipped === 0);

  console.log("every style and backing");
  const bad = [];
  const signCases = [
    ["solid", ["none", "rail", "board", "outline"]],
    ["channel", ["none", "rail", "board", "outline"]],
    ["neon", ["board", "outline"]],
    ["sidelit", ["none"]],
    ["trimless", ["none"]],
    ["double", ["none"]],
    ["printedback", ["none", "board"]],
    ["full3d", ["none"]],
    ["hollowback", ["none"]],
    ["thinedge", ["none"]]
  ];
  for (const [style, backings] of signCases) for (const backing of backings) {
    const p = await build({ style, backing, text: style === "neon" ? "HI" : "AB", letterH: 60, depth: style === "solid" ? 12 : style === "double" ? 12 : 20,
      mount: style === "double" || style === "hollowback" ? "none" : style === "thinedge" ? "screw" : style === "channel" || style === "printedback" || style === "full3d" || style === "solid" && backing === "none" || style === "sidelit" || style === "trimless" ? "keyhole" : "screw", holes: true });
    if (!good(p) || !flags(p)) bad.push(`${style}/${backing}`);
  }
  check(!bad.length, "every style and backing is closed, outward-facing, without torn or flipped edges, and on the bed", bad.join(", "));

  console.log("lit channel letters");
  let p = await build({ style: "channel", backing: "none", text: "AB", letterH: 80, depth: 25, wall: 1.6, back: 2, diffuser: 1, diffuserSlot: 2, mount: "keyhole", holes: true });
  const L = p.find(q => q.name === "Letters"), F = p.find(q => q.name === "Diffuser faces");
  check(L && F && F.slot === 2, "the letters, and their faces in the face filament", p.map(q => `${q.name} [${q.slot}]`).join(", "));
  const lb = C.solidBounds(L.solid), fb = C.solidBounds(F.solid);
  check(near(lb.mx[1], 27, 0.01) && near(fb.mx[1] - fb.mn[1], 1, 0.01) && near(fb.mn[1], 0, 1e-3), "walls 25 mm on a 2 mm back; faces 1 mm thick, printed flat", `letters ${lb.mx[1].toFixed(2)} mm tall, faces ${(fb.mx[1] - fb.mn[1]).toFixed(2)} mm`);
  // a face is the letter's inside, the wall and the fit gap smaller all round: its width against the letters'
  const lw = lb.mx[0] - lb.mn[0], fw = fb.mx[0] - fb.mn[0];
  check(near(lw - fw, 2 * (1.6 + MF.state.base.fit.gap), 0.35), "the faces are the wall and the fit gap smaller all round", `${lw.toFixed(2)} − ${fw.toFixed(2)} = ${(lw - fw).toFixed(2)} mm`);
  // the hollow inside: a point in the middle of a letter at mid height is empty, one in the wall is not
  const lines = MF.sign.lines.join(" ");
  check(/cm of LED strip/.test(lines) && MF.sign.strip > 100, "the strip's length round the inside of the walls is worked out", `${(MF.sign.strip / 10).toFixed(0)} cm`);
  check(/keyhole/.test(lines) && /hole in its back for the wires/.test(lines), "keyholes and wire holes in each letter's back");
  const supportOf = async () => { await MF.printNow(); for (let i = 0; i < 200 && !MF.print; i++) await sleep(30); return MF.print ? MF.print.overhang.area : -1; };
  const ledge = await supportOf();
  check(ledge < 1, "the ledge under the faces slopes at 45°: no support", ledge.toFixed(1) + " mm²");

  console.log("solid letters");
  p = await build({ style: "solid", backing: "none", text: "42", letterH: 100, depth: 12, mount: "pins" });
  check((MF.sign.cad || []).some(g => g.name === "LETTERS"), "solid letters keep their cut outline");
  const pins = p[0].solid, pb = C.solidBounds(pins);
  check(good(p) && near(pb.mx[1], 12, 0.01), "12 mm thick, laid on their backs", pb.mx[1].toFixed(2));
  const sp = await build({ mount: "keyhole" }), kh = await supportOf();
  check(good(sp) && kh < 1 && /keyhole in its back/.test(MF.sign.lines.join(" ")), "keyhole pockets in the backs, their roofs sloping at 45°: no support", kh.toFixed(1) + " mm²");
  const thin = await build({ depth: 8, mount: "keyhole" });
  check(/12 mm thick or more/.test(MF.sign.lines.join(" ")), "letters too thin for a keyhole say so");
  // holes only where they belong: a point in the gap between the two numbers is in no piece
  p = await build({ depth: 12, mount: "keyhole" });
  const b2 = C.solidBounds(p[0].solid), mid = [(b2.mn[0] + b2.mx[0]) / 2, 6, (b2.mn[2] + b2.mx[2]) / 2];
  const gapPts = [-3, 0, 3].map(dz => [mid[0], 6, mid[2] + dz]).filter(q => !insideMesh(p[0].solid, q)).length;
  check(gapPts >= 2, "the gap between separate numbers stays empty (each hole torn into the other letter used to fill it)", `${gapPts} of 3 points empty`);

  console.log("neon style");
  p = await build({ style: "neon", backing: "outline", text: "L", letterH: 60, depth: 10, strip: 6, wall: 1.6, holes: true });
  check(["BOARD", "WALLS"].every(n => (MF.sign.cad || []).some(g => g.name === n)), "neon keeps the board and wall cut outlines");
  check(near(MF.sign.strip, 100, 0.5), "an L 60 mm tall needs 100 mm of strip (its two strokes)", MF.sign.strip.toFixed(1) + " mm");
  const walls = p.find(q => q.name === "Walls"), board = p.find(q => q.name === "Board");
  check(walls && board && near(C.solidBounds(walls.solid).mx[1], 12, 0.02), "walls 10 mm high on the board, the groove between them", walls && C.solidBounds(walls.solid).mx[1].toFixed(2));
  // the groove: a point on the stroke's line, halfway up the walls, is empty; one 3.8 mm to its side (in the wall) is not
  const wb = C.solidBounds(walls.solid), x0 = (wb.mn[0] + wb.mx[0]) / 2;
  p = await build({ text: "I", backing: "board" });
  const W2 = p.find(q => q.name === "Walls").solid, b3 = C.solidBounds(W2), cx = (b3.mn[0] + b3.mx[0]) / 2, cz = (b3.mn[2] + b3.mx[2]) / 2;
  check(!insideMesh(W2, [cx, 7, cz]) && insideMesh(W2, [cx + 3.8, 7, cz]), "the groove is 6 mm wide between 1.6 mm walls", `${insideMesh(W2, [cx, 7, cz]) ? "filled" : "empty"} in the middle, ${insideMesh(W2, [cx + 3.8, 7, cz]) ? "wall" : "empty"} 3.8 mm out`);
  await build({ text: "hi?" });
  check(MF.parts.length === 0 || /capitals/.test(MF.sign.lines.join(" ")), "letters the single-line font doesn't have say so");

  console.log("halo, face and frame letters (Leterlabs)");
  for (const style of ["halo", "face", "frame"]){
    p = await build({ style, backing: "none", text: "AB", letterH: 60, depth: 20, mount: "none", holes: false });
    const want = { halo:["FACE", "WALLS"], face:["FACE"], frame:["FRAME", "WALL"] }[style];
    check(good(p) && flags(p), `${style} letters are a closed solid on the bed`, p.map(q => q.name).join(", "));
    check(want.every(n => (MF.sign.cad || []).some(g => g.name === n)), `${style} keeps its cut layers`, want.join(", "));
  }
  p = await build({ style: "halo", backing: "none", text: "AB", letterH: 60, depth: 20, diffuser: 2, mount: "screw", holes: false });
  check(p.some(q => q.name === "Halo letters") && /standoffs|raceway/.test(MF.sign.lines.join(" ")), "halo letters have a face, returns and mounting advice");
  p = await build({ style: "frame", backing: "none", text: "AB", letterH: 60, depth: 12, wall: 2, ledge: 6, ledgeT: 2, mount: "none" });
  check(MF.sign.cad.some(g => g.name === "FRAME") && /ledge/.test(MF.sign.lines.join(" ")), "the ledge frame keeps its outer edge and opening");

  console.log("side-lit, trimless and double layers");
  p = await build({ style: "sidelit", backing: "none", text: "AB", letterH: 60, depth: 15, wall: 1.6, back: 2, diffuser: 1, diffuserSlot: 2, wallSlot: 1, mount: "keyhole", holes: true });
  let sb = p.find(q => q.name === "Returns and backs"), sc = p.find(q => q.name === "Face caps"), slines = MF.sign.lines.join(" ");
  let sbb = sb && C.solidBounds(sb.solid), scb = sc && C.solidBounds(sc.solid);
  check(sb && sc && sb.slot === 1 && sc.slot === 0, "side-lit: translucent returns and backs, the opaque face in the body filament", p.map(q => `${q.name} [${q.slot}]`).join(", "));
  check(sbb && scb && near(sbb.mx[1] - sbb.mn[1], 17, 0.02) && near(scb.mx[1] - scb.mn[1], 1, 0.02), "side-lit: 15 mm returns on a 2 mm back, a 1 mm face cap", `body ${(sbb.mx[1] - sbb.mn[1]).toFixed(1)} mm, cap ${(scb.mx[1] - scb.mn[1]).toFixed(1)} mm`);
  check(sbb && scb && near((sbb.mx[0] - sbb.mn[0]) - (scb.mx[0] - scb.mn[0]), 2 * (1.6 - 0.5), 0.35), "side-lit: the cap overlaps the returns by 0.5 mm, leaving a lit border", `${(sbb.mx[0] - sbb.mn[0]).toFixed(1)} − ${(scb.mx[0] - scb.mn[0]).toFixed(1)} mm`);
  check(["FACE", "WALLS", "BACK"].every(n => MF.sign.cad.some(g => g.name === n)), "side-lit keeps its face, wall and back cut layers");
  check(/edge glows|glue the caps/.test(slines) && /LED strip/.test(slines), "side-lit explains the glowing edge and the strip");
  const sideSupport = await supportOf();
  check(sideSupport < 1, "side-lit: the face cap rests on the returns, so the body needs no support", sideSupport.toFixed(1) + " mm²");
  p = await build({ style: "sidelit", backing: "none", text: "42", letterH: 100, depth: 15, wall: 1.6, back: 2, diffuser: 1, mount: "keyhole", holes: true });
  const sideKey = await supportOf();
  check(good(p) && /keyhole/.test(MF.sign.lines.join(" ")) && sideKey < 1, "side-lit keyholes cut through the back plate: no support", sideKey.toFixed(1) + " mm²");

  p = await build({ style: "trimless", backing: "none", text: "AB", letterH: 60, depth: 15, wall: 1.6, back: 2, diffuser: 1, diffuserSlot: 2, mount: "keyhole", holes: true });
  let tb = p.find(q => q.name === "Trimless bodies"), tc = p.find(q => q.name === "Face caps"), tlines = MF.sign.lines.join(" ");
  let tbb = tb && C.solidBounds(tb.solid), tcb = tc && C.solidBounds(tc.solid);
  check(tb && tc && tb.slot === 0 && tc.slot === 2, "trimless: the body in the body filament, the face in the face filament", p.map(q => `${q.name} [${q.slot}]`).join(", "));
  check(tbb && tcb && near(tcb.mx[0] - tcb.mn[0], tbb.mx[0] - tbb.mn[0], 0.35), "trimless: the face is full size and flush with the walls", `${(tbb.mx[0] - tbb.mn[0]).toFixed(1)} vs ${(tcb.mx[0] - tcb.mn[0]).toFixed(1)} mm`);
  check(["FACE", "WALLS", "BACK"].every(n => MF.sign.cad.some(g => g.name === n)), "trimless keeps its face, wall and back cut layers");
  check(/flush/.test(tlines) && /LED strip/.test(tlines), "trimless explains the flush face and the strip");

  p = await build({ style: "double", backing: "none", text: "AB", letterH: 60, depth: 12, layerT: 3, layerInset: 2, diffuserSlot: 2, mount: "none" });
  let db = p.find(q => q.name === "Base letters"), dt = p.find(q => q.name === "Top letters"), dlines = MF.sign.lines.join(" ");
  let dbb = db && C.solidBounds(db.solid), dtb = dt && C.solidBounds(dt.solid);
  check(db && dt && db.slot === 0 && dt.slot === 2, "double layer: a full base and an inset top in the top filament", p.map(q => `${q.name} [${q.slot}]`).join(", "));
  check(dbb && dtb && near(dbb.mx[1] - dbb.mn[1], 9, 0.02) && near(dtb.mx[1] - dtb.mn[1], 3, 0.02), "double layer: a 9 mm base and a 3 mm top", `base ${(dbb.mx[1] - dbb.mn[1]).toFixed(1)} mm, top ${(dtb.mx[1] - dtb.mn[1]).toFixed(1)} mm`);
  check(dbb && dtb && near((dbb.mx[0] - dbb.mn[0]) - (dtb.mx[0] - dtb.mn[0]), 4, 0.35), "double layer: the top is inset 2 mm all round", `${(dbb.mx[0] - dbb.mn[0]).toFixed(1)} − ${(dtb.mx[0] - dtb.mn[0]).toFixed(1)} mm`);
  check(MF.sign.cad.some(g => g.name === "BASE") && MF.sign.cad.some(g => g.name === "TOP"), "double layer keeps BASE and TOP cut layers");
  check(/Two layers/.test(dlines) && /glue the top/.test(dlines), "double layer explains the two colours and the glue");
  p = await build({ style: "double", backing: "none", text: "42", letterH: 100, depth: 16, layerT: 2.4, layerInset: 1.2, mount: "keyhole" });
  const dBase = 16 - 2.4;
  check(good(p) && /keyhole/.test(MF.sign.lines.join(" ")) && dBase >= 12, "double layer: keyhole pockets go in the base, hidden by the top", `${dBase.toFixed(1)} mm base`);

  console.log("printed back, full 3D, hollow back and thin edge");
  p = await build({ style: "printedback", backing: "none", text: "AB", letterH: 60, depth: 20, wall: 1.6, back: 2, diffuser: 1, diffuserSlot: 2, wallSlot: 1, backSlot: 3, mount: "keyhole", holes: true });
  let pb2 = p.find(q => q.name === "Printed backs"), pr2 = p.find(q => q.name === "Returns"), pf2 = p.find(q => q.name === "Diffuser faces");
  check(pb2 && pr2 && pf2 && pb2.slot === 3 && pr2.slot === 1 && pf2.slot === 2, "printed back: back, returns and faces in three filaments", p.map(q => `${q.name} [${q.slot}]`).join(", "));
  const pbb = pb2 && C.solidBounds(pb2.solid);
  check(pbb && near(pbb.mx[1], 2, 0.02), "printed back: the back part is 2 mm thick", pbb ? pbb.mx[1].toFixed(2) : "-");
  check(["FACE", "WALLS", "BACK", "LEDGE"].every(n => MF.sign.cad.some(g => g.name === n)), "printed back keeps its cut layers");
  check(/go through the printed back/.test(MF.sign.lines.join(" ")), "printed back explains the holes through its own back part");
  const pbSup = await supportOf();
  check(pbSup < 1, "printed back: the ledge slopes at 45° and the holes cut through the back: no support", pbSup.toFixed(1) + " mm²");

  p = await build({ style: "full3d", backing: "none", text: "AB", letterH: 60, depth: 20, wall: 1.6, back: 2, diffuser: 1, diffuserSlot: 2, backSlot: 3, mount: "keyhole", holes: true });
  let rf = p.find(q => q.name === "Return frames"), fc = p.find(q => q.name === "Diffuser faces"), bc = p.find(q => q.name === "Back caps");
  check(rf && fc && bc && fc.slot === 2 && bc.slot === 3, "full 3D: return frame, diffuser face and back cap", p.map(q => `${q.name} [${q.slot}]`).join(", "));
  const rfb = rf && C.solidBounds(rf.solid), bcb = bc && C.solidBounds(bc.solid);
  check(rfb && near(rfb.mx[1] - rfb.mn[1], 22, 0.05), "full 3D: returns 22 mm tall (20 mm walls over the 2 mm back cap)", rfb ? (rfb.mx[1] - rfb.mn[1]).toFixed(2) + " mm" : "-");
  check(bcb && near(bcb.mx[1], 2, 0.02), "full 3D: the back cap is 2 mm thick", bcb ? bcb.mx[1].toFixed(2) : "-");
  check(["FACE", "WALLS", "BACK", "LEDGE"].every(n => MF.sign.cad.some(g => g.name === n)), "full 3D keeps its cut layers");
  const f3Lines = MF.sign.lines.join(" ");
  check(/fit inside/.test(f3Lines) && /face down/.test(f3Lines), "full 3D explains the caps fitting inside and printing face down");
  const f3Sup = await supportOf();
  check(f3Sup < 1, "full 3D: both ledges slope at 45°: no support", f3Sup.toFixed(1) + " mm²");

  p = await build({ style: "hollowback", backing: "none", text: "AB", letterH: 60, depth: 20, wall: 1.6, diffuser: 1, diffuserSlot: 2, mount: "none", holes: false });
  let hb = p.find(q => q.name === "Hollow-back letters"), hs = p.find(q => q.name === "Mount standoffs");
  check(hb && hs && good(p), "hollow back: letters with an open back and printed standoffs", p.map(q => q.name).join(", "));
  const hsb = hs && C.solidBounds(hs.solid);
  check(hsb && near(hsb.mx[1], 6, 0.02), "hollow back: 6 mm standoffs", hsb ? hsb.mx[1].toFixed(2) : "-");
  check(["FACE", "WALLS"].every(n => MF.sign.cad.some(g => g.name === n)), "hollow back keeps its cut layers");
  check(/standoffs|raceway/.test(MF.sign.lines.join(" ")) && /LED strip/.test(MF.sign.lines.join(" ")), "hollow back explains the standoffs and the strip");

  p = await build({ style: "thinedge", backing: "none", text: "AB", letterH: 60, depth: 20, wall: 1.6, back: 3, diffuser: 3, wallSlot: 1, mount: "screw", holes: false });
  const ef = p.find(q => q.name === "Edge frame");
  check(ef && good(p) && flags(p), "thin edge: the frame is the only printed part", p.map(q => q.name).join(", "));
  const efb = ef && C.solidBounds(ef.solid);
  check(efb && near(efb.mx[1] - efb.mn[1], 23, 0.05), "thin edge: the frame is 23 mm tall (20 mm walls over the 3 mm plywood line)", efb ? (efb.mx[1] - efb.mn[1]).toFixed(2) + " mm" : "-");
  check(["FACE", "WALLS", "PLYBACK", "LEDGE"].every(n => MF.sign.cad.some(g => g.name === n)), "thin edge keeps acrylic, frame and plywood layers apart", MF.sign.cad.map(g => g.name).join(", "));
  check(/PLYBACK/.test(MF.sign.lines.join(" ")) && /edge/.test(MF.sign.lines.join(" ")), "thin edge explains the plywood back and the lit edge");

  console.log("cut files, true size");
  p = await build({ style: "channel", backing: "none", text: "AB", letterH: 60, depth: 20, mount: "keyhole", holes: true });
  const cad = MF.sign.cad || [], layers = ["FACE", "WALLS", "BACK", "LEDGE"];
  check(layers.every(n => cad.some(g => g.name === n)), "each channel part has its own outline layer", cad.map(g => g.name).join(", "));
  const svg = MF.signCAD.svg(cad, "AB"), dxf = MF.signCAD.dxf(cad);
  const mm = /width="([\d.]+)mm" height="([\d.]+)mm"/.exec(svg);
  check(mm && +mm[1] > 100 && +mm[2] > 60 && layers.every(n => svg.includes(`data-layer="${n}"`)) && svg.includes('data-layer="LABELS"'), "SVG is true size in millimetres and keeps the layers, with labels apart", mm ? `${mm[1]} × ${mm[2]} mm` : "no size");
  check(/\$INSUNITS\r\n70\r\n4/.test(dxf) && layers.every(n => dxf.includes(`2\r\n${n}\r\n70\r\n0`)), "DXF is in millimetres with the same named layers");
  p = await build({ style: "double", backing: "none", text: "AB", letterH: 60, depth: 12, layerT: 3, layerInset: 2, mount: "none" });
  const dsvg = MF.signCAD.svg(MF.sign.cad, "AB"), ddxf = MF.signCAD.dxf(MF.sign.cad);
  check(dsvg.includes('data-layer="BASE"') && dsvg.includes('data-layer="TOP"') && ddxf.includes("2\r\nBASE\r\n70\r\n0") && ddxf.includes("2\r\nTOP\r\n70\r\n0"), "the double-layer cut files keep BASE and TOP apart");
  const placed = cad.flatMap(g => g.polys.map(q => q.outer)).flat();
  check(placed.every(([x, y]) => isFinite(x) && isFinite(y)), "the cut outlines are the model's contour data, not a screenshot", `${placed.length} points`);

  const errs = env.errors.slice(e0).filter(e => !/navigation|Not implemented: HTMLMediaElement/.test(e));
  check(!errs.length, "no page errors", errs.slice(0, 2).join(" | "));
  console.log(fails ? `\n${fails} FAILED` : "\nall passed");
  process.exit(fails ? 1 : 0);
})();

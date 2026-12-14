// Real-browser check: opens the built app in Chromium (Playwright), answers the CDN script requests
// from node_modules (same files, so the SRI hashes still match) and walks every quick start, every
// object and every panel page, taking screenshots and checking what jsdom cannot see:
//   - page errors, console errors and failed requests;
//   - the 3D view actually draws the model (pixels differ from the background);
//   - layout: sideways page scroll, panel content wider than the panel, HUD pills hidden behind the
//     view buttons, text cut off in buttons and labels;
//   - web fonts loaded, and the checks list with real glyph shapes (the jsdom stub draws boxes);
//   - what only a browser does: an SVG drawn at its own size, the measuring tape, the section view and
//     a share link opened in a second page, a brush stroke made with the mouse and a painted 3mf opened again.
//
//   node tools-browser-check.js index.html [out-dir]        (default out-dir: browser-check/)
//   ONLY=nameplate,enclosure   objects to open (skips quick starts unless PRESETS=1)
//   PAGES=0                    no screenshot per panel page (faster)
//   MOBILE=1                   also check a phone-sized window (390 × 844)
//   THEME=dark                 dark theme
//   PRINT=1                    wait for the printability check on every quick start and report it
//   CSP=site                   serve the page over http with forge.retr0plus.se's security rules and Trusted Types
//                              (Session 91): any HTML the app writes that the cleaner had to change is an error
//
// Needs Playwright with Chromium: `npm i --no-save playwright && npx playwright install chromium`
// (a globally installed playwright is found too). Screenshots and report.html go to out-dir.
"use strict";
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const { encodePNG, decodePNG } = require("./tools-test-env.js");

function loadPlaywright() {
  try { return require("playwright"); } catch (e) {}
  try { return require(path.join(execSync("npm root -g", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(), "playwright")); } catch (e) {}
  console.error("Playwright is not installed: npm i --no-save playwright && npx playwright install chromium");
  process.exit(2);
}
const { chromium } = loadPlaywright();
const FILE = path.resolve(process.argv[2] || "index.html");
const OUT = path.resolve(process.argv[3] || "browser-check");
const NM = path.join(__dirname, "node_modules");
const LIBS = [
  [/three@[\d.]+\/build\/three\.min\.js/, "three/build/three.min.js"],
  [/three@[\d.]+\/examples\/js\/controls\/OrbitControls\.js/, "three/examples/js/controls/OrbitControls.js"],
  [/earcut@[\d.]+\/dist\/earcut\.min\.js/, "earcut/dist/earcut.min.js"],
  [/jszip@[\d.]+\/dist\/jszip\.min\.js/, "jszip/dist/jszip.min.js"],
  // the AI figure finder (Session 17), only when it is asked for: the runtime, and the model from the repository
  [/onnxruntime-web@[\d.]+\/dist\/ort\.wasm\.bundle\.min\.mjs/, "onnxruntime-web/dist/ort.wasm.bundle.min.mjs"],
  [/onnxruntime-web@[\d.]+\/dist\/ort-wasm-simd-threaded\.wasm/, "onnxruntime-web/dist/ort-wasm-simd-threaded.wasm"],
  [/gh\/Retr0Plus95\/Maker-Forge@[^/]+\/models\/u2netp\.onnx/, "../models/u2netp.onnx"],
  // the depth model for a relief (Session 38), from Hugging Face: served from models/ when a copy is there (it is not in the repository)
  [/huggingface\.co\/onnx-community\/depth-anything-v2-small\/resolve\/[^/]+\/onnx\/model_int8\.onnx/, "../models/depth-anything-v2-small-int8.onnx"],
  // Manifold, which cuts artwork into models and cuts them flat (Session 32), only when a cut is asked for
  [/manifold-3d@[\d.]+\/manifold\.js/, "../models/manifold.js"],
  [/manifold-3d@[\d.]+\/manifold\.wasm/, "../models/manifold.wasm"],
];
const TYPES = { js: "application/javascript", mjs: "application/javascript", wasm: "application/wasm", onnx: "application/octet-stream" };
const env = process.env, ONLY = env.ONLY ? env.ONLY.split(",") : null;
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/\.(png|html|json)$/.test(f)) fs.unlinkSync(path.join(OUT, f));

// CSP=site: the rules the website sends with the app (the Website repository's tools/import-maker-forge.py, APP_CSP),
// with Trusted Types asked for as there. Two differences, both because this serves index.html as it is rather than the
// website's import: the inline scripts are allowed by their hashes (the import moves them into a file instead), and the
// CDN the libraries come from is allowed (the import hosts them on the site).
let siteServer = null, siteURL = null, expectBlocked = false;
if (env.CSP === "site") {
  const crypto = require("crypto"), http = require("http");
  const html = fs.readFileSync(FILE, "utf8"), hashes = [];
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g))
    hashes.push(`'sha256-${crypto.createHash("sha256").update(m[1]).digest("base64")}'`);
  const csp = ["default-src 'none'", `script-src 'self' blob: 'wasm-unsafe-eval' https://cdn.jsdelivr.net ${hashes.join(" ")}`,
    "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
    "connect-src 'self' data: blob: https://cdn.jsdelivr.net https://huggingface.co", "media-src 'self' data: blob:", "manifest-src 'self'",
    "worker-src blob:", "base-uri 'none'", "form-action 'none'", "require-trusted-types-for 'script'",
    "trusted-types default mf-url mf-xml mf-tpl"].join("; ");
  siteServer = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split(/[?#]/)[0]);
    // the files the app looks for in models/ first, as the website hosts them (from the repository or node_modules)
    const m = /^\/models\/([\w.-]+)$/.exec(p), lib = m && LIBS.find(([, f]) => path.basename(f) === m[1]);
    const file = m && [path.join(__dirname, "models", m[1]), lib && path.join(NM, lib[1])].find(f => f && fs.existsSync(f));
    if (file) { res.writeHead(200, { "content-type": TYPES[m[1].split(".").pop()] || "application/octet-stream" }); return res.end(fs.readFileSync(file)); }
    if (p !== "/") { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-security-policy": csp });
    res.end(html);
  });
}

const shots = [], findings = [], notes = [];
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
let shotN = 0;

// what the page itself measures (runs in the browser)
function pageLayout() {
  const out = [], vw = innerWidth, de = document.documentElement;
  const vis = el => { if (el.closest("[hidden]")) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
  const name = el => (el.id ? "#" + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : "")) +
    (el.textContent.trim() ? ` "${el.textContent.trim().replace(/\s+/g, " ").slice(0, 40)}"` : "");
  if (de.scrollWidth > vw + 1 && getComputedStyle(document.body).overflowX !== "hidden") out.push(`page scrolls sideways (${de.scrollWidth} px in a ${vw} px window)`);
  // the app bar (Session 21): every button on the screen (a Download button past the edge cannot be pressed)
  // and the section icons (Session 26: on a phone the Export tab's last four were past the edge)
  for (const b of document.querySelectorAll(".appbar button, .secrail button")) {
    if (!vis(b)) continue; const r = b.getBoundingClientRect();
    if (r.right > vw + 1 || r.left < -1) out.push(`off the screen: ${name(b)}`);
  }
  // the settings: all of them within reach, scrolling when they do not fit
  const sheet = document.querySelector(".sheet"), pnl = document.querySelector("#panel");
  if (sheet && vis(sheet)) {
    const oy = el => getComputedStyle(el).overflowY;
    if (sheet.scrollHeight > sheet.clientHeight + 1 && !/auto|scroll/.test(oy(sheet))) out.push(`the settings do not fit and cannot be scrolled (${sheet.scrollHeight} px in ${sheet.clientHeight})`);
    if (pnl && pnl.scrollHeight > pnl.clientHeight + 1 && oy(pnl) === "hidden") out.push(`the settings are cut off (${pnl.scrollHeight} px in ${pnl.clientHeight})`);
  }
  const panel = document.querySelector("#panel");
  if (panel && vis(panel)) {
    const pr = panel.getBoundingClientRect();
    const seen = new Set();
    for (const el of panel.querySelectorAll("*")) {
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > pr.right + 2 || r.left < pr.left - 2) {
        // report the outermost offender only
        let p = el.parentElement, inner = false;
        while (p && p !== panel) { if (seen.has(p)) { inner = true; break; } p = p.parentElement; }
        seen.add(el);
        if (!inner) out.push(`wider than the panel by ${Math.round(Math.max(r.right - pr.right, pr.left - r.left))} px: ${name(el)}`);
      }
    }
    // text cut off: a leaf-ish element with hidden overflow whose content is wider or taller
    for (const el of panel.querySelectorAll("button, label, .hint, h2, h3, summary, .seg button, option, span, b")) {
      if (!vis(el) || el.children.length > 2) continue;
      const cs = getComputedStyle(el);
      if (cs.overflow === "visible" && cs.overflowX === "visible") continue;
      if (el.scrollWidth > el.clientWidth + 2 && cs.textOverflow !== "ellipsis") out.push(`text cut off (${el.scrollWidth} > ${el.clientWidth} px): ${name(el)}`);
    }
  }
  // HUD: pills must not sit under the view buttons, and neither may leave the view
  const stage = document.querySelector("#view"), vt = document.querySelector(".viewtools");
  const hud = [...document.querySelectorAll(".hudpills .pill, #notice, .explode")].filter(vis);
  if (vt && vis(vt)) {
    const a = vt.getBoundingClientRect();
    for (const el of hud) {
      const b = el.getBoundingClientRect();
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ix > 1 && iy > 1) out.push(`${name(el)} is covered by the view buttons (${Math.round(ix)} × ${Math.round(iy)} px)`);
    }
  }
  if (stage && vis(stage)) {
    const s = stage.getBoundingClientRect();
    for (const el of hud.concat(vt ? [vt] : [])) {
      if (!vis(el)) continue;
      const b = el.getBoundingClientRect();
      if (b.right > s.right + 1 || b.left < s.left - 1) out.push(`${name(el)} runs outside the 3D view`);
    }
    for (const el of hud) {
      if (el.scrollWidth > el.clientWidth + 2) out.push(`text cut off (${el.scrollWidth} > ${el.clientWidth} px): ${name(el)}`);
    }
  }
  return out;
}
// how much of the 3D view differs from its background colour (0..1)
function pageCoverage() {
  const cv = document.querySelector("#view canvas");
  if (!cv || !cv.width) return -1;
  const w = 240, h = Math.max(1, Math.round(240 * cv.height / cv.width)), c = document.createElement("canvas");
  c.width = w; c.height = h; const g = c.getContext("2d"); g.drawImage(cv, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, count = new Map();
  for (let i = 0; i < d.length; i += 4) { const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4; count.set(k, (count.get(k) || 0) + 1); }
  // the background is the bed and the empty space; the model is whatever is not one of the common flat colours
  let bg = 0; [...count.values()].sort((a, b) => b - a).slice(0, 3).forEach(v => bg += v);
  return 1 - bg / (w * h);
}

(async () => {
  if (siteServer) { await new Promise(r => siteServer.listen(0, "127.0.0.1", r)); siteURL = `http://127.0.0.1:${siteServer.address().port}/`; }
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist"],
    proxy: env.HTTPS_PROXY ? { server: env.HTTPS_PROXY, bypass: "127.0.0.1,localhost" } : undefined,
  });
  const errors = [];
  async function openPage(viewport, label, url) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, colorScheme: env.THEME === "dark" ? "dark" : "light" });
    const page = await ctx.newPage();
    await page.route(/cdn\.jsdelivr\.net|huggingface\.co/, r => {
      const u = r.request().url(), l = LIBS.find(([re]) => re.test(u));
      // the fonts are built into the page: a font download means one is missing from fonts/
      if (/\/@fontsource\/|\.woff2?(\?|$)/.test(u)) { errors.push(`${label}: a font was downloaded ${u}`); return r.abort(); }
      if (!l) { errors.push(`${label}: unexpected CDN request ${u}`); return r.abort(); }
      return r.fulfill({ status: 200, contentType: TYPES[l[1].split(".").pop()], headers: { "access-control-allow-origin": "*" }, body: fs.readFileSync(path.join(NM, l[1])) });
    });
    // nor ask Google (or anyone) for fonts
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => { errors.push(`${label}: Google Fonts request ${r.request().url()}`); return r.abort(); });
    page.on("pageerror", e => errors.push(`${label}: page error: ${e.message}`));
    page.on("console", m => { if (m.type() === "error" && !expectBlocked) errors.push(`${label}: console: ${m.text()}`); });
    page.on("requestfailed", r => { if (!/fonts\./.test(r.url())) errors.push(`${label}: request failed: ${r.url()} ${r.failure() && r.failure().errorText}`); });
    // a clean start: no saved project from an earlier run
    await page.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
    if (siteServer) page.on("console", m => { if (!expectBlocked && /Trusted ?(Type|Script|HTML)|trusted-types|Content Security Policy/i.test(m.text())) errors.push(`${label}: ${m.text()}`); });
    await page.goto(url || siteURL || "file://" + FILE);
    await page.waitForFunction(() => window.MakerForge && window.MakerForge.rev > 0 && !window.MakerForge.busy, null, { timeout: 60000 })
      .catch(e => { console.error(`${label}: the app did not start. Errors so far:\n  ${errors.slice(-15).join("\n  ") || "(none)"}`); throw e; });
    await page.evaluate(() => document.fonts.ready);
    return page;
  }
  const settle = page => page.evaluate(async () => {
    const MF = window.MakerForge, r0 = MF.rev, sleep = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30);
    for (let i = 0; i < 1200; i++) { if (!MF.busy) { await sleep(60); if (!MF.busy) break; } await sleep(25); }
    await document.fonts.ready; await sleep(120);
  });
  async function shot(page, name, caption, extra = {}) {
    const file = `${String(++shotN).padStart(3, "0")}-${slug(name)}.png`;
    await page.screenshot({ path: path.join(OUT, file) });
    const layout = await page.evaluate(pageLayout);
    layout.forEach(t => findings.push({ where: caption, what: t }));
    shots.push({ file, caption, layout, ...extra });
    return file;
  }
  async function modelInfo(page, label) {
    const info = await page.evaluate(() => {
      const MF = window.MakerForge, n = document.querySelector("#notice");
      return { type: MF.state.base.type, parts: MF.parts.length, checks: MF.checks.list.map(l => `${l.k}: ${l.t}${l.s ? " — " + String(l.s).replace(/<[^>]+>/g, "") : ""}`),
        notice: n ? n.textContent.trim() : "", size: (document.querySelector("#stSize") || {}).textContent };
    });
    info.coverage = await page.evaluate(pageCoverage);
    if (info.parts && info.coverage >= 0 && info.coverage < 0.002) findings.push({ where: label, what: `the 3D view looks empty (${(info.coverage * 100).toFixed(2)}% of pixels differ from the background) although ${info.parts} parts were built` });
    return info;
  }
  const byText = (page, sel, text) => page.evaluate(([s, t]) => { const b = [...document.querySelectorAll(s)].find(b => b.dataset.k === t || b.textContent.trim() === t); if (b) b.click(); return !!b; }, [sel, text]);

  // ---------- desktop ----------
  const page = await openPage({ width: 1440, height: 900 }, "desktop");
  if (env.THEME === "dark") await page.evaluate(() => { const MF = window.MakerForge; MF.state.view.theme = "dark"; document.documentElement.setAttribute("data-theme", "dark"); });
  await shot(page, "start", "Start: default name keychain", await modelInfo(page, "start"));
  // every lettering font and the Easy reading font, built into the page
  {
    const f = await page.evaluate(async () => {
      const rules = [...document.getElementById("webFonts").sheet.cssRules];
      const faces = [...new Set(rules.map(r => `${r.style.fontWeight} 40px ${r.style.fontFamily}`))], bad = [];
      for (const k of faces) { try { if (!(await document.fonts.load(k, "AaZz")).length) bad.push(k); } catch (e) { bad.push(k); } }
      const inline = rules.every(r => /url\("?data:font\/woff2;base64,/.test(r.style.getPropertyValue("src")));
      return { n: faces.length, rules: rules.length, bad, inline };
    });
    if (f.bad.length || f.n < 36 || !f.inline) findings.push({ where: "fonts", what: `${f.bad.length} of ${f.n} fonts did not load${f.inline ? "" : ", and not every font is built in"}: ${f.bad.slice(0, 5).join(", ")}` });
    notes.push(`fonts: ${f.n - f.bad.length} of ${f.n} font faces (${f.rules} alphabet files) loaded, all built into the page`);
  }
  // drop the same two-colour badge the smoke test uses, through the Art tab's drop zone
  {
    const W = 240, H = 180, px = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y * W + x) * 4, dx = x - 120, dy = y - 90, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const col = r < 40 * (0.62 + 0.38 * Math.cos(5 * a)) ? [240, 190, 30] : r < 75 ? [25, 90, 170] : [255, 255, 255];
      px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255;
    }
    await byText(page, "#tabs button", "art");
    await page.evaluate(async b64 => {
      const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), dt = new DataTransfer();
      dt.items.add(new File([bytes], "badge.png", { type: "image/png" }));
      document.querySelector("#drop").dispatchEvent(new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: dt }));
      for (let i = 0; i < 200 && !window.MakerForge.state.items.some(d => d.name === "badge"); i++) await new Promise(r => setTimeout(r, 30));
    }, encodePNG(W, H, px).toString("base64"));
    await settle(page);
    if (!(await page.evaluate(() => window.MakerForge.state.items.some(d => d.name === "badge")))) findings.push({ where: "Art tab", what: "the dropped picture was not added" });
    // the other tabs, every page, once
    const tabs = (await page.evaluate(() => [...document.querySelectorAll("#tabs button")].map(b => b.dataset.k))).filter(t => t !== "make");
    for (const t of tabs) {
      await byText(page, "#tabs button", t); await page.waitForTimeout(150);
      const n = await page.evaluate(() => document.querySelectorAll("#secrail button").length);
      for (let i = 0; i < (env.PAGES === "0" ? 1 : n); i++) {
        await page.evaluate(i => { const b = document.querySelectorAll("#secrail button")[i]; if (b && b.getAttribute("aria-pressed") !== "true") b.click(); }, i);
        await page.waitForTimeout(120);
        const title = await page.evaluate(() => (document.querySelector("#sheetTitle") || {}).textContent || "");
        await shot(page, `tab-${t}-${i}`, `${t} tab, page ${i + 1}/${n}: ${title}`);
      }
    }
    for (const [btn, cap] of [["#settingsBtn", "Settings dialog"], ["#aboutBtn", "About dialog"]]) {
      await page.click(btn); await page.waitForTimeout(200); await shot(page, cap, cap);
      await page.click("#modalClose"); await page.waitForTimeout(100);
    }
    await byText(page, "#tabs button", "make");
  }
  // quick starts
  const presets = ONLY && !env.PRESETS ? [] : await page.evaluate(() => [...document.querySelectorAll("#presetGallery button")].map(b => b.dataset.k));
  const printRows = [];
  for (const k of presets) {
    await page.evaluate(k => [...document.querySelectorAll("#presetGallery button")].find(b => b.dataset.k === k).click(), k);
    await settle(page);
    const info = await modelInfo(page, "quick start " + k);
    if (env.PRINT) {
      const pr = await page.evaluate(async () => {
        const MF = window.MakerForge; for (let i = 0; i < 600 && !MF.print; i++) await new Promise(r => setTimeout(r, 50));
        const p = MF.print; if (!p) return null;
        return { support: Math.round(p.overhang.area), thin: p.thin.length, thinAt: p.thin.slice(0, 3).map(t => `${t.name} ${t.width.toFixed(2)} mm at ${t.y.toFixed(1)} mm`), contact: Math.round(p.contact.area) };
      });
      printRows.push({ k, ...pr });
    }
    await shot(page, "preset-" + k, `Quick start: ${k} (${info.parts} parts)`, info);
  }
  // objects, and each page of their Make tab
  const objects = (await page.evaluate(() => [...document.querySelector("#objectSel").options].map(o => o.value))).filter(v => v !== "stl" && (!ONLY || ONLY.includes(v)));
  for (const obj of objects) {
    await page.evaluate(obj => { const s = document.querySelector("#objectSel"); s.value = obj; s.dispatchEvent(new Event("change")); }, obj);
    await settle(page);
    const info = await modelInfo(page, "object " + obj);
    const n = await page.evaluate(() => document.querySelectorAll("#secrail button").length);
    for (let i = 0; i < (env.PAGES === "0" ? 1 : n); i++) {
      await page.evaluate(i => { const b = document.querySelectorAll("#secrail button")[i]; if (b && b.getAttribute("aria-pressed") !== "true") b.click(); }, i);
      await page.waitForTimeout(120);
      const title = await page.evaluate(() => (document.querySelector("#sheetTitle") || {}).textContent || "");
      await shot(page, `object-${obj}-${i}`, `Object ${obj}, Make page ${i + 1}/${n}: ${title}`, i ? {} : info);
    }
  }
  // ---------- things only a real browser does ----------
  {
    const r = await page.evaluate(async () => {
      const MF = window.MakerForge, sleep = ms => new Promise(q => setTimeout(q, ms)), out = {};
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      // an SVG drawn in mm keeps its size: a 40 × 20 mm plate with a 6 mm hole on a 60 × 40 mm page
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="60mm" height="40mm" viewBox="0 0 60 40"><path fill="#111" fill-rule="evenodd" d="M10 10 H50 V30 H10 Z M30 17 a3 3 0 1 0 0.001 0 Z"/></svg>`;
      const dt = new DataTransfer(); dt.items.add(new File([svg], "plate.svg", { type:"image/svg+xml" }));
      [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "art").click(); await sleep(100);
      const n0 = MF.state.items.length;
      document.querySelector("#drop").dispatchEvent(new DragEvent("drop", { bubbles:true, cancelable:true, dataTransfer:dt }));
      for (let i = 0; i < 100 && MF.state.items.length === n0; i++) await sleep(50);
      const s = document.querySelector("#objectSel"); s.value = "tracer"; s.dispatchEvent(new Event("change")); await settle();
      Object.assign(MF.state.base.tracer, { scaleFrom:"file", smooth:0 }); MF.rebuild(false); await settle();
      const d = MF.tracer && MF.tracer.dims;
      out.svg = d ? [d.width, d.height] : null; out.hole = MF.tracer && MF.tracer.holes[0] && MF.tracer.holes[0].measured;
      MF.state.base.tracer.scaleFrom = "measure";
      // the measuring tape: two corners of the project box's front wall, 92 mm apart
      [...document.querySelectorAll("#presetGallery button")].find(b => b.dataset.k === "Project box").click(); await settle();
      document.querySelector("#vMeasure").click(); await sleep(100);
      const cv = document.querySelector("#view canvas"), rect = cv.getBoundingClientRect();
      out.measureSteps = [];
      for (const x of [-45.8, 45.8]){
        const v = new THREE.Vector3(x, 35.8, 32).project(MF.camera), cx = rect.left + (v.x + 1)/2*rect.width, cy = rect.top + (1 - v.y)/2*rect.height;
        const rev0 = MF.rev;
        cv.dispatchEvent(new PointerEvent("pointerdown", { clientX:cx, clientY:cy, bubbles:true })); cv.dispatchEvent(new PointerEvent("pointerup", { clientX:cx, clientY:cy, bubbles:true }));
        const n1 = MF.measure.length;
        await sleep(100);
        out.measureSteps.push({ rev0, rev1: MF.rev, busy: MF.busy, after: n1, later: MF.measure.length, notice: document.querySelector("#notice").textContent.slice(0, 50) });
      }
      const m = MF.measure; out.measure = m.length === 2 ? Math.hypot(m[0][0] - m[1][0], m[0][1] - m[1][1], m[0][2] - m[1][2]) : null;
      document.querySelector("#vMeasure").click();
      // the section view clips the model at the slider's height
      document.querySelector("#vSection").click(); const sr = document.querySelector("#sectionR"); sr.value = 50; sr.dispatchEvent(new Event("input")); await sleep(200);
      out.section = document.querySelector("#sectionV").textContent;
      document.querySelector("#vSection").click();
      // a list of names: one plate each, laid out on the bed; a pasted spreadsheet row keeps its first column
      [...document.querySelectorAll("#presetGallery button")].find(b => b.dataset.k === "Name keychain").click(); await settle();
      Object.assign(MF.state.base.nameplate, { batch:true, names:"Emma\nNoah\n\"Olivia\",7B" }); MF.rebuild(false); await settle();
      const openParts = MF.parts.filter(q => MF.core.checkMesh(q.solid).open).length;
      out.batch = { parts: MF.parts.length, open: openParts, check: (MF.checks.list.find(l => /name plates/.test(l.t)) || {}).t };
      MF.state.base.nameplate.batch = false;
      [...document.querySelectorAll("#presetGallery button")].find(b => b.dataset.k === "Project box").click(); await settle();
      MF.state.base.enclosure.lid = "slide"; MF.state.base.enclosure.cut[0].label = "USB-C";
      // a share link opens the same design
      out.link = await MF.shareLink(); out.sig = JSON.stringify(MF.state.base.enclosure);
      return out;
    });
    const near = (a, b, t) => a != null && Math.abs(a - b) <= t;
    if (!(r.svg && near(r.svg[0], 40, 0.05) && near(r.svg[1], 20, 0.05) && near(r.hole, 6, 0.05))) findings.push({ where:"SVG import", what:`a 40 × 20 mm SVG plate traced at ${r.svg && r.svg.map(v => v.toFixed(2)).join(" × ")} mm, hole ${r.hole && r.hole.toFixed(2)} mm` });
    if (!near(r.measure, 92, 0.05)) findings.push({ where:"measuring tape", what:`the project box's front wall measured ${r.measure && r.measure.toFixed(2)} mm instead of 92: ${JSON.stringify(r.measureSteps)}` });
    if (!(r.batch && r.batch.open === 0 && /^3 name plates/.test(r.batch.check || ""))) findings.push({ where:"name list", what:`three names gave ${JSON.stringify(r.batch)}` });
    if (r.section !== "18.0 mm") findings.push({ where:"section view", what:`the cut at 50% of 36 mm reads ${r.section}` });
    const other = await openPage({ width: 1200, height: 800 }, "share link", r.link.url);
    await other.waitForTimeout(800);
    const sig2 = await other.evaluate(() => JSON.stringify(window.MakerForge.state.base.enclosure));
    if (sig2 !== r.sig) findings.push({ where:"share link", what:"the design opened from the link is not the one that was shared" });
    notes.push(`browser-only features: SVG ${r.svg && r.svg.map(v => v.toFixed(3)).join(" × ")} mm, measure ${r.measure && r.measure.toFixed(3)} mm, section ${r.section}, share link ${r.link.url.length} characters, name list: ${r.batch && r.batch.check}`);
    await other.context().close();
  }
  // ---------- cutting (Session 32): the badge inlaid and engraved into a cylinder, a ball cut flat ----------
  if (!ONLY || ONLY.includes("cut")) {
    const s0 = await page.evaluate(() => { const s = document.querySelector("#objectSel"); s.value = "cylinder"; s.dispatchEvent(new Event("change")); return true; });
    await settle(page);
    await byText(page, "#tabs button", "art");
    // only the badge, for now: which pictures were on is put back afterwards, as the later steps expect
    const wasOn = await page.evaluate(() => window.MakerForge.state.items.map(d => d.enabled !== false));
    const pickBadge = () => page.evaluate(() => { const MF = window.MakerForge, i = MF.state.items.findIndex(d => d.name === "badge"); MF.state.items.forEach((d, j) => { d.enabled = j === i; }); MF.state.active = Math.max(0, i); MF.render(); });
    await pickBadge(); await settle(page);
    const t0 = Date.now();
    await byText(page, "#panel .seg button", "Inlaid"); await settle(page);
    const inlay = await page.evaluate(() => {
      const MF = window.MakerForge, C = MF.core, base = MF.parts[0], pcs = MF.parts.filter(p => p.inlay);
      return { loaded: !!MF.cut.state.M, error: MF.cut.state.error, blocked: MF.cut.info().blocked, pieces: pcs.length, open: MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0),
        top: pcs.length ? Math.max(...pcs.map(p => C.solidBounds(p.solid).mx[2])) : null, warn: MF.checks.list.filter(r => r.k !== "ok").map(r => r.t) };
    });
    const ms = Date.now() - t0;
    await shot(page, "cut-inlay", `The badge inlaid flush into the cylinder (${inlay.pieces} pieces)`, {});
    await byText(page, "#panel .seg button", "Engraved"); await settle(page);
    const eng = await page.evaluate(() => { const MF = window.MakerForge, C = MF.core; return { parts: MF.parts.length, decals: MF.parts.filter(p => p.decal).length, open: C.checkMesh(MF.parts[0].solid).open }; });
    await shot(page, "cut-engrave", "The badge engraved into the cylinder", {});
    if (!inlay.loaded || inlay.blocked || inlay.pieces < 1 || inlay.open) findings.push({ where: "cutting", what: `inlay into the cylinder: ${JSON.stringify(inlay)}` });
    if (eng.decals || eng.open) findings.push({ where: "cutting", what: `engraving into the cylinder: ${JSON.stringify(eng)}` });
    // a ball, opened as a model file, cut flat at 10% of its height: it stands on the bed on a flat face
    const flat = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const ball = C.revolveLoop(Array.from({ length: 41 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 40; return [Math.max(0, 15 * Math.cos(a)), 15 + 15 * Math.sin(a)]; }), 64);
      const n = ball.idx.length / 3, buf = new ArrayBuffer(84 + 50 * n), dv = new DataView(buf); dv.setUint32(80, n, true);
      for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const v = 3 * ball.idx[3 * t + k], o = 84 + 50 * t + 12 + 12 * k; dv.setFloat32(o, ball.pos[v], true); dv.setFloat32(o + 4, -ball.pos[v + 2], true); dv.setFloat32(o + 8, ball.pos[v + 1], true); }
      MF.state.items.forEach(d => { d.enabled = false; });
      const dt = new DataTransfer(); dt.items.add(new File([buf], "ball.stl", { type: "model/stl" }));
      const inp = document.querySelector("#stlInput"); inp.files = dt.files; inp.dispatchEvent(new Event("change")); await sleep(300); await settle();
      MF.state.base.stl.flat = 10; MF.rebuild(true); await settle();
      const ex = MF.exportParts(); let low = Infinity; ex.forEach(p => { for (let i = 1; i < p.pos.length; i += 3) low = Math.min(low, p.pos[i]); });
      return { type: MF.state.base.type, drop: MF.cut.info().drop, low, contact: ex.reduce((a, p) => a + C.bedContact(p, 0.05), 0), open: ex.reduce((a, p) => a + C.checkMesh(p).open, 0) };
    });
    await byText(page, "#tabs button", "make");
    await shot(page, "cut-flat", "A ball opened as a model and cut flat at 10% of its height", {});
    if (flat.type !== "stl" || Math.abs(flat.drop - 3) > 1e-3 || Math.abs(flat.low) > 1e-4 || flat.contact < 200 || flat.open) findings.push({ where: "cutting", what: `the ball cut flat: ${JSON.stringify(flat)}` });
    notes.push(`cutting: Manifold downloaded, checked and run in ${ms} ms for the first inlay (${inlay.pieces} pieces); engraved; a ball cut flat stands on ${flat.contact.toFixed(0)} mm²`);
    await page.evaluate(on => { const MF = window.MakerForge; MF.state.items.forEach((d, i) => { d.enabled = on[i] !== false; d.cut = "raised"; d.solids = null; }); }, wasOn);
  }
  // ---------- one solid per colour (Session 68): each colour's pieces joined on the second helper thread ----------
  if (!ONLY || ONLY.includes("join") || ONLY.includes("cut")) {
    await page.evaluate(() => [...document.querySelectorAll("#presetGallery button")].find(b => b.dataset.k === "Cookie cutter").click());
    await settle(page);
    const jn = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core;
      // the page must stay free while it joins: the longest gap between two animation frames meanwhile
      let last = performance.now(), worst = 0, stop = false;
      const tick = () => { const n = performance.now(); worst = Math.max(worst, n - last); last = n; if (!stop) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      const t0 = performance.now();
      for (let i = 0; i < 600 && !MF.join.fresh(); i++) await new Promise(r => setTimeout(r, 100));
      stop = true;
      const J = MF.join.info, raw = MF.exportParts().reduce((a, p) => a + C.signedVolume(p), 0);
      return { fresh: MF.join.fresh(), ms: Math.round(performance.now() - t0), thread: !!MF.join.thread.w && !MF.join.thread.failed, joined: J && J.joined, open: J && J.open,
        closed: J && J.list ? J.list.every(s => C.checkMesh(s).open === 0) : false, raw, cm3: MF.checks.totals.cm3, row: MF.checks.list.some(r => r.t === "Overlapping pieces joined"), worst: Math.round(worst) };
    });
    if (!jn.fresh || !jn.thread || !(jn.joined >= 1) || jn.open || !jn.closed || !jn.row || !(jn.cm3 * 1000 < jn.raw * 0.97))
      findings.push({ where: "one solid per colour", what: `the cookie cutter's pieces joined on the helper thread: ${JSON.stringify(jn)}` });
    notes.push(`one solid per colour: the cookie cutter joined on the second helper thread in ${jn.ms} ms (${jn.joined} piece joined, closed: ${jn.closed}); weight ${(jn.raw / 1000).toFixed(2)} → ${jn.cm3.toFixed(2)} cm³; the page's longest frame meanwhile ${jn.worst} ms`);
    // the print check on the joined solids (Session 86, the engine's E1), its result from the helper thread
    await page.evaluate(() => [...document.querySelectorAll("#presetGallery button")].find(b => b.dataset.k === "Tea light").click());
    await settle(page);
    const pj = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, P = MF.state.printer;
      for (let i = 0; i < 600 && !(MF.print && MF.print.joined); i++) await new Promise(r => setTimeout(r, 100));
      const pieces = C.analyzePrint(MF.printParts(), { nozzle:P.nozzle || 0.4, layer:P.layer || 0.2, angle:P.overhang || 45, bridge:P.bridge ?? 10 }), r = MF.print;
      return { joined: !!(r && r.joined), pieces: +pieces.overhang.area.toFixed(1), area: r ? +r.overhang.area.toFixed(1) : null, parts: r ? r.parts : null, per: r ? r.overhang.perPart.map(v => +v.toFixed(1)) : null,
        marks: !!(r && r.marks && r.marks.support.length), helper: !!MF.helper && !MF.helper.failed };
    });
    // (since the tea light's picture steps up underneath, both read 0 mm²: here it is that the result comes from the joined solids)
    if (!pj.joined || !(pj.area <= pj.pieces + 0.5) || !pj.parts || pj.parts.length !== 2 || !pj.helper)
      findings.push({ where: "print check on the joined solids", what: `the tea light: ${JSON.stringify(pj)}` });
    notes.push(`print check on the joined solids: the tea light's support ${pj.pieces} mm² on the pieces → ${pj.area} mm² joined (${pj.parts && pj.parts.map((n, i) => n + " " + pj.per[i]).join(", ")}); helper thread ${pj.helper}`);
  }
  // ---------- box shapes (Session 66): each picked on the page, made by the cutting tool in the browser ----------
  if (!ONLY || ONLY.includes("shapes") || ONLY.includes("enclosure")) {
    await page.evaluate(() => { const s = document.querySelector("#objectSel"); s.value = "enclosure"; s.dispatchEvent(new Event("change")); });
    await settle(page);
    await page.evaluate(() => { const MF = window.MakerForge; MF.state.base.enclosure = Object.assign(JSON.parse(JSON.stringify(MF.defaults.enclosure)), { mount: "none" }); MF.rebuild(false); });
    await settle(page); await byText(page, "#tabs button", "make");
    const seen = [];
    for (const name of ["Round", "Hexagon", "Octagon", "Sloped top", "Clamshell", "Rectangle"]) {
      await byText(page, "#panel .seg button", name); await settle(page);
      const r = await page.evaluate(() => { const MF = window.MakerForge, C = MF.core, I = MF.enclosure, E = MF.state.base.enclosure;
        return { shape: E.shape, lid: E.lid, built: I.shape ? I.shape.built : null, error: I.shape && I.shape.error, parts: MF.parts.map(p => p.name),
          open: MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), low: Math.min(...MF.parts.map(p => C.solidBounds(p.solid).mn[1])),
          plan: !!document.querySelector("#panel") && I.warn.filter(w => /shown as a rectangle/.test(w.t)).length, pressed: [...document.querySelectorAll("#panel .seg button[aria-pressed='true']")].map(b => b.textContent) }; });
      seen.push(`${name}: ${r.parts.join(" + ")}`);
      if (name !== "Rectangle") await shot(page, "shape-" + r.shape, `A project box, ${name.toLowerCase()} (${r.parts.join(", ")})`, {});
      const bad = name === "Rectangle" ? r.built !== null || r.shape !== "rect" : r.built !== true || r.error || r.plan;
      if (bad || r.open || Math.abs(r.low) > 1e-3 || !r.pressed.includes(name)) findings.push({ where: "box shapes", what: `${name}: ${JSON.stringify(r)}` });
      if (name === "Round" && r.lid !== "twist") findings.push({ where: "box shapes", what: `a first pick of Round should give a twist lid: ${JSON.stringify(r)}` });
    }
    notes.push(`box shapes: ${seen.join("; ")}`);
  }
  // ---------- business cards (Session 33): with real fonts, every QR code read back from the card's geometry ----------
  if (!ONLY || ONLY.includes("card")) {
    // the QR reader is the check's own, not the app's: under CSP=site the page's rules (rightly) refuse a script tag
    // written into it, so it is run from outside the page's rules instead
    if (siteServer) await page.evaluate(fs.readFileSync(path.join(NM, "jsqr/dist/jsQR.js"), "utf8") + "\n;void 0");
    else await page.addScriptTag({ path: path.join(NM, "jsqr/dist/jsQR.js") });
    const card = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "card"; sel.dispatchEvent(new Event("change")); await settle();
      // a face as it is seen, from its triangles in their filaments' brightness (the bed face from below)
      const read = side => {
        const I = MF.card.info, px = 10, w = Math.ceil(I.W*px), h = Math.ceil(I.H*px), depth = new Float32Array(w*h).fill(side === "top" ? -1e9 : 1e9), img = new Uint8ClampedArray(w*h*4).fill(255);
        const lum = hex => { const n = parseInt(hex.slice(1), 16); return 0.2126*(n >> 16 & 255) + 0.7152*(n >> 8 & 255) + 0.0722*(n & 255); };
        for (const p of MF.parts){ const P = p.solid.pos, X = p.solid.idx, L = lum(MF.state.slots[p.slot].hex);
          for (let t=0;t<X.length;t+=3){ const a = X[t]*3, b = X[t + 1]*3, c = X[t + 2]*3, ny = (P[b + 2] - P[a + 2])*(P[c] - P[a]) - (P[b] - P[a])*(P[c + 2] - P[a + 2]);
            if (side === "top" ? ny <= 1e-9 : ny >= -1e-9) continue; if (side === "bed" && Math.max(P[a + 1], P[b + 1], P[c + 1]) > 1e-4) continue;
            const pt = k => [((side === "bed" ? -P[k] : P[k]) + I.W/2)*px, (P[k + 2] + I.H/2)*px], A = pt(a), B = pt(b), Q = pt(c), y = P[a + 1];
            const ar = (B[0] - A[0])*(Q[1] - A[1]) - (B[1] - A[1])*(Q[0] - A[0]); if (Math.abs(ar) < 1e-12) continue;
            for (let j = Math.max(0, Math.floor(Math.min(A[1], B[1], Q[1]))); j <= Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], Q[1]))); j++)
              for (let i = Math.max(0, Math.floor(Math.min(A[0], B[0], Q[0]))); i <= Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], Q[0]))); i++){
                const qx = i + 0.5, qy = j + 0.5, u = ((B[0] - qx)*(Q[1] - qy) - (B[1] - qy)*(Q[0] - qx))/ar, v = ((Q[0] - qx)*(A[1] - qy) - (Q[1] - qy)*(A[0] - qx))/ar;
                if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue; const k = j*w + i; if (side === "top" ? y < depth[k] : y > depth[k]) continue;
                depth[k] = y; img[k*4] = img[k*4 + 1] = img[k*4 + 2] = L; } } }
        const r = window.jsQR(img, w, h, { inversionAttempts:"attemptBoth" }); return r ? (r.binaryData ? new TextDecoder().decode(new Uint8Array(r.binaryData)) : r.data) : null;
      };
      const t0 = performance.now(); MF.state.base.card.name = "Alexandra Morgan"; MF.rebuild(false); await settle(); const ms = performance.now() - t0;
      const I = MF.card.info, out = { ms, parts: MF.parts.length, open: MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), warn: I.warn.map(w => w.t),
        front: I.qr.front && read("bed") === I.qr.front.text, back: I.qr.back && read("top") === I.qr.back.text, eyes: [] };
      for (const eyes of ["rounded","circle"]){ MF.state.base.card.qr.eyes = eyes; MF.state.base.card.qr.style = eyes === "circle" ? "dots" : "rounded"; MF.rebuild(false); await settle();
        out.eyes.push(read("bed") === MF.card.info.qr.front.text && read("top") === MF.card.info.qr.back.text); }
      Object.assign(MF.state.base.card.qr, { eyes:"square", style:"square" }); Object.assign(MF.state.base.card.nfc, { on:true }); Object.assign(MF.state.base.card.hole, { on:true }); MF.rebuild(false); await settle();
      out.nfc = MF.card.info.nfc && MF.card.info.nfc.pause; out.pauseCheck = MF.checks.list.some(r => /Pause for the NFC tag/.test(r.t));
      const zip = await MF.paint.buildZip(MF.exportParts(), "card"), txt = zip.file("nfc-tag.txt"), readme = await zip.file("README.txt").async("string");
      out.zip = !!txt && (await txt.async("string")).includes(`Pause before the layer at ${out.nfc.z.toFixed(2)} mm`) && /nfc-tag\.txt/.test(readme);
      return out;
    });
    await byText(page, "#tabs button", "make");
    await shot(page, "card-front", "A business card, its front (it prints face down, so the view is turned over), with an NFC tag and a hole", {});
    await page.click("#vFlip"); await settle(page);
    await shot(page, "card-back", "The business card's back", {});
    await page.click("#vFlip"); await settle(page);
    if (!card.front || !card.back || !card.eyes.every(Boolean) || card.open || !card.nfc || !card.pauseCheck || !card.zip) findings.push({ where: "business card", what: JSON.stringify(card) });
    notes.push(`business card: rebuilt in ${Math.round(card.ms)} ms after a change of name; both QR codes read back from the geometry with real fonts (and with rounded and round eyes); NFC pause before layer ${card.nfc && card.nfc.layer}; messages: ${card.warn.join("; ") || "none"}`);
  }
  // ---------- signs with real fonts, and a relief from the real depth model (Session 38) ----------
  // the blooming flower lamp (Session 85): the export's sketch, steps and plates (JSZip runs only in a real browser), and the lamp
  // drawn closed and open
  if (!ONLY || ONLY.includes("flower")) {
    const fl = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "flower"; sel.dispatchEvent(new Event("change")); await settle();
      const out = { parts:MF.parts.length, open:MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), ok:MF.flower.info.ok };
      const zip = await MF.paint.buildZip(MF.exportParts(), "flower lamp"), names = Object.keys(zip.files);
      const ino = await zip.file("flower-lamp.ino").async("string"), steps = await zip.file("how-to-assemble.txt").async("string"), readme = await zip.file("README.txt").async("string");
      out.zip = /servo\.detach/.test(ino) && /What you'll need/.test(steps) && /flower-lamp\.ino/.test(readme) && names.some(n => /^plates\/plate-1/.test(n));
      return out;
    });
    await byText(page, "#tabs button", "make");
    await shot(page, "flower-closed", "The blooming flower lamp, closed: the picture of the lamp (the files are the parts laid out to print)", {});
    await page.evaluate(() => { window.MakerForge.state.base.flower.bloom = 1; window.MakerForge.rebuild(false); });
    await settle(page);
    await shot(page, "flower-open", "The flower lamp open", {});
    await page.evaluate(() => { window.MakerForge.state.base.flower.bloom = 0; window.MakerForge.rebuild(false); });
    await settle(page);
    if (!fl.ok || fl.open || !fl.zip) findings.push({ where: "flower lamp", what: JSON.stringify(fl) });
    notes.push(`flower lamp: ${fl.parts} parts, every check passing ${fl.ok}; the export has the sketch, the steps and the plates: ${fl.zip}`);
  }
  // the bird house (Session 89): the export's camera sketch, steps and plates (JSZip runs only in a real browser), and the house
  if (!ONLY || ONLY.includes("birdhouse")) {
    const bh = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "birdhouse"; sel.dispatchEvent(new Event("change")); await settle();
      const out = { parts:MF.parts.length, open:MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), ok:MF.birdhouse.info.ok };
      const zip = await MF.paint.buildZip(MF.exportParts(), "bird house"), names = Object.keys(zip.files);
      const ino = await zip.file("birdhouse-camera.ino").async("string"), steps = await zip.file("how-to-assemble.txt").async("string"), readme = await zip.file("README.txt").async("string");
      out.zip = /esp_deep_sleep_start/.test(ino) && /What you'll need/.test(steps) && /birdhouse-camera\.ino/.test(readme) && names.some(n => /^plates\/plate-1/.test(n));
      return out;
    });
    await byText(page, "#tabs button", "make");
    await shot(page, "birdhouse", "The bird house: the picture of the house, the roof down to the front (the files are the parts laid out to print)", {});
    if (!bh.ok || bh.open || !bh.zip) findings.push({ where: "bird house", what: JSON.stringify(bh) });
    notes.push(`bird house: ${bh.parts} parts, every check passing ${bh.ok}; the export has the camera's sketch, the steps and the plates: ${bh.zip}`);
  }
  // the fume extractor (Session 95): the export's steps and plates (JSZip runs only in a real browser), and the extractor put together
  if (!ONLY || ONLY.includes("fume")) {
    const fu = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "fume"; sel.dispatchEvent(new Event("change")); await settle();
      const out = { parts:MF.parts.length, open:MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), ok:MF.fume.info.ok };
      const zip = await MF.paint.buildZip(MF.exportParts(), "fume extractor"), names = Object.keys(zip.files);
      const steps = await zip.file("how-to-assemble.txt").async("string"), readme = await zip.file("README.txt").async("string");
      out.zip = /What you'll need/.test(steps) && /Solder-Fume-Extractor/.test(steps) && /fume extractor: how-to-assemble/.test(readme) && names.some(n => /^plates\/plate-1/.test(n));
      return out;
    });
    await byText(page, "#tabs button", "make");
    await shot(page, "fume-extractor", "The fume extractor: put together, the panels in the second filament (the files are the parts laid out to print)", {});
    if (!fu.ok || fu.open || !fu.zip || fu.parts !== 4) findings.push({ where: "fume extractor", what: JSON.stringify(fu) });
    notes.push(`fume extractor: ${fu.parts} parts, every check passing ${fu.ok}; the export has the steps and the plates: ${fu.zip}`);
  }
  // arrow nocks (Session 90): six nocks, the export's how-to file and the README line (JSZip runs only in a real browser)
  if (!ONLY || ONLY.includes("nock")) {
    const nk = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "nock"; sel.dispatchEvent(new Event("change")); await settle();
      const out = { parts:MF.parts.length, open:MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), ok:MF.nock.info.ok, grains:MF.nock.info.size.grains };
      const zip = await MF.paint.buildZip(MF.exportParts(), "arrow nocks"), how = await zip.file("how-to-print-and-use.txt").async("string"), readme = await zip.file("README.txt").async("string");
      out.zip = /dry-fire/.test(how) && /grains/.test(how) && /how-to-print-and-use\.txt/.test(readme);
      return out;
    });
    await byText(page, "#tabs button", "make");
    await shot(page, "arrow-nocks", "Arrow nocks: the owner's design, tilted 45° to print", {});
    if (!nk.ok || nk.open || !nk.zip || nk.parts !== 1) findings.push({ where: "arrow nocks", what: JSON.stringify(nk) });   // the owner's design makes one by default
    notes.push(`arrow nocks: ${nk.parts} nocks of ${nk.grains} grains, every check passing ${nk.ok}; the export has how to print and use them: ${nk.zip}`);
  }
  if (!ONLY || ONLY.includes("sign")) {
    const sg = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "sign"; sel.dispatchEvent(new Event("change")); await settle();
      const out = {};
      for (const [style, extra] of [
        ["channel", {}],
        ["solid", { text:"42", depth:12, mount:"keyhole" }],
        ["sidelit", { text:"42", mount:"keyhole", holes:true }],
        ["trimless", { text:"42", mount:"keyhole", holes:true }],
        ["double", { text:"42", layerT:2.4, layerInset:1.2, mount:"none" }],
        ["neon", { text:"PLAY", letterH:50, depth:10, backing:"outline" }],
        ["printedback", { text:"42", mount:"keyhole", holes:true, wallSlot:1, backSlot:3 }],
        ["full3d", { text:"42", mount:"keyhole", holes:true, backSlot:3 }],
        ["hollowback", { text:"42", mount:"none", holes:false }],
        ["thinedge", { text:"42", mount:"screw", holes:false, wallSlot:1, back:3 }]
      ]){
        Object.assign(MF.state.base.sign, { style, text:"BAR", letterH:100, depth:25, backing:"none", mount:"keyhole" }, extra); MF.render(); MF.rebuild(false); await settle();
        await MF.printNow(); for (let i = 0; i < 300 && !MF.print; i++) await sleep(30);
        out[style] = { parts:MF.parts.map(p => p.name), open:MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), support:MF.print ? MF.print.overhang.area : -1, strip:MF.sign.strip };
      }
      return out;
    });
    await shot(page, "sign neon", "Sign: neon style with real fonts", await modelInfo(page, "sign"));
    for (const [k, v] of Object.entries(sg)) if (v.open || v.support > 1 || !v.parts.length) findings.push({ where: "sign " + k, what: JSON.stringify(v) });
    notes.push(`signs with real fonts: ${Object.entries(sg).map(([k, v]) => `${k} ${v.parts.join(" + ")}, support ${v.support.toFixed(0)} mm²${v.strip ? `, strip ${(v.strip/10).toFixed(0)} cm` : ""}`).join("; ")}`);
  }
  if ((!ONLY || ONLY.includes("relief")) && fs.existsSync(path.join(NM, "../models/depth-anything-v2-small-int8.onnx"))) {
    const rl = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 3000; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "relief"; sel.dispatchEvent(new Event("change")); await settle();
      MF.state.base.relief.source = "ai"; MF.render(); await sleep(200);
      const b = [...document.querySelectorAll("#panel button")].find(x => /Work out the depth/.test(x.textContent)); if (!b) return { error:"no button" };
      const t0 = performance.now(); b.click(); await sleep(500);
      const pic = () => MF.state.items[MF.state.active] || MF.state.items[0];
      for (let i = 0; i < 1500 && (MF.busy || !pic().depthMap); i++) await sleep(100);
      await settle();
      return { ms:performance.now() - t0, depth:!!pic().depthMap, ai:MF.relief && MF.relief.usingAI, open:MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), parts:MF.parts.length };
    });
    await shot(page, "relief ai", "3D relief from a photo: the real AI depth", await modelInfo(page, "relief"));
    if (!rl.depth || !rl.ai || rl.open || !rl.parts) findings.push({ where: "relief", what: JSON.stringify(rl) });
    notes.push(`relief from a photo: the depth model downloaded, checked and run in ${Math.round(rl.ms || 0)} ms; the relief rises with it${rl.open ? `, ${rl.open} open edges` : ", closed"}`);
  }
  // ---------- a project box bigger than the bed, made in parts that screw together (Session 40) ----------
  if (!ONLY || ONLY.includes("split") || ONLY.includes("enclosure")) {
    const keepPrinter = await page.evaluate(() => JSON.stringify([window.MakerForge.state.printer, window.MakerForge.state.base.enclosure]));
    const sp = await page.evaluate(async () => {
      const MF = window.MakerForge, C = MF.core, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "enclosure"; sel.dispatchEvent(new Event("change")); await settle();
      Object.assign(MF.state.printer, { model:"Bambu X2D", bed:[256, 256, 260] });
      const op = (k, f, o) => Object.assign(MF.newOpening(k, f), o);
      MF.state.base.enclosure = Object.assign(JSON.parse(JSON.stringify(MF.defaults.enclosure)), { w:300, d:160, h:110, split:"bed", cut:[op("lcd1602", "front", { u:-70, v:70 }), op("pot", "front", { u:40, v:60, label:"SET" }), op("banana", "front", { u:90, v:30 }),
        op("iec", "back", { u:90, v:70 }), op("fan", "back", { u:-50, v:45, size:60 }), op("vent", "left", { u:0, v:60, w:70, h:30 }), op("vent", "right", { u:0, v:60, w:70, h:30 }),
        op("vent", "top", { u:-90, v:0, w:60, h:40 }), op("round", "bottom", { u:80, v:0, dia:8 })] });
      const t0 = performance.now(); MF.rebuild(false); await settle(); const ms = performance.now() - t0;
      const S = MF.enclosure.split, out = { ms, n:S && S.n, plates:S ? S.plates.length : 0, open:MF.parts.reduce((a, p) => a + C.checkMesh(p.solid).open, 0), warn:MF.enclosure.warn.map(w => w.t),
        fits:MF.checks.list.some(r => r.t === "Fits the bed" && /plates/.test(r.s)) };
      // the download: a pair of 3mf files per plate, each within the bed when read back, an STL per part, how it goes together
      const zip = await MF.paint.buildZip(MF.exportParts(), "big box"), names = Object.keys(zip.files);
      out.files = names.filter(f => /^plates\/|^how-it/.test(f)).length; out.sizes = [];
      for (let i = 1; i <= out.plates; i++) for (const kind of ["prusa-orca", "bambu"]){
        const f = zip.file(`plates/plate-${i}-${kind}.3mf`); if (!f){ out.sizes.push("missing"); continue; }
        const inner = await JSZip.loadAsync(await f.async("uint8array")), model = await inner.file("3D/3dmodel.model").async("string");
        const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], re = /<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"/g; let m;
        while ((m = re.exec(model))) for (let k = 0; k < 3; k++){ const v = +m[k + 1]; mn[k] = Math.min(mn[k], v); mx[k] = Math.max(mx[k], v); }
        out.sizes.push(mx.map((v, k) => +(v - mn[k]).toFixed(1)));
      }
      out.stls = names.filter(f => /^plates\/stl\/.*\.stl$/.test(f)).length;
      out.howto = zip.file("how-it-goes-together.txt") ? await zip.file("how-it-goes-together.txt").async("string") : "";
      out.readme = /prints on \d+ plates/.test(await zip.file("README.txt").async("string"));
      return out;
    });
    await byText(page, "#tabs button", "make");
    await page.evaluate(() => { const b = document.querySelector('#secrail button[data-title="Split into parts"]'); if (b) b.click(); }); await settle(page);
    await shot(page, "split-assembled", `A 300 mm project box on a 256 mm bed, made in ${sp.n} parts that screw together`, await modelInfo(page, "split box"));
    await page.click("#vLayout"); await settle(page);
    await shot(page, "split-laid-out", `The same box laid out as it prints: ${sp.plates} plates`, {});
    await page.click("#vLayout"); await settle(page);
    await page.evaluate(p => { const [pr, en] = JSON.parse(p), MF = window.MakerForge; Object.assign(MF.state.printer, pr); MF.state.base.enclosure = en; MF.rebuild(false); }, keepPrinter); await settle(page);
    const sizeOk = sp.sizes.length === 2 * sp.plates && sp.sizes.every(z => Array.isArray(z) && z[0] <= 256 && z[1] <= 256 && z[2] <= 260);
    if (sp.n !== 2 || sp.open || sp.warn.length || !sp.fits || !sizeOk || sp.stls < 4 || !/heat inserts/.test(sp.howto) || !sp.readme) findings.push({ where: "split box", what: JSON.stringify(sp) });
    notes.push(`a 300 mm box in parts: ${sp.n} parts on ${sp.plates} plates, built in ${Math.round(sp.ms)} ms; each plate's 3mf read back at ${sp.sizes.filter((_, i) => i % 2 === 0).map(z => Array.isArray(z) ? z.join(" × ") : z).join(", ")} mm; ${sp.stls} STL files and how-it-goes-together.txt in the download`);
  }
  // ---------- the colour painter with a real mouse, and a painted 3mf opened again (Session 13) ----------
  {
    const s = await page.evaluate(async () => {
      const MF = window.MakerForge, sleep = ms => new Promise(q => setTimeout(q, ms));
      const settle = async () => { const r0 = MF.rev; for (let i = 0; i < 40 && MF.rev === r0 && !MF.busy; i++) await sleep(30); for (let i = 0; i < 1200; i++){ if (!MF.busy){ await sleep(60); if (!MF.busy) break; } await sleep(25); } };
      const sel = document.querySelector("#objectSel"); sel.value = "turned"; sel.dispatchEvent(new Event("change")); await settle();
      MF.state.paint.ops = [{ k:"height", slots:[0, 1], cuts:[45] }]; MF.paint.repaint(); await settle();
      [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); await sleep(100);
      [...document.querySelectorAll("#secrail button")].find(b => b.dataset.title === "Brush and fill").click(); await sleep(100);
      MF.paint.ui.tool = "brush"; MF.paint.ui.slot = Math.min(2, MF.state.slots.length - 1); MF.paint.ui.r = 5;
      const r = document.querySelector("#view canvas").getBoundingClientRect();
      return { x: r.left + r.width/2, y: r.top + r.height/2, ops: MF.state.paint.ops.length };
    });
    await page.mouse.move(s.x - 30, s.y); await page.mouse.down();
    for (let i = 0; i <= 12; i++) await page.mouse.move(s.x - 30 + i*5, s.y + Math.sin(i/2)*6);
    await page.mouse.up(); await settle(page);
    const brushed = await page.evaluate(() => { const o = window.MakerForge.state.paint.ops; return { n:o.length, k:o[o.length - 1].k, pts:(o[o.length - 1].pts || []).length }; });
    await shot(page, "paint-brush", "Paint tab: height bands and a brush stroke made with the mouse");
    if (!(brushed.n === s.ops + 1 && brushed.k === "brush" && brushed.pts >= 3)) findings.push({ where:"paint brush", what:`dragging on the model left ${JSON.stringify(brushed)}` });
    // Session 18: the brush preview under the pointer, then a box and a lasso drawn with the mouse
    await page.mouse.move(s.x + 5, s.y - 20); await page.waitForTimeout(150); await page.mouse.move(s.x + 6, s.y - 22); await page.waitForTimeout(150);
    const pv = await page.evaluate(() => window.MakerForge.paint.previewCount);
    await shot(page, "paint-brush-preview", "Paint tab: the brush preview lights up what the brush will paint");
    if (!(pv > 0)) findings.push({ where:"brush preview", what:`hovering with the brush lit up ${pv} triangles` });
    const area = async (shape, pts) => {
      await page.evaluate(sh => { const MF = window.MakerForge; MF.paint.ui.tool = "area"; MF.paint.ui.area = sh; MF.paint.ui.slot = 3; MF.render(); }, shape);
      const n0 = await page.evaluate(() => window.MakerForge.state.paint.ops.length);
      await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down();
      for (const q of pts.slice(1)) await page.mouse.move(q[0], q[1], { steps: 4 });
      await page.mouse.up(); await settle(page);
      return page.evaluate(n0 => { const MF = window.MakerForge, o = MF.state.paint.ops; let c = 0; MF.parts.forEach(p => p.paint && p.paint.forEach(v => { if (v === 3) c++; }));
        return { added: o.length - n0, k: o.length ? o[o.length - 1].k : "", points: o.length ? (o[o.length - 1].poly || []).length : 0, painted: c }; }, n0);
    };
    const bx = await area("box", [[s.x - 60, s.y - 60], [s.x + 60, s.y + 40]]);
    await shot(page, "paint-box", "Paint tab: a box drawn over the model paints the side you see");
    const lz = await area("lasso", [[s.x - 40, s.y + 60], [s.x + 40, s.y + 70], [s.x + 50, s.y + 120], [s.x, s.y + 140], [s.x - 50, s.y + 110]]);
    if (!(bx.added === 1 && bx.k === "area" && bx.points === 4 && bx.painted > 0)) findings.push({ where:"box select", what:JSON.stringify(bx) });
    if (!(lz.added === 1 && lz.k === "area" && lz.points >= 5 && lz.painted > bx.painted)) findings.push({ where:"lasso select", what:JSON.stringify(lz) });
    notes.push(`painter tools: the brush preview lit ${pv} triangles; a box painted ${bx.painted} triangles, then a lasso of ${lz.points} points took it to ${lz.painted}`);
    await page.evaluate(() => { const MF = window.MakerForge; MF.paint.ui.tool = "brush"; MF.render(); });
    const exp = await page.evaluate(async () => {
      const MF = window.MakerForge, parts = MF.exportParts(), zip = await MF.paint.buildZip(parts, "vase"), u8 = await zip.file("model-bambu.3mf").async("uint8array");
      // the filament each triangle in the file prints in: its paint, or its part's own filament (a brim too)
      const c = {}; parts.forEach(p => { const n = p.idx.length / 3; for (let t = 0; t < n; t++){ const v = p.paint && p.paint[t] !== 255 ? p.paint[t] : p.slot; c[v] = (c[v] || 0) + 1; } });
      let b = ""; for (let i = 0; i < u8.length; i += 0x8000) b += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      return { b64: btoa(b), counts: JSON.stringify(c), parts: parts.map(p => `${p.name} ${p.slot} ${p.idx.length / 3}`).join(", ") };
    });
    const f3 = path.join(OUT, "painted.3mf"); fs.writeFileSync(f3, Buffer.from(exp.b64, "base64"));
    await page.evaluate(() => { const sel = document.querySelector("#objectSel"); sel.value = "stl"; });
    await page.setInputFiles("#stlInput", f3);
    await page.waitForFunction(() => /^painted\.3mf/.test((window.MakerForge.state.base.stl || {}).name || ""), null, { timeout: 180000 }).catch(() => {});
    await settle(page);
    // the opened file only: a picture still on the project is laid on the new model as a fresh decal
    const back = await page.evaluate(() => { const MF = window.MakerForge, c = {};
      MF.parts.filter(p => "importPaint" in p).forEach(p => { const n = p.solid.idx.length / 3; for (let t = 0; t < n; t++){ const v = p.paint && p.paint[t] !== 255 ? p.paint[t] : p.slot; c[v] = (c[v] || 0) + 1; } });
      return { type:MF.state.base.type, counts:JSON.stringify(c), parts:MF.parts.map(p => `${p.name} ${p.slot} ${p.solid.idx.length / 3}`).join(", ") }; });
    fs.unlinkSync(f3);
    if (back.type !== "stl" || back.counts !== exp.counts) findings.push({ where:"painted 3mf", what:`exported ${exp.counts} (${exp.parts}), read back ${back.counts} (${back.type}: ${back.parts})` });
    await shot(page, "paint-reimported", "A painted Bambu 3mf opened again: the paint is kept");
    notes.push(`painter: a mouse stroke of ${brushed.pts} points; a painted 3mf read back ${back.counts === exp.counts ? "with every triangle's colour" : "DIFFERENT"}`);
  }
  // ---------- colour from a photo: a plain figure, then a photo of its front and one of its back (Session 16) ----------
  {
    require(path.join(__dirname, "src", "core.js"));
    const PC = globalThis.PRCore, F = require("./tools-photo-figure.js")(PC);
    const fig = F.figure(), topo = PC.meshTopology(fig.solid), cls = F.truth(topo, fig.partOf), W = 600, H = 800;
    const photo = (cam, fit, seed, name) => { const r = F.render(fig.solid, topo, cls, cam, fit, W, H, seed), f = path.join(OUT, name); fs.writeFileSync(f, encodePNG(W, H, r.rgba)); return f; };
    const fFront = photo("front", { a: 6.3 / H, tx: 310 / H, ty: 760 / H, rot: 0.04, mirror: false }, 1, "photo-front.png");
    const fBack = photo("back", { a: 5.8 / H, tx: 290 / H, ty: 745 / H, rot: -0.03, mirror: false }, 2, "photo-back.png");
    const raw = fig.raw, lines = [];
    for (let i = 0; i < raw.pos.length; i += 3) lines.push(`v ${raw.pos[i]} ${-raw.pos[i + 2]} ${raw.pos[i + 1]}`);     // Z up, as printers have it
    for (let i = 0; i < raw.idx.length; i += 3) lines.push(`f ${raw.idx[i] + 1} ${raw.idx[i + 1] + 1} ${raw.idx[i + 2] + 1}`);
    const fObj = path.join(OUT, "footballer.obj"); fs.writeFileSync(fObj, lines.join("\n"));
    // the badge from the Art tab would be laid on the figure as a decal: leave it out of this one
    await page.evaluate(() => { const MF = window.MakerForge; MF.state.items.length = 0; MF.state.active = -1; MF.state.printer.colors = 6; const sel = document.querySelector("#objectSel"); sel.value = "stl"; });
    await page.setInputFiles("#stlInput", fObj);
    await page.waitForFunction(() => /^footballer\.obj/.test((window.MakerForge.state.base.stl || {}).name || ""), null, { timeout: 180000 }).catch(() => {});
    await settle(page);
    await page.evaluate(async () => {
      [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); await new Promise(r => setTimeout(r, 100));
      const b = [...document.querySelectorAll("#secrail button")].find(b => b.dataset.title === "Auto colour"); if (b) b.click();
    });
    // Session 30: the helper thread colours it, whatever its size (below, the page does it again from nothing)
    await page.evaluate(() => { window.MakerForge.paint.photo.helperMin = 0; });
    const t0 = Date.now();
    await page.setInputFiles("#photoInput", [fFront, fBack]);
    await page.waitForFunction(() => { const MF = window.MakerForge, o = MF.paint.photo.op; return o && o.views.length === 2 && MF.paint.photo.info(o) && !MF.busy; }, null, { timeout: 240000 }).catch(() => {});
    await settle(page);
    const ms = Date.now() - t0;
    const same = await page.evaluate(async () => {
      const MF = window.MakerForge, o = MF.paint.photo.op, runs = MF.paint.photo.helperRuns, a = { pal: JSON.stringify(o.pal), paint: Array.from(MF.parts[0].paint || []) };
      MF.paint.photo.helperMin = 1e12; MF.paint.photo.forget(); MF.paint.photo.colours(o); MF.paint.repaint(); await new Promise(r => setTimeout(r, 300));
      const b = { pal: JSON.stringify(o.pal), paint: Array.from(MF.parts[0].paint || []) };
      MF.paint.photo.helperMin = 40000;
      return { runs, pal: a.pal === b.pal, paint: a.paint.length > 0 && a.paint.length === b.paint.length && a.paint.every((v, i) => v === b.paint[i]) };
    });
    if (!(same.runs >= 2) || !same.pal || !same.paint) findings.push({ where: "paint from a photo", what: `the helper thread's colours differ from the page's: ${JSON.stringify(same)}` });
    notes.push(`colour from a photo on the helper thread (${same.runs} jobs): the same colours and paint as the page works out, ${same.pal && same.paint ? "yes" : "NO"}`);
    const r = await page.evaluate(() => {
      const MF = window.MakerForge, o = MF.paint.photo.op, p = MF.parts[0], cv = document.querySelector("canvas.photoPrev");
      let yellow = 0; if (cv){ const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 214 && d[i + 2] === 0) yellow++; }
      const b = cv && cv.getBoundingClientRect();
      return { views: o ? o.views.map(v => ({ yaw: v.cam.yaw, match: v.match })) : [], colours: o ? o.pal.length : 0, slots: MF.state.slots.map(s => s.name).join(", "),
        painted: p && p.paint ? p.paint.filter(s => s !== 255).length / p.paint.length : 0, yellow, box: b && { x: b.left + b.width / 2, y: b.top + b.height / 2, h: b.height }, tx: o && o.views[MF.paint.ui.photo].fit.tx };
    });
    await page.evaluate(() => document.querySelector("canvas.photoPrev") && document.querySelector("canvas.photoPrev").scrollIntoView({ block: "center" }));
    await shot(page, "paint-photo", "Paint tab: a plain figure coloured from a photo of its front and one of its back", await modelInfo(page, "paint from a photo"));
    const ok = r.views.length === 2 && r.views.every(v => v.match > 0.8) && Math.abs(r.views[0].yaw) <= 10 && Math.abs(Math.abs(r.views[1].yaw) - 180) <= 10 && r.colours === 6 && r.painted > 0.999 && r.yellow > 200;
    if (!ok) findings.push({ where: "paint from a photo", what: `after two photos: ${JSON.stringify(r)}` });
    // drag the photo with the mouse, then look at the colours it reads
    let dragged = null;
    if (r.box){
      const b = await page.evaluate(() => { const b = document.querySelector("canvas.photoPrev").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, h: b.height }; });
      const tx0 = await page.evaluate(() => { const MF = window.MakerForge, o = MF.paint.photo.op; return o.views[MF.paint.ui.photo].fit.tx; });
      await page.mouse.move(b.x, b.y); await page.mouse.down(); for (let i = 1; i <= 6; i++) await page.mouse.move(b.x + i * 5, b.y); await page.mouse.up();
      const tx1 = await page.evaluate(() => { const MF = window.MakerForge, o = MF.paint.photo.op; return o.views[MF.paint.ui.photo].fit.tx; });
      dragged = (tx1 - tx0) * b.h;
      if (Math.abs(dragged - 30) > 3) findings.push({ where: "paint from a photo", what: `dragging the preview 30 px moved the photo ${dragged.toFixed(1)} px` });
      await page.evaluate(tx => { const MF = window.MakerForge, o = MF.paint.photo.op; o.views[MF.paint.ui.photo].fit.tx = tx; }, tx0);
      await page.evaluate(() => { const b = [...document.querySelectorAll("#panel .seg.show button")].find(b => b.dataset.k === "colours"); if (b) b.click(); });
      await settle(page);
      await shot(page, "paint-photo-colours", "Paint tab: the colours read from the photo, each in the filament it prints in");
      await page.evaluate(() => { const b = [...document.querySelectorAll("#panel .seg.show button")].find(b => b.dataset.k === "photo"); if (b) b.click(); });
    }
    [fFront, fBack, fObj].forEach(f => fs.unlinkSync(f));
    notes.push(`colour from a photo: ${r.views.map(v => `${v.yaw}° (outline ${Math.round(v.match * 100)}%)`).join(" and ")}, ${r.colours} colours (${r.slots}), ${(r.painted * 100).toFixed(1)}% painted, ${ms} ms; a 30 px drag moved it ${dragged == null ? "–" : dragged.toFixed(1)} px`);

    // ---------- Session 18: patterns for telling filaments apart, and one layer's colours ----------
    {
      const grab = () => page.screenshot({ clip: { x: 420, y: 150, width: 740, height: 680 } });
      const plainShot = decodePNG(await grab());
      await page.evaluate(() => { const MF = window.MakerForge; MF.paint.prefs.patterns = true; MF.paint.applyPrefs(); MF.render(); });
      await page.waitForTimeout(400);
      const patShot = decodePNG(await grab());
      let diff = 0; for (let i = 0; i < plainShot.data.length; i += 4) if (Math.abs(plainShot.data[i] - patShot.data[i]) + Math.abs(plainShot.data[i + 1] - patShot.data[i + 1]) > 60) diff++;
      await shot(page, "paint-patterns", "Easy reading: a pattern on each filament, to tell them apart without colour");
      if (diff < 2000) findings.push({ where: "filament patterns", what: `switching patterns on changed only ${diff} pixels of the view` });
      await page.evaluate(() => { const MF = window.MakerForge; MF.paint.prefs.patterns = false; MF.paint.applyPrefs(); MF.render(); });
      await page.evaluate(() => { const b = [...document.querySelectorAll("#secrail button")].find(b => b.dataset.title === "Layers and colour changes"); if (b) b.click(); });
      await page.waitForTimeout(200);
      const lay = await page.evaluate(() => { const MF = window.MakerForge, L = MF.checks.layers; MF.paint.showLayerCut(true, 60); return L ? { changes: L.changes, busiest: L.busiest, text: (document.querySelector("#layerSum") || {}).textContent || "" } : null; });
      await settle(page);
      await shot(page, "paint-layers", "Paint tab: colour changes counted layer by layer, the model cut at 60 mm");
      await page.evaluate(() => window.MakerForge.paint.showLayerCut(false));
      if (!lay || !(lay.changes > 0) || !/colour change/.test(lay.text)) findings.push({ where: "layers page", what: JSON.stringify(lay) });
      notes.push(`filament patterns changed ${diff} pixels of the view; the footballer needs about ${lay && lay.changes} colour changes (busiest layer: ${lay && lay.busiest} filaments)`);
    }

    // ---------- the AI figure finder (Session 17): a photo in front of a bookshelf ----------
    const fShelf = path.join(OUT, "photo-shelf.png");
    fs.writeFileSync(fShelf, encodePNG(W, H, F.onShelfBackground(F.render(fig.solid, topo, cls, "front", { a: 6.3 / H, tx: 310 / H, ty: 760 / H, rot: 0.04, mirror: false }, W, H, 1), W, H, 11).rgba));
    await page.evaluate(() => { const MF = window.MakerForge; MF.state.paint.ops.length = 0; MF.paint.repaint(); });
    await page.setInputFiles("#photoInput", fShelf);
    await page.waitForFunction(() => { const o = window.MakerForge.paint.photo.op; return o && o.views.length === 1 && window.MakerForge.paint.photo.info(o); }, null, { timeout: 240000 }).catch(() => {});
    await settle(page);
    const aiClick = () => page.evaluate(() => { const b = [...document.querySelectorAll("#panel button")].find(b => /Find the figure with AI/.test(b.textContent)); if (b) b.click(); return !!b; });
    const aiIdle = () => page.waitForFunction(() => !/Downloading|Starting|Finding|Lining|Colouring/.test(document.querySelector("#statusLine").textContent), null, { timeout: 240000 }).catch(() => {});
    // a model file that is not the right one is refused before it runs (from the CDN, or from models/ under CSP=site)
    const bad = r2 => r2.fulfill({ status: 200, contentType: "application/octet-stream", headers: { "access-control-allow-origin": "*" }, body: Buffer.from("not the model") });
    await page.route(/(gh\/Retr0Plus95\/Maker-Forge@[^/]+|127\.0\.0\.1:\d+)\/models\/u2netp\.onnx/, bad);
    const clicked = await aiClick(); await page.waitForTimeout(500); await aiIdle();
    const refused = await page.evaluate(() => ({ ai: !!window.MakerForge.paint.photo.op.views[0].ai, notice: document.querySelector("#notice").textContent }));
    await page.unroute(/(gh\/Retr0Plus95\/Maker-Forge@[^/]+|127\.0\.0\.1:\d+)\/models\/u2netp\.onnx/, bad);
    if (!clicked || refused.ai || !/was not the one it should be/.test(refused.notice)) findings.push({ where: "AI figure finder", what: `a wrong model file was not refused: ${JSON.stringify(refused)}` });
    // the real one: downloaded, checked, run in the browser
    const t1 = Date.now(); await aiClick(); await page.waitForTimeout(500);
    await page.waitForFunction(() => { const MF = window.MakerForge, v = MF.paint.photo.op.views[0]; return v.ai && MF.paint.photo.info(MF.paint.photo.op); }, null, { timeout: 240000 }).catch(() => {});
    await aiIdle(); await settle(page); const aiMs = Date.now() - t1;
    const ai = await page.evaluate(() => { const MF = window.MakerForge, v = MF.paint.photo.op.views[0], p = MF.parts[0];
      return { ai: !!(v.ai && MF.paint.photo.ai.mapOf(v.ai)), match: v.match, yaw: v.cam.yaw, a: v.fit && v.fit.a, painted: p.paint ? p.paint.filter(s => s !== 255).length / p.paint.length : 0,
        ready: !!MF.paint.photo.ai.state.session, text: document.querySelector("#panel").textContent.includes("AI figure finder found the figure") }; });
    const sizeOff = ai.a ? Math.abs(ai.a / (6.3 / H) - 1) : 9;
    await page.evaluate(() => document.querySelector("canvas.photoPrev") && document.querySelector("canvas.photoPrev").scrollIntoView({ block: "center" }));
    await shot(page, "paint-photo-ai", "Paint tab: a photo in front of a bookshelf, the figure found by the AI figure finder");
    if (!(ai.ai && ai.ready && ai.text && ai.match > 0.75 && Math.abs(ai.yaw) <= 10 && sizeOff < 0.03 && ai.painted > 0.999)) findings.push({ where: "AI figure finder", what: JSON.stringify(ai) });

    // ---------- Session 20: the figure fixed by hand, with a real mouse ----------
    let fixR = null;
    {
      // back to the photo card (the layers page is showing), then the Take away brush
      await page.evaluate(() => { const b = [...document.querySelectorAll("#secrail button")].find(b => b.dataset.title === "Auto colour"); if (b) b.click(); });
      await page.waitForTimeout(300);
      await page.evaluate(() => { const b = [...document.querySelectorAll("#panel .seg.tool button")].find(b => /Take away/.test(b.textContent)); if (b) b.click(); });
      await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector("canvas.photoPrev") && document.querySelector("canvas.photoPrev").scrollIntoView({ block: "center" }));
      const b = await page.evaluate(() => { const c = document.querySelector("canvas.photoPrev"), r = c.getBoundingClientRect(), k = Math.min(r.width / c.width, r.height / c.height);
        return { x: r.left + (r.width - c.width * k) / 2, y: r.top + (r.height - c.height * k) / 2, w: c.width * k, h: c.height * k, fixing: c.classList.contains("fixing") }; });
      // across the top of the bookshelf, well above the figure's head
      const before = await page.evaluate(() => { const MF = window.MakerForge, v = MF.paint.photo.op.views[0], m = MF.paint.photo.figure(v, 600, 800); let n = 0; for (let y = 0; y < 60; y++) for (let x = 0; x < 600; x++) n += m[y * 600 + x]; return n; });
      await page.mouse.move(b.x + 0.1 * b.w, b.y + 0.04 * b.h); await page.mouse.down();
      for (let i = 1; i <= 16; i++) await page.mouse.move(b.x + (0.1 + i * 0.05) * b.w, b.y + 0.04 * b.h);
      await page.mouse.up(); await page.waitForTimeout(1200); await settle(page);
      fixR = await page.evaluate(() => { const MF = window.MakerForge, v = MF.paint.photo.op.views[0], m = MF.paint.photo.figure(v, 600, 800); let n = 0; for (let y = 0; y < 60; y++) for (let x = 0; x < 600; x++) n += m[y * 600 + x];
        const f = v.fix || []; return { strokes: f.length, points: f[0] ? f[0].p.length / 2 : 0, add: f[0] && f[0].add, x0: f[0] && f[0].p[0], y0: f[0] && f[0].p[1], after: n, show: MF.paint.ui.photoShow,
          note: /fix by hand/.test(document.querySelector("#panel").textContent) }; });
      fixR.before = before; fixR.fixing = b.fixing;
      await shot(page, "paint-photo-fix", "Paint tab: Take away, one stroke painted with the mouse across the bookshelf (the darkened part is background)");
      if (!(b.fixing && fixR.strokes === 1 && fixR.points >= 8 && fixR.add === false && Math.abs(fixR.x0 - 0.1) < 0.02 && Math.abs(fixR.y0 - 0.04) < 0.02 && fixR.show === "figure" && fixR.note && fixR.after <= fixR.before))
        findings.push({ where: "figure fixed by hand", what: JSON.stringify(fixR) });
      await page.evaluate(() => { const b = [...document.querySelectorAll("#panel button")].find(b => /Clear my fixes/.test(b.textContent)); if (b) b.click(); });
      await page.waitForTimeout(900); await settle(page);
      await page.evaluate(() => { const b = [...document.querySelectorAll("#panel .seg.tool button")].find(b => /Move the photo/.test(b.textContent)); if (b) b.click(); });
      notes.push(`figure fixed by hand: a mouse stroke of ${fixR.points} points started at (${(fixR.x0 || 0).toFixed(3)}, ${(fixR.y0 || 0).toFixed(3)}) of the photo (0.1, 0.04 aimed at)`);
    }

    // ---------- Session 20: the AI cut-out on the Art tab, run in the browser ----------
    {
      await page.evaluate(() => { const sel = document.querySelector("#objectSel"); sel.value = "board"; sel.dispatchEvent(new Event("change")); });
      await settle(page);
      await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "art").click(); });
      await page.waitForTimeout(200);
      await page.setInputFiles("#fileInput", fShelf);
      await page.waitForFunction(() => window.MakerForge.state.items.some(d => d.name === "photo-shelf" && d.src), null, { timeout: 60000 }).catch(() => {});
      await settle(page);
      const offered = await page.evaluate(() => { const b = [...document.querySelectorAll("#panel button")].find(b => /Cut out the subject with AI/.test(b.textContent)); if (b) b.click(); return !!b; });
      await page.waitForFunction(() => { const d = window.MakerForge.state.items.find(d => d.name === "photo-shelf"); return d && d.uncut; }, null, { timeout: 120000 }).catch(() => {});
      await settle(page);
      const cut = await page.evaluate(() => { const MF = window.MakerForge, d = MF.state.items.find(d => d.name === "photo-shelf"); if (!d) return null;
        const c = d.src, px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let clear = 0; for (let i = 3; i < px.length; i += 4) if (px[i] < 128) clear++;
        return { uncut: !!d.uncut, crop: d.crop, clear: clear / (px.length / 4), w: c.width, h: c.height, parts: MF.parts.length, back: [...document.querySelectorAll("#panel button")].some(b => /Put the background back/.test(b.textContent)) }; });
      await shot(page, "art-ai-cutout", "Art tab: the bookshelf photo cut out with AI, only the figure prints on the board");
      if (!(offered && cut && cut.uncut && cut.crop && cut.clear > 0.3 && cut.back)) findings.push({ where: "AI cut-out", what: JSON.stringify({ offered, cut }) });
      notes.push(`AI cut-out in the browser: ${cut ? `${Math.round(cut.clear * 100)}% of the picture made clear, ${cut.parts} parts on the board` : "did not run"}`);
    }
    fs.unlinkSync(fShelf);

    // ---------- Session 34: a logo's plain background taken away by its colour, and a picture wrapped round ----------
    // (a real canvas keeps its pixels premultiplied, the test page's does not: the soft edges are checked here too)
    {
      const P = require("./tools-cutout-pictures.js")(PC), logo = P.logoOnGreen(), fLogo = path.join(OUT, "logo-green.png");
      fs.writeFileSync(fLogo, encodePNG(logo.W, logo.H, logo.rgba));
      await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "art").click(); });
      await page.waitForTimeout(200);
      await page.setInputFiles("#fileInput", fLogo);
      await page.waitForFunction(() => window.MakerForge.state.items.some(d => d.name === "logo-green" && d.src), null, { timeout: 60000 }).catch(() => {});
      await settle(page);
      const offered = await page.evaluate(() => { const b = [...document.querySelectorAll("#panel button")].find(b => /Take the background away/.test(b.textContent)); if (b) b.click(); return !!b; });
      await page.waitForFunction(() => { const d = window.MakerForge.state.items.find(d => d.name === "logo-green"); return d && d.uncut; }, null, { timeout: 60000 }).catch(() => {});
      await settle(page);
      const got = await page.evaluate(() => { const MF = window.MakerForge, d = MF.state.items.find(d => d.name === "logo-green"); if (!d) return null;
        const c = d.src, px = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; const a = new Uint8Array(px.length / 4); let soft = 0, green = 0;
        for (let i = 0; i < a.length; i++) { a[i] = px[4 * i + 3]; if (a[i] > 0 && a[i] < 255) { soft++; if (a[i] > 40 && px[4 * i + 1] - px[4 * i] > 40) green++; } }
        return { by: d.cutBy && d.cutBy.by, holes: d.cutBy && d.cutBy.holes, alpha: Array.from(a), soft, green, closed: MF.parts.every(q => MF.core.checkMesh(q.solid).open === 0), parts: MF.parts.length }; });
      let s = null; if (got) { const rgba = new Uint8ClampedArray(logo.W * logo.H * 4); got.alpha.forEach((v, i) => { rgba[4 * i + 3] = v; }); s = P.score(logo, rgba); }
      await shot(page, "art-colour-cutout", "Art tab: a white logo on plain green, its background taken away by its colour (inside the S too)");
      if (!(offered && got && got.by === "colour" && got.holes && s.iou > 0.97 && s.edge < 0.05 && got.green === 0 && got.closed)) findings.push({ where: "colour cut-out", what: JSON.stringify({ offered, by: got && got.by, s, green: got && got.green }) });
      notes.push(`colour cut-out in the browser: ${s ? `${(s.iou * 100).toFixed(1)}% overlap with the true logo, edges ${(s.edge * 100).toFixed(1)}% off, ${got.soft} soft edge pixels, ${got.green} green` : "did not run"}`);
      fs.unlinkSync(fLogo);
      // the same logo wrapped round a cylinder: 40 mm wide, 40 mm round
      const wrap = await page.evaluate(async () => {
        const MF = window.MakerForge, sel = document.querySelector("#objectSel"); sel.value = "cylinder"; sel.dispatchEvent(new Event("change"));
        await new Promise(r => setTimeout(r, 1500));
        const d = MF.state.items.find(d => d.name === "logo-green"); if (!d) return null;
        MF.state.items.forEach(x => { if (x !== d) x.enabled = false; }); d.enabled = true; d.width = 40; d.solids = null; MF.rebuild(false);
        for (let i = 0; i < 200 && (!d.solids || MF.busy); i++) await new Promise(r => setTimeout(r, 50));
        const R = MF.state.base.cyl.dia / 2; let lo = 9, hi = -9;
        for (const q of d.solids || []) if (q) for (let i = 0; i < q.pos.length; i += 3) if (Math.hypot(q.pos[i], q.pos[i + 2]) > R + 0.3) { const a = Math.atan2(q.pos[i], q.pos[i + 2]); lo = Math.min(lo, a); hi = Math.max(hi, a); }
        return { round: (hi - lo) * R, width: d.width, aspect: d.aspect };
      });
      await settle(page);
      await shot(page, "art-wrapped", "a logo wrapped round the cylinder like a label");
      if (!(wrap && Math.abs(wrap.round - wrap.width) < 1)) findings.push({ where: "wrapped picture", what: JSON.stringify(wrap) });
      notes.push(`wrapped round the cylinder: ${wrap ? `${wrap.round.toFixed(2)} mm round for a ${wrap.width} mm picture` : "did not run"}`);
      // new text, with real letters, is trimmed to them: it prints as wide as its width says
      const txt = await page.evaluate(async () => {
        const MF = window.MakerForge, sel = document.querySelector("#objectSel"); sel.value = "board"; sel.dispatchEvent(new Event("change"));
        await new Promise(r => setTimeout(r, 1500));
        [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "art").click(); await new Promise(r => setTimeout(r, 200));
        [...document.querySelectorAll("#panel button")].find(b => b.textContent === "Add text").click();
        let d = null; for (let i = 0; i < 200 && !((d = MF.state.items.find(x => x.text && x.crop)) && d.solids); i++) await new Promise(r => setTimeout(r, 50));
        if (!d) return null;
        MF.state.items.forEach(x => { if (x !== d) x.enabled = false; }); d.solids = null; MF.rebuild(false);
        for (let i = 0; i < 200 && (!d.solids || MF.busy); i++) await new Promise(r => setTimeout(r, 50));
        let lo = Infinity, hi = -Infinity; for (const q of d.solids || []) if (q) for (let i = 0; i < q.pos.length; i += 3) { lo = Math.min(lo, q.pos[i]); hi = Math.max(hi, q.pos[i]); }
        return { width: d.width, printed: hi - lo };
      });
      await settle(page);
      if (!(txt && Math.abs(txt.printed - txt.width) < 0.6)) findings.push({ where: "text width", what: JSON.stringify(txt) });
      notes.push(`new text with real letters: ${txt ? `${txt.printed.toFixed(2)} mm printed for a width of ${txt.width}` : "did not run"}`);
    }

    // ---------- Session 22: speed: the helper thread, picking with boxes, drawing only on change ----------
    {
      await page.evaluate(() => { const s = document.querySelector("#objectSel"); s.value = "turned"; s.dispatchEvent(new Event("change")); });
      await settle(page);
      await page.waitForFunction(() => window.MakerForge.print, null, { timeout: 120000 }).catch(() => {});
      const sp = await page.evaluate(async () => {
        const MF = window.MakerForge, stock = THREE.Mesh.prototype.raycast, meshes = [];
        MF.scene.traverse(o => { if (o.isMesh && o.userData.part != null) meshes.push(o); });
        meshes.forEach(m => MF.bvhFor(m.geometry));
        for (let i = 0; i < 100 && !meshes.every(m => MF.bvhFor(m.geometry)); i++) await new Promise(r => setTimeout(r, 50));
        const ready = meshes.every(m => MF.bvhFor(m.geometry)), c = document.querySelector("#view canvas").getBoundingClientRect();
        const pts = Array.from({ length: 300 }, (_, i) => ({ clientX: c.left + c.width * (0.1 + 0.8 * ((i * 37) % 300) / 300), clientY: c.top + c.height * (0.1 + 0.8 * ((i * 151) % 300) / 300) }));
        const key = h => h ? `${h.part}:${h.face}:${h.world.toArray().map(v => v.toFixed(3))}` : "miss";
        let t0 = performance.now(); const a = pts.map(e => key(MF.paint.hit(e))); const tBox = (performance.now() - t0) / pts.length;
        const own = meshes.map(m => m.raycast); meshes.forEach(m => m.raycast = stock);
        t0 = performance.now(); const b = pts.map(e => key(MF.paint.hit(e))); const tPlain = (performance.now() - t0) / pts.length;
        meshes.forEach((m, i) => m.raycast = own[i]);
        // the helper's printability result against the same check on the page
        const P = MF.state.printer, it = MF.core.analyzePrintSteps(MF.printParts(), { nozzle: P.nozzle || 0.4, layer: P.layer || 0.2, angle: P.overhang || 45, bridge: P.bridge ?? 10, warpProne: false });
        let st; do { st = it.next(); } while (!st.done);
        const sig = x => x && JSON.stringify([x.overhang && x.overhang.area, x.thin && x.thin.length, x.contact && x.contact.area, x.flats && x.flats.length, x.floating]);
        const d0 = MF.draws; await new Promise(r => setTimeout(r, 2000)); const d1 = MF.draws;
        return { ready, same: a.filter((k, i) => k === b[i]).length, n: pts.length, hits: a.filter(k => k !== "miss").length, tBox, tPlain,
          printSame: sig(MF.print) === sig(st.value), helper: { ready: MF.helper.ready, failed: MF.helper.failed, done: MF.helper.done }, idleDraws: d1 - d0 };
      });
      // a drag on the view: it is drawn while it moves
      const vb = await page.evaluate(() => { const b = document.querySelector("#view canvas").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      const dd0 = await page.evaluate(() => window.MakerForge.draws);
      await page.mouse.move(vb.x, vb.y); await page.mouse.down(); for (let i = 1; i <= 8; i++) await page.mouse.move(vb.x + i * 12, vb.y); await page.mouse.up(); await page.waitForTimeout(300);
      const dragDraws = (await page.evaluate(() => window.MakerForge.draws)) - dd0;
      if (!(sp.ready && sp.same === sp.n && sp.hits > 20 && sp.printSame && sp.helper.ready && !sp.helper.failed && sp.helper.done > 0 && sp.idleDraws <= 1 && dragDraws >= 3))
        findings.push({ where: "speed", what: JSON.stringify(Object.assign(sp, { dragDraws })) });
      notes.push(`speed: the helper thread ran ${sp.helper.done} jobs; ${sp.same} of ${sp.n} picks on the painted vase the same as three.js (${sp.hits} hits), ${sp.tBox.toFixed(3)} ms a pick against ${sp.tPlain.toFixed(2)} ms; the printability check from the helper ${sp.printSame ? "matches" : "DIFFERS FROM"} the page's; ${sp.idleDraws} drawings in 2 s of nothing, ${dragDraws} during a drag`);
    }

    // ---------- Session 20: a model with its own colours (a GLB with a picture, as AI model makers give) ----------
    {
      const small = F.figure(2.5), stopo = PC.meshTopology(small.solid), scls = F.truth(stopo, small.partOf);
      const fGlb = path.join(OUT, "figure.glb"); fs.writeFileSync(fGlb, F.figureGLB(small.solid, scls, encodePNG));
      await page.evaluate(() => { const MF = window.MakerForge; MF.state.items.length = 0; MF.state.active = -1; MF.state.paint.ops.length = 0; MF.state.printer.colors = 6; const sel = document.querySelector("#objectSel"); sel.value = "stl"; });
      await page.setInputFiles("#stlInput", fGlb);
      await page.waitForFunction(() => { const MF = window.MakerForge; return /^figure\.glb/.test((MF.state.base.stl || {}).name || "") && MF.model.colour && MF.state.paint.ops.some(o => o.k === "model"); }, null, { timeout: 180000 }).catch(() => {});
      await settle(page);
      await page.evaluate(() => { [...document.querySelectorAll("#tabs button")].find(b => b.dataset.k === "paint").click(); });
      await page.waitForTimeout(300); await settle(page);
      const mc = await page.evaluate(() => { const MF = window.MakerForge, o = MF.state.paint.ops.find(o => o.k === "model"), p = MF.parts[0], c = MF.model.colour;
        const box = p && PRCore.solidBounds(p.solid);
        return { op: !!o, pal: o ? o.pal.map(q => PRCore.rgbToHex(...q.rgb)) : [], tex: c && c.tex ? c.tex.length : 0, painted: p && p.paint ? p.paint.filter(s => s !== 255).length / p.paint.length : 0,
          slots: MF.state.slots.map(s => s.name).join(", "), tall: box ? +(box.mx[1] - box.mn[1]).toFixed(1) : 0 }; });   // parts are Y up inside the app
      await shot(page, "paint-model-colours", "Paint tab: a GLB with a colour picture, as AI model makers give, opened in its own colours");
      const nearPal = Object.values(F.PAL).map(rgb => Math.min(...mc.pal.map(h => { const q = PC.hexToRgb(h); return Math.hypot(q[0] - rgb[0], q[1] - rgb[1], q[2] - rgb[2]); })));
      if (!(mc.op && mc.tex === 1 && mc.pal.length === 6 && nearPal.every(d => d < 12) && mc.painted > 0.999 && Math.abs(mc.tall - 102) < 1)) findings.push({ where: "model with its own colours", what: JSON.stringify(mc) });
      fs.unlinkSync(fGlb);
      notes.push(`a GLB with a colour picture opened in Chromium: ${mc.pal.length} colours (${mc.slots}), ${(mc.painted * 100).toFixed(1)}% painted, ${mc.tall} mm tall`);
      // Session 44: the model is kept in this browser (IndexedDB). The page is loaded again (the tab's own copy is gone),
      // and the project saved without the model (as the autosave and the recent list keep it) brings it back
      const before = await page.evaluate(() => ({ payload: window.MakerForge.projectPayload(false), name: window.MakerForge.state.base.stl.name, tris: window.MakerForge.parts[0].solid.idx.length / 3 }));
      await page.waitForTimeout(800);
      await page.reload(); await page.waitForFunction(() => window.MakerForge && window.MakerForge.rev > 0 && !window.MakerForge.busy, null, { timeout: 60000 });
      await page.setInputFiles("#projInput", { name: "saved-without-model.json", mimeType: "application/json", buffer: Buffer.from(before.payload) });
      await page.waitForFunction(n => { const MF = window.MakerForge; return MF.state.base.stl && MF.state.base.stl.name === n && MF.parts.length; }, before.name, { timeout: 60000 }).catch(() => {});
      await settle(page);
      const kept = await page.evaluate(() => { const MF = window.MakerForge; return { name: (MF.state.base.stl || {}).name, tris: MF.parts.length ? MF.parts[0].solid.idx.length / 3 : 0, colour: !!(MF.model && MF.model.colour),
        missing: /not saved with it/.test(document.querySelector("#panel") ? document.querySelector("#panel").textContent : "") }; });
      if (!(kept.name === before.name && kept.tris === before.tris && kept.colour && !kept.missing)) findings.push({ where: "model kept in the browser", what: JSON.stringify(kept) });
      notes.push(`model kept in this browser: after a reload, the project saved without it opened with ${kept.name === before.name && kept.tris === before.tris ? "the same model (" + kept.tris + " triangles)" : "NOT THE MODEL"}${kept.colour ? " and its colours" : ", NO COLOURS"}`);
    }
    notes.push(`AI figure finder: a wrong model file ${refused.ai ? "WAS NOT" : "was"} refused; the real one found the figure in ${aiMs} ms with the download (outline ${Math.round(ai.match * 100)}%, ${ai.yaw}° round, size off ${(sizeOff * 100).toFixed(1)}%)`);
  }
  if (siteServer) {
    const tt = await page.evaluate(() => window.MakerForge.trustedTypes).catch(e => ({ error: e.message }));
    if (!tt || !tt.on) errors.push(`Trusted Types were asked for but are not on: ${JSON.stringify(tt)}`);
    else if (tt.stripped.length) errors.push(`the HTML cleaner removed markup the app wrote: ${tt.stripped.join(", ")}`);
    else notes.push("Trusted Types on: every page, object and tool above ran under them, and the cleaner never had to change the app's own HTML");
    // and HTML that would be dangerous is cleaned, wherever it is written
    expectBlocked = true;   // what the page says it blocked, and the hostile picture that is not there, is what this step expects
    const hostile = await page.evaluate(() => {
      window.__hit = 0;
      const d = document.createElement("div"), out = {};
      d.innerHTML = `<b>kept</b><img src="x" onerror="window.__hit=1"><script>window.__hit=2<\/script><a href=" jAvA&#x09;script:window.__hit=3">a</a>` +
        `<iframe srcdoc="<script>parent.__hit=4<\/script>"></iframe><svg><animate attributeName="href" to="javascript:alert(1)"/><foreignObject><p>x</p></foreignObject></svg>` +
        `<form action="https://example.com"><button formaction="javascript:1">b</button></form><img src="data:image/png;base64,iVBORw0KGgo=">`;
      out.html = d.innerHTML;
      d.insertAdjacentHTML("beforeend", `<math><mi xlink:href="javascript:1">m</mi></math><object data="data:text/html,x"></object>`);
      out.more = d.innerHTML.slice(out.html.length);
      try { document.createElement("script").src = "https://example.com/x.js"; out.script = "allowed"; } catch (e) { out.script = "refused"; }
      try { new Worker("data:text/javascript,1"); out.worker = "allowed"; } catch (e) { out.worker = "refused"; }
      out.hit = window.__hit;
      return out;
    });
    await page.waitForTimeout(300); expectBlocked = false;
    const leaks = [/onerror/i, /<script/i, /javascript/i, /<iframe/i, /srcdoc/i, /<animate/i, /foreignObject/i, /<form/i, /formaction/i, /<math/i, /<object/i]
      .filter(re => re.test(hostile.html + hostile.more));
    if (leaks.length || !/<b>kept<\/b>/.test(hostile.html) || !/data:image\/png/.test(hostile.html) || hostile.script !== "refused" || hostile.worker !== "refused")
      errors.push(`the HTML cleaner let something through: ${leaks.join(" ")} ${JSON.stringify(hostile)}`);
    else notes.push(`Trusted Types: hostile HTML cleaned (${hostile.html.length + hostile.more.length} characters kept of it: the words and a picture), an outside script and a data: worker refused`);
  }
  await page.context().close();

  // ---------- phone ----------
  if (env.MOBILE) {
    const ph = await openPage({ width: 390, height: 844 }, "phone");
    for (const obj of (ONLY || ["nameplate", "tracer", "enclosure", "jigsaw", "lithophane"])) {
      await ph.evaluate(obj => { const s = document.querySelector("#objectSel"); s.value = obj; s.dispatchEvent(new Event("change")); }, obj);
      await settle(ph);
      const info = await modelInfo(ph, "phone " + obj);
      const file = `${String(++shotN).padStart(3, "0")}-phone-${obj}.png`;
      await ph.screenshot({ path: path.join(OUT, file), fullPage: true });
      const layout = await ph.evaluate(pageLayout); layout.forEach(t => findings.push({ where: "phone " + obj, what: t }));
      shots.push({ file, caption: `Phone: ${obj}`, layout, ...info });
    }
    // Session 21: what a phone needs: Start from as a drawer, the More menu, the views folded, the settings scrolling
    const ev = f => ph.evaluate(f);
    const layoutMode = await ev(() => document.documentElement.dataset.layout);
    await ph.click("#startBtn"); await ph.waitForTimeout(300);
    const drawer = await ev(() => { const b = document.querySelector("#starts").getBoundingClientRect(); return { open: document.querySelector(".app").classList.contains("starts-open"), left: Math.round(b.left), w: Math.round(b.width) }; });
    await shot(ph, "phone-drawer", "Phone: Start from opens over the page");
    await ph.click('#presetGallery button[data-k="Iron-on patch"]'); await settle(ph);
    const chosen = await ev(() => ({ open: document.querySelector(".app").classList.contains("starts-open"), type: MakerForge.state.base.type }));
    await ph.click("#moreBtn"); await ph.waitForTimeout(200);
    const more = await ev(() => { const m = document.querySelector("#barMore"), b = m.getBoundingClientRect(); return { shown: getComputedStyle(m).display !== "none", inside: b.left >= 0 && b.right <= innerWidth, labels: [...m.querySelectorAll(".lbl")].filter(l => l.offsetWidth).length }; });
    await shot(ph, "phone-more", "Phone: the More menu");
    await ph.click("#themeBtn"); await ph.waitForTimeout(200);
    const moreClosed = await ev(() => !document.querySelector(".appbar").classList.contains("more-open"));
    await ev(() => { const b = document.querySelector("#themeBtn"); b.click(); b.click(); });            // back to the theme it had
    const tools = await ev(() => { const t = document.querySelector(".viewtools"), b = t.getBoundingClientRect(); return { compact: t.classList.contains("compact"), h: Math.round(b.height), right: Math.round(b.right) }; });
    const sb = await ev(() => { const b = document.querySelector(".sheet").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    await ph.mouse.move(sb.x, sb.y); await ph.mouse.wheel(0, 700); await ph.waitForTimeout(300);
    const scrolled = await ev(() => document.querySelector(".sheet").scrollTop + document.querySelector("#panel").scrollTop);
    await ph.click("#sheetToggle"); await ph.waitForTimeout(400);
    const closedH = await ev(() => Math.round(document.querySelector(".stage").getBoundingClientRect().height));
    await ph.click("#secrail button >> nth=0"); await ph.waitForTimeout(400);
    const back = await ev(() => Math.round(document.querySelector(".sheet").getBoundingClientRect().height));
    const ok = layoutMode === "phone" && drawer.open && drawer.left === 0 && drawer.w === 390 && !chosen.open && chosen.type === "board" && more.shown && more.inside && more.labels === 6 && moreClosed &&
      tools.compact && tools.h < 60 && tools.right <= 390 && scrolled > 100 && closedH > 600 && back > 200;
    if (!ok) findings.push({ where: "phone", what: JSON.stringify({ layoutMode, drawer, chosen, more, moreClosed, tools, scrolled, closedH, back }) });
    notes.push(`phone: layout "${layoutMode}", Start from ${drawer.w} px wide, the More menu with ${more.labels} labels, the settings scrolled ${scrolled} px, ${closedH} px of model with the panel closed`);
    await ph.context().close();
    // a phone on its side and two tablets: side by side, everything on the screen
    for (const [w, h, what] of [[844, 390, "phone on its side"], [768, 1024, "tablet upright"], [1024, 768, "tablet on its side"]]) {
      const tp = await openPage({ width: w, height: h }, what);
      await settle(tp);
      const mode = await tp.evaluate(() => document.documentElement.dataset.layout);
      if (mode !== "narrow") findings.push({ where: what, what: `layout "${mode}", expected "narrow"` });
      await shot(tp, what, `${what} (${w} × ${h})`);
      await tp.context().close();
    }
  }
  if (siteServer) siteServer.close();
  await browser.close();

  // ---------- report ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // repeated findings (the same HUD overlap on every page) are grouped
  const grouped = new Map();
  findings.forEach(f => { const k = f.what.replace(/\d+(\.\d+)?/g, "#"); const g = grouped.get(k) || []; g.push(f.where); grouped.set(k, g); });
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ errors, findings, notes, shots, print: printRows }, null, 1));
  fs.writeFileSync(path.join(OUT, "report.html"), `<!doctype html><meta charset="utf-8"><title>Maker Forge browser check</title>
<style>body{font:14px system-ui;margin:16px;background:#f6f6f4;color:#222}h1{font-size:20px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:14px}
figure{margin:0;background:#fff;border:1px solid #ddd;border-radius:8px;padding:8px}img{width:100%;border-radius:4px}figcaption{font-size:12px;margin-top:6px}
.bad{color:#b00020}.warn{color:#8a5a00}ul{margin:4px 0 0 18px;padding:0}</style>
<h1>Maker Forge in Chromium</h1>
<p>${shots.length} screenshots · ${errors.length} page errors · ${grouped.size} layout findings</p>
${errors.length ? `<h2 class="bad">Page errors</h2><ul>${errors.map(e => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
${grouped.size ? `<h2 class="warn">Layout</h2><ul>${[...grouped].map(([w, g]) => `<li>${esc(w)} <small>(${g.length}×: ${esc(g.slice(0, 3).join("; "))}${g.length > 3 ? "…" : ""})</small></li>`).join("")}</ul>` : ""}
${printRows.length ? `<h2>Printability with real fonts</h2><ul>${printRows.map(r => `<li>${esc(r.k)}: support ${r.support} mm², ${r.thin} thin walls</li>`).join("")}</ul>` : ""}
<div class="g">${shots.map(s => `<figure><a href="${s.file}"><img loading="lazy" src="${s.file}"></a><figcaption><b>${esc(s.caption)}</b>
${s.checks ? `<ul>${s.checks.filter(c => !/^ok/.test(c)).map(c => `<li class="${c.split(":")[0]}">${esc(c)}</li>`).join("")}</ul>` : ""}
${s.layout.length ? `<ul>${s.layout.map(l => `<li class="warn">${esc(l)}</li>`).join("")}</ul>` : ""}</figcaption></figure>`).join("")}</div>`);

  console.log(`${shots.length} screenshots in ${path.relative(process.cwd(), OUT) || "."}/ (open report.html)`);
  notes.forEach(n => console.log("note: " + n));
  if (printRows.length) { console.log("\nprintability with real fonts:"); printRows.forEach(r => console.log(`  ${r.k.padEnd(22)} support ${String(r.support).padStart(5)} mm²  bed ${String(r.contact).padStart(5)} mm²  thin walls ${r.thin}${r.thin ? " (" + r.thinAt.join(", ") + ")" : ""}`)); }
  if (grouped.size) { console.log("\nLAYOUT:"); for (const [w, g] of grouped) console.log(`  ${w}  (${g.length}×, e.g. ${g[0]})`); }
  if (errors.length) { console.log("\nERRORS:\n  " + errors.slice(0, 30).join("\n  ")); }
  process.exit(errors.length || grouped.size ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

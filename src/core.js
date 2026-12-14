(function (global) {
  "use strict";

  // ---------- colour ----------
  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbToHex(r, g, b) { return "#" + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join(""); }
  function colorDist(a, b) {
    const rm = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
    return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
  }
  function luma(r, g, b) { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }

  // k-means palette extraction from RGBA pixel data
  function kmeans(data, k) {
    const n = data.length / 4, step = Math.max(1, Math.floor(n / 8000)), pts = [];
    for (let i = 0; i < n; i += step) { const o = i * 4; if (data[o + 3] >= 128) pts.push([data[o], data[o + 1], data[o + 2]]); }
    if (!pts.length) return [];
    k = Math.min(k, pts.length);
    let first = pts[0], bl = Infinity;
    for (const p of pts) { const l = luma(p[0], p[1], p[2]); if (l < bl) { bl = l; first = p; } }
    const cents = [first.slice()], dmin = pts.map(p => colorDist(p, first));
    while (cents.length < k) {
      let bi = 0, bd = -1;
      for (let i = 0; i < pts.length; i++) if (dmin[i] > bd) { bd = dmin[i]; bi = i; }
      const c = pts[bi].slice(); cents.push(c);
      for (let i = 0; i < pts.length; i++) { const d = colorDist(pts[i], c); if (d < dmin[i]) dmin[i] = d; }
    }
    const asg = new Int32Array(pts.length);
    for (let it = 0; it < 16; it++) {
      for (let i = 0; i < pts.length; i++) {
        let bj = 0, bd = Infinity;
        for (let j = 0; j < k; j++) { const d = colorDist(pts[i], cents[j]); if (d < bd) { bd = d; bj = j; } }
        asg[i] = bj;
      }
      const sum = cents.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < pts.length; i++) { const s = sum[asg[i]]; s[0] += pts[i][0]; s[1] += pts[i][1]; s[2] += pts[i][2]; s[3]++; }
      for (let j = 0; j < k; j++) if (sum[j][3]) cents[j] = [sum[j][0] / sum[j][3], sum[j][1] / sum[j][3], sum[j][2] / sum[j][3]];
    }
    return cents.sort((a, b) => luma(b[0], b[1], b[2]) - luma(a[0], a[1], a[2]));
  }

  // Map each grid cell to a filament slot (-1 = left out)
  function buildCellMap(img, slotsRgb, skip, smooth) {
    const gx = img.width, gy = img.height, N = gx * gy, d = img.data;
    let idx = new Int8Array(N); const lum = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      const o = k * 4, px = [d[o], d[o + 1], d[o + 2]];
      lum[k] = luma(px[0], px[1], px[2]);
      if (d[o + 3] < 128) { idx[k] = -1; continue; }
      let bs = 0, bd = Infinity;
      for (let s = 0; s < slotsRgb.length; s++) { const dd = colorDist(px, slotsRgb[s]); if (dd < bd) { bd = dd; bs = s; } }
      idx[k] = skip[bs] ? -1 : bs;
    }
    // Fringes (Session 34): where an edge in the picture falls inside a cell, the cell's colour is a blend of the
    // two sides, and the filament nearest that blend can be a third one (black on white blends to grey, which can
    // be nearest a red or a teal): a rim of it printed round every letter. A cell lying between two others (on
    // opposite sides) of other colours, whose colour is a blend of theirs, takes the nearer of the two.
    const fix = new Int8Array(idx), pairs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
      const k = j * gx + i, s0 = idx[k]; if (s0 < 0 || skip[s0]) continue;
      const o = k * 4; let best = Infinity, to = s0;
      for (const [a, b] of pairs) {
        const i1 = i - a, j1 = j - b, i2 = i + a, j2 = j + b;
        if (i1 < 0 || j1 < 0 || i2 < 0 || j2 < 0 || i1 >= gx || i2 >= gx || j1 >= gy || j2 >= gy) continue;
        const k1 = j1 * gx + i1, k2 = j2 * gx + i2, s1 = idx[k1], s2 = idx[k2];
        if (s1 < 0 || s2 < 0 || s1 === s2 || s1 === s0 || s2 === s0) continue;
        const p1 = k1 * 4, p2 = k2 * 4, v = [d[p2] - d[p1], d[p2 + 1] - d[p1 + 1], d[p2 + 2] - d[p1 + 2]], L2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
        if (L2 < 900) continue;
        const w = [d[o] - d[p1], d[o + 1] - d[p1 + 1], d[o + 2] - d[p1 + 2]], t = (w[0] * v[0] + w[1] * v[1] + w[2] * v[2]) / L2;
        if (t < 0 || t > 1) continue;
        const e0 = w[0] - t * v[0], e1 = w[1] - t * v[1], e2 = w[2] - t * v[2], r = Math.sqrt(e0 * e0 + e1 * e1 + e2 * e2);
        if (r < 0.15 * Math.sqrt(L2) + 10 && r < best) { best = r; to = t < 0.5 ? s1 : s2; }
      }
      fix[k] = to;
    }
    idx = fix;
    for (let it = 0; it < smooth; it++) {
      const nx = new Int8Array(idx), cnt = new Int32Array(10);
      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
        cnt.fill(0); let tot = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= gx || y >= gy) continue;
          cnt[idx[y * gx + x] + 1]++; tot++;
        }
        let bv = 0, bc = -1; for (let v = 0; v < 10; v++) if (cnt[v] > bc) { bc = cnt[v]; bv = v; }
        if (bc >= Math.ceil(tot * 5 / 9)) nx[j * gx + i] = bv - 1;
      }
      idx = nx;
    }
    return { gx, gy, idx, lum };
  }

  // ---------- surface projection ----------
  // frame: {c,n,t,b} as [x,y,z]; soup: {pos: Float32Array tri soup, nrm: Float32Array|null}
  function makeProjector(soup, frame, halfW, halfH) {
    const { c, n, t, b } = frame;
    if (!soup) return (u, v) => ({ p: [c[0] + t[0] * u + b[0] * v, c[1] + t[1] * u + b[1] * v, c[2] + t[2] * u + b[2] * v], n: n.slice() });
    const P = soup.pos, T = P.length / 9, B = 96, e = 1e-6;
    const minU = -halfW - e, minV = -halfH - e, du = (2 * halfW + 2 * e) / B, dv = (2 * halfH + 2 * e) / B;
    const bins = new Array(B * B); for (let i = 0; i < bins.length; i++) bins[i] = [];
    const rec = [];
    for (let i = 0; i < T; i++) {
      const o = i * 9, uu = [0, 0, 0], vv = [0, 0, 0], hh = [0, 0, 0];
      for (let j = 0; j < 3; j++) {
        const x = P[o + j * 3] - c[0], y = P[o + j * 3 + 1] - c[1], z = P[o + j * 3 + 2] - c[2];
        uu[j] = x * t[0] + y * t[1] + z * t[2]; vv[j] = x * b[0] + y * b[1] + z * b[2]; hh[j] = x * n[0] + y * n[1] + z * n[2];
      }
      const mnU = Math.min(uu[0], uu[1], uu[2]), mxU = Math.max(uu[0], uu[1], uu[2]);
      const mnV = Math.min(vv[0], vv[1], vv[2]), mxV = Math.max(vv[0], vv[1], vv[2]);
      if (mxU < minU || mnU > halfW + e || mxV < minV || mnV > halfH + e) continue;
      const A = (uu[1] - uu[0]) * (vv[2] - vv[0]) - (uu[2] - uu[0]) * (vv[1] - vv[0]);
      if (Math.abs(A) < 1e-12) continue;
      const ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2];
      const bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
      let gxn = ay * bz - az * by, gyn = az * bx - ax * bz, gzn = ax * by - ay * bx;
      const gl = Math.hypot(gxn, gyn, gzn) || 1; gxn /= gl; gyn /= gl; gzn /= gl;
      const facing = gxn * n[0] + gyn * n[1] + gzn * n[2];
      const r = rec.length / 14;
      rec.push(uu[0], vv[0], uu[1], vv[1], uu[2], vv[2], hh[0], hh[1], hh[2], A, facing, i, 0, 0);
      const i0 = Math.max(0, Math.floor((mnU - minU) / du)), i1 = Math.min(B - 1, Math.floor((mxU - minU) / du));
      const j0 = Math.max(0, Math.floor((mnV - minV) / dv)), j1 = Math.min(B - 1, Math.floor((mxV - minV) / dv));
      for (let bj = j0; bj <= j1; bj++) for (let bi = i0; bi <= i1; bi++) bins[bj * B + bi].push(r);
    }
    const R = Float64Array.from(rec), N = soup.nrm;
    return function (u, v) {
      const bi = Math.min(B - 1, Math.max(0, Math.floor((u - minU) / du)));
      const bj = Math.min(B - 1, Math.max(0, Math.floor((v - minV) / dv)));
      const list = bins[bj * B + bi];
      let best = -Infinity, br = -1, w0b = 0, w1b = 0, w2b = 0;
      for (let q = 0; q < list.length; q++) {
        const o = list[q] * 14;
        const u0 = R[o], v0 = R[o + 1], A = R[o + 9];
        const w1 = ((u - u0) * (R[o + 5] - v0) - (R[o + 4] - u0) * (v - v0)) / A;
        const w2 = ((R[o + 2] - u0) * (v - v0) - (u - u0) * (R[o + 3] - v0)) / A;
        const w0 = 1 - w1 - w2;
        if (w0 < -1e-7 || w1 < -1e-7 || w2 < -1e-7) continue;
        const h = w0 * R[o + 6] + w1 * R[o + 7] + w2 * R[o + 8];
        if (h > best) { best = h; br = o; w0b = w0; w1b = w1; w2b = w2; }
      }
      if (br < 0 || R[br + 10] < 0.08) return null;
      const p = [c[0] + t[0] * u + b[0] * v + n[0] * best, c[1] + t[1] * u + b[1] * v + n[1] * best, c[2] + t[2] * u + b[2] * v + n[2] * best];
      const ti = R[br + 11] * 9;
      const ax = P[ti + 3] - P[ti], ay = P[ti + 4] - P[ti + 1], az = P[ti + 5] - P[ti + 2];
      const bx = P[ti + 6] - P[ti], by = P[ti + 7] - P[ti + 1], bz = P[ti + 8] - P[ti + 2];
      let gm = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      const gl = Math.hypot(gm[0], gm[1], gm[2]) || 1; gm = gm.map(x => x / gl);
      let nm = null;
      if (N) {
        nm = [0, 1, 2].map(k => w0b * N[ti + k] + w1b * N[ti + 3 + k] + w2b * N[ti + 6 + k]);
        const l = Math.hypot(nm[0], nm[1], nm[2]);
        nm = l < 1e-9 ? null : nm.map(x => x / l);
        // averaged normals at a hard edge (flat plates) tilt the artwork: fall back to the face
        if (nm && (nm[0] * gm[0] + nm[1] * gm[1] + nm[2] * gm[2] < 0.9 || nm[0] * n[0] + nm[1] * n[1] + nm[2] * n[2] < 0.05)) nm = null;
      }
      if (!nm) nm = gm;
      return { p, n: nm };
    };
  }

  // A picture wrapped round an object that is round about the upright (y) axis through x = z = 0 (Session 34): a
  // cylinder, a vase, a round pen pot, a sphere. makeProjector projects a picture straight on, so on a 70 mm cylinder
  // the edges of a 50 mm picture came out up to 43% wider than drawn; here the picture's width runs round the object
  // instead, at its true length, as a label does. Its width is measured round the object at the radius under the
  // picture's middle, its height along the object's side; frame as makeProjector's (c, n, t, b: the picture's middle, which
  // way it faces, and its across and up), with n mostly level. The same bins as makeProjector, in angle round the
  // axis, height and distance from the axis: the surface found is the one furthest out. Returns null where there
  // is no surface facing out (or past half way round the back).
  function makeWrapProjector(soup, frame, halfW, halfH) {
    const { c, n, t, b } = frame, P = soup.pos, T = P.length / 9, B = 96, N = soup.nrm;
    const a0 = Math.atan2(n[0], n[2]), e = [Math.cos(a0), 0, -Math.sin(a0)];       // the level direction round the object
    const tE = t[0] * e[0] + t[2] * e[2], bE = b[0] * e[0] + b[2] * e[2], sc = c[0] * e[0] + c[2] * e[2];
    const reach = Math.hypot(halfW, halfH) + Math.abs(sc) + 1e-6;
    const rel = a => { a -= a0; while (a > Math.PI) a -= 2 * Math.PI; while (a <= -Math.PI) a += 2 * Math.PI; return a; };
    // every triangle in (angle, height, distance), kept where it can be under the picture
    const rec = [];
    let maxR = 0; for (let i = 0; i < P.length; i += 3) maxR = Math.max(maxR, Math.hypot(P[i], P[i + 2]));
    const near = maxR * 1e-6 + 1e-9;
    for (let i = 0; i < T; i++) {
      const o = i * 9, A = [0, 0, 0], Y = [0, 0, 0], Rr = [0, 0, 0];
      for (let j = 0; j < 3; j++) { const x = P[o + j * 3], z = P[o + j * 3 + 2]; Rr[j] = Math.hypot(x, z); A[j] = Rr[j] > near ? rel(Math.atan2(x, z)) : NaN; Y[j] = P[o + j * 3 + 1]; }
      const ok = A.filter(v => !isNaN(v)); if (!ok.length) continue;
      const mean = ok.reduce((p, q) => p + q, 0) / ok.length;
      for (let j = 0; j < 3; j++) if (isNaN(A[j])) A[j] = mean;                     // a corner on the axis (a pole)
      if (Math.max(...A) - Math.min(...A) > Math.PI) continue;                     // across the seam, behind the object
      const ar = (A[1] - A[0]) * (Y[2] - Y[0]) - (A[2] - A[0]) * (Y[1] - Y[0]);
      if (Math.abs(ar) < 1e-14) continue;
      rec.push(A[0], Y[0], A[1], Y[1], A[2], Y[2], Rr[0], Rr[1], Rr[2], ar, i);
    }
    // the radius under the picture's middle: its width is measured round there
    // the triangle furthest out at an angle and height: from the bins g, or from them all
    const find = (a, y, g) => {
      const list = g ? g.bins[Math.min(B - 1, Math.max(0, Math.floor((y - g.minY) / g.dY))) * B + Math.min(B - 1, Math.max(0, Math.floor((a - g.minA) / g.dA)))] : null;
      let best = -Infinity, br = -1, w = null;
      const n0 = list ? list.length : rec.length / 11;
      for (let q = 0; q < n0; q++) {
        const r = list ? list[q] : q, o = r * 11, a0_ = rec[o], y0 = rec[o + 1], ar = rec[o + 9];
        const w1 = ((a - a0_) * (rec[o + 5] - y0) - (rec[o + 4] - a0_) * (y - y0)) / ar, w2 = ((rec[o + 2] - a0_) * (y - y0) - (a - a0_) * (rec[o + 3] - y0)) / ar, w0 = 1 - w1 - w2;
        if (w0 < -1e-7 || w1 < -1e-7 || w2 < -1e-7) continue;
        const rr = w0 * rec[o + 6] + w1 * rec[o + 7] + w2 * rec[o + 8];
        if (rr > best) { best = rr; br = o; w = [w0, w1, w2]; }
      }
      return br < 0 ? null : { r: best, o: br, w };
    };
    const mid = find(sc / Math.max(near, maxR), c[1]);
    const R0 = mid ? Math.max(near, mid.r) : Math.max(near, Math.hypot(c[0], c[2]) || maxR);
    const spanA = Math.min(Math.PI, reach / R0), minA = -spanA - 1e-6, minY = c[1] - reach - 1e-6, dA = (2 * spanA + 2e-6) / B, dY = (2 * reach + 2e-6) / B;
    const bins = new Array(B * B); for (let i = 0; i < bins.length; i++) bins[i] = [];
    for (let r = 0; r < rec.length / 11; r++) {
      const o = r * 11, As = [rec[o], rec[o + 2], rec[o + 4]], Ys = [rec[o + 1], rec[o + 3], rec[o + 5]];
      const mnA = Math.min(...As), mxA = Math.max(...As), mnY = Math.min(...Ys), mxY = Math.max(...Ys);
      if (mxA < minA || mnA > spanA || mxY < minY || mnY > c[1] + reach) continue;
      const i0 = Math.max(0, Math.floor((mnA - minA) / dA)), i1 = Math.min(B - 1, Math.floor((mxA - minA) / dA));
      const j0 = Math.max(0, Math.floor((mnY - minY) / dY)), j1 = Math.min(B - 1, Math.floor((mxY - minY) / dY));
      for (let bj = j0; bj <= j1; bj++) for (let bi = i0; bi <= i1; bi++) bins[bj * B + bi].push(r);
    }
    const grid = { bins, minA, minY, dA, dY };
    // Up and down, the picture's height is measured along the object's side too (Session 34: a vase's belly, a
    // sphere): the side's profile under the picture's middle, as the distance along it from the middle's height.
    // Where there is no side (past the top) the distance is the height
    const NS = 400, ys = new Float64Array(NS + 1), ss = new Float64Array(NS + 1), aMid = sc / R0, y0 = c[1] - reach, dy = 2 * reach / NS;
    const rr = new Float64Array(NS + 1);
    for (let i = 0; i <= NS; i++) { ys[i] = y0 + i * dy; const f = find(aMid, ys[i], grid); rr[i] = f ? f.r : NaN; }
    const step = (i, j) => Math.hypot(dy, isNaN(rr[i]) || isNaN(rr[j]) ? 0 : rr[i] - rr[j]);
    for (let i = NS / 2 + 1; i <= NS; i++) ss[i] = ss[i - 1] + step(i, i - 1);
    for (let i = NS / 2 - 1; i >= 0; i--) ss[i] = ss[i + 1] - step(i, i + 1);
    const heightAt = d => {
      if (d < ss[0] || d > ss[NS]) return null;
      let lo = 0, hi = NS; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ss[m] <= d) lo = m; else hi = m; }
      const k = ss[hi] > ss[lo] ? (d - ss[lo]) / (ss[hi] - ss[lo]) : 0;
      return ys[lo] + k * (ys[hi] - ys[lo]);
    };
    return function (u, v) {
      const s = sc + u * tE + v * bE, y = heightAt(u * t[1] + v * b[1]), a = s / R0;
      if (y == null || Math.abs(a) > Math.PI) return null;
      const f = find(a, y, grid); if (!f) return null;
      const ang = a0 + a, sa = Math.sin(ang), ca = Math.cos(ang), out = [sa, 0, ca];
      const ti = rec[f.o + 10] * 9;
      const ax = P[ti + 3] - P[ti], ay = P[ti + 4] - P[ti + 1], az = P[ti + 5] - P[ti + 2], bx = P[ti + 6] - P[ti], by = P[ti + 7] - P[ti + 1], bz = P[ti + 8] - P[ti + 2];
      let gm = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      const gl = Math.hypot(gm[0], gm[1], gm[2]) || 1; gm = gm.map(x => x / gl);
      if (gm[0] * out[0] + gm[2] * out[2] < 0.08) return null;                     // not facing out (a lid, a floor)
      let nm = null;
      if (N) {
        nm = [0, 1, 2].map(k => f.w[0] * N[ti + k] + f.w[1] * N[ti + 3 + k] + f.w[2] * N[ti + 6 + k]);
        const l = Math.hypot(nm[0], nm[1], nm[2]);
        nm = l < 1e-9 ? null : nm.map(x => x / l);
        if (nm && (nm[0] * gm[0] + nm[1] * gm[1] + nm[2] * gm[2] < 0.9 || nm[0] * out[0] + nm[2] * out[2] < 0.05)) nm = null;
      }
      return { p: [f.r * sa, y, f.r * ca], n: nm || gm };
    };
  }

  // ---------- watertight per-filament solids ----------
  function buildDecalSolids(cm, W, H, project, cellH, embed, nSlots) {
    const { gx, gy, idx } = cm, CW = gx + 1, CH = gy + 1;
    const cp = new Float64Array(CW * CH * 3), cn0 = new Float64Array(CW * CH * 3), cv = new Uint8Array(CW * CH);
    const need = new Uint8Array(CW * CH);
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) if (idx[j * gx + i] >= 0) {
      need[j * CW + i] = need[j * CW + i + 1] = need[(j + 1) * CW + i] = need[(j + 1) * CW + i + 1] = 1;
    }
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      const ci = j * CW + i; if (!need[ci]) continue;
      const s = project((i / gx - 0.5) * W, (0.5 - j / gy) * H);
      if (!s) continue;
      cv[ci] = 1; cp[ci * 3] = s.p[0]; cp[ci * 3 + 1] = s.p[1]; cp[ci * 3 + 2] = s.p[2];
      cn0[ci * 3] = s.n[0]; cn0[ci * 3 + 1] = s.n[1]; cn0[ci * 3 + 2] = s.n[2];
    }
    const cn = new Float64Array(cn0.length);
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
      const ci = j * CW + i; if (!cv[ci]) continue;
      let x = 0, y = 0, z = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const X = i + a, Y = j + b; if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue;
        const k = Y * CW + X; if (!cv[k]) continue;
        x += cn0[k * 3]; y += cn0[k * 3 + 1]; z += cn0[k * 3 + 2];
      }
      const l = Math.hypot(x, y, z) || 1; cn[ci * 3] = x / l; cn[ci * 3 + 1] = y / l; cn[ci * 3 + 2] = z / l;
    }
    const cellOk = (i, j, s) => i >= 0 && j >= 0 && i < gx && j < gy && idx[j * gx + i] === s &&
      cv[j * CW + i] && cv[j * CW + i + 1] && cv[(j + 1) * CW + i] && cv[(j + 1) * CW + i + 1];
    const out = [];
    for (let s = 0; s < nSlots; s++) {
      const pos = [], ind = [];
      const top = new Int32Array(CW * CH).fill(-1), bot = new Int32Array(CW * CH).fill(-1);
      const topV = ci => {
        if (top[ci] >= 0) return top[ci];
        const i = ci % CW, j = (ci / CW) | 0; let sum = 0, cnt = 0;
        for (let b = -1; b <= 0; b++) for (let a = -1; a <= 0; a++) if (cellOk(i + a, j + b, s)) { sum += cellH[(j + b) * gx + i + a]; cnt++; }
        const h = cnt ? sum / cnt : 0, o = ci * 3;
        pos.push(cp[o] + cn[o] * h, cp[o + 1] + cn[o + 1] * h, cp[o + 2] + cn[o + 2] * h);
        return (top[ci] = pos.length / 3 - 1);
      };
      const botV = ci => {
        if (bot[ci] >= 0) return bot[ci];
        const o = ci * 3;
        pos.push(cp[o] - cn[o] * embed, cp[o + 1] - cn[o + 1] * embed, cp[o + 2] - cn[o + 2] * embed);
        return (bot[ci] = pos.length / 3 - 1);
      };
      let any = false;
      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
        if (!cellOk(i, j, s)) continue; any = true;
        const A = j * CW + i, Bc = A + 1, D = A + CW, C = D + 1;
        const tA = topV(A), tB = topV(Bc), tC = topV(C), tD = topV(D);
        const bA = botV(A), bB = botV(Bc), bC = botV(C), bD = botV(D);
        ind.push(tA, tD, tC, tA, tC, tB, bA, bC, bD, bA, bB, bC);
        const edges = [[A, Bc, tA, tB, bA, bB, i, j - 1], [Bc, C, tB, tC, bB, bC, i + 1, j], [C, D, tC, tD, bC, bD, i, j + 1], [D, A, tD, tA, bD, bA, i - 1, j]];
        for (const e of edges) if (!cellOk(e[6], e[7], s)) ind.push(e[4], e[3], e[5], e[4], e[2], e[3]);
      }
      out.push(any ? { pos: new Float32Array(pos), idx: new Uint32Array(ind) } : null);
    }
    return out;
  }

  // ---------- mesh utilities ----------
  function weldSoup(pos, index, track) {
    const map = new Map(), P = [], I = [], src = track ? [] : null;
    const get = k3 => {
      const x = pos[k3], y = pos[k3 + 1], z = pos[k3 + 2];
      const key = Math.round(x * 1e4) + "," + Math.round(y * 1e4) + "," + Math.round(z * 1e4);
      let v = map.get(key); if (v === undefined) { v = P.length / 3; P.push(x, y, z); map.set(key, v); } return v;
    };
    const tcount = index ? index.length / 3 : pos.length / 9;
    for (let t = 0; t < tcount; t++) {
      const a = get((index ? index[t * 3] : t * 3) * 3), b = get((index ? index[t * 3 + 1] : t * 3 + 1) * 3), c = get((index ? index[t * 3 + 2] : t * 3 + 2) * 3);
      if (a !== b && b !== c && a !== c) { I.push(a, b, c); if (src) src.push(t); }
    }
    return src ? { pos: new Float32Array(P), idx: new Uint32Array(I), src: Int32Array.from(src) } : { pos: new Float32Array(P), idx: new Uint32Array(I) };
  }

  function parseSTL(buf) {
    const dv = new DataView(buf);
    if (buf.byteLength >= 84) {
      const n = dv.getUint32(80, true);
      if (84 + n * 50 === buf.byteLength) {
        const out = new Float32Array(n * 9);
        for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) out[i * 9 + k] = dv.getFloat32(84 + i * 50 + 12 + k * 4, true);
        return out;
      }
    }
    const txt = new TextDecoder().decode(buf), re = /vertex\s+([-+\deE.]+)\s+([-+\deE.]+)\s+([-+\deE.]+)/g, v = []; let m;
    while ((m = re.exec(txt))) v.push(+m[1], +m[2], +m[3]);
    if (!v.length || v.length % 9) throw new Error("This file isn't a readable STL.");
    return new Float32Array(v);
  }

  // parts: [{name, slot, pos(Float32Array, Y-up), idx}] -> Z-up, centred, sitting on Z=0
  function prepareParts(parts) {
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    const conv = parts.map(p => {
      const q = new Float32Array(p.pos.length);
      for (let i = 0; i < p.pos.length; i += 3) {
        q[i] = p.pos[i]; q[i + 1] = -p.pos[i + 2]; q[i + 2] = p.pos[i + 1];
        for (let k = 0; k < 3; k++) { if (q[i + k] < mn[k]) mn[k] = q[i + k]; if (q[i + k] > mx[k]) mx[k] = q[i + k]; }
      }
      return { name: p.name, slot: p.slot, pos: q, idx: p.idx, paint: p.paint || null };
    });
    const off = [-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2]];
    for (const p of conv) for (let i = 0; i < p.pos.length; i += 3) { p.pos[i] += off[0]; p.pos[i + 1] += off[1]; p.pos[i + 2] += off[2]; }
    return { parts: conv, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]] };
  }

  const f = x => String(+x.toFixed(4));
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

  function make3MF(parts, slots, title) {
    const V = [], Tr = [], vols = []; let vbase = 0, tbase = 0;
    for (const p of parts) {
      for (let i = 0; i < p.pos.length; i += 3) V.push('<vertex x="' + f(p.pos[i]) + '" y="' + f(p.pos[i + 1]) + '" z="' + f(p.pos[i + 2]) + '"/>');
      for (let i = 0; i < p.idx.length; i += 3) {
        const s = p.paint ? p.paint[i / 3] : 255, painted = s !== 255 && s !== p.slot && s < slots.length;
        Tr.push('<triangle v1="' + (p.idx[i] + vbase) + '" v2="' + (p.idx[i + 1] + vbase) + '" v3="' + (p.idx[i + 2] + vbase) + '" pid="1" p1="' + (painted ? s : p.slot) + '"' +
          (painted ? ' slic3rpe:mmu_segmentation="' + paintCode(s + 1) + '"' : '') + '/>');
      }
      const tc = p.idx.length / 3;
      vols.push({ name: p.name, slot: p.slot, first: tbase, last: tbase + tc - 1 });
      vbase += p.pos.length / 3; tbase += tc;
    }
    const mats = slots.map((s, i) => '<base name="' + esc(s.name || "Filament " + (i + 1)) + '" displaycolor="' + s.hex.toUpperCase() + 'FF"/>').join("");
    const model = '<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:slic3rpe="http://schemas.slic3r.org/3mf/2017/06">\n' +
      '<metadata name="slic3rpe:Version3mf">1</metadata><metadata name="Title">' + esc(title) + '</metadata><metadata name="Application">Leterlabs Studio</metadata>\n' +
      '<resources><basematerials id="1">' + mats + '</basematerials>\n<object id="2" name="' + esc(title) + '" type="model" pid="1" pindex="0"><mesh><vertices>\n' +
      V.join("\n") + '\n</vertices><triangles>\n' + Tr.join("\n") + '\n</triangles></mesh></object></resources>\n<build><item objectid="2"/></build>\n</model>';
    const config = '<?xml version="1.0" encoding="utf-8"?>\n<config>\n <object id="2" instances_count="1">\n  <metadata type="object" key="name" value="' + esc(title) + '"/>\n' +
      vols.map(v => '  <volume firstid="' + v.first + '" lastid="' + v.last + '">\n   <metadata type="volume" key="name" value="' + esc(v.name) + '"/>\n   <metadata type="volume" key="volume_type" value="ModelPart"/>\n   <metadata type="volume" key="extruder" value="' + (v.slot + 1) + '"/>\n  </volume>\n').join("") +
      ' </object>\n</config>';
    return {
      "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="text/xml"/></Types>',
      "_rels/.rels": '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
      "3D/3dmodel.model": model,
      "Metadata/Slic3r_PE_model.config": config
    };
  }

  // Bambu Studio and Orca read a different 3mf layout: one object per colour, assembled with
  // components, and the extruder assignment in Metadata/model_settings.config.
  function make3MF_BBL(parts, slots, title) {
    const objs = [], cfg = [], ASSEMBLY = 1;
    let id = 2;
    const ids = [];
    for (const p of parts) {
      const V = [], T = [];
      for (let i = 0; i < p.pos.length; i += 3) V.push('<vertex x="' + f(p.pos[i]) + '" y="' + f(p.pos[i + 1]) + '" z="' + f(p.pos[i + 2]) + '"/>');
      for (let i = 0; i < p.idx.length; i += 3) {
        const s = p.paint ? p.paint[i / 3] : 255, painted = s !== 255 && s !== p.slot && s < slots.length;
        T.push('<triangle v1="' + p.idx[i] + '" v2="' + p.idx[i + 1] + '" v3="' + p.idx[i + 2] + '"' + (painted ? ' paint_color="' + paintCode(s + 1) + '"' : '') + '/>');
      }
      objs.push('<object id="' + id + '" type="model"><mesh><vertices>\n' + V.join("\n") + '\n</vertices><triangles>\n' + T.join("\n") + '\n</triangles></mesh></object>');
      cfg.push('  <part id="' + id + '" subtype="normal_part">\n   <metadata key="name" value="' + esc(p.name) + '"/>\n   <metadata key="extruder" value="' + (p.slot + 1) + '"/>\n  </part>');
      ids.push(id); id++;
    }
    const comps = ids.map(i => '<component objectid="' + i + '" transform="1 0 0 0 1 0 0 0 1 0 0 0"/>').join("");
    const model = '<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:BambuStudio="http://schemas.bambulab.com/package/2021">\n' +
      '<metadata name="Application">Leterlabs Studio</metadata><metadata name="Title">' + esc(title) + '</metadata>\n<resources>\n' +
      objs.join("\n") + '\n<object id="' + ASSEMBLY + '" type="model"><components>' + comps + '</components></object>\n</resources>\n' +
      '<build><item objectid="' + ASSEMBLY + '" transform="1 0 0 0 1 0 0 0 1 0 0 0"/></build>\n</model>';
    const settings = '<?xml version="1.0" encoding="UTF-8"?>\n<config>\n <object id="' + ASSEMBLY + '">\n  <metadata key="name" value="' + esc(title) + '"/>\n  <metadata key="extruder" value="1"/>\n' +
      cfg.join("\n") + '\n </object>\n</config>';
    const project = JSON.stringify({
      filament_colour: slots.map(s => s.hex.toUpperCase()),
      filament_type: slots.map(s => (s.mat || "PLA").replace(/ .*/, "")),
      filament_settings_id: slots.map((s, i) => (s.name || "Filament " + (i + 1)))
    }, null, 1);
    return {
      "[Content_Types].xml": '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="text/xml"/><Default Extension="png" ContentType="image/png"/></Types>',
      "_rels/.rels": '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel-1" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
      "3D/3dmodel.model": model,
      "Metadata/model_settings.config": settings,
      "Metadata/project_settings.config": project
    };
  }

  function makeSTL(p) {
    const tc = p.idx.length / 3, buf = new ArrayBuffer(84 + tc * 50), dv = new DataView(buf);
    dv.setUint32(80, tc, true);
    for (let t = 0; t < tc; t++) {
      const o = 84 + t * 50, a = p.idx[t * 3] * 3, b = p.idx[t * 3 + 1] * 3, c = p.idx[t * 3 + 2] * 3, P = p.pos;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
      dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true);
      [a, b, c].forEach((vi, k) => { for (let q = 0; q < 3; q++) dv.setFloat32(o + 12 + k * 12 + q * 4, P[vi + q], true); });
    }
    return buf;
  }

  function makeOBJ(parts, slots) {
    const L = ["# Leterlabs Studio", "mtllib model.mtl"]; let base = 1;
    for (const p of parts) {
      L.push("o " + p.name.replace(/\s+/g, "_"));
      for (let i = 0; i < p.pos.length; i += 3) L.push("v " + f(p.pos[i]) + " " + f(p.pos[i + 1]) + " " + f(p.pos[i + 2]));
      const of = t => { const s = p.paint ? p.paint[t] : 255; return s !== 255 && s < slots.length ? s : p.slot; };
      const used = [...new Set(Array.from({ length: p.idx.length / 3 }, (_, t) => of(t)))].sort((a, b) => a - b);
      for (const s of used) {                              // painted faces are grouped by their colour
        L.push("usemtl filament_" + (s + 1));
        for (let i = 0; i < p.idx.length; i += 3) if (of(i / 3) === s) L.push("f " + (p.idx[i] + base) + " " + (p.idx[i + 1] + base) + " " + (p.idx[i + 2] + base));
      }
      base += p.pos.length / 3;
    }
    const mtl = slots.map((s, i) => { const c = hexToRgb(s.hex).map(x => (x / 255).toFixed(4)); return "newmtl filament_" + (i + 1) + "\nKd " + c.join(" ") + "\nKa 0 0 0\nd 1"; }).join("\n\n");
    return { obj: L.join("\n"), mtl };
  }

  // ---------- outline tracing (crisp edges for logos, text, flat art) ----------
  // mask: Uint8Array(gx*gy) of 0/1 -> closed loops of integer corner points [x,y]
  function traceMask(mask, gx, gy) {
    const key = (x, y) => x * 100003 + y;
    const starts = new Map();
    const add = (x0, y0, x1, y1) => {
      const k = key(x0, y0); let a = starts.get(k);
      if (!a) { a = []; starts.set(k, a); }
      a.push([x0, y0, x1, y1, 0]);
    };
    const on = (x, y) => x >= 0 && y >= 0 && x < gx && y < gy && mask[y * gx + x];
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
      if (!mask[j * gx + i]) continue;
      if (!on(i, j - 1)) add(i, j, i + 1, j);
      if (!on(i + 1, j)) add(i + 1, j, i + 1, j + 1);
      if (!on(i, j + 1)) add(i + 1, j + 1, i, j + 1);
      if (!on(i - 1, j)) add(i, j + 1, i, j);
    }
    const loops = [];
    for (const [, arr] of starts) for (const e of arr) {
      if (e[4]) continue;
      const loop = []; let cur = e, dir = [e[2] - e[0], e[3] - e[1]];
      while (cur && !cur[4]) {
        cur[4] = 1; loop.push([cur[0], cur[1]]);
        const nxt = starts.get(key(cur[2], cur[3])) || [];
        let best = null, bestTurn = -Infinity;
        for (const c of nxt) {
          if (c[4]) continue;
          const d = [c[2] - c[0], c[3] - c[1]];
          const cross = dir[0] * d[1] - dir[1] * d[0], dot = dir[0] * d[0] + dir[1] * d[1];
          const turn = Math.atan2(cross, dot);
          if (turn > bestTurn) { bestTurn = turn; best = c; }
        }
        if (!best) break;
        dir = [best[2] - best[0], best[3] - best[1]]; cur = best;
      }
      if (loop.length > 2) loops.push(loop);
    }
    return loops;
  }

  function area2(L) { let a = 0; for (let i = 0, n = L.length; i < n; i++) { const p = L[i], q = L[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }

  function chaikin(L, iters) {
    for (let it = 0; it < iters; it++) {
      const out = new Array(L.length * 2);
      for (let i = 0, n = L.length; i < n; i++) {
        const p = L[i], q = L[(i + 1) % n];
        out[i * 2] = [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25];
        out[i * 2 + 1] = [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75];
      }
      L = out;
    }
    return L;
  }

  // Douglas-Peucker on a closed loop: keeps corners, drops points a curve doesn't need
  function decimate(L, eps) {
    const n = L.length;
    if (n < 8 || eps <= 0) return L;
    let far = 1, fd = -1;
    for (let i = 1; i < n; i++) { const d = (L[i][0] - L[0][0]) ** 2 + (L[i][1] - L[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
    const keep = new Uint8Array(n); keep[0] = keep[far] = 1;
    const stack = [[0, far], [far, n]];
    while (stack.length) {
      const [a, b] = stack.pop(), pa = L[a], pb = L[b % n];
      if (b - a < 2) continue;
      const ux = pb[0] - pa[0], uy = pb[1] - pa[1], l = Math.hypot(ux, uy);
      let worst = -1, wd = eps;
      for (let i = a + 1; i < b; i++) {
        const p = L[i];
        const d = l < 1e-9 ? Math.hypot(p[0] - pa[0], p[1] - pa[1]) : Math.abs((p[0] - pa[0]) * uy - (p[1] - pa[1]) * ux) / l;
        if (d > wd) { wd = d; worst = i; }
      }
      if (worst > 0) { keep[worst] = 1; stack.push([a, worst], [worst, b]); }
    }
    const out = [];
    for (let i = 0; i < n; i++) if (keep[i]) out.push(L[i]);
    return out.length > 3 ? out : L;
  }

  function pointInLoop(pt, L) {
    let inside = false;
    for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
      const a = L[i], b = L[j];
      if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return inside;
  }

  // loops (any winding) -> [{outer(CCW), holes(CW)}]
  function groupLoops(loops) {
    const outers = [], holes = [];
    for (const L of loops) { const a = area2(L); if (Math.abs(a) < 1e-9) continue; (a > 0 ? outers : holes).push({ L, a: Math.abs(a) }); }
    outers.sort((x, y) => x.a - y.a);
    const polys = outers.map(o => ({ outer: o.L, holes: [] }));
    for (const h of holes) {
      const p = h.L[0];
      for (let i = 0; i < outers.length; i++) if (pointInLoop(p, outers[i].L)) { polys[i].holes.push(h.L); break; }
    }
    return polys;
  }

  // A convex outline with many holes (a plastic canvas's grid of holes) cut into upright strips between columns of
  // holes: earcut joins every hole to the outline one by one, which grows with the square of their number (3.5 s
  // for a 90-cell canvas). The strips share their cut edges point for point, so the walls still close up.
  function stripsOf(poly) {
    const R = poly.outer, n = R.length, H = poly.holes;
    if (H.length < 64 || n < 3) return null;
    let sgn = 0;
    for (let i = 0; i < n; i++) {
      const a = R[i], b = R[(i + 1) % n], c = R[(i + 2) % n], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(z) < 1e-12) continue;
      if (sgn && Math.sign(z) !== sgn) return null;    // not convex
      sgn = Math.sign(z);
    }
    const span = H.map(h => { let lo = Infinity, hi = -Infinity; for (const p of h) { if (p[0] < lo) lo = p[0]; if (p[0] > hi) hi = p[0]; } return { h, lo, hi }; }).sort((a, b) => a.lo - b.lo);
    const per = Math.max(16, Math.ceil(Math.sqrt(H.length) * 1.5)), cuts = [];
    let reach = -Infinity, since = 0;
    for (let i = 0; i < span.length; i++) {
      if (i && since >= per && span[i].lo > reach + 1e-6) {
        let x = (reach + span[i].lo) / 2;
        if (R.some(p => Math.abs(p[0] - x) < 1e-7)) x = reach + (span[i].lo - reach) * 0.37;
        cuts.push(x); since = 0;
      }
      reach = Math.max(reach, span[i].hi); since++;
    }
    if (!cuts.length) return null;
    // the outline cut down to x0 <= x <= x1 (Sutherland-Hodgman; the points on a cut come out the same from both sides)
    const at = (p, q, x) => { const t = (x - p[0]) / (q[0] - p[0]); return [x, p[1] + (q[1] - p[1]) * t]; };
    const clip = (L, x, keepRight) => {
      const out = [], inside = p => keepRight ? p[0] >= x : p[0] <= x;
      for (let i = 0; i < L.length; i++) {
        const p = L[i], q = L[(i + 1) % L.length], ip = inside(p), iq = inside(q);
        if (ip) out.push(p);
        if (ip !== iq) out.push(p[0] < q[0] ? at(p, q, x) : at(q, p, x));
      }
      return out;
    };
    const edges = [-Infinity, ...cuts, Infinity], out = [];
    let k = 0;
    for (let s = 0; s + 1 < edges.length; s++) {
      let L = R;
      if (edges[s] > -Infinity) L = clip(L, edges[s], true);
      if (edges[s + 1] < Infinity) L = clip(L, edges[s + 1], false);
      const holes = [];
      while (k < span.length && span[k].hi < edges[s + 1]) holes.push(span[k++].h);
      if (L.length >= 3) out.push({ outer: L, holes });
    }
    out.cuts = cuts;
    return out;
  }
  // The outline of a union of axis-aligned rectangles [x0, y0, x1, y1], exactly (Session 28: a plastic canvas's open
  // squares overlap the stitch holes at their corners, and overlapping holes made earcut cover parts of them). The
  // regions come out clockwise and anything they enclose counter-clockwise, so groupLoops reads them as holes in a
  // panel and islands in those holes.
  function rectUnion(rects) {
    rects = rects.filter(r => r[2] > r[0] && r[3] > r[1]);
    const xs = [...new Set(rects.flatMap(r => [r[0], r[2]]))].sort((a, b) => a - b), ys = [...new Set(rects.flatMap(r => [r[1], r[3]]))].sort((a, b) => a - b);
    const nx = xs.length - 1, ny = ys.length - 1;
    if (nx < 1 || ny < 1) return [];
    const ix = new Map(xs.map((x, i) => [x, i])), iy = new Map(ys.map((y, i) => [y, i])), on = new Uint8Array(nx * ny);
    for (const r of rects) for (let j = iy.get(r[1]); j < iy.get(r[3]); j++) for (let i = ix.get(r[0]); i < ix.get(r[2]); i++) on[j * nx + i] = 1;
    const at = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && on[j * nx + i] === 1;
    // the edges between a covered and an uncovered cell, each with the covered one on its right
    const W = nx + 1, out = new Map(), edge = (a, b) => { const l = out.get(a); if (l) l.push(b); else out.set(a, [b]); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (at(i, j)) {
      if (!at(i, j - 1)) edge(j * W + i + 1, j * W + i);
      if (!at(i, j + 1)) edge((j + 1) * W + i, (j + 1) * W + i + 1);
      if (!at(i - 1, j)) edge(j * W + i, (j + 1) * W + i);
      if (!at(i + 1, j)) edge((j + 1) * W + i + 1, j * W + i + 1);
    }
    const loops = [];
    for (const [start, list] of out) while (list.length) {
      const L = [];
      let prev = start, cur = list.pop();
      L.push(start);
      while (cur !== start) {
        L.push(cur);
        const nxt = out.get(cur);
        if (!nxt || !nxt.length) break;
        // where two regions touch at a corner, turn right: that keeps to the same region, so each is its own loop
        let k = 0;
        if (nxt.length > 1) {
          const dx = cur % W - prev % W, dy = Math.floor(cur / W) - Math.floor(prev / W);
          k = nxt.findIndex(b => { const ex = b % W - cur % W, ey = Math.floor(b / W) - Math.floor(cur / W); return dx * ey - dy * ex < 0; });
          if (k < 0) k = 0;
        }
        prev = cur; cur = nxt.splice(k, 1)[0];
      }
      // corners only: points along a straight side are dropped
      const P = L.map(v => [xs[v % W], ys[Math.floor(v / W)]]), Q = [];
      for (let i = 0; i < P.length; i++) {
        const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length];
        if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) !== 0) Q.push(b);
      }
      if (Q.length >= 4) loops.push(Q);
    }
    return loops;
  }

  // polygons in a right-handed 2D frame -> {pts, tris} with positive (CCW) winding
  function triangulate(polys, maxLen) {
    const pts = [], tris = [];
    const cutX = new Set(), seen = new Map();           // points on the strips' cuts, kept once
    polys = polys.flatMap(p => {
      const st = stripsOf(p);
      if (!st) return [p];
      st.cuts.forEach(x => cutX.add(x));
      return st.map(q => Object.assign(q, { shared: true }));
    });
    for (const poly of polys) {
      const flat = [], holeIdx = [], base = pts.length;
      const push = L => { for (const p of L) { flat.push(p[0], p[1]); pts.push([p[0], p[1]]); } };
      push(poly.outer);
      for (const h of poly.holes) { holeIdx.push(flat.length / 2); push(h); }
      const t = global.earcut(flat, holeIdx, 2);
      const id = new Int32Array(pts.length - base);
      for (let i = 0; i < id.length; i++) {
        id[i] = base + i;
        const p = pts[base + i];
        if (!poly.shared || !cutX.has(p[0])) continue;  // one index for a point on a cut, from either side
        const key = p[0] + "," + p[1], had = seen.get(key);
        if (had === undefined) seen.set(key, base + i); else id[i] = had;
      }
      for (let i = 0; i < t.length; i++) tris.push(id[t[i]]);
    }
    for (let i = 0; i < tris.length; i += 3) {
      const a = pts[tris[i]], b = pts[tris[i + 1]], c = pts[tris[i + 2]];
      if ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) < 0) { const t = tris[i + 1]; tris[i + 1] = tris[i + 2]; tris[i + 2] = t; }
    }
    if (maxLen > 0) refine(pts, tris, maxLen);
    return { pts, tris };
  }

  // Conforming refinement: an edge is split in every triangle that shares it, so the
  // surface stays watertight (no T-junctions) when it is later draped over a curve.
  function refine(pts, tris, maxLen) {
    const lim = maxLen * maxLen, cap = 300000;
    const ekey = (a, b) => (a < b ? a + ":" + b : b + ":" + a);
    for (let pass = 0; pass < 7; pass++) {
      const marks = new Map();
      for (let i = 0; i < tris.length; i += 3) for (let k = 0; k < 3; k++) {
        const a = tris[i + k], b = tris[i + (k + 1) % 3];
        const pa = pts[a], pb = pts[b];
        if ((pa[0] - pb[0]) ** 2 + (pa[1] - pb[1]) ** 2 > lim) marks.set(ekey(a, b), -1);
      }
      if (!marks.size || pts.length + marks.size > cap) break;
      for (const k of marks.keys()) {
        const [a, b] = k.split(":").map(Number);
        marks.set(k, pts.length); pts.push([(pts[a][0] + pts[b][0]) / 2, (pts[a][1] + pts[b][1]) / 2]);
      }
      const out = [];
      for (let i = 0; i < tris.length; i += 3) {
        const v = [tris[i], tris[i + 1], tris[i + 2]];
        const m = [marks.get(ekey(v[0], v[1])), marks.get(ekey(v[1], v[2])), marks.get(ekey(v[2], v[0]))];
        const n = m.filter(x => x !== undefined).length;
        if (n === 0) { out.push(v[0], v[1], v[2]); continue; }
        if (n === 3) {
          out.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]); continue;
        }
        let r = 0;
        if (n === 1) { r = m.findIndex(x => x !== undefined); } else { r = (m.findIndex(x => x === undefined) + 1) % 3; }
        const a = v[r], b = v[(r + 1) % 3], c = v[(r + 2) % 3];
        const m0 = marks.get(ekey(a, b)), m1 = marks.get(ekey(b, c));
        if (n === 1) out.push(a, m0, c, m0, b, c);
        else out.push(a, m0, m1, a, m1, c, m0, b, m1);
      }
      tris.length = 0; for (const x of out) tris.push(x);
    }
  }

  // Closed solid from a planar triangulation. topFn/botFn map a 2D point to 3D (null = off surface).
  function solidFromTris(pts, tris, topFn, botFn) {
    const top = new Array(pts.length), bot = new Array(pts.length), pos = [], ind = [];
    const T = pts.map(topFn), B = pts.map(botFn);
    const ok = i => T[i] && B[i];
    const vt = i => { if (top[i] === undefined) { pos.push(T[i][0], T[i][1], T[i][2]); top[i] = pos.length / 3 - 1; } return top[i]; };
    const vb = i => { if (bot[i] === undefined) { pos.push(B[i][0], B[i][1], B[i][2]); bot[i] = pos.length / 3 - 1; } return bot[i]; };
    const keep = [];
    for (let i = 0; i < tris.length; i += 3) if (ok(tris[i]) && ok(tris[i + 1]) && ok(tris[i + 2])) keep.push(tris[i], tris[i + 1], tris[i + 2]);
    if (!keep.length) return null;
    const count = new Map(), bump = (a, b) => count.set(a + ":" + b, (count.get(a + ":" + b) || 0) + 1);
    for (let i = 0; i < keep.length; i += 3) {
      const a = keep[i], b = keep[i + 1], c = keep[i + 2];
      ind.push(vt(a), vt(b), vt(c), vb(a), vb(c), vb(b));
      bump(a, b); bump(b, c); bump(c, a);
    }
    // every directed edge without a matching opposite is an open border: close it with a wall
    for (const [e, n] of count) {
      const [a, b] = e.split(":").map(Number);
      const back = count.get(b + ":" + a) || 0;
      for (let k = 0; k < n - back; k++) ind.push(vb(a), vb(b), vt(b), vb(a), vt(b), vt(a));
    }
    return { pos: new Float32Array(pos), idx: new Uint32Array(ind) };
  }

  // Turn any pixel mask into a solid draped on a surface (shared by artwork, outlines and plates).
  function buildMaskSolid(mask, gx, gy, W, H, project, height, embed, opts) {
    opts = opts || {};
    const polys = maskToPolys(mask, gx, gy, {
      mmPerPx: W / gx, smooth: opts.smoothEdges ?? 2, keep: opts.keep ?? true, closeEdges: opts.closeEdges,
      eps: opts.eps ?? Math.max(0.03, (W / gx) * 0.5),
      minArea: opts.minArea ?? (W / gx) * (W / gx) * 4
    });
    if (!polys.length) return null;
    const { pts, tris } = triangulate(polys, opts.maxLen || 0);
    return solidFromTris(pts, tris,
      p => { const s = project(p[0], p[1]); return s ? [s.p[0] + s.n[0] * height, s.p[1] + s.n[1] * height, s.p[2] + s.n[2] * height] : null; },
      p => { const s = project(p[0], p[1]); return s ? [s.p[0] - s.n[0] * embed, s.p[1] - s.n[1] * embed, s.p[2] - s.n[2] * embed] : null; });
  }
  // A picture's background in its colour map (Session 34): the colour that covers more than half of the picture's
  // edge, where it is reached from the edge, prints nothing. Until now any region reaching the edge traced to no
  // outline, which dropped the background, but also every other colour reaching the edge (a flag, a photo's sky,
  // a letter at the edge) though the Art tab's preview showed them; now those print up to the edge (closeEdges),
  // and the preview shows the background as see-through. Changes cm.idx; returns the background's slot, or -1.
  function dropCellBackground(cm) {
    const { gx, gy, idx } = cm, border = [];
    for (let x = 0; x < gx; x++) { border.push(x); if (gy > 1) border.push((gy - 1) * gx + x); }
    for (let y = 1; y < gy - 1; y++) { border.push(y * gx); if (gx > 1) border.push(y * gx + gx - 1); }
    const cnt = new Map(); for (const k of border) if (idx[k] >= 0) cnt.set(idx[k], (cnt.get(idx[k]) || 0) + 1);
    let bg = -1, most = 0; for (const [sl, c] of cnt) if (c > most) { most = c; bg = sl; }
    if (bg < 0 || most * 2 <= border.length) return -1;
    const q = []; for (const k of border) if (idx[k] === bg) { idx[k] = -1; q.push(k); }
    while (q.length) {
      const k = q.pop(), x = k % gx, y = (k - x) / gx;
      if (x > 0 && idx[k - 1] === bg) { idx[k - 1] = -1; q.push(k - 1); }
      if (x < gx - 1 && idx[k + 1] === bg) { idx[k + 1] = -1; q.push(k + 1); }
      if (y > 0 && idx[k - gx] === bg) { idx[k - gx] = -1; q.push(k - gx); }
      if (y < gy - 1 && idx[k + gx] === bg) { idx[k + gx] = -1; q.push(k + gx); }
    }
    return bg;
  }
  // A colour map with every colour's slivers, narrower than about 2r cells, given to the colours beside them
  // (Session 34: a strip of a colour thinner than the nozzle on a jigsaw's top printed as a sliver). Each colour
  // is opened by r (shrunk, then grown back); the cells that drop out take the colour of the nearest cell kept.
  // Cells with no colour (-1) stay so; a sliver with no kept colour beside it keeps its own. Returns a new map
  function dropSlivers(idx, gx, gy, r) {
    const n = gx * gy, out = new Int8Array(idx);
    if (!(r > 0)) return out;
    const keep = new Uint8Array(n), slots = new Set(idx); slots.delete(-1);
    // each colour opened in its own box, with a margin past the reach of the opening: the margin's ring is empty, so
    // the result is the same as over the whole map, and a small patch costs little (Session 76: per jigsaw piece)
    const pad = Math.ceil(r) + 2;
    for (const sl of slots) {
      let x0 = gx, x1 = -1, y0 = gy, y1 = -1;
      for (let y = 0, i = 0; y < gy; y++) for (let x = 0; x < gx; x++, i++) if (idx[i] === sl) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      x0 = Math.max(0, x0 - pad); x1 = Math.min(gx - 1, x1 + pad); y0 = Math.max(0, y0 - pad); y1 = Math.min(gy - 1, y1 + pad);
      const w = x1 - x0 + 1, h = y1 - y0 + 1, m = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = idx[(y + y0) * gx + x + x0] === sl ? 1 : 0;
      const o = dilateMask(erodeMask(m, w, h, r), w, h, r);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] && o[y * w + x]) keep[(y + y0) * gx + x + x0] = 1;
    }
    const q = new Int32Array(n), seen = new Uint8Array(n); let h = 0, t = 0;
    for (let i = 0; i < n; i++) if (keep[i]) { seen[i] = 1; q[t++] = i; }
    while (h < t) {
      const i = q[h++], x = i % gx, y = (i - x) / gx;
      for (const j of [x > 0 ? i - 1 : -1, x < gx - 1 ? i + 1 : -1, y > 0 ? i - gx : -1, y < gy - 1 ? i + gx : -1])
        if (j >= 0 && !seen[j] && idx[j] >= 0) { seen[j] = 1; out[j] = out[i]; q[t++] = j; }
    }
    return out;
  }
  function maskOfSlot(cm, slot) {
    const m = new Uint8Array(cm.gx * cm.gy); let any = false;
    for (let i = 0; i < m.length; i++) if (cm.idx[i] === slot) { m[i] = 1; any = true; }
    return any ? m : null;
  }
  // Open edges reveal a mesh a slicer would have to repair; volume feeds the material estimate.
  function checkMesh(solid) {
    if (!solid) return { tris: 0, open: 0, volume: 0 };
    const I = solid.idx, P = solid.pos, E = I.length;
    let vol = 0, nv = P.length / 3;
    for (let t = 0; t < E; t++) if (I[t] >= nv) nv = I[t] + 1;
    // A closed mesh has each edge once each way. Every edge goes in a list under its lower corner, with its
    // other corner and its direction; each corner's few edges are then paired up. Unpaired edges count as
    // the sorted list of all directed edges counted them (Session 28: that sort was most of the time on big
    // models): an edge with both directions present counts their difference from each side.
    const start = new Int32Array(nv + 1);
    for (let t = 0; t < E; t += 3) for (let k = 0; k < 3; k++) {
      const a = I[t + k], b = I[t + (k + 1) % 3];
      if (a !== b) start[(a < b ? a : b) + 1]++;
    }
    for (let v = 0; v < nv; v++) start[v + 1] += start[v];
    const fill = start.slice(0, nv), code = new Float64Array(start[nv]);   // other corner * 2 + (1 if it runs up)
    for (let t = 0; t < E; t += 3) {
      for (let k = 0; k < 3; k++) {
        const a = I[t + k], b = I[t + (k + 1) % 3];
        if (a < b) code[fill[a]++] = b * 2 + 1; else if (b < a) code[fill[b]++] = a * 2;
      }
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      vol += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6;
    }
    let open = 0;
    for (let v = 0; v < nv; v++) {
      const lo = start[v], hi = start[v + 1];
      if (hi - lo > 24) code.subarray(lo, hi).sort();
      else for (let i = lo + 1; i < hi; i++) { const x = code[i]; let j = i - 1; while (j >= lo && code[j] > x) { code[j + 1] = code[j]; j--; } code[j + 1] = x; }
      for (let i = lo; i < hi;) {
        const other = Math.floor(code[i] / 2); let up = 0, down = 0;
        while (i < hi && Math.floor(code[i] / 2) === other) { if (code[i] % 2) up++; else down++; i++; }
        open += up && down ? 2 * Math.abs(up - down) : up + down;
      }
    }
    return { tris: E / 3, open, volume: Math.abs(vol) };
  }
  function buildVectorSolid(cm, slot, W, H, project, height, embed, opts) {
    const { gx, gy, idx } = cm, mask = new Uint8Array(gx * gy);
    let any = false;
    for (let k = 0; k < gx * gy; k++) if (idx[k] === slot) { mask[k] = 1; any = true; }
    if (!any) return null;
    const cell = W / gx, eps = (opts.eps ?? 0.25) * cell;
    let loops = traceMask(mask, gx, gy).map(L => {
      let M = L.map(p => [(p[0] / gx - 0.5) * W, (0.5 - p[1] / gy) * H]).reverse();
      M = chaikin(M, opts.smoothEdges ?? 2);
      return decimate(M, eps);
    }).filter(L => L.length > 2 && Math.abs(area2(L)) > cell * cell * 0.4);
    if (!loops.length) return null;
    const { pts, tris } = triangulate(groupLoops(loops), opts.maxLen || 0);
    return solidFromTris(pts, tris,
      p => { const s = project(p[0], p[1]); return s ? [s.p[0] + s.n[0] * height, s.p[1] + s.n[1] * height, s.p[2] + s.n[2] * height] : null; },
      p => { const s = project(p[0], p[1]); return s ? [s.p[0] - s.n[0] * embed, s.p[1] - s.n[1] * embed, s.p[2] - s.n[2] * embed] : null; });
  }

  // ---------- distance fields on masks (outline plates, inset accents) ----------
  function edt1d(f, n, d, v, z) {
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  }
  // distance in pixels from every pixel to the nearest set pixel
  function edt(mask, w, h) {
    const INF = 1e20, out = new Float64Array(w * h);
    // down the columns: for a mask that is just the distance to the nearest set pixel above or below, found in two
    // sweeps that read the rows in memory order (Session 28: walking each column missed the cache on every pixel).
    // The squares come out exactly as the general method gave them, so nothing built from them moves.
    const run = new Float64Array(w).fill(INF);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) out[i] = run[x] = mask[i] ? 0 : run[x] + 1;
    run.fill(INF);
    for (let y = h - 1; y >= 0; y--) for (let x = 0, i = y * w; x < w; x++, i++) {
      const r = run[x] = mask[i] ? 0 : run[x] + 1, a = out[i] < r ? out[i] : r;
      out[i] = a >= INF ? INF : a * a;
    }
    const f = new Float64Array(w), d = new Float64Array(w), v = new Int32Array(w), z = new Float64Array(w + 1);
    for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) f[x] = out[o + x]; edt1d(f, w, d, v, z); for (let x = 0; x < w; x++) out[o + x] = Math.sqrt(d[x]); }
    return out;
  }
  function dilateMask(mask, w, h, r) {
    if (r <= 0) return Uint8Array.from(mask);
    const d = edt(mask, w, h), out = new Uint8Array(w * h);
    for (let i = 0; i < out.length; i++) out[i] = d[i] <= r ? 1 : 0;
    return out;
  }
  function erodeMask(mask, w, h, r) {
    const inv = new Uint8Array(w * h);
    for (let i = 0; i < inv.length; i++) inv[i] = mask[i] ? 0 : 1;
    const d = edt(inv, w, h), out = new Uint8Array(w * h);
    for (let i = 0; i < out.length; i++) out[i] = mask[i] && d[i] > r ? 1 : 0;
    return out;
  }
  // 4-connected components, for finding the dots on i and j
  function labelMask(mask, w, h) {
    const lab = new Int32Array(w * h).fill(-1), comps = [], stack = [];
    for (let s = 0; s < w * h; s++) {
      if (!mask[s] || lab[s] >= 0) continue;
      const id = comps.length, c = { id, area: 0, minX: w, maxX: 0, minY: h, maxY: 0, cx: 0, cy: 0 };
      lab[s] = id; stack.push(s);
      while (stack.length) {
        const p = stack.pop(), x = p % w, y = (p / w) | 0;
        c.area++; c.cx += x; c.cy += y;
        if (x < c.minX) c.minX = x; if (x > c.maxX) c.maxX = x;
        if (y < c.minY) c.minY = y; if (y > c.maxY) c.maxY = y;
        if (x > 0 && mask[p - 1] && lab[p - 1] < 0) { lab[p - 1] = id; stack.push(p - 1); }
        if (x < w - 1 && mask[p + 1] && lab[p + 1] < 0) { lab[p + 1] = id; stack.push(p + 1); }
        if (y > 0 && mask[p - w] && lab[p - w] < 0) { lab[p - w] = id; stack.push(p - w); }
        if (y < h - 1 && mask[p + w] && lab[p + w] < 0) { lab[p + w] = id; stack.push(p + w); }
      }
      c.cx /= c.area; c.cy /= c.area; comps.push(c);
    }
    return { lab, comps };
  }
  // mask (pixels, y down) -> polygons in millimetres, centred on the mask.
  // Default path: trace the zero level of the mask's signed distance field, which gives
  // smooth curves instead of pixel staircases. { stepped:true } keeps the old exact-pixel trace.
  function maskToPolys(mask, w, h, o) {
    if (o && o.stepped) return maskToPolysStepped(mask, w, h, o);
    const s = o.mmPerPx;
    // a light blur turns the hard pixel mask into a coverage field; its 0.5 level is a smooth
    // curve that sits where the pixel edge was, within a fraction of a pixel
    const f = blurMask(mask, w, h, o.blur ?? 1);
    // keep: a cell stays on its own side of the curve (the blur only rounds the stair steps), so a line two cells
    // wide is not thinned, nor a dot of a few cells lost (Session 34: a 3 x 3 dot, the dot on an i in a picture, was
    // lost, and a line two cells wide printed one and a half). A line or a gap one cell wide (the blur leaves it
    // under 0.4, or over 0.6) still goes: thinner than a nozzle, it would only print as a sliver
    if (o.keep) for (let i = 0; i < f.length; i++) { const v = f[i]; if (mask[i] ? v >= 0.4 : v <= 0.6) f[i] = mask[i] ? Math.max(v, 0.7) : Math.min(v, 0.3); }
    return fieldToPolys(f, w, h, {
      mmPerPx: s, iso: 0.5,
      eps: o.eps != null ? Math.min(o.eps, s * 0.6) : s * 0.3,
      minSeg: s * 0.4,
      minArea: o.minArea ?? s * s * 4,
      smooth: 0, closeEdges: o.closeEdges
    });
  }
  function maskToPolysStepped(mask, w, h, o) {
    const s = o.mmPerPx, eps = o.eps ?? s * 0.35, minArea = o.minArea ?? s * s * 6;
    const loops = traceMask(mask, w, h).map(L => {
      let M = L.map(p => [(p[0] - w / 2) * s, (h / 2 - p[1]) * s]).reverse();
      M = chaikin(M, o.smooth ?? 2);
      return decimate(M, eps);
    }).filter(L => L.length > 2 && Math.abs(area2(L)) > minArea);
    return loops.length ? groupLoops(loops) : [];
  }
  function extrudePolysAt(polys, y0, y1) {
    if (!polys.length) return null;
    const { pts, tris } = triangulate(polys, 0);
    return solidFromTris(pts, tris, p => [p[0], y1, -p[1]], p => [p[0], y0, -p[1]]);
  }
  // ---------- turned (revolved) solids: bobble heads, vases, knobs ----------
  function signedVolume(s) {
    const I = s.idx, P = s.pos; let v = 0;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      v += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6;
    }
    return v;
  }
  // profile: [[radius, y], ...] bottom to top. Radius 0 closes the surface on the axis.
  function revolve(profile, segs) {
    segs = segs || 96;
    const pos = [], ind = [], rings = [];
    for (const [r, y] of profile) {
      if (r <= 1e-6) { pos.push(0, y, 0); rings.push([pos.length / 3 - 1]); continue; }
      const ring = [];
      for (let s = 0; s < segs; s++) { const a = s / segs * Math.PI * 2; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); ring.push(pos.length / 3 - 1); }
      rings.push(ring);
    }
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], B = rings[i + 1];
      if (A.length === 1 && B.length === 1) continue;
      for (let s = 0; s < segs; s++) {
        const s2 = (s + 1) % segs;
        if (A.length === 1) ind.push(A[0], B[s2], B[s]);   // bottom apex winds opposite to the wall above it
        else if (B.length === 1) ind.push(A[s], A[s2], B[0]);
        else ind.push(A[s], A[s2], B[s2], A[s], B[s2], B[s]);
      }
    }
    const cap = (ring, y, top) => {
      pos.push(0, y, 0); const c = pos.length / 3 - 1;
      for (let s = 0; s < segs; s++) { const s2 = (s + 1) % segs; if (top) ind.push(c, ring[s], ring[s2]); else ind.push(c, ring[s2], ring[s]); }
    };
    if (rings[0].length > 1) cap(rings[0], profile[0][1], false);
    if (rings[rings.length - 1].length > 1) cap(rings[rings.length - 1], profile[profile.length - 1][1], true);
    const solid = { pos: new Float32Array(pos), idx: new Uint32Array(ind) };
    if (signedVolume(solid) < 0) for (let i = 0; i < solid.idx.length; i += 3) { const t = solid.idx[i + 1]; solid.idx[i + 1] = solid.idx[i + 2]; solid.idx[i + 2] = t; }
    return solid;
  }

  // Closed-loop turning: the profile is a closed outline in the (radius, y) half plane, so a
  // shape can have a bore, a hollow wall or a torus section. Points at radius 0 collapse to a pole.
  function revolveLoop(profile, segs) {
    segs = segs || 96;
    const n = profile.length, pos = [], ind = [];
    const ring = new Int32Array(n * segs).fill(-1), pole = new Int32Array(n).fill(-1);
    const vert = (i, j) => {
      const [r, y] = profile[i];
      if (r <= 1e-6) { if (pole[i] < 0) { pos.push(0, y, 0); pole[i] = pos.length / 3 - 1; } return pole[i]; }
      const k = i * segs + (j % segs);
      if (ring[k] < 0) { const a = (j % segs) / segs * Math.PI * 2; pos.push(Math.cos(a) * r, y, Math.sin(a) * r); ring[k] = pos.length / 3 - 1; }
      return ring[k];
    };
    for (let i = 0; i < n; i++) {
      const i2 = (i + 1) % n;
      if (profile[i][0] <= 1e-6 && profile[i2][0] <= 1e-6) continue;   // segment lying on the axis
      for (let j = 0; j < segs; j++) {
        const a = vert(i, j), b = vert(i2, j), c = vert(i2, j + 1), d = vert(i, j + 1);
        if (a !== b && b !== c && a !== c) ind.push(a, b, c);
        if (a !== c && c !== d && a !== d) ind.push(a, c, d);
      }
    }
    let solid = { pos: new Float32Array(pos), idx: new Uint32Array(ind) };
    if (signedVolume(solid) < 0) {
      const idx = solid.idx;
      for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    }
    return solid;
  }

  // Tube swept along a 3D polyline with parallel-transport frames: springs, coils, wires.
  function sweepTube(path, radius, segs, caps) {
    segs = segs || 16;
    const n = path.length;
    if (n < 2) return null;
    const pos = [], ind = [];
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    let tan = norm(sub(path[1], path[0]));
    let up = Math.abs(tan[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let u = norm(cross(up, tan)), v = cross(tan, u);
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        const t2 = norm(sub(path[Math.min(i + 1, n - 1)], path[i - 1]));
        const d = dot(u, t2);
        u = norm([u[0] - t2[0] * d, u[1] - t2[1] * d, u[2] - t2[2] * d]);
        v = cross(t2, u); tan = t2;
      }
      for (let j = 0; j < segs; j++) {
        const a = j / segs * Math.PI * 2, c = Math.cos(a) * radius, s = Math.sin(a) * radius;
        pos.push(path[i][0] + u[0] * c + v[0] * s, path[i][1] + u[1] * c + v[1] * s, path[i][2] + u[2] * c + v[2] * s);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < segs; j++) {
      const a = i * segs + j, b = i * segs + (j + 1) % segs, c = (i + 1) * segs + (j + 1) % segs, d = (i + 1) * segs + j;
      ind.push(a, b, c, a, c, d);
    }
    if (caps !== false) {
      const c0 = pos.length / 3; pos.push(path[0][0], path[0][1], path[0][2]);
      const c1 = pos.length / 3; pos.push(path[n - 1][0], path[n - 1][1], path[n - 1][2]);
      for (let j = 0; j < segs; j++) {
        ind.push(c0, (j + 1) % segs, j);
        ind.push(c1, (n - 1) * segs + j, (n - 1) * segs + (j + 1) % segs);
      }
    }
    let solid = { pos: new Float32Array(pos), idx: new Uint32Array(ind) };
    if (signedVolume(solid) < 0) {
      const idx = solid.idx;
      for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    }
    return solid;
  }

  // ---------- sub-pixel contours ----------
  // Marching squares over a scalar field with linear interpolation along cell edges, so the
  // outline follows the real curve instead of stepping around whole pixels.
  function traceField(f, w, h, iso, closeEdges) {
    // A region that reaches the edge of the grid gives chains that run off it, and closing such
    // a chain with a straight line cuts across the shape when it leaves and re-enters the grid
    // more than once (a name plate clipped by its canvas became three crossed fragments).
    // With closeEdges, when any border node is inside, trace a copy with a ring of outside nodes
    // around it: every region is then closed along the grid's edge, half a node outside the last
    // inside node (a pixel's outer edge). It is opt-in: a picture's background covers its border,
    // and the decals rely on such a region having no outline of its own (so it is dropped).
    let edge = false;
    if (closeEdges) {
      for (let i = 0; i < w && !edge; i++) edge = f[i] >= iso || f[(h - 1) * w + i] >= iso;
      for (let j = 0; j < h && !edge; j++) edge = f[j * w] >= iso || f[j * w + w - 1] >= iso;
    }
    if (edge && w > 1 && h > 1) {
      const W = w + 2, H = h + 2, g = new (f.constructor === Array ? Float64Array : f.constructor)(W * H);
      const out = v => v >= iso ? iso - Math.max(v - iso, 1e-4) : v;   // mirrored about the level
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const si = Math.min(w - 1, Math.max(0, i - 1)), sj = Math.min(h - 1, Math.max(0, j - 1)), v = f[sj * w + si];
        g[j * W + i] = i === 0 || j === 0 || i === W - 1 || j === H - 1 ? out(v) : v;
      }
      const loops = traceField(g, W, H, iso);
      for (const L of loops) for (const p of L) { p[0] -= 1; p[1] -= 1; }
      return loops;
    }
    // every crossing lies on one grid edge: id 2k for the edge from node k to its right-hand
    // neighbour, 2k + 1 for the edge down to the node below. Chaining by edge id is exact and much
    // faster than matching rounded coordinates.
    const segA = [], segB = [];
    const pt = id => {
      const k = id >> 1, i = k % w, j = (k - i) / w, v0 = f[k];
      if (id & 1) { const v1 = f[k + w], t = (iso - v0) / ((v1 - v0) || 1e-9); return [i + 0.5, j + 0.5 + t]; }
      const v1 = f[k + 1], t = (iso - v0) / ((v1 - v0) || 1e-9); return [i + 0.5 + t, j + 0.5];
    };
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const k = j * w + i, v00 = f[k], v10 = f[k + 1], v11 = f[k + w + 1], v01 = f[k + w];
      const c = (v00 >= iso ? 1 : 0) | (v10 >= iso ? 2 : 0) | (v11 >= iso ? 4 : 0) | (v01 >= iso ? 8 : 0);
      if (c === 0 || c === 15) continue;
      const top = 2 * k, right = 2 * (k + 1) + 1, bottom = 2 * (k + w), left = 2 * k + 1;
      const amb = (v00 + v10 + v11 + v01) / 4 >= iso;
      switch (c) {
        case 1: case 14: segA.push(left); segB.push(top); break;
        case 2: case 13: segA.push(top); segB.push(right); break;
        case 3: case 12: segA.push(left); segB.push(right); break;
        case 4: case 11: segA.push(right); segB.push(bottom); break;
        case 6: case 9: segA.push(top); segB.push(bottom); break;
        case 7: case 8: segA.push(bottom); segB.push(left); break;
        case 5: if (amb) { segA.push(left, right); segB.push(top, bottom); } else { segA.push(left, top); segB.push(bottom, right); } break;
        case 10: if (amb) { segA.push(top, bottom); segB.push(right, left); } else { segA.push(top, right); segB.push(left, bottom); } break;
      }
    }
    // Which side of a loop is filled: every crossing lies on a grid edge with one node inside, so the
    // side the filled region is on can be read off the geometry. (Sampling one node next to the
    // contour misreads it when that node sits exactly on the level, e.g. on a straight clip line.)
    const orient = ids => {
      const L = ids.map(pt), n = L.length, area = area2(L);
      let filled = true;
      for (let m = 0; m < n; m++) {
        const id = ids[m], k = id >> 1, i = k % w, j = (k - i) / w, down = id & 1, aIn = f[k] >= iso;
        const nx = (aIn ? i : i + (down ? 0 : 1)) + 0.5, ny = (aIn ? j : j + (down ? 1 : 0)) + 0.5;
        const P = L[m], Q = L[(m + 1) % n], dx = Q[0] - P[0], dy = Q[1] - P[1];
        const c = dx * (ny - P[1]) - dy * (nx - P[0]);
        if (Math.abs(c) > 1e-9) { filled = (c > 0) === (area > 0); break; }
      }
      if (filled ? area < 0 : area > 0) L.reverse();
      return L;
    };
    // a chain that runs off the edge of the grid is not a loop, so it has no inside of its own:
    // keep the old rule for those and sample the field at a point just inside the chain
    const sample = (x, y) => {
      const xi = Math.max(0, Math.min(w - 1, Math.round(x - 0.5))), yi = Math.max(0, Math.min(h - 1, Math.round(y - 0.5)));
      return f[yi * w + xi];
    };
    const sampled = L => {
      let p = null;
      for (let k = 0; k < L.length && !p; k++) {
        const y = (L[k][1] + L[(k + 1) % L.length][1]) / 2 + 1e-3, xs = [];
        for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
          const a = L[i], b = L[j];
          if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
        if (xs.length >= 2) { xs.sort((m, n) => m - n); p = [(xs[0] + xs[1]) / 2, y]; }
      }
      const filled = p ? sample(p[0], p[1]) >= iso : true, area = area2(L);
      if (filled ? area < 0 : area > 0) L.reverse();
      return L;
    };
    // chain the segments into closed loops (each edge is shared by at most two segments)
    const n = segA.length, ends = new Map();
    const note = (e, s) => { const a = ends.get(e); if (a === undefined) ends.set(e, s); else if (typeof a === "number") ends.set(e, [a, s]); else a.push(s); };
    for (let s = 0; s < n; s++) { note(segA[s], s); note(segB[s], s); }
    const used = new Uint8Array(n), loops = [];
    for (let s0 = 0; s0 < n; s0++) {
      if (used[s0]) continue;
      used[s0] = 1;
      const first = segA[s0], ids = [first, segB[s0]];
      for (let guard = 0; guard < n + 4; guard++) {
        const tail = ids[ids.length - 1], list = ends.get(tail);
        let next = -1;
        if (typeof list === "number") { if (!used[list]) next = list; }
        else if (list) for (const idx of list) if (!used[idx]) { next = idx; break; }
        if (next < 0) break;
        used[next] = 1;
        ids.push(segA[next] === tail ? segB[next] : segA[next]);
        if (ids[ids.length - 1] === first) break;
      }
      if (ids.length > 3) {
        const closed = ids[ids.length - 1] === first;
        if (closed) ids.pop();
        loops.push(closed ? orient(ids) : sampled(ids.map(pt)));
      }
    }
    return loops;
  }
  // signed distance in pixels: positive inside the mask, negative outside.
  // Tracing it at iso -r grows the shape by r, at +r it shrinks by r, both smoothly.
  function signedDistanceField(mask, w, h) {
    const inv = new Uint8Array(w * h);
    for (let i = 0; i < inv.length; i++) inv[i] = mask[i] ? 0 : 1;
    const dOut = edt(mask, w, h), dIn = edt(inv, w, h), s = new Float32Array(w * h);
    for (let i = 0; i < s.length; i++) s[i] = mask[i] ? dIn[i] : -dOut[i];
    return s;
  }
  // field (pixels, y down) -> polygons in millimetres, centred on the field
  function fieldToPolys(f, w, h, o) {
    const s = o.mmPerPx, iso = o.iso ?? 0.5;
    const eps = o.eps ?? s * 0.25, minArea = o.minArea ?? s * s * 4, minSeg = o.minSeg ?? s * 0.35;
    let loops = traceField(f, w, h, iso, o.closeEdges).map(L => {
      let M = L.map(p => [(p[0] - w / 2) * s, (h / 2 - p[1]) * s]).reverse();
      if (o.smooth) M = chaikin(M, o.smooth);
      M = decimate(M, eps);
      // drop micro-segments: a slicer stutters on a run of 0.01 mm moves
      const out = [M[0]];
      for (let i = 1; i < M.length; i++) {
        const p = M[i], q = out[out.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= minSeg) out.push(p);
      }
      return out.length > 3 ? out : M;
    }).filter(L => L.length > 2 && Math.abs(area2(L)) > minArea);
    return loops.length ? groupLoops(loops) : [];
  }
  // separable box blur, applied twice (close to a Gaussian); returns a 0..1 field
  function blurMask(mask, w, h, r) {
    let a = new Float32Array(w * h);
    for (let i = 0; i < a.length; i++) a[i] = mask[i] ? 1 : 0;
    if (!r) return a;
    const tmp = new Float32Array(w * h), n = 2 * r + 1;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) {
        let acc = 0;
        for (let x = -r; x <= r; x++) acc += a[y * w + Math.min(w - 1, Math.max(0, x))];
        for (let x = 0; x < w; x++) {
          tmp[y * w + x] = acc / n;
          acc += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)];
        }
      }
      for (let x = 0; x < w; x++) {
        let acc = 0;
        for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
        for (let y = 0; y < h; y++) {
          a[y * w + x] = acc / n;
          acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
        }
      }
    }
    return a;
  }
  // alpha channel of a canvas as a 0..1 coverage field: the font's own anti-aliasing
  function coverageField(data, w, h) {
    const f = new Float32Array(w * h);
    for (let i = 0; i < f.length; i++) f[i] = data[i * 4 + 3] / 255;
    return f;
  }

  // ---------- perspective correction ----------
  // Solve the 3x3 homography H (h33 = 1) that maps each point a[i] onto b[i], for four pairs.
  function homography(a, b) {
    const M = [], v = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = a[i], [u, w] = b[i];
      M.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); v.push(u);
      M.push([0, 0, 0, x, y, 1, -w * x, -w * y]); v.push(w);
    }
    // Gaussian elimination with partial pivoting
    for (let c = 0; c < 8; c++) {
      let piv = c;
      for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-12) return null;
      [M[c], M[piv]] = [M[piv], M[c]]; [v[c], v[piv]] = [v[piv], v[c]];
      for (let r = 0; r < 8; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k < 8; k++) M[r][k] -= f * M[c][k];
        v[r] -= f * v[c];
      }
    }
    const h = v.map((val, i) => val / M[i][i]);
    return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }
  function applyH(H, x, y) {
    const d = H[6] * x + H[7] * y + H[8];
    return [(H[0] * x + H[1] * y + H[2]) / d, (H[3] * x + H[4] * y + H[5]) / d];
  }
  // Warp an RGBA image so the quad (tl, tr, br, bl) becomes an outW x outH rectangle (bilinear).
  function warpQuad(data, w, h, quad, outW, outH) {
    const Hm = homography([[0, 0], [outW, 0], [outW, outH], [0, outH]], quad);
    if (!Hm) return null;
    const out = new Uint8ClampedArray(outW * outH * 4);
    for (let y = 0; y < outH; y++) for (let x = 0; x < outW; x++) {
      const [sx, sy] = applyH(Hm, x + 0.5, y + 0.5);
      const fx = sx - 0.5, fy = sy - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
      const o = (y * outW + x) * 4;
      for (let k = 0; k < 4; k++) {
        const s = (xx, yy) => data[(Math.min(h - 1, Math.max(0, yy)) * w + Math.min(w - 1, Math.max(0, xx))) * 4 + k];
        out[o + k] = (s(x0, y0) * (1 - tx) + s(x0 + 1, y0) * tx) * (1 - ty) + (s(x0, y0 + 1) * (1 - tx) + s(x0 + 1, y0 + 1) * tx) * ty;
      }
    }
    return out;
  }
  // Corners of the biggest roughly rectangular blob in a mask (a sheet of paper): extremes of x+y and x-y.
  function quadCorners(mask, w, h) {
    let tl = null, br = null, tr = null, bl = null, a = Infinity, b = -Infinity, c = -Infinity, d = Infinity;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      const s = x + y, t = x - y;
      if (s < a) { a = s; tl = [x, y]; }
      if (s > b) { b = s; br = [x + 1, y + 1]; }
      if (t > c) { c = t; tr = [x + 1, y]; }
      if (t < d) { d = t; bl = [x, y + 1]; }
    }
    return tl ? [tl, tr, br, bl] : null;
  }

  // Refine rough sheet corners to sub-pixel accuracy: trace the sheet's outline sub-pixel, give each
  // outline point to the nearest edge (skipping the rounded-off corner regions), fit a straight line to
  // each edge by total least squares, and intersect neighbouring lines.
  function refineQuad(mask, w, h, quad) {
    const loops = traceField(blurMask(mask, w, h, 1), w, h, 0.5);
    if (!loops.length) return quad;
    const outline = loops.reduce((a, b) => (Math.abs(area2(b)) > Math.abs(area2(a)) ? b : a));
    const diag = Math.hypot(w, h), edges = [[], [], [], []];
    for (const p of outline) {
      let best = -1, bd = Infinity, bt = 0;
      for (let e = 0; e < 4; e++) {
        const a = quad[e], b = quad[(e + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
        const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2;
        const qx = a[0] + dx * t, qy = a[1] + dy * t, d = Math.hypot(p[0] - qx, p[1] - qy);
        if (d < bd) { bd = d; best = e; bt = t; }
      }
      if (best >= 0 && bt > 0.08 && bt < 0.92 && bd < diag * 0.03) edges[best].push(p);
    }
    const lines = edges.map(pts => {
      if (pts.length < 6) return null;
      let mx = 0, my = 0; pts.forEach(p => { mx += p[0]; my += p[1]; }); mx /= pts.length; my /= pts.length;
      let sxx = 0, sxy = 0, syy = 0;
      pts.forEach(p => { const x = p[0] - mx, y = p[1] - my; sxx += x * x; sxy += x * y; syy += y * y; });
      const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy);            // direction of largest spread
      return { p: [mx, my], d: [Math.cos(ang), Math.sin(ang)] };
    });
    if (lines.some(l => !l)) return quad;
    const meet = (A, B) => {
      const den = A.d[0] * B.d[1] - A.d[1] * B.d[0];
      if (Math.abs(den) < 1e-9) return null;
      const t = ((B.p[0] - A.p[0]) * B.d[1] - (B.p[1] - A.p[1]) * B.d[0]) / den;
      return [A.p[0] + A.d[0] * t, A.p[1] + A.d[1] * t];
    };
    // corner i sits where edge i-1 (arriving) meets edge i (leaving)
    const out = [0, 1, 2, 3].map(i => meet(lines[(i + 3) % 4], lines[i]));
    if (out.some(c => !c || Math.hypot(c[0] - quad[out.indexOf(c)][0], c[1] - quad[out.indexOf(c)][1]) > diag * 0.05)) return quad;
    return out;
  }

  // ---------- edge-to-edge size of a traced outline ----------
  // A bounding box is set by the few outermost points, so jagged or noisy edges inflate it.
  // This measures the way calipers do: find the outline's own axes (minimum-area rectangle),
  // fit a straight line to each flat side (total least squares over points sampled evenly by
  // arc length, corners skipped), and measure between opposite lines. A side that is not
  // straight falls back to its outermost point. res is the tracing resolution in outline units
  // per pixel; it sets how far an edge may wander and still count as one straight side.
  function convexHull(pts) {
    const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (P.length < 3) return P;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const p of P) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  function fitDimensions(ring, opts) {
    const o = opts || {}, res = o.res || 1;
    if (!ring || ring.length < 3) return null;
    let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    ring.forEach(([x, y]) => { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); });
    const bbox = { width: bx1 - bx0, height: by1 - by0 };
    // samples evenly spaced along the outline, each with its local direction
    const step = Math.max(res * 0.25, Math.hypot(bbox.width, bbox.height) / 4000), S = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-12) continue;
      const n = Math.max(1, Math.ceil(L / step)), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; S.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, dx, dy, L / n]); }
    }
    // minimum-area rectangle: one side lies along a convex-hull edge. Keep the angle within
    // +-45 degrees so "width" stays the direction nearest the picture's horizontal.
    const hull = convexHull(ring);
    let best = null;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[i], b = hull[(i + 1) % hull.length];
      let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      ang = ang - Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
      const c = Math.cos(ang), s = Math.sin(ang);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (const p of hull) { const u = p[0] * c + p[1] * s, v = -p[0] * s + p[1] * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const A = (u1 - u0) * (v1 - v0);
      if (!best || A < best.A - 1e-9) best = { A, ang };
    }
    const measure = ang => {
      const c = Math.cos(ang), s = Math.sin(ang);
      const Q = S.map(([x, y, dx, dy, wt]) => [x * c + y * s, -x * s + y * c, dx * c + dy * s, -dx * s + dy * c, wt]);
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      Q.forEach(q => { u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); });
      const band0 = Math.max(res * 4, 0.01 * Math.max(u1 - u0, v1 - v0));
      // side: axis 0 = left/right (constant u), 1 = bottom/top (constant v); sign -1 = low side
      const side = (axis, sign) => {
        const ext = axis === 0 ? (sign < 0 ? u0 : u1) : (sign < 0 ? v0 : v1);
        const along = axis === 0 ? [v0, v1] : [u0, u1], len = along[1] - along[0], trim = len * 0.08;
        const pick = (near) => Q.filter(q => {
          const n = axis === 0 ? q[0] : q[1], t = axis === 0 ? q[1] : q[0], dn = axis === 0 ? q[2] : q[3];
          return near(n, t) && t > along[0] + trim && t < along[1] - trim && Math.abs(dn) < 0.5;   // running along the side
        });
        const fit = pts => {                                  // weighted TLS line, in (along, normal) coordinates
          let W = 0, mt = 0, mn = 0;
          pts.forEach(q => { const t = axis === 0 ? q[1] : q[0], n = axis === 0 ? q[0] : q[1]; W += q[4]; mt += q[4] * t; mn += q[4] * n; });
          mt /= W; mn /= W;
          let stt = 0, stn = 0, snn = 0;
          pts.forEach(q => { const t = (axis === 0 ? q[1] : q[0]) - mt, n = (axis === 0 ? q[0] : q[1]) - mn; stt += q[4] * t * t; stn += q[4] * t * n; snn += q[4] * n * n; });
          const th = 0.5 * Math.atan2(2 * stn, stt - snn), slope = Math.abs(Math.cos(th)) > 1e-9 ? Math.tan(th) : 0;
          let r2 = 0; pts.forEach(q => { const t = axis === 0 ? q[1] : q[0], n = axis === 0 ? q[0] : q[1], e = (n - mn - slope * (t - mt)) * Math.cos(th); r2 += q[4] * e * e; });
          return { mt, mn, slope, rms: Math.sqrt(r2 / W), W };
        };
        let pts = pick(n => Math.abs(n - ext) <= band0);
        let span = 0, line = null;
        for (let it = 0; it < 3 && pts.length >= 8; it++) {
          line = fit(pts);
          const tol = Math.max(res * 1.5, line.rms * 3);
          pts = pick((n, t) => Math.abs(n - (line.mn + line.slope * (t - line.mt))) <= tol);
        }
        if (pts.length >= 8) {
          line = fit(pts);
          let t0 = Infinity, t1 = -Infinity; pts.forEach(q => { const t = axis === 0 ? q[1] : q[0]; t0 = Math.min(t0, t); t1 = Math.max(t1, t); });
          let cov = 0; pts.forEach(q => { cov += q[4]; });
          span = Math.min(t1 - t0, cov);
        }
        // a flat side leaves no bow: fit n = a + b t + c t^2 and measure the sag over the fitted span
        let sag = Infinity;
        if (line) {
          let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, r0 = 0, r1 = 0, r2 = 0;
          pts.forEach(q => { const t = (axis === 0 ? q[1] : q[0]) - line.mt, n = (axis === 0 ? q[0] : q[1]) - line.mn, wt = q[4];
            s0 += wt; s1 += wt * t; s2 += wt * t * t; s3 += wt * t * t * t; s4 += wt * t * t * t * t; r0 += wt * n; r1 += wt * n * t; r2 += wt * n * t * t; });
          const det3 = (a, b, c, d, e, f, g, h, i) => a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
          const D = det3(s0, s1, s2, s1, s2, s3, s2, s3, s4);
          if (Math.abs(D) > 1e-18) { const cc = det3(s0, s1, r0, s1, s2, r1, s2, s3, r2) / D; sag = Math.abs(cc) * span * span / 4; }
        }
        const straight = !!line && pts.length >= 8 && span >= len * 0.25 && Math.abs(line.slope) < 0.05 && sag <= Math.max(res * 0.5, len * 0.0015);
        if (o.debug) o.debug.push({ axis, sign, n: pts.length, span: +span.toFixed(2), len: +len.toFixed(2), rms: line && +line.rms.toFixed(4), sag: +sag.toFixed(4), straight });
        return { straight, ext, line: straight ? line : null, span };
      };
      const across = (lo, hi, mid) => {
        if (!lo.straight || !hi.straight) {
          const a = lo.straight ? lo.line.mn + lo.line.slope * (mid - lo.line.mt) : lo.ext;
          const b = hi.straight ? hi.line.mn + hi.line.slope * (mid - hi.line.mt) : hi.ext;
          return b - a;
        }
        // average the gap measured at each fitted side's own centre, corrected for tilt
        const at = (L, t) => L.mn + L.slope * (t - L.mt);
        const g1 = at(hi.line, lo.line.mt) - lo.line.mn, g2 = hi.line.mn - at(lo.line, hi.line.mt);
        const sl = (lo.line.slope + hi.line.slope) / 2;
        return ((g1 + g2) / 2) / Math.sqrt(1 + sl * sl);
      };
      const L = side(0, -1), R = side(0, 1), B = side(1, -1), T = side(1, 1);
      return { width: across(L, R, (v0 + v1) / 2), height: across(B, T, (u0 + u1) / 2), sides: { left: L.straight, right: R.straight, bottom: B.straight, top: T.straight },
        extentW: u1 - u0, extentH: v1 - v0 };
    };
    let m = measure(best ? best.ang : 0), ang = best ? best.ang : 0;
    const anyFlat = s => s.left || s.right || s.bottom || s.top;
    if (!anyFlat(m.sides) && ang !== 0) { m = measure(0); ang = 0; }      // nothing straight: keep the picture's axes
    return { width: m.width, height: m.height, angle: ang * 180 / Math.PI, sides: m.sides,
      fittedW: m.sides.left && m.sides.right, fittedH: m.sides.bottom && m.sides.top,
      extentW: m.extentW, extentH: m.extentH, bboxW: bbox.width, bboxH: bbox.height };
  }

  // ---------- CAD outlines ----------
  // polygons in mm -> an SVG a CAD program or laser cutter will open at true size
  function outlineSVG(polys, title) {
    let mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity;
    polys.forEach(p => [p.outer, ...p.holes].forEach(L => L.forEach(([x, y]) => {
      mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y);
    })));
    const W = mxx - mnx, H = mxy - mny;
    const path = L => "M" + L.map(([x, y]) => f(x - mnx) + " " + f(mxy - y)).join("L") + "Z";
    const body = polys.map(p => '<path d="' + [p.outer, ...p.holes].map(path).join(" ") + '"/>').join("\n  ");
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + f(W) + 'mm" height="' + f(H) +
      'mm" viewBox="0 0 ' + f(W) + " " + f(H) + '">\n <title>' + esc(title || "outline") + '</title>\n <g fill="none" stroke="#000" stroke-width="0.1" fill-rule="evenodd">\n  ' +
      body + "\n </g>\n</svg>\n";
  }
  // polygons in mm -> a minimal ASCII DXF (closed POLYLINEs), which every CAD program imports
  function outlineDXF(polys) {
    const L = ["0", "SECTION", "2", "HEADER", "9", "$INSUNITS", "70", "4", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"];
    const loop = pts => {
      L.push("0", "POLYLINE", "8", "OUTLINE", "66", "1", "70", "1");
      pts.forEach(([x, y]) => L.push("0", "VERTEX", "8", "OUTLINE", "10", f(x), "20", f(y), "30", "0"));
      L.push("0", "SEQEND", "8", "OUTLINE");
    };
    polys.forEach(p => { loop(p.outer); p.holes.forEach(loop); });
    L.push("0", "ENDSEC", "0", "EOF");
    return L.join("\r\n") + "\r\n";
  }

  // ---------- plastic canvas: a sheet perforated with a grid of square holes ----------
  function transformSolid(s, scale, dx, dy, dz) {
    if (!s) return null;
    const p = new Float32Array(s.pos.length);
    for (let i = 0; i < p.length; i += 3) {
      p[i] = s.pos[i] * scale + (dx || 0);
      p[i + 1] = s.pos[i + 1] * scale + (dy || 0);
      p[i + 2] = s.pos[i + 2] * scale + (dz || 0);
    }
    return { pos: p, idx: s.idx };
  }
  // mirror across the YZ plane; winding is reversed so the solid stays outward facing
  function mirrorSolid(s) {
    if (!s) return null;
    const p = new Float32Array(s.pos), idx = new Uint32Array(s.idx);
    for (let i = 0; i < p.length; i += 3) p[i] = -p[i];
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    return { pos: p, idx };
  }
  function solidBounds(s) {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < s.pos.length; i += 3) for (let k = 0; k < 3; k++) {
      const v = s.pos[i + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v;
    }
    return { mn, mx, size: [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]] };
  }
  function mirrorMaskX(mask, w, h) {
    const out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = mask[y * w + (w - 1 - x)];
    return out;
  }
  function insideRing(ring) {
    return (x, y) => {
      let hit = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[i], b = ring[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
      }
      return hit;
    };
  }
  function perforate(outer, pitch, bar) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of outer) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    const inside = insideRing(outer), hole = Math.max(0.4, pitch - bar), holes = [];
    const nx = Math.max(1, Math.floor((maxX - minX - bar) / pitch)), ny = Math.max(1, Math.floor((maxY - minY - bar) / pitch));
    const x0 = (minX + maxX) / 2 - (nx - 1) * pitch / 2, y0 = (minY + maxY) / 2 - (ny - 1) * pitch / 2;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cx = x0 + i * pitch, cy = y0 + j * pitch, h = hole / 2, m = h + bar * 0.5;
      if (!inside(cx - m, cy - m) || !inside(cx + m, cy - m) || !inside(cx + m, cy + m) || !inside(cx - m, cy + m)) continue;
      holes.push([[cx - h, cy - h], [cx + h, cy - h], [cx + h, cy + h], [cx - h, cy + h]]);
    }
    return { holes, nx, ny, pitch, x0, y0 };
  }

  // ---------- pixel / mosaic snapping (cross stitch squares) ----------
  function snapToGrid(cm, cells) {
    const { gx, gy, idx } = cm, out = new Int8Array(idx.length);
    const step = Math.max(1, Math.round(gx / Math.max(2, cells)));
    for (let by = 0; by < gy; by += step) for (let bx = 0; bx < gx; bx += step) {
      const tally = new Map();
      for (let y = by; y < Math.min(gy, by + step); y++) for (let x = bx; x < Math.min(gx, bx + step); x++) {
        const v = idx[y * gx + x]; tally.set(v, (tally.get(v) || 0) + 1);
      }
      let best = -1, bc = -1;
      for (const [v, n] of tally) if (n > bc) { bc = n; best = v; }
      for (let y = by; y < Math.min(gy, by + step); y++) for (let x = bx; x < Math.min(gx, bx + step); x++) out[y * gx + x] = best;
    }
    return { gx, gy, idx: out, lum: cm.lum, cell: step };
  }

  // 2D frame is (x, -z) so that (a1, a2, +Y) is right-handed.
  function extrudePolys(polys, thickness) {
    const { pts, tris } = triangulate(polys, 0);
    return solidFromTris(pts, tris, p => [p[0], thickness, -p[1]], p => [p[0], 0, -p[1]]);
  }
  // How many straight sides a circle of radius r needs to stay within tol of the true curve (Session 71, the engine's
  // fifth step: curves divided by how far they may stray, not a fixed count): never fewer than min, at most 720.
  // 0.025 mm is a sixteenth of a 0.4 mm nozzle, below what a print shows; a 3 mm hole keeps its 32 sides, a 120 mm fan
  // opening gets 110 where it had 48 (0.13 mm off the circle between corners).
  const SEG_TOL = 0.025;
  function segsFor(r, min, tol) {
    const t = tol || SEG_TOL, m = Math.max(3, min | 0 || 8);
    if (!(r > t)) return m;
    return Math.max(m, Math.min(720, Math.ceil(Math.PI / Math.acos(1 - t / r))));
  }
  function ringCircle(r, segs, cw) {
    const L = []; for (let i = 0; i < segs; i++) { const a = (cw ? -i : i) / segs * Math.PI * 2; L.push([Math.cos(a) * r, Math.sin(a) * r]); } return L;
  }
  function ringRect(w, h, r, segs) {
    r = Math.max(0, Math.min(r, Math.min(w, h) / 2 - 0.01));
    const hw = w / 2 - r, hh = h / 2 - r, L = [];
    const corner = (cx, cy, a0) => { for (let i = 0; i <= segs; i++) { const a = a0 + (i / segs) * Math.PI / 2; L.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    if (r <= 0.01) return [[hw, -hh], [hw, hh], [-hw, hh], [-hw, -hh]];
    corner(hw, -hh, -Math.PI / 2); corner(hw, hh, 0); corner(-hw, hh, Math.PI / 2); corner(-hw, -hh, Math.PI);
    return L;
  }
  function ringStar(points, R, r) {
    const L = []; for (let i = 0; i < points * 2; i++) { const a = Math.PI / 2 + i * Math.PI / points, rad = i % 2 ? r : R; L.push([Math.cos(a) * rad, Math.sin(a) * rad]); } return L;
  }
  function ringPoly(n, R, rot) { const L = []; for (let i = 0; i < n; i++) { const a = (rot || 0) + i / n * Math.PI * 2; L.push([Math.cos(a) * R, Math.sin(a) * R]); } return L; }
  function ringHeart(R, segs) {
    const L = []; for (let i = 0; i < segs; i++) {
      const t = i / segs * Math.PI * 2, x = 16 * Math.sin(t) ** 3;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      L.push([-x * R / 17, y * R / 17]);
    } return L;
  }
  function mergeSolids(list) {
    list = list.filter(Boolean);
    if (!list.length) return null;
    let vc = 0, ic = 0; list.forEach(m => { vc += m.pos.length; ic += m.idx.length; });
    const pos = new Float32Array(vc), idx = new Uint32Array(ic); let vo = 0, io = 0;
    list.forEach(m => { pos.set(m.pos, vo); for (let i = 0; i < m.idx.length; i++) idx[io + i] = m.idx[i] + vo / 3; vo += m.pos.length; io += m.idx.length; });
    if (!list.some(m => m.paint)) return { pos, idx };
    const paint = new Uint8Array(ic / 3).fill(255); let to = 0;          // painted triangles keep their colour
    list.forEach(m => { if (m.paint) paint.set(m.paint, to); to += m.idx.length / 3; });
    return { pos, idx, paint };
  }

  /* A closed solid cut in two by a plane, each half closed again (Session 40: a project box split into parts that
     screw together). axis 0, 1 or 2 (x, y, z), at: where along it. Returns { below, above }, null for an empty half.
     Every triangle that crosses the plane is split; a new corner is made once per edge it lies on, so both halves
     share it and stay watertight. The cut's outline is walked from the split triangles into loops, which are filled
     with earcut: the loops turning the same way as the biggest are outlines, the rest holes in the smallest outline
     round them. Works without Manifold (nothing to download) on any closed mesh, several shells at once, as long as
     the shells do not overlap. A corner exactly on the plane counts as above it: callers keep the plane off corners
     (planeClear). A painted solid keeps each triangle's paint; the cut faces are left unpainted. */
  function splitSolid(s, axis, at) {
    const P = s.pos, I = s.idx, nv = P.length / 3, d = new Float64Array(nv);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < nv; i++) { d[i] = P[i * 3 + axis] - at; if (d[i] < lo) lo = d[i]; if (d[i] > hi) hi = d[i]; }
    if (hi <= 1e-7) return { below: s, above: null };
    if (lo >= -1e-7) return { below: null, above: s };
    const pos = Array.from(P), cut = new Map(), tb = [], ta = [], pb = [], pa = [], seg = [], paint = s.paint || null;
    const X = (a, b) => {                                // the corner where edge a-b crosses, made once per edge
      if (a > b) { const t = a; a = b; b = t; }
      const key = a * nv + b; let v = cut.get(key);
      if (v === undefined) {
        const t = d[a] / (d[a] - d[b]); v = pos.length / 3;
        for (let k = 0; k < 3; k++) pos.push(k === axis ? at : P[a * 3 + k] + (P[b * 3 + k] - P[a * 3 + k]) * t);
        cut.set(key, v);
      }
      return v;
    };
    for (let t = 0; t < I.length; t += 3) {
      const v = [I[t], I[t + 1], I[t + 2]], up = v.map(i => d[i] >= 0), c = paint ? paint[t / 3] : 255;
      if (up[0] === up[1] && up[1] === up[2]) { (up[0] ? ta : tb).push(v[0], v[1], v[2]); (up[0] ? pa : pb).push(c); continue; }
      const r = up[0] !== up[1] && up[0] !== up[2] ? 0 : up[1] !== up[0] && up[1] !== up[2] ? 1 : 2;   // the corner alone on its side
      const A = v[r], B = v[(r + 1) % 3], Cc = v[(r + 2) % 3], ab = X(A, B), ac = X(A, Cc);
      const lone = up[r] ? ta : tb, pair = up[r] ? tb : ta;
      lone.push(A, ab, ac); pair.push(ab, B, Cc, ab, Cc, ac);
      (up[r] ? pa : pb).push(c); (up[r] ? pb : pa).push(c, c);
      seg.push(up[r] ? [ac, ab] : [ab, ac]);           // the below half's edge along the cut, the way its triangle runs
    }
    // the cut's outline as loops (each edge the way the below half runs it; its cap runs them the other way)
    const next = new Map(); seg.forEach(([p, q]) => next.set(p, q));
    const loops = [], done = new Set(), u = (axis + 1) % 3, w = (axis + 2) % 3;
    for (const [p] of seg) {
      if (done.has(p)) continue;
      const L = []; let c = p;
      while (c !== undefined && !done.has(c)) { done.add(c); L.push(c); c = next.get(c); }
      if (L.length > 2) loops.push(L);
    }
    const pt = i => [pos[i * 3 + u], pos[i * 3 + w]];
    const ring = loops.map(L => { const R = L.map(pt); return { L, R, a: area2(R) }; }).filter(o => Math.abs(o.a) > 1e-12);
    const capB = [], capA = [];
    if (ring.length) {
      const big = ring.reduce((m, o) => Math.abs(o.a) > Math.abs(m.a) ? o : m), outers = ring.filter(o => Math.sign(o.a) === Math.sign(big.a));
      outers.forEach(o => { o.holes = []; o.inside = insideRing(o.R); });
      ring.filter(o => Math.sign(o.a) !== Math.sign(big.a)).forEach(h => {
        let best = null;
        for (const o of outers) if ((!best || Math.abs(o.a) < Math.abs(best.a)) && o.inside(h.R[0][0], h.R[0][1])) best = o;
        if (best) best.holes.push(h);
      });
      // A cut face's outline is full of points in a straight line (one wherever a triangle of a flat face crossed the
      // plane), and earcut drops those when it gets stuck, leaving their edges unmatched. So earcut gets the corners
      // only, and each triangle's edge along the outline takes back the points between its corners: as a fan from the
      // opposite corner, or round a new point in the middle when two of its edges have some.
      const key = (a, b) => (a < b ? a + ":" + b : b + ":" + a), extra = new Map();
      const corners = L => {
        const K = L.slice();
        for (let again = true; again && K.length > 3;) {
          again = false;
          for (let i = 0; i < K.length && K.length > 3; i++) {
            const a = pt(K[(i + K.length - 1) % K.length]), b = pt(K[i]), c = pt(K[(i + 1) % K.length]);
            const dx = c[0] - a[0], dy = c[1] - a[1], len2 = dx * dx + dy * dy, along = (b[0] - a[0]) * dx + (b[1] - a[1]) * dy;
            const off = len2 > 1e-24 ? Math.abs(dx * (b[1] - a[1]) - dy * (b[0] - a[0])) / Math.sqrt(len2) : Math.hypot(b[0] - a[0], b[1] - a[1]);
            // a point a hair from its neighbour goes too, even a hair behind it: two edges of a mesh crossing the plane
            // almost together, which earcut alone took for a zigzag of no width (a split box's floor, Session 40)
            const twin = Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6 || Math.hypot(c[0] - b[0], c[1] - b[1]) < 1e-6;
            if (twin || (off < 1e-7 && along >= -1e-12 && along <= len2 + 1e-12)) { K.splice(i, 1); i--; again = true; }
          }
        }
        const keep = new Set(K), n = L.length, start = L.findIndex(i => keep.has(i));
        let prev = L[start], run = [];                   // the points dropped between each two corners, from the lower id
        for (let s = 1; s <= n; s++) {
          const i = L[(start + s) % n];
          if (!keep.has(i)) { run.push(i); continue; }
          if (run.length) extra.set(key(prev, i), prev < i ? run : run.reverse());
          prev = i; run = [];
        }
        return K;
      };
      const side = (p, q) => { const e = extra.get(key(p, q)); return e ? (p < q ? e : e.slice().reverse()) : []; };
      const put = (x, y, z) => { capB.push(x, y, z); capA.push(x, z, y); };   // counter-clockwise seen from +axis: the below half's cap faces +axis
      for (const o of outers) {
        const ids = [], flat = [], holeIdx = [];
        [o.L, ...o.holes.map(h => h.L)].forEach((L, r) => { if (r) holeIdx.push(flat.length / 2); corners(L).forEach(i => { ids.push(i); flat.push(...pt(i)); }); });
        const tri = global.earcut(flat, holeIdx.length ? holeIdx : null, 2);
        for (let k = 0; k < tri.length; k += 3) {
          let a = ids[tri[k]], b = ids[tri[k + 1]], c = ids[tri[k + 2]];
          const A = pt(a), B = pt(b), Q = pt(c);
          if ((B[0] - A[0]) * (Q[1] - A[1]) - (Q[0] - A[0]) * (B[1] - A[1]) < 0) { const t = b; b = c; c = t; }
          const edges = [[a, b, c], [b, c, a], [c, a, b]].map(([p, q, r]) => ({ p, q, r, pts: side(p, q) })), busy = edges.filter(e => e.pts.length);
          if (!busy.length) put(a, b, c);
          else if (busy.length === 1) { const { p, q, r, pts } = busy[0], run = [p, ...pts, q]; for (let i = 0; i < run.length - 1; i++) put(run[i], run[i + 1], r); }
          else {
            const all = edges.flatMap(e => [e.p, ...e.pts]), m = pos.length / 3;
            for (let j = 0; j < 3; j++) pos.push(j === axis ? at : (pos[a * 3 + j] + pos[b * 3 + j] + pos[c * 3 + j]) / 3);
            for (let i = 0; i < all.length; i++) put(all[i], all[(i + 1) % all.length], m);
          }
        }
      }
    }
    const half = (tris, cap, pnt) => {
      const all = tris.concat(cap), map = new Map(), out = [], idx = new Uint32Array(all.length);
      for (let k = 0; k < all.length; k++) {
        let m = map.get(all[k]);
        if (m === undefined) { m = out.length / 3; map.set(all[k], m); out.push(pos[all[k] * 3], pos[all[k] * 3 + 1], pos[all[k] * 3 + 2]); }
        idx[k] = m;
      }
      const res = { pos: new Float32Array(out), idx };
      if (paint) { const pp = new Uint8Array(all.length / 3).fill(255); pp.set(pnt); res.paint = pp; }
      return res;
    };
    return { below: tb.length ? half(tb, capB, pb) : null, above: ta.length ? half(ta, capA, pa) : null };
  }
  // a solid in pieces between cuts sorted along axis: piece k lies between cuts[k - 1] and cuts[k] (null when empty)
  function splitSolidAt(s, axis, cuts) {
    const out = [];
    let rest = s;
    for (const c of cuts) {
      if (!rest) { out.push(null); continue; }
      const r = splitSolid(rest, axis, c); out.push(r.below); rest = r.above;
    }
    out.push(rest);
    return out;
  }
  // the nearest place to `at`, in steps of `step`, with no corner of these solids closer than tol to it
  function planeClear(solids, axis, at, step, tol) {
    step = step || 0.013; tol = tol || 1e-3;
    for (let k = 0; k < 60; k++) {
      const p = at + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step;
      if (!solids.some(s => { if (!s) return false; const P = s.pos; for (let i = axis; i < P.length; i += 3) if (Math.abs(P[i] - p) < tol) return true; return false; })) return p;
    }
    return at;
  }

  // dilate then erode: joins letters that nearly touch
  function closeMask(mask, w, h, r) { return r <= 0 ? Uint8Array.from(mask) : erodeMask(dilateMask(mask, w, h, r), w, h, r); }
  // Smoothing that tells noise from features. A close then an open with a disc of radius r rounds
  // corners, fills nicks and pinholes and removes specks and short whiskers, but on its own it also
  // deletes every stroke thinner than 2r and fills every gap narrower than 2r: a brush-stroke ring
  // that thins out at one end falls apart, and small letters merge. Here each piece the close adds
  // and the open removes is judged by its length: its farthest point from what remains, capped by
  // its own size (so a lone speck is short however far it is from anything). Pieces longer than r + 1
  // are features (a thin stretch of a ring, a hairline, the gap between two letters, a slot) and are
  // put back as they were; the rest is noise and stays smoothed.
  function smoothMask(mask, w, h, r) {
    const n = w * h;
    if (!(r > 0)) return Uint8Array.from(mask);
    const long = r + 1;
    // pieces of `diff` whose length (farthest distance in `dist`, capped by the diagonal) exceeds long
    const longPieces = (diff, dist) => {
      const { lab, comps } = labelMask(diff, w, h);
      if (!comps.length) return null;
      const far = new Float64Array(comps.length);
      for (let i = 0; i < n; i++) if (lab[i] >= 0 && dist[i] > far[lab[i]]) far[lab[i]] = dist[i];
      const keep = comps.map(c => Math.min(far[c.id], Math.hypot(c.maxX - c.minX + 1, c.maxY - c.minY + 1)) > long);
      return keep.some(Boolean) ? { lab, keep } : null;
    };
    const closed = closeMask(mask, w, h, r), added = new Uint8Array(n), bg = new Uint8Array(n);
    for (let i = 0; i < n; i++) { added[i] = closed[i] && !mask[i] ? 1 : 0; bg[i] = closed[i] ? 0 : 1; }
    const gaps = longPieces(added, edt(bg, w, h));               // distance to the background still open
    if (gaps) for (let i = 0; i < n; i++) if (gaps.lab[i] >= 0 && gaps.keep[gaps.lab[i]]) closed[i] = 0;
    const opened = dilateMask(erodeMask(closed, w, h, r), w, h, r), removed = new Uint8Array(n);
    for (let i = 0; i < n; i++) removed[i] = closed[i] && !opened[i] ? 1 : 0;
    const strokes = longPieces(removed, edt(opened, w, h));      // distance to the smoothed shape
    if (strokes) for (let i = 0; i < n; i++) if (strokes.lab[i] >= 0 && strokes.keep[strokes.lab[i]]) opened[i] = 1;
    return opened;
  }

  // ---------- printability ----------
  // All of this works in the print frame: Y up, the bed at y = 0, millimetres.
  // m is a 3x3 matrix in row order, t a translation; a mirror (det < 0) flips the winding back.
  function affineSolid(s, m, t) {
    if (!s) return null;
    const P = s.pos, p = new Float32Array(P.length), tx = t ? t[0] : 0, ty = t ? t[1] : 0, tz = t ? t[2] : 0;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2];
      p[i] = m[0] * x + m[1] * y + m[2] * z + tx;
      p[i + 1] = m[3] * x + m[4] * y + m[5] * z + ty;
      p[i + 2] = m[6] * x + m[7] * y + m[8] * z + tz;
    }
    const det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
    let idx = s.idx;
    if (det < 0) { idx = new Uint32Array(s.idx); for (let i = 0; i < idx.length; i += 3) { const k = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = k; } }
    return { pos: p, idx };
  }
  function mat3Mul(a, b) {
    const o = new Array(9);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
    return o;
  }
  // the rotation that turns direction d (unit) to straight down, by the shortest turn
  function rotationDownTo(d) {
    const L = Math.hypot(d[0], d[1], d[2]) || 1, a = [d[0] / L, d[1] / L, d[2] / L];
    const c = -a[1];                                     // a . (0,-1,0)
    if (c > 1 - 1e-9) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    if (c < -1 + 1e-9) return [1, 0, 0, 0, -1, 0, 0, 0, -1];   // upside down: half a turn about X
    const v = [a[2], 0, -a[0]], k = 1 / (1 + c);          // a x (0,-1,0)
    return [1 - k * v[2] * v[2], -v[2], k * v[0] * v[2],
      v[2], 1 - k * (v[0] * v[0] + v[2] * v[2]), -v[0],
      k * v[0] * v[2], v[0], 1 - k * v[0] * v[0]];
  }
  // triangle soup for analysis: 9 coordinates, a unit normal and an area per triangle
  function flattenParts(parts) {
    let T = 0; parts.forEach(p => { T += p.idx.length / 3; });
    const V = new Float64Array(T * 9), N = new Float64Array(T * 3), A = new Float64Array(T);
    const part = new Int32Array(T), start = [], mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    let t = 0;
    parts.forEach((p, pi) => {
      start.push(t);
      const P = p.pos, I = p.idx;
      for (let i = 0; i < I.length; i += 3, t++) {
        for (let k = 0; k < 3; k++) {
          const v = I[i + k] * 3;
          for (let j = 0; j < 3; j++) { const q = P[v + j]; V[t * 9 + k * 3 + j] = q; if (q < mn[j]) mn[j] = q; if (q > mx[j]) mx[j] = q; }
        }
        const o = t * 9, ux = V[o + 3] - V[o], uy = V[o + 4] - V[o + 1], uz = V[o + 5] - V[o + 2];
        const wx = V[o + 6] - V[o], wy = V[o + 7] - V[o + 1], wz = V[o + 8] - V[o + 2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz);
        A[t] = l / 2; part[t] = pi;
        if (l > 0) { N[t * 3] = nx / l; N[t * 3 + 1] = ny / l; N[t * 3 + 2] = nz / l; }
      }
    });
    start.push(t);
    return { V, N, A, part, start, T, mn, mx, nParts: parts.length };
  }
  // XZ bucket grid over every face that is not vertical, for "what is directly below this point"
  function makeRayGrid(F) {
    const ex = Math.max(1e-6, F.mx[0] - F.mn[0]), ez = Math.max(1e-6, F.mx[2] - F.mn[2]);
    const cell = Math.max(0.25, Math.sqrt(ex * ez / Math.max(1, F.T)) * 1.5, Math.max(ex, ez) / 256);
    const gw = Math.floor(ex / cell) + 1, gh = Math.floor(ez / cell) + 1, x0 = F.mn[0], z0 = F.mn[2];
    const cnt = new Int32Array(gw * gh + 1), V = F.V;
    const span = (t, f) => {
      const o = t * 9;
      const a = Math.floor((Math.min(V[o], V[o + 3], V[o + 6]) - x0) / cell), b = Math.floor((Math.max(V[o], V[o + 3], V[o + 6]) - x0) / cell);
      const c = Math.floor((Math.min(V[o + 2], V[o + 5], V[o + 8]) - z0) / cell), d = Math.floor((Math.max(V[o + 2], V[o + 5], V[o + 8]) - z0) / cell);
      for (let j = Math.max(0, c); j <= Math.min(gh - 1, d); j++) for (let i = Math.max(0, a); i <= Math.min(gw - 1, b); i++) f(j * gw + i);
    };
    for (let t = 0; t < F.T; t++) if (Math.abs(F.N[t * 3 + 1]) > 1e-6) span(t, c => cnt[c + 1]++);
    for (let i = 0; i < gw * gh; i++) cnt[i + 1] += cnt[i];
    const list = new Int32Array(cnt[gw * gh]), fill = Int32Array.from(cnt);
    for (let t = 0; t < F.T; t++) if (Math.abs(F.N[t * 3 + 1]) > 1e-6) span(t, c => { list[fill[c]++] = t; });
    return { cell, gw, gh, x0, z0, cnt, list };
  }
  // What is directly below (x, yTop, z)? Parts may overlap (an inlay sunk into a plate, a colour cap
  // sunk into raised letters), so each part is looked at on its own: if a part's nearest face below
  // points down, the point is inside that part and held up by it. Otherwise the highest face that
  // points up, in any part, is what the point would rest on.
  // Inside a part is counted, not read off its nearest face (Session 37): faces pointing down below the point
  // count +1, faces pointing up -1, so a part made of shells that overlap (layers stacked 0.01 mm into each other)
  // is inside wherever any of its shells is. Two triangles of one face meeting under the point count once.
  const nearY = [], nearUp = [], crossY = [], crossUp = [], crossP = [];
  function surfaceBelow(F, G, x, z, yTop, skip) {
    const i = Math.floor((x - G.x0) / G.cell), j = Math.floor((z - G.z0) / G.cell);
    if (i < 0 || j < 0 || i >= G.gw || j >= G.gh) return { inside: false, up: -Infinity };
    const V = F.V, c = j * G.gw + i;
    let nc = 0;
    for (let p = 0; p < F.nParts; p++) { nearY[p] = -Infinity; nearUp[p] = true; }
    let up = -Infinity;
    for (let k = G.cnt[c]; k < G.cnt[c + 1]; k++) {
      const t = G.list[k]; if (t === skip) continue;
      const o = t * 9, x0 = V[o], z0 = V[o + 2], x1 = V[o + 3], z1 = V[o + 5], x2 = V[o + 6], z2 = V[o + 8];
      const d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
      if (Math.abs(d) < 1e-12) continue;
      const l0 = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / d, l1 = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / d, l2 = 1 - l0 - l1;
      if (l0 < -1e-9 || l1 < -1e-9 || l2 < -1e-9) continue;
      const y = l0 * V[o + 1] + l1 * V[o + 4] + l2 * V[o + 7], isUp = F.N[t * 3 + 1] > 0, p = F.part[t];
      // a face pointing down only means "inside" when strictly below: a coplanar neighbour of the
      // same flat face, or another part's bottom at the same height, is not
      if (y > yTop + (isUp ? 1e-3 : -1e-3)) continue;
      if (isUp && y > up) up = y;
      let dup = false;
      for (let q = 0; q < nc; q++) if (crossP[q] === p && crossUp[q] === isUp && Math.abs(crossY[q] - y) < 1e-5) { dup = true; break; }
      if (!dup) { crossY[nc] = y; crossUp[nc] = isUp; crossP[nc] = p; nc++; nearY[p] = 0; }
    }
    let inside = false;
    for (let p = 0; p < F.nParts && !inside; p++) {
      if (nearY[p] === -Infinity) continue;
      let w = 0; for (let q = 0; q < nc; q++) if (crossP[q] === p) w += crossUp[q] ? -1 : 1;
      if (w > 0) inside = true;
    }
    return { inside, up };
  }
  // is the point held up by the bed, a surface just below, or the inside of another part?
  function supported(F, G, x, y, z, skip, tol, bedTol) {
    if (y <= (bedTol ?? tol)) return true;           // anything within the first layer is squashed onto the bed
    const s = surfaceBelow(F, G, x, z, y, skip);
    return s.inside || y - s.up <= tol;
  }
  // downward faces steeper than the limit, sampled on a small grid across each face
  function overhangScan(F, G, o) {
    // a face exactly at the limit (a 45° teardrop roof) prints fine: allow for rounding in its normal
    const lim = -Math.sin((o.angle ?? 45) * Math.PI / 180) - 1e-4, flat = -0.985, tol = o.tol, step = o.sample || 0.5, kMax = o.kMax || 16;
    const flag = new Uint8Array(F.T), ua = new Float32Array(F.T), V = F.V;
    let area = 0, flatArea = 0, contact = 0;
    const flatTris = [];
    for (let t = 0; t < F.T; t++) {
      const ny = F.N[t * 3 + 1]; if (ny >= lim) continue;
      const o9 = t * 9, ymax = Math.max(V[o9 + 1], V[o9 + 4], V[o9 + 7]);
      if (ymax <= tol) { if (ny < flat) contact += F.A[t]; continue; }
      const k = Math.min(kMax, Math.max(1, Math.ceil(Math.sqrt(F.A[t] * 2) / step)));
      let bad = 0, n = 0;
      const test = (u, v) => {
        const w = 1 - u - v;
        const x = w * V[o9] + u * V[o9 + 3] + v * V[o9 + 6], y = w * V[o9 + 1] + u * V[o9 + 4] + v * V[o9 + 7], z = w * V[o9 + 2] + u * V[o9 + 5] + v * V[o9 + 8];
        n++; if (!supported(F, G, x, y, z, t, tol, o.bedTol)) bad++;
      };
      for (let i = 0; i < k; i++) for (let j = 0; j < k - i; j++) {
        test((i + 1 / 3) / k, (j + 1 / 3) / k);
        if (i + j <= k - 2) test((i + 2 / 3) / k, (j + 2 / 3) / k);
      }
      if (!bad) continue;
      const a = F.A[t] * bad / n; ua[t] = a;
      if (ny < flat) { flatArea += a; flatTris.push(t); } else area += a;
      if (bad * 2 >= n) flag[t] = 1;
    }
    return { area, flatArea, contact, flag, ua, flatTris };
  }
  // Steep overhangs that reach out no further than a small ledge print without support (a decal on
  // a wall, a chamfered lip). How far a region reaches out is the width of its outline seen from
  // above: the red faces are drawn onto an XZ grid and each connected patch is measured.
  function narrowSteep(F, scan, o) {
    const V = F.V, list = [];
    for (let t = 0; t < F.T; t++) if (scan.flag[t] === 1 && F.N[t * 3 + 1] >= -0.985) list.push(t);
    if (!list.length) return 0;
    let mn0 = Infinity, mn2 = Infinity, mx0 = -Infinity, mx2 = -Infinity;
    list.forEach(t => { for (let k = 0; k < 3; k++) { const x = V[t * 9 + k * 3], z = V[t * 9 + k * 3 + 2]; if (x < mn0) mn0 = x; if (x > mx0) mx0 = x; if (z < mn2) mn2 = z; if (z > mx2) mx2 = z; } });
    const c = Math.max(0.1, Math.max(mx0 - mn0, mx2 - mn2) / 600), g = gridOver(mn0, mn2, mx0, mx2, c, 3);
    const M = new Uint8Array(g.w * g.h), home = new Int32Array(list.length).fill(-1);
    list.forEach((t, n) => {
      const o9 = t * 9, x0 = V[o9], z0 = V[o9 + 2], x1 = V[o9 + 3], z1 = V[o9 + 5], x2 = V[o9 + 6], z2 = V[o9 + 8];
      const d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
      // the cell under the face's centre always belongs to it, even for a sliver thinner than a cell
      const cx = (x0 + x1 + x2) / 3, cz = (z0 + z1 + z2) / 3, ci = Math.floor((cx - g.x0) / c), cj = Math.floor((cz - g.z0) / c);
      home[n] = cj * g.w + ci; M[home[n]] = 1;
      if (Math.abs(d) < 1e-12) return;
      const i0 = Math.max(0, Math.floor((Math.min(x0, x1, x2) - g.x0) / c)), i1 = Math.min(g.w - 1, Math.ceil((Math.max(x0, x1, x2) - g.x0) / c));
      const j0 = Math.max(0, Math.floor((Math.min(z0, z1, z2) - g.z0) / c)), j1 = Math.min(g.h - 1, Math.ceil((Math.max(z0, z1, z2) - g.z0) / c));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = g.x0 + (i + 0.5) * c, z = g.z0 + (j + 0.5) * c;
        const l0 = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / d, l1 = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / d;
        if (l0 >= -1e-9 && l1 >= -1e-9 && l0 + l1 <= 1 + 1e-9) M[j * g.w + i] = 1;
      }
    });
    const lab = labelMask(M, g.w, g.h), inv = new Uint8Array(M.length);
    for (let i = 0; i < M.length; i++) inv[i] = M[i] ? 0 : 1;
    const din = edt(inv, g.w, g.h), deep = new Float64Array(lab.comps.length);
    for (let i = 0; i < M.length; i++) if (M[i] && din[i] > deep[lab.lab[i]]) deep[lab.lab[i]] = din[i];
    let freed = 0;
    list.forEach((t, n) => {
      const id = lab.lab[home[n]];
      if (id >= 0 && Math.max(c, (2 * deep[id] - 0.5) * c) <= o.ledge) { scan.flag[t] = 2; freed += scan.ua[t]; }
    });
    return freed;
  }
  // cross-section at height y as a mask on grid g = { x0, z0, c, w, h }: cell (i, j) has its
  // centre at (x0 + (i + .5) c, z0 + (j + .5) c). Each part is filled even-odd, then parts are ORed.
  // triangles bucketed by height, built once per soup, so a slice only visits faces that can cross it
  function heightIndex(F) {
    if (F.yIndex) return F.yIndex;
    const V = F.V, lo = F.mn[1], n = Math.max(1, Math.min(1024, Math.ceil(F.T / 64))), step = Math.max(1e-6, (F.mx[1] - lo) / n);
    const cnt = new Int32Array(n + 1), b0 = new Int32Array(F.T), b1 = new Int32Array(F.T);
    for (let t = 0; t < F.T; t++) {
      const o = t * 9, a = Math.min(V[o + 1], V[o + 4], V[o + 7]), b = Math.max(V[o + 1], V[o + 4], V[o + 7]);
      b0[t] = Math.max(0, Math.min(n - 1, Math.floor((a - lo) / step))); b1[t] = Math.max(0, Math.min(n - 1, Math.floor((b - lo) / step)));
      for (let k = b0[t]; k <= b1[t]; k++) cnt[k + 1]++;
    }
    for (let k = 0; k < n; k++) cnt[k + 1] += cnt[k];
    const list = new Int32Array(cnt[n]), fill = Int32Array.from(cnt);
    for (let t = 0; t < F.T; t++) for (let k = b0[t]; k <= b1[t]; k++) list[fill[k]++] = t;   // ascending t, so parts stay grouped
    return (F.yIndex = { lo, step, n, cnt, list });
  }
  function sliceMask(F, y, g, onlyPart) {
    const out = new Uint8Array(g.w * g.h), V = F.V, Y = heightIndex(F);
    const bk = Math.floor((y - Y.lo) / Y.step);
    if (bk < 0 || bk >= Y.n) return out;
    const p0 = onlyPart == null ? 0 : onlyPart, p1 = onlyPart == null ? F.nParts : onlyPart + 1;
    for (let p = p0; p < p1; p++) {
      const rows = new Map();
      for (let k = Y.cnt[bk]; k < Y.cnt[bk + 1]; k++) {
        const t = Y.list[k]; if (t < F.start[p]) continue; if (t >= F.start[p + 1]) break;
        const o = t * 9, pts = [];
        for (let e = 0; e < 3; e++) {
          let a = o + e * 3, b = o + ((e + 1) % 3) * 3;
          if ((V[a + 1] >= y) === (V[b + 1] >= y)) continue;
          // always from the lower end: the two triangles sharing this edge then get exactly the same
          // point, so a grid row through it is counted by both or neither (not one: a stray streak)
          if (V[a + 1] > V[b + 1]) { const q = a; a = b; b = q; }
          const s = (y - V[a + 1]) / (V[b + 1] - V[a + 1]);
          pts.push(V[a] + (V[b] - V[a]) * s, V[a + 2] + (V[b + 2] - V[a + 2]) * s);
        }
        if (pts.length < 4) continue;
        const [xa, za, xb, zb] = pts;
        // one row either side more than needed: whether a row whose centre is (nearly) exactly on an
        // end point counts is decided by the half-open test below, not by rounding in this range
        const j0 = Math.max(0, Math.ceil((Math.min(za, zb) - g.z0) / g.c - 0.5) - 1), j1 = Math.min(g.h - 1, Math.floor((Math.max(za, zb) - g.z0) / g.c - 0.5) + 1);
        for (let j = j0; j <= j1; j++) {
          const zj = g.z0 + (j + 0.5) * g.c;
          if (!((za <= zj && zj < zb) || (zb <= zj && zj < za))) continue;
          const x = xa + (xb - xa) * (zj - za) / (zb - za);
          // which way the surface faces says whether the row goes into the solid there or out of it (an outward normal
          // pointing to -x: in). Session 64: rows were filled odd-even, so where two shells of one part overlapped (a board's
          // rim on a battery tray's, a post in a wall) the overlap read as empty and the check saw thin walls round it;
          // slicers fill the union, and so does this now (the old way for a row with a crossing whose way is unclear)
          const nx = F.N[t * 3];
          let r = rows.get(j); if (!r) rows.set(j, r = []); r.push(x, nx < -1e-12 ? 1 : nx > 1e-12 ? -1 : 0);
        }
      }
      for (const [j, r] of rows) {
        const n = r.length / 2, ord = Array.from({ length: n }, (_, k) => k).sort((a, b) => r[2 * a] - r[2 * b]);
        const fill = (x0, x1) => {
          const i0 = Math.max(0, Math.ceil((x0 - g.x0) / g.c - 0.5)), i1 = Math.min(g.w - 1, Math.floor((x1 - g.x0) / g.c - 0.5));
          for (let i = i0; i <= i1; i++) out[j * g.w + i] = 1;
        };
        let wind = 0, from = 0, sure = true;
        for (let k = 0; k < n; k++) if (r[2 * ord[k] + 1] === 0) { sure = false; break; }
        if (!sure) { for (let k = 0; k + 1 < n; k += 2) fill(r[2 * ord[k]], r[2 * ord[k + 1]]); continue; }
        for (let k = 0; k < n; k++) {
          const x = r[2 * ord[k]], w0 = wind; wind += r[2 * ord[k] + 1];
          if (w0 <= 0 && wind > 0) from = x; else if (w0 > 0 && wind <= 0) fill(from, x);
        }
      }
    }
    return out;
  }
  function gridOver(mn0, mn2, mx0, mx2, c, pad) {
    const x0 = mn0 - pad * c, z0 = mn2 - pad * c;
    return { x0, z0, c, w: Math.ceil((mx0 - mn0) / c) + 2 * pad + 1, h: Math.ceil((mx2 - mn2) / c) + 2 * pad + 1 };
  }
  // flat ceilings with nothing under them: a bridge if walls hold them on two sides (or all round)
  // and the span is short, a small ledge if it sticks out no more than a line or two, else support
  function classifyFlats(F, G, flatTris, o) {
    const out = [], V = F.V, used = new Uint8Array(flatTris.length);
    const ys = flatTris.map(t => (V[t * 9 + 1] + V[t * 9 + 4] + V[t * 9 + 7]) / 3);
    const order = flatTris.map((_, i) => i).sort((a, b) => ys[a] - ys[b]);
    for (let s = 0; s < order.length; s++) {
      if (used[order[s]]) continue;
      const y = ys[order[s]], group = [];
      for (let q = s; q < order.length && ys[order[q]] - y < 0.05; q++) if (!used[order[q]]) { used[order[q]] = 1; group.push(flatTris[order[q]]); }
      let mn0 = Infinity, mn2 = Infinity, mx0 = -Infinity, mx2 = -Infinity;
      group.forEach(t => { for (let k = 0; k < 3; k++) { const x = V[t * 9 + k * 3], z = V[t * 9 + k * 3 + 2]; mn0 = Math.min(mn0, x); mx0 = Math.max(mx0, x); mn2 = Math.min(mn2, z); mx2 = Math.max(mx2, z); } });
      // the window reaches 3 mm round the ceilings: as far as a rounded corner that holds one is looked for
      const c = Math.max(0.2, Math.max(mx0 - mn0, mx2 - mn2) / 250), g = gridOver(mn0, mn2, mx0, mx2, c, Math.max(3, Math.ceil(3.2 / c)));
      const R = new Uint8Array(g.w * g.h), owner = new Int32Array(g.w * g.h).fill(-1);
      group.forEach(t => {
        const o9 = t * 9, x0 = V[o9], z0 = V[o9 + 2], x1 = V[o9 + 3], z1 = V[o9 + 5], x2 = V[o9 + 6], z2 = V[o9 + 8];
        const d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2); if (Math.abs(d) < 1e-12) return;
        const i0 = Math.max(0, Math.floor((Math.min(x0, x1, x2) - g.x0) / c)), i1 = Math.min(g.w - 1, Math.ceil((Math.max(x0, x1, x2) - g.x0) / c));
        const j0 = Math.max(0, Math.floor((Math.min(z0, z1, z2) - g.z0) / c)), j1 = Math.min(g.h - 1, Math.ceil((Math.max(z0, z1, z2) - g.z0) / c));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = g.x0 + (i + 0.5) * c, z = g.z0 + (j + 0.5) * c;
          const l0 = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / d, l1 = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / d;
          if (l0 < -1e-9 || l1 < -1e-9 || l0 + l1 > 1 + 1e-9) continue;
          const yy = l0 * V[o9 + 1] + l1 * V[o9 + 4] + (1 - l0 - l1) * V[o9 + 7];
          if (!supported(F, G, x, yy, z, t, o.tol, o.bedTol)) { R[j * g.w + i] = 1; owner[j * g.w + i] = F.part[t]; }
        }
      });
      const below = sliceMask(F, y - Math.max(o.tol * 1.5, 0.1), g);
      const lab = labelMask(R, g.w, g.h);
      // one pass for the whole height level: which cells hold a region up, how far every cell is
      // from such a cell, how deep every cell sits inside its region, and which anchors connect
      const anchor = new Uint8Array(g.w * g.h), notR = new Uint8Array(g.w * g.h);
      // A rounded corner under a ceiling's edge holds it as a wall does (Session 31). Just below the ceiling there
      // is no material beside the edge (the corner curves away), but a little lower there is, close by and all the
      // way down: the rounded ends of a slot in a wall, whose top is a bridge between them. A cell beside the
      // region counts when, for some depth d, material lies within 2.5 d of it at d and at every shallower depth
      // (a circular corner reaches its 45° point at 2.4 times its depth); a ledge over a lower step, with only air
      // in between, does not.
      // The distance is measured round the region, never across it: under a lip the slope that carries it lies
      // beneath the region, which holds its root, not its free edge.
      const DEPTHS = [0.3, 0.6, 0.9, 1.2], dist = [];
      const roundDist = mat => {
        const d = new Float32Array(g.w * g.h), W = g.w, H = g.h, D2 = Math.SQRT2;
        for (let i = 0; i < d.length; i++) d[i] = R[i] || !mat[i] ? 1e9 : 0;
        for (let it = 0; it < 2; it++) {
          for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
            const k = j * W + i; if (R[k]) continue; let v = d[k];
            if (i > 0) v = Math.min(v, d[k - 1] + 1);
            if (j > 0) { v = Math.min(v, d[k - W] + 1); if (i > 0) v = Math.min(v, d[k - W - 1] + D2); if (i < W - 1) v = Math.min(v, d[k - W + 1] + D2); }
            d[k] = v;
          }
          for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) {
            const k = j * W + i; if (R[k]) continue; let v = d[k];
            if (i < W - 1) v = Math.min(v, d[k + 1] + 1);
            if (j < H - 1) { v = Math.min(v, d[k + W] + 1); if (i < W - 1) v = Math.min(v, d[k + W + 1] + D2); if (i > 0) v = Math.min(v, d[k + W - 1] + D2); }
            d[k] = v;
          }
        }
        return d;
      };
      // And the cell must be solid just above the ceiling's level, as the wall over a slot's end is: beside a beam
      // between two posts, or past a lip's free edge, there is only air there.
      let above = null;
      const nearHold = i => {
        if (!above) above = sliceMask(F, y + 0.05, g);
        if (!above[i]) return false;
        for (let k = 0; k < DEPTHS.length; k++) {
          if (!dist[k]) dist[k] = roundDist(sliceMask(F, y - DEPTHS[k], g));
          const lim = 2.5 * DEPTHS[k] / c;
          let ok = true;
          for (let m = 0; m <= k && ok; m++) if (dist[m][i] > lim) ok = false;
          if (ok) return true;
        }
        return false;
      };
      for (let i = 0; i < R.length; i++) {
        notR[i] = R[i] ? 0 : 1;
        if (R[i] || !(R[i - 1] || R[i + 1] || R[i - g.w] || R[i + g.w])) continue;
        if (below[i] || nearHold(i)) anchor[i] = 1;
      }
      const toAnchor = edt(anchor, g.w, g.h), din = edt(notR, g.w, g.h);
      const runsLab = labelMask(dilateMask(anchor, g.w, g.h, 1), g.w, g.h).lab;
      const st = lab.comps.map(() => ({ edge: 0, held: 0, part: -1, reach: 0, deep: 0, runs: new Set() }));
      for (let p = 0; p < R.length; p++) {
        const id = lab.lab[p]; if (id < 0) continue;
        const c0 = st[id];
        if (c0.part < 0) c0.part = owner[p];
        if (toAnchor[p] > c0.reach) c0.reach = toAnchor[p];
        if (din[p] > c0.deep) c0.deep = din[p];
        let isEdge = false, isHeld = false;
        for (const q of [p - 1, p + 1, p - g.w, p + g.w]) {
          if (R[q]) continue; isEdge = true;
          if (anchor[q]) { isHeld = true; c0.runs.add(runsLab[q]); }
        }
        if (isEdge) { c0.edge++; if (isHeld) c0.held++; }
      }
      lab.comps.forEach((cp, id) => {
        const c0 = st[id], areaMM = cp.area * c * c;
        if (cp.area < 2 || areaMM < 1) return;
        const held = c0.held, reach = held ? c0.reach * c : Infinity, runs = c0.runs.size;
        const frac = c0.edge ? held / c0.edge : 0, twoSided = runs >= 2 || frac >= 0.9;
        // how far the region sticks out: twice its deepest point, measured from its own edge
        const width = Math.max(c, (2 * c0.deep - 1) * c);
        // a narrow strip held along its root is a ledge, even where openings break that root into several stretches
        // (Session 31: those stretches looked like holds on two sides, so a phone case's lip read as a bridge)
        const kind = held && width <= (o.ledge ?? 1) ? "ledge" : held && twoSided && reach * 2 <= (o.bridge ?? 10) ? "bridge" : held && Math.min(width, reach) <= (o.ledge ?? 1) ? "ledge" : "support";
        out.push({ kind, y, area: areaMM, span: isFinite(reach) ? (twoSided && kind !== "ledge" ? reach * 2 : Math.min(width, reach)) : null, part: c0.part,
          x: g.x0 + (cp.cx + 0.5) * c, z: g.z0 + (cp.cy + 0.5) * c });
      });
    }
    return out;
  }
  // slice heights for one part: the middle of every level between distinct vertex heights, or
  // evenly spaced ones when the part is curved all the way up, plus the first layer
  function sliceHeights(F, p, layer, maxN) {
    const V = F.V, lv = new Set();
    let lo = Infinity, hi = -Infinity;
    for (let t = F.start[p]; t < F.start[p + 1]; t++) for (let k = 0; k < 3; k++) { const y = V[t * 9 + k * 3 + 1]; lv.add(Math.round(y * 200)); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (!(hi - lo > layer * 0.5)) return [];
    const L = [...lv].sort((a, b) => a - b).map(v => v / 200), mids = [];
    for (let i = 0; i + 1 < L.length; i++) if (L[i + 1] - L[i] >= layer) mids.push({ y: (L[i] + L[i + 1]) / 2, len: L[i + 1] - L[i] });
    let ys;
    if (mids.length && mids.length <= maxN) ys = mids.map(m => m.y);
    else { ys = []; for (let k = 0; k < maxN; k++) ys.push(lo + (hi - lo) * (k + 0.5) / maxN); }
    ys.push(lo + Math.min(layer * 0.5, (hi - lo) / 2));
    return [...new Set(ys.map(y => +y.toFixed(4)))].sort((a, b) => a - b);
  }
  // features narrower than the nozzle in one slice: whatever a disc of the nozzle's width cannot reach
  function thinCells(S, g, minW) {
    const n = minW / g.c, inv = new Uint8Array(S.length);
    for (let i = 0; i < S.length; i++) inv[i] = S[i] ? 0 : 1;
    const d = edt(inv, g.w, g.h), core = new Uint8Array(S.length), rr = (n + 1) / 2 - 0.25;
    for (let i = 0; i < S.length; i++) core[i] = S[i] && d[i] >= rr ? 1 : 0;
    const reach = dilateMask(core, g.w, g.h, n / 2 + 0.5), thin = new Uint8Array(S.length);
    for (let i = 0; i < S.length; i++) thin[i] = S[i] && !reach[i] ? 1 : 0;
    return thin;
  }
  function thinInSlice(S, g, minW) {
    const n = minW / g.c, inv = new Uint8Array(S.length);
    for (let i = 0; i < S.length; i++) inv[i] = S[i] ? 0 : 1;
    const d = edt(inv, g.w, g.h), core = new Uint8Array(S.length), rr = (n + 1) / 2 - 0.25;
    for (let i = 0; i < S.length; i++) core[i] = S[i] && d[i] >= rr ? 1 : 0;
    // the half cell of slack: on a grid the nearest core cell can sit up to a cell further in than the
    // ideal disc centre, and without it a one-cell rim round every outline reads as a thin wall
    const reach = dilateMask(core, g.w, g.h, n / 2 + 0.5), thin = new Uint8Array(S.length);
    for (let i = 0; i < S.length; i++) thin[i] = S[i] && !reach[i] ? 1 : 0;
    const lab = labelMask(thin, g.w, g.h), out = [];
    lab.comps.forEach(cp => {
      const area = cp.area * g.c * g.c, diag = Math.hypot(cp.maxX - cp.minX + 1, cp.maxY - cp.minY + 1) * g.c;
      if (area < 2 * minW * minW || diag < 2.5 * minW) return;    // sharp tips and corners, not walls
      let md = 0;
      for (let j = cp.minY; j <= cp.maxY; j++) for (let i = cp.minX; i <= cp.maxX; i++) { const p = j * g.w + i; if (lab.lab[p] === cp.id && d[p] > md) md = d[p]; }
      const width = Math.max(g.c, (2 * md - 0.5) * g.c);   // odd and even cell counts both land within half a cell
      if (width >= minW * 0.95) return;
      const cells = [];
      for (let j = cp.minY; j <= cp.maxY; j++) for (let i = cp.minX; i <= cp.maxX; i++) { const p = j * g.w + i; if (lab.lab[p] === cp.id) cells.push(p); }
      out.push({ area, width, length: area / width, x: g.x0 + (cp.cx + 0.5) * g.c, z: g.z0 + (cp.cy + 0.5) * g.c, cells });
    });
    return out;
  }
  // the whole check as a generator, so a page can yield to the browser between steps;
  // analyzePrint() below runs it to the end in one go
  function* analyzePrintSteps(parts, o) {
    o = Object.assign({ nozzle: 0.4, layer: 0.2, angle: 45, bridge: 10, maxSlices: 6, maxCells: 400, thinCells: 1200 }, o || {});
    o.tol = Math.max(0.5 * o.layer, 0.05); o.bedTol = Math.max(o.layer, 0.2); o.ledge = o.ledge ?? Math.max(1, 2.5 * o.nozzle);
    parts = parts.filter(p => p && p.pos && p.pos.length && p.idx.length);
    const F = flattenParts(parts), res = { parts: parts.map(p => p.name), tris: F.T };
    if (!F.T) return Object.assign(res, { empty: true });
    res.bounds = { mn: F.mn.slice(), mx: F.mx.slice() }; res.height = F.mx[1] - Math.max(0, F.mn[1]);
    res.floating = F.mn[1] > o.tol ? F.mn[1] : 0;
    // a part that reaches below the bed: the slicer drops the whole print until its lowest point is on the bed, so it is
    // checked from there (Session 41: a double-sided tag's back letters stood 0.8 mm under the plate, and the plate,
    // in the air round them, read as lying on the bed)
    const sunk = F.mn[1] < -o.tol ? -F.mn[1] : 0;
    if (sunk) { for (let t = 0; t < F.T; t++) for (let k = 0; k < 3; k++) F.V[t * 9 + k * 3 + 1] += sunk; F.mx[1] += sunk; F.mn[1] = 0; res.sunk = sunk; }
    const G = makeRayGrid(F);
    yield "overhangs";
    const scan = overhangScan(F, G, o);
    scan.narrow = narrowSteep(F, scan, o);
    yield "bridges";
    const flats = classifyFlats(F, G, scan.flatTris, o);
    const flag = scan.flag;
    // flat faces that turned out to be bridges or small ledges are not "needs support"
    const okFlat = flats.filter(f => f.kind !== "support");
    if (okFlat.length) scan.flatTris.forEach(t => { if (flag[t]) flag[t] = 2; });
    if (flats.some(f => f.kind === "support")) {
      // mark the flat faces of support regions red again, by height
      const bad = flats.filter(f => f.kind === "support").map(f => f.y);
      scan.flatTris.forEach(t => { const y = (F.V[t * 9 + 1] + F.V[t * 9 + 4] + F.V[t * 9 + 7]) / 3; if (flag[t] && bad.some(b => Math.abs(b - y) < 0.05)) flag[t] = 1; });
    }
    const perPart = parts.map(() => 0);
    let steep = 0;
    for (let t = 0; t < F.T; t++) if (flag[t] !== 2 && scan.ua[t] > 0 && F.N[t * 3 + 1] >= -0.985) { steep += scan.ua[t]; perPart[F.part[t]] += scan.ua[t]; }
    flats.forEach(f => { if (f.kind === "support" && f.part >= 0) perPart[f.part] += f.area; });
    res.overhang = { area: steep + flats.filter(f => f.kind === "support").reduce((a, f) => a + f.area, 0), steep, narrow: scan.narrow, perPart, flag,
      lowest: null, angle: o.angle };
    for (let t = 0; t < F.T; t++) if (flag[t] === 1) { const y = Math.min(F.V[t * 9 + 1], F.V[t * 9 + 4], F.V[t * 9 + 7]) - sunk; if (res.overhang.lowest == null || y < res.overhang.lowest) res.overhang.lowest = y; }
    res.flats = flats;
    // triangle soups for showing the result: red where support is needed, blue where it prints anyway
    const soup = k => { let n = 0; for (let t = 0; t < F.T; t++) if (flag[t] === k) n++;
      const out = new Float32Array(n * 9); let i = 0;
      for (let t = 0; t < F.T; t++) if (flag[t] === k) { out.set(F.V.subarray(t * 9, t * 9 + 9), i); i += 9; }
      return out; };
    res.marks = { support: soup(1), fine: soup(2) };
    // first layer: how much of the model touches the bed
    yield "bed contact";
    const ext = Math.max(F.mx[0] - F.mn[0], F.mx[2] - F.mn[2]);
    const cg = gridOver(F.mn[0], F.mn[2], F.mx[0], F.mx[2], Math.max(0.1, ext / o.maxCells), 2);
    const y1 = Math.max(0, F.mn[1]) + Math.min(o.layer * 0.5, Math.max(1e-3, res.height / 2));
    const foot = sliceMask(F, y1, cg), fl = labelMask(foot, cg.w, cg.h);
    const cArea = fl.comps.reduce((a, c) => a + c.area, 0) * cg.c * cg.c;
    res.contact = { area: cArea, islands: fl.comps.length, smallest: fl.comps.length ? Math.min(...fl.comps.map(c => c.area)) * cg.c * cg.c : 0,
      grid: cg, y: y1, footprint: [F.mx[0] - F.mn[0], F.mx[2] - F.mn[2]] };
    const H = res.height, tall = H > 20 && H > 3 * Math.sqrt(Math.max(cArea, 1e-6)), tiny = cArea < 30 && H > 5;
    const warp = o.warpProne && Math.max(res.contact.footprint[0], res.contact.footprint[1]) > 100;
    res.contact.brimWhy = res.floating ? "" : tiny ? "small" : tall ? "tall" : warp ? "warp" : "";
    // thin walls, part by part
    res.thin = [];
    res.thinCell = 0;
    for (let p = 0; p < parts.length; p++) {
      let mn0 = Infinity, mn2 = Infinity, mx0 = -Infinity, mx2 = -Infinity;
      for (let t = F.start[p]; t < F.start[p + 1]; t++) for (let k = 0; k < 3; k++) { const x = F.V[t * 9 + k * 3], z = F.V[t * 9 + k * 3 + 2]; if (x < mn0) mn0 = x; if (x > mx0) mx0 = x; if (z < mn2) mn2 = z; if (z > mx2) mx2 = z; }
      if (!(mx0 > mn0)) continue;
      const c = Math.max(o.nozzle / 4, Math.max(mx0 - mn0, mx2 - mn2) / o.thinCells), g = gridOver(mn0, mn2, mx0, mx2, c, 3);
      res.thinCell = Math.max(res.thinCell, c);
      let lo = Infinity, hi = -Infinity;
      for (let t = F.start[p]; t < F.start[p + 1]; t++) for (let k = 0; k < 3; k++) { const y = F.V[t * 9 + k * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
      for (const y of sliceHeights(F, p, o.layer, o.maxSlices)) {
        yield "thin walls";
        const found = thinInSlice(sliceMask(F, y, g, p), g, o.nozzle);
        if (!found.length) continue;
        // a wall stays thin a layer further on; the rim where a rounded bottom meets the bed does not
        const dy = Math.max(o.layer, 0.25), y2 = y + dy < hi - 1e-3 ? y + dy : y - dy > lo + 1e-3 ? y - dy : null;
        const again = y2 == null ? null : thinCells(sliceMask(F, y2, g, p), g, o.nozzle);
        found.forEach(t => {
          if (again) { let k = 0; t.cells.forEach(c => { if (again[c]) k++; }); if (k * 2 < t.cells.length) return; }
          delete t.cells; res.thin.push(Object.assign(t, { part: p, name: parts[p].name, y }));
        });
      }
    }
    // the same wall found in several slices counts once: keep the thinnest per place
    const merged = [];
    res.thin.sort((a, b) => a.width - b.width).forEach(t => {
      if (!merged.some(m => m.part === t.part && Math.hypot(m.x - t.x, m.z - t.z) < Math.max(2, Math.sqrt(m.area)))) merged.push(t);
    });
    res.thin = merged;
    return res;
  }
  // flat-bottom area of one part that lies on the bed
  function bedContact(s, tol) {
    const P = s.pos, I = s.idx; let a = 0;
    for (let i = 0; i < I.length; i += 3) {
      const A = I[i] * 3, B = I[i + 1] * 3, Cc = I[i + 2] * 3;
      if (P[A + 1] > tol || P[B + 1] > tol || P[Cc + 1] > tol) continue;
      const ux = P[B] - P[A], uz = P[B + 2] - P[A + 2], wx = P[Cc] - P[A], wz = P[Cc + 2] - P[A + 2];
      a += Math.abs(ux * wz - uz * wx) / 2;
    }
    return a;
  }
  function analyzePrint(parts, o) {
    const it = analyzePrintSteps(parts, o);
    for (;;) { const r = it.next(); if (r.done) return r.value; }
  }
  // how much support an orientation needs: steep faces in full, unsupported flat ceilings at a
  // discount (many are printable bridges), and how much sits flat on the bed
  function orientationScore(parts, R, o) {
    const F = flattenParts(parts.map(p => affineSolid(p, R, [0, 0, 0])));
    const dy = -F.mn[1];
    for (let t = 0; t < F.T; t++) for (let k = 0; k < 3; k++) F.V[t * 9 + k * 3 + 1] += dy;
    F.mx[1] += dy; F.mn[1] = 0;
    const G = makeRayGrid(F), s = overhangScan(F, G, Object.assign({}, o, { sample: o.sample || 1, kMax: o.kMax || 6 }));
    const size = [F.mx[0] - F.mn[0], F.mx[1], F.mx[2] - F.mn[2]];
    const bed = o.bed || [1e9, 1e9, 1e9];
    const fits = (size[0] <= bed[0] && size[2] <= bed[1]) || (size[2] <= bed[0] && size[0] <= bed[1]);
    return { support: s.area + 0.6 * s.flatArea, steep: s.area, flat: s.flatArea, contact: s.contact, height: size[1], size, fits: fits && size[1] <= bed[2] };
  }
  // try lying the model on each side and on its biggest flat faces; keep the one that needs the least
  // support. Ties (within 3% or 2 mm²) go to the preferred direction, then more bed contact, then lower.
  function bestOrientation(parts, o) {
    const it = bestOrientationSteps(parts, o);
    for (;;) { const r = it.next(); if (r.done) return r.value; }
  }
  function* bestOrientationSteps(parts, o) {
    o = Object.assign({ angle: 45, layer: 0.2 }, o || {});
    o.tol = Math.max(0.5 * o.layer, 0.05);
    parts = parts.filter(p => p && p.pos && p.pos.length && p.idx.length);
    const F = flattenParts(parts), dirs = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
    if (o.prefer) dirs.unshift(o.prefer);
    const buckets = new Map();
    for (let t = 0; t < F.T; t++) {
      const n = [F.N[t * 3], F.N[t * 3 + 1], F.N[t * 3 + 2]], key = n.map(v => Math.round(v * 12)).join(",");
      let b = buckets.get(key); if (!b) buckets.set(key, b = { a: 0, n: [0, 0, 0] });
      b.a += F.A[t]; for (let k = 0; k < 3; k++) b.n[k] += n[k] * F.A[t];
    }
    [...buckets.values()].sort((a, b) => b.a - a.a).slice(0, 10).forEach(b => {
      const L = Math.hypot(...b.n); if (L > 0) dirs.push(b.n.map(v => v / L));
    });
    const uniq = [];
    dirs.forEach(d => { if (!uniq.some(u => u[0] * d[0] + u[1] * d[1] + u[2] * d[2] > 0.999)) uniq.push(d); });
    // ranking candidates needs less detail than the full check: sample coarser on very big meshes
    if (F.T > 50000) { o.sample = 2; o.kMax = 3; }
    const cands = [];
    for (const d of uniq) { yield cands.length / uniq.length; const R = rotationDownTo(d); cands.push(Object.assign(orientationScore(parts, R, o), { dir: d, R })); }
    const fitting = cands.some(c => c.fits) ? cands.filter(c => c.fits) : cands;
    const least = Math.min(...fitting.map(c => c.support));
    const tied = fitting.filter(c => c.support <= least + Math.max(2, least * 0.03));
    const pref = o.prefer || [0, -1, 0];
    const isPref = c => c.dir[0] * pref[0] + c.dir[1] * pref[1] + c.dir[2] * pref[2] > 0.999;
    const stable = c => !(c.height > 20 && c.height > 3 * Math.sqrt(c.contact)) && !(c.contact < 30 && c.height > 5);
    tied.sort((a, b) => (stable(b) - stable(a)) || (isPref(b) - isPref(a)) || (b.contact - a.contact > 1 ? 1 : a.contact - b.contact > 1 ? -1 : 0) || a.height - b.height);
    const best = tied[0], current = cands.find(isPref) || cands[0];
    return { R: best.R, dir: best.dir, best, current, candidates: cands };
  }
  // a one-layer ring around the first-layer outline: helps small or tall footprints stay down.
  // other colours' footprints are left out; the ring overlaps its own part by about 1.5 cells
  // parts: the model in the print frame; own[i] says whether part i is the brim's colour
  function brimSolid(parts, own, width, thick, y) {
    parts = parts.filter(p => p && p.pos && p.pos.length);
    const F = flattenParts(parts), ext = Math.max(F.mx[0] - F.mn[0], F.mx[2] - F.mn[2]) + 2 * width;
    const c = Math.max(0.1, ext / 500), g = gridOver(F.mn[0], F.mn[2], F.mx[0], F.mx[2], c, Math.ceil(width / c) + 4);
    const footAll = new Uint8Array(g.w * g.h), footOwn = new Uint8Array(g.w * g.h);
    parts.forEach((_, p) => { const m = sliceMask(F, y ?? 0.1, g, p); for (let i = 0; i < m.length; i++) if (m[i]) { footAll[i] = 1; if (own[p]) footOwn[i] = 1; } });
    const r = width / g.c, ring = dilateMask(footAll, g.w, g.h, r), own2 = erodeMask(footOwn, g.w, g.h, 2.01);   // overlap its own part a little so the two fuse
    for (let i = 0; i < ring.length; i++) if ((footAll[i] && !footOwn[i]) || own2[i]) ring[i] = 0;
    const polys = maskToPolys(ring, g.w, g.h, { mmPerPx: g.c });
    if (!polys.length) return null;
    const s = extrudePolysAt(polys, 0, thick);
    return s && transformSolid(s, 1, g.x0 + (g.w / 2 + 0.5) * g.c, 0, g.z0 + (g.h / 2 + 0.5) * g.c);
  }

  // ---------- jigsaw puzzles ----------
  // A picture cut into interlocking pieces. The cuts are exact curves (cubic Béziers) shared by
  // the two pieces on either side, so the pieces tile the puzzle perfectly; each piece is then
  // shrunk by half the fit gap by tracing its signed distance field, which cannot self-intersect
  // the way a polygon offset can. The same fields clip border pieces to a round or heart outline
  // and clip the picture's colours to each piece.

  // seeded random numbers: the same seed always cuts the same puzzle
  function seededRandom(seed) {
    let a = (Math.floor(Math.abs(seed)) || 1) >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // columns and rows for about `count` pieces that come out as square as possible
  function jigsawGrid(count, w, h) {
    count = Math.max(2, Math.round(count));
    let best = null;
    for (let nx = 1; nx <= count; nx++) {
      const ny = Math.max(1, Math.round(count / nx));
      if (nx * ny < 2) continue;
      const score = 2 * Math.abs(Math.log((w / nx) / (h / ny))) + 1.5 * Math.abs(Math.log(nx * ny / count));
      if (!best || score < best.score) best = { nx, ny, score };
    }
    return { nx: best.nx, ny: best.ny };
  }
  const JIG_STYLES = {
    classic: { hw: 1, R: 1, H: 1, nh: 1, kq: 0.5523 },
    round:   { hw: 0.92, R: 1.16, H: 1.02, nh: 0.8, kq: 0.5523 },
    square:  { hw: 1.04, R: 1.0, H: 0.98, nh: 1.1, kq: 0.93 }
  };
  const jigStyle = k => Object.prototype.hasOwnProperty.call(JIG_STYLES, k) ? JIG_STYLES[k] : JIG_STYLES.classic;
  // one cut from A to B. prm.knob false gives a gently wavy line; otherwise a knob on side prm.s.
  // Sizes are in units of the piece size u (times the knob scale), positions along the edge in L.
  function jigsawEdge(A, B, prm, u) {
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1e-9, tx = dx / L, ty = dy / L, sg = prm.s;
    const to = (x, y) => [A[0] + tx * x - ty * sg * y, A[1] + ty * x + tx * sg * y];
    const pts = [[A[0], A[1]]];
    const bez = (p0, p1, p2, p3, n) => {
      for (let k = 1; k <= n; k++) {
        const t = k / n, m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
        pts.push(to(a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]));
      }
    };
    if (!prm.knob) {
      bez([0, 0], [L / 3, prm.w1 * u], [2 * L / 3, prm.w2 * u], [L, 0], 12);
      pts[pts.length - 1] = [B[0], B[1]];
      return { pts, k0: -1, k1: -1 };
    }
    const st = jigStyle(prm.style), q = u * prm.q;
    const hwL = prm.hwL * st.hw * q, hwR = prm.hwR * st.hw * q, fL = prm.fL * q, fR = prm.fR * q;
    const nh = prm.nh * st.nh * q, RL = prm.RL * st.R * q, RR = prm.RR * st.R * q, Hc = prm.H * st.H * q, ln = prm.lean * q;
    const foot = Math.max(hwL + fL, RL - ln, hwR + fR, RR + ln);
    const c = Math.min(Math.max(prm.c * L, foot + 0.1 * L), L - foot - 0.1 * L);
    const S0 = [c - hwL - fL, 0], N1 = [c - hwL, nh], HL = [c + ln - RL, Hc], T = [c + ln, Hc + (RL + RR) / 2];
    const HR = [c + ln + RR, Hc], N2 = [c + hwR, nh], S1 = [c + hwR + fR, 0], kq = st.kq, g = (Hc - nh) * 0.6;
    bez([0, 0], [S0[0] * 0.35, prm.w1 * u], [S0[0] * 0.7, 0], S0, 8);
    const k0 = pts.length - 1;
    bez(S0, [S0[0] + fL * 0.55, 0], [N1[0], nh * 0.45], N1, 6);                 // shoulder into the neck
    bez(N1, [N1[0], nh + g], [HL[0], Hc - g * 0.8], HL, 10);                   // neck out to the head
    bez(HL, [HL[0], Hc + RL * kq], [T[0] - RL * kq, T[1]], T, 10);             // head, left half of the top
    bez(T, [T[0] + RR * kq, T[1]], [HR[0], Hc + RR * kq], HR, 10);             // head, right half of the top
    bez(HR, [HR[0], Hc - g * 0.8], [N2[0], nh + g], N2, 10);
    bez(N2, [N2[0], nh * 0.45], [S1[0] - fR * 0.55, 0], S1, 6);
    const k1 = pts.length - 1;
    bez(S1, [S1[0] + (L - S1[0]) * 0.3, 0], [S1[0] + (L - S1[0]) * 0.65, prm.w2 * u], [L, 0], 8);
    pts[pts.length - 1] = [B[0], B[1]];
    return { pts, k0, k1 };
  }
  // signed distance from a point to a closed ring, positive inside
  function ringDistance(ring, x, y) {
    let best = Infinity, inside = false;
    for (let i = 0, n = ring.length, j = n - 1; i < n; j = i++) {
      const a = ring[j], b = ring[i], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-12;
      let t = ((x - a[0]) * dx + (y - a[1]) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = a[0] + t * dx - x, ey = a[1] + t * dy - y, d = ex * ex + ey * ey;
      if (d < best) best = d;
      if ((b[1] > y) !== (a[1] > y) && x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0]) inside = !inside;
    }
    return inside ? Math.sqrt(best) : -Math.sqrt(best);
  }
  const ROW_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";            // no I or O: they read as 1 and 0

  // The cut: o = { w, h, nx, ny, seed, vary 0..1, knob 0.7..1.3, style, outline (ring, or null for
  // the full rectangle), gap }. Returns the pieces as exact rings (before the gap) and every cut.
  function jigsawCut(o) {
    const W = o.w, H = o.h, nx = Math.max(1, o.nx | 0), ny = Math.max(1, o.ny | 0), px = W / nx, py = H / ny, u = Math.min(px, py);
    const rnd = seededRandom(o.seed || 1), U = (a, b) => a + (b - a) * rnd();
    const vary = Math.max(0, Math.min(1, o.vary ?? 0.5)), ks = Math.max(0.5, Math.min(1.5, o.knob ?? 1));
    const style = Object.prototype.hasOwnProperty.call(JIG_STYLES, o.style) ? o.style : "classic", outline = o.outline && o.outline.length > 2 ? o.outline : null;
    // corners: a jittered grid; corners on the rectangle's border only slide along it
    const cn = (i, j) => j * (nx + 1) + i, corners = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const jx = i > 0 && i < nx ? vary * U(-0.075, 0.075) * px : 0, jy = j > 0 && j < ny ? vary * U(-0.075, 0.075) * py : 0;
      corners.push([-W / 2 + i * px + jx, -H / 2 + j * py + jy]);
    }
    // every edge's random shape is drawn up front, in a fixed order, so later fixes never shift the dice
    const edges = [], edgeAt = new Map(), mk = (kind, i, j, a, b, interior) => {
      const prm = {
        knob: interior, s: rnd() < 0.5 ? 1 : -1, style, q: ks,
        c: 0.5 + vary * U(-0.06, 0.06), hwL: 0.082 * (1 + vary * U(-0.12, 0.12)), hwR: 0.082 * (1 + vary * U(-0.12, 0.12)),
        fL: 0.075 * (1 + vary * U(-0.2, 0.2)), fR: 0.075 * (1 + vary * U(-0.2, 0.2)), nh: 0.075 * (1 + vary * U(-0.15, 0.15)),
        RL: 0.134 * (1 + vary * U(-0.1, 0.14)), H: 0.212 * (1 + vary * U(-0.1, 0.1)), lean: vary * U(-0.035, 0.035),
        w1: vary * U(-0.05, 0.05), w2: vary * U(-0.05, 0.05)
      };
      prm.RR = prm.RL * (1 + vary * U(-0.08, 0.08));
      const e = { kind, i, j, a, b, prm, interior };
      edgeAt.set(kind + i + "," + j, edges.length); edges.push(e);
    };
    for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) mk("h", i, j, cn(i, j), cn(i + 1, j), j > 0 && j < ny);
    for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) mk("v", i, j, cn(i, j), cn(i, j + 1), i > 0 && i < nx);
    const shape = e => { const r = jigsawEdge(corners[e.a], corners[e.b], e.prm, u); e.pts = r.pts; e.k0 = r.k0; e.k1 = r.k1; };
    edges.forEach(e => { if (!e.interior) e.prm.w1 = e.prm.w2 = 0; shape(e); });
    // a round or heart outline: a knob must stay well inside it, or it would be sliced off
    let flattened = 0;
    if (outline) {
      const margin = 0.1 * u;
      const fits = e => { for (let k = e.k0; k <= e.k1; k++) if (ringDistance(outline, e.pts[k][0], e.pts[k][1]) < margin) return false; return true; };
      edges.forEach(e => {
        if (!e.prm.knob || fits(e)) return;
        e.prm.s = -e.prm.s; shape(e);
        if (fits(e)) return;
        e.prm.knob = false; shape(e);
        if (e.pts.some(p => ringDistance(outline, p[0], p[1]) > 0)) flattened++;
      });
    }
    // cells: bottom and right edges forward, top and left reversed, so each ring runs anticlockwise
    const E = (k, i, j) => edges[edgeAt.get(k + i + "," + j)];
    const cellEdges = (i, j) => [[E("h", i, j), 1, [i, j - 1]], [E("v", i + 1, j), 1, [i + 1, j]], [E("h", i, j + 1), -1, [i, j + 1]], [E("v", i, j), -1, [i - 1, j]]];
    // two knobs in one cell must not run into each other: shrink the one that reaches too far
    const minGap = 0.07 * u + (o.gap || 0);
    for (let pass = 0; pass < 6; pass++) {
      let changed = false;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const list = cellEdges(i, j).map(x => x[0]);
        for (const e of list) {
          if (!e.prm.knob) continue;
          let near = Infinity;
          for (const f of list) {
            if (f === e) continue;
            for (let k = e.k0; k <= e.k1; k += 2) {
              const p = e.pts[k];
              for (let m = 0; m < f.pts.length; m++) { const d = (p[0] - f.pts[m][0]) ** 2 + (p[1] - f.pts[m][1]) ** 2; if (d < near) near = d; }
            }
          }
          if (Math.sqrt(near) < minGap) { e.prm.q *= 0.9; if (e.prm.q < ks * 0.55) e.prm.knob = false; shape(e); changed = true; }
        }
      }
      if (!changed) break;
    }
    // which cells take part, and how much of each lies inside the outline
    const cellArea = px * py, cells = [];
    const quad = (i, j) => [corners[cn(i, j)], corners[cn(i + 1, j)], corners[cn(i + 1, j + 1)], corners[cn(i, j + 1)]];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const Q = quad(i, j), cx = (Q[0][0] + Q[1][0] + Q[2][0] + Q[3][0]) / 4, cy = (Q[0][1] + Q[1][1] + Q[2][1] + Q[3][1]) / 4;
      cells.push({ i, j, area: Math.abs(area2(Q)), anchor: [cx, cy], inside: 1 });
    }
    if (outline) {
      const inQ = (Q, x, y) => pointInLoop([x, y], Q), inO = insideRing(outline);
      // outline points mark every cell it passes through, so thin slivers along it are never lost
      const touched = new Set();
      for (let k = 0, n = outline.length; k < n; k++) {
        const a = outline[k], b = outline[(k + 1) % n], steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (u * 0.05)));
        for (let s = 0; s < steps; s++) {
          const x = a[0] + (b[0] - a[0]) * s / steps, y = a[1] + (b[1] - a[1]) * s / steps;
          const i = Math.floor((x + W / 2) / px), j = Math.floor((y + H / 2) / py);
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const ii = i + di, jj = j + dj;
            if (ii >= 0 && jj >= 0 && ii < nx && jj < ny && inQ(quad(ii, jj), x, y)) touched.add(jj * nx + ii);
          }
        }
      }
      cells.forEach((c, k) => {
        const Q = quad(c.i, c.j), all = Q.every(p => inO(p[0], p[1]));
        if (all && !touched.has(k)) return;
        let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
        Q.forEach(p => { mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); });
        const N = 24; let inq = 0, both = 0, sx = 0, sy = 0;
        for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
          const x = mnx + (a + 0.5) / N * (mxx - mnx), y = mny + (b + 0.5) / N * (mxy - mny);
          if (!inQ(Q, x, y)) continue; inq++;
          if (inO(x, y)) { both++; sx += x; sy += y; }
        }
        c.inside = inq ? both / inq : 0;
        if (both) c.anchor = [sx / both, sy / both];
        if (!both && touched.has(k)) c.inside = 0.5 / (N * N);
      });
    }
    // pieces: every cell with anything inside the outline; small border cells join a neighbour
    const parent = cells.map((_, k) => k), find = k => { while (parent[k] !== k) k = parent[k] = parent[parent[k]]; return k; };
    const alive = cells.map(c => c.inside > 0), gArea = cells.map(c => c.area * c.inside);
    if (outline) {
      const inO = insideRing(outline);
      const sharedInside = e => { let n = 0; for (let k = 0; k < e.pts.length; k += 3) if (inO(e.pts[k][0], e.pts[k][1])) n++; return n; };
      for (let guard = 0; guard < cells.length; guard++) {
        let worst = -1, wa = Infinity;
        cells.forEach((c, k) => { if (alive[k] && find(k) === k && gArea[k] < 0.45 * cellArea && gArea[k] < wa && !c.done) { wa = gArea[k]; worst = k; } });
        if (worst < 0) break;
        let best = -1, bs = 0;
        cells.forEach((c, k) => {
          if (!alive[k] || find(k) !== worst) return;
          for (const [e, , [ii, jj]] of cellEdges(c.i, c.j)) {
            if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
            const kk = jj * nx + ii; if (!alive[kk] || find(kk) === worst) continue;
            const s = sharedInside(e) + gArea[find(kk)] / cellArea * 0.01;
            if (s > bs) { bs = s; best = find(kk); }
          }
        });
        if (best < 0 || bs < 1) { cells[worst].done = true; continue; }
        parent[worst] = best; gArea[best] += gArea[worst];
      }
    }
    // each group's outline: its cells' edges that do not lead to another cell of the same group
    const groups = new Map();
    cells.forEach((c, k) => { if (alive[k]) { const r = find(k); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(k); } });
    const pieces = [], bleed = Math.max(2, u * 0.1);
    const letters = ny <= ROW_LETTERS.length;
    for (const [root, members] of groups) {
      const set = new Set(members), out = new Map();
      for (const k of members) {
        const c = cells[k];
        for (const [e, dir, [ii, jj]] of cellEdges(c.i, c.j)) {
          if (ii >= 0 && jj >= 0 && ii < nx && jj < ny && set.has(jj * nx + ii)) continue;
          const from = dir > 0 ? e.a : e.b, to = dir > 0 ? e.b : e.a, pts = dir > 0 ? e.pts : e.pts.slice().reverse();
          if (!out.has(from)) out.set(from, []);
          out.get(from).push({ to, pts, border: !e.interior, used: false });
        }
      }
      // fieldRings push the border edges outward, so a piece is shrunk along its cuts only;
      // the outline itself (clip) then gives the exact outer edge
      const rings = [], fieldRings = [];
      for (const [, list] of out) for (const seg of list) {
        if (seg.used) continue;
        const ring = [], fring = []; let cur = seg, guard = 0;
        while (cur && !cur.used && guard++ < 4 * members.length + 8) {
          cur.used = true;
          for (let k = 0; k < cur.pts.length - 1; k++) ring.push(cur.pts[k]);
          if (cur.border) {
            const A = cur.pts[0], B = cur.pts[cur.pts.length - 1], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
            const nx = (B[1] - A[1]) / l * bleed, ny = -(B[0] - A[0]) / l * bleed;
            fring.push(A, [A[0] + nx, A[1] + ny], [B[0] + nx, B[1] + ny]);
          } else for (let k = 0; k < cur.pts.length - 1; k++) fring.push(cur.pts[k]);
          const nxt = (out.get(cur.to) || []).find(s => !s.used);
          cur = nxt;
        }
        if (ring.length > 2) { rings.push(ring); fieldRings.push(fring); }
      }
      const main = members.reduce((a, k) => cells[k].area * cells[k].inside > cells[a].area * cells[a].inside ? k : a, members[0]);
      const mc = cells[main], row = ny - 1 - mc.j;
      pieces.push({ id: pieces.length, i: mc.i, j: mc.j, cells: members.map(k => [cells[k].i, cells[k].j]), rings, fieldRings,
        anchor: mc.anchor, area: gArea[root], label: letters ? ROW_LETTERS[row] + (mc.i + 1) : "" });
    }
    pieces.sort((a, b) => (b.j - a.j) || (a.i - b.i));
    pieces.forEach((p, k) => { p.id = k; if (!p.label) p.label = String(k + 1); });
    // cuts between two different pieces (for the preview and a laser-cut SVG)
    const cuts = edges.filter(e => {
      if (!e.interior) return false;
      const [a, b] = e.kind === "h" ? [[e.i, e.j - 1], [e.i, e.j]] : [[e.i - 1, e.j], [e.i, e.j]];
      const ka = a[1] * nx + a[0], kb = b[1] * nx + b[0];
      return alive[ka] && alive[kb] && find(ka) !== find(kb);
    }).map(e => e.pts);
    const knobs = edges.filter(e => e.interior && e.prm.knob);
    const neck = knobs.length ? Math.min(...knobs.map(e => (e.prm.hwL + e.prm.hwR) * jigStyle(style).hw * e.prm.q * u)) : 0;
    const clip = outline || [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]];
    return { w: W, h: H, nx, ny, u, px, py, pieces, cuts, outline, clip, flattened, neck, style };
  }

  // a banded signed distance field of closed rings (even-odd), positive inside, clamped to ±band.
  // Grid nodes sit at (x0 + i s, y1 - j s): rows run downwards like an image.
  function ringField(rings, g, band) {
    const { w, h, x0, y1, s } = g, f = new Float32Array(w * h).fill(-band), xs = [];
    for (let j = 0; j < h; j++) {
      const y = y1 - j * s; xs.length = 0;
      for (const R of rings) for (let a = 0, n = R.length, b = n - 1; a < n; b = a++) {
        const p = R[a], q = R[b];
        if ((p[1] > y) !== (q[1] > y)) xs.push(p[0] + (y - p[1]) * (q[0] - p[0]) / (q[1] - p[1]));
      }
      if (xs.length < 2) continue;
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k] - x0) / s)), i1 = Math.min(w - 1, Math.floor((xs[k + 1] - x0) / s));
        for (let i = i0; i <= i1; i++) f[j * w + i] = band;
      }
    }
    const gx1 = x0 + (w - 1) * s, gy0 = y1 - (h - 1) * s;
    for (const R of rings) for (let a = 0, n = R.length, b = n - 1; a < n; b = a++) {
      const ax = R[b][0], ay = R[b][1], bx = R[a][0], by = R[a][1];
      if (Math.max(ax, bx) + band < x0 || Math.min(ax, bx) - band > gx1 || Math.max(ay, by) + band < gy0 || Math.min(ay, by) - band > y1) continue;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - band - x0) / s)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + band - x0) / s));
      const j0 = Math.max(0, Math.floor((y1 - Math.max(ay, by) - band) / s)), j1 = Math.min(h - 1, Math.ceil((y1 - Math.min(ay, by) + band) / s));
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-12;
      for (let j = j0; j <= j1; j++) {
        const y = y1 - j * s, row = j * w;
        for (let i = i0; i <= i1; i++) {
          const x = x0 + i * s;
          let t = ((x - ax) * dx + (y - ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = ax + t * dx - x, ey = ay + t * dy - y, d = Math.sqrt(ex * ex + ey * ey), v = f[row + i];
          if (d < (v < 0 ? -v : v)) f[row + i] = v > 0 ? d : -d;
        }
      }
    }
    return f;
  }
  function gridAround(rings, s, pad) {
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
    for (const R of rings) for (const p of R) { if (p[0] < mnx) mnx = p[0]; if (p[0] > mxx) mxx = p[0]; if (p[1] < mny) mny = p[1]; if (p[1] > mxy) mxy = p[1]; }
    const x0 = mnx - pad - 2 * s, y1 = mxy + pad + 2 * s;
    return { x0, y1, s, w: Math.ceil((mxx - mnx + 2 * pad) / s) + 5, h: Math.ceil((mxy - mny + 2 * pad) / s) + 5, mnx, mxx, mny, mxy };
  }
  // trace a field on such a grid at iso, in millimetres
  function gridPolys(f, g, iso, minArea) {
    const polys = fieldToPolys(f, g.w, g.h, { mmPerPx: g.s, iso, eps: g.s * 0.08, minSeg: g.s * 0.2, minArea: minArea ?? g.s * g.s * 6 });
    const ox = g.x0 + (g.w / 2 - 0.5) * g.s, oy = g.y1 - (g.h / 2 - 0.5) * g.s;
    const mv = L => L.map(p => [p[0] + ox, p[1] + oy]);
    return polys.map(p => ({ outer: mv(p.outer), holes: p.holes.map(mv) }));
  }
  // the band of an outline between two offsets (negative = outside): a frame, a tray wall
  function outlineBand(ring, lo, hi, s) {
    const reach = Math.max(Math.abs(lo), isFinite(hi) ? Math.abs(hi) : 0);
    const g = gridAround([ring], s, reach), band = reach + 4 * s, f = ringField([ring], g, band);
    for (let k = 0; k < f.length; k++) { const v = f[k]; f[k] = isFinite(hi) ? Math.min(v - lo, hi - v) : v - lo; }
    return gridPolys(f, g, 0);
  }

  // ---------- a small stroke font for labels engraved on the back of each piece ----------
  // glyphs on a 4 x 6 grid, y up; each stroke is a polyline of x,y pairs
  const STROKE_FONT = {
    "0": [[0, 0, 4, 0, 4, 6, 0, 6, 0, 0], [0, 0, 4, 6]], "1": [[1, 5, 2, 6, 2, 0], [1, 0, 3, 0]], "2": [[0, 6, 4, 6, 4, 3, 0, 3, 0, 0, 4, 0]],
    "3": [[0, 6, 4, 6, 4, 0, 0, 0], [1, 3, 4, 3]], "4": [[0, 6, 0, 3, 4, 3], [3, 6, 3, 0]], "5": [[4, 6, 0, 6, 0, 3, 3, 3, 4, 2, 4, 1, 3, 0, 0, 0]],
    "6": [[3.5, 6, 1, 6, 0, 4.5, 0, 0, 4, 0, 4, 3, 0, 3]], "7": [[0, 6, 4, 6, 1, 0]], "8": [[0, 0, 4, 0, 4, 6, 0, 6, 0, 0], [0, 3, 4, 3]],
    "9": [[4, 3, 0, 3, 0, 6, 4, 6, 4, 1.5, 3, 0, 0.5, 0]],
    A: [[0, 0, 0, 4, 2, 6, 4, 4, 4, 0], [0, 3, 4, 3]], B: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0, 3], [3, 3, 4, 2, 4, 1, 3, 0, 0, 0]],
    C: [[4, 6, 0, 6, 0, 0, 4, 0]], D: [[0, 0, 0, 6, 2, 6, 4, 4, 4, 2, 2, 0, 0, 0]], E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3, 3, 3]],
    F: [[4, 6, 0, 6, 0, 0], [0, 3, 3, 3]], G: [[4, 6, 0, 6, 0, 0, 4, 0, 4, 3, 2, 3]], H: [[0, 6, 0, 0], [4, 6, 4, 0], [0, 3, 4, 3]],
    J: [[4, 6, 4, 0, 0, 0, 0, 2]], K: [[0, 6, 0, 0], [4, 6, 0, 3, 4, 0]], L: [[0, 6, 0, 0, 4, 0]], M: [[0, 0, 0, 6, 2, 3, 4, 6, 4, 0]],
    N: [[0, 0, 0, 6, 4, 0, 4, 6]], P: [[0, 0, 0, 6, 4, 6, 4, 3, 0, 3]], Q: [[0, 0, 0, 6, 4, 6, 4, 0, 0, 0], [2, 2, 4, 0]],
    R: [[0, 0, 0, 6, 4, 6, 4, 3, 0, 3], [2, 3, 4, 0]], S: [[4, 6, 0, 6, 0, 3, 4, 3, 4, 0, 0, 0]], T: [[0, 6, 4, 6], [2, 6, 2, 0]],
    U: [[0, 6, 0, 0, 4, 0, 4, 6]], V: [[0, 6, 2, 0, 4, 6]], W: [[0, 6, 1, 0, 2, 3, 3, 0, 4, 6]], X: [[0, 6, 4, 0], [4, 6, 0, 0]],
    Y: [[0, 6, 2, 3, 4, 6], [2, 3, 2, 0]], Z: [[0, 6, 4, 6, 0, 0, 4, 0]],
    // for labels on boxes and strips (jigsaw rows skip I and O so they cannot be misread as 1 and 0)
    I: [[1, 6, 3, 6], [2, 6, 2, 0], [1, 0, 3, 0]], O: [[0, 0, 4, 0, 4, 6, 0, 6, 0, 0]],
    "-": [[0.5, 3, 3.5, 3]], "+": [[0.5, 3, 3.5, 3], [2, 1.5, 2, 4.5]], "/": [[0, 0, 4, 6]], ".": [[1.8, 0, 2.2, 0]],
    ":": [[1.8, 1, 2.2, 1], [1.8, 4.5, 2.2, 4.5]], "%": [[0, 0, 4, 6], [0.5, 5, 1, 5.5], [3, 0.5, 3.5, 1]], " ": []
  };
  // text -> line segments in millimetres, centred on (cx, cy); mirror for reading from the back
  function strokeText(text, cx, cy, height, mirror) {
    const u = height / 6, adv = 6.6, chars = String(text).toUpperCase().split("").filter(ch => STROKE_FONT[ch]);
    const width = chars.length * adv - (adv - 4), segs = [];
    chars.forEach((ch, n) => STROKE_FONT[ch].forEach(L => {
      for (let k = 0; k + 3 < L.length; k += 2) {
        let x0 = (n * adv + L[k] - width / 2) * u, x1 = (n * adv + L[k + 2] - width / 2) * u;
        if (mirror) { x0 = -x0; x1 = -x1; }
        segs.push([cx + x0, cy + (L[k + 1] - 3) * u, cx + x1, cy + (L[k + 3] - 3) * u]);
      }
    }));
    return { segs, width: width * u, height };
  }
  // stroke text as filled outlines: everything within `half` of a stroke (a pen 2 × half wide),
  // traced from a distance field on a grid of s millimetres
  function strokePolys(segs, half, s) {
    if (!segs || !segs.length || !(half > 0)) return [];
    let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
    for (const q of segs) { mnx = Math.min(mnx, q[0], q[2]); mxx = Math.max(mxx, q[0], q[2]); mny = Math.min(mny, q[1], q[3]); mxy = Math.max(mxy, q[1], q[3]); }
    s = s > 0 ? s : Math.max(0.02, half / 5);
    const pad = half + 3 * s, x0 = mnx - pad, y1 = mxy + pad;
    const w = Math.ceil((mxx - mnx + 2 * pad) / s) + 1, h = Math.ceil((mxy - mny + 2 * pad) / s) + 1;
    const F = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = x0 + i * s, y = y1 - j * s; let d = Infinity;
      for (const q of segs) {
        const dx = q[2] - q[0], dy = q[3] - q[1], L2 = dx * dx + dy * dy || 1e-12;
        let t = ((x - q[0]) * dx + (y - q[1]) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = q[0] + t * dx - x, ey = q[1] + t * dy - y, dd = ex * ex + ey * ey; if (dd < d) d = dd;
      }
      F[j * w + i] = half - Math.sqrt(d);
    }
    return gridPolys(F, { x0, y1, s, w, h }, 0, s * s * 2);
  }

  // Where a label fits on a piece: the spot whose strokes keep the most plastic between them and
  // the piece's edge, nearest the middle on a tie. Knob sockets cut deep into a piece, so the
  // middle is often not it. Shrinks the text (down to minHeight) before giving up.
  function placeLabel(F, g, L) {
    const inside = new Uint8Array(g.w * g.h);
    for (let k = 0; k < inside.length; k++) inside[k] = F[k] < 0 ? 1 : 0;
    const D = edt(inside, g.w, g.h), s = g.s;                 // distance to the outside, in grid steps
    const at = (x, y) => { const i = Math.round((x - g.x0) / s), j = Math.round((g.y1 - y) / s); return i < 0 || j < 0 || i >= g.w || j >= g.h ? 0 : D[j * g.w + i] * s; };
    const cx0 = (g.mnx + g.mxx) / 2, cy0 = (g.mny + g.mxy) / 2, pref = L.near || [cx0, cy0];
    for (let hgt = L.height; hgt >= L.minHeight - 1e-9; hgt *= 0.85) {
      const half = Math.max(L.minHalf || 0.25, hgt * 0.1), probe = strokeText(L.text, 0, 0, hgt, L.mirror);
      const pts = [];
      probe.segs.forEach(q => { for (let t = 0; t <= 1.0001; t += 0.25) pts.push([q[0] + (q[2] - q[0]) * t, q[1] + (q[3] - q[1]) * t]); });
      const need = half + (L.margin ?? 0.8), step = Math.max(s, 0.35);
      let best = null;
      for (let y = g.mny; y <= g.mxy; y += step) for (let x = g.mnx; x <= g.mxx; x += step) {
        if (at(x, y) < need) continue;
        let clear = Infinity;
        for (const p of pts) { const d = at(x + p[0], y + p[1]); if (d < clear) clear = d; if (clear < need) break; }
        if (clear < need) continue;
        const score = Math.min(clear, need + 1.5) * 10 - Math.hypot(x - pref[0], y - pref[1]);
        if (!best || score > best.score) best = { score, x, y };
      }
      if (best) return { segs: strokeText(L.text, best.x, best.y, hgt, L.mirror).segs, half, at: [best.x, best.y], height: hgt };
    }
    return null;
  }
  // One piece, shrunk by half the gap along its cuts and clipped to the outline (pass cut.clip,
  // the outline or the full rectangle, so the puzzle's outer edge stays exact), for extruding:
  // o = { gap, s, outline, extra (first-layer inset), label (see placeLabel), colours: [{ slot, cov, gx, gy, cell, W, H }] }
  // Returns { body, first (first layer, if different), top: [{ slot, polys }] }.
  function jigsawPiece(piece, o) {
    const s = o.s, g2 = Math.max(0, o.gap || 0) / 2, extra = Math.max(0, o.extra || 0);
    const band = g2 + extra + 4 * s, g = gridAround(piece.rings, s, 0), N = g.w * g.h;
    const F = ringField(o.outline && piece.fieldRings ? piece.fieldRings : piece.rings, g, band);
    for (let k = 0; k < N; k++) F[k] -= g2;
    if (o.outline) { const Fo = ringField([o.outline], g, band); for (let k = 0; k < N; k++) if (Fo[k] < F[k]) F[k] = Fo[k]; }
    const minArea = Math.max(g.s * g.s * 6, 0.5);
    const body = gridPolys(F, g, 0, minArea);
    const out = { body, first: null, top: [] };
    if (!body.length) return out;
    // the first layer: pulled in a little more, and with the label cut out of it
    const lab = o.label && o.label.text ? placeLabel(F, g, o.label) : null;
    out.label = lab;
    if (extra > 0 || lab) {
      const B = new Float32Array(F);
      if (extra > 0) for (let k = 0; k < N; k++) B[k] -= extra;
      if (lab) {
        const hw = lab.half, S = lab.segs;
        let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
        S.forEach(q => { mnx = Math.min(mnx, q[0], q[2]); mxx = Math.max(mxx, q[0], q[2]); mny = Math.min(mny, q[1], q[3]); mxy = Math.max(mxy, q[1], q[3]); });
        const r = hw + 3 * s;
        const i0 = Math.max(0, Math.floor((mnx - r - g.x0) / s)), i1 = Math.min(g.w - 1, Math.ceil((mxx + r - g.x0) / s));
        const j0 = Math.max(0, Math.floor((g.y1 - mxy - r) / s)), j1 = Math.min(g.h - 1, Math.ceil((g.y1 - mny + r) / s));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const x = g.x0 + i * s, y = g.y1 - j * s; let d = Infinity;
          for (const q of S) {
            const dx = q[2] - q[0], dy = q[3] - q[1], L2 = dx * dx + dy * dy || 1e-12;
            let t = ((x - q[0]) * dx + (y - q[1]) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const ex = q[0] + t * dx - x, ey = q[1] + t * dy - y, dd = ex * ex + ey * ey; if (dd < d) d = dd;
          }
          const inText = hw - Math.sqrt(d), k = j * g.w + i;
          if (-inText < B[k]) B[k] = -inText;
        }
      }
      out.first = gridPolys(B, g, 0, minArea);
    }
    // the picture's colours, clipped to the piece
    const cols = o.colours || [];
    if (cols.length) {
      const present = cols.filter(c => {
        const i0 = Math.max(0, Math.floor((g.mnx + c.W / 2) / c.cell) - 1), i1 = Math.min(c.gx - 1, Math.ceil((g.mxx + c.W / 2) / c.cell) + 1);
        const j0 = Math.max(0, Math.floor((c.H / 2 - g.mxy) / c.cell) - 1), j1 = Math.min(c.gy - 1, Math.ceil((c.H / 2 - g.mny) / c.cell) + 1);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (c.cov[j * c.gx + i] > 0.5) return true;
        return false;
      });
      if (present.length === 1) out.top.push({ slot: present[0].slot, polys: body });
      else {
       const fields = present.map(c => {
        const G = new Float32Array(N), k = 3 * c.cell;
        for (let j = 0; j < g.h; j++) {
          const py = Math.min(c.gy - 1, Math.max(0, (c.H / 2 - (g.y1 - j * s)) / c.cell - 0.5)), y0 = Math.min(c.gy - 2, Math.floor(py)), fy = py - y0;
          for (let i = 0; i < g.w; i++) {
            const n = j * g.w + i; if (F[n] < -2 * s) { G[n] = F[n]; continue; }
            const qx = Math.min(c.gx - 1, Math.max(0, (g.x0 + i * s + c.W / 2) / c.cell - 0.5)), x0 = Math.min(c.gx - 2, Math.floor(qx)), fx = qx - x0;
            const a = c.cov[y0 * c.gx + x0], b = c.cov[y0 * c.gx + x0 + 1], cc = c.cov[(y0 + 1) * c.gx + x0], d = c.cov[(y0 + 1) * c.gx + x0 + 1];
            const v = ((a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + d * fx) * fy - 0.5) * k;
            G[n] = v < F[n] ? v : F[n];
          }
        }
        return G;
       });
       // a colour cut by the piece's edge close to its own edge leaves a strip thinner than the nozzle: per piece, each
       // cell gets its colour, the slivers go to the colour beside them (cells outside the piece count as none, so a
       // strip along the cut is measured as thin), and the fields follow the cells that changed (Session 76)
       if (o.nozzle > 0) {
         const L = new Int8Array(N).fill(-1);
         for (let n = 0; n < N; n++) {
           if (F[n] <= 0) continue;
           let best = -1, bv = 0;
           for (let c = 0; c < fields.length; c++) if (fields[c][n] > bv) { bv = fields[c][n]; best = c; }
           L[n] = best;
         }
         // on a grid no finer than a fifth of the nozzle's width across (the piece's grid is often a fifth of that):
         // a coarse cell takes the colour most of its cells have. A cell keeps its colour when its coarse cell or one
         // beside it kept that colour; otherwise it was part of a sliver (or a scrap of one in a coarse cell another
         // colour has most of) and takes its coarse cell's colour. Four to sixteen times fewer cells to open
         const f = Math.max(1, Math.floor(o.nozzle / (2.5 * s))), e = s * 0.5;
         let L2 = L;
         if (f === 1) L2 = dropSlivers(L, g.w, g.h, o.nozzle * 0.5 / s + 0.5);
         else {
           const cw = Math.ceil(g.w / f), ch = Math.ceil(g.h / f), K = new Int8Array(cw * ch), cnt = new Int32Array(fields.length + 1);
           for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
             cnt.fill(0);
             for (let y = cy * f; y < Math.min(g.h, cy * f + f); y++) for (let x = cx * f; x < Math.min(g.w, cx * f + f); x++) cnt[L[y * g.w + x] + 1]++;
             let best = 0; for (let c = 1; c < cnt.length; c++) if (cnt[c] > cnt[best]) best = c;
             K[cy * cw + cx] = best - 1;
           }
           const K2 = dropSlivers(K, cw, ch, o.nozzle * 0.5 / (s * f) + 0.5);
           L2 = new Int8Array(L);
           let changed = false; for (let k = 0; k < K.length; k++) if (K2[k] !== K[k]) { changed = true; break; }
           if (changed) for (let n = 0; n < N; n++) {
             const a = L[n]; if (a < 0) continue;
             const x = n % g.w, y = (n - x) / g.w, cx = (x / f) | 0, cy = (y / f) | 0, k = cy * cw + cx;
             if (K2[k] === a) continue;
             let kept = false, other = K2[k] >= 0 ? K2[k] : -1;
             for (let dy = -1; dy <= 1 && !kept; dy++) for (let dx = -1; dx <= 1; dx++) {
               const xx = cx + dx, yy = cy + dy; if (xx < 0 || yy < 0 || xx >= cw || yy >= ch) continue;
               const q = K2[yy * cw + xx]; if (q === a) { kept = true; break; } if (other < 0 && q >= 0) other = q;
             }
             if (!kept && other >= 0) L2[n] = other;
           }
         }
         // a changed cell: just inside its new colour and just outside every other. On the cells round it that did not
         // change (another colour's, none, or outside the piece) the new colour takes the old one's value, so its edge
         // falls where the old colour's did: against the piece's edge or the colour beside it, with no crack between
         const old = fields.map(G => G.slice());
         for (let n = 0; n < N; n++) if (L2[n] !== L[n]) {
           const nw = L2[n], was = L[n];
           for (let c = 0; c < fields.length; c++) fields[c][n] = c === nw ? Math.min(e, F[n]) : -e;
           if (nw < 0 || was < 0) continue;
           const x = n % g.w, y = (n - x) / g.w;
           for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
             const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= g.w || yy >= g.h) continue;
             const m = yy * g.w + xx;
             if (L2[m] !== L[m] || L2[m] === was || L2[m] === nw) continue;
             const v = Math.min(old[was][m], 0);
             if (fields[nw][m] < v) fields[nw][m] = v;
           }
         }
       }
       present.forEach((c, ci) => {
        const polys = gridPolys(fields[ci], g, 0, Math.max(g.s * g.s * 4, 0.05));
        if (polys.length) out.top.push({ slot: c.slot, polys });
       });
      }
    }
    return out;
  }

  // the cuts that are really cut: trimmed to a shaped outline (the grid runs past it), in mm
  function jigsawCutLines(cut) {
    const inO = cut.outline ? insideRing(cut.outline) : null, out = [];
    if (!inO) return cut.cuts.map(L => L.slice());
    const edge = (a, b) => { for (let it = 0; it < 14; it++) { const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (inO(c[0], c[1])) a = c; else b = c; } return a; };
    for (const L of cut.cuts) {
      let run = [];
      const flush = () => { if (run.length > 1) out.push(run); run = []; };
      for (let k = 0; k < L.length; k++) {
        const p = L[k], ok = inO(p[0], p[1]);
        if (ok && k > 0 && !inO(L[k - 1][0], L[k - 1][1])) run.push(edge(p, L[k - 1]));   // coming in: start on the outline
        if (ok) run.push(p);
        else if (run.length) { run.push(edge(run[run.length - 1], p)); flush(); }        // going out: stop on the outline
      }
      flush();
    }
    return out;
  }
  // the cut lines as a true-scale SVG, for a laser cutter or a vinyl plotter
  function jigsawSVG(cut, title) {
    const W = cut.w, H = cut.h, m = 5, f3 = v => (+v.toFixed(3)).toString();
    const toSvg = p => f3(p[0] + W / 2 + m) + "," + f3(H / 2 - p[1] + m);
    const paths = jigsawCutLines(cut).map(L => "M" + L.map(toSvg).join("L"));
    const ring = cut.outline || [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]];
    paths.push("M" + ring.map(toSvg).join("L") + "Z");
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + f3(W + 2 * m) + 'mm" height="' + f3(H + 2 * m) +
      'mm" viewBox="0 0 ' + f3(W + 2 * m) + " " + f3(H + 2 * m) + '">\n<title>' + esc(title || "Jigsaw") + " (" + cut.pieces.length + " pieces)</title>\n" +
      '<g fill="none" stroke="#ff0000" stroke-width="0.1" stroke-linejoin="round" stroke-linecap="round">\n' +
      paths.map(d => '<path d="' + d + '"/>').join("\n") + "\n</g>\n</svg>\n";
  }

  // ---------- lithophanes: a thickness grid as a closed solid ----------
  // Nodes u_i = u0 + i*c (i < gx), v_j = v0 + j*cv (j < gy, j = 0 at the bottom; cv defaults to c); thick[j*gx+i] > 0.
  // sdf (optional, same grid): <= 0 inside the outline. Each grid triangle is clipped to sdf <= 0
  // along straight lines between edge crossings; a crossing is keyed by its grid edge, so the two
  // triangles sharing an edge share the vertex and the sheet stays watertight. wrap joins the last
  // column to the first (a cylinder). map(u, v, w) -> [x, y, z] must be right-handed: the front
  // (w = thickness) faces +w, the back is w = 0. The back is a copy of the grid unless o.back says
  // it can be simpler: "flat" (map is affine: triangulate the outline itself) or "columns" (no
  // outline, straight lines along v at w = 0: one tall quad per column, e.g. a cylinder).
  function heightSheet(o) {
    const { gx, gy, u0, v0, c, thick, map } = o, cv = o.cv || c, wrap = !!o.wrap, NN = gx * gy;
    const sdf = o.sdf ? Float32Array.from(o.sdf) : null;
    if (sdf) for (let k = 0; k < NN; k++) if (Math.abs(sdf[k]) < 1e-6 * c) sdf[k] = 1e-6 * c;   // nothing exactly on the line
    const inside = k => !sdf || sdf[k] <= 0;
    // planar vertices: nodes keep their index, crossings are appended
    let U = new Float64Array(Math.max(16, NN >> 2)), V = new Float64Array(U.length), T = new Float64Array(U.length), nx = 0;
    const cross = new Map(), grow = () => { const n = U.length * 2, a = new Float64Array(n), b = new Float64Array(n), t = new Float64Array(n); a.set(U); b.set(V); t.set(T); U = a; V = b; T = t; };
    const nodeU = (k, iu) => u0 + iu * c;
    const crossing = (a, ia, b, ib) => {               // a, b node ids; ia, ib unwrapped column indices
      const key = a < b ? a * NN + b : b * NN + a;
      let id = cross.get(key);
      if (id === undefined) {
        const sa = sdf[a], sb = sdf[b], t = sa / (sa - sb);
        if (nx >= U.length) grow();
        U[nx] = nodeU(a, ia) + (nodeU(b, ib) - nodeU(a, ia)) * t;
        const ja = (a / gx) | 0, jb = (b / gx) | 0;
        V[nx] = v0 + (ja + (jb - ja) * t) * cv;
        T[nx] = thick[a] + (thick[b] - thick[a]) * t;
        id = NN + nx++; cross.set(key, id);
      }
      return id;
    };
    const tris = [], walls = [];
    const border = (a, b, ia, ib) => {                  // a triangle edge on the outside of the grid
      const ja = (a / gx) | 0, jb = (b / gx) | 0;
      if (ja === jb && (ja === 0 || ja === gy - 1)) return true;
      return !wrap && ia === ib && (ia === 0 || ia === gx - 1);
    };
    const poly = [], tag = [];
    const tri = (a, ia, b, ib, d, id) => {              // counter-clockwise in (u, v)
      // all three corners on the sheet, as nearly all are: straight in, with no lists made (Session 28)
      if (!sdf || (sdf[a] <= 0 && sdf[b] <= 0 && sdf[d] <= 0)) {
        tris.push(a, b, d);
        if (border(a, b, ia, ib)) walls.push(a, b);
        if (border(b, d, ib, id)) walls.push(b, d);
        if (border(d, a, id, ia)) walls.push(d, a);
        return;
      }
      const vs = [a, b, d], is = [ia, ib, id];
      const inn = vs.map(inside);
      if (!inn[0] && !inn[1] && !inn[2]) return;
      poly.length = 0; tag.length = 0;
      for (let k = 0; k < 3; k++) {
        const k2 = (k + 1) % 3, P = vs[k], Q = vs[k2];
        if (inn[k]) { poly.push(P); tag.push(k); }
        if (inn[k] !== inn[k2]) { poly.push(crossing(P, is[k], Q, is[k2])); tag.push(inn[k] ? -1 : k); }
      }
      for (let k = 1; k + 1 < poly.length; k++) tris.push(poly[0], poly[k], poly[k + 1]);
      for (let k = 0; k < poly.length; k++) {
        const e = tag[k], A = poly[k], B = poly[(k + 1) % poly.length];
        if (e === -1 || border(vs[e], vs[(e + 1) % 3], is[e], is[(e + 1) % 3])) walls.push(A, B);
      }
    };
    const cols = wrap ? gx : gx - 1;
    for (let j = 0; j < gy - 1; j++) for (let i = 0; i < cols; i++) {
      const i2 = i + 1, w2 = i2 % gx;
      const a = j * gx + i, b = j * gx + w2, cc = (j + 1) * gx + w2, d = (j + 1) * gx + i;
      if ((i + j) & 1) { tri(a, i, b, i2, cc, i2); tri(a, i, cc, i2, d, i); }
      else { tri(a, i, b, i2, d, i); tri(b, i2, cc, i2, d, i); }
    }
    if (!tris.length) return null;
    // 3D: a top and a bottom vertex for every planar vertex in use
    const top = new Int32Array(NN + nx).fill(-1), bot = new Int32Array(NN + nx).fill(-1), pos = [];
    const put = (k, w) => { const p = k < NN ? map(u0 + (k % gx) * c, v0 + ((k / gx) | 0) * cv, w) : map(U[k - NN], V[k - NN], w); pos.push(p[0], p[1], p[2]); return pos.length / 3 - 1; };
    const th = k => k < NN ? thick[k] : T[k - NN];
    const vt = k => top[k] >= 0 ? top[k] : (top[k] = put(k, th(k)));
    const vb = k => bot[k] >= 0 ? bot[k] : (bot[k] = put(k, 0));
    let back = null;
    if (o.back === "flat") back = flatBack(walls, k => k < NN ? u0 + (k % gx) * c : U[k - NN], k => k < NN ? v0 + ((k / gx) | 0) * cv : V[k - NN]);
    else if (o.back === "columns" && !sdf) {
      back = [];
      for (let i = 0; i < cols; i++) { const a = i, b = (i + 1) % gx, d = (gy - 1) * gx + i, e = (gy - 1) * gx + b; back.push(a, b, e, a, e, d); }
    }
    const idx = new Uint32Array(tris.length * (back ? 1 : 2) + (back ? back.length : 0) + walls.length * 3);
    let n = 0;
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t], b = tris[t + 1], d = tris[t + 2];
      idx[n++] = vt(a); idx[n++] = vt(b); idx[n++] = vt(d);
      if (!back) { idx[n++] = vb(a); idx[n++] = vb(d); idx[n++] = vb(b); }
    }
    if (back) for (let t = 0; t < back.length; t += 3) { idx[n++] = vb(back[t]); idx[n++] = vb(back[t + 2]); idx[n++] = vb(back[t + 1]); }
    for (let e = 0; e < walls.length; e += 2) {
      const a = walls[e], b = walls[e + 1];
      idx[n++] = vb(a); idx[n++] = vb(b); idx[n++] = vt(b);
      idx[n++] = vb(a); idx[n++] = vt(b); idx[n++] = vt(a);
    }
    const solid = { pos: new Float32Array(pos), idx };
    if (signedVolume(solid) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    return solid;
  }

  // the boundary edges (pairs of planar vertex ids, region on the left) chained into loops and
  // triangulated counter-clockwise; null if they do not form simple loops
  function flatBack(walls, U, V) {
    const next = new Map();
    for (let e = 0; e < walls.length; e += 2) { if (next.has(walls[e])) return null; next.set(walls[e], walls[e + 1]); }
    const loops = [], done = new Set();
    for (const start of next.keys()) {
      if (done.has(start)) continue;
      const L = []; let k = start;
      do { if (done.has(k) || !next.has(k)) return null; done.add(k); L.push([U(k), V(k), k]); k = next.get(k); } while (k !== start);
      loops.push(L);
    }
    const out = [];
    for (const poly of groupLoops(loops)) {
      const flat = [], holeIdx = [], ids = [];
      const push = L => { for (const p of L) { flat.push(p[0], p[1]); ids.push(p[2]); } };
      push(poly.outer); for (const h of poly.holes) { holeIdx.push(ids.length); push(h); }
      const t = global.earcut(flat, holeIdx, 2);
      for (let i = 0; i < t.length; i += 3) {
        const a = t[i], b = t[i + 1], d = t[i + 2];
        const ccw = (flat[2 * b] - flat[2 * a]) * (flat[2 * d + 1] - flat[2 * a + 1]) - (flat[2 * d] - flat[2 * a]) * (flat[2 * b + 1] - flat[2 * a + 1]) >= 0;
        out.push(ids[a], ccw ? ids[b] : ids[d], ccw ? ids[d] : ids[b]);
      }
    }
    return out.length ? out : null;
  }

  // ---------- colour painting (Session 13) ----------
  // A mesh that can be split without cracks: splitting an edge puts one new vertex on it and cuts
  // both triangles that share it, so the surface stays closed and keeps exactly its shape. Used to
  // make triangles small enough to paint, and to cut the surface along the heights where a colour
  // band starts, so the band edges are straight in the slicer.
  const EB = 67108864;                                  // 2^26: vertex ids and triangle ids stay below it
  function meshEditor(solid) {
    const P = Array.from(solid.pos), T = Array.from(solid.idx), E = new Map();
    const S = Array.from({ length: T.length / 3 }, (_, t) => t);    // the original triangle each one came from
    const key = (a, b) => a < b ? a * EB + b : b * EB + a;
    const pack = (t0, t1) => (t0 + 1) + (t1 >= 0 ? (t1 + 1) * EB : 0);
    const note = (k, t) => {                             // one or two triangles per edge; more is non-manifold (-1)
      const e = E.get(k);
      if (e === undefined) E.set(k, t + 1); else if (e > 0 && e < EB) E.set(k, e + (t + 1) * EB); else E.set(k, -1);
    };
    for (let t = 0; t < T.length / 3; t++) { const a = T[3 * t], b = T[3 * t + 1], c = T[3 * t + 2]; note(key(a, b), t); note(key(b, c), t); note(key(c, a), t); }
    const swap = (k, from, to) => {
      const e = E.get(k); if (e === undefined || e < 0) return;
      let t0 = e % EB - 1, t1 = Math.floor(e / EB) - 1;
      if (t0 === from) t0 = to; else if (t1 === from) t1 = to;
      E.set(k, pack(t0, t1));
    };
    // split edge a-b at (x, y, z); returns the new vertex, or -1 when the edge is not a clean one
    function split(a, b, x, y, z) {
      const k = key(a, b), e = E.get(k);
      if (e === undefined || e < 0) return -1;
      const ts = [e % EB - 1, Math.floor(e / EB) - 1];
      if (ts[0] === ts[1]) return -1;
      const m = P.length / 3; P.push(x, y, z); E.delete(k);
      const am = [], mb = [];
      for (const t of ts) {
        if (t < 0) continue;
        let u = T[3 * t], v = T[3 * t + 1], w = T[3 * t + 2];
        for (let r = 0; r < 3 && !((u === a && v === b) || (u === b && v === a)); r++) { const q = u; u = v; v = w; w = q; }
        const t2 = T.length / 3;
        T[3 * t] = u; T[3 * t + 1] = m; T[3 * t + 2] = w;
        T.push(m, v, w); S.push(S[t]);
        swap(key(v, w), t, t2);
        E.set(key(m, w), pack(t, t2));
        (u === a ? am : mb).push(t); (v === a ? am : mb).push(t2);
      }
      E.set(key(a, m), pack(am[0], am.length > 1 ? am[1] : -1));
      E.set(key(m, b), pack(mb[0], mb.length > 1 ? mb[1] : -1));
      if (eIdx) { eAdd(key(a, m)); eAdd(key(m, b)); for (const t of ts) if (t >= 0) { const w = [T[3 * t], T[3 * t + 1], T[3 * t + 2]].find(x => x !== m && x !== a && x !== b); if (w !== undefined) eAdd(key(m, w)); } }
      return m;
    }
    // edges filed by where their middles are (built the first time a cut asks for a region), so a cut along a
    // brush stroke looks only at the edges near it, not at every edge of a big model
    let eIdx = null, eCell = 4, eMax = 0;
    const eCellKey = (i, j, k) => ((i + 32768) * 65536 + (j + 32768)) * 65536 + (k + 32768);
    function eAdd(k) {
      const a = Math.floor(k / EB), b = k % EB, x = (P[3 * a] + P[3 * b]) / 2, y = (P[3 * a + 1] + P[3 * b + 1]) / 2, z = (P[3 * a + 2] + P[3 * b + 2]) / 2;
      eMax = Math.max(eMax, Math.sqrt(d2(a, b)));
      const c = eCellKey(Math.floor(x / eCell), Math.floor(y / eCell), Math.floor(z / eCell));
      let L = eIdx.get(c); if (!L) eIdx.set(c, L = []); L.push(k);
    }
    function edgesIn(box) {
      if (!box) return [...E.keys()];
      if (!eIdx) {
        let s = 0, n = 0; for (const k of E.keys()) { if (n++ > 2000) break; s += Math.sqrt(d2(Math.floor(k / EB), k % EB)); }
        eCell = Math.max(0.5, 3 * s / Math.max(1, Math.min(n, 2001))); eIdx = new Map(); for (const k of E.keys()) eAdd(k);
      }
      const g = eMax / 2, out = new Set();
      const i0 = Math.floor((box[0] - g) / eCell), i1 = Math.floor((box[3] + g) / eCell), j0 = Math.floor((box[1] - g) / eCell), j1 = Math.floor((box[4] + g) / eCell);
      const k0 = Math.floor((box[2] - g) / eCell), k1 = Math.floor((box[5] + g) / eCell);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) * (k1 - k0 + 1) > eIdx.size) return [...E.keys()];
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const L = eIdx.get(eCellKey(i, j, k)); if (L) for (const e of L) out.add(e); }
      return [...out];
    }
    function d2(a, b) { const dx = P[3 * a] - P[3 * b], dy = P[3 * a + 1] - P[3 * b + 1], dz = P[3 * a + 2] - P[3 * b + 2]; return dx * dx + dy * dy + dz * dz; }
    return {
      // cut the surface where fn(x, y, z) crosses 0 (Session 41: paint edges that follow a brush stroke or a
      // picture's colours instead of the triangles). Only edges in box ([x0, y0, z0, x1, y1, z1], optional)
      // are looked at. Each crossing is found on its edge by a few halvings (the field need not be straight);
      // one that falls within 5% of an end is left, so no sliver is made. Returns how many edges were split.
      cutField(fn, box) {
        const val = new Map(), at = v => { let f = val.get(v); if (f === undefined) { f = +fn(P[3 * v], P[3 * v + 1], P[3 * v + 2]); if (!isFinite(f)) f = 1e9; val.set(v, f); } return f; };
        const todo = [];
        for (const k of edgesIn(box)) {
          if (!E.has(k)) continue;
          const a = Math.floor(k / EB), b = k % EB, fa = at(a), fb = at(b);
          if ((fa < 0 && fb > 0) || (fa > 0 && fb < 0)) todo.push(a, b);
        }
        let n = 0;
        for (let i = 0; i < todo.length; i += 2) {
          const a = todo[i], b = todo[i + 1]; if (!E.has(key(a, b))) continue;
          const fa = at(a), fb = at(b), A = [P[3 * a], P[3 * a + 1], P[3 * a + 2]], B = [P[3 * b], P[3 * b + 1], P[3 * b + 2]];
          let lo = 0, hi = 1, flo = fa, t = fa / (fa - fb);
          for (let it = 0; it < 6; it++) {                   // false position, kept inside the bracket
            const f = +fn(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
            if (!isFinite(f) || Math.abs(f) < 1e-6) break;
            if ((f < 0) === (flo < 0)) { lo = t; flo = f; } else hi = t;
            t = (lo + hi) / 2;
          }
          if (t < 0.05 || t > 0.95) continue;
          const m = split(a, b, A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
          if (m >= 0) { val.set(m, 0); n++; }
        }
        return n;
      },
      // bisect the longest edge of every triangle longer than maxEdge, until none is (or maxTris)
      refine(maxEdge, maxTris) {
        const L2 = maxEdge * maxEdge * 1.0404;          // 2% slack: edges already at the limit (say after a 3mf round trip) stay
        for (let pass = 0; pass < 64; pass++) {
          let n = 0; const nT = T.length / 3;
          for (let t = 0; t < nT; t++) {
            const a = T[3 * t], b = T[3 * t + 1], c = T[3 * t + 2], ab = d2(a, b), bc = d2(b, c), ca = d2(c, a);
            let u = a, v = b, l = ab; if (bc > l) { u = b; v = c; l = bc; } if (ca > l) { u = c; v = a; l = ca; }
            if (l <= L2) continue;
            if (split(u, v, (P[3 * u] + P[3 * v]) / 2, (P[3 * u + 1] + P[3 * v + 1]) / 2, (P[3 * u + 2] + P[3 * v + 2]) / 2) >= 0) n++;
            if (T.length / 3 >= maxTris) return false;
          }
          if (!n) break;
        }
        return true;
      },
      // cut the surface along the plane coordinate[axis] = h; points within eps of it are moved onto it
      cut(axis, h, eps) {
        eps = eps ?? 1e-4;
        for (let i = axis; i < P.length; i += 3) if (Math.abs(P[i] - h) <= eps) P[i] = h;
        const todo = [];
        for (const k of E.keys()) {
          const a = Math.floor(k / EB), b = k % EB, ya = P[3 * a + axis], yb = P[3 * b + axis];
          if ((ya < h && yb > h) || (ya > h && yb < h)) todo.push(a, b);
        }
        for (let i = 0; i < todo.length; i += 2) {
          const a = todo[i], b = todo[i + 1], ya = P[3 * a + axis], yb = P[3 * b + axis], t = (h - ya) / (yb - ya);
          const q = [0, 1, 2].map(j => P[3 * a + j] + (P[3 * b + j] - P[3 * a + j]) * t); q[axis] = h;
          split(a, b, q[0], q[1], q[2]);
        }
      },
      // cut along many planes coordinate[axis] = hs[k], lowest first. Once every plane below k is cut,
      // a triangle that crosses plane k has no corner below plane k-1, so the edges a split makes can
      // only cross planes above k: each edge is filed under the first plane it crosses and looked at
      // once, instead of scanning every edge for every plane (hundreds of layers for a colour fade).
      cutMany(axis, hs, eps) {
        eps = eps ?? 1e-4;
        const H = [...new Set(hs.filter(isFinite))].sort((x, y) => x - y);
        if (!H.length) return;
        const firstAbove = y => { let lo = 0, hi = H.length; while (lo < hi) { const m = (lo + hi) >> 1; if (H[m] <= y) lo = m + 1; else hi = m; } return lo; };
        for (let i = axis; i < P.length; i += 3) {             // points within eps of a plane move onto it
          const k = firstAbove(P[i]);
          if (k < H.length && H[k] - P[i] <= eps) P[i] = H[k]; else if (k > 0 && P[i] - H[k - 1] <= eps) P[i] = H[k - 1];
        }
        const bucket = H.map(() => []), file = (u, v) => {
          const yu = P[3 * u + axis], yv = P[3 * v + axis], lo = Math.min(yu, yv), hi = Math.max(yu, yv), k = firstAbove(lo);
          if (k < H.length && H[k] < hi) bucket[k].push(u, v);
        };
        for (const key of E.keys()) file(Math.floor(key / EB), key % EB);
        for (let k = 0; k < H.length; k++) {
          const list = bucket[k]; bucket[k] = null;
          for (let i = 0; i < list.length; i += 2) {
            const u = list[i], v = list[i + 1], e = E.get(key(u, v));
            if (e === undefined || e < 0) continue;
            const yu = P[3 * u + axis], yv = P[3 * v + axis]; if (!(Math.min(yu, yv) < H[k] && Math.max(yu, yv) > H[k])) continue;
            const t = (H[k] - yu) / (yv - yu), q = [0, 1, 2].map(j => P[3 * u + j] + (P[3 * v + j] - P[3 * u + j]) * t); q[axis] = H[k];
            const ts = [e % EB - 1, Math.floor(e / EB) - 1].filter(x => x >= 0), opp = ts.map(x => [T[3 * x], T[3 * x + 1], T[3 * x + 2]].find(w => w !== u && w !== v));
            const m = split(u, v, q[0], q[1], q[2]); if (m < 0) continue;
            file(m, yu > yv ? u : v);                          // the upper half may cross the next planes
            opp.forEach(w => file(m, w));                      // so may the new edges to the opposite corners
          }
        }
      },
      tris: () => T.length / 3,
      solid: () => ({ pos: new Float32Array(P), idx: new Uint32Array(T) }),
      source: () => Int32Array.from(S)
    };
  }
  // per triangle: centre, unit normal, area, and the neighbour across each edge (-1: none or non-manifold)
  function meshTopology(solid) {
    const P = solid.pos, I = solid.idx, n = I.length / 3;
    const cen = new Float32Array(n * 3), nrm = new Float32Array(n * 3), area = new Float32Array(n), nbr = new Int32Array(n * 3).fill(-1);
    const E = new Map(), key = (a, b) => a < b ? a * EB + b : b * EB + a;
    let total = 0;
    for (let t = 0; t < n; t++) {
      const a = I[3 * t] * 3, b = I[3 * t + 1] * 3, c = I[3 * t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
      area[t] = l / 2; total += l / 2;
      if (l > 0) { nrm[3 * t] = nx / l; nrm[3 * t + 1] = ny / l; nrm[3 * t + 2] = nz / l; }
      for (let k = 0; k < 3; k++) cen[3 * t + k] = (P[a + k] + P[b + k] + P[c + k]) / 3;
      for (let e = 0; e < 3; e++) {
        const k = key(I[3 * t + e], I[3 * t + (e + 1) % 3]), o = E.get(k);
        if (o === undefined) E.set(k, t * 3 + e);
        else if (o >= 0) { const t2 = Math.floor(o / 3); nbr[3 * t + e] = t2; nbr[o] = t; E.set(k, -1); }
        // a third triangle on one edge (non-manifold): it stays unlinked there
      }
    }
    return { n, cen, nrm, area, nbr, total };
  }
  // Slicer paint codes (PrusaSlicer's TriangleSelector bit stream, written as hex in reverse): a whole
  // triangle in filament 1 is "4", 2 is "8", 3 to 18 are "0C" to "FC". Bambu Studio and Orca store the
  // same code as paint_color, PrusaSlicer as slic3rpe:mmu_segmentation.
  function paintCode(filament) {
    const n = Math.round(filament);
    if (n === 1) return "4";
    if (n === 2) return "8";
    if (n >= 3 && n <= 18) return (n - 3).toString(16).toUpperCase() + "C";
    return "";
  }
  function paintDecode(code) {
    const s = String(code || "").toUpperCase();
    if (s === "4") return 1; if (s === "8") return 2;
    if (/^[0-9A-F]C$/.test(s)) return parseInt(s[0], 16) + 3;
    return 0;                                          // unpainted, or split finer than one triangle
  }
  // ---- picking a point on a big model (Session 22) ----
  // a bounding volume hierarchy: boxes round groups of triangles, split in half along the longest side at the
  // middle triangle until a box holds at most `leaf` of them. A ray then tests a few dozen triangles instead of
  // every one. pos: corner positions (3 per corner); idx: 3 corners per triangle, or null for a plain list.
  function meshBVH(pos, idx, leaf) {
    leaf = Math.max(2, leaf || 8);
    const n = idx ? idx.length / 3 : Math.floor(pos.length / 9), order = new Uint32Array(n), cen = new Float32Array(3 * n), tb = new Float32Array(6 * n);
    for (let t = 0; t < n; t++) {
      order[t] = t;
      let a0 = Infinity, a1 = Infinity, a2 = Infinity, b0 = -Infinity, b1 = -Infinity, b2 = -Infinity;
      for (let k = 0; k < 3; k++) {
        const v = 3 * (idx ? idx[3 * t + k] : 3 * t + k), x = pos[v], y = pos[v + 1], z = pos[v + 2];
        if (x < a0) a0 = x; if (x > b0) b0 = x; if (y < a1) a1 = y; if (y > b1) b1 = y; if (z < a2) a2 = z; if (z > b2) b2 = z;
      }
      tb[6 * t] = a0; tb[6 * t + 1] = a1; tb[6 * t + 2] = a2; tb[6 * t + 3] = b0; tb[6 * t + 4] = b1; tb[6 * t + 5] = b2;
      cen[3 * t] = (a0 + b0) / 2; cen[3 * t + 1] = (a1 + b1) / 2; cen[3 * t + 2] = (a2 + b2) / 2;
    }
    let cap = Math.max(16, Math.ceil(4 * n / leaf)), box = new Float32Array(6 * cap), left = new Int32Array(cap), start = new Uint32Array(cap), count = new Uint32Array(cap), nodes = 0;
    const grow = () => { cap *= 2; const b = new Float32Array(6 * cap); b.set(box); box = b; const l = new Int32Array(cap); l.set(left); left = l;
      const s = new Uint32Array(cap); s.set(start); start = s; const c = new Uint32Array(cap); c.set(count); count = c; };
    const make = (s0, s1) => {
      if (nodes >= cap) grow();
      const i = nodes++;
      let a0 = Infinity, a1 = Infinity, a2 = Infinity, b0 = -Infinity, b1 = -Infinity, b2 = -Infinity;
      for (let j = s0; j < s1; j++) { const o = 6 * order[j];
        if (tb[o] < a0) a0 = tb[o]; if (tb[o + 1] < a1) a1 = tb[o + 1]; if (tb[o + 2] < a2) a2 = tb[o + 2];
        if (tb[o + 3] > b0) b0 = tb[o + 3]; if (tb[o + 4] > b1) b1 = tb[o + 4]; if (tb[o + 5] > b2) b2 = tb[o + 5]; }
      box[6 * i] = a0; box[6 * i + 1] = a1; box[6 * i + 2] = a2; box[6 * i + 3] = b0; box[6 * i + 4] = b1; box[6 * i + 5] = b2;
      left[i] = -1; start[i] = s0; count[i] = s1 - s0;
      return i;
    };
    // the triangles of [s0, s1) put in order along an axis up to the middle one (quickselect)
    const select = (s0, s1, k, ax) => {
      let lo = s0, hi = s1 - 1;
      while (lo < hi) {
        const pv = cen[3 * order[(lo + hi) >> 1] + ax]; let i = lo, j = hi;
        while (i <= j) { while (cen[3 * order[i] + ax] < pv) i++; while (cen[3 * order[j] + ax] > pv) j--;
          if (i <= j) { const t = order[i]; order[i] = order[j]; order[j] = t; i++; j--; } }
        if (k <= j) hi = j; else if (k >= i) lo = i; else break;
      }
    };
    const stack = [make(0, n)];
    while (stack.length) {
      const i = stack.pop(), s0 = start[i], c = count[i];
      if (c <= leaf) continue;
      let a0 = Infinity, a1 = Infinity, a2 = Infinity, b0 = -Infinity, b1 = -Infinity, b2 = -Infinity;
      for (let j = s0; j < s0 + c; j++) { const o = 3 * order[j];
        if (cen[o] < a0) a0 = cen[o]; if (cen[o] > b0) b0 = cen[o]; if (cen[o + 1] < a1) a1 = cen[o + 1]; if (cen[o + 1] > b1) b1 = cen[o + 1]; if (cen[o + 2] < a2) a2 = cen[o + 2]; if (cen[o + 2] > b2) b2 = cen[o + 2]; }
      const ex = b0 - a0, ey = b1 - a1, ez = b2 - a2;
      if (!(Math.max(ex, ey, ez) > 0)) continue;       // every middle in one spot: a leaf, however full
      const ax = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2, mid = s0 + (c >> 1);
      select(s0, s0 + c, mid, ax);
      const l = make(s0, mid); make(mid, s0 + c);
      left[i] = l; stack.push(l, l + 1);
    }
    return { n, nodes, box: box.subarray(0, 6 * nodes), left: left.subarray(0, nodes), start: start.subarray(0, nodes), count: count.subarray(0, nodes), order };
  }
  // the nearest triangle a ray hits: origin o, direction d (any length; t is in units of it), up to tMax.
  // cull: the side a triangle is seen from counts as three.js does it: 1 only front faces (corners counter-
  // clockwise from the ray's side), 0 both. Returns { t, tri, u, v } (u, v: the hit's place on the triangle) or null.
  function bvhRaycast(B, pos, idx, o, d, tMax, cull) {
    const ox = o[0], oy = o[1], oz = o[2], dx = d[0], dy = d[1], dz = d[2];
    const ix = dx !== 0 ? 1 / dx : 1e30, iy = dy !== 0 ? 1 / dy : 1e30, iz = dz !== 0 ? 1 / dz : 1e30;   // along a box face, never NaN
    let best = tMax == null ? Infinity : tMax, bt = -1, bu = 0, bv = 0;
    const box = B.box, left = B.left, start = B.start, count = B.count, order = B.order, stack = [0];
    const slab = i => {
      const b = 6 * i;
      let t0 = (box[b] - ox) * ix, t1 = (box[b + 3] - ox) * ix; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; }
      let u0 = (box[b + 1] - oy) * iy, u1 = (box[b + 4] - oy) * iy; if (u0 > u1) { const t = u0; u0 = u1; u1 = t; }
      if (u0 > t0 || t0 !== t0) t0 = u0; if (u1 < t1 || t1 !== t1) t1 = u1;
      let w0 = (box[b + 2] - oz) * iz, w1 = (box[b + 5] - oz) * iz; if (w0 > w1) { const t = w0; w0 = w1; w1 = t; }
      if (w0 > t0 || t0 !== t0) t0 = w0; if (w1 < t1 || t1 !== t1) t1 = w1;
      return t1 >= Math.max(t0, 0) && t0 <= best ? t0 : Infinity;
    };
    if (!B.nodes || slab(0) === Infinity) return null;
    while (stack.length) {
      const i = stack.pop();
      if (left[i] < 0) {
        for (let j = start[i], e = start[i] + count[i]; j < e; j++) {
          const t = order[j], a = 3 * (idx ? idx[3 * t] : 3 * t), b = 3 * (idx ? idx[3 * t + 1] : 3 * t + 1), c = 3 * (idx ? idx[3 * t + 2] : 3 * t + 2);
          const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2], e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
          const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
          if (cull ? det <= 1e-12 : Math.abs(det) <= 1e-12) continue;
          const inv = 1 / det, sx = ox - pos[a], sy = oy - pos[a + 1], sz = oz - pos[a + 2], u = (sx * px + sy * py + sz * pz) * inv;
          if (u < 0 || u > 1) continue;
          const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < 0 || u + v > 1) continue;
          const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (tt >= 0 && tt < best) { best = tt; bt = t; bu = u; bv = v; }
        }
      } else {
        // the nearer child last, so it is looked at first
        const l = left[i], ta = slab(l), tb2 = slab(l + 1);
        if (ta <= tb2) { if (tb2 !== Infinity) stack.push(l + 1); if (ta !== Infinity) stack.push(l); }
        else { if (ta !== Infinity) stack.push(l); if (tb2 !== Infinity) stack.push(l + 1); }
      }
    }
    return bt < 0 ? null : { t: best, tri: bt, u: bu, v: bv };
  }
  // a grid of triangle centres for fast "everything within r of this point" questions
  function triangleGrid(topo, cell) {
    const inv = 1 / cell, cells = new Map(), key = (i, j, k) => ((i + 32768) * 65536 + (j + 32768)) * 65536 + (k + 32768);
    for (let t = 0; t < topo.n; t++) {
      const s = key(Math.floor(topo.cen[3 * t] * inv), Math.floor(topo.cen[3 * t + 1] * inv), Math.floor(topo.cen[3 * t + 2] * inv));
      let a = cells.get(s); if (!a) cells.set(s, a = []); a.push(t);
    }
    return {
      cell,
      near(x, y, z, r, fn) {
        const i0 = Math.floor((x - r) * inv), i1 = Math.floor((x + r) * inv), j0 = Math.floor((y - r) * inv), j1 = Math.floor((y + r) * inv), k0 = Math.floor((z - r) * inv), k1 = Math.floor((z + r) * inv), r2 = r * r;
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
          const a = cells.get(key(i, j, k)); if (!a) continue;
          for (const t of a) { const dx = topo.cen[3 * t] - x, dy = topo.cen[3 * t + 1] - y, dz = topo.cen[3 * t + 2] - z; if (dx * dx + dy * dy + dz * dz <= r2) fn(t); }
        }
      }
    };
  }
  // ---- the paint operations: each sets paint[t] to a filament index (255 = leave as it is) ----
  const LEAVE = 255;
  function paintHeights(topo, paint, cuts, slots, axis) {
    axis = axis ?? 1; const c = cuts.slice().sort((a, b) => a - b);
    for (let t = 0; t < topo.n; t++) {
      const y = topo.cen[3 * t + axis]; let band = 0; while (band < c.length && y > c[band]) band++;
      const s = slots[Math.min(band, slots.length - 1)]; if (s != null && s !== LEAVE && s >= 0) paint[t] = s;
    }
  }
  // repeating stripes: every `every` mm a band `width` mm tall, between from and to
  function stripeCuts(from, to, every, width, max) {
    const cuts = []; if (!(every > 0) || !(width > 0)) return cuts;
    for (let y = from; y < to && cuts.length < (max || 400); y += every) { cuts.push(y); if (y + width < to) cuts.push(Math.min(to, y + width)); }
    if (to > from) cuts.push(to);
    return cuts;
  }
  function paintStripes(topo, paint, o) {
    const every = Math.max(0.1, o.every), w = Math.max(0.05, Math.min(o.width, every));
    for (let t = 0; t < topo.n; t++) {
      const y = topo.cen[3 * t + 1]; if (y < o.from || y > o.to) continue;
      const ph = (y - o.from) % every; if (ph < w) paint[t] = o.slot; else if (o.gap != null && o.gap !== LEAVE && o.gap >= 0) paint[t] = o.gap;
    }
  }
  // A fade between two filaments: every layer in [from, to] is one colour or the other, chosen so the
  // share of the second grows evenly from 0 to 1 (error diffusion over the layers, so no banding).
  function gradientCuts(from, to, layer, max) {
    const cuts = [], n = Math.min(max || 400, Math.round((to - from) / Math.max(0.04, layer)));
    for (let i = 0; i <= n; i++) cuts.push(from + (to - from) * i / n);
    return cuts;
  }
  function gradientLayers(n) {
    const out = new Uint8Array(n); let acc = 0;
    for (let i = 0; i < n; i++) { acc += n > 1 ? i / (n - 1) : 1; if (acc >= 0.5) { out[i] = 1; acc -= 1; } }
    return out;
  }
  function paintGradient(topo, paint, o) {
    const n = Math.max(1, Math.min(o.max || 400, Math.round((o.to - o.from) / Math.max(0.04, o.layer)))), pick = gradientLayers(n), h = (o.to - o.from) / n;
    for (let t = 0; t < topo.n; t++) {
      const y = topo.cen[3 * t + 1];
      if (y < o.from) { if (o.below) paint[t] = o.a; continue; }
      if (y > o.to) { if (o.above) paint[t] = o.b; continue; }
      const i = Math.min(n - 1, Math.max(0, Math.floor((y - o.from) / h)));
      paint[t] = pick[i] ? o.b : o.a;
    }
  }
  // every triangle of one colour becomes another (base: the colour of unpainted triangles)
  function paintSwap(paint, from, to, base) {
    let n = 0; for (let t = 0; t < paint.length; t++) { const c = paint[t] === LEAVE ? base : paint[t]; if (c === from) { paint[t] = to; n++; } } return n;
  }
  // faces pointing up (roofs), sideways (walls) and down (undersides), split at `angle` from level
  function paintDirection(topo, paint, o) {
    const lim = Math.sin((o.angle ?? 30) * Math.PI / 180);
    for (let t = 0; t < topo.n; t++) {
      const ny = topo.nrm[3 * t + 1], s = ny > lim ? o.up : ny < -lim ? o.down : o.side;
      if (s != null && s !== LEAVE && s >= 0) paint[t] = s;
    }
  }
  // pieces that do not touch (separate shells), largest first, one colour each in turn
  function meshShells(topo) {
    const id = new Int32Array(topo.n).fill(-1), shells = [];
    for (let s = 0; s < topo.n; s++) {
      if (id[s] >= 0) continue;
      const k = shells.length, stack = [s]; id[s] = k; let area = 0;
      while (stack.length) { const t = stack.pop(); area += topo.area[t]; for (let e = 0; e < 3; e++) { const u = topo.nbr[3 * t + e]; if (u >= 0 && id[u] < 0) { id[u] = k; stack.push(u); } } }
      shells.push(area);
    }
    const order = shells.map((a, i) => i).sort((a, b) => shells[b] - shells[a]), rank = new Int32Array(shells.length);
    order.forEach((k, r) => rank[k] = r);
    for (let t = 0; t < topo.n; t++) id[t] = rank[id[t]];
    return { id, count: shells.length };
  }
  function paintShells(topo, paint, slots) {
    const sh = meshShells(topo);
    for (let t = 0; t < topo.n; t++) { const s = slots[sh.id[t] % slots.length]; if (s != null && s !== LEAVE && s >= 0) paint[t] = s; }
    return sh.count;
  }
  // smooth areas: neighbours whose faces turn by less than `angle` belong together
  function meshRegions(topo, angle) {
    const lim = Math.cos(angle * Math.PI / 180), id = new Int32Array(topo.n).fill(-1), area = [];
    for (let s = 0; s < topo.n; s++) {
      if (id[s] >= 0) continue;
      const k = area.length, stack = [s]; id[s] = k; let a = 0;
      while (stack.length) {
        const t = stack.pop(); a += topo.area[t];
        for (let e = 0; e < 3; e++) {
          const u = topo.nbr[3 * t + e];
          if (u < 0 || id[u] >= 0) continue;
          const d = topo.nrm[3 * t] * topo.nrm[3 * u] + topo.nrm[3 * t + 1] * topo.nrm[3 * u + 1] + topo.nrm[3 * t + 2] * topo.nrm[3 * u + 2];
          if (d >= lim) { id[u] = k; stack.push(u); }
        }
      }
      area.push(a);
    }
    return { id, area, count: area.length };
  }
  // every smooth area its own colour, neighbours different where the palette allows; tiny ones
  // (under minArea mm²) take the colour of the neighbour they share most edge with
  function paintRegions(topo, paint, o) {
    const R = meshRegions(topo, o.angle ?? 30), slots = o.slots.filter(s => s != null && s !== LEAVE && s >= 0);
    if (!slots.length) return 0;
    const adj = new Map(), link = (a, b) => { if (a === b) return; let m = adj.get(a); if (!m) adj.set(a, m = new Map()); m.set(b, (m.get(b) || 0) + 1); };
    for (let t = 0; t < topo.n; t++) for (let e = 0; e < 3; e++) { const u = topo.nbr[3 * t + e]; if (u >= 0) link(R.id[t], R.id[u]); }
    const order = R.area.map((a, i) => i).sort((a, b) => R.area[b] - R.area[a]), col = new Int32Array(R.count).fill(-1), minA = o.minArea ?? 4;
    order.forEach((r, rank) => {
      if (R.area[r] < minA) return;
      const used = new Set(); (adj.get(r) || new Map()).forEach((n, q) => { if (col[q] >= 0) used.add(col[q]); });
      let pick = slots.find(s => !used.has(s)); if (pick === undefined) pick = slots[rank % slots.length];
      col[r] = pick;
    });
    for (const r of order) if (col[r] < 0) {                // small bits join their biggest neighbour
      let best = -1, bn = -1; (adj.get(r) || new Map()).forEach((n, q) => { if (col[q] >= 0 && n > bn) { bn = n; best = col[q]; } });
      col[r] = best >= 0 ? best : slots[0];
    }
    for (let t = 0; t < topo.n; t++) paint[t] = col[R.id[t]];
    return R.count;
  }
  // soft random blobs (value noise), split into the given colours by thresholds
  function paintNoise(topo, paint, o) {
    const slots = o.slots.filter(s => s != null && s >= 0 && s !== LEAVE); if (!slots.length) return;
    const sc = 1 / Math.max(0.5, o.scale || 10), seed = (o.seed | 0) * 7919;
    const h = (i, j, k) => { let n = (i * 374761393 + j * 668265263 + k * 2147483647 + seed) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const sm = x => x * x * (3 - 2 * x);
    const noise = (x, y, z) => {
      const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = sm(x - i), fy = sm(y - j), fz = sm(z - k);
      const L = (a, b, t) => a + (b - a) * t;
      return L(L(L(h(i, j, k), h(i + 1, j, k), fx), L(h(i, j + 1, k), h(i + 1, j + 1, k), fx), fy),
               L(L(h(i, j, k + 1), h(i + 1, j, k + 1), fx), L(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), fx), fy), fz);
    };
    for (let t = 0; t < topo.n; t++) {
      const x = topo.cen[3 * t] * sc, y = topo.cen[3 * t + 1] * sc, z = topo.cen[3 * t + 2] * sc;
      const v = 0.65 * noise(x, y, z) + 0.35 * noise(x * 2.3 + 17, y * 2.3 + 5, z * 2.3 + 11);
      paint[t] = slots[Math.min(slots.length - 1, Math.floor(Math.max(0, Math.min(0.9999, (v - 0.15) / 0.7)) * slots.length))];
    }
  }
  // brush: every triangle whose centre is within r of a point; `facing` skips faces turned away
  // from the viewer (so a thin wall's far side is not painted through)
  // the triangles one dab of the brush covers: within r of p, facing the viewer when `facing` (the view
  // direction) is given; with edge (degrees) only those joined to the one nearest p without crossing an
  // edge sharper than that (the "smart" brush: it stops at the rim of a face, a fold, an eye socket)
  function brushTris(topo, grid, p, r, facing, edge) {
    const ok = t => !facing || topo.nrm[3 * t] * facing[0] + topo.nrm[3 * t + 1] * facing[1] + topo.nrm[3 * t + 2] * facing[2] <= 0.05, out = [];
    if (!(edge > 0)) { grid.near(p[0], p[1], p[2], r, t => { if (ok(t)) out.push(t); }); return out; }
    const inR = new Set(); let t0 = -1, bd = Infinity;
    grid.near(p[0], p[1], p[2], r, t => {
      if (!ok(t)) return; inR.add(t);
      const d = (topo.cen[3 * t] - p[0]) ** 2 + (topo.cen[3 * t + 1] - p[1]) ** 2 + (topo.cen[3 * t + 2] - p[2]) ** 2; if (d < bd) { bd = d; t0 = t; }
    });
    if (t0 < 0) return out;
    const lim = Math.cos(Math.min(89, edge) * Math.PI / 180), seen = new Set([t0]), stack = [t0];
    while (stack.length) {
      const t = stack.pop(); out.push(t);
      for (let e = 0; e < 3; e++) {
        const u = topo.nbr[3 * t + e]; if (u < 0 || seen.has(u) || !inR.has(u)) continue;
        if (topo.nrm[3 * t] * topo.nrm[3 * u] + topo.nrm[3 * t + 1] * topo.nrm[3 * u + 1] + topo.nrm[3 * t + 2] * topo.nrm[3 * u + 2] >= lim) { seen.add(u); stack.push(u); }
      }
    }
    return out;
  }
  function paintBrush(topo, grid, paint, pts, r, slot, facing, edge) {
    let n = 0;
    for (const p of pts) for (const t of brushTris(topo, grid, p, r, facing, edge)) if (paint[t] !== slot) { paint[t] = slot; n++; }
    return n;
  }
  // A brush stroke as a shape (Session 41): every point within r of the line through its points (a single
  // point: a ball). f(x, y, z) is the distance to that line less r (below 0 inside), quick to ask near the
  // stroke (its pieces are filed in a grid); box is where it can be below 0.
  function strokeField(pts, r) {
    const P = (pts || []).filter(q => Array.isArray(q) && q.length >= 3 && q.every(isFinite)), R = Math.max(0.05, +r || 3);
    const segs = P.length === 1 ? [[P[0], P[0]]] : P.slice(1).map((q, i) => [P[i], q]);
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    P.forEach(q => { for (let j = 0; j < 3; j++) { box[j] = Math.min(box[j], q[j] - R); box[j + 3] = Math.max(box[j + 3], q[j] + R); } });
    const cell = Math.max(R * 2, 1), inv = 1 / cell, grid = new Map(), ck = (i, j, k) => ((i + 32768) * 65536 + (j + 32768)) * 65536 + (k + 32768);
    segs.forEach((sg, n) => {
      const pad = R + cell;                              // filed a cell further than r out, so answers near the edge are exact
      const lo = [0, 1, 2].map(j => Math.floor((Math.min(sg[0][j], sg[1][j]) - pad) * inv)), hi = [0, 1, 2].map(j => Math.floor((Math.max(sg[0][j], sg[1][j]) + pad) * inv));
      if ((hi[0] - lo[0] + 1) * (hi[1] - lo[1] + 1) * (hi[2] - lo[2] + 1) > 4000) { let L = grid.get("far"); if (!L) grid.set("far", L = []); L.push(n); return; }
      for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const c = ck(i, j, k); let L = grid.get(c); if (!L) grid.set(c, L = []); L.push(n); }
    });
    const far = grid.get("far") || [];
    const segD2 = (n, x, y, z) => {
      const [a, b] = segs[n], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], L2 = ux * ux + uy * uy + uz * uz;
      let t = L2 > 0 ? ((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / L2 : 0; t = Math.max(0, Math.min(1, t));
      const dx = x - a[0] - ux * t, dy = y - a[1] - uy * t, dz = z - a[2] - uz * t; return dx * dx + dy * dy + dz * dz;
    };
    const f = (x, y, z) => {
      if (!segs.length) return 1e9;
      let best = Infinity;
      const L = grid.get(ck(Math.floor(x * inv), Math.floor(y * inv), Math.floor(z * inv)));
      if (L) for (const n of L) best = Math.min(best, segD2(n, x, y, z));
      for (const n of far) best = Math.min(best, segD2(n, x, y, z));
      return best === Infinity ? cell : Math.sqrt(best) - R;     // nothing filed here: more than a cell beyond r
    };
    return { f, box, segs: segs.length, r: R, pts: P };
  }
  // the brush, exactly (Session 41): every triangle whose middle is inside the stroke's shape (strokeField),
  // facing the camera when `facing` is given; with `edge`, only those reached from under the stroke without
  // crossing a fold sharper than edge degrees. Long jumps between points are filled in, not left as gaps.
  function strokeTris(topo, grid, sf, facing, edge) {
    const ok = t => !facing || topo.nrm[3 * t] * facing[0] + topo.nrm[3 * t + 1] * facing[1] + topo.nrm[3 * t + 2] * facing[2] <= 0.05;
    const R = sf.r, inside = new Set(), seeds = [], P = sf.pts;
    const probe = (q, rad) => grid.near(q[0], q[1], q[2], rad, t => { if (!inside.has(t) && ok(t) && sf.f(topo.cen[3 * t], topo.cen[3 * t + 1], topo.cen[3 * t + 2]) <= 0) inside.add(t); });
    for (let i = 0; i < P.length; i++) {
      probe(P[i], R * 1.05);
      if (i) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(L / R);
        for (let k = 1; k < n; k++) probe([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, a[2] + (b[2] - a[2]) * k / n], R * 1.05); }
    }
    if (!(edge > 0)) return [...inside];
    for (const q of P) { let t0 = -1, bd = Infinity; grid.near(q[0], q[1], q[2], R, t => { if (!inside.has(t)) return; const d = (topo.cen[3 * t] - q[0]) ** 2 + (topo.cen[3 * t + 1] - q[1]) ** 2 + (topo.cen[3 * t + 2] - q[2]) ** 2; if (d < bd) { bd = d; t0 = t; } }); if (t0 >= 0) seeds.push(t0); }
    const lim = Math.cos(Math.min(89, edge) * Math.PI / 180), seen = new Set(seeds), stack = seeds.slice(), out = [];
    while (stack.length) {
      const t = stack.pop(); out.push(t);
      for (let e = 0; e < 3; e++) {
        const u = topo.nbr[3 * t + e]; if (u < 0 || seen.has(u) || !inside.has(u)) continue;
        if (topo.nrm[3 * t] * topo.nrm[3 * u] + topo.nrm[3 * t + 1] * topo.nrm[3 * u + 1] + topo.nrm[3 * t + 2] * topo.nrm[3 * u + 2] >= lim) { seen.add(u); stack.push(u); }
      }
    }
    return out;
  }
  function paintStroke(topo, grid, paint, pts, r, slot, facing, edge) {
    let n = 0; for (const t of strokeTris(topo, grid, strokeField(pts, r), facing, edge)) if (paint[t] !== slot) { paint[t] = slot; n++; }
    return n;
  }
  // where a point lands on a picture projected straight through the model ("front", "back", "left", "right",
  // "top"): [fu, fv] across and down (0..1 on the picture), or null when it misses
  function pictureUV(dir, box) {
    const [iu, iv] = { front: [0, 1], back: [0, 1], left: [2, 1], right: [2, 1], top: [0, 2] }[dir] || [0, 1];
    return (x, y, z) => {
      const q = [x, y, z]; let u = q[iu], v = q[iv];
      if (dir === "back" || dir === "left") u = -u;
      if (dir === "top") v = -v;
      return [(u - box[0]) / (box[2] - box[0]), (box[3] - v) / (box[3] - box[1])];
    };
  }
  // the same for a picture wrapped round (paintPictureWrap's o)
  function pictureWrapUV(o) {
    const c = o.c || [0, 0, 0], turn = Math.max(1, Math.min(360, +o.turn || 360)) * Math.PI / 180, mid = (+o.start || 0) * Math.PI / 180;
    const ball = o.mode === "ball";
    return (x, y, z, pic) => {
      const X = x - c[0], Y = y - c[1], Z = z - c[2], r = Math.hypot(X, Z), vt = ball ? turn / (pic.w / pic.h) : 0;
      let a = Math.atan2(X, Z) - mid; a = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      return [a / turn + 0.5, ball ? 0.5 - Math.atan2(Y, r) / vt : (o.v1 - y) / ((o.v1 - o.v0) || 1)];
    };
  }
  // A picture's colours as shapes (Session 41): for each colour in pic.pix (and -1, "none", which is also
  // everything off the picture), its signed distance in pixels from the edge of its patches (below 0 inside),
  // read smoothly between pixel middles. labels: the colours; at(k, fu, fv): colour k's distance there;
  // which(fu, fv): the colour whose patch the point is deepest in. Cutting a model along at(k) = 0 for each k
  // gives colour edges that run between the pixels instead of following the triangles.
  function pictureFields(pic) {
    const w = pic.w, h = pic.h, W = w + 2, H = h + 2, lab = new Int16Array(W * H).fill(-1);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = pic.pix[j * w + i]; lab[(j + 1) * W + i + 1] = s >= 0 && s !== LEAVE ? s : -1; }
    const labels = [...new Set(lab)].sort((a, b) => a - b), sd = new Map();
    for (const k of labels) {
      const inM = new Uint8Array(W * H), outM = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) { const yes = lab[i] === k; inM[i] = yes ? 1 : 0; outM[i] = yes ? 0 : 1; }
      const toIn = edt(inM, W, H), toOut = edt(outM, W, H), f = new Float32Array(W * H);
      // inside: minus the distance to the nearest pixel outside, less half a pixel (the edge runs between them)
      for (let i = 0; i < W * H; i++) f[i] = lab[i] === k ? -(Math.min(toOut[i], 1e6) - 0.5) : Math.min(toIn[i], 1e6) - 0.5;
      sd.set(k, f);
    }
    const at = (k, fu, fv) => {
      const f = sd.get(k); if (!f) return 1e9;
      let x = fu * w + 0.5, y = fv * h + 0.5;                 // pixel middles of the padded grid sit at i + 0.5
      if (!(x > -1e6 && x < 1e6 && y > -1e6 && y < 1e6)) return k === -1 ? -1 : 1e9;
      const off = Math.max(0, -x, x - (W - 1), -y, y - (H - 1));   // off the padded grid: "none" grows, others shrink
      x = Math.max(0, Math.min(W - 1.0001, x)); y = Math.max(0, Math.min(H - 1.0001, y));
      const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, I = j * W + i;
      const v = (f[I] * (1 - a) + f[I + 1] * a) * (1 - b) + (f[I + W] * (1 - a) + f[I + W + 1] * a) * b;
      return k === -1 ? v - off : v + off;
    };
    const which = (fu, fv) => { let best = -1, bv = Infinity; for (const k of labels) { const v = at(k, fu, fv); if (v < bv) { bv = v; best = k; } } return best; };
    return { labels, at, which };
  }
  // the outline of a box or lasso as a shape on the model (Session 41): f(x, y, z) is the point's distance on
  // the screen (in areaTris's -1..1 units) from the outline, below 0 inside; cutting along f = 0 gives the area
  // tool an edge that follows the outline instead of the triangles
  function areaField(M, poly) {
    const n = poly.length;
    return (x, y, z) => {
      const w = M[3] * x + M[7] * y + M[11] * z + M[15];
      if (!(w > 1e-9)) return 1e9;
      const X = (M[0] * x + M[4] * y + M[8] * z + M[12]) / w, Y = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w;
      let d2 = Infinity, c = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const a = poly[i], b = poly[j];
        if ((a[1] > Y) !== (b[1] > Y) && X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
        const ux = b[0] - a[0], uy = b[1] - a[1], L2 = ux * ux + uy * uy;
        let t = L2 > 0 ? ((X - a[0]) * ux + (Y - a[1]) * uy) / L2 : 0; t = Math.max(0, Math.min(1, t));
        const dx = X - a[0] - ux * t, dy = Y - a[1] - uy * t; d2 = Math.min(d2, dx * dx + dy * dy);
      }
      return c ? -Math.sqrt(d2) : Math.sqrt(d2);
    };
  }
  // everything inside an outline drawn on the screen: M (16 numbers, column-major like three.js) takes the
  // model's own coordinates to the screen (-1..1 both ways, z -1 near to 1 far), poly is the box or lasso in
  // those screen units. Only what can be seen from there (a depth test at up to 1024 pixels over the
  // outline), or everything inside when `through`. Returns the triangles.
  function areaTris(solid, M, poly, through) {
    const P = solid.pos, I = solid.idx, nv = P.length / 3, n = I.length / 3;
    const X = new Float32Array(nv), Y = new Float32Array(nv), Z = new Float32Array(nv), ok = new Uint8Array(nv);
    for (let i = 0; i < nv; i++) {
      const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], w = M[3] * x + M[7] * y + M[11] * z + M[15];
      if (!(w > 1e-9)) continue;
      X[i] = (M[0] * x + M[4] * y + M[8] * z + M[12]) / w; Y[i] = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w; Z[i] = (M[2] * x + M[6] * y + M[10] * z + M[14]) / w; ok[i] = 1;
    }
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const inside = (x, y) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return false;
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
      }
      return c;
    };
    // a closed model is only seen from outside: a face turned away (clockwise on the screen) is never the
    // nearest thing, so it is neither painted nor drawn into the depth test unless painting right through
    const front = t => { const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2]; return (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]) > 0; };
    const out = [], cand = [];
    for (let t = 0; t < n; t++) {
      const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2];
      if (!ok[a] || !ok[b] || !ok[c] || (!through && !front(t))) continue;
      if (inside((X[a] + X[b] + X[c]) / 3, (Y[a] + Y[b] + Y[c]) / 3)) cand.push(t);
    }
    if (through || !cand.length || !(x1 > x0) || !(y1 > y0)) return through ? cand : out;
    // what the eye sees over the outline's box: a depth buffer of triangle ids
    const R = 1024, sc = R / Math.max(x1 - x0, y1 - y0), W = Math.max(1, Math.ceil((x1 - x0) * sc)), H = Math.max(1, Math.ceil((y1 - y0) * sc));
    const id = new Int32Array(W * H).fill(-1), depth = new Float32Array(W * H).fill(Infinity);
    const px = i => (X[i] - x0) * sc, py = i => (y1 - Y[i]) * sc;
    for (let t = 0; t < n; t++) {
      const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2];
      if (!ok[a] || !ok[b] || !ok[c] || !front(t)) continue;
      const ax = px(a), ay = py(a), bx = px(b), by = py(b), cx = px(c), cy = py(c);
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      if (Math.abs(area) < 1e-12) continue;
      const mnx = Math.max(0, Math.floor(Math.min(ax, bx, cx))), mxx = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
      const mny = Math.max(0, Math.floor(Math.min(ay, by, cy))), mxy = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let yy = mny; yy <= mxy; yy++) for (let xx = mnx; xx <= mxx; xx++) {
        const sx = xx + 0.5, sy = yy + 0.5;
        const w0 = ((bx - sx) * (cy - sy) - (cx - sx) * (by - sy)) / area, w1 = ((cx - sx) * (ay - sy) - (ax - sx) * (cy - sy)) / area, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * Z[a] + w1 * Z[b] + w2 * Z[c], k = yy * W + xx;
        if (z < depth[k]) { depth[k] = z; id[k] = t; }
      }
    }
    const seen = new Uint8Array(n);
    for (let k = 0; k < W * H; k++) if (id[k] >= 0) seen[id[k]] = 1;
    for (const t of cand) {
      if (seen[t]) { out.push(t); continue; }
      // smaller than a pixel: its middle, if nothing clearly nearer covers it
      const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2];
      const xx = Math.floor((px(a) + px(b) + px(c)) / 3), yy = Math.floor((py(a) + py(b) + py(c)) / 3);
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const z = (Z[a] + Z[b] + Z[c]) / 3, k = yy * W + xx;
      if (id[k] < 0 || z <= depth[k] + 2e-4) out.push(t);
    }
    return out;
  }
  // a stroke and its copies: `radial` times round the vertical axis through the middle (x = z = 0), each
  // also mirrored across x = 0 when `mirror`; returns [{ pts, facing }] with the stroke itself first
  function symmetryCopies(pts, facing, mirror, radial) {
    const n = Math.max(1, Math.min(12, Math.round(+radial || 1))), out = [];
    for (let k = 0; k < n; k++) {
      const a = 2 * Math.PI * k / n, c = Math.cos(a), s = Math.sin(a), rot = q => [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c];
      const P = k ? pts.map(rot) : pts, F = facing && k ? rot(facing) : facing;
      out.push({ pts: P, facing: F });
      if (mirror) out.push({ pts: P.map(q => [-q[0], q[1], q[2]]), facing: F ? [-F[0], F[1], F[2]] : null });
    }
    return out;
  }
  // fill: from triangle t0 across edges that bend less than `angle` ("smooth") or, with angle < 0,
  // across neighbours that have the same colour as t0 ("same colour")
  function paintFill(topo, paint, t0, slot, angle, base) {
    if (t0 < 0 || t0 >= topo.n) return 0;
    const same = angle < 0, lim = Math.cos(Math.max(0, angle) * Math.PI / 180), col = t => paint[t] === LEAVE ? base : paint[t], c0 = col(t0);
    const seen = new Uint8Array(topo.n), stack = [t0], hit = []; seen[t0] = 1;
    while (stack.length) {
      const t = stack.pop(); hit.push(t);
      for (let e = 0; e < 3; e++) {
        const u = topo.nbr[3 * t + e]; if (u < 0 || seen[u]) continue;
        const ok = same ? col(u) === c0 : topo.nrm[3 * t] * topo.nrm[3 * u] + topo.nrm[3 * t + 1] * topo.nrm[3 * u + 1] + topo.nrm[3 * t + 2] * topo.nrm[3 * u + 2] >= lim;
        if (ok) { seen[u] = 1; stack.push(u); }
      }
    }
    for (const t of hit) paint[t] = slot;
    return hit.length;
  }
  // a picture projected straight through the model (like a slide projector): pix[j*w+i] is a
  // filament index or -1; box = [u0, v0, u1, v1] is where the picture lands, in the axes of `dir`
  // fields (pictureFields, optional): each triangle takes the colour whose shape its middle is in, rather
  // than the pixel under it, so it matches a model cut along those shapes
  function paintPicture(topo, paint, pic, dir, box, onlyFacing, fields) {
    const ax = { front: [0, 1, 2, 1], back: [0, 1, 2, -1], left: [2, 1, 0, -1], right: [2, 1, 0, 1], top: [0, 2, 1, 1] }[dir] || [0, 1, 2, 1];
    const [, , iw, sgn] = ax, uv = pictureUV(dir, box);
    for (let t = 0; t < topo.n; t++) {
      if (onlyFacing && topo.nrm[3 * t + iw] * sgn < 0.05) continue;
      const [fu, fv] = uv(topo.cen[3 * t], topo.cen[3 * t + 1], topo.cen[3 * t + 2]);
      if (fields) { if (fu < -0.05 || fu > 1.05 || fv < -0.05 || fv > 1.05) continue; const s = fields.which(fu, fv); if (s >= 0 && s !== LEAVE) paint[t] = s; continue; }
      if (fu < 0 || fu >= 1 || fv < 0 || fv >= 1) continue;
      const s = pic.pix[Math.floor(fv * pic.h) * pic.w + Math.floor(fu * pic.w)];
      if (s >= 0 && s !== LEAVE) paint[t] = s;
    }
  }
  // a picture wrapped round the model (Session 18): "around" an upright axis through c (the picture's
  // width going round, its height up the model) or over a "ball" centred on c (its width round, its
  // height from the bottom to the top). o: { mode, c:[x,y,z], turn (degrees the width covers), start
  // (degrees round where its middle lands, 0 = the front), v0, v1 (heights, mm, for "around"), outside }
  function paintPictureWrap(topo, paint, pic, o, fields) {
    const c = o.c || [0, 0, 0], turn = Math.max(1, Math.min(360, +o.turn || 360)) * Math.PI / 180, mid = (+o.start || 0) * Math.PI / 180;
    const ball = o.mode === "ball", vt = ball ? turn / (pic.w / pic.h) : 0;   // a ball: the picture's height spans its share of the half turn
    let n = 0;
    if (fields) {
      const uv = pictureWrapUV(o);
      for (let t = 0; t < topo.n; t++) {
        const x = topo.cen[3 * t] - c[0], y = topo.cen[3 * t + 1] - c[1], z = topo.cen[3 * t + 2] - c[2], r = Math.hypot(x, z);
        if (o.outside) {
          const d = ball ? (topo.nrm[3 * t] * x + topo.nrm[3 * t + 1] * y + topo.nrm[3 * t + 2] * z) / (Math.hypot(r, y) || 1) : (topo.nrm[3 * t] * x + topo.nrm[3 * t + 2] * z) / (r || 1);
          if (d < 0.05) continue;
        }
        const [fu, fv] = uv(topo.cen[3 * t], topo.cen[3 * t + 1], topo.cen[3 * t + 2], pic);
        if (!(fu >= -0.05 && fu <= 1.05 && fv >= -0.05 && fv <= 1.05)) continue;
        const s = fields.which(fu, fv); if (s >= 0 && s !== LEAVE) { paint[t] = s; n++; }
      }
      return n;
    }
    for (let t = 0; t < topo.n; t++) {
      const x = topo.cen[3 * t] - c[0], y = topo.cen[3 * t + 1] - c[1], z = topo.cen[3 * t + 2] - c[2], r = Math.hypot(x, z);
      if (o.outside) {                                   // only faces turned away from the axis (or the centre)
        const d = ball ? (topo.nrm[3 * t] * x + topo.nrm[3 * t + 1] * y + topo.nrm[3 * t + 2] * z) / (Math.hypot(r, y) || 1) : (topo.nrm[3 * t] * x + topo.nrm[3 * t + 2] * z) / (r || 1);
        if (d < 0.05) continue;
      }
      let a = Math.atan2(x, z) - mid; a = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
      const fu = a / turn + 0.5;
      let fv;
      if (ball) fv = 0.5 - Math.atan2(y, r) / vt;
      else fv = (o.v1 - (topo.cen[3 * t + 1])) / ((o.v1 - o.v0) || 1);
      if (!(fu >= 0 && fu < 1 && fv >= 0 && fv < 1)) continue;
      const s = pic.pix[Math.floor(fv * pic.h) * pic.w + Math.floor(fu * pic.w)];
      if (s >= 0 && s !== LEAVE) { paint[t] = s; n++; }
    }
    return n;
  }
  // colour by curvature (Session 18): ridges and edges one colour, hollows another, for worn, stone and wood
  // looks. Each triangle's bend (the signed angle to each neighbour over the distance between their middles,
  // about 1/radius on a smooth curve) is averaged over `band` mm; tighter than a `radius` mm curve counts.
  // o: { edges, hollows, flat (filament or 255 to keep), radius, band }; returns { edges, hollows } counts
  function paintCurvature(topo, paint, o) {
    const cls = curvatureClasses(topo, o.radius, o.band), out = { edges: 0, hollows: 0 };
    for (let t = 0; t < topo.n; t++) {
      const slot = cls[t] > 0 ? o.edges : cls[t] < 0 ? o.hollows : o.flat;
      if (slot != null && slot !== LEAVE) { paint[t] = slot; if (cls[t] > 0) out.edges++; else if (cls[t] < 0) out.hollows++; }
    }
    return out;
  }
  // each triangle: 1 a ridge or edge, -1 a hollow, 0 neither
  function curvatureClasses(topo, radius, band0) {
    const n = topo.n, k = new Float32Array(n), band = Math.max(0.2, Math.min(50, +band0 || 1)), lim = 1 / Math.max(0.1, Math.min(1000, +radius || 4));
    const N = topo.nrm, P = topo.cen;
    for (let t = 0; t < n; t++) {
      let s = 0;
      for (let e = 0; e < 3; e++) {
        const u = topo.nbr[3 * t + e]; if (u < 0) continue;
        const dx = P[3 * u] - P[3 * t], dy = P[3 * u + 1] - P[3 * t + 1], dz = P[3 * u + 2] - P[3 * t + 2], d = Math.hypot(dx, dy, dz) || 1e-9;
        const cos = Math.max(-1, Math.min(1, N[3 * t] * N[3 * u] + N[3 * t + 1] * N[3 * u + 1] + N[3 * t + 2] * N[3 * u + 2]));
        // the neighbour dips below this face's plane: a ridge (convex); rises above it: a hollow
        const sign = dx * N[3 * t] + dy * N[3 * t + 1] + dz * N[3 * t + 2] < 0 ? 1 : -1;
        s += sign * Math.acos(cos) / d;
      }
      k[t] = s / 3;
    }
    const grid = triangleGrid(topo, band), cls = new Int8Array(n);
    for (let t = 0; t < n; t++) {
      let sum = 0, w = 0;
      grid.near(P[3 * t], P[3 * t + 1], P[3 * t + 2], band, u => { sum += k[u] * topo.area[u]; w += topo.area[u]; });
      const m = w ? sum / w : 0;
      cls[t] = m > lim ? 1 : m < -lim ? -1 : 0;
    }
    return cls;
  }
  // ---- colours layer by layer (Session 18) ----
  // which filaments each layer uses: parts [{ pos, idx, paint, slot }] standing on y = 0 (Y up), layer height
  // h; a layer takes the colour of every triangle crossing its middle (unpainted ones: the part's own).
  // The inside follows the outside: slicers carry the painted colours inward across each layer
  // (PrusaSlicer's segmentation, Bambu Studio and OrcaSlicer by default). One bit per filament per layer.
  function layerSlots(parts, h) {
    h = Math.max(0.02, +h || 0.2);
    let top = 0;
    for (const p of parts) for (let i = 1; i < p.pos.length; i += 3) if (p.pos[i] > top) top = p.pos[i];
    const n = Math.max(1, Math.min(20000, Math.ceil(top / h))), bits = new Uint32Array(n);
    for (const p of parts) {
      const P = p.pos, I = p.idx;
      for (let t = 0; t < I.length / 3; t++) {
        const a = P[3 * I[3 * t] + 1], b = P[3 * I[3 * t + 1] + 1], c = P[3 * I[3 * t + 2] + 1];
        const lo = Math.min(a, b, c), hi = Math.max(a, b, c);
        const v = p.paint && p.paint[t] !== LEAVE ? p.paint[t] : p.slot, bit = 1 << (v & 31);
        // the layers whose middle this triangle crosses
        const l0 = Math.max(0, Math.ceil(lo / h - 0.5)), l1 = Math.min(n - 1, Math.floor(hi / h - 0.5));
        for (let l = l0; l <= l1; l++) bits[l] |= bit;
      }
    }
    return bits;
  }
  // One colour per layer, for a printer with one nozzle and nothing to change filament by itself: the spool is
  // swapped by hand at a pause (M600) between layers (Session 30). A layer with more than one colour keeps the
  // one already loaded when it has it (a name's foot, sunk into its plate, prints in the plate's colour), else
  // takes the one that goes on furthest up. bits: layerSlots. Returns { start, swaps: [{ layer, slot }],
  // mixed: layers that had more than one colour, lost: colours printed in another colour on some layer,
  // never: colours that never print }.
  function pauseColours(bits) {
    let cur = -1, start = -1, mixed = 0, seen = 0, used = 0;
    const swaps = [], lost = new Set();
    for (let l = 0; l < bits.length; l++) {
      const b = bits[l]; if (!b) continue;
      seen |= b;
      let pick = -1;
      if (cur >= 0 && (b >> cur & 1)) pick = cur;
      else {
        let reach = -1;
        for (let s = 0; s < 32; s++) if (b >> s & 1) {
          let m = l; while (m + 1 < bits.length && (bits[m + 1] >> s & 1)) m++;
          if (m > reach) { reach = m; pick = s; }
        }
      }
      if (b & ~(1 << pick)) { mixed++; for (let s = 0; s < 32; s++) if ((b >> s & 1) && s !== pick) lost.add(s); }
      if (start < 0) start = pick; else if (pick !== cur) swaps.push({ layer: l, slot: pick });
      used |= 1 << pick; cur = pick;
    }
    const never = []; for (let s = 0; s < 32; s++) if ((seen >> s & 1) && !(used >> s & 1)) never.push(s);
    return { start, swaps, mixed, lost: [...lost].sort((a, b) => a - b), never };
  }
  // how many times the filament changes printing those layers in order, each layer starting with the
  // filament the last one ended with when it can and ending with one the next layer uses; returns
  // { changes, busiest (most filaments in a layer), at (that layer) }
  function colourChanges(bits) {
    const pop = v => { let c = 0; while (v) { v &= v - 1; c++; } return c; }, low = v => { for (let s = 0; s < 32; s++) if (v >> s & 1) return s; return -1; };
    let cur = -1, changes = 0, busiest = 0, at = 0;
    for (let l = 0; l < bits.length; l++) {
      const b = bits[l]; if (!b) continue;
      const k = pop(b), next = bits[l + 1] || 0; if (k > busiest) { busiest = k; at = l; }
      if (cur >= 0 && (b >> cur & 1)) {
        if (k === 1) continue;                            // the same single filament: nothing to change
        // start with the one loaded; end on another the next layer uses, or on the loaded one (one more change)
        const cand = b & next & ~(1 << cur);
        if (cand) { changes += k - 1; cur = low(cand); }
        else if (next >> cur & 1) { changes += k; }
        else { changes += k - 1; cur = low(b & ~(1 << cur)); }
      } else {
        // a new layer set: change to it (not before the first layer), print it, end on one the next layer uses
        changes += cur < 0 ? k - 1 : k;
        cur = low((b & next) || b);
      }
    }
    return { changes, busiest, at };
  }
  // ---- colour from photos ----
  // A plain model and a coloured photo of the same model: the photo is lined up with the model's
  // outline, its colours are grouped into the filaments, and every triangle takes the colour the photos
  // show where they actually see it (a depth test, not straight through). Parts no photo sees take the
  // nearest seen colour; specks smaller than a given area join their neighbour.
  // A camera on one side of the model: screen u to the right, v up (mm), w towards the camera.
  const PHOTO_CAMS = {
    front: { r: [1, 0, 0], up: [0, 1, 0], c: [0, 0, 1] },
    back: { r: [-1, 0, 0], up: [0, 1, 0], c: [0, 0, -1] },
    right: { r: [0, 0, -1], up: [0, 1, 0], c: [1, 0, 0] },
    left: { r: [0, 0, 1], up: [0, 1, 0], c: [-1, 0, 0] },
    top: { r: [1, 0, 0], up: [0, 0, -1], c: [0, 1, 0] },
  };
  // any camera: round the model by yaw (0 front, 90 from the right, 180 back, -90 from the left) and up by
  // pitch (degrees); a named side or { yaw, pitch }
  const PHOTO_ANGLES = { front: [0, 0], right: [90, 0], back: [180, 0], left: [-90, 0], top: [0, 90] };
  function photoCam(cam) {
    if (typeof cam === "string" && PHOTO_CAMS[cam]) return PHOTO_CAMS[cam];
    const y = (+(cam && cam.yaw) || 0) * Math.PI / 180, p = Math.max(-89, Math.min(89, +(cam && cam.pitch) || 0)) * Math.PI / 180;
    const c = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
    let up = [-c[0] * c[1], 1 - c[1] * c[1], -c[2] * c[1]]; const l = Math.hypot(...up); up = up.map(v => v / l);
    const f = c.map(v => -v), r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    return { r, up, c };
  }
  // a fit places the model in the photo, in units of the photo's height (so it holds at any resolution):
  // x = tx + a*(u' cos - v sin), y = ty - a*(u' sin + v cos), u' = -u when mirrored
  function photoXY(u, v, fit, H) {
    const uu = fit.mirror ? -u : u, c = Math.cos(fit.rot || 0), s = Math.sin(fit.rot || 0);
    return [(fit.tx + fit.a * (uu * c - v * s)) * H, (fit.ty - fit.a * (uu * s + v * c)) * H];
  }
  // close-up photos (Session 20): a camera near the model makes its near parts bigger. fit.k is how close
  // it was: the model's height seen from the camera over the camera's distance from the model's middle
  // (0: far away, what a zoomed-in photo is like; 0.5: a phone twice the model's height away). fit.ref is
  // that middle in the camera's (u, v, depth) and the height, [cu, cv, cz, h]: the whole model's, so every
  // part of it is seen from the same camera (photoRef; worked out from the solid when it is missing).
  function photoRef(solid, cam) {
    const C = photoCam(cam), P = solid.pos; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i], y = P[i + 1], z = P[i + 2], u = x * C.r[0] + y * C.r[1] + z * C.r[2], v = x * C.up[0] + y * C.up[1] + z * C.up[2], w = x * C.c[0] + y * C.c[1] + z * C.c[2];
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; if (w < z0) z0 = w; if (w > z1) z1 = w;
    }
    return [(u0 + u1) / 2, (v0 + v1) / 2, (z0 + z1) / 2, Math.max(1e-6, v1 - v0)];
  }
  const PHOTO_K_MAX = 1.2;
  // every corner of the solid as the camera sees it: U, V (mm, with a close camera's enlargement) and depth Z
  function photoUV(solid, cam, fit) {
    const C = photoCam(cam), P = solid.pos, nv = P.length / 3, U = new Float64Array(nv), V = new Float64Array(nv), Z = new Float64Array(nv);
    const k = fit && fit.k > 0 ? Math.min(PHOTO_K_MAX, +fit.k) : 0, ref = k ? (Array.isArray(fit.ref) && fit.ref.length === 4 ? fit.ref : photoRef(solid, cam)) : null;
    const D = k ? ref[3] / k : 0;
    for (let i = 0; i < nv; i++) {
      const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
      let u = x * C.r[0] + y * C.r[1] + z * C.r[2], v = x * C.up[0] + y * C.up[1] + z * C.up[2]; const w = x * C.c[0] + y * C.c[1] + z * C.c[2];
      // nearer the camera than the middle (w above cz): bigger, round the line of sight through the middle
      if (k) { const s = D / Math.max(0.1 * D, D - (w - ref[2])); u = ref[0] + (u - ref[0]) * s; v = ref[1] + (v - ref[1]) * s; }
      U[i] = u; V[i] = v; Z[i] = w;
    }
    return { U, V, Z };
  }
  function srgbToLab(r, g, b) {
    const f = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    const R = f(r), G = f(g), B = f(b);
    const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
    const h = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const fx = h(X), fy = h(Y), fz = h(Z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  // the figure in a photo: its alpha where the picture has one, otherwise everything that is not the
  // background colour reached from the border (tol: how different from the background, 0-100); the
  // biggest piece and the pieces at least 2% of its size are kept
  function photoMask(rgba, w, h, tol) {
    const n = w * h, mask = new Uint8Array(n);
    let clear = 0; for (let i = 0; i < n; i++) if (rgba[4 * i + 3] < 128) clear++;
    if (clear > n * 0.02) for (let i = 0; i < n; i++) mask[i] = rgba[4 * i + 3] >= 128 ? 1 : 0;
    else {
      const border = []; for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1);
      const med = [0, 1, 2].map(k => { const a = border.map(i => rgba[4 * i + k]).sort((p, q) => p - q); return a[a.length >> 1]; });
      const lim = Math.pow(20 + 1.6 * Math.max(0, Math.min(100, tol == null ? 35 : tol)), 2) * 3, bg = new Uint8Array(n), q = new Int32Array(n);
      let qh = 0, qt = 0;
      const near = i => { const o = 4 * i; return colorDist([rgba[o], rgba[o + 1], rgba[o + 2]], med) < lim || rgba[o + 3] < 128; };
      for (const i of border) if (!bg[i] && near(i)) { bg[i] = 1; q[qt++] = i; }
      while (qh < qt) {
        const i = q[qh++], x = i % w, y = (i - x) / w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && !bg[j] && near(j)) { bg[j] = 1; q[qt++] = j; }
      }
      for (let i = 0; i < n; i++) mask[i] = bg[i] ? 0 : 1;
    }
    return keepFigure(mask, w, h);
  }
  // the AI cut-out (Session 20): a picture's background made clear from the figure finder's map. The
  // subject is what photoMaskFromMap keeps (the map smoothly enlarged, cut at th, dust dropped); every
  // other pixel becomes transparent, and a pixel already transparent stays so. Returns new RGBA.
  function cutoutWithMap(rgba, W, H, map, mw, mh, th) {
    const m = photoMaskFromMap(map, mw, mh, W, H, th), out = new Uint8ClampedArray(rgba);
    for (let i = 0; i < W * H; i++) if (!m[i]) out[4 * i + 3] = 0;
    return out;
  }
  // how much of a picture's edge is opaque (0..1): a photo is about 1, a cut-out logo or drawing near 0
  function edgeOpacity(rgba, W, H) {
    let n = 0, on = 0;
    const at = (x, y) => { n++; if (rgba[4 * (y * W + x) + 3] > 127) on++; };
    for (let x = 0; x < W; x++) { at(x, 0); if (H > 1) at(x, H - 1); }
    for (let y = 1; y < H - 1; y++) { at(0, y); if (W > 1) at(W - 1, y); }
    return n ? on / n : 0;
  }
  // ---- a picture's background taken away by its colour (Session 34) ----
  // Logos and drawings mostly stand on one plain colour, and the AI figure finder (made for photos) often finds no
  // subject in them. Here the background is the colour round the picture's edge: everything of that colour reached
  // from the edge goes and, when asked, every patch of it inside the picture too (the holes in letters). The edges
  // stay soft: a pixel that is part background and part subject is kept part see-through, in the subject's own
  // colour, so no rim of the background is left round the subject.
  const LAB_LIN = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const x = i / 255; LAB_LIN[i] = x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }
  // every pixel's Lab colour (3 numbers each)
  function labPixels(rgba, n) {
    const out = new Float32Array(3 * n), h = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    for (let i = 0; i < n; i++) {
      const R = LAB_LIN[rgba[4 * i]], G = LAB_LIN[rgba[4 * i + 1]], B = LAB_LIN[rgba[4 * i + 2]];
      const fx = h((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), fy = h(0.2126 * R + 0.7152 * G + 0.0722 * B), fz = h((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
      out[3 * i] = 116 * fy - 16; out[3 * i + 1] = 500 * (fx - fy); out[3 * i + 2] = 200 * (fy - fz);
    }
    return out;
  }
  // the outermost two rows and columns of a picture (pixel numbers)
  function pictureRing(W, H) {
    const r = [];
    for (let y = 0; y < H; y++) {
      if (y < 2 || y >= H - 2) { for (let x = 0; x < W; x++) r.push(y * W + x); continue; }
      r.push(y * W); if (W > 1) r.push(y * W + W - 1); if (W > 3) r.push(y * W + 1, y * W + W - 2);
    }
    return r;
  }
  const medianRGB = (rgba, list) => [0, 1, 2].map(k => { const a = list.map(i => rgba[4 * i + k]).sort((p, q) => p - q); return a[a.length >> 1]; });
  // what is round a picture's edge: rgb, the median colour of its opaque pixels (null when most of the edge is
  // see-through already); plain, the share of the edge within 12 (Lab ΔE) of it; noise, how much the background's
  // own pixels differ from it; white, whether it is white or nearly; clear, the share of the edge already see-through
  function pictureBackground(rgba, W, H) {
    const ring = pictureRing(W, H), solid = ring.filter(i => rgba[4 * i + 3] >= 128), clear = ring.length ? 1 - solid.length / ring.length : 1;
    if (!solid.length || solid.length < ring.length * 0.5) return { rgb: null, plain: 0, noise: 0, white: false, clear };
    const rgb = medianRGB(rgba, solid), bl = labPixels([rgb[0], rgb[1], rgb[2], 255], 1);
    const d = solid.map(i => { const o = 4 * i, p = labPixels([rgba[o], rgba[o + 1], rgba[o + 2], 255], 1); return Math.hypot(p[0] - bl[0], p[1] - bl[1], p[2] - bl[2]); });
    const near = d.filter(v => v <= 12).sort((a, b) => a - b);
    return { rgb, lab: Array.from(bl), plain: near.length / solid.length, noise: near.length ? near[Math.floor(near.length * 0.9)] : 0,
      white: bl[0] >= 92 && Math.hypot(bl[1], bl[2]) <= 8, clear };
  }
  // A picture with its background made see-through by colour. o: { bg: the colour to take away ([r, g, b]; the one
  // round the edge when left out), tol: how different a colour may be and still go (0-100, 50 when left out),
  // holes: also clear patches of it inside the picture (true, false, or "auto": yes, except that on a white
  // background a big patch, more than 1.5% of the picture, stays: a drawing's white inside its outline) }.
  // Returns { rgba, kept: the share of the picture still there, holes: patches inside cleared, inside: patches
  // inside found, bg, auto: what "auto" chose }, or null when there is no background colour to take away.
  function cutoutByColour(rgba, W, H, o) {
    o = o || {};
    const n = W * H, info = pictureBackground(rgba, W, H), bg = o.bg || info.rgb;
    if (!bg || !n) return null;
    const lab = labPixels(rgba, n), bl = labPixels([bg[0], bg[1], bg[2], 255], 1);
    const tol = Math.max(0, Math.min(100, o.tol == null ? 50 : +o.tol || 0)), k = 0.5 * Math.pow(4, tol / 100);
    const noise = o.bg ? 3 : info.noise, t0 = Math.max(4, 1.5 * noise + 2) * k, t1 = t0 + 12 * k, step = t0 * 0.5;
    const dE = new Float32Array(n), see = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (rgba[4 * i + 3] < 128) { see[i] = 1; continue; }
      const a = lab[3 * i] - bl[0], b = lab[3 * i + 1] - bl[1], c = lab[3 * i + 2] - bl[2]; dE[i] = Math.sqrt(a * a + b * b + c * c);
    }
    const near = i => see[i] || dE[i] < t1;
    const lstep = (i, j) => { const a = lab[3 * i] - lab[3 * j], b = lab[3 * i + 1] - lab[3 * j + 1], c = lab[3 * i + 2] - lab[3 * j + 2]; return Math.sqrt(a * a + b * b + c * c); };
    // the background: from the edge through every pixel near its colour, or a small step from a background pixel
    // (a table lit from one side), but never more than three times as far from the colour
    const B = new Uint8Array(n), q = new Int32Array(n); let qh = 0, qt = 0;
    for (const i of pictureRing(W, H)) if (!B[i] && near(i)) { B[i] = 1; q[qt++] = i; }
    let from = 0;
    const grow = j => { if (!B[j] && (near(j) || (!see[from] && dE[j] < 3 * t1 && lstep(from, j) < step))) { B[j] = 1; q[qt++] = j; } };
    while (qh < qt) {
      const i = from = q[qh++], x = i % W, y = (i - x) / W;
      if (x > 0) grow(i - 1); if (x < W - 1) grow(i + 1); if (y > 0) grow(i - W); if (y < H - 1) grow(i + W);
    }
    // patches of the colour inside: holes in letters, or a drawing's own colour
    const lab2 = new Int32Array(n).fill(-1), patches = [], minHole = Math.max(6, n * 2e-5);
    for (let s = 0; s < n; s++) {
      if (B[s] || lab2[s] >= 0 || !near(s)) continue;
      const id = patches.length; let h = 0, t = 0, core = 0; q[t++] = s; lab2[s] = id;
      const add = j => { if (!B[j] && lab2[j] < 0 && near(j)) { lab2[j] = id; q[t++] = j; } };
      while (h < t) {
        const i = q[h++], x = i % W, y = (i - x) / W; if (see[i] || dE[i] <= t0) core++;
        if (x > 0) add(i - 1); if (x < W - 1) add(i + 1); if (y > 0) add(i - W); if (y < H - 1) add(i + W);
      }
      patches.push({ size: t, core });
    }
    const inside = patches.filter(p => p.core >= minHole);
    let holes = o.holes;
    if (holes === "auto" || holes == null) holes = !(info.white && !o.bg) || inside.every(p => p.size <= n * 0.015);
    if (holes) for (let i = 0; i < n; i++) if (lab2[i] >= 0 && patches[lab2[i]].core >= minHole) B[i] = 1;
    // specks of something else left in the background (a few pixels of noise) go with it
    const sp = new Int32Array(n).fill(-1), spSize = [], speck = Math.max(3, n * 1e-5);
    for (let s = 0; s < n; s++) {
      if (B[s] || sp[s] >= 0) continue;
      const id = spSize.length; let h = 0, t = 0; q[t++] = s; sp[s] = id;
      const add = j => { if (!B[j] && sp[j] < 0) { sp[j] = id; q[t++] = j; } };
      while (h < t) { const i = q[h++], x = i % W, y = (i - x) / W; if (x > 0) add(i - 1); if (x < W - 1) add(i + 1); if (y > 0) add(i - W); if (y < H - 1) add(i + W); }
      spSize.push(t);
    }
    for (let i = 0; i < n; i++) if (!B[i] && spSize[sp[i]] <= speck) B[i] = 1;
    // the soft edge: two pixels either side of where the background meets the subject. Each pixel there is taken as
    // a blend of the background next to it and the subject pixel nearby that best explains it
    const out = new Uint8ClampedArray(rgba), edge = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const x = i % W, y = (i - x) / W;
      if ((x > 0 && B[i - 1] !== B[i]) || (x < W - 1 && B[i + 1] !== B[i]) || (y > 0 && B[i - W] !== B[i]) || (y < H - 1 && B[i + W] !== B[i])) edge[i] = 1;
    }
    const band = new Uint8Array(n);
    for (let i = 0; i < n; i++) if (edge[i]) { const x = i % W, y = (i - x) / W;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const xx = x + a, yy = y + b; if (xx >= 0 && yy >= 0 && xx < W && yy < H) band[yy * W + xx] = 1; } }
    let kept = 0;
    for (let i = 0; i < n; i++) {
      if (!band[i]) { if (B[i]) out[4 * i + 3] = 0; else if (rgba[4 * i + 3] >= 128) kept++; continue; }
      if (see[i]) { out[4 * i + 3] = 0; continue; }
      const x = i % W, y = (i - x) / W, o4 = 4 * i, p = [rgba[o4], rgba[o4 + 1], rgba[o4 + 2]];
      // the background beside it (the mean of the background pixels round it that are not themselves on the edge)
      let br = 0, bgc = 0, bb = 0, bn = 0;
      for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) {
        const xx = x + a, yy = y + b; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx; if (B[j] && !band[j] && !see[j]) { br += rgba[4 * j]; bgc += rgba[4 * j + 1]; bb += rgba[4 * j + 2]; bn++; }
      }
      const g = bn ? [br / bn, bgc / bn, bb / bn] : bg;
      // the subject pixel nearby that best explains it as a blend with the background
      let best = null, bestErr = Infinity, bestA = 1;
      for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) {
        const xx = x + a, yy = y + b; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const j = yy * W + xx; if (B[j] || band[j] || see[j]) continue;
        const f = [rgba[4 * j], rgba[4 * j + 1], rgba[4 * j + 2]], v = [f[0] - g[0], f[1] - g[1], f[2] - g[2]], L2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
        if (L2 < 400) continue;                       // too like the background to tell them apart
        const w = [p[0] - g[0], p[1] - g[1], p[2] - g[2]], al = Math.max(0, Math.min(1, (w[0] * v[0] + w[1] * v[1] + w[2] * v[2]) / L2));
        const e0 = w[0] - al * v[0], e1 = w[1] - al * v[1], e2 = w[2] - al * v[2], err = Math.sqrt(e0 * e0 + e1 * e1 + e2 * e2) + 0.15 * Math.sqrt(a * a + b * b);
        if (err < bestErr) { bestErr = err; best = f; bestA = al; }
      }
      let al;
      if (best && bestErr < 30) { al = bestA; if (al < 1) { out[o4] = best[0]; out[o4 + 1] = best[1]; out[o4 + 2] = best[2]; } }
      else al = B[i] ? 0 : 1;
      out[o4 + 3] = Math.round(al * 255);
      if (out[o4 + 3] >= 128) kept++;
    }
    return { rgba: out, kept: kept / n, holes: holes ? inside.length : 0, inside: inside.length, bg: bg.slice(), auto: !!holes };
  }
  // the colour round a cut-out picture's own edge when it is mostly one, and covers a good part of the picture (a
  // badge's plate, a sticker's backing): what could be taken away next. null when there is none
  function plateColour(rgba, W, H) {
    const n = W * H, rim = [];
    for (let i = 0; i < n; i++) {
      if (rgba[4 * i + 3] < 128) continue;
      const x = i % W, y = (i - x) / W;
      if ((x > 0 && rgba[4 * (i - 1) + 3] < 128) || (x < W - 1 && rgba[4 * (i + 1) + 3] < 128) || (y > 0 && rgba[4 * (i - W) + 3] < 128) || (y < H - 1 && rgba[4 * (i + W) + 3] < 128)) rim.push(i);
    }
    if (rim.length < 20) return null;
    const rgb = medianRGB(rgba, rim), bl = labPixels([rgb[0], rgb[1], rgb[2], 255], 1), lab = labPixels(rgba, n);
    const dist = i => Math.hypot(lab[3 * i] - bl[0], lab[3 * i + 1] - bl[1], lab[3 * i + 2] - bl[2]);
    const share = rim.filter(i => dist(i) <= 12).length / rim.length;
    let on = 0, like = 0; for (let i = 0; i < n; i++) if (rgba[4 * i + 3] >= 128) { on++; if (dist(i) <= 15) like++; }
    const area = on ? like / on : 0;
    return share >= 0.7 && area >= 0.3 && area <= 0.97 ? { rgb, share, area } : null;
  }
  // the AI's cut-out with the edges from the colour one (where the background is plain): a pixel is kept only as
  // much as both keep it, in the colour cut-out's colours (its edges have the background's tint taken out)
  function cutoutCombine(ai, colour) {
    const out = new Uint8ClampedArray(colour);
    for (let i = 3; i < out.length; i += 4) out[i] = Math.min(ai[i], colour[i]);
    return out;
  }
  // a figure outline fixed by hand (Session 20): strokes painted over a photo, each adding to the figure or
  // taking away from it, later strokes over earlier ones. A stroke is { add, r, p:[x0, y0, x1, y1, …] } with
  // x in parts of the photo's width, y and the brush radius r in parts of its height, so the same strokes
  // fit the photo at any size. Returns 0 (as found), 1 (figure) or 2 (background) for every pixel.
  // Real strokes cost a few times the photo's pixels; a file of huge brushes flung across the photo would cost
  // far more, so the work stops at 60 times the photo's pixels (the same strokes at any size of the photo).
  // out: a map to draw on top of (the preview keeps one while a stroke grows)
  function photoFixMap(fix, W, H, out) {
    out = out || new Uint8Array(W * H); let budget = 60 * W * H;
    for (const s of fix || []) {
      const p = s && s.p; if (!p || p.length < 2) continue;
      const val = s.add ? 1 : 2, r = Math.max(0.5, (+s.r || 0) * H), r2 = r * r;
      for (let i = 0; i + 1 < p.length; i += 2) {
        // a capsule from the previous point to this one (a dot for the first)
        const bx = p[i] * W, by = p[i + 1] * H, ax = i >= 2 ? p[i - 2] * W : bx, ay = i >= 2 ? p[i - 1] * H : by;
        if (!isFinite(ax + ay + bx + by)) continue;
        const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
        const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - r)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + r));
        const y0 = Math.max(0, Math.floor(Math.min(ay, by) - r)), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + r));
        if ((budget -= Math.max(0, x1 - x0 + 1) * Math.max(0, y1 - y0 + 1)) < 0) return out;
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const px = x + 0.5 - ax, py = y + 0.5 - ay, t = L2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / L2)) : 0;
          const ex = px - t * dx, ey = py - t * dy;
          if (ex * ex + ey * ey <= r2) out[y * W + x] = val;
        }
      }
    }
    return out;
  }
  // a figure mask with the hand fixes applied (a new mask; the one given is left as it was)
  function photoFixMask(mask, W, H, fix) {
    const out = new Uint8Array(mask); if (!fix || !fix.length) return out;
    const f = photoFixMap(fix, W, H);
    for (let i = 0; i < W * H; i++) if (f[i]) out[i] = f[i] === 1 ? 1 : 0;
    return out;
  }
  // keep the figure, drop dust: the biggest piece and the pieces at least 2% of its size
  function keepFigure(mask, w, h) {
    const n = w * h, lab = new Int32Array(n).fill(-1), sizes = [], q = new Int32Array(n);
    for (let s = 0; s < n; s++) {
      if (!mask[s] || lab[s] >= 0) continue;
      const id = sizes.length; let qh = 0, qt = 0; q[qt++] = s; lab[s] = id;
      while (qh < qt) {
        const i = q[qh++], x = i % w, y = (i - x) / w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && mask[j] && lab[j] < 0) { lab[j] = id; q[qt++] = j; }
      }
      sizes.push(qt);
    }
    const big = sizes.length ? Math.max(...sizes) : 0;
    for (let i = 0; i < n; i++) if (mask[i] && sizes[lab[i]] < big * 0.02) mask[i] = 0;
    return mask;
  }
  // ---- click to colour (Session 50): Segment Anything in and out ----
  // SlimSAM-77 (Apache 2.0, a slimmed Segment Anything): an encoder turns the photo, its longer side 1024 pixels and padded
  // to 1024 × 1024 (ImageNet means and spreads), into an embedding once; a decoder takes the clicks (points in those 1024
  // pixels, 1 on the part, 0 not) and gives three masks of 256 × 256 (logits over the padded square) with a score each.
  const SAM_SIZE = 1024, SAM_MEAN = [0.485, 0.456, 0.406], SAM_SD = [0.229, 0.224, 0.225];
  function samInput(rgba, W, H) {
    const s = SAM_SIZE / Math.max(W, H), nw = Math.max(1, Math.round(W * s)), nh = Math.max(1, Math.round(H * s)), N = SAM_SIZE * SAM_SIZE;
    const data = new Float32Array(3 * N);
    // (the padding stays 0, as the processor pads after normalising)
    for (let y = 0; y < nh; y++) {
      const fy = Math.min(H - 1, Math.max(0, (y + 0.5) / s - 0.5)), y0 = Math.floor(fy), y1 = Math.min(H - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < nw; x++) {
        const fx = Math.min(W - 1, Math.max(0, (x + 0.5) / s - 0.5)), x0 = Math.floor(fx), x1 = Math.min(W - 1, x0 + 1), tx = fx - x0;
        const a = 4 * (y0 * W + x0), b = 4 * (y0 * W + x1), c = 4 * (y1 * W + x0), d = 4 * (y1 * W + x1), o = y * SAM_SIZE + x;
        for (let k = 0; k < 3; k++) {
          const v = (rgba[a + k] * (1 - tx) + rgba[b + k] * tx) * (1 - ty) + (rgba[c + k] * (1 - tx) + rgba[d + k] * tx) * ty;
          data[k * N + o] = (v / 255 - SAM_MEAN[k]) / SAM_SD[k];
        }
      }
    }
    return { data, dims: [1, 3, SAM_SIZE, SAM_SIZE], scale: s, nw, nh };
  }
  // clicks as [x, y, on] in parts of the photo's width and height
  function samPrompt(points, W, H, scale) {
    const n = points.length, coords = new Float32Array(2 * n), labels = new BigInt64Array(n);
    points.forEach((p, i) => { coords[2 * i] = p[0] * W * scale; coords[2 * i + 1] = p[1] * H * scale; labels[i] = p[2] ? 1n : 0n; });
    return { points: { data: coords, dims: [1, 1, n, 2] }, labels: { data: labels, dims: [1, 1, n] } };
  }
  // the best of the masks (by its score) at w × h over the whole photo, with only the pieces a click on the part is in
  // (or, with none, all of it); clicks as for samPrompt
  function samMask(masks, dims, iou, nw, nh, w, h, points) {
    const k = dims[2], m = dims[3], area = m * m;
    let best = 0; for (let i = 1; i < k; i++) if (iou[i] > iou[best]) best = i;
    const off = best * area, cw = nw / SAM_SIZE * m, ch = nh / SAM_SIZE * m, out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const fy = Math.min(m - 1, Math.max(0, (y + 0.5) / h * ch - 0.5)), y0 = Math.floor(fy), y1 = Math.min(m - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < w; x++) {
        const fx = Math.min(m - 1, Math.max(0, (x + 0.5) / w * cw - 0.5)), x0 = Math.floor(fx), x1 = Math.min(m - 1, x0 + 1), tx = fx - x0;
        const v = (masks[off + y0 * m + x0] * (1 - tx) + masks[off + y0 * m + x1] * tx) * (1 - ty) + (masks[off + y1 * m + x0] * (1 - tx) + masks[off + y1 * m + x1] * tx) * ty;
        if (v > 0) out[y * w + x] = 1;
      }
    }
    const on = (points || []).filter(p => p[2]);
    if (on.length) {
      const L = labelMask(out, w, h), keep = new Set();
      for (const p of on) { const i = Math.min(h - 1, Math.floor(p[1] * h)) * w + Math.min(w - 1, Math.floor(p[0] * w)); if (L.lab[i] >= 0) keep.add(L.lab[i]); }
      if (keep.size) for (let i = 0; i < out.length; i++) if (out[i] && !keep.has(L.lab[i])) out[i] = 0;
    }
    return { mask: out, score: iou[best] };
  }
  // a mask kept with a project: its runs, starting with an empty one, in base 36
  function maskRLE(mask) {
    const runs = []; let v = 0, n = 0;
    for (let i = 0; i < mask.length; i++) { const b = mask[i] ? 1 : 0; if (b === v) n++; else { runs.push(n); v = b; n = 1; } }
    runs.push(n); return runs.map(r => r.toString(36)).join(".");
  }
  function maskFromRLE(rle, w, h) {
    const out = new Uint8Array(w * h); let i = 0, v = 0;
    for (const s of String(rle || "").split(".")) { const n = parseInt(s, 36); if (!(n >= 0)) break; if (v) out.fill(1, i, Math.min(out.length, i + n)); i += n; v ^= 1; if (i >= out.length) break; }
    return out;
  }
  // the triangles a mask on a lined-up photo takes: each triangle's middle seen through the photo's camera, in the mask, and
  // the nearest thing there (the side seen); with through, also the farthest thing there: the back of the same part, as a
  // camera straight behind would see it (not what lies between, the inside of an arm behind a shirt)
  function photoMaskTris(solid, cam, fit, mask, W, H, through) {
    const R = photoRaster(solid, cam, fit, W, H), I = solid.idx, n = I.length / 3, out = [];
    let z0 = Infinity, z1 = -Infinity; for (const z of R.Z) { if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const tol = 0.015 * (z1 - z0) + 0.3;
    let far = null;
    if (through) {
      far = new Float32Array(W * H).fill(Infinity);
      const X = R.X, Y = R.Y, Z = R.Z;
      for (let t = 0; t < n; t++) {
        const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2], x0 = X[a], y0 = Y[a], x1 = X[b], y1 = Y[b], x2 = X[c], y2 = Y[c];
        const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (Math.abs(area) < 1e-12) continue;
        const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxx = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)));
        const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxy = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
        for (let py = miny; py <= maxy; py++) for (let px = minx; px <= maxx; px++) {
          const k = py * W + px; if (!mask[k]) continue;
          const sx = px + 0.5, sy = py + 0.5, w0 = ((x1 - sx) * (y2 - sy) - (x2 - sx) * (y1 - sy)) / area, w1 = ((x2 - sx) * (y0 - sy) - (x0 - sx) * (y2 - sy)) / area, w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const z = w0 * Z[a] + w1 * Z[b] + w2 * Z[c]; if (z < far[k]) far[k] = z;
        }
      }
    }
    for (let t = 0; t < n; t++) {
      const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2];
      const x = (R.X[a] + R.X[b] + R.X[c]) / 3, y = (R.Y[a] + R.Y[b] + R.Y[c]) / 3;
      if (!(x >= 0 && y >= 0 && x < W && y < H)) continue;
      const k = Math.floor(y) * W + Math.floor(x);
      if (!mask[k]) continue;
      // at the depth of what is seen there (a face seen edge on, nearer than that, lies on the next pixel, not this one)
      const z = (R.Z[a] + R.Z[b] + R.Z[c]) / 3;
      if (R.id[k] === t || Math.abs(R.depth[k] - z) <= tol || (far && Math.abs(far[k] - z) <= tol)) out.push(t);
    }
    return Int32Array.from(out);
  }
  // ---- the AI figure finder (Session 17): the pictures in and out of the small U²-Net ----
  // The network ("u2netp", Apache 2.0) marks a photo's main object. It takes the photo squeezed to S x S
  // (area-averaged), divided by its brightest value and standardised per channel (the ImageNet means and
  // spreads), as rembg feeds it; returns the 1 x 3 x S x S input.
  function photoNetInput(rgba, w, h, S) {
    S = S || 320;
    const sum = new Float64Array(3 * S * S), cnt = new Float64Array(S * S);
    for (let y = 0; y < h; y++) {
      const oy = Math.min(S - 1, Math.floor(y * S / h));
      for (let x = 0; x < w; x++) {
        const o = oy * S + Math.min(S - 1, Math.floor(x * S / w)), p = 4 * (y * w + x);
        sum[3 * o] += rgba[p]; sum[3 * o + 1] += rgba[p + 1]; sum[3 * o + 2] += rgba[p + 2]; cnt[o]++;
      }
    }
    const px = new Float32Array(3 * S * S); let top = 1;
    for (let o = 0; o < S * S; o++) {
      if (cnt[o]) for (let c = 0; c < 3; c++) px[3 * o + c] = sum[3 * o + c] / cnt[o];
      else {                                           // a photo smaller than S: the nearest pixel
        const x = Math.min(w - 1, Math.floor(((o % S) + 0.5) * w / S)), y = Math.min(h - 1, Math.floor((Math.floor(o / S) + 0.5) * h / S)), p = 4 * (y * w + x);
        for (let c = 0; c < 3; c++) px[3 * o + c] = rgba[p + c];
      }
      top = Math.max(top, px[3 * o], px[3 * o + 1], px[3 * o + 2]);
    }
    const out = new Float32Array(3 * S * S), mean = [0.485, 0.456, 0.406], sd = [0.229, 0.224, 0.225];
    for (let o = 0; o < S * S; o++) for (let c = 0; c < 3; c++) out[c * S * S + o] = (px[3 * o + c] / top - mean[c]) / sd[c];
    return out;
  }
  // its first output, stretched to 0..255 (the network's own scale varies from photo to photo)
  function photoNetOutput(data, S) {
    S = S || 320;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < S * S; i++) { const v = data[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
    const out = new Uint8Array(S * S), k = hi > lo ? 255 / (hi - lo) : 0;
    for (let i = 0; i < S * S; i++) out[i] = Math.round((data[i] - lo) * k);
    return out;
  }
  // a 0..255 map (mw x mh) to the figure's mask in a W x H picture: smoothly enlarged, cut at th (128)
  function photoMaskFromMap(map, mw, mh, W, H, th) {
    const cut = th == null ? 128 : th, mask = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const sy = Math.min(mh - 1, Math.max(0, (y + 0.5) * mh / H - 0.5)), y0 = Math.floor(sy), y1 = Math.min(mh - 1, y0 + 1), fy = sy - y0;
      for (let x = 0; x < W; x++) {
        const sx = Math.min(mw - 1, Math.max(0, (x + 0.5) * mw / W - 0.5)), x0 = Math.floor(sx), x1 = Math.min(mw - 1, x0 + 1), fx = sx - x0;
        const v = (map[y0 * mw + x0] * (1 - fx) + map[y0 * mw + x1] * fx) * (1 - fy) + (map[y1 * mw + x0] * (1 - fx) + map[y1 * mw + x1] * fx) * fy;
        mask[y * W + x] = v > cut ? 1 : 0;
      }
    }
    return keepFigure(mask, W, H);
  }
  // the photo's main colours. Light and shade must not become two colours: the pixels are first split
  // into more groups than asked for (k-means in Lab, lightness counting half), then the closest groups are
  // merged until k are left, and a pair that is the same colour in light and in shade (every channel
  // darker by about the same factor) counts as three times closer. Each colour keeps its groups' keys (to
  // sort pixels by) and shows as it looks lit: the mean of its brighter half.
  const photoKey = (L, a, b) => [L * 0.5, a, b];
  function photoPalette(rgba, mask, w, h, k) {
    const n = w * h, idx = []; for (let i = 0; i < n; i++) if (mask[i] && rgba[4 * i + 3] >= 128) idx.push(i);
    if (!idx.length) return [];
    const step = Math.max(1, Math.floor(idx.length / 20000)), pts = [], rgb = [];
    for (let j = 0; j < idx.length; j += step) { const o = 4 * idx[j]; pts.push(photoKey(...srgbToLab(rgba[o], rgba[o + 1], rgba[o + 2]))); rgb.push([rgba[o], rgba[o + 1], rgba[o + 2]]); }
    k = Math.max(1, Math.min(k, pts.length));
    const k0 = Math.min(pts.length, Math.max(k, Math.min(24, k + 8)));
    const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
    const cents = [pts[Math.floor(pts.length / 2)].slice()], dmin = pts.map(p => d2(p, cents[0]));
    while (cents.length < k0) { let bi = 0; for (let i = 1; i < pts.length; i++) if (dmin[i] > dmin[bi]) bi = i; if (dmin[bi] <= 0) break; cents.push(pts[bi].slice()); for (let i = 0; i < pts.length; i++) dmin[i] = Math.min(dmin[i], d2(pts[i], cents[cents.length - 1])); }
    const asg = new Int32Array(pts.length);
    for (let it = 0; it < 20; it++) {
      for (let i = 0; i < pts.length; i++) { let bj = 0, bd = Infinity; for (let j = 0; j < cents.length; j++) { const d = d2(pts[i], cents[j]); if (d < bd) { bd = d; bj = j; } } asg[i] = bj; }
      const sum = cents.map(() => [0, 0, 0, 0]);
      for (let i = 0; i < pts.length; i++) { const s = sum[asg[i]]; s[0] += pts[i][0]; s[1] += pts[i][1]; s[2] += pts[i][2]; s[3]++; }
      for (let j = 0; j < cents.length; j++) if (sum[j][3]) cents[j] = [sum[j][0] / sum[j][3], sum[j][1] / sum[j][3], sum[j][2] / sum[j][3]];
    }
    const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    let groups = cents.map((c, j) => ({ keys: [c], members: [], lin: [0, 0, 0] })).map((g, j) => g);
    for (let i = 0; i < pts.length; i++) groups[asg[i]].members.push(i);
    groups = groups.filter(g => g.members.length);
    const stats = g => { const s = [0, 0, 0], key = [0, 0, 0]; for (const i of g.members) { for (let c = 0; c < 3; c++) { s[c] += lin(rgb[i][c]); key[c] += pts[i][c]; } } g.lin = s.map(v => v / g.members.length); g.mean = key.map(v => v / g.members.length); };
    groups.forEach(stats);
    // a strong colour in deep shade keeps its hue but its weak channels drown in noise, so for those the
    // test is the share of each channel (deep red in a side-lit photo took a filament of its own, v0.24.1)
    const share = g => { const t = g.lin[0] + g.lin[1] + g.lin[2] + 1e-6; return [g.lin[0] / t, g.lin[1] / t, g.lin[2] / t, t]; };
    const deep = (a, b) => {
      const sa = share(a), sb = share(b), strong = q => Math.max(q[0], q[1], q[2]) - Math.min(q[0], q[1], q[2]) > 0.25;
      return strong(sa) && strong(sb) && Math.abs(sa[0] - sb[0]) + Math.abs(sa[1] - sb[1]) + Math.abs(sa[2] - sb[2]) < 0.1 && Math.min(sa[3], sb[3]) > 0.08 * Math.max(sa[3], sb[3]);
    };
    const cost = (a, b) => {
      let d = Math.sqrt(d2(a.mean, b.mean));
      const r = [0, 1, 2].map(c => (a.lin[c] + 0.01) / (b.lin[c] + 0.01)), R = (r[0] + r[1] + r[2]) / 3;
      if ((R > 0.3 && R < 1 / 0.3 && r.every(v => Math.abs(v / R - 1) < 0.22)) || deep(a, b)) d *= 0.33;
      return d;
    };
    const join = (bi, bj) => { const g = { keys: groups[bi].keys.concat(groups[bj].keys), members: groups[bi].members.concat(groups[bj].members) }; stats(g); groups.splice(bj, 1); groups.splice(bi, 1, g); };
    // shades of one strong colour are one paint: they join first, even if that leaves fewer colours than
    // asked for (a spare filament went to the shaded red, and the hair joined it, v0.24.1)
    for (;;) {
      let bi = -1, bj = -1, bc = Infinity;
      for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) if (deep(groups[i], groups[j])) { const c = d2(groups[i].mean, groups[j].mean); if (c < bc) { bc = c; bi = i; bj = j; } }
      if (bi < 0) break;
      join(bi, bj);
    }
    // a group of under 0.4% of the pixels gets no colour of its own: it joins its nearest group first
    // (a rim of background inside a slightly large outline would otherwise take whole filaments)
    const tiny = g => g.members.length < pts.length * 0.004;
    while (groups.length > 1 && (groups.length > k || groups.some(tiny))) {
      let bi = 0, bj = 1, bc = Infinity;
      const t = groups.findIndex(tiny);
      if (t >= 0) { for (let j = 0; j < groups.length; j++) if (j !== t) { const c = cost(groups[t], groups[j]); if (c < bc) { bc = c; bi = Math.min(t, j); bj = Math.max(t, j); } } }
      else for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) { const c = cost(groups[i], groups[j]); if (c < bc) { bc = c; bi = i; bj = j; } }
      join(bi, bj);
    }
    return groups.map(g => {
      const byL = g.members.slice().sort((p, q) => pts[q][0] - pts[p][0]), top = byL.slice(0, Math.max(1, Math.ceil(byL.length / 2))), sum = [0, 0, 0];
      for (const i of top) { sum[0] += rgb[i][0]; sum[1] += rgb[i][1]; sum[2] += rgb[i][2]; }
      return { rgb: sum.map(v => Math.round(v / top.length)), share: g.members.length / pts.length, keys: g.keys };
    }).sort((p, q) => q.share - p.share);
  }
  // each figure pixel's colour (-1 outside the figure): the colour owning the nearest group key, then a
  // 3 x 3 majority pass against noise
  function photoClasses(rgba, mask, w, h, palette) {
    const n = w * h, raw = new Int8Array(n).fill(-1), keys = [], owner = [], memo = new Map();
    palette.forEach((p, j) => (p.keys || [photoKey(...srgbToLab(...p.rgb))]).forEach(q => { keys.push(q); owner.push(j); }));
    for (let i = 0; i < n; i++) {
      if (!mask[i] || rgba[4 * i + 3] < 128) continue;   // clear: background of a cut-out, or too dark to read
      const o = 4 * i, rk = (rgba[o] >> 2) << 12 | (rgba[o + 1] >> 2) << 6 | (rgba[o + 2] >> 2);
      let c = memo.get(rk);
      if (c === undefined) {
        const p = photoKey(...srgbToLab(rgba[o], rgba[o + 1], rgba[o + 2])); let bd = Infinity; c = 0;
        keys.forEach((q, j) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < bd) { bd = d; c = owner[j]; } });
        memo.set(rk, c);
      }
      raw[i] = c;
    }
    const out = new Int8Array(raw), K = palette.length, cnt = new Int32Array(K);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x; if (raw[i] < 0) continue;
      cnt.fill(0); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = raw[i + dy * w + dx]; if (c >= 0) cnt[c]++; }
      let best = raw[i]; for (let c = 0; c < K; c++) if (cnt[c] > cnt[best]) best = c;
      if (cnt[best] >= 5) out[i] = best;
    }
    return out;
  }
  // which triangle each pixel of a W x H picture sees (-1 none) and how near it is (the largest w)
  function photoRaster(solid, cam, fit, W, H) {
    const I = solid.idx, uv = photoUV(solid, cam, fit), U = uv.U, V = uv.V, Z = Float32Array.from(uv.Z), nv = U.length;
    const X = new Float32Array(nv), Y = new Float32Array(nv);
    for (let i = 0; i < nv; i++) { const q = photoXY(U[i], V[i], fit, H); X[i] = q[0]; Y[i] = q[1]; }
    const id = new Int32Array(W * H).fill(-1), depth = new Float32Array(W * H).fill(-Infinity);
    for (let t = 0; t < I.length / 3; t++) {
      const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2];
      const x0 = X[a], y0 = Y[a], x1 = X[b], y1 = Y[b], x2 = X[c], y2 = Y[c];
      const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(area) < 1e-12) continue;
      const minx = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxx = Math.min(W - 1, Math.ceil(Math.max(x0, x1, x2)));
      const miny = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxy = Math.min(H - 1, Math.ceil(Math.max(y0, y1, y2)));
      for (let py = miny; py <= maxy; py++) for (let px = minx; px <= maxx; px++) {
        const sx = px + 0.5, sy = py + 0.5;
        const w0 = ((x1 - sx) * (y2 - sy) - (x2 - sx) * (y1 - sy)) / area, w1 = ((x2 - sx) * (y0 - sy) - (x0 - sx) * (y2 - sy)) / area, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const z = w0 * Z[a] + w1 * Z[b] + w2 * Z[c], k = py * W + px;
        if (z > depth[k]) { depth[k] = z; id[k] = t; }
      }
    }
    return { id, depth, X, Y, Z };
  }
  // once a photo is lined up, the model itself says which pixels are the figure (white clothes on a white
  // background included); erode shrinks it by that many pixels, to sample colours away from the edge
  function photoModelMask(solid, cam, fit, W, H, erode) {
    const R = photoRaster(solid, cam, fit, W, H); let m = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) m[i] = R.id[i] >= 0 ? 1 : 0;
    for (let e = 0; e < (erode || 0); e++) {
      const o = new Uint8Array(m);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (m[i] && (x === 0 || y === 0 || x === W - 1 || y === H - 1 || !m[i - 1] || !m[i + 1] || !m[i - W] || !m[i + W])) o[i] = 0; }
      m = o;
    }
    return m;
  }
  // the pixels to read colours from: inside the lined-up model, except near its edge where the photo
  // shows background there (colour mask says no); returns { cls: { w, h, data } } ready for paintFromPhotos.
  // strict: the mask is to be trusted everywhere (the AI figure finder's, or one fixed by hand): no pixel
  // it calls background is read, so a fit a few pixels off (a photo whose pose differs a little from the
  // model) does not paint the background's colour along the figure's edges (v0.24.1). The colour method's
  // mask can lose white clothes on a white background, so without strict the model's middle always counts.
  function photoView(rgba, W, H, solid, cam, fit, palette, colourMask, strict) {
    const inside = photoModelMask(solid, cam, fit, W, H, 0), core = photoModelMask(solid, cam, fit, W, H, 3), use = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) use[i] = strict && colourMask ? inside[i] && colourMask[i] : core[i] || (inside[i] && (!colourMask || colourMask[i])) ? 1 : 0;
    return { cam, fit, cls: { w: W, h: H, data: photoClasses(rgba, use, W, H, palette) } };
  }
  // ---- light and shade (v0.24.1) ----
  // A photo lit from one side shows one paint as two colours: red in the light, near-black red in the
  // shade (which then takes a filament of its own, or joins a dark green). Once the photo is lined up, the
  // model says which way every pixel faces, so the light can be found from the photo itself and taken
  // out: a key light from a direction plus an even fill, Y = albedo × (amb + (1 − amb) × max(0, n·l)), with
  // the model's own shadow where the light cannot reach. Pixels are grouped by hue (shading changes how
  // bright a paint looks, hardly its hue); within a group the brightness has to follow the light.
  const photoNormalCache = new WeakMap();
  function photoTriNormals(solid) {
    let N = photoNormalCache.get(solid); if (N) return N;
    const I = solid.idx, P = solid.pos, n = I.length / 3; N = new Float32Array(3 * n);
    for (let t = 0; t < n; t++) {
      const a = 3 * I[3 * t], b = 3 * I[3 * t + 1], c = 3 * I[3 * t + 2];
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
      N[3 * t] = x / l; N[3 * t + 1] = y / l; N[3 * t + 2] = z / l;
    }
    photoNormalCache.set(solid, N);
    return N;
  }
  // which triangles a light from direction dir reaches (1) and which lie in the model's own shadow (0):
  // the model drawn as the light sees it; a triangle too small for a pixel counts by its middle
  const photoLitCache = new WeakMap();
  function photoLitBy(solid, dir, res) {
    res = res || 900;
    const key = dir.map(v => (+v).toFixed(4)).join() + "," + res;
    let m = photoLitCache.get(solid); if (!m) { m = new Map(); photoLitCache.set(solid, m); }
    if (m.has(key)) return m.get(key);
    const cam = { yaw: Math.atan2(dir[0], dir[2]) * 180 / Math.PI, pitch: Math.asin(Math.max(-1, Math.min(1, dir[1]))) * 180 / Math.PI };
    const Cm = photoCam(cam), P = solid.pos; let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < P.length; i += 3) {
      const u = P[i] * Cm.r[0] + P[i + 1] * Cm.r[1] + P[i + 2] * Cm.r[2], v = P[i] * Cm.up[0] + P[i + 1] * Cm.up[1] + P[i + 2] * Cm.up[2];
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const a = 0.9 / Math.max(1e-6, u1 - u0, v1 - v0), fit = { a, tx: 0.5 - a * (u0 + u1) / 2, ty: 0.5 + a * (v0 + v1) / 2, rot: 0, mirror: false };
    const R = photoRaster(solid, cam, fit, res, res), I = solid.idx, n = I.length / 3, vis = new Uint8Array(n), tol = 2.5 / (a * res);
    for (let i = 0; i < res * res; i++) if (R.id[i] >= 0) vis[R.id[i]] = 1;
    for (let t = 0; t < n; t++) {
      if (vis[t]) continue;
      const p = I[3 * t], q = I[3 * t + 1], r = I[3 * t + 2], x = Math.floor((R.X[p] + R.X[q] + R.X[r]) / 3), y = Math.floor((R.Y[p] + R.Y[q] + R.Y[r]) / 3);
      if (x < 0 || y < 0 || x >= res || y >= res) { vis[t] = 1; continue; }
      const k = y * res + x; if (R.id[k] < 0 || (R.Z[p] + R.Z[q] + R.Z[r]) / 3 >= R.depth[k] - tol) vis[t] = 1;
    }
    m.set(key, vis); if (m.size > 4) m.delete(m.keys().next().value);
    return vis;
  }
  const PHOTO_LIN = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const v = i / 255; PHOTO_LIN[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  // the light in a lined-up photo: { dir (towards the light, model space), amb (the share of light that
  // reaches everywhere, 0..1), shadows (the model's own shadow counts), fit (how much of the brightness
  // it explains: 0 none, 1 all) }, or null when the photo looks evenly lit (nothing worth taking out).
  // use: the pixels to learn from (the figure, away from its edge)
  function photoLight(rgba, W, H, solid, cam, fit, use) {
    const R = photoRaster(solid, cam, fit, W, H), N = photoTriNormals(solid), id = R.id, lin = PHOTO_LIN;
    let cnt = 0; for (let i = 0; i < W * H; i++) if ((!use || use[i]) && id[i] >= 0) cnt++;
    const step = Math.max(1, Math.floor(cnt / 40000)), HB = 36, NB = HB * 3, S = []; let j = 0;
    for (let p = 0; p < W * H; p++) {
      if ((use && !use[p]) || id[p] < 0 || (j++ % step) !== 0) continue;
      const o = 4 * p; if (rgba[o] > 250 || rgba[o + 1] > 250 || rgba[o + 2] > 250) continue;   // burnt out: a highlight
      const r = lin[rgba[o]], g = lin[rgba[o + 1]], b = lin[rgba[o + 2]], s = r + g + b; if (s < 0.006) continue;
      const cr = r / s, cg = g / s, cb = b / s, sat = Math.max(cr, cg, cb) - Math.min(cr, cg, cb);
      if (sat < 0.12) continue;                      // greys: white and black paint look alike in hue
      const hue = Math.atan2(cg - (cr + cb) / 2, cr - cb), bin = Math.floor((hue + Math.PI) / (2 * Math.PI) * HB) % HB + HB * (sat < 0.3 ? 0 : sat < 0.5 ? 1 : 2);
      const t = id[p]; S.push(N[3 * t], N[3 * t + 1], N[3 * t + 2], Math.log(0.2126 * r + 0.7152 * g + 0.0722 * b + 0.002), bin, t);
    }
    const ns = S.length / 6; if (ns < 300) return null;
    const sum = new Float64Array(NB), num = new Float64Array(NB), res = new Float64Array(ns), sig2 = 0.0625;
    // how badly a light explains the brightness: each pixel's log brightness less the light's, against its
    // hue group's mean, with a robust measure (paint edges inside a group are outliers, not errors)
    const cost = (l, q, vis, st) => {
      st = st || 1; sum.fill(0); num.fill(0);
      for (let k = 0; k < ns; k += st) {
        const o = 6 * k; let d = S[o] * l[0] + S[o + 1] * l[1] + S[o + 2] * l[2]; if (d < 0 || (vis && !vis[S[o + 5]])) d = 0;
        const r = S[o + 3] - Math.log(q + (1 - q) * d); res[k] = r; sum[S[o + 4]] += r; num[S[o + 4]]++;
      }
      let c = 0, m = 0;
      for (let k = 0; k < ns; k += st) { const b = S[6 * k + 4]; if (num[b] < 20) continue; const r = res[k] - sum[b] / num[b], r2 = r * r; c += r2 / (r2 + sig2); m++; }
      return m ? c / m : Infinity;
    };
    const flat = cost([0, 0, 1], 1);
    // every direction on the camera's side (and a little behind), every fill, on a sample; then finely
    const Cm = photoCam(cam), dirs = [];
    for (let i = 0; i < 400; i++) { const y = 1 - 2 * (i + 0.5) / 400, r = Math.sqrt(1 - y * y), a = i * 2.399963; const d = [r * Math.cos(a), y, r * Math.sin(a)]; if (d[0] * Cm.c[0] + d[1] * Cm.c[1] + d[2] * Cm.c[2] > -0.3) dirs.push(d); }
    let l = null, q = 1, bc = Infinity; const st0 = Math.max(1, Math.floor(ns / 6000));
    for (const d of dirs) for (const q0 of [0.02, 0.04, 0.07, 0.1, 0.15, 0.22, 0.3, 0.4, 0.55, 0.7, 0.85]) { const c = cost(d, q0, null, st0); if (c < bc) { bc = c; l = d; q = q0; } }
    bc = cost(l, q);
    const refine = vis => {
      for (const st of [0.12, 0.06, 0.03, 0.015]) for (let it = 0, moved = true; it < 8 && moved; it++) {
        moved = false;
        for (const [dx, dy, dz, dq] of [[st, 0, 0, 1], [-st, 0, 0, 1], [0, st, 0, 1], [0, -st, 0, 1], [0, 0, st, 1], [0, 0, -st, 1], [0, 0, 0, 1 + 2 * st], [0, 0, 0, 1 / (1 + 2 * st)]]) {
          const l2 = [l[0] + dx, l[1] + dy, l[2] + dz], ln = Math.hypot(l2[0], l2[1], l2[2]); for (let k = 0; k < 3; k++) l2[k] /= ln;
          const q2 = Math.max(0.01, Math.min(1, q * dq)), c = cost(l2, q2, vis);
          if (c < bc - 1e-7) { bc = c; l = l2; q = q2; moved = true; }
        }
      }
    };
    refine(null);
    // the model's own shadow (an arm on the body, the figure on its base): kept when it explains more
    const l0 = l, q0 = q, c0 = bc, vis = photoLitBy(solid, l);
    bc = cost(l, q, vis); refine(vis);
    let shadows = true;
    if (!(bc < c0)) { l = l0; q = q0; bc = c0; shadows = false; }
    const explained = flat > 0 ? 1 - bc / flat : 0;
    if (!(explained > 0.1)) return null;             // evenly lit, or a light it cannot make out
    return { dir: l.map(v => +v.toFixed(4)), amb: +q.toFixed(4), shadows, fit: +explained.toFixed(3) };
  }
  // the photo with the light's shading taken out where the model is (and use allows): each pixel as it
  // would look facing the light. At most maxGain times brighter (10; it was 5 until v0.25, which left red
  // in a deep shade dark red, a colour of its own that pushed the hair out of the palette).
  // Pixels too dark to read come back clear (alpha 0): photoPalette and photoClasses skip them.
  function photoUnshade(rgba, W, H, solid, cam, fit, light, use, maxGain) {
    const out = new Uint8ClampedArray(rgba);
    if (!light || !Array.isArray(light.dir)) return out;
    const R = photoRaster(solid, cam, fit, W, H), N = photoTriNormals(solid), l = light.dir, q = Math.max(0.01, Math.min(1, +light.amb || 0));
    const vis = light.shadows ? photoLitBy(solid, l) : null, g = maxGain || 10, lin = PHOTO_LIN;
    const toS = v => { v = v > 1 ? 1 : v; return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); };
    for (let i = 0; i < W * H; i++) {
      const t = R.id[i]; if (t < 0 || (use && !use[i])) continue;
      let d = N[3 * t] * l[0] + N[3 * t + 1] * l[1] + N[3 * t + 2] * l[2]; if (d < 0 || (vis && !vis[t])) d = 0;
      const k = Math.min(g, 1 / (q + (1 - q) * d)), o = 4 * i;
      // black in the shade: its hue is noise, and made brighter it would read as some colour. Left unread
      // (clear), so the model takes the colour of better-lit parts round it there. Only the truly black (under
      // 8): at 24 (v0.24.1) black boots and hair in a half shade went unread and took the socks' red (v0.25)
      if (k > 2 && Math.max(rgba[o], rgba[o + 1], rgba[o + 2]) < 8) { out[o + 3] = 0; continue; }
      out[o] = toS(lin[rgba[o]] * k); out[o + 1] = toS(lin[rgba[o + 1]] * k); out[o + 2] = toS(lin[rgba[o + 2]] * k);
    }
    return out;
  }
  // line a photo's figure up with the model's outline seen by cam: size, place and a slight turn, and
  // mirrored if that fits better (mirror: true, false or "auto"); mask is W x H. opt.extra: how much a
  // part of the mask the model does not cover counts against the fit (1, as much as a part of the model
  // outside the mask; less for a mask that may take in some background, like the AI figure finder's)
  function photoFit(solid, cam, mask, W, H, mirror, angles, quick, opt) {
    if (angles) return photoFitAngles(solid, cam, mask, W, H, mirror, angles, opt);
    const extra = opt && opt.extra != null ? Math.max(0.05, Math.min(1, +opt.extra)) : 1;
    // how close the camera was (opt.k: see photoUV), round the middle of the solid given (the whole model);
    // the fit found keeps it
    const k = opt && opt.k > 0 ? Math.min(PHOTO_K_MAX, +opt.k) : 0, persp = k ? { k, ref: photoRef(solid, cam) } : null;
    const I = solid.idx, { U, V } = photoUV(solid, cam, persp), nv = U.length;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < nv; i++) { u0 = Math.min(u0, U[i]); u1 = Math.max(u1, U[i]); v0 = Math.min(v0, V[i]); v1 = Math.max(v1, V[i]); }
    // the model's outline once, in its own (u, v) space
    const G = 256, cell = Math.max(u1 - u0, v1 - v0) / (G - 2) || 1, gw = Math.ceil((u1 - u0) / cell) + 2, gh = Math.ceil((v1 - v0) / cell) + 2, S = new Uint8Array(gw * gh);
    const gx = u => (u - u0) / cell + 1, gy = v => (v1 - v) / cell + 1;
    for (let t = 0; t < I.length / 3; t++) {
      const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2];
      const xs = [gx(U[a]), gx(U[b]), gx(U[c])], ys = [gy(V[a]), gy(V[b]), gy(V[c])];
      const area = (xs[1] - xs[0]) * (ys[2] - ys[0]) - (xs[2] - xs[0]) * (ys[1] - ys[0]);
      const minx = Math.max(0, Math.floor(Math.min(xs[0], xs[1], xs[2]))), maxx = Math.min(gw - 1, Math.ceil(Math.max(xs[0], xs[1], xs[2])));
      const miny = Math.max(0, Math.floor(Math.min(ys[0], ys[1], ys[2]))), maxy = Math.min(gh - 1, Math.ceil(Math.max(ys[0], ys[1], ys[2])));
      // most triangles of a dense model fall inside one or two cells: mark the cell under their middle
      if (Math.abs(area) < 1e-12 || (maxx - minx <= 1 && maxy - miny <= 1)) {
        S[Math.min(gh - 1, Math.max(0, Math.floor((ys[0] + ys[1] + ys[2]) / 3))) * gw + Math.min(gw - 1, Math.max(0, Math.floor((xs[0] + xs[1] + xs[2]) / 3)))] = 1; continue;
      }
      for (let py = miny; py <= maxy; py++) for (let px = minx; px <= maxx; px++) {
        const sx = px + 0.5, sy = py + 0.5;
        const w0 = ((xs[1] - sx) * (ys[2] - sy) - (xs[2] - sx) * (ys[1] - sy)) / area, w1 = ((xs[2] - sx) * (ys[0] - sy) - (xs[0] - sx) * (ys[2] - sy)) / area;
        if (w0 >= -1e-9 && w1 >= -1e-9 && w0 + w1 <= 1 + 1e-9) S[py * gw + px] = 1;
      }
    }
    // the photo's figure, at most n pixels on its long side
    const atSize = n => {
      const f = Math.max(1, Math.max(W, H) / n), pw = Math.max(1, Math.round(W / f)), ph = Math.max(1, Math.round(H / f)), PM = new Uint8Array(pw * ph);
      let pn = 0, bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        let s = 0, c = 0;
        for (let yy = Math.floor(y * f); yy < Math.min(H, Math.floor((y + 1) * f)); yy++) for (let xx = Math.floor(x * f); xx < Math.min(W, Math.floor((x + 1) * f)); xx++) { s += mask[yy * W + xx]; c++; }
        if (c && s * 2 >= c) { PM[y * pw + x] = 1; pn++; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
      }
      return { f, pw, ph, PM, pn, bx0, bx1, by0, by1 };
    };
    // work in that small picture's pixels, then express in photo heights
    const iou = (g, fit) => {
      const cs = Math.cos(fit.rot), sn = Math.sin(fit.rot), { pw, ph, PM } = g; let inter = 0, model = 0;
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        const dx = (x + 0.5 - fit.tx) / fit.a, dy = -(y + 0.5 - fit.ty) / fit.a;
        let u = dx * cs + dy * sn; const v = -dx * sn + dy * cs; if (fit.mirror) u = -u;
        const ix = Math.floor(gx(u)), iy = Math.floor(gy(v));
        const m = ix >= 0 && iy >= 0 && ix < gw && iy < gh ? S[iy * gw + ix] : 0;
        if (m) { model++; if (PM[y * pw + x]) inter++; }
      }
      return inter / (inter + (model - inter) + extra * (g.pn - inter));
    };
    // step each of size, place and turn while the overlap grows, halving the steps when none does
    const search = (g, fit, steps, minA) => {
      let score = iou(g, fit); const mx = (g.bx0 + g.bx1 + 1) / 2, my = (g.by0 + g.by1 + 1) / 2;
      for (let it = 0; it < 60; it++) {
        let moved = false;
        for (const key of ["tx", "ty", "a", "rot"]) for (const sgn of [1, -1]) {
          const f2 = Object.assign({}, fit);
          if (key === "a") { f2.a = fit.a * (1 + sgn * steps.a); const s = f2.a / fit.a; f2.tx = (fit.tx - mx) * s + mx; f2.ty = (fit.ty - my) * s + my; }
          else if (key === "rot") { f2.rot = Math.max(-0.35, Math.min(0.35, fit.rot + sgn * steps.rot)); }
          else f2[key] = fit[key] + sgn * steps[key];
          const s2 = iou(g, f2); if (s2 > score + 1e-6) { fit = f2; score = s2; moved = true; }
        }
        if (!moved) { for (const k2 in steps) steps[k2] /= 2; if (steps.a < minA) break; }
      }
      return { fit, score };
    };
    // pieces of the photo's figure that the lined-up model does not touch (a logo, an icon, a label beside
    // the figure: the AI figure finder marks those too) are left out, and the fit is searched again, so
    // they neither pull the fit nor blur the overlap the angle and closeness searches compare (v0.24.1)
    const inModel = (fit, x, y) => {
      const dx = (x + 0.5 - fit.tx) / fit.a, dy = -(y + 0.5 - fit.ty) / fit.a, cs = Math.cos(fit.rot), sn = Math.sin(fit.rot);
      let u = dx * cs + dy * sn; const v = -dx * sn + dy * cs; if (fit.mirror) u = -u;
      const ix = Math.floor(gx(u)), iy = Math.floor(gy(v));
      return ix >= 0 && iy >= 0 && ix < gw && iy < gh ? S[iy * gw + ix] : 0;
    };
    const focus = (g, fit) => {
      const { pw, ph, PM } = g, lab = new Int32Array(pw * ph).fill(-1), q = new Int32Array(pw * ph), keep = [];
      for (let s = 0; s < pw * ph; s++) {
        if (!PM[s] || lab[s] >= 0) continue;
        const id = keep.length; let qh = 0, qt = 0, hit = 0; q[qt++] = s; lab[s] = id;
        while (qh < qt) {
          const i = q[qh++], x = i % pw, y = (i - x) / pw; if (inModel(fit, x, y)) hit++;
          for (const j of [x > 0 ? i - 1 : -1, x < pw - 1 ? i + 1 : -1, y > 0 ? i - pw : -1, y < ph - 1 ? i + pw : -1]) if (j >= 0 && PM[j] && lab[j] < 0) { lab[j] = id; q[qt++] = j; }
        }
        keep.push(hit >= qt * 0.2);
      }
      if (keep.every(Boolean)) return null;
      const PM2 = new Uint8Array(pw * ph); let pn = 0, bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
      for (let i = 0; i < pw * ph; i++) if (PM[i] && keep[lab[i]]) { PM2[i] = 1; pn++; const x = i % pw, y = (i - x) / pw; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
      return pn ? Object.assign({}, g, { PM: PM2, pn, bx0, bx1, by0, by1 }) : null;
    };
    const mid = quick === "mid"; if (mid) quick = false;
    let g1 = atSize(quick ? 100 : 200);
    if (!g1.pn) return null;
    let best = { score: -1, fit: null }, g = g1;
    for (const mir of mirror === "auto" ? [false, true] : [!!mirror]) {
      const { bx0, bx1, by0, by1 } = g1, a0 = (by1 - by0 + 1) / (v1 - v0), cu = (u0 + u1) / 2 * (mir ? -1 : 1), cv = (v0 + v1) / 2;
      const fit = { a: a0, tx: (bx0 + bx1 + 1) / 2 - a0 * cu, ty: (by0 + by1 + 1) / 2 + a0 * cv, rot: 0, mirror: mir };
      const r = search(g1, fit, { a: 0.08, tx: (bx1 - bx0 + 1) * 0.04, ty: (by1 - by0 + 1) * 0.04, rot: 0.06 }, quick ? 0.01 : 0.002);
      if (r.score > best.score) best = r;
    }
    // then what lies well away from the lined-up model, even if it touches the figure (a second figure
    // standing behind it: the AI marks both): kept within 6% of the model's height of its outline, then,
    // lined up again, within 3% (v0.25: a grey copy touching the figure's side still pulled the angle 10°)
    const TRIM = [0.06, 0.03];
    let trimRound = 0;
    const trim = (g, fit) => {
      const { pw, ph, PM } = g, R = Math.max(2, Math.round(TRIM[Math.min(trimRound, TRIM.length - 1)] * (v1 - v0) * fit.a)), d = new Int16Array(pw * ph).fill(-1), q = new Int32Array(pw * ph);
      let qh = 0, qt = 0;
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) if (inModel(fit, x, y)) { d[y * pw + x] = 0; q[qt++] = y * pw + x; }
      while (qh < qt) {
        const i = q[qh++], x = i % pw, y = (i - x) / pw; if (d[i] >= R) continue;
        for (const j of [x > 0 ? i - 1 : -1, x < pw - 1 ? i + 1 : -1, y > 0 ? i - pw : -1, y < ph - 1 ? i + pw : -1]) if (j >= 0 && d[j] < 0) { d[j] = d[i] + 1; q[qt++] = j; }
      }
      let cut = 0; for (let i = 0; i < pw * ph; i++) if (PM[i] && d[i] < 0) cut++;
      if (cut < g.pn * 0.03) return null;            // a halo round the figure stays: only a real piece goes
      const PM2 = new Uint8Array(pw * ph); let pn = 0, bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
      for (let i = 0; i < pw * ph; i++) if (PM[i] && d[i] >= 0) { PM2[i] = 1; pn++; const x = i % pw, y = (i - x) / pw; bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y); }
      return pn ? Object.assign({}, g, { PM: PM2, pn, bx0, bx1, by0, by1 }) : null;
    };
    const clean = (g, fit) => { const a = focus(g, fit), b = trim(a || g, fit); return b || a; };
    let g1f = null;
    for (let round = 0; round < TRIM.length; round++) {
      trimRound = round;
      const g1c = clean(g1, best.fit); if (!g1c) break;
      g1 = g = g1f = g1c;
      best = search(g1, Object.assign({}, best.fit), { a: 0.02, tx: (g1.bx1 - g1.bx0 + 1) * 0.01, ty: (g1.by1 - g1.by0 + 1) * 0.01, rot: 0.015 }, quick ? 0.01 : 0.002);
    }
    // then, for a close camera, finely on a picture twice the size (a close-up from above is thrown by a
    // pixel or a degree); the searches over angles and closeness compare at the usual size ("mid") and only
    // refine the best. A photo from far away is lined up as before, unless opt.fine asks for it (the
    // closeness search compares every distance, far away included, at this detail).
    if (!quick && !mid && (persp || (opt && opt.fine))) {
      let g2 = atSize(400);
      if (g2.pn && g2.f < g1.f - 1e-9) {
        const s = g1.f / g2.f, F0 = best.fit;
        if (g1f) g2 = clean(g2, { a: F0.a * s, tx: F0.tx * s, ty: F0.ty * s, rot: F0.rot, mirror: F0.mirror }) || g2;
        best = search(g2, { a: F0.a * s, tx: F0.tx * s, ty: F0.ty * s, rot: F0.rot, mirror: F0.mirror }, { a: 0.004, tx: 1, ty: 1, rot: 0.004 }, 0.0005); g = g2;
      }
    }
    const F = best.fit, out = { a: F.a * g.f / H, tx: F.tx * g.f / H, ty: F.ty * g.f / H, rot: F.rot, mirror: F.mirror };
    if (persp) out.k = k;
    return { fit: out, iou: best.score };
  }
  // how close the camera was, found from the outline: a close camera enlarges the near parts, which a fit
  // from far away cannot match. Tries far away and 0.3, 0.6, 0.9 of the model's height per distance, then
  // finer round the best; a closer camera has to fit clearly better (2 points of overlap per 1 of k), so a
  // photo from far away stays far away. Every distance is compared at full detail (v0.24.1: the coarse
  // comparison took 0.075 for a camera at 0.2). Returns photoFit's result for the best, or null.
  function photoFitCloseness(...a) { return runSteps(photoFitClosenessSteps(...a)); }
  function* photoFitClosenessSteps(solid, cam, mask, W, H, mirror, opt) {
    const at = new Map(), fitAt = k => {
      k = Math.round(Math.max(0, Math.min(PHOTO_K_MAX, k)) * 1000) / 1000;
      if (!at.has(k)) { const r = photoFit(solid, cam, mask, W, H, mirror, null, false, Object.assign({}, opt, { k, fine: true })); at.set(k, r && Object.assign(r, { score: r.iou - 0.02 * k })); }
      return at.get(k);
    };
    let best = null;
    const tryK = k => { const r = fitAt(k); if (r && (!best || r.score > best.score + 1e-9)) best = r; };
    for (const k of [0, 0.3, 0.6, 0.9]) { tryK(k); yield; }
    for (const step of [0.15, 0.075, 0.04]) { const k0 = best ? best.fit.k || 0 : 0; tryK(k0 - step); yield; tryK(k0 + step); yield; }
    return best;
  }
  // a new photo, all at once: the angle it was taken from, searched from far away and from close by, then
  // how close. Most photos and product pictures are taken from close by, from about the figure's chest:
  // the base is seen from above and the head from below, which a camera far away can only half match, and
  // the search from far away took such a photo of a figure on its base for one taken from below (v0.24.1).
  // A closer camera has to fit clearly better, as in photoFitCloseness. Returns { fit, iou, cam } or null.
  function photoFitFull(...a) { return runSteps(photoFitFullSteps(...a)); }
  function* photoFitFullSteps(solid, cam, mask, W, H, mirror, angles, opt) {
    const score = r => r ? r.iou - 0.02 * (r.fit.k || 0) : -Infinity;
    let best = null;
    for (const k of [0, 0.45]) { const r = yield* photoFitAnglesSteps(solid, cam, mask, W, H, mirror, angles, Object.assign({}, opt, { k })); if (score(r) > score(best)) best = r; }
    if (!best) return null;
    const rk = yield* photoFitClosenessSteps(solid, best.cam, mask, W, H, best.fit.mirror, opt);
    return score(rk) >= score(best) - 1e-9 ? Object.assign(rk, { cam: best.cam }) : best;
  }
  // the same, also turning the camera: angles.yaw / angles.pitch are how far to look either side of cam
  // (degrees); a coarse search every 15°, then finer; returns { fit, iou, cam: { yaw, pitch } }
  // a turn away from the side asked for has to fit clearly better (0.1 points of overlap per degree): a
  // figure's outline changes little as it turns, and a noisy outline would otherwise pick a wrong angle
  // (on the test figure a 35° photo gains 15 points, the AI figure finder's outline wandered 1 or 2)
  // The line-up searches are written as steps (generators), one fit each (Session 29): run in one go as before
  // (runSteps: the helper thread, the tests), or with a pause between steps on a page that has no helper thread,
  // so it keeps responding (a website that forbids helper threads froze 5 s on a 370 000-triangle figure).
  function runSteps(g) { let s = g.next(); while (!s.done) s = g.next(); return s.value; }
  function photoFitAngles(...a) { return runSteps(photoFitAnglesSteps(...a)); }
  function* photoFitAnglesSteps(solid, cam, mask, W, H, mirror, angles, opt) {
    const base = typeof cam === "string" ? PHOTO_ANGLES[cam] || [0, 0] : [+cam.yaw || 0, +cam.pitch || 0];
    const ry = Math.max(0, +angles.yaw || 0), rp = Math.max(0, +angles.pitch || 0);
    // quickly at low detail round the model, then up and down at the best two, then finely near the best
    let best = null;
    const prior = (yaw, pitch) => 0.001 * (Math.abs(yaw - base[0]) + Math.abs(pitch - base[1]));
    const quickAt = (yaw, pitch) => { const r = photoFit(solid, { yaw, pitch }, mask, W, H, mirror, null, true, opt); return r ? Object.assign(r, { cam: { yaw, pitch }, score: r.iou - prior(yaw, pitch) }) : null; };
    const ys = [], ps = [];
    for (let d = 0; d <= ry + 1e-9; d += 15) { ys.push(d); if (d) ys.push(-d); }
    for (let d = 10; d <= rp + 1e-9; d += 10) ps.push(d, -d);
    const round = [];
    for (const dy of ys) { const r = quickAt(base[0] + dy, base[1]); if (r) round.push(r); yield; }
    round.sort((a, b) => b.score - a.score);
    const cands = round.slice(0, 2);
    for (const r0 of round.slice(0, 2)) for (const dp of ps) { const r = quickAt(r0.cam.yaw, base[1] + dp); if (r) cands.push(r); yield; }
    cands.sort((a, b) => b.score - a.score);
    if (!cands.length) return null;
    const tryAt = (yaw, pitch) => { const r = photoFit(solid, { yaw, pitch }, mask, W, H, mirror, null, "mid", opt); if (r) { r.score = r.iou - prior(yaw, pitch); if (!best || r.score > best.score) best = Object.assign(r, { cam: { yaw, pitch } }); } };
    tryAt(cands[0].cam.yaw, cands[0].cam.pitch); yield;
    for (const step of [8, 4, 2]) {
      const c = best.cam;
      for (const [a, b] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const yaw = c.yaw + a, pitch = c.pitch + b;
        if (Math.abs(yaw - base[0]) <= ry + 1e-9 && Math.abs(pitch - base[1]) <= rp + 1e-9) { tryAt(yaw, pitch); yield; }
      }
    }
    const fine = opt && opt.k > 0 ? photoFit(solid, best.cam, mask, W, H, mirror, null, false, opt) : null;
    return fine ? Object.assign(fine, { cam: best.cam, score: best.score }) : best;
  }
  // ---- following the model's shape (v0.30) ----
  // Each triangle reading the colour most of its photo pixels vote for gives ragged edges, specks, and sides no
  // photo sees filled from whatever colour is nearest. Instead the colours are chosen for the whole model at
  // once, as the cheapest colouring: going against the photo costs what the photo says (how many pixels
  // disagree), and an edge between two colours costs its length, less where the model folds (a hem, a seam,
  // the line between a boot and a sock), so edges settle into the model's own folds and specks go. Solved
  // with graph cuts (alpha-expansion over Boykov–Kolmogorov max-flow).

  // max-flow, min-cut (Boykov–Kolmogorov). Node i's arcs are first[i] .. first[i+1]-1: head[a] is where arc a
  // goes (-1: none), rev[a] its reverse arc, cap[a] what it can still carry. tr[i] links node i to the source
  // (> 0) or the sink (< 0). cap and tr are used up. Returns 1 for every node on the sink's side of the cut.
  function graphCut(n, first, head, rev, cap, tr) {
    const NONE = -1, TERM = -2, ORPH = -3;
    const parent = new Int32Array(n).fill(NONE), sink = new Uint8Array(n), ts = new Int32Array(n), dist = new Int32Array(n);
    const q = new Int32Array(n + 1), inq = new Uint8Array(n); let qh = 0, qt = 0, qn = 0;
    const push = i => { if (inq[i]) return; inq[i] = 1; q[qt] = i; qt = qt === n ? 0 : qt + 1; qn++; };
    let orph = new Int32Array(1024), on = 0;
    const orphan = i => { if (on === orph.length) { const o = new Int32Array(on * 2); o.set(orph); orph = o; } orph[on++] = i; parent[i] = ORPH; };
    for (let i = 0; i < n; i++) if (tr[i] !== 0) { sink[i] = tr[i] < 0 ? 1 : 0; parent[i] = TERM; dist[i] = 1; push(i); }
    let time = 0, cur = -1;
    for (;;) {
      // grow the two search trees from an active node until they touch
      let i = cur >= 0 && parent[cur] !== NONE ? cur : -1;
      while (i < 0 && qn) { const j = q[qh]; qh = qh === n ? 0 : qh + 1; qn--; inq[j] = 0; if (parent[j] !== NONE) i = j; }
      if (i < 0) break;
      cur = -1;
      let mid = -1;
      for (let a = first[i], e = first[i + 1]; a < e; a++) {
        const j = head[a]; if (j < 0 || !(sink[i] ? cap[rev[a]] > 0 : cap[a] > 0)) continue;
        if (parent[j] === NONE) { sink[j] = sink[i]; parent[j] = rev[a]; ts[j] = ts[i]; dist[j] = dist[i] + 1; push(j); }
        else if (sink[j] !== sink[i]) { mid = sink[i] ? rev[a] : a; break; }
        else if (ts[j] <= ts[i] && dist[j] > dist[i]) { parent[j] = rev[a]; ts[j] = ts[i]; dist[j] = dist[i] + 1; }
      }
      time++;
      if (mid < 0) continue;
      cur = i;
      // push what the path can carry from the source to the sink; arcs it fills leave orphans
      const tail = head[rev[mid]], hd = head[mid];
      let b = cap[mid];
      for (let j = tail; ; ) { const a = parent[j]; if (a === TERM) { if (tr[j] < b) b = tr[j]; break; } if (cap[rev[a]] < b) b = cap[rev[a]]; j = head[a]; }
      for (let j = hd; ; ) { const a = parent[j]; if (a === TERM) { if (-tr[j] < b) b = -tr[j]; break; } if (cap[a] < b) b = cap[a]; j = head[a]; }
      cap[rev[mid]] += b; cap[mid] -= b;
      for (let j = tail; ; ) { const a = parent[j]; if (a === TERM) { tr[j] -= b; if (!tr[j]) orphan(j); break; } cap[a] += b; cap[rev[a]] -= b; const k = head[a]; if (!cap[rev[a]]) orphan(j); j = k; }
      for (let j = hd; ; ) { const a = parent[j]; if (a === TERM) { tr[j] += b; if (!tr[j]) orphan(j); break; } cap[rev[a]] += b; cap[a] -= b; const k = head[a]; if (!cap[a]) orphan(j); j = k; }
      // each orphan finds a new parent in its own tree that still reaches the terminal, or leaves the tree
      time++;
      while (on) {
        const o = orph[--on], s = sink[o];
        let best = -1, dmin = 1e9;
        for (let a0 = first[o], e = first[o + 1]; a0 < e; a0++) {
          const j0 = head[a0]; if (j0 < 0 || sink[j0] !== s || parent[j0] === NONE || !(s ? cap[a0] > 0 : cap[rev[a0]] > 0)) continue;
          let j = j0, d = 0;
          for (;;) {
            if (ts[j] === time) { d += dist[j]; break; }
            const a = parent[j]; d++;
            if (a === TERM) { ts[j] = time; dist[j] = 1; break; }
            if (a === ORPH || a === NONE) { d = 1e9; break; }
            j = head[a];
          }
          if (d < 1e9) {
            if (d < dmin) { best = a0; dmin = d; }
            for (let k = j0; ts[k] !== time; k = head[parent[k]]) { ts[k] = time; dist[k] = d--; }
          }
        }
        if (best >= 0) { parent[o] = best; ts[o] = time; dist[o] = dmin + 1; continue; }
        parent[o] = NONE;
        for (let a0 = first[o], e = first[o + 1]; a0 < e; a0++) {
          const j = head[a0]; if (j < 0 || sink[j] !== s) continue;
          const a = parent[j]; if (a === NONE) continue;
          if (s ? cap[a0] > 0 : cap[rev[a0]] > 0) push(j);
          if (a !== TERM && a !== ORPH && head[a] === o) orphan(j);
        }
      }
    }
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) out[i] = parent[i] !== NONE && sink[i] ? 1 : 0;
    return out;
  }
  // a mesh's triangles as a graph for graphCut: three arcs each, to the neighbours both sides know of
  const meshGraphCache = new WeakMap();
  function meshGraph(topo) {
    let G = meshGraphCache.get(topo); if (G) return G;
    const n = topo.n, nbr = topo.nbr, rev = new Int32Array(3 * n).fill(-1), first = new Int32Array(n + 1), head = Int32Array.from(nbr);
    for (let t = 0; t <= n; t++) first[t] = 3 * t;
    for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) {
      const u = nbr[3 * t + e]; if (u < 0) continue;
      for (let f = 0; f < 3; f++) if (nbr[3 * u + f] === t) { rev[3 * t + e] = 3 * u + f; break; }
    }
    for (let a = 0; a < 3 * n; a++) if (rev[a] < 0) head[a] = -1;
    G = { n, first, head, rev }; meshGraphCache.set(topo, G);
    return G;
  }
  // the cheapest colouring, from lab (changed): D[t*K + c] what colour c costs node t, W[a] what an edge
  // between two colours costs across arc a (the same both ways). Each move lets any set of nodes take one
  // colour (alpha-expansion); cycles of K moves until nothing gets cheaper. opt.band: only nodes within that many
  // steps of an edge between colours (or that would rather have the colour) may move: much quicker, for
  // tidying an answer that is nearly right. Returns the cost.
  function cheapestLabels(G, D, W, K, lab, cycles, opt) {
    opt = opt || {};
    const { n, first, head, rev } = G, cap = new Float64Array(first[n]), tr = new Float64Array(n);
    const cost = () => { let e = 0; for (let t = 0; t < n; t++) { e += D[t * K + lab[t]]; for (let a = first[t]; a < first[t + 1]; a++) { const u = head[a]; if (u > t && lab[u] !== lab[t]) e += W[a]; } } return e; };
    let E = cost();
    const free = new Uint8Array(n), ring = new Uint8Array(n), q = new Int32Array(n), old = new Int16Array(n);
    for (let cyc = 0; cyc < (cycles || 2); cyc++) {
      let better = false;
      if (opt.band) {
        ring.fill(0); let qt = 0;
        for (let t = 0; t < n; t++) for (let a = first[t]; a < first[t + 1]; a++) { const u = head[a]; if (u >= 0 && lab[u] !== lab[t]) { ring[t] = 1; q[qt++] = t; break; } }
        for (let qh = 0; qh < qt; qh++) { const t = q[qh]; if (ring[t] > opt.band) continue; for (let a = first[t]; a < first[t + 1]; a++) { const u = head[a]; if (u >= 0 && !ring[u]) { ring[u] = ring[t] + 1; q[qt++] = u; } } }
      }
      for (let al = 0; al < K; al++) {
        for (let t = 0; t < n; t++) free[t] = !opt.band || ring[t] || D[t * K + al] < D[t * K + lab[t]] ? 1 : 0;
        // each free node keeps its colour (source side) or takes al (sink side); the edge costs as below
        cap.fill(0); tr.fill(0);
        for (let t = 0; t < n; t++) {
          if (!free[t]) continue;
          const lt = lab[t]; let v = D[t * K + al] - D[t * K + lt];
          for (let a = first[t]; a < first[t + 1]; a++) {
            const u = head[a]; if (u < 0) continue;
            const w = W[a]; if (!w) continue;
            const lu = lab[u];
            if (!free[u]) { v += (al !== lu ? w : 0) - (lt !== lu ? w : 0); continue; }
            if (u < t) continue;
            const A = lt !== lu ? w : 0, B = lt !== al ? w : 0, C = al !== lu ? w : 0;
            v += C - A; tr[u] -= C; cap[a] = B + C - A;
          }
          tr[t] += v;
        }
        const s = graphCut(n, first, head, rev, cap, tr);
        old.set(lab);
        for (let t = 0; t < n; t++) if (s[t] && free[t]) lab[t] = al;
        const E2 = cost();
        if (E2 < E) { E = E2; better = true; } else if (E2 > E) lab.set(old);
      }
      if (!better) break;
    }
    return E;
  }
  // neighbouring triangles grouped into patches, at most maxN triangles and maxA in area each, never across a
  // fold sharper than creaseCos (between neighbours) nor bending more than spanCos from where the patch began
  function meshPatches(topo, maxN, maxA, creaseCos, spanCos) {
    const n = topo.n, pid = new Int32Array(n).fill(-1), q = new Int32Array(n), N = topo.nrm;
    let np = 0;
    for (let s = 0; s < n; s++) {
      if (pid[s] >= 0) continue;
      pid[s] = np; let qh = 0, qt = 0, cnt = 1, ar = topo.area[s]; q[qt++] = s;
      while (qh < qt && cnt < maxN && ar < maxA) {
        const t = q[qh++];
        for (let e = 0; e < 3 && cnt < maxN && ar < maxA; e++) {
          const u = topo.nbr[3 * t + e]; if (u < 0 || pid[u] >= 0) continue;
          if (N[3 * t] * N[3 * u] + N[3 * t + 1] * N[3 * u + 1] + N[3 * t + 2] * N[3 * u + 2] < creaseCos) continue;
          if (N[3 * s] * N[3 * u] + N[3 * s + 1] * N[3 * u + 1] + N[3 * s + 2] * N[3 * u + 2] < spanCos) continue;
          pid[u] = np; q[qt++] = u; cnt++; ar += topo.area[u];
        }
      }
      np++;
    }
    return { pid, np };
  }
  // the patches as a graph: an arc between two patches that share edges, costing what those edges cost
  function patchGraph(G, W, pid, np) {
    const m = new Map();
    for (let t = 0; t < G.n; t++) for (let a = G.first[t]; a < G.first[t + 1]; a++) {
      const u = G.head[a]; if (u < 0) continue;
      const p = pid[t], r = pid[u]; if (p >= r) continue;
      const k = p * np + r; m.set(k, (m.get(k) || 0) + W[a]);
    }
    const first = new Int32Array(np + 1);
    for (const k of m.keys()) { const p = Math.floor(k / np); first[p + 1]++; first[k - p * np + 1]++; }
    for (let i = 0; i < np; i++) first[i + 1] += first[i];
    const fill = Int32Array.from(first), na = first[np], head = new Int32Array(na), rev = new Int32Array(na), PW = new Float64Array(na);
    for (const [k, w] of m) {
      const p = Math.floor(k / np), r = k - p * np, a = fill[p]++, b = fill[r]++;
      head[a] = r; head[b] = p; rev[a] = b; rev[b] = a; PW[a] = w; PW[b] = w;
    }
    return { G: { n: np, first, head, rev }, W: PW };
  }
  // for every triangle, the two nearest colours over the surface from where lab has one (start: how far away
  // each of those begins; a step over a fold sharper than 50° counts 4 times). A queue of buckets a quarter of a
  // typical step wide: close enough for a pull towards a colour, and quick on a big model.
  function nearestTwo(topo, lab, start) {
    const n = topo.n, d1 = new Float64Array(n).fill(Infinity), d2 = new Float64Array(n).fill(Infinity), l1 = new Int8Array(n).fill(-1), l2 = new Int8Array(n).fill(-1);
    const cen = topo.cen, nrm = topo.nrm, crease = Math.cos(50 * Math.PI / 180), step = new Float32Array(3 * n);
    let sum = 0, cnt = 0;
    for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) {
      const u = topo.nbr[3 * t + e]; if (u < 0) continue;
      const x = cen[3 * u] - cen[3 * t], y = cen[3 * u + 1] - cen[3 * t + 1], z = cen[3 * u + 2] - cen[3 * t + 2], L = Math.sqrt(x * x + y * y + z * z);
      step[3 * t + e] = L * (nrm[3 * u] * nrm[3 * t] + nrm[3 * u + 1] * nrm[3 * t + 1] + nrm[3 * u + 2] * nrm[3 * t + 2] < crease ? 4 : 1); sum += L; cnt++;
    }
    const bw = Math.max(1e-6, 0.25 * sum / Math.max(1, cnt));
    let cap = 4 * n + 16, eN = new Int32Array(cap), eL = new Int8Array(cap), eD = new Float64Array(cap), eX = new Int32Array(cap), ne = 0, bh = new Int32Array(1024).fill(-1);
    const add = (d, t, l) => {
      const b = Math.floor(d / bw);
      if (b >= bh.length) { let m = bh.length; while (m <= b) m *= 2; const h = new Int32Array(m).fill(-1); h.set(bh); bh = h; }
      if (ne === cap) { cap *= 2; const a = new Int32Array(cap); a.set(eN); eN = a; const c = new Int8Array(cap); c.set(eL); eL = c; const f = new Float64Array(cap); f.set(eD); eD = f; const x = new Int32Array(cap); x.set(eX); eX = x; }
      eN[ne] = t; eL[ne] = l; eD[ne] = d; eX[ne] = bh[b]; bh[b] = ne++;
    };
    for (let t = 0; t < n; t++) if (lab[t] >= 0) { d1[t] = start[t]; l1[t] = lab[t]; add(start[t], t, lab[t]); }
    for (let b = 0; b < bh.length; b++) while (bh[b] >= 0) {
      const k = bh[b]; bh[b] = eX[k];
      const t = eN[k], l = eL[k], d = eD[k];
      if (!((l === l1[t] && d === d1[t]) || (l === l2[t] && d === d2[t]))) continue;
      for (let e = 0; e < 3; e++) {
        const u = topo.nbr[3 * t + e]; if (u < 0) continue;
        const nd = d + step[3 * t + e];
        if (l === l1[u]) { if (nd < d1[u]) { d1[u] = nd; add(nd, u, l); } }
        else if (nd < d1[u]) { d2[u] = d1[u]; l2[u] = l1[u]; d1[u] = nd; l1[u] = l; add(nd, u, l); }
        else if (nd < d2[u]) { d2[u] = nd; l2[u] = l; add(nd, u, l); }
      }
    }
    return { d1, d2, l1, l2 };
  }

  // ---- bending a photo onto the model (v0.30) ----
  // A photo whose figure stands a little differently from the model (legs a little wider, arms a little lower,
  // as in an artist's render) never quite lines up, and the model's shins then read the background or the
  // boots. Once lined up, the photo is bent onto the model: every pixel of the model is moved, smoothly, to
  // where the photo's figure is, by at most 3% of the photo's height, matching the two outlines' distance maps
  // (demons registration, coarse to fine; another figure further away in the photo does not pull). fig: the
  // photo's figure, W x H. Worked out at about 400 pixels: { w, h, dx, dy } (shifts in those pixels), with how
  // much of the outlines overlap before and after; null when there is nothing to bend.
  function photoBend(solid, cam, fit, fig, W, H, opt) {
    opt = opt || {};
    const s = Math.min(1, (opt.res || 400) / Math.max(W, H)), w = Math.max(8, Math.round(W * s)), h = Math.max(8, Math.round(H * s)), n = w * h;
    const model = photoModelMask(solid, cam, fit, w, h, 0), F = new Uint8Array(n), cnt = new Float32Array(n), tot = new Float32Array(n);
    for (let y = 0; y < H; y++) { const yy = Math.min(h - 1, Math.floor(y * h / H)); for (let x = 0; x < W; x++) { const k = yy * w + Math.min(w - 1, Math.floor(x * w / W)); tot[k]++; if (fig[y * W + x]) cnt[k]++; } }
    let inM = 0, inF = 0;
    for (let i = 0; i < n; i++) { F[i] = cnt[i] * 2 >= tot[i] && tot[i] > 0 ? 1 : 0; inM += model[i]; inF += F[i]; }
    if (inM < 50 || inF < 50) return null;
    const D = Math.max(3, Math.round(h * (opt.reach || 0.03)));
    // signed distance from an outline (chamfer 3-4, pixels), + inside, − outside, no further than L
    const sdf = (m, L) => {
      const din = new Float32Array(n), dout = new Float32Array(n);
      for (let i = 0; i < n; i++) { din[i] = m[i] ? 1e9 : 0; dout[i] = m[i] ? 0 : 1e9; }
      for (const d of [din, dout]) {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; let v = d[i]; if (!v) continue;
          if (x > 0) v = Math.min(v, d[i - 1] + 3); if (y > 0) { v = Math.min(v, d[i - w] + 3); if (x > 0) v = Math.min(v, d[i - w - 1] + 4); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4); } d[i] = v; }
        for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; let v = d[i]; if (!v) continue;
          if (x < w - 1) v = Math.min(v, d[i + 1] + 3); if (y < h - 1) { v = Math.min(v, d[i + w] + 3); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4); if (x > 0) v = Math.min(v, d[i + w - 1] + 4); } d[i] = v; }
      }
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) out[i] = Math.max(-L, Math.min(L, m[i] ? din[i] / 3 - 0.5 : 0.5 - dout[i] / 3));
      return out;
    };
    const far = sdf(model, 4 * D);
    for (let i = 0; i < n; i++) if (far[i] <= -2 * D) F[i] = 0;          // only the figure near the model
    const overlap = (dx, dy) => {
      let a = 0, b = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, xx = Math.round(x + (dx ? dx[i] : 0)), yy = Math.round(y + (dy ? dy[i] : 0)), f = xx >= 0 && yy >= 0 && xx < w && yy < h ? F[yy * w + xx] : 0;
        if (model[i] && f) a++; if (model[i] || f) b++;
      }
      return b ? a / b : 0;
    };
    // coarse to fine: the distance maps halved twice
    const levels = [{ M: sdf(model, D), F: sdf(F, D), w, h }];
    for (let k = 1; k < 3; k++) {
      const p = levels[k - 1], w2 = Math.ceil(p.w / 2), h2 = Math.ceil(p.h / 2), M2 = new Float32Array(w2 * h2), F2 = new Float32Array(w2 * h2);
      for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
        let sm = 0, sf = 0, c = 0;
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const xx = 2 * x + dx, yy = 2 * y + dy; if (xx < p.w && yy < p.h) { sm += p.M[yy * p.w + xx]; sf += p.F[yy * p.w + xx]; c++; } }
        M2[y * w2 + x] = sm / c / 2; F2[y * w2 + x] = sf / c / 2;
      }
      levels.push({ M: M2, F: F2, w: w2, h: h2 });
    }
    // a box blur run twice, close to a Gaussian: keeps the bend smooth
    const blur = (u, lw, lh, r, tmp) => {
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < lh; y++) { let sm = 0, c = 0; const row = y * lw;
          for (let x = -r; x < lw; x++) { if (x + r < lw) { sm += u[row + x + r]; c++; } if (x - r - 1 >= 0) { sm -= u[row + x - r - 1]; c--; } if (x >= 0) tmp[row + x] = sm / c; } }
        for (let x = 0; x < lw; x++) { let sm = 0, c = 0;
          for (let y = -r; y < lh; y++) { if (y + r < lh) { sm += tmp[(y + r) * lw + x]; c++; } if (y - r - 1 >= 0) { sm -= tmp[(y - r - 1) * lw + x]; c--; } if (y >= 0) u[y * lw + x] = sm / c; } }
      }
    };
    let ux = null, uy = null;
    const iters = [10, 30, 40];
    for (let k = levels.length - 1; k >= 0; k--) {
      const { M, F: Fk, w: lw, h: lh } = levels[k], lim = D / 2 ** k, tmp = new Float32Array(lw * lh);
      if (!ux) { ux = new Float32Array(lw * lh); uy = new Float32Array(lw * lh); }
      else {
        const p = levels[k + 1], nx = new Float32Array(lw * lh), ny = new Float32Array(lw * lh);
        for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const j = Math.min(p.h - 1, y >> 1) * p.w + Math.min(p.w - 1, x >> 1); nx[y * lw + x] = 2 * ux[j]; ny[y * lw + x] = 2 * uy[j]; }
        ux = nx; uy = ny;
      }
      for (let it = 0; it < iters[k]; it++) {
        for (let y = 1; y < lh - 1; y++) for (let x = 1; x < lw - 1; x++) {
          const i = y * lw + x, px = x + ux[i], py = y + uy[i];
          if (px < 1 || py < 1 || px >= lw - 2 || py >= lh - 2) continue;
          const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0, j = y0 * lw + x0;
          const f = (Fk[j] * (1 - fx) + Fk[j + 1] * fx) * (1 - fy) + (Fk[j + lw] * (1 - fx) + Fk[j + lw + 1] * fx) * fy;
          const gx = ((Fk[j + 1] - Fk[j - 1]) * (1 - fy) + (Fk[j + lw + 1] - Fk[j + lw - 1]) * fy) / 2, gy = ((Fk[j + lw] - Fk[j - lw]) * (1 - fx) + (Fk[j + lw + 1] - Fk[j - lw + 1]) * fx) / 2;
          const diff = M[i] - f, den = gx * gx + gy * gy + diff * diff;
          if (den < 1e-6) continue;
          ux[i] += diff * gx / den; uy[i] += diff * gy / den;
          const m = Math.hypot(ux[i], uy[i]); if (m > lim) { ux[i] *= lim / m; uy[i] *= lim / m; }
        }
        blur(ux, lw, lh, 2, tmp); blur(uy, lw, lh, 2, tmp);
      }
    }
    return { w, h, dx: ux, dy: uy, before: +overlap(null, null).toFixed(4), after: +overlap(ux, uy).toFixed(4) };
  }
  // a photo (W x H, any size) and its figure bent as photoBend says: each pixel shows the photo where the bend
  // moves it to (the nearest pixel); returns { rgba, fig } (either may be null, for a mask alone)
  function photoBendApply(rgba, fig, W, H, b) {
    const out = rgba ? new Uint8ClampedArray(rgba) : null, f2 = fig ? new Uint8Array(fig) : null;
    if (!b) return { rgba: out, fig: f2 };
    const sx = b.w / W, sy = b.h / H;
    for (let y = 0; y < H; y++) {
      const fy0 = Math.min(b.h - 1, Math.max(0, (y + 0.5) * sy - 0.5)), y0 = Math.floor(fy0), y1 = Math.min(b.h - 1, y0 + 1), fy = fy0 - y0;
      for (let x = 0; x < W; x++) {
        const fx0 = Math.min(b.w - 1, Math.max(0, (x + 0.5) * sx - 0.5)), x0 = Math.floor(fx0), x1 = Math.min(b.w - 1, x0 + 1), fx = fx0 - x0;
        const a = y0 * b.w + x0, c = y0 * b.w + x1, d = y1 * b.w + x0, e = y1 * b.w + x1;
        const dx = ((b.dx[a] * (1 - fx) + b.dx[c] * fx) * (1 - fy) + (b.dx[d] * (1 - fx) + b.dx[e] * fx) * fy) / sx;
        const dy = ((b.dy[a] * (1 - fx) + b.dy[c] * fx) * (1 - fy) + (b.dy[d] * (1 - fx) + b.dy[e] * fx) * fy) / sy;
        if (!dx && !dy) continue;
        const i = y * W + x, xx = Math.round(x + dx), yy = Math.round(y + dy);
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) { if (f2) f2[i] = 0; continue; }
        const j = yy * W + xx;
        if (out) { out[4 * i] = rgba[4 * j]; out[4 * i + 1] = rgba[4 * j + 1]; out[4 * i + 2] = rgba[4 * j + 2]; out[4 * i + 3] = rgba[4 * j + 3]; }
        if (f2) f2[i] = fig[j];
      }
    }
    return { rgba: out, fig: f2 };
  }
  // colour the model from one or more lined-up photos: views [{ cam, fit, cls:{ w, h, data } }], every
  // class c goes to slots[c]; o.fill paints what no photo sees too, o.speck (mm²) joins smaller patches to
  // their neighbour. o.shape (v0.30, on unless false): the colours follow the model's shape (shapeLabels);
  // false: each triangle takes its photo pixels' colour, with o.smooth's two tidying passes, and what no photo
  // sees the nearest colour (not across creases sharper than 50° if it can help it)
  function paintFromPhotos(solid, topo, paint, views, o) {
    o = o || {};
    const n = topo.n, K = Math.max(1, (o.slots || []).length), votes = new Float32Array(n * K), facing = new Float32Array(n), cams = [];
    // seen: a photo shows it at least this squarely (the weight below, 0..1), or a little less squarely
    // through pixels well inside the outline
    const minFacing = o.minFacing ?? 0.2, minInner = Math.min(minFacing, o.minInner ?? 0.05);
    for (const vw of views) {
      const C = photoCam(vw.cam), W = vw.cls.w, H = vw.cls.h, cls = vw.cls.data;
      const R = photoRaster(solid, vw.cam, vw.fit, W, H), wt = new Float32Array(n), hit = new Uint8Array(n);
      // a face seen almost edge-on counts little: its pixels are few and the outline's are half background.
      // A close camera sees each face along its own line (v0.24.1: the top of a base below a close camera is
      // seen from above, though a camera far away at that height would see it edge-on)
      const k = vw.fit && vw.fit.k > 0 ? Math.min(PHOTO_K_MAX, +vw.fit.k) : 0;
      let eye = null;
      if (k) { const ref = Array.isArray(vw.fit.ref) && vw.fit.ref.length === 4 ? vw.fit.ref : photoRef(solid, vw.cam), d = ref[2] + ref[3] / k; eye = [0, 1, 2].map(a => ref[0] * C.r[a] + ref[1] * C.up[a] + d * C.c[a]); }
      cams.push({ C, eye, ppm: vw.fit.a * H });
      for (let t = 0; t < n; t++) {
        let f;
        if (eye) { const x = eye[0] - topo.cen[3 * t], y = eye[1] - topo.cen[3 * t + 1], z = eye[2] - topo.cen[3 * t + 2], l = Math.hypot(x, y, z) || 1; f = (topo.nrm[3 * t] * x + topo.nrm[3 * t + 1] * y + topo.nrm[3 * t + 2] * z) / l; }
        else f = topo.nrm[3 * t] * C.c[0] + topo.nrm[3 * t + 1] * C.c[1] + topo.nrm[3 * t + 2] * C.c[2];
        wt[t] = f > 0.15 ? (f - 0.1) / 0.9 : 0;
      }
      // a face seen at a low angle counts as seen only through pixels well inside the model's outline (the
      // top of a base seen from a little above: v0.24.1), never through the outline itself
      // (inside: the model on all four sides two pixels away, at about the same depth: not at the outline,
      // and not beside an arm or leg in front of the body, where a fit a pixel off reads the wrong part)
      const e = 2, dz = 2 * e / Math.max(1e-9, vw.fit.a * H) / 0.15;
      const inner = i => {
        const x = i % W; if (x < e || x >= W - e || i < e * W || i >= (H - e) * W) return false;
        const z = R.depth[i]; for (const j of [i - e, i + e, i - e * W, i + e * W]) if (R.id[j] < 0 || Math.abs(R.depth[j] - z) > dz) return false;
        return true;
      };
      for (let i = 0; i < W * H; i++) {
        const t = R.id[i], c = cls[i]; if (!(t >= 0 && c >= 0 && c < K && wt[t] > 0)) continue;
        votes[t * K + c] += wt[t]; hit[t] = 1;
        const f = wt[t] >= minFacing || inner(i) ? wt[t] : 0;
        if (f > facing[t]) facing[t] = f;
      }
      // triangles smaller than a pixel: their middle, if nothing nearer covers it
      const I = solid.idx, tol = Math.max(0.3, 2 / (vw.fit.a * H));
      for (let t = 0; t < n; t++) {
        if (hit[t] || !wt[t]) continue;
        const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2];
        const x = Math.floor((R.X[a] + R.X[b] + R.X[c]) / 3), y = Math.floor((R.Y[a] + R.Y[b] + R.Y[c]) / 3);
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k = y * W + x, z = (R.Z[a] + R.Z[b] + R.Z[c]) / 3;
        if (R.id[k] >= 0 && z >= R.depth[k] - tol && cls[k] >= 0 && cls[k] < K) { votes[t * K + cls[k]] += wt[t] * 0.5; const f = wt[t] >= minFacing || inner(k) ? wt[t] : 0; if (f > facing[t]) facing[t] = f; }
      }
    }
    // seen: some photo shows it, not too far edge-on (however small it is); the rest is left to the fill
    const lab = new Int16Array(n).fill(-1);
    for (let t = 0; t < n; t++) { if (facing[t] < minInner) continue; let bc = -1, bv = 0; for (let c = 0; c < K; c++) { const v = votes[t * K + c]; if (v > bv) { bv = v; bc = c; } } lab[t] = bc; }
    const seen = lab.reduce((s, c) => s + (c >= 0 ? 1 : 0), 0);
    // a colour seen squarely spreads before one only glimpsed at a low angle along the outline (where a fit a
    // little off reads the background or a neighbouring part): v0.24.1
    const B = solidBounds(solid), diag = Math.hypot(B.mx[0] - B.mn[0], B.mx[1] - B.mn[1], B.mx[2] - B.mn[2]), far = 0.04 * diag;
    const start = t => o.fillTrust === false ? 0 : far * Math.max(0, 1 - facing[t] / 0.5);
    if (o.shape !== false && seen) {
      if (views.length && K > 1) shapeLabels(solid, topo, votes, lab, start, cams, K, diag, o);
      else { const N2 = nearestTwo(topo, lab, Float64Array.from(lab, (c, t) => c >= 0 ? start(t) : 0)); for (let t = 0; t < n; t++) if (lab[t] < 0) lab[t] = N2.l1[t]; }
      if (o.fill === false) for (let t = 0; t < n; t++) if (facing[t] < minInner) lab[t] = -1;
    } else {
      // one smoothing pass: a triangle whose three neighbours agree on another colour takes it
      if (o.smooth !== false) for (let pass = 0; pass < 2; pass++) {
        const next = new Int16Array(lab);
        for (let t = 0; t < n; t++) {
          const a = topo.nbr[3 * t], b = topo.nbr[3 * t + 1], c = topo.nbr[3 * t + 2];
          if (a < 0 || b < 0 || c < 0) continue;
          const la = lab[a], lb = lab[b], lc = lab[c];
          if (la >= 0 && la === lb && lb === lc && la !== lab[t]) next[t] = la;
          else if (lab[t] >= 0 && la >= 0 && la === lb && la !== lab[t] && lc !== lab[t]) next[t] = la;
        }
        lab.set(next);
      }
      // what no photo sees: the nearest seen colour over the surface
      if (o.fill !== false && seen < n) {
        const dist = new Float64Array(n).fill(Infinity), heap = [];
        const push = (d, t) => { heap.push([d, t]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
        for (let t = 0; t < n; t++) if (lab[t] >= 0) { const d0 = start(t); dist[t] = d0; push(d0, t); }
        const cen = topo.cen, nrm = topo.nrm, crease = Math.cos(50 * Math.PI / 180);
        while (heap.length) {
          const [d, t] = pop(); if (d > dist[t]) continue;
          for (let e = 0; e < 3; e++) {
            const u = topo.nbr[3 * t + e]; if (u < 0) continue;
            const step = Math.hypot(cen[3 * u] - cen[3 * t], cen[3 * u + 1] - cen[3 * t + 1], cen[3 * u + 2] - cen[3 * t + 2]);
            const dot = nrm[3 * u] * nrm[3 * t] + nrm[3 * u + 1] * nrm[3 * t + 1] + nrm[3 * u + 2] * nrm[3 * t + 2];
            const nd = d + step * (dot < crease ? 4 : 1);
            if (nd < dist[u]) { dist[u] = nd; lab[u] = lab[t]; push(nd, u); }
          }
        }
      }
    }
    // specks: patches of one colour smaller than o.speck mm² join the neighbour they share most edges with
    const minArea = Math.max(0, +o.speck || 0);
    if (minArea > 0) for (let pass = 0; pass < 3; pass++) {
      const comp = new Int32Array(n).fill(-1), q = new Int32Array(n); let changed = 0, nc = 0;
      for (let s = 0; s < n; s++) {
        if (comp[s] >= 0 || lab[s] < 0) continue;
        let qh = 0, qt = 0, ar = 0; q[qt++] = s; comp[s] = nc;
        while (qh < qt) { const t = q[qh++]; ar += topo.area[t]; for (let e = 0; e < 3; e++) { const u = topo.nbr[3 * t + e]; if (u >= 0 && comp[u] < 0 && lab[u] === lab[s]) { comp[u] = nc; q[qt++] = u; } } }
        if (ar < minArea) {
          const around = new Map();
          for (let i = 0; i < qt; i++) { const t = q[i]; for (let e = 0; e < 3; e++) { const u = topo.nbr[3 * t + e]; if (u >= 0 && lab[u] >= 0 && lab[u] !== lab[s]) around.set(lab[u], (around.get(lab[u]) || 0) + 1); } }
          let to = -1, most = 0; for (const [c, m] of around) if (m > most) { most = m; to = c; }
          if (to >= 0) { for (let i = 0; i < qt; i++) lab[q[i]] = to; changed++; }
        }
        nc++;
      }
      if (!changed) break;
    }
    let painted = 0;
    for (let t = 0; t < n; t++) { const c = lab[t]; if (c >= 0 && o.slots[c] != null && o.slots[c] !== LEAVE) { paint[t] = o.slots[c]; painted++; } }
    return { seen, painted, n };
  }
  // the colours, following the model's shape (v0.30): lab comes in with each seen triangle's own colour (-1
  // where no photo sees it) and leaves with every triangle's. What each colour costs a triangle:
  //   seen: how many of its photo pixels say otherwise (in mm², so that every photo counts alike);
  //   unseen, facing away from a photo: the colour on the other side of the same part (a ray through it towards
  //     the camera, to the first face that looks back at the camera: the back of a leg is the leg's front);
  //   unseen otherwise: a pull towards the nearest seen colour, weaker where two colours are about as near.
  // An edge between colours costs its length (a pixel of photo against a pixel of edge, o.beta), less across a
  // fold (exp(-(1 - cos angle) / 0.15): a hem's 30° fold costs about a third). The cheapest colouring is found on
  // patches of a few pixels' size first, then triangle by triangle near the edges.
  function shapeLabels(solid, topo, votes, lab, start, cams, K, diag, o) {
    const n = topo.n, far = 0.04 * diag, ppm = Math.max(1e-6, ...cams.map(c => c.ppm)), bmm = (o.beta ?? 1) / ppm;
    const N2 = nearestTwo(topo, lab, Float64Array.from(lab, (c, t) => c >= 0 ? start(t) : 0));
    // the other side of the same part: one ray for each small group of triangles (1.5% of the model across)
    const thr = new Int8Array(n).fill(-1), P = solid.pos, I = solid.idx, near = 0.02 * diag, eps = 1e-3 * diag;
    if (o.through !== false) {
      const rg = meshPatches(topo, 64, (0.015 * diag) ** 2, Math.cos(25 * Math.PI / 180), Math.cos(40 * Math.PI / 180)), gl = new Int8Array(rg.np).fill(-2);
      let bvh = null;
      for (let t = 0; t < n; t++) {
        if (lab[t] >= 0 || !(N2.d1[t] > near)) continue;
        const p = rg.pid[t];
        if (gl[p] === -2) {
          gl[p] = -1;
          let dir = null, bf = 0.2;                    // the camera it faces most squarely away from
          for (const c of cams) {
            let x = c.C.c[0], y = c.C.c[1], z = c.C.c[2];
            if (c.eye) { x = c.eye[0] - topo.cen[3 * t]; y = c.eye[1] - topo.cen[3 * t + 1]; z = c.eye[2] - topo.cen[3 * t + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; }
            const f = -(topo.nrm[3 * t] * x + topo.nrm[3 * t + 1] * y + topo.nrm[3 * t + 2] * z);
            if (f >= bf) { bf = f; dir = [x, y, z]; }
          }
          if (dir) {
            if (!bvh) bvh = meshBVH(P, I, 8);
            const hit = bvhRaycast(bvh, P, I, [topo.cen[3 * t] + dir[0] * eps, topo.cen[3 * t + 1] + dir[1] * eps, topo.cen[3 * t + 2] + dir[2] * eps], dir, Infinity, false), h = hit ? hit.tri : -1;
            if (h >= 0 && lab[h] >= 0 && topo.nrm[3 * h] * dir[0] + topo.nrm[3 * h + 1] * dir[1] + topo.nrm[3 * h + 2] * dir[2] > 0) gl[p] = lab[h];
          }
        }
        thr[t] = gl[p];
      }
    }
    // the costs, as whole numbers (a typical edge between two colours about 64; none past 10⁹, so a huge
    // triangle among tiny ones cannot overflow)
    const SC = 64 / (bmm * Math.sqrt(topo.total / n)), D = new Int32Array(n * K), mu = 3 * bmm / far, tau = 6 * bmm / far;
    const whole = x => Math.min(1e9, Math.round(x));
    for (let t = 0; t < n; t++) {
      if (lab[t] >= 0) {
        let V = 0; for (let c = 0; c < K; c++) V += votes[t * K + c];
        for (let c = 0; c < K; c++) D[t * K + c] = whole(SC * (V - votes[t * K + c]) / (ppm * ppm));
      } else if (thr[t] >= 0) for (let c = 0; c < K; c++) D[t * K + c] = c === thr[t] ? 0 : whole(SC * tau * topo.area[t]);
      else {
        const A = topo.area[t], dd = Math.min(1, (N2.d2[t] - N2.d1[t]) / far);
        for (let c = 0; c < K; c++) D[t * K + c] = c === N2.l1[t] ? 0 : whole(SC * mu * A * (c === N2.l2[t] && dd >= 0 ? dd : 1));
      }
    }
    const G = meshGraph(topo), W = new Int32Array(3 * n);
    for (let t = 0; t < n; t++) for (let e = 0; e < 3; e++) {
      const a = 3 * t + e, u = G.head[a]; if (u < 0) continue;
      const p = 3 * I[3 * t + e], q = 3 * I[3 * t + (e + 1) % 3], L = Math.hypot(P[q] - P[p], P[q + 1] - P[p + 1], P[q + 2] - P[p + 2]);
      const dot = topo.nrm[3 * t] * topo.nrm[3 * u] + topo.nrm[3 * t + 1] * topo.nrm[3 * u + 1] + topo.nrm[3 * t + 2] * topo.nrm[3 * u + 2];
      W[a] = Math.max(1, whole(SC * bmm * L * Math.max(0.05, Math.exp(-(1 - dot) / 0.15))));
    }
    // start from each triangle's own colour, or the nearest one
    const L0 = Int16Array.from(lab, (c, t) => c >= 0 ? c : Math.max(0, N2.l1[t]));
    // patches of about 2 x 2 photo pixels (at most 12 triangles), when that makes the problem a good deal smaller
    const pt = meshPatches(topo, 12, (2 / ppm) ** 2, Math.cos(25 * Math.PI / 180), Math.cos(40 * Math.PI / 180));
    if (pt.np < 0.7 * n) {
      const { pid, np } = pt, PG = patchGraph(G, W, pid, np), PD = new Float64Array(np * K), area = new Float64Array(np * K), PL = new Int16Array(np);
      for (let t = 0; t < n; t++) { const p = pid[t]; for (let c = 0; c < K; c++) PD[p * K + c] += D[t * K + c]; area[p * K + L0[t]] += topo.area[t]; }
      for (let p = 0; p < np; p++) { let b = 0; for (let c = 1; c < K; c++) if (area[p * K + c] > area[p * K + b]) b = c; PL[p] = b; }
      cheapestLabels(PG.G, PD, PG.W, K, PL, 3);
      for (let t = 0; t < n; t++) L0[t] = PL[pid[t]];
      cheapestLabels(G, D, W, K, L0, 2, { band: 15 });
    } else cheapestLabels(G, D, W, K, L0, 2);
    lab.set(L0);
  }

  // ---- reading other people's models ----
  function parseOBJ(text) {
    const V = [], out = [];
    for (const line of String(text).split(/\r?\n/)) {
      const s = line.trim(); if (!s || s[0] === "#") continue;
      const p = s.split(/\s+/);
      if (p[0] === "v" && p.length >= 4) V.push([+p[1], +p[2], +p[3]]);
      else if (p[0] === "f" && p.length >= 4) {
        const ids = p.slice(1).map(q => { let i = parseInt(q, 10); return i < 0 ? V.length + i : i - 1; });
        if (ids.some(i => !(i >= 0 && i < V.length))) continue;
        for (let k = 1; k + 1 < ids.length; k++) for (const i of [ids[0], ids[k], ids[k + 1]]) out.push(V[i][0], V[i][1], V[i][2]);
      }
      if (out.length > 9 * 4e6) throw new Error("That model has more than four million triangles.");
    }
    if (!out.length) throw new Error("No triangles found in that OBJ file.");
    return new Float32Array(out);
  }
  // ---- models with their own colours (Session 20): what AI model generators export ----
  // Both readers return triangles Z up like an STL (so the importer treats every file alike), with, per
  // triangle: cc, the colour of each corner (sRGB bytes: material colour × vertex colour, white when the
  // file has none); uv, each corner's place on its picture (u right, v down, 0..1) when textured; texOf,
  // which picture (-1: none); and the pictures themselves for the app to decode.
  const linToS = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); };
  const sToLin = b => { const v = b / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  function base64Bytes(t) {
    if (typeof atob === "function") { const s = atob(t); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
    return new Uint8Array(Buffer.from(t, "base64"));
  }
  function parseGLB(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    if (u8.length < 12 || dv.getUint32(0, true) !== 0x46546C67) return parseGLTF(JSON.parse(new TextDecoder().decode(u8)), null);   // a .gltf text file
    const cutShort = new Error("That GLB file is cut short. Download or export it again.");
    const len = dv.getUint32(8, true); if (len > u8.length) throw cutShort;
    let o = 12, json = null, bin = null;
    while (o + 8 <= len) {
      const cl = dv.getUint32(o, true), ct = dv.getUint32(o + 4, true), start = o + 8; if (start + cl > len) throw cutShort;
      if (ct === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(u8.subarray(start, start + cl)));
      else if (ct === 0x004E4942 && !bin) bin = u8.subarray(start, start + cl);
      o = start + cl;
    }
    if (!json) throw new Error("That GLB file has no model description in it.");
    return parseGLTF(json, bin);
  }
  function parseGLTF(g, bin) {
    if (!g || typeof g !== "object" || !g.asset || String(g.asset.version || "").split(".")[0] !== "2") throw new Error("Only glTF 2.0 models can be opened.");
    const req = Array.isArray(g.extensionsRequired) ? g.extensionsRequired : [];
    if (req.some(e => /draco|meshopt|basisu/i.test(e))) throw new Error("That model is compressed (Draco, meshopt or Basis). Export it again without compression.");
    const arr = k => Array.isArray(g[k]) ? g[k] : [];
    const buffers = arr("buffers").map((b, i) => {
      if (!b || b.uri === undefined) return i === 0 ? bin : null;
      const m = /^data:[^,]*;base64,(.*)$/.exec(String(b.uri)); return m ? base64Bytes(m[1]) : null;
    });
    const views = arr("bufferViews"), accs = arr("accessors");
    const COMP = { 5120: [1, "getInt8", 127], 5121: [1, "getUint8", 255], 5122: [2, "getInt16", 32767], 5123: [2, "getUint16", 65535], 5125: [4, "getUint32", 0], 5126: [4, "getFloat32", 0] };
    const NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const accessor = i => {
      const a = accs[i]; if (!a) return null;
      const n = NUM[a.type], ct = COMP[a.componentType], count = Math.max(0, Math.min(a.count | 0, 2e7));
      if (!n || !ct) return null;
      const out = new Float32Array(count * n);
      if (a.bufferView === undefined) return { d: out, n };
      const v = views[a.bufferView], buf = v && buffers[v.buffer];
      if (!buf) throw new Error("This model keeps its data in a separate file: export it as one .glb file.");
      const base = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || ct[0] * n, dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      if (base + (count - 1) * st + ct[0] * n > buf.byteLength) throw new Error("That model file is damaged (its data runs past the end).");
      for (let k = 0; k < count; k++) for (let c = 0; c < n; c++) {
        let x = dv[ct[1]](base + k * st + c * ct[0], true);
        if (a.normalized && ct[2]) x = Math.max(-1, x / ct[2]);
        out[k * n + c] = x;
      }
      return { d: out, n };
    };
    // the pictures: each texture's image (a WebP one through its extension)
    const images = arr("images").map(im => {
      if (!im) return null;
      if (im.bufferView !== undefined) { const v = views[im.bufferView], b = v && buffers[v.buffer]; return b ? { bytes: b.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), mime: im.mimeType || "image/png" } : null; }
      const m = /^data:(image\/[a-z]+);base64,(.*)$/i.exec(String(im.uri || "")); return m ? { bytes: base64Bytes(m[2]), mime: m[1] } : null;
    });
    const texImage = ti => { const t = arr("textures")[ti]; if (!t) return -1; const e = t.extensions || {}; const s = t.source ?? (e.EXT_texture_webp && e.EXT_texture_webp.source); return s != null && images[s] ? s : -1; };
    const material = mi => {
      const m = arr("materials")[mi] || {}, pbr = m.pbrMetallicRoughness || {}, sg = (m.extensions || {}).KHR_materials_pbrSpecularGlossiness;
      const f = (pbr.baseColorFactor || (sg && sg.diffuseFactor) || [1, 1, 1, 1]).map(Number), tex = pbr.baseColorTexture || (sg && sg.diffuseTexture);
      return { f: [0, 1, 2].map(k => Number.isFinite(f[k]) ? f[k] : 1), img: tex ? texImage(tex.index) : -1, set: tex && tex.texCoord ? tex.texCoord : 0 };
    };
    const tris = [], uvs = [], cols = [], texOf = [];
    let anyTex = false, anyCol = false;
    const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
    const localOf = nd => {
      if (Array.isArray(nd.matrix) && nd.matrix.length === 16) return nd.matrix.map(Number);
      const [tx, ty, tz] = nd.translation || [0, 0, 0], [x, y, z, w] = nd.rotation || [0, 0, 0, 1], [sx, sy, sz] = nd.scale || [1, 1, 1];
      return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
              2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
              2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
    };
    const addMesh = (mi, M) => {
      const mesh = arr("meshes")[mi]; if (!mesh) return;
      const det = M[0] * (M[5] * M[10] - M[9] * M[6]) - M[4] * (M[1] * M[10] - M[9] * M[2]) + M[8] * (M[1] * M[6] - M[5] * M[2]);
      for (const pr of mesh.primitives || []) {
        const mode = pr.mode == null ? 4 : pr.mode; if (mode < 4 || mode > 6) continue;
        const at = pr.attributes || {}, P = accessor(at.POSITION); if (!P || P.n !== 3) continue;
        const mat = material(pr.material), T = mat.img >= 0 ? accessor(at["TEXCOORD_" + mat.set]) : null, K = accessor(at.COLOR_0);
        const nv = P.d.length / 3, I = pr.indices !== undefined ? accessor(pr.indices) : null, idx = I ? I.d : Float32Array.from({ length: nv }, (_, i) => i);
        const corner = [];
        const push = (a, b, c) => {
          if (tris.length > 9 * 4e6) throw new Error("That model has more than four million triangles.");
          const vs = det < 0 ? [a, c, b] : [a, b, c];
          if (vs.some(v => !(v >= 0 && v < nv))) return;
          for (const v of vs) {
            const x = P.d[3 * v], y = P.d[3 * v + 1], z = P.d[3 * v + 2];
            const X = M[0] * x + M[4] * y + M[8] * z + M[12], Y = M[1] * x + M[5] * y + M[9] * z + M[13], Z = M[2] * x + M[6] * y + M[10] * z + M[14];
            tris.push(X, -Z, Y);                                   // glTF is Y up: Z up like an STL
            uvs.push(T ? T.d[T.n * v] : 0, T ? T.d[T.n * v + 1] : 0);
            const vc = K ? [K.d[K.n * v], K.d[K.n * v + 1], K.d[K.n * v + 2]] : [1, 1, 1];
            cols.push(linToS(vc[0] * mat.f[0]), linToS(vc[1] * mat.f[1]), linToS(vc[2] * mat.f[2]));
          }
          texOf.push(T ? mat.img : -1);
        };
        if (T) anyTex = true;
        if (K || mat.f.some(v => Math.abs(v - 1) > 1e-3)) anyCol = true;
        if (mode === 4) for (let i = 0; i + 2 < idx.length; i += 3) push(idx[i], idx[i + 1], idx[i + 2]);
        else if (mode === 5) for (let i = 0; i + 2 < idx.length; i++) i % 2 ? push(idx[i + 1], idx[i], idx[i + 2]) : push(idx[i], idx[i + 1], idx[i + 2]);
        else for (let i = 1; i + 1 < idx.length; i++) push(idx[0], idx[i], idx[i + 1]);
      }
    };
    const nodes = arr("nodes"), seen = new Set();
    const walk = (ni, M, depth) => {
      const nd = nodes[ni]; if (!nd || depth > 64 || seen.has(ni)) return; seen.add(ni);
      const W = mul(M, localOf(nd));
      if (nd.mesh !== undefined) addMesh(nd.mesh, W);
      for (const c of nd.children || []) walk(c, W, depth + 1);
    };
    const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], scenes = arr("scenes");
    if (scenes.length) for (const r of (scenes[g.scene || 0] || scenes[0]).nodes || []) walk(r, I4, 0);
    else if (nodes.length) { const kids = new Set(nodes.flatMap(n => (n && n.children) || [])); nodes.forEach((_, i) => { if (!kids.has(i)) walk(i, I4, 0); }); }
    else arr("meshes").forEach((_, i) => addMesh(i, I4));
    if (!tris.length) throw new Error("No triangles found in that model.");
    return { tris: new Float32Array(tris), cc: anyCol || anyTex ? Uint8Array.from(cols) : null, uv: anyTex ? new Float32Array(uvs) : null,
      texOf: anyTex ? Int16Array.from(texOf) : null, images: images.map(im => im || null), units: "m" };
  }
  // an OBJ with its colours: vertex colours ("v x y z r g b"), the MTL file's colours (Kd) and pictures
  // (map_Kd, named: the app matches them to the files dropped with it). Same triangles as parseOBJ.
  function parseMTL(text) {
    const mats = {}; let cur = null;
    for (const line of String(text || "").split(/\r?\n/)) {
      const p = line.trim().split(/\s+/);
      if (p[0] === "newmtl") { cur = mats[p.slice(1).join(" ")] = { kd: null, map: null }; }
      else if (cur && p[0] === "Kd" && p.length >= 4) cur.kd = [+p[1], +p[2], +p[3]].map(v => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1);
      else if (cur && p[0] === "map_Kd" && p.length >= 2) cur.map = p[p.length - 1].split(/[\\/]/).pop();
    }
    return mats;
  }
  function parseOBJColours(text, mtlText) {
    const V = [], VC = [], VT = [], tris = [], uvs = [], cols = [], texOf = [], mats = parseMTL(mtlText), names = [];
    let cur = null, anyTex = false, anyCol = false;
    for (const line of String(text).split(/\r?\n/)) {
      const s = line.trim(); if (!s || s[0] === "#") continue;
      const p = s.split(/\s+/);
      if (p[0] === "v" && p.length >= 4) {
        V.push([+p[1], +p[2], +p[3]]);
        if (p.length >= 7) { let c = [+p[4], +p[5], +p[6]]; if (c.some(v => v > 1)) c = c.map(v => v / 255); VC.push(c.map(v => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1)); anyCol = true; }
        else VC.push(null);
      } else if (p[0] === "vt" && p.length >= 3) VT.push([+p[1], 1 - +p[2]]);
      else if (p[0] === "usemtl") cur = mats[p.slice(1).join(" ")] || null;
      else if (p[0] === "f" && p.length >= 4) {
        const ref = p.slice(1).map(q => { const [a, b] = q.split("/"); let i = parseInt(a, 10), t = parseInt(b, 10); i = i < 0 ? V.length + i : i - 1; t = Number.isFinite(t) ? (t < 0 ? VT.length + t : t - 1) : -1; return [i, t]; });
        if (ref.some(([i]) => !(i >= 0 && i < V.length))) continue;
        let img = -1;
        if (cur && cur.map) { img = names.indexOf(cur.map); if (img < 0) { names.push(cur.map); img = names.length - 1; } }
        const kd = cur && cur.kd ? cur.kd : [1, 1, 1];
        if (cur && cur.kd && cur.kd.some(v => Math.abs(v - 1) > 1e-3)) anyCol = true;
        for (let k = 1; k + 1 < ref.length; k++) {
          const tri = [ref[0], ref[k], ref[k + 1]], hasUV = tri.every(([, t]) => t >= 0 && t < VT.length);
          for (const [i, t] of tri) {
            tris.push(V[i][0], V[i][1], V[i][2]);
            uvs.push(hasUV ? VT[t][0] : 0, hasUV ? VT[t][1] : 0);
            const vc = VC[i] || [1, 1, 1];                        // OBJ colours are written as they look (sRGB)
            cols.push(...[0, 1, 2].map(c => Math.round(255 * vc[c] * kd[c])));
          }
          texOf.push(hasUV ? img : -1); if (hasUV) anyTex = true;
        }
      }
      if (tris.length > 9 * 4e6) throw new Error("That model has more than four million triangles.");
    }
    if (!tris.length) throw new Error("No triangles found in that OBJ file.");
    return { tris: new Float32Array(tris), cc: anyCol || anyTex ? Uint8Array.from(cols) : null, uv: anyTex ? new Float32Array(uvs) : null,
      texOf: anyTex ? Int16Array.from(texOf) : null, images: names.map(name => ({ name })), units: "file" };
  }
  // the colour of every triangle of a mesh from its source model's colours: src maps each triangle to the
  // source solid's triangle (identity when it is the source itself); the colour at the triangle's middle,
  // found in its source triangle, from the picture (bilinear, repeating) times the corner colours, or from
  // the corner colours alone. mc: { cc, uv, texOf, tex: [{ w, h, data } or null] } per source triangle.
  function modelTriColours(solid, src, source, mc) {
    const I = solid.idx, P = solid.pos, n = I.length / 3, out = new Uint8Array(3 * n);
    const SI = source.idx, SP = source.pos, cc = mc.cc, uv = mc.uv, texOf = mc.texOf, tex = mc.tex || [];
    const sample = (T, u, v, o) => {
      u = (u % 1 + 1) % 1; v = (v % 1 + 1) % 1;
      const x = u * T.w - 0.5, y = v * T.h - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, D = T.data;
      const at = (xx, yy) => 4 * (((yy % T.h) + T.h) % T.h * T.w + ((xx % T.w) + T.w) % T.w);
      const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
      for (let k = 0; k < 3; k++) o[k] = (D[a + k] * (1 - fx) + D[b + k] * fx) * (1 - fy) + (D[c + k] * (1 - fx) + D[d + k] * fx) * fy;
    };
    const px = [0, 0, 0];
    for (let t = 0; t < n; t++) {
      const s = src ? src[t] : t, a = 3 * SI[3 * s], b = 3 * SI[3 * s + 1], c = 3 * SI[3 * s + 2];
      // the middle of this triangle, and where it lies in the source triangle (barycentric)
      const m = [0, 1, 2].map(k => (P[3 * I[3 * t] + k] + P[3 * I[3 * t + 1] + k] + P[3 * I[3 * t + 2] + k]) / 3);
      const e0 = [SP[b] - SP[a], SP[b + 1] - SP[a + 1], SP[b + 2] - SP[a + 2]], e1 = [SP[c] - SP[a], SP[c + 1] - SP[a + 1], SP[c + 2] - SP[a + 2]], e2 = [m[0] - SP[a], m[1] - SP[a + 1], m[2] - SP[a + 2]];
      const d00 = e0[0] * e0[0] + e0[1] * e0[1] + e0[2] * e0[2], d01 = e0[0] * e1[0] + e0[1] * e1[1] + e0[2] * e1[2], d11 = e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2];
      const d20 = e2[0] * e0[0] + e2[1] * e0[1] + e2[2] * e0[2], d21 = e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2], den = d00 * d11 - d01 * d01;
      let v = den > 1e-18 ? (d11 * d20 - d01 * d21) / den : 1 / 3, w = den > 1e-18 ? (d00 * d21 - d01 * d20) / den : 1 / 3;
      v = Math.min(1, Math.max(0, v)); w = Math.min(1 - v, Math.max(0, w)); const u = 1 - v - w;
      const T = texOf && texOf[s] >= 0 ? tex[texOf[s]] : null;
      for (let k = 0; k < 3; k++) px[k] = cc ? u * cc[9 * s + k] + v * cc[9 * s + 3 + k] + w * cc[9 * s + 6 + k] : 255;
      if (T && uv) {
        const tc = [0, 0, 0]; sample(T, u * uv[6 * s] + v * uv[6 * s + 2] + w * uv[6 * s + 4], u * uv[6 * s + 1] + v * uv[6 * s + 3] + w * uv[6 * s + 5], tc);
        for (let k = 0; k < 3; k++) px[k] = linToS(sToLin(tc[k]) * sToLin(px[k]));
      }
      out[3 * t] = px[0]; out[3 * t + 1] = px[1]; out[3 * t + 2] = px[2];
    }
    return out;
  }
  // the model's main colours (as photoPalette: light and shade one colour), from its triangles' colours
  // weighted by their area: rgb, 3 bytes per triangle
  function modelPalette(topo, rgb, k, seed) {
    const n = topo.n, m = Math.min(40000, n * 4), rnd = seededRandom(seed || 3), cum = new Float64Array(n);
    let tot = 0; for (let t = 0; t < n; t++) { tot += topo.area[t]; cum[t] = tot; }
    const rgba = new Uint8ClampedArray(4 * m), mask = new Uint8Array(m).fill(1);
    for (let j = 0; j < m; j++) {
      const r = rnd() * tot; let lo = 0, hi = n - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
      rgba[4 * j] = rgb[3 * lo]; rgba[4 * j + 1] = rgb[3 * lo + 1]; rgba[4 * j + 2] = rgb[3 * lo + 2]; rgba[4 * j + 3] = 255;
    }
    return photoPalette(rgba, mask, m, 1, k);
  }
  // which palette colour each triangle takes, then passes of "the colour most of its neighbours have"
  // (by area) to clear single stray triangles
  function modelColourLabels(topo, rgb, pal, passes) {
    const n = topo.n, rgba = new Uint8ClampedArray(4 * n), mask = new Uint8Array(n).fill(1);
    for (let t = 0; t < n; t++) { rgba[4 * t] = rgb[3 * t]; rgba[4 * t + 1] = rgb[3 * t + 1]; rgba[4 * t + 2] = rgb[3 * t + 2]; rgba[4 * t + 3] = 255; }
    let lab = Int16Array.from(photoClasses(rgba, mask, n, 1, pal));
    for (let it = 0; it < (passes || 0); it++) {
      const next = lab.slice(), w = new Float64Array(pal.length);
      for (let t = 0; t < n; t++) {
        w.fill(0); w[lab[t]] += topo.area[t] * 1.01;
        for (let e = 0; e < 3; e++) { const q = topo.nbr[3 * t + e]; if (q >= 0) w[lab[q]] += topo.area[q]; }
        let best = lab[t]; for (let c = 0; c < w.length; c++) if (w[c] > w[best]) best = c;
        next[t] = best;
      }
      lab = next;
    }
    return lab;
  }
  // a 3MF model file (the XML inside the zip): every mesh, placed by its build items and components;
  // returns triangles, and the painted filament per triangle when the file has slicer painting
  // cfg (optional): the slicer's settings files, { bambu: Metadata/model_settings.config, prusa:
  // Metadata/Slic3r_PE_model.config }. They say which filament each object, part or volume prints in;
  // a triangle that is not painted takes that filament (0 = the first one, as with no settings at all).
  function parse3MFModel(files, main, cfg) {
    if (typeof files === "string") { files = { "/3D/3dmodel.model": files }; main = "/3D/3dmodel.model"; }
    const norm = p => "/" + String(p || "").replace(/^\/+/, "");
    const objs = new Map(), attr = (tag, name) => { const m = new RegExp("\\s" + name + "=\"([^\"]*)\"").exec(tag); return m ? m[1] : null; };
    const extruderIn = xml => { const r = /<metadata\b([^>]*)\/?>/g; let m; while ((m = r.exec(xml))) if (attr(m[1], "key") === "extruder") { const e = Math.round(+attr(m[1], "value")); return e > 0 && e < 256 ? e : 0; } return 0; };
    const objExt = new Map(), partExt = new Map(), volExt = new Map();
    if (cfg && typeof cfg.bambu === "string") {
      const r = /<object\b([^>]*)>([\s\S]*?)<\/object>/g; let m;
      while ((m = r.exec(cfg.bambu))) {
        const id = attr(m[1], "id"), e = extruderIn(m[2].replace(/<part\b[\s\S]*?<\/part>/g, ""));
        if (e) objExt.set(id, e);
        const pr = /<part\b([^>]*)>([\s\S]*?)<\/part>/g; let q;
        while ((q = pr.exec(m[2]))) { const pe = extruderIn(q[2]); if (pe) partExt.set(id + "/" + attr(q[1], "id"), pe); }
      }
    }
    if (cfg && typeof cfg.prusa === "string") {
      const r = /<object\b([^>]*)>([\s\S]*?)<\/object>/g; let m;
      while ((m = r.exec(cfg.prusa))) {
        const id = attr(m[1], "id"), e = extruderIn(m[2].replace(/<volume\b[\s\S]*?<\/volume>/g, ""));
        if (e) objExt.set(id, e);
        const vr = /<volume\b([^>]*)>([\s\S]*?)<\/volume>/g, vols = []; let q;
        while ((q = vr.exec(m[2]))) { const ve = extruderIn(q[2]), a = +attr(q[1], "firstid"), b = +attr(q[1], "lastid"); if (ve && isFinite(a) && isFinite(b)) vols.push([a, b, ve]); }
        if (vols.length) volExt.set(id, vols);
      }
    }
    for (const [path0, xml] of Object.entries(files)) {
      const path = norm(path0), objRe = /<object\b([^>]*)>([\s\S]*?)<\/object>/g; let m;
      while ((m = objRe.exec(xml))) {
        const id = attr(m[1], "id"), body = m[2], V = [], T = [], F = [], comps = [];
        const vr = /<vertex\b([^>]*)\/?>/g; let v; while ((v = vr.exec(body))) V.push(+attr(v[1], "x"), +attr(v[1], "y"), +attr(v[1], "z"));
        const tr = /<triangle\b([^>]*)\/?>/g; let t;
        while ((t = tr.exec(body))) { T.push(+attr(t[1], "v1"), +attr(t[1], "v2"), +attr(t[1], "v3")); F.push(paintDecode(attr(t[1], "paint_color") || attr(t[1], "slic3rpe:mmu_segmentation"))); }
        const cr = /<component\b([^>]*)\/?>/g; let c;
        while ((c = cr.exec(body))) { const pp = attr(c[1], "p:path"); comps.push({ key: (pp ? norm(pp) : path) + "#" + attr(c[1], "objectid"), m: attr(c[1], "transform") }); }
        objs.set(path + "#" + id, { V, T, F, comps });
        if (objs.size > 20000) break;
      }
    }
    const mat = s => { const a = (s || "").trim().split(/\s+/).map(Number); return a.length === 12 && a.every(isFinite) ? a : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; };
    const mul = (A, B) => {                               // 3MF matrices act on row vectors: p' = p·M
      const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(A[3 * i] * B[j] + A[3 * i + 1] * B[3 + j] + A[3 * i + 2] * B[6 + j]);
      for (let j = 0; j < 3; j++) r.push(A[9] * B[j] + A[10] * B[3 + j] + A[11] * B[6 + j] + B[9 + j]);
      return r;
    };
    const out = [], paint = [], idOf = key => key.slice(key.lastIndexOf("#") + 1);
    // top: the build item's object id (the settings files name objects by it); ext: the filament so far
    const emit = (key, M, depth, top, ext) => {
      const o = objs.get(key); if (!o || depth > 8) return;
      const ok = k => Number.isInteger(k) && k >= 0 && 3 * k + 2 < o.V.length;
      const vols = depth === 0 ? volExt.get(top) : null;
      for (let t = 0; t < o.T.length / 3; t++) {
        const a = o.T[3 * t], b = o.T[3 * t + 1], c = o.T[3 * t + 2];
        if (!ok(a) || !ok(b) || !ok(c)) continue;
        for (const k of [a, b, c]) {
          const x = o.V[3 * k], y = o.V[3 * k + 1], z = o.V[3 * k + 2];
          out.push(x * M[0] + y * M[3] + z * M[6] + M[9], x * M[1] + y * M[4] + z * M[7] + M[10], x * M[2] + y * M[5] + z * M[8] + M[11]);
        }
        let e = ext; if (vols) for (const v of vols) if (t >= v[0] && t <= v[1]) { e = v[2]; break; }
        paint.push(o.F[t] || (e > 1 ? e : 0));
        if (out.length > 9 * 4e6) throw new Error("That model has more than four million triangles.");
      }
      for (const c of o.comps) emit(c.key, mul(mat(c.m), M), depth + 1, top, partExt.get(top + "/" + idOf(c.key)) || ext);
    };
    const mainPath = norm(main || Object.keys(files)[0]), xml = files[main] || files[Object.keys(files).find(k => norm(k) === mainPath)] || "";
    const items = []; const ir = /<item\b([^>]*)\/?>/g; let it;
    while ((it = ir.exec(xml))) { const pp = attr(it[1], "p:path"); items.push({ key: (pp ? norm(pp) : mainPath) + "#" + attr(it[1], "objectid"), m: attr(it[1], "transform") }); }
    const start = key => { const id = idOf(key); return objExt.get(id) || 0; };
    if (items.length) items.forEach(i => emit(i.key, mat(i.m), 0, idOf(i.key), start(i.key)));
    else objs.forEach((o, k) => { if (o.T.length) emit(k, mat(null), 0, idOf(k), start(k)); });
    if (!out.length) throw new Error("No triangles found in that 3MF file.");
    return { tris: new Float32Array(out), paint: paint.some(v => v > 0) ? Uint8Array.from(paint) : null };
  }

  // ---------- parts that fit (Session 37): gears and screw threads ----------
  // An involute spur gear's outline, centred on 0, anticlockwise: z teeth of module m (pitch diameter m z), pressure
  // angle pa (degrees), backlash bl (mm taken off each tooth's thickness at the pitch circle). Below the base circle
  // the flank runs straight down to the root; a tip that would come to a point is cut back.
  function gearOutline(z, m, pa, bl, segs) {
    z = Math.max(6, Math.round(z)); pa = (pa || 20) * Math.PI / 180; segs = segs || 8;
    const r = m * z / 2, rb = r * Math.cos(pa), ra = r + m, rf = Math.max(0.4 * r, r - 1.25 * m);
    const inv = a => Math.tan(a) - a, invAt = R => R <= rb ? 0 : inv(Math.acos(rb / R));
    const half = Math.max(0.05 / z, (Math.PI * m / 2 - (bl || 0)) / (2 * r)) + inv(pa);
    const theta = R => half - invAt(R);
    let rTip = ra; while (theta(rTip) < 0.03 / z && rTip > r) rTip -= m * 0.01;
    const r0 = Math.max(rf, Math.min(rb, rTip)), L = [], P = (R, a) => L.push([R * Math.cos(a), R * Math.sin(a)]);
    for (let k = 0; k < z; k++) {
      const c = 2 * Math.PI * k / z, fl = [];
      for (let i = 0; i <= segs; i++) fl.push(r0 + (rTip - r0) * (1 - Math.cos(Math.PI / 2 * i / segs)));
      if (rf < r0 - 1e-6) P(rf, c - theta(r0));
      fl.forEach(R => P(R, c - theta(R)));
      for (let i = 1; i < 3; i++) P(rTip, c - theta(rTip) + 2 * theta(rTip) * i / 3);
      for (let i = segs; i >= 0; i--) P(fl[i], c + theta(fl[i]));
      if (rf < r0 - 1e-6) P(rf, c + theta(r0));
      const b1 = c + theta(r0), b2 = c + 2 * Math.PI / z - theta(r0);
      for (let i = 1; i < 4; i++) P(rf, b1 + (b2 - b1) * i / 4);
    }
    return { outline: L, pitchR: r, tipR: rTip, rootR: rf, baseR: rb };
  }
  // the ISO metric thread form along one pitch: 0 at the root, 1 at the crest (flats of p/4 and p/8, 60° flanks)
  function threadForm(u) {
    u -= Math.floor(u);
    if (u < 0.125 || u >= 0.875) return 0;
    if (u < 0.4375) return (u - 0.125) / 0.3125;
    if (u < 0.5625) return 1;
    return (0.875 - u) / 0.3125;
  }
  // A screw thread as a closed solid, Y up from y0 to y1, right-handed. o.rMajor is the crest radius of the screw, o.pitch
  // its pitch, o.depth the thread's depth (ISO: 0.6134 x pitch), o.starts the number of starts.
  //   a screw: a solid rod; its ends are chamfered at 45° so the thread starts cleanly. o.hole: the radius of a plain
  //   round hole along its axis, which makes it a threaded tube (a fuse holder's neck)
  //   o.inside: the hole of a nut fitting that screw with o.gap of play all round, in a prism whose outside radius at
  //   each angle is o.outside(a) (a hexagon: hexRadius); the hole is countersunk to the screw's size at both faces
  function threadSolid(o) {
    const p = o.pitch, depth = o.depth || 0.6134 * p, y0 = o.y0 || 0, y1 = o.y1, starts = o.starts || 1;
    const n = Math.max(12, Math.round((o.segs || 72) / 6) * 6), gap = o.inside ? (o.gap || 0) : 0;
    const rows = Math.max(2, Math.ceil((y1 - y0) / (p / 16))), rMaj = o.rMajor, rMin = rMaj - depth;
    const pos = [], ind = [], A = i => 2 * Math.PI * i / n;
    const radius = (a, y) => {
      const r = rMin + depth * threadForm((y - y0) / p - starts * a / (2 * Math.PI)) + gap;
      const e = Math.min(y - y0, y1 - y);
      return o.inside ? Math.max(r, rMaj + gap - e) : Math.min(r, rMin - 0.05 + Math.max(0, e));
    };
    for (let j = 0; j <= rows; j++) {
      const y = y0 + (y1 - y0) * j / rows;
      for (let i = 0; i < n; i++) { const a = A(i), r = radius(a, y); pos.push(r * Math.cos(a), y, -r * Math.sin(a)); }
    }
    const v = (j, i) => j * n + (i % n), quad = (a, b, c, d) => ind.push(a, b, c, a, c, d);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      if (o.inside) quad(v(j, i), v(j + 1, i), v(j + 1, i + 1), v(j, i + 1));
      else quad(v(j, i), v(j, i + 1), v(j + 1, i + 1), v(j + 1, i));
    }
    if (!o.inside && o.hole > 0) {
      const hb = pos.length / 3, rh = Math.min(o.hole, rMin - 0.45);
      for (const y of [y0, y1]) for (let i = 0; i < n; i++) { const a = A(i); pos.push(rh * Math.cos(a), y, -rh * Math.sin(a)); }
      const Hh = (k, i) => hb + k * n + (i % n);
      for (let i = 0; i < n; i++) {
        quad(Hh(0, i + 1), v(0, i + 1), v(0, i), Hh(0, i));
        quad(Hh(1, i), v(rows, i), v(rows, i + 1), Hh(1, i + 1));
        quad(Hh(0, i), Hh(1, i), Hh(1, i + 1), Hh(0, i + 1));
      }
    } else if (!o.inside) {
      const c0 = pos.length / 3; pos.push(0, y0, 0); const c1 = c0 + 1; pos.push(0, y1, 0);
      for (let i = 0; i < n; i++) { ind.push(c0, v(0, i + 1), v(0, i)); ind.push(c1, v(rows, i), v(rows, i + 1)); }
    } else {
      const ob = pos.length / 3;
      for (const y of [y0, y1]) for (let i = 0; i < n; i++) { const a = A(i), R = o.outside(a); pos.push(R * Math.cos(a), y, -R * Math.sin(a)); }
      const O = (k, i) => ob + k * n + (i % n);
      for (let i = 0; i < n; i++) {
        quad(O(0, i), O(0, i + 1), O(1, i + 1), O(1, i));
        quad(O(1, i), O(1, i + 1), v(rows, i + 1), v(rows, i));
        quad(O(0, i), v(0, i), v(0, i + 1), O(0, i + 1));
      }
    }
    return { pos: new Float32Array(pos), idx: new Uint32Array(ind) };
  }
  // the radius at angle a of a hexagon across flats f (corners at 0°, 60°, …)
  function hexRadius(f) { return a => { const s = Math.PI / 3, t = a - Math.floor(a / s) * s - s / 2; return f / 2 / Math.cos(t); }; }

  // ---------- the model doctor (Session 38): what is wrong with a mesh, repairing it, simplifying it ----------
  // edges as numbers: the smaller vertex times the vertex count plus the larger (exact below 2^53)
  function meshEdges(I, nv) {
    const E = new Map(), n = I.length / 3;
    for (let t = 0; t < n; t++) for (let j = 0; j < 3; j++) {
      const a = I[t * 3 + j], b = I[t * 3 + (j + 1) % 3], k = a < b ? a * nv + b : b * nv + a;
      let e = E.get(k); if (!e) E.set(k, e = []); e.push(t * 3 + j);          // the half-edge: triangle and corner
    }
    return E;
  }
  // What a model has wrong: edges used by one triangle (holes, counted as loops), by more than two (non-manifold), by
  // two triangles going the same way (one of them flipped), triangles with no area, the same triangle twice, and how
  // many separate shells it has.
  function meshReport(s) {
    const I = s.idx, P = s.pos, nv = P.length / 3, n = I.length / 3, E = meshEdges(I, nv);
    let open = 0, nonManifold = 0, flipped = 0, degenerate = 0;
    const parent = new Int32Array(n).map((_, i) => i), find = x => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x; };
    const next = new Map();
    for (const [, h] of E) {
      if (h.length === 1) { open++; const t = (h[0] / 3) | 0, j = h[0] % 3; next.set(I[t * 3 + (j + 1) % 3], I[t * 3 + j]); continue; }
      if (h.length > 2) nonManifold++;
      for (let q = 1; q < h.length; q++) { const a = find((h[0] / 3) | 0), b = find((h[q] / 3) | 0); if (a !== b) parent[a] = b; }
      if (h.length === 2) { const t0 = (h[0] / 3) | 0, j0 = h[0] % 3, t1 = (h[1] / 3) | 0, j1 = h[1] % 3; if (I[t0 * 3 + j0] === I[t1 * 3 + j1]) flipped++; }
    }
    const seen = new Set(); let dup = 0;
    for (let t = 0; t < n; t++) {
      const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      if (a === b || b === c || a === c || Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-12) degenerate++;
      const k = [a, b, c].sort((x, y) => x - y).join(","); if (seen.has(k)) dup++; else seen.add(k);
    }
    // holes: the open edges joined into loops
    let holes = 0; const used = new Set();
    for (const [a0] of next) { if (used.has(a0)) continue; holes++; let a = a0, guard = 0; while (!used.has(a) && next.has(a) && guard++ < 1e7) { used.add(a); a = next.get(a); } }
    const shells = new Set(); for (let t = 0; t < n; t++) shells.add(find(t));
    return { tris: n, verts: nv, open, holes, nonManifold, flipped, degenerate, duplicates: dup, shells: shells.size, volume: signedVolume(s),
      ok: !open && !nonManifold && !flipped && !degenerate && !dup };
  }
  // Repairs what can be repaired: points closer than o.weld (mm) become one, triangles with no area or twice over go,
  // every shell's triangles are turned to agree with their neighbours and then to face outwards, and each hole is
  // filled across (flattened onto its best plane and triangulated). src[t]: the triangle of s it came from, or -1 for
  // a triangle filling a hole.
  function repairMesh(s, o) {
    o = o || {};
    const tol = o.weld ?? 0.001, P0 = s.pos, I0 = s.idx, n0 = I0.length / 3;
    // 1. weld
    const keyOf = new Map(), remap = new Int32Array(P0.length / 3), P = [];
    for (let v = 0; v < remap.length; v++) {
      const k = Math.round(P0[v * 3] / tol) + "," + Math.round(P0[v * 3 + 1] / tol) + "," + Math.round(P0[v * 3 + 2] / tol);
      let id = keyOf.get(k); if (id === undefined) { id = P.length / 3; keyOf.set(k, id); P.push(P0[v * 3], P0[v * 3 + 1], P0[v * 3 + 2]); }
      remap[v] = id;
    }
    const welded = remap.length - P.length / 3;
    // 2. triangles with no area, and the same triangle twice
    let I = [], src = [], degenerate = 0, duplicates = 0; const seen = new Set();
    for (let t = 0; t < n0; t++) {
      const a = remap[I0[t * 3]], b = remap[I0[t * 3 + 1]], c = remap[I0[t * 3 + 2]];
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      if (a === b || b === c || a === c || Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-12) { degenerate++; continue; }
      const k = [a, b, c].sort((x, y) => x - y).join(","); if (seen.has(k)) { duplicates++; continue; } seen.add(k);
      I.push(a, b, c); src.push(t);
    }
    const nv = P.length / 3;
    // 3. turn each shell's triangles to agree with their neighbours (across edges with exactly two triangles)
    let n = I.length / 3, E = meshEdges(I, nv);
    const flip = new Int8Array(n).fill(-1), shellOf = new Int32Array(n).fill(-1), adj = new Map();
    for (const [, h] of E) if (h.length === 2) for (const [x, y] of [[h[0], h[1]], [h[1], h[0]]]) { const t = (x / 3) | 0; if (!adj.has(t)) adj.set(t, []); adj.get(t).push([x, y]); }
    let flippedCount = 0, shells = 0;
    for (let s0 = 0; s0 < n; s0++) {
      if (flip[s0] >= 0) continue;
      flip[s0] = 0; shellOf[s0] = shells; const q = [s0];
      while (q.length) {
        const t = q.pop();
        for (const [x, y] of adj.get(t) || []) {
          const u = (y / 3) | 0; if (flip[u] >= 0) continue;
          // the same direction along the shared edge means one of the two is the wrong way round
          const same = I[x] === I[y];
          flip[u] = same ? 1 - flip[t] : flip[t]; shellOf[u] = shells; q.push(u);
        }
      }
      shells++;
    }
    for (let t = 0; t < n; t++) if (flip[t] === 1) { const a = I[t * 3 + 1]; I[t * 3 + 1] = I[t * 3 + 2]; I[t * 3 + 2] = a; flippedCount++; }
    // 4. each shell facing outwards (its volume positive), counting only shells that are closed enough to say
    const vol = new Float64Array(shells);
    for (let t = 0; t < n; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
      vol[shellOf[t]] += (P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])) / 6; }
    let inverted = 0;
    for (let t = 0; t < n; t++) if (vol[shellOf[t]] < 0) { const a = I[t * 3 + 1]; I[t * 3 + 1] = I[t * 3 + 2]; I[t * 3 + 2] = a; }
    for (let k = 0; k < shells; k++) if (vol[k] < 0) inverted++;
    // 5. holes: each loop of open edges, walked against the direction of its triangles, triangulated on its best plane
    E = meshEdges(I, nv);
    const next = new Map();
    for (const [, h] of E) if (h.length === 1) { const t = (h[0] / 3) | 0, j = h[0] % 3; const a = I[t * 3 + j], b = I[t * 3 + (j + 1) % 3]; if (!next.has(b)) next.set(b, a); }
    let filled = 0, left = 0; const done = new Set(), Pn = P.slice();
    for (const [start] of next) {
      if (done.has(start)) continue;
      const loop = []; let v = start, guard = 0;
      while (!done.has(v) && next.has(v) && guard++ < 200000) { done.add(v); loop.push(v); v = next.get(v); }
      if (v !== start || loop.length < 3 || loop.length > (o.maxHole ?? 20000)) { left++; continue; }
      // Newell's normal, and a plane basis
      let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
      for (let i = 0; i < loop.length; i++) { const a = loop[i] * 3, b = loop[(i + 1) % loop.length] * 3;
        nx += (Pn[a + 1] - Pn[b + 1]) * (Pn[a + 2] + Pn[b + 2]); ny += (Pn[a + 2] - Pn[b + 2]) * (Pn[a] + Pn[b]); nz += (Pn[a] - Pn[b]) * (Pn[a + 1] + Pn[b + 1]);
        cx += Pn[a]; cy += Pn[a + 1]; cz += Pn[a + 2]; }
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl; cx /= loop.length; cy /= loop.length; cz /= loop.length;
      const ax = Math.abs(nx) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      let ux = ny * ax[2] - nz * ax[1], uy = nz * ax[0] - nx * ax[2], uz = nx * ax[1] - ny * ax[0]; const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
      const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
      const flat = []; for (const p of loop) { const x = Pn[p * 3] - cx, y = Pn[p * 3 + 1] - cy, z = Pn[p * 3 + 2] - cz; flat.push(x * ux + y * uy + z * uz, x * vx + y * vy + z * vz); }
      let tri = global.earcut ? global.earcut(flat, null, 2) : [];
      let area = 0; for (let i = 0; i < loop.length; i++) { const j = (i + 1) % loop.length; area += flat[i * 2] * flat[j * 2 + 1] - flat[j * 2] * flat[i * 2 + 1]; }
      if (tri.length !== (loop.length - 2) * 3) {
        // a hole too twisted to lay flat: a fan from its middle instead
        const c = Pn.length / 3; Pn.push(cx, cy, cz); tri = [];
        for (let i = 0; i < loop.length; i++) { I.push(loop[i], loop[(i + 1) % loop.length], c); src.push(-1); }
        filled++; continue;
      }
      for (let k = 0; k < tri.length; k += 3) {
        let a = tri[k], b = tri[k + 1], c = tri[k + 2];
        const ar = (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]) - (flat[c * 2] - flat[a * 2]) * (flat[b * 2 + 1] - flat[a * 2 + 1]);
        if ((ar > 0) !== (area > 0)) { const x = b; b = c; c = x; }      // the same way round as the loop
        I.push(loop[a], loop[b], loop[c]); src.push(-1);
      }
      filled++;
    }
    const out = { pos: Float32Array.from(Pn), idx: Uint32Array.from(I) };
    return { solid: out, src: Int32Array.from(src), report: { welded, degenerate, duplicates, flipped: flippedCount, inverted, holesFilled: filled, holesLeft: left, shells } };
  }
  // Fewer triangles, keeping the shape: edges collapse in order of the error they make (quadric error metrics; the
  // scheme of Sven Forstmann's Fast Quadric Mesh Simplification, MIT), never so that a neighbour flips over, and
  // never on an open edge. Each triangle left is one of the originals (src[t]), so paint and colours come along.
  function simplifyMesh(s, target, agg) {
    agg = agg || 7;
    const nv = s.pos.length / 3; let n = s.idx.length / 3;
    const VP = Float64Array.from(s.pos), Q = new Float64Array(nv * 10), border = new Uint8Array(nv), tstart = new Int32Array(nv), tcount = new Int32Array(nv);
    let TV = Int32Array.from(s.idx), TE = new Float64Array(n * 4), TD = new Uint8Array(n), TDirty = new Uint8Array(n), TN = new Float64Array(n * 3), TS = new Int32Array(n).map((_, i) => i);
    let refT = [], refV = [];
    const vErr = (q, o, x, y, z) => q[o] * x * x + 2 * q[o + 1] * x * y + 2 * q[o + 2] * x * z + 2 * q[o + 3] * x + q[o + 4] * y * y + 2 * q[o + 5] * y * z + 2 * q[o + 6] * y + q[o + 7] * z * z + 2 * q[o + 8] * z + q[o + 9];
    const qs = new Float64Array(10), res = [0, 0, 0];
    const det = (m, a11, a12, a13, a21, a22, a23, a31, a32, a33) => m[a11] * m[a22] * m[a33] + m[a13] * m[a21] * m[a32] + m[a12] * m[a23] * m[a31] - m[a13] * m[a22] * m[a31] - m[a11] * m[a23] * m[a32] - m[a12] * m[a21] * m[a33];
    function calcError(i1, i2) {
      for (let k = 0; k < 10; k++) qs[k] = Q[i1 * 10 + k] + Q[i2 * 10 + k];
      const bd = border[i1] & border[i2], d = det(qs, 0, 1, 2, 1, 4, 5, 2, 5, 7);
      if (d !== 0 && !bd) {
        res[0] = -1 / d * det(qs, 1, 2, 3, 4, 5, 6, 5, 7, 8); res[1] = 1 / d * det(qs, 0, 2, 3, 1, 5, 6, 2, 7, 8); res[2] = -1 / d * det(qs, 0, 1, 3, 1, 4, 6, 2, 5, 8);
        return vErr(qs, 0, res[0], res[1], res[2]);
      }
      const p1 = [VP[i1 * 3], VP[i1 * 3 + 1], VP[i1 * 3 + 2]], p2 = [VP[i2 * 3], VP[i2 * 3 + 1], VP[i2 * 3 + 2]], p3 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, (p1[2] + p2[2]) / 2];
      const e1 = vErr(qs, 0, ...p1), e2 = vErr(qs, 0, ...p2), e3 = vErr(qs, 0, ...p3), e = Math.min(e1, e2, e3);
      const p = e === e1 ? p1 : e === e2 ? p2 : p3; res[0] = p[0]; res[1] = p[1]; res[2] = p[2];
      return e;
    }
    function setErr(t) {
      for (let j = 0; j < 3; j++) TE[t * 4 + j] = calcError(TV[t * 3 + j], TV[t * 3 + (j + 1) % 3]);
      TE[t * 4 + 3] = Math.min(TE[t * 4], TE[t * 4 + 1], TE[t * 4 + 2]);
    }
    function updateMesh(iter) {
      if (iter > 0) {                                  // drop the deleted triangles
        let m = 0;
        for (let t = 0; t < n; t++) if (!TD[t]) {
          if (m !== t) { for (let k = 0; k < 3; k++) { TV[m * 3 + k] = TV[t * 3 + k]; TN[m * 3 + k] = TN[t * 3 + k]; } for (let k = 0; k < 4; k++) TE[m * 4 + k] = TE[t * 4 + k]; TS[m] = TS[t]; TDirty[m] = TDirty[t]; }
          TD[m] = 0; m++;
        }
        n = m;
      }
      if (iter === 0) {
        Q.fill(0);
        for (let t = 0; t < n; t++) {
          const a = TV[t * 3] * 3, b = TV[t * 3 + 1] * 3, c = TV[t * 3 + 2] * 3;
          const ux = VP[b] - VP[a], uy = VP[b + 1] - VP[a + 1], uz = VP[b + 2] - VP[a + 2], vx = VP[c] - VP[a], vy = VP[c + 1] - VP[a + 1], vz = VP[c + 2] - VP[a + 2];
          let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
          TN[t * 3] = x; TN[t * 3 + 1] = y; TN[t * 3 + 2] = z;
          const dd = -(x * VP[a] + y * VP[a + 1] + z * VP[a + 2]), m = [x * x, x * y, x * z, x * dd, y * y, y * z, y * dd, z * z, z * dd, dd * dd];
          for (let j = 0; j < 3; j++) { const v = TV[t * 3 + j]; for (let k = 0; k < 10; k++) Q[v * 10 + k] += m[k]; }
        }
      }
      tcount.fill(0);
      for (let t = 0; t < n; t++) for (let j = 0; j < 3; j++) tcount[TV[t * 3 + j]]++;
      let acc = 0; for (let v = 0; v < nv; v++) { tstart[v] = acc; acc += tcount[v]; tcount[v] = 0; }
      refT = new Array(acc); refV = new Array(acc);
      for (let t = 0; t < n; t++) for (let j = 0; j < 3; j++) { const v = TV[t * 3 + j], r = tstart[v] + tcount[v]++; refT[r] = t; refV[r] = j; }
      if (iter === 0) {
        // a vertex on an open edge: one of its neighbours is shared by only one of its triangles
        const cnt = new Map();
        for (let v = 0; v < nv; v++) {
          cnt.clear();
          for (let k = 0; k < tcount[v]; k++) { const t = refT[tstart[v] + k]; for (let j = 0; j < 3; j++) { const u = TV[t * 3 + j]; cnt.set(u, (cnt.get(u) || 0) + 1); } }
          for (const [u, c] of cnt) if (c === 1) border[u] = 1;
        }
        for (let t = 0; t < n; t++) setErr(t);
      }
    }
    const del0 = [], del1 = [];
    function flipped(px, py, pz, i0, i1, del) {
      for (let k = 0; k < tcount[i0]; k++) {
        const t = refT[tstart[i0] + k]; if (TD[t]) continue;
        const sI = refV[tstart[i0] + k], id1 = TV[t * 3 + (sI + 1) % 3], id2 = TV[t * 3 + (sI + 2) % 3];
        if (id1 === i1 || id2 === i1) { del[k] = 1; continue; }
        let ax = VP[id1 * 3] - px, ay = VP[id1 * 3 + 1] - py, az = VP[id1 * 3 + 2] - pz, bx = VP[id2 * 3] - px, by = VP[id2 * 3 + 1] - py, bz = VP[id2 * 3 + 2] - pz;
        const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1; ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
        if (Math.abs(ax * bx + ay * by + az * bz) > 0.999) return true;
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const ln = Math.hypot(nx, ny, nz) || 1; nx /= ln; ny /= ln; nz /= ln;
        del[k] = 0;
        if (nx * TN[t * 3] + ny * TN[t * 3 + 1] + nz * TN[t * 3 + 2] < 0.2) return true;
      }
      return false;
    }
    let deletedTris = 0, extraT = [], extraV = [];
    function updateTris(i0, v, del) {
      for (let k = 0; k < tcount[v]; k++) {
        const r = tstart[v] + k, t = refT[r]; if (TD[t]) continue;
        if (del[k]) { TD[t] = 1; deletedTris++; continue; }
        TV[t * 3 + refV[r]] = i0; TDirty[t] = 1; setErr(t);
        extraT.push(t); extraV.push(refV[r]);
      }
    }
    const start = n;
    for (let iter = 0; iter < 100; iter++) {
      if (start - deletedTris <= target) break;
      if (iter % 5 === 0) { updateMesh(iter); }
      TDirty.fill(0, 0, n);
      const threshold = 1e-9 * Math.pow(iter + 3, agg);
      for (let t = 0; t < n; t++) {
        if (TE[t * 4 + 3] > threshold || TD[t] || TDirty[t]) continue;
        for (let j = 0; j < 3; j++) {
          if (TE[t * 4 + j] >= threshold) continue;
          const i0 = TV[t * 3 + j], i1 = TV[t * 3 + (j + 1) % 3];
          if (border[i0] !== border[i1] || border[i0]) continue;
          calcError(i0, i1); const px = res[0], py = res[1], pz = res[2];
          del0.length = tcount[i0]; del1.length = tcount[i1];
          if (flipped(px, py, pz, i0, i1, del0) || flipped(px, py, pz, i1, i0, del1)) continue;
          VP[i0 * 3] = px; VP[i0 * 3 + 1] = py; VP[i0 * 3 + 2] = pz;
          for (let k = 0; k < 10; k++) Q[i0 * 10 + k] += Q[i1 * 10 + k];
          extraT = []; extraV = [];
          updateTris(i0, i0, del0); updateTris(i0, i1, del1);
          // the vertex's triangles now: appended to the reference lists
          const tc = extraT.length, base0 = refT.length;
          for (let k = 0; k < tc; k++) { refT.push(extraT[k]); refV.push(extraV[k]); }
          tstart[i0] = base0; tcount[i0] = tc;
          break;
        }
        if (start - deletedTris <= target) break;
      }
    }
    // the triangles left, and the vertices they use
    const keep = [], map = new Int32Array(nv).fill(-1), pos = [], src = [];
    for (let t = 0; t < n; t++) if (!TD[t]) keep.push(t);
    const idx = new Uint32Array(keep.length * 3);
    keep.forEach((t, i) => { for (let j = 0; j < 3; j++) { const v = TV[t * 3 + j]; if (map[v] < 0) { map[v] = pos.length / 3; pos.push(VP[v * 3], VP[v * 3 + 1], VP[v * 3 + 2]); } idx[i * 3 + j] = map[v]; } src.push(TS[t]); });
    return { solid: { pos: Float32Array.from(pos), idx }, src: Int32Array.from(src) };
  }

  // ---------- a bas-relief from a depth map (Session 38) ----------
  // A depth map has big jumps where a figure stands in front of a wall: used as it is, the jump takes the whole height
  // and the figure's own shape (a round head) is a flat plateau. As a carver does, the slopes are kept and the jumps
  // tamed: each step between neighbours is limited softly to tau, and the surface is built again from those steps
  // (Poisson's equation, solved coarse to fine with over-relaxation). Returns the relief spread to 0..1.
  function basRelief(f, w, h, strength) {
    const tau = 0.25 / (1 + 10 * Math.max(0, strength)), soft = g => tau * Math.tanh(g / tau);
    // the divergence of the tamed gradient, at full size
    const div = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (x < w - 1) { const g = soft(f[i + 1] - f[i]); div[i] += g; div[i + 1] -= g; }
      if (y < h - 1) { const g = soft(f[i + w] - f[i]); div[i] += g; div[i + w] -= g; }
    }
    // solve sum over neighbours (u_j - u_i) = div_i on a pyramid: the coarse answer starts the finer one
    const levels = []; let lw = w, lh = h, d = div;
    levels.push({ w: lw, h: lh, d });
    while (lw > 40 && lh > 40) {
      const nw = Math.ceil(lw / 2), nh = Math.ceil(lh / 2), nd = new Float32Array(nw * nh);
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) nd[(y >> 1) * nw + (x >> 1)] += d[y * lw + x];      // a cell twice the size: four times the source
      levels.push({ w: nw, h: nh, d: nd }); lw = nw; lh = nh; d = nd;
    }
    let u = null;
    for (let L = levels.length - 1; L >= 0; L--) {
      const { w: W, h: H, d: D } = levels[L], v = new Float32Array(W * H);
      if (u) { const pw = levels[L + 1].w; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) v[y * W + x] = u[(y >> 1) * pw + (x >> 1)]; }
      const iters = L === levels.length - 1 ? 400 : 120, om = 1.85;
      for (let it = 0; it < iters; it++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; let s = 0, n = 0;
        if (x > 0) { s += v[i - 1]; n++; } if (x < W - 1) { s += v[i + 1]; n++; } if (y > 0) { s += v[i - W]; n++; } if (y < H - 1) { s += v[i + W]; n++; }
        v[i] += om * ((s - D[i]) / n - v[i]);
      }
      u = v;
    }
    const sorted = Float32Array.from(u).sort(), lo = sorted[Math.floor(sorted.length * 0.01)], hi = sorted[Math.floor(sorted.length * 0.995)];
    const out = new Float32Array(w * h); for (let i = 0; i < w * h; i++) out[i] = Math.min(1, Math.max(0, (u[i] - lo) / Math.max(1e-6, hi - lo)));
    return out;
  }

  // ---------- QR codes (Session 33) ----------
  // A QR code (ISO/IEC 18004) for a business card: the whole text in the densest mode it fits (digits, the 45
  // upper-case characters, or bytes of UTF-8), the smallest of the 40 versions that holds it at the chosen error
  // correction (L, M, Q or H: 7, 15, 25 or 30% of the code can be lost), and the mask with the lowest penalty.
  // Returns { size, version, ec, mask, dark } (dark: one byte per module, row by row) or null when it is too long.
  const QR_EC = { L: 1, M: 0, Q: 3, H: 2 };
  const QR_ECC_PER_BLOCK = {
    L: [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    M: [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    Q: [0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    H: [0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
  };
  const QR_BLOCKS = {
    L: [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    M: [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    Q: [0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    H: [0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
  };
  const QR_ALNUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  function qrRawModules(v) {                            // modules left for data and error correction
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; }
    return r;
  }
  const qrDataCodewords = (v, ec) => Math.floor(qrRawModules(v) / 8) - QR_ECC_PER_BLOCK[ec][v] * QR_BLOCKS[ec][v];
  function qrAlignment(v) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, out = [6];
    for (let pos = v * 4 + 10; out.length < n; pos -= step) out.splice(1, 0, pos);
    return out;
  }
  function gfMul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function rsDivisor(deg) {
    const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1;
    for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = gfMul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = gfMul(root, 2); }
    return r;
  }
  function rsRemainder(data, div) {
    const r = div.map(() => 0);
    for (const b of data) { const f = b ^ r.shift(); r.push(0); for (let i = 0; i < div.length; i++) r[i] ^= gfMul(div[i], f); }
    return r;
  }
  function utf8Bytes(str) {
    const out = [];
    for (const ch of str) {
      const c = ch.codePointAt(0);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xC0 | c >> 6, 0x80 | c & 63);
      else if (c < 0x10000) out.push(0xE0 | c >> 12, 0x80 | (c >> 6) & 63, 0x80 | c & 63);
      else out.push(0xF0 | c >> 18, 0x80 | (c >> 12) & 63, 0x80 | (c >> 6) & 63, 0x80 | c & 63);
    }
    return out;
  }
  // how far from easy to read a masked code is: long runs, 2 × 2 blocks, finder-like patterns, dark not half
  function qrPenalty(d, n) {
    let p = 0;
    const line = at => {
      let run = 1;
      for (let i = 1; i <= n; i++) {
        if (i < n && at(i) === at(i - 1)) run++;
        else { if (run >= 5) p += run - 2; run = 1; }
      }
      for (let i = 0; i + 7 <= n; i++) {
        if (!(at(i) && !at(i + 1) && at(i + 2) && at(i + 3) && at(i + 4) && !at(i + 5) && at(i + 6))) continue;
        const lightBefore = i >= 4 && !at(i - 1) && !at(i - 2) && !at(i - 3) && !at(i - 4);
        const lightAfter = i + 11 <= n && !at(i + 7) && !at(i + 8) && !at(i + 9) && !at(i + 10);
        if (lightBefore || lightAfter) p += 40;
      }
    };
    for (let y = 0; y < n; y++) line(i => d[y * n + i]);
    for (let x = 0; x < n; x++) line(i => d[i * n + x]);
    for (let y = 0; y + 1 < n; y++) for (let x = 0; x + 1 < n; x++) {
      const c = d[y * n + x]; if (c === d[y * n + x + 1] && c === d[(y + 1) * n + x] && c === d[(y + 1) * n + x + 1]) p += 3;
    }
    let dark = 0; for (let i = 0; i < n * n; i++) dark += d[i];
    return p + 10 * Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n));
  }
  function qrEncode(text, opt) {
    opt = opt || {};
    const ec = Object.prototype.hasOwnProperty.call(QR_EC, opt.ec) ? opt.ec : "M", str = String(text == null ? "" : text);
    // the densest mode the whole text fits in
    const mode = /^[0-9]+$/.test(str) ? 1 : str.length && [...str].every(ch => QR_ALNUM.includes(ch)) ? 2 : 4;
    const bytes = mode === 4 ? utf8Bytes(str) : null, count = bytes ? bytes.length : str.length;
    const payload = mode === 1 ? Math.floor(count / 3) * 10 + [0, 4, 7][count % 3] : mode === 2 ? Math.floor(count / 2) * 11 + (count % 2) * 6 : count * 8;
    const countBits = v => (mode === 1 ? [10, 12, 14] : mode === 2 ? [9, 11, 13] : [8, 16, 16])[v <= 9 ? 0 : v <= 26 ? 1 : 2];
    let version = 0;
    for (let v = Math.min(40, Math.max(1, opt.minVersion | 0)); v <= 40; v++) if (4 + countBits(v) + payload <= qrDataCodewords(v, ec) * 8) { version = v; break; }
    if (!version) return null;
    const bits = [], push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    push(mode, 4); push(count, countBits(version));
    if (mode === 1) for (let i = 0; i < count; i += 3) { const g = str.substr(i, 3); push(+g, g.length * 3 + 1); }
    else if (mode === 2) for (let i = 0; i < count; i += 2) {
      if (i + 1 < count) push(QR_ALNUM.indexOf(str[i]) * 45 + QR_ALNUM.indexOf(str[i + 1]), 11); else push(QR_ALNUM.indexOf(str[i]), 6);
    }
    else for (const b of bytes) push(b, 8);
    const cap = qrDataCodewords(version, ec) * 8;
    push(0, Math.min(4, cap - bits.length)); push(0, (8 - bits.length % 8) % 8);
    for (let pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) push(pad, 8);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) b = b << 1 | bits[i + k]; data.push(b); }
    // error correction, block by block, then the blocks interleaved
    const nb = QR_BLOCKS[ec][version], eccLen = QR_ECC_PER_BLOCK[ec][version], raw = Math.floor(qrRawModules(version) / 8);
    const nShort = nb - raw % nb, shortLen = Math.floor(raw / nb), div = rsDivisor(eccLen), blocks = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const dat = data.slice(k, k + shortLen - eccLen + (i < nShort ? 0 : 1)); k += dat.length;
      const ecc = rsRemainder(dat, div);
      if (i < nShort) dat.push(0);
      blocks.push(dat.concat(ecc));
    }
    const words = [];
    for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - eccLen || j >= nShort) words.push(b[i]); });
    // the fixed patterns: timing, three finders, alignment, format and version information
    const size = version * 4 + 17, dark = new Uint8Array(size * size), fixed = new Uint8Array(size * size);
    const set = (x, y, on) => { dark[y * size + x] = on ? 1 : 0; fixed[y * size + x] = 1; };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && y >= 0 && x < size && y < size) set(x, y, dist !== 2 && dist !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const al = qrAlignment(version), na = al.length;
    for (let i = 0; i < na; i++) for (let j = 0; j < na; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const format = mask => {
      const d = QR_EC[ec] << 3 | mask; let rem = d;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const b = (d << 10 | rem) ^ 0x5412, bit = i => (b >>> i) & 1;
      for (let i = 0; i <= 5; i++) set(8, i, bit(i));
      set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
      for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
      for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
      set(8, size - 8, 1);
    };
    format(0);
    if (version >= 7) {
      let rem = version; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      const vb = version << 12 | rem;
      for (let i = 0; i < 18; i++) { const bit = (vb >>> i) & 1, a = size - 11 + i % 3, b = Math.floor(i / 3); set(a, b, bit); set(b, a, bit); }
    }
    // the data, two columns at a time in a zigzag from the bottom right
    let bi = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fixed[y * size + x] && bi < words.length * 8) { dark[y * size + x] = (words[bi >>> 3] >>> (7 - (bi & 7))) & 1; bi++; }
      }
    }
    const masks = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
      (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const apply = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y * size + x] && masks[m](x, y)) dark[y * size + x] ^= 1; };
    let best = 0, bestP = Infinity;
    for (const m of opt.mask >= 0 && opt.mask < 8 ? [opt.mask | 0] : [0, 1, 2, 3, 4, 5, 6, 7]) {
      apply(m); format(m); const p = qrPenalty(dark, size); if (p < bestP) { bestP = p; best = m; } apply(m);
    }
    apply(best); format(best);
    return { size, version, ec, mask: best, dark, mode: mode === 1 ? "numeric" : mode === 2 ? "alphanumeric" : "byte" };
  }
  // what a business card's QR code says. kind: "link", "vcard" (a contact card, vCard 3.0), "mecard" (a shorter
  // contact card), "wifi", "email", "phone", "sms" or "text"; f holds the fields (name, org, title, phone, email,
  // url, address, note, ssid, password, security, hidden, subject, message, text)
  function qrPayload(kind, f) {
    f = f || {};
    const s = v => String(v == null ? "" : v).trim();
    const vEsc = v => s(v).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
    const bsEsc = v => s(v).replace(/([\\;,:"])/g, "\\$1");
    const tel = v => s(v).replace(/[^\d+*#]/g, "");
    if (kind === "vcard") {
      const words = s(f.name).split(/\s+/).filter(Boolean), last = words.length > 1 ? words.pop() : "", first = words.join(" ");
      // no more than it needs: a shorter text gives the code bigger squares (the empty parts of N and the phone's type go)
      return ["BEGIN:VCARD", "VERSION:3.0", `N:${vEsc(last)};${vEsc(first)}`, `FN:${vEsc(f.name)}`,
        ...(s(f.org) ? [`ORG:${vEsc(f.org)}`] : []), ...(s(f.title) ? [`TITLE:${vEsc(f.title)}`] : []),
        ...(tel(f.phone) ? [`TEL:${tel(f.phone)}`] : []), ...(s(f.email) ? [`EMAIL:${vEsc(f.email)}`] : []),
        ...(s(f.url) ? [`URL:${vEsc(qrLink(f.url))}`] : []), ...(s(f.address) ? [`ADR;TYPE=WORK:;;${vEsc(f.address)};;;;`] : []),
        ...(s(f.note) ? [`NOTE:${vEsc(f.note)}`] : []), "END:VCARD"].join("\r\n");
    }
    if (kind === "mecard") {
      const words = s(f.name).split(/\s+/).filter(Boolean), last = words.length > 1 ? words.pop() : "", first = words.join(" ");
      const note = [s(f.title), s(f.org), s(f.note)].filter(Boolean).join(", ");
      return "MECARD:" + [`N:${last ? bsEsc(last) + "," + bsEsc(first) : bsEsc(first)}`, ...(tel(f.phone) ? [`TEL:${tel(f.phone)}`] : []),
        ...(s(f.email) ? [`EMAIL:${bsEsc(f.email)}`] : []), ...(s(f.url) ? [`URL:${bsEsc(qrLink(f.url))}`] : []),
        ...(s(f.address) ? [`ADR:${bsEsc(f.address)}`] : []), ...(note ? [`NOTE:${bsEsc(note)}`] : [])].join(";") + ";;";
    }
    if (kind === "wifi") {
      const sec = ["WPA", "WEP", "nopass"].includes(f.security) ? f.security : "WPA";
      return `WIFI:T:${sec};S:${bsEsc(f.ssid)};` + (sec === "nopass" ? "" : `P:${bsEsc(f.password)};`) + (f.hidden ? "H:true;" : "") + ";";
    }
    if (kind === "email") return `mailto:${s(f.email)}` + (s(f.subject) ? `?subject=${encodeURIComponent(s(f.subject))}` : "");
    if (kind === "phone") return `tel:${tel(f.phone)}`;
    if (kind === "sms") return `SMSTO:${tel(f.phone)}:${s(f.message)}`;
    if (kind === "text") return s(f.text);
    return qrLink(f.url);
  }
  // a web address as typed ("example.com") made into a link a phone opens
  function qrLink(u) {
    const s = String(u == null ? "" : u).trim();
    return !s || /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s;
  }

  // ---------- cutting with Manifold (Session 32) ----------
  // Manifold (manifold-3d, Apache 2.0) cuts solids: artwork engraved or inlaid into an object, a model cut flat. The
  // app downloads it only when a cut is asked for and passes it in as M; nothing here downloads anything. Its objects
  // live outside JavaScript's memory, so each one is deleted when done with. Every triangle of a cut solid knows where
  // it came from: `from` is -1 for the base and k for cutter k (or the flat face of a cut), `face` the triangle of that
  // solid it lies in.
  function manifoldOf(M, solid, id, inward, keepPieces, faces) {
    const n = solid.idx.length / 3, face = faces || new Uint32Array(n);
    if (!faces) for (let t = 0; t < n; t++) face[t] = t;
    let tv = solid.idx instanceof Uint32Array ? solid.idx : Uint32Array.from(solid.idx);
    if (inward) { tv = Uint32Array.from(tv); for (let t = 0; t < tv.length; t += 3) { const x = tv[t + 1]; tv[t + 1] = tv[t + 2]; tv[t + 2] = x; } }
    const mesh = new M.Mesh({ numProp: 3, vertProperties: solid.pos instanceof Float32Array ? solid.pos : Float32Array.from(solid.pos),
      triVerts: tv, faceID: face, runIndex: Uint32Array.of(0, tv.length), runOriginalID: Uint32Array.of(id) });
    let man = null;
    try { man = new M.Manifold(mesh); }
    catch (e) { try { if (mesh.merge()) man = new M.Manifold(mesh); } catch (e2) { } }   // corners repeated at one place
    if (!man) return null;
    // a solid that faces inward (its triangles wound the other way) is read again the right way out
    if (!inward && man.volume() < 0) { man.delete(); return manifoldOf(M, solid, id, true, keepPieces, faces); }
    // pieces that overlap (eyes set into a head, a floor inside its walls) are joined into one solid first; a cutter's
    // pieces (the letters of a word) never overlap, and joining hundreds of them takes a while
    if (keepPieces) return man;
    const parts = man.decompose();
    if (parts.length > 1) { const u = M.Manifold.union(parts); man.delete(); man = u; }
    parts.forEach(q => q.delete());
    return man;
  }
  function solidOfManifold(man, ids) {
    const m = man.getMesh(), np = m.numProp, vp = m.vertProperties, nv = vp.length / np, pos = new Float32Array(3 * nv);
    for (let v = 0; v < nv; v++) { pos[3 * v] = vp[np * v]; pos[3 * v + 1] = vp[np * v + 1]; pos[3 * v + 2] = vp[np * v + 2]; }
    const idx = Uint32Array.from(m.triVerts), n = idx.length / 3, from = new Int32Array(n).fill(-2), face = Uint32Array.from(m.faceID);
    for (let r = 0; r < m.runOriginalID.length; r++) {
      const k = ids.indexOf(m.runOriginalID[r]), f = k < 0 ? ids.length - 1 : k - 1;
      for (let t = m.runIndex[r] / 3; t < m.runIndex[r + 1] / 3; t++) from[t] = f;
    }
    return { pos, idx, from, face };
  }
  // a solid ready to be cut, kept by the caller for the next cut (reading a big model in is most of the work);
  // null when it is not closed and so cannot be cut. Free it with cutFree.
  function cutBase(M, solid) {
    const id = M.Manifold.reserveIDs(1), man = manifoldOf(M, solid, id);
    return man ? { M, man, id, solid, volume: man.volume() } : null;
  }
  function cutFree(prep) { if (prep && prep.man) { prep.man.delete(); prep.man = null; } }
  // The base with the cutters taken out. A cutter marked keep also comes back as the piece of the base it took out:
  // an inlay, flush with the surface because it is the surface. Where two cutters overlap, the earlier one has it.
  // removed[k]: how much of the base cutter k took (mm³); bad[k]: that cutter is not a closed solid and was left out.
  function cutSolid(prep, cutters) {
    const M = prep.M, live = [], ids = [prep.id], own = x => { live.push(x); return x; };
    try {
      const K = cutters.map(c => {
        const id = M.Manifold.reserveIDs(1); ids.push(id);
        return c && c.solid && c.solid.idx.length ? manifoldOf(M, c.solid, id, false, true) : null;
      });
      K.forEach(k => k && own(k));
      const used = K.filter(Boolean), removed = cutters.map(() => 0), pieces = cutters.map(() => null);
      const bad = cutters.map((c, k) => !!(c && c.solid && c.solid.idx.length) && !K[k]);
      if (!used.length) return { solid: solidOfManifold(prep.man, ids), pieces, removed, bad };
      const all = used.length > 1 ? own(M.Manifold.union(used)) : used[0];
      const rest = own(prep.man.subtract(all));
      // Each piece is cut from the base itself, not from what the cutters took together: that has the cutters' own
      // walls, and cutting along walls that lie exactly on each other is slow (0.8 s rather than 25 ms for a detailed
      // picture). A big model is first cut down to a box round the artwork, so each piece is cut from a small part of it.
      let near = prep.man;
      if (prep.man.numTri() > 20000) {
        const bb = all.boundingBox(), lo = bb.min, hi = bb.max;
        near = own(prep.man.intersect(own(own(M.Manifold.cube({ x: hi[0] - lo[0] + 2, y: hi[1] - lo[1] + 2, z: hi[2] - lo[2] + 2 })).translate({ x: lo[0] - 1, y: lo[1] - 1, z: lo[2] - 1 }))));
      }
      const box = k => { const b = k.boundingBox(); return [b.min, b.max]; }, boxes = K.map(k => k && box(k));
      const meets = (a, b) => a[0][0] <= b[1][0] && b[0][0] <= a[1][0] && a[0][1] <= b[1][1] && b[0][1] <= a[1][1] && a[0][2] <= b[1][2] && b[0][2] <= a[1][2];
      K.forEach((k, i) => {
        if (!k) return;
        let piece = own(near.intersect(k));
        for (let j = 0; j < i; j++) if (K[j] && meets(boxes[i], boxes[j])) piece = own(piece.subtract(K[j]));
        removed[i] = piece.volume();
        if (cutters[i].keep && !piece.isEmpty()) pieces[i] = solidOfManifold(piece, ids);
      });
      return { solid: solidOfManifold(rest, ids), pieces, removed, bad };
    } finally { live.forEach(x => x.delete()); }
  }
  // Everything below height y (along the up axis) cut off, leaving a flat face at y.
  function cutFlat(prep, y) {
    const t = prep.man.trimByPlane({ x: 0, y: 1, z: 0 }, y);      // {x, y, z}: the library only takes [x, y, z] made in its own window
    try { return { solid: solidOfManifold(t, [prep.id]), volume: t.volume() }; } finally { t.delete(); }
  }
  // Solids made by booleans (Session 66): a box's walls, its lid, its openings, in one program for the Manifold library M.
  // prog.out names the solids wanted; each node is { solid, pieces } (a closed solid; pieces: its shells never overlap, so
  // they are not joined first), { ref } (a node of prog.defs, worked out once however often it is used), { union:[…] },
  // { subtract:[from, …] }, { intersect:[…] } or { trim:node, normal:[x, y, z], offset } (what lies on the normal's side of
  // the plane normal · p = offset is kept). Returns { name: { solid, volume } | null }; a solid that is not closed throws,
  // naming its node's `what`.
  function csgRun(M, prog) {
    const live = [], ids = [], memo = new Map(), own = x => { live.push(x); return x; };
    const ev = n => {
      if (!n) return null;
      if (n.ref) { if (!memo.has(n.ref)) memo.set(n.ref, ev(prog.defs[n.ref])); return memo.get(n.ref); }
      if (n.solid) {
        if (!n.solid.idx || !n.solid.idx.length) return null;
        const id = M.Manifold.reserveIDs(1); ids.push(id);
        const m = manifoldOf(M, n.solid, id, false, !!n.pieces);
        if (!m) throw new Error(`${n.what || "a part"} is not a closed solid`);
        return own(m);
      }
      if (n.union) { const l = n.union.map(ev).filter(Boolean); return !l.length ? null : l.length === 1 ? l[0] : own(M.Manifold.union(l)); }
      if (n.subtract) {
        const b = ev(n.subtract[0]); if (!b) return null;
        const l = n.subtract.slice(1).map(ev).filter(Boolean);
        return !l.length ? b : own(b.subtract(l.length === 1 ? l[0] : own(M.Manifold.union(l))));
      }
      if (n.intersect) { const l = n.intersect.map(ev); return l.some(x => !x) ? null : l.reduce((a, b) => own(a.intersect(b))); }
      if (n.trim) { const b = ev(n.trim); return b ? own(b.trimByPlane({ x: n.normal[0], y: n.normal[1], z: n.normal[2] }, n.offset)) : null; }
      throw new Error("unknown step in a solid's program");
    };
    try {
      const out = {};
      for (const [k, n] of Object.entries(prog.out)) { const m = ev(n); out[k] = m && !m.isEmpty() ? { solid: solidOfManifold(m, ids), volume: m.volume() } : null; }
      return out;
    } finally { live.forEach(x => x.delete()); }
  }
  // One solid from overlapping pieces (Session 68, the engine's first step). A part is built as closed shells that may
  // overlap: a post reaching into a wall, letters standing in a plate, a blade in its handle. Shells that meet are
  // joined into one by the Manifold library M, so a file holds no faces inside the plastic and its volume is the
  // plastic's own. Shells that meet nothing pass through untouched (a jigsaw's pieces, a lid beside its box), as does
  // a group that is not closed. Each triangle keeps its paint: a joined triangle takes that of the triangle it came
  // from. Returns { pos, idx, paint, volume, shells, joined, open }: the shells found, how many were joined into
  // others, and how many groups were left as they were for not being closed.
  function joinSolid(M, s) {
    const I = s.idx, P = s.pos, n = I.length / 3, nv = P.length / 3, paint = s.paint || null;
    const same = (shells, open) => ({ pos: P, idx: I, paint, volume: signedVolume(s), shells, joined: 0, open });
    if (!n) return same(0, 0);
    // shells: triangles that share corners
    const up = new Int32Array(nv); for (let v = 0; v < nv; v++) up[v] = v;
    const find = (U, v) => { while (U[v] !== v) { U[v] = U[U[v]]; v = U[v]; } return v; };
    const unite = (U, a, b) => { a = find(U, a); b = find(U, b); if (a !== b) U[b] = a; };
    for (let t = 0; t < I.length; t += 3) { unite(up, I[t], I[t + 1]); unite(up, I[t], I[t + 2]); }
    const shellOf = new Int32Array(nv).fill(-1), tri = new Int32Array(n); let ns = 0;
    for (let t = 0; t < n; t++) { const r = find(up, I[3 * t]); if (shellOf[r] < 0) shellOf[r] = ns++; tri[t] = shellOf[r]; }
    if (ns === 1) return same(1, 0);
    // each shell's box, then groups of shells whose boxes meet, found by a sweep along x
    const B = new Float64Array(6 * ns);
    for (let k = 0; k < ns; k++) { B[6 * k] = B[6 * k + 1] = B[6 * k + 2] = Infinity; B[6 * k + 3] = B[6 * k + 4] = B[6 * k + 5] = -Infinity; }
    for (let i = 0; i < I.length; i++) {
      const k = 6 * tri[(i / 3) | 0], p = 3 * I[i];
      for (let a = 0; a < 3; a++) { const x = P[p + a]; if (x < B[k + a]) B[k + a] = x; if (x > B[k + 3 + a]) B[k + 3 + a] = x; }
    }
    const grp = new Int32Array(ns); for (let k = 0; k < ns; k++) grp[k] = k;
    const eps = 1e-4, order = Array.from({ length: ns }, (_, k) => k).sort((a, b) => B[6 * a] - B[6 * b]);
    let active = [];
    for (const i of order) {
      active = active.filter(j => B[6 * j + 3] >= B[6 * i] - eps);
      for (const j of active)
        if (B[6 * j + 1] <= B[6 * i + 4] + eps && B[6 * i + 1] <= B[6 * j + 4] + eps && B[6 * j + 2] <= B[6 * i + 5] + eps && B[6 * i + 2] <= B[6 * j + 5] + eps) unite(grp, j, i);
      active.push(i);
    }
    const groups = new Map();
    for (let t = 0; t < n; t++) { const g = find(grp, tri[t]); let L = groups.get(g); if (!L) groups.set(g, L = { tris: [], shells: new Set() }); L.tris.push(t); L.shells.add(tri[t]); }
    if (groups.size === ns) return same(ns, 0);
    // the groups of one shell stay as they are; each other group becomes one solid
    const outPos = [], outIdx = [], outFrom = [], live = []; let volume = 0, joined = 0, open = 0, vbase = 0;
    const keep = tris => {
      const map = new Map(), pos = [], idx = new Uint32Array(3 * tris.length);
      tris.forEach((t, k) => { for (let c = 0; c < 3; c++) { const v = I[3 * t + c]; let m = map.get(v); if (m === undefined) { m = map.size; map.set(v, m); pos.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); } idx[3 * k + c] = m; } });
      return { pos: Float32Array.from(pos), idx };
    };
    const add = (sub, from) => {
      outPos.push(sub.pos); const idx = new Uint32Array(sub.idx.length); for (let i = 0; i < idx.length; i++) idx[i] = sub.idx[i] + vbase;
      outIdx.push(idx); outFrom.push(from); vbase += sub.pos.length / 3;
    };
    try {
      for (const L of groups.values()) {
        const sub = keep(L.tris);
        if (L.shells.size === 1) { add(sub, Uint32Array.from(L.tris)); volume += signedVolume(sub); continue; }
        const id = M.Manifold.reserveIDs(1), man = manifoldOf(M, sub, id, false, false, Uint32Array.from(L.tris));
        if (!man) { open++; add(sub, Uint32Array.from(L.tris)); volume += signedVolume(sub); continue; }
        live.push(man);
        const m = solidOfManifold(man, [id]);
        add(m, m.face); volume += man.volume(); joined += L.shells.size - 1;
      }
    } finally { live.forEach(x => x.delete()); }
    let nt = 0, np = 0; outIdx.forEach(x => nt += x.length); outPos.forEach(x => np += x.length);
    const pos = new Float32Array(np), idx = new Uint32Array(nt), out = paint ? new Uint8Array(nt / 3) : null;
    let po = 0, io = 0;
    outPos.forEach((x, k) => {
      pos.set(x, po); idx.set(outIdx[k], io);
      if (out) { const f = outFrom[k]; for (let t = 0; t < f.length; t++) out[io / 3 + t] = paint[f[t]]; }
      po += x.length; io += outIdx[k].length;
    });
    return { pos, idx, paint: out, volume, shells: ns, joined, open };
  }
  // For each triangle of a cut solid, the base triangle whose colour it takes: its own for the base's triangles; for
  // the walls and floor of a cut, or a flat face, that of the base's triangle beside it, spreading in from the edge
  // of the cut one triangle at a time (so a cut's floor takes the colour round its rim)
  function cutSources(cut) {
    const { idx: I, from, face } = cut, n = I.length / 3, src = new Int32Array(n).fill(-1);
    let nv = 0; for (let i = 0; i < I.length; i++) if (I[i] >= nv) nv = I[i] + 1;
    const queue = new Int32Array(n); let head = 0, tail = 0;
    for (let t = 0; t < n; t++) if (from[t] === -1) { src[t] = face[t]; queue[tail++] = t; }
    if (tail === n) return src;
    // the triangle across each edge (3t + k is edge k of triangle t), an edge known by its two corners, lower first
    const seen = new Map(), across = new Int32Array(3 * n).fill(-1);
    for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) {
      const a = I[3 * t + k], b = I[3 * t + (k + 1) % 3], key = a < b ? a * nv + b : b * nv + a, e = seen.get(key);
      if (e === undefined) seen.set(key, 3 * t + k); else { across[3 * t + k] = (e / 3) | 0; across[e] = t; }
    }
    while (head < tail) {
      const t = queue[head++];
      for (let k = 0; k < 3; k++) { const o = across[3 * t + k]; if (o >= 0 && src[o] < 0) { src[o] = src[t]; queue[tail++] = o; } }
    }
    for (let t = 0; t < n; t++) if (src[t] < 0) src[t] = 0;    // a hollow inside, touching nothing of the base
    return src;
  }
  // per-corner data (an imported model's colours: 9 bytes and 6 texture numbers per triangle) carried over to a cut
  // solid: each new corner takes the value at its place in its source triangle
  function cutCorners(cut, src, source, data) {
    const { pos: P, idx: I } = cut, SI = source.idx, SP = source.pos, n = I.length / 3;
    const cc = data.cc ? new Uint8Array(9 * n) : null, uv = data.uv ? new Float32Array(6 * n) : null, texOf = data.texOf ? new Int16Array(n) : null;
    for (let t = 0; t < n; t++) {
      const s = src[t], a = 3 * SI[3 * s], b = 3 * SI[3 * s + 1], c = 3 * SI[3 * s + 2];
      const e0 = [SP[b] - SP[a], SP[b + 1] - SP[a + 1], SP[b + 2] - SP[a + 2]], e1 = [SP[c] - SP[a], SP[c + 1] - SP[a + 1], SP[c + 2] - SP[a + 2]];
      const d00 = e0[0] * e0[0] + e0[1] * e0[1] + e0[2] * e0[2], d01 = e0[0] * e1[0] + e0[1] * e1[1] + e0[2] * e1[2], d11 = e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2], den = d00 * d11 - d01 * d01;
      if (texOf) texOf[t] = data.texOf[s];
      for (let j = 0; j < 3; j++) {
        const p = 3 * I[3 * t + j], e2 = [P[p] - SP[a], P[p + 1] - SP[a + 1], P[p + 2] - SP[a + 2]];
        const d20 = e2[0] * e0[0] + e2[1] * e0[1] + e2[2] * e0[2], d21 = e2[0] * e1[0] + e2[1] * e1[1] + e2[2] * e1[2];
        let v = den > 1e-18 ? (d11 * d20 - d01 * d21) / den : 1 / 3, w = den > 1e-18 ? (d00 * d21 - d01 * d20) / den : 1 / 3;
        v = Math.min(1, Math.max(0, v)); w = Math.min(1 - v, Math.max(0, w)); const u = 1 - v - w;
        if (cc) for (let k = 0; k < 3; k++) cc[9 * t + 3 * j + k] = Math.round(u * data.cc[9 * s + k] + v * data.cc[9 * s + 3 + k] + w * data.cc[9 * s + 6 + k]);
        if (uv) for (let k = 0; k < 2; k++) uv[6 * t + 2 * j + k] = u * data.uv[6 * s + k] + v * data.uv[6 * s + 2 + k] + w * data.uv[6 * s + 4 + k];
      }
    }
    return { cc, uv, texOf };
  }

  /* Steps worked out once (Session 69, the engine's second step: a build redoes only what changed). The heavy raster
     steps every lettered or traced object goes through (distances, outlines, labels, a picture's colours, a relief's
     flattening) are kept by what went into them: the same pixels and settings give the result kept from before, so
     a slider that does not touch the letters (the plate's thickness, a hole, a colour) no longer measures and traces
     them again. A key is the step's name and its arguments, each picture or grid by a 64-bit hash of its bytes (two
     32-bit lanes, murmur-style), the rest as written. Results are handed out as copies, so a caller that changes
     one cannot change what is kept. Small inputs are worked out as before (hashing would cost as much), and the
     store forgets the oldest results past MEMO.max bytes (the page sets it from the device's memory), and a result that
     saves less than MEMO.msPerMB milliseconds per megabyte it takes is not kept. None of these steps changes its inputs (checked when they
     were wrapped), so a kept result is exactly what working it out again would give. */
  const MEMO = { on: true, max: 96e6, min: 40000, minMs: 2, msPerMB: 2, bytes: 0, hits: 0, misses: 0, store: new Map() };
  function hashView(a) {
    // one flat loop with its state in locals (a helper writing to them stops the engine from optimising it: 20x slower)
    // read four bytes at a time (as one little-endian word, however the array is placed, so the same bytes give the same hash)
    const n = a.byteLength, n4 = n >> 2, u8 = new Uint8Array(a.buffer, a.byteOffset, n);
    let h1 = 0x9747b28c ^ n, h2 = 0x85ebca6b ^ Math.imul(n, 31);
    const u32 = a.byteOffset % 4 === 0 && new Uint8Array(new Uint32Array([1]).buffer)[0] === 1 ? new Uint32Array(a.buffer, a.byteOffset, n4) : null;
    for (let i = 0; i < n4; i++) {
      let k = u32 ? u32[i] : u8[4 * i] | (u8[4 * i + 1] << 8) | (u8[4 * i + 2] << 16) | (u8[4 * i + 3] << 24);
      k = Math.imul(k, 0xcc9e2d51); k = (k << 15) | (k >>> 17); k = Math.imul(k, 0x1b873593);
      h1 ^= k; h1 = (h1 << 13) | (h1 >>> 19); h1 = (Math.imul(h1, 5) + 0xe6546b64) | 0;
      h2 = Math.imul(h2 + k, 0x9e3779b1); h2 ^= h2 >>> 15;
    }
    for (let i = n4 * 4; i < n; i++) {
      let k = Math.imul(u8[i] | 0x100, 0xcc9e2d51); k = (k << 15) | (k >>> 17); k = Math.imul(k, 0x1b873593);
      h1 ^= k; h1 = (h1 << 13) | (h1 >>> 19); h1 = (Math.imul(h1, 5) + 0xe6546b64) | 0;
      h2 = Math.imul(h2 + k, 0x9e3779b1); h2 ^= h2 >>> 15;
    }
    h1 ^= h1 >>> 16; h1 = Math.imul(h1, 0x85ebca6b); h1 ^= h1 >>> 13; h2 ^= h2 >>> 13; h2 = Math.imul(h2, 0xc2b2ae35); h2 ^= h2 >>> 16;
    return (h1 >>> 0).toString(36) + "." + (h2 >>> 0).toString(36);
  }
  // an argument as part of a key, and how many numbers it holds (to skip the small ones); null: not to be kept
  function memoKey(v, sz) {
    if (v == null || typeof v === "number" || typeof v === "boolean" || typeof v === "string") return JSON.stringify(v === undefined ? null : v);
    if (ArrayBuffer.isView(v)) { sz.n += v.length; return v.constructor.name + v.length + ":" + hashView(v); }
    if (typeof v === "function") return null;
    if (Array.isArray(v)) { const p = v.map(x => memoKey(x, sz)); return p.includes(null) ? null : "[" + p.join(",") + "]"; }
    if (typeof v === "object") {
      // a picture (ImageData or { width, height, data }): its getters are not its own keys
      if (ArrayBuffer.isView(v.data) && typeof v.width === "number") return "img" + v.width + "x" + v.height + ":" + memoKey(v.data, sz);
      const ks = Object.keys(v).sort(), p = ks.map(k => { const x = memoKey(v[k], sz); return x === null ? null : JSON.stringify(k) + ":" + x; });
      return p.includes(null) ? null : "{" + p.join(",") + "}";
    }
    return null;
  }
  function memoCopy(r, sz) {
    if (ArrayBuffer.isView(r)) { sz.b += r.byteLength; return r.slice(); }
    if (Array.isArray(r)) { sz.b += 8 * r.length; return r.map(x => memoCopy(x, sz)); }
    if (r && typeof r === "object") { const o = {}; for (const k of Object.keys(r)) o[k] = memoCopy(r[k], sz); sz.b += 16; return o; }
    return r;
  }
  function memoized(name, fn) {
    return function (...args) {
      if (!MEMO.on) return fn.apply(this, args);
      const sz = { n: 0, b: 0 }, parts = args.map(a => memoKey(a, sz));
      if (parts.includes(null) || sz.n < MEMO.min) return fn.apply(this, args);
      const key = name + "(" + parts.join("|") + ")", hit = MEMO.store.get(key);
      if (hit) { MEMO.store.delete(key); MEMO.store.set(key, hit); MEMO.hits++; return memoCopy(hit.r, { b: 0 }); }
      const t0 = Date.now(), r = fn.apply(this, args), ms = Date.now() - t0;
      MEMO.misses++;
      // only what took a while to work out is worth its memory (a quick step's copy costs as much as doing it again)
      if (ms < MEMO.minMs) return r;
      const keep = { b: 0 }, kept = memoCopy(r, keep);
      if (keep.b < MEMO.max / 4 && ms >= MEMO.msPerMB * keep.b / 1e6) {
        MEMO.store.set(key, { r: kept, b: keep.b, ms, name }); MEMO.bytes += keep.b;
        for (const [k, e] of MEMO.store) { if (MEMO.bytes <= MEMO.max) break; MEMO.store.delete(k); MEMO.bytes -= e.b; }
      }
      return r;
    };
  }
  function memoClear() { MEMO.store.clear(); MEMO.bytes = 0; MEMO.hits = MEMO.misses = 0; }

  // ---------- loft, sweep and thin shells (Session 83: the core primitives the flower lamp needs) ----------
  const v3sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v3cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const v3dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], v3len = a => Math.hypot(a[0], a[1], a[2]), v3norm = a => { const l = v3len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  // a loop's normal (Newell), and its centre
  function loopNormal(L){ let x = 0, y = 0, z = 0; for (let i = 0; i < L.length; i++){ const p = L[i], q = L[(i + 1) % L.length]; x += (p[1] - q[1]) * (p[2] + q[2]); y += (p[2] - q[2]) * (p[0] + q[0]); z += (p[0] - q[0]) * (p[1] + q[1]); } return [x, y, z]; }
  const loopCentre = L => { const c = [0, 0, 0]; L.forEach(p => { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; }); return c.map(v => v / L.length); };
  // loft: loops of 3D points (each the same count, in order along the loft); the sides between them, and each end closed: a flat
  // cap, or a single point when the end loop has shrunk to one (a petal's tip). Returns a closed, outward solid, or null.
  function loft(loops){
    const n = loops.length; if (n < 2) return null;
    const m = loops[0].length; if (m < 3 || loops.some(L => L.length !== m)) return null;
    const pole = L => L.every(p => v3len(v3sub(p, L[0])) < 1e-9);
    const pos = [], idx = [], start = [];
    loops.forEach((L, i) => { start.push(pos.length / 3); if (pole(L) && (i === 0 || i === n - 1)) pos.push(L[0][0], L[0][1], L[0][2]); else L.forEach(p => pos.push(p[0], p[1], p[2])); });
    const at = (i, j) => (pole(loops[i]) && (i === 0 || i === n - 1)) ? start[i] : start[i] + (j % m);
    const sides = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++){
      const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j);
      if (a !== b && b !== c && a !== c) sides.push(a, b, c);
      if (a !== c && c !== d && a !== d) sides.push(a, c, d);
    }
    // the ends: earcut on the loop seen along its own normal, each turned away from the loft
    const caps = [];
    const cap = (i, out) => {
      const L = loops[i]; if (pole(L)) return;
      const nn = loopNormal(L), ax = nn.map(Math.abs), k = ax[0] >= ax[1] && ax[0] >= ax[2] ? 0 : ax[1] >= ax[2] ? 1 : 2, a1 = (k + 1) % 3, a2 = (k + 2) % 3;
      const flat = []; L.forEach(p => flat.push(p[a1], p[a2]));
      const t = global.earcut(flat, [], 2);
      for (let q = 0; q < t.length; q += 3){
        let A = t[q], B = t[q + 1], C = t[q + 2];
        const nrm = v3cross(v3sub(L[B], L[A]), v3sub(L[C], L[A]));
        if (v3dot(nrm, out) < 0){ const tmp = B; B = C; C = tmp; }
        caps.push(start[i] + A, start[i] + B, start[i] + C);
      }
    };
    const c0 = loopCentre(loops[0]), c1 = loopCentre(loops[1]), cn = loopCentre(loops[n - 1]), cm = loopCentre(loops[n - 2]);
    cap(0, v3sub(c0, c1)); cap(n - 1, v3sub(cn, cm));
    idx.push(...sides, ...caps);
    let solid = { pos:new Float32Array(pos), idx:new Uint32Array(idx) };
    // the sides wound one way from the loops' direction: when the whole is inside out, it is turned (caps and sides alike: the caps
    // were turned to face out, so a mismatch shows as a negative volume only when both agree; check the sides against the caps)
    if (caps.length){
      const sv = { pos:solid.pos, idx:new Uint32Array([...caps]) };
      // a side triangle's normal against the outward direction from the loft's axis at that point
      const i0 = sides[0] !== undefined ? 0 : -1;
      if (i0 === 0){
        const P = j => [pos[sides[j] * 3], pos[sides[j] * 3 + 1], pos[sides[j] * 3 + 2]], A = P(0), B = P(1), C = P(2);
        const nrm = v3cross(v3sub(B, A), v3sub(C, A)), cen = loopCentre(loops[0]), mid = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
        const axis = v3norm(v3sub(loopCentre(loops[1]), cen)), rel = v3sub(mid, cen), radial = v3sub(rel, axis.map(v => v * v3dot(rel, axis)));
        if (v3dot(nrm, radial) < 0) for (let q = 0; q < sides.length; q += 3){ const t = solid.idx[q + 1]; solid.idx[q + 1] = solid.idx[q + 2]; solid.idx[q + 2] = t; }
      }
    }
    if (signedVolume(solid) < 0) for (let q = 0; q < solid.idx.length; q += 3){ const t = solid.idx[q + 1]; solid.idx[q + 1] = solid.idx[q + 2]; solid.idx[q + 2] = t; }
    return solid;
  }
  // sweep: a closed 2D profile [[x, y]] carried along a 3D path, square to it (parallel-transport frames, as sweepTube), each end
  // capped. opts.scale(t) and opts.twist(t) (radians), for t from 0 to 1 along the path, shape it as it goes.
  function sweep(profile, path, opts){
    opts = opts || {}; const n = path.length; if (n < 2 || profile.length < 3) return null;
    let tan = v3norm(v3sub(path[1], path[0])), up = opts.up || (Math.abs(tan[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
    let u = v3norm(v3cross(up, tan)), v = v3cross(tan, u);
    let len = 0; const acc = [0]; for (let i = 1; i < n; i++){ len += v3len(v3sub(path[i], path[i - 1])); acc.push(len); }
    const loops = [];
    for (let i = 0; i < n; i++){
      if (i > 0){ const t2 = v3norm(v3sub(path[Math.min(i + 1, n - 1)], path[i - 1])), d = v3dot(u, t2); u = v3norm([u[0] - t2[0] * d, u[1] - t2[1] * d, u[2] - t2[2] * d]); v = v3cross(t2, u); }
      const t = len > 0 ? acc[i] / len : i / (n - 1), sc = opts.scale ? opts.scale(t) : 1, tw = opts.twist ? opts.twist(t) : 0, ct = Math.cos(tw), st = Math.sin(tw), P = path[i];
      loops.push(profile.map(([x0, y0]) => { const x = (x0 * ct - y0 * st) * sc, y = (x0 * st + y0 * ct) * sc; return [P[0] + u[0] * x + v[0] * y, P[1] + u[1] * x + v[1] * y, P[2] + u[2] * x + v[2] * y]; }));
    }
    return loft(loops);
  }
  // a thin shell from a curved surface f(u, v) → [x, y, z], u and v from 0 to 1 (an open sheet: a petal), thickened along its normal to
  // `thick` in all: centred on the surface (opts.side 0), or all to one side (1 or -1). nu × nv cells. The edges are closed with strips;
  // a row that shrinks to one point (a tip) stays closed. Returns a closed, outward solid.
  function shellSurface(fn, nu, nv, thick, opts){
    opts = opts || {}; nu = Math.max(1, Math.round(nu)); nv = Math.max(1, Math.round(nv));
    const side = Math.max(-1, Math.min(1, +opts.side || 0)), up = thick * (1 + side) / 2, dn = thick * (1 - side) / 2;
    const P = [], N = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i / nu, j / nv));
    const g = (i, j) => P[Math.max(0, Math.min(nv, j)) * (nu + 1) + Math.max(0, Math.min(nu, i))];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++){
      let n = v3cross(v3sub(g(i + 1, j), g(i - 1, j)), v3sub(g(i, j + 1), g(i, j - 1)));
      // where the surface pinches to a point the partials vanish: take the normal a little way in
      for (let k = 1; v3len(n) < 1e-12 && k <= 3; k++){ const jj = j + (j === nv ? -k : k), ii = i + (i === nu ? -k : (i === 0 ? k : 0));
        n = v3cross(v3sub(g(ii + 1, jj), g(ii - 1, jj)), v3sub(g(ii, jj + 1), g(ii, jj - 1))); }
      N.push(v3len(n) < 1e-12 ? [0, 1, 0] : v3norm(n));
    }
    const cnt = (nu + 1) * (nv + 1), pos = new Float32Array(cnt * 6), idx = [];
    for (let k = 0; k < cnt; k++){ const p = P[k], n = N[k];
      pos[k * 3] = p[0] + n[0] * up; pos[k * 3 + 1] = p[1] + n[1] * up; pos[k * 3 + 2] = p[2] + n[2] * up;
      pos[(cnt + k) * 3] = p[0] - n[0] * dn; pos[(cnt + k) * 3 + 1] = p[1] - n[1] * dn; pos[(cnt + k) * 3 + 2] = p[2] - n[2] * dn; }
    const T = (i, j) => j * (nu + 1) + i, B = (i, j) => cnt + T(i, j);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){
      idx.push(T(i, j), T(i + 1, j), T(i + 1, j + 1), T(i, j), T(i + 1, j + 1), T(i, j + 1));
      idx.push(B(i, j), B(i + 1, j + 1), B(i + 1, j), B(i, j), B(i, j + 1), B(i + 1, j + 1));
    }
    // the edge: round the sheet's border in the top's own direction, a strip down to the bottom
    const ring = [];
    for (let i = 0; i < nu; i++) ring.push([i, 0]);
    for (let j = 0; j < nv; j++) ring.push([nu, j]);
    for (let i = nu; i > 0; i--) ring.push([i, nv]);
    for (let j = nv; j > 0; j--) ring.push([0, j]);
    for (let k = 0; k < ring.length; k++){
      const [pi, pj] = ring[k], [qi, qj] = ring[(k + 1) % ring.length];
      idx.push(T(qi, qj), T(pi, pj), B(pi, pj), T(qi, qj), B(pi, pj), B(qi, qj));
    }
    const solid = { pos, idx:new Uint32Array(idx) };
    if (signedVolume(solid) < 0) for (let q = 0; q < solid.idx.length; q += 3){ const t = solid.idx[q + 1]; solid.idx[q + 1] = solid.idx[q + 2]; solid.idx[q + 2] = t; }
    return solid;
  }

  // ---------- the mechanical parts library (Session 82) ----------
  // Every part is a function of its settings. part(key, settings, { clearance }) returns
  //   { key, label, group, settings, solid, connectors, meta }:
  //   solid: closed, outward-facing, in mm, Y up, in the part's own frame, which is also how it prints (its base on y = 0);
  //   connectors: { name: { at:[x, y, z], dir:[unit], up:[unit], kind } }: where another part attaches. dir points out of the
  //     part, the way a mating part comes in; up fixes the turn about dir. snap(A, a, B, b) moves B so its connector b meets A's a;
  //   meta: { bom:[[count, "what"]], orient:[3 × 3, row-major] (the turn for the bed; the identity here: each part is built lying
  //     as it prints), support:false or why, notes:[...] }.
  // clearance (0.2 mm by default, 0 to 1) is added to every fit: pockets, holes, seats. Typical part sizes vary between makers by
  // up to a millimetre: the notes say "check yours", and the fit coupon (Mechanisms) tunes the clearance.
  const PART_CLEARANCE = 0.2;
  // typical sizes, mm: the body's length along its tabs, its width, its height to the case's top; the tabs' span, thickness and the
  // height of their underside; the screw holes' spacing (and the rows' spacing on a big servo), their size and the pilot for the
  // servo's own screws; the shaft's offset from the body's middle, its top's height, the spline's diameter and teeth; the horn
  // screw's clearance
  const PART_SERVOS = {
    SG90:   { label:"SG90 micro servo", L:22.5, W:12.2, H:22.7, span:32.2, tabT:2.5, tabY:15.9, holes:27.6, rows:0, holeD:2.0, pilot:1.6, shaftX:5.35, shaftY:26.5, spline:4.8, teeth:21, hornScrew:2.2 },
    MG90S:  { label:"MG90S metal-gear micro servo", L:22.8, W:12.2, H:22.7, span:32.5, tabT:2.5, tabY:15.9, holes:27.8, rows:0, holeD:2.0, pilot:1.6, shaftX:5.5, shaftY:28.4, spline:4.8, teeth:21, hornScrew:2.2 },
    MG996R: { label:"MG996R standard servo", L:40.7, W:19.7, H:37.0, span:54.5, tabT:2.6, tabY:26.6, holes:49.5, rows:10, holeD:4.6, pilot:3.3, shaftX:10.15, shaftY:42.9, spline:5.8, teeth:25, hornScrew:3.2 },
    DS3218: { label:"DS3218 20 kg digital standard servo", L:40, W:20, H:40.5, span:54.5, tabT:2.6, tabY:28, holes:49.5, rows:10, holeD:4.6, pilot:3.3, shaftX:10, shaftY:46.5, spline:5.8, teeth:25, hornScrew:3.2 }
  };
  const PART_FASTENERS = {
    M2:    { clear:2.4, pilot:1.7, insert:3.2, insertDepth:4, nutAF:4, nutT:1.6, head:3.8, headH:2, csk:4.4 },
    "M2.5":{ clear:2.9, pilot:2.1, insert:3.6, insertDepth:5, nutAF:5, nutT:2, head:4.5, headH:2.5, csk:5.5 },
    M3:    { clear:3.4, pilot:2.5, insert:4.0, insertDepth:5.7, nutAF:5.5, nutT:2.4, head:5.5, headH:3, csk:6.3 }
  };
  const PART_BOARDS = { esp32devkit:{ label:"ESP32 DevKit (38-pin)", w:55, d:28 }, esp32cam:{ label:"ESP32-CAM", w:27, d:40.5 },
    nano:{ label:"Arduino Nano", w:45, d:18 }, promini:{ label:"Arduino Pro Mini", w:33, d:18 } };
  const PART_RINGS = { 12:{ od:37, id:23 }, 16:{ od:44.5, id:31.7 }, 24:{ od:66, id:52.6 } };      // NeoPixel rings, 3.2 mm with their LEDs
  // geometry in the world frame (Y up, Z towards the viewer)
  const pCCW = L => area2(L) > 0 ? L : L.slice().reverse(), pCW = L => area2(L) < 0 ? L : L.slice().reverse();
  // a prism: outline and holes in plan (x, z), from height y0 to y1 (extrudePolysAt takes plan (x, -z))
  const prismXZ = (outer, holes, y0, y1) => extrudePolysAt([{ outer:pCCW(outer.map(([x, z]) => [x, -z])), holes:(holes || []).map(h => pCW(h.map(([x, z]) => [x, -z]))) }], y0, y1);
  // a prism with its profile in the (x, y) plane, from z0 to z1 (towards the viewer)
  const prismXY = (outer, holes, z0, z1) => affineSolid(extrudePolysAt([{ outer:pCCW(outer), holes:(holes || []).map(pCW) }], z0, z1), [1,0,0, 0,0,-1, 0,1,0], [0, 0, 0]);
  // the same with the profile in the (z, y) plane, from x0 to x1 (a profile's first coordinate is z)
  const prismZY = (outer, holes, x0, x1) => affineSolid(prismXY(outer, holes, x0, x1), [0,0,1, 0,1,0, 1,0,0], [0, 0, 0]);
  const pCirc = (r, cx, cz, n) => { n = n || Math.max(16, segsFor(r, 16)); const L = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; L.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } return L; };
  const pRect = (cx, cz, w, d, r) => ringRect(w, d, r || 0, 6).map(([x, z]) => [x + cx, z + cz]);
  const pBox = (x0, x1, y0, y1, z0, z1) => prismXZ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [], y0, y1);
  const pHex = (af, cx, cz) => { const R = af / Math.sqrt(3), L = []; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; L.push([cx + R * Math.cos(a), cz + R * Math.sin(a)]); } return L; };
  const pStadium = (x0, x1, r) => { const L = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + i / 12 * Math.PI; L.push([x1 + r * Math.cos(a), r * Math.sin(a)]); }
    for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 + i / 12 * Math.PI; L.push([x0 + r * Math.cos(a), r * Math.sin(a)]); } return L; };
  const pUnit = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const pConn = (at, dir, up, kind) => ({ at:at.map(v => +v.toFixed(4)), dir:pUnit(dir), up:pUnit(up), kind });
  const pMerge = list => { const l = list.filter(Boolean); return l.length === 1 ? l[0] : mergeSolids(l); };
  const PART_I = [1,0,0, 0,1,0, 0,0,1];
  // the parts: label, group, settings (a number: [default, min, max, step, label]; a choice: { opts, def, label }), build(s, c)
  const PARTS = {
    servoMount: { label:"Servo mount", group:"Servos", settings:{
        servo:{ opts:Object.keys(PART_SERVOS), def:"SG90", label:"Servo" }, thick:[3, 2, 8, 0.5, "Plate thickness (mm)"], margin:[4, 2, 15, 0.5, "Plate margin (mm)"] },
      build(s, c){
        const S = PART_SERVOS[s.servo], T = s.thick, pw = S.span + 2 * s.margin, pd = S.W + 2 * s.margin;
        const holes = [pRect(0, 0, S.L + 2 * c, S.W + 2 * c, 0.6)], xs = [-S.holes / 2, S.holes / 2], zs = S.rows ? [-S.rows / 2, S.rows / 2] : [0];
        xs.forEach(x => zs.forEach(z => holes.push(pCirc(S.pilot / 2, x, z))));
        const solid = prismXZ(pRect(0, 0, pw, pd, 2), holes, 0, T), shaftY = T + (S.shaftY - S.tabY);
        const connectors = { shaft:pConn([S.shaftX, shaftY, 0], [0, 1, 0], [1, 0, 0], "servo shaft"), base:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], "plate underside") };
        xs.forEach((x, i) => zs.forEach((z, j) => { connectors[`screw${i * zs.length + j + 1}`] = pConn([x, T, z], [0, 1, 0], [1, 0, 0], `servo screw (${S.pilot} mm pilot)`); }));
        return { solid, connectors, meta:{ bom:[[1, S.label], [xs.length * zs.length, "screws for its tabs (in the servo's bag)"]], orient:PART_I, support:false,
          notes:[`The servo drops through the pocket and rests on its tabs; its body hangs ${(S.tabY - T).toFixed(1)} mm below the plate.`, "Typical sizes: check yours; the pocket has the clearance on every side."] } };
      } },
    servoHorn: { label:"Servo horn", group:"Servos", settings:{
        servo:{ opts:Object.keys(PART_SERVOS), def:"SG90", label:"Servo" }, arm:[16, 8, 40, 0.5, "Arm length (mm)"], holes:[4, 1, 8, 1, "Holes along the arm"],
        pin:[1.6, 1, 3.4, 0.1, "Hole size (mm)"], thick:[3, 2, 5, 0.5, "Arm thickness (mm)"] },
      build(s, c){
        const S = PART_SERVOS[s.servo], R0 = S.spline / 2 + 2.2, r1 = s.pin / 2 + 2, T = s.thick, hubH = Math.max(T + 1.5, 4.5), depth = Math.min(3.2, hubH - 1);
        // the spline: a toothed hole, a press fit (no clearance: the teeth must bite); the horn screw's clearance above it
        const tip = S.spline / 2 - 0.05, root = tip - 0.35, spline = [];
        for (let i = 0; i < S.teeth * 2; i++){ const a = i / (S.teeth * 2) * Math.PI * 2, r = i % 2 ? root : tip; spline.push([r * Math.cos(a), r * Math.sin(a)]); }
        const armPts = [...pCirc(R0, 0, 0, 40), ...pCirc(r1, s.arm, 0, 24)], arm = convexHull(armPts);
        const pitch = s.holes > 1 ? Math.min(3, (s.arm - R0 - r1) / (s.holes - 1)) : 0, hx = [];
        for (let k = 0; k < s.holes; k++) hx.push(s.arm - k * pitch);
        const armHoles = hx.map(x => pCirc(s.pin / 2 + c / 2, x, 0, 20)), pieces = [];
        pieces.push(prismXZ(arm, [spline, ...armHoles], 0, Math.min(T, depth)));
        if (depth < T) pieces.push(prismXZ(arm, [pCirc(S.hornScrew / 2, 0, 0), ...armHoles], depth - 0.01, T));
        if (depth > T) pieces.push(prismXZ(pCirc(R0, 0, 0, 40), [spline], T - 0.01, depth));
        pieces.push(prismXZ(pCirc(R0, 0, 0, 40), [pCirc(S.hornScrew / 2, 0, 0)], Math.max(T, depth) - 0.01, hubH));
        const connectors = { hub:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], "servo spline") };
        hx.forEach((x, i) => { connectors[`hole${i + 1}`] = pConn([x, T, 0], [0, 1, 0], [1, 0, 0], `rod hole ${s.pin} mm`); });
        return { solid:pMerge(pieces), connectors, meta:{ bom:[[1, "horn screw (in the servo's bag)"]], orient:PART_I, support:false,
          notes:[`${S.teeth} printed teeth for the ${s.servo}'s spline, a press fit: push it on, then the horn screw. If it slips, use the servo's own horn.`] } };
      } },
    hornLink: { label:"Horn-to-rod link", group:"Servos", settings:{
        length:[30, 10, 120, 0.5, "Hole to hole (mm)"], pinA:[1.6, 1, 4, 0.1, "Hole at the horn (mm)"], pinB:[2.0, 1, 4, 0.1, "Hole at the rod (mm)"],
        width:[6, 4, 12, 0.5, "Width (mm)"], thick:[3, 2, 6, 0.5, "Thickness (mm)"] },
      build(s, c){
        const r = Math.max(s.width / 2, Math.max(s.pinA, s.pinB) / 2 + 1.2);
        const solid = prismXZ(pStadium(0, s.length, r), [pCirc(s.pinA / 2 + c / 2, 0, 0, 20), pCirc(s.pinB / 2 + c / 2, s.length, 0, 20)], 0, s.thick);
        return { solid, connectors:{ a:pConn([0, s.thick, 0], [0, 1, 0], [1, 0, 0], `pin ${s.pinA} mm`), b:pConn([s.length, s.thick, 0], [0, 1, 0], [1, 0, 0], `pin ${s.pinB} mm`) },
          meta:{ bom:[[2, "pins or Z-bent wire for the holes"]], orient:PART_I, support:false, notes:["The holes have the clearance, so the pins turn freely."] } };
      } },
    standoff: { label:"Standoff", group:"Fasteners", settings:{
        size:{ opts:Object.keys(PART_FASTENERS), def:"M3", label:"Screw" }, height:[8, 3, 40, 0.5, "Height (mm)"], shape:{ opts:["round","hex"], def:"round", label:"Shape" },
        hole:{ opts:["insert","pilot","clear"], def:"pilot", label:"Hole" } },
      build(s, c){
        const F = PART_FASTENERS[s.size], d = s.hole === "insert" ? F.insert : s.hole === "pilot" ? F.pilot : F.clear + c, od = Math.max(d + 3.2, F.head + 1);
        const out = s.shape === "hex" ? pHex(od, 0, 0) : pCirc(od / 2, 0, 0, 36);
        const solid = prismXZ(out, [pCirc(d / 2, 0, 0, 24)], 0, s.height);
        return { solid, connectors:{ top:pConn([0, s.height, 0], [0, 1, 0], [1, 0, 0], `${s.size} hole`), bottom:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], `${s.size} hole`) },
          meta:{ bom:s.hole === "insert" ? [[1, `${s.size} heat insert`], [1, `${s.size} screw`]] : [[2, `${s.size} screws`]], orient:PART_I, support:false, notes:[] } };
      } },
    fastenerBlock: { label:"Fastener samples", group:"Fasteners", settings:{ size:{ opts:Object.keys(PART_FASTENERS), def:"M3", label:"Screw" }, height:[8, 6, 14, 0.5, "Block height (mm)"] },
      build(s, c){
        // five cells side by side: a clearance hole, a pilot hole, a heat-insert hole (blind, from the top), a hex nut trap (from below)
        // with the clearance hole on through, and a 90° countersink (in 0.2 mm steps: each a 45° overhang)
        const F = PART_FASTENERS[s.size], H = s.height, w = Math.max(10, F.head + 4, F.nutAF * 1.25 + 3), d = w, cells = [];
        const cell = (k, slabs) => { const cx = (k - 2) * w; slabs.forEach(([y0, y1, hole]) => cells.push(prismXZ(pRect(cx, 0, w + 0.02, d), hole ? [hole(cx)] : [], y0, y1))); };
        cell(0, [[0, H, x => pCirc((F.clear + c) / 2, x, 0)]]);
        cell(1, [[0, H, x => pCirc(F.pilot / 2, x, 0)]]);
        cell(2, [[0, H - F.insertDepth, null], [H - F.insertDepth - 0.01, H, x => pCirc(F.insert / 2, x, 0)]]);
        const nt = F.nutT + 0.2; cell(3, [[0, H - nt, x => pCirc((F.clear + c) / 2, x, 0)], [H - nt - 0.01, H, x => pHex(F.nutAF + c, x, 0)]]);   // (from the top: no bridge)
        const sinkD = Math.min(H - 1, (F.csk - F.clear) / 2), n = Math.ceil(sinkD / 0.2), sl = [[0, H - sinkD, x => pCirc((F.clear + c) / 2, x, 0)]];
        for (let i = 0; i < n; i++){ const y0 = H - sinkD + i * 0.2, y1 = Math.min(H, y0 + 0.2), r = (F.clear + c) / 2 + (y0 + y1) / 2 - (H - sinkD); sl.push([y0 - 0.01, y1, x => pCirc(r, x, 0)]); }
        cell(4, sl);
        return { solid:pMerge(cells), connectors:{}, meta:{ bom:[[1, `${s.size} screw, nut and heat insert to try`]], orient:PART_I, support:false,
          notes:["Left to right: clearance hole, pilot hole (self-tapping), heat-insert hole from the top, nut trap from the top (the nut drops in), countersink."] } };
      } },
    boardMount: { label:"Board tray", group:"Electronics", settings:{
        board:{ opts:Object.keys(PART_BOARDS), def:"esp32devkit", label:"Board" }, base:[2, 1.2, 4, 0.2, "Base thickness (mm)"], seat:[4, 1, 12, 0.5, "Board height above the base (mm)"],
        openEnd:{ opts:["none","left","right","both"], def:"right", label:"Open end (for a plug)" }, tabs:{ opts:["none","2","4"], def:"4", label:"Screw tabs (M3)" } },
      build(s, c){
        const B = PART_BOARDS[s.board], g = c + 0.1, rw = 1.6, top = s.base + s.seat + 1.6 + 1.2, iw = B.w + 2 * g, id = B.d + 2 * g, ow = iw + 2 * rw, od = id + 2 * rw, pieces = [];
        const tabX = ow / 2 + 4.5, tabsAt = s.tabs === "4" ? [[-tabX, -od / 2 + 4.5], [tabX, -od / 2 + 4.5], [-tabX, od / 2 - 4.5], [tabX, od / 2 - 4.5]] : s.tabs === "2" ? [[-tabX, 0], [tabX, 0]] : [];
        pieces.push(prismXZ(pRect(0, 0, ow, od, 1.5), [], 0, s.base));
        tabsAt.forEach(([x, z]) => pieces.push(prismXZ(pRect(x - Math.sign(x) * 2.5, z, 14, 9, 2), [pCirc((3.4 + c) / 2, x, z, 24)], 0, s.base)));
        // seats under each corner, then the rim: open on the long sides at a finger gap and at the chosen end (a plug goes in there)
        for (const sx of [-1, 1]) for (const sz of [-1, 1]){ const x = sx * (B.w / 2 - 2.5), z = sz * (B.d / 2 - 2.5); pieces.push(pBox(x - 2.6, x + 2.6, s.base - 0.01, s.base + s.seat, z - 2.6, z + 2.6)); }
        const gapX = Math.min(16, B.w * 0.3), longBar = (z0, z1) => [[-ow / 2, -gapX / 2], [gapX / 2, ow / 2]].forEach(([a, b]) => pieces.push(pBox(a, b, s.base - 0.01, top, z0, z1)));
        longBar(-od / 2, -id / 2 + 0.01); longBar(id / 2 - 0.01, od / 2);
        if (s.openEnd !== "left" && s.openEnd !== "both") pieces.push(pBox(-ow / 2, -iw / 2 + 0.01, s.base - 0.01, top, -od / 2, od / 2));
        if (s.openEnd !== "right" && s.openEnd !== "both") pieces.push(pBox(iw / 2 - 0.01, ow / 2, s.base - 0.01, top, -od / 2, od / 2));
        const connectors = { board:pConn([0, s.base + s.seat, 0], [0, 1, 0], [1, 0, 0], B.label), base:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], "tray underside") };
        if (s.openEnd === "right" || s.openEnd === "both") connectors.portRight = pConn([ow / 2, s.base + s.seat + 1.6, 0], [1, 0, 0], [0, 1, 0], "plug end");
        if (s.openEnd === "left" || s.openEnd === "both") connectors.portLeft = pConn([-ow / 2, s.base + s.seat + 1.6, 0], [-1, 0, 0], [0, 1, 0], "plug end");
        tabsAt.forEach(([x, z], i) => { connectors[`screw${i + 1}`] = pConn([x, 0, z], [0, -1, 0], [1, 0, 0], "M3 clearance"); });
        return { solid:pMerge(pieces), connectors, meta:{ bom:[[1, B.label], ...(tabsAt.length ? [[tabsAt.length, "M3 screws for the tray"]] : [])], orient:PART_I, support:false,
          notes:["The board drops in onto its corner seats; the rim stands 1.2 mm above it. A plug reaches the open end (nothing in its way)."] } };
      } },
    usbcPanel: { label:"USB-C panel", group:"Electronics", settings:{ wall:[2, 1.2, 4, 0.1, "Panel thickness (mm)"], margin:[4, 3, 12, 0.5, "Margin (mm)"], screws:{ opts:["none","2"], def:"2", label:"Screw holes (M2)" } },
      build(s, c){
        const cw = 9.2 + 2 * c, ch = 3.4 + 2 * c, sx = cw / 2 + s.margin + (s.screws === "2" ? 3 : 0), pw = 2 * sx + (s.screws === "2" ? 7 : 0), pd = ch + 2 * s.margin;
        const holes = [pRect(0, 0, cw, ch, 1.6 + c)]; if (s.screws === "2") holes.push(pCirc(1.2 + c / 2, -sx, 0, 20), pCirc(1.2 + c / 2, sx, 0, 20));
        return { solid:prismXZ(pRect(0, 0, pw, pd, 1.5), holes, 0, s.wall), connectors:{ port:pConn([0, s.wall, 0], [0, 1, 0], [1, 0, 0], "USB-C socket"), back:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], "panel back") },
          meta:{ bom:s.screws === "2" ? [[2, "M2 screws"]] : [], orient:PART_I, support:false, notes:["The cut-out takes a USB-C plug's 8.3 × 2.5 mm shell with room round it."] } };
      } },
    strainRelief: { label:"Cable strain relief", group:"Electronics", settings:{ cable:[5, 2, 12, 0.1, "Cable (mm)"], panel:[2, 1, 5, 0.1, "Wall it goes through (mm)"], boot:[12, 6, 30, 0.5, "Boot length (mm)"] },
      build(s, c){
        // a boot turned on its axis: a flange outside the wall, a neck through it (the wall's hole: neck + clearance), a lip that stops
        // it pulling back, and a tapering boot that grips the cable (its bore 0.3 mm under the cable)
        const bore = Math.max(0.6, s.cable / 2 - 0.15), neck = s.cable / 2 + 1.6, fl = neck + 2.5, ft = 1.6, L = s.boot;
        const prof = [[bore, 0], [fl, 0], [fl, ft], [neck, ft], [neck, ft + s.panel + c], [neck + 0.5, ft + s.panel + c + 0.5], [neck, ft + s.panel + c + 1.0], [Math.max(bore + 0.8, neck - 0.6), ft + s.panel + 1 + L], [bore, ft + s.panel + 1 + L]];
        return { solid:revolveLoop(prof, 48), connectors:{ wall:pConn([0, ft, 0], [0, 1, 0], [1, 0, 0], `wall hole ${(2 * neck + c).toFixed(1)} mm`), cable:pConn([0, ft + s.panel + 1 + L, 0], [0, 1, 0], [1, 0, 0], `cable ${s.cable} mm`) },
          meta:{ bom:[], orient:PART_I, support:false, notes:[`Drill or cut the wall's hole ${(2 * neck + c).toFixed(1)} mm. Thread it on the cable before soldering; print in TPU for a soft boot.`] } };
      } },
    ventPanel: { label:"Vent panel", group:"Electronics", settings:{ w:[40, 15, 150, 1, "Width (mm)"], h:[30, 10, 150, 1, "Height (mm)"], thick:[2, 1.2, 4, 0.1, "Thickness (mm)"],
        slot:[2, 1, 5, 0.1, "Slot width (mm)"], pitch:[4, 2.5, 10, 0.1, "Slot pitch (mm)"], border:[3, 2, 10, 0.5, "Border (mm)"] },
      build(s){
        const n = Math.max(1, Math.floor((s.h - 2 * s.border - s.slot) / Math.max(s.pitch, s.slot + 1.2)) + 1), holes = [], len = s.w - 2 * s.border;
        for (let i = 0; i < n; i++){ const z = -((n - 1) * Math.max(s.pitch, s.slot + 1.2)) / 2 + i * Math.max(s.pitch, s.slot + 1.2); if (len > s.slot) holes.push(pStadium(-len / 2 + s.slot / 2, len / 2 - s.slot / 2, s.slot / 2).map(([x, zz]) => [x, zz + z])); }
        return { solid:prismXZ(pRect(0, 0, s.w, s.h, 2), holes, 0, s.thick), connectors:{ face:pConn([0, s.thick, 0], [0, 1, 0], [1, 0, 0], "vent face") },
          meta:{ bom:[], orient:PART_I, support:false, notes:[`${n} slots, ${(n * len * s.slot).toFixed(0)} mm² open.`] } };
      } },
    ledRing: { label:"NeoPixel ring holder", group:"Lights", settings:{ ring:{ opts:["12","16","24"], def:"12", label:"LEDs in the ring" }, base:[1.6, 1, 4, 0.1, "Base (mm)"],
        wall:[1.6, 1.2, 3, 0.1, "Wall (mm)"], window:{ opts:["open","closed"], def:"open", label:"Middle" } },
      build(s, c){
        const R = PART_RINGS[s.ring], ro = R.od / 2 + c, wo = ro + s.wall, ri = R.id / 2 - c, depth = 3.2 + c, pieces = [];
        pieces.push(prismXZ(pCirc(wo, 0, 0, 72), s.window === "open" ? [pCirc(Math.max(2, ri - 3), 0, 0, 64)] : [], 0, s.base));
        // the outer wall, a C with a 5 mm gap for the wires; a short ring inside that centres it
        const gap = 2.5 / wo, Cs = [], n = 64;
        for (let i = 0; i <= n; i++){ const a = gap + i / n * (Math.PI * 2 - 2 * gap); Cs.push([wo * Math.cos(a), wo * Math.sin(a)]); }
        for (let i = n; i >= 0; i--){ const a = gap + i / n * (Math.PI * 2 - 2 * gap); Cs.push([(ro - 0.01) * Math.cos(a), (ro - 0.01) * Math.sin(a)]); }
        pieces.push(prismXZ(Cs, [], s.base - 0.01, s.base + depth));
        pieces.push(prismXZ(pCirc(ri, 0, 0, 64), [pCirc(Math.max(1.5, ri - 1.2), 0, 0, 64)], s.base - 0.01, s.base + 1.6));
        return { solid:pMerge(pieces), connectors:{ ring:pConn([0, s.base, 0], [0, 1, 0], [1, 0, 0], `${s.ring}-LED ring`), back:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], "holder back"),
            wires:pConn([wo, s.base + 1.6, 0], [1, 0, 0], [0, 1, 0], "wire gap") },
          meta:{ bom:[[1, `NeoPixel ring, ${s.ring} LEDs (${R.od} mm)`]], orient:PART_I, support:false, notes:["Typical ring sizes: check yours. The gap in the wall is for its three wires."] } };
      } },
    led5Holder: { label:"5 mm LED bezel", group:"Lights", settings:{ led:{ opts:["3","5"], def:"5", label:"LED (mm)" }, panel:[2, 1, 6, 0.1, "Panel thickness (mm)"] },
      build(s, c){
        // turned: a flange on the bed, a neck through the panel, the LED pushed in from behind until its rim meets the shoulder
        const d = +s.led, rim = d + 0.8, bore = d / 2 + c / 2, cb = rim / 2 + c / 2, neck = cb + 1.0, fl = neck + 2, ft = 1.2, L = ft + s.panel + 1.5;
        const prof = [[bore, 0], [fl, 0], [fl, ft], [neck, ft], [neck, L], [cb, L], [cb, L - 1.2], [bore, L - 1.2]];
        return { solid:revolveLoop(prof, 40), connectors:{ front:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], `${d} mm LED`), panel:pConn([0, ft, 0], [0, 1, 0], [1, 0, 0], `panel hole ${(2 * neck + c).toFixed(1)} mm`) },
          meta:{ bom:[[1, `${d} mm LED`]], orient:PART_I, support:false, notes:[`The panel's hole: ${(2 * neck + c).toFixed(1)} mm. A drop of glue holds it.`] } };
      } },
    ledFilament: { label:"LED filament holder", group:"Lights", settings:{ length:[38, 20, 300, 1, "Filament length (mm)"], dia:[2, 1, 4, 0.1, "Filament size (mm)"], height:[10, 4, 40, 0.5, "Height (mm)"] },
      build(s, c){
        // a strip with a post at each end; each post has a hole the filament's end goes into, and a slot below it for its wire
        const L = s.length, w = 8, hb = 1.6, ph = s.height + s.dia / 2 + c + 2, pieces = [pBox(-L / 2 - 4, L / 2 + 4, 0, hb, -w / 2, w / 2)];
        for (const sx of [-1, 1]){
          const x0 = sx < 0 ? -L / 2 - 4 : L / 2 - 1, x1 = x0 + 5;
          pieces.push(prismZY([[-w / 2, hb - 0.01], [w / 2, hb - 0.01], [w / 2, ph], [-w / 2, ph]], [pCirc(s.dia / 2 + c, 0, s.height, 20).map(([z, y]) => [z, y])], x0, x1));
        }
        return { solid:pMerge(pieces), connectors:{ endA:pConn([-L / 2, s.height, 0], [1, 0, 0], [0, 1, 0], "filament end"), endB:pConn([L / 2, s.height, 0], [-1, 0, 0], [0, 1, 0], "filament end") },
          meta:{ bom:[[1, `LED filament, ${L} mm`]], orient:PART_I, support:false, notes:["The holes are small bridges at their tops: they print without support."] } };
      } },
    diffuser: { label:"Diffuser", group:"Lights", settings:{ shape:{ opts:["dome","flat"], def:"dome", label:"Shape" }, dia:[60, 20, 160, 1, "Diameter (mm)"], skirt:[10, 0, 80, 0.5, "Straight part (mm)"],
        wall:[1, 0.6, 3, 0.1, "Wall (mm)"], lip:[2, 0, 6, 0.5, "Press-fit lip (mm)"] },
      build(s, c){
        // the dome: a straight skirt, a quarter of a sphere up to 45°, then a 45° cone to the top: never shallower than 45°, so it
        // prints without support; the wall the same thickness all over (0.8 to 1.2 mm glows in white PETG or PLA)
        // one turned outline, the lip and all (so the print check sees no hidden faces): the lip a ring under the rim 0.8 mm in from its
        // outside (it presses into a tube that size), stepping out to the rim steeper than 45°
        const R = s.dia / 2, w = s.wall, step = 0.8 + c, L = s.lip, li = Math.max(1, R - 2 * w - 0.6), prof = [];
        let base = [0, 0, 0];
        if (s.shape === "flat"){
          // printed disc-down, the lip standing up on it (nothing hangs)
          if (L > 0){ prof.push([0, 0], [R, 0], [R, w], [R - step, w], [R - step, w + L], [li, w + L], [li, w], [0, w]); base = [0, w + L, 0]; }
          else prof.push([0, 0], [R, 0], [R, w], [0, w]);
        } else {
          const lt = L > 0 ? 1.25 * step : 0, y0 = L, Hs = Math.max(s.skirt, lt + 0.2), out = [], inn = [];
          const t1 = 40 * Math.PI / 180, k = Math.sin(t1) + Math.cos(t1) * Math.tan(50 * Math.PI / 180);
          for (let i = 0; i <= 12; i++){ const t = i / 12 * t1; out.push([R * Math.cos(t), y0 + Hs + R * Math.sin(t)]); inn.push([(R - w) * Math.cos(t), y0 + Hs + (R - w) * Math.sin(t)]); }
          if (L > 0) prof.push([li, 0], [R - step, 0], [R - step, L], [R, L + lt]); else prof.push([R, 0]);
          prof.push(...out, [0, y0 + Hs + R * k], [0, y0 + Hs + (R - w) * k], ...inn.reverse());
          if (L > 0) prof.push([R - w, L + lt], [li, L + lt]); else prof.push([R - w, 0]);
        }
        const solid = revolveLoop(prof, Math.max(64, segsFor(R, 64)));
        return { solid, connectors:{ base:pConn(base, s.shape === "flat" && L > 0 ? [0, 1, 0] : [0, -1, 0], [1, 0, 0], `rim ${s.dia} mm`) },
          meta:{ bom:[], orient:PART_I, support:false, notes:[s.shape === "dome" ? "Never shallower than 50°: no support. Print in white or clear PETG or PLA." : "A flat disc, printed disc-down; its lip presses into a tube of its size."] } };
      } }
  };
  // ---------- the parts library, second part (Session 82): hinges, linkages, gears, fits, couplers, a spring, fan mounts ----------
  // travel calculators (degrees and mm). A four-bar: ground g (input pivot at 0, output pivot at (g, 0)), crank a, coupler b,
  // rocker c; the crank turned to `deg` from the ground line, the rocker's angle from the ground line on the open branch, or
  // null where the links cannot close. A crank-slider: crank a, rod b, slider offset e: the slider's distance from the crank pivot.
  function fourBarAngle(g, a, b, c, deg){
    const t = deg * Math.PI / 180, Ax = a * Math.cos(t), Ay = a * Math.sin(t), dx = g - Ax, dy = -Ay, d = Math.hypot(dx, dy);
    if (d > b + c + 1e-9 || d < Math.abs(b - c) - 1e-9 || d < 1e-12) return null;      // (touching counts: the links in a line)
    const k = (b * b - c * c + d * d) / (2 * d), h = Math.sqrt(Math.max(0, b * b - k * k)), mx = Ax + dx * k / d, my = Ay + dy * k / d;
    const Bx = mx - dy * h / d, By = my + dx * h / d;                                  // the open branch: B above the line from A to the output pivot
    return Math.atan2(By, Bx - g) * 180 / Math.PI;
  }
  const crankSliderX = (a, b, e, deg) => { const t = deg * Math.PI / 180, q = b * b - (a * Math.sin(t) - e) ** 2; return q < 0 ? null : a * Math.cos(t) + Math.sqrt(q); };
  // An over-centre crank-slider (Session 85, the flower lamp): crank a, rod b, the slider's line offset e from the crank pivot,
  // chosen so the two dead centres (crank and rod in a line, stretched out and folded) are 180 − 2·over degrees apart. A servo
  // sweeping 180° then turns `over` degrees past each dead centre onto a stop, and the slider holds itself there with the
  // servo off: any push or pull on it only turns the crank further into its stop, or back to the dead centre where the rod is
  // straight. Gives { e, top, bottom } (the crank angles of the dead centres, degrees, with crankSliderX's convention: the
  // slider at its farthest at `top`), { start, end } (the servo's ends, `over` past them), the stroke, and the slider's
  // position at the ends (a hair short of the dead centres: the over-centre's loss, under 0.1 mm here).
  function overCentre(a, b, over){
    over = Math.max(0, Math.min(15, +over || 0));
    if (!(a > 0) || !(b > a)) return null;
    const gap = e => Math.PI + Math.asin(e / (b - a)) - Math.asin(e / (b + a)), want = Math.PI - 2 * over * Math.PI / 180;
    let lo = -(b - a) * 0.999, hi = 0;
    if (gap(lo) > want) return null;                                                   // (not reachable with these lengths)
    for (let i = 0; i < 80; i++){ const m = (lo + hi) / 2; if (gap(m) > want) hi = m; else lo = m; }
    const e = (lo + hi) / 2, top = Math.asin(e / (b + a)) * 180 / Math.PI, bottom = 180 + Math.asin(e / (b - a)) * 180 / Math.PI;
    const xTop = crankSliderX(a, b, e, top), xBottom = crankSliderX(a, b, e, bottom);
    return { e, top, bottom, start:top - over, end:bottom + over, stroke:xTop - xBottom, xTop, xBottom,
      xStart:crankSliderX(a, b, e, top - over), xEnd:crankSliderX(a, b, e, bottom + over), over };
  }
  // A petal's lever (Session 85): the petal pivots at the origin of its own radial plane (r out from the flower's axis, y up), at
  // angle `deg` from upright (+ outwards). An arm of length `arm` leaves the pivot inwards, `down` degrees below level when the
  // petal is at `closed`; a link of length `link` hangs from the arm's end to the hub, straight down when closed. Raising the
  // hub by `rise` pushes the arm's end up and opens the petal: gives the petal's angle (degrees), or null past where it can reach.
  // petalArm(…) finds the arm length that opens to `open` degrees at a rise of `stroke`.
  function petalAngle(rise, o){
    const D = Math.PI / 180, ac = o.closed * D, wc = [-Math.cos(o.down * D), -Math.sin(o.down * D)], Q = [o.arm * wc[0], o.arm * wc[1]];
    const H = [Q[0], rise + Q[1] - o.link];
    const f = t => { const c = Math.cos(t - ac), s = Math.sin(t - ac), w = [wc[0] * c + wc[1] * s, -wc[0] * s + wc[1] * c];
      return (o.arm * w[0] - H[0]) ** 2 + (o.arm * w[1] - H[1]) ** 2 - o.link * o.link; };
    if (Math.abs(rise) < 1e-12) return o.closed;
    let prev = ac, fp = f(ac);
    for (let t = ac + 0.25 * D; t < ac + 150 * D; t += 0.25 * D){
      const fv = f(t);
      if (fv === 0) return t / D;
      if (Math.sign(fv) !== Math.sign(fp)){ let lo = prev, hi = t; for (let i = 0; i < 50; i++){ const m = (lo + hi) / 2; if (Math.sign(f(m)) === Math.sign(fp)) lo = m; else hi = m; } return (lo + hi) / 2 / D; }
      prev = t; fp = fv;
    }
    return null;
  }
  function petalArm(stroke, o){
    let lo = 1, hi = 80;
    for (let i = 0; i < 60; i++){ const m = (lo + hi) / 2, a = petalAngle(stroke, Object.assign({}, o, { arm:m })); if (a === null || a > o.open) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  // a servo sweeping `sweep` degrees from `start`: the output at each 15° (and the ends), its range, and whether it ever jams
  function partTravel(kind, d){
    const rows = [], n = Math.max(2, Math.ceil(d.sweep / 15));
    for (let i = 0; i <= n; i++){
      const s = i / n * d.sweep, a = d.start + s;
      const out = kind === "slider" ? crankSliderX(d.a, d.b, d.e || 0, a) : fourBarAngle(d.g, d.a, d.b, d.c, a);
      rows.push([+s.toFixed(1), out === null ? null : +out.toFixed(2)]);
    }
    const ok = rows.every(r => r[1] !== null), vals = rows.map(r => r[1]).filter(v => v !== null);
    return { input:"servo angle (°)", output:kind === "slider" ? "slider position (mm)" : "output angle (°)", rows, ok,
      min:vals.length ? Math.min(...vals) : null, max:vals.length ? Math.max(...vals) : null, stroke:vals.length ? +(Math.max(...vals) - Math.min(...vals)).toFixed(2) : 0 };
  }
  // a flat link with a hole at each end (hole to hole `len`), lying from (x0, z0) along x, as prism pieces from y0 to y1
  const pLink = (x0, z0, len, w, pin, c, y1) => prismXZ(pStadium(0, len, w / 2).map(([x, z]) => [x + x0, z + z0]), [pCirc(pin / 2 + c / 2, x0, z0, 20), pCirc(pin / 2 + c / 2, x0 + len, z0, 20)], 0, y1);
  // a teardrop hole for a horizontal axis printed lying down, in the (z, y) plane: a circle with a 45° point upwards
  const pTear = (r, cz, cy) => { const L = []; for (let i = 0; i <= 18; i++){ const a = -Math.PI / 4 + i / 18 * (Math.PI * 1.5) + Math.PI; L.push([cz + r * Math.cos(a + Math.PI), cy + r * Math.sin(a + Math.PI)]); }
    L.push([cz, cy + r * Math.SQRT2]); return L; };
  const PART_BEARINGS = { "608":{ id:8, od:22, w:7 }, "623":{ id:3, od:10, w:4 }, "625":{ id:5, od:16, w:5 }, "688":{ id:8, od:16, w:5 } };
  const PART_FANS = { 40:{ hole:32, screw:3.4 }, 60:{ hole:50, screw:3.4 }, 80:{ hole:71.5, screw:4.4 } };
  // a shaft's bore in the (x, z) plan: round, or a D (flat 0.5 mm in) facing +x
  const pBore = (kind, c) => { const D = /^D/.test(kind), r = (+String(kind).replace(/^D/, "") + c) / 2, L = [];
    for (let i = 0; i < 48; i++){ const a = i / 48 * Math.PI * 2; let x = r * Math.cos(a), z = r * Math.sin(a); if (D && x > r - 0.5) x = r - 0.5; L.push([x, z]); } return L; };
  Object.assign(PARTS, {
    pinHinge: { label:"Pin hinge", group:"Hinges", settings:{ length:[40, 15, 150, 1, "Length (mm)"], leaf:[15, 6, 50, 0.5, "Leaf width (mm)"], thick:[2.4, 1.6, 5, 0.2, "Leaf thickness (mm)"],
        knuckles:[5, 3, 11, 2, "Knuckles"], pin:[1.75, 1, 4, 0.05, "Pin (mm)"], style:{ opts:["filament pin","print in place"], def:"filament pin", label:"Pin" } },
      build(s, c){
        // both leaves flat and open, printed as they will be used (180° open): the knuckles along x on the axis (z = 0, y = kd / 2),
        // each knuckle 0.4 mm from the next. A filament pin: every knuckle has a teardrop hole (pin + clearance). Printed in
        // place: leaf A's knuckles carry a solid pin through leaf B's, whose holes have the clearance round it
        const n = Math.max(3, Math.round(s.knuckles) | 1), kd = Math.max(s.thick * 2, s.pin + 2.4), ag = 0.4, seg = (s.length - (n - 1) * ag) / n, pieces = [];
        const inPlace = s.style === "print in place", rp = s.pin / 2, rh = rp + (inPlace ? c : c / 2), y0 = kd / 2;
        for (let k = 0; k < n; k++){
          const x0 = -s.length / 2 + k * (seg + ag), x1 = x0 + seg, A = k % 2 === 0;
          const knuckle = pCirc(kd / 2, 0, y0, 32), hole = A && inPlace ? null : pTear(rh, 0, y0);
          pieces.push(prismZY(knuckle, hole ? [hole] : [], x0, x1));
          // its leaf, from the knuckle's side out to the leaf's edge (A towards -z, B towards +z), on the bed
          const zs = A ? [-s.leaf, -kd / 2 + 0.2] : [kd / 2 - 0.2, s.leaf];
          pieces.push(prismZY([[zs[0], 0], [zs[1], 0], [zs[1], s.thick], [zs[0], s.thick]], [], x0, x1));
        }
        // the leaves run the hinge's whole length outside the knuckles
        pieces.push(pBox(-s.length / 2, s.length / 2, 0, s.thick, -s.leaf, -kd / 2 - 0.4));
        pieces.push(pBox(-s.length / 2, s.length / 2, 0, s.thick, kd / 2 + 0.4, s.leaf));
        if (inPlace) pieces.push(prismZY(pCirc(rp, 0, y0, 24), [], -s.length / 2 + 0.01, s.length / 2 - 0.01));
        return { solid:pMerge(pieces), connectors:{ axis:pConn([0, y0, 0], [1, 0, 0], [0, 1, 0], "hinge axis"), leafA:pConn([0, 0, -s.leaf / 2 - kd / 4], [0, -1, 0], [1, 0, 0], "leaf A"), leafB:pConn([0, 0, s.leaf / 2 + kd / 4], [0, -1, 0], [1, 0, 0], "leaf B") },
          meta:{ bom:inPlace ? [] : [[1, `${s.pin} mm pin (a piece of filament), ${s.length} mm`]], orient:PART_I, support:false,
            notes:[inPlace ? `Printed in one piece: break it free by turning it once. ${c} mm round the pin.` : "Push the filament through all the knuckles and trim it flush; a drop of glue at one end holds it.", "The holes are teardrops pointing up: no support."] } };
      } },
    livingHinge: { label:"Living hinge (PETG)", group:"Hinges", settings:{ width:[30, 8, 150, 1, "Width (mm)"], leaf:[20, 5, 80, 0.5, "Each side (mm)"], thick:[3, 1.5, 8, 0.1, "Thickness (mm)"],
        web:[0.5, 0.3, 1, 0.05, "Hinge web (mm)"], span:[2, 1, 5, 0.1, "Hinge length (mm)"] },
      build(s){
        // two plates joined by a thin web on the bed: in PETG or PP it bends many times; the plates' ends step back at 45° over it
        const h = s.span / 2, prof = [[-s.leaf - h, 0], [s.leaf + h, 0], [s.leaf + h, s.thick], [h + s.thick - s.web, s.thick], [h, s.web], [-h, s.web], [-h - s.thick + s.web, s.thick], [-s.leaf - h, s.thick]];
        return { solid:prismXY(prof, [], -s.width / 2, s.width / 2), connectors:{ axis:pConn([0, s.web / 2, 0], [0, 0, 1], [0, 1, 0], "bend line"), a:pConn([-s.leaf / 2 - h, 0, 0], [0, -1, 0], [1, 0, 0], "side A"), b:pConn([s.leaf / 2 + h, 0, 0], [0, -1, 0], [1, 0, 0], "side B") },
          meta:{ bom:[], orient:PART_I, support:false, notes:[`A ${s.web} mm web: print in PETG or PP, two layers; flex it a few times when it comes off the bed.`] } };
      } },
    pushRod: { label:"Push rod (with its travel)", group:"Linkages", settings:{ horn:[10, 5, 30, 0.5, "Horn hole radius (mm)"], length:[40, 10, 200, 0.5, "Rod, hole to hole (mm)"],
        lever:[15, 5, 60, 0.5, "Output lever radius (mm)"], ground:[40, 10, 200, 0.5, "Servo shaft to output pivot (mm)"], start:[30, 0, 180, 1, "Servo start (°)"], sweep:[90, 10, 180, 1, "Servo travel (°)"],
        pin:[1.6, 1, 4, 0.1, "Pins (mm)"], thick:[3, 2, 6, 0.5, "Thickness (mm)"] },
      build(s, c){
        const tr = partTravel("fourbar", { g:s.ground, a:s.horn, b:s.length, c:s.lever, start:s.start, sweep:s.sweep }), w = Math.max(5, s.pin + 3);
        return { solid:pLink(0, 0, s.length, w, s.pin, c, s.thick), connectors:{ horn:pConn([0, s.thick, 0], [0, 1, 0], [1, 0, 0], `pin ${s.pin} mm`), lever:pConn([s.length, s.thick, 0], [0, 1, 0], [1, 0, 0], `pin ${s.pin} mm`) },
          meta:{ bom:[[2, `pins ${s.pin} mm`]], orient:PART_I, support:false, travel:tr,
            notes:[tr.ok ? `The output turns ${tr.min}° to ${tr.max}° (${tr.stroke}° in all) over the servo's ${s.sweep}°.` : "Somewhere in the servo's travel the links can't reach: it would jam. Lengthen the rod or shorten the travel."] } };
      } },
    fourBar: { label:"Four-bar linkage", group:"Linkages", settings:{ ground:[50, 10, 200, 0.5, "Ground, pivot to pivot (mm)"], crank:[15, 5, 80, 0.5, "Crank (mm)"], coupler:[50, 10, 200, 0.5, "Coupler (mm)"],
        rocker:[35, 5, 150, 0.5, "Rocker (mm)"], start:[30, 0, 180, 1, "Servo start (°)"], sweep:[120, 10, 180, 1, "Servo travel (°)"], pin:[3, 1, 5, 0.1, "Pins (mm)"], thick:[3, 2, 6, 0.5, "Thickness (mm)"] },
      build(s, c){
        const tr = partTravel("fourbar", { g:s.ground, a:s.crank, b:s.coupler, c:s.rocker, start:s.start, sweep:s.sweep }), w = Math.max(6, s.pin + 3.2), dz = w + 4;
        const pieces = [pLink(0, -dz, s.crank, w, s.pin, c, s.thick), pLink(0, 0, s.coupler, w, s.pin, c, s.thick), pLink(0, dz, s.rocker, w, s.pin, c, s.thick)];
        const L = [s.ground, s.crank, s.coupler, s.rocker].sort((p, q) => p - q), grashof = L[0] + L[3] <= L[1] + L[2];
        return { solid:pMerge(pieces), connectors:{ crankPivot:pConn([0, s.thick, -dz], [0, 1, 0], [1, 0, 0], "crank pivot (the servo)"), rockerPivot:pConn([s.rocker, s.thick, dz], [0, 1, 0], [1, 0, 0], "rocker pivot") },
          meta:{ bom:[[4, `pins ${s.pin} mm`]], orient:PART_I, support:false, travel:tr, grashof,
            notes:[`Crank, coupler and rocker, laid side by side. ${grashof ? "Grashof: the shortest link can turn all the way round." : "Not Grashof: no link turns all the way round."}`,
              tr.ok ? `The rocker swings ${tr.min}° to ${tr.max}° (${tr.stroke}°) over the servo's ${s.sweep}°.` : "Somewhere in the travel it can't close: it would jam."] } };
      } },
    crankSlider: { label:"Crank and slider", group:"Linkages", settings:{ crank:[12, 4, 60, 0.5, "Crank (mm)"], rod:[40, 10, 200, 0.5, "Rod (mm)"], offset:[0, -30, 30, 0.5, "Slider offset (mm)"],
        start:[0, 0, 180, 1, "Servo start (°)"], sweep:[180, 10, 180, 1, "Servo travel (°)"], pin:[3, 1, 5, 0.1, "Pins (mm)"], thick:[3, 2, 6, 0.5, "Thickness (mm)"] },
      build(s, c){
        const tr = partTravel("slider", { a:s.crank, b:s.rod, e:s.offset, start:s.start, sweep:s.sweep }), w = Math.max(6, s.pin + 3.2), dz = w + 4;
        // the crank, the rod, and a slider block with its pin, in a channel with the clearance each side
        const sw = w + 4, sl = 14, pieces = [pLink(0, -dz, s.crank, w, s.pin, c, s.thick), pLink(0, 0, s.rod, w, s.pin, c, s.thick)];
        pieces.push(prismXZ(pRect(sl / 2, 2 * dz, sl, sw, 1), [pCirc(s.pin / 2 + c / 2, sl / 2, 2 * dz, 20)], 0, s.thick * 2));
        const rl = Math.max(20, tr.stroke + sl + 6), rz = 3 * dz + sw / 2 + 3;
        pieces.push(pBox(0, rl, 0, 1.6, rz - sw / 2 - c - 2, rz + sw / 2 + c + 2), pBox(0, rl, 1.59, s.thick * 2 + 1, rz - sw / 2 - c - 2, rz - sw / 2 - c), pBox(0, rl, 1.59, s.thick * 2 + 1, rz + sw / 2 + c, rz + sw / 2 + c + 2));
        return { solid:pMerge(pieces), connectors:{ crankPivot:pConn([0, s.thick, -dz], [0, 1, 0], [1, 0, 0], "crank pivot (the servo)"), slider:pConn([sl / 2, s.thick * 2, 2 * dz], [0, 1, 0], [1, 0, 0], "slider pin") },
          meta:{ bom:[[3, `pins ${s.pin} mm`]], orient:PART_I, support:false, travel:tr,
            notes:[tr.ok ? `The slider moves ${tr.stroke} mm (from ${tr.min} to ${tr.max} mm from the crank's pivot) over the servo's ${s.sweep}°.` : "The rod is too short for the crank: it would jam. Make the rod longer than the crank plus the offset."] } };
      } },
    spurGear: { label:"Spur gear", group:"Gears", settings:{ module:[1, 0.5, 4, 0.1, "Module (mm)"], teeth:[20, 8, 120, 1, "Teeth"], thick:[6, 2, 30, 0.5, "Thickness (mm)"],
        bore:{ opts:["3","4","5","D5","6","8"], def:"5", label:"Bore" }, hub:[0, 0, 15, 0.5, "Hub height (mm)"], mate:[20, 8, 120, 1, "Teeth on the gear it meshes with"] },
      build(s, c){
        const z = Math.round(s.teeth), outline = gearOutline(z, s.module, 20, c * 0.5, 8).outline, pd = s.module * z, bore = pBore(s.bore, c), pieces = [prismXZ(outline, [bore], 0, s.thick)];
        const hubR = Math.min(pd / 2 - 1.25 * s.module - 0.5, (+String(s.bore).replace(/^D/, "")) / 2 + 4);
        if (s.hub > 0 && hubR > (+String(s.bore).replace(/^D/, "")) / 2 + 1) pieces.push(prismXZ(pCirc(hubR, 0, 0, 40), [bore], s.thick - 0.01, s.thick + s.hub));
        const cd = s.module * (z + Math.round(s.mate)) / 2;
        return { solid:pMerge(pieces), connectors:{ axis:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], `bore ${s.bore} mm`), top:pConn([0, s.thick + (s.hub > 0 ? s.hub : 0), 0], [0, 1, 0], [1, 0, 0], "axis, top") },
          meta:{ bom:[], orient:PART_I, support:false, pitch:pd, centre:cd,
            notes:[`Pitch diameter ${pd.toFixed(2)} mm. With a ${Math.round(s.mate)}-tooth gear of the same module: ${cd.toFixed(2)} mm between the axles. The teeth are thinned by half the clearance for backlash.`] } };
      } },
    rack: { label:"Rack", group:"Gears", settings:{ module:[1, 0.5, 4, 0.1, "Module (mm)"], teeth:[20, 4, 80, 1, "Teeth"], height:[8, 3, 30, 0.5, "Back height (mm)"], thick:[6, 2, 30, 0.5, "Thickness (mm)"] },
      build(s, c){
        // straight flanks at 20°, the pitch line at the back's height; each tooth thinned by half the clearance
        const m = s.module, p = Math.PI * m, n = Math.round(s.teeth), t = Math.tan(20 * Math.PI / 180), hb = s.height, prof = [[0, 0], [n * p, 0], [n * p, hb - 1.25 * m]];
        for (let k = n - 1; k >= 0; k--){
          const xc = (k + 0.5) * p, half = p / 4 - c * 0.25;
          prof.push([xc + half + 1.25 * m * t, hb - 1.25 * m], [xc + half - m * t, hb + m], [xc - half + m * t, hb + m], [xc - half - 1.25 * m * t, hb - 1.25 * m]);
        }
        prof.push([0, hb - 1.25 * m]);
        return { solid:prismXY(prof, [], 0, s.thick), connectors:{ pitch:pConn([0, hb, s.thick / 2], [1, 0, 0], [0, 1, 0], "pitch line") },
          meta:{ bom:[], orient:PART_I, support:false, travel:{ perTurn:(z => +(p * z).toFixed(2)) },
            notes:[`${(n * p).toFixed(1)} mm of teeth. A pinion of z teeth moves it π × ${m} × z mm a turn (20 teeth: ${(p * 20).toFixed(1)} mm).`, "It prints on its side, its teeth standing up: no support."] } };
      } },
    snapFit: { label:"Snap fit", group:"Fits", settings:{ length:[12, 5, 40, 0.5, "Arm length (mm)"], thick:[1.6, 0.8, 4, 0.1, "Arm thickness (mm)"], width:[6, 3, 30, 0.5, "Width (mm)"],
        hook:[1, 0.4, 3, 0.1, "Hook depth (mm)"], catch:{ opts:["hook","hook and catch"], def:"hook and catch", label:"Print" } },
      build(s, c){
        // a cantilever standing on a block: its hook flat underneath (the catch) and 45° on top (the lead-in); strain 1.5 t y / L²
        const L = s.length, t = s.thick, y = s.hook, base = 3, prof = [[-4, 0], [t, 0], [t, base + L - y - 1], [t + y, base + L - 1], [t + y, base + L - 1 + 0.01], [0, base + L - 1 + y + t], [0, base], [-4, base]];
        const pieces = [prismXY(prof, [], -s.width / 2, s.width / 2)];
        const strain = 1.5 * t * y / (L * L) * 100;
        if (s.catch === "hook and catch"){ const wx = 14, wz = s.width + 2 * c + 6; pieces.push(prismXZ(pRect(wx + 12, 0, 16, wz, 1), [pRect(wx + 12, 0, t + y + 2 * c, s.width + 2 * c)], 0, 2)); }
        return { solid:pMerge(pieces), connectors:{ hook:pConn([t + y, base + L - 1, 0], [1, 0, 0], [0, 1, 0], "hook catch"), base:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], "foot") },
          meta:{ bom:[], orient:PART_I, support:false, strain:+strain.toFixed(2),
            notes:[`Strain at the root: ${strain.toFixed(1)}% when it snaps (PLA up to about 2%, PETG 3%, nylon 4%).${strain > 3 ? " Too stiff for most plastics: make the arm longer or thinner, or the hook shallower." : ""}`, s.catch === "hook and catch" ? "The catch is a plate with a window the hook clicks through (2 mm thick)." : ""].filter(Boolean) } };
      } },
    bushing: { label:"Bushing", group:"Fits", settings:{ shaft:[5, 2, 25, 0.1, "Shaft (mm)"], wall:[2, 1, 6, 0.1, "Wall (mm)"], length:[8, 3, 40, 0.5, "Length (mm)"], flange:[1.5, 0, 6, 0.5, "Flange (mm)"] },
      build(s, c){
        const ri = (s.shaft + c) / 2, ro = ri + s.wall, prof = s.flange > 0 ? [[ri, 0], [ro + s.flange, 0], [ro + s.flange, 1.2], [ro, 1.2], [ro, s.length], [ri, s.length]] : [[ri, 0], [ro, 0], [ro, s.length], [ri, s.length]];
        return { solid:revolveLoop(prof, 48), connectors:{ shaft:pConn([0, s.length, 0], [0, 1, 0], [1, 0, 0], `shaft ${s.shaft} mm`), seat:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], `hole ${(2 * ro + c).toFixed(1)} mm`) },
          meta:{ bom:[], orient:PART_I, support:false, notes:[`Bore ${(2 * ri).toFixed(2)} mm: the shaft turns in it. Its hole: ${(2 * ro).toFixed(1)} mm, a press fit.`] } };
      } },
    bearingSeat: { label:"Bearing seat", group:"Fits", settings:{ bearing:{ opts:Object.keys(PART_BEARINGS), def:"608", label:"Bearing" }, base:[2, 1.2, 6, 0.2, "Floor (mm)"], margin:[4, 2, 12, 0.5, "Wall round it (mm)"],
        screws:{ opts:["none","2","4"], def:"2", label:"M3 screw holes" } },
      build(s, c){
        // a pocket the bearing presses into (its bore a quarter of the clearance over the bearing), on a floor with a lip that stops
        // it and a hole for the shaft
        const B = PART_BEARINGS[s.bearing], rb = B.od / 2 + c / 4, wo = rb + s.margin, H = s.base + B.w, n = s.screws === "4" ? 4 : s.screws === "2" ? 2 : 0, pieces = [];
        const ear = n ? wo + 5 : 0, outline = n === 4 ? pRect(0, 0, 2 * ear, 2 * ear, 4) : n === 2 ? convexHull([...pCirc(wo, 0, 0, 48), ...pCirc(4, -ear, 0, 20), ...pCirc(4, ear, 0, 20)]) : pCirc(wo, 0, 0, 48);
        const sh = n === 4 ? [[-ear + 4, -ear + 4], [ear - 4, -ear + 4], [-ear + 4, ear - 4], [ear - 4, ear - 4]] : n === 2 ? [[-ear, 0], [ear, 0]] : [];
        pieces.push(prismXZ(outline, [pCirc(B.id / 2 + 1.5, 0, 0, 40), ...sh.map(([x, z]) => pCirc((3.4 + c) / 2, x, z, 20))], 0, s.base));
        pieces.push(prismXZ(pCirc(wo, 0, 0, 64), [pCirc(rb, 0, 0, 64)], s.base - 0.01, H));
        return { solid:pMerge(pieces), connectors:{ bearing:pConn([0, s.base, 0], [0, 1, 0], [1, 0, 0], `${s.bearing} bearing`), base:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], "seat underside") },
          meta:{ bom:[[1, `${s.bearing} bearing (${B.id} × ${B.od} × ${B.w} mm)`], ...(n ? [[n, "M3 screws"]] : [])], orient:PART_I, support:false, notes:["A press fit: push the bearing in with a vice or a clamp, square on."] } };
      } },
    coupler: { label:"Shaft coupler", group:"Fits", settings:{ boreA:{ opts:["3","4","5","D5","6","8"], def:"D5", label:"Bore at the bottom" }, boreB:{ opts:["3","4","5","D5","6","8"], def:"5", label:"Bore at the top" },
        length:[20, 10, 50, 0.5, "Length (mm)"], od:[14, 8, 30, 0.5, "Outside (mm)"] },
      build(s, c){
        // two bores end to end; a 2.5 mm square channel to each from the side at its middle, for an M3 grub screw (on the D's flat)
        const ra = (+String(s.boreA).replace(/^D/, "")), rb = (+String(s.boreB).replace(/^D/, "")), od = Math.max(s.od, Math.max(ra, rb) + 6), h = s.length / 2, pieces = [];
        const half = (bore, y0, y1) => {
          const yc = (y0 + y1) / 2, g = 1.25, ro = od / 2;
          pieces.push(prismXZ(pCirc(ro, 0, 0, 56), [pBore(bore, c)], y0, yc - g));
          pieces.push(prismXZ(pCirc(ro, 0, 0, 56), [pBore(bore, c)], yc + g, y1));
          // the channel's layers: the ring with a slot from the bore out along +x
          const ang = Math.asin(Math.min(0.99, g / ro)), Cs = [];
          for (let i = 0; i <= 48; i++){ const a = ang + i / 48 * (Math.PI * 2 - 2 * ang); Cs.push([ro * Math.cos(a), ro * Math.sin(a)]); }
          const ri = (+String(bore).replace(/^D/, "") + c) / 2 + 0.01;
          for (let i = 48; i >= 0; i--){ const a = Math.asin(Math.min(0.99, g / ri)) + i / 48 * (Math.PI * 2 - 2 * Math.asin(Math.min(0.99, g / ri))); Cs.push([ri * Math.cos(a), ri * Math.sin(a)]); }
          pieces.push(prismXZ(Cs, [], yc - g - 0.01, yc + g + 0.01));
        };
        half(s.boreA, 0, h); half(s.boreB, h - 0.01, s.length);
        return { solid:pMerge(pieces), connectors:{ a:pConn([0, 0, 0], [0, -1, 0], [1, 0, 0], `shaft ${s.boreA}`), b:pConn([0, s.length, 0], [0, 1, 0], [1, 0, 0], `shaft ${s.boreB}`) },
          meta:{ bom:[[2, "M3 grub screws, 4–6 mm"]], orient:PART_I, support:false, notes:["Each grub screw cuts its own thread in the square channel. On a D shaft, turn the flat to the screw."] } };
      } },
    flexureSpring: { label:"Flexure spring", group:"Fits", settings:{ style:{ opts:["flat zigzag","coil (the bobble head's)"], def:"flat zigzag", label:"Style" },
        coil:[4, 2, 20, 0.1, "Coil radius or zigzag half-width (mm)"], wire:[0.9, 0.5, 3, 0.05, "Wire (mm)"], turns:[5, 2, 12, 0.5, "Turns"],
        height:[20, 5, 80, 0.5, "Height (mm)"], plug:[3, 1, 10, 0.1, "End plug radius (mm)"] },
      build(s){
        if (s.style === "flat zigzag"){
          // lying flat (it prints with no support): pads at each end of a zigzag of beams `wire` thick, `2 coil` long, 1.5 wire apart;
          // it springs along z. Its depth (y) is the plug's diameter
          // (its overall length is the height: the beams spread out to fill it, at least 0.8 mm apart)
          const n = Math.max(2, Math.round(s.turns * 2)), t = s.wire, L = 2 * s.coil, pd = 2 * s.plug, depth = Math.max(2, pd), pieces = [], pad = Math.max(3, s.plug + 1.5);
          const gap = Math.max(0.8, (s.height - 2 * pad - n * t) / (n - 1)), pitch = t + gap, zTop = (n - 1) * pitch;
          pieces.push(pBox(-Math.max(L / 2, pd / 2 + 1), Math.max(L / 2, pd / 2 + 1), 0, depth, -pad, 0.01));
          for (let k = 0; k < n; k++){ const z = k * pitch; pieces.push(pBox(-L / 2, L / 2, 0, depth, z, z + t));
            if (k < n - 1){ const x = k % 2 ? -L / 2 : L / 2 - t; pieces.push(pBox(x, x + t, 0, depth, z + t - 0.01, z + pitch + 0.01)); } }
          pieces.push(pBox(-Math.max(L / 2, pd / 2 + 1), Math.max(L / 2, pd / 2 + 1), 0, depth, zTop + t - 0.01, zTop + t + pad));
          return { solid:pMerge(pieces), connectors:{ bottom:pConn([0, depth / 2, -pad], [0, 0, -1], [0, 1, 0], "pad"), top:pConn([0, depth / 2, zTop + t + pad], [0, 0, 1], [0, 1, 0], "pad") },
            meta:{ bom:[], orient:PART_I, support:false, notes:[`${n} beams, ${(gap * (n - 1)).toFixed(1)} mm of travel before the beams touch. It lies flat: no support. Springier in PETG or TPU.`] } };
        }
        // the bobble head's spring neck as a part: a coil swept round, a plug at each end to glue or press into a hole
        const coil = Math.max(s.coil, s.wire + 0.6), turns = s.turns, ph = Math.max(2, s.plug * 1.2), H = Math.max(s.height, 2 * ph + 2 * s.wire + turns * (2 * s.wire + 0.4)), path = [], steps = Math.round(turns * 40);   // (at least room for the plugs and each turn with 0.4 mm between)
        for (let i = 0; i <= steps; i++){ const t = i / steps, a = t * turns * Math.PI * 2; path.push([Math.cos(a) * coil, ph + s.wire + t * (H - 2 * ph - 2 * s.wire), Math.sin(a) * coil]); }
        const ea = turns * Math.PI * 2, pieces = [sweepTube(path, s.wire, 12)];
        pieces.push(revolveLoop([[0, 0], [s.plug, 0], [s.plug, ph + s.wire + 0.6], [0, ph + s.wire + 0.6]], 32).pos ? affineSolid(revolveLoop([[0, 0], [s.plug, 0], [s.plug, ph + s.wire + 0.6], [0, ph + s.wire + 0.6]], 32), PART_I, [coil, 0, 0]) : null);
        pieces.push(affineSolid(revolveLoop([[0, H - ph - s.wire - 0.6], [s.plug, H - ph - s.wire - 0.6], [s.plug, H], [0, H]], 32), PART_I, [Math.cos(ea) * coil, 0, Math.sin(ea) * coil]));
        return { solid:pMerge(pieces), connectors:{ bottom:pConn([coil, 0, 0], [0, -1, 0], [1, 0, 0], `plug ${2 * s.plug} mm`), top:pConn([Math.cos(ea) * coil, H, Math.sin(ea) * coil], [0, 1, 0], [1, 0, 0], `plug ${2 * s.plug} mm`) },
          meta:{ bom:[], orient:PART_I, support:"the coil's underside: use tree supports, or the flat zigzag", notes:["The bobble head's spring neck: soft in PLA, springier in PETG or TPU. Standing up, each turn's underside needs support."] } };
      } },
    fanMount: { label:"Fan mount", group:"Fits", settings:{ fan:{ opts:Object.keys(PART_FANS), def:"40", label:"Fan (mm)" }, thick:[2.4, 1.6, 5, 0.2, "Thickness (mm)"], grille:{ opts:["open","bars"], def:"bars", label:"Guard" } },
      build(s, c){
        const F = PART_FANS[s.fan], size = +s.fan, r = size / 2 - 1.5, pieces = [], holes = [];
        const sh = [[-F.hole / 2, -F.hole / 2], [F.hole / 2, -F.hole / 2], [-F.hole / 2, F.hole / 2], [F.hole / 2, F.hole / 2]].map(([x, z]) => pCirc((F.screw + c) / 2, x, z, 20));
        pieces.push(prismXZ(pRect(0, 0, size + 4, size + 4, 3), [pCirc(r, 0, 0, 72), ...sh], 0, s.thick));
        if (s.grille === "bars") for (const a of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]){
          const ca = Math.cos(a), sa = Math.sin(a), w = 1.2, L = r + 0.5;
          pieces.push(prismXZ([[-L * ca - w * sa, -L * sa + w * ca], [L * ca - w * sa, L * sa + w * ca], [L * ca + w * sa, L * sa - w * ca], [-L * ca + w * sa, -L * sa - w * ca]], [], 0, s.thick));
        }
        return { solid:pMerge(pieces), connectors:{ fan:pConn([0, s.thick, 0], [0, 1, 0], [1, 0, 0], `${size} mm fan`) },
          meta:{ bom:[[1, `${size} mm fan`], [4, `screws for the fan (${F.screw < 4 ? "M3" : "M4"})`]], orient:PART_I, support:false, notes:[`Holes on a ${F.hole} mm square.`] } };
      } }
  });

  // a part's settings, each in its range (a number) or one of its choices; anything else dropped
  function partClean(key, raw){
    const P = PARTS[key]; if (!P) return null;
    const r = raw && typeof raw === "object" ? raw : {}, out = {};
    for (const [k, spec] of Object.entries(P.settings)){
      const v = r[k];
      if (Array.isArray(spec)){ const n = typeof v === "number" && isFinite(v) ? v : +v; out[k] = typeof v !== "boolean" && v !== "" && v !== null && isFinite(n) ? Math.min(spec[2], Math.max(spec[1], n)) : spec[0]; }
      else out[k] = spec.opts.includes(String(v)) ? String(v) : spec.def;
    }
    return out;
  }
  function part(key, raw, opts){
    const P = PARTS[key]; if (!P) throw new Error("No part " + key);
    const s = partClean(key, raw), cl = opts && typeof opts.clearance === "number" && isFinite(opts.clearance) ? Math.min(1, Math.max(0, opts.clearance)) : PART_CLEARANCE;
    const r = P.build(s, cl);
    return { key, label:P.label, group:P.group, settings:s, clearance:cl, solid:r.solid, connectors:r.connectors, meta:r.meta };
  }
  const partList = () => Object.entries(PARTS).map(([key, P]) => ({ key, label:P.label, group:P.group, settings:JSON.parse(JSON.stringify(P.settings)) }));
  // move part B so its connector b meets part A's connector a: b's point on a's, b's direction against a's, their ups together.
  // Returns { m, t } for affineSolid (and the moved connectors of B)
  function snap(A, a, B, b){
    const ca = A.connectors[a], cb = B.connectors[b]; if (!ca || !cb) throw new Error("No connector");
    const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const frame = (d, u) => { const z = pUnit(d), x = pUnit(cross(u, z)), y = cross(z, x); return [x, y, z]; };
    const [bx, by, bz] = frame(cb.dir, cb.up), [ax, ay, az] = frame(ca.dir.map(v => -v), ca.up);
    const m = [0, 1, 2].flatMap(r => [0, 1, 2].map(k => ax[r] * bx[k] + ay[r] * by[k] + az[r] * bz[k]));
    const mv = p => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]];
    const pb = mv(cb.at), t = [ca.at[0] - pb[0], ca.at[1] - pb[1], ca.at[2] - pb[2]];
    const moved = Object.fromEntries(Object.entries(B.connectors).map(([k, q]) => { const p = mv(q.at); return [k, { at:[p[0] + t[0], p[1] + t[1], p[2] + t[2]], dir:mv(q.dir), up:mv(q.up), kind:q.kind }]; }));
    return { m, t, connectors:moved };
  }

  // ---------- the blooming flower lamp (Session 85), built on the parts library ----------
  // An inverted umbrella. Each petal hinges on the head at radius Rp (a 1.75 mm filament pin through the head's cheeks and the
  // petal's knuckle). A runner high inside the bud carries a link to a lug on each petal's inner face; pulling the runner down
  // (a 4 mm rod through the stem) pushes the lugs out and the petals open. In the base one servo turns an over-centre crank
  // (overCentre): it ends 4° past each dead centre, so the flower stays open or closed with the servo switched off.
  // The lamp's frame: Y up, its axis on x = z = 0, the base's bottom on y = 0. Each part is made in its own frame (as it prints,
  // its base on y = 0), and placed in the lamp for a bloom t from 0 (closed) to 1 (open).
  const FLOWER_STYLES = {
    tulip:{ label:"Tulip", height:1.1, belly:0.45, top:0.38, tip:"round", tipFrom:0.6, open:32, most:45 },
    rose: { label:"Rose", height:0.75, belly:0.7, top:0.82, tip:"round", tipFrom:0.45, open:45, most:60 },
    lotus:{ label:"Lotus", height:0.7, belly:0.98, top:1, tip:"point", tipFrom:0.3, open:55, most:70 }
  };
  const FLOWER_SETTINGS = {
    style:{ opts:["tulip", "rose", "lotus"], def:"tulip", label:"Flower" },
    petals:[6, 5, 14, 1, "Petals"],
    dia:[90, 70, 160, 1, "Diameter, closed (mm)"],
    wall:[1, 0.8, 1.2, 0.05, "Petal wall (mm)"],
    stem:[140, 60, 200, 1, "Stem height (mm)"],
    open:[0, 0, 70, 1, "Opens by (°, 0: the flower's own)"],
    servo:{ opts:["SG90", "MG90S", "MG996R", "DS3218", "custom"], def:"SG90", label:"Servo" },
    // your own servo (Session 88): its sizes, from calipers or its data sheet; a sixth entry says when a setting is shown
    servoL:[22.5, 15, 60, 0.1, "Servo body length (mm)", { servo:"custom" }],
    servoW:[12.2, 8, 30, 0.1, "Servo body width (mm)", { servo:"custom" }],
    servoH:[22.7, 12, 50, 0.1, "Servo body height, below the tabs' top (mm)", { servo:"custom" }],
    servoSpan:[32.2, 20, 80, 0.1, "Across its mounting tabs (mm)", { servo:"custom" }],
    servoHoles:[27.6, 15, 76, 0.1, "Between its mounting holes (mm)", { servo:"custom" }],
    servoTab:[15.9, 5, 40, 0.1, "The tabs' underside, from its bottom (mm)", { servo:"custom" }],
    servoShaftX:[5.4, 3, 20, 0.1, "Shaft from the body's nearer end (mm)", { servo:"custom" }],
    servoShaftY:[26.5, 14, 60, 0.1, "Top of the shaft, from its bottom (mm)", { servo:"custom" }],
    led:{ opts:["12", "16", "24"], def:"12", label:"NeoPixel ring (LEDs)" },
    board:{ opts:["esp32devkit", "nano", "promini"], def:"esp32devkit", label:"Board" },
    control:{ opts:["touch", "button"], def:"touch", label:"Switch it with" },
    power:{ opts:["usb", "usbc", "dc", "18650", "2x18650", "3xAA", "lipo"], def:"usb", label:"Power" }
  };
  // how the lamp is powered (Session 88): a socket in the base's wall, or a battery in a cradle on its floor with a power switch
  // (and, for a rechargeable one, a charge-and-boost board whose USB-C port is in the wall). Typical sizes: check yours
  const FLOWER_POWER = {
    usb:       { label:"The board's own USB" },
    usbc:      { label:"A USB-C socket (5 V)", port:"usbc" },
    dc:        { label:"A DC jack (5 V, 5.5 × 2.1 mm)", port:"dc" },
    "18650":   { label:"One 18650 cell, charged by USB-C", cell:{ w:21, l:77, h:19, name:"18650 holder, 1 cell (77 × 21 mm)" }, charge:true, mAh:3000, V:3.7 },
    "2x18650": { label:"Two 18650 cells, charged by USB-C", cell:{ w:41, l:77, h:19, name:"18650 holder, 2 cells side by side (77 × 41 mm), wired in parallel" }, charge:true, mAh:6000, V:3.7 },
    "3xAA":    { label:"Three AA cells (4.5 V)", cell:{ w:47, l:58, h:16, name:"3 × AA holder, flat (58 × 47 mm)" }, charge:false, mAh:2000, V:4.5 },
    lipo:      { label:"A LiPo cell (1200 mAh), charged by USB-C", cell:{ w:34, l:50, h:6, name:"LiPo cell 603450 (50 × 34 × 6 mm, 1200 mAh) with a JST plug" }, charge:true, mAh:1200, V:3.7 }
  };
  // the parts that go in the wall, as panels: their width along the wall, how far they reach in, and the opening
  const FLOWER_WALL = {
    usbc:   { name:"USB-C socket board (2-pin, about 13 × 10 mm)", w:13, d:11, notch:[10, 4.6], board:[13, 10] },
    charge: { name:"charge-and-boost board, USB-C in, 5 V out (about 25 × 18 mm, IP5306 type)", w:18, d:26, notch:[10, 4.6], board:[25, 18] },
    dc:     { name:"DC jack, 5.5 × 2.1 mm, panel mount with an 8 mm thread (DC-099)", w:14, d:18, hole:8.2 },
    switch: { name:"latching push switch, 12 mm, panel mount (push on, push off)", w:16, d:22, hole:12.3 }
  };
  // the servo as sizes: one from the library, or yours (sizes that can't go together are made to)
  function flowerServo(s){
    if (s.servo !== "custom"){ const S = PART_SERVOS[s.servo]; return { S, horn:s.servo, big:S.W >= 17, warn:[] }; }
    const L = s.servoL, W = s.servoW, H = s.servoH, big = W >= 17, warn = [];
    const span = Math.max(s.servoSpan, L + 6), holes = Math.min(Math.max(s.servoHoles, L + 1.5), span - 3);
    const shaftX = Math.min(s.servoShaftX, L / 2 - 1), tabY = Math.min(s.servoTab, H - 3), shaftY = Math.max(s.servoShaftY, H + 2);
    if (span !== s.servoSpan || holes !== s.servoHoles || shaftX !== s.servoShaftX || tabY !== s.servoTab || shaftY !== s.servoShaftY)
      warn.push(`Some of your servo's sizes don't go together, so the base uses: tabs ${span.toFixed(1)} mm across, holes ${holes.toFixed(1)} mm apart, the shaft ${shaftX.toFixed(1)} mm from the end and ${shaftY.toFixed(1)} mm up, the tabs ${tabY.toFixed(1)} mm up.`);
    const S = { label:`your servo (${L} × ${W} × ${H} mm)`, L, W, H, span, tabT:big ? 2.6 : 2.5, tabY, holes, rows:W >= 18 ? 10 : 0, holeD:big ? 4.6 : 2, pilot:big ? 3.3 : 1.6,
      shaftX, shaftY, spline:big ? 5.8 : 4.8, teeth:big ? 25 : 21, hornScrew:big ? 3.2 : 2.2 };
    return { S, horn:big ? "MG996R" : "SG90", big, warn };
  }
  function flowerClean(raw){
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}, out = {};
    for (const [k, sp] of Object.entries(FLOWER_SETTINGS)){
      if (Array.isArray(sp)){ const v = +r[k], [d, lo, hi, st] = sp; out[k] = Number.isFinite(v) ? +Math.min(hi, Math.max(lo, Math.round(v / st) * st)).toFixed(4) : d; }
      else out[k] = typeof r[k] === "string" && sp.opts.includes(r[k]) ? r[k] : sp.def;
    }
    return out;
  }
  const FL = { pin:1.75, rk:3.2, wk:6, cheek:2.4, linkT:2.4, linkW:5, rod:4, stemOD:16, sockB:12, sockH:10, ledH:3.2, over:4, wall:2.4, hole:3.5, top:3, lift:1, runnerAt:0.6 };
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const rotXpi = [1, 0, 0, 0, -1, 0, 0, 0, -1];
  const mmul = (A, B) => [0, 1, 2].flatMap(r => [0, 1, 2].map(k => A[r * 3] * B[k] + A[r * 3 + 1] * B[3 + k] + A[r * 3 + 2] * B[6 + k]));
  const mvec = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]];
  const v3 = { add:(a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub:(a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul:(a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot:(a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross:(a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
  // a frame matrix whose columns are the images of x, y, z
  const cols = (a, b, c) => [a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]];
  // a teardrop hole in a profile's (a, b) plane, its point towards +b (up when the profile stands): radius r about (ca, cb). Its roof
  // is 50° from level, not 45°: exactly 45° reads as overhang to the print check by a rounding
  const tearAB = (r, ca, cb, n, roof) => { n = n || 20; const rho = (roof || 50) * Math.PI / 180, a0 = Math.PI / 2 + rho, a1 = Math.PI / 2 - rho + Math.PI * 2, L = [];
    for (let i = 0; i <= n; i++){ const t = a0 + (a1 - a0) * i / n; L.push([ca + r * Math.cos(t), cb + r * Math.sin(t)]); }
    L.push([ca, cb + r / Math.cos(rho)]); return L; };
  // the over-centre crank, the petals' linkage and every height, from the settings
  function flowerPlan(s, c){
    const st = FLOWER_STYLES[s.style], N = s.petals, SV = flowerServo(s), S = SV.S, ring = PART_RINGS[+s.led], warn = SV.warn.slice();
    const slotW = FL.wk + 2 * c, Rh = Math.max(9, 3.5 + 1.16 * N);
    let Rf = s.dia / 2;
    const Rp = Math.max(ring.od / 2 + 7, N * (slotW + 2 * FL.cheek + 1.2) / (2 * Math.PI), Rh + 8, 0.55 * Rf);
    if (Rp > Rf - 8){ Rf = Rp + 8; warn.push(`The ${s.led}-LED ring and ${N} petals need a flower ${Math.ceil(2 * Rf)} mm across, so it is that size.`); }
    const Hf = st.height * 2 * Rf, open = Math.min(st.most, s.open > 0 ? s.open : st.open), vb = st.belly, Rt = st.top * Rf, D = Math.PI / 180;
    if (s.open > st.most) warn.push(`A ${st.label.toLowerCase()} opens by ${st.most}° at most: wider, its petals would come down on their links.`);
    const R = v => v <= vb ? Rp + (Rf - Rp) * Math.sin(Math.PI / 2 * v / vb) : Rt + (Rf - Rt) * Math.cos(Math.PI / 2 * (v - vb) / (1 - vb));
    const y0 = 1.5, vAt = y => Math.max(0, Math.min(1, (y - y0) / Hf));
    // the lug's pin: hL up the petal from its own pin, 3.5 mm in from the inner face
    const hL = Math.max(16, Math.min(34, 0.3 * Hf)), lug = [R(vAt(hL)) - s.wall / 2 - 3.5 - Rp, hL];
    const lugAt = a => [lug[0] * Math.cos(a) + lug[1] * Math.sin(a), -lug[0] * Math.sin(a) + lug[1] * Math.cos(a)];
    // the runner's pin (radius Rh), a link l above the lug: its height over the petals' pins for a petal opened by a
    const hubY = (a, l) => { const L = lugAt(a), dx = Rp + L[0] - Rh; return l >= Math.abs(dx) ? L[1] + Math.sqrt(l * l - dx * dx) : null; };
    // the runner first: its pin FL.runnerAt of the way from the lug to the petal's tip when closed; then the stroke that opens the
    // petals by `open`; then the crank's arm (8 to 20 mm) that gives it, and the link set again for that arm's exact stroke
    const dx0 = Rp + lug[0] - Rh, dxo = Rp + lugAt(open * D)[0] - Rh, lMin = Math.max(Math.abs(dx0), Math.abs(dxo)) * 1.06;
    let l = Math.max(lMin, Math.hypot(hL + FL.runnerAt * (Hf - hL) - lug[1], dx0));
    const need = hubY(0, l) - hubY(open * D, l), crank = rr => { const b = Math.max(22, 1.8 * rr + 4), o = overCentre(rr, b, FL.over); o.b = b; return o; };
    let lo = 4, hi = 24;
    for (let i = 0; i < 50; i++){ const m = (lo + hi) / 2, o = crank(m); if (o.xStart - o.xEnd < need) lo = m; else hi = m; }
    const r = Math.max(8, Math.min(20, Math.round((lo + hi) / 2 * 10) / 10)), oc = crank(r), strokeR = oc.xStart - oc.xEnd;
    { const sAt = ll => hubY(0, ll) - hubY(open * D, ll);
      if (sAt(lMin) >= strokeR){ let a = lMin, b = 600; for (let i = 0; i < 60; i++){ const m = (a + b) / 2; if (sAt(m) > strokeR) a = m; else b = m; } l = (a + b) / 2; }
      else l = lMin; }
    const yHub0 = hubY(0, l), stroke = oc.xStart - oc.xEnd;
    const angleFor = drop => { if (drop <= 0) return 0; const want = yHub0 - drop; let a0 = 0, a1 = Math.min(150 * D, open * D * 2);
      for (let i = 0; i < 50; i++){ const m = (a0 + a1) / 2, y = hubY(m, l); if (y === null || y < want) a1 = m; else a0 = m; } return (a0 + a1) / 2; };
    const openReached = angleFor(stroke) / D;
    if (openReached < open - 1.5) warn.push(`The crank's shortest arm still moves the runner further than these petals follow: they open by ${openReached.toFixed(0)}°, not ${open}°.`);
    // heights in the lamp
    const yC = FL.top + Math.max(S.W / 2 + 2, r + 6), blockH = 12, blockPin = 4;
    const ledge = FL.stemOD / 2 + c - FL.hole, PW = FLOWER_POWER[s.power];
    // tall enough for a battery in its cradle, and for the power switch in the wall (Session 88)
    const Hb = Math.ceil(Math.max(yC + oc.xTop - blockPin + blockH + 1.5 + ledge + FL.sockB, PW.cell ? 3 + PW.cell.h + 3 + 3 + 2 : 0, PW.cell ? 13 + FLOWER_WALL.switch.hole / 2 + 7 : 0));
    const so = FL.stemOD / 2 + c, sockR = so + 2.4, Rd = Rp + 4.5, coneH = Rd - sockR;
    const stemBottom = Hb - FL.sockB, stemLen = s.stem + FL.sockB + FL.sockH, stemTop = stemBottom + stemLen;
    const yDisc = stemTop + 2 + coneH - 1.5, yPiv = yDisc + FL.rk + FL.lift, yLedTop = yDisc + FL.ledH;
    return { st, N, S, SV, PW, ring, Rf, Rp, Rh, Hf, open, R, y0, vAt, hL, lug, lugAt, hubY, l, yHub0, stroke, r, oc, yC, blockH, blockPin, Hb, so, sockR, Rd, coneH,
      stemBottom, stemLen, stemTop, yDisc, yPiv, yLedTop, angleFor, warn, slotW, openReached, D, wall:s.wall };
  }
  function petalHalf(P, v){
    const r = P.R(v), full = Math.PI / P.N - (0.4 + P.wall / 2) / r, y = P.y0 + P.Hf * v, kn = (FL.wk / 2 - 0.25) / r;
    const t = Math.max(0, Math.min(1, (y - (FL.rk + 4.2)) / 18)), ease = t * t * (3 - 2 * t);   // (widening gently: its edges stay under 45° when printed)
    let g = 1;
    if (v > P.st.tipFrom){ const q = Math.min(1, (v - P.st.tipFrom) / (1 - P.st.tipFrom)); g = P.st.tip === "point" ? 1 - q : Math.sqrt(Math.max(0, 1 - q * q)); }
    return v >= 1 ? 0 : Math.max(0, Math.min(kn + (full - kn) * ease, full * g));
  }
  // a petal's mid-surface point (u across 0..1, v up 0..1) in its own frame: its pin on the z axis, x out, y up the petal
  // (its bottom edge is a shallow V inside the knuckle, so no face of it looks straight down when the petal stands to print)
  const petalPoint = (P, u, v) => { const h = petalHalf(P, v), ph = (2 * u - 1) * h, r = P.R(v);
    return [r * Math.cos(ph) - P.Rp, P.y0 + P.Hf * v + 1.6 * Math.abs(2 * u - 1) * Math.max(0, 1 - P.Hf * v / 4), r * Math.sin(ph)]; };
  function petalSolid(P, s, c){
    const shell = shellSurface((u, v) => petalPoint(P, u, v), 14, 48, s.wall);
    // the turn that stands it up to print with the least overhang, its knuckle the lowest point (a tulip's top curls in, so
    // the petal leans back a little to keep the curl under 45°)
    const SP = shell.pos, SI = shell.idx, tri = [];
    for (let t = 0; t < SI.length; t += 3){
      const A = [SP[SI[t] * 3], SP[SI[t] * 3 + 1]], Bv = [SP[SI[t + 1] * 3] - A[0], SP[SI[t + 1] * 3 + 1] - A[1], SP[SI[t + 1] * 3 + 2] - SP[SI[t] * 3 + 2]],
        Cv = [SP[SI[t + 2] * 3] - A[0], SP[SI[t + 2] * 3 + 1] - A[1], SP[SI[t + 2] * 3 + 2] - SP[SI[t] * 3 + 2]], n = v3.cross(Bv, Cv), len = Math.hypot(...n);
      if (len > 1e-12) tri.push([n[0] / len, n[1] / len, len / 2, A[0] + (Bv[0] + Cv[0]) / 3, A[1] + (Bv[1] + Cv[1]) / 3]);
    }
    const mid = petalPoint(P, 0.5, 0.6), psi0 = Math.atan2(mid[0], mid[1]);
    let psi = psi0, best = Infinity;
    for (let deg = -50; deg <= 50; deg += 1){
      const a = deg * P.D, cs = Math.cos(a), sn = Math.sin(a);
      let low = Infinity; for (let k = 0; k < SP.length; k += 3) low = Math.min(low, SP[k] * sn + SP[k + 1] * cs);
      let score = low < -FL.rk ? (-FL.rk - low) * 400 : 0;
      for (const [nx, ny, ar, cx, cy] of tri) if (nx * sn + ny * cs < -0.7071 && cx * sn + cy * cs > -FL.rk + 0.4) score += ar;
      score += Math.abs(a - psi0) * 0.5;
      if (score < best){ best = score; psi = a; }
    }
    const toPrint = rotZ(psi), fromPrint = rotZ(-psi);
    // the knuckle: round, with a short flat foot to stand on when printed (its corners still turn clear of the head's disc)
    const knuckle = convexHull([...pCirc(FL.rk, 0, 0, 32), [-0.45 * FL.rk, -FL.rk], [0.45 * FL.rk, -FL.rk]]);
    const kn = affineSolid(prismXY(knuckle, [tearAB((FL.pin + 2 * c) / 2, 0, 0)], -FL.wk / 2, FL.wk / 2), fromPrint, [0, 0, 0]);
    // the lug: two cheeks round the link's end on the inner face, its underside at 45° when printed
    const inner = y => [P.R(P.vAt(y)) - s.wall / 2 - P.Rp + 0.5, y], pr = p => { const q = mvec(toPrint, [p[0], p[1], 0]); return [q[0], q[1]]; };
    const pp = pr(P.lug), wTop = pr(inner(P.lug[1] + 3.2)), dx = Math.max(2, pr(inner(P.lug[1]))[0] - pp[0] + 3), wBot = pr(inner(P.lug[1] - 3.2 - dx));
    const hull = convexHull([...pCirc(3, pp[0], pp[1], 24), wTop, wBot]), hole = tearAB((FL.pin + c) / 2, pp[0], pp[1]), gap = FL.linkT / 2 + c;
    const cheeks = [prismXY(hull, [hole], -4, -gap), prismXY(hull, [hole], gap, 4)].map(q => affineSolid(q, fromPrint, [0, 0, 0]));
    return { solid:mergeSolids([shell, kn, ...cheeks]), psi };      // (the shell's foot is inside the knuckle: they join when the file is made)
  }
  function flowerHead(P, s, c){
    // a socket for the stem, a solid 45° cone out to the disc (one revolved profile round the rod's and wires' hole), the disc's
    // top with the wires' groove out under the ring's pads, the ring's lip, and a pair of cheeks for each petal's pin.
    // Its own frame: the disc's top on y = 0
    const so = P.so, sockR = P.sockR, Rd = P.Rd, hr = FL.hole, top = 0, c1 = top - 2, c0 = c1 - P.coneH, s0 = c0 - FL.sockH, ceil = c0 + 1.5;
    const prof = [[so, s0], [sockR, s0], [sockR, c0], [Rd, c1], [hr, c1], [hr, ceil + (so - hr)], [so, ceil]];
    const pieces = [revolveLoop(prof, Math.max(64, segsFor(Rd, 64)))];
    const gR = (P.ring.od + P.ring.id) / 4 + 2, key = convexHull([...pCirc(hr, 0, 0, 24), [gR, -1.5], [gR, 1.5]]);
    pieces.push(prismXZ(pCirc(Rd, 0, 0, Math.max(64, segsFor(Rd, 64))), [key], c1 - 0.01, top));
    pieces.push(prismXZ(pCirc(P.ring.od / 2 + 0.3 + c + 1.2, 0, 0, 64), [pCirc(P.ring.od / 2 + 0.3 + c, 0, 0, 64)], top - 0.01, top + 2));
    const ph = FL.rk + FL.lift, cheekH = ph + 3.4, half = P.slotW / 2;
    for (let i = 0; i < P.N; i++){
      const M = rotY(i / P.N * Math.PI * 2);
      for (const side of [-1, 1]){
        const z0 = side < 0 ? -half - FL.cheek : half, z1 = side < 0 ? -half : half + FL.cheek;
        const pf = [[P.Rp - 4, top - 0.01], [P.Rp + 4, top - 0.01], [P.Rp + 4, top + cheekH - 2], [P.Rp + 2, top + cheekH], [P.Rp - 2, top + cheekH], [P.Rp - 4, top + cheekH - 2]];
        pieces.push(affineSolid(prismXY(pf, [tearAB((FL.pin + c / 2) / 2, P.Rp, top + ph)], z0, z1), M, [0, 0, 0]));
      }
    }
    return { solid:mergeSolids(pieces), bottom:s0 };
  }
  function flowerRunner(P, s, c){
    // printed disc-down with its cheeks up; in the lamp it hangs the other way up. Its pins at y = 6 here
    const Rr = P.Rh + 4, gap = FL.linkT / 2 + c, pieces = [prismXZ(pCirc(Rr, 0, 0, 64), [pCirc(FL.rod / 2 + c / 2, 0, 0, 24)], 0, 3)];
    for (let i = 0; i < P.N; i++){
      const M = rotY(i / P.N * Math.PI * 2);
      for (const side of [-1, 1]){
        const z0 = side < 0 ? -gap - 2 : gap, z1 = side < 0 ? -gap : gap + 2;
        const pf = [[P.Rh - 3.2, 2.99], [P.Rh + 3.2, 2.99], [P.Rh + 3.2, 7], [P.Rh + 1.5, 9], [P.Rh - 1.5, 9], [P.Rh - 3.2, 7]];
        pieces.push(affineSolid(prismXY(pf, [tearAB((FL.pin + c / 2) / 2, P.Rh, 6)], z0, z1), M, [0, 0, 0]));
      }
    }
    pieces.push(prismXZ(pCirc(FL.rod / 2 + 2.4, 0, 0, 32), [pCirc(FL.rod / 2 + c / 2, 0, 0, 24)], 2.99, 9));
    return { solid:mergeSolids(pieces), pinY:6, Rr };
  }
  // the stem's bore: the rod's circle with a lobe for the LED's wires beside it (narrower than the rod, so the rod stays put)
  const stemBore = c => convexHull([...pCirc(FL.rod / 2 + 0.3, 0, 0, 24), ...pCirc(1.5, 4.2, 0, 16)]);
  function flowerSlider(P, s, c){
    const h = P.blockH;
    return { solid:mergeSolids([prismXY([[-5, 0], [5, 0], [5, h - 7.99], [-5, h - 7.99]], [tearAB((2 + c) / 2, 0, P.blockPin)], -5, 5),
      prismXZ(pRect(0, 0, 10, 10, 0), [pCirc(FL.rod / 2 + c / 2, 0, 0, 24)], h - 8, h)]) };
  }
  function flowerBase(P, s, c){
    const S = P.S, e = P.oc.e, T = 3, W = FL.wall, zs = -13.3, tabZ = zs - S.shaftY + S.tabY, PW = P.PW;
    const tray = part("boardMount", { board:s.board, openEnd:"right" }, { clearance:c });
    const tb = solidBounds(tray.solid), tw = tb.mx[0] - tb.mn[0], td = tb.mx[2] - tb.mn[2], zt = 8 + td / 2;
    const bodyX = -e - S.shaftX, xs = [bodyX - S.span / 2 - 3, bodyX + S.span / 2 + 3];
    const keep = [[xs[0], tabZ - T], [xs[1], tabZ - T], [xs[0], zs - S.shaftY - 1], [xs[1], zs - S.shaftY - 1], [-e - P.r - 6, 0], [-e + P.r + 6, 0]];
    const trayAt = R => { const Ri = R - W - 1.5; if (keep.some(([x, z]) => Math.hypot(x, z) > Ri)) return null;
      const xEnd = Math.sqrt(Math.max(0, Ri * Ri - (zt + td / 2) ** 2)), xc = xEnd - tw / 2 + tb.mn[0] + tw / 2;
      return Math.hypot(xc + tb.mn[0], zt + td / 2) <= Ri ? xc - (tb.mx[0] + tb.mn[0]) / 2 : null; };
    const angDist = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    // (Session 88) what stands on the floor already, as boxes in plan: the board's tray, the servo and its bracket, the crank
    // round the middle (and the stem's socket over it)
    const servoTop = Math.max(tabZ, zs - S.shaftY + S.H) + 2, mid = Math.max(12, P.sockR + 2);
    const fixedBusy = xc => [[xc + tb.mn[0] - 2, zt - td / 2 - 2, xc + tb.mx[0] + 2, zt + td / 2 + 2], [xs[0] - 2, zs - S.shaftY - 3, xs[1] + 2, servoTop],
      [Math.min(-e - P.r - 8, -mid), -16, mid, mid]];
    const hits = (x, z, busy, m) => busy.some(r => x > r[0] - m && x < r[2] + m && z > r[1] - m && z < r[3] + m);
    // the parts that go in the wall, each at an angle from the back round both ways, clear of the rest; and the room each takes
    const wallKeys = [PW.port, PW.cell && PW.charge ? "charge" : null, PW.cell ? "switch" : null].filter(Boolean);
    const wallRoom = (it, a, Ri) => { const n = [Math.cos(a), Math.sin(a)], t = [-Math.sin(a), Math.cos(a)], pts = [];
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++){ const u = (i / 4 - 0.5) * it.w, d = Ri - 0.5 - j / 4 * it.d; pts.push([n[0] * d + t[0] * u, n[1] * d + t[1] * u]); }
      return pts; };
    const placeWall = (R, busy, taken) => {
      const Ri = R - W, out = [];
      for (const key of wallKeys){
        const it = FLOWER_WALL[key], half = (it.w / 2 + 6) / Ri; let got = null;
        for (let k = 0; k <= 90 && !got; k++) for (const sg of [1, -1]){
          const a = -Math.PI / 2 + sg * k * Math.PI / 90;
          if ([...taken, ...out].some(q => angDist(a, q.a) < half + q.h)) continue;
          if (wallRoom(it, a, Ri).some(([x, z]) => hits(x, z, busy, 1))) continue;
          got = { key, a, h:half }; break;
        }
        if (!got) return null;
        out.push(got);
      }
      return out;
    };
    // a battery's cradle: on the floor where there is room, as far out as it goes (the middle stays clear for the wires)
    // flat, or standing on its long edge where the base is tall enough (it takes far less floor): r is the cradle's box, h how
    // tall the holder stands
    const placeCell = (R, busy) => {
      if (!PW.cell) return null;
      const lim = R - W - 1.5, k = 2 * (1.6 + 0.5), cl = PW.cell.l + k, ways = [{ w:PW.cell.w + k, h:PW.cell.h }];
      if (PW.cell.w + 2 * T + 6 <= P.Hb && PW.cell.w > PW.cell.h * 1.4) ways.push({ w:PW.cell.h + k, h:PW.cell.w, edge:true });
      let best = null, bd = -Infinity;
      for (const way of ways) for (const [w2, l2] of [[cl, way.w], [way.w, cl]]) for (let x = -lim; x <= lim; x += 2) for (let z = -lim; z <= lim; z += 2){
        const r = [x - w2 / 2, z - l2 / 2, x + w2 / 2, z + l2 / 2];
        if (![[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]].every(([u, v]) => u * u + v * v <= lim * lim)) continue;
        if (busy.some(b => r[0] < b[2] && b[0] < r[2] && r[1] < b[3] && b[1] < r[3])) continue;
        const d = Math.hypot(x, z) + (way.edge ? 0 : 1000); if (d > bd){ bd = d; best = { r, h:way.h, edge:!!way.edge }; }   // flat when both fit
      }
      return best || false;
    };
    let Rb = 46, lay = null;
    for (; Rb <= 160 && !lay; Rb++){
      const xc = trayAt(Rb); if (xc === null) continue;
      const usbAng = Math.atan2(zt, Math.sqrt(Math.max(0, Rb * Rb - zt * zt))), busy = fixedBusy(xc);
      const walls = placeWall(Rb, busy, [{ a:usbAng, h:(6.5 + 6) / (Rb - W) }]); if (!walls) continue;
      const wallBoxes = walls.map(w => { const pts = wallRoom(FLOWER_WALL[w.key], w.a, Rb - W), xsP = pts.map(q => q[0]), zsP = pts.map(q => q[1]);
        return [Math.min(...xsP), Math.min(...zsP), Math.max(...xsP), Math.max(...zsP)]; });
      const cell = placeCell(Rb, [...busy, ...wallBoxes]); if (cell === false) continue;
      lay = { Rb, xc, usbAng, walls, wallBoxes, cell };
    }
    if (!lay){ const xc = trayAt(Rb) ?? 0; lay = { Rb, xc, usbAng:0, walls:[], wallBoxes:[], cell:null }; P.warn.push("There is no room in the base for everything chosen: it is as big as it goes."); }
    Rb = lay.Rb;
    const xc = lay.xc, Hb = P.Hb, Ri = Rb - W, n = Math.max(96, segsFor(Rb, 96)), usbAng = lay.usbAng;
    // screw columns where nothing else is: four (or three) round the wall
    const busy = [[xc + tb.mn[0] - 7, zt - td / 2 - 7, xc + tb.mx[0] + 7, zt + td / 2 + 7], [xs[0] - 6, zs - S.shaftY - 7, xs[1] + 6, tabZ + 6], [-e - P.r - 9, -16, 12, 12],
      ...lay.wallBoxes.map(r => [r[0] - 5, r[1] - 5, r[2] + 5, r[3] + 5]), ...(lay.cell ? [[lay.cell.r[0] - 5, lay.cell.r[1] - 5, lay.cell.r[2] + 5, lay.cell.r[3] + 5]] : [])];
    const front = [0, Rb * 0.58], frontAng = Math.PI / 2;
    const free = a => { const x = Math.cos(a) * (Ri - 4), z = Math.sin(a) * (Ri - 4);
      if (busy.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) return false;
      return angDist(a, usbAng) > 0.35 && angDist(a, frontAng) > 0.3 && lay.walls.every(w => angDist(a, w.a) > w.h + 0.1); };
    const screws = [];
    for (const want of [45, 135, 225, 315]){ let best = null;
      for (let k = 0; k <= 40 && best === null; k++) for (const sg of [1, -1]){ const a = (want + sg * k) * Math.PI / 180; if (free(a) && screws.every(b => angDist(a, b) > 1)){ best = a; break; } }
      if (best !== null) screws.push(best); }
    const scr = screws.map(a => [Math.cos(a) * (Ri - 4), Math.sin(a) * (Ri - 4)]);
    // the shell: its wall (a notch up from the rim for the USB plug), the top with the stem's socket and the switch, the
    // socket's sleeve and its 45° ledge, the screw columns. Printed upside down
    const notchH = 3 + 12, nh = 6.5 / Rb, arc = (r, a0, a1, k) => { const L = []; for (let i = 0; i <= k; i++){ const a = a0 + (a1 - a0) * i / k; L.push([r * Math.cos(a), r * Math.sin(a)]); } return L; };
    // (Session 88) the wall in sectors between gaps; each part in the wall sits in a flat panel filling its gap
    const panels = lay.walls.map(w => { const it = FLOWER_WALL[w.key], pw = it.w + 8, ga = Math.asin(Math.min(0.95, pw / 2 / Rb)); return Object.assign({ it, pw, ga }, w); });
    const sectors = (gaps, y0, y1) => {
      if (!gaps.length) return [prismXZ(pCirc(Rb, 0, 0, n), [pCirc(Ri, 0, 0, n)], y0, y1)];
      const g = gaps.map(([a0, a1]) => { const base = gaps[0][0]; let s0 = a0; while (s0 < base) s0 += Math.PI * 2; while (s0 >= base + Math.PI * 2) s0 -= Math.PI * 2; return [s0, s0 + (a1 - a0)]; }).sort((p, q) => p[0] - q[0]);
      const out = [];
      g.forEach((gp, i) => { const from = gp[1], to = i + 1 < g.length ? g[i + 1][0] : g[0][0] + Math.PI * 2; if (to - from < 1e-3) return;
        const k = g.length === 1 ? n : Math.max(2, Math.ceil(n * (to - from) / (Math.PI * 2)));
        out.push(prismXZ([...arc(Rb, from, to, k), ...arc(Ri, to, from, k)], [], y0, y1)); });
      return out;
    };
    const pGaps = panels.map(q => [q.a - q.ga, q.a + q.ga]);
    const shell = [...sectors([[usbAng - nh, usbAng + nh], ...pGaps], 0, notchH), ...sectors(pGaps, notchH - 0.01, Hb - T + 0.01)];
    panels.forEach(q => {
      // the panel: across the gap (u) and up the wall (h), as thick as the wall; the gap's chord is its face
      const hw = q.pw / 2 + 0.3, top = Hb - T + 0.01, it = q.it;
      let outer = [[-hw, 0], [hw, 0], [hw, top], [-hw, top]], holes = [];
      if (it.notch){ const nw = 12.5 / 2 + c, nt = T + 3.2 + it.notch[1] / 2 + 1.5 + c;          // a plug's overmould, from the rim (no bridge)
        outer = [[-hw, 0], [-nw, 0], [-nw, nt], [nw, nt], [nw, 0], [hw, 0], [hw, top], [-hw, top]]; }
      if (it.hole){ const hc = q.key === "switch" ? 13 : 12;                                       // a teardrop, its point to the rim (up, as it prints)
        holes = [tearAB(it.hole / 2 + c, 0, -hc, 24).map(([u, v]) => [u, -v])]; }
      const rOut = Rb * Math.cos(q.ga), t = [-Math.sin(q.a), 0, Math.cos(q.a)], nn = [Math.cos(q.a), 0, Math.sin(q.a)];
      shell.push(affineSolid(prismXY(outer, holes, rOut - W - 0.3, rOut), cols([-t[0], -t[1], -t[2]], [0, 1, 0], nn), [0, 0, 0]));
    });
    const so = P.so, sockR = P.sockR, topHoles = [pCirc(so, 0, 0, 48)];
    if (s.control === "touch") topHoles.push(pCirc(1.6, front[0], front[1], 16)); else topHoles.push(pCirc(6.1 + c, front[0], front[1], 32));
    if (s.control === "touch"){
      // where the copper pad goes: a thin ring groove (a recess would be a ceiling, the base printing upside down)
      const ringHole = [...pCirc(12.6, front[0], front[1], 64)], inner = pCirc(11.6, front[0], front[1], 64);
      shell.push(prismXZ(pCirc(Rb, 0, 0, n), topHoles, Hb - T, Hb - 0.6));
      shell.push(prismXZ(pCirc(Rb, 0, 0, n), [pCirc(so, 0, 0, 48), ringHole], Hb - 0.61, Hb));
      shell.push(prismXZ(inner, [pCirc(1.6, front[0], front[1], 16)], Hb - 0.61, Hb));
    } else shell.push(prismXZ(pCirc(Rb, 0, 0, n), topHoles, Hb - T, Hb));
    const y1 = Hb - FL.sockB, ledge = so - FL.hole;
    shell.push(prismXZ(pCirc(sockR, 0, 0, 48), [pCirc(so, 0, 0, 48)], y1, Hb - T + 0.01));
    shell.push(revolveLoop([[FL.hole, y1 - ledge], [sockR, y1 - ledge - (sockR - so)], [sockR, y1 + 0.01], [so, y1 + 0.01]], 48));
    scr.forEach(([x, z]) => shell.push(prismXZ(pCirc(4.5, x, z, 24), [pCirc(PART_FASTENERS.M3.pilot / 2, x, z, 16)], T, Hb - T + 0.01)));
    // the floor: screwed up into the columns; the servo's bracket stands on it (a U slot: the servo drops in) and the board's tray
    const floorP = [prismXZ(pCirc(Ri - c, 0, 0, n), scr.map(([x, z]) => pCirc(PART_FASTENERS.M3.clear / 2, x, z, 16)), 0, T)];
    const slot = [bodyX - S.L / 2 - c, bodyX + S.L / 2 + c], plateTop = P.yC + S.W / 2 + 4;
    const plate = [[xs[0], T - 0.01], [xs[1], T - 0.01], [xs[1], plateTop], [slot[1], plateTop], [slot[1], P.yC - S.W / 2 - c], [slot[0], P.yC - S.W / 2 - c], [slot[0], plateTop], [xs[0], plateTop]];
    const tabHoles = [bodyX - S.holes / 2, bodyX + S.holes / 2].map(x => tearAB(S.pilot / 2, x, P.yC, 12));
    floorP.push(prismXY(plate, tabHoles, tabZ - T, tabZ));
    floorP.push(affineSolid(tray.solid, PART_I, [xc, T - 0.01, zt]));
    // (Session 88) a battery's cradle: a low rim round it; a board in the wall's cradle: a rim on three sides, open to the wall
    if (lay.cell){ const r = lay.cell.r, rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      floorP.push(prismXZ(rect(...r), [rect(r[0] + 1.6, r[1] + 1.6, r[2] - 1.6, r[3] - 1.6)], T - 0.01, T + (lay.cell.edge ? Math.min(12, lay.cell.h * 0.35) : Math.min(6, lay.cell.h * 0.6)))); }
    panels.filter(q => q.it.board).forEach(q => {
      const [bl, bw] = q.it.board, nn = [Math.cos(q.a), Math.sin(q.a)], t = [-Math.sin(q.a), Math.cos(q.a)], P2 = (d, u) => [nn[0] * (Ri - d) + t[0] * u, nn[1] * (Ri - d) + t[1] * u];
      const L = bl + c, Wd = bw / 2 + c, k = 1.2, d0 = 0.2;
      for (const quad of [[[d0, -Wd - k], [d0 + L, -Wd - k], [d0 + L, -Wd], [d0, -Wd]], [[d0, Wd], [d0 + L, Wd], [d0 + L, Wd + k], [d0, Wd + k]], [[d0 + L, -Wd - k], [d0 + L + k, -Wd - k], [d0 + L + k, Wd + k], [d0 + L, Wd + k]]])
        floorP.push(prismXZ(quad.map(([d, u]) => P2(d, u)), [], T - 0.01, T + 3));
    });
    return { shell:mergeSolids(shell), floor:mergeSolids(floorP), Rb, Ri, Hb, front, screws:scr, usbAng, notchH, tray:{ xc, zt, w:tw, d:td, b:tb }, zs, tabZ, bodyX, xs,
      walls:panels.map(q => ({ key:q.key, a:q.a, name:q.it.name })), cell:lay.cell };
  }
  // the bought parts, as plain shapes for the picture of the lamp (never printed)
  function flowerBought(P, s, B){
    const S = P.S, out = [];
    out.push({ name:`NeoPixel ring (${s.led})`, solid:prismXZ(pCirc(P.ring.od / 2, 0, 0, 64), [pCirc(P.ring.id / 2, 0, 0, 48)], P.yDisc, P.yDisc + FL.ledH), colour:"#e8e8e8" });
    out.push({ name:S.label, solid:pBox(B.bodyX - S.L / 2, B.bodyX + S.L / 2, P.yC - S.W / 2, P.yC + S.W / 2, B.zs - S.shaftY, B.zs - S.shaftY + S.H), colour:"#2e6fd8" });
    const bd = PART_BOARDS[s.board], tb = B.tray;
    out.push({ name:bd.label, solid:pBox(tb.xc - bd.w / 2, tb.xc + bd.w / 2, 3 + 6, 3 + 7.6, tb.zt - bd.d / 2, tb.zt + bd.d / 2), colour:"#1f7a4d" });
    // (Session 88) the battery in its holder, the boards in the wall's cradles, the jack and the switch in the wall
    if (B.cell){ const r = B.cell.r, C1 = P.PW.cell; out.push({ name:C1.name, solid:pBox(r[0] + 2.1, r[2] - 2.1, 3, 3 + B.cell.h, r[1] + 2.1, r[3] - 2.1), colour:"#3a3d42" }); }
    (B.walls || []).forEach(w => { const it = FLOWER_WALL[w.key], nn = [Math.cos(w.a), Math.sin(w.a)], t = [-Math.sin(w.a), Math.cos(w.a)];
      if (it.board){ const [bl, bw] = it.board, pts = [[0.4, -bw / 2], [0.4 + bl, -bw / 2], [0.4 + bl, bw / 2], [0.4, bw / 2]].map(([d, u]) => [nn[0] * (B.Ri - d) + t[0] * u, nn[1] * (B.Ri - d) + t[1] * u]);
        out.push({ name:it.name, solid:prismXZ(pts, [], 3, 3 + 1.6 + 3.2), colour:"#1f7a4d" }); }
      else { const hc = w.key === "switch" ? 13 : 12, L = it.d - 2;
        out.push({ name:it.name, solid:affineSolid(prismXY(pCirc(it.hole / 2 - 0.3, 0, 0, 24), [], -L / 2, L / 2 + 3), cols([-t[0], 0, -t[1]], [0, 1, 0], [nn[0], 0, nn[1]]), [nn[0] * (B.Ri - L / 2), hc, nn[1] * (B.Ri - L / 2)]), colour:"#2b2b2b" }); }
    });
    return out;
  }
  function flowerMake(raw, opts){
    const s = flowerClean(raw), c = Math.max(0, Math.min(1, opts && Number.isFinite(+opts.clearance) ? +opts.clearance : PART_CLEARANCE));
    const P = flowerPlan(s, c);
    const petal = petalSolid(P, s, c), head = flowerHead(P, s, c), runner = flowerRunner(P, s, c), slider = flowerSlider(P, s, c), base = flowerBase(P, s, c);
    const stem = prismXZ(pCirc(FL.stemOD / 2, 0, 0, 48), [stemBore(c)], 0, P.stemLen);
    const crank = part("servoHorn", { servo:P.SV.horn, arm:P.r, holes:1, pin:2 }, { clearance:c });
    const link = part("hornLink", { length:+P.l.toFixed(2), pinA:FL.pin, pinB:FL.pin, width:FL.linkW, thick:FL.linkT }, { clearance:c });
    const conrod = part("hornLink", { length:+P.oc.b.toFixed(2), pinA:2, pinB:2, width:6, thick:3 }, { clearance:c });
    // where the rod's top is at closed: the runner's disc top; its bottom: in the slider block
    const yHubC = P.yPiv + P.yHub0, yRunTop = yHubC + runner.pinY, ySlider0 = P.yC + P.oc.xStart - P.blockPin;
    const rod = Math.ceil(yRunTop - (ySlider0 + P.blockH - 8) + 0.5);
    // the printed parts, in their own frames (each prints as it is), with a count
    const printed = [
      { key:"petal", name:"Petal", count:P.N, solid:affineSolid(petal.solid, rotZ(petal.psi), [0, 0, 0]), role:"petal" },
      { key:"head", name:"Head", count:1, solid:affineSolid(head.solid, PART_I, [0, -head.bottom, 0]), role:"body" },
      { key:"runner", name:"Runner", count:1, solid:runner.solid, role:"body" },
      { key:"link", name:"Petal link", count:P.N, solid:link.solid, role:"body" },
      { key:"stem", name:"Stem", count:1, solid:stem, role:"body" },
      { key:"base", name:"Base", count:1, solid:affineSolid(base.shell, rotXpi, [0, base.Hb, 0]), role:"body" },
      { key:"floor", name:"Base floor", count:1, solid:base.floor, role:"body" },
      { key:"crank", name:"Crank", count:1, solid:crank.solid, role:"body" },
      { key:"conrod", name:"Crank rod", count:1, solid:conrod.solid, role:"body" },
      { key:"slider", name:"Rod block", count:1, solid:slider.solid, role:"body" }
    ];
    printed.forEach(p => { const b = solidBounds(p.solid); p.solid = affineSolid(p.solid, PART_I, [-(b.mn[0] + b.mx[0]) / 2, -b.mn[1], -(b.mn[2] + b.mx[2]) / 2]); });
    // the lamp at a bloom t (0 closed, 1 open): every printed part where it goes, and the bought ones
    const assembly = t => {
      t = Math.max(0, Math.min(1, +t || 0));
      const th = (P.oc.start + (P.oc.end - P.oc.start) * t) * P.D, x = crankSliderX(P.r, P.oc.b, P.oc.e, th / P.D), drop = P.oc.xStart - x;
      const a = P.angleFor(drop), yH = P.yPiv + P.hubY(a, P.l), out = [];
      const put = (name, solid, M, tr, role) => out.push({ name, solid:affineSolid(solid, M, tr), role });
      for (let i = 0; i < P.N; i++){
        const Ry = rotY(i / P.N * Math.PI * 2), L = P.lugAt(a), lugP = [P.Rp + L[0], P.yPiv + L[1], 0], hubP = [P.Rh, yH, 0];
        put(`Petal ${i + 1}`, petal.solid, mmul(Ry, rotZ(-a)), mvec(Ry, [P.Rp, P.yPiv, 0]), "petal");
        const d = v3.sub(lugP, hubP), len = Math.hypot(d[0], d[1]), u = [d[0] / len, d[1] / len, 0], zz = [0, 0, 1], nn = v3.cross(u, zz);
        const M = mmul(Ry, cols(u, zz, nn)), o = v3.add(hubP, v3.mul(zz, -FL.linkT / 2));
        put(`Petal link ${i + 1}`, link.solid, M, mvec(Ry, o), "body");
      }
      put("Head", head.solid, PART_I, [0, P.yDisc, 0], "body");
      put("Runner", runner.solid, rotXpi, [0, yH + runner.pinY, 0], "body");
      put("Stem", stem, PART_I, [0, P.stemBottom, 0], "body");
      put("Base", base.shell, PART_I, [0, 0, 0], "body");
      put("Base floor", base.floor, PART_I, [0, 0, 0], "body");
      const piv = [-P.oc.e, P.yC, base.zs], arm = [Math.sin(th), Math.cos(th), 0], zz = [0, 0, 1];
      put("Crank", crank.solid, cols(arm, zz, v3.cross(arm, zz)), piv, "body");
      const cp = v3.add(piv, v3.mul(arm, P.r)), sp = [0, P.yC + x, 0], dd = v3.sub(sp, cp), dl = Math.hypot(dd[0], dd[1]), du = [dd[0] / dl, dd[1] / dl, 0];
      put("Crank rod", conrod.solid, cols(du, zz, v3.cross(du, zz)), [cp[0], cp[1], -8.4], "body");
      put("Rod block", slider.solid, PART_I, [0, P.yC + x - P.blockPin, 0], "body");
      const y0r = P.yC + x - P.blockPin + P.blockH - 8;
      out.push({ name:`${FL.rod} mm rod`, solid:prismXZ(pCirc(FL.rod / 2, 0, 0, 16), [], y0r, y0r + rod), role:"bought", colour:"#b0b4ba" });
      flowerBought(P, s, base).forEach(q => out.push(Object.assign({ role:"bought" }, q)));
      return { parts:out, t, angle:a / P.D, drop, crank:th / P.D, hub:yH };
    };
    const info = flowerInfo(P, s, c, { rod, base, runner, petal, assembly });
    return { settings:s, clearance:c, printed, assembly, info, plan:P };
  }
  // the checks over the whole travel, what it needs, the notes, the travel table and the sketch
  function flowerInfo(P, s, c, X){
    const D = P.D, pts = [];
    for (let j = 1; j <= 24; j++) for (let i = 0; i <= 6; i++) pts.push(petalPoint(P, i / 6, 0.03 + 0.95 * j / 24));
    const at = (p, i, a) => mvec(rotY(i / P.N * Math.PI * 2), v3.add(mvec(rotZ(-a), p), [P.Rp, P.yPiv, 0]));
    const ts = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1], checks = [];
    const add = (key, name, worst, need, tWorst, why) => checks.push({ key, name, ok:worst >= need, worst:+worst.toFixed(2), need, t:tWorst, why });
    const segDist = (p, a, b) => { const ab = v3.sub(b, a), t = Math.max(0, Math.min(1, v3.dot(v3.sub(p, a), ab) / v3.dot(ab, ab))); return Math.hypot(...v3.sub(p, v3.add(a, v3.mul(ab, t)))); };
    let wPP = Infinity, tPP = 0, wPD = Infinity, tPD = 0, wRP = Infinity, tRP = 0, wLP = Infinity, tLP = 0;
    const Rr = X.runner.Rr, rows = [];
    for (const t of ts){
      const th = P.oc.start + (P.oc.end - P.oc.start) * t, x = crankSliderX(P.r, P.oc.b, P.oc.e, th), drop = P.oc.xStart - x, a = P.angleFor(drop), yH = P.yPiv + P.hubY(a, P.l);
      rows.push([Math.round(t * 180), +drop.toFixed(1), +(a / D).toFixed(1)]);
      const A = pts.map(p => at(p, 0, a)), B = pts.map(p => at(p, 1, a));
      for (const p of A) for (const q of B){ const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - s.wall; if (d < wPP){ wPP = d; tPP = t; } }
      pts.forEach((p, k) => { if (Math.hypot(p[0], p[1]) < 5.5) return; const w = A[k], r = Math.hypot(w[0], w[2]);
        if (r < P.Rd + 1){ const d = w[1] - P.yDisc - s.wall / 2; if (d < wPD){ wPD = d; tPD = t; } }
        if (w[1] > yH - 3.4 && w[1] < yH + 6.2){ const d = r - s.wall / 2 - Rr; if (d < wRP){ wRP = d; tRP = t; } } });
      const L = P.lugAt(a), lugP = [P.Rp + L[0], P.yPiv + L[1], 0], hubP = [P.Rh, yH, 0];
      pts.forEach((p, k) => { if (Math.hypot(p[0] - P.lug[0], p[1] - P.lug[1]) < 6) return; const d = segDist(A[k], hubP, lugP) - s.wall / 2 - FL.linkW / 2; if (d < wLP){ wLP = d; tLP = t; } });
    }
    add("petals", "Petals clear each other all the way", wPP, 0.3, tPP, "the gap between neighbouring petals");
    add("head", "Petals clear the head as they open", wPD, 0.5, tPD, "the lowest part of a petal over the head's disc");
    add("runner", "The runner clears the petals", wRP, 1, tRP, "the room round the runner inside the bud");
    add("links", "The links clear the petals' insides", wLP, 0.8, tLP, "a link's edge to the petal it pushes");
    const yOpen = P.yPiv + P.hubY(P.angleFor(P.stroke), P.l);
    add("led", "The runner stays above the LEDs when open", yOpen - 3.2 - (P.yLedTop + 2), 1, 1, "the runner's lowest point over the ring and its lip");
    add("rod", "The rod and the LED wires pass through the ring", P.ring.id / 2 - FL.hole, 1, 0, "the ring's hole round the head's");
    // holding itself: the petals' weight on the rod, turned into a torque on the crank 4° past its dead centre
    const vol = Math.abs(signedVolume(X.petal.solid)), mass = vol / 1000 * 1.27, cog = (a, i) => { let y = 0; for (const p of pts) y += at(p, i, a)[1]; return y / pts.length; };
    const force = drop => { const e = 0.05, a0 = P.angleFor(Math.max(0, drop - e)), a1 = P.angleFor(drop + e); return P.N * mass / 1000 * 9.81 * (cog(a0, 0) - cog(a1, 0)) / (Math.min(drop, e) + e); };
    const dxdth = th => Math.abs(crankSliderX(P.r, P.oc.b, P.oc.e, th + 0.01) - crankSliderX(P.r, P.oc.b, P.oc.e, th - 0.01)) / (0.02 * D);
    const tqClosed = Math.abs(force(0.06)) * dxdth(P.oc.start), tqOpen = Math.abs(force(P.stroke - 0.06)) * dxdth(P.oc.end);
    const friction = P.SV.big ? 80 : 20;                                               // N·mm: an unpowered servo's gears, typical (not measured)
    const hold = { closed:+tqClosed.toFixed(3), open:+tqOpen.toFixed(3), friction, ok:Math.max(tqClosed, tqOpen) < friction / 3 };
    const bd = PART_BOARDS[s.board], screws = X.base.screws.length;
    const bom = [[1, P.S.label], [1, `NeoPixel ring, ${s.led} LEDs (${P.ring.od} mm)`], [1, bd.label], [1, `${FL.rod} mm rod (steel, brass or carbon), ${X.rod} mm long`],
      [3 * P.N, "pins cut from 1.75 mm filament, 12 mm long (petals, lugs, runner)"], [2, "M2 × 12 screws and nuts (the crank's pins)"], [screws, "M3 × 8 screws (the base's floor)"],
      [s.control === "touch" ? 1 : 1, s.control === "touch" ? "24 mm disc of copper tape (the touch pad) and a wire" : "12 mm round push button (panel mount)"],
      [1, `3 thin silicone wires, about ${Math.round(s.stem + 180)} mm (the ring to the board)`], ...flowerPowerBom(P.PW, s), [4, "stick-on rubber feet"]];
    const notes = [
      `Petals: print standing on their pin, in translucent PETG or PLA (they glow), ${s.wall} mm walls. No support.`,
      "Head: upright, cone down. Base: upside down (its top on the bed). Floor, runner, links and the crank: flat, as they are. No support anywhere.",
      `Open to closed is 180° of the servo: the crank goes ${FL.over}° past each dead centre, so the lamp holds open or closed with the servo off (the sketch switches it off).`,
      `It opens by ${P.openReached.toFixed(0)}°, the rod moving ${P.stroke.toFixed(1)} mm. Typical sizes for the servo, ring and board: check yours.`
    ];
    const assembly = [
      "Push the filament pins through the head's cheeks and each petal's knuckle; trim them flush.",
      "Pin a link to each petal's lug, then all the links to the runner's cheeks.",
      `Feed the ${FL.rod} mm rod down through the runner, the head and the stem; glue the runner at the rod's top.`,
      "Thread the ring's three wires down the stem beside the rod and solder them to the ring; seat the ring in the head's lip.",
      `Screw the servo into its bracket; run the sketch once so it moves to closed, then fit the crank pointing ${(P.oc.start).toFixed(0)}° from straight up, towards the rod.`,
      "Pin the crank rod between the crank and the rod block; push the block onto the rod's lower end and glue it.",
      "Fit the board in its tray, the USB plug through the notch; wire the servo, the ring and the touch pad or button.",
      ...flowerPowerSteps(P.PW),
      "Screw the floor on. Touch the pad: the flower opens and lights up; touch again to close."
    ];
    notes.push(flowerPowerNote(P.PW, s));
    return { checks, ok:checks.every(q => q.ok), hold, bom, notes, assembly, travel:{ input:"servo angle (°)", rows, output:"rod drop (mm), petal angle (°)" },
      size:{ base:[2 * X.base.Rb, X.base.Hb], height:+(P.yPiv + P.Hf + 2).toFixed(1), flower:2 * P.Rf, open:+P.openReached.toFixed(1), stroke:+P.stroke.toFixed(2) },
      crank:{ arm:P.r, rod:+P.oc.b.toFixed(1), offset:+P.oc.e.toFixed(2), start:+P.oc.start.toFixed(1), end:+P.oc.end.toFixed(1) },
      link:+P.l.toFixed(2), rod:X.rod, warn:P.warn.slice(), sketch:flowerSketch(s, P),
      power:Object.assign(flowerPowerLife(P.PW, s), { walls:X.base.walls.map(w => ({ key:w.key, a:+w.a.toFixed(4), name:w.name })), cell:X.base.cell ? { edge:X.base.cell.edge, h:X.base.cell.h } : null }) };
  }
  // (Session 88) what the power needs, how to fit and wire it, and how long a battery lasts
  function flowerPowerBom(PW, s){
    const W = FLOWER_WALL;
    if (PW.port === "usbc") return [[1, W.usbc.name], [1, "USB-C cable and a 5 V charger (2 A)"]];
    if (PW.port === "dc") return [[1, W.dc.name], [1, "5 V, 2 A power supply with a 5.5 × 2.1 mm plug"]];
    if (!PW.cell) return [[1, "USB cable for the board, and a 5 V USB charger"]];
    const cells = s.power === "2x18650" ? [[2, "18650 cells, protected, flat top"]] : s.power === "18650" ? [[1, "18650 cell, protected, flat top"]] : s.power === "3xAA" ? [[3, "AA cells"]] : [];
    return [[1, PW.cell.name], ...cells, ...(PW.charge ? [[1, W.charge.name], [1, "USB-C cable (to charge it)"]] : []), [1, W.switch.name]];
  }
  function flowerPowerSteps(PW){
    if (PW.port === "usbc") return ["Push the USB-C socket board into its cradle, its socket in the notch in the wall (a dab of hot glue); wire its 5 V and ground to the servo, the ring and the board's 5 V pin."];
    if (PW.port === "dc") return ["Screw the DC jack into its hole in the wall (the nut inside); wire its centre (+) and sleeve (−) to the servo, the ring and the board's 5 V pin."];
    if (!PW.cell) return [];
    return [`Seat the ${PW.cell.name.split(" (")[0].replace(/,.*$/, "")} in its cradle on the floor (a dab of hot glue or a strip of double-sided tape).`,
      ...(PW.charge ? ["Push the charge board into its cradle, its USB-C port in the notch in the wall (a dab of hot glue)."] : []),
      "Screw the push switch into its hole in the wall (the nut inside).",
      PW.charge ? "Wire: battery to the charge board's battery pads; its 5 V out through the switch to the servo, the ring and the board's 5 V pin; every ground together."
        : "Wire: the holder's + through the switch to the servo, the ring and the board's VIN pin; every ground together."];
  }
  function flowerPowerNote(PW, s){
    if (PW.port === "usbc" || PW.port === "dc") return `Power: 5 V through the ${PW.port === "dc" ? "DC jack" : "USB-C socket"} in the wall, to the servo, the ring and the board. The board's own USB stays reachable through its notch, for the sketch.`;
    if (!PW.cell) return "Power: the board's own USB, through the notch in the wall. A 5 V, 2 A charger copes with the servo and the ring together.";
    return PW.charge ? `Power: ${PW.label.toLowerCase()}. The charge board lifts the cell's 3.7 V to 5 V for the servo, the ring and the board, and charges it from its USB-C port; the switch cuts the 5 V. Use protected cells.`
      : "Power: three AA cells, 4.5 V straight to the servo, the ring and the board's VIN pin (the board's regulator needs fresh cells). The switch cuts it.";
  }
  // typical draws (not measured): the ring at the sketch's brightness about 12 mA an LED, each LED 0.6 mA when dark; the board
  function flowerPowerLife(PW, s){
    if (!PW.cell) return { label:PW.label, battery:false };
    const esp = s.board === "esp32devkit", leds = +s.led, lit = leds * 12 + (esp ? 70 : 25), dark = leds * 0.6 + (esp ? 45 : 15);
    const usable = PW.charge ? PW.mAh * PW.V * 0.85 / 5 : PW.mAh * 0.9;                    // mAh at 5 V (the charge board's boost loses about 15%)
    return { label:PW.label, battery:true, mAh:PW.mAh, litHours:+(usable / lit).toFixed(1), darkDays:+(usable / dark / 24).toFixed(1), litmA:Math.round(lit), darkmA:+dark.toFixed(1) };
  }
  function flowerSketch(s, P){
    const esp = s.board === "esp32devkit", touch = s.control === "touch";
    return [
      "// Leterlabs Studio: the blooming flower lamp. " + (touch ? "Touch the pad" : "Press the button") + ": the flower opens and the light fades in.",
      "// Again: the light fades out and it closes. The servo is switched off at rest: the crank holds the flower by itself.",
      `// ${FLOWER_STYLES[s.style].label}, ${s.petals} petals, ${P.S.label}, NeoPixel ring of ${s.led}. Libraries: Adafruit NeoPixel` + (esp ? ", ESP32Servo." : ", Servo."),
      esp ? "#include <ESP32Servo.h>" : "#include <Servo.h>",
      "#include <Adafruit_NeoPixel.h>",
      "",
      `const int SERVO_PIN = ${esp ? 18 : 9};`,
      `const int LED_PIN = ${esp ? 5 : 6};`,
      `const int LED_COUNT = ${s.led};`,
      touch ? (esp ? "const int TOUCH_PIN = T0;        // GPIO 4: the copper pad" : "const int TOUCH_PIN = 2;         // a TTP223 touch module's output") : "const int BUTTON_PIN = 2;        // to GND when pressed",
      "const int CLOSED_US = 500, OPEN_US = 2500;   // the servo's ends: 0° is closed, 180° open (adjust if yours stops short)",
      "const int STEP_MS = 12;                        // a slower bloom: make it bigger",
      "",
      "Servo servo;",
      "Adafruit_NeoPixel ring(LED_COUNT, LED_PIN, NEO_GRB + NEO_KHZ800);",
      "bool isOpen = false;",
      "",
      "bool pressed() {",
      touch ? (esp ? "  return touchRead(TOUCH_PIN) < 30;   // lower when touched: print touchRead() to tune" : "  return digitalRead(TOUCH_PIN) == HIGH;") : "  return digitalRead(BUTTON_PIN) == LOW;",
      "}",
      "",
      "void light(int level) {           // 0..255, a warm white",
      "  for (int i = 0; i < LED_COUNT; i++) ring.setPixelColor(i, ring.Color(level, level * 3 / 4, level / 3));",
      "  ring.show();",
      "}",
      "",
      "void bloom(bool open) {",
      "  servo.attach(SERVO_PIN, CLOSED_US, OPEN_US);",
      "  for (int k = 0; k <= 180; k++) {",
      "    int a = open ? k : 180 - k;",
      "    servo.write(a);",
      "    light(open ? k * 255 / 180 : 255 - k * 255 / 180);",
      "    delay(STEP_MS);",
      "  }",
      "  delay(300);",
      "  servo.detach();                 // off: the over-centre crank holds it",
      "}",
      "",
      "void setup() {",
      touch ? (esp ? "" : "  pinMode(TOUCH_PIN, INPUT);") : "  pinMode(BUTTON_PIN, INPUT_PULLUP);",
      "  ring.begin();",
      "  light(0);",
      "  servo.attach(SERVO_PIN, CLOSED_US, OPEN_US);",
      "  servo.write(0);                 // closed: fit the crank now (see the steps)",
      "  delay(800);",
      "  servo.detach();",
      "}",
      "",
      "void loop() {",
      "  if (pressed()) {",
      "    isOpen = !isOpen;",
      "    bloom(isOpen);",
      "    while (pressed()) delay(20);",
      "  }",
      "  delay(20);",
      "}",
      ""
    ].filter(l => l !== null).join("\n");
  }

  // ---------- the bird house (Session 89): a nest box sized for its bird, the front sliding out for cleaning, and a loft under
  // the roof for a camera looking down at the nest, a motion sensor and a battery (the owner's own bird house, as one design) ----------
  // Typical figures from nest-box guidance (check your own country's): the hole by species, at least 125 mm from its bottom to
  // the floor so a cat's paw can't reach the chicks, and the inside floor
  const BIRDS = {
    bluetit:  { label:"Blue tit, coal tit (25 mm hole)", hole:25, floor:110, up:125 },
    greattit: { label:"Great tit, tree sparrow (28 mm hole)", hole:28, floor:120, up:125 },
    sparrow:  { label:"House sparrow (32 mm hole)", hole:32, floor:125, up:125 },
    starling: { label:"Starling (45 mm hole)", hole:45, floor:150, up:150 },
    robin:    { label:"Robin, wren (open front)", hole:0, floor:120, up:0, open:100 }
  };
  const BIRD_SETTINGS = {
    bird:{ opts:Object.keys(BIRDS), def:"greattit", label:"For" },
    room:[0, 0, 60, 5, "More room inside (mm)"],
    tall:[0, 0, 80, 5, "Taller inside (mm)"],
    wall:[3, 2.4, 6, 0.2, "Walls (mm)"],
    guard:[15, 0, 30, 1, "Guard round the hole (mm deep, 0: none)"],
    overhang:[40, 15, 80, 1, "Roof over the front (mm)"],
    slope:[15, 8, 30, 1, "Roof slope (°)"],
    keyholes:{ opts:["one", "two"], def:"one", label:"Hang it by" },
    camera:{ opts:["esp32cam", "none"], def:"esp32cam", label:"Camera" },
    sensor:{ opts:["am312", "none"], def:"am312", label:"Motion sensor" },
    power:{ opts:["18650", "2x18650", "usbc", "none"], def:"18650", label:"Power" },
    solar:{ opts:["none", "small", "large"], def:"small", label:"Solar panel" },
    visits:[30, 1, 200, 1, "Visits a day (for the battery)"]
  };
  const BIRD_SOLAR = { small:{ label:"5 V 1 W panel (110 × 60 mm)", w:110, d:60, wh:2 }, large:{ label:"5 V 2 W panel (136 × 110 mm)", w:136, d:110, wh:4 } };
  const BH = { c:0.3, ct:2.4, lt:2.4, rt:3, rimD:12, rimT:2, col:8, lip:3 };
  function birdClean(raw){
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}, out = {};
    for (const [k, sp] of Object.entries(BIRD_SETTINGS)){
      if (Array.isArray(sp)){ const v = +r[k], [d, lo, hi, st] = sp; out[k] = Number.isFinite(v) ? +Math.min(hi, Math.max(lo, Math.round(v / st) * st)).toFixed(4) : d; }
      else out[k] = typeof r[k] === "string" && sp.opts.includes(r[k]) ? r[k] : sp.def;
    }
    return out;
  }
  function birdPlan(s){
    const B = BIRDS[s.bird], t = s.wall, c = BH.c, W = B.floor + s.room, D = B.floor + s.room, k = Math.min(2, t - 1.2), tp = Math.max(3, t);
    const open = !!B.open, hole = B.hole, up = B.up, warn = [];
    const Hn = Math.ceil((open ? 160 : up + hole + 45) + s.tall);                 // inside, the floor's top to the ceiling
    const zB = -D / 2 - t, zF = D / 2 + tp + c + BH.lip, Wout = W + 2 * t, Dout = zF - zB, yTop = t + Hn;
    // with no camera there is nothing to power: the battery, the socket and the panel are left out, and it says so
    const noCam = s.camera === "none";
    const PW = noCam ? { label:"None" } : { "18650":FLOWER_POWER["18650"], "2x18650":FLOWER_POWER["2x18650"], usbc:{ label:"A USB-C socket (5 V)", port:"usbc" }, none:{ label:"None" } }[s.power];
    const solar = PW.cell ? BIRD_SOLAR[s.solar] || null : null;
    const unused = noCam ? [s.power === "none" ? "" : s.power === "usbc" ? "the USB-C socket" : "the battery", s.solar === "none" ? "" : "the solar panel"].filter(Boolean) : [];
    if (unused.length) warn.push(`With no camera there is nothing to power, so ${unused.join(" and ")} ${unused.length > 1 ? "are" : "is"} left out.`);
    else if (s.solar !== "none" && !PW.cell) warn.push("A solar panel needs a battery to charge: choose one under Power.");
    if (s.sensor !== "none" && s.camera === "none") warn.push("The motion sensor wakes the camera: with no camera it has nothing to do, so it is left out.");
    // the loft: tall enough at its low front for the battery and the camera board; higher at the back (the roof slopes down to the
    // front, so rain runs off over the hole's overhang and away from the wall or tree it hangs on), where the switch and the port go
    const tanS = Math.tan(s.slope * Math.PI / 180), elec = s.camera !== "none" || PW.cell || PW.port;
    const hF = Math.ceil(BH.ct + (elec ? Math.max(30, PW.cell ? PW.cell.w + 6 : 0) : 18)), hB = Math.ceil(hF + Dout * tanS);   // low at the front, high at the back
    return { s, B, t, c, W, D, k, tp, open, hole, up, Hn, zB, zF, Wout, Dout, yTop, PW, solar, tanS, hB, hF, elec, warn,
      cam:s.camera !== "none", pir:s.camera !== "none" && s.sensor !== "none" };
  }
  // the body: floor, back and sides, grooves for the front, vents, drain holes, the corner columns the loft screws to, keyholes
  function birdBody(P){
    const { t, c, W, D, k, tp, zB, zF, Wout, Hn, yTop } = P, out = [];
    const drains = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => pCirc(3, a * (W / 2 - 14), b * (D / 2 - 14), 16));
    out.push(prismXZ([[-Wout / 2, zB], [Wout / 2, zB], [Wout / 2, zF], [-Wout / 2, zF]], drains, 0, t));
    // vents: slots near the top of each side, pointed at the top (the body prints upright)
    const vents = [-1, 0, 1].map(i => { const z = i * D / 4, y0 = yTop - 32, y1 = yTop - 12; return [[z - 1.5, y0], [z + 1.5, y0], [z + 1.5, y1 - 1.5], [z, y1], [z - 1.5, y1 - 1.5]]; });
    for (const sg of [-1, 1]){
      const x0 = sg * (W / 2 + k), x1 = sg * (W / 2 + t), xi = sg * W / 2;
      out.push(prismZY([[-D / 2 - 0.01, t - 0.01], [zF, t - 0.01], [zF, yTop], [-D / 2 - 0.01, yTop]], vents, Math.min(x0, x1), Math.max(x0, x1)));          // the outer layer
      out.push(prismZY([[-D / 2 - 0.01, t - 0.01], [D / 2 - c, t - 0.01], [D / 2 - c, yTop], [-D / 2 - 0.01, yTop]], vents, Math.min(xi, x0), Math.max(xi, x0)));   // the inner, behind the groove
      out.push(prismZY([[D / 2 + tp + c, t - 0.01], [zF, t - 0.01], [zF, yTop], [D / 2 + tp + c, yTop]], [], Math.min(xi, x0), Math.max(xi, x0)));                // in front of it: the lip
    }
    // the back, with one keyhole (or two): a head hole and a slot up from it, their tops pointed; behind, a pocket for the head
    const kys = P.s.keyholes === "two" ? [-W / 4, W / 4] : [0], yk = t + Hn * 0.62;
    const key = x => { const r = 4.75, L = [], a0 = 40 * Math.PI / 180; for (let i = 0; i <= 20; i++){ const a = Math.PI - a0 + (Math.PI + 2 * a0) * i / 20; L.push([x + r * Math.cos(a), yk + r * Math.sin(a)]); }
      const sh = r * Math.sin(a0) + (r * Math.cos(a0) - 2.25) * Math.tan(50 * Math.PI / 180);
      L.push([x + 2.25, yk + sh], [x + 2.25, yk + 9], [x, yk + 9 + 2.25 * Math.tan(50 * Math.PI / 180)], [x - 2.25, yk + 9], [x - 2.25, yk + sh]); return L; };
    out.push(affineSolid(prismXY([[-Wout / 2, t - 0.01], [Wout / 2, t - 0.01], [Wout / 2, yTop], [-Wout / 2, yTop]], kys.map(key), zB, -D / 2 + 0.01), PART_I, [0, 0, 0]));
    kys.forEach(x => {
      const pocket = [[x - 5.2, yk - 6.5], [x + 5.2, yk - 6.5], [x + 5.2, yk + 14], [x, yk + 14 + 5.2 * Math.tan(50 * Math.PI / 180)], [x - 5.2, yk + 14]];
      out.push(prismXY([[x - 8, yk - 9], [x + 8, yk - 9], [x + 8, yk + 22], [x - 8, yk + 22]], [pocket], -D / 2 - 0.01, -D / 2 + 3.5));
      out.push(prismXY([[x - 8, yk - 9], [x + 8, yk - 9], [x + 8, yk + 22], [x - 8, yk + 22]], [], -D / 2 + 3.49, -D / 2 + 5.1));
      out.push(prismZY([[-D / 2 - 0.01, yk - 9 - 6.2], [-D / 2 + 5.1, yk - 9 + 0.01], [-D / 2 - 0.01, yk - 9 + 0.01]], [], x - 8, x + 8));   // a 50° wedge under it
    });
    // the corner columns, each with a pilot hole from the top for the loft's screws
    const cols4 = birdColumns(P);
    cols4.forEach(([x, z]) => { const h = BH.col / 2;
      out.push(prismXZ([[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]], [], t - 0.01, yTop - 14));
      out.push(prismXZ([[x - h, z - h], [x + h, z - h], [x + h, z + h], [x - h, z + h]], [pCirc(PART_FASTENERS.M3.pilot / 2, x, z, 16)], yTop - 14.01, yTop)); });
    return mergeSolids(out);
  }
  const birdColumns = P => { const h = BH.col / 2; return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * (P.W / 2 - h + 0.01), b > 0 ? P.D / 2 - h - 0.5 : -P.D / 2 + h - 0.01]); };
  // the front: printed flat, its inside down (the fledglings' ladder cut into it); the hole and its guard ring; a finger notch
  function birdFront(P){
    const { W, k, c, tp, Hn, hole, up, open } = P, hw = W / 2 + k - c, top = open ? P.B.open : Hn - c, out = [];
    const notch = []; for (let i = 0; i <= 12; i++){ const a = Math.PI + Math.PI * i / 12; notch.push([10 * Math.cos(a), top + 10 * Math.sin(a)]); }
    const outline = open ? [[-hw, 0], [hw, 0], [hw, top], [-hw, top]] : [[-hw, 0], [hw, 0], [hw, top], ...notch.reverse(), [-hw, top]];
    const holeC = up + hole / 2, holes = open ? [] : [pCirc(hole / 2, 0, holeC, 64)];
    const rungs = []; if (!open) for (let h = 20; h + 2 < up - 6; h += 8) rungs.push([[-hw + 12, h], [hw - 12, h], [hw - 12, h + 2], [-hw + 12, h + 2]]);
    out.push(prismXZ(outline, [...holes, ...rungs], 0, 1));
    out.push(prismXZ(outline, holes, 0.99, tp));
    if (!open && P.s.guard > 0) out.push(prismXZ(pCirc(hole / 2 + 7, 0, holeC, 64), [pCirc(hole / 2, 0, holeC, 64)], tp - 0.01, tp + P.s.guard));
    return { solid:mergeSolids(out), top, holeC };
  }
  // the loft: its plate is the nest's ceiling (on the bed as it prints), with the camera's window and the sensor's hole; its walls
  // rise to the roof's slope; the battery, the charge board and the switch inside, their ports in the back wall
  function birdLoft(P, screw){
    const { c, zB, zF, Wout, Dout, hB, hF, tanS, PW } = P, ct = BH.ct, lt = BH.lt, out = [], hw = Wout / 2;
    const yT = z => hF + (zF - z) * tanS;                                           // the roof's underside over z: down to the front
    const inner = [-hw + lt, zB + lt, hw - lt, zF - lt], bought = [], ports = [];
    // what goes where, in plan: the camera's frame in the middle, the sensor towards the entrance, the battery to the left,
    // the charge board (or the USB-C socket) and the switch at the back wall
    const camAt = [0, (zB + zF) / 2 - 4], cam = { w:27 + 2 * c, d:40.5 + 2 * c }, lens = [camAt[0], camAt[1] + cam.d / 2 - 10];
    const pirAt = [0, Math.min(zF - lt - 12, camAt[1] + cam.d / 2 + 14)];
    const holes = birdColumns(P).map(([x, z]) => pCirc(PART_FASTENERS.M3.clear / 2, x, z, 16));
    if (P.cam) holes.push(pCirc(7, lens[0], lens[1], 32));
    if (P.pir) holes.push(pCirc(5.2 + c, pirAt[0], pirAt[1], 32));
    out.push(prismXZ([[-hw, zB], [hw, zB], [hw, zF], [-hw, zF]], holes, 0, ct));
    // walls: the sides and the front follow the slope; the back is level at its highest and plain, so the house hangs flat. The
    // switch and the port are in the right-hand side wall, low and towards the back, under the roof's edge: reachable with the
    // house hung up (the roof's two screws go through each side wall into a boss on the plate; placed by the roof's frame: birdMake)
    const pilot = () => tearAB(PART_FASTENERS.M3.pilot / 2, screw.z, screw.y, 16), sideHoles = [], xin = hw - lt;
    let zc = zB + lt + 2;                                                          // along the right wall from the back
    if (PW.cell){ const S1 = FLOWER_WALL.switch, z = zc + S1.w / 2, y = ct + 12;   // a teardrop, its point up
      sideHoles.push(tearAB(S1.hole / 2 + c, z, y, 24)); ports.push({ key:"switch", z, y }); zc += S1.w + 3; }
    const portKey = PW.cell && PW.charge ? "charge" : PW.port === "usbc" ? "usbc" : null;
    if (portKey){ const [bl, bw] = FLOWER_WALL[portKey].board, z = zc + bw / 2 + c + 1.2, y0 = ct + 1.2, y1 = ct + 1.2 + 3.2 + 4.6 / 2 + 2.5, nw = 12.5 / 2 + c;
      sideHoles.push([[z - nw, y0], [z + nw, y0], [z + nw, y1], [z, y1 + nw * Math.tan(50 * Math.PI / 180)], [z - nw, y1]]);   // a plug's room, pointed at the top
      ports.push({ key:portKey, z, y:ct + 1.2 + 3.2, board:[bl, bw] }); zc = z + bw / 2 + c + 1.2; }
    if (zc > screw.z - 6) P.warn.push("The switch and the charge board don't fit beside the roof's screw: give the house more room inside.");
    for (const sg of [-1, 1]){ const x0 = sg * hw, x1 = sg * (hw - lt), x2 = sg * (hw - lt - 6);
      out.push(prismZY([[zB, ct - 0.01], [zF, ct - 0.01], [zF, yT(zF)], [zB, yT(zB)]], [pilot(), ...(sg > 0 ? sideHoles : [])], Math.min(x0, x1), Math.max(x0, x1)));
      out.push(prismZY([[screw.z - 5, ct - 0.01], [screw.z + 5, ct - 0.01], [screw.z + 5, screw.y + 4.5], [screw.z - 5, screw.y + 4.5]], [pilot()], Math.min(x1, x2) - 0.01, Math.max(x1, x2) + 0.01)); }
    out.push(prismZY([[zF - lt, ct - 0.01], [zF, ct - 0.01], [zF, yT(zF)], [zF - lt, yT(zF - lt)]], [], -hw + 0.01, hw - 0.01));
    out.push(prismXY([[-hw + 0.01, ct - 0.01], [hw - 0.01, ct - 0.01], [hw - 0.01, hB], [-hw + 0.01, hB]], [], zB, zB + lt));
    // inside: the camera's frame (the board face down on its ledge, the lens through the window), the battery's cradle, the boards'
    const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    if (P.cam){ const r = [camAt[0] - cam.w / 2, camAt[1] - cam.d / 2, camAt[0] + cam.w / 2, camAt[1] + cam.d / 2];
      out.push(prismXZ(rect(r[0] - 1.6, r[1] - 1.6, r[2] + 1.6, r[3] + 1.6), [rect(...r)], ct - 0.01, ct + 7));              // the rim round it
      out.push(prismXZ(rect(...r), [rect(r[0] + 2, r[1] + 2, r[2] - 2, r[3] - 2)], ct - 0.01, ct + 4));                      // the ledge it lies on
      bought.push({ name:"ESP32-CAM (AI-Thinker) with its OV2640 camera, face down", solid:pBox(r[0] + c, r[2] - c, ct + 4, ct + 4 + 1.6, r[1] + c, r[3] - c), colour:"#1f7a4d" });
      bought.push({ name:"the camera's lens", solid:prismXZ(pCirc(4, lens[0], lens[1], 24), [], ct - 2, ct + 4), colour:"#2b2b2b" }); }
    if (P.pir){ out.push(prismXZ(pCirc(8.5, pirAt[0], pirAt[1], 32), [pCirc(6 + c, pirAt[0], pirAt[1], 32)], ct - 0.01, ct + 3));
      bought.push({ name:"AM312 motion sensor (its dome down through the ceiling)", solid:prismXZ(pCirc(6, pirAt[0], pirAt[1], 24), [], ct - 4, ct + 18), colour:"#eaeaea" }); }
    let cellBox = null;
    if (PW.cell){ const C1 = PW.cell, k2 = 2 * (1.6 + 0.5), x1 = (P.cam ? camAt[0] - cam.w / 2 - 3.2 : 0) - 1, x0 = inner[0] + 1;
      // along the depth, left of the camera; flat if there is room beside it, else on its long edge
      const flat = x1 - x0 >= C1.w + k2, w = flat ? C1.w + k2 : C1.h + k2, h = flat ? C1.h : C1.w, zb = inner[1] + 1, l = C1.l + k2;
      const r = [x1 - w, Math.max(zb, Math.min(inner[3] - 1 - l, camAt[1] - l / 2)), x1, 0]; r[3] = r[1] + l;
      if (r[0] < x0 || r[3] > inner[3] - 1 || h + ct + 2 > yT(r[3])){ P.warn.push(`The ${C1.name.split(",")[0]} doesn't fit the loft beside the camera: give the house more room inside.`); }
      out.push(prismXZ(rect(...r), [rect(r[0] + 1.6, r[1] + 1.6, r[2] - 1.6, r[3] - 1.6)], ct - 0.01, ct + Math.min(flat ? 6 : 10, h * 0.5)));
      cellBox = { r, h, flat }; bought.push({ name:C1.name, solid:pBox(r[0] + 2.1, r[2] - 2.1, ct, ct + h, r[1] + 2.1, r[3] - 2.1), colour:"#3a3d42" }); }
    ports.forEach(p => { const it = FLOWER_WALL[p.key];
      if (it.board){ const [bl, bw] = it.board, x1 = xin - 0.2, L = bl + c, x0 = x1 - L, Wd = bw / 2 + c;          // the board flat, its port end at the wall
        for (const q of [rect(x0, p.z - Wd - 1.2, x1, p.z - Wd), rect(x0, p.z + Wd, x1, p.z + Wd + 1.2), rect(x0 - 1.2, p.z - Wd - 1.2, x0, p.z + Wd + 1.2)])
          out.push(prismXZ(q, [], ct - 0.01, ct + 3));
        bought.push({ name:it.name, solid:pBox(x1 - 0.2 - bl, x1 - 0.2, ct, ct + 1.6 + 3.2, p.z - bw / 2, p.z + bw / 2), colour:"#1f7a4d" }); }
      else bought.push({ name:it.name, solid:prismZY(pCirc(it.hole / 2 - 0.3, p.z, p.y, 24), [], xin - (it.d - 3), hw + 3), colour:"#2b2b2b" });   // its cap 3 mm proud
    });
    // the bosses the roof's two screws go into, on the side walls, standing on the plate; placed by the roof's own frame below
    return { solid:out, bought, yT, ports, camAt, lens, pirAt, cellBox, inner };
  }
  // the roof: a flat plate (its top down as it prints) with a rim that fits over the loft's sides and front; flush at the back
  function birdRoof(P){
    const { c, Wout, Dout, tanS, solar } = P, rt = BH.rt, rimD = BH.rimD, rimT = BH.rimT, cosS = 1 / Math.sqrt(1 + tanS * tanS), Ls = Dout / cosS;
    const iw = Wout / 2 + c, il = Ls / 2 + c, ow = iw + rimT, ol = il + rimT, px = ow + 16, zBk = -Ls / 2, zFr = il + P.s.overhang;
    const out = [], rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], screwY = rt + rimD - 4;
    if (solar && (solar.w + 12 > 2 * px || solar.d + 12 > zFr - zBk)) P.warn.push(`The ${solar.label} is bigger than the roof: choose the small one, or give the house more room.`);
    out.push(prismXZ(rect(-px, zBk, px, zFr), solar ? [pCirc(3.5, 0, 0, 24)] : [], 0, rt));          // the plate, with the panel's cable hole
    // the side rims end on the plane of the house's back (leaning with the slope), so nothing stands out behind it
    const side = [[zBk, rt - 0.01], [ol, rt - 0.01], [ol, rt + rimD], [zBk + tanS * (rimD + 0.01), rt + rimD]];
    for (const sg of [-1, 1]) out.push(prismZY(side, [tearAB(PART_FASTENERS.M3.clear / 2 + 0.1, 0, screwY, 20)], Math.min(sg * iw, sg * ow), Math.max(sg * iw, sg * ow)));
    out.push(prismXY(rect(-ow, rt - 0.01, ow, rt + rimD), [], il, ol));                                // the front rim
    return { solid:mergeSolids(out), Ls, iw, screwY, solarAt:[0, 0], px, zBk, zFr };
  }
  function birdMake(raw){
    const s = birdClean(raw), P = birdPlan(s), body = birdBody(P), front = birdFront(P), roof = birdRoof(P);
    const { zB, zF, yTop, hB, hF, tanS, tp, t, c, Wout, D } = P, cosS = 1 / Math.sqrt(1 + tanS * tanS), sinS = tanS * cosS;
    // the roof's frame on the house: its underside on the plane through the loft's walls' tops; local x mirrored (a turn, not a flip)
    const O = [0, yTop + (hB + hF) / 2, (zB + zF) / 2], ez = [0, -sinS, cosS], nd = [0, -cosS, -sinS];   // ez down the slope to the front, nd into the house
    const roofM = cols([-1, 0, 0], nd, ez), roofT = [O[0] - nd[0] * BH.rt, O[1] - nd[1] * BH.rt, O[2] - nd[2] * BH.rt];
    const toWorld = p => [roofM[0] * p[0] + roofM[1] * p[1] + roofM[2] * p[2] + roofT[0], roofM[3] * p[0] + roofM[4] * p[1] + roofM[5] * p[2] + roofT[1], roofM[6] * p[0] + roofM[7] * p[1] + roofM[8] * p[2] + roofT[2]];
    // the roof's two screws: through the rim's sides at its middle, into bosses on the loft's side walls (standing on its plate)
    const sw = toWorld([roof.iw + BH.rimT / 2, roof.screwY, 0]), sy = sw[1] - yTop, sz = sw[2];
    if (sy + 4.5 > hF + (zF - sz) * tanS - 0.5 || sy - 4 < BH.ct + 1) P.warn.push("The roof's screws don't fit the loft's sides: make the roof slope gentler.");
    const loft = birdLoft(P, { y:sy, z:sz });
    const loftSolid = mergeSolids(loft.solid);
    let frame = null;
    if (P.solar){ const fw = P.solar.w / 2 + 0.6, fd = P.solar.d / 2 + 0.6, rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      frame = mergeSolids([prismXZ(rect(-fw - 3, -fd - 3, fw + 3, fd + 3), [rect(-fw + 6, -fd + 6, fw - 6, fd - 6)], 0, 1.6),
        prismXZ(rect(-fw - 3, -fd - 3, fw + 3, fd + 3), [rect(-fw, -fd, fw, fd)], 1.59, 1.6 + 3.2)]); }
    const printed = [
      { key:"body", name:"Body", count:1, solid:body },
      { key:"front", name:"Front", count:1, solid:front.solid },
      { key:"loft", name:"Loft", count:1, solid:loftSolid },
      { key:"roof", name:"Roof", count:1, solid:roof.solid },
      ...(frame ? [{ key:"frame", name:"Solar panel frame", count:1, solid:frame }] : [])
    ];
    printed.forEach(p => { const b = solidBounds(p.solid); p.solid = affineSolid(p.solid, PART_I, [-(b.mn[0] + b.mx[0]) / 2, -b.mn[1], -(b.mn[2] + b.mx[2]) / 2]); });
    // the house put together: the front in its grooves (mirrored in x: a turn), the loft on the body, the roof on the loft
    const assembly = () => {
      const out = [{ name:"Body", solid:body, role:"body" },
        { name:"Front", solid:affineSolid(front.solid, [-1, 0, 0, 0, 0, 1, 0, 1, 0], [0, t, D / 2]), role:"body" },
        { name:"Loft", solid:affineSolid(loftSolid, PART_I, [0, yTop, 0]), role:"body" },
        { name:"Roof", solid:affineSolid(roof.solid, roofM, roofT), role:"roof" }];
      loft.bought.forEach(q => out.push({ name:q.name, solid:affineSolid(q.solid, PART_I, [0, yTop, 0]), role:"bought", colour:q.colour }));
      if (P.solar){ const sp = [-P.solar.w / 2, P.solar.w / 2, -1.6 - 2.6, -1.6, -P.solar.d / 2, P.solar.d / 2];
        // the frame on the roof's top (local y below 0), upside down to it; the panel in it
        out.push({ name:"Solar panel frame", solid:affineSolid(affineSolid(frame, [1, 0, 0, 0, -1, 0, 0, 0, -1], [0, 0, 0]), roofM, roofT), role:"roof" });
        out.push({ name:P.solar.label, solid:affineSolid(pBox(sp[0], sp[1], sp[2], sp[3], sp[4], sp[5]), roofM, roofT), role:"bought", colour:"#24304d" }); }
      return { parts:out };
    };
    const info = birdInfo(P, { loft, roof, front });
    // where things are, in the house as it stands (for the tests and the panel): the ports in the loft's back wall, the lens's
    // window, the sensor's hole, the battery, the roof's screws
    const L = (x, y, z) => [x, y + yTop, z];
    const layout = { ports:loft.ports.map(q => ({ key:q.key, at:L(Wout / 2, q.y, q.z), out:[1, 0, 0] })), lens:P.cam ? L(loft.lens[0], 0, loft.lens[1]) : null, pir:P.pir ? L(loft.pirAt[0], 0, loft.pirAt[1]) : null,
      cell:loft.cellBox, screw:sw, keyholes:(s.keyholes === "two" ? [-P.W / 4, P.W / 4] : [0]).map(x => [x, P.t + P.Hn * 0.62, zB]), hole:P.open ? null : [0, P.t + P.up + P.hole / 2, D / 2] };
    return { settings:s, printed, assembly, info, plan:P, layout };
  }
  // what it needs, the checks, the steps, the battery's life and the camera's sketch
  function birdInfo(P, X){
    const s = P.s, B = P.B, PW = P.PW, checks = [];
    const floorOK = P.W >= B.floor && P.D >= B.floor;
    checks.push({ key:"floor", ok:floorOK, name:`Inside floor ${P.W} × ${P.D} mm`, why:`at least ${B.floor} × ${B.floor} mm for a ${B.label.split(" (")[0].toLowerCase()}` });
    if (!P.open) checks.push({ key:"height", ok:P.up >= 125, name:`The hole's bottom ${P.up} mm over the floor`, why:"a cat's paw reaches about 125 mm in" });
    if (P.cam){ const fov = 2 * Math.tan(26 * Math.PI / 180) * (P.Hn + 2);                       // an OV2640's usual lens: about 52° across
      checks.push({ key:"view", ok:fov >= Math.max(P.W, P.D), name:`The camera sees ${Math.round(fov)} mm across the floor`, why:`the floor is ${Math.max(P.W, P.D)} mm (an OV2640's usual lens, about 52°)` }); }
    let life = null;
    if (P.cam && PW.cell){ const usable = PW.mAh * PW.V * 0.85 / 5, perDay = 24 * 6 + s.visits * 200 * 10 / 3600;   // asleep about 6 mA (the board's regulator), awake 200 mA for 10 s a visit
      life = { days:+(usable / perDay).toFixed(1), perDay:Math.round(perDay), solar:P.solar ? Math.round(P.solar.wh * 1000 * 0.7 / 5) : 0 }; }
    const bom = [];
    if (P.cam) bom.push([1, "ESP32-CAM (AI-Thinker) with its OV2640 camera, and a microSD card"], [1, "USB-to-serial adapter (FTDI, 5 V) to load the sketch"]);
    if (P.pir) bom.push([1, "AM312 motion sensor"]);
    if (PW.cell){ bom.push([1, PW.cell.name], s.power === "2x18650" ? [2, "18650 cells, protected, flat top"] : [1, "18650 cell, protected, flat top"], [1, FLOWER_WALL.charge.name], [1, FLOWER_WALL.switch.name]); }
    if (PW.port === "usbc") bom.push([1, FLOWER_WALL.usbc.name], [1, "USB-C cable to a 5 V supply, outdoor-rated"]);
    if (P.solar) bom.push([1, `${P.solar.label}, with its lead`], [1, "outdoor silicone or sealant (round the panel's lead)"]);
    if (P.elec) bom.push([1, "thin silicone wires"]);
    bom.push([4, "M3 × 12 screws (the loft on the body)"], [2, "M3 × 10 screws (the roof on the loft)"], [s.keyholes === "two" ? 2 : 1, "4 mm screw with a round or pan head (to hang it by)"]);
    const notes = [
      "Print in PETG or ASA (PLA softens in the sun), in a light colour so it stays cool. Body: upright. Front: flat, its inside down. Loft: on its ceiling. Roof: its top down. No support anywhere.",
      `${P.open ? "An open front for robins and wrens, " + P.B.open + " mm tall." : `A ${P.hole} mm hole, its bottom ${P.up} mm over the floor${s.guard ? `, with a ${s.guard} mm guard so a woodpecker or a cat can't reach in` : ""}.`} No perch: perches help predators, not the birds.`,
      "Hang it 2 to 4 m up, out of the hottest sun and the worst rain (in Europe, facing between north and east), with a clear flight path in. Clean it out in autumn: lift the roof and the loft, and slide the front up.",
      "Ridges inside the front help the fledglings climb out. Drain holes in the floor and slots under the roof let it breathe."
    ];
    if (PW.cell || PW.port) notes.push(`The ${PW.cell ? "switch and the charging port are" : "USB-C socket is"} on the right-hand side under the roof's edge, so you can reach ${PW.cell ? "them" : "it"} with the house hung up; the back stays flat against the wall.`);
    if (P.cam) notes.push(`The camera looks down through the ceiling at the nest; set it in its frame so the lens sits in the window. Its lens comes focused further away: the floor is ${Math.round(P.Hn / 10)} cm below it, so turn the lens a little (the glue gives) until a test photo of something on the floor is sharp.${P.pir ? " The motion sensor's dome points down at the nest too." : ""}`,
      "It is dim inside a nest box: an OV2640 without its infrared filter (sold as night vision) with one or two 850 nm infrared LEDs gives clearer pictures without disturbing the birds. Never use the board's white flash; the sketch leaves it off.");
    const steps = [
      `Slide the front down its grooves${P.open ? "" : ", the hole to the outside"}.`,
      ...(P.cam ? ["Set the ESP32-CAM face down in its frame in the loft, the lens in the window; push the motion sensor's dome down through its hole."] : []),
      ...(PW.cell ? [`Seat the battery holder in its cradle; push the charge board into its cradle on the right-hand side, its USB-C port in the wall's opening, and screw the switch into its hole beside it (the nut inside).`,
        `Wire: battery to the charge board; its 5 V out through the switch to the ESP32-CAM's 5V and GND pins${P.pir ? "; the motion sensor's + and − to 3.3 V and GND, its OUT to GPIO 13" : ""}.`] : []),
      ...(PW.port === "usbc" ? ["Push the USB-C socket board into its cradle on the right-hand side, its socket in the wall's opening; wire its 5 V and GND to the ESP32-CAM."] : []),
      ...(P.solar ? ["Glue the panel's frame onto the roof (outdoor silicone) round the cable's hole; lay the panel in it, its lead down through the hole to the charge board's input, and seal round its edge."] : []),
      "Set the loft on the body and screw it down to the corner columns (four M3 × 12); this also holds the front in.",
      "Put the roof on and fit its two screws through the rim into the loft's sides.",
      `Hang it on ${s.keyholes === "two" ? "two screws" : "a screw"} through the keyhole${s.keyholes === "two" ? "s" : ""} in the back.`
    ];
    const size = { inside:[P.W, P.D, P.Hn], outside:[Math.round(X.roof.px * 2), Math.round(P.Dout + P.s.overhang), Math.round(P.yTop + Math.max(P.hB, P.hF) + BH.rt + 2)] };
    return { checks, ok:checks.every(q => q.ok), bom, notes, steps, size, life, warn:P.warn.slice(), sketch:P.cam ? birdSketch(P) : "" };
  }
  function birdSketch(P){
    return [
      "// Leterlabs Studio: the bird house camera (ESP32-CAM, AI-Thinker). It sleeps until the motion sensor sees the bird, then takes",
      "// a few photos onto the microSD card and goes back to sleep. Board: \"AI Thinker ESP32-CAM\". Load it with a 5 V USB-to-serial",
      "// adapter, GPIO 0 to GND while it starts; then take that wire off.",
      "#include \"esp_camera.h\"",
      "#include \"FS.h\"",
      "#include \"SD_MMC.h\"",
      "#include \"driver/rtc_io.h\"",
      "",
      `const int PHOTOS = 3;           // photos for each visit`,
      `const int PHOTO_GAP_MS = 1500;  // between them`,
      P.pir ? "const gpio_num_t PIR = GPIO_NUM_13;   // the AM312's OUT (SD in 1-bit mode leaves GPIO 13 free)" : "const int WAKE_EVERY_S = 600;  // no motion sensor: a photo every 10 minutes",
      "RTC_DATA_ATTR int counter = 0;  // kept while it sleeps",
      "",
      "String photoName(int visit, int i) { return \"/visit\" + String(visit) + \"_\" + String(i) + \".jpg\"; }",
      "",
      "void setupCamera() {",
      "  camera_config_t c = {};",
      "  c.ledc_channel = LEDC_CHANNEL_0; c.ledc_timer = LEDC_TIMER_0;",
      "  c.pin_d0 = 5; c.pin_d1 = 18; c.pin_d2 = 19; c.pin_d3 = 21; c.pin_d4 = 36; c.pin_d5 = 39; c.pin_d6 = 34; c.pin_d7 = 35;",
      "  c.pin_xclk = 0; c.pin_pclk = 22; c.pin_vsync = 25; c.pin_href = 23; c.pin_sccb_sda = 26; c.pin_sccb_scl = 27;",
      "  c.pin_pwdn = 32; c.pin_reset = -1; c.xclk_freq_hz = 20000000; c.pixel_format = PIXFORMAT_JPEG;",
      "  c.frame_size = FRAMESIZE_UXGA; c.jpeg_quality = 12; c.fb_count = 1;",
      "  esp_camera_init(&c);",
      "}",
      "",
      "void setup() {",
      "  rtc_gpio_hold_dis(GPIO_NUM_4);",
      "  setupCamera();",
      "  if (SD_MMC.begin(\"/sdcard\", true)) {           // 1-bit mode",
      "    while (SD_MMC.exists(photoName(counter, 0))) counter++;   // after a power cut, carry on after the last visit",
      "    for (int i = 0; i < 2; i++) { camera_fb_t *fb = esp_camera_fb_get(); if (fb) esp_camera_fb_return(fb); }   // let the exposure settle",
      "    for (int i = 0; i < PHOTOS; i++) {",
      "      camera_fb_t *fb = esp_camera_fb_get();",
      "      if (fb) {",
      "        File f = SD_MMC.open(photoName(counter, i).c_str(), FILE_WRITE);",
      "        if (f) { f.write(fb->buf, fb->len); f.close(); }",
      "        esp_camera_fb_return(fb);",
      "      }",
      "      delay(PHOTO_GAP_MS);",
      "    }",
      "    counter++;",
      "  }",
      P.pir ? "  esp_sleep_enable_ext0_wakeup(PIR, 1);           // wake when the sensor goes high" : "  esp_sleep_enable_timer_wakeup((uint64_t)WAKE_EVERY_S * 1000000ULL);",
      "  pinMode(4, OUTPUT); digitalWrite(4, LOW); rtc_gpio_hold_en(GPIO_NUM_4);   // the white flash stays off while it sleeps",
      "  esp_deep_sleep_start();",
      "}",
      "",
      "void loop() {}",
      ""
    ].join("\n");
  }

  // ---------- arrow nocks (Sessions 90 and 91): the owner's own parametric nock (their OpenSCAD design, arrow_nock.scad), made here
  // without cutting: a revolved body with the socket or the pin, the head lofted slice by slice (the taper, the flats either side of the
  // slot, the round seat, the snap and the lead-in), crush ribs, glue grooves, the cock-vane ridge and a label along the side. Engraved
  // labels are cut in by the app (Manifold); here they are cutters, and raised letters when cutting isn't to hand ----------
  const NOCK_PRESETS = { custom:"Custom", "5.0":"5.0 mm", "5.5":"5.5 mm", "6.0":"6.0 mm", "6.5":"6.5 mm", "7.0":"7.0 mm", "7.14":"9/32 in (7.14 mm)",
    "7.5":"7.5 mm", "7.94":"5/16 in (7.94 mm)", "8.0":"8.0 mm", "8.73":"11/32 in (8.73 mm)", "9.0":"9.0 mm", "9.53":"3/8 in (9.53 mm)" };
  // [default, least, most, step, label, shown when, group]; choices { opts, def, label, when, group }; on/off { bool }; words { text, max }
  const NOCK_SETTINGS = {
    preset:{ opts:Object.keys(NOCK_PRESETS), def:"custom", label:"Shaft size", group:"Arrow shaft" },
    shaftOd:[7.0, 4, 12, 0.01, "Shaft's outside diameter (mm)", { preset:"custom" }, "Arrow shaft"],
    shaftId:[6.2, 3, 10, 0.01, "Shaft's inside diameter (mm)", { mount:"pushin" }, "Arrow shaft"],
    mount:{ opts:["slip", "tapered", "pushin"], def:"slip", label:"How it fits the arrow", group:"Mount" },
    clearance:[0.1, -0.2, 0.5, 0.01, "Socket clearance (mm)", { mount:["slip", "tapered"] }, "Mount"],
    socket:[12, 6, 20, 0.5, "Socket depth (mm)", { mount:["slip", "tapered"] }, "Mount"],
    wall:[0.95, 0.8, 2, 0.05, "Socket wall (mm)", { mount:["slip", "tapered"] }, "Mount"],
    taper:[11, 5, 15, 0.5, "Taper's included angle (°)", { mount:"tapered" }, "Mount"],
    pinLen:[8, 4, 15, 0.5, "Pin length (mm)", { mount:"pushin" }, "Mount"],
    interference:[0.05, -0.2, 0.3, 0.01, "Pin's press fit (mm over the inside)", { mount:"pushin" }, "Mount"],
    headLen:[15, 10, 25, 0.5, "Head length (mm)", { mount:"pushin" }, "Mount"],
    ribs:[0, 0, 8, 1, "Crush ribs (0: none)", { mount:["slip", "pushin"] }, "Retention"],
    ribH:[0.15, 0.05, 0.4, 0.05, "How far each rib stands out (mm)", { mount:["slip", "pushin"], ribs:"some" }, "Retention"],
    grooves:[0, 0, 4, 1, "Glue grooves (0: none)", { mount:["slip", "pushin"] }, "Retention"],
    throatW:[2.6, 1.8, 3.6, 0.05, "Throat width: your string's serving (mm)", null, "String throat"],
    throatD:[8, 5, 12, 0.5, "Throat depth from the ear tips (mm)", null, "String throat"],
    leadIn:[0.5, 0, 1, 0.1, "Lead-in chamfer (mm)", null, "String throat"],
    snap:[0, 0, 0.4, 0.05, "Snap: narrower above the seat (mm)", null, "String throat"],
    length:[30, 22, 40, 0.5, "Overall length (mm)", { mount:["slip", "tapered"] }, "Shape"],
    tipD:[6.0, 4.5, 9, 0.1, "Diameter at the ear tips (mm)", null, "Shape"],
    flats:{ bool:true, def:true, label:"Flats on the taper, either side of the slot", group:"Shape" },
    index:{ bool:true, def:true, label:"A ridge for the cock vane, to nock by feel", group:"Cock vane index" },
    indexAngle:[0, 0, 180, 5, "Index angle (°, 0: square to the string)", { index:true }, "Cock vane index"],
    label:{ text:true, def:"", max:10, label:"Text along the side (your initials)", group:"Label" },
    number:{ bool:true, def:false, label:"Number the arrows (1, 2, 3…)", group:"Label" },
    labelStyle:{ opts:["engraved", "raised"], def:"engraved", label:"Letters", when:{ label:"words" }, group:"Label" },
    labelSize:[2.5, 1.5, 4, 0.1, "Letter height (mm)", { label:"words" }, "Label"],
    orientation:{ opts:["upright", "tilt45", "side"], def:"tilt45", label:"Print it", group:"Print" },
    quantity:[1, 1, 24, 1, "How many", { fitTest:false }, "Print"],
    fitTest:{ bool:true, def:false, label:"A fit test instead: five, 0.05 mm apart on the fit, numbered 1 to 5", group:"Print" }
  };
  const NOCK = { bc:0.4, petg:0.00127, grain:15.4324, chars:/[^0-9A-Z+\-\/.: ]/g };
  // is a setting shown (and used) for these choices: "some" is any number above 0; "words" is text along the side or arrow numbers
  function nockShown(k, s){
    const sp = NOCK_SETTINGS[k], w = Array.isArray(sp) ? sp[5] : sp && sp.when; if (!w) return true;
    return Object.entries(w).every(([k2, v]) => v === "some" ? +s[k2] > 0 : v === "words" ? !!(s.label || s.number || s.fitTest) : Array.isArray(v) ? v.includes(s[k2]) : s[k2] === v);
  }
  function nockClean(raw){
    let r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    // a project from 0.67 (Session 90's settings): carried over to these
    if (!("mount" in r) && ("fit" in r || "string" in r)){
      const m = { insert:"pushin", taper:"tapered", over:"slip" }[r.fit] || "slip";
      r = { mount:m, shaftOd:r.shaftOd, shaftId:r.shaftId, throatW:r.string, snap:r.snap, throatD:r.depth, quantity:r.count,
        index:r.index !== "none", fitTest:r.make === "test", orientation:"upright",
        ...(m === "pushin" ? { pinLen:r.shank, headLen:r.head, interference:+r.tight || 0 } : { socket:r.shank, clearance:0.1 - (+r.tight || 0) }) };
    }
    const out = {};
    for (const [k, sp] of Object.entries(NOCK_SETTINGS)){
      if (Array.isArray(sp)){ const v = +r[k], [d, lo, hi, st] = sp; out[k] = Number.isFinite(v) ? +Math.min(hi, Math.max(lo, Math.round(v / st) * st)).toFixed(4) : d; }
      else if (sp.bool) out[k] = typeof r[k] === "boolean" ? r[k] : sp.def;
      else if (sp.text) out[k] = typeof r[k] === "string" ? r[k].toUpperCase().replace(NOCK.chars, "").slice(0, sp.max) : sp.def;
      else out[k] = typeof r[k] === "string" && sp.opts.includes(r[k]) ? r[k] : sp.def;
    }
    return out;
  }
  // the sizes (the SCAD's), made to go together, and said when they had to be
  function nockPlan(s){
    const warn = [], push = s.mount === "pushin", taper = s.mount === "tapered", rad = Math.PI / 180;
    const od = s.preset !== "custom" ? +s.preset : s.shaftOd, socketD = od + s.clearance;
    let pinD = s.shaftId + s.interference;
    if (push && pinD > od - 0.4){ pinD = +(od - 0.4).toFixed(2); warn.push(`The pin is made ${pinD} mm: it can't be as wide as the shaft (check the inside diameter).`); }
    const R = push ? od / 2 : socketD / 2 + s.wall;
    let depth = s.socket;
    const tipOf = d => socketD - 2 * d * Math.tan(s.taper / 2 * rad);
    if (taper && tipOf(depth) < 2){ depth = Math.floor((socketD - 2) / (2 * Math.tan(s.taper / 2 * rad)) * 2) / 2; warn.push(`The socket is made ${depth} mm deep: deeper, the taper would close up.`); }
    const ceilD = taper ? tipOf(depth) : socketD, coneTop = push ? 0 : depth + ceilD / 2;
    const w = s.throatW, ws = Math.max(0.6, w - s.snap);
    let L = push ? s.headLen : s.length;
    if (!push && L - s.throatD - coneTop < 1.5){ L = Math.ceil((coneTop + 1.5 + s.throatD) * 2) / 2; warn.push(`The nock is made ${L} mm long, to keep 1.5 mm of plastic between the socket and the throat.`); }
    if (push && L - s.throatD < 2){ L = s.throatD + 2; warn.push(`The head is made ${L} mm long: it needs 2 mm under the throat.`); }
    const slotBottom = L - s.throatD, Ts = push ? Math.max(1, slotBottom - 3) : coneTop + 0.5;
    const rTip = Math.min(s.tipD / 2, R), tipRound = Math.min(1.2, rTip * 0.4), flatTip = 0.55 * rTip, flatSlope = (R + 0.2 - flatTip) / (L - Ts);
    const engrave = push ? 0.4 : Math.min(0.4, s.wall - 0.5);
    const P = { s, push, taper, od, socketD, pinD, R, depth, ceilD, coneTop, w, ws, L, slotBottom, Ts, rTip, tipRound, flatSlope, engrave, warn,
      base:push ? s.pinLen : 0, ear:rTip - ws / 2 };
    P.labelZ0 = push ? 0.6 : 1.5; P.labelZ1 = push ? slotBottom - 0.6 : Ts - 0.5;
    return P;
  }
  // the outside's radius at a height on the body (from its base), the taper and the rounded tip; the flats' half-width; the slot's
  function nockR(P, z){
    const { R, Ts, L, rTip, tipRound:tr } = P, pr = z2 => { if (z2 <= Ts) return R; const t = Math.min(1, Math.max(0, (z2 - Ts) / (L - Ts))); return R - (R - rTip) * (0.35 * t * t + 0.65 * t); };
    if (z <= L - tr) return pr(z);
    const re = pr(L - tr), dz = z - (L - tr); return re - tr + Math.sqrt(Math.max(0, tr * tr - dz * dz));
  }
  const nockF = (P, z) => !P.s.flats ? Infinity : z <= P.Ts ? P.R + 0.2 : P.R + 0.2 - P.flatSlope * (z - P.Ts);
  function nockH(P, z){
    const { w, ws, L, slotBottom:sb } = P, li = P.s.leadIn, yc = sb + w / 2, c = Math.abs(z - yc) <= w / 2 ? Math.sqrt(Math.max(0, w * w / 4 - (z - yc) * (z - yc))) : 0;
    let h = z <= yc ? c : Math.max(ws / 2, c);
    if (li > 0 && z > L - 2 * li) h = Math.max(h, ws / 2 + li * (z - (L - 2 * li)) / (2 * li + 0.1));
    return h;
  }
  // a 2D outline wrapped onto the round side: (u along the axis, v round it) at radii r0..r1; the label's letters
  function nockWrap(poly, map, r0, r1){
    const rings = [poly.outer, ...(poly.holes || [])], flat = [], hidx = [], pts = [];
    rings.forEach((ring, k) => { if (k) hidx.push(pts.length); ring.forEach(p => { pts.push(p); flat.push(p[0], p[1]); }); });
    const tri = global.earcut(flat, hidx, 2), n = pts.length, pos = [], idx = [];
    for (const r of [r0, r1]) pts.forEach(p => { const q = map(p[0], p[1], r); pos.push(q[0], q[1], q[2]); });
    for (let t = 0; t < tri.length; t += 3){ idx.push(tri[t], tri[t + 2], tri[t + 1]); idx.push(n + tri[t], n + tri[t + 1], n + tri[t + 2]); }
    let o = 0; rings.forEach(ring => { const m = ring.length; for (let i = 0; i < m; i++){ const a = o + i, b = o + (i + 1) % m; idx.push(a, b, n + b, a, n + b, n + a); } o += m; });
    const sol = { pos:new Float32Array(pos), idx:new Uint32Array(idx) };
    if (signedVolume(sol) < 0) for (let q = 0; q < sol.idx.length; q += 3){ const t2 = sol.idx[q + 1]; sol.idx[q + 1] = sol.idx[q + 2]; sol.idx[q + 2] = t2; }
    return sol;
  }
  // one nock, upright (its shaft end down), the slot along z, the ears either side along x. step: a fit test's change on the socket or
  // pin (mm across); text: its label. Returns the solid, the label's raised letters and its cutters (for engraving)
  function nockSolid(P, step, text){
    const s = P.s, out = [], y0 = P.base, rad = Math.PI / 180, segs = segsFor(P.R, 48);
    const at = (phi, r, y) => [r * Math.cos(phi), y, -r * Math.sin(phi)];          // round the axis: 0 is +x (an ear), towards −z
    // the body: the socket or the pin, up to the start of the taper (Ts)
    const prof = [];
    if (P.push){
      const pr = (P.pinD + (step || 0)) / 2, gz = [];
      for (let k = 1; k <= (s.grooves || 0); k++) gz.push(P.base * k / (s.grooves + 1));
      prof.push([0, 0], [pr - 0.4, 0], [pr, 0.4]);
      gz.forEach(z => prof.push([pr, z - 0.3], [pr - 0.3, z], [pr, z + 0.3]));              // glue grooves: V rings (no overhang)
      const c0 = Math.max(pr, P.R - NOCK.bc);
      prof.push([pr, y0], [c0, y0 + Math.max(0, pr - (P.R - NOCK.bc))], [P.R, y0 + NOCK.bc]);
    } else {
      const sr = (P.socketD - (step || 0)) / 2, cr = P.taper ? (P.ceilD - (step || 0)) / 2 : sr, wallR = z => sr + (cr - sr) * z / P.depth;
      const gz = []; if (!P.taper) for (let k = 1; k <= (s.grooves || 0); k++) gz.push(P.depth * k / (s.grooves + 1));
      prof.push([0, P.depth + cr], [cr, P.depth]);                                          // the ceiling: a 45° cone, no support inside
      gz.slice().reverse().forEach(z => prof.push([wallR(z + 0.3), z + 0.3], [wallR(z) + 0.3, z], [wallR(z - 0.3), z - 0.3]));
      const mouth = Math.min(sr + 0.4, P.R - NOCK.bc - 0.05);
      prof.push([sr, 0.4], [mouth, 0], [P.R - NOCK.bc, 0], [P.R, NOCK.bc]);
    }
    prof.push([P.R, y0 + P.Ts], [0, y0 + P.Ts]);
    out.push(revolve(prof, segs));
    // the taper under the slot (with its flats), then each ear: slices of the outline (round, flattened either side of the slot, past
    // the slot's half-width at that height), lofted
    const N = 64, slice = (z, h, sg) => {                                              // sg 0: whole; ±1: the ear on that side of x
      const r = nockR(P, z), F = nockF(P, z), L2 = [];
      if (!sg){ for (let i = 0; i < N; i++){ const t = 2 * Math.PI * i / N, q = at(t, r, y0 + z); q[2] = Math.max(-F, Math.min(F, q[2])); L2.push(q); } return L2; }
      const tm = Math.acos(Math.min(1, h / Math.max(1e-6, r))), M = 41;
      for (let i = 0; i < M; i++){ const t = -tm + 2 * tm * i / (M - 1), x = r * Math.cos(t), zz = Math.max(-F, Math.min(F, r * Math.sin(t)));
        L2.push([sg * x, y0 + z, sg > 0 ? -zz : zz]); }
      return L2;
    };
    const steps = (a, b, d) => { const n = Math.max(1, Math.ceil((b - a) / d)), o = []; for (let i = 0; i <= n; i++) o.push(a + (b - a) * i / n); return o; };
    const sb = P.slotBottom;
    if (sb > P.Ts + 1e-6) out.push(loft(steps(P.Ts - 0.01, sb + 0.01, 0.5).map(z => slice(z, 0, 0))));
    const yc = sb + P.w / 2, zt = yc + Math.sqrt(Math.max(0, P.w * P.w / 4 - P.ws * P.ws / 4));
    let zs = [];
    for (let i = 0; i <= 12; i++) zs.push(yc + P.w / 2 * Math.sin(-Math.PI / 2 + (Math.asin(Math.min(1, (zt - yc) / (P.w / 2))) + Math.PI / 2) * i / 12));
    zs.push(...steps(zt, P.L - P.tipRound, 0.5), P.L - 2 * s.leadIn);
    for (let i = 1; i <= 8; i++) zs.push(P.L - P.tipRound + P.tipRound * Math.sin(Math.PI / 2 * i / 8));
    zs = [...new Set(zs.filter(z => z >= sb && z <= P.L).map(z => +z.toFixed(5)))].sort((a, b) => a - b);
    const gone = zs.findIndex(z => nockH(P, z) >= nockR(P, z) - 1e-4); if (gone > 0) zs = zs.slice(0, gone + 1);   // an ear that runs out ends in a point
    for (const sg of [1, -1]) out.push(loft(zs.map(z => slice(z, nockH(P, z), sg))));
    // crush ribs: thin columns in the socket's wall, or on the pin
    if (s.ribs > 0 && !P.taper) for (let k = 0; k < s.ribs; k++){
      const phi = (k * 360 / s.ribs + 180 / s.ribs) * rad, rc = P.push ? (P.pinD + (step || 0)) / 2 - 0.4 + s.ribH : (P.socketD - (step || 0)) / 2 + 0.4 - s.ribH;
      const c = at(phi, rc, 0), y1 = P.push ? P.base - 1 : P.depth - 1; if (y1 > 1.2) out.push(prismXZ(pCirc(0.4, c[0], c[2], 16), [], 1, y1));
    }
    // the cock-vane ridge: a rounded bead, flattened, along the side at the index angle
    if (s.index){
      const z0 = (P.push ? 1 : 2) + 0.6, z1 = (P.push ? sb : P.Ts) - 1 - 0.6;
      if (z1 > z0){ const cap = []; for (let i = 0; i <= 8; i++){ const a = -Math.PI / 2 + Math.PI / 2 * i / 8; cap.push([0.6 * Math.cos(a), z0 + 0.6 * Math.sin(a)]); }
        for (let i = 0; i <= 8; i++){ const a = Math.PI / 2 * i / 8; cap.push([0.6 * Math.cos(a), z1 + 0.6 * Math.sin(a)]); }
        const bead = revolve([[0, z0 - 0.6], ...cap.filter(p => p[0] > 1e-6), [0, z1 + 0.6]], 24), phi = s.indexAngle * rad, c = Math.cos(phi), sn = Math.sin(phi);
        out.push(affineSolid(bead, [0.8 * c, 0, sn, 0, 1, 0, -0.8 * sn, 0, c], [P.R * c, y0, -P.R * sn])); }   // squashed to 0.8 across, turned to its angle
    }
    // the label: letters along the side, opposite the ridge, reading up the axis
    let raised = [], cutters = [], shrink = 1;
    if (text){
      const room = P.labelZ1 - P.labelZ0, zc = (P.labelZ0 + P.labelZ1) / 2, probe = strokeText(text, 0, 0, s.labelSize);
      shrink = probe.width > room ? room / probe.width : 1;
      const hgt = s.labelSize * shrink, segs2 = strokeText(text, 0, 0, hgt).segs, polys = strokePolys(segs2, Math.max(0.18, hgt * 0.11), Math.max(0.03, hgt / 60));
      const phc = (s.indexAngle + 180) * rad;
      // the glyph's x reads up the axis; its y (up the letter) goes round, to the reader's left
      const map = (gx, gy, r) => at(phc - gy / P.R, r, y0 + zc + gx);
      polys.forEach(pl => { raised.push(nockWrap(pl, map, P.R - 0.6, P.R + 0.45)); cutters.push(nockWrap(pl, map, P.R - P.engrave, P.R + 1)); });
    }
    return { solid:mergeSolids(out.filter(Boolean)), raised, cutters, shrink };
  }
  function nockMake(raw){
    const s = nockClean(raw), P = nockPlan(s), rad = Math.PI / 180;
    const steps = s.fitTest ? [-0.1, -0.05, 0, 0.05, 0.1] : Array.from({ length:s.quantity }, () => 0);
    const textOf = k => s.fitTest ? String(k + 1) : `${s.label}${s.number ? k + 1 : ""}`;
    const a = { upright:0, tilt45:45, side:90 }[s.orientation] * rad, ca = Math.cos(a), sa = Math.sin(a);
    const M = [1, 0, 0, 0, ca, -sa, 0, sa, ca];                                          // tipped over about x: the ears stay side by side
    const raisedLabels = s.labelStyle === "raised";
    const items = steps.map((st, k) => { const n = nockSolid(P, st, textOf(k)); return { k, st, n }; });
    const upright = items[0].n.solid;
    const printed = [];
    let col = 0, row = 0, x = 0, z = 0, rowDepth = 0;
    const per = Math.max(1, Math.ceil(Math.sqrt(items.length)));
    items.forEach(({ k, st, n }) => {
      const parts = [n.solid, ...(raisedLabels ? n.raised : [])], body = mergeSolids(parts), b0 = solidBounds(affineSolid(body, M, [0, 0, 0]));
      const T = [0, -b0.mn[1], 0], tb = { mn:[b0.mn[0], 0, b0.mn[2]], mx:[b0.mx[0], b0.mx[1] - b0.mn[1], b0.mx[2]] };
      if (col === per){ col = 0; x = 0; z += rowDepth + 4; rowDepth = 0; }
      T[0] = x - tb.mn[0]; T[2] = z - tb.mn[2]; x += tb.mx[0] - tb.mn[0] + 4; rowDepth = Math.max(rowDepth, tb.mx[2] - tb.mn[2]); col++;
      const place = sol => affineSolid(sol, M, T);
      printed.push({ key:"nock" + (k + 1), name:s.fitTest ? `Fit test ${k + 1} (${st > 0 ? "+" : ""}${st.toFixed(2)} mm)` : `Nock ${k + 1}`, solid:place(body), step:st,
        cutters:raisedLabels ? [] : n.cutters.map(place), raisedLetters:raisedLabels ? [] : n.raised.map(place), text:textOf(k), at:T });
    });
    const info = nockInfo(P, upright, items[0].n.shrink, textOf(0));
    return { settings:s, printed, info, plan:P, shown:k => nockShown(k, s) };
  }
  function nockInfo(P, one, shrink, text){
    const s = P.s, vol = signedVolume(one), g = vol * NOCK.petg, checks = [];
    checks.push({ key:"ears", ok:P.ear >= 1.2, name:`Ears ${P.ear.toFixed(2)} mm thick at the tips`, why:"at least 1.2 mm, or they split: a bigger tip diameter, or a narrower throat" });
    if (!P.push) checks.push({ key:"between", ok:P.slotBottom - P.coneTop >= 1.5, name:`${(P.slotBottom - P.coneTop).toFixed(1)} mm of plastic between the socket and the throat`, why:"at least 1.5 mm" });
    else checks.push({ key:"collar", ok:P.R - P.pinD / 2 >= 0.2, name:`A ${(P.R - P.pinD / 2).toFixed(2)} mm collar on the shaft's end`, why:"at least 0.2 mm, so it stops on the shaft" });
    const kind = { slip:"slips over the shaft (glue it, or press it on with crush ribs)", tapered:"slips onto the shaft's taper (glue it)", pushin:"pushes into the shaft" }[s.mount];
    const how = { upright:"standing upright: neat, but the ears are weakest this way", tilt45:"tilted 45°: the ears print strong and nothing needs support", side:"on its side: the strongest ears; the flat under the head may want a little support" }[s.orientation];
    const notes = [
      `It ${kind}. Print it ${how}. PETG or nylon, 0.12 mm layers, 100% infill (or 5 walls).`,
      "Line the ridge up with the cock vane (the odd-coloured one), square to the string, so you can nock by feel.",
      "A nock is a wear part: check each one before you shoot, and replace any that is cracked or loose. A nock that breaks can make the bow dry-fire."
    ];
    if (s.fitTest) notes.push("The fit test: five nocks 0.05 mm apart on the fit, numbered 1 (the loosest) to 5. Try each on a shaft and on the string, then set the clearance (or the pin's press fit) by the one that fits.");
    if (s.orientation !== "upright") notes.push("Tilted or on its side, it stands on a small edge: add a brim (Export tab, Brim width) so it stays put while it prints.");
    if (text && shrink < 0.999) notes.push(`The text is made ${Math.round(shrink * 100)}% of its size to fit the ${(P.labelZ1 - P.labelZ0).toFixed(1)} mm of side there is. Shorter text, or a longer nock, keeps it full size.`);
    const size = { across:+(2 * P.R).toFixed(2), long:+(P.L + (P.push ? s.pinLen : 0)).toFixed(1), grains:+(g * NOCK.grain).toFixed(1), grams:+g.toFixed(2) };
    return { checks, ok:checks.every(q => q.ok), notes, size, warn:P.warn.slice(), credit:"The owner's own design (arrow_nock.scad), made in Leterlabs Studio" };
  }


  // ---------- the fume extractor (Session 95): the owner's "Sir Sucks-a-Lot" (Retr0Plus95/Solder-Fume-Extractor) as a maker: one or
  // two fans in line in a printed duct, pulling the fumes through a mesh and a carbon pad in a tray behind the front grille; an
  // electronics bay under the fans with the display, the speed knob and the switch on the front panel and the board on the rear cap ----------
  // Built as it stands on the bench (Y up, Z towards you: air in at the front, out at the back), then each part turned to print:
  // the duct on its back, the front panel on its face, the rear cap on its outside, the tray on its grid.
  const FUME_FANS = { 80:{ hole:71.5 }, 92:{ hole:82.5 }, 120:{ hole:105 }, 140:{ hole:124.5 } };    // square fans, 25 mm thick; their screw holes' spacing
  const FUME_DISPLAYS = { lcd1602:{ label:"1602 LCD (I²C)", w:80, h:36, win:[71.5, 24.5], holes:[75, 31], hd:3.2, deep:22 },
    oled096:{ label:"0.96 inch OLED (I²C)", w:27.3, h:27.8, win:[25, 14], dy:2, holes:[23.5, 23.8], hd:2.2, deep:5 } };
  const FUME_SWITCHES = { rocker:{ label:"Rocker switch (19 × 13 mm)", rect:[19.2, 12.9], cap:[21, 15] }, round:{ label:"Round rocker (20 mm)", dia:20.2, cap:[23, 23] },
    toggle:{ label:"Mini toggle (6 mm)", dia:6.4, cap:[12, 12] } };
  const FUME_SETTINGS = {
    fan:{ opts:["80", "92", "120", "140"], def:"120", label:"Fan size (mm)" },
    fans:{ opts:["1", "2"], def:"2", label:"Fans in line" },
    pad:[10, 3, 25, 1, "Carbon pad (mm thick)"],
    bay:{ opts:["below", "none"], def:"below", label:"Electronics bay" },
    bayH:[80, 50, 110, 1, "Bay, inside (mm tall)"],
    display:{ opts:["lcd1602", "oled096", "none"], def:"lcd1602", label:"Display" },
    knob:{ opts:["pot", "none"], def:"pot", label:"Speed knob" },
    sw:{ opts:["rocker", "round", "toggle", "none"], def:"rocker", label:"Power switch" },
    power:{ opts:["barrel", "usbc", "none"], def:"barrel", label:"Power in (at the back)" },
    boardW:[90, 30, 120, 1, "Board, wide (mm)"],
    boardH:[70, 20, 110, 1, "Board, tall (mm)"],
    grille:{ opts:["bars", "honeycomb"], def:"bars", label:"Grilles" },
    wall:[2.4, 1.6, 4, 0.2, "Walls (mm)"],
    feet:{ opts:["rails", "none"], def:"rails", label:"Feet" },
    name:{ text:true, max:16, def:"", label:"Name on the side" }
  };
  // c: clearance round the fans and the tray; capT: the front panel and rear cap; rb: the corner bosses' radius (a 4 mm hole for an
  // M3 heat insert at each end); gap: in front of the fans for the nuts on their bolts; rib: the tray's stop
  const FUME = { c:0.5, capT:3, rb:3.75, bossIn:3, gap:4, rib:2, frame:2, grid:2, lip:4, chars:/[^0-9A-Z+\-\/.: ]/g };
  function fumeClean(raw){
    const r = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}, out = {};
    for (const [k, sp] of Object.entries(FUME_SETTINGS)){
      if (Array.isArray(sp)){ const v = +r[k], [d, lo, hi, st] = sp; out[k] = Number.isFinite(v) ? +Math.min(hi, Math.max(lo, Math.round(v / st) * st)).toFixed(4) : d; }
      else if (sp.text) out[k] = typeof r[k] === "string" ? r[k].toUpperCase().replace(FUME.chars, "").slice(0, sp.max) : sp.def;
      else out[k] = typeof r[k] === "string" && sp.opts.includes(r[k]) ? r[k] : sp.def;
    }
    return out;
  }
  // a polygon cut by the half-plane a·x + b·y <= c (Sutherland–Hodgman, one edge)
  const fumeClip = (L, a, b, c) => { const out = []; for (let i = 0; i < L.length; i++){ const p = L[i], q = L[(i + 1) % L.length], fp = a * p[0] + b * p[1] - c, fq = a * q[0] + b * q[1] - c;
    if (fp <= 0) out.push(p); if ((fp < 0) !== (fq < 0) && fp !== fq){ const t = fp / (fp - fq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } } return out; };
  // a square of side s round (cx, cy), its corners cut off by ch
  const fumeOct = (s, ch, cx, cy) => { const h = s / 2, k = h - ch; return [[cx - k, cy - h], [cx + k, cy - h], [cx + h, cy - k], [cx + h, cy + k], [cx + k, cy + h], [cx - k, cy + h], [cx - h, cy + k], [cx - h, cy - k]]; };
  const fumeRect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const fumeRound = (w, h, r, y0) => { const L = [], n = 6; for (const [cx, cy, a0] of [[w / 2 - r, y0 + r, -90], [w / 2 - r, y0 + h - r, 0], [-w / 2 + r, y0 + h - r, 90], [-w / 2 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++){ const a = (a0 + 90 * i / n) * Math.PI / 180; L.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return L; };
  function fumePlan(s){
    const fan = +s.fan, n = +s.fans, t = s.wall, warn = [], F = FUME_FANS[fan], c = FUME.c;
    // the duct is 10 mm wider than the fan: the corner bosses then clear the fan's rounded corners (r 5) by a millimetre
    const cw = fan + 10, bay = s.bay !== "none", bayH = bay ? s.bayH : 0;
    const W = cw + 2 * t, H = t + (bay ? bayH + t : 0) + cw + t;
    const yBay = t + bayH / 2, yC = t + (bay ? bayH + t : 0) + cw / 2;               // the bay's and the fans' middles
    const trayD = s.pad + 1 + FUME.grid + 3, fanZ0 = 0.3, fanZ1 = fanZ0 + 25 * n;
    const ribZ = fanZ1 + FUME.gap, trayZ0 = ribZ + FUME.rib, D = Math.ceil(trayZ0 + trayD + c);
    const trayS = cw - 2 * c, trayCh = 12;                                          // the tray: corners cut to clear the bosses
    // the bosses, in the inside's four corners (one where the divider meets a wall would cut through the divider: Session 95)
    const bx = cw / 2 - FUME.bossIn, yTop = H - t - FUME.bossIn, yBot = t + FUME.bossIn, bosses = [];
    for (const sx of [-1, 1]) bosses.push([sx * bx, yTop], [sx * bx, yBot]);
    // what goes on the front panel's bay: the display on the left and the knob and switch beside it, or the display above them
    const DS = bay && s.display !== "none" ? FUME_DISPLAYS[s.display] : null, SW = bay && s.sw !== "none" ? FUME_SWITCHES[s.sw] : null, knob = bay && s.knob === "pot";
    const ctl = [knob ? { k:"knob", w:24, h:24 } : null, SW ? { k:"sw", w:SW.cap[0] + 3, h:SW.cap[1] + 3, SW } : null].filter(Boolean);
    let lay = null, fits = true;
    if (bay){
      const xL = -cw / 2 + 4, xR = cw / 2 - 4, yL = t + 3, yH = t + bayH - 3;      // the free face, clear of the walls
      const colH = ctl.reduce((a, q) => a + q.h, 0) + Math.max(0, ctl.length - 1) * 4, colW = Math.max(0, ...ctl.map(q => q.w));
      if (!DS){ const x0 = -(ctl.reduce((a, q) => a + q.w, 0) + Math.max(0, ctl.length - 1) * 8) / 2; let x = x0;
        lay = { ctl:ctl.map(q => { const o = { ...q, x:x + q.w / 2, y:yBay }; x += q.w + 8; return o; }) };
        fits = ctl.reduce((a, q) => a + q.w, 0) + 8 * Math.max(0, ctl.length - 1) <= xR - xL && Math.max(0, ...ctl.map(q => q.h)) <= yH - yL; }
      else if (xR - xL >= DS.w + 6 + colW && DS.h <= yH - yL && colH <= yH - yL){        // side by side
        const xd = xL + DS.w / 2, xc = (xL + DS.w + 6 + xR) / 2; let y = yBay + colH / 2;
        lay = { disp:{ x:xd, y:yBay }, ctl:ctl.map(q => { const o = { ...q, x:xc, y:y - q.h / 2 }; y -= q.h + 4; return o; }) };
      } else if (DS.w <= xR - xL && DS.h + 6 + Math.max(0, ...ctl.map(q => q.h)) <= yH - yL){  // the display above, the controls in a row under it
        const rowH = Math.max(0, ...ctl.map(q => q.h)), yd = yH - DS.h / 2, yr = yL + rowH / 2, rw = ctl.reduce((a, q) => a + q.w, 0) + 8 * Math.max(0, ctl.length - 1); let x = -rw / 2;
        lay = { disp:{ x:0, y:yd }, ctl:ctl.map(q => { const o = { ...q, x:x + q.w / 2, y:yr }; x += q.w + 8; return o; }) };
        fits = rw <= xR - xL;
      } else { lay = { ctl:[] }; fits = false; }
    }
    // the board on standoffs on the rear cap, in the bay's middle; the power socket and the vents beside it
    const bw = s.boardW, bh = s.boardH, board = bay ? { x:0, y:yBay, w:bw, h:bh } : null;
    const boardFits = !bay || (bw <= cw - 2 * (FUME.bossIn + FUME.rb + 1) && bh <= bayH - 2);
    const side = board ? (cw / 2 - bw / 2) : 0;                                      // room each side of the board
    const jack = bay && s.power !== "none" ? { k:s.power, x:-(cw / 2 + bw / 2) / 2, y:yBay, d:s.power === "barrel" ? 8 : 0 } : null;
    const jackFits = !jack || side >= (s.power === "barrel" ? 12 : 13);
    const ventN = bay ? Math.max(0, Math.min(4, Math.floor((side - 6) / 6))) : 0;
    if (!bay && (s.display !== "none" || s.knob !== "none" || s.sw !== "none" || s.power !== "none"))
      warn.push("With no electronics bay there is nowhere for the display, the knob, the switch or the socket: they are left out, and the fans' cable leaves through a hole in the rear cap.");
    if (bay && !fits) warn.push("The display, the knob and the switch don't all fit the bay: make the bay taller, use a bigger fan (a wider bay) or a smaller display.");
    if (bay && !boardFits) warn.push(`The board is bigger than the bay (${cw - 2 * (FUME.bossIn + FUME.rb + 1)} × ${bayH - 2} mm at most): make it smaller or the bay taller.`);
    if (bay && !jackFits) warn.push("The board leaves no room beside it for the power socket: make the board narrower.");
    const depthNeed = bay ? 6 + 1.6 + 12 + (DS ? DS.deep : knob ? 12 : 0) : 0;
    if (bay && D < depthNeed) warn.push(`At ${D} mm deep there is little room between the board and the ${DS ? "display" : "knob"} (${Math.ceil(depthNeed)} mm needed): use two fans or a thicker pad.`);
    if (H > 256 || W > 256) warn.push(`At ${Math.ceil(W)} × ${Math.ceil(H)} mm the panels need a bed bigger than 256 mm.`);
    return { s, fan, n, F, t, c, cw, bay, bayH, W, H, D, yBay, yC, trayD, trayS, trayCh, fanZ0, fanZ1, ribZ, trayZ0, bosses, DS, SW, knob, lay, fits, board, boardFits, jack, jackFits, ventN, depthNeed, warn };
  }
  // the grille over a fan: bars (slots) or hexagons, inside a circle; returns the holes and their open area
  function fumeGrille(P, cy){
    const R = P.fan / 2 - 3, holes = []; let area = 0;
    if (P.s.grille === "honeycomb"){
      const af = 7, web = 1.6, p = af + web, hr = af / Math.sqrt(3);
      for (let j = -40; j <= 40; j++) for (let i = -40; i <= 40; i++){
        const x = i * p + (j & 1 ? p / 2 : 0), y = j * p * Math.sqrt(3) / 2;
        if (Math.hypot(x, y) + hr > R - 1) continue;
        const L = []; for (let k = 0; k < 6; k++){ const a = (30 + 60 * k) * Math.PI / 180; L.push([x + hr * Math.cos(a), cy + y + hr * Math.sin(a)]); }
        holes.push(L); area += af * af * Math.sqrt(3) / 2;
      }
    } else {
      const w = 5, pitch = 8;
      for (let k = -40; k <= 40; k++){
        const y = k * pitch, e = Math.abs(y) + w / 2; if (e > R - 2) continue;
        const hx = Math.sqrt(R * R - e * e) - 1; if (hx < 4) continue;
        holes.push(fumeRect(-hx, hx, cy + y - w / 2, cy + y + w / 2)); area += 2 * hx * w;
      }
    }
    return { holes, open:area / (Math.PI * R * R) };      // of the circle the blades turn in
  }
  // the duct: the walls round the fans and the bay, the divider between them (a notch at the back for the fans' cables), the
  // corner bosses, the tray's stops, the feet and the name
  function fumeBody(P){
    const { t, cw, W, H, D, bay, bayH, yC } = P, out = [], outline = fumeRound(W, H, 3, 0);
    const ch = fumeRect(-cw / 2, cw / 2, yC - cw / 2, yC + cw / 2), by = bay ? fumeRect(-cw / 2, cw / 2, t, t + bayH) : null;
    if (bay){
      const nx0 = cw / 2 - 30, nx1 = cw / 2 - 16, dy0 = t + bayH - 0.01, dy1 = t + bayH + t + 0.01, zN = 12;
      // at the back, the divider has a notch: the chamber, the notch and the bay are one opening there
      const one = [[-cw / 2, t], [cw / 2, t], [cw / 2, dy0 + 0.01], [nx1, dy0 + 0.01], [nx1, dy1 - 0.01], [cw / 2, dy1 - 0.01], [cw / 2, yC + cw / 2], [-cw / 2, yC + cw / 2], [-cw / 2, dy1 - 0.01], [nx0, dy1 - 0.01], [nx0, dy0 + 0.01], [-cw / 2, dy0 + 0.01]];
      // its top pointed (55° each side), so the duct prints on its back with no support over the notch
      const hw = (nx1 - nx0) / 2, mid = (nx0 + nx1) / 2, up = hw * 1.4;
      out.push(prismXY(outline, [one], 0, zN + up + 2));
      out.push(prismXZ([[nx0 - 0.01, zN], [mid, zN + up], [nx1 + 0.01, zN], [nx1 + 0.01, zN + up + 2.01], [nx0 - 0.01, zN + up + 2.01]], [], dy0, dy1));
      out.push(prismXY(outline, [ch, by], zN + up + 2 - 0.01, D));
    } else out.push(prismXY(outline, [ch], 0, D));
    P.bosses.forEach(([x, y]) => out.push(prismXY(pCirc(FUME.rb, x, y, 24), [pCirc(PART_FASTENERS.M3.insert / 2, x, y, 16)], 0, D)));
    // the tray's stops: a ledge along each side of the fan chamber, flat towards the tray, sloping 55° to the wall behind (no support)
    const zr = P.ribZ + FUME.rib, r = FUME.rib, rz = r * 1.4, ylo = yC - cw / 2, yhi = yC + cw / 2, run = cw / 2 - FUME.bossIn - FUME.rb - 1.5;
    for (const sx of [-1, 1]){ const x0 = sx * cw / 2;
      out.push(prismXZ([[x0, zr], [x0 - sx * r, zr], [x0, zr - rz]], [], yC - run, yC + run)); }
    for (const [yw, sy] of [[ylo, 1], [yhi, -1]]) out.push(prismZY([[zr, yw], [zr, yw + sy * r], [zr - rz, yw]], [], -run, run));
    // feet: two rails along the bottom (they print standing, like the walls)
    if (P.s.feet === "rails") for (const sx of [-1, 1]) out.push(prismXY(fumeRect(sx * (W / 2 - 18) - 4, sx * (W / 2 - 18) + 4, -2, 0.01), [], 0, D - 5));
    // the name, raised on the right-hand side, reading from that side (along the side towards the back)
    if (P.s.name){
      let h = Math.min(18, D * 0.32); let tx = strokeText(P.s.name, 0, 0, h);
      if (tx.width > D - 12){ h *= (D - 12) / tx.width; tx = strokeText(P.s.name, 0, 0, h); }
      const polys = strokePolys(tx.segs, Math.max(0.45, h * 0.07)), map = L => L.map(([u, v]) => [D / 2 - u, yC + v]);
      polys.forEach(pl => out.push(prismZY(map(pl.outer), (pl.holes || []).map(map), W / 2 - 0.01, W / 2 + 0.8)));
    }
    return mergeSolids(out);
  }
  // the front panel: the grille over the fans, the display's window and screw holes, the knob and the switch
  function fumeFront(P){
    const { W, H, D, cw } = P, g = fumeGrille(P, P.yC), holes = g.holes.slice(), z0 = D, z1 = D + FUME.capT;
    P.bosses.forEach(([x, y]) => holes.push(pCirc(PART_FASTENERS.M3.clear / 2, x, y, 16)));
    if (P.lay){
      const d = P.lay.disp, DS = P.DS;
      if (d && DS){ const [ww, wh] = DS.win, cy = d.y + (DS.dy || 0); holes.push(fumeRect(d.x - ww / 2, d.x + ww / 2, cy - wh / 2, cy + wh / 2));
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) holes.push(pCirc(DS.hd / 2, d.x + sx * DS.holes[0] / 2, d.y + sy * DS.holes[1] / 2, 12)); }
      P.lay.ctl.forEach(q => {
        if (q.k === "knob") holes.push(pCirc(3.65, q.x, q.y, 24));
        else if (q.SW.rect) holes.push(fumeRect(q.x - q.SW.rect[0] / 2, q.x + q.SW.rect[0] / 2, q.y - q.SW.rect[1] / 2, q.y + q.SW.rect[1] / 2));
        else holes.push(pCirc(q.SW.dia / 2, q.x, q.y, 32));
      });
    }
    return { solid:prismXY(fumeRound(W, H, 3, 0), holes, z0, z1), open:g.open };
  }
  // the rear cap: the grille, the fan's bolt holes, the board's standoffs, the socket and the vents (or, with no bay, a cable hole)
  function fumeRear(P){
    const { W, H, cw, yC, F } = P, g = fumeGrille(P, yC), holes = g.holes.slice(), out = [], z0 = -FUME.capT;
    P.bosses.forEach(([x, y]) => holes.push(pCirc(PART_FASTENERS.M3.clear / 2, x, y, 16)));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) holes.push(pCirc(2.2, sx * F.hole / 2, yC + sy * F.hole / 2, 16));
    if (P.jack){ const j = P.jack; holes.push(j.k === "barrel" ? pCirc(4, j.x, j.y, 32) : fumeRect(j.x - 4.7, j.x + 4.7, j.y - 1.8, j.y + 1.8)); }
    if (P.board){ const b = P.board, xv = (cw / 2 + b.w / 2) / 2, vh = Math.min(P.bayH - 20, 40);
      for (let i = 0; i < P.ventN; i++){ const x = xv + (i - (P.ventN - 1) / 2) * 6; holes.push(fumeRect(x - 1.5, x + 1.5, P.yBay - vh / 2, P.yBay + vh / 2)); } }
    if (!P.bay) holes.push(pCirc(2.5, 0, yC - P.fan / 2 - 2.5, 16));
    out.push(prismXY(fumeRound(W, H, 3, 0), holes, z0, 0));
    if (P.board && P.boardFits){ const b = P.board, i = 3;
      for (const sx of [-1, 1]) for (const sy of [-1, 1]){ const x = b.x + sx * (b.w / 2 - i), y = b.y + sy * (b.h / 2 - i);
        out.push(prismXY(pCirc(3, x, y, 20), [pCirc(PART_FASTENERS.M3.pilot / 2, x, y, 12)], -0.01, 6)); } }
    return mergeSolids(out);
  }
  // the filter tray: a frame with its corners cut (to clear the bosses) and a grid on the side towards the fans
  function fumeTray(P){
    const { trayS:S, trayCh:chf, trayD, yC, trayZ0 } = P, f = FUME.frame, z0 = trayZ0 + 0.01, z1 = trayZ0 + trayD, out = [];
    out.push(prismXY(fumeOct(S, chf, 0, yC), [fumeOct(S - 2 * f, chf - f * (2 - Math.SQRT2), 0, yC)], z0, z1));
    // the grid: a lip round the inside, bars every 30 mm or so
    const inner = S / 2 - FUME.lip, nC = Math.max(2, Math.round(2 * inner / 32)), bar = 2.4, cell = (2 * inner - (nC - 1) * bar) / nC, cut = S - chf - 6, cells = [];
    for (let i = 0; i < nC; i++) for (let j = 0; j < nC; j++){
      const x0 = -inner + i * (cell + bar), y0 = -inner + j * (cell + bar);
      let L = fumeRect(x0, x0 + cell, y0, y0 + cell);
      for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) L = fumeClip(L, a, b, cut);
      if (L.length >= 3 && Math.abs(L.reduce((s, p, k) => { const q = L[(k + 1) % L.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) > 20) cells.push(L.map(([x, y]) => [x, yC + y]));
    }
    out.push(prismXY(fumeOct(S - 2 * f + 0.02, chf - f * (2 - Math.SQRT2), 0, yC), cells, z0, z0 + FUME.grid));
    return mergeSolids(out);
  }
  // turned to print: the duct, the rear cap and the tray stand on what is at the back; the front panel lies on its face
  const FUME_BACK_DOWN = [1, 0, 0, 0, 0, 1, 0, -1, 0], FUME_FACE_DOWN = [1, 0, 0, 0, 0, -1, 0, 1, 0];
  const fumeOnBed = (s, M) => { const r = affineSolid(s, M, [0, 0, 0]), b = solidBounds(r); return affineSolid(r, PART_I, [-(b.mn[0] + b.mx[0]) / 2, -b.mn[1], -(b.mn[2] + b.mx[2]) / 2]); };
  function fumeMake(raw){
    const s = fumeClean(raw), P = fumePlan(s);
    const body = fumeBody(P), front = fumeFront(P), rear = fumeRear(P), tray = fumeTray(P);
    const printed = [
      { key:"body", name:"Duct body", solid:fumeOnBed(body, FUME_BACK_DOWN) },
      { key:"front", name:"Front panel", solid:fumeOnBed(front.solid, FUME_FACE_DOWN) },
      { key:"rear", name:"Rear cap", solid:fumeOnBed(rear, FUME_BACK_DOWN) },
      { key:"tray", name:"Filter tray", solid:fumeOnBed(tray, FUME_BACK_DOWN) }
    ];
    const info = fumeInfo(P, front.open);
    // put together, as it stands on the bench: the printed parts and what you buy, for the view (never printed)
    const assembly = () => {
      const parts = [{ name:"Duct body", role:"body", solid:body }, { name:"Front panel", role:"panel", solid:front.solid }, { name:"Rear cap", role:"panel", solid:rear }, { name:"Filter tray", role:"body", solid:tray }];
      const box = (x0, x1, y0, y1, z0, z1) => prismXY(fumeRect(x0, x1, y0, y1), [], z0, z1), h = P.fan / 2;
      for (let i = 0; i < P.n; i++){ const z0 = P.fanZ0 + 25 * i;
        parts.push({ name:`Fan ${i + 1}`, role:"bought", colour:"#2b2f36", solid:prismXY(fumeOct(P.fan, 5, 0, P.yC), [pCirc(h - 4, 0, P.yC, 48)], z0, z0 + 25) });
        parts.push({ name:`Fan ${i + 1}'s blades`, role:"bought", colour:"#3d434c", solid:prismXY(pCirc(h - 5, 0, P.yC, 48), [], z0 + 8, z0 + 17) }); }
      const pz = P.trayZ0 + FUME.grid + 1;
      parts.push({ name:"Carbon pad", role:"bought", colour:"#1b1d20", solid:prismXY(fumeOct(P.trayS - 2 * FUME.frame - 0.5, P.trayCh - 1, 0, P.yC), [], pz, pz + s.pad) });
      if (P.board && P.boardFits) parts.push({ name:"Board", role:"bought", colour:"#2f7d4f", solid:box(P.board.x - P.board.w / 2, P.board.x + P.board.w / 2, P.board.y - P.board.h / 2, P.board.y + P.board.h / 2, 6, 7.6) });
      if (P.lay && P.lay.disp && P.DS){ const d = P.lay.disp, DS = P.DS; parts.push({ name:"Display", role:"bought", colour:"#24508f", solid:box(d.x - DS.w / 2, d.x + DS.w / 2, d.y - DS.h / 2, d.y + DS.h / 2, P.D - Math.min(DS.deep, 8), P.D - 0.2) }); }
      if (P.lay) P.lay.ctl.filter(q => q.k === "knob").forEach(q => parts.push({ name:"Knob", role:"bought", colour:"#1f2328", solid:prismXY(pCirc(11, q.x, q.y, 32), [], P.D + FUME.capT, P.D + FUME.capT + 14) }));
      if (P.lay) P.lay.ctl.filter(q => q.k === "sw").forEach(q => { const [cw2, ch2] = q.SW.cap, z0 = P.D + FUME.capT;
        parts.push({ name:"Switch", role:"bought", colour:"#b8312f", solid:q.SW.rect ? box(q.x - cw2 / 2, q.x + cw2 / 2, q.y - ch2 / 2, q.y + ch2 / 2, z0, z0 + 6) : prismXY(pCirc(cw2 / 2, q.x, q.y, 32), [], z0, z0 + (q.SW.dia > 10 ? 6 : 10)) }); });
      return { parts };
    };
    return { settings:s, plan:P, printed, info, assembly, credit:"Retr0Plus95/Solder-Fume-Extractor" };
  }
  function fumeInfo(P, open){
    const s = P.s, checks = [], bom = [], notes = [], steps = [];
    const ok = (name, good, why) => checks.push({ name, ok:!!good, why });
    // the fan's rounded corner (r 5) against the nearest boss
    const fc = P.fan / 2 - 5, gapFan = Math.hypot(P.cw / 2 - FUME.bossIn - fc, P.cw / 2 - FUME.bossIn - fc) - 5 - FUME.rb;
    ok("The fans fit the duct", gapFan >= 0.5, `${gapFan.toFixed(1)} mm between each fan's corner and the corner bosses`);
    const L = P.trayS - P.trayCh, bc = 2 * (P.cw / 2 - FUME.bossIn), gapTray = (bc - L) / Math.SQRT2 - FUME.rb;
    ok("The filter tray clears the corner bosses", gapTray >= 0.5, `its corners are cut ${P.trayCh} mm, ${gapTray.toFixed(1)} mm clear`);
    ok("Air gets through the grilles", open >= 0.5, `${Math.round(open * 100)}% of the circle the blades turn in is open`);
    if (P.bay){
      ok("The display, the knob and the switch fit the bay", P.fits, P.fits ? "laid out on the front panel" : "see the note");
      ok("The board fits the bay", P.boardFits, `${s.boardW} × ${s.boardH} mm on four standoffs on the rear cap`);
      if (P.jack) ok("The power socket fits beside the board", P.jackFits, P.jackFits ? "on the rear cap, beside the board" : "the board leaves no room");
      ok("Room between the board and the front panel", P.D >= P.depthNeed, `${P.D} mm deep, ${Math.ceil(P.depthNeed)} mm needed`);
    }
    const boltL = [30, 35, 40, 45, 50, 55, 60, 65, 70].find(v => v >= FUME.capT + 25 * P.n + 4.2) || 70;
    bom.push([P.n, `${P.fan} mm fan${P.n > 1 ? "s" : ""}, 25 mm thick (12 V; 4-pin PWM ones let a board set the speed)`]);
    bom.push([1, `activated carbon pad, ${s.pad} mm thick, cut ${Math.floor(P.trayS - 2 * FUME.frame - 1)} mm square with its corners cut off (${P.trayCh} mm)`]);
    bom.push([1, "aluminium mesh pre-filter, cut to the same size"]);
    bom.push([2 * P.bosses.length, "M3 heat inserts (one in each end of the corner bosses)"]);
    bom.push([2 * P.bosses.length, "M3 × 10 mm screws (the front panel and the rear cap)"]);
    bom.push([4, `M4 × ${boltL} mm bolts with nuts (the fan${P.n > 1 ? "s" : ""} to the rear cap)`]);
    if (P.bay){
      if (P.DS && P.lay && P.lay.disp) bom.push([1, `${P.DS.label} and four ${P.DS.hd > 3 ? "M3 × 10" : "M2 × 8"} mm screws with nuts`]);
      if (P.knob) bom.push([1, "10 kΩ linear potentiometer (7 mm bushing) and a knob"]);
      if (P.SW) bom.push([1, P.SW.label]);
      if (P.jack) bom.push([1, P.jack.k === "barrel" ? "5.5 × 2.1 mm DC panel socket (8 mm hole) and a 12 V 2 A adapter" : "USB-C panel socket (9.4 × 3.6 mm) and a 12 V USB-C PD trigger"]);
      bom.push([1, `board, ${s.boardW} × ${s.boardH} mm (a 7 × 9 cm perfboard is 70 × 90), and four M3 × 6 mm self-tapping screws`]);
    } else bom.push([1, "12 V supply or fan controller, its cable through the hole in the rear cap"]);
    if (s.feet === "none") bom.push([4, "rubber feet"]);
    notes.push("The owner's own design, Sir Sucks-a-Lot (Retr0Plus95/Solder-Fume-Extractor), made in Leterlabs Studio: their ATmega328P board, wiring and firmware are in that repository.");
    notes.push("It reduces the fumes you breathe; it is not a substitute for airing the room. Keep it close to the joint, and change the carbon pad when the smell comes through.");
    notes.push("Print the duct on its back with the panels and the tray flat, as they are laid out: no support. PLA is fine away from the iron; PETG takes the warmth better.");
    notes.push("The fans pull the air through: their arrow points to the rear cap. The tray's grid faces the fans, so the pad can't be sucked in.");
    steps.push("Press the heat inserts into both ends of each corner boss.");
    steps.push(`Bolt the fan${P.n > 1 ? "s" : ""} to the inside of the rear cap with the M4 bolts, nuts in front${P.n > 1 ? " (through both fans)" : ""}, the cable towards the notch in the divider.`);
    if (P.bay) steps.push("Screw the board onto the rear cap's standoffs; fit the power socket and wire it up (the switch, the fans, the display, the knob).");
    if (P.bay) steps.push(`Fit the ${[P.DS && P.lay && P.lay.disp ? "display" : "", P.knob ? "knob" : "", P.SW ? "switch" : ""].filter(Boolean).join(", ") || "parts"} to the front panel.`);
    steps.push("Screw the rear cap onto the duct's back.");
    steps.push("Put the tray in from the front, grid first, then the mesh and the carbon pad.");
    steps.push("Screw the front panel on.");
    return { ok:checks.every(c => c.ok), checks, bom, notes, steps, warn:P.warn, open,
      size:{ outside:[Math.ceil(P.W), Math.ceil(P.H), P.D + 2 * FUME.capT], tray:[Math.round(P.trayS), Math.round(P.trayS), Math.round(P.trayD)] } };
  }

  global.PRCore = {
    // loft, sweep, thin shells (Session 83) and the mechanical parts library (Session 82)
    loft, sweep, shellSurface,
    flower:{ make:flowerMake, clean:flowerClean, settings:FLOWER_SETTINGS, styles:FLOWER_STYLES, sketch:flowerSketch, power:FLOWER_POWER, wall:FLOWER_WALL },
    bird:{ make:birdMake, clean:birdClean, settings:BIRD_SETTINGS, birds:BIRDS, solar:BIRD_SOLAR, sketch:birdSketch },
    nock:{ make:nockMake, clean:nockClean, settings:NOCK_SETTINGS, presets:NOCK_PRESETS, shown:nockShown },
    fume:{ make:fumeMake, clean:fumeClean, settings:FUME_SETTINGS, fans:FUME_FANS, displays:FUME_DISPLAYS, switches:FUME_SWITCHES },
    parts:{ list:partList, make:part, clean:partClean, snap, travel:partTravel, fourBarAngle, crankSliderX, overCentre, petalAngle, petalArm, servos:PART_SERVOS, bearings:PART_BEARINGS, fasteners:PART_FASTENERS, boards:PART_BOARDS, rings:PART_RINGS, clearance:PART_CLEARANCE },
    hexToRgb, rgbToHex, colorDist, luma, kmeans, buildCellMap, makeProjector, buildDecalSolids, weldSoup, parseSTL,
    prepareParts, make3MF, make3MF_BBL, makeSTL, makeOBJ, traceMask, groupLoops, rectUnion, triangulate, solidFromTris, buildVectorSolid,
    makeWrapProjector, extrudePolys, extrudePolysAt, closeMask, smoothMask, revolve, revolveLoop, sweepTube, traceField, fieldToPolys, strokePolys, signedDistanceField, coverageField, blurMask, homography, applyH, warpQuad, quadCorners, refineQuad, fitDimensions, convexHull, outlineSVG, outlineDXF, transformSolid, mirrorSolid, solidBounds, mirrorMaskX, perforate, insideRing, snapToGrid, signedVolume, buildMaskSolid, maskOfSlot, dropCellBackground, dropSlivers, checkMesh, edt, dilateMask, erodeMask, labelMask, maskToPolys, ringCircle, ringRect, ringStar, ringPoly, ringHeart, mergeSolids, splitSolid, splitSolidAt, planeClear, area2, segsFor,
    affineSolid, mat3Mul, rotationDownTo, analyzePrint, analyzePrintSteps, bestOrientation, bestOrientationSteps, orientationScore, brimSolid, bedContact, sliceMask, gridOver, flattenParts,
    seededRandom, jigsawGrid, jigsawCut, jigsawEdge, jigsawPiece, jigsawSVG, jigsawCutLines, ringField, ringDistance, outlineBand, strokeText,
    gridAround, heightSheet,
    meshEditor, meshTopology, paintCode, paintDecode, triangleGrid, paintHeights, stripeCuts, paintStripes, paintDirection, gradientCuts, gradientLayers, paintGradient, paintSwap, meshShells, paintShells,
    meshRegions, paintRegions, paintNoise, paintPictureWrap, paintCurvature, curvatureClasses, layerSlots, pauseColours, colourChanges, paintBrush, brushTris, strokeField, strokeTris, paintStroke, areaField, pictureUV, pictureWrapUV, pictureFields, symmetryCopies, areaTris, paintFill, paintPicture, parseOBJ, parse3MFModel,
    PHOTO_CAMS, PHOTO_ANGLES, photoCam, photoXY, photoRef, photoUV, PHOTO_K_MAX, srgbToLab, photoMask, photoModelMask, photoView, photoPalette, photoClasses, photoRaster, photoFit, photoFitCloseness, photoFitFull, photoFitClosenessSteps, photoFitFullSteps, paintFromPhotos, photoBend, photoBendApply, graphCut, cheapestLabels, photoLight, photoUnshade, photoLitBy, photoTriNormals, meshBVH, bvhRaycast,
    samInput, samPrompt, samMask, maskRLE, maskFromRLE, photoMaskTris,
    photoNetInput, photoNetOutput, photoMaskFromMap, keepFigure, cutoutWithMap, edgeOpacity, pictureBackground, cutoutByColour, plateColour, cutoutCombine, photoFixMap, photoFixMask,
    parseGLB, parseGLTF, parseMTL, parseOBJColours, modelTriColours, modelPalette, modelColourLabels,
    cutBase, cutFree, cutSolid, cutFlat, cutSources, cutCorners, csgRun, joinSolid, qrEncode, qrPayload, qrLink,
    gearOutline, threadForm, threadSolid, hexRadius, meshReport, repairMesh, simplifyMesh, basRelief
  };
  // the steps kept by what went into them (above); inside the library they are called as they are
  for (const k of ["edt", "signedDistanceField", "fieldToPolys", "traceField", "labelMask", "closeMask",
    "erodeMask", "dilateMask", "blurMask", "basRelief", "buildCellMap"]) global.PRCore[k] = memoized(k, global.PRCore[k]);
  global.PRCore.memo = { stats: MEMO, clear: memoClear, hash: hashView };
})(typeof window !== "undefined" ? window : globalThis);

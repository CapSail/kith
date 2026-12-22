'use strict';
// Kith — drawing the island. Pixel art made in code: no image files.

var R = K.R = { TS: 16, cache: {}, terCanvas: null, terSeason: -1, cam: { x: 0, y: 0, z: 3 }, follow: null, sel: null, t0: Date.now(), subs: true };

R.TCOL = ['#1b4a66', '#2d7c98', '#e3cf94', '#6fa84a', '#8bbd52', '#4a7b38', '#8f8b7f', '#b07a52', '#3a8db0', '#6b975a', '#6b4a2e', '#bea372', '#4a3f35', '#4aa0bf', '#e6eff5', '#e6c983', '#2f7a42', '#bfb35a', '#77737a', '#4a464e', '#e2622a'];
R.hex = function (h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
R.mix = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
R.seasonTint = function (t, s) {
  var c = R.hex(R.TCOL[t]);
  var green = t === 3 || t === 4 || t === 5 || t === 9 || t === 17;
  if (s === 1 && green) c = R.mix(c, [190, 190, 80], 0.12);
  if (s === 2 && green) c = R.mix(c, [190, 140, 60], 0.35);
  if (s === 3) {
    if (green || t === 6 || t === 11 || t === 10 || t === 12 || t === 7) c = R.mix(c, [236, 242, 246], t === 6 ? 0.55 : 0.82);
    if (t === 8) c = [196, 226, 238];
  }
  return c;
};

// ---- terrain: painted a piece at a time, only the pieces on screen, with organic edges from jittered sampling
R.chunks = {}; R.chN = 0;
R.wx = function (x) { var d = x - R.cam.x, w = K.W.w; return d > w / 2 ? x - w : d < -w / 2 ? x + w : x; }; // the world joins up at its edges
// Painting a piece is done in small separate steps: browsers run short plain loops many times faster than one big one.
R.GP = 12; // margin around a piece, so the distance to the waterline is known right across the joins
R.groundField = function (ter, w, h, X, Y, N, P, tyA, dW, dL, JA, JB, HH) {
  var WW = w * 16, solid = K.TSPEED, ti = 0;
  for (var y = Y - P; y < Y - P + N; y++) {
    var ry = y >> 4; ry = ry < 0 ? 0 : ry >= h ? h - 1 : ry;
    for (var x = X - P; x < X - P + N; x++, ti++) {
      var ja = K.noise(x * 0.11, y * 0.11), jb = K.noise(x * 0.11 + 31, y * 0.11 + 17), hh = K.hash2(x, y);
      var tx = ((Math.floor(x + (ja - 0.5) * 9) >> 4) + w) % w, ty = Math.floor(y + (jb - 0.5) * 9) >> 4; ty = ty < 0 ? 0 : ty >= h ? h - 1 : ty;
      var tt = ter[ty * w + tx], real = ter[ry * w + (((x + WW) % WW) >> 4)];
      if (tt !== real && hh < 0.12 && (solid[real] > 0) !== (solid[tt] > 0)) tt = real;
      if (tt < 2) { // deep water fades in along a wandering line, not a staircase
        tx = ((Math.floor(x + (ja - 0.5) * 24) >> 4) + w) % w; ty = Math.floor(y + (jb - 0.5) * 24) >> 4; ty = ty < 0 ? 0 : ty >= h ? h - 1 : ty;
        var t5 = ter[ty * w + tx]; if (t5 < 2) tt = t5;
      }
      var wet = tt === 0 || tt === 1 || tt === 8 || tt === 13;
      tyA[ti] = tt; JA[ti] = ja; JB[ti] = jb; HH[ti] = hh; dW[ti] = wet ? 0 : 99; dL[ti] = wet ? 99 : 0;
    }
  }
};
R.spread = function (D, N) { // distance to the nearest zero, in two sweeps
  var i, v, q;
  for (i = N + 1; i < N * N; i++) { v = D[i]; if (v === 0) continue; q = D[i - 1] + 1; if (q < v) v = q; q = D[i - N] + 1; if (q < v) v = q; q = D[i - N - 1] + 1.4; if (q < v) v = q; q = D[i - N + 1] + 1.4; if (q < v) v = q; D[i] = v; }
  for (i = N * N - N - 2; i >= 0; i--) { v = D[i]; if (v === 0) continue; q = D[i + 1] + 1; if (q < v) v = q; q = D[i + N] + 1; if (q < v) v = q; q = D[i + N + 1] + 1.4; if (q < v) v = q; q = D[i + N - 1] + 1.4; if (q < v) v = q; D[i] = v; }
};
R.groundShade = function (tt, x, y, ja, jb, hsh) { // the grain of each kind of ground
  var s = hsh < 0.1 ? -14 : hsh > 0.92 ? 12 : 0;
  switch (tt) {
    case 0: return s + (K.noise(x * 0.05, y * 0.05) - 0.5) * 18;
    case 5: return s + (K.noise(x * 0.3, y * 0.3) - 0.5) * 16;
    case 16: return s + (K.noise(x * 0.3, y * 0.3) - 0.5) * 26;
    case 2: return s + (K.hash2(x, y * 3) < 0.04 ? 20 : 0);
    case 11: return s + (K.noise(x * 0.5, y * 0.5) - 0.5) * 14;
    case 15: return s + Math.sin(y * 0.5 + ja * 9 + x * 0.12) * 9; // ripples in the sand
    case 14: return s * 0.5 + (jb - 0.5) * 14;
    case 17: return s + (K.noise(x * 0.2, y * 0.5) - 0.5) * 22;
    case 19: return s + (K.noise(x * 0.4, y * 0.4) - 0.5) * 20;
  }
  return s;
};
R.groundPaint = function (d, cols, ss, X, Y, n, N, P, tyA, dW, dL, JA, JB, HH, LO) {
  var shore = 0, q4 = n >> 2;
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
    var ti = (y + P) * N + x + P, tt = tyA[ti], hh = HH[ti], ja = JA[ti], jb = JB[ti], gx = x + X, gy = y + Y, sr = (y / 16 + 5 + (hh - 0.5) * 5) | 0;
    var cc = cols[ss[sr < 0 ? 0 : sr > 26 ? 26 : sr]][tt], r = cc[0], g = cc[1], b = cc[2], sh = R.groundShade(tt, gx, gy, ja, jb, K.hash2(gx * 3 + 7, gy * 5 + 1)), k;
    if (tt === 18) { var pk = K.fbm(gx * 0.09, gy * 0.12); sh += (pk - 0.5) * 120; if (pk > 0.6) { r = 226; g = 232; b = 238; sh = (pk - 0.7) * 60; } }
    else if (tt === 20) { var lv = K.fbm(gx * 0.12, gy * 0.12); if (lv < 0.42) { r = 58; g = 34; b = 34; } sh += (lv - 0.5) * 110; }
    if (tt === 0 || tt === 1 || tt === 8 || tt === 13) { // water gets paler toward the shore, with a broken line of foam
      var toL = dL[ti]; sh *= 0.6;
      if (toL < 11) {
        k = (1 - toL / 11) * 0.62; shore = 1;
        if (tt > 1) { r += (122 - r) * k; g += (200 - g) * k; b += (222 - b) * k; } else { r += (112 - r) * k; g += (200 - g) * k; b += (200 - b) * k; }
        if (tt < 2 && toL < 1.5 && K.noise(gx * 0.16 + 3, gy * 0.16) + hh * 0.3 > 0.6) { r = 226; g = b = 244; sh = 0; }
      }
    } else {
      var toW = dW[ti], green = tt === 3 || tt === 4 || tt === 5 || tt === 9 || tt === 17, lo = ((y >> 2) * q4 + (x >> 2)) * 2;
      if (toW < 5 && (tt === 2 || tt === 15)) { k = (1 - toW / 5) * 0.5; r += (150 - r) * k; g += (118 - g) * k; b += (78 - b) * k; } // wet sand
      else if (toW < 2.2 && green) sh -= 26; // a bank
      sh += green ? (LO[lo] - 0.5) * 46 : (LO[lo + 1] - 0.5) * 14; // light and dark patches
    }
    var i = (y * n + x) * 4; d[i] = r + sh; d[i + 1] = g + sh; d[i + 2] = b + sh; d[i + 3] = 255;
  }
  return shore;
};
R.foamLine = function (fx, X, Y, n, N, P, tyA, dL) { // the lines the waves draw, breathing in and out above the painted ground
  fx.fillStyle = '#eafafa';
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
    var ti = (y + P) * N + x + P, d = dL[ti]; if (tyA[ti] > 1 || d < 2 || d > 7.5) continue;
    d += (K.noise((x + X) * 0.13, (y + Y) * 0.13) - 0.5) * 4; if (d > 4.2 && d < 5.4 && K.noise((x + X) * 0.07 + 9, (y + Y) * 0.07) > 0.36) fx.fillRect(x, y, 1, 1);
  }
};
R.buildChunk = function (W, c) {
  var TS = R.TS, n = K.CH * TS, CW = W.w / K.CH, X = (c % CW) * n, Y = ((c / CW) | 0) * n, old = R.chunks[c], P = R.GP, N = n + P * 2;
  var cv = old ? old.cv : document.createElement('canvas'); if (!old) { cv.width = cv.height = n; }
  var ctx = cv.getContext('2d'), img = ctx.createImageData(n, n), cols = R.cols || (R.cols = [0, 1, 2, 3].map(function (s) { return R.TCOL.map(function (q, t) { return R.seasonTint(t, s); }); }));
  var ss = []; for (var r0 = -5; r0 < 22; r0++) ss.push(K.seasonAt(W, Y / TS + r0));
  var F = function () { return new Float32Array(N * N); }, B = R.gb || (R.gb = { ty: new Uint8Array(N * N), dW: F(), dL: F(), JA: F(), JB: F(), HH: F(), LO: new Float32Array(n * n / 8) });
  R.groundField(W.ter, W.w, W.h, X, Y, N, P, B.ty, B.dW, B.dL, B.JA, B.JB, B.HH); R.spread(B.dW, N); R.spread(B.dL, N);
  for (var y = 0, q4 = n >> 2; y < q4; y++) for (var x = 0; x < q4; x++) { B.LO[(y * q4 + x) * 2] = K.fbm((x * 4 + X) * 0.017, (y * 4 + Y) * 0.017); B.LO[(y * q4 + x) * 2 + 1] = K.noise((x * 4 + X) * 0.03, (y * 4 + Y) * 0.03); }
  var shore = R.groundPaint(img.data, cols, ss, X, Y, n, N, P, B.ty, B.dW, B.dL, B.JA, B.JB, B.HH, B.LO), foam = null;
  ctx.putImageData(img, 0, 0); ctx.fillStyle = 'rgba(40,25,10,0.35)';
  if (shore) { foam = old && old.foam || document.createElement('canvas'); foam.width = foam.height = n; R.foamLine(foam.getContext('2d'), X, Y, n, N, P, B.ty, B.dL); }
  for (var q = 0; q < 256; q++) { var qx = q % 16, qy = q >> 4; if (W.ter[(Y / TS + qy) * W.w + X / TS + qx] === K.T.SOIL) for (var r = 2; r < 16; r += 4) ctx.fillRect(qx * TS + 1, qy * TS + r, 14, 1); }
  R.chunks[c] = { cv: cv, foam: foam, v: R.chV(W, c), s: K.seasonOf(W.t), u: Date.now() };
  var ks = Object.keys(R.chunks); if (ks.length > 72) { ks.sort(function (p, q) { return R.chunks[p].u - R.chunks[q].u; }); for (var k = 0; k < 12; k++) delete R.chunks[ks[k]]; }
};
R.chV = function (W, c) { var CW = W.w >> 4, v = 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) v += W.chV[c + dy * CW + dx] || 0; return v; }; // edges reach a little into the next piece
R.drawGround = function (W, c, x0, y0, x1, y1) {
  var n = K.CH * R.TS, CW = W.w >> 4, CHh = W.h >> 4, t0 = performance.now(), built = 0;
  for (var cy = Math.max(0, y0 >> 4); cy <= Math.min(CHh - 1, y1 >> 4); cy++) for (var cx = x0 >> 4; cx <= x1 >> 4; cx++) {
    var id = cy * CW + ((cx % CW) + CW) % CW, ch = R.chunks[id];
    if ((!ch || ch.v !== R.chV(W, id) || ch.s !== K.seasonOf(W.t)) && (!built || performance.now() - t0 < 14)) { R.buildChunk(W, id); ch = R.chunks[id]; built++; }
    if (ch) {
      ch.u = Date.now(); c.drawImage(ch.cv, cx * n, cy * n, n + 0.5, n + 0.5);
      if (ch.foam) { c.globalAlpha = 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(Date.now() / 1300)); c.drawImage(ch.foam, cx * n, cy * n, n + 0.5, n + 0.5); c.globalAlpha = 1; }
    }
    else for (var q = 0; q < 256; q++) { c.fillStyle = R.TCOL[W.ter[(cy * 16 + (q >> 4)) * W.w + (id % CW) * 16 + q % 16]]; c.fillRect(cx * n + (q % 16) * 16, cy * n + (q >> 4) * 16, 16, 16); }
  }
};
// cloud lies over every place neither of them has ever seen
R.drawMist = function (W, c, x0, y0, x1, y1, tms) {
  var w = x1 - x0 + 1, h = y1 - y0 + 1, cv = R.mist || (R.mist = document.createElement('canvas')), a = W.agents[0].seen, b = W.agents[1].seen, P = W.patch, any = 0;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; R.mistI = null; } var x2 = cv.getContext('2d'), img = R.mistI || (R.mistI = x2.createImageData(w, h)), d = img.data, U8 = R.mistU && R.mistU.length === w * h ? R.mistU : (R.mistU = new Uint8Array(w * h)), x, y;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var ty = y + y0, tx = ((x + x0) % W.w + W.w) % W.w, i = ty * W.w + tx, un = ty < 0 || ty >= W.h || !(a[i] || b[i] || tx >= P.x && ty >= P.y && tx < P.x + P.w && ty < P.y + P.h); U8[y * w + x] = un ? 1 : 0; if (un) any = 1; }
  if (!any) return; var dr = tms / 9000;
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    var n = 0, m = 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var qx = x + dx, qy = y + dy; if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue; m++; n += U8[qy * w + qx]; }
    var j = (y * w + x) * 4, f = K.noise((x + x0) * 0.21 + dr, (y + y0) * 0.27) * 0.65 + K.noise((x + x0) * 0.55 - dr, (y + y0) * 0.6) * 0.35; d[j] = 150 + f * 78; d[j + 1] = 172 + f * 66; d[j + 2] = 192 + f * 54; d[j + 3] = n ? Math.min(253, n / m * 300 * (0.8 + f * 0.4)) : 0;
  }
  x2.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(cv, x0 * R.TS, y0 * R.TS, w * R.TS, h * R.TS); c.imageSmoothingEnabled = false;
};

// ---- light: shadows that lean with the sun, snow that settles on things, clouds drifting over the land
R.shadowOf = function (sp) {
  if (sp._sh) return sp._sh;
  return (sp._sh = R.mk(sp.width, sp.height, function (x) { x.drawImage(sp, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0c1826'; x.fillRect(0, 0, sp.width, sp.height); }));
};
R.snowy = function (sp, tint) {
  if (sp._sn) return sp._sn;
  return (sp._sn = R.mk(sp.width, sp.height, function (x) {
    x.drawImage(sp, 0, 0); if (tint) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(214,226,230,' + tint + ')'; x.fillRect(0, 0, sp.width, sp.height); x.globalCompositeOperation = 'source-over'; }
    var d = x.getImageData(0, 0, sp.width, sp.height).data;
    for (var i = 0; i < sp.width; i++) for (var j = 0; j < sp.height - 3; j++) if (d[(j * sp.width + i) * 4 + 3] > 120) { var q = tint ? 1 : 1 + (K.hash2(i, 5) * 2 | 0); R.p(x, i, j, 1, q, '#f6fafc'); if (!tint) R.p(x, i, j + q, 1, 1, '#cfdde6'); break; }
  }));
};
R.FROST = { tallgrass: 0.5, reeds: 0.35, grain: 0.55, herb_mint: 0.5, herb_yarrow: 0.5, vines: 0.45, sapling: 0.3 };
R.CAPS = { tree_star: 1, tree_thorn: 1, rock_big: 1, copper_vein: 1, obsidian: 1, stump: 1, ruin: 1, stones: 1, flint_node: 1, bluestone: 1, firestone: 1, snowberry: 1, beehive: 1, bush_red: 1, bush_blue: 1, bush_gold: 1, tree_pine: 1 };
R.ROOFS = { shelter: 1, hut: 1, cache: 1, kiln: 1, cistern: 1, bench: 1, shrine: 1, rack: 1 };
R.clouds = function () {
  if (R._cl) return R._cl; var n = 96;
  return (R._cl = R.mk(n, n, function (x) {
    var im = x.createImageData(n, n), f = function (u, v) { return K.fbm(u * 0.055 + 200, v * 0.055 + 90); };
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var a = i / n, b = j / n, v = (f(i, j) * (1 - a) + f(i - n, j) * a) * (1 - b) + (f(i, j - n) * (1 - a) + f(i - n, j - n) * a) * b, q = (j * n + i) * 4; im.data[q] = 14; im.data[q + 1] = 30; im.data[q + 2] = 60; im.data[q + 3] = K.clamp((v - 0.5) * 7, 0, 1) * 255; } // it wraps, so it never shows a seam
    x.putImageData(im, 0, 0);
  }));
};
R.SKY = [[0, 98, 112, 170], [0.18, 134, 122, 182], [0.42, 238, 168, 146], [0.7, 255, 224, 186], [1, 255, 255, 255]];
// how far the day has turned: the light goes gold well before the sun is down
R.lightAt = function (h) { var P = [[0, 0], [5, 0], [6, 0.4], [7, 0.66], [9, 1], [17, 1], [19, 0.62], [20, 0.36], [21, 0], [24, 0]], i = 1; while (P[i][0] < h && i < P.length - 1) i++; return K.lerp(P[i - 1][1], P[i][1], (h - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); };
R.skyTint = function (sun, wk) {
  var k = R.SKY, i = 1; while (i < k.length - 1 && k[i][0] < sun) i++;
  var p = k[i - 1], q = k[i], t = K.clamp((sun - p[0]) / (q[0] - p[0]), 0, 1), m = wk === 'storm' ? [0.66, 0.74, 0.86] : wk === 'rain' ? [0.8, 0.87, 0.95] : wk === 'cloudy' ? [0.92, 0.95, 0.98] : [1, 1, 1];
  return [1, 2, 3].map(function (n, j) { return Math.round((p[n] + (q[n] - p[n]) * t) * m[j]); });
};
// a round tree built from clumps of leaves, lit from the upper left
R.leafy = function (c, v, cols, small) {
  var cl = small ? [[11, 13, 6], [7, 11, 4], [15, 11, 4], [11, 7, 5]] : [[[11, 13, 7], [6, 11, 5], [16, 11, 5], [9, 6, 5], [14, 6, 4]], [[11, 12, 7], [6, 13, 4], [17, 12, 4], [12, 6, 5]], [[11, 13, 6], [6, 10, 5], [16, 9, 6], [10, 5, 4]]][v];
  var trunk = cols.t || ['#5a3a20', '#7d5533', '#43290f'];
  R.p(c, 10, 17, 3, 9, trunk[0]); R.p(c, 10, 17, 1, 9, trunk[1]); R.p(c, 9, 25, 5, 1, trunk[2]); R.p(c, 8, 26, 2, 1, trunk[2]); R.p(c, 13, 26, 2, 1, trunk[2]);
  cl.forEach(function (b) { R.blob(c, b[0], b[1] + 1, b[2], cols[0]); });
  cl.forEach(function (b) { R.blob(c, b[0], b[1], b[2] - 1, cols[1]); });
  c.save(); c.globalCompositeOperation = 'source-atop';
  cl.forEach(function (b) { R.blob(c, b[0] - 1, b[1] - 2, Math.max(1, b[2] - 3), cols[2]); });
  for (var y = 0; y < 21; y++) for (var x = 0; x < 23; x++) { var h = K.hash2(x + v * 31, y + 5); if (h < 0.12) R.p(c, x, y, 1, 1, cols[0]); else if (h > 0.9 && y < 13) R.p(c, x, y, 1, 1, cols[3] || cols[2]); }
  c.restore();
};
R.bare = function (c, v, dk, lt) { // a winter tree: branches, with snow lying along them
  R.p(c, 10, 13, 3, 13, dk); R.p(c, 10, 13, 1, 13, lt); R.p(c, 9, 25, 5, 1, dk); R.p(c, 8, 26, 2, 1, dk); R.p(c, 13, 26, 2, 1, dk);
  var arm = function (x, y, dx, n, w) { for (var i = 0; i < n; i++) { x += dx; if (i % w === w - 1) dx = dx ? 0 : (i * 3 + v) % 2 ? 1 : -1; else if (!dx) dx = 0; y--; R.p(c, Math.round(x), y, 1, 2, dk); if (i % 2) R.p(c, Math.round(x), y - 1, 1, 1, '#f4f9fc'); } };
  arm(11, 15, 0, 12, 4); arm(10, 17, -1, 8, 5); arm(12, 16, 1, 9, 5); arm(8, 13, -1, 6, 3); arm(14, 13, 1, 6, 3); arm(10, 12, -1, 8, 6);
};

// ---- sprite helpers
R.mk = function (w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); fn(x); return c; };
R.p = function (c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
R.blob = function (c, cx, cy, r, col) { c.fillStyle = col; for (var y = -r; y <= r; y++) { var w = Math.floor(Math.sqrt(r * r - y * y + r * 0.6)); c.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
R.dither = function (c, x0, y0, w, h, col, p, seed) { c.fillStyle = col; for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (K.hash2(x + x0 + seed * 13, y + y0 + seed * 7) < p) c.fillRect(x0 + x, y0 + y, 1, 1); };
R.canopy = function (c, cx, cy, r, cols, seed) {
  R.blob(c, cx, cy + 1, r, cols[0]);
  R.blob(c, cx - 1, cy, r - 1, cols[1]);
  R.blob(c, cx - 2, cy - 2, Math.max(1, r - 4), cols[2]);
  c.save(); c.globalCompositeOperation = 'source-atop';
  R.dither(c, cx - r, cy - r, r * 2 + 1, r * 2 + 1, cols[0], 0.12, seed);
  R.dither(c, cx - r, cy - r, r * 2, r, cols[2], 0.06, seed + 3);
  c.restore();
};
R.LEAF = [['#2f5e2a', '#4a8a3a', '#79b552'], ['#3a6a2a', '#5c9a3a', '#9ccf5a'], ['#8a4a1e', '#c8762a', '#f0b44a'], null];

R.sprite = function (key, fn, w, h) { var c = R.cache[key]; if (!c) c = R.cache[key] = R.mk(w, h, fn); return c; };
R.objSprite = function (o, s, x, y) {
  var k = o.k, v = (x * 7 + y * 13) % 3;
  switch (k) {
    case 'tree_oak': case 'tree_fruit': return R.sprite(k + s + v, function (c) {
      if (s === 3) return R.bare(c, v, '#4f3520', '#77583a');
      R.leafy(c, v, k === 'tree_fruit' ? [['#2f6a2a', '#56a03c', '#8ccb54', '#b4e070'], ['#356a26', '#64a43a', '#a4d45c', '#c8e87a'], ['#86501e', '#c98a30', '#eebe50', '#ffe08a']][s] : [['#28562a', '#458a3c', '#74b450', '#96cc66'], ['#2c5e28', '#4f9238', '#86c04e', '#a8d868'], ['#7e3c1c', '#c46a2a', '#eca044', '#ffc864']][s], k === 'tree_fruit');
    }, 23, 27);
    case 'tree_pine': return R.sprite(k + s + v, function (c) {
      R.p(c, 7, 17, 3, 5, '#4a2e18');
      var g = s === 3 ? ['#2a4a36', '#e8f0f4'] : ['#24503a', '#3a7a50'];
      for (var i = 0; i < 4; i++) { var wd = 2 + i * 2, yy = 2 + i * 4; for (var r2 = 0; r2 < 5; r2++) R.p(c, 8 - Math.floor(wd * (r2 + 1) / 5), yy + r2, Math.floor(wd * (r2 + 1) / 5) * 2 + 1, 1, r2 < 2 ? g[1] : g[0]); }
      R.dither(c, 2, 2, 13, 18, 'rgba(0,0,0,0.18)', 0.06, v);
    }, 17, 22);
    case 'tree_star': return R.sprite(k, function (c) {
      R.p(c, 7, 13, 3, 9, '#6a6aa0'); R.p(c, 7, 13, 1, 9, '#9a9ad0'); R.p(c, 6, 21, 5, 1, '#4a4a7a'); R.canopy(c, 8, 8, 7, ['#3a4a8a', '#5a6ac0', '#8a9ae8', '#c0ccff'], 3);
    }, 17, 22);
    case 'tree_cherry': return R.sprite(k + s + v, function (c) {
      if (s === 3) return R.bare(c, v, '#5a3236', '#80505a');
      var q = [['#c25a84', '#f090b2', '#ffc2d6', '#ffe6ee'], ['#2f6a34', '#54964a', '#86c068', '#a8d886'], ['#8a3226', '#c8503a', '#ee8a5a', '#ffb07a']][s]; q.t = ['#5a3236', '#80505a', '#46262a']; R.leafy(c, v, q);
    }, 23, 27);
    case 'tree_thorn': return R.sprite(k + v, function (c) { R.p(c, 9, 9, 2, 12, '#6a4a2e'); R.p(c, 7, 7, 1, 5, '#6a4a2e'); R.p(c, 13, 6, 1, 5, '#6a4a2e'); R.p(c, 8, 11, 6, 1, '#6a4a2e'); R.p(c, 1, 4, 18, 3, '#6f8a3a'); R.p(c, 3, 2, 13, 2, '#8fa84a'); R.p(c, 2, 7, 15, 1, '#4f6a2a'); R.dither(c, 1, 2, 18, 5, '#b8c86a', 0.12, v); }, 20, 22);
    case 'tree_jungle': return R.sprite(k + v, function (c) { R.p(c, 9, 14, 4, 15, '#4f3a26'); R.p(c, 9, 14, 1, 15, '#75583a'); R.p(c, 7, 26, 2, 3, '#4f3a26'); R.p(c, 13, 25, 2, 4, '#4f3a26'); R.canopy(c, 11, 10, 9, ['#1a4a2a', '#2a7038', '#54a848'], v); [5, 9, 16].forEach(function (x, i) { R.p(c, x, 15, 1, 5 + (i * 3 + v) % 5, '#3f8a3a'); }); }, 23, 30);
    case 'cactus': return R.sprite(k + v + (o.f >= 1 ? 1 : 0), function (c) { R.p(c, 7, 3, 4, 13, '#3f7a4a'); R.p(c, 7, 3, 1, 13, '#6aa864'); R.p(c, 9, 3, 1, 13, '#2f5e3a'); R.p(c, 3, 6 + v, 2, 5, '#3f7a4a'); R.p(c, 3, 10 + v, 4, 2, '#3f7a4a'); R.p(c, 13, 5, 2, 5, '#3f7a4a'); R.p(c, 11, 9, 4, 2, '#3f7a4a'); if (o.f >= 1) { R.p(c, 7, 1, 2, 2, '#e0407a'); R.p(c, 13, 3, 2, 2, '#e0407a'); } }, 17, 17);
    case 'banana': return R.sprite(k + v + (o.f >= 1 ? 1 : 0), function (c) { R.p(c, 7, 8, 3, 12, '#8a9a4a'); R.p(c, 7, 8, 1, 12, '#aabb62'); [[-7, 3], [7, 3], [-5, -4], [5, -4], [0, -6]].forEach(function (f, n) { for (var q = 0; q < 8; q++) R.p(c, 8 + Math.round(f[0] * q / 7), 8 + Math.round(f[1] * q / 7 + q * q / 16), 2, 2, n % 2 ? '#3f9a44' : '#5cb84e'); }); if (o.f >= 1) { R.p(c, 10, 11, 3, 3, '#f2d23c'); R.p(c, 10, 14, 2, 1, '#c8a020'); } }, 18, 20);
    case 'bamboo': return R.sprite(k + v, function (c) { [3, 7, 11, 14].forEach(function (x, i) { var h0 = 20 - (i * 5 + v * 2) % 6; for (var y = 0; y < h0; y++) R.p(c, x, 21 - y, 2, 1, y % 5 === 4 ? '#5a8a34' : i % 2 ? '#8fc24a' : '#a8d45e'); R.p(c, x - 2, 22 - h0, 3, 1, '#4f9a3a'); R.p(c, x + 1, 25 - h0, 4, 1, '#4f9a3a'); }); }, 18, 22);
    case 'melon': return R.sprite(k + v + (o.f >= 1 ? 1 : 0), function (c) { R.p(c, 2, 13, 12, 1, '#4f8a3a'); R.p(c, 3, 11, 3, 2, '#6aa84a'); R.p(c, 11, 12, 3, 2, '#6aa84a'); if (o.f >= 1) { R.blob(c, 8, 11, 3, '#4a8a3a'); R.p(c, 7, 8, 1, 6, '#86c05a'); R.p(c, 10, 9, 1, 5, '#86c05a'); } }, 16, 16);
    case 'snowberry': return R.sprite(k + v + (o.f >= 1 ? 1 : 0), function (c) { R.blob(c, 8, 11, 4, '#4a6a5a'); R.blob(c, 7, 10, 3, '#6a8a78'); if (o.f >= 1) [[5, 9], [9, 8], [11, 11], [7, 12], [4, 12]].forEach(function (p) { R.p(c, p[0], p[1], 2, 2, '#eef4ff'); }); }, 16, 16);
    case 'grapes': return R.sprite(k + s + (o.f >= 1 ? 1 : 0), function (c) { R.p(c, 3, 5, 1, 11, '#6b4a30'); R.p(c, 12, 5, 1, 11, '#6b4a30'); R.p(c, 3, 5, 10, 1, '#6b4a30'); if (s === 3) return; R.blob(c, 6, 6, 2, '#5c8a3a'); R.blob(c, 10, 5, 2, '#79a84a'); if (o.f >= 1) { R.p(c, 5, 9, 3, 3, '#7a4ab8'); R.p(c, 6, 12, 1, 1, '#5a3490'); R.p(c, 9, 8, 3, 3, '#8a5ac8'); R.p(c, 10, 11, 1, 1, '#5a3490'); } }, 16, 16);
    case 'orchid': return R.sprite(k + v, function (c) { [[4, 7], [10, 5], [7, 10]].forEach(function (p, i) { R.p(c, p[0], p[1], 1, 15 - p[1], '#3f8a3a'); var q = ['#d070ea', '#ff9ad0', '#f2f0ff'][(i + v) % 3]; R.p(c, p[0] - 2, p[1], 5, 1, q); R.p(c, p[0] - 1, p[1] - 1, 3, 3, q); R.p(c, p[0], p[1], 1, 1, '#ffe08a'); }); R.p(c, 3, 14, 9, 1, '#2f7a3c'); }, 16, 16);
    case 'crystal': return R.sprite(k + v, function (c) { [[4, 6, 3], [8, 2, 4], [12, 8, 2]].forEach(function (p) { R.p(c, p[0], p[1] + 2, p[2], 14 - p[1], '#86c8ee'); R.p(c, p[0], p[1] + 2, 1, 14 - p[1], '#e4f8ff'); R.p(c, p[0] + 1, p[1], Math.max(1, p[2] - 2), 2, '#e4f8ff'); }); R.p(c, 3, 15, 11, 1, '#6a7a8a'); }, 16, 17);
    case 'bluestone': case 'firestone': return R.sprite(k + v, function (c) { var f = k === 'firestone'; R.blob(c, 8, 10, 5, f ? '#5a4a34' : '#5f6a7a'); R.blob(c, 7, 9, 3, f ? '#75624a' : '#7a8696'); [[5, 8], [9, 7], [10, 11], [6, 12]].forEach(function (p) { R.p(c, p[0], p[1], 2, 2, f ? '#ffc84a' : '#2f5ad8'); R.p(c, p[0], p[1], 1, 1, f ? '#fff0b0' : '#8ab0ff'); }); }, 16, 16);
    case 'salt_crust': return R.sprite(k + v, function (c) { R.p(c, 2, 11, 12, 3, '#f4f2ea'); R.p(c, 4, 9, 6, 2, '#ffffff'); R.p(c, 3, 13, 10, 1, '#cfc8b8'); }, 16, 16);
    case 'old_bones': return R.sprite(k + v, function (c) { R.p(c, 2, 12, 10, 1, '#efe6d2'); [3, 6, 9].forEach(function (x) { R.p(c, x, 8, 1, 4, '#efe6d2'); R.p(c, x + 1, 7, 1, 1, '#d8ccb2'); }); R.blob(c, 13, 11, 2, '#f6f0e0'); R.p(c, 13, 11, 1, 1, '#4a4038'); }, 17, 16);
    case 'lm_ice': return R.sprite(k, function (c) { R.p(c, 3, 10, 8, 34, '#8ec6e6'); R.p(c, 37, 8, 8, 36, '#7ab6dc'); R.p(c, 5, 4, 38, 9, '#a8d8f0'); R.p(c, 9, 1, 28, 4, '#d6f0fc'); R.p(c, 3, 10, 2, 34, '#e4f6ff'); R.p(c, 37, 12, 2, 32, '#cfeeff'); R.p(c, 9, 12, 30, 1, '#6aa4cc'); [14, 21, 30].forEach(function (x, i) { R.p(c, x, 13, 1, 4 + i * 2, '#d6f0fc'); }); R.dither(c, 3, 2, 42, 42, 'rgba(255,255,255,.0)', 0, 1); }, 48, 44);
    case 'lm_bones': return R.sprite(k, function (c) { for (var i = 0; i < 6; i++) { var x = 6 + i * 8, h = 24 - Math.abs(i - 2) * 4; for (var y = 0; y < h; y++) R.p(c, x + Math.round(Math.sin(y / h * 2.6) * 6), 35 - y, 2, 1, y % 7 ? '#efe6d2' : '#d0c4a8'); } R.p(c, 4, 34, 48, 2, '#d8ccb2'); R.blob(c, 55, 29, 6, '#f2ead8'); R.p(c, 56, 26, 3, 3, '#3a332c'); R.p(c, 52, 34, 9, 1, '#a89c84'); }, 63, 38);
    case 'lm_faces': return R.sprite(k, function (c) { [[1, 10], [16, 2], [31, 12]].forEach(function (p) { var x = p[0], y = p[1]; R.p(c, x, y, 12, 38 - y, '#77756e'); R.p(c, x, y, 3, 38 - y, '#98958c'); R.p(c, x + 1, y - 1, 10, 1, '#98958c'); R.p(c, x + 1, y + 7, 10, 2, '#5a5852'); R.p(c, x + 2, y + 9, 3, 2, '#34332f'); R.p(c, x + 7, y + 9, 3, 2, '#34332f'); R.p(c, x + 5, y + 9, 2, 8, '#a8a59b'); R.p(c, x + 3, y + 20, 6, 1, '#3f3d38'); R.p(c, x + 2, y + 8, 4, 1, '#5f8a4a'); R.p(c, x + 8, y - 1, 4, 3, '#5f8a4a'); }); }, 44, 39);
    case 'lm_arch': return R.sprite(k, function (c) { R.p(c, 2, 8, 9, 30, '#a8764e'); R.p(c, 29, 6, 10, 32, '#946442'); R.p(c, 4, 3, 33, 9, '#b8845a'); R.p(c, 8, 1, 24, 3, '#d09a6c'); R.p(c, 2, 9, 2, 28, '#d09a6c'); R.p(c, 11, 11, 18, 2, '#74492e'); [16, 24, 31].forEach(function (y) { R.p(c, 2, y, 9, 1, '#8a5c3c'); R.p(c, 29, y - 2, 10, 1, '#784c30'); }); }, 41, 38);
    case 'lm_tree': return R.sprite(k, function (c) { R.p(c, 20, 28, 16, 24, '#5a4028'); R.p(c, 20, 28, 4, 24, '#7e5e3c'); R.p(c, 14, 47, 8, 5, '#5a4028'); R.p(c, 34, 46, 9, 6, '#5a4028'); R.p(c, 26, 36, 4, 7, '#2e2014'); [[15, 20, 13], [41, 20, 13], [28, 14, 14]].forEach(function (p, i) { R.canopy(c, p[0], p[1], p[2], ['#244e28', '#3c7a36', '#7ab850'], i); }); }, 57, 52);
    case 'lm_steps': return R.sprite(k, function (c) { for (var i = 0; i < 9; i++) { R.p(c, 4 + i * 4, 36 - i * 4, 40 - i * 4, 4, i % 2 ? '#8f8c80' : '#7d7a70'); R.p(c, 4 + i * 4, 36 - i * 4, 40 - i * 4, 1, '#b4b0a2'); } [[8, 30], [20, 20], [34, 12], [40, 26]].forEach(function (p) { R.p(c, p[0], p[1], 1, 9, '#4f8a3a'); R.p(c, p[0] - 1, p[1] + 3, 3, 1, '#6aa84a'); }); }, 46, 40);
    case 'lm_oldring': return R.sprite(k, function (c) { [[2, 10, 14], [12, 4, 15], [25, 3, 16], [37, 9, 14]].forEach(function (p) { R.p(c, p[0], p[1], 6, p[2], '#6f7f7a'); R.p(c, p[0], p[1], 2, p[2], '#93a39c'); R.p(c, p[0] + 3, p[1], 3, 2, '#5f8a4a'); }); R.p(c, 8, 27, 14, 5, '#6f7f7a'); R.p(c, 8, 27, 14, 1, '#93a39c'); R.p(c, 32, 22, 6, 9, '#6f7f7a'); R.p(c, 32, 22, 2, 9, '#93a39c'); }, 46, 33);
    case 'lm_spring': return R.sprite(k, function (c) { R.blob(c, 14, 12, 9, '#a89a86'); R.blob(c, 14, 12, 7, '#3fb0b4'); R.blob(c, 13, 11, 4, '#7ae0d8'); [[4, 10], [9, 19], [21, 18], [24, 9], [15, 3]].forEach(function (p) { R.blob(c, p[0], p[1], 2, '#c8bca6'); }); }, 29, 24);
    case 'lm_star': return R.sprite(k, function (c) { c.fillStyle = '#2c2833'; c.beginPath(); c.ellipse(20, 16, 19, 11, 0, 0, 7); c.fill(); c.fillStyle = '#4a4352'; c.beginPath(); c.ellipse(20, 17, 15, 8, 0, 0, 7); c.fill(); R.blob(c, 20, 14, 6, '#15131c'); R.blob(c, 18, 12, 3, '#3a3550'); [[17, 10], [22, 13], [19, 17], [24, 16]].forEach(function (p) { R.p(c, p[0], p[1], 1, 2, '#a8b8ff'); }); }, 40, 28);
    case 'lm_boat': return R.sprite(k, function (c) { for (var i = 0; i < 3; i++) R.p(c, 1 + i * 2, 8 + i * 3, 12 - i * 2, 2, '#9a9088'); R.p(c, 15, 6, 8, 2, '#8a8078'); R.p(c, 17, 10, 7, 2, '#9a9088'); R.p(c, 11, 1, 1, 8, '#7a7068'); R.p(c, 12, 2, 3, 2, '#c8c0b0'); }, 25, 17);
    case 'lm_light': return R.sprite(k, function (c) { R.p(c, 5, 10, 14, 42, '#7a7468'); R.p(c, 5, 10, 4, 42, '#a09888'); for (var y = 14; y < 52; y += 5) R.p(c, 5, y, 14, 1, '#57524a'); R.p(c, 3, 8, 18, 3, '#8f8778'); R.p(c, 9, 43, 5, 9, '#2a2620'); R.p(c, 9, 4, 6, 4, '#ffb84a'); R.p(c, 10, 1, 4, 4, '#ffe08a'); R.p(c, 0, 50, 2, 2, '#b8643a'); R.p(c, 21, 50, 2, 2, '#b8643a'); }, 24, 52);
    case 'tree_palm': return R.sprite(k + v, function (c) {
      for (var i = 0; i < 12; i++) R.p(c, 8 + Math.round(Math.sin(i / 4) * 2), 9 + i, 2, 1, i % 3 ? '#8a6a3a' : '#6a4a2a');
      var fr = '#3f8a3a';
      [[-6, 1], [6, 1], [-4, -2], [4, -2], [0, -3]].forEach(function (f) { for (var q = 0; q < 7; q++) R.p(c, 9 + Math.round(f[0] * q / 6), 8 + Math.round(f[1] * q / 6 + q * q / 14), 2, 1, fr); });
      R.p(c, 8, 9, 3, 2, '#7a5232');
    }, 18, 22);
    case 'bush_red': case 'bush_blue': case 'bush_gold': return R.sprite('bush' + s + v, function (c) {
      if (s === 3) { for (var w = 0; w < 7; w++) { var h3 = 5 + (w * 5 + v) % 4; for (var q = 0; q < h3; q++) R.p(c, 8 + Math.round((w - 3) * (0.35 + q / h3)), 14 - q, 1, 1, w % 2 ? '#7a5a42' : '#5e4230'); } R.p(c, 5, 9, 2, 1, '#8a6a4e'); R.p(c, 9, 10, 3, 1, '#8a6a4e'); return; }
      R.canopy(c, 8, 10, 4, R.LEAF[Math.min(s, 2)], v + 5);
    }, 16, 16);
    case 'tallgrass': return R.sprite('tg' + s + v, function (c) {
      var col = s === 3 ? '#cfd8c8' : s === 2 ? '#c8a64a' : '#7fb84a', dk = s === 2 ? '#9a7a3a' : '#4f8a3a';
      for (var i = 0; i < 10; i++) { var q = i * 17 + v * 101, bx = 2 + Math.floor(K.hash2(q, 1) * 12), by = 11 + Math.floor(i / 2.6), hh = 3 + Math.floor(K.hash2(q, 2) * 4), ln = K.hash2(q, 3) < 0.5 ? -1 : 1; R.p(c, bx, by - hh, 1, hh, i % 2 ? col : dk); if (hh > 4) R.p(c, bx + ln, by - hh - 1, 1, 2, i % 2 ? col : dk); }
    }, 16, 16);
    case 'reeds': return R.sprite('rd' + s + v, function (c) {
      for (var i = 0; i < 5; i++) { var bx = 3 + i * 2.4, hh = 8 + ((i * 3 + v) % 4); R.p(c, Math.round(bx), 15 - hh, 1, hh, s === 3 ? '#a8b0a0' : '#6f9a4a'); R.p(c, Math.round(bx), 15 - hh, 1, 3, '#7a5232'); }
    }, 16, 16);
    case 'grain': return R.sprite('gr' + s + (o.f >= 1 ? 1 : 0) + v, function (c) {
      for (var i = 0; i < 7; i++) { var bx = 2 + i * 2, hh = 6 + Math.floor(K.hash2(i, v + 3) * 5), ln = i % 3 - 1; R.p(c, bx, 15 - hh, 1, hh, i % 2 ? '#a8a050' : '#8c8a40'); if (o.f >= 1) { R.p(c, bx + ln, 12 - hh, 1, 4, '#f4d874'); R.p(c, bx + ln + 1, 13 - hh, 1, 3, '#d0a03c'); } }
    }, 16, 16);
    case 'flowers': return R.sprite('fl' + s + v, function (c) {
      if (s === 3) return;
      var cols = [['#e8607e', '#ffd45c', '#ffffff'], ['#b07ae0', '#ffd45c', '#ff9a5c'], ['#ffffff', '#e8607e', '#7ab0f0']][v];
      for (var i = 0; i < 6; i++) { var at = [[3, 4], [11, 3], [7, 7], [13, 9], [4, 11], [10, 12]][i], fx = at[0] + Math.round((K.hash2(i, v) - 0.5) * 3), fy = at[1] + Math.round((K.hash2(v, i + 9) - 0.5) * 3); if (K.hash2(i + 20, v) < 0.2) continue; R.p(c, fx, fy + 1, 1, 3, '#4f8a3a'); R.p(c, fx - 1, fy, 3, 1, cols[i % 3]); R.p(c, fx, fy - 1, 1, 3, cols[i % 3]); R.p(c, fx, fy, 1, 1, '#ffe08a'); }
    }, 16, 16);
    case 'herb_mint': case 'herb_yarrow': return R.sprite(k + s, function (c) {
      var g = k === 'herb_mint' ? '#5fc48a' : '#9ab86a';
      var g2 = k === 'herb_mint' ? '#3a9468' : '#6f9048'; [[8, 13, 5], [5, 13, 3], [11, 13, 4], [7, 14, 2], [10, 14, 2]].forEach(function (q, i) { R.p(c, q[0], q[1] - q[2], 1, q[2] + 1, '#3f7a3a'); for (var j = 0; j < q[2]; j += 2) { R.p(c, q[0] - 2, q[1] - q[2] + j, 2, 1, i % 2 ? g2 : g); R.p(c, q[0] + 1, q[1] - q[2] + j, 2, 1, i % 2 ? g : g2); } R.p(c, q[0], q[1] - q[2] - 1, 1, 1, g); });
      if (k === 'herb_yarrow') { { R.p(c, 6, 6, 4, 1, '#ffffff'); R.p(c, 7, 7, 3, 1, '#e4e2cc'); R.p(c, 3, 9, 3, 1, '#f4f4e4'); R.p(c, 10, 8, 3, 1, '#f4f4e4'); } }
    }, 16, 16);
    case 'mushroom': case 'mushroom_spot': case 'glowcap': return R.sprite(k + v, function (c) {
      var cap = k === 'mushroom' ? '#a67c52' : k === 'glowcap' ? '#4ce0c8' : '#c8372d';
      [[5, 11], [10, 12], [8, 9]].slice(0, 2 + v % 2).forEach(function (m) { R.p(c, m[0], m[1], 1, 3, '#efe6cf'); R.p(c, m[0] - 2, m[1] - 1, 5, 2, cap); R.p(c, m[0] - 1, m[1] - 2, 3, 1, cap); if (k === 'mushroom_spot') { R.p(c, m[0] - 1, m[1] - 1, 1, 1, '#fff'); R.p(c, m[0] + 1, m[1] - 2, 1, 1, '#fff'); } });
    }, 16, 16);
    case 'vines': return R.sprite('vn' + s + v, function (c) { for (var i = 0; i < 12; i++) R.p(c, 2 + i, 9 + Math.round(Math.sin(i * 0.9 + v) * 2), 1, 2, s === 3 ? '#8a9a80' : '#3f7a2a'); R.p(c, 5, 8, 2, 2, '#5f9a3a'); R.p(c, 10, 11, 2, 2, '#5f9a3a'); }, 16, 16);
    case 'stones': return R.sprite('st' + v + (o.f >= 1 ? 1 : 0), function (c) { R.blob(c, 5, 11, 2, '#8a8f96'); R.p(c, 4, 10, 2, 1, '#b8bec4'); R.blob(c, 10, 12, 2, '#9aa0a6'); R.p(c, 9, 11, 2, 1, '#c8ced4'); if (o.f >= 1) { R.blob(c, 8, 8, 1, '#3f4652'); } }, 16, 16);
    case 'rock_big': case 'copper_vein': case 'obsidian': return R.sprite(k + v, function (c) {
      var base = k === 'obsidian' ? ['#1d1230', '#3a2a5a', '#8a6ad0'] : ['#6f6c64', '#8f8b7f', '#b8b4a8'];
      R.blob(c, 8, 10, 6, base[0]); R.blob(c, 7, 9, 5, base[1]); R.blob(c, 6, 7, 2, base[2]);
      if (k === 'copper_vein') { R.p(c, 4, 9, 4, 1, '#3fbf8f'); R.p(c, 7, 11, 5, 1, '#3fbf8f'); R.p(c, 9, 7, 2, 1, '#6fe0b0'); }
      if (k === 'obsidian') { R.p(c, 5, 6, 1, 3, '#c9b0ff'); }
    }, 16, 16);
    case 'flint_node': return R.sprite('fn' + v, function (c) { R.blob(c, 6, 11, 3, '#3f4652'); R.p(c, 5, 9, 2, 1, '#8a94a3'); R.blob(c, 11, 12, 2, '#2f3642'); }, 16, 16);
    case 'shells': return R.sprite('sh' + v, function (c) { R.p(c, 4, 10, 3, 2, '#f3d9cb'); R.p(c, 5, 9, 1, 1, '#d99a8a'); R.p(c, 10, 12, 3, 2, '#fff0e6'); R.p(c, 11, 11, 1, 1, '#d99a8a'); }, 16, 16);
    case 'driftwood': return R.sprite('dw' + v, function (c) { R.p(c, 3, 11 - v, 10, 2, '#a89a88'); R.p(c, 4, 11 - v, 8, 1, '#c8bca8'); R.p(c, 10, 9 - v, 1, 2, '#a89a88'); }, 16, 16);
    case 'seaweed': return R.sprite('sw' + v, function (c) { for (var i = 0; i < 11; i++) { var yy = 11 + Math.round(Math.sin(i * 0.8 + v) * 1.4); R.p(c, 3 + i, yy, 1, 2, '#3e6b45'); if (i % 3 === 1) R.p(c, 3 + i, yy - 1, 1, 1, '#5c8f58'); } R.p(c, 6, 14, 5, 1, '#355c3c'); }, 16, 16);
    case 'nest': return R.sprite('ne' + (o.f >= 1 ? 1 : 0), function (c) { R.blob(c, 8, 11, 3, '#7a5a32'); R.blob(c, 8, 10, 2, '#4a3418'); if (o.f >= 1) { R.p(c, 7, 9, 2, 2, '#f2ead8'); R.p(c, 9, 10, 1, 1, '#e8dcc8'); } }, 16, 16);
    case 'beehive': return R.sprite('bh', function (c) { R.p(c, 7, 0, 1, 4, '#5a3a20'); R.blob(c, 8, 8, 4, '#c8963a'); R.p(c, 4, 6, 9, 1, '#8a5a1a'); R.p(c, 4, 9, 9, 1, '#8a5a1a'); R.p(c, 7, 10, 2, 2, '#2a1a08'); R.p(c, 3, 13, 10, 3, 'rgba(0,0,0,0)'); }, 16, 16);
    case 'oysters': return R.sprite('oy', function (c) { R.blob(c, 6, 11, 2, '#8a8f96'); R.blob(c, 10, 12, 2, '#6f747a'); R.p(c, 5, 10, 2, 1, '#cfd4da'); }, 16, 16);
    case 'ruin': return R.sprite('ru', function (c) { R.p(c, 4, 1, 8, 15, '#7d8a86'); R.p(c, 4, 1, 2, 15, '#9aa8a4'); R.p(c, 6, 4, 4, 1, '#3a4a46'); R.p(c, 7, 7, 2, 2, '#3a4a46'); R.p(c, 6, 10, 4, 1, '#3a4a46'); R.p(c, 7, 12, 1, 2, '#3a4a46'); R.dither(c, 4, 1, 8, 15, '#5f9a5a', 0.1, 4); }, 16, 16);
    case 'stump': return R.sprite('stu', function (c) { R.blob(c, 8, 12, 3, '#6b4426'); R.blob(c, 8, 11, 2, '#c8a070'); R.p(c, 8, 11, 1, 1, '#8a6040'); }, 16, 16);
    case 'sapling': return R.sprite('sap' + s, function (c) { R.p(c, 8, 8, 1, 7, '#6b4426'); R.blob(c, 8, 7, 2, s === 3 ? '#8a9a80' : '#6fbf4a'); R.p(c, 6, 10, 2, 1, '#6fbf4a'); }, 16, 16);
    case 'burning': return R.sprite('burn', function (c) { R.p(c, 7, 8, 3, 14, '#2a1a10'); R.p(c, 4, 6, 1, 6, '#2a1a10'); R.p(c, 12, 5, 1, 7, '#2a1a10'); R.p(c, 5, 8, 7, 1, '#2a1a10'); }, 17, 22);
  }
  return null;
};
R.workSprite = function (s) {
  var f = s.done ? 1 : K.workFrac(s), q = Math.floor(f * 12), stone = function (c, x, y, w, h) { R.p(c, x, y, w, h, '#4a4844'); R.p(c, x + 1, y + 1, w - 2, h - 1, '#8f8b7f'); R.p(c, x + 1, y + 1, 1, h - 2, '#b8b4a8'); R.p(c, x + w - 2, y + 2, 1, h - 3, '#6f6b62'); };
  if (s.w === 'ring') return R.sprite('wring' + q, function (c) { // a ring of standing stones, seen from a little above
    var N = 12; for (var i = 0; i < N; i++) { var an = i / N * 6.283 - 1.57, x = 32 + Math.cos(an) * 25, y = 32 + Math.sin(an) * 14; c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(Math.round(x) - 3, Math.round(y) + 5, 7, 2); }
    var L = []; for (i = 0; i < N; i++) { an = i / N * 6.283 - 1.57; L.push([32 + Math.cos(an) * 25, 32 + Math.sin(an) * 14, i]); } L.sort(function (a, b) { return a[1] - b[1]; });
    L.forEach(function (p) { if (p[2] >= q) { R.p(c, p[0] - 1, p[1] + 4, 3, 1, '#7a6a4a'); return; } var h = 9 + (p[2] * 5) % 4; stone(c, Math.round(p[0]) - 3, Math.round(p[1]) + 6 - h, 6, h); });
  }, 64, 48);
  if (s.w === 'tower') return R.sprite('wtower' + q + (s.lit ? 'L' : ''), function (c) {
    var h = Math.round(6 + 34 * f); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(4, 50, 19, 3);
    for (var y = 0; y < h; y++) { var w = 8 + Math.round((1 - y / 40) * 4) * 1, yy = 51 - y; R.p(c, 13 - w / 2, yy, w, 1, y % 4 === 0 ? '#6a3a26' : '#a8643e'); R.p(c, 13 - w / 2, yy, 1, 1, '#c98a5a'); R.p(c, 13 + w / 2 - 2, yy, 2, 1, '#7a4a2e'); if (y % 4 && (y + (y >> 2) * 3) % 5 === 0) R.p(c, 12, yy, 1, 1, '#6a3a26'); }
    R.p(c, 11, 46, 4, 6, '#2a1a10'); if (f >= 1) { R.p(c, 7, 10, 13, 2, '#5a3a20'); R.p(c, 8, 9, 11, 1, '#8a5a33'); R.p(c, 9, 7, 9, 2, '#3a2a20'); }
  }, 27, 54);
  return R.sprite('wfig' + q, function (c) { // a tall, simple figure with its arms open
    var h = Math.round(5 + 31 * f), rows = function (y, x, w, col) { if (39 - y <= h) R.p(c, x, y, w, 1, col); }; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(4, 39, 18, 2);
    for (var y = 4; y < 40; y++) { var g = y % 5 ? '#8f8b7f' : '#6f6b62'; if (y < 12) rows(y, 10, 6, g); else if (y < 14) rows(y, 11, 4, g); else if (y < 18) rows(y, 3 + Math.abs(y - 16), 20 - Math.abs(y - 16) * 2, '#8a5a33'); else rows(y, 9 - (y > 34 ? 2 : 0), 8 + (y > 34 ? 4 : 0), g); rows(y, y < 12 ? 10 : y < 18 && y > 13 ? 5 : 9, 1, '#b8b4a8'); }
    if (h > 30) { R.p(c, 11, 7, 1, 1, '#2a2a2a'); R.p(c, 14, 7, 1, 1, '#2a2a2a'); }
  }, 26, 42);
};
// who else lives in the world
R.BEAST = {
  deer: function (c, x, y, a, t, mv) { var f = a.tx < a.x ? -1 : 1, l = mv ? Math.round(Math.sin(t / 90 + a.id)) : 0; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x - 5, y, 10, 1); c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(f, 1); [[-4, l], [-2, -l], [2, l], [3, -l]].forEach(function (p) { R.p(c, p[0], -4, 1, 4 - Math.max(0, p[1]), '#7a5232'); }); R.p(c, -5, -8, 9, 4, '#a8744a'); R.p(c, -5, -5, 9, 1, '#d8b890'); R.p(c, 3, -11, 2, 4, '#a8744a'); R.p(c, 3, -13, 4, 3, '#b8845a'); R.p(c, 5, -12, 1, 1, '#1a1210'); R.p(c, -6, -8, 1, 2, '#fff'); if (a.id % 2) { R.p(c, 3, -16, 1, 3, '#e0cfa8'); R.p(c, 5, -17, 1, 4, '#e0cfa8'); R.p(c, 2, -16, 1, 1, '#e0cfa8'); R.p(c, 6, -17, 1, 1, '#e0cfa8'); } c.restore(); },
  goat: function (c, x, y, a, t, mv) { var f = a.tx < a.x ? -1 : 1; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x - 4, y, 8, 1); c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(f, 1); [-3, -1, 1, 2].forEach(function (p, i) { R.p(c, p, -3, 1, 3 - (mv && (Math.floor(t / 110) + i) % 2 ? 1 : 0), '#6a625a'); }); R.p(c, -4, -7, 7, 4, '#ece6da'); R.p(c, 2, -9, 4, 3, '#f8f4ea'); R.p(c, 4, -8, 1, 1, '#1a1210'); R.p(c, 5, -6, 1, 2, '#cfc6b4'); R.p(c, 2, -11, 1, 2, '#8a7a62'); R.p(c, 1, -12, 1, 1, '#8a7a62'); c.restore(); },
  fox: function (c, x, y, a, t, mv) { var f = a.tx < a.x ? -1 : 1, sn = K.latTemp(K.W, a.y) < -9, o = sn ? '#eef2f6' : '#d8702e', b = mv ? Math.floor(t / 100) % 2 : 0; c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x - 4, y, 8, 1); c.save(); c.translate(Math.round(x), Math.round(y) - b); c.scale(f, 1); R.p(c, -3, -2, 1, 2, '#3a2a24'); R.p(c, 2, -2, 1, 2, '#3a2a24'); R.p(c, -3, -5, 6, 3, o); R.p(c, -7, -6, 4, 2, o); R.p(c, -8, -6, 1, 2, '#fff'); R.p(c, 3, -7, 3, 3, o); R.p(c, 3, -8, 1, 1, o); R.p(c, 5, -8, 1, 1, o); R.p(c, 6, -5, 1, 1, '#1a1210'); R.p(c, 4, -6, 1, 1, '#1a1210'); c.restore(); },
  penguin: function (c, x, y, a, t, mv) { var w = mv ? Math.round(Math.sin(t / 140 + a.id)) : 0; c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x - 3, y, 6, 1); R.p(c, x - 2 + w, y - 8, 5, 7, '#22262f'); R.p(c, x - 1 + w, y - 6, 3, 5, '#f4f6f8'); R.p(c, x - 1 + w, y - 7, 1, 1, '#fff'); R.p(c, x + 1 + w, y - 7, 2, 1, '#f0a03a'); R.p(c, x - 1, y - 1, 1, 1, '#f0a03a'); R.p(c, x + 1, y - 1, 1, 1, '#f0a03a'); R.p(c, x - 3 + w, y - 5, 1, 3, '#22262f'); },
  parrot: function (c, x, y, a, t, mv) { var f = Math.floor(t / 110 + a.id) % 2, h = 12 + Math.sin(t / 600 + a.id) * 2, o = ['#e0402a', '#2a8ae0', '#f0c030'][a.id % 3]; c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x - 2, y, 4, 1); if (mv) { R.p(c, x - 2, y - h, 5, 2, o); R.p(c, x - 1, y - h - (f ? 3 : -2), 3, 3, '#3a9a4a'); R.p(c, x + 3, y - h, 1, 1, '#f0e0a0'); R.p(c, x - 5, y - h + 1, 3, 1, '#2a6ac0'); } else { R.p(c, x - 1, y - 6, 3, 5, o); R.p(c, x - 1, y - 4, 1, 3, '#3a9a4a'); R.p(c, x + 2, y - 5, 1, 1, '#f0e0a0'); R.p(c, x, y - 1, 1, 2, '#2a6ac0'); } },
  turtle: function (c, x, y, a, t, mv) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x - 4, y, 8, 1); var f = a.tx < a.x ? -1 : 1, l = mv ? Math.floor(t / 300) % 2 : 0; R.p(c, x - 3, y - 4, 7, 3, '#4a7a4a'); R.p(c, x - 2, y - 5, 5, 1, '#6a9a5a'); R.p(c, x - 1, y - 4, 1, 1, '#8aba70'); R.p(c, x + 1, y - 3, 1, 1, '#8aba70'); R.p(c, x + (f > 0 ? 4 : -5), y - 3, 2, 2, '#9ab070'); R.p(c, x - 3 + l, y - 1, 2, 1, '#9ab070'); R.p(c, x + 2 - l, y - 1, 2, 1, '#9ab070'); }
};
R.structSprite = function (s) {
  switch (s.type) {
    case 'work': return R.workSprite(s);
    case 'snowman': return R.sprite('snowman', function (c) { c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(3, 18, 11, 2); R.blob(c, 8, 15, 5, '#c8d8e4'); R.blob(c, 8, 14, 4, '#f4f9fc'); R.blob(c, 8, 7, 3, '#f4f9fc'); R.p(c, 7, 6, 1, 1, '#2a2a2a'); R.p(c, 9, 6, 1, 1, '#2a2a2a'); R.p(c, 8, 8, 2, 1, '#e8803a'); R.p(c, 1, 10, 3, 1, '#6a4020'); R.p(c, 13, 10, 3, 1, '#6a4020'); R.p(c, 0, 9, 1, 1, '#6a4020'); R.p(c, 16, 9, 1, 1, '#6a4020'); R.p(c, 6, 3, 5, 1, '#4f8a3a'); }, 17, 20);
    case 'sandcastle': return R.sprite('sandcastle', function (c) { R.p(c, 3, 9, 10, 6, '#c9a860'); R.p(c, 3, 9, 10, 1, '#f0dca0'); R.p(c, 2, 6, 3, 9, '#dcc07a'); R.p(c, 11, 6, 3, 9, '#dcc07a'); [2, 4, 11, 13].forEach(function (x) { R.p(c, x, 5, 1, 1, '#f0dca0'); }); R.p(c, 7, 12, 2, 3, '#7a5a30'); R.p(c, 12, 2, 1, 4, '#6a4020'); R.p(c, 13, 2, 2, 2, '#e8607e'); }, 16, 16);
    case 'fire': return R.sprite('fire', function (c) { [[3, 11], [6, 13], [10, 13], [12, 11], [5, 9], [11, 9]].forEach(function (p) { R.blob(c, p[0], p[1], 1, '#8a8f96'); R.p(c, p[0] - 1, p[1] - 1, 1, 1, '#c8ced4'); }); R.p(c, 5, 10, 6, 2, '#3a2a1a'); R.p(c, 6, 9, 4, 1, '#5a3a20'); }, 16, 16);
    case 'kiln': return R.sprite('kiln', function (c) { R.blob(c, 8, 9, 6, '#8a4a2e'); R.blob(c, 7, 8, 5, '#a8643e'); for (var y = 4; y < 15; y += 3) R.p(c, 3, y, 11, 1, 'rgba(60,30,20,0.4)'); R.p(c, 6, 11, 4, 4, '#2a1a10'); R.p(c, 7, 2, 2, 3, '#6a3a22'); }, 16, 16);
    case 'hammock': return R.sprite('hammock', function (c) { R.p(c, 2, 2, 1, 14, '#6b4426'); R.p(c, 19, 2, 1, 14, '#6b4426'); for (var x = 3; x < 19; x++) { var q = Math.round(Math.sin((x - 3) / 15 * 3.14) * 6); R.p(c, x, 5 + q, 1, 3, x % 3 ? '#8fbf6a' : '#c9a66b'); } }, 22, 17);
    case 'bed': return R.sprite('bed', function (c) { R.blob(c, 8, 11, 5, '#c9a85a'); R.blob(c, 8, 10, 4, '#e0c070'); R.dither(c, 3, 7, 11, 8, '#a8883a', 0.25, 2); R.p(c, 3, 8, 3, 2, '#5f9e4a'); R.p(c, 11, 12, 3, 2, '#5f9e4a'); }, 16, 16);
    case 'shelter': return R.sprite('shelter', function (c) { // a lean-to: a ridge pole with leaves laid down both sides
      for (var y = 0; y < 14; y++) { var hw = 1 + Math.round(y * 0.62); R.p(c, 10 - hw, 3 + y, hw * 2 + 1, 1, y % 3 === 2 ? '#35662c' : '#4f8f3e'); R.p(c, 10 - hw, 3 + y, Math.max(1, hw - 2), 1, y % 3 === 2 ? '#4a8238' : '#74b254'); }
      for (y = 0; y < 9; y++) { hw = Math.round(y * 0.5); R.p(c, 10 - hw, 8 + y, hw * 2 + 1, 1, y < 2 ? '#3a2a18' : '#1f170f'); }
      R.p(c, 7, 15, 7, 2, '#a8863e'); R.p(c, 9, 0, 1, 4, '#8a5f38'); R.p(c, 11, 0, 1, 4, '#6b4426'); R.p(c, 8, 3, 5, 1, '#c9a66b');
      R.p(c, 0, 16, 3, 1, '#35662c'); R.p(c, 18, 16, 3, 1, '#35662c');
    }, 21, 17);
    case 'hut': return R.sprite('hut', function (c) { // round walls, a deep thatched roof, a doorway
      for (var x = 4; x < 28; x++) { var e = Math.abs(x - 15.5) / 12; R.p(c, x, 13, 1, 13 - Math.round(e * e * 2), x % 4 === 0 ? '#5e3a1e' : e > 0.7 ? '#74492a' : x < 13 ? '#a87244' : '#8f5e36'); }
      for (x = 0; x < 3; x++) R.p(c, 4, 16 + x * 4, 24, 1, 'rgba(60,34,14,0.35)');
      R.p(c, 12, 16, 8, 10, '#5e3a1e'); R.p(c, 13, 17, 6, 9, '#1c120a'); R.p(c, 13, 24, 6, 2, '#4a3018'); R.p(c, 23, 18, 3, 3, '#2a1a0e'); R.p(c, 22, 17, 5, 1, '#5e3a1e');
      for (var y = 0; y < 14; y++) { var hw = 2 + Math.round(Math.pow(y / 13, 0.85) * 13); for (x = -hw; x <= hw; x++) { var h = K.hash2(x + 40, y >> 1); R.p(c, 16 + x, 1 + y, 1, 1, y % 4 === 3 ? '#a37c34' : x < -hw * 0.2 ? h > 0.6 ? '#f0d484' : '#e0be66' : h > 0.7 ? '#d8b45a' : '#c49c48'); } }
      for (x = 1; x < 31; x++) if ((x * 7) % 5 < 3) R.p(c, x, 15, 1, 1 + x % 2, '#a37c34');
      R.p(c, 14, 0, 5, 2, '#8a6428');
    }, 32, 26);
    case 'rack': return R.sprite('rack', function (c) { R.p(c, 3, 4, 1, 11, '#7a5230'); R.p(c, 12, 4, 1, 11, '#7a5230'); R.p(c, 2, 4, 12, 1, '#9a6b3f'); [5, 7, 9].forEach(function (x) { R.p(c, x, 5, 1, 5, '#8a3a2a'); }); }, 16, 16);
    case 'quern': return R.sprite('quern', function (c) { R.blob(c, 8, 11, 5, '#7d7a72'); R.blob(c, 8, 10, 4, '#9a968c'); R.blob(c, 9, 9, 2, '#b8b4a8'); }, 16, 16);
    case 'snare': return R.sprite('snare' + (s.caught ? 1 : 0), function (c) { R.p(c, 7, 4, 1, 8, '#7a5230'); R.p(c, 4, 11, 7, 1, '#c9a66b'); R.p(c, 4, 9, 1, 2, '#c9a66b'); R.p(c, 10, 9, 1, 2, '#c9a66b'); if (s.caught) { R.blob(c, 8, 12, 2, '#b08a62'); } }, 16, 16);
    case 'cache': return R.sprite('cache', function (c) { R.p(c, 3, 6, 10, 9, '#c9a15a'); for (var y = 6; y < 15; y += 2) R.p(c, 3, y, 10, 1, '#a8803a'); R.p(c, 2, 4, 12, 3, '#5f9e4a'); }, 16, 16);
    case 'raft': return R.sprite('raft', function (c) { for (var i = 0; i < 4; i++) { R.p(c, 1, 4 + i * 3, 14, 2, '#7a4f2a'); R.p(c, 1, 4 + i * 3, 14, 1, '#9a6b3f'); } R.p(c, 4, 3, 1, 12, '#c9a66b'); R.p(c, 11, 3, 1, 12, '#c9a66b'); }, 16, 16);
    case 'cistern': return R.sprite('cistern' + (s.water >= 1 ? 1 : 0), function (c) {
      R.p(c, 4, 7, 9, 7, '#9b5d3c'); R.p(c, 5, 8, 2, 5, '#bf8254');
      R.p(c, 3, 6, 11, 2, '#67412b'); R.p(c, 5, 4, 7, 2, '#b38452');
      R.p(c, 7, 10, 3, 1, s.water >= 1 ? '#76b8c6' : '#654530');
    }, 16, 16);
    case 'bench': return R.sprite('bench', function (c) { R.p(c, 2, 9, 12, 3, '#8a5a33'); R.p(c, 2, 9, 12, 1, '#b08050'); R.p(c, 3, 12, 2, 3, '#6a4020'); R.p(c, 11, 12, 2, 3, '#6a4020'); }, 16, 16);
    case 'chime': return R.sprite('chime', function (c) { R.p(c, 7, 0, 1, 15, '#7a5230'); R.p(c, 3, 2, 10, 1, '#9a6b3f'); [4, 7, 11].forEach(function (x, i) { R.p(c, x, 3, 1, 3 + i, '#c9a66b'); R.p(c, x - 1, 6 + i, 3, 2, '#f3d9cb'); }); }, 16, 16);
    case 'shrine': return R.sprite('shrine', function (c) { R.blob(c, 8, 13, 5, '#7d7a72'); R.blob(c, 8, 9, 3, '#9a968c'); R.blob(c, 8, 5, 2, '#b8b4a8'); R.p(c, 7, 2, 2, 2, '#c8ced4'); }, 16, 16);
    case 'decor': return R.sprite('decor', function (c) { R.p(c, 5, 11, 6, 4, '#8f8b7f'); R.p(c, 5, 11, 6, 1, '#b8b4a8'); }, 16, 16);
  }
  return null;
};

// ---- item icons (used on the map and in the panels)
R.icon = function (id, size) {
  var key = 'ic_' + id + '_' + size, c = R.cache[key];
  if (c) return c;
  var d = K.ITEMS[id] || { icon: ['blob', '#888'] };
  c = R.cache[key] = R.mk(size, size, function (x) { R.drawIcon(x, d.icon, size); });
  return c;
};
R.iconURL = function (id) { var k = 'u_' + id; if (!R.cache[k]) R.cache[k] = R.icon(id, 32).toDataURL(); return R.cache[k]; };
R.drawIcon = function (x, ic, S) {
  var sh = ic[0], c1 = ic[1], c2 = ic[2] || c1, u = S / 16;
  x.save(); x.scale(u, u); x.lineCap = 'round'; x.lineJoin = 'round';
  var line = function (pts, col, w) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.stroke(); };
  var circ = function (cx, cy, r, col) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  var ell = function (cx, cy, rx, ry, col, rot) { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, 7); x.fill(); };
  switch (sh) {
    case 'stick': line([3, 13, 13, 3], '#3a2414', 3.2); line([3, 13, 13, 3], c1, 2); if (c2 !== c1) line([11, 5, 13, 3], c2, 2); break;
    case 'log': ell(8, 9, 6, 3.4, '#3a2414'); x.fillStyle = c1; x.fillRect(3, 6, 10, 6); ell(13, 9, 2, 3, '#d8b080'); break;
    case 'stone': ell(8, 9.5, 5.5, 4.2, '#2a2a2a'); ell(8, 9, 5, 3.8, c1); ell(6.5, 7.5, 2, 1.2, 'rgba(255,255,255,.35)'); if (c2 !== c1) line([5, 10, 11, 8], c2, 1.3); break;
    case 'blade': x.fillStyle = '#2a2a2a'; x.beginPath(); x.moveTo(3, 13); x.lineTo(7, 3); x.lineTo(13, 6); x.closePath(); x.fill(); x.fillStyle = c1; x.beginPath(); x.moveTo(4, 12); x.lineTo(7, 4); x.lineTo(12, 6.5); x.closePath(); x.fill(); line([7, 4, 12, 6.5], c2, 1); break;
    case 'fiber': for (var i = 0; i < 5; i++) line([4 + i * 1.8, 14, 6 + i * 1.2, 3], i % 2 ? c1 : '#a08a3a', 1.2); break;
    case 'reed': line([5, 14, 7, 2], c1, 1.6); line([9, 14, 10, 3], c1, 1.6); line([7, 2, 7, 5], '#7a5232', 2); line([10, 3, 10, 6], '#7a5232', 2); break;
    case 'vine': x.strokeStyle = c1; x.lineWidth = 1.6; x.beginPath(); x.moveTo(2, 12); x.bezierCurveTo(6, 2, 9, 16, 14, 4); x.stroke(); ell(6, 7, 1.8, 1.1, '#6fbf4a', 0.6); ell(11, 10, 1.8, 1.1, '#6fbf4a', -0.6); break;
    case 'bark': x.fillStyle = c1; x.fillRect(4, 3, 8, 10); line([6, 4, 6, 12], '#4a3018', 1); line([9, 4, 10, 12], '#4a3018', 1); break;
    case 'leaf': ell(8, 8, 6, 3.4, c1, -0.7); line([3, 13, 12, 4], '#2f5e2a', 1); break;
    case 'drop': x.fillStyle = c1; x.beginPath(); x.moveTo(8, 2); x.quadraticCurveTo(14, 10, 8, 14); x.quadraticCurveTo(2, 10, 8, 2); x.fill(); ell(6.5, 9, 1.2, 2, c2 === c1 ? 'rgba(255,255,255,.4)' : c2); break;
    case 'lump': ell(8, 9, 6, 4.5, '#2a1a10'); ell(8, 8.6, 5.5, 4, c1); ell(6, 7, 2, 1.2, 'rgba(255,255,255,.25)'); break;
    case 'pile': x.fillStyle = c1; x.beginPath(); x.moveTo(2, 13); x.quadraticCurveTo(8, 1, 14, 13); x.fill(); if (c2 !== c1) { x.fillStyle = c2; x.fillRect(6, 9, 1, 1); x.fillRect(9, 11, 1, 1); } break;
    case 'shell': x.fillStyle = c1; x.beginPath(); x.moveTo(8, 3); x.lineTo(14, 11); x.quadraticCurveTo(8, 15, 2, 11); x.closePath(); x.fill(); for (var j = 0; j < 4; j++) line([8, 4, 4 + j * 2.6, 12.5], c2, 0.7); break;
    case 'feather': x.fillStyle = c1; x.beginPath(); x.moveTo(3, 14); x.quadraticCurveTo(4, 4, 13, 2); x.quadraticCurveTo(11, 10, 3, 14); x.fill(); line([3, 14, 12, 3], '#a0a0b0', 0.7); break;
    case 'bottle': x.fillStyle = '#1a3a5a'; x.fillRect(4, 5, 8, 10); x.fillRect(6, 1, 4, 5); x.fillStyle = c1; x.fillRect(5, 6, 6, 8); x.fillRect(7, 2, 2, 4); x.fillStyle = c2; x.fillRect(6, 7, 1, 5); x.fillStyle = '#b08050'; x.fillRect(6, 1, 4, 1.5); break;
    case 'banana': x.strokeStyle = '#6a5010'; x.lineWidth = 5; x.beginPath(); x.arc(8, 3, 8, 0.5, 2.5); x.stroke(); x.strokeStyle = c1; x.lineWidth = 3.4; x.beginPath(); x.arc(8, 3, 8, 0.55, 2.45); x.stroke(); break;
    case 'melon': x.fillStyle = c1; x.beginPath(); x.arc(8, 5, 7, 0, Math.PI); x.fill(); x.fillStyle = '#e8f0c0'; x.beginPath(); x.arc(8, 5, 5.8, 0, Math.PI); x.fill(); x.fillStyle = c2; x.beginPath(); x.arc(8, 5, 5, 0, Math.PI); x.fill(); [6, 8, 10].forEach(function (p) { circ(p, 7.4, 0.6, '#2a1010'); }); break;
    case 'crystal': [[6, 3, 14], [10, 6, 13], [3.5, 8, 13]].forEach(function (p) { x.fillStyle = c1; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + 2, p[1] + 3); x.lineTo(p[0] + 1.5, p[2]); x.lineTo(p[0] - 1.5, p[2]); x.lineTo(p[0] - 2, p[1] + 3); x.fill(); line([p[0] - 1, p[1] + 3, p[0] - 0.8, p[2] - 1], c2, 0.8); }); break;
    case 'map': x.fillStyle = '#5a3a1a'; x.fillRect(1.5, 2.5, 13, 11); x.fillStyle = c1; x.fillRect(2, 3, 12, 10); ell(6, 7, 2.6, 1.8, c2); ell(11, 10, 1.8, 1.3, c2); line([7, 8.5, 10, 9.5], '#b02a2a', 0.8); break;
    case 'pipes': [3.5, 6, 8.5, 11].forEach(function (p, i) { line([p, 3, p, 13 - i * 1.8], '#3f5a24', 2.8); line([p, 3, p, 13 - i * 1.8], c1, 2); }); line([2.5, 6, 12.5, 6], c2, 1.4); break;
    case 'figurine': circ(5.5, 4.5, 2, c1); circ(10.5, 4.5, 2, c1); x.fillStyle = c1; x.fillRect(3.5, 6, 4, 7); x.fillRect(8.5, 6, 4, 7); x.fillStyle = c2; x.fillRect(4, 7, 1, 5); x.fillRect(9, 7, 1, 5); line([6.5, 9, 9.5, 9], c1, 1.6); break;
    case 'mshell': ell(8, 8.5, 6, 5, '#6a5a4a'); ell(8, 8, 5.6, 4.6, c1); [[5, 6], [8, 5.5], [11, 6]].forEach(function (p) { line([p[0], p[1], p[0], p[1] + 2.5], c2, 1); }); line([5, 11, 11, 11], c2, 1); break;
    case 'star': x.fillStyle = c1; x.beginPath(); for (var sp = 0; sp < 10; sp++) { var sa = sp / 10 * 6.283 - 1.57, sr = sp % 2 ? 2.8 : 6.4; x[sp ? 'lineTo' : 'moveTo'](8 + Math.cos(sa) * sr, 8.5 + Math.sin(sa) * sr); } x.closePath(); x.fill(); circ(8, 8.5, 1.8, c2); break;
    case 'bead': circ(8, 8, 5, '#2a2a3a'); circ(8, 8, 4.4, c1); circ(6.5, 6.5, 1.4, '#fff'); break;
    case 'flower': for (var k2 = 0; k2 < 5; k2++) { var an = k2 / 5 * 6.28; circ(8 + Math.cos(an) * 3.3, 7 + Math.sin(an) * 3.3, 2.3, c1); } circ(8, 7, 1.8, c2); line([8, 10, 8, 15], '#4f8a3a', 1.3); break;
    case 'berry': [[6, 9], [10, 9], [8, 6], [8, 11]].forEach(function (p) { circ(p[0], p[1], 2.6, '#1a1a1a'); circ(p[0], p[1], 2.2, c1); circ(p[0] - 0.8, p[1] - 0.8, 0.6, 'rgba(255,255,255,.6)'); }); line([8, 3, 8, 5], '#3f7a2a', 1.2); break;
    case 'apple': circ(8, 9.5, 5.3, '#2a1010'); circ(8, 9.3, 4.8, c1); ell(6, 7.5, 1.4, 1, 'rgba(255,255,255,.4)'); line([8, 4.5, 9, 2], '#5a3a20', 1.2); ell(10.5, 3.5, 1.8, 0.9, '#5f9e4a', -0.4); break;
    case 'nut': [[6, 9], [10, 10]].forEach(function (p) { ell(p[0], p[1], 3, 3.6, '#2a1a08'); ell(p[0], p[1], 2.6, 3.2, c1); ell(p[0], p[1] - 2.4, 2.8, 1.2, '#5a3a18'); }); break;
    case 'mush': x.fillStyle = '#efe6cf'; x.fillRect(6.5, 8, 3, 6); x.fillStyle = c1; x.beginPath(); x.arc(8, 8.5, 6, Math.PI, 0); x.fill(); if (c2 !== '#e9d8b8') { circ(5.5, 6.5, 0.9, c2); circ(9.5, 5.5, 0.9, c2); circ(11, 7.5, 0.7, c2); } break;
    case 'herb': for (var h = 0; h < 3; h++) { line([5 + h * 3, 14, 5 + h * 3, 6], '#3f7a3a', 1); ell(5 + h * 3, 6 + h % 2 * 2, 2, 1.4, c1); } if (c2 !== c1) ell(8, 4, 4, 1.4, c2); break;
    case 'grain': for (var g = 0; g < 3; g++) { line([5 + g * 3, 15, 6 + g * 3, 5], '#a8a050', 1); for (var gg = 0; gg < 4; gg++) ell(6 + g * 3 + (gg % 2 ? 0.9 : -0.9), 5 + gg * 1.6, 1, 0.7, c1); } break;
    case 'egg': ell(8, 9, 4.4, 5.4, '#4a3a2a'); ell(8, 8.8, 4, 5, c1); ell(6.5, 6.5, 1, 1.5, 'rgba(255,255,255,.6)'); break;
    case 'fish': ell(7, 8, 5, 3, '#1a2a30'); ell(7, 8, 4.6, 2.6, c1); x.fillStyle = c1; x.beginPath(); x.moveTo(11, 8); x.lineTo(15, 5); x.lineTo(15, 11); x.closePath(); x.fill(); circ(4.5, 7.5, 0.7, '#111'); break;
    case 'crab': ell(8, 9, 4.5, 3, c1); line([4, 9, 2, 6], c1, 1.2); line([12, 9, 14, 6], c1, 1.2); circ(2, 5.5, 1.3, c1); circ(14, 5.5, 1.3, c1); line([5, 11, 4, 13], c1, 1); line([11, 11, 12, 13], c1, 1); break;
    case 'meat': ell(8, 8, 5.5, 4, '#2a0a0a'); ell(8, 8, 5, 3.6, c1); ell(9, 8, 2.2, 1.6, 'rgba(255,255,255,.25)'); line([12, 11, 14.5, 13.5], '#efe6cf', 1.6); break;
    case 'hide': x.fillStyle = c1; x.beginPath(); x.moveTo(3, 4); x.lineTo(13, 3); x.lineTo(14, 12); x.lineTo(8, 14); x.lineTo(2, 12); x.closePath(); x.fill(); break;
    case 'bone': line([4, 12, 12, 4], c1, 2.2); circ(3.5, 12, 1.6, c1); circ(4.5, 13, 1.6, c1); circ(12, 3.5, 1.6, c1); circ(13, 4.5, 1.6, c1); break;
    case 'ember': circ(8, 9, 4.5, '#3a1008'); circ(8, 9, 3.6, c1); circ(8, 8.4, 1.8, c2); break;
    case 'relic': x.fillStyle = c1; x.fillRect(4, 2, 8, 12); line([6, 5, 10, 5], c2, 1); line([6, 8, 8, 10], c2, 1); line([9, 8, 10, 11], c2, 1); break;
    case 'pot': x.fillStyle = '#2a1408'; x.beginPath(); x.moveTo(4, 4); x.lineTo(12, 4); x.quadraticCurveTo(15, 12, 11, 14); x.lineTo(5, 14); x.quadraticCurveTo(1, 12, 4, 4); x.fill(); x.fillStyle = c1; x.beginPath(); x.moveTo(4.6, 4.6); x.lineTo(11.4, 4.6); x.quadraticCurveTo(14, 12, 10.6, 13.4); x.lineTo(5.4, 13.4); x.quadraticCurveTo(2, 12, 4.6, 4.6); x.fill(); if (c2 !== c1) ell(8, 4.8, 3.3, 1, c2); break;
    case 'bowl': x.fillStyle = c1; x.beginPath(); x.arc(8, 7, 6, 0, Math.PI); x.fill(); if (c2 !== c1) ell(8, 7.2, 5.6, 1.4, c2); break;
    case 'rope': x.strokeStyle = c1; x.lineWidth = 2; x.beginPath(); x.arc(8, 8, 4.5, 0, 6); x.stroke(); x.beginPath(); x.arc(8, 8, 2, 0, 6); x.stroke(); line([12, 9, 14, 13], c1, 2); break;
    case 'axe': line([4, 14, 11, 4], '#3a2414', 3); line([4, 14, 11, 4], c1, 1.8); x.fillStyle = c2; x.beginPath(); x.moveTo(9, 2); x.lineTo(14, 4); x.lineTo(12, 8); x.closePath(); x.fill(); break;
    case 'spear': line([2, 14, 12, 4], c1, 1.6); x.fillStyle = c2; x.beginPath(); x.moveTo(11, 3); x.lineTo(15, 1); x.lineTo(13, 5); x.closePath(); x.fill(); break;
    case 'drill': line([8, 2, 8, 13], c1, 1.8); line([3, 5, 13, 5], '#7a5230', 1.4); x.strokeStyle = c2; x.lineWidth = 0.8; x.beginPath(); x.moveTo(3, 5); x.quadraticCurveTo(8, 10, 13, 5); x.stroke(); ell(8, 14, 4, 1.4, '#6a4020'); break;
    case 'torch': line([6, 15, 9, 6], c1, 2); circ(9.6, 4.6, 3, c2); circ(9.6, 4, 1.6, '#ffe08a'); break;
    case 'basket': x.fillStyle = c1; x.beginPath(); x.moveTo(2, 6); x.lineTo(14, 6); x.lineTo(12, 14); x.lineTo(4, 14); x.closePath(); x.fill(); for (var b = 7; b < 14; b += 2) line([3, b, 13, b], '#a8803a', 0.7); x.strokeStyle = c1; x.lineWidth = 1.2; x.beginPath(); x.arc(8, 6, 4, Math.PI, 0); x.stroke(); break;
    case 'bread': ell(8, 9, 6, 3.6, '#5a3a18'); ell(8, 8.6, 5.6, 3.2, c1); line([5, 8, 6, 7], '#8a5a20', 0.8); line([9, 8, 10, 7], '#8a5a20', 0.8); break;
    case 'hook': x.strokeStyle = c1; x.lineWidth = 1.8; x.beginPath(); x.moveTo(9, 2); x.lineTo(9, 10); x.arc(6.5, 10, 2.5, 0, Math.PI); x.stroke(); break;
    case 'rod': line([2, 14, 13, 2], c1, 1.6); x.strokeStyle = c2; x.lineWidth = 0.7; x.beginPath(); x.moveTo(13, 2); x.lineTo(13, 12); x.stroke(); break;
    case 'cloak': x.fillStyle = c1; x.beginPath(); x.moveTo(5, 2); x.lineTo(11, 2); x.lineTo(14, 14); x.lineTo(2, 14); x.closePath(); x.fill(); line([5, 3, 11, 3], c2, 1.4); break;
    case 'sandal': ell(5.5, 9, 2.4, 5, c1); ell(10.5, 9, 2.4, 5, c1); line([4, 7, 7, 7], '#c9a66b', 0.8); line([9, 7, 12, 7], '#c9a66b', 0.8); break;
    case 'brick': x.fillStyle = '#4a2010'; x.fillRect(2, 5, 12, 7); x.fillStyle = c1; x.fillRect(2.5, 5.5, 11, 6); line([3, 7, 13, 7], 'rgba(255,255,255,.2)', 0.8); break;
    case 'ingot': x.fillStyle = '#5a2a10'; x.beginPath(); x.moveTo(3, 11); x.lineTo(5, 6); x.lineTo(13, 6); x.lineTo(14, 11); x.closePath(); x.fill(); x.fillStyle = c1; x.beginPath(); x.moveTo(3.8, 10.4); x.lineTo(5.4, 6.6); x.lineTo(12.6, 6.6); x.lineTo(13.4, 10.4); x.closePath(); x.fill(); line([6, 7.4, 12, 7.4], c2, 0.8); break;
    case 'lantern': x.fillStyle = '#5a3a20'; x.fillRect(5, 2, 6, 2); x.fillRect(5, 13, 6, 2); circ(8, 8.5, 4, c1); circ(8, 8.5, 2.4, c2); break;
    case 'paddle': line([3, 14, 10, 6], c1, 1.6); ell(11.5, 4.5, 2.4, 3.6, c1, 0.8); break;
    case 'flute': line([3, 13, 13, 3], '#4a5a2a', 3); line([3, 13, 13, 3], c1, 2.2); [5, 7, 9].forEach(function (p) { circ(p, 16 - p, 0.6, '#2a2a10'); }); break;
    case 'drum': x.fillStyle = c1; x.fillRect(3, 6, 10, 8); ell(8, 6, 5, 2, c2); line([3, 8, 13, 12], '#c9a66b', 0.7); line([13, 8, 3, 12], '#c9a66b', 0.7); break;
    case 'bell': x.fillStyle = c1; x.beginPath(); x.moveTo(8, 2); x.quadraticCurveTo(13, 4, 13, 12); x.lineTo(3, 12); x.quadraticCurveTo(3, 4, 8, 2); x.fill(); circ(8, 13.4, 1.4, '#8a4a1e'); break;
    case 'mirror': circ(8, 7, 5, c1); circ(8, 7, 4, c2); line([8, 12, 8, 15], c1, 2); ell(6.5, 5.5, 1, 1.6, '#fff'); break;
    case 'crown': for (var cr = 0; cr < 6; cr++) { var a2 = cr / 6 * 6.28; circ(8 + Math.cos(a2) * 5, 8 + Math.sin(a2) * 3, 1.8, cr % 2 ? c1 : '#ffd45c'); } x.strokeStyle = c2; x.lineWidth = 1; x.beginPath(); x.ellipse(8, 8, 5, 3, 0, 0, 7); x.stroke(); break;
    case 'necklace': x.strokeStyle = c1; x.lineWidth = 0.9; x.beginPath(); x.arc(8, 5, 6, 0.3, Math.PI - 0.3); x.stroke(); [[4, 9], [8, 11], [12, 9]].forEach(function (p) { circ(p[0], p[1], 1.7, c2); }); break;
    case 'carving': x.fillStyle = c1; x.beginPath(); x.moveTo(6, 14); x.lineTo(5, 7); x.quadraticCurveTo(8, 1, 11, 7); x.lineTo(10, 14); x.closePath(); x.fill(); circ(7, 6.5, 0.8, '#5a3a20'); circ(9.4, 6.5, 0.8, '#5a3a20'); line([7, 9, 9.4, 9], '#5a3a20', 0.7); break;
    case 'dishb': ell(8, 10, 6.5, 3, '#8a5a33'); ell(8, 9, 5, 2.2, c1); circ(6, 8, 1.4, c2); circ(10, 8.4, 1.2, '#e8c45a'); break;
    default: circ(8, 8, 5, c1);
  }
  x.restore();
};

// ---- people
R.drawPerson = function (c, a, wx, wy, tms) {
  var L = a.look, col = function (h) { return a.down ? R.greyed(h) : h; };
  var lk = a.act && a.act.k === 'lact' ? a.act.lk : null, dancing = lk === 'dance';
  if (lk === 'swim') { // only a head above the water, and rings going out
    var wob = Math.sin(tms / 350); c.save(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.7; var rp = (tms / 900) % 1; c.beginPath(); c.ellipse(wx, wy - 3, 4 + rp * 5, 1.6 + rp * 2, 0, 0, 7); c.stroke();
    c.beginPath(); c.rect(wx - 12, wy - 24, 24, 21); c.clip(); R.drawPerson(c, Object.assign({}, a, { act: null, walk: 0 }), wx, wy + 7 + wob, tms); c.restore(); return;
  }
  var walking = !a.asleep && !a.down && a.act && (a.act.k === 'move' || a.act.k === 'hunt') && a.path && a.path.length;
  var phase = walking ? a.walk || 0 : 0;
  var stride = dancing ? Math.round(2 * Math.sin(tms / 170)) : walking ? Math.round(2 * Math.cos(phase)) : 0;
  var swingFoot = walking ? Math.sin(phase) : 0;
  var bob = dancing ? (Math.sin(tms / 85) > 0 ? -1 : 0) : walking && Math.abs(swingFoot) < 0.35 ? -1 : 0;
  c.save();
  c.translate(Math.round(wx), Math.round(wy) + (lk === 'dance' ? -Math.abs(Math.round(Math.sin(tms / 130) * 2.4)) : 0));
  // shadow
  c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(0, 0, 4.5, 1.6, 0, 0, 7); c.fill();
  var lying = a.asleep || a.down || lk === 'stars', sit = lk === 'sit' || lk === 'pet' || lk === 'feed';
  if (lying) {
    c.rotate(-Math.PI / 2 * (a.dir || 1)); c.translate(-2, -1);
  }
  if (sit) { c.beginPath(); c.rect(-10, -26, 20, 24); c.clip(); c.translate(0, 2); }
  if (lk === 'dance' ? Math.sin(tms / 420) < 0 : a.dir < 0) c.scale(-1, 1);
  var hgt = Math.round(L.h * 14);
  var y0 = -hgt + bob;
  var fem = L.fem, cloak = a.worn && a.worn.some(function (w) { return w.id === 'cloak'; });
  var work = !a.asleep && !a.down && a.act && (['craft', 'gather', 'try', 'till', 'repair'].indexOf(a.act.k) >= 0 || ['raise', 'snowman', 'sandcastle', 'dance', 'skim'].indexOf(a.act.lk) >= 0);
  var reach = work ? Math.round(1.5 + Math.sin(tms / 110)) : 0;
  var backHand = -4 - Math.round(stride / 2);
  var frontHand = 3 + stride + reach;
  var shade = function (h, k) { return '#' + R.hex(h).map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v * k))).toString(16)).slice(-2); }).join(''); };
  var skin = col(L.skin), skinD = col(shade(L.skin, 0.82)), hc = col(L.hair), hcD = col(shade(L.hair, 0.72)), hcL = col(shade(L.hair, 1.22));
  var sh0 = L.shirt, d0 = R.hex(sh0), d1 = R.hex(L.skin);
  if (Math.abs(d0[0] - d1[0]) + Math.abs(d0[1] - d1[1]) + Math.abs(d0[2] - d1[2]) < 90) sh0 = shade(sh0, 0.7); // a shirt the colour of skin read as no shirt
  var shirt = col(sh0), shirtD = col(shade(sh0, 0.78)), shirtL = col(shade(sh0, 1.18));
  var sandals = a.worn && K.wearing(a, 'sandals');
  var shape = function (P, o) {
    function leg(hip, foot, lift, far) {
      if (fem && o) return;
      var legColor = o || (fem ? (far ? skinD : skin) : col(far ? '#392d29' : '#4a3a32'));
      var footColor = o || (sandals ? col('#88603f') : fem ? skinD : col('#2e241f'));
      var knee = Math.round((hip + foot) / 2);
      var sole = -1 - lift;
      P(hip, -5, 1, 3, legColor);
      P(Math.min(hip, knee), -3, Math.abs(hip - knee) + 1, 1, legColor);
      P(knee, -3, 1, sole + 4, legColor);
      P(Math.min(knee, foot), sole, Math.abs(knee - foot) + 2, 1, footColor);
    }
    function arm(shoulder, hand, lift, color) {
      var elbow = Math.round((shoulder + hand) / 2);
      var hy = y0 + 10 - lift;
      P(shoulder, y0 + 7, 1, 2, color);
      P(Math.min(shoulder, elbow), y0 + 8, Math.abs(shoulder - elbow) + 1, 1, color);
      P(elbow, Math.min(hy, y0 + 9), 1, Math.abs(hy - (y0 + 9)) + 1, color);
      P(Math.min(elbow, hand), hy, Math.abs(elbow - hand) + 1, 1, o || skinD);
    }
    leg(-2, -2 + stride, Math.max(0, Math.round(2 * swingFoot)), true);
    leg(1, 1 - stride, Math.max(0, Math.round(-2 * swingFoot)), false);
    arm(-4, backHand, 0, o || skinD);
    P(-3, y0 + 6, 6, hgt - 9 - bob, o || shirt);
    if (fem) P(-4, -5, 8, 2, o || shirt);
    if (cloak) { P(-4, y0 + 6, 2, hgt - 8, o || col('#8a5a33')); P(2, y0 + 6, 2, hgt - 8, o || col('#8a5a33')); }
    arm(3, frontHand, work ? 2 : walking ? Math.abs(stride) : 0, o || skin);
    // head and hair
    P(-3, y0, 6, 6, o || skin);
    P(-3, y0 - 1, 6, 2, o || hc); P(-3, y0, 1, 3, o || hc);
    if (L.style === 1) { P(-4, y0 - 1, 1, 9, o || hc); P(-3, y0 + 3, 1, 6, o || hc); P(3, y0 - 1, 1, 5, o || hc); P(-2, y0 - 2, 4, 1, o || hc); }
    if (L.style === 2) P(-2, y0 - 3, 3, 2, o || hc);
    if (L.style === 3) { P(-4, y0 - 1, 1, 4, o || hc); P(3, y0 - 1, 1, 2, o || hc); P(1, y0 - 2, 2, 1, o || hc); }
    if (fem) P(2, y0 - 2, 2, 2, o || col('#ff8fb0'));
  };
  var ol = a.down ? '#3a3a3a' : '#2e2622';
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { shape(function (x, y, w, h, cc) { R.p(c, x + d[0], y + d[1], w, h, cc); }, ol); });
  shape(function (x, y, w, h, cc) { R.p(c, x, y, w, h, cc); });
  // clothes: light from the front, shade below
  R.p(c, -3, y0 + 6, 1, hgt - 9, shirtD); R.p(c, 2, y0 + 6, 1, hgt - 10, shirtL);
  if (fem) {
    R.p(c, -4, -5, 1, 2, shirtD); R.p(c, -3, -4, 7, 1, shirtD);
    R.p(c, -3, y0 + 8, 6, 1, 'rgba(255,240,220,0.4)'); // a pale sash at the waist
    R.p(c, -1, y0 + 6, 2, 1, skin); // neckline
  } else {
    R.p(c, -3, -5, 6, 1, col('#5a4a3a')); R.p(c, 0, -5, 1, 1, col('#c9a35a')); // belt and buckle
    R.p(c, 0, y0 + 6, 1, 1, skin); // open collar
  }
  // face shading and hair light
  R.p(c, -1, y0 - 1, 3, 1, hcL); R.p(c, -3, y0 + 1, 1, 2, hcD);
  if (L.style === 1) { R.p(c, -4, y0 + 4, 1, 4, hcD); R.p(c, -3, y0 + 7, 1, 2, hcD); }
  if (fem) R.p(c, 3, y0 - 2, 1, 1, col('#ffc2d4'));
  // face
  if (a.asleep || a.down) { R.p(c, 0, y0 + 3, 2, 1, '#3a2a2a'); R.p(c, 2, y0 + 4, 1, 1, 'rgba(240,120,120,0.35)'); }
  else {
    R.p(c, 1, y0 + 2, 1, 2, '#2a1a1a'); R.p(c, 1, y0 + 2, 1, 1, '#4a3a4a');
    if (fem) R.p(c, 2, y0 + 1, 1, 1, '#2a1a1a');
    R.p(c, 2, y0 + 3, 1, 1, fem ? 'rgba(240,110,120,0.55)' : 'rgba(220,110,100,0.3)'); // cheeks
    var te = K.topEmotion(a), mood = K.mood(a);
    if (te === 'wonder' || te === 'fear') R.p(c, 1, y0 + 4, 1, 1, '#7a3a3a');
    else if (mood > 0.25 || te === 'joy' || te === 'love') { R.p(c, 0, y0 + 4, 2, 1, '#8a3a3a'); }
    else if (mood < -0.25 || te === 'sad') { R.p(c, 0, y0 + 5, 2, 1, '#5a3a3a'); }
    else R.p(c, 1, y0 + 4, 1, 1, '#7a4a4a');
    if (te === 'love' || (a.em.love > 0.3)) R.p(c, 2, y0 + 4, 1, 1, '#f08080');
  }
  // things worn on the head
  if (a.worn && a.worn.some(function (w) { return w.id === 'crown'; })) { R.p(c, -3, y0 - 2, 1, 1, '#e8607e'); R.p(c, -1, y0 - 2, 1, 1, '#ffd45c'); R.p(c, 1, y0 - 2, 1, 1, '#e8607e'); R.p(c, 3, y0 - 2, 1, 1, '#ffd45c'); }
  if (a.worn && a.worn.some(function (w) { return w.id === 'necklace'; })) { R.p(c, -2, y0 + 6, 4, 1, '#f3d9cb'); }
  c.restore();
};
R.greyed = function (h) { var c = R.hex(h); var g = (c[0] + c[1] + c[2]) / 3; return 'rgb(' + Math.round(K.lerp(c[0], g, 0.6)) + ',' + Math.round(K.lerp(c[1], g, 0.6)) + ',' + Math.round(K.lerp(c[2], g, 0.6)) + ')'; };
R.drawEmote = function (c, k, x, y) {
  c.save(); c.translate(Math.round(x), Math.round(y));
  c.fillStyle = '#fff'; c.fillRect(-4, -9, 9, 8); c.fillRect(-3, -10, 7, 10); c.fillRect(0, -1, 2, 2);
  var ink = '#2a2a3a';
  switch (k) {
    case '!': R.p(c, 0, -8, 1, 4, '#d43a2a'); R.p(c, 0, -3, 1, 1, '#d43a2a'); break;
    case '?': R.p(c, -1, -8, 3, 1, ink); R.p(c, 1, -7, 1, 2, ink); R.p(c, 0, -5, 1, 1, ink); R.p(c, 0, -3, 1, 1, ink); break;
    case 'z': R.p(c, -2, -8, 4, 1, '#5a6ad0'); R.p(c, 1, -7, 1, 1, '#5a6ad0'); R.p(c, 0, -6, 1, 1, '#5a6ad0'); R.p(c, -1, -5, 1, 1, '#5a6ad0'); R.p(c, -2, -4, 4, 1, '#5a6ad0'); break;
    case 'note': R.p(c, 1, -8, 1, 5, ink); R.p(c, -1, -4, 2, 2, ink); R.p(c, 2, -8, 2, 1, ink); break;
    case 'spark': R.p(c, 0, -9, 1, 7, '#e8a020'); R.p(c, -3, -6, 7, 1, '#e8a020'); R.p(c, -1, -7, 3, 3, '#ffd25c'); break;
    case 'sick': R.p(c, -2, -8, 5, 5, '#8ac04a'); R.p(c, -1, -7, 1, 1, ink); R.p(c, 1, -7, 1, 1, ink); break;
    case 'heart': R.p(c, -2, -8, 2, 2, '#e04a6a'); R.p(c, 1, -8, 2, 2, '#e04a6a'); R.p(c, -2, -6, 5, 1, '#e04a6a'); R.p(c, -1, -5, 3, 1, '#e04a6a'); R.p(c, 0, -4, 1, 1, '#e04a6a'); break;
    case 'cross': R.p(c, -3, -7, 3, 1, '#d43a2a'); R.p(c, 0, -8, 1, 1, '#d43a2a'); R.p(c, 1, -6, 3, 1, '#d43a2a'); R.p(c, -2, -5, 1, 2, '#d43a2a'); R.p(c, 1, -4, 1, 2, '#d43a2a'); break;
    case 'up': R.p(c, 0, -8, 1, 5, '#5a8ad0'); R.p(c, -1, -7, 3, 1, '#5a8ad0'); R.p(c, -2, -6, 1, 1, '#5a8ad0'); R.p(c, 2, -6, 1, 1, '#5a8ad0'); break;
  }
  c.restore();
};

// ---- the frame
R.resize = function (cv) {
  var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  var w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  R.dpr = dpr; R.vw = w; R.vh = h;
};
R.toWorld = function (sx, sy) { var z = R.cam.z; return { x: (sx - R.vw / 2) / z / R.TS + R.cam.x, y: (sy - R.vh / 2) / z / R.TS + R.cam.y }; };
R.toScreen = function (wx, wy) { var z = R.cam.z; wx = R.wx(wx); return { x: (wx - R.cam.x) * R.TS * z + R.vw / 2, y: (wy - R.cam.y) * R.TS * z + R.vh / 2 }; };

R.draw = function (W, cv, alpha) {
  R.resize(cv);
  var c = cv.getContext('2d'), dpr = R.dpr, z = R.cam.z, TS = R.TS, tms = Date.now() - R.t0;
  if (R.follow != null) {
    // keep them in the middle of the part of the screen that isn't covered by panels
    var fa = W.agents[R.follow], V = R.view || { l: 0, t: 0, r: R.vw, b: R.vh };
    var ox = ((V.l + V.r) / 2 - R.vw / 2) / (TS * z), oy = ((V.t + V.b) / 2 - R.vh / 2) / (TS * z);
    var fdx = R.wx(fa.x) + 0.5 - ox - R.cam.x, far = Math.abs(fdx) + Math.abs(fa.y - oy - R.cam.y) > 40; R.cam.x += far ? fdx : fdx * 0.08; if (far) R.cam.y = fa.y - 0.2 - oy; R.cam.y += (fa.y - 0.2 - oy - R.cam.y) * 0.08;
  }
  R.cam.x = (R.cam.x % W.w + W.w) % W.w; R.cam.y = K.clamp(R.cam.y, 2, W.h - 2);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#a9bfce'; c.fillRect(0, 0, cv.width, cv.height);
  var S = z * dpr;
  c.setTransform(S, 0, 0, S, (R.vw / 2 - R.cam.x * TS * z) * dpr, (R.vh / 2 - R.cam.y * TS * z) * dpr);
  c.imageSmoothingEnabled = false;
  var tl = R.toWorld(0, 0), br = R.toWorld(R.vw, R.vh);
  var x0 = Math.floor(tl.x) - 2, y0 = Math.max(0, Math.floor(tl.y) - 1), x1 = Math.ceil(br.x) + 2, y1 = Math.min(W.h - 1, Math.ceil(br.y) + 2), WX = function (x) { return ((x % W.w) + W.w) % W.w; };
  var s = K.seasonAt(W, R.cam.y), sAt = function (x, y) { return K.seasonAt(W, y + (K.hash2(x, y) - 0.5) * 5); }, cx0 = R.cam.x, cy0 = R.cam.y, per = function (v, m, p) { return m - p / 2 + (((v - m + p / 2) % p) + p) % p; };
  R.drawGround(W, c, x0, y0, x1, y1);
  // water shimmer
  c.fillStyle = 'rgba(255,255,255,0.16)';
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
    var tt = W.ter[ty * W.w + WX(tx)];
    if (tt === 20) { c.fillStyle = 'rgba(255,190,70,' + (0.12 + 0.12 * Math.sin(tms / 700 + K.hash2(tx, ty) * 6)) + ')'; c.fillRect(tx * TS, ty * TS, TS, TS); c.fillStyle = 'rgba(255,255,255,0.16)'; }
    if (tt === 0 || tt === 1 || tt === 8 || tt === 13) {
      if (s === 3 && tt === 8) continue;
      var ph = (tms / (tt === 13 ? 500 : 1400) + K.hash2(tx, ty) * 6.28);
      var ox = Math.floor((Math.sin(ph) * 0.5 + 0.5) * 10), oy = Math.floor(K.hash2(ty, tx) * 12) + 2;
      c.fillRect(tx * TS + ox, ty * TS + oy, tt === 13 ? 3 : 4, 1);
      if (tt === 1 && K.nearLand(W, WX(tx), ty, 1) && Math.sin(ph * 1.3) > 0.6) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(tx * TS + (ox + 5) % 14, ty * TS + (oy + 6) % 14, 2, 1); c.fillStyle = 'rgba(255,255,255,0.16)'; }
    }
  }
  if (K.Show) K.Show.under(W, c, tms, { x0: x0, y0: y0, x1: x1, y1: y1 });
  // collect drawables, sorted by depth
  var list = [];
  for (ty = y0; ty <= y1; ty++) for (tx = x0; tx <= x1; tx++) {
    var i = ty * W.w + WX(tx), o = W.obj[i];
    if (o) { // nothing in nature stands in rows: each thing sits a little off its square, and half of them face the other way
      var jx = 0, jy = 0, fl = false; if (!/^lm_|^ruin/.test(o.k)) { var h1 = K.hash2(WX(tx) * 3 + 1, ty * 5 + 2), h2 = K.hash2(WX(tx) * 7 + 5, ty * 3 + 8); jx = Math.round((h1 - 0.5) * 8); jy = Math.round((h2 - 0.5) * 6); fl = h1 * 7 % 1 > 0.5; }
      list.push({ y: ty + 0.9 + jy / 16, k: 'o', o: o, x: tx, ty: ty, jx: jx, jy: jy, fl: fl });
    }
    var g = W.gi[i]; if (g) list.push({ y: ty + 0.5, k: 'g', g: g, x: tx, ty: ty });
  }
  W.structs.forEach(function (st) { var sx = R.wx(st.sx != null ? st.sx : st.x), sy = st.sy != null ? st.sy : st.y; if (sx >= x0 - 1 && sx <= x1 + 1 && sy >= y0 - 1 && sy <= y1 + 1) list.push({ y: sy + (st.type === 'work' && st.w === 'ring' ? -0.6 : st.type === 'bed' || st.type === 'snare' ? 0.3 : 0.85), k: 's', s: st, x: sx, ty: sy + (st.type === 'work' && st.w === 'ring' ? 1 : 0) }); });
  W.animals.forEach(function (an) { an.vx = R.wx(an.x); if (an.vx >= x0 && an.vx <= x1 && an.y >= y0 && an.y <= y1) list.push({ y: an.y + (an.k === 'fish' ? -1 : 0.8), k: 'a', a: an }); });
  W.agents.forEach(function (a) { list.push({ y: a.y + 0.95, k: 'p', p: a }); });
  if (K.Show) W.agents.forEach(function (a) { var b = K.Show.rising(a); if (b && b.sp) list.push({ y: b.y + 0.84, k: 'b', b: b, x: R.wx(b.x) }); });
  list.sort(function (p, q) { return p.y - q.y; });
  // shadows first, so they lie on the ground and never on top of anything
  var sunN = K.sunOf(W.t), shA = 0.3 * sunN * (W.weather.k === 'clear' ? 1 : W.weather.k === 'cloudy' ? 0.45 : 0.25), lean = K.clamp((K.hourOf(W.t) - 12.5) / 6, -1, 1), snowAt = function (x, y) { return W.ter[y * W.w + WX(x)] !== 2 && sAt(WX(x), y) === 3; };
  var cast = function (sp, bx, by, w) { c.save(); c.translate(bx, by); c.transform(1, 0, -lean * 1.1, 0.42 + Math.abs(lean) * 0.12, 0, 0); c.drawImage(R.shadowOf(sp), -w / 2, -sp.height); c.restore(); };
  if (shA > 0.02) {
    c.globalAlpha = shA;
    list.forEach(function (d) {
      var sp, x, y;
      if (d.k === 'o') { sp = R.objSprite(d.o, sAt(WX(d.x), d.ty), WX(d.x), d.ty); if (!sp || (z < 1.7 && sp.height < 20) || /^(shells|seaweed|flowers|vines|tallgrass|reeds|grain|herb_mint|herb_yarrow|nest|driftwood|stump|salt_crust|oysters|lm_star|lm_spring)$/.test(d.o.k)) return; x = d.x * TS + 8 + d.jx; y = (d.ty + 1) * TS + d.jy - 1; }
      else if (d.k === 's') { if (/^(bed|raft|snare|fire|decor)$/.test(d.s.type) || d.s.type === 'work' && d.s.w === 'ring') return; sp = R.structSprite(d.s); if (!sp) return; x = d.x * TS + 8; y = (d.ty + 1) * TS - 1; }
      else return;
      cast(sp, x, y, sp.width);
    });
    c.fillStyle = '#0c1826'; W.agents.forEach(function (a) { if (a.asleep || a.down || a.act && a.act.lk === 'swim') return; c.save(); c.translate(R.wx(a.x) * TS + 8, a.y * TS + 15); c.transform(1, 0, -lean * 1.1, 0.5, 0, 0); c.beginPath(); c.ellipse(0, -8, 3.6, 9, 0, 0, 7); c.fill(); c.restore(); });
    c.globalAlpha = 1;
  }
  list.forEach(function (d) {
    if (d.k === 'o') {
      var os = sAt(WX(d.x), d.ty), sp = R.objSprite(d.o, os, WX(d.x), d.ty); if (!sp) return;
      if (os === 3 && (R.CAPS[d.o.k] || R.FROST[d.o.k]) && snowAt(d.x, d.ty)) sp = R.snowy(sp, R.FROST[d.o.k]);
      var px = d.x * TS + (TS - sp.width) / 2 + d.jx, py = (d.ty + 1) * TS - sp.height + d.jy;
      if (d.o.k.indexOf('tree') === 0 || d.o.k === 'burning') { var sw = Math.sin(tms / 900 + d.x) * (W.weather.k === 'storm' ? 1 : 0.3); c.save(); c.translate(px + sp.width / 2, py + sp.height); c.transform(d.fl ? -1 : 1, 0, sw * 0.04, 1, 0, 0); c.drawImage(sp, -sp.width / 2, -sp.height); c.restore(); }
      else if (d.fl) { c.save(); c.translate(px + sp.width, py); c.scale(-1, 1); c.drawImage(sp, 0, 0); c.restore(); }
      else c.drawImage(sp, px, py);
      // fruit and berries show how much is there
      if (d.o.k.indexOf('bush_') === 0 && d.o.f >= 1 && os !== 3) {
        var bc = { bush_red: '#e0303b', bush_blue: '#4a63db', bush_gold: '#f0c030' }[d.o.k];
        for (var b = 0; b < Math.min(6, Math.floor(d.o.f)); b++) { var bp = [[5, 8], [10, 10], [7, 12], [9, 7], [4, 11], [11, 13]][b]; c.fillStyle = bc; c.fillRect(px + bp[0], py + bp[1], 2, 2); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(px + bp[0], py + bp[1], 1, 1); }
      }
      if (d.o.k === 'tree_fruit' && d.o.f >= 1 && s !== 3) { for (var f = 0; f < Math.min(5, Math.floor(d.o.f)); f++) { var ax2 = px + 5 + (f * 5) % 12, ay2 = py + 6 + (f * 5) % 11; c.fillStyle = '#b52a2c'; c.fillRect(ax2, ay2, 2, 3); c.fillStyle = '#f0564a'; c.fillRect(ax2, ay2, 2, 2); } }
      if (d.o.k === 'tree_oak' && d.o.f >= 1 && s === 2) { for (var f2 = 0; f2 < Math.min(4, Math.floor(d.o.f)); f2++) { c.fillStyle = '#7a4f22'; c.fillRect(px + 6 + (f2 * 4) % 11, py + 8 + (f2 * 3) % 9, 1, 2); } }
      if (d.o.k === 'beehive') { for (var bb = 0; bb < 3; bb++) { var ang = tms / 300 + bb * 2; c.fillStyle = '#2a2a10'; c.fillRect(px + 8 + Math.cos(ang) * 6, py + 8 + Math.sin(ang * 1.3) * 4, 1, 1); } }
      if (d.o.k === 'burning') R.flames(c, d.x * TS + 8 + d.jx, d.ty * TS + 6 + d.jy, 1.4, tms);
      if (d.o.k === 'tree_star') { for (var sf = 0; sf < Math.min(5, Math.floor(d.o.f)) + 2; sf++) { c.fillStyle = 'rgba(255,240,170,' + (0.5 + Math.sin(tms / 400 + sf * 2) * 0.4) + ')'; c.fillRect(px + 3 + (sf * 5) % 11, py + 3 + (sf * 7) % 10, sf < d.o.f ? 2 : 1, sf < d.o.f ? 2 : 1); } }
      if (d.o.k === 'glowcap') { c.fillStyle = 'rgba(80,240,210,' + (0.15 + Math.sin(tms / 600) * 0.08) + ')'; c.beginPath(); c.arc(d.x * TS + 8 + d.jx, d.ty * TS + 11 + d.jy, 6, 0, 7); c.fill(); }
    } else if (d.k === 'g') {
      d.g.slice(0, 4).forEach(function (it, j) {
        var ic = R.icon(it.id, 16);
        c.drawImage(ic, d.x * TS + 1 + (j % 2) * 6, d.ty * TS + 2 + Math.floor(j / 2) * 6, 10, 10);
        if (it.sky) { c.fillStyle = 'rgba(255,240,180,' + (0.4 + Math.sin(tms / 200) * 0.3) + ')'; c.fillRect(d.x * TS + 5 + (j % 2) * 6, d.ty * TS + (tms / 100 % 8), 1, 1); }
      });
    } else if (d.k === 's') {
      var st = d.s, sp2 = R.structSprite(st); if (!sp2) return;
      if (R.ROOFS[st.type] && snowAt(Math.round(d.x), Math.round(d.ty))) sp2 = R.snowy(sp2);
      var sx2 = d.x * TS + (TS - sp2.width) / 2, sy2 = (d.ty + 1) * TS - sp2.height;
      var rig = st.sx != null && W.agents.find(function (q) { return q.act && q.act.k === 'sail' && q.act.raft === st.id && q.act.sail; });
      if (rig) { var bl = Math.sin(tms / 500) * 1.2; R.p(c, d.x * TS + 7, d.ty * TS - 16, 1, 24, '#6b4426'); c.fillStyle = '#8fbf6a'; c.beginPath(); c.moveTo(d.x * TS + 8, d.ty * TS - 15); c.quadraticCurveTo(d.x * TS + 8 + (10 + bl) * (rig.dir || 1), d.ty * TS - 6, d.x * TS + 8, d.ty * TS + 3); c.fill(); c.strokeStyle = '#4f7a3a'; c.lineWidth = 0.6; c.stroke(); }
      if (st.sx != null) { sy2 += Math.sin(tms / 300) * 0.8; }
      c.drawImage(sp2, sx2, sy2);
      if (st.roofHealth <= 0.68) {
        var hut = st.type === 'hut';
        R.p(c, sx2 + (hut ? 9 : 6), sy2 + (hut ? 8 : 9), 4, 2, '#7a5a34');
        if (st.roofHealth < 0.45) { R.p(c, sx2 + (hut ? 10 : 6), sy2 + (hut ? 8 : 10), 2, 2, '#2c2018'); R.p(c, sx2 + (hut ? 20 : 13), sy2 + (hut ? 10 : 11), 3, 2, '#2c2018'); }
      }
      if ((st.type === 'fire' || st.type === 'kiln') && st.fuel > 0) R.flames(c, d.x * TS + 8, d.ty * TS + (st.type === 'kiln' ? 12 : 10), st.type === 'kiln' ? 0.6 : 0.5 + st.fuel * 0.8, tms);
      if (st.type === 'work' && st.lit) R.flames(c, d.x * TS + 8, d.ty * TS - 28, 1.5, tms);
      if (st.type === 'fire' && !(st.fuel > 0)) { c.fillStyle = 'rgba(80,80,80,0.5)'; c.fillRect(d.x * TS + 6, d.ty * TS + 9, 4, 2); }
      if (st.type === 'decor' && st.item) c.drawImage(R.icon(st.item.id, 16), d.x * TS + 3, d.ty * TS + 1, 10, 10);
      if (st.inv && st.type === 'shrine' && st.inv.length) c.drawImage(R.icon(st.inv[st.inv.length - 1].id, 16), d.x * TS + 9, d.ty * TS + 8, 7, 7);
      if (st.type === 'chime' && W.weather.k !== 'clear') { var sway = Math.sin(tms / 200) * 1.5; c.fillStyle = '#f3d9cb'; c.fillRect(d.x * TS + 4 + sway, d.ty * TS + 7, 1, 1); }
    } else if (d.k === 'b') { K.Show.drawRising(c, d);
    } else if (d.k === 'a') {
      var an = d.a, ax = an.vx * TS + 8, ay = an.y * TS + 12;
      if (an.k === 'rabbit') { var hop = Math.abs(Math.sin(tms / 120 + an.id)) * (K.dist(an.x, an.y, an.tx, an.ty) > 0.1 ? 2 : 0); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(ax - 3, ay, 6, 1); R.p(c, ax - 3, ay - 4 - hop, 5, 3, s === 3 ? '#f0f0f0' : '#b09070'); R.p(c, ax + 1, ay - 6 - hop, 2, 2, s === 3 ? '#f0f0f0' : '#b09070'); R.p(c, ax + 1, ay - 8 - hop, 1, 2, '#d8b8a0'); R.p(c, ax - 3, ay - 4 - hop, 1, 1, '#fff'); if (an.tame != null) { R.p(c, ax + 1, ay - 4 - hop, 2, 1, an.tame ? '#ff8fb0' : '#5fb5e0'); if (z >= 2.6 && W.agents[an.tame] && K.dist(an.x, an.y, W.agents[an.tame].x, W.agents[an.tame].y) > 1.2) { c.font = '4px "Pixelify Sans", monospace'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,248,230,.8)'; c.fillText(an.nm, ax, ay + 5); c.textAlign = 'left'; } } }
      else if (an.k === 'fish') { var fs = Math.sin(tms / 400 + an.id) > 0; c.fillStyle = 'rgba(20,40,60,0.35)'; c.fillRect(ax - 3, ay - 6, 5, 2); c.fillRect(ax + (fs ? 2 : -4), ay - 6, 2, 1); }
      else if (R.BEAST[an.k]) R.BEAST[an.k](c, ax, ay, an, tms, K.dist(an.x, an.y, an.tx, an.ty) > 0.1);
      else if (an.k === 'crab') { R.p(c, ax - 2, ay - 2, 4, 2, '#d4553a'); R.p(c, ax - 3, ay - 3, 1, 1, '#d4553a'); R.p(c, ax + 2, ay - 3, 1, 1, '#d4553a'); }
    } else if (d.k === 'p') {
      var a = d.p;
      if (R.sel === a.idn) { c.strokeStyle = 'rgba(255,240,200,0.9)'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(R.wx(a.x) * TS + 8, a.y * TS + 15, 6, 2.4, 0, 0, 7); c.stroke(); }
      R.drawPerson(c, a, R.wx(a.x) * TS + 8, a.y * TS + 15, tms);
    }
  });
  if (K.Show) K.Show.over(W, c, tms, { x0: x0, y0: y0, x1: x1, y1: y1 });
  // flying birds by day
  if (K.sunOf(W.t) > 0.5 && W.weather.k !== 'storm') {
    for (var bi = 0; bi < 3; bi++) {
      var bt = (tms / 1000 * 0.6 + bi * 13.7) % 60, bx2 = per(bt, cx0, 60) * TS, by2 = per(8 + bi * 9 + Math.sin(bt) * 2, cy0, 44) * TS;
      var flap = Math.floor(tms / 150 + bi) % 2;
      c.fillStyle = 'rgba(30,30,40,0.7)'; c.fillRect(bx2, by2, 1, 1); c.fillRect(bx2 - 2, by2 - flap, 2, 1); c.fillRect(bx2 + 1, by2 - flap, 2, 1);
    }
  }
  // the season in the air: petals, seeds, falling leaves
  if ((s === 0 || s === 2) && K.sunOf(W.t) > 0.3 && W.weather.k !== 'storm') for (var lf = 0; lf < 14; lf++) {
    var lx = per(K.hash2(lf, 21) * 44 + tms / 2600 * (0.5 + K.hash2(lf, 22)), cx0, 44), ly = per(K.hash2(lf, 23) * 44 + tms / (s === 2 ? 1500 : 3400), cy0, 44), lt = K.ter(W, WX(Math.floor(lx)), Math.floor(ly));
    if ([3, 4, 5].indexOf(lt) < 0 || K.isWater(W, WX(Math.floor(lx)), Math.floor(ly))) continue;
    c.fillStyle = s === 0 ? (lf % 2 ? '#ffd0dc' : '#fff4f0') : ['#d8762a', '#c8442a', '#e0a83a'][lf % 3]; c.fillRect((lx + Math.sin(tms / 700 + lf) * 0.5) * TS, ly * TS, 1.5, Math.sin(tms / 260 + lf) > 0 ? 1.5 : 0.8);
  }
  // cloud shadows slide over everything on a bright day
  if (sunN > 0.35 && (W.weather.k === 'clear' || W.weather.k === 'cloudy')) {
    c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = (W.weather.k === 'clear' ? 0.13 : 0.2) * sunN;
    var cs = 96 * 9, dx3 = tms / 260 % cs, dy3 = tms / 900 % cs, ax3 = (x0 - 1) * TS, bx3 = (x1 + 1) * TS, ay3 = (y0 - 1) * TS, by3 = (y1 + 1) * TS;
    for (var cy3 = Math.floor((ay3 - dy3) / cs); cy3 * cs + dy3 < by3; cy3++) for (var cx3 = Math.floor((ax3 - dx3) / cs); cx3 * cs + dx3 < bx3; cx3++) c.drawImage(R.clouds(), cx3 * cs + dx3, cy3 * cs + dy3, cs, cs);
    c.restore(); c.imageSmoothingEnabled = false;
  }
  R.drawMist(W, c, x0, Math.floor(tl.y) - 2, x1, Math.ceil(br.y) + 2, tms);
  // weather, as it is at this end of the world
  var wk = W.weather.k, here = K.tempAt(W, cy0); if (wk === 'snow' && here > 4) wk = 'cloudy'; else if (wk === 'rain' && here < -1) wk = 'snow';
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (wk === 'rain' || wk === 'storm') {
    c.strokeStyle = 'rgba(225,240,255,0.5)'; c.lineWidth = dpr; // where drops land
    for (var sp3 = 0; sp3 < (wk === 'storm' ? 46 : 26); sp3++) { var lf3 = tms / 420 + sp3 * 0.37, ag3 = lf3 % 1, cy4 = Math.floor(lf3), qx = K.hash2(sp3, cy4 % 997) * cv.width, qy = K.hash2(sp3 + 50, cy4 % 997) * cv.height; c.globalAlpha = 1 - ag3; c.beginPath(); c.ellipse(qx, qy, (1 + ag3 * 5) * dpr, (0.5 + ag3 * 2.2) * dpr, 0, 0, 7); c.stroke(); }
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(215,232,255,0.42)'; c.lineWidth = 1.2 * dpr; c.beginPath();
    var n = wk === 'storm' ? 140 : 80;
    for (var r = 0; r < n; r++) { var rx = (K.hash2(r, 1) * cv.width + tms * 0.05 * dpr) % cv.width, ry = (K.hash2(r, 2) * cv.height + tms * (0.9 + K.hash2(r, 3) * 0.4) * dpr) % cv.height; c.moveTo(rx, ry); c.lineTo(rx - 3 * dpr, ry + (11 + K.hash2(r, 7) * 8) * dpr); }
    c.stroke();
  }
  if (wk === 'snow') { c.fillStyle = 'rgba(255,255,255,0.85)'; for (var sn = 0; sn < 90; sn++) { var snx = (K.hash2(sn, 4) * cv.width + Math.sin(tms / 1000 + sn) * 20 * dpr) % cv.width, sny = (K.hash2(sn, 5) * cv.height + tms * 0.04 * dpr * (1 + K.hash2(sn, 6))) % cv.height; c.fillRect(snx, sny, 2 * dpr, 2 * dpr); } }
  if (wk === 'fog') { c.fillStyle = 'rgba(220,225,230,0.28)'; c.fillRect(0, 0, cv.width, cv.height); }
  // night and lights
  var sun = K.sunOf(W.t), dark = (1 - sun) * 0.56 + (wk === 'storm' ? 0.15 : wk === 'rain' || wk === 'cloudy' ? 0.06 : 0), glow = R.lightAt(K.hourOf(W.t)), tint = R.skyTint(glow, wk);
  if (dark > 0.02 || glow < 0.99) {
    var oc = R.night || (R.night = document.createElement('canvas'));
    if (oc.width !== cv.width || oc.height !== cv.height) { oc.width = cv.width; oc.height = cv.height; }
    var o2 = oc.getContext('2d');
    o2.globalCompositeOperation = 'source-over'; o2.clearRect(0, 0, oc.width, oc.height);
    o2.fillStyle = 'rgb(' + tint + ')'; // the colour of the light itself: gold, rose, then moonlit blue
    o2.fillRect(0, 0, oc.width, oc.height);
    o2.globalCompositeOperation = 'destination-out';
    var lights = [];
    W.structs.forEach(function (st) { if (K.isLit(st)) lights.push([st.x + 0.5, st.y + 0.6, (st.type === 'kiln' ? 3.5 : 3 + st.fuel * 3) * (0.95 + Math.sin(tms / 120 + st.id) * 0.04)]); });
    W.agents.forEach(function (a) { if (a.inv.some(function (it) { return K.ITEMS[it.id].light; })) lights.push([a.x + 0.5, a.y + 0.6, 3.2]); });
    for (var ly2 = Math.max(0, y0 - 4); ly2 <= Math.min(W.h - 1, y1 + 4); ly2++) for (var lx2 = x0 - 4; lx2 <= x1 + 4; lx2++) { var lj = ly2 * W.w + WX(lx2), ob = W.obj[lj], gl = W.ter[lj] === 20 ? 2.6 : ob && R.GLOW[ob.k]; if (gl) lights.push([lx2 + 0.5, ly2 + 0.6, gl]); }
    W.structs.forEach(function (st) { if (st.type === 'work' && st.lit) lights.push([st.x + 0.5, st.y - 2, 9 + Math.sin(tms / 160) * 0.3]); });
    if (W.answer && (Math.sin(tms / 1400) > -0.3)) { var fw = R.farLight(W); lights.push([fw.x, fw.y, 2.6]); }
    if (K.Show) K.Show.windows(W, lights);
    lights.forEach(function (L) {
      var p = R.toScreen(L[0], L[1]), rad = L[2] * TS * z * dpr;
      var gr = o2.createRadialGradient(p.x * dpr, p.y * dpr, 0, p.x * dpr, p.y * dpr, rad);
      gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      o2.fillStyle = gr; o2.beginPath(); o2.arc(p.x * dpr, p.y * dpr, rad, 0, 7); o2.fill();
    });
    c.globalCompositeOperation = 'multiply'; c.drawImage(oc, 0, 0);
    c.globalCompositeOperation = 'lighter';
    lights.forEach(function (L) {
      var p = R.toScreen(L[0], L[1]), rad = L[2] * TS * z * dpr * 0.8;
      var gr = c.createRadialGradient(p.x * dpr, p.y * dpr, 0, p.x * dpr, p.y * dpr, rad);
      gr.addColorStop(0, 'rgba(255,150,60,' + (0.4 * dark + 0.05) + ')'); gr.addColorStop(1, 'rgba(255,120,40,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(p.x * dpr, p.y * dpr, rad, 0, 7); c.fill();
    });
    c.globalCompositeOperation = 'source-over';
    if (W.answer && sun < 0.3 && wk !== 'fog' && Math.sin(tms / 1400) > -0.3) { var fl = R.farLight(W), fp = R.toScreen(fl.x, fl.y); c.fillStyle = '#ffe6a0'; c.fillRect(fp.x * dpr - z * dpr * 0.6, fp.y * dpr - z * dpr * 0.6, z * dpr * 1.2, z * dpr * 1.2); }
    // fireflies on warm nights
    if (sun < 0.25 && (s === 1 || s === 0) && wk !== 'rain' && wk !== 'storm') for (var ff = 0; ff < 16; ff++) { var fa = Math.sin(tms / 500 + ff * 2.1); if (fa < 0.1) continue; var fx = Math.floor(per(K.hash2(ff, 31) * 44, cx0, 44)), fy = K.clamp(Math.floor(per(K.hash2(ff, 32) * 44, cy0, 44)), 0, W.h - 1), ft = W.ter[fy * W.w + WX(fx)]; if (ft !== K.T.MEADOW && ft !== K.T.GRASS && ft !== K.T.JUNGLE) continue; var fq = R.toScreen(fx + 0.5 + Math.sin(tms / 1900 + ff) * 1.2, fy + 0.5 + Math.cos(tms / 2300 + ff * 3) * 0.9); c.fillStyle = 'rgba(220,255,130,' + fa * 0.9 + ')'; c.fillRect(fq.x * dpr, fq.y * dpr, Math.max(2, z * 0.6) * dpr, Math.max(2, z * 0.6) * dpr); }
    // stars
    if (sun < 0.2 && (wk === 'clear')) { c.fillStyle = 'rgba(255,255,240,0.5)'; for (var st2 = 0; st2 < 30; st2++) { if (Math.sin(tms / 700 + st2 * 3) > 0.3) c.fillRect(K.hash2(st2, 9) * cv.width, K.hash2(st2, 8) * cv.height * 0.3, dpr, dpr); } }
  }
  // flashes and effects
  W.fx = (W.fx || []).filter(function (f) { return Date.now() - f.rt < 1500; });
  W.fx.forEach(function (f) {
    var age = (Date.now() - f.rt) / 1500, p = R.toScreen(f.x + 0.5, f.y + 0.5);
    if (f.k === 'flash') { c.fillStyle = 'rgba(255,255,255,' + Math.max(0, 0.7 - age * 2) + ')'; c.fillRect(0, 0, cv.width, cv.height); }
    else if (f.k === 'discover' || f.k === 'build') { c.strokeStyle = 'rgba(255,230,140,' + (1 - age) + ')'; c.lineWidth = 2 * dpr; c.beginPath(); c.arc(p.x * dpr, (p.y - 10) * dpr, (8 + age * 30) * dpr, 0, 7); c.stroke(); }
    else if (f.k === 'gift') { c.fillStyle = 'rgba(255,245,200,' + (1 - age) + ')'; for (var gk = 0; gk < 8; gk++) { var ga = gk / 8 * 6.28 + age * 3; c.fillRect((p.x + Math.cos(ga) * age * 30) * dpr, (p.y - 40 * (1 - age) + Math.sin(ga) * age * 20) * dpr, 3 * dpr, 3 * dpr); } }
    else if (f.k === 'spark' || f.k === 'poof') { c.fillStyle = f.k === 'spark' ? 'rgba(255,200,80,' + (1 - age) + ')' : 'rgba(200,190,170,' + (1 - age) + ')'; for (var q = 0; q < 6; q++) c.fillRect((p.x + Math.cos(q) * age * 16) * dpr, (p.y - age * 20 - q * 2) * dpr, 2 * dpr, 2 * dpr); }
  });
  // rainbow and falling star (sky powers)
  if (W.rainbow && W.t - W.rainbow < 900) {
    var ra = Math.min(1, (W.t - W.rainbow) / 60, (900 - (W.t - W.rainbow)) / 120) * 0.5;
    var rc = ['#ff4d4d', '#ff9a3c', '#ffe14d', '#5fd35f', '#4da6ff', '#8a5cff'];
    var rr = Math.max(cv.width, cv.height) * 0.72, bw = 10 * dpr;
    c.lineWidth = bw;
    rc.forEach(function (col, i) { c.strokeStyle = col; c.globalAlpha = ra; c.beginPath(); c.arc(cv.width / 2, cv.height * 1.02, rr - i * bw, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); });
    c.globalAlpha = 1;
  }
  if (W.star && Date.now() - W.star.rt < 1800) {
    var sa = (Date.now() - W.star.rt) / 1800, sx0 = W.star.x * cv.width, sy0 = W.star.y * cv.height + 40 * dpr;
    var hx = sx0 + sa * cv.width * 0.45, hy = sy0 + sa * cv.height * 0.18;
    var gr2 = c.createLinearGradient(hx, hy, hx - 120 * dpr, hy - 48 * dpr);
    gr2.addColorStop(0, 'rgba(255,255,230,' + (1 - sa) + ')'); gr2.addColorStop(1, 'rgba(255,255,230,0)');
    c.strokeStyle = gr2; c.lineWidth = 3 * dpr; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - 120 * dpr, hy - 48 * dpr); c.stroke();
    c.fillStyle = 'rgba(255,255,240,' + (1 - sa) + ')'; c.fillRect(hx - 2 * dpr, hy - 2 * dpr, 4 * dpr, 4 * dpr);
  }
  // tap ripples
  R.ripples = (R.ripples || []).filter(function (r) { return Date.now() - r.rt < 450; });
  R.ripples.forEach(function (r) { var age = (Date.now() - r.rt) / 450; c.strokeStyle = 'rgba(255,250,230,' + (0.7 * (1 - age)) + ')'; c.lineWidth = 2 * dpr; c.beginPath(); c.arc(r.x * dpr, r.y * dpr, (6 + age * 22) * dpr, 0, 7); c.stroke(); });
  if (R.photo) return; // a picture for the album has no labels
  if (K.Show) K.Show.drawBars(W, c, dpr, z);
  // names, emotes, thoughts and speech (speech is timed in real seconds so it reads at any speed)
  R.seen = R.seen || {};
  var now = Date.now();
  W.agents.forEach(function (a) {
    var p = R.toScreen(a.x + 0.5, a.y);
    var mem = R.seen[a.idn] || (R.seen[a.idn] = {});
    if (a.say && a.say !== mem.say) { mem.say = a.say; mem.sayRt = now; if (K.Snd && p.x > -40 && p.x < R.vw + 40 && p.y > -40 && p.y < R.vh + 40) K.Snd.babble(a, a.say.text); }
    if (a.emote && a.emote !== mem.em) { mem.em = a.emote; mem.emRt = now; }
    var lastTh = a.thoughts[a.thoughts.length - 1];
    if (lastTh && lastTh !== mem.th) { mem.th = lastTh; mem.thRt = now; }
    // name tag
    if (z >= 1.8) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.font = '600 11px "Pixelify Sans", monospace'; c.textAlign = 'center'; c.textBaseline = 'top';
      var nm = K.nameOf(W, a), ny = p.y + 15 * z + 3 + (a.asleep || a.down ? 4 * z : 0);
      var ob = W.agents[1 - a.idn]; if (a.idn === 1 && Math.abs(ob.x - a.x) < 2.2 && Math.abs(ob.y - a.y) < 0.8) ny += 12;
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillText(nm, p.x + 1, ny + 1);
      c.fillStyle = R.sel === a.idn ? '#ffd25c' : 'rgba(255,248,230,0.85)'; c.fillText(nm, p.x, ny);
      c.textAlign = 'left'; c.setTransform(1, 0, 0, 1, 0, 0);
    }
    var up = K.Show && K.Show.hasBar(a, z) ? 3 * z + 5 : 0; // room for the bar over their head
    var showEm = a.emote || (mem.em && now - mem.emRt < 1500);
    if (showEm) { var ek = (a.emote || mem.em).k; c.setTransform(dpr * Math.max(2, z * 0.8), 0, 0, dpr * Math.max(2, z * 0.8), p.x * dpr, (p.y - 4.5 * z - up) * dpr); R.drawEmote(c, ek, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); }
    var dur = mem.say && mem.say.long ? 9000 : 2800, ob0 = W.agents[1 - a.idn];
    if (mem.say && now - mem.sayRt < dur) {
      var by = Math.max(96, p.y - 4 * z - 9 - up), pb = R._bub; if (pb && pb.t === tms && pb.id !== a.idn && Math.abs(pb.x - p.x) < 170 && Math.abs(pb.y - by) < 46) by = pb.y - 46; // two talking at once: one above the other
      R._bub = { t: tms, id: a.idn, x: p.x, y: by }; var oo = R.toScreen(ob0.x + 0.5, ob0.y); R.bubble(c, mem.say, p.x, by, dpr, { a: oo.x - 5 * z, b: oo.x + 5 * z, t: oo.y - 4 * z, u: oo.y + 14 * z });
    }
    else if ((R.sel === a.idn || R.follow === a.idn) && !a.asleep && !a.down && mem.th && now - mem.thRt < 3800 && W.t - mem.th.t < 400) {
      var o = W.agents[1 - a.idn], om = R.seen[o.idn] || {}, lift = 0;
      if (om.say && now - om.sayRt < (om.say.long ? 9000 : 2800) && Math.abs(o.x - a.x) < 6 && Math.abs(o.y - a.y) < 4) lift = 36;
      R.cloud(c, mem.th.text, p.x, p.y - 4 * z - 12 - lift - up, dpr, mem.th.k);
    }
  });
};
// where the other light is: far out, on the opposite side from home
R.farLight = function (W) { var P = W.patch, ix = W.islet.x - P.x; return { x: P.x + (ix > P.w / 2 ? 1.5 : P.w - 1.5), y: P.y + (W.spawn.y - P.y > P.h / 2 ? 1.2 : P.h - 1.2) }; };
R.GLOW = { burning: 4, glowcap: 1.4, tree_star: 2.2, lm_light: 8, lm_star: 3, firestone: 0.9, crystal: 0.8 };
R.cloud = function (c, text, x, y, dpr, k) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.font = '17px "Patrick Hand", cursive';
  var maxW = Math.min(240, R.vw - 20), words = text.split(' '), lines = [], cur = '';
  words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW - 20 && cur) { lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur);
  lines = lines.slice(0, 3);
  var w = Math.max.apply(null, lines.map(function (l) { return c.measureText(l).width; })) + 20, h = lines.length * 19 + 12;
  var bx = Math.max(4, Math.min(R.vw - w - 4, x - w / 2)), by = y - h - 6;
  c.fillStyle = k === 'dream' ? 'rgba(225,215,255,0.94)' : k === 'sky' ? 'rgba(215,238,255,0.94)' : 'rgba(255,255,255,0.9)';
  c.beginPath(); if (c.roundRect) c.roundRect(bx, by, w, h, 14); else c.rect(bx, by, w, h); c.fill();
  c.beginPath(); c.arc(x + 2, by + h + 4, 3.5, 0, 7); c.fill(); c.beginPath(); c.arc(x - 1, by + h + 10, 2, 0, 7); c.fill();
  c.fillStyle = '#3a3448'; c.textBaseline = 'top';
  lines.forEach(function (l, i) { c.fillText(l, bx + 10, by + 6 + i * 19); });
  c.setTransform(1, 0, 0, 1, 0, 0);
};
R.flames = function (c, x, y, sc, tms) {
  for (var i = 0; i < 5; i++) {
    var ph = tms / 90 + i * 1.7, h = (4 + Math.sin(ph) * 1.5 + (i % 2) * 2) * sc, w = 2 * sc;
    var fx = x - 4 * sc + i * 2 * sc;
    c.fillStyle = i % 2 ? '#ff8a2a' : '#ffb84a'; c.fillRect(fx, y - h, w, h);
    c.fillStyle = '#ffe08a'; c.fillRect(fx + w * 0.25, y - h * 0.5, w * 0.5, h * 0.5);
  }
  if (Math.sin(tms / 200) > 0.7) { c.fillStyle = '#ffd25c'; c.fillRect(x + Math.sin(tms / 50) * 3, y - 9 * sc - (tms / 40 % 6), 1, 1); }
};
R.bubble = function (c, say, x, y, dpr, o) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.font = '600 14px Nunito, system-ui, sans-serif';
  var t1 = say.text, t2 = R.subs ? say.gloss : '';
  c.font = '700 14px Nunito, system-ui, sans-serif';
  var w1 = c.measureText(t1).width;
  c.font = 'italic 12px Nunito, system-ui, sans-serif';
  var w2 = t2 ? c.measureText(t2).width : 0;
  var w = Math.max(w1, w2) + 16, h = t2 ? 40 : 24;
  var bx = Math.max(4, Math.min(R.vw - w - 4, x - w / 2)), by = y - h;
  if (o && bx < o.b && bx + w > o.a && by < o.u && y > o.t && Math.abs(x - (o.a + o.b) / 2) > 2) { // step aside rather than cover the other one's face
    var side = x > (o.a + o.b) / 2 ? Math.min(x - 10, o.b + 4) : Math.max(x + 10 - w, o.a - w - 4); if (side >= 4 && side + w <= R.vw - 4) bx = side;
  }
  c.fillStyle = 'rgba(255,252,244,0.96)'; c.strokeStyle = 'rgba(40,30,20,0.25)'; c.lineWidth = 1;
  c.beginPath(); if (c.roundRect) c.roundRect(bx, by, w, h, 9); else c.rect(bx, by, w, h); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(x - 5, by + h); c.lineTo(x, by + h + 6); c.lineTo(x + 5, by + h); c.fill();
  c.fillStyle = '#2a2230'; c.font = '700 14px Nunito, system-ui, sans-serif'; c.textBaseline = 'top'; c.fillText(t1, bx + 8, by + 5);
  if (t2) { c.fillStyle = '#7a6a70'; c.font = 'italic 12px Nunito, system-ui, sans-serif'; c.fillText(t2, bx + 8, by + 22); }
  c.setTransform(1, 0, 0, 1, 0, 0);
};
// a small portrait for the cards
R.portrait = function (a, cv) {
  var c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.imageSmoothingEnabled = false;
  var sc = cv.width / 16; c.setTransform(sc, 0, 0, sc, 0, 0);
  var saveDir = a.dir, saveAsleep = a.asleep, saveDown = a.down; a.dir = 1;
  var tmp = { look: a.look, walk: 0, act: null, dir: 1, asleep: false, down: a.down, worn: a.worn, em: a.em, needs: a.needs, sick: a.sick };
  R.drawPerson(c, tmp, 8, 16, 0);
  a.dir = saveDir; a.asleep = saveAsleep; a.down = saveDown;
};

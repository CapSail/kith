'use strict';
// Kith — the whole round world. The home island sits somewhere on it. The rest is made from the seed,
// a piece at a time, as they come near it, and stays hidden until they have seen it.

K.GW = 512; K.GH = 256; K.CH = 16;
K.T.SNOW = 14; K.T.DUNE = 15; K.T.JUNGLE = 16; K.T.PLAIN = 17; K.T.PEAK = 18; K.T.ASH = 19; K.T.LAVA = 20;
K.TNAME.push('snow', 'dunes', 'deep jungle', 'dry plain', 'mountain', 'black ash', 'fire rock');
K.TSPEED.push(.7, .78, .7, 1, 0, .85, 0);
K.ZONES.push('snow', 'desert', 'jungle', 'plains', 'mountains', 'ashlands');

// ---- small tools for looking around a big map without searching all of it
K.nearTile = function (W, x, y, maxR, ok) { // nearest tile that passes, searching outward in rings
  x = Math.round(x); y = Math.round(y); var best = null, bd = 1e9;
  for (var r = 0; r <= maxR && r <= bd; r++) for (var dy = -r; dy <= r; dy++) {
    var step = Math.abs(dy) === r ? 1 : 2 * r || 1;
    for (var dx = -r; dx <= r; dx += step) {
      var tx = x + dx, ty = y + dy; if (tx < 0 || ty < 0 || tx >= W.w || ty >= W.h) continue;
      var d = Math.sqrt(dx * dx + dy * dy); if (d >= bd || !ok(ty * W.w + tx, tx, ty)) continue;
      bd = d; best = { x: tx, y: ty, d: d };
    }
  }
  return best;
};
K.spotNear = function (W, x, y, r) { return { x: K.clamp(Math.round(x) + K.ri(-r, r), 1, W.w - 2), y: K.clamp(Math.round(y) + K.ri(-r, r), 1, W.h - 2) }; };
K.anySpot = function (W, r) { var a = W.agents.length ? K.pick(W.agents) : W.spawn; return K.spotNear(W, a.x, a.y, r || 22); };
K.patchSpot = function (W, m) { var p = W.patch; return { x: p.x + K.ri(m, p.w - 1 - m), y: p.y + K.ri(m, p.h - 1 - m) }; };
K.inPatch = function (W, x, y) { var p = W.patch; return x >= p.x && y >= p.y && x < p.x + p.w && y < p.y + p.h; };
K.coastal = function (W, x, y) { return K.isSea(W, x + 1, y) || K.isSea(W, x - 1, y) || K.isSea(W, x, y + 1) || K.isSea(W, x, y - 1); };
K.landAt = function (W, x, y) { x = Math.round(x); y = Math.round(y); return K.inb(W, x, y) ? W.land[y * W.w + x] : 0; };
K.sameLand = function (W, x1, y1, x2, y2) { return K.landAt(W, x1, y1) === K.landAt(W, x2, y2); };
K.isHome = function (W, a) { return K.landAt(W, a.x, a.y) === W.homeLand; };
K.landOf = function (W, id) { return W.lands[id]; };
K.gdx = function (W, x1, x2) { var d = x2 - x1; if (d > W.w / 2) d -= W.w; if (d < -W.w / 2) d += W.w; return d; }; // the short way round
K.gdist = function (W, x1, y1, x2, y2) { return Math.hypot(K.gdx(W, x1, x2), y2 - y1); };
// the way by water: round the capes, never over the land. Points as x,y pairs; x runs on past the seam
K.seaWay = function (W, fx, fy, tx, ty) {
  var w = W.w, h = W.h, N = w * h, L = W.land, dist = new Int32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), B = [], s = fy * w + fx, g = ty * w + tx, left = 1;
  var dry = function (x, y) { x = (x + w) % w; return y < 0 || y >= h || L[y * w + x] > 0 && !K.isSea(W, x, y); };
  for (var b = 0; b < 128; b++) B.push([]);
  dist[s] = 0; B[0].push(s);
  for (var d = 0; left > 0; d++) { var q = B[d & 127]; while (q.length) { var i = q.pop(); left--; if (dist[i] !== d) continue; if (i === g) { left = 0; break; }
    var x = i % w, y = (i / w) | 0;
    for (var a = -1; a < 2; a++) for (var c = -1; c < 2; c++) { if (!a && !c) continue; var ny = y + a; if (ny < 0 || ny >= h) continue; var nx = (x + c + w) % w, j = ny * w + nx;
      var k = (a && c ? 7 : 5) + (j !== g && dry(nx, ny) ? 90 : dry(nx + 1, ny) || dry(nx - 1, ny) || dry(nx, ny + 1) || dry(nx, ny - 1) ? 4 : 0);
      if (d + k < dist[j]) { dist[j] = d + k; from[j] = i; B[(d + k) & 127].push(j); left++; } } } }
  if (from[g] < 0) return [fx, fy, fx + K.gdx(W, fx, tx), ty];
  var p = [], e = g; while (e >= 0) { p.push([e % w, (e / w) | 0]); e = from[e]; } p.reverse();
  for (var n = 1; n < p.length; n++) p[n][0] = p[n - 1][0] + K.gdx(W, p[n - 1][0], p[n][0]);
  var clear = function (u, v) { var m = Math.ceil(Math.hypot(v[0] - u[0], v[1] - u[1]) * 2); for (var z = 1; z < m; z++) { var X = Math.round(u[0] + (v[0] - u[0]) * z / m), Y = Math.round(u[1] + (v[1] - u[1]) * z / m); if (dry((X + w * 2) % w, Y)) return false; } return true; };
  var out = [p[0][0], p[0][1]], at = 0; while (at < p.length - 1) { var to = at + 1; for (var t = Math.min(p.length - 1, at + 60); t > to; t--) if (clear(p[at], p[t])) { to = t; break; } out.push(p[to][0], p[to][1]); at = to; }
  return out;
};
K.wayLen = function (p) { var s = 0; for (var i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; };
K.wayAt = function (p, f) { var left = f * K.wayLen(p); for (var i = 2; i < p.length; i += 2) { var d = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); if (left <= d || i >= p.length - 2) { var u = d ? Math.min(1, left / d) : 1; return [K.lerp(p[i - 2], p[i], u), K.lerp(p[i - 1], p[i + 1], u), p[i] - p[i - 2]]; } left -= d; } return [p[0], p[1], 1]; };
K.terChanged = function (W, i) { var c = (((i / W.w) | 0) >> 4) * (W.w >> 4) + ((i % W.w) >> 4); W.chV[c] = (W.chV[c] || 0) + 1; };

// ---- climate: warm middle, frozen ends. Home is the zero point.
K.latTemp = function (W, y) { var l = Math.abs(y - W.h / 2), h = 39; return l < h ? 9 * (1 - l / h) : -32 * Math.pow((l - h) / (W.h / 2 - h), 1.5); };
K.tempAt = function (W, y) { return W.temp + K.latTemp(W, y); };
K.seasonAt = function (W, y) { var s = K.seasonOf(W.t), l = K.latTemp(W, y); return l > 5.5 ? 1 : l < -9 ? 3 : l < -4 && s === 0 ? 0 : s; };

K.withSeed = function (seed, fn) { var keep = K.rs; K.rs = seed | 0; try { return fn(); } finally { K.rs = keep; } };

// ---- making the globe from the seed
K.genGlobe = function (W) {
  var T = K.T, w = W.w, h = W.h, N = w * h, ter = W.ter, zone = W.zone, P = W.patch, i, x, y;
  return K.withSeed((W.seed || 1) * 7 + 90001, function () {
    var pd = function (bx, by) { return Math.hypot(Math.max(P.x - bx, 0, bx - P.x - P.w), Math.max(P.y - by, 0, by - P.y - P.h)); };
    var blobs = [], put = function (r, close) {
      for (var q = 0; q < 200; q++) {
        var bx, by;
        if (close) { var an = K.rf(0, 6.283), dd = r + 32 + K.rf(0, 6); bx = P.x + 22 + Math.cos(an) * (dd + 8); by = P.y + 22 + Math.sin(an) * dd; } else { bx = K.rf(r + 16, w - r - 16); by = K.rf(24, h - 24); }
        if (bx < r + 14 || bx > w - r - 14 || by < r * 1.45 + 13 || by > h - r * 1.45 - 13 || pd(bx, by) < r * 1.2 + 7) continue;
        if (blobs.some(function (b) { return Math.hypot(b.x - bx, b.y - by) < (b.r + r) * 1.3 + 6; })) continue;
        blobs.push({ x: bx, y: by, r: r, ax: K.rf(0.75, 1.35), rot: K.rf(0, 3.14), hot: 0, off: K.ri(0, 900) }); return;
      }
    };
    put(K.rf(20, 24), 1); put(K.rf(23, 28), 1);
    for (var n = 0; n < 12; n++) put(K.rf(21, 42));
    for (n = 0; n < 26; n++) put(K.rf(4.5, 9));
    var bigs = blobs.filter(function (b) { return b.r > 18; }); if (bigs.length > 3) bigs[K.ri(2, bigs.length - 1)].hot = 1;
    blobs.forEach(function (b) {
      var R = Math.ceil(b.r * 1.5), ca = Math.cos(b.rot), sa = Math.sin(b.rot);
      for (var yy = Math.max(0, Math.floor(b.y - R)); yy <= Math.min(h - 1, b.y + R); yy++) for (var xx = Math.max(6, Math.floor(b.x - R)); xx <= Math.min(w - 7, b.x + R); xx++) {
        if (K.inPatch(W, xx, yy) || pd(xx, yy) < 6) continue;
        var ux = (xx - b.x) * ca + (yy - b.y) * sa, uy = (yy - b.y) * ca - (xx - b.x) * sa;
        var d = Math.hypot(ux * b.ax, uy / b.ax) / (b.r * (0.55 + 0.9 * K.fbm(xx * 0.085 + b.off, yy * 0.085)));
        if (d < 1) ter[yy * w + xx] = T.GRASS;
      }
    });
    for (x = 0; x < w; x++) { var cap = 5 + 7 * K.noise(x * 0.06, 3.3), cap2 = 5 + 7 * K.noise(x * 0.06, 9.7); for (y = 0; y < h; y++) if (y < cap || y > h - 1 - cap2) ter[y * w + x] = T.GRASS; }
    var inP = function (i) { return K.inPatch(W, i % w, (i / w) | 0); }, isl = function (i) { return ter[i] !== T.DEEP && ter[i] !== T.SEA; };
    // which land is which
    var land = W.land = new Int16Array(N), lands = W.lands = [null], q = new Int32Array(N);
    for (i = 0; i < N; i++) {
      if (land[i] || !isl(i)) continue;
      var id = lands.length, qh = 0, qt = 0, L = { id: id, coast: [], n: 0, sx: 0, sy: 0, x0: w, y0: h, x1: 0, y1: 0 }; q[qt++] = i; land[i] = id;
      while (qh < qt) {
        var c = q[qh++], cx = c % w, cy = (c / w) | 0; L.n++; L.sx += cx; L.sy += cy; L.x0 = Math.min(L.x0, cx); L.x1 = Math.max(L.x1, cx); L.y0 = Math.min(L.y0, cy); L.y1 = Math.max(L.y1, cy);
        if (cx > 0 && !land[c - 1] && isl(c - 1)) { land[c - 1] = id; q[qt++] = c - 1; } if (cx < w - 1 && !land[c + 1] && isl(c + 1)) { land[c + 1] = id; q[qt++] = c + 1; }
        if (cy > 0 && !land[c - w] && isl(c - w)) { land[c - w] = id; q[qt++] = c - w; } if (cy < h - 1 && !land[c + w] && isl(c + w)) { land[c + w] = id; q[qt++] = c + w; }
      }
      if (L.n < 24 && !inP(i)) { for (var k = 0; k < qt; k++) { ter[q[k]] = T.DEEP; land[q[k]] = -1; } continue; } // crumbs sink
      for (var ck = 0; ck < qt; ck++) { var ci = q[ck], cxx = ci % w; if (cxx > 0 && cxx < w - 1 && ci >= w && ci < N - w && (!isl(ci - 1) || !isl(ci + 1) || !isl(ci - w) || !isl(ci + w)) && K.hash2(ci, 11) < 0.12) L.coast.push([cxx, (ci / w) | 0]); }
      L.x = Math.round(L.sx / L.n); L.y = Math.round(L.sy / L.n); L.water = []; L.lm = []; L.ice = L.y0 === 0 || L.y1 === h - 1; lands.push(L);
    }
    for (i = 0; i < N; i++) if (land[i] < 0) land[i] = 0;
    // how far from the sea
    var cd = new Uint8Array(N).fill(200), qh2 = 0, qt2 = 0;
    for (i = 0; i < N; i++) if (!isl(i)) { cd[i] = 0; q[qt2++] = i; }
    while (qh2 < qt2) { var c2 = q[qh2++], v = cd[c2] + 1, c2x = c2 % w; if (v > 60) break; if (c2x > 0 && cd[c2 - 1] > v) { cd[c2 - 1] = v; q[qt2++] = c2 - 1; } if (c2x < w - 1 && cd[c2 + 1] > v) { cd[c2 + 1] = v; q[qt2++] = c2 + 1; } if (c2 >= w && cd[c2 - w] > v) { cd[c2 - w] = v; q[qt2++] = c2 - w; } if (c2 < N - w && cd[c2 + w] > v) { cd[c2 + w] = v; q[qt2++] = c2 + w; } }
    // climate paints the land
    for (y = 0; y < h; y++) { var lt = K.latTemp(W, y); for (x = 0; x < w; x++) {
      i = y * w + x; if (!land[i] || inP(i)) continue;
      var tv = lt + (K.noise(x * 0.09 + 7, y * 0.09) - 0.5) * 6, m = K.fbm(x * 0.05 + 40, y * 0.05 + 12), f = K.fbm(x * 0.13 + 20, y * 0.13 + 9), rk = K.fbm(x * 0.075 + 300, y * 0.075 + 70), t, z;
      if (cd[i] > 4 && rk > 0.72) { t = T.PEAK; z = 12; } else if (cd[i] > 3 && rk > 0.63) { t = T.ROCK; z = 2; }
      else if (tv < -10.5) { t = T.SNOW; z = 8; }
      else if (tv < -4) { t = f > 0.42 ? T.FOREST : T.GRASS; z = t === T.FOREST ? 1 : 5; }
      else if (tv > 4.5) { t = m < 0.44 ? T.DUNE : m < 0.55 ? T.PLAIN : T.JUNGLE; z = t === T.DUNE ? 9 : t === T.PLAIN ? 11 : 10; }
      else { t = f > 0.56 ? T.FOREST : K.fbm(x * 0.17 + 80, y * 0.17 + 40) > 0.58 ? T.MEADOW : T.GRASS; z = t === T.FOREST ? 1 : t === T.MEADOW ? 4 : 5; }
      if (cd[i] <= 1 || cd[i] === 2 && K.hash2(i, 3) < 0.45) { if (t !== T.SNOW) { t = T.SAND; z = 0; } }
      ter[i] = t; zone[i] = z;
    } }
    // a land of fire
    bigs.forEach(function (b) { if (!b.hot) return; var R = b.r * 0.62; for (var yy = Math.floor(b.y - R); yy <= b.y + R; yy++) for (var xx = Math.floor(b.x - R); xx <= b.x + R; xx++) { if (!K.inb(W, xx, yy)) continue; var j = yy * w + xx, d = Math.hypot(xx - b.x, yy - b.y) + K.noise(xx * 0.3, yy * 0.3) * 4; if (!land[j] || cd[j] < 3) continue; if (d < 3.4) { ter[j] = T.LAVA; zone[j] = 13; } else if (d < 6.2 && Math.abs(Math.atan2(yy - b.y, xx - b.x)) > 0.4) { ter[j] = T.PEAK; zone[j] = 12; } else if (d < R) { ter[j] = T.ASH; zone[j] = 13; } } lands[land[Math.round(b.y) * w + Math.round(b.x)] || 0] && (lands[land[Math.round(b.y) * w + Math.round(b.x)]].hot = 1); });
    // lakes, and a stream from each to the sea
    lands.forEach(function (L) {
      if (!L || L.n < 60 || inP(L.y * w + L.x) || L.ice) return;
      var want = Math.max(1, Math.round(L.n / 330));
      for (var tries = 0; tries < 500 && L.water.length < want; tries++) {
        var px = K.ri(L.x0, L.x1), py = K.ri(L.y0, L.y1), pi = py * w + px; if (land[pi] !== L.id || cd[pi] < (L.n > 400 ? 5 : 3) || ter[pi] === T.PEAK || ter[pi] === T.LAVA) continue;
        if (L.water.some(function (o) { return Math.hypot(o[0] - px, o[1] - py) < 13; })) continue;
        var pr = K.rf(1.2, L.n > 1200 ? 3.4 : 2.1); L.water.push([px, py]);
        for (y = py - 5; y <= py + 5; y++) for (x = px - 5; x <= px + 5; x++) { if (!K.inb(W, x, y)) continue; i = y * w + x; if (land[i] !== L.id || cd[i] < 2) continue; var pdx = Math.hypot(x - px, y - py) + K.noise(x * 0.8, y * 0.8) * 0.8; if (pdx < pr) { ter[i] = T.FRESH; zone[i] = 3; } else if (pdx < pr + 1.1 && ter[i] !== T.PEAK) { if (ter[i] !== T.SNOW) ter[i] = K.hash2(i, 5) < 0.25 ? T.CLAY : ter[i] === T.DUNE ? T.GRASS : T.MARSH; zone[i] = 3; } }
        x = px; y = py;
        for (var st = 0; st < 70; st++) { var bn = null, bv = 999; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { var nx = x + o[0], ny = y + o[1]; if (!K.inb(W, nx, ny)) return; var v2 = cd[ny * w + nx] + K.hash2(nx * 7, ny * 3) * 0.9; if (v2 < bv) { bv = v2; bn = [nx, ny]; } }); if (!bn) break; x = bn[0]; y = bn[1]; i = y * w + x; if (!land[i]) break; if (ter[i] === T.LAVA) break; if (ter[i] !== T.FRESH) { ter[i] = T.STREAM; zone[i] = 7; } }
      }
    });
    // wonders: something to find on every land of any size
    var homeL = land[W.spawn.y * w + W.spawn.x]; W.homeLand = homeL; W.lms = [];
    var far = null, fd = -1; lands.forEach(function (L) { if (!L || L.ice || L.n < 700 || L.id === homeL) return; var d = K.gdist(W, W.spawn.x, W.spawn.y, L.x, L.y); if (d > fd && Math.abs(K.latTemp(W, L.y)) < 12) { fd = d; far = L; } });
    lands.forEach(function (L) {
      if (!L || L.id === homeL || inP(L.y * w + L.x)) return;
      var cnt = {}; for (y = L.y0; y <= L.y1; y += 2) for (x = L.x0; x <= L.x1; x += 2) { i = y * w + x; if (land[i] === L.id) cnt[ter[i]] = (cnt[ter[i]] || 0) + 1; }
      var top = [[T.SNOW, 'ice'], [T.DUNE, 'sand'], [T.JUNGLE, 'jungle'], [T.PLAIN, 'plain'], [T.FOREST, 'wood'], [T.MEADOW, 'green'], [T.GRASS, 'green']].sort(function (p, r) { return (cnt[r[0]] || 0) - (cnt[p[0]] || 0); })[0][1];
      L.kind = L.hot ? 'fire' : L.n < 220 ? 'isle' : top;
      var pool = { ice: ['lm_ice', 'lm_bones'], sand: ['lm_faces', 'lm_bones', 'lm_arch'], jungle: ['lm_tree', 'lm_steps'], plain: ['lm_tree', 'lm_faces', 'lm_arch'], wood: ['lm_oldring', 'lm_spring', 'lm_tree'], green: ['lm_spring', 'lm_oldring', 'lm_arch', 'lm_faces'], fire: ['lm_star', 'lm_spring'], isle: ['lm_boat'] }[L.kind];
      var want = L.kind === 'isle' ? (K.chance(0.4) ? 1 : 0) : Math.min(3, 1 + Math.floor(L.n / 1400)); K.shuffle(pool);
      if (L === far) { pool.unshift('lm_light'); want++; }
      for (var tr = 0; tr < 900 && L.lm.length < want; tr++) { x = K.ri(L.x0, L.x1); y = K.ri(L.y0, L.y1); i = y * w + x; var kk = pool[L.lm.length % pool.length], edge = kk === 'lm_light' || kk === 'lm_boat'; if (y < 7 || y > h - 8 || land[i] !== L.id || !K.walkable(W, x, y) || ter[i] === T.STREAM || (edge ? cd[i] > 3 : cd[i] < 4) || !K.walkable(W, x, y + 1)) continue; if (W.lms.some(function (o) { return Math.hypot(o.x - x, o.y - y) < 12; })) continue; var lm = { k: kk, x: x, y: y, l: L.id }; L.lm.push(lm); W.lms.push(lm); }
    });
    // shallow water, and which land each stretch of shore belongs to
    var near = new Int16Array(N);
    for (i = 0; i < N; i++) if (land[i]) { x = i % w; y = (i / w) | 0; if (x > 3 && x < w - 4 && y > 3 && y < h - 4 && land[i - 1] && land[i + 1] && land[i - w] && land[i + w]) continue; for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) { if (!K.inb(W, x + dx, y + dy)) continue; var j2 = (y + dy) * w + x + dx; if (land[j2]) continue; near[j2] = near[j2] || land[i]; if (ter[j2] === T.DEEP && Math.abs(dx) + Math.abs(dy) <= 3 && Math.abs(dx) < 3 && Math.abs(dy) < 3) ter[j2] = T.SEA; } }
    for (i = 0; i < N; i++) if (!land[i]) land[i] = near[i];
    W.cdist = cd;
  });
};

// ---- filling in a piece of land the first time anybody comes near
K.genChunk = function (W, c) {
  if (W.chT[c] != null) return; W.chT[c] = W.t;
  var CW = W.w / K.CH, x0 = (c % CW) * K.CH, y0 = ((c / CW) | 0) * K.CH, T = K.T;
  K.withSeed((W.seed || 1) * 31 + c * 7919 + 5, function () {
    for (var y = y0; y < y0 + K.CH; y++) for (var x = x0; x < x0 + K.CH; x++) {
      if (K.inPatch(W, x, y)) continue; var i = y * W.w + x, t = W.ter[i], r = K.rand(), k = null, lt = K.latTemp(W, y), cold = lt < -4, oasis = t === T.GRASS && K.hash2(i, 77) < 0.5 && lt > 4; if (W.obj[i]) continue;
      if (t === T.FOREST) k = r < 0.4 ? (cold ? 'tree_pine' : K.chance(0.45) ? 'tree_oak' : K.chance(0.6) ? 'tree_pine' : 'tree_cherry') : r < 0.45 ? 'vines' : r < 0.5 ? (K.chance(0.65) ? 'mushroom' : 'mushroom_spot') : r < 0.53 ? 'herb_mint' : r < 0.545 ? 'nest' : r < 0.55 ? 'beehive' : r < 0.56 ? 'grapes' : r < 0.575 ? K.pick(['bush_red', 'bush_blue']) : null;
      else if (t === T.GRASS) k = oasis && r < 0.3 ? 'tree_palm' : r < 0.17 ? 'tallgrass' : r < 0.2 ? K.pick(['bush_red', 'bush_blue', 'bush_gold']) : r < 0.225 ? 'stones' : r < 0.25 ? 'flowers' : r < 0.27 ? (cold ? 'tree_pine' : 'tree_oak') : r < 0.28 ? 'tree_fruit' : r < 0.285 ? 'nest' : r < 0.29 ? 'grapes' : null;
      else if (t === T.MEADOW) k = r < 0.26 ? 'flowers' : r < 0.36 ? 'grain' : r < 0.39 ? 'herb_yarrow' : r < 0.47 ? 'tallgrass' : r < 0.485 ? 'tree_cherry' : r < 0.5 ? 'bush_gold' : null;
      else if (t === T.ROCK) k = r < 0.17 ? 'rock_big' : r < 0.29 ? 'stones' : r < 0.33 ? 'flint_node' : r < 0.355 ? 'copper_vein' : r < 0.37 ? 'crystal' : r < 0.385 ? 'bluestone' : null;
      else if (t === T.SAND) k = lt > 4 && r < 0.07 ? 'tree_palm' : r < 0.12 ? 'shells' : r < 0.16 ? 'driftwood' : r < 0.21 && K.coastal(W, x, y) ? 'seaweed' : r < 0.22 && lt > 0 ? 'oysters' : null;
      else if (t === T.MARSH) k = r < 0.5 ? 'reeds' : null;
      else if (t === T.SNOW) k = r < 0.07 + Math.max(0, K.fbm(x * 0.12, y * 0.12) - 0.45) ? 'tree_pine' : r > 0.985 ? 'crystal' : r > 0.955 ? 'snowberry' : r > 0.935 ? 'stones' : r > 0.925 ? 'old_bones' : r > 0.92 ? 'flint_node' : null;
      else if (t === T.DUNE) k = r < 0.045 ? 'cactus' : r < 0.055 ? 'old_bones' : r < 0.075 ? 'stones' : r < 0.085 ? 'salt_crust' : r < 0.09 ? 'bluestone' : r < 0.1 ? 'melon' : r < 0.105 ? 'copper_vein' : null;
      else if (t === T.JUNGLE) k = r < 0.27 ? 'tree_jungle' : r < 0.33 ? 'banana' : r < 0.4 ? 'bamboo' : r < 0.45 ? 'vines' : r < 0.49 ? 'orchid' : r < 0.5 ? 'glowcap' : r < 0.52 ? 'mushroom_spot' : r < 0.53 ? 'beehive' : null;
      else if (t === T.PLAIN) k = r < 0.24 ? 'tallgrass' : r < 0.3 ? 'grain' : r < 0.33 ? 'tree_thorn' : r < 0.345 ? 'melon' : r < 0.365 ? 'stones' : r < 0.375 ? 'old_bones' : r < 0.385 ? 'herb_yarrow' : null;
      else if (t === T.ASH) k = r < 0.05 ? 'obsidian' : r < 0.09 ? 'firestone' : r < 0.13 ? 'rock_big' : r < 0.16 ? 'stones' : r < 0.175 ? 'crystal' : null;
      if (k) { K.setObj(W, x, y, k); if (W.obj[i].age != null && k !== 'stones') W.obj[i].age = K.rf(0, 3); }
    }
    W.lms.forEach(function (m) { if (m.x >= x0 && m.x < x0 + K.CH && m.y >= y0 && m.y < y0 + K.CH) W.obj[m.y * W.w + m.x] = { k: m.k, n: 1, f: 0, age: 0 }; });
    // who lives here
    var mx = x0 + K.ri(2, 13), my = y0 + K.ri(2, 13), tt = K.ter(W, mx, my), lt2 = K.latTemp(W, my); if (K.inPatch(W, mx, my)) return;
    var who = tt === T.SNOW ? (K.chance(0.6) ? ['penguin', 4] : ['fox', 1]) : tt === T.PLAIN ? ['deer', 4] : tt === T.JUNGLE ? ['parrot', 3] : tt === T.FOREST ? (K.chance(0.5) ? ['deer', 2] : ['fox', 1]) : tt === T.GRASS || tt === T.MEADOW ? (K.chance(0.6) ? ['rabbit', 3] : ['deer', 3]) : tt === T.SAND ? (lt2 > 2 && K.chance(0.6) ? ['turtle', 2] : ['crab', 2]) : tt === T.SEA ? ['fish', 4] : tt === T.ROCK || tt === T.PEAK ? ['goat', 2] : tt === T.DUNE ? (K.chance(0.4) ? ['fox', 1] : null) : null;
    if (who && W.animals.length < 260) for (var n = 0; n < who[1]; n++) { var ax = mx + K.ri(-2, 2), ay = my + K.ri(-2, 2); if (K.beastOk(W, who[0], ax, ay)) W.animals.push({ id: W.nid++, k: who[0], x: ax, y: ay, tx: ax, ty: ay, t: K.ri(0, 30) }); }
  });
};
K.BEASTS = { rabbit: 'rabbit', fish: 'fish', crab: 'crab', deer: 'deer', goat: 'mountain goat', penguin: 'penguin', parrot: 'bright bird', turtle: 'turtle', fox: 'fox' };
K.beastOk = function (W, k, x, y, from) {
  if (!K.inb(W, x, y)) return false; var t = K.ter(W, x, y), T = K.T;
  if (k === 'fish') return K.isWater(W, x, y) && K.nearLand(W, x, y, 3) && (!from || K.isFresh(W, Math.round(from.x), Math.round(from.y)) === K.isFresh(W, x, y));
  if (k === 'crab' || k === 'turtle') return t === T.SAND;
  if (k === 'penguin') return t === T.SNOW || t === T.SAND || t === T.SEA;
  if (k === 'goat') return t === T.ROCK || t === T.GRASS && K.walkable(W, x, y);
  return K.walkable(W, x, y) && !K.onIslet(W, x, y);
};
K.wakeLand = function (W, x, y, r) {
  var CW = W.w / K.CH, CHh = W.h / K.CH;
  for (var cy = Math.max(0, (y - r) >> 4); cy <= Math.min(CHh - 1, (y + r) >> 4); cy++) for (var cx = Math.max(0, (x - r) >> 4); cx <= Math.min(CW - 1, (x + r) >> 4); cx++) if (W.chT[cy * CW + cx] == null) K.genChunk(W, cy * CW + cx);
};

// ---- setting the home island into the world. Works for a brand new island and for every older save.
K.globalize = function (W) {
  if (W.patch) return W;
  var ow = W.w, oh = W.h, ox = Math.round(K.GW / 2) - 22, oy = 66, w = K.GW, N = K.GW * K.GH, m = function (i) { i = +i; return (((i / ow) | 0) + oy) * w + (i % ow) + ox; }, k;
  var o = { ter: W.ter, zone: W.zone, wear: W.wear, obj: W.obj, gi: W.gi };
  W.w = K.GW; W.h = K.GH; W.patch = { x: ox, y: oy, w: ow, h: oh };
  W.ter = new Uint8Array(N); W.zone = new Uint8Array(N); W.wear = new Float32Array(N); W.obj = new Array(N).fill(null); W.gi = {}; W.chT = {}; W.chV = {};
  var trod = []; for (k in W.pathGround || {}) if (o.ter[k] === K.T.PATH) { o.ter[k] = W.pathGround[k]; trod.push(m(k)); } delete W.pathGround;
  for (var i = 0; i < ow * oh; i++) { var j = m(i); W.ter[j] = o.ter[i]; W.zone[j] = o.zone[i]; W.wear[j] = o.wear[i] || 0; W.obj[j] = o.obj[i]; }
  for (k in o.gi) W.gi[m(k)] = o.gi[k];
  var mv = function (p) { if (p && typeof p.x === 'number') { p.x += ox; p.y += oy; } return p; };
  ['islet', 'rocks', 'pond', 'spawn', 'mail'].forEach(function (q) { mv(W[q]); });
  W.structs.forEach(function (s) { mv(s); if (s.sx != null) { delete s.sx; delete s.sy; } });
  W.animals.forEach(function (a) { mv(a); a.tx += ox; a.ty += oy; }); W.seedlings.forEach(mv); W.ev = []; delete W._cd;
  (W.agents || []).forEach(function (a) {
    mv(a); var seen = new Uint8Array(N); for (var q = 0; q < a.seen.length; q++) if (a.seen[q]) seen[m(q)] = a.seen[q]; a.seen = seen;
    ['bm', 'bmG'].forEach(function (f) { var n = {}; for (var q in a[f]) n[m(q)] = a[f][q]; a[f] = n; }); a.bad = {};
    for (k in a.bmS) mv(a.bmS[k]); for (k in a.beasts) mv(a.beasts[k]); for (k in a.known.hints) mv(a.known.hints[k]); mv(a.home);
    if (a.om.lastX >= 0) { a.om.lastX += ox; a.om.lastY += oy; } (a.gifts || []).forEach(mv); (a.lastAteAt || []).forEach(mv);
    if (a.act && a.act.sx != null) { a.act.sx += ox; a.act.sy += oy; } a.path = null;
  });
  W.ter0p = K.u8ToStr(o.ter); K.finishGlobe(W); trod.forEach(function (i) { W.ter[i] = K.T.PATH; }); return W;
};
K.finishGlobe = function (W) {
  K.genGlobe(W); W.ter0 = new Uint8Array(W.ter); W.been = W.been || {}; W.been[W.homeLand] = W.been[W.homeLand] || { t: 0 }; W.lmSeen = W.lmSeen || {}; W.chV = {};
  var il = K.landAt(W, W.islet.x, W.islet.y); W.isletLand = il; if (W.isletReached && !W.been[il]) W.been[il] = { t: W.t };
};

// ---- saving: only what differs from what the seed would make again
K.rle = function (u) { var out = [], v = u[0], n = 0; for (var i = 0; i < u.length; i++) { if (u[i] === v) n++; else { out.push(v, n); v = u[i]; n = 1; } } out.push(v, n); return out; };
K.unrle = function (a, N) { var u = new Uint8Array(N), p = 0; for (var i = 0; i < a.length; i += 2) { if (a[i]) u.fill(a[i], p, p + a[i + 1]); p += a[i + 1]; } return u; };
K.packWorld = function (W, o) {
  ['ter', 'zone', 'land', 'lands', 'lms', 'cdist', 'ter0', 'chV', 'obj', 'wear', 'homeLand', 'isletLand'].forEach(function (k) { delete o[k]; });
  var P = W.patch, z = '', i, d = [], wr = [], ob = [], kinds = [], ki = {}, last = 0; for (var y = 0; y < P.h; y++) for (var x = 0; x < P.w; x++) z += String.fromCharCode(48 + W.zone[(P.y + y) * W.w + P.x + x]);
  o.hz = z; for (i = 0; i < W.ter.length; i++) { if (W.ter[i] !== W.ter0[i]) d.push(i, W.ter[i]); if (W.wear[i] >= 1) wr.push(i, Math.round(W.wear[i])); }
  var R1 = function (v) { return Math.round((v || 0) * 10) / 10; };
  for (i = 0; i < W.obj.length; i++) { var b = W.obj[i]; if (!b) continue; if (ki[b.k] == null) { ki[b.k] = kinds.length; kinds.push(b.k); } var ex = null; for (var q in b) if (q !== 'k' && q !== 'n' && q !== 'f' && q !== 'age') { ex = ex || {}; ex[q] = b[q]; } ob.push(i - last, ki[b.k], R1(b.n), R1(b.f), Math.min(9, R1(b.age))); if (ex) ob.push(ex); last = i; }
  o.td = d; o.wr = wr; o.ob = ob; o.obk = kinds; o.v = 2;
};
K.unpackWorld = function (o) {
  var N = o.w * o.h, P = o.patch, i, ot = K.strToU8(o.ter0p, P.w * P.h), oz = K.strToU8(o.hz, P.w * P.h); o.ter = new Uint8Array(N); o.zone = new Uint8Array(N); o.wear = new Float32Array(N); o.obj = new Array(N).fill(null);
  for (i = 0; i < ot.length; i++) { var j = (P.y + ((i / P.w) | 0)) * o.w + P.x + i % P.w; o.ter[j] = ot[i]; o.zone[j] = oz[i]; }
  K.finishGlobe(o); for (i = 0; i < o.td.length; i += 2) o.ter[o.td[i]] = o.td[i + 1]; for (i = 0; i < o.wr.length; i += 2) o.wear[o.wr[i]] = o.wr[i + 1];
  var at = 0, b = o.ob; for (i = 0; i < b.length; i += 5) { at += b[i]; var e = o.obj[at] = { k: o.obk[b[i + 1]], n: b[i + 2], f: b[i + 3], age: b[i + 4] }; if (b[i + 5] && typeof b[i + 5] === 'object') { Object.assign(e, b[i + 5]); i++; } }
  delete o.td; delete o.wr; delete o.ob; delete o.obk; delete o.hz;
};

// ---- where to go next
K.landName = function (W, id) { var b = W.been[id], L = W.lands[id]; if (id === W.homeLand) return 'home'; if (id === W.isletLand) return 'the far island'; return b && b.n || (L ? K.LAND_DESC[L.kind] || 'new land' : 'the sea'); };
K.LAND_DESC = { ice: 'a white land', sand: 'a land of sand', jungle: 'a green, loud land', plain: 'a wide yellow land', wood: 'a land of trees', green: 'a soft green land', fire: 'a black, smoking land', isle: 'a small island' };
K.landSmall = function (W, id) { var L = W.lands[id]; return !L || L.n < 260; };
K.warmEnough = function (a) { return a.worn.concat(a.inv).some(function (it) { return it.id === 'cloak'; }); };
K.nextLand = function (W, a) { // nearest shore nobody has stood on, with a little chance in it
  var best = null, bs = 1e9; W.lands.forEach(function (L) {
    if (!L || W.been[L.id] || L.id === W.homeLand || L.id === W.isletLand) return; var d = 1e9, sy = L.y; L.coast.forEach(function (p) { var q = K.gdist(W, a.x, a.y, p[0], p[1]); if (q < d) { d = q; sy = p[1]; } });
    var ex = K.latTemp(W, sy) + (W.t % (K.DAY * K.SEASON_DAYS * 4) > K.DAY * K.SEASON_DAYS * 1.4 ? -5 : 0), cold = Math.max(0, 4 - ex, 9 - K.tempAt(W, sy)); if (cold > (K.warmEnough(a) ? 13 : 5)) return; // the frozen ends of the world are for summer, and a cloak
    d += cold * 3 + (L.n < 220 ? 12 : 0) + K.hash2(L.id, K.dayOf(W.t)) * 16; if (d < bs) { bs = d; best = L; }
  });
  return best;
};
K.landing = function (W, L, fx, fy, home) { // a beach on that land, near water to drink or near home
  var best = null, bs = 1e9; for (var y = L.y0; y <= L.y1; y++) for (var x = L.x0; x <= L.x1; x++) {
    var i = y * W.w + x; if (W.land[i] !== L.id || W.ter[i] !== K.T.SAND && W.ter[i] !== K.T.SNOW || !K.coastal(W, x, y) || W.obj[i] && K.BLOCKS[W.obj[i].k]) continue;
    var s = K.gdist(W, fx, fy, x, y); if (home) s += K.dist(x, y, home.x, home.y) * 0.5; else if (L.water && L.water.length) s += Math.min.apply(null, L.water.map(function (q) { return K.dist(x, y, q[0], q[1]); })) * 0.7;
    if (s < bs) { bs = s; best = { x: x, y: y }; }
  }
  return best;
};
// on two different lands, further apart than home and its islet
K.parted = function (W) {
  var a = W.agents[0], b = W.agents[1]; if (!a || !b || W.agents.some(function (q) { return q.act && q.act.k === 'sail'; })) return false;
  var p = K.landAt(W, a.x, a.y), q = K.landAt(W, b.x, b.y); if (!p || !q || p === q) return false;
  var near = function (l) { return l === W.homeLand || l === W.isletLand; }; return !(near(p) && near(q));
};
K.travelGoals = function (W, a, add, c) {
  var t = W.t, n = a.needs, o = c.other, id = K.landAt(W, a.x, a.y), hour = K.hourOf(t), tr = a.traits;
  if (o && K.parted(W) && n.water > 0.3 && n.food > 0.2 && W.structs.some(function (s) { return s.type === 'raft' && K.sameLand(W, s.x, s.y, a.x, a.y); }) && !(o.goal && o.goal.g === 'reunite' && o.idn < a.idn)) add('reunite', 5, K.nameOf(W, o) + ' is somewhere across the sea');
  if (a.onIslet || !id) return;
  var fit = n.food > 0.45 && n.water > 0.5 && n.energy > 0.35 && a.sick < 0.15 && o && !o.down && !o.asleep && K.landAt(W, o.x, o.y) === id, day = hour > 5.5 && hour < 13.5, tw = a.desires.travel || 0;
  if (id === W.homeLand) { if (W.horizon && fit && day && tw > 0.5 && K.canVoyage(W, a)) add('odyssey', tw * (0.75 + tr.open * 0.6), 'there is more world out there'); return; }
  var days = (t - (a.landT || t)) / K.DAY, away = (t - (W.leftT || t)) / K.DAY, small = K.landSmall(W, id), raft = K.canVoyage(W, a);
  // when a land is too hard on them, the raft is the way out
  var bitter = K.tempAt(W, a.y) < (K.warmEnough(a) ? -13 : -8) && K.latTemp(W, a.y) < -5; if (raft && o && bitter && days > 0.1) add('homeward', 5, 'the cold here never ends');
  var bad = Math.min(n.food + 0.05, n.water + 0.05, n.warmth) < 0.27 || n.health < 0.55 || o && o.down; if (raft && bad && days > 0.12 && o) add('homeward', o.down ? 7 : 6, 'this land is too hard');
  if (raft && fit && (day || small)) {
    if (small ? days > 0.25 : days > 4.5) add('odyssey', small ? 1 + days : 0.3 + (days - 4) * 0.25 + tw * 0.4, small ? 'nothing more on this little island' : 'time to see what is next');
    if (away > 11) add('homeward', 0.35 + (away - 11) * 0.2 + (1 - tr.open) * 0.4, 'thinking of home');
  }
  if (!raft && o && days > 3 && W.structs.some(function (s) { return s.type === 'raft' && K.landAt(W, s.x, s.y) === id; })) { for (var q = 0; q < W.structs.length; q++) { var s = W.structs[q]; if (s.type === 'raft') a.bmS[s.id] = a.bmS[s.id] || { type: 'raft', x: s.x, y: s.y, fuel: 0, t: t }; } }
  if (!small && fit && day && hour < 11 && a.home && K.frontierCount(W, a) < 420 && t - (W.trekT || 0) > K.DAY * 0.8) add('trek', 0.75 + tr.open * 0.5, 'new country beyond the camp');
};
K.travelPlan = function (W, a, g) {
  var o = K.findOther(W, a), id = K.landAt(W, a.x, a.y), L;
  if (g.g === 'reunite') { K.think(a, 'goal_rescue', { x: K.nameOf(W, o) }); return K.planSail(W, a, true, K.landAt(W, o.x, o.y), true); }
  if (g.g === 'homeward') return K.planSail(W, a, false, W.homeLand);
  if (g.g === 'odyssey') { L = K.nextLand(W, a); if (!L) L = W.lands[K.pick(Object.keys(W.been).map(Number).filter(function (q) { return q !== id && q !== W.isletLand; }).concat([id === W.homeLand ? W.isletLand : W.homeLand]))]; if (!L) return null; K.want(a, 'travel', -0.1); return K.planSail(W, a, false, L.id); }
  if (g.g === 'trek') {
    var best = null, bs = -1e9; for (var q = 0; q < 160; q++) { var an = K.rf(0, 6.283), r = K.rf(17, 34), x = Math.round(a.x + Math.cos(an) * r), y = Math.round(a.y + Math.sin(an) * r); if (!K.inb(W, x, y) || !K.walkable(W, x, y) || K.landAt(W, x, y) !== id) continue; var s = 0; for (var e = 0; e < 14; e++) { var p = K.spotNear(W, x, y, 9); if (!a.seen[K.idx(W, p.x, p.y)] && K.landAt(W, p.x, p.y) === id && W.cdist[K.idx(W, p.x, p.y)]) s++; } if (s > bs) { bs = s; best = { x: x, y: y }; } }
    if (!best || bs < 3) return null; var path = K.findPath(W, a.x, a.y, best.x, best.y, true); if (!path) return null;
    W.trekT = W.t; [a, o].forEach(function (p) { p.home = { x: best.x, y: best.y }; p._fcT = -999; });
    if (o.act && o.act.k === 'sail') return null; K.endAct(W, o); o.goal = { g: 'trek', u: 1, why: K.nameOf(W, a) + ' is moving on', t0: W.t }; o.plan = [{ a: 'go', x: best.x, y: best.y, adj: true, explore: 1 }];
    K.log(W, K.nameOf(W, a) + ' and ' + K.nameOf(W, o) + ' pack up and walk on, further into ' + K.landName(W, id) + '.', 'note', a.idn);
    return [{ a: 'go', x: best.x, y: best.y, adj: true, explore: 1 }, { a: 'look', dur: 40 }];
  }
  return null;
};
K.arrive = function (W, act) { // stepping onto a shore
  var id = K.landAt(W, act.to.x, act.to.y), L = W.lands[id], first = !W.been[id], crew = act.crew.map(function (q) { return W.agents[q]; }), lead = crew[0], names = K.listText(crew.map(function (c) { return K.nameOf(W, c); }));
  crew.forEach(function (c) { var old = K.landAt(W, act.from.x, act.from.y); c.homes = c.homes || {}; if (c.home && K.landAt(W, c.home.x, c.home.y) === old) c.homes[old] = c.home; c.home = c.homes[id] || null; c.landT = W.t; c.beasts = {}; c._fcT = -999; c.desires.travel = Math.min(c.desires.travel || 0, 0.25); });
  (act.pets || []).forEach(function (pid) { var an = W.animals.find(function (q) { return q.id === pid; }); if (an) { an.x = an.tx = act.to.x; an.y = an.ty = act.to.y; } });
  if (id === W.homeLand) { W.leftT = null; if (act.long) { K.log(W, names + ' came home. Everything is where they left it.', 'love', lead.idn); crew.forEach(function (c) { K.feel(c, 'joy', 0.7); K.feel(c, 'love', 0.4); K.think(c, 'came_home'); K.remember(W, c, 'home', 'After all that sea, there was our own island, waiting.', 0.95, 0.85, { core: 1, subj: 'coming home' }); }); } return; }
  if (!first) { K.log(W, names + ' landed on ' + K.landName(W, id) + ' again.', 'note'); return; }
  var b = W.been[id] = { t: W.t, by: lead.idn }; K.wakeLand(W, act.to.x, act.to.y, 26); if (L.kind !== 'isle') { b.n = K.cap(K.inventWord(lead, 'z_land' + id)); }
  var n = Object.keys(W.been).length - 2; W.landsN = n;
  K.log(W, names + ' stepped onto ' + (K.LAND_DESC[L.kind] || 'new land') + '. ' + (b.n ? 'They call it ' + b.n + '.' : 'Nobody has ever left a footprint here.'), 'discovery', lead.idn);
  crew.forEach(function (c) { K.think(c, 'new_land'); K.feel(c, 'wonder', 0.9); K.feel(c, 'joy', 0.4); c.needs.novelty = 1; c.needs.fun = Math.min(1, c.needs.fun + 0.3); c.emote = { k: 'spark', t: W.t }; K.remember(W, c, 'voyage', 'We crossed the open sea and found ' + (K.LAND_DESC[L.kind] || 'new land') + (b.n ? '. We call it ' + b.n : '') + '.', 0.9, 0.95, { core: 1, subj: b.n || 'the little island' }); });
  if (K.onBig) K.onBig('voyage', lead);
};

// ---- the wonders, and the trail
K.LM = {
  lm_ice: ['an arch of blue ice', 'An arch of ice, blue all the way through, taller than any tree. The wind sings in it.'],
  lm_bones: ['the bones of something enormous', 'Ribs as tall as trees, curving out of the ground. Whatever it was, it was bigger than their whole camp.'],
  lm_faces: ['stone faces', 'Three great stone faces look out at the horizon. Somebody carved them. Moss has grown over their eyes.'],
  lm_arch: ['a stone arch', 'The rock has worn into a doorway with nothing on the other side but more sky.'],
  lm_tree: ['the oldest tree', 'One tree, so wide that ten people could not hold hands around it.'],
  lm_steps: ['steps going up', 'Under the vines there are steps. They go up, and up, and stop at nothing.'],
  lm_oldring: ['an old ring of stones', 'A ring of standing stones, half fallen. It is just like something they would build.'],
  lm_spring: ['a warm pool', 'The ground breathes steam, and the water in the pool is as warm as a bath.'],
  lm_star: ['a fallen star', 'A black stone, still faintly humming, at the bottom of a perfectly round hole. It fell from the sky.'],
  lm_boat: ['an old broken raft', 'A raft, split and grey with salt. It is not theirs.'],
  lm_light: ['the other tower', 'A tower with a fire on top. The fire is burning. Two cups sit beside it, still warm. There is nobody here.']
};
for (var _lm in K.LM) { K.OBJ_NAMES[_lm] = K.LM[_lm][0].replace(/^(an?|the) /, ''); K.SOURCES[_lm] = []; K.BLOCKS[_lm] = 1; }
K.TRAIL = [
  'Scratched low down, where a hand would rest: two marks, side by side. They were here too.',
  'Two marks, and beside them a third, very small.',
  'The ashes of a camp, long cold. In them, a tiny shoe made of bark.',
  'Four marks now. The smallest one is wearing a crown of flowers.',
  'A drawing of an island. There is a pond, and a hill of rocks. It is their own island, seen from the sea.',
  'Rows of small lines, counting days. Beside every sixth row, a flower. They were happy here.',
  'An arrow, cut deep, pointing out to sea. Under it, a tower with a fire on top.',
  'More marks than they can count. Not two people any more. A whole family of marks, holding hands.'
];
K.LIGHT_END = 'On the wall of the tower somebody has drawn two people, a pond, and a light. It is them. Under it, an arrow points on around the world.';
K.marvel = function (W, a, i) {
  var m = W.lms.find(function (q) { return q.y * W.w + q.x === i; }); if (!m || W.lmSeen[i]) return; var D = K.LM[m.k], o = K.findOther(W, a); W.lmSeen[i] = { t: W.t, by: a.idn };
  K.log(W, D[1], 'wonder', a.idn); [a, o].forEach(function (p) { if (p.down || p !== a && K.dist(p.x, p.y, a.x, a.y) > 12) return; K.feel(p, 'wonder', 1); p.needs.novelty = 1; K.fun(p, 0.4, 0.4); p.emote = { k: '!', t: W.t }; K.remember(W, p, 'marvel', 'We found ' + D[0] + ' in ' + K.landName(W, m.l) + '.', 0.8, 0.95, { core: 1, subj: D[0] }); });
  a.thoughts.push({ t: W.t, text: D[1], k: 'marvel' });
  if (m.k === 'lm_spring') a.needs.warmth = 1;
  var tx = m.k === 'lm_light' ? K.LIGHT_END : K.TRAIL[W.trail || 0]; if (tx && m.k !== 'lm_star') { if (m.k !== 'lm_light') W.trail = (W.trail || 0) + 1; K.log(W, tx, 'wonder', a.idn); K.remember(W, a, 'ruin', tx, 0.6, 0.95, { core: 1, subj: 'the ones who went before' }); }
  if (K.onBig) K.onBig('voyage', a);
};
// what is met out on open water
K.SEASIGHT = [
  ['whale', 'Something bigger than the raft rises out of the sea, breathes, looks at them, and goes down again.', 'something huge that breathed in the sea'], ['dolphin', 'Quick grey shapes race alongside the raft, leaping, for no reason but joy.', 'the leaping ones'],
  ['glowsea', 'At night every stroke of the paddle lights the water blue.', 'the sea that lit up'], ['birds', 'A line of birds crosses the whole sky, all going one way. There must be land that way.', 'the birds that knew the way'], ['ice', 'A white mountain floats by, silent and cold.', 'the floating mountain']
];
K.atSea = function (W, a, act) {
  var x = Math.round(a.x), y = Math.round(a.y); act.crew.forEach(function (id) { var c = W.agents[id], cn = c.needs; if (act.long) { cn.water = Math.max(cn.water, 0.3); cn.food = Math.max(cn.food, 0.22); cn.warmth = Math.max(cn.warmth, 0.25); cn.health = Math.max(cn.health, 0.12); } c.x = K.clamp(c.x, 0, W.w - 1); if ((act.t + id * 4) % 8 === 0) K.seeAround(W, c, 7); }); if (act.t % 16 === 0) K.wakeLand(W, x, y, 14);
  if (act.t % 60 || !act.long || !K.chance(0.2)) return; var ni = K.isNight(W.t), S = K.SEASIGHT.filter(function (s) { return s[0] === 'glowsea' ? ni : s[0] === 'ice' ? K.latTemp(W, y) < -6 : !ni; }).filter(function (s) { return !W.once || !W.once['sea_' + s[0]]; })[0]; if (!S) return;
  K.once(W, 'sea_' + S[0]); K.log(W, S[1], 'wonder', a.idn); act.crew.forEach(function (id) { var c = W.agents[id]; K.feel(c, 'wonder', 0.8); K.fun(c, 0.3, 0.4); K.remember(W, c, 'sea', S[1], 0.7, 0.85, { core: 1, subj: S[2] }); });
};
K.seeAround = function (W, a, R) { var ax = Math.round(a.x), ay = Math.round(a.y); for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R && K.inb(W, ax + dx, ay + dy)) { var i = (ay + dy) * W.w + ax + dx; if (!a.seen[i]) a.seen[i] = 1; } };
K.LIFE_MARVEL = 1;
// the world keeps itself tidy: camps left behind fall in, far animals and stale memories fade
K.globeTick = function (W) {
  var t = W.t;
  if (t % 8 === 0) W.agents.forEach(function (a) { if (!a.asleep) K.wakeLand(W, Math.round(a.x), Math.round(a.y), 20); });
  // nobody is ever left standing in the sea
  if (t % 40 === 0) W.agents.forEach(function (a) { if (a.act && (a.act.k === 'sail' || a.act.k === 'lact') || W.agents.some(function (b) { return b.act && b.act.k === 'sail' && b.act.crew && b.act.crew.indexOf(a.idn) >= 0; }) || K.walkable(W, Math.round(a.x), Math.round(a.y))) return; var q = K.bankOf(W, a.x, a.y); a.x = q.x; a.y = q.y; a.path = null; W.structs.forEach(function (s) { if (s.sx != null) { delete s.sx; delete s.sy; var rq = K.nearTile(W, a.x, a.y, 12, function (i, x, y) { return W.ter[i] === K.T.SAND && K.coastal(W, x, y); }) || q; s.x = rq.x; s.y = rq.y; W.agents.forEach(function (b) { b.bmS[s.id] = { type: 'raft', x: s.x, y: s.y, fuel: 0, t: t }; }); } }); });
  if (t % 400) return;
  if (!K.parted(W)) W.partT = null;
  else if (W.partT == null) W.partT = t;
  else if (t - W.partT > K.DAY && !W.structs.some(function (s) { return s.type === 'raft' && W.agents.some(function (a) { return K.sameLand(W, s.x, s.y, a.x, a.y); }); })) { // no raft on either shore: the sea brings one in
    var pa = W.agents[0], rf = W.structs.find(function (s) { return s.type === 'raft'; }) || K.addStruct(W, 'raft', 0, 0, 0), sh = K.landing(W, W.lands[K.landAt(W, pa.x, pa.y)], pa.x, pa.y);
    if (sh) { rf.x = sh.x; rf.y = sh.y; pa.bmS[rf.id] = { type: 'raft', x: sh.x, y: sh.y, fuel: 0, t: t }; K.log(W, 'The tide has carried a raft up onto the sand.', 'hope'); }
  }
  if (!W.horizon && W.isletReached && W.agents.some(function (a) { return a.known.isletVisited; }) && !W.agents.some(function (a) { return a.act && a.act.k === 'sail'; })) {
    W.horizon = t; K.log(W, 'From the far island they could see it: more land, low and blue, along the edge of the sea. And past that, more. The world does not end here.', 'wonder'); W.agents.forEach(function (a) { K.want(a, 'travel', 0.35); K.think(a, 'horizon'); K.remember(W, a, 'horizon', 'There is more land beyond the far island. The world goes on and on.', 0.8, 0.95, { core: 1, subj: 'the edge of the sea' }); });
  }
  if (W.horizon) W.agents.forEach(function (a) { if (!a.asleep && K.isHome(W, a) && t - (a.landT || 0) > K.DAY * 2) K.want(a, 'travel', 0.05 + a.traits.open * 0.06); }); // the rest of the world does not let go
  var far = function (x, y) { return W.agents.every(function (a) { return K.dist(a.x, a.y, x, y) > 55; }); };
  if (t % 1200 === 0) {
    W.animals = W.animals.filter(function (an) { return an.tame != null || K.inPatch(W, an.x, an.y) || !far(an.x, an.y) || K.chance(0.9); });
    W.structs = W.structs.filter(function (s) { return s.type === 'raft' || s.type === 'work' || K.landAt(W, s.x, s.y) === W.homeLand || t - s.t < K.DAY * 24 || !far(s.x, s.y); });
    W.agents.forEach(function (a) { var ks = Object.keys(a.bm); if (ks.length > 2200) ks.forEach(function (k) { var x = k % W.w, y = (k / W.w) | 0; if (K.dist(x, y, a.x, a.y) > 48) delete a.bm[k]; }); for (var g in a.bmG) if (K.dist(g % W.w, (g / W.w) | 0, a.x, a.y) > 60) delete a.bmG[g]; for (var b in a.bad) if (t - a.bad[b] > 800) delete a.bad[b]; });
  }
};

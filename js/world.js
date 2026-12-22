'use strict';
// Kith — the tiny island: terrain, plants, weather, animals, fire, time.

K.T = { DEEP: 0, SEA: 1, SAND: 2, GRASS: 3, MEADOW: 4, FOREST: 5, ROCK: 6, CLAY: 7, FRESH: 8, MARSH: 9, SOIL: 10, PATH: 11, BURNT: 12, STREAM: 13 };
K.TNAME = ['deep sea', 'sea', 'sand', 'grass', 'meadow', 'woods', 'rocky ground', 'clay bank', 'pond', 'marsh', 'tilled soil', 'path', 'burnt ground', 'stream'];
K.TSPEED = [0, 0, .85, 1, .95, .8, .85, .8, 0, .6, .9, 1.25, .95, .55];
K.ZONES = ['beach', 'woods', 'rocks', 'pond', 'meadow', 'heath', 'islet', 'stream'];

K.idx = function (W, x, y) { return y * W.w + x; };
K.inb = function (W, x, y) { return x >= 0 && y >= 0 && x < W.w && y < W.h; };
K.ter = function (W, x, y) { return K.inb(W, x, y) ? W.ter[y * W.w + x] : 0; };
K.objAt = function (W, x, y) { return K.inb(W, x, y) ? W.obj[y * W.w + x] : null; };
K.walkable = function (W, x, y) {
  if (!K.inb(W, x, y)) return false;
  var i = y * W.w + x, t = W.ter[i];
  if (K.TSPEED[t] <= 0) return false;
  var o = W.obj[i]; if (o && K.BLOCKS[o.k]) return false;
  return true;
};
K.isFresh = function (W, x, y) { var t = K.ter(W, x, y); return t === K.T.SNOW || t === K.T.FRESH || t === K.T.STREAM; };
K.isSea = function (W, x, y) { var t = K.ter(W, x, y); return t === K.T.SEA || t === K.T.DEEP; };
K.isWater = function (W, x, y) { var t = K.ter(W, x, y); return t === K.T.SEA || t === K.T.DEEP || t === K.T.FRESH || t === K.T.STREAM; };
K.onIslet = function (W, x, y) { return K.inb(W, x, y) && W.zone[y * W.w + x] === 6; };
K.zoneName = function (W, x, y) { return K.ZONES[W.zone[K.idx(W, Math.round(x), Math.round(y))]] || 'heath'; };
K.BIGKIND = { start: 1, discovery: 1, name: 1, word: 1, hope: 1, wonder: 1, love: 1 };
K.log = function (W, text, kind, who) {
  W.log.push({ t: W.t, text: text, kind: kind || 'note', who: who == null ? -1 : who });
  if (W.log.length > 400) W.log.splice(0, W.log.length - 400);
  if (K.BIGKIND[kind]) { W.miles = W.miles || []; W.miles.push(W.log[W.log.length - 1]); if (W.miles.length > 260) W.miles.splice(20, 1); } // the big moments are never forgotten
  if (K.onLog) K.onLog(W.log[W.log.length - 1]);
};
K.event = function (W, k, x, y, data) {
  var e = { id: ++W.evId, k: k, x: x, y: y, t: W.t, data: data || {} };
  W.ev.push(e);
  return e;
};
K.fx = function (W, k, x, y, extra) { if (!W.fx) W.fx = []; var f = { k: k, x: x, y: y, t: W.t, rt: Date.now() }; for (var q in extra) f[q] = extra[q]; W.fx.push(f); };

// a fresh island, already set into its world
K.newWorld = function (seed) { return K.globalize(K.newPatch(seed)); };
K.newPatch = function (seed) {
  seed = seed || (Date.now() % 1000000) + 7;
  K.rs = seed; K.noiseSeed = seed % 9973;
  var w = 44, h = 44, N = w * h;
  var W = {
    v: 1, seed: seed, t: Math.floor(K.DAY * 0.27), w: w, h: h,
    ter: new Uint8Array(N), zone: new Uint8Array(N), wear: new Float32Array(N), obj: new Array(N).fill(null),
    gi: {}, structs: [], nid: 1, animals: [], ev: [], evId: 0, log: [], fx: [], seedlings: [],
    weather: { k: 'clear', until: 900 }, temp: 15, poison: K.pick(['berry_red', 'berry_blue', 'berry_gold']),
    gifts: 3, giftDay: 1, agents: [], convo: null, stats: { discoveries: 0 }, lastSeason: 0
  };
  K.genTerrain(W);
  K.genObjects(W);
  K.genAnimals(W);
  return W;
};

K.genTerrain = function (W) {
  var T = K.T, w = W.w, h = W.h, x, y, i;
  var cx = 19 + K.rf(-1, 1), cy = 25 + K.rf(-1, 1), R = 14.2;
  var ix = 37, iy = 7, IR = 3.3;
  W.islet = { x: ix, y: iy };
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x;
    var d = K.dist(x, y, cx, cy) / (R * (0.82 + 0.36 * K.fbm(x * 0.16, y * 0.16)));
    var di = K.dist(x, y, ix, iy) / (IR * (0.85 + 0.3 * K.fbm(x * 0.3 + 50, y * 0.3)));
    if (d < 1) W.ter[i] = T.GRASS;
    else if (di < 1) { W.ter[i] = T.GRASS; W.zone[i] = 6; }
    else W.ter[i] = T.DEEP;
  }
  // coast distance by BFS
  var cd = new Int16Array(w * h).fill(99), q = [];
  for (i = 0; i < w * h; i++) if (W.ter[i] === T.DEEP) { cd[i] = 0; q.push(i); }
  for (var qi = 0; qi < q.length; qi++) {
    var c = q[qi], qx = c % w, qy = (c / w) | 0;
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) {
      var nx = qx + o[0], ny = qy + o[1]; if (!K.inb(W, nx, ny)) return;
      var ni = ny * w + nx; if (cd[ni] > cd[c] + 1) { cd[ni] = cd[c] + 1; q.push(ni); }
    });
  }
  W._cd = cd;
  for (i = 0; i < w * h; i++) {
    if (W.ter[i] === T.DEEP) {
      // shallow sea near land
      x = i % w; y = (i / w) | 0;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
        var t2 = K.ter(W, x + dx, y + dy); if (t2 !== T.DEEP && t2 !== T.SEA && Math.abs(dx) + Math.abs(dy) <= 3) W.ter[i] = T.SEA;
      }
    } else if (cd[i] <= 1 || (cd[i] === 2 && K.hash2(i, 3) < 0.45)) W.ter[i] = T.SAND;
  }
  // rocky hill, opposite-ish side from islet
  var ang = K.rf(1.6, 3.6), rx = Math.round(cx + Math.cos(ang) * R * 0.45), ry = Math.round(cy + Math.sin(ang) * R * 0.45);
  W.rocks = { x: rx, y: ry };
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; if (W.ter[i] !== T.GRASS || W.zone[i] === 6) continue;
    if (K.dist(x, y, rx, ry) < 4.3 + 1.5 * K.noise(x * 0.5, y * 0.5)) W.ter[i] = T.ROCK;
  }
  // pond
  var best = null, bs = -1;
  for (var tries = 0; tries < 300; tries++) {
    x = K.ri(4, w - 5); y = K.ri(4, h - 5); i = y * w + x;
    if (W.ter[i] !== T.GRASS || W.zone[i] === 6 || cd[i] < 5) continue;
    var s = cd[i] + K.dist(x, y, rx, ry) * 0.4 - Math.abs(K.dist(x, y, cx, cy) - 4) * 0.6;
    if (s > bs) { bs = s; best = [x, y]; }
  }
  if (!best) best = [Math.round(cx), Math.round(cy)];
  W.pond = { x: best[0], y: best[1] };
  for (y = best[1] - 3; y <= best[1] + 3; y++) for (x = best[0] - 3; x <= best[0] + 3; x++) {
    if (!K.inb(W, x, y)) continue; i = y * w + x;
    var dd = K.dist(x, y, best[0], best[1]) + K.noise(x * 0.8, y * 0.8) * 0.8;
    if (dd < 1.9) W.ter[i] = T.FRESH;
    else if (dd < 2.9 && W.ter[i] !== T.SAND) W.ter[i] = T.MARSH;
  }
  // Coast distance acts as a simple downhill gradient from pond to sea.
  x = best[0]; y = best[1];
  var dir = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (var steps = 0; steps < 40; steps++) {
    var bestN = null, bv = 999;
    dir.forEach(function (o) {
      var nx = x + o[0], ny = y + o[1]; if (!K.inb(W, nx, ny)) return;
      if (cd[ny * w + nx] >= cd[y * w + x]) return;
      var v = cd[ny * w + nx] + K.hash2(nx * 7, ny * 3) * 0.9;
      if (v < bv) { bv = v; bestN = [nx, ny]; }
    });
    if (!bestN) break;
    x = bestN[0]; y = bestN[1]; i = y * w + x;
    var tt = W.ter[i];
    if (tt === T.SEA || tt === T.DEEP) break;
    if (tt !== T.FRESH) W.ter[i] = T.STREAM;
    // banks
    dir.forEach(function (o) {
      var bx = x + o[0], by = y + o[1]; if (!K.inb(W, bx, by)) return; var bi = by * w + bx;
      if (W.ter[bi] === T.GRASS && K.hash2(bx, by * 5) < 0.3) W.ter[bi] = T.CLAY;
      else if (W.ter[bi] === T.GRASS && K.hash2(bx * 3, by) < 0.35) W.ter[bi] = T.MARSH;
    });
  }
  // guarantee clay near the pond
  var clayCount = 0; for (i = 0; i < w * h; i++) if (W.ter[i] === T.CLAY) clayCount++;
  for (var k2 = 0; clayCount < 4 && k2 < 200; k2++) {
    x = best[0] + K.ri(-4, 4); y = best[1] + K.ri(-4, 4); i = y * w + x;
    if (K.inb(W, x, y) && (W.ter[i] === T.GRASS || W.ter[i] === T.MARSH)) { W.ter[i] = T.CLAY; clayCount++; }
  }
  // woods & meadow
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; if (W.ter[i] !== T.GRASS) continue;
    if (W.zone[i] === 6) { if (cd[i] >= 2) W.ter[i] = T.FOREST; continue; }
    var f = K.fbm(x * 0.13 + 20, y * 0.13 + 9), m = K.fbm(x * 0.17 + 80, y * 0.17 + 40);
    if (f > 0.56) W.ter[i] = T.FOREST;
    else if (m > 0.6) W.ter[i] = T.MEADOW;
  }
  // islet rock patch
  W.ter[(iy) * w + ix + 1] = T.ROCK; W.ter[(iy - 1) * w + ix + 1] = T.ROCK;
  // zones
  for (i = 0; i < w * h; i++) {
    if (W.zone[i] === 6) continue;
    var t3 = W.ter[i]; x = i % w; y = (i / w) | 0;
    var z = 5;
    if (t3 === T.SAND) z = 0; else if (t3 === T.FOREST) z = 1; else if (t3 === T.ROCK) z = 2;
    else if (t3 === T.MEADOW) z = 4; else if (t3 === T.STREAM) z = 7;
    if (K.dist(x, y, best[0], best[1]) < 3.6) z = 3;
    if (t3 === T.DEEP || t3 === T.SEA) z = 0;
    W.zone[i] = z;
  }
};

K.setObj = function (W, x, y, k, extra) {
  var r = K.REGROW[k];
  var o = { k: k, n: r ? r[0] : 1, f: r && r[3] ? Math.floor(r[1] * (r[3][0] > 0 ? 0.8 : 0.3)) : 0, age: 0 };
  if (k === 'stones') o.n = K.ri(2, 3), o.f = K.chance(0.25) ? 1 : 0;
  for (var q in extra) o[q] = extra[q];
  W.obj[K.idx(W, x, y)] = o;
  return o;
};

K.genObjects = function (W) {
  var T = K.T, w = W.w, h = W.h, x, y, i, r;
  var berryKinds = ['bush_red', 'bush_blue', 'bush_gold'];
  for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
    i = y * w + x; var t = W.ter[i], isl = W.zone[i] === 6; r = K.rand();
    if (isl) {
      if (t === T.FOREST) { if (r < 0.35) K.setObj(W, x, y, 'tree_palm'); else if (r < 0.45) K.setObj(W, x, y, 'glowcap'); }
      else if (t === T.SAND) { if (r < 0.12) K.setObj(W, x, y, 'tree_palm'); else if (r < 0.2) K.setObj(W, x, y, 'shells'); }
      continue;
    }
    if (t === T.FOREST) {
      if (r < 0.42) K.setObj(W, x, y, K.chance(0.6) ? 'tree_oak' : 'tree_pine');
      else if (r < 0.48) K.setObj(W, x, y, 'vines');
      else if (r < 0.52) K.setObj(W, x, y, K.chance(0.65) ? 'mushroom' : 'mushroom_spot');
      else if (r < 0.545) K.setObj(W, x, y, 'herb_mint');
    } else if (t === T.GRASS) {
      if (r < 0.2) K.setObj(W, x, y, 'tallgrass');
      else if (r < 0.245) K.setObj(W, x, y, K.pick(berryKinds));
      else if (r < 0.27) K.setObj(W, x, y, 'stones');
      else if (r < 0.30) K.setObj(W, x, y, 'flowers');
      else if (r < 0.325) K.setObj(W, x, y, 'tree_oak');
    } else if (t === T.MEADOW) {
      if (r < 0.22) K.setObj(W, x, y, 'flowers');
      else if (r < 0.34) K.setObj(W, x, y, 'grain');
      else if (r < 0.38) K.setObj(W, x, y, 'herb_yarrow');
      else if (r < 0.48) K.setObj(W, x, y, 'tallgrass');
    } else if (t === T.ROCK) {
      if (r < 0.18) K.setObj(W, x, y, 'rock_big');
      else if (r < 0.32) K.setObj(W, x, y, 'stones');
      else if (r < 0.37) K.setObj(W, x, y, 'flint_node');
    } else if (t === T.SAND) {
      var nearSea = K.isSea(W, x + 1, y) || K.isSea(W, x - 1, y) || K.isSea(W, x, y + 1) || K.isSea(W, x, y - 1);
      if (r < 0.06) K.setObj(W, x, y, 'shells');
      else if (r < 0.1) K.setObj(W, x, y, 'driftwood');
      else if (nearSea && r < 0.18) K.setObj(W, x, y, 'seaweed');
    } else if (t === T.MARSH) {
      if (r < 0.55) K.setObj(W, x, y, 'reeds');
    }
  }
  var self = this;
  function ensure(k, terr, count, filter) {
    var have = 0; for (i = 0; i < w * h; i++) if (W.obj[i] && W.obj[i].k === k) have++;
    for (var tries = 0; have < count && tries < 3000; tries++) {
      x = K.ri(1, w - 2); y = K.ri(1, h - 2); i = y * w + x;
      if (terr.indexOf(W.ter[i]) < 0 || W.obj[i]) continue;
      if (filter && !filter(x, y, i)) continue;
      K.setObj(W, x, y, k); have++;
    }
  }
  var main = function (x, y, i) { return W.zone[i] !== 6; }, isl = function (x, y, i) { return W.zone[i] === 6; };
  ensure('flint_node', [T.ROCK], 4, main);
  ensure('copper_vein', [T.ROCK], 3, main);
  ensure('reeds', [T.MARSH, T.CLAY], 6, main);
  berryKinds.forEach(function (b) { ensure(b, [T.GRASS, T.MEADOW], 4, main); });
  ensure('herb_yarrow', [T.MEADOW, T.GRASS], 3, main);
  ensure('herb_mint', [T.FOREST, T.GRASS], 3, main);
  ensure('grain', [T.MEADOW, T.GRASS], 6, main);
  ensure('vines', [T.FOREST], 4, main);
  ensure('stones', [T.GRASS, T.SAND, T.ROCK], 14, main);
  ensure('tallgrass', [T.GRASS, T.MEADOW], 30, main);
  ensure('beehive', [T.FOREST], 1, main);
  ensure('nest', [T.FOREST, T.GRASS], 3, main);
  ensure('mushroom_spot', [T.FOREST], 3, main);
  ensure('mushroom', [T.FOREST], 4, main);
  ensure('obsidian', [T.ROCK], 2, isl);
  ensure('glowcap', [T.FOREST], 3, isl);
  ensure('oysters', [T.SAND], 2, isl);
  ensure('ruin', [T.FOREST, T.SAND], 1, isl);
  // apple grove
  for (var tries = 0; tries < 400; tries++) {
    x = K.ri(3, w - 4); y = K.ri(3, h - 4); i = y * w + x;
    if (W.ter[i] !== T.GRASS || W.zone[i] === 6) continue;
    var placed = 0;
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
      var gi = (y + dy) * w + x + dx;
      if (placed < 4 && W.ter[gi] === T.GRASS && !W.obj[gi] && K.chance(0.35)) { K.setObj(W, x + dx, y + dy, 'tree_fruit'); placed++; }
    }
    if (placed >= 2) break;
  }
  // clear a little spawn clearing
  var sp = K.findSpawn(W);
  W.spawn = sp;
  for (var cy2 = sp.y - 1; cy2 <= sp.y + 1; cy2++) for (var cx2 = sp.x - 1; cx2 <= sp.x + 1; cx2++) {
    var ci = cy2 * w + cx2; if (W.obj[ci] && K.BLOCKS[W.obj[ci].k]) W.obj[ci] = null;
  }
};

K.findSpawn = function (W) {
  var best = null, bs = -1e9;
  for (var y = 2; y < W.h - 2; y++) for (var x = 2; x < W.w - 2; x++) {
    var i = y * W.w + x; if (W.zone[i] === 6 || W.zone[i + 1] === 6 || W.ter[i] !== K.T.GRASS || K.TSPEED[W.ter[i + 1]] <= 0) continue;
    var dp = K.dist(x, y, W.pond.x, W.pond.y);
    var s = -Math.abs(dp - 7) + K.hash2(x, y) * 2;
    if (s > bs) { bs = s; best = { x: x, y: y }; }
  }
  return best || { x: 20, y: 22 };
};

K.genAnimals = function (W) {
  var w = W.w, h = W.h;
  function spawn(k, terr, n, isl) {
    for (var tries = 0; n > 0 && tries < 2000; tries++) {
      var x = K.ri(1, w - 2), y = K.ri(1, h - 2), i = y * w + x;
      if (terr.indexOf(W.ter[i]) < 0) continue;
      if (!isl && W.zone[i] === 6) continue;
      if (k === 'fish' && !K.nearLand(W, x, y, 3)) continue;
      W.animals.push({ id: W.nid++, k: k, x: x, y: y, tx: x, ty: y, t: K.ri(0, 30) }); n--;
    }
  }
  spawn('rabbit', [K.T.GRASS, K.T.MEADOW], 5);
  spawn('fish', [K.T.SEA, K.T.FRESH], 14, true);
  spawn('crab', [K.T.SAND], 4);
};
K.nearLand = function (W, x, y, r) {
  for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) if (K.walkable(W, x + dx, y + dy)) return true;
  return false;
};

// ---- ground items
K.dropItem = function (W, x, y, it) {
  var i = K.idx(W, Math.round(x), Math.round(y));
  it.gt = W.t;
  (W.gi[i] = W.gi[i] || []).push(it);
};
K.groundAt = function (W, x, y) { return W.gi[K.idx(W, x, y)] || []; };
K.takeGround = function (W, x, y, spec) {
  var i = K.idx(W, x, y), arr = W.gi[i]; if (!arr) return null;
  for (var j = 0; j < arr.length; j++) if (K.matches(arr[j].id, spec)) { var it = arr.splice(j, 1)[0]; if (!arr.length) delete W.gi[i]; return it; }
  return null;
};
K.newItem = function (W, id, d) { var it = { id: id, b: W.t }; if (d) it.d = d; return it; };

// ---- structures
K.structAt = function (W, x, y) { for (var i = 0; i < W.structs.length; i++) { var s = W.structs[i]; if (s.x === x && s.y === y) return s; } return null; };
K.addStruct = function (W, type, x, y, by) {
  var s = { id: W.nid++, type: type, x: x, y: y, by: by, t: W.t };
  W.built = W.built || {}; if (!W.built[type]) W.built[type] = { t: W.t, by: by };
  if (type === 'fire' || type === 'kiln') s.fuel = 0.6;
  if (K.STRUCTS[type].roof) s.roofHealth = 1;
  if (type === 'cistern') s.water = 0;
  if (type === 'cache') s.inv = [];
  if (type === 'shrine') s.inv = [];
  W.structs.push(s);
  return s;
};
K.structsOf = function (W, type) { return W.structs.filter(function (s) { return s.type === type; }); };
K.isLit = function (s) { return (s.type === 'fire' || s.type === 'kiln') && s.fuel > 0; };
K.stationsNear = function (W, x, y, r) {
  r = r || 1.6; var out = [];
  W.structs.forEach(function (s) {
    if (K.dist(s.x, s.y, x, y) > r) return;
    var d = K.STRUCTS[s.type]; if (!d.station) return;
    if ((s.type === 'fire' || s.type === 'kiln') && !(s.fuel > 0)) return;
    d.station.forEach(function (st) { if (out.indexOf(st) < 0) out.push(st); });
  });
  return out;
};
K.fuelValue = function (id) { return { stick: .12, log: .45, charcoal: .55, grass: .04, bark: .06, reed: .04, leaf: .02 }[id] || 0; };
K.roofAt = function (W, x, y) {
  for (var i = 0; i < W.structs.length; i++) { var s = W.structs[i]; if (K.STRUCTS[s.type].roof && (s.roofHealth == null || s.roofHealth >= 0.45) && Math.abs(s.x - x) < 0.6 && Math.abs(s.y - y) < 0.6) return s; }
  return null;
};
K.buildable = function (W, x, y, type) {
  if (!K.walkable(W, x, y) || K.structAt(W, x, y) || K.objAt(W, x, y)) return false;
  var t = K.ter(W, x, y);
  if (type === 'raft') {
    return t === K.T.SAND && (K.isSea(W, x + 1, y) || K.isSea(W, x - 1, y) ||
      K.isSea(W, x, y + 1) || K.isSea(W, x, y - 1));
  }
  return t !== K.T.MARSH && t !== K.T.STREAM;
};
// find a free buildable tile near (x,y)
K.freeTileNear = function (W, x, y, maxR, avoid) {
  x = Math.round(x); y = Math.round(y);
  for (var r = 0; r <= (maxR || 5); r++) {
    var cands = [];
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      var nx = x + dx, ny = y + dy;
      if (!K.buildable(W, nx, ny)) continue;
      if (avoid && avoid(nx, ny)) continue;
      cands.push([nx, ny]);
    }
    if (cands.length) return K.pick(cands);
  }
  return null;
};

// ---- pathfinding (A*, 8-way)
K.findPath = function (W, sx, sy, gx, gy, adj, maxLen) {
  sx = Math.round(sx); sy = Math.round(sy); gx = Math.round(gx); gy = Math.round(gy);
  var w = W.w, N = w * W.h;
  if (sx === gx && sy === gy) return [];
  if (adj && Math.max(Math.abs(sx - gx), Math.abs(sy - gy)) <= 1) return [];
  var g = K._pg && K._pg.length === N ? K._pg : (K._pg = new Float32Array(N)), came = K._pc && K._pc.length === N ? K._pc : (K._pc = new Int32Array(N)), closed = K._pcl && K._pcl.length === N ? K._pcl : (K._pcl = new Uint8Array(N));
  // only the part of the world between here and there is looked at, so a big world costs no more than a small one
  var ex = Math.max(18, Math.min(44, Math.abs(sx - gx) * 0.6 + Math.abs(sy - gy) * 0.6)) | 0, bx0 = Math.max(0, Math.min(sx, gx) - ex), bx1 = Math.min(w - 1, Math.max(sx, gx) + ex), by0 = Math.max(0, Math.min(sy, gy) - ex), by1 = Math.min(W.h - 1, Math.max(sy, gy) + ex);
  if (K.inPatch(W, sx, sy) && K.inPatch(W, gx, gy)) { bx0 = W.patch.x; by0 = W.patch.y; bx1 = bx0 + W.patch.w - 1; by1 = by0 + W.patch.h - 1; }
  if ((bx1 - bx0) * (by1 - by0) > 30000 || sx < bx0 || sx > bx1 || sy < by0 || sy > by1) return null;
  for (var fy = by0; fy <= by1; fy++) { g.fill(1e9, fy * w + bx0, fy * w + bx1 + 1); came.fill(-1, fy * w + bx0, fy * w + bx1 + 1); closed.fill(0, fy * w + bx0, fy * w + bx1 + 1); }
  var heap = [], si = sy * w + sx;
  g[si] = 0; heap.push([K.dist(sx, sy, gx, gy), si]);
  var push = function (n) { heap.push(n); var c = heap.length - 1; while (c > 0) { var p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; var t = heap[p]; heap[p] = heap[c]; heap[c] = t; c = p; } };
  var pop = function () { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var c = 0; for (;;) { var l = c * 2 + 1, r = l + 1, m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; var t = heap[m]; heap[m] = heap[c]; heap[c] = t; c = m; } } return top; };
  var goalWalk = K.walkable(W, gx, gy);
  var found = -1, nodes = 0, tr = W.worn; // a worn path is easier going
  while (heap.length && nodes < 9000) {
    var cur = pop()[1]; if (closed[cur]) continue; closed[cur] = 1; nodes++;
    var cx = cur % w, cy = (cur / w) | 0;
    if ((cx === gx && cy === gy) || ((adj || !goalWalk) && Math.max(Math.abs(cx - gx), Math.abs(cy - gy)) <= 1)) { found = cur; break; }
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      var nx = cx + dx, ny = cy + dy;
      if (nx < bx0 || nx > bx1 || ny < by0 || ny > by1 || !K.walkable(W, nx, ny)) continue;
      if (dx && dy && (!K.walkable(W, cx + dx, cy) || !K.walkable(W, cx, cy + dy))) continue;
      var ni = ny * w + nx; if (closed[ni]) continue;
      var sp = K.TSPEED[W.ter[ni]] || 0.5;
      var cost = g[cur] + (dx && dy ? 1.414 : 1) / sp * (tr && tr[ni] >= 4 ? 0.72 : 1);
      if (cost < g[ni]) { g[ni] = cost; came[ni] = cur; push([cost + K.dist(nx, ny, gx, gy), ni]); }
    }
  }
  if (found < 0) return null;
  var path = [];
  for (var c2 = found; c2 !== si && c2 >= 0; c2 = came[c2]) path.push([c2 % w, (c2 / w) | 0]);
  path.reverse();
  if (maxLen && path.length > maxLen) return null;
  return path;
};
K.reachable = function (W, sx, sy, gx, gy) { return !!K.findPath(W, sx, sy, gx, gy, true); };

// ---- time & weather
K.WEATHER = [
  { clear: .45, cloudy: .25, rain: .2, storm: .05, fog: .05 },
  { clear: .62, cloudy: .18, rain: .1, storm: .08, fog: .02 },
  { clear: .3, cloudy: .3, rain: .24, storm: .08, fog: .08 },
  { clear: .3, cloudy: .25, snow: .35, storm: .04, fog: .06 }
];
K.calcTemp = function (W) {
  var s = K.seasonOf(W.t), h = K.hourOf(W.t);
  var base = [13, 23, 12, -1][s];
  var swing = Math.cos((h - 15) / 24 * Math.PI * 2) * 5;
  var wx = { clear: 0, cloudy: -1, rain: -3, storm: -6, snow: -3, fog: -1 }[W.weather.k] || 0;
  return base + swing + wx;
};
K.setWeather = function (W, k, dur) {
  var old = W.weather.k;
  W.weather = { k: k, until: W.t + (dur || K.ri(500, 1300)) };
  if (old !== k && (k === 'storm' || k === 'snow' || (k === 'rain' && old !== 'storm'))) K.event(W, 'weather', 0, 0, { k: k });
};

K.worldTick = function (W) {
  W.t++;
  var t = W.t;
  if (t >= W.weather.until) {
    var s = K.seasonOf(t), probs = K.WEATHER[s], keys = Object.keys(probs);
    K.setWeather(W, K.wpick(keys, function (k) { return probs[k]; }));
  }
  if (t % 20 === 0) W.temp = K.calcTemp(W);
  // season change
  var sn = K.seasonOf(t);
  if (sn !== W.lastSeason) {
    W.lastSeason = sn;
    K.log(W, K.cap(K.SEASONS[sn]) + ' comes to the island.', 'season');
    K.event(W, 'season', 0, 0, { s: sn });
    if (K.onSeason) K.onSeason(sn);
  }
  // daily gift refill
  var day = K.dayOf(t);
  if (day !== W.giftDay) { W.giftDay = day; W.gifts = Math.min(5, W.gifts + 1); }
  // lightning
  if (W.weather.k === 'storm' && K.chance(1 / 700)) K.lightning(W);
  // fires
  for (var i = 0; i < W.structs.length; i++) {
    var st = W.structs[i];
    if (st.fuel > 0) {
      var burn = st.type === 'kiln' ? 1 / 1400 : 1 / 1700;
      if (!K.roofAt(W, st.x, st.y)) { var wk = W.weather.k; if (wk === 'rain' || wk === 'snow') burn += 1 / 900; if (wk === 'storm') burn += 1 / 400; }
      st.fuel -= burn;
      if (st.fuel <= 0) { st.fuel = 0; K.event(W, 'fireout', st.x, st.y, { sid: st.id }); }
    }
  }
  K.globeTick(W);
  if (t % 6 === 0) K.animalsTick(W);
  if (t % 120 === 0) {
    var weatherWear = { rain: 0.012, storm: 0.025, snow: 0.008 }[W.weather.k] || 0;
    if (weatherWear) W.structs.forEach(function (s) {
      if (s.type === 'cistern' && (W.weather.k === 'rain' || W.weather.k === 'storm')) {
        s.water = Math.min(6, s.water + (W.weather.k === 'storm' ? 0.75 : 0.4));
      }
      if (!K.STRUCTS[s.type].roof) return;
      var health = s.roofHealth == null ? 1 : s.roofHealth;
      s.roofHealth = Math.max(0, health - weatherWear * (s.type === 'hut' ? 0.6 : 1));
    });
    K.growTick(W);
  }
  if (t % 200 === 0) K.spoilTick(W);
  if (t % 200 === 100) K.tidyTick(W);
  if (t % 300 === 0) K.snareTick(W);
  if (t % 60 === 30) K.lifeWorld(W);
  if (K.togetherTick) K.togetherTick(W);
  if (t % 60 === 0) {
    // old events expire
    W.ev = W.ev.filter(function (e) { return t - e.t < 400; });
  }
};

K.lightning = function (W) {
  var trees = [];
  var who = K.pick(W.agents), hx = Math.round(who.x), hy = Math.round(who.y);
  for (var y0 = hy - 20; y0 <= hy + 20; y0++) for (var x0 = hx - 20; x0 <= hx + 20; x0++) { if (!K.inb(W, x0, y0)) continue; var i = y0 * W.w + x0, o = W.obj[i]; if (o && (o.k === 'tree_oak' || o.k === 'tree_pine') && W.zone[i] !== 6) trees.push(i); }
  if (!trees.length) return;
  var ti = K.pick(trees), x = ti % W.w, y = (ti / W.w) | 0;
  var old = W.obj[ti].k;
  W.obj[ti] = { k: 'burning', n: 4, f: 0, v: old, life: 700, age: 0 };
  K.fx(W, 'flash', x, y);
  K.event(W, 'lightning', x, y, {});
  K.log(W, 'Lightning strikes a tree. It burns.', 'world');
};

K.growTick = function (W) {
  var wet = W.weather.k === 'rain' || W.weather.k === 'storm', CW = W.w / K.CH, i, s, dt, winter;
  // each piece of the world grows when somebody is near; a place they come back to has grown the whole time they were away
  for (var ck in W.chT) {
    var ccx = ck % CW, ccy = (ck / CW) | 0, gap = W.t - W.chT[ck], mid = ccy * K.CH + 8;
    if (gap < K.DAY * 2 && !W.agents.some(function (a) { return Math.abs(a.x - ccx * K.CH - 8) < 44 && Math.abs(a.y - mid) < 44; })) continue;
    W.chT[ck] = W.t; dt = Math.min(8 * K.DAY, gap) / K.DAY; s = K.seasonAt(W, mid); winter = s === 3;
  for (var gy = ccy * K.CH; gy < ccy * K.CH + K.CH; gy++) for (var gx = ccx * K.CH; gx < ccx * K.CH + K.CH; gx++) {
    i = gy * W.w + gx;
    if (W.wear[i] > 0) { W.wear[i] *= Math.pow(0.996, dt * 30); if (W.ter[i] === K.T.PATH && W.wear[i] < 6) { W.ter[i] = W.ter0[i] === K.T.PATH ? K.T.GRASS : W.ter0[i]; K.terChanged(W, i); } }
    if (W.ter[i] === K.T.BURNT && K.chance(dt / 3)) { W.ter[i] = K.T.GRASS; K.terChanged(W, i); }
    var o = W.obj[i]; if (!o) continue;
    o.age = (o.age || 0) + dt;
    var r = K.REGROW[o.k];
    if (r) {
      var soil = W.ter[i] === K.T.SOIL ? 2 : 1;
      o.n = Math.min(r[0], o.n + r[2] * dt * (winter ? 0.35 : 1));
      if (r[3]) o.f = Math.min(r[1], o.f + r[3][s] * dt * soil);
      if (winter && r[3] && r[3][3] === 0 && o.f > 0) o.f = Math.max(0, o.f - dt * 2);
    }
    if (o.k === 'burning') {
      o.life -= dt * K.DAY * (wet ? 2.5 : 1);
      if (o.life <= 0) { W.obj[i] = { k: 'stump', n: 1, f: 0, v: o.v, age: 0 }; W.ter[i] = W.ter[i] === K.T.FOREST ? K.T.BURNT : W.ter[i]; K.terChanged(W, i); }
    } else if (o.k === 'stump' && o.age > 5) W.obj[i] = { k: 'sapling', n: 0, f: 0, v: o.v || 'tree_oak', age: 0 };
    else if (o.k === 'sapling' && o.age > (o.v && o.v.indexOf('bush') === 0 ? 2 : 3.5)) {
      var nk = o.v || 'tree_oak', nr = K.REGROW[nk];
      W.obj[i] = { k: nk, n: nr ? 1 : 0, f: 0, age: 0, by: o.by, planted: o.planted };
      K.event(W, 'grown', i % W.w, (i / W.w) | 0, { k: nk, by: o.by });
    } else if ((o.k === 'mushroom' || o.k === 'mushroom_spot') && o.n < 1 && o.age > 0.5) W.obj[i] = null;
    else if ((o.k === 'stones' || o.k === 'shells' || o.k === 'driftwood') && o.n < 1 && (!K.REGROW[o.k] || o.age > 2)) W.obj[i] = null;
  }
  }
  winter = K.seasonOf(W.t) === 3;
  // new things sprout
  var tries = 6;
  while (tries-- > 0) {
    var gs = K.anySpot(W, 22), x = gs.x, y = gs.y, j = y * W.w + x, tt = W.ter[j];
    if (W.obj[j] || K.structAt(W, x, y)) continue;
    if (tt === K.T.FOREST && wet && K.chance(0.5)) K.setObj(W, x, y, K.chance(0.7) ? 'mushroom' : 'mushroom_spot');
    else if (tt === K.T.GRASS && !winter && K.chance(0.2)) K.setObj(W, x, y, 'tallgrass');
    else if (tt === K.T.SAND && K.chance(0.15)) K.setObj(W, x, y, K.chance(0.5) ? 'shells' : 'driftwood');
    else if (tt === K.T.ROCK && K.chance(0.1)) K.setObj(W, x, y, 'stones');
  }
  // dropped seeds take
  for (var k = W.seedlings.length - 1; k >= 0; k--) {
    var sd = W.seedlings[k];
    if (W.t - sd.t < sd.wait) continue;
    W.seedlings.splice(k, 1);
    var si = K.idx(W, sd.x, sd.y);
    if (!K.plantable(W, sd.x, sd.y, sd.v)) continue;
    W.obj[si] = { k: 'sapling', n: 0, f: 0, v: sd.v, age: 0, by: sd.by, planted: sd.planted };
    K.event(W, 'sprout', sd.x, sd.y, { by: sd.by, v: sd.v, planted: sd.planted });
  }
};
K.seedKind = function (id) {
  return { apple: 'tree_fruit', nut: 'tree_oak', berry_red: 'bush_red', berry_blue: 'bush_blue', berry_gold: 'bush_gold', grain: 'grain', coconut: 'tree_palm', star_seed: 'tree_star', starfruit: 'tree_star' }[id];
};
K.plantable = function (W, x, y, kind) {
  if (!K.buildable(W, x, y)) return false;
  var t = K.ter(W, x, y);
  return t === K.T.GRASS || t === K.T.MEADOW || t === K.T.SOIL ||
    (kind === 'tree_palm' && t === K.T.SAND);
};
K.dropSeed = function (W, x, y, id, by, planted) {
  var v = K.seedKind(id);
  x = Math.round(x); y = Math.round(y);
  if (!v || !K.plantable(W, x, y, v) || W.seedlings.some(function (seed) { return seed.x === x && seed.y === y; })) return false;
  if (!planted && !K.chance(0.14)) return false;
  W.seedlings.push({ x: x, y: y, v: v, by: by, t: W.t, wait: planted ? K.DAY * 0.6 : K.DAY * K.rf(1, 2.5), planted: planted });
  return true;
};

// The island tidies itself the way nature does: litter weathers away, cold fires crumble,
// and old keepsakes slowly wear down, so the land never turns into a junk pile.
K.CRAFTED = null;
K.tidyTick = function (W) {
  if (!K.CRAFTED) { K.CRAFTED = {}; K.RECIPES.forEach(function (r) { K.recipeOutIds(r).forEach(function (id) { K.CRAFTED[id] = 1; }); }); }
  for (var k in W.gi) {
    var arr = W.gi[k];
    for (var j = arr.length - 1; j >= 0; j--) {
      var it = arr[j], life = (K.CRAFTED[it.id] ? 6 : 1.5) * K.DAY;
      if (it.sky && !it.seen) life = 3 * K.DAY;
      if (W.t - (it.gt || it.b || 0) > life) arr.splice(j, 1);
    }
    if (arr.length > 4) arr.splice(0, arr.length - 4);
    if (!arr.length) delete W.gi[k];
  }
  var fires = W.structs.filter(function (q) { return q.type === 'fire'; }), newest = fires[fires.length - 1];
  fires.forEach(function (f) {
    if (f.fuel > 0) { f.outT = 0; return; }
    f.outT = f.outT || (W.t - (f.t || 0) > 2 * K.DAY ? f.t || 1 : W.t);
    if ((f !== newest || W.agents.every(function (a) { return K.dist(a.x, a.y, f.x, f.y) > 50; })) && W.t - f.outT > K.DAY) W.structs.splice(W.structs.indexOf(f), 1);
  });
  var decor = W.structs.filter(function (q) { return q.type === 'decor'; });
  decor.slice(0, Math.max(0, decor.length - 8)).forEach(function (d) { W.structs.splice(W.structs.indexOf(d), 1); });
};
K.spoilTick = function (W) {
  function rot(arr, owner) {
    for (var j = arr.length - 1; j >= 0; j--) {
      var it = arr[j], d = K.ITEMS[it.id];
      var sp = it.d && it.d.spoil || d.spoil; if (!sp) continue;
      if (W.t - (it.b || 0) > sp * K.DAY) { arr.splice(j, 1); if (owner && owner.onSpoil) owner.onSpoil(it); }
    }
  }
  W.agents.forEach(function (a) { rot(a.inv, a); rot(a.worn, a); });
  for (var k in W.gi) { rot(W.gi[k]); if (!W.gi[k].length) delete W.gi[k]; }
  W.structs.forEach(function (s) { if (s.inv) rot(s.inv); });
};

K.snareTick = function (W) {
  K.structsOf(W, 'snare').forEach(function (s) {
    if (s.caught) return;
    for (var i = 0; i < W.animals.length; i++) {
      var an = W.animals[i];
      if (an.k === 'rabbit' && an.tame == null && K.dist(an.x, an.y, s.x, s.y) < 5 && K.chance(0.3)) {
        W.animals.splice(i, 1); s.caught = true;
        K.event(W, 'snared', s.x, s.y, {});
        return;
      }
    }
  });
};

K.animalsTick = function (W) {
  var s = K.seasonOf(W.t);
  var counts = { rabbit: 0, fish: 0, crab: 0 };
  for (var i = 0; i < W.animals.length; i++) {
    var an = W.animals[i]; if (!W.agents.some(function (a) { return Math.abs(a.x - an.x) < 30 && Math.abs(a.y - an.y) < 30; })) continue; if (an.tame == null) counts[an.k] = (counts[an.k] || 0) + 1;
    var spd = { rabbit: 0.12, fish: 0.05, deer: 0.13, fox: 0.11, goat: 0.09, parrot: 0.14, turtle: 0.02, penguin: 0.05 }[an.k] || 0.06;
    // flee people
    var scared = false;
    if (an.k !== 'fish' && an.k !== 'turtle' && an.k !== 'penguin' && an.tame == null && !(an.calm > W.t)) W.agents.forEach(function (a) {
      if (K.dist(a.x, a.y, an.x, an.y) < (an.k === 'deer' || an.k === 'fox' ? 4 : an.k === 'rabbit' ? 3 : 1.6)) {
        scared = true;
        var dx = an.x - a.x, dy = an.y - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
        an.tx = Math.round(an.x + dx / l * 3); an.ty = Math.round(an.y + dy / l * 3);
      }
    });
    if (scared) spd *= 2.2; else if (an.tame != null && K.dist(an.x, an.y, an.tx, an.ty) > 1.5) spd *= 1.6;
    var ok = function (x, y) {
      return an.k === 'parrot' && K.inb(W, x, y) && !K.isSea(W, x, y) || K.beastOk(W, an.k, x, y, an);
    };
    if (!ok(an.tx, an.ty)) { an.tx = Math.round(an.x); an.ty = Math.round(an.y); }
    var dx2 = an.tx - an.x, dy2 = an.ty - an.y, d2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
    if (d2 > 0.05) {
      var st = Math.min(d2, spd * 6), nx = an.x + dx2 / d2 * st, ny = an.y + dy2 / d2 * st;
      if (ok(Math.round(nx), Math.round(ny))) { an.x = nx; an.y = ny; } else { an.tx = Math.round(an.x); an.ty = Math.round(an.y); }
    } else if (--an.t <= 0) {
      an.t = K.ri(3, 15);
      var tx = Math.round(an.x) + K.ri(-2, 2), ty = Math.round(an.y) + K.ri(-2, 2);
      if (ok(tx, ty)) { an.tx = tx; an.ty = ty; }
      // rabbits nibble berries
      if (an.k === 'rabbit' && K.chance(0.03)) { var o = K.objAt(W, Math.round(an.x), Math.round(an.y)); if (o && o.k.indexOf('bush') === 0 && o.f >= 1) o.f -= 1; }
    }
  }
  // populations recover
  if (W.t % 600 === 0) {
    if (counts.rabbit < (s === 3 ? 3 : 6) && K.chance(s === 0 ? 0.5 : 0.2)) K.spawnAnimal(W, 'rabbit');
    if (counts.fish < 14) K.spawnAnimal(W, 'fish');
    if (counts.crab < 4 && K.chance(0.4)) K.spawnAnimal(W, 'crab');
  }
};
K.spawnAnimal = function (W, k) {
  var terr = k === 'rabbit' ? [K.T.GRASS, K.T.MEADOW] : k === 'fish' ? [K.T.SEA, K.T.FRESH] : [K.T.SAND];
  for (var tries = 0; tries < 200; tries++) {
    var p = K.anySpot(W, 24), x = p.x, y = p.y, i = y * W.w + x;
    if (terr.indexOf(W.ter[i]) < 0) continue;
    if (k !== 'fish' && W.zone[i] === 6) continue;
    if (k === 'fish' && !K.nearLand(W, x, y, 3)) continue;
    if (W.agents.some(function (a) { return K.dist(a.x, a.y, x, y) < 5; })) continue;
    W.animals.push({ id: W.nid++, k: k, x: x, y: y, tx: x, ty: y, t: 5 });
    return;
  }
};
K.wearStep = function (W, x, y) {
  var i = K.idx(W, x, y), t = W.ter[i];
  W.wear[i] += 1;
  if (W.wear[i] > 45 && (t === K.T.GRASS || t === K.T.MEADOW || t === K.T.FOREST || t === K.T.JUNGLE || t === K.T.PLAIN)) {
    W.ter[i] = K.T.PATH; K.terChanged(W, i);
    var o = W.obj[i]; if (o && (o.k === 'tallgrass' || o.k === 'flowers')) W.obj[i] = null;
  }
};
// the player's gift from the sky
K.skyGift = function (W, id, x, y) {
  if (W.gifts <= 0) return false;
  W.gifts--;
  var it = K.newItem(W, id); it.sky = 1;
  K.dropItem(W, x, y, it);
  K.fx(W, 'gift', x, y);
  K.event(W, 'gift', x, y, { id: id });
  K.log(W, 'Something falls from the sky: ' + K.aOrAn(K.ITEMS[id].name) + '.', 'sky');
  return true;
};

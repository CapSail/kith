'use strict';
// Kith — the game loop core (no drawing; runs in the browser and in tests).

K.newGame = function (seed) {
  var W = K.newWorld(seed);
  K.W = W;
  var sp = W.spawn;
  var a = K.newAgent(W, 0, sp.x, sp.y, null);
  var b = K.newAgent(W, 1, sp.x + 1, sp.y, a);
  W.agents = [a, b];
  W.names = {};
  // they wake up knowing almost nothing — only that water is drinkable and that the other one exists
  [a, b].forEach(function (p) {
    p.om.aff = 0.1;
    p.needs.water = K.rf(0.5, 0.7);
    p.needs.food = K.rf(0.55, 0.75);
    K.perceive(W, p);
    K.remember(W, p, 'wake', 'I woke up on warm grass. There was someone else here.', 0.2, 0.9, { core: 1, subj: 'the first morning' });
  });
  K.think(a, 'found_new', { x: 'Someone else' });
  K.log(W, 'Two people wake on a small island. They have no words, no tools, no names.', 'start');
  return W;
};

K.step = function (W) {
  K.worldTick(W);
  for (var i = 0; i < W.agents.length; i++) K.agentTick(W, W.agents[i]);
  K.convoTick(W);
};

// catching up while the player was away (no drawing)
K.catchUp = function (W, ticks) {
  var max = Math.min(ticks, K.DAY * 1.5);
  for (var i = 0; i < max; i++) K.step(W);
  return max;
};

// ---- save / load (plain JSON; typed arrays as strings)
K.u8ToStr = function (u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(48 + u[i]); return s; };
K.strToU8 = function (s, n) { var u = new Uint8Array(n); for (var i = 0; i < n && i < s.length; i++) u[i] = s.charCodeAt(i) - 48; return u; };
K.serialize = function (W) {
  var o = {};
  for (var k in W) {
    if (k === 'fx' || k === '_cd' || k === 'agents') continue;
    o[k] = W[k];
  }
  o.ter = K.u8ToStr(W.ter); o.zone = K.u8ToStr(W.zone);
  o.wear = Array.prototype.map.call(W.wear, function (v) { return Math.round(v); });
  o.rs = K.rs;
  var sailing = W.agents.find(function (a) { return a.act && a.act.k === 'sail' && !a.act.passenger; });
  if (sailing) o.structs = W.structs.map(function (s) {
    if (s.id !== sailing.act.raft) return s;
    var saved = Object.assign({}, s);
    delete saved.sx; delete saved.sy;
    return saved;
  });
  o.agents = W.agents.map(function (a) {
    var c = {};
    for (var k in a) { if (k === 'seen' || k === '_fc' || k === '_fcT') continue; c[k] = a[k]; }
    c.seen = K.u8ToStr(a.seen);
    if (sailing && sailing.act.crew.indexOf(a.idn) >= 0) {
      c.x = sailing.act.from.x; c.y = sailing.act.from.y;
    }
    c.act = null; c.path = null; c.plan = []; c.goal = null; c.step = null;
    if (a.asleep) { c.plan = [{ a: 'sleep', sid: a.sleepAt }]; c.asleep = false; }
    return c;
  });
  o.convo = null;
  o.savedAt = Date.now();
  return JSON.stringify(o);
};
K.deserialize = function (str) {
  var o = JSON.parse(str);
  var N = o.w * o.h;
  o.ter = K.strToU8(o.ter, N); o.zone = K.strToU8(o.zone, N);
  o.wear = new Float32Array(o.wear);
  o.fx = [];
  K.rs = o.rs || 1;
  o.agents.forEach(function (c) {
    c.seen = K.strToU8(c.seen, N);
    // Older saves can include a resident offshore with the sailing action discarded.
    if (K.isSea(o, Math.round(c.x), Math.round(c.y))) {
      var launch = K.structsOf(o, 'raft').find(function (s) {
        return K.onIslet(o, s.x, s.y) === !!c.onIslet;
      });
      if (launch) { c.x = launch.x; c.y = launch.y; }
    }
    if (c.known.kinds.copper_vein) c.known.src['copper_vein>copper_ore'] = 1;
    ['tree_oak', 'tree_pine', 'tree_fruit', 'tree_palm'].forEach(function (k) {
      if (c.known.kinds[k]) c.known.src[k + '>log'] = 1;
    });
  });
  K.structsOf(o, 'raft').forEach(function (s) { delete s.sx; delete s.sy; });
  K.W = o;
  return o;
};

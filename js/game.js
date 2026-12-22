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

// ---- save / load (plain JSON; typed arrays as strings)
K.u8ToStr = function (u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(48 + u[i]); return s; };
K.strToU8 = function (s, n) { var u = new Uint8Array(n); for (var i = 0; i < n && i < s.length; i++) u[i] = s.charCodeAt(i) - 48; return u; };
K.bankOf = function (W, x, y, islet) { // nearest dry ground on the same land
  x = Math.round(x); y = Math.round(y); if (K.walkable(W, x, y)) return { x: x, y: y };
  var best = { x: W.spawn.x, y: W.spawn.y }, bd = 1e9;
  for (var i = 0; i < W.ter.length; i++) { var q = i % W.w, r = (i / W.w) | 0; if (!K.walkable(W, q, r) || islet != null && K.onIslet(W, q, r) !== !!islet) continue; var d = K.dist(q, r, x, y); if (d < bd) { bd = d; best = { x: q, y: r }; } }
  return best;
};
K.serialize = function (W) {
  var o = {};
  for (var k in W) {
    if (k === 'fx' || k === '_cd' || k === 'agents') continue;
    o[k] = W[k];
  }
  o.ter = K.u8ToStr(W.ter); o.zone = K.u8ToStr(W.zone);
  o.wear = Array.prototype.map.call(W.wear, function (v) { return Math.round(v); });
  o.rs = K.rs;
  o.agents = W.agents.map(function (a) {
    var c = {};
    for (var k in a) { if (k === 'seen' || k === '_fc' || k === '_fcT') continue; c[k] = a[k]; }
    c.seen = K.u8ToStr(a.seen);
    if (a.act && a.act.sx != null) { c.x = a.act.sx; c.y = a.act.sy; } // out of the water
    c.act = null; c.path = null; c.plan = []; c.goal = null; c.step = null;
    if (a.asleep) { c.plan = [{ a: 'sleep', sid: a.sleepAt }]; c.asleep = false; }
    return c;
  });
  o.convo = null;
  W.agents.forEach(function (a) { // saved in the middle of a crossing: everyone is still on the beach they left from
    if (!a.act || a.act.k !== 'sail' || a.act.passenger) return; var f = a.act.from, rid = a.act.raft;
    a.act.crew.forEach(function (id) { var q = K.bankOf(W, f.x, f.y, !a.act.toIslet); o.agents[id].x = q.x; o.agents[id].y = q.y; });
    o.structs = W.structs.map(function (s) { if (s.id !== rid) return s; var c = Object.assign({}, s); delete c.sx; delete c.sy; return c; });
  });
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
  o.agents = o.agents.map(function (c) { c.seen = K.strToU8(c.seen, N); return c; });
  K.W = o;
  if (o.seed != null) K.noiseSeed = o.seed % 9973;
  o.structs.forEach(function (s) { delete s.sx; delete s.sy; });
  o.agents.forEach(function (a) {
    if (!K.walkable(o, Math.round(a.x), Math.round(a.y))) { var q = K.bankOf(o, a.x, a.y); a.x = q.x; a.y = q.y; }
    a.onIslet = K.onIslet(o, Math.round(a.x), Math.round(a.y));
    // older islands: many copies of the same strong memory become one
    var seen = {}; a.eps = a.eps.filter(function (e) { if (!e.core || !e.subj) return true; var p = seen[e.subj]; if (p) { p.n = (p.n || 1) + (e.n || 1); return false; } seen[e.subj] = e; return true; });
  });
  if (!o.miles) o.miles = o.log.filter(function (e) { return K.BIGKIND[e.kind]; });
  return o;
};

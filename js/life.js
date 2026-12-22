'use strict';
// Kith — the long life: wishes that grow out of what happens to them, big dreams worked toward for days,
// play, quarrels and making up, a rabbit that stays, stories that get retold, and things built together.

// ---- wishes come from living
K.lifeWants = function (W, a) {
  var n = a.needs, tr = a.traits, up = function (d, amt, top) { if ((a.desires[d] || 0) < (top || 0.6)) K.want(a, d, amt); };
  var k = a.known, eve = K.hourOf(W.t) > 17;
  if (n.water < 0.45) up('water_carry', 0.04);
  if (n.food < 0.4) { up('food', 0.02); if (a.beasts.fish) up('fish', 0.03); if (a.beasts.rabbit) up('hunt', 0.02); }
  if (K.knownFire(W, a)) up('cook', 0.03);
  if (n.fun < 0.45) { up('beauty', 0.015 + tr.open * 0.02); up('joy', 0.02); if (eve) up('music', 0.03); }
  if (k.items.sharp_flint || k.items.obsidian_blade) up('chop', 0.02);
  if (k.src['t_clay>clay']) up('dig', 0.01);
  if (k.items.copper_ore) { up('metal', 0.02); up('heat', 0.02); }
  if (a.recipes.brick) up('heat', 0.015);
  if (a.recipes.cordage) up('bind', 0.02);
  if (k.kinds.islet) up('travel', 0.008 + tr.open * 0.01, 0.95);
  if (a.om.aff > 0.4) up('gift', 0.015);
  if (n.energy < 0.35) up('rest', 0.02);
  if (K.seasonOf(W.t) >= 2) up('store', 0.01 + tr.consc * 0.02);
  if (a.wet > 0.4) up('shelter', 0.02);
};

// ---- big dreams: one far-off thing each of them is working toward, for days at a time
K.DREAMS = [
  { rid: 'campfire', d: 'a fire of our own', t: 1 }, { rid: 'lean_to', d: 'a roof against the rain', t: 1 }, { rid: 'basket', d: 'carrying more than two hands can', t: 1 },
  { rid: 'cook', d: 'food that smells the way fire feels', t: 2 }, { rid: 'fire_pot', d: 'something that holds water', t: 2 }, { rid: 'fishing_rod', d: 'a line to pull fish out of the sea', t: 3 }, { rid: 'flute', d: 'a voice made of reed', t: 2 },
  { rid: 'stew', d: 'a hot meal from one pot', t: 3 }, { rid: 'tea', d: 'drinking something warm', t: 3 }, { rid: 'cloak', d: 'a second skin for the winter', t: 3 }, { rid: 'jerky', d: 'food that waits for winter', t: 3 },
  { rid: 'sandals', d: 'feet that never hurt', t: 3 }, { rid: 'chime', d: 'music the wind can play', t: 3 }, { rid: 'bench', d: 'a place to sit side by side', t: 3 }, { rid: 'cache', d: 'a safe place for food', t: 2 },
  { rid: 'hut', d: 'a real house with walls', t: 4 }, { rid: 'bread', d: 'something warm to tear and share', t: 4 }, { rid: 'raft', d: 'the land across the water', t: 4, sail: 1 }, { rid: 'drum', d: 'a sound like a heartbeat', t: 4 }, { rid: 'salt', d: 'the taste hidden in the sea', t: 4 },
  { rid: 'smelt', d: 'whatever is hiding in the green rock', t: 5 }, { rid: 'copper_axe', d: 'an axe that sings', t: 6 }, { rid: 'copper_knife', d: 'an edge that never chips', t: 6 }, { rid: 'bell', d: 'a sound that carries across the island', t: 6 },
  { rid: 'sail', d: 'catching the wind in something', t: 5 }, { rid: 'map', d: 'holding the whole world in two hands', t: 5, need: 'horizon' }, { rid: 'panpipes', d: 'a song from the hot green land', t: 5, need: 'bamboo' }, { rid: 'hammock', d: 'sleeping without touching the ground', t: 4 },
  { rid: 'glass', d: 'water that stays still forever', t: 5 }, { rid: 'lantern', d: 'a light to carry into the dark', t: 6 }, { rid: 'mirror', d: 'seeing what the other one sees', t: 7 },
  { rid: 'crown', d: 'flowers that stay in your hair', t: 2 }, { rid: 'poultice', d: 'something that stops the hurting', t: 3 }, { rid: 'painted_stone', d: 'keeping a colour forever', t: 3 }, { rid: 'torch', d: 'fire that can walk', t: 3 }
];
K.dreamDef = function (rid) { return K.DREAMS.find(function (d) { return d.rid === rid; }); };
K.STATION_RID = { fire: 'campfire', kiln: 'kiln', rack: 'rack', quern: 'quern' };
K.CATCH = { hide: 'hunt', meat_raw: 'hunt', bone: 'hunt', fish_raw: 'fish' };
// can this person get something like `spec`, as far as they know?
K.canGet = function (a, spec, depth) {
  depth = depth || 0; if (depth > 4) return false;
  return K.idsFor(spec).some(function (id) {
    if ((K.SRC_BY_ITEM[id] || []).some(function (e) { return a.known.src[e.k + '>' + id] && (!e.s.tool || K.canGet(a, e.s.tool, depth + 1)); })) return true;
    if (K.CATCH[id] && a.known.items[id] && K.canGet(a, K.CATCH[id], depth + 1)) return true;
    if (id === 'pot_water' || id === 'pot_seawater') return !!a.recipes.fire_pot;
    if (id === 'bowl_water') return !!a.recipes.bowl;
    for (var rid in a.recipes) { var r = K.RID[rid]; if (r && !(r.out && r.out.s) && K.recipeOutIds(r).indexOf(id) >= 0) return true; }
    return false;
  });
};
// everything still standing between this person and a recipe, nearest first: {rid} to work out, {seek} to find
K.chainFor = function (a, rid, seen) {
  seen = seen || {}; if (seen[rid]) return []; seen[rid] = 1;
  var r = K.RID[rid], out = [];
  if (r.st && !a.recipes[K.STATION_RID[r.st]] && !(r.st === 'fire' && a.recipes.campfire_ember)) out = out.concat(K.chainFor(a, K.STATION_RID[r.st], seen));
  r.in.map(function (x) { return x.t; }).concat(r.tool).forEach(function (s) {
    if (K.canGet(a, s)) return;
    var ids = K.idsFor(s);
    var viaTool = null; // I know where it is, but need a tool to take it
    ids.forEach(function (id) { (K.SRC_BY_ITEM[id] || []).forEach(function (e) { if (e.s.tool && a.known.kinds[e.k] && !viaTool) viaTool = e.s.tool; }); if (K.CATCH[id] && !viaTool) viaTool = K.CATCH[id]; });
    var want = viaTool && !K.canGet(a, viaTool) ? viaTool : null;
    if (/^pot_/.test(ids[0]) && !a.recipes.fire_pot) { out = out.concat(K.chainFor(a, 'fire_pot', seen)); return; }
    var target = want || s;
    var makers = K.RECIPES.filter(function (q) { return !a.recipes[q.id] && !(q.out && q.out.s) && K.recipeOutIds(q).some(function (o) { return K.matches(o, target) || K.isTool(o, target); }); }).sort(function (p, q) { return p.tier - q.tier; });
    if ((!viaTool || want) && makers.length) out = out.concat(K.chainFor(a, makers[0].id, seen));
    else out.push({ seek: ids[0] });
  });
  if (!a.recipes[rid]) out.push({ rid: rid });
  return out;
};
K.dreamDone = function (W, a, d) {
  if (d.sail) return !!a.known.isletVisited;
  var r = K.RID[d.rid];
  if (r.out && r.out.s) return W.structs.some(function (s) { return s.type === r.out.s; }) || !!(W.built && W.built[r.out.s]);
  return !!(a.made && a.made[d.rid]);
};
K.pickDream = function (W, a) {
  var n = Object.keys(a.recipes).length, o = K.findOther(W, a), reach = 1 + n / 7;
  var opts = K.DREAMS.filter(function (d) { return d.t <= reach + 1 && !K.dreamDone(W, a, d) && !(d.sail && !a.known.kinds.islet) && !(d.need === 'horizon' && !W.horizon) && !(d.need && d.need !== 'horizon' && !a.known.kinds[d.need]); });
  return K.wpick(opts, function (d) {
    var r = K.RID[d.rid], rel = 0.25; r.serves.forEach(function (s) { rel = Math.max(rel, a.desires[s] || 0); });
    if (d.rid === 'cloak' && K.seasonOf(W.t) >= 1) rel += 0.4;
    if (a.hobby === 'cooking' && /stew|bread|cook|tea|salt/.test(d.rid) || a.hobby === 'building' && /hut|bench|raft/.test(d.rid) || a.hobby === 'singing' && /flute|drum|bell|chime/.test(d.rid)) rel += 0.4;
    var far = K.chainFor(a, d.rid); if (far.some(function (c) { return c.seek && !K.CATCH[c.seek]; }) && !d.sail) rel *= 0.35;
    if (o && o.amb && o.amb.rid === d.rid) rel *= 0.5 + a.om.aff;
    if (d.sail && !W.isletReached && n > 8) rel = rel * 2 + 0.8; // the sea keeps calling until somebody answers it
    if (!(W.dreamt || {})[d.rid]) rel *= K.dayOf(W.t) > 12 ? 2.4 : 1.35; if (d.t >= 5 && a.recipes.kiln) rel = rel * 1.6 + 0.3; if (d.rid === (a.lastDream || '')) rel *= 0.4;
    return rel / (1 + Math.abs(d.t - reach) * 0.5 + far.length * 0.12);
  });
};
K.ambText = function (W, a) { return !a.amb ? '' : a.amb.work ? K.WORKS[a.amb.work].d : (K.dreamDef(a.amb.rid) || {}).d; };
K.setDream = function (W, a, d, how) {
  a.lastDream = d.rid; (W.dreamt = W.dreamt || {})[d.rid] = 1;
  a.amb = { rid: d.rid, t: W.t, t2: W.t, best: 99, clue: 0, n0: Math.max(1, K.chainFor(a, d.rid).length + 1) };
  K.think(a, 'amb_start', { x: d.d });
  if (how !== 'shared') K.log(W, K.nameOf(W, a) + ' has started dreaming of ' + d.d + '.', 'hope', a.idn);
  K.remember(W, a, 'hope', 'I keep thinking about ' + d.d + '.', 0.4, 0.55, { subj: d.d });
};
K.ambTick = function (W, a) {
  if (a.asleep || a.down) return;
  if (!a.amb) {
    if (W.t < K.DAY * 0.6 || W.t < (a.ambRest || 0)) return;
    var oth = K.findOther(W, a), sea = a.known.kinds.islet && !W.isletReached && K.dayOf(W.t) > 11 && K.isHome(W, a) && !(oth && oth.amb && oth.amb.rid === 'raft'); // one of them is always looking at the water
    if (sea && a.lastDream !== 'raft') { K.setDream(W, a, K.dreamDef('raft')); return; }
    if (K.maybeWork(W, a)) return;
    var d0 = K.pickDream(W, a); if (d0) K.setDream(W, a, d0); else a.ambRest = W.t + K.DAY;
    return;
  }
  if (a.amb.work) { var ws = K.workOf(W); if (!ws || ws.done) { a.amb = null; a.ambRest = W.t + K.DAY * 0.7; } return; }
  var d = K.dreamDef(a.amb.rid); if (!d) { a.amb = null; return; }
  if (K.dreamDone(W, a, d)) {
    var days = Math.max(1, Math.round((W.t - a.amb.t) / K.DAY));
    if (W.t - a.amb.t > K.DAY * 0.3) {
      K.log(W, K.nameOf(W, a) + (days > 1 ? ' dreamed of ' + d.d + ' for ' + days + ' days. Now it is real.' : ' dreamed of ' + d.d + '. Now it is real.'), 'hope', a.idn);
      K.remember(W, a, 'hope', 'I dreamed of ' + d.d + ', and now it is real.', 0.9, 0.9, { core: days > 3 ? 1 : 0, subj: d.d });
      K.feel(a, 'joy', 0.6); K.feel(a, 'pride', 0.6); a.needs.fun = Math.min(1, a.needs.fun + 0.3); a.needs.novelty = Math.min(1, a.needs.novelty + 0.2);
      K.think(a, 'amb_done', { x: d.d }); a.emote = { k: 'spark', t: W.t };
    }
    a.amb = null; a.ambRest = W.t + K.DAY * K.rf(0.3, 1);
    return;
  }
  var chain = K.chainFor(a, a.amb.rid), first = chain[0];
  a.amb.next = null; a.amb.seek = null; a.amb.left = chain.length; if (chain.length < (a.amb.best || 99)) { a.amb.best = chain.length; a.amb.t2 = W.t; } // still getting somewhere
  a.amb.n0 = Math.max(a.amb.n0 || 1, chain.length + 1);
  if (first && first.rid) {
    a.amb.next = first.rid; a.amb.clue += 120 * a.traits.iq;
    var r = K.RID[first.rid];
    r.serves.forEach(function (s) { if ((a.desires[s] || 0) < 0.5) K.want(a, s, 0.02); });
    if (a.amb.clue > K.DAY * (0.2 + r.tier * 0.08)) { // turned over long enough, a thing comes clear
      a.amb.clue = 0;
      var ids = K.exampleIds(a, r);
      if (ids) { a.amb.try = { rid: r.id, ids: ids, st: r.st || null, t: W.t, n: 0 }; a.ideas = a.ideas.filter(function (q) { return !q.amb; }).slice(-6); a.ideas.push({ ids: ids, why: 'the dream of ' + d.d, str: 1.7, t: W.t, amb: 1 }); K.think(a, 'amb_idea', { x: K.listText(ids.map(K.iname)), y: d.d }); }
    }
  } else if (first && first.seek) {
    a.amb.seek = first.seek;
    if (K.CATCH[first.seek]) K.want(a, K.CATCH[first.seek], 0.05);
    else { a.needs.novelty = Math.max(0, a.needs.novelty - 0.02); if (!K.SRC_BY_ITEM[first.seek] || K.SRC_BY_ITEM[first.seek].every(function (e) { return K.ISLET_ONLY[e.k]; })) K.want(a, 'travel', 0.06); }
  }
  if (W.t - (a.amb.t2 || a.amb.t) > K.DAY * 8) { K.think(a, 'amb_drop', { x: d.d }); a.amb = null; a.ambRest = W.t + K.DAY; } // some dreams are let go
};
K.ISLET_ONLY = { obsidian: 1, glowcap: 1, oysters: 1, ruin: 1 };
// a worked-out hunch: gather exactly these things, go to the right fire, and see
K.planHunch = function (W, a) {
  var T = a.amb.try, sim = K.simOf(a), steps = [], miss = 0; T.n++; if (T.n > 14) { a.amb.try = null; return null; }
  for (var i = 0; i < T.ids.length; i++) { var id = T.ids[i], s = K.obtain(W, a, id, sim, 0, { filter: function (x) { return x === id; } }); if (!s) { if (T.ids[i]) miss++; continue; } if (s.length > 26 && !steps.length) return s; steps = steps.concat(s); if (steps.length > 30) return steps; }
  if (miss) { if (steps.length) return steps; a.amb.try = null; a.amb.clue = K.DAY * 0.15; return null; } // that will not do: think of another way
  if (T.st) { var stn = K.findStation(W, a, T.st, sim); if (!stn) { var sr = K.RID[K.STATION_RID[T.st]]; return a.recipes[sr.id] ? K.planRecipe(W, a, sr, K.simOf(a), 0) : null; } steps.push({ a: 'go', x: stn.x, y: stn.y, adj: true }); }
  steps.push({ a: 'try', ids: T.ids, st: T.st }); a.trying = K.listText(T.ids.map(K.iname)); K.think(a, 'goal_experiment', { x: a.trying }); return steps;
};
// one piece at a time: whatever is missing gets fetched or made, and kept, until it can all be put together
K.planDream = function (W, a) {
  var r = a.amb && K.RID[a.amb.rid]; if (!r) return null;
  if (a.amb.try && a.recipes[a.amb.try.rid]) a.amb.try = null;
  if (a.amb.try) return K.planHunch(W, a);
  if (a.amb.seek && K.SRC_BY_ITEM[a.amb.seek]) return K.planProbe(W, a, a.amb.seek);
  if (a.amb.next === 'salt' && !a.recipes.salt && !a.known.items.pot_seawater) return K.planSeawater(W, a);
  if (K.dreamDef(a.amb.rid).sail && W.structs.some(function (s) { return s.type === 'raft' && K.sameLand(W, s.x, s.y, a.x, a.y); })) return K.canVoyage(W, a) ? K.planSail(W, a, false) : null;
  if (!a.recipes[r.id]) { var nx = a.amb.next && a.recipes[a.amb.next] ? a.amb.next : null; if (!nx) return null; r = K.RID[nx]; }
  if (K.invFree(a) < 4) { // too much in their arms: put down the spares
    var have = {}, keep = r.in.map(function (x) { return x.t; }); a.inv.slice().forEach(function (it) { have[it.id] = (have[it.id] || 0) + 1; if (it.d || it.mail || keep.some(function (k) { return K.matches(it.id, k); })) return; var D = K.ITEMS[it.id], spare = have[it.id] > 1 && (D.tool || D.music || !K.isFood(it.id)) || K.invFree(a) < 2 && !D.tool && !D.carry && !D.wear && !K.isFood(it.id) && !(K.itemVal && K.itemVal(it.id) > 6); if (spare && K.invFree(a) < 5 && a.inv.length > 3) { a.inv.splice(a.inv.indexOf(it), 1); K.dropItem(W, a.x, a.y, it); } });
  }
  if (r.st && r.st !== 'fire' && a.recipes[K.STATION_RID[r.st]] && !K.findStation(W, a, r.st, K.simOf(a)) && !K.coldStation(W, a, r.st, K.simOf(a))) r = K.RID[K.STATION_RID[r.st]]; // the old one is gone: build another
  var sim = K.simOf(a); sim.budget = 900;
  var all = K.planRecipe(W, a, r, sim, 0); if (all && all.length < 34) return all;
  sim = K.simOf(a); sim.budget = 900;
  for (var i = 0; i < r.in.length; i++) for (var n = 0; n < r.in[i].n; n++) { var s = K.obtain(W, a, r.in[i].t, sim, 0, { filter: K.allowedFor(a, r, r.in[i].t) }); if (s && s.length) return s; }
  for (var t = 0; t < r.tool.length; t++) { var ts = K.obtainTool(W, a, r.tool[t], sim, 0); if (ts && ts.length) return ts; }
  return null;
};

// ---- building something great, together, over many days
K.WORKS = {
  ring: { d: 'a circle of tall stones', name: 'stone circle', need: { stone: 18 }, line: 'They stood back and looked. A ring of stones, and nobody had asked them to.' },
  tower: { d: 'a tower that holds a fire up to the sky', name: 'light tower', need: { brick: 14, stone: 10, log: 4 }, line: 'The tower is finished. It can be seen from far out at sea.' },
  figure: { d: 'a great figure for everyone who comes after', name: 'great figure', need: { stone: 10, log: 4 }, line: 'It stands taller than either of them.' }
};
K.workOf = function (W) { return W.structs.find(function (s) { return s.type === 'work' && !s.done; }); };
K.workDone = function (W, id) { return W.structs.some(function (s) { return s.type === 'work' && s.w === id && s.done; }); };
K.workNeeds = function (s) { var def = K.WORKS[s.w].need, out = []; for (var k in def) if ((s.got[k] || 0) < def[k]) out.push(k); return out; };
K.workFrac = function (s) { var def = K.WORKS[s.w].need, t = 0, g = 0; for (var k in def) { t += def[k]; g += Math.min(def[k], s.got[k] || 0); } return g / t; };
K.maybeWork = function (W, a) {
  var o = K.findOther(W, a), cur = K.workOf(W);
  if (cur) { if (a.om.aff > 0.2 && K.chance(0.5)) { a.amb = { work: cur.w, t: W.t }; return true; } return false; }
  if (!a.home || !K.isHome(W, a) || a.om.aff < 0.45 || K.dayOf(W.t) < 16 || Object.keys(a.recipes).length < 24 || W.t - (W.lastWork || 0) < K.DAY * 5) return false;
  var id = !K.workDone(W, 'ring') ? 'ring' : (W.ruin || 0) >= K.RUIN.length && !K.workDone(W, 'tower') && a.recipes.brick && K.canGet(a, 'log') ? 'tower' : W.structs.filter(function (s) { return s.w === 'figure'; }).length < 4 && K.chance(0.35) && K.canGet(a, 'log') ? 'figure' : null;
  if (!id) return false;
  var site = null, bs = -1e9;
  for (var q = 0; q < 160; q++) {
    var sp = K.patchSpot(W, 3), x = sp.x, y = sp.y, i = K.idx(W, x, y);
    if (!a.seen[i] || W.zone[i] === 6 || !K.walkable(W, x, y) || W.ter[i] === K.T.MARSH || W.ter[i] === K.T.STREAM || W.structs.some(function (s) { return K.dist(s.x, s.y, x, y) < 3.2; })) continue;
    if (!K.reachable(W, a.x, a.y, x, y)) continue;
    var dh = K.dist(x, y, a.home.x, a.home.y), sc = id === 'tower' ? -Math.sign(W.islet.x - W.patch.x - 22) * (x - W.patch.x) - dh * 0.3 : -Math.abs(dh - 7) + (W.ter[i] === K.T.MEADOW || W.ter[i] === K.T.GRASS ? 2 : 0);
    if (sc > bs) { bs = sc; site = { x: x, y: y }; }
  }
  if (!site) return false;
  var s = K.addStruct(W, 'work', site.x, site.y, a.idn); s.w = id; s.got = {}; W.lastWork = W.t;
  if (id === 'figure') { var ep = K.pick(a.eps.filter(function (e) { return e.core && e.subj && e.v > 0; }).concat([{ subj: 'the first morning' }])); s.of = ep.subj; }
  var R2 = id === 'ring' ? 2 : 1; for (var dy = -R2; dy <= R2; dy++) for (var dx = -R2; dx <= R2; dx++) { var j = K.idx(W, site.x + dx, site.y + dy), ob = W.obj[j]; if (ob && !/^tree|rock|vein|ruin|obsidian/.test(ob.k)) W.obj[j] = null; }
  a.amb = { work: id, t: W.t }; if (o && o.om.aff > 0.2) o.amb = { work: id, t: W.t };
  K.think(a, 'work_start', { x: K.WORKS[id].d });
  K.log(W, K.nameOf(W, a) + ' marks out a place. ' + (o && o.amb && o.amb.work ? 'They are' : K.nameOf(W, a) + ' is') + ' going to build ' + K.WORKS[id].d + '.', 'hope', a.idn);
  if (K.onBig) K.onBig('build', a);
  return true;
};
K.planWork = function (W, a) {
  var s = K.workOf(W); if (!s) return null;
  var needs = K.shuffle(K.workNeeds(s)), sim = K.simOf(a), steps = [], got = 0; sim.budget = 700;
  for (var i = 0; i < needs.length && got < 3; i++) while (got < 3) {
    var left = K.WORKS[s.w].need[needs[i]] - (s.got[needs[i]] || 0) - got; if (left <= 0) break;
    var st = K.obtain(W, a, needs[i], sim, 1, { filter: (function (n) { return function (id) { return id === n; }; })(needs[i]) }); if (!st) break;
    steps = steps.concat(st); got++;
  }
  if (!got) return null;
  return steps.concat([{ a: 'go', x: s.x, y: s.y, adj: true }, { a: 'lact', k: 'raise', dur: 90, sid: s.id }]);
};

// ---- the marks on the far island, read a little at a time
K.RUIN = [
  'Two marks, side by side, cut deep. Two people.',
  'Under them, a wavy line and a flat shape on it. The sea, and something that floats.',
  'Rows and rows of small lines. They were counting days. There are so many.',
  'A shape like two trees leaning together. {n} draws that same shape for home.',
  'A tall thing with a fire on top. And far away from it, across the wavy line, another tall thing. Another fire.',
  'The last marks are not cut deep. Like someone was in a hurry. The two of them, on the thing that floats, going toward the other fire.'
];
// ---- what comes back across the water, once their light is seen
K.SEA_MAIL = [
  { id: 'bottle', t: 'Something blue rolls in on the tide. It was made by hands, but not by theirs.', m: 'The sea brought a blue thing shaped by somebody. Not me. Not {o}. Somebody.' },
  { id: 'figurine', t: 'A small clay figure washes ashore: two people holding hands.', m: 'A tiny clay pair came out of the sea, holding hands. Someone out there knows about two.' },
  { id: 'star_seed', t: 'A seed as big as a thumb washes up, wrapped in woven grass, dry as summer.', m: 'Someone wrapped a seed so the sea could not hurt it, and sent it to us.' },
  { id: 'marked_shell', t: 'A flat shell washes ashore, covered in marks like the ones on the old stone.', m: 'The shell has the same marks as the old stone. The people who left are still somewhere.' },
  { id: 'marked_shell', t: 'Another marked shell. On this one: a tower with a fire, and beside it, a second tower with a fire.', m: 'They drew our tower. They drew our tower next to theirs.' },
  { id: 'marked_shell', t: 'A third shell. Four small marks, side by side.', m: 'Four marks. Two of them, and two of us.' }
];
K.lifeWorld = function (W) {
  var t = W.t, h = K.hourOf(t), day = K.dayOf(t), s = K.seasonOf(t);
  // things that belong to a season go with it
  for (var i = W.structs.length - 1; i >= 0; i--) {
    var st = W.structs[i];
    if (st.type === 'snowman' && K.seasonAt(W, st.y) !== 3 && t - st.t > K.DAY * 0.3) { W.structs.splice(i, 1); K.log(W, 'The snow person has melted. Only its ' + (st.hat || 'stick arms') + ' lie in the wet grass.', 'world'); W.agents.forEach(function (a) { K.feel(a, 'sad', 0.12); }); }
    else if (st.type === 'sandcastle' && (t - st.t > K.DAY * 1.2 || (W.weather.k === 'storm' && t - st.t > 200))) W.structs.splice(i, 1);
  }
  // the tower is lit by whoever tends it; one night, something answers
  var tower = W.structs.find(function (q) { return q.type === 'work' && q.w === 'tower' && q.done; });
  if (tower && tower.lit && h > 6.5 && h < 17) tower.lit = 0;
  if (tower && tower.lit && !W.answer && (W.towerNights || 0) >= 3 && (h > 22 || h < 3) && W.weather.k !== 'storm' && W.weather.k !== 'fog') {
    W.answer = t; W.nextMail = t + K.DAY * 2.5;
    K.log(W, 'Far out on the black water, a light. It goes out. It comes back. Someone is answering.', 'wonder');
    W.agents.forEach(function (a) {
      if (a.down) return; if (a.asleep) { K.wake(W, a); a.act = null; a.plan = []; a.goal = null; }
      K.feel(a, 'wonder', 1); K.feel(a, 'joy', 0.6); a.needs.novelty = 1; a.emote = { k: '!', t: t }; K.think(a, 'answer');
      K.remember(W, a, 'answer', 'We lit our tower, and across the dark sea another fire answered. We are not the only ones.', 1, 1, { core: 1, subj: 'the light that answered' });
    });
    if (K.onBig) K.onBig('voyage', W.agents[0]);
  }
  if (W.answer && t >= (W.nextMail || 0) && h > 7 && h < 16 && W.agents.some(function (a) { return K.isHome(W, a); })) {
    W.nextMail = t + K.DAY * K.rf(3, 6); W.mailN = (W.mailN || 0) + 1;
    var m = K.SEA_MAIL[W.mailN - 1];
    if (!m && W.structs.concat([]).length) m = { id: K.pick(['bottle', 'pearl', 'glass', 'figurine']), t: K.pick(['The tide leaves something at the edge of the beach.', 'Something small washes in from the direction of the other light.']), m: 'Another gift from the other light.' };
    var spot = null; for (var q = 0; q < 300 && !spot; q++) { var sp = K.patchSpot(W, 1), x = sp.x, y = sp.y; if (K.ter(W, x, y) === K.T.SAND && !K.onIslet(W, x, y) && !K.structAt(W, x, y) && (K.isSea(W, x + 1, y) || K.isSea(W, x, y - 1) || K.isSea(W, x, y + 1) || K.isSea(W, x - 1, y))) spot = [x, y]; }
    if (spot) { var it = K.newItem(W, m.id); it.mail = 1; it.mt = m.m; K.dropItem(W, spot[0], spot[1], it); W.mail = { x: spot[0], y: spot[1], id: m.id, t: t }; K.fx(W, 'gift', spot[0], spot[1]); K.log(W, m.t, W.mailN <= K.SEA_MAIL.length ? 'wonder' : 'world'); }
  }
  // a year
  if (day > 1 && (day - 1) % (K.SEASON_DAYS * 4) === 0 && W.yearDone !== day && h > 9) {
    W.yearDone = day; var y2 = K.yearOf(t) - 1;
    K.log(W, y2 === 1 ? 'A whole year since they woke on the grass. The light is the same as that first morning, and they both notice.' : y2 + ' years since they woke on the grass.', 'hope');
    W.agents.forEach(function (a) { if (a.down) return; K.feel(a, 'wonder', 0.3); K.feel(a, 'love', 0.2); K.think(a, 'year'); K.remember(W, a, 'year', y2 === 1 ? 'The seasons came all the way round. We have been here one whole year.' : 'Year ' + (y2 + 1) + ' begins, and we are still here.', 0.8, 0.9, { core: 1, subj: 'the year coming round' }); a.cool.l_story = 0; });
  }
  // the edges wear smooth: closeness needs tending, and anger cools
  if (t % 1200 === 0) W.agents.forEach(function (a) { if (a.om.aff > 0.5) a.om.aff -= (a.om.aff - 0.5) * 0.03; else if (a.om.aff < 0.2) a.om.aff += 0.004; a.om.grudge = Math.max(0, (a.om.grudge || 0) - 0.02); });
  // rabbits that chose somebody
  W.animals.forEach(function (an) { if (an.tame == null) return; var o = W.agents[an.tame]; if (!o || o.onIslet) return; var d = K.dist(an.x, an.y, o.x, o.y); if (d > 2.4) { var tx = Math.round(o.x + K.rf(-1.4, 1.4)), ty = Math.round(o.y + K.rf(-1.4, 1.4)); if (K.walkable(W, tx, ty)) { an.tx = tx; an.ty = ty; } if (d > 40) return; if (d > 12 && K.walkable(W, Math.round(o.x), Math.round(o.y)) && !o.asleep) { an.lost = (an.lost || 0) + 1; if (an.lost > 14) { an.x = an.tx = Math.round(o.x); an.y = an.ty = Math.round(o.y); an.lost = 0; } } else an.lost = 0; } });
};
K.petOf = function (W, a) { return W.animals.find(function (an) { return an.tame === a.idn; }); };

// ---- small joys. Each: name (panel), doing, dur, near (where), done
K.beachSpot = function (W, a) { var best = null, bd = 1e9; for (var y = Math.round(a.y) - 20; y <= a.y + 20; y++) for (var x = Math.round(a.x) - 20; x <= a.x + 20; x++) { if (!K.inb(W, x, y)) continue; var i = y * W.w + x; if (W.ter[i] !== K.T.SAND || !a.seen[i] || W.obj[i]) continue; if (!K.sameLand(W, x, y, a.x, a.y) || K.structAt(W, x, y)) continue; if (!(K.isSea(W, x + 1, y) || K.isSea(W, x - 1, y) || K.isSea(W, x, y + 1) || K.isSea(W, x, y - 1))) continue; var d = K.dist(x, y, a.x, a.y) + K.hash2(x, y + K.dayOf(W.t)) * 5; if (d < bd) { bd = d; best = { x: x, y: y, d: d }; } } return best; };
K.fun = function (a, f, n) { a.needs.fun = Math.min(1, a.needs.fun + f); a.needs.novelty = Math.min(1, a.needs.novelty + (n || 0)); };
K.isWith = function (W, a, k) { var o = K.findOther(W, a); return o && !o.asleep && K.dist(o.x, o.y, a.x, a.y) < 4 && (!k || o.act && o.act.lk === k || o.lastL === k && W.t - o.lastLT < 200) ? o : null; };
K.closer = function (W, a, o, amt) { a.om.aff = K.clamp(a.om.aff + amt, -1, 1); o.om.aff = K.clamp(o.om.aff + amt, -1, 1); a.needs.social = Math.min(1, a.needs.social + 0.15); o.needs.social = Math.min(1, o.needs.social + 0.15); };
K.once = function (W, key) { W.once = W.once || {}; if (W.once[key]) return false; W.once[key] = W.t; return true; };
K.invite = function (W, a, k, near, dur) {
  var o = K.findOther(W, a); if (!o || o.asleep || o.down || o.onIslet !== a.onIslet || W.convo || K.dist(o.x, o.y, a.x, a.y) > 14 || (o.om.grudge || 0) > 0.2) return false;
  if (o.goal && (K.isUrgent(o.goal.g) || o.goal.g === 'l_' + k) || o.act && o.act.k === 'craft') return false;
  if (K.chance(0.25 - o.om.aff * 0.2)) return false;
  K.endAct(W, o); o.goal = { g: 'l_' + k, u: 1, why: K.nameOf(W, a) + ' asked', t0: W.t }; o.plan = [{ a: 'go', who: a.idn, near: near || 1.6 }, { a: 'lact', k: k, dur: dur || 140, guest: 1 }];
  return true;
};
K.LIFE = {
  raise: { name: 'Build together', doing: 'raising stones', done: function (W, a, act) {
    var s = W.structs.find(function (q) { return q.id === act.st.sid; }); if (!s || s.done) return;
    var n = 0; K.workNeeds(s).forEach(function (k) { a.inv.slice().forEach(function (it) { if (it.id === k && (s.got[k] || 0) < K.WORKS[s.w].need[k]) { a.inv.splice(a.inv.indexOf(it), 1); s.got[k] = (s.got[k] || 0) + 1; n++; } }); });
    if (!n) return; K.fx(W, 'poof', s.x, s.y); K.fun(a, 0.06, 0.02); K.feel(a, 'pride', 0.15); s.hands = s.hands || {}; s.hands[a.idn] = (s.hands[a.idn] || 0) + n;
    var f = K.workFrac(s), was = s.half; if (f >= 0.5 && !was) { s.half = 1; K.log(W, 'The ' + K.WORKS[s.w].name + ' is half built.', 'hope', a.idn); K.think(a, 'work_half', { x: K.WORKS[s.w].d }); }
    if (f >= 1) {
      s.done = W.t; W.lastWork = W.t; W.agents.forEach(function (p) { if (p.down) return; K.feel(p, 'pride', 0.9); K.feel(p, 'joy', 0.7); K.fun(p, 0.5, 0.4); p.emote = { k: 'spark', t: W.t }; K.remember(W, p, 'work', 'We finished ' + K.WORKS[s.w].d + '. It will be here after us.', 1, 1, { core: 1, subj: K.WORKS[s.w].d }); if (p.amb && p.amb.work) { p.amb = null; p.ambRest = W.t + K.DAY; } });
      K.closer(W, W.agents[0], W.agents[1], 0.15); K.think(a, 'work_done', { x: K.WORKS[s.w].d });
      K.log(W, (s.w === 'figure' ? 'They have raised a great figure, in memory of ' + (s.of || 'the first morning') + '. ' : '') + K.WORKS[s.w].line, 'hope', a.idn); K.fx(W, 'build', s.x, s.y); if (K.onBig) K.onBig('discovery', a);
    }
  } },
  light: { name: 'Light the tower', doing: 'lighting the tower', done: function (W, a, act) {
    var s = W.structs.find(function (q) { return q.id === act.st.sid; }), f = K.invFind(a, 'log') || K.invFind(a, 'stick') || K.invFind(a, 'charcoal'); if (!s || !f) return;
    a.inv.splice(a.inv.indexOf(f), 1); s.lit = 1; W.towerNights = (W.towerNights || 0) + 1; K.fx(W, 'spark', s.x, s.y); K.feel(a, 'pride', 0.3); K.feel(a, 'wonder', 0.3); K.fun(a, 0.1, 0.1);
    if (K.once(W, 'lit')) { K.log(W, K.nameOf(W, a) + ' lights the tower for the first time. The whole shore turns gold.', 'hope', a.idn); K.remember(W, a, 'work', 'I lit the tower. The fire stood in the sky.', 0.9, 0.95, { core: 1, subj: 'the fire in the sky' }); }
  } },
  read: { name: 'Read the old marks', doing: 'tracing the old marks with a finger', done: function (W, a) {
    var n = W.ruin || 0; if (n >= K.RUIN.length) return; W.ruin = n + 1; var o = K.findOther(W, a), txt = K.RUIN[n].replace('{n}', K.nameOf(W, K.chance(0.5) ? a : o));
    K.log(W, 'The old stone, mark ' + (n + 1) + ' of ' + K.RUIN.length + '. ' + txt, 'wonder', a.idn); K.feel(a, 'wonder', 0.8); a.needs.novelty = Math.min(1, a.needs.novelty + 0.5); a.emote = { k: '?', t: W.t };
    K.remember(W, a, 'ruin', txt, 0.3, 0.9, { core: 1, subj: 'the old marks' }); a.thoughts.push({ t: W.t, text: txt, k: 'ruin' });
    if (n + 1 === K.RUIN.length) { K.think(a, 'ruin_end'); W.agents.forEach(function (p) { p.ambRest = 0; }); W.lastWork = 0; if (K.onBig) K.onBig('voyage', a); }
  } },
  mail: { name: 'See what the sea brought', doing: 'looking at what the sea brought', done: function (W, a, act) {
    if (!W.mail) return; var arr = W.gi[K.idx(W, W.mail.x, W.mail.y)] || [], it = arr.find(function (q) { return q.mail; }); W.mail = null; if (!it) return;
    arr.splice(arr.indexOf(it), 1); if (!arr.length) delete W.gi[K.idx(W, act.st.x, act.st.y)]; var o = K.findOther(W, a);
    K.addInv(W, a, it); K.feel(a, 'wonder', 0.9); a.needs.novelty = 1; a.emote = { k: '!', t: W.t }; var tx = it.mt.replace('{o}', K.nameOf(W, o)); a.thoughts.push({ t: W.t, text: tx, k: 'mail' }); K.remember(W, a, 'mail', tx, 0.7, 0.9, { core: 1, subj: 'what the sea brought' });
  } },
  snowman: { name: 'Build a snow person', doing: 'rolling snow', done: function (W, a) {
    K.fun(a, 0.35, 0.15); K.feel(a, 'joy', 0.4); if (W.structs.filter(function (s) { return s.type === 'snowman'; }).length >= 2) return;
    var t = K.freeTileNear(W, a.x, a.y, 3); if (!t) return; var s = K.addStruct(W, 'snowman', t[0], t[1], a.idn); s.hat = K.pick(['stick arms', 'shell eyes', 'flat stone hat']);
    if (K.once(W, 'snowman')) K.log(W, K.nameOf(W, a) + ' rolled snow into a person. It has a face.', 'art', a.idn); K.remember(W, a, 'play', 'We made a person out of snow.', 0.7, 0.5, { subj: 'the snow person' });
    var o = K.isWith(W, a); if (o) { K.fun(o, 0.15, 0.1); K.closer(W, a, o, 0.03); }
  } },
  sandcastle: { name: 'Play in the sand', doing: 'building with wet sand', done: function (W, a, act) {
    K.fun(a, 0.3, 0.08); K.feel(a, 'joy', 0.3); if (!act.st.guest && W.structs.filter(function (s) { return s.type === 'sandcastle'; }).length < 2) { var t = K.freeTileNear(W, a.x, a.y, 2); if (t && K.ter(W, t[0], t[1]) === K.T.SAND) K.addStruct(W, 'sandcastle', t[0], t[1], a.idn); }
    if (K.once(W, 'sandcastle')) K.log(W, K.nameOf(W, a) + ' built a tiny house out of sand, for nobody, and laughed.', 'art', a.idn);
  } },
  swim: { name: 'Swim', doing: 'swimming', done: function (W, a, act) {
    K.unswim(a, act); K.fun(a, 0.35, 0.08); a.wet = 0.6; K.feel(a, 'joy', 0.35); if (K.once(W, 'swim')) { K.log(W, K.nameOf(W, a) + ' walked into the sea and found out about floating.', 'discovery', a.idn); K.remember(W, a, 'play', 'I let go of the ground and the sea held me up.', 0.8, 0.8, { core: 1, subj: 'floating in the sea' }); }
    var o = K.isWith(W, a, 'swim'); if (o) K.closer(W, a, o, 0.02);
  } },
  skim: { name: 'Skip stones', doing: 'skipping stones', done: function (W, a) {
    var s = K.invFind(a, 'stone'); if (s) a.inv.splice(a.inv.indexOf(s), 1); a.skims = (a.skims || 0) + 1; var n = 1; while (n < 24 && K.chance(0.52 + Math.min(0.22, a.skims * 0.006))) n++;
    K.fun(a, 0.22, 0.04); if (n > (W.skim ? W.skim.n : 3)) { W.skim = { n: n, by: a.idn, t: W.t }; K.log(W, K.nameOf(W, a) + ' skipped a stone ' + n + ' times. A new best!', 'art', a.idn); K.feel(a, 'pride', 0.5); a.emote = { k: 'spark', t: W.t }; }
  } },
  stars: { name: 'Watch the stars', doing: 'lying back, watching the stars', done: function (W, a) {
    K.fun(a, 0.22, 0.2); K.feel(a, 'wonder', 0.4); a.em.fear *= 0.5; var o = K.isWith(W, a, 'stars'); if (o) K.closer(W, a, o, 0.03); W.stars = W.stars || [];
    if (W.stars.length < 16 && K.chance(0.4 + (a.hobby === 'stargazing' ? 0.15 : 0))) {
      var pool = a.eps.filter(function (e) { return e.subj && e.v > -0.2; }).map(function (e) { return e.subj; }).concat(['the two people', 'the rabbit', 'the great fish', 'the long river', 'the open hand', 'the little fire', 'the crab', 'the leaning tree', 'the sleeper', 'the broken pot', 'the three berries']);
      var nm = K.pick(pool.filter(function (p) { return p.length < 34 && !W.stars.some(function (s) { return s.n === p; }); })); if (nm) { W.stars.push({ n: nm, by: a.idn, t: W.t }); K.log(W, K.nameOf(W, a) + ' found a shape in the stars and named it: ' + nm.replace(/^the /, 'the ') + '.', 'art', a.idn); K.remember(W, a, 'star', 'There is a shape in the stars. I call it ' + nm + '.', 0.6, 0.6, { subj: 'a shape in the stars' }); }
    }
  } },
  sit: { name: 'Watch the sun go down', doing: 'watching the light on the water', done: function (W, a) {
    K.fun(a, 0.18, 0.06); a.em.anger *= 0.4; a.em.fear *= 0.6; var o = K.isWith(W, a, 'sit'); K.feel(a, o ? 'love' : 'wonder', 0.2); if (o) { K.closer(W, a, o, 0.03); if (!a.satOnce) { a.satOnce = 1; K.remember(W, a, 'together', K.nameOf(W, o) + ' and I watched the sun go into the sea. We did not need any words.', 0.9, 0.85, { core: 1, subj: 'the sun going into the sea' }); } }
  } },
  dance: { name: 'Dance', doing: 'dancing', done: function (W, a) { K.fun(a, 0.35, 0.08); K.feel(a, 'joy', 0.5); var o = K.isWith(W, a); if (o) K.closer(W, a, o, 0.04); if (K.once(W, 'dance')) K.log(W, K.nameOf(W, a) + ' started moving to the music and could not stop.', 'love', a.idn); } },
  feed: { name: 'Make friends with a rabbit', doing: 'holding very still, one hand out', tick: function (W, a, act) { var an = W.animals.find(function (q) { return q.id === act.st.an; }); if (an) an.calm = W.t + 40; if (an && W.t % 24 === 0 && K.dist(an.x, an.y, a.x, a.y) > 1.3) { an.tx = Math.round(a.x + (an.x > a.x ? 1 : -1)); an.ty = Math.round(a.y); } }, done: function (W, a, act) {
    var an = W.animals.find(function (q) { return q.id === act.st.an; }), f = K.invFind(a, 'berry') || K.invFind(a, 'grain') || K.invFind(a, 'apple'); if (!an || !f) return; a.inv.splice(a.inv.indexOf(f), 1);
    an.trust = (an.trust || 0) + 0.2 + a.traits.agree * 0.15; an.calm = W.t + 200; K.fun(a, 0.2, 0.1); K.feel(a, 'love', 0.12);
    if (an.trust >= 1 && !K.petOf(W, a)) { an.tame = a.idn; an.nm = K.cap(K.inventWord(a, 'a_rabbit')); K.feel(a, 'love', 0.5); a.emote = { k: 'heart', t: W.t }; K.log(W, 'A rabbit has decided to stay with ' + K.nameOf(W, a) + '. ' + (a.look.fem ? 'She' : 'He') + ' calls it ' + an.nm + '.', 'love', a.idn); K.remember(W, a, 'pet', 'The rabbit came to my hand and did not run. I call it ' + an.nm + '.', 0.9, 0.95, { core: 1, subj: an.nm + ' the rabbit' }); if (K.onBig) K.onBig('love', a); }
    else if (!a.fedOnce) { a.fedOnce = 1; K.think(a, 'rabbit_near'); }
  } },
  pet: { name: 'Cuddle their rabbit', doing: 'cuddling their rabbit', done: function (W, a) { K.fun(a, 0.2, 0.02); a.em.sad *= 0.4; a.em.lonely *= 0.4; a.needs.social = Math.min(1, a.needs.social + 0.12); K.feel(a, 'love', 0.1); a.emote = { k: 'heart', t: W.t }; } }
};
K.unswim = function (a, act) { if (act && act.lk === 'swim' && act.sx != null) { a.x = act.sx; a.y = act.sy; act.sx = null; } };
// two stories told often become legends
K.tellStory = function (W, a, b) {
  var best = a.eps.filter(function (e) { return e.subj && e.k !== 'hope' && (e.core || e.s > 0.4); }); if (!best.length) return;
  W.legends = W.legends || [];
  var ep = K.wpick(best, function (e) { var L = W.legends.find(function (l) { return l.s === e.subj; }); return (0.3 + e.s + Math.abs(e.v)) * (L ? 1.4 / (1 + L.n * 0.12) : 1) * (e.subj === a.lastTale ? 0.1 : 1); }); a.lastTale = ep.subj;
  var L = W.legends.find(function (l) { return l.s === ep.subj; }), first = !L; if (!L) { L = { s: ep.subj, txt: ep.txt, n: 0, by: a.idn, t: ep.t }; W.legends.push(L); } L.n++; L.last = W.t;
  if (W.legends.length > 24) { W.legends.sort(function (p, q) { return q.n * 5 + (q.last || 0) / K.DAY - p.n * 5 - (p.last || 0) / K.DAY; }); W.legends.length = 24; }
  K.fun(a, 0.2, first ? 0.1 : 0.03); K.fun(b, 0.25, first ? 0.25 : 0.05); K.feel(b, ep.v < 0 ? 'fear' : 'wonder', 0.25); K.closer(W, a, b, 0.02); ep.s = Math.min(1, ep.s + 0.15);
  K.think(b, 'heard_story', { x: K.nameOf(W, a), y: ep.subj }); if (first) K.remember(W, b, 'story', 'By the fire, ' + K.nameOf(W, a) + ' told me about ' + ep.subj + '.', 0.5, 0.45, { subj: K.nameOf(W, a) + '\'s story' });
  if (L.n === 5) K.log(W, 'The story of ' + L.s + ' has been told so many times that it has grown. It is a legend now.', 'love', a.idn);
};

// ---- quarrels, and making up
K.CAUSE = { food: ['the last of the food', 'who ate the berries'], cold: ['the fire going out', 'who should have brought wood'], tired: ['making noise in the night', 'nothing at all'], any: ['the right way to stack a fire', 'a word that means two different things', 'whose turn it was to fetch water', 'where a thing was put down', 'who is better at finding stones'] };
K.maybeQuarrel = function (W, A, B, kind) {
  if (kind !== 'chat' || W.t - (W.lastQuarrel || 0) < K.DAY * 3 || K.dayOf(W.t) < 4) return false;
  var p = 0.012; [A, B].forEach(function (a) { p += Math.max(0, 0.25 - K.mood(a)) * 0.09 * (0.5 + a.traits.neuro) * (1.3 - a.traits.agree) + a.em.anger * 0.1; }); if (!K.chance(p)) return false;
  var n = A.needs, m = B.needs, c = Math.min(n.food, m.food) < 0.3 ? 'food' : Math.min(n.warmth, m.warmth) < 0.35 ? 'cold' : Math.min(n.energy, m.energy) < 0.25 ? 'tired' : 'any', about = K.pick(K.CAUSE[c]);
  W.lastQuarrel = W.t; [A, B].forEach(function (a) { var o = a === A ? B : A; a.om.aff = K.clamp(a.om.aff - 0.14, -1, 1); a.om.grudge = 0.4 + (1 - a.traits.agree) * 0.4; a.om.gt = W.t; K.feel(a, 'anger', 0.6); K.feel(a, 'sad', 0.2); a.emote = { k: 'cross', t: W.t }; K.think(a, 'quarrel', { x: K.nameOf(W, o), y: about }); K.remember(W, a, 'quarrel', K.nameOf(W, o) + ' and I quarrelled about ' + about + '.', -0.6, 0.6, { subj: 'the quarrel' }); a.cool.talk = W.t + K.DAY * 0.35; });
  K.utter(W, A, B, ['you', 'bad'], function () { return true; }, '!'); K.log(W, K.nameOf(W, A) + ' and ' + K.nameOf(W, B) + ' quarrelled about ' + about + '.', 'danger', A.idn); return true;
};
K.makeUp = function (W, a, b) {
  K.utter(W, a, b, ['sorry'], function () { return true; }, '.'); var big = Math.max(a.om.grudge || 0, b.om.grudge || 0) > 0.3; a.om.grudge = b.om.grudge = 0; [a, b].forEach(function (p) { p.em.anger *= 0.15; p.em.sad *= 0.4; K.feel(p, 'love', 0.35); p.emote = { k: 'heart', t: W.t }; p.cool.talk = 0; }); K.closer(W, a, b, 0.2);
  K.log(W, K.nameOf(W, a) + ' went to ' + K.nameOf(W, b) + ' first. They made up.', 'love', a.idn); if (big) { K.remember(W, a, 'makeup', 'I said sorry first. It was hard, and then it was easy.', 0.8, 0.75, { subj: 'saying sorry' }); K.remember(W, b, 'makeup', K.nameOf(W, a) + ' came and said sorry. I was sorry too.', 0.8, 0.75, { subj: 'saying sorry' }); }
};

// ---- the choices all this adds to a mind
K.lifeGoals = function (W, a, add, c) {
  var n = a.needs, tr = a.traits, t = W.t, h = K.hourOf(t), o = c.other, s = K.seasonAt(W, a.y), wk = W.weather.k, sun = K.sunOf(t), ok = n.food > 0.35 && n.water > 0.3 && n.warmth > 0.42 && a.sick < 0.15 && n.health > 0.5;
  if (o && !o.down && !o.asleep && (a.om.grudge || 0) > 0 && !a.onIslet === !o.onIslet && t - (a.om.gt || 0) > K.DAY * 0.12) add('makeup', (0.4 + tr.agree * 1.3) * Math.min(1, (t - a.om.gt) / (K.DAY * 0.6)) + a.om.aff * 0.4, 'the quarrel still hurts');
  if (o && o.onIslet && !a.onIslet && W.structs.some(function (q) { return q.type === 'raft' && !K.onIslet(W, q.x, q.y); })) add('rescue', 2.6 + a.om.aff * 0.6, K.nameOf(W, o) + ' is stuck across the water');
  if (!ok) return;
  if (a.amb && !a.amb.work && sun > 0) { if (a.amb.try || a.recipes[a.amb.rid] || a.amb.next && a.recipes[a.amb.next] || !a.amb.next && !a.amb.seek || a.amb.next === 'salt' && !a.known.items.pot_seawater || a.amb.seek && K.probes(W, a).some(function (p) { return p.s.i === a.amb.seek && K.canGet(a, p.s.tool); })) add('dream', 0.68 + tr.consc * 0.35 + (a.amb.try ? 0.15 : 0) + (a.goal && a.goal.g === 'dream' ? 0.25 : 0), 'dreams of ' + K.ambText(W, a)); }
  if (sun > 0.2) { var pr = K.probes(W, a).find(function (p) { return K.hasTool(a, p.s.tool); }); if (pr) add('probe', 0.55 + tr.open * 0.5 + tr.iq * 0.2, 'what will this tool do?'); }
  if (a.gifts && a.gifts.length && !a.onIslet) add('fetch', 1.5, 'something fell from the sky');
  if (a.amb && a.amb.work && sun > 0 && K.isHome(W, a) && K.workOf(W)) add('work', 0.88 + tr.consc * 0.3 + (a.goal && a.goal.g === 'work' ? 0.25 : 0), 'building ' + K.ambText(W, a));
  var hunts = Math.max(a.desires.hunt || 0, a.amb && K.CATCH[a.amb.seek] === 'hunt' ? 0.75 : 0); if (!a.onIslet && hunts > 0.3 && K.bestTool(a, 'hunt') > 0 && a.beasts.rabbit && t - a.beasts.rabbit.t < K.DAY && sun > 0.3) add('hunt', hunts * 0.9, 'a rabbit was near');
  var fishes = Math.max(a.desires.fish || 0, a.amb && a.amb.seek === 'fish_raw' ? 0.75 : 0, n.food < 0.6 ? 0.45 : 0); if (fishes > 0.3 && K.bestTool(a, 'fish') > 0 && a.beasts.fish && sun > 0.3) add('fish', fishes * (0.6 + K.bestTool(a, 'fish') * 0.25), 'fish in the water');
  var tower = W.structs.find(function (q) { return q.type === 'work' && q.w === 'tower' && q.done; }); if (tower && !tower.lit && h > 18.5 && h < 22 && K.isHome(W, a) && wk !== 'storm') add('beacon', 1.25 + (W.answer ? 0.1 : 0.3), 'the tower should be lit');
  if (W.mail && K.isHome(W, a) && sun > 0.2) add('l_mail', 2.2, 'something is on the beach');
  if (a.onIslet && (W.ruin || 0) < K.RUIN.length && a.known.kinds.ruin && sun > 0.2) add('l_read', 1.7, 'the old marks');
  if (t < (a.cool.leis || 0)) return;
  var bored = (1 - n.fun), L = function (k, u, why) { add('l_' + k, u * (0.25 + bored * 0.9), why); };
  var grud = (a.om.grudge || 0) > 0.1, near = o && !o.asleep && !o.down && !grud && K.dist(o.x, o.y, a.x, a.y) < 12 && !a.onIslet === !o.onIslet;
  if (s === 3 && sun > 0.4 && n.warmth > 0.6 && W.structs.filter(function (q) { return q.type === 'snowman'; }).length < 2 && !a.onIslet) L('snowman', 1.1, 'so much snow');
  if ((s === 1 || s === 0 && K.tempAt(W, a.y) > 14) && sun > 0.5 && wk !== 'storm' && wk !== 'rain') { L('sandcastle', 0.55 + tr.open * 0.3, 'warm sand'); if (s === 1 && K.tempAt(W, a.y) > 18 && a.fear !== 'deep water') L('swim', 1.0, 'hot day'); }
  if (sun > 0.3 && s !== 3) L('skim', 0.6, 'flat stones, still water');
  if (sun < 0.25 && wk === 'clear' && n.energy > 0.3 && (h > 19 && h < 23.5)) add('l_stars', (0.75 + tr.open * 0.7 + (a.hobby === 'stargazing' ? 0.6 : 0)) * (0.5 + bored * 0.6) + 0.95, 'a clear night');
  if (h > 17.2 && h < 19.2 && wk !== 'rain' && wk !== 'storm' && wk !== 'fog') L('sit', 0.75 + (near ? a.om.aff * 0.5 : 0), 'the light is going gold');
  if (near && o.act && o.act.k === 'play') add('l_dance', 1.2 + tr.extra * 0.7 + bored * 0.4, K.nameOf(W, o) + ' is playing');
  if (near && (h > 18 || h < 1) && a.eps.length > 6) L('story', 0.95 + tr.extra * 0.4 + (W.structs.some(function (q) { return K.isLit(q) && K.dist(q.x, q.y, a.x, a.y) < 9; }) ? 0.5 : 0), 'a story to tell');
  var pet = K.petOf(W, a); if (pet) { if (K.dist(pet.x, pet.y, a.x, a.y) < 8) L('pet', 0.5 + a.em.sad + a.em.lonely, pet.nm + ' is here'); }
  else if (!a.onIslet && sun > 0.3 && K.dayOf(t) > 5 && a.beasts.rabbit && t - a.beasts.rabbit.t < 900 && (K.invFind(a, 'berry') || K.invFind(a, 'grain') || K.invFind(a, 'apple'))) L('feed', 0.45 + tr.agree * 0.9, 'a rabbit is watching');
};
K.lifePlan = function (W, a, g) {
  if (g.g === 'odyssey' || g.g === 'reunite' || g.g === 'homeward' || g.g === 'trek') return K.travelPlan(W, a, g);
  var o = K.findOther(W, a), k = g.g.indexOf('l_') === 0 ? g.g.slice(2) : null, st, b, w;
  if (k && k !== 'mail' && k !== 'read') a.cool.leis = W.t + 260;
  switch (g.g) {
    case 'dream': return K.planDream(W, a);
    case 'rescue': return K.planSail(W, a, true);
    case 'work': return K.planWork(W, a);
    case 'probe': return K.planProbe(W, a);
    case 'fetch': while (a.gifts.length) { var gf = a.gifts.shift(), arr = W.gi[K.idx(W, gf.x, gf.y)]; if (arr && arr.some(function (q) { return q.id === gf.id; }) && K.sameLand(W, gf.x, gf.y, a.x, a.y)) return [{ a: 'go', x: gf.x, y: gf.y, adj: !K.walkable(W, gf.x, gf.y) }, { a: 'take', x: gf.x, y: gf.y, i: gf.id }]; } return null;
    case 'hunt': return [{ a: 'hunt', k: 'rabbit' }];
    case 'fish': return K.planFish(W, a);
    case 'makeup': return [{ a: 'go', who: o.idn }, { a: 'lsorry' }];
    case 'beacon': w = W.structs.find(function (q) { return q.type === 'work' && q.w === 'tower' && q.done; }); if (!w) return null; st = K.obtain(W, a, 'fuel', K.simOf(a), 1, { filter: function (id) { return id === 'stick' || id === 'log' || id === 'charcoal'; } }); return st && st.concat([{ a: 'go', x: w.x, y: w.y, adj: true }, { a: 'lact', k: 'light', dur: 60, sid: w.id }]);
    case 'l_mail': return W.mail ? [{ a: 'go', x: W.mail.x, y: W.mail.y, adj: true }, { a: 'lact', k: 'mail', dur: 60, x: W.mail.x, y: W.mail.y }] : null;
    case 'l_read': w = K.nearTile(W, a.x, a.y, 14, function (i) { return W.obj[i] && W.obj[i].k === 'ruin'; }); return w && [{ a: 'go', x: w.x, y: w.y, adj: true }, { a: 'lact', k: 'read', dur: 150 }];
    case 'l_snowman': K.think(a, 'l_snow'); K.invite(W, a, 'snowman', 2, 100); return [{ a: 'lact', k: 'snowman', dur: 170 }];
    case 'l_sandcastle': b = K.beachSpot(W, a); if (!b || b.d > 16) return null; return [{ a: 'go', x: b.x, y: b.y }, { a: 'lact', k: 'sandcastle', dur: 160, ask: 1 }];
    case 'l_swim': b = K.beachSpot(W, a); if (!b || b.d > 18) return null; return [{ a: 'go', x: b.x, y: b.y }, { a: 'lact', k: 'swim', dur: 170, ask: 1 }];
    case 'l_skim': w = K.waterTiles(W, a, K.chance(0.6)); if (!w || w.d > 14) return null; st = K.obtain(W, a, 'stone', K.simOf(a), 2, { filter: function (id) { return id === 'stone'; } }); return st && st.concat([{ a: 'go', x: w.x, y: w.y, adj: true }, { a: 'lact', k: 'skim', dur: 70 }]);
    case 'l_stars': K.think(a, 'l_stars'); K.invite(W, a, 'stars', 1.4, 150); return [{ a: 'lact', k: 'stars', dur: 190 }];
    case 'l_sit': w = W.structs.find(function (q) { return q.type === 'bench' && K.here(W, a, q, 12); }); b = w && K.dist(w.x, w.y, a.x, a.y) < 12 ? { x: w.x, y: w.y, d: 1 } : K.beachSpot(W, a); if (!b || b.d > 16) return null; return [{ a: 'go', x: b.x, y: b.y }, { a: 'lact', k: 'sit', dur: 200, ask: 1 }];
    case 'l_dance': return [{ a: 'go', who: o.idn, near: 2.4 }, { a: 'lact', k: 'dance', dur: 130 }];
    case 'l_story': return [{ a: 'go', who: o.idn }, { a: 'talk', kind: 'story' }];
    case 'l_pet': w = K.petOf(W, a); if (!w) return null; w.calm = W.t + 200; return [{ a: 'lact', k: 'pet', dur: 70 }];
    case 'l_feed': w = null; W.animals.forEach(function (an) { if (an.k === 'rabbit' && an.tame == null && K.dist(an.x, an.y, a.x, a.y) < 9 && (!w || (an.trust || 0) > (w.trust || 0))) w = an; }); if (!w) return null; w.calm = W.t + 160; return [{ a: 'go', x: Math.round(w.x), y: Math.round(w.y), adj: true }, { a: 'lact', k: 'feed', dur: 90, an: w.id }];
  }
  return null;
};
K.lifeStep = function (W, a, st) {
  var o = K.findOther(W, a);
  if (st.a === 'lsorry') { if (o && !o.asleep && K.dist(o.x, o.y, a.x, a.y) < 3) { K.makeUp(W, a, o); a.act = { k: 'wait', t: 40 }; } return true; }
  if (st.a !== 'lact') return false;
  if (st.ask) K.invite(W, a, st.k, st.k === 'sit' ? 1.3 : 2, st.dur - 30);
  a.act = { k: 'lact', lk: st.k, t: st.dur, st: st };
  if (st.k === 'swim') { var spot = null; [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (d) { if (!spot && K.ter(W, Math.round(a.x) + d[0], Math.round(a.y) + d[1]) === K.T.SEA) spot = d; }); if (!spot) { a.act = null; return true; } a.act.sx = a.x; a.act.sy = a.y; a.x = Math.round(a.x) + spot[0]; a.y = Math.round(a.y) + spot[1]; }
  return true;
};
K.lifeRun = function (W, a, act) {
  var d = K.LIFE[act.lk]; if (d.tick) d.tick(W, a, act); if (act.lk === 'dance' || act.lk === 'raise' || act.lk === 'sandcastle' || act.lk === 'snowman') a.walk += 0.35;
  if (act.lk === 'swim') { a.x += Math.sin(W.t / 26 + a.idn) * 0.012; a.needs.warmth = Math.max(0, a.needs.warmth - 1 / 2600); } a.lastL = act.lk; a.lastLT = W.t;
};
K.lifeTick = function (W, a) {
  var t = W.t + a.idn * 57;
  if (t % 200 === 0 && !a.asleep && !a.down) K.lifeWants(W, a);
  if (t % 120 === 0) K.ambTick(W, a);
  if (t % 900 === 0 && (W.ruin || 0) < K.RUIN.length && a.known.kinds.ruin && (a.desires.travel || 0) < 0.85) K.want(a, 'travel', 0.05);
};
K.lifeName = function (g) { return g.indexOf('l_') === 0 ? g === 'l_story' ? 'Tell a story' : (K.LIFE[g.slice(2)] || {}).name || g : null; };

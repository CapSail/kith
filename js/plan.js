'use strict';
// Kith — thinking ahead. Turning a goal into steps: where to find things, which tools are needed,
// which recipes lead there. Plans are built from what each person BELIEVES, which can be wrong or stale.

K.SRC_BY_ITEM = {};
for (var _k in K.SOURCES) K.SOURCES[_k].forEach(function (s) { (K.SRC_BY_ITEM[s.i] = K.SRC_BY_ITEM[s.i] || []).push({ k: _k, s: s }); });
K.IDS_BY_SPEC = {};
K.idsFor = function (spec) {
  if (K.IDS_BY_SPEC[spec]) return K.IDS_BY_SPEC[spec];
  var out = Object.keys(K.ITEMS).filter(function (id) { return K.matches(id, spec) || K.toolPower(id, spec) > 0; });
  K.IDS_BY_SPEC[spec] = out;
  return out;
};
K.sameLand = function (W, x1, y1, x2, y2) { return K.onIslet(W, Math.round(x1), Math.round(y1)) === K.onIslet(W, Math.round(x2), Math.round(y2)); };
K.simOf = function (a) { var inv = {}; a.inv.forEach(function (it) { inv[it.id] = (inv[it.id] || 0) + 1; }); return { inv: inv, x: a.x, y: a.y, gathered: {}, budget: 400 }; };
K.simClone = function (s) { return { inv: Object.assign({}, s.inv), x: s.x, y: s.y, gathered: Object.assign({}, s.gathered), budget: s.budget, last: s.last }; };
K.simCommit = function (dst, src) { dst.inv = src.inv; dst.x = src.x; dst.y = src.y; dst.gathered = src.gathered; dst.budget = src.budget; dst.last = src.last; };
K.simHasTool = function (sim, spec) { for (var id in sim.inv) if (sim.inv[id] > 0 && K.isTool(id, spec)) return id; return null; };

// nearest believed place to gather item `id` from object kind k
K.nearestSource = function (W, a, k, s, sim) {
  var best = null, bd = 1e9, gathered = sim.gathered || {};
  if (k === 't_sand' || k === 't_clay') {
    var tt = k === 't_sand' ? K.T.SAND : K.T.CLAY;
    for (var i = 0; i < W.ter.length; i++) {
      if (!a.seen[i] || W.ter[i] !== tt) continue;
      var x = i % W.w, y = (i / W.w) | 0;
      if (!K.sameLand(W, x, y, sim.x, sim.y)) continue;
      var d = K.dist(x, y, sim.x, sim.y); if (d < bd) { bd = d; best = { x: x, y: y, d: d }; }
    }
    return best;
  }
  for (var key in a.bm) {
    var b = a.bm[key]; if (b.k !== k) continue;
    if (s.r && b[s.r] <= (gathered[key + ':' + s.r] || 0)) continue;
    if (gathered[key + ':felled']) continue;
    var i2 = +key, x2 = i2 % W.w, y2 = (i2 / W.w) | 0;
    if (!K.sameLand(W, x2, y2, sim.x, sim.y)) continue;
    if (a.bad && a.bad[i2] && W.t - a.bad[i2] < 400) continue;
    var d2 = K.dist(x2, y2, sim.x, sim.y) + (W.t - b.t) / K.DAY * 2;
    if (d2 < bd) { bd = d2; best = { x: x2, y: y2, d: d2 }; }
  }
  return best;
};

// Get one item matching spec into the (simulated) inventory. Returns steps, or null.
// opts.filter(id) restricts which item ids are acceptable.
K.obtain = function (W, a, spec, sim, depth, opts) {
  opts = opts || {};
  if (--sim.budget < 0) return null;
  var ok = function (id) { return !opts.filter || opts.filter(id); };
  for (var id in sim.inv) if (sim.inv[id] > 0 && K.matches(id, spec) && ok(id)) { sim.inv[id]--; sim.last = id; return []; }
  if (depth > 4) return null;
  var cands = [];
  // things lying on the ground that I remember
  for (var gk in opts.stock ? {} : a.bmG) {
    var gl = a.bmG[gk]; if (!gl) continue;
    for (var j = 0; j < gl.length; j++) {
      if (!K.matches(gl[j], spec) || !ok(gl[j])) continue;
      var gi = +gk, gx = gi % W.w, gy = (gi / W.w) | 0;
      if (!K.sameLand(W, gx, gy, sim.x, sim.y)) continue;
      var gd = K.dist(gx, gy, sim.x, sim.y);
      if (gd < 18) cands.push({ cost: gd + 2, kind: 'ground', x: gx, y: gy, id: gl[j] });
      break;
    }
  }
  // stores
  for (var sid in opts.stock ? {} : a.bmS) {
    var bs = a.bmS[sid]; if (!bs.n) continue;
    var hit = bs.n.find(function (q) { return K.matches(q, spec) && ok(q); });
    if (hit && K.sameLand(W, bs.x, bs.y, sim.x, sim.y)) cands.push({ cost: K.dist(bs.x, bs.y, sim.x, sim.y) + 3, kind: 'store', sid: +sid, x: bs.x, y: bs.y, id: hit });
  }
  // nature
  K.idsFor(spec).forEach(function (iid) {
    if (!ok(iid)) return;
    (K.SRC_BY_ITEM[iid] || []).forEach(function (e) {
      if (!a.known.src[e.k + '>' + iid]) return;
      var loc = K.nearestSource(W, a, e.k, e.s, sim); if (!loc) return;
      var c = loc.d + e.s.tm / 15;
      if (e.s.tool && !K.simHasTool(sim, e.s.tool)) c += 25;
      if (e.s.sting && !K.simHasTool(sim, 'smoke') && a.facts.bees) c += 40;
      cands.push({ cost: c, kind: 'src', k: e.k, s: e.s, x: loc.x, y: loc.y, id: iid });
    });
  });
  // recipes I know
  for (var rid in a.recipes) {
    var r = K.RID[rid]; if (!r || (r.out && r.out.s)) continue;
    var outs = K.recipeOutIds(r);
    var match = outs.filter(function (o) { return K.matches(o, spec) && ok(o); });
    if (!match.length) continue;
    if (depth >= 3 && r.in.length > 1) continue;
    cands.push({ cost: 20 + r.in.length * 8 + depth * 6, kind: 'recipe', rid: rid, outs: match });
  }
  cands.sort(function (p, q) { return p.cost - q.cost; });
  for (var ci = 0; ci < Math.min(cands.length, 4); ci++) {
    var cd = cands[ci], s2 = K.simClone(sim), steps = null;
    if (cd.kind === 'ground') {
      steps = [{ a: 'go', x: cd.x, y: cd.y, adj: !K.walkable(W, cd.x, cd.y) }, { a: 'take', x: cd.x, y: cd.y, i: cd.id }];
      s2.x = cd.x; s2.y = cd.y; s2.last = cd.id;
    } else if (cd.kind === 'store') {
      steps = [{ a: 'go', x: cd.x, y: cd.y, adj: true }, { a: 'retrieve', sid: cd.sid, i: cd.id }];
      s2.x = cd.x; s2.y = cd.y; s2.last = cd.id;
    } else if (cd.kind === 'src') {
      steps = [];
      if (cd.s.tool) {
        var ts = K.obtainTool(W, a, cd.s.tool, s2, depth + 1);
        if (!ts) { if (!opts.quiet) a.missingTool = cd.s.tool; continue; }
        steps = steps.concat(ts);
      }
      if (cd.s.sting && a.facts.bees && !K.simHasTool(s2, 'smoke')) {
        var sm = K.obtainTool(W, a, 'smoke', s2, depth + 1);
        if (sm) steps = steps.concat(sm);
      }
      steps.push({ a: 'go', x: cd.x, y: cd.y, adj: true });
      steps.push({ a: 'gather', x: cd.x, y: cd.y, k: cd.k, i: cd.id });
      var tile = K.idx(W, cd.x, cd.y);
      if (cd.s.r) {
        var stock = tile + ':' + cd.s.r;
        s2.gathered[stock] = (s2.gathered[stock] || 0) + 1;
      }
      if (cd.s.fell) s2.gathered[tile + ':felled'] = true;
      s2.x = cd.x; s2.y = cd.y; s2.last = cd.id;
    } else if (cd.kind === 'recipe') {
      steps = K.planRecipe(W, a, K.RID[cd.rid], s2, depth + 1, { want: cd.outs });
      if (!steps) continue;
      var got = s2.last;
      if (!got || !s2.inv[got]) continue;
      s2.inv[got]--;
    }
    if (steps) { K.simCommit(sim, s2); return steps; }
  }
  return null;
};
K.obtainTool = function (W, a, spec, sim, depth) {
  if (K.simHasTool(sim, spec)) return [];
  var steps = K.obtain(W, a, spec, sim, depth, { filter: function (id) { return K.isTool(id, spec); } });
  if (!steps) return null;
  if (sim.last) sim.inv[sim.last] = (sim.inv[sim.last] || 0) + 1; // a tool is kept, not used up
  return steps;
};
// where would I find a station of this kind?
K.findStation = function (W, a, st, sim, allowCold) {
  var best = null, bd = 1e9;
  for (var sid in a.bmS) {
    var s = a.bmS[sid], def = K.STRUCTS[s.type];
    if (!def.station || def.station.indexOf(st) < 0) continue;
    var real = W.structs.find(function (q) { return q.id === +sid; });
    if (!real) continue;
    if (!allowCold && (s.type === 'fire' || s.type === 'kiln') && !(real.fuel > 0.05)) continue;
    if (!K.sameLand(W, s.x, s.y, sim.x, sim.y)) continue;
    var d = K.dist(s.x, s.y, sim.x, sim.y); if (d < bd) { bd = d; best = real; }
  }
  return best;
};
K.allowedFor = function (a, r, spec) {
  var rec = a.recipes[r.id];
  if (!rec || rec.gen || !rec.ex || !rec.ex.length) return null;
  var ex = rec.ex.filter(function (id) { return K.matches(id, spec) || K.isTool(id, spec); });
  if (!ex.length) return null;
  return function (id) { return ex.indexOf(id) >= 0; };
};
// Large projects follow time spent living with the previous improvement.
K.projectReady = function (W, rid) {
  if (W.agents.some(function (a) { return a.recipes[rid] && a.recipes[rid].uses > 0; })) return true;
  var built = W.built || {};
  var since = function (type, days) {
    var first = built[type] || K.structsOf(W, type)[0];
    return first && W.t - first.t >= K.DAY * days;
  };
  switch (rid) {
    case 'hut': return K.dayOf(W.t) >= 8 && (since('shelter', 3) || since('fire', 5));
    case 'bench': return since('hut', 2);
    case 'chime': return since('hut', 6);
    case 'cistern': return since('hut', 4);
    case 'kiln': return K.dayOf(W.t) >= 15 && since('hut', 4);
    case 'smelt': return K.dayOf(W.t) >= 20 && since('kiln', 2);
    case 'glass': case 'bell': return since('kiln', 8);
    case 'mirror': return since('kiln', 12);
  }
  return true;
};
// Plan a whole recipe. Leaves the product in sim (sim.last).
K.planRecipe = function (W, a, r, sim, depth, opts) {
  opts = opts || {};
  if (depth > 4 || sim.budget < 0 || !K.projectReady(W, r.id)) return null;
  var steps = [];
  var forced = opts.ids ? opts.ids.slice() : null;
  for (var i = 0; i < r.in.length; i++) {
    var spec = r.in[i].t;
    for (var n = 0; n < r.in[i].n; n++) {
      var filt = K.allowedFor(a, r, spec);
      if (forced) { var fid = forced.find(function (id) { return K.matches(id, spec); }); if (fid) { forced.splice(forced.indexOf(fid), 1); filt = (function (f) { return function (id) { return id === f; }; })(fid); } }
      if (r.id === 'cook') { var f0 = filt; filt = function (id) { return !!K.ITEMS[id].cooks && (!f0 || f0(id)) && (!opts.want || opts.want.indexOf(K.ITEMS[id].cooks) >= 0); }; }
      if (spec === 'food') { var f1 = filt; filt = function (id) { return !K.hasTag(id, 'container') && !(a.known.items[id] && a.known.items[id].tox > 0.45) && (!f1 || f1(id)); }; }
      if (r.id === 'knap' && opts.want) { var f2 = filt; filt = function (id) { return (opts.want.indexOf('obsidian_blade') >= 0 ? id === 'obsidian' || id === 'flint' : id === 'flint') && (!f2 || f2(id)); }; }
      var s = K.obtain(W, a, spec, sim, depth, { filter: filt });
      if (!s) { if (!a.missingFor) a.missingFor = spec; return null; }
      steps = steps.concat(s);
    }
  }
  for (var t = 0; t < r.tool.length; t++) {
    var ts = K.obtainTool(W, a, r.tool[t], sim, depth);
    if (!ts) { a.missingTool = r.tool[t]; return null; }
    steps = steps.concat(ts);
  }
  var site = null;
  if (r.st) {
    var st = K.findStation(W, a, r.st, sim, opts.industry);
    if (!st) {
      if (r.st === 'fire' && depth < 3) {
        var fr = a.recipes.campfire ? K.RID.campfire : a.recipes.campfire_ember ? K.RID.campfire_ember : null;
        if (!fr) return null;
        var fs = K.planRecipe(W, a, fr, sim, depth + 1);
        if (!fs) return null;
        steps = steps.concat(fs);
        steps.push({ a: 'nearfire' });
      } else return null;
    } else {
      if (opts.industry && st.fuel != null) {
        // Gather fuel before approaching the station. A fire can go out while we travel.
        var tinder = K.obtain(W, a, 'tinder', sim, depth);
        var fuel = K.obtain(W, a, 'fuel', sim, depth, { filter: function (id) { return id === 'stick' || id === 'log'; } });
        if (!tinder || !fuel || !K.simHasTool(sim, 'firestarter')) return null;
        steps = steps.concat(tinder, fuel, [
          { a: 'go', x: st.x, y: st.y, adj: true },
          { a: 'relight', sid: st.id },
          { a: 'fuel', sid: st.id, i: sim.last }
        ]);
      } else steps.push({ a: 'go', x: st.x, y: st.y, adj: true });
      sim.x = st.x; sim.y = st.y;
    }
  }
  if (r.out && r.out.s) {
    site = K.siteFor(W, a, r.out.s, sim);
    if (!site) return null;
    steps.push({ a: 'go', x: site.x, y: site.y });
    sim.x = site.x; sim.y = site.y;
  }
  steps.push({ a: 'craft', rid: r.id, ids: opts.ids || null, teach: opts.teach, site: site });
  var outs = K.recipeOutIds(r);
  var out = opts.want && opts.want.length ? opts.want[0] : outs[0];
  if (r.id === 'dish') out = 'dish';
  if (out) { sim.inv[out] = (sim.inv[out] || 0) + (r.n || 1); sim.last = out; }
  else sim.last = null;
  return steps;
};
// Pursue a useful next step using materials they have seen and can actually obtain.
K.planIndustry = function (W, a) {
  var stages = [];
  if (!K.hasTool(a, 'cut')) stages.push('knap');
  if (!K.hasTool(a, 'chop')) stages.push('stone_axe');
  if (!K.hasTool(a, 'firestarter')) stages.push('fire_drill');
  if (!K.knownFire(W, a)) {
    if (K.invCap(a) < 7) stages.push('basket');
    stages.push('campfire');
  }
  if (!K.invFind(a, 'cordage') && (!a.recipes.cordage || !K.hasTool(a, 'chop'))) stages.unshift('cordage');
  if (!K.structsOf(W, 'kiln').some(function (s) { return a.bmS[s.id]; })) {
    stages.push('kiln');
    if (K.invCount(a, 'brick') < 4) stages.push('brick');
  }
  if (K.invFind(a, 'copper_axe')) {
    if (!W.agents.some(function (o) { return o.recipes.mirror && o.recipes.mirror.uses; })) {
      stages.push('mirror');
      if (!K.invFind(a, 'glass')) stages.push('glass');
      if (!K.invFind(a, 'copper')) stages.push('smelt');
      if (!K.invFind(a, 'charcoal')) stages.push('charcoal');
    }
    if (!W.agents.some(function (o) { return o.recipes.bell && o.recipes.bell.uses; })) stages.push('bell');
  }
  if (K.invCount(a, 'copper') >= 2 && !K.invFind(a, 'copper_axe')) stages.push('copper_axe');
  if (K.invFind(a, 'copper') && !K.invFind(a, 'copper_knife')) stages.push('copper_knife');
  if (!K.invFind(a, 'copper_axe') && K.projectReady(W, 'smelt')) {
    if (K.invCount(a, 'copper') < 2) stages.push('smelt');
    if (!K.invFind(a, 'charcoal')) stages.push('charcoal');
  }
  for (var i = 0; i < stages.length; i++) {
    var r = K.RID[stages[i]];
    if (r.id === 'campfire' && K.invCap(a) < 7) continue;
    var steps = K.planRecipe(W, a, r, K.simOf(a), 0, { industry: true });
    if (steps) return steps;
  }
  return null;
};
K.planHomestead = function (W, a) {
  var hut = K.structsOf(W, 'hut')[0];
  var stages = hut ? ['bed', 'cache', 'rack', 'bench', 'chime'] : ['lean_to', 'hut', 'bed'];
  if (hut && K.projectReady(W, 'cistern') && !K.structsOf(W, 'cistern').length) {
    stages.push('cistern');
    if (!K.invFind(a, 'pot')) stages.push(K.invFind(a, 'pot_raw') ? 'fire_pot' : 'pot_raw');
    if (K.invCount(a, 'brick') < 2) stages.push('brick');
  }
  if (!hut && K.hasTool(a, 'chop')) {
    if (K.invCap(a) < 10) stages.unshift('basket');
    if (!K.invFind(a, 'rope')) stages.push('rope');
    if (!K.invFind(a, 'cordage') && !a.recipes.cordage) stages.push('cordage');
  }
  for (var i = 0; i < stages.length; i++) {
    var r = K.RID[stages[i]];
    // Keep a spare bed nearby after building the hut.
    if (r.id === 'bed' ? K.structsOf(W, 'bed').length >= 2 :
      r.id === 'hut' ? K.invCap(a) < 10 : K.ownsOutput(W, a, r)) continue;
    var steps = K.planRecipe(W, a, r, K.simOf(a), 0, { industry: r.id === 'fire_pot' });
    if (steps) return steps;
  }
  return null;
};
K.siteFor = function (W, a, type, sim) {
  var r0 = K._siteFor(W, a, type, sim);
  if (r0 && r0.length === 2) return { x: r0[0], y: r0[1] };
  return r0;
};
K._siteFor = function (W, a, type, sim) {
  var hx = a.home ? a.home.x : Math.round(sim.x), hy = a.home ? a.home.y : Math.round(sim.y);
  if (a.onIslet) return null;
  if (type === 'raft') {
    var best = null, bd = 1e9;
    for (var i = 0; i < W.ter.length; i++) {
      if (W.ter[i] !== K.T.SAND || !a.seen[i] || W.zone[i] === 6) continue;
      var x = i % W.w, y = (i / W.w) | 0;
      if (!(K.isSea(W, x + 1, y) || K.isSea(W, x - 1, y) || K.isSea(W, x, y + 1) || K.isSea(W, x, y - 1))) continue;
      if (K.structAt(W, x, y) || W.obj[i]) continue;
      var d = K.dist(x, y, W.islet.x, W.islet.y) + K.dist(x, y, sim.x, sim.y) * 0.3;
      if (d < bd) { bd = d; best = { x: x, y: y }; }
    }
    return best;
  }
  if (type === 'fire' || type === 'kiln') {
    var other = K.findOther(W, a);
    if (!a.home && other && other.home) { hx = other.home.x; hy = other.home.y; }
    return K.freeTileNear(W, hx, hy, 4, function (x, y) { return W.structs.some(function (s) { return (s.type === 'fire' || s.type === 'kiln') && K.dist(s.x, s.y, x, y) < 2; }); });
  }
  if (type === 'snare') {
    var r = a.beasts.rabbit;
    if (r) return K.freeTileNear(W, r.x, r.y, 3);
  }
  return K.freeTileNear(W, hx + K.ri(-1, 1), hy + K.ri(-1, 1), 5, function (x, y) {
    return W.structs.some(function (s) { return K.dist(s.x, s.y, x, y) < 1.1; });
  });
};

// ---- goal -> plan
K.makePlan = function (W, a, g) {
  a.missingTool = null; a.missingFor = null;
  var other = K.findOther(W, a), sim = K.simOf(a), steps;
  switch (g.g) {
    case 'drink': return K.planDrink(W, a);
    case 'eat': return K.planEat(W, a);
    case 'sleep': return K.planSleep(W, a);
    case 'warm': return K.planWarm(W, a);
    case 'heal': return K.planHeal(W, a);
    case 'return': return K.planSail(W, a, true);
    case 'voyage': return K.planSail(W, a, false);
    case 'talk':
      if (!other || other.down) return null;
      if (!K.sameLand(W, a.x, a.y, other.x, other.y)) return null;
      return [{ a: 'go', who: other.idn }, { a: 'talk', kind: 'chat' }];
    case 'comfort':
      if (!other) return null;
      if (other.down) {
        var aid = [{ a: 'go', who: other.idn }];
        var food = K.foodInInv(a)[0], drink = K.invFind(a, 'drink');
        if (other.needs.water < 0.4 && drink) aid.push({ a: 'give', i: drink.id });
        if (other.needs.food < 0.5 && food) aid.push({ a: 'give', i: food.id });
        aid.push({ a: 'tend', dur: 240 });
        return aid;
      }
      return [{ a: 'go', who: other.idn }, { a: 'talk', kind: 'comfort' }];
    case 'share':
      var f = K.foodInInv(a).filter(function (it) { return !it.given; }).sort(function (p, q) { return K.itemFood(q) - K.itemFood(p); })[0];
      if (!f) return null;
      return [{ a: 'go', who: other.idn }, { a: 'give', i: f.id, uid: f, share: true }];
    case 'gift': return [{ a: 'go', who: other.idn }, { a: 'give', i: g.data.id, uid: g.data }];
    case 'watch': return [{ a: 'go', who: other.idn, near: 2.2 }, { a: 'watch', dur: 140 }];
    case 'teach':
      var r = K.RID[g.data]; if (!r) return null;
      steps = K.planRecipe(W, a, r, sim, 0, { teach: true });
      if (!steps) return null;
      var ci = steps.length - 1;
      // walk to them first (structures get built where they belong; they come and watch)
      steps.splice(ci, 0, { a: 'teachsay', rid: r.id });
      return steps;
    case 'explore': return K.planExplore(W, a);
    case 'experiment': return K.planExperiment(W, a);
    case 'industry': return K.planIndustry(W, a);
    case 'homestead': return K.planHomestead(W, a);
    case 'repair': {
      var roof = W.structs.find(function (s) { return s.id === g.data; });
      if (!roof) return null;
      var cover = roof.type === 'hut' ? 'reed' : 'leaf';
      var patch = K.obtain(W, a, cover, sim, 0);
      var brace = K.obtain(W, a, 'stick', sim, 0);
      if (!patch || !brace) return null;
      return patch.concat(brace, [{ a: 'go', x: roof.x, y: roof.y }, { a: 'repair', sid: roof.id, cover: cover }]);
    }
    case 'collect': return K.planCollect(W, a);
    case 'make':
      steps = K.planRecipe(W, a, K.RID[g.data], sim, 0);
      if (!steps && a.missingTool) K.want(a, K.toolDesire(a.missingTool), 0.05);
      return steps;
    case 'art':
      return K.planRecipe(W, a, K.RID[g.data], sim, 0);
    case 'fuel': case 'relight':
      var fire = K.knownFire(W, a); if (!fire) return null;
      var fsteps = g.g === 'fuel' ? K.obtain(W, a, 'fuel', sim, 1, { filter: function (id) { return id === 'stick' || id === 'log' || id === 'charcoal'; } }) : K.obtain(W, a, 'tinder', sim, 1);
      if (!fsteps) return null;
      if (g.g === 'relight' && !K.hasTool(a, 'firestarter') && !K.invFind(a, 'ember') && !K.invFind(a, 'torch')) return null;
      return fsteps.concat([{ a: 'go', x: fire.x, y: fire.y, adj: true }, { a: g.g, sid: fire.id }]);
    case 'stock': {
      var cache = W.structs.find(function (s) { return s.type === 'cache' && a.bmS[s.id] && K.sameLand(W, a.x, a.y, s.x, s.y); });
      if (!cache || cache.inv.length >= K.STRUCTS.cache.store) return null;
      steps = [];
      var count = 0;
      for (; count < 4; count++) {
        var st = K.obtain(W, a, 'food', sim, 1, {
          stock: true, filter: function (id) {
            return K.storesWell(W, id) && !(a.known.items[id] && a.known.items[id].tox > 0.4);
          }
        });
        if (!st) break;
        steps = steps.concat(st);
      }
      if (count < 3) return null;
      return steps.concat([{ a: 'go', x: cache.x, y: cache.y, adj: true }, { a: 'store', sid: cache.id }]);
    }
    case 'music': return [{ a: 'play', i: g.data, dur: 160 }];
    case 'cookdish':
      var foods = K.foodInInv(a).filter(function (it) { return it.id !== 'dish'; });
      if (foods.length < 2) return null;
      var pair = K.shuffle(foods.slice()).slice(0, 2).map(function (it) { return it.id; });
      if (pair[0] === pair[1]) { var other = foods.find(function (it) { return it.id !== pair[0]; }); if (other) pair[1] = other.id; }
      steps = K.planRecipe(W, a, K.RID.dish, sim, 0, { ids: pair });
      if (steps) K.think(a, 'goal_cookdish', { x: K.iname(pair[0]), y: K.iname(pair[1]) });
      return steps;
    case 'garden':
      var seed = K.seedsInInv(a)[0]; if (!seed || !a.home) return null;
      var kind = K.seedKind(seed.id);
      var tile = K.freeTileNear(W, a.home.x, a.home.y, 5, function (x, y) {
        return !K.plantable(W, x, y, kind) || W.seedlings.some(function (s) { return s.x === x && s.y === y; });
      });
      if (!tile) return null;
      steps = [{ a: 'go', x: tile[0], y: tile[1] }];
      if (K.bestTool(a, 'dig') > 0 && K.ter(W, tile[0], tile[1]) !== K.T.SOIL && kind !== 'tree_palm') steps.push({ a: 'till', x: tile[0], y: tile[1] });
      steps.push({ a: 'plant', x: tile[0], y: tile[1], i: seed.id });
      return steps;
    case 'pray':
      var sh = W.structs.find(function (s) { return s.type === 'shrine'; }); if (!sh) return null;
      return [{ a: 'go', x: sh.x, y: sh.y, adj: true }, { a: 'offer', sid: sh.id }];
    case 'snare':
      var sn = W.structs.find(function (s) { return s.type === 'snare' && a.bmS[s.id] && a.bmS[s.id].caught; }); if (!sn) return null;
      return [{ a: 'go', x: sn.x, y: sn.y, adj: true }, { a: 'snare', sid: sn.id }];
    case 'home':
      if (!a.home) return null;
      return [{ a: 'go', x: a.home.x, y: a.home.y, adj: true }];
    case 'rest':
      var spotR = null;
      var lit = W.structs.find(function (s) { return K.isLit(s) && a.bmS[s.id] && K.dist(s.x, s.y, a.x, a.y) < 12; });
      var bench = W.structs.find(function (s) { return s.type === 'bench' && K.dist(s.x, s.y, a.x, a.y) < 12; });
      if (bench) spotR = bench; else if (lit && K.hourOf(W.t) > 17) spotR = lit;
      steps = spotR ? [{ a: 'go', x: spotR.x, y: spotR.y, adj: true }] : [];
      steps.push({ a: 'rest', dur: K.ri(80, 160) });
      return steps;
    case 'wander':
      for (var tr = 0; tr < 10; tr++) {
        var wx = Math.round(a.x) + K.ri(-5, 5), wy = Math.round(a.y) + K.ri(-5, 5);
        if (K.walkable(W, wx, wy)) return [{ a: 'go', x: wx, y: wy }, { a: 'look', dur: 40 }];
      }
      return [{ a: 'wait', dur: 40 }];
  }
  return null;
};
K.toolDesire = function (tool) { return { cut: 'cut', chop: 'chop', dig: 'dig', hammer: 'cut', smoke: 'smoke', firestarter: 'warmth', hunt: 'hunt', fish: 'fish' }[tool] || tool; };

K.waterTiles = function (W, a, fresh) {
  var best = null, bd = 1e9;
  for (var i = 0; i < W.ter.length; i++) {
    if (!a.seen[i]) continue;
    var t = W.ter[i];
    var isF = t === K.T.FRESH || t === K.T.STREAM, isS = t === K.T.SEA;
    if (fresh ? !isF : !isS) continue;
    var x = i % W.w, y = (i / W.w) | 0;
    if (!K.sameLand(W, x, y, a.x, a.y) && !(W.zone[i] === 0 && !a.onIslet)) { if (a.onIslet) continue; }
    if (a.onIslet && K.dist(x, y, W.islet.x, W.islet.y) > 6) continue;
    if (!a.onIslet && K.dist(x, y, W.islet.x, W.islet.y) < 5) continue;
    if (!K.nearLand(W, x, y, 1)) continue;
    var d = K.dist(x, y, a.x, a.y);
    if (d < bd) { bd = d; best = { x: x, y: y, d: d }; }
  }
  return best;
};
K.planDrink = function (W, a) {
  var c = a.inv.find(function (it) { return K.hasTag(it.id, 'drink'); });
  if (c) return [{ a: 'eat', i: c.id }];
  var fr = K.waterTiles(W, a, true);
  var tank = W.structs.find(function (s) {
    return s.type === 'cistern' && s.water >= 1 && a.bmS[s.id] && K.sameLand(W, a.x, a.y, s.x, s.y);
  });
  if (tank && (!fr || K.dist(a.x, a.y, tank.x, tank.y) < fr.d)) {
    return [{ a: 'go', x: tank.x, y: tank.y }, { a: 'drink', x: tank.x, y: tank.y, sid: tank.id }];
  }
  var steps;
  if (fr) {
    steps = [{ a: 'go', x: fr.x, y: fr.y, adj: true }, { a: 'drink', x: fr.x, y: fr.y }];
    if (K.invFind(a, 'pot') || K.invFind(a, 'bowl')) steps.push({ a: 'fill', x: fr.x, y: fr.y });
    K.think(a, 'goal_drink', { x: 'the ' + K.zoneName(W, fr.x, fr.y) });
    return steps;
  }
  var coco = K.obtain(W, a, 'coconut', K.simOf(a), 1);
  if (coco) return coco.concat([{ a: 'eat', i: 'coconut' }]);
  if (!a.known.salty) {
    var sea = K.waterTiles(W, a, false);
    if (sea) return [{ a: 'go', x: sea.x, y: sea.y, adj: true }, { a: 'drink', x: sea.x, y: sea.y }];
  }
  return K.planExplore(W, a, true);
};
K.foodScore = function (a, id, it) {
  var k = a.known.items[id], tox = k ? k.tox : 0.3;
  var desperate = a.needs.food < 0.15;
  if (tox > (desperate ? 0.7 : 0.45)) return -1;
  if (id === K.W.poison && k && k.tox > 0.3) return -1;
  var f = it ? K.itemFood(it) : (K.ITEMS[id].food || 0);
  return f + (it ? K.itemJoy(it) : (K.ITEMS[id].joy || 0)) * 0.15 + K.taste(a, id) * 0.1 - tox * 0.5;
};
K.planEat = function (W, a) {
  var best = null, bs = 0;
  a.inv.forEach(function (it) {
    if (!K.isFood(it.id) || K.hasTag(it.id, 'drink') && !K.ITEMS[it.id].food) return;
    var s = K.foodScore(a, it.id, it); if (s <= 0) return;
    s += 0.3;
    if (s > bs) { bs = s; best = it; }
  });
  var fire = a.needs.food >= 0.25 ? K.findStation(W, a, 'fire', K.simOf(a)) : null;
  if (best && a.recipes.cook && fire && K.ITEMS[best.id].cooks && K.dist(fire.x, fire.y, a.x, a.y) < 14) {
    var cooked = K.ITEMS[best.id].cooks;
    K.think(a, 'goal_eat', { x: 'I\'ll cook the ' + K.iname(best) });
    return [{ a: 'go', x: fire.x, y: fire.y, adj: true }, { a: 'craft', rid: 'cook', ids: [best.id] }, { a: 'eat', i: cooked }];
  }
  if (best && (bs > 0.35 || a.needs.food < 0.3)) { K.think(a, 'goal_eat', { x: K.cap(K.iname(best)) }); return [{ a: 'eat', i: best.id }]; }
  // go and get food
  var sim = K.simOf(a);
  var steps = K.obtain(W, a, 'food', sim, 1, {
    quiet: true, filter: function (id) {
      if (K.hasTag(id, 'container') || id === 'herb_yarrow' || id === 'seaweed' && a.needs.food > 0.2) return false;
      return K.foodScore(a, id) > 0.02;
    }
  });
  if (steps) {
    var got = sim.last;
    if (got && a.recipes.cook && K.ITEMS[got].cooks && fire && K.dist(fire.x, fire.y, sim.x, sim.y) < 14) {
      steps.push({ a: 'go', x: fire.x, y: fire.y, adj: true }, { a: 'craft', rid: 'cook', ids: [got] });
      got = K.ITEMS[got].cooks;
    }
    if (got) { K.think(a, 'goal_eat', { x: K.cap(K.iname(got)) }); return steps.concat([{ a: 'eat', i: got }]); }
  }
  if (best) return [{ a: 'eat', i: best.id }];
  // fish or hunt
  var fishP = K.bestTool(a, 'fish');
  if (a.beasts.fish && fishP > 0) { var fp = K.planFish(W, a); if (fp) return fp; }
  if (a.beasts.rabbit && K.bestTool(a, 'hunt') > 0 && W.t - a.beasts.rabbit.t < K.DAY) return [{ a: 'hunt', k: 'rabbit' }];
  if (a.beasts.crab && W.t - a.beasts.crab.t < K.DAY * 0.5 && a.needs.food < 0.5) return [{ a: 'hunt', k: 'crab' }];
  K.think(a, 'goal_eat_unknown');
  K.want(a, 'food', 0.03);
  return K.planExplore(W, a, true);
};
K.planFish = function (W, a) {
  var f = a.beasts.fish; if (!f) return null;
  for (var r = 0; r < 4; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
    var x = f.x + dx, y = f.y + dy;
    if (K.isWater(W, x, y) && K.nearLand(W, x, y, 1) && K.sameLand(W, x, y, a.x, a.y)) {
      if (!K.reachable(W, a.x, a.y, x, y)) continue;
      return [{ a: 'go', x: x, y: y, adj: true }, { a: 'fish', x: x, y: y }];
    }
  }
  return null;
};
K.planSleep = function (W, a) {
  var hx = a.home ? a.home.x : Math.round(a.x), hy = a.home ? a.home.y : Math.round(a.y);
  var spots = W.structs.filter(function (s) { return K.STRUCTS[s.type].sleep && a.bmS[s.id] && K.sameLand(W, s.x, s.y, a.x, a.y); });
  spots.sort(function (p, q) { return K.STRUCTS[q.type].sleep - K.STRUCTS[p.type].sleep; });
  var other = K.findOther(W, a);
  var spot = spots.find(function (s) { return !other || !other.asleep || other.sleepAt !== s.id || s.type === 'hut'; });
  if (spot) return [{ a: 'go', x: spot.x, y: spot.y }, { a: 'sleep', sid: spot.id }];
  var fire = W.structs.find(function (s) { return K.isLit(s) && a.bmS[s.id] && K.dist(s.x, s.y, hx, hy) < 8; });
  if (fire) {
    var t = K.freeTileNear(W, fire.x + (a.idn ? 1 : -1), fire.y, 2);
    if (t) return [{ a: 'go', x: t[0], y: t[1] }, { a: 'sleep' }];
  }
  if (other && other.asleep && K.dist(other.x, other.y, a.x, a.y) < 15 && a.om.aff > 0.1) {
    var t2 = K.freeTileNear(W, other.x, other.y, 2) || [Math.round(other.x), Math.round(other.y)];
    return [{ a: 'go', x: t2[0], y: t2[1] }, { a: 'sleep' }];
  }
  if (a.home && K.dist(a.home.x, a.home.y, a.x, a.y) < 20 && K.sameLand(W, a.home.x, a.home.y, a.x, a.y)) return [{ a: 'go', x: a.home.x, y: a.home.y, adj: true }, { a: 'sleep' }];
  return [{ a: 'sleep' }];
};
K.planWarm = function (W, a) {
  var fire = W.structs.find(function (s) { return K.isLit(s) && a.bmS[s.id] && K.sameLand(W, s.x, s.y, a.x, a.y) && K.dist(s.x, s.y, a.x, a.y) < 25; });
  if (fire) { K.think(a, 'goal_warm', { x: 'The fire.' }); return [{ a: 'go', x: fire.x, y: fire.y, adj: true }, { a: 'warm', dur: 240 }]; }
  var burning = null;
  for (var key in a.bm) if (a.bm[key].k === 'burning') { burning = +key; break; }
  if (burning != null && W.obj[burning] && W.obj[burning].k === 'burning') {
    var bx = burning % W.w, by = (burning / W.w) | 0;
    return [{ a: 'go', x: bx, y: by, adj: true }, { a: 'warm', dur: 200 }];
  }
  var sim = K.simOf(a);
  var fr = a.recipes.campfire ? K.RID.campfire : a.recipes.campfire_ember ? K.RID.campfire_ember : null;
  if (fr && !K.knownFire(W, a)) { var s = K.planRecipe(W, a, fr, sim, 0); if (s) return s; }
  var cold = K.knownFire(W, a);
  if (cold && K.canLight(a)) {
    var ts = K.obtain(W, a, 'tinder', sim, 1);
    if (ts) return ts.concat([{ a: 'go', x: cold.x, y: cold.y, adj: true }, { a: 'relight', sid: cold.id }]);
  }
  var roof = null, bestCover = -Infinity;
  W.structs.forEach(function (s) {
    var def = K.STRUCTS[s.type];
    if (!def.roof || !a.bmS[s.id] || !K.sameLand(W, s.x, s.y, a.x, a.y)) return;
    var score = def.warm * (s.roofHealth == null ? 1 : s.roofHealth) - K.dist(s.x, s.y, a.x, a.y) * 0.3;
    if (score > bestCover) { bestCover = score; roof = s; }
  });
  if (roof) return [{ a: 'go', x: roof.x, y: roof.y }, { a: 'warm', dur: 200 }];
  var other = K.findOther(W, a);
  if (other && !other.down && K.sameLand(W, a.x, a.y, other.x, other.y) && a.om.aff > -0.2) { K.think(a, 'goal_warm', { x: 'Maybe together we\'ll be warmer.' }); return [{ a: 'go', who: other.idn, near: 1.1 }, { a: 'warm', dur: 160 }]; }
  K.want(a, 'warmth', 0.05);
  return [{ a: 'warm', dur: 100 }];
};
K.planHeal = function (W, a) {
  var med = a.inv.find(function (it) { return K.ITEMS[it.id].heal; });
  if (med) return [{ a: 'eat', i: med.id }];
  var sim = K.simOf(a);
  if (a.recipes.tea) { var t = K.planRecipe(W, a, K.RID.tea, sim, 0); if (t) return t.concat([{ a: 'eat', i: 'pot_tea' }]); }
  if (a.recipes.poultice) { var p = K.planRecipe(W, a, K.RID.poultice, K.simOf(a), 0); if (p) return p.concat([{ a: 'eat', i: 'poultice' }]); }
  return K.planSleep(W, a);
};
K.planExplore = function (W, a, forFood) {
  var best = null, bs = -1e9, ax = a.x, ay = a.y;
  var hintZone = null;
  if (forFood) for (var h in a.known.hints) { var hz = a.known.hints[h]; if (hz && hz.zone != null && K.isFood(h)) { hintZone = hz.zone; break; } }
  for (var tries = 0; tries < 90; tries++) {
    var x = K.ri(1, W.w - 2), y = K.ri(1, W.h - 2), i = y * W.w + x;
    if (a.seen[i] || W.ter[i] <= 1) continue;
    if (!K.sameLand(W, x, y, ax, ay)) continue;
    var s = -K.dist(x, y, ax, ay) + K.rf(0, 6);
    if (hintZone != null && W.zone[i] === hintZone) s += 8;
    if (s > bs) { bs = s; best = { x: x, y: y }; }
  }
  if (!best) {
    // everything seen: revisit somewhere I haven't been for a while
    for (var tr = 0; tr < 20; tr++) {
      var rx = K.ri(1, W.w - 2), ry = K.ri(1, W.h - 2);
      if (K.walkable(W, rx, ry) && K.sameLand(W, rx, ry, ax, ay) && K.dist(rx, ry, ax, ay) > 6) { best = { x: rx, y: ry }; break; }
    }
  }
  if (!best) return null;
  if (!forFood) K.think(a, 'goal_explore', { x: 'the ' + K.zoneName(W, best.x, best.y) });
  return [{ a: 'go', x: best.x, y: best.y, adj: !K.walkable(W, best.x, best.y), explore: 1 }, { a: 'look', dur: 30 }];
};
K.planCollect = function (W, a) {
  var best = null, bs = -1e9, focus = K.focusDesire(a), ftags = focus ? K.DESIRE_TAGS[focus] || [] : [];
  for (var key in a.bm) {
    var b = a.bm[key], srcs = K.SOURCES[b.k]; if (!srcs) continue;
    var i = +key, x = i % W.w, y = (i / W.w) | 0;
    if (!K.sameLand(W, x, y, a.x, a.y)) continue;
    var d = K.dist(x, y, a.x, a.y); if (d > 16) continue;
    srcs.forEach(function (s) {
      if (!a.known.src[b.k + '>' + s.i]) return;
      if (s.r === 'f' && b.f < 1 || s.r === 'n' && b.n < 1) return;
      if (s.tool && !K.hasTool(a, s.tool)) return;
      if (s.sting && a.facts.bees) return;
      var have = K.invCount(a, s.i), kn = a.known.items[s.i];
      var sc = (kn ? 0 : 3) - have * 1.5 - d * 0.15 + K.rf(0, 1);
      if (ftags.some(function (t) { return K.matches(s.i, t); })) sc += 1.5;
      if (K.isFood(s.i) && !kn) sc -= 0.5;
      if (sc > bs) { bs = sc; best = { x: x, y: y, k: b.k, i: s.i }; }
    });
  }
  if (!best || bs < -2) return null;
  K.think(a, 'goal_collect', { x: K.iname(best.i) });
  return [{ a: 'go', x: best.x, y: best.y, adj: true }, { a: 'gather', x: best.x, y: best.y, k: best.k, i: best.i }];
};
K.planSail = function (W, a, back) {
  var raft = W.structs.find(function (s) { return s.type === 'raft' && K.sameLand(W, s.x, s.y, a.x, a.y); });
  if (!raft) { if (back) { a.stranded = true; } return back ? [{ a: 'rest', dur: 200 }] : null; }
  var steps = [];
  if (!K.invFind(a, 'paddle')) {
    var sim = K.simOf(a);
    var ps = a.recipes.paddle ? K.planRecipe(W, a, K.RID.paddle, sim, 0) : null;
    if (!ps) return null;
    steps = ps;
  }
  steps.push({ a: 'go', x: raft.x, y: raft.y, adj: true });
  steps.push({ a: 'sail', sid: raft.id, back: back });
  return steps;
};

// ---- experiments: guessing what might combine, from hunches, ideas and wants
K.featsOf = function (ids, st) {
  var f = [];
  var tg = function (id) { return [id].concat(K.ITEMS[id].tags.slice(0, 3)); };
  for (var i = 0; i < ids.length; i++) for (var j = i + 1; j < ids.length; j++) {
    tg(ids[i]).forEach(function (p) { tg(ids[j]).forEach(function (q) { f.push(p < q ? p + '+' + q : q + '+' + p); }); });
  }
  if (st) ids.forEach(function (id) { tg(id).forEach(function (p) { f.push(st + '@' + p); }); });
  if (ids.length === 1 && !st) f.push('solo@' + ids[0]);
  return f;
};
K.hunchOf = function (a, ids, st) {
  var s = 0, fs = K.featsOf(ids, st);
  fs.forEach(function (f) { s += a.hunch[f] || 0; });
  return fs.length ? s / Math.sqrt(fs.length) : 0;
};
K.comboKey = function (ids, st) { return ids.slice().sort().join('+') + (st ? '@' + st : ''); };
K.planExperiment = function (W, a) {
  var sim = K.simOf(a);
  var kinds = [], inInv = {};
  a.inv.forEach(function (it) { if (kinds.indexOf(it.id) < 0 && !it.d) { kinds.push(it.id); inInv[it.id] = 1; } });
  // things I know I could fetch nearby
  var extra = [], pool = {};
  for (var id0 in a.known.items) pool[id0] = 1;
  for (var sk in a.known.src) pool[sk.split('>')[1]] = 1;
  for (var id in pool) {
    if (inInv[id] || kinds.length + extra.length > 14) continue;
    var srcs = K.SRC_BY_ITEM[id]; if (!srcs) continue;
    var loc = null;
    srcs.forEach(function (e) { if (!loc && a.known.src[e.k + '>' + id] && !e.s.tool) loc = K.nearestSource(W, a, e.k, e.s, sim); });
    if (loc && loc.d < 14) extra.push(id);
  }
  a.ideas = a.ideas.filter(function (idea) { return idea.ids && idea.ids.length; });
  a.ideas.forEach(function (idea) { idea.ids.forEach(function (id) { if (kinds.indexOf(id) < 0 && extra.indexOf(id) < 0 && a.known.items[id]) extra.push(id); }); });
  kinds = kinds.concat(K.shuffle(extra).slice(0, Math.max(0, 11 - kinds.length)));
  if (!kinds.length) return null;
  var stations = [null];
  ['fire', 'kiln', 'quern', 'rack'].forEach(function (st) { if (K.findStation(W, a, st, sim)) stations.push(st); });
  var focus = K.focusDesire(a), ftags = focus ? K.DESIRE_TAGS[focus] || [] : [];
  var combos = [];
  var consider = function (ids, st) {
    var key = K.comboKey(ids, st);
    if (a.tried[key]) return;
    var r = K.matchRecipe(ids, st ? [st] : []);
    if (r && a.recipes[r.id]) return;
    if (r && r.needSky) r = null;
    var s = K.hunchOf(a, ids, st) * 0.8;
    if (r) {
      var rel = 0; r.serves.forEach(function (d) { rel = Math.max(rel, a.desires[d] || 0); });
      s += 0.55 + 0.75 * a.traits.iq + rel * 0.9 - r.tier * 0.12;
    }
    a.ideas.forEach(function (idea) {
      var all = idea.ids.every(function (q) { return ids.indexOf(q) >= 0; });
      if (all) s += idea.str * 1.4;
    });
    ids.forEach(function (q) { if (ftags.some(function (t) { return K.matches(q, t); })) s += 0.22; if (!inInv[q]) s -= 0.3; });
    if (ids.length > 2) s -= (ids.length - 2) * 0.3;
    if (ids.length === 1 && !st) s -= 0.3;
    combos.push({ ids: ids, st: st, s: s, r: r });
  };
  var n = kinds.length;
  stations.forEach(function (st) {
    for (var i = 0; i < n; i++) {
      consider([kinds[i]], st);
      for (var j = i + 1; j < n; j++) {
        consider([kinds[i], kinds[j]], st);
        for (var k = j + 1; k < n; k++) {
          consider([kinds[i], kinds[j], kinds[k]], st);
          if (n <= 11) for (var l = k + 1; l < n; l++) consider([kinds[i], kinds[j], kinds[k], kinds[l]], st);
        }
      }
    }
  });
  if (!combos.length) return null;
  var pick = K.softmaxPick(combos, function (c) { return c.s; }, 0.32 + (1 - a.traits.open) * 0.15);
  if (!pick) return null;
  var steps = [];
  for (var q = 0; q < pick.ids.length; q++) {
    var want = pick.ids[q];
    var s2 = K.obtain(W, a, want, sim, 2, { filter: function (x) { return x === want; } });
    if (!s2) { a.tried[K.comboKey(pick.ids, pick.st)] = 1; return null; }
    steps = steps.concat(s2);
  }
  if (pick.st) {
    var stn = K.findStation(W, a, pick.st, sim);
    if (!stn) return null;
    steps.push({ a: 'go', x: stn.x, y: stn.y, adj: true });
  }
  steps.push({ a: 'try', ids: pick.ids, st: pick.st });
  var names = K.listText(pick.ids.map(function (id) { return K.iname(id); })) + (pick.st ? ' and the ' + pick.st : '');
  if (focus && K.chance(0.6)) K.think(a, 'goal_experiment_focus', { x: K.desireText(focus), y: names });
  else K.think(a, 'goal_experiment', { x: names });
  a.trying = names;
  return steps;
};
K.desireText = function (d) {
  return { warmth: 'stay warm', light: 'see in the dark', cook: 'make food better', water_carry: 'carry water', shelter: 'keep the rain off', sleep: 'sleep softer',
    cut: 'cut things', chop: 'cut down trees', dig: 'dig', fish: 'catch fish', hunt: 'catch rabbits', carry: 'carry more', bind: 'tie things together', food: 'find more food',
    store: 'keep food for later', music: 'make music', beauty: 'make something beautiful', travel: 'cross the water', medicine: 'feel better', heat: 'make a hotter fire',
    metal: 'melt the green rock', smoke: 'keep the bees away', gift: 'give a gift', sky: 'talk to the sky', rest: 'rest', joy: 'enjoy food' }[d] || d;
};

'use strict';
// Kith — doing things: walking, gathering, making, eating, sleeping, trying, talking, dreaming.

K.DESIRE_TAGS.smoke = ['stick', 'flammable', 'tinder'];

K.planFail = function (W, a, why, quiet) {
  var g = a.goal ? a.goal.g === 'make' ? 'make:' + a.goal.data : a.goal.g : null;
  a.plan = []; a.act = null; a.path = null;
  if (g) a.cool[g] = W.t + (K.isUrgent(g) ? 40 : 180);
  a.goal = null;
  if (!quiet && K.chance(0.4)) K.think(a, why === 'gone' ? 'stuck_gather' : 'plan_fail');
};
K.endAct = function (W, a) {
  if (a.act && a.act.k === 'sleep') K.wake(W, a);
  if (a.act && a.act.k === 'lact') K.unswim(a, a.act);
  a.act = null; a.path = null;
};
K.adjacent = function (a, x, y, r) { return K.dist(a.x, a.y, x, y) <= (r || 1.5); };
K.doingText = function (W, a, st) {
  switch (st.a) {
    case 'go': return st.who != null ? 'going to ' + K.nameOf(W, W.agents[st.who]) : st.explore ? 'exploring the ' + K.zoneName(W, st.x, st.y) : 'walking to the ' + K.zoneName(W, st.x, st.y);
    case 'gather': return 'gathering ' + K.iname(st.i);
    case 'take': return 'picking up ' + K.iname(st.i);
    case 'craft': return K.recipeName(st.rid);
    case 'try': return 'experimenting: ' + (a.trying || 'trying things');
    case 'eat': return (K.hasTag(st.i, 'drink') ? 'drinking ' : 'eating ') + K.iname(st.i);
    case 'drink': return 'drinking';
    case 'fill': return 'filling a container';
    case 'sleep': return 'sleeping';
    case 'warm': return 'warming up';
    case 'rest': return 'resting';
    case 'talk': return 'talking';
    case 'give': return 'giving a gift';
    case 'watch': return 'watching closely';
    case 'tend': return 'looking after ' + K.nameOf(W, K.findOther(W, a));
    case 'repair': return 'mending the roof';
    case 'fuel': return 'feeding the fire';
    case 'relight': return 'lighting the fire again';
    case 'store': return 'putting food away';
    case 'retrieve': return 'taking from the store';
    case 'plant': return 'planting ' + K.iname(st.i);
    case 'till': return 'turning the soil';
    case 'fish': return 'fishing';
    case 'hunt': return st.k === 'crab' ? 'catching a crab' : 'hunting';
    case 'play': return 'playing the ' + K.iname(st.i);
    case 'offer': return 'leaving a gift for the sky';
    case 'snare': return 'checking the snare';
    case 'sail': return 'sailing';
    case 'teachsay': return 'showing ' + K.nameOf(W, K.findOther(W, a)) + ' something';
    case 'look': return 'looking around';
    case 'lact': return st.k === 'pet' && K.petOf(W, a) ? 'cuddling ' + K.petOf(W, a).nm : (K.LIFE[st.k] || {}).doing || 'playing';
    case 'lsorry': return 'saying sorry';
    case 'nearfire': return 'by the fire';
  }
  return 'thinking';
};

K.startStep = function (W, a) {
  var st = a.plan.shift();
  if (!st) return;
  a.step = st;
  a.doing = K.doingText(W, a, st);
  var other = K.findOther(W, a);
  if (K.lifeStep(W, a, st)) return;
  switch (st.a) {
    case 'go': {
      var tx = st.x, ty = st.y, adj = st.adj;
      if (st.who != null) {
        var o = W.agents[st.who]; tx = Math.round(o.x); ty = Math.round(o.y); adj = true;
        if (K.dist(a.x, a.y, o.x, o.y) <= (st.near || 1.6)) return;
        if (!K.sameLand(W, a.x, a.y, o.x, o.y)) return K.planFail(W, a, 'far');
      }
      var path = K.findPath(W, a.x, a.y, tx, ty, adj);
      if (!path) {
        if (st.explore) a.seen[K.idx(W, tx, ty)] = 2;
        return K.planFail(W, a, 'unreachable', true);
      }
      a.path = path;
      a.act = { k: 'move', st: st, repath: W.t + 40 };
      return;
    }
    case 'nearfire': return;
    case 'wait': case 'look': case 'rest':
      a.act = { k: st.a, t: st.dur || 40 }; if (st.a === 'look') a.emote = K.chance(0.3) ? { k: '?', t: W.t } : null; return;
    case 'gather': {
      if (!K.adjacent(a, st.x, st.y)) { a.plan.unshift(st); a.plan.unshift({ a: 'go', x: st.x, y: st.y, adj: true }); return; }
      var src = K.srcFor(W, st.x, st.y, st.k, st.i);
      if (!src) {
        var i0 = K.idx(W, st.x, st.y);
        var o2 = W.obj[i0]; if (o2) a.bm[i0] = { k: o2.k, n: Math.floor(o2.n), f: Math.floor(o2.f), t: W.t }; else delete a.bm[i0];
        (a.bad = a.bad || {})[i0] = W.t;
        return K.planFail(W, a, 'gone');
      }
      if (src.tool && !K.hasTool(a, src.tool)) { K.think(a, 'plan_fail_tool', { x: K.specName(src.tool) }); K.want(a, K.toolDesire(src.tool), 0.15); return K.planFail(W, a, 'tool', true); }
      var tm = src.tm;
      if (src.tool) tm /= Math.max(0.6, K.bestTool(a, src.tool));
      if (src.fast && K.bestTool(a, src.fast) > 0) tm /= 2;
      a.act = { k: 'gather', t: Math.round(tm), st: st, src: src };
      a.dir = st.x >= a.x ? 1 : -1;
      return;
    }
    case 'take': {
      var gx = st.x, gy = st.y;
      if (!K.adjacent(a, gx, gy, 1.5)) { a.plan.unshift(st); a.plan.unshift({ a: 'go', x: gx, y: gy, adj: !K.walkable(W, gx, gy) }); return; }
      var it = K.takeGround(W, gx, gy, st.i);
      if (!it) { delete a.bmG[K.idx(W, gx, gy)]; return K.planFail(W, a, 'gone'); }
      K.addInv(W, a, it);
      a.act = { k: 'wait', t: 10 };
      return;
    }
    case 'retrieve': {
      var s = W.structs.find(function (q) { return q.id === st.sid; });
      if (!s || !s.inv) return K.planFail(W, a, 'gone');
      var j = s.inv.findIndex(function (q) { return q.id === st.i; });
      if (j < 0) { if (a.bmS[s.id]) a.bmS[s.id].n = s.inv.map(function (q) { return q.id; }); return K.planFail(W, a, 'gone'); }
      K.addInv(W, a, s.inv.splice(j, 1)[0]);
      a.act = { k: 'wait', t: 14 };
      return;
    }
    case 'craft': {
      var r = K.RID[st.rid];
      if (!K.projectReady(W, r.id)) return K.planFail(W, a, 'project', true);
      var plan = K.pickInputs(W, a, r, st.ids);
      if (!plan) return K.planFail(W, a, 'missing');
      var near = K.stationsNear(W, a.x, a.y, 1.8);
      if (r.st && near.indexOf(r.st) < 0) return K.planFail(W, a, 'station');
      var dur = Math.round(r.tm / (0.55 + 0.4 * a.traits.iq));
      var site = null;
      if (r.out && r.out.s) { // look for the room before the work, not after it
        if (K.builtNear(W, a, r.out.s)) return K.planFail(W, a, 'site', true);
        site = K.roomFor(W, a, r.out.s); if (!site) return K.planFail(W, a, 'site', true);
      }
      a.act = { k: 'craft', t: dur, total: dur, st: st, rid: r.id, use: plan, site: site };
      return;
    }
    case 'try': {
      var have = st.ids.every(function (id) { return K.invFind(a, id); });
      if (!have) return K.planFail(W, a, 'missing', true);
      a.act = { k: 'try', t: 55, total: 55, st: st };
      a.emote = { k: '?', t: W.t };
      return;
    }
    case 'eat': {
      var item = K.invFind(a, st.i) || (K.isFood(st.i) ? K.foodInInv(a).sort(function (p, q) { return K.itemFood(q) - K.itemFood(p); })[0] : null);
      if (!item) return K.planFail(W, a, 'missing', true);
      a.act = { k: 'eat', t: 28, item: item };
      return;
    }
    case 'drink': {
      if (!K.adjacent(a, st.x, st.y, 1.6)) { a.plan.unshift(st); a.plan.unshift({ a: 'go', x: st.x, y: st.y, adj: true }); return; }
      if (st.sid && !W.structs.some(function (s) { return s.id === st.sid && s.water >= 1; })) return K.planFail(W, a, 'dry', true);
      a.act = { k: 'drink', t: 40, st: st };
      return;
    }
    case 'fill': {
      var cont = K.invFind(a, 'pot') || K.invFind(a, 'bowl');
      if (!cont) return;
      var sea = K.isSea(W, st.x, st.y);
      if (sea && a.known.salty && cont.id !== 'pot') return;
      K.itemKnow(a, cont.id === 'pot' ? (sea ? 'pot_seawater' : 'pot_water') : 'bowl_water');
      cont.id = cont.id === 'pot' ? (sea ? 'pot_seawater' : 'pot_water') : 'bowl_water';
      a.act = { k: 'wait', t: 20 };
      return;
    }
    case 'sleep': K.fallAsleep(W, a, st); return;
    case 'warm': a.act = { k: 'warm', t: st.dur || 200 }; return;
    case 'talk': {
      if (!other || K.dist(a.x, a.y, other.x, other.y) > 3.5) return K.planFail(W, a, 'far', true);
      if (!K.startConvo(W, a, other, st.kind)) return K.planFail(W, a, 'declined', true);
      return;
    }
    case 'teachsay': {
      if (!other || other.asleep || other.down) return;
      if (K.dist(a.x, a.y, other.x, other.y) > 6) {
        a.plan.unshift(st); a.plan.unshift({ a: 'go', who: other.idn, near: 2 }); return;
      }
      var r2 = K.RID[st.rid], outId = K.recipeOutIds(r2)[0] || (r2.out && r2.out.s ? 's_' + r2.out.s : 'make');
      K.utter(W, a, other, ['look', 'make', outId], function (c) { return c === 'look' || c === 'make'; }, '!');
      a.teaching = st.rid; a.lastTeach = W.t;
      if (!K.isUrgent(other.goal ? other.goal.g : '') && !other.asleep) {
        K.endAct(W, other);
        other.goal = { g: 'watch', u: 1, why: K.nameOf(W, a) + ' is showing me something', t0: W.t };
        other.plan = [{ a: 'go', who: a.idn, near: 2 }, { a: 'watch', dur: 260 }];
      }
      K.think(a, 'goal_teach', { x: K.nameOf(W, other), y: K.recipeName(r2).replace(/^making /, 'make ').replace(/^building /, 'build ') });
      a.act = { k: 'wait', t: 30 };
      return;
    }
    case 'give': {
      if (!other || K.dist(a.x, a.y, other.x, other.y) > 2.2) return K.planFail(W, a, 'far', true);
      var gi = st.uid ? a.inv.find(function (it) { return it === st.uid; }) : K.invFind(a, st.i);
      if (!gi || (st.uid && gi.given) || (st.share && !other.down && other.needs.food >= 0.45)) return K.planFail(W, a, 'missing', true);
      K.giveItem(W, a, other, gi);
      a.act = { k: 'wait', t: 20 };
      return;
    }
    case 'watch': a.act = { k: 'watch', t: st.dur || 140 }; return;
    case 'tend': a.act = { k: 'tend', t: st.dur || 200 }; return;
    case 'fuel': case 'relight': {
      var fire = W.structs.find(function (q) { return q.id === st.sid; });
      if (!fire || !K.adjacent(a, fire.x, fire.y, 1.8)) return K.planFail(W, a, 'far', true);
      if (st.a === 'relight' && fire.fuel >= 0.32) return;
      a.act = { k: st.a, t: st.a === 'relight' ? 70 : 20, fire: fire, feed: st.feed, fuelId: st.i };
      return;
    }
    case 'repair': {
      var roof = W.structs.find(function (s) { return s.id === st.sid; });
      if (!roof || !K.adjacent(a, roof.x, roof.y)) return K.planFail(W, a, 'far', true);
      a.act = { k: 'repair', t: 100, st: st };
      return;
    }
    case 'store': a.act = { k: 'store', t: 25, sid: st.sid }; return;
    case 'plant': {
      if (!K.invFind(a, st.i)) return K.planFail(W, a, 'missing', true);
      a.act = { k: 'plant', t: 40, st: st }; return;
    }
    case 'till': a.act = { k: 'till', t: Math.round(80 / Math.max(0.5, K.bestTool(a, 'dig'))), st: st }; return;
    case 'fish': {
      var pw = K.bestTool(a, 'fish');
      a.act = { k: 'fish', t: Math.round(90 / Math.max(0.5, pw || 0.4)), st: st, pw: pw };
      return;
    }
    case 'hunt': {
      var prey = null, pd = 1e9;
      W.animals.forEach(function (an) { if (an.k === st.k && an.tame == null && !(an.trust > 0.5) && K.sameLand(W, an.x, an.y, a.x, a.y)) { var d = K.dist(an.x, an.y, a.x, a.y); if (d < pd) { pd = d; prey = an; } } });
      if (!prey || pd > 14) { delete a.beasts[st.k]; return K.planFail(W, a, 'gone', true); }
      a.act = { k: 'hunt', t: 260, prey: prey.id, pk: st.k };
      return;
    }
    case 'play': a.act = { k: 'play', t: st.dur || 150, i: st.i }; return;
    case 'offer': a.act = { k: 'offer', t: 50, sid: st.sid }; return;
    case 'snare': a.act = { k: 'snare', t: 30, sid: st.sid }; return;
    case 'sail': K.startSail(W, a, st); return;
  }
};
K.srcFor = function (W, x, y, k, i) {
  if (k === 't_sand' || k === 't_clay') {
    var tt = K.ter(W, x, y);
    if ((k === 't_sand' && tt === K.T.SAND) || (k === 't_clay' && tt === K.T.CLAY)) return K.SOURCES[k][0];
    return null;
  }
  var o = K.objAt(W, x, y); if (!o || o.k !== k) return null;
  var s = (K.SOURCES[k] || []).find(function (q) { return q.i === i; });
  if (!s) return null;
  if (s.r === 'f' && o.f < 1) return null;
  if (s.r === 'n' && o.n < 1) return null;
  return s;
};
// choose actual inventory items for a recipe
K.pickInputs = function (W, a, r, forced) {
  var used = [], uses = [];
  var pool = a.inv.slice();
  var take = function (spec, isTool) {
    var allow = K.allowedFor(a, r, spec);
    var cand = pool.filter(function (it) {
      if (used.indexOf(it) >= 0) return false;
      if (isTool ? !K.isTool(it.id, spec) : !K.matches(it.id, spec)) return false;
      if (r.id === 'cook' && !K.ITEMS[it.id].cooks) return false;
      if (spec === 'food' && K.hasTag(it.id, 'container')) return false;
      if (spec === 'food' && it.d && it.d.art) return false;
      if (allow && !allow(it.id)) return false;
      return true;
    });
    if (forced) { var f = cand.find(function (it) { return forced.indexOf(it.id) >= 0; }); if (f) return f; }
    if (isTool) cand.sort(function (p, q) { return K.toolPower(q.id, spec) - K.toolPower(p.id, spec); });
    else cand.sort(function (p, q) { return (K.ITEMS[p.id].val || 0) - (K.ITEMS[q.id].val || 0); });
    return cand[0];
  };
  for (var i = 0; i < r.in.length; i++) for (var n = 0; n < r.in[i].n; n++) {
    var it = take(r.in[i].t, false); if (!it) return null; used.push(it); uses.push(it);
  }
  for (var t = 0; t < r.tool.length; t++) { var tl = take(r.tool[t], true); if (!tl) return null; used.push(tl); }
  return uses;
};
K.addInv = function (W, a, it) {
  var d = K.ITEMS[it.id];
  if (d.tags.indexOf('wear') >= 0 && !a.worn.some(function (w) { return w.id === it.id; }) && a.worn.length < 4) { a.worn.push(it); K.firstHandle(W, a, it.id); return; }
  if (a.inv.length >= K.invCap(a)) K.dropJunk(W, a, it);
  if (a.inv.length < K.invCap(a) || K.planNeeds(a, it.id) && a.inv.length < 18) a.inv.push(it); // an armful, for something big
  else K.dropItem(W, a.x, a.y, it);
  K.firstHandle(W, a, it.id);
};
K.planNeeds = function (a, id) {
  return (a.plan || []).some(function (s) {
    if (s.i === id || s.ids && s.ids.indexOf(id) >= 0) return true;
    var r = s.rid && K.RID[s.rid]; return !!r && (r.in.some(function (x) { return K.matches(id, x.t); }) || r.tool.some(function (t) { return K.isTool(id, t); }));
  });
};
K.dropJunk = function (W, a, incoming) {
  var need = {};
  (a.plan || []).forEach(function (s) {
    if (s.i) need[s.i] = 1;
    if (s.ids) s.ids.forEach(function (id) { need[id] = 1; });
    if (s.rid) { var r = K.RID[s.rid]; if (r) r.in.concat(r.tool.map(function (t) { return { t: t }; })).forEach(function (sp) { a.inv.forEach(function (it) { if (K.matches(it.id, sp.t) || K.isTool(it.id, sp.t)) need[it.id] = 1; }); }); }
  });
  var dr = a.amb && K.RID[a.amb.rid], keep = function (id) { return !!dr && (K.ITEMS[id].val || 0) >= 2 && dr.in.some(function (x) { return K.matches(id, x.t) && K.invCount(a, x.t) <= x.n; }); }; // pieces of the dream are kept
  var worst = null, wv = 1e9;
  a.inv.forEach(function (it) {
    if (need[it.id] || K.ITEMS[it.id].carry || it.mail || keep(it.id)) return;
    var v = (K.ITEMS[it.id].val || 1) + (K.ITEMS[it.id].tool || K.hasTag(it.id, 'music') || K.hasTag(it.id, 'firestarter') || K.hasTag(it.id, 'container') ? 6 : 0) + (K.isFood(it.id) ? 2 : 0) + (it.d ? 8 : 0) + K.invCount(a, it.id) * -0.8;
    if (v < wv) { wv = v; worst = it; }
  });
  if (!worst) return;
  a.inv.splice(a.inv.indexOf(worst), 1);
  var spot = a.home && K.dist(a.home.x, a.home.y, a.x, a.y) < 2 ? a.home : { x: Math.round(a.x), y: Math.round(a.y) };
  K.dropItem(W, spot.x, spot.y, worst);
  if (!a.full && K.chance(0.5)) { a.full = 1; K.want(a, 'carry', 0.2); }
  else K.want(a, 'carry', 0.04);
};
K.firstHandle = function (W, a, id) {
  var k = a.known.items[id];
  if (k && k.n > 0) { k.n++; return; }
  k = K.itemKnow(a, id); k.n = 1;
  var d = K.ITEMS[id];
  var feel = { hard: 'Hard.', sharp: 'Sharp edge!', soft: 'Soft.', flexible: 'It bends.', long: 'Long and straight.', heavy: 'Heavy.', food: 'Smells like food.', shiny: 'It shines.', sticky: 'Sticky.', wet: 'Cold and wet. It squishes.', hollow: 'Hollow inside.', tinder: 'Dry. It crumbles.' };
  var desc = '';
  for (var i = 0; i < d.tags.length; i++) if (feel[d.tags[i]]) { desc = feel[d.tags[i]]; break; }
  if (W.t > 30 && K.chance(0.5)) K.think(a, 'handled_new', { x: d.name, y: desc });
  if (id === 'relic') {
    K.feel(a, 'wonder', 0.9);
    K.remember(W, a, 'relic', 'I hold a carved thing from the old stone. Little marks, like our words, but older.', 0.6, 0.95, { core: 1, subj: 'the old carved thing' });
    for (var rid in K.RID) { var exi = !a.recipes[rid] && K.RID[rid].tier >= 4 && K.chance(0.25) ? K.exampleIds(a, K.RID[rid]) : null; if (exi) a.ideas.push({ ids: exi, why: 'relic', str: 0.6, t: W.t }); }
  }
  if (id === 'mirror') { K.think(a, 'mirror'); K.feel(a, 'wonder', 1); K.remember(W, a, 'mirror', 'In the shining metal there was a face. It was mine.', 0.7, 0.95, { core: 1, subj: 'my own face' }); K.log(W, K.nameOf(W, a) + ' saw their own face for the first time.', 'discovery', a.idn); }
};

K.runAct = function (W, a) {
  var act = a.act, other = K.findOther(W, a);
  if (act.k === 'move') return K.moveTick(W, a);
  if (act.k === 'sleep') return K.sleepTick(W, a);
  if (act.k === 'hunt') return K.huntTick(W, a);
  if (act.k === 'sail') return K.sailTick(W, a);
  act.t--;
  if (act.k === 'lact') K.lifeRun(W, a, act);
  if (act.k === 'warm' && a.needs.warmth > 0.92 && act.t > 20) act.t = 20;
  if (act.k === 'tend' && other) {
    if (other.down) { other.needs.health += 1 / 1400; if (other.needs.water < 0.3) other.needs.water += 1 / 600; }
    else act.t = Math.min(act.t, 5);
  }
  if (act.k === 'play') { a.needs.fun = Math.min(1, a.needs.fun + 1 / 200); if (other && K.dist(other.x, other.y, a.x, a.y) < 7) { other.needs.fun = Math.min(1, other.needs.fun + 1 / 400); other.needs.social += 1 / 1200; } if (W.t % 20 === 0) a.emote = { k: 'note', t: W.t }; }
  if (act.k === 'watch' && other && other.act && other.act.k === 'craft') { act.watching = other.act.rid; }
  if (act.k === 'rest') { a.needs.energy = Math.min(1, a.needs.energy + 1 / 4000); a.needs.fun = Math.min(1, a.needs.fun + 1 / 2500); }
  if (act.k === 'warm') a.needs.fun = Math.min(1, a.needs.fun + 1 / 3000);
  if (act.t > 0) return;
  a.act = null;
  K.finishAct(W, a, act);
};
K.finishAct = function (W, a, act) {
  var other = K.findOther(W, a);
  switch (act.k) {
    case 'gather': K.finishGather(W, a, act); break;
    case 'craft': K.finishCraft(W, a, act); break;
    case 'try': K.finishTry(W, a, act); break;
    case 'eat': K.consume(W, a, act.item); break;
    case 'drink': K.finishDrink(W, a, act.st); break;
    case 'fuel': {
      var f = a.inv.filter(function (it) { return act.fuelId ? it.id === act.fuelId : K.fuelValue(it.id) > 0; }).sort(function (p, q) { return K.fuelValue(q.id) - K.fuelValue(p.id); })[0];
      if (f) { a.inv.splice(a.inv.indexOf(f), 1); act.fire.fuel = Math.min(1, act.fire.fuel + K.fuelValue(f.id)); K.fx(W, 'spark', act.fire.x, act.fire.y); }
      if (a.bmS[act.fire.id]) a.bmS[act.fire.id].fuel = act.fire.fuel;
      break;
    }
    case 'relight': {
      var tinder = K.invFind(a, 'tinder');
      var ok = tinder && (K.hasTool(a, 'firestarter') || K.invFind(a, 'ember') || K.invFind(a, 'torch'));
      if (ok) {
        a.inv.splice(a.inv.indexOf(tinder), 1);
        var em = K.invFind(a, 'ember'); if (em && !K.hasTool(a, 'firestarter')) a.inv.splice(a.inv.indexOf(em), 1);
        act.fire.fuel = Math.max(act.fire.fuel, 0.4);
        if (act.fire.type === 'kiln' || act.feed) { var wd = a.inv.filter(function (it) { return it.id === 'stick' || it.id === 'log' || it.id === 'charcoal'; }).sort(function (p, q) { return K.fuelValue(q.id) - K.fuelValue(p.id); })[0]; if (wd) { a.inv.splice(a.inv.indexOf(wd), 1); act.fire.fuel = Math.min(1, 0.45 + K.fuelValue(wd.id)); } }
        if (a.bmS[act.fire.id]) a.bmS[act.fire.id].fuel = act.fire.fuel;
        K.fx(W, 'spark', act.fire.x, act.fire.y);
        K.feel(a, 'pride', 0.2); K.feel(a, 'joy', 0.2);
      }
      break;
    }
    case 'repair': {
      var roof = W.structs.find(function (s) { return s.id === act.st.sid; });
      var cover = K.invFind(a, act.st.cover), stick = K.invFind(a, 'stick');
      if (!roof || !cover || !stick || !K.adjacent(a, roof.x, roof.y)) return K.planFail(W, a, 'missing', true);
      if (roof.roofHealth == null || roof.roofHealth > 0.85) break;
      a.inv.splice(a.inv.indexOf(cover), 1);
      a.inv.splice(a.inv.indexOf(stick), 1);
      roof.roofHealth = 1;
      K.fx(W, 'build', roof.x, roof.y);
      K.log(W, K.nameOf(W, a) + ' mended the ' + K.STRUCTS[roof.type].name + ' roof.', 'make', a.idn);
      K.feel(a, 'pride', 0.2);
      break;
    }
    case 'store': {
      var s = act.sid ? W.structs.find(function (q) { return q.id === act.sid; }) : null;
      var keep = 2;
      a.inv.slice().forEach(function (it) {
        if (!K.storesWell(W, it.id) || !s || !s.inv || s.inv.length >= K.STRUCTS.cache.store) return;
        if (keep-- > 0) return;
        a.inv.splice(a.inv.indexOf(it), 1);
        s.inv.push(it);
      });
      if (s && a.bmS[s.id]) a.bmS[s.id].n = s.inv.map(function (q) { return q.id; });
      K.feel(a, 'pride', 0.1);
      break;
    }
    case 'plant': {
      var it2 = K.invFind(a, act.st.i); if (!it2) break;
      if (!K.dropSeed(W, act.st.x, act.st.y, it2.id, a.idn, true)) return K.planFail(W, a, 'site', true);
      a.inv.splice(a.inv.indexOf(it2), 1);
      a.recipes.plant.uses++;
      K.think(a, 'goal_garden', { x: K.iname(it2.id) });
      if (!a.plantedOnce) { a.plantedOnce = 1; K.log(W, K.nameOf(W, a) + ' planted ' + K.iname(it2.id) + ' on purpose for the first time.', 'make', a.idn); }
      break;
    }
    case 'till': {
      var ti = K.idx(W, act.st.x, act.st.y);
      if (W.ter[ti] === K.T.GRASS || W.ter[ti] === K.T.MEADOW || W.ter[ti] === K.T.PATH) { W.ter[ti] = K.T.SOIL; W.obj[ti] = null; K.terChanged(W, ti); }
      break;
    }
    case 'fish': {
      var near = W.animals.filter(function (an) { return an.k === 'fish' && K.dist(an.x, an.y, act.st.x, act.st.y) < 3; });
      var p = near.length ? Math.min(0.85, 0.15 + 0.38 * (act.pw || 0.1)) : 0.04;
      if (K.chance(p)) {
        if (near.length) W.animals.splice(W.animals.indexOf(near[0]), 1);
        K.addInv(W, a, K.newItem(W, 'fish_raw'));
        if (K.chance(0.3)) K.addInv(W, a, K.newItem(W, 'bone'));
        K.feel(a, 'joy', 0.3); K.feel(a, 'pride', 0.2);
        if (!a.fishedOnce) { a.fishedOnce = 1; K.remember(W, a, 'fish', 'I caught a fish!', 0.6, 0.6, { subj: 'the first fish' }); K.log(W, K.nameOf(W, a) + ' caught their first fish.', 'make', a.idn); }
      } else { K.want(a, 'fish', 0.08); if (K.chance(0.3)) K.think(a, 'experiment_fail', { x: 'Fishing' }); }
      break;
    }
    case 'offer': {
      var sh = W.structs.find(function (q) { return q.id === act.sid; });
      var gift = K.offering(a); if (!gift) a.cool.pray = W.t + K.DAY * 0.4;
      if (sh && gift) {
        a.inv.splice(a.inv.indexOf(gift), 1); sh.inv.push(gift);
        a.sky.lastOffer = W.t;
        K.utter(W, a, null, ['sky', 'give', gift.id], null, '.');
        K.think(a, 'goal_pray');
        K.log(W, K.nameOf(W, a) + ' leaves ' + K.aOrAn(K.iname(gift)) + ' on the sky stones and looks up.', 'sky', a.idn);
        if (K.onBig) K.onBig('offer', a);
        a.emote = { k: 'up', t: W.t };
      }
      break;
    }
    case 'snare': {
      var sn = W.structs.find(function (q) { return q.id === act.sid; });
      if (sn && sn.caught) {
        sn.caught = false;
        K.addInv(W, a, K.newItem(W, 'meat_raw')); K.addInv(W, a, K.newItem(W, 'hide'));
        if (K.chance(0.5)) K.addInv(W, a, K.newItem(W, 'bone'));
        K.feel(a, 'joy', 0.3);
        if (a.bmS[sn.id]) a.bmS[sn.id].caught = false;
      }
      break;
    }
    case 'play': {
      a.needs.fun = Math.min(1, a.needs.fun + 0.2);
      if (!a.playedOnce) { a.playedOnce = 1; K.log(W, K.nameOf(W, a) + ' played music on the ' + K.iname(act.i) + '.', 'make', a.idn); K.remember(W, a, 'music', 'I made music.', 0.7, 0.6, { subj: 'music by the fire' }); }
      if (other && K.dist(other.x, other.y, a.x, a.y) < 7) { other.om.aff += 0.03; K.feel(other, 'joy', 0.2); }
      break;
    }
    case 'lact': K.LIFE[act.lk].done(W, a, act); break;
    case 'watch': {
      a.needs.novelty = Math.min(1, a.needs.novelty + 0.08);
      break;
    }
    case 'look': a.needs.novelty = Math.min(1, a.needs.novelty + 0.01); break;
  }
};

K.moveTick = function (W, a) {
  var act = a.act, st = act.st;
  if (st.who != null) {
    var o = W.agents[st.who];
    if (K.dist(a.x, a.y, o.x, o.y) <= (st.near || 1.6)) { a.act = null; a.path = null; return; }
    if (W.t >= act.repath) {
      act.repath = W.t + 40;
      var p = K.findPath(W, a.x, a.y, o.x, o.y, true);
      if (!p) return K.planFail(W, a, 'far', true);
      a.path = p;
    }
  }
  if (!a.path || !a.path.length) { a.act = null; a.path = null; return; }
  var nx = a.path[0][0], ny = a.path[0][1];
  var tt = K.ter(W, Math.round(a.x), Math.round(a.y));
  var sp = 0.11 * (K.TSPEED[tt] || 0.6) * (0.8 + 0.2 * a.needs.energy) * (a.sick > 0.2 ? 0.75 : 1);
  if (K.wearing(a, 'sandals')) sp *= 1.2;
  if (a.needs.health < 0.3) sp *= 0.7;
  var dx = nx - a.x, dy = ny - a.y, d = Math.sqrt(dx * dx + dy * dy);
  if (Math.abs(dx) > 0.01) a.dir = dx > 0 ? 1 : -1;
  a.walk = ((a.walk || 0) + Math.min(sp, d) * 9) % (2 * Math.PI);
  if (d <= sp) {
    a.x = nx; a.y = ny; a.path.shift();
    K.wearStep(W, nx, ny);
    if (!a.path.length) { a.act = null; a.path = null; }
  } else { a.x += dx / d * sp; a.y += dy / d * sp; }
};

K.offering = function (a) { return a.inv.filter(function (it) { return !K.ITEMS[it.id].tool && !K.ITEMS[it.id].carry && !it.mail && !K.hasTag(it.id, 'music') && !K.hasTag(it.id, 'container'); }).sort(function (p, q) { return (K.ITEMS[p.id].val || 1) - (K.ITEMS[q.id].val || 1); })[0]; };
K.finishGather = function (W, a, act) {
  var st = act.st, src = K.srcFor(W, st.x, st.y, st.k, st.i);
  if (!src) return K.planFail(W, a, 'gone');
  var i = K.idx(W, st.x, st.y), o = W.obj[i];
  if (src.sting && !K.hasTool(a, 'smoke')) {
    a.needs.health -= 0.12; K.feel(a, 'fear', 0.6); K.feel(a, 'anger', 0.3);
    a.emote = { k: '!', t: W.t };
    K.think(a, 'stung');
    a.facts.bees = { text: 'The bees sting anyone who takes their honey.', str: 1 };
    K.want(a, 'smoke', 0.4);
    K.remember(W, a, 'stung', 'The bees stung me when I reached for honey.', -0.7, 0.75, { subj: 'the angry bees' });
    if (!K.chance(0.25)) return K.planFail(W, a, 'stung', true);
  }
  if (o) {
    if (src.r === 'f') o.f -= 1; else if (src.r === 'n') o.n -= 1;
    if (src.fell) { W.obj[i] = { k: 'stump', n: 1, f: 0, v: o.k, age: 0 }; K.fx(W, 'poof', st.x, st.y); }
    else if (src.gone && o.n < 1) W.obj[i] = null;
    var o2 = W.obj[i];
    if (o2) a.bm[i] = { k: o2.k, n: Math.floor(o2.n), f: Math.floor(o2.f), t: W.t }; else delete a.bm[i];
  }
  if (!a.known.src[st.k + '>' + st.i] && src.tool) { // so that is what this is for
    a.needs.novelty = Math.min(1, a.needs.novelty + 0.2); a.needs.fun = Math.min(1, a.needs.fun + 0.1); K.feel(a, 'wonder', 0.4); K.feel(a, 'pride', 0.2); a.emote = { k: 'spark', t: W.t };
    K.think(a, 'probe_yes', { x: K.iname(st.i), y: K.OBJ_NAMES[st.k] || st.k });
    if (!W.agents.some(function (p) { return p.known.items[st.i]; })) { K.log(W, K.nameOf(W, a) + ' got ' + K.iname(st.i) + ' out of ' + K.aOrAn(K.OBJ_NAMES[st.k] || st.k) + ' for the first time.', 'discovery', a.idn); W.stats.discoveries++; K.remember(W, a, 'discover', 'With the right tool, ' + K.aOrAn(K.OBJ_NAMES[st.k] || st.k) + ' gives ' + K.iname(st.i) + '.', 0.7, 0.7, { subj: 'the first ' + K.iname(st.i) }); if (K.onBig) K.onBig('discovery', a); }
    for (var sk in K.SOURCES) K.SOURCES[sk].forEach(function (q) { if (q.i === st.i && q.tool === src.tool && sk.slice(0, 4) === st.k.slice(0, 4) && a.known.kinds[sk]) a.known.src[sk + '>' + q.i] = 1; }); // all trees have wood in them
  }
  a.known.src[st.k + '>' + st.i] = 1;
  K.addInv(W, a, K.newItem(W, st.i));
  if (o && src.r === 'f' && K.isFood(st.i) && W.obj[i] === o && o.f >= 1 && K.invFree(a) > 0) { o.f -= 1; K.addInv(W, a, K.newItem(W, st.i));
    for (var pi = 0; pi < a.plan.length; pi++) if (a.plan[pi].a === 'gather' && a.plan[pi].i === st.i) { var back = pi && a.plan[pi - 1].a === 'go' && a.plan[pi - 1].x === a.plan[pi].x && a.plan[pi - 1].y === a.plan[pi].y ? 1 : 0; a.plan.splice(pi - back, 1 + back); break; } // one less to fetch
    a.bm[i] = { k: o.k, n: Math.floor(o.n), f: Math.floor(o.f), t: W.t }; }
  if (st.i === 'flint' && st.k === 'stones') a.known.src['stones>flint'] = 1;
  if (src.tool) a.needs.energy -= 0.004;
};

K.builtNear = function (W, a, type) { return ['hut', 'cistern'].indexOf(type) >= 0 && K.structsOf(W, type).some(function (q) { return K.here(W, a, q, 40); }); };
K.roomFor = function (W, a, type) {
  var x = Math.round(a.x), y = Math.round(a.y);
  return K.buildable(W, x, y, type) ? [x, y] : K.freeTileNear(W, x, y, 3, function (nx, ny) { return !K.buildable(W, nx, ny, type); });
};
K.finishCraft = function (W, a, act) {
  var r = K.RID[act.rid];
  var plan = K.pickInputs(W, a, r, act.st.ids);
  if (!plan) return K.planFail(W, a, 'missing');
  var near = K.stationsNear(W, a.x, a.y, 1.8);
  if (r.st && near.indexOf(r.st) < 0) return K.planFail(W, a, 'station');
  var ids = plan.map(function (it) { return it.id; });
  var site;
  if (r.out && r.out.s) {
    if (K.builtNear(W, a, r.out.s)) return K.planFail(W, a, 'site', true);
    site = act.site && K.buildable(W, act.site[0], act.site[1], r.out.s) ? act.site : K.roomFor(W, a, r.out.s);
    if (!site) return K.planFail(W, a, 'site', true);
  }
  var discovered = !a.recipes[r.id];
  plan.forEach(function (it) {
    a.inv.splice(a.inv.indexOf(it), 1);
    var lv = K.ITEMS[it.id].leaves;
    if (lv && (r.ret || (r.id !== 'stew' && r.id !== 'tea' && r.id !== 'fire_pot'))) a.inv.push(K.newItem(W, lv));
  });
  var rec = a.recipes[r.id];
  if (!rec) rec = a.recipes[r.id] = { conf: 0.6, gen: false, ex: ids, by: 'self', t: W.t, uses: 0 };
  rec.uses++; rec.conf = Math.min(1, rec.conf + 0.1);
  if (!rec.gen) {
    var newIds = ids.filter(function (id) { return rec.ex.indexOf(id) < 0; });
    if (newIds.length) rec.ex = rec.ex.concat(newIds);
    if (rec.uses >= 2 && K.chance(0.25 * a.traits.iq)) K.generalize(W, a, r);
  }
  a.stats.crafted++; (a.made = a.made || {})[r.id] = (a.made[r.id] || 0) + 1; if (r.art || r.id === 'crown') a.lastArt = W.t;
  var out = null, label;
  if (r.out && r.out.s) {
    var tx = site[0], ty = site[1];
    var s = K.addStruct(W, r.out.s, tx, ty, a.idn);
    if (r.out.s === 'fire' && ids.indexOf('ember') >= 0) s.fuel = 0.5;
    if (r.out.s === 'hut') {
      var partner = K.findOther(W, a);
      if (partner && K.sameLand(W, a.x, a.y, partner.x, partner.y)) partner.home = { x: tx, y: ty };
    }
    if (!a.home || (r.out.s === 'hut') || (r.out.s === 'fire' && !W.structs.some(function (q) { return q.type === 'fire' && q !== s; }))) K.setHome(W, a, tx, ty);
    a.bmS[s.id] = { type: s.type, x: s.x, y: s.y, fuel: s.fuel || 0, t: W.t };
    label = K.STRUCTS[r.out.s].name;
    K.fx(W, 'build', tx, ty);
    var firstOfKind = W.structs.filter(function (q) { return q.type === r.out.s; }).length === 1;
    if (firstOfKind) { K.log(W, K.nameOf(W, a) + ' built ' + K.aOrAn(label) + '.', 'make', a.idn); K.remember(W, a, 'built', 'I built ' + K.aOrAn(label) + '.', 0.7, 0.7, { subj: 'the ' + label + ' I built' }); if (K.onBig) K.onBig('build', a, label); }
    if (r.out.s === 'fire') { K.want(a, 'warmth', -0.5); K.want(a, 'light', -0.3); }
    if (r.out.s === 'shelter' || r.out.s === 'hut') K.want(a, 'shelter', -0.6);
  } else {
    var outId = typeof r.out === 'function' ? r.out(ids) : r.out;
    var it;
    if (r.id === 'dish') { var foods = ids.filter(function (id) { return K.isFood(id); }); it = K.makeDish(foods[0], foods[1] || foods[0]); it.b = W.t; K.dishName(W, a, it); }
    else if (r.art) it = K.makeArt(W, a, r, ids);
    else it = K.newItem(W, outId);
    if (r.id === 'crown' && K.findOther(W, a) && a.om.aff > 0.35 && K.chance(0.6)) it.d = { for: 1 - a.idn };
    for (var n = 0; n < (r.n || 1); n++) { var c = n === 0 ? it : K.newItem(W, outId); if (it.d && it.d.for != null && it.d.for !== a.idn) { if (a.inv.length >= K.invCap(a)) K.dropJunk(W, a, it); a.inv.push(c); } else if (!(it.d && it.d.art) || K.hasTag(it.id, 'wear')) K.addInv(W, a, c); }
    out = it; label = K.iname(it);
    r.serves.forEach(function (d) { if (a.desires[d]) a.desires[d] *= 0.5; });
    if (it.d && it.d.art) {
      K.log(W, K.nameOf(W, a) + ' made ' + K.aOrAn(label) + '.', 'art', a.idn);
      if (it.d.for == null && a.worn.indexOf(it) < 0) {
        var keepS = W.structs.filter(function (s) { return s.type === 'decor'; }); if (keepS.length >= 16) W.structs.splice(W.structs.indexOf(keepS[0]), 1); // the oldest has weathered away
        var spot = K.freeTileNear(W, a.x, a.y, 3), held = a.inv.indexOf(it);
        if (spot && held >= 0) { a.inv.splice(held, 1); K.addStruct(W, 'decor', spot[0], spot[1], a.idn).item = it; }
      }
    }
  }
  K.feel(a, 'pride', 0.25); K.feel(a, 'joy', 0.1);
  a.needs.fun = Math.min(1, a.needs.fun + 0.05);
  if (out && out.id === 'fire_drill' && !a.recipes.campfire) {
    a.ideas.push({ ids: ['stone', 'stick', 'grass', 'fire_drill'], why: 'smoke', str: 1.6, t: W.t });
    K.want(a, 'warmth', 0.35);
    K.remember(W, a, 'smoke', 'When I spun the drill it smoked and grew hot. Dry grass might catch.', 0.5, 0.6, { subj: 'the smoking drill' });
  }
  if (discovered) {
    a.stats.discovered = (a.stats.discovered || 0) + 1;
    W.stats.discoveries++;
    K.log(W, K.nameOf(W, a) + ' worked out ' + K.recipeName(r) + '!', 'discovery', a.idn);
    K.remember(W, a, 'discover', 'I worked out ' + K.recipeName(r) + '.', 0.9, 0.85, { core: 1, about: r.id, subj: label });
  }
  // anyone watching learns
  var other = K.findOther(W, a);
  if (other && !other.asleep && !other.down && K.dist(other.x, other.y, a.x, a.y) < 6.5 && K.sameLand(W, a.x, a.y, other.x, other.y)) {
    a.om.knowsR[r.id] = a.om.knowsR[r.id] || 0.3;
    var watching = other.act && other.act.k === 'watch';
    var p = (watching ? 0.75 : 0.18) + other.traits.iq * 0.15 + (act.st.teach ? 0.15 : 0);
    if (!other.recipes[r.id] && K.chance(p)) {
      other.recipes[r.id] = { conf: 0.5, gen: false, ex: ids, by: act.st.teach ? 'taught' : 'watch', t: W.t, uses: 0 };
      other.om.knowsR[r.id] = 1; a.om.knowsR[r.id] = 1;
      var vk = act.st.teach ? 'learned_taught' : 'learned_watch';
      K.think(other, vk, { x: K.nameOf(W, a), y: K.recipeName(r).replace(/^making /, 'make ').replace(/^building /, 'build ') });
      K.remember(W, other, 'learn', K.nameOf(W, a) + ' showed me how: ' + K.recipeName(r) + '.', 0.5, 0.55, { about: r.id });
      other.om.respect = (other.om.respect || 0) + 0.1; other.om.aff += 0.06; a.om.aff += 0.03;
      K.feel(other, 'joy', 0.2); K.feel(other, 'wonder', 0.2);
      if (act.st.teach) { K.log(W, K.nameOf(W, a) + ' taught ' + K.nameOf(W, other) + ': ' + K.recipeName(r) + '.', 'learn', a.idn); K.feel(a, 'pride', 0.3); }
      if (K.chance(0.3)) K.think(other, 'admire', { x: K.nameOf(W, a) });
    }
  }
  if (act.st.teach) { a.teaching = null; a.cool.teach = W.t + K.DAY * 0.25; }
};
K.generalize = function (W, a, r) {
  var rec = a.recipes[r.id]; if (!rec || rec.gen) return;
  rec.gen = true;
  var spec = r.in.find(function (x) { return !K.ITEMS[x.t]; });
  if (spec && rec.ex.length) {
    var ex = rec.ex.find(function (id) { return K.matches(id, spec.t); }) || rec.ex[0];
    K.think(a, 'insight_general', { x: 'the ' + K.iname(ex) });
    K.remember(W, a, 'insight', 'For ' + K.recipeName(r) + ', it\'s not just ' + K.iname(ex) + ' — anything ' + K.specName(spec.t) + ' will do.', 0.5, 0.5, { about: r.id });
  }
};
K.setHome = function (W, a, x, y) {
  var other = K.findOther(W, a);
  a.home = { x: x, y: y };
  if (other && (!other.home || K.dist(other.home.x, other.home.y, x, y) > 8) && other.om.aff > 0) other.home = { x: x, y: y };
};

K.finishTry = function (W, a, act) {
  var ids = act.st.ids;
  if (!ids.every(function (id) { return K.invFind(a, id); })) return K.planFail(W, a, 'missing', true);
  var near = K.stationsNear(W, a.x, a.y, 1.8);
  var st = act.st.st;
  var r = K.matchRecipe(ids, st ? (near.indexOf(st) >= 0 ? [st] : []) : [], a.recipes);
  var key = K.comboKey(ids, st);
  a.tried[key] = (a.tried[key] || 0) + 1;
  a.stats.tried++;
  var feats = K.featsOf(ids, st);
  var p = K.sigmoid(K.hunchOf(a, ids, st));
  a.needs.novelty = Math.min(1, a.needs.novelty + 0.05);
  a.ideas = a.ideas.filter(function (idea) { return !idea.ids.every(function (q) { return ids.indexOf(q) >= 0; }); });
  if (r && r.needSky) r = null;
  if (r && !a.recipes[r.id]) {
    feats.forEach(function (f) { a.hunch[f] = K.clamp((a.hunch[f] || 0) + 0.6 * (1 - p), -2, 2.5); });
    a.recipes[r.id] = { conf: 0.6, gen: K.chance(0.15 * a.traits.iq), ex: ids.slice(), by: 'self', t: W.t, uses: 0 };
    (a.triedBig = a.triedBig || {})[key] = 1;
    a.stats.discovered = (a.stats.discovered || 0) + 1;
    W.stats.discoveries++;
    var name = K.recipeName(r);
    var firstEver = !W.agents.some(function (o) { return o !== a && o.recipes[r.id]; });
    K.feel(a, 'joy', 0.5); K.feel(a, 'pride', 0.5); K.feel(a, 'wonder', 0.4);
    a.needs.novelty = Math.min(1, a.needs.novelty + 0.35); a.needs.fun = Math.min(1, a.needs.fun + 0.2);
    a.emote = { k: 'spark', t: W.t };
    K.fx(W, 'discover', a.x, a.y);
    var outName = r.out && r.out.s ? K.STRUCTS[r.out.s].name : (typeof r.out === 'string' ? K.ITEMS[r.out].name : name);
    K.think(a, r.out && r.out.s ? 'discovery_struct' : 'discovery', { x: outName });
    K.remember(W, a, 'discover', 'I worked out ' + name + ' with ' + K.listText(ids.map(K.iname)) + '.', 0.9, 0.85, { core: 1, about: r.id, subj: 'the day I worked out ' + name });
    K.log(W, K.nameOf(W, a) + (firstEver ? ' discovered ' : ' worked out ') + name + '!', 'discovery', a.idn);
    if (K.onBig) K.onBig('discovery', a, name);
    // build it now if everything is at hand
    var plan = K.pickInputs(W, a, r, ids);
    var stOk = !r.st || near.indexOf(r.st) >= 0;
    if (plan && stOk) {
      if (r.out && r.out.s) { var site = K.siteFor(W, a, r.out.s, K.simOf(a)); if (site && K.dist(site.x, site.y, a.x, a.y) < 9) a.plan.unshift({ a: 'go', x: site.x, y: site.y }, { a: 'craft', rid: r.id, ids: ids }); else a.plan.unshift({ a: 'craft', rid: r.id, ids: ids }); }
      else a.plan.unshift({ a: 'craft', rid: r.id, ids: ids });
    } else {
      r.serves.forEach(function (d) { K.want(a, d, 0.3); });
    }
  } else {
    feats.forEach(function (f) { a.hunch[f] = K.clamp((a.hunch[f] || 0) - 0.12 * p - 0.02, -2, 2.5); });
    if (K.chance(0.45)) K.think(a, 'experiment_fail', { x: K.listText(ids.map(K.iname)) });
    K.feel(a, 'anger', 0.02 * a.traits.neuro);
    if (a.stats.tried % 6 === 0) K.remember(W, a, 'try', 'I tried ' + K.listText(ids.map(K.iname)) + ' together. Nothing.', -0.1, 0.12);
  }
};

K.consume = function (W, a, it) {
  var idx = a.inv.indexOf(it); if (idx < 0) return;
  a.inv.splice(idx, 1);
  var d = K.ITEMS[it.id], n = a.needs;
  var food = K.itemFood(it), water = K.itemWater(it), joy = K.itemJoy(it);
  n.food = Math.min(1, n.food + food);
  n.water = K.clamp(n.water + water, 0, 1);
  if (d.heal) { n.health = Math.min(1, n.health + d.heal); a.sick = Math.max(0, a.sick - d.heal * 1.5); K.feel(a, 'joy', 0.2); }
  if (d.warmth) n.warmth = Math.min(1, n.warmth + d.warmth);
  if (d.leaves) a.inv.push(K.newItem(W, d.leaves));
  var k = K.itemKnow(a, it.id);
  if (K.isFood(it.id) || d.water) {
    var pref = K.taste(a, it.id);
    if (it.d && it.d.parts) pref = (K.taste(a, it.d.parts[0]) + K.taste(a, it.d.parts[1])) / 2 + 0.1;
    var liking = joy * 0.5 + pref;
    a.needs.fun = Math.min(1, a.needs.fun + Math.max(0, liking) * 0.08);
    k.like = K.lerp(k.like, liking, 0.5);
    if (liking > 0.55) { K.feel(a, 'joy', 0.25); K.think(a, a.favFood === it.id || liking > 0.8 ? 'ate_fav' : 'ate_good', { x: K.iname(it) }); }
    else if (liking < -0.1) { K.feel(a, 'disgust', 0.2); K.think(a, 'ate_bad', { x: K.iname(it) }); }
    else if (K.chance(0.3)) K.think(a, 'ate_good', { x: K.iname(it) });
    if (!a.favFood || liking > (a.favLike || 0)) { a.favFood = it.id; a.favLike = liking; }
    if (it.d && it.d.parts && liking > 0.5) K.remember(W, a, 'dish', 'I cooked ' + K.iname(it) + '. Delicious.', 0.6, 0.5, { subj: K.iname(it) });
  }
  k.ate++;
  a.stats.ate++;
  var tox = K.itemTox(it.id, W);
  if (tox > 0 && K.chance(tox)) a.pendingSick = { t: W.t + K.ri(60, 150), id: it.id, sev: 0.3 + tox * 0.35 };
  else if (K.isFood(it.id)) k.tox = Math.max(0, k.tox * 0.7 - 0.03);
  a.lastAte.push({ id: it.id, t: W.t }); if (a.lastAte.length > 6) a.lastAte.shift();
  (a.lastAteAt = a.lastAteAt || []).push({ x: Math.round(a.x), y: Math.round(a.y), t: W.t }); if (a.lastAteAt.length > 12) a.lastAteAt.shift();
  K.dropSeed(W, a.x, a.y, it.id, a.idn, false);
  if (it.sky) { K.feel(a, 'wonder', 0.2); a.sky.b = Math.min(1, a.sky.b + 0.05); }
};
K.finishDrink = function (W, a, st) {
  if (st.sid) {
    var tank = W.structs.find(function (s) { return s.id === st.sid && s.type === 'cistern'; });
    if (tank && tank.water >= 1) { tank.water--; a.needs.water = 1; }
    else K.planFail(W, a, 'dry', true);
  } else if (K.isFresh(W, st.x, st.y)) {
    a.needs.water = 1;
    if (W.t % 3 === 0 && K.chance(0.2)) K.feel(a, 'joy', 0.05);
  } else if (K.isSea(W, st.x, st.y)) {
    a.needs.water = Math.max(0, a.needs.water - 0.05);
    if (!a.known.salty) {
      a.known.salty = 1; K.think(a, 'salty'); K.feel(a, 'disgust', 0.6);
      a.facts.salty = { text: 'The sea water burns. You cannot drink it.', str: 1 };
      K.remember(W, a, 'salty', 'I drank from the sea and it was bitter with salt.', -0.5, 0.6, { subj: 'the bitter sea' });
    }
  }
};
K.dishName = function (W, a, it) { a.dishes = (a.dishes || 0) + 1; W.dishes = W.dishes || []; if (W.dishes.indexOf(it.d.name) < 0) { W.dishes.push(it.d.name); if (W.dishes.length > 30) W.dishes.shift(); } if (a.dishes === 1) K.log(W, K.nameOf(W, a) + ' invented a dish: ' + it.d.name + '.', 'make', a.idn); };

K.giveItem = function (W, a, b, it) {
  a.inv.splice(a.inv.indexOf(it), 1);
  it.given = true;
  var name = K.iname(it);
  it.gv = 1; a.cool.gift = W.t + K.DAY * 0.4; // a gift is kept, not handed straight back
  if (b.down && (K.isFood(it.id) || K.hasTag(it.id, 'drink'))) { b.inv.push(it); K.consume(W, b, it); }
  else K.addInv(W, b, it);
  b.om.aff = K.clamp(b.om.aff + 0.08 + (K.ITEMS[it.id].val || 1) * 0.01 + (it.d && it.d.art ? 0.15 : 0), -1, 1);
  b.om.helped++;
  a.om.aff = K.clamp(a.om.aff + 0.03, -1, 1);
  K.feel(b, 'joy', 0.3); K.feel(b, 'love', 0.08 + (it.id === 'crown' ? 0.3 : 0)); K.feel(a, 'joy', 0.15);
  a.needs.social = Math.min(1, a.needs.social + 0.1);
  if (!b.down && !b.asleep) K.utter(W, b, a, ['thanks'], function () { return K.chance(0.7); }, '!');
  b.om.estHunger = 0; a.om.estHunger = 0;
  var kind = it.id === 'crown' ? 'a flower crown' : it.d && it.d.art ? K.iname(it) : K.aOrAn(name);
  K.remember(W, b, 'gift', K.nameOf(W, a) + ' gave me ' + kind + '.', 0.7, it.d || it.id === 'crown' ? 0.8 : 0.4, { subj: K.nameOf(W, a) + '\'s gift', who: a.idn });
  if (b.down) { K.think(b, 'helped', { x: K.nameOf(W, a) }); K.remember(W, b, 'helped', K.nameOf(W, a) + ' fed me when I could not stand.', 0.9, 0.95, { core: 1, subj: K.nameOf(W, a) + ' caring for me' }); b.om.aff = K.clamp(b.om.aff + 0.2, -1, 1); b.om.trust = Math.min(1, b.om.trust + 0.2); }
  if (it.id === 'crown' || (it.d && it.d.art)) { K.log(W, K.nameOf(W, a) + ' gave ' + K.nameOf(W, b) + ' ' + kind + '.', 'love', a.idn); if (K.onBig) K.onBig('gift', a); }
  if (K.chance(0.5)) K.think(a, 'goal_gift', { x: K.nameOf(W, b) });
};

// ---- sleep and dreams
K.fallAsleep = function (W, a, st) {
  a.asleep = true; a.sleepStart = W.t;
  var s = st.sid ? W.structs.find(function (q) { return q.id === st.sid; }) : null;
  var q = 1;
  if (s && K.dist(s.x, s.y, a.x, a.y) < 1.2) q = K.STRUCTS[s.type].sleep || 1;
  else { var under = W.structs.find(function (z) { return K.STRUCTS[z.type].sleep && K.dist(z.x, z.y, a.x, a.y) < 0.8; }); if (under) q = K.STRUCTS[under.type].sleep; }
  a.sleepQ = q; a.sleepAt = s ? s.id : null;
  a.act = { k: 'sleep', t0: W.t };
  if (!a.home) K.setHome(W, a, Math.round(a.x), Math.round(a.y));
  if (K.isNight(W.t) || K.hourOf(W.t) > 19) {
    if (W.t - (a.lastDreamT || -9999) > K.DAY * 0.5) { a.lastDreamT = W.t; K.dream(W, a); }
  }
  if (q <= 1) K.want(a, 'sleep', 0.03);
};
K.sleepTick = function (W, a) {
  var n = a.needs, day = !K.isNight(W.t) && K.hourOf(W.t) > 6;
  a.walk = 0;
  if (W.t % 40 === 0) a.emote = { k: 'z', t: W.t };
  // a sleep lasts: no popping straight back up. At night they sleep on until morning unless something is urgent.
  var slept = W.t - (a.sleepStart || W.t);
  var urgent = n.water < 0.08 || n.food < 0.05 || (n.warmth < 0.18 && slept > 200);
  var rested = day && (n.energy >= 0.995 || (n.energy > 0.85 && slept > 240));
  var wake = urgent || (rested && slept > 150);
  if (wake) { K.wake(W, a); a.act = null; }
};
K.wake = function (W, a) {
  if (!a.asleep) return;
  a.asleep = false;
  var longSleep = W.t - (a.sleepStart || 0) > K.DAY * 0.12;
  if (a.needs.energy > 0.85 && a.needs.warmth > 0.4) { if (longSleep && K.chance(0.25)) K.think(a, 'slept_well'); K.feel(a, 'joy', 0.1); }
  else { if (longSleep || a.needs.warmth < 0.4) K.think(a, 'slept_badly'); if (a.needs.warmth < 0.4) K.want(a, 'warmth', 0.12); if ((a.sleepQ || 1) <= 1) K.want(a, 'sleep', 0.05); }
  if (a.wet > 0.3) { K.think(a, 'rained_on'); K.want(a, 'shelter', 0.15); }
  if (a.dream && W.t - a.dream.t < K.DAY * 0.6 && !a.dream.told) { a.dream.told = 1; a.thoughts.push({ t: W.t, text: a.dream.text, k: 'dream' }); }
};
K.exampleIds = function (a, r) {
  var ids = [];
  var specs = r.in.map(function (x) { return x.t; }).concat(r.tool);
  for (var i = 0; i < specs.length; i++) {
    var pool = Object.keys(a.known.items); K.idsFor(specs[i]).forEach(function (id) { if (pool.indexOf(id) < 0 && K.canGet(a, id)) pool.push(id); }); // or never held, but they know where or how
    var opts = pool.filter(function (id) { return (K.matches(id, specs[i]) || K.isTool(id, specs[i])) && ids.indexOf(id) < 0 && (r.id !== 'cook' || K.ITEMS[id].cooks); });
    if (!opts.length) return null;
    var easy = opts.filter(function (id) { return K.invFind(a, id) || K.canGet(a, id); });
    ids.push(K.pick(easy.length ? easy : opts));
  }
  return ids;
};
K.dream = function (W, a) {
  var recent = a.eps.filter(function (e) { return W.t - e.t < K.DAY * 1.3; });
  recent.sort(function (p, q) { return (q.s + Math.abs(q.v) * 0.5) - (p.s + Math.abs(p.v) * 0.5); });
  var other = K.findOther(W, a), oname = other ? K.nameOf(W, other) : 'someone';
  var text = null;
  // an idea, sometimes
  var unmet = K.unmetDesire(a);
  var pIdea = 0.12 + 0.22 * a.traits.iq + unmet * 0.25 + a.traits.open * 0.1;
  if (K.chance(pIdea)) {
    var cands = K.RECIPES.filter(function (r) { return !a.recipes[r.id] && !r.needSky && K.exampleIds(a, r); });
    var best = K.wpick(cands, function (r) { var rel = 0.15; r.serves.forEach(function (d) { rel = Math.max(rel, a.desires[d] || 0); }); var stOk = !r.st || K.findStation(W, a, r.st, K.simOf(a)); return (stOk ? 1 : 0.08) * rel / (r.tier * r.tier * 0.5 + 0.5); });
    if (best) {
      var ids = K.exampleIds(a, best);
      a.ideas = a.ideas.filter(function (q) { return !ids || q.ids.join() !== ids.join(); }).slice(-7);
      if (ids) a.ideas.push({ ids: ids, why: 'dream', str: 0.9 + a.traits.iq * 0.2, t: W.t });
      text = K.pick(K.DREAM_OPEN) + 'of ' + best.hint + '.';
      K.remember(W, a, 'dream', 'I dreamt of ' + best.hint + '.', 0.4, 0.6, { idea: best.id });
    }
  }
  if (!text && (a.em.fear > 0.4 || a.sick > 0.2)) {
    text = K.pick(['I dreamt I was lost in the dark and nobody heard me call.', 'I dreamt the sea came up over the whole island.', 'I dreamt my stomach was full of stones.', 'I dreamt ' + oname + ' walked away and did not look back.']);
    K.feel(a, 'fear', 0.1);
  }
  if (!text && recent.length) {
    var ep = recent[0];
    var subj = ep.subj || ({ talk: 'talking with ' + oname, gift: oname, saw: 'all the new things', try: 'my hands trying things' }[ep.k]) || 'the day';
    text = K.pick(K.DREAM_OPEN) + 'about ' + subj + K.pick(K.DREAM_TWIST).replace('{o}', oname) + '.';
  }
  if (!text) text = 'I slept without dreams.';
  a.dream = { t: W.t, text: text };
  // consolidation: most memories fade, strong ones stay
  a.eps.forEach(function (e) { e.s *= e.core ? 0.97 : 0.78; });
  a.eps = a.eps.filter(function (e) { return e.core || e.s > 0.05; });
  for (var rid in a.recipes) { var rec = a.recipes[rid]; if (!rec.gen && rec.uses >= 1 && K.chance(0.2 * a.traits.iq)) K.generalize(W, a, K.RID[rid] || { in: [], id: rid }); }
  for (var d in a.desires) a.desires[d] *= 0.85;
  if (text.indexOf('of ') > 0 && a.ideas.length && a.ideas[a.ideas.length - 1].t === W.t) K.log(W, K.nameOf(W, a) + ' dreams: "' + text + '"', 'dream', a.idn);
};

// ---- hunting and fishing
K.huntTick = function (W, a) {
  var act = a.act; act.t--;
  var prey = W.animals.find(function (an) { return an.id === act.prey; });
  if (!prey || act.t <= 0) { a.act = null; K.want(a, 'hunt', 0.05); return; }
  var d = K.dist(prey.x, prey.y, a.x, a.y), reach = act.pk === 'crab' ? 1.5 : 2.3;
  if (d <= reach) {
    var pw = act.pk === 'crab' ? 1 : K.bestTool(a, 'hunt');
    var p = act.pk === 'crab' ? 0.45 : Math.min(0.75, 0.15 + 0.4 * pw);
    a.act = null;
    if (K.chance(p)) {
      W.animals.splice(W.animals.indexOf(prey), 1);
      if (act.pk === 'crab') K.addInv(W, a, K.newItem(W, 'crab'));
      else { K.addInv(W, a, K.newItem(W, 'meat_raw')); K.addInv(W, a, K.newItem(W, 'hide')); if (K.chance(0.6)) K.addInv(W, a, K.newItem(W, 'bone')); }
      K.feel(a, 'pride', 0.3); K.feel(a, 'joy', 0.2);
      if (!a['hunted_' + act.pk]) { a['hunted_' + act.pk] = 1; K.log(W, K.nameOf(W, a) + ' caught a ' + act.pk + '.', 'make', a.idn); }
    } else { prey.tx = Math.round(prey.x + (prey.x - a.x) * 2); prey.ty = Math.round(prey.y + (prey.y - a.y) * 2); K.want(a, 'hunt', 0.05); if (K.chance(0.4)) K.think(a, 'experiment_fail', { x: 'Missed' }); }
    return;
  }
  if (!a.path || !a.path.length || W.t % 25 === 0) a.path = K.findPath(W, a.x, a.y, prey.x, prey.y, true) || [];
  if (!a.path.length) { delete a.beasts[act.pk]; return K.planFail(W, a, 'far', true); }
  var save = a.act; a.act = { k: 'move', st: {} };
  K.moveTick(W, a);
  a.act = save;
};

// ---- the raft
K.startSail = function (W, a, st) {
  var raft = W.structs.find(function (s) { return s.id === st.sid; }), other0 = K.findOther(W, a);
  if (!raft || raft.type !== 'raft' || !K.adjacent(a, raft.x, raft.y, 1.8) || !st.back && !raft.pad && !K.invFind(a, 'paddle')) return K.planFail(W, a, 'raft');
  var toIslet = st.land == null && !K.onIslet(W, raft.x, raft.y), far = st.land != null;
  var mate = K.findOther(W, a);
  if (!toIslet && mate && K.sameLand(W, mate.x, mate.y, raft.x, raft.y) && K.dist(mate.x, mate.y, raft.x, raft.y) >= 3.6 && !((mate.down || mate.asleep) && K.dist(mate.x, mate.y, raft.x, raft.y) < (far ? 14 : 34))) { // nobody is ever left behind
    a.waitT = (a.waitT || 0) + 1;
    if (a.waitT > 7 || mate.down) { a.waitT = 0; a.cool['return'] = W.t + 500; a.cool.odyssey = a.cool.homeward = W.t + 700; a.plan = []; a.goal = null; return; }
    if (!mate.asleep && !(mate.act && mate.act.k === 'sail')) { K.endAct(W, mate); mate.goal = { g: 'return', u: 2, why: K.nameOf(W, a) + ' is calling', t0: W.t }; mate.plan = [{ a: 'go', x: raft.x, y: raft.y, adj: true }, { a: 'wait', dur: 150 }]; }
    a.plan = [st]; a.act = { k: 'wait', t: 90 }; a.doing = 'waiting by the raft for ' + K.nameOf(W, mate); return;
  }
  a.waitT = 0;
  var L = W.lands[far ? st.land : toIslet ? W.isletLand : W.homeLand], hm = far && (st.seek && mate ? { x: mate.x, y: mate.y } : (a.homes || {})[L && L.id]), dest = L && K.landing(W, L, raft.x, raft.y, hm);
  var carry = !toIslet && mate && (mate.down || mate.asleep) && K.sameLand(W, mate.x, mate.y, raft.x, raft.y); // carried aboard
  if (carry) { if (mate.asleep) K.wake(W, mate); if (mate.down) K.think(a, 'carry', { x: K.nameOf(W, mate) }); }
  if (far && !st.seek && (!mate || !K.sameLand(W, mate.x, mate.y, raft.x, raft.y))) dest = null; // nobody goes that far alone
  if (dest) { var way = K.seaWay(W, raft.x, raft.y, dest.x, dest.y), bd = K.wayLen(way), wind = far && K.invFind(a, 'sail') || far && other0 && K.invFind(other0, 'sail'); dest.dx = K.gdx(W, raft.x, dest.x); }
  if (!dest) return K.planFail(W, a, 'raft');
  var other = K.findOther(W, a), crew = [a];
  if (other && (carry || !other.down && !other.asleep && K.dist(other.x, other.y, raft.x, raft.y) < 4) && (!toIslet || far || other.om.aff > 0.25 && !K.isUrgent(other.goal ? other.goal.g : ''))) {
    K.endAct(W, other); other.plan = []; other.goal = { g: 'voyage', u: 1, why: 'going with ' + K.nameOf(W, a), t0: W.t };
    other.act = { k: 'sail', passenger: true, t: 0 }; crew.push(other);
  }
  a.act = { k: 'sail', from: { x: raft.x, y: raft.y }, to: dest, way: way, t: 0, dur: Math.round(far ? Math.min(1700, bd * (wind ? 7 : 12)) : bd * 14), sail: wind ? 1 : 0, long: far ? 1 : 0, raft: raft.id, pets: far ? W.animals.filter(function (an) { return an.tame != null && K.dist(an.x, an.y, raft.x, raft.y) < 16; }).map(function (an) { return an.id; }) : [], crew: crew.map(function (c) { return c.idn; }), toIslet: toIslet };
  a.doing = 'paddling across the sea';
  if (crew.length > 1) other.doing = 'riding the raft with ' + K.nameOf(W, a);
};
K.sailTick = function (W, a) {
  var act = a.act;
  if (act.passenger) return;
  act.t++;
  var f = Math.min(1, act.t / act.dur);
  var raft = W.structs.find(function (s) { return s.id === act.raft; });
  if (!act.way) act.way = K.seaWay(W, act.from.x, act.from.y, act.to.x, act.to.y);
  var pt = K.wayAt(act.way, f), x = ((pt[0] % W.w) + W.w) % W.w, y = pt[1];
  act.crew.forEach(function (id, k) { var c = W.agents[id]; c.x = x + k * 0.4; c.y = y; if (Math.abs(pt[2]) > 0.5) c.dir = pt[2] > 0 ? 1 : -1; });
  if (act.long && act.t === 1 && !W.leftT) W.leftT = W.t;
  K.atSea(W, a, act);
  if (raft) { raft.sx = x; raft.sy = y; }
  if (f >= 1) {
    if (raft) { raft.x = act.to.x; raft.y = act.to.y; delete raft.sx; delete raft.sy; act.crew.some(function (id) { var c = W.agents[id], p = K.invFind(c, 'paddle'); if (p) { c.inv.splice(c.inv.indexOf(p), 1); raft.pad = 1; } return p; }); } // the paddle stays with the raft
    act.crew.forEach(function (id) {
      var c = W.agents[id];
      c.x = act.to.x; c.y = act.to.y; c.act = null; c.plan = []; c.goal = null;
      c.onIslet = act.toIslet;
      if (act.toIslet) {
        c.isletT = W.t;
        if (!c.known.isletVisited) {
          c.known.isletVisited = 1; c.desires.travel = 0.2;
          K.think(c, 'voyage_done'); K.feel(c, 'wonder', 0.8); K.feel(c, 'joy', 0.5); K.feel(c, 'pride', 0.4);
          K.remember(W, c, 'voyage', 'We crossed the sea on the raft and stood on the far island.', 0.9, 0.95, { core: 1, subj: 'the crossing' });
        }
      }
      if (c.bmS[act.raft]) { c.bmS[act.raft].x = act.to.x; c.bmS[act.raft].y = act.to.y; }
    });
    if (act.long) K.arrive(W, act);
    else if (act.toIslet && !W.isletReached) { W.isletReached = 1; W.been[W.isletLand] = { t: W.t }; K.log(W, K.listText(act.crew.map(function (id) { return K.nameOf(W, W.agents[id]); })) + ' crossed the sea to the far island!', 'discovery'); if (K.onBig) K.onBig('voyage', a); }
    else K.log(W, K.listText(act.crew.map(function (id) { return K.nameOf(W, W.agents[id]); })) + (act.toIslet ? ' sailed to the far island.' : ' sailed home.'), 'note');
  }
};

// ---- art: memories made into things
K.makeArt = function (W, a, r, ids) {
  var eps = a.eps.filter(function (e) { return e.subj && Math.abs(e.v) >= 0.3; });
  eps.sort(function (p, q) { return (q.s + Math.abs(q.v)) - (p.s + Math.abs(p.v)); });
  eps = eps.filter(function (e) { return (a.artOf || []).indexOf(e.subj) < 0 && e.subj.length < 44 && !/carving of|painted with|necklace/.test(e.subj); });
  var ep = eps.length ? K.pick(eps.slice(0, 7)) : null;
  if (ep) { (a.artOf = a.artOf || []).push(ep.subj); if (a.artOf.length > 9) a.artOf.shift(); }
  var subj = ep ? ep.subj : 'the island';
  var other = K.findOther(W, a), forOther = other && a.om.aff > 0.4 && K.chance(0.45);
  var name, d = { art: 1, by: a.idn, from: ep ? ep.txt : '' };
  if (r.id === 'carving') name = 'carving of ' + subj;
  else if (r.id === 'painted_stone') name = 'stone painted with ' + subj;
  else if (r.id === 'necklace') { var parts = ids.filter(function (id) { return K.hasTag(id, 'decor') && !K.hasTag(id, 'art') && !K.hasTag(id, 'gift'); }).map(K.iname); name = (parts.length ? parts[0] : 'shell') + ' necklace'; forOther = forOther || (other && a.om.aff > 0.3); if (forOther) name += ' for ' + K.nameOf(W, other); }
  else name = r.id;
  if (forOther && other) d.for = other.idn;
  d.name = name;
  var it = K.newItem(W, r.out, d);
  K.remember(W, a, 'art', 'I made ' + K.aOrAn(name) + '.', 0.6, 0.5, { subj: name });
  return it;
};

// ---- talking
K.startConvo = function (W, a, b, kind) {
  if (W.convo || b.asleep || b.down || a.down || b.act && b.act.k === 'sail' || a.act && a.act.k === 'sail') return false;
  var bg = b.goal ? b.goal.g : '';
  if (K.isUrgent(bg) && b.goal.u > 1.4 || (b.om.grudge || 0) > 0.25 && K.chance(0.7)) {
    K.utter(W, b, a, ['no'], function () { return true; }, '.');
    a.om.aff -= 0.01; K.feel(a, 'sad', 0.03);
    return false;
  }
  K.endAct(W, b);
  if (b.act && b.act.k === 'sleep') K.wake(W, b);
  W.convo = { a: a.idn, b: b.idn, turn: 0, n: K.ri(3, 5) + Math.round((a.traits.extra + b.traits.extra) * 2), next: W.t + 5, kind: kind || 'chat', ask: null };
  a.dir = b.x >= a.x ? 1 : -1; b.dir = -a.dir;
  a.doing = 'talking with ' + K.nameOf(W, b); b.doing = 'talking with ' + K.nameOf(W, a);
  a.stats.talks++; b.stats.talks++;
  return true;
};
K.convoTick = function (W) {
  var cv = W.convo; if (!cv) return;
  var A = W.agents[cv.a], B = W.agents[cv.b];
  if (A.down || B.down || K.dist(A.x, A.y, B.x, B.y) > 4.5) { W.convo = null; return; }
  if (W.t < cv.next) return;
  var sp = cv.turn % 2 === 0 ? A : B, ls = sp === A ? B : A;
  K.speechAct(W, sp, ls, cv);
  cv.turn++;
  cv.next = W.t + 30;
  if (cv.turn >= cv.n) {
    W.convo = null;
    if (cv.kind === 'story') K.tellStory(W, A, B); else if (K.maybeQuarrel(W, A, B, cv.kind)) return;
    if (A.amb && B.amb == null && !A.amb.work && B.om.aff > 0.3 && K.chance(0.35)) { var sd = K.dreamDef(A.amb.rid); if (sd && !K.dreamDone(W, B, sd)) { K.setDream(W, B, sd, 'shared'); K.log(W, 'They talked for a long time. Now they both dream of ' + sd.d + '.', 'hope', A.idn); } }
    [A, B].forEach(function (p) {
      var q = p === A ? B : A;
      p.needs.social = Math.min(1, p.needs.social + 0.35); p.em.lonely *= 0.3; p.needs.fun = Math.min(1, p.needs.fun + 0.12);
      p.om.aff = K.clamp(p.om.aff + 0.03 + (p.convoGot || 0) * 0.02, -1, 1);
      p.om.lastTalk = W.t; p.cool.talk = W.t + K.DAY * 0.12;
      p.convoGot = 0;
      if (cv.kind === 'comfort' && p === B) { p.em.sad *= 0.5; p.em.fear *= 0.6; K.feel(p, 'love', 0.1); }
    });
    var shared = K.sharedWords(W).length;
    if (shared >= 5 && !W.lang5) { W.lang5 = 1; K.log(W, 'They now share five words. A language is beginning.', 'word'); }
    if (shared >= 20 && !W.lang20) { W.lang20 = 1; K.log(W, 'Twenty shared words. They can say real things to each other now.', 'word'); if (K.onBig) K.onBig('words', A); }
    if (shared >= 50 && !W.lang50) { W.lang50 = 1; K.log(W, 'Fifty shared words. Their language belongs to them.', 'word'); }
    if (W.t - (W.lastTalkLog || -9999) > K.DAY * 0.5) { W.lastTalkLog = W.t; K.remember(W, A, 'talk', 'I talked with ' + K.nameOf(W, B) + '.', 0.3, 0.3, { who: B.idn }); K.remember(W, B, 'talk', 'I talked with ' + K.nameOf(W, A) + '.', 0.3, 0.3, { who: A.idn }); }
  }
};
// what to say: from an agenda of things worth sharing
K.speechAct = function (W, sp, ls, cv) {
  var see = function (c) {
    if (c === ls.id) return true;
    if (c === sp.id) return K.chance(0.8);
    if (c === 'hello' || c === 'look' || c === 'yes' || c === 'no') return K.chance(0.75);
    if (c === 'sky') return K.chance(0.8);
    if (K.ITEMS[c]) return sp.inv.some(function (it) { return it.id === c; }) || ls.inv.some(function (it) { return it.id === c; }) || K.chance(0.15);
    if (c.indexOf('z_') === 0) return K.zoneName(W, sp.x, sp.y) === c.slice(2) || K.chance(0.25);
    if (c.indexOf('s_') === 0) return W.structs.some(function (s) { return 's_' + s.type === c && K.dist(s.x, s.y, ls.x, ls.y) < 5; });
    if (['happy', 'sad', 'cold', 'tired', 'hungry', 'thirsty', 'scared', 'angry', 'love', 'sick', 'good', 'bad', 'thanks', 'wonder', 'proud', 'salty'].indexOf(c) >= 0) return K.chance(0.5);
    return K.chance(0.3);
  };
  var opts = [];
  var push = function (w, concepts, tone, fx) { opts.push({ w: w, c: concepts, tone: tone, fx: fx }); };
  if (cv.turn === 0) push(10, ['hello', ls.id], '!');
  if (cv.turn === 1 && cv.kind === 'chat') push(3, ['hello', ls.id], '!');
  if (cv.ask && cv.turn > 0) {
    var item = cv.ask; cv.ask = null;
    var loc = K.whereIs(W, sp, item);
    if (loc) push(12, [item, 'z_' + loc.zone], '.', function (r) { if (r.ok[item] && r.ok['z_' + loc.zone]) { ls.known.hints[item] = { zone: K.ZONES.indexOf(loc.zone), x: loc.x, y: loc.y }; K.think(ls, 'told_where', { x: K.nameOf(W, sp), y: K.iname(item), z: loc.zone }); } });
    else push(12, ['no'], '.');
  }
  // warnings about poison
  for (var id in sp.known.items) {
    var k = sp.known.items[id];
    if (k.tox > 0.55 && !sp.om.told['tox_' + id]) {
      (function (id) {
        push(6, [id, 'bad', 'sick'], '!', function (r) {
          if (r.ok[id] && (r.ok.bad || r.ok.sick)) {
            sp.om.told['tox_' + id] = 1;
            var lk = K.itemKnow(ls, id); var before = lk.tox; lk.tox = Math.max(lk.tox, 0.5 + ls.om.trust * 0.4);
            if (before < 0.5) { K.think(ls, 'warned', { x: K.nameOf(W, sp), y: K.iname(id) }); K.fact(ls, 'tox_' + id, K.nameOf(W, sp) + ' warned me: ' + K.iname(id) + ' make you sick.', 0.5); K.log(W, K.nameOf(W, sp) + ' warned ' + K.nameOf(W, ls) + ' about the ' + K.iname(id) + '.', 'learn', sp.idn); }
          }
        });
      })(id);
    }
  }
  if (sp.known.salty && !sp.om.told.salty) push(3, ['water', 'z_beach', 'salty', 'bad'], '!', function (r) { if (r.ok.salty || r.ok.bad) { sp.om.told.salty = 1; if (r.ok.salty) ls.known.salty = 1; } });
  // needs
  if (sp.needs.food < 0.35) push(4, ['me', 'hungry'], '.', function (r) { if (r.ok.hungry) ls.om.estHunger = 0.8; });
  if (sp.needs.water < 0.3) push(3, ['me', 'thirsty'], '.');
  if (sp.needs.warmth < 0.4) push(3, ['me', 'cold'], '.', function (r) { if (r.ok.cold) K.want(ls, 'warmth', 0.1); });
  if (sp.needs.energy < 0.3) push(2, ['me', 'tired'], '.');
  if (sp.sick > 0.15) push(4, ['me', 'sick'], '.', function (r) { if (r.ok.sick) { K.feel(ls, 'fear', 0.1); ls.om.estMood -= 0.3; } });
  // feelings
  var te = K.topEmotion(sp);
  var emoWord = { joy: 'happy', fear: 'scared', sad: 'sad', anger: 'angry', wonder: 'wonder', pride: 'proud', love: 'love', lonely: 'sad' }[te];
  if (emoWord && emoWord !== 'love') push(3, ['me', emoWord], te === 'joy' || te === 'wonder' ? '!' : '.', function (r) { if (r.ok[emoWord]) ls.om.estMood = K.lerp(ls.om.estMood, K.mood(sp), 0.6); });
  if (sp.om.aff > 0.35) push(2 + sp.om.aff * 2, ['you', 'good'], '!', function (r) { if (r.ok.good) { ls.om.aff = K.clamp(ls.om.aff + 0.04, -1, 1); K.feel(ls, 'joy', 0.15); ls.convoGot = (ls.convoGot || 0) + 1; } });
  if (sp.om.aff > 0.6) push(1 + sp.om.aff * 2, ['me', 'love', 'you'], '.', function (r) { if (r.ok.love) { ls.om.aff = K.clamp(ls.om.aff + 0.06, -1, 1); K.feel(ls, 'love', 0.25); if (!W.saidLove) { W.saidLove = 1; K.log(W, K.nameOf(W, sp) + ' told ' + K.nameOf(W, ls) + ' something new. The words mean love.', 'love', sp.idn); if (K.onBig) K.onBig('love', sp); } } });
  // the bigger words, once there is something to say with them
  var st0 = K.seasonOf(W.t), wn = W.weather.k;
  if (sp.needs.food < 0.5) push(1.5, ['want', 'eat'], '.');
  if (wn === 'rain' || wn === 'storm') push(2, ['rain'].concat(K.chance(0.5) ? ['many'] : ['bad']), '!');
  if (sp.home) push(1.2, K.chance(0.5) ? ['home', 'good'] : ['come', 'home'], '.');
  if (sp.recipes.plant && st0 < 2) push(1.2, ['new', 'grow'], '!');
  if (sp.inv.some(function (it) { return K.hasTag(it.id, 'decor'); }) || sp.worn.length) push(1.6, ['look', 'pretty'], '!');
  if (sp.needs.fun < 0.4) push(1.8, ['you', 'me', 'play'], '?');
  if (sp.needs.health < 0.6) push(2, ['me', 'hurt'], '.');
  if (sp.amb && sp.amb.rid) { var gr = K.RID[sp.amb.rid], gc = gr.out && gr.out.s ? 's_' + gr.out.s : typeof gr.out === 'string' ? gr.out : null; if (gc) push(3, ['me', 'want', 'make', gc], '.', function (r) { if (r.ok[gc] || r.ok.make) gr.serves.forEach(function (d) { K.want(ls, d, 0.06); }); }); }
  if (sp.amb && sp.amb.work) push(3, ['together', 'make', 'stone', 'many'], '!');
  if (sp.known.isletVisited) push(1.2, ['island', 'there', 'look'], '.');
  if ((W.landsN || 0) > 0) push(1.4, K.isHome(W, sp) ? ['island', 'there', 'good'] : ['home', 'there'], '.');
  if (W.answer) push(3, ['fire', 'there', 'wonder', 'you', 'look'], '!');
  if (cv.kind === 'story') { var tale = K.wpick(sp.eps.filter(function (e) { return e.subj; }), function (e) { return e.s + 0.1; }); push(9, tale && tale.v < 0 ? ['me', 'scared', 'night'] : K.pick([['look', 'me', 'wonder'], ['you', 'me', 'together', 'happy'], ['sky', 'many', 'wonder'], ['me', 'home', 'love']]), '.'); }
  if (cv.kind === 'comfort') push(10, ['you', 'sad', 'me', 'together'], '.', function () { K.feel(ls, 'love', 0.15); ls.em.sad *= 0.6; ls.em.lonely *= 0.4; });
  // food news
  var news = K.foodNews(W, sp);
  if (news && !sp.om.told['loc_' + news.id + news.zone]) push(4, [news.id, 'z_' + news.zone, 'good'], '.', function (r) {
    if (r.ok[news.id] && r.ok['z_' + news.zone]) { sp.om.told['loc_' + news.id + news.zone] = 1; ls.known.hints[news.id] = { zone: K.ZONES.indexOf(news.zone), x: news.x, y: news.y }; K.think(ls, 'told_where', { x: K.nameOf(W, sp), y: K.iname(news.id), z: news.zone }); }
  });
  // asking
  var focus = K.focusDesire(sp);
  if (focus && K.chance(0.5)) { var ft = K.DESIRE_TAGS[focus][0]; var askItem = K.idsFor(ft).find(function (q) { return sp.known.items[q] && !K.whereIs(W, sp, q); }); if (askItem) push(3, ['where', askItem], '?', function (r) { if (r.ok[askItem]) cv.ask = askItem; }); }
  // the sky, the far island, names
  if (sp.sky.b > 0.3) push(2 + sp.sky.b * 2, ['sky', 'give', 'good'], '.', function (r) { if (r.ok.sky) ls.sky.b = K.clamp(ls.sky.b + 0.06 * sp.sky.b, 0, 1); });
  if (sp.known.kinds.islet && !sp.om.told.islet) push(2, ['island', 'there', 'wonder'], '!', function (r) { if (r.ok.island) { sp.om.told.islet = 1; K.want(ls, 'travel', 0.15); } });
  if (!(W.names && W.names[sp.id])) push(3, ['me', sp.id], '.');
  if (!(W.names && W.names[ls.id])) push(2, ['you', ls.id], '?');
  // reminiscing
  var memo = sp.eps.filter(function (e) { return e.about && W.t - e.t < K.DAY * 2; });
  if (memo.length) { var m = K.pick(memo); if (K.ITEMS[m.about] || /^o_/.test(m.about)) push(1.5, [m.about, m.v > 0 ? 'good' : 'bad'], '.'); }
  push(1, ['yes'], '.');
  var pick = K.wpick(opts, function (o) { return o.w; });
  var res = K.utter(W, sp, ls, pick.c, see, pick.tone);
  if (pick.fx) pick.fx(res);
  if (res.frac >= 0.99) { ls.convoGot = (ls.convoGot || 0) + 0.5; if (K.chance(0.06)) K.think(ls, 'talk_good', { x: K.nameOf(W, sp) }); }
  else if (res.frac < 0.4 && K.chance(0.15)) K.think(ls, 'talk_confused', { x: K.nameOf(W, sp), y: res.frac === 0 ? sp.say.text.replace(/[.!?]$/, '').toLowerCase() : '' });
};
K.whereIs = function (W, a, id) {
  var best = null, bd = 1e9;
  (K.SRC_BY_ITEM[id] || []).forEach(function (e) {
    if (!a.known.src[e.k + '>' + id]) return;
    var loc = K.nearestSource(W, a, e.k, e.s, { x: a.x, y: a.y }); if (loc && loc.d < bd) { bd = loc.d; best = loc; }
  });
  if (!best) return null;
  return { x: best.x, y: best.y, zone: K.zoneName(W, best.x, best.y) };
};
K.foodNews = function (W, a) {
  var best = null, bs = 0;
  for (var key in a.bm) {
    var b = a.bm[key]; if (b.f < 2 || W.t - b.t > K.DAY * 0.5) continue;
    var srcs = K.SOURCES[b.k]; if (!srcs) continue;
    var s = srcs.find(function (q) { return q.r === 'f' && K.isFood(q.i); }); if (!s) continue;
    var k = a.known.items[s.i]; if (!k || k.tox > 0.3 || k.ate < 1) continue;
    var sc = b.f + (k.like || 0) * 2;
    if (sc > bs) { bs = sc; var i = +key; best = { id: s.i, x: i % W.w, y: (i / W.w) | 0, zone: K.zoneName(W, i % W.w, (i / W.w) | 0) }; }
  }
  return best;
};

// ---- small talk while working side by side: this is how most words for things get learned
K.chatter = function (W, a) {
  var b = K.findOther(W, a);
  if (!b || b.asleep || b.down || a.asleep || W.convo) return;
  if (K.dist(a.x, a.y, b.x, b.y) > 5 || !K.sameLand(W, a.x, a.y, b.x, b.y)) return;
  var opts = [];
  var last = a.inv[a.inv.length - 1];
  if (last && !last.d) opts.push({ c: [last.id], w: 3, see: true });
  if (last && !last.d && a.known.items[last.id] && a.known.items[last.id].like > 0.4) opts.push({ c: [last.id, 'good'], w: 2, see: true });
  // something both can see
  var near = [];
  for (var dy = -3; dy <= 3; dy++) for (var dx = -3; dx <= 3; dx++) {
    var o = K.objAt(W, Math.round(a.x) + dx, Math.round(a.y) + dy);
    if (o && K.dist(Math.round(a.x) + dx, Math.round(a.y) + dy, b.x, b.y) < 5) near.push(o.k);
  }
  if (near.length) { var k = K.pick(near); opts.push({ c: ['look', 'o_' + k], w: 2, see: true }); }
  W.structs.forEach(function (s) { if (K.dist(s.x, s.y, a.x, a.y) < 4 && K.dist(s.x, s.y, b.x, b.y) < 5) opts.push({ c: ['s_' + s.type], w: 1.5, see: true }); });
  if (b.act && b.act.k === 'craft') opts.push({ c: ['you', 'make', 'good'], w: 2, see: true });
  if (W.weather.k === 'rain') opts.push({ c: ['rain'], w: 1, see: true });
  if (K.isNight(W.t)) opts.push({ c: ['night'], w: 0.6, see: true });
  if (K.findStation(W, a, 'fire', { x: a.x, y: a.y }) && W.structs.some(function (s) { return K.isLit(s) && K.dist(s.x, s.y, a.x, a.y) < 3; })) opts.push({ c: ['fire', 'good'], w: 1.5, see: true });
  var te = K.topEmotion(a);
  if (te === 'joy') opts.push({ c: ['happy'], w: 1, see: true });
  if (te === 'wonder') opts.push({ c: ['wonder'], w: 1, see: true });
  if (a.needs.warmth < 0.35) opts.push({ c: ['cold'], w: 1.5, see: true });
  if (!opts.length) return;
  var p = K.wpick(opts, function (o) { return o.w; });
  K.utter(W, a, b, p.c, function (c) { return K.chance(c === 'good' || c === 'make' || c === 'you' || c === 'look' ? 0.55 : 0.85); }, '!');
  a.needs.social = Math.min(1, a.needs.social + 0.02); b.needs.social = Math.min(1, b.needs.social + 0.02);
  a.lastChat = W.t;
};

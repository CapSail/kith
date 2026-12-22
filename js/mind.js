'use strict';
// Kith — a mind. Needs, feelings, senses, memory, beliefs, wants, and the choice of what to do next.

K.SKINS = ['#f1c7a5', '#e0ac7e', '#c68a5c', '#9a6342', '#6e452c', '#f5d5bd'];
K.HAIRS = [{ n: 'copper', c: '#c2582b' }, { n: 'raven', c: '#231b1b' }, { n: 'gold', c: '#e8c35a' }, { n: 'bark', c: '#6b4024' },
  { n: 'frost', c: '#e8e4dc' }, { n: 'plum', c: '#6c3a6e' }, { n: 'moss', c: '#5f7a3a' }];
K.SHIRTS = ['#e07a5f', '#3d8eb9', '#81b29a', '#f2cc8f', '#b56576', '#6d597a', '#eaac8b', '#4f9d8f'];
K.HOBBIES = ['singing', 'carving', 'collecting shells', 'stargazing', 'flowers', 'cooking', 'building'];
K.FEARS = ['the dark', 'deep water', 'bees', 'storms', 'being alone'];
K.EMOS = ['joy', 'fear', 'sad', 'anger', 'wonder', 'pride', 'love', 'lonely', 'disgust'];

K.newAgent = function (W, idn, x, y, other) {
  var hair = K.pick(K.HAIRS.filter(function (h) { return !other || h.n !== other.look.hairName; }));
  var tr = {
    open: K.rf(0.3, 0.95), consc: K.rf(0.3, 0.95), extra: K.rf(0.25, 0.95), agree: K.rf(0.35, 0.95), neuro: K.rf(0.1, 0.8),
    iq: K.rf(0.95, 1.4)
  };
  if (other) { // two people who complete each other a little
    tr.open = K.clamp(1.3 - other.traits.open + K.rf(-0.1, 0.1), 0.25, 0.95);
    tr.consc = K.clamp(1.3 - other.traits.consc + K.rf(-0.1, 0.1), 0.25, 0.95);
  }
  var a = {
    idn: idn, id: 'p' + idn, x: x, y: y, dir: 1, walk: 0,
    look: { skin: K.pick(K.SKINS), hair: hair.c, hairName: hair.n, style: idn === 1 ? 1 : K.pick([0, 2, 3]), fem: idn === 1, shirt: K.pick(K.SHIRTS.filter(function (s) { return !other || s !== other.look.shirt; })), h: K.rf(0.9, 1.08) },
    tempName: idn === 1 ? 'Eve' : 'Adam',
    traits: tr,
    hobby: K.pick(K.HOBBIES), fear: K.pick(K.FEARS),
    lstyle: K.langStyle(),
    taste: {},
    needs: { food: 0.75, water: 0.7, energy: 0.9, warmth: 0.9, health: 1, social: 0.6, fun: 0.6, novelty: 0.4 },
    em: { joy: 0.2, fear: 0, sad: 0, anger: 0, wonder: 0.3, pride: 0, love: 0, lonely: 0, disgust: 0 },
    sick: 0, pendingSick: null, inv: [], worn: [],
    seen: new Uint8Array(W.w * W.h), bm: {}, bmS: {}, bmG: {}, beasts: {},
    known: { items: {}, src: {}, kinds: {}, hints: {} },
    recipes: {}, tried: {}, hunch: {}, ideas: [], desires: {},
    eps: [], facts: {}, lex: {},
    om: { aff: 0.15, trust: 0.5, knowsR: {}, estMood: 0, lastX: -1, lastY: -1, lastT: -9999, estHunger: 0, grudge: 0, lastTalk: -9999, told: {}, helped: 0 },
    sky: { b: 0, gifts: 0, lastOffer: -9999, answered: 0 },
    home: null, goal: null, plan: [], act: null, path: null, delib: [], cool: {},
    thoughts: [], dream: null, say: null, emote: null, heard: null,
    asleep: false, down: false, onIslet: false, doing: 'looking around', evDone: {}, lastAte: [],
    stats: { crafted: 0, found: 0, ate: 0, talks: 0, words: 0, tried: 0 }
  };
  return a;
};

K.findOther = function (W, a) { return W.agents[1 - a.idn]; };
K.feel = function (a, e, amt) { a.em[e] = K.clamp(a.em[e] + amt * (e === 'fear' || e === 'sad' ? 0.6 + a.traits.neuro * 0.8 : 1), 0, 1); };
K.want = function (a, d, amt) { a.desires[d] = K.clamp((a.desires[d] || 0) + amt, 0, 1); };
K.mood = function (a) {
  var n = a.needs, e = a.em;
  var base = (n.food + n.water + n.energy + n.warmth + n.health + n.social * 0.6 + n.fun * 0.6) / 6.2;
  return K.clamp((base - 0.5) * 1.6 + e.joy * 0.6 + e.love * 0.4 + e.pride * 0.3 + e.wonder * 0.2 - e.sad * 0.6 - e.fear * 0.5 - e.anger * 0.4 - e.lonely * 0.4 - e.disgust * 0.2 - a.sick * 0.5, -1, 1);
};
K.topEmotion = function (a) {
  var best = null, bv = 0.22;
  K.EMOS.forEach(function (e) { if (a.em[e] > bv) { bv = a.em[e]; best = e; } });
  return best;
};
K.remember = function (W, a, kind, text, val, sal, extra) {
  var ep = { t: W.t, k: kind, txt: text, v: val || 0, s: sal == null ? 0.4 : sal, x: Math.round(a.x), y: Math.round(a.y) };
  if (extra) for (var q in extra) ep[q] = extra[q];
  if (ep.core && ep.subj) for (var z = a.eps.length - 1; z >= 0; z--) if (a.eps[z].core && a.eps[z].subj === ep.subj) { // it happened again: one memory, made stronger
    var old = a.eps[z]; old.n = (old.n || 1) + 1; old.s = Math.max(old.s, ep.s * 0.8); old.last = W.t; if (old.v < 0) old.v = Math.min(-0.3, old.v * 0.92); return old;
  }
  a.eps.push(ep);
  if (a.eps.length > 160) {
    var low = 0;
    for (var i = 1; i < a.eps.length; i++) if (!a.eps[i].core && (a.eps[low].core || a.eps[i].s < a.eps[low].s)) low = i;
    a.eps.splice(low, 1);
  }
  return ep;
};
K.fact = function (a, key, text, str) {
  var f = a.facts[key];
  if (f) { f.str = K.clamp(f.str + str, 0, 1); f.text = text; }
  else a.facts[key] = { text: text, str: K.clamp(str, 0, 1) };
};
K.itemKnow = function (a, id) {
  var k = a.known.items[id];
  if (!k) {
    k = a.known.items[id] = { n: 0, tox: K.isFood(id) ? 0.3 : 0, ate: 0, like: 0, first: K.W ? K.W.t : 0 };
  }
  return k;
};
K.taste = function (a, id) {
  if (a.taste[id] == null) {
    var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
    a.taste[id] = ((((h ^ (a.idn * 7919 + (K.W ? K.W.seed : 1))) >>> 0) % 1000) / 1000) * 0.9 - 0.4;
  }
  return a.taste[id];
};
K.invCap = function (a) { var c = 6; a.inv.forEach(function (it) { var d = K.ITEMS[it.id]; if (d.carry) c += d.carry; }); return c; };
K.invCount = function (a, spec) { var n = 0; a.inv.forEach(function (it) { if (K.matches(it.id, spec)) n++; }); return n; };
K.invFind = function (a, spec) { for (var i = 0; i < a.inv.length; i++) if (K.matches(a.inv[i].id, spec)) return a.inv[i]; return null; };
K.hasTool = function (a, spec) {
  for (var i = 0; i < a.inv.length; i++) if (K.isTool(a.inv[i].id, spec)) return a.inv[i];
  return null;
};
K.bestTool = function (a, kind) {
  var best = 0; a.inv.forEach(function (it) { var p = K.toolPower(it.id, kind); if (!p && K.matches(it.id, kind)) p = 1; if (p > best) best = p; });
  return best;
};
K.wearing = function (a, id) { return a.worn.some(function (it) { return it.id === id; }); };

// ---- needs & body, every tick
K.bodyTick = function (W, a) {
  var n = a.needs, t = W.t;
  var down = a.down ? 0.08 : 1;
  n.food -= (1 / 4300) * down * (K.seasonOf(t) === 3 ? (K.dayOf(t) < 25 ? 0.6 : 0.72) : 1); // winter: they move less and burn less
  n.water -= (1 / 3000) * (K.seasonOf(t) === 1 ? 1.25 : 1) * down;
  if (a.asleep) {
    var bed = a.sleepQ || 1;
    n.energy += (1 / 650) * bed;
  } else n.energy -= 1 / 4300; // a full day awake leaves them tired by night, not by noon
  var other = K.findOther(W, a);
  var near = other && K.dist(a.x, a.y, other.x, other.y) < 3.5;
  if (W.convo && (W.convo.a === a.idn || W.convo.b === a.idn)) n.social += 1 / 160;
  else if (near && !a.asleep) n.social += 1 / 3000;
  else n.social -= 1 / 3200;
  n.fun -= 1 / 5200;
  n.novelty -= 1 / 5200;
  if (t % 10 === a.idn) {
    a.teff = K.effTemp(W, a);
    var comfort = K.clamp((a.teff + 4) / 17, 0, 1);
    n.warmth += (comfort - n.warmth) * (comfort > n.warmth ? 0.05 : 0.02);
    if (W.weather.k === 'rain' || W.weather.k === 'storm') {
      if (!K.roofAt(W, Math.round(a.x), Math.round(a.y))) {
        a.wet = Math.min(1, (a.wet || 0) + 0.02);
        if (a.asleep && a.wet > 0.4) K.want(a, 'shelter', 0.003);
      }
    } else a.wet = Math.max(0, (a.wet || 0) - 0.01);
  }
  // health
  if (a.sick > 0) { n.health -= a.sick / 1600; a.sick = Math.max(0, a.sick - 1 / 2600); }
  if (n.food < 0.04 && !a.down) n.health -= 1 / 1600;
  if (n.water < 0.04 && !a.down) n.health -= 1 / 1100;
  if (n.warmth < 0.15) n.health -= (a.down ? 0.4 : 1) / 1800; // curled up on the ground, they lose less heat
  if (n.food > 0.35 && n.water > 0.35 && n.warmth > 0.3 && a.sick <= 0) n.health += (a.asleep ? 2 : 1) / 3200;
  if (a.down) n.health += 1 / 1500;
  for (var k in n) n[k] = K.clamp(n[k], 0, 1);
  // pending sickness from something eaten
  if (a.pendingSick && t >= a.pendingSick.t) { K.getSick(W, a, a.pendingSick); a.pendingSick = null; }
  // collapse
  if (!a.down && n.health <= 0.04 && !(a.act && a.act.k === 'sail')) {
    a.down = true; a.asleep = false; a.plan = []; a.act = null; a.path = null; a.goal = { g: 'down', u: 9, why: 'collapsed' };
    a.doing = 'collapsed'; K.think(a, 'collapse');
    K.remember(W, a, 'down', 'Everything went dark. I fell and could not get up.', -0.9, 0.95, { core: 1, subj: 'the day I fell' });
    K.log(W, K.nameOf(W, a) + ' has collapsed.', 'danger', a.idn);
    K.event(W, 'down', a.x, a.y, { who: a.idn });
  } else if (a.down && n.health > 0.28) {
    a.down = false; a.goal = null; K.think(a, 'recover');
    n.water = Math.max(n.water, 0.35); n.food = Math.max(n.food, 0.32); n.energy = Math.max(n.energy, 0.5);
    K.log(W, K.nameOf(W, a) + ' is back on ' + (a.look.fem ? 'her' : 'his') + ' feet.', 'note', a.idn);
  }
  // feelings fade
  for (var e in a.em) a.em[e] *= (e === 'love' ? 0.99985 : 0.9993);
  if (!near && !a.asleep) K.feel(a, 'lonely', (1 - n.social) * 0.0004 * (0.5 + a.traits.extra));
  else a.em.lonely *= 0.995;
  if (n.warmth < 0.25 && t % 300 === 0) { K.want(a, 'warmth', 0.15); K.think(a, 'cold'); }
  if (t % K.DAY === Math.floor(K.DAY * 0.86) && !W.structs.some(function (s) { return K.isLit(s) && K.dist(s.x, s.y, a.x, a.y) < 8; })) {
    K.want(a, 'light', a.fear === 'the dark' ? 0.25 : 0.1); K.want(a, 'warmth', 0.08);
    if (a.fear === 'the dark') K.feel(a, 'fear', 0.25);
  }
  if (a.say && t - a.say.t > 55) a.say = null;
  if (a.emote && t - a.emote.t > 60) a.emote = null;
};
K.effTemp = function (W, a) {
  var T = K.tempAt(W, a.y), x = a.x, y = a.y;
  W.structs.forEach(function (s) {
    var d = K.dist(s.x, s.y, x, y), def = K.STRUCTS[s.type];
    if (K.isLit(s) && d < 3.2) T += def.warm * (1 - d / 3.6) * Math.min(1, s.fuel * 3);
    else if (def.roof && d < 0.8) T += def.warm * (s.roofHealth == null ? 1 : s.roofHealth);
  });
  for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
    var bx = Math.round(x) + dx, by = Math.round(y) + dy;
    var tree = K.objAt(W, bx, by);
    if (tree && tree.k === 'burning') T += Math.max(0, 12 * (1 - K.dist(bx, by, x, y) / 3));
  }
  a.worn.forEach(function (it) { var dd = K.ITEMS[it.id]; if (dd.warm) T += dd.warm; });
  var o = K.findOther(W, a);
  if (o && K.dist(o.x, o.y, x, y) < 1.3) T += 3;
  if (K.ter(W, Math.round(x), Math.round(y)) === K.T.FOREST) T += 2; // the trees break the wind
  if (a.wet) T -= a.wet * 5;
  return T;
};
K.getSick = function (W, a, ps) {
  a.sick = Math.min(1, a.sick + ps.sev);
  a.needs.health -= 0.08;
  K.feel(a, 'disgust', 0.6); K.feel(a, 'fear', 0.3); K.feel(a, 'sad', 0.2);
  a.emote = { k: 'sick', t: W.t };
  // blame: the most recent unfamiliar thing eaten
  var cands = a.lastAte.filter(function (e) { return W.t - e.t < 500; });
  var blame = null, bs = -1;
  cands.forEach(function (e) {
    var k = a.known.items[e.id]; var sc = (k ? 1 / (1 + k.ate) : 1) + (e.id === ps.id ? 0.6 : 0) + K.rf(0, 0.2);
    if (sc > bs) { bs = sc; blame = e.id; }
  });
  blame = blame || ps.id;
  var k2 = K.itemKnow(a, blame); k2.tox = K.clamp(k2.tox + 0.55, 0, 1);
  var nm = K.iname(blame);
  K.think(a, 'sick', { x: nm });
  K.fact(a, 'tox_' + blame, 'Eating ' + nm + ' made me sick.', 0.6);
  K.remember(W, a, 'sick', 'I ate ' + nm + ' and became sick.', -0.8, 0.85, { about: blame, subj: 'the ' + nm + ' that made me sick' });
  K.want(a, 'medicine', 0.3);
  K.log(W, K.nameOf(W, a) + ' fell sick. They blame the ' + nm + '.', 'danger', a.idn);
};

// ---- senses
K.visionR = function (W, a) {
  var r = 6.5;
  if (W.weather.k === 'fog') r = 4;
  if (K.sunOf(W.t) < 0.3) {
    r = 3.2;
    if (a.inv.some(function (it) { return K.ITEMS[it.id].light; })) r += 3;
    else if (W.structs.some(function (s) { return K.isLit(s) && K.dist(s.x, s.y, a.x, a.y) < 6; })) r += 2;
  }
  return r;
};
K.perceive = function (W, a) {
  if (a.asleep || a.down) { K.perceiveEvents(W, a, 2); return; }
  var R = K.visionR(W, a), ax = Math.round(a.x), ay = Math.round(a.y), R2 = R * R, t = W.t;
  for (var dy = -Math.ceil(R); dy <= R; dy++) for (var dx = -Math.ceil(R); dx <= R; dx++) {
    if (dx * dx + dy * dy > R2) continue;
    var x = ax + dx, y = ay + dy; if (!K.inb(W, x, y)) continue;
    var i = y * W.w + x;
    if (!a.seen[i]) {
      a.seen[i] = 1;
      var tt = W.ter[i];
      if (tt === K.T.SAND || tt === K.T.DUNE) a.known.src['t_sand>sand'] = 1;
      if (tt === K.T.CLAY) { a.known.src['t_clay>clay'] = 1; K.firstSight(W, a, 't_clay', x, y); }
      if (tt === K.T.FRESH || tt === K.T.STREAM) a.known.fresh = 1;
    }
    var o = W.obj[i];
    if (o) {
      var b = a.bm[i];
      if (!b) b = a.bm[i] = {};
      b.k = o.k; b.n = Math.floor(o.n); b.f = Math.floor(o.f); b.t = t;
      if (o.k.charCodeAt(0) === 108 && !W.lmSeen[i] && dx * dx + dy * dy < 16) K.marvel(W, a, i);
      if (!a.known.kinds[o.k]) K.firstSight(W, a, o.k, x, y);
    } else if (a.bm[i]) delete a.bm[i];
    var g = W.gi[i];
    if (g && g.length) a.bmG[i] = g.map(function (it) { return it.id; });
    else if (a.bmG[i]) delete a.bmG[i];
  }
  W.structs.forEach(function (s) {
    if (K.dist(s.x, s.y, a.x, a.y) <= R + 1) {
      var known = a.bmS[s.id];
      a.bmS[s.id] = { type: s.type, x: s.x, y: s.y, fuel: s.fuel || 0, t: t, caught: !!s.caught, n: s.inv ? s.inv.map(function (it) { return it.id; }) : null };
      if (!known && s.by !== a.idn) { K.remember(W, a, 'saw', 'I found the ' + K.STRUCTS[s.type].name + '.', 0.2, 0.3); }
    }
  });
  // forget structures that are gone
  for (var sid in a.bmS) {
    var bs = a.bmS[sid];
    if (K.dist(bs.x, bs.y, a.x, a.y) <= R - 1 && !W.structs.some(function (s) { return s.id == sid; })) delete a.bmS[sid];
  }
  W.animals.forEach(function (an) {
    if (K.dist(an.x, an.y, a.x, a.y) <= R) {
      a.beasts[an.k] = { x: Math.round(an.x), y: Math.round(an.y), t: t };
      if (!a.known.kinds['a_' + an.k]) K.firstSight(W, a, 'a_' + an.k, an.x, an.y);
    }
  });
  // the other person
  var o2 = K.findOther(W, a);
  if (o2 && K.dist(o2.x, o2.y, a.x, a.y) <= R + 1) {
    var wasAway = t - a.om.lastT > K.DAY * 0.3;
    a.om.lastX = o2.x; a.om.lastY = o2.y; a.om.lastT = t;
    if (o2.needs.food >= 0.45) a.om.estHunger = 0;
    a.om.estMood = K.lerp(a.om.estMood, K.mood(o2), 0.3);
    a.om.sick = o2.sick > 0.15 || o2.down;
    a.om.doing = o2.goal ? o2.goal.g : null;
    if (wasAway && t > 200) { K.think(a, 'glad_other', { x: K.nameOf(W, o2) }); K.feel(a, 'joy', 0.1 + a.om.aff * 0.2); a.em.lonely *= 0.5; }
    // feelings are catching
    var te = K.topEmotion(o2);
    if (te === 'joy' || te === 'wonder') K.feel(a, te, 0.01);
    if (te === 'sad' || te === 'fear') K.feel(a, te, 0.006 * (0.5 + a.traits.agree));
    if (o2.down && !a.om.sawDown) { a.om.sawDown = true; K.think(a, 'saw_other_sick', { x: K.nameOf(W, o2) }); K.feel(a, 'fear', 0.4); }
    if (!o2.down) a.om.sawDown = false;
  }
  // the other island, across the water
  if (K.landAt(W, a.x, a.y) === W.homeLand)
  if (!a.known.kinds.islet && !a.onIslet && K.dist(a.x, a.y, W.islet.x, W.islet.y) < 14) {
    a.known.kinds.islet = 1;
    K.think(a, 'islet_seen'); K.feel(a, 'wonder', 0.5);
    K.want(a, 'travel', 0.3 + a.traits.open * 0.4);
    K.remember(W, a, 'islet', 'I saw land far across the water.', 0.5, 0.7, { core: 1, subj: 'the far island' });
    K.log(W, K.nameOf(W, a) + ' has spotted another island across the sea.', 'discovery', a.idn);
  }
  K.perceiveEvents(W, a, R);
};
K.firstSight = function (W, a, k, x, y) {
  a.known.kinds[k] = 1;
  (K.SOURCES[k] || []).forEach(function (s) { if (s.obv) a.known.src[k + '>' + s.i] = 1; });
  var name = k.indexOf('a_') === 0 ? K.BEASTS[k.slice(2)] : K.OBJ_NAMES[k];
  if (!name) return;
  a.needs.novelty = Math.min(1, a.needs.novelty + 0.06);
  a.needs.fun = Math.min(1, a.needs.fun + 0.03);
  K.feel(a, 'wonder', 0.08 + a.traits.open * 0.1);
  a.stats.found++;
  if (W.t > 50 && K.chance(0.6)) K.think(a, 'found_new', { x: name });
  K.remember(W, a, 'saw', 'I saw ' + K.aOrAn(name) + ' for the first time.', 0.2, 0.25, { about: 'o_' + k });
  if (k === 'a_fish' || k === 'a_rabbit') { K.want(a, k === 'a_fish' ? 'fish' : 'hunt', 0.15); }
  if (k === 'ruin') { K.feel(a, 'wonder', 0.7); K.remember(W, a, 'ruin', 'On the far island there is a standing stone with marks cut into it. Someone made it. Someone was here before us.', 0.4, 0.95, { core: 1, subj: 'the old standing stone' }); K.log(W, K.nameOf(W, a) + ' found an old carved stone. Someone was here before them.', 'discovery', a.idn); }
};
K.perceiveEvents = function (W, a, R) {
  for (var i = 0; i < W.ev.length; i++) {
    var e = W.ev[i];
    if (a.evDone[e.id]) continue;
    var global = e.k === 'weather' || e.k === 'season';
    var d = K.dist(e.x, e.y, a.x, a.y);
    if (!global && d > (e.k === 'lightning' ? 14 : R + 1)) continue;
    if (W.t - e.t > 300) { a.evDone[e.id] = 1; continue; }
    a.evDone[e.id] = 1;
    K.onEvent(W, a, e, d);
  }
  if (W.t % 600 === 0) { var keep = {}; W.ev.forEach(function (e) { if (a.evDone[e.id]) keep[e.id] = 1; }); a.evDone = keep; }
};
K.onEvent = function (W, a, e, d) {
  var nm = K.nameOf(W, a);
  if (e.k === 'lightning' && !a.asleep) {
    K.feel(a, 'fear', 0.5); K.feel(a, 'wonder', 0.6);
    a.emote = { k: '!', t: W.t };
    if (!a.known.fire) {
      a.known.fire = 1;
      K.think(a, 'fire_seen');
      K.remember(W, a, 'fire', 'The sky threw light at a tree and the tree burned. Fire. It was warm, and frightening.', 0.3, 0.95, { core: 1, subj: 'the burning tree' });
      K.want(a, 'warmth', 0.3); K.want(a, 'light', 0.2);
      a.known.src['burning>ember'] = 1;
      a.ideas.push({ ids: ['ember', 'stick', 'stone'], why: 'fire', str: 0.8, t: W.t });
    }
  } else if (e.k === 'gift' && !a.asleep && !a.down) {
    (a.gifts = a.gifts || []).push({ x: Math.round(e.x), y: Math.round(e.y), id: e.data.id }); if (a.gifts.length > 6) a.gifts.shift();
    K.feel(a, 'wonder', 0.6); K.feel(a, 'joy', 0.2);
    a.sky.b = K.clamp(a.sky.b + 0.22 * (1 - a.sky.b) + 0.05, 0, 1); a.sky.gifts++;
    a.emote = { k: '!', t: W.t };
    var nmI = K.ITEMS[e.data.id].name;
    K.think(a, 'gift_seen', { x: nmI });
    var answered = W.t - a.sky.lastOffer < K.DAY * 0.12;
    if (answered) {
      a.sky.b = Math.min(1, a.sky.b + 0.3); a.sky.answered++;
      K.think(a, 'offering_answered'); K.feel(a, 'joy', 0.5);
      K.remember(W, a, 'sky', 'I left a gift for the sky and the sky answered with ' + nmI + '.', 0.9, 0.95, { core: 1, subj: 'the sky answering' });
      K.log(W, nm + ' believes the sky answered their offering.', 'sky', a.idn);
    } else {
      K.remember(W, a, 'sky', nmI + ' fell out of the sky near me.', 0.6, 0.7, { subj: 'the gift from the sky' });
    }
    a.known.hints[e.data.id] = { x: e.x, y: e.y };
    if (a.sky.b > 0.45 && !a.recipes.shrine) {
      a.recipes.shrine = { conf: 0.7, gen: true, ex: [], by: 'sky', t: W.t, uses: 0 };
      K.log(W, nm + ' wants to pile stones for the sky.', 'sky', a.idn);
      K.want(a, 'sky', 0.6);
    }
  } else if (e.k === 'sprout' && !e.data.planted && (e.data.by === a.idn) && !a.recipes.plant) {
    var ate = a.lastAteAt && a.lastAteAt.some(function (p) { return K.dist(p.x, p.y, e.x, e.y) < 2.5; });
    if (ate || K.chance(0.4 * a.traits.iq)) {
      a.recipes.plant = { conf: 0.8, gen: true, ex: [], by: 'self', t: W.t, uses: 0 };
      K.think(a, 'sprout_insight'); K.feel(a, 'wonder', 0.8); K.feel(a, 'pride', 0.4);
      K.remember(W, a, 'insight', 'Where I dropped seeds, a little plant came up. Seeds grow!', 0.8, 0.95, { core: 1, subj: 'the first sprout' });
      K.log(W, nm + ' noticed a sprout where they had dropped seeds. They understand planting now.', 'discovery', a.idn);
      if (K.onBig) K.onBig('discovery', a, 'planting');
      W.stats.discoveries++;
    }
  } else if (e.k === 'fireout') {
    if (a.bmS[e.data.sid]) a.bmS[e.data.sid].fuel = 0;
    if (!a.asleep && d < 6) { K.think(a, 'fire_out'); K.feel(a, 'sad', 0.1); }
  } else if (e.k === 'weather') {
    if (e.data.k === 'storm' && a.fear === 'storms') K.feel(a, 'fear', 0.4);
  } else if (e.k === 'season' && e.data.s === 3) {
    K.want(a, 'store', 0.3 * (0.5 + a.traits.consc)); K.want(a, 'warmth', 0.3);
  } else if (e.k === 'season' && e.data.s === 2) {
    K.want(a, 'store', 0.2 * (0.5 + a.traits.consc));
  } else if (e.k === 'snared') {
    var s = W.structs.find(function (q) { return q.type === 'snare' && q.x === e.x && q.y === e.y; });
    if (s && a.bmS[s.id]) a.bmS[s.id].caught = true;
  } else if (e.k === 'down' && e.data.who !== a.idn) {
    a.om.sawDown = true;
  }
};

// ---- choosing what to do
K.isUrgent = function (g) { return g === 'drink' || g === 'eat' || g === 'sleep' || g === 'warm' || g === 'heal' || g === 'return'; };
K.goals = function (W, a) {
  var n = a.needs, tr = a.traits, t = W.t, G = [];
  var other = K.findOther(W, a), oname = other ? K.nameOf(W, other) : 'them';
  var night = K.isNight(W.t), hour = K.hourOf(W.t), evening = hour > 18.5 || hour < 5;
  var add = function (g, u, why, data) { if (a.cool[g] && a.cool[g] > t) return; G.push({ g: g, u: u, why: why, data: data }); };
  var urge = function (x) { return x * x * 3 + (x > 0.75 ? 2 : 0) + (x > 0.88 ? 2.5 : 0); };
  add('drink', urge(1 - n.water) + (n.water < 0.5 ? 0.3 : 0), 'thirst ' + Math.round((1 - n.water) * 100) + '%');
  add('eat', urge(1 - n.food) + (n.food < 0.55 ? 0.25 : 0), 'hunger ' + Math.round((1 - n.food) * 100) + '%');
  var sleepU = Math.min(3.6, (1 - n.energy) * 1.6 + (night ? 1.1 + (1 - n.energy) : 0) + (n.energy < 0.15 ? 1.5 : 0));
  if (n.water < 0.18 || n.food < 0.12) sleepU *= 0.4;
  if (n.energy > 0.3 && !night) sleepU = 0; // no daytime naps unless they are truly worn out
  if (a.goal && a.goal.g === 'sleep' && a.asleep) sleepU = Math.max(sleepU, 2.4); // once asleep, stay asleep unless something matters more
  add('sleep', sleepU, night ? 'it is night' : 'tired');
  if (n.warmth < 0.62) add('warm', urge(1 - n.warmth) * 0.95, 'cold');
  if (a.sick > 0.1 || n.health < 0.5) add('heal', (1 - n.health) * 1.8 + a.sick, 'unwell');
  a.onIslet = K.onIslet(W, Math.round(a.x), Math.round(a.y)); // however they got here
  if (a.onIslet && W.structs.some(function (s) { return s.type === 'raft' && K.onIslet(W, s.x, s.y); })) add('return', 0.25 + (t - (a.isletT || t)) / K.DAY * 0.8 + (1 - n.water) * 1.2 + (n.water < 0.35 || n.health < 0.45 || other && other.down ? 4 : 0), 'far from home');
  // people
  if (other && !other.down && K.sameLand(W, a.x, a.y, other.x, other.y)) {
    var social = (1 - n.social) * (0.55 + tr.extra * 0.9) + a.em.lonely * 0.8 + a.om.aff * 0.15;
    if (other.asleep) social *= 0.1;
    if (evening && !other.asleep && K.dist(a.x, a.y, other.x, other.y) < 10) social += 0.35;
    add('talk', social, 'wants company');
    if (a.om.estHunger > 0.6 && n.food > 0.35 && K.foodInInv(a).some(function (it) { return !it.given; }) && tr.agree > 0.4) add('share', 0.7 + tr.agree * 0.8 + a.om.aff * 0.5, oname + ' is hungry');
    var teach = K.teachable(W, a);
    if (teach && !other.asleep) add('teach', (0.35 + tr.agree * 0.35 + tr.extra * 0.25) * (0.5 + a.om.aff), 'could teach ' + oname, teach);
    if (a.om.estMood < -0.3 && !other.asleep) add('comfort', (0.3 - a.om.estMood) * tr.agree * (0.6 + a.om.aff), oname + ' seems unhappy');
    if (other.goal && (other.goal.g === 'make' || other.goal.g === 'experiment') && other.act && other.act.k === 'craft' && K.dist(a.x, a.y, other.x, other.y) < 8 && !(a.recipes[other.act.rid]))
      add('watch', 0.55 + tr.open * 0.6, oname + ' is making something');
    var gift = a.inv.find(function (it) { return !it.gv && !it.given && (it.id === 'crown' || it.d && it.d.art && it.d.for === other.idn && it.d.by === a.idn); });
    if (gift && a.om.aff > 0.2) add('gift', 0.9 + a.om.aff, 'a gift for ' + oname, gift);
  }
  if (other && other.down && !a.down) add('comfort', 2.5 + tr.agree, oname + ' collapsed');
  // curiosity
  var frontier = K.frontierCount(W, a);
  add('explore', (1 - n.novelty) * (0.35 + tr.open * 0.8) * Math.min(1, frontier / 30) + (frontier > 200 ? K.isHome(W, a) ? 0.3 : 0.5 + tr.open * 0.3 : 0), frontier + ' unseen places');
  add('experiment', (1 - n.novelty) * (0.3 + tr.open * 0.6) * tr.iq + Math.min(1, K.unmetDesire(a)) * 0.4 + (t < K.DAY * 2 ? 0.15 : 0), 'curious');
  if (K.invFree(a) > 1) add('collect', (1 - n.novelty) * (0.25 + tr.open * 0.4) + 0.05, 'picking up interesting things');
  // known recipes that answer a want
  var best = K.bestMake(W, a);
  if (best) add('make', best.u, best.why, best.rid);
  var communityHas = function (rid) {
    return W.agents.some(function (p) { return p.recipes[rid] && p.recipes[rid].uses > 0; });
  };
  var metalwork = !communityHas('copper_axe') || K.projectReady(W, 'mirror') && (!communityHas('mirror') || !communityHas('bell'));
  var wantsIndustry = !K.hasTool(a, 'chop') || !K.knownFire(W, a) || metalwork && K.projectReady(W, 'kiln');
  if (!a.onIslet && K.isHome(W, a) && !night && wantsIndustry && (a.known.kinds.copper_vein || a.recipes.brick || a.recipes.kiln || a.home)) {
    var partnerWorking = other && !other.down && other.goal && other.goal.g === 'industry';
    if (!partnerWorking) add('industry', (!K.hasTool(a, 'chop') || !K.knownFire(W, a) ? 1.2 : 0.72) + tr.open * 0.3 + (a.goal && a.goal.g === 'industry' ? 0.2 : 0), 'wants to make stronger tools from copper');
  }
  if (!a.onIslet && K.isHome(W, a)) {
    var hut = K.structsOf(W, 'hut').find(function (q) { return K.isHome(W, q); });
    var repair = W.structs.find(function (s) {
      return (s.type === 'hut' || !hut && s.type === 'shelter') && a.bmS[s.id] && s.roofHealth <= 0.68 && K.here(W, a, s, 60);
    });
    if (repair && !(other && other.goal && other.goal.g === 'repair' && other.goal.data === repair.id)) {
      add('repair', 1.15 + (1 - repair.roofHealth), 'the roof is wearing through', repair.id);
    }
    var unfinished = !hut || ['bench', 'cache', 'rack', 'chime', 'cistern'].some(function (type) { return !K.structsOf(W, type).length; });
    if (!night && unfinished && a.home && !(other && other.goal && other.goal.g === 'homestead')) {
      add('homestead', (hut ? 0.8 : 1.15) + tr.consc * 0.18, hut ? 'wants to make home more comfortable' : 'wants a dry home for both of them');
    }
  }
  // fire keeping
  var fire = K.knownFire(W, a);
  if (fire) {
    var fs = W.structs.find(function (s) { return s.id === fire.id; });
    if (fs && fs.fuel > 0 && fs.fuel < 0.5 && (evening || K.tempAt(W, a.y) < 10 || n.warmth < 0.6)) add('fuel', (0.6 - fs.fuel) * (1 + tr.consc) + (night ? 0.3 : 0), 'fire is low');
    if (fs && fs.fuel <= 0 && K.canLight(a) && (evening || K.tempAt(W, a.y) < 9 || n.warmth < 0.55)) add('relight', 0.9 + (1 - n.warmth), 'fire is out');
  }
  // food stores
  var s = K.seasonOf(t), stock = K.foodStock(W, a);
  if (s === 2 && n.food > 0.44 && stock < 20) add('stock', 1.3 + tr.consc * 0.6 - stock / 35, 'putting food by before winter');
  else if ((s === 3 || tr.consc > 0.7) && n.food > 0.5 && stock < 8) add('stock', 0.45 + tr.consc * 0.45, 'keeping food in reserve');
  // making beautiful things, music
  var artR = ['carving', 'painted_stone', 'necklace', 'crown'].filter(function (r) { return a.recipes[r]; });
  if (artR.length && W.t - (a.lastArt || -99999) > K.DAY * (0.9 - (a.hobby === 'carving' ? 0.4 : 0))) add('art', (1 - n.fun) * (0.4 + tr.open * 0.5) + (a.hobby === 'carving' ? 0.2 : 0) + a.om.aff * 0.1, 'wants to make something beautiful', K.pick(artR));
  var inst = a.inv.find(function (it) { return K.hasTag(it.id, 'music'); });
  if (inst) add('music', (1 - n.fun) * (0.5 + tr.extra * 0.4) + (evening ? 0.35 : 0) + (a.hobby === 'singing' ? 0.2 : 0), 'feels like playing', inst.id);
  if (a.recipes.dish && K.foodInInv(a).length >= 2 && fire) add('cookdish', (1 - n.fun) * 0.5 + tr.open * 0.3 + (a.hobby === 'cooking' ? 0.3 : 0), 'wants to invent a dish');
  if (a.recipes.plant && a.home && n.food >= 0.5 && K.seasonAt(W, a.y) < 3 && K.here(W, a, a.home, 12) && K.seedsInInv(a).length) {
    var hx = Math.round(a.home.x), hy = Math.round(a.home.y), plots = W.seedlings.filter(function (s) { return s.planted && K.dist(s.x, s.y, hx, hy) <= 7; }).length;
    for (var gy = -7; gy <= 7; gy++) for (var gx = -7; gx <= 7; gx++) { var go = K.objAt(W, hx + gx, hy + gy); if (go && go.planted) plots++; }
    if (plots < 6) add('garden', 0.5 + tr.consc * 0.5 + (K.structsOf(W, 'hut').length ? 0.3 : 0), 'wants food growing near home');
  }
  if (a.sky.b > 0.4 && K.structsOf(W, 'shrine').some(function (q) { return K.here(W, a, q); }) && t - a.sky.lastOffer > K.DAY * 0.8) add('pray', a.sky.b * 0.7, 'thinking of the sky');
  if (K.structsOf(W, 'snare').some(function (q) { return a.bmS[q.id] && a.bmS[q.id].caught && K.here(W, a, q); })) add('snare', 0.9, 'something in the snare');
  K.travelGoals(W, a, add, { other: other });
  if (!K.isHome(W, a)) { }
  else if ((a.desires.travel || 0) > (W.isletReached ? 0.5 : 0.2) && !a.onIslet && K.canVoyage(W, a) && !a.known.isletVisited && n.food > 0.45 && n.water > 0.5 && !night) add('voyage', Math.max(W.isletReached ? 0 : 0.95, a.desires.travel * (0.6 + tr.open * 0.5)), 'the far island'); // a raft on the sand is hard to ignore
  else if ((a.desires.travel || 0) > ((W.ruin || 0) < K.RUIN.length ? 0.45 : 0.8) && !a.onIslet && n.food > 0.55 && n.water > 0.6 && hour > 6 && hour < 14 && K.canVoyage(W, a)) add('voyage', a.desires.travel * ((W.ruin || 0) < K.RUIN.length ? 1.3 : 0.6), 'the far island again');
  if (night && a.home && K.dist(a.x, a.y, a.home.x, a.home.y) > 6 && K.dist(a.x, a.y, a.home.x, a.home.y) < 60 && K.sameLand(W, a.x, a.y, a.home.x, a.home.y) && !a.onIslet) add('home', 0.7, 'night is coming');
  K.lifeGoals(W, a, add, { other: other, night: night, fire: fire });
  add('rest', 0.15 + (1 - n.energy) * 0.4 + (evening ? 0.15 : 0), 'resting');
  add('wander', 0.12, 'nothing pressing');
  G.sort(function (x, y) { return y.u - x.u; });
  return G;
};
K.unmetDesire = function (a) {
  var best = 0;
  for (var d in a.desires) {
    var v = a.desires[d]; if (v < 0.2) continue;
    var known = false;
    for (var rid in a.recipes) { var r = K.RID[rid]; if (r && r.serves.indexOf(d) >= 0) { known = true; break; } }
    if (!known && v > best) best = v;
  }
  return best;
};
K.focusDesire = function (a) {
  var best = null, bv = 0.2;
  for (var d in a.desires) {
    var v = a.desires[d]; if (v < bv) continue;
    var known = false;
    for (var rid in a.recipes) { var r = K.RID[rid]; if (r && r.serves.indexOf(d) >= 0) { known = true; break; } }
    if (!known) { bv = v; best = d; }
  }
  return best;
};
K.invFree = function (a) { return K.invCap(a) - a.inv.length; };
K.foodInInv = function (a) {
  return a.inv.filter(function (it) { var k = a.known.items[it.id]; return K.isFood(it.id) && !(k && k.tox > 0.45); });
};
K.seedsInInv = function (a) { return a.inv.filter(function (it) { return !!K.seedKind(it.id) && !(it.id === K.W.poison && a.known.items[it.id] && a.known.items[it.id].tox > 0.5); }); };
K.storesWell = function (W, id) {
  var d = K.ITEMS[id];
  return d.food >= 0.1 && !d.spoil && !K.hasTag(id, 'container') && K.itemTox(id, W) <= 0;
};
K.foodStock = function (W, a) {
  var n = 0;
  for (var sid in a.bmS) {
    var s = a.bmS[sid];
    if (s.type === 'cache' && s.n && K.here(W, a, s)) n += s.n.filter(function (id) { return K.storesWell(W, id); }).length;
  }
  return n;
};
K.frontierCount = function (W, a) {
  if (W.t - (a._fcT || -999) < 300) return a._fc;
  var c = 0;
  var ax = Math.round(a.x), ay = Math.round(a.y), home = K.isHome(W, a), id = K.landAt(W, ax, ay), r = home ? 44 : 24;
  for (var y = Math.max(0, ay - r); y <= Math.min(W.h - 1, ay + r); y++) for (var x = Math.max(0, ax - r); x <= Math.min(W.w - 1, ax + r); x++) { var i = y * W.w + x; if (!a.seen[i] && W.ter[i] > 1 && W.land[i] === id) c++; }
  a._fcT = W.t; a._fc = c;
  return c;
};
K.knownFire = function (W, a) {
  var best = null, bd = 1e9;
  for (var sid in a.bmS) {
    var s = a.bmS[sid]; if (s.type !== 'fire' || !K.here(W, a, s)) continue;
    var d = K.dist(s.x, s.y, a.x, a.y); if (d < bd) { bd = d; best = { id: +sid, x: s.x, y: s.y, fuel: s.fuel }; }
  }
  return best;
};
K.canLight = function (a) { return !!(K.hasTool(a, 'firestarter') || K.invFind(a, 'ember') || K.invFind(a, 'torch')) && (a.recipes.campfire || a.recipes.campfire_ember); };
// close enough to matter: on this land, within a walk
K.here = function (W, a, s, r) { return K.dist(s.x, s.y, a.x, a.y) < (r || 46) && K.sameLand(W, s.x, s.y, a.x, a.y); };
K.canVoyage = function (W, a) {
  return W.structs.some(function (s) { return s.type === 'raft' && !K.onIslet(W, s.x, s.y) && a.bmS[s.id] && K.sameLand(W, s.x, s.y, a.x, a.y); }) && (K.invFind(a, 'paddle') || W.structs.some(function (s) { return s.type === 'raft' && s.pad && K.sameLand(W, s.x, s.y, a.x, a.y); }) || (a.recipes.paddle && K.bestTool(a, 'chop') > 0));
};
K.ownsOutput = function (W, a, r) {
  if (r.out && r.out.s) {
    var type = r.out.s;
    if (type === 'fire') return W.structs.some(function (s) { return s.type === 'fire' && a.home && K.dist(s.x, s.y, a.home.x, a.home.y) < 6; });
    var count = W.structs.filter(function (s) { return s.type === type && K.here(W, a, s, type === 'raft' ? 400 : 40); }).length, hutHere = W.structs.some(function (s) { return s.type === 'hut' && K.here(W, a, s, 40); });
    var limit = { bed: 2, shelter: 1, hut: 1, snare: 2, decor: 99, shrine: 1, rack: 1, quern: 1, kiln: 1, cache: 1, raft: 1, bench: 1, chime: 1 }[type] || 1;
    if (type === 'hut' || type === 'bed') return count >= limit || (type === 'bed' && hutHere);
    if (type === 'shelter') return count >= 1 || hutHere;
    return count >= limit;
  }
  var outs = K.recipeOutIds(r);
  return a.inv.concat(a.worn).some(function (it) { return outs.indexOf(it.id) >= 0; });
};
// Which known recipe would help most right now?
K.bestMake = function (W, a) {
  var best = null;
  for (var rid in a.recipes) {
    var r = K.RID[rid]; if (!r || r.art || rid === 'cook' || rid === 'dish' || rid === 'knap' && K.bestTool(a, 'cut') > 0) continue;
    if (a.cool['make:' + rid] > W.t || !K.projectReady(W, rid)) continue;
    if (rid === 'shrine' && a.sky.b < 0.4) continue;
    if (!K.isHome(W, a) && /^(hut|kiln|quern|cache|bench|chime|shrine)$/.test(rid) && W.t - (a.landT || 0) < K.DAY * 5) continue; // a camp stays simple
    var want = 0, why = '';
    r.serves.forEach(function (d) { var v = a.desires[d] || 0; if (v > want) { want = v; why = d; } });
    if (rid === 'campfire' || rid === 'campfire_ember') { if (K.knownFire(W, a) && K.dist(K.knownFire(W, a).x, K.knownFire(W, a).y, a.home ? a.home.x : a.x, a.home ? a.home.y : a.y) < 6) continue; want = Math.max(want, 0.6 + (a.desires.warmth || 0)); why = 'warmth'; }
    if (r.out && r.out.s === 'raft') want += 0.2;
    if (K.ownsOutput(W, a, r)) continue;
    // pieces for bigger plans
    if (rid === 'rope' && (a.recipes.raft || a.recipes.hut)) { want = Math.max(want, 0.5); why = 'rope for building'; }
    if (rid === 'cordage' && (a.recipes.basket || a.recipes.stone_axe || a.recipes.spear || a.recipes.fire_drill) && K.invCount(a, 'cordage') < 1) { want = Math.max(want, 0.35); why = 'cord'; }
    if (rid === 'fire_pot' && K.invFind(a, 'pot_raw')) { want = Math.max(want, 0.8); why = 'a pot to fire'; }
    if (rid === 'leather' && K.invFind(a, 'hide')) { want = Math.max(want, 0.5); }
    if (rid === 'charcoal' && (a.recipes.smelt || a.recipes.glass) && K.invCount(a, 'charcoal') < 1) { want = Math.max(want, 0.4); why = 'charcoal'; }
    if (rid === 'smelt' && K.invFind(a, 'copper_ore')) { want = Math.max(want, 0.6); why = 'copper'; }
    if (rid === 'paddle' && W.structs.some(function (s) { return s.type === 'raft' && !s.pad && K.sameLand(W, s.x, s.y, a.x, a.y); }) && !W.agents.some(function (q) { return K.invFind(q, 'paddle'); })) { want = Math.max(want, 0.5 + (a.desires.travel || 0)); why = 'a paddle for the raft'; }
    if (rid === 'flute' || rid === 'drum' || rid === 'bell') { if (a.inv.some(function (it) { return K.hasTag(it.id, 'music'); })) continue; want = Math.max(want, (1 - a.needs.fun) * 0.6); why = 'music'; }
    if (rid === 'mirror' || rid === 'lantern' || rid === 'chime' || rid === 'bench') want = Math.max(want, 0.35);
    if (want < 0.22) continue;
    var u = want * (0.55 + a.traits.consc * 0.6) + (a.goal && a.goal.g === 'make' && a.goal.data === rid ? 0.2 : 0);
    if (!best || u > best.u) best = { rid: rid, u: u, why: 'wants ' + why };
  }
  return best;
};
K.teachable = function (W, a) {
  var o = K.findOther(W, a);
  if (!o || W.t - (a.lastTeach || -9999) < K.DAY * 0.35) return null;
  var opts = [];
  for (var rid in a.recipes) {
    if (a.om.knowsR[rid] || rid === 'plant' || rid === 'shrine') continue;
    var r = K.RID[rid]; if (!r || r.art && !K.chance(0.3)) continue;
    opts.push(rid);
  }
  if (!opts.length) return null;
  return K.pick(opts);
};

K.decide = function (W, a) {
  var G = K.goals(W, a);
  a.delib = G.slice(0, 7).map(function (g) { return { g: g.g, u: g.u, why: g.why }; });
  for (var i = 0; i < Math.min(G.length, 6); i++) {
    var g = G[i];
    var plan = K.makePlan(W, a, g);
    if (plan) {
      var changed = !a.goal || a.goal.g !== g.g;
      a.goal = { g: g.g, u: g.u, why: g.why, data: g.data, t0: W.t };
      a.plan = plan;
      if (changed) { a.goalSince = W.t; K.goalThought(W, a, g); }
      return;
    }
    a.cool[g.g === 'make' ? 'make:' + g.data : g.g] = W.t + (K.isUrgent(g.g) ? 60 : 300);
  }
  a.goal = { g: 'wander', u: 0.1, why: 'nothing works', t0: W.t };
  a.plan = [{ a: 'wait', dur: 40 }];
};
// Is something far more pressing than what I'm doing?
K.goalThought = function (W, a, g) {
  if (g.g === 'drink' || g.g === 'eat' || g.g === 'warm' || g.g === 'experiment' || g.g === 'explore' || g.g === 'collect' || g.g === 'cookdish' || g.g === 'probe' || !K.VOICE['goal_' + g.g]) return; // these speak for themselves
  a.thT = a.thT || {}; if (W.t - (a.thT[g.g] || -9999) < 700) return; a.thT[g.g] = W.t;
  var o = K.findOther(W, a), d = g.data, x = o ? K.nameOf(W, o) : 'them', y = '';
  if (g.g === 'make' || g.g === 'art') { var r = K.RID[d]; x = g.g === 'art' ? (a.eps.length ? (K.pick(a.eps.filter(function (e) { return e.subj && e.s > 0.3; })) || {}).subj : '') || 'the island' : r ? (r.out && r.out.s ? K.aOrAn(K.STRUCTS[r.out.s].name) : typeof r.out === 'string' ? K.aOrAn(K.ITEMS[r.out].name) : 'something sharp') : 'it'; }
  else if (g.g === 'teach') { y = K.recipeName(K.RID[d]).replace(/^making /, 'make ').replace(/^building /, 'build ').replace(/^(\w+?)ing /, '$1 '); }
  else if (g.g === 'share') { var f = K.foodInInv(a)[0]; y = f ? K.iname(f) : 'food'; }
  else if (g.g === 'music') x = K.ITEMS[d] ? K.ITEMS[d].name : 'music';
  else if (g.g === 'garden') { var s = K.seedsInInv(a)[0]; x = s ? K.iname(s) : 'seeds'; }
  else if (g.g === 'dream') x = K.ambText(W, a);
  else if (g.g === 'sleep' || g.g === 'heal') x = '';
  K.think(a, 'goal_' + g.g, { x: x, y: y });
};
K.checkInterrupt = function (W, a) {
  if (!a.goal || a.goal.g === 'down' || (a.act && a.act.k === 'sail')) return;
  var G = K.goals(W, a);
  a.delib = G.slice(0, 7).map(function (g) { return { g: g.g, u: g.u, why: g.why }; });
  var top = G[0]; if (!top || top.g === a.goal.g) return;
  var cur = G.find(function (g) { return g.g === a.goal.g; });
  var curU = cur ? cur.u : a.goal.u * 0.8;
  var margin = K.isUrgent(top.g) ? 0.6 : 1.1;
  if (a.goal.g === 'sleep' && a.asleep) { if (!K.isUrgent(top.g) || top.u < 2.2) return; }
  if (top.u > curU + margin) {
    K.endAct(W, a);
    a.plan = []; a.goal = null;
  }
};

// ---- the per-tick heartbeat of a person
K.agentTick = function (W, a) {
  K.bodyTick(W, a);
  if ((W.t + a.idn * 4) % 8 === 0) K.perceive(W, a);
  K.lifeTick(W, a);
  if (a.down) { a.doing = 'lying still, too weak to move'; return; }
  if (W.convo && (W.convo.a === a.idn || W.convo.b === a.idn)) return; // talking holds them
  if (a.act) { K.runAct(W, a); }
  else if (a.plan && a.plan.length) { K.startStep(W, a); }
  else K.decide(W, a);
  if ((W.t + a.idn * 13) % 35 === 0) K.checkInterrupt(W, a);
  if (W.t - (a.lastChat || -999) > 120 && K.chance((0.4 + a.traits.extra) / 160)) K.chatter(W, a);
};

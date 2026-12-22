'use strict';
// Kith — a life together: closeness that grows in stages, a promise, feasts at the turn of each season,
// paths worn into the grass, and thoughts that come from what has really happened to them.

// ---- how close they are. It only ever goes up a step at a time, and each step means something.
K.BONDS = ['Strangers', 'Companions', 'Friends', 'Close friends', 'Sweethearts', 'Promised to each other'];
K.bondLv = function (W) { return W.bond ? W.bond.lv : 0; };
K.BOND_LINE = [null,
  'They have stopped being strangers. Wherever one goes, the other is not far behind.',
  'They are friends now. It shows in the way they sit.',
  'They have grown close. Each one knows what the other is about to do.',
  'Something has changed between them. They keep looking over at each other, and looking away.'];
K.BOND_MEM = [null, 'I am not alone here. There are two of us.', '{o} is my friend.', '{o} knows me better than anyone could.', 'When {o} looks at me I forget what I was doing.'];
K.bondTick = function (W) {
  var A = W.agents[0], B = W.agents[1], t = W.t; if (!A || !B) return;
  if (!W.bond) W.bond = { lv: K.dayOf(t) > 10 ? 2 : 0, t: t, at: {} }; // a life already under way starts from where it is
  var b = W.bond, lo = Math.min(A.om.aff, B.om.aff), old = (t - b.t) / K.DAY; if (b.lv >= 4 || (A.om.grudge || 0) > 0.1 || (B.om.grudge || 0) > 0.1 || A.down || B.down) return;
  if (K.dist(A.x, A.y, B.x, B.y) > 8 || A.asleep || B.asleep) return; // it happens when they are together
  var ok = [lo > 0.3 && t > K.DAY * 0.8, lo > 0.55 && old > 1.5, lo > 0.65 && old > 3, lo > 0.65 && old > 4 && W.saidLove][b.lv]; if (!ok) return;
  b.lv++; b.t = t; b.at[b.lv] = t; K.log(W, K.BOND_LINE[b.lv], 'love', 0);
  W.agents.forEach(function (a) { var on = K.nameOf(W, K.findOther(W, a)); K.feel(a, 'love', 0.3); K.feel(a, 'joy', 0.2); a.emote = { k: 'heart', t: t }; K.remember(W, a, 'together', K.BOND_MEM[b.lv].replace('{o}', on), 0.9, 0.9, { core: 1, subj: 'the day ' + on + ' and I grew closer' }); });
  if (K.onBig) K.onBig('love', A);
};

// ---- calling the other one over, properly: they come unless they really can't
K.summon = function (W, a, k, near, dur) {
  var o = K.findOther(W, a); if (!o || o.asleep || o.down || W.convo || !K.sameLand(W, a.x, a.y, o.x, o.y) || K.dist(o.x, o.y, a.x, a.y) > 45) return false;
  if (o.goal && (K.isUrgent(o.goal.g) || o.goal.g === 'l_' + k) || o.act && (o.act.k === 'sail' || o.act.lk === 'swim')) return false;
  K.endAct(W, o); o.goal = { g: 'l_' + k, u: 3, why: K.nameOf(W, a) + ' called', t0: W.t }; o.plan = [{ a: 'go', who: a.idn, near: near }, { a: 'lact', k: k, dur: dur, guest: 1 }]; return true;
};
// whoever called waits a while for the other to arrive
K.awaitOther = function (W, a, act) {
  if (act.st.guest) return; var o = K.findOther(W, a);
  if (!act.called) { act.called = K.summon(W, a, act.lk, act.lk === 'feast' ? 2.2 : 1.3, act.t) ? 1 : 0; act.wait = (act.wait || 0) + 1; }
  if ((!o.act || o.act.lk !== act.lk) && (act.wait || 0) < 420) { act.t++; act.wait = (act.wait || 0) + 1; }
  else if (o && o.act && o.act.lk === act.lk && !act.met) { act.met = 1; if (act.lk === 'feast') { var fr = K.litFire(W, a); if (fr) fr.fuel = Math.max(fr.fuel, 0.8); } if (act.lk === 'vow' || K.dist(a.x, a.y, o.x, o.y) < 0.8) { var sd = (o.x < a.x ? [[-1, 0], [1, 0], [0, 1], [0, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]).find(function (q) { return K.walkable(W, Math.round(a.x) + q[0], Math.round(a.y) + q[1]); }); if (sd) { o.x = Math.round(a.x) + sd[0]; o.y = Math.round(a.y) + sd[1]; } } a.dir = o.x >= a.x ? 1 : -1; o.dir = -a.dir; o.act.t = Math.max(o.act.t, act.t + 4); }
};
K.eatOne = function (W, a) { // everybody brings something
  var it = a.inv.filter(function (q) { return K.isFood(q.id) && K.foodScore(a, q.id) > 0; }).sort(function (p, q) { return K.ITEMS[q.id].food - K.ITEMS[p.id].food; })[0]; if (it) { a.inv.splice(a.inv.indexOf(it), 1); return it; }
  var st = W.structs.find(function (s) { return s.inv && s.type !== 'shrine' && K.here(W, a, s, 16) && s.inv.some(function (q) { return K.isFood(q.id); }); }); if (!st) return null;
  return st.inv.splice(st.inv.findIndex(function (q) { return K.isFood(q.id); }), 1)[0];
};
K.FEAST = ['spring', 'summer', 'autumn', 'winter'];
K.FEAST_LINE = ['They lit the fire high for the first night of spring and ate until they laughed.', 'On the first night of summer they ate outside, late, with the sky still light.', 'The leaves turned, so they made a feast of everything they had gathered.', 'On the first night of winter they sat close to the fire and ate everything good.'];
Object.assign(K.LIFE, {
  hug: { name: 'Hold them close', doing: 'holding each other close', done: function (W, a, act) {
    if (act.st.guest || W.t - (W.hugT || 0) < 100) return; var o = K.isWith(W, a); if (!o) return; W.hugT = W.t; K.closer(W, a, o, 0.03);
    [a, o].forEach(function (p) { p.em.sad *= 0.4; p.em.fear *= 0.4; p.em.lonely *= 0.2; K.feel(p, 'love', 0.3); p.emote = { k: 'heart', t: W.t }; });
    if (K.once(W, 'hug')) { K.log(W, K.nameOf(W, a) + ' put both arms around ' + K.nameOf(W, o) + '. Neither of them let go for a while.', 'love', a.idn); if (K.onBig) K.onBig('love', a); }
  } },
  feast: { name: 'The feast', doing: 'feasting by the fire', tick: K.awaitOther, done: function (W, a, act) {
    if (act.st.guest || W.feastD === K.dayOf(W.t)) return; var o = K.isWith(W, a, 'feast'); if (!o) { a.cool.l_feast = W.t + 250; return; }
    var fr = K.litFire(W, a); if (fr) fr.fuel = Math.max(fr.fuel, 0.7);
    var s = K.seasonOf(W.t), F = W.feasts = W.feasts || {}, f = F[s] || (F[s] = { n: 0, w: K.cap(K.inventWord(a, 'z_feast')) }), was = f.n; f.n++; f.t = W.t; W.feastD = K.dayOf(W.t);
    [a, o].forEach(function (p) {
      var it = K.eatOne(W, p); if (it) p.needs.food = Math.min(1, p.needs.food + 0.2 + (K.ITEMS[it.id].food || 0)); K.fun(p, 0.5, 0.2); K.feel(p, 'joy', 0.6); K.feel(p, 'love', 0.2); p.emote = { k: 'note', t: W.t };
      K.remember(W, p, 'feast', was ? f.w + ' again. The fire, the food, and ' + K.nameOf(W, K.findOther(W, p)) + '.' : 'We made a feast by the fire, and gave it a name: ' + f.w + '.', 0.9, 0.85, { core: was ? 0 : 1, subj: 'the night of ' + f.w });
      p.goal = { g: 'l_dance', u: 1.5, why: 'it is ' + f.w, t0: W.t }; p.plan = [{ a: 'lact', k: 'dance', dur: 150 }]; p.cool.leis = W.t + 260;
    });
    K.closer(W, a, o, 0.06); K.log(W, was ? f.w + ' has come round again, the ' + (['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][was - 1] || 'next') + ' one. They lit the fire and danced.' : K.FEAST_LINE[s] + ' They call it ' + f.w + '.', 'love', a.idn); if (K.onBig) K.onBig('gift', a);
  } },
  vow: { name: 'Say something that matters', doing: 'making a promise', tick: K.awaitOther, done: function (W, a, act) {
    if (act.st.guest || W.bond && W.bond.vowD === K.dayOf(W.t)) return; var o = K.isWith(W, a, 'vow'), b = W.bond; if (!o || !b) { a.cool.l_vow = W.t + K.DAY * 0.6; return; }
    var an = K.nameOf(W, a), on = K.nameOf(W, o), first = b.lv < 5, yrs = first ? 0 : Math.max(1, Math.round((W.t - b.at[5]) / (K.DAY * K.SEASON_DAYS * 4))); b.vowD = K.dayOf(W.t); K.closer(W, a, o, 0.1);
    if (first) { b.lv = 5; b.t = b.at[5] = W.t; b.w = K.cap(K.inventWord(a, 'z_vow')); }
    [a, o].forEach(function (p) {
      var q = K.nameOf(W, K.findOther(W, p)); K.feel(p, 'love', 0.9); K.feel(p, 'joy', 0.6); p.emote = { k: 'heart', t: W.t }; K.fun(p, 0.3, 0.2);
      if (first && !K.wearing(p, 'crown')) { var cr = K.newItem(W, 'crown'); p.worn.push(cr); }
      K.remember(W, p, 'promise', first ? 'By the water, as the light went, ' + q + ' and I promised to stay. Always.' : q + ' and I said it again, the same promise.', 1, 1, { core: 1, subj: 'the promise' });
      p.thoughts.push({ t: W.t, text: first ? 'I said it. ' + q + ' said it too. ' + b.w + '.' : 'I would say it every year. ' + b.w + '.', k: 'love' });
    });
    K.log(W, first ? 'As the sun went down, ' + an + ' and ' + on + ' put flowers in each other\'s hair and promised to stay together. Their word for it is ' + b.w + '.' : an + ' and ' + on + ' went back and said their promise again. ' + (yrs === 1 ? 'One year' : yrs + ' years') + ' of ' + b.w + '.', 'love', a.idn);
    K.fx(W, 'gift', a.x, a.y); if (K.onBig) K.onBig('gift', a);
  } }
});

// ---- when it comes to mind
var lifeGoals0 = K.lifeGoals, lifePlan0 = K.lifePlan;
K.litFire = function (W, a) { return W.structs.filter(function (s) { return s.type === 'fire' && (s.fuel > 0.08 || K.canLight(a)) && K.here(W, a, s, 40); }).sort(function (p, q) { return K.dist(p.x, p.y, a.x, a.y) - K.dist(q.x, q.y, a.x, a.y); })[0]; };
K.vowDue = function (W) { var b = W.bond, d = K.dayOf(W.t), y = K.SEASON_DAYS * 4; return !!b && (b.lv === 4 && W.t - b.t > K.DAY * 3 || b.lv === 5 && b.vowD !== d && d > K.dayOf(b.at[5]) && (d - K.dayOf(b.at[5])) % y === 0); };
K.lifeGoals = function (W, a, add, c) {
  lifeGoals0(W, a, add, c);
  var o = c.other, n = a.needs, h = K.hourOf(W.t), d = K.dayOf(W.t), lv = K.bondLv(W); if (!o || o.asleep || o.down || a.onIslet !== o.onIslet || (a.om.grudge || 0) > 0.1 || (o.om.grudge || 0) > 0.1 || n.water < 0.3 || n.food < 0.25 || n.health < 0.4 || o.needs.water < 0.3 || o.needs.food < 0.25 || !K.sameLand(W, a.x, a.y, o.x, o.y)) return;
  var dist = K.dist(a.x, a.y, o.x, o.y), wk = W.weather.k;
  if (d > 1 && (d - 1) % K.SEASON_DAYS < 3 && h > 16 && h < 21.5 && wk !== 'storm' && wk !== 'rain' && dist < 40 && !(W.feastD > d - 3) && lv >= 1 && K.litFire(W, a)) add('l_feast', 2.3, 'the first days of ' + K.FEAST[K.seasonOf(W.t)]);
  if (h > 16 && h < 20 && wk !== 'storm' && wk !== 'rain' && dist < 30 && K.vowDue(W)) add('l_vow', 2.5, W.bond.lv === 5 ? 'it has been a whole year' : 'there is something to say');
  if (lv >= 3 && dist < 7 && W.t - (W.hugT || 0) > K.DAY * 0.8) add('l_hug', 0.55 + a.om.aff * 0.4 + o.em.sad + a.em.lonely + a.em.fear * 0.5, o.em.sad > 0.3 ? K.nameOf(W, o) + ' looks sad' : 'just because');
};
K.lifePlan = function (W, a, g) {
  var o = K.findOther(W, a), f, b;
  if (g.g === 'l_hug') { W.hugT = W.t - K.DAY * 0.6; return [{ a: 'go', who: o.idn, near: 1.2 }, { a: 'lact', k: 'hug', dur: 60, ask: 1 }]; }
  if (g.g === 'l_feast') { f = K.litFire(W, a); return f ? [{ a: 'go', x: f.x, y: f.y, adj: true }, { a: 'lact', k: 'feast', dur: 210 }] : null; }
  if (g.g === 'l_vow') { b = K.beachSpot(W, a); return (b && b.d < 18 ? [{ a: 'go', x: b.x, y: b.y }] : []).concat([{ a: 'lact', k: 'vow', dur: 170 }]); }
  return lifePlan0(W, a, g);
};

// ---- people who live together know what is in the store, and what the other one eats and is fine
K.houseTalk = function (W, a) {
  var o = K.findOther(W, a); if (!o || a.om.aff < 0.2 || !K.sameLand(W, a.x, a.y, o.x, o.y)) return;
  var told = function (id) { var m = o.known.items[id], k = a.known.items[id]; if (!m || !m.ate || m.tox > 0.2 || k && k.ate) return; if (!k) k = a.known.items[id] = { n: 0, tox: 0.3, ate: 0, like: 0, first: W.t }; k.tox = Math.min(k.tox, m.tox); };
  W.structs.forEach(function (s) { if (!s.inv || s.type !== 'cache' || !K.here(W, a, s, 40)) return; a.bmS[s.id] = { type: s.type, x: s.x, y: s.y, fuel: 0, t: W.t, n: s.inv.map(function (q) { return q.id; }) }; s.inv.forEach(function (q) { if (K.isFood(q.id)) told(q.id); }); });
  if (K.dist(a.x, a.y, o.x, o.y) < 14 && !o.asleep) for (var id in o.known.items) if (K.isFood(id)) told(id);
};
var planEat0 = K.planEat;
K.planEat = function (W, a) { if (a.needs.food < 0.45) K.houseTalk(W, a); return planEat0(W, a); };

// ---- the ground remembers where they walk
K.trailTick = function (W) {
  var T = W.worn || (W.worn = {}), t = W.t;
  W.agents.forEach(function (a) {
    if (!a.act || a.act.k !== 'move' || !a.home || K.dist(a.x, a.y, a.home.x, a.home.y) > 26) return; var i = K.idx(W, Math.round(a.x), Math.round(a.y)); if (a.lastTr === i) return; a.lastTr = i;
    var g = W.ter[i]; if (g === K.T.GRASS || g === K.T.MEADOW || g === K.T.FOREST || g === K.T.PLAIN) T[i] = Math.min(60, (T[i] || 0) + 1);
  });
  if (t % 1200 === 0) { var ks = Object.keys(T); ks.forEach(function (k) { T[k] = Math.round(T[k] * 96.5) / 100; if (T[k] < 0.7) delete T[k]; }); if (ks.length > 700) ks.sort(function (p, q) { return T[p] - T[q]; }).slice(0, ks.length - 700).forEach(function (k) { delete T[k]; }); }
};

// ---- thoughts that wander: about each other, home, the season, and what they have lived through
K.MUSE = {
  mem: ['I keep thinking about {m}.', 'O:Some things stay. {m}.', 'Funny, what comes back. {m}.', 'I will tell {o} about {m} again one day.', 'N:I dreamed about {m}, I think.', 'My feet walk and my head goes back to {m}.'],
  b1: ['{o} walks differently from me. Longer steps.', 'I wonder what {o} thinks about when it is quiet.', 'It is easier with two.', 'O:{o} looked at the sea for a long time today.', 'N:What would I do if {o} was not here?'],
  b2: ['{o} hums when nobody is listening. I listen.', 'I saved the best piece for {o}.', 'E:{o} fell over a root and we laughed until it hurt.', 'I like it when {o} explains things badly.', 'C:{o} never puts things back. I do not mind so much now.'],
  b3: ['I know that sound. That is {o} coming back.', 'We do not talk much while we work. We do not need to.', 'A:{o} was cold in the night, so I moved closer.', 'I turned round to tell {o} something, and {o} was already looking.'],
  b4: ['{o} smiled at me and I dropped what I was holding.', 'My hands know what to do. Then {o} walks past.', 'I found a smooth stone and it made me think of {o}. Everything does.', 'N:Does {o} feel it too?'],
  b5: ['We promised. I think about that word a lot.', 'I looked for {o} this morning before I looked for the sun.', 'We will be old here. I would like that.', 'Whatever comes over the sea, there are two of us.'],
  s0: ['Green things are pushing up through everything.', 'The air smells like the start of something.', 'O:How does a flower know when?'], s1: ['The stones are warm even after dark.', 'Long light. There is time for everything.', 'Bees. Busy, busy.'],
  s2: ['The leaves let go one at a time. They do not seem sad about it.', 'C:Every nut now is a meal later.', 'The light has gone the colour of honey.'], s3: ['My breath makes little clouds.', 'So quiet. Snow eats the sound.', 'N:The dark comes early. Stay near the fire.'],
  home: ['This was only grass once. Now it is ours.', 'I can walk home from anywhere with my eyes shut.', 'We have worn a path. I did not notice us doing it.', 'C:The roof is good. I made that.'],
  far: ['Nobody has ever stood here before. Only us.', 'The birds here do not know to be afraid.', 'O:How many places are there?', 'I wonder if the path at home is growing over.']
};
K.muse = function (W, a) {
  var o = K.findOther(W, a), lv = K.bondLv(W), away = !K.isHome(W, a), pool = ['s' + K.seasonAt(W, a.y)], v = { o: K.nameOf(W, o) }; if (lv) pool.push('b' + lv, 'b' + K.ri(1, lv));
  if (away) pool.push('far', 'far'); else if (W.structs.some(function (s) { return s.type === 'hut' || s.type === 'shelter'; })) pool.push('home');
  var e = K.pick(a.eps.filter(function (q) { return q.subj && q.subj !== a.lastMuse && (q.core || q.s > 0.45); }).slice(-14)); if (e) { pool.push('mem', 'mem'); v.m = e.subj.replace(/^the day I worked out (.*)$/, function (_, n) { var m = /^(?:making|building) (?:an? |the )?(.*)$/.exec(n); return m ? 'the day of the first ' + m[1] : 'the first day of ' + n; }); }
  var k = K.pick(pool), mn = a.museN = a.museN || {}, un = K.MUSE[k].map(function (s, i) { return [mn[k + i] || 0, K.rand(), s, i]; }).sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; })[0]; // whichever has been thought least
  if (un[0] >= 3 && k !== 'mem') return; // some thoughts are only for the early days
  mn[k + un[3]] = un[0] + 1; if (k === 'mem') a.lastMuse = e.subj; K.VOICE.muse = [un[2]]; K.think(a, 'muse', v);
};
K.togetherTick = function (W) {
  if (W.t % 4 === 0) K.trailTick(W); if (W.t % 100 === 0) K.bondTick(W);
  W.agents.forEach(function (a) { if (a.asleep || a.down || a.act && a.act.k === 'lact' || W.t < (a.museT || 0)) return; if (!a.museT) { a.museT = W.t + K.ri(200, 900); return; } a.museT = W.t + K.ri(420, 1100); K.muse(W, a); });
};
// the everyday ones do not need saying every time
K.DULL = { goal_eat: 1, goal_drink: 1, goal_sleep: 1, goal_relight: 1, ate_good: 1, ate_fav: 1, goal_fuel: 1, goal_warm: 1, ate_bad: 1, goal_eat_unknown: 1 };
var think0 = K.think;
K.think = function (a, key) {
  if (K.DULL[key] && K.W && K.dayOf(K.W.t) > 2) { var q = a.dullT = a.dullT || {}; if (K.W.t - (q[key] || -1e9) < K.DAY * 0.85) return; q[key] = K.W.t; }
  return think0.apply(this, arguments);
};

// ---- a nudge from the sky: "over there". They walk to that spot, then go back to their own lives.
K.guide = function (W, a, x, y) {
  if (a.down) return 'down'; if (a.act && a.act.k === 'sail') return 'sea';
  var best = null, bd = 1e9, land = K.landAt(W, Math.round(a.x), Math.round(a.y)); // a hold on water or a tree means the ground beside it
  for (var dy = -5; dy <= 5; dy++) for (var dx = -5; dx <= 5; dx++) { var X = x + dx, Y = y + dy, d = dx * dx + dy * dy; if (d < bd && K.inb(W, X, Y) && K.walkable(W, X, Y) && K.landAt(W, X, Y) === land) { bd = d; best = { x: X, y: Y }; } }
  if (!best) return 'far';
  var g = { x: best.x, y: best.y, t: W.t, n: 0 };
  if (K.dist(a.x, a.y, g.x, g.y) > 2 && !K.guideSteps(W, a, g)) return 'far';
  a.guide = g; if (a.asleep) return 'asleep';
  if (W.convo && (W.convo.a === a.idn || W.convo.b === a.idn)) W.convo = null;
  K.endAct(W, a); a.plan = []; a.goal = null; return 'ok';
};
K.guideSteps = function (W, a, g) {
  var go = { a: 'go', x: g.x, y: g.y }; if (K.findPath(W, a.x, a.y, g.x, g.y)) return [go];
  for (var f = 0.75; f > 0.2; f -= 0.25) { // a long way off: do it in stretches
    var mx = Math.round(a.x + (g.x - a.x) * f), my = Math.round(a.y + (g.y - a.y) * f);
    if (K.dist(a.x, a.y, mx, my) > 6 && K.inb(W, mx, my) && K.walkable(W, mx, my) && K.findPath(W, a.x, a.y, mx, my) && K.findPath(W, mx, my, g.x, g.y)) return [{ a: 'go', x: mx, y: my }, go];
  }
  return null;
};
var decide0 = K.decide;
K.decide = function (W, a) {
  var g = a.guide; if (!g) return decide0(W, a);
  if (K.dist(a.x, a.y, g.x, g.y) <= 2 || W.t - g.t > K.DAY || ++g.n > 8) { delete a.guide; return decide0(W, a); }
  var top = K.goals(W, a)[0]; if (top && top.u > 3.2 + (K.isUrgent(top.g) ? 0.6 : 1.1)) return decide0(W, a); // a real emergency comes first, then they carry on
  var st = K.guideSteps(W, a, g); if (!st) { delete a.guide; return decide0(W, a); }
  a.goal = { g: 'guided', u: 4, why: 'a feeling about that place', t0: W.t }; a.plan = st;
};

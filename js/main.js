'use strict';
// Kith — boot, the loop, touch, saving, and the voice from the sky.

var M = K.Main = { speed: 1, acc: 0, last: 0, hot: null, db: null, uid: null, lastSave: 0, dirty: false };
var LS_KEY = 'kith.save.v1';

// ---------- saving
M.saveLocal = function () {
  if (!K.W || !M.started) return; // the island behind the title screen is never saved over a real one
  var s = K.serialize(K.W);
  try {
    var old = localStorage.getItem(LS_KEY);
    if (old && old.indexOf('"seed":' + (K.W.seed || 0) + ',') < 0 && old.length > 2000) try { localStorage.setItem(LS_KEY + '.prev', old); } catch (e) { } // a different island: keep the old one as a backup
    localStorage.setItem(LS_KEY, s);
  } catch (e) { // the phone is out of room: the island being played matters more than the backup
    try { localStorage.removeItem(LS_KEY + '.prev'); localStorage.setItem(LS_KEY, s); } catch (e2) { if (!M.warned) { M.warned = 1; K.UI.toast('This phone is out of room, so the island can\'t be saved right now.', 'danger'); } }
  }
  return s;
};
M.packStr = async function (s) {
  if (typeof CompressionStream === 'undefined') return { z: 0, d: s };
  var cs = new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'));
  var buf = new Uint8Array(await new Response(cs).arrayBuffer());
  var bin = ''; for (var i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return { z: 1, d: btoa(bin) };
};
M.unpackStr = async function (o) {
  if (!o) return null;
  if (!o.z) return o.d;
  var bin = atob(o.d), u = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  var ds = new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(ds).text();
};
M.saving = false;
M.save = async function () {
  var s = M.saveLocal();
  M.lastSave = Date.now();
  if (!s || !M.db || !M.uid || M.saving) return;
  M.saving = true;
  try {
    var p = await M.packStr(s);
    await M.db.doc('data/users/' + M.uid + '/kith').set({ v: 1, savedAt: Date.now(), z: p.z, d: p.d, seed: K.W.seed || 0 });
  } catch (e) { console.warn('cloud save failed', e && e.message); }
  M.saving = false;
};
M.loadCloud = async function () {
  if (!M.db || !M.uid) return null;
  try {
    var snap = await Promise.race([M.db.doc('data/users/' + M.uid + '/kith').get(), new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, 10000); })]);
    if (!snap.exists) return null;
    var d = snap.data();
    var s = await M.unpackStr(d);
    return s ? { s: s, at: d.savedAt || 0 } : null;
  } catch (e) { return null; }
};
M.localSave = function () {
  try { var s = localStorage.getItem(LS_KEY); if (!s) return null; var at = 0; try { at = JSON.parse(s).savedAt || 0; } catch (e) { } return { s: s, at: at }; } catch (e) { return null; }
};

// ---------- start
M.start = function (W, away) {
  K.W = W;
  K.UI.mode = null; $('banner').hidden = true; R.seen = {};
  $('intro').hidden = true;
  R.cam.x = W.agents[0].x + 0.5; R.cam.y = W.agents[0].y; R.cam.z = Math.max(2.5, Math.min(4, window.innerWidth / 130));
  M.started = true;
  M.claim();
  R.follow = 0;
  R.chunks = {}; R.cache = {};
  W.agents.forEach(function (a) { a.tempName = a.idn === 1 ? 'Eve' : 'Adam'; if (a.look.fem == null) { a.look.fem = a.idn === 1; if (a.look.fem) a.look.style = 1; else if (a.look.style === 1) a.look.style = 0; } });
  K.UI.init(W);
  M.setSpeed(M.speed || 1);
  if (away) M.awayReport(away);
  M.lastDay = K.dayOf(W.t);
  if (K.Snd.on) K.Snd.init();
  K.Snd.set(K.Snd.on);
  K.Hints.show();
  M.ready();
};
// Only one window plays the island at a time, so two windows never save over each other.
M.tabId = Math.random().toString(36).slice(2);
M.claim = function () {
  try {
    if (!M.bc && typeof BroadcastChannel !== 'undefined') {
      M.bc = new BroadcastChannel('kith');
      M.bc.onmessage = function (e) {
        if (!e.data || e.data.k !== 'here' || e.data.id === M.tabId || !M.started) return;
        M.saveLocal(); M.started = false; M.setSpeed(0);
        var d = document.createElement('div'); d.id = 'elsewhere';
        d.innerHTML = '<div><b>Kith is open in another window.</b><br>It is paused here so the two don\'t mix up your island.<br><br><button class="btn">Play here instead</button></div>';
        d.onclick = function () { location.reload(); };
        document.body.appendChild(d);
      };
    }
    if (M.bc) M.bc.postMessage({ k: 'here', id: M.tabId });
  } catch (e) { }
};
M.newIsland = function () {
  M.saveLocal(); // so the island being left behind is backed up as it is right now
  var seed = (Math.random() * 1e9) | 0;
  var W = K.newGame(seed); W.seed = seed;
  K.UI.closeSheet && K.UI.open != null && K.UI.closeSheet();
  M.start(W, null);
  M.save();
};
M.resume = function (str) {
  var W = K.deserialize(str);
  K.W = W;
  // The island only lives while the game is open: no catching up on time spent away.
  M.start(W, null); K.Show.welcome(W);
};
// the island before this one, if there was one: swaps the two, so nothing is lost either way
M.prevSave = function () { try { return localStorage.getItem(LS_KEY + '.prev'); } catch (e) { return null; } };
M.swapBack = function () {
  var s = M.prevSave(); if (!s) return;
  var W; try { W = K.deserialize(s); } catch (e) { K.UI.toast('That island could not be opened.', 'danger'); return; }
  M.saveLocal(); M.start(W, null); M.save();
};
// one bad moment in the simulation must never freeze the screen: let go of what they were doing and carry on
M.stepSafe = function (W) {
  try { K.step(W); } catch (e) {
    M.trips = (M.trips || 0) + 1; if (M.trips < 4) console.warn('step', e && e.stack);
    W.agents.forEach(function (a) { a.act = null; a.goal = null; a.path = null; a.plan = []; });
  }
};
M.awayReport = function (a) {
  var hrs = a.secs / 3600;
  var span = hrs >= 1 ? Math.round(hrs) + ' hour' + (Math.round(hrs) === 1 ? '' : 's') : Math.round(a.secs / 60) + ' minutes';
  var big = a.logs.filter(function (e) { return e.kind !== 'note'; }).slice(-14);
  var gameDays = (a.ran / K.DAY);
  var h = '<p class="muted">You were gone ' + span + '. ' + (gameDays >= 0.1 ? 'About ' + (gameDays < 1 ? 'part of a day' : Math.round(gameDays * 10) / 10 + ' days') + ' passed for them.' : '') + '</p>';
  h += big.length ? big.map(function (e) { return '<div class="log ' + e.kind + '">' + K.esc(e.text) + '<small>Day ' + K.dayOf(e.t) + ', ' + K.fmtTime(e.t) + '</small></div>'; }).join('') : '<p>Nothing big happened. They carried on with their lives.</p>';
  K.UI.overlay('While you were away', h);
};

// ---------- loop
M.setSpeed = function (s) {
  M.speed = s; if (K.Show) K.Show.hushT = 0;
  document.querySelectorAll('#speed button').forEach(function (b) { b.classList.toggle('on', +b.dataset.s === s); });
};
// The night goes by quickly while nobody is watching closely: fast when both sleep, a little less so when one is only up
// for a drink or on the way to bed. Any touch, or anything worth seeing, brings back the chosen speed.
M.NIGHT = 30; M.touchT = 0; M.rush = 0; M.nights = true;
try { M.nights = localStorage.getItem('kith.nights') !== '0'; } catch (e) { }
['pointerdown', 'pointermove', 'wheel', 'keydown'].forEach(function (k) { window.addEventListener(k, function (e) { if (k !== 'pointermove' || e.buttons) M.touchT = performance.now(); }, { capture: true, passive: true }); });
M.WORTH = /^(l_|pray|rescue|reunite|comfort|heal|makeup|music|down)/; // things to see even at night
M.nightSpeed = function (W) { // 0 when time should be left alone
  if (!M.nights || !M.started || !(M.speed > 0) || K.UI.mode || !$('overlay').hidden || W.agents.some(function (a) { return a.down; })) return 0;
  if (performance.now() - M.touchT < (K.UI.open == null ? 2500 : 8000)) return 0; // an open panel gets longer, for reading
  var up = W.agents.filter(function (a) { return !a.asleep; }), h = K.hourOf(W.t); if (!up.length) return M.NIGHT;
  if (h < 20.5 && h >= 6 || up.some(function (a) { return a.act && a.act.k === 'sail' || a.goal && M.WORTH.test(a.goal.g); })) return 0;
  return up.length === 1 || up.every(function (a) { return a.goal && a.goal.g === 'sleep'; }) ? 10 : 0;
};
M.frame = function (ts) {
  requestAnimationFrame(M.frame);
  var W = K.W; if (!W) return;
  var dt = Math.min(0.25, (ts - (M.last || ts)) / 1000); M.last = ts;
  if (M.speed > 0 && !document.hidden) {
    var goal = M.nightSpeed(W), fast = goal > M.speed; M.rush = fast ? Math.min(goal, Math.max(M.rush, M.speed) + dt * 40) : 0;
    var hush = K.Show.hush() && !fast; M.acc += dt * 10 * (hush ? Math.min(1, M.speed) : fast ? M.rush : M.speed);
    var n = Math.floor(M.acc); M.acc -= n;
    var t0 = performance.now();
    for (var i = 0; i < n; i++) { M.stepSafe(W); if (!hush && !fast && K.Show.hush()) { M.acc = 0; break; } if (M.rush && M.nightSpeed(W) !== goal) { M.acc = 0; break; } if (performance.now() - t0 > 24) { M.acc = 0; break; } }
    if (n) M.dirty = true;
    if (fast) M.slept = 1; else if (M.slept && K.hourOf(W.t) >= 5 && K.hourOf(W.t) < 11) { M.slept = 0; K.Show.morning(W); }
  }
  M.viewT = (M.viewT || 0) + dt;
  if (M.viewT > 0.2) {
    M.viewT = 0;
    var V = { l: 0, t: $('top').getBoundingClientRect().bottom - 10, r: window.innerWidth, b: window.innerHeight };
    var sh = $('sheet');
    if (!sh.hidden) { var sr = sh.getBoundingClientRect(); if (sr.left > window.innerWidth * 0.4) V.r = sr.left; else V.b = sr.top; }
    else { var cr = $('cards').getBoundingClientRect(); V.b = cr.top + 10; }
    V.t += 40; // room for their speech above the head
    R.view = V;
  }
  var np = $('nightPill'), slowed = M.speed > 1 && K.Show.hush(), show = (M.rush > 0 || slowed) && M.speed > 0; if (np && show) { var nt = slowed && !M.rush ? '✨ A big moment. Time has slowed' : '💤 The night is passing'; if (np.textContent !== nt) np.textContent = nt; } if (np && np.hidden === show) np.hidden = !show;
  R.draw(W, $('map'));
  M.uiT = (M.uiT || 0) + dt;
  if (M.uiT > 0.35) {
    M.uiT = 0;
    $('day').textContent = 'Day ' + K.dayOf(W.t);
    var wx = W.weather.k === 'clear' ? '' : ' · ' + W.weather.k;
    var narrow = window.innerWidth < 520, wy = W.agents[R.follow || 0].y, tmp = Math.round(K.tempAt(W, wy)), sea = K.cap(K.SEASONS[K.seasonAt(W, wy)]);
    $('tinfo').textContent = narrow ? K.fmtTime(W.t).replace(' ', '') + ' · ' + tmp + '°' : sea + ' · ' + K.fmtTime(W.t) + wx + ' · ' + tmp + '°';
    $('day').textContent = narrow ? { Spring: '🌸', Summer: '☀️', Autumn: '🍂', Winter: '❄️' }[sea] + ' Day ' + K.dayOf(W.t) : 'Day ' + K.dayOf(W.t);
    K.Show.watch(W); K.UI.renderCards(); K.Show.glow(W);
    if (K.UI.open != null) K.UI.renderSheet();
  }
  if (Date.now() - M.lastSave > 20000 && M.dirty) { M.dirty = false; M.save(); }
  M.sndT = (M.sndT || 0) + dt;
  if (M.sndT > 0.25) { M.sndT = 0; try { K.Snd.ambient(W); } catch (e) { } }
  $('findBtn').hidden = R.follow != null;
  // a new morning: a little recap of yesterday
  var dnow = K.dayOf(W.t);
  if (M.lastDay && dnow !== M.lastDay) {
    var y0 = (M.lastDay - 1) * K.DAY, big = W.log.filter(function (e) { return e.t >= y0 && (e.kind === 'discovery' || e.kind === 'make' || e.kind === 'love' || e.kind === 'name' || e.kind === 'word'); });
    M.lastDay = dnow;
    if (M.speed <= 10) K.UI.toast('Day ' + dnow + ' begins.' + (big.length ? ' Yesterday: ' + big.length + ' big moment' + (big.length > 1 ? 's' : '') + '. Tap Kith, top left, for the story.' : ''), 'sky');
  }
};

// ---------- input: pan, pinch, wheel, tap
M.input = function () {
  var cv = $('map'), ptrs = {}, start = null, pinch = null, moved = false;
  cv.addEventListener('pointerdown', function (e) {
    cv.setPointerCapture(e.pointerId);
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptrs);
    if (ids.length === 1) {
      start = { x: e.clientX, y: e.clientY, cx: R.cam.x, cy: R.cam.y, t: Date.now() }; moved = false;
      clearInterval(M.holdT); M.held = false;
      var who = M.personAt(e.clientX, e.clientY);
      if (who) M.holdT = setTimeout(function () {
        if (moved) return; M.held = true; M.aim(who.idn); K.Sky.pat(K.W, who);
        M.holdT = setInterval(function () { if (!moved && M.held) K.Sky.pat(K.W, who); }, 550);
      }, 420);
      else if (!K.UI.mode) M.holdT = setTimeout(function () { // a touch does nothing; a ring starts to fill, and only a full ring sends them
        if (moved || !start) return; M.ring(start.x, start.y);
        M.holdT = setTimeout(function () { M.ring(); if (!moved && !K.UI.mode && start) { M.held = true; M.guide(start.x, start.y); } }, 900);
      }, 300);
    }
    else if (ids.length === 2) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: R.cam.z }; moved = true; clearTimeout(M.holdT); M.ring();
    }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!ptrs[e.pointerId]) return;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(ptrs);
    if (ids.length >= 2 && pinch) {
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      R.cam.z = K.clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, pinch.d), 1.2, 8);
    } else if (start) {
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) { moved = true; clearTimeout(M.holdT); clearInterval(M.holdT); M.ring(); }
      if (moved) {
        R.follow = null;
        R.cam.x = start.cx - dx / (R.TS * R.cam.z); R.cam.y = start.cy - dy / (R.TS * R.cam.z);
      }
    }
  });
  var up = function (e) {
    delete ptrs[e.pointerId];
    var ids = Object.keys(ptrs);
    if (ids.length < 2) pinch = null;
    clearTimeout(M.holdT); clearInterval(M.holdT); M.ring();
    if (!ids.length) {
      if (M.held) { M.held = false; start = null; return; }
      if (e.type !== 'pointercancel' && start && !moved && Date.now() - start.t < 600) M.tap(e.clientX, e.clientY);
      start = null;
    } else if (ids.length === 1) { var p = ptrs[ids[0]]; start = { x: p.x, y: p.y, cx: R.cam.x, cy: R.cam.y, t: 0 }; }
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', function (e) { e.preventDefault(); R.cam.z = K.clamp(R.cam.z * (e.deltaY < 0 ? 1.12 : 0.89), 1.2, 8); }, { passive: false });
  document.querySelectorAll('#speed button').forEach(function (b) { b.onclick = function () { M.setSpeed(+b.dataset.s); }; });
  $('bannerX').onclick = function () { K.UI.mode = null; $('banner').hidden = true; };
  $('skyBtn').onclick = function () { $('skyBtn').classList.remove('glow'); K.Sky.open(); };
  $('worldBtn').onclick = function () { K.Atlas.open(); };
  $('findBtn').onclick = function () {
    var W = K.W, best = 0, bd = 1e9;
    W.agents.forEach(function (a) { var d = Math.hypot(R.wx(a.x) - R.cam.x, a.y - R.cam.y); if (d < bd) { bd = d; best = a.idn; } });
    if (bd < 1.5) best = 1 - best;
    R.follow = best; M.aim(best);
  };
  $('sndBtn').onclick = function () { K.Snd.set(!K.Snd.on); };
  // drag the mind panel down to close it
  var g0 = null;
  $('grab').addEventListener('pointerdown', function (e) { g0 = e.clientY; $('grab').setPointerCapture(e.pointerId); });
  $('grab').addEventListener('pointermove', function (e) { if (g0 == null) return; var dy = Math.max(0, e.clientY - g0); $('sheet').style.transform = 'translateY(' + dy + 'px)'; });
  $('grab').addEventListener('pointerup', function (e) { if (g0 == null) return; var dy = e.clientY - g0; g0 = null; $('sheet').style.transform = ''; if (dy > 70) K.UI.closeSheet(); });
  $('grab').onclick = function () { };
  document.addEventListener('keydown', function (e) {
    if (!K.W || !M.started || /textarea|input/i.test(document.activeElement.tagName)) { if (e.key === 'Escape' && M.started) K.UI.closeOverlay(); return; }
    var onBtn = /button|^a$/i.test(document.activeElement.tagName);
    if (e.key === ' ' && !onBtn) { e.preventDefault(); M.setSpeed(M.speed ? 0 : 1); }
    var sp = { '1': 1, '2': 3, '3': 10, '4': 30 }[e.key]; if (sp) M.setSpeed(sp);
    if (e.key === 'Escape') { if (!$('overlay').hidden) K.UI.closeOverlay(); else if (K.UI.mode) $('bannerX').click(); else K.UI.closeSheet(); }
    if (e.key === 'Tab' && !onBtn && !e.shiftKey && $('overlay').hidden) { e.preventDefault(); var n = K.UI.open == null ? 0 : (K.UI.open + 1) % 2; K.UI.openSheet(n); R.follow = n; }
  });
};
M.personAt = function (sx, sy) {
  var W = K.W; if (!W) return null;
  var p = R.toWorld(sx, sy), best = null, bd = 1.1;
  W.agents.forEach(function (a) { var d = Math.hypot(a.x + 0.5 - p.x, a.y + 0.2 - p.y); if (d < bd) { bd = d; best = a; } });
  return best;
};
// whoever was tapped, opened or patted last is the one a hold on the ground will guide
M.target = 0; try { M.target = +localStorage.getItem('kith.target') === 1 ? 1 : 0; } catch (e) { }
M.aim = function (i) { M.target = i; try { localStorage.setItem('kith.target', i); } catch (e) { } };
M.ring = function (x, y) { var e = $('holdRing'); e.classList.remove('go'); if (x == null) return; e.style.left = x + 'px'; e.style.top = y + 'px'; void e.offsetWidth; e.classList.add('go'); };
M.guide = function (sx, sy) {
  var W = K.W, a = W.agents[M.target] || W.agents[0], p = R.toWorld(sx, sy), n = K.nameOf(W, a);
  (R.ripples = R.ripples || []).push({ x: sx, y: sy, rt: Date.now() }); K.Snd.cue('tap');
  var r = K.guide(W, a, Math.floor(p.x), Math.floor(p.y)); if (r === 'ok' || r === 'asleep') M.dirty = true;
  K.UI.toast({ ok: n + ' is heading over there.', asleep: n + ' is asleep, and will go there after waking.', down: n + ' is too weak to walk right now.', sea: n + ' is out at sea.', far: n + ' can\'t walk there from here.' }[r], 'sky');
};
M.tap = function (sx, sy) {
  var W = K.W, p = R.toWorld(sx, sy);
  var tx = Math.floor(p.x), ty = Math.floor(p.y);
  (R.ripples = R.ripples || []).push({ x: sx, y: sy, rt: Date.now() });
  K.Snd.cue('tap');
  if (K.UI.mode && K.UI.mode.k === 'bolt') {
    if (K.Sky.strike(W, tx, ty)) { K.UI.mode = null; $('banner').hidden = true; M.dirty = true; }
    return;
  }
  // double tap to zoom in
  var nowT = Date.now();
  if (M.lastTap && nowT - M.lastTap.t < 320 && Math.hypot(sx - M.lastTap.x, sy - M.lastTap.y) < 30) {
    M.lastTap = null; R.follow = null;
    var nz = R.cam.z < 5 ? Math.min(8, R.cam.z * 1.7) : 2.5;
    R.cam.x = p.x + (R.cam.x - p.x) * R.cam.z / nz; R.cam.y = p.y + (R.cam.y - p.y) * R.cam.z / nz; R.cam.z = nz;
    $('peek').hidden = true;
    return;
  }
  M.lastTap = { t: nowT, x: sx, y: sy };
  if (K.UI.mode && K.UI.mode.k === 'gift') {
    if (!K.inb(W, tx, ty) || K.isWater(W, tx, ty)) { K.UI.toast('It needs to land on solid ground.', 'sky'); return; }
    K.skyGift(W, K.UI.mode.id, tx, ty);
    K.UI.mode = null; $('banner').hidden = true;
    M.dirty = true;
    return;
  }
  // people first, generous hit area
  var best = M.personAt(sx, sy);
  if (best) { K.UI.openSheet(best.idn); R.follow = best.idn; return; }
  if (K.inb(W, tx, ty)) K.UI.peek(W, tx, ty, sx, sy);
};

// ---------- toasts from the story
K.onLog = function (e) {
  if (!M.catching) K.Show.log(e);
  if (!K.UI.toast || M.catching) return;
  var show = { discovery: 1, love: 1, sky: 1, name: 1, word: 1, danger: 1, make: 1, hope: 1, wonder: 1 };
  if (show[e.kind]) K.UI.toast(e.text, e.kind === 'make' ? 'discovery' : e.kind, e.who);
};
R.autoCam = true;
try { R.autoCam = localStorage.getItem('kith.autocam') !== '0'; } catch (e) { }
K.onBig = function (k, a) {
  M.dirty = true;
  if (k === 'name' || k === 'discovery' || k === 'voyage') setTimeout(M.save, 50);
  if (M.catching) return;
  K.Show.big(k);
  K.Snd.cue(k === 'offer' ? 'sky' : k);
  if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive && (k === 'discovery' || k === 'name' || k === 'love')) try { navigator.vibrate(25); } catch (e) { }
  // the camera drifts to where something just happened, unless you are looking around yourself
  if (R.autoCam && a && a.idn != null && R.follow != null && K.UI.open == null) R.follow = a.idn;
};

// ---------- the voice from the sky (Claude)
K.Talk = { ok: false, busy: false };
// Without Claude (the home-screen app), they still hear the sky: they read its tone and any
// word for something they know, and answer from their own state, words and memories.
K.Talk.local = function (W, a, text) {
  var t = ' ' + text.toLowerCase().replace(/[^a-z' ]/g, ' ') + ' ', has = function (re) { return re.test(t); };
  var she = a.look.fem ? 'she' : 'he', her = a.look.fem ? 'her' : 'his', nm = K.nameOf(W, a), o = K.findOther(W, a), on = K.nameOf(W, o);
  var loud = text.length > 3 && text === text.toUpperCase() && /[A-Z]/.test(text) || /!!/.test(text);
  var feel = 'wonder';
  if (has(/ (hate|stupid|bad|stop|no+) /) || loud) feel = 'fear';
  else if (has(/ (love|heart|hug|kiss|care|dear|sweet|beautiful|cute) /)) feel = 'love';
  else if (has(/ (afraid|scared|safe|okay|ok|alright|worry|calm|shh) /)) feel = 'joy';
  else if (has(/ (good|well|great|proud|amazing|clever|smart|yes|brave) /)) feel = 'pride';
  else if (has(/ (sorry|miss|sad|cry|alone|lonely) /)) feel = a.om.aff > 0.3 ? 'love' : 'sad';
  else if (has(/ (who|what|why|where|how) /) || /\?/.test(text)) feel = 'wonder';
  else if (has(/ (hi|hello|hey|morning|night) /)) feel = 'joy';
  // things they know that the sky named, and things the sky asked them to make
  var ideas = [], known = Object.keys(a.known.items);
  known.forEach(function (id) { var w = K.ITEMS[id].name.toLowerCase().split(' ').pop(); if (w.length > 2 && (' ' + t + ' ').match(new RegExp(' ' + w + 's? ')) && ideas.indexOf(id) < 0) ideas.push(id); });
  var tw = t.trim().split(/ +/).filter(function (w) { return w.length > 2; });
  var hit = function (w) { return tw.some(function (x) { return w === x || w === x + 's' || (x.length > 3 && w.length > x.length && w.slice(-x.length) === x && !/^un/.test(w)); }); };
  var made = 0;
  K.RECIPES.forEach(function (r) {
    if (made) return;
    var rn = (r.id + ' ' + (typeof r.out === 'string' && K.ITEMS[r.out] ? K.ITEMS[r.out].name : '')).toLowerCase().replace(/_/g, ' ');
    if (!rn.split(' ').some(function (w) { return w.length > 2 && !/^(raw|cooked|small|big)$/.test(w) && hit(w); })) return;
    made = 1;
    r.in.forEach(function (x) { var id = known.filter(function (k) { return K.matches(k, x.t); })[0]; if (id && ideas.indexOf(id) < 0) ideas.push(id); });
  });
  ideas = ideas.slice(0, 3);
  var talksOther = has(/ (each other|together|him|her|friend|love you both) /) || t.indexOf(' ' + on.toLowerCase() + ' ') >= 0;
  // what they say aloud, in their own words
  var concepts = ideas.slice(0, 2); if (talksOther) concepts.unshift(o.id);
  if (!concepts.length) concepts = Object.keys(a.lex).filter(function (c) { return K.lexTop(a, c) && K.lexTop(a, c)[1] > 0.4; }).sort(function () { return Math.random() - 0.5; }).slice(0, 2);
  var said = concepts.map(function (c) { var w = K.lexTop(a, c); return w ? w[0] : null; }).filter(Boolean).slice(0, 3);
  var sound = { fear: 'eh?!', love: 'mmh.', joy: 'ah!', pride: 'ha!', sad: 'oh...', wonder: 'oh?' }[feel];
  var words = said.length ? K.cap(said.join(' ')) + (feel === 'wonder' ? '?' : feel === 'fear' ? '!' : '.') : sound;
  // what they do
  var b = a.sky.b, first = b < 0.05;
  var open = first ? nm + ' freezes and looks up. Nothing up there has ever made a sound before.' :
    b > 0.6 ? nm + ' turns ' + her + ' face up at once, as if ' + she + ' was waiting for this.' :
    nm + ' stops what ' + she + ' is doing and searches the sky.';
  var tone = {
    fear: K.cap(she) + ' shrinks down, shoulders up, and edges toward ' + (o.down ? 'cover' : on) + '. The sky sounds angry.',
    love: 'Something about the sound makes ' + K.cap(nm) + ' go soft. ' + K.cap(she) + ' presses a hand to ' + her + ' chest and smiles up at nothing.',
    joy: K.cap(she) + ' lets out a long breath. Whatever the sky said, it felt like warm sun.',
    pride: K.cap(she) + ' stands a little taller and glances around, hoping ' + on + ' saw.',
    sad: K.cap(she) + ' goes quiet. The sky sounds the way ' + she + ' feels on long nights.',
    wonder: K.cap(she) + ' tilts ' + her + ' head. The sky is asking something, ' + she + ' is sure of it.'
  }[feel];
  var idea = ideas.length ? ' Then ' + her + ' eyes drop to ' + K.listText(ideas.map(K.iname)) + ', and ' + she + ' frowns in thought, as if the sky pointed at ' + (ideas.length > 1 ? 'them' : 'it') + '.' : '';
  var other = talksOther && !idea ? ' ' + K.cap(she) + ' looks over at ' + on + ' for a long moment.' : '';
  var need = !idea && !other && a.needs.food < 0.3 ? ' ' + K.cap(her) + ' stomach growls; ' + she + ' wonders if the sky could send food.' : !idea && !other && a.needs.warmth < 0.3 ? ' ' + K.cap(she) + ' rubs ' + her + ' arms. Maybe the sky could make it warmer.' : '';
  var mem = first ? 'The sky made a sound, and it was speaking to me.' : feel === 'love' ? 'The sky said something kind to me.' : feel === 'fear' ? 'The sky shouted at me.' : ideas.length ? 'The sky spoke when I was thinking of ' + K.iname(ideas[0]) + '.' : 'The sky spoke to me again.';
  return Promise.resolve(K.Talk.apply(W, a, { words: words, reply: open + ' ' + tone + idea + other + need, feeling: feel, idea: ideas, memory: mem }));
};
K.Talk.ask = async function (W, a, text) {
  if (!K.Talk.fn) return K.Talk.local(W, a, text);
  var o = K.findOther(W, a);
  var core = a.eps.filter(function (e) { return e.core; }).slice(-8).map(function (e) { return '- ' + e.txt; });
  var recent = a.eps.slice(-8).map(function (e) { return '- ' + e.txt; });
  var words = Object.keys(a.lex).map(function (c) { var t = K.lexTop(a, c); return t ? t[0] + ' = ' + K.glossOf(W, c) : null; }).filter(Boolean).slice(0, 60);
  var knows = Object.keys(a.known.items).slice(0, 60);
  var emos = K.EMOS.filter(function (e) { return a.em[e] > 0.12; });
  var prompt = [
    'You are voicing a small person in a life simulation called Kith. Two people live alone on a tiny island. They were born with no language; they made up their own words. They do not know English.',
    'A voice from the sky (the player) just spoke to this person in English. They cannot understand the words, but they can sense tone and feeling, and they react from their own state, memories and personality.',
    '',
    'PERSON: ' + K.nameOf(W, a) + '. Traits: ' + U.TRAIT(a.traits).join(', ') + '. Loves ' + a.hobby + '. Afraid of ' + a.fear + '.',
    'Belief in the sky: ' + (a.sky.b > 0.6 ? 'strong, they talk to it' : a.sky.b > 0.25 ? 'growing' : a.sky.b > 0.05 ? 'faint' : 'none; this is the first time') + '.',
    'Doing now: ' + a.doing + '. Feeling: ' + (emos.join(', ') || 'calm') + '. Needs (0-1): food ' + a.needs.food.toFixed(2) + ', water ' + a.needs.water.toFixed(2) + ', energy ' + a.needs.energy.toFixed(2) + ', warmth ' + a.needs.warmth.toFixed(2) + '.',
    'The other person: ' + K.nameOf(W, o) + ', they are ' + U.bond(a.om.aff) + '.',
    'What they dream of making: ' + (K.ambText(W, a) || 'nothing yet') + '.' + (K.petOf(W, a) ? ' They have a tame rabbit called ' + K.petOf(W, a).nm + '.' : '') + ((a.om.grudge || 0) > 0.1 ? ' They have just quarrelled and are still sore.' : ''),
    'Day ' + K.dayOf(W.t) + ', ' + K.SEASONS[K.seasonOf(W.t)] + ', ' + K.fmtTime(W.t) + ', ' + W.weather.k + '.',
    'Where: ' + K.landName(W, K.landAt(W, a.x, a.y)) + ' (' + (K.landAt(W, a.x, a.y) === W.homeLand ? 'the island where they woke' : 'far from the island where they woke') + ').',
    'Lasting memories:', core.join('\n') || '- none',
    'Recent:', recent.join('\n') || '- none',
    'Their words (made up, word = meaning):', words.join(', ') || 'none yet',
    'Things they know (item ids): ' + knows.join(', '),
    '',
    'THE SKY SAID: "' + text.replace(/"/g, "'").slice(0, 400) + '"',
    '',
    'Reply ONLY with JSON: {"words": "what they say aloud, 1-6 words using ONLY their own made-up words above (or a sound like \\"ah!\\" if they have none)", "reply": "2-3 short sentences in English, present tense, referring to them by name or as ' + (a.look.fem ? 'she/her' : 'he/him') + ', describing what they do and feel, and what they seem to think the sky means. Gentle, specific, grounded in their memories. Never let them understand English.", "feeling": one of joy|fear|wonder|love|sad|pride|lonely, "idea": [up to 3 item ids from the known list if the sky\'s words make them want to try combining those, else []], "memory": "one short first-person sentence they will remember, or empty"}'
  ].join('\n');
  K.Talk.busy = true;
  var r;
  try { r = await K.Talk.fn.json(prompt, { modelTier: 'default' }); }
  catch (e) {
    K.Talk.busy = false;
    if (e && e.code === 'not_granted') { K.Talk.fn = null; K.Talk.ok = false; }
    return K.Talk.local(W, a, text); // Claude can't answer right now: they still hear the sky, in their own way
  }
  K.Talk.busy = false;
  return K.Talk.apply(W, a, r || {});
};
K.Talk.apply = function (W, a, r) {
  var reply = String(r.reply || 'They look up, puzzled.').slice(0, 600);
  var said = String(r.words || '').slice(0, 60);
  var feel = K.EMOS.indexOf(r.feeling) >= 0 ? r.feeling : 'wonder';
  K.feel(a, feel, 0.35);
  a.sky.b = Math.min(1, a.sky.b + 0.08);
  if (said) a.say = { text: said, gloss: 'to the sky', t: W.t, to: -1, long: true };
  a.emote = { k: feel === 'love' ? 'heart' : feel === 'fear' ? '!' : 'spark', t: W.t };
  if (Array.isArray(r.idea)) {
    var ids = r.idea.filter(function (id) { return typeof id === 'string' && K.ITEMS[id] && a.known.items[id]; }).slice(0, 3);
    if (ids.length) a.ideas.push({ ids: ids, why: 'the sky\'s voice', str: 1.2, t: W.t });
  }
  var mem = String(r.memory || '').slice(0, 160);
  if (mem) K.remember(W, a, 'sky', mem, 0.5, 0.8, { core: a.sky.b > 0.4 ? 1 : 0, subj: 'the voice from the sky' });
  a.thoughts.push({ t: W.t, text: 'The sky spoke to me.', k: 'sky' });
  K.log(W, 'The sky spoke to ' + K.nameOf(W, a) + '.', 'sky', a.idn);
  M.dirty = true;
  return { reply: reply, words: said };
};

// ---------- platform bits, all optional
M.platform = async function () {
  if (!window.claude || !window.claude.use) return;
  try {
    var db = await window.claude.use('db'), user = await window.claude.use('user');
    if (db && user) { M.db = db; M.uid = await user.id(); }
  } catch (e) { }
  try {
    var s = await window.claude.use('sample');
    if (s) { K.Talk.fn = s; K.Talk.ok = true; if (K.UI.open != null) K.UI.renderSheet(); }
  } catch (e) { }
};
M.ready = function () { };

// ---------- boot
M.boot = async function () {
  try { R.subs = localStorage.getItem('kith.subs') !== '0'; } catch (e) { }
  M.input();
  // the intro picture: two little people
  var demo = K.newGame(7); K.W = null;
  var ic = $('introPic'), c = ic.getContext('2d'); c.imageSmoothingEnabled = false;
  c.setTransform(3, 0, 0, 3, 0, 0);
  demo.agents[1].dir = -1;
  R.drawPerson(c, demo.agents[0], 11, 17, 0); R.drawPerson(c, demo.agents[1], 19, 17, 0);
  window.addEventListener('pagehide', function () { M.saveLocal(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) M.save(); });

  var local = M.localSave();
  if (local) $('continueBtn').hidden = false;
  $('getAppBtn').onclick = function () { K.GetApp.go(); };
  $('getAppX').onclick = function () { try { localStorage.setItem('kith.getapp.snooze', Date.now() + 3 * 864e5); } catch (e) { } K.GetApp.hide(); };
  K.GetApp.boot();
  $('beginBtn').onclick = function () { K.Snd.init(); M.newIsland(); };
  $('continueBtn').onclick = function () {
    K.Snd.init();
    var best = M.localSave();
    if (M.cloud && (!best || M.cloud.at > best.at + 5000)) best = M.cloud;
    var tries = [best && best.s, M.cloud && M.cloud.s, M.prevSave()].filter(Boolean), ok = false;
    for (var i = 0; i < tries.length && !ok; i++) try { M.resume(tries[i]); ok = true; } catch (e) { console.warn('save', e && e.message); K.W = null; M.started = false; }
    if (!ok) { $('intro').hidden = false; $('continueBtn').textContent = 'That island could not be opened'; $('continueBtn').disabled = true; }
    else if (i > 1) K.UI.toast('Your newest save was damaged, so this is the last good one.', 'danger');
  };
  if (local) { $('beginBtn').textContent = 'New island'; $('beginBtn').classList.remove('main'); $('continueBtn').classList.add('main'); }
  requestAnimationFrame(M.frame);
  M.platform().then(async function () {
    M.cloud = await M.loadCloud();
    if (M.cloud && $('continueBtn').hidden) {
      $('continueBtn').hidden = false; $('continueBtn').classList.add('main');
      $('beginBtn').textContent = 'New island'; $('beginBtn').classList.remove('main');
    }
  });
};
M.boot();
// installable app with offline play when hosted on its own site (not inside Claude)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude|anthropic|claudeusercontent/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(function () { });

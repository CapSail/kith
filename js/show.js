'use strict';
// Kith — things worth looking at: progress you can see, buildings that rise, small life around them,
// a photo album that keeps itself, and time that slows when something big happens.
(function () {
var $ = function (id) { return document.getElementById(id); };
var S = K.Show = { bars: true, slow: true, tracks: [], hushT: 0, lastHush: -1e9 };
try { S.bars = localStorage.getItem('kith.bars') !== '0'; S.slow = localStorage.getItem('kith.slow') !== '0'; } catch (e) { }
S.toggle = function (k) { S[k] = !S[k]; try { localStorage.setItem('kith.' + k, S[k] ? '1' : '0'); } catch (e) { } };

// ---- how far along they are with what their hands are doing
S.KINDS = { craft: 1, 'try': 1, gather: 1, fish: 1, repair: 1, till: 1, plant: 1, relight: 1, sail: 1, lact: 1 };
S.LK = { raise: 1, snowman: 1, sandcastle: 1, read: 1 };
S.max = [null, null];
S.progress = function (a) {
  var act = a.act; if (!act || a.asleep || a.down || !S.KINDS[act.k] || act.k === 'lact' && !S.LK[act.lk] || act.passenger) return null;
  if (act.k === 'sail') return act.dur ? { f: K.clamp(act.t / act.dur, 0, 1), t: act.dur } : null;
  var m = S.max[a.idn]; if (!m || m.act !== act) m = S.max[a.idn] = { act: act, n: Math.max(1, act.total || act.t) };
  var r = act.k === 'craft' && K.RID[act.rid], out = r && !r.out.s && typeof r.out === 'string' ? r.out : act.k === 'gather' ? act.st.i : null;
  return { f: K.clamp(1 - act.t / m.n, 0, 1), t: m.n, id: out && K.ITEMS[out] ? out : null, build: r && r.out && r.out.s || null };
};
// what is going up right here, for the picture
S.rising = function (a) {
  var act = a.act, r = act && act.k === 'craft' && K.RID[act.rid]; if (!r || !r.out || !r.out.s) return null;
  var p = S.progress(a); if (!p) return null; var at = act.site || [Math.round(a.x), Math.round(a.y)];
  return { x: at[0], y: at[1], f: p.f, sp: R.structSprite({ type: r.out.s, id: 0, x: at[0], y: at[1], fuel: 0 }) };
};
S.drawRising = function (c, d) {
  var b = d.b, sp = b.sp, TS = R.TS, x = d.x * TS + (TS - sp.width) / 2, y = (b.y + 1) * TS - sp.height, h = Math.max(1, Math.round(sp.height * (0.08 + b.f * 0.92)));
  c.globalAlpha = 0.22; c.drawImage(sp, x, y); c.globalAlpha = 1;
  c.drawImage(sp, 0, sp.height - h, sp.width, h, x, y + sp.height - h, sp.width, h);
};
S.bar = function (c, x, y, w, f, col) {
  x = Math.round(x - w / 2); y = Math.round(y);
  c.fillStyle = 'rgba(8,26,32,.85)'; c.fillRect(x - 2, y - 2, w + 4, 8);
  c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, y, w, 4);
  c.fillStyle = col; c.fillRect(x, y, Math.max(1, Math.round(w * f)), 4);
};
S.hasBar = function (a, z) { var p = S.bars && z >= 1.3 && S.progress(a); return !!p && p.t >= 24; };
S.drawBars = function (W, c, dpr, z) {
  if (!S.bars || z < 1.3) return;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = false;
  W.structs.forEach(function (s) {
    if (s.type !== 'work' || s.done) return; var p = R.toScreen(s.x + 0.5, s.y + 1); if (p.x < -60 || p.x > R.vw + 60 || p.y < 0 || p.y > R.vh) return;
    var f = K.workFrac(s); S.bar(c, p.x, p.y + 6, 64, f, '#8fd3ff');
    c.font = '600 11px "Pixelify Sans", monospace'; c.textAlign = 'center'; c.textBaseline = 'top'; var tx = K.cap(K.WORKS[s.w].name) + ' ' + Math.round(f * 100) + '%';
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillText(tx, p.x + 1, p.y + 15); c.fillStyle = '#cfeeff'; c.fillText(tx, p.x, p.y + 14); c.textAlign = 'left';
  });
  var last = null;
  W.agents.forEach(function (a) {
    if (!S.hasBar(a, z)) return; var p = S.progress(a);
    var q = R.toScreen(a.x + 0.5, a.y), y = q.y - 7 * z + 2; if (q.x < -40 || q.x > R.vw + 40) return;
    if (last && Math.abs(last.x - q.x) < 56 && Math.abs(last.y - y) < 14) y = last.y - 16; last = { x: q.x, y: y };
    var w = p.build ? 52 : 34; S.bar(c, q.x + (p.id ? 7 : 0), y, w, p.f, p.build ? '#ffd25c' : '#9be28a');
    if (p.id) c.drawImage(R.icon(p.id, 16), Math.round(q.x - w / 2 - 11), Math.round(y - 6), 15, 15);
  });
  c.setTransform(1, 0, 0, 1, 0, 0);
};

// ---- small life: tracks, chips, splashes, smoke, butterflies
S.N8 = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
S.pathSprite = function (m, lv, v) {
  return R.sprite('path' + m + '_' + lv + '_' + v, function (c) {
    var ends = S.N8.filter(function (d, i) { return m >> i & 1 && !(i > 3 && (m >> (i === 4 ? 0 : i === 5 ? 1 : i === 6 ? 2 : 3) & 1 || m >> (i === 4 ? 1 : i === 5 ? 2 : i === 6 ? 3 : 0) & 1)); }), wd = 2 + lv * 0.9; // corners only where there is no way round
    for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) {
      var px = x - 7.5, py = y - 7.5, d = Math.hypot(px, py), nz = K.hash2(x + v * 31, y + v * 17);
      ends.forEach(function (e) { var ex = e[0] * 8, ey = e[1] * 8, l = ex * ex + ey * ey, q = K.clamp((px * ex + py * ey) / l, 0, 1); d = Math.min(d, Math.hypot(px - ex * q, py - ey * q)); });
      if (d > wd + nz * 1.3 - 0.4) continue; c.fillStyle = d > wd - 0.6 ? '#96824e' : nz > 0.86 ? '#d0b27e' : nz < 0.12 ? '#8f7146' : '#b3925c'; c.fillRect(x, y, 1, 1);
    }
  }, 16, 16);
};
S.under = function (W, c, tms, view) { // on the ground, beneath everything
  var TS = R.TS, now = Date.now();
  W.agents.forEach(function (a) {
    if (a.asleep || a.down || a.act && (a.act.k === 'sail' || a.act.lk === 'swim')) return;
    var m = S['_t' + a.idn];
    if (m && Math.abs(m.x - a.x) + Math.abs(m.y - a.y) < 0.42) return;
    var side = m ? -m.s : 1, dx = m ? a.x - m.x : 0, dy = m ? a.y - m.y : 0; S['_t' + a.idn] = { x: a.x, y: a.y, s: side };
    if (!m || Math.abs(dx) + Math.abs(dy) > 3) return;
    var t = K.ter(W, Math.round(a.x), Math.round(a.y)), snow = t === K.T.SNOW || t !== K.T.SAND && K.seasonAt(W, a.y) === 3; if (!snow && t !== K.T.SAND && t !== K.T.DUNE) return;
    var up = Math.abs(dy) > Math.abs(dx); S.tracks.push({ x: a.x + (up ? side * 0.1 : 0), y: a.y + (up ? 0 : side * 0.06), up: up, snow: snow, rt: now }); if (S.tracks.length > 90) S.tracks.shift();
  });
  // where someone has been pointed to
  W.agents.forEach(function (a) { var g = a.guide; if (!g) return; var q = (tms / 1400) % 1; c.strokeStyle = '#ffe9a8'; c.lineWidth = 1; [q, 0.35].forEach(function (r, i) { c.globalAlpha = i ? 0.75 : 1 - q; c.beginPath(); c.ellipse(R.wx(g.x) * TS + 8, g.y * TS + 10, 3 + r * 7, 2 + r * 4, 0, 0, 6.3); c.stroke(); }); c.globalAlpha = 1; });
  // paths worn by going the same way every day
  var T = W.worn; if (T && R.cam.z > 0.9) for (var k0 in T) {
    var n0 = T[k0]; if (n0 < 7) continue; var tx = R.wx(k0 % W.w), ty = (k0 / W.w) | 0; if (tx < view.x0 || tx > view.x1 || ty < view.y0 || ty > view.y1) continue;
    var m0 = 0; S.N8.forEach(function (d, i) { if (T[((+k0 % W.w + d[0] + W.w) % W.w) + (ty + d[1]) * W.w] >= 7) m0 |= 1 << i; });
    c.globalAlpha = K.seasonAt(W, ty) === 3 ? 0.4 : Math.min(0.8, 0.12 + n0 / 40); c.drawImage(S.pathSprite(m0, n0 > 32 ? 2 : n0 > 17 ? 1 : 0, (+k0 * 7) % 3), Math.round(tx) * TS, ty * TS);
  }
  c.globalAlpha = 1;
  S.tracks = S.tracks.filter(function (k) { return now - k.rt < 26000; });
  S.tracks.forEach(function (k) { var al = Math.min(1, (26000 - (now - k.rt)) / 9000) * 0.3; c.fillStyle = k.snow ? 'rgba(70,100,140,' + al + ')' : 'rgba(110,80,40,' + al + ')'; c.fillRect(Math.round(R.wx(k.x) * TS + 7), Math.round(k.y * TS + 14), k.up ? 1 : 2, k.up ? 2 : 1); });
};
S.CHIP = function (k) { return /^tree|stump|driftwood|bamboo|vines/.test(k) ? '#d9a866' : /rock|stone|flint|copper|crystal|obsidian|ruin/.test(k) ? '#c3cad4' : /clay|^t_/.test(k) ? '#a9714b' : '#8fc25a'; };
S.over = function (W, c, tms, view) {
  var TS = R.TS;
  W.agents.forEach(function (a) {
    var act = a.act; if (!act || a.asleep || a.down) return; var ax = R.wx(a.x) * TS + 8, ay = a.y * TS + 15, i, q;
    var spec = act.k === 'gather' ? act.src && act.src.tool : act.k === 'till' ? 'dig' : act.k === 'fish' ? 'fish' : null, tool = spec && K.hasTool(a, spec);
    if (tool) { var dr = a.dir < 0 ? -1 : 1; c.save(); c.translate(ax + 5 * dr, ay - 7); c.scale(dr, 1); c.rotate(act.k === 'fish' ? 0.35 : -0.5 + Math.sin(tms / 110) * 0.6); c.drawImage(R.icon(tool.id, 16), -2, -8, 10, 10); c.restore(); }
    if (act.k === 'gather' || act.k === 'till' || act.k === 'repair' || act.k === 'craft' && S.rising(a) || act.k === 'lact' && act.lk === 'raise') {
      var gx = act.k === 'gather' && act.st.x != null ? R.wx(act.st.x) * TS + 8 : ax + 5 * (a.dir || 1), gy = act.k === 'gather' && act.st.y != null ? act.st.y * TS + 9 : ay - 4;
      c.fillStyle = act.k === 'gather' ? S.CHIP(act.st.k || '') : act.k === 'till' ? '#8a6238' : '#e0c08a';
      for (i = 0; i < 4; i++) { q = (tms / 690 + i * 0.25) % 1; c.globalAlpha = 1 - q; c.fillRect(Math.round(gx + (K.hash2(i, 3) - 0.5) * 22 * q), Math.round(gy - Math.sin(q * 3.14) * 7 + q * 4), 1, 1); } c.globalAlpha = 1;
    } else if (act.k === 'fish') {
      var wx = null; for (var r = 1; r < 4 && !wx; r++) [[a.dir || 1, 0], [-(a.dir || 1), 0], [0, 1], [0, -1]].some(function (o) { var x = Math.round(a.x) + o[0] * r, y = Math.round(a.y) + o[1] * r; if (K.inb(W, x, y) && K.isWater(W, x, y)) { wx = { x: R.wx(x) * TS + 8, y: y * TS + 8 }; return true; } });
      if (wx) { q = (tms / 1500) % 1; c.strokeStyle = 'rgba(255,255,255,' + 0.55 * (1 - q) + ')'; c.lineWidth = 0.6; c.beginPath(); c.ellipse(wx.x, wx.y, 1 + q * 5, 0.5 + q * 2.2, 0, 0, 7); c.stroke(); R.p(c, Math.round(wx.x), Math.round(wx.y - 1 + Math.sin(tms / 300)), 1, 1, '#e04a4a'); }
    }
  });
  // smoke off every fire, leaning with the wind
  W.structs.forEach(function (s) {
    var tower = s.type === 'work' && s.lit; if (!tower && !((s.type === 'fire' || s.type === 'kiln') && s.fuel > 0)) return; var x = R.wx(s.x); if (x < view.x0 || x > view.x1 || s.y < view.y0 || s.y > view.y1 + 3) return;
    for (var i = 0; i < 5; i++) { var q = (tms / 3400 + i / 5 + K.hash2(s.id, 4)) % 1, sz = 1 + Math.round(q * 3); c.fillStyle = 'rgba(210,212,216,' + 0.3 * (1 - q) + ')'; c.fillRect(Math.round(x * TS + 7 + Math.sin(q * 5 + i) * 2 + q * (W.weather.k === 'storm' ? 22 : 7)), Math.round(s.y * TS + (tower ? -34 : 1) - q * 26), sz, sz); }
  });
  // the lights of a feast, and petals for a promise
  W.agents.forEach(function (a) {
    var lk = a.act && a.act.lk, fst = W.feastD === K.dayOf(W.t) && lk === 'dance'; if (a.idn && W.agents[0].act && W.agents[0].act.lk === lk) return; if (lk !== 'feast' && lk !== 'vow' && !fst) return;
    var bx = R.wx(a.x) * TS + 8, by = a.y * TS + 8, i, q; if (lk === 'vow') { for (i = 0; i < 16; i++) { q = (tms / 4200 + K.hash2(i, 51)) % 1; c.globalAlpha = Math.sin(q * 3.14); c.fillStyle = i % 3 ? '#ffc2d4' : '#fff4f0'; c.fillRect(Math.round(bx + (K.hash2(i, 52) - 0.5) * 62 + Math.sin(tms / 600 + i) * 4), Math.round(by - 34 + q * 50), 2, 1); } c.globalAlpha = 1; return; }
    for (i = 0; i < 14; i++) { var an = i / 14 * 6.283, lx = bx + Math.cos(an) * 34, ly = by + Math.sin(an) * 17 - 6; c.fillStyle = ['#ffd25c', '#ff8f6a', '#8fe0c0', '#ffb0cc'][i % 4]; c.globalAlpha = 0.65 + Math.sin(tms / 260 + i * 1.7) * 0.35; c.fillRect(Math.round(lx), Math.round(ly + Math.sin(tms / 500 + i) * 1.5), 2, 2); }
    for (i = 0; i < 9; i++) { q = (tms / 2100 + K.hash2(i, 61)) % 1; c.globalAlpha = 1 - q; c.fillStyle = '#ffb45c'; c.fillRect(Math.round(bx + (K.hash2(i, 62) - 0.5) * 36), Math.round(by - q * 40), 1, 1); } c.globalAlpha = 1;
  });
  // butterflies keep to the flowers on fine days
  if (K.sunOf(W.t) > 0.5 && W.weather.k === 'clear' && K.seasonAt(W, R.cam.y) < 2 && R.cam.z > 1.6) {
    var n = 0; for (var y = Math.max(0, view.y0); y <= view.y1 && n < 7; y++) for (var x2 = view.x0; x2 <= view.x1 && n < 7; x2++) {
      var ob = W.obj[y * W.w + ((x2 % W.w) + W.w) % W.w]; if (!ob || ob.k !== 'flowers') continue; var h = K.hash2(((x2 % W.w) + W.w) % W.w, y + 40); if (h > 0.3) continue; n++;
      var bx = x2 * TS + 8 + Math.sin(tms / 900 + h * 40) * 11 + Math.sin(tms / 370 + h * 9) * 3, by = y * TS + 2 + Math.cos(tms / 700 + h * 70) * 7, op = Math.sin(tms / 70 + h * 50) > 0 ? 2 : 1;
      c.fillStyle = ['#ffb84d', '#f4f4ff', '#8fb8ff'][Math.floor(h * 10) % 3]; c.fillRect(Math.round(bx) - op, Math.round(by), op, 2); c.fillRect(Math.round(bx) + 1, Math.round(by), op, 2); c.fillStyle = '#2a2a30'; c.fillRect(Math.round(bx), Math.round(by), 1, 2);
    }
  }
};
// a lit window where somebody is sleeping
S.windows = function (W, lights) { W.structs.forEach(function (s) { if ((s.type === 'hut' || s.type === 'shelter') && W.agents.some(function (a) { return a.asleep && K.dist(a.x, a.y, s.x, s.y) < 1.6; })) lights.push([s.x + 0.5, s.y + 0.5, 1.7]); }); W.agents.forEach(function (a) { if (a.act && (a.act.lk === 'feast' || a.act.lk === 'vow')) lights.push([a.x + 0.5, a.y + 0.4, 3.4]); }); };

// ---- what they just did, are doing, and will do next
S.PAST = { gathering: 'gathered', picking: 'picked', making: 'made', building: 'built', knapping: 'knapped', cooking: 'cooked something', feeding: 'fed', firing: 'fired', smelting: 'smelted', drying: 'dried', salting: 'salted', shaping: 'shaped', planting: 'planted', 'experimenting:': 'tried', eating: 'ate', drinking: 'drank', filling: 'filled', sleeping: 'slept', warming: 'warmed', resting: 'rested', giving: 'gave', watching: 'watched', lying: 'lay', looking: 'looked', mending: 'mended', lighting: 'lit', putting: 'put', taking: 'took', turning: 'turned', fishing: 'went fishing', hunting: 'went hunting', catching: 'went after', playing: 'played', leaving: 'left', checking: 'checked', showing: 'showed', raising: 'raised', tracing: 'traced', rolling: 'rolled', swimming: 'swam', skipping: 'skipped', dancing: 'danced', holding: 'held', feasting: 'feasted', cuddling: 'cuddled', saying: 'said', talking: 'talked', paddling: 'paddled' };
S.past = function (d) {
  if (d === 'inventing dishes') return 'Invented a dish'; var w = d.split(' '), p = S.PAST[w[0]]; if (!p) return null; w[0] = p; return K.cap(w.join(' '));
};
S.did = function (W, a, doing) {
  var x = doing && S.past(doing); if (!x) return; var l = a.did && a.did[0]; if (l && l.x === x) { l.t = W.t; return; }
  a.did = [{ x: x, t: W.t }].concat(a.did || []).slice(0, 3);
};
var fin = K.finishAct, wake = K.wake, fail = K.planFail, failed = 0;
K.planFail = function () { failed = 1; return fail.apply(this, arguments); };
K.finishAct = function (W, a, act) { // only what really worked counts as done
  var d = a.doing; failed = 0; var r = fin.apply(this, arguments);
  if (!failed && act.k !== 'wait' && act.k !== 'look') S.did(W, a, act.k === 'craft' ? K.recipeName(act.rid) : d);
  return r;
};
K.wake = function (W, a) { var was = a.asleep && W.t - (a.sleepStart || W.t) > 200; var r = wake.apply(this, arguments); if (was && !a.asleep) S.did(W, a, 'sleeping'); return r; };
S.watch = function (W) { W.agents.forEach(function (a) { var o = S['_d' + a.idn]; if (o && o !== a.doing && /^talking/.test(o)) S.did(W, a, o); S['_d' + a.idn] = a.doing; }); };
S.story = function (W, a) {
  var l = a.did && a.did[0], P = a.plan || [], out = { did: l ? l.x + ', ' + K.agoText(W.t - l.t) : 'Nothing yet', now: '', next: '' }, tx = function (s) { return s.a === 'craft' && s.rid ? K.recipeName(s.rid) : K.doingText(W, a, s); };
  if (a.asleep) { out.now = 'Sleeping'; out.next = K.isNight(W.t) ? 'Wake up in the morning' : 'Wake up when rested'; return out; }
  if (a.down) { out.now = 'Lying still, too weak to move'; out.next = 'Needs time, or help'; return out; }
  // walking somewhere is part of what they are going there to do, so the line reads the same on arrival
  var i = 0, going = a.act && a.act.k === 'move' && a.step && a.step.a === 'go', cur = a.doing; if (going) { while (P[i] && P[i].a === 'go') i++; if (P[i]) { cur = tx(P[i]); i++; } else going = 0; }
  out.now = K.cap(cur || 'thinking') + (going ? ' (on the way)' : '');
  for (; i < P.length; i++) { if (P[i].a === 'go') continue; var t = tx(P[i]); if (t !== cur) { out.next = K.cap(t); break; } }
  if (!out.next) { var g = a.goal && a.goal.g, d = (a.delib || []).filter(function (q) { return q.g !== g && K.UI.GOALS[q.g]; })[0]; out.next = d ? 'Probably: ' + K.UI.GOALS[d.g].toLowerCase() : 'Decide what to do'; }
  return out;
};

// ---- time slows for the big moments
S.big = function (k) {
  var M = K.Main, now = performance.now();
  if (!S.slow || M.speed <= 1 || now - S.lastHush < 45000 || !/^(build|name|gift|offer|voyage|words)$/.test(k) || !$('overlay').hidden) return;
  S.lastHush = now; S.hushT = now + 5000;
};
S.hush = function () { return performance.now() < S.hushT; };
S.morning = function (W) { // what yesterday was, in one line
  var l = (W.miles || []).filter(function (e) { return W.t - e.t < K.DAY && !/^Day /.test(e.text); }), e = l[l.length - 1];
  if (e) K.UI.toast('Good morning. Yesterday: ' + e.text, 'hope', e.who);
};
S.welcome = function (W) {
  var a = W.agents.filter(function (q) { return q.amb; })[0]; if (W.t < K.DAY || !a) return;
  setTimeout(function () { if (K.W === W && $('overlay').hidden) K.UI.toast('Welcome back. ' + K.nameOf(W, a) + ' is dreaming of ' + K.ambText(W, a) + '.', 'hope', a.idn); }, 1200);
};

// ---- when the sky could help
S.hint = function (W) {
  var P = {}; K.Sky.POWERS.forEach(function (p) { P[p.id] = K.Sky.ready(W, p); });
  var A = W.agents, day = K.sunOf(W.t) > 0.4, aw = K.Sky.awake(W), near = aw.length === 2 && K.dist(A[0].x, A[0].y, A[1].x, A[1].y) < 8, f = function (fn) { return A.filter(fn)[0]; }, n = function (a) { return K.nameOf(W, a); }, a;
  if (P.warm && (a = f(function (q) { return q.needs.warmth < 0.3; }))) return { id: 'warm', now: 1, text: n(a) + ' is very cold. A warm wind would help.' };
  if (W.gifts > 0 && (a = f(function (q) { return q.needs.food < 0.22; }))) return { id: 'gift', now: 1, text: n(a) + ' is very hungry. You could drop some food.' };
  if (P.rainbow && day && near && A.some(function (q) { return q.om.aff < 0; })) return { id: 'rainbow', text: 'Things are cold between them. A rainbow could bring them together.' };
  if (P.sun && (W.weather.k === 'rain' || W.weather.k === 'storm') && aw.some(function (q) { return q.wet > 0.5; })) return { id: 'sun', text: 'They are soaked through. Sunshine would dry them out.' };
  if (P.star && K.sunOf(W.t) < 0.25 && near) return { id: 'star', text: 'They are both awake, side by side, in the dark. A good time for a falling star.' };
  if (aw.length && (a = f(function (q) { return !q.asleep && q.amb && q.amb.rid && !q.recipes[q.amb.rid]; }))) return { id: 'whisper', text: n(a) + ' is dreaming of ' + K.ambText(W, a) + '. A whisper might start the right idea.' };
  if (P.rainbow && day && near) return { id: 'rainbow', text: 'They are close together. A rainbow would be a lovely thing to share.' };
  return null;
};
S.glow = function (W) {
  var b = $('skyBtn'), h = S.hint(W), on = !!(h && h.now) && performance.now() - (S.sawSky || -1e9) > 60000;
  if (on !== !!S._gl) { S._gl = on; b.classList.toggle('glow', on); }
};

// ---- the album: a small picture of every big moment, kept on this device
S.MAXPIC = 80; S.mem = []; S.lastPic = -1e9;
S.db = function () {
  return S._db || (S._db = new Promise(function (ok, no) {
    var q = indexedDB.open('kith-album', 1); q.onupgradeneeded = function () { q.result.createObjectStore('pics', { keyPath: 'id', autoIncrement: true }).createIndex('seed', 'seed'); };
    q.onsuccess = function () { ok(q.result); }; q.onerror = q.onblocked = function () { no(q.error); };
  }));
};
S.all = function (seed) {
  return S.db().then(function (db) { return new Promise(function (ok, no) { var q = db.transaction('pics').objectStore('pics').index('seed').getAll(seed); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { no(q.error); }; }); })
    .catch(function () { return S.mem.filter(function (p) { return p.seed === seed; }); });
};
S.put = function (p) {
  return S.db().then(function (db) { return new Promise(function (ok, no) {
    var tx = db.transaction('pics', 'readwrite'), st = tx.objectStore('pics'); st.add(p);
    var q = st.index('seed').getAllKeys(p.seed); q.onsuccess = function () { q.result.slice(8, Math.max(8, 8 + q.result.length - S.MAXPIC)).forEach(function (k) { st.delete(k); }); }; // the first few are always kept
    tx.oncomplete = ok; tx.onerror = tx.onabort = function () { no(tx.error); };
  }); }).catch(function () { S.mem.push(p); if (S.mem.length > 30) S.mem.shift(); });
};
S.shoot = function (W, x, y) { // draws the moment on its own little canvas, wherever the view happens to be
  var cv = document.createElement('canvas'), k = ['cam', 'follow', 'vw', 'vh', 'dpr', 'view', 'night', 'sel'], keep = {}; k.forEach(function (n) { keep[n] = R[n]; });
  Object.defineProperty(cv, 'clientWidth', { value: 300 }); Object.defineProperty(cv, 'clientHeight', { value: 210 });
  try { R.cam = { x: x + 0.5, y: y, z: 2.2 }; R.follow = null; R.night = null; R.sel = null; R.photo = 1; R.draw(W, cv); } finally { R.photo = 0; k.forEach(function (n) { R[n] = keep[n]; }); }
  return cv.toDataURL('image/jpeg', 0.82);
};
S.SNAP = { love: 1, name: 1, make: 1, hope: 1, wonder: 1, discovery: 1, art: 1 };
S.log = function (e) {
  if (!S.SNAP[e.kind] || /started dreaming/.test(e.text) || !K.Main.started || S.due) return; var minor = e.kind === 'discovery' || e.kind === 'art', now = performance.now();
  if (now - S.lastPic < (minor ? 20000 : 4000)) return;
  var W = K.W; S.due = setTimeout(function () {
    S.due = 0; if (K.W !== W || document.hidden) return; S.lastPic = performance.now(); var a = W.agents[e.who >= 0 ? e.who : R.follow || 0];
    try { S.put({ seed: W.seed || 0, t: e.t, text: e.text, img: S.shoot(W, a.x, a.y) }); } catch (x) { console.warn('album', x && x.message); }
  }, 350);
};
K.UI.m_album = function () {
  var W = K.W, seed = W.seed || 0;
  K.UI.overlay('Photo album', '<div id="albumBody"><p class="muted">Opening the album…</p></div>');
  S.all(seed).then(function (l) {
    var el = $('albumBody'); if (!el || K.W !== W) return; l.sort(function (p, q) { return q.t - p.t; });
    el.innerHTML = '<p class="muted">' + (l.length ? 'A picture is kept each time something big happens. Tap one to see it larger.' : 'Nothing here yet. A picture is kept by itself each time something big happens.') + '</p><div class="album">' +
      l.map(function (p, i) { return '<button data-i="' + i + '"><img alt="" src="' + K.esc(p.img) + '"><b>Day ' + K.dayOf(p.t) + '</b><small>' + K.esc(p.text) + '</small></button>'; }).join('') + '</div>';
    el.querySelectorAll('button').forEach(function (b) { b.onclick = function () {
      var p = l[+b.dataset.i];
      K.UI.overlay('Day ' + K.dayOf(p.t), '<img alt="" src="' + K.esc(p.img) + '" style="width:100%;border-radius:12px;image-rendering:pixelated"><p>' + K.esc(p.text) + '</p><p style="display:flex;gap:8px"><button class="btn" id="albBack">Back to the album</button><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" download="kith-day' + K.dayOf(p.t) + '.jpg" href="' + K.esc(p.img) + '">Save</a></p>');
      $('albBack').onclick = K.UI.m_album;
    }; });
  });
};
})();

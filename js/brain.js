'use strict';
// Kith — the Brain tab: a living nebula of one mind, drawn from what is really in it.
// Gold:   the hands. Things they know and can make; lines are recipes and learned gut feelings
//         (the hunch weights that rise or fall with every experiment).
// Green:  words. Their invented language, tied to what each word means. Bright = shared.
// Violet: memories. Big = memories that will stay.
// Warm:   the body. Needs swell as they get urgent.
// Pink:   feelings.
// White:  what they are doing right now. Sparks run along whatever is active.

// Nothing here is on a loop. Each light is one lasting thing that drifts, grows, dims and fades as the mind
// changes, and a spark that reaches a light sets it glowing and wanders on along another real link.

var B = K.Brain = { a: null, cv: null, nodes: [], edges: [], live: {}, le: {}, built: 0, sel: null, raf: 0, sparks: [], turn: 0, turnV: 0, puff: {}, dot: {} };
B.COL = { self: '#ffffff', hand: '#ffd25c', tag: '#ffb347', word: '#9ccf6a', mem: '#b39ae8', need: '#ff7a59', emo: '#ff8fb0', goal: '#ffffff', other: '#8fd3ff' };
B.ANCH = { hand: [0.72, 0.42], tag: [0.8, 0.62], word: [0.24, 0.46], mem: [0.5, 0.16], need: [0.4, 0.8], emo: [0.62, 0.82], other: [0.12, 0.16], goal: [0.5, 0.34], self: [0.5, 0.52] };

B.build = function (W, a) {
  if (B.a !== a) { B.live = {}; B.le = {}; B.sparks = []; B.sel = null; }
  var N = [], E = [], idx = {}, fresh = !Object.keys(B.live).length, hs2 = function (t) { var h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return h; };
  var node = function (id, g, label, size, extra) {
    if (idx[id] != null) { var o = N[idx[id]]; o.size = Math.max(o.size, size); return o; }
    var an = B.ANCH[g], n = B.live[id], h = hs2(id);
    if (!n) { var th = K.hash2(h, 1) * 6.283, rr = Math.sqrt(K.hash2(h, 2)); n = B.live[id] = { id: id, x: an[0] + Math.cos(th) * rr * 0.15, y: an[1] + Math.sin(th) * rr * 0.13, z: (K.hash2(h, 3) - 0.5) * 0.5, vx: 0, vy: 0, ph: K.hash2(h, 4) * 6.283, al: 0, sz: size * 0.3, glow: fresh ? 0 : 1 }; }
    n.g = g; n.label = label; n.size = size; n.act = 0; n.star = n.shared = n.core = n.urgent = n.now = n.bad = 0; n.gone = 0;
    if (extra) for (var k in extra) n[k] = extra[k];
    idx[id] = N.length; N.push(n); return n;
  };
  var edge = function (p, q, w, col, act) { if (idx[p] == null || idx[q] == null || p === q) return; var k = p + '>' + q, e = B.le[k]; if (!e) e = B.le[k] = { A: N[idx[p]], B: N[idx[q]], al: 0 }; e.w = w; e.col = col; e.act = act || 0; e.gone = 0; E.push(e); };
  var nm = K.nameOf(W, a);
  node('self', 'self', nm, 10);
  // body and heart
  U.NEEDS.forEach(function (n) { var v = a.needs[n[0]]; node('need:' + n[0], 'need', n[1], 3 + (1 - v) * 8, { urgent: v < 0.3 }); edge('self', 'need:' + n[0], 0.3 + (1 - v), B.COL.need, v < 0.3 ? 1 : 0); });
  K.EMOS.forEach(function (e) { var v = a.em[e]; if (v < 0.04) return; node('emo:' + e, 'emo', U.EMO[e], 2.5 + v * 9); edge('self', 'emo:' + e, v * 1.5, B.COL.emo, v > 0.3 ? 1 : 0); });
  // the other one
  var o = K.findOther(W, a);
  node('other', 'other', K.nameOf(W, o), 4 + Math.max(0, a.om.aff) * 8);
  edge('self', 'other', 0.4 + Math.max(0, a.om.aff) * 2, B.COL.other, a.goal && /talk|share|teach|comfort|gift/.test(a.goal.g) ? 1 : 0);
  // things known
  Object.keys(a.known.items).forEach(function (id) { var k = a.known.items[id]; node('i:' + id, 'hand', K.ITEMS[id].name, 1.6 + Math.min(4, Math.sqrt(k.n || 0) * 0.7) + (k.like > 0.6 ? 1 : 0), { icon: id, bad: k.tox > 0.5 }); });
  // recipes: inputs flow into what they make
  Object.keys(a.recipes).forEach(function (rid) {
    var r = K.RID[rid]; if (!r) return;
    var outs = K.recipeOutIds(r), rn = 'r:' + rid;
    node(rn, 'hand', K.cap(rid === 'plant' ? 'planting' : K.recipeName(r)), 3.2, { star: 1 });
    r.in.concat(r.tool.map(function (t) { return { t: t }; })).forEach(function (x) {
      var ids = Object.keys(a.known.items).filter(function (id) { return K.matches(id, x.t) || K.isTool(id, x.t); }).slice(0, 3);
      ids.forEach(function (id) { edge('i:' + id, rn, 0.8, B.COL.hand); });
    });
    outs.forEach(function (id) { if (idx['i:' + id] == null) node('i:' + id, 'hand', K.ITEMS[id].name, 2, { icon: id }); edge(rn, 'i:' + id, 1.1, '#fff2b0'); });
  });
  // gut feelings: the learned weights between things and kinds of things
  var hs = Object.keys(a.hunch).map(function (f) { return [f, a.hunch[f]]; }).filter(function (x) { return Math.abs(x[1]) > 0.12 && x[0].indexOf('+') > 0; }).sort(function (p, q) { return Math.abs(q[1]) - Math.abs(p[1]); }).slice(0, 40);
  var cnode = function (c) {
    if (K.ITEMS[c]) { if (idx['i:' + c] == null) node('i:' + c, 'hand', K.ITEMS[c].name, 1.6, { icon: c }); return 'i:' + c; }
    return node('t:' + c, 'tag', c.replace(/_/g, ' ') + ' things', 1.8).id;
  };
  hs.forEach(function (x) { var p = x[0].split('+'), u = cnode(p[0]), v = cnode(p[1]); edge(u, v, Math.min(2.2, Math.abs(x[1])), x[1] > 0 ? '#5fe0c0' : '#ff5a6a'); });
  // words, tied to what they mean
  var lexK = Object.keys(a.lex);
  lexK.forEach(function (c) {
    var t = K.lexTop(a, c); if (!t) return;
    var sh = o && K.lexTop(o, c) && K.lexTop(o, c)[0] === t[0];
    var wn = node('w:' + c, 'word', '“' + t[0] + '” · ' + K.glossOf(W, c), 1.4 + t[1] * 2.6 + (sh ? 1.4 : 0), { shared: sh });
    var target = K.ITEMS[c] ? 'i:' + c : c === a.id ? 'self' : c === o.id ? 'other' : null;
    if (target && idx[target] != null) edge(wn.id, target, 0.5 + t[1], sh ? '#d8ff9a' : B.COL.word, a.say && W.t - a.say.t < 60 ? 1 : 0);
  });
  // memories
  var core = a.eps.filter(function (e) { return e.core; }).slice(-14), rec = a.eps.filter(function (e) { return !e.core; }).slice(-10);
  core.concat(rec).forEach(function (e) {
    var id = 'm:' + e.t + ':' + e.txt.length;
    node(id, 'mem', e.txt, e.core ? 3.2 + e.s * 2 : 1.2 + e.s * 2, { core: e.core, val: e.v });
    edge('self', id, e.core ? 0.6 : 0.2, B.COL.mem, W.t - e.t < 300 || (a.asleep && (e.core || Math.random() < 0.3)) ? 1 : 0); // asleep: dreams go over memories
  });
  // what they are doing now
  if (a.goal) {
    var gn = node('goal', 'goal', (U.GOALS[a.goal.g] || a.goal.g), 6, { now: 1 });
    edge('self', 'goal', 2, '#ffffff', 1);
    var touch = [];
    (a.plan || []).concat(a.step ? [a.step] : []).forEach(function (s) { ['i', 'rid'].forEach(function (k) { if (s[k]) touch.push(s[k]); }); if (s.ids) touch = touch.concat(s.ids); });
    if (typeof a.goal.data === 'string') touch.push(a.goal.data);
    if (a.goal.g === 'dream' && a.amb && a.amb.rid) touch.push(a.amb.rid);
    if (a.goal.ids) touch = touch.concat(a.goal.ids);
    touch.forEach(function (t) { if (idx['i:' + t] != null) { edge('goal', 'i:' + t, 1.4, '#ffffff', 1); N[idx['i:' + t]].act = 1; } if (idx['r:' + t] != null) { edge('goal', 'r:' + t, 1.6, '#ffffff', 1); N[idx['r:' + t]].act = 1; } });
    var need = { drink: 'water', eat: 'food', sleep: 'energy', warm: 'warmth', heal: 'health', talk: 'social' }[a.goal.g];
    if (need) edge('goal', 'need:' + need, 1.6, '#ffffff', 1);
  }
  (a.ideas || []).slice(-3).forEach(function (it) { (it.ids || []).forEach(function (id, j, arr) { if (j && arr[j - 1]) edge('i:' + arr[j - 1], 'i:' + id, 0.7, '#cfeaff', 1); }); });
  // what is no longer in this mind fades out; it does not blink out
  for (var ln in B.live) if (idx[ln] == null) { B.live[ln].gone = 1; B.live[ln].act = 0; }
  for (var lk in B.le) if (E.indexOf(B.le[lk]) < 0) { B.le[lk].gone = 1; B.le[lk].act = 0; }
  B.sync(); B.shown = N.length; B.links = E.length; B.built = Date.now(); B.a = a;
  if (fresh) { for (var it = 0; it < 70; it++) B.settle(1); B.nodes.forEach(function (n) { n.al = 0.15; }); }
};
B.sync = function () {
  B.nodes = Object.keys(B.live).map(function (k) { return B.live[k]; }); B.edges = Object.keys(B.le).map(function (k) { return B.le[k]; });
  B.nodes.forEach(function (n) { n.out = []; }); B.edges.forEach(function (e) { e.A.out.push(e); e.B.out.push(e); });
};
// the lights find their own places, a little every frame, so nothing ever jumps
B.settle = function (k) {
  var N = B.nodes, i, j, n;
  for (i = 0; i < N.length; i++) { n = N[i]; var an = B.ANCH[n.g]; n.vx += (an[0] - n.x) * 0.010 * k; n.vy += (an[1] - n.y) * 0.010 * k; }
  for (i = 0; i < N.length; i++) for (j = i + 1; j < N.length; j++) { var p = N[i], q = N[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy + 0.0006; if (d2 > 0.03) continue; var f = 0.000075 / d2 * k; p.vx += dx * f; p.vy += dy * f; q.vx -= dx * f; q.vy -= dy * f; }
  B.edges.forEach(function (e) { if (e.A.g === 'self' || e.B.g === 'self') return; var dx = (e.B.x - e.A.x) * 0.0022 * k, dy = (e.B.y - e.A.y) * 0.0022 * k; e.A.vx += dx; e.A.vy += dy; e.B.vx -= dx; e.B.vy -= dy; });
  for (i = 0; i < N.length; i++) { n = N[i]; if (n.g === 'self') { n.x = 0.5; n.y = 0.52; n.z = 0; continue; } n.x = K.clamp(n.x + K.clamp(n.vx, -0.02, 0.02) * k, 0.05, 0.95); n.y = K.clamp(n.y + K.clamp(n.vy, -0.02, 0.02) * k, 0.07, 0.93); n.vx *= 0.62; n.vy *= 0.62; }
};

B.attach = function () {
  var cv = document.getElementById('brainCv'); if (!cv) return;
  B.cv = cv;
  if (!cv._wired) {
    cv._wired = 1; var d0 = null;
    cv.addEventListener('pointerdown', function (e) { d0 = { x: e.clientX, y: e.clientY, l: e.clientX, m: 0 }; });
    cv.addEventListener('pointermove', function (e) { if (!d0) return; if (Math.abs(e.clientX - d0.x) > 7) { if (!d0.m) { d0.m = 1; try { cv.setPointerCapture(e.pointerId); } catch (x) { } } } if (d0.m) { B.turnV = (e.clientX - d0.l) * 0.006; B.turn += B.turnV; } d0.l = e.clientX; });
    cv.addEventListener('pointercancel', function () { d0 = null; });
    cv.addEventListener('pointerup', function (e) {
      if (d0 && !d0.m) { var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = 26; B.nodes.forEach(function (n) { if (n.gone || !n.P) return; var d = Math.hypot(n.P[0] - x, n.P[1] - y) - n.sz; if (d < bd) { bd = d; best = n; } }); B.sel = best ? best.id : null; if (best) best.glow = 1; B.label(); }
      d0 = null;
    });
  }
  if (!B.raf) B.raf = requestAnimationFrame(B.frame);
};
B.label = function () {
  var el = document.getElementById('brainSel'); if (!el) return;
  var n = B.live[B.sel];
  if (!n) { el.textContent = 'Tap a light to see what it is.'; return; }
  var kind = { self: 'their self', hand: n.star ? 'something they know how to make' : 'something they know', tag: 'a kind of thing (a gut feeling links it)', word: n.shared ? 'a word they share' : 'a word only they use', mem: n.core ? 'a memory that will stay' : 'a fading memory', need: 'a need', emo: 'a feeling', other: 'the other one', goal: 'what they want right now' }[n.g];
  var links = B.edges.filter(function (e) { return !e.gone && (e.A === n || e.B === n); }).length;
  el.innerHTML = '<b>' + K.esc(n.label) + '</b> <span class="muted">· ' + kind + ' · ' + links + ' connection' + (links === 1 ? '' : 's') + '</span>';
};
// a wisp of coloured gas, made once for each part of the mind and slowly turned
B.gas = function (g) {
  if (B.puff[g]) return B.puff[g]; var S = 144, col = R.hex(B.COL[g]), o = B.ANCH[g][0] * 91 + B.ANCH[g][1] * 37;
  return B.puff[g] = R.mk(S, S, function (c) {
    var im = c.createImageData(S, S), d = im.data;
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var dx = (x - S / 2) / (S / 2), dy = (y - S / 2) / (S / 2), rr = Math.sqrt(dx * dx + dy * dy); if (rr >= 1) continue;
      var u = x * 0.034 + o, v = y * 0.034 + o * 0.7, w = K.fbm(u + 9, v + 4) * 2.4, n = K.fbm(u + w, v - w * 0.8), ridge = 1 - Math.abs(K.fbm(u * 1.7 + w, v * 1.7) - 0.5) * 3.2;
      var al = Math.pow(1 - rr, 1.35) * Math.max(0, n * 1.5 - 0.36) * (0.55 + Math.max(0, ridge) * 0.75), i = (y * S + x) * 4, hot = Math.max(0, ridge - 0.62) * 0.55;
      var gm = (col[0] + col[1] + col[2]) / 3; for (var ch = 0; ch < 3; ch++) d[i + ch] = K.clamp((gm + (col[ch] - gm) * 1.75) * (0.62 + n * 0.5) + (255 - col[ch]) * hot, 0, 255); d[i + 3] = K.clamp(al * 215, 0, 255);
    }
    c.putImageData(im, 0, 0);
  });
};
B.spot = function (hex) { return B.dot[hex] || (B.dot[hex] = R.mk(64, 64, function (c) { var q = R.hex(hex).join(','), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.1, 'rgba(' + q + ',.95)'); g.addColorStop(0.28, 'rgba(' + q + ',.34)'); g.addColorStop(0.6, 'rgba(' + q + ',.08)'); g.addColorStop(1, 'rgba(' + q + ',0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); })); };
B.send = function (from, e, hops) { if (B.sparks.length < 70 && !e.gone) B.sparks.push({ e: e, r: e.B === from, t: 0, h: hops, v: 0.45 + Math.random() * 0.5 }); };
B.frame = function () {
  B.raf = 0;
  var cv = B.cv;
  if (!cv || !document.body.contains(cv) || K.UI.open == null || K.UI.tab !== 'brain' || $('sheet').hidden) { B.last = 0; return; }
  B.raf = requestAnimationFrame(B.frame);
  var W = K.W, a = W.agents[K.UI.open], now = performance.now(), dt = Math.min(0.05, (now - (B.last || now)) / 1000), t = now / 1000; B.last = now;
  if (B.a !== a || Date.now() - B.built > 1800) { B.build(W, a); var st = document.getElementById('brainStats'); if (st) st.textContent = B.shown + ' lights · ' + B.links + ' connections'; }
  var dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  var c = cv.getContext('2d'), i, dead = 0, ez = 1 - Math.exp(-dt * 2.2);
  if (!document.hidden) B.settle(Math.min(1, dt * 30) * 0.5);
  B.nodes.forEach(function (n) { n.al += ((n.gone ? 0 : 1) - n.al) * ez; n.sz += (n.size - n.sz) * ez; n.glow = Math.max(0, n.glow - dt * 0.75); if (n.gone && n.al < 0.03) { delete B.live[n.id]; dead = 1; } });
  Object.keys(B.le).forEach(function (k) { var e = B.le[k]; e.al += ((e.gone ? 0 : 1) - e.al) * ez; if (e.gone && e.al < 0.04 || !B.live[e.A.id] || !B.live[e.B.id]) { delete B.le[k]; e.gone = 1; dead = 1; } });
  if (dead) B.sync();
  // the whole mind sways slowly, and can be turned by hand
  B.turn += B.turnV * 0.6; B.turnV *= 0.9; B.turn *= 1 - dt * 0.12;
  var yaw = B.turn + Math.sin(t * 0.071) * 0.3 + Math.sin(t * 0.0437 + 2) * 0.2, sy = Math.sin(yaw), cy = Math.cos(yaw);
  B.nodes.forEach(function (n) {
    var x = n.x - 0.5, z = n.z * cy - x * sy, xx = x * cy + n.z * sy, f = 1 / (1 + z * 0.55); n.f = f;
    n.P = [w * (0.5 + xx * f) + Math.sin(t * 0.31 + n.ph) * 1.6 + Math.sin(t * 0.173 + n.ph * 3) * 1.4, h * (0.5 + (n.y - 0.5) * f) + Math.cos(t * 0.27 + n.ph * 2) * 1.8];
  });
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  var bg = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7); bg.addColorStop(0, '#0d1226'); bg.addColorStop(1, '#03050c'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  for (i = 0; i < 110; i++) { var dep = 0.2 + K.hash2(i, 7) * 0.8, sx = (((K.hash2(i, 5) - yaw * 0.12 * dep) % 1) + 1) % 1 * w; c.fillStyle = 'rgba(214,226,255,' + (0.12 + dep * 0.45 * (0.7 + 0.3 * Math.sin(t * (0.4 + K.hash2(i, 9)) + i))) + ')'; var q = dep > 0.93 ? 1.8 : 1; c.fillRect(sx, K.hash2(i, 6) * h, q, q); }
  // clouds of gas, as thick as that part of the mind is full
  c.globalCompositeOperation = 'screen'; var count = {}; B.nodes.forEach(function (n) { count[n.g] = (count[n.g] || 0) + n.sz * n.al; });
  Object.keys(B.ANCH).forEach(function (g, gi) {
    if (g === 'self' || g === 'goal' || !count[g]) return; var an = B.ANCH[g], full = Math.min(1, Math.sqrt(count[g]) / 15), rad = Math.min(w, h * 1.15) * (0.27 + full * 0.25), im = B.gas(g);
    for (var k = 0; k < 2; k++) { var x = an[0] - 0.5, zz = k ? 0.12 : -0.12; c.save(); c.translate(w * (0.5 + x * cy + zz * sy), h * an[1]); c.rotate((k ? -1 : 1) * t * (0.011 + gi * 0.0013) + gi * 1.7 + k * 2.2); c.globalAlpha = (0.42 + full * 0.4) * (0.9 + 0.1 * Math.sin(t * 0.23 + gi * 2 + k)); var rr = rad * (k ? 1.25 : 0.95); c.drawImage(im, -rr, -rr * 0.86, rr * 2, rr * 1.72); c.restore(); }
  });
  c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
  var sel = B.live[B.sel], bend = function (e) { var p = e.A.P, q = e.B.P; return [(p[0] + q[0]) / 2 + (q[1] - p[1]) * 0.14, (p[1] + q[1]) / 2 - (q[0] - p[0]) * 0.14]; };
  // connections: quiet threads, brighter where there is thought
  B.edges.forEach(function (e) {
    var hot = sel && (e.A === sel || e.B === sel), lit = Math.max(e.act ? 0.3 : 0, Math.min(e.A.glow, e.B.glow) * 0.6), m = bend(e), al = (hot ? 0.6 : 0.05 + Math.min(0.09, e.w * 0.045) + lit) * e.al; if (sel && !hot) al *= 0.45;
    c.strokeStyle = e.col; c.globalAlpha = Math.min(1, al); c.lineWidth = hot ? 1.3 : 0.6 + lit; c.beginPath(); c.moveTo(e.A.P[0], e.A.P[1]); c.quadraticCurveTo(m[0], m[1], e.B.P[0], e.B.P[1]); c.stroke();
    if (Math.random() < dt * (e.act ? 0.55 : 0.006)) B.send(Math.random() < 0.7 ? e.A : e.B, e, 3);
  });
  // sparks: a thought runs to a light, wakes it, and wanders on
  B.sparks = B.sparks.filter(function (s) {
    var e = s.e; if (e.gone && e.al < 0.1 || !e.A.P || !e.B.P) return false; s.t += dt * s.v; var end = s.r ? e.A : e.B;
    if (s.t >= 1) { end.glow = Math.min(1, end.glow + 0.7); var on = end.out && end.out.filter(function (x) { return x !== e && !x.gone; }); if (s.h > 0 && on && on.length && end.g !== 'self') B.send(end, on[Math.floor(Math.random() * on.length)], s.h - 1); return false; }
    var m = bend(e), im = B.spot(e.col); for (var k = 0; k < 5; k++) { var u = s.t - k * 0.028; if (u < 0) break; u = u * u * (3 - 2 * u); if (s.r) u = 1 - u; var v = 1 - u, x = v * v * e.A.P[0] + 2 * v * u * m[0] + u * u * e.B.P[0], y = v * v * e.A.P[1] + 2 * v * u * m[1] + u * u * e.B.P[1], z = 7 - k; c.globalAlpha = (1 - k / 5) * 0.8 * Math.min(1, (1 - s.t) * 6); c.drawImage(im, x - z, y - z, z * 2, z * 2); }
    return true;
  });
  // the lights
  B.nodes.forEach(function (n) {
    var hex = n.bad ? '#ff5a6a' : n.g === 'word' && n.shared ? '#e8ffb0' : B.COL[n.g], br = n.g === 'self' || n.now ? 1 + Math.sin(t * 1.1 + n.ph) * 0.07 : n.urgent ? 1 + Math.sin(t * 2.3) * 0.14 : 1, z = (n.sz * 0.72 + 1.4) * 3.1 * n.f * br * (1 + n.glow * 0.5) * (n === sel ? 1.35 : 1), p = n.P;
    c.globalAlpha = n.al * Math.min(1, 0.5 + n.glow * 0.5 + (n.act || n.now || n.g === 'self' ? 0.35 : 0) + (n.f - 1) * 0.5) * (sel && n !== sel ? 0.7 : 1); c.drawImage(B.spot(hex), p[0] - z, p[1] - z, z * 2, z * 2);
    if (n.star) { var l = z * 0.62; c.globalAlpha *= 0.45; c.strokeStyle = '#fff2c0'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(p[0] - l, p[1]); c.lineTo(p[0] + l, p[1]); c.moveTo(p[0], p[1] - l); c.lineTo(p[0], p[1] + l); c.stroke(); }
  });
  c.globalCompositeOperation = 'source-over'; c.textAlign = 'center'; c.textBaseline = 'middle';
  // names: never on top of each other; what a thought has just touched is named for a moment
  var used = [], put = function (txt, x, y, font, col, al, force) {
    c.font = font; if (txt.length > 32) txt = txt.slice(0, 30) + '…'; var hw = c.measureText(txt).width / 2 + 3; x = K.clamp(x, hw + 3, w - hw - 3); y = K.clamp(y, 9, h - 9);
    if (!force && used.some(function (r) { return Math.abs(r[0] - x) < r[2] + hw && Math.abs(r[1] - y) < 13; })) return; used.push([x, y, hw]); c.globalAlpha = al; c.lineWidth = 3; c.lineJoin = 'round'; c.strokeStyle = 'rgba(3,5,12,.8)'; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y);
  }, F = '600 11px Nunito, sans-serif', under = function (n) { return n.P[1] + n.sz * 1.5 + 11; };
  if (sel && sel.P) put(sel.label, sel.P[0], under(sel), '700 12px Nunito, sans-serif', '#ffd25c', 1, 1);
  B.nodes.forEach(function (n) { if (n !== sel && n.al > 0.4 && (n.now || n.g === 'self' || n.g === 'other')) put(n.label, n.P[0], under(n), F, '#ffffff', n.al * 0.92); });
  [['HANDS', 'hand'], ['WORDS', 'word'], ['MEMORY', 'mem'], ['BODY', 'need'], ['HEART', 'emo'], ['GUT', 'tag']].forEach(function (rg) { if (!count[rg[1]]) return; var an = B.ANCH[rg[1]]; put(rg[0], w * (0.5 + (an[0] - 0.5) * cy), an[1] * h - h * (an[1] > 0.7 ? -0.14 : 0.13), '700 10px "Pixelify Sans", monospace', B.COL[rg[1]], 0.5); });
  B.nodes.filter(function (n) { return n !== sel && !n.gone && n.glow > 0.25 && n.sz > 2.4 && (n.g === 'hand' || n.g === 'word' || n.g === 'need' || n.g === 'emo'); }).sort(function (p, q) { return q.glow - p.glow; }).slice(0, 3).forEach(function (n) { put(n.label, n.P[0], under(n), F, B.COL[n.g], Math.min(0.85, (n.glow - 0.25) * 1.6)); });
  c.globalAlpha = 1; c.textAlign = 'left';
};

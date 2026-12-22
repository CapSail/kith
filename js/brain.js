'use strict';
// Kith — the Brain tab: a living nebula of one mind, drawn from what is really in it.
// Gold:   the hands. Things they know and can make; lines are recipes and learned gut feelings
//         (the hunch weights that rise or fall with every experiment).
// Green:  words. Their invented language, tied to what each word means. Bright = shared.
// Violet: memories. Big = memories that will stay.
// Warm:   the body. Needs swell as they get urgent.
// Pink:   feelings.
// White:  what they are doing right now. Sparks run along whatever is active.

var B = K.Brain = { a: null, cv: null, nodes: [], edges: [], built: 0, sel: null, raf: 0, stars: null };
B.COL = { self: '#ffffff', hand: '#ffd25c', tag: '#ffb347', word: '#9ccf6a', mem: '#b39ae8', need: '#ff7a59', emo: '#ff8fb0', goal: '#ffffff', other: '#8fd3ff' };
B.ANCH = { hand: [0.72, 0.42], tag: [0.8, 0.62], word: [0.24, 0.46], mem: [0.5, 0.16], need: [0.4, 0.8], emo: [0.62, 0.82], other: [0.12, 0.16], goal: [0.5, 0.34], self: [0.5, 0.56] };

B.build = function (W, a) {
  var N = [], E = [], idx = {};
  var node = function (id, g, label, size, extra) {
    if (idx[id] != null) { var o = N[idx[id]]; o.size = Math.max(o.size, size); return o; }
    var an = B.ANCH[g], old = B.prev && B.prev[id];
    var n = { id: id, g: g, label: label, size: size, x: old ? old.x : an[0] + (K.hash2(id.length * 7, id.charCodeAt(0)) - 0.5) * 0.25, y: old ? old.y : an[1] + (K.hash2(id.charCodeAt(id.length - 1), id.length) - 0.5) * 0.22, vx: 0, vy: 0, act: 0, ph: Math.random() * 6.28 };
    if (extra) for (var k in extra) n[k] = extra[k];
    idx[id] = N.length; N.push(n); return n;
  };
  var edge = function (p, q, w, col, act) { if (idx[p] == null || idx[q] == null || p === q) return; E.push({ a: idx[p], b: idx[q], w: w, col: col, act: act || 0 }); };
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
  core.concat(rec).forEach(function (e, i) {
    var id = 'm:' + e.t + ':' + i;
    node(id, 'mem', e.txt, e.core ? 3.2 + e.s * 2 : 1.2 + e.s * 2, { core: e.core, val: e.v });
    edge('self', id, e.core ? 0.6 : 0.2, B.COL.mem, W.t - e.t < 300 || (a.asleep && (e.core || K.chance(0.3))) ? 1 : 0); // asleep: dreams go over memories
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
  // settle the layout a little (soft forces; groups stay in their own region of the nebula)
  for (var it = 0; it < (B.prev ? 25 : 90); it++) {
    for (var i = 0; i < N.length; i++) { var n = N[i], an = B.ANCH[n.g]; n.vx += (an[0] - n.x) * 0.012; n.vy += (an[1] - n.y) * 0.012; }
    for (i = 0; i < N.length; i++) for (var j = i + 1; j < N.length; j++) {
      var p = N[i], q = N[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy + 0.0004;
      if (d2 > 0.05) continue;
      var f = 0.00012 / d2; p.vx += dx * f; p.vy += dy * f; q.vx -= dx * f; q.vy -= dy * f;
    }
    E.forEach(function (e) { var p = N[e.a], q = N[e.b]; if (p.g === 'self' || q.g === 'self') return; var dx = q.x - p.x, dy = q.y - p.y; p.vx += dx * 0.004; p.vy += dy * 0.004; q.vx -= dx * 0.004; q.vy -= dy * 0.004; });
    for (i = 0; i < N.length; i++) { n = N[i]; if (n.g === 'self') { n.x = 0.5; n.y = 0.56; continue; } n.x = K.clamp(n.x + n.vx, 0.04, 0.96); n.y = K.clamp(n.y + n.vy, 0.05, 0.95); n.vx *= 0.6; n.vy *= 0.6; }
  }
  B.prev = {}; N.forEach(function (n) { B.prev[n.id] = { x: n.x, y: n.y }; });
  B.nodes = N; B.edges = E; B.built = Date.now(); B.a = a;
  B.sparks = B.sparks && B.sparksFor === a.idn ? B.sparks : []; B.sparksFor = a.idn;
};

B.attach = function () {
  var cv = document.getElementById('brainCv'); if (!cv) return;
  B.cv = cv;
  if (!cv._wired) {
    cv._wired = 1;
    cv.addEventListener('click', function (e) {
      var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, best = null, bd = 0.05;
      B.nodes.forEach(function (n) { var d = Math.hypot((n.x - x) * r.width / r.height, n.y - y); if (d < bd) { bd = d; best = n; } });
      B.sel = best ? best.id : null;
      B.label();
    });
  }
  if (!B.raf) B.raf = requestAnimationFrame(B.frame);
};
B.label = function () {
  var el = document.getElementById('brainSel'); if (!el) return;
  var n = B.nodes.filter(function (q) { return q.id === B.sel; })[0];
  if (!n) { el.textContent = 'Tap a light to see what it is.'; return; }
  var kind = { self: 'their self', hand: n.star ? 'something they know how to make' : 'something they know', tag: 'a kind of thing (a gut feeling links it)', word: n.shared ? 'a word they share' : 'a word only they use', mem: n.core ? 'a memory that will stay' : 'a fading memory', need: 'a need', emo: 'a feeling', other: 'the other one', goal: 'what they want right now' }[n.g];
  var links = B.edges.filter(function (e) { return B.nodes[e.a] === n || B.nodes[e.b] === n; }).length;
  el.innerHTML = '<b>' + K.esc(n.label) + '</b> <span class="muted">· ' + kind + ' · ' + links + ' connection' + (links === 1 ? '' : 's') + '</span>';
};
B.frame = function () {
  B.raf = 0;
  var cv = B.cv;
  if (!cv || !document.body.contains(cv) || K.UI.open == null || K.UI.tab !== 'brain' || $('sheet').hidden) return;
  B.raf = requestAnimationFrame(B.frame);
  var W = K.W, a = W.agents[K.UI.open];
  if (B.a !== a || Date.now() - B.built > 2500) { B.build(W, a); var st = document.getElementById('brainStats'); if (st) st.textContent = B.nodes.length + ' lights · ' + B.edges.length + ' connections · ' + B.edges.filter(function (e) { return e.act; }).length + ' active'; }
  var dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); B.stars = null; }
  var c = cv.getContext('2d'), t = Date.now() / 1000;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  // deep space
  c.fillStyle = '#05080f'; c.fillRect(0, 0, w, h);
  if (!B.stars) { B.stars = []; for (var s = 0; s < 120; s++) B.stars.push([Math.random() * w, Math.random() * h, Math.random()]); }
  B.stars.forEach(function (st) { c.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.35 * st[2] * (0.6 + 0.4 * Math.sin(t * 1.3 + st[0]))) + ')'; c.fillRect(st[0], st[1], 1, 1); });
  // nebula clouds, one per region, breathing with how full that part of the mind is
  c.globalCompositeOperation = 'lighter';
  var count = {}; B.nodes.forEach(function (n) { count[n.g] = (count[n.g] || 0) + n.size; });
  Object.keys(B.ANCH).forEach(function (g) {
    if (g === 'self' || g === 'goal' || !count[g]) return;
    var an = B.ANCH[g], col = R.hex(B.COL[g]), rad = Math.min(w, h) * (0.16 + Math.min(0.22, Math.sqrt(count[g]) * 0.018)) * (1 + Math.sin(t * 0.6 + an[0] * 9) * 0.05);
    for (var k = 0; k < 3; k++) {
      var cx = an[0] * w + Math.sin(t * 0.2 + k * 2.1 + an[1] * 7) * rad * 0.25, cy = an[1] * h + Math.cos(t * 0.17 + k * 1.7) * rad * 0.2;
      var gr = c.createRadialGradient(cx, cy, 0, cx, cy, rad * (0.7 + k * 0.25));
      gr.addColorStop(0, 'rgba(' + col.join(',') + ',0.10)'); gr.addColorStop(0.5, 'rgba(' + col.join(',') + ',0.04)'); gr.addColorStop(1, 'rgba(' + col.join(',') + ',0)');
      c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, rad * (0.7 + k * 0.25), 0, 7); c.fill();
    }
  });
  var P = function (n) { return [n.x * w + Math.sin(t * 0.5 + n.ph) * 2.5, n.y * h + Math.cos(t * 0.43 + n.ph) * 2.5]; };
  var selN = B.sel;
  // connections
  B.edges.forEach(function (e) {
    var p = P(B.nodes[e.a]), q = P(B.nodes[e.b]), hot = e.act || (selN && (B.nodes[e.a].id === selN || B.nodes[e.b].id === selN));
    var col = R.hex(e.col.length === 7 ? e.col : '#ffffff');
    c.strokeStyle = 'rgba(' + col.join(',') + ',' + (hot ? 0.55 : 0.12 + Math.min(0.2, e.w * 0.08)) + ')';
    c.lineWidth = hot ? 1.4 : Math.max(0.5, Math.min(2, e.w * 0.6));
    c.beginPath(); c.moveTo(p[0], p[1]);
    var mx = (p[0] + q[0]) / 2 + (q[1] - p[1]) * 0.12, my = (p[1] + q[1]) / 2 - (q[0] - p[0]) * 0.12;
    c.quadraticCurveTo(mx, my, q[0], q[1]); c.stroke();
    // sparks: thoughts travelling along what is active
    if ((e.act && Math.random() < 0.08) || Math.random() < 0.004) B.sparks.push({ e: e, t: 0, sp: 0.008 + Math.random() * 0.014, col: col });
  });
  B.sparks = B.sparks.filter(function (s) { return s.t < 1 && B.edges.indexOf(s.e) >= 0; }).slice(-220);
  B.sparks.forEach(function (s) {
    s.t += s.sp; var p = P(B.nodes[s.e.a]), q = P(B.nodes[s.e.b]), u = s.t;
    var mx = (p[0] + q[0]) / 2 + (q[1] - p[1]) * 0.12, my = (p[1] + q[1]) / 2 - (q[0] - p[0]) * 0.12;
    var x = (1 - u) * (1 - u) * p[0] + 2 * (1 - u) * u * mx + u * u * q[0], y = (1 - u) * (1 - u) * p[1] + 2 * (1 - u) * u * my + u * u * q[1];
    var gr = c.createRadialGradient(x, y, 0, x, y, 5);
    gr.addColorStop(0, 'rgba(' + s.col.join(',') + ',0.9)'); gr.addColorStop(1, 'rgba(' + s.col.join(',') + ',0)');
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill();
  });
  // the lights
  B.nodes.forEach(function (n) {
    var p = P(n), col = R.hex(n.bad ? '#ff5a6a' : n.g === 'word' && n.shared ? '#e8ffb0' : B.COL[n.g]);
    var pulse = n.g === 'self' || n.now ? 1 + Math.sin(t * 3) * 0.15 : n.urgent ? 1 + Math.sin(t * 6) * 0.25 : 1;
    var r = n.size * pulse * (n.id === selN ? 1.5 : 1);
    var gr = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 3.2);
    gr.addColorStop(0, 'rgba(' + col.join(',') + ',0.9)'); gr.addColorStop(0.25, 'rgba(' + col.join(',') + ',0.45)'); gr.addColorStop(1, 'rgba(' + col.join(',') + ',0)');
    c.fillStyle = gr; c.beginPath(); c.arc(p[0], p[1], r * 3.2, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,' + (n.act || n.now ? 0.95 : 0.7) + ')'; c.beginPath(); c.arc(p[0], p[1], Math.max(0.8, r * 0.35), 0, 7); c.fill();
    if (n.star) { c.strokeStyle = 'rgba(255,240,180,0.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(p[0] - r * 1.8, p[1]); c.lineTo(p[0] + r * 1.8, p[1]); c.moveTo(p[0], p[1] - r * 1.8); c.lineTo(p[0], p[1] + r * 1.8); c.stroke(); }
  });
  c.globalCompositeOperation = 'source-over';
  // a few labels: self, now, the other, and whatever is selected
  c.font = '600 11px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
  B.nodes.forEach(function (n) {
    if (!(n.g === 'self' || n.now || n.g === 'other' || n.id === selN || (n.star && n.act))) return;
    var p = P(n), txt = n.label.length > 34 ? n.label.slice(0, 32) + '…' : n.label;
    c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillText(txt, p[0] + 1, p[1] + n.size * 1.6 + 5);
    c.fillStyle = n.id === selN ? '#ffd25c' : 'rgba(255,255,255,0.9)'; c.fillText(txt, p[0], p[1] + n.size * 1.6 + 4);
  });
  // region names, faint
  c.font = '700 10px "Pixelify Sans", monospace'; c.fillStyle = 'rgba(255,255,255,0.28)';
  [['HANDS', 'hand'], ['WORDS', 'word'], ['MEMORY', 'mem'], ['BODY', 'need'], ['HEART', 'emo'], ['GUT', 'tag']].forEach(function (rg) { var an = B.ANCH[rg[1]]; c.fillText(rg[0], an[0] * w, Math.max(4, an[1] * h - Math.min(w, h) * 0.2)); });
  c.textAlign = 'left';
};

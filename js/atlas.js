'use strict';
// Kith — the world seen from far away: a small turning globe. Anywhere they have not been is under cloud.

var AT = K.Atlas = { D: 208, spin: 0, tilt: 0, vel: 0, idle: 0, raf: 0, note: '' };
AT.clouds = function () { // a soft cloud map that joins up all the way round
  if (AT.cl) return AT.cl; var c = AT.cl = new Uint8Array(256 * 128), f = function (x, y) { return K.fbm(x * 0.05 + 11 + K.noise(x * 0.03, y * 0.06) * 2, y * 0.085 + 5); };
  for (var y = 0; y < 128; y++) for (var x = 0; x < 256; x++) { var u = Math.max(0, (x - 200) / 56), v = f(x, y); if (u) v = v * (1 - u) + f(x - 256, y) * u; c[y * 256 + x] = K.clamp(v * 255, 0, 255); }
  return c;
};
AT.paint = function (W) { // colours of the world, and what has been seen of it
  var N = W.w * W.h, t = AT.tex || (AT.tex = new Uint8Array(N * 3)), m = AT.mask || (AT.mask = new Uint8Array(N)), a = W.agents[0].seen, b = W.agents[1].seen, P = W.patch, cols = [], i, x, y;
  for (var s = 0; s < 4; s++) { cols[s] = []; for (i = 0; i < R.TCOL.length; i++) cols[s].push(R.seasonTint(i, s)); }
  for (y = 0; y < W.h; y++) { var se = K.seasonAt(W, y); for (x = 0; x < W.w; x++) { i = y * W.w + x; var c = cols[se][W.ter[i]], h = (K.hash2(x, y) - 0.5) * 16; t[i * 3] = K.clamp(c[0] + h, 0, 255); t[i * 3 + 1] = K.clamp(c[1] + h, 0, 255); t[i * 3 + 2] = K.clamp(c[2] + h, 0, 255); m[i] = a[i] || b[i] || (x >= P.x && y >= P.y && x < P.x + P.w && y < P.y + P.h) ? 1 : 0; } }
  AT.painted = Date.now();
};
AT.map = function () { // which bit of the world each pixel of the disc looks at
  var D = AT.D, r = D / 2 - 5, st = Math.sin(AT.tilt), ct = Math.cos(AT.tilt), n = D * D; if (!AT.mx) { AT.mx = new Float32Array(n); AT.my = new Int16Array(n); AT.cl2 = new Float32Array(n); AT.rim = new Float32Array(n); }
  for (var y = 0; y < D; y++) for (var x = 0; x < D; x++) { var i = y * D + x, nx = (x - D / 2 + 0.5) / r, ny = (y - D / 2 + 0.5) / r, d = nx * nx + ny * ny; if (d >= 1) { AT.my[i] = -1; AT.rim[i] = Math.sqrt(d); continue; } var nz = Math.sqrt(1 - d), Y = ny * ct - nz * st, Z = ny * st + nz * ct; AT.mx[i] = Math.atan2(nx, Z); AT.my[i] = K.clamp((Math.asin(K.clamp(Y, -1, 1)) / Math.PI + 0.5) * K.GH, 0, K.GH - 1); AT.cl2[i] = Math.sqrt(Math.max(0, 1 - Y * Y)); AT.rim[i] = nz; }
  AT.mapped = AT.tilt;
};
AT.project = function (x, y) { var D = AT.D, r = D / 2 - 5, lon = (x / K.GW) * 6.28319 - AT.spin, lat = (y / K.GH - 0.5) * Math.PI, X = Math.cos(lat) * Math.sin(lon), Y = Math.sin(lat), Z = Math.cos(lat) * Math.cos(lon), st = Math.sin(AT.tilt), ct = Math.cos(AT.tilt); return { x: D / 2 + X * r, y: D / 2 + (Y * ct + Z * st) * r, z: -Y * st + Z * ct }; };
AT.face = function (x, y) { AT.spin = x / K.GW * 6.28319; AT.tilt = K.clamp(-(y / K.GH - 0.5) * Math.PI, -1.1, 1.1); AT.vel = 0; };
AT.kinds = function (W, id) { var L = W.lands[id], n = 0, s = 0, a = W.agents[0].seen, b = W.agents[1].seen; for (var y = L.y0; y <= L.y1; y += 2) for (var x = L.x0; x <= L.x1; x += 2) { var i = y * W.w + x; if (W.land[i] === id && W.ter[i] > 1) { n++; if (a[i] || b[i]) s++; } } return n ? s / n : 0; };
AT.open = function () {
  var W = K.W, A = W.agents, ids = Object.keys(W.been).map(Number).filter(function (id) { return W.lands[id]; }).sort(function (p, q) { return W.been[p].t - W.been[q].t; }), seen = 0, tot = 0;
  AT.paint(W); for (var i = 0; i < W.ter.length; i++) { tot++; if (AT.mask[i]) seen++; }
  var pc = seen / tot * 100, h = '<div id="globeWrap"><canvas id="globeCv" aria-label="The world, seen from far away"></canvas></div><p id="globeSay" class="muted">Drag to turn it. Tap anywhere they have been to look there.</p>';
  h += '<div class="globeStat"><span><b>' + (pc < 10 ? pc.toFixed(1) : Math.round(pc)) + '%</b> of the world seen</span><span><b>' + ids.length + '</b> ' + (ids.length === 1 ? 'land' : 'lands') + ' walked</span><span><b>' + Object.keys(W.lmSeen).length + '</b> wonders found</span></div>';
  h += '<div class="menuList lands">' + ids.map(function (id) {
    var L = W.lands[id], here = A.filter(function (a) { return K.landAt(W, a.x, a.y) === id; }).map(function (a) { return K.nameOf(W, a); }), big = L.n > 260, wn = L.lm.filter(function (m) { return W.lmSeen[m.y * W.w + m.x]; }).map(function (m) { return K.LM[m.k][0]; });
    return '<button data-l="' + id + '">' + (id === W.homeLand ? '🏠 Home' : K.esc(K.cap(K.landName(W, id)))) + (here.length ? ' <i>' + K.esc(K.listText(here)) + (here.length > 1 ? ' are here' : ' is here') + '</i>' : '') + '<small>' + (id === W.homeLand ? 'Where they woke' : K.cap(id === W.isletLand ? 'the first land they ever reached' : K.LAND_DESC[L.kind]) + ', day ' + K.dayOf(W.been[id].t)) + (big ? ' · ' + Math.round(AT.kinds(W, id) * 100) + '% walked' : '') + (wn.length ? ' · ' + K.esc(K.listText(wn)) : '') + '</small></button>';
  }).join('') + '</div>';
  if (ids.length === 1) h += '<p class="muted">The clouds are places nobody has seen. One day they may build something that floats.</p>';
  U.overlay('The world', h);
  var a0 = A[R.follow || 0]; AT.face(a0.x, a0.y); AT.idle = Date.now(); AT.wire($('globeCv')); if (!AT.raf) AT.raf = requestAnimationFrame(AT.frame);
  $('ovBody').querySelectorAll('.lands button').forEach(function (b) { b.onclick = function () { var id = +b.dataset.l, L = W.lands[id], h2 = A.find(function (a) { return K.landAt(W, a.x, a.y) === id; }), p = h2 || (id === W.homeLand && A[0].homes && A[0].homes[id]) || (id === W.homeLand ? W.spawn : (A[0].homes || {})[id]); if (!p) { p = null; for (var y = L.y0; y <= L.y1 && !p; y++) for (var x = L.x0; x <= L.x1; x++) if (W.land[y * W.w + x] === id && AT.mask[y * W.w + x] && W.ter[y * W.w + x] > 1) { p = { x: x, y: y }; break; } } AT.look(p || L); }; });
};
AT.look = function (p) { U.closeOverlay(); U.closeSheet(); R.follow = null; R.cam.x = p.x + 0.5; R.cam.y = p.y; };
AT.wire = function (cv) {
  var d0 = null; cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); d0 = { x: e.clientX, y: e.clientY, s: AT.spin, t: AT.tilt, m: 0, lx: e.clientX }; AT.vel = 0; });
  cv.addEventListener('pointermove', function (e) { if (!d0) return; var r = cv.clientWidth / 2, dx = e.clientX - d0.x, dy = e.clientY - d0.y; if (Math.abs(dx) + Math.abs(dy) > 6) d0.m = 1; if (!d0.m) return; AT.spin = d0.s - dx / r * 1.1; AT.tilt = K.clamp(d0.t - dy / r * 1.1, -1.2, 1.2); AT.vel = -(e.clientX - d0.lx) / r * 0.8; d0.lx = e.clientX; AT.idle = Date.now(); });
  var up = function (e) { if (d0 && !d0.m && e.type === 'pointerup') { var b = cv.getBoundingClientRect(), D = AT.D, x = ((e.clientX - b.left) / b.width * D) | 0, y = ((e.clientY - b.top) / b.height * D) | 0, i = y * D + x; if (x >= 0 && y >= 0 && x < D && y < D && AT.my[i] >= 0) { var tx = Math.floor(((AT.mx[i] + AT.spin) / 6.28319 * K.GW % K.GW + K.GW) % K.GW), ty = AT.my[i]; if (AT.mask[ty * K.GW + tx]) AT.look({ x: tx, y: ty }); else $('globeSay').textContent = 'Only cloud. Nobody has been there yet.'; } } d0 = null; AT.idle = Date.now(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
};
AT.frame = function () {
  AT.raf = 0; var cv = $('globeCv'); if (!cv || $('overlay').hidden) return; AT.raf = requestAnimationFrame(AT.frame);
  var W = K.W, D = AT.D, now = Date.now(), dt = Math.min(0.1, (now - (AT.last || now)) / 1000); AT.last = now;
  AT.spin += AT.vel; AT.vel *= 0.94; if (now - AT.idle > 5000) AT.spin += dt * 0.045; if (now - AT.painted > 4000) AT.paint(W); if (AT.mapped !== AT.tilt || !AT.mx) AT.map();
  var off = AT.off || (AT.off = R.mk(D, D, function () { })), o = off.getContext('2d'), img = AT.img || (AT.img = o.createImageData(D, D)), d = img.data, cl = AT.clouds(), tex = AT.tex, mk = AT.mask, sx = AT.spin / 6.28319 * K.GW, drift = now / 900, hr = K.hourOf(W.t), sunL = W.spawn.x / K.GW * 6.28319 + (12 - hr) / 24 * 6.28319 - AT.spin;
  for (var i = 0; i < D * D; i++) {
    var q = i * 4, ty = AT.my[i]; if (ty < 0) { var g = AT.rim[i]; d[q] = 110; d[q + 1] = 190; d[q + 2] = 230; d[q + 3] = g < 1.05 ? (1.05 - g) / 0.05 * 120 : 0; continue; }
    var tx = Math.floor(AT.mx[i] / 6.28319 * K.GW + sx) & 511, j = ty * K.GW + tx, c = cl[(ty >> 1) * 256 + ((tx + drift) >> 1 & 255)], r, gg, b;
    if (mk[j]) { var th = c > 165 ? (c - 165) / 230 : 0; r = tex[j * 3] * (1 - th) + 255 * th; gg = tex[j * 3 + 1] * (1 - th) + 255 * th; b = tex[j * 3 + 2] * (1 - th) + 255 * th; }
    else { var w = 0.52 + (c >> 4) * 0.032; r = 196 * w + 12; gg = 214 * w + 14; b = 230 * w + 18; }
    var li = K.clamp(AT.cl2[i] * Math.cos(AT.mx[i] - sunL) * 2.6 + 0.62, 0.3, 1), ed = 0.62 + 0.38 * Math.min(1, AT.rim[i] * 1.9);
    d[q] = r * li * ed; d[q + 1] = gg * li * ed; d[q + 2] = b * (0.18 + li * 0.82) * ed; d[q + 3] = 255;
  }
  o.putImageData(img, 0, 0);
  var dpr = Math.min(2, window.devicePixelRatio || 1), S = cv.clientWidth; if (cv.width !== Math.round(S * dpr)) cv.width = cv.height = Math.round(S * dpr);
  var c2 = cv.getContext('2d'), u = S / D; c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, S, S); c2.imageSmoothingEnabled = false;
  for (var s = 0; s < 70; s++) { c2.fillStyle = 'rgba(255,255,255,' + (0.2 + K.hash2(s, 3) * 0.5) + ')'; c2.fillRect(((K.hash2(s, 1) - AT.spin * 0.05) % 1 + 1) % 1 * S, K.hash2(s, 2) * S, s % 7 ? 1 : 2, s % 7 ? 1 : 2); }
  c2.drawImage(off, 0, 0, S, S); c2.textAlign = 'center'; c2.textBaseline = 'middle';
  var mark = function (x, y, fn) { var p = AT.project(x, y); if (p.z > 0.12) { c2.globalAlpha = Math.min(1, p.z * 3); fn(p.x * u, p.y * u); c2.globalAlpha = 1; } };
  for (var k in W.lmSeen) mark(k % W.w, (k / W.w) | 0, function (x, y) { c2.fillStyle = '#ffe9a0'; c2.beginPath(); c2.moveTo(x, y - 3.5); c2.lineTo(x + 3, y); c2.lineTo(x, y + 3.5); c2.lineTo(x - 3, y); c2.fill(); });
  c2.font = '700 12px "Pixelify Sans", monospace'; var used = [];
  var label = function (txt, x, y, col) { var hw = c2.measureText(txt).width / 2; if (used.some(function (r) { return Math.abs(r[0] - x) < r[2] + hw && Math.abs(r[1] - y) < 12; })) return; used.push([x, y, hw]); c2.lineWidth = 3; c2.strokeStyle = 'rgba(4,14,20,.75)'; c2.strokeText(txt, x, y); c2.fillStyle = col; c2.fillText(txt, x, y); };
  W.agents.forEach(function (a) { mark(a.x, a.y, function (x, y) { var pu = 3 + Math.sin(now / 300 + a.idn) * 0.7; c2.fillStyle = '#0a1a20'; c2.beginPath(); c2.arc(x + a.idn * 5 - 2.5, y, pu + 1.6, 0, 7); c2.fill(); c2.fillStyle = a.idn ? '#ff8fb0' : '#ffd25c'; c2.beginPath(); c2.arc(x + a.idn * 5 - 2.5, y, pu, 0, 7); c2.fill(); }); });
  mark(W.spawn.x, W.spawn.y - 9, function (x, y) { label('home', x, y - 8, '#ffe9c0'); });
  for (var id in W.been) if (W.been[id].n && W.lands[id]) { var L = W.lands[id]; mark(L.x, L.y, function (x, y) { label(W.been[id].n, x, y + 12, '#ffffff'); }); }
};
U.m_world = function () { AT.open(); };

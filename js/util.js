'use strict';
// Kith — shared helpers. Everything hangs off the global K so plain <script> files can share it.
var K = (typeof window !== 'undefined' ? window : globalThis).K = {};

K.DAY = 3600;          // ticks per game day (10 ticks = 1 real second at 1x)
K.SEASON_DAYS = 6;
K.SEASONS = ['spring', 'summer', 'autumn', 'winter'];

// ---- seeded random (mulberry32); state lives in K.rs so saves can resume it
K.rs = 12345;
K.rand = function () {
  var t = (K.rs = (K.rs + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
K.ri = function (a, b) { return a + Math.floor(K.rand() * (b - a + 1)); };
K.rf = function (a, b) { return a + K.rand() * (b - a); };
K.chance = function (p) { return K.rand() < p; };
K.pick = function (arr) { return arr[Math.floor(K.rand() * arr.length)]; };
K.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
K.lerp = function (a, b, t) { return a + (b - a) * t; };
K.dist = function (ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); };
K.shuffle = function (arr) {
  for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(K.rand() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
  return arr;
};
// weighted pick: items, weight fn
K.wpick = function (items, wf) {
  var tot = 0, ws = [];
  for (var i = 0; i < items.length; i++) { var w = Math.max(0, wf(items[i], i)); ws.push(w); tot += w; }
  if (tot <= 0) return null;
  var r = K.rand() * tot;
  for (i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
};
K.softmaxPick = function (items, sf, temp) {
  temp = temp || 1;
  var mx = -1e9, s = items.map(function (x) { var v = sf(x); if (v > mx) mx = v; return v; });
  return K.wpick(items, function (x, i) { return Math.exp((s[i] - mx) / temp); });
};
K.sigmoid = function (x) { return 1 / (1 + Math.exp(-x)); };

// ---- value noise
K.noiseSeed = 1;
K.hash2 = function (x, y) {
  var h = (x * 374761393 + y * 668265263 + K.noiseSeed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
K.noise = function (x, y) {
  var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  var s = function (t) { return t * t * (3 - 2 * t); };
  var a = K.hash2(xi, yi), b = K.hash2(xi + 1, yi), c = K.hash2(xi, yi + 1), d = K.hash2(xi + 1, yi + 1);
  var u = s(xf), v = s(yf);
  return K.lerp(K.lerp(a, b, u), K.lerp(c, d, u), v);
};
K.fbm = function (x, y) { return K.noise(x, y) * 0.55 + K.noise(x * 2.1, y * 2.1) * 0.3 + K.noise(x * 4.3, y * 4.3) * 0.15; };

K.cap = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
K.esc = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
};
K.fmtTime = function (t) {
  var d = (t % K.DAY) / K.DAY * 24, h = Math.floor(d), m = Math.floor((d - h) * 60 / 10) * 10;
  var ap = h < 12 ? 'am' : 'pm', hh = h % 12 || 12;
  return hh + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
};
K.dayOf = function (t) { return Math.floor(t / K.DAY) + 1; };
K.seasonOf = function (t) { return Math.floor((K.dayOf(t) - 1) / K.SEASON_DAYS) % 4; };
K.yearOf = function (t) { return Math.floor((K.dayOf(t) - 1) / (K.SEASON_DAYS * 4)) + 1; };
K.hourOf = function (t) { return (t % K.DAY) / K.DAY * 24; };
// 0 at night, 1 at noon
K.sunOf = function (t) {
  var h = K.hourOf(t);
  if (h < 5 || h > 21) return 0;
  if (h < 7) return (h - 5) / 2;
  if (h > 19) return (21 - h) / 2;
  return 1;
};
K.isNight = function (t) { var h = K.hourOf(t); return h < 6 || h >= 20.5; };
K.agoText = function (dt) {
  var days = dt / K.DAY;
  if (days < 0.04) return 'just now';
  if (days < 0.5) return 'earlier today';
  if (days < 1.5) return 'yesterday';
  return Math.round(days) + ' days ago';
};
K.listText = function (arr) {
  if (arr.length < 2) return arr.join('');
  return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
};
K.aOrAn = function (w) { return /^[aeiou]/i.test(w) ? 'an ' + w : 'a ' + w; };

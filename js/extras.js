'use strict';
// Kith — the extras: the sky's powers, sound, a camera that knows where to look, and little touches.

// ================= the sky's powers =================
var SKY = K.Sky = {};
SKY.POWERS = [
  { id: 'gift', name: 'A gift', icon: '🎁', note: 'Drop something for them', cd: 0 },
  { id: 'whisper', name: 'Whisper', icon: '💭', note: 'Put an idea in a head', cd: 0 },
  { id: 'rain', name: 'Rain', icon: '🌧', note: 'Water the plants', cd: 0.4 },
  { id: 'sun', name: 'Sunshine', icon: '☀️', note: 'Clear the sky', cd: 0.4 },
  { id: 'warm', name: 'Warm wind', icon: '🍃', note: 'Warm them through', cd: 0.5 },
  { id: 'rainbow', name: 'Rainbow', icon: '🌈', note: 'Something beautiful (day)', cd: 1 },
  { id: 'star', name: 'Falling star', icon: '🌠', note: 'Something to wish on (night)', cd: 1 },
  { id: 'bolt', name: 'Lightning', icon: '⚡', note: 'Tap a tree to strike it', cd: 1.5 }
];
SKY.ready = function (W, p) { W.cd = W.cd || {}; return !p.cd || !W.cd[p.id] || W.t >= W.cd[p.id]; };
SKY.left = function (W, p) { var s = (W.cd[p.id] - W.t) / K.DAY * 24; return s >= 1 ? Math.ceil(s) + 'h' : Math.ceil(s * 60) + 'm'; };
SKY.awake = function (W) { return W.agents.filter(function (a) { return !a.asleep && !a.down; }); };
SKY.react = function (W, a, emo, amt, thought, emote) {
  K.feel(a, emo, amt); a.sky.b = Math.min(1, a.sky.b + 0.04);
  if (thought) { a.thoughts.push({ t: W.t, text: thought, k: 'sky' }); if (a.thoughts.length > 80) a.thoughts.shift(); }
  a.emote = { k: emote || '!', t: W.t };
};
SKY.use = function (id) {
  var W = K.W, p = SKY.POWERS.filter(function (q) { return q.id === id; })[0];
  if (!SKY.ready(W, p)) return;
  var night = K.sunOf(W.t) < 0.25;
  var aw = SKY.awake(W);
  var done = true;
  if (id === 'gift') { K.UI.giftPicker(); return; }
  if (id === 'whisper') { SKY.pickPerson('Whisper to whom?', function (a) { K.UI.whisperPicker(a); }); return; }
  K.UI.closeOverlay();
  if (id === 'rain') {
    K.setWeather(W, 'rain', 700);
    K.log(W, 'The sky sends rain.', 'sky');
    aw.forEach(function (a) { SKY.react(W, a, 'wonder', 0.15, K.pick(['Rain, all of a sudden.', 'The sky is crying, or washing.', 'Water from above. The plants will drink.']), '?'); });
  } else if (id === 'sun') {
    K.setWeather(W, 'clear', 1400);
    K.log(W, 'The clouds part. Sunshine.', 'sky');
    aw.forEach(function (a) { SKY.react(W, a, 'joy', 0.2, K.pick(['The sun came out! It feels like someone smiled.', 'Warm light. Good.', 'The clouds just... went away.']), 'up'); });
  } else if (id === 'warm') {
    W.agents.forEach(function (a) { a.needs.warmth = Math.min(1, a.needs.warmth + 0.4); });
    K.log(W, 'A warm wind wraps around them.', 'sky');
    aw.forEach(function (a) { SKY.react(W, a, 'love', 0.1, K.pick(['A warm wind, like a breath.', 'Something held me. Warm.', 'The air is so soft.']), 'heart'); });
  } else if (id === 'rainbow') {
    if (night) { K.UI.toast('Rainbows need daylight.', 'sky'); return; }
    W.rainbow = W.t;
    K.log(W, 'A rainbow arches over them.', 'sky');
    aw.forEach(function (a) {
      SKY.react(W, a, 'wonder', 0.7, K.pick(['Colours! Across the whole sky!', 'Look at it... every colour at once.', 'The sky made a bridge of colours.']), 'spark');
      K.feel(a, 'joy', 0.4);
      K.remember(W, a, 'sky', 'A bow of every colour stood over us.', 0.8, 0.8, { subj: 'the rainbow', core: a.sky.b > 0.3 ? 1 : 0 });
    });
    SKY.together(W, aw, 'We stood and watched the colours together.');
  } else if (id === 'star') {
    if (!night) { K.UI.toast('Falling stars only show at night.', 'sky'); return; }
    W.star = { rt: Date.now(), x: Math.random(), y: Math.random() * 0.25 };
    K.log(W, 'A star falls across the sky.', 'sky');
    aw.forEach(function (a) {
      SKY.react(W, a, 'wonder', 0.8, K.pick(['A light fell out of the sky!', 'A star moved! Where did it go?', 'I want... something. I don\'t know what.']), 'spark');
      var unknown = Object.keys(K.RID).filter(function (rid) { return !a.recipes[rid]; });
      for (var i = 0; i < 6 && unknown.length; i++) {
        var rid = K.pick(unknown), ids = K.exampleIds(a, K.RID[rid]);
        if (ids && ids.every(function (x) { return x; })) { a.ideas.push({ ids: ids, why: 'a falling star', str: 1.4, t: W.t }); break; }
      }
    });
    if (!aw.length) K.UI.toast('They are both asleep. No one saw it.', 'sky');
    SKY.together(W, aw, 'We saw a star fall, together, in the dark.');
  } else if (id === 'bolt') {
    K.UI.mode = { k: 'bolt' }; $('bannerText').textContent = 'Tap a tree to strike'; $('banner').hidden = false;
    done = false;
  }
  if (done) { W.cd[id] = W.t + p.cd * K.DAY; if (K.Snd) K.Snd.cue(id); }
  K.Main.dirty = true;
};
SKY.together = function (W, aw, text) {
  if (aw.length < 2 || K.dist(aw[0].x, aw[0].y, aw[1].x, aw[1].y) > 8) return;
  aw.forEach(function (a) { a.om.aff = K.clamp(a.om.aff + 0.04, -1, 1); K.remember(W, a, 'together', text, 0.8, 0.8, { subj: 'that moment together' }); });
};
SKY.strike = function (W, x, y) {
  var best = null, bd = 3;
  for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
    var o = K.objAt(W, x + dx, y + dy);
    if (o && (o.k === 'tree_oak' || o.k === 'tree_pine' || o.k === 'tree_fruit')) { var d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = [x + dx, y + dy]; } }
  }
  if (!best) { K.UI.toast('Lightning needs a tree to strike.', 'sky'); return false; }
  var i = best[1] * W.w + best[0], old = W.obj[i].k;
  W.obj[i] = { k: 'burning', n: 4, f: 0, v: old, life: 700, age: 0 };
  K.fx(W, 'flash', best[0], best[1]);
  K.event(W, 'lightning', best[0], best[1], {});
  K.log(W, 'Lightning from the sky strikes a tree. It burns.', 'sky');
  W.cd.bolt = W.t + 1.5 * K.DAY;
  if (K.Snd) K.Snd.cue('bolt');
  if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate([40, 30, 80]); } catch (e) { }
  return true;
};
SKY.pat = function (W, a) {
  if (a.down) return;
  var n = (a._pats = (a._pats || 0) + 1);
  if (a.asleep) { K.feel(a, 'love', 0.05); a.emote = { k: 'heart', t: W.t }; if (K.Snd) K.Snd.cue('pat'); return; }
  K.feel(a, 'joy', 0.25 / Math.sqrt(n)); a.needs.fun = Math.min(1, a.needs.fun + 0.06); a.sky.b = Math.min(1, a.sky.b + 0.02);
  a.emote = { k: n % 3 === 0 ? 'note' : 'heart', t: W.t };
  if (n === 1 || n % 4 === 0) { a.thoughts.push({ t: W.t, text: K.pick(['Something warm, like a hand on my head.', 'Hee! Who did that?', 'I felt... held. By nothing.', 'The air tickles.']), k: 'sky' }); }
  if (K.Snd) K.Snd.cue('pat');
  if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(15); } catch (e) { }
};
SKY.pickPerson = function (title, cb) {
  var W = K.W;
  K.UI.overlay(title, '<div class="grid">' + W.agents.map(function (a) { return '<button class="pick" data-i="' + a.idn + '"><canvas width="32" height="32" style="width:40px;height:40px;image-rendering:pixelated"></canvas>' + K.esc(K.nameOf(W, a)) + '</button>'; }).join('') + '</div>');
  $('ovBody').querySelectorAll('.pick').forEach(function (b) { R.portrait(W.agents[+b.dataset.i], b.querySelector('canvas')); b.onclick = function () { cb(W.agents[+b.dataset.i]); }; });
};
SKY.open = function () {
  var W = K.W;
  var h = '<p class="muted">You are the sky. They can\'t see you, but they notice what you do. If they start to believe in you, they may begin leaving you gifts.</p>', tip = K.Show.hint(W); K.Show.sawSky = performance.now();
  if (tip) h += '<button class="tip" id="skyTip"><b>Right now</b>' + K.esc(tip.text) + '</button>';
  h += '<div class="grid sky">';
  h += SKY.POWERS.map(function (p) {
    var ok = SKY.ready(W, p), extra = p.id === 'gift' ? ' (' + W.gifts + ')' : '';
    return '<button class="pick" data-p="' + p.id + '"' + (ok && !(p.id === 'gift' && W.gifts <= 0) ? '' : ' disabled') + '><span class="em">' + p.icon + '</span><b>' + p.name + extra + '</b><small>' + (ok ? p.note : 'ready in ' + SKY.left(W, p)) + '</small></button>';
  }).join('') + '</div>';
  h += '<p style="margin-top:12px"><button class="btn" id="skySpeak" style="width:100%">🗣 Speak to them</button></p>';
  K.UI.overlay('The sky', h);
  $('ovBody').querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { SKY.use(b.dataset.p); }; });
  if (tip) $('skyTip').onclick = function () { SKY.use(tip.id); };
  if ($('skySpeak')) $('skySpeak').onclick = function () { SKY.pickPerson('Speak to whom?', function (a) { K.UI.talkBox(a); }); };
};

// ================= sound (all made in code, no files) =================
var SND = K.Snd = { on: true, ctx: null, vol: 0.5 };
try { SND.on = localStorage.getItem('kith.sound') !== '0'; } catch (e) { }
SND.init = function () {
  if (SND.ctx || !SND.on) { if (SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume(); return; }
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  var c = SND.ctx = new AC();
  SND.master = c.createGain(); SND.master.gain.value = SND.vol;
  SND.comp = c.createDynamicsCompressor(); SND.comp.threshold.value = -14; SND.comp.ratio.value = 6; // keeps loud moments from clipping into crackle
  SND.master.connect(SND.comp); SND.comp.connect(c.destination);
  // noise beds: 8 seconds long, with the end blended into the start so the loop has no click
  var len = c.sampleRate * 8, fade = c.sampleRate * 0.5;
  var seamless = function (d) {
    for (var i = 0; i < fade; i++) { var k = i / fade; d[i] = d[i] * k + d[len - fade + i] * (1 - k); }
    var out = new Float32Array(len - fade); out.set(d.subarray(0, len - fade)); return out;
  };
  var make = function (fill) {
    var raw = new Float32Array(len); fill(raw);
    var d = seamless(raw), b = c.createBuffer(1, d.length, c.sampleRate); b.getChannelData(0).set(d); return b;
  };
  SND.brown = make(function (d) { var last = 0; for (var i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } });
  SND.pink = make(function (d) { var b0 = 0, b1 = 0, b2 = 0; for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; } });
  // the sea, rain and wind: soft filtered noise, never harsh
  SND.sea = SND.loop(SND.brown, 'lowpass', 380, 0);
  SND.rain = SND.loop(SND.pink, 'bandpass', 1300, 0); SND.rain.f.Q.value = 0.5;
  SND.wind = SND.loop(SND.pink, 'lowpass', 500, 0);
};
SND.loop = function (buf, type, f, g) {
  var c = SND.ctx, s = c.createBufferSource(); s.buffer = buf; s.loop = true;
  var fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f;
  var gn = c.createGain(); gn.gain.value = g;
  s.connect(fl); fl.connect(gn); gn.connect(SND.master); s.start();
  return { g: gn, f: fl };
};
SND.set = function (on) {
  SND.on = on; try { localStorage.setItem('kith.sound', on ? '1' : '0'); } catch (e) { }
  if (on) { SND.init(); if (SND.ctx) SND.ctx.resume(); } else if (SND.ctx) SND.ctx.suspend();
  var b = $('sndBtn'); if (b) { b.textContent = on ? '♪' : '×♪'; b.setAttribute('aria-label', on ? 'Sound on' : 'Sound off'); b.classList.toggle('off', !on); }
};
SND.tone = function (f, t0, dur, type, vol, f2) {
  var c = SND.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(SND.master); o.start(t0); o.stop(t0 + dur + 0.05);
};
SND.ok = function () { return SND.on && SND.ctx && SND.ctx.state === 'running'; };
// little voices: each syllable a soft blip, pitch and lilt per person
SND.babble = function (a, text) {
  if (!SND.ok()) return;
  var syl = Math.min(10, Math.max(1, (text.match(/[aeiouy]+/gi) || []).length));
  var base = a.look.fem ? 330 : 205, c = SND.ctx, t = c.currentTime + 0.02;
  var q = /\?$/.test(text), ex = /!$/.test(text);
  for (var i = 0; i < syl; i++) {
    var lift = q ? i / syl * 0.35 : ex ? 0.2 : -i / syl * 0.15;
    var f = base * (1 + lift + (K.hash2(i, text.length) - 0.5) * 0.25);
    SND.tone(f, t, 0.09, 'triangle', 0.09, f * 0.93);
    t += 0.1 + K.hash2(text.length, i) * 0.05;
  }
};
SND.cue = function (k) {
  if (!SND.ok()) return;
  var c = SND.ctx, t = c.currentTime + 0.01;
  var arp = function (ns, step, type, vol) { ns.forEach(function (n, i) { SND.tone(n, t + i * step, 0.5, type || 'sine', vol || 0.07); }); };
  if (k === 'discovery') arp([523, 659, 784, 1047], 0.09, 'sine', 0.07);
  else if (k === 'build') arp([392, 523, 659], 0.11, 'triangle', 0.06);
  else if (k === 'love' || k === 'gift') arp([659, 784, 988], 0.12, 'sine', 0.06);
  else if (k === 'name' || k === 'words') arp([440, 554, 659, 880], 0.13, 'triangle', 0.06);
  else if (k === 'sky' || k === 'warm' || k === 'sun' || k === 'rain') arp([784, 1175, 1568], 0.07, 'sine', 0.04);
  else if (k === 'rainbow' || k === 'star') arp([523, 659, 784, 988, 1175, 1568], 0.08, 'sine', 0.05);
  else if (k === 'pat') SND.tone(880, t, 0.15, 'sine', 0.05, 1320);
  else if (k === 'tap') SND.tone(1200, t, 0.04, 'sine', 0.025);
  else if (k === 'bolt') { var s = c.createBufferSource(); s.buffer = SND.brown; var g = c.createGain(); g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2); s.connect(g); g.connect(SND.master); s.start(t); s.stop(t + 2.3); }
};
SND.lastAmb = 0;
SND.ambient = function (W) {
  if (!SND.ok()) return;
  var c = SND.ctx, now = c.currentTime, wk = W.weather.k, sun = K.sunOf(W.t), z = R.cam.z;
  var closeness = K.clamp((z - 1.2) / 4, 0.3, 1);
  var seaNear = 0;
  var cx = Math.round(R.cam.x), cy = Math.round(R.cam.y);
  for (var dy = -6; dy <= 6; dy += 2) for (var dx = -6; dx <= 6; dx += 2) if (K.isSea(W, cx + dx, cy + dy)) seaNear++;
  var sea = Math.min(1, seaNear / 20) * 0.24;
  var swell = 0.55 + 0.45 * Math.pow(Math.sin(now / 2.6) * 0.5 + 0.5, 2); // waves come in and draw back
  SND.sea.g.gain.setTargetAtTime(sea * swell, now, 0.6);
  SND.rain.g.gain.setTargetAtTime(wk === 'rain' ? 0.06 : wk === 'storm' ? 0.1 : 0, now, 1);
  SND.wind.g.gain.setTargetAtTime(wk === 'storm' ? 0.14 : wk === 'snow' ? 0.06 : 0, now, 1); // calm days are quiet
  SND.wind.f.frequency.setTargetAtTime(400 + Math.sin(now / 2.3) * 200, now, 0.5);
  if (now - SND.lastAmb < 0.25) return;
  SND.lastAmb = now;
  if (wk === 'clear' || wk === 'cloudy') {
    if (sun > 0.5 && Math.random() < 0.12 * closeness) { // a bird
      var f = 2200 + Math.random() * 1600, n = 1 + Math.floor(Math.random() * 3);
      for (var i = 0; i < n; i++) SND.tone(f, now + i * 0.12, 0.08, 'sine', 0.018, f * (Math.random() < 0.5 ? 1.3 : 0.75));
    }
    if (sun < 0.25 && K.seasonOf(W.t) !== 3 && Math.random() < 0.3) { // crickets
      for (var j = 0; j < 3; j++) SND.tone(4200, now + j * 0.06, 0.035, 'sine', 0.007);
    }
  }
  // a fire in view crackles
  var fire = W.structs.some(function (s) { return K.isLit(s) && Math.abs(s.x - R.cam.x) < 8 && Math.abs(s.y - R.cam.y) < 10; });
  if (fire && Math.random() < 0.6) for (var k2 = 0; k2 < 2; k2++) SND.tone(90 + Math.random() * 140, now + Math.random() * 0.2, 0.035, 'triangle', 0.025 * closeness);
};
document.addEventListener('visibilitychange', function () { if (!SND.ctx) return; if (document.hidden) SND.ctx.suspend(); else if (SND.on) SND.ctx.resume(); });

// ================= first-time hints =================
K.Hints = {
  steps: [
    ['Drag to look around. Pinch to zoom.', 'center'],
    ['Tap a person, or a card, to look inside their mind.', 'cards'],
    ['Tap ✦ to be the sky: gifts, rain, falling stars, and more.', 'sky'],
    ['Press and hold a person to give them a pat.', 'center'],
    ['Hold the ground until the ring fills to guide whoever you tapped last over there.', 'center'],
    ['Tap 🌍 to see the whole round world. Cloud hides what nobody has seen yet.', 'sky'],
    ['A day takes 6 minutes. Use 10× or 30× to watch the seasons go by.', 'center']
  ],
  show: function () {
    try { if (localStorage.getItem('kith.hints') === 'done') return; } catch (e) { }
    var i = 0, el = $('hint');
    var next = function () {
      if (i >= K.Hints.steps.length) { el.hidden = true; try { localStorage.setItem('kith.hints', 'done'); } catch (e) { } return; }
      var s = K.Hints.steps[i++];
      el.querySelector('span').textContent = s[0];
      el.className = 'hint at-' + s[1]; el.hidden = false;
    };
    el.querySelector('button').onclick = next;
    setTimeout(next, 1200);
  }
};

// ================= install card (works for any browser; hidden once installed) =================
var GA = K.GetApp = { deferred: null, mode: '' };
GA.UA = navigator.userAgent;
GA.installed = function () { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; };
GA.inClaude = function () { return /claude|anthropic|claudeusercontent/.test(location.hostname) || location.protocol !== 'https:'; };
GA.ios = /iphone|ipad|ipod/i.test(GA.UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
GA.android = /android/i.test(GA.UA);
GA.inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|Twitter|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Pinterest|GSA\/|; wv\)/i.test(GA.UA);
GA.iosSafari = GA.ios && !GA.inApp && /Safari/i.test(GA.UA) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(GA.UA);
GA.can = function () { return !GA.installed() && !GA.inClaude(); };
GA.home = function () { return location.origin + location.pathname; };
// what the card says and does, for this browser
GA.content = function () {
  if (GA.deferred) return { mode: 'prompt', btn: '📲 Install Kith', txt: 'Full screen, works offline, one tap from your home screen.' };
  if (GA.inApp && GA.android) return { mode: 'intent', btn: '🌐 Open in my browser', txt: 'This app\'s built-in browser can\'t install. Open Kith in your normal browser, then tap Install.' };
  if (GA.inApp && GA.ios) return { mode: 'safari', btn: '🧭 Open in Safari', txt: 'This app\'s built-in browser can\'t install. Tap below to open Safari. If nothing happens, tap <b>•••</b> or <b>⬆︎</b> and choose <b>Open in Safari</b>.' };
  if (GA.ios) return { mode: 'steps', txt: '1. Tap <b>Share ⬆︎</b> ' + (GA.iosSafari ? 'at the bottom of Safari' : '(top or bottom of your browser)') + '<br>2. Scroll and tap <b>Add to Home Screen ⊞</b><br>3. Tap <b>Add</b>. Done! 🎉' };
  if (GA.android) return { mode: 'steps', txt: '1. Tap the <b>⋮</b> menu (top right)<br>2. Tap <b>Install app</b> or <b>Add to Home screen</b><br>3. Tap <b>Install</b>. Done! 🎉' };
  return { mode: 'steps', txt: 'Use your browser menu and choose <b>Install Kith</b>, or open this link on your phone.' };
};
GA.render = function () {
  var c = GA.content(), btn = $('getAppBtn'), txt = $('getAppText'); if (!btn) return;
  GA.mode = c.mode; txt.innerHTML = c.txt;
  btn.hidden = !c.btn; if (c.btn) btn.textContent = c.btn;
};
GA.show = function (force) {
  var el = $('getApp'); if (!el || !GA.can()) return;
  var snoozed = false; try { snoozed = Date.now() < +(localStorage.getItem('kith.getapp.snooze') || 0); } catch (e) { }
  if (snoozed && !force) return;
  GA.render(); el.hidden = false;
};
GA.hide = function () { var el = $('getApp'); if (el) el.hidden = true; };
GA.go = function () {
  if (GA.mode === 'prompt' && GA.deferred) {
    var d = GA.deferred; d.prompt();
    d.userChoice.then(function (ch) { GA.deferred = null; if (ch && ch.outcome === 'accepted') { GA.hide(); var c = $('getAppChip'); if (c) c.hidden = true; } else GA.render(); }).catch(function () { });
    return;
  }
  if (GA.mode === 'intent') { var u = new URL(GA.home()); location.href = 'intent://' + u.host + u.pathname + u.search + '#Intent;scheme=https;S.browser_fallback_url=' + encodeURIComponent(u.toString()) + ';end'; return; }
  if (GA.mode === 'safari') { location.href = 'x-safari-' + GA.home(); }
};
GA.install = GA.go;
GA.menuEntry = function () { return GA.can() ? '<button data-m="getapp">📲 Get the app<small>Put Kith on your home screen</small></button>' : ''; };
GA.open = function () {
  var c = GA.content(); GA.mode = c.mode;
  K.UI.overlay('Get the app', '<div class="rec"><img alt="" src="icon-192.png" style="width:48px;height:48px;border-radius:12px"><div>Kith on your home screen<small>Opens full screen and plays offline. Your island stays on this phone.</small></div></div><p class="gaSteps">' + c.txt + '</p>' + (c.btn ? '<button class="btn main" id="gaOvBtn" style="width:100%">' + c.btn + '</button>' : ''));
  if ($('gaOvBtn')) $('gaOvBtn').onclick = GA.go;
};
GA.boot = function () {
  if (!GA.can()) return;
  var chip = $('getAppChip'); if (chip) { chip.hidden = false; chip.onclick = function () { GA.show(true); }; }
  setTimeout(function () { GA.show(); }, GA.inApp ? 600 : 2000);
};
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); GA.deferred = e; var el = $('getApp'); if (el && !el.hidden) GA.render(); });
window.addEventListener('appinstalled', function () { GA.deferred = null; GA.hide(); var c = $('getAppChip'); if (c) c.hidden = true; });

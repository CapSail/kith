'use strict';
// Kith — a language that grows between two people. Nobody starts with words.
// Each person keeps a lexicon: concept -> [[word, strength]...]. Talking is a naming game:
// a speaker uses their best word (or makes one up); a listener who can tell what is meant
// adopts or reinforces it. Words only carry information once both people share them.

K.CONS = ['p', 't', 'k', 'm', 'n', 'l', 'r', 's', 'v', 'h', 'b', 'd', 'g', 'w', 'y', 'f', 'z', 'sh'];
K.VOWS = ['a', 'e', 'i', 'o', 'u', 'a', 'o', 'ai', 'ei', 'ou'];
K.GLOSS = {
  good: 'good', bad: 'bad', sick: 'sick', want: 'want', give: 'give', look: 'look', come: 'come', yes: 'yes', no: 'no', hello: 'hello',
  me: 'me', you: 'you', happy: 'happy', sad: 'sad', cold: 'cold', tired: 'tired', hungry: 'hungry', thirsty: 'thirsty', love: 'love',
  scared: 'scared', where: 'where?', thanks: 'thank you', sorry: 'sorry', pretty: 'pretty', sky: 'sky', night: 'night', water: 'water',
  sleep: 'sleep', fire: 'fire', there: 'there', many: 'many', new: 'new', make: 'make', together: 'together', hurt: 'hurt', salty: 'salty',
  wonder: 'wow', angry: 'angry', proud: 'proud', grow: 'grow', island: 'island', home: 'home', rain: 'rain', play: 'play', eat: 'eat'
};
K.glossOf = function (W, c) {
  if (K.GLOSS[c]) return K.GLOSS[c];
  if (K.ITEMS[c]) return K.ITEMS[c].name;
  if (c.indexOf('z_') === 0) return 'the ' + c.slice(2);
  if (c.indexOf('s_') === 0) return K.STRUCTS[c.slice(2)] ? K.STRUCTS[c.slice(2)].name : c.slice(2);
  if (c.indexOf('o_') === 0) return K.OBJ_NAMES[c.slice(2)] || c.slice(2);
  if (c === 'p0' || c === 'p1') { var a = W.agents[+c[1]]; return a ? K.nameOf(W, a) : c; }
  return c;
};

K.langStyle = function () {
  var cons = K.shuffle(K.CONS.slice()).slice(0, K.ri(7, 10));
  var vows = K.shuffle(K.VOWS.slice()).slice(0, K.ri(3, 5));
  return { c: cons, v: vows, closed: K.rf(0.1, 0.45), redup: K.rf(0.05, 0.25) };
};
K.inventWord = function (a, concept) {
  var st = a.lstyle, syl = K.ITEMS[concept] || concept.indexOf('z_') === 0 ? K.ri(2, 3) : K.ri(1, 2);
  if (concept === 'p0' || concept === 'p1') syl = 2;
  if (K.GLOSS[concept] && concept.length <= 4) syl = 1;
  var w = '';
  var mk = function () { var s = K.pick(st.c) + K.pick(st.v); if (K.chance(st.closed)) s += K.pick(['n', 'm', 'l', 'r', 's', 'k']); return s; };
  if (K.chance(st.redup) && syl >= 2) { var s1 = mk(); w = s1 + s1; }
  else for (var i = 0; i < syl; i++) w += mk();
  return w.slice(0, 9);
};
K.lexTop = function (a, c) {
  var e = a.lex[c]; if (!e || !e.length) return null;
  var best = e[0];
  for (var i = 1; i < e.length; i++) if (e[i][1] > best[1]) best = e[i];
  return best;
};
K.wordFor = function (W, a, c) {
  var top = K.lexTop(a, c);
  if (top) return top[0];
  var w = K.inventWord(a, c);
  a.lex[c] = [[w, 0.5]];
  return w;
};
K.decode = function (a, word) {
  var best = null, bs = 0;
  for (var c in a.lex) {
    var e = a.lex[c];
    for (var i = 0; i < e.length; i++) if (e[i][0] === word && e[i][1] > bs) { bs = e[i][1]; best = c; }
  }
  return best;
};
K.lexAdd = function (a, c, word, amt) {
  var e = a.lex[c] || (a.lex[c] = []);
  for (var i = 0; i < e.length; i++) if (e[i][0] === word) { e[i][1] = Math.min(1, e[i][1] + amt); return; }
  e.push([word, Math.min(1, 0.25 + amt)]);
};
K.lexPrune = function (a, c, keep) {
  var e = a.lex[c]; if (!e) return;
  for (var i = e.length - 1; i >= 0; i--) {
    if (e[i][0] !== keep) { e[i][1] -= 0.12; if (e[i][1] <= 0.04) e.splice(i, 1); }
  }
};
// A listener hears a word for a concept. ctx: can the listener tell what is meant?
// Returns true if the listener understood.
K.hearWord = function (W, sp, ls, c, word, ctx) {
  var decoded = K.decode(ls, word);
  var understood = decoded === c;
  if (ctx) {
    var mine = K.lexTop(ls, c);
    var slow = (c === 'p0' || c === 'p1') ? 0.35 : 1;
    if (mine && mine[0] === word) {
      K.lexAdd(ls, c, word, 0.15 * slow); K.lexPrune(ls, c, word);
      K.lexAdd(sp, c, word, 0.1 * slow); K.lexPrune(sp, c, word);
    } else {
      var learn = (0.25 + ls.traits.agree * 0.15 + ls.om.trust * 0.1) * slow;
      var had = !!mine;
      K.lexAdd(ls, c, word, learn);
      if (!had && K.chance(0.5)) K.noteNewWord(W, ls, c, word);
      // the speaker notices a mismatch and may soften their own word
      if (mine && K.chance(0.3 + sp.traits.agree * 0.3)) K.lexAdd(sp, c, mine[0], 0.12);
    }
    understood = true;
  } else if (understood) {
    K.lexAdd(ls, c, word, 0.05);
  }
  return understood;
};
K.noteNewWord = function (W, a, c, word) {
  a.newWords = (a.newWords || 0) + 1;
  if (K.chance(0.35)) K.think(a, 'new_word', { w: word, x: K.glossOf(W, c) });
};
K.sharedWords = function (W) {
  var a = W.agents[0], b = W.agents[1]; if (!a || !b) return [];
  var out = [];
  for (var c in a.lex) {
    var ta = K.lexTop(a, c), tb = K.lexTop(b, c);
    if (ta && tb && ta[0] === tb[0] && ta[1] > 0.45 && tb[1] > 0.45) out.push({ c: c, w: ta[0] });
  }
  return out;
};
// Say a list of concepts to a listener. ctxFn(concept) says whether the listener can see what is meant.
K.utter = function (W, sp, ls, concepts, ctxFn, tone) {
  var words = [], gloss = [], got = 0, ok = {};
  concepts.forEach(function (c) {
    var w = K.wordFor(W, sp, c);
    words.push(w); gloss.push(K.glossOf(W, c));
    if (ls && K.hearWord(W, sp, ls, c, w, ctxFn ? ctxFn(c) : false)) { got++; ok[c] = true; }
  });
  var punct = tone === '?' ? '?' : tone === '!' ? '!' : '.';
  var text = words.join(' ');
  text = text.charAt(0).toUpperCase() + text.slice(1) + punct;
  sp.say = { text: text, gloss: gloss.join(' · '), t: W.t, to: ls ? ls.idn : -1 };
  sp.stats.words++;
  var frac = concepts.length ? got / concepts.length : 0;
  if (ls) {
    ls.heard = { text: text, from: sp.idn, frac: frac, t: W.t };
    K.checkNames(W);
  }
  return { frac: frac, ok: ok };
};
// When both use the same word for each other, those become their names.
K.checkNames = function (W) {
  W.names = W.names || {};
  W.agents.forEach(function (a) {
    if (W.names[a.id]) return;
    var other = W.agents[1 - a.idn];
    var ta = K.lexTop(a, a.id), tb = K.lexTop(other, a.id);
    if (ta && tb && ta[0] === tb[0] && ta[1] > 0.85 && tb[1] > 0.85) {
      W.names[a.id] = K.cap(ta[0]);
      K.log(W, K.nameOf(W, a) + ' has a name in their own language now: ' + W.names[a.id] + '. ' + K.nameOf(W, other) + ' calls ' + (a.look.fem ? 'her' : 'him') + ' that.', 'name', a.idn);
      K.remember(W, a, 'name', 'They call me ' + W.names[a.id] + ' now. It is my name.', 0.7, 0.9, { core: 1 });
      K.remember(W, other, 'name', 'I call them ' + W.names[a.id] + '. They answer to it.', 0.5, 0.8, { core: 1 });
      K.think(a, 'named', { n: W.names[a.id] });
      if (K.onBig) K.onBig('name', a);
    }
  });
};
// On screen they are always Adam and Eve; the name they give each other in their own words is K.ownName.
K.nameOf = function (W, a) { return a.tempName; };
K.ownName = function (W, a) { return W.names && W.names[a.id]; };

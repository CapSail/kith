'use strict';
// Kith — every thing in the world: items, where they come from, and how they combine.

K.ITEMS = {};
function I(id, name, tags, o) {
  o = o || {};
  var d = { id: id, name: name, tags: tags.split(' ').filter(Boolean), icon: o.icon || ['blob', '#888'] };
  for (var k in o) if (k !== 'icon') d[k] = o[k];
  K.ITEMS[id] = d;
}
// icon: [shape, colour, colour2]
// --- raw nature
I('stick', 'stick', 'wood long fuel flammable', { icon: ['stick', '#9a6b3f'], val: 1 });
I('log', 'log', 'wood long heavy fuel flammable', { icon: ['log', '#7a4f2a'], val: 3 });
I('stone', 'stone', 'stone hard hammer heavy', { icon: ['stone', '#9aa0a6'], val: 1 });
I('flint', 'flint', 'stone hard knappable', { icon: ['stone', '#3f4652', '#8a94a3'], val: 2 });
I('obsidian', 'obsidian', 'stone hard knappable shiny', { icon: ['stone', '#1d1230', '#7d5bb8'], val: 4 });
I('grass', 'dry grass', 'fiber tinder flammable soft', { icon: ['fiber', '#d2bd5e'], val: 1 });
I('reed', 'reed', 'fiber long hollow flexible', { icon: ['reed', '#8fae5a'], val: 1 });
I('vine', 'vine', 'fiber binding flexible', { icon: ['vine', '#4f8a3a'], val: 1 });
I('bark', 'bark', 'fiber tinder flammable', { icon: ['bark', '#7b5a3c'], val: 1 });
I('leaf', 'big leaf', 'leaf soft flat', { icon: ['leaf', '#5f9e4a'], val: 1 });
I('resin', 'pine resin', 'binding sticky flammable', { icon: ['drop', '#e0a030'], val: 2 });
I('clay', 'clay', 'clay moldable wet', { icon: ['lump', '#b5764e'], val: 1 });
I('sand', 'sand', 'sand', { icon: ['pile', '#e2cf8f'], val: 0 });
I('shell', 'shell', 'shell hard decor', { icon: ['shell', '#f3d9cb', '#d99a8a'], val: 1 });
I('feather', 'feather', 'feather soft decor', { icon: ['feather', '#eeeef6'], val: 1 });
I('pearl', 'pearl', 'decor shiny', { icon: ['bead', '#f7f2ff'], val: 6 });
I('flower', 'flower', 'flower decor dye soft', { icon: ['flower', '#e8607e', '#ffd45c'], val: 1 });
I('berry_red', 'red berries', 'food berry fruit seed', { icon: ['berry', '#d6303b'], food: .16, water: .05, joy: .3 });
I('berry_blue', 'blue berries', 'food berry fruit seed', { icon: ['berry', '#4a63db'], food: .16, water: .05, joy: .3 });
I('berry_gold', 'gold berries', 'food berry fruit seed', { icon: ['berry', '#e9b627'], food: .16, water: .05, joy: .3 });
I('apple', 'apple', 'food fruit seed cookable', { icon: ['apple', '#d9433b'], food: .24, water: .06, joy: .4, cooks: 'apple_baked' });
I('coconut', 'coconut', 'food fruit hard', { icon: ['apple', '#7a5232'], food: .2, water: .3, joy: .5 });
I('pine_nut', 'pine nuts', 'food cookable', { icon: ['nut', '#c9a468'], food: .1, joy: .15, cooks: 'nut_roasted' });
I('nut', 'hazelnuts', 'food seed cookable', { icon: ['nut', '#a8763e'], food: .1, joy: .2, cooks: 'nut_roasted' });
I('mushroom', 'brown mushroom', 'food cookable fungus', { icon: ['mush', '#a67c52', '#e9d8b8'], food: .1, joy: .1, cooks: 'mushroom_cooked', spoil: 2.5 });
I('mushroom_spot', 'spotted mushroom', 'food cookable fungus', { icon: ['mush', '#c8372d', '#ffffff'], food: .1, joy: .1, tox: .85, cooks: 'mushroom_spot_cooked', spoil: 2.5 });
I('herb_mint', 'mint', 'herb food', { icon: ['herb', '#5fc48a'], food: .02, joy: .35 });
I('herb_yarrow', 'yarrow', 'herb medicine', { icon: ['herb', '#d8e0a0', '#f4f4e4'], food: .01, joy: -.1 });
I('grain', 'wild grain', 'seed grain food', { icon: ['grain', '#e0bf5a'], food: .04, joy: 0 });
I('egg', 'egg', 'food cookable', { icon: ['egg', '#f2ead8'], food: .12, joy: .2, tox: .15, cooks: 'egg_cooked', spoil: 3 });
I('honey', 'honeycomb', 'food sweet sticky binding', { icon: ['drop', '#f2b12c', '#ffe08a'], food: .14, joy: .95, val: 4 });
I('fish_raw', 'raw fish', 'food fish cookable', { icon: ['fish', '#7fa6b8'], food: .1, joy: 0, tox: .25, cooks: 'fish_cooked', spoil: 1.3 });
I('crab', 'crab', 'food cookable', { icon: ['crab', '#d4553a'], food: .07, joy: 0, tox: .2, cooks: 'crab_cooked', spoil: 1.3 });
I('meat_raw', 'raw meat', 'food meat cookable', { icon: ['meat', '#c4404a'], food: .12, joy: -.1, tox: .35, cooks: 'meat_cooked', spoil: 1.2 });
I('hide', 'rabbit hide', 'hide soft', { icon: ['hide', '#b08a62'], val: 2 });
I('bone', 'bone', 'bone hard', { icon: ['bone', '#efe6cf'], val: 1 });
I('seaweed', 'seaweed', 'food plant', { icon: ['vine', '#3e6b45'], food: .09, water: -.03, joy: -.3, spoil: 2 });
I('glowcap', 'glowcap', 'fungus glow decor', { icon: ['mush', '#4ce0c8', '#d8fff6'], food: .04, tox: .3, val: 5 });
I('copper_ore', 'green-veined rock', 'ore stone heavy', { icon: ['stone', '#6b6f63', '#3fbf8f'], val: 3 });
I('ember', 'ember', 'hot fire', { icon: ['ember', '#ff6a2a', '#ffd25c'], spoil: .12 });
I('charcoal', 'charcoal', 'fuel dye', { icon: ['lump', '#2b2b2e'], val: 2 });
I('relic', 'old carved thing', 'decor shiny mystery', { icon: ['relic', '#5fae9c', '#c9a35a'], val: 9 });
// --- water
I('pot_water', 'pot of water', 'drink container', { icon: ['pot', '#b0603a', '#5fb5e0'], water: .6, leaves: 'pot' });
I('bowl_water', 'bowl of water', 'drink container', { icon: ['bowl', '#8a5a33', '#5fb5e0'], water: .4, leaves: 'bowl' });
I('pot_seawater', 'pot of seawater', 'seawater container', { icon: ['pot', '#b0603a', '#3f8fb0'], water: -.2, leaves: 'pot' });
// --- made things
I('sharp_flint', 'sharp flint', 'stone sharp blade cut', { icon: ['blade', '#5a6270', '#c3cad4'], tool: { cut: 1 }, val: 3 });
I('obsidian_blade', 'obsidian blade', 'sharp blade cut shiny', { icon: ['blade', '#24163a', '#9b7fe0'], tool: { cut: 1.7 }, val: 6 });
I('cordage', 'cordage', 'binding fiber', { icon: ['rope', '#c9a66b'], val: 2 });
I('rope', 'rope', 'binding rope long', { icon: ['rope', '#a9844a', '#7a5a30'], val: 4 });
I('pointed_stick', 'digging stick', 'tool dig long wood', { icon: ['stick', '#a77746', '#e6cf9a'], tool: { dig: 1, hunt: .35, fish: .3 }, val: 2 });
I('stone_axe', 'stone axe', 'tool chop cut hammer', { icon: ['axe', '#7a5a3a', '#8b929c'], tool: { chop: 1, cut: .8 }, val: 6 });
I('spear', 'spear', 'tool hunt fish long', { icon: ['spear', '#8a6a42', '#8b929c'], tool: { hunt: 1, fish: .8 }, val: 5 });
I('fire_drill', 'fire drill', 'tool firestarter', { icon: ['drill', '#9a6b3f', '#c9a66b'], val: 4 });
I('torch', 'torch', 'light smoke fire', { icon: ['torch', '#7a4f2a', '#ff8a2a'], spoil: .4, light: 4 });
I('basket', 'basket', 'container carry', { icon: ['basket', '#c9a15a'], carry: 6, val: 5 });
I('pot_raw', 'unfired pot', 'clay moldable', { icon: ['pot', '#c08a64'] });
I('pot', 'clay pot', 'container pot', { icon: ['pot', '#b0603a'], val: 5 });
I('bowl', 'wooden bowl', 'container bowl wood', { icon: ['bowl', '#8a5a33'], val: 4 });
I('fish_cooked', 'grilled fish', 'food cooked', { icon: ['fish', '#c98a4a'], food: .34, joy: .6, spoil: 2 });
I('meat_cooked', 'roast meat', 'food cooked', { icon: ['meat', '#8a4a2a'], food: .45, joy: .7, spoil: 2 });
I('egg_cooked', 'baked egg', 'food cooked', { icon: ['egg', '#f5d77a'], food: .2, joy: .45 });
I('mushroom_cooked', 'roast mushroom', 'food cooked', { icon: ['mush', '#7a5030', '#c9a77a'], food: .15, joy: .35 });
I('mushroom_spot_cooked', 'roast spotted mushroom', 'food cooked', { icon: ['mush', '#8a3a2a', '#e6c0a0'], food: .22, joy: .6 });
I('nut_roasted', 'roast nuts', 'food cooked', { icon: ['nut', '#7a4f22'], food: .16, joy: .55 });
I('apple_baked', 'baked apple', 'food cooked', { icon: ['apple', '#a8402a'], food: .25, water: .03, joy: .75 });
I('crab_cooked', 'cooked crab', 'food cooked', { icon: ['crab', '#e8703a'], food: .3, joy: .6, spoil: 2 });
I('bread', 'flatbread', 'food cooked', { icon: ['bread', '#d9a75a'], food: .42, joy: .6 });
I('pot_stew', 'pot of stew', 'food cooked container', { icon: ['pot', '#b0603a', '#c9783a'], food: .7, water: .3, joy: .95, leaves: 'pot' });
I('pot_tea', 'pot of tea', 'drink cooked container medicine', { icon: ['pot', '#b0603a', '#9ccf6a'], water: .5, joy: .5, heal: .35, warmth: .3, leaves: 'pot' });
I('jerky', 'dried meat', 'food', { icon: ['meat', '#6a3a22'], food: .3, joy: .3 });
I('poultice', 'yarrow poultice', 'medicine', { icon: ['lump', '#9fb86a'], heal: .55 });
I('hook', 'bone hook', 'small', { icon: ['hook', '#efe6cf'], val: 3 });
I('fishing_rod', 'fishing line', 'tool fish', { icon: ['rod', '#8a6a42', '#efe6cf'], tool: { fish: 1.5 }, val: 6 });
I('leather', 'leather', 'leather soft', { icon: ['hide', '#8a5a33'], val: 4 });
I('cloak', 'leather cloak', 'wear warm', { icon: ['cloak', '#8a5a33', '#c9a66b'], warm: 9, val: 8 });
I('sandals', 'sandals', 'wear', { icon: ['sandal', '#8a5a33'], speed: 1.2, val: 5 });
I('flour', 'flour', 'flour', { icon: ['pile', '#f2ead8'] });
I('salt', 'salt', 'salt', { icon: ['pile', '#ffffff', '#cfd8e0'], val: 3 });
I('brick', 'mud brick', 'brick heavy', { icon: ['brick', '#a8643e'], val: 2 });
I('copper', 'copper', 'metal shiny', { icon: ['ingot', '#d9824a', '#ffc08a'], val: 8 });
I('copper_knife', 'copper knife', 'tool cut sharp blade shiny', { icon: ['blade', '#d9824a', '#ffc08a'], tool: { cut: 1.6 }, val: 9 });
I('copper_axe', 'copper axe', 'tool chop cut hammer shiny', { icon: ['axe', '#7a5a3a', '#d9824a'], tool: { chop: 2.2, cut: 1 }, val: 12 });
I('glass', 'glass bead', 'glass shiny decor', { icon: ['bead', '#9fe0f0'], val: 7 });
I('lantern', 'lantern', 'light', { icon: ['lantern', '#9fe0f0', '#ffd25c'], light: 5, val: 10 });
I('paddle', 'paddle', 'tool paddle wood', { icon: ['paddle', '#8a5a33'], val: 4 });
I('flute', 'reed flute', 'music', { icon: ['flute', '#a9c26a'], val: 5 });
I('drum', 'drum', 'music', { icon: ['drum', '#8a5a33', '#e0c9a0'], val: 6 });
I('bell', 'copper bell', 'music shiny decor', { icon: ['bell', '#d9824a'], val: 10 });
I('mirror', 'mirror', 'shiny decor', { icon: ['mirror', '#d9824a', '#cfeefc'], val: 12 });
I('paint', 'paint', 'dye', { icon: ['bowl', '#8a5a33', '#d94a6a'], val: 2 });
I('crown', 'flower crown', 'decor wear gift', { icon: ['crown', '#e8607e', '#4f8a3a'], val: 4, spoil: 3 });
I('necklace', 'necklace', 'decor wear art', { icon: ['necklace', '#c9a66b', '#f3d9cb'], val: 6 });
I('carving', 'carving', 'decor art', { icon: ['carving', '#b08a5a'], val: 6 });
I('painted_stone', 'painted stone', 'decor art', { icon: ['stone', '#9aa0a6', '#d94a6a'], val: 6 });
I('bottle', 'blue bottle', 'decor shiny', { icon: ['bottle', '#4a8fd8', '#bfe4ff'], val: 14 });
I('figurine', 'clay pair', 'decor', { icon: ['figurine', '#c98a5a', '#e8b888'], val: 14 });
I('marked_shell', 'marked shell', 'decor', { icon: ['mshell', '#f3e6d4', '#6a4a3a'], val: 14 });
I('star_seed', 'strange seed', '', { icon: ['nut', '#6a5ad0'], val: 14 });
I('starfruit', 'starfruit', 'food fruit seed', { icon: ['star', '#ffd86a', '#fff4c0'], food: .3, water: .1, joy: 1 });
// --- from far lands
I('cactus_fruit', 'cactus fruit', 'food fruit seed', { icon: ['apple', '#d8407a'], food: .14, water: .28, joy: .5 });
I('banana', 'banana', 'food fruit cookable', { icon: ['banana', '#f2d23c'], food: .28, water: .04, joy: .6, cooks: 'banana_baked' });
I('banana_baked', 'baked banana', 'food cooked sweet', { icon: ['banana', '#c98a2a'], food: .34, joy: .9 });
I('melon', 'melon', 'food fruit seed', { icon: ['melon', '#5fa04a', '#e85a5a'], food: .22, water: .34, joy: .7 });
I('snowberry', 'snowberries', 'food berry fruit seed', { icon: ['berry', '#dfeaff'], food: .16, water: .06, joy: .5 });
I('cherry', 'cherries', 'food berry fruit seed', { icon: ['berry', '#a01030'], food: .18, water: .06, joy: .8 });
I('grape', 'grapes', 'food berry fruit seed', { icon: ['berry', '#7a4ab8'], food: .2, water: .1, joy: .7 });
I('bamboo', 'bamboo', 'wood long hollow fuel flexible', { icon: ['reed', '#8fc24a'], val: 3 });
I('orchid', 'orchid', 'flower decor dye soft', { icon: ['flower', '#c86ae0', '#fff0a0'], val: 4 });
I('crystal', 'clear crystal', 'glass shiny decor hard', { icon: ['crystal', '#bfeaff', '#ffffff'], val: 8 });
I('bluestone', 'deep blue stone', 'decor dye shiny', { icon: ['stone', '#2f55c8', '#ffd86a'], val: 7 });
I('firestone', 'spark stone', 'tool firestarter shiny', { icon: ['stone', '#c8a83a', '#fff0a0'], val: 8 });
I('sail', 'leaf sail', 'soft', { icon: ['cloak', '#8fbf6a', '#c9a66b'], val: 9 });
I('map', 'bark map', 'decor', { icon: ['map', '#c9a066', '#3a6a8a'], val: 12 });
I('panpipes', 'bamboo pipes', 'music', { icon: ['pipes', '#8fc24a', '#c9a66b'], val: 8 });
I('dish', 'dish', 'food cooked', { icon: ['dishb', '#c98a4a', '#5f9e4a'], food: .3, joy: .6, spoil: 2 });

K.def = function (id) { return K.ITEMS[id]; };
K.iname = function (it) {
  if (!it) return 'nothing';
  if (typeof it === 'string') return K.ITEMS[it] ? K.ITEMS[it].name : it;
  return (it.d && it.d.name) || (K.ITEMS[it.id] ? K.ITEMS[it.id].name : it.id);
};
K.hasTag = function (id, t) { var d = K.ITEMS[id]; return !!d && (d.id === t || d.tags.indexOf(t) >= 0); };
K.matches = function (id, spec) { return id === spec || K.hasTag(id, spec); };
K.toolPower = function (id, kind) { var d = K.ITEMS[id]; return d && d.tool && d.tool[kind] || 0; };
K.isFood = function (id) { var d = K.ITEMS[id]; return !!d && d.tags.indexOf('food') >= 0; };
K.itemTox = function (id, W) {
  var d = K.ITEMS[id]; if (!d) return 0;
  if (W && W.poison === id) return .9;
  return d.tox || 0;
};
K.specName = function (spec) {
  if (K.ITEMS[spec]) return K.ITEMS[spec].name;
  var names = { wood: 'wood', fiber: 'fibre', binding: 'something to tie with', tinder: 'tinder', blade: 'a sharp stone', stone: 'a stone',
    hammer: 'a hammer stone', cut: 'a cutting edge', chop: 'an axe', dig: 'a digging stick', food: 'food', cookable: 'something to cook',
    seed: 'seeds', herb: 'herbs', decor: 'something pretty', shell: 'a shell', fuel: 'fuel', hunt: 'a hunting spear', fish: 'something to fish with',
    knappable: 'a knappable stone', firestarter: 'a way to make fire', flower: 'a flower', dye: 'colour', drink: 'water', smoke: 'smoke' };
  return names[spec] || spec;
};

// ---- where things come from: object kinds on the map
// r: which store the object spends ('n' general, 'f' fruit/season), tm ticks, tool tag needed, obv: obvious at a glance
K.SOURCES = {
  tree_oak: [{ i: 'stick', r: 'n', tm: 18, obv: 1 }, { i: 'leaf', r: 'n', tm: 12, obv: 1 }, { i: 'bark', r: 'n', tm: 26, tool: 'cut' }, { i: 'nut', r: 'f', tm: 16, obv: 1 }, { i: 'log', tm: 110, tool: 'chop', fell: 1, obv: 1 }],
  tree_pine: [{ i: 'stick', r: 'n', tm: 18, obv: 1 }, { i: 'resin', r: 'f', tm: 30, tool: 'cut' }, { i: 'pine_nut', r: 'f', tm: 30, obv: 1 }, { i: 'bark', r: 'n', tm: 26, tool: 'cut' }, { i: 'log', tm: 110, tool: 'chop', fell: 1, obv: 1 }],
  tree_fruit: [{ i: 'stick', r: 'n', tm: 18, obv: 1 }, { i: 'leaf', r: 'n', tm: 12, obv: 1 }, { i: 'apple', r: 'f', tm: 14, obv: 1 }, { i: 'log', tm: 110, tool: 'chop', fell: 1, obv: 1 }],
  tree_palm: [{ i: 'leaf', r: 'n', tm: 12, obv: 1 }, { i: 'coconut', r: 'f', tm: 30, obv: 1 }, { i: 'log', tm: 110, tool: 'chop', fell: 1, obv: 1 }],
  bush_red: [{ i: 'berry_red', r: 'f', tm: 12, obv: 1 }, { i: 'stick', r: 'n', tm: 16 }],
  bush_blue: [{ i: 'berry_blue', r: 'f', tm: 12, obv: 1 }, { i: 'stick', r: 'n', tm: 16 }],
  bush_gold: [{ i: 'berry_gold', r: 'f', tm: 12, obv: 1 }, { i: 'stick', r: 'n', tm: 16 }],
  tallgrass: [{ i: 'grass', r: 'n', tm: 10, obv: 1 }],
  reeds: [{ i: 'reed', r: 'n', tm: 12, obv: 1 }],
  grain: [{ i: 'grain', r: 'f', tm: 16, obv: 1 }, { i: 'grass', r: 'n', tm: 10, obv: 1 }],
  flowers: [{ i: 'flower', r: 'n', tm: 9, obv: 1 }],
  herb_mint: [{ i: 'herb_mint', r: 'n', tm: 10, obv: 1 }],
  herb_yarrow: [{ i: 'herb_yarrow', r: 'n', tm: 10, obv: 1 }],
  mushroom: [{ i: 'mushroom', r: 'n', tm: 8, obv: 1, gone: 1 }],
  mushroom_spot: [{ i: 'mushroom_spot', r: 'n', tm: 8, obv: 1, gone: 1 }],
  vines: [{ i: 'vine', r: 'n', tm: 16, obv: 1 }],
  stones: [{ i: 'stone', r: 'n', tm: 8, obv: 1, gone: 1 }, { i: 'flint', r: 'f', tm: 10, obv: 1 }],
  rock_big: [{ i: 'stone', r: 'n', tm: 40, tool: 'hammer' }],
  flint_node: [{ i: 'flint', r: 'n', tm: 26, obv: 1 }],
  copper_vein: [{ i: 'copper_ore', r: 'n', tm: 60, tool: 'hammer', obv: 1 }],
  obsidian: [{ i: 'obsidian', r: 'n', tm: 40, tool: 'hammer' }],
  shells: [{ i: 'shell', r: 'n', tm: 8, obv: 1, gone: 1 }],
  driftwood: [{ i: 'stick', r: 'n', tm: 10, obv: 1, gone: 1 }],
  seaweed: [{ i: 'seaweed', r: 'n', tm: 10, obv: 1 }],
  nest: [{ i: 'egg', r: 'f', tm: 12, obv: 1 }, { i: 'feather', r: 'n', tm: 8, obv: 1 }],
  beehive: [{ i: 'honey', r: 'f', tm: 40, obv: 1, sting: 1 }],
  oysters: [{ i: 'pearl', r: 'f', tm: 50, tool: 'cut' }, { i: 'shell', r: 'n', tm: 8, obv: 1 }],
  glowcap: [{ i: 'glowcap', r: 'n', tm: 12, obv: 1 }],
  ruin: [{ i: 'relic', r: 'f', tm: 60, obv: 1 }],
  stump: [{ i: 'stick', r: 'n', tm: 14, obv: 1 }],
  burning: [{ i: 'ember', r: 'n', tm: 10, obv: 1 }],
  tree_star: [{ i: 'starfruit', r: 'f', tm: 20, obv: 1 }],
  cactus: [{ i: 'cactus_fruit', r: 'f', tm: 26, obv: 1 }], banana: [{ i: 'banana', r: 'f', tm: 16, obv: 1 }, { i: 'leaf', r: 'n', tm: 10, obv: 1 }], melon: [{ i: 'melon', r: 'f', tm: 14, obv: 1 }], snowberry: [{ i: 'snowberry', r: 'f', tm: 12, obv: 1 }, { i: 'stick', r: 'n', tm: 16 }],
  grapes: [{ i: 'grape', r: 'f', tm: 14, obv: 1 }, { i: 'vine', r: 'n', tm: 14, obv: 1 }], bamboo: [{ i: 'bamboo', r: 'n', tm: 30, tool: 'cut' }], orchid: [{ i: 'orchid', r: 'n', tm: 9, obv: 1 }], crystal: [{ i: 'crystal', r: 'n', tm: 50, tool: 'hammer' }], bluestone: [{ i: 'bluestone', r: 'n', tm: 50, tool: 'hammer' }],
  firestone: [{ i: 'firestone', r: 'n', tm: 40, tool: 'hammer' }], salt_crust: [{ i: 'salt', r: 'n', tm: 20, obv: 1 }], old_bones: [{ i: 'bone', r: 'n', tm: 14, obv: 1 }],
  tree_cherry: [{ i: 'cherry', r: 'f', tm: 12, obv: 1 }, { i: 'stick', r: 'n', tm: 18, obv: 1 }, { i: 'log', tm: 110, tool: 'chop', fell: 1 }], tree_thorn: [{ i: 'stick', r: 'n', tm: 18, obv: 1 }, { i: 'resin', r: 'f', tm: 30, tool: 'cut' }, { i: 'log', tm: 110, tool: 'chop', fell: 1 }],
  tree_jungle: [{ i: 'leaf', r: 'n', tm: 12, obv: 1 }, { i: 'stick', r: 'n', tm: 18, obv: 1 }, { i: 'bark', r: 'n', tm: 26, tool: 'cut' }, { i: 'log', tm: 110, tool: 'chop', fell: 1 }],
  sapling: [],
  t_sand: [{ i: 'sand', tm: 8, obv: 1, inf: 1 }],
  t_clay: [{ i: 'clay', tm: 30, obv: 1, inf: 1, fast: 'dig' }]
};
K.OBJ_NAMES = {
  tree_oak: 'oak tree', tree_pine: 'pine tree', tree_fruit: 'apple tree', tree_palm: 'palm tree', bush_red: 'berry bush', bush_blue: 'berry bush', bush_gold: 'berry bush',
  tallgrass: 'tall grass', reeds: 'reeds', grain: 'wild grain', flowers: 'flowers', herb_mint: 'mint', herb_yarrow: 'yarrow', mushroom: 'brown mushrooms', mushroom_spot: 'spotted mushrooms',
  vines: 'vines', stones: 'loose stones', rock_big: 'boulder', flint_node: 'flint nodules', copper_vein: 'green-veined rock', obsidian: 'black glassy rock', shells: 'shells',
  driftwood: 'driftwood', seaweed: 'seaweed', nest: 'bird nest', beehive: 'wild bees', oysters: 'oyster bed', glowcap: 'glowcaps', ruin: 'old standing stone', stump: 'stump',
  cactus: 'cactus', banana: 'banana plant', melon: 'melon patch', snowberry: 'snowberry bush', grapes: 'grapevine', bamboo: 'bamboo', orchid: 'wild orchid', crystal: 'crystal rock', bluestone: 'deep blue rock', firestone: 'spark rock', salt_crust: 'salt crust', old_bones: 'heap of old bones', tree_cherry: 'cherry tree', tree_thorn: 'thorn tree', tree_jungle: 'giant tree',
  tree_star: 'star tree', burning: 'burning tree', sapling: 'sapling', t_sand: 'sand', t_clay: 'clay bank'
};
// blocking objects: can't stand on them
K.BLOCKS = { rock_big: 1, copper_vein: 1, obsidian: 1, ruin: 1, crystal: 1, bluestone: 1, firestone: 1, cactus: 1 };
// objects that regrow 'n'/'f' per season: [nMax, fMax, nRate, fRates by season]
K.REGROW = {
  tree_oak: [4, 3, .5, [0, .2, 1.2, 0]], tree_pine: [4, 2, .5, [.3, .4, .3, .1]], tree_fruit: [3, 5, .4, [.4, 1, 1.4, 0]], tree_palm: [3, 3, .4, [.5, .6, .5, .7]],
  bush_red: [2, 6, .3, [1, 1.6, 1.1, 0]], bush_blue: [2, 6, .3, [.9, 1.5, 1.2, 0]], bush_gold: [2, 6, .3, [1.1, 1.5, .9, 0]],
  cactus: [0, 3, 0, [.4, .5, .4, .3]], banana: [3, 4, .5, [.7, .8, .7, .6]], melon: [0, 2, 0, [.3, .6, .4, .1]], snowberry: [2, 5, .3, [.8, .8, .8, .8]], grapes: [2, 4, .4, [.2, .8, 1.4, 0]], bamboo: [4, 0, .8, null], orchid: [2, 0, .3, null], crystal: [2, 0, .05, null], bluestone: [2, 0, .05, null], firestone: [2, 0, .05, null], salt_crust: [3, 0, .2, null], old_bones: [2, 0, .02, null],
  tree_cherry: [3, 6, .4, [.3, 1.6, .5, 0]], tree_thorn: [3, 2, .4, [.3, .4, .3, .2]], tree_jungle: [4, 0, .5, null],
  tree_star: [0, 5, 0, [.7, 1, 1, .5]], tallgrass: [3, 0, .5, null], reeds: [3, 0, .5, null], grain: [2, 4, .4, [.4, .9, 1.3, 0]], flowers: [2, 0, .3, null],
  herb_mint: [2, 0, .25, null], herb_yarrow: [2, 0, .25, null], vines: [3, 0, .4, null], rock_big: [3, 0, .2, null], flint_node: [3, 0, .15, null],
  copper_vein: [4, 0, .1, null], obsidian: [3, 0, .15, null], seaweed: [2, 0, .4, null], nest: [2, 2, .2, [.9, .4, .1, 0]], beehive: [0, 2, 0, [.2, .6, .4, 0]],
  oysters: [2, 1, .2, [.1, .1, .1, .1]], glowcap: [2, 0, .3, null], stump: [1, 0, .1, null], stones: [2, 0, .03, null]
};

// ---- recipes. in: [{t: tag-or-id, n}], tool: [tags], st: station, out: item id | {s: structure} | function
// serves: what needs it answers (desires), hint: dream imagery
K.RECIPES = [
  { id: 'knap', in: [{ t: 'knappable', n: 1 }], tool: ['hammer'], out: function (ins) { return ins[0] === 'obsidian' ? 'obsidian_blade' : 'sharp_flint'; }, outs: ['sharp_flint', 'obsidian_blade'], tm: 40, serves: ['cut'], hint: 'flint cracking open under a stone, leaving an edge like a cold tooth', tier: 1 },
  { id: 'cordage', in: [{ t: 'fiber', n: 2 }], out: 'cordage', tm: 40, serves: ['carry', 'bind'], hint: 'two strands of grass twisting round each other until they would not let go', tier: 1 },
  { id: 'pointed_stick', in: [{ t: 'stick', n: 1 }], tool: ['cut'], out: 'pointed_stick', tm: 35, serves: ['dig', 'hunt'], hint: 'a stick whittled down to a point', tier: 1 },
  { id: 'stone_axe', in: [{ t: 'blade', n: 1 }, { t: 'stick', n: 1 }, { t: 'binding', n: 1 }], out: 'stone_axe', tm: 70, serves: ['chop'], hint: 'a sharp stone bound tight to a stick, biting into a tree', tier: 2 },
  { id: 'spear', in: [{ t: 'blade', n: 1 }, { t: 'long', n: 1 }, { t: 'binding', n: 1 }], out: 'spear', tm: 70, serves: ['hunt', 'fish'], hint: 'a point on the end of a long pole, flashing into water', tier: 2 },
  { id: 'fire_drill', in: [{ t: 'stick', n: 2 }, { t: 'cordage', n: 1 }], out: 'fire_drill', tm: 60, serves: ['warmth', 'light', 'cook'], hint: 'a stick spinning against another until it smoked', tier: 2 },
  { id: 'campfire', in: [{ t: 'stone', n: 2 }, { t: 'stick', n: 3 }, { t: 'tinder', n: 1 }], tool: ['firestarter'], out: { s: 'fire' }, tm: 90, serves: ['warmth', 'light', 'cook'], hint: 'a ring of stones holding a little sun', tier: 2 },
  { id: 'campfire_ember', in: [{ t: 'stone', n: 2 }, { t: 'stick', n: 3 }, { t: 'ember', n: 1 }], out: { s: 'fire' }, tm: 60, serves: ['warmth', 'light', 'cook'], hint: 'an ember fed with sticks until it grew', tier: 1 },
  { id: 'cook', in: [{ t: 'cookable', n: 1 }], st: 'fire', out: function (ins) { return K.ITEMS[ins[0]].cooks; }, tm: 45, serves: ['cook', 'food'], hint: 'food held over flames, smelling better and better', tier: 2 },
  { id: 'torch', in: [{ t: 'stick', n: 1 }, { t: 'flammable', n: 1 }], st: 'fire', out: 'torch', tm: 20, serves: ['light', 'smoke'], hint: 'a stick that carried the fire away in a hand', tier: 2 },
  { id: 'basket', in: [{ t: 'reed', n: 2 }, { t: 'binding', n: 1 }], out: 'basket', tm: 90, serves: ['carry'], hint: 'reeds woven over and under into a hollow', tier: 2 },
  { id: 'bed', in: [{ t: 'grass', n: 3 }, { t: 'leaf', n: 2 }], out: { s: 'bed' }, tm: 60, serves: ['sleep'], hint: 'a soft nest of grass and leaves', tier: 1 },
  { id: 'lean_to', in: [{ t: 'stick', n: 4 }, { t: 'leaf', n: 2 }], out: { s: 'shelter' }, tm: 120, serves: ['shelter'], hint: 'sticks leaning on each other under a roof of leaves', tier: 1 },
  { id: 'pot_raw', in: [{ t: 'clay', n: 2 }], out: 'pot_raw', tm: 60, serves: ['water_carry'], hint: 'wet clay pressed into a hollow shape', tier: 1 },
  { id: 'fire_pot', in: [{ t: 'pot_raw', n: 1 }], st: 'fire', out: 'pot', tm: 120, serves: ['water_carry', 'cook'], hint: 'clay in the fire turning hard as stone', tier: 2 },
  { id: 'bowl', in: [{ t: 'log', n: 1 }], tool: ['cut'], out: 'bowl', tm: 120, serves: ['water_carry'], hint: 'a log hollowed out with an edge', tier: 3 },
  { id: 'stew', in: [{ t: 'pot_water', n: 1 }, { t: 'food', n: 2 }], st: 'fire', out: 'pot_stew', tm: 120, serves: ['food', 'cook'], hint: 'everything good bubbling in one pot', tier: 3 },
  { id: 'tea', in: [{ t: 'pot_water', n: 1 }, { t: 'herb', n: 1 }], st: 'fire', out: 'pot_tea', tm: 80, serves: ['medicine', 'warmth'], hint: 'leaves steeping in hot water, the steam smelling green', tier: 3 },
  { id: 'poultice', in: [{ t: 'herb_yarrow', n: 1 }, { t: 'leaf', n: 1 }], tool: ['hammer'], out: 'poultice', tm: 50, serves: ['medicine'], hint: 'bitter yarrow crushed and wrapped in a leaf', tier: 2 },
  { id: 'hook', in: [{ t: 'bone', n: 1 }], tool: ['cut'], out: 'hook', tm: 60, serves: ['fish'], hint: 'a curved bone like a bent finger', tier: 3 },
  { id: 'fishing_rod', in: [{ t: 'hook', n: 1 }, { t: 'cordage', n: 1 }, { t: 'stick', n: 1 }], out: 'fishing_rod', tm: 60, serves: ['fish'], hint: 'a line dropping into the water and coming back heavy', tier: 3 },
  { id: 'snare', in: [{ t: 'cordage', n: 1 }, { t: 'stick', n: 2 }], out: { s: 'snare' }, tm: 70, serves: ['hunt', 'food'], hint: 'a loop of cord waiting in the grass', tier: 2 },
  { id: 'leather', in: [{ t: 'hide', n: 1 }], tool: ['cut'], out: 'leather', tm: 90, serves: ['warmth'], hint: 'a hide scraped clean and soft', tier: 3 },
  { id: 'cloak', in: [{ t: 'leather', n: 2 }, { t: 'binding', n: 1 }], out: 'cloak', tm: 120, serves: ['warmth'], hint: 'a second skin, warm against the wind', tier: 3 },
  { id: 'sandals', in: [{ t: 'leather', n: 1 }, { t: 'cordage', n: 1 }], out: 'sandals', tm: 80, serves: ['travel'], hint: 'feet wrapped against the stones', tier: 3 },
  { id: 'rack', in: [{ t: 'stick', n: 3 }, { t: 'cordage', n: 1 }], out: { s: 'rack' }, tm: 80, serves: ['food', 'store'], hint: 'strips of meat hanging in the wind', tier: 2 },
  { id: 'jerky', in: [{ t: 'meat_raw', n: 1 }], st: 'rack', out: 'jerky', tm: 200, serves: ['food', 'store'], hint: 'meat drying until it would keep forever', tier: 3 },
  { id: 'jerky_fish', in: [{ t: 'fish_raw', n: 1 }], st: 'rack', out: 'jerky', tm: 200, serves: ['food', 'store'], hint: 'fish drying stiff in the sun', tier: 3 },
  { id: 'salt_jerky', in: [{ t: 'meat_raw', n: 1 }, { t: 'salt', n: 1 }], out: 'jerky', tm: 60, serves: ['food', 'store'], hint: 'salt rubbed into meat so it never spoils', tier: 4 },
  { id: 'quern', in: [{ t: 'stone', n: 3 }], tool: ['hammer'], out: { s: 'quern' }, tm: 150, serves: ['food'], hint: 'a flat stone and a round stone grinding', tier: 2 },
  { id: 'flour', in: [{ t: 'grain', n: 2 }], st: 'quern', out: 'flour', tm: 60, serves: ['food'], hint: 'grain crushed to soft dust', tier: 3 },
  { id: 'bread', in: [{ t: 'flour', n: 1 }, { t: 'drink', n: 1 }], st: 'fire', out: 'bread', ret: true, tm: 90, serves: ['food'], hint: 'dust and water becoming something warm to tear', tier: 4 },
  { id: 'brick', in: [{ t: 'clay', n: 1 }, { t: 'grass', n: 1 }], out: 'brick', tm: 60, serves: ['shelter'], hint: 'clay and grass pressed into a block and left to bake', tier: 2 },
  { id: 'kiln', in: [{ t: 'brick', n: 4 }, { t: 'clay', n: 1 }], out: { s: 'kiln' }, tm: 200, serves: ['heat'], hint: 'a fire with walls, hotter than any fire', tier: 4 },
  { id: 'charcoal', in: [{ t: 'log', n: 1 }], st: 'fire', out: 'charcoal', n: 2, tm: 150, serves: ['heat'], hint: 'wood burning black and light', tier: 3 },
  { id: 'smelt', in: [{ t: 'copper_ore', n: 1 }, { t: 'charcoal', n: 1 }], st: 'kiln', out: 'copper', tm: 200, serves: ['metal'], hint: 'the green rock weeping bright orange', tier: 5 },
  { id: 'copper_knife', in: [{ t: 'copper', n: 1 }, { t: 'stick', n: 1 }], tool: ['hammer'], st: 'fire', out: 'copper_knife', tm: 120, serves: ['cut'], hint: 'warm metal beaten into an edge', tier: 5 },
  { id: 'copper_axe', in: [{ t: 'copper', n: 2 }, { t: 'stick', n: 1 }, { t: 'binding', n: 1 }], tool: ['hammer'], st: 'fire', out: 'copper_axe', tm: 160, serves: ['chop'], hint: 'an axe that sang when it struck', tier: 5 },
  { id: 'bell', in: [{ t: 'copper', n: 1 }], st: 'kiln', out: 'bell', tm: 160, serves: ['music', 'beauty'], hint: 'metal shaped to hold a sound', tier: 5 },
  { id: 'glass', in: [{ t: 'sand', n: 2 }, { t: 'charcoal', n: 1 }], st: 'kiln', out: 'glass', tm: 180, serves: ['beauty', 'light'], hint: 'sand melting into frozen water', tier: 5 },
  { id: 'lantern', in: [{ t: 'glass', n: 1 }, { t: 'glow', n: 1 }, { t: 'cordage', n: 1 }], out: 'lantern', tm: 80, serves: ['light'], hint: 'a glowcap caught inside clear stone', tier: 5 },
  { id: 'mirror', in: [{ t: 'glass', n: 1 }, { t: 'copper', n: 1 }], tool: ['hammer'], out: 'mirror', tm: 120, serves: ['beauty'], hint: 'a face looking back out of the metal', tier: 6 },
  { id: 'raft', in: [{ t: 'log', n: 3 }, { t: 'rope', n: 2 }], out: { s: 'raft' }, tm: 220, serves: ['travel'], hint: 'logs bound side by side, floating', tier: 3 },
  { id: 'paddle', in: [{ t: 'log', n: 1 }], tool: ['chop'], out: 'paddle', tm: 100, serves: ['travel'], hint: 'a flat blade of wood pushing water away', tier: 3 },
  { id: 'rope', in: [{ t: 'cordage', n: 2 }], out: 'rope', tm: 50, serves: ['bind', 'travel'], hint: 'cords braided into one strong rope', tier: 2 },
  { id: 'sail', in: [{ t: 'leaf', n: 4 }, { t: 'rope', n: 1 }, { t: 'long', n: 1 }], out: 'sail', tm: 160, serves: ['travel'], hint: 'a great leaf holding the wind by its edges', tier: 4 },
  { id: 'map', in: [{ t: 'bark', n: 1 }, { t: 'dye', n: 1 }, { t: 'stick', n: 1 }], out: 'map', tm: 140, serves: ['travel', 'beauty'], hint: 'the whole world drawn small enough to hold', tier: 4 },
  { id: 'panpipes', in: [{ t: 'bamboo', n: 3 }, { t: 'binding', n: 1 }], out: 'panpipes', tm: 80, serves: ['music'], hint: 'hollow stems, short to long, each with its own voice', tier: 3 },
  { id: 'hammock', in: [{ t: 'rope', n: 2 }, { t: 'leaf', n: 3 }], out: { s: 'hammock' }, tm: 100, serves: ['sleep', 'rest'], hint: 'a bed that hangs in the air and rocks', tier: 3 },
  { id: 'flute', in: [{ t: 'reed', n: 1 }], tool: ['cut'], out: 'flute', tm: 50, serves: ['music'], hint: 'wind blowing across a hollow reed and singing', tier: 2 },
  { id: 'drum', in: [{ t: 'hide', n: 1 }, { t: 'bowl', n: 1 }], out: 'drum', tm: 80, serves: ['music'], hint: 'a skin stretched tight over a hollow', tier: 4 },
  { id: 'paint', in: [{ t: 'dye', n: 1 }, { t: 'shell', n: 1 }], out: 'paint', tm: 30, serves: ['beauty'], hint: 'crushed petals making colour in a shell', tier: 2 },
  { id: 'painted_stone', in: [{ t: 'paint', n: 1 }, { t: 'stone', n: 1 }], out: 'painted_stone', art: 1, tm: 60, serves: ['beauty'], hint: 'a stone carrying a picture', tier: 3 },
  { id: 'carving', in: [{ t: 'wood', n: 1 }], tool: ['cut'], out: 'carving', art: 1, tm: 110, serves: ['beauty'], hint: 'a shape coming out of the wood', tier: 3 },
  { id: 'necklace', in: [{ t: 'decor', n: 2 }, { t: 'cordage', n: 1 }], out: 'necklace', art: 1, tm: 60, serves: ['beauty'], hint: 'pretty things strung on a cord', tier: 2 },
  { id: 'crown', in: [{ t: 'flower', n: 3 }, { t: 'flexible', n: 1 }], out: 'crown', tm: 40, serves: ['beauty', 'gift'], hint: 'flowers woven into a ring for a head', tier: 2 },
  { id: 'cache', in: [{ t: 'basket', n: 1 }, { t: 'stick', n: 2 }], out: { s: 'cache' }, tm: 80, serves: ['store'], hint: 'a covered basket that keeps things safe', tier: 3 },
  { id: 'hut', in: [{ t: 'log', n: 4 }, { t: 'reed', n: 4 }, { t: 'rope', n: 1 }], out: { s: 'hut' }, tm: 400, serves: ['shelter', 'warmth', 'sleep'], hint: 'walls of logs and a roof of reeds, rain drumming outside', tier: 4 },
  { id: 'cistern', in: [{ t: 'pot', n: 1 }, { t: 'brick', n: 2 }, { t: 'reed', n: 1 }], out: { s: 'cistern' }, tm: 260, serves: ['water_carry'], hint: 'rain rattling from the eaves into a covered pot', tier: 4 },
  { id: 'bench', in: [{ t: 'log', n: 2 }], tool: ['chop'], out: { s: 'bench' }, tm: 120, serves: ['rest', 'beauty'], hint: 'a log split flat to sit side by side', tier: 3 },
  { id: 'chime', in: [{ t: 'shell', n: 3 }, { t: 'cordage', n: 1 }, { t: 'stick', n: 1 }], out: { s: 'chime' }, tm: 80, serves: ['music', 'beauty'], hint: 'shells clicking together in the wind', tier: 3 },
  { id: 'shrine', in: [{ t: 'stone', n: 3 }, { t: 'decor', n: 1 }], out: { s: 'shrine' }, tm: 120, serves: ['sky'], hint: 'stones piled up so the sky can find them', tier: 3, needSky: 1 },
  { id: 'dish', in: [{ t: 'food', n: 2 }], st: 'fire', out: 'dish', tm: 70, serves: ['food', 'joy'], hint: 'two foods cooked together into something new', tier: 3 },
  { id: 'salt', in: [{ t: 'pot_seawater', n: 1 }], st: 'fire', out: 'salt', ret: true, tm: 160, serves: ['store'], hint: 'seawater boiling away to white grains', tier: 4 }
];
K.RID = {};
K.RECIPES.forEach(function (r) { K.RID[r.id] = r; r.tool = r.tool || []; });

// What each made structure is
K.STRUCTS = {
  fire: { name: 'campfire', fuelMax: 1, warm: 16, light: 5, station: ['fire'] },
  kiln: { name: 'kiln', fuelMax: 1, warm: 8, light: 3, station: ['kiln', 'fire'] },
  bed: { name: 'grass bed', sleep: 1.4 },
  hammock: { name: 'hammock', sleep: 1.5 },
  shelter: { name: 'lean-to', sleep: 1.2, warm: 5, roof: 1 },
  hut: { name: 'hut', sleep: 1.8, warm: 12, roof: 1 },
  rack: { name: 'drying rack', station: ['rack'] },
  quern: { name: 'grinding stone', station: ['quern'] },
  snare: { name: 'snare' },
  cache: { name: 'store basket', store: 28 },
  raft: { name: 'raft' },
  bench: { name: 'bench', beauty: 1 },
  cistern: { name: 'rain cistern' },
  chime: { name: 'wind chime', beauty: 2 },
  shrine: { name: 'sky stones', beauty: 1 },
  decor: { name: 'keepsake', beauty: 2 },
  work: { name: 'great work', beauty: 3 },
  snowman: { name: 'snow person', beauty: 1 },
  sandcastle: { name: 'little sand house', beauty: 1 }
};

// Desires: needs that wanting a made thing can answer, and which kinds of things feel related (directed curiosity)
K.DESIRE_TAGS = {
  warmth: ['tinder', 'wood', 'stone', 'firestarter', 'ember', 'leather', 'cordage'],
  light: ['tinder', 'wood', 'flammable', 'glass', 'glow'],
  cook: ['cookable', 'flammable', 'stone'],
  water_carry: ['clay', 'wood', 'log', 'moldable'],
  shelter: ['wood', 'leaf', 'reed', 'log', 'rope', 'clay'],
  sleep: ['grass', 'leaf', 'soft'],
  cut: ['knappable', 'hammer', 'stone'],
  chop: ['blade', 'wood', 'binding'],
  dig: ['wood', 'sharp', 'cut'],
  fish: ['bone', 'binding', 'long', 'blade', 'hook'],
  hunt: ['blade', 'long', 'binding', 'stick'],
  carry: ['reed', 'fiber', 'binding'],
  bind: ['fiber'],
  food: ['cookable', 'seed', 'grain', 'meat_raw', 'fish_raw'],
  store: ['basket', 'stick', 'meat_raw', 'salt'],
  music: ['reed', 'hide', 'hollow', 'shell'],
  beauty: ['decor', 'dye', 'flower', 'shell', 'paint'],
  travel: ['log', 'rope', 'leather'],
  medicine: ['herb', 'leaf', 'hammer', 'pot_water'],
  heat: ['brick', 'clay', 'log'],
  metal: ['copper_ore', 'charcoal'],
  gift: ['flower', 'flexible'],
  sky: ['stone', 'decor'],
  rest: ['log'],
  joy: ['food']
};

// Exactly which recipe, if any, a set of item ids (plus nearby stations) makes. Experiments use this.
// Rule: every spec (inputs and tools) is met by some chosen item, and every chosen item is used.
// Some sets of things make more than one thing (sticks and cord: a fire drill, a snare, a rack).
// `known` holds the recipes this person already has, so a new one is found behind an old one.
K.matchRecipe = function (ids, stations, known) {
  var old = null;
  for (var i = 0; i < K.RECIPES.length; i++) {
    var r = K.RECIPES[i];
    if (r.st && stations.indexOf(r.st) < 0) continue;
    var specs = r.in.map(function (x) { return x.t; }).concat(r.tool);
    if (specs.length !== ids.length) continue;
    if (K._assign(specs, ids.slice(), r)) { if (!known || !known[r.id]) return r; old = old || r; }
  }
  return old;
};
K._assign = function (specs, ids, r) {
  if (!specs.length) return !ids.length;
  var s = specs[0];
  for (var j = 0; j < ids.length; j++) {
    if (K.matches(ids[j], s) || (r.tool.indexOf(s) >= 0 && K.toolPower(ids[j], s) > 0)) {
      if (r.id === 'cook' && !K.ITEMS[ids[j]].cooks) continue;
      if (s === 'food' && K.hasTag(ids[j], 'container')) continue;
      var rest = ids.slice(0, j).concat(ids.slice(j + 1));
      if (K._assign(specs.slice(1), rest, r)) return true;
    }
  }
  return false;
};
// does an item satisfy a tool spec (tool tags or a tag like 'hammer')
K.isTool = function (id, spec) { return K.matches(id, spec) || K.toolPower(id, spec) > 0; };
K.recipeOutIds = function (r) {
  if (r.outs) return r.outs;
  if (typeof r.out === 'string') return [r.out];
  if (r.id === 'cook') return Object.keys(K.ITEMS).filter(function (k) { return K.ITEMS[k].cooks; }).map(function (k) { return K.ITEMS[k].cooks; });
  return [];
};
K.recipeName = function (r) {
  if (typeof r === 'string') r = K.RID[r];
  if (!r) return '?';
  var names = { knap: 'knapping flint', cook: 'cooking', campfire: 'making fire', campfire_ember: 'feeding an ember into a fire', fire_pot: 'firing pots',
    lean_to: 'building a lean-to', smelt: 'smelting copper', dish: 'inventing dishes', jerky_fish: 'drying fish', salt_jerky: 'salting meat', pot_raw: 'shaping pots' };
  if (names[r.id]) return names[r.id];
  if (r.out && r.out.s) return 'building ' + (r.out.s === 'shrine' ? '' : 'a ') + K.STRUCTS[r.out.s].name;
  if (typeof r.out === 'string') return 'making ' + K.ITEMS[r.out].name.replace(/^pot of /, '');
  return r.id;
};

// Dishes: endless, two foods become something new with a name
K.makeDish = function (a, b) {
  var da = K.ITEMS[a], db = K.ITEMS[b];
  var short = function (d) { return d.name.replace(/^(raw|roast|grilled|baked|cooked) /, '').replace(/ies$/, 'y').replace(/s$/, ''); };
  var styles = ['stuffed', 'smoky', 'sweet', 'crisp', 'mashed', 'glazed', 'wrapped', 'charred', 'warm'];
  var name = K.pick(styles) + ' ' + short(da) + ' with ' + short(db);
  var food = Math.min(.8, ((da.food || 0) + (db.food || 0)) * 1.25 + .05);
  var joy = Math.min(1, ((da.joy || 0) + (db.joy || 0)) / 2 + .3);
  return { id: 'dish', d: { name: name, food: food, joy: joy, water: ((da.water || 0) + (db.water || 0)) / 2, parts: [a, b] } };
};
K.itemFood = function (it) { return it.d && it.d.food != null ? it.d.food : (K.ITEMS[it.id].food || 0); };
K.itemJoy = function (it) { return it.d && it.d.joy != null ? it.d.joy : (K.ITEMS[it.id].joy || 0); };
K.itemWater = function (it) { return it.d && it.d.water != null ? it.d.water : (K.ITEMS[it.id].water || 0); };

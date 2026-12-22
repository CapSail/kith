'use strict';
// Kith — inner voice. What each person is thinking, in plain words, for the player to read.
// A template may start with a trait letter (O open, C careful, E outgoing, A kind, N anxious):
// people strong in that trait favour it.

K.VOICE = {
  probe: ['What does this do to {x}?', 'O:If I hit {x} with this... what happens?', 'I wonder what\'s inside {x}.', 'C:Let me see if this works on {x}.'],
  probe_yes: ['{x}! It was inside {y} all along.', 'So that\'s how you get {x}.', 'O:{x}, out of {y}! What else is hiding in things?'],
  goal_fetch: ['It fell over there. I have to see it.', 'What came down? I\'m going to look.'],
  goal_drink: ['So thirsty. Water at {x}.', 'My mouth is dry. {x} isn\'t far.', 'I can almost taste it already.', 'A long cool drink. That\'s all I want.', 'E:Water! Then everything else.', 'O:The water moves even when nobody is looking.', 'My tongue feels like bark.', 'Water first, then everything else.', 'N:If I don\'t drink soon I\'ll fall over.', 'Heading for water.'],
  goal_eat: ['My belly is hollow. {x}.', 'My belly is talking to me again.', '{x}. That will do.', 'E:Time to eat!', 'O:I wonder who first dared to eat {x}. Oh. It was us.', 'A:I\'ll eat, and leave some.', '{x}, and then back to things.', 'Food. {x}.', 'Something in me is growling.', 'Hungry again. {x}.', 'C:I should eat before it gets bad.', 'N:Hungry... what if there\'s nothing left?', 'Something to eat: {x}.', 'My stomach has opinions.', 'Food first. Then the rest of the day.', 'E:Who is hungry? Me. I am.', 'O:{x} again, or something new?', 'I could smell {x} from here if the wind was right.'],
  goal_eat_unknown: ['I don\'t know what\'s safe here. I\'ll look.', 'Nothing I trust to eat. Time to search.'],
  goal_sleep: ['My eyes keep closing.', 'Time to sleep.', 'Everything can wait until morning.', 'Enough for one day.', 'The ground is calling me.', 'A:Is everyone in? Then sleep.', 'My legs have already gone to sleep. The rest of me next.', 'C:All put away. Now, sleep.', 'The dark is soft tonight.', 'N:The dark again. Sleep fast and it\'s over.', 'O:I wonder what I\'ll dream.'],
  goal_warm: ['Cold. So cold. {x}.', 'I need warmth.', 'My hands are numb.', 'N:This cold frightens me.'],
  goal_heal: ['I feel wrong inside.', 'I need to get better.'],
  goal_explore: ['What\'s past {x}?', 'O:I have to see what\'s over there.', 'I haven\'t been that way yet.', 'Let\'s see the rest of this place.', 'C:I should learn this island properly.'],
  goal_experiment: ['What if {x}?', 'O:I wonder what happens if I put {x} together.', 'Let me try something: {x}.', 'My hands want to make something. {x}?', 'There has to be more to {x}.'],
  goal_experiment_focus: ['There must be a way to {x}. Maybe {y}?', 'I keep thinking about {x}. {y}?', 'C:If I could {x}, everything would be easier. {y}?'],
  goal_collect: ['That {x} looks interesting.', 'O:I want to hold a {x}.', 'I\'ll take some {x}. It might be useful.'],
  goal_talk: ['I want to be near {x}.', 'E:I should go talk to {x}.', 'It\'s quiet. Where is {x}?', 'A:I wonder how {x} is doing.', 'N:Is {x} still there? I\'ll check.'],
  goal_teach: ['{x} doesn\'t know how to {y} yet. I\'ll show them.', 'A:I could show {x} how to {y}.', 'Let me teach {x}: {y}.'],
  goal_share: ['{x} looks hungry. I have {y}.', 'A:I\'ll give {x} my {y}.'],
  goal_comfort: ['{x} seems unhappy. I\'ll go to them.', 'A:{x} needs me.', 'Something\'s wrong with {x}.'],
  goal_art: ['I want to make something beautiful.', 'O:I keep thinking about {x}. I want to make it into something.', 'My hands want to shape {x}.'],
  goal_music: ['I want to play.', 'E:Some music would be nice.', 'The {x} is calling me.'],
  goal_make: ['I need {x}. I know how.', 'C:Time to make {x}.', 'I\'m going to make {x}.', 'With {x} things would be better.'],
  goal_fuel: ['The fire is getting low.', 'C:The fire needs feeding before dark.', 'More wood for the fire.'],
  goal_relight: ['The fire went out. I can bring it back.', 'Dark and cold. Light it again.', 'Ashes. They only need asking nicely.', 'C:A home has a fire in it.', 'It is too quiet without the crackle.'],
  goal_stock: ['C:Winter will come. I should store food.', 'We need more food put away.', 'N:What if the food runs out?'],
  goal_garden: ['I\'ll plant {x} near home.', 'C:Plant now, eat later.', 'If I put {x} in the ground, more will grow.'],
  goal_pray: ['I\'ll leave something for the sky.', 'Maybe the sky is listening.', 'The sky gave us gifts. I\'ll give one back.'],
  goal_rest: ['I\'ll sit a while.', 'Just resting.', 'A quiet moment.'],
  goal_wander: ['Nothing pressing. I\'ll wander.', 'Just walking.', 'O:I like the way the light moves.'],
  goal_fish: ['Fish in the water. I can catch one.', 'Fishing.'],
  goal_hunt: ['A rabbit. I could catch it.', 'Hunting.'],
  goal_cookdish: ['O:I wonder what {x} and {y} taste like together.', 'Let me cook something new.'],
  goal_voyage: ['Across the water. I have to know what\'s there.', 'O:The raft is ready. Let\'s go.', 'Time to cross.'],
  goal_return: ['Time to go back home across the water.', 'I miss the big island.'],
  goal_gift: ['I made something for {x}.', 'A:I want to give {x} this.'],
  goal_watch: ['What is {x} doing? I want to see.', 'O:{x} is making something. Let me watch.'],
  goal_home: ['Back to camp.', 'Home before dark.'],
  goal_snare: ['Let\'s see if the snare caught anything.'],
  found_new: ['O:What is that? {x}!', '{x}. I\'ve never seen that before.', 'Look, {x}.', 'Something new: {x}.', 'N:{x}... is that safe?'],
  handled_new: ['So this is {x}. {y}', 'I\'m holding {x}. {y}', '{x}: {y}'],
  discovery: ['It worked! {x}!', 'I made {x}! I didn\'t know I could.', 'O:Oh! {x}! What else is possible?', 'Look what I did. {x}.'],
  discovery_struct: ['I built {x}!', 'A {x}, made with my own hands.'],
  experiment_fail: ['Nothing. {x} doesn\'t do anything.', 'No, not like that.', 'Hm. {x}, nothing.', 'N:That was stupid.', 'Hmph.', 'C:Now I know one more way it doesn\'t work.', 'E:Ha! Nothing at all.', 'O:Not that. Something else then.', 'That\'s not it.'],
  insight_general: ['Wait — it doesn\'t have to be {x}. Anything like it works.', 'I see now: the trick isn\'t {x} itself, it\'s what {x} is like.'],
  learned_watch: ['I saw how {x} did it: {y}.', 'So that\'s how you {y}. I watched {x}.'],
  learned_taught: ['{x} showed me how to {y}!', 'I understand now. {x} taught me to {y}.'],
  sick: ['My stomach... something I ate. {x}?', 'I feel terrible. It must have been the {x}.', 'N:I\'m sick. Was it the {x}? I\'ll never eat that again.'],
  ate_good: ['Better.', 'There. The hollow is gone.', 'Sweet enough.', 'Mm. {x}.', '{x}. Good.', 'That {x} was good.', 'Filling.'],
  ate_fav: ['{x}! My favourite.', 'Nothing beats {x}.'],
  ate_bad: ['Ugh. {x}.', 'Not nice: {x}.', 'I\'d rather not eat {x} again.'],
  spoiled: ['My {x} went bad.', 'The {x} rotted. Waste.'],
  stung: ['Ow! OW! The bees!', 'Stung! They don\'t want me near.', 'N:Never again. Those bees.'],
  cold: ['My teeth won\'t stay still.', 'I can see my breath.', 'I\'m freezing.', 'The cold is in my bones.'],
  rained_on: ['The sky is leaking again.', 'O:Every drop makes its own little ring.', 'Soaked through.', 'This rain gets into everything.', 'N:Wet and cold and miserable.'],
  slept_well: ['The light woke me gently.', 'O:Where do I go when I sleep?', 'I slept well.', 'Morning. I feel good.', 'E:A new day!'],
  slept_badly: ['I barely slept.', 'The ground is hard. My back hurts.', 'Cold all night.'],
  fire_seen: ['FIRE! The sky set a tree on fire!', 'The tree is burning... it\'s warm, and terrible.', 'O:The burning tree. Light and heat in one.'],
  fire_out: ['Only ash now.', 'The warm thing is gone again.', 'C:I should have fed it.', 'The fire died.', 'Our fire went out.'],
  gift_seen: ['Something fell from the sky! {x}!', 'The sky dropped {x}... for us?', 'O:A gift. From up there.', 'N:Something fell from nowhere. {x}.'],
  whisper: ['A strange feeling about {x}.', 'Something in the wind... {x}.', 'I can\'t stop thinking about {x}.'],
  lonely: ['I miss {x}.', 'It\'s lonely without {x}.', 'Where are you, {x}?'],
  glad_other: ['There\'s {x}.', 'Good, {x} is here.', 'A:I\'m glad {x} is near.'],
  talk_good: ['{x} understood me!', 'We\'re finding words together.', 'E:I like talking with {x}.'],
  talk_confused: ['I don\'t understand {x}.', '{x} said something. I don\'t know what it means.', 'What does "{y}" mean?'],
  new_word: ['"{w}" must mean {x}.', 'I think "{w}" means {x}.', 'A new word: "{w}" — {x}.'],
  named: ['{n}. That\'s what they call me. I like it.', 'I am {n}.'],
  sprout_insight: ['The seeds I dropped... they grew! Things grow from seeds!', 'Where I ate, something is growing. Seeds make plants!'],
  islet_seen: ['There\'s land across the water!', 'O:Another island. I have to get there.', 'Something dark on the sea. Land?'],
  goal_odyssey: ['There is more out there. Let\'s go and see.', 'O:Pack what we can carry. The sea is calm.', 'I wonder what is past the edge.'],
  goal_homeward: ['I miss our own fire.', 'It is time to go home.', 'I keep thinking of our island.'],
  goal_trek: ['What is over that rise?', 'Let\'s walk until everything is new.', 'We have seen all of this. Further.'],
  new_land: ['Nobody has ever stood here. Nobody.', 'It smells different. The ground is different.', 'All this. Who knew there was all this?'],
  carry: ['I have you, {x}. We are going home.', 'Hold on, {x}. Just hold on.'],
  came_home: ['Home. It looks smaller. It looks perfect.', 'There it is. Our island.'],
  horizon: ['It keeps going. The world keeps going.', 'More land! And behind it, more!'],
  voyage_done: ['We made it across!', 'Land! The other island!'],
  plan_fail_tool: ['I can\'t do that without {x}.', 'I need {x} for this.', 'If only I had {x}.'],
  plan_fail: ['That didn\'t work out.', 'Hm. Plans change.', 'Not now, then.'],
  salty: ['Bleh! This water burns my throat!', 'Salty! I can\'t drink this.'],
  stuck_gather: ['It was here before. I\'m sure of it.', 'Picked clean.', 'It\'s gone. Someone got there first.', 'Nothing left here.'],
  warned: ['{x} says the {y} is bad. I\'ll be careful.', 'So the {y} made {x} sick. Good to know.'],
  told_where: ['{x} says there\'s {y} at the {z}.', 'The {z}. {x} found {y} there.'],
  collapse: ['I can\'t... stand...', 'Everything is going dark.'],
  recover: ['I\'m still here.', 'I can stand again.'],
  helped: ['{x} helped me. I won\'t forget it.', '{x} looked after me.'],
  missed: ['{x} is gone across the water.'],
  saw_other_sick: ['{x} doesn\'t look well.'],
  admire: ['{x} is so clever.', 'A:I\'m lucky {x} is here.'],
  offering_answered: ['I gave to the sky, and the sky gave back!', 'It answered! The sky answered!'],
  mirror: ['Who is that? ...Is that me?', 'That face in the metal. It moves when I move. It\'s me!'],
  amb_start: ['I keep thinking about {x}. I can\'t let it go.', 'One day: {x}. I want that.', 'O:What if we had {x}? Really had it?', 'C:{x}. I\'ll need to do it piece by piece.', 'A:{x}. We would both like that.'],
  amb_idea: ['{x}... I think I see it now. For {y}.', 'Wait. {x}. That could be the way to {y}.', 'It has been turning in my head all day. {x}?'],
  amb_done: ['I thought about {x} for so long. And here it is.', 'It\'s real. {x}. It\'s real.'],
  amb_drop: ['Maybe not {x}. Not yet.', 'I\'ll put {x} away for now.'],
  goal_dream: ['A little closer to {x}.', 'One more piece for {x}.', 'C:Piece by piece: {x}.', 'O:I can almost see it. {x}.'],
  goal_work: ['Another stone. Then another.', 'It gets bigger every day.', 'C:Steady. One load at a time.', 'A:We\'re making this together.'],
  goal_makeup: ['I don\'t like this quiet. I\'ll go to {x}.', 'A:I should say sorry to {x}.', 'It doesn\'t matter who started it.'],
  goal_rescue: ['{x} is over there alone. I\'m going.', 'Hold on, {x}. I\'m coming across.'],
  goal_beacon: ['Time to light the tower.', 'If anyone is out there, they\'ll see.'],
  work_start: ['Here. This is the place for {x}.', 'Big. Bigger than us. {x}.'],
  work_half: ['Half of it is standing already.', 'I can see what it wants to be now.'],
  work_done: ['We made that. Us.', 'I want to stand here and look at it for a while.'],
  ruin_end: ['They lit a fire and somebody answered. We could do that. We could build a tower.'],
  answer: ['There\'s a light. There\'s a LIGHT. Out there!', 'Someone is out there. Someone saw us!'],
  year: ['The light looks like that first morning.', 'It has all come round again.'],
  heard_story: ['I like how {x} tells about {y}.', 'Every time, {x} makes {y} a bit bigger.', 'I could hear about {y} again.'],
  quarrel: ['{x} doesn\'t listen!', 'Fine. FINE. I don\'t need {x}.', 'N:Why did I say that to {x}?', 'It was only about {y}. Why am I so cross?'],
  rabbit_near: ['It came so close. It has such quick breath.'],
  l_snow: ['The snow sticks together! Look!', 'It wants to be round. And then rounder.'],
  l_stars: ['So many. Has anyone ever counted them?', 'If I lie still, I think I\'m falling up.', 'They were here before us.'],
  sky_voice: ['A voice from the sky!', 'The sky spoke to me.']
};

K.think = function (a, key, vars, extra) {
  var tpls = K.VOICE[key];
  if (!tpls) return;
  var tr = a.traits, map = { O: tr.open, C: tr.consc, E: tr.extra, A: tr.agree, N: tr.neuro };
  var recent = a.lastSaid = a.lastSaid || [];
  var tpl = K.wpick(tpls, function (s) {
    if (recent.indexOf(s) >= 0) return 0.001; // not the same words again so soon
    var m = /^([OCEAN]):/.exec(s);
    return m ? Math.max(0.02, (map[m[1]] - 0.45) * 2) : 0.6;
  }) || tpls[0];
  recent.push(tpl); if (recent.length > 26) recent.shift();
  var text = tpl.replace(/^[OCEAN]:/, '');
  vars = vars || {};
  text = text.replace(/\{(\w)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ''; });
  text = text.charAt(0).toUpperCase() + text.slice(1).replace(/([.!?] )([a-z])/g, function (_, p, q) { return p + q.toUpperCase(); });
  var W = K.W;
  var last = a.thoughts[a.thoughts.length - 1];
  if (last && last.text === text && W.t - last.t < 600) return;
  a.thoughts.push({ t: W ? W.t : 0, text: text, k: key, x: extra || null });
  if (a.thoughts.length > 80) a.thoughts.splice(0, a.thoughts.length - 80);
};

// ---- dreams: replay the day's strongest memories, sometimes with an idea hidden inside
K.DREAM_OPEN = ['I dreamt ', 'In my dream ', 'Last night I dreamt ', 'I had a dream: '];
K.DREAM_TWIST = [
  ', but everything was made of water', ', and the sky was watching', ', and {o} was there, laughing', ', but it was night and the stars were very close',
  ', and the island was tiny, small enough to hold', ', and I could fly over all of it', ', but I could not find my way home', ', and it went on and on', ', and nobody needed words'
];

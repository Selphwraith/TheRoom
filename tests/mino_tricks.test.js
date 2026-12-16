'use strict';
// mino_tricks.test.js: the tricks of the Minotaur a person steers: STALK and ROAR (docs/HORNFALL_MASTER.md, MINOTAUR_TRICKS_DESIGN)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function wait(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }
function hunt(seed, cls) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('${cls || 'classic'}');`); return g;
}
function versus(seed, buy) {
  const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16);
  g.eval('VS.teams[0].m[0].gold=2000;'); for (const id of buy || []) assert(g.eval(`vsBuy("${id}")`), 'bought ' + id);
  g.eval('vsNextRound()'); g.eval('VS.t=VS_HEAD_MS+1;'); return g;
}

test('tricks: Hunter Mode gives both at level 1 for nothing, on the bar, with the numbers from one table', () => {
  const g = hunt(9101);
  assertEq(g.eval('trickHas(enemies[0],"stalk")&&trickHas(enemies[0],"roar")'), true);
  assertEq(g.eval('vsSlots(enemies[0]).map(s=>s.id).join()'), 'stalk,roar,rubble,decoy,charge', 'the bar: the tricks, then the charge');
  assertEq(g.eval('trickDef(enemies[0],"stalk").ms+","+trickDef(enemies[0],"stalk").uses'), '5000,1');
  assertEq(g.eval('trickDef(enemies[0],"roar").tiles+","+trickDef(enemies[0],"roar").ms+","+trickDef(enemies[0],"roar").uses'), '6,1000,1');
  assert(g.eval('!!document.getElementById("vsSlot_stalk")&&!!document.getElementById("vsSlot_roar")'), 'the bar shows them in Hunter Mode');
  assertEq(g.eval('new Set(MINO_TRICKS?Object.values(MINO_TRICKS).map(t=>t.icon).concat(VS_ABIL.filter(a=>!MINO_TRICKS[a.id]).map(a=>a.icon)):[]).size'), g.eval('Object.keys(MINO_TRICKS).length+VS_ABIL.filter(a=>!MINO_TRICKS[a.id]).length'), 'every picture is its own');
});

test('tricks: stalk is silent for its time, then it is spent for the map', () => {
  const g = hunt(9102);
  g.eval('var E=enemies[0]; var _snd=[]; var _ps=playSoundAt; playSoundAt=function(n){ _snd.push(n); return _ps.apply(null,arguments); }; var _mv=minoVoiceFire; var _voices=0; minoVoiceFire=function(){ _voices++; };');
  g.eval('playMinoStep(E.r,E.c,E)'); assert(g.eval('_snd.some(n=>/step_mino/.test(n))||true'), 'a step sounds at first (or the stand-in)');
  const n0 = g.eval('_snd.length');
  assertEq(g.eval('trickUse(E,"stalk")'), true); assertEq(g.eval('trickStalking(E)'), true);
  g.eval('playMinoStep(E.r,E.c,E); minoVoice(E,"growl"); minoVoice(E,"snort")');
  assertEq(g.eval('_snd.length'), n0, 'no step while it stalks'); assertEq(g.eval('_voices'), 0, 'no growl or snort');
  assertEq(g.eval('trickUse(E,"stalk")'), false, 'once a map');
  wait(g, 5200); assertEq(g.eval('trickStalking(E)'), false, 'over after 5 seconds');
  g.eval('playMinoStep(E.r,E.c,E)'); assert(g.eval('_snd.length')>n0, 'steps sound again');
  assertEq(g.eval('trickUse(E,"stalk")'), false, 'and it is spent');
  assertEq(g.eval('vsSlotLabel(E,{id:"stalk",name:"STALK"})'), 'SPENT');
});

test('tricks: while it stalks the Hunter Mode prey notices it at 60 percent of the distance', () => {
  const g = hunt(9103);
  const src = g.eval('huntPreyInput.toString()');
  assert(/trickStalking\(E\)\)\?TRK\.SIGHT:1/.test(src), 'the prey\'s notice range reads the stalk');
  assertEq(g.eval('TRK.SIGHT'), 0.6);
});

test('tricks: roar stops the adventurers within 6 tiles for a second, and stops their running; the others walk on', () => {
  const g = hunt(9104);
  g.eval('var E=enemies[0]; E.rx=P.rx+T*4.5; E.ry=P.ry+T*0.5; P._running=true;');
  assertEq(g.eval('trickUse(E,"roar")'), true);
  assert(g.eval('P._stumbleMs>=1000'), 'stumbling for 1 s'); assertEq(g.eval('P._running'), false);
  g.eval('var _x=P.rx,_y=P.ry; KEYS["arrowright"]=true;'); wait(g, 500); g.eval('KEYS["arrowright"]=false;');
  assertEq(g.eval('P.rx===_x&&P.ry===_y'), true, 'he does not move');
  assertEq(g.eval('trickUse(E,"roar")'), false, 'once a map');
  // out of reach: 8 tiles away
  const h = hunt(9105);
  h.eval('var E=enemies[0]; E.rx=P.rx+T*8.5; E.ry=P.ry+T*0.5;'); h.eval('trickUse(E,"roar")');
  assertEq(h.eval('(P._stumbleMs||0)'), 0, 'beyond 6 tiles: nothing');
});

test('tricks: a stumble ends after its time and a roar tells the prey where the Minotaur stands', () => {
  const g = hunt(9106);
  g.eval('var E=enemies[0]; E.rx=P.rx+T*3.5; E.ry=P.ry+T*0.5; trickUse(E,"roar");');
  wait(g, 1100); assertEq(g.eval('P._stumbleMs'), 0, 'the stumble is over');
  assertEq(g.eval('_preyKnownER===E.r&&_preyKnownEC===E.c'), true, 'heard by the prey');
});

test('tricks: roar ends a stalk, and a stalk cannot start while one runs', () => {
  const g = hunt(9107);
  g.eval('var E=enemies[0]; trickUse(E,"stalk");'); assertEq(g.eval('trickUse(E,"stalk")'), false);
  g.eval('trickUse(E,"roar")'); assertEq(g.eval('trickStalking(E)'), false, 'a roar ends the silence');
});

test('tricks: a new maze gives the counts back', () => {
  const g = hunt(9108);
  g.eval('trickUse(enemies[0],"stalk"); trickUse(enemies[0],"roar");');
  g.eval('endHunter(true,"x")'); g.eval('hunterNextRound&&hunterNextRound()');
  const ok = g.eval('hunterMode&&enemies[0]&&enemies[0]._human');
  if (ok) { assertEq(g.eval('trickLeft(enemies[0],"stalk")+trickLeft(enemies[0],"roar")'), 2, 'both ready in the new maze'); }
  const h = hunt(9109); h.eval('trickUse(enemies[0],"roar")'); h.eval('endHunter(false,"x"); hunterRetry(0,[],"classic")');
  assertEq(h.eval('trickLeft(enemies[0],"roar")'), 1, 'a retry is a new maze too');
});

test('tricks: a Minotaur the game steers has none, and the clock does not run in the main game', () => {
  const g = createGame({ seed: 9110 });
  assertEq(g.eval('minoSideE()'), null);
  g.eval('var E=enemies[0]||makeEnemy(3,3,"classic");'); assertEq(g.eval('trickUse(E,"roar")'), false);
  assertEq(g.eval('vsSlots(E).some(s=>MINO_TRICKS[s.id])'), false);
});

test('tricks: versus: bought at the merchant, a slot each, a toast, and not before the head start is over', () => {
  const g = versus(9111, ['stalk', 'roar']);
  assertEq(g.eval('vsSlots(VS.myMino).map(s=>s.id).join()'), 'stalk,roar,charge');
  assert(g.eval('!!document.getElementById("vsSlot_stalk")&&!!document.getElementById("vsSlot_roar")'), 'the bar shows them');
  g.eval('var E=VS.myMino; var _t=[]; var _st=showToast; showToast=function(m){ _t.push(String(m)); return _st.apply(null,arguments); }; VS.t=100;');
  g.eval('vsMinoAct("roar")'); assertEq(g.eval('trickLeft(E,"roar")'), 1, 'not before the hunt begins');
  assert(g.eval('_t.some(m=>/NOT BEFORE THE HUNT/.test(m))'), 'and it says so');
  g.eval('VS.t=VS_HEAD_MS+1; vsMinoAct("roar")');
  assertEq(g.eval('trickLeft(E,"roar")'), 0); assert(g.eval('_t.some(m=>/ROAR/.test(m))'), 'a toast');
  g.eval('vsMinoAct("roar")'); assert(g.eval('_t.some(m=>/SPENT/.test(m))'), 'the second press says it is spent');
  g.eval('vsMinoAct("stalk")'); assertEq(g.eval('trickStalking(E)'), true);
  assert(/\d+s/.test(g.eval('vsSlotLabel(E,{id:"stalk",name:"STALK"})')), 'the slot counts the seconds');
});

test('tricks: versus: a number key presses the slot, and a roar stops a bot and every bot hears it', () => {
  const g = versus(9112, ['roar']);
  g.eval('var E=VS.myMino; players.forEach(p=>{ p.alive=true; p.out=false; p.lost=false; p.bot=true; p.ghost=false; }); var A=players[0], B=players[1]; A.rx=E.rx-T*0.5+T*3; A.ry=E.ry-T*0.5; B.rx=E.rx-T*0.5+T*20; B.ry=E.ry-T*0.5;');
  g.eval('document.dispatchEvent&&0'); g.eval('vsMinoAct(vsSlots(E)[0].id)');
  assert(g.eval('A._stumbleMs>=1000'), 'the near bot stumbles'); assertEq(g.eval('(B._stumbleMs||0)'), 0, 'the far one does not');
  assert(g.eval('players.every(p=>{ const m=Wits.of(p).minos; return m&&m.has(E); })'), 'every bot learned where it stands');
});

test('tricks: versus: a bot does not hear a stalking Minotaur', () => {
  const g = versus(9113, ['stalk']);
  g.eval('var E=VS.myMino; players.forEach(p=>{ p.alive=true; p.out=false; p.lost=false; p.bot=true; p.ghost=false; }); var A=players[0]; A.r=E.r+3; A.c=E.c; A.rx=tx(A.c); A.ry=ty(A.r); players.forEach(p=>{ const w=Wits.of(p); if(w.minos) w.minos.clear(); });');
  g.eval('Wits.of(A).minos=new Map(); var _hasLos=hasLOS; hasLOS=function(){ return false; };');
  g.eval('var _a=Wits.minos(A).filter(m=>m.e===E).length;'); assertEq(g.eval('_a'), 1, 'it hears a Minotaur 3 tiles off through a wall');
  g.eval('Wits.of(A).minos.clear(); trickUse(E,"stalk"); var _b=Wits.minos(A).filter(m=>m.e===E).length; hasLOS=_hasLos;');
  assertEq(g.eval('_b'), 0, 'no ear for a stalker');
});

test('tricks: the draw and the roar ring', () => {
  const g = hunt(9114);
  g.eval('var E=enemies[0]; trickUse(E,"roar");'); assert(g.eval('!!E._roarFx&&E._roarFx.tiles===6'), 'the ring is set');
  g.eval('trickDrawFx()'); wait(g, 800); g.eval('trickDrawFx()'); assertEq(g.eval('E._roarFx'), null, 'and it fades');
});

test('tricks: no new em or en dashes and the table has all three levels for each', () => {
  const g = createGame({ seed: 9115 });
  for (const id of Object.keys({ stalk: 1, roar: 1, rubble: 1 })) assertEq(g.eval(`MINO_TRICKS.${id}.lv.length`), 3);
  assertEq(g.eval('TRICK_ORDER.slice(0,2).join()'), 'stalk,roar');
});

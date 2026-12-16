'use strict';
// mino_decoy.test.js: the DECOY trick: a false Minotaur that walks the hall, fools bots and the prey, and can catch no one
// (docs/HORNFALL_MASTER.md, MINOTAUR_TRICKS_DESIGN, step 3)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function wait(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }
function hunt(seed, cls) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('${cls || 'classic'}');`);
  g.eval('function far(){ P.r=1; P.c=1; P.rx=tx(1); P.ry=ty(1); } var _pi=huntPreyInput;'); // helper: the prey out of the way
  return g;
}
function versus(seed, buy) {
  const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16);
  g.eval('VS.teams[0].m[0].gold=2000;'); for (const id of buy || []) assert(g.eval(`vsBuy("${id}")`), 'bought ' + id);
  g.eval('vsNextRound()'); g.eval('VS.t=VS_HEAD_MS+1;'); return g;
}

test('decoy: the numbers, the bar and the merchant', () => {
  const g = hunt(9301);
  assertEq(g.eval('MINO_TRICKS.decoy.lv.map(l=>l.ms+"/"+l.cd+"/"+l.n).join()'), '6000/25000/1,9000/25000/1,9000/18000/2');
  assertEq(g.eval('vsSlots(enemies[0]).map(s=>s.id).join()'), 'stalk,roar,rubble,decoy,charge');
  assert(g.eval('VS_ABIL.some(a=>a.id==="decoy"&&a.cost===150&&a.bot===false)'), 'at the versus merchant');
  assertEq(g.eval('vsSlotLabel(enemies[0],{id:"decoy",name:"DECOY"})'), 'DECOY', 'no count: any number a map');
});

test('decoy: it is of his kind, starts where he stands, walks the way he faces along the hall, and is never in enemies', () => {
  const g = hunt(9302, 'scout');
  g.eval('var E=enemies[0]; huntPreyInput=function(){ return {x:0,y:0}; }; far();');
  // face a way that is open
  g.eval('for(const d of [["right",0,1],["left",0,-1],["down",1,0],["up",-1,0]]) if(wk2x2(E.r+d[1],E.c+d[2])){ E.dir=d[0]; break; } var r0=E.r,c0=E.c;');
  assertEq(g.eval('trickUse(E,"decoy")'), true);
  assertEq(g.eval('decoyLive().length'), 1); assertEq(g.eval('enemies.length'), 1, 'not a real Minotaur');
  g.eval('var D=decoyLive()[0];'); assertEq(g.eval('D.variant'), 'scout'); assertEq(g.eval('D.r===r0&&D.c===c0'), true);
  g.eval('var seen=[]; var _snd=[]; var _ps=playSoundAt; playSoundAt=function(n){ _snd.push(n); return _ps.apply(null,arguments); };');
  let ok = true; for (let i = 0; i < 180; i++) { g.tick(16); if (!g.eval('wk2x2(D.r,D.c)')) ok = false; }
  assert(ok, 'it only ever stands where a Minotaur can');
  assert(g.eval('Math.abs(D.r-r0)+Math.abs(D.c-c0)>=2'), 'it walked: ' + g.eval('Math.abs(D.r-r0)+Math.abs(D.c-c0)'));
  assert(g.eval('_snd.some(n=>/step_mino/.test(n))'), 'with footsteps');
  assertEq(g.eval('E.r===r0&&E.c===c0'), true, 'he stays where he was');
});

test('decoy: gone after 6 s, and 25 s before the next, any number a map', () => {
  const g = hunt(9303);
  g.eval('var E=enemies[0]; huntPreyInput=function(){ return {x:0,y:0}; }; far(); trickUse(E,"decoy");');
  assertEq(g.eval('trickUse(E,"decoy")'), false, 'not at once');
  assert(/^\d+s$/.test(g.eval('vsSlotLabel(E,{id:"decoy",name:"DECOY"})')), 'the slot counts the wait');
  wait(g, 5500); assertEq(g.eval('decoyLive().length'), 1, 'still walking at 5.5 s');
  wait(g, 1200); assertEq(g.eval('decoyLive().length'), 0, 'gone after 6 s and its fade');
  wait(g, 17000); assertEq(g.eval('trickUse(E,"decoy")'), false, 'not at 24 s');
  wait(g, 1800); assertEq(g.eval('trickUse(E,"decoy")'), true, 'again after 25 s');
  for (let i = 0; i < 4; i++) { g.eval('TRK.t+=25001;'); assertEq(g.eval('trickUse(E,"decoy")'), true, 'no limit a map'); }
});

test('decoy: an adventurer who touches it sees it fade, unharmed; it catches no one and sets off no mine', () => {
  const g = hunt(9304);
  g.eval('var E=enemies[0]; huntPreyInput=function(){ return {x:0,y:0}; }; far(); for(const d of [["right",0,1],["left",0,-1],["down",1,0],["up",-1,0]]) if(wk2x2(E.r+d[1],E.c+d[2])){ E.dir=d[0]; break; }');
  g.eval('trickUse(E,"decoy"); var D=decoyLive()[0]; var v=D._v; var hp0=P.hp;');
  // a mine of the prey's right in its way
  g.eval('var mr=E.r+v[0], mc=E.c+v[1]; traps.push({r:mr,c:mc,owner:"player",def:WEAPONS.mine}); var nT=traps.length;');
  wait(g, 1500);
  assertEq(g.eval('traps.length'), g.eval('nT'), 'the mine lies there still'); assertEq(g.eval('decoyLive().length'), 1, 'and the decoy walks on');
  assertEq(g.eval('D.stunned'), false);
  // the prey steps into it
  g.eval('P.r=D.r; P.c=D.c; P.rx=D.rx-T*0.5; P.ry=D.ry-T*0.5; E.r=ROWS-3; E.c=COLS-3; E.rx=tx(E.c); E.ry=ty(E.r);');
  wait(g, 600);
  assertEq(g.eval('decoyLive().length'), 0, 'it fades at a touch');
  assertEq(g.eval('P.alive&&hunterMode&&phase==="PLAY"'), true, 'and the hunt goes on: no catch');
});

test('decoy: the Hunter Mode prey takes one in its sight for the hunter, unless the real one is nearer and in sight', () => {
  const g = hunt(9305);
  g.eval('var E=enemies[0]; trickUse(E,"decoy"); var D=decoyLive()[0]; var _hl0=hasLOS; hasLOS=function(){ return true; };');
  g.eval('D.r=P.r; D.c=P.c+4; E.r=P.r+30>ROWS-2?P.r-30:P.r+30; E.c=P.c;');
  assertEq(g.eval('decoyFools(P,E,10)===D'), true, 'fooled: the decoy is 4 off, the hunter 30');
  g.eval('E.r=P.r; E.c=P.c+2;'); assertEq(g.eval('decoyFools(P,E,10)'), null, 'the real one is nearer: not fooled');
  g.eval('D.c=P.c+25; E.r=P.r+30>ROWS-2?P.r-30:P.r+30;'); assertEq(g.eval('decoyFools(P,E,10)'), null, 'out of its sight: nothing');
  g.eval('hasLOS=function(){ return false; }; D.c=P.c+4;'); assertEq(g.eval('decoyFools(P,E,10)'), null, 'behind a wall: nothing');
  g.eval('hasLOS=_hl0;');
  assert(/decoyFools\(P,E,/.test(g.eval('huntPreyInput.toString()')), 'the prey asks');
});

test('decoy: versus: bots know it as a Minotaur while it walks and forget it when it is gone', () => {
  const g = versus(9306, ['decoy']);
  g.eval('var E=VS.myMino; players.forEach(p=>{ p.alive=true; p.out=false; p.lost=false; p.bot=true; p.ghost=false; p.r=1; p.c=1; p.rx=tx(1); p.ry=ty(1); }); var A=players[0];');
  assertEq(g.eval('vsSlots(E).map(s=>s.id).join()'), 'decoy,charge');
  g.eval('vsMinoAct("decoy"); var D=decoyLive()[0]; var _hl0=hasLOS; hasLOS=function(){ return true; }; A.r=D.r; A.c=D.c+5;');
  assertEq(g.eval('Wits.minos(A).some(m=>m.e===D&&m.seen)'), true, 'seen as a Minotaur');
  assertEq(g.eval('enemies.indexOf(D)'), -1);
  g.eval('D._fade=10;'); assertEq(g.eval('Wits.minos(A).some(m=>m.e===D)'), false, 'a fading one is no danger');
  g.eval('hasLOS=_hl0; DECOY.list.length=0;'); assertEq(g.eval('Wits.minos(A).some(m=>m._decoy)'), false);
});

test('decoy: a new maze has none, a Minotaur the game steers sends none, and drawing it does not throw', () => {
  const g = hunt(9307);
  g.eval('var E=enemies[0]; trickUse(E,"decoy");'); g.eval('decoyDraw(function(){ return true; })'); g.tick(16);
  g.eval('endHunter(false,"x"); hunterRetry(0,[],"classic")');
  assertEq(g.eval('decoyLive().length'), 0, 'none in the new maze');
  const h = createGame({ seed: 9308 }); h.eval('initGame()'); h.eval('var E=enemies[0]||makeEnemy(3,3,"classic");');
  assertEq(h.eval('trickUse(E,"decoy")'), false);
});

test('decoy: the prey runs from it (it flees while a decoy is near and in sight, the hunter far off)', () => {
  const g = hunt(9309);
  g.eval('var E=enemies[0]; E.r=ROWS-3; E.c=COLS-3; E.rx=tx(E.c); E.ry=ty(E.r); _preyKnownER=-1; _preyLostSightAt=-1e9; _preyPausedUntil=0;');
  g.eval('huntPreyInput(); var f0=!!P._fleeing;');
  g.eval('trickUse(E,"decoy"); var D=decoyLive()[0]; D.r=P.r; D.c=P.c+3; D.rx=tx(D.c); D.ry=ty(D.r); D.moving=false; D._left=99999; var _hl1=hasLOS; hasLOS=function(){ return true; }; _preyPausedUntil=0; huntPreyInput(); var f1=!!P._fleeing; hasLOS=_hl1;');
  assertEq(g.eval('f0'), false, 'calm before'); assertEq(g.eval('f1'), true, 'fleeing the decoy');
});

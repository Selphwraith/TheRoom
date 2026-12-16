'use strict';
// bell_lure.test.js: the noisemaker calls every Minotaur (docs/HORNFALL_MASTER.md (BLIND_SIGHT_DESIGN), part A)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function wait(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }
// an ordinary run with one Minotaur of this kind, the adventurer far off and not known to it; a floor spot `BS` for the bell
function run(seed, kind) {
  const g = createGame({ seed }); g.eval('totalRuns=22; tier=1; initGame(); phase="PLAY"; P.alive=true; P.perks=P.perks||{};');
  g.eval(`enemies.length=1; globalThis.M=enemies[0]; M.alive=true; M.stunned=false; M.variant="${kind}"; M.vDef=VARIANTS["${kind}"];
    M.scentR=-1; M.scentC=-1; M.lastKnownR=-1; M.lastKnownC=-1; M.soundR=-1; M.soundC=-1; M._tacChaseUntil=0; M.cachedPath=[];
    (function(){ const ft=floorTiles2x2(); let far=null, fd=-1, bs=null;
      for(const [r,c] of ft){ const d=Math.hypot(r-M.r,c-M.c); if(d>fd){ fd=d; far=[r,c]; } }
      P.r=far[0]; P.c=far[1]; P.rx=tx(P.c); P.ry=ty(P.r); P.spawnR=P.r; P.spawnC=P.c;
      for(const [r,c] of ft){ const d=Math.hypot(r-M.r,c-M.c), a=astar(M.r,M.c,r,c,null,false,2)||[]; if(d>=8&&d<=14&&a.length&&Math.hypot(r-P.r,c-P.c)>16){ bs=[r,c]; break; } }
      globalThis.BS=bs; })();`);
  assert(g.eval('!!BS'), 'a spot for the bell');
  g.tick(16); // the first frame of a maze
  return g;
}
const ring = g => g.eval('globalThis.BELL=bellRing({r:BS[0],c:BS[1]},WEAPONS.noisemaker); typeof BELL');
// steps left on its walk to the bell
const dist = g => g.eval('M.cachedPath.length');

for (const kind of ['classic', 'scout', 'bruiser', 'tactician']) {
  test('bell: a ' + kind + ' with no adventurer walks to the bell, stands when it stops, then goes back to work', () => {
    const g = run(6100 + kind.length, kind);
    assert(g.eval('!!VARIANTS["' + kind + '"]'), 'the kind exists');
    assertEq(ring(g), 'object', 'the bell is laid'); wait(g, 32);
    assert(g.eval('!!M._bell'), 'it is called');
    for (let i = 0; i < 100 && !g.eval('!!M._bell.goal'); i++) g.tick(16);
    const d0 = dist(g);
    wait(g, 3000);
    assert(d0 === 0 || dist(g) < d0 - 2, 'it has walked toward the bell: ' + d0 + ' steps to ' + dist(g));
    for (let i = 0; i < 200 && g.eval('traps.some(t=>t.def.isNoisemaker)'); i++) g.tick(16);
    assertEq(g.eval('traps.some(t=>t.def.isNoisemaker)'), false, 'the bell has stopped');
    wait(g, 400); const at = g.eval('M.r+","+M.c'); wait(g, 1000);
    assertEq(g.eval('M.r+","+M.c'), at, 'it stands and listens');
    assert(g.eval('!!M._bell'), 'still held by it');
    wait(g, 1500); assertEq(g.eval('M._bell'), null, 'two seconds on it is free');
    wait(g, 3000); assert(g.eval('M.r+","+M.c') !== at, 'and walks again');
  });
}

test('bell: a Minotaur that has him, is out of earshot, is mid charge, or is steered by a person is not called', () => {
  const g = run(6110, 'classic');
  g.eval('M.scentR=P.r; M.scentC=P.c;'); assertEq(g.eval('bellCall(M,{r:BS[0],c:BS[1],noiseTimeLeft:5000})'), false, 'it has his scent');
  g.eval('M.scentR=-1; M.scentC=-1;'); assertEq(g.eval('bellCall(M,{r:M.r,c:M.c+31,noiseTimeLeft:5000})'), false, '31 tiles is out of earshot');
  assertEq(g.eval('bellCall(M,{r:M.r,c:M.c+29,noiseTimeLeft:5000})'), true, '29 is not'); g.eval('M._bell=null');
  g.eval('M.state="CHARGING"'); assertEq(g.eval('bellCall(M,{r:BS[0],c:BS[1],noiseTimeLeft:5000})'), false, 'mid charge');
  g.eval('M.state="HUNT"; M._human=true;'); assertEq(g.eval('bellCall(M,{r:BS[0],c:BS[1],noiseTimeLeft:5000})'), false, 'a person steers it');
  g.eval('M._human=false; M.vDef=VARIANTS.tactician; M._tacChaseUntil=performance.now()+5000;');
  assertEq(g.eval('bellCall(M,{r:BS[0],c:BS[1],noiseTimeLeft:5000})'), false, 'a Tactician in its chase');
  g.eval('M._tacChaseUntil=0; M._tacState="waiting_boom";'); assertEq(g.eval('bellCall(M,{r:BS[0],c:BS[1],noiseTimeLeft:5000})'), false, 'a Tactician waiting on its fuse');
});

test('bell: one bell at a time, and twenty seconds before the same adventurer rings again', () => {
  const g = run(6111, 'classic');
  assertEq(g.eval('NOISE_MAX_ACTIVE+","+NOISE_COOLDOWN_MS'), '1,20000');
  assertEq(g.eval('typeof bellRing(P,WEAPONS.noisemaker)'), 'object');
  assertEq(g.eval('bellRing({r:BS[0],c:BS[1]},WEAPONS.noisemaker)'), 'ringing', 'another adventurer, while it rings');
  wait(g, 5200); assertEq(g.eval('traps.some(t=>t.def.isNoisemaker)'), false);
  assertEq(g.eval('bellRing(P,WEAPONS.noisemaker)'), 'hold', 'his own wait is not over');
  assertEq(g.eval('typeof bellRing({r:BS[0],c:BS[1]},WEAPONS.noisemaker)'), 'object', 'another adventurer may');
  wait(g, 15000); assertEq(g.eval('typeof bellRing(P,WEAPONS.noisemaker)'), 'object', 'twenty seconds after his first');
});

test('bell: a person who cannot ring keeps the noisemaker', () => {
  const g = run(6112, 'classic');
  g.eval(`(function(){ for(let i=0;i<2;i++){ const w={r:-1,c:-1,type:'noisemaker',def:WEAPONS.noisemaker}; P.weapons.push(w); hotbarAssign(w); P.activeWeapon=w; } })()`);
  const n0 = g.eval('P.weapons.filter(w=>w.type==="noisemaker").length');
  g.eval('playerFire()');
  assertEq(g.eval('traps.filter(t=>t.def.isNoisemaker&&t.active).length'), 1, 'the first rings');
  assertEq(g.eval('P.weapons.filter(w=>w.type==="noisemaker").length'), n0 - 1);
  g.eval('P.activeWeapon=P.weapons.find(w=>w.type==="noisemaker"); playerFire()');
  assertEq(g.eval('P.weapons.filter(w=>w.type==="noisemaker").length'), n0 - 1, 'a bell rings already: kept');
  wait(g, 5200); g.eval('P.activeWeapon=P.weapons.find(w=>w.type==="noisemaker"); playerFire()');
  assertEq(g.eval('P.weapons.filter(w=>w.type==="noisemaker").length'), n0 - 1, 'his wait is not over: kept');
  assertEq(g.eval('traps.filter(t=>t.def.isNoisemaker).length'), 0);
});

test('bell: the Blind One goes to any bell, then hears no step for ten seconds', () => {
  const g = run(6113, 'blind');
  assertEq(ring(g), 'object'); wait(g, 100);
  assertEq(g.eval('M._bell||null'), null, 'not by the common rule');
  assertEq(g.eval('M.soundR+","+M.soundC'), g.eval('BS[0]+","+BS[1]'), 'its own: the bell is the sound');
  wait(g, 5200);
  assert(g.eval('M._deafLeft>9000'), 'deaf when it stops');
  // he walks: a tile a frame would be heard at once by a Blind One that can hear
  const step = () => g.eval('(function(){ const n=[[0,1],[0,-1],[1,0],[-1,0]].map(d=>[P.r+d[0],P.c+d[1]]).find(q=>wk(q[0],q[1])); P.r=n[0]; P.c=n[1]; P.rx=tx(P.c); P.ry=ty(P.r); })()');
  for (let i = 0; i < 8; i++) { step(); wait(g, 1000); assertEq(g.eval('M.soundR'), -1, 'deaf: second ' + (i + 1)); assertEq(g.eval('minoHasHim(M)'), false); }
  wait(g, 2000); step(); wait(g, 600);
  assert(g.eval('M.soundR>=0'), 'ten seconds on it hears him again');
});

test('bell: a deaf Blind One notices no one in versus, and a bell drowns the dots of steps', () => {
  const g = createGame({ seed: 6114 }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino; E.variant="blind"; E.vDef=VARIANTS.blind; VS.t=VS_HEAD_MS+1; players.forEach(p=>{p.bot=false;}); var A=players[0]; A.r=E.r; A.c=E.c+3; A._movedAt=VS.t; fogCv.width=600; fogCv.height=400;');
  assertEq(g.eval('vsNotices(E,A)'), true, 'heard');
  g.eval('E._deafLeft=5000'); assertEq(g.eval('vsNotices(E,A)'), false, 'deaf');
  g.eval('E._deafLeft=0; E.variant="classic"; E.vDef=VARIANTS.classic; VS.dots=[{r:1,c:1,t:performance.now()}]; traps.push({r:E.r,c:E.c+40,def:WEAPONS.noisemaker,noiseTimeLeft:5000,active:true}); drawFog();');
  assertEq(g.eval('VS.dots.length'), 0, 'no dots while it rings');
  g.eval('camX=0; camY=0; drawFog();'); // the pointer draws, on the screen and off it
  wait(g, 64); assertEq(g.eval('E._bell||null'), null, 'a person is never made to walk');
});

test('bell: a bot rings for any Minotaur that would come, and not for one that has an adventurer or that a person steers', () => {
  const g = createGame({ seed: 6115 }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})'); g.eval('vsNextRound()');
  g.eval(`var B=players.find(p=>p.bot); usePlayer(B); B.wits=null; Wits.of(B).bornAt=-1e9; VS.t=VS_HEAD_MS+1; traps.length=0;
    var E=enemies.find(e=>!e._human)||enemies[0]; E._human=false; E.stunned=false; E.variant="classic"; E.vDef=VARIANTS.classic; E.scentR=-1; E.scentC=-1; E.state="HUNT";
    var give=function(){ var N={r:-1,c:-1,type:"noisemaker",def:WEAPONS.noisemaker}; B.weapons=[N]; B._bellHold=0; traps.length=0; };`);
  if (!g.eval('preySkill()>=WITS.TRAP_SKILL')) return; // a dull bot never rings
  g.eval('give(); E.scentR=B.r; E.scentC=B.c;'); assert(!g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+8,seen:true}])'), 'it has someone: it would not come');
  g.eval('give(); E.scentR=-1; E._human=true;'); assert(!g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+8,seen:true}])'), 'a person steers it');
  g.eval('give(); E._human=false;'); assert(g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+8,seen:true}])'), 'a searching Classic eight off: he rings');
  assertEq(g.eval('B._bellHold'), 20000, 'and his wait begins');
  g.eval('var N={r:-1,c:-1,type:"noisemaker",def:WEAPONS.noisemaker}; B.weapons=[N]; traps.length=0;');
  assert(!g.eval('Wits.lure(B,[{e:E,r:B.r,c:B.c+8,seen:true}])'), 'not again inside twenty seconds');
});

test('bell: a new maze clears the wait and the call', () => {
  const g = run(6116, 'classic');
  ring(g); g.eval('bellRing(P,WEAPONS.noisemaker)'); g.eval('P._bellHold=9000'); wait(g, 32);
  g.eval('initGame(); phase="PLAY";'); wait(g, 32);
  assertEq(g.eval('P._bellHold||0'), 0, 'no wait in a new maze');
  assertEq(g.eval('enemies.every(e=>!e._bell&&!e._deafLeft)'), true);
});

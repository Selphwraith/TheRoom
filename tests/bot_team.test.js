'use strict';
// bot_team.test.js: team play for the versus bots (docs/HORNFALL_MASTER.md (PREY_AI_DESIGN), step E)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// versus round 1: I am an adventurer, every Minotaur is a bot
function vs(seed) {
  const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})'); g.eval('vsNextRound()');
  g.eval('VS.t=VS_HEAD_MS+1; traps.length=0; var M=enemies.filter(e=>!e._human); M.forEach(e=>{ e.stunned=false; e.scentR=-1; e.scentC=-1; e.lastKnownR=-1; e.lastKnownC=-1; e._prey=null; e.variant="classic"; e.vDef=VARIANTS.classic; e.state="HUNT"; e._tacChaseUntil=0; e.cachedPath=[]; e._wanderTarget=null; }); var FT=floorTiles2x2();');
  assert(g.eval('M.length>=2'), 'two or more Minotaur bots');
  return g;
}

test('team: a Minotaur bot that finds nothing where it last knew of him searches round that place, three walks, then stops', () => {
  const g = vs(8801);
  g.eval('var E=M[0]; var C=FT[Math.floor(FT.length/2)]; teamSweepStart(E,C[0],C[1]);');
  assertEq(g.eval('E._sweep.left'), 3);
  for (let i = 0; i < 3; i++) {
    const d = g.eval('(function(){ const q=teamWanderPick(E,FT); return md(q[0],q[1],C[0],C[1]); })()');
    assert(d >= 3 && d <= 10, 'walk ' + (i + 1) + ' is 3 to 10 tiles from where he was lost: ' + d);
  }
  assertEq(g.eval('E._sweep.left'), 0);
  g.eval('teamWanderPick(E,FT)'); assertEq(g.eval('E._sweep'), null, 'the search is over');
  g.eval('teamSweepStart(E,C[0],C[1]); VS.t+=TEAM.SWEEP_MS+1; teamWanderPick(E,FT);'); assertEq(g.eval('E._sweep'), null, 'and it does not outlive its time');
});

test('team: a wandering Minotaur bot keeps away from where the others are and are going', () => {
  const g = vs(8802);
  g.eval('var E=M[0], O=M[1]; var A=FT[0]; var far=FT.filter(t=>md(t[0],t[1],A[0],A[1])>=30).slice(0,30), near=FT.filter(t=>md(t[0],t[1],A[0],A[1])<=3).slice(0,2); M.forEach(o=>{ if(o!==E){ o.r=A[0]; o.c=A[1]; o._wanderTarget=[A[0],A[1]]; } });');
  assert(g.eval('far.length>=10&&near.length>=1'), 'a pool with both');
  let farPicks = 0; for (let i = 0; i < 20; i++) if (g.eval('(function(){ const q=teamWanderPick(E,near.concat(far)); return md(q[0],q[1],A[0],A[1])>=30; })()')) farPicks++;
  assertEq(farPicks, 20, 'always a place far from the pack');
});

test('team: none of it in the main game, for a person, or when switched off', () => {
  const g = vs(8803);
  g.eval('var E=M[0];');
  g.eval('E._human=true'); assertEq(g.eval('teamWanderPick(E,FT)'), null, 'a person steers it'); g.eval('teamSweepStart(E,5,5)'); assertEq(g.eval('E._sweep||null'), null); g.eval('E._human=false');
  g.eval('VS_TEAM=false'); assertEq(g.eval('teamWanderPick(E,FT)'), null, 'switched off'); g.eval('VS_TEAM=true');
  const n = createGame({ seed: 8804 }); n.eval('totalRuns=22; tier=3; initGame(); phase="PLAY";');
  assertEq(n.eval('teamWanderPick(enemies[0],floorTiles2x2())'), null, 'the main game is as it was');
  n.eval('teamSweepStart(enemies[0],5,5)'); assertEq(n.eval('enemies[0]._sweep||null'), null);
});

test('team: while one Minotaur has an adventurer, the nearest free one goes to cut him off on his way to the exit; only one does', () => {
  const g = vs(8805);
  g.eval(`var A=players.find(p=>playerIn(p)); VS.minoKnows=true;
    (function(){ let best=null; for(const [r,c] of FT){ const d=VS.exitDist[r][c]; if(d>=30&&d<=60){ best=[r,c]; break; } } A.r=best[0]; A.c=best[1]; A.rx=tx(A.c); A.ry=ty(A.r); })();
    var C=M[0], F=M[1]; C._prey=A; C.scentR=A.r; C.scentC=A.c; C.r=A.r; C.c=A.c; M.forEach(o=>{ if(o!==C){ o.scentR=-1; } });
    (function(){ for(const [r,c] of FT){ const d=md(r,c,A.r,A.c); if(d>=10&&d<=TEAM.FLANK_MAX-4){ F.r=r; F.c=c; F.rx=tx(c); F.ry=ty(r); if(teamCutOff(F,A)) break; } } })(); // the Minotaurs start further apart now: the free one is set near enough to be sent`);
  const cut = g.eval('teamCutOff(F,A)');
  assert(cut, 'a place to wait');
  const dA = g.eval('VS.exitDist[A.r][A.c]'), dC = g.eval('(function(){ const q=teamCutOff(F,A); let m=1e9; for(const [r,c] of [[q[0],q[1]],[q[0]-1,q[1]],[q[0],q[1]-1],[q[0]-1,q[1]-1]]) if(VS.exitDist[r]&&VS.exitDist[r][c]>=0) m=Math.min(m,VS.exitDist[r][c]); return m; })()');
  assert(dC < dA - 4, 'it is ahead of him on his way out: ' + dC + ' against ' + dA);
  g.eval('VS._teamAt=-1e9; teamTick();');
  const fl = g.eval('M.filter(o=>o._flank&&o._flank.who===A).length'); assertEq(fl, 1, 'one Minotaur cuts him off');
  assertEq(g.eval('C._flank||null'), null, 'not the one that has him');
  assertEq(g.eval('(function(){ const f=M.find(o=>o._flank); return f.lastKnownR===f._flank.r&&f.lastKnownC===f._flank.c; })()'), true, 'it walks there');
  g.eval('VS._teamAt=-1e9; teamTick();'); assertEq(g.eval('M.filter(o=>o._flank&&o._flank.who===A).length'), 1, 'still one');
  // he is at the exit already: nothing to cut
  g.eval('A.r=EXIT.r; A.c=EXIT.c;'); assertEq(g.eval('teamCutOff(F,A)'), null);
});

test('team: a Blind One, a busy one and one with its own adventurer are not sent', () => {
  const g = vs(8806);
  g.eval(`var A=players.find(p=>playerIn(p)); VS.minoKnows=true; (function(){ for(const [r,c] of FT){ const d=VS.exitDist[r][c]; if(d>=30&&d<=60){ A.r=r; A.c=c; break; } } })();
    var C=M[0]; C._prey=A; C.scentR=A.r; C.scentC=A.c; M.forEach(o=>{ if(o!==C){ o.variant="blind"; o.vDef=VARIANTS.blind; o.soundR=-1; } }); VS._teamAt=-1e9; teamTick();`);
  assertEq(g.eval('M.filter(o=>o._flank).length'), 0, 'Blind Ones hunt by ear, they are not sent');
  g.eval('M.forEach(o=>{ if(o!==C){ o.variant="classic"; o.vDef=VARIANTS.classic; o.state="CHARGING"; } }); VS._teamAt=-1e9; teamTick();');
  assertEq(g.eval('M.filter(o=>o._flank).length'), 0, 'nor one in a charge');
  g.eval('M.forEach(o=>{ if(o!==C){ o.state="HUNT"; o.scentR=3; o.scentC=3; } }); VS._teamAt=-1e9; teamTick();');
  assertEq(g.eval('M.filter(o=>o._flank).length'), 0, 'nor one that has an adventurer of its own');
});

test('team: a bot rings a bell to pull a Minotaur off a held teammate, from well away', () => {
  const g = vs(8807);
  if (!g.eval('preySkill()>=WITS.TRAP_SKILL')) return;
  g.eval(`var B=players.find(p=>p.bot), Q=players.find(p=>p.bot&&p!==B); usePlayer(B); B.wits=null; var w=Wits.of(B); w.bornAt=-1e9; B._bellHold=0;
    B.weapons=[{r:-1,c:-1,type:"noisemaker",def:WEAPONS.noisemaker}];
    var cellAt=FT.find(t=>md(t[0],t[1],B.r,B.c)>=20); Q.captive=true; Q.cell={r:cellAt[0],c:cellAt[1]}; w.cells=new Map(); w.cells.set(Q,{r:cellAt[0],c:cellAt[1],exact:true});
    var E=M[0]; var known=[{e:E,r:cellAt[0]+3,c:cellAt[1],seen:true}];`);
  assert(g.eval('md(B.r,B.c,known[0].r,known[0].c)>WITS.LURE_MAX'), 'the Minotaur is too far off for the old rule');
  assertEq(g.eval('Wits.lure(B,known)'), true, 'he rings to cover the rescue');
  assertEq(g.eval('traps.some(t=>t.def.isNoisemaker&&t.active)'), true);
  // standing by the cell himself he does not: the bell would bring it onto him
  g.eval('traps.length=0; B._bellHold=0; B.weapons=[{r:-1,c:-1,type:"noisemaker",def:WEAPONS.noisemaker}]; w.cells.set(Q,{r:B.r+2,c:B.c,exact:true}); known=[{e:E,r:B.r+2,c:B.c+20,seen:true}];');
  assertEq(g.eval('Wits.lure(B,known)'), false, 'not from beside the cell');
  g.eval('VS_TEAM=false; w.cells.set(Q,{r:cellAt[0],c:cellAt[1],exact:true}); known=[{e:E,r:cellAt[0]+3,c:cellAt[1],seen:true}];');
  assertEq(g.eval('Wits.lure(B,known)'), false, 'and not when team play is off');
});

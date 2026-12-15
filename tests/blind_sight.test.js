'use strict';
// blind_sight.test.js: a person's Blind One plays on a black screen (docs/HORNFALL_MASTER.md (BLIND_SIGHT_DESIGN))
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// time passes in 16 ms frames, as in the game (one big step skips the per-frame work)
function wait(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }

// versus round 2: I steer a Minotaur, made a Blind One; the adventurers are still (they do not move on their own)
function blindVs(seed) {
  const g = createGame({ seed }); g.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})');
  g.eval('vsNextRound()'); g.eval('players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); g.tick(16); g.eval('vsNextRound()');
  g.eval('var E=VS.myMino; E.variant="blind"; E.vDef=VARIANTS.blind; VS.t=VS_HEAD_MS+1; players.forEach(p=>{p.bot=false;}); fogCv.width=600; fogCv.height=400;');
  return g;
}
// put adventurer i at a tile `d` tiles to the right of the Minotaur (on the row of a floor tile or not: only the numbers matter)
function put(g, i, d) { g.eval('var A=players[' + i + ']; A.r=E.r; A.c=Math.min(COLS-2,E.c+' + d + '); A.rx=tx(A.c); A.ry=ty(A.r);'); }

test('blind: only a person who steers a Blind One gets the black screen', () => {
  const g = blindVs(5101);
  assertEq(g.eval('blindSightOn()'), true, 'my Blind One');
  g.eval('E.variant="classic"; E.vDef=VARIANTS.classic;'); assertEq(g.eval('blindSightOn()'), false, 'my Classic');
  g.eval('E.variant="blind"; E.vDef=VARIANTS.blind; E._human=false;'); assertEq(g.eval('blindSightOn()'), false, 'a Blind One that is not steered by a person');
  const h = createGame({ seed: 5102 }); h.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  h.eval(`startHunterRun('blind')`); assertEq(h.eval('enemies[0].variant'), 'blind');
  assertEq(h.eval('blindSightOn()'), true, 'Hunter Mode, steering a Blind One');
  h.eval(`abandonHunter(); startHunterRun('classic')`); assertEq(h.eval('blindSightOn()'), false, 'Hunter Mode, a Classic');
  const n = createGame({ seed: 5103 }); assertEq(n.eval('blindSightOn()'), false, 'an ordinary run');
});

test('blind: the screen is painted black, and the normal fog is not', () => {
  const g = blindVs(5104);
  g.eval(`var _f=[]; var _o=fogCtx.fillRect; fogCtx.fillRect=function(x,y,w,h){ _f.push([x,y,w,h,fogCtx.fillStyle]); }; drawFog();`);
  assert(g.eval('_f.length>0&&_f[0][2]>=fogCv.width/viewZ'), 'a fill the size of the screen');
  assertEq(g.eval('_f[0][4]'), '#000', 'black');
});

test('blind: a pulse leaves every second while he walks, slower when he stands, three alive at most', () => {
  const g = blindVs(5105);
  let n = g.eval('blindPlan(performance.now()).pulses.length'); assertEq(n, 1, 'the first pulse at once');
  g.eval('E.c+=1'); wait(g, 500); g.eval('E.c+=1');
  g.eval('var _t0=performance.now()');
  assertEq(g.eval('blindPlan(performance.now()).pulses.length'), 1, 'not yet');
  wait(g, 600); g.eval('E.c+=1');
  assertEq(g.eval('blindPlan(performance.now()).pulses.length'), 2, 'a second pulse after a second of walking');
  wait(g, 1100); // standing still now: the gap is 2.5 s
  assertEq(g.eval('blindPlan(performance.now()).pulses.length'), 2, 'standing: no new pulse after 1.1 s');
  wait(g, 1500);
  assert(g.eval('blindPlan(performance.now()).pulses.some(p=>performance.now()-p.t<200)'), 'standing: one after 2.5 s');
  for (let i = 0; i < 6; i++) { g.eval('E.c=(E.c+1)%COLS'); wait(g, 1000); g.eval('blindPlan(performance.now())'); }
  assert(g.eval('blindPlan(performance.now()).pulses.length')<=3, 'never more than three');
});

test('blind: a pulse shows only wall edges that face floor, within 7 tiles, once the ring has reached them, and fades', () => {
  const g = blindVs(5106);
  g.eval('var p={x:E.rx,y:E.ry,t:performance.now()}');
  let segs = g.eval('blindWallSegs(p,performance.now()).reduce((a,b)=>a+b.length/4,0)'); assertEq(segs, 0, 'nothing at the instant it leaves');
  wait(g, 1000);
  segs = g.eval('blindWallSegs(p,performance.now()).reduce((a,b)=>a+b.length/4,0)'); assert(segs > 0, 'walls near him are drawn: ' + segs);
  assert(g.eval(`(function(){ const b=blindWallSegs(p,performance.now()); for(const a of b) for(let k=0;k<a.length;k+=4){ const mx=(a[k]+a[k+2])/2,my=(a[k+1]+a[k+3])/2; if(Math.hypot(mx-p.x,my-p.y)>BLIND.RANGE*T+1) return false; } return true; })()`), 'nothing past 7 tiles');
  assert(g.eval(`(function(){ const b=blindWallSegs(p,performance.now()); for(const a of b) for(let k=0;k<a.length;k+=4){ const mx=(a[k]+a[k+2])/2,my=(a[k+1]+a[k+3])/2, r=Math.floor(my/T), c=Math.floor(mx/T); const hz=a[k+1]===a[k+3]; const inside=hz?[[r,c],[r-1,c]]:[[r,c],[r,c-1]]; const wl=inside.filter(q=>inB(q[0],q[1])&&grid[q[0]][q[1]]===WALL).length, fl=inside.filter(q=>inB(q[0],q[1])&&grid[q[0]][q[1]]!==WALL).length; if(wl!==1||fl!==1) return false; } return true; })()`), 'every line is between a wall and a floor tile');
  wait(g, 3000);
  assertEq(g.eval('blindWallSegs(p,performance.now()).reduce((a,b)=>a+b.length/4,0)'), 0, 'all gone 3 s later');
});

test('blind: an adventurer who moves is a heart (exact within 14, blurred farther), a still one is not', () => {
  const g = blindVs(5107);
  g.eval('players.forEach((p,i)=>{ p.r=1; p.c=1; p.rx=tx(1); p.ry=ty(1); }); E.r=20; E.c=30; E.rx=tx(30); E.ry=ty(20);');
  g.eval('blindPlan(performance.now())'); // learns where they stand
  put(g, 0, 6); put(g, 1, 14);
  g.eval('players[2].r=ROWS-2; players[2].c=COLS-2; players[2].rx=tx(COLS-2); players[2].ry=ty(ROWS-2);');
  let pl = g.eval('blindPlan(performance.now()).hearts.map(h=>players.indexOf(h.pl)+":"+h.kind).sort().join(",")');
  assertEq(pl, '0:exact,1:exact,2:blur', 'moved: 6 and 14 tiles are exact, the far corner is blurred; the fourth did not move');
  g.clock.advance(1300);
  assertEq(g.eval('blindPlan(performance.now()).hearts.length'), 0, 'they stand still: no hearts after 1.2 s');
  put(g, 0, 15);
  assertEq(g.eval('blindPlan(performance.now()).hearts.map(h=>h.kind).join(",")'), 'blur', '15 tiles is blurred');
});

test('blind: a blurred heart is on floor, in the maze, within 20 tiles of him and is kept for 3 s', () => {
  const g = blindVs(5108);
  g.eval('E.r=20; E.c=10; E.rx=tx(10); E.ry=ty(20); var A=players[0]; A.r=20; A.c=60; A.rx=tx(60); A.ry=ty(20); blindPlan(performance.now()); A.c=61; A.rx=tx(61);');
  const a = g.eval('(function(){ const h=blindPlan(performance.now()).hearts.find(q=>q.pl===A); return {k:h.kind,r:h.r,c:h.c,ok:inB(h.r,h.c)&&grid[h.r][h.c]!==WALL,d:Math.hypot(h.r-A.r,h.c-A.c)}; })()');
  assertEq(a.k, 'blur'); assert(a.ok, 'on floor'); assert(a.d <= 20.5, 'shifted by at most 20 tiles: ' + a.d);
  wait(g, 1000); g.eval('A.c=60; A.rx=tx(60);');
  const b = g.eval('(function(){ const h=blindPlan(performance.now()).hearts.find(q=>q.pl===A); return {r:h.r,c:h.c}; })()');
  assertEq(b.r + ',' + b.c, a.r + ',' + a.c, 'the same spot for 3 s');
});

test('blind: a shadowed adventurer makes no heart', () => {
  const g = blindVs(5109);
  g.eval('blindPlan(performance.now())'); put(g, 0, 4);
  assertEq(g.eval('blindPlan(performance.now()).hearts.length'), 1);
  g.eval('players[0]._ctx[0]=[{type:"shadow",t:5000}]; var A=players[0]; A.c+=1; A.rx=tx(A.c);');
  const shadowed = g.eval('vsShadowed(players[0])');
  assertEq(g.eval('blindPlan(performance.now()).hearts.filter(h=>h.pl===players[0]).length'), shadowed ? 0 : 1, 'the Shadow powerup hides him as it does now');
});

test('blind: a ringing bell blacks out the pulses and the hearts and points at the bell; ten seconds of black follow it', () => {
  const g = blindVs(5110);
  g.eval('blindPlan(performance.now())'); put(g, 0, 4); g.eval('players[0].c+=1;');
  assert(g.eval('blindPlan(performance.now()).hearts.length>0&&blindPlan(performance.now()).pulses.length>0'), 'before the bell: pulses and a heart');
  g.eval('var _bell={r:E.r,c:Math.max(1,E.c-8),owner:"player",def:{isNoisemaker:true,noiseDuration:5000},hidden:false,noiseTimeLeft:5000,active:true}; traps.push(_bell);');
  let p = g.eval('blindPlan(performance.now())');
  assertEq(p.hearts.length + p.pulses.length, 0, 'the bell rings: nothing but the pointer');
  assert(p.bell && p.bell.c === g.eval('_bell.c'), 'the pointer is on the bell');
  g.tick(16); assertEq(g.eval('E._deafLeft||0'), 0, 'not deaf yet while it rings');
  g.eval('_bell.noiseTimeLeft=1'); wait(g, 100);
  assertEq(g.eval('blindBell()'), null, 'the bell is gone');
  assertEq(g.eval('E._deafLeft>9000'), true, 'ten seconds of deafness');
  p = g.eval('blindPlan(performance.now())');
  assertEq(p.bell, null, 'no pointer after');
  assertEq(p.hearts.length + p.pulses.length, 0, 'black');
  wait(g, 5000); g.eval('players[0].c+=1;');
  assertEq(g.eval('blindPlan(performance.now()).hearts.length'), 0, 'still deaf after 5 s');
  wait(g, 5200); g.eval('players[0].c+=1;');
  assert(g.eval('blindPlan(performance.now()).hearts.length>0&&blindPlan(performance.now()).pulses.length>0'), 'ten seconds on, he senses again');
});

test('blind: a new round does not start deaf', () => {
  const g = blindVs(5111);
  g.eval('traps.push({r:E.r,c:E.c,def:{isNoisemaker:true,noiseDuration:5000},noiseTimeLeft:5000,active:true});'); g.tick(32);
  g.eval('var G0=grid; traps.length=0; players.forEach(p=>{ p.alive=false; p.out=true; p.lost=true; });'); wait(g, 32); g.eval('vsNextRound()'); wait(g, 100);
  assertEq(g.eval('grid!==G0'), true, 'a new maze');
  assertEq(g.eval('enemies.every(e=>!e._deafLeft)'), true, 'no one starts the round deaf');
});

test('blind: it draws without error, in every state, and a Classic keeps its normal screen', () => {
  const g = blindVs(5112);
  g.eval('blindPlan(performance.now()); put(0,0)'.replace('put(0,0)', '')); put(g, 0, 5); g.eval('players[0].c+=1; players[0].rx=tx(players[0].c);');
  g.eval('drawFog();'); wait(g, 500); g.eval('drawFog();');
  g.eval('traps.push({r:E.r,c:E.c+9,def:{isNoisemaker:true,noiseDuration:5000},noiseTimeLeft:5000,active:true}); drawFog(); camX=0; camY=0; drawFog();');
  g.eval('traps.length=0; E._deafLeft=4000; drawFog();');
  g.eval('E.variant="classic"; E.vDef=VARIANTS.classic; E._deafLeft=0; drawFog();');
  assertEq(g.eval('blindPlan(performance.now())'), null);
});

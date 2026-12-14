'use strict';
// pressures_fog_quiet.test.js: Fog of Memory and Quiet Feet (docs/HORNFALL_MASTER.md (ENDLESS_CLIMB_DESIGN), section 13)
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

function fog(seed, s, storage) {
  const g = createGame({ seed, storage });
  g.eval(`tier=5; totalRuns=40; syncProfileFromGame(); saveProfiles(); _pressureForced=${s ? `[{id:"fogmem",s:${s}}]` : '[]'}; initGame();`);
  g.clearEnemies();
  // a tile he remembers but cannot see now: the remembered tile furthest from him
  g.eval(`losUpdate(); globalThis.FAR=(function(){ let best=-1,bd=-1; for(let r=1;r<ROWS-1;r++) for(let c=1;c<COLS-1;c++){ const d=md(r,c,P.r,P.c); if(d>30&&d>bd&&grid[r][c]===FLOOR){ bd=d; best=r*COLS+c; } } return best; })();
    _seen[FAR]=1; _seenAt[FAR]=_memNow; globalThis.HERE=P.r*COLS+P.c;
    globalThis.pass=function(sec){ for(let i=0;i<sec*10;i++){ pressureTick(100); if(i%5===0) losUpdate(); } losUpdate(); };`);
  return g;
}

test('fog of memory: sight with walls is on in a fresh game, so there is a plan to forget', () => {
  const g = fog(1, 1);
  assertEq(g.eval('losOn()'), true);
  assert(g.eval('_seen.reduce((a,b)=>a+(b?1:0),0)') > 10, 'he has seen something');
  assertEq(g.eval('_seenAt.length'), g.eval('ROWS*COLS'));
});

test('fog of memory: a place is forgotten 40, 25, 15 seconds after it was last seen, fading first', () => {
  for (const [s, life] of [[1, 40], [2, 25], [3, 15]]) {
    const g = fog(10 + s, s);
    assertEq(g.eval('fogMemLifeMs()'), life * 1000);
    g.eval(`pass(${life * 0.65})`);
    assertEq(g.eval('_seen[FAR]'), 1, 'still there');
    assertEq(g.eval('fogMemAlpha(FAR)'), 1, 'and not yet fading at 65 percent of its life');
    g.eval(`pass(${life * 0.2})`); // 85 percent
    const a = g.eval('fogMemAlpha(FAR)');
    assert(a > 0.4 && a < 0.6, `strength ${s}: fading as a warning (${a})`);
    assertEq(g.eval('_seen[FAR]'), 1, 'fading, not gone');
    g.eval(`pass(${life * 0.15 + 1})`);
    assertEq(g.eval('_seen[FAR]'), 0, `strength ${s}: forgotten`);
    assertEq(g.eval('fogMemAlpha(HERE)'), 1, 'where he stands is always fresh');
    assertEq(g.eval('_seen[HERE]'), 1);
  }
});

test('fog of memory: what he can see now never fades, and looking again renews a place', () => {
  const g = fog(20, 3);
  g.eval('pass(60)');
  const lit = g.eval(`(function(){ let n=0,bad=0; for(let k=0;k<_seen.length;k++){ if(_seen[k]){ n++; if(fogMemAlpha(k)<1) bad++; } } return [n,bad]; })()`);
  assert(lit[0] > 10, 'the tiles in sight are remembered: ' + lit[0]);
  assertEq(lit[1], 0, 'he stood still for a minute: all he remembers is in sight, and none of it is fading');
  // a place seen, left, and seen again before it goes
  g.eval('_seen[FAR]=1; _seenAt[FAR]=_memNow; pass(12); _seenAt[FAR]=_memNow; pass(12)');
  assertEq(g.eval('_seen[FAR]'), 1, 'renewed at 12 s, so still there at 24 s');
});

test('fog of memory: without the pressure nothing is ever forgotten', () => {
  const g = fog(21, 0);
  assertEq(g.eval('fogMemLifeMs()'), 0);
  g.eval('for(let i=0;i<3000;i++) pressureTick(100); fogMemSweep(); losUpdate();');
  assertEq(g.eval('_seen[FAR]'), 1);
  assertEq(g.eval('fogMemAlpha(FAR)'), 1);
});

test('fog of memory: the clock is play time, so a pause forgets nothing', () => {
  const g = fog(22, 3);
  for (let i = 0; i < 20; i++) g.tick(16);
  const ms = g.eval('pressureGet("fogmem").st.ms');
  assert(ms > 200, 'the real loop runs the clock: ' + ms);
  g.eval('pauseOpen=true'); for (let i = 0; i < 2000; i++) g.tick(16);
  assertEq(g.eval('pressureGet("fogmem").st.ms'), ms);
  assertEq(g.eval('_seen[FAR]'), 1, 'thirty two seconds paused and it is still remembered');
});

test('fog of memory: the plan is drawn while tiles fade, with no error and the alpha put back', () => {
  const g = fog(23, 2);
  g.eval('pass(21)'); // FAR is in its fade
  assert(g.eval('fogMemAlpha(FAR)') < 1);
  g.eval('camX=0;camY=0; drawAll(); drawAll();');
  assertEq(g.eval('fogCtx.globalAlpha'), 1);
});

test('fog of memory: a save keeps every age; after a restart the fading goes on where it was', () => {
  const storage = makeStorage();
  const g1 = fog(24, 1, storage);
  g1.eval('pass(30)'); // FAR: 30 s old of 40
  const a1 = g1.eval('fogMemAlpha(FAR)'), far = g1.eval('FAR'), here = g1.eval('HERE');
  assert(a1 > 0.7 && a1 < 0.9, 'fading: ' + a1);
  g1.eval('saveRunState(true)');
  const g2 = createGame({ seed: 999, storage });
  g2.eval('_pressureForced=[{id:"fogmem",s:1}]; restoreRun()');
  assertEq(g2.eval('pressureGet("fogmem").st.ms'), g1.eval('pressureGet("fogmem").st.ms'));
  assertEq(g2.eval(`_seen[${far}]`), 1);
  assert(Math.abs(g2.eval(`fogMemAlpha(${far})`) - a1) < 0.12, 'about as faded as it was: ' + g2.eval(`fogMemAlpha(${far})`) + ' vs ' + a1);
  assertEq(g2.eval(`fogMemAlpha(${here})`), 1);
  g2.eval(`for(let i=0;i<120;i++) pressureTick(100)`); // 12 more seconds
  assertEq(g2.eval(`_seen[${far}]`), 0, 'and it goes when its time is up');
  // a save from before this pressure (no ages): what he remembers counts as just seen
  const g3 = createGame({ seed: 998, storage });
  g3.eval('_pressureForced=[{id:"fogmem",s:1}]; restoreRun(); PRESSURES.fogmem.load(pressureGet("fogmem"),{ms:5000});');
  assertEq(g3.eval(`fogMemAlpha(${far})`), 1);
});

// ── Quiet Feet ──
function quiet(seed, s, dist) {
  const g = createGame({ seed });
  g.eval(`tier=5; totalRuns=40; _pressureForced=${s ? `[{id:"quiet",s:${s}}]` : '[]'}; initGame();`);
  const ok = g.eval(`(function(){
    enemies.length=1; const E=enemies[0]; E.variant='classic'; E.vDef=VARIANTS.classic; E.alive=true; E.stunned=false; E.weapon=null; E._phaseStart=0;
    for(const [pr,pc] of floorTiles()) for(const [r,c] of floorTiles2x2()){
      if(md(r,c,pr,pc)!==${dist}) continue;
      const a=nearestValid2x2(pr,pc,r,c); if(!a||md(a[0],a[1],pr,pc)>1) continue;
      const p=astar(r,c,a[0],a[1],null,false,2); if(!p||!p.length) continue;
      const steps=p.length-1+Math.max(0,md(a[0],a[1],pr,pc)-1); if(steps!==${dist}) continue;
      P.r=pr;P.c=pc;P.rx=tx(pc);P.ry=ty(pr); E.r=r;E.c=c;E.rx=tx(c);E.ry=ty(r);E.tx=E.rx;E.ty=E.ry;E.moving=false; return true;
    }
    return false; })()`);
  assert(ok, 'a straight walk of ' + dist + ' tiles exists (seed ' + seed + ')');
  return g;
}
// one frame of the real loop with the Minotaur held where he is, many times: what the screen shake settles at
function shake(g) {
  g.eval(`(function(){ var ai=minotaurAI; minotaurAI=function(){}; try{ for(let i=0;i<40;i++){ P.hp=9; threatNow(true); update(16); } } finally { minotaurAI=ai; } })()`);
  return g.eval('rumble');
}

test('quiet feet: a half, a third, a fifth', () => {
  const g = createGame({ seed: 30 });
  assertEq(g.eval('JSON.stringify(QUIET_MULT.map(x=>+x.toFixed(3)))'), '[1,0.5,0.333,0.2]');
  assertEq(g.eval('quietMult()'), 1, 'off: nothing changes');
});

test('quiet feet: his sound starts from less far, and is never gone when he is on top of you', () => {
  const vol = (s, d) => { const g = quiet(31 + s, s, d); return g.eval('minoSoundTarget().vol'); };
  assert(vol(0, 10) > 0, 'heard at 10 tiles without it');
  assertEq(vol(1, 10), 0, 'not at 10 tiles with it (the range is 8)');
  assert(vol(1, 6) > 0, 'heard at 6');
  assertEq(vol(2, 6), 0, 'strength II: not at 6');
  assert(vol(2, 4) > 0);
  for (const s of [1, 2, 3]) assert(vol(s, 3) > 0, 'strength ' + s + ': still heard at 3 tiles');
});

test('quiet feet: the screen shake starts from less far, the DANGER warning does not move', () => {
  const far0 = quiet(40, 0, 10), far1 = quiet(40, 1, 10);
  assert(shake(far0) > 0.001, 'ten tiles of walking shakes the screen without it');
  assert(shake(far1) < 1e-6, 'and not with it (it starts at 6)');
  const near1 = quiet(41, 1, 4);
  assert(shake(near1) > 0.001, 'four tiles does');
  // the warning text is by the same 8 tiles as ever
  const w = quiet(42, 3, 7);
  shake(w);
  assert(/DANGER|CLOSE/.test(w.document.getElementById('sStatus').textContent), 'the warning shows at 7 tiles on strength III: ' + w.document.getElementById('sStatus').textContent);
  assertEq(w.eval('threatNow(true).tiles<=DANGER_TILES'), true);
});

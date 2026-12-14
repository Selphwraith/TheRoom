'use strict';
// trap_contracts.test.js: Light Foot, Untouched and the trap room achievements (docs/TRAP_ROOMS_DESIGN.md section 28).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// A real (not look-at) maze with only this kind unlocked, no heavy door and no guard, and its first room.
function real(kind, seed, tier, pre) {
  for (let s = seed; s < seed + 80; s++) {
    const g = createGame({ seed: s });
    g.eval(`for(const k of Object.keys(TRAP_UNLOCK)) if(k!=='${kind}') TRAP_UNLOCK[k]=1e9; TRAP_UNLOCK['${kind}']=0; HEAVY_DOOR_CHANCE=0; getActiveProfile().metTraps={}; achCounters={}; achUnlocked={};
      tier=${tier || 3}; totalRuns=100; ${pre || ''}; initGame(); phase='PLAY';
      globalThis.at=function(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); };
      globalThis.t=trapRooms.find(x=>x.kind==='${kind}'); globalThis.st=t&&t.st;
      globalThis.tick=function(n){ for(let k=0;k<(n||1);k++) trapRoomsTick(16); };
      globalThis.inner=function(i){ const d=t.doors[i], inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[d.side]; return [d.cells[0][0]+inw[0],d.cells[0][1]+inw[1]]; };
      globalThis.enter=function(i){ const q=inner(i||0); at(q[0],q[1]); P.invincible=true; tick(1); };
      globalThis.take=function(){ items=items.filter(i=>!st.prize.some(p=>p[0]===i.r&&p[1]===i.c)); powerupItems=powerupItems.filter(i=>!st.prize.some(p=>p[0]===i.r&&p[1]===i.c)); tick(1); };
      globalThis.cc=function(id){ return !!contractById(id).check(); };`);
    if (g.eval('!!t')) return g;
  }
  throw new Error('no ' + kind + ' room in 80 seeds');
}
const runs = g => g.eval('JSON.stringify([_runTrapClears,_runTrapLight,_runTrapClean])');

test('trap contracts: taking the prize of an arrow wall room cleanly pays both contracts and unlocks its achievement', () => {
  const g = real('arrow_wall', 6100);
  assertEq(runs(g), '[0,0,0]'); assertEq(g.eval('cc("lightfoot")'), false); assertEq(g.eval('cc("untouched")'), false);
  g.eval('enter(); tick(3);'); assertEq(runs(g), '[0,0,0]', 'walking in is not clearing');
  g.eval('take();');
  assertEq(g.eval('t.cleared'), true); assertEq(g.eval('t.done'), true);
  assertEq(runs(g), '[1,1,1]');
  assertEq(g.eval('cc("lightfoot")'), true); assertEq(g.eval('cc("untouched")'), true);
  assert(g.eval('!!achUnlocked.trap_arrow_wall'), 'ARROW DODGER');
  assertEq(g.eval('achCounters.trapClears'), 1);
  g.eval('tick(20);'); assertEq(runs(g), '[1,1,1]', 'a room counts once');
});

test('trap contracts: a plate set off loses Untouched, a hit loses both; the room still counts for its achievement', () => {
  let g = real('arrow_wall', 6110);
  g.eval('enter(); const p=st.plates[0]; at(p.r,p.c); tick(60); at(inner(0)[0],inner(0)[1]); tick(1);');
  assert(g.eval('t.sprung') >= 1, 'the plate fired');
  g.eval('take();');
  assertEq(runs(g), '[1,1,0]'); assertEq(g.eval('cc("lightfoot")'), true); assertEq(g.eval('cc("untouched")'), false);
  g = real('arrow_wall', 6120);
  g.eval('enter(); t.hurt=1; take();');
  assertEq(runs(g), '[1,0,0]'); assertEq(g.eval('cc("lightfoot")'), false);
  assert(g.eval('!!achUnlocked.trap_arrow_wall'));
});

test('trap contracts: the pitfall is clean only with no tile broken; a prize that is an Aegis must be taken too', () => {
  let g = real('pitfall', 6130);
  g.eval('enter(); take();'); assertEq(runs(g), '[1,1,1]');
  g = real('pitfall', 6140);
  g.eval('enter(); st.tiles.find(x=>x.k===2).k=4; take();'); assertEq(runs(g), '[1,1,0]');
  g = real('fire_vents', 6150);
  g.eval('enter(); const p=st.prize[0]; items=items.filter(i=>!st.prize.some(q=>q[0]===i.r&&q[1]===i.c)); powerupItems=powerupItems.filter(i=>!st.prize.some(q=>q[0]===i.r&&q[1]===i.c)); powerupItems.push({r:p[0],c:p[1],type:"aegis",def:RARE_POWERUP}); tick(2);');
  assertEq(g.eval('!!t.cleared'), false, 'the Aegis still lies there');
  g.eval('powerupItems.pop(); tick(1);'); assertEq(g.eval('t.cleared'), true);
  assertEq(runs(g), '[1,1,1]', 'a timing room done unhurt is Untouched too (14 Dec 2026)');
});

test('trap contracts: a shortcut counts when he leaves by the other door, not the same one, and not when he dies in it', () => {
  for (const kind of ['blades', 'hinge_door', 'rolling_stone']) {
    const g = real(kind, 6200, 4);
    g.eval('enter(0); tick(2); at(t.doors[0].out[0],t.doors[0].out[1]); tick(2);');
    assertEq(runs(g), '[0,0,0]', kind + ': in and back out the same way');
    g.eval('enter(0); enter(1); tick(1); P.alive=false; tick(2); P.alive=true;');
    assertEq(runs(g), '[0,0,0]', kind + ': dying inside is not a crossing');
    g.eval('enter(0); enter(1); at(t.doors[1].out[0],t.doors[1].out[1]); tick(2);');
    assertEq(g.eval('t.crossed'), true, kind); assertEq(runs(g), '[1,1,1]', kind + ' crossed unhurt is Untouched');
    assert(g.eval(`!!achUnlocked['trap_${kind}']`), kind + ' achievement');
    g.eval('enter(1); enter(0); at(t.doors[0].out[0],t.doors[0].out[1]); tick(2);');
    assertEq(runs(g), '[1,1,1]', kind + ': once a room');
  }
});

test('trap contracts: a solved puzzle counts; a wrong lever, pad or glyph or a reset of the blocks is a mistake', () => {
  for (const [kind, spoil] of [['statues', null], ['runes', null], ['levers', 'st.wrongs=1'], ['memory', 'st.wrongs=2'], ['glyphs', 'st.wrongs=1'], ['plates', 'st.resets=1']]) {
    let g = real(kind, 6300, 3);
    g.eval('enter(); trapRoomClear(t); tick(1);');
    assertEq(runs(g), '[1,1,1]', kind + ' clean');
    assert(g.eval(`!!achUnlocked['trap_${kind}']`), kind + ' achievement');
    if (spoil) { g = real(kind, 6300, 3); g.eval(`enter(); ${spoil}; trapRoomClear(t); tick(1);`); assertEq(runs(g), '[1,1,0]', kind + ' with a mistake'); }
    g = real(kind, 6300, 3); g.eval('enter(); t.hurt=1; trapRoomClear(t); tick(1);'); assertEq(runs(g), '[1,0,0]', kind + ' after the gas bit');
  }
});

test('trap contracts: a wrong pull in the lever room is counted', () => {
  const g = real('levers', 6400, 4);
  g.eval(`const e=st.entry, inw={n:[1,0],s:[-1,0],w:[0,1],e:[0,-1]}[t.doors[0].side]; at(e[0],e[1]); tick(1); at(e[0]+inw[0],e[1]+inw[1]); tick(2);
    const wrong=st.lv.findIndex((l,i)=>i!==st.order[0]); const l=st.lv[wrong]; at(l.sr,l.sc); P.invincible=true; tick(1); globalThis.used=trapInteract();`);
  assertEq(g.eval('t.sealed'), true); assertEq(g.eval('used'), true);
  assertEq(g.eval('st.wrongs'), 1);
});

test('trap contracts: reaching a guarded vault clears the chamber and unlocks VAULT BREAKER', () => {
  let g = null;
  for (let s = 6500; s < 6600 && !g; s++) {
    const x = createGame({ seed: s });
    x.eval(`getActiveProfile().metTraps={arrow_wall:1,pitfall:1,fire_vents:1}; achCounters={}; achUnlocked={}; HEAVY_DOOR_CHANCE=0; tier=5; totalRuns=100; initGame(); phase='PLAY'; globalThis.G=trapVaultGuard();`);
    if (x.eval('!!G')) g = x;
  }
  g.eval('const c=G.guard.cell; P.r=c[0];P.c=c[1];P.rx=tx(c[1]);P.ry=ty(c[0]); P.invincible=true; trapRoomsTick(16);');
  assertEq(g.eval('!!G.done'), false);
  g.eval('_runEnteredVault=true; trapRoomsTick(16);');
  assertEq(g.eval('G.done'), true); assert(g.eval('!!achUnlocked.trap_guard'), 'VAULT BREAKER');
  assert(g.eval(`!!achUnlocked['trap_'+G.kind]`), 'and the kind itself');
  assertEq(g.eval('_runTrapLight'), 1);
});

test('trap contracts: GRAVE ROBBER needs all twelve kinds, DUNGEONEER ten rooms; every room kind has an achievement', () => {
  const g = real('arrow_wall', 6600);
  const kinds = JSON.parse(g.eval('JSON.stringify(Object.keys(TRAP_KINDS).filter(k=>!TRAP_KINDS[k].dev))'));
  assertEq(kinds.length, 12);
  assertEq(JSON.stringify(kinds.slice().sort()), g.eval('JSON.stringify(TRAP_ACH_KINDS.slice().sort())'));
  for (const k of kinds) assert(g.eval(`ACH_DEFS.some(a=>a.id==='trap_${k}'&&a.type==='trap_${k}'&&a.cat==='traps')`), k);
  assertEq(g.eval('new Set(ACH_DEFS.map(a=>a.id)).size'), g.eval('ACH_DEFS.length'), 'ids are unique');
  assert(g.eval('ACH_CATS.some(c=>c.id==="traps")'), 'a TRAPS tab');
  g.eval(`for(const k of TRAP_ACH_KINDS) if(k!=='arrow_wall'&&k!=='plates') achProgress('trap_'+k);`);
  assertEq(g.eval('!!achUnlocked.trap_all'), false); assertEq(g.eval('achCounters.trapEverSet'), 10);
  g.eval('enter(); take();');
  assertEq(g.eval('!!achUnlocked.trap_all'), false, 'eleven is not all'); assertEq(g.eval('achCounters.trapEverSet'), 11);
  g.eval(`achProgress('trap_plates');`);
  assert(g.eval('!!achUnlocked.trap_all'), 'GRAVE ROBBER');
  g.eval(`achCounters.trapClears=9; achProgress('trapClears');`);
  assert(g.eval('!!achUnlocked.trap_10'), 'DUNGEONEER');
});

test('trap contracts: nothing counts in the look-at modes or the tutorial', () => {
  const g = createGame({ seed: 6700 });
  g.eval(`_trapDemo=true; _trapDemoOnly='arrow_wall'; achCounters={}; achUnlocked={}; tier=3; totalRuns=0; initGame(); phase='PLAY'; const t=trapRooms[0]; t.entered=true; t.cleared=true; trapRoomsTick(16);`);
  assertEq(g.eval('trapRooms[0].done'), true); assertEq(runs(g), '[0,0,0]'); assertEq(g.eval('!!achUnlocked.trap_arrow_wall'), false);
  const h = real('arrow_wall', 6710); h.eval('tutorialMode=true; enter(); take();');
  assertEq(runs(h), '[0,0,0]'); assertEq(h.eval('!!achUnlocked.trap_arrow_wall'), false);
});

test('trap contracts: a suspended run keeps the counts and does not count a room twice', () => {
  const g = real('arrow_wall', 6800);
  g.eval('enter(); take(); saveRunState(true);');
  const saved = JSON.parse(g.eval('localStorage.getItem(runSaveKey())'));
  assertEq(JSON.stringify(saved.ctrap), '[1,1,1]');
  g.eval('globalThis.sv=JSON.parse(JSON.stringify(trapRoomsSave())); trapRoomsLoad(sv); trapRoomsTick(16);');
  assertEq(g.eval('trapRooms.find(x=>x.kind==="arrow_wall").done'), true);
  assertEq(runs(g), '[1,1,1]', 'not counted again after the load');
  g.eval('_runTrapClears=0;_runTrapLight=0;_runTrapClean=0; restoreRun();');
  assertEq(runs(g), '[1,1,1]', 'the run save brings the counts back');
});

test('trap contracts: only offered once a trap room can appear; they pay 60 and 90', () => {
  const g = createGame({ seed: 6900 });
  assertEq(g.eval('contractById("lightfoot").flat'), 60); assertEq(g.eval('contractById("untouched").flat'), 90);
  g.eval('globalThis.seen={}; globalThis.roll=function(n){ seen={}; for(let k=0;k<n;k++){ _offeredContracts=[]; setupContractsUI(false); for(const id of _offeredContracts) seen[id]=1; } };');
  g.eval('tier=1; totalRuns=3; roll(60);');
  assertEq(g.eval('!!(seen.lightfoot||seen.untouched)'), false, 'Tier I: never');
  g.eval('tier=3; totalRuns=4; roll(60);');
  assertEq(g.eval('!!(seen.lightfoot||seen.untouched)'), false, 'before the first kind unlocks: never');
  g.eval('tier=3; totalRuns=40; roll(80);');
  assertEq(g.eval('!!seen.lightfoot&&!!seen.untouched'), true, 'offered once rooms can appear');
  assertEq(g.eval('!!seen.pacifist'), true, 'beside the old ones');
});

test('whole game: a blink never lands in a trap room or in a vault behind its guard', () => {
  let g = null;
  for (let s = 6950; s < 7050 && !g; s++) {
    const x = createGame({ seed: s });
    x.eval(`getActiveProfile().metTraps={arrow_wall:1,pitfall:1,fire_vents:1}; HEAVY_DOOR_CHANCE=0; tier=5; totalRuns=100; initGame(); phase='PLAY';`);
    if (x.eval('!!trapVaultGuard()&&trapRooms.length>=3')) g = x;
  }
  g.eval(`globalThis.bad=0; globalThis.n=0; for(let k=0;k<400;k++){ applyPowerup('blink'); n++; if(trapRoomAt(P.r,P.c)||(P.r>=vaultRect.r0&&P.r<=vaultRect.r1&&P.c>=vaultRect.c0&&P.c<=vaultRect.c1)) bad++; }`);
  assertEq(g.eval('bad'), 0, 'of ' + g.eval('n') + ' blinks');
  assertEq(g.eval('blinkBarred(vaultRect.r0,vaultRect.c0)'), true);
  // an unguarded vault is still fair game, as it always was
  const h = createGame({ seed: 6951 }); h.eval('tier=2; totalRuns=0; initGame();');
  assertEq(h.eval('!!vaultRect&&blinkBarred(vaultRect.r0,vaultRect.c0)'), false);
});

test('whole game: the vault can always be walked to (its door opens onto the maze, not onto a cut off crumb)', () => {
  for (const tier of [1, 3, 5]) for (let s = 0; s < 25; s++) {
    const g = createGame({ seed: 7100 + tier * 100 + s });
    g.eval(`getActiveProfile().metTraps={arrow_wall:1,pitfall:1,fire_vents:1}; HEAVY_DOOR_CHANCE=0; tier=${tier}; totalRuns=100; initGame();`);
    if (!g.eval('!!vaultRect')) continue;
    assert(g.eval('flood(P.spawnR,P.spawnC).has(vaultRect.r0*COLS+vaultRect.c0)'), 'tier ' + tier + ' seed ' + s);
  }
});

test('whole game: a pitfall climb only pulls him back if he is still in the room', () => {
  const g = real('pitfall', 7300);
  g.eval('enter(); st.fall={t:30}; at(1,1); tick(5);');
  assertEq(g.eval('P.r+","+P.c'), '1,1', 'he was elsewhere when the climb ended');
  assertEq(g.eval('_trapLockMs'), 0);
});

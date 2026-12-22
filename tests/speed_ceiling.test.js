'use strict';
// speed_ceiling.test.js: nothing that quickens a hunter takes it past HUNTER_MIN_MS (92 percent of the player's
// base speed). A hunter whose own base is quicker (a Scout on Tier IV and V) is never quickened.
// docs/HORNFALL_MASTER.md (ENDLESS_CLIMB_DESIGN), section 2.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const VARS = ['classic', 'bruiser', 'scout', 'blind', 'tactician'];

test('ceiling: the number is 92 percent of the player\'s base speed or a little less', () => {
  const g = createGame({ seed: 1 });
  const ms = g.eval('HUNTER_MIN_MS'), ps = g.eval('PSPEED');
  assert(1000 / ms <= ps * 0.92, 'a capped hunter is slower than 92 percent of the player');
  assert(1000 / ms > ps * 0.9, 'and not needlessly slow');
});

test('ceiling: with no rite a hunter keeps its tier speed exactly', () => {
  const g = createGame({ seed: 2 });
  g.eval('initGame()');
  for (let t = 1; t <= 5; t++) for (const v of VARS) {
    const got = g.eval(`(function(){ tier=${t}; activePressures=[]; return makeEnemy(P.r,P.c,'${v}').moveDur; })()`);
    assertEq(got, g.eval(`Math.round(TIERS[${t}].moveDur*VARIANTS.${v}.moveDurMult)`), `tier ${t} ${v}`);
  }
});

test('ceiling: Swift Death never takes a hunter past it, and never touches a Scout that is already quicker', () => {
  const g = createGame({ seed: 3 });
  g.eval('initGame()');
  const MIN = g.eval('HUNTER_MIN_MS');
  for (let t = 1; t <= 5; t++) for (const v of VARS) {
    const [base, swift] = g.eval(`(function(){ tier=${t}; activePressures=[]; const b=makeEnemy(P.r,P.c,'${v}').moveDur;
      activePressures=[{id:'swift',def:PRESSURES.swift,s:1,st:{}}]; const s=makeEnemy(P.r,P.c,'${v}').moveDur; activePressures=[]; return [b,s]; })()`);
    assert(swift <= base, `tier ${t} ${v}: the rite never slows`);
    assert(swift >= Math.min(base, MIN), `tier ${t} ${v}: ${swift} is past the ceiling`);
    if (base <= MIN) assertEq(swift, base, `tier ${t} ${v}: already quicker than the ceiling, so left alone`);
    else assertEq(swift, Math.max(MIN, g.eval(`Math.round(TIERS[${t}].moveDur*VARIANTS.${v}.moveDurMult*0.85)`)), `tier ${t} ${v}`);
  }
  // Tier V: the rite still bites on a Classic, and every hunter but the Scout can be outrun
  const v5 = g.eval(`(function(){ tier=5; activePressures=[{id:'swift',def:PRESSURES.swift,s:1,st:{}}]; const o={}; for(const v of ${JSON.stringify(VARS)}) o[v]=makeEnemy(P.r,P.c,v).moveDur; activePressures=[]; return JSON.stringify(o); })()`);
  const o = JSON.parse(v5);
  assertEq(o.classic, MIN); assertEq(o.tactician, MIN); assertEq(o.scout, 187);
  assert(o.bruiser > MIN && o.blind > MIN);
});

function siege(seed) {
  const g = createGame({ seed });
  g.eval('highScore=16000; tier=5; totalRuns=25; score=15000; gold=400; syncProfileFromGame(); saveProfiles();');
  assertEq(g.eval('startEndlessRun()'), true);
  return g;
}

test('siege: however long it lasts, no hunter is quickened past the ceiling', () => {
  const g = siege(4);
  const MIN = g.eval('HUNTER_MIN_MS');
  // one of every variant, then sixty quickens (thirty minutes of siege)
  g.eval(`(function(){ enemies.length=0; for(const v of ${JSON.stringify(VARS)}){ const E=makeEnemy(P.r,P.c,v); E._esFloor=hunterFloorMs(v); E.stunned=true; E.stunLeft=1e9; enemies.push(E); } })()`);
  const start = JSON.parse(g.eval('JSON.stringify(enemies.map(e=>e.moveDur))'));
  for (let i = 0; i < 60; i++) g.eval('_esNextQuickenAt=0; _esNextWaveAt=1e15; _esNextDropAt=1e15; _esNextPuAt=1e15; P.alive=true; P.hp=9; endlessTick(16)');
  assert(g.eval('_esQuickens') >= 60);
  const end = JSON.parse(g.eval('JSON.stringify(enemies.slice(0,5).map(e=>e.moveDur))'));
  end.forEach((ms, i) => {
    assertEq(ms, Math.min(start[i], MIN), VARS[i] + ' rests on the ceiling');
    assert(1000 / ms < g.eval('PSPEED'), VARS[i] + ' is slower than the player');
  });
});

test('siege: a Classic reaches the ceiling after nine quickens and a late arrival does not pass it', () => {
  const g = siege(5);
  const MIN = g.eval('HUNTER_MIN_MS');
  g.eval(`(function(){ enemies.length=0; const E=makeEnemy(P.r,P.c,'classic'); E._esFloor=hunterFloorMs('classic'); E.stunned=true; E.stunLeft=1e9; enemies.push(E); })()`);
  assertEq(g.eval('enemies[0].moveDur'), 429);
  const tick = () => g.eval('_esNextQuickenAt=0; _esNextWaveAt=1e15; _esNextDropAt=1e15; _esNextPuAt=1e15; P.alive=true; P.hp=9; endlessTick(16)');
  for (let i = 0; i < 8; i++) tick();
  assert(g.eval('enemies[0].moveDur') > MIN, 'not yet after eight');
  tick();
  assertEq(g.eval('enemies[0].moveDur'), MIN);
  // late arrivals inherit the quickens, down to the same ceiling
  g.eval('_esQuickens=40');
  for (let i = 0; i < 6; i++) g.eval('endlessSpawnEnemy()');
  assert(g.eval('enemies.length') > 1, 'hunters arrived');
  assert(g.eval(`enemies.every(e=>e.moveDur>=Math.min(HUNTER_MIN_MS,hunterBaseMs(e.variant)))`), 'none past the ceiling');
});

test('ceiling: Hunter Mode is left alone (the person is the Minotaur)', () => {
  const g = createGame({ seed: 6 });
  const src = g.eval('setupHunterRun.toString()');
  assert(src.includes('E.moveDur*HUNTER_FLOOR_MULT'), 'the human hunter keeps its own floor');
});

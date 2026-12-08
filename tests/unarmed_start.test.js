'use strict';
// unarmed_start.test.js: the player begins with no weapon. The first one picked up is equipped.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function freshRun(seed) {
  const g = createGame({ seed });
  g.eval('initGame()');
  g.clearEnemies();
  return g;
}

test('a normal run starts unarmed: no weapons, empty hotbar, nothing equipped', () => {
  const g = freshRun(301);
  assertEq(g.eval('P.weapons.length'), 0);
  assertEq(g.eval('P.hotbar.filter(Boolean).length'), 0);
  assertEq(g.eval('P.activeWeapon'), null);
  assertEq(g.document.getElementById('sWeap').textContent, 'UNARMED');
});

test('firing with nothing equipped does nothing and does not throw', () => {
  const g = freshRun(302);
  g.eval('playerFire()');
  assertEq(g.eval('P.weapons.length'), 0);
});

test('the first weapon walked over is picked up and equipped', () => {
  const g = freshRun(303);
  // Drop a knife on the next tile of the way out, then walk onto it
  const next = g.eval(`(function(){ const p=astar(P.r,P.c,EXIT.r,EXIT.c); items.length=0; items.push({r:p[1][0],c:p[1][1],type:'knife',def:WEAPONS.knife}); return {dr:p[1][0]-P.r, dc:p[1][1]-P.c}; })()`);
  const key = next.dc === 1 ? 'd' : next.dc === -1 ? 'a' : next.dr === 1 ? 's' : 'w';
  g.setKeys({ [key]: 1 });
  for (let i = 0; i < 120 && g.eval('P.weapons.length') === 0; i++) g.tick(16);
  g.releaseKeys();
  assertEq(g.eval('P.weapons.map(w=>w.type).join()'), 'knife', 'knife picked up');
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'knife', 'and held');
  assertEq(g.eval('P.hotbar[0]&&P.hotbar[0].type'), 'knife', 'in slot 1');
});

test('the Armorer perk still spawns a held weapon', () => {
  const g = createGame({ seed: 304 });
  g.eval('pendingPerks={extraWeapon:true}; initGame()');
  assertEq(g.eval('P.weapons.length'), 1);
  assert(g.eval('!!P.activeWeapon'), 'perk weapon is equipped, not just carried');
});

test('a stash loadout weapon is held at the start', () => {
  const g = createGame({ seed: 305 });
  g.eval(`(function(){ const p=getActiveProfile(); p.stash=['bow']; pendingLoadout=[0]; })()`);
  g.eval('initGame()');
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'bow');
});

test('a club found in the maze is banked and sells like any weapon', () => {
  assert(g0().eval('SELL_VALUES.club') > 0, 'a found club has a sell value');
});

test('the daily loaner is a bow only, and it is the held weapon', () => {
  const g = createGame({ seed: 306 });
  g.eval('startDailyRun()');
  assertEq(g.eval('P.weapons.map(w=>w.type).join()'), 'bow');
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'bow');
});

function g0() { return createGame({ seed: 307 }); }

function loadoutRun(seed, stash, picks) {
  const g = createGame({ seed });
  g.eval(`(function(){ const p=getActiveProfile(); p.stash=${JSON.stringify(stash)}; pendingLoadout=${JSON.stringify(picks)}; })()`);
  g.eval('initGame()');
  return g;
}

test('carry-over: the first weapon brought from the stash is in slot 1 and held', () => {
  for (const picks of [[0, 2], [2, 0], [1, 0]]) {
    const stash = ['knife', 'bow', 'torch'];
    const g = loadoutRun(310 + picks[0] * 3 + picks[1], stash, picks);
    const want = stash[picks[0]];
    assertEq(g.eval('P.hotbar[0]&&P.hotbar[0].type'), want, 'slot 1 after picks ' + picks);
    assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), want, 'held after picks ' + picks);
    assertEq(g.eval('P.hotbar[1]&&P.hotbar[1].type'), stash[picks[1]], 'slot 2 after picks ' + picks);
    // brought items leave the stash, the rest stay
    const left = g.eval('JSON.parse(JSON.stringify(getActiveProfile().stash))');
    assertEq(left.length, 1, 'one item left in the stash');
    assertEq(left[0], stash.find((_, i) => !picks.includes(i)), 'the right one stayed');
  }
});

test('carry-over: a spent-shot stun bow keeps its shots and is the held weapon', () => {
  const g = loadoutRun(320, [{ t: 'stunbow', sl: 2 }], [0]);
  assertEq(g.eval('P.activeWeapon.type'), 'stunbow');
  assertEq(g.eval('P.activeWeapon._shotsLeft'), 2);
});

test('carry-over: an Armorer weapon takes slot 1 and the stash weapon follows it', () => {
  const g = createGame({ seed: 321 });
  g.eval(`(function(){ getActiveProfile().stash=['torch']; pendingLoadout=[0]; pendingPerks={extraWeapon:true}; })()`);
  g.eval('initGame()');
  assertEq(g.eval('P.weapons.length'), 2);
  assert(g.eval('P.activeWeapon===P.hotbar[0]'), 'the weapon in slot 1 is the held one');
  assertEq(g.eval('P.hotbar[1].type'), 'torch');
});

test('carry-over: a saved run that was unarmed resumes unarmed; an armed one resumes holding the same weapon', () => {
  const g = loadoutRun(322, ['bow', 'knife'], [1, 0]);
  g.eval('P.activeWeapon=P.hotbar[1]; saveRunState(true)');
  g.eval('restoreRun()');
  assertEq(g.eval('P.activeWeapon&&P.activeWeapon.type'), 'bow', 'the held weapon survives a resume');
  const h = freshRun(323);
  h.eval('saveRunState(true)'); h.eval('restoreRun()');
  assertEq(h.eval('P.weapons.length'), 0);
  assertEq(h.eval('P.activeWeapon'), null);
});

test('Ironman: every depth starts empty handed, nothing carries over', () => {
  const g = createGame({ seed: 330 });
  g.eval(`(function(){ highScore=20000; syncProfileFromGame(); })()`);
  assertEq(g.eval('startIronmanRun()'), true, 'life started');
  g.eval(`(function(){ const w={r:-1,c:-1,type:'bow',def:WEAPONS.bow}; P.weapons.push(w); hotbarAssign(w); P.activeWeapon=w; })()`);
  g.eval('initGame()'); // what DESCEND does
  assertEq(g.eval('P.weapons.length'), 0, 'weapons left behind');
  assertEq(g.eval('P.activeWeapon'), null);
  assertEq(g.eval('P.hotbar.filter(Boolean).length'), 0);
});

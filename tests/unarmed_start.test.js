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

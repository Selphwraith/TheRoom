'use strict';
// load_veil.test.js: every new maze opens under a black screen that fades in
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

test('veil: black for the hold, then a fade to nothing', () => {
  const g = createGame({ seed: 8601 }); g.eval('totalRuns=5; initGame(); phase="PLAY";');
  assertEq(g.eval('VEIL.HOLD_MS+","+VEIL.FADE_MS'), '350,500');
  assertEq(g.eval('veilTick(1000)'), 1, 'a new maze: black');
  assertEq(g.eval('veilTick(1349)'), 1, 'still black at the end of the hold');
  assert(Math.abs(g.eval('veilTick(1600)') - 0.5) < 1e-9, 'half way through the fade');
  assertEq(g.eval('veilTick(1850)'), 0, 'gone');
  assertEq(g.eval('veilTick(9000)'), 0, 'and it stays gone in the same maze');
  if (g.eval('!!VEIL.el')) { assertEq(g.eval('VEIL.el.style.display'), 'none'); assert(/pointer-events:none/.test(g.eval('VEIL.el.style.cssText')), 'touches pass through'); }
});

test('veil: every mode gets it, because a new maze is what starts it', () => {
  const g = createGame({ seed: 8602 }); g.eval('totalRuns=5; initGame(); phase="PLAY";');
  g.eval('veilTick(0)'); assertEq(g.eval('veilTick(5000)'), 0);
  g.eval('initGame(); phase="PLAY";'); assertEq(g.eval('veilTick(6000)'), 1, 'the next maze of a run');
  g.eval('veilTick(9000); saveRunState(true); restoreRun(); phase="PLAY";'); assertEq(g.eval('veilTick(10000)'), 1, 'a continued run');
  g.eval('veilTick(15000); highScore=45000; tier=5; syncProfileFromGame(); saveProfiles(); startHunterRun("classic");');
  assertEq(g.eval('veilTick(16000)'), 1, 'Hunter Mode');
  const v = createGame({ seed: 8603 }); v.eval('gold=77; totalRuns=3; tier=1; score=5; vsStart({})'); v.eval('vsNextRound()');
  if (v.eval('phase') === 'PLAY') assertEq(v.eval('veilTick(100)'), 1, 'a versus round');
});

test('veil: nothing over a menu, and a pause does not bring it back', () => {
  const g = createGame({ seed: 8604 }); g.eval('totalRuns=5; initGame(); phase="PLAY";');
  g.eval('veilTick(0)'); g.eval('phase="TITLE"'); assertEq(g.eval('veilTick(100)'), 0, 'not over the title');
  g.eval('phase="PLAY"'); assertEq(g.eval('veilTick(5000)'), 0);
  g.eval('phase="PAUSE"; veilTick(6000); phase="PLAY";'); assertEq(g.eval('veilTick(6100)'), 0, 'the same maze after a pause');
});

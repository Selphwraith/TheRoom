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

// ── with pictures (sprites/loading) ──
const fs = require('fs'), path = require('path');
function art(seed) {
  const g = createGame({ seed }); g.eval('totalRuns=5; initGame(); phase="PLAY"; LOAD_ART.forEach(a=>{ a.ok=true; a.im={}; }); VEIL.next=0;');
  return g;
}

test('veil art: every picture in the list is on disk, in sprites/loading, and not huge', () => {
  const g = createGame({ seed: 8610 });
  const list = JSON.parse(g.eval('JSON.stringify(LOAD_ART.map(a=>({src:a.src,fx:a.fx})))'));
  assert(list.length >= 5, 'five or more');
  for (const a of list) {
    assert(/^sprites\/loading\/[a-z0-9_]+\.jpg$/.test(a.src), a.src);
    const st = fs.statSync(path.join(__dirname, '..', a.src)); assert(st.size > 50000 && st.size < 450000, a.src + ' ' + st.size);
    assert(a.fx >= 0 && a.fx <= 100, 'a focus');
  }
});

test('veil art: one picture a load, in turn; it fades in, is held three seconds, then the screen fades out', () => {
  const g = art(8611);
  assertEq(g.eval('VEIL.ART_IN_MS+","+VEIL.ART_HOLD_MS+","+VEIL.ART_OUT_MS'), '300,3000,600');
  assertEq(g.eval('veilTick(1000)'), 1); assertEq(g.eval('VEIL.art.src'), 'sprites/loading/chase.jpg');
  assertEq(g.eval('veilTick(4299)'), 1, 'held to the end of 3.3 s');
  assert(Math.abs(g.eval('veilTick(4600)') - 0.5) < 1e-9, 'half way out');
  assertEq(g.eval('veilTick(4900)'), 0, 'the game');
  g.eval('initGame(); phase="PLAY";'); g.eval('veilTick(9000)');
  assertEq(g.eval('VEIL.art.src'), 'sprites/loading/vault.jpg', 'the next maze has the next picture');
  for (let i = 0; i < 4; i++) { g.eval('initGame(); phase="PLAY";'); g.eval('veilTick(' + (20000 + i * 9000) + ')'); }
  assertEq(g.eval('VEIL.art.src'), 'sprites/loading/chase.jpg', 'and round to the first again');
});

test('veil art: the game stands still under the picture after its first frames, and a tap or a key ends the hold', () => {
  const g = art(8612);
  g.eval('veilTick(1000)');
  assertEq(g.eval('veilFrozen(1100)'), false, 'the first frames run (the tile size, the wall guard)');
  assertEq(g.eval('veilFrozen(1200)'), true); assertEq(g.eval('veilFrozen(4200)'), true);
  assertEq(g.eval('veilFrozen(4301)'), false, 'it moves again as the fade begins');
  g.eval('phase="PAUSE"'); assertEq(g.eval('veilFrozen(2000)'), false, 'only in play'); g.eval('phase="PLAY"');
  // a skip
  g.eval('var _n=performance.now(); VEIL.t0=_n-1000;'); assertEq(g.eval('veilFrozen(_n)'), true);
  assertEq(g.eval('veilSkip()'), true); assertEq(g.eval('veilFrozen(performance.now())'), false, 'skipped');
  assert(g.eval('veilAlpha(performance.now())') > 0.9, 'it fades from there, it does not cut');
  assertEq(g.eval('veilSkip()'), false, 'nothing to skip twice');
});

test('veil art: a picture that has not arrived gives the short black screen, and the game is not frozen', () => {
  const g = createGame({ seed: 8613 }); g.eval('totalRuns=5; initGame(); phase="PLAY"; LOAD_ART.forEach(a=>{ a.ok=false; });');
  assertEq(g.eval('veilTick(1000)'), 1); assertEq(g.eval('VEIL.art'), null);
  assertEq(g.eval('veilFrozen(1200)'), false); assertEq(g.eval('veilTick(1850)'), 0);
});

test('veil art: the loading bar fills over the time the picture is held, and a skip fills it', () => {
  const g = art(8614); g.eval('veilTick(1000)');
  assertEq(g.eval('veilBar(1000)'), 0); assert(Math.abs(g.eval('veilBar(2650)') - 0.5) < 1e-9, 'half way at 1.65 s');
  assertEq(g.eval('veilBar(4300)'), 1); assertEq(g.eval('veilBar(4800)'), 1, 'full through the fade');
  g.eval('var _n=performance.now(); VEIL.t0=_n-1000; veilSkip();'); assertEq(g.eval('veilBar(performance.now())'), 1, 'a skip fills it');
  const b = createGame({ seed: 8615 }); b.eval('totalRuns=5; initGame(); phase="PLAY"; LOAD_ART.forEach(a=>{ a.ok=false; }); veilTick(1000)');
  assertEq(b.eval('veilBar(1200)'), 0, 'no bar on the short black screen');
});

'use strict';
// hunter_balance.test.js: Hunter Mode: the person's Minotaur starts quicker, and the exit is hidden from it as in versus
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function hunt(seed, cls) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('${cls || 'classic'}'); var E=enemies[0];`);
  return g;
}

test('hunter pace: the Minotaur starts at 65 percent of the main game step time, for every kind', () => {
  assertEq(createGame({ seed: 1 }).eval('HUNTER_START_MULT'), 0.65);
  for (const k of ['classic', 'scout', 'bruiser', 'tactician', 'blind']) {
    const g = hunt(7200, k);
    assertEq(g.eval('E.variant'), k);
    assertEq(g.eval('E.moveDur'), g.eval('Math.round(hunterBaseMs(E.variant)*0.65)'), k);
  }
});

test('hunter pace: it still quickens with depth and never passes the old 45 percent floor', () => {
  const g = hunt(7201);
  const d0 = g.eval('E.moveDur');
  g.eval('hunterDepth=2; setupHunterRun("classic"); E=enemies[0];');
  assertEq(g.eval('E.moveDur'), g.eval('Math.round(hunterBaseMs("classic")*0.65*0.93*0.93)'), 'depth 2');
  assert(g.eval('E.moveDur') < d0, 'quicker than depth 0');
  g.eval('hunterDepth=12; setupHunterRun("classic"); E=enemies[0];');
  assertEq(g.eval('E.moveDur'), g.eval('Math.round(hunterBaseMs("classic")*0.45)'), 'the floor is where it was');
});

test('hunter exit: hidden at the start, with a hint disc that holds it', () => {
  const g = hunt(7202);
  assertEq(g.eval('hunterExitHidden()'), true);
  assert(g.eval('Math.hypot(HUNT_EXIT.disc.r-EXIT.r,HUNT_EXIT.disc.c-EXIT.c)<=HUNT_EXIT.disc.rad'), 'the exit is inside the disc');
  g.eval('var _arc=0; var _a=ctx.arc; ctx.arc=function(){ _arc++; return _a.apply(this,arguments); }; drawExit();');
  assertEq(g.eval('_arc'), 0, 'the exit is not drawn');
  g.eval('hunterDrawDisc()'); assert(g.eval('_arc') > 0, 'the disc is');
  const n = createGame({ seed: 7203 }); assertEq(n.eval('hunterExitHidden()'), false, 'never in an ordinary run');
});

test('hunter exit: found by standing within three tiles of it, and then drawn', () => {
  const g = hunt(7204);
  g.eval('E.r=EXIT.r; E.c=EXIT.c+5;'); g.tick(16); assertEq(g.eval('hunterExitHidden()'), true, 'five tiles off: not yet');
  g.eval('E.r=EXIT.r; E.c=EXIT.c+3;'); g.tick(16); assertEq(g.eval('hunterExitHidden()'), false, 'three tiles: found');
  g.eval('hunterDepth=1; setupHunterRun("classic");'); assertEq(g.eval('hunterExitHidden()'), true, 'hidden again in the next maze');
});

test('hunter exit: the disc closes in at 30 s and 60 s and still holds the exit', () => {
  const g = hunt(7205);
  g.eval('E.stunned=true; E.stunT=1e9; P.alive=true;');
  const r0 = g.eval('HUNT_EXIT.disc.rad');
  g.eval('hunterExitTick(30001)'); assertEq(g.eval('HUNT_EXIT.shrinks'), 1);
  assert(Math.abs(g.eval('HUNT_EXIT.disc.rad') - r0 * 0.65) < 1e-6, 'two thirds the size');
  g.eval('hunterExitTick(30001)'); g.eval('hunterExitTick(30001)'); assertEq(g.eval('HUNT_EXIT.shrinks'), 2, 'twice and no more');
  assert(g.eval('Math.hypot(HUNT_EXIT.disc.r-EXIT.r,HUNT_EXIT.disc.c-EXIT.c)<=HUNT_EXIT.disc.rad+1e-6'), 'the exit is still inside');
});

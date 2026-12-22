'use strict';
// hunter_balance.test.js: Hunter Mode: the person's Minotaur starts quicker, and the exit is hidden from it as in versus
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function hunt(seed, cls) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('${cls || 'classic'}'); var E=enemies[0];`);
  return g;
}

test('hunter pace: the Minotaur starts at 44 percent of the main game step time, for every kind', () => {
  assertEq(createGame({ seed: 1 }).eval('HUNTER_START_MULT'), 0.44);
  for (const k of ['classic', 'scout', 'bruiser', 'tactician', 'blind']) {
    const g = hunt(7200, k);
    assertEq(g.eval('E.variant'), k);
    assertEq(g.eval('E.moveDur'), g.eval('Math.round(Math.max(hunterBaseMs(E.variant)*0.44,HUNTER_FLOOR_MS))'), k);
  }
});

test('hunter pace: it quickens with depth and with SWIFT STRIDE, down to its floor', () => {
  const g = hunt(7201), at = (d, n) => g.eval(`(hunterDepth=${d}, hunterBoons=Array(${n}).fill("swift"), setupHunterRun("classic"), E=enemies[0], E.moveDur)`);
  const d0 = at(0, 0), d2 = at(2, 0); assertEq(d2, g.eval('Math.round(hunterBaseMs("classic")*0.44*0.97*0.97)'), 'depth 2'); assert(d2 < d0, 'quicker than depth 0');
  assert(at(4, 3) < at(4, 2), 'at depth 4 a third SWIFT STRIDE is still worth picking');
  assertEq(at(12, 8), g.eval('Math.round(hunterBaseMs("classic")*HUNTER_FLOOR_MULT)'), 'the floor');
});

test('hunter prey: the first hunt is the easiest and each depth is harder, even for a very high score (Alex, 22 Dec 2026)', () => {
  const g = hunt(7202), sk = d => g.eval(`(hunterDepth=${d}, preySkill())`);
  assertEq(sk(0), 0.15, 'a high score does not make the first prey a perfect one');
  assert(sk(2) > sk(0) && sk(5) > sk(2) && sk(10) === 1, 'it sharpens each depth, all the way');
  assertEq(g.eval('hunterMode=false; vsMode=true; preySkill()'), g.eval('VS_BOT_SKILL'), 'versus bots are as they were');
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

test('hunter exit: never found, not even standing on it, as in versus', () => {
  const g = hunt(7204);
  g.eval('E.r=EXIT.r; E.c=EXIT.c+3;'); g.tick(16); assertEq(g.eval('hunterExitHidden()'), true, 'three tiles off: still hidden');
  g.eval('E.r=EXIT.r; E.c=EXIT.c;'); g.tick(16); assertEq(g.eval('hunterExitHidden()'), true, 'standing on it: still hidden');
  assertEq(g.eval('HUNT_EXIT.FINDS'), g.eval('VS_MINO_FINDS'), 'the same rule as versus');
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

'use strict';
// ai_blind_listens.test.js (J): at the last sound the Blind One stands and listens for 3 s
// before he wanders off. He never steps toward a silent player, and a new sound ends the wait.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function hall(seed) {
  const g = createGame({ seed }); g.eval('initGame()');
  g.eval(`(function(){
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=10;r<=11;r++) for(let c=4;c<=44;c++) grid[r][c]=FLOOR;
    for(let r=12;r<=30;r++) for(let c=24;c<=25;c++) grid[r][c]=FLOOR;
    items.length=0; traps.length=0; EXIT.r=30; EXIT.c=24; invalidateFloorCache(); enemies.length=0;
    P.r=11;P.c=20;P.rx=tx(20);P.ry=ty(11);P.spawnR=11;P.spawnC=8;
    const E=makeEnemy(11,30,'blind'); E._prevPlayerR=11;E._prevPlayerC=19; enemies.push(E);
  })()`);
  return g;
}
const run = (g, n) => { for (let i = 0; i < n; i++) { g.tick(16); if (g.eval('phase') !== 'PLAY') break; } };
const pos = g => g.eval('[enemies[0].r,enemies[0].c]').join();

test('J: he walks to the sound, then stands still for 3 seconds, then gives up and wanders', () => {
  const g = hall(701);
  // the player made one sound at col 20, then walked silently away (teleported) to col 6
  run(g, 2);
  assertEq(g.eval('enemies[0].soundC'), 20);
  g.eval('P.c=6;P.rx=tx(6);enemies[0]._prevPlayerC=6;');
  let arrived = -1;
  for (let i = 0; i < 1500; i++) { g.tick(16); if (g.eval('enemies[0]._listenUntil>0')) { arrived = i; break; } }
  assert(arrived > 0, 'he reached the sound and started listening');
  const here = pos(g);
  assert(Math.abs(g.eval('enemies[0].c') - 20) <= 1, 'at the sound: ' + here);
  run(g, 150); // 2.4 s
  assertEq(pos(g), here, 'still standing there, listening');
  assertEq(g.eval('enemies[0].soundR>=0'), true, 'he has not given up yet');
  run(g, 120); // past 3 s
  assertEq(g.eval('enemies[0].soundR'), -1, 'he gives up the sound');
  run(g, 200);
  assert(pos(g) !== here, 'and wanders off');
});

test('J: a silent player two tiles from the listening Blind One is not stepped on', () => {
  const g = hall(702);
  run(g, 2);
  g.eval('P.c=18;P.rx=tx(18);enemies[0]._prevPlayerC=18;'); // he slipped two tiles on without a sound
  for (let i = 0; i < 1500; i++) { g.tick(16); if (g.eval('enemies[0]._listenUntil>0')) break; }
  const here = pos(g);
  run(g, 170);
  assertEq(g.eval('phase'), 'PLAY', 'the player is alive');
  assertEq(pos(g), here, 'he did not steer toward the silent player');
});

test('J: a new sound ends the wait at once', () => {
  const g = hall(703);
  run(g, 2);
  g.eval('P.c=6;P.rx=tx(6);enemies[0]._prevPlayerC=6;');
  for (let i = 0; i < 1500; i++) { g.tick(16); if (g.eval('enemies[0]._listenUntil>0')) break; }
  g.eval('P.c=7;P.rx=tx(7);'); // a step: heard
  run(g, 3);
  assertEq(g.eval('enemies[0]._listenUntil'), 0, 'the wait is over');
  assertEq(g.eval('enemies[0].soundC'), 7, 'and he has the new sound');
});

'use strict';
// ai_tactician_reacts.test.js (I): a sealing Tactician hunts a player who comes within 5
// tiles, and goes back to sealing once the player has been away for 3 seconds.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function hall(seed) {
  const g = createGame({ seed }); g.eval('initGame()');
  g.eval(`(function(){
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=10;r<=11;r++) for(let c=4;c<=44;c++) grid[r][c]=FLOOR;
    items.length=0; traps.length=0; EXIT.r=11; EXIT.c=44; exitLocked=false; invalidateFloorCache(); enemies.length=0;
    P.r=11;P.c=6;P.rx=tx(6);P.ry=ty(11);P.spawnR=11;P.spawnC=6;P.invincible=true;
    const E=makeEnemy(11,36,'tactician'); enemies.push(E);
  })()`);
  return g;
}
const place = (g, c) => g.eval(`P.c=${c};P.rx=tx(${c});`);
const run = (g, n) => { for (let i = 0; i < n; i++) g.tick(16); };

test('I: far away he seals the exit and does not come for the player', () => {
  const g = hall(601); run(g, 400);
  assertEq(g.eval('enemies[0]._tacState'), 'seal_exit');
  assert(g.eval('enemies[0].c') >= 30, 'he stays by the exit: col ' + g.eval('enemies[0].c'));
  assert(!(g.eval('enemies[0]._tacChaseUntil') > 0), 'no chase started');
});

test('I: within 5 tiles he drops the work and closes on the player', () => {
  const g = hall(602); run(g, 60);
  const ec = g.eval('enemies[0].c'); place(g, ec - 5);
  const d0 = 5; run(g, 150);
  assertEq(g.eval('enemies[0]._tacChasing'), true, 'a chase, not his final hunt');
  assert(g.eval('enemies[0]._tacMineCount') < 15);
  assert(g.eval('md(enemies[0].r,enemies[0].c,P.r,P.c)') < d0 - 1, 'he came: ' + g.eval('md(enemies[0].r,enemies[0].c,P.r,P.c)') + ' tiles');
});

test('I: once the player has been gone 3 seconds he goes back to sealing; Shadow hides the player', () => {
  const g = hall(603); run(g, 60);
  place(g, g.eval('enemies[0].c') - 5); run(g, 40);
  assert(g.eval('enemies[0]._tacChaseUntil>performance.now()'), 'chasing');
  place(g, 6); run(g, 260); // 4 s far away
  assert(!g.eval('enemies[0]._tacChaseUntil>performance.now()'), 'the chase ran out');
  assertEq(g.eval('enemies[0]._tacState'), 'seal_exit', 'sealing again');
  const c1 = g.eval('enemies[0].c'); run(g, 500);
  assert(g.eval('enemies[0].c') >= Math.min(c1, 30), 'he is back near the exit, not walking the hall to the player');
  // Shadow: he does not notice
  const g2 = hall(604); run(g2, 60);
  g2.eval(`activePowerups.push({type:'shadow',timeLeft:99999,totalTime:99999})`);
  place(g2, g2.eval('enemies[0].c') - 4); run(g2, 30);
  assert(!(g2.eval('enemies[0]._tacChaseUntil') > 0), 'under Shadow he keeps working');
});

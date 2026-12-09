'use strict';
// ai_scout_lane.test.js (H): a Scout with a clear shot from 3 to 6 tiles stands and shoots.
// Without the shot, or from farther, he closes in. Closer than 3 he goes for the catch.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function hall(seed, v = 'scout') {
  const g = createGame({ seed }); g.eval('initGame()');
  g.eval(`(function(){
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=10;r<=11;r++) for(let c=4;c<=40;c++) grid[r][c]=FLOOR;   // the hall
    for(let r=12;r<=20;r++) for(let c=30;c<=31;c++) grid[r][c]=FLOOR;   // a side hall going south at col 30
    items.length=0; traps.length=0; invalidateFloorCache(); enemies.length=0;
    P.r=11;P.c=10;P.rx=tx(10);P.ry=ty(11);P.spawnR=11;P.spawnC=10;P.invincible=true;P.lastCellMove=performance.now()-5000;
    const E=makeEnemy(11,10,'${v}'); E.scentR=P.r;E.scentC=P.c; enemies.push(E);
  })()`);
  return g;
}
const at = (g, r, c) => g.eval(`(function(){ const E=enemies[0]; E.r=${r};E.c=${c};E.rx=tx(${c});E.ry=ty(${r});E.tx=E.rx;E.ty=E.ry;E.moving=false;E.cachedPath=[]; })()`);
const col = g => g.eval('enemies[0].c');
function settle(g, frames = 400) { for (let i = 0; i < frames; i++) g.tick(16); }

test('H: from far down the hall the Scout closes to 6 tiles, stops there and keeps shooting', () => {
  const g = hall(501); at(g, 11, 26);
  let shots = 0;
  g.eval('var _fp=fireProjectile; var _shots=0; fireProjectile=function(){ _shots++; return _fp.apply(this,arguments); }');
  settle(g, 700);
  const d = g.eval('md(enemies[0].r,enemies[0].c,P.r,P.c)');
  assert(d >= 3 && d <= 6, 'he holds in the lane, ' + d + ' tiles out');
  shots = g.eval('_shots'); assert(shots >= 3, 'and shoots from there (' + shots + ' shots)');
  const c0 = col(g); settle(g, 200); assertEq(col(g), c0, 'he does not creep in');
});

test('H: closer than 3 he goes for the catch; a Classic never holds', () => {
  const g = hall(502); at(g, 11, 12);
  assertEq(g.eval('scoutHolds(enemies[0],md(enemies[0].r,enemies[0].c,P.r,P.c))'), false);
  const g2 = hall(503, 'classic'); at(g2, 11, 15);
  assertEq(g2.eval('scoutHolds(enemies[0],5)'), false);
  settle(g2, 500);
  assert(g2.eval('md(enemies[0].r,enemies[0].c,P.r,P.c)') <= 2, 'the Classic walks right up');
});

test('H: with no clear shot the Scout comes round the corner instead of waiting', () => {
  const g = hall(504);
  g.eval('P.r=11;P.c=29;P.rx=tx(29);P.ry=ty(11);'); // in the hall, just west of the side hall
  at(g, 16, 31);                                      // down the side hall: 7 tiles, round a corner
  assertEq(g.eval('hasLOS(enemies[0].r,enemies[0].c,P.r,P.c)'), false, 'no line of sight to start');
  const r0 = g.eval('enemies[0].r'); settle(g, 120);
  assert(g.eval('enemies[0].r') < r0, 'he advances up the side hall');
});

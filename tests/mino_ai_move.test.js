'use strict';
// mino_ai_move.test.js: the game's Minotaurs take diagonal steps over open ground and turn softly
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function wait(g, ms) { for (let t = 0; t < ms; t += 16) g.tick(16); }
// an ordinary run, one Minotaur in an open room carved in the middle, the adventurer far away
function open(seed, h, w) {
  const g = createGame({ seed }); g.eval('totalRuns=22; tier=1; initGame(); phase="PLAY"; P.alive=true;');
  g.eval(`(function(){ const r0=Math.floor(ROWS/2)-5, c0=Math.floor(COLS/2)-6;
    for(let r=r0-1;r<=r0+${h};r++) for(let c=c0-1;c<=c0+${w};c++) grid[r][c]=(r<r0||c<c0||r>=r0+${h}||c>=c0+${w})?WALL:FLOOR;
    traps.length=0; globalThis.R0=r0; globalThis.C0=c0; P.r=1; P.c=1; P.rx=tx(1); P.ry=ty(1);
    enemies.length=1; globalThis.E=enemies[0]; E.alive=true; E.stunned=false; E.moving=false; E.variant="classic"; E.vDef=VARIANTS.classic; E.moveDur=400;
    E.r=r0+2; E.c=c0+2; E.rx=tx(E.c); E.ry=ty(E.r); E.cachedPath=[]; })()`);
  return g;
}

test('diagonal: two steps round an open corner become one diagonal step that takes 1.41 step times', () => {
  const g = open(8701, 8, 10);
  g.eval('E.cachedPath=[[E.r+1,E.c+1],[E.r+1,E.c+2]]; startEnemyMove(E,E.r,E.c+1);');
  assertEq(g.eval('E._diag'), true); assertEq(g.eval('(E.r-R0)+","+(E.c-C0)'), '3,3', 'its tile is the diagonal one');
  assertEq(g.eval('E.cachedPath.length'), 1, 'the second step was used up');
  assertEq(g.eval('E.dir8'), g.eval('DIR8_NAMES[1]'), 'it faces down and right');
  assert(Math.abs(g.eval('minoStepDur(E)') - 400 * Math.SQRT2) < 1e-6, '1.41 step times');
  g.eval('E.moveT=200; E.rx=E.sx+(E.tx-E.sx)*0.5;');
  assertEq(g.eval('minoStepDur(E)>E.moveDur'), true);
  g.eval('E.cachedPath=[]; startEnemyMove(E,E.r,E.c+1);'); assertEq(g.eval('E._diag'), false, 'a plain step after is plain');
  assertEq(g.eval('minoStepDur(E)'), 400);
});

test('diagonal: not through a wall corner, a trap, a mine, near an adventurer, for a person, in a charge, or when switched off', () => {
  const g = open(8702, 8, 10);
  const tryIt = () => g.eval('(function(){ E.cachedPath=[[E.r+1,E.c+1]]; const q=minoDiag(E,E.r,E.c+1); return !!q; })()');
  assertEq(tryIt(), true, 'open ground');
  g.eval('grid[E.r+1][E.c-1]=WALL'); assertEq(tryIt(), false, 'a wall in the block'); g.eval('grid[E.r+1][E.c-1]=FLOOR');
  g.eval('traps.push({r:E.r+1,c:E.c,owner:"player",def:WEAPONS.mine,hidden:true})'); assertEq(tryIt(), false, 'a mine in the block'); g.eval('traps.length=0');
  g.eval('P.r=E.r+4; P.c=E.c;'); assertEq(tryIt(), false, 'an adventurer four tiles off'); g.eval('P.r=E.r+5;'); assertEq(tryIt(), true, 'five tiles off'); g.eval('P.r=1; P.c=1;');
  g.eval('E._human=true'); assertEq(tryIt(), false, 'a person steers it'); g.eval('E._human=false');
  g.eval('E.state="CHARGING"'); assertEq(tryIt(), false, 'mid charge'); g.eval('E.state="HUNT"');
  g.eval('MINO_DIAG=false'); assertEq(tryIt(), false, 'switched off'); g.eval('MINO_DIAG=true');
  assertEq(g.eval('(function(){ E.cachedPath=[[E.r,E.c+2]]; return !!minoDiag(E,E.r,E.c+1); })()'), false, 'a straight path is not a corner');
  assertEq(g.eval('(function(){ E.cachedPath=[]; return !!minoDiag(E,E.r,E.c+1); })()'), false, 'no step after: nothing to join');
});

test('diagonal: walking a path across an open room it never stands in a wall, arrives, and covers the ground no faster than its speed', () => {
  const g = open(8703, 9, 12);
  g.eval('var goal=[R0+8,C0+11]; E.cachedPath=astar(E.r,E.c,goal[0],goal[1],null,false,2); while(E.cachedPath.length&&E.cachedPath[0][0]===E.r&&E.cachedPath[0][1]===E.c) E.cachedPath.shift(); var steps=E.cachedPath.length; var _bad=0, _diags=0; var _s=startEnemyMove; startEnemyMove=function(e,r,c){ _s(e,r,c); if(e._diag) _diags++; if(!wk2x2(e.r,e.c)) _bad++; };');
  // walk it by hand: the same thing the AI does with a path
  g.eval('var _t=0; while(E.cachedPath.length&&_t<60000){ if(!E.moving){ const n=E.cachedPath.shift(); startEnemyMove(E,n[0],n[1]); } const d=16; E.moveT+=d; _t+=d; if(E.moveT>=minoStepDur(E)){ E.rx=E.tx; E.ry=E.ty; E.moving=false; } } while(E.moving&&_t<70000){ E.moveT+=16; _t+=16; if(E.moveT>=minoStepDur(E)){ E.rx=E.tx; E.ry=E.ty; E.moving=false; } }');
  assertEq(g.eval('E.r+","+E.c'), g.eval('goal[0]+","+goal[1]'), 'it arrives');
  assertEq(g.eval('_bad'), 0, 'never on a tile it could not stand on');
  assert(g.eval('_diags') >= 3, 'it took diagonals: ' + g.eval('_diags'));
  const ground = g.eval('(steps-2*_diags)+_diags*Math.SQRT2'), time = g.eval('_t');
  assert(time >= ground * 400 - 40, 'no faster over ground than one tile a step time: ' + time + ' ms for ' + ground.toFixed(1) + ' tiles');
  assert(time < g.eval('steps') * 400, 'but sooner than the same path by plain steps');
});

test('diagonal: in the game, with the adventurer far away, a Minotaur still catches no one by a diagonal and the run goes on', () => {
  const g = createGame({ seed: 8704 }); g.eval('totalRuns=22; tier=3; initGame(); phase="PLAY"; P.alive=true; var _bad=0; var _s=startEnemyMove; startEnemyMove=function(e,r,c){ _s(e,r,c); if(!(e.vDef&&e.vDef.wallBreaker)&&!wk2x2(e.r,e.c)) _bad++; };');
  wait(g, 20000);
  assertEq(g.eval('_bad'), 0);
});

test("soft turns: the picture lags its place a little, catches up when it stops, snaps on a jump, and a person's own is not lagged", () => {
  const g = open(8705, 8, 10);
  g.eval('minoSoftTick(E,16)'); assertEq(g.eval('E.vx'), g.eval('E.rx'), 'starts on it');
  g.eval('E.rx+=T*0.5; minoSoftTick(E,16);');
  const lag = g.eval('(E.rx-E.vx)/T'); assert(lag > 0.2 && lag < 0.5, 'behind after one frame: ' + lag.toFixed(2));
  g.eval('for(let i=0;i<20;i++) minoSoftTick(E,16);'); assert(Math.abs(g.eval('E.rx-E.vx')) < 0.5, 'caught up in a third of a second');
  g.eval('E.rx+=T*6; minoSoftTick(E,16);'); assertEq(g.eval('E.vx'), g.eval('E.rx'), 'a jump is not smeared');
  g.eval('E._human=true; E.rx+=T*0.5; minoSoftTick(E,16);'); assertEq(g.eval('E.vx'), g.eval('E.rx'), "a person's own Minotaur is drawn where it is");
  assertEq(g.eval('MINO_SOFT_MS'), 45);
});

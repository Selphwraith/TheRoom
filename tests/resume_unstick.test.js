'use strict';
// resume_unstick.test.js: a change of tile size moves everything kept in pixels, and the adventurer is never left in stone
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

test('resize: when the tile size changes, the adventurer, the Minotaurs, shots and the camera move with it', () => {
  const g = createGame({ seed: 8501 }); g.eval('totalRuns=5; initGame(); phase="PLAY";');
  g.eval('var E=enemies[0]; startEnemyMove(E,E.r,E.c); E.sx=tx(E.c); E.tx=tx(E.c)+T; E.rx=tx(E.c)+T/2; projectiles.push({x:P.rx+T,y:P.ry,ox:P.rx,oy:P.ry,angle:0,speed:T*0.32,owner:"player",def:WEAPONS.bow,rangeMult:1}); camX=3*T; camTX=4*T;');
  const t0 = g.eval('T');
  g.eval('window.innerWidth=900; window.innerHeight=600; resizeCanvas()');
  const t1 = g.eval('T'); assert(t1 !== t0, 'the tile size changed: ' + t0 + ' to ' + t1);
  assertEq(g.eval('P.rx'), g.eval('tx(P.c)'), 'the adventurer is on his tile'); assertEq(g.eval('P.ry'), g.eval('ty(P.r)'));
  assertEq(g.eval('E.sx'), g.eval('tx(E.c)'), 'a Minotaur mid step: where it came from');
  assertEq(g.eval('E.tx'), g.eval('tx(E.c)+T'), 'where it is going'); assertEq(g.eval('E.rx'), g.eval('tx(E.c)+T/2'), 'and where it is');
  const q = g.eval('projectiles[projectiles.length-1]');
  assert(Math.abs(q.x - g.eval('P.rx+T')) < 1e-6 && Math.abs(q.speed - t1 * 0.32) < 1e-6, 'a shot in flight, and its speed');
  assert(Math.abs(g.eval('camX') - 3 * t1) < 1e-6 && Math.abs(g.eval('camTX') - 4 * t1) < 1e-6, 'the camera');
  g.eval('resizeCanvas()'); assertEq(g.eval('P.rx'), g.eval('tx(P.c)'), 'the same size again changes nothing');
});

test('unstick: pixels inside a wall put him back on the middle of his own tile', () => {
  const g = createGame({ seed: 8502 }); g.eval('totalRuns=5; initGame(); phase="PLAY"; enemies.length=0;');
  g.eval('(function(){ for(let r=1;r<ROWS-1;r++) for(let c=1;c<COLS-1;c++) if(!wk(r,c)){ globalThis.W=[r,c]; return; } })()');
  g.eval('P.rx=tx(W[1]); P.ry=ty(W[0]);'); g.tick(16);
  assertEq(g.eval('P.rx+","+P.ry'), g.eval('tx(P.c)+","+ty(P.r)'));
  assertEq(g.eval('wk(P.r,P.c)'), true);
});

test('unstick: a tile that is stone puts him on the nearest floor, in a normal run', () => {
  const g = createGame({ seed: 8503 }); g.eval('totalRuns=5; initGame(); phase="PLAY"; enemies.length=0;');
  g.eval('(function(){ for(let r=2;r<ROWS-2;r++) for(let c=2;c<COLS-2;c++) if(!wk(r,c)&&[[0,1],[0,-1],[1,0],[-1,0]].some(d=>wk(r+d[0],c+d[1]))){ globalThis.W=[r,c]; return; } })()');
  g.eval('P.r=W[0]; P.c=W[1]; P.rx=tx(P.c); P.ry=ty(P.r);'); g.tick(16);
  assertEq(g.eval('wk(P.r,P.c)'), true, 'on floor');
  assertEq(g.eval('Math.abs(P.r-W[0])+Math.abs(P.c-W[1])'), 1, 'the nearest one');
  assertEq(g.eval('P.rx+","+P.ry'), g.eval('tx(P.c)+","+ty(P.r)'));
  const at = g.eval('P.r+","+P.c'); g.tick(160); assertEq(g.eval('P.r+","+P.c'), at, 'and a man on floor is left alone');
});

test('continue: saving, a change of tile size and continuing, many times over, never moves him', () => {
  const g = createGame({ seed: 8504 }); g.eval('totalRuns=5; tier=1; initGame(); phase="PLAY"; enemies.length=0;');
  const at = g.eval('P.r+","+P.c');
  for (let i = 0; i < 5; i++) {
    g.eval('saveRunState(true)');
    g.eval('window.innerWidth=1280; window.innerHeight=900; resizeCanvas()'); // the title screen: more room, bigger tiles
    g.eval('restoreRun()');
    g.eval('window.innerWidth=1280; window.innerHeight=600; resizeCanvas(); phase="PLAY"; enemies.length=0;'); // play: less room
    g.tick(32);
    assertEq(g.eval('P.r+","+P.c'), at, 'after continue ' + (i + 1));
    assertEq(g.eval('P.rx+","+P.ry'), g.eval('tx(P.c)+","+ty(P.r)'));
  }
});

test('continue: a save that left him off the maze brings him back onto floor', () => {
  const g = createGame({ seed: 8505 }); g.eval('totalRuns=5; tier=1; initGame(); phase="PLAY"; enemies.length=0; saveRunState(true);');
  g.eval('(function(){ const k=runSaveKey(), d=JSON.parse(localStorage.getItem(k)); d.p.r=ROWS+40; d.p.c=COLS+90; localStorage.setItem(k,JSON.stringify(d)); })()');
  g.eval('restoreRun()');
  assertEq(g.eval('inB(P.r,P.c)&&wk(P.r,P.c)'), true, 'inside the maze, on floor');
  g.eval('phase="PLAY"; P.r=ROWS+7; P.c=-12; P.rx=tx(P.c); P.ry=ty(P.r);'); g.tick(16);
  assertEq(g.eval('inB(P.r,P.c)&&wk(P.r,P.c)'), true, 'and the guard does the same in play');
});

'use strict';
// line_of_sight.test.js: walls block sight (docs/LINE_OF_SIGHT.md).
// A hand-built room with a corridor round a corner, so every claim is about known tiles.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

//   rows 10..14, cols 10..16 is a room. A door at (12,17) leads east into a
//   corridor (12,18..22) that turns south at col 22 (13..18,22).
//   A sealed pocket at (12,6..8) lies west of the room behind a 1 tile wall (col 9).
function world(seed, storage, opts = {}) {
  const g = createGame({ seed, storage });
  if (opts.classic) g.eval(`localStorage.setItem('labyrinth_sight','classic'); _losOn=null;`);
  g.eval(`initGame();
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=10;r<=14;r++) for(let c=10;c<=16;c++) grid[r][c]=FLOOR;
    for(let c=17;c<=22;c++) grid[12][c]=FLOOR;
    for(let r=13;r<=18;r++) grid[r][22]=FLOOR;
    for(let c=6;c<=8;c++) grid[12][c]=FLOOR;
    invalidateFloorCache(); losReset();
    traps=[]; items=[]; powerupItems=[];
    P.perks={}; P.activeWeapon=null;
    globalThis.put=function(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); losUpdate(); };
    put(12,13);`);
  return g;
}
const sees = (g, r, c) => g.eval(`losSees(tx(${c}),ty(${r}))`);
const seen = (g, r, c) => g.eval(`_seen[${r}*COLS+${c}]`);

test('sight: he sees the room he stands in and down the corridor, not round the corner or through a wall', () => {
  const g = world(1);
  assert(g.eval('losOn()'), 'walls block sight by default');
  for (const [r, c] of [[10, 10], [14, 16], [12, 16], [11, 12], [12, 17], [12, 19]]) assert(sees(g, r, c), `tile ${r},${c} is in sight`);
  assert(!sees(g, 12, 7), 'the pocket behind the west wall is hidden');
  assert(!sees(g, 16, 22), 'round the corner of the corridor is hidden');
  assert(!sees(g, 20, 13), 'solid rock is not in sight');
  // from the corner of the corridor he sees down the south leg, and no longer the far side of the room
  g.eval('put(12,22)');
  assert(sees(g, 16, 22), 'now the south leg is in sight');
  assert(!sees(g, 10, 10), 'and the far corner of the room is not');
});

test('sight: bright for 4 tiles, black at 8, and a torch or lantern adds to both', () => {
  const g = world(2);
  assertEq(g.eval('fogInnerTiles()'), 4);
  assertEq(g.eval('_los.inner/T'), 4); assertEq(g.eval('_los.R/T'), 8);
  assertEq(g.eval('viewZTarget()'), 1, 'the zoom is unchanged');
  // nothing is in sight past 8 tiles, wall or no wall: open the whole row
  g.eval('for(let c=1;c<COLS-1;c++) grid[12][c]=FLOOR; put(12,13);');
  assert(sees(g, 12, 20), '7 tiles away along an open row');
  assert(!sees(g, 12, 22), '9 tiles away is past the light');
  g.eval(`P.perks.wideFog=true; put(12,13);`);
  assertEq(g.eval('_los.inner/T'), 6); assertEq(g.eval('_los.R/T'), 10);
  assert(sees(g, 12, 22), 'the lantern reaches it');
});

test('sight: a Minotaur behind a wall is not drawn; one in the room is; half round a corner counts as seen', () => {
  const g = world(3);
  const body = (r, c) => g.eval(`losSeesBody(${c}*T+T,${r}*T+T,T*0.85)`); // a 2x2 body whose top-left tile is r,c
  assert(body(11, 14), 'in the room with him');
  g.eval('for(let r=11;r<=13;r++) for(let c=5;c<=8;c++) grid[r][c]=FLOOR; put(12,13);');
  assert(!body(11, 6), 'behind the west wall: hidden, all of it');
  g.eval('for(let r=13;r<=18;r++) grid[r][21]=FLOOR; put(12,16);'); // widen the south leg to 2 tiles
  assert(!body(16, 21), 'deep in the south leg: hidden');
  g.eval('grid[13][20]=FLOOR; grid[13][19]=FLOOR; put(12,19);');
  assert(body(13, 20), 'a body that has started round the corner is seen');
  // the draw loop asks the same question
  g.eval(`put(12,13); enemies[0].r=11;enemies[0].c=6;enemies[0].rx=7*T;enemies[0].ry=12*T; enemies[0].alive=true;
    globalThis._drawn=0; const _dm=drawMinotaur; drawMinotaur=function(E){ _drawn++; }; camX=0;camY=0; drawAll(); drawMinotaur=_dm;`);
  assertEq(g.eval('_drawn'), 0, 'drawAll skips a Minotaur that is behind a wall');
  g.eval(`enemies[0].rx=14*T;enemies[0].ry=12*T; _drawn=0; const _dm2=drawMinotaur; drawMinotaur=function(E){ _drawn++; }; drawAll(); drawMinotaur=_dm2;`);
  assert(g.eval('_drawn') >= 1, 'and draws one that is in sight');
});

test('sight: he remembers the plan of what he has seen, as it was, and nothing else', () => {
  const g = world(4);
  assertEq(seen(g, 12, 12), 1, 'floor he saw');
  assertEq(seen(g, 9, 12), 2, 'the wall he saw');
  assertEq(seen(g, 12, 7), 0, 'the hidden pocket: never seen');
  assertEq(seen(g, 16, 22), 0, 'round the corner: never seen');
  // a wall broken out of sight does not change what he remembers
  g.eval('put(12,22); put(16,22);');
  assert(!sees(g, 9, 12), 'the room wall is out of sight now');
  g.eval('grid[9][12]=FLOOR; losUpdate();');
  assertEq(seen(g, 9, 12), 2, 'still remembered as a wall');
  g.eval('put(12,13);');
  assertEq(seen(g, 9, 12), 1, 'until he sees it again');
  // a new maze starts with nothing
  g.eval('_seen[0]=1; initGame()');
  assertEq(g.eval('_seen[0]'), 0, 'a new maze: the old plan is gone');
  assert(g.eval('_seen.reduce((a,b)=>a+(b?1:0),0)') < 400, 'only what he sees from where he starts');
});

test('sight: what he has seen is saved with the run and comes back', () => {
  const st = makeStorage();
  const g = world(5, st);
  const before = g.eval('losSeenString()');
  assert(before.includes('1') && before.includes('2'), 'there is something to save');
  g.eval(`phase='PLAY'; saveRunState(true);`);
  const raw = g.eval('localStorage.getItem(runSaveKey())');
  assert(raw && JSON.parse(raw).seen === before, 'the save holds it');
  g.eval('restoreRun()');
  assertEq(g.eval('losSeenString()'), before, 'and a resumed run has it back');
  // an old save without it is fine
  g.eval(`const d=JSON.parse(localStorage.getItem(runSaveKey())); delete d.seen; localStorage.setItem(runSaveKey(),JSON.stringify(d)); restoreRun();`);
  assertEq(g.eval('_seen.reduce((a,b)=>a+b,0)'), 0, 'an older save: he re-learns it');
});

test('sight: Ironman keeps no plan; the fog draws in every mode without error', () => {
  const g = world(6);
  assert(g.eval('losMemoryOn()'), 'a normal run keeps the plan');
  g.eval('ironmanMode=true');
  assert(!g.eval('losMemoryOn()'), 'Ironman: no plan at all');
  for (let i = 0; i < 3; i++) g.eval('drawAll()');
  g.eval('ironmanMode=false; hunterMode=false;');
  for (let i = 0; i < 5; i++) g.eval('drawAll()');
});

test('sight: the old round light is one tap away and is as it was', () => {
  const st = makeStorage();
  const g = world(7, st, { classic: true });
  assert(!g.eval('losOn()'), 'the old light');
  assertEq(g.eval('fogInnerTiles()'), 5, 'clear to 5 tiles as before');
  assert(sees(g, 12, 7) && sees(g, 30, 30), 'nothing is hidden by walls');
  assert(g.eval('losSeesBody(7*T,12*T,T)'), 'Minotaurs are drawn as before');
  g.eval('toggleSight()');
  assert(g.eval('losOn()'), 'toggled back');
  assertEq(st.getItem('labyrinth_sight'), 'los');
  g.eval('put(12,13)');
  assert(!sees(g, 12, 7), 'and walls block sight again');
});

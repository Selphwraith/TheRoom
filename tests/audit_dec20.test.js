'use strict';
// audit_dec20.test.js: what the bug and balance check of 20 Dec 2026 found and fixed
// (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), "Check of 20 Dec 2026").
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function world(seed) {
  const g = createGame({ seed });
  g.eval(`initGame(); phase='PLAY'; hunterMode=false;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=8;r<=24;r++) for(let c=8;c<=32;c++) grid[r][c]=FLOOR;
    invalidateFloorCache(); enemies.length=0; traps=[]; items=[]; projectiles.length=0;
    var E={alive:true,stunned:false,moving:false,_pauseMs:1e9,r:16,c:20,rx:tx(20),ry:ty(16),variant:'classic'}; enemies.push(E);
    globalThis.at=function(r,c){ P.r=r;P.c=c;P.rx=tx(c);P.ry=ty(r); };
    globalThis.knife=function(){ P.weapons.length=0; P.hotbar=[null,null,null,null,null]; const w={r:-1,c:-1,type:'knife',def:WEAPONS.knife}; P.weapons.push(w); P.hotbar[0]=w; P.activeWeapon=w; };`);
  return g;
}

test('audit: an arrow hits the Minotaur where its body is, the same on every side', () => {
  const g = world(8001); // its four squares are rows 15 and 16, columns 19 and 20
  const hit = (x, y) => g.eval(`projEnemyAt(${x}*T,${y}*T)===E`);
  for (const [r, c] of [[15, 19], [15, 20], [16, 19], [16, 20]]) assert(hit(c + 0.5, r + 0.5), 'the middle of square ' + r + ',' + c);
  assert(hit(19.05, 15.05), 'its top left corner (was a miss)');
  assert(!hit(21.6, 16.5), 'well off its right side (was a hit)'); assert(!hit(20.5, 17.6), 'well below it (was a hit)');
  assert(!hit(18.4, 15.5), 'the same distance off its left side'); assert(!hit(19.5, 14.4), 'and above it');
  // the same generous edge on all four sides
  assertEq([hit(21.15, 16.5), hit(18.85, 15.5), hit(20.5, 17.15), hit(19.5, 14.85)].join(), 'true,true,true,true');
});

test('audit: a blade reaches the Minotaur from the same distance on every side', () => {
  const g = world(8002);
  assertEq(g.eval('[bodyDist(E,16,21),bodyDist(E,16,18),bodyDist(E,14,19),bodyDist(E,17,20),bodyDist(E,15,19),bodyDist(E,13,17)].join()'), '1,1,1,1,0,4');
  const strike = (r, c) => { g.eval(`E.stunned=false; E.stunTimer=0; knife(); at(${r},${c}); advFire();`); return g.eval('E.stunned===true'); };
  assert(strike(16, 21), 'touching its right side'); assert(strike(16, 18), 'touching its left side');
  assert(strike(14, 19), 'touching it from above'); assert(strike(17, 19), 'touching it from below');
  assert(strike(14, 18), 'touching its top left corner (was OUT OF RANGE)');
  assert(strike(16, 22), 'one square off its right'); assert(strike(16, 17), 'one square off its left (was OUT OF RANGE)');
  assert(!strike(16, 23), 'two squares off its right: out of reach'); assert(!strike(16, 16), 'and two off its left');
  assert(!strike(19, 21), 'two below and one right (was a hit)');
});

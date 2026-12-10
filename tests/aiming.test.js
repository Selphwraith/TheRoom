'use strict';
// aiming.test.js: 8-way shots, drag to aim, the aim line (docs/AIMING.md).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// An open room rows 10..20, cols 10..30, with the player in the middle holding a weapon.
function world(seed, weapon = 'xbow', opts = {}) {
  const g = createGame({ seed });
  g.eval(`initGame(); phase='PLAY'; hunterMode=false;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=10;r<=20;r++) for(let c=10;c<=30;c++) grid[r][c]=FLOOR;
    invalidateFloorCache(); enemies.length=0; traps=[]; items=[]; projectiles.length=0; secretDoors=[]; _secretDoorCells=new Set();
    P.r=15;P.c=15;P.rx=tx(15);P.ry=ty(15); P.dir='right'; P.dir8='right';
    P.weapons.length=0; P.hotbar=[null,null,null,null,null];
    globalThis.give=function(t){ const w={r:-1,c:-1,type:t,def:WEAPONS[t]}; P.weapons.push(w); hotbarAssign(w); P.activeWeapon=w; return w; };
    give(${JSON.stringify(weapon)});
    globalThis.foe=function(r,c){ const E={alive:true,stunned:false,moving:false,_pauseMs:1e9,r,c,rx:tx(c),ry:ty(r),variant:'classic'}; enemies.push(E); return E; };
    try{ losReset(); losUpdate(); }catch(e){}`);
  if (opts.classic) g.eval(`localStorage.setItem('labyrinth_sight','classic'); _losOn=null;`);
  return g;
}
const deg = g => Math.round(((g.eval('projectiles[projectiles.length-1].angle') * 180 / Math.PI) % 360 + 360) % 360);
const touch = (id, x, y) => `{identifier:${id},clientX:${x},clientY:${y}}`;

test('aim: a tap shoots the way he is drawn facing, in 8 directions', () => {
  const want = { right: 0, 'down-right': 45, down: 90, 'down-left': 135, left: 180, 'up-left': 225, up: 270, 'up-right': 315 };
  for (const [d8, a] of Object.entries(want)) {
    const g = world(1, 'bow');
    const d4 = d8.split('-')[0];
    g.eval(`P.dir=${JSON.stringify(d4)}; P.dir8=${JSON.stringify(d8)}; playerFire();`);
    assertEq(deg(g), a, d8);
  }
});

test('aim: a stale drawing facing is not trusted (the 4-way facing wins when they disagree)', () => {
  const g = world(2, 'bow');
  g.eval(`P.dir='up'; P.dir8='down-left'; playerFire();`);
  assertEq(deg(g), 270);
  const g2 = world(2, 'bow');
  g2.eval(`P.dir='left'; P.dir8=undefined; playerFire();`);
  assertEq(deg(g2), 180);
});

test('aim: a handed angle is used as it is; junk is ignored', () => {
  const g = world(3);
  g.eval(`playerFire(1.0);`);
  assertEq(g.eval('projectiles[0].angle'), 1.0);
  const g2 = world(3);
  g2.eval(`playerFire({type:'click'});`);
  assertEq(deg(g2), 0, 'an event object is not an angle');
});

test('fire button: with a ranged weapon nothing fires on touch; a plain tap fires on release, the way he faces', () => {
  const g = world(4);
  g.eval(`fireTouchStart(${touch(1, 300, 700)});`);
  assertEq(g.eval('projectiles.length'), 0, 'held, not fired');
  assert(g.eval('AIM.held'));
  g.eval(`fireTouchMove(304,703); fireTouchEnd(false);`);
  assertEq(g.eval('projectiles.length'), 1);
  assertEq(deg(g), 0, 'a wobble inside the dead zone is still a tap');
  assert(!g.eval('AIM.held'));
});

test('fire button: a drag aims anywhere and release shoots there; the aim follows the drag', () => {
  const g = world(5);
  g.eval(`fireTouchStart(${touch(1, 300, 700)}); fireTouchMove(260,660);`);
  assertEq(Math.round(g.eval('aimAngle()') * 180 / Math.PI), -135, 'the line points where the thumb went');
  g.eval(`fireTouchMove(300,640);`);
  assertEq(Math.round(g.eval('aimAngle()') * 180 / Math.PI), -90);
  g.eval(`fireTouchEnd(false);`);
  assertEq(deg(g), 270, 'shot straight up');
  assertEq(g.eval('aimAngle()'), 0, 'afterwards the aim is his facing again');
});

test('fire button: dragging out and back to the start calls the shot off; a cancelled touch never fires', () => {
  const g = world(6);
  g.eval(`fireTouchStart(${touch(1, 300, 700)}); fireTouchMove(240,700); fireTouchMove(302,701); fireTouchEnd(false);`);
  assertEq(g.eval('projectiles.length'), 0, 'held back');
  assert(g.eval('!!P.activeWeapon'), 'the weapon is kept');
  g.eval(`fireTouchStart(${touch(2, 300, 700)}); fireTouchMove(240,700); fireTouchEnd(true);`);
  assertEq(g.eval('projectiles.length'), 0, 'touchcancel');
  assert(!g.eval('AIM.held'));
});

test('fire button: melee and placed weapons still act the moment it is touched', () => {
  const g = world(7, 'mine');
  g.eval(`fireTouchStart(${touch(1, 300, 700)});`);
  assertEq(g.eval('traps.length'), 1, 'the mine is down on touch');
  assert(!g.eval('AIM.held'), 'no aiming for a mine');
});

test('drag aim keeps the rules: a reloading stun bow does not fire, and a shot costs a shot', () => {
  const g = world(8, 'stunbow');
  g.eval(`fireTouchStart(${touch(1, 300, 700)}); fireTouchMove(240,700); fireTouchEnd(false);`);
  assertEq(g.eval('projectiles.length'), 1);
  assert(g.eval('P.activeWeapon._reloadTimer>0'), 'reloading');
  const left = g.eval('P.activeWeapon._shotsLeft');
  g.eval(`fireTouchStart(${touch(1, 300, 700)}); fireTouchMove(240,700); fireTouchEnd(false);`);
  assertEq(g.eval('projectiles.length'), 1, 'no second shot while reloading');
  assertEq(g.eval('P.activeWeapon._shotsLeft'), left);
});

test('aim line: it ends at the first wall, and at the weapon range in the open', () => {
  const g = world(9, 'bow');
  let tr = JSON.parse(g.eval(`JSON.stringify((function(){ const t=aimTrace(-Math.PI/2,P.activeWeapon.def); return {wall:t.wall,r:Math.floor(t.y/T),c:Math.floor(t.x/T),hit:!!t.hit}; })())`));
  assert(tr.wall && !tr.hit, 'stopped by the north wall');
  assertEq(tr.r, 10, 'on the last floor tile before it'); assertEq(tr.c, 15);
  // knock the east wall out so the range decides
  g.eval(`for(let c=31;c<COLS-1;c++) grid[15][c]=FLOOR; invalidateFloorCache(); P.c=12; P.rx=tx(12);`);
  const len = g.eval(`(function(){ const t=aimTrace(0,WEAPONS.knife.range?{range:5}:{range:5}); return (t.x-P.rx)/T; })()`);
  assert(len > 5 * 1.3 - 0.01 && len < 5 * 1.3 + 0.4, `about 6.5 tiles for a range of 5 (${len.toFixed(2)})`);
});

test('aim line: what it says is what the arrow does (same wall and same Minotaur as a real shot)', () => {
  let hits = 0;
  for (const ang of [0, 0.35, Math.PI / 4, 1.2, 2.4, -0.6, -2.2, Math.PI]) {
    const g = world(10);
    g.eval(`foe(15,20); foe(19,19); foe(12,12); foe(18,13); foe(13,19);`);
    g.eval(`losUpdate();`);
    const said = JSON.parse(g.eval(`JSON.stringify((function(){ const t=aimTrace(${ang},P.activeWeapon.def); return {hit:t.hit?enemies.indexOf(t.hit):-1,x:t.x,y:t.y,wall:t.wall}; })())`));
    g.eval(`globalThis._hit=-1; const _se=stunEnemy; stunEnemy=function(E){ _hit=enemies.indexOf(E); };
      fireProjectileAngle(P.rx,P.ry,${ang},'player',P.activeWeapon.def);`);
    let last = null;
    for (let i = 0; i < 400 && g.eval('projectiles.length') > 0; i++) {
      last = JSON.parse(g.eval('JSON.stringify({x:projectiles[0].x,y:projectiles[0].y})'));
      g.eval(`backpackOpen=false; pauseOpen=false;`); g.tick(16);
    }
    assertEq(g.eval('_hit'), said.hit, `angle ${ang}: the same Minotaur (or none)`);
    if (said.hit >= 0) hits++;
  }
  assert(hits >= 3, `several of these angles do hit (${hits})`);
});

test('aim line: a Minotaur he cannot see is not marked, in either sight mode', () => {
  const g = world(11);
  // a wall with the Minotaur behind it: never reached. Then one far down a dark corridor.
  g.eval(`for(let c=31;c<COLS-2;c++) grid[15][c]=FLOOR; invalidateFloorCache(); const E=foe(15,${'15'}+14); losUpdate();`);
  assertEq(g.eval(`!!aimTrace(0,P.activeWeapon.def).hit`), false, 'beyond the light: not marked');
  g.eval(`enemies[0].c=20; enemies[0].rx=tx(20); losUpdate();`);
  assertEq(g.eval(`!!aimTrace(0,P.activeWeapon.def).hit`), true, 'in the light: marked');
  g.eval(`enemies[0].stunned=true;`);
  assertEq(g.eval(`!!aimTrace(0,P.activeWeapon.def).hit`), false, 'a stunned one is passed through, as a real shot does');
  const c = world(11, 'xbow', { classic: true });
  c.eval(`for(let k=31;k<COLS-2;k++) grid[15][k]=FLOOR; invalidateFloorCache(); foe(15,29);`);
  assertEq(c.eval(`!!aimTrace(0,P.activeWeapon.def).hit`), false, 'old round light: beyond 8 tiles is not marked');
});

test('diagonal shots cannot slip between two walls that touch at a corner, but pass an open corner', () => {
  const g = world(12);
  // pillars at (14,16) and (15,17)... the gap between (14,16) and (15,17) is the diagonal step from (15,16) to (14,17)
  g.eval(`grid[14][16]=WALL; grid[15][17]=WALL; invalidateFloorCache(); P.c=16; P.rx=tx(16);`);
  assert(g.eval(`projBlocked(15,16,14,17)`), 'the squeeze is blocked');
  const t = JSON.parse(g.eval(`JSON.stringify((function(){ const t=aimTrace(-Math.PI/4,P.activeWeapon.def); return {wall:t.wall,d:Math.hypot(t.x-P.rx,t.y-P.ry)/T}; })())`));
  assert(t.wall && t.d < 1, `stopped at the corner (${t.d.toFixed(2)} tiles)`);
  g.eval(`fireProjectileAngle(P.rx,P.ry,-Math.PI/4,'player',P.activeWeapon.def);`);
  for (let i = 0; i < 10; i++) g.tick(16);
  assertEq(g.eval('projectiles.length'), 0, 'the real arrow stops there too');
  g.eval(`grid[15][17]=FLOOR; invalidateFloorCache();`);
  assert(!g.eval(`projBlocked(15,16,14,17)`), 'one open side: it passes');
});

test('the Minotaur\'s own shots are as they were (no corner rule for them)', () => {
  const g = world(13);
  g.eval(`grid[14][16]=WALL; grid[15][17]=WALL; invalidateFloorCache(); P.r=11;P.c=11;P.rx=tx(11);P.ry=ty(11); P.invincible=true;
    projectiles.push({x:tx(16),y:ty(15),ox:tx(16),oy:ty(15),angle:-Math.PI/4,speed:T*0.32,owner:'enemy',def:WEAPONS.xbow,rangeMult:1});`);
  for (let i = 0; i < 6; i++) g.tick(16);
  assertEq(g.eval('projectiles.length'), 1, 'still flying past the corner');
});

test('aim line: the pause menu toggle turns it off and the choice is kept; drawing never throws', () => {
  const g = world(14);
  assert(g.eval('aimLineOn()'), 'on by default');
  g.eval(`foe(15,19); drawAimLine(); fireTouchStart(${touch(1, 1, 1)}); fireTouchMove(60,60); drawAimLine(); fireTouchEnd(true);`);
  g.eval('toggleAimLine()');
  assertEq(g.eval('aimLineOn()'), false);
  assertEq(g.eval(`localStorage.getItem('labyrinth_aim_line')`), 'off');
  assertEq(g.eval(`document.getElementById('pbAim').textContent`), 'AIM LINE: OFF');
  g.eval('drawAimLine(); hunterMode=true; toggleAimLine(); drawAimLine();');
});

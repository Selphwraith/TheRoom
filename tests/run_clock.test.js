'use strict';
// The run clock in place of the ghost split, and SPRINTER's own count on its chip (29 Dec 2026).
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');
const pill = g => g.document.getElementById('paceDisplay').textContent;
const chips = g => g.eval('runModsList().map(m=>m.name+"|"+m.cls).join(";")');
function run(seed) { const g = createGame({ seed, storage: makeStorage() }); g.eval(`initGame(); phase='PLAY'; enemies.length=0; 0`); return g; }

test('clock: the pill is a plain run clock that only counts up, with the best time of the tier beside it', () => {
  const g = run(61);
  g.eval(`_paceBest=0; _runStartTs=performance.now()-47000; 0`); g.tick(16); g.eval(`0`);
  assertEq(pill(g), '⏱ 0:47', 'no best yet: the clock alone');
  g.eval(`_paceBest=72; 0`); g.tick(16); g.eval(`0`);
  assertEq(pill(g), '⏱ 0:47 👻 1:12'); assert(/c-good/.test(g.document.getElementById('paceDisplay').style.color), 'green while under the best');
  // walking away from the exit used to make the number jump: now nothing but time moves it
  g.eval(`_paceCurDist=_paceInitialDist*3; 0`); g.tick(16); g.eval(`0`); assertEq(pill(g), '⏱ 0:47 👻 1:12');
  g.eval(`_paceCurDist=1; 0`); g.tick(16); g.eval(`0`); assertEq(pill(g), '⏱ 0:47 👻 1:12');
  g.eval(`_runStartTs=performance.now()-75000; 0`); g.tick(16); g.eval(`0`);
  assertEq(pill(g), '⏱ 1:15 👻 1:12'); assert(/c-bad/.test(g.document.getElementById('paceDisplay').style.color), 'red once the best has passed');
  g.eval(`dailyMode=true; 0`); g.tick(16); g.eval(`0`); assertEq(pill(g), '⏱ 1:15', 'the Daily has no ghost');
  assertEq(g.eval(`[0,5,59,60,61,600,3599.9,-4].map(clockMS).join()`), '0:00,0:05,0:59,1:00,1:01,10:00,59:59,0:00');
});

test('clock: SPRINTER shows the seconds he has moved out of 90 on its chip, and standing still costs nothing', () => {
  const g = run(62);
  assert(!/SPRINTER/.test(chips(g)), 'not without the contract');
  g.eval(`runContracts=[contractById('sprinter')]; _runMoveTime=0; 0`);
  assertEq(chips(g).split(';')[0], 'SPRINTER 0/90S|ch');
  for (let i = 0; i < 125; i++) g.tick(16); // two seconds standing
  assertEq(g.eval('Math.floor(_runMoveTime)'), 0); assert(/SPRINTER 0\/90S/.test(chips(g)), 'still 0');
  g.eval(`grid[P.r][P.c+1]=FLOOR; grid[P.r][P.c+2]=FLOOR; grid[P.r][P.c+3]=FLOOR; grid[P.r][P.c-1]=FLOOR; 0`);
  for (let i = 0; i < 70; i++) { g.setKeys({ d: i % 40 < 20, a: i % 40 >= 20 }); g.tick(16); } g.releaseKeys();
  const mt = g.eval('_runMoveTime'); assert(mt > 0.9 && mt < 1.3, 'about a second of moving: ' + mt);
  assert(/SPRINTER 1\/90S\|ch$/.test(chips(g).split(';')[0]), chips(g));
  g.eval(`_runMoveTime=76.4; 0`); assertEq(chips(g).split(';')[0], 'SPRINTER 76/90S|ch warn', 'amber in the last 15');
  g.eval(`_runMoveTime=89.9; 0`); assertEq(chips(g).split(';')[0], 'SPRINTER 89/90S|ch warn'); assert(g.eval(`contractById('sprinter').check()`), 'still good at 89.9');
  g.eval(`_runMoveTime=90.2; 0`); assertEq(chips(g).split(';')[0], 'SPRINTER 90/90S|ch bad', 'red when it is lost'); assert(!g.eval(`contractById('sprinter').check()`));
  assertEq(g.eval(`contractWhy(contractById('sprinter'))`), 'YOU MOVED FOR 90S, THE LIMIT IS 90', 'and the win screen says why');
});

test('clock: the chip on the page follows the count', () => {
  const g = run(63);
  g.eval(`runContracts=[contractById('sprinter')]; _runMoveTime=12.3; updateHUD(); 0`);
  assert(/SPRINTER 12\/90S/.test(g.document.getElementById('runMods').innerHTML), g.document.getElementById('runMods').innerHTML);
  g.eval(`_runMoveTime=13.1; updateHUD(); 0`);
  assert(/SPRINTER 13\/90S/.test(g.document.getElementById('runMods').innerHTML));
});

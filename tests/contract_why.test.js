'use strict';
// contract_why.test.js: the LOUD clock runs on game time (not on pauses, the pack or the background), and the win screen says why a contract failed
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function loudRun(seed) {
  const g = createGame({ seed });
  g.eval(`pendingContracts=['loud']; initGame(); phase='PLAY'; P.alive=true; P.invincible=true;`);
  g.clearEnemies();
  g.eval('items.length=0;');
  return g;
}
const still = (g, ms) => { for (let t = 0; t < ms; t += 16) g.tick(16); };
const ok = g => g.eval(`contractById('loud').check()`);

test('loud: standing still for 4 s of play fails it, and the reason says so', () => {
  const g = loudRun(1);
  still(g, 4000);
  assertEq(ok(g), false);
  assert(/^STOOD STILL 4\.\dS, THE LIMIT IS 3$/.test(g.eval('contractWhy(contractById("loud"))')), g.eval('contractWhy(contractById("loud"))'));
});

test('loud: a pause or the pack open is not standing still', () => {
  const g = loudRun(2);
  g.eval('pauseOpen=true;'); still(g, 12000); g.eval('pauseOpen=false;');
  assertEq(g.eval('_runMaxStillMs'), 0, 'twelve seconds of pause');
  g.eval('backpackOpen=true;'); still(g, 9000); g.eval('backpackOpen=false;');
  assertEq(g.eval('_runMaxStillMs'), 0, 'nine seconds in the pack');
  still(g, 2000);
  assertEq(ok(g), true, 'two seconds of real standing still is fine');
});

test('loud: moving resets the streak, so two short stops do not add up', () => {
  const g = loudRun(3);
  g.eval('P.rx=tx(10);P.ry=ty(10);P.r=10;P.c=10; pwk=function(){return true;};');
  still(g, 2500);
  g.eval('KEYS["d"]=true;'); still(g, 300); g.eval('KEYS["d"]=false;');
  still(g, 2500);
  assertEq(ok(g), true, 'two stops of 2.5 s with a walk between');
  still(g, 1000);
  assertEq(ok(g), false, 'but 3.5 s in one go fails');
});

test('loud: a noisemaker in the pack fails it with its own reason', () => {
  const g = loudRun(4);
  g.eval(`P.weapons.push({type:'noisemaker',name:'NOISEMAKER'});`);
  still(g, 50);
  assertEq(ok(g), false);
  assertEq(g.eval('contractWhy(contractById("loud"))'), 'YOU CARRIED A NOISEMAKER');
});

test('untouched and light foot: the reasons name the room', () => {
  const g = createGame({ seed: 5 });
  g.eval('initGame();');
  assertEq(g.eval('contractWhy(contractById("untouched"))'), 'NO TRAP ROOM WAS CLEARED');
  g.eval(`_runTrapLog=[{n:'PITFALL',k:'pitfall',clean:false,hurt:false}];`);
  assertEq(g.eval('contractWhy(contractById("untouched"))'), 'A MISTAKE IN PITFALL');
  g.eval(`_runTrapLog=[{n:'HALLWAY OF BLADES',k:'blades',clean:false,hurt:true}];`);
  assertEq(g.eval('contractWhy(contractById("untouched"))'), 'HURT IN HALLWAY OF BLADES');
  assertEq(g.eval('contractWhy(contractById("pacifist"))'), '', 'other contracts say nothing');
});

test('untouched: the log is filled by a real room, kept in the run save and shown on the win screen', () => {
  const g = createGame({ seed: 6 });
  g.eval(`HEAVY_DOOR_CHANCE=0; tier=3; totalRuns=100; pendingContracts=['untouched']; initGame(); phase='PLAY';`);
  const room = g.eval('(()=>{ const t=trapRooms.find(x=>x.job==="treasure"); if(!t) return null; t.cleared=true; trapRoomsTick(16); return t.kind; })()');
  if (room) {
    assertEq(g.eval('_runTrapLog.length'), 1);
    assertEq(g.eval('_runTrapLog[0].k'), room);
    assertEq(g.eval('JSON.parse(JSON.stringify(_runTrapLog))[0].n.length>0'), true);
  }
  const SRC = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/ctl:_runTrapLog/.test(SRC) && /_runTrapLog=Array\.isArray\(data\.ctl\)/.test(SRC), 'saved and restored');
  assert(/\$\{r\.why\}/.test(SRC), 'shown under the failed contract');
});

test('untouched: every kind of trap room can pay it, the timing rooms when he was not hurt', () => {
  const g = createGame({ seed: 7 });
  g.eval('initGame();');
  for (const k of ['blades', 'hinge_door', 'rolling_stone', 'fire_vents', 'statues', 'runes']) {
    assertEq(g.eval(`trapRoomClean({kind:'${k}',st:{}})`), true, k + ' unhurt');
    assertEq(g.eval(`trapRoomClean({kind:'${k}',st:{},hurt:1})`), false, k + ' hurt');
  }
  assertEq(g.eval('contractById("untouched").desc'), 'Clear a trap room without one mistake');
  assertEq(g.eval('trapRoomClean({kind:"pitfall",st:{tiles:[{k:4}]}})'), false, 'a broken tile is still a mistake');
});

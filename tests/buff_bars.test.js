'use strict';
// buff_bars.test.js: a timed bar shows only while its job runs, and on a phone the buff chips sit in the
// message strip under the map, never over the thumb buttons. Chapter UI_SCALE (Buff and hold bars).
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');
function rig(seed) { const g = createGame({ seed }); g.eval('totalRuns=5; initGame(); phase="PLAY"; P.alive=true; enemies.length=0;'); return g; }
const chips = g => g.eval('document.getElementById("powerupBar").children.length');

test('buffs: the last buff to run out empties the bar (it used to stay up)', () => {
  const g = rig(21);
  g.eval('activePowerups.push({type:"speed",timeLeft:400,totalTime:400}); updatePowerupBar();'); assertEq(chips(g), 1);
  for (let i = 0; i < 40; i++) g.tick(16);
  assertEq(g.eval('activePowerups.length'), 0); assertEq(chips(g), 0, 'the bar is empty once the buff is gone');
});

test('buffs: haste and shadow each leave when their time is up, and one after the other', () => {
  const g = rig(22);
  g.eval('activePowerups.push({type:"speed",timeLeft:300,totalTime:300},{type:"shadow",timeLeft:900,totalTime:900}); updatePowerupBar();'); assertEq(chips(g), 2);
  for (let i = 0; i < 30; i++) g.tick(16); assertEq(chips(g), 1, 'haste gone, shadow still up');
  for (let i = 0; i < 50; i++) g.tick(16); assertEq(chips(g), 0, 'both gone');
  for (const t of ['speed', 'shadow']) {
    g.eval(`activePowerups.push({type:"${t}",timeLeft:200,totalTime:200}); updatePowerupBar();`);
    for (let i = 0; i < 30; i++) g.tick(16); assertEq(chips(g), 0, t + ' leaves');
  }
});

test('buffs: a bar left up by anything (a death, a win, a stale redraw) is cleared by the next frame', () => {
  const g = rig(23);
  g.eval('activePowerups.push({type:"speed",timeLeft:99999,totalTime:99999}); updatePowerupBar();'); assertEq(chips(g), 1);
  g.eval('phase="DEAD";'); g.tick(50); assertEq(chips(g), 0, 'nothing shows outside play');
  g.eval('phase="PLAY";'); g.tick(50); assertEq(chips(g), 1, 'and it is back when play is');
  g.eval('document.getElementById("powerupBar").innerHTML="<div class=puSlot></div><div class=puSlot></div><div class=puSlot></div>";'); g.tick(50);
  assertEq(chips(g), 1, 'a stale bar is redrawn to the buffs there are');
});

test('hold bars: defuse, camouflage, dig and the stun bar show only while their job runs', () => {
  const g = rig(24);
  const shown = id => g.eval(`document.getElementById("${id}").style.display`) === 'block';
  g.eval('for(const id of ["defuseWrap","hideWrap","digWrap","stunWrap"]) document.getElementById(id).style.display="block";'); g.tick(50);
  for (const id of ['defuseWrap', 'hideWrap', 'digWrap']) assert(!shown(id), id + ' is hidden when nothing is being held');
  g.eval('defusing=true; hidingMine=true; digging=true; syncHudBars();'); // (the real jobs cancel themselves with nothing to hold on to: ask the sync alone)
  for (const id of ['defuseWrap', 'hideWrap', 'digWrap']) assert(shown(id), id + ' shows while it runs');
  g.eval('defusing=false; hidingMine=false; digging=false; doorOpening={}; syncHudBars();'); assert(shown('digWrap'), 'opening a door shows the dig bar'); g.eval('doorOpening=null; syncHudBars();'); assert(!shown('digWrap'));
  g.eval('defusing=true; hidingMine=true; digging=true; document.getElementById("stunWrap").style.display="block"; phase="DEAD";'); g.tick(50);
  for (const id of ['defuseWrap', 'hideWrap', 'digWrap', 'stunWrap']) assert(!shown(id), id + ' is hidden when the run is over');
});

test('buffs: on a phone the chips live in the message strip under the map, small, and the strip lets them sit beside a hold box', () => {
  assert(/for\(const id of \['tutBar','tipBar','stunWrap','defuseWrap','hideWrap','digWrap','toast','powerupBar'\]\)/.test(SRC), 'moved into the strip');
  assert(/html\.ph #powerupBar[^{]*\{position:static;/.test(SRC), 'static in the strip');
  assert(/html\.ph #msgStrip\{[^}]*flex-direction:row;flex-wrap:wrap;/.test(SRC), 'the strip wraps so the chips sit beside a hold box');
  assert(/html\.ph #powerupBar:empty\{display:none;\}/.test(SRC), 'no gap left when there are none');
  assert(!/[\u2014\u2013]/.test(fs.readFileSync(__filename, 'utf8')), 'no dashes in the test');
});

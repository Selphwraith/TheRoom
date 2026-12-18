'use strict';
// escape_pay.test.js: a win pays an escape fee (70 gold at Tier I, scaled by the tier), the piles on the map pay 70 percent,
// the fee counts as gold earned so Sprinter scales it, and it is paid only in the normal game. Chapter GOLD (Escape pay).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
function rig(seed, tierN) { const g = createGame({ seed }); g.eval(`totalRuns=1; tier=${tierN || 1}; initGame();`); return g; }
const reportGold = g => g.eval('gold');

test('escape fee: 70, 90, 105, 125, 140 at Tier I to V, rounded to 5', () => {
  const got = [1, 2, 3, 4, 5].map(t => { const g = rig(40 + t, t); return g.eval('escapeFee()'); });
  assertEq(got.join(), '70,90,105,125,140');
});

test('escape fee: none in the Daily, Hunter, versus, the tutorial, Endless or Ironman', () => {
  for (const m of ['dailyMode', 'hunterMode', 'vsMode', 'tutorialMode', 'endlessMode', 'ironmanMode']) {
    const g = rig(50); g.eval(`${m}=true`);
    assertEq(g.eval('escapeFee()'), 0, m + ' pays no fee');
    assertEq(g.eval('escapePayOn()'), false, m + ' keeps full piles');
  }
});

test('piles: a normal game pays 70 percent of the old pile, in steps of 5 and never under 5', () => {
  const g = rig(51);
  const old = new Set([5, 5, 10, 10, 10, 15, 15, 20, 20, 25, 25, 30, 35, 40, 50, 60, 75, 90, 120, 150]);
  const allowed = new Set([...old].map(v => Math.max(5, Math.round(v * 0.7 / 5) * 5)));
  const bad = g.eval(`(function(){ const ok=new Set(${JSON.stringify([...allowed])}); for(let i=0;i<600;i++){ const a=goldAmount(i%2===0); if(!ok.has(a)) return a; } return null; })()`);
  assertEq(bad, null);
  const top = g.eval('Math.max(...Array.from({length:600},(_,i)=>goldAmount(i%2===0)))'); assert(top <= 105, 'the biggest pile is 105, not 150');
});

test('piles: the Daily keeps the full piles', () => {
  const g = rig(52); g.eval('dailyMode=true');
  const top = g.eval('Math.max(...Array.from({length:800},(_,i)=>goldAmount(i%2===0)))'); assert(top > 105, 'full piles still reach 120 or 150 (got ' + top + ')');
});

test('a win past everything pays the fee alone, and the win screen says so', () => {
  const g = rig(53); g.clearEnemies(); g.eval('items.length=0; gold=0;'); g.walkToExit();
  assertEq(g.eval('phase'), 'WIN'); assertEq(reportGold(g), 70, 'the fee, nothing else');
  assertEq(g.eval('_runGoldEarned'), 70, 'it counts as gold earned this run');
  assert(/ESCAPE \+70/.test(g.eval('document.getElementById("ov").innerHTML')), 'ESCAPE +70 line on the win screen');
});

test('the fee is for the tier just played, even when this win steps the tier up', () => {
  const g = rig(54, 1); g.eval('totalRuns=4;'); g.clearEnemies(); g.eval('items.length=0; gold=0;'); g.walkToExit();
  assertEq(g.eval('tier'), 2, 'run 5 steps up to Tier II'); assertEq(reportGold(g), 70, 'still the Tier I fee');
});

test('Sprinter scales the fee: a Tier I run past everything pays 70 + 28', () => {
  const g = createGame({ seed: 55 }); g.eval(`pendingContracts=['sprinter']; totalRuns=1; initGame();`);
  g.clearEnemies(); g.eval('items.length=0; gold=0; _contractReport=[];');
  const mult = g.eval('runContracts[0].mult'); g.walkToExit();
  assertEq(g.eval('phase'), 'WIN');
  const pay = g.eval('_contractReport[0].pay');
  assert(g.eval('_contractReport[0].ok'), 'a quick walk satisfies Sprinter');
  assertEq(pay, Math.round(70 * (mult - 1)), 'the contract scales the fee');
  assertEq(reportGold(g), 70 + pay);
});

test('no fee in the Daily: a win there pays no gold at all', () => {
  const g = createGame({ seed: 56 }); assertEq(g.eval('startDailyRun()'), true);
  g.clearEnemies(); g.eval('items.length=0; gold=0;'); g.walkToExit();
  assertEq(reportGold(g), 0);
});

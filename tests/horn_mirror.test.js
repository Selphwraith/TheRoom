'use strict';
// horn_mirror.test.js: the Listening Horn (far Minotaur steps) and the Magic Mirror (next run's lineup)
// docs/HORNFALL_MASTER.md (STEALTH_DESIGN) (LISTENING HORN) and docs/HORNFALL_MASTER.md (MAGIC_MIRROR_DESIGN)
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function climber(seed, runs, tierN, storage) {
  const g = createGame({ seed, storage });
  g.eval('totalRuns=' + runs + '; tier=' + tierN + '; gold=1000; dailyMode=false;');
  return g;
}
const TEXT = '(function w(el){ let s=String(el.textContent||"")+" "+String(el._innerHTML||""); for(const c of (el.children||[])) s+=" "+w(c); return s; })';
const item = id => 'SHOP_ITEMS.find(i=>i.id==="' + id + '")';

test('horn: a step at 14 tiles or closer is exactly as loud as without it', () => {
  const g = createGame({ seed: 1 });
  for (let dist = 0; dist <= 14; dist += 0.5) {
    const a = g.eval('minoStepVol(' + dist + ',false)'), b = g.eval('minoStepVol(' + dist + ',true)');
    assertEq(b.vol, a.vol, 'same at ' + dist); assert(!b.far, 'not the far tail at ' + dist);
  }
});

test('horn: past 16 tiles the step carries on faint and muffled, fades to nothing at the range, and never gets louder with distance', () => {
  const g = createGame({ seed: 1 });
  assertEq(g.eval('minoStepVol(20,false).vol'), 0, 'silent past 16 without the horn');
  const v20 = g.eval('minoStepVol(20,true)');
  assert(v20.far && v20.vol > 0.04 && v20.vol < 0.15, 'faint at 20: ' + v20.vol);
  assert(v20.cut > 400 && v20.cut < 1500, 'muffled: ' + v20.cut);
  assert(g.eval('minoStepVol(28,true).cut') < v20.cut, 'more muffled farther off');
  assertEq(g.eval('minoStepVol(HORN_RANGE,true).vol'), 0, 'gone at the range');
  assertEq(g.eval('minoStepVol(40,true).vol'), 0);
  let last = 2;
  for (let dist = 0; dist <= 32; dist += 0.25) { const v = g.eval('minoStepVol(' + dist + ',true).vol'); assert(v <= last + 1e-9, 'never louder farther off, at ' + dist); last = v; }
});

test('horn: a far step lights an edge dot only with the horn, only past the normal range, and SOUND DOTS turns it off', () => {
  const g = createGame({ seed: 2 }); g.eval('initGame()'); g.eval('phase="PLAY"; P.r=5;P.c=5;');
  g.eval('playMinoStep(5,25)');
  assertEq(g.eval('_hornDots.length'), 0, 'no horn, no dot');
  g.eval('P.perks.horn=true; playMinoStep(5,25)');
  assertEq(g.eval('_hornDots.length'), 1, 'one dot for a step 20 tiles off');
  g.eval('playMinoStep(5,10)');
  assertEq(g.eval('_hornDots.length'), 1, 'a near step is heard as ever and shows no dot');
  g.eval('playMinoStep(5,45)');
  assertEq(g.eval('_hornDots.length'), 1, 'a step past the range is not heard');
  g.eval('SETTINGS.hornDots=false; playMinoStep(5,25)');
  assertEq(g.eval('_hornDots.length'), 1, 'dots off');
  g.eval('SETTINGS.hornDots=true; hunterMode=true; playMinoStep(5,25); hunterMode=false;');
  assertEq(g.eval('_hornDots.length'), 1, 'not in Hunter Mode');
});

test('horn: the dot sits on the screen edge toward the step, and fades away', () => {
  const g = createGame({ seed: 3 }); g.eval('initGame()'); g.eval('phase="PLAY"; P.perks.horn=true; P.r=10;P.c=10;P.rx=tx(10);P.ry=ty(10);');
  const q = g.eval('hornDotPos({r:10,c:35},400,800)');
  assert(q.x > 370 && Math.abs(q.y - 400) < 2, 'due right: ' + q.x + ',' + q.y);
  const u = g.eval('hornDotPos({r:1,c:10},400,800)');
  assert(u.y < 40 && Math.abs(u.x - 200) < 2, 'due up');
  g.clearEnemies();
  g.eval('playMinoStep(10,32)'); assertEq(g.eval('_hornDots.length'), 1);
  for (let t = 0; t < 700; t += 16) g.tick(16);
  assertEq(g.eval('_hornDots.filter(o=>performance.now()-o.t<HORN_DOT_MS).length'), 0, 'gone after half a second');
});

test('horn: it is in the shop at 200 gold and is carried as a perk for one run', () => {
  const g = climber(4, 8, 2);
  assertEq(g.eval(item('horn') + '.cost'), 200);
  g.eval('openShop(); buyPerk(' + item('horn') + ')');
  assertEq(g.eval('gold'), 800); assert(g.eval('pendingPerks.horn'));
  g.eval('closeShop()');
  assert(g.eval('hornOn()'), 'on this run');
  g.eval('initGame()');
  assert(!g.eval('hornOn()'), 'gone the next run');
});

test('mirror: what it shows is what the next run places, tiers I to V', () => {
  for (let tierN = 1; tierN <= 5; tierN++) for (let s = 0; s < 8; s++) {
    const g = climber(100 + tierN * 10 + s, 22, tierN);
    g.eval('openShop(); buyPerk(' + item('mirror') + ')');
    const shown = g.eval('mirrorLineup()');
    assertEq(shown.length, g.eval('TIERS[' + tierN + '].minos'), 'count at tier ' + tierN);
    g.eval('closeShop()');
    assertEq(JSON.stringify(g.eval('enemies.map(e=>e.variant)')), JSON.stringify(shown), 'tier ' + tierN + ' seed ' + s);
  }
});

test('mirror: with the Twin and the Hound the count and the kinds still match', () => {
  for (let s = 0; s < 8; s++) {
    const g = climber(300 + s, 40, 5);
    g.eval('_pressureForced=[{id:"twin",s:' + (1 + s % 2) + '},{id:"hounds",s:1}]');
    g.eval('openShop(); buyPerk(' + item('mirror') + ')');
    const shown = g.eval('mirrorLineup()');
    assertEq(shown.length, 4 + 1 + s % 2, 'the Twin extra is counted');
    assert(g.eval('mirrorLineup().some(houndFit)'), 'one the Hound can be');
    g.eval('closeShop()');
    assertEq(JSON.stringify(g.eval('enemies.map(e=>e.variant)')), JSON.stringify(shown), 'seed ' + s);
  }
});

test('mirror: costs 60 once, is not rolled twice, and other purchases or leaving without buying do not change it', () => {
  const g = climber(5, 22, 3);
  g.eval('openShop(); buyPerk(' + item('mirror') + ')');
  assertEq(g.eval('gold'), 940);
  const shown = JSON.stringify(g.eval('mirrorLineup()'));
  g.eval('buyPerk(' + item('mirror') + ')');
  assertEq(g.eval('gold'), 940, 'not charged twice');
  for (let i = 0; i < 20; i++) assertEq(JSON.stringify(g.eval('mirrorRoll()')), shown, 'never rolled again');
  g.eval('buyPerk(' + item('compass') + '); openShop(true);');
  assertEq(JSON.stringify(g.eval('mirrorLineup()')), shown);
  assert(!g.eval('pendingPerks.mirror'), 'not a carried perk');
  g.eval('pendingPerks={};pendingLoadout=[];pendingContracts=[];closeShop();'); // LEAVE WITHOUT BUYING
  assertEq(JSON.stringify(g.eval('enemies.map(e=>e.variant)')), shown);
});

test('mirror: the lineup lasts across closing the game at the merchant', () => {
  const g = climber(6, 22, 4);
  g.eval('openShop(); buyPerk(' + item('mirror') + ')');
  const shown = JSON.stringify(g.eval('mirrorLineup()'));
  const saved = JSON.stringify(g.eval('getActiveProfile().nextLineup'));
  assert(String(g.storage.getItem(g.eval('PROFILES_KEY'))).includes('"nextLineup"'), 'written to the profile store');
  const g2 = climber(999, 22, 4);
  g2.eval('getActiveProfile().nextLineup=' + saved);
  assertEq(JSON.stringify(g2.eval('mirrorLineup()')), shown, 'the same after a reload');
  g2.eval('openShop()');
  assert(g2.eval('document.getElementById("shopMirror").style.display') !== 'none', 'the row shows again');
});

test('mirror: the lineup is used once; a later run rolls afresh, and a stale one is ignored', () => {
  const g = climber(7, 22, 4);
  g.eval('openShop(); buyPerk(' + item('mirror') + '); closeShop();');
  assert(!g.eval('getActiveProfile().nextLineup'), 'used up by the run');
  assertEq(g.eval('mirrorLineup()'), null);
  g.eval('getActiveProfile().nextLineup={runs:3,tier:1,ids:["blind"]}');
  assertEq(g.eval('mirrorLineup()'), null, 'one from another escape count is not shown');
  g.eval('initGame()');
  assertEq(g.eval('enemies.length'), 3, 'and not used');
});

test('mirror: the row names each kind once with a count and its line; nothing shows before buying', () => {
  const g = climber(8, 22, 4);
  g.eval('openShop()');
  assertEq(g.eval('document.getElementById("shopMirror").style.display'), 'none');
  const rows = g.eval('mirrorRows(["classic","blind","classic"])');
  assertEq(rows.length, 2); assertEq(rows[0].n, 2); assertEq(rows[1].name, g.eval('VARIANTS.blind.name'));
  g.eval('buyPerk(' + item('mirror') + ')');
  const txt = g.eval(TEXT + '(document.getElementById("shopMirror"))');
  assert(/NEXT RUN: 3 MINOTAURS/.test(txt), txt);
  for (const v of g.eval('mirrorLineup()')) assert(txt.includes(g.eval('VARIANTS["' + v + '"].name')), 'names ' + v);
});

test('mirror: not sold before 5 escapes, nor in the Daily, Hunter Mode or the tutorial', () => {
  const g = climber(9, 4, 1);
  assert(!g.eval('mirrorAllowed()'));
  g.eval('openShop()');
  assert(!/MAGIC MIRROR/.test(g.eval(TEXT + '(document.getElementById("shopGrid"))')), 'no card');
  g.eval('buyPerk(' + item('mirror') + ')');
  assertEq(g.eval('gold'), 1000, 'cannot be bought');
  g.eval('totalRuns=5'); assert(g.eval('mirrorAllowed()'));
  for (const m of ['dailyMode', 'hunterMode', 'tutorialMode', 'endlessMode']) { g.eval(m + '=true'); assert(!g.eval('mirrorAllowed()'), m); g.eval(m + '=false'); }
  g.eval('openShop()');
  assert(/MAGIC MIRROR/.test(g.eval(TEXT + '(document.getElementById("shopGrid"))')));
});

'use strict';
// retry.test.js: a death costs a fee and nothing else that was paid for (docs/HORNFALL_MASTER.md (RETRY_DESIGN)).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const click = (g, id) => g.document.getElementById(id).dispatch('click');
const ovHTML = g => g.document.getElementById('ov').innerHTML;
const bag = g => g.eval(`JSON.stringify(items.filter(i=>i.type!=='exitkey').map(i=>i.type+':'+(i.amount||0)).concat(powerupItems.map(p=>'pu:'+p.type)).sort())`);
function start(g, goldAmt) { g.eval(`gold=${goldAmt}; syncProfileFromGame(); saveProfiles();`); }

test('retry: perks bought are kept through a death, the fee is 50 a tier and is taken when the retry starts', () => {
  const g = createGame({ seed: 501 });
  start(g, 1000);
  g.eval(`openShop(); buyPerk(SHOP_ITEMS.find(i=>i.id==='extraHP')); buyPerk(SHOP_ITEMS.find(i=>i.id==='wideFog')); closeShop();`);
  assert(g.eval('P.perks.extraHP&&P.perks.wideFog'), 'the run has them');
  const before = g.eval('gold');
  g.eval(`showOverlay('dead','test')`);
  assertEq(g.eval('gold'), before, 'nothing is taken at the death itself');
  assert(g.eval('pendingPerks.extraHP===true&&pendingPerks.wideFog===true'), 'back in hand');
  assert(g.eval('!!getActiveProfile().retry&&getActiveProfile().shopPending.perks.extraHP===true'), 'and saved on the profile');
  assert(/TRY AGAIN \(-50 /.test(ovHTML(g)), 'the button shows the price');
  assert(/YOU KEEP YOUR PERKS/.test(ovHTML(g)) && !/NO PROGRESS LOST/.test(ovHTML(g)), 'the old line is gone');
  g.eval('initGame()');
  assertEq(g.eval('gold'), before - 50, 'Tier I: 50');
  assert(g.eval('P.perks.extraHP&&P.perks.wideFog'), 'the retry has the perks');
  assertEq(g.eval('getActiveProfile().retry===undefined'), true, 'the retry is used up');
  g.eval(`showOverlay('dead','again'); initGame();`);
  assertEq(g.eval('gold'), before - 100, 'every death costs');
  assert(g.eval('P.perks.extraHP'), 'and still keeps them');
});

test('retry: the fee grows by tier, never takes more than the purse, and is free with none', () => {
  const g = createGame({ seed: 502 });
  for (const [tier, have, left] of [[1, 500, 450], [2, 500, 400], [3, 500, 350], [4, 500, 300], [5, 500, 250], [3, 100, 0], [5, 0, 0]]) {
    g.eval(`tier=${tier}; gold=${have}; initGame(); showOverlay('dead','x');`);
    assertEq(g.eval('retryFee()'), Math.min(have, 50 * tier), 'fee at tier ' + tier);
    if (have === 0) assert(/TRY AGAIN \(FREE\)/.test(ovHTML(g)), 'free when broke');
    g.eval('initGame()');
    assertEq(g.eval('gold'), left, 'purse after, tier ' + tier + ' with ' + have);
  }
});

test('retry: stash picks come back to the stash, stay picked, and are carried again', () => {
  const g = createGame({ seed: 503 });
  g.eval(`getActiveProfile().stash=['bow','knife',{t:'stunbow',sl:2}]; pendingLoadout=[0,2]; initGame();`);
  assertEq(g.eval('getActiveProfile().stash.length'), 1, 'taken out for the run');
  g.eval(`P.weapons.find(w=>w.type==='stunbow')._shotsLeft=0; showOverlay('dead','x');`);
  assertEq(g.eval(`JSON.stringify(getActiveProfile().stash)`), JSON.stringify(['knife', 'bow', { t: 'stunbow', sl: 2 }]), 'back as they were');
  assertEq(g.eval('JSON.stringify(pendingLoadout)'), '[1,2]', 'and still picked');
  g.eval('initGame()');
  assertEq(g.eval(`P.weapons.filter(w=>w._kit).map(w=>w.type).sort().join()`), 'bow,stunbow');
  assertEq(g.eval('getActiveProfile().stash.length'), 1);
});

test('retry: weapons found are banked on a death, weapons a perk gave are not, and a full stash takes no more', () => {
  const g = createGame({ seed: 504 });
  g.eval(`gold=900; pendingPerks={stunbow:true}; initGame(); P.weapons.push({r:-1,c:-1,type:'xbow',def:WEAPONS.xbow}); P.weapons.push({r:-1,c:-1,type:'knife',def:WEAPONS.knife}); showOverlay('dead','x');`);
  assertEq(g.eval(`JSON.stringify(getActiveProfile().stash)`), JSON.stringify(['xbow', 'knife']), 'the finds, not the perk bow');
  assert(/2 FOUND ITEMS STASHED/.test(ovHTML(g)), 'the screen says so');
  g.eval(`getActiveProfile().stash=new Array(9).fill('knife'); initGame(); P.weapons.push({r:-1,c:-1,type:'bow',def:WEAPONS.bow}); P.weapons.push({r:-1,c:-1,type:'bow',def:WEAPONS.bow}); showOverlay('dead','x');`);
  assertEq(g.eval('getActiveProfile().stash.length'), 10, 'ten at most');
});

test('retry: the new maze holds exactly what was left on the old one, on floor, and the key is fresh', () => {
  for (const seed of [511, 512, 513, 514, 515, 516, 517, 518]) {
    const g = createGame({ seed });
    g.eval(`tier=${1 + seed % 5}; totalRuns=${seed % 2 ? 12 : 0}; initGame();`);
    const oldGrid = g.eval(`grid.map(r=>r.join('')).join('|')`);
    // he takes three things and a power-up
    g.eval(`for(let k=0;k<3;k++){ const i=items.findIndex(x=>x.type!=='exitkey'); if(i>=0) items.splice(i,1); } powerupItems.splice(0,1);`);
    const left = bag(g);
    const nLeft = JSON.parse(left).length;
    g.eval(`showOverlay('dead','x'); initGame();`);
    assertEq(bag(g), left, 'same loot, seed ' + seed);
    assert(g.eval(`grid.map(r=>r.join('')).join('|')`) !== oldGrid, 'a new maze');
    assert(g.eval(`items.every(i=>grid[i.r][i.c]!==WALL)&&powerupItems.every(i=>grid[i.r][i.c]!==WALL)`), 'all on floor');
    assert(g.eval(`(function(){ const s=new Set(); for(const i of items.concat(powerupItems)){ const k=i.r*COLS+i.c; if(s.has(k)) return false; s.add(k);} return true; })()`), 'one thing a tile');
    assertEq(g.eval(`items.filter(i=>i.type==='exitkey').length`), g.eval('exitLocked?1:0'), 'the key belongs to the new maze');
    // a second death deals what is left of the second maze
    g.eval(`{ const i=items.findIndex(x=>x.type==='gold'); if(i>=0) items.splice(i,1); }`);
    const left2 = bag(g);
    assert(JSON.parse(left2).length <= nLeft, 'never more than before');
    g.eval(`showOverlay('dead','y'); initGame();`);
    assertEq(bag(g), left2, 'second retry, seed ' + seed);
  }
});

test('retry: a looted map stays looted (nothing left means an empty maze)', () => {
  const g = createGame({ seed: 520 });
  g.eval(`initGame(); items=items.filter(i=>i.type==='exitkey'); powerupItems=[]; showOverlay('dead','x'); initGame();`);
  assertEq(bag(g), '[]');
});

test('retry: a win ends it: no fee after, a fresh maze of fresh loot, and nothing carried', () => {
  const g = createGame({ seed: 521 });
  g.eval(`gold=500; pendingPerks={extraHP:true}; initGame(); showOverlay('dead','x'); initGame();`);
  assertEq(g.eval('gold'), 450);
  g.eval(`showOverlay('win')`);
  assertEq(g.eval('getActiveProfile().retry===undefined&&_runKit===null'), true);
  const gNow = g.eval('gold');
  g.eval(`pendingPerks={}; initGame();`);
  assertEq(g.eval('gold'), gNow, 'no fee');
  assert(!g.eval('P.perks.extraHP'), 'the perk was for the run that was won');
  assert(JSON.parse(bag(g)).length > 5, 'fresh loot');
});

test('retry: accepted challenges are kept, and the merchant shows the same pair with them picked and the perks bought', () => {
  const g = createGame({ seed: 522 });
  g.eval(`gold=800; openShop(); buyPerk(SHOP_ITEMS.find(i=>i.id==='compass'));`);
  const offers = g.eval('JSON.stringify(_offeredContracts)');
  const id = JSON.parse(offers)[0];
  g.eval(`pendingContracts.push('${id}'); closeShop();`);
  assertEq(g.eval('runContracts.map(c=>c.id).join()'), id);
  g.eval(`showOverlay('dead','x')`);
  click(g, 'btnShopDeath');
  assertEq(g.eval('phase'), 'SHOP');
  assertEq(g.eval('JSON.stringify(_offeredContracts)'), offers, 'same pair');
  assertEq(g.eval('JSON.stringify(pendingContracts)'), JSON.stringify([id]), 'still accepted');
  assert(g.eval('pendingPerks.compass===true'), 'still bought (drawn green)');
  const gBefore = g.eval('gold');
  click(g, 'shopSkip');
  assertEq(g.eval('gold'), gBefore - 50, 'the fee, by way of the merchant');
  assert(g.eval('P.perks.compass'), 'SKIP SHOP on a retry keeps what is carried');
  assertEq(g.eval('runContracts.map(c=>c.id).join()'), id);
});

test('retry: SKIP SHOP after a win still throws the visit away', () => {
  const g = createGame({ seed: 523 });
  g.eval(`gold=800; openShop(); buyPerk(SHOP_ITEMS.find(i=>i.id==='compass'));`);
  click(g, 'shopSkip');
  assert(!g.eval('P.perks.compass'));
});

test('retry: quit to title from the death screen, CONTINUE, and it is all at the merchant', () => {
  const g = createGame({ seed: 524 });
  g.eval(`gold=800; getActiveProfile().stash=['bow']; pendingLoadout=[0]; pendingPerks={extraHP:true}; initGame(); showOverlay('dead','x'); quitToTitleAfterRun();`);
  assertEq(g.eval('JSON.stringify(pendingPerks)'), '{}', 'memory is emptied');
  g.eval('enterFromTitle()');
  assertEq(g.eval('phase'), 'SHOP');
  assert(g.eval('pendingPerks.extraHP===true'), 'perk back');
  assertEq(g.eval('JSON.stringify(pendingLoadout)'), '[0]', 'pick back');
  g.eval('closeShop()');
  assertEq(g.eval('gold'), 750);
  assert(g.eval(`P.perks.extraHP&&P.weapons.some(w=>w.type==='bow')`));
});

test('retry: a suspended run that is resumed pays no fee and still knows what it was started with', () => {
  const g = createGame({ seed: 525 });
  g.eval(`gold=600; getActiveProfile().stash=['bow']; pendingLoadout=[0]; pendingPerks={extraHP:true}; initGame(); phase='PLAY'; saveRunState(true); _runKit=null; restoreRun();`);
  assertEq(g.eval('gold'), 600, 'no fee');
  assert(g.eval(`_runKit&&_runKit.perks.extraHP===true&&_runKit.picks[0]==='bow'`), 'the kit came back from the save');
  assert(g.eval(`P.weapons.find(w=>w.type==='bow')._kit===true`), 'and the carried bow is still marked');
  g.eval(`showOverlay('dead','x')`);
  assert(g.eval(`pendingPerks.extraHP===true&&getActiveProfile().stash[0]==='bow'`), 'so the death gives it all back');
});

test('retry: not in the Daily, and another mode does not use it up', () => {
  const g = createGame({ seed: 526 });
  g.eval(`gold=500; pendingPerks={extraHP:true}; initGame(); showOverlay('dead','x'); dailyMode=true; _dailyDate='2026-12-18'; pendingPerks={}; initGame();`);
  assertEq(g.eval('gold'), 500, 'the Daily charges nothing');
  assert(g.eval('!!getActiveProfile().retry&&getActiveProfile().shopPending.perks.extraHP===true'), 'the retry waits on the profile');
  assertEq(g.eval('_runKit'), null);
  g.eval(`dailyMode=false; _dailyDate=null; enterFromTitle(); closeShop();`);
  assertEq(g.eval('gold'), 450);
  assert(g.eval('P.perks.extraHP'));
});

test('retry: a new game wipes it', () => {
  const g = createGame({ seed: 527 });
  g.eval(`gold=500; initGame(); showOverlay('dead','x'); clearProgress();`);
  assertEq(g.eval('getActiveProfile().retry===undefined'), true);
});

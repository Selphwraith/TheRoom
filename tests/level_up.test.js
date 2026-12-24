'use strict';
// level_up.test.js: LEVEL_UP_DESIGN. The pace, the smaller and more numerous upgrades, Quartermaster,
// old saves doubled once, and the KEPT box in the stash.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

const max = g => g.eval(`PERM_PERKS.forEach(p=>{permPerks[p.id]=p.maxStacks;})`);
const near = (a, b, m) => assert(Math.abs(a - b) < 1e-6, m + ': expected ' + b + ', got ' + a);

test('a level up every 2 escapes', () => {
  const g = createGame({ seed: 800 });
  assertEq(g.eval('JSON.stringify([0,1,2,3,4,5,6].map(levelUpAt))'), '[false,false,true,false,true,false,true]');
});

test('each maxed upgrade does what the table says, 46 stacks in all', () => {
  const g = createGame({ seed: 801 });
  assertEq(g.eval('PERM_PERKS.reduce((n,p)=>n+p.maxStacks,0)'), 46);
  max(g);
  near(g.eval('permSpeedMult()'), 1.30, 'speed');
  near(g.eval('permFogBonus()'), 2.25, 'sight');
  near(g.eval('permStunMult()'), 1.45, 'stun');
  near(g.eval('permRangeBonus()'), 1.44, 'range');
  near(g.eval('permSteadyMult()'), 0.34, 'defuse');
  near(g.eval('permMaxHP()'), 3, 'vitality unchanged');
  near(g.eval('getPermStack("goldMagnet")*0.075'), 0.45, 'gold');
  near(g.eval('stamMax(ME)'), (g.eval('RUN.SECS') + 4.5) * 1000, 'run');
  assertEq(g.eval('stashBring()'), 4);
  g.eval('dailyMode=true'); assertEq(g.eval('stashBring()'), 2); near(g.eval('permSpeedMult()'), 1, 'daily');
});

test('a profile from before is doubled once, not twice; a new one is left alone', () => {
  const storage = makeStorage();
  storage.setItem('labyrinth_profiles', JSON.stringify([{ id: 'p1', playerName: 'A', profileName: 'A', totalRuns: 9, tier: 2, score: 1, highScore: 1,
    permPerks: { swiftness: 3, vitality: 4, precision: 2, nimble: 1 } }]));
  storage.setItem('labyrinth_active_profile', 'p1');
  const read = g => g.eval(`JSON.stringify(['swiftness','vitality','precision','nimble','clarity'].map(getPermStack))`);
  const g = createGame({ seed: 802, storage });
  g.eval('applyProfileToGame()');
  assertEq(read(g), '[6,4,4,2,0]');
  const again = createGame({ seed: 803, storage });
  again.eval('applyProfileToGame()');
  assertEq(read(again), '[6,4,4,2,0]');
  assertEq(createGame({ seed: 804 }).eval(`defaultProfile('B','B').perkV`), 2);
});

const shop = (g, stash) => g.eval(`(function(){ const p=getActiveProfile(); p.stash=${JSON.stringify(stash)}; pendingLoadout=[]; openShop(); })()`);
const tiles = (g, grid) => g.eval(`document.getElementById('${grid}').children`);
const button = (wrap, label) => wrap.children.find(c => String(c.textContent).startsWith(label));

test('Quartermaster: 2, 3 or 4 may be picked and no more', () => {
  for (const [stacks, n] of [[0, 2], [1, 3], [2, 4]]) {
    const g = createGame({ seed: 805 });
    g.eval(`permPerks.quartermaster=${stacks}`);
    shop(g, ['knife', 'club', 'torch', 'bow', 'xbow']);
    for (let i = 0; i < 5; i++) tiles(g, 'stashGrid')[i].children[0].dispatch('click');
    assertEq(g.eval('pendingLoadout.length'), n, 'stacks ' + stacks);
  }
});

test('a kept item: its own row, no SELL, survives a restart, can still be brought, and UNKEEP gives SELL back', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 806, storage });
  shop(g, ['knife', { t: 'stunxbow', sl: 7 }]);
  assert(button(tiles(g, 'stashGrid')[1], 'SELL'), 'SELL before');
  button(tiles(g, 'stashGrid')[1], 'KEEP').dispatch('click');
  assertEq(tiles(g, 'keptGrid').length, 1); assertEq(tiles(g, 'stashGrid').length, 1);
  assert(!button(tiles(g, 'keptGrid')[0], 'SELL'), 'no SELL on a kept item');
  const h = createGame({ seed: 807, storage });
  assertEq(h.eval('JSON.stringify(getActiveProfile().stash[1])'), JSON.stringify({ t: 'stunxbow', sl: 7, k: 1 }));
  h.eval('pendingLoadout=[]; openShop()');
  tiles(h, 'keptGrid')[0].children[0].dispatch('click');
  assertEq(h.eval('JSON.stringify(pendingLoadout)'), '[1]');
  button(tiles(h, 'keptGrid')[0], 'UNKEEP').dispatch('click');
  assertEq(tiles(h, 'keptGrid').length, 0);
  assert(button(tiles(h, 'stashGrid')[1], 'SELL'), 'SELL again');
});

test('a kept item carried into a run comes back kept: on the escape, after a death, and across a suspended run', () => {
  const storage = makeStorage();
  const bring = seed => { const g = createGame({ seed, storage }); g.eval(`getActiveProfile().stash=[{t:'knife',k:1},'club']; pendingLoadout=[0]; initGame(); phase='PLAY';`); return g; };
  const kept = g => g.eval(`JSON.stringify(getActiveProfile().stash.filter(stashKept))`);
  const g = bring(808);
  assertEq(g.eval(`P.weapons.filter(w=>w._kept).length`), 1);
  g.eval(`saveRunState(true)`);
  const h = createGame({ seed: 809, storage }); h.eval('restoreRun()');
  assertEq(h.eval(`P.weapons.filter(w=>w._kept).length`), 1, 'the suspended run');
  h.eval(`showOverlay('win')`);
  assertEq(kept(h), JSON.stringify([{ t: 'knife', k: 1 }]), 'the escape');
  const d = bring(810);
  d.eval(`retryOnDeath()`);
  assertEq(kept(d), JSON.stringify([{ t: 'knife', k: 1 }]), 'the death');
});

test('a swipe that starts on SELL sells nothing', () => {
  const g = createGame({ seed: 811 });
  shop(g, ['knife']);
  const sell = button(tiles(g, 'stashGrid')[0], 'SELL');
  sell.dispatch('touchstart', { touches: [{ clientX: 10, clientY: 10 }] });
  sell.dispatch('touchend', { changedTouches: [{ clientX: 10, clientY: 90 }] });
  assertEq(g.eval('getActiveProfile().stash.length'), 1);
});

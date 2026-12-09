'use strict';
// runmods_hud.test.js: the HUD lists the challenges (contracts) and buffs (shop perks)
// accepted for this map, and nothing when there are none.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

// the stub DOM keeps innerHTML as a string, so read the chips back out of it
const chips = g => (g.eval(`document.getElementById('runMods').innerHTML`).match(/<span class="([^"]+)">([^<]*)<\/span>/g) || [])
  .map(x => x.replace(/<span class="([^"]+)">([^<]*)<\/span>/, '$1|$2'));
const shown = g => g.eval(`document.getElementById('runMods').style.display||'none'`);

test('run mods HUD: empty and hidden on a plain run', () => {
  const g = createGame({ seed: 90 });
  g.eval('initGame()');
  assertEq(shown(g), 'none');
  assertEq(chips(g).length, 0);
});

test('run mods HUD: accepted contracts show as challenges, shop perks as buffs', () => {
  const g = createGame({ seed: 91 });
  g.eval(`pendingContracts=['pacifist','tombraider']; pendingPerks={startSpeed:true,compass:true}`);
  g.eval('initGame()');
  assertEq(shown(g), 'flex');
  const c = chips(g);
  assertEq(c.length, 4);
  assert(c.some(x => /^rmChip ch\|.*PACIFIST/.test(x)), 'Pacifist chip: ' + c.join(' ; '));
  assert(c.some(x => /^rmChip ch\|.*TOMB RAIDER/.test(x)), 'Tomb Raider chip');
  assert(c.some(x => /^rmChip bf\|.*FLEET FOOT/.test(x)), 'Fleet Foot chip');
  assert(c.some(x => /^rmChip bf\|.*HUNTER'S EYE/.test(x)), "Hunter's Eye chip");
  assert(c.every(x => !/[–—]/.test(x)), 'no dashes in the labels');
});

test('run mods HUD: cleared on the next run, and a pickaxe found mid-run appears', () => {
  const g = createGame({ seed: 92 });
  g.eval(`pendingContracts=['loud']; pendingPerks={wideFog:true}`);
  g.eval('initGame()');
  assertEq(chips(g).length, 2);
  g.eval('initGame()'); // the next map: nothing was accepted
  assertEq(chips(g).length, 0); assertEq(shown(g), 'none');
  g.eval('P.perks.pickaxe=true; renderRunMods()');
  assert(chips(g).some(x => /PICKAXE/.test(x)), 'the pickaxe chip appears');
});

test('run mods HUD: a suspended run restores its chips', () => {
  const storage = makeStorage();
  const g = createGame({ seed: 93, storage });
  g.eval(`pendingContracts=['sprinter']; pendingPerks={extraHP:true}`);
  g.eval('initGame()');
  const before = chips(g).join(';');
  assert(before.includes('SPRINTER') && before.includes('IRON SKIN'), before);
  g.eval('saveRunState(true)');
  const g2 = createGame({ seed: 999, storage });
  assertEq(g2.eval('hasRunSave()'), true);
  g2.eval('restoreRun()');
  assertEq(chips(g2).join(';'), before);
});

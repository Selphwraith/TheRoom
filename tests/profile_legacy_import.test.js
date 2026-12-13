'use strict';
// profile_legacy_import.test.js: the old single save (labyrinth_save) is imported once, into the
// profile the game made for it, and never into a profile the player made.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

const OLD = { score: 750, totalRuns: 4, tier: 1, highScore: 750, permPerks: {} };
const mk = (name) => `(function(){ const p=defaultProfile(${JSON.stringify(name)},${JSON.stringify(name)}); p.permPerks=Object.fromEntries(PERM_PERKS.map(pk=>[pk.id,0])); profiles=profiles.filter(d=>!isPristineDefaultProfile(d)); profiles.push(p); saveProfiles(); selectProfile(p.id); return p.id; })()`;
const nums = (g) => g.eval('JSON.stringify([totalRuns,score,highScore])');

test('a new account is not given another profile\'s runs from the old save slot', () => {
  const storage = makeStorage();
  const g1 = createGame({ seed: 1, storage });
  g1.eval(mk('TESTER'));
  storage.setItem('labyrinth_save', JSON.stringify(OLD)); // left behind by an earlier profile
  // relaunch (and again): the lone profile has no wins, which used to trigger the import
  for (let i = 0; i < 2; i++) {
    const g = createGame({ seed: 2 + i, storage });
    assertEq(nums(g), '[0,0,0]', 'launch ' + (i + 1));
    assertEq(g.eval('getActiveProfile().profileName'), 'TESTER');
  }
});

test('a real old save still comes into the default profile, once', () => {
  const storage = makeStorage();
  storage.setItem('labyrinth_save', JSON.stringify(OLD)); // from before profiles existed; no profile list yet
  const g1 = createGame({ seed: 3, storage });
  assertEq(nums(g1), '[4,750,750]', 'imported on the first launch');
  assertEq(g1.eval('getActiveProfile().profileName'), 'HERO');
  // the player clears the climb (new game) and relaunches: the old slot must not come back
  g1.eval('clearProgress()');
  storage.setItem('labyrinth_save', JSON.stringify(OLD));
  const g2 = createGame({ seed: 4, storage });
  assertEq(nums(g2), '[0,0,0]', 'not imported a second time');
});

test('a profile with wins is never overwritten by the old save', () => {
  const storage = makeStorage();
  const g1 = createGame({ seed: 5, storage });
  g1.eval(mk('VETERAN'));
  g1.eval('totalRuns=2;score=300;highScore=300;syncProfileFromGame();saveProfiles()');
  storage.setItem('labyrinth_save', JSON.stringify(OLD));
  const g2 = createGame({ seed: 6, storage });
  assertEq(nums(g2), '[2,300,300]');
});

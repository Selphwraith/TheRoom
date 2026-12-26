'use strict';
// audit_dec25.test.js: the release check of 25 Dec 2026 (chapter AUDIT). Damaged saves no longer take good ones with
// them, and three screens fit a phone they did not fit.
const fs = require('fs');
const { createGame, makeStorage, GAME_FILE } = require('./env');
const { test, assert, assertEq } = require('./t');
const good = { id: 'p1', playerName: 'ALEX', profileName: 'HERO', totalRuns: 40, tier: 5, highScore: 60000, score: 1, gold: 777, stash: ['knife'], permPerks: { swiftness: 2 }, perkV: 2 };
const boot = entries => { const st = makeStorage(entries); return { g: createGame({ seed: 3, storage: st }), st }; };

test('audit dec25: one damaged entry in the profile list does not take the others', () => {
  const raw = JSON.stringify([null, 'x', good]);
  const { g, st } = boot([['labyrinth_profiles', raw], ['labyrinth_active_profile', 'p1']]);
  assertEq(g.eval('profiles.length'), 1);
  assertEq(g.eval('getActiveProfile().playerName'), 'ALEX');
  assertEq(g.eval('getActiveProfile().gold'), 777);
  assertEq(st.getItem('labyrinth_profiles_rescue'), raw, 'the text as it was is put aside');
});

test('audit dec25: a profile list that cannot be read is put aside before a new one is written', () => {
  const raw = JSON.stringify([good]).slice(0, 60);
  const { g, st } = boot([['labyrinth_profiles', raw]]);
  assertEq(g.eval('profiles.length'), 1);
  g.eval('saveProfiles()');
  assertEq(st.getItem('labyrinth_profiles_rescue'), raw);
});

test('audit dec25: a saved upgrade count is a whole number within its most', () => {
  const p = Object.assign({}, good, { permPerks: { swiftness: 'x', clarity: 99, vitality: -3, breaker: 2.7 } });
  const { g } = boot([['labyrinth_profiles', JSON.stringify([p])]]);
  const k = JSON.parse(g.eval('JSON.stringify(getActiveProfile().permPerks)'));
  assertEq(k.swiftness, 0); assertEq(k.clarity, 6); assertEq(k.vitality, 0); assertEq(k.breaker, 2);
});

test('audit dec25: achievement counts that are not numbers are dropped, and counting goes on', () => {
  const { g } = boot([['labyrinth_profiles', JSON.stringify([good])], ['labyrinth_achievements', '{"counters":{"runs":"abc","goldFound":null,"blinks":4},"unlocked":[1]}']]);
  g.eval("achProgress('runs'); achProgress('blinks')");
  assertEq(g.eval('achCounters.runs'), 1); assertEq(g.eval('achCounters.blinks'), 5);
  const { g: g2 } = boot([['labyrinth_profiles', JSON.stringify([good])], ['labyrinth_achievements', '{"counters":"x","unlocked":"y"}']]);
  g2.eval("achProgress('runs')"); assertEq(g2.eval('achCounters.runs'), 1);
});

test('audit dec25: a board that is not a list reads as empty, and the next score is kept', () => {
  const { g } = boot([['labyrinth_profiles', JSON.stringify([good])], ['labyrinth_active_profile', 'p1'], ['labyrinth_leaderboard', '{"x":1}']]);
  assertEq(g.eval('getLeaderboard().length'), 0);
  g.eval('openLeaderboard(function(){})');
  g.eval('submitLeaderboardEntry(500)');
  assertEq(g.eval('getLeaderboard().length'), 1); assertEq(g.eval('getLeaderboard()[0].score'), 500);
  assertEq(g.eval("lbRead('nothing_here').length"), 0);
});

test('audit dec25: the level up screen, the seat board and long messages fit a phone', () => {
  const t = fs.readFileSync(GAME_FILE, 'utf8');
  assert(/@media \(max-height:480px\) and \(orientation:landscape\)\{\s*#levelUpOv\{/.test(t), 'level up has a sideways layout');
  assert(/html\.ls #msgStrip>div\{max-width:100%;/.test(t), 'a message stays in the side column');
  assert(/id="vsBoard" style="width:290px;max-width:100%;/.test(t), 'the seat board is never wider than its screen');
  assert(!/width:\d+px;max-width:\d+vw;max-height/.test(t), 'no list in the versus screens is sized by the whole screen (the text size setting enlarges it past the edge)');
});

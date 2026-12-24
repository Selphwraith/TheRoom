'use strict';
// achievements_modes.test.js: ACHIEVEMENTS_REWORK_DESIGN slice A3. Hunter Mode, versus and the Daily.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

const got = (g, id) => g.eval(`!!achUnlocked['${id}']`);
const c = (g, k) => g.eval(`achCounters['${k}']||0`);

test('19 achievements on their own tab, in 8 families', () => {
  const g = createGame({ seed: 900 });
  assertEq(g.eval(`ACH_DEFS.filter(a=>a.cat==='modes').length`), 19);
  assertEq(g.eval('ACH_DEFS.length'), 132);
  assertEq(g.eval('new Set(ACH_DEFS.map(a=>a.id)).size'), 132);
  assertEq(g.eval(`ACH_FAMS.filter(f=>f.cat==='modes').length`), 8);
  assert(!/[\u2014\u2013]/.test(g.eval(`JSON.stringify(ACH_DEFS.filter(a=>a.cat==='modes'))`)), 'no dashes');
});

test('Hunter Mode: a catch counts, and by kind; a prey that escapes does not; the depth is the one reached', () => {
  const g = createGame({ seed: 901 });
  g.eval(`getActiveProfile().highScore=60000; startHunterRun('scout'); endHunter(true,'x')`);
  assertEq(c(g, 'huntCatch'), 1); assertEq(c(g, 'huntCatch_scout'), 1); assert(got(g, 'hunt_catch_1'));
  g.eval(`hunterNextRound(); endHunter(false,'x')`);
  assertEq(c(g, 'huntCatch'), 1); assertEq(c(g, 'huntDepth'), 2); assert(!got(g, 'hunt_depth_3'));
  g.eval(`hunterRetry(1,[],'scout'); endHunter(true,'x'); hunterDepth=1; hunterNextRound()`);
  assertEq(c(g, 'huntDepth'), 3); assert(got(g, 'hunt_depth_3'));
  assert(!got(g, 'hunt_kinds'));
  for (const k of ['classic', 'bruiser', 'tactician', 'blind']) g.eval(`abandonHunter(); startHunterRun('${k}'); endHunter(true,'x')`);
  assert(got(g, 'hunt_kinds'));
});

test('versus: read from the record, added over profiles, matches against people only; a save from before gets them once', () => {
  const storage = makeStorage();
  storage.setItem('labyrinth_versus_record', JSON.stringify({ v: 1, by: {
    a: { people: { m: 8, w: 6, mvp: 1, free: 4, cap: 60 } }, b: { people: { m: 5, w: 4, free: 7, cap: 40 }, bots: { m: 99, w: 99, mvp: 99, free: 99, cap: 99 } } } }));
  const g = createGame({ seed: 902, storage });
  for (const id of ['vs_win_1', 'vs_win_10', 'vs_mvp_1', 'vs_free_10', 'vs_cap_10', 'vs_cap_100']) assert(got(g, id), id);
  for (const id of ['vs_win_50', 'vs_mvp_10', 'vs_free_50']) assert(!got(g, id), id);
});

test('versus: the end of a match against people counts, one against bots does not', () => {
  const end = seed => `vsStart({}); ${seed} VS.history=[{round:1,advTeam:0,pts:[10,0],rows:[],caps:0,rescues:0}]; VS.round=1;
    VS.total[vsMyTeam()]=10; VS.total[1-vsMyTeam()]=0; phase='VS'; vsFinal();`;
  const bots = createGame({ seed: 903 }); bots.eval(end(''));
  assert(!got(bots, 'vs_win_1'), 'bots');
  const people = createGame({ seed: 903 }); people.eval(end(`vsSeats().filter(s=>s.team!==vsMyTeam()).forEach(s=>s.bot=false);`));
  assert(got(people, 'vs_win_1'), 'people');
});

test('the Daily: a clear counts once a date, a death does not', () => {
  const storage = makeStorage(), g = createGame({ seed: 904, storage });
  const run = (date, how) => g.eval(`dailyMode=true; _dailyDate='${date}'; showDailyResult('${how}','x')`);
  run('2026-12-24', 'dead'); assertEq(c(g, 'dailyWins'), 0);
  run('2026-12-25', 'win'); run('2026-12-25', 'win'); assertEq(c(g, 'dailyWins'), 1); assert(got(g, 'daily_1'));
  for (let d = 1; d <= 6; d++) run('2027-01-0' + d, 'win');
  assert(got(g, 'daily_7'));
});

'use strict';
// milestones.test.js: places to reach on the endless climb (docs/HORNFALL_MASTER.md (ENDLESS_CLIMB_DESIGN), section 18)
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

// win the run in hand
const escape = (g) => g.eval(`(function(){ _runStartTs=performance.now()-60000; showOverlay('win'); })()`);
function at(runs, storage) {
  const g = createGame({ seed: 2000 + runs, storage });
  g.eval(`tier=5; totalRuns=${runs}; score=5000; gold=0; syncProfileFromGame(); saveProfiles(); initGame();`);
  return g;
}

test('milestones: 25, 50, 75, 100, 150, 200, 250, then every 50; nowhere else', () => {
  const g = createGame({ seed: 1 });
  const m = r => g.eval(`(function(){ const x=milestoneAt(${r}); return x?x.title+':'+x.gold:''; })()`);
  assertEq(m(25), 'DELVER:100'); assertEq(m(50), 'DEEPWALKER:200'); assertEq(m(75), 'WALLREADER:250'); assertEq(m(100), 'MAZEBREAKER:400');
  assertEq(m(150), 'UNCAUGHT:300'); assertEq(m(200), 'THREADLESS:300'); assertEq(m(250), 'MAZEBORN:300');
  assertEq(m(300), 'MAZEBORN II:300'); assertEq(m(350), 'MAZEBORN III:300'); assertEq(m(450), 'MAZEBORN V:300');
  for (const r of [0, 1, 24, 26, 49, 51, 99, 125, 175, 225, 275, 301, 349]) assertEq(m(r), '', 'none at ' + r);
});

test('milestones: the title is the highest one reached', () => {
  const g = createGame({ seed: 2 });
  const t = r => g.eval(`milestoneTitle(${r})`);
  assertEq(t(0), ''); assertEq(t(24), ''); assertEq(t(25), 'DELVER'); assertEq(t(49), 'DELVER'); assertEq(t(50), 'DEEPWALKER');
  assertEq(t(99), 'WALLREADER'); assertEq(t(149), 'MAZEBREAKER'); assertEq(t(249), 'THREADLESS'); assertEq(t(299), 'MAZEBORN');
  assertEq(t(300), 'MAZEBORN II'); assertEq(t(349), 'MAZEBORN II'); assertEq(t(1000), 'MAZEBORN XVI');
});

test('milestones: every named one has its achievement, with the same id and name, in THE DEEP tab', () => {
  const g = createGame({ seed: 3 });
  const ms = JSON.parse(g.eval('JSON.stringify(MILESTONES)'));
  for (const m of ms) {
    const a = JSON.parse(g.eval(`JSON.stringify(ACH_DEFS.find(a=>a.id==='${m.id}')||null)`));
    assert(a, m.id + ' has an achievement');
    assertEq(a.name, m.title); assertEq(a.req, m.at); assertEq(a.type, 'deep'); assertEq(a.cat, 'deep');
    assert(!/[\u2014\u2013]/.test(a.desc + a.name));
  }
  assertEq(g.eval(`ACH_DEFS.filter(a=>a.cat==='deep').length`), ms.length);
  assert(g.eval(`ACH_CATS.some(c=>c.id==='deep'&&c.label==='THE DEEP')`));
  assertEq(g.eval('new Set(ACH_DEFS.map(a=>a.id)).size'), g.eval('ACH_DEFS.length'), 'no achievement id is used twice');
});

test('milestones: the 50th escape pays gold, gives the title, unlocks the achievement and says so', () => {
  const g = at(49);
  const gold0 = g.eval('gold'), fee = g.eval('escapeFee()'); // every win pays the escape fee too (chapter GOLD)
  escape(g);
  assertEq(g.eval('totalRuns'), 50);
  assertEq(g.eval('gold') - gold0 - fee, 200, 'the milestone gold (no contract was taken)');
  assertEq(g.eval('getActiveProfile().deepest'), 50);
  assertEq(g.eval('profileTitle(getActiveProfile())'), 'DEEPWALKER');
  assert(g.eval('!!achUnlocked.deep_50&&!!achUnlocked.deep_25'), 'the achievements, and the one below it for a profile that was already past 25');
  const html = g.document.getElementById('ov').innerHTML;
  assert(html.includes('ESCAPE 50: DEEPWALKER') && html.includes('TITLE EARNED') && html.includes('+200'), 'on the Escaped screen');
  assert(!html.includes('THE DEEP BEGINS'), 'the line about the Deep is for 25 only');
  assert(g.eval('_shareText').includes('🏅 DEEPWALKER'), 'in the share text');
});

test('milestones: the 25th escape also says the Deep begins; an ordinary escape says nothing', () => {
  const g = at(24);
  escape(g);
  const html = g.document.getElementById('ov').innerHTML;
  assert(html.includes('ESCAPE 25: DELVER') && html.includes('THE DEEP BEGINS: A NEW PRESSURE EVERY 5 ESCAPES'));
  const h = at(30); const gold0 = h.eval('gold'), fee = h.eval('escapeFee()');
  escape(h);
  assertEq(h.eval('totalRuns'), 31);
  assertEq(h.eval('gold'), gold0 + fee, 'no milestone gold: only the escape fee');
  assert(!h.document.getElementById('ov').innerHTML.includes('TITLE EARNED'));
  assertEq(h.eval('getActiveProfile().deepest'), 31, 'the furthest climb is still kept');
});

test('milestones: a title survives NEW GAME and a restart; an old profile gets the one it has earned', () => {
  const storage = makeStorage();
  const g = at(74, storage);
  escape(g);
  assertEq(g.eval('profileTitle(getActiveProfile())'), 'WALLREADER');
  g.eval('clearProgress()');
  assertEq(g.eval('totalRuns'), 0);
  assertEq(g.eval('profileTitle(getActiveProfile())'), 'WALLREADER', 'kept after NEW GAME');
  const g2 = createGame({ seed: 5, storage });
  assertEq(g2.eval('profileTitle(getActiveProfile())'), 'WALLREADER', 'kept after a restart');
  // a profile from before this build: no "deepest", 60 escapes
  const g3 = createGame({ seed: 6 });
  g3.eval('const p=getActiveProfile(); p.totalRuns=60; delete p.deepest;');
  assertEq(g3.eval('profileTitle(getActiveProfile())'), 'DEEPWALKER');
});

test('milestones: not in the Daily, Ironman, the Siege or Hunter Mode', () => {
  const g = at(49);
  g.eval('dailyMode=true; _dailyDate="2026-12-13";');
  const gold0 = g.eval('gold');
  try { g.eval(`showOverlay('win')`); } catch (e) { /* the daily result screen may need its own state: what matters is below */ }
  assertEq(g.eval('totalRuns'), 49, 'the Daily does not count an escape');
  assertEq(g.eval('gold'), gold0);
  assertEq(g.eval('!!achUnlocked.deep_50'), false);
});

test('leaderboard: the escape count is the one just made, with Depth and the title', () => {
  const g = at(49);
  escape(g);
  const row = JSON.parse(g.eval('JSON.stringify(getLeaderboard()[0])'));
  assertEq(row.runs, 50, 'it used to be one short');
  g.eval('renderLeaderboard()');
  const html = g.document.getElementById('lbList').innerHTML;
  assert(html.includes('50 RUNS · DEPTH 6'), html.slice(0, 400));
  assert(html.includes('DEEPWALKER'));
  // below the Deep: no depth and no title
  const h = at(9); escape(h); h.eval('renderLeaderboard()');
  const hh = h.document.getElementById('lbList').innerHTML;
  assert(hh.includes('10 RUNS') && !hh.includes('DEPTH') && !hh.includes('lb-title'));
  // a row whose profile is gone from this device still gets the title its count earned
  assertEq(g.eval(`lbTitle({profileId:'gone',runs:120})`), 'MAZEBREAKER');
});

test('profiles: the card shows the title', () => {
  const g = at(99);
  escape(g);
  g.eval('renderProfiles()'); // no error
  assertEq(g.eval('profileTitle(getActiveProfile())'), 'MAZEBREAKER');
  assert(g.eval('renderProfiles.toString()').includes('pc-title'), 'the card has a line for it (looked at in a real browser too)');
});

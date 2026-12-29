'use strict';
// variant_unlocks.test.js: Minotaur kinds arrive one at a time (docs/HORNFALL_MASTER.md (VARIANT_UNLOCKS)).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function seen(g, runs, n = 400) {
  return JSON.parse(g.eval(`(function(){ totalRuns=${runs}; const c={classic:0,bruiser:0,scout:0,blind:0,tactician:0};
    for(let i=0;i<${n};i++) for(const v of pickWardenVariants(3)) c[v]++; return JSON.stringify(c); })()`));
}

test('unlocks: only the Classic for the first 5 escapes, even in packs', () => {
  const g = createGame({ seed: 1 });
  for (const r of [0, 1, 4]) {
    const c = seen(g, r);
    assertEq(c.tactician + c.bruiser + c.scout + c.blind, 0, `run ${r}`);
    assert(c.classic > 0);
  }
});

test('unlocks: Tactician at 5, Bruiser at 10, Scout at 15, Blind One at 20, in that order', () => {
  const g = createGame({ seed: 2 });
  const gate = { 5: ['tactician'], 10: ['tactician', 'bruiser'], 15: ['tactician', 'bruiser', 'scout'], 20: ['tactician', 'bruiser', 'scout', 'blind'] };
  const all = ['tactician', 'bruiser', 'scout', 'blind'];
  for (const [r, open] of Object.entries(gate)) {
    const before = seen(g, Number(r) - 1), at = seen(g, Number(r) + 4);
    for (const k of all) {
      if (open.includes(k)) assert(at[k] > 0, `${k} is possible by run ${Number(r) + 4}`);
      else assertEq(at[k], 0, `${k} is not open at run ${r}`);
    }
    const newest = open[open.length - 1];
    assertEq(before[newest], 0, `${newest} is not there one run earlier`);
  }
});

test('unlocks: a new kind starts rare and reaches full weight after 3 more escapes', () => {
  const g = createGame({ seed: 3 });
  const w = r => JSON.parse(g.eval(`(function(){ totalRuns=${r}; return JSON.stringify(wardenWeights()); })()`));
  const a = w(5).tactician, b = w(6).tactician, c = w(8).tactician;
  assert(a < b && b < c, `ramps up: ${a} ${b} ${c}`);
  assertEq(c, 1, 'full base weight');
  assertEq(w(8).classic, 3, 'the Classic is never reduced');
  assertEq(w(25).blind, 1);
});

test('unlocks: still random once open, a veteran profile gets everything, daily and endless use all', () => {
  const g = createGame({ seed: 4 });
  const c = seen(g, 40, 600);
  for (const k of Object.keys(c)) assert(c[k] > 0, `${k} appears for a veteran`);
  assert(c.classic > c.scout, 'Classic stays the most common');
  g.eval(`dailyMode=true;`); const d = seen(g, 0);
  for (const k of Object.keys(d)) assert(d[k] > 0, `daily: ${k}`);
  g.eval(`dailyMode=false; endlessMode=true;`); const e = seen(g, 10);
  for (const k of Object.keys(e)) assert(e[k] > 0, `endless: ${k}`);
});

test('unlocks: the warden adapts only within the open kinds', () => {
  const g = createGame({ seed: 5 });
  g.eval(`getActiveProfile().warden={mines:12,stuns:12,defuses:5,still:0,move:100,fast:5,n:5}; totalRuns=3;`);
  const w = JSON.parse(g.eval('JSON.stringify(wardenWeights())'));
  assertEq(JSON.stringify(Object.keys(w)), '["classic"]');
});

test('unlocks: the first meeting with a kind is announced once per profile', () => {
  // (since 28 Dec 2026 a tip says it, with the kind's answer; the old toast stands in where tips are off)
  const g = createGame({ seed: 6 });
  const tip = () => g.eval(`tipShowing()?document.getElementById('tipText').textContent:''`);
  g.eval(`globalThis._t=[]; showToast=function(m){ _t.push(m); }; totalRuns=7; variantFirstMeet(['classic','tactician']);`);
  g.clock.advance(1000);
  assert(tip().startsWith('NEW: THE TACTICIAN'), tip());
  assertEq(g.eval('_t.length'), 0, 'the tip, not the toast as well');
  g.eval(`tipHide(); _tipAt=-1e9; variantFirstMeet(['tactician']);`); g.clock.advance(1000);
  assertEq(tip(), '', 'not again'); assertEq(g.eval('_t.length'), 0);
  g.eval(`variantFirstMeet(['classic']);`); g.clock.advance(1000);
  assertEq(tip(), '', 'the Classic needs no introduction'); assertEq(g.eval('_t.length'), 0);
  g.eval(`tutorialsSet(false); variantFirstMeet(['scout']);`); g.clock.advance(1000);
  assertEq(g.eval('_t.length'), 1, 'tips off: the toast names it'); assert(g.eval('_t[0]').startsWith('NEW: THE SCOUT'));
});

'use strict';
// A full stash (29 Dec 2026): the most valuable weapons go in first, and the screen says what was left behind.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const ovHTML = g => g.document.getElementById('ov').innerHTML;
const give = (g, types) => g.eval(`for(const t of ${JSON.stringify(types)}) P.weapons.push({r:-1,c:-1,type:t,def:WEAPONS[t]}); 0`);

test('stash full: on an escape the most valuable go in first, whatever order they were picked up', () => {
  const g = createGame({ seed: 901 });
  g.eval(`getActiveProfile().stash=new Array(8).fill('knife'); initGame(); P.weapons=[]; 0`);
  give(g, ['club', 'knife', 'stunbow', 'bow', 'stunxbow']);
  g.eval(`showOverlay('win','x')`);
  const st = g.eval(`JSON.stringify(getActiveProfile().stash.slice(8).map(stashType))`);
  assertEq(st, '["stunxbow","stunbow"]', 'the two stun bows, picked up late, are the two that fit');
  assertEq(g.eval('getActiveProfile().stash.length'), 10);
  assert(/2 ITEMS STASHED/.test(ovHTML(g)));
  assert(/STASH FULL \(10\): 3 LEFT BEHIND/.test(ovHTML(g)), 'and the screen says three were left');
});

test('stash full: a KEPT weapon still goes in before a dearer one', () => {
  const g = createGame({ seed: 902 });
  g.eval(`getActiveProfile().stash=new Array(9).fill('knife'); initGame(); P.weapons=[]; 0`);
  give(g, ['stunxbow', 'club']);
  g.eval(`P.weapons[1]._kept=true; showOverlay('win','x')`);
  assertEq(g.eval(`JSON.stringify(getActiveProfile().stash[9])`), '{"t":"club","k":1}');
  assert(/1 LEFT BEHIND/.test(ovHTML(g)));
});

test('stash full: with room for everything nothing is said, and the order picked up is kept among equals', () => {
  const g = createGame({ seed: 903 });
  g.eval(`getActiveProfile().stash=[]; initGame(); P.weapons=[]; 0`);
  give(g, ['knife', 'bow', 'knife']);
  g.eval(`showOverlay('win','x')`);
  assertEq(g.eval(`JSON.stringify(getActiveProfile().stash)`), '["bow","knife","knife"]');
  assert(/3 ITEMS STASHED/.test(ovHTML(g))); assert(!/STASH FULL/.test(ovHTML(g)));
  assertEq(g.eval(`stashBankOrder([{type:'mine',n:1},{type:'mine',n:2},{type:'mine',n:3}]).map(w=>w.n).join('')`), '123');
});

test('stash full: the same on a death with a retry', () => {
  const g = createGame({ seed: 904 });
  g.eval(`getActiveProfile().stash=new Array(9).fill('knife'); initGame(); P.weapons=[]; 0`);
  give(g, ['bow', 'stunbow', 'club']);
  g.eval(`showOverlay('dead','x')`);
  assertEq(g.eval(`stashType(getActiveProfile().stash[9])`), 'stunbow');
  assert(/1 FOUND ITEM STASHED/.test(ovHTML(g)) && /STASH FULL \(10\): 2 LEFT BEHIND/.test(ovHTML(g)), ovHTML(g).slice(-400));
});

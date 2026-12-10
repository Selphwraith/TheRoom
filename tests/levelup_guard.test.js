'use strict';
// levelup_guard.test.js: the level up screen only moves on when an upgrade is selected and confirmed.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function open(seed) {
  const g = createGame({ seed });
  g.eval(`globalThis._done=0; globalThis._before=JSON.stringify(permPerks); openLevelUp(()=>{ _done++; });`);
  return g;
}
const cardCount = g => g.eval(`document.getElementById('levelUpCards').children.length`);

test('level up: Confirm with nothing selected stays on the page and says so', () => {
  const g = open(1);
  assert(cardCount(g) >= 3, 'there are upgrades to choose from');
  g.eval(`document.getElementById('levelUpGo').onclick({preventDefault(){},stopPropagation(){}})`);
  assertEq(g.eval('_done'), 0, 'did not continue');
  assertEq(g.eval(`document.getElementById('levelUpOv').style.display`), 'flex', 'still showing');
  assertEq(g.eval(`document.getElementById('levelUpMsg').textContent`), 'CHOOSE AN UPGRADE FIRST');
  assertEq(g.eval('JSON.stringify(permPerks)'), g.eval('_before'), 'nothing was added');
});

test('level up: touchend on a card or the button (what a swipe ends with) never picks or continues', () => {
  const g = open(2);
  g.eval(`for(const c of document.getElementById('levelUpCards').children) c.dispatch('touchend');
    document.getElementById('levelUpGo').dispatch('touchend');`);
  assertEq(g.eval('_done'), 0);
  assertEq(g.eval('JSON.stringify(permPerks)'), g.eval('_before'));
  assertEq(g.eval('levelUpSelected'), null, 'and nothing got selected');
});

test('level up: tapping a card only selects it; Confirm then applies that one upgrade once', () => {
  const g = open(3);
  g.eval(`document.getElementById('levelUpCards').children[1].dispatch('click')`);
  assertEq(g.eval('_done'), 0, 'a tap on a card does not continue');
  assertEq(g.eval('JSON.stringify(permPerks)'), g.eval('_before'), 'and gives nothing yet');
  const sel = g.eval('levelUpSelected');
  assert(sel, 'it is selected');
  // choosing another card moves the selection
  g.eval(`document.getElementById('levelUpCards').children[2].dispatch('click')`);
  assert(g.eval('levelUpSelected') !== sel, 'the selection moved');
  const id = g.eval('levelUpSelected');
  g.eval(`document.getElementById('levelUpGo').onclick({preventDefault(){},stopPropagation(){}})`);
  assertEq(g.eval('_done'), 1, 'continued once');
  assertEq(g.eval(`permPerks['${id}']`), 1, 'the selected upgrade, once');
  assertEq(g.eval(`Object.keys(permPerks).filter(k=>permPerks[k]>0).length`), 1, 'and only that one');
  assertEq(g.eval(`document.getElementById('levelUpOv').style.display`), 'none');
});

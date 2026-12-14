'use strict';
// steps_even.test.js: the player's footsteps come once per stride of ground covered, evenly, not once per tile edge crossed
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function rig(seed) {
  const g = createGame({ seed }); g.eval('initGame()');
  g.eval('phase="PLAY"; P.alive=true; window.__steps=[]; playStep=function(){ window.__steps.push(performance.now()); };');
  g.eval('pwk=function(){return true;}'); // open floor: only the beat is under test
  g.eval('P.rx=tx(10);P.ry=ty(10);P.r=10;P.c=10;');
  return g;
}
function walk(g, ms, keys) {
  g.eval(`for(const k of ${JSON.stringify(keys)}) KEYS[k]=true;`);
  for (let t = 0; t < ms; t += 16) g.tick(16);
  g.eval(`for(const k of ${JSON.stringify(keys)}) KEYS[k]=false;`);
}
function gaps(a) { const o = []; for (let i = 1; i < a.length; i++) o.push(a[i] - a[i - 1]); return o; }

test('steps: a straight walk steps evenly, about one a tile', () => {
  const g = rig(1);
  walk(g, 3000, ['d']);
  const s = g.eval('window.__steps'), d = gaps(s);
  assert(s.length >= 10 && s.length <= 14, 'about 12 steps in 3 s, got ' + s.length);
  assert(Math.max(...d) - Math.min(...d) < 40, 'gaps even: ' + d.map(Math.round).join(','));
});

test('steps: a diagonal walk is as even as a straight one (no double tap at tile corners)', () => {
  const g = rig(2);
  walk(g, 3000, ['d', 's']);
  const d = gaps(g.eval('window.__steps'));
  assert(d.length >= 8, 'walked');
  assert(Math.min(...d) > 150, 'no steps bunched together: ' + d.map(Math.round).join(','));
  assert(Math.max(...d) - Math.min(...d) < 40, 'gaps even: ' + d.map(Math.round).join(','));
});

test('steps: wobbling across a tile edge, or pushing on a wall, makes no extra steps', () => {
  const g = rig(3);
  g.eval('P.rx=tx(10)+T/2-1;');
  for (let i = 0; i < 40; i++) walk(g, 16, [i % 2 ? 'a' : 'd']); // back and forth over the edge
  assert(g.eval('window.__steps.length') <= 3, 'steps follow ground covered (2.7 tiles), not edges crossed (about 40 before): ' + g.eval('window.__steps.length'));
  assert(gaps(g.eval('window.__steps')).every(x => x > 150), 'and none bunched');
  const g2 = rig(4);
  g2.eval('pwk=function(){return false;}');
  walk(g2, 1500, ['d']);
  assertEq(g2.eval('window.__steps.length'), 0);
});

test('steps: a speed boost never taps faster than the minimum gap', () => {
  const g = rig(5);
  g.eval('activePowerups.push({type:"speed",ms:99999,max:99999});');
  walk(g, 2000, ['d']);
  const d = gaps(g.eval('window.__steps'));
  assert(d.length >= 8, 'walked');
  assert(Math.min(...d) >= g.eval('STEP_MIN_GAP_MS') - 20, 'min gap kept: ' + d.map(Math.round).join(','));
});

test('steps: setting off gives the first step soon, and standing still gives none', () => {
  const g = rig(6);
  walk(g, 400, ['d']);
  assert(g.eval('window.__steps.length') >= 1, 'first step within 400 ms');
  const n = g.eval('window.__steps.length');
  for (let i = 0; i < 60; i++) g.tick(16);
  assertEq(g.eval('window.__steps.length'), n);
});

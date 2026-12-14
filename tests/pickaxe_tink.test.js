'use strict';
// pickaxe_tink.test.js: digging with the pickaxe rings a tink every swing, until the wall breaks or he lets go
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function rig(seed) {
  const g = createGame({ seed }); g.eval('initGame()');
  g.eval('phase="PLAY"; P.alive=true; P.perks=P.perks||{}; P.perks.pickaxe=true;');
  // a wall one tile to his right, well inside the maze
  g.eval('P.r=10;P.c=10;P.rx=tx(10);P.ry=ty(10);P.dir="right"; grid[10][11]=WALL; grid[10][10]=FLOOR;');
  g.eval('window.__tinks=[]; const _o=playSoundAt; playSoundAt=function(n,v,pv,r,c,md,bp){ if(n==="pickaxe_tink") window.__tinks.push([performance.now(),bp]); return _o.apply(this,arguments); };');
  return g;
}

test('pickaxe: digging rings the first tink at once and then about every 380 ms', () => {
  const g = rig(1);
  g.eval('KEYS["e"]=true; playerInteract();');
  assert(g.eval('digging'), 'dig started');
  for (let t = 0; t < 2000; t += 16) g.tick(16);
  const k = g.eval('window.__tinks');
  assert(k.length >= 5 && k.length <= 7, 'about 5 or 6 tinks in 2 s, got ' + k.length);
  const gaps = k.slice(1).map((x, i) => x[0] - k[i][0]);
  assert(gaps.every(x => x > 330 && x < 440), 'even: ' + gaps.map(Math.round).join(','));
  assert(k[0][1] !== k[1][1], 'every second tink is pitched higher');
});

test('pickaxe: letting go stops the tinks, and the break itself is not a tink', () => {
  const g = rig(2);
  g.eval('KEYS["e"]=true; playerInteract();');
  for (let t = 0; t < 800; t += 16) g.tick(16);
  g.eval('KEYS["e"]=false;');
  for (let t = 0; t < 100; t += 16) g.tick(16);
  const n = g.eval('window.__tinks.length');
  for (let t = 0; t < 1500; t += 16) g.tick(16);
  assertEq(g.eval('window.__tinks.length'), n, 'no more tinks once he lets go');
  const g2 = rig(3);
  g2.eval('KEYS["e"]=true; playerInteract();');
  for (let t = 0; t < 2700; t += 16) g2.tick(16);
  assertEq(g2.eval('grid[10][11]'), g2.eval('FLOOR'), 'the wall is through');
  assert(g2.eval('window.__tinks.length') <= 7);
});

test('pickaxe: the tink has a file name, a row in SOUNDS.md and a stand-in', () => {
  const SRC = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  const DOC = require('fs').readFileSync(require('path').join(__dirname, '..', 'docs', 'HORNFALL_MASTER.md'), 'utf8');
  assert(/pickaxe_tink:\s+'sounds\/pickaxe_tink\.mp3'/.test(SRC), 'file name in the table');
  assert(/SOUND_STANDIN\.pickaxe_tink=/.test(SRC), 'stand-in');
  assert(DOC.includes('`pickaxe_tink.mp3`'), 'row in the doc');
});

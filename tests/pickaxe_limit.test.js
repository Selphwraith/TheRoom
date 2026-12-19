'use strict';
// pickaxe_limit.test.js: a dig needs a full stamina bar and empties it; two digs, then the pickaxe rests 60 s. Chapter PICKAXE_DESIGN.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');

function rig(seed, storage) {
  const g = createGame(storage ? { seed, storage } : { seed }); g.eval('initGame()');
  g.eval('phase="PLAY"; P.alive=true; enemies.length=0; P.perks=P.perks||{}; P.perks.pickaxe=true;');
  g.eval('P.r=10;P.c=10;P.rx=tx(10);P.ry=ty(10);P.dir="right"; grid[10][10]=FLOOR; for(let c=11;c<16;c++) grid[10][c]=WALL;');
  return g;
}
const dig = (g, ms) => { g.eval('KEYS["e"]=true; playerInteract();'); if (!g.eval('digging')) return false; for (let t = 0; t < (ms || 2700); t += 16) g.tick(16); g.eval('KEYS["e"]=false;'); return true; };
const full = g => g.eval('P.stam=stamMax(P); P._restMs=0; P._winded=false;');

test('pickaxe: a dig does not start without a full stamina bar', () => {
  const g = rig(800); g.eval('P.stam=stamMax(P)*0.6;');
  assertEq(dig(g, 100), false, 'no dig on a 60 percent bar');
  assertEq(g.eval('document.getElementById("toast").textContent'), 'TOO WINDED TO DIG');
  full(g); assertEq(dig(g, 100), true, 'a full bar starts it');
});

test('pickaxe: the dig empties the bar by the time the wall gives, and leaves him out of breath', () => {
  const g = rig(801); full(g);
  g.eval('KEYS["e"]=true; playerInteract();');
  for (let t = 0; t < 1300; t += 16) g.tick(16);
  const mid = g.eval('P.stam / stamMax(P)'); assert(mid > 0.35 && mid < 0.65, 'about half way through the dig, bar at ' + mid.toFixed(2));
  for (let t = 0; t < 1400; t += 16) g.tick(16);
  assertEq(g.eval('grid[10][11]'), g.eval('FLOOR'), 'wall through');
  assertEq(g.eval('P.stam'), 0, 'bar empty'); assertEq(g.eval('P._winded'), true, 'no running until a quarter is back');
});

test('pickaxe: the bar does not refill during the dig, and is back in about 6 s after', () => {
  const g = rig(802); full(g);
  g.eval('KEYS["e"]=true; playerInteract();');
  for (let t = 0; t < 1200; t += 16) g.tick(16);
  const a = g.eval('P.stam'); for (let t = 0; t < 400; t += 16) g.tick(16);
  assert(g.eval('P.stam') < a, 'still draining, not refilling (a standing player refills after 1 s)');
  for (let t = 0; t < 1000; t += 16) g.tick(16);
  g.eval('KEYS["e"]=false;'); for (let t = 0; t < 7200; t += 16) g.tick(16);
  assert(g.eval('P.stam') >= g.eval('stamMax(P)') - 1, 'full again');
});

test('pickaxe: two digs, then it rests 60 s, then both come back', () => {
  const g = rig(803);
  full(g); assert(dig(g), 'first dig'); assertEq(g.eval('P.pk.uses'), 1); assertEq(g.eval('P.pk.cool'), 0);
  g.eval('grid[10][11]=FLOOR; grid[10][12]=WALL; P.r=10;P.c=11;P.rx=tx(11);P.ry=ty(11);'); full(g);
  assert(dig(g), 'second dig'); assertEq(g.eval('grid[10][12]'), g.eval('FLOOR'));
  const c0 = g.eval('P.pk.cool'); assert(c0 > 59000 && c0 <= 60000, 'the rest starts with the second dig (' + c0 + ')'); g.eval('P.pk.cool=60000');
  g.eval('P.r=10;P.c=12;P.rx=tx(12);P.ry=ty(12); grid[10][13]=WALL;'); full(g);
  assertEq(dig(g, 100), false, 'a third dig is refused'); assert(/^PICKAXE RESTING \d+S$/.test(g.eval('document.getElementById("toast").textContent')));
  for (let t = 0; t < 59000; t += 50) g.tick(50);
  full(g); assertEq(dig(g, 100), false, 'still resting at 59 s'); g.eval('cancelDig(); KEYS["e"]=false;');
  for (let t = 0; t < 1200; t += 50) g.tick(50);
  assertEq(g.eval('P.pk.cool'), 0); assertEq(g.eval('P.pk.uses'), 0, 'both charges are back');
  full(g); assert(dig(g, 100), 'digs again');
});

test('pickaxe: letting go early costs the stamina spent but not a charge', () => {
  const g = rig(804); full(g);
  g.eval('KEYS["e"]=true; playerInteract();'); for (let t = 0; t < 800; t += 16) g.tick(16); g.eval('KEYS["e"]=false;'); g.tick(16);
  assertEq(g.eval('digging'), false); assertEq(g.eval('P.pk.uses'), 0, 'no charge spent'); assert(g.eval('P.stam') < g.eval('stamMax(P)'), 'but the swings tired him');
});

test('pickaxe: the chip shows the charges and the rest', () => {
  const g = rig(805);
  assertEq(g.eval('pickPips()'), '●●'); g.eval('P.pk.uses=1'); assertEq(g.eval('pickPips()'), '●○');
  g.eval('P.pk.uses=2; P.pk.cool=42500;'); assertEq(g.eval('pickPips()'), '○○ 43S');
  assert(/PICKAXE ○○ 43S/.test(g.eval('runModsList().map(m=>m.name).join()')), 'the run chip carries it');
});

test('pickaxe: a saved run keeps the charges and the rest, and a new run starts fresh', () => {
  const storage = makeStorage(); const g1 = rig(806, storage);
  g1.eval('P.pk.uses=2; P.pk.cool=33000; saveRunState(true)');
  const g2 = createGame({ seed: 999, storage }); g2.eval('restoreRun()');
  assertEq(g2.eval('P.pk.uses'), 2); assertEq(g2.eval('P.pk.cool'), 33000);
  assertEq(g2.eval('initGame(); P.pk.uses+":"+P.pk.cool'), '0:0', 'a new maze: a fresh pickaxe');
});

test('pickaxe: rubble cleared by hand needs no pickaxe, no bar and no charge', () => {
  const g = rig(807); g.eval('P.perks.pickaxe=false; P.stam=0; grid[10][11]=WALL; rubbleSet().add(10*COLS+11);');
  g.eval('KEYS["e"]=true; playerInteract();');
  assertEq(g.eval('digging'), true, 'bare hands start on the rubble'); assertEq(g.eval('_digHand'), true);
  assertEq(g.eval('P.stam'), 0, 'the bar was not asked for'); assertEq(g.eval('P.pk.uses'), 0);
});

test('pickaxe: a pickaxe on rubble is a dig like any wall (a full bar, and it uses a charge)', () => {
  const g = rig(809); g.eval('grid[10][11]=WALL; rubbleSet().add(10*COLS+11); P.stam=0;');
  assertEq(dig(g, 100), false, 'no dig on an empty bar'); full(g); assertEq(dig(g, 2700), true);
  assertEq(g.eval('P.pk.uses'), 1);
});

test('pickaxe: the shop line tells the rule', () => {
  const g = rig(808);
  assert(/full stamina bar/.test(g.eval('SHOP_ITEMS.find(i=>i.id==="pickaxe").desc')) && /60 s/.test(g.eval('SHOP_ITEMS.find(i=>i.id==="pickaxe").desc')));
});

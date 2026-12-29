'use strict';
// pickaxe_limit.test.js: a dig needs a full stamina bar and empties it; two digs, and each is back 60 s after it was spent (29 Dec 2026). Chapter PICKAXE_DESIGN.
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

test('pickaxe: each dig has its own 60 s: one now and one 30 s later are back at 60 s and at 90 s', () => {
  // (until 29 Dec 2026 nothing came back before both were spent, and then both together)
  const g = rig(803);
  const wait = ms => { for (let t = 0; t < ms; t += 50) g.tick(50); };
  const left = () => g.eval('pickState().left');
  full(g); assert(dig(g), 'first dig'); assertEq(left(), 1);
  const a0 = g.eval('P.pk.cds[0]'); assert(a0 > 56000 && a0 <= 60000, 'its own rest started when the wall gave (' + a0 + ')');
  g.eval('P.pk.cds[0]=60000'); assertEq(g.eval('P.pk.cool'), 0, 'one dig is still in hand, so nothing is refused');
  wait(30000); assertEq(left(), 1);
  // the second dig, laid down exactly 30 s after the first (the test below digs it for real)
  g.eval('pickBox(P).cds.push(DIG_REST_MS); pickSync(P.pk);');
  assertEq(left(), 0); assertEq(g.eval('JSON.stringify(P.pk.cds.map(x=>Math.round(x/1000)))'), '[30,60]');
  assertEq(g.eval('P.pk.uses'), 2); assertEq(Math.round(g.eval('P.pk.cool') / 1000), 30, 'the wait is for the first one');
  g.eval('grid[10][11]=FLOOR; grid[10][12]=FLOOR; P.r=10;P.c=12;P.rx=tx(12);P.ry=ty(12); grid[10][13]=WALL;'); full(g);
  assertEq(dig(g, 100), false, 'a third dig is refused'); assertEq(g.eval('document.getElementById("toast").textContent'), 'PICKAXE RESTING 30S');
  wait(29000); full(g); assertEq(dig(g, 100), false, 'still none at 59 s'); g.eval('cancelDig(); KEYS["e"]=false;');
  wait(1200); assertEq(left(), 1, 'the first is back at 60 s, alone');
  assertEq(g.eval('document.getElementById("toast").textContent'), '⛏️ PICKAXE READY');
  assertEq(g.eval('P.pk.cds.length'), 1); assert(Math.abs(g.eval('P.pk.cds[0]') - 29800) < 400, 'the second still has its 30 s: ' + g.eval('P.pk.cds[0]'));
  wait(29000); assertEq(left(), 1); wait(1200); assertEq(left(), 2, 'and the second at 90 s');
  assertEq(g.eval('document.getElementById("toast").textContent'), '⛏️ A DIG IS BACK');
  assertEq(g.eval('P.pk.uses+":"+P.pk.cool'), '0:0');
  full(g); assert(dig(g, 100), 'digs again');
});

test('pickaxe: two real digs one after the other: the second rest runs behind the first by the time between them', () => {
  const g = rig(813);
  full(g); assert(dig(g), 'first dig');
  g.eval('grid[10][11]=FLOOR; grid[10][12]=WALL; P.r=10;P.c=11;P.rx=tx(11);P.ry=ty(11);'); full(g);
  assert(dig(g), 'second dig'); assertEq(g.eval('grid[10][12]'), g.eval('FLOOR'));
  const [a, b] = g.eval('[P.pk.cds[0],P.pk.cds[1]]');
  assert(b > 56000 && b <= 60000, 'the second has all but its own swing left: ' + b); assert(b - a > 2000 && b - a < 3500, 'the first is about one dig ahead: ' + (b - a));
  assert(/NO DIGS LEFT/.test(g.eval('document.getElementById("toast").textContent')));
});

test('pickaxe: letting go early costs the stamina spent but not a charge', () => {
  const g = rig(804); full(g);
  g.eval('KEYS["e"]=true; playerInteract();'); for (let t = 0; t < 800; t += 16) g.tick(16); g.eval('KEYS["e"]=false;'); g.tick(16);
  assertEq(g.eval('digging'), false); assertEq(g.eval('P.pk.uses'), 0, 'no charge spent'); assert(g.eval('P.stam') < g.eval('stamMax(P)'), 'but the swings tired him');
});

test('pickaxe: the chip shows the charges and the rest', () => {
  const g = rig(805);
  assertEq(g.eval('pickPips()'), '●●'); g.eval('P.pk.cds=[42500]'); assertEq(g.eval('pickPips()'), '●○ 43S', 'one spent: the seconds until it is back');
  g.eval('P.pk.cds=[42500,58000];'); assertEq(g.eval('pickPips()'), '○○ 43S', 'both spent: the seconds until the next');
  assert(/PICKAXE ○○ 43S/.test(g.eval('runModsList().map(m=>m.name).join()')), 'the run chip carries it');
});

test('pickaxe: a saved run keeps the charges and the rest, and a new run starts fresh', () => {
  const storage = makeStorage(); const g1 = rig(806, storage);
  g1.eval('P.pk.cds=[33000,51000]; saveRunState(true)');
  const g2 = createGame({ seed: 999, storage }); g2.eval('restoreRun()');
  assertEq(g2.eval('JSON.stringify(P.pk.cds)'), '[33000,51000]', 'each rest as it stood'); assertEq(g2.eval('P.pk.uses'), 2); assertEq(g2.eval('P.pk.cool'), 33000);
  assertEq(g2.eval('initGame(); P.pk.uses+":"+P.pk.cool+":"+P.pk.cds.length'), '0:0:0', 'a new maze: a fresh pickaxe');
  // a save from before each dig had its own rest
  assertEq(g2.eval('JSON.stringify(pickLoaded({uses:2,cool:33000}).cds)'), '[33000,33000]', 'a rest under way goes on');
  assertEq(g2.eval('JSON.stringify(pickLoaded({uses:1,cool:0}).cds)'), '[60000]', 'a dig spent with no rest starts its own');
  assertEq(g2.eval('JSON.stringify(pickLoaded({cds:[5,"x",-3,9e9,7,8]}).cds)'), '[5,60000]', 'a damaged list is cleaned: at most two, none over 60 s');
  assertEq(g2.eval('JSON.stringify(pickLoaded(null))'), '{"uses":0,"cool":0,"cds":[]}');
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

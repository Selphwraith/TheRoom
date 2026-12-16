'use strict';
// ai_noise.test.js (F): a blast or a dug wall draws the sighted Minotaurs in earshot who
// have not found the player yet. They look once, then wander. The rest ignore it.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function world(seed) {
  const g = createGame({ seed }); g.eval('initGame()');
  g.eval('enemies.length=0; P.invincible=true;');
  return g;
}
// one Minotaur `d` tiles (straight) from a noise spot that is far from the player
function stage(g, v, dMin, dMax) {
  return g.eval(`(function(){
    const ft=floorTiles2x2();
    for(const[nr,nc] of ft){ if(md(nr,nc,P.r,P.c)<22) continue;
      for(const[r,c] of ft){ const d=md(r,c,nr,nc); if(d<${dMin}||d>${dMax}||md(r,c,P.r,P.c)<22) continue;
        if(!(astar(r,c,nr,nc,null,false,2)||[]).length) continue;
        const E=makeEnemy(r,c,'${v}'); enemies.push(E); return [nr,nc]; } }
    return null; })()`);
}

test('F: a Classic with no scent walks to a dynamite blast, looks, then goes back to wandering', () => {
  const g = world(301);
  const n = stage(g, 'classic', 8, 14); assert(n, 'a spot');
  g.eval(`loudNoise(${n[0]},${n[1]},NOISE_RANGE.dynamite)`);
  assertEq(g.eval('[enemies[0].lastKnownR,enemies[0].lastKnownC]').join(), n.join());
  let best = 99, cleared = false;
  for (let i = 0; i < 3000; i++) {
    g.tick(16);
    best = Math.min(best, g.eval(`md(enemies[0].r,enemies[0].c,${n[0]},${n[1]})`));
    if (best <= 2 && g.eval('enemies[0].lastKnownR') < 0) { cleared = true; break; }
  }
  assert(best <= 2, 'he came to look (closest ' + best + ')');
  assert(cleared, 'and then let it go');
});

test('F: out of earshot, already on the scent, stunned, Blind One and Tactician all ignore it', () => {
  const g = world(302);
  const n = stage(g, 'classic', 8, 12); assert(n);
  g.eval(`loudNoise(${n[0]},${n[1]},4)`);
  assertEq(g.eval('enemies[0].lastKnownR'), -1, 'too far to hear');
  g.eval(`enemies[0].scentR=5;enemies[0].scentC=5; loudNoise(${n[0]},${n[1]},30)`);
  assertEq(g.eval('enemies[0].lastKnownR'), -1, 'he has the scent: he knows where the player is');
  g.eval(`enemies[0].scentR=-1;enemies[0].scentC=-1;enemies[0].stunned=true; loudNoise(${n[0]},${n[1]},30)`);
  assertEq(g.eval('enemies[0].lastKnownR'), -1, 'stunned');
  for (const v of ['blind', 'tactician']) {
    g.eval(`enemies[0]=makeEnemy(enemies[0].r,enemies[0].c,'${v}'); loudNoise(${n[0]},${n[1]},30)`);
    assertEq(g.eval('enemies[0].lastKnownR'), -1, v);
  }
  g.eval(`enemies[0]=makeEnemy(enemies[0].r,enemies[0].c,'bruiser'); loudNoise(${n[0]},${n[1]},30)`);
  assertEq(g.eval('enemies[0].lastKnownR'), n[0], 'the Bruiser does come');
});

test('F: the real blasts call it: dynamite, a tripped mine, a dug wall', () => {
  const g = world(303);
  const src = g.eval('detonateDynamite.toString()');
  assert(/loudNoise\(trap\.r,trap\.c,NOISE_RANGE\.dynamite\)/.test(src), 'dynamite');
  const all = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assertEq((all.match(/loudNoise\(/g) || []).length, 10, 'eight call sites (the eighth is rubble falling; the fifth is a charge into a wall, the sixth a bot digging, the seventh a mine under a freely moving Minotaur), the trap room helper and the function');
});

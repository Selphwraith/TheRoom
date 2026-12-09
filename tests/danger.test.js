'use strict';
// danger.test.js: SOUND is distance (through walls, muffled when he cannot come soon);
// DANGER (label, glitch, rumble) is the number of tiles a Minotaur must WALK to reach the
// player: 8 danger, 3 close, 12 rumble. The same at every tier, so a faster one gives less warning.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// A fresh run with one Classic, placed by `pick` (a JS expression over spots: {r,c,d,los,steps})
function scene(seed, pick) {
  const g = createGame({ seed });
  g.eval('initGame()');
  const ok = g.eval(`(function(){
    const E=enemies[0]; enemies.length=1; E.variant='classic'; E.vDef=VARIANTS.classic; E.alive=true; E.stunned=false; E.weapon=null; E._phaseStart=0; E.moveDur=660; E._savedMoveDur=null;
    tier=1;
    let best=null;
    for(const [pr,pc] of floorTiles()){ if(best) break;
      for(const [r,c] of floorTiles2x2()){
        const d=md(r,c,pr,pc); if(d<3||d>12) continue;
        const a=nearestValid2x2(pr,pc,r,c); if(!a||md(a[0],a[1],pr,pc)>1) continue;
        const p=astar(r,c,a[0],a[1],null,false,2); if(!p||!p.length) continue;
        const s={r,c,d,los:hasLOS(r,c,pr,pc),steps:p.length-1+Math.max(0,md(a[0],a[1],pr,pc)-1)};
        if(${pick}){ best={pr,pc,r,c}; break; }
      }
    }
    if(!best) return false;
    P.r=best.pr;P.c=best.pc;P.rx=tx(best.pc);P.ry=ty(best.pr);
    E.r=best.r;E.c=best.c;E.rx=tx(best.c);E.ry=ty(best.r);E.tx=E.rx;E.ty=E.ry;E.moving=false;
    return true; })()`);
  assert(ok, 'the maze has such a spot (seed ' + seed + ')');
  return g;
}
// the label is computed inside update(); run one frame with the Minotaur held still
function label(g) {
  g.eval('threatNow(true)');
  g.eval(`(function(){ var ai=minotaurAI; minotaurAI=function(){}; try{ update(16); } finally { minotaurAI=ai; } })()`);
  return g.document.getElementById('sStatus').textContent;
}

test('danger: a Minotaur just through a wall with a long way round is heard, muffled, and is NOT danger', () => {
  const g = scene(11, 's.d<=5&&!s.los&&s.steps>=14');
  const tiles = g.eval('reachTiles(enemies[0])');
  assert(tiles > 12, 'he must walk ' + tiles + ' tiles round');
  assert(!/DANGER|CLOSE/.test(label(g)), 'no danger label: ' + label(g));
  assert(g.eval('glitchIntensity') < 0.01, 'no red glitch');
  const s = g.eval('JSON.parse(JSON.stringify(minoSoundTarget()))');
  assert(s.vol > 0.3, 'but he is heard: ' + s.vol); assertEq(s.muffled, true);
  // the same spot, old rule: 5 tiles away would have been DANGER NEARBY
  assert(g.eval('md(P.r,P.c,enemies[0].r,enemies[0].c)') <= 5);
});

test('danger: the same wall does not hide a Bruiser or a Blind One attuning', () => {
  const g = scene(11, 's.d<=5&&!s.los&&s.steps>=14&&s.steps<=22');
  g.eval(`enemies[0].variant='bruiser'; enemies[0].vDef=VARIANTS.bruiser; enemies[0].moveDur=810`);
  assert(g.eval('reachTiles(enemies[0])') <= 8, 'the Bruiser comes straight through');
  assert(/DANGER|CLOSE/.test(label(g)), label(g)); assertEq(g.eval('minoSoundTarget().muffled'), false);
  g.eval(`enemies[0].variant='blind'; enemies[0].vDef=VARIANTS.blind; enemies[0].moveDur=750; enemies[0]._phaseStart=0`);
  assert(g.eval('reachTiles(enemies[0])') > 8, 'the Blind One walking round is not danger');
  g.eval('enemies[0]._phaseStart=performance.now()'); assert(g.eval('reachTiles(enemies[0])') <= 8, 'attuning to phase: he is');
});

test('danger: speed does not change the tiles, so a faster Minotaur gives less warning in seconds', () => {
  const g = scene(11, 's.d<=5&&!s.los&&s.steps>=14');
  g.eval('enemies[0].moveDur=187');
  assert(!/DANGER|CLOSE/.test(label(g)), 'a very fast one the long way round is still not danger: ' + label(g));
  const g2 = scene(12, 's.d===7&&s.los&&s.steps<=8');
  for (const dur of [660, 286]) {
    g2.eval('enemies[0].moveDur=' + dur);
    assert(/DANGER NEARBY/.test(label(g2)), 'danger at the same 7 tiles at ' + dur + ' ms: ' + label(g2));
  }
  const warn = dur => g2.eval('DANGER_TILES') * dur / 1000;
  assert(warn(286) < warn(660) * 0.5, 'Tier V warning ' + warn(286).toFixed(1) + ' s against Tier I ' + warn(660).toFixed(1) + ' s');
});

test('danger: in the open the label turns on at 8 tiles of walking and CLOSE at 3', () => {
  const g = scene(12, 's.los&&s.steps===9');
  assertEq(g.eval('reachTiles(enemies[0])'), 9);
  assert(!/DANGER|CLOSE/.test(label(g)), '9 tiles: not yet. ' + label(g));
  assertEq(g.eval('minoSoundTarget().muffled'), false, 'line of sight: never muffled');
  const g1 = scene(12, 's.los&&s.steps===8');
  assertEq(g1.eval('reachTiles(enemies[0])'), 8);
  assert(/DANGER NEARBY/.test(label(g1)), '8 tiles: danger. ' + label(g1));
  const g2 = scene(12, 's.d===3&&s.los&&s.steps<=3');
  assert(/IT IS CLOSE/.test(label(g2)), label(g2));
});

test('danger: a Scout with a clear shot counts in a straight line; stunned or sealed off is no danger', () => {
  const g = scene(13, 's.d>=4&&s.d<=6&&s.los');
  g.eval(`enemies[0].variant='scout'; enemies[0].vDef=VARIANTS.scout; enemies[0].moveDur=432`);
  const walk = g.eval('reachTiles(enemies[0])');
  g.eval(`enemies[0].weapon={def:WEAPONS.xbow}`);
  const shot = g.eval('reachTiles(enemies[0])'), d = g.eval('md(P.r,P.c,enemies[0].r,enemies[0].c)');
  assert(walk > 0 && shot === d, 'with the crossbow and a clear line it is the straight line: ' + shot + ' vs walking ' + walk);
  g.eval('enemies[0].stunned=true'); assertEq(g.eval('reachTiles(enemies[0])'), Infinity);
  g.eval('enemies[0].stunned=false; enemies[0].alive=false'); assertEq(g.eval('reachTiles(enemies[0])'), Infinity);
});

test('sound: starts at 16 tiles (was 14) and is at full volume beside him', () => {
  const g = createGame({ seed: 14 });
  g.eval('initGame()');
  const vol = d => g.eval(`(function(){ const E=enemies[0]; enemies.length=1; E.alive=true; E.stunned=false; E.vDef=VARIANTS.bruiser; E.r=P.r; E.c=P.c+${d}; E.rx=P.rx+${d}*T; E.ry=P.ry; return minoSoundTarget().vol; })()`);
  assertEq(vol(16), 0); assert(vol(15) > 0, 'audible at 15'); assert(vol(14) > vol(15)); assertEq(vol(2), 1);
});

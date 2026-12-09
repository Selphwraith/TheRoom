'use strict';
// ai_bruiser_lead.test.js (G): the Bruiser's charge leads a running player, more at higher tiers.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function hall(seed) {
  const g = createGame({ seed }); g.eval('initGame()');
  g.eval(`(function(){
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) grid[r][c]=WALL;
    for(let r=10;r<=11;r++) for(let c=4;c<=40;c++) grid[r][c]=FLOOR;
    items.length=0; traps.length=0; invalidateFloorCache(); enemies.length=0;
    P.r=11;P.c=20;P.rx=tx(20);P.ry=ty(11);
    enemies.push(makeEnemy(25,20,'bruiser'));
  })()`);
  return g;
}
const run = (g, vr, vc, mom) => g.eval(`P.vr=${vr};P.vc=${vc};P.momentum=${mom};P.lastCellMove=performance.now();`);

test('G: a standing player, or one who just turned, is charged where he stands', () => {
  const g = hall(401);
  g.eval('tier=5; P.vr=0;P.vc=1;P.momentum=5;P.lastCellMove=performance.now()-2000;');
  assertEq(g.eval('chargeAim()').join(), '11,20', 'standing still');
  run(g, 0, 1, 1);
  assertEq(g.eval('chargeAim()').join(), '11,20', 'just turned');
});

test('G: a running player is led by 1 tile at Tier I and 4 at Tier V, never through a wall', () => {
  const g = hall(402);
  run(g, 0, 1, 4);
  g.eval('tier=1'); assertEq(g.eval('chargeAim()').join(), '11,21');
  g.eval('tier=3'); assertEq(g.eval('chargeAim()').join(), '11,22');
  g.eval('tier=5'); assertEq(g.eval('chargeAim()').join(), '11,24');
  g.eval('P.c=38;'); // two tiles from the end of the hall
  assertEq(g.eval('chargeAim()').join(), '11,40', 'he stops leading at the wall');
  run(g, -1, 0, 4); g.eval('P.c=20;P.r=10');
  assertEq(g.eval('chargeAim()').join(), '10,20', 'running into a wall: no lead');
});

test('G: the charge line ends on the led tile', () => {
  const g = hall(403);
  g.eval('tier=5'); run(g, 0, 1, 4);
  g.eval('beginCharge(enemies[0])');
  const last = g.eval('(function(){ const p=enemies[0].chargePath; const n=p[p.length-1]; return [n.r,n.c]; })()');
  assertEq(last.join(), '11,24');
  assertEq(g.eval('enemies[0].state'), 'CHARGING');
});

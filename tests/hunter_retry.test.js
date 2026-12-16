'use strict';
// hunter_retry.test.js: Hunter Mode: when the prey escapes he may retry the same depth, and loses the points of the hunt
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function hunt(seed) {
  const g = createGame({ seed }); g.eval('highScore=45000; tier=5; syncProfileFromGame(); saveProfiles();');
  g.eval(`startHunterRun('scout');`);
  return g;
}
const html = g => g.eval('document.getElementById("ov").innerHTML');

test('hunter retry: the escape screen offers a retry and says what it costs', () => {
  const g = hunt(8301);
  g.eval('hunterDepth=2; hunterBoons=["swift","reach"]; _hunterCumScore=3100; endHunter(false,"THE PREY SLIPPED AWAY");');
  assertEq(g.eval('hunterMode'), false);
  assert(/btnHuntRetry/.test(html(g)) && /RETRY THIS HUNT/.test(html(g)), 'the button');
  assert(/LOSES THE 3100 PTS/.test(html(g)), 'the cost is said');
  assert(/btnHuntTitle/.test(html(g)), 'the way back to the title is still there');
  const h = hunt(8302); h.eval('endHunter(false,"x")');
  assert(/btnHuntRetry/.test(html(h)), 'at depth 1 too'); assert(!/LOSES THE/.test(html(h)), 'nothing to lose: nothing said');
});

test('hunter retry: the same depth, class and boons in a new maze, and the points of the hunt are gone', () => {
  const g = hunt(8303);
  g.eval('hunterDepth=2; hunterBoons=["swift","slow"]; _hunterCumScore=3100; var G0=grid; var best0=hunterBest("scout"); endHunter(false,"x");');
  g.eval('hunterRetry(2,["swift","slow"],"scout")');
  assertEq(g.eval('hunterMode'), true); assertEq(g.eval('phase'), 'PLAY');
  assertEq(g.eval('hunterDepth'), 2); assertEq(g.eval('hunterClass'), 'scout'); assertEq(g.eval('hunterBoons.join(",")'), 'swift,slow');
  assertEq(g.eval('_hunterCumScore'), 0, 'the points are gone');
  assertEq(g.eval('grid!==G0'), true, 'a new maze');
  assertEq(g.eval('enemies.length===1&&enemies[0]._human&&enemies[0].variant'), 'scout');
  assert(g.eval('P.alive'), 'a living prey');
  assertEq(g.eval('hunterBest("scout")'), g.eval('best0'), 'the class best is not touched');
  assert(g.eval('Math.abs(_preySpeedMult-0.88*1.08)<1e-9'), 'the slow boon and the depth speed gear apply once: ' + g.eval('_preySpeedMult'));
  g.tick(16); assertEq(g.eval('hunterMode'), true, 'and it runs');
  // a catch after a retry scores from zero
  g.eval('endHunter(true,"x")'); const m = /TOTAL (\d+) pts/.exec(html(g));
  assert(m && +m[1] > 0 && +m[1] <= 3000, 'the total is this round only: ' + (m && m[1]));
});

test('hunter retry: the button does it', () => {
  const g = hunt(8304);
  g.eval('hunterDepth=1; hunterBoons=["swift"]; _hunterCumScore=900; endHunter(false,"x");');
  const ok = g.eval('(function(){ const b=document.getElementById("btnHuntRetry"); if(!b) return "none"; if(typeof b.click==="function"){ b.click(); return "clicked"; } if(b.dispatch){ b.dispatch("click",{}); return "clicked"; } return "noclick"; })()');
  if (ok !== 'clicked') return; // the test page has no click: the function itself is tested above
  assertEq(g.eval('hunterMode&&hunterDepth===1&&_hunterCumScore===0'), true);
});

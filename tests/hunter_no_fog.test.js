'use strict';
// hunter_no_fog.test.js: the Minotaur is the hunter, so Hunter Mode has no fog.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

test('hunter: nothing is hidden by sight, far or behind walls', () => {
  const g = createGame({ seed: 140 });
  g.eval(`_losOn=true; hunterMode=false;`);
  assertEq(g.eval('losSees(P.rx+T*60,P.ry+T*60)'), false, 'normal run: far away is out of sight');
  g.eval('hunterMode=true;');
  assertEq(g.eval('losSees(P.rx+T*60,P.ry+T*60)'), true, 'hunter: far away is in sight');
  assertEq(g.eval('losSeesBody(P.rx+T*60,P.ry+T*60,T)'), true, 'hunter: bodies too');
  g.eval('hunterMode=false;');
});

test('hunter: the fog layer is not painted', () => {
  const g = createGame({ seed: 141 });
  g.eval(`fogCv.width=400; fogCv.height=400; var _fills=0; var _o=fogCtx.fillRect; fogCtx.fillRect=function(){ _fills++; };
    hunterMode=true; drawFog();`);
  assertEq(g.eval('_fills'), 0, 'no fog fill in Hunter Mode');
  g.eval(`hunterMode=false; _losOn=false; drawFog();`);
  assert(g.eval('_fills') > 0, 'the normal run still paints fog');
});

'use strict';
// map_margin.test.js: the view runs a little past the maze's edge, so at an edge he is not pressed against the screen's side
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function at(g, r, c) { g.eval(`P.r=${r};P.c=${c};P.rx=tx(${c});P.ry=ty(${r}); updateCamera(); camX=camTX; camY=camTY;`); }

test('camera: in the middle of the maze he is centred, as before', () => {
  const g = createGame({ seed: 1 }); g.eval('initGame()');
  at(g, g.eval('Math.floor(ROWS/2)'), g.eval('Math.floor(COLS/2)'));
  assert(Math.abs(g.eval('camX+viewW()/2-P.rx')) < 1e-6 && Math.abs(g.eval('camY+viewH()/2-P.ry')) < 1e-6);
});

test('camera: at each edge the view goes up to 5 tiles past the maze and no further', () => {
  const g = createGame({ seed: 2 }); g.eval('initGame()');
  const m = g.eval('Math.min(CAM_MARGIN_TILES*T,viewW()/2)');
  assertEq(g.eval('CAM_MARGIN_TILES'), 5);
  at(g, 1, 1);
  assert(Math.abs(g.eval('camX') + m) < 1e-6 && Math.abs(g.eval('camY') + m) < 1e-6, 'top left');
  assert(g.eval('P.ry-camY') >= m, 'he stands at least the margin down from the top of the view');
  at(g, g.eval('ROWS-2'), g.eval('COLS-2'));
  assert(Math.abs(g.eval('camX+viewW()-COLS*T') - m) < 1e-6 && Math.abs(g.eval('camY+viewH()-ROWS*T') - m) < 1e-6, 'bottom right');
  assert(g.eval('camY+viewH()-P.ry') >= m, 'and the margin up from the bottom');
});

test('camera: a few tiles in from an edge he is centred again', () => {
  const g = createGame({ seed: 3 }); g.eval('initGame()');
  const half = g.eval('Math.ceil(viewH()/2/T)');
  at(g, Math.max(1, half - 4), g.eval('Math.floor(COLS/2)'));
  assert(Math.abs(g.eval('camY+viewH()/2-P.ry')) < 1e-6, 'centred once the edge is within the margin');
});

'use strict';
// phone_view.test.js: on a phone that is short of height the view is wider than tall, so the tiles are bigger
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

test('phone view: always 16 across, at least 12 down, and the tiles as big as that allows', () => {
  const g = createGame({ seed: 8401 });
  assertEq(g.eval('PH_VIEW_ROWS'), 12);
  // Alex's phone in Chrome (360 wide, about 607 to 646 tall): 336 wide and 201 to 240 high for the map
  assertEq(g.eval('JSON.stringify(phoneView(336,201))'), '{"t":16,"rows":12}', 'was 12 px tiles in a 16 square');
  assertEq(g.eval('JSON.stringify(phoneView(336,240))'), '{"t":20,"rows":12}', 'was 15 px tiles');
  assertEq(g.eval('JSON.stringify(phoneView(336,300))'), '{"t":21,"rows":14}', 'the width sets the tile, the rows fill the height');
  assertEq(g.eval('JSON.stringify(phoneView(336,374))'), '{"t":21,"rows":16}', 'height to spare: the square, as before');
  assertEq(g.eval('JSON.stringify(phoneView(800,330))'), '{"t":27,"rows":12}', 'held sideways');
  assertEq(g.eval('JSON.stringify(phoneView(336,90))'), '{"t":10,"rows":12}', 'never under 10 px tiles');
  for (const [w, h] of [[336, 201], [336, 240], [336, 300], [336, 374], [400, 500], [800, 330]]) {
    const v = g.eval(`phoneView(${w},${h})`);
    assert(v.t * 16 <= w, 'fits the width'); assert(v.t * v.rows <= Math.max(h, v.t * 12), 'fits the height');
    assert(v.rows >= 12 && v.rows <= 16, 'rows');
    assert(v.rows / 2 >= g.eval('FOG_INNER_TILES') + 1, 'all of the clear light is on the screen, up and down');
  }
});

test('phone view: a PC keeps the square of the light', () => {
  const g = createGame({ seed: 8402 });
  g.eval('window.innerWidth=1280; window.innerHeight=800; resizeCanvas()');
  assertEq(g.eval('VIEW_TILES_H'), 16); assertEq(g.eval('cv.width'), g.eval('cv.height'));
});

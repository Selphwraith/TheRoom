'use strict';
// player_feet.test.js: the adventurer's feet rest near the middle of his square, his body follows, and the stamina bar sits under his feet.
// Chapter SPRITES (Player feet).
const { createGame } = require('./env');
const { test, assert } = require('./t');
const rig = () => { const g = createGame({ seed: 7 }); g.eval('totalRuns=1; initGame();'); return g; };

test('feet: the soles are drawn near the middle of the square, not on its bottom edge', () => {
  const g = rig(); const f = g.eval('PX_PLAYER_FOOT');
  assert(f >= 0 && f <= 0.25, 'soles ' + f + ' tiles below his centre');
});

test('feet: body middle is where the soles and the height say, and the hitbox is still centred', () => {
  const g = rig();
  const dy = g.eval('PX_PLAYER_BODY_DY'), f = g.eval('PX_PLAYER_FOOT'), h = g.eval('PX_PLAYER_H');
  assert(Math.abs(dy - (f - h / 2)) < 1e-9, 'body dy ' + dy);
  const src = g.eval('movePlayer.toString()');
  assert(/T\*0\.38/.test(src), 'hitbox half width stays 0.38 tile');
});

test('feet: the Minotaur is not moved', () => {
  const g = rig();
  assert(Math.abs(g.eval('PX_MINO_FOOT+MINO_DRAW_DY') + 0.5) < 0.01, 'soles still on the cross');
});

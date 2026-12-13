'use strict';
// toast_bottom.test.js: messages (PICKED UP and the rest) show above the hotbar, not over the top of the board
const fs = require('fs');
const { GAME_FILE } = require('./env');
const { test, assert } = require('./t');
const SRC = fs.readFileSync(GAME_FILE, 'utf8');

test('toast: it is placed from the bottom, above the hotbar', () => {
  const base = SRC.match(/\n#toast\{([^}]*)\}/);
  assert(base, 'the #toast rule');
  assert(/bottom:\d+px/.test(base[1]) && !/\btop:/.test(base[1]), 'base rule is anchored to the bottom');
  const big = SRC.match(/html\.uiS #toast\{([^}]*)\}/);
  assert(big, 'the phone UI rule');
  assert(/top:auto/.test(big[1]) && /bottom:calc\(\(var\(--hbB\) \+ var\(--hbS\) \+ \d+px\)\/var\(--uiz\)\)/.test(big[1]), 'it rides above the hotbar whatever the UI size');
});

test('toast: it sits under the hold boxes that share its place', () => {
  const z = id => +((SRC.match(new RegExp('\\n#' + id + '\\{[^}]*z-index:(\\d+)')) || [])[1]);
  assert(z('toast') < z('digWrap') && z('toast') < z('hideWrap') && z('toast') < z('defuseWrap'));
});

'use strict';
// hunter_head_icons.test.js: Hunter screens, toasts, how-to and stun achievements use the head pictures, not emoji.
const fs = require('fs');
const path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const src = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');

test('head icons: toast with a head escapes the text and shows the picture', () => {
  const g = createGame({ seed: 150 });
  g.eval(`showToastHead('scout','A <b>&</b> B',100)`);
  const h = g.eval(`document.getElementById('toast').innerHTML`);
  assert(h.includes('head_scout.png'), 'scout head in the toast');
  assert(!h.includes('<b>'), 'text is escaped');
  assert(h.includes('&amp;'), 'ampersand escaped');
});

test('head icons: no Minotaur emoji left on the Hunter screens, toasts or how-to', () => {
  const lines = src.split('\n');
  const bad = [];
  lines.forEach((l, i) => {
    if (/HEAD_FALLBACK=|alt=/.test(l)) return;
    if (/🐂/.test(l) && /(hunt|HUNT|rune|HUNTER|DEPTH|SIEGE|Classic|PREY)/.test(l) && !/id:'stun_classic/.test(l) && !/waves|survived/.test(l)) bad.push(i + 1);
  });
  assertEq(bad.join(','), '', 'emoji on lines');
});

test('head icons: Hunter button, stun achievements and how-to spans use head pictures', () => {
  const g = createGame({ seed: 151 });
  g.eval(`highScore=9000; syncProfileFromGame(); saveProfiles();`);
  assert(g.eval('hunterBtnHTML()').includes('head_minotaur.png'), 'button has the head');
  assert(!g.eval('hunterBtnHTML()').replace(/alt="[^"]*"/g,'').includes('🐂'), 'no emoji besides the alt text');
  assert(/fillHowToHeads/.test(src));
  g.eval('openAchievements()');
  assert(g.eval(`document.getElementById('achGrid').innerHTML`).includes('head_bruiser.png'), 'stun achievements pick the head');
});

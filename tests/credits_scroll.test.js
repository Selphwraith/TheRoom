'use strict';
// credits_scroll.test.js: the Credits screen scrolls by touch (the body is touch-action none, so the screen says pan-y itself,
// and the document touchmove guard lets it through), and its BACK button stays on screen. Chapter CREDITS_ATTRIBUTIONS.
const fs = require('fs'), path = require('path');
const { test, assert } = require('./t');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');

test('credits: the overlay allows a vertical swipe and scrolls inside itself', () => {
  const tag = SRC.match(/<div id="creditsOv"[^>]*>/)[0];
  assert(/touch-action:pan-y/.test(tag), 'touch-action:pan-y');
  assert(/overflow-y:auto/.test(tag), 'overflow-y:auto');
});

test('credits: the document touchmove guard does not cancel a swipe inside it', () => {
  const i = SRC.indexOf("document.addEventListener('touchmove'");
  assert(i > 0, 'guard exists');
  assert(/closest\('#creditsOv'\)/.test(SRC.slice(i, i + 700)), 'credits let through');
});

test('credits: BACK is sticky at the bottom so it is always in reach', () => {
  const tag = SRC.match(/<button id="creditsClose"[^>]*>/)[0];
  assert(/position:sticky;bottom:0/.test(tag), 'sticky');
});

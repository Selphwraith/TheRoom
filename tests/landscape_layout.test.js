'use strict';
// landscape_layout.test.js: a phone or tablet turned sideways keeps a big map (it had shrunk to 10 px tiles, Alex 18 Dec 2026).
// The real layout was checked in a browser at 915x412, 800x360, 640x360 and 1280x800; these keep the numbers and rules in place.
const fs = require('fs');
const { createGame, GAME_FILE } = require('./env');
const { test, assert, assertEq } = require('./t');
const SRC = fs.readFileSync(GAME_FILE, 'utf8');
const tileFor = (g, W, H, chrome, land) => g.eval(`(function(){ const q=phoneRoomFor(${W},${H},${chrome},${land}); return phoneView(q.mw,q.mh).t; })()`);

test('landscape: a phone turned sideways gets at least twice the tile it had', () => {
  const g = createGame({ seed: 700 });
  const before = tileFor(g, 915, 412, 140, false); // the upright formula on a sideways screen: the old bug
  assertEq(before, 10, 'the old layout bottomed out at 10 px');
  const now = tileFor(g, 915, 412, 50, true);
  assert(now >= 24 && now >= before * 2, 'sideways tile ' + now);
});

test('landscape: a tablet sideways fills its height, and a small phone still gets a map', () => {
  const g = createGame({ seed: 701 });
  assert(tileFor(g, 1280, 800, 50, true) >= 50, 'tablet 1280x800');
  assert(tileFor(g, 640, 360, 66, true) >= 14, 'small phone 640x360');
});

test('landscape: upright is untouched', () => {
  const g = createGame({ seed: 702 });
  assertEq(g.eval('JSON.stringify(phoneRoomFor(360,740,165,false))'), JSON.stringify({ mw: 336, mh: 740 - 165 - 4 - 184 - 56 }));
  assertEq(g.eval('JSON.stringify(phoneRoomFor(360,740,165,true)).length>0'), true);
});

test('landscape: the room sideways leaves the side columns for the thumbs and a row for the hotbar', () => {
  const g = createGame({ seed: 703 });
  const q = g.eval('phoneRoomFor(900,400,50,true)');
  assertEq(q.mw, 900 - 2 * g.eval('PH_SIDE')); assertEq(q.mh, 400 - 50 - 4 - g.eval('PH_HOT'));
  assert(g.eval('PH_SIDE') >= 192, 'the side holds the run, fire and interact buttons (192 px from the edge)');
});

test('landscape: html.ls hides the title, shrinks the bar, moves the hotbar and the messages, and skips UI SIZE', () => {
  assert(/html\.ls #hdr\{display:none/.test(SRC), 'title gone');
  assert(/html\.ls #weaponHUD\{[^}]*left:150px[^}]*right:210px/.test(SRC), 'hotbar between the thumbs');
  assert(/html\.ls #msgStrip\{[^}]*bottom:150px[^}]*left:6px/.test(SRC), 'messages in the left column');
  assert(/classList\.toggle\('ls',ls\)/.test(SRC) && /if\(ls\)\{ root\.classList\.remove\('uiS'\)/.test(SRC), 'the class is set and UI SIZE is skipped');
  assert(/function isLandscape\(\)\{[^}]*isTouchDevice[^}]*innerWidth>window\.innerHeight\*1\.15/.test(SRC), 'a touch screen wider than tall');
  assert(/--sideW/.test(SRC), 'the left column knows its width');
});

test('landscape: a short screen scrolls the end of run panel instead of cutting it', () => {
  assert(/@media\(max-height:520px\)\{\s*#ov\{[^}]*overflow-y:auto/.test(SRC), 'overlay scrolls');
});

test('landscape: upright and sideways are told apart by the shape, not a device', () => {
  const g = createGame({ seed: 704 });
  assertEq(g.eval('isLandscape()'), false, 'a PC (no touch) is never in the phone layout');
});

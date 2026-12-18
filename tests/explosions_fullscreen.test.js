'use strict';
// explosions_fullscreen.test.js: every blast starts one code-drawn explosion (with a slot for a sprite strip later),
// and the fullscreen button shows in a phone browser. Chapter EXPLOSIONS_DESIGN.
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');
function rig(seed) { const g = createGame({ seed }); g.eval('totalRuns=5; initGame(); phase="PLAY"; P.alive=true; enemies.length=0; booms.length=0;'); return g; }
const n = g => g.eval('booms.length');

test('explosions: boomAt adds one effect that ends by itself', () => {
  const g = rig(31);
  g.eval('boomAt(10,10,2.4)'); assertEq(n(g), 1);
  g.eval('for(const b of booms) b.t0-=BOOM_MS+10; ctx.save=ctx.save||function(){}; drawBooms();');
  assertEq(n(g), 0, 'a finished blast is dropped when drawn');
});

test('explosions: the list is capped and cleared with a new run', () => {
  const g = rig(32);
  g.eval('for(let i=0;i<40;i++) boomAt(5,5,2)'); assert(n(g) <= g.eval('BOOM_MAX'), 'capped');
  g.eval('initGame()'); assertEq(n(g), 0, 'a new run starts with no blasts');
});

test('explosions: dynamite makes a burst down the line it points', () => {
  const g = rig(33);
  g.eval('const t={r:10,c:10,owner:"player",def:WEAPONS.dynamite,hidden:false,blastDir:"right"}; traps.push(t); detonateDynamite(t);');
  assertEq(n(g), 3, 'a flash at the stick and two bursts along the cut');
});

test('explosions: every blast sound (but the defuse pop) is followed by boomAt, so no blast is silent to the eye', () => {
  const lines = SRC.split('\n'); let blasts = 0;
  lines.forEach((l, i) => {
    if (!/playSoundAt\('mine_explode'/.test(l) || /,0\.4,0,/.test(l)) return;
    blasts++;
    assert(/boomAt\(/.test(lines.slice(i, i + 4).join('\n')), 'line ' + (i + 1) + ' plays the blast with no boomAt after it');
  });
  assert(blasts >= 5, 'found the blast sites (' + blasts + ')');
});

test('explosions: a sprite strip at BOOM_SPRITE.file is played in place of the code, and the code needs no file', () => {
  const g = rig(35);
  assertEq(g.eval('BOOM_SPRITE.file'), 'sprites/fx/explosion.png');
  g.eval('boomAt(8,8,2.4)'); const codeDur = g.eval('booms[0].dur'); assertEq(codeDur, g.eval('BOOM_MS'));
  g.eval('booms.length=0; _boomImg={width:2160,height:360}; boomAt(8,8,2.4)');
  assertEq(g.eval('booms[0].dur'), Math.round(6 / 10 * 1000), 'the strip sets how long it plays');
});

test('fullscreen: a phone browser with the fullscreen call shows the button, the phone app and iPhone do not', () => {
  assert(/function fsShown\(\)\{ return !!DESKTOP\|\|\(!inPhoneApp\(\)&&fsApi\(\)\); \}/.test(SRC), 'shown unless the phone app or no api');
  assert(/webkitRequestFullscreen/.test(SRC) && /webkitfullscreenchange/.test(SRC), 'prefixed forms too');
  assert(!/b\.style\.display=\(isTouchDevice&&!DESKTOP\)\?'none'/.test(SRC), 'the old phone hide is gone');
});

test('fullscreen: the button asks the page for fullscreen and back, and follows the change event', () => {
  const g = rig(36);
  g.eval('globalThis._fsCalls=[]; document.documentElement=document.documentElement||{}; const el=document.documentElement; el.requestFullscreen=function(){ _fsCalls.push("on"); return Promise.resolve(); }; document.exitFullscreen=function(){ _fsCalls.push("off"); return Promise.resolve(); };');
  g.eval('fsSet(true)'); assertEq(g.eval('_fsCalls.join()'), 'on');
  g.eval('document.fullscreenElement=document.documentElement; fsSet(false)'); assertEq(g.eval('_fsCalls.join()'), 'on,off');
});

test('explosions: the real sheet is in place, six square cells, and is credited', () => {
  const png = fs.readFileSync(path.join(__dirname, '..', 'sprites', 'fx', 'explosion.png'));
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20);
  assertEq(h, 360); assertEq(w, 360 * 6, 'six cells in a row (BOOM_SPRITE cols 6 rows 1)');
  assert(/BOOM_SPRITE=\{file:'sprites\/fx\/explosion\.png',cols:6,rows:1/.test(SRC), 'the table matches the sheet');
  assert(/title:'Cartoon bomb explosion storyboard[^']*',by:'Vecteezy'/.test(SRC), 'Vecteezy is on the CREDITS screen');
});

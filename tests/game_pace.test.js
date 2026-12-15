'use strict';
// game_pace.test.js: GAME PACE slows the whole world by one number (docs/HORNFALL_MASTER.md (GAME_PACE))
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function walked(pace) {
  const g = createGame({ seed: 520 });
  g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
  g.eval(`SETTINGS.pace=${pace}`);
  g.eval('lastT=0');
  const x0 = g.eval('P.rx'), y0 = g.eval('P.ry');
  g.setKeys({ d: true, ArrowRight: true });
  for (let i = 1; i <= 10; i++) { g.eval(`loop(${i * 16})`); }
  return Math.abs(g.eval('P.rx') - x0) + Math.abs(g.eval('P.ry') - y0);
}

test('game pace: fixed at 75 percent, and a saved value cannot change it', () => {
  const g = createGame({ seed: 521 });
  assertEq(g.eval('SETTINGS.pace'), 0.75);
  g.storage.setItem('labyrinth_settings', '{"pace":0.5}');
  const h = createGame({ seed: 522, storage: g.storage });
  assertEq(h.eval('SETTINGS.pace'), 0.75);
});

test('game pace: the same frames cover less ground at 50 percent', () => {
  const full = walked(1), half = walked(0.5);
  assert(full > 0, 'he walked at full pace: ' + full);
  assert(Math.abs(half / full - 0.5) < 0.08, 'half pace is about half the ground: ' + (half / full).toFixed(2));
});

test('game pace: a Minotaur step takes the same share longer', () => {
  const stepsIn = (pace) => {
    const g = createGame({ seed: 524 });
    g.eval('initGame()'); g.eval('phase="PLAY"');
    g.eval(`SETTINGS.pace=${pace}`); g.eval('lastT=0');
    g.eval('P.hp=99'); g.eval('P.pxOver=false');
    const E0 = g.eval('enemies.length');
    if (!E0) return 0;
    g.eval('enemies.forEach(e=>{e.moveT=0;e.moveDur=400})');
    let n = 0, last = g.eval('enemies[0].moveT');
    for (let i = 1; i <= 25; i++) { g.eval(`loop(${i * 16})`); const t = g.eval('enemies[0].moveT'); if (t < last) n++; last = t; }
    return g.eval('enemies[0].moveT') + n * 400;
  };
  const a = stepsIn(1), b = stepsIn(0.5);
  assert(a > 0, 'a Minotaur moved: ' + a);
  assert(b < a * 0.7, 'half pace covers clearly less step time: ' + b + ' vs ' + a);
});

test('game pace: a shot flies at the same share of its speed', () => {
  const flown = (pace) => {
    const g = createGame({ seed: 525 });
    g.eval('initGame()'); g.eval('phase="PLAY"'); g.clearEnemies();
    g.eval(`SETTINGS.pace=${pace}`);
    g.eval('const px=P.rx,py=P.ry; globalThis._px=px; projectiles.push({x:px,y:py,ox:px,oy:py,angle:0,speed:T*0.32,owner:"player",def:{range:20,proj:true},rangeMult:1,dmg:1})');
    g.eval('update(16)');
    return g.eval('projectiles.length?projectiles[0].x-_px:0') / g.eval('T');
  };
  const a = flown(1), b = flown(0.5);
  assert(a > 0.2, 'it flew: ' + a);
  assert(Math.abs(b / a - 0.5) < 0.02, 'half the distance per frame: ' + (b / a).toFixed(2));
});

test('game pace: the swing and charge waits stretch the same way', () => {
  const g = createGame({ seed: 526 });
  g.eval('initGame()'); g.eval('phase="PLAY"');
  g.eval('SETTINGS.pace=0.5');
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/MINO_SWING_MS\/SETTINGS\.pace/.test(src) && /MINO_CHARGE_CD\/SETTINGS\.pace/.test(src), 'both waits divide by the pace');
});

test('game pace: the slider is gone', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(!/id="setPace"/.test(src) && !/function paceSet/.test(src), 'no slider and no setter');
});

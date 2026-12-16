'use strict';
// player_steps.test.js: the adventurer's steps are the four cuts of the concrete recording, the
// Minotaur keeps the older stone steps, and the recording is credited.
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const ROOT = path.join(__dirname, '..');

test('player steps: four files, all there, all in the sound table and levelled', () => {
  const g = createGame({ seed: 410 });
  const keys = JSON.parse(g.eval('JSON.stringify(STEP_KEYS)'));
  assertEq(keys.join(','), 'step_player1,step_player2,step_player3,step_player4');
  for (const k of keys) {
    assertEq(g.eval(`SOUND_FILES.${k}`), `sounds/${k}.mp3`);
    const f = path.join(ROOT, 'sounds', k + '.mp3');
    assert(fs.existsSync(f) && fs.statSync(f).size > 1500 && fs.statSync(f).size < 20000, k + ' is a short mp3');
    assertEq(g.eval(`SOUND_LEVEL.${k}`), -21);
  }
});

test('Minotaur steps: four giant steps of its own, played as recorded, levelled, on disk and credited', () => {
  const g = createGame({ seed: 411 });
  assertEq(g.eval('JSON.stringify(MINO_STEP_KEYS)'), '["step_mino1","step_mino2","step_mino3","step_mino4"]');
  assertEq(g.eval('MINO_STEP_RATE'), 1);
  for (let i = 1; i <= 4; i++) {
    assertEq(g.eval('SOUND_FILES.step_mino' + i), 'sounds/step_mino' + i + '.mp3');
    assertEq(g.eval('SOUND_LEVEL.step_mino' + i), -19);
    const st = require('fs').statSync(require('path').join(__dirname, '..', 'sounds', 'step_mino' + i + '.mp3'));
    assert(st.size > 3000 && st.size < 20000, 'a short file: ' + st.size);
  }
  const c = JSON.parse(g.eval('JSON.stringify(CREDITS)')).find(x => /giant-walking-149155/.test(x.url || ''));
  assert(c && c.by.indexOf('u_83ynl5kta9') === 0 && c.license === 'Pixabay Content License', 'the recording is credited');
  // each Minotaur step plays one of them in turn
  g.eval('var _k=[]; var _ps=playSoundAt; playSoundAt=function(k){ _k.push(k); }; for(let i=0;i<5;i++) playMinoStep(P.r,P.c);');
  assertEq(g.eval('_k.join(",")'), 'step_mino1,step_mino2,step_mino3,step_mino4,step_mino1');
});

test('player steps: the recording is credited', () => {
  const g = createGame({ seed: 412 });
  const c = JSON.parse(g.eval('JSON.stringify(CREDITS)')).find(x => /pixabay\.com\/users\/freesound_community/.test(x.url || ''));
  assert(c && c.kind === 'SOUND' && /Pixabay/.test(c.by) && /Pixabay Content License/.test(c.license), 'credit entry');
  const master = fs.readFileSync(path.join(ROOT, 'docs', 'HORNFALL_MASTER.md'), 'utf8');
  assert(master.includes('freesound_community') && master.includes('step_player1'), 'in the credits chapter');
});

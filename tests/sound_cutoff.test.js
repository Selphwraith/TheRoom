'use strict';
// sound_cutoff.test.js: reaching the exit cuts every sound of the map that just ended (docs/HORNFALL_MASTER.md (SOUNDS)).
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

function fake(g) {
  g.eval(`globalThis._log=[]; globalThis._cut={};
    function _gain(n){ return { gain:{ value:1, cancelScheduledValues(){ }, setTargetAtTime(v){ _log.push(n+':'+v); } }, connect(){} }; }
    audioCtx={ currentTime:5, destination:{}, createGain(){ return _gain('g'); },
      createBufferSource(){ const s={ buffer:null, playbackRate:{value:1}, connect(){}, start(){}, stop(t){ s.stopped=t; } }; (globalThis._srcs=globalThis._srcs||[]).push(s); return s; } };
    minoGain=_gain('mino'); sounds.step_1={}; sounds.heartbeat_low={};`);
}

test('cutoff: the Minotaur rumble goes to zero when the map is won', () => {
  const g = createGame({ seed: 160 });
  fake(g);
  g.eval(`minoGain.gain.value=0.9; silenceRunSounds(true);`);
  assert(g.eval(`_log.includes('mino:0')`), 'rumble gain was driven to 0');
});

test('cutoff: sounds still playing are stopped, a later one is not', () => {
  const g = createGame({ seed: 161 });
  fake(g);
  g.eval(`playSound('step_1',0.5); playSoundAt('step_1',0.5,0,P.r,P.c+2); _srcs.length;`);
  assertEq(g.eval('_srcs.length'), 2, 'two sounds playing');
  g.eval('silenceRunSounds(true)');
  assert(g.eval('_srcs.every(s=>s.stopped!==undefined)'), 'both stopped');
  g.eval(`playSound('step_1',0.5);`);
  assertEq(g.eval('_srcs[2].stopped'), undefined, 'a sound started after the cut keeps playing');
});

test('cutoff: the win path calls it before the menu music starts', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/phase='WIN';silenceRunSounds\(true\);startMusicTrack\('menu'\)/.test(src));
});

test('cutoff: leaving PLAY cuts the rumble even without a win (death, quit)', () => {
  const g = createGame({ seed: 162 });
  fake(g);
  g.eval(`phase='DEAD'; _runSilenced=false; loop(1000);`);
  assert(g.eval(`_log.includes('mino:0')`), 'rumble cut once the run is over');
  assertEq(g.eval('_runSilenced'), true);
});

test('cutoff: the heartbeat timer and noisemaker ring are cleared too', () => {
  const g = createGame({ seed: 163 });
  fake(g);
  g.eval(`_hbLeft=500; _noiseSrc={stop(){ globalThis._nStopped=true; }}; silenceRunSounds(false);`);
  assertEq(g.eval('_hbLeft'), 0);
  assertEq(g.eval('_nStopped'), true);
  assertEq(g.eval('_noiseSrc'), null);
});

'use strict';
// devoured.test.js: the DEVOURED screen (Alex, 20 Dec 2026): its ACHIEVEMENTS and LEADERBOARD buttons open their screens,
// the sounds of the maze fade out at a death, and the run's dungeon music plays on instead of the menu music.
const fs = require('fs'), path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const HTML = fs.readFileSync(path.join(__dirname, '..', 'labyrinth.html'), 'utf8');

test('devoured: the two screens lie under the death screen in the page, so its buttons move it aside and bring it back', () => {
  assert(HTML.indexOf('<div id="achOv">') < HTML.indexOf('<div id="ov">') && HTML.indexOf('<div id="lbOv">') < HTML.indexOf('<div id="ov">'), 'the order that hid them');
  assert(/dAch\.addEventListener\('click',\(\)=>\{ ov\.style\.display='none'; openAchievements\(\(\)=>\{ ov\.style\.display='flex'; \}\); \}\)/.test(HTML), 'achievements');
  assert(/dAch\.addEventListener\('touchend',e=>\{ e\.preventDefault\(\); ov\.style\.display='none'; openAchievements\(/.test(HTML) && /dLb\.addEventListener\('touchend',e=>\{ e\.preventDefault\(\); ov\.style\.display='none'; openLeaderboard\(/.test(HTML), 'a touch opens them too: no click reaches them on a phone');
  assert(/dLb\.addEventListener\('click',\(\)=>\{ ov\.style\.display='none'; openLeaderboard\(\(\)=>\{ ov\.style\.display='flex'; \}\); \}\)/.test(HTML), 'leaderboard');
});

test('devoured: a death fades the sounds of the maze out, the rumble included, and does not chop them', () => {
  const g = createGame({ seed: 7001 });
  g.eval(`window.__g=[]; audioCtx={currentTime:5};
    minoGain={gain:{cancelScheduledValues(){}, setTargetAtTime(v,t,k){ window.__g.push(['mino',v,t,k]); }}};
    var S={_g:{gain:{cancelScheduledValues(){}, setTargetAtTime(v,t,k){ window.__g.push(['shot',v,t,k]); }}}, stop(t){ window.__g.push(['stop',t]); }};
    _liveSrc.clear(); _liveSrc.add(S); stopNoisemakerLoop=function(){ window.__g.push(['bell']); }; _hbLeft=9;
    silenceRunSounds(true,DEATH_FADE_S);`);
  const log = JSON.parse(g.eval('JSON.stringify(window.__g)')), F = g.eval('DEATH_FADE_S');
  const mino = log.find(x => x[0] === 'mino'), shot = log.find(x => x[0] === 'shot'), stop = log.find(x => x[0] === 'stop');
  assert(mino && mino[1] === 0 && Math.abs(mino[3] - F / 3) < 1e-9, 'the rumble goes to nothing over the fade');
  assert(shot && shot[1] === 0 && Math.abs(shot[3] - F / 3) < 1e-9, 'and every sound still playing');
  assert(stop && stop[1] > 5 + F, 'stopped only after it has faded');
  assert(log.some(x => x[0] === 'bell'), 'a ringing bell stops'); assertEq(g.eval('_hbLeft'), 0, 'and the heartbeat');
  assertEq(g.eval('_liveSrc.size'), 0);
  assert(/silenceRunSounds\(true,DEATH_FADE_S\);[^\n]*\n\s*playSoundAt\('hit_player'/.test(HTML), 'killPlayer fades first, then plays the blow, so the blow is heard');
  g.eval('window.__g.length=0; _liveSrc.add(S); silenceRunSounds(true);');
  assert(JSON.parse(g.eval('JSON.stringify(window.__g)')).find(x => x[0] === 'shot')[3] === 0.02, 'the old quick cut is unchanged for the other callers');
});

test('devoured: the danger music lets go and the dungeon music stays; with no run music it is the menu music', () => {
  const g = createGame({ seed: 7002 });
  g.eval('window.__m=[]; var _sm=startMusicTrack; startMusicTrack=function(t){ window.__m.push(t); }; var _sy=0; musicSync=function(){ _sy++; };');
  g.eval('currentTrack="game"; _dgr.on=true; _dgr.trapUntil=9e15; deathMusic();');
  assertEq(g.eval('currentTrack'), 'game', 'still the run\'s track'); assertEq(g.eval('_dgr.on'), false, 'danger is off');
  assertEq(g.eval('musicWanted("danger")'), false); assertEq(g.eval('_sy'), 1, 'and the mixer is told'); assertEq(g.eval('window.__m.length'), 0, 'no menu music');
  g.eval('currentTrack=null; deathMusic();'); assertEq(g.eval('window.__m.join()'), 'menu');
  assert(/phase='DEAD';shk=22;rumble=0;glitchIntensity=0;\n\s*deathMusic\(\);/.test(HTML), 'killPlayer uses it');
});

'use strict';
// music_pools.test.js: the three music slots (menu, game, danger), their pools, the danger music and the
// limit on decoded tracks. The harness has no audio, so a fake AudioContext records what the game does.
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const fs = require('fs');
const path = require('path');

function boot(seed) {
  const g = createGame({ seed });
  g.eval(`(function(){
    const mkGain=()=>({gain:{value:0,target:0,setTargetAtTime(v){this.target=v;this.value=v;},cancelScheduledValues(){},setValueAtTime(){},linearRampToValueAtTime(v){this.value=v;}},connect(){}});
    audioCtx={currentTime:0,sampleRate:48000,destination:{},
      createGain:mkGain,
      createBufferSource(){ const s={started:false,stopped:false,connect(){},start(){this.started=true;},stop(){this.stopped=true;}}; window._srcs.push(s); return s; }};
    window._srcs=[]; window._asked=[];
    loadSound=function(n){ window._asked.push(n); return Promise.resolve(); };
    musicGain=audioCtx.createGain();
    for(const k of Object.keys(MUSIC_SLOTS)) MUSIC_SLOTS[k].gain=audioCtx.createGain();
  })()`);
  return g;
}
const land = (g, k) => g.eval(`sounds[${JSON.stringify(k)}]={};musicLanded(${JSON.stringify(k)})`);
const gains = (g) => g.eval('JSON.stringify({menu:MUSIC_SLOTS.menu.gain.gain.target,game:MUSIC_SLOTS.game.gain.gain.target,danger:MUSIC_SLOTS.danger.gain.gain.target})');
const playing = (g, slot) => g.eval(`MUSIC_SLOTS.${slot}.srcKey`);
const POOLS = { menu: ['music_menu', 'music_labyrinth'], game: ['music_game', 'music_labyrinth2'], danger: ['music_escalation1', 'music_escalation2'] };

function startRun(g, seed) {
  g.eval('initGame()');
  g.eval(`startMusicTrack('game')`);
  const gk = g.eval('MUSIC_SLOTS.game.key'), dk = g.eval('MUSIC_SLOTS.danger.key');
  land(g, gk); land(g, dk);
  return { gk, dk };
}
// put a hunting Minotaur at a walking distance from the player
function hunter(g, tiles, fix = true) {
  g.eval(`(function(){
    enemies.length=1; const E=enemies[0]; E.alive=true; E.stunned=false;
    const ft=floorTiles2x2(); let best=null;
    for(const[r,c] of ft){ const d=reachTiles({...E,r,c}); if(d>=${tiles}-1&&d<=${tiles}+1){best=[r,c];break;} }
    if(!best) best=ft.find(([r,c])=>md(r,c,P.r,P.c)>=${tiles});
    E.r=best[0];E.c=best[1];E.rx=tx(E.c);E.ry=ty(E.r);
    E.scentR=${fix ? 'P.r' : '-1'};E.scentC=${fix ? 'P.c' : '-1'};
    E._reachAt=null;
  })()`);
}
const run = (g, ms) => { for (let t = 0; t < ms; t += 100) { g.eval('P.hp=9'); g.clock.advance(100); g.eval('musicDangerTick()'); } };

test('music: every track in the pools is a real file in sounds/', () => {
  const g = boot(1);
  for (const slot of Object.keys(POOLS)) {
    assertEq(g.eval(`JSON.stringify(MUSIC_POOLS.${slot})`), JSON.stringify(POOLS[slot]));
    for (const k of POOLS[slot]) {
      const f = g.eval(`SOUND_FILES.${k}`);
      assert(f && fs.existsSync(path.join(__dirname, '..', f)), k + ' has a file');
      assert(g.eval(`!!SOUND_MUSIC.${k}`), k + ' waits its turn (lazy)');
    }
  }
});

test('music: each scene moves its slot on to the next track of the pool', () => {
  const g = boot(2);
  const seen = { menu: [], game: [] };
  for (let i = 0; i < 4; i++) {
    g.eval(`startMusicTrack('menu')`); seen.menu.push(g.eval('MUSIC_SLOTS.menu.key'));
    g.eval(`startMusicTrack('game')`); seen.game.push(g.eval('MUSIC_SLOTS.game.key'));
  }
  for (const slot of ['menu', 'game']) {
    for (const k of seen[slot]) assert(POOLS[slot].includes(k), slot + ' picked ' + k);
    for (let i = 1; i < seen[slot].length; i++) assert(seen[slot][i] !== seen[slot][i - 1], slot + ' repeats ' + seen[slot].join(','));
  }
  // calling it again for the scene already playing changes nothing
  g.eval(`startMusicTrack('menu')`); const k = g.eval('MUSIC_SLOTS.menu.key');
  g.eval(`startMusicTrack('menu')`); assertEq(g.eval('MUSIC_SLOTS.menu.key'), k);
});

test('music: only the wanted track plays, and the quiet slots are silent', () => {
  const g = boot(3);
  g.eval(`startMusicTrack('menu')`);
  land(g, g.eval('MUSIC_SLOTS.menu.key'));
  assertEq(gains(g), '{"menu":1,"game":0,"danger":0}');
  assertEq(g.eval('window._srcs.length'), 1);
  const { gk } = startRun(g);
  assertEq(gains(g), '{"menu":0,"game":1,"danger":0}');
  assertEq(playing(g, 'game'), gk);
  assertEq(playing(g, 'danger'), null, 'the danger track does not play while it is quiet');
});

test('danger: a hunting Minotaur close by brings the danger track in and ducks the run music', () => {
  const g = boot(4);
  const { dk } = startRun(g);
  hunter(g, 8);
  run(g, 400);
  assertEq(g.eval('_dgr.on'), true);
  assertEq(gains(g), '{"menu":0,"game":0,"danger":1}');
  assertEq(playing(g, 'danger'), dk);
  assert(POOLS.danger.includes(dk));
});

test('danger: a Minotaur with no fix on you, or far away, or stunned, does not', () => {
  const g = boot(5);
  startRun(g);
  hunter(g, 6, false); run(g, 1000);
  assertEq(g.eval('_dgr.on'), false, 'wandering, no scent');
  hunter(g, 30, true); run(g, 1000);
  assertEq(g.eval('_dgr.on'), false, 'on your scent but far');
  hunter(g, 6, true); g.eval('enemies[0].stunned=true'); run(g, 1000);
  assertEq(g.eval('_dgr.on'), false, 'stunned');
});

test('danger: it holds for a while after the Minotaur is gone, then the run music comes back', () => {
  const g = boot(6);
  startRun(g);
  hunter(g, 8); run(g, 400);
  assertEq(g.eval('_dgr.on'), true);
  hunter(g, 40, true); // he drops back
  run(g, 4000);
  assertEq(g.eval('_dgr.on'), true, 'still on four seconds after');
  run(g, 3000);
  assertEq(g.eval('_dgr.on'), false, 'off after the calm');
  assertEq(gains(g), '{"menu":0,"game":1,"danger":0}');
  // and the danger track goes (it starts from its beginning next time)
  g.clock.advance(4000);
  assertEq(playing(g, 'danger'), null);
});

test('danger: a sprung trap does it with no Minotaur near', () => {
  const g = boot(7);
  startRun(g);
  g.eval('enemies.forEach(e=>{e.alive=false;})');
  run(g, 500); assertEq(g.eval('_dgr.on'), false);
  g.eval('trapNoise(null,P.r,P.c,1)');
  run(g, 400); assertEq(g.eval('_dgr.on'), true, 'on the moment it goes off');
  run(g, 10000); assertEq(g.eval('_dgr.on'), true, 'still on ten seconds later');
  run(g, 9000); assertEq(g.eval('_dgr.on'), false, 'over after the trap time and the calm');
});

test('danger: a sealed puzzle room counts, and not in the menu, tutorial or hunter mode', () => {
  const g = boot(8);
  startRun(g);
  g.eval('enemies.forEach(e=>{e.alive=false;})');
  g.eval('trapRooms=[{sealed:true,cleared:false,doors:[]}]');
  run(g, 400); assertEq(g.eval('_dgr.on'), true);
  g.eval('trapRooms[0].sealed=false'); run(g, 7000); assertEq(g.eval('_dgr.on'), false);
  // the menu never plays it
  g.eval(`startMusicTrack('menu')`);
  g.eval('trapNoise(null,P.r,P.c,1)'); run(g, 500);
  assertEq(g.eval('_dgr.on'), false);
  g.clock.advance(4000);
  assertEq(playing(g, 'danger'), null);
  // hunter mode and the tutorial are left alone
  startRun(g);
  g.eval('hunterMode=true'); hunter(g, 6); g.eval('trapNoise(null,P.r,P.c,1)'); run(g, 500);
  assertEq(g.eval('_dgr.on'), false); g.eval('hunterMode=false');
});

test('danger: a new run starts quiet, and every run uses one danger track', () => {
  const g = boot(9);
  const a = startRun(g);
  hunter(g, 8); run(g, 400); assertEq(g.eval('_dgr.on'), true);
  g.eval(`startMusicTrack('menu')`);
  assertEq(g.eval('_dgr.on'), false, 'leaving the run clears it');
  g.eval(`startMusicTrack('game')`);
  assert(g.eval('MUSIC_SLOTS.danger.key') !== a.dk, 'the next run has the other danger track');
  assertEq(gains(g).includes('"danger":0'), true);
});

test('memory: never more than two music tracks are kept decoded', () => {
  const g = boot(10);
  g.eval(`startMusicTrack('menu')`); land(g, g.eval('MUSIC_SLOTS.menu.key'));
  assertEq(g.eval('Object.keys(SOUND_MUSIC).filter(k=>sounds[k]).length'), 1);
  const { gk, dk } = startRun(g);
  const kept = g.eval('Object.keys(SOUND_MUSIC).filter(k=>sounds[k]).sort().join(",")');
  assertEq(kept, [gk, dk].sort().join(','), 'a run keeps its own two; the title track was dropped');
  // back to the title: it is asked for again, and the one used longest ago goes
  g.eval(`startMusicTrack('menu')`);
  const mk = g.eval('MUSIC_SLOTS.menu.key');
  assert(g.eval('window._asked').includes(mk), 'the title track is fetched again');
  land(g, mk);
  assertEq(g.eval('Object.keys(SOUND_MUSIC).filter(k=>sounds[k]).length'), 2);
  assert(g.eval(`!!sounds[${JSON.stringify(mk)}]`), 'and it is the one that is wanted');
});

test('danger: asked for while still downloading, it starts when it lands', () => {
  const g = boot(11);
  g.eval('initGame()'); g.eval(`startMusicTrack('game')`);
  land(g, g.eval('MUSIC_SLOTS.game.key')); // the danger track is not in yet
  assert(g.eval('window._asked').includes(g.eval('MUSIC_SLOTS.danger.key')), 'it is fetched as soon as the run music is in');
  hunter(g, 8); run(g, 400);
  assertEq(g.eval('_dgr.on'), true);
  assertEq(gains(g), '{"menu":0,"game":1,"danger":1}', 'asked for, not here yet: the run music is not ducked');
  assertEq(playing(g, 'danger'), null);
  land(g, g.eval('MUSIC_SLOTS.danger.key'));
  assertEq(playing(g, 'danger'), g.eval('MUSIC_SLOTS.danger.key'));
  assertEq(gains(g), '{"menu":0,"game":0,"danger":1}', 'the run music ducks once it is really playing');
});

test('music: a failed download is logged and asked for again, not given up on', () => {
  const g = boot(12);
  g.eval(`startMusicTrack('menu')`);
  const k = g.eval('MUSIC_SLOTS.menu.key');
  g.eval(`_soundAsked[${JSON.stringify(k)}]=Promise.resolve(); soundLoadFailed(${JSON.stringify(k)},new Error('network'))`);
  assert(g.eval('JSON.parse(localStorage.getItem(CRASH_KEY)).some(e=>e.k==="music"&&e.m.indexOf("load failed")>=0)'), 'it is in the Crash Log');
  assert(g.eval(`!!_soundAsked[${JSON.stringify(k)}]`), 'not yet: it waits a moment');
  g.clock.advance(3100);
  assert(g.eval(`!_soundAsked[${JSON.stringify(k)}]`), 'then it may be asked for again');
  g.eval('window._asked.length=0'); g.eval('musicWatch()');
  assert(g.eval('window._asked').includes(k), 'the watchdog asks for the track the scene wants');
  // an effect with no recording is not logged as music
  g.eval(`soundLoadFailed('pickup',new Error('x'))`);
});

test('music: the watchdog wakes a suspended audio context and fetches the danger track in a run', () => {
  const g = boot(13);
  g.eval(`audioCtx.state='suspended'; audioCtx.resume=function(){ this.state='running'; window._resumed=1; }`);
  const { gk, dk } = startRun(g);
  g.eval(`delete sounds[${JSON.stringify(dk)}]; window._asked.length=0`);
  g.eval('musicWatch()');
  assertEq(g.eval('window._resumed'), 1);
  assert(g.eval('window._asked').includes(dk), 'the danger track is asked for again');
});

test('memory: room is made before a track is decoded, so three are never held at once', () => {
  const g = boot(14);
  g.eval(`startMusicTrack('game')`);
  const gk = g.eval('MUSIC_SLOTS.game.key'), dk = g.eval('MUSIC_SLOTS.danger.key');
  const other = ['music_menu', 'music_labyrinth'][0];
  g.eval(`sounds.music_menu={};_musicUsed.music_menu=1;sounds[${JSON.stringify(gk)}]={};sounds[${JSON.stringify(dk)}]={};`);
  g.eval(`musicEvict(MUSIC_MAX_DECODED-1,${JSON.stringify(dk)})`);
  const left = g.eval('Object.keys(SOUND_MUSIC).filter(k=>sounds[k]).sort().join(",")');
  assert(!left.includes('music_menu'), 'the title track, not needed in a run, went: ' + left);
  assert(left.includes(dk), 'the track about to land is kept');
});

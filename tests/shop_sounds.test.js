'use strict';
// shop_sounds.test.js: the cha-ching and the other new effects, and the stand-ins made in code (docs/HORNFALL_MASTER.md (SOUNDS)).
const fs = require('fs');
const path = require('path');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

const NEW = ['cha_ching', 'buy_denied', 'coin_pickup', 'powerup_pickup', 'equip_click', 'level_up', 'escape_win', 'player_death', 'achievement', 'heartbeat_low', 'blink_whoosh', 'door_open', 'vs_victory', 'vs_defeat', 'vs_tick'];

function withAudio(g) {
  g.eval(`globalThis._made={}; audioCtx={sampleRate:44100,
    createBuffer:(ch,n,sr)=>{ const d=new Float32Array(n); return {length:n,sampleRate:sr,duration:n/sr,getChannelData:()=>d}; },
    decodeAudioData:()=>Promise.resolve({real:true})};`);
}
function spy(g) { g.eval(`globalThis._played=[]; playSound=function(n){ _played.push(n); };`); }
const played = g => JSON.parse(g.eval('JSON.stringify(_played)'));

test('sounds: every new effect has a file name in sounds/ and a stand-in made in code', () => {
  const g = createGame({ seed: 1 });
  for (const n of NEW) {
    assertEq(g.eval(`SOUND_FILES.${n}`), `sounds/${n}.mp3`, `${n} file name`);
    assertEq(g.eval(`typeof SOUND_STANDIN.${n}`), 'function', `${n} has a stand-in`);
  }
});

test('sounds: each stand-in is a sane clip (finite, audible, not clipping, not too long, ends quietly)', () => {
  const g = createGame({ seed: 2 });
  withAudio(g);
  for (const n of NEW) {
    const st = JSON.parse(g.eval(`(function(){ const b=SOUND_STANDIN.${n}(); const d=b.getChannelData(0); let pk=0,bad=0,clip=0; for(const v of d){ if(!isFinite(v)) bad++; pk=Math.max(pk,Math.abs(v)); if(Math.abs(v)>=0.999) clip++; }
      let tail=0; const k=Math.floor(0.01*b.sampleRate); for(let i=d.length-k;i<d.length;i++) tail=Math.max(tail,Math.abs(d[i]));
      return JSON.stringify({pk,bad,clip,dur:b.duration,tail}); })()`));
    assertEq(st.bad, 0, `${n} has no NaN`);
    assert(st.clip < 5, `${n} does not clip (${st.clip} samples at full scale)`);
    assert(st.pk >= 0.3 && st.pk <= 1, `${n} peak ${st.pk.toFixed(2)} is audible and not clipped hard`);
    assert(st.dur >= 0.05 && st.dur <= 2, `${n} lasts ${st.dur.toFixed(2)}s`);
    assert(st.tail < 0.05, `${n} ends quietly (${st.tail.toFixed(3)}) so it does not click`);
  }
});

test('sounds: a missing file plays the stand-in; a recording that loads wins; old sounds get no stand-in', async () => {
  const g = createGame({ seed: 3 });
  withAudio(g);
  g.eval(`fetch=()=>Promise.resolve({ok:false});`);
  await g.eval(`Promise.all([loadSound('cha_ching'),loadSound('pickup')])`);
  assert(g.eval(`!!sounds.cha_ching && sounds.cha_ching.length>1000`), 'cha_ching: stand-in installed');
  assert(g.eval(`!sounds.cha_ching.real`));
  assert(g.eval(`!sounds.pickup`), 'pickup has no stand-in, so nothing is invented for it');
  g.eval(`delete sounds.buy_denied; delete _soundAsked.buy_denied; fetch=()=>Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(8))});`);
  await g.eval(`loadSound('buy_denied')`);
  assert(g.eval(`sounds.buy_denied.real===true`), 'the recording replaces the stand-in');
});

test('sounds: buying a perk rings the register; an unaffordable one says no', () => {
  const g = createGame({ seed: 4 });
  g.eval(`initGame(); gold=5000; pendingPerks={};`);
  spy(g);
  g.eval(`buyPerk(SHOP_ITEMS[0])`);
  assertEq(played(g).join(), 'cha_ching');
  g.eval(`gold=0; pendingPerks={}; openShop();`);
  g.eval(`_played.length=0; const cards=document.getElementById('shopGrid').children; cards[0].dispatch('click');`);
  assertEq(played(g).join(), 'buy_denied', 'tapping what you cannot afford');
});

test('sounds: selling a stash item rings the register', () => {
  const g = createGame({ seed: 5 });
  g.eval(`initGame(); const p=getActiveProfile(); p.stash=['knife']; gold=0; openShop();`);
  spy(g);
  g.eval(`const w=document.getElementById('stashGrid').children[0]; const sell=w.children.find(c=>String(c.textContent).startsWith('SELL')); sell.dispatch('click');`);
  assert(played(g).includes('cha_ching'), 'sold, and it rang');
  assertEq(g.eval('getActiveProfile().stash.length'), 0, 'the item is gone');
});

test('sounds: the win and the death each have their own sound', () => {
  const g = createGame({ seed: 6 });
  g.eval(`initGame();`);
  spy(g);
  g.eval(`try{ showOverlay('win'); }catch(e){}`);
  assertEq(played(g)[0], 'escape_win');
  g.eval(`_played.length=0; initGame(); try{ showOverlay('dead','x'); }catch(e){}`);
  assertEq(played(g)[0], 'player_death');
});

test('sounds: the heartbeat plays only while one hit from death after being hurt, about once a second', () => {
  const g = createGame({ seed: 7 });
  g.eval(`initGame(); phase='PLAY'; hunterMode=false;`);
  spy(g);
  g.eval(`P.hp=1; heartbeatTick(16);`);
  assertEq(played(g).length, 0, 'a base 1 HP player is always one hit from death: silent');
  g.eval(`P.perks.extraHP=true; P.hp=2; heartbeatTick(16);`);
  assertEq(played(g).length, 0, 'healthy: silent');
  g.eval(`P.hp=1; _hbLeft=0; heartbeatTick(16);`);
  assertEq(played(g).join(), 'heartbeat_low', 'wounded: beats');
  g.eval(`for(let i=0;i<30;i++) heartbeatTick(16);`);
  assertEq(played(g).length, 1, 'not again within the beat');
  g.eval(`for(let i=0;i<40;i++) heartbeatTick(16);`);
  assertEq(played(g).length, 2, 'and again about a second later');
  g.eval(`P.hp=2; heartbeatTick(16); P.hp=1; heartbeatTick(16);`);
  assertEq(played(g).length, 3, 'healed then hurt again: beats at once');
  g.eval(`P.alive=false; _hbLeft=0; heartbeatTick(16);`);
  assertEq(played(g).length, 3, 'dead: silent');
});

test('sounds: blink whooshes, a secret door grinds open, taking the exit key opens the exit', () => {
  const g = createGame({ seed: 8 });
  g.eval(`initGame(); phase='PLAY';`);
  spy(g);
  g.eval(`applyPowerup('blink');`);
  assert(played(g).includes('blink_whoosh'), 'blink');
  g.eval(`globalThis._at=[]; playSoundAt=function(n){ _at.push(n); };
    openSecretDoor({cells:[[5,5],[5,6],[6,5],[6,6]],open:false});`);
  assertEq(g.eval('_at.join()'), 'door_open');
  g.eval(`_played.length=0; exitDoorUnlockSound();`);
  assertEq(played(g).length, 0, 'a moment after the key chime, not at once');
  g.clock.advance(400);
  assertEq(played(g).join(), 'door_open');
});

// ─── loudness (levelSound) ───
function fakeBuf(g, vals) {
  g.eval(`globalThis._fb=(function(){ const d=new Float32Array(${JSON.stringify(vals)}); return {numberOfChannels:1,length:d.length,getChannelData:()=>d}; })();`);
}
const rmsDb = g => g.eval(`(function(){ const d=_fb.getChannelData(0); let s=0; for(const v of d) s+=v*v; return 20*Math.log10(Math.sqrt(s/d.length)); })()`);
const peak = g => g.eval(`(function(){ const d=_fb.getChannelData(0); let p=0; for(const v of d) p=Math.max(p,Math.abs(v)); return p; })()`);

test('loudness: a quiet footstep is lifted close to its target without clipping', () => {
  const g = createGame({ seed: 9 });
  const vals = Array.from({ length: 4000 }, (_, i) => 0.03 * Math.sin(i * 0.3) * (i % 400 < 60 ? 6 : 1)); // rough thump shape
  fakeBuf(g, vals);
  const before = rmsDb(g);
  g.eval(`levelSound('step_player1',_fb)`);
  const after = rmsDb(g);
  assert(after > before + 4, `lifted (${before.toFixed(1)} to ${after.toFixed(1)} dB)`);
  assert(Math.abs(after - g.eval('SOUND_LEVEL.step_player1')) < 3, 'close to the target');
  assert(peak(g) < 1, 'soft limited, never over full scale');
});

test('loudness: an unlisted sound is left alone, a near-silent file is not blown up, every step file is listed', () => {
  const g = createGame({ seed: 10 });
  fakeBuf(g, [0.1, -0.2, 0.3, -0.1]);
  g.eval(`levelSound('pickup',_fb)`);
  assertEq(JSON.stringify(Array.from(g.eval('Array.from(_fb.getChannelData(0))')).map(v => Math.round(v * 100) / 100)), '[0.1,-0.2,0.3,-0.1]');
  fakeBuf(g, Array.from({ length: 500 }, (_, i) => 0.0005 * Math.sin(i)));
  g.eval(`levelSound('step_player1',_fb)`);
  assert(peak(g) < 0.0005 * g.eval('SOUND_LEVEL_MAXGAIN') + 1e-6, 'the gain is capped');
  for (const k of JSON.parse(g.eval('JSON.stringify(STEP_KEYS)'))) assert(g.eval(`SOUND_LEVEL.${k}!==undefined`), `${k} is levelled`);
});

test('loudness: a loaded step file is levelled before it is stored', async () => {
  const g = createGame({ seed: 11 });
  g.eval(`globalThis._buf=(function(){ const d=new Float32Array(2000).map((_,i)=>0.02*Math.sin(i*0.2)); return {numberOfChannels:1,length:2000,getChannelData:()=>d}; })();
    audioCtx={sampleRate:44100,decodeAudioData:()=>Promise.resolve(_buf)}; fetch=()=>Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(8))});`);
  await g.eval(`loadSound('step_player2')`);
  assert(g.eval(`Math.max(...sounds.step_player2.getChannelData(0))`) > 0.04, 'louder than the 0.02 that was decoded');
});

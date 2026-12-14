'use strict';
// minotaur_voices.test.js: snorts and growls while it walks, the notice growl, the roar (docs/HORNFALL_MASTER.md (MINOTAUR_VOICES_DESIGN))
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');

// Use a real Minotaur from a fresh run, and spy on the one door every voice goes through
function arena(seed) {
  const g = createGame({ seed }); g.eval('totalRuns=22; tier=1; initGame(); phase="PLAY"; P.alive=true; P.perks=P.perks||{};');
  g.eval('window.__v=[]; const _o=minoVoiceFire; minoVoiceFire=function(E,kind,file){ window.__v.push([kind,file,Math.round(E._voice.clock)]); return _o.apply(this,arguments); };');
  // keep the AI from moving him: we drive the voice tick by hand
  g.eval('globalThis.M=enemies[0]; M.alive=true; M.stunned=false; M.moving=false; M.scentR=-1; M.scentC=-1; M.vDef=VARIANTS.classic; M.variant="classic";');
  return g;
}
const tickN = (g, ms, step = 20) => { for (let t = 0; t < ms; t += step) g.eval('minoVoiceTick(M,' + step + ')'); };
const kinds = g => g.eval('window.__v').map(x => x[0]);

test('voices: every file has a stand-in and a name in the sound table', () => {
  const g = createGame({ seed: 1 });
  for (const f of ['mino_snort1','mino_snort2','mino_snort3','mino_growl1','mino_growl2','mino_growl3','mino_notice1','mino_notice2','mino_roar1','mino_roar2']) {
    assert(g.eval('!!SOUND_FILES["' + f + '"]'), f + ' in SOUND_FILES');
    assert(g.eval('typeof SOUND_STANDIN["' + f + '"]') === 'function', f + ' has a stand-in');
  }
});

test('voices: ambient snorts and growls come only while it is walking, never while it stands, is stunned, or has no hearing of a player alive', () => {
  const g = arena(1);
  tickN(g, 30000);
  assertEq(kinds(g).length, 0, 'standing still: silent');
  g.eval('M.moving=true; M.stunned=true;'); tickN(g, 30000);
  assertEq(kinds(g).length, 0, 'stunned: silent');
  g.eval('M.stunned=false; M.moving=true;'); tickN(g, 30000);
  const k = kinds(g); assert(k.length >= 2, 'walking: voices came, ' + k.length);
  assert(k.every(x => x === 'snort' || x === 'growl'), 'only snorts and growls while it wanders: ' + k.join());
});

test('voices: ambient gaps are 6 to 14 s wandering, 4 to 10 s hunting, never the same file twice running', () => {
  const g = arena(2);
  g.eval('M.moving=true; M.vDef=VARIANTS.classic;');
  tickN(g, 400000);
  const v = g.eval('window.__v'); assert(v.length > 20, 'many voices: ' + v.length);
  const gaps = v.slice(2).map((x, i) => x[2] - v[i + 1][2]);
  assert(gaps.every(x => x >= 5900 && x <= 14100), 'wandering gaps: ' + gaps.slice(0, 8).join());
  for (const kind of ['snort', 'growl']) {
    const same = v.filter(x => x[0] === kind);
    for (let i = 1; i < same.length; i++) assert(same[i][1] !== same[i - 1][1], 'no repeat of ' + same[i][1]);
  }
  const used = new Set(v.map(x => x[1])); assert(used.size >= 5, 'a mix of the six ambient files: ' + [...used].join());
  const h = arena(3); h.eval('M.moving=true; M.scentR=M.r; M.scentC=M.c; M._voice={}; mvState(M).had=true; mvState(M).lastNotice=0;');
  tickN(h, 300000);
  const hv = h.eval('window.__v'); const hg = hv.slice(2).map((x, i) => x[2] - hv[i + 1][2]);
  assert(hg.every(x => x >= 3900 && x <= 10100), 'hunting gaps: ' + hg.slice(0, 8).join());
});

test('voices: the notice growl plays once when it gets his scent, then the roar about 0.8 s later', () => {
  const g = arena(4);
  tickN(g, 1000);
  g.eval('M.scentR=P.r; M.scentC=P.c;');
  tickN(g, 3000);
  const v = g.eval('window.__v');
  const n = v.filter(x => x[0] === 'notice'), r = v.filter(x => x[0] === 'roar');
  assertEq(n.length, 1, 'one notice growl'); assertEq(r.length, 1, 'one roar');
  assert(['mino_notice1', 'mino_notice2'].includes(n[0][1]) && ['mino_roar1', 'mino_roar2'].includes(r[0][1]), 'the right files');
  const gap = r[0][2] - n[0][2]; assert(gap >= 780 && gap <= 840, 'roar follows by about 0.8 s: ' + gap);
});

test('voices: no roar if it lost him or was stunned in that 0.8 s; the growl does not stutter on a flicker; it can notice again after 10 s', () => {
  const g = arena(5);
  g.eval('M.scentR=P.r; M.scentC=P.c;'); tickN(g, 300);
  g.eval('M.scentR=-1;'); tickN(g, 1000);
  assertEq(kinds(g).filter(k => k === 'roar').length, 0, 'lost him: no roar');
  g.eval('M.scentR=P.r; M.scentC=P.c;'); tickN(g, 2000);
  assertEq(kinds(g).filter(k => k === 'notice').length, 1, 'a flicker inside 10 s does not growl again');
  g.eval('M.scentR=-1;'); tickN(g, 10500);
  g.eval('M.scentR=P.r; M.scentC=P.c;'); tickN(g, 1500);
  assertEq(kinds(g).filter(k => k === 'notice').length, 2, 'after 10 s it can notice again');
  const s = arena(6);
  s.eval('M.scentR=P.r; M.scentC=P.c;'); tickN(s, 300); s.eval('M.stunned=true;'); tickN(s, 1500);
  assertEq(kinds(s).filter(k => k === 'roar').length, 0, 'stunned: no roar');
});

test('voices: the Blind One notices when it hears him (not for a noisemaker); the Tactician when it sees him; the Hound keeps its howl', () => {
  const b = arena(7); b.eval('M.vDef=VARIANTS.blind; M.soundHunter=true;');
  b.eval('M.soundR=P.r; M.soundC=P.c;'); tickN(b, 1500);
  assertEq(kinds(b).filter(k => k === 'notice').length, 1, 'blind: heard him');
  const lure = arena(8); lure.eval('M.vDef=VARIANTS.blind; traps.push({def:{isNoisemaker:true},active:true,r:3,c:3}); M.soundR=3; M.soundC=3;');
  tickN(lure, 2000); assertEq(kinds(lure).filter(k => k === 'notice').length, 0, 'a lure is not him');
  const t = arena(9); t.eval('M.vDef=VARIANTS.tactician; M._tacChaseUntil=performance.now()+9000;'); tickN(t, 1500);
  assertEq(kinds(t).filter(k => k === 'notice').length, 1, 'tactician: seen him');
  const h = arena(10); h.eval('M._howlUntil=performance.now()+2000; M.scentR=P.r; M.scentC=P.c;'); tickN(h, 2000);
  assertEq(kinds(h).filter(k => k === 'notice' || k === 'roar').length, 0, 'the howl is its voice');
});

test('voices: the Bruiser roars when it starts a wall charge, but not twice within 3 s', () => {
  const g = arena(11); g.eval('M.vDef=VARIANTS.bruiser; M.variant="bruiser";');
  g.eval('beginCharge(M)'); assertEq(kinds(g).filter(k => k === 'roar').length, 1);
  g.eval('beginCharge(M)'); assertEq(kinds(g).filter(k => k === 'roar').length, 1, 'not twice');
});

test('voices: no voice carries past 16 tiles without the Horn, and the loud ones are louder up close, not further', () => {
  const g = createGame({ seed: 12 });
  for (const kind of ['snort', 'growl', 'notice']) {
    assertEq(g.eval('minoVoiceVol("' + kind + '",16.5,false).vol'), 0, kind + ' silent at 16.5 tiles');
    assertEq(g.eval('minoVoiceVol("' + kind + '",40,false).vol'), 0, kind + ' silent at 40 tiles');
    assert(g.eval('minoVoiceVol("' + kind + '",8,false).vol') > 0.3, kind + ' heard at 8');
  }
  assert(g.eval('MV_VOL.notice') > g.eval('MV_VOL.growl') && g.eval('MV_VOL.growl') > g.eval('MV_VOL.snort'), 'notice > growl > snort');
  assert(g.eval('MV_VOL.roar') >= g.eval('MV_VOL.notice'));
});

test('voices: with the Horn every voice but the roar takes the faint, muffled tail out to 30 tiles; inside 14 nothing changes', () => {
  const g = createGame({ seed: 13 });
  for (const kind of ['snort', 'growl', 'notice']) {
    for (let d = 0; d <= 14; d += 2) assertEq(g.eval('minoVoiceVol("' + kind + '",' + d + ',true).vol'), g.eval('minoVoiceVol("' + kind + '",' + d + ',false).vol'), kind + ' same at ' + d);
    const f = g.eval('minoVoiceVol("' + kind + '",22,true)');
    assert(f.vol > 0.03 && f.far && f.cut < 1500, kind + ' faint and muffled at 22');
    assertEq(g.eval('minoVoiceVol("' + kind + '",31,true).vol'), 0, kind + ' gone past 30');
  }
});

test('voices: the roar carries across the whole map from no direction, quieter and duller with distance but never silent', () => {
  const g = createGame({ seed: 14 });
  const a = g.eval('minoVoiceVol("roar",2,false)'), b = g.eval('minoVoiceVol("roar",25,false)'), c = g.eval('minoVoiceVol("roar",90,false)');
  assert(a.global && a.pan === 0 && c.pan === 0, 'no direction');
  assert(a.vol > b.vol && b.vol > c.vol && c.vol >= 0.45, 'quieter but audible: ' + [a.vol, b.vol, c.vol].join());
  assert(a.cut > b.cut && b.cut > c.cut, 'duller with distance');
  assertEq(g.eval('minoVoiceVol("roar",25,true).vol'), b.vol, 'the Horn changes nothing for it');
});

test('voices: pitch by kind, and no voice in Hunter Mode or for a human Minotaur', () => {
  const g = arena(15);
  g.eval('M.vDef=VARIANTS.bruiser;'); assert(g.eval('minoVoicePitch(M)') < 0.9);
  g.eval('M.vDef=VARIANTS.scout;'); assert(g.eval('minoVoicePitch(M)') > 1.05);
  g.eval('M.vDef=VARIANTS.classic; M.moving=true; hunterMode=true;'); tickN(g, 60000);
  assertEq(kinds(g).length, 0, 'Hunter Mode');
  g.eval('hunterMode=false; M._human=true;'); tickN(g, 60000);
  assertEq(kinds(g).length, 0, 'a human Minotaur has no voice');
});

test('voices: a game of playing frames makes them without a crash', () => {
  const g = createGame({ seed: 16 }); g.eval('totalRuns=22; tier=3; initGame(); phase="PLAY";');
  g.eval('window.__n=0; const _o=minoVoiceFire; minoVoiceFire=function(){ window.__n++; return _o.apply(this,arguments); };');
  for (let t = 0; t < 60000; t += 16) g.tick(16);
  assert(g.eval('window.__n') >= 1, 'some voices in a minute: ' + g.eval('window.__n'));
});

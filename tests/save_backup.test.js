'use strict';
// save_backup.test.js: SETTINGS, INFO, BACKUP AND RESTORE SAVES. A backup is every labyrinth_ key in one text with a check
// number; restoring replaces the saves, keeps one undo copy, and nothing is written between the restore and the reload.
// Chapter SAVE_BACKUP.
const { createGame, makeStorage } = require('./env');
const { test, assert, assertEq } = require('./t');
const seed = () => [
  ['labyrinth_profiles', JSON.stringify([{ id: 'p1', name: 'ALEX', level: 14, gold: 900 }, { id: 'p2', name: 'TAMI', level: 2 }])],
  ['labyrinth_active_profile', 'p1'], ['labyrinth_achievements', '{"counters":{},"unlocked":{"a":1}}'],
  ['labyrinth_leaderboard', '[{"n":"ALEX","s":5}]'], ['labyrinth_settings', '{"master":0.5}'],
  ['labyrinth_crashlog', '[1,2,3]'], ['labyrinth_heartbeat', '{}'], ['labyrinth_replay_p1', 'BIG'], ['other_app', 'x'],
];
const rig = (entries) => { const st = makeStorage(entries || seed()); const g = createGame({ seed: 3, storage: st }); return { g, st }; };

test('backup: holds every save key, and leaves out the crash log, the heartbeat, replays and other apps', () => {
  const { g } = rig(); const b = JSON.parse(g.eval('backupJSON()'));
  assertEq(b.app, 'hornfall'); assertEq(b.format, 1);
  for (const k of ['labyrinth_profiles', 'labyrinth_active_profile', 'labyrinth_achievements', 'labyrinth_leaderboard', 'labyrinth_settings']) assert(k in b.keys, k);
  for (const k of ['labyrinth_crashlog', 'labyrinth_heartbeat', 'labyrinth_replay_p1', 'other_app']) assert(!(k in b.keys), 'left out: ' + k);
});

test('backup: reads back what it wrote, and says who is in it', () => {
  const { g } = rig();
  const ok = g.eval('(function(){ const r=backupRead(backupText()); return r.ok?backupSummary(r.data):r.err; })()');
  assert(/2 PROFILES: ALEX \(LEVEL 14\), TAMI \(LEVEL 2\)/.test(ok), ok);
});

test('backup: a cut, edited or foreign text is refused with a reason', () => {
  const { g } = rig();
  assertEq(g.eval('backupRead("").ok'), false);
  assertEq(g.eval('backupRead("hello there").err'), 'THIS IS NOT A HORNFALL BACKUP');
  assertEq(g.eval('backupRead(JSON.stringify({app:"other",keys:{}})).err'), 'THIS IS NOT A HORNFALL BACKUP');
  assertEq(g.eval('(function(){ const j=backupJSON(); return backupRead(j.slice(0,j.length-20)).ok; })()'), false, 'cut short');
  assertEq(g.eval('(function(){ const d=backupMake(); d.keys.labyrinth_profiles=d.keys.labyrinth_profiles.replace("900","999999"); return backupRead(JSON.stringify(d)).err; })()'), 'THE BACKUP IS DAMAGED OR CUT SHORT');
  assertEq(g.eval('(function(){ const d=backupMake(); d.format=2; return backupRead(JSON.stringify(d)).err; })()'), 'THIS BACKUP IS FROM A NEWER VERSION OF THE GAME');
  assertEq(g.eval('(function(){ const keys={labyrinth_settings:"{}"}; return backupRead(JSON.stringify({app:"hornfall",format:1,keys,check:backupHash(keys)})).err; })()'), 'THE BACKUP HOLDS NO PROFILES');
});

test('backup: a key that is not a save is never written by a restore', () => {
  const { g, st } = rig();
  g.eval('(function(){ const keys={labyrinth_profiles:JSON.stringify([{id:"z",name:"Z"}]),evil_key:"1",labyrinth_crashlog:"x"}; const d={app:"hornfall",format:1,keys,check:0}; const clean={labyrinth_profiles:keys.labyrinth_profiles}; d.check=backupHash(clean); const r=backupRead(JSON.stringify(d)); backupApply(r.data); })()');
  assertEq(st.getItem('evil_key'), null); assertEq(st.getItem('labyrinth_crashlog'), '[1,2,3]', 'the crash log is left alone');
});

test('restore: replaces the saves on another device, drops its old replays, and keeps other keys', () => {
  const a = rig(); const text = a.g.eval('backupJSON()');
  const b = rig([['labyrinth_profiles', JSON.stringify([{ id: 'q', name: 'OLD', level: 1 }])], ['labyrinth_runsave_q', '{"x":1}'], ['labyrinth_replay_q', 'R'], ['other_app', 'keep']]);
  b.st.setItem('_in', text);
  assertEq(b.g.eval('(function(){ const r=backupRead(localStorage.getItem("_in")); return r.ok&&backupApply(r.data); })()'), true);
  assert(/ALEX/.test(b.st.getItem('labyrinth_profiles')), 'the profiles came over');
  assertEq(b.st.getItem('labyrinth_runsave_q'), null, 'the old run save went');
  assertEq(b.st.getItem('labyrinth_replay_q'), null, 'the old replay went');
  assertEq(b.st.getItem('other_app'), 'keep');
  assertEq(b.st.getItem('labyrinth_active_profile'), 'p1');
});

test('restore: one undo copy of what was there is kept, and undo puts it back', () => {
  const a = rig(); const text = a.g.eval('backupJSON()');
  const b = rig([['labyrinth_profiles', JSON.stringify([{ id: 'q', name: 'OLD', level: 1 }])]]);
  b.st.setItem('_in', text);
  b.g.eval('backupApply(backupRead(localStorage.getItem("_in")).data)');
  assert(/OLD/.test(b.g.eval('backupSummary(backupUndoData())')), 'the undo copy is the old saves');
  b.g.eval('backupApply(backupUndoData(),false)');
  assert(/OLD/.test(b.st.getItem('labyrinth_profiles')), 'put back');
  assert(!/ALEX/.test(b.st.getItem('labyrinth_profiles')));
});

test('restore: after it, nothing in memory is written over the restored saves', () => {
  const { g, st } = rig();
  g.eval('backupFreeze()'); const before = st.getItem('labyrinth_profiles');
  g.eval('profiles=[{id:"x",name:"WRONG"}]; saveProfiles(); totalRuns=1; initGame(); phase="PLAY"; saveRunState(true);');
  assertEq(st.getItem('labyrinth_profiles'), before);
  assert(![...st._map.keys()].some(k => k.indexOf('labyrinth_runsave_') === 0), 'no run save written');
});

test('backup screen: the button is in SETTINGS INFO, the screen scrolls by touch, and the file name carries the day', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'labyrinth.html'), 'utf8');
  assert(/id="setBackup"/.test(src)); assert(/#backupOv\{[^}]*touch-action:pan-y/.test(src));
  assert(/closest\('#backupOv'\)/.test(src), 'touchmove guard');
  const { g } = rig(); assert(/^hornfall-backup-\d{4}-\d\d-\d\d\.json$/.test(g.eval('backupFileName()')));
});

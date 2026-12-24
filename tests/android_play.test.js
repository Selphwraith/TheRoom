'use strict';
// android_play.test.js: PLAY_ACHIEVEMENTS_DESIGN slice P2, the Android side. scripts/android-play.js is run on a
// copy of the three files of a fresh Capacitor 8 project (tests/fixtures/android, from @capacitor/cli 8.7.2).
// The Java is not compiled here: that needs the Android SDK on Alex's PC.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { test, assert, assertEq } = require('./t');
const ROOT = path.join(__dirname, '..');
const play = require('../scripts/android-play');
const ids = require('../scripts/play-ids');
const list = require('../scripts/make-play-achievements').rows();
const read = f => fs.readFileSync(f, 'utf8');
const FIX = path.join(__dirname, 'fixtures', 'android');

function project(projectId, gradle) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hornfall-android-')), android = path.join(dir, 'android'), mobile = path.join(dir, 'mobile');
  fs.mkdirSync(path.join(android, 'app', 'src', 'main', 'res', 'values'), { recursive: true }); fs.mkdirSync(mobile);
  fs.copyFileSync(gradle || path.join(FIX, 'build.gradle'), path.join(android, 'app', 'build.gradle'));
  fs.copyFileSync(path.join(FIX, 'AndroidManifest.xml'), path.join(android, 'app', 'src', 'main', 'AndroidManifest.xml'));
  fs.copyFileSync(path.join(FIX, 'strings.xml'), path.join(android, 'app', 'src', 'main', 'res', 'values', 'strings.xml'));
  for (const f of ['MainActivity.java.template', 'PlayGamesPlugin.java.template', 'HornfallApp.java.template']) fs.copyFileSync(path.join(ROOT, 'mobile', f), path.join(mobile, f));
  fs.writeFileSync(path.join(mobile, 'play-ids.json'), JSON.stringify({ projectId, ids: {} }));
  const java = path.join(android, 'app', 'src', 'main', 'java', 'com', 'hornfall', 'labyrinth');
  return { android, mobile, java, gradle: () => read(path.join(android, 'app', 'build.gradle')), manifest: () => read(path.join(android, 'app', 'src', 'main', 'AndroidManifest.xml')), strings: () => read(path.join(android, 'app', 'src', 'main', 'res', 'values', 'strings.xml')) };
}

test('no Play Games project number yet: the full screen MainActivity and nothing else', () => {
  const p = project('');
  const r = play.apply(p.android, p.mobile);
  assertEq(r.play, false); assertEq(r.did.length, 1);
  assertEq(read(path.join(p.java, 'MainActivity.java')), read(path.join(ROOT, 'mobile', 'MainActivity.java.template')));
  assertEq(p.gradle(), read(path.join(FIX, 'build.gradle'))); assertEq(p.manifest(), read(path.join(FIX, 'AndroidManifest.xml')));
  assert(!fs.existsSync(path.join(p.java, 'PlayGamesPlugin.java')));
});

test('with the number: the plugin, the app class, the library, the manifest and the id; a second run changes nothing', () => {
  const p = project('123456789012');
  const r = play.apply(p.android, p.mobile);
  assertEq(r.play, true); assertEq(r.did.length, 6);
  const g = p.gradle(), m = p.manifest(), s = p.strings(), main = read(path.join(p.java, 'MainActivity.java'));
  assert(/dependencies \{\n {4}implementation "com\.google\.android\.gms:play-services-games-v2:\d+\.\d+\.\d+"/.test(g), 'the library, first in dependencies');
  assertEq(g.split('play-services-games-v2').length, 2);
  assert(/<application\s+android:name="\.HornfallApp"/.test(m), 'the app class');
  const app = m.slice(m.indexOf('<application'), m.indexOf('</application>'));
  assert(/<meta-data\s+android:name="com\.google\.android\.gms\.games\.APP_ID"\s+android:value="@string\/game_services_project_id" \/>/.test(app), 'the Play Games id, inside <application>');
  assert(m.includes('android:name=".MainActivity"') && m.includes('android.permission.INTERNET'), 'the rest is as it was');
  assert(s.includes('<string translatable="false" name="game_services_project_id">123456789012</string>') && s.includes('name="app_name"'));
  assert(main.indexOf('registerPlugin(PlayGamesPlugin.class);') > 0 && main.indexOf('registerPlugin(PlayGamesPlugin.class);') < main.indexOf('super.onCreate(savedInstanceState);'), 'registered before super.onCreate');
  assertEq(read(path.join(p.java, 'PlayGamesPlugin.java')), read(path.join(ROOT, 'mobile', 'PlayGamesPlugin.java.template')));
  assert(fs.existsSync(path.join(p.java, 'HornfallApp.java')));
  const again = play.apply(p.android, p.mobile);
  assertEq(again.did.length, 0, 'twice is the same');
  assertEq(p.gradle(), g); assertEq(p.manifest(), m); assertEq(p.strings(), s);
});

test('the signed build.gradle is taken too (copied over after a sync, the next sync puts the library back); a changed number is rewritten', () => {
  const p = project('123456789012', path.join(ROOT, 'mobile', 'app-build.gradle.signed'));
  play.apply(p.android, p.mobile);
  assert(p.gradle().includes('play-services-games-v2') && p.gradle().includes('signingConfig signingConfigs.release'));
  fs.writeFileSync(path.join(p.mobile, 'play-ids.json'), JSON.stringify({ projectId: '999999999999', ids: {} }));
  assertEq(play.apply(p.android, p.mobile).did.join(), path.join('app', 'src', 'main', 'res', 'values', 'strings.xml'));
  assert(p.strings().includes('>999999999999<') && !p.strings().includes('123456789012'));
});

test('a number that is not a number, or no Android project, is an error and changes nothing', () => {
  const p = project('CgkI_not_this');
  let msg = ''; try { play.apply(p.android, p.mobile); } catch (e) { msg = e.message; }
  assert(/projectId/.test(msg)); assert(!fs.existsSync(path.join(p.java, 'MainActivity.java')));
  msg = ''; try { play.apply(path.join(p.android, 'nowhere'), p.mobile); } catch (e) { msg = e.message; }
  assert(/cap add android/.test(msg));
});

test('the templates: our package, the four calls, setSteps and never increment, no long dashes', () => {
  const id = JSON.parse(read(path.join(ROOT, 'mobile', 'capacitor.config.json'))).appId;
  const plug = read(path.join(ROOT, 'mobile', 'PlayGamesPlugin.java.template')), app = read(path.join(ROOT, 'mobile', 'HornfallApp.java.template'));
  for (const j of [plug, app]) { assert(j.includes('package ' + id + ';')); assert(!/[\u2013\u2014]/.test(j)); }
  assert(/@CapacitorPlugin\(name = "PlayGames"\)/.test(plug));
  for (const m of ['status', 'unlock', 'setSteps', 'show']) assert(new RegExp('@PluginMethod\\s+public void ' + m + '\\(PluginCall call\\)').test(plug), m);
  assert(!/\.increment\(/.test(plug), 'never increment');
  assert(/PlayGamesSdk\.initialize\(this\)/.test(app));
  const page = read(path.join(ROOT, 'labyrinth.html'));
  assert(page.includes('window.Capacitor.Plugins.PlayGames') && !/increment/.test(page.slice(page.indexOf('const PlayAch='), page.indexOf('show(){ return this.call'))));
});

test('the table: mobile/play-ids.json holds only ids of ours, goes beside the page, and a sync runs the script', () => {
  const t = JSON.parse(read(path.join(ROOT, 'mobile', 'play-ids.json')));
  assert(typeof t.projectId === 'string' && t.ids && typeof t.ids === 'object');
  const ours = new Set(list.map(r => r.id));
  for (const k of Object.keys(t.ids)) assert(ours.has(k), k + ' is not an achievement of ours');
  assert(read(path.join(ROOT, 'scripts', 'build-www.js')).includes("path.join(out, 'play-ids.json')"));
  assert(/cap sync android && node \.\.\/scripts\/android-play\.js/.test(JSON.parse(read(path.join(ROOT, 'mobile', 'package.json'))).scripts.sync));
});

test('reading the console\'s export: by name however it is spelled, or by our id; the rest is reported', () => {
  assertEq(new Set(list.map(r => ids.key(r.name))).size, list.length, 'no two names read alike');
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="app_id" translatable="false">123456789012</string>
  <string name="package_name" translatable="false">com.hornfall.labyrinth</string>
  <string name="achievement_first_steps" translatable="false">CgkIxxxxxxxxEAIQAQ</string>
  <string name="achievement_allseeing" translatable="false">CgkIxxxxxxxxEAIQAg</string>
  <string name="achievement_stuns_iii" translatable="false">CgkIxxxxxxxxEAIQAw</string>
  <string name="achievement_something_else" translatable="false">CgkIxxxxxxxxEAIQBA</string>
</resources>
gold_1000, CgkIxxxxxxxxEAIQBQ`;
  const r = ids.read(xml, list);
  assertEq(r.projectId, '123456789012');
  assertEq(JSON.stringify(r.ids), JSON.stringify({ runs_5: 'CgkIxxxxxxxxEAIQAQ', perk_clarity_max: 'CgkIxxxxxxxxEAIQAg', stuns_50: 'CgkIxxxxxxxxEAIQAw', gold_1000: 'CgkIxxxxxxxxEAIQBQ' }));
  assertEq(r.unknown.join(), 'achievement_something_else');
  assertEq(r.missing.length, list.length - 4);
});

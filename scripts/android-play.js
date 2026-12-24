#!/usr/bin/env node
'use strict';
// android-play.js: puts the game's own files into the Android project that "npx cap add android" made
// (docs/HORNFALL_MASTER.md (PLAY_ACHIEVEMENTS_DESIGN), slice P2). Run from anywhere: node scripts/android-play.js
// "npm run sync" in mobile/ runs it after every sync.
//   Always: the full screen MainActivity (mobile/MainActivity.java.template).
//   When mobile/play-ids.json has a projectId (the Play Games project, a long number): the Play Games plugin, the app
//   class, the library in app/build.gradle, and the app class and Play Games id in AndroidManifest.xml and strings.xml.
// It changes nothing it has already changed: running it twice gives the same files.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const LIB = 'com.google.android.gms:play-services-games-v2';
const LIB_VERSION = '21.0.0'; // Google's sign in page names 21.0.0; raise it here when a newer one is wanted
const PKG = 'com.hornfall.labyrinth';

// Each of these takes the text of a file and returns it changed, or unchanged if the change is already there.
function gradle(text) {
  if (text.includes(LIB)) return text;
  const at = text.search(/^dependencies\s*\{[ \t]*\r?\n/m);
  if (at < 0) throw new Error('app/build.gradle: no dependencies block');
  const end = text.indexOf('\n', at) + 1;
  return text.slice(0, end) + '    implementation "' + LIB + ':' + LIB_VERSION + '" // Play Games achievements (scripts/android-play.js)\n' + text.slice(end);
}
function manifest(text) {
  const open = /<application\b[^>]*>/.exec(text);
  if (!open) throw new Error('AndroidManifest.xml: no <application>');
  let tag = open[0];
  if (/android:name\s*=/.test(tag)) { if (!/android:name\s*=\s*"\.HornfallApp"/.test(tag)) throw new Error('AndroidManifest.xml: <application> already names another class'); }
  else tag = tag.replace(/<application\b/, '<application\n        android:name=".HornfallApp"');
  let out = text.slice(0, open.index) + tag + text.slice(open.index + open[0].length);
  if (!out.includes('com.google.android.gms.games.APP_ID')) {
    const after = out.indexOf(tag) + tag.length;
    out = out.slice(0, after) + '\n\n        <meta-data\n            android:name="com.google.android.gms.games.APP_ID"\n            android:value="@string/game_services_project_id" />' + out.slice(after);
  }
  return out;
}
function strings(text, projectId) {
  const line = '<string translatable="false" name="game_services_project_id">' + projectId + '</string>';
  const had = /<string[^>]*name="game_services_project_id"[^>]*>[^<]*<\/string>/;
  if (had.test(text)) return text.replace(had, line);
  if (!text.includes('</resources>')) throw new Error('strings.xml: no </resources>');
  return text.replace('</resources>', '    ' + line + '\n</resources>');
}
function mainActivity(text, play) {
  if (!play || text.includes('registerPlugin(PlayGamesPlugin.class)')) return text;
  if (!text.includes('super.onCreate(savedInstanceState);')) throw new Error('MainActivity: no super.onCreate');
  return text.replace('super.onCreate(savedInstanceState);', 'registerPlugin(PlayGamesPlugin.class); // before super.onCreate, as Capacitor asks\n        super.onCreate(savedInstanceState);');
}

// android: the Android project folder. mobile: where the templates and play-ids.json are. Returns what it did.
function apply(android, mobile) {
  const did = [];
  const app = path.join(android, 'app'), java = path.join(app, 'src', 'main', 'java', ...PKG.split('.'));
  if (!fs.existsSync(path.join(app, 'build.gradle'))) throw new Error('no Android project at ' + android + ' (run "npx cap add android" in mobile/ first)');
  const write = (file, text) => { const was = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null; if (was !== text) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); did.push(path.relative(android, file)); } };
  const edit = (file, fn) => write(file, fn(fs.readFileSync(file, 'utf8')));
  const tpl = f => fs.readFileSync(path.join(mobile, f), 'utf8');
  let projectId = '';
  try { projectId = String(JSON.parse(tpl('play-ids.json')).projectId || '').trim(); } catch (e) {}
  if (projectId && !/^\d{6,}$/.test(projectId)) throw new Error('mobile/play-ids.json: projectId should be the Play Games project number, digits only');
  const play = !!projectId;
  write(path.join(java, 'MainActivity.java'), mainActivity(tpl('MainActivity.java.template'), play));
  if (play) {
    write(path.join(java, 'PlayGamesPlugin.java'), tpl('PlayGamesPlugin.java.template'));
    write(path.join(java, 'HornfallApp.java'), tpl('HornfallApp.java.template'));
    edit(path.join(app, 'build.gradle'), gradle);
    edit(path.join(app, 'src', 'main', 'AndroidManifest.xml'), manifest);
    edit(path.join(app, 'src', 'main', 'res', 'values', 'strings.xml'), t => strings(t, projectId));
  }
  return { play, did };
}
module.exports = { apply, gradle, manifest, strings, mainActivity, LIB, LIB_VERSION };
if (require.main === module) {
  try {
    const r = apply(path.join(ROOT, 'mobile', 'android'), path.join(ROOT, 'mobile'));
    console.log(r.play ? 'Play Games achievements: wired in.' : 'Play Games achievements: left out (mobile/play-ids.json has no projectId yet). Full screen only.');
    console.log(r.did.length ? 'changed: ' + r.did.join(', ') : 'nothing to change');
  } catch (e) { console.error('android-play: ' + e.message); process.exit(1); }
}

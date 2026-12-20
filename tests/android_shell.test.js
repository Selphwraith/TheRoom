'use strict';
// android_shell.test.js: the two hand-made files the Android project needs after "npx cap add android" (the project
// itself is not in the repo): the signed build.gradle and the full screen MainActivity. Chapter SHIPPING.
const fs = require('fs');
const path = require('path');
const { test, assert, assertEq } = require('./t');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('android shell: MainActivity hides the system bars, lets a swipe show them for a moment, and hides them again on focus', () => {
  const j = read('mobile/MainActivity.java.template'); const id = JSON.parse(read('mobile/capacitor.config.json')).appId;
  assert(j.includes('package ' + id + ';'), 'package is the app id ' + id);
  assert(/extends BridgeActivity/.test(j), 'still a Capacitor activity');
  assert(/BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE/.test(j), 'a swipe shows the bars for a moment only');
  assert(/hide\(WindowInsetsCompat\.Type\.systemBars\(\)\)/.test(j), 'both bars are hidden');
  assert(/onCreate[\s\S]*hideSystemBars\(\)/.test(j) && /onWindowFocusChanged[\s\S]*if \(hasFocus\) hideSystemBars\(\)/.test(j), 'hidden at start and when focus returns');
  assert(!/[\u2013\u2014]/.test(j), 'no long dashes');
});

test('android shell: the signed build.gradle template keeps the app id and reads its passwords from the keystore folder', () => {
  const g = read('mobile/app-build.gradle.signed'); const id = JSON.parse(read('mobile/capacitor.config.json')).appId;
  assert(g.includes('applicationId "' + id + '"') && g.includes('namespace = "' + id + '"'), 'app id');
  assert(/keystore\/keystore\.properties/.test(g) && /signingConfig signingConfigs\.release/.test(g), 'signing from mobile/keystore');
  assert(!/storePassword\s+["']/.test(g), 'no password written in the file');
});

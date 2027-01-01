'use strict';
// Assembles the deployable web bundle from the single-file source of truth.
//   node scripts/build-www.js <targetDir> [...moreTargetDirs]
// labyrinth.html → index.html, plus sounds/, sprites/, video/, fonts/, splash.jpg.
// Both the Electron wrapper (desktop/www) and the Capacitor wrapper
// (mobile/www) consume the output — labyrinth.html stays the only source.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const targets = process.argv.slice(2);
if (!targets.length) {
  console.error('usage: node scripts/build-www.js <targetDir> [...more]');
  process.exit(1);
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// Which build is this: 'commit · date', shown in SETTINGS, INFO and in the diagnostics. The commit is the one on GitHub,
// with a + when the game's files here were changed after it. No git on this machine: the day it was built.
function buildStamp() {
  const day = d => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  try {
    const [hash, secs] = git('log', '-1', '--format=%h %ct').split(' ');
    if (!/^[0-9a-f]{7,}$/.test(hash)) throw new Error('no commit');
    const dirty = git('status', '--porcelain', '--', 'labyrinth.html', 'sounds', 'sprites', 'video', 'fonts', 'splash.jpg') ? '+' : '';
    return hash + dirty + ' · ' + day(new Date(secs * 1000));
  } catch (e) { return 'made ' + day(new Date()); }
}
function stampPage(file, stamp) {
  const html = fs.readFileSync(file, 'utf8'), mark = "var BUILD_STAMP='';";
  if (html.split(mark).length !== 2) { console.error('build stamp: the line ' + mark + ' was not found once in labyrinth.html'); process.exit(1); }
  fs.writeFileSync(file, html.replace(mark, "var BUILD_STAMP='" + stamp + "';"));
}
const STAMP = buildStamp();

for (const t of targets) {
  const out = path.resolve(ROOT, t);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'labyrinth.html'), path.join(out, 'index.html'));
  stampPage(path.join(out, 'index.html'), STAMP);
  fs.copyFileSync(path.join(ROOT, 'splash.jpg'), path.join(out, 'splash.jpg'));
  copyDir(path.join(ROOT, 'sounds'), path.join(out, 'sounds'));
  copyDir(path.join(ROOT, 'video'), path.join(out, 'video')); // the opening video (docs/HORNFALL_MASTER.md (OPENING_VIDEO))
  copyDir(path.join(ROOT, 'sprites'), path.join(out, 'sprites'));
  copyDir(path.join(ROOT, 'fonts'), path.join(out, 'fonts')); // the two display fonts (docs/HORNFALL_MASTER.md (FONTS))
  // our achievement ids to Google Play's (docs/HORNFALL_MASTER.md (PLAY_ACHIEVEMENTS_DESIGN)); only the phone app reads it
  fs.copyFileSync(path.join(ROOT, 'mobile', 'play-ids.json'), path.join(out, 'play-ids.json'));
  console.log('built', out, '(' + STAMP + ')');
}

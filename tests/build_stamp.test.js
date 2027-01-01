'use strict';
// Which build is installed: scripts/build-www.js stamps the app's copy, SETTINGS, INFO shows it (1 Jan 2027).
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { createGame } = require('./env');
const { test, assert, assertEq } = require('./t');
const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'labyrinth.html'), 'utf8');

test('stamp: the build script writes the commit and its date into the app copy, and nothing else changes', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'stamp-'));
  try {
    execFileSync('node', [path.join(ROOT, 'scripts', 'build-www.js'), path.relative(ROOT, out)], { cwd: ROOT, stdio: 'pipe' });
    const page = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    const m = page.match(/var BUILD_STAMP='([^']*)';/); assert(m, 'the line is there');
    assert(/^([0-9a-f]{7,}\+? · |made )[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(m[1]), m[1]);
    let head = ''; try { head = execFileSync('git', ['log', '-1', '--format=%h'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) {}
    if (head) assert(m[1].startsWith(head), 'the commit checked out here: ' + head + ', got ' + m[1]);
    assertEq(page.replace(m[0], "var BUILD_STAMP='';") === SRC, true, 'the rest is the source, letter for letter');
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test('stamp: the source itself carries none', () => {
  assertEq(SRC.split("var BUILD_STAMP='';").length, 2);
});

test('stamp: INFO and the diagnostics say which build', () => {
  const g = createGame({ seed: 1 });
  assertEq(g.eval('buildLabel()'), 'not a stamped build');
  g.eval(`BUILD_STAMP='8b2ed0e · Dec 29, 2026'; 0`);
  assertEq(g.eval('buildLabel()'), 'build 8b2ed0e · Dec 29, 2026');
  assert(g.eval('crashReportText()').includes('build 8b2ed0e · Dec 29, 2026'));
  assert(/v\.textContent='Version '\+GAME_VERSION\+[^;]*buildLabel\(\)/.test(SRC), 'the INFO line uses it');
});

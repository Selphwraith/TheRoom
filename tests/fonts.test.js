'use strict';
// fonts.test.js: the two display fonts (Cinzel, Cinzel Decorative) are bundled in fonts/, so the game makes no web
// request for them. Chapter FONTS (in SHIPPING).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { test, assert, assertEq } = require('./t');
const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'labyrinth.html'), 'utf8');
const FILES = ['cinzel-latin-400-normal.woff2', 'cinzel-latin-700-normal.woff2', 'cinzel-latin-900-normal.woff2', 'cinzel-decorative-latin-700-normal.woff2'];

test('fonts: the page asks no website for fonts', () => {
  assert(!/fonts\.googleapis|fonts\.gstatic/.test(SRC), 'no Google Fonts link left');
  assert(!/<link[^>]+href="https?:/.test(SRC), 'no linked outside style sheet');
});

test('fonts: four @font-face rules point at files in fonts/, and the files are real woff2', () => {
  for (const f of FILES) {
    assert(SRC.includes("url(fonts/" + f + ")"), 'rule for ' + f);
    const b = fs.readFileSync(path.join(ROOT, 'fonts', f));
    assertEq(b.slice(0, 4).toString('latin1'), 'wOF2', f + ' is a woff2 file'); assert(b.length > 8000 && b.length < 60000, f + ' size');
  }
  assertEq((SRC.match(/@font-face\{/g) || []).length, 4);
  for (const fam of ["'Cinzel'", "'Cinzel Decorative'"]) assert(SRC.includes("font-family:" + fam + ";font-style:normal"), fam + ' is declared');
  assert(/font-display:swap/.test(SRC), 'text shows at once in a fallback while the file loads');
});

test('fonts: the licence travels with the files', () => {
  const t = fs.readFileSync(path.join(ROOT, 'fonts', 'OFL.txt'), 'utf8');
  assert(/SIL Open Font License, Version 1\.1/.test(t) && /Cinzel Decorative/.test(t) && /Natanael Gama/.test(t), 'OFL text and copyright lines');
  assert(!/[\u2013\u2014]/.test(t), 'no long dashes');
});

test('fonts: the bundle for both apps carries fonts/', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'wwwtest-'));
  execFileSync('node', [path.join(ROOT, 'scripts', 'build-www.js'), path.relative(ROOT, out)].map(String), { cwd: ROOT, stdio: 'pipe' });
  for (const f of FILES.concat(['OFL.txt'])) assert(fs.existsSync(path.join(out, 'fonts', f)), 'bundled: ' + f);
  assert(fs.existsSync(path.join(out, 'index.html')), 'the page is there too');
  fs.rmSync(out, { recursive: true, force: true });
});

test('fonts: the privacy page no longer mentions Google Fonts', () => {
  const t = fs.readFileSync(path.join(ROOT, 'docs', 'privacy-policy.html'), 'utf8');
  assert(!/Google Fonts|fonts\.googleapis|fonts\.gstatic/i.test(t), 'no Google Fonts paragraph');
  assert(/packed inside the game/.test(t), 'says the fonts are inside the game');
});

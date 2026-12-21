'use strict';
// docs_master.test.js: the design lives in docs/HORNFALL_MASTER.md and the root stays tidy
const fs = require('fs'), path = require('path');
const { test, assert, assertEq } = require('./t');
const ROOT = path.join(__dirname, '..');
const master = fs.readFileSync(path.join(ROOT, 'docs', 'HORNFALL_MASTER.md'), 'utf8');
const lines = master.split('\n');
let fence = false; const heads = [];
lines.forEach((l, i) => { if (l.startsWith('```')) fence = !fence; if (!fence) { const m = /^(#{2,3}) (.*)$/.exec(l); if (m) heads.push({ lvl: m[1].length, text: m[2], line: i }); } });
const parts = heads.filter(h => h.lvl === 2 && /^PART \d/.test(h.text));
const chapters = heads.filter(h => h.lvl === 3);

test('master: six parts in order, each with chapters, and every chapter name is unique', () => {
  assertEq(parts.map(p => p.text.split(':')[0]).join(','), 'PART 1,PART 2,PART 3,PART 4,PART 5,PART 6');
  assert(chapters.length >= 30, 'chapters: ' + chapters.length);
  assertEq(new Set(chapters.map(c => c.text)).size, chapters.length, 'unique chapter names');
  for (const c of chapters) assert(/^[A-Z][A-Z0-9_]+$/.test(c.text), 'chapter name in capitals: ' + c.text);
});

test('master: the contents list every part and every chapter', () => {
  const toc = master.slice(master.indexOf('## Contents'), master.indexOf('## PART 1'));
  for (const p of parts) assert(toc.includes('[' + p.text + ']'), 'contents has ' + p.text);
  for (const c of chapters) assert(toc.includes('[' + c.text + ']'), 'contents has ' + c.text);
});

test('master: the chapters the code and the rules point to are there', () => {
  for (const n of ['ARCHITECTURE', 'SYSTEMS_CHECKLIST', 'SOUNDS', 'CREDITS_ATTRIBUTIONS', 'TRAP_ROOMS_DESIGN', 'STEALTH_DESIGN', 'MAGIC_MIRROR_DESIGN', 'MINOTAUR_VOICES_DESIGN', 'PC_POLISH', 'SHIPPING', 'FEATURES', 'HOW_TO_WORK', 'REPO_MAP'])
    assert(chapters.some(c => c.text === n), n + ' chapter');
});

test('master: no em or en dashes, no leftover link to a deleted doc', () => {
  assertEq((master.match(/[\u2014\u2013]/g) || []).length, 0, 'dashes');
  assert(!/docs\/[A-Z_]+\.md/.test(master), 'a docs/NAME.md link in the master');
  const refs = [...master.matchAll(/chapter `([A-Z0-9_]+)`/g)].map(m => m[1]);
  for (const r of refs) assert(chapters.some(c => c.text === r), 'chapter `' + r + '` exists');
});

test('master: code, scripts and tests point at the master, not at a doc that is gone', () => {
  const dirs = [['labyrinth.html'], ...['tests', 'scripts'].map(d => fs.readdirSync(path.join(ROOT, d)).filter(f => fs.statSync(path.join(ROOT, d, f)).isFile()).map(f => path.join(d, f)))].flat();
  for (const f of dirs) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (f === path.join('tests', 'docs_master.test.js')) continue;
    for (const m of s.matchAll(/docs\/([A-Za-z_]+)\.md/g)) assertEq(m[1], 'HORNFALL_MASTER', f + ' names a doc that is gone: ' + m[0]);
  }
});

test('root: only the tidy set of files and folders is there', () => {
  const ok = new Set(['.git', '.gitignore', 'CLAUDE.md', 'README.md', 'labyrinth.html', 'splash.jpg', 'desktop', 'docs', 'fonts', 'relay', 'mobile', 'pixellab', 'scripts', 'sounds', 'sprites', 'store', 'tests', 'video', 'node_modules']);
  for (const f of fs.readdirSync(ROOT)) assert(ok.has(f), 'unexpected at the root: ' + f);
  assertEq(fs.readdirSync(path.join(ROOT, 'docs')).sort().join(','), 'HORNFALL_MASTER.md,privacy-policy.html,support.html', 'docs holds the master, the privacy page and the support page');
});

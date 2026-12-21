'use strict';
// pc_play.test.js: playing on a PC (docs/HORNFALL_MASTER.md, PC_PLAY). A page opened straight from the folder has no
// sound (the browser refuses to read the files), so the game says so once, and scripts/serve.js serves the folder.
const { test, assert, assertEq } = require('./t');
const { createGame } = require('./env');
const { spawnSync } = require('child_process');
const path = require('path');

test('pc: a page opened as a file says once that it has no sound, and how to get it; a served page says nothing', () => {
  const g = createGame({ seed: 41 });
  g.eval('window.__say=[]; var _st=showToast; showToast=function(m,d){ window.__say.push(String(m)); return _st(m,d); }; audioCtx={}; delete sounds.pickup;');
  g.eval('var location={protocol:"http:"}; soundFileNotice();'); assertEq(g.eval('window.__say.length'), 0, 'served: nothing said');
  g.eval('location={protocol:"file:"}; soundFileNotice();');
  assertEq(g.eval('window.__say.length'), 1); assert(/play-on-pc\.bat/.test(g.eval('window.__say[0]')), g.eval('window.__say[0]'));
  g.eval('soundFileNotice();'); assertEq(g.eval('window.__say.length'), 1, 'only once');
  const h = createGame({ seed: 42 }); h.eval('window.__say=[]; var _s=showToast; showToast=function(m,d){ window.__say.push(String(m)); return _s(m,d); }; audioCtx={}; sounds.pickup={}; var location={protocol:"file:"}; soundFileNotice();');
  assertEq(h.eval('window.__say.length'), 0, 'sounds that did load: nothing said');
});

test('pc: scripts/serve.js serves the page and the sounds from this folder and nothing outside it', () => {
  const script = `
    const { spawn } = require('child_process'), http = require('http');
    const p = spawn(process.execPath, [${JSON.stringify(path.join(__dirname, '..', 'scripts', 'serve.js'))}, '18771'], { stdio: ['ignore', 'pipe', 'pipe'] });
    const get = u => new Promise(r => { http.get({ host: '127.0.0.1', port: 18771, path: u }, res => { res.resume(); res.on('end', () => r(res.statusCode + ' ' + (res.headers['content-type'] || ''))); }).on('error', e => r('error')); });
    p.stdout.once('data', async () => { const out = {}; out.page = await get('/labyrinth.html'); out.root = await get('/'); out.sound = await get('/sounds/pickup.mp3'); out.up = await get('/%2e%2e/%2e%2e/etc/passwd'); out.none = await get('/nothing.here'); console.log(JSON.stringify(out)); p.kill(); });
    setTimeout(() => { p.kill(); process.exit(2); }, 8000);`;
  const r = spawnSync(process.execPath, ['-e', script], { encoding: 'utf8' });
  const o = JSON.parse((r.stdout || '{}').trim().split('\n').pop() || '{}');
  assert(/^200 text\/html/.test(o.page), 'the page: ' + o.page); assert(/^200 text\/html/.test(o.root), 'the address alone: ' + o.root);
  assert(/^200 audio\/mpeg/.test(o.sound), 'a sound: ' + o.sound); assert(/^403/.test(o.up), 'outside the folder: ' + o.up); assert(/^404/.test(o.none), 'a file that is not there: ' + o.none);
});

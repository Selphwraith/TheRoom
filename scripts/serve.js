'use strict';
// serve.js: shows the game from this folder at http://localhost:8080/labyrinth.html (docs/HORNFALL_MASTER.md, PC_PLAY).
// A page opened straight from a folder (file://) cannot read its sounds and music: the browser refuses it. Served like this
// it is a normal web page, and everything plays. No packages: Node only. Usage: node scripts/serve.js [port] [--open]
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.resolve(__dirname, '..');
const port = parseInt(process.argv.find(a => /^\d+$/.test(a)), 10) || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  let rel; try { rel = decodeURIComponent(req.url.split('?')[0]); } catch (e) { res.writeHead(400); return res.end('bad request'); }
  if (rel === '/') rel = '/labyrinth.html';
  const file = path.resolve(root, '.' + rel);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end('no'); } // nothing outside this folder
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
});
server.on('error', e => { console.log(e.code === 'EADDRINUSE' ? 'Port ' + port + ' is busy: close the other window, or run: node scripts/serve.js ' + (port + 1) : String(e)); process.exit(1); });
server.listen(port, '127.0.0.1', () => {
  const url = 'http://localhost:' + port + '/labyrinth.html';
  console.log('Hornfall is at ' + url + '\nLeave this window open while you play. Close it to stop.');
  if (process.argv.includes('--open')) {
    try { if (process.platform === 'win32') cp.exec('start "" "' + url + '"'); else cp.exec((process.platform === 'darwin' ? 'open "' : 'xdg-open "') + url + '"'); } catch (e) {}
  }
});

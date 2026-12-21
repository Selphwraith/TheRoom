'use strict';
// Hornfall relay on a plain PC or any Node host: the same rooms as relay/worker.js, with no Cloudflare.
// For trying online play on one machine or one home network, and for the checks in scripts/relay-check.js.
//   node relay/local.js [port]        then the game's relay address is  ws://<this machine>:<port>
// No packages needed: the web socket handshake and frames are done here (text frames only, which is all the game sends).
const http = require('http');
const crypto = require('crypto');
const relay = require('./room.js');

function startRelay(port, opts) {
  const o = opts || {};
  const rooms = new Map(), conns = new Map(); let nextConn = 0;
  const io = {
    now: () => Date.now(),
    send: (c, text) => { const k = conns.get(c); if (k && !k.done) { try { k.socket.write(frame(0x1, Buffer.from(text, 'utf8'))); } catch (e) {} } },
    close: (c) => { const k = conns.get(c); if (k && !k.done) { k.done = true; try { k.socket.write(frame(0x8, Buffer.alloc(0))); k.socket.end(); } catch (e) {} } conns.delete(c); }
  };
  function frame(op, payload) {
    const n = payload.length; let head;
    if (n < 126) head = Buffer.from([0x80 | op, n]);
    else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(n, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
    return Buffer.concat([head, payload]);
  }
  const server = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('Hornfall relay. Nothing to see here.'); });
  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    const url = new URL(req.url, 'http://x'), parts = url.pathname.split('/').filter(Boolean), token = url.searchParams.get('t') || '';
    if (!key) { socket.destroy(); return; }
    let kind = parts[0], code = '';
    if (kind === 'new') { do { code = relay.newCode(); } while (rooms.has(code) && !rooms.get(code).dead); kind = 'host'; }
    else if ((kind === 'host' || kind === 'join') && parts[1]) code = relay.cleanCode(parts[1]);
    if (!code) { socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return; }
    let room = rooms.get(code); const live = room && !room.dead;
    if (kind === 'host' && parts[0] !== 'new' && !live) { socket.end('HTTP/1.1 410 Gone\r\n\r\n'); return; }
    const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    socket.setNoDelay(true);
    const id = ++nextConn, k = { socket: socket, done: false, buf: Buffer.alloc(0), parts: [] }; conns.set(id, k);
    if (!live) {
      if (kind !== 'host') { io.send(id, JSON.stringify({ r: 'no', why: 'noroom' })); io.close(id); return; }
      room = relay.makeRoom(code, io, o.limits); rooms.set(code, room);
    }
    const r = room;
    const gone = () => { if (k.done) return; k.done = true; r.closed(id); conns.delete(id); };
    socket.on('close', gone); socket.on('error', gone);
    socket.on('data', (chunk) => {
      k.buf = Buffer.concat([k.buf, chunk]);
      for (;;) { // one frame at a time
        if (k.buf.length < 2) return;
        const fin = (k.buf[0] & 0x80) !== 0, op = k.buf[0] & 0x0f, masked = (k.buf[1] & 0x80) !== 0; let len = k.buf[1] & 0x7f, at = 2;
        if (len === 126) { if (k.buf.length < 4) return; len = k.buf.readUInt16BE(2); at = 4; }
        else if (len === 127) { if (k.buf.length < 10) return; len = Number(k.buf.readBigUInt64BE(2)); at = 10; }
        if (len > 4 * 1024 * 1024) { socket.destroy(); return; }
        const need = at + (masked ? 4 : 0) + len; if (k.buf.length < need) return;
        let data = k.buf.subarray(at + (masked ? 4 : 0), need);
        if (masked) { const mask = k.buf.subarray(at, at + 4); data = Buffer.from(data); for (let i = 0; i < data.length; i++) data[i] ^= mask[i & 3]; }
        k.buf = k.buf.subarray(need);
        if (op === 0x8) { gone(); try { socket.end(); } catch (e) {} return; }
        if (op === 0x9) { try { socket.write(frame(0xA, data)); } catch (e) {} continue; }
        if (op === 0x1 || op === 0x0) { k.parts.push(data); if (fin) { const text = Buffer.concat(k.parts).toString('utf8'); k.parts = []; r.message(id, text); } }
      }
    });
    if (kind === 'host') { if (!r.hostOpen(id, token)) { io.close(id); } } else r.joinOpen(id, token);
  });
  const timer = setInterval(() => { for (const [code, room] of rooms) { room.tick(); if (room.dead) rooms.delete(code); } }, 500);
  server.listen(port || 0);
  return { server: server, rooms: rooms, port: () => server.address().port, stop: () => { clearInterval(timer); for (const c of Array.from(conns.keys())) io.close(c); server.close(); } };
}

module.exports = { startRelay: startRelay };
if (require.main === module) {
  const port = Number(process.argv[2]) || 8787;
  startRelay(port);
  console.log('Hornfall relay listening. The game\'s relay address is ws://localhost:' + port);
}

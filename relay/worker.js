// Hornfall relay on Cloudflare Workers (docs/HORNFALL_MASTER.md (MULTIPLAYER_DESIGN), step R4).
// The Worker answers three addresses, all web sockets:
//   /new            a host opens a room and is given its code
//   /host/CODE?t=   a host comes back to his room after a dropped connection
//   /join/CODE      a device joins a room (with ?t= to come back to its place)
// Each room is one Durable Object named by its code. The room's rules are in room.js; this file only joins them to
// Cloudflare's sockets. Nothing is stored.
import relay from './room.js';

const misses = new Map(); // wrong codes by address (kept only in this Worker's memory: a brake, not a wall)
const MISS_MAX = 20, MISS_MS = 10 * 60 * 1000;
function missed(ip) { const now = Date.now(); const m = misses.get(ip); if (!m || now - m.at > MISS_MS) { misses.set(ip, { at: now, n: 1 }); return 1; } m.n++; return m.n; }
function tooManyMisses(ip) { const m = misses.get(ip); return !!m && Date.now() - m.at <= MISS_MS && m.n >= MISS_MAX; }

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Hornfall relay. Nothing to see here.', { status: 200, headers: { 'content-type': 'text/plain' } });
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    const parts = url.pathname.split('/').filter(Boolean);
    const token = url.searchParams.get('t') || '';
    const to = (code, kind) => env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(new Request('https://room/' + kind + '?code=' + encodeURIComponent(code) + '&t=' + encodeURIComponent(token), { headers: request.headers }));
    if (parts[0] === 'new') {
      for (let i = 0; i < 8; i++) { const res = await to(relay.newCode(), 'host'); if (res.status !== 409) return res; } // (a code already in use: another)
      return new Response('busy', { status: 503 });
    }
    if ((parts[0] === 'host' || parts[0] === 'join') && parts[1]) {
      const code = relay.cleanCode(parts[1]); if (!code) return new Response('bad code', { status: 400 });
      if (parts[0] === 'join' && tooManyMisses(ip)) return new Response('slow down', { status: 429 });
      const res = await to(code, parts[0]);
      if (res.headers.get('x-hornfall') === 'noroom') missed(ip);
      return res;
    }
    return new Response('not found', { status: 404 });
  }
};

export class Room {
  constructor(state, env) { this.conns = new Map(); this.n = 0; this.room = null; this.timer = null; }
  async fetch(request) {
    const url = new URL(request.url), kind = url.pathname.slice(1), code = url.searchParams.get('code') || '', token = url.searchParams.get('t') || '';
    const live = this.room && !this.room.dead;
    if (kind === 'host' && live && (!token || !this.room.host || token !== this.room.host.token)) return new Response('taken', { status: 409 });
    if (kind === 'host' && !live && token) return new Response('gone', { status: 410 });
    const pair = new WebSocketPair(); const client = pair[0], server = pair[1];
    server.accept();
    const id = ++this.n; this.conns.set(id, server);
    if (!live) {
      if (kind !== 'host') { // no such room: he is told why, then the socket closes
        try { server.send(JSON.stringify({ r: 'no', why: 'noroom' })); server.close(1000, 'noroom'); } catch (e) {}
        this.conns.delete(id);
        return new Response(null, { status: 101, webSocket: client, headers: { 'x-hornfall': 'noroom' } });
      }
      this.room = relay.makeRoom(code, {
        now: () => Date.now(),
        send: (c, text) => { const ws = this.conns.get(c); if (ws) { try { ws.send(text); } catch (e) {} } },
        close: (c) => { const ws = this.conns.get(c); this.conns.delete(c); if (ws) { try { ws.close(1000, 'bye'); } catch (e) {} } }
      });
    }
    const room = this.room;
    server.addEventListener('message', (e) => { if (typeof e.data === 'string') room.message(id, e.data); });
    const gone = () => { room.closed(id); this.conns.delete(id); };
    server.addEventListener('close', gone); server.addEventListener('error', gone);
    if (kind === 'host') room.hostOpen(id, token); else room.joinOpen(id, token);
    if (!this.timer) this.timer = setInterval(() => { // the room's clock: places kept for the dropped, and its own end
      if (this.room) this.room.tick();
      if (!this.room || this.room.dead) { clearInterval(this.timer); this.timer = null; this.room = null; }
    }, 1000);
    return new Response(null, { status: 101, webSocket: client });
  }
}

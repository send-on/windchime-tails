import { DurableObject } from 'cloudflare:workers'; import { Relay, code5 } from './relay.js';
// Rooms for Windchime Tails. Each phone runs its own game; a room only passes small notes between up to four cats.
// A room keeps nothing: no names, no accounts, no history. It sleeps between notes and closes when it has been quiet for a while.
const allowed = (env, o) => (env.ORIGINS || '').split(',').some((q) => { q = q.trim(); if (!q) return false; if (q === o) return true; const i = q.indexOf('*'); return i > 0 && o.startsWith(q.slice(0, i)) && o.endsWith(q.slice(i + 1)) && !o.slice(q.slice(0, i).length, o.length - q.slice(i + 1).length).includes('.'); });
const knocks = new Map(); const often = (ip) => { const now = Date.now(); if (knocks.size > 5000) knocks.clear(); const k = knocks.get(ip); if (!k || now - k.t > 60000) { knocks.set(ip, { t: now, n: 1 }); return false; } return ++k.n > 40; };
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (u.pathname === '/') return new Response('Windchime Tails rooms'); const m = /^\/room\/([A-Z]{5})$/.exec(u.pathname); if (!m || !code5(m[1])) return new Response('Not here', { status: 404 }); if (req.headers.get('Upgrade') !== 'websocket') return new Response('Rooms speak WebSocket', { status: 426 });
    if (!allowed(env, req.headers.get('Origin') || '')) return new Response('Not from there', { status: 403 }); if (often(req.headers.get('CF-Connecting-IP') || '')) return new Response('Slow down', { status: 429 }); return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  },
};
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.r = new Relay({ all: () => ctx.getWebSockets(), get: (w) => w.deserializeAttachment(), set: (w, v) => w.serializeAttachment(v), alarm: async (ms) => { if ((await ctx.storage.getAlarm()) == null) await ctx.storage.setAlarm(Date.now() + ms); } }); }
  async fetch(req) { const u = new URL(req.url), [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); await this.r.enter(b, u.searchParams.get('new') === '1'); return new Response(null, { status: 101, webSocket: a }); }
  webSocketMessage(w, m) { this.r.note(w, m); } webSocketClose(w) { this.r.left(w); } webSocketError(w) { this.r.left(w); }
  async alarm() { await this.r.sweep(); }
}

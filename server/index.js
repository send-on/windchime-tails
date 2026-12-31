import { DurableObject } from 'cloudflare:workers'; import { Relay, code5 } from './relay.js'; import { clean, merge, nameKey } from '../src/game/keep.js';
// Rooms for Windchime Tails. Each phone runs its own game; a room only passes small notes between up to four cats.
// A room keeps nothing and closes when it has been quiet for a while. Saves are kept under a player name: just the name and the game, no password.
// Anyone who types a name can open its game. That is how the owner wants it: it is a game for fun.
const allowed = (env, o) => (env.ORIGINS || '').split(',').some((q) => { q = q.trim(); if (!q) return false; if (q === o) return true; const i = q.indexOf('*'); return i > 0 && o.startsWith(q.slice(0, i)) && o.endsWith(q.slice(i + 1)) && !o.slice(q.slice(0, i).length, o.length - q.slice(i + 1).length).includes('.'); });
const knocks = new Map(); const often = (ip) => { const now = Date.now(); if (knocks.size > 5000) knocks.clear(); const k = knocks.get(ip); if (!k || now - k.t > 60000) { knocks.set(ip, { t: now, n: 1 }); return false; } return ++k.n > 60; };
async function save(req, env, u) {
  const o = req.headers.get('Origin') || '', ok = allowed(env, o), H = { 'Access-Control-Allow-Origin': ok ? o : 'null', 'Access-Control-Allow-Methods': 'GET, PUT', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store' }, say = (v, status = 200) => Response.json(v, { status, headers: H }); if (!ok) return say({ error: 'not from there' }, 403); if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  let n; try { n = nameKey(decodeURIComponent(u.pathname.slice(6))); } catch { n = ''; } if (n.length < 2) return say({ error: 'name' }, 400); if (often(req.headers.get('CF-Connecting-IP') || '')) return say({ error: 'slow down' }, 429); const s = env.SAVES.get(env.SAVES.idFromName(n)); if (req.method === 'GET') return say({ save: await s.read() }); if (req.method !== 'PUT') return say({ error: 'method' }, 405);
  const t = await req.text(); if (t.length > 16000) return say({ error: 'too big' }, 413); let d; try { d = JSON.parse(t); } catch { return say({ error: 'not a save' }, 400); } if (!d || typeof d !== 'object' || Array.isArray(d)) return say({ error: 'not a save' }, 400); await s.keep(d); return say({ ok: true });
}
export class Saved extends DurableObject { // one for each player name
  async read() { return (await this.ctx.storage.get('save')) ?? null; }
  async keep(d) { d = clean(d); const now = Date.now() + 60000; d.time = Math.min(d.time, now); d.run = Math.min(d.run, now); const old = await this.read(); await this.ctx.storage.put('save', old ? merge(old, d) : d); }
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (u.pathname === '/') return new Response('Windchime Tails rooms'); if (u.pathname.startsWith('/save/')) return save(req, env, u); const m = /^\/room\/([A-Z]{5})$/.exec(u.pathname); if (!m || !code5(m[1])) return new Response('Not here', { status: 404 }); if (req.headers.get('Upgrade') !== 'websocket') return new Response('Rooms speak WebSocket', { status: 426 });
    if (!allowed(env, req.headers.get('Origin') || '')) return new Response('Not from there', { status: 403 }); if (often(req.headers.get('CF-Connecting-IP') || '')) return new Response('Slow down', { status: 429 }); return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  },
};
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.r = new Relay({ all: () => ctx.getWebSockets(), get: (w) => w.deserializeAttachment(), set: (w, v) => w.serializeAttachment(v), alarm: async (ms) => { if ((await ctx.storage.getAlarm()) == null) await ctx.storage.setAlarm(Date.now() + ms); } }); }
  async fetch(req) { const u = new URL(req.url), [a, b] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(b); await this.r.enter(b, u.searchParams.get('new') === '1'); return new Response(null, { status: 101, webSocket: a }); }
  webSocketMessage(w, m) { this.r.note(w, m); } webSocketClose(w) { this.r.left(w); } webSocketError(w) { this.r.left(w); }
  async alarm() { await this.r.sweep(); }
}

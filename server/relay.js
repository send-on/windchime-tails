// What a room does, apart from where it runs, so that it can be tested anywhere.
export const MAX = 4, QUIET = 10 * 60000, LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; export const code5 = (c) => c.length === 5 && [...c].every((q) => LETTERS.includes(q));
const RATE = 16, BURST = 40, LONG = 320;
// host: all() every open socket, get/set a small record kept with a socket, alarm(ms) wake me later
export class Relay {
  constructor(host) { this.h = host; this.b = new Map(); }
  now() { return Date.now(); }
  live() { return this.h.all().filter((w) => w.readyState === undefined || w.readyState === 1).filter((w) => this.h.get(w)?.i); }
  send(w, t) { try { w.send(t); } catch {} }
  tell(from, t) { for (const w of this.live()) if (w !== from) this.send(w, t); }
  async enter(w, fresh) { const o = this.live().filter((q) => q !== w); if (!o.length && !fresh) { this.h.set(w, { i: 0 }); w.close(4004, 'no room'); return; } if (o.length >= MAX) { this.h.set(w, { i: 0 }); w.close(4001, 'full'); return; } const used = o.map((q) => this.h.get(q).i); let i = 1; while (used.includes(i)) i++; this.h.set(w, { i, s: '', t: this.now() }); this.send(w, 'w' + JSON.stringify([i, o.map((q) => { const k = this.h.get(q); return [k.i, k.s]; })])); await this.h.alarm(QUIET / 2); }
  // p: where I am (many a second), a: who I am (kept for whoever comes later), e: something happened
  note(w, m) {
    const k = this.h.get(w); if (!k?.i) return; if (typeof m !== 'string' || m.length > LONG || !'pae'.includes(m[0])) { w.close(4002, 'bad note'); this.left(w); return; } const now = this.now(), b = this.b.get(k.i) || { n: BURST, t: now }; b.n = Math.min(BURST, b.n + ((now - b.t) / 1000) * RATE); b.t = now; this.b.set(k.i, b); if (b.n < 1) { if (m[0] !== 'p') { w.close(4003, 'too many'); this.left(w); } return; } b.n--;
    if (m[0] === 'a') { k.s = m.slice(1); k.t = now; this.h.set(w, k); } else if (now - k.t > 60000) { k.t = now; this.h.set(w, k); } this.tell(w, m[0] + k.i + m.slice(1));
  }
  left(w) { const k = this.h.get(w); if (!k?.i) return; this.h.set(w, { i: 0 }); this.b.delete(k.i); this.tell(w, 'x' + k.i); }
  async sweep() { const now = this.now(), l = this.live(); if (!l.length) return; const last = Math.max(...l.map((w) => this.h.get(w).t)); if (now - last > QUIET) { for (const w of l) { w.close(4005, 'quiet'); this.h.set(w, { i: 0 }); } return; } await this.h.alarm(QUIET / 2); }
}

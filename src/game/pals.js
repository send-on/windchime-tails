import { rng } from '../core/math.js'; import { store } from './save.js'; import { CATS, ORDER } from './cats.js'; import { COURSES, RACES, TWISTS } from '../world/courses.js'; import { Friends, dayNo, dayName } from '../net/friends.js'; import { Ghost, Taker } from './ghost.js';
// Friends in the races: the race of the day, the crew's times on every course, and whose ghost flies along.
// Whatever is raced is known by a key: a course (hub, wash…) or 'day'. The best flight of each stays on this device with its ghost, and goes to the crew when there is one.
// wt1 names these six courses. If a course or its start ever moves, make it wt2 here and on the server (server/ghosts in the cat-runner repository), or old times and ghosts no longer fit.
export const GAME = 'wt1'; const PRIZE = 15, turn = (b, a, k) => rng(k + b).shuffle([...a]);
// in turns: every one once, in a new order each time, and never the same twice in a row
const inTurn = (n, A, k) => { const N = A.length, b = Math.floor(n / N), a = turn(b, A, k); if (a[0] === turn(b - 1, A, k)[N - 1]) [a[0], a[1]] = [a[1], a[0]]; return a[n % N]; };
// the same pet as in Mackerel Run that day
export const petOf = (day) => inTurn(dayNo(day), ORDER, 9000);
export function raceOf(day) { const n = dayNo(day); return { day, id: inTurn(n, RACES, 7000), twist: inTurn(n, Object.keys(TWISTS), 5000), pet: petOf(day) }; }
const fit = (r) => (r && typeof r === 'object' && r.t > 0 && typeof r.g === 'string' ? r : null);
export class Pals {
  constructor(g) { this.g = g; this.f = new Friends(GAME, g.env.pals); this.B = {}; const d = store.get('gh.day', null); this.d = d && typeof d === 'object' && typeof d.day === 'string' ? d : { day: '', tries: 0 }; const r = store.get('days', null); this.row = r && r.n > 0 && typeof r.last === 'string' ? r : { n: 0, last: '' }; const b = store.get('board', null); if (b?.c && Array.isArray(b.rows) && Array.isArray(b.crew)) this.B[b.c] = b; this.names = b?.crew || []; }
  get today() { return raceOf(this.f.day); }
  course(k, day = this.f.day) { return k === 'day' ? 'd:' + day : k; }
  // your best flight: { t, v (pet), g (ghost), q (which rings through the middle), sent }
  mine(k) { return k === 'day' ? (this.d.day === this.f.day ? fit(this.d.best) : null) : fit(store.get('gh.' + k, null)); }
  get tries() { return this.d.day === this.f.day ? this.d.tries : 0; }
  get streak() { return dayNo(this.f.day) - dayNo(this.row.last || '2000-01-01') <= 1 ? this.row.n : 0; }
  board(k) { return (this.f.on && this.B[this.course(k)]) || null; }
  get crew() { return this.f.on ? this.names.filter((c) => c.p !== this.f.me.id) : []; }
  put(c, v) { if (!v || v.error) return; if (v.me) this.f.me.id = v.me; this.B[c] = { c, at: Date.now(), rows: v.rows || [], crew: v.crew || [] }; this.names = v.crew || []; if (c[0] === 'd') store.set('board', { c, at: 0, rows: v.rows || [], crew: this.names }); }
  // asks for the crew's times on a course, at most once every two minutes, and brings along a flight of yours that has not arrived yet
  async load(k, force) { const f = this.f; if (!f.on) return null; const c = this.course(k), m = this.mine(k), b = this.B[c]; if (!force && b && Date.now() - b.at < 120000 && (!m || m.sent)) return b; this.busy ||= {}; return (this.busy[c] ||= (async () => { try { if (m && !m.sent) return await this.send(k); const v = await f.board(c); this.put(c, v); return v; } finally { delete this.busy[c]; } })()); }
  async send(k, day = this.d.day) { const f = this.f, m = k === 'day' ? fit(this.d.best) : this.mine(k), c = this.course(k, day); if (!f.on || !m) return null; const v = await f.send(c, { score: Math.round(m.t * 100), data: { v: m.v }, ghost: m.g }); if (!v || v.status === 429 || v.status >= 500) return null; m.sent = 1; this.write(k, m); this.put(c, v); return v; } // an answer, even a no, means there is nothing to send again
  write(k, m) { if (k === 'day') { this.d.best = m || this.d.best; store.set('gh.day', this.d); } else store.set('gh.' + k, m); }
  // a new name or a new crew: say so, and let every best flight go there once
  async greet() { if (!this.f.on) return; for (const id of RACES) { const m = this.mine(id); if (m) { m.sent = 0; this.write(id, m); } } this.B = {}; if (this.mine('day')) await this.send('day'); else { const c = this.course('day'); this.put(c, await this.f.send(c)); } }
  // everyone with a time on it, the fastest first
  list(k) { const id = this.f.me.id, m = this.mine(k), L = (this.board(k)?.rows || []).filter((r) => r.p !== id && r.s > 0).map((r) => ({ p: r.p, name: r.n, t: r.s / 100, v: CATS[r.v] ? r.v : 'freya', g: r.g })); if (m) L.push({ me: 1, name: this.f.me.nick || 'You', t: m.t, v: m.v, g: m.g }); return L.sort((a, b) => a.t - b.t); }
  place(k) { const L = this.list(k), i = L.findIndex((r) => r.me); return i < 0 || L.length < 2 ? null : [i + 1, L.length]; }
  // who flies along: the next one to beat, the leader, your own best, then anybody else
  along(k, start, rings) { const g = this.g, L = this.list(k).filter((r) => r.g), me = L.findIndex((r) => r.me), F = L.filter((r) => !r.me), max = g.q.far ? 2 : 3; if (g.opt.ghosts === false) return []; const A = [me > 0 ? L[me - 1] : me < 0 ? F[F.length - 1] : null, F[0], L[me], ...F]; return [...new Set(A.filter(Boolean))].slice(0, max).map((r) => { const h = new Ghost(r.g, start), s = h.times(rings); s[s.length - 1] ||= r.t; return { ...r, ghost: h, s }; }); }
  begin(D) { if (D) { if (this.d.day !== D.day) this.d = { day: D.day, tries: 0 }; this.d.tries++; store.set('gh.day', this.d); } return new Taker(); }
  // a race is over. Answers what it means: { best, was, prize }
  end(r) {
    const k = r.D ? 'day' : r.id, was = r.D ? (this.d.day === r.D.day ? fit(this.d.best) : null) : this.mine(k), o = { k, best: false, was: was?.t || 0, prize: 0 }; if (r.D && this.d.day !== r.D.day) return o;
    if (r.D && this.row.last !== r.D.day) { this.row = { n: dayNo(r.D.day) - dayNo(this.row.last || '2000-01-01') === 1 ? this.row.n + 1 : 1, last: r.D.day }; store.set('days', this.row); o.prize = PRIZE; } if (!was || r.time < was.t) { o.best = true; this.write(k, { t: r.time, v: r.cat, g: r.take.text(), q: r.q.join(''), sent: 0 }); } return o;
  }
  // the text to paste: one mark for every ring, a star where it went right through the middle
  text(base) { const m = this.mine('day'), T = this.today; if (!m) return ''; return `Windchime Tails, ${dayName(T.day)}\n${COURSES[T.id].name}${TWISTS[T.twist].name ? `, ${TWISTS[T.twist].name.toLowerCase()}` : ''}\n${CATS[T.pet].name}: ${m.t.toFixed(2)} s\n${[...(m.q || '')].map((q) => (q === '1' ? '⭐' : '⭕')).join('')}\n${this.f.on ? this.f.link(base) : base + '?daily'}`; }
}

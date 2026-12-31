// Friends without accounts: a nickname, and a crew that anyone with its link can join. Shared by the pet games (the same file in each); the other end is server/ghosts in the cat-runner repository.
// Nothing leaves the phone before a name was typed, and the game plays on when nobody answers.
export const HOST = 'https://pet-ghosts.cozy-cat-games.workers.dev', ZONE = 'America/Los_Angeles';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', isCrew = (c) => typeof c === 'string' && /^[A-HJ-NP-Z2-9]{8}$/.test(c);
const word = (n, set) => { const a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, (x) => set[x % set.length]).join(''); };
export const cleanName = (n) => String(n ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const home = () => /(^|\.)climbing\.life$/.test(location.hostname || '');
// --- the day changes at midnight in California, for everybody at the same moment
let fmt = null; const parts = (t) => { fmt ||= new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }); const o = {}; for (const p of fmt.formatToParts(t)) o[p.type] = p.value; return o; };
export const dayOf = (t) => { const p = parts(t); return `${p.year}-${p.month}-${p.day}`; };
export const nextDay = (t) => { const d = dayOf(t); let a = t, b = t + 26 * 3600e3; while (b - a > 500) { const m = (a + b) / 2; if (dayOf(m) === d) a = m; else b = m; } return b; }; // looked up, so it is right on the days the clocks change too
export const dayNo = (d) => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
export const dayName = (d, o = { month: 'short', day: 'numeric' }) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }).format(Date.parse(d + 'T00:00:00Z'));
export class Friends {
  // env: { fetch, url, now } for tests
  constructor(game, env = {}) { this.game = game; this.env = env; this.url = env.url || HOST; this.skew = 0; this.off = false; this.me = this.read(); }
  // kept on this phone, and in a cookie for the other games on climbing.life, so a name has to be typed only once
  read() {
    let a = null, b = null; try { a = JSON.parse(localStorage.getItem('pets.me')); } catch {} try { const m = home() && /(?:^|; )pets=([^;]*)/.exec(document.cookie); if (m) b = JSON.parse(decodeURIComponent(m[1])); } catch {} const fit = (v) => v && typeof v === 'object' && /^[\w-]{22}$/.test(v.key); a = fit(a) ? a : null; b = fit(b) ? b : null; if (a && b && a.key !== b.key && !a.nick) a = null; const m = a || b;
    const crews = [...new Set([...(a?.crews || []), ...(b && (!a || a.key === b.key) ? b.crews || [] : [])])].filter((c) => isCrew(c) && !(m.left || []).includes(c)).slice(0, 6); return m ? { key: m.key, nick: cleanName((b && a && a.key === b.key && (b.at || 0) > (a.at || 0) ? b : m).nick), crews, left: (m.left || []).slice(-20), at: m.at || 0 } : { key: word(22, B64), nick: '', crews: [], left: [], at: 0 };
  }
  write() { const v = JSON.stringify(this.me); try { localStorage.setItem('pets.me', v); } catch {} try { if (home()) document.cookie = `pets=${encodeURIComponent(v)}; domain=.climbing.life; path=/; max-age=34000000; SameSite=Lax; Secure`; } catch {} }
  get on() { return !!this.me.nick && this.me.crews.length > 0; }
  get now() { return (this.env.now ? this.env.now() : Date.now()) + this.skew; }
  get day() { return dayOf(this.now); }
  get left() { return Math.max(0, nextDay(this.now) - this.now) / 1000; }
  // the id the others see, made one way from the key that stays here
  async id() { if (this.me.id) return this.me.id; try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pets:' + this.me.key)); return (this.me.id = Array.from(new Uint8Array(h).slice(0, 8), (x) => x.toString(16).padStart(2, '0')).join('')); } catch { return ''; } }
  name(n) { n = cleanName(n); if (!n) return false; this.me.nick = n; this.me.at = Date.now(); this.write(); return true; }
  // the crew behind your invitation: your first one, or a new one
  crew() { if (!this.me.crews.length) { this.me.crews.push(word(8, ABC)); this.write(); } return this.me.crews[0]; }
  has(c) { return this.me.crews.includes(c); }
  join(c) { if (!isCrew(c)) return false; this.me.left = this.me.left.filter((x) => x !== c); if (!this.has(c)) this.me.crews = [c, ...this.me.crews].slice(0, 6); this.write(); return true; }
  link(base, more = '') { return `${base}?crew=${this.crew()}${more}`; }
  async ask(path, body, ms = 7000) {
    const f = this.env.fetch || fetch, c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await f(this.url + path, body ? { method: 'POST', body: JSON.stringify(body), signal: c.signal } : { signal: c.signal }), v = await r.json(); if (v?.now) { const s = v.now - (this.env.now ? this.env.now() : Date.now()); this.skew = Math.abs(s) > 60000 ? s : 0; } this.off = r.status >= 500; return r.ok ? v : { error: v?.error || r.status, status: r.status }; } catch { this.off = true; return null; } finally { clearTimeout(t); }
  }
  // who did what on a course. crews: to look into one before joining it
  async board(course, { want = 2, crews = this.me.crews } = {}) { if (!crews.length) return null; const v = await this.ask(`/board?game=${this.game}&course=${course}&crews=${crews.join()}&me=${await this.id()}&want=${want}`); return v && !v.error ? v : null; }
  async ghost(course, p) { const v = await this.ask(`/ghost?game=${this.game}&course=${course}&p=${p}`); return v && !v.error ? v : null; }
  // run: { score, data, ghost }, or nothing to say only who you are. Answers with the board. null: not reached, try again later
  async send(course, run, want = 2) { if (!this.on) return null; const { key, nick, crews } = this.me; return this.ask('/run', { key, nick, crews, game: this.game, course, want, ...run }); }
  async leave(c) { this.me.crews = this.me.crews.filter((x) => x !== c); this.me.left.push(c); this.write(); return this.ask('/forget', { key: this.me.key, crew: c }); }
  // takes the name and every run off the server, and starts over here
  async forget() { const v = await this.ask('/forget', { key: this.me.key }); if (!v || v.error) return false; this.me = { key: word(22, B64), nick: '', crews: [], left: [], at: Date.now() }; this.write(); return true; }
}
// hands a text to the phone's own share sheet, or puts it on the clipboard: 'shared', 'copied', '' (closed) or null (neither worked)
export async function share(text, sheet) {
  if (sheet && navigator.share) try { await navigator.share({ text }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return ''; } try { await navigator.clipboard.writeText(text); return 'copied'; } catch {} try { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const k = document.execCommand('copy'); t.remove(); return k ? 'copied' : null; } catch { return null; }
}
export const to64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s); };
export const from64 = (s) => { try { return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); } catch { return new Uint8Array(0); } };

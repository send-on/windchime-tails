import { fresh, clean, merge, niceName, nameKey } from './keep.js'; import { ROOMS } from '../net/where.js';
export const store = { get(k, d) { try { const v = localStorage.getItem('wt.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('wt.' + k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem('wt.' + k); } catch {} } };
const KEYS = Object.keys(fresh()); export const pick = (s) => { const o = {}; for (const k of KEYS) o[k] = s[k]; return o; };
// Progress. It is always kept on this device. With a player name it is also kept online at resting points, so that it can go on anywhere.
export class Save {
  constructor(name, url) { this.name = niceName(name); this.slot = this.name && this.name !== 'main' ? 'n.' + nameKey(this.name) : 'main'; const s = store.get('save.' + this.slot); Object.assign(this, clean(s)); this.isNew = !s; this.away = ''; Object.defineProperty(this, 'url', { value: url ?? ROOMS.replace(/^ws/, 'http') }); }
  get online() { return !!(this.name && this.url); }
  write() { this.time = Date.now(); store.set('save.' + this.slot, pick(this)); this.isNew = false; this.dirty = true; }
  wipe() { const run = Date.now(); Object.assign(this, fresh(), { run }); this.write(); return this.push(); }
  take(d) { Object.assign(this, merge(pick(this), d)); store.set('save.' + this.slot, pick(this)); this.isNew = false; }
  // up to the server. Called at resting points, never while running about
  async push(last) { if (!this.online || !this.dirty) return; this.dirty = false; try { const r = await fetch(`${this.url}/save/${encodeURIComponent(nameKey(this.name))}`, { method: 'PUT', body: JSON.stringify(pick(this)), headers: { 'content-type': 'text/plain' }, keepalive: !!last }); if (!r.ok) throw 0; this.away = 'ok'; } catch { this.dirty = true; this.away = 'no'; } }
}
// What is kept under a name: a save, null when the name is free, or undefined when nobody could be asked
export async function lookUp(name, url = ROOMS.replace(/^ws/, 'http'), ms = 4000) { if (!url) return undefined; const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(`${url}/save/${encodeURIComponent(nameKey(name))}`, { signal: c.signal, cache: 'no-store' }); if (!r.ok) return undefined; const j = await r.json(); return j.save ? clean(j.save) : null; } catch { return undefined; } finally { clearTimeout(t); } }
export const here = (name) => { const s = store.get('save.n.' + nameKey(name)); return s ? clean(s) : null; };
export { niceName, nameKey, merge };

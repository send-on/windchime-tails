import { ORDER } from './cats.js';
export const store = { get(k, d) { try { const v = localStorage.getItem('wt.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('wt.' + k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem('wt.' + k); } catch {} } };
const fresh = () => ({ v: 1, cat: 'bowser', xp: { bowser: 0, reggie: 0, freya: 0 }, coins: 0, chimes: [], yarn: [], tins: [], gear: ['pack'], wear: { bowser: { back: 'pack' }, reggie: { back: 'pack' }, freya: { back: 'pack' } }, pack: { snack: 2, yarn: 1 }, quick: 'snack', flags: {}, met: [], area: 'hub', time: 0 });
// Progress, kept on this device. Broken or old saves are mended rather than thrown away.
export class Save {
  constructor(slot) { this.slot = slot; const d = fresh(), s = store.get('save.' + slot); if (s && typeof s === 'object') for (const k in d) { const v = s[k]; if (v === undefined || v === null || typeof v !== typeof d[k] || Array.isArray(v) !== Array.isArray(d[k])) continue; d[k] = k === 'xp' || k === 'wear' ? { ...d[k], ...v } : v; } if (!ORDER.includes(d.cat)) d.cat = 'bowser'; for (const k of ORDER) d.xp[k] = Number.isFinite(d.xp[k]) ? d.xp[k] : 0; Object.assign(this, d); this.isNew = !s; }
  write() { const o = {}; for (const k in fresh()) o[k] = this[k]; o.time = Date.now(); store.set('save.' + this.slot, o); this.isNew = false; }
  wipe() { store.del('save.' + this.slot); }
}

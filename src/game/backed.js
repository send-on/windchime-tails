// What is worth a second copy, and how two devices become one: the game itself (merged as keep.js says), the best flights with their ghosts, and the days in a row. For src/net/backup.js; the game needs none of this.
// Settings and today's tries stay with each device. A sign-in goes with one game: the one that was open when it was first used, and not with other names on the same device.
import { clean as tidy, merge as one } from './keep.js'; import { store, pick } from './save.js'; import { CATS, ORDER, levelOf } from './cats.js'; import { COURSES, RACES } from '../world/courses.js'; import { TOTAL } from '../world/areas/index.js'; import { Backup, table } from '../net/backup.js';
const IDS = RACES.flatMap((id) => ORDER.map((c) => `${id}.${c}`)), day = (d) => (/^\d{4}-\d\d-\d\d$/.test(d) ? d : '');
const sorted = (s) => { for (const k of ['chimes', 'yarn', 'tins', 'gear', 'met']) s[k].sort(); return s; }; // in one order, so that two devices with the same things have the same save
const flight = (m) => (m && typeof m === 'object' && m.t > 0 && m.t < 3600 && typeof m.g === 'string' && m.g.length < 14000 && /^[\w+/=-]*$/.test(m.g) ? { t: m.t, v: CATS[m.v] ? m.v : 'freya', g: m.g, q: /^[01]{0,60}$/.test(m.q) ? m.q : '' } : undefined);
export const clean = (s) => (s && typeof s === 'object' && !Array.isArray(s) && s.save && typeof s.save === 'object' ? { save: sorted(tidy(s.save)), best: table(s.best, (m, k) => (RACES.includes(k) ? flight(m) : undefined)), split: table(s.split, (a, k) => (IDS.includes(k) && Array.isArray(a) && a.length < 60 && a.every((x) => x > 0 && x < 3600) ? a.map(Number) : undefined)), days: { n: Math.max(0, Math.min(1e5, s.days?.n | 0)), last: day(s.days?.last) } } : null);
export function merge(a, b) {
  const save = one(a.save, b.save), best = {}, split = {}; for (const k of RACES) { const x = a.best[k], y = b.best[k], m = !y || (x && x.t <= y.t) ? x : y; if (m) best[k] = m; } // the splits belong to the time they were flown with
  for (const k of IDS) { const x = a.split[k], y = b.split[k], q = 'race.' + k, m = !y || (x && (a.save.flags[q] || 1e9) <= (b.save.flags[q] || 1e9)) ? x : y; if (m) split[k] = m; }
  return { save, best, split, days: a.days.last === b.days.last ? (a.days.n >= b.days.n ? a.days : b.days) : a.days.last > b.days.last ? a.days : b.days };
}
export const tell = ({ save: s }) => `Level ${Math.max(...ORDER.map((c) => levelOf(s.xp[c])))}, ${s.chimes.length} of ${TOTAL} chimes, ${s.coins} biscuits`;
export function backup(g) {
  const pin = () => store.get('pin', null) ?? g.save.slot, mine = () => (g.save.slot === pin() ? (g.save.isNew ? null : pick(g.save)) : store.get('save.' + pin(), null));
  const B = new Backup({ game: 'windchime-tails', url: 'https://windchime-tails.climbing.life/', old: ['windchime-tails.vercel.app'], clean, merge, tell, run: (d) => d.save.run,
    read: () => { const save = mine(); return save && { save, best: Object.fromEntries(RACES.map((id) => [id, store.get('gh.' + id, null)])), split: Object.fromEntries(IDS.map((k) => [k, store.get('split.' + k, null)])), days: g.pals?.row }; },
    calm: () => g.state === 'menu' && !g.busy && !g.net.on,
    take: (d) => {
      d = structuredClone(d); const S = g.save, was = S.chimes.length + S.yarn.length; if (B.signed && store.get('pin', null) === null) store.set('pin', S.slot); store.set('save.' + pin(), d.save); for (const id of RACES) { const o = store.get('gh.' + id, null), m = d.best[id]; if (m) store.set('gh.' + id, { ...m, sent: o?.t === m.t && o.g === m.g ? o.sent : 0 }); } for (const k in d.split) store.set('split.' + k, d.split[k]); store.set('days', d.days); g.pals.row = d.days;
      if (S.slot === pin()) { Object.assign(S, d.save); S.isNew = false; S.dirty = true; g.shown(was !== S.chimes.length + S.yarn.length); }
    },
    friends: () => g.pals.f, friended: () => { g.pals.greet(); g.ui.todayBtn(); }, before: () => { if (store.get('pin', null) === null) store.set('pin', g.save.slot); },
    look: { ink: '#fff6e6', paper: '#3b2f3a', accent: '#ee7259', on: '#fff6e6', font: '"Figtree Variable",system-ui,sans-serif', head: '"Cherry Bomb One",system-ui,sans-serif', round: '18px' } });
  // a nameless game that gets a name is still the same game
  B.renamed = (from, to) => { if (store.get('pin', null) === from) store.set('pin', to); };
  B.elsewhere = () => (B.signed && g.save.slot !== pin() ? (pin() === 'main' ? 'the game without a name' : 'another name') : ''); return B;
}

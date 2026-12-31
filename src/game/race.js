import { COURSES, RACES, medalOf, raceKey } from '../world/courses.js'; import { Track, sail } from '../world/hoops.js'; import { launch, soar, V0, PUFFS } from './soar.js'; import { CATS, ORDER } from './cats.js'; import { store } from './save.js'; import { S } from '../gfx/fx.js'; import { clamp, damp, wrapAngle } from '../core/math.js';
// Gliding races. A run is counted in fixed steps of 1/120 of a second from a standing start, with nothing left to chance: the same wishes at the same steps always fly the same line.
const R = () => Math.random() - 0.5, HZ = 120, RANK = { gold: 3, silver: 2, bronze: 1, done: 0 }, PRIZE = [0, 10, 20, 40], BODY = 0.55;
export class Race {
  constructor(g) { this.g = g; this.run = null; }
  // ---- what is on record
  best(id, cat) { const v = this.g.save.flags[raceKey(id, cat)]; return typeof v === 'number' && v > 0 ? v : 0; }
  top(id) { let b = 0, c = null; for (const k of ORDER) { const v = this.best(id, k); if (v && (!b || v < b)) { b = v; c = k; } } return { t: b, cat: c }; }
  rank(id, cat) { const t = cat ? this.best(id, cat) : this.top(id).t; return t ? RANK[medalOf(id, t)] : -1; }
  get golden() { return RACES.every((id) => this.rank(id) === 3); }
  open(id) { return !!this.g.save.flags['seen.' + id]; }
  // how far the camera leans towards the next ring
  get lead() { const r = this.run, q = r && r.st === 'go' && this.track.rings[r.k], p = this.g.p; return q ? clamp(wrapAngle(Math.atan2(q.x - p.x, q.z - p.z) - p.yaw) * 0.55, -0.75, 0.75) : 0; }
  // ---- before and after
  start(id = this.g.L.id) {
    const g = this.g, p = g.p, C = COURSES[id]; if (!C || g.L.id !== id || g.busy) return; if (this.run) this.clear(); g.ui.closeSheet(); g.menuOpen = false; g.state = 'play'; g.talking = null; g.input.clear(); g.eye.shot = null; g.L.def.reset?.(g.L); g.sound.boss?.(false); g.ui.boss?.(null); g.clock?.(0);
    const T = (this.track = new Track(g, C)), s = T.start; this.run = { id, C, cat: p.id, k: 0, n: 0, st: 'count', ct: 3.2, splits: [], stars: 0, last: { ...s }, old: store.get('split.' + id + '.' + p.id, null), was: this.best(id, p.id), hold: 0, far: 0 };
    p.reset(); launch(p, s); p.vx = p.vz = 0; p.racing = true; p.over = 9; p.inv = 0; g.eye.snap(p); g.eye.pitch = 0.2; this.wear(g.cats[p.id], p.id, true); for (const l of T.lifts) g.L.drafts.push(l); g.sound.low = 0.5; g.ui.race(true); g.net.moved?.(); g.sound.play('whoosh'); this.seen = store.get('raced', 0);
  }
  wear(c, id, on) { const o = on ? sail(id, c, this.g.save && c === this.g.cats[id] ? this.golden : false) : null; c.wear('sail', o); for (const k of c.worn.back?.userData.parts || []) k.visible = !on; }
  clear() { const g = this.g, p = g.p, r = this.run; if (!r) return; this.run = null; g.L.drafts = g.L.drafts.filter((d) => !this.track.lifts.includes(d)); this.track.dispose(); this.track = null; this.wear(g.cats[r.cat], r.cat, false); p.racing = false; p.over = 0; p.glide = false; p.bank = 0; p.st = 'air'; g.sound.low = 1; g.ui.race(false); }
  // back to the post, on foot
  leave(quiet) { const g = this.g, r = this.run; if (!r) return; const id = r.id, [x, z, y] = COURSES[id].at; this.clear(); g.eye.shot = null; const go = () => { const a = [x + Math.sin(y + 0.5) * 2.2, z + Math.cos(y + 0.5) * 2.2]; g.p.place(a[0], g.L.at(a[0], a[1]) + 0.1, a[1], y + 0.5 + Math.PI); g.eye.snap(g.p); }; if (quiet) return; g.sound.play('whoosh'); g.fade(async () => go()); }
  again() { const g = this.g, id = this.run?.id || g.L.id; g.eye.shot = null; this.start(id); }
  // ---- one step of a run. w: the wishes, with sx and sy as the thumb feels them
  step(dt, w) {
    const g = this.g, p = g.p, r = this.run; if (g.menuOpen) return; if (r.st === 'count') { const a = Math.ceil(r.ct); r.ct -= dt; const b = Math.ceil(r.ct); p.t += dt; if (b !== a && b >= 0) { g.ui.count(b || 'Go!'); g.sound.play(b ? 'tick3' : 'go'); } if (r.ct <= 0) { r.st = 'go'; launch(p, r.last); g.eye.kick = 0.6; p.e('flap'); } return; }
    if (r.st === 'end') { r.et += dt; p.v = damp(p.v, 0, 2.2, dt); p.vy = damp(p.vy, 0, 3, dt); p.turn = p.bank = damp(p.bank, 0, 5, dt); p.vx = Math.sin(p.yaw) * p.v; p.vz = Math.cos(p.yaw) * p.v; if (g.L.col.walls(p.x + p.vx * dt, p.y, p.z + p.vz * dt, 0.6, 0.2, 0.8).hit) p.v = 0; else { p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; } if (!r.shown && r.et > 1.5) { r.shown = true; g.ui.result(r); } return; }
    r.n++; if (r.hold > 0) { r.hold -= dt; return; } if (w.actP) { this.back(); return; } const q = this.track.rings[r.k], x = p.x, y = p.y, z = p.z; soar(p, dt, w, q); const a = (x - q.x) * q.nx + (y + BODY - q.y) * q.ny + (z - q.z) * q.nz, b = (p.x - q.x) * q.nx + (p.y + BODY - q.y) * q.ny + (p.z - q.z) * q.nz;
    if (a * b <= 0 && a !== b) { const u = a / (a - b), d = Math.hypot(x + (p.x - x) * u - q.x, y + (p.y - y) * u + BODY - q.y, z + (p.z - z) * u - q.z); if (d < q.r + 0.55) { this.pass(q, d, (r.n - 1 + u) / HZ); return; } if (d < q.r + 3.5 && a < 0) { g.sound.play('whiff'); r.miss = p.t; } }
    if (p.y < (g.L.def.floor ?? -12) + 1 || (g.L.waterY(p.x, p.z, p.y) != null && g.L.wat.void) || p.scrape > 0.8) { this.back(true); return; } const D = Math.hypot(p.x - q.x, p.z - q.z); if (D > Math.hypot(r.last.x - q.x, r.last.z - q.z) + 48) { this.back(true); return; } r.far = r.miss && D > 9 ? r.far + dt : 0; if (r.far > 2.5 && !r.told) { r.told = true; g.toast('Missed one?', g.ui.touch ? 'The paw takes you back to the last ring' : 'J takes you back to the last ring'); }
  }
  pass(q, d, t) {
    const g = this.g, p = g.p, r = this.run, star = d < q.r * 0.46, C = r.C; r.splits.push(Math.round(t * 100) / 100); r.k++; r.miss = 0; r.far = 0; if (star) r.stars++; const nx = this.track.rings[r.k]; r.last = { x: q.x, y: q.y - BODY, z: q.z, yaw: nx ? Math.atan2(nx.x - q.x, nx.z - q.z) : p.yaw, v: V0 };
    p.v += star ? 2.8 : 1.4; if (q.gust) { p.v += 4.5; p.blast = Math.max(p.blast, 0.5); } if (q.blast) { p.v = q.blast[0]; p.vy = q.blast[1]; p.blast = 1.5; } p.puffs = Math.min(PUFFS, p.puffs + 1); this.track.passed(r.k - 1); g.sound.ring(C.tune[(r.k - 1) % C.tune.length], star, !nx); g.eye.kick = q.blast ? 1.6 : star ? 0.5 : 0.3; g.cats[p.id].rig.sq.v += star ? 6 : 3; if (q.blast) { g.sound.play('sneeze'); g.shake(0.6); g.puffs(22, q.x, q.y - 1, q.z - 2, 12, 0xffffff, 0.4); }
    g.fx.burst(star ? 16 : 9, (i) => { const a = (i / (star ? 16 : 9)) * 6.283, c = Math.cos(a) * q.r, s = Math.sin(a) * q.r; return { s: star && i % 2 ? S.STAR : S.PETAL, x: q.x + q.sx * c, y: q.y + s, z: q.z + q.sz * c, vx: p.vx * 0.35 + q.sx * c * 1.6, vy: s * 1.6, vz: p.vz * 0.35 + q.sz * c * 1.6, size: star ? 0.22 : 0.17, life: 0.7, spin: 5, color: [0xffe08a, 0xf7a6b8, 0x9fd8f0][i % 3], add: star && i % 2 ? 1 : 0 }; });
    const o = r.old?.[r.k - 1]; g.ui.split(star, o ? t - o : null); if (!nx) this.finish(t);
  }
  back(fell) { const g = this.g, p = g.p, r = this.run; g.puffs(8, p.x, p.y + 0.5, p.z, 4); launch(p, { ...r.last, puffs: p.puffs }); r.hold = 0.35; r.miss = 0; r.far = 0; g.eye.snap(p); g.eye.pitch = 0.2; g.puffs(8, p.x, p.y + 0.5, p.z, 4); g.sound.play(fell ? 'bloop' : 'swap'); }
  finish(t) {
    const g = this.g, r = this.run, s = g.save, id = r.id, cat = r.cat; t = Math.max(0.01, Math.round(t * 100) / 100); const had = Math.max(0, this.rank(id)), mine = this.rank(id, cat), gold = this.golden; r.st = 'end'; r.et = 0; r.time = t; r.medal = medalOf(id, t); r.rec = !r.was || t < r.was; r.prize = 0; if (r.rec) { s.flags[raceKey(id, cat)] = t; store.set('split.' + id + '.' + cat, r.splits); }
    for (let k = had + 1; k <= RANK[r.medal]; k++) r.prize += PRIZE[k]; if (r.prize) { s.coins += r.prize; g.ui.coins(); } if (RANK[r.medal] > Math.max(0, mine)) g.gain(8 * RANK[r.medal]); r.sails = !gold && this.golden; g.cheerT = 0; g.eye.shot = { front: true, t: 0, T: 1e9 }; g.sound.play(RANK[r.medal] ? 'win' : 'gear'); const p = g.p; g.fx.burst(26, (i) => ({ s: i % 3 ? S.STAR : S.PETAL, x: p.x + R() * 2, y: p.y + 1 + R(), z: p.z + R() * 2, vx: p.vx * 0.5 + R() * 8, vy: 2 + Math.random() * 5, vz: p.vz * 0.5 + R() * 8, g: 5, size: 0.2, life: 1.4, spin: 4, color: [0xffe08a, 0xf7a6b8, 0x9fd8f0][i % 3], add: i % 3 ? 1 : 0 })); store.set('raced', (this.seen || 0) + 1); g.keep();
  }
  event(e) { // sounds and little sights of flying
    const g = this.g, p = g.p, x = p.x, y = p.y, z = p.z, A = g.sound, sq = g.cats[p.id].rig.sq; if (e.k === 'flap') { A.play('flap'); sq.v += 5; g.fx.burst(6, (i) => ({ s: S.PUFF, x: x + (i % 2 ? 1 : -1) * Math.cos(p.yaw) * 1.1, y: y + 0.5, z: z - (i % 2 ? 1 : -1) * Math.sin(p.yaw) * 1.1, vx: p.vx * 0.5 + R(), vy: -4, vz: p.vz * 0.5 + R(), size: 0.18, grow: 0.5, life: 0.45, a: 0.8 })); return true; }
    if (e.k === 'burst') { A.play('dart'); g.eye.kick = 0.9; sq.v -= 5; g.fx.burst(12, (i) => ({ s: i % 2 ? S.STAR : S.PUFF, x: x + R(), y: y + 0.5 + R() * 0.6, z: z + R(), vx: -p.vx * 0.2 + R() * 3, vy: R() * 2, vz: -p.vz * 0.2 + R() * 3, size: 0.17, life: 0.6, spin: 6, color: i % 2 ? 0xffe08a : 0xffffff, add: i % 2 })); return true; }
    if (e.k === 'dry') { A.play('no'); g.ui.dry(); return true; } if (e.k === 'brush') { A.play('land', { v: 0.5, s: 0 }); g.shake(0.25); g.puffs(5, x, y + 0.5, z, 4); return true; } if (e.k === 'hop') { A.play('jump', { n: 1, v: CATS[p.id].voice }); sq.v += 6; g.puffs(5, x, y + 0.1, z, 4); return true; } if (e.k === 'skip') { A.play('splash'); g.splash(x, e.y, z, 9); sq.v += 6; return true; } if (e.k === 'bounce') { A.play('spring'); sq.v += 9; return true; } return false;
  }
  draw(dt, t) { const r = this.run; if (!r) return; this.track.draw(dt, t, r); if (r.st === 'go') { const p = this.g.p; if (p.v > 18 && Math.random() < dt * 40) for (const s of [-1, 1]) this.g.fx.add({ s: S.PUFF, x: p.x + s * Math.cos(p.yaw) * 1.25, y: p.y + 0.62 - s * p.bank * 0.9, z: p.z - s * Math.sin(p.yaw) * 1.25, size: 0.07, life: 0.55, a: 0.7 }); } this.g.ui.raceTick(r, this.track); }
}

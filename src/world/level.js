import * as THREE from 'three'; import { Geo, F, SF } from './geo.js'; import { Leaves } from './leaves.js'; import { Collide, Mover } from './collide.js'; import { worldMaterial, leafMaterial, skyMaterial, waterMaterial, loadSky, L as LY } from '../gfx/paint.js'; import { U, LAMPS } from '../gfx/surface.js'; import { rng, clamp, lerp, damp, smooth, TAU } from '../core/math.js'; import { Kit } from './kit.js'; import { Pickups } from './pickups.js';
// One place in the world: its land, what stands on it, what moves, and the rules for wind and water there.
export class Level {
  constructor(game, def) {
    this.g = game; this.def = def; this.id = def.id; this.t = 0; this.group = new THREE.Group(); this.q = game.q; this.geo = new Geo(def.seed || 7); this.leaf = new Leaves((def.seed || 7) * 3 + 1, this.q.grass); this.col = new Collide(); this.movers = []; this.actors = []; this.drafts = []; this.waters = []; this.triggers = []; this.lampList = []; this.halo = []; this.wind = { x: 0.6, z: 0.2 }; this.windTo = { x: 0.6, z: 0.2 }; this.rand = rng((def.seed || 7) * 11 + 5); this.kit = new Kit(this); this.pick = new Pickups(this); this.timers = []; this.warps = []; this.spots = {}; this.flags = {};
    const tx = game.tex; this.mat = worldMaterial(tx); this.mat2 = worldMaterial(tx, { two: true, key: 'two' }); this.leafMat = leafMaterial(tx);
  }
  // builds in steps so that a loading screen can move
  *make() {
    const d = this.def, sk = { tSky: { value: null }, uZen: { value: new THREE.Vector3(...d.zenith) } }; this.sky = sk; const dome = (this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), skyMaterial(sk))); dome.frustumCulled = false; dome.renderOrder = -10; this.group.add(dome);
    d.build(this); yield; this.col.set.fromGeo(this.geo); this.col.build(); yield; d.fill(this); yield; for (const g of this.geo.build()) { const m = new THREE.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); } this.geo = null; yield; for (const g of this.leaf.build()) { const m = new THREE.Mesh(g, this.leafMat); m.matrixAutoUpdate = false; this.group.add(m); } this.leaf = null; yield; for (const w of this.waters) this.makeWater(w); this.pick.build(); yield;
  }
  async paint() { const t = await loadSky(this.def.sky, this.q, (f) => this.g.pixels(this.g.base + f)); this.sky.tSky.value = t; }
  // hands this place's colours to every material
  mood() {
    const m = this.def.mood, S = (u, v) => U[u].value.set(...v), T = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, W = (h) => T(h).map((v) => v * 1); S('uSun', m.sun || [0.55, 0.75, 0.3]); U.uSun.value.normalize(); S('uLit', m.lit || [1.1, 1.04, 0.92]); S('uShA', m.shA || [0.47, 0.55, 0.76]); S('uShB', m.shB || [0.55, 0.66, 0.82]); S('uVeil', T(m.veil ?? 0xcfe9f0)); S('uVeilP', m.veilP || [24, 0.007, 0.8]); U.uDark.value = m.dark || 0; U.uGT.value.set(LY[m.top || 'grass'], LY[m.side || 'rock'], LY[m.path || 'dirt'], 0); S('uTopA', W(m.topA ?? 0xffffff)); S('uTopB', W(m.topB ?? 0xf4f0c8)); S('uSide', W(m.sideC ?? 0xffffff)); S('uPath', W(m.pathC ?? 0xffffff));
  }
  makeWater(w) {
    let shore = null, bounds = null; if (w.shore) { const [x0, z0, x1, z1] = w.shore, st = w.res || 1.6, nx = Math.min(256, Math.round((x1 - x0) / st)), nz = Math.min(256, Math.round((z1 - z0) / st)), a = new Float32Array(nx * nz), INF = 1e3; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + ((i + 0.5) / nx) * (x1 - x0), z = z0 + ((j + 0.5) / nz) * (z1 - z0); a[j * nx + i] = this.col.floor(x, w.y + 0.6, z, true).y > w.y - 0.15 || this.col.floor(x, w.y + 60, z, true).y > w.y ? 0 : INF; }
      const sx = (x1 - x0) / nx; for (let p = 0; p < 2; p++) { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let v = a[j * nx + i]; if (i) v = Math.min(v, a[j * nx + i - 1] + sx); if (j) v = Math.min(v, a[(j - 1) * nx + i] + sx); if (i && j) v = Math.min(v, a[(j - 1) * nx + i - 1] + sx * 1.414); a[j * nx + i] = v; } for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { let v = a[j * nx + i]; if (i < nx - 1) v = Math.min(v, a[j * nx + i + 1] + sx); if (j < nz - 1) v = Math.min(v, a[(j + 1) * nx + i] + sx); if (i < nx - 1 && j < nz - 1) v = Math.min(v, a[(j + 1) * nx + i + 1] + sx * 1.414); a[j * nx + i] = v; } }
      const px = new Uint8Array(nx * nz * 4); for (let i = 0; i < nx * nz; i++) { px[i * 4] = 255 * clamp(1 - a[i] / (w.reach || 8)); px[i * 4 + 3] = 255; } shore = new THREE.DataTexture(px, nx, nz); shore.minFilter = shore.magFilter = THREE.LinearFilter; shore.needsUpdate = true; bounds = [x0, z0, x1 - x0, z1 - z0]; }
    const g = w.r ? new THREE.CircleGeometry(w.r, 40) : new THREE.PlaneGeometry(w.w, w.d); g.rotateX(-Math.PI / 2); const m = (w.mesh = new THREE.Mesh(g, waterMaterial(this.sky, { ...w.look, shore, bounds }))); m.position.set(w.x || 0, w.y, w.z || 0); m.renderOrder = -1; this.group.add(m);
  }
  // ---- questions the player asks
  updraft(x, y, z) { let v = 0; for (const d of this.drafts) if (!d.off && y > d.y0 - 0.5 && y < d.y1) { const r = Math.hypot(x - d.x, z - d.z); if (r < d.r) v = Math.max(v, d.v * clamp((d.y1 - y) / 2.5)); } return v; }
  windAt(x, y, z) { return this.def.gusty ? this.windPush : null; }
  waterY(x, z, y) { let h = null; for (const w of this.waters) { if (w.r ? Math.hypot(x - (w.x || 0), z - (w.z || 0)) > w.r : Math.abs(x - (w.x || 0)) > w.w / 2 || Math.abs(z - (w.z || 0)) > w.d / 2) continue; if (y < w.y + 0.6 && y > w.y - 6 && (h == null || w.y > h)) { h = w.y; this.wat = w; } } return h; }
  wade(p) { const w = this.wat; if (w.hot && !p.s.soft) { this.g.hot(p, w); return 'hot'; } if (w.void) { this.g.fell(); return 'void'; } return 'swim'; }
  // ---- while playing
  mover(o) { const ge = new Geo(3); o.build(ge); const mesh = new THREE.Mesh(ge.build(true), o.two ? this.mat2 : this.mat); mesh.castShadow = o.shadow !== false; mesh.receiveShadow = true; const m = new Mover(ge, mesh); Object.assign(m, { x: o.x || 0, y: o.y || 0, z: o.z || 0, yaw: o.yaw || 0, move: o.move, onLand: o.onLand, name: o.name, soft: o.soft, hit: o.hit, data: o.data || {}, still: !o.move }); m.place(true); this.col.movers.push(m); this.movers.push(m); this.group.add(mesh); return m; }
  add(a) { this.actors.push(a); if (a.obj) this.group.add(a.obj); a.L = this; return a; }
  remove(a) { a.dead = true; a.obj?.removeFromParent(); }
  at(x, z, max = 200) { return this.col.floor(x, max, z).y; }
  after(t, f) { this.timers.push([t, f]); }
  tick(dt, p) { // fixed step, before the cat
    this.t += dt; for (const m of this.movers) { if (m.move) { m.move(m, this.t, dt, this); m.place(); } } for (let i = this.timers.length - 1; i >= 0; i--) { const q = this.timers[i]; q[0] -= dt; if (q[0] <= 0) { this.timers.splice(i, 1); q[1](); } }
    const w = this.wind, k = 1 - Math.exp(-1.6 * dt); w.x += (this.windTo.x - w.x) * k; w.z += (this.windTo.z - w.z) * k; this.windPush = { x: w.x * 7, z: w.z * 7 };
  }
  act(dt, p) { for (const a of this.actors) if (!a.dead) a.update?.(dt, p, this); if (this.actors.some((a) => a.dead)) this.actors = this.actors.filter((a) => !a.dead); this.pick.tick(dt, p); for (const q of this.triggers) { if (q.done) continue; const inn = Math.hypot(p.x - q.x, p.z - q.z) < q.r && p.y > q.y - 1.5 && p.y < q.y + (q.h || 5); if (inn && !q.in) { q.in = true; if (q.once) q.done = true; q.f(p); } else if (!inn) q.in = false; } }
  draw(dt, cam, time) { // looks only
    this.dome.position.copy(cam.position); const c = cam.position; for (const a of this.actors) { if (!a.obj) continue; const d = Math.hypot(a.x - c.x, a.z - c.z); a.obj.visible = !a.hidden && d < (a.far || 85); if (a.obj.visible) { a.look?.(dt, time, d); const nk = d > (a.boss ? 90 : 34); if (nk !== a.noInk) { a.noInk = nk; a.obj.traverse((o) => { if (o.material?.userData?.ink) o.visible = !nk; }); } } } this.pick.draw(dt, time, c); U.uWind.value.set(this.wind.x, 0, this.wind.z);
    // the nearest lamps light the ground
    if (this.lampList.length) { const n = this.lampList; for (const l of n) l.d = l.off ? 1e9 : Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) - l.r * 1.5; n.sort((a, b) => a.d - b.d); for (let i = 1; i < LAMPS; i++) { const l = n[i - 1], u = U.uLamp.value[i], k = U.uLampC.value[i]; if (l && !l.off && l.d < 90) { u.set(l.x, l.y, l.z, l.r * (1 + 0.02 * Math.sin(time * 5 + l.x))); const f = clamp((90 - l.d) / 20); k.set(l.c.r * f * l.k, l.c.g * f * l.k, l.c.b * f * l.k); } else { u.set(0, -999, 0, 1); k.set(0, 0, 0); } } } else for (let i = 1; i < LAMPS; i++) U.uLampC.value[i].set(0, 0, 0);
    const h = this.g.halos; for (const o of this.halo) if (!o.off) h.add(o.x, o.y, o.z, o.r, o.c, o.k);
  }
  lamp(x, y, z, r, color = 0xffc873, k = 1, halo = 0.9) { const c = new THREE.Color(color), l = { x, y, z, r, c, k }; this.lampList.push(l); if (halo) { const h = { x, y, z, r: halo, c, k: 0.7 }; this.halo.push(h); l.halo = h; } return l; }
  dispose() { this.group.traverse((o) => { if (o.isMesh && (o.material === this.mat || o.material === this.mat2 || o.material === this.leafMat || o.material.isShaderMaterial)) o.geometry?.dispose?.(); if (o.isInstancedMesh) o.dispose(); }); this.sky.tSky.value?.dispose(); this.mat.dispose(); this.mat2.dispose(); this.leafMat.dispose(); this.group.removeFromParent(); }
}

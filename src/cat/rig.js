import * as THREE from 'three'; import { clamp, lerp, damp, smooth, TAU, Spring } from '../core/math.js';
// Skeleton and movement. Legs are solved from where each paw should be; gallop timing follows a real cat's
// rotary gallop: hind pair, reach through, fore pair, gather, with the spine bending and stretching.
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e0 = new THREE.Euler();
const LEGS = [ // name, start of ground contact in the stride, front?
  { s: 'L', f: 0, at: 0.0 }, { s: 'R', f: 0, at: 0.09 }, { s: 'R', f: 1, at: 0.40 }, { s: 'L', f: 1, at: 0.51 }];
export class Rig {
  constructor(d, dog = null) {
    this.dog = dog; this.o = dog ? { k: dog.k, sp: dog.sit[0], sz: dog.sit[2], sf: 0.26, sx: 1.42, min: 0.42 } : { k: 1, sp: 0.98, sz: 0.128, sf: 0.42, sx: 1.62, min: 0 };
    const { bones: names, parent } = d.def, J = d.J; this.J = J; this.names = names; this.bones = []; const B = (this.b = {}); this.flow = new THREE.Vector3();
    names.forEach((n, i) => { const b = new THREE.Bone(); b.name = n; const p = parent[i], o = J[i], q = p < 0 ? [0, 0, 0] : J[p]; b.position.set(o[0] - q[0], o[1] - q[1], o[2] - q[2]); b.userData.rest = b.position.clone(); this.bones.push(b); B[n] = b; if (p >= 0) this.bones[p].add(b); }); Object.assign(B, { head: B.head }); this.head = B.head;
    B.root.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(this.bones); this.at = (n) => new THREE.Vector3(...J[names.indexOf(n)]);
    const SHORT = dog ? 1 : 0.78, low = (this.at('root').y - 0.02) * (1 - SHORT) * 0.92; this.drop = dog ? dog.sit[1] + 0.122 - this.at('root').y : 0.224 - low - this.at('root').y; this.legs = LEGS.map((l) => { const n = l.f ? ['hum', 'arm', 'carp', 'toe'] : ['fem', 'tib', 'met', 'htoe'], a = n.map((k) => this.at(k + l.s)), t = a[3].clone().add(v0.set(0, -0.004, 0.018)); return { ...l, bn: n.map((k) => B[k + l.s]), a, seg: [a[1].clone().sub(a[0]), a[2].clone().sub(a[1]), a[3].clone().sub(a[2]), t.sub(a[3])], len: [a[1].distanceTo(a[0]), a[2].distanceTo(a[1]), a[3].distanceTo(a[2])], foot: new THREE.Vector3(), pitch: 0, toe: 0, x0: a[3].x, sd: l.s === 'L' ? 1 : -1, home: a[3].clone(), scap: l.f ? B['scap' + l.s] : null }; }); for (const L of this.legs) for (const k of [0, 1]) { L.seg[k].multiplyScalar(SHORT); L.len[k] *= SHORT; const b = L.bn[k + 1]; b.position.multiplyScalar(SHORT); b.userData.rest.copy(b.position); }
    this.phase = 0; this.w = { run: 0, walk: 0, sit: 0, air: 0, slide: 0, glide: 0, crouch: 0, tuck: 0 }; this.ph2 = 0; this.sq = new Spring(170, 13); this.tail = Array.from({ length: 8 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })); this.ear = [0, 0]; this.earT = 1; this.t = Math.random() * 9; this.lean = 0; this.look = { x: 0, y: 0 }; this.P = { y: 0, z: 0 };
  }
  rot(n, x, y = 0, z = 0) { this.b[n].quaternion.setFromEuler(e0.set(x, y, z, 'YXZ')); }
  pose(dt, s) {
    this.t += dt; const t = this.t, B = this.b, W = this.w, O = this.o, KL = O.k, mode = s.mode || 'stand', k = s.snap ? 1e3 : 1; for (const n in W) W[n] = damp(W[n], mode === n ? 1 : 0, (n === 'sit' ? 6 : n === 'air' ? 20 : 15) * k, dt);
    const sp = s.speed || 0, run = W.run * (1 - W.air) * (1 - W.slide * 0.9), walk = W.walk * (1 - W.air), idle = clamp(1 - W.run - W.air - W.slide - W.walk - W.glide - W.tuck), fr = (s.rate || 2.55 + sp * 0.085); this.phase = (this.phase + dt * fr) % 1; this.ph2 = (this.ph2 + dt * (s.wrate ?? sp * 0.62)) % 1; const wk = this.ph2, gl = W.glide, cr = W.crouch; const p = this.phase, vy = s.vy || 0;
    this.lean = damp(this.lean, s.turn || 0, 12, dt); const lean = this.lean, br = Math.sin(t * 2.1) * idle;
    // spine: gathered just before the hind feet land, stretched as the fore feet reach
    const fl = Math.cos((p - 0.93) * TAU) * run, up = clamp(vy / 4.6, -1, 1), air = W.air, sl = W.slide, sit = W.sit, amp = clamp(0.55 + sp / 22, 0, 1.05);
    const tk = W.tuck; const flex = 0.27 * fl * amp + tk * 1.05 + air * lerp(0.10, -0.12, Math.abs(up)) - sl * 0.10 + sit * O.sf, rock = Math.sin((p - 0.20) * TAU) * 0.085 * run * amp;
    const bob = (0.011 * Math.sin((p - 0.30) * TAU * 2) + 0.006 * Math.cos(p * TAU)) * run * amp, pitch = -rock - air * up * 0.42 - sit * O.sp + sl * 0.02;
    const R = B.root, rr = R.userData.rest; R.position.set(rr.x + (idle - sit) * Math.sin(t * 0.7) * 0.0025, rr.y + bob - sl * (0.118 - this.drop) - cr * 0.045 * KL + walk * 0.005 * Math.sin(wk * TAU * 2) - sit * (0.122 - this.drop) - run * 0.012 + (s.lift || 0), rr.z + flex * 0.05 * (1 - sit) + sit * 0.012 - sl * 0.01); this.rot('root', pitch - flex * 0.55 * (1 - sit), lean * 0.22, -lean * 0.30 + (s.roll || 0) + walk * 0.05 * Math.sin(wk * TAU));
    this.rot('spine1', flex * 0.55 + sit * 0.02, lean * 0.12, 0); this.rot('spine2', flex * 0.62 + br * 0.006, lean * 0.14, 0); this.rot('chest', flex * 0.42 - sit * 0.02 + br * 0.008, lean * 0.12, lean * 0.12);
    // neck and head keep the face level and steady
    const tilt = (pitch + flex * 1.04) * (1 - tk); this.look.x = damp(this.look.x, s.lookX || 0, 6, dt); this.look.y = damp(this.look.y, s.lookY || 0, 6, dt); const lx = this.look.x, ly = this.look.y;
    const nk = -tilt * 0.42 + run * 0.40 + sl * 0.44 + air * 0.24 - sit * 0.10; B.neck1.position.y = B.neck1.userData.rest.y - 0.014 * sit; this.rot('neck1', nk * 0.55 + tk * 0.55, lx * 0.22 + lean * 0.12, 0); this.rot('neck2', nk * 0.45 - ly * 0.2 + tk * 0.6, lx * 0.26 + lean * 0.12, 0);
    this.rot('head', -tilt - nk + ly * -0.8 + (s.nod || 0) - run * 0.03 + tk * 0.85, lx * 0.52 - lean * 0.10, lean * 0.18 + (s.tilt || 0) - lx * 0.04); this.rot('jaw', (s.mouth || 0) * (this.dog ? 0.10 : 0.5) + run * 0.035);
    // ears: small independent twitches, laid back when low or startled
    this.earT -= dt; if (this.earT < 0) { this.earT = 0.7 + Math.random() * 3; this.ear[(Math.random() * 2) | 0] = 1; } const bk = clamp(sl * 0.8 + (s.fear || 0) + run * 0.22 + (s.anger || 0) * 0.5); ['L', 'R'].forEach((e, i) => { this.ear[i] = Math.max(0, this.ear[i] - dt * 7); const sd = i ? -1 : 1, tw = Math.sin(this.ear[i] * Math.PI) * 0.35; this.rot('ear' + e, -bk * 0.75, sd * (bk * 0.7 + tw), -sd * (bk * 0.42 + tw * 0.2)); });
    // tail: a chain that lags behind the body
    const tb = [-0.10 - 0.22 * fl * amp, -0.02], sway = Math.sin(t * 1.25) * 0.5 + Math.sin(t * 2.7 + 1) * 0.16; let px = pitch * 0.6; const T = this.tail;
    for (let i = 0; i < 8; i++) { const c = T[i], u = i / 7, dl = Math.sin(p * TAU - u * 2.6), dS = Math.sin(t * 5 + i * 0.7);
      let gx = run * (i === 0 ? 0.62 : (0.05 - u * 0.10) + 0.085 * dl * amp) + idle * (1 - sit) * (i === 0 ? -0.10 : i < 4 ? 0.02 : 0.20) + sit * (i === 0 ? 0.90 : i === 1 ? 0.10 : -0.012) + air * (i === 0 ? 0.55 - up * 0.45 : -up * 0.10 + 0.05) + sl * (i === 0 ? 0.15 : 0.02) + walk * (i === 0 ? 0.75 : i < 5 ? 0.06 : -0.12) + gl * (i === 0 ? 0.55 : -0.02), gy = run * (-lean * 0.20 + 0.03 * dS) + idle * (1 - sit) * sway * (0.05 + u * 0.13) + sit * (i === 0 ? 0.5 : 0.345 - 0.10 * Math.sin(t * 1.7) * smooth(0.6, 1, u)) + air * (0.08 * dS - lean * 0.2) + sl * 0.12 * dS + walk * 0.10 * Math.sin(t * 5 - i * 0.6) + gl * 0.16 * Math.sin(t * 22 - i * 0.9); if (s.anger) gx += s.anger * 0.08;
      const K = 210 - i * 14, D = 17; const n = Math.max(1, Math.ceil(dt / 0.012)), h = Math.min(dt, 0.05) / n; for (let q = 0; q < n; q++) { c.vx += ((gx - c.x) * K - c.vx * D) * h; c.vy += ((gy - c.y) * K - c.vy * D) * h; c.x += c.vx * h; c.y += c.vy * h; } if (s.snap) { c.x = gx; c.y = gy; } this.rot('t' + i, c.x - (i === 0 ? (pitch - flex * 0.55 * (1 - sit)) * (1 - 0.0) : 0), c.y, 0); }
    // legs
    R.updateMatrixWorld(true); if (this.dog) this.wag(t, dt, W, s, sit, idle, run, walk, air, gl);
    const inv = (this.inv = this.inv || new THREE.Matrix4()).copy(R.parent.matrixWorld).invert();
    for (const L of this.legs) {
      const F = L.f, h = L.home; let tx = h.x, ty = h.y, tz = h.z, pit = 0, toe = 0; // foot, pitch of the foot bone, toe curl, relative to standing
      const d = F ? 0.27 : 0.25, q = (p - L.at + 1) % 1, r1 = (F ? 0.165 : 0.185) * amp * (0.35 + 0.65 * KL), off = F ? 0.045 : 0.075; let gy, gz, gp, gt; // gallop
      if (q < d) { const u = q / d; gz = off + lerp(r1, -r1 * 1.15, u); gy = 0; gp = F ? lerp(-0.45, 0.55, u) : lerp(-0.15, 0.85, u * u); gt = -gp * 0.7; } else { const u = (q - d) / (1 - d), e = u * u * (3 - 2 * u); gz = off + lerp(-r1 * 1.15, r1, smooth(0.08, 0.92, u)); const a = Math.sin(Math.pow(u, F ? 0.8 : 0.75) * Math.PI); gy = a * (F ? 0.085 : 0.075) * amp * KL; gp = F ? lerp(0.55, -0.45, e) + a * 1.35 : lerp(0.85, -0.15, e) + a * 0.45; gt = a * 0.7 - 0.2; }
      tz += gz * run; ty += gy * run; pit += gp * run; toe += gt * run; tx *= 1 - 0.32 * run;
      if (walk > 0.001) { const k = ((L.sd > 0 ? 0 : 0.5) + (F ? 0.5 : 0) + wk) % 1, st = 0.07 * clamp(0.5 + sp / 6, 0.6, 1.25) * (0.35 + 0.65 * KL); let wz, wy, wp; if (k < 0.55) { const u = k / 0.55; wz = lerp(st, -st, u); wy = 0; wp = lerp(-0.2, 0.35, u); } else { const u = (k - 0.55) / 0.45, a = Math.sin(u * Math.PI); wz = lerp(-st, st, u * u * (3 - 2 * u)); wy = a * 0.05 * KL; wp = lerp(0.35, -0.2, u) + a * 0.7; } tz += wz * walk; ty += wy * walk; pit += wp * walk; tx *= 1 + (s.wide4 || 0) * walk; }
      // in the air: push off, tuck, reach for the ground
      if (air > 0.001) { const a = F ? [lerp(0.10, 0.15, 0), 0.10, 1.2] : [-0.10, 0.02, 1.1], rise = clamp(up), fall = clamp(-up), mid = 1 - rise - fall; const az = F ? rise * 0.13 + mid * 0.10 + fall * 0.13 : rise * -0.15 + mid * 0.02 + fall * -0.05, ay = F ? rise * 0.13 + mid * 0.085 + fall * 0.01 : rise * -0.01 + mid * 0.075 + fall * 0.07, ap = F ? rise * 1.35 + mid * 1.3 + fall * -0.35 : rise * 1.15 + mid * 0.7 + fall * 0.9; tz = lerp(tz, h.z + az * KL, air); ty = lerp(ty, h.y + ay * KL, air); pit = lerp(pit, ap, air); toe = lerp(toe, F ? 0.4 - fall * 0.6 : 0.3, air); }
      if (sl > 0.001) { tz = lerp(tz, h.z + (F ? 0.155 : -0.045) * (F ? KL : 1), sl); ty = lerp(ty, h.y + 0.003, sl); tx = lerp(tx, h.x * (F ? 1.05 : 1.7), sl); pit = lerp(pit, F ? 1.35 : 0.95, sl); toe = lerp(toe, -0.5, sl); }
      if (gl > 0.001) { const fl = Math.sin(t * 15 + (F ? 0 : 1.6)) * 0.012; tz = lerp(tz, h.z + (F ? 0.13 : -0.13), gl); ty = lerp(ty, h.y + 0.105 * KL + fl, gl); tx = lerp(tx, h.x + L.sd * 0.085, gl); pit = lerp(pit, F ? 0.7 : 1.1, gl); toe = lerp(toe, 0.2, gl); }
      if (cr > 0.001) { tz = lerp(tz, h.z + (F ? 0.03 : 0.05), cr); tx = lerp(tx, h.x * 1.25, cr); }
      if (sit > 0.001) { tz = lerp(tz, F ? h.z - 0.022 + (L.sd > 0 ? 0.004 : -0.004) : h.z + O.sz, sit); ty = lerp(ty, h.y + (F ? 0 : 0.003), sit); tx = lerp(tx, F ? h.x * 0.60 : h.x * O.sx, sit); pit = lerp(pit, F ? 0.05 : -1.12, sit); toe = lerp(toe, F ? 0 : 1.12, sit); }
      if (tk > 0.001) { tz = lerp(tz, h.z + (F ? -0.045 : 0.065) * (0.4 + 0.6 * KL), tk); ty = lerp(ty, h.y + 0.065 * (0.3 + 0.7 * KL), tk); pit = lerp(pit, F ? 1.5 : -0.6, tk); toe = lerp(toe, 0.4, tk); }
      if (F && s.paw && L.sd > 0) { const w = s.paw; ty = lerp(ty, 0.215, w); tz = lerp(tz, h.z + 0.055, w); tx = lerp(tx, 0.012, w); pit = lerp(pit, 1.75, w); toe = lerp(toe, 0.7, w); } // wash a paw
      if (F && s.cheer) { const w = s.cheer; ty = lerp(ty, 0.30 - (1 - KL) * 0.13 + 0.02 * Math.sin(t * 14 + L.sd), w); tz = lerp(tz, h.z + 0.10 * KL, w); tx = lerp(tx, h.x * 1.5, w); pit = lerp(pit, 2.2, w); toe = lerp(toe, 0.4, w); }
      if (s.ground) ty += s.ground(tx, tz) || 0; this.solve(L, tx, ty, tz, pit, toe, F, inv, run);
    }
    const fw = clamp(sp / 9, 0, 1.3) * (W.run + W.air + sl), gu = Math.sin(t * 7) * 0.12 + Math.sin(t * 13.7) * 0.07; this.flow.set(0.05 * Math.sin(t * 5.1) - lean * 0.3 + 0.06 * idle * Math.sin(t * 1.3), 0.10 * fw + gu * 0.3 - (vy * 0.05), -fw * (0.75 + gu) - 0.12 * idle * (1 + Math.sin(t * 0.9)));
    this.sq.step(dt); this.scale = 1 + clamp(this.sq.x * 0.02, -0.1, 0.1);
  }
  // a dog's tail says how it feels: it keeps its curl and wags from the root
  wag(t, dt, W, s, sit, idle, run, walk, air, gl) {
    const w = this.dog.wag, happy = clamp(0.35 + (s.happy || 0) + (s.cheer || 0) * 0.6 + walk * 0.3 - (s.fear || 0)), f = 9 + 9 * happy; this.wp = (this.wp || 0) + dt * f; const a = Math.sin(this.wp) * w * happy * (0.55 + 0.45 * (idle + sit)) * (1 - run * 0.5); for (let i = 0; i < 8; i++) this.rot('t' + i, (i === 0 ? sit * 0.55 - run * 0.10 - air * 0.12 - W.tuck * 1.3 : -W.tuck * 0.25) - (s.fear || 0) * 0.12, i < 4 ? a * [0.62, 0.22, 0.16, 0.10][i] : 0, 0);
    if (!w) this.b.root.rotation.z += Math.sin(this.wp) * 0.10 * happy * (idle + sit + walk * 0.6); // no tail to speak of, so the whole bottom wags
  }
  // two-bone solve in the body's own space; the foot bone and toes take the angles they are given
  solve(L, x, y, z, pit, toe, F, inv, run) {
    const [b0, b1, b2, b3] = L.bn, [s0, s1, s2] = L.seg, [l0, l1, l2] = L.len; if (F) { const sc = L.scap, dz = clamp((z - L.home.z) * 0.9, -0.16, 0.2); sc.quaternion.setFromAxisAngle(X, -dz * 1.6); sc.position.copy(sc.userData.rest); sc.position.y += Math.max(0, -(y - L.home.y)) + Math.abs(dz) * 0.01 + run * 0.003 * Math.sin(this.phase * TAU + L.sd); sc.updateMatrixWorld(true); }
    const hip = v0.setFromMatrixPosition(b0.matrixWorld).applyMatrix4(inv); q1.setFromAxisAngle(X, pit); const fdir = v1.copy(s2).applyQuaternion(q1); const tx = x - fdir.x, ty = Math.max(0.012, y - fdir.y), tz = z - fdir.z; // where the wrist or hock must be
    const dx = tx - hip.x, dy = ty - hip.y, dz = tz - hip.z; let D = Math.hypot(dx, dy, dz); const mx = (l0 + l1) * 0.985; if (D > mx) D = mx; D = Math.max(D, this.o.min ? (l0 + l1) * this.o.min : F ? 0.062 : 0.066);
    const n = v2.set(dx, dy, dz).normalize(), a0 = Math.acos(clamp((l0 * l0 + D * D - l1 * l1) / (2 * l0 * D), F ? -1 : 0.30, 1)); // the elbow folds back, the knee folds forward
    const ax = v3.set(1, 0, 0).addScaledVector(n, -n.x).normalize(); q0.setFromAxisAngle(ax, F ? a0 : -a0); const u0 = v0.copy(n).applyQuaternion(q0), kx = hip.x, d1x = u0.x * l0, d1y = u0.y * l0, d1z = u0.z * l0; const lx = n.x * D - d1x, ly = n.y * D - d1y, lz = n.z * D - d1z;
    this.aim(b0, s0, u0.set(d1x, d1y, d1z), inv); this.aim(b1, s1, u0.set(lx, ly, lz), inv); this.world(b2, q1.setFromAxisAngle(X, pit), inv); this.world(b3, q1.setFromAxisAngle(X, pit + toe), inv);
  }
  aim(b, from, to, inv) { q0.setFromUnitVectors(tA.copy(from).normalize(), tB.copy(to).normalize()); this.world(b, q0, inv); }
  world(b, q, inv) { const p = b.parent; p.updateMatrixWorld(true); mA.multiplyMatrices(inv, p.matrixWorld); qA.setFromRotationMatrix(mA).invert(); b.quaternion.copy(qA).multiply(q); b.updateMatrixWorld(true); }
}
const tA = new THREE.Vector3(), tB = new THREE.Vector3(), mA = new THREE.Matrix4(), qA = new THREE.Quaternion();

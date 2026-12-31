import * as THREE from 'three'; import { flat } from '../gfx/paint.js';
// What a dog's body has that a cat's has not: how it sits, a wagging tail, a wet nose and a tongue.
// k: how long its legs are against a cat's. sit: lean, height of the hips, how far the hind feet come forward
export const DOG = {
  monty: { k: 1.08, sit: [0.92, 0.086, 0.100], wag: 0.8, eyes: [0xa8d8f4, 0x3f8cc8, 0x10202e, 0xf0f2f4], lid: 0x6c7484, collar: { web: 0xd8584c, clasp: 0xf2d070, tag: 'bone', tagC: 0xf2d070 } },
  toka: { k: 1.06, sit: [0.92, 0.082, 0.100], wag: 0.7, eyes: [0xd09a58, 0x7a4a24, 0x1e120a, 0xf6ead8], lid: 0xf0ebe8, collar: { web: 0x3f8f86, clasp: 0xf2e2b0, tag: 'bone', tagC: 0xe8eef0 } },
  moomoo: { k: 0.64, sit: [0.52, 0.076, 0.066], wag: 1.15, eyes: [0xb88450, 0x5e3a20, 0x140d08, 0xf2ece6], lid: 0x4a4858, collar: { web: 0xf2c14e, clasp: 0x7fb0c8, tag: 'bell', tagC: 0xf2c14e } },
  toby: { k: 0.62, sit: [0.52, 0.076, 0.066], wag: 0, eyes: [0xc08c52, 0x6a4020, 0x180e08, 0xf6ece0], lid: 0xe0955c, collar: { web: 0x5a78c8, clasp: 0xf2d070, tag: 'bone', tagC: 0xf2d070 } },
  totcho: { k: 0.62, sit: [0.52, 0.080, 0.066], wag: 0.9, eyes: [0xb8925c, 0x5e4426, 0x160e08, 0xf6ece0], lid: 0xc89a6a, collar: { web: 0xc86a94, clasp: 0xf2e2b0, tag: 'heart', tagC: 0xf2c14e } },
};
export const isDog = (id) => !!DOG[id];
// nose, smile and tongue, set on the head where the sculpt says the muzzle ends
export function dogFace(cat, hj, at) {
  const a = cat.data.p.at, u = a[3], mz = a[4], g = new THREE.Group(), V = (X, Y, Z) => new THREE.Vector3(X * u - hj[0], a[6] + Y * u - hj[1], a[7] + Z * u - hj[2]), ink = new THREE.MeshBasicMaterial({ color: 0x3e2a30 }), nose = flat(0x2c262e), front = 2.9 + mz, jaw = cat.rig.b.jaw, jj = cat.joint('jaw');
  const n = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), nose); n.position.copy(V(0, -0.84, front + 0.82)); n.scale.set(0.74 * u, 0.52 * u, 0.50 * u); g.add(n); const gl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); gl.position.copy(V(-0.20, -0.52, front + 1.10)); gl.scale.set(0.17 * u, 0.09 * u, 0.09 * u); g.add(gl);
  const surf = (X, Y, o) => { const z = at(X * u, a[6] + Y * u); return new THREE.Vector3(X * u - hj[0], a[6] + Y * u - hj[1], z + o - hj[2]); }, line = (q) => g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 14, 0.055 * u, 6), ink));
  line([surf(0, -1.28, 0.0006), surf(0, -1.98, 0.0008)]); for (const s of [1, -1]) line([surf(0, -1.98, 0.0008), surf(s * 0.38, -2.18, 0.001), surf(s * 0.80, -2.10, 0.0012), surf(s * 1.18, -1.72, 0.0016)]);
  const t = new THREE.Group(), tm = flat(0xf2808c), tg = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), tm); tg.scale.set(0.50 * u, 0.85 * u, 0.17 * u); tg.position.set(0, -0.62 * u, 0.10 * u); const mid = new THREE.Mesh(new THREE.BoxGeometry(0.07 * u, 1.0 * u, 0.05 * u), flat(0xd85a70)); mid.position.set(0, -0.55 * u, 0.26 * u); t.add(tg, mid); const p = surf(0, -2.12, -0.0006); t.position.set(p.x + hj[0] - jj[0], p.y + hj[1] - jj[1], p.z + hj[2] - jj[2]); t.rotation.x = -0.25; jaw.add(t); cat.tongue = t; t.scale.setScalar(0.001);
  const maw = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), flat(0x6e2636)), wet = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), tm), mg = new THREE.Group(), q = surf(0, -2.0, -0.0004); maw.scale.set(0.62 * u, 0.78 * u, 0.34 * u); wet.scale.set(0.38 * u, 0.30 * u, 0.30 * u); wet.position.set(0, -0.44 * u, 0.12 * u); mg.add(maw, wet); mg.position.copy(q); mg.position.y -= 0.15 * u; mg.scale.setScalar(0.001); g.add(mg); cat.maw = mg;
  return { g, surf };
}

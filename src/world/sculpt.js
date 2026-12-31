import * as THREE from 'three'; import { toonSkin, ink } from '../gfx/paint.js';
// Small creatures and things, modelled from simple forms with the colour kept in the points, then outlined in ink.
const c = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s3 = new THREE.Vector3(), v = new THREE.Vector3(), n3 = new THREE.Matrix3();
export class Sculpt {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; }
  add(g, color, x = 0, y = 0, z = 0, o = {}) { // color: a number, or a function of the finished point
    const s = o.s ?? 1; m4.compose(p.set(x, y, z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), Array.isArray(s) ? s3.set(...s) : s3.set(s, s, s)); n3.getNormalMatrix(m4); const a = g.attributes.position, b = g.attributes.normal, base = this.P.length / 3, fn = typeof color === 'function'; if (!fn) c.set(color);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); const lx = v.x, ly = v.y, lz = v.z; v.applyMatrix4(m4); this.P.push(v.x, v.y, v.z); if (fn) c.set(color(lx, ly, lz)); v.fromBufferAttribute(b, i).applyMatrix3(n3).normalize(); this.N.push(v.x, v.y, v.z); this.C.push(c.r, c.g, c.b); } const ix = g.index; if (ix) for (let i = 0; i < ix.count; i++) this.I.push(base + ix.getX(i)); else for (let i = 0; i < a.count; i++) this.I.push(base + i); if (s3.x * s3.y * s3.z < 0) for (let i = this.I.length - (ix ? ix.count : a.count); i < this.I.length; i += 3) { const t = this.I[i]; this.I[i] = this.I[i + 1]; this.I[i + 1] = t; } g.dispose(); return this;
  }
  ball(x, y, z, r, color, o = {}) { return this.add(new THREE.SphereGeometry(1, o.seg || 16, o.seg2 || 11), color, x, y, z, { ...o, s: Array.isArray(r) ? r : [r, r, r] }); }
  cone(x, y, z, r, h, color, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 12, o.hs || 1), color, x, y, z, o); }
  cyl(x, y, z, r1, r2, h, color, o = {}) { return this.add(new THREE.CylinderGeometry(r2, r1, h, o.seg || 14, 1), color, x, y, z, o); }
  box(x, y, z, a, b, d, color, o = {}) { return this.add(new THREE.BoxGeometry(a, b, d), color, x, y, z, o); }
  cap(x, y, z, r, l, color, o = {}) { return this.add(new THREE.CapsuleGeometry(r, l, 5, 12), color, x, y, z, o); }
  torus(x, y, z, R, r, color, o = {}) { return this.add(new THREE.TorusGeometry(R, r, o.a || 8, o.b || 22, o.arc || Math.PI * 2), color, x, y, z, o); }
  lathe(pr, color, x = 0, y = 0, z = 0, o = {}) { let ar = 0; for (let i = 1; i < pr.length; i++) ar += (pr[i][1] - pr[i - 1][1]) * (pr[i][0] + pr[i - 1][0]); if (ar < 0) pr = pr.slice().reverse(); const g = new THREE.LatheGeometry(pr.map((k) => new THREE.Vector2(Math.max(k[0], 1e-4), k[1])), o.seg || 18); g.computeVertexNormals(); return this.add(g, color, x, y, z, o); }
  tube(pts, r, color, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((k) => new THREE.Vector3(...k)), !!o.closed), o.n || pts.length * 5, r, o.seg || 8, !!o.closed), color, 0, 0, 0, o); }
  shape(draw, depth, color, x = 0, y = 0, z = 0, o = {}) { const s = new THREE.Shape(); draw(s); return this.add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: o.b ?? depth * 0.3, bevelSize: o.b ?? depth * 0.3, bevelSegments: 2, curveSegments: 10 }), color, x, y, z, o); }
  eye(x, y, z, r, o = {}) { // big, dark and shiny
    const s = o.side || 1; this.ball(x, y, z, [r, r * 1.2, r * 0.5], o.white ?? 0xfffdf6, { rx: o.rx || 0, ry: o.ry || 0 }); const d = new THREE.Vector3(0, 0, r * 0.34).applyEuler(new THREE.Euler(o.rx || 0, o.ry || 0, 0, 'YXZ')); this.ball(x + d.x, y + d.y - r * 0.05, z + d.z, [r * 0.68, r * 0.88, r * 0.36], o.iris ?? 0x2a2028, { rx: o.rx || 0, ry: o.ry || 0 }); this.ball(x + d.x * 1.95 - r * 0.2, y + d.y + r * 0.34, z + d.z * 1.95, r * 0.24, 0xffffff, { seg: 8, seg2: 6 }); return this; }
  get geo() { if (this._g) return this._g; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); g.computeBoundingSphere(); return (this._g = g); }
}
const inks = {}; export const inkOf = (w = 1) => (inks[w] ||= ink(w)); const NOHIT = { value: 0 }; let plain = null; export const skinOf = (hit) => (hit ? toonSkin({ uHit: hit }) : (plain ||= toonSkin({ uHit: NOHIT })));
export function part(sc, o = {}) { const g = sc.geo || sc, k = new THREE.Group(), a = new THREE.Mesh(g, o.mat || skinOf(o.hit)); a.castShadow = o.shadow !== false; a.receiveShadow = true; k.add(a); if (o.ink !== 0) k.add(new THREE.Mesh(g, inkOf(o.ink || 1))); return k; }

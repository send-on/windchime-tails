import { clamp, wrapAngle } from '../core/math.js'; import { to64, from64 } from '../net/friends.js';
// A ghost is where the pet flew, ten times a second of the race's own clock. Eight bytes each: x, y and z in fiftieths of a metre, how far it leaned, and what it was doing.
// Places are kept, not thumbs, so a ghost looks right even if the wings are tuned later.
const EVERY = 12, CAP = 1300, Q = 50, FLAP = 1, DIVE = 2, HOP = 128; // twelve steps of 1/120 s; a little over two minutes at most
export class Taker {
  constructor() { this.b = new Uint8Array(CAP * 8); this.v = new DataView(this.b.buffer); this.n = 0; this.hop = false; }
  // after every step of a race. hop: the pet was just put back at its last ring, so the line jumps here
  step(p, n) { if (n % EVERY || this.n >= CAP) return; const o = this.n++ * 8, w = (k, x) => this.v.setInt16(o + k, clamp(Math.round(x * Q), -32768, 32767), true); w(0, p.x); w(2, p.y); w(4, p.z); this.v.setInt8(o + 6, clamp(Math.round(p.bank * 100), -127, 127)); this.b[o + 7] = (p.flapT > 0.12 ? FLAP : 0) | (p.dive ? DIVE : 0) | (this.hop ? HOP : 0); this.hop = false; }
  text() { return to64(this.b.subarray(0, this.n * 8)); }
}
const cat = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
export class Ghost {
  constructor(text, start) {
    const b = from64(text), n = (this.n = Math.floor(b.length / 8)), v = new DataView(b.buffer, b.byteOffset); this.P = [0, 1, 2].map(() => new Float32Array(n + 1)); this.P[0][0] = start.x; this.P[1][0] = start.y; this.P[2][0] = start.z; this.lean = new Float32Array(n + 1); this.m = new Uint8Array(n + 1);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) this.P[k][i + 1] = v.getInt16(i * 8 + k * 2, true) / Q; this.lean[i + 1] = v.getInt8(i * 8 + 6) / 100; this.m[i + 1] = b[i * 8 + 7]; } this.end = n / 10; this.o = { x: start.x, y: start.y, z: start.z, vx: 0, vy: 0, vz: 0, yaw: start.yaw, bank: 0, flap: false, dive: false, hop: false, done: false }; this.yaw0 = start.yaw;
  }
  // where it is at a moment of the race's clock. The answer is always the same object
  at(t) { // before the start it waits at the start
    const o = this.o, n = this.n; if (n < 1) { o.done = true; return o; } const u = clamp(t * 10, 0, n), i = Math.min(n - 1, Math.floor(u)), q = i + 1, f = u - i, jump = this.m[q] & HOP, a = i > 0 && !(this.m[i] & HOP) ? i - 1 : i, d = q < n && !(this.m[q + 1] & HOP) ? q + 1 : q; o.hop = !!jump; o.done = u >= n; const w = 'xyz';
    for (let k = 0; k < 3; k++) { const P = this.P[k]; if (jump) { o[w[k]] = P[f < 0.5 ? i : q]; o['v' + w[k]] = 0; } else { o[w[k]] = cat(P[a], P[i], P[q], P[d], f); o['v' + w[k]] = (P[q] - P[i]) * 10; } }
    if (Math.hypot(o.vx, o.vz) > 1) { const A = Math.atan2(this.P[0][q] - this.P[0][a], this.P[2][q] - this.P[2][a]), B = Math.atan2(this.P[0][d] - this.P[0][i], this.P[2][d] - this.P[2][i]); o.yaw = A + wrapAngle(B - A) * f; } o.bank = this.lean[i] + (this.lean[q] - this.lean[i]) * f; const m = this.m[f > 0.5 ? q : i]; o.flap = !!(m & FLAP); o.dive = !!(m & DIVE); return o;
  }
  // when it flew through each ring, so that the clock can say how far apart you are
  times(rings, body = 0.55) { const T = [], P = this.P; let i = 0; for (const q of rings) { let hit = 0; for (let j = i; j < this.n && !hit; j++) { if (this.m[j + 1] & HOP) continue; const s = (k) => (P[0][k] - q.x) * q.nx + (P[1][k] + body - q.y) * q.ny + (P[2][k] - q.z) * q.nz, a = s(j), b = s(j + 1); if (a * b > 0 || a === b) continue; const u = a / (a - b); if (Math.hypot(P[0][j] + (P[0][j + 1] - P[0][j]) * u - q.x, P[1][j] + (P[1][j + 1] - P[1][j]) * u + body - q.y, P[2][j] + (P[2][j + 1] - P[2][j]) * u - q.z) < q.r + 1.1) { hit = (j + u) / 10; i = j; } } T.push(hit || null); } return T; }
}

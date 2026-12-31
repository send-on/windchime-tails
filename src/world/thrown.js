import { part } from './sculpt.js'; import { geos } from './pickups.js'; import { S } from '../gfx/fx.js';
// A ball of yarn, thrown: it bounces, bonks one creature after another, and every creature near it would rather play.
export class Thrown {
  constructor(x, y, z, vx, vy, vz) { Object.assign(this, { x, y, z, vx, vy, vz, t: 0, r: 0.5, far: 90, lure: true }); this.obj = part({ geo: geos().yarn }); }
  update(dt, p, L) { this.t += dt; this.vy -= 24 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; const w = L.col.walls(this.x, this.y - 0.4, this.z, 0.45, 0.4, 0.4); if (w.hit) { this.x = w.x; this.z = w.z; const k = this.vx * w.nx + this.vz * w.nz; if (k < 0) { this.vx -= 1.7 * k * w.nx; this.vz -= 1.7 * k * w.nz; } } const f = L.col.floor(this.x, this.y + 0.5, this.z); if (this.y < f.y + 0.42 && this.vy < 0) { this.y = f.y + 0.42; this.vy *= -0.62; this.vx *= 0.86; this.vz *= 0.86; if (Math.abs(this.vy) > 2) L.g.sfx('boing'); }
    for (const a of L.actors) if (a.hp > 0 && a.struck && !a.dead && !a.boss && !(a.yt > L.t) && Math.hypot(a.x - this.x, a.z - this.z) < a.r + 0.6 && Math.abs(a.y + 0.5 - this.y) < 1.4) { a.yt = L.t + 0.6; a.struck('yarn', p, L); this.vx *= -0.6; this.vz *= -0.6; this.vy = 7; } if (this.t > 7) { L.g.puffs(6, this.x, this.y, this.z); L.remove(this); } }
  look(dt, t) { this.obj.position.set(this.x, this.y, this.z); this.obj.rotation.x += dt * this.vz * 2; this.obj.rotation.z -= dt * this.vx * 2; }
}

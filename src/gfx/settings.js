// One place that says what each quality level draws. Pick in Settings or with ?q=ultra|high|performance. Nothing here touches how the game plays.
export const GraphicsSettings = {
  ultra: { name: 'ultra', label: 'Ultra', pr: 2, maxPx: 4.6e6, msaa: 4, shadow: 3072, shadowR: 34, aniso: 12, bloom: 5, sky: 1, grass: 1, view: 240, parts: 900, far: 0 },
  high: { name: 'high', label: 'High', pr: 1.6, maxPx: 2.4e6, msaa: 4, shadow: 2048, shadowR: 28, aniso: 8, bloom: 4, sky: 1, grass: 0.8, view: 200, parts: 700, far: 0 },
  performance: { name: 'performance', label: 'Performance', pr: 1.5, maxPx: 1.05e6, msaa: 0, shadow: 1024, shadowR: 17, aniso: 4, bloom: 3, sky: 0, grass: 0.45, view: 150, parts: 380, far: 1 },
};
export function pickLevel(params, saved) {
  const q = params.get('q'); if (GraphicsSettings[q]) return [q, false]; if (GraphicsSettings[saved]) return [saved, false]; // [level, automatic]
  const touch = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4; return [touch ? 'performance' : cores >= 8 ? 'high' : 'performance', true];
}
// Holds the frame rate: first a softer picture, then fewer extras.
export class Governor {
  constructor() { this.scale = 1; this.t = this.n = 0; this.cool = 2; this.slow = 0; this.fps = 60; }
  tick(dt) {
    this.t += dt; this.n++; if (this.t < 0.75) return false; const fps = (this.fps = this.n / this.t); this.t = this.n = 0; if (this.cool > 0) { this.cool--; return false; } const s = this.scale;
    if (fps < 38 && s <= 0.68) { if (++this.slow === 3) { this.slow = 0; this.onSlow?.(); return true; } } else this.slow = Math.max(0, this.slow - 1);
    if (fps < 50) this.scale = Math.max(0.58, s * (fps < 34 ? 0.82 : 0.92)); else if (fps > 58 && s < 1) this.scale = Math.min(1, s * 1.04); if (Math.abs(s - this.scale) > 0.012) { this.cool = 1; return true; } return false;
  }
}

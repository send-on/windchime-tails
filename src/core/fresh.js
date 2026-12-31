// Keeps code and art from the same build together. See vite.config.js for where the stamp comes from.
export const STAMP = typeof __STAMP__ === 'string' ? __STAMP__ : 'dev';
export const asset = (p) => `${p}?v=${STAMP}`;
// If a newer build is online, reload into it: once for each new build, so a page can never go round in circles. True when a reload is on its way.
export async function refresh() {
  if (STAMP === 'dev') return false;
  try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return false; const v = (await r.json()).v; if (!v || v === STAMP || sessionStorage.getItem('wt.fresh') === v) return false; sessionStorage.setItem('wt.fresh', v); location.reload(); return true; } catch { return false; }
}

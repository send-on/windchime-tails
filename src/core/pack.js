// A tiny container: one JSON header, then raw typed arrays.
const T = { Float32Array, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array };
export function writePack(items) { // items: {name: TypedArray}
  const head = {}; let off = 0; const parts = []; for (const [n, a] of Object.entries(items)) { head[n] = [a.constructor.name, off, a.length]; const pad = (4 - (a.byteLength % 4)) % 4; parts.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), new Uint8Array(pad)); off += a.byteLength + pad; }
  let h = new TextEncoder().encode(JSON.stringify(head)); const hp = (4 - (h.length % 4)) % 4; const out = new Uint8Array(4 + h.length + hp + off); new DataView(out.buffer).setUint32(0, h.length + hp, true); out.set(h, 4); out.fill(32, 4 + h.length, 4 + h.length + hp); let o = 4 + h.length + hp; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
export function readPack(buf) { const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, r = {}; for (const [k, [t, off, len]] of Object.entries(head)) r[k] = new T[t](buf, o + off, len); return r; }

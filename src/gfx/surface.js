import * as THREE from 'three';
// Values every material shares. Each area sets its own colours of light, shade and distance.
const V3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }), V4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });
export const LAMPS = 8;
export const U = {
  uTime: { value: 0 }, uCam: V3(), uSun: V3(0.55, 0.75, 0.3), uMe: V3(),
  uLit: V3(1.1, 1.04, 0.92), uShA: V3(0.47, 0.55, 0.76), uShB: V3(0.55, 0.66, 0.82),
  uVeil: V3(0.6, 0.8, 0.9), uVeilP: V3(24, 0.007, 0.8), // where distance starts to pale, how fast, how far it goes
  uWind: V3(1, 0, 0.3), // direction on the ground, strength is its length
  uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -999, 0, 1)) }, uLampC: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) }, uDark: { value: 0 },
  uGT: { value: new THREE.Vector4(0, 0, 0, 0) }, // ground layers: top, side, path, spare
  uTopA: V3(1, 1, 1), uTopB: V3(1, 1, 1), uSide: V3(1, 1, 1), uPath: V3(1, 1, 1),
};
export const NOISE = /* glsl */`
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float ok1(float c){ return (c>=0.&&c<5000.)?min(c,90.):0.; } vec3 ok3(vec3 c){ return vec3(ok1(c.r),ok1(c.g),ok1(c.b)); }
`;
const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), null); quad.frustumCulled = false;
const qs = new THREE.Scene(), qc = new THREE.Camera(); qs.add(quad); qs.matrixWorldAutoUpdate = false;
export const pass = (frag, uniforms = {}, opts = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { ...U, ...uniforms }, ...opts,
  vertexShader: 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; precision highp sampler2D;\nuniform float uTime;\n${NOISE}\nin vec2 vUv; layout(location=0) out vec4 o;\n${frag}` });
export function draw(r, mat, target) { quad.material = mat; const a = r.autoClear; r.autoClear = false; r.setRenderTarget(target); r.render(qs, qc); r.autoClear = a; }
export const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, ...o });

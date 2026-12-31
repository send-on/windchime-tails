import * as THREE from 'three'; import { pass, draw, rt } from './surface.js';
// Scene in high dynamic range, a soft glow on bright things, then a light paper grade. Simpler ways to draw take over when a chip fails at this one:
// 1: no smoothing pass or speed blur. 2: ordinary colours instead of HDR. 3: straight to the screen.
const u = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }])), V2 = () => new THREE.Vector2();
export class Pipeline {
  constructor(r, q) {
    this.r = r; this.q = q; this.fx = { flash: 0, hurt: 0, rush: 0, sat: 1, vig: 1, iris: 1, irisX: 0.5, irisY: 0.5, dream: 0 }; this.scale = 1; this.safe = 0;
    this.mDown = pass('uniform sampler2D uC; uniform vec2 uPx; uniform float uFirst; void main(){ vec3 s=vec3(0.); float w=0.; vec2 O[5]=vec2[5](vec2(0.),vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.)); for(int i=0;i<5;i++){ vec3 c=min(ok3(texture(uC,vUv+O[i]*uPx).rgb),vec3(12.)); float m=max(c.r,max(c.g,c.b)); if(uFirst>.5) c*=smoothstep(1.02,1.9,m); float k=(i==0?.5:.125)*(uFirst>.5?1./(1.+m*.25):1.); s+=c*k; w+=k; } o=vec4(s/w,1.); }', u({ uC: null, uPx: V2(), uFirst: 0 }));
    this.mUp = pass('uniform sampler2D uC; uniform vec2 uPx; uniform float uK; void main(){ vec3 s=texture(uC,vUv).rgb*4.; for(int i=0;i<4;i++){ vec2 d=vec2(i<2?float(i*2-1):0.,i<2?0.:float(i*2-5)); s+=texture(uC,vUv+d*uPx).rgb*2.; vec2 e=vec2(i&1,i>>1)*2.-1.; s+=texture(uC,vUv+e*uPx).rgb; } o=vec4(s/16.,uK); }', u({ uC: null, uPx: V2(), uK: 0.7 }), { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    this.mFinal = pass(`uniform sampler2D uC,uB; uniform float uFlash,uHurt,uRush,uSat,uVig,uAsp,uBl,uAa,uDream; uniform vec2 uPx; uniform vec3 uIris; vec3 src(vec2 v){ return ok3(textureLod(uC,v,0.).rgb); } float lm(vec3 c){ return sqrt(dot(min(c,vec3(2.)),vec3(.3,.6,.1))); }
      void main(){ vec2 q=(vUv-.5)*vec2(uAsp,1.)/max(1.,uAsp*.7); float r=length(q); vec3 c=src(vUv);
        if(uAa>.5){ vec2 e=uPx; float m=lm(c),n=lm(src(vUv+vec2(0.,e.y))),s=lm(src(vUv-vec2(0.,e.y))),w=lm(src(vUv-vec2(e.x,0.))),ea=lm(src(vUv+vec2(e.x,0.))); float mx=max(m,max(max(n,s),max(w,ea))),mn=min(m,min(min(n,s),min(w,ea))); if(mx-mn>max(.05,mx*.12)){ vec2 d=vec2(n-s,w-ea); float l=length(d)+1e-4; d=vec2(-(n-s),(ea-w)*-1.)/l; d=clamp(d*1.2,-1.,1.); c=(c*2.+src(vUv+d*e*.55)*1.5+src(vUv-d*e*.55)*1.5)/5.; } }
        if(uRush>.02){ vec2 dv=(vUv-.5)*smoothstep(.22,.9,r)*uRush*.06; float jt=ign(gl_FragCoord.xy); for(float i=1.;i<5.;i++) c+=src(vUv-dv*(i-jt)*.3); c/=5.; }
        c+=ok3(texture(uB,vUv).rgb)*.16*uBl; c=mix(c,1.-exp(-c*1.6),smoothstep(.75,1.5,max(c.r,max(c.g,c.b)))); c.gb*=1.-uHurt*smoothstep(.2,.75,r)*vec2(.5,.45); float l=dot(c,vec3(.25,.6,.15)); c=max(mix(vec3(l),c,uSat*1.06),vec3(0.));
        c=mix(12.92*c,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c)); float pg=vn2(gl_FragCoord.xy*.55)*.5+vn2(gl_FragCoord.xy*.17)*.5-.5; c*=1.+pg*.04; c*=mix(1.,smoothstep(1.25,.35,r),.12*uVig); c=mix(c,vec3(1.,.96,.88),uDream*smoothstep(.2,.9,r)*.8); c=mix(c,vec3(1.,.98,.92),uFlash);
        if(uIris.z<.999){ vec2 k=(vUv-uIris.xy)*vec2(uAsp,1.); float R=uIris.z*uIris.z*max(1.2,uAsp*1.2), an=atan(k.y,k.x), d=length(k)-R*(1.+.0*an); // closes in the shape of a paw pad
          c=mix(c,vec3(.10,.08,.14),smoothstep(-.004,.004,d)); } o=vec4(clamp(c,0.,1.),1.); }`, u({ uC: null, uB: null, uFlash: 0, uHurt: 0, uRush: 0, uSat: 1, uVig: 1, uAsp: 1, uBl: 1, uAa: 1, uDream: 0, uPx: V2(), uIris: new THREE.Vector3(0.5, 0.5, 1) }));
    this.seen = '';
  }
  setSafe(n) { this.safe = n; this.type = n > 1 ? THREE.UnsignedByteType : THREE.HalfFloatType; this.direct = n > 2; if (n > 0) this.q.msaa = 0; this.r.outputColorSpace = this.direct ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace; if (this.size) { this.W = 0; this.resize(...this.size); } }
  // looks at a few rows of what reached the screen: true when there is a picture, false when it is black
  inspect() {
    const gl = this.r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, p = new Uint8Array(W * 4); let top = 0, sum = 0, n = 0; this.r.setRenderTarget(null); while (gl.getError()) if (++n > 9) break;
    for (const y of [0.25, 0.4, 0.5, 0.6, 0.75]) { gl.readPixels(0, (H * y) | 0, W, 1, gl.RGBA, gl.UNSIGNED_BYTE, p); for (let i = 0; i < W; i += 7) { const v = Math.max(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]); top = Math.max(top, v); sum += v; } }
    const mean = sum / ((5 * W) / 7), good = top > 40 && mean > 7; this.seen = `${good ? 'ok' : 'black'} ${mean | 0}/${top}${n ? ' e' + n : ''}`; return good;
  }
  broken() { const gl = this.r.getContext(), o = []; for (const p of this.r.info.programs) if (p.program && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) o.push(`${p.name || p.type || '?'}: ${(gl.getProgramInfoLog(p.program) || '').trim().slice(0, 90)}`); return o; }
  resize(w, h, pr) {
    this.size = [w, h, pr]; const q = this.q; let k = Math.min(pr, q.pr); if (w * h * k * k > q.maxPx) k = Math.sqrt(q.maxPx / (w * h)); k *= this.scale; const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (W === this.W && H === this.H) return; this.W = W; this.H = H;
    for (const t of [this.A, ...(this.bl || [])]) t?.dispose(); const type = this.type || THREE.HalfFloatType; this.A = rt(W, H, { type, depthBuffer: true, samples: q.msaa }); this.bl = []; let a = W >> 1, b = H >> 1; for (let i = 0; i < q.bloom && a > 6 && b > 6; i++) { this.bl.push(rt(a, b, { type })); a >>= 1; b >>= 1; } this.r.setPixelRatio(1); this.r.setSize(W, H, false);
  }
  render(scene, cam) {
    const r = this.r, fx = this.fx, f = this.mFinal.uniforms; if (this.direct) { r.setRenderTarget(null); r.clear(true, true, false); r.render(scene, cam); return; }
    r.setRenderTarget(this.A); r.clear(true, true, false); r.render(scene, cam); let src = this.A; const W = this.W, H = this.H;
    this.bl.forEach((t, i) => { const m = this.mDown.uniforms; m.uC.value = src.texture; m.uPx.value.set(1 / src.width, 1 / src.height); m.uFirst.value = i ? 0 : 1; draw(r, this.mDown, t); src = t; });
    for (let i = this.bl.length - 1; i > 0; i--) { const m = this.mUp.uniforms; m.uC.value = this.bl[i].texture; m.uPx.value.set(1 / this.bl[i].width, 1 / this.bl[i].height); m.uK.value = 0.8; draw(r, this.mUp, this.bl[i - 1]); }
    f.uC.value = this.A.texture; f.uB.value = this.bl[0].texture; f.uFlash.value = fx.flash; f.uHurt.value = fx.hurt; f.uRush.value = this.safe ? 0 : fx.rush; f.uSat.value = fx.sat; f.uVig.value = fx.vig; f.uAsp.value = W / H; f.uAa.value = this.q.msaa || this.safe ? 0 : 1; f.uDream.value = fx.dream; f.uPx.value.set(1 / W, 1 / H); f.uIris.value.set(fx.irisX, fx.irisY, fx.iris); draw(r, this.mFinal, null); r.setRenderTarget(null);
  }
}

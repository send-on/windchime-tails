import * as THREE from 'three'; import { U, NOISE, LAMPS } from './surface.js';
// The hand-painted look: flat washes of light with a brushed edge, cool shade, pale distance, one long painted sky.
export const LAYERS = ['grass', 'rock', 'dirt', 'setts', 'planks', 'brick', 'paintwood', 'plaster', 'slate', 'pine', 'rope', 'canvas', 'bark', 'sand', 'cloth', 'check', 'stripe', 'biscuit', 'fur', 'moss', 'cloud', 'glaze', 'scale', 'glow'];
export const L = Object.fromEntries(LAYERS.map((n, i) => [n, i])); export const GROUND = 40;
export const TONE = /* glsl */`
uniform vec3 uLit,uShA,uShB,uVeil,uVeilP; uniform vec4 uLamp[${LAMPS}]; uniform vec3 uLampC[${LAMPS}]; uniform float uDark;
vec3 lamps(vec3 w,float br){ vec3 s=vec3(0.); for(int i=0;i<${LAMPS};i++){ vec4 l=uLamp[i]; float d=distance(w,l.xyz)/max(l.w,.01); s+=uLampC[i]*(smoothstep(1.,.86,d+br*.10)*.42+smoothstep(.66,.54,d+br*.08)*.32+smoothstep(.34,.2,d)*.26); } return s; }
vec3 wash(vec3 c,float k,float ao,float up){ vec3 sh=mix(uShA,uShB,up); return c*mix(sh*mix(vec3(.66,.60,.74),vec3(1.),ao),uLit*mix(vec3(.86,.82,.88),vec3(1.),ao),k); }
vec3 veil(vec3 c,float d){ float f=1.-exp(-max(0.,d-uVeilP.x)*uVeilP.y); return mix(c,uVeil,min(f,uVeilP.z)); }
float okp(float c){ return (c>=0.&&c<50.)?c:0.; }`;
export function toon(m, o = {}) {
  const { vPars = '', vert = '', vEnd = '', first = '', albedo = '', final = '', uniforms = {}, key = '', soft = 0.12, bias = 0.02 } = o; m.shadowSide = THREE.FrontSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uTime; uniform vec3 uCam,uWind;\n${vPars}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vert}`)
      .replace('#include <project_vertex>', `${vEnd}\n#include <project_vertex>\n{ vec4 w4=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;\n#endif\nvW=(modelMatrix*w4).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float uTime; uniform vec3 uCam,uSun,uMe; float gS=0.,gN=0.;\n${NOISE}${TONE}`)
      .replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>\n#undef RE_Direct\n#define RE_Direct(a,b,c,d,e,f,g) { gS=a.color.r; gN=dot(c,a.direction); }')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nfloat aoK=1.,glow=0.;\n${first}`).replace('#include <color_fragment>', `#include <color_fragment>\n${albedo}`)
      .replace('#include <opaque_fragment>', `{ vec3 Nw=normalize(geometryNormal*mat3(viewMatrix)); float br=vn3(vW*vec3(1.35,1.35,1.1))-.5; float k=smoothstep(${bias.toFixed(3)},${(bias + soft).toFixed(3)},gN+br*.12)*smoothstep(.30,.62,gS+br*.20); outgoingLight=wash(diffuseColor.rgb,k,aoK,clamp(Nw.y,0.,1.)); outgoingLight+=diffuseColor.rgb*(lamps(vW,br)*(.75+.25*k)+glow);\n${final} outgoingLight=veil(outgoingLight,length(vW-uCam)); outgoingLight=vec3(okp(outgoingLight.r),okp(outgoingLight.g),okp(outgoingLight.b)); }\n#include <opaque_fragment>`);
    o.raw?.(s);
  };
  const k = 'pt|' + key + '|' + [vPars, vert, vEnd, first, albedo, final].map((x) => x.length).join(',') + soft + bias; m.customProgramCacheKey = () => k; return m;
}
export const lambert = (o = {}) => new THREE.MeshLambertMaterial(o);
const RAW = (t) => (s) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + t); };
// The one material of the world. Ground picks grass on top and rock on the sides by how steep it is, with a brushed fringe between.
export function worldMaterial(tex, o = {}) {
  return toon(lambert({ side: o.two ? THREE.DoubleSide : THREE.FrontSide }), { key: 'world' + (o.key || ''), uniforms: { tP: tex.tP, ...(o.uniforms || {}) }, vPars: `attribute vec4 tint,surf; varying vec2 vU; varying vec4 vT; varying vec3 vS; flat varying int vL; ${o.vPars || ''}`,
    vert: `vU=uv; vS=surf.yzw; vL=int(surf.x*255.+.5); vT=tint; ${o.vert || ''}`,
    first: `{ float nd=distance(vW,uCam); if(nd<1.6&&smoothstep(.5,1.6,nd)<=ign(gl_FragCoord.xy)) discard; } aoK=vT.a; glow=max(0.,vS.z*2.-1.)*1.5; vec3 fN=normalize(cross(dFdx(vW),dFdy(vW)));`,
    albedo: `{ float big=vn2(vW.xz*.17+vW.y*.2)*.6+vn2(vW.xz*.62+vW.y*.7+7.)*.4; vec3 c; if(vL==${GROUND}){ vec3 n=normalize(vNormal*mat3(viewMatrix)); float jag=vn2(vW.xz*2.6+vW.y*.6)*.6+vn2(vW.xz*6.1)*.4-.5;
        vec3 top=texture(tP,vec3(vW.xz*.36,uGT.x)).rgb*mix(uTopA,uTopB,smoothstep(.30,.62,big+jag*.12)); vec2 su=abs(n.x)>abs(n.z)?vW.zy:vW.xy; vec3 side=texture(tP,vec3(su*.17,uGT.y)).rgb*uSide*mix(.86,1.1,smoothstep(.3,.7,vn2(su*vec2(.18,.5)+3.)));
        float st=smoothstep(.60,.72,n.y+jag*.16+vS.y*.0); float cap=smoothstep(.0,.12,vT.r-.5+jag*.55); c=mix(side,top*mix(.86,1.,st),max(st,cap)); vec3 pth=texture(tP,vec3(vW.xz*.24,uGT.z)).rgb*uPath; float pk=smoothstep(.44,.54,vS.x+jag*.30); c=mix(c,pth,pk*st); c=mix(c,c*vec3(1.22,1.42,1.9)+.07,vT.g); c*=mix(vec3(1.),vec3(.66,.50,.44),vT.b); c=mix(c,c*vec3(.80,.84,.86),smoothstep(.10,.0,abs(vS.x+jag*.30-.43))*.5*st); }
      else { vec4 a4=texture(tP,vec3(vU,float(vL))); c=a4.rgb*vT.rgb; c*=mix(vec3(.93,.94,.98),vec3(1.06,1.03,.98),smoothstep(.25,.75,big)); } ${o.albedo || ''} diffuseColor.rgb=c; }`,
    final: `if(vL!=${GROUND}&&vS.x>.15){ float h=dot(Nw,normalize(uSun+normalize(uCam-vW))); outgoingLight+=vec3(.34,.34,.30)*smoothstep(.955,.968,h+br*.01)*vS.x*gS; } if(vL==${GROUND}&&Nw.y>.7){ float dp=smoothstep(.55,.66,vn2(vW.xz*.5+vec2(sin(uTime*.6)*.03,0.))*.6+vn2(vW.xz*1.3)*.4)*smoothstep(.52,.70,vn2(vW.xz*.07+3.)); outgoingLight=mix(outgoingLight,wash(diffuseColor.rgb,0.,1.,1.),dp*.5*(1.-uDark)); } ${o.final || ''}`,
    raw: RAW(`uniform highp sampler2DArray tP; uniform vec4 uGT; uniform vec3 uTopA,uTopB,uSide,uPath; varying vec2 vU; varying vec4 vT; varying vec3 vS; flat varying int vL; ${o.fPars || ''}`) });
}
const flats = new Map(); export const flat = (hex, o = {}) => { const k = hex + JSON.stringify(o); if (!flats.has(k)) flats.set(k, toon(lambert({ color: hex, side: o.one ? THREE.FrontSide : THREE.DoubleSide }), { key: 'flat' + (o.glow || 0), first: o.glow ? `glow=${o.glow.toFixed(2)};` : '' })); return flats.get(k); };
// Creatures: colour in the vertices, a soft rim, and a blink of tint when hit.
export function toonSkin(u = {}) { return toon(lambert({ vertexColors: true }), { key: 'crit', soft: 0.08, uniforms: u, vert: '', final: 'float rim=smoothstep(.62,.72,1.-abs(dot(geometryNormal,geometryViewDir)))*smoothstep(.1,.4,Nw.y); outgoingLight=mix(outgoingLight,min(diffuseColor.rgb*1.4+.08,vec3(1.)),rim*.5*(1.-uDark*.6)); outgoingLight=mix(outgoingLight,vec3(1.,.93,.85),uHit);', raw: RAW('uniform float uHit;') }); }
export function ink(w = 1) { // the same shape a little larger, seen from inside
  const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }); m.userData.ink = true; m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uRes: RES }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uRes; varying float vD;').replace('#include <project_vertex>', `vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmvPosition=modelViewMatrix*instanceMatrix*vec4(transformed,1.);\n#endif\n{ float px=-mvPosition.z*2./(projectionMatrix[1][1]*uRes.y); vec3 n3=normal;\n#ifdef USE_INSTANCING\nn3=mat3(instanceMatrix)*n3;\n#endif\nvec3 n=normalize(normalMatrix*n3+vec3(1e-5)); mvPosition.xyz+=n*clamp(px*1.25*${w.toFixed(2)},.004,.035); vD=-mvPosition.z; } gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vD; ${TONE}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=veil(vColor.rgb*vColor.rgb*vec3(.30,.20,.22)+vec3(.05,.028,.03),vD);'); }; m.customProgramCacheKey = () => 'pt|ink2' + w; return m;
}
export const RES = { value: new THREE.Vector2(1280, 720) };
const SKYT = /* glsl */`uniform sampler2D tSky; uniform vec3 uZen; vec3 skyAt(vec3 d,float lo){ float e=asin(clamp(d.y,-1.,1.))*57.29578, a=atan(d.x,-d.z)*57.29578; vec3 c=textureLod(tSky,vec2(a/360.+.5,1.-clamp(e,lo,44.7)/45.),0.).rgb; return mix(c,uZen,smoothstep(38.,60.,e)); }`;
export function skyMaterial(sky) {
  return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, ...sky }, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; gl_Position.z=p.w*.99999; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uVeil; ${SKYT} void main(){ vec3 d=normalize(vD); gl_FragColor=vec4(mix(skyAt(d,.05),uVeil,smoothstep(.022,-.012,d.y)),1.); }` });
}
// sea, tea and ponds: bands of colour, the clouds upside down in long strokes, white crests
export function waterMaterial(sky, c = {}) {
  const col = (h) => ({ value: new THREE.Color(h) }); return new THREE.ShaderMaterial({ uniforms: { ...U, ...sky, cDeep: col(c.deep ?? 0x2b8bab), cMid: col(c.mid ?? 0x43adc0), cLite: col(c.lite ?? 0x7fd6d2), cFoam: col(c.foam ?? 0xf6fffc), uMir: { value: c.mirror ?? 0.62 }, uShore: { value: c.shore || new THREE.Texture() }, uShoreB: { value: new THREE.Vector4(...(c.bounds || [0, 0, 1, 1])) }, uHasS: { value: c.shore ? 1 : 0 } }, vertexShader: 'varying vec3 vW; uniform float uTime; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; uniform float uTime,uMir,uHasS; uniform vec3 uCam,cDeep,cMid,cLite,cFoam; uniform sampler2D uShore; uniform vec4 uShoreB; ${NOISE}${TONE}${SKYT}
      void main(){ vec2 p=vW.xz*.42; vec3 V=vW-uCam; float d=length(V); vec3 D=V/max(d,.001); vec2 q=p*vec2(.55,1.5); float fa=smoothstep(26.,80.,d), fb=smoothstep(110.,300.,d);
        float a=vn2(q+vec2(uTime*.10,uTime*.16)), b=vn2(q*2.7+vec2(-uTime*.22,uTime*.18)+a); if(fa>0.){ vec2 q2=q*.27; float a2=vn2(q2+vec2(uTime*.05,uTime*.08)); a=mix(a,a2,fa); b=mix(b,vn2(q2*2.7+vec2(-uTime*.1,uTime*.09)+a2),fa); } a=mix(a,.52,fb); b=mix(b,.45,fb); float w=a*.6+b*.4; vec3 c=mix(cDeep,cMid,smoothstep(.36,.44,w)); c=mix(c,cLite,smoothstep(.60,.66,w)*.75);
        float sd=uHasS>.5?texture2D(uShore,(vW.xz-uShoreB.xy)/uShoreB.zw).r:0.; c=mix(c,cLite,smoothstep(.15,.8,sd)*.7);
        vec3 R=vec3(D.x+(w-.5)*.42,abs(D.y)+.015+(w-.5)*.10,D.z+(a-.5)*.42); float F=pow(1.-clamp(-D.y,0.,1.),4.); c=mix(c,skyAt(normalize(R),1.6)*vec3(.86,.96,1.),F*uMir);
        float cr=smoothstep(.030,.0,abs(b-.62-.05*sin(p.x*.7)))*smoothstep(.52,.62,a); c=mix(c,cFoam,cr*.7*smoothstep(260.,30.,d));
        float ed=sd+.10*sin(uTime*1.1+vW.x*.35+vW.z*.28)+.06*(b-.5); c=mix(c,cFoam,max(smoothstep(.80,.84,ed),smoothstep(.04,.02,abs(ed-.66))*.7)*uHasS);
        c+=c*lamps(vW,0.)*.6; c=c*mix(vec3(1.),uShB,uDark); c=veil(c,d*.6); c=mix(c,uVeil,smoothstep(200.,430.,d)); gl_FragColor=vec4(vec3(okp(c.r),okp(c.g),okp(c.b)),1.); }` });
}
// Leaves, grass and flowers: cards that turn to the camera but take their light from the round shape they belong to.
export function leafMaterial(tex) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, tLeaf: tex.tLeaf }, vertexShader: `attribute vec4 card,tone; varying vec2 vU; varying vec4 vC; varying vec3 vN,vW; flat varying int vH; uniform float uTime; uniform vec3 uWind,uMe,uCam; ${NOISE}
      void main(){ vec3 w=(modelMatrix*vec4(position,1.)).xyz; float kind=floor(card.z+.01); vec2 cn=card.xy; vec3 N=normal; vec3 X=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), Y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); bool foot=kind>.5&&kind<2.5; if(foot){ X=normalize(vec3(X.x,0.,X.z)); Y=vec3(0.,1.,0.); float far=smoothstep(52.,40.,distance(w,uCam)); cn*=far; } if(kind>2.5){ X=normalize(cross(vec3(0.,1.,0.),N)); Y=cross(N,X); }
        float ws=length(uWind); float gust=vn2(w.xz*.09-uWind.xz/max(ws,.01)*uTime*.55); float sw=((sin(uTime*2.1+w.x*.6+w.z*.4+card.w*20.)*.4+gust*1.6-.3)*ws+.15*sin(uTime*1.7+card.w*30.))*tone.z; float tp=foot?max(0.,cn.y):1.; w+=X*cn.x+Y*cn.y; w.xz+=uWind.xz/max(ws,.01)*sw*tp; w.y-=abs(sw)*tp*.2;
        if(foot){ vec2 dv=w.xz-uMe.xz; float dl=length(dv)+.01; float pr=smoothstep(1.1,.2,dl)*smoothstep(1.6,.4,abs(w.y-uMe.y)); w.xz+=dv/dl*pr*.45*tp; w.y-=pr*.3*tp; }
        vec2 s=sign(card.xy); if(foot) s=vec2(sign(card.x),card.y>.001?1.:-1.); vec2 cell=vec2(mod(kind,2.),floor(kind/2.)); float fl=fract(card.w*7.)>.5?-1.:1.; vU=(cell+vec2(s.x*fl*.485+.5,.5-s.y*.485))*.5; vC=vec4(tone.x,tone.w,fract(card.w*13.),0.); vH=int(tone.y+.5); vN=N; vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec2 vU; varying vec4 vC; varying vec3 vN,vW; flat varying int vH; uniform sampler2D tLeaf; uniform vec3 uSun,uCam; uniform float uTime; ${NOISE}${TONE}
      void main(){ vec4 t=texture2D(tLeaf,vU); float d=length(vW-uCam); if(t.a<mix(.5,.30,smoothstep(16.,80.,d))) discard; if(d<1.8&&smoothstep(.6,1.8,d)<=ign(gl_FragCoord.xy)) discard; float k=dot(normalize(vN),uSun)*.5+.5; k=k*.62+t.r*.42+vC.x*.22-.16+(vC.z-.5)*.10; int g=vH-(vH/8)*8;
        vec3 a,b,c; if(g==0){ a=vec3(.035,.17,.10); b=vec3(.11,.36,.10); c=vec3(.42,.63,.13); } else if(g==1){ a=vec3(.02,.13,.11); b=vec3(.055,.27,.13); c=vec3(.23,.48,.17); } else if(g==2){ a=vec3(.08,.24,.08); b=vec3(.24,.47,.09); c=vec3(.62,.75,.20); } else if(g==3){ a=vec3(.42,.12,.20); b=vec3(.86,.38,.48); c=vec3(1.,.74,.76); } else if(g==4){ a=vec3(.40,.13,.04); b=vec3(.82,.36,.07); c=vec3(1.,.70,.20); } else if(g==5){ a=vec3(.03,.12,.22); b=vec3(.06,.30,.42); c=vec3(.24,.66,.70); } else if(g==6){ a=vec3(.46,.24,.10); b=vec3(.80,.50,.22); c=vec3(.97,.78,.44); } else { a=vec3(.24,.12,.34); b=vec3(.48,.30,.62); c=vec3(.80,.66,.92); }
        vec3 o=mix(a,b,smoothstep(.34,.44,k)); o=mix(o,c,smoothstep(.62,.74,k)); float gl=0.; if(t.g>.35){ int f=vH/8; vec3 p=f==0?vec3(.92,.10,.07):f==1?vec3(1.,.72,.06):f==2?vec3(.98,.97,.90):f==3?vec3(.95,.42,.55):f==4?vec3(.28,.36,.88):vec3(.55,.95,1.); if(f==5) gl=.9; o=t.g>.75?p*mix(vec3(.62,.60,.80),vec3(1.),smoothstep(.72,.86,t.r)):vec3(1.,.80,.20); }
        vec3 q=o*mix(uShB*.86,uLit,clamp(vC.y*.55+.45*smoothstep(.3,.6,k),0.,1.))*mix(.80,1.,vC.y); q+=o*(lamps(vW,0.)+gl); q=veil(q,d); gl_FragColor=vec4(vec3(okp(q.r),okp(q.g),okp(q.b)),1.); }` });
}
export async function loadPaint(r, q, pixels, onStep) {
  const S = 512, n = LAYERS.length, A = new Uint8Array(S * S * 4 * n); let done = 0; const step = () => onStep?.(++done / (n + 1)), P = S * S * 4;
  const [, lv] = await Promise.all([Promise.all(LAYERS.map(async (name, i) => { const d = (await pixels(`paint/${name}.webp`)).data; A.set(d.subarray(0, P), i * P); step(); })), pixels('paint/leaves.webp').then((d) => { const o = new Uint8Array(P); for (let k = 0; k < P; k += 4) { o[k] = d.data[k]; o[k + 1] = d.data[k + 1]; o[k + 3] = d.data[P + k]; } step(); return o; })]);
  const cap = r.capabilities.getMaxAnisotropy(), fin = (t, a = 1) => { t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(a, cap); t.needsUpdate = true; return t; };
  const ta = new THREE.DataArrayTexture(A, S, S, n); ta.colorSpace = THREE.SRGBColorSpace; ta.wrapS = ta.wrapT = THREE.RepeatWrapping; ta.generateMipmaps = true; ta.minFilter = THREE.LinearMipmapLinearFilter; fin(ta, q.aniso); ta.onUpdate = () => { ta.onUpdate = null; ta.image.data = null; };
  const tl = new THREE.DataTexture(lv, S, S); tl.generateMipmaps = true; tl.minFilter = THREE.LinearMipmapLinearFilter; fin(tl, 2); return { tP: { value: ta }, tLeaf: { value: tl } };
}
export async function loadSky(name, q, pixels) { const d = await pixels(`paint/sky-${name}${q.sky ? '' : '-s'}.webp`), t = new THREE.DataTexture(new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.length), d.width, d.height); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.format = THREE.RGBAFormat; t.needsUpdate = true; return t; }

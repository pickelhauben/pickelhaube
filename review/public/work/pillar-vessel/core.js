import * as THREE from 'three';
import { ROUND, START, RUN, BODY, snake, lift, at, head, pump, press, under, ease, clamp, turn, pose } from './path.js';
const V = `out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
export const NOISE = `
uniform highp sampler3D uN;
vec4 n4(vec3 p){ p = p*32.; vec3 i = floor(p), f = p - i; f = f*f*f*(f*(f*6.-15.)+10.); return textureLod(uN, (i+f+.5)/32., 0.); }
const mat3 RT = mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
vec4 sm(vec3 p){ return (n4(p)+n4(RT*p*1.13+.37))*.5; }
float fbm(vec3 p){ return n4(p).x*.5 + n4(p*2.03+.17).y*.27 + n4(p*4.11+.31).z*.15 + n4(p*8.3+.7).w*.08; }`;
export const MAP = `
const float PI = 3.14159265;
vec2 toUv(vec3 d){ return vec2(atan(d.x, d.z)/(2.*PI)+.5, asin(clamp(d.y,-1.,1.))/PI+.5); }
vec3 toDir(vec2 u){ float a = (u.x-.5)*2.*PI, b = (u.y-.5)*PI; return vec3(sin(a)*cos(b), sin(b), cos(a)*cos(b)); }`;
const pass = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'precision highp float; in vec3 position; in vec2 uv;' + V, fragmentShader: 'precision highp float; precision highp sampler2D; precision highp sampler3D; in vec2 vUv; out vec4 o;' + NOISE + MAP + fragmentShader, uniforms, depthTest: false, depthWrite: false });
export const target = (w, h, mip, depth) => { const t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: !!depth, generateMipmaps: !!mip, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping }); return t; };
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
export const screen = () => { const m = new THREE.Mesh(tri), s = new THREE.Scene(), c = new THREE.Camera(); m.frustumCulled = false; s.add(m); return (gl, mat, to) => { m.material = mat; gl.setRenderTarget(to); gl.render(s, c); gl.setRenderTarget(null); }; };

const FIRE = `
vec3 glow(float T){ vec3 c = mix(vec3(1.,.09,.012), vec3(1.,.34,.05), smoothstep(.18,.6,T)); c = mix(c, vec3(1.,.46,.09), smoothstep(.6,1.,T)); c = mix(c, vec3(1.,.64,.22), smoothstep(1.,1.5,T)); T = min(T,1.3); return c*(3.*T*T*T+.35*T*T); }
// the fire: a turning star, and flames that reach from it to the shell
vec3 fire(vec3 p, vec3 rd, out float dep){ float t = uFlow, swell = .5+.5*uPump+.25*uRage+.3*uPress; vec3 sum = vec3(0); float tr = 1.;
  const float SR = .47; float b = dot(p,rd), c = dot(p,p)-SR*SR, q = b*b-c; float endS = q>0.&&b<0. ? -b-sqrt(q) : 9.; float endW = -b+sqrt(max(b*b-dot(p,p)+.885*.885,0.)); float end = min(endS,endW), dt = end/18.; float x = dt*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  float ca = cos(t*.09), sa = sin(t*.09); mat3 rot = mat3(ca,0,-sa,0,1,0,sa,0,ca);
  for(int i=0;i<18;i++){ vec3 s = p+rd*x; float r = length(s); vec3 d = rot*(s/r); float h = clamp((r-SR)/(.89-SR),0.,1.);
    vec3 k = d*.085+vec3(0,0,0); float tw = n4(k+.2+t*.004).x; float n = n4(d*(.19+.05*tw)+vec3(tw*.12,-t*.011+r*.02,tw*.1)-d*(t*.012)*0.+ (r*.10-t*.028)*.6).x*.65 + n4(d*.46+vec3(.3,t*.02,.1)-(r*.22-t*.05)).y*.35;
    float den = smoothstep(.40+.17*h,.74,n)*(1.-h*.55)*5.5; vec3 e = mix(vec3(1.,.50,.11), vec3(1.,.20,.015), clamp(h*1.15+(.62-n)*1.6,0.,1.))*(1.9-h);
    float al = 1.-exp(-den*dt); sum += tr*al*e*(.30+.2*swell); tr *= 1.-al*.62; x += dt; }
  if(endS<endW){ vec3 s = p+rd*endS, d = rot*normalize(s); vec3 w = n4(d*.12+t*.006).xyz*.10; float g = n4(d*.42+w+t*.010).x, g2 = n4(d*.95+w*2.-t*.013).y; float cell = abs(g-.5)*2.; float lane = smoothstep(.02,.35,cell*.7+abs(g2-.5)*.6); float mu = clamp(-dot(normalize(s),rd),0.,1.);
    sum += tr*mix(vec3(1.,.22,.02)*.42, vec3(1.,.46,.10)*1.45, lane*(.12+.88*mu))*(.65+.35*swell); }
  else { vec3 w = p+rd*endW; vec3 d = normalize(w); vec4 s = textureLod(uSurf,toUv(d),1.); float l = n4(d*.5).x; sum += tr*mix(vec3(1.,.24,.03)*(.18+.4*l), vec3(1.,.7,.35)*2., 1.-s.y)*(.6+.5*swell); }
  dep = end; return sum; }
vec3 room(vec3 d, float rough){ float a = atan(d.x,d.z), sh = 1.-smoothstep(.12,.62,rough); // the chamber as the metal sees it: dark stone, tall lamps, the lit gallery, two soft lights
  float lamp = pow(.5+.5*cos(a*11.),mix(2.,26.,sh))*mix(.42,1.5,sh), band = exp(-d.y*d.y*2.2), hor = exp(-pow((d.y+.24)*mix(5.,15.,sh),2.));
  vec3 c = vec3(1.,.66,.36)*(band*(.05+.62*lamp)+hor*mix(.45,1.15,sh))*(1.+1.4*uRage+.4*uPump); c += vec3(1.,.55,.22)*.16*smoothstep(-.45,-1.,d.y);
  c += vec3(.98,.88,.76)*2.1*smoothstep(mix(.94,.6,rough),mix(.985,1.,rough),dot(d,normalize(vec3(-.55,.72,.42)))); c += vec3(.36,.46,.62)*1.0*smoothstep(mix(.90,.45,rough),1.,dot(d,normalize(vec3(.86,.25,-.28)))); return c+vec3(.016,.017,.020); }
vec3 metal(vec3 p, vec3 d, vec3 rd, float R, float t){ vec4 s = textureLod(uSurf,toUv(d),0.), b = textureLod(uBase,toUv(d),0.);
  float e = max(.0052, t*.0011); vec3 u = normalize(cross(d, abs(d.y)>.9?vec3(1,0,0):vec3(0,1,0))), v = cross(d,u);
  #define HH(q) (textureLod(uSurf,toUv(normalize(q)),0.))
  vec4 a1 = HH(d+u*e), a2 = HH(d-u*e), b1 = HH(d+v*e), b2 = HH(d-v*e);
  float lip = .055; vec2 g = vec2(a1.x-a2.x, b1.x-b2.x)/(2.*e) + lip*vec2(a1.y-a2.y, b1.y-b2.y)/(2.*e)*step(s.y,.985); vec3 N0 = normalize(d - (u*g.x+v*g.y));
  // the skin of the metal, laid on from three sides and in two sizes
  vec3 wt = pow(abs(d),vec3(5.)); wt /= wt.x+wt.y+wt.z; float lod = log2(max(t*1.15*1024.*1.35/900.,1.)); vec3 sp = d*1.35;
  vec3 kx = textureLod(uSkin,sp.zy,lod).xyz, ky = textureLod(uSkin,sp.xz+.37,lod).xyz, kz = textureLod(uSkin,sp.xy+.71,lod).xyz; vec3 gx = vec3(0.,kx.y-.5,kx.x-.5), gy = vec3(ky.x-.5,0.,ky.y-.5), gz = vec3(kz.x-.5,kz.y-.5,0.); vec3 bump = gx*wt.x+gy*wt.y+gz*wt.z; float cav = dot(vec3(kx.z,ky.z,kz.z),wt);
  float ox = textureLod(uOx,sp.zy*.63,max(lod-1.6,0.)).x*wt.x + textureLod(uOx,sp.xz*.63+.2,max(lod-1.6,0.)).x*wt.y + textureLod(uOx,sp.xy*.63+.5,max(lod-1.6,0.)).x*wt.z;
  float T = s.z, newer = s.w, soft = smoothstep(.45,.9,T); vec3 N = normalize(N0 - bump*(1.15-.65*newer)*(1.-soft)); if(dot(N,rd)>0.) N = normalize(N-rd*dot(N,rd)*1.02);
  float f = pow(1.-max(dot(N,-rd),0.),5.); vec3 rf = reflect(rd,N);
  float curv = clamp((s.x - textureLod(uSurf,toUv(d),4.5).x)*34.,-1.,1.), seam = 1.-smoothstep(.0,.016,b.y);
  // old iron, black in its hollows; gold where the fire has closed it again
  float gold = clamp(smoothstep(.25,.8,curv)*.85 + newer*smoothstep(-.15,.45,curv+(cav-.5)*.8)*.8 + seam*.75*smoothstep(.35,.6,cav), 0., 1.)*smoothstep(.2,.42,cav+.12);
  vec3 iron = mix(vec3(.17,.165,.18), vec3(.52,.49,.47), smoothstep(.3,.72,cav*.7+(1.-ox)*.35)), au = vec3(1.,.70,.30); vec3 F0 = mix(iron, mix(vec3(.50,.27,.12),au,smoothstep(.35,.62,cav)), gold); F0 = mix(F0, vec3(.24,.14,.09), smoothstep(.66,.95,ox)*(1.-gold)*.35);
  float rough = clamp(mix(.30+.38*(ox-.45)-.25*(cav-.5), .17+.2*(.6-cav), gold), .09, .7), grime = ox;
  float film = smoothstep(.05,.22,T)*(1.-smoothstep(.22,.42,T)); F0 = mix(F0, mix(vec3(.75,.50,.22), vec3(.40,.37,.44), smoothstep(.40,.62,b.z+b.w*.3)), film*.3); // tempered steel
  vec3 env = room(uRot*rf,rough); float ao = clamp(.72+curv*.45,.3,1.)*mix(.5,1.,smoothstep(.15,.5,cav)); vec3 c = env*(F0+(1.-F0)*f*.6)*ao + F0*.16*room(uRot*N,1.)*ao;
  // light of the openings on the metal around them
  vec4 l4 = textureLod(uSurf,toUv(d),4.), l6 = textureLod(uSurf,toUv(d),6.); c += F0*vec3(1.,.42,.10)*((1.-l4.y)*1.1+(1.-l6.y)*.9)*(.8+.5*uPump+uRage)*ao;
  // hot metal: skin forms in islands, the fire stays in the lines between
  float isl = sm(d*.62+.2).x*.65+sm(d*1.5+.4).y*.35, line = 1.-smoothstep(.0,.13,abs(isl-.5)); float bare = smoothstep(.55,1.02,T); float Te = T*mix(mix(.50,1.08,line), 1.+.12*(isl-.5), bare); c = mix(c, c*.25, smoothstep(.3,.7,T)); c += glow(Te);
  // the thickness of the shell, lit from inside
  float deep = smoothstep(1.+s.x-.004, .925, R); { float gr = n4(d*1.1+vec3(0,R*.6-uFlow*.01,0)).x*.6+n4(d*2.6+vec3(R*2.)).y*.4; deep *= mix(.45,1.25,smoothstep(.32,.68,gr)); } c += vec3(1.,.40,.065)*deep*deep*(3.0+1.6*uPump+.6*uRage); c += vec3(1.,.42,.1)*(1.-s.y)*.5;
  return c; }`;

export function createCore(gl, small) {
  const S = 32, a = new Uint8Array(S ** 3 * 4); let r = 7; for (let i = 0; i < a.length; i++) { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; a[i] = r >>> 24; }
  const n3 = new THREE.Data3DTexture(a, S, S, S); n3.format = THREE.RGBAFormat; n3.minFilter = n3.magFilter = THREE.LinearFilter; n3.wrapS = n3.wrapT = n3.wrapR = THREE.RepeatWrapping; n3.unpackAlignment = 1; n3.needsUpdate = true;
  const W = small ? 768 : 1024, uN = { value: n3 }, draw = screen(), base = target(2048, 1024), folds = target(1024, 512), surf = target(small ? 1536 : 2048, small ? 768 : 1024, true); let A = target(W, W / 2), B = target(W, W / 2);
  const K = 8, vec = () => Array.from({ length: K }, () => new THREE.Vector4()), U = { uN, uBase: { value: base.texture }, uFold: { value: folds.texture }, uSurf: { value: surf.texture }, uState: { value: null }, uA: { value: vec() }, uB: { value: vec() }, uQ: { value: new Float32Array(K) }, uBulge: { value: vec() }, dt: { value: 0 }, uCool: { value: 8.5 }, uTime: { value: 0 }, uFlow: { value: 0 }, uPump: { value: 0 }, uPress: { value: 0 }, uEps: { value: 2 * Math.PI / W * 1.5 }, uRage: { value: 0 }, uPulse: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uRot: { value: new THREE.Matrix3() }, uPose: { value: new THREE.Vector4(0, 0, 0, 1) }, uSkin: { value: null }, uOx: { value: null } };
  const load = f => { const x = new THREE.TextureLoader().load(new URL(f, import.meta.url).href); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; x.colorSpace = THREE.NoColorSpace; return x; }; U.uSkin.value = load('skin.webp'); U.uOx.value = load('oxide.webp');

  // the forged surface and its hidden cracks, made once
  const exact = `vec4 nx(vec3 p){ p = p*32.; vec3 i = floor(p), f = p-i; f = f*f*f*(f*(f*6.-15.)+10.); ivec3 a = ivec3(i)&31, b = (a+1)&31;
    #define F(x,y,z) texelFetch(uN,ivec3(x,y,z),0)
    return mix(mix(mix(F(a.x,a.y,a.z),F(b.x,a.y,a.z),f.x),mix(F(a.x,b.y,a.z),F(b.x,b.y,a.z),f.x),f.y),mix(mix(F(a.x,a.y,b.z),F(b.x,a.y,b.z),f.x),mix(F(a.x,b.y,b.z),F(b.x,b.y,b.z),f.x),f.y),f.z); }
    vec4 sx(vec3 p){ return (nx(p)+nx(RT*p*1.13+.37))*.5; }`;
  draw(gl, pass(exact + `void main(){ vec3 d = toDir(vUv); vec3 wv = sx(d*.15+.4).xyz-.5; float fold = sin(46.*sx(d*.11+wv*.10).x+4.*wv.x)*smoothstep(.3,.7,sx(d*.23).y);
    o = vec4((sx(d*.35).xyz-.5)*.15 + (nx(d*1.1).xyz-.5)*.045, fold); }`, { uN }), folds);
  draw(gl, pass(exact + `
    float f3(vec3 p){ return sx(p).x*.66 + sx(p*2.1+.2).y*.25 + nx(p*4.3+.5).z*.09; }
    vec3 bent(vec3 d){ return d + (vec3(n4(d*.12+.1).x, n4(d*.12+.4).y, n4(d*.12+.9).z)-.5)*.35 + (n4(d*.42+.3).xyz-.5)*.10 + (n4(d*1.3+.6).xyz-.5)*.009; }
    float vein(vec3 d, float k, float o){ return f3(bent(d)*k+o)-.5; }
    float line(vec3 d, float k, float o){ vec3 t = normalize(cross(d, abs(d.y)>.9 ? vec3(1,0,0) : vec3(0,1,0))), b = cross(d,t); float e = .006, f = vein(d,k,o), gx = vein(normalize(d+t*e),k,o)-f, gy = vein(normalize(d+b*e),k,o)-f; return abs(f)*e/max(length(vec2(gx,gy)),.0009); }
    void main(){ vec3 d = toDir(vUv);
    vec3 w = vec3(fbm(d*.09+.2), fbm(d*.09+.5), fbm(d*.09+.8))-.5;
    vec3 bp = d*.05 + w*.05 + .4; float big = sx(bp).x*.75 + sx(bp*2.1+.2).y*.25;                       // broad beaten shape
    float ham = 1.; vec3 q = d*6.5 + w*1.5, i = floor(q), f = q-i;   // hammer marks
    for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g = vec3(x,y,z); vec3 c = g + n4((i+g+.5)*7./32.).xyz*.9 - f; ham = min(ham, dot(c,c)); }
    float cr = min(line(d,.052,.33) + .05*(1.-smoothstep(.36,.56,n4(d*.10+.61).x)), line(d,.095,.71) + .05*(1.-smoothstep(.42,.62,n4(d*.13+.12).y)));
    o = vec4((big-.5)*.055 + (min(ham,.45)-.25)*.011 + (nx(d*.55).x-.5)*.0025, min(cr,1.), fbm(d*.9+.2), fbm(d*.23+.5)); }`, { uN }), base);

  // heat, solid metal and scars, carried from one moment to the next
  const sim = pass(`uniform sampler2D uState, uFold; uniform vec4 uA[${K}], uB[${K}]; uniform float uQ[${K}]; uniform float dt, uCool, uEps, uTime;
    vec4 S(vec3 d){ return textureLod(uState, toUv(normalize(d)), 0.); }
    void main(){ vec3 d = toDir(vUv); vec4 s = textureLod(uState, vUv, 0.); vec3 t = normalize(cross(d, abs(d.y)>.9 ? vec3(1,0,0) : vec3(0,1,0))), b = cross(d,t);
      vec4 L = S(d+t*uEps)+S(d-t*uEps)+S(d+b*uEps)+S(d-b*uEps) - 4.*s; float ie = 1./(uEps*uEps);
      vec4 fo = textureLod(uFold, vUv, 0.); vec3 e = normalize(d+fo.xyz);
      float T = s.y, h = s.x, m = s.z, z = s.w;
      T += min(dt*.00022*ie,.2)*L.y - dt*T*2.8/uCool; // the spread is held under the limit where a long step would run away
      for(int i=0;i<${K};i++){ if(uQ[i]<=0.) continue; vec3 a = uA[i].xyz, c = uB[i].xyz-a; float l = clamp(dot(e-a,c)/max(dot(c,c),1e-7),0.,1.); float x = distance(e, a+c*l)/uA[i].w; T = max(T, uQ[i]*exp(-x*x)); }
      float melt = smoothstep(.86,1.12,T), hot = smoothstep(.35,.8,T);
      m += dt*(-7.*melt + (1.-melt)*(1.05*m*(1.-m) + .035 + .25*smoothstep(.45,.2,T))); m = clamp(m + (1.-melt)*min(dt*.00045*ie,.2)*L.z, 0., 1.);
      // metal pushed aside stands up along the edge; metal that closes again sets in folds
      float edge = smoothstep(.5,.68,T)*smoothstep(1.12,.9,T)*smoothstep(.85,.99,s.z);
      h += dt*.07*edge*(1.-smoothstep(.015,.055,h));
      float fold = fo.w; h = mix(h, -.012 + .013*fold, 1.-exp(-dt*5.*(1.-smoothstep(.1,.75,m))));
      h += dt*(.00012*hot+.000005)*ie*L.x; h *= 1.-dt*.02;
      z = max(z - dt/70., smoothstep(.74,.95,T)); vec4 v = vec4(h,T,m,z), rn = fract(sin(vec4(1.,2.3,3.7,5.1)*dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5453)-.5; // rounds up or down by chance, so slow changes survive short numbers
      o = v + rn*exp2(floor(log2(max(abs(v),1e-6)))-10.); }`, U);

  // what is drawn: height, how whole the metal is, heat, how new it is
  const skin = pass(`uniform sampler2D uState, uBase; uniform vec4 uBulge[${K}]; uniform float uPress, uPump, uTime;
    void main(){ vec3 d = toDir(vUv); float bt = uTime, am = .6+.55*uPump+1.1*uPress;
      // slow swells run round the body, and the skin is dragged a little by them
      vec3 A1 = vec3(.62,.35,.70), A2 = vec3(-.55,.78,.30), A3 = vec3(.20,-.62,.76), A4 = vec3(.81,.12,-.57); float q1 = dot(d,A1)*3.1-bt*.85, q2 = dot(d,A2)*3.8+bt*.62+sin(q1)*.6, q3 = dot(d,A3)*5.3-bt*1.05+sin(q2)*.5, q4 = dot(d,A4)*7.1+bt*.9+sin(q3)*.7;
      float body = (sin(q1)*.022+sin(q2)*.019+sin(q3)*.011+sin(q4)*.006)*am; vec3 dr = (A1*cos(q1)*.020+A2*cos(q2)*.018+A3*cos(q3)*.010)*am; vec2 wu = toUv(normalize(d+dr-d*dot(d,dr)));
      vec4 s = textureLod(uState, wu, 0.), b = textureLod(uBase, wu, 0.); float g = 0.;
      for(int i=0;i<${K};i++){ if(uBulge[i].w<=0.) continue; vec3 c = d-uBulge[i].xyz; float x = dot(c,c)/.05; g += uBulge[i].w*exp(-x); }
      float old = 1.-.8*smoothstep(.1,.9,s.w), live = smoothstep(.30,.56, n4(d*.055+vec3(0,uTime*.0022,0)).x);
      float w = (.0018 + .0085*live*(.6+.6*uPump) + .027*uPress*(.25+.75*live) + .02*smoothstep(.12,.4,s.y)*(1.-smoothstep(.5,.8,s.y)) + g*.25)*old;
      float whole = min(s.z, smoothstep(w*.55, w*2.1+.0035, b.y));
      float h = s.x + b.x*(1.-.55*s.w) + g + body + .004*uPump - .007*(1.-smoothstep(0.,w*2.5+.009,b.y))*old;
      o = vec4(h, whole, s.y, s.w); }`, U);

  // the ball itself: each ray meets the metal, or passes through an opening into the fire
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `out vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `precision highp float; precision highp sampler2D; precision highp sampler3D; in vec3 vP; out vec4 o; uniform mat4 projectionMatrix, modelViewMatrix, uInv; uniform mat3 uRot; uniform sampler2D uSkin, uOx;
    uniform sampler2D uSurf, uBase; uniform float uTime, uFlow, uPump, uRage, uPress;` + NOISE + MAP + FIRE + `
    vec4 sk(vec3 d, float l){ return textureLod(uSurf, toUv(d), l); }
    const float MID = .955, IN = .9;
    void shell(vec4 s, out float ro, out float ri){ float f = sqrt(clamp((s.y-.04)/.96,0.,1.)); ro = MID+(1.+s.x-MID)*f; ri = MID-(MID-IN)*f; }
    float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
    void main(){ vec3 ro = (uInv*vec4(cameraPosition,1.)).xyz, rd = normalize(vP-ro); float b = dot(ro,rd), c = dot(ro,ro)-1.45, q = b*b-c; if(q<0.) discard; q = sqrt(q); float t = max(-b-q,0.), end = -b+q;
      vec3 col = vec3(0), wisp = vec3(0); float hit = 0., through = 0., t0 = t; vec3 p; float R, a, i0; vec4 s; t += ign(gl_FragCoord.xy)*.006;
      for(int i=0;i<72;i++){ p = ro+rd*t; R = length(p); if(t>end) break; vec3 d = p/R; s = sk(d,0.); shell(s,a,i0);
        if(s.y>.05 && R<a && R>i0){ hit = 1.; break; }
        if(R<IN-.004){ through = 1.; break; }
        if(R<1.16){ vec4 g = sk(d,3.); float op = 1.-g.y; if(op>.04){ float n = n4(d*.42-d*(R*.0)+vec3(0,-uFlow*.05,0)+p*.12).x, reach = .05+.16*n; float dens = op*smoothstep(reach,0.,R-1.)*smoothstep(.35,.75,n); wisp += dens*vec3(1.,.42,.1)*.13; } }
        t += R>a ? max((R-a)*.5, .0035) : .008; }
      if(hit>.5){ // step back to the exact edge
        float lo = t-.01, hi = t; for(int i=0;i<5;i++){ float m = (lo+hi)*.5; vec3 x = ro+rd*m; float r = length(x); shell(sk(x/r,0.),a,i0); if(r<a&&r>i0) hi = m; else lo = m; } t = hi; p = ro+rd*t; R = length(p); }
      if(hit<.5 && through<.5){ if(dot(wisp,vec3(1))<.01) discard; o = vec4(wisp, 0.); vec4 e = projectionMatrix*modelViewMatrix*vec4(ro+rd*end,1.); gl_FragDepth = e.z/e.w*.5+.5; return; }
      vec3 d = p/R;
      if(hit>.5) col = metal(p, d, rd, R, t);
      else { float dep; col = fire(p, rd, dep); }
      o = vec4(col+wisp, 1.); vec4 cp = projectionMatrix*modelViewMatrix*vec4(p,1.); gl_FragDepth = cp.z/cp.w*.5+.5; }` });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.26, 64, 32), mat); ball.frustumCulled = false;

  const eu = new THREE.Euler(), qt = new THREE.Quaternion(), qi = new THREE.Quaternion(), one = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), rot = t => qt.setFromEuler(eu.set(...turn(t)));
  const local = (d, t) => v3.set(...d).applyQuaternion(qi.copy(rot(t)).invert()).toArray();
  // a strike is aimed in the room, then written on the turning ball
  const strikes = new Map(), get = (n, i) => { const k = n * 6 + i; if (!strikes.has(k)) { if (strikes.size > 40) strikes.clear(); strikes.set(k, snake(k + 3, local(snake(k + 3).p, (n - 9) * ROUND + START[i]))); } return strikes.get(k); };
  const look = { flame: 1, melt: 1, cool: 8.5 }, core = { U, ball, surf, look, clock: 0, tap: null, active: [], draw };
  function clear() { draw(gl, pass(`void main(){ o = vec4(0.,0.,1.,0.); }`, { uN }), A); }
  /** every snake alive at time t, as [slot, snake, seconds since it broke out] */
  core.alive = t => { const n = Math.floor(t / ROUND), o = []; for (let i = 0; i < 6; i++) { const e = t - n * ROUND - START[i]; if (n >= -8 && e > -2 && e < RUN + 1.2) o.push([i, get(n + 9, i), e]); } if (core.tap) { const e = t - core.tap.t; if (e < RUN + 1.2) o.push([7, core.tap.s, e]); else core.tap = null; } return o; };
  core.strike = (dir) => { core.tap = { t: core.clock + 1.1, s: snake(core.clock * 1.37 + 5, local(dir, core.clock + 1.1)) }; };
  const put = (v, d, w) => v.set(d[0], d[1], d[2], w);
  function step(dt) { const t0 = core.clock, t = t0 + dt, r = ((t % ROUND) + ROUND) % ROUND, Q = U.uQ.value; Q.fill(0); for (const b of U.uBulge.value) b.w = 0;
    for (const [i, s, e] of core.alive(t)) { const w = .098 * look.melt; if (e < 0) { const k = clamp(1 + e / 1.5); put(U.uA.value[i], s.p, .12); put(U.uB.value[i], s.p, .12); Q[i] = .84 * k * k; U.uBulge.value[i].set(...s.p, .075 * k * k * (1 + .12 * Math.sin(e * 38) * k)); }
      else { const g0 = Math.min(head(s, Math.max(0, e - dt)), s.len), g1 = Math.min(head(s, e), s.len), x = g1 / s.len, l = lift(x); if (g0 < s.len) { put(U.uA.value[i], at(s, g0), w * (x < .1 || x > .93 ? 1.55 : 1)); put(U.uB.value[i], at(s, g1), w); Q[i] = 1.75 * Math.exp(-Math.max(0, l) / .15); } U.uBulge.value[i].set(...s.p, .075 * Math.exp(-e * 9)); } }
    if (r < 7.5 || r > 15) { const k = ease(15, 17, r) + 1 - ease(5.5, 7.5, r); put(U.uA.value[6], under(t0), .085); put(U.uB.value[6], under(t), .085); Q[6] = .70 * Math.min(1, k); }
    U.dt.value = dt; U.uCool.value = look.cool; U.uState.value = A.texture; draw(gl, sim, B); [A, B] = [B, A]; core.clock = t; }
  core.float = new THREE.Group(); core.float.matrixAutoUpdate = false; core.float.add(ball);
  function place() { const t = core.clock, al = core.alive(t), q = rot(t), P = pose(t, al, al.map(([, s]) => v4.set(...s.p).applyQuaternion(q).toArray())), m = core.float.matrix; m.compose(v3.set(...P.o), q, one.setScalar(P.big)); core.float.matrixWorldNeedsUpdate = true; U.uInv.value.copy(m).invert(); U.uRot.value.setFromMatrix4(m).multiplyScalar(1 / P.big); U.uPose.value.set(...P.o, P.big); }
  function show() { place(); const t = core.clock, r = ((t % ROUND) + ROUND) % ROUND; U.uTime.value = t; U.uPump.value = pump(t); U.uPress.value = press(r); U.uRage.value = ease(7.8, 9.6, r) * (1 - ease(11.5, 19, r)); U.uState.value = A.texture; draw(gl, skin, surf); }
  core.step = dt => { U.uFlow.value += dt * look.flame * (1 + 1.2 * U.uPress.value); const n = dt > .04 ? 2 : 1; for (let i = 0; i < n; i++) step(dt / n); show(); };
  /** time passes while nobody sees the core: the metal still lives, but its picture is not drawn */
  core.quiet = dt => { U.uFlow.value += dt * look.flame; step(dt); const r = ((core.clock % ROUND) + ROUND) % ROUND; U.uPump.value = pump(core.clock); U.uPress.value = press(r); U.uRage.value = ease(7.8, 9.6, r) * (1 - ease(11.5, 19, r)); };
  core.show = show; core.clear = clear;
  /** goes to a moment by living through what comes before it */
  core.go = (t, dt = 1 / 24) => { while (core.clock < t - 1e-6) step(Math.min(dt, t - core.clock)); U.uFlow.value = t; show(); };
  /** the scars of earlier rounds, before anyone looked */
  core.age = async (n, tell) => { clear(); for (let k = -n; k < 0; k++) { core.clock = k * ROUND + 6.4; const e = k * ROUND + 15.5; while (core.clock < e) step(1 / 16); await tell((k + n + 1) / n); } core.clock = 0; show(); };
  return core; }


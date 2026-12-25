/* The Gravity of Identity: one dust centerpiece with two states, 'portrait' and 'pickelhaube-08', for the fixed anchor of #perspectives.
   Raw WebGL2, one draw call, no library, no clock, no listeners on wheel, touch, links or keys. Implements attachPortrait's four synchronous methods.
     const piece = createCenterpiece({ base: '/centerpiece/' });
     document.querySelector('#perspectives').attachPortrait(piece);
     piece.show('pickelhaube-08');          // dust transition; returns a promise. piece.show('portrait') goes back
   Or attach one alone: attachPortrait(createPortrait({ base })), attachPortrait(createPickelhaube({ base })).
   Options: base, states (names, default the two above), state (the first one shown), data ('bin' or 'txt'), motion (false holds everything still), yaw (fixed turn, radians). */
const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aN; layout(location=2) in uvec2 aD;
layout(location=3) in vec3 bP; layout(location=4) in vec2 bN; layout(location=5) in uvec2 bD;
in float rank0, rank1, edge; uniform float uShed, uTurn, uHeld, uFly, uT, uGather, uMix, uPx, uYaw, uPitch, uForce, uSize, uGain, uAir, uStorm; uniform vec2 uAim, uView;
out vec4 vC;
vec3 flow(vec3 p, float t){
  return vec3(sin(p.y*2.1+t)+cos(p.z*1.7-t*.7), sin(p.z*1.9-t*.8)+cos(p.x*2.3+t*.6), sin(p.x*1.6+t*.9)+cos(p.y*2.-t))*.5
       + vec3(sin(p.z*5.3-t*1.3), sin(p.x*4.7+t*1.1), sin(p.y*5.9+t*.9))*.25; }
float hash(float n){ return fract(sin(n*12.9898)*43758.5453); }
vec3 oct(vec2 e){ vec3 v = vec3(e, 1.-abs(e.x)-abs(e.y)); if (v.z < 0.) v.xy = (1.-abs(v.yx))*vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.); return normalize(v); }
float box(vec3 r, vec3 d, float a, float b){ return smoothstep(a, b, dot(r, d)); }
// a size code under 16 marks a grain with a colour of its own (brand colours, oxblood, copper): its colour number is the two kind bits plus four times the next bit
const vec3 OWN[7] = vec3[7](vec3(.027,.729,.988), vec3(.96,.74,0.), vec3(.10,.33,1.), vec3(.0,.55,.29), vec3(.36,.70,.33), vec3(.96,.33,.25), vec3(1.,.54,.36));
float gsize(uint d){ uint z = d & 63u; return z < 16u ? .82+float(z & 7u)*.05 : float(z)/32.; }
// colour (premultiplied brightness) and visibility of one grain, in one state
vec4 shade(vec3 n, uvec2 D, float z){
  float t = float(D.x)/255.; uint kind = D.y >> 6u;
  uint z6 = D.y & 63u; if (z6 < 16u) return vec4(OWN[min(kind+4u*(z6 >> 3u), 6u)], (.25+.60*t)*smoothstep(-.04, .10, n.z));
  if (kind == 0u) { float l = t*(1.+.35*z); return vec4(mix(vec3(.83,.715,.62), vec3(1.,.925,.84), smoothstep(.25, .95, t)), l*.86); }
  // metal: the studio light is already in the grain's tone; turning only lets the key slide across it a little
  float key = box(reflect(vec3(0.,0.,-1.), n), normalize(vec3(.50,-.66,.56)), .70, .99), l = t*(.84+.20*key+.30*z); vec3 c;
  if (kind == 1u) c = mix(vec3(.86,.78,.70), vec3(1.,.955,.89), smoothstep(.45,.95,t));
  else if (kind == 2u) { c = mix(vec3(.93,.66,.36), vec3(1.,.87,.64), smoothstep(.50,1.,t)); l *= 1.16; }
  else c = vec3(.82,.58,.44);
  return vec4(c, l*smoothstep(-.04, .10, n.z)); }
void main(){
  float id = float(gl_VertexID), r = hash(id+1.), r2 = hash(id*1.7+9.), r3 = hash(id*.61+4.);
  vec3 A = aP*(32767./30000.), B = bP*(32767./30000.), away = normalize(vec3(r-.5, r2-.5, r3-.5)+1e-4);
  // changing state: every grain lets go, drifts through open dust and settles in its place in the other form
  float lag=.14*r+.035*r2;
  float release=smoothstep(lag,.37+lag*.34,uMix);
  vec2 home=smoothstep(vec2(.54+lag*.5),vec2(.87+lag*.74),vec2(uMix,uHeld));
  float m=smoothstep(.43,.54,uMix), loose=max(release*(1.-home.x), (1.-m)*(1.-home.y));
  vec3 p = mix(A, B, m), n = normalize(mix(oct(aN), oct(bN), m)+vec3(0.,0.,1e-4)), q = p;
  // Both forms share this moving cloud so the destination can change mid-flight.
  // Most grains are thrown along a few bent streams, the rest hang between them, and
  // the turbulence grows with distance. uStorm gives every burst its own streams.
  float k=floor(r2*13.)+uStorm*17., reach=.16+.62*r3+.62*r3*r3*r3*r3;
  vec3 way=normalize(vec3(hash(k+3.),hash(k+5.),.5+.40*(hash(k+7.)-.5))-.5+1e-4);
  float stream=step(.38,r), bend=(hash(k+11.)-.5)*4.4*reach+(hash(k+13.)-.5)*uT*.5;
  way.xy=mat2(cos(bend),sin(bend),-sin(bend),cos(bend))*way.xy;
  vec3 cloud=mix(away*vec3(1.,1.,.7)*reach*.95,way*reach*1.15+away*(.05+.22*reach),stream);
  cloud+=flow(cloud*2.6+uStorm*3.1,uT*.80)*(.08+.30*reach);
  cloud+=flow(cloud*7.5-uStorm,uT*1.15)*(.03+.12*reach);
  cloud.x*=.92/uView.x;
  q=mix(q,cloud,loose);
  // first arrival: suspended, then assembled
  float w = 1.-smoothstep(0., 1., clamp(uGather*1.5-r*.5, 0., 1.));
  q += (away*vec3(.40,.50,.45)*(.25+r2) + flow(p*5., uT*.25)*.09)*w;
  float hang=0.;
  // grains of the rim lift off along the outline's own direction; the core stays put
  float turn=smoothstep(r3*.7, r3*.7+.3, uTurn);
  float shed=mix(smoothstep(-.02,.02,uShed-rank0), smoothstep(-.02,.02,uShed-rank1), turn)*(1.-loose);
  float r4=r*r*r*r, far=.035+.20*r*r+.42*r4*r4;
  vec3 plume=vec3(cos(edge),sin(edge),.5*(r2-.5))*far+flow(p*5.+r*.8,uT*.41)*(.016+.38*far);
  q += shed*plume;
  float rush=uFly*uFly*(.45+.55*uFly);
  q.xy *= 1.+rush*(.55+r*.65);

  // touch: a small region loosens, and comes back
  float a = uForce*.45*(1.-smoothstep(.02, .17, distance(p.xy, uAim)));
  q += a*(r*r*(n*.034+away*.030)+flow(p*8.+r2, uT*.6)*.010*(.3+r));
  mat3 R = mat3(1.,0.,0., 0.,cos(uPitch),sin(uPitch), 0.,-sin(uPitch),cos(uPitch))*mat3(cos(uYaw),0.,-sin(uYaw), 0.,1.,0., sin(uYaw),0.,cos(uYaw));
  vec3 v = R*q; float d = 3.6/(3.6-v.z);
  gl_Position = vec4(v.x*d*2.*uView.x, -v.y*d*2.*uView.y, 0., 1.);
  vec4 sa = shade(normalize(R*oct(aN)), aD, v.z), sb = shade(normalize(R*oct(bN)), bD, v.z), s = mix(sa, sb, m);
  float air = max(loose, w); s.a = mix(s.a, .42, .55*air);
  float px = uSize*mix(gsize(aD.y), gsize(bD.y), m)*(1.+.5*hang+.35*air)*uPx*d;
  float alpha = clamp(s.a, 0., 1.3)*uGain*(1.-.42*air)*(1.-.3*a)*(1.-.3*hang)*min(1., px*px/1.44); gl_PointSize = max(px, 1.2);
  alpha *= (1.-.20*shed)*(1.+.55*loose);
  vec2 e = 1.-smoothstep(vec2(.55), vec2(.98), abs(gl_Position.xy)); alpha *= mix(1., e.x*e.y, max(air, .5*hang));   // loose dust thins out before the slot ends
  vC = vec4(s.rgb, min(alpha, 1.));
}`;
const FS = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o;
void main(){ float m = smoothstep(.5, .12, length(gl_PointCoord-.5))*vC.a; if (m < .004) discard; o = vec4(vC.rgb*m, m*.55); }`;
const NAMES = ['portrait', 'pickelhaube-08'];
const HOLD = 2.6, CHANGE = 2.4;

export const createCenterpiece = (opt = {}) => {
  const base = opt.base ?? new URL('.', import.meta.url).href;
  const STATES = opt.states ?? NAMES;                 // add a name here and its files beside the others to add a sculpture
  let state = STATES.includes(opt.state) ? opt.state : STATES[0], live = null;
  const factory = slot => {
    live?.destroy();
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = Math.min(innerWidth, innerHeight) < 600 || navigator.connection?.saveData, stop = new AbortController(), bufs = {}, wait = {};
    const canvas = document.createElement('canvas'), css = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;'; canvas.style.cssText = css; canvas.setAttribute('aria-hidden', 'true');
    let gl, prog, U = {}, vao, imgs, n = 0, from = state, to = state, mix = 1, done = null, dead = false, bytes = 0, W = 0, H = 0, last = 0, t = 0, gather = 0, force = 0, want = 0, yaw = opt.yaw ?? 0, pitch = 0, drawn = false, skip = false, lastP = null;
    const aim = [0, 0], goal = [0, 0], quiet = () => opt.motion === false || calm.matches;
    // stills: reduced motion, no WebGL2, a failed download or a lost context. They swap by a short crossfade, or at once under reduced motion
    const still = () => {
      if (dead) return; release();
      if (!imgs) { canvas.remove(); imgs = {}; for (const k of STATES) { const i = imgs[k] = new Image(); i.alt = ''; i.decoding = 'async'; i.style.cssText = css + 'object-fit:contain;opacity:0' + (calm.matches ? '' : ';transition:opacity .5s'); } }
      const i = imgs[state]; if (!i.src) { i.src = `${base}${state}-still.webp`; } if (!i.isConnected) { slot.append(i); void i.offsetWidth; } for (const k of STATES) imgs[k].style.opacity = k === state ? 1 : 0; from = to = state;
    };
    const release = () => { if (!gl) return; for (const b of Object.values(bufs)) gl.deleteBuffer(b); gl.deleteVertexArray(vao); gl.deleteProgram(prog); const g = gl; gl = null; n = 0; g.getExtension('WEBGL_lose_context')?.loseContext(); done?.(); done = null; };
    function setup() {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return;
      prog = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(prog, h); gl.deleteShader(h); }
      gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return release(); }
      for (const k of ['uT','uGather','uMix','uPx','uYaw','uPitch','uForce','uSize','uGain','uAir','uAim','uView']) U[k] = gl.getUniformLocation(prog, k);
      vao = gl.createVertexArray(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    }
    const load = k => wait[k] ??= (async () => {
      const txt = opt.data === 'txt', r = await fetch(`${base}${k}${small ? '-s' : ''}.${txt ? 'txt' : 'bin'}`, { signal: stop.signal }); if (!r.ok) throw Error(r.status);
      const b = txt ? Uint8Array.from(atob(await r.text()), c => c.charCodeAt(0)) : new Uint8Array(await r.arrayBuffer()); if (dead || !gl) return;
      bufs[k] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[k]); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW); bytes += b.length; n = n ? Math.min(n, b.length / 10) : b.length / 10;
    })();
    function pair(a, b) { gl.bindVertexArray(vao); [a, b].forEach((k, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[k]); for (const j of [0, 1, 2]) gl.enableVertexAttribArray(i * 3 + j);
      gl.vertexAttribPointer(i * 3, 3, gl.SHORT, true, 10, 0); gl.vertexAttribPointer(i * 3 + 1, 2, gl.BYTE, true, 10, 6); gl.vertexAttribIPointer(i * 3 + 2, 2, gl.UNSIGNED_BYTE, 10, 8); }); }
    const api = {
      resize(w, h, dpr = 1) { const D = Math.min(dpr, small ? 1.75 : 2); W = Math.max(1, Math.round(w * D)); H = Math.max(1, Math.round(h * D)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } drawn = false; if (lastP) api.frame(lastP); },
      pointer(x, y) { want = x !== 0 || y !== 0 ? 1 : 0; if (want) { goal[0] = x * .5; goal[1] = y * .625; if (force < .02) { aim[0] = goal[0]; aim[1] = goal[1]; } } },
      frame(p) {
        if (dead) return; lastP = p; if (!p.visible) { last = 0; return; } if (!gl || !n || !W) return;
        const now = performance.now(), dt = last ? Math.min((now - last) / 1000, .05) : 0, hold = quiet(), e = k => 1 - Math.exp(-dt * k); last = now;
        if (hold) { if (drawn) return; gather = mix = 1; force = t = pitch = 0; yaw = opt.yaw ?? 0; }
        else {
          t += dt; gather = Math.min(1, gather + dt / HOLD); if (mix < 1) mix = Math.min(1, mix + dt / CHANGE);
          force += (want - force) * e(want ? 5 : 1.6); aim[0] += (goal[0] - aim[0]) * e(7); aim[1] += (goal[1] - aim[1]) * e(7);
          yaw += ((opt.yaw ?? 0) + (p.x || 0) * .07 + (p.drift || 0) * .08 + (want ? goal[0] * .14 : 0) - yaw) * e(3); pitch += ((p.y || 0) * -.04 - (want ? goal[1] * .06 : 0) - pitch) * e(3);
        }
        const rest = gather === 1 && mix === 1; if (rest && from !== to) { from = to; pair(from, to); } if (rest) { done?.(); done = null; }
        // at rest only the air moves, so every second frame is enough
        if (!hold && rest && force < .01 && !want && Math.abs(p.drift || 0) < .02 && drawn && (skip = !skip)) return;
        const u = Math.min(W, H / 1.25), s = opt.pose || {};
        gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(prog); gl.bindVertexArray(vao);
        const F = { uT: s.t ?? t, uGather: s.gather ?? gather, uMix: s.mix ?? mix, uPx: u, uYaw: s.yaw ?? yaw, uPitch: s.pitch ?? pitch, uForce: force, uSize: .0021 * Math.sqrt(140000 / n) ** .8, uGain: opt.gain ?? .85, uAir: s.air ?? 1 };
        for (const k in F) gl.uniform1f(U[k], F[k]); gl.uniform2fv(U.uAim, aim); gl.uniform2f(U.uView, u / W, u / H); gl.drawArrays(gl.POINTS, 0, n); drawn = true;
      },
      destroy() { if (dead) return; dead = true; if (live === api) live = null; stop.abort(); calm.removeEventListener?.('change', redraw); release(); canvas.remove(); if (imgs) for (const k of STATES) imgs[k].remove(); lastP = null; },
      async show(k) {
        if (dead || k === to) return; if (imgs) return still();
        done?.(); done = null; await load(k); if (dead || !gl || state !== k) return;
        if (mix < 1) mix < .5 ? (to = from) : (from = to); else from = to;                         // a change of mind restarts from the nearer form
        to = k; pair(from, to); mix = quiet() ? 1 : 0; drawn = false; if (quiet()) { if (lastP) api.frame(lastP); return; } return new Promise(r => { done = r; });
      },
      turn(a) { opt.yaw = a; drawn = false; }, get stats() { return { state, grains: n, bytes, pixels: [W, H], gather, mix, force, yaw, still: !!imgs, dead }; },
    };
    const redraw = () => { drawn = false; if (lastP) api.frame(lastP); };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!dead && gl) { gl = null; still(); } }); calm.addEventListener?.('change', redraw);
    const fail = e => { if (!dead && e.name !== 'AbortError') still(); };
    slot.append(canvas); if (calm.matches && opt.motion === undefined) still(); else { setup(); if (!gl) still(); else load(state).then(() => { if (!dead && gl) { from = to = state; if (!bufs[state]) return; pair(from, to); drawn = false; if (lastP) api.frame(lastP); } }).catch(fail); }
    api.fail = fail; return live = api;
  };
  factory.show = k => { if (!STATES.includes(k)) throw Error(`unknown state ${k}`); state = k; const l = live; return Promise.resolve(l?.show(k)).catch(e => l.fail(e)); };
  Object.defineProperties(factory, { state: { get: () => state }, stats: { get: () => live?.stats }, turn: { value: a => { opt.yaw = a; live?.turn(a); } } });
  return factory;
};
export const createPortrait = (opt = {}) => createCenterpiece({ ...opt, state: 'portrait' });
export const createPickelhaube = (opt = {}) => createCenterpiece({ ...opt, state: 'pickelhaube-08' });

export {VS,FS}
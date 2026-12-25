/* The Gravity of Identity: the dust centrepiece's shaders. dust.js draws every form with them, in one call for colour and one for depth. */
const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aN; layout(location=2) in uvec2 aD;
layout(location=3) in vec3 bP; layout(location=4) in vec2 bN; layout(location=5) in uvec2 bD;
in float rank0, rank1, edge; uniform float uShed, uTurn, uHeld, uFly, uT, uGather, uMix, uPx, uYaw, uPitch, uSize, uGain, uStorm; uniform vec2 uView; uniform sampler2D uWake;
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
  // Settled grains skip all of the cloud's arithmetic; at rest that is nearly every grain.
  if(loose>0.){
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
  }
  // first arrival: suspended, then assembled
  float w = 1.-smoothstep(0., 1., clamp(uGather*1.5-r*.5, 0., 1.));
  if(w>0.) q += (away*vec3(.40,.50,.45)*(.25+r2) + flow(p*5., uT*.25)*.09)*w;
  float hang=0.;
  // grains of the rim lift off along the outline's own direction; the core stays put
  float turn=smoothstep(r3*.7, r3*.7+.3, uTurn);
  float shed=mix(smoothstep(-.02,.02,uShed-rank0), smoothstep(-.02,.02,uShed-rank1), turn)*(1.-loose);
  if(shed>0.){
  float r4=r*r*r*r, far=.035+.20*r*r+.42*r4*r4;
  vec3 plume=vec3(cos(edge),sin(edge),.5*(r2-.5))*far+flow(p*5.+r*.8,uT*.41)*(.016+.38*far);
  q += shed*plume;
  }
  float rush=uFly*uFly*(.45+.55*uFly);
  q.xy *= 1.+rush*(.55+r*.65);

  mat3 R = mat3(1.,0.,0., 0.,cos(uPitch),sin(uPitch), 0.,-sin(uPitch),cos(uPitch))*mat3(cos(uYaw),0.,-sin(uYaw), 0.,1.,0., sin(uYaw),0.,cos(uYaw));
  vec3 v = R*q;
  // a hand through the dust: grains leave its path for the channel's sides, some thrown further, and swirl until they are home
  vec3 hand=textureLod(uWake,v.xy*.5+.5,0.).xyz; float a=hand.z;
  if(a>0.){
    v.xy+=hand.xy*(r2<.1?.15:.74+.5*r+2.4*r3*r3*r3*r3);
    v+=flow(v*6.+r2*4.,uT*1.1)*a*(.012+.07*r*r*r);
    v.z+=a*(r2-.35)*.22;
  }
  float d = 3.6/(3.6-v.z);
  gl_Position = vec4(v.x*d*2.*uView.x, -v.y*d*2.*uView.y, 0., 1.);
  vec4 sa = shade(normalize(R*oct(aN)), aD, v.z), sb = shade(normalize(R*oct(bN)), bD, v.z), s = mix(sa, sb, m);
  float air = max(loose, w); s.a = mix(s.a, .42, .55*air);
  float px = uSize*mix(gsize(aD.y), gsize(bD.y), m)*(1.+.5*hang+.35*air)*uPx*d;
  float alpha = clamp(s.a, 0., 1.3)*uGain*(1.-.42*air)*(1.-.18*a)*(1.-.3*hang)*min(1., px*px/1.44); gl_PointSize = max(px, 1.2);
  if (uVeil > .5) { gl_PointSize = max(px*2.1, 1.5); alpha = 1.; }
  if (uVeil < .5) alpha *= (1.-.20*shed)*(1.+.55*loose);
  vec2 e = 1.-smoothstep(vec2(.55), vec2(.98), abs(gl_Position.xy)); alpha *= mix(1., e.x*e.y, max(air, .5*hang));   // loose dust thins out before the slot ends
  vC = vec4(s.rgb, min(alpha, 1.));
}`;
const FS = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o;
void main(){ float m = smoothstep(.5, .12, length(gl_PointCoord-.5))*vC.a; if (m < .004) discard; o = vec4(vC.rgb*m, m*.55); }`;
export {VS,FS}

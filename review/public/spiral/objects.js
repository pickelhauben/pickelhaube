// The sculptures on the spiral, built from code: no model files to download.
// Each one takes the kit and returns a Group about 2.1 units wide, standing on y = -.8, facing +z.
// To add one, write a function here and name it in review/src/research.ts.
import * as T from '../space/three.js';

const noise=`
varying vec3 vOwn;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/** A worn surface: tone and polish vary with the place on the object, so nothing looks moulded. */
function worn(material,scale,depth){
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 vOwn;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vOwn=position;
#ifdef USE_INSTANCING
vOwn=(instanceMatrix*vec4(position,1.)).xyz;
#endif`);
  s.fragmentShader=noise+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
float tone=n3(vOwn*${scale.toFixed(1)})*.6+n3(vOwn*${(scale*3.7).toFixed(1)})*.4,grit=n3(vOwn*${(scale*17).toFixed(1)});
diffuseColor.rgb*=1.+(tone-.5)*${depth.toFixed(2)}+(grit-.5)*${(depth*.4).toFixed(2)};`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+(tone-.5)*.3+(grit-.5)*.16,.12,1.);`);
 };
 material.customProgramCacheKey=()=>'worn'+scale+depth;
 return material;
}

export function makeKit(){
 const stone=worn(new T.MeshStandardMaterial({color:0x59605b,roughness:.74,metalness:.08}),3.2,.55);
 const pale=worn(new T.MeshStandardMaterial({color:0xcfc7b4,roughness:.66,metalness:0}),4,.28);
 const brass=worn(new T.MeshStandardMaterial({color:0xb58a52,roughness:.34,metalness:.95}),5,.35);
 const iron=worn(new T.MeshStandardMaterial({color:0x232b2c,roughness:.5,metalness:.6}),4,.5);
 const glow=new T.MeshBasicMaterial({color:0xbfe0db});
 const mesh=(g,m,x=0,y=0,z=0,parent)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent?.add(o);return o};
 const cache=new Map();
 /** A block with a small worked edge, so its edges catch light. Centred. */
 const block=(w,h,d,b=.012)=>{const key=[w,h,d,b].join();if(cache.has(key))return cache.get(key);
  const x=w/2-b,y=h/2-b,s=new T.Shape([[-x,-y],[x,-y],[x,y],[-x,y]].map(p=>new T.Vector2(...p)));
  const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:1});g.translate(0,0,-d/2+b);cache.set(key,g);return g};
 const rod=(a,b,r,m,parent)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),o=mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),12),m,0,0,0,parent);o.position.lerpVectors(A,B,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o};
 const wire=(points,r,m,parent)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal'),points.length*10,r,8),m,0,0,0,parent);
 const many=(g,m,places,parent)=>{const o=new T.InstancedMesh(g,m,places.length),d=new T.Object3D();
  places.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.scale.set(1,p[3]??1,1);d.rotation.set(p[4]??0,p[5]??0,p[6]??0);d.updateMatrix();o.setMatrixAt(i,d.matrix)});
  o.castShadow=o.receiveShadow=true;parent.add(o);return o};
 /** The plate every sculpture stands on, with a thin brass line along its front. */
 const plate=(parent,w=2.1,d=1.15)=>{mesh(block(w,.09,d,.018),stone,0,-.755,0,parent);mesh(block(w-.08,.012,.012,.003),brass,0,-.742,d/2+.002,parent)};
 return {T,stone,pale,brass,iron,glow,mesh,block,rod,wire,many,plate,
  dispose(){for(const m of [stone,pale,brass,iron,glow])m.dispose();cache.forEach(g=>g.dispose())}};
}
const FLOOR=-.71;

export const sculptures={
 // Table 1 of the Michigan paper, as on its case study page: construction spending in stone, estimated gas tax in brass.
 budget(k){const g=new T.Group();k.plate(g);
  const spent=[24.4,24.6,25,25.5,22.8,15.3,15.3,31.2,18.5,14.9,15,20.5],tax=[23.8,23.8,24.7,23.2,22.1,23.8,26.3,29.9,33.3,31.6,34.6,37.8];
  const x=i=>-.88+i*.16,s=v=>v*.034;
  spent.forEach((v,i)=>k.mesh(k.block(.118,s(v),.34),v===31.2?k.pale:k.stone,x(i),FLOOR+s(v)/2,-.16,g));
  k.wire(tax.map((v,i)=>[x(i),FLOOR+s(v),.3]),.011,k.brass,g);
  k.many(new T.CylinderGeometry(.0045,.0045,1,6),k.brass,tax.map((v,i)=>[x(i),FLOOR+s(v)/2,.3,s(v)]),g);
  k.many(new T.SphereGeometry(.024,16,12),k.brass,tax.map((v,i)=>[x(i),FLOOR+s(v),.3]),g);
  return g},

 // A water main cut open, with one length of it missing. The missing length is only drawn.
 pipe(k){const g=new T.Group();k.plate(g);const y=-.14;
  const length=(x0,x1,r0,r1,m,a0=0,a1=Math.PI*2)=>{const s=new T.Shape();s.absarc(0,0,r1,a0,a1,false);
   if(a1-a0>6.28){const hole=new T.Path();hole.absarc(0,0,r0,0,Math.PI*2,true);s.holes.push(hole)}else s.absarc(0,0,r0,a1,a0,true);
   const e=new T.ExtrudeGeometry(s,{depth:x1-x0-.016,bevelThickness:.008,bevelSize:.008,bevelSegments:2,curveSegments:56});e.rotateY(Math.PI/2);return k.mesh(e,m,x0+.008,y,0,g)};
  const cut=[1.06*Math.PI,2.42*Math.PI]; // after the turn, half a circle points to the front: the opening faces front and up
  for(const [a,b] of [[-1.02,-.2],[.34,1.02]]){
   length(a,b,.375,.44,k.iron,cut[0],cut[1]);length(a+.02,b-.02,.352,.372,k.pale,cut[0]+.03,cut[1]-.03)}
  for(const x of [-1.05,-.2,.28,.99]){length(x,x+.06,.36,.55,k.iron);
   k.many(new T.CylinderGeometry(.026,.026,.1,6),k.brass,Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2+.15;return [x+.03,y+Math.sin(a)*.495,Math.cos(a)*.495,1,0,0,Math.PI/2]}),g)}
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2+.2;k.rod([-.14,y+Math.sin(a)*.42,Math.cos(a)*.42],[.28,y+Math.sin(a)*.42,Math.cos(a)*.42],.004,k.glow,g).castShadow=false}
  for(const x of [-.04,.07,.18]){const t=k.mesh(new T.TorusGeometry(.42,.004,6,64),k.glow,x,y,0,g);t.rotation.y=Math.PI/2;t.castShadow=false}
  for(const x of [-.62,.7])k.mesh(k.block(.16,.2,.62),k.stone,x,FLOOR+.1-.02,0,g);
  return g},

 // The pod at the published proportions (1.2 x 1.2 x 1.75 m), with container corners, under its cable.
 pod(k){const g=new T.Group();k.plate(g);const pod=new T.Group(),L=1.05,W=.72,H=.72;pod.position.y=-.12;g.add(pod);
  k.mesh(k.block(L-.05,H-.05,W-.05,.01),k.pale,0,0,0,pod);
  const ribs=[];for(let i=0;i<9;i++)for(const z of [-1,1])ribs.push([-L/2+.17+i*.089,0,z*(W/2-.022)]);
  k.many(k.block(.042,H-.15,.03,.006),k.pale,ribs,pod);
  const ends=[];for(let i=0;i<5;i++)for(const x of [-1,1])ends.push([x*(L/2-.022),0,-.22+i*.11]);
  k.many(k.block(.03,H-.15,.042,.006),k.pale,ends,pod);
  for(const y of [-1,1])for(const z of [-1,1])k.mesh(k.block(L-.12,.05,.05,.006),k.iron,0,y*(H/2-.025),z*(W/2-.025),pod);
  for(const x of [-1,1])for(const z of [-1,1])k.mesh(k.block(.05,H-.12,.05,.006),k.iron,x*(L/2-.025),0,z*(W/2-.025),pod);
  for(const x of [-1,1])for(const y of [-1,1])k.mesh(k.block(.05,.05,W-.12,.006),k.iron,x*(L/2-.025),y*(H/2-.025),0,pod);
  const corners=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])corners.push([x*(L/2-.045),y*(H/2-.045),z*(W/2-.045)]);
  k.many(k.block(.1,.1,.1,.01),k.brass,corners,pod);
  const top=.66;for(const z of [-.13,.13]){k.rod([-1.02,top,z],[1.02,top,z],.013,k.iron,g);
   for(const x of [-.22,.22]){k.rod([x,.24,z*.9],[x*.55,top-.03,z],.014,k.iron,g);const w=k.mesh(new T.CylinderGeometry(.06,.06,.03,28),k.brass,x*.55,top+.055,z,g);w.rotation.x=Math.PI/2}}
  for(const x of [-.98,.98]){k.mesh(k.block(.06,1.4,.06),k.stone,x,-.03,0,g);k.mesh(k.block(.07,.06,.42),k.stone,x,top,0,g)}
  return g},

 // The held-out test, 2015 to 2024: one marker for each of 158 countries, in the four published risk bands,
 // riskiest in the middle. Short brass markers are the 40 whose regime ended: 13 of 18, 21 of 55, 6 of 33, 0 of 52.
 countries(k){const g=new T.Group(),bands=[[18,13],[55,21],[33,6],[52,0]],stand=[],ended=[];let i=0;
  const c=.082,step=[.18,.12,.06,0],edge=[];
  bands.forEach(([n,lost],b)=>{const last=i+n;edge.push(c*Math.sqrt(last)+.012);
   for(let j=0;j<n;j++,i++){const r=c*Math.sqrt(i+.5)+(b?.02:0),a=i*2.39996,p=[r*Math.cos(a)*1.02,FLOOR+step[b],r*Math.sin(a)*1.02];
    // spread the ended ones evenly through the band
    if(Math.floor((j+1)*lost/n)>Math.floor(j*lost/n))ended.push(p);else stand.push(p)}});
  bands.forEach((_,b)=>{const h=.1+step[b],r=edge[b]+(b===3?.05:.008);k.mesh(new T.CylinderGeometry(r,r,h,96),k.stone,0,-.81+h/2,0,g);
   const t=k.mesh(new T.TorusGeometry(r,.006,8,128),k.brass,0,-.81+h,0,g);t.rotation.x=Math.PI/2});
  k.many(new T.CylinderGeometry(.021,.025,.25,14),k.pale,stand.map(p=>[p[0],p[1]+.125,p[2]]),g);
  k.many(new T.CylinderGeometry(.034,.037,.07,18),k.brass,ended.map(p=>[p[0],p[1]+.035,p[2]]),g);
  g.userData.tilt=.3;return g},

 // Budget lines, the basic drawing of revealed preference: one rod is one budget, one bead is one choice.
 choices(k){const g=new T.Group();k.plate(g);const n=9,at=[];
  for(const z of [-.42,.42]){k.mesh(k.block(.035,1.42,.035,.006),k.iron,-.86,FLOOR+.71,z,g)}
  k.rod([-.86,FLOOR+1.4,-.44],[-.86,FLOOR+1.4,.44],.014,k.iron,g);k.rod([-.86,FLOOR+.02,-.44],[-.86,FLOOR+.02,.44],.014,k.iron,g);
  for(let i=0;i<n;i++){const t=i/(n-1),z=-.4+t*.8,x=.95-.75*t,y=.42+.92*t;
   k.rod([-.86,FLOOR+y,z],[x,FLOOR+.02,z],.0085,k.pale,g);
   const s=.36+.24*Math.sin(t*2.6);at.push([-.86+(x+.86)*s,FLOOR+.02+(y-.02)*(1-s),z])}
  k.many(new T.SphereGeometry(.042,24,18),k.brass,at,g);k.wire(at,.005,k.brass,g);
  return g},

 // Blank slates. This one is an outline, so nothing is written on them.
 slates(k){const g=new T.Group();k.plate(g);
  const s=new T.Shape([[-.5,-.62],[.5,-.62],[.5,.62],[-.5,.62]].map(p=>new T.Vector2(...p)));s.holes.push(new T.Path([[-.42,-.54],[-.42,.54],[.42,.54],[.42,-.54]].map(p=>new T.Vector2(...p))));
  const frame=new T.ExtrudeGeometry(s,{depth:.035,bevelThickness:.007,bevelSize:.007,bevelSegments:2});
  for(let i=0;i<5;i++){const o=new T.Group();o.position.set(-.5+i*.25,FLOOR+.63,.34-i*.17);o.rotation.set(-.1,.42,0);g.add(o);
   k.mesh(frame,i?k.stone:k.pale,0,0,0,o);if(i)k.mesh(k.block(.85,1.09,.014,.004),k.iron,0,0,.016,o)}
  k.rod([-.98,FLOOR+.03,.46],[.98,FLOOR+.03,.46],.012,k.brass,g);
  return g},

 // Four stages of the plan: a team, a question and dataset, a check-in, a presentation.
 steps(k){const g=new T.Group();k.plate(g);const at=[];
  for(let i=0;i<4;i++){const h=.16+i*.24,x=-.74+i*.49;k.mesh(k.block(.44,h,.78),i===3?k.pale:k.stone,x,FLOOR+h/2,0,g);at.push([x,FLOOR+h+.13,0]);
   k.rod([x,FLOOR+h,0],[x,FLOOR+h+.13,0],.007,k.brass,g)}
  k.wire(at,.009,k.brass,g);k.many(new T.SphereGeometry(.05,24,18),k.brass,at,g);
  // the team at the first step
  k.many(new T.CylinderGeometry(.03,.036,.15,16),k.pale,[[-.86,-.12],[-.62,-.12],[-.86,.14],[-.62,.14]].map(([x,z])=>[x,FLOOR+.16+.075,z*1.7]),g);
  return g},

 plain(k){const g=new T.Group();k.plate(g);k.mesh(k.block(.9,1.1,.16,.02),k.stone,0,FLOOR+.55,0,g);k.mesh(k.block(.7,.012,.012,.003),k.brass,0,FLOOR+.3,.085,g);return g}
};

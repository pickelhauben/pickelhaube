// The sculptures on the spiral. Most are model files (sculptures/*.glb, with a light copy *-s.glb for phones); two are built here.
// All stand on the same plinth, floor at y = -.8, about 1.55 wide, facing +z, and all wear the surfaces in surfaces.js.
// To add one, put its files in sculptures/ or write a function here, and name it in review/src/research.ts.
import * as T from '../space/three.js';
import {surfaces,clad,glass} from './surfaces.js';

const SCALE=2.85,GROUND=-.8,FLOOR=GROUND+.12*SCALE; // the models are in metres, on a plinth .12 high

export function makeKit(renderer,{lite=false}={}){
 const skin=surfaces(renderer,lite?384:512),look=n=>skin.made[n];
 const cover=(name,o,color=0xffffff)=>clad(new T.MeshStandardMaterial({color,metalness:0,roughness:1}),look(name),o);
 const stone=cover('stone',{scale:1.7,edge:.7,depth:.8}),pale=cover('marble',{scale:1.5,edge:.35,depth:.8},0xd2c8b4),brass=cover('brass',{scale:1.9,depth:.6,edge:.7}),iron=cover('iron',{scale:1.9,edge:.8});
 const bronze=cover('brass',{scale:1.6,depth:.7,edge:.9},0x9c8866);
 const asphalt=cover('asphalt',{scale:2.6,depth:1.1,edge:.3}),paint=cover('paint',{scale:1.7,edge:.3}),slate=cover('slate',{scale:1.2,edge:.9}),copper=cover('copper',{scale:3,edge:.4});
 const oak=cover('oak',{scale:1.7,edge:.5});
 const all=[stone,pale,brass,bronze,iron,asphalt,paint,slate,copper,oak];
 const panes=[],clear=water=>{const m=glass(look('marble'),water);panes.push(m);return m};
 const mesh=(g,m,x=0,y=0,z=0,parent)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent?.add(o);return o};
 const cache=new Map();
 // Marks the worked edges of a cut block, where its faces turn, so they can be rubbed bright.
 const rub=g=>{const n=g.attributes.normal,e=new Float32Array(n.count);for(let i=0;i<n.count;i++)e[i]=Math.min(1,5*(1-Math.max(Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i)))));g.setAttribute('edge',new T.BufferAttribute(e,1));return g};
 /** A block with a small worked edge, so its edges catch light. Centred. */
 const block=(w,h,d,b=.012)=>{const key=[w,h,d,b].join();if(cache.has(key))return cache.get(key);
  const x=w/2-b,y=h/2-b,s=new T.Shape([[-x,-y],[x,-y],[x,y],[-x,y]].map(p=>new T.Vector2(...p)));
  const g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:1});g.translate(0,0,-d/2+b);rub(g);cache.set(key,g);return g};
 const rod=(a,b,r,m,parent)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),o=mesh(new T.CylinderGeometry(r,r,A.distanceTo(B),12),m,0,0,0,parent);o.position.lerpVectors(A,B,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return o};
 const wire=(points,r,m,parent)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal'),points.length*10,r,8),m,0,0,0,parent);
 const many=(g,m,places,parent)=>{const o=new T.InstancedMesh(g,m,places.length),d=new T.Object3D();
  places.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]);d.scale.set(1,p[3]??1,1);d.rotation.set(p[4]??0,p[5]??0,p[6]??0);d.updateMatrix();o.setMatrixAt(i,d.matrix)});
  o.castShadow=o.receiveShadow=true;parent.add(o);return o};
 /** Broken pieces lying about: [x, z, size] */
 const chip=(()=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.74+.38*Math.abs(Math.sin(x*3.7+y*4.9)*Math.cos(z*5.3+x*1.7));p.setXYZ(i,x*k,y*k*.75,z*k)}g.computeVertexNormals();return g})();
 const rubble=(places,m,parent)=>{const o=new T.InstancedMesh(chip,m,places.length),d=new T.Object3D();places.forEach(([x,z,s,y=0],i)=>{d.position.set(x,y+s*.4,z);d.rotation.set(i*1.7,i*2.9,i*.8);d.scale.setScalar(s);d.updateMatrix();o.setMatrixAt(i,d.matrix)});o.castShadow=o.receiveShadow=true;parent.add(o);return o};
 /** The shared plinth, at the proportions of the one in the model files. */
 const plinth=parent=>{const S=SCALE,at=(w,h,y,m,b)=>mesh(block(w*S,h*S,w*S,b),m,0,GROUND+y*S,0,parent);
  at(.58,.03,.015,stone,.02);at(.525,.069,.065,stone,.014);at(.528,.004,.062,brass,.003);at(.535,.012,.104,bronze,.008);at(.505,.012,.114,bronze,.008);
  for(let i=0;i<4;i++){const o=mesh(block(.43*S,.004,.008,.001),brass,0,0,0,parent),a=i*Math.PI/2;o.rotation.y=a;o.position.set(Math.sin(a)*.215*S,FLOOR+.002,Math.cos(a)*.215*S)}};
 return {T,lite,look,stone,pale,brass,bronze,iron,asphalt,paint,slate,copper,oak,mesh,block,rod,wire,many,plinth,rubble,glass:clear,
  dispose(){for(const m of [...all,...panes])m.dispose();cache.forEach(g=>g.dispose());skin.dispose()}};
}
/** The same scatter every time. */
const spread=seed=>()=>(seed=seed*16807%2147483647)/2147483647;
/** A plinth, and a group on top of it for work drawn at 2 units wide with its floor at y = 0. */
const stand=(k,size=.66)=>{const g=new T.Group(),on=new T.Group();k.plinth(g);on.position.y=FLOOR;on.scale.setScalar(size);g.add(on);return [g,on]};

export const sculptures={
 // The pod at the published proportions (1.2 x 1.2 x 1.75 m), with container corners, under its cable.
 pod(k){const [base,g]=stand(k,.7),pod=new T.Group(),L=1.05,W=.72,H=.72;pod.position.y=.62;g.add(pod);
  k.mesh(k.block(L-.05,H-.05,W-.05,.01),k.paint,0,0,0,pod);
  const ribs=[];for(let i=0;i<9;i++)for(const z of [-1,1])ribs.push([-L/2+.17+i*.089,0,z*(W/2-.022)]);
  k.many(k.block(.042,H-.15,.03,.006),k.paint,ribs,pod);
  const ends=[];for(let i=0;i<5;i++)for(const x of [-1,1])ends.push([x*(L/2-.022),0,-.22+i*.11]);
  k.many(k.block(.03,H-.15,.042,.006),k.paint,ends,pod);
  for(const y of [-1,1])for(const z of [-1,1])k.mesh(k.block(L-.12,.05,.05,.006),k.iron,0,y*(H/2-.025),z*(W/2-.025),pod);
  for(const x of [-1,1])for(const z of [-1,1])k.mesh(k.block(.05,H-.12,.05,.006),k.iron,x*(L/2-.025),0,z*(W/2-.025),pod);
  for(const x of [-1,1])for(const y of [-1,1])k.mesh(k.block(.05,.05,W-.12,.006),k.iron,x*(L/2-.025),y*(H/2-.025),0,pod);
  const corners=[];for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])corners.push([x*(L/2-.045),y*(H/2-.045),z*(W/2-.045)]);
  k.many(k.block(.1,.1,.1,.01),k.brass,corners,pod);
  const top=1.42;for(const z of [-.13,.13]){k.rod([-.94,top,z],[.94,top,z],.013,k.iron,g);
   for(const x of [-.22,.22]){k.rod([x,.98,z*.9],[x*.55,top-.03,z],.014,k.iron,g);const w=k.mesh(new T.CylinderGeometry(.06,.06,.03,28),k.brass,x*.55,top+.055,z,g);w.rotation.x=Math.PI/2}}
  for(const x of [-.9,.9]){k.mesh(k.block(.2,.05,.42),k.bronze,x,.025,0,g);k.mesh(k.block(.07,1.42,.07),k.iron,x,.71,0,g);k.mesh(k.block(.08,.07,.44),k.bronze,x,top,0,g)}
  {const r=spread(9),at=[];for(let i=0;i<(k.lite?26:60);i++){const a=r()*6.28,d=.24*Math.sqrt(r());at.push([.66+Math.cos(a)*d*1.1,.3+Math.sin(a)*d*.8,.022+.04*r()**2,Math.max(0,.09-d*.42)*r()])}k.rubble(at,k.copper,g)}
  return base},

 // Budget lines, the basic drawing of revealed preference: one rod is one budget, one bead is one choice.
 choices(k){const [base,g]=stand(k,.72),n=9,at=[];
  // a slate table with a ruled grid
  k.mesh(k.block(1.98,.03,1.3,.008),k.slate,0,.004,0,g);for(let i=0;i<=8;i++)k.mesh(k.block(.0045,.004,.94,.001),k.brass,-.86+i*.225,.017,0,g);for(let i=0;i<=4;i++)k.mesh(k.block(1.86,.004,.0045,.001),k.brass,0,.02,-.44+i*.22,g);
  for(const z of [-.42,.42]){k.mesh(k.block(.05,1.42,.05,.008),k.oak,-.86,.71,z,g)}
  k.rod([-.86,1.4,-.44],[-.86,1.4,.44],.014,k.bronze,g);k.rod([-.86,.02,-.44],[-.86,.02,.44],.014,k.bronze,g);
  for(let i=0;i<n;i++){const t=i/(n-1),z=-.4+t*.8,x=.95-.75*t,y=.42+.92*t;
   k.rod([-.86,y,z],[x,.02,z],.012,k.pale,g);
   const s=.36+.24*Math.sin(t*2.6);at.push([-.86+(x+.86)*s,.02+(y-.02)*(1-s),z])}
  k.many(new T.SphereGeometry(.042,24,18),k.brass,at,g);k.wire(at,.007,k.brass,g);
  return base},

 plain(k){const [g,on]=stand(k);k.mesh(k.block(.9,1.1,.2,.02),k.stone,0,.55,0,on);k.mesh(k.block(.7,.012,.012,.003),k.brass,0,.3,.105,on);return g}
};

// Model files. Each part is joined with the others of its material, so a sculpture is five or six draws.
const PLAIN={stone_pale:'pale',stone_dark:'stone',bronze_aged:'bronze',gold_fine:'brass',glass_smoke:'glass'};
const WATER={'tucson-water':.504*SCALE}; // height of the water in the glass, if any
const BY_POLISH={74:'pale',80:'stone',46:'bronze',30:'brass',12:'glass'}; // the light copies keep numbers, not names
export async function model(k,file){
 const name=file.replace(/\.glb$/,''),r=await fetch(new URL(`./sculptures/${name}${k.lite?'-s':''}.glb`,import.meta.url));if(!r.ok)throw Error(r.status+' '+file);
 const b=await r.arrayBuffer(),d=new DataView(b),n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),base=28+n,parts={};
 const part=key=>parts[key]??={p:[],n:[],i:[]};
 if(k.lite){const {palette}=j.meshes[0].extras,[P,,,I]=j.accessors,[V,F]=j.bufferViews,node=j.nodes[0],at=base+(V.byteOffset||0),of=[],now=[];
  for(let i=0,o=at;i<P.count;i++,o+=V.byteStride){const key=BY_POLISH[Math.round(palette[d.getUint16(o+6,true)].roughness*100)]||'stone',q=part(key);of.push(q);now.push(q.p.length/3);
   for(let c=0;c<3;c++){q.p.push((Math.max(-1,d.getInt16(o+c*2,true)/32767)*node.scale[c]+node.translation[c])*SCALE);q.n.push(d.getInt8(o+8+c)/127)}}
  const faces=new Uint16Array(b,base+(F.byteOffset||0),I.count);for(let i=0;i<faces.length;i+=3)for(let c=0;c<3;c++)of[faces[i]].i.push(now[faces[i+c]]);
 }else{
  const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView];return new ({5126:Float32Array,5125:Uint32Array,5123:Uint16Array})[a.componentType](b,base+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))};
  for(const node of j.nodes){if(node.mesh===undefined)continue;const m=new T.Matrix4().compose(new T.Vector3(...node.translation||[0,0,0]),new T.Quaternion(...node.rotation||[0,0,0,1]),new T.Vector3(...node.scale||[1,1,1])).premultiply(new T.Matrix4().makeScale(SCALE,SCALE,SCALE));
   for(const p of j.meshes[node.mesh].primitives){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(read(p.attributes.POSITION).slice(),3));g.setAttribute('normal',new T.BufferAttribute(read(p.attributes.NORMAL).slice(),3));g.applyMatrix4(m);
    const q=part(node.name==='road_deck'?'asphalt':PLAIN[j.materials[p.material].name]||'stone'),from=q.p.length/3;for(const x of g.attributes.position.array)q.p.push(x);for(const x of g.attributes.normal.array)q.n.push(x);for(const x of read(p.indices))q.i.push(x+from)}}}
 const out=new T.Group();
 for(const key in parts){const q=parts[key],g=new T.BufferGeometry(),clear=key==='glass';g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setIndex(q.i);
  const o=k.mesh(g,clear?k.glass(WATER[name]):k[key],0,GROUND,0,out);if(clear){o.castShadow=false;o.receiveShadow=false;o.renderOrder=2}}
 return out;
}

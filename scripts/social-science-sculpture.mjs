// Makes the homepage's Social Science sculpture, a small solid copy of the research spiral on /economist:
// node scripts/social-science-sculpture.mjs [out dir]
// Writes socialScience.glb, and socialScience-s.glb for phones. Same turn between projects, same order, same carved spine.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {read,lighten,write} from './lighten.mjs'
const out=process.argv[2]||fileURLToPath(new URL('../review/public/space/',import.meta.url))
// colour (linear), metallic, roughness, and glow for what gives light
const MATERIALS={
 stone:[[.40,.40,.35],0,.72],pale:[[.66,.58,.46],0,.6],slate:[[.13,.17,.16],0,.6],
 brass:[[.50,.32,.13],1,.3],bronze:[[.27,.17,.08],1,.42],copper:[[.44,.19,.10],1,.42],
 band:[[.085,.215,.195],.15,.5,[.008,.030,.027]],gold:[[.60,.39,.16],.8,.36,[.050,.030,.010]],
 water:[[.06,.30,.29],0,.16,[.012,.075,.070]],light:[[.8,.95,.9],0,.4,[.80,.98,.92]]}
const TURN=-100*Math.PI/180,COUNT=7,TOP=.375,DROP=.117,LEAN=.20
const mix=(a,b,t)=>a+(b-a)*t,V=(...a)=>new T.Vector3(...a)
// Along the spiral u counts projects. It opens as it goes down and levels out into a wide sweep.
const radius=u=>.285+.021*u+.014*Math.max(0,u-5.2)**2,height=u=>TOP-u*DROP+.042*Math.max(0,u-6)**2,U0=-.75,U1=7.75
const at=(u,r,y=0)=>V(Math.sin(u*TURN)*r,height(u)+y,Math.cos(u*TURN)*r)

export function build(){
 const parts=[]
 const add=(g,material,parent=new T.Matrix4(),x=0,y=0,z=0,turn)=>{g=g.index?g:g.clone();const m=new T.Matrix4().makeTranslation(x,y,z);if(turn)m.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn)));g.applyMatrix4(parent.clone().multiply(m))
  const n=g.attributes.position.count;parts.push({material,position:g.attributes.position.array,normal:g.attributes.normal.array,index:g.index?g.index.array:Array.from({length:n},(_,i)=>i)})}
 const box=(w,h,d,b=.0035)=>{const s=new T.Shape(),x=w/2-b,z=d/2-b;s.moveTo(-x,-z);s.lineTo(x,-z);s.lineTo(x,z);s.lineTo(-x,z);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:1});g.translate(0,0,b);g.rotateX(-Math.PI/2);return g} // stands on y = 0
 const rod=(a,b,r,k=6)=>new T.TubeGeometry(new T.LineCurve3(a,b),1,r,k)
 const bend=(points,r,n=16,k=5)=>new T.TubeGeometry(new T.CatmullRomCurve3(points),n,r,k)
 const drum=(r,h,k=28,r2=r)=>{const g=new T.CylinderGeometry(r2,r,h,k);g.translate(0,h/2,0);return g}
 const gem=(r,x,y,z,parent,m='water')=>add(new T.OctahedronGeometry(r),m,parent,x,y,z)

 // Spine: carved vertebrae round a column of light, tapering at both ends, with three tendons.
 const N=23,LOW=-.51,HIGH=.525
 add(new T.CylinderGeometry(.0165,.0165,HIGH-LOW+.04,10),'light',undefined,0,(HIGH+LOW)/2,0)
 for(let i=0;i<N;i++){const t=i/(N-1),y=mix(HIGH,LOW,t),k=.088*(.6+.4*Math.sin(Math.PI*Math.min(1,.18+t*.9)))*(i%2?.92:1.04),s=new T.Shape(),K=54
  for(let j=0;j<K;j++){const a=j/K*2*Math.PI,r=k*(.46+.62*Math.abs(Math.cos(a*1.5))**7);s[j?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  const hole=new T.Path();hole.absarc(0,0,.023,0,2*Math.PI,true);s.holes.push(hole)
  const g=new T.ExtrudeGeometry(s,{depth:.0165,bevelThickness:.004,bevelSize:.003,bevelSegments:1,curveSegments:8});g.translate(0,0,-.00825);g.rotateX(-Math.PI/2);g.rotateY(-t*2*Math.PI*2.4)
  add(g,'stone',undefined,0,y,0);add(new T.TorusGeometry(.031,.0036,5,20).rotateX(Math.PI/2),'brass',undefined,0,y-.0155,0)}
 for(let i=0;i<3;i++)add(bend(Array.from({length:60},(_,j)=>{const t=j/59,a=i*2.0944-t*2*Math.PI*2.4,r=.080*(.6+.4*Math.sin(Math.PI*Math.min(1,.18+t*.9)));return V(Math.sin(a)*r,mix(HIGH,LOW,t),Math.cos(a)*r)}),.0026,130,5),'brass')
 add(new T.ConeGeometry(.024,.105,16),'brass',undefined,0,HIGH+.088,0);add(new T.SphereGeometry(.023,16,10),'brass',undefined,0,HIGH+.028,0)
 add(new T.ConeGeometry(.026,.085,16).rotateX(Math.PI),'brass',undefined,0,LOW-.055,0)

 // Band: broad lanes with clean gaps, a cable along the edge, and loose stones.
 const lane=(a,b,m,sag,n=190)=>{const p=[],q=[],ix=[],W=3,thick=.0035
  for(const side of [1,-1])for(let i=0;i<=n;i++)for(let j=0;j<=W;j++){const u=mix(U0,U1,i/n),e=Math.min(1,(u-U0)/.9,(U1-u)/1.3),s=mix(a,b,mix(.5,j/W,Math.sqrt(Math.max(.0004,e)))),v=at(u,mix(.10,radius(u)+.045,s),-.052-sag*s+.005*Math.sin(u*7+s*4)+side*thick/2);p.push(v.x,v.y,v.z);q.push(0,side,0)}
  const row=W+1,half=(n+1)*row,quad=(a,b,c,d)=>ix.push(a,b,c,b,d,c)
  for(let i=0;i<n;i++){for(let j=0;j<W;j++){const k=i*row+j;quad(k,k+1,k+row,k+row+1);quad(half+k+1,half+k,half+k+row+1,half+k+row)}
   const k=i*row;quad(k,k+row,half+k,half+k+row);quad(k+W+row,k+W,half+k+W+row,half+k+W)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();add(g,m)}
 lane(.06,.19,'bronze',.02);lane(.225,.42,'band',.02);lane(.445,.485,'gold',.02);lane(.51,.70,'band',.02);lane(.735,.86,'gold',.02);lane(.89,.965,'bronze',.02)
 for(let k=0;k<2;k++)add(bend(Array.from({length:170},(_,i)=>{const u=mix(U0+.15,U1-.1,i/169),w=i*1.15+k*Math.PI;return at(u,radius(u)+.047+.0042*Math.cos(w),-.072+.0042*Math.sin(w))}),.0042,420,5),'brass')
 {let seed=5;const r=()=>(seed=seed*16807%2147483647)/2147483647;for(let i=0;i<90;i++){const u=mix(U0+.5,U1-.3,r()),g=new T.IcosahedronGeometry(.0035+.0085*r()**3,0),v=at(u,mix(.13,radius(u)+.07,r()),-.045+.03*r());g.scale(1,.7,1.2);add(g,r()<.7?'stone':'gold',undefined,v.x,v.y,v.z,[r()*6,r()*6,r()*6])}}

 // Projects, in the page's order.
 const minis=[
  m=>{ // roads: a cut mesa with a tower
   for(const [w,h,d,x,y,z] of [[.105,.034,.10,0,0,0],[.045,.03,.085,-.028,.034,0],[.04,.026,.08,.03,.034,.004],[.032,.022,.055,-.033,.064,-.008],[.026,.018,.045,.034,.06,-.01]])add(box(w,h,d,.004),'pale',m,x,y,z)
   add(box(.017,.062,.017,.002),'pale',m,-.036,.085,-.012);add(bend([V(-.05,.068,.03),V(-.02,.07,.036),V(.004,.05,.02),V(.022,.066,.03),V(.05,.064,.024)],.0042,20),'slate',m)},
  m=>{ // water: a tank and three basins
   add(box(.058,.022,.058),'pale',m);add(box(.046,.07,.046,.002),'water',m,0,.022,0);for(const x of [-1,1])for(const z of [-1,1])add(rod(V(x*.026,.02,z*.026),V(x*.026,.124,z*.026),.0024),'brass',m);add(box(.06,.006,.06,.002),'brass',m,0,.122,0)
   for(const [x,z,h] of [[-.05,.03,.045],[.052,.012,.055],[.01,.055,.028]]){add(drum(.0085,h,12),'pale',m,x,0,z);add(drum(.013,.009,16,.018),'bronze',m,x,h,z);add(bend([V(x*.45,.07,z*.45),V(x*.8,.088,z*.8),V(x,h+.012,z)],.0025,10),'brass',m)}},
  m=>{ // CuBe: a container hanging in its frame
   for(const x of [-.052,.052])add(box(.008,.115,.012,.0015),'copper',m,x,0,0);add(box(.122,.009,.014,.002),'copper',m,0,.113,0)
   add(box(.072,.044,.044,.002),'pale',m,0,.03,0);for(const y of [.027,.071])for(const z of [-.022,.022])add(box(.077,.005,.005,.001),'copper',m,0,y,z);for(const x of [-.036,.036])for(const z of [-.022,.022])add(box(.006,.05,.006,.001),'copper',m,x,.027,z)
   for(let i=0;i<9;i++)add(box(.003,.038,.0025,.0006),'stone',m,-.028+i*.007,.033,.0228);for(const x of [-.022,.022])add(rod(V(x*.35,.115,0),V(x,.076,0),.002),'brass',m)},
  m=>{ // regimes: layers held apart
   let y=0;[[.056,'stone'],[.048,'pale'],[.04,'pale'],[.032,'water'],[.026,'water']].forEach(([r,c],i)=>{const s=new T.Shape(),K=30;for(let j=0;j<K;j++){const a=j/K*2*Math.PI,q=r*(1+.13*Math.sin(a*2+i*1.7)+.07*Math.sin(a*3+i));s[j?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q*.8)}
    const h=i?.010:.017,g=new T.ExtrudeGeometry(s,{depth:h-.004,bevelSize:.002,bevelThickness:.002,bevelSegments:1});g.translate(0,0,.002);g.rotateX(-Math.PI/2);add(g,c,m,(i%2?1:-1)*.006,y,0);const next=y+(i?.029:.032);if(i<4)for(const [x,z] of [[-.014,.006],[.014,-.006]])add(rod(V(x,y+h-.002,z),V(x,next+.003,z),.0026),'bronze',m);y=next})},
  m=>{ // Light the Far Side: a harp of rays
   for(const x of [-.045,.004])add(box(.0075,.125,.0095,.0015),'brass',m,x,0,0);add(box(.06,.0075,.011,.0015),'brass',m,-.0205,.122,0)
   for(let i=0;i<10;i++){const a=V(-.041,.115-i*.0105,0),b=V(.062-i*.0035,.006,.004+i*.0025);add(rod(a,b,.0014,4),'gold',m);add(new T.SphereGeometry(.0042,8,6),'brass',m,...a.clone().lerp(b,.42+.028*i).toArray())}},
  m=>{ // education: a tree growing out of a book
   for(const s of [-1,1])for(let i=0;i<3;i++)add(box(.05,.0055,.07,.001),'pale',m,s*.027,.004+i*.005,0,[0,0,s*(.10+.07*i)])
   add(box(.112,.004,.078,.001),'bronze',m);const limb=(a,d,l,r,k)=>{const b=a.clone().addScaledVector(d,l);add(rod(a,b,r,5),'bronze',m);if(!k){gem(.0085,b.x,b.y,b.z,m,Math.abs(b.x)>.02?'gold':'water');return}for(const s of k===2?[-1,0,1]:[-1,1])limb(b,d.clone().applyAxisAngle(V(0,0,1),s*.62).applyAxisAngle(V(0,1,0),.5*s+.3).normalize(),l*.62,r*.72,k-1)}
   limb(V(0,.012,0),V(0,1,0),.056,.004,2)},
  m=>{ // research at ESA: a round table and its arches
   add(drum(.02,.034,20),'slate',m);add(drum(.056,.007,36),'pale',m,0,.034,0);add(new T.TorusGeometry(.056,.0032,5,36).rotateX(Math.PI/2),'brass',m,0,.0375,0);gem(.0165,0,.112,0,m)
   for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.sin(a)*.042,z=Math.cos(a)*.042;add(bend([V(x,.04,z),V(x*1.02,.078,z*1.02),V(x*.75,.104,z*.75),V(x*.2,.114,z*.2)],.0023,12),'brass',m);add(new T.OctahedronGeometry(.0068),'bronze',m,x*1.02,.08,z*1.02)}}]
 for(let u=0;u<COUNT;u++){const r=radius(u)+.005,p=at(u,r),m=new T.Matrix4().makeRotationY(u*TURN).setPosition(p).multiply(new T.Matrix4().makeScale(1.12,1.12,1.12))
  add(box(.15,.014,.15,.003),'stone',m,0,-.034,0);add(box(.135,.016,.135,.003),'stone',m,0,-.0205,0);add(box(.123,.006,.123,.0015),'bronze',m,0,-.005,0)
  minis[u](m);for(const s of [-1,1])add(rod(V(s*.012,-.01,-r/1.12+.02),V(s*.045,-.022,-.06),.0036),'brass',m)}
 return parts
}

const parts=build(),names=Object.keys(MATERIALS),views=[],accessors=[],chunks=[],primitives=[];let offset=0
const put=(a,type,target)=>{const n=type==='VEC3'?3:1,acc={bufferView:views.length,componentType:a instanceof Float32Array?5126:a instanceof Uint16Array?5123:5125,count:a.length/n,type}
 if(n===3){acc.min=[1/0,1/0,1/0];acc.max=[-1/0,-1/0,-1/0];a.forEach((v,i)=>{acc.min[i%3]=Math.min(acc.min[i%3],v);acc.max[i%3]=Math.max(acc.max[i%3],v)})}
 views.push({buffer:0,byteOffset:offset,byteLength:a.byteLength,target});const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=(4-b.length%4)%4;chunks.push(b,Buffer.alloc(pad));offset+=b.length+pad;return accessors.push(acc)-1}
names.forEach((name,material)=>{const p=[],n=[],x=[],seen=new Map()
 for(const q of parts)if(q.material===name)for(const i of q.index){const v=[0,1,2].map(k=>q.position[3*i+k]),w=[0,1,2].map(k=>q.normal[3*i+k]),key=[...v.map(a=>a.toFixed(5)),...w.map(a=>a.toFixed(2))].join();let k=seen.get(key);if(k===undefined){seen.set(key,k=p.length/3);p.push(...v);n.push(...w)}x.push(k)}
 primitives.push({attributes:{POSITION:put(new Float32Array(p),'VEC3',34962),NORMAL:put(new Float32Array(n),'VEC3',34962)},indices:put(p.length/3>65535?new Uint32Array(x):new Uint16Array(x),'SCALAR',34963),material})})
const json=JSON.stringify({asset:{version:'2.0',generator:'social-science-sculpture.mjs'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Social Science spiral',mesh:0,rotation:[Math.sin(LEAN/2),0,0,Math.cos(LEAN/2)]}],meshes:[{primitives}],
 materials:names.map(name=>{const [c,metallicFactor,roughnessFactor,glow]=MATERIALS[name];return {name,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...c,1],metallicFactor,roughnessFactor},...(glow?{emissiveFactor:glow}:{})}}),accessors,bufferViews:views,buffers:[{byteLength:offset}]})
const text=Buffer.from(json+' '.repeat((4-Buffer.byteLength(json)%4)%4)),head=Buffer.alloc(20),tail=Buffer.alloc(8),file=path.join(out,'socialScience.glb')
head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+offset,8);head.writeUInt32LE(text.length,12);head.write('JSON',16);tail.writeUInt32LE(offset);tail.write('BIN\0',4)
fs.writeFileSync(file,Buffer.concat([head,text,tail,...chunks]))
const full=read(file),light=lighten(full,{triangles:13000,error:.0022,drop:0})
write(path.join(out,'socialScience-s.glb'),light,full.materials)
console.log(full.M.length,'triangles',fs.statSync(file).size,'bytes; phones',light.idx.length/3,fs.statSync(path.join(out,'socialScience-s.glb')).size,'bytes, shift',(light.worst*100).toFixed(3)+'%')

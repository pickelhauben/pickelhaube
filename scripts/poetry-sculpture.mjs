// Makes Poetry's sculpture: node scripts/poetry-sculpture.mjs [out dir]
// One feather, cut to a pen, draws a line of gold that runs on beneath it.
// Writes poetry.glb, and poetry-s.glb for phones.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {read,lighten,write} from './lighten.mjs'
const out=process.argv[2]||fileURLToPath(new URL('../review/public/space/',import.meta.url))
// colour (linear), metallic, roughness, and the kind of grain it turns into (see source.js): 34 ivory, 161 gold, 226 copper
const MATERIALS={
 vane:[[.74,.65,.50],0,.50,34],shade:[[.50,.42,.31],0,.58,34],
 bronze:[[.235,.125,.055],.85,.36,226],gold:[[.70,.46,.18],1,.27,161]}
const V=(...a)=>new T.Vector3(...a),mix=(a,b,t)=>a+(b-a)*t,ease=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const seeded=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
const parts=[]
const add=(g,material)=>{g.computeVertexNormals();parts.push({material,position:g.attributes.position.array,normal:g.attributes.normal.array,index:g.index.array})}
/** A surface over a grid of points: rows of equal length. */
function sheet(rows,material,closed=false){
 const w=rows[0].length,x=[],g=new T.BufferGeometry()
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<w-1;j++){const a=i*w+j;x.push(a,a+w,a+1,a+1,a+w,a+w+1)}
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat().flatMap(p=>p.toArray()),3));g.setIndex(x);add(g,material)
 if(closed){const p=parts.at(-1).normal;for(let i=0;i<rows.length;i++)for(let k=0;k<3;k++){const a=(i*w)*3+k,b=(i*w+w-1)*3+k;p[a]=p[b]=(p[a]+p[b])/2}}
}
/** A rod along a curve. radius(t, angle) shapes and carves it. */
function rod(curve,radius,material,n=60,k=18,flat=1){
 const f=curve.computeFrenetFrames(n,false),rows=[],across=V(),up=V()
 for(let i=0;i<=n;i++){const t=i/n,c=curve.getPointAt(t),d=f.tangents[i]
  across.crossVectors(d,V(0,0,1)).normalize();up.crossVectors(across,d).normalize()
  rows.push(Array.from({length:k+1},(_,j)=>{const a=j/k*2*Math.PI,r=radius(t,a);return c.clone().addScaledVector(across,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r*flat)}))}
 sheet(rows,material,true)
}

// The feather's spine: a long bow that leans back as it rises.
const NIB=V(-.205,-.285,.06)
const spine=new T.CatmullRomCurve3([V(-.165,-.205,.055),V(-.085,-.060,.035),V(.005,.105,.0),V(.120,.265,-.045),V(.255,.405,-.06),V(.385,.485,-.015)])
const FROM=.20 // where the vane begins
// Half-widths of the vane along it: the broad inner side, and the narrow side that cuts the wind.
const WIDTH=[u=>.215*Math.pow(Math.sin(Math.PI*Math.pow(u*.955+.035,.68)),.62+.75*u),u=>.105*Math.pow(Math.sin(Math.PI*Math.pow(u*.955+.03,.66)),.60+.75*u)]
// Splits: [side, where, how far the barbs there have parted]
const SPLITS=[[0,.24,.055],[0,.52,.125],[1,.40,.10]]
const rnd=seeded(4127),N=58,L=12
for(const side of [0,1])for(let i=0;i<N;i++){
 const u=(i+.5)/N,t=mix(FROM,.985,u),root=spine.getPointAt(t),d=spine.getTangentAt(t),out_=V(d.y,-d.x,0).normalize().multiplyScalar(side?-1:1),face=V().crossVectors(d,out_).normalize();if(face.z<0)face.negate()
 // Barbs lean toward the tip, more so near it, and bend back a little at their ends.
 const down=1-ease(0,.13,u),lean=mix(side?.60:.86,.34,ease(.30,1,u))+.10*(rnd()-.5)*down,long=WIDTH[side](u)/Math.sin(lean+.08)*(1-.5*ease(.62,1,u))*(1+.02*(rnd()-.5)+.35*down*(rnd()-.4))
 let part=0;for(const [s,at,open] of SPLITS)if(s===side){const q=(u-at)*N/2.6;part-=open*Math.sign(q)*Math.exp(-Math.abs(q)*.42)}
 const step=spine.getLength()*(.985-FROM)/N,wide=step*Math.sin(lean)*1.32*(1-.45*down)
 const rows=[];let p=root.clone()
 for(let j=0;j<=L;j++){const v=j/L,a=lean+part*v*1.5+.16*v*v+down*.55*v*Math.sin(i*2.4)
  if(j){p.addScaledVector(out_,Math.sin(a)*long/L).addScaledVector(d,Math.cos(a)*long/L)}
  const along=V().addScaledVector(out_,Math.sin(a)).addScaledVector(d,Math.cos(a)),over=V().crossVectors(face,along).normalize()
  if(over.dot(d)<0)over.negate()
  // Across: a carved ridge, each barb lying a little over the next. Along: the vane is hollowed like a shallow gutter.
  const w=wide*(1-.12*v)*(v>.80?Math.sqrt(Math.max(0,1-((v-.80)/.2)**2)):1)*.5,lift=(side?.060:.085)*Math.sin(v*1.75)*(.35+.65*u)-.030*v*v+down*.05*v*Math.cos(i*1.9)
  const c=p.clone().addScaledVector(face,lift),r=.0052*(1-.5*v)
  rows.push([c.clone().addScaledVector(over,-w).addScaledVector(face,-.0028),c.clone().addScaledVector(over,-w*.25).addScaledVector(face,r),c.clone().addScaledVector(over,w).addScaledVector(face,-.0012)])}
 sheet(rows,i%7===3||i%11===6?'shade':'vane')
}
// The spine itself, gold, thinning to nothing.
const seen=new T.CatmullRomCurve3(Array.from({length:24},(_,i)=>spine.getPointAt(mix(FROM-.02,.992,i/23)).add(V(0,0,.006))))
rod(seen,t=>.0118*Math.pow(1-t,.72)+.0016,'gold',70,10)
// The bare quill, a bronze shaft carved with a slow spiral between gold rings, and the pen's point.
const quill=new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>spine.getPointAt((FROM+.012)*i/8)))
rod(quill,(t,a)=>(.0205-.0055*t)*(1+.13*Math.cos(3*a+t*15)*ease(0,.1,t)*ease(1,.9,t)),'bronze',80,30)
for(const [t,r] of [[.0,.0255],[.055,.0225],[.93,.0195],[.985,.0180]]){const p=quill.getPointAt(t),g=new T.TorusGeometry(r-.004,.0052,10,28);g.lookAt(quill.getTangentAt(t));g.translate(p.x,p.y,p.z);g.computeVertexNormals();parts.push({material:'gold',position:g.attributes.position.array,normal:g.attributes.normal.array,index:g.index.array})}
{ // Nib: a leaf of gold folded round the line of the pen, slit down the middle, with its breather hole.
 const top=quill.getPointAt(0),d=NIB.clone().sub(top),l=d.length();d.normalize();const across=V().crossVectors(d,V(0,0,1)).normalize(),up=V().crossVectors(across,d).normalize();if(up.z<0)up.negate()
 for(const s of [-1,1]){const rows=[];for(let i=0;i<=22;i++){const v=i/22,w=.0235*(v<.34?.80+.30*Math.sin(v/.34*Math.PI/2):1.10*Math.pow(Math.max(0,1-(v-.34)/.66),.82))+.0012,hole=.0052*Math.sqrt(Math.max(0,1-((v-.46)/.055)**2)),gap=.0009+hole
   rows.push(Array.from({length:7},(_,j)=>{const x=mix(gap,w,j/6),q=x/.027;return top.clone().addScaledVector(d,v*l).addScaledVector(across,s*x).addScaledVector(up,.017*(1-v*.8)*Math.sqrt(Math.max(0,1-q*q*.9)))}))}
  sheet(rows,'gold')}}
// What it has written: a stroke that swells and thins as a pen does, loops once, and runs on to the right.
const line=new T.CatmullRomCurve3([[-.205,-.285,.06],[-.262,-.318,.07],[-.352,-.318,.055],[-.405,-.262,.02],[-.378,-.205,-.01],[-.318,-.215,-.005],[-.290,-.290,.03],[-.235,-.385,.075],[-.110,-.432,.085],[.045,-.395,.05],[.185,-.335,.01],[.310,-.325,-.01],[.385,-.372,.01],[.362,-.430,.035],[.300,-.418,.04],[.297,-.380,.03]].map(p=>V(...p)),false,'centripetal')
const swell=t=>.0062+.0165*Math.pow(Math.sin(Math.PI*Math.min(1,t/.27)),2)*(t<.27)+.0235*Math.pow(Math.max(0,Math.sin(Math.PI*(t-.30)/.42)),1.5)*(t>.30&&t<.72)+.0085*Math.pow(Math.max(0,Math.sin(Math.PI*(t-.74)/.24)),1.4)*(t>.74&&t<.98)
rod(line,t=>swell(t)*Math.min(1,.25+(1-t)*18),'gold',190,12,.42)

function save(file){
 const names=Object.keys(MATERIALS).filter(m=>parts.some(p=>p.material===m)),all=new T.Box3();for(const q of parts)for(let i=0;i<q.position.length;i+=3)all.expandByPoint(V(q.position[i],q.position[i+1],q.position[i+2]))
 // Centred, and as large as the sculpture it follows.
 const c=all.getCenter(V()).toArray(),k=.92/Math.max(...all.getSize(V()).toArray()),views=[],accessors=[],chunks=[];let offset=0
 const put=(a,type,target)=>{const n=type==='VEC3'?3:1,acc={bufferView:views.length,componentType:a instanceof Float32Array?5126:a instanceof Uint16Array?5123:5125,count:a.length/n,type}
  if(n===3){acc.min=[1/0,1/0,1/0];acc.max=[-1/0,-1/0,-1/0];a.forEach((v,i)=>{acc.min[i%3]=Math.min(acc.min[i%3],v);acc.max[i%3]=Math.max(acc.max[i%3],v)})}
  views.push({buffer:0,byteOffset:offset,byteLength:a.byteLength,target});const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=Buffer.alloc((4-b.length%4)%4);chunks.push(b,pad);offset+=b.length+pad.length;return accessors.push(acc)-1}
 const primitives=names.map((name,material)=>{const p=[],n=[],x=[]
  for(const q of parts)if(q.material===name){const base=p.length/3;for(let i=0;i<q.position.length;i++)p.push((q.position[i]-c[i%3])*k),n.push(q.normal[i]);for(const i of q.index)x.push(base+i)}
  return {attributes:{POSITION:put(new Float32Array(p),'VEC3',34962),NORMAL:put(new Float32Array(n),'VEC3',34962)},indices:put(p.length/3>65535?new Uint32Array(x):new Uint16Array(x),'SCALAR',34963),material}})
 const json=JSON.stringify({asset:{version:'2.0',generator:'poetry-sculpture.mjs'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'poetry',mesh:0}],meshes:[{primitives}],
  materials:names.map(name=>{const [color,metallicFactor,roughnessFactor,kind]=MATERIALS[name];return {name,extras:{kind},doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor,roughnessFactor}}}),accessors,bufferViews:views,buffers:[{byteLength:offset}]})
 const text=Buffer.from(json+' '.repeat((4-Buffer.byteLength(json)%4)%4)),head=Buffer.alloc(20),tail=Buffer.alloc(8)
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+offset,8);head.writeUInt32LE(text.length,12);head.write('JSON',16);tail.writeUInt32LE(offset);tail.write('BIN\0',4)
 fs.writeFileSync(file,Buffer.concat([head,text,tail,...chunks]))
}
const file=path.join(out,'poetry.glb'),small=path.join(out,'poetry-s.glb');save(file)
const full=read(file),light=lighten(full,{triangles:4200,error:.004,drop:0});write(small,light,full.materials)
console.log('poetry',full.M.length,'triangles',fs.statSync(file).size,'bytes; phones',light.idx.length/3,fs.statSync(small).size,'shift',(light.worst*100).toFixed(2)+'%')

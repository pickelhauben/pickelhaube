// Makes the light phone copies of the orbit models: node lighten.mjs <dir with .glb files> [out dir]
// The originals are only read. Quadric edge collapse, one mesh per model,
// 16-bit positions, 8-bit normals, and a small palette instead of one draw per material.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const [dir,out=dir]=process.argv.slice(2)
// error: largest average surface shift, as a share of the model's size. drop: smallest part kept.
// The first four also feed the particle form in the centre, so they stay finer.
export const plan={
 socialScience:{triangles:13000,error:.0022,drop:0},
 art:{triangles:11000,error:.0022,drop:0},
 journey:{triangles:11000,error:.0022,drop:0},
 philosophy:{triangles:12000,error:.0022,drop:0},
 camera:{triangles:3600,error:.012,drop:.03},
}
const CREASE=Math.cos(38*Math.PI/180)
const mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
function trs(n){
 if(n.matrix)return n.matrix
 const [x,y,z,w]=n.rotation||[0,0,0,1],[a,b,c]=n.scale||[1,1,1],[t,u,v]=n.translation||[0,0,0]
 return [(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b,(1-2*(x*x+z*z))*b,2*(y*z+x*w)*b,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,t,u,v,1]
}
export function read(file){
 const b=fs.readFileSync(file),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(28+n)
 const V=[],F=[],M=[]
 const attr=i=>{
  const a=j.accessors[i],v=j.bufferViews[a.bufferView],at=(v.byteOffset||0)+(a.byteOffset||0),k=a.type==='VEC3'?3:1,o=[]
  if(v.byteStride||a.sparse)throw Error('Unsupported accessor')
  for(let q=0;q<a.count*k;q++)o.push(a.componentType===5126?bin.readFloatLE(at+q*4):a.componentType===5125?bin.readUInt32LE(at+q*4):a.componentType===5123?bin.readUInt16LE(at+q*2):bin[at+q])
  return o
 }
 const visit=(i,m)=>{
  const d=j.nodes[i],w=mul(m,trs(d))
  for(const p of j.meshes[d.mesh]?.primitives||[]){
   const a=attr(p.attributes.POSITION),x=attr(p.indices),base=V.length/3
   for(let q=0;q<a.length;q+=3)for(let r=0;r<3;r++)V.push(w[r]*a[q]+w[4+r]*a[q+1]+w[8+r]*a[q+2]+w[12+r])
   for(let q=0;q<x.length;q+=3){F.push(x[q]+base,x[q+1]+base,x[q+2]+base);M.push(p.material)}
  }
  for(const c of d.children||[])visit(c,w)
 }
 for(const i of j.scenes[j.scene||0].nodes)visit(i,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
 return {V,F,M,materials:j.materials}
}
export function lighten({V,F,M},{triangles,error,drop}){
 const lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0]
 for(let i=0;i<V.length;i++){lo[i%3]=Math.min(lo[i%3],V[i]);hi[i%3]=Math.max(hi[i%3],V[i])}
 const span=Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])
 // Weld by position within one material, so parts stay separate but seams close.
 const map=new Map(),P=[],id=new Int32Array(V.length/3),q=span*2e-6
 const weld=(i,m)=>{const k=m+','+Math.round(V[3*i]/q)+','+Math.round(V[3*i+1]/q)+','+Math.round(V[3*i+2]/q);let a=map.get(k);if(a===undefined){a=P.length/3;map.set(k,a);P.push(V[3*i],V[3*i+1],V[3*i+2])}return a}
 let T=[],TM=[]
 for(let f=0;f<M.length;f++){const a=weld(F[3*f],M[f]),b=weld(F[3*f+1],M[f]),c=weld(F[3*f+2],M[f]);if(a!==b&&b!==c&&a!==c){T.push(a,b,c);TM.push(M[f])}}
 const nv=P.length/3
 // Parts, for dropping what is too small to see.
 const root=Int32Array.from({length:nv},(_,i)=>i),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i}
 for(let i=0;i<T.length;i+=3){root[find(T[i])]=find(T[i+1]);root[find(T[i+1])]=find(T[i+2])}
 const box=new Map()
 for(let i=0;i<nv;i++){const r=find(i);let b=box.get(r);if(!b)box.set(r,b=[1/0,1/0,1/0,-1/0,-1/0,-1/0]);for(let k=0;k<3;k++){b[k]=Math.min(b[k],P[3*i+k]);b[k+3]=Math.max(b[k+3],P[3*i+k])}}
 const small=r=>{const b=box.get(find(r));return Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2])<drop*span}
 if(drop){const t=[],m=[];for(let f=0;f<TM.length;f++)if(!small(T[3*f])){t.push(T[3*f],T[3*f+1],T[3*f+2]);m.push(TM[f])}T=t;TM=m}
 // Quadrics: area-weighted planes, plus a wall along every open edge.
 const Q=new Float64Array(nv*11)
 const plane=(v,a,b,c,d,w)=>{const o=v*11;Q[o]+=w*a*a;Q[o+1]+=w*a*b;Q[o+2]+=w*a*c;Q[o+3]+=w*a*d;Q[o+4]+=w*b*b;Q[o+5]+=w*b*c;Q[o+6]+=w*b*d;Q[o+7]+=w*c*c;Q[o+8]+=w*c*d;Q[o+9]+=w*d*d;Q[o+10]+=w}
 const normal=(a,b,c)=>{const ux=P[3*b]-P[3*a],uy=P[3*b+1]-P[3*a+1],uz=P[3*b+2]-P[3*a+2],vx=P[3*c]-P[3*a],vy=P[3*c+1]-P[3*a+1],vz=P[3*c+2]-P[3*a+2];return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]}
 const around=Array.from({length:nv},()=>[]),edges=new Map(),nt=TM.length,alive=new Uint8Array(nt).fill(1)
 for(let f=0;f<nt;f++){
  const t=[T[3*f],T[3*f+1],T[3*f+2]],n=normal(...t),l=Math.hypot(...n)
  if(l<1e-14*span*span){alive[f]=0;continue}
  const [a,b,c]=n.map(x=>x/l),d=-(a*P[3*t[0]]+b*P[3*t[0]+1]+c*P[3*t[0]+2])
  for(const v of t){plane(v,a,b,c,d,l);around[v].push(f)}
  for(let k=0;k<3;k++){const x=t[k],y=t[(k+1)%3],key=x<y?x*nv+y:y*nv+x,e=edges.get(key);if(e)e.n++;else edges.set(key,{x,y,n:1,a,b,c})}
 }
 for(const {x,y,n,a,b,c} of edges.values())if(n===1){
  const ex=P[3*y]-P[3*x],ey=P[3*y+1]-P[3*x+1],ez=P[3*y+2]-P[3*x+2]
  let wx=ey*c-ez*b,wy=ez*a-ex*c,wz=ex*b-ey*a;const l=Math.hypot(wx,wy,wz)||1;wx/=l;wy/=l;wz/=l
  const d=-(wx*P[3*x]+wy*P[3*x+1]+wz*P[3*x+2]),w=(ex*ex+ey*ey+ez*ez)*2
  plane(x,wx,wy,wz,d,w);plane(y,wx,wy,wz,d,w)
 }
 const tmp=new Float64Array(11)
 const cost=(x,y,z)=>{const t=tmp;return Math.max(0,t[0]*x*x+2*t[1]*x*y+2*t[2]*x*z+2*t[3]*x+t[4]*y*y+2*t[5]*y*z+2*t[6]*y+t[7]*z*z+2*t[8]*z+t[9])/(t[10]||1)}
 const stamp=new Uint32Array(nv),heap=[]
 const push=e=>{let i=heap.push(e)-1;while(i){const p=(i-1)>>1;if(heap[p].c<=e.c)break;heap[i]=heap[p];i=p}heap[i]=e}
 const pop=()=>{const top=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let k=2*i+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1].c<heap[k].c)k++;if(heap[k].c>=e.c)break;heap[i]=heap[k];i=k}heap[i]=e}return top}
 function offer(a,b){
  for(let k=0;k<11;k++)tmp[k]=Q[a*11+k]+Q[b*11+k]
  const t=tmp,A=P.slice(3*a,3*a+3),B=P.slice(3*b,3*b+3),mid=A.map((v,k)=>(v+B[k])/2),len=Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])
  const opts=[A,B,mid]
  const c0=t[4]*t[7]-t[5]*t[5],c1=t[2]*t[5]-t[1]*t[7],c2=t[1]*t[5]-t[2]*t[4],det=t[0]*c0+t[1]*c1+t[2]*c2
  if(Math.abs(det)>1e-4*t[10]**3){
   const o=[-(c0*t[3]+c1*t[6]+c2*t[8])/det,-(c1*t[3]+(t[0]*t[7]-t[2]*t[2])*t[6]+(t[1]*t[2]-t[0]*t[5])*t[8])/det,-(c2*t[3]+(t[1]*t[2]-t[0]*t[5])*t[6]+(t[0]*t[4]-t[1]*t[1])*t[8])/det]
   if(Math.hypot(o[0]-mid[0],o[1]-mid[1],o[2]-mid[2])<len*1.5)opts.push(o)
  }
  let best,c=1/0;for(const o of opts){const e=cost(...o);if(e<c){c=e;best=o}}
  // The small length term only breaks ties on flat areas.
  push({a,b,sa:stamp[a],sb:stamp[b],p:best,e:c,c:c+len*len*1e-5})
 }
 for(const {x,y} of edges.values())offer(x,y)
 let live=alive.reduce((s,v)=>s+v,0),worst=0
 const limit=(error*span)**2
 while(heap.length&&live>triangles){
  const {a,b,sa,sb,p,e}=pop()
  if(stamp[a]!==sa||stamp[b]!==sb)continue
  if(e>limit)continue
  // Refuse to fold a face over or to join two sheets.
  const na=new Set(),nb=new Set();let shared=0,ok=true
  for(const f of around[a])if(alive[f])for(let k=0;k<3;k++)na.add(T[3*f+k])
  for(const f of around[b])if(alive[f])for(let k=0;k<3;k++)nb.add(T[3*f+k])
  for(const v of na)if(v!==a&&v!==b&&nb.has(v))shared++
  if(shared>2)continue
  const old=[P[3*a],P[3*a+1],P[3*a+2],P[3*b],P[3*b+1],P[3*b+2]]
  const faces=[...new Set([...around[a],...around[b]])].filter(f=>alive[f]),keep=[]
  for(const f of faces){const t=[T[3*f],T[3*f+1],T[3*f+2]];if(!(t.includes(a)&&t.includes(b)))keep.push([f,normal(...t)])}
  if(!keep.length)continue
  for(let k=0;k<3;k++)P[3*a+k]=P[3*b+k]=p[k]
  for(const [f,n] of keep){const m=normal(T[3*f],T[3*f+1],T[3*f+2]),l=Math.hypot(...m)*Math.hypot(...n);if(m[0]*n[0]+m[1]*n[1]+m[2]*n[2]<.25*l||l===0){ok=false;break}}
  if(!ok){for(let k=0;k<3;k++){P[3*a+k]=old[k];P[3*b+k]=old[k+3]}continue}
  for(const f of faces){const t=[T[3*f],T[3*f+1],T[3*f+2]];if(t.includes(a)&&t.includes(b)){alive[f]=0;live--}else for(let k=0;k<3;k++)if(T[3*f+k]===b)T[3*f+k]=a}
  for(let k=0;k<11;k++)Q[a*11+k]+=Q[b*11+k]
  around[a]=keep.map(k=>k[0]);around[b]=[];stamp[a]++;stamp[b]++;worst=Math.max(worst,e)
  const near=new Set();for(const f of around[a])for(let k=0;k<3;k++)near.add(T[3*f+k]);near.delete(a)
  for(const v of near)offer(a,v)
 }
 // Smooth normals within a crease angle; corners that share one become one vertex.
 const fn=new Map();for(let f=0;f<nt;f++)if(alive[f])fn.set(f,normal(T[3*f],T[3*f+1],T[3*f+2]))
 const pos=[],nor=[],mat=[],idx=[],seen=new Map()
 for(const [f,n] of fn){const ln=Math.hypot(...n)||1
  for(let k=0;k<3;k++){const v=T[3*f+k];let s=[0,0,0]
   for(const g of around[v]){const m=fn.get(g);if(!m)continue;const lm=Math.hypot(...m)||1;if((m[0]*n[0]+m[1]*n[1]+m[2]*n[2])/(lm*ln)>CREASE)s=s.map((x,i)=>x+m[i])}
   const l=Math.hypot(...s)||1,o=s.map(x=>Math.round(x/l*127)),key=v+','+o+','+TM[f];let i=seen.get(key)
   if(i===undefined){i=mat.length;seen.set(key,i);pos.push(P[3*v],P[3*v+1],P[3*v+2]);nor.push(...o);mat.push(TM[f])}
   idx.push(i)}}
 return {pos,nor,mat,idx,span,worst:Math.sqrt(worst)/span,before:nt}
}
// A standard GLB (KHR_mesh_quantization). TEXCOORD_0.x is the column of the palette, listed in extras.
export function write(file,{pos,nor,mat,idx},materials){
 const n=mat.length;if(n>65535)throw Error('Too many vertices')
 const used=[...new Set(mat)].sort((a,b)=>a-b),lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0]
 for(let i=0;i<pos.length;i++){lo[i%3]=Math.min(lo[i%3],pos[i]);hi[i%3]=Math.max(hi[i%3],pos[i])}
 const mid=lo.map((v,k)=>(v+hi[k])/2),half=Math.max(...hi.map((v,k)=>(v-lo[k])/2))
 // One 12-byte vertex: position (3 x 16 bit), palette column (16 bit), normal (3 x 8 bit), padding.
 const vb=Buffer.alloc(n*12),ib=Buffer.alloc(Math.ceil(idx.length/2)*4),min=[1/0,1/0,1/0],max=[-1/0,-1/0,-1/0]
 for(let i=0;i<n;i++){for(let k=0;k<3;k++){const q=Math.round((pos[3*i+k]-mid[k])/half*32767);min[k]=Math.min(min[k],q);max[k]=Math.max(max[k],q);vb.writeInt16LE(q,i*12+k*2);vb.writeInt8(nor[3*i+k],i*12+8+k)}vb.writeUInt16LE(used.indexOf(mat[i]),i*12+6)}
 idx.forEach((v,i)=>ib.writeUInt16LE(v,i*2))
 const palette=used.map(m=>{const p=materials[m].pbrMetallicRoughness||{};return {color:(p.baseColorFactor||[1,1,1]).slice(0,3),metallic:p.metallicFactor??1,roughness:p.roughnessFactor??1,...(materials[m].extras?.kind!==undefined?{kind:materials[m].extras.kind}:{}),...(materials[m].emissiveFactor?{glow:materials[m].emissiveFactor}:{})}})
 const j={asset:{version:'2.0',generator:'lighten.mjs'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,translation:mid,scale:[half,half,half]}],
  meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,_PALETTE:2},indices:3}],extras:{palette}}],
  accessors:[{bufferView:0,componentType:5122,normalized:true,count:n,type:'VEC3',min,max},{bufferView:0,byteOffset:8,componentType:5120,normalized:true,count:n,type:'VEC3'},{bufferView:0,byteOffset:6,componentType:5123,count:n,type:'SCALAR'},{bufferView:1,componentType:5123,count:idx.length,type:'SCALAR'}],
  bufferViews:[{buffer:0,byteLength:vb.length,byteStride:12,target:34962},{buffer:0,byteOffset:vb.length,byteLength:ib.length,target:34963}],buffers:[{byteLength:vb.length+ib.length}]}
 let s=JSON.stringify(j);s+=' '.repeat((4-Buffer.byteLength(s)%4)%4)
 const h=Buffer.alloc(20),c=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+s.length+vb.length+ib.length,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);c.writeUInt32LE(vb.length+ib.length,0);c.write('BIN\0',4)
 fs.writeFileSync(file,Buffer.concat([h,Buffer.from(s),c,vb,ib]))
}
if(process.argv[1]===fileURLToPath(import.meta.url)&&dir)for(const [id,p] of Object.entries(plan)){
 const src=read(path.join(dir,id+'.glb')),o=lighten(src,p),file=path.join(out,id+'-s.glb')
 write(file,o,src.materials)
 console.log(id.padEnd(14),String(o.before).padStart(6),'->',String(o.idx.length/3).padStart(6),'triangles',String(o.mat.length).padStart(6),'vertices',String(fs.statSync(file).size).padStart(7),'bytes  shift',(o.worst*100).toFixed(3)+'%')
}

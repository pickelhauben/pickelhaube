// The particle forms of the centre as plain numbers: no page, no Three.js, so a worker can prepare them.
// A form is {pos, norm, data, rim}: position and facing as in the .bin files, tone and kind, and its outline.
import {outline} from './edges.js'
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const blank=n=>({pos:new Int16Array(3*n),norm:new Int8Array(2*n),data:new Uint8Array(2*n)})
function put(f,i,x,y,z,nx,ny,nz,tone,kind){
 const l=127/(Math.abs(nx)+Math.abs(ny)+Math.abs(nz)||1)
 f.pos[3*i]=x*32767;f.pos[3*i+1]=-y*32767;f.pos[3*i+2]=z*32767
 f.norm[2*i]=nx*l;f.norm[2*i+1]=-ny*l;f.data[2*i]=tone;f.data[2*i+1]=kind
}
export async function prepare(job){
 const f=job.url?await stored(job):shape(job)
 f.rim=outline({array:f.pos,count:job.n,normalized:true})
 return f
}
const shape=job=>job.book?book(job.n):job.carved?carved(job):sampled(job)
export const buffers=f=>[f.pos,f.norm,f.data,...Object.values(f.rim)].map(a=>a.buffer)
// The files keep neighbours together. In a mixed order any first part of the grains is still the whole form,
// so a slow phone can draw fewer of them.
async function stored({url,n}){
 const r=await fetch(url);if(!r.ok)throw Error(r.status+' '+url)
 const b=await r.arrayBuffer();if(b.byteLength!==n*10)throw Error('Particle count')
 const f=blank(n),d=new DataView(b),at=Uint32Array.from({length:n},(_,i)=>i),rnd=random(5081)
 for(let i=n-1;i>0;i--){const j=rnd()*(i+1)|0,k=at[i];at[i]=at[j];at[j]=k}
 for(let i=0;i<n;i++){const o=at[i]*10
  for(let j=0;j<3;j++)f.pos[3*i+j]=d.getInt16(o+2*j,true)
  for(let j=0;j<2;j++){f.norm[2*i+j]=d.getInt8(o+6+j);f.data[2*i+j]=d.getUint8(o+8+j)}}
 return f
}
// Grains spread over a mesh in proportion to its surface.
// favour: [height, gain] gives everything above that share of the height more grains, so a broad foot does not take them all.
function sampled({parts,n,span,kind,favour,lean=.08,turn=-.18}){
 const f=blank(n),rnd=random(87191),areas=[],faces=[];let area=0
 for(const {position:p,index,matrix:m} of parts){
  const v=new Float32Array(p.length)
  for(let i=0;i<p.length;i+=3)for(let k=0;k<3;k++)v[i+k]=m[k]*p[i]+m[4+k]*p[i+1]+m[8+k]*p[i+2]+m[12+k]
  for(let i=0;i<index.length;i+=3){
   const [a,b,c]=[index[i]*3,index[i+1]*3,index[i+2]*3]
   const ux=v[b]-v[a],uy=v[b+1]-v[a+1],uz=v[b+2]-v[a+2],wx=v[c]-v[a],wy=v[c+1]-v[a+1],wz=v[c+2]-v[a+2]
   let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const l=Math.hypot(nx,ny,nz)
   if(!l)continue
   const s=(nz<0?-1:1)/l,high=favour&&(v[a+1]+(uy+wy)/3)/span>favour[0]
   area+=high?l*favour[1]:l;areas.push(area);faces.push(v[a],v[a+1],v[a+2],ux,uy,uz,wx,wy,wz,nx*s,ny*s,nz*s,kind)
  }
 }
 const F=Float32Array.from(faces),A=Float64Array.from(areas),cx=Math.cos(lean),sx=Math.sin(lean),cy=Math.cos(turn),sy=Math.sin(turn),k=.81/span
 const tilt=(x,y,z)=>{const X=cy*x+sy*z,Z=cy*z-sy*x;return [X,cx*y-sx*Z,sx*y+cx*Z]}
 for(let i=0;i<n;i++){
  const t=rnd()*area;let lo=0,hi=A.length-1
  while(lo<hi){const mid=(lo+hi)>>1;if(A[mid]<t)lo=mid+1;else hi=mid}
  const o=lo*13,u=Math.sqrt(rnd()),v=rnd(),p=u*(1-v),q=u*v
  const [x,y,z]=tilt(F[o]+p*F[o+3]+q*F[o+6],F[o+1]+p*F[o+4]+q*F[o+7],F[o+2]+p*F[o+5]+q*F[o+8]),[a,b,c]=tilt(F[o+9],F[o+10],F[o+11])
  put(f,i,x*k,y*k,z*k,a,b,c,45+Math.max(0,Math.min(197,125*c+60*b+45*rnd()+34)),F[o+12])
 }
 return f
}
// A carved form: only what the viewer can see gets grains, as many for each patch of the picture, and the sharp edges are
// drawn out in brighter ones. Small bodies and lettering stay readable this way.
// kinds: the grain's material, one number for a part or one for each vertex. INK hides what is behind it and stays dark.
const INK=255
function carved({parts,n,span,lean,turn}){
 const f=blank(n),rnd=random(52361),k=.81/span,cx=Math.cos(lean),sx=Math.sin(lean),cy=Math.cos(turn),sy=Math.sin(turn)
 const V=[],faces=[],R=320,front=new Float32Array(R*R).fill(-9),edges=new Map(),cell=v=>Math.max(0,Math.min(R-1,(v+.5)*R|0))
 for(const {position:p,index,matrix:m,kinds} of parts){
  const base=V.length/3
  for(let i=0;i<p.length;i+=3){
   const x=m[0]*p[i]+m[4]*p[i+1]+m[8]*p[i+2]+m[12],y=m[1]*p[i]+m[5]*p[i+1]+m[9]*p[i+2]+m[13],z=m[2]*p[i]+m[6]*p[i+1]+m[10]*p[i+2]+m[14],X=cy*x+sy*z,Z=cy*z-sy*x
   V.push(X*k,(cx*y-sx*Z)*k,(sx*y+cx*Z)*k)}
  for(let i=0;i<index.length;i+=3)faces.push([base+index[i],base+index[i+1],base+index[i+2],kinds?.length?kinds[index[i]]:kinds])
 }
 // What is in front, on a grid; then each face's facing, and the edges where two faces meet at an angle.
 const keep=[]
 for(const [a,b,c,kind] of faces){
  const [ax,ay,az,bx,by,bz,qx,qy,qz]=[a,b,c].flatMap(i=>[V[3*i],V[3*i+1],V[3*i+2]])
  let nx=(by-ay)*(qz-az)-(bz-az)*(qy-ay),ny=(bz-az)*(qx-ax)-(bx-ax)*(qz-az),nz=(bx-ax)*(qy-ay)-(by-ay)*(qx-ax);const l=Math.hypot(nx,ny,nz);if(l<1e-12)continue
  const D=nz;nx/=l;ny/=l;nz/=l
  if(Math.abs(nz)>1e-3)for(let j=cell(Math.min(ay,by,qy));j<=cell(Math.max(ay,by,qy));j++)for(let i=cell(Math.min(ax,bx,qx));i<=cell(Math.max(ax,bx,qx));i++){
   const x=(i+.5)/R-.5,y=(j+.5)/R-.5,u=((x-ax)*(qy-ay)-(y-ay)*(qx-ax))/D,v=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/D
   if(u>=-.02&&v>=-.02&&u+v<=1.02)front[j*R+i]=Math.max(front[j*R+i],az+u*(bz-az)+v*(qz-az))}
  const back=nz<0;if(back){nx=-nx;ny=-ny;nz=-nz}
  const t=keep.push({p:[ax,ay,az,bx-ax,by-ay,bz-az,qx-ax,qy-ay,qz-az],n:[nx,ny,nz],back,kind,w:kind===INK?0:l*(nz+.06)*(kind===226?.7:1)})-1
  const name=i=>[0,1,2].map(c=>Math.round(V[3*i+c]*4000)).join()
  for(const [i,j] of [[a,b],[b,c],[c,a]]){const g=name(i),h=name(j),key=g<h?g+'|'+h:h+'|'+g,e=edges.get(key);if(e)e.t.push(t);else edges.set(key,{i,j,t:[t]})}
 }
 const lines=[],sum=[],lengths=[];let area=0,length=0
 for(const {w} of keep)sum.push(area+=w)
 for(const {i,j,t} of edges.values()){
  const [p,q]=[keep[t[0]],keep[t[t.length-1]]],same=Math.abs(p.n[0]*q.n[0]+p.n[1]*q.n[1]+p.n[2]*q.n[2]);// Kept: creases, open rims, and the outline of anything round.
  if(t.length>1&&same>.84&&p.back===q.back)continue
  if(p.kind===INK&&q.kind===INK)continue
  const s=[V[3*i],V[3*i+1],V[3*i+2]],e=[V[3*j]-s[0],V[3*j+1]-s[1],V[3*j+2]-s[2]],h=p.n.map((v,c)=>v+q.n[c]);h[2]+=.5
  lines.push({s,e,n:h,kind:p.kind===INK?q.kind:p.kind});lengths.push(length+=Math.hypot(e[0],e[1])+1e-4)}
 const pick=(a,t)=>{let lo=0,hi=a.length-1;while(lo<hi){const m=lo+hi>>1;if(a[m]<t)lo=m+1;else hi=m}return lo}
 const share=lines.length?.30:0
 for(let i=0,tries=0;i<n;){
  const edge=rnd()<share;let x,y,z,o,tone
  if(edge){o=lines[pick(lengths,rnd()*length)];const t=rnd(),j=()=>(rnd()+rnd()-1)*.0022;x=o.s[0]+t*o.e[0]+j();y=o.s[1]+t*o.e[1]+j();z=o.s[2]+t*o.e[2];tone=(o.kind===226?120:172)+58*rnd()}
  else{o=keep[pick(sum,rnd()*area)];const u=Math.sqrt(rnd()),v=rnd(),a=u*(1-v),b=u*v,p=o.p;x=p[0]+a*p[3]+b*p[6];y=p[1]+a*p[4]+b*p[7];z=p[2]+a*p[5]+b*p[8]
   const lit=Math.max(0,-.42*o.n[0]+.58*o.n[1]+.70*o.n[2]);tone=62+120*lit*lit+50*Math.max(0,lit-.8)+44*rnd()}
  if(z<front[cell(y)*R+cell(x)]-.016&&++tries<n*12)continue
  put(f,i++,x,y,z,...o.n,Math.min(250,tone),o.kind)
 }
 return f
}
// An open book, seen from in front and a little above: two page blocks that rise from the gutter and fall
// to the fore-edge, the stacked page edges below them, the cover's border, a few turning leaves and a ribbon.
const IVORY=34,BRASS=98,COPPER=226
function book(n){
 const f=blank(n),rnd=random(41017),W=.44,H=.50,lean=.80,c=Math.cos(lean),s=Math.sin(lean)
 const rise=u=>.155*Math.sin(Math.PI*Math.pow(u,.62))*(1-.35*u)+.012,slope=u=>(rise(u+.01)-rise(u-.01+(u<.01?.01:0)))/(.02*W)
 // Book space: x across, d from the near edge (0) to the far one (1), h above the table.
 const at=(i,x,d,h,nx,nd,nh,tone,kind)=>{const y=(d-.5)*H,Y=y*c+h*s-.055,Z=h*c-y*s,ny=nd*c+nh*s,nz=nh*c-nd*s;put(f,i,x,Y,Z,nx,ny,nz,Math.max(20,Math.min(250,tone)),kind)}
 for(let i=0;i<n;i++){
  const part=rnd(),side=rnd()<.5?-1:1,g=rnd()*26-13
  if(part<.50){ // pages, with lines of writing left dark
   const u=Math.pow(rnd(),.9),d=rnd(),line=d*15%1,text=u>.13&&u<.86&&d>.1&&d<.9&&line<.42&&!(Math.floor(d*15)%5===4&&u>.5),m=slope(u)
   if(text&&rnd()<.62){i--;continue}
   at(i,side*u*W,d,rise(u),-side*m,0,1,(text?104:206)+g-70*Math.exp(-u*16)-side*18*(u-.3),IVORY)
  }else if(part<.68){ // the near edge of the page blocks: a stack of thin leaves
   const u=rnd(),t=rnd(),leaf=Math.floor(t*9)/9
   at(i,side*u*W,0,-.075+(rise(u)+.075)*(leaf+.03*rnd()),0,-1,.25,118+120*leaf+g,IVORY)
  }else if(part<.735){ // fore-edges
   const t=Math.floor(rnd()*9)/9;at(i,side*(W+.004+.014*(1-t)),rnd(),-.075+(rise(1)+.075)*t,side,-.2,.3,120+70*t+g,IVORY)
  }else if(part<.865){ // the cover, a border wider than the pages
   const e=rnd(),b=.032;let x,d
   if(e<.42){x=rnd()*(W+b);d=-.07*rnd()-.005}else if(e<.62){x=rnd()*(W+b);d=1+.06*rnd()}else{x=W+b*rnd();d=-.07+1.13*rnd()}
   at(i,side*x,d,-.082-.006*rnd(),side*.2,-.3,.9,150+60*rnd(),COPPER)
  }else if(part<.90){ // the spine, a bright seam down the gutter
   const d=rnd();at(i,(rnd()-.5)*.012,d,rise(0)-.004,0,0,1,60+g,COPPER)
  }else if(part<.975){ // three leaves in the middle of turning
   const k=rnd()*3|0,u=rnd(),d=rnd(),a=[1.95,1.42,1.02][k],r=u*W*[.72,.80,.88][k],bend=.55*u*u,x=Math.cos(a-bend*(a>1.5?-1:1))*r,h=Math.sin(a-bend*(a>1.5?-1:1))*r+.012
   if(rnd()>.45+.55*u){i--;continue}
   at(i,x,d,h,Math.sin(a)*.6,0,.7,128+70*u+g,IVORY)
  }else{ // a ribbon lying over the right page and past its edge
   const t=rnd(),x=.05+.05*Math.sin(t*3.4);at(i,x+.009*(rnd()-.5)*2,.86-1.12*t,t<.77?rise(x/W)+.006:rise(.12)-.32*(t-.77),0,-.4,1,190+g,BRASS)
  }
 }
 return f
}

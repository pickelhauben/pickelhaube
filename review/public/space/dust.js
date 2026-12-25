import * as T from './three.js'
import {VS,FS} from './source.js'
import {outline,rankRim} from './edges.js'
const names=['portrait','pickelhaube-08','unity-star','unity-star-brand','crest-2','crest-1','crest-3']
export async function dust(host){
 const small=innerWidth<760,n=small?64000:140000,cache={}
 async function load(id){
 if(cache[id])return cache[id]
 const b=await (await fetch('/space/'+id+(small?'-s':'')+'.bin')).arrayBuffer()
 if(b.byteLength!==n*10)throw Error('Particle count')
 const pos=new Int16Array(n*3),normal=new Int8Array(n*2),data=new Uint8Array(n*2),d=new DataView(b)
 for(let i=0;i<n;i++){for(let j=0;j<3;j++)pos[i*3+j]=d.getInt16(i*10+j*2,true)
 for(let j=0;j<2;j++){normal[i*2+j]=d.getInt8(i*10+6+j);data[i*2+j]=d.getUint8(i*10+8+j)}}
 const D=new T.BufferAttribute(data,2);D.gpuType=T.IntType
 return cache[id]={P:new T.BufferAttribute(pos,3,true),N:new T.BufferAttribute(normal,2,true),D}
 }
 const g=new T.BufferGeometry(),u={}
 function bind(k,buf){for(const [name,a] of Object.entries(buf))g.setAttribute(k+name,a)}
 let current=await load(names[0]),start=-10,time=0,idx=0,t0,force=0,aim=new T.Vector2()
 bind('a',current);bind('b',current);g.setDrawRange(0,n)
 const vs=VS.replace('#version 300 es','').replace('void main(){','uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix; void main(){').replace('gl_Position = vec4(v.x*d*2.*uView.x, -v.y*d*2.*uView.y, 0., 1.);','vec4 eye = modelViewMatrix*vec4(v.x,-v.y,v.z,1.); eye.xyz -= rush*modelViewMatrix[3].xyz*(.96+.30*r2); gl_Position = projectionMatrix*eye;').replace('abs(gl_Position.xy)','abs(vec2(v.x*d*uView.x,v.y*d*uView.y))')
 for(const k of ['uShed','uTurn','uHeld','uFly','uT','uGather','uMix','uPx','uYaw','uPitch','uForce','uSize','uGain','uAir','uAim','uView','uStorm'])u[k]={value:0}
 const mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:vs,fragmentShader:FS.replace('#version 300 es',''),uniforms:u,transparent:true,premultipliedAlpha:true,depthWrite:false,depthTest:true})
 const points=new T.Points(g,mat);points.renderOrder=-8;points.frustumCulled=false
 const depthMat=mat.clone();depthMat.uniforms=u;depthMat.colorWrite=false;depthMat.depthWrite=true
 const depth=new T.Points(g,depthMat);depth.renderOrder=-7;depth.frustumCulled=false
 const panel=host.shadowRoot.querySelector('.portrait')
 panel.replaceChildren();let button=document.createElement('button');button.className='cycle';button.setAttribute("aria-label","Portrait. Show Concept 08");panel.append(button)
 const labels=['Portrait','Concept 08','Unity Star','Brand Star','Crest 2','Crest 1','Crest 3']
 // Two orderings of the rim: one is on screen while the other is rewritten, and
 // the grains trade places between them a few at a time.
 const ranks=[0,1].map(k=>{const a=new T.BufferAttribute(new Float32Array(n),1);g.setAttribute('rank'+k,a);return a})
 const edge=new T.BufferAttribute(new Float32Array(n),1);g.setAttribute('edge',edge)
 const duration=2.32
 // Share of grains off the form: PEAK as a chosen form regroups, REST later.
 // The shader eases each grain over .02 either side of its rank, so a peak of
 // .31 keeps every moving grain inside 33%.
 const PEAK=.31,REST=.08,SETTLE=3,CYCLE=9
 // How far loose dust may travel before it thins out: to the sides of a phone, further on a wide screen.
 const view=new T.Vector2(small?.92:.62,.72)
 let storm=0
 let serial=0,active=-1,epoch=0,held=1,fresh=true,formed=2.6,burst=0,cycle=0,side=0,share=REST,turn=0,still=false,waiting=null
 const rims=new WeakMap(),rim=buf=>rims.get(buf)??rims.set(buf,outline(buf.P)).get(buf)
 function order(k){rankRim(rim(current),serial*131+cycle,ranks[k].array);ranks[k].needsUpdate=true}
 // Swap in the new form's rim. Called only while every grain is in the cloud.
 function renew(){
   cycle=side=turn=0;fresh=false;order(0)
   edge.array.set(rim(current).turn);edge.needsUpdate=true
 }
 function morph(next){
   const t=Math.min(1,(time-start)/duration)
   // Mid-crossing the grains are changing colour in the cloud: let that finish first.
   if(t>.43&&t<.54&&!still){waiting=next;rim(next);return}
   const cloud=waiting&&t<.6;waiting=null
   // Past the crossing, set off again from exactly where each grain is now.
   if(t>=.54||still){bind('a',current);start=cloud?time-.43*duration:time;held=cloud?1:t}
   if(t>=1)storm=(storm+1)%64
   current=next;bind('b',next);rim(next);serial++;fresh=true
   if(still){start=time-duration;held=1;formed=time;burst=0}
 }
 async function show(i){
 const rev=++epoch
 // A form that cannot be loaded is passed over; the portrait always can.
 const next=await load(names[i]).catch(e=>console.warn(names[i],e));if(epoch!==rev)return;if(!next)return show((i+1)%names.length);morph(next);idx=i;button.setAttribute('aria-label',labels[i]+'. Show '+labels[(i+1)%names.length]);host.redraw?.()
 }
 host.showIdentity=show;button.onclick=()=>show((idx+1)%names.length)

 panel.onpointermove=e=>{const b=panel.getBoundingClientRect();aim.set((e.clientX-b.left)/b.width-.5,((e.clientY-b.top)/b.height-.5)*1.25);force=1}
 panel.onpointerleave=()=>force=0
 return (scene,camera,renderer,p,seconds)=>{
 if(!points.parent)scene.add(points,depth)
 t0??=seconds;time=seconds-t0;still=p.paused
 const scale=1
 if(active!==p.selected){
   active=p.selected;epoch++
   const slot=p.slots[active]
   const target=slot?(cache[slot.id]??=sample(slot,n)):cache[names[idx]]
   morph(target)
   button.setAttribute('aria-label',slot?'Enter '+slot.link.dataset.name:labels[idx]+'. Show '+labels[(idx+1)%names.length])
 }
 points.position.copy(camera.position).add(new T.Vector3(0,.16,.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(camera.position.length()))
 depth.position.copy(points.position)
 const extent=scale*.85*(small? .545:.431)*2*Math.tan(camera.fov*Math.PI/360)*camera.position.length()*(small?camera.aspect:1)
 points.scale.setScalar(extent);depth.scale.copy(points.scale)
 // Entering early hurries the regroup along; keep that progress if it is called off.
 start=Math.min(start,time-(p.paused?1:Math.min(1,p.fly*1.45))*duration)
 if(waiting&&time-start>=.54*duration)morph(waiting)
 const mix=Math.min(1,(time-start)/duration)
 if(fresh&&mix>=.48){renew();if(serial&&!p.paused){formed=start+duration;burst=1}}
 if(!fresh){
   const age=Math.max(0,time-formed),lap=Math.max(0,age-6)/CYCLE,next=lap?Math.floor(lap)+1:0
   share=REST+burst*(PEAK-REST)*Math.exp(-age*age/(age+1.5)/SETTLE)
   if(next!==cycle){cycle=next;side=1-side;order(side)}
   const s=lap%1
   turn=cycle?(side?s:1-s):0
 }
 const v={uShed:share,uTurn:turn,uHeld:held,uFly:p.fly,uT:time,uGather:p.paused?1:Math.min(1,time/2.6),uMix:mix,uPx:renderer.domElement.height*extent/(2*Math.tan(camera.fov*Math.PI/360)*camera.position.length()),uYaw:.15*Math.sin(time*.62)+p.x*.11+p.drift*.1,uPitch:-p.y*.04,uForce:force,uSize:(1+1.9*p.fly*p.fly)*.0021*Math.sqrt(140000/n)**.8,uGain:.88*(1-.80*p.fly*p.fly),uAir:1,uAim:aim,uView:view,uStorm:storm}
 for(const k in v)u[k].value=v[k]
 host.dustStats={state:p.slots[active]?.id||names[idx],n,cycle,share,detached:Math.round(share*n),mix:v.uMix,gather:v.uGather}
 }
}

 // Reuse the already decoded meshes. Sample triangles in proportion to surface area.
 function sample(slot,n){
   const obj=slot.item.centre||slot.item.object, tris=[], span=slot.item.centreSpan||slot.span
   let area=0,seed=87191
   const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   const pos=new Float32Array(3*n),norm=new Float32Array(2*n),data=new Uint8Array(2*n)
   if(obj.material?.map){
     const c=document.createElement('canvas');c.width=c.height=256
     const ctx=c.getContext('2d');ctx.drawImage(obj.material.map.image,0,0,256,256)
     const pixels=ctx.getImageData(0,0,256,256).data,mask=[]
     for(let j=0;j<65536;j++)if(pixels[4*j+3]>120)mask.push(j)
     for(let i=0;i<n;i++){
       const j=mask[Math.floor(rnd()*mask.length)]
       pos.set([((j%256+rnd())/256-.5)*.87,((Math.floor(j/256)+rnd())/256-.5)*.87,.012*rnd()],i*3)
       data.set([144+pixels[4*j+1]*.42,105],2*i)
     }
   }else{
     obj.updateWorldMatrix(true,true)
     const inv=(slot.item.centre?new T.Matrix4():slot.root.matrixWorld.clone()).invert()
     obj.traverse(o=>{
       if(!o.isMesh)return
       const m=inv.clone().multiply(o.matrixWorld)
       const g=o.geometry,v=g.attributes.position
       const verts=Array.from({length:v.count},(_,i)=>new T.Vector3().fromBufferAttribute(v,i).applyMatrix4(m))
       const vert=i=>verts[g.index?g.index.getX(i):i]
       for(let i=0;i<(g.index?.count??v.count);i+=3){
         const a=vert(i),b=vert(i+1),c=vert(i+2)
         const normal=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a))
         const weight=normal.length()
         if(!weight)continue
         area+=weight
         normal.normalize()
         if(normal.z<0)normal.negate()
         tris.push({a,b,c,area,normal})
       }
     })
     const tilt=new T.Euler(slot.id==='philosophy'?.38:.08,-.18,0)
     const xyz=new T.Vector3(),normal=new T.Vector3()
     for(let i=0;i<n;i++){
       const t=rnd()*area
       let lo=0,hi=tris.length-1
       while(lo<hi){const mid=(lo+hi)>>1;if(tris[mid].area<t)lo=mid+1;else hi=mid}
       const tr=tris[lo],u=Math.sqrt(rnd()),v=rnd()
       xyz.copy(tr.a).multiplyScalar(1-u).addScaledVector(tr.b,u*(1-v)).addScaledVector(tr.c,u*v).applyEuler(tilt).multiplyScalar(.81/span)
       pos.set([xyz.x,-xyz.y,xyz.z],3*i)
       normal.copy(tr.normal).applyEuler(tilt)
       const l=Math.abs(normal.x)+Math.abs(normal.y)+Math.abs(normal.z)
       norm.set([normal.x/l,-normal.y/l],2*i)
       data.set([45+Math.min(197,125*normal.z+60*normal.y+45*seed/4294967296+34),slot.id==='art'?161:98],2*i)
     }
   }
   const D=new T.BufferAttribute(data,2);D.gpuType=T.IntType
   return {P:new T.BufferAttribute(pos,3),N:new T.BufferAttribute(norm,2),D}
 }

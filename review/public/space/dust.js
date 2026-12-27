import * as T from './three.js'
import {VS,FS} from './source.js'
import {prepare} from './forms.js'
import {rankRim} from './edges.js'
import {wake} from './wake.js'
import {group} from './bodies.js'
// Seen from their own side: Three names on an edge, so that two of its sides can be read, and Person's boat a little from ahead.
const VIEW={names:{lean:.16,turn:.62},journey:{lean:.16,turn:-.30}}
const names=['portrait','heritage-seal','unity-star','unity-star-brand','crest-2','crest-1','crest-3']
// Forms are prepared beside the page, so choosing one never holds up a frame. Without workers it happens here.
const jobs=new Map();let desk,serial=0
try{
 desk=new Worker('/space/forms-worker.js',{type:'module'})
 desk.onmessage=({data:{id,form,error}})=>{const j=jobs.get(id);jobs.delete(id);error?j?.no(Error(error)):j?.yes(form)}
 desk.onerror=()=>{desk=null;for(const j of jobs.values())prepare(j.job).then(j.yes,j.no);jobs.clear()}
}catch{}
const make=job=>desk?new Promise((yes,no)=>{jobs.set(++serial,{job,yes,no});desk.postMessage({id:serial,job})}):prepare(job)
export async function dust(host){
 const small=innerWidth<760,n=small?64000:140000,cache={},wait={}
 const keep=(id,job)=>wait[id]??=make(job).then(f=>{
 const D=new T.BufferAttribute(f.data,2);D.gpuType=T.IntType
 return cache[id]={P:new T.BufferAttribute(f.pos,3,true),N:new T.BufferAttribute(f.norm,2,true),D,rim:f.rim}
 }).catch(e=>{delete wait[id];throw e})
 const load=id=>keep(id,{url:location.origin+'/space/'+id+(small?'-s':'')+'.bin',n})
 const g=new T.BufferGeometry(),u={},trail=wake(T)
 function bind(k,buf){for(const name of ['P','N','D'])g.setAttribute(k+name,buf[name])}
 let current=await load(names[0]),start=-10,time=0,idx=0,t0,seen=0
 bind('a',current);bind('b',current);g.setDrawRange(0,n)
 const vs=VS.replace('#version 300 es','').replace('void main(){','uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix; uniform float uVeil, uDeep, uDrawn; void main(){').replace('gl_Position = vec4(v.x*d*2.*uView.x, -v.y*d*2.*uView.y, 0., 1.);','vec4 eye = modelViewMatrix*vec4(v.x,-v.y,v.z,1.); eye.xyz -= rush*modelViewMatrix[3].xyz*(.96+.30*r2); if(uVeil>.5){eye.xyz*=1.+uDeep/length(eye.xyz);} gl_Position = projectionMatrix*eye; if(uVeil>.5&&(loose>.02||w>.02||shed>.3||id>uDrawn))gl_Position=vec4(2.,2.,2.,1.);').replace('abs(gl_Position.xy)','abs(vec2(v.x*d*uView.x,v.y*d*uView.y))')
 for(const k of ['uShed','uTurn','uHeld','uFly','uT','uGather','uMix','uPx','uYaw','uPitch','uSize','uGain','uView','uStorm','uDeep','uDrawn'])u[k]={value:0}
 u.uWake={value:trail.texture};u.uVeil={value:0}
 const mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:vs,fragmentShader:FS.replace('#version 300 es',''),uniforms:u,transparent:true,premultipliedAlpha:true,depthWrite:false,depthTest:true})
 const points=new T.Points(g,mat);points.renderOrder=-8;points.frustumCulled=false
 // Drawn first of all, and just behind the form: what travels behind the Atlas is hidden by it, and its own grains are not.
 const depthMat=mat.clone();depthMat.uniforms={...u,uVeil:{value:1}};depthMat.colorWrite=false;depthMat.depthWrite=true;depthMat.transparent=false
 const depth=new T.Points(g,depthMat);depth.renderOrder=-9.5;depth.frustumCulled=false
 const panel=host.shadowRoot.querySelector('.portrait')
 panel.replaceChildren();let button=document.createElement('button');button.className='cycle';panel.append(button)
 const labels=['Portrait','Heritage','Unity Star','Brand Star','Crest 2','Crest 1','Crest 3']
 const name=(text)=>{button.setAttribute('aria-label',text)}
 // What comes next is left as a surprise. A screen reader hears each form once it has arrived.
 const NEXT='Explore another form',said=document.createElement('span');said.className='quiet';said.setAttribute('aria-live','polite');panel.after(said)
 let told=0,called=''
 name(NEXT)
 // Two orderings of the rim: one is on screen while the other is rewritten, and
 // the grains trade places between them a few at a time.
 const ranks=[0,1].map(k=>{const a=new T.BufferAttribute(new Float32Array(n),1);g.setAttribute('rank'+k,a);return a})
 const edge=new T.BufferAttribute(new Float32Array(n),1);g.setAttribute('edge',edge)
 const duration=2.32
 // Share of grains off the form: PEAK as a chosen form regroups, REST later.
 // The shader eases each grain over .02 either side of its rank, so a peak of
 // .31 keeps every moving grain inside 33%.
 const PEAK=.31,REST=.08,SETTLE=3,CYCLE=9
 // How much of the picture the centre takes. The rest of the scene is arranged around it: a wide screen has the
 // most room, an upright phone some, above the orbits; an upright tablet and a phone on its side have none to spare.
 // The touch area in index.html (--grow) follows the same steps.
 const tall=innerWidth/innerHeight<.8,GROW=1.22*(small?tall?1.15:1:tall?1:1.2),HEIGHT=small?tall?.19:.15:.13
 // How far loose dust may travel before it thins out: to the sides of a phone, further on a wide screen.
 const view=new T.Vector2(small?.92:.62,.72).multiplyScalar(GROW)
 let storm=0
 let turns=0,active=-1,epoch=0,held=1,fresh=true,formed=2.6,burst=0,cycle=0,side=0,share=REST,turn=0,still=false,waiting=null
 function order(k){rankRim(current.rim,turns*131+cycle,ranks[k].array);ranks[k].needsUpdate=true}
 // Swap in the new form's rim. Called only while every grain is in the cloud.
 function renew(){
   cycle=side=turn=0;fresh=false;order(0)
   edge.array.set(current.rim.turn);edge.needsUpdate=true
 }
 function morph(next){
   const t=Math.min(1,(time-start)/duration)
   // Mid-crossing the grains are changing colour in the cloud: let that finish first.
   if(t>.43&&t<.54&&!still){waiting=next;return}
   const cloud=waiting&&t<.6;waiting=null
   // Past the crossing, set off again from exactly where each grain is now.
   if(t>=.54||still){bind('a',current);start=cloud?time-.43*duration:time;held=cloud?1:t}
   if(t>=1)storm=(storm+1)%64
   current=next;bind('b',next);turns++;fresh=true
   if(still){start=time-duration;held=1;formed=time;burst=0}
 }
 async function show(i){
 const rev=++epoch
 // A form that cannot be loaded is passed over; the portrait always can.
 const next=await load(names[i]).catch(e=>console.warn(names[i],e));if(epoch!==rev)return;if(!next)return show((i+1)%names.length);morph(next);idx=i;host.redraw?.()
 }
 host.showIdentity=show;button.onclick=()=>show((idx+1)%names.length)
 // The centre answers a hand before it is pressed: its grains brighten, flare a little on the press, and
 // the next form is fetched meanwhile so the change starts at once.
 let near=false,warm=0,flare=0
 const greet=()=>{near=true;if(active<0)load(names[(idx+1)%names.length]).catch(()=>{})}
 button.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')greet()})
 button.addEventListener('pointerleave',()=>{near=false})
 button.addEventListener('pointerdown',e=>{greet();flare=1;if(e.pointerType==='touch')near=false})
 button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))greet()})
 button.addEventListener('blur',()=>{near=false})
 button.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){greet();flare=1}})
 // The centre form of a perspective: the open book for Philosophy, otherwise grains over its own sculpture.
 function grains(obj,inv,rest){
 const parts=[]
 obj.traverse(o=>{if(!o.isMesh)return
 const p=o.geometry.attributes.position,index=o.geometry.index?.array??Uint32Array.from({length:p.count},(_,i)=>i)
 parts.push({position:p.normalized?Float32Array.from(p.array,v=>v/32767):p.array,index,matrix:inv.clone().multiply(o.matrixWorld).elements,kinds:o.geometry.userData.kinds??o.material.userData.kind})})
 return {parts,...rest}
 }
 // One body of a group, on its own.
 function body(b,made){if(b.book)return {book:true};made.inner.updateWorldMatrix(true,true);return grains(made.inner,made.inner.matrixWorld.clone().invert(),{span:made.size,carved:true,lean:b.view[0],turn:b.view[1]})}
 function form({id,of,k,parent,item,root,span}){
 if(of)return keep(id,{...body(group(of).bodies[k],parent.item.bodies[k]),n})
 const obj=item.centre||item.object;obj.updateWorldMatrix(true,true);root.updateWorldMatrix(true,false)
 const inv=(item.centre?new T.Matrix4():root.matrixWorld.clone()).invert()
 return keep(id,{...grains(obj,inv),n,span:item.centreSpan||span,carved:id==='poetry'||id in VIEW,lean:.08,turn:-.18,...VIEW[id],kind:id==='art'?161:98,favour:id==='practice'?[-.33,3.2]:null})
 }
 // Once the scene stands still for a moment, get the other forms ready one by one.
 async function ahead(slots){for(const s of slots)if(!wait[s.id]){await new Promise(r=>(window.requestIdleCallback||setTimeout)(r,{timeout:2500}));await form(s).catch(e=>console.warn(s.id,e))}}

 // Where the form is on the page, so a pointer can be placed in it.
 const place={x:0,y:0,unit:1},at=new T.Vector3(),canvas=host.shadowRoot.querySelector('.space')
 const stir=(x,y,now)=>{if(still||!place.on)return;const b=canvas.getBoundingClientRect();trail.move((x-b.left-place.x)/place.unit,(y-b.top-place.y)/place.unit,now)}
 host.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')stir(e.clientX,e.clientY,e.timeStamp)},{passive:true})
 // Touch events go on while the page scrolls, and passive ones never hold the scroll up.
 host.addEventListener('touchmove',e=>{const t=e.touches[0];stir(t.clientX,t.clientY,e.timeStamp)},{passive:true})
 for(const e of ['pointerleave','touchstart','touchend','touchcancel'])host.addEventListener(e,()=>trail.lift(),{passive:true})
 return (scene,camera,renderer,p,seconds,quality)=>{
 if(!points.parent){scene.add(points,depth);setTimeout(()=>ahead(p.slots.filter(s=>s.of?group(s.of)&&!s.k:!group(s.id))),1200)}
 t0??=seconds;const dt=seconds-t0-time;time=seconds-t0;still=p.paused
 const chosen=p.slots[p.selected]?.link.dataset.name||'';if(called!==chosen){called=chosen;name(chosen?'Enter '+chosen:NEXT)}
 if(active!==p.shown){
   active=p.shown;const rev=++epoch,pick=p.slots[active],slot=pick?.of&&!group(pick.of)?pick.parent:pick
   if(!slot)morph(cache[names[idx]])
   else if(cache[slot.id])morph(cache[slot.id])
   else form(slot).then(f=>{if(epoch===rev){morph(f);host.redraw?.()}},e=>console.warn(slot.id,e))
   if(slot?.of)ahead(p.slots.filter(s=>s.of===slot.of))
 }
 const reach=camera.position.length(),lens=Math.tan(camera.fov*Math.PI/360)
 points.position.copy(camera.position).add(at.set(0,HEIGHT,.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(reach))
 const extent=GROW*.85*(small?.545:.431)*2*lens*reach*(small?camera.aspect:1)
 points.scale.setScalar(extent);depth.position.copy(points.position);depth.scale.copy(points.scale)
 at.copy(points.position).project(camera);place.x=(1+at.x)/2*p.width;place.y=(1-at.y)/2*p.height;place.unit=p.height*extent/(2*lens*reach);place.on=true;place.id=p.slots[active]?.id;host.centre=place
 // Entering early hurries the regroup along; keep that progress if it is called off.
 start=Math.min(start,time-(p.paused?1:Math.min(1,p.fly*1.45))*duration)
 if(waiting&&time-start>=.54*duration)morph(waiting)
 const mix=time-start>=duration-1e-6?1:(time-start)/duration
 if(mix===1&&told!==idx&&!p.slots[active]){told=idx;said.textContent=labels[idx]}
 if(fresh&&mix>=.48){renew();if(turns&&!p.paused){formed=start+duration;burst=1}}
 if(!fresh){
   const age=Math.max(0,time-formed),lap=Math.max(0,age-6)/CYCLE,next=lap?Math.floor(lap)+1:0
   share=REST+burst*(PEAK-REST)*Math.exp(-age*age/(age+1.5)/SETTLE)
   if(next!==cycle){cycle=next;side=1-side;order(side)}
   const s=lap%1
   turn=cycle?(side?s:1-s):0
 }
 // A slower phone draws fewer, slightly larger grains; any first part of them is the whole form.
 const drawn=Math.round(n*quality.share)
 g.setDrawRange(0,drawn)
 warm+=((near?1:0)-warm)*Math.min(1,dt*7);flare*=Math.exp(-dt*4)
 const v={uShed:share,uTurn:turn,uHeld:held,uFly:p.fly,uT:time,uGather:p.paused?1:Math.min(1,time/2.6),uMix:mix,uPx:renderer.domElement.height*extent/(2*lens*reach),uYaw:.15*Math.sin(time*.62)+p.x*.11+p.drift*.1,uPitch:-p.y*.04,uSize:(1+1.9*p.fly*p.fly)*.0021*Math.sqrt(140000/drawn)**.8,uGain:.88*(1-.80*p.fly*p.fly)*(1+.2*warm+.35*flare),uView:view,uStorm:storm,uDeep:extent*.42,uDrawn:drawn*.6}
 for(const k in v)u[k].value=v[k]
 seen=trail.step(Math.min(.05,Math.max(0,dt)))
 host.dustStats={warm,flare,state:p.slots[active]?.id||names[idx],n,drawn,cycle,share,detached:Math.round(share*n),mix:v.uMix,gather:v.uGather,wake:seen,ready:Object.keys(cache)}
 return mix<1||v.uGather<1
 }
}

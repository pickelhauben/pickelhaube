/* The sculpture on the page. It turns with the reading, by hand, or by keyboard. The page is complete without this file. */
import * as T from 'three'
import {GLTFLoader} from './lib/GLTFLoader.js'
const $=(s,o=document)=>[...o.querySelectorAll(s)],stage=document.getElementById('stage'),hits=document.getElementById('hits'),canvas=document.getElementById('view'),root=document.documentElement
const sections=$('main section'),nav=$('.bar nav a'),rad=Math.PI/180,TURN=360

/* ---- which name is being read (works with or without the sculpture) */
const chapters=$('.chapter')
function reading(){const y=innerHeight*.5,c=chapters.find(s=>{const b=s.getBoundingClientRect();return b.top<=y&&b.bottom>y});for(const a of nav)a.hash==='#'+c?.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')}
addEventListener('scroll',reading,{passive:true});reading()

const calm=matchMedia('(prefers-reduced-motion:reduce)')
const lab=new URLSearchParams(location.search)          // ?still shows the version without 3D
if(!calm.matches&&!lab.has('still')&&!matchMedia('(forced-colors:active)').matches)start().catch(e=>{console.info('Stills stay in place:',e.message);root.classList.remove('live')})
calm.addEventListener('change',()=>location.reload())

async function start(){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'});if(!gl)throw Error('no WebGL')
 const r=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.02
 const here=f=>new URL(f,import.meta.url).href   // the page is served as /names, without a closing slash
 const order=n=>new T.TextureLoader().loadAsync(here('img/'+n)).then(t=>{t.flipY=false;t.colorSpace=T.NoColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return t})
 const [bytes,inkOrder,signOrder]=await Promise.all([fetch(here('names.glb')).then(x=>{if(!x.ok)throw Error('model '+x.status);return x.arrayBuffer()}),order('order-ink.png'),order('order-sign.png')])
 const model=(await new GLTFLoader().parseAsync(bytes,'')).scene
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(20,1,.5,40),turn=new T.Group();scene.add(turn);turn.add(model)
 const part=n=>model.getObjectByName(n)
 // A screen shows less of the room than the renderer does: brass a step lighter, the handwriting a step softer, steel a step up.
 model.traverse(o=>{const m=o.material;if(!m||m.userData.set)return;m.userData.set=1;if(m.name==='brass')m.color.setRGB(.80,.585,.30);if(m.name==='steel'){m.metalness=.55;m.color.setScalar(1.5)}})

 /* light: held to the viewer, so every name gets the same light when it comes round */
 const room=new T.Scene(),panel=(x,y,z,w,h,c,p)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(p),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m)}
 room.background=new T.Color(0x0c0a07)
 panel(-5,3.4,5,4.6,5.4,0xfff0da,7);panel(6,1.4,3.4,1.8,6,0xf4f1ea,6);panel(0,7,1,7,2,0xfff6e8,3);panel(2,-5,4,8,2,0xc8a064,.9);panel(-7,0,-1,1,6,0xffdcae,3);panel(1.4,1.6,8,4.4,1.5,0xfff6e8,2.6)
 const pm=new T.PMREMGenerator(r);scene.environment=pm.fromScene(room,.02).texture;scene.environmentIntensity=.8;pm.dispose()
 const lamp=new T.Group();scene.add(lamp)
 const key=new T.DirectionalLight(0xffecd2,2.1);key.position.set(-2.6,3.2,3.4);lamp.add(key,key.target)
 const side=new T.DirectionalLight(0xf6f0e4,1.5);side.position.set(3.4,.6,1.6);lamp.add(side,side.target)
 {const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),q=g.createRadialGradient(128,128,20,128,128,128);q.addColorStop(0,'rgba(5,3,1,.85)');q.addColorStop(.45,'rgba(5,3,1,.5)');q.addColorStop(1,'rgba(5,3,1,0)');g.fillStyle=q;g.fillRect(0,0,256,256)
  const f=new T.Mesh(new T.PlaneGeometry(3,3),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));f.rotation.x=-Math.PI/2;f.position.y=-.784;scene.add(f)}
 model.traverse(o=>{if(o.material?.map)o.material.map.anisotropy=8})

 /* ---- the three gestures: ink runs into the cut, the signature is written, the seal comes forward. Each once, when its side first comes into view. */
 const H=1.4,done=[{value:0},{value:0},{value:0}],SPAN=[3.8,3.2,1.8],begun=[0,0,0]
 const paint=(o,map,t,cut)=>{const m=o.material=o.material.clone();if(cut)m.roughness=.44;m.customProgramCacheKey=()=>'write'+cut;m.onBeforeCompile=s=>{s.uniforms.uOrder={value:map};s.uniforms.uT=t
  s.vertexShader='varying vec2 vWhen;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWhen=uv;')
  s.fragmentShader='varying vec2 vWhen;uniform sampler2D uOrder;uniform float uT;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat w=texture2D(uOrder,vWhen).r,t=uT*1.04;'+(cut?'if(w>t)discard;':'float on=smoothstep(w-.004,w+.012,t);diffuseColor.rgb=mix(vec3(.30,.225,.135),diffuseColor.rgb,on);'))}}
 {const m=part('zhang_cut');m.material=m.material.clone();m.material.map=null;m.material.color.setRGB(.035,.024,.015)}   // the ink stains the sides of the cut, so the name also reads from the edge
 paint(part('zhang_ink'),inkOrder,done[0],false);paint(part('zhang_cut'),inkOrder,done[0],false);for(const n of ['lawrence_sign','lawrence_sign_side'])paint(part(n),signOrder,done[1],true)
 const seal=['pickelhaube_band','pickelhaube_band_side','pickelhaube_helmet','pickelhaube_helmet_side'].map(part),out=new T.Vector3(Math.sin(240*rad),0,Math.cos(240*rad)),rest=seal.map(o=>o.position.clone())
 const up=out.clone().applyQuaternion(model.quaternion);
 const gesture=k=>{begun[k]=performance.now();done[k].value=0;wake()}

 /* ---- the walls, for the links: the same shape the sculpture is built from (src/triptych.py) */
 const APO=1/(2*Math.sqrt(3)),SAG=.092,RISE=.135,LIFT=-(H-.045)/2,spread=v=>.8+.2*(1-Math.min(1,Math.max(0,1-v/H))**2.2),rim=u=>H+RISE*Math.abs(u/.5)**2.3
 function wall(k,u,v){const s=spread(v),y=s*APO-SAG*(1-(2*u/s)**2),a=k*120*rad;return new T.Vector3(u*Math.cos(a)+y*Math.sin(a),v+LIFT,y*Math.cos(a)-u*Math.sin(a))}
 const line=(a,b,n)=>Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
 const outline=[0,1,2].map(k=>[...line(-.5,.5,6).map(u=>wall(k,u*spread(0),0)),...line(0,H+RISE,6).slice(1).map(v=>wall(k,.5*spread(v),v)),...line(.5,-.5,10).slice(1).map(u=>wall(k,u,rim(u))),...line(H+RISE,0,6).slice(1,-1).map(v=>wall(k,-.5*spread(v),v))])
 const field=[0,1,2].map(k=>[new T.Vector3(0,H-.035+LIFT,0),...line(.5,-.5,10).map(u=>wall(k,u,rim(u)))])
 // The keyboard outline follows the wall itself; it is drawn as a line because the link is cut to the wall's shape.
 const ring=hits.appendChild(document.createElementNS('http://www.w3.org/2000/svg','svg')),ringLines=[0,1].map(()=>ring.appendChild(document.createElementNS(ring.namespaceURI,'polygon')));ring.setAttribute('aria-hidden','true')
 const links=$('a',hits),v3=new T.Vector3()
 let hot=-1;const rods=[0,1,2].map(k=>{const o=part('edge_'+k);o.material=o.material.clone();return o})
 function fit(w,h){
  const shape=p=>{const q=p.map(a=>{v3.copy(a).applyMatrix4(turn.matrixWorld).project(cam);return [(v3.x+1)*w/2,(1-v3.y)*h/2]});let s=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];s+=a[0]*b[1]-b[0]*a[1]}return [q,-s/2]}
  links.forEach((a,k)=>{const x=shape(outline[k]),y=shape(field[k].slice().reverse()),z=shape(field[k]),top=Math.max(y[1],z[1])*(tilt>42?1:0),best=top>x[1]?z:x,size=Math.max(top,x[1]),open=size>w*h*.004&&(size>700||w===100)
   a.style.visibility=open?'':'hidden';if(open)a.style.clipPath='polygon('+best[0].map(p=>p[0].toFixed(1)+'px '+p[1].toFixed(1)+'px').join()+')'})
  const on=links.findIndex(a=>a.matches(':focus-visible')&&a.style.visibility!=='hidden');ring.style.display=on<0?'none':'';if(on>=0)ringLines.forEach(o=>o.setAttribute('points',links[on].style.clipPath.replace(/polygon\(|\)|px/g,'')))
 }
 const heat=k=>{if(k===hot)return;hot=k;rods.forEach((o,i)=>{const on=k>=0&&(i===k||i===(k+2)%3);o.material.emissive.set(on?0xdcb16a:0);o.material.emissiveIntensity=on?.55:0});wake()}
 links.forEach((a,k)=>{a.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&heat(k));a.addEventListener('pointerleave',()=>heat(-1));a.addEventListener('focus',()=>a.matches(':focus-visible')&&heat(k));a.addEventListener('blur',()=>{heat(-1);ring.style.display='none'})})

 /* ---- where to stand. Every section names its place; between two sections the way is walked with the scroll. */
 let W=0,Hh=0,narrow=false,marks=[],az=-60,tilt=11,near=5.3,shift=0,drop=0,extra=0,speed=0,held=null,moved=0,asleep=true,last=0,from=scrollY
 const ease=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t
 function measure(){
  W=innerWidth;Hh=innerHeight;narrow=matchMedia('(max-width:819px),(max-aspect-ratio:1/1)').matches
  r.setPixelRatio(Math.min(devicePixelRatio||1,narrow?1.6:1.75));r.setSize(W,Hh,false);cam.aspect=W/Hh
  const wide=W/Hh,fits=1.34/(2*Math.tan(10*rad)*wide)
  marks=sections.map(s=>{const b=s.getBoundingClientRect(),top=b.top+scrollY,d=s.dataset,side=narrow?0:d.side==='right'?.205:d.side==='left'?-.205:0
   return {a:top,b:Math.max(top,narrow&&s.id!=='start'?top+Hh*.25:top+b.height-Hh),az:+d.az,el:+d.el,d:Math.max(+d.d*(narrow?1.06:wide<1.45?1.45/wide:1),narrow?Math.max(fits,6.9):Hh<600?+d.d*1.12:0),x:side,y:narrow?(s.id==='start'?-.115:.075):d.side==='centre'?.02:Hh<600?-.05:-.022}})
  if(narrow){const t=document.querySelector('#start .text').offsetHeight+10,room=Hh-t-18,m=marks[0];m.y=.5-(t+room/2)/Hh;m.d=Math.max(fits,1.82*Hh/(room*2*Math.tan(10*rad)))}   // the opening sculpture stands in what the title leaves free
  wake()
 }
 function place(y){let i=marks.findIndex(m=>y<=m.b);if(i<0)i=marks.length-1;const m=marks[i];if(y>=m.a||!i)return m;const p=marks[i-1],t=ease((y-p.b)/(m.a-p.b));return Object.fromEntries(['az','el','d','x','y'].map(k=>[k,mix(p[k],m[k],t)]))}
 function wake(){if(asleep){asleep=false;last=performance.now();requestAnimationFrame(frame)}}
 function frame(now){
  const dt=Math.min(.05,(now-last)/1000)||.016;last=now
  const y=scrollY,g=place(y),k=1-Math.exp(-dt*9);if(y!==from){if(!held)extra*=Math.exp(-Math.abs(y-from)/(Hh*.16));from=y}
  if(!held&&speed){extra+=speed*dt;speed*=Math.exp(-dt*3.2);if(Math.abs(speed)<2)speed=0}
  if(!held)extra=((extra+180)%TURN+TURN)%TURN-180
  const to=g.az+extra;if(Math.abs(to-az)>190&&!held&&Math.abs(extra)>150)az+=TURN*Math.sign(to-az)
  az+=(to-az)*(held?1:k);tilt+=(g.el-tilt)*k;near+=(g.d-near)*k;shift+=(g.x-shift)*k;drop+=(g.y-drop)*k
  turn.rotation.y=-az*rad;lamp.rotation.x=scene.environmentRotation.x=-Math.max(0,tilt-12)*rad*.82;cam.position.set(0,Math.sin(tilt*rad)*near,Math.cos(tilt*rad)*near);cam.up.set(0,1,0);cam.lookAt(0,0,0);cam.setViewOffset(W,Hh,-shift*W,drop*Hh,W,Hh)
  let busy=held||speed||Math.abs(to-az)>.02||Math.abs(g.el-tilt)>.02||Math.abs(g.x-shift)>.0005||Math.abs(g.y-drop)>.0005||Math.abs(g.d-near)>.001
  for(let i=0;i<3;i++){
   if(!begun[i]&&Math.cos((az-i*120)*rad)>.42&&now>ready){begun[i]=now}
   const t=begun[i]?Math.min(1,(now-begun[i])/1000/SPAN[i]):0;if(begun[i]&&t<1)busy=true;done[i].value=i===2?1-(1-t)**3:t*(1+.25*Math.sin(Math.PI*t)*(1-t))
  }
  seal.forEach((o,i)=>{const deep=o.name.includes('helmet')?.125:.06,flat=ease(Math.min(1,Math.max(0,(tilt-45)/35)));o.visible=done[2].value>.001;o.position.copy(rest[i]).addScaledVector(up,-deep*Math.max(1-done[2].value,flat))})
  turn.updateMatrixWorld();cam.updateMatrixWorld();r.render(scene,cam);fit(W,Hh)
  if(busy)requestAnimationFrame(frame);else asleep=true
 }
 let ready=performance.now()+350

 /* ---- by hand: drag, swipe sideways, or arrow keys. A short press opens the side under it. */
 hits.addEventListener('pointerdown',e=>{if(e.button)return;held={id:e.pointerId,x:e.clientX,t:e.timeStamp};moved=0;speed=0;wake()})
 addEventListener('pointermove',e=>{if(!held||e.pointerId!==held.id)return;const dx=e.clientX-held.x;moved+=Math.abs(dx);if(moved<6){held.x=e.clientX;return}
  hits.classList.add('held');const by=-dx*(narrow?.42:.24),dt=Math.max(8,e.timeStamp-held.t);extra+=by;speed=speed*.6+by/dt*1000*.4;held.x=e.clientX;held.t=e.timeStamp;wake()})
 const drop_=e=>{if(!held||e.pointerId!==held.id)return;if(e.timeStamp-held.t>90)speed=0;speed=Math.max(-240,Math.min(240,speed));held=null;hits.classList.remove('held');wake()}
 addEventListener('pointerup',drop_);addEventListener('pointercancel',drop_)
 hits.addEventListener('click',e=>{if(moved>=6){e.preventDefault();e.stopPropagation()}},true);hits.addEventListener('dragstart',e=>e.preventDefault())
 hits.addEventListener('keydown',e=>{const s={ArrowLeft:-1,ArrowRight:1}[e.key];if(!s)return;e.preventDefault();const target=(Math.round((marks.length?place(scrollY).az+extra:az)/60)+s)*60;extra=target-place(scrollY).az;wake()
  setTimeout(()=>{const best=links.filter(a=>a.style.visibility!=='hidden');if(!best.includes(document.activeElement))best[0]?.focus({focusVisible:true})},420)})
 // Going to a name always arrives in front of it.
 addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#"]');if(a){extra=0;speed=0;wake()}})
 for(const b of $('.again'))b.addEventListener('click',()=>gesture(+b.dataset.again))
 canvas.addEventListener('webglcontextlost',()=>root.classList.remove('live'))
 addEventListener('resize',measure);addEventListener('scroll',wake,{passive:true});new ResizeObserver(measure).observe(document.querySelector('main'))
 const keep=location.hash&&document.getElementById(location.hash.slice(1));root.classList.add('live');measure();if(keep)keep.scrollIntoView({behavior:'instant'})
 {const g=place(scrollY);az=g.az;tilt=g.el;near=g.d;shift=g.x;drop=g.y}
 window.triptych={state:()=>({az,tilt,near,shift,extra,asleep,tris:r.info.render.triangles,calls:r.info.render.calls,done:done.map(d=>d.value),open:links.map(a=>a.style.visibility!=='hidden')}),
  // src/stills.cjs makes the no-3D pictures with this, so both versions of the page show the same sculpture.
  still(a,el,d,w=860,h=1080){asleep=false;done.forEach(x=>x.value=1);const flat=el>60?1:0;seal.forEach((o,i)=>{o.visible=true;o.position.copy(rest[i]).addScaledVector(up,-(o.name.includes('helmet')?.125:.06)*flat)})
   az=a;tilt=el;r.setPixelRatio(1);r.setSize(w*2,h*2,false);turn.rotation.y=-a*rad;lamp.rotation.x=scene.environmentRotation.x=-Math.max(0,el-12)*rad*.82;cam.clearViewOffset();cam.aspect=w/h;cam.position.set(0,Math.sin(el*rad)*d,Math.cos(el*rad)*d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();turn.updateMatrixWorld();cam.updateMatrixWorld();r.render(scene,cam);const url=canvas.toDataURL('image/png');fit(100,100);
   return {url,faces:links.map(x=>x.style.visibility==='hidden'||!x.style.clipPath?null:x.style.clipPath.replace(/px/g,'%'))}}}
}

import {labels} from './labels.js'
import {GROUPS} from './bodies.js'
// The five sculptures and the small companions: Art's two, and Person's one. They travel in the plane of the great ring, lifted a little
// above it and round the centre, so they really pass in front of the Atlas and behind it.
// size: as for the sculptures. pair: it and its sculpture circle each other, and it turns all the way round, so each of its
// sides is seen.
const COMPANIONS=[{id:'photography',home:'art',full:.80},{id:'poetry',home:'art',full:.45},{id:'names',home:'journey',full:.73,pair:true}]
// Three levels: the Atlas, the five sculptures, their companions. Within a level every one weighs the same to the eye, so size is
// not set by width: WEIGHT is the width of a solid square that would cover as much of the picture, as a share of it, and full is how
// much of its own square a sculpture covers (the root of the share, measured from the front). A solid spiral is drawn narrower than an open boat.
const WEIGHT=.098,COMPANION=.45
// How far distance changes size: 1 as a lens would, 0 not at all. The orbit is deep, and a lens alone made the near ones four times the far ones.
const DEPTH=.4
export function prepare(T,scene,host,renderer,assets){
 // full: see WEIGHT. lag: how far each strays from its even place on the orbit.
 // seat: its place in the order round the orbit.
 const defs={
 worldview:{seat:4,full:.40,color:0x80342b,rough:.6,metal:.08,shape:[.89,1.18,.57],lag:-.04},
 socialScience:{seat:0,full:.50,color:0x8fa99c,rough:.64,metal:.13,shape:[1.4,.77,.74],lag:.05},
 art:{seat:1,full:.74,color:0x496560,rough:.35,metal:.48,shape:[1.15,.93,.88],lag:-.07},
 practice:{seat:2,full:.40,color:0xb5a886,rough:.88,metal:.03,shape:[1.26,.85,.85],lag:.03},
 journey:{seat:3,full:.50,pair:true,color:0x986b42,rough:.47,metal:.26,shape:[.91,1.24,.76],lag:.08}}
 const SMALLER=.88,SPEED=.082
 // The pair: how far apart (as for sizes), how fast round each other and how fast the companion turns, in radians a second.
 const PAIR={apart:.225,round:.24,turn:.48}
 const links=[...host.shadowRoot.querySelectorAll('.print')]
 const names=labels(host.shadowRoot)
 // hold: while a hand has the Atlas its own slow turn waits.
 let view,geom,phone,plane,path,sized='',hold=0,was=0
 // The names are measured again once their lettering has arrived.
 document.fonts?.ready.then(()=>{sized='';host.redraw?.()})
 const slots=Object.keys(defs).map((id,i)=>{const root=new T.Group();scene.add(root);return {root,id,link:links[i],place:{}}})
 const moons=COMPANIONS.map((c,j)=>({...c,small:WEIGHT*COMPANION/c.full,k:COMPANIONS.slice(0,j).filter(o=>o.home===c.home).length,root:new T.Group(),link:links[slots.length+j],place:{},item:null,span:1}))
 // The bodies of a group travel inside its own small copy, each with its own link over it.
 const bodies=Object.entries(GROUPS).flatMap(([of,set])=>set.bodies.map((b,k)=>({id:b.id,of,k}))).map((b,j)=>({...b,place:{},link:links[slots.length+moons.length+j],parent:slots.find(s=>s.id===b.of)}))
 const bounce=new T.DirectionalLight(0x649980,.68);bounce.position.set(-2,-5,2);scene.add(bounce)
 // The Atlas glows on whatever passes it.
 const glow=new T.PointLight(0xffd6a0,9,7,1.6);scene.add(glow)
 const own=id=>moons.filter(m=>m.home===id)
 const replace=(id,factory)=>{
 const s=slots.find(v=>v.id===id)
 if(!s)throw Error('Unknown slot')
 const {color,rough:roughness,metal:metalness,shape}=defs[id]
 const satellites=Object.fromEntries(own(id).map(m=>[m.id,m.root]))
 let a=factory?.({THREE:T,id,renderer,satellites})
 if(!a){
 const mat=new T.MeshStandardMaterial({color,roughness,metalness})
 const object=new T.Mesh(geom,mat);object.scale.set(...shape)
 a={object,destroy(){mat.dispose()}}
 }
 const box=new T.Box3().setFromObject(a.object),dims=box.getSize(new T.Vector3())
 const span=a.span||Math.max(dims.x,dims.y,dims.z)
 if(!Number.isFinite(span)||!span)throw Error('Missing object bounds')
 s.item?.destroy?.();s.root.clear();s.item=a
 // A group is chosen by its name; its sculptures by themselves.
 s.link.classList.toggle('many',!!a.bodies);for(const b of bodies)if(b.parent===s)b.link.hidden=!a.bodies
 const pivot=new T.Group();pivot.add(a.object);if(a.centre){const b=new T.Box3().setFromObject(a.centre);a.centre.position.sub(b.getCenter(new T.Vector3()));a.centreSpan=Math.max(...b.getSize(new T.Vector3()).toArray())}if(!a.span)pivot.position.sub(box.getCenter(new T.Vector3()));s.root.add(pivot);s.span=span
 for(const m of own(id)){scene.add(m.root);const o=m.root.children[0];if(o){m.item={object:o};m.span=Math.max(...new T.Box3().setFromObject(o).getSize(new T.Vector3()).toArray())}}
 a.object.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}})
 }
 host.attachPerspective=replace
 const fwd=new T.Vector3(),pt=new T.Vector3(),spot=new T.Vector3(),ray=new T.Raycaster()
 // Puts the link over its sculpture: moved by transform, resized only when it really changed, stacked by depth.
 function pin(s,size,camera,w,h,k,at=s.root.position){
 pt.copy(at);const away=pt.clone().sub(camera.position).dot(fwd);pt.project(camera)
 const x=(1+pt.x)/2*w,y=(1-pt.y)/2*h,px=size*h/(2*k*away),box=Math.round(Math.max(48,px)/3)*3,front=at.z>0,l=s.link,q=s.place
 l.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`
 if(q.box!==box){q.box=box;l.style.width=l.style.height=box+'px'}
 if(q.front!==front){q.front=front;l.classList.toggle('far',!front)}
 const z=front?6+Math.round(at.z*2)+(s.moon?1:0):1+(s.moon?1:0);if(q.z!==z){q.z=z;l.style.zIndex=z}
 s.at={x,y,px,box,z:at.z}
 }
 // A solid form hides what travels behind it. A body has gaps, so there a sculpture passing behind fades out instead.
 function veil(s,hide,now){
 const to=hide?0:1,from=s.shown??1;if(from===to)return
 s.shown=now||Math.abs(to-from)<.03?to:from+(to-from)*.09
 s.root.visible=s.shown>0
 s.root.traverse(o=>{if(!o.isMesh)return;const m=o.material,soft=s.shown<1;if(m.transparent!==soft){m.transparent=soft;m.needsUpdate=true}m.opacity=s.shown})
 }
 const solid=s=>s.of?s.parent.item.bodies?.[s.k].outer:s.item?.bodies?null:s.root
 return {slots:[...slots,...moons,...bodies],fit(v,env,lite){
 view=v;phone=lite
 if(!geom){geom=env.group.getObjectByName('occluder').geometry.clone();geom.center();geom.computeVertexNormals()
 for(const s of slots)replace(s.id,assets(s.id))}
 plane=env.plane;const f=v.distance/5.19
 // Each path keeps the ring's roll and leans a few degrees more toward the viewer, so near and far sculptures stay apart. Checked over whole turns: no two of the five ever meet.
 path=v.layout==='phone'?{a:1.8,b:3.4,z:0,lift:.8,tilt:plane.tilt+.08,r:.85,wide:.8}:{a:3.8,b:3.8*f,z:-1.66*f,lift:f,tilt:plane.tilt+.17,r:.64*f,wide:1.1}
 renderer.shadowMap.enabled=!lite
 const key=env.lights.children.find(o=>o.isDirectionalLight)
 key.castShadow=!lite;Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:22});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.012
 },draw(camera,p,time,w,h){
 camera.updateMatrixWorld();camera.getWorldDirection(fwd)
 const k=Math.tan(camera.fov*Math.PI/360),rise=(x,z)=>plane.height+path.lift+plane.roll*x-path.tilt*z,level=2*k*view.distance*SMALLER*(phone?.56:.98)
 glow.position.set(0,.3,.6)
 if(p.held)hold-=(time-was)*SPEED;was=time
 slots.forEach(s=>{
 const {root,id,item,span}=s,d=defs[id],i=d.seat,a=view.anchors[id],u=time*.077+i*2.3
 const theta=s.theta=i*Math.PI*.4+.62+time*SPEED+hold+p.spin+d.lag+.05*Math.sin(time*.11+i*2.1)
 let x=path.a*Math.cos(theta);const z=path.z+path.b*Math.sin(theta),fit=d.pair&&phone?.92:1,even=((camera.position.z-z)/view.distance)**(1-DEPTH),size=level*WEIGHT/d.full*fit*even,mate=moons.find(m=>m.home===id&&m.pair)
 root.scale.setScalar(size/span)
 if(mate){
 // Two round one middle, on a small path that leans toward the viewer, so the one in front stands lower and hides nothing.
 // The sculpture is a boat: it looks where it sails, and rocks a little.
 const w=time*PAIR.round+1.1,r=level*fit*even*PAIR.apart/2,rx=r*(phone?.9:1.15),dx=Math.cos(w),dz=Math.sin(w),room=k*camera.aspect*(camera.position.z-z)-rx-size/2
 x=Math.max(-room,Math.min(room,x));const y=rise(x,z)
 root.position.set(x+rx*dx,y-.62*r*dz,z+r*dz)
 root.rotation.set(.13+.03*Math.sin(time*.9),Math.atan2(-.62*dx,-dz),.045*Math.sin(time*1.1))
 mate.root.position.set(x-rx*dx,y+.62*r*dz,z-r*dz);mate.root.rotation.set(.10,time*PAIR.turn,0)
 }else{
 root.position.set(x,rise(x,z),z)
 root.rotation.set(.1*Math.cos(u),(.45*a.rotationY+.29*Math.sin(u)),.08*Math.cos(u))
 }
 item.frame?.({...p,seconds:time})
 pin(s,size,camera,w,h,k)
 if(item.bodies)for(const b of bodies)if(b.parent===s){const {outer,size:own}=item.bodies[b.k];pin(b,own*outer.scale.x*root.scale.x,camera,w,h,k,outer.getWorldPosition(spot))}
 for(const m of own(id)){const j=m.k
 if(!m.pair){
 // Their own small orbit round their sculpture, leaning toward the viewer so both stay clear of it.
 const angle=time*.21+j*Math.PI+.4,r=path.r*even
 const mz=z+r*.55*Math.sin(angle+.9),side=.9*k*camera.aspect*(camera.position.z-mz)-.1
 m.root.position.set(Math.max(-side,Math.min(side,x+r*path.wide*Math.cos(angle))),root.position.y+r*Math.sin(angle)-.05*r*Math.cos(angle),mz)
 m.root.rotation.set(.12*Math.sin(u),.5*Math.sin(u*1.4+j*2),.1*Math.cos(u+j))
 }
 const small=level*m.small*fit*even;m.root.scale.setScalar(small/m.span)
 m.moon=true;pin(m,small,camera,w,h,k)
 }
 })
 const all=[...slots,...moons],c=host.centre,open=c?.on&&bodies.some(b=>b.id===c.id)
 // Behind the portrait a sculpture fades before it reaches the face, instead of showing through between the grains.
 for(const s of all){const own=.42*s.at.px,rx=open?.60*c.unit:.33*c?.unit+own,ry=open?.52*c.unit:.44*c?.unit+own;veil(s,c?.on&&s.at.z<0&&Math.hypot((s.at.x-c.x)/rx,(s.at.y-c.y)/ry)<1,p.paused)}
 // A chosen sculpture shows its own colours; the rest wear the three materials of the Atlas.
 const pick=p.selected>=0?[...slots,...moons,...bodies].find(s=>s.link===links[p.selected]):null,home=pick?.of?pick.parent:pick
 for(const s of all){const to=s===home?1:0,from=s.own??0;if(from===to)continue;s.own=p.paused||Math.abs(to-from)<.02?to:from+(to-from)*.1;s.root.traverse(o=>o.userData.own?.(s.own))}
 // What has faded out behind an open body can't be pressed either.
 for(const s of [...all,...bodies]){const off=(s.parent??s).shown===0;if(s.off!==off){s.off=off;s.link.style.pointerEvents=off?'none':''}}
 const room=w+'x'+h
 if(sized!==room){sized=room;names.measure([...all,...bodies])}
 // A body carries no name of its own, except while the keyboard is on it.
 const on=bodies.find(b=>b.link.matches(':focus-visible'));for(const b of bodies)if(b!==on)b.name.shown=b.name.since=0
 names.draw(on?[...all,on]:all,host.centre,p,w,h,performance.now())
 // What is drawn at a place on the page, nearest to the viewer first.
 host.drawnAt=(x,y)=>{
 const b=renderer.domElement.getBoundingClientRect();ray.setFromCamera({x:2*(x-b.left)/b.width-1,y:1-2*(y-b.top)/b.height},camera)
 return [...all,...bodies].filter(s=>solid(s)&&(s.parent??s).shown!==0).map(s=>[s.id,ray.intersectObject(solid(s),true)[0]?.distance]).filter(v=>v[1]).sort((a,b)=>a[1]-b[1]).map(v=>v[0])
 }
 // How many pixels the front of the orbit moves for one radian.
 host.grip=path.a*h/(2*k*(camera.position.z-path.z-path.b))
 // The next perspective on the right (1) or left (-1) of the front, once the Atlas has turned `more`, and how far it is from there.
 host.facing=(more,d)=>slots.map(s=>{const full=2*Math.PI,by=((d*(s.theta+more-Math.PI/2)*-1)%full+full)%full;return {id:s.id,by:d*(by<.2?by+full:by)}}).sort((a,b)=>Math.abs(a.by)-Math.abs(b.by))[0]
 host.turned=()=>p.spin
 host.names=()=>({zone:names.zone,list:all.map(s=>({id:s.id,shown:s.name.shown,...s.name.at}))})
 host.positions=()=>all.map(s=>[s.id,...s.root.position.toArray().map(x=>+x.toFixed(3)),s.at])
 }}
}

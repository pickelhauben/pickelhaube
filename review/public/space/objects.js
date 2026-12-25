// The five sculptures and Art's two small companions. They travel in the plane of the great ring, lifted a little
// above it and round the centre, so they really pass in front of the Atlas and behind it.
const COMPANIONS=['photography','poetry']
export function prepare(T,scene,host,renderer,assets){
 // size: width in the picture when level with the centre. lag: how far each strays from its even place on the orbit.
 const defs={
 socialScience:{size:.164,color:0x8fa99c,rough:.64,metal:.13,shape:[1.4,.77,.74],lag:.05},
 art:{size:.149,color:0x496560,rough:.35,metal:.48,shape:[1.15,.93,.88],lag:-.07},
 action:{size:.158,color:0xb5a886,rough:.88,metal:.03,shape:[1.26,.85,.85],lag:.03},
 journey:{size:.154,color:0x986b42,rough:.47,metal:.26,shape:[.91,1.24,.76],lag:.08},
 philosophy:{size:.143,color:0x80342b,rough:.6,metal:.08,shape:[.89,1.18,.57],lag:-.04}}
 const SMALLER=.88,SPEED=.082
 const links=[...host.shadowRoot.querySelectorAll('.print')]
 let view,geom,phone,plane,path,seen=''
 const slots=Object.keys(defs).map((id,i)=>{const root=new T.Group();scene.add(root);return {root,id,link:links[i],place:{}}})
 const moons=COMPANIONS.map((id,j)=>({root:new T.Group(),id,link:links[slots.length+j],place:{},item:null,span:1}))
 const bounce=new T.DirectionalLight(0x649980,.68);bounce.position.set(-2,-5,2);scene.add(bounce)
 // The Atlas glows on whatever passes it.
 const glow=new T.PointLight(0xffd6a0,9,7,1.6);scene.add(glow)
 const replace=(id,factory)=>{
 const s=slots.find(v=>v.id===id)
 if(!s)throw Error('Unknown slot')
 const {color,rough:roughness,metal:metalness,shape}=defs[id]
 const satellites=id==='art'?Object.fromEntries(moons.map(m=>[m.id,m.root])):null
 let a=factory?.({THREE:T,id,renderer,satellites})
 if(!a){
 const mat=new T.MeshStandardMaterial({color,roughness,metalness})
 const object=new T.Mesh(geom,mat);object.scale.set(...shape)
 a={object,destroy(){mat.dispose()}}
 }
 const box=new T.Box3().setFromObject(a.object),dims=box.getSize(new T.Vector3())
 const span=Math.max(dims.x,dims.y,dims.z)
 if(!Number.isFinite(span)||!span)throw Error('Missing object bounds')
 s.item?.destroy?.();s.root.clear();s.item=a
 const pivot=new T.Group();pivot.add(a.object);if(a.centre){const b=new T.Box3().setFromObject(a.centre);a.centre.position.sub(b.getCenter(new T.Vector3()));a.centreSpan=Math.max(...b.getSize(new T.Vector3()).toArray())}pivot.position.sub(box.getCenter(new T.Vector3()));s.root.add(pivot);s.span=span
 if(satellites)for(const m of moons){scene.add(m.root);const o=m.root.children[0];if(o){m.item={object:o};m.span=Math.max(...new T.Box3().setFromObject(o).getSize(new T.Vector3()).toArray())}}
 a.object.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}})
 }
 host.attachPerspective=replace
 const fwd=new T.Vector3(),pt=new T.Vector3()
 // Puts the link over its sculpture: moved by transform, resized only when it really changed, stacked by depth.
 function pin(s,size,camera,w,h,k){
 pt.copy(s.root.position);const away=pt.clone().sub(camera.position).dot(fwd);pt.project(camera)
 const x=(1+pt.x)/2*w,y=(1-pt.y)/2*h,px=size*h/(2*k*away),box=Math.round(Math.max(48,px)/3)*3,front=s.root.position.z>0,l=s.link,q=s.place
 l.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%)`
 if(q.box!==box){q.box=box;l.style.width=l.style.height=box+'px'}
 if(q.front!==front){q.front=front;l.classList.toggle('far',!front)}
 const z=front?6+Math.round((s.root.position.z)*2)+(s.moon?1:0):1+(s.moon?1:0);if(q.z!==z){q.z=z;l.style.zIndex=z}
 s.at={x,y,px,box,z:s.root.position.z}
 }
 return {slots:[...slots,...moons],fit(v,env,lite){
 view=v;phone=lite
 if(!geom){geom=env.group.getObjectByName('occluder').geometry.clone();geom.center();geom.computeVertexNormals()
 for(const s of slots)replace(s.id,assets(s.id))}
 plane=env.plane;const f=v.distance/5.19
 // Each path keeps the ring's roll and leans a few degrees more toward the viewer, so near and far sculptures stay apart. Checked over whole turns: no two of the five ever meet.
 path=v.layout==='phone'?{a:1.8,b:3.4,z:0,lift:.8,tilt:plane.tilt+.08,r:.85,wide:.8}:{a:3.8,b:3.8*f,z:-1.66*f,lift:f,tilt:plane.tilt+.14,r:.64*f,wide:1.1}
 renderer.shadowMap.enabled=!lite
 const key=env.lights.children.find(o=>o.isDirectionalLight)
 key.castShadow=!lite;Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:22});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.012
 },draw(camera,p,time,w,h){
 camera.updateMatrixWorld();camera.getWorldDirection(fwd)
 const k=Math.tan(camera.fov*Math.PI/360),rise=(x,z)=>plane.height+path.lift+plane.roll*x-path.tilt*z,level=2*k*view.distance*SMALLER*(phone?.56:.98)
 glow.position.set(0,.3,.6)
 slots.forEach((s,i)=>{
 const {root,id,item,span}=s,d=defs[id],a=view.anchors[id],u=time*.077+i*2.3+p.phase*.44
 const theta=i*Math.PI*.4+.62+time*SPEED+p.phase*.82+d.lag+.05*Math.sin(time*.11+i*2.1)
 const x=path.a*Math.cos(theta),z=path.z+path.b*Math.sin(theta)
 root.position.set(x,rise(x,z),z)
 root.rotation.set(.1*Math.cos(u),(.45*a.rotationY+.29*Math.sin(u)+.11*p.drift),.08*Math.cos(u))
 const size=level*d.size;root.scale.setScalar(size/span)
 item.frame?.({...p,seconds:time})
 pin(s,size,camera,w,h,k)
 if(id==='art')moons.forEach((m,j)=>{
 // Their own small orbit round Art, leaning toward the viewer so both stay clear of it.
 const angle=time*.21+j*Math.PI+.4,r=path.r
 const mz=z+r*.55*Math.sin(angle+.9),side=.9*k*camera.aspect*(camera.position.z-mz)-.1
 m.root.position.set(Math.max(-side,Math.min(side,x+r*path.wide*Math.cos(angle))),root.position.y+r*Math.sin(angle)-.05*r*Math.cos(angle),mz)
 m.root.rotation.set(.12*Math.sin(u),.5*Math.sin(u*1.4+j*2),.1*Math.cos(u+j))
 const small=level*(j?.074:.066);m.root.scale.setScalar(small/m.span)
 m.moon=true;pin(m,small,camera,w,h,k)
 })
 })
 // A name that would land on a nearer sculpture steps aside until it has passed.
 const all=[...slots,...moons],half=s=>s.link.dataset.name.length*3.7+8;for(const s of all){const {x,y,box,z}=s.at,ly=y+box/2+11,hidden=p.selected>=0&&ly>h-165&&Math.abs(x-w/2)<230||all.some(o=>o!==s&&o.at.z>z&&Math.hypot(Math.max(0,Math.abs(o.at.x-x)-half(s)*.6),o.at.y-ly)<o.at.px*.5);if(s.place.hidden!==hidden){s.place.hidden=hidden;s.link.classList.toggle('covered',hidden)}}
 // Names keep inside the picture, and a companion's name gives way to any other.
 for(const s of all){const {x,y,box}=s.at,r=half(s),inn=Math.round(Math.max(0,r-x+4)-Math.max(0,x+r+4-w));if(s.place.inn!==inn){s.place.inn=inn;s.link.style.setProperty('--in',inn+'px')}s.at.lx=x+inn;s.at.ly=y+box/2+11}
 for(const m of moons){const clash=!m.place.hidden&&all.some(o=>o!==m&&!(o.moon&&o.at.z<m.at.z)&&!o.place.hidden&&Math.abs(o.at.ly-m.at.ly)<15&&Math.abs(o.at.lx-m.at.lx)<half(o)+half(m)-8);if(m.place.clash!==clash){m.place.clash=clash;m.link.classList.toggle('clash',clash)}}
 host.positions=()=>[...slots,...moons].map(s=>[s.id,...s.root.position.toArray().map(x=>+x.toFixed(3)),s.at])
 }}
}

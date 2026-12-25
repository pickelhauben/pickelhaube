export function prepare(T,scene,host,renderer,assets){
 const defs=[
 ['socialScience',.164,-.48,0x8fa99c,.64,.13,1.4,.77,.74],
 ['art',.149,.63,0x496560,.35,.48,1.15,.93,.88],
 ['action',.136,-.96,0xb5a886,.88,.03,1.26,.85,.85],
 ['journey',.154,.24,0x986b42,.47,.26,.91,1.24,.76],
 ['philosophy',.143,.47,0x80342b,.6,.08,.89,1.18,.57]]
 const links=[...host.shadowRoot.querySelectorAll('.print')]
 let view,geom,phone
 const slots=defs.map(([id],i)=>{const root=new T.Group();scene.add(root);return {root,id,link:links[i]}})
 const bounce=new T.DirectionalLight(0x649980,.68);bounce.position.set(-2,-5,2);scene.add(bounce)
 const replace=(id,factory)=>{
 const s=slots.find(v=>v.id===id)
 if(!s)throw Error('Unknown slot')
 const [,scale,z,color,roughness,metalness,x,y,d]=defs[slots.indexOf(s)]
 const satellites=id==='art'?{photography:new T.Group(),poetry:new T.Group()}:null
 let a=factory?.({THREE:T,id,renderer,satellites})
 if(!a){
 const mat=new T.MeshStandardMaterial({color,roughness,metalness})
 const object=new T.Mesh(geom,mat);object.scale.set(x,y,d)
 a={object,destroy(){mat.dispose()}}
 }
 const box=new T.Box3().setFromObject(a.object),dims=box.getSize(new T.Vector3())
 const span=Math.max(dims.x,dims.y,dims.z)
 if(!Number.isFinite(span)||!span)throw Error('Missing object bounds')
 s.item?.destroy?.();s.root.clear();s.item=a
 const pivot=new T.Group();pivot.add(a.object);if(a.centre){const b=new T.Box3().setFromObject(a.centre);a.centre.position.sub(b.getCenter(new T.Vector3()));a.centreSpan=Math.max(...b.getSize(new T.Vector3()).toArray())}pivot.position.sub(box.getCenter(new T.Vector3()));s.root.add(pivot);s.span=span;s.satellites=satellites;if(satellites)s.root.add(...Object.values(satellites))
 a.object.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}})
 }
 host.attachPerspective=replace
 return {slots,fit(v,env,lite){
 view=v;phone=lite
 if(!geom){geom=env.group.getObjectByName('occluder').geometry.clone();geom.center();geom.computeVertexNormals()
 for(const s of slots)replace(s.id,assets(s.id))}
 renderer.shadowMap.enabled=!lite
 const key=env.lights.children.find(o=>o.isDirectionalLight)
 key.castShadow=!lite;Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:22});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.012
 },draw(camera,p,time,w,h){
 camera.updateMatrixWorld()
 const k=Math.tan(camera.fov*Math.PI/360)
 slots.forEach(({root,id,item,link,span,satellites},i)=>{
 const a=view.anchors[id],u=time*.077+i*2.3+p.phase*.44, f=Math.max(0,1-Math.abs(p.phase-i))
 const theta=i*Math.PI*.4-1.94+time*.082+p.phase*.82
 const z=Math.sin(theta+.36)*1.2+defs[i][2]*.26
 const cx=.5+(.313+.02*Math.sin(theta*2))*Math.cos(theta)
 const cy=.42+(.235*Math.sin(theta)+.016*Math.sin(2*theta))
 const distance=camera.position.length()-z
 const v=new T.Vector3(cx*2-1,1-cy*2,.5).unproject(camera).sub(camera.position)
 root.position.copy(camera.position).addScaledVector(v,distance/v.dot(camera.getWorldDirection(new T.Vector3())))
 root.rotation.set(.1*Math.cos(u),(.45*a.rotationY+.29*Math.sin(u)+.11*p.drift),.08*Math.cos(u))
 const size=2*k*distance*defs[i][1]*(phone?.56:.98)*(1+.12*z)
 root.scale.setScalar(size/span)
 if(satellites)Object.values(satellites).forEach((o,j)=>{const angle=u+j*Math.PI;o.position.set(.64*Math.cos(angle),.27*Math.sin(angle),.39*Math.sin(angle)).multiplyScalar(span)})
 item.frame?.({...p,seconds:time})
 const pt=root.position.clone().project(camera)
 link.style.setProperty('--left',(1+pt.x)*50+'%');link.style.setProperty('--top',(1-pt.y)*50+'%')
 link.style.setProperty('--extent',Math.max(48,size*h/(2*k*distance))+'px')
 })
 host.positions=()=>slots.map(s=>[s.id,...s.root.position.toArray().map(x=>+x.toFixed(3))])
 }}
}

import * as T from './three.js'
import {VS,FS} from './source.js'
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
 const vs=VS.replace('#version 300 es','').replace('void main(){','uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix; void main(){').replace('gl_Position = vec4(v.x*d*2.*uView.x, -v.y*d*2.*uView.y, 0., 1.);','gl_Position = projectionMatrix*modelViewMatrix*vec4(v.x,-v.y,v.z,1.);').replace('abs(gl_Position.xy)','abs(vec2(v.x*d*2.,v.y*d*1.6))')
 for(const k of ['uT','uGather','uMix','uPx','uYaw','uPitch','uForce','uSize','uGain','uAir','uAim','uView'])u[k]={value:0}
 const mat=new T.RawShaderMaterial({glslVersion:T.GLSL3,vertexShader:vs,fragmentShader:FS.replace('#version 300 es',''),uniforms:u,transparent:true,premultipliedAlpha:true,depthWrite:false,depthTest:true})
 const points=new T.Points(g,mat);points.renderOrder=-8;points.frustumCulled=false
 const depthMat=mat.clone();depthMat.uniforms=u;depthMat.colorWrite=false;depthMat.depthWrite=true
 const depth=new T.Points(g,depthMat);depth.renderOrder=-7;depth.frustumCulled=false
 const panel=host.shadowRoot.querySelector('.portrait')
 panel.replaceChildren();let button=document.createElement('button');button.className='cycle';button.setAttribute("aria-label","Portrait. Show Concept 08");panel.append(button)
 const labels=['Portrait','Concept 08','Unity Star','Brand Star','Crest 2','Crest 1','Crest 3']
 async function show(i){
 const next=await load(names[i]);bind('a',current);bind('b',next);current=next;start=time;idx=i;button.setAttribute('aria-label',labels[i]+'. Show '+labels[(i+1)%names.length])
 }
 host.showIdentity=show;button.onclick=()=>show((idx+1)%names.length)

 panel.onpointermove=e=>{const b=panel.getBoundingClientRect();aim.set((e.clientX-b.left)/b.width-.5,((e.clientY-b.top)/b.height-.5)*1.25);force=1}
 panel.onpointerleave=()=>force=0
 return (scene,camera,renderer,p,seconds)=>{
 if(!points.parent)scene.add(points,depth)
 t0??=seconds;time=seconds-t0
 const scale=p.selected>=0?1-p.blend:p.prior>=0?p.blend:1
 points.visible=depth.visible=scale>.02
 points.position.copy(camera.position).add(new T.Vector3(0,.16,.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(camera.position.length()))
 depth.position.copy(points.position)
 const extent=scale*.85*(small? .545:.431)*2*Math.tan(camera.fov*Math.PI/360)*camera.position.length()*(small?camera.aspect:1)
 points.scale.setScalar(extent);depth.scale.copy(points.scale)
 const v={uT:time,uGather:p.paused?1:Math.min(1,time/2.6),uMix:p.paused?1:Math.min(1,(time-start)/2.4),uPx:renderer.domElement.height*extent/(2*Math.tan(camera.fov*Math.PI/360)*camera.position.length()),uYaw:p.x*.11+p.drift*.1,uPitch:-p.y*.04,uForce:force,uSize:.0021*Math.sqrt(140000/n)**.8,uGain:.88,uAir:1,uAim:aim,uView:new T.Vector2(1,.8)}
 for(const k in v)u[k].value=v[k]
 host.dustStats={state:names[idx],n,mix:v.uMix,gather:v.uGather}
 }
}

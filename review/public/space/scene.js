import {dust} from './dust.js'
import {pieces} from './models.js'
const [center,assets]=await Promise.all([dust(document.getElementById('perspectives')),pieces()])
import {prepare} from './objects.js'
import * as T from './three.js'
import {createPerspectivesEnvironment} from './environment.js'
export function mount(canvas,spec,host){
const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false})
const scene=new T.Scene(),camera=new T.PerspectiveCamera()
const slots=prepare(T,scene,host,renderer,assets);let env,key='',lod,clock=0,last=0,stopped=false,frames=[],errors=0,portal
renderer.debug.onShaderError=(gl,p,v,f)=>{errors++;console.error(gl.getShaderInfoLog(v),gl.getShaderInfoLog(f),gl.getProgramInfoLog(p))}
host.attachSculpture=factory=>{portal?.destroy();portal=factory?.({THREE:T,scene,camera,renderer});env?.setOccluder(false)}
return function paint(p,now,paused){
const w=canvas.clientWidth,h=canvas.clientHeight
const next=w/h<.8||w<760?'lite':'full'
if(key!==w+'x'+h){
 key=w+'x'+h
 if(lod!==next){
 if(env){scene.remove(env.group,env.lights);env.dispose()}
 lod=next;env=createPerspectivesEnvironment(T,spec,{lod});scene.add(env.group,env.lights);env.setOccluder(false)
 }
 const d=Math.min(devicePixelRatio,1.4,Math.sqrt((lod==='lite'?320000:920000)/(w*h)))
 renderer.setPixelRatio(d);renderer.setSize(w,h,false);slots.fit(env.frame(camera,w,h,d),env,lod==="lite")
}
const dt=last?now-last:0;last=now
if(!paused&&dt<2000)clock+=dt/1000
env.moveCamera(camera,p.x*4.6,-p.y*10)
env.setTime(clock);env.setPhase(clock*.003)
portal?.frame({...p,seconds:clock,paused})
slots.draw(camera,p,clock,w,h);center(scene,camera,renderer,{...p,paused,slots:slots.slots},clock);renderer.render(scene,camera)
if(dt>0){frames.push(dt);if(frames.length>120)frames.shift()}
host.stats=()=>({revision:T.REVISION,lod,clock,errors,gl:renderer.getContext().getError(),programs:renderer.info.programs.length,calls:renderer.info.render.calls,frames:frames.length,ms:frames.reduce((a,b)=>a+b,0)/frames.length})
if(errors)throw Error('Shader failure')
canvas.style.visibility='visible';canvas.parentNode.classList.add('ready')
return clock
}
}

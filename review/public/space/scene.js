import {dust} from './dust.js'
import {pieces} from './models.js'
const [center,assets]=await Promise.all([dust(document.getElementById('perspectives')),pieces()])
import {prepare} from './objects.js'
import * as T from './three.js'
import {createPerspectivesEnvironment} from './environment.js'
import {quality} from './quality.js'
export function mount(canvas,spec,host){
const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'}),q=quality()
const scene=new T.Scene(),camera=new T.PerspectiveCamera()
const slots=prepare(T,scene,host,renderer,assets);let env,key='',lod,clock=0,last=0,stopped=false,frames=[],errors=0,portal,busy=true
renderer.debug.onShaderError=(gl,p,v,f)=>{errors++;console.error(gl.getShaderInfoLog(v),gl.getShaderInfoLog(f),gl.getProgramInfoLog(p))}
host.attachSculpture=factory=>{portal?.destroy();portal=factory?.({THREE:T,scene,camera,renderer});env?.setOccluder(false)}
return function paint(p,now,paused){
const w=canvas.clientWidth,h=canvas.clientHeight,dt=last?now-last:0
// A 120 Hz phone would spend twice the battery on frames nobody can tell apart.
if(lod==='lite'&&dt>0&&dt<10&&!p.fly)return clock
last=now
const resized=key!==w+'x'+h
const next=w/h<.8||w<760?'lite':'full'
if(resized){
 key=w+'x'+h
 if(lod!==next){
 if(env){scene.remove(env.group,env.lights);env.dispose()}
 lod=next;env=createPerspectivesEnvironment(T,spec,{lod,renderer});scene.add(env.group,env.lights);env.setOccluder(false)
 }
 q.fit(w,h,devicePixelRatio,lod==='lite')
}
if(resized||(!paused&&dt>0&&q.frame(dt,busy||p.fly>0))){
 renderer.setPixelRatio(q.ratio);renderer.setSize(w,h,false);const v=env.frame(camera,w,h,q.ratio);if(resized)slots.fit(v,env,lod==='lite')
}
if(!paused&&dt<2000)clock+=dt/1000
env.moveCamera(camera,p.x*4.6,-p.y*10)
env.setTime(clock);env.setPhase(clock*.003)
portal?.frame({...p,seconds:clock,paused})
slots.draw(camera,{...p,paused},clock,w,h);busy=center(scene,camera,renderer,{...p,paused,width:w,height:h,slots:slots.slots},clock,q);env.before(camera);renderer.render(scene,camera)
if(dt>0){frames.push(dt);if(frames.length>120)frames.shift()}
host.quality=q
host.stats=()=>({ratio:q.ratio,share:q.share,level:q.level,levels:q.levels,revision:T.REVISION,lod,clock,errors,gl:renderer.getContext().getError(),programs:renderer.info.programs.length,calls:renderer.info.render.calls,frames:frames.length,ms:frames.reduce((a,b)=>a+b,0)/frames.length})
if(errors)throw Error('Shader failure')
canvas.style.visibility='visible';canvas.parentNode.classList.add('ready')
return clock
}
}

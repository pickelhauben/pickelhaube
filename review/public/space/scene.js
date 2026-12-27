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
// The one light: low and warm, behind the Atlas and a little to its left, strongest where the eye should go first.
const dusk=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({glslVersion:T.GLSL3,transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{uAt:{value:new T.Vector2()},uUnit:{value:new T.Vector2(1,1)},uLight:{value:new T.Vector3(.15,.094,.051)}},
vertexShader:'out vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:'in vec2 vP;uniform vec2 uAt,uUnit;uniform vec3 uLight;out vec4 o;void main(){vec2 v=(vP-uAt)/uUnit-vec2(-.18,.06);float d=dot(v,v);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;o=vec4(max(uLight*(.72*exp(-d*3.4)+.28*exp(-d*.9))+n*(1.6/255.)*step(d,5.),0.),0.);}'}))
dusk.frustumCulled=false;dusk.renderOrder=-8.6;dusk.visible=false;scene.add(dusk)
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
 lod=next;env=createPerspectivesEnvironment(T,spec,{lod,renderer,onVessel:()=>host.redraw?.()});scene.add(env.group,env.lights);env.setOccluder(false)
 }
 q.fit(w,h,devicePixelRatio,lod==='lite')
}
if(resized||(!paused&&dt>0&&q.frame(dt,busy||p.fly>0))){
 renderer.setPixelRatio(q.ratio);renderer.setSize(w,h,false);const v=env.frame(camera,w,h,q.ratio);if(resized)slots.fit(v,env,lod==='lite')
 // A little air between here and the far side of the orbit, so distance does not rest on size alone.
 scene.fog??=new T.Fog('#14130e');scene.fog.near=v.distance;scene.fog.far=v.distance*7
}
if(!paused&&dt<2000)clock+=dt/1000
env.moveCamera(camera,p.x*4.6,-p.y*10)
env.setTime(clock);env.setPhase(clock*.003)
portal?.frame({...p,seconds:clock,paused})
slots.draw(camera,{...p,paused},clock,w,h);busy=center(scene,camera,renderer,{...p,paused,width:w,height:h,slots:slots.slots},clock,q);if(host.centre?.on){const c=host.centre,q=dusk.material.uniforms;dusk.visible=true;q.uAt.value.set(2*c.x/w-1,1-2*c.y/h);q.uUnit.value.set(2*c.unit/w,2*c.unit/h)}env.before(camera);renderer.render(scene,camera)
if(dt>0){frames.push(dt);if(frames.length>120)frames.shift()}
host.quality=q
host.stats=()=>({ratio:q.ratio,share:q.share,level:q.level,levels:q.levels,revision:T.REVISION,lod,clock,errors,vessel:env.vessel,gl:renderer.getContext().getError(),programs:renderer.info.programs.length,calls:renderer.info.render.calls,frames:frames.length,ms:frames.reduce((a,b)=>a+b,0)/frames.length})
if(errors)throw Error('Shader failure')
canvas.style.visibility='visible';canvas.parentNode.classList.add('ready')
return clock
}
}

// The spiral in space: a lit spine, projects around it on a true helix, and a camera that goes down as the page does.
// It draws only when something moved. Nothing here reads or changes the scroll position.
import * as T from '../space/three.js';
import {makeKit,sculptures,model} from './objects.js';
import {makeAxis} from './axis.js';
import {makeSky} from './sky.js';

const TURN=-100*Math.PI/180;   // from one project to the next, around the spine
const TURNED=1.1;                 // each sculpture, from facing straight out
const DROP=2.45;               // and down it
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const INK=0x0a1417;
const layouts={
 // floor: light of the disc below; sky: near which project each landmark is seen, how far right and up of straight ahead, its size;
 // quiet: which way the words lie from the centre, and where the band has dimmed; radius of the helix; camera distance; angle past the project; where the spine stands on screen; opening view
 wide:{floor:.3,sky:{ship:[1,-.285,.025,.74],planet:[4.4,-.38,-.05,.15]},quiet:[1,0,-.03,.1],radius:2.75,far:10.2,side:.44,x:.45,y:.5,rise:1.25,open:{far:29,rise:10,look:-7.3,x:.73,y:.5}},
 tall:{floor:.3,sky:{ship:[1,-.088,-.072,.42],planet:[4.5,-.06,-.03,.12]},quiet:[0,-1,-.12,.12],radius:2.3,far:14.6,side:.1,x:.485,y:.27,rise:1.5,open:{far:50,rise:14,look:-7.3,x:.47,y:.72}},
 // a phone on its side
 low:{floor:.3,sky:{ship:[1,-.42,.03,1],planet:[4.4,-.4,-.115,.14]},quiet:[1,0,-.05,.12],radius:2.6,far:9.4,side:.44,x:.42,y:.52,rise:1.2,open:{far:30,rise:10,look:-7.3,x:.74,y:.5}},
};

export function createSpiral(canvas,names,{lite=false,changed=()=>{}}={}){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.5,170);
 scene.background=new T.Color(INK);scene.fog=new T.Fog(INK,9,20);
 const kit=makeKit(renderer,{lite}),last=names.length-1,axis=makeAxis(scene,kit,{count:names.length,TURN,DROP,lite}),sky=makeSky(scene,renderer,{lite,shared:axis.shared,foot:-last*DROP-8.5});
 let L=layouts.wide,which='',w=1,h=1;

 // Soft boxes for the metal to reflect.
 {const room=new T.Scene();room.background=new T.Color(0x0b1517);
  const lamp=(c,p,x,y,z,sx,sy)=>{const o=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(p),side:T.DoubleSide}));o.position.set(x,y,z);o.lookAt(0,0,0);room.add(o)};
  lamp(0xfff0d8,9,-5,5,4,4,3);lamp(0x9fd0cb,3.5,6,1,-1,2,7);lamp(0xf4ecda,2.4,0,-2,6,8,1);lamp(0x35555c,2,0,6,-5,9,4);
  const p=new T.PMREMGenerator(renderer);scene.environment=p.fromScene(room,.03).texture;scene.environmentIntensity=.62;p.dispose();
  room.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 const key=new T.DirectionalLight(0xfff1dc,3.6);key.castShadow=true;key.shadow.mapSize.setScalar(lite?768:1536);
 Object.assign(key.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:1,far:14});key.shadow.bias=-.0006;key.shadow.normalBias=.012;key.shadow.radius=3;
 const fill=new T.HemisphereLight(0x8fb3b4,0x1a1712,.42),spineLight=new T.PointLight(0xa9dcd6,6.5,7,1.6);
 scene.add(key,key.target,fill,spineLight);

 const top=3.4,bottom=-last*DROP-4.5;
 // Dust, for a sense of depth. It stays where it is; the camera moves through it.
 {const n=lite?260:620,p=new Float32Array(n*3);let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<n;i++){const a=r()*6.283,d=1.2+r()*8;p.set([Math.cos(a)*d,mix(bottom,top+3,r()),Math.sin(a)*d],i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  scene.add(new T.Points(g,new T.PointsMaterial({color:0x9db8b5,size:.022,transparent:true,opacity:.5,depthWrite:false})))}

 // Projects. Each is made when first needed, nearest first.
 const items=names.map((name,i)=>{const pivot=new T.Group(),arm=new T.Group();pivot.position.y=-i*DROP;pivot.rotation.y=i*TURN;scene.add(pivot);pivot.add(arm);
  return {name,i,pivot,arm,body:null,hit:new T.Box3(new T.Vector3(-.85,-.85,-.85),new T.Vector3(.85,1,.85))}});
 function place(){ // everything that depends on the helix radius
  axis.place(L.radius);const {ship:[su,...a],planet:[pu,...b]}=L.sky;sky.place({ship:[su*TURN+L.side,...a],planet:[pu*TURN+L.side,...b]});
  for(const it of items){it.arm.clear();
   for(const x of [-.055,.055])kit.rod([x*.6,-.8,.1],[x*2.4,-.8,L.radius],.012,kit.brass,it.arm);kit.rod([0,-1.02,.1],[0,-.83,L.radius-.3],.01,kit.brass,it.arm);
   for(const y of [-.8,-1.02])kit.mesh(new T.CylinderGeometry(.125,.125,.05,36),kit.brass,0,y,0,it.arm);
   if(it.body)it.body.position.z=L.radius}
 }
 // The corner view shows most of a square plinth.
 const stand=(it,g)=>{g.position.z=L.radius;g.rotation.y=TURNED;it.body=g;it.pivot.add(g)};
 let loading=false;
 /** Makes or fetches one missing sculpture, nearest to u. True while there is more to do in the next picture. */
 function build(u){if(loading)return false;const it=items.filter(it=>!it.body).sort((a,b)=>Math.abs(a.i-u)-Math.abs(b.i-u))[0];if(!it)return false;
  if(!it.name.endsWith('.glb'))stand(it,(sculptures[it.name]||sculptures.plain)(kit));
  else{loading=true;model(kit,it.name).catch(e=>{console.warn('Sculpture not available: '+it.name,e);return sculptures.plain(kit)}).then(g=>{loading=false;stand(it,g);changed()})}
  return true}

 function resize(width,heightPx,ratio){
  w=width;h=heightPx;const next=w/h<.8?'tall':h<520?'low':'wide';
  if(next!==which){which=next;L=layouts[which];place()}
  camera.aspect=w/h;
  // Between a phone and a wide screen, step back so a project keeps its width.
  L={...layouts[which],far:layouts[which].far*(which==='tall'?Math.max(1,.46/(w/h)):Math.max(1,1.45/(w/h)))};
  sharp(ratio)}
 const sharp=ratio=>{renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);axis.shared.uPx.value=h*ratio/(2*Math.tan(16*Math.PI/180))};

 const eye=new T.Vector3(),look=new T.Vector3(),v=new T.Vector3();
 /** u: -1 is the opening view, 0 the first project, and so on. close: 0 to 1, how far a project was chosen. */
 function pose(u,close){
  const o=1-smooth(u+1),O=L.open,squat=which==='tall'?Math.min(.15,Math.max(0,w/h-.46)):0,at=Math.max(u,0),angle=Math.max(u,-1)*TURN+L.side*(1-.35*close)+o*.5;
  const far=mix(L.far*(1-.13*close),O.far*(1+squat*2.4)*(which==='tall'?Math.max(1,.46/(w/h)):1),o),y=-Math.max(u,-.0)*DROP;
  const rise=mix(L.rise*(1-.25*close),O.rise,o),aim=mix(y-.5,O.look*(last/6),o);
  eye.set(Math.sin(angle)*far,y+rise,Math.cos(angle)*far);look.set(0,aim,0);
  camera.position.copy(eye);camera.lookAt(look);
  const x=mix(L.x,O.x,o),yy=mix(L.y,O.y+squat*.35,o);camera.setViewOffset(w,h,(.5-x)*w,(.5-yy)*h,w,h);
  scene.fog.near=mix(far-1.4,far+1,o);scene.fog.far=mix(far+mix(9,6,close),far+26,o);
  axis.halo.rotation.y=angle;const A=axis.shared;A.uCore.value=mix(1,.9,o);A.uFog.value.set(scene.fog.near,scene.fog.far);A.uQuiet.value.set(...L.quiet);A.uHush.value=.93*(1-o);A.uGain.value=mix(1,1.5,o);
  // The key light travels with the camera and always falls from the upper left; its shadow covers the nearest project.
  const near=clamp(Math.round(at)/Math.max(last,1))*last,a=near*TURN;
  v.set(Math.sin(a)*L.radius,-near*DROP,Math.cos(a)*L.radius);
  key.target.position.copy(v);key.position.set(v.x+Math.sin(angle-.85)*5,v.y+4.4,v.z+Math.cos(angle-.85)*5);
  fill.intensity=mix(.5,1.7,o);key.intensity=mix(3.8,5,o);spineLight.position.set(Math.sin(angle-.5)*.75,y+.3,Math.cos(angle-.5)*.75);
  camera.updateMatrixWorld();A.uFloor.value=mix(L.floor,L.floor*1.1,o);sky.pose(camera,angle);
 }
 const render=()=>renderer.render(scene,camera);

 const ray=new T.Raycaster(),m=new T.Matrix4(),local=new T.Ray(),p=new T.Vector3();
 /** The project under a point of the canvas, or -1. The nearest one wins. */
 function pick(x,y){ray.setFromCamera({x:x/w*2-1,y:1-y/h*2},camera);let best=-1,d=1e9;
  for(const it of items){if(!it.body)continue;m.copy(it.body.matrixWorld).invert();local.copy(ray.ray).applyMatrix4(m);
   if(local.intersectBox(it.hit,p)){const e=p.applyMatrix4(it.body.matrixWorld).distanceTo(ray.ray.origin);if(e<d){d=e;best=it.i}}}
  return best}
 /** Where a project stands on the canvas: its box in pixels and its distance. */
 function where(i){const it=items[i],b={l:1e9,r:-1e9,t:1e9,b:-1e9,depth:0};if(!it.body)return null;it.body.updateWorldMatrix(true,false);
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){p.set(x*.83,y*.88,z*.83).applyMatrix4(it.body.matrixWorld).project(camera);
   const X=(p.x+1)/2*w,Y=(1-p.y)/2*h;b.l=Math.min(b.l,X);b.r=Math.max(b.r,X);b.t=Math.min(b.t,Y);b.b=Math.max(b.b,Y)}
  b.depth=p.setFromMatrixPosition(it.body.matrixWorld).distanceTo(camera.position);return b}
 function dispose(){scene.traverse(o=>{o.geometry?.dispose()});scene.environment?.dispose();axis.dispose();sky.dispose();kit.dispose();renderer.dispose()}
 return {renderer,flow:axis.flow,resize,sharp,pose,render,build,pick,where,dispose,info:renderer.info,get layout(){return which},get ready(){return items.every(it=>it.body)}};
}

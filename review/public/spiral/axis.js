// The spine and the spiral. The spine is a core of light held by carved vertebrae; three brass tendons wind round it.
// The spiral is a broad band of dust and small stones with a brass cable along its edge. Everything in it turns with
// the same pitch as the projects, so the band meets every arm.
import * as T from '../space/three.js';
import {clad} from './surfaces.js';

const TIGHT=2.4; // the spine winds this much faster than the spiral
const mix=(a,b,t)=>a+(b-a)*t;
const fogged='uniform vec2 uFog;uniform vec4 uQuiet;uniform float uHush;';
// Quiet: the band dims where the words stand.
const veil='float veil(vec4 clip,float far){vec2 n=clip.xy/clip.w;return (1.-smoothstep(uFog.x,uFog.y,far))*(1.-uHush*smoothstep(uQuiet.z,uQuiet.w,dot(n,uQuiet.xy)));}';
// How thick the band is across its width: broad bands and clean gaps.
const lanes=`float h1(float x){return fract(sin(x*127.1)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float lanes(float s){float d=.30+.55*n1(s*7.+2.)+.4*n1(s*23.)*n1(s*61.);d*=1.-.93*smoothstep(.028,.012,abs(s-.36));d*=1.-.8*smoothstep(.02,.008,abs(s-.71));d*=1.-.5*smoothstep(.012,.004,abs(s-.86));return d*smoothstep(0.,.07,s)*smoothstep(1.,.95,s);}`;
const tint='vec3 tint(float s,float k){vec3 a=mix(vec3(.62,.90,.86),vec3(.93,.74,.47),smoothstep(.05,.55,s));return mix(a,vec3(.74,.44,.22),smoothstep(.6,1.,s)*.75)*(.75+.5*k);}';

export function makeAxis(scene,kit,{count,TURN,DROP,lite}){
 const last=count-1,top=3.4,bottom=-last*DROP-4.5,height=top-bottom,mid=(top+bottom)/2,axis=new T.Group(),band=new T.Group();scene.add(axis,band);
 const shared={uTime:{value:0},uCore:{value:1},uFog:{value:new T.Vector2(9,20)},uQuiet:{value:new T.Vector4(1,0,2,3)},uHush:{value:0},uFloor:{value:.5}};
 const keep=[],own=m=>(keep.push(m),m);

 // Core: light that moves slowly down a thin column
 const core=new T.Mesh(new T.CylinderGeometry(.034,.034,height,14,1,true),own(new T.ShaderMaterial({uniforms:shared,
  vertexShader:'varying vec3 vP,vN;varying float vFar;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vFar=-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader:`${fogged}uniform float uTime,uCore;varying vec3 vP,vN;varying float vFar;
   float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float a=atan(vP.x,vP.z)*1.9,y=vP.y;float t=n(vec2(a+y*1.1,y*3.+uTime*.55))*.6+n(vec2(a*2.-y,y*8.+uTime*1.1))*.4;
    float face=.45+.55*abs(vN.z);vec3 c=mix(vec3(.36,.78,.74),vec3(1.,.985,.93),smoothstep(.25,.75,t*face+.18));
    gl_FragColor=vec4(mix(c*(.85+.3*t),vec3(.039,.078,.09),smoothstep(uFog.x,uFog.y,vFar)),1.);
    #include <colorspace_fragment>
   }`})));core.position.y=mid;axis.add(core);
 const halo=new T.Mesh(new T.PlaneGeometry(3.4,height),own(new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:shared,
  vertexShader:'varying vec2 vUv;varying float vY;void main(){vUv=uv;vY=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv;varying float vY;uniform float uTime,uCore;void main(){float x=abs(vUv.x-.5)*2.;
   float ends=smoothstep(0.,.12,vUv.y)*smoothstep(1.,.9,vUv.y),edge=smoothstep(1.,.35,x),beat=.86+.14*sin(vY*1.7+uTime*.8);
   float g=(exp(-x*34.)*.42+exp(-x*10.)*.17+exp(-x*3.2)*.05)*edge*ends*uCore*beat;
   g+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
   gl_FragColor=vec4(mix(vec3(.50,.86,.83),vec3(.86,.95,.88),exp(-x*26.))*g,1.);}`})));halo.position.y=mid;axis.add(halo);

 // Vertebrae: one carved form, turned a little further each time. The fins of all of them draw a second, tighter spiral.
 const step=DROP/8,twist=TURN/8*TIGHT,first=Math.floor((top-.5)/step),n=Math.floor((top-bottom-1)/step),D=new T.Object3D();
 const bone=(()=>{const s=new T.Shape(),K=lite?48:84;for(let i=0;i<K;i++){const a=i/K*6.28319,r=.118+.185*Math.pow(Math.abs(Math.cos(a*1.5)),9);s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}
  const hole=new T.Path();hole.absarc(0,0,.05,0,6.28319,true);s.holes.push(hole);
  const g=new T.ExtrudeGeometry(s,{depth:.085,bevelThickness:.022,bevelSize:.016,bevelSegments:lite?1:2,curveSegments:12});g.translate(0,0,-.0425);g.rotateX(-Math.PI/2);
  const N=g.attributes.normal,e=new Float32Array(N.count);for(let i=0;i<N.count;i++)e[i]=Math.min(1,2.4*Math.min(Math.abs(N.getY(i)),1-Math.abs(N.getY(i))));g.setAttribute('edge',new T.BufferAttribute(e,1));return g})();
 const boneStone=own(clad(new T.MeshStandardMaterial({color:0xb9bdb0}),kit.look('stone'),{scale:2.4,depth:.8,edge:1,inner:{uTime:shared.uTime,uCore:shared.uCore}}));
 const bones=new T.InstancedMesh(bone,boneStone,n),rings=new T.InstancedMesh(new T.TorusGeometry(.082,.0095,8,30).rotateX(Math.PI/2),kit.brass,n*2);
 for(let i=0;i<n;i++){const y=(first-i)*step,a=-y/step*twist,atProject=((first-i)%8+8)%8===0&&y<=.01&&y>=-last*DROP-.01,k=atProject?1.34:1-.09*(i%2);
  D.position.set(0,y,0);D.rotation.set(0,a,0);D.scale.set(k,atProject?1.25:1,k);D.updateMatrix();bones.setMatrixAt(i,D.matrix);
  D.scale.set(1,1,1);for(const s of [-1,1]){D.position.y=y+s*(atProject?.088:.072);D.updateMatrix();rings.setMatrixAt(i*2+(s>0?1:0),D.matrix)}}
 bones.castShadow=bones.receiveShadow=!lite;bones.frustumCulled=rings.frustumCulled=false;axis.add(bones,rings);
 class Wind extends T.Curve{constructor(a,r,y0,y1,wind=1){super();Object.assign(this,{a,r,y0,y1,wind})}
  getPoint(t,v=new T.Vector3()){const y=mix(this.y0,this.y1,t),a=this.a-y/DROP*TURN*this.wind;return v.set(Math.sin(a)*this.r,y,Math.cos(a)*this.r)}}
 for(let i=0;i<3;i++)kit.mesh(new T.TubeGeometry(new Wind(i*2.0944+Math.PI/2,.262,top-.7,bottom+1.2,TIGHT),lite?200:360,.0085,6),kit.brass,0,0,0,axis);

 // Band
 const U0=-1.3,U1=last+1.3,span=U1-U0,TOPY=-.8,spin=`uniform float uFlow,uIn,uOut;vec3 along(float u,float s){float a=u*${TURN.toFixed(6)},r=mix(uIn,uOut,s);return vec3(sin(a)*r,-u*${DROP.toFixed(3)}${TOPY.toFixed(2)},cos(a)*r);}
 float ends(float u){return smoothstep(${U0.toFixed(2)},${(U0+.7).toFixed(2)},u)*smoothstep(${U1.toFixed(2)},${(U1-.7).toFixed(2)},u);}`;
 Object.assign(shared,{uFlow:{value:0},uIn:{value:.6},uOut:{value:1.7},uPx:{value:900},uGain:{value:1}});
 const sheetG=new T.PlaneGeometry(1,1,count*(lite?16:28),6),sheet=new T.Mesh(sheetG,own(new T.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`${fogged}${veil}${spin}varying float vU,vS,vV,vFace;void main(){vU=mix(${U0.toFixed(2)},${U1.toFixed(2)},uv.x);vS=uv.y;vec3 p=along(vU,vS),q=along(vU+.01,vS)-p,r=along(vU,vS+.01)-p;
   vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;vFace=abs(dot(normalize(cross(q,r)),normalize(cameraPosition-p)));vV=veil(gl_Position,-m.z)*ends(vU);}`,
  fragmentShader:`${lanes}${tint}uniform float uFlow,uGain;varying float vU,vS,vV,vFace;
   float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){float u=vU-uFlow*(1.5-vS*.7),k=n(vec2(u*5.,vS*30.))*.6+n(vec2(u*13.,vS*85.))*.4;
    float d=lanes(vS)*(.45+.95*k)*mix(1.45,.75,smoothstep(.0,.55,vFace)),lit=.5+1.35*exp(-vS*2.6);
    gl_FragColor=vec4(tint(vS,k)*d*lit*vV*uGain*.135,1.);
    #include <colorspace_fragment>
   }`})));sheet.frustumCulled=false;band.add(sheet);
 {const N=lite?22000:80000,a=new Float32Array(N*4),b=new Float32Array(N*2);let seed=11;const r=()=>(seed=seed*16807%2147483647)/2147483647;
  const L=s=>{let d=.35+.5*Math.sin(s*19)**2;if(Math.abs(s-.36)<.022||Math.abs(s-.71)<.014)d*=.06;return d};
  for(let i=0;i<N;i++){let s=r();while(r()>L(s))s=r();const g=(r()+r()+r()-1.5)/1.5;a.set([r(),s,g,r()],i*4);b.set([Math.pow(r(),11),r()],i*2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));g.setAttribute('aAt',new T.BufferAttribute(a,4));g.setAttribute('aBig',new T.BufferAttribute(b,2));
  const dust=new T.Points(g,own(new T.ShaderMaterial({uniforms:shared,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`${fogged}${veil}${tint}${spin}uniform float uPx,uGain;attribute vec4 aAt;attribute vec2 aBig;varying vec3 vC;void main(){
    float s=aAt.y,u=mix(${U0.toFixed(2)},${U1.toFixed(2)},fract(aAt.x+uFlow*(1.5-s*.7)/${span.toFixed(2)}));vec3 p=along(u,s);
    p.y+=aAt.z*(.035+.10*s*s)+.035*sin(u*9.+s*5.);p.xz*=1.+aAt.z*.02;
    vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
    float px=(.0048+.02*aBig.x)*uPx/-m.z,show=max(px,1.15);gl_PointSize=show;
    float lit=.42+1.5*exp(-s*2.4)+.35*smoothstep(.0,.6,aAt.z);
    vC=tint(s,aAt.w)*lit*(.42+.8*aBig.y)*(px*px)/(show*show)*veil(gl_Position,-m.z)*ends(u)*uGain;}`,
   fragmentShader:`varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*smoothstep(1.,.35,d)*.85,1.);
    #include <colorspace_fragment>
   }`})));dust.frustumCulled=false;band.add(dust)}
 // Small stones in the band. The pattern repeats once per project, so the group can creep along the spiral and start again unseen.
 const stones=new T.Group();band.add(stones);
 const chip=(()=>{const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+.4*Math.abs(Math.sin(x*3.1+y*5.3)*Math.cos(z*4.7+x*2.2));p.setXYZ(i,x*k,y*k*.7,z*k)}g.computeVertexNormals();return g})();
 const per=lite?16:34,spanN=count+2;let rocks=[],cables=new T.Group();band.add(cables);
 function place(radius){
  const R=radius/2.75;shared.uIn.value=.52*R;shared.uOut.value=1.72*R;
  for(const r of rocks){r.removeFromParent();r.dispose()}rocks=[];
  let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(const [m,share] of [[kit.stone,.7],[kit.brass,.3]]){const k=Math.round(per*share),o=new T.InstancedMesh(chip,m,k*spanN);
   for(let i=0;i<k;i++){const f=rnd(),s=.1+.86*rnd(),y=(rnd()-.5)*.12,z=.008+.03*rnd()**4,e=[rnd()*6,rnd()*6,rnd()*6];
    for(let j=0;j<spanN;j++){const u=f+j-1.5,a=u*TURN,r=mix(shared.uIn.value,shared.uOut.value,s);D.position.set(Math.sin(a)*r,-u*DROP+TOPY+y,Math.cos(a)*r);D.rotation.set(e[0],e[1]+a,e[2]);D.scale.setScalar(z*R);D.updateMatrix();o.setMatrixAt(i*spanN+j,D.matrix)}}
   o.frustumCulled=false;stones.add(o);rocks.push(o)}
  cables.traverse(o=>o.geometry?.dispose());cables.clear();
  const y0=-U0*DROP+TOPY-.6,y1=-U1*DROP+TOPY+.6,turn=TOPY/DROP*TURN;
  for(let i=0;i<3;i++){const c=new Wind(turn,0,y0,y1),lay=y=>y*30+i*2.0944,edge=shared.uOut.value+.012;c.getPoint=(t,v=new T.Vector3())=>{const y=mix(y0,y1,t),a=turn-y/DROP*TURN,r=edge+Math.cos(lay(y))*.0145;return v.set(Math.sin(a)*r,y+Math.sin(lay(y))*.0145,Math.cos(a)*r)};
   kit.mesh(new T.TubeGeometry(c,count*(lite?46:84),.0125,5),kit.brass,0,0,0,cables)}
  kit.mesh(new T.TubeGeometry(new Wind(turn,shared.uIn.value-.012,y0,y1),count*24,.0075,6),kit.brass,0,0,0,cables);
 }
 return {place,shared,halo,
  flow(ms){const s=ms/1000;shared.uTime.value+=s;shared.uFlow.value+=s*.022;const f=shared.uFlow.value%1;stones.rotation.y=f*TURN;stones.position.y=-f*DROP},
  dispose(){keep.forEach(m=>m.dispose())}};
}

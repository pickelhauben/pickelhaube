// What stands behind the spiral: a nebula and stars, a wide disc of dust that the spine comes down to, and two far landmarks.
// The vessel and the Moon are the homepage's own, used as they are. Everything soft is painted once into a picture on arrival.
import * as T from '../space/three.js';
import {buildShip,shipUniforms,moonUniforms} from '../space/ship.js';
import {shipVertex,shipFragment,moonVertex,moonFragment} from '../space/shaders.js';

const LOW=-1.0,HIGH=.62;          // the part of the sky that is ever seen, in radians from the horizon
const FAR=60,REACH=88;            // how far the landmarks stand; how wide the disc is
const FOLLOW=.7;                  // the sky turns this much with the camera, so it moves slowly past
const noise=`float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+vec3(3.1,1.7,5.3);a*=.5;}return s/.984;}`;
const grain='float grain=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;';
const flat='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const nebula=`varying vec2 vUv;${noise}void main(){float az=vUv.x*6.2831853,el=mix(${LOW.toFixed(2)},${HIGH.toFixed(2)},vUv.y);vec3 d=vec3(sin(az)*cos(el),sin(el),cos(az)*cos(el));
 vec3 w=vec3(fb(d*2.2+3.),fb(d*2.2+11.),fb(d*2.2+23.))-.5;
 // one long river of gas leans across the sky; fainter veils elsewhere
 float river=dot(d,normalize(vec3(.34,.86,-.30)))+.16+w.x*.55,across=river/.30,band=exp(-across*across);
 float cloud=smoothstep(.36,.78,fb(d*3.1+w*2.1)),fine=fb(d*8.+w*4.),wisp=pow(1.-abs(2.*fb(d*4.4+w*2.6+40.)-1.),5.);
 float lane=smoothstep(.47,.66,fb(d*vec3(4.,7.,4.)+w*3.+21.))*exp(-across*across*1.6);
 float veil=smoothstep(.46,.86,fb(d*1.7+w+60.));
 vec3 c=vec3(.0045,.0095,.0115)+vec3(.004,.010,.012)*smoothstep(-.9,.3,el);
 vec3 gas=mix(vec3(.022,.095,.110),vec3(.050,.170,.125),smoothstep(-.25,.3,w.y));
 c+=gas*(cloud*band*(.55+.9*fine)*1.15+veil*.22);
 c+=vec3(.36,.215,.095)*band*pow(cloud,2.)*smoothstep(.02,.3,w.z+.12)*(.35+fine)*.62;
 c+=mix(vec3(.10,.26,.24),vec3(.42,.28,.14),smoothstep(-.1,.2,w.z))*wisp*band*(.15+cloud)*.34;
 c*=1.-.85*lane;c=pow(c*1.15,vec3(1.42))*.92+vec3(.0012,.0030,.0036);gl_FragColor=vec4(sqrt(c),1.);}`;
// The disc from above: two broad arms wound like the spiral itself, lanes between them, light at the centre
const disc=`varying vec2 vUv;${noise}void main(){vec2 p=vUv*2.-1.;float r=length(p),a=atan(p.y,p.x);vec3 q=vec3(p*5.,.7);vec3 w=vec3(fb(q),fb(q+9.),0.)-.5;
 float wind=a*2.+log(max(r,.02))*6.2+w.x*1.5,arm=pow(.5+.5*cos(wind),1.7),inner=pow(.5+.5*cos(wind+.95),7.);
 float s=log(max(r,.02))*1.0;vec2 turn=mat2(cos(s*3.1),-sin(s*3.1),sin(s*3.1),cos(s*3.1))*p;
 float streak=fb(vec3(turn*17.,r*40.)),ring=.55+.9*n3(vec3(r*64.+w.y*2.,1.,1.))*n3(vec3(r*21.,7.,2.)),clump=smoothstep(.34,.76,fb(vec3(p*13.+w.xy*3.,4.)));
 float d=(.16+.95*arm)*(.35+.9*clump)*(.4+streak)*ring*(1.-.8*inner)*smoothstep(1.,.45,r)*smoothstep(.02,.12,r);d*=.35+d*1.5;
 vec3 c=mix(vec3(1.,.70,.38),vec3(.80,.50,.24),smoothstep(.08,.32,r));c=mix(c,vec3(.10,.46,.42),smoothstep(.22,.66,r+w.y*.35));
 c=c*d*(.30+.9*exp(-r*4.))+vec3(1.,.80,.52)*exp(-r*22.)*.55;gl_FragColor=vec4(sqrt(c),1.);}`;
const planet=`varying vec2 vUv;${noise}void main(){vec2 vC=(vUv*2.-1.)*1.35;float d=length(vC),f=fwidth(d);vec3 L=normalize(vec3(-.62,.66,-.30));vec3 n=vec3(vC,sqrt(max(0.,1.-d*d)));float body=smoothstep(1.+f,1.-f,d);
   vec3 q=vec3(n.x*1.2+n.y*.35,n.y*5.2-n.x*1.2,n.z);float bands=fb(q*1.7+fb(q*2.3)*1.3),lit=smoothstep(-.06,.75,dot(n,L));
   vec3 c=mix(vec3(.13,.25,.23),vec3(.50,.40,.26),bands)*lit*lit*.62+vec3(.0035,.0085,.0095);
   float limb=pow(1.-n.z,3.),sun=smoothstep(-.35,.75,dot(normalize(vC),normalize(L.xy)));c+=vec3(.30,.66,.60)*limb*sun*.42;
   float air=exp(-max(d-1.,0.)*20.)*(1.-body)*sun*smoothstep(1.35,1.1,d);gl_FragColor=vec4(sqrt(c*body+vec3(.16,.42,.39)*air*.3),body);}`;

export function makeSky(scene,renderer,{lite,shared,foot}){
 const sky=new T.Group(),floor=new T.Group(),keep=[];scene.add(sky,floor);floor.position.y=foot;floor.rotation.z=.035;floor.rotation.x=-.05;
 const own=o=>(keep.push(o),o),shade=o=>own(new T.ShaderMaterial(o));
 const paint=(code,w,h,wrap)=>{const t=own(new T.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:wrap,anisotropy:lite?4:8})),s=new T.Scene(),m=new T.ShaderMaterial({vertexShader:flat,fragmentShader:code,depthTest:false,depthWrite:false}),q=new T.Mesh(new T.PlaneGeometry(2,2),m);
  q.frustumCulled=false;s.add(q);renderer.setRenderTarget(t);renderer.render(s,new T.Camera());renderer.setRenderTarget(null);q.geometry.dispose();m.dispose();return t.texture};
 const add=(parent,g,m,order)=>{const o=new T.Mesh(own(g),m);o.renderOrder=order;o.frustumCulled=false;parent.add(o);return o};

 const dome=new T.SphereGeometry(100,48,24,0,6.2831853,Math.PI/2-HIGH,HIGH-LOW);
 add(sky,dome,shade({side:T.DoubleSide,depthTest:false,depthWrite:false,uniforms:{uSky:{value:paint(nebula,lite?1536:3072,lite?384:768,T.RepeatWrapping)}},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D uSky;varying vec3 vD;void main(){vec3 d=normalize(vD);float x=atan(d.x,d.z)/6.2831853;vec2 at=vec2(x,(asin(d.y)-(${LOW.toFixed(2)}))/${(HIGH-LOW).toFixed(2)});
   vec3 c=textureLod(uSky,at,0.).rgb;${grain}gl_FragColor=vec4(c*c,1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=grain*1.6;}`}),-30);

 // Stars, more of them along the river of gas. A few are large enough to have a colour.
 {const N=lite?1300:3800,p=new Float32Array(N*3),a=new Float32Array(N*3);let s=23;const r=()=>(s=s*16807%2147483647)/2147483647,n=new T.Vector3(.34,.86,-.30).normalize(),v=new T.Vector3();
  for(let i=0;i<N;i++){do{const az=r()*6.2832,y=Math.sin(LOW)+(Math.sin(HIGH)-Math.sin(LOW))*r(),k=Math.sqrt(1-y*y);v.set(Math.sin(az)*k,y,Math.cos(az)*k)}while(r()>.34+.66*Math.exp(-(((v.dot(n)+.16)/.26)**2)));
   v.multiplyScalar(90).toArray(p,i*3);a.set([r()**9,r(),r()],i*3)}
  const g=own(new T.BufferGeometry());g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aStar',new T.BufferAttribute(a,3));
  const o=new T.Points(g,shade({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:shared,
   vertexShader:`uniform float uPx,uTime;attribute vec3 aStar;varying vec3 vC;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);float px=uPx*(.00095+.0026*aStar.x);gl_PointSize=max(px,1.5)*1.6;
    vC=mix(vec3(.62,.86,.92),vec3(1.,.80,.56),aStar.y)*(.10+.42*aStar.z*aStar.z+1.1*aStar.x)*(.86+.14*sin(uTime*(.5+aStar.y)+aStar.z*40.));}`,
   fragmentShader:`varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*pow(max(0.,1.-d),1.8)*1.5,1.);
    #include <colorspace_fragment>
   }`}));o.renderOrder=-29;o.frustumCulled=false;sky.add(o)}

 // The disc and its grains
 const plane=new T.PlaneGeometry(2*REACH,2*REACH);plane.rotateX(-Math.PI/2);
 const spin=new T.Group();floor.add(spin);
 add(spin,plane,shade({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uDisc:{value:paint(disc,lite?1024:2048,lite?1024:2048,T.ClampToEdgeWrapping)},...shared},
  vertexShader:'varying vec2 vUv;varying float vFar;varying vec4 vClip;void main(){vUv=uv;vec4 m=modelViewMatrix*vec4(position,1.);vFar=-m.z;gl_Position=projectionMatrix*m;vClip=gl_Position;}',
  fragmentShader:`uniform sampler2D uDisc;uniform float uFloor,uHush;uniform vec4 uQuiet;varying vec2 vUv;varying float vFar;varying vec4 vClip;void main(){vec3 c=texture2D(uDisc,vUv).rgb;c*=c;
   float quiet=1.-uHush*.6*smoothstep(uQuiet.z,uQuiet.w,dot(vClip.xy/vClip.w,uQuiet.xy));${grain}
   gl_FragColor=vec4(c*uFloor*smoothstep(4.,16.,vFar)*(1.-.55*smoothstep(50.,125.,vFar))*quiet,1.);
   #include <colorspace_fragment>
   gl_FragColor.rgb+=grain*1.6*step(.003,c.g);}`}),-20);
 {const N=lite?9000:34000,p=new Float32Array(N*3),a=new Float32Array(N*2);let s=41;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<N;i++){const d=.05+.72*r()**1.25,arm=(Math.floor(r()*2)*Math.PI)+(r()+r()+r()-1.5)*.95-Math.log(d)*3.1;p.set([Math.cos(arm)*d*REACH,(r()+r()-1)*1.1*(.4+d),-Math.sin(arm)*d*REACH],i*3);a.set([r()**8,d],i*2)}
  const g=own(new T.BufferGeometry());g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('aGrain',new T.BufferAttribute(a,2));
  const o=new T.Points(g,shade({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:shared,
   vertexShader:`uniform float uPx,uFloor,uHush;uniform vec4 uQuiet;attribute vec2 aGrain;varying vec3 vC;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;float px=uPx*(.028+.07*aGrain.x)/-m.z,show=max(px,1.3);gl_PointSize=show;
    float quiet=1.-uHush*.8*smoothstep(uQuiet.z,uQuiet.w,dot(gl_Position.xy/gl_Position.w,uQuiet.xy));
    vC=mix(vec3(1.,.76,.46),vec3(.42,.78,.74),smoothstep(.16,.6,aGrain.y))*min(1.,px*px/(show*show))*(.5+1.2*aGrain.x)*uFloor*smoothstep(6.,20.,-m.z)*(1.-.6*smoothstep(40.,110.,-m.z))*quiet;}`,
   fragmentShader:`varying vec3 vC;void main(){gl_FragColor=vec4(vC*smoothstep(1.,.2,length(gl_PointCoord-.5)*2.),1.);
    #include <colorspace_fragment>
   }`}));o.renderOrder=-19;o.frustumCulled=false;spin.add(o)}

 // Landmarks. Each has a place in the sky; it comes into view near one project and passes slowly.
 const raw=c=>{const k=new T.Color(c).convertLinearToSRGB();return new T.Vector3(k.r,k.g,k.b)},vals=o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,{value:Array.isArray(x)?new T.Vector3(...x):x}]));
 const vessel=new T.Group(),SIZE=5.4;sky.add(vessel);
 {const spec={ship:{view:{position:[0,0,0],scale:SIZE,moon:[-.86,.02,.3]},moon:{radius:.15},period:96,glide:.022,hazeAmount:.16,light:[-.8,.3,.52]}},s=buildShip(spec,'view'),g=own(new T.BufferGeometry());
  for(const [k,x,n] of [['position',s.position,3],['aNormal',s.normal,3],['aLocal',s.local,3],['aGlow',s.glow,1],['aMove',s.move,1]])g.setAttribute(k,new T.BufferAttribute(x,n));
  // Both draw over the sky and under everything else, so they carry no depth into the scene.
  const far={glslVersion:T.GLSL3,depthTest:true,depthWrite:true};
  add(vessel,g,shade({...far,vertexShader:shipVertex,fragmentShader:shipFragment,uniforms:{uTime:shared.uTime,uStone:{value:raw(0x6a776e)},uWindow:{value:raw(0xe3b878)},uHaze:{value:raw(0x17382f)},uShift:{value:new T.Vector3()},...vals(shipUniforms(spec,s))}}),-26);
  add(vessel,new T.PlaneGeometry(2,2),shade({...far,transparent:true,vertexShader:moonVertex,fragmentShader:moonFragment,uniforms:{uLit:{value:raw(0xa89f88)},uDark:{value:raw(0x101c18)},...vals(moonUniforms(spec,s))}}),-25)}
 // A dark world with the light behind its shoulder. It is painted once too, since it always shows the same face.
 const world=add(sky,new T.PlaneGeometry(2,2),shade({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{uWorld:{value:paint(planet,lite?512:1024,lite?512:1024,T.ClampToEdgeWrapping)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D uWorld;varying vec2 vUv;void main(){vec4 c=texture2D(uWorld,vUv);gl_FragColor=vec4(c.rgb*c.rgb,c.a);
   #include <colorspace_fragment>
  }`}),-27);

 const v=new T.Vector3(),stand=(o,az,tx,ty,far)=>{v.set(-Math.sin(az)+tx*Math.cos(az),ty,-Math.cos(az)-tx*Math.sin(az)).multiplyScalar(far);o.position.copy(v);o.rotation.set(0,az,0)};
 return {
  /** spots: for each landmark the camera's angle when it should be in view, how far right and up of straight ahead, and its size */
  place({ship:[a,x,y,k],planet:[b,z,w,s]}){stand(vessel,a*(1-FOLLOW),x,y,FAR/k);stand(world,b*(1-FOLLOW),z,w,FAR);world.scale.setScalar(FAR*s*1.35)},
  pose(camera,angle){sky.position.copy(camera.position);sky.rotation.y=angle*FOLLOW;spin.rotation.y=shared.uTime.value*.006},
  dispose(){keep.forEach(o=>o.dispose())}};
}

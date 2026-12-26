// Surfaces for the spiral: stone, marble, brass, iron, asphalt, painted steel, slate, oak and copper ore.
// Each is drawn once by the graphics chip into two small repeating pictures (colour and polish; relief, height and metal),
// so there is nothing to download, and then laid on an object from three sides, so no object needs its own mapping.
import * as T from '../space/three.js';

const KINDS=['stone','marble','brass','iron','asphalt','paint','slate','oak','copper'];
const bake=`
precision highp float;varying vec2 vUv;uniform int kind,pass;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p,vec2 r){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h2(mod(i,r)),h2(mod(i+vec2(1,0),r)),f.x),mix(h2(mod(i+vec2(0,1),r)),h2(mod(i+vec2(1,1),r)),f.x),f.y);}
float fb(vec2 u,vec2 r){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(u*r+float(i)*7.,r);r*=2.;a*=.5;}return s/.97;}
float ridge(vec2 u,vec2 r){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*(1.-abs(vn(u*r+float(i)*3.,r)*2.-1.));r*=2.;a*=.5;}return s/.94;}
// x: distance to the nearest grain, y: gap to the next one, z: which grain
vec3 cells(vec2 u,float r){vec2 p=u*r,i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,r),o=vec2(h2(c),h2(c+71.));float d=length(g+o-f);if(d<a){b=a;a=d;id=h2(c+13.);}else if(d<b)b=d;}
 return vec3(a,b-a,id);}
void surf(vec2 u,out vec3 c,out float h,out float ro,out float me){
 float big=fb(u,vec2(3)),mid=fb(u,vec2(9)),fine=fb(u,vec2(48));me=0.;
 if(kind==0){ // weathered grey stone: beds, pits, a few cracks, pale crust
  float bed=fb(u+vec2(0,big*.12),vec2(2,22)),crack=smoothstep(.93,.985,ridge(u+big*.08,vec2(3))),pit=smoothstep(.3,.1,cells(u+mid*.02,30.).x)*smoothstep(.45,.75,vn(u*7.,vec2(7)));
  float crust=smoothstep(.56,.72,fb(u+.37,vec2(5)))*smoothstep(.35,.6,fine);
  h=.35*bed+.3*mid+.22*fine+.15*crust-.4*crack-.2*pit+.1;
  c=mix(vec3(.075,.074,.066),vec3(.20,.19,.165),bed*.5+mid*.35+fine*.25);c=mix(c,vec3(.31,.29,.235),crust*.45);c*=1.-.65*crack-.4*pit;c=mix(c,vec3(.16,.105,.06),smoothstep(.55,.75,fb(u+.7,vec2(4)))*.3);ro=.8-.18*bed+.1*crust;}
 else if(kind==1){ // cream travertine: soft beds, long pores, a warm vein
  float bed=fb(u+vec2(0,big*.09),vec2(2,14)),v=smoothstep(.86,.98,ridge(u*vec2(1)+vec2(mid*.1,big*.16),vec2(2,3)));
  float pore=smoothstep(.66,.78,fb(u+vec2(0,big*.05),vec2(16,70)))*smoothstep(.5,.75,fb(u+.2,vec2(3,9)));
  h=.5+.14*bed+.1*fine-.38*pore-.08*v;
  c=mix(vec3(.56,.49,.38),vec3(.80,.755,.65),bed*.8+fine*.25);c=mix(c,vec3(.47,.31,.17),v*.6);c*=1.-.5*pore;ro=.5+.3*pore+.12*fine;}
 else if(kind==2){ // old brass: brushed, hammered, green where the damp sits
  float brush=fb(u,vec2(3,150)),dent=cells(u,9.).x,old=smoothstep(.36,.78,fb(u+.1,vec2(4))*.65+fine*.35),green=smoothstep(.63,.80,fb(u+.53,vec2(6))*.75+fine*.25);
  h=.5+.12*brush+.16*dent-.12*old+.16*green*fine;
  c=mix(vec3(.80,.50,.20),vec3(.98,.70,.36),brush);c=mix(c,vec3(.34,.20,.095),old*.7);c=mix(c,vec3(.12,.27,.215),green*.65);ro=.24+.2*brush+.3*old+.42*green;me=1.-.9*green;}
 else if(kind==3){ // cast iron: sand-cast skin, rust that has begun to run
  vec3 g=cells(u,40.);float rust=smoothstep(.47,.66,fb(u+.21,vec2(4,3))*.72+fine*.28),run=smoothstep(.5,.75,fb(u,vec2(26,3)))*smoothstep(.4,.6,big);rust=max(rust,run*.75);
  h=.4+.26*(1.-g.x)+.2*mid+rust*(.3*fine-.05);
  c=mix(vec3(.045,.052,.055),vec3(.11,.118,.12),mid);c=mix(c,mix(vec3(.20,.062,.02),vec3(.46,.18,.055),fine),rust);ro=.44+.12*fine+.4*rust;me=.85*(1.-rust);}
 else if(kind==4){ // asphalt cut through: stones of several colours in tar
  vec3 g=cells(u,20.),s=cells(u+.31,52.);float big1=smoothstep(.06,.16,g.y)*step(.35,g.z),small=smoothstep(.08,.2,s.y)*step(.5,s.z);
  vec3 a=mix(vec3(.17,.165,.15),vec3(.44,.40,.33),fract(g.z*7.3));a=mix(a,vec3(.33,.16,.10),step(.86,fract(g.z*13.7)));
  c=vec3(.026,.028,.03)+.02*fine;c=mix(c,vec3(.24,.235,.21)*(.6+s.z*.6),small);c=mix(c,a*(.7+.5*fine),big1);
  h=.2+.25*fine+.3*small+.42*big1;ro=mix(.62,.86,max(big1,small));}
 else if(kind==5){ // painted steel: chalky paint, chips to primer and metal, rust running from them
  float chipN=fb(u+.13,vec2(11))*.62+fb(u,vec2(34))*.38,chip=smoothstep(.665,.68,chipN),rim=smoothstep(.625,.675,chipN)-chip;
  float run=smoothstep(.52,.8,fb(u,vec2(38,2)))*smoothstep(.42,.62,fb(u+.4,vec2(4,3))),scr=smoothstep(.975,.995,ridge(u+vec2(big*.2,0),vec2(2,5)));
  h=.6+.05*fine-.34*chip+.08*rim-.12*scr;
  c=mix(vec3(.62,.575,.48),vec3(.80,.765,.67),mid*.7+.3*fine);c=mix(c,vec3(.36,.17,.07),run*.5+rim*.65);c=mix(c,mix(vec3(.13,.12,.11),vec3(.30,.115,.045),fine*1.1),chip);c*=1.-.35*scr;ro=.5+.14*mid+.25*run;me=.55*chip;}
 else if(kind==6){ // split slate: thin sheets with stepped edges, chalk left behind
  float l=fb(u+vec2(mid*.05,0),vec2(4,6))*9.,sheet=(floor(l)+smoothstep(.0,.16,fract(l)))/9.,chalk=smoothstep(.5,.85,fb(u,vec2(5,2)))*smoothstep(.35,.7,fb(u+.6,vec2(60,8)));
  h=sheet*1.1+.12*fine;
  c=mix(vec3(.028,.036,.042),vec3(.085,.10,.11),fine*.5+fract(sheet*3.7)*.6);c=mix(c,vec3(.13,.09,.07),smoothstep(.6,.75,fb(u+.8,vec2(3)))*.5);c=mix(c,vec3(.52,.54,.52),chalk*.3);ro=.5+.2*fine+.25*chalk;}
 else if(kind==7){ // oak, grain upward
  float warp=fb(u,vec2(3,2))*.16,g=fract((u.x+warp)*9.+.6*vn(u*vec2(4,3),vec2(4,3))),ring=smoothstep(0.,.75,g)*smoothstep(1.,.86,g),pore=smoothstep(.62,.8,fb(u+vec2(warp*.2,0),vec2(110,5))),fleck=smoothstep(.7,.8,fb(u,vec2(40,9)));
  h=.55+.12*ring-.42*pore*(.4+ring*.6)+.06*fine;
  c=mix(vec3(.17,.085,.036),vec3(.42,.245,.115),1.-ring*.75);c=mix(c,vec3(.50,.33,.17),fleck*.35);c*=(1.-.55*pore)*(.8+.4*mid);ro=.56+.2*pore;}
 else{ // copper ore: green and blue crust on red metal
  vec3 g=cells(u+mid*.03,13.);float crust=smoothstep(.36,.58,mid),blue=smoothstep(.55,.7,fb(u+.3,vec2(6)));
  h=.3*g.x+.4*mid+.3*fine;c=mix(vec3(.42,.17,.085),mix(vec3(.05,.27,.19),vec3(.05,.17,.33),blue),crust);c*=.55+.8*fine;ro=.42+.4*crust;me=.8*(1.-crust);}
}
void main(){vec3 c;float h,ro,me;surf(vUv,c,h,ro,me);
 if(pass==0){gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),clamp(ro,0.,1.));return;}
 vec3 d;float hx,hy,x1,x2;const float e=1./512.;surf(vUv+vec2(e,0),d,hx,x1,x2);surf(vUv+vec2(0,e),d,hy,x1,x2);
 vec2 n=clamp((h-vec2(hx,hy))*9.,-1.,1.);gl_FragColor=vec4(n*.5+.5,clamp(h,0.,1.),me);}
`;

/** Draws every surface once. */
export function surfaces(renderer,size=512){
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),scene=new T.Scene(),made={},targets=[];
 const m=new T.ShaderMaterial({uniforms:{kind:{value:0},pass:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:bake,depthTest:false,depthWrite:false,blending:T.NoBlending});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),m);quad.frustumCulled=false;scene.add(quad);
 const tone=renderer.toneMapping;renderer.toneMapping=T.NoToneMapping;
 KINDS.forEach((name,k)=>{made[name]=[0,1].map(pass=>{
  const t=new T.WebGLRenderTarget(size,size,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:4});
  m.uniforms.kind.value=k;m.uniforms.pass.value=pass;renderer.setRenderTarget(t);renderer.render(scene,cam);targets.push(t);return t.texture})});
 renderer.setRenderTarget(null);renderer.toneMapping=tone;quad.geometry.dispose();m.dispose();
 return {made,dispose:()=>targets.forEach(t=>t.dispose())};
}

/** Lays one surface on a standard material. scale: repeats per unit.  *  relief: how deep it looks. edge: how much worked edges are rubbed bright. inner: shared light from the core of the spine. */
export function clad(material,[look,relief],{scale=1,depth=1,edge=.6,inner=null}={}){
 material.onBeforeCompile=s=>{
  s.uniforms.uLook={value:look};s.uniforms.uRelief={value:relief};s.uniforms.uClad={value:new T.Vector3(scale,depth,edge)};if(inner)Object.assign(s.uniforms,inner);
  s.vertexShader='attribute float edge;varying vec3 vOwn,vWay,vShift;varying float vEdge,vHigh;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vOwn=position;vWay=normal;vEdge=edge;vec4 there=vec4(position,1.);
#ifdef USE_INSTANCING
there=instanceMatrix*there;${inner?'':'vOwn=there.xyz;vWay=mat3(instanceMatrix)*normal;'}
#endif
vHigh=(modelMatrix*there).y;
vShift=fract(modelMatrix[3].xyz*vec3(1.73,2.31,1.19));`);
  s.fragmentShader=`uniform sampler2D uLook,uRelief;uniform vec3 uClad;uniform mat3 normalMatrix;varying vec3 vOwn,vWay,vShift;varying float vEdge,vHigh;${inner?'uniform float uTime,uCore;':''}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
vec3 way=normalize(vWay),side=pow(abs(way),vec3(5.));side/=side.x+side.y+side.z;
vec3 at=vOwn*uClad.x+vShift;
vec4 look=texture2D(uLook,at.zy)*side.x+texture2D(uLook,at.xz)*side.y+texture2D(uLook,at.xy)*side.z;
vec4 rx=texture2D(uRelief,at.zy),ry=texture2D(uRelief,at.xz),rz=texture2D(uRelief,at.xy),relief=rx*side.x+ry*side.y+rz*side.z;
float worn=clamp(vEdge*uClad.z*(.35+1.1*relief.z),0.,1.);
diffuseColor.rgb*=look.rgb*look.rgb*(.62+.62*smoothstep(.12,.7,relief.z))*(1.+worn*1.1);`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness*look.a-worn*.16,.14,1.);')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=clamp(relief.a+metalness,0.,1.);')
  .replace('#include <normal_fragment_maps>',`{vec2 a=(rx.xy*2.-1.)*side.x*uClad.y,b=(ry.xy*2.-1.)*side.y*uClad.y,c=(rz.xy*2.-1.)*side.z*uClad.y;
vec3 bent=way+vec3(0.,a.y,a.x)+vec3(b.x,0.,b.y)+vec3(c.x,c.y,0.);
normal=normalize(normalMatrix*bent)*(gl_FrontFacing?1.:-1.);}`)
  .replace('#include <emissivemap_fragment>',inner?`#include <emissivemap_fragment>
{float r=length(vOwn.xz),beat=.78+.22*sin(vHigh*1.7+uTime*.8)+.5*pow(.5+.5*sin(vHigh*.42+uTime*.55),14.);
totalEmissiveRadiance+=vec3(.50,.90,.84)*exp(-max(r-.045,0.)*13.)*(.35+.65*abs(way.y))*(.5+.8*relief.z)*uCore*beat;}`:'#include <emissivemap_fragment>');
 };
 material.customProgramCacheKey=()=>'clad'+!!inner;
 return material;
}

/** Clear, faintly green glass: seen through face on, bright and mirror-like at its edges. water: fills it below this height. */
export function glass([,relief],water){
 const m=new T.MeshStandardMaterial({color:0x9fd2c6,roughness:.07,metalness:0,transparent:true,opacity:1,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.6});
 m.onBeforeCompile=s=>{s.uniforms.uRelief={value:relief};s.uniforms.uWater={value:water??-9};
  s.vertexShader='varying vec3 vOwn,vWay;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOwn=position;vWay=normal;');
  s.fragmentShader='uniform sampler2D uRelief;uniform float uWater;varying vec3 vOwn,vWay;\n'+s.fragmentShader
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec4 seed=texture2D(uRelief,vOwn.xy*.8+vOwn.zy*.8);normal=normalize(normal+vec3(seed.xy*2.-1.,0.)*.07);')
   .replace('#include <opaque_fragment>',`float face=1.-abs(dot(normalize(vViewPosition),normal)),rim=pow(face,2.6),wet=smoothstep(uWater+.006,uWater-.006,vOwn.y);
float ripple=pow(.5+.5*sin(vOwn.x*19.+vOwn.y*11.+seed.z*7.),6.)*.5+pow(.5+.5*sin(vOwn.z*23.-vOwn.y*7.+seed.x*6.),8.)*.5;
outgoingLight=outgoingLight*mix(vec3(.8),vec3(.22,.40,.38),wet)+(1.-wet)*vec3(.03,.085,.075)+vec3(.16,.42,.38)*rim*.8+wet*(vec3(.004,.05,.055)+vec3(.12,.34,.30)*ripple*.5);
diffuseColor.a=clamp(.10+.62*rim+.42*wet+.5*dot(outgoingLight,vec3(.3)),0.,.94);
#include <opaque_fragment>`)};
 m.customProgramCacheKey=()=>'glass';return m;
}

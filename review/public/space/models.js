import * as T from './three.js'
import {GROUPS,FULL,PAVILION,group as bodies,place} from './bodies.js'
// Everything on the orbit is made of ivory, bronze or dark bronze, chosen by how light its own colour is. Its own colours return while it is chosen.
const TONES=['#0f0c08','#49351f','#b08f5c','#f7f1e3'].map(h=>new T.Color(h)),AT=[0,.09,.30,.62]
const luma=c=>.2126*c.r+.7152*c.g+.0722*c.b
// Each sculpture uses the whole range, from its darkest part to its lightest, so its parts stand clear of each other.
const spread=all=>{const s=all.map(c=>Math.sqrt(luma(c))),a=Math.min(...s),b=Math.max(...s);return c=>{const l=luma(c);return b-a<.05?l:.25*l+.75*(.23+.58*(Math.sqrt(l)-a)/(b-a))**2}}
const tone=(c,l=luma(c))=>{let i=0;while(i<2&&l>AT[i+1])i++;return c.clone().lerp(TONES[i].clone().lerp(TONES[i+1],Math.min(1,(l-AT[i])/(AT[i+1]-AT[i]))),.99)}
export async function model(id){
 const b=await (await fetch('/space/'+id+'.glb')).arrayBuffer(),n=new DataView(b).getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n)))
 function attr(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],A=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array})[a.componentType];if(v.byteStride||a.sparse)throw Error('Unsupported accessor');return new A(b,28+n+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))}
 const buckets=new Map(),group=new T.Group()
 function visit(i,parent){
 const node=j.nodes[i],local=new T.Object3D()
 if(node.matrix)local.matrix.fromArray(node.matrix);else{if(node.translation)local.position.fromArray(node.translation);if(node.rotation)local.quaternion.fromArray(node.rotation);if(node.scale)local.scale.fromArray(node.scale);local.updateMatrix()}
 const m=parent.clone().multiply(local.matrix)
 for(const p of j.meshes[node.mesh]?.primitives||[]){
 const a=p.attributes,g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(attr(a.POSITION),3));g.setAttribute('normal',new T.BufferAttribute(attr(a.NORMAL),3));g.applyMatrix4(m)
 let v=buckets.get(p.material);if(!v){v={p:[],n:[],i:[]};buckets.set(p.material,v)}
 const offset=v.p.length/3
 for(const x of g.attributes.position.array)v.p.push(x)
 for(const x of g.attributes.normal.array)v.n.push(x)
 for(const x of attr(p.indices))v.i.push(x+offset)
 }
 for(const c of node.children||[])visit(c,m)
 }
 for(const i of j.scenes[j.scene||0].nodes)visit(i,new T.Matrix4())
 for(const [k,v] of buckets){
 const level=spread(j.materials.map(m=>new T.Color().fromArray(m.pbrMetallicRoughness.baseColorFactor||[1,1,1]))),g=new T.BufferGeometry(),p=j.materials[k].pbrMetallicRoughness
 g.setAttribute('position',new T.Float32BufferAttribute(v.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(v.n,3));g.setIndex(v.i)
 const color=new T.Color().fromArray(p.baseColorFactor||[1,1,1])
 const lit=j.materials[k].emissiveFactor?new T.Color().fromArray(j.materials[k].emissiveFactor):color.clone().multiplyScalar(.085),own=[color,lit],shade=tone(color,level(color)),worn=[shade,j.materials[k].emissiveFactor?tone(lit):shade.clone().multiplyScalar(.085)]
 const mat=new T.MeshStandardMaterial({color:worn[0],metalness:(p.metallicFactor??1)*.75,roughness:p.roughnessFactor??1,side:T.DoubleSide,emissive:worn[1]})
 mat.userData.kind=j.materials[k].extras?.kind
 const mesh=new T.Mesh(g,mat);mesh.userData.own=v=>{mat.color.lerpColors(worn[0],own[0],v);mat.emissive.lerpColors(worn[1],own[1],v);if(mat.userData.wear)mat.userData.wear.value=v}
 group.add(mesh)
 }
 return group
}
// The light phone copy (see lighten.mjs): one mesh and one draw, its materials in a small palette.
export async function light(id){
 const r=await fetch('/space/'+id+'-s.glb');if(!r.ok)throw Error(r.status+' '+id+'-s.glb')
 const b=await r.arrayBuffer(),d=new DataView(b),n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n)))
 const {palette}=j.meshes[0].extras,[P,,,I]=j.accessors,[vertices,faces]=j.bufferViews,at=28+n+(vertices.byteOffset||0),k=palette.length
 const pos=new Int16Array(P.count*3),nor=new Int8Array(P.count*3),uv=new Float32Array(P.count*2)
 for(let i=0,o=at;i<P.count;i++,o+=vertices.byteStride){for(let c=0;c<3;c++){pos[i*3+c]=d.getInt16(o+c*2,true);nor[i*3+c]=d.getInt8(o+8+c)}uv[i*2]=(d.getUint16(o+6,true)+.5)/k;uv[i*2+1]=.5}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3,true));g.setAttribute('normal',new T.BufferAttribute(nor,3,true));g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setIndex(new T.BufferAttribute(new Uint16Array(b,28+n+(faces.byteOffset||0),I.count),1))
 const strip=(pick,space)=>{const t=new T.DataTexture(Uint8Array.from(palette.flatMap(pick),x=>Math.round(x*255)),k,1);t.colorSpace=space;t.needsUpdate=true;return t}
 // Two sets of colours, mixed in the strip itself.
 const base=palette.map(({color})=>new T.Color().fromArray(color)),level=spread(base),shade=base.map(c=>tone(c,level(c)))
 const worn=(pick,space,bare)=>{const own=palette.map(pick),t=strip((_,i)=>[...bare[i].clone().convertLinearToSRGB().toArray(),1],space);t.mix=v=>{own.forEach((c,i)=>{const m=bare[i].clone().lerp(c,v).convertLinearToSRGB().toArray();for(let q=0;q<3;q++)t.image.data[i*4+q]=Math.round(m[q]*255)});t.needsUpdate=true};return t}
 const map=worn(({color})=>new T.Color().fromArray(color),T.SRGBColorSpace,shade)
 const glow=worn(({color,glow})=>glow?new T.Color().fromArray(glow):new T.Color().fromArray(color).multiplyScalar(.085),T.SRGBColorSpace,palette.map(({glow},i)=>glow?tone(new T.Color().fromArray(glow)):shade[i].clone().multiplyScalar(.085)))
 const surface=strip(({metallic,roughness})=>[0,roughness,metallic*.75,1],T.NoColorSpace)
 if(palette[0].kind!==undefined)g.userData.kinds=Uint8Array.from({length:P.count},(_,i)=>palette[uv[i*2]*k|0].kind)
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map,metalnessMap:surface,roughnessMap:surface,metalness:1,roughness:1,side:T.DoubleSide,emissive:0xffffff,emissiveMap:glow}))
 mesh.userData.own=v=>{map.mix(v);glow.mix(v);if(mesh.material.userData.wear)mesh.material.userData.wear.value=v}
 mesh.position.fromArray(j.nodes[0].translation);mesh.scale.fromArray(j.nodes[0].scale)
 return new T.Group().add(mesh)
}
// Weather for stone and bronze: broad stains, fine pits, lighter worn edges, and green where water would sit on metal.
// It follows the sculpture's own space, so it turns with it and costs no texture.
function weather(group,size){
 group.traverse(o=>{if(!o.isMesh)return
 const m=o.material,wear=m.userData.wear={value:0};m.customProgramCacheKey=()=>'weather'+o.scale.x;m.onBeforeCompile=s=>{
 s.uniforms.uGrain={value:7/size};s.uniforms.uOwn=wear
 s.vertexShader='varying vec3 vOwn,vUp;uniform float uGrain;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvOwn=(position*SCALE+SHIFT)*uGrain;vUp=normal;'.replace('SCALE',o.scale.x.toFixed(5)).replace('SHIFT',`vec3(${o.position.toArray().map(v=>v.toFixed(5))})`))
 s.fragmentShader=`varying vec3 vOwn,vUp;uniform float uOwn;
float wh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float wn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
float broad=wn(vOwn*.9)*.6+wn(vOwn*2.3+7.)*.4,fine=wn(vOwn*9.),run=wn(vec3(vOwn.x*5.,vOwn.y*.8,vOwn.z*5.)+3.);
float pit=smoothstep(.62,.86,fine)*(.4+.6*broad),lie=smoothstep(.2,.9,vUp.y);
vec3 stone=diffuseColor.rgb*mix(vec3(.50,.47,.42),vec3(1.10,1.06,.98),smoothstep(.25,.72,broad))*(1.-.42*pit)*(1.-.30*smoothstep(.55,.9,run)*(1.-lie));
stone=mix(stone,mix(vec3(.105,.09,.065),vec3(.10,.115,.075),uOwn),.30*smoothstep(.56,.80,broad*run*1.6));
vec3 bronze=mix(diffuseColor.rgb*vec3(.62,.50,.40),diffuseColor.rgb*1.15,smoothstep(.3,.7,fine*.5+broad*.5));
float green=smoothstep(.50,.74,broad*.65+run*.35+.10*lie);bronze=mix(bronze,mix(vec3(.105,.085,.055),vec3(.085,.17,.135),uOwn),.62*green);
diffuseColor.rgb=mix(stone,bronze,smoothstep(.2,.5,metalnessFactor));
roughnessFactor=clamp(mix(roughnessFactor+.22+.12*fine,roughnessFactor+.16+.40*green,smoothstep(.2,.5,metalnessFactor)),.3,1.);metalnessFactor*=1.-.55*green;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
// The one light also catches the edges that turn away, on the side it comes from, and lifts each sculpture off the rings behind it.
float turned=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=vec3(1.,.90,.76)*.55*turned*turned*turned*(.35+.65*smoothstep(-.5,.8,normal.y-.5*normal.x))*(.4+.6*diffuseColor.rgb);`)
 }})
}
export async function pieces(){
 const small=innerWidth<760||matchMedia('(pointer:coarse) and (max-height:500px)').matches,parts=Object.values(GROUPS).flatMap(g=>g.bodies.map(b=>b.id)),ids=['socialScience','art','boat','camera','poetry','names',...parts,...(PAVILION?['action']:[])]
 // Phones, upright or on their side, get the light copies; if one is missing, its original is used.
 const load=small?id=>light(id).catch(e=>{console.warn(e);return model(id)}):model
 // The camera and the pen are Art's companions, Three names is Person's: without them the rest still appears.
 const groups=await Promise.all(ids.map(id=>['camera','poetry','names'].includes(id)?load(id).catch(e=>console.warn(id,e)):load(id)))
 for(const o of groups)if(o){const b=new T.Box3().setFromObject(o);o.position.sub(b.getCenter(new T.Vector3()));o.userData.size=Math.max(...b.getSize(new T.Vector3()).toArray())}
 const of=id=>groups[ids.indexOf(id)]
 for(const id of ['action','socialScience',...parts])if(id!=='philosophy'&&of(id))weather(of(id),1)
 return id=>({satellites})=>{
 for(const [id,s] of Object.entries(satellites)){const o=of(id==='photography'?'camera':id);if(o)s.add(o)}
 const set=bodies(id)
 if(set){
 // The small copy keeps the same places as the grains in the center, and moves with them.
 const object=new T.Group(),at=[],made=set.bodies.map(b=>{const outer=new T.Group(),inner=new T.Group();inner.rotation.set(...b.view,0);inner.add(of(b.id));outer.add(inner);object.add(outer);return {outer,inner,size:of(b.id).userData.size}})
 const frame=({seconds})=>place(set,seconds,at).forEach((b,k)=>{const o=made[k].outer;o.position.set(b.x,b.y,b.z);o.rotation.y=b.yaw;o.scale.setScalar(1.25*b.s*FULL/made[k].size)})
 frame({seconds:0})
 return {object,frame,span:1.15,bodies:made}
 }
 return {object:of(id==='practice'?'action':id==='journey'?'boat':id)}
 }
}

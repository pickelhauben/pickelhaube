import * as T from './three.js'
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
 const g=new T.BufferGeometry(),p=j.materials[k].pbrMetallicRoughness
 g.setAttribute('position',new T.Float32BufferAttribute(v.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(v.n,3));g.setIndex(v.i)
 const color=new T.Color().fromArray(p.baseColorFactor||[1,1,1])
 const mat=new T.MeshStandardMaterial({color,metalness:(p.metallicFactor??1)*.75,roughness:p.roughnessFactor??1,side:T.DoubleSide,emissive:j.materials[k].emissiveFactor?new T.Color().fromArray(j.materials[k].emissiveFactor):color.clone().multiplyScalar(.085)})
 group.add(new T.Mesh(g,mat))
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
 const map=strip(({color})=>[...new T.Color().fromArray(color).convertLinearToSRGB().toArray(),1],T.SRGBColorSpace)
 const glow=strip(({color,glow})=>[...(glow?new T.Color().fromArray(glow):new T.Color().fromArray(color).multiplyScalar(.085)).convertLinearToSRGB().toArray(),1],T.SRGBColorSpace)
 const surface=strip(({metallic,roughness})=>[0,roughness,metallic*.75,1],T.NoColorSpace)
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map,metalnessMap:surface,roughnessMap:surface,metalness:1,roughness:1,side:T.DoubleSide,emissive:0xffffff,emissiveMap:glow}))
 mesh.position.fromArray(j.nodes[0].translation);mesh.scale.fromArray(j.nodes[0].scale)
 return new T.Group().add(mesh)
}
export async function pieces(){
 const small=innerWidth<760||matchMedia('(pointer:coarse) and (max-height:500px)').matches,ids=['socialScience','art','journey','philosophy','camera','poetry','action']
 // Phones, upright or on their side, get the light copies; if one is missing, its original is used.
 const load=small?id=>light(id).catch(e=>{console.warn(e);return model(id)}):model
 // The camera and the poem are ornaments: without them the rest still appears.
 const groups=await Promise.all(ids.map(id=>['camera','poetry'].includes(id)?load(id).catch(e=>console.warn(id,e)):load(id)))
 // On phones a bolder, simpler Action orbits; the form in the centre is still taken from the full sculpture.
 const orbit=small&&await light('action-orbit').catch(e=>console.warn(e))
 function center(obj){const b=new T.Box3().setFromObject(obj);obj.position.sub(b.getCenter(new T.Vector3()));return Math.max(...b.getSize(new T.Vector3()).toArray())}
 const span=center(groups[1])
 return id=>({satellites})=>{
 if(id==='art')for(const [i,s] of Object.values(satellites).entries()){const obj=groups[4+i];if(!obj)continue;s.add(obj);s.scale.setScalar(span*.29/center(obj))}
 const object=groups[ids.indexOf(id)]
 return id==='action'&&orbit?{object:orbit,centre:object}:{object}
 }
}

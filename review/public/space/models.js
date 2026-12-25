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
 const mat=new T.MeshStandardMaterial({color,metalness:(p.metallicFactor??1)*.75,roughness:p.roughnessFactor??1,side:T.DoubleSide,emissive:color.clone().multiplyScalar(.085)})
 group.add(new T.Mesh(g,mat))
 }
 return group
}
export async function pieces(){
 const ids=['socialScience','art','journey','philosophy','camera','poetry']
 const groups=await Promise.all(ids.map(model))
 const badge=await new T.TextureLoader().loadAsync('/esa-emblem.png');badge.colorSpace=T.SRGBColorSpace
 const seal=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:badge,alphaTest:.45,side:T.DoubleSide}))
 function center(obj){const b=new T.Box3().setFromObject(obj);obj.position.sub(b.getCenter(new T.Vector3()));return Math.max(...b.getSize(new T.Vector3()).toArray())}
 const span=center(groups[1])
 return id=>({satellites})=>{
 if(id==='art')for(const [i,s] of Object.values(satellites).entries()){const obj=groups[4+i];s.add(obj);s.scale.setScalar(span*.29/center(obj))}
 return {object:id==='action'?seal:groups[ids.indexOf(id)]}
 }
}

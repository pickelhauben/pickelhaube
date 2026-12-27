// Makes the bodies of Worldview (History, Economics) and Practice (the emblems), and Person's boat:
// node scripts/perspective-bodies.mjs [out dir]
// Writes <id>.glb, and <id>-s.glb for phones. Philosophy keeps its own book, philosophy.glb.
// An emblem is its owner's mark, extruded from the exact outline in scripts/marks/.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {read,lighten,write} from './lighten.mjs'
const out=process.argv[2]||fileURLToPath(new URL('../review/public/space/',import.meta.url))
// colour (linear), metallic, roughness, and the kind of grain it turns into (see source.js): 34 ivory, 98 pale metal, 161 gold, 226 copper
const OWN=i=>((i&3)<<6)|((i>>2)<<3)|4 // a brand colour of source.js's OWN list
const MATERIALS={
 page:[[.70,.62,.48],0,.72,34],leather:[[.055,.13,.105],.05,.55,226],oxblood:[[.20,.035,.028],.05,.55,226],
 brass:[[.50,.32,.13],1,.3,161],gold:[[.62,.42,.18],1,.28,161],glass:[[.30,.42,.38],.1,.12,98],sand:[[.72,.50,.22],.2,.6,161],
 ember:[[.42,.10,.05],.45,.42,161],
 wood:[[.115,.052,.024],.08,.46,226],plank:[[.20,.115,.055],.05,.62,226],mat:[[.40,.27,.12],.05,.72,161],
 coat:[[.120,.118,.098],.05,.72,98],cape:[[.185,.178,.145],.05,.70,98],hair:[[.150,.082,.042],.10,.58,226],boot:[[.030,.022,.017],.10,.50,226],
 silver:[[.62,.58,.50],.9,.34,98]}
const V=(...a)=>new T.Vector3(...a)

/** Collects parts by material. */
function kit(){
 const parts=[]
 const add=(g,material,x=0,y=0,z=0,turn,parent)=>{const m=new T.Matrix4().makeTranslation(x,y,z);if(turn)m.multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn)));if(parent)m.premultiply(parent);g.applyMatrix4(m)
  const n=g.attributes.position.count;parts.push({material,position:g.attributes.position.array,normal:g.attributes.normal.array,index:g.index?g.index.array:Array.from({length:n},(_,i)=>i)})}
 const box=(w,h,d,b=.004)=>{const s=new T.Shape(),x=w/2-b,z=d/2-b;s.moveTo(-x,-z);s.lineTo(x,-z);s.lineTo(x,z);s.lineTo(-x,z);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:1});g.translate(0,0,b);g.rotateX(-Math.PI/2);return g} // stands on y = 0
 const rod=(a,b,r,k=8)=>new T.TubeGeometry(new T.LineCurve3(a,b),1,r,k)
 const bend=(p,r,n=24,k=6)=>new T.TubeGeometry(new T.CatmullRomCurve3(p),n,r,k)
 const lathe=(p,k=32)=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),k)
 // A bound volume lying flat, its rounded back toward +z: boards, page block, raised bands.
 const volume=(w,h,d,cover,y,turn)=>{const p=new T.Matrix4().makeRotationY(turn).setPosition(0,y,0),t=h*.12
  add(box(w,t,d,.005),cover,0,0,0,null,p);add(box(w,t,d,.005),cover,0,h-t,0,null,p)
  for(let i=0;i<7;i++)add(box(w-.045,(h-2*t)/7*.72,d-.03,.001),'page',0,t+(h-2*t)*(i+.14)/7,-.008,null,p)
  const back=new T.Shape(),K=14;for(let i=0;i<=K;i++){const a=i/K*Math.PI-Math.PI/2;back[i?'lineTo':'moveTo'](Math.cos(a)*.045,h/2+Math.sin(a)*h/2)}back.closePath()
  const g=new T.ExtrudeGeometry(back,{depth:w-.004,bevelEnabled:false});g.rotateY(-Math.PI/2);add(g,cover,w/2-.002,0,d/2-.004,null,p)
  for(const x of [-.36,-.12,.12,.36])add(bend(Array.from({length:9},(_,i)=>{const a=i/8*Math.PI-Math.PI/2;return V(x*w,h/2+Math.sin(a)*(h/2+.002),d/2-.004+Math.cos(a)*.049)}),.0075,14),'brass',0,0,0,null,p)
  for(const x of [-1,1])add(box(.036,.004,.036,.001),'brass',x*(w/2-.02),h-.001,-(d/2-.02),null,p)}
 return {parts,add,box,rod,bend,lathe,volume}
}
const BODIES={
 // A tall hourglass on one closed volume: time first, read from what was written down. The waist keeps its outline
 // apart from Philosophy's open book.
 history(){const {parts,add,rod,lathe,volume,bend}=kit()
  volume(.66,.15,.50,'oxblood',0,.10)
  add(bend([V(.17,.147,.05),V(.19,.150,.21),V(.20,.10,.275),V(.21,.0,.29)],.007,20),'gold')
  const y=.150,H=.86,R=.225,b=(r,q)=>[r*2.02,y+q*H]
  for(const [q,k] of [[0,1],[.045,.86],[.905,.86],[.945,1]])add(lathe([[0,y+q*H],[R*k-.012,y+q*H],[R*k,y+q*H+.012],[R*k,y+q*H+.030],[R*k-.012,y+q*H+.042],[0,y+q*H+.042]],44),'brass')
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.55,x=Math.cos(a)*.186,z=Math.sin(a)*.186;add(rod(V(x,y+.04,z),V(x,y+.94*H,z),.012,10),'brass')
   for(const q of [.12,.5,.88])add(new T.SphereGeometry(q===.5?.024:.018,14,10),'gold',x,y+q*H,z)}
  add(lathe([.09,.12,.17,.24,.32,.39,.44,.475,.50,.525,.56,.61,.68,.76,.83,.88,.91].map((q,i)=>b([.040,.070,.083,.082,.066,.043,.024,.011,.008,.011,.024,.043,.066,.082,.083,.070,.040][i],q)),44),'glass')
  add(lathe([b(0,.335),b(.012,.325),b(.040,.255),b(.074,.185),b(.066,.12),b(0,.10)],32),'sand');add(lathe([b(0,.515),b(.010,.52),b(.040,.60),b(.060,.66),b(0,.635)],32),'sand')
  add(rod(V(0,y+.32*H,0),V(0,y+.54*H,0),.006),'sand');return parts},
 // Supply and demand: two ribbons cross between the axes of price and quantity, and a coin marks where they agree.
 economics(){const {parts,add,box,rod}=kit()
  // the axes, square bars that end in arrowheads
  const O=-.47,bar=.044,tip=(x,y,turn)=>add(new T.ConeGeometry(.056,.13,4,1).rotateY(Math.PI/4),'brass',x,y,0,[0,0,turn])
  add(box(.95,bar,.075,.006),'brass',O+.475-bar/2,O-bar/2);add(box(bar,.95,.075,.006),'brass',O,O-bar/2)
  tip(O+.99,O,-Math.PI/2);tip(O,O+.99,0)
  // a curve as a thick band, deep enough to show its edge when the sculpture turns
  const ribbon=(f,material,z)=>{const N=40,h=.024,up=[],low=[]
   for(let i=0;i<=N;i++){const t=i/N,[x,y]=f(t),[u,v]=f(t+.001),l=Math.hypot(u-x,v-y),a=-(v-y)/l*h,b=(u-x)/l*h;up.push(new T.Vector2(x+a,y+b));low.push(new T.Vector2(x-a,y-b))}
   const g=new T.ExtrudeGeometry(new T.Shape([...low,...up.reverse()]),{depth:.11,bevelSize:.005,bevelThickness:.005,bevelSegments:1});g.translate(0,0,z-.055);add(g,material)}
  const cy=.03,curve=x=>.40*(1/(x+.72)-1/.72)
  ribbon(t=>{const x=-.36+.78*t;return [x,cy+curve(x)]},'silver',-.02);ribbon(t=>{const x=-.38+.75*t;return [x,cy+curve(-x)]},'ember',.02)
  // the coin where they meet, and the dotted lines to its price and its quantity
  const r=.086,face=.082
  add(new T.CylinderGeometry(r,r,.14,56).rotateX(Math.PI/2),'gold',0,cy,.01);add(new T.TorusGeometry(r-.011,.011,8,56),'gold',0,cy,face)
  add(new T.TorusGeometry(r*.60,.007,6,44),'gold',0,cy,face)
  for(let x=-r-.05;x>O+.05;x-=.062)add(new T.SphereGeometry(.013,10,8),'gold',x,cy,0)
  for(let y=cy-r-.05;y>O+.05;y-=.062)add(new T.SphereGeometry(.013,10,8),'gold',0,y,0)
  return parts},
 phaphor:()=>mark('phaphor',()=>['silver',.16]),
 // The seal keeps its own colours. The towers stand forward of the ring, the star forward of the towers.
 esa:()=>mark('esa',(fill,i,all)=>[fill,i===all-1?.13:i>5?.20:[.10,.14,.14,.10,.18,.17][i]+i*.001]),
 // Journey's little boat, after the ink drawing on the Journey page: a flat river boat with its low awning,
 // and the traveller standing in it with a pole. It sails toward +x.
 boat(){const {parts,add,rod,bend}=kit(),{abs,cos,sin,PI,max,min,sign}=Math
  // A surface over a grid: f(u,v) gives a point; closed in u joins the first and last column.
  const sheet=(f,nu,nv,material)=>{const p=[],x=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(...f(i/nu,j/nv))
   for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;x.push(a,b,d,a,d,c)}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(x);g.computeVertexNormals();add(g,material)}
  // A round rod whose thickness changes along its curve.
  const taper=(pts,r,material,n=16,k=6)=>{const c=new T.CatmullRomCurve3(pts),F=c.computeFrenetFrames(n);sheet((u,v)=>{const i=Math.round(v*n),q=c.getPointAt(v),a=u*2*PI,w=r(v);return q.addScaledVector(F.normals[i],w*cos(a)).addScaledVector(F.binormals[i],w*sin(a)).toArray()},k,n,material)}
  // The hull, t from the stern (-1) to the bow (1): half its width, the height of its edge and how deep it is.
  const X=t=>t*.60,wide=t=>.150*max(0,1-abs(t)**2.4)**.75+.010,edge=t=>.215*abs(t)**2.3+(t>0?.035*t*t*t:0),deep=t=>.118*max(0,1-t*t)**.6+.016
  const hull=(t,s,inset=0)=>{const a=s*PI/2,c=abs(cos(PI/2-a)),w=max(.002,wide(t)-inset),d=max(.004,deep(t)-inset);return [X(t),edge(t)-d*max(0,1-c**2.6)**.8,sign(s)*w*c]}
  sheet((u,v)=>hull(-1+2*u,1-2*v),72,22,'wood');sheet((u,v)=>hull(-1+2*u,-1+2*v,.014),72,22,'plank')
  for(const s of [-1,1]){add(bend(Array.from({length:33},(_,i)=>{const t=-1+i/16;return V(X(t),edge(t)+.003,s*wide(t))}),.0105,96,7),'brass')
   for(const q of [.62,.86])add(bend(Array.from({length:25},(_,i)=>{const t=-.93+1.86*i/24;return V(...hull(t,s*q)).add(V(0,-.001,s*.001))}),.0042,72,5),'gold')}
  for(const t of [-1,1])add(new T.SphereGeometry(.017,12,8),'brass',X(t),edge(t)+.004,0)
  for(let i=0;i<9;i++){const t=-.62+i*.155,y=edge(t)-deep(t)*.62,z=wide(t)*.70;add(rod(V(X(t),y,-z),V(X(t),y,z),.010,5),'plank')}
  for(const t of [.62,-.74])add(new T.BoxGeometry(.034,.012,2*wide(t)),'brass',X(t),edge(t)-.012,0)
  // The awning: woven mats bent over hoops, behind the traveller.
  const A=-.405,B=-.135,arch=(x,a,r=0)=>{const q=(x-A)/(B-A),h=.158+.016*sin(q*PI)+r;return V(x,.012+h*max(0,sin(a))**.9,(.142+r)*cos(a))}
  sheet((u,v)=>arch(A+(B-A)*v,PI*u).toArray(),28,12,'mat');sheet((u,v)=>arch(A+(B-A)*v,PI*(1-u),-.008).toArray(),28,4,'plank')
  for(const [q,r,m] of [[0,.0095,'brass'],[.25,.0045,'wood'],[.5,.0045,'wood'],[.75,.0045,'wood'],[1,.0095,'brass']])add(bend(Array.from({length:19},(_,i)=>arch(A+(B-A)*q,PI*i/18,.003)),r,40,6),m)
  for(const a of [.22,.36,.5,.64,.78])add(bend(Array.from({length:7},(_,i)=>arch(A+(B-A)*i/6,PI*a,.002)),.003,14,5),'wood')
  // The traveller, facing the bow. Everything is measured from where the feet stand.
  const F=.115,G=-.045,at=(x,y,z=0)=>V(F+x,G+y,z)
  for(const s of [-1,1]){taper([at(-.030+s*.022,.17,s*.024),at(-.022+s*.034,.08,s*.027),at(-.016+s*.040,.006,s*.028)],v=>.021-.006*v,'boot',10,8);add(new T.SphereGeometry(.018,10,7).scale(1.7,.62,.95),'boot',F+.0+s*.040,G+.010,s*.028)}
  // The coat falls from the shoulders and blows back in folds, longest at its lower corner.
  const coat=(top,hem,r0,r1,blow,folds,ripple,lift)=>(u,v)=>{const a=u*2*PI,back=max(0,-cos(a)),w=v**1.35,r=r0+(r1-r0)*v**.8,f=1+ripple*w*sin(a*folds+v*2.2)
   return at(-.012+cos(a)*r*f*.92-blow*back**1.25*w*(1+.10*sin(a*3+v*5)),top+(hem-top)*v+lift*back**2*w+.010*w*sin(a*folds+1),sin(a)*r*f).toArray()}
  sheet(coat(.395,.095,.036,.105,.250,7,.15,.175),84,30,'coat');sheet(coat(.415,.285,.026,.092,.085,6,.11,.040),72,12,'cape')
  for(const [f,r] of [[coat(.395,.095,.036,.105,.250,7,.15,.175),.0045],[coat(.415,.285,.026,.092,.085,6,.11,.040),.0042]])add(bend(Array.from({length:73},(_,i)=>V(...f(i/72,1))),r,144,5),'gold')
  add(new T.TorusGeometry(.026,.009,7,18).rotateX(PI/2),'cape',F-.010,G+.415,0)
  // The head, the hair in the wind and the small spike.
  add(new T.SphereGeometry(.036,18,14).scale(.92,1.16,.84),'page',F+.004,G+.468,0);add(new T.ConeGeometry(.008,.018,8).rotateZ(-PI/2),'page',F+.041,G+.464,0)
  add(new T.SphereGeometry(.040,18,12,0,2*PI,0,PI*.56).scale(1,1.08,.98).rotateZ(.42),'hair',F-.004,G+.474,0)
  for(let i=0;i<26;i++){const s=(i%7-3)/3,h=i/25,L=.13+.10*sin(i*2.3)**2,y=.506-.085*h,wave=.016*sin(i*1.3+.6)
   taper([at(-.004,y,s*.020),at(-.040,y+.004-.02*h,s*.040),at(-.045-L*.35,y-.014+wave,s*.044),at(-.045-L*.7,y-.034-wave*.9,s*.040),at(-.045-L,y-.034-.035*h+wave*.8,s*.036)],v=>.0105*(1-v**1.6)+.0012,'hair',12,5)}
  add(new T.LatheGeometry([[.017,0],[.015,.008],[.007,.013],[.0075,.022],[.0045,.030],[.001,.078]].map(q=>new T.Vector2(...q)),12),'gold',F-.004,G+.512,0)
  // One hand forward on the pole, which reaches down into the water beside the hull.
  const hand=at(.118,.292,.060);taper([at(.006,.372,.036),at(.050,.318,.066),hand],v=>.021-.009*v,'cape',10,7);add(new T.SphereGeometry(.0135,10,8),'page',hand.x,hand.y,hand.z)
  const low=V(F+.02,-.235,.200),d=hand.clone().sub(low);add(rod(low,low.clone().addScaledVector(d,1.62),.0072,7),'brass')
  // The water it leaves behind: open rings, drawn out toward the stern.
  for(const [a,b,x,r,y] of [[.52,.215,-.03,.0056,-.126],[.38,.145,.04,.0048,-.127],[.62,.285,-.05,.0040,-.129]])for(const [p,q] of [[.10,.83],[1.10,1.92]])
   add(bend(Array.from({length:25},(_,i)=>{const t=PI*(p+(q-p)*i/24);return V(x+a*cos(t),y,b*sin(t))}),r,60,5),'silver')
  return parts}
}

// Outlines of an SVG made of absolute M L Q A Z, as closed lists of points, y up.
function outlines(d){
 const all=[];let p,x=0,y=0
 for(const [,c,a] of d.matchAll(/([MLQAZ])([^MLQAZ]*)/g)){
  const n=(a.match(/-?[\d.]+(?:e-?\d+)?/g)||[]).map(Number)
  if(c==='M')all.push(p=[[x,y]=n])
  else if(c==='L')for(let i=0;i<n.length;i+=2)p.push([x,y]=[n[i],n[i+1]])
  else if(c==='Q'){for(let i=1;i<=4;i++){const t=i/4,u=1-t;p.push([u*u*x+2*u*t*n[0]+t*t*n[2],u*u*y+2*u*t*n[1]+t*t*n[3]])}[x,y]=[n[2],n[3]]}
  else if(c==='A'){const [r0,,,large,sweep,X,Y]=n,dx=(X-x)/2,dy=(Y-y)/2,h=Math.hypot(dx,dy),r=Math.max(r0,h),k=(large===sweep?-1:1)*Math.sqrt(Math.max(0,r*r-h*h))/h,cx=x+dx-k*dy*1,cy=y+dy+k*dx
   let a0=Math.atan2(y-cy,x-cx),s=Math.atan2(Y-cy,X-cx)-a0;if(sweep&&s<=0)s+=2*Math.PI;if(!sweep&&s>=0)s-=2*Math.PI
   const N=Math.max(5,Math.ceil(Math.abs(s)*12));for(let i=1;i<=N;i++)p.push([cx+r*Math.cos(a0+s*i/N),cy+r*Math.sin(a0+s*i/N)]);[x,y]=[X,Y]}
 }
 return all.map(q=>q.map(([a,b])=>new T.Vector2(a,-b)))
}
const inside=(p,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++)if(poly[i].y>p.y!==poly[j].y>p.y&&p.x<(poly[j].x-poly[i].x)*(p.y-poly[i].y)/(poly[j].y-poly[i].y)+poly[i].x)c=!c;return c}
/** Extrudes every shape of a mark. style(fill, index, count) gives its material and thickness, as a share of the mark's size. */
function mark(name,style){
 const svg=fs.readFileSync(new URL(`./marks/${name}.svg`,import.meta.url),'utf8'),[,,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number).reduce((a,v)=>[...a,v],[]),size=Math.max(w,h)
 const {parts,add}=kit(),paths=[...svg.matchAll(/<path [^>]*>/g)].map(m=>[m[0].match(/ d="([^"]+)"/)[1],m[0].match(/fill="([^"]+)"/)[1]])
 paths.forEach(([d,fill],i)=>{const [material,deep]=style(fill,i,paths.length),loops=outlines(d)
  if(material[0]==='#'&&!MATERIALS[material]){const c=new T.Color(material);MATERIALS[material]=[c.toArray().map(v=>v*.86),.35,.42,TINT[material]??98]}
  const outer=loops.filter(l=>loops.filter(o=>o!==l&&inside(l[0],o)).length%2===0)
  for(const l of outer){const s=new T.Shape(l);s.holes=loops.filter(o=>o!==l&&!outer.includes(o)&&inside(o[0],l)).map(o=>new T.Path(o))
   const b=size*.004,g=new T.ExtrudeGeometry(s,{depth:deep*size-2*b,bevelSize:b,bevelOffset:-b,bevelThickness:b,bevelSegments:1,curveSegments:4});g.translate(0,0,-deep*size/2+b);g.scale(1/size,1/size,1/size);add(g,material)}})
 return parts
}
// The star keeps its brand colours in grains; the towers and the ring are pale and copper metal, so the star leads.
const TINT={'#4fd0ff':OWN(0),'#ffd700':OWN(1),'#3f6fd6':OWN(2),'#74c06c':OWN(3),'#86c566':OWN(4),'#4aa863':OWN(3),'#3f7666':98,'#4f86cf':98,'#6a9db6':98,'#57aede':98,'#63bcc7':98}

function save(file,parts){
 const names=[...new Set(parts.map(p=>p.material))],views=[],accessors=[],chunks=[],primitives=[];let offset=0
 const put=(a,type,target)=>{const n=type==='VEC3'?3:1,acc={bufferView:views.length,componentType:a instanceof Float32Array?5126:a instanceof Uint16Array?5123:5125,count:a.length/n,type}
  if(n===3){acc.min=[1/0,1/0,1/0];acc.max=[-1/0,-1/0,-1/0];a.forEach((v,i)=>{acc.min[i%3]=Math.min(acc.min[i%3],v);acc.max[i%3]=Math.max(acc.max[i%3],v)})}
  views.push({buffer:0,byteOffset:offset,byteLength:a.byteLength,target});const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=(4-b.length%4)%4;chunks.push(b,Buffer.alloc(pad));offset+=b.length+pad;return accessors.push(acc)-1}
 names.forEach((name,material)=>{const p=[],n=[],x=[],seen=new Map()
  for(const q of parts)if(q.material===name)for(const i of q.index){const v=[0,1,2].map(k=>q.position[3*i+k]),w=[0,1,2].map(k=>q.normal[3*i+k]),key=[...v.map(a=>a.toFixed(5)),...w.map(a=>a.toFixed(2))].join();let k=seen.get(key);if(k===undefined){seen.set(key,k=p.length/3);p.push(...v);n.push(...w)}x.push(k)}
  primitives.push({attributes:{POSITION:put(new Float32Array(p),'VEC3',34962),NORMAL:put(new Float32Array(n),'VEC3',34962)},indices:put(p.length/3>65535?new Uint32Array(x):new Uint16Array(x),'SCALAR',34963),material})})
 const json=JSON.stringify({asset:{version:'2.0',generator:'perspective-bodies.mjs'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:path.basename(file,'.glb'),mesh:0}],meshes:[{primitives}],
  materials:names.map(name=>{const [c,metallicFactor,roughnessFactor,kind]=MATERIALS[name];return {name,extras:{kind},doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...c,1],metallicFactor,roughnessFactor}}}),accessors,bufferViews:views,buffers:[{byteLength:offset}]})
 const text=Buffer.from(json+' '.repeat((4-Buffer.byteLength(json)%4)%4)),head=Buffer.alloc(20),tail=Buffer.alloc(8)
 head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+text.length+offset,8);head.writeUInt32LE(text.length,12);head.write('JSON',16);tail.writeUInt32LE(offset);tail.write('BIN\0',4)
 fs.writeFileSync(file,Buffer.concat([head,text,tail,...chunks]))
}
const FLAT=new Set(['phaphor','esa']) // marks need few triangles
for(const [id,build] of Object.entries(BODIES)){
 const file=path.join(out,id+'.glb'),small=path.join(out,id+'-s.glb');save(file,build())
 const full=read(file),light=lighten(full,{triangles:FLAT.has(id)?2600:id==='boat'?9000:5000,error:.003,drop:0});write(small,light,full.materials)
 console.log(id.padEnd(10),full.M.length,'triangles',fs.statSync(file).size,'bytes; phones',light.idx.length/3,fs.statSync(small).size)
}

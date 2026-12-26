// The perspectives that hold several bodies: Worldview's three, and Practice's open cluster of emblems. The bodies orbit
// together on the ring; in the center each stands alone, one at a time.
// To add an emblem: make its model (scripts/perspective-bodies.mjs), add a line here, and its link and caption in index.html and atlas.js.
//  view: how far it leans toward the viewer and how far it is turned, in radians.
export const GROUPS={
 worldview:{turns:true,bodies:[
  {id:'philosophy',book:true,view:[.10,-.35]},
  {id:'history',view:[.26,-.45]},
  {id:'economics',view:[.14,-.24]}]},
 practice:{bodies:[
  {id:'phaphor',view:[.06,-.20]},
  {id:'esa',view:[.06,.18]}]}}
// The earlier sculpture for Practice, one pavilion, is kept (action.glb). Set this to true to show it in place of the emblems.
export const PAVILION=false
export const group=id=>id==='practice'&&PAVILION?undefined:GROUPS[id]
/** What a full-size form measures, as a share of the form's unit. */
export const FULL=.81

// Worldview: three equal masses in the one arrangement of the three-body problem that Lagrange solved exactly. At every
// moment they stand at the corners of an equal-sided triangle, which turns and breathes while each follows its own ellipse
// round the center they share.
const E=.13,A=.36,PERIOD=84,LEAN=.64,TURN=.5,SIZE=.44
const onPath=(k,r,v,out)=>{const a=v+k*2*Math.PI/3+TURN,x=r*Math.cos(a),d=r*Math.sin(a);out.x=x*1.06;out.y=d*Math.cos(LEAN)+.015;out.z=-d*Math.sin(LEAN);return out}
/** Where each body is, y up, in the form's unit; s its size against a full form, yaw a slow turn of its own. */
export function place(set,t,out=[]){
 const n=set.bodies.length
 if(set.turns){
  const m=t*2*Math.PI/PERIOD;let e=m;for(let i=0;i<5;i++)e=m+E*Math.sin(e)
  const v=2*Math.atan2(Math.sqrt(1+E)*Math.sin(e/2),Math.sqrt(1-E)*Math.cos(e/2)),r=A*(1-E*Math.cos(e))
  for(let k=0;k<n;k++){const b=onPath(k,r,v,out[k]??={});b.s=SIZE;b.yaw=.22*Math.sin(t*.19+k*2.1)}
 }else for(let k=0;k<n;k++){ // an open ring that makes room as it grows
  const a=Math.PI/2+(1-2*k)*Math.PI/n+.05*Math.sin(t*.13+k*1.7),b=out[k]??={}
  b.x=.375*Math.cos(a);b.y=.315*Math.sin(a)+.012*Math.sin(t*.31+k*2.3)+.03;b.z=.07*Math.sin(t*.17+k*1.9)
  b.s=Math.min(.56,.73*Math.sin(Math.PI/n));b.yaw=.16*Math.sin(t*.21+k*1.3)
 }
 return out
}

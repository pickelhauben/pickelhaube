// Which grains of a form may drift off: only its outer rim, never its core.
// The form is seen from the front, so its silhouette is worked out on a small
// grid, holes inside it count as solid, and depth is measured from the outline
// relative to how thick that part is. A thin spike keeps its spine this way.
const G=160,W=G+8
export const RIM=.55
export function outline(P){
 const n=P.count,v=P.array,s=P.normalized?1/30000:1,cell=new Uint16Array(n)
 let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0
 for(let i=0;i<n;i++){const x=v[3*i]*s,y=v[3*i+1]*s;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
 const k=(G-1)/Math.max(x1-x0,y1-y0),fill=new Uint16Array(W*W)
 for(let i=0;i<n;i++)fill[cell[i]=(4+Math.round((v[3*i+1]*s-y0)*k))*W+4+Math.round((v[3*i]*s-x0)*k)]++
 // Close pinholes left by uneven sampling, then flood the outside from a corner.
 let solid=Uint8Array.from(fill,c=>c>1)
 for(const grow of [1,1,0,0]){
  const from=solid;solid=from.slice()
  for(let y=1;y<W-1;y++)for(let x=1;x<W-1;x++){const c=y*W+x;if(from[c]!==grow&&[c-1,c+1,c-W,c+W].some(o=>from[o]===grow))solid[c]=grow}
 }
 const out=new Uint8Array(W*W),stack=[0];out[0]=1
 while(stack.length){const c=stack.pop(),x=c%W;for(const o of [x?c-1:-1,x<W-1?c+1:-1,c-W,c+W])if(o>=0&&o<W*W&&!out[o]&&!solid[o]){out[o]=1;stack.push(o)}}
 // Distance to the outside, in cells.
 const d=Float32Array.from(out,o=>o?0:1e6),D=Math.SQRT2
 for(let c=W+1;c<W*W-W-1;c++)if(d[c])d[c]=Math.min(d[c],d[c-1]+1,d[c-W]+1,d[c-W-1]+D,d[c-W+1]+D)
 for(let c=W*W-W-2;c>W;c--)if(d[c])d[c]=Math.min(d[c],d[c+1]+1,d[c+W]+1,d[c+W+1]+D,d[c+W-1]+D)
 // Local thickness: the largest inner circle that covers each cell.
 const thick=d.slice()
 for(let c=W+1;c<W*W-W-1;c++){
  const r=d[c]
  if(r<2||[c-1,c+1,c-W,c+W].some(o=>d[o]>r))continue
  const x=c%W,y=c/W|0,q=Math.ceil(r)
  for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++)if(i*i+j*j<r*r){const o=(y+j)*W+x+i;if(thick[o]<r)thick[o]=r}
 }
 const depth=new Float32Array(n),turn=new Float32Array(n),slim=new Float32Array(n),dir=new Float32Array(W*W),bins=new Uint32Array(4097)
 for(let y=3;y<W-3;y++)for(let x=3;x<W-3;x++){
  let gx=0,gy=0;const c=y*W+x
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const e=d[c+j*W+i];gx-=i*e;gy-=j*e}
  dir[c]=Math.hypot(gx,gy)>1e-3?Math.atan2(gy,gx):Math.atan2(y-W/2,x-W/2)
 }
 // Depth as a rank: 0 is the outermost grain, 1 the innermost.
 const key=i=>{const c=cell[i],e=thick[c]?d[c]/thick[c]:0;return Math.min(4095,(e*.96+.04*noise(i))*4096|0)}
 for(let i=0;i<n;i++){bins[key(i)+1]++;turn[i]=dir[cell[i]]+(noise(i*3+1)-.5)*1.1;slim[i]=Math.max(0,1-thick[cell[i]]/12)}
 for(let i=1;i<4097;i++)bins[i]+=bins[i-1]
 for(let i=0;i<n;i++)depth[i]=(bins[key(i)]+++.5)/n
 return {cell,depth,turn,slim,keys:new Uint16Array(n),order:new Uint32Array(2049),field:new Float32Array(W*W)}
}
function noise(i){const x=Math.imul(i+1,2654435761)>>>0;return ((x^x>>>15)>>>0)/4294967296}
// Order the rim for one seeded pattern and write each grain's place, 0 to 1.
// The first grains to go are the outermost ones around a few soft lobes; some
// grains of the rim always stay, so the outline still reads where it is loose.
// Slim parts thin out evenly instead, or a lobe would cut a bow or a spike in two.
export function rankRim(o,seed,out){
 let h=Math.imul(seed+1,1664525)+1013904223>>>0
 const rnd=()=>((h=Math.imul(h^h>>>13,1664525)+1013904223>>>0)/4294967296)
 const {cell,depth,slim,keys,order,field}=o,n=cell.length,a=seed*2.4+rnd(),b=rnd()*6.28,c=rnd()*6.28,e=rnd()*6.28
 for(let j=0;j<W;j++)for(let i=0;i<W;i++){
  const x=(i-W/2)/G,y=(j-W/2)/G
  field[j*W+i]=.5-.26*Math.cos(Math.atan2(y,x)-a)-.13*Math.sin(9*x+5*y+b)-.11*Math.sin(11*y-6*x+c+2*Math.sin(5*x+e))
 }
 order.fill(0)
 for(let i=0;i<n;i++){
  const q=depth[i],even=.26*slim[i]
  const f=q<RIM?.42*q/RIM+(.40-even)*field[cell[i]]+(.18+even)*noise(i*7+seed):1+(q-RIM)
  keys[i]=Math.min(2047,f<1?f*1536:1536+(f-1)*1024);order[keys[i]+1]++
 }
 for(let i=1;i<2049;i++)order[i]+=order[i-1]
 for(let i=0;i<n;i++)out[i]=(order[keys[i]]+++.5)/n
}

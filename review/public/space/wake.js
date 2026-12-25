// What a finger or the mouse does to the dust: it cuts a channel, the dust it pushed aside hangs there, then drifts home.
// A small grid over the form holds how far each spot is pushed and how long ago; the grains read it from a texture.
// It never changes which grains are loose from a form, only where all of them are drawn for a moment.
const N=64,R=.125,HEAL=2.6
export function wake(T){
 const dx=new Float32Array(N*N),dy=new Float32Array(N*N),heat=new Float32Array(N*N),data=new Uint16Array(N*N*4)
 const texture=new T.DataTexture(data,N,N,T.RGBAFormat,T.HalfFloatType);texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
 let last=null,live=false
 // From (x0,y0) to (x,y) in the form's own units; speed in those units per second.
 function stroke(x0,y0,x,y,speed){
  const force=Math.min(1,.22+speed*.5),lx=x-x0,ly=y-y0,ll=lx*lx+ly*ly,len=Math.sqrt(ll)||1
  const lo=v=>Math.max(0,Math.floor((v+1)*N/2)),hi=v=>Math.min(N-1,Math.ceil((v+1)*N/2))
  for(let j=lo(Math.min(y0,y)-R);j<=hi(Math.max(y0,y)+R);j++)for(let i=lo(Math.min(x0,x)-R);i<=hi(Math.max(x0,x)+R);i++){
   const cx=(i+.5)*2/N-1,cy=(j+.5)*2/N-1,t=ll?Math.max(0,Math.min(1,((cx-x0)*lx+(cy-y0)*ly)/ll)):0
   let ax=cx-x0-t*lx,ay=cy-y0-t*ly;const d=Math.hypot(ax,ay);if(d>=R)continue
   if(d<1e-4){ax=-ly/len;ay=lx/len}else{ax/=d;ay/=d}
   // Straight off the path as far as the channel's edge, and a little along with the hand.
   const near=1-d/R,out=(R-d)*(.35+.85*force),drag=near*near*.13*force
   const px=ax*out+lx/len*drag*(ll?1:0),py=ay*out+ly/len*drag*(ll?1:0),k=j*N+i,h=Math.min(1,force*(.35+near))
   const now=heat[k]*heat[k]*(3-2*heat[k])
   if(Math.hypot(px,py)*h>=Math.hypot(dx[k],dy[k])*now*.92){dx[k]+=(px-dx[k])*.75;dy[k]+=(py-dy[k])*.75}
   heat[k]=Math.max(heat[k],h)
  }
  live=true
 }
 return {texture,
  move(x,y,now){
   const p=last,dt=p?(now-p.now)/1000:1;last={x,y,now}
   if(Math.abs(x)>1.3||Math.abs(y)>1.3)return
   if(p&&dt<.3&&dt>0)stroke(p.x,p.y,x,y,Math.hypot(x-p.x,y-p.y)/dt)
  },
  lift(){last=null},
  /** Lets the dust drift home. Returns how much of the grid is disturbed, 0 to 1. */
  step(dt){
   if(!live)return 0
   let busy=0
   for(let k=0;k<N*N;k++){
    const h=heat[k]=Math.max(0,heat[k]-dt/HEAL),e=h*h*(3-2*h),o=4*k
    if(h>0)busy++
    data[o]=T.DataUtils.toHalfFloat(dx[k]*e);data[o+1]=T.DataUtils.toHalfFloat(dy[k]*e);data[o+2]=T.DataUtils.toHalfFloat(e)
   }
   texture.needsUpdate=true;live=busy>0
   return busy/(N*N)
  }}
}

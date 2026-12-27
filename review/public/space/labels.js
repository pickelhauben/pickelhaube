// Where the names of the orbiting sculptures go. A name stands under its sculpture, or over or beside it when that is clearer.
// It never enters the centre: beside the Atlas it waits at the edge of the silhouette, and it fades while its
// sculpture is behind. It also keeps off the other sculptures, the other names and the edge of the picture.
const PAD=10,FADE=380,WAIT=500
// Half the room the centre form takes, in the form's own unit. The open book is wider than the rest.
const REACH={any:[.49,.49],philosophy:[.56,.49]}
// The near edge of the spiral hangs a little lower than its middle, and its name leaves room for it; the marks and the boat are wide, not tall,
// and theirs moves up. A share of its size.
const HANG={socialScience:.085,practice:-.15,journey:-.12}
export function labels(root){
 let zone=null,last=0
 const overlap=(a,b,m)=>Math.abs(a.x-b.x)<a.half+b.half+m&&Math.abs(a.y-b.y)<(a.high+b.high)/2+m/3
 // Half the width of the silhouette at the height of a name.
 const width=(y,high)=>{const d=Math.max(0,Math.abs(y-zone.y)-high/2-PAD)/zone.h;return d<1?zone.w*(1-d**4)**.25+PAD:0}
 function spot(s,slot,w){
 const {x,y,px,box}=s.at,{half,high,side,face}=s.name,out=slot>1?(slot===2?face:-face):0,ly=out?y:y+(slot?-1:1)*(box/2+5+high/2+(slot?0:(HANG[s.id]||0)*px))
 const home=x+out*(px/2+8+half);let lx=Math.max(half+6,Math.min(w-half-6,home))
 const clear=width(ly,high),pushed=clear>0&&(lx-zone.x)*side<clear+half
 if(pushed)lx=zone.x+side*(clear+half)
 // Too far from its sculpture to belong to it, or out of the picture.
 return {x:lx,y:ly,half,high,clear,lost:(s.shown??1)<.5||Math.abs(lx-home)>(out?px*.5+20:half+px*.3)||lx-half<3||lx+half>w-3}
 }
 return {
 measure(all){for(const s of all){const t=s.link.querySelector('.tag');s.name={...s.name,tag:t,half:t.offsetWidth/2,high:t.offsetHeight}}},
 draw(all,centre,p,w,h,now){
 if(!centre?.on)return
 const [rw,rh]=REACH[centre.id]||REACH.any,to={x:centre.x,y:centre.y,w:rw*centre.unit,h:rh*centre.unit}
 if(!zone||p.paused)zone=to;else for(const k in to)zone[k]+=(to[k]-zone[k])*(k==='w'?.08:1)
 const focus=root.activeElement,taken=[],passed=(now-last)/1000;last=now
 // The title above and, while something is chosen, the caption below.
 taken.push({x:w/2,y:30,half:130,high:70});if(p.selected>=0)taken.push({x:w/2,y:h-80,half:230,high:170})
 const rank=s=>(s.moon?-100:0)+s.at.z+(s.name.shown?.6:0)
 for(const s of [...all].sort((a,b)=>rank(b)-rank(a))){
 const n=s.name;if(!n)continue
 const gone=!n.shown&&(p.paused||now-(n.since??-1e9)>FADE)
 if(gone)n.side=n.face=s.at.x<zone.x?-1:1
 const held=n.shown&&!p.paused?0:12
 const free=slot=>{const q=spot(s,slot,w);return !q.lost&&!taken.some(o=>overlap(q,o,held))&&!all.some(o=>o!==s&&Math.hypot(Math.max(0,Math.abs(o.at.x-q.x)-n.half),Math.max(0,Math.abs(o.at.y-q.y)-n.high/2))<o.at.px*.42+held/2)}
 let show=n.shown
 // A place has to stay free for a moment before a name takes it, so nothing blinks.
 if(gone){const k=[0,1,2,3].find(free);if(k===undefined||k!==n.next)n.from=now;n.next=k;show=k!==undefined&&(p.paused||!n.since||now-n.from>=WAIT);if(show)n.slot=k}
 else if(n.shown)show=free(n.slot)
 let q=spot(s,n.slot||0,w)
 // Above or below the Atlas a name crosses the middle freely, and is then on the other side.
 if(!q.clear)n.side=s.at.x<zone.x?-1:1
 // A name that would have to hurry round the silhouette fades instead, and a fading name stays where it was.
 if(n.shown&&show&&!p.paused&&Math.abs(q.x-s.at.x-n.at.away)>4+90*passed)show=false
 if(!show&&!gone)q=n.at
 // Keyboard focus always shows a name; with no room beside the centre it stands below it.
 if(focus===s.link&&!show&&focus.matches(':focus-visible')){if(q.x-n.half<3||q.x+n.half>w-3)q={...q,x:Math.max(n.half+6,Math.min(w-n.half-6,s.at.x)),y:zone.y+zone.h+PAD+n.high}}
 if(show){taken.push(q)}
 if(show!==n.shown){n.shown=show;n.since=now;n.tag.classList.toggle('gone',!show)}
 const move=`translate(-50%,-50%) translate(${(q.x-s.at.x).toFixed(1)}px,${(q.y-s.at.y).toFixed(1)}px)`
 if(n.move!==move){n.move=move;n.tag.style.transform=move}
 n.at={...q,away:q.x-s.at.x}
 }},
 get zone(){return zone}
 }
}

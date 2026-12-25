// Picks how sharp the scene is drawn from how long its frames really take. It starts in the middle, steps down
// when frames run late, and tries one step sharper again once they have been on time for a while.
const STEP=.84
export function quality(){
 let ladder=[],level=0,ceiling=0,times=[],late=0,good=0,trial=null,stuck=0,skip=0
 const q={ratio:1,share:1,level:0,levels:0,ms:0,hold:false,
  fit(w,h,dpr,lite){
   const area=w*h,most=Math.min(dpr,lite?1.75:2,Math.sqrt((lite?1.05e6:2.9e6)/area)),least=Math.min(most,lite?.72:.7,Math.sqrt((lite?2.6e5:6e5)/area))
   const start=Math.min(most,lite?1.3:1.5,Math.sqrt((lite?6e5:1.35e6)/area))
   ladder=[start];while(ladder[0]/STEP<most*.97)ladder.unshift(ladder[0]/STEP);if(most>ladder[0]*1.03)ladder.unshift(most)
   level=ladder.length-1;while(ladder.at(-1)*STEP>least)ladder.push(ladder.at(-1)*STEP)
   ceiling=0;trial=null;stuck=0;times=[];good=late=0;q.levels=ladder.length;set(level)
  },
  /** One frame's time in ms. busy: a form is changing or a page opens, so the picture keeps its size. True when it changed. */
  frame(ms,busy){
   if(q.hold||ms>400){times=[];return false}
   if(skip>0){skip--;return false}
   times.push(ms);if(times.length<45)return false
   const s=[...times].sort((a,b)=>a-b),mid=s[22],slow=s[38];times=[];q.ms=mid
   if(busy)return false
   const target=19.5
   if(trial){ // did the last step help?
    const t=trial;trial=null
    if(t.up&&(mid>target||slow>28)){ceiling=t.from;return set(t.from)}
    // A screen only shows whole beats, so a gain can take a few steps to appear. After four without any, or at the
    // bottom, the wait is not for the picture (a battery saver, say): take the sharpness back.
    if(!t.up&&mid>t.ms*.93){if(++stuck>=4||level===ladder.length-1){stuck=9;ceiling=t.home;return set(t.home)}}else stuck=0
   }
   if(mid>target||slow>34){good=0;if(stuck<9&&++late>=(stuck?1:2)&&level<ladder.length-1){late=0;const home=stuck?q.home:level;q.home=home;trial={up:false,from:level,home,ms:mid};return set(level+1)}}
   else{late=0;if(++good>=5&&level>ceiling){good=0;trial={up:true,from:level};return set(level-1)}}
   return false
  }}
 function set(i){level=i;q.level=i;skip=4;q.ratio=ladder[i];const below=i-(ladder.length-1)*.5;q.share=below>0?Math.max(.5,1-.5*below/((ladder.length-1)*.5)):1;return true}
 return q
}

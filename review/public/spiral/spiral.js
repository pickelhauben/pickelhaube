// Turns the Research sections into a spiral you travel by scrolling. The sections in the page stay the only
// source of words and links; without this script, WebGL or motion they are the page.
import {quality} from '../space/quality.js';

const root=document.documentElement,host=document.getElementById('spiral'),article=document.querySelector('article.depth');
const still=matchMedia('(prefers-reduced-motion: reduce)');
const projects=[...article.querySelectorAll('section[data-project]')].map(el=>({id:el.id,el,object:el.dataset.project,line:el.dataset.line,status:el.dataset.status,
 title:el.querySelector('h3').textContent,brief:el.querySelector('[data-brief]'),trace:el.querySelector('[data-trace]'),links:[...el.querySelectorAll('[data-links] a')]}));
const N=projects.length,two=i=>String(i+1).padStart(2,'0');
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const remember=v=>{try{v?sessionStorage.setItem('research-view',v):sessionStorage.removeItem('research-view')}catch{}};

// The way between the two views, on the plain page
const toSpiral=make('button','view','Spiral view');toSpiral.type='button';toSpiral.hidden=true;article.querySelector('.back').after(toSpiral);

let ui=null,world=null,starting=null,q=quality(),failed=false;
let u=-1,close=0,active=-2,chosen=-1,pending=-1,chosenAt=0,hover=-1,frame=0,then=0,seen=true,seg=1,range=1,W=1,H=1,settled=false,pointer=null,kept=-1,resting=false;

function dress(){
 const pin=make('div','pin'),canvas=make('canvas');canvas.setAttribute('aria-hidden','true');
 const head=make('div','top'),back=article.querySelector('.back').cloneNode(true),view=make('button','view','List view');view.type='button';view.onclick=()=>{remember('list');list(true)};head.append(back,view);
 const intro=make('div','intro');intro.append(...[...article.querySelectorAll('header > *')].map(e=>e.cloneNode(true)));
 const panels=projects.map((p,i)=>{
  const s=make('section','panel'),words=p.brief.textContent;
  // The one-line question gives way to the full text when that begins with it, or when a phone has no room for both.
  if(words.startsWith(p.line))s.classList.add('repeats');else if(words.length<200)s.classList.add('short');s.id='spiral-'+p.id;s.inert=true;
  const t=make('h3','',p.title);t.tabIndex=-1;
  const small=make('p','tag');small.append(make('span','',two(i)),make('span','',p.status));
  const more=make('div','more'),inner=make('div'),brief=make('div','brief');brief.append(...[...p.brief.childNodes].map(n=>n.cloneNode(true)));inner.append(brief);const trace=p.trace?.cloneNode(true);if(trace){trace.open=false;inner.append(trace)}
  const links=make('div','links');links.append(...p.links.map(a=>a.cloneNode(true)));inner.append(links);more.append(inner);more.inert=true;more.id='more-'+p.id;
  const open=make('button','closer','Look closer');open.type='button';open.setAttribute('aria-label','Look closer: '+p.title);open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls',more.id);open.onclick=()=>choose(i,true);
  s.append(small,t,make('p','line',p.line),open,more);return s});
 const rail=make('nav','stops');rail.setAttribute('aria-label','Projects on the spiral');const ol=make('ol');rail.append(ol);
 const stops=projects.map((p,i)=>{const li=make('li'),b=make('button');b.type='button';b.setAttribute('aria-label',p.title);b.append(make('span','name',p.title),make('i','',two(i)));b.onclick=()=>go(i,true);li.append(b);ol.append(li);return b});
 const name=make('div','name-tag');name.setAttribute('aria-hidden','true');
 pin.append(canvas,make('div','shade'),head,intro,...panels,rail,name);host.replaceChildren(pin);
 return {pin,canvas,intro,panels,stops,name};
}

// Scroll position to place on the spiral. A little time is given to each project; it runs the same both ways.
const LINGER=.72,ease=x=>{const i=Math.floor(x),f=x-i;return i+f-LINGER*Math.sin(2*Math.PI*f)/(2*Math.PI)};
const free=()=>-host.getBoundingClientRect().top/seg-1,raw=()=>Math.max(-1,Math.min(N-1,free()));
const placeOf=i=>host.getBoundingClientRect().top+scrollY+(i+1)*seg;

function measure(){
 if(!ui)return;const before=H;W=ui.pin.clientWidth;H=ui.pin.clientHeight;range=host.offsetHeight-H;seg=range/(N+.35);
 // Turning a phone or resizing a window keeps the same project in view.
 if(before>1&&before!==H&&kept>-1&&kept<N-.7)scrollTo({top:placeOf(kept),behavior:'instant'});
 if(!world)return;const lite=isLite();q.fit(W,H,devicePixelRatio||1,lite);world.resize(W,H,q.ratio);settled=false;draw(performance.now(),true);
}
const isLite=()=>Math.min(innerWidth,innerHeight)<600||(navigator.deviceMemory||8)<4;

// The dust and the light in the spine keep moving for a while after the last touch, then come to rest, so an open page costs nothing.
const drift={ms:16000,last:0,show:0};
function kick(){settled=false;drift.last=performance.now();if(!frame&&world&&seen&&!document.hidden&&root.classList.contains('spiral')){then=0;frame=requestAnimationFrame(tick)}}
function tick(t){
 frame=0;const dt=then?t-then:16.7;if(then&&q.frame(dt,!world.ready))world.sharp(q.ratio);then=t;
 const building=world.build(u),left=drift.ms-(t-drift.last),alive=left>0;
 // While only the dust moves, half the pictures are enough.
 if(resting&&alive&&t-drift.show<30){frame=requestAnimationFrame(tick);return}
 const step=Math.min(drift.show?t-drift.show:dt,64);drift.show=t;if(alive)world.flow(step*Math.min(1,left/2500));
 const moving=draw(t,false,step);resting=!moving&&!building&&settled;
 if((moving||building||alive||!settled)&&seen&&!document.hidden){settled=!moving&&!building;frame=requestAnimationFrame(tick)}else drift.show=0
}
/** One picture. Returns true while the camera has not arrived. */
function draw(t,jump,dt=16.7){
 const x=raw(),goal=ease(x);
 if(pending>=0&&Math.abs(x-pending)<.02){const i=pending;pending=-1;choose(i)}
 if(chosen>=0&&Math.abs(x-chosen)>.2)release();
 const k=jump?1:1-Math.exp(-dt/95),c=chosen>=0?1:0;
 u+=(goal-u)*k;close+=(c-close)*(jump?1:1-Math.exp(-dt/170));
 const moving=Math.abs(goal-u)>.0004||Math.abs(c-close)>.002;if(!moving){u=goal;close=c}
 words(x);world.pose(u,close);world.render();if(pointer)point();
 return moving;
}
/** Which words are on screen. They stay in one place; only their opacity changes. */
function words(x){
 const i=Math.round(x),now=x<-.66?-1:i>=0&&Math.abs(x-i)<=.29?i:-2;
 if(now===active)return;active=now;
 ui.pin.dataset.words=now===-1?'intro':now<0?'none':'project';ui.intro.classList.toggle('on',now===-1);ui.intro.inert=now!==-1;
 ui.panels.forEach((p,n)=>{p.classList.toggle('on',n===now);p.inert=n!==now});
 ui.stops.forEach((b,n)=>n===now?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
}
/** Travel to a project with the browser's own scrolling, and open its words on arrival. */
function go(i,focus){
 if(Math.abs(raw()-i)<.02)return choose(i,focus);
 release();pending=i;wantFocus=focus;scrollTo({top:placeOf(i),behavior:'smooth'});kick();
}
let wantFocus=false;
function choose(i,focus=wantFocus){
 wantFocus=false;if(Math.abs(raw()-i)>=.02)return go(i,focus);
 if(chosen!==i){release();chosen=i;chosenAt=performance.now();const p=ui.panels[i];p.classList.add('chosen');p.querySelector('.more').inert=false;p.querySelector('.closer').setAttribute('aria-expanded','true');words(i)}
 if(focus)ui.panels[i].querySelector('h3').focus({preventScroll:true});kick();
}
function release(){if(chosen<0)return;const p=ui.panels[chosen];chosen=-1;p.classList.remove('chosen');p.querySelector('.more').inert=true;p.querySelector('.closer').setAttribute('aria-expanded','false');kick()}

// Pointer: the first click or tap chooses a project, a separate second one opens its page.
const spot=e=>{const r=ui.canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
function point(){
 const i=world.pick(...pointer),n=ui.name;hover=i;ui.canvas.style.cursor=i<0?'':'pointer';
 n.classList.toggle('on',i>=0);if(i<0)return;
 n.textContent=i===chosen?'Open '+(projects[i].links[0].host===location.host?'→':'↗'):projects[i].title;
 const left=Math.max(8,Math.min(W-n.offsetWidth-8,pointer[0]+16)),topAt=Math.max(8,Math.min(H-n.offsetHeight-8,pointer[1]-40));n.style.transform=`translate(${left}px,${topAt}px)`;
}
function listen(){
 const c=ui.canvas;
 c.onpointermove=e=>{if(e.pointerType==='mouse'){pointer=spot(e);if(world&&!frame)point()}};
 c.onpointerleave=()=>{pointer=null;ui.name.classList.remove('on')};
 c.onclick=e=>{const i=world?.pick(...spot(e))??-1;if(i<0)return release();
  if(i===chosen){if(performance.now()-chosenAt>450&&e.detail<2)ui.panels[i].querySelector('.links a').click();return}
  go(i)};
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;stop();list()});
}
function stop(){cancelAnimationFrame(frame);frame=0}
/** The plain page. keep: stay with the project that was on screen. */
function list(keep){
 const at=keep&&raw()>-.5?projects[Math.round(raw())].el:article;stop();release();pending=-1;root.classList.remove('spiral');toSpiral.hidden=failed;
 if(keep){at.scrollIntoView({block:'start',behavior:'instant'});if(at===article)toSpiral.focus({preventScroll:true});else{at.tabIndex=-1;at.focus({preventScroll:true})}}
}
async function spiral(from){
 root.classList.add('spiral');if(!ui){ui=dress();listen();new ResizeObserver(measure).observe(ui.pin);new IntersectionObserver(([e])=>{seen=e.isIntersecting;seen?kick():stop()}).observe(host)}
 measure();if(from>=0)scrollTo({top:placeOf(from),behavior:'instant'});words(raw());
 try{
  await (starting??=(async()=>{const {createSpiral}=await import('./scene.js');world=createSpiral(ui.canvas,projects.map(p=>p.object),{lite:isLite(),changed:kick})})());
  u=ease(raw());world.build(u);measure();ui.pin.classList.add('drawn');kick();
 }catch(e){console.warn('Spiral not available, showing the list.',e);failed=true;list()}
}
toSpiral.onclick=()=>{remember();const i=projects.findIndex(p=>p.el.getBoundingClientRect().bottom>innerHeight*.4);spiral(scrollY<innerHeight*.6?-1:i);ui.pin.querySelector('.view').focus({preventScroll:true})};
addEventListener('scroll',()=>{if(root.classList.contains('spiral')&&ui&&H===ui.pin.clientHeight){kept=free();if(world)kick();else words(raw())}},{passive:true});
for(const e of ['wheel','touchmove'])addEventListener(e,()=>{pending=-1},{passive:true});
document.addEventListener('visibilitychange',()=>document.hidden?stop():kick());
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&chosen>=0){const b=ui.panels[chosen].querySelector('.closer');release();b.focus({preventScroll:true})}});
still.addEventListener('change',()=>{if(still.matches)list(true);toSpiral.hidden=still.matches||failed});
const named=()=>projects.findIndex(p=>'#'+p.id===location.hash);
addEventListener('hashchange',()=>{const i=named();if(i>=0&&root.classList.contains('spiral'))go(i)});

if(root.classList.contains('spiral'))spiral(named()).then(()=>{if(named()>=0&&!failed)choose(named())});
else toSpiral.hidden=still.matches||!window.WebGL2RenderingContext;
// For tests
window.__spiral={get state(){return {u,x:raw(),active,chosen,pending,ratio:q.ratio,ms:q.ms,ready:!!world?.ready,frame:!!frame,seg,layout:world?.layout,info:world&&{calls:world.info.render.calls,triangles:world.info.render.triangles}}},where:i=>world.where(i),pick:(x,y)=>world.pick(x,y),placeOf,kick,q,drift};

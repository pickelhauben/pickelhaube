// The book: pages are cut from the plain text in the page itself, so there is one copy of every poem.
{
const $=s=>document.querySelector(s),root=document.documentElement,book=$('#book'),L=$('#L'),R=$('#R'),where=$('#where');
const still=matchMedia('(prefers-reduced-motion:reduce)');
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h)e.innerHTML=h;return e};
let pages=[],at=0,open=false,busy=false,one=false,w=0,h=0,T=30,anim=0;
// each poem's own air: the light in the room, never the page
const AIR={'returns-lament':'#4d4138','land-of-the-unknown':'#33454a','an-eternal-winter':'#4b4d50','the-darkest-nights':'#2a241f','color-of-modality':'#5a4a30'};

function size(){
  const W=innerWidth,H=innerHeight-64;one=W<820||W<H*1.05;
  if(one){w=Math.min(W-26,560);h=Math.min(H-24,w*1.95)}else{h=Math.min(H-56,920);w=h*.79;if(w*2>W-72){w=(W-72)/2;h=w/.79}}
  w=one?Math.floor(w/10)*10:Math.floor(w/16)*16;h=Math.round(h);
  root.style.setProperty('--w',w+'px');root.style.setProperty('--h',h+'px');root.style.setProperty('--sq',(one?6:9)+'px');root.style.setProperty('--t',T+'px');
  root.style.setProperty('--fs',(one?Math.min(19,Math.max(16.5,w*.0485)):Math.max(17,w*.0325))+'px');
  root.classList.toggle('one',one);
}
function cut(){ // lay the text out on pages of the current size
  pages=[];const add=(c,kind,id)=>{const p=el('section','page '+kind);if(c)p.append(...c);p.dataset.id=id||'';pages.push(p);return p};
  const side=()=>one||pages.length%2?'right':'left';
  const probe=el('div','half');probe.style.visibility='hidden';book.append(probe);
  const fits=b=>b.scrollHeight<=b.clientHeight+1;
  if(!one)add(null,'end');
  add([el('h1','',$('#text h1').textContent),el('p','',$('#text .by').textContent),mark()],'titlepage');
  if(!one){const f=add([pic('pebbles','Engraving: a shore of dark stones, one distant figure at the edge of the sea.')],'plate left')}
  const cp=add([],'contents-page '+side(),'contents'),cb=el('div','body');cp.append(cb);cb.append(el('h2','contents','Contents'));const ol=el('ol');cb.append(ol);
  let part='',go=[];
  document.querySelectorAll('#text article').forEach(a=>{
    const id=a.id,img=a.querySelector('img'),title=a.querySelector('h2').textContent,named=a.dataset.part!==part;
    if(!one&&pages.length%2)add([mark()],'tail right');           // an old book's tailpiece fills an empty page
    const pl=add([pic(img.dataset.plate,img.alt)],'plate '+side()+(img.dataset.plate==='wave'?' tall':''),id);
    if(named){const li=el('li');li.append(el('h3','',a.dataset.part));ol.append(li);part=a.dataset.part;pl.append(el('p','',part))}
    go.push([title,id,pages.length]);
    // set the poem on the fewest pages, easing the type down a little if that saves a stray stanza
    const set=k=>{const out=[];let b;const fresh=first=>{const left=!one&&(pages.length+out.length)%2===0,p=el('section','page '+(left?'left':'right')+(first?' first':''));p.dataset.id=id;p.style.fontSize=`calc(var(--fs)*${k})`;b=el('div','body');p.append(b);probe.append(p);out.push(p)};
      fresh(true);const head=el('div','head');head.append(...[...a.querySelectorAll('h2,.sig,.date')].map(n=>n.cloneNode(true)));b.append(head);
      a.querySelectorAll('.stanza,.note').forEach(s=>{const c=s.cloneNode(true);b.append(c);if(!fits(b)){c.remove();fresh(false);b.append(c)}});out.forEach(p=>p.remove());return out};
    pages.push(...[1,.96,.925,.89].filter(k=>k===1||k*parseFloat(root.style.getPropertyValue('--fs'))>=15.5).map(set).reduce((m,x)=>x.length<m.length?x:m));
  });
  if(!one&&pages.length%2===0)add([mark()],'tail left');
  add([el('p','',$('#colophon').textContent)],'colophon '+side());
  if(!one&&pages.length%2)add(null,'end');
  go.forEach(([t,id,n])=>{const li=el('li'),x=el('button');x.append(el('span','',t.trim()),el('span','',String(n+(one?0:0))));x.dataset.go=id;li.append(x);ol.append(li)});
  // contents rows sit under their part
  const hs=[...ol.querySelectorAll('h3')].map(x=>x.parentNode),rows=[...ol.querySelectorAll('button')].map(x=>x.parentNode);
  hs.forEach(n=>n.remove());let pp='';document.querySelectorAll('#text article').forEach((a,i)=>{if(a.dataset.part!==pp){pp=a.dataset.part;ol.append(hs.shift())}ol.append(rows[i])});
  pages.forEach((p,i)=>{if(p.matches('.end,.titlepage,.tail,.plate,.colophon'))return;const t=p.dataset.id&&p.dataset.id!=='contents'?$('#'+p.dataset.id+' h2').textContent.trim():'';
    const f=el('p','folio');const r=el('span','run',!p.classList.contains('first')?t:'');const n=el('span','',String(i));p.classList.contains('left')?f.append(n,r):f.append(r,n);p.append(f)});
  probe.remove();
}
function pic(n,alt){const i=el('img');i.src='/poetry/plates/'+n+'.webp';i.alt=alt;i.decoding='sync';i.draggable=false;return i}
function mark(){const i=el('img');i.src='/poetry/tex/star.svg';i.alt='';return i}
const step=()=>one?1:2,blank=()=>el('section','page right');
function place(){ // the still reading state: flat, no perspective, crisp text
  L.replaceChildren(...(one?[]:[pages[at]]));R.replaceChildren(pages[at+(one?0:1)]||blank());
  const k=pages.length>2?at/(pages.length-step()):0,s=one?6:9;$('#sl').style.width=2+(s-2)*k+'px';$('#sr').style.width=2+(s-2)*(1-k)+'px';
  const id=idAt();$('#room').style.setProperty('--air',open?AIR[id]||'':'');
  const t=!open?'':id==='contents'?'Contents':AIR[id]?$('#'+id+' h2').textContent.trim():at===0?'Title page':'';
  where.textContent=t;$('#prev').disabled=!open;$('#next').disabled=open&&at>=pages.length-step();$('#next').textContent=open?'Next':'Open the book';
  root.classList.toggle('closed',!open);$('#opener').hidden=open;$('#pn').hidden=!open||at>=pages.length-step();$('#pp').hidden=!open;
  R.inert=L.inert=!open;
}
function idAt(){return pages[at]?.dataset.id||pages[at+1]?.dataset.id||''}
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function run(ms,f,done){const t0=performance.now();cancelAnimationFrame(anim);const go=n=>{const t=clamp((n-t0)/ms);f(t);if(t<1)anim=requestAnimationFrame(go);else done()};anim=requestAnimationFrame(go)}

// a sheet of paper: sixteen narrow strips, each hinged on the one before, so it bends
let sheet=null;
function makeSheet(front,back){
  const N=one?10:16,s=$('#sheet'),sw=w/N;s.replaceChildren();sheet=[];let host=s;
  for(let i=0;i<N;i++){const d=el('div','strip');d.style.width=sw+'px';d.style.left=(i?sw:0)+'px';
    const f=el('div','f'),b=el('div','b'),fc=front.cloneNode(true),bc=back.cloneNode(true);
    [fc,bc].forEach(x=>{x.inert=true;x.setAttribute('aria-hidden','true')});fc.style.left=-i*sw+'px';bc.style.left=-(w-(i+1)*sw)+'px';
    f.append(fc,el('u'));b.append(bc,el('u'));d.append(f,b);host.append(d);host=d;sheet.push({d,f:f.lastChild,b:b.lastChild})}
}
function bend(t){ // t 0 lies on the right, 1 lies on the left
  const N=sheet.length,arc=Math.sin(Math.PI*t),shade=[];let was=0;
  sheet.forEach((s,i)=>{const u=i/(N-1);let a=clamp(180*t+arc*(50*Math.cos(Math.PI*t*.9)+6)*(u-.45)-arc*12*Math.sin(Math.PI*u),0,180);
    s.d.style.transform=`rotateY(${-(a-was)}deg)`;was=a;const k=Math.sin(a*Math.PI/180);shade.push([.34*k,.36*k])});
  // carry the shading smoothly across the joins
  const mid=(i,j)=>shade[i]&&shade[i+1]?(shade[i][j]+shade[i+1][j])/2:(shade[i]||shade[i+1])[j],c=x=>`rgb(24 14 6/${x.toFixed(3)})`;
  sheet.forEach((s,i)=>{s.f.style.background=`linear-gradient(90deg,${c(mid(i-1,0))},${c(mid(i,0))})`;s.b.style.background=`linear-gradient(270deg,${c(mid(i-1,1))},${c(mid(i,1))})`});
  $('#cr').style.opacity=.75*arc*(1-t*.45);$('#cl').style.opacity=.75*arc*(.45+t*.55);
}
function clear(){$('#sheet').replaceChildren();sheet=null;$('#cr').style.opacity=$('#cl').style.opacity=0;$('#stage').style.perspective=''}
// dir 1 forward, -1 back; hold=true leaves the sheet in the hand
function lift(dir,to=at+dir*step()){
  if(to<0||to>pages.length-step()||to===at)return false;busy=true;
  const now=at,a=dir>0?now:to,b=dir>0?to:now; // a: earlier opening, b: later one
  const front=pages[a+(one?0:1)],back=one?blank():pages[b];makeSheet(front,back);
  bend(dir>0?0:1);
  if(!one)L.replaceChildren(pages[a].cloneNode(true));R.replaceChildren((pages[b+(one?0:1)]||blank()).cloneNode(true));
  return {to,dir};
}
function settle(m,from,keep,ms){const end=(m.dir>0)===keep?1:0;run(ms,t=>bend(from+(end-from)*ease(t)),()=>{if(keep)at=m.to;clear();busy=false;place();hash()})}
function turn(dir,to){if(busy)return;
  if(!open)return dir>0?openBook():0;
  if(dir<0&&at===0&&to==null)return closeBook();
  if(still.matches){const n=to??at+dir*step();if(n>=0&&n<=pages.length-step())at=n;place();hash();return}
  const m=lift(dir,to??at+dir*step());if(m)settle(m,dir>0?0:1,true,one?820:1050)}
function goto(id){const i=pages.findIndex(p=>p.dataset.id===id);if(i<0)return;const n=one?i:i-i%2;
  if(!open){at=n;return still.matches?(open=true,rest(),place()):openBook()}
  if(n!==at)turn(n>at?1:-1,n)}
// cover
function pose(k){ // 0 closed on the table, 1 open and flat to the eye
  const e=ease(clamp(k*1.15)),c=ease(clamp(k*1.25-.12));
  const rx=(one?24:34)*(1-e),rz=(one?-5:-9)*(1-e),x=one?-w/2:-w/2*(1-e),s=(one?.8:.9)+(1-(one?.8:.9))*e;
  book.style.transform=`scale(${s}) rotateX(${rx}deg) rotateZ(${rz}deg) translateX(${x}px) scaleZ(${1-e*.96})`;
  $('#cover').style.transform=`translateZ(${T}px) rotateY(${-180*c}deg)`;$('#cover').style.display='block';
  $('#RH').style.transform=`translateZ(${T-1}px)`;['#leftboard','#sl','#L'].forEach(q=>$(q).style.visibility='hidden');$('#sr').style.visibility='hidden';
  $('#e1').style.display=$('#e2').style.display='block';
  $('#shade').style.transform=one?`translate(${w/2}px,18px) scale(.5,1)`:`translate(${14+(1-e)*w/2}px,${22+10*(1-e)}px) scaleX(${.53+.47*c})`;
  $('#cr').style.opacity=.55*(1-c);
}
function rest(){ // open: drop every transform so the type is drawn flat
  book.style.transform=one?`translateX(${-w/2}px)`:'none';$('#RH').style.transform='none';$('#cover').style.display=$('#e1').style.display=$('#e2').style.display='none';
  ['#leftboard','#sl','#L','#sr'].forEach(q=>$(q).style.visibility='');$('#cr').style.opacity=0;$('#shade').style.transform=one?`translate(${w/2}px,18px) scale(.5,1)`:''}
function openBook(){if(busy||open)return;if(still.matches){open=true;rest();place();return}
  busy=true;const a0=at;$('#opener').hidden=true;if(!one)L.replaceChildren(pages[at]);R.replaceChildren(pages[at+(one?0:1)]);
  $('#inside i').className=!one&&a0?'leaf':'';
  run(1900,pose,()=>{open=true;busy=false;rest();place();hash();$('#next').focus({preventScroll:true})})}
function closeBook(){if(busy||!open)return;at=0;if(still.matches){open=false;pose(0);place();return}
  busy=true;open=false;place();$('#opener').hidden=true;$('#inside i').className='';run(1500,t=>pose(1-t),()=>{busy=false;place();hash()})}
function hash(){const id=open?idAt():'';const u=id?'#'+id:location.pathname+location.search;try{history.replaceState(null,'',u)}catch{}}
function relay(){const id=idAt(),was=open;cancelAnimationFrame(anim);busy=false;size();cut();clear();const i=was?pages.findIndex(p=>p.dataset.id===id):0;at=Math.max(0,one?i:i-i%2);was?rest():pose(0);place()}

$('#next').onclick=()=>turn(1);$('#prev').onclick=()=>turn(-1);$('#opener').onclick=openBook;
$('#toc').onclick=()=>goto('contents');$('#shut').onclick=closeBook;
book.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)goto(b.dataset.go)});
$('#asText').onclick=()=>{root.classList.add('plain');const a=open&&AIR[idAt()]?$('#'+idAt()):null;a?a.scrollIntoView():scrollTo(0,0);$('#back').focus({preventScroll:true})};
$('#back').onclick=()=>{root.classList.remove('plain');scrollTo(0,0);$('#asText').focus()};
addEventListener('keydown',e=>{if(root.classList.contains('plain')){if(e.key==='Escape')$('#back').click();return}if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key;if(k==='ArrowRight'||k==='PageDown')turn(1);else if(k==='ArrowLeft'||k==='PageUp')turn(-1);else if(k==='Home')open&&goto('contents');else if(k==='Escape')closeBook();else return;e.preventDefault()});
// pull a page by its edge, or swipe it on a touch screen
let drag=null;
function down(e,dir){if(busy||!open||e.button)return;drag={x:e.clientX,y:e.clientY,dir,m:null,t:0}}
function move(e){if(!drag)return;const dx=(drag.x-e.clientX)*drag.dir;if(!drag.m){if(dx<8||Math.abs(e.clientY-drag.y)>Math.abs(dx))return;
    if(still.matches||(drag.dir<0&&at===0))return;drag.m=lift(drag.dir);if(!drag.m){drag=null;return}drag.last=performance.now()}
  drag.t=clamp(dx/(w*(one?1.05:1.75)),.01,.99);bend(drag.dir>0?drag.t:1-drag.t)}
function up(){if(!drag)return;const d=drag;drag=null;if(!d.m)return;const quick=performance.now()-d.last<350&&d.t>.06,keep=quick||d.t>.36;settle(d.m,d.dir>0?d.t:1-d.t,keep,keep?Math.max(380,900*(1-d.t)):420);swiped=performance.now()}
let swiped=0;
[['#pn',1],['#pp',-1]].forEach(([q,d])=>{const b=$(q);b.addEventListener('pointerdown',e=>{down(e,d);b.setPointerCapture(e.pointerId)});b.onclick=()=>{if(performance.now()-swiped>500)turn(d)}});
$('#stage').addEventListener('touchstart',e=>{if(e.target.closest('.pull')||e.touches.length>1||busy||!open)return;drag={x:e.touches[0].clientX,y:e.touches[0].clientY,dir:0,m:null,t:0}},{passive:true});
$('#stage').addEventListener('touchmove',e=>{if(!drag||e.target.closest('.pull')||!getSelection().isCollapsed)return;const p=e.touches[0];if(!drag.dir){const d=drag.x-p.clientX;if(Math.abs(d)<10)return;drag.dir=d>0?1:-1}move({clientX:p.clientX,clientY:p.clientY})},{passive:true});
$('#stage').addEventListener('touchend',()=>{const d=drag;if(d&&!d.m&&d.dir&&(still.matches||(d.dir<0&&at===0))){drag=null;turn(d.dir)}else up()});
addEventListener('pointermove',e=>e.pointerType!=='touch'||e.target.closest?.('.pull')?move(e):0);addEventListener('pointerup',e=>{if(drag&&(drag.m||e.target.closest?.('.pull')))up()});addEventListener('pointercancel',up);
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(innerWidth!==size.w||Math.abs(innerHeight-size.h)>90){size.w=innerWidth;size.h=innerHeight;relay()}},120)});
addEventListener('hashchange',()=>goto(location.hash.slice(1)));
const start=()=>{size.w=innerWidth;size.h=innerHeight;size();cut();const id=location.hash.slice(1);const i=id?pages.findIndex(p=>p.dataset.id===id):-1;if(i>=0){at=one?i:i-i%2;open=true;rest()}else pose(0);place();root.classList.add('ready');
  document.querySelectorAll('#text img').forEach(i=>{const p=new Image;p.src='/poetry/plates/'+i.dataset.plate+'.webp'})};
(document.fonts?Promise.all([document.fonts.load('18px Garamond'),document.fonts.load('italic 18px Garamond')]).catch(()=>{}):Promise.resolve()).then(start);
}

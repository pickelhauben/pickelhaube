// The page's static figures are the single source of images, captions and links.
const host = document.querySelector('#volumes')
const article = document.querySelector('article.depth')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const albums = []
for(const el of article.querySelectorAll('figure[data-album]')){
  const {album:name,cloth,title,details,story}=el.dataset
  let a=albums.find(a=>a.name===name)
  if(!a)albums.push(a={name,cloth,photos:[]})
  a.photos.push({id:el.id,url:el.querySelector('a').href,image:el.querySelector('img'),title,details,story})
}
const N=albums.length,two=n=>String(n).padStart(2,'0'),counted=n=>two(n)+' photograph'+(n===1?'':'s')
const root=host.attachShadow({mode:'open'})
const $=s=>root.querySelector(s)
root.innerHTML=`
<link rel="stylesheet" href="/volumes.css">
<div id="hall">
<header><span>${two(N)} albums</span><button id="view">List view</button></header>
<div id="orbit">
<div id="ring"></div><div id="axis"><h1>Art</h1><p>${albums.reduce((n,a)=>n+a.photos.length,0)} PHOTOGRAPHS</p></div>
${albums.map(a=>`<button class="cover" aria-label="${a.name}, ${a.photos.length} photographs"><span><strong>${a.name}</strong><small>${counted(a.photos.length)}</small></span></button>`).join('\n')}
</div>
<div id="tools"><button id="plain">All photographs</button><button id="rest">Pause</button></div>
</div>
<div id="story" hidden>
<div class="reader">
<header><button id="back">← Albums</button><h2></h2><a id="original">Full image ↗</a></header>
<div class="stage"></div>
<aside id="photo-notes" aria-label="Photograph notes" hidden></aside>
<div id="meter"></div>
<nav aria-label="Photograph"><span id="caption"></span><div id="numbers"></div><button id="next">Next ↓</button></nav>
</div></div>`
const hall=$('#hall'),orbit=$('#orbit'),cards=[...root.querySelectorAll('.cover')],view=$('#view'),rest=$('#rest')
const story=$('#story'),stage=$('.stage'),reader=$('.reader'),back=$('#back')
const count=$('#numbers'),next=$('#next'),caption=$('#caption'),meter=$('#meter')
let visible=true
let angle=2.51,paused=false,list=motion.matches,selected=0,timer=0,prior=0,busy=false,hover=false,x=0,y=0,targetX=0,targetY=0
let step=0,frames=[],masks=[],queued=false,returnY=0
const staticButton=document.createElement('button')
staticButton.textContent='← Albums'
staticButton.style.cssText='padding:12px;color:var(--accent);background:var(--ink);border:1px solid var(--line-strong);cursor:pointer'
staticButton.hidden=true
article.prepend(staticButton)
const staticParts=[...article.children].filter(el=>!el.matches('.journey,.rooms'))
function staticView(id){
  stop()
  host.hidden=true
  staticButton.hidden=false
  story.hidden=true
  staticParts.forEach(el=>el.style.removeProperty('display'))
  const target=document.getElementById(id)||staticButton
  if(target!==staticButton)target.tabIndex=-1
  target.focus({preventScroll:true})
  target.scrollIntoView({block:'start'})
}
function home(returning){
  busy=false
  story.hidden=true
  host.hidden=hall.hidden=false
  staticParts.forEach(el=>el.style.display='none')
  if(returning){
    paused=true
    cards.forEach((c,i)=>c.setAttribute('aria-current',i===selected?'true':'false'))
    window.scrollTo({top:returnY,behavior:'instant'})
    cards[selected].focus({preventScroll:true})
  }
  refresh()
}
// Orbit and selection share the same transform so the spine stays aligned.
const stop=()=>{cancelAnimationFrame(timer);timer=0;prior=0}
function layout(){
  const w=orbit.clientWidth,h=orbit.clientHeight,phone=w<=760
  cards.forEach((b,i)=>{
    const a=angle+i*2*Math.PI/N,u=Math.cos(a),v=Math.sin(a)
    // A narrow screen has little room beside the centre, so there the path is squarer: a book passes the corners, not the title.
    const s=phone ? (Math.abs(u)**4+Math.abs(v)**4)**-.25 : 1
    const dx=u*s*w*(phone ? .27 : .31)+x*v,dy=v*s*h*(phone ? .27 : .267)+y*v

    const shell=b.firstChild,solid=shell.firstChild
    if(shell.dataset.size!=w+'-'+h){
      shell.dataset.size=w+'-'+h
      const side=shell.offsetWidth/2,half=side*(.11+.01*albums[i].photos.length)
      for(const [k,n] of Object.entries({side,half,rise:shell.offsetHeight/2,type:Math.max(7,half*.7)}))shell.style.setProperty('--'+k,n+'px')
    }
    const yaw=(i%2 ? -43 : 42)+Math.sin(2*a)*12+x*.5
    solid.style.transform='perspective(850px) rotateZ('+(-u*6)+'deg) rotateX('+(-17+v*5+y*.45)+'deg) rotateY('+yaw+'deg)'
    b.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) perspective(1200px) translateZ('+(v*115)+'px) scale('+(phone ? .87 : .91)+')'

    b.style.zIndex=Math.round(10+v*5)
  })
}
function tick(t){
  timer=0
  if(!visible||host.hidden||hall.hidden||list||busy||paused||hover||document.hidden)return
  angle+=Math.min(50,t-(prior||t))*.00012;prior=t
  x+=(targetX-x)*.06;y+=(targetY-y)*.06
  layout();timer=requestAnimationFrame(tick)
}
function refresh(){
  stop();hall.classList.toggle('list',list);rest.hidden=list;view.hidden=motion.matches
  view.textContent=list?'Orbit view':'List view';rest.textContent=paused?'Resume':'Pause'
  if(!list&&!hall.hidden&&!host.hidden){layout();timer=requestAnimationFrame(tick)}
}

cards.forEach((b,i)=>{

  const shell=document.createElement('div')
  shell.className='shell'
  const label=albums[i].name
  shell.innerHTML='<div class="solid" aria-hidden="true"><i class="verso">Lawrence Zhang</i><i class="binding">' + label.toUpperCase() + '　'+two(i+1)+'</i><i class="pages"></i><i class="head"></i><i class="tail"></i><i class="face"><b>'+label+'</b></i></div>'
  const cover=albums[i].photos[0].image.cloneNode()
  cover.loading='eager'
  cover.sizes='360px'
  shell.querySelector('.face').prepend(cover)
  b.prepend(shell)
  if(i>1)shell.style.setProperty('--spine',albums[i].cloth)

  b.onclick=()=>enter(i)
  b.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=true;stop()}}
  b.onpointerleave=()=>{hover=false;if(!busy)refresh()}
  b.onfocus=()=>{if(b.matches(':focus-visible')&&!list){paused=true;refresh()}}
})
orbit.onpointermove=e=>{if(e.pointerType==='mouse'){targetX=(e.clientX/innerWidth-.5)*22;targetY=(e.clientY/innerHeight-.5)*12}}
view.onclick=()=>{list=!list;refresh()}
rest.onclick=()=>{paused=!paused;refresh()}

function makeReader(i){
  stage.replaceChildren()
  count.replaceChildren()
  delete count.dataset.active
  const photos=albums[i].photos
  $('h2').textContent=albums[i].name
  story.style.height=(100+210*(photos.length-1))+'svh'
  frames=photos.map((p,j)=>{
    const f=document.createElement('figure'),img=p.image.cloneNode()
    img.loading='eager'
    if(i)f.className='water'
    f.append(img)
    if(!i&&!j){
      const title=document.createElement('h3')
      title.textContent='Desert'
      f.append(title)
    }
    stage.append(f)
    const button=document.createElement('button')
    button.textContent=two(j+1)
    button.ariaLabel=p.title
    button.onclick=()=>go(j)
    count.append(button)
    return f
  })
  // Only three masked planes exist. Reuse them for each incoming photograph.
  masks=[0,1,2].map(()=>{
    const mask=document.createElement('div'),plane=document.createElement('div')
    mask.className='mask'
    mask.setAttribute('aria-hidden','true')
    plane.className='plane'
    mask.append(plane)
    stage.append(mask)
    return {mask,plane}
  })
}
const distance=()=>story.offsetHeight-reader.offsetHeight
function go(n){
  window.scrollTo({top:scrollY+story.getBoundingClientRect().top+distance()*n/(frames.length-1),behavior:'instant'})
  draw()
}
const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(x){x=clamp(x);return x*x*(3-2*x)}
function draw(){
  queued=false
  if(story.hidden||host.hidden)return
  const p=clamp(-story.getBoundingClientRect().top/distance()),pos=p*(frames.length-1)
  const i=Math.min(frames.length-2,Math.floor(pos)),t=smooth((pos-i-.1)/.8),pulse=Math.sin(Math.PI*t)
  step=Math.round(pos)
  const photo=albums[selected].photos[step]
  meter.style.transform='scaleX('+p+')'
  caption.textContent=photo.title
  const notes=$('#photo-notes')
  if(notes.dataset.step!==String(step)||notes.dataset.album!==String(selected)){
    notes.dataset.step=step;notes.dataset.album=selected
    notes.replaceChildren()
    for(const [value,cls] of [[photo.details,'details'],[photo.story,'note']]){
      if(!value)continue
      const line=document.createElement('p');line.className=cls;line.textContent=value;notes.append(line)
    }
    notes.hidden=!notes.childElementCount
  }
  caption.style.transform='translateY('+((pos-step)*20)+'px)'
  $('#original').href=photo.url
  Array.from(count.children).forEach((b,n)=>b.setAttribute('aria-current',n===step))
  const active=count.children[step]
  if(active&&count.dataset.active!==String(step)){
    count.dataset.active=step
    const a=active.getBoundingClientRect(),c=count.getBoundingClientRect()
    if(a.left<c.left)count.scrollLeft-=c.left-a.left
    if(a.right>c.right)count.scrollLeft+=a.right-c.right
  }
  next.textContent=step===frames.length-1?'Start ↑':'Next ↓'
  frames.forEach((f,n)=>{
    f.style.visibility=n===i||n===i+1?'visible':'hidden'
    f.setAttribute('aria-hidden',n!==step)
    f.style.opacity=n===i+1?smooth((t-.72)/.28):1
    f.style.transform=n===i?'scale('+(1+.16*t)+')':'none'
  })
  if(!selected)frames[0].lastChild.style.opacity=1-smooth(t*3)
  masks.forEach(({mask,plane},j)=>{
    const a=clamp((t-j*.105)/.79)
    mask.hidden=!a||t===1
    if(mask.hidden)return
    if(plane.dataset.frame!==String(i)){
      plane.dataset.frame=i
      const img=frames[i+1].firstChild.cloneNode()
      img.style.objectPosition=selected||i?'center':'29% bottom'
      plane.replaceChildren(img)
    }
    const x=50*(1-a),y=50*(1-a**.68)
    mask.style.clipPath='inset('+y+'% '+x+'%)'
    mask.style.opacity=(1-smooth((t-.74)/.26))*(j===2?1:.75)
    plane.style.transform='translateZ('+((1-a)*(180-j*132))+'px) rotateY('+((i?-1:1)*pulse*(8-j*3))+'deg) scale('+(1.25+.16*(2-j)-.23*a)+')'
    plane.style.filter='brightness('+(j===2?1:.6+j*.17)+')'
  })
}
function request(){
  if(!queued&&!story.hidden&&!host.hidden){queued=true;requestAnimationFrame(draw)}
}
async function enter(i){
  if(busy)return
  busy=true
  selected=i
  returnY=scrollY
  stop()
  if(motion.matches||list){busy=false;staticView(albums[i].photos[0].id);return}
  const b=cards[i],img=b.firstChild
  makeReader(i)
  if(!motion.matches){
    const r=img.getBoundingClientRect(),copy=img.cloneNode(true)
    copy.style.cssText+=';position:fixed;z-index:80;left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;pointer-events:none'
    const ratio=r.width/img.offsetWidth
    copy.style.setProperty('--side',r.width/2+'px')
    copy.style.setProperty('--rise',r.height/2+'px')
    copy.style.setProperty('--half',parseFloat(img.style.getPropertyValue('--half'))*ratio+'px')
    root.append(copy);b.style.visibility="hidden"
    const scale=Math.min(innerWidth*.76/r.width,innerHeight*.68/r.height)
    const end='translate('+(innerWidth/2-r.left-r.width/2)+'px,'+(innerHeight/2-r.top-r.height/2)+'px) scale('+scale+')'
    copy.firstChild.animate([{transform:img.firstChild.style.transform},{transform:'perspective(850px) rotateZ(0deg) rotateX(-12deg) rotateY('+(i===1?-65:65)+'deg)',offset:.34},{transform:'perspective(850px) rotateZ(0deg) rotateX(0deg) rotateY(0deg)'}],{duration:850,easing:'ease-in-out',fill:'forwards'})
    hall.animate([{opacity:1},{opacity:0}],{duration:600,fill:'forwards'})
    await copy.animate([{transform:'none'},{transform:end}],{duration:870,easing:'cubic-bezier(.4,0,.25,1)',fill:'forwards'}).finished
    copy.animate([{opacity:1},{opacity:0}],{duration:320}).finished.then(()=>copy.remove())
    b.style.visibility="";hall.getAnimations().forEach(a=>a.cancel())
  }

  if(motion.matches){busy=false;staticView(albums[i].photos[0].id);return}
  hall.hidden=true
  story.hidden=false
  go(0)
  back.focus({preventScroll:true})
  busy=false
}
next.onclick=()=>go((step+1)%frames.length)
back.onclick=staticButton.onclick=()=>home(true)
$('#plain').onclick=()=>{returnY=scrollY;staticView()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(hall.hidden||host.hidden)&&!busy)home(true)})
motion.onchange=()=>{
  list=motion.matches
  if(!story.hidden&&list){busy=false;staticView(albums[selected].photos[step].id)}
  else if(!host.hidden)refresh()
}
addEventListener('scroll',request,{passive:true})
addEventListener('resize',()=>{if(!host.hidden&&!busy)refresh();request()})
document.addEventListener('visibilitychange',()=>{if(!host.hidden)refresh()})
function route(){
  const id=location.hash.slice(1)
  if(albums.some(a=>a.photos.some(p=>p.id===id)))staticView(id)
  else if(host.hidden)home(false)
}
addEventListener('hashchange',route)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; if(visible)refresh();else stop()}).observe(hall)
if(!$('link').sheet) await new Promise((resolve,reject)=>{$('link').onload=resolve;$('link').onerror=reject})
route()

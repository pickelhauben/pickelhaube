(()=>{
const host=document.querySelector('#perspectives'),r=host.shadowRoot
if(!r)return
const $=s=>r.querySelector(s),scene=$('#scene'),dir=$('#directory'),toggle=$('.listing'),cards=[...r.querySelectorAll('.print')],names=cards.map(c=>c.querySelector('.caption').textContent),motion=matchMedia('(prefers-reduced-motion: reduce)')
// Five perspectives turn with a sideways drag; up and down belong to the page. Photography and Poetry travel with Art, and Three names with Person. They can be chosen the same way.
// Worldview and Practice hold several bodies. They orbit together; the center shows one of them at a time.
const MAJOR=5,last=MAJOR-1,ids=cards.map(c=>c.dataset.id),ART=ids.indexOf('art')
const parent=cards.map(c=>ids.indexOf(c.dataset.in)),parts=i=>cards.map((_,k)=>k).filter(k=>parent[k]===i)
const sequence=ids.slice(0,MAJOR).flatMap((_,i)=>[i,...parts(i)])
let start=0,raf=0
// A line for each; for the emblems of Practice three: the idea, how it was carried out, and what has come of it so far.
const NOTES={
 worldview:'How I understand the world: philosophy, history and economics, each pulling on the others.',
 socialScience:'How I test my ideas: questions, methods, findings and their limits.',
 art:'Photography and poetry.',
 practice:'From thought to reality: ideas turned into tools and organizations.',
 journey:'Places and experiences that shaped my path.',
 photography:'Photographs, in series.',
 poetry:'Five poems, in an illustrated book.',
 names:'Each name is one side of the same person.',
 philosophy:'Blut und Wille and the question of becoming whole.',
 history:'How economies came to be as they are, and how we decide what the past means.',
 economics:'Incentives, constraints, value, coordination and trade-offs.',
 phaphor:['Weigh what to study together with where it might lead.','Co-founded a team that brings academic and career advising together.','Early stage. No results to show yet.'],
 esa:['Three economics groups served many of the same students, apart.','Merged them, and tied the work to roles and a decision log.','One association since 2026. The first handover is planned for 2027.']
},notes=ids.map(id=>NOTES[id]),line=i=>[notes[i]].flat().join(' ')
let selected=-1,changed=0,prior=-1
// What the center shows: the chosen one, or, while a group is open, each of its bodies in turn. toGo: how many turns are left.
let shown=-1,toGo=0
// A companion travels beside its perspective instead of inside it.
const moon=i=>cards[i].classList.contains('moon')
const holds=i=>i>=0?parts(i).filter(k=>!moon(k)):[]
const info=$('.overview'),title=$('.name'),within=$('.within'),reset=$('.reset')
// A preview left alone goes back to the portrait. Any tap or key starts the wait again.
// An open group first shows each of its bodies for TURN.
const REST=12000,TURN=6000
let resting=0
function show(i){
 shown=i;twins.forEach(([b,k])=>b.classList.toggle('now',k===i&&k!==selected))
 if(scene.classList.contains('still'))still()
}
function rest(again=true){
 if(again)toGo=holds(selected).length
 clearTimeout(resting)
 if(selected>=0)resting=setTimeout(()=>{
 if(paused||document.hidden||host.departure)return rest(false)
 const all=holds(selected)
 if(all.length&&toGo>1){toGo--;show(all[(all.indexOf(shown)+1)%all.length]);queue();return rest(false)}
 const held=r.activeElement;clear()
 if(held&&$('.readout').contains(held))$('.cycle')?.focus({preventScroll:true})
 },holds(selected).length?TURN:REST)
}
function label(){
 cards.forEach((a,k)=>{a.setAttribute('aria-label',(k===selected?'Enter ':'Preview ')+names[k]+(k>last?', part of '+names[parent[k]]:''));a.classList.toggle('front',k===selected);a.style.removeProperty('--light')})
 choices.forEach((b,k)=>b.setAttribute('aria-current',k===selected));twins.forEach(([b,k])=>b.setAttribute('aria-current',k===selected))
}
function select(i){if(host.departure)return
 if(i<0||i>=cards.length)return
 if(selected<0&&!history.state?.atlasPreview)history.pushState({...history.state,atlasPreview:true},'',location.href)
 prior=selected; selected=i; changed=performance.now()
 scene.classList.add('selected')
 title.textContent=names[i];info.classList.toggle('unseen',i===ART)
 if(Array.isArray(notes[i]))info.innerHTML=['Idea','Execution','Outcome'].map((k,j)=>`<span class=step><b>${k}</b> ${notes[i][j]}</span>`).join(' ');else info.textContent=notes[i]
 // A perspective shows its companions; a group shows all its bodies, also while one of them is open.
 const of=moon(i)?-1:i>last?parent[i]:i;for(const b of within.children)b.hidden=+b.dataset.of!==of||+b.dataset.at===i&&i<=last
 within.hidden=of<0||!parts(of).length
 const all=holds(i);show(all.length?all.includes(prior)?prior:all[0]:i)
 $('#open').textContent='Enter '+names[i]+' →'
 $('#open').href=cards[i].href
 label();rest();queue()
}
function cancelExit(){
 clearTimeout(host.exitTimer);host.departure=0;scene.style.pointerEvents='';field.style.opacity='';scene.style.opacity='';queue()
}
addEventListener('popstate',()=>{cancelExit();clear(false)})
function clear(pop=true){if(host.departure)return
 if(pop&&selected>=0&&history.state?.atlasPreview)history.back()
 prior=selected;selected=-1;changed=performance.now()
 scene.classList.remove('selected');title.textContent=info.textContent='';show(-1)
 $('#open').removeAttribute('href');$('#open').textContent=''
 label();rest();queue()
}
// Neighbouring sculptures share some ground: the one drawn under the finger is meant (space/objects.js), and
// between two that are only near, the nearer. A name, and a key, always mean their own sculpture.
function meant(e,i){
 const named=e.target.closest('.tag'),many=cards[i].classList.contains('many')
 if(!e.detail||named&&!many)return i
 const under=[],gap=k=>{const b=cards[k].getBoundingClientRect();return Math.hypot(e.clientX-b.x-b.width/2,e.clientY-b.y-b.height/2)}
 for(const el of r.elementsFromPoint(e.clientX,e.clientY)){
 if(slot.contains(el))break
 const k=cards.indexOf(el.closest('.print'));if(k>=0&&!under.includes(k)&&!cards[k].classList.contains('many'))under.push(k)
 }
 const drawn=scene.classList.contains('still')?[]:host.drawnAt?.(e.clientX,e.clientY)??[]
 return drawn.map(id=>ids.indexOf(id)).find(k=>under.includes(k))??(named?i:null)??under.sort((a,b)=>gap(a)-gap(b))[0]??i
}
function choose(e,i){
 const k=meant(e,i);if(k!==i){e.preventDefault();cards[k].focus({preventScroll:true});cards[k].dispatchEvent(new MouseEvent('click',e));return}
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 if(selected===i){enter(e,i);return}
 e.preventDefault();select(i)
}
cards.forEach((c,i)=>{
 c.dataset.name=names[i];const tag=document.createElement('b');tag.className='tag';tag.setAttribute('aria-hidden',true);tag.textContent=names[i];c.append(tag);c.onclick=e=>choose(e,i)
 c.onkeydown=e=>{if(e.key===' '){e.preventDefault();c.click()}}
})
// The menu: every perspective, also one that is passing behind the Atlas, and the page's few tools.
const menu=$('.menu'),panel=$('#panel'),choices=[],twins=[]
function open(on,back){if(panel.hidden!==on)return;panel.hidden=!on;menu.setAttribute('aria-expanded',on);if(!on&&back)menu.focus({preventScroll:true})}
menu.onclick=()=>open(panel.hidden)
for(const i of sequence){
 const b=choices[i]=document.createElement('button');b.textContent=names[i];if(i>last)b.className='sub'
 b.onclick=()=>{open(false);if(scene.hidden)location.assign(cards[i].href);else{select(i);$('#open').focus({preventScroll:true})}}
 $('.choices').append(b)
 // The caption's own row: a group's bodies, and first the way back to the whole group.
 const of=i>last?parent[i]:i;if(i>last||holds(i).length){const c=b.cloneNode(true);c.className='';if(i<=last){c.textContent='‹ All';c.setAttribute('aria-label','All of '+names[i])};c.dataset.of=of;c.dataset.at=i;c.onclick=()=>{select(i);$('#open').focus({preventScroll:true})};within.append(c);twins.push([c,i])}
}
$('.helper').onclick=e=>{const h=$('#help');h.hidden=!h.hidden;e.currentTarget.setAttribute('aria-expanded',!h.hidden)}
r.addEventListener('pointerdown',e=>{if(!$('.corner').contains(e.target))open(false)})
$('.corner').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('.corner').contains(e.relatedTarget))open(false)})
// The Atlas turns like a carousel: a sideways drag, a sideways wheel, or the arrow keys. spin is where it is, goal where it is going.
// A gesture is given to one axis once it has moved START px: sideways turns the Atlas, anything else is left to the page
// (touch-action: pan-y lets the browser scroll by itself).
const START=8,GLIDE=380,FASTEST=.004
let spin=0,goal=0,speed=0,turned=0,drag=null
const turns=()=>!scene.hidden&&!scene.classList.contains('still')&&!!host.facing&&!host.departure
function drop(){
 if(!drag)return
 const d=drag;drag=null;if(!d.on)return
 scene.classList.remove('turning')
 // How fast it was going in the last moment, so that a flick carries on and a hand that had stopped does not.
 const [a,z]=[d.path[0],d.path.at(-1)],ms=performance.now()-a[1]
 speed=ms>0&&!motion.matches?Math.max(-FASTEST,Math.min(FASTEST,(z[0]-a[0])/ms)):0
 queue()
}
r.addEventListener('pointerdown',e=>{
 drop();dragged=false
 if(!e.isPrimary||e.button||!turns()||$('.corner').contains(e.target)||e.pointerType==='mouse'&&$('.readout').contains(e.target))return
 speed=0;goal=spin;drag={id:e.pointerId,x:e.clientX,y:e.clientY,on:false,path:[]}
})
r.addEventListener('pointermove',e=>{
 if(e.pointerId!==drag?.id)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y,t=performance.now()
 if(!drag.on){
 if(Math.hypot(x,y)<START)return
 if(Math.abs(x)<=Math.abs(y)){drag=null;return}
 drag.on=dragged=true;drag.x=e.clientX;drag.path.push([goal,t]);scene.classList.add('turning');scene.setPointerCapture(e.pointerId);return
 }
 goal-=x/host.grip;drag.x=e.clientX
 drag.path.push([goal,t]);while(drag.path.length>1&&t-drag.path[0][1]>90)drag.path.shift()
 queue()
})
// (A finger is first held by what it touched, which loses it when the scene takes over: only the scene's own loss counts.)
for(const e of ['pointerup','pointercancel','lostpointercapture'])r.addEventListener(e,e=>{if(e.pointerId===drag?.id&&(e.type!=='lostpointercapture'||e.target===scene))drop()})
// The browser's own dragging of links and pictures would take the pointer away.
scene.addEventListener('dragstart',e=>e.preventDefault())
scene.addEventListener('wheel',e=>{
 if(!turns()||e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return
 e.preventDefault();speed=0;goal+=e.deltaX*(e.deltaMode?16:1)/host.grip;rest();queue()
},{passive:false})
// Brings the next perspective on that side to the front; the keys take the focus along.
function turnBy(d,follow){
 const next=host.facing(goal-spin,d);speed=0;goal+=next.by;queue()
 if(follow)cards[ids.indexOf(next.id)].focus({preventScroll:true})
}
function turn(stamp){
 const dt=Math.min(50,stamp-turned);turned=stamp
 if(drag?.on||motion.matches){spin=goal;return}
 if(speed){goal+=speed*dt;speed*=Math.exp(-dt/GLIDE);if(Math.abs(speed)<2e-5)speed=0}
 spin+=(goal-spin)*(1-Math.exp(-dt/(speed?30:130)))
 if(Math.abs(goal-spin)<1e-4)spin=goal
 if(speed||spin!==goal)queue()
}
$('.turns').onclick=e=>{const d=+e.target.dataset.turn;if(d&&turns())turnBy(d)}
// A drag, through the dust or round the Atlas, is not a tap.
let press=null,dragged=false
// Whether the keys are in use: only then does the center show where the focus is.
addEventListener('keydown',e=>{if(/^(Tab|Enter| |Arrow.*)$/.test(e.key))scene.classList.add('keys')},true)
addEventListener('pointerdown',()=>scene.classList.remove('keys'),true)
r.addEventListener('pointerdown',e=>{press=[e.clientX,e.clientY]})
r.addEventListener('click',e=>{if(press&&e.detail&&(dragged||Math.hypot(e.clientX-press[0],e.clientY-press[1])>10)){e.preventDefault();e.stopImmediatePropagation()}press=null},true)
reset.onclick=()=>{clear();requestAnimationFrame(()=>$('.cycle')?.focus({preventScroll:true}))}
const slot=$('.portrait')
let latest,adapter
function send(){if(latest)adapter?.frame({...latest,visible:!document.hidden&&!scene.hidden&&host.getBoundingClientRect().top<innerHeight&&host.getBoundingClientRect().bottom>0})}
function size(){adapter?.resize(slot.clientWidth,slot.clientHeight,Math.min(2,devicePixelRatio))}
host.attachPortrait=factory=>{
 adapter?.destroy();adapter=null;slot.replaceChildren()
 if(factory){adapter=factory(slot); size();send()}
}
document.addEventListener('visibilitychange',send)
addEventListener('pagehide',e=>{if(!e.persisted)host.attachPortrait(null);else adapter?.frame({...latest,visible:false})})
addEventListener('pageshow',send)
slot.onpointermove=e=>{const b=slot.getBoundingClientRect();adapter?.pointer(2*(e.clientX-b.left)/b.width-1,2*(e.clientY-b.top)/b.height-1)}
slot.onpointerleave=()=>adapter?.pointer(0,0)
function enter(e,i){
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||motion.matches)return
 e.preventDefault()
 if(scene.classList.contains('leaving'))return
 const url=cards[i].href
 if(host.departure)return; if(!render||paused){location.assign(url);return}
 host.departure=performance.now()
 scene.style.pointerEvents='none'
 queue()
 host.exitTimer=setTimeout(()=>location.assign(url),1150)
}
$('#open').onclick=e=>{if(selected>=0)enter(e,selected)}
slot.removeAttribute('aria-hidden')
slot.addEventListener('click',e=>{if(selected>=0){e.stopImmediatePropagation();enter(e,selected)}},true)
addEventListener('pageshow',()=>{host.departure=0;scene.style.pointerEvents='';scene.style.opacity='';field.style.opacity='';scene.classList.remove('leaving');cards.forEach(c=>{c.classList.remove('chosen');c.getAnimations().forEach(a=>a.cancel())});measure()})

const spec={
 "name": "perspectives-environment",
 "version": "0.17",
 "units": "metres",
 "up": "+Y",
 "forward": "-Z (camera looks toward -Z)",
 "origin": "centre of the hologram volume, on the central plane (z=0)",
 "hologramClearance": {
  "min": [
   -1.35,
   -1.6,
   -1.2
  ],
  "max": [
   1.35,
   1.4,
   1.2
  ]
 },
 "color": {
  "fog": "#030c0a",
  "deep": "#010403",
  "top": "#020706",
  "low": "#030b09",
  "glowGreen": "#0d1c17",
  "glowWarm": "#17130d",
  "gold": "#b8986a",
  "goldDim": "#5a4933",
  "dust": "#c9b896",
  "ivory": "#d8c39a",
  "bronze": "#7a6042",
  "moss": "#4d4433",
  "horizon": "#17140e"
 },
 "lights": {
  "key": {
   "type": "DirectionalLight",
   "color": "#fff0dc",
   "intensity": 4.4,
   "from": [
    -6,
    6,
    5
   ]
  },
  "fill": {
   "type": "HemisphereLight",
   "sky": "#8aa39a",
   "ground": "#2a2015",
   "intensity": 0.75
  },
  "rim": {
   "type": "DirectionalLight",
   "color": "#ffe6c8",
   "intensity": 3.0,
   "from": [
    7,
    2,
    -4
   ]
  }
 },
 "fog": {
  "type": "linear",
  "nearPastSubject": 3.0,
  "farPastSubject": 75,
  "color": "#030c0a"
 },
 "particles": {
  "seed": 11,
  "far": 150,
  "middle": 60,
  "near": 10
 },
 "layouts": {
  "wide": {
   "designAspect": 1.7778,
   "fov": 55,
   "frameHeight": 5.4,
   "minFrameWidth": 9.6,
   "centreScreen": [
    0.5,
    0.5
   ],
   "objects": {
    "socialScience": {
     "screen": [
      0.2,
      0.23
     ],
     "size": [
      0.21,
      0.37
     ],
     "cssZ": -82,
     "turnDeg": 21,
     "glow": "#94c5bc"
    },
    "art": {
     "screen": [
      0.21,
      0.71
     ],
     "size": [
      0.25,
      0.38
     ],
     "cssZ": 97,
     "turnDeg": 14,
     "glow": "#d98c35"
    },
    "practice": {
     "screen": [
      0.53,
      0.14
     ],
     "size": [
      0.16,
      0.34
     ],
     "cssZ": -165,
     "turnDeg": -10,
     "glow": "#f8af76"
    },
    "journey": {
     "screen": [
      0.83,
      0.31
     ],
     "size": [
      0.2,
      0.44
     ],
     "cssZ": 40,
     "turnDeg": -23,
     "glow": "#c38360"
    },
    "worldview": {
     "screen": [
      0.66,
      0.75
     ],
     "size": [
      0.18,
      0.37
     ],
     "cssZ": 74,
     "turnDeg": -14,
     "glow": "#ba6436"
    }
   },
   "hologramScreen": [
    0.49,
    0.47
   ],
   "eyeY": -0.65,
   "rings": [
    {
     "name": "arc-a",
     "centre": [
      -0.4,
      0.2,
      -1.5
     ],
     "a": 6.0,
     "b": 4.6,
     "pitch": 64,
     "roll": 27,
     "yaw": 0,
     "span": [
      0.52,
      0.97
     ],
     "width": 0.0238,
     "alpha": 0.105
    },
    {
     "name": "arc-b",
     "centre": [
      0.8,
      0.4,
      -4.0
     ],
     "a": 9.0,
     "b": 6.0,
     "pitch": 70,
     "roll": -38,
     "yaw": 14,
     "span": [
      0.02,
      0.4
     ],
     "width": 0.0374,
     "alpha": 0.09
    },
    {
     "name": "arc-c",
     "centre": [
      1.8,
      -0.6,
      -7.0
     ],
     "a": 10.0,
     "b": 7.5,
     "pitch": 52,
     "roll": 14,
     "yaw": -20,
     "span": [
      0.08,
      0.46
     ],
     "width": 0.068,
     "alpha": 0.075
    }
   ],
   "disc": {
    "height": -1.2,
    "tilt": 0.19,
    "roll": -0.125,
    "inner": 2.6,
    "outer": 220,
    "alpha": 0.4,
    "thickness": 2.8,
    "layers": 4,
    "motes": 4000,
    "grains": 86000,
    "streaks": 520,
    "near": 380,
    "stars": 5200
   }
  },
  "phone": {
   "designAspect": 0.497,
   "fov": 65,
   "frameHeight": 11,
   "minFrameWidth": 5.47,
   "centreScreen": [
    0.5,
    0.5
   ],
   "objects": {
    "socialScience": {
     "screen": [
      0.25,
      0.15
     ],
     "size": [
      0.45,
      0.29
     ],
     "cssZ": -82,
     "turnDeg": 21,
     "glow": "#94c5bc"
    },
    "art": {
     "screen": [
      0.74,
      0.23
     ],
     "size": [
      0.38,
      0.26
     ],
     "cssZ": 42,
     "turnDeg": -16,
     "glow": "#d98c35"
    },
    "practice": {
     "screen": [
      0.2,
      0.62
     ],
     "size": [
      0.34,
      0.26
     ],
     "cssZ": -70,
     "turnDeg": 15,
     "glow": "#f8af76"
    },
    "journey": {
     "screen": [
      0.76,
      0.67
     ],
     "size": [
      0.39,
      0.28
     ],
     "cssZ": 10,
     "turnDeg": -23,
     "glow": "#c38360"
    },
    "worldview": {
     "screen": [
      0.34,
      0.86
     ],
     "size": [
      0.42,
      0.2
     ],
     "cssZ": 28,
     "turnDeg": 11,
     "glow": "#ba6436"
    }
   },
   "hologramScreen": [
    0.5,
    0.45
   ],
   "eyeY": -0.5,
   "rings": [
    {
     "name": "arc-a",
     "centre": [
      -0.6,
      0.8,
      -2.0
     ],
     "a": 3.6,
     "b": 4.2,
     "pitch": 60,
     "roll": 22,
     "yaw": 0,
     "span": [
      0.52,
      0.97
     ],
     "width": 0.0306,
     "alpha": 0.1
    },
    {
     "name": "arc-b",
     "centre": [
      0.6,
      1.6,
      -5.0
     ],
     "a": 5.6,
     "b": 5.0,
     "pitch": 62,
     "roll": -34,
     "yaw": 10,
     "span": [
      0.02,
      0.42
     ],
     "width": 0.0476,
     "alpha": 0.085
    },
    {
     "name": "arc-c",
     "centre": [
      1.0,
      -2.6,
      -7.0
     ],
     "a": 6.5,
     "b": 5.0,
     "pitch": 50,
     "roll": 28,
     "yaw": -16,
     "span": [
      0.55,
      0.95
     ],
     "width": 0.0748,
     "alpha": 0.07
    }
   ],
   "disc": {
    "height": -1.45,
    "tilt": 0.32,
    "roll": -0.22,
    "inner": 2.3,
    "outer": 180,
    "alpha": 0.31,
    "thickness": 2.4,
    "layers": 3,
    "motes": 1800,
    "grains": 50000,
    "streaks": 240,
    "near": 170,
    "stars": 2600
   }
  }
 },
 "budget": {
  "maxTriangles": 48000,
  "maxPoints": 125000,
  "maxDrawCalls": 12,
  "shadowMaps": 0,
  "textures": 1,
  "profileTexture": "2048x1 RGBA",
  "maxDevicePixelRatioPhone": 1.5
 },
 "occluder": {
  "centre": [
   0,
   -0.08,
   0
  ],
  "radius": [
   1.05,
   1.42,
   1.0
  ],
  "use": "depth-only proxy of the sculpture so the far ring hides behind a particle portrait"
 },
 "shadowRadius": 1.35,
 "camera": {
  "near": 0.2,
  "far": 300,
  "range": {
   "wide": [
    0.3,
    0.08
   ],
   "phone": [
    0.2,
    0.12
   ]
  },
  "drift": {
   "periodX": 46,
   "periodY": 67,
   "phasePerSecond": 0.003
  }
 },
 "lod": {
  "lite": {
   "wide": {
    "layers": 2,
    "motes": 1800,
    "grains": 30000,
    "streaks": 220,
    "near": 160,
    "stars": 2200
   },
   "phone": {
    "layers": 2,
    "motes": 900,
    "grains": 15000,
    "streaks": 120,
    "near": 90,
    "stars": 1200
   },
   "grain": 0,
   "maxPixelRatio": 1
  }
 },
 "backlight": {
  "toward": [
   -0.5,
   0.02,
   -0.87
  ],
  "gain": 1.3,
  "power": 7
 },
 "nebula": {
  "strength": 0.52,
  "green": "#263c33",
  "teal": "#18302f",
  "gold": "#8a6238",
  "octaves": 5,
  "liteOctaves": 3,
  "wide": {
   "centre": [
    4,
    9
   ],
   "angle": 0.42,
   "width": 8.5,
   "scale": 13
  },
  "phone": {
   "centre": [
    1,
    14
   ],
   "angle": 0.62,
   "width": 8.5,
   "scale": 11
  }
 },
 "orbit": {
  "radPerSecond": 0.042,
  "referenceRadius": 2.6,
  "falloff": 1.2,
  "wavePerSecond": 0.012
 },
 "comet": {
  "firstAt": 5,
  "every": 75,
  "jitter": 25,
  "duration": 15,
  "scale": 0.35,
  "head": "#f0e2bd",
  "tail": "#7fb8a4",
  "dustTail": "#c79a58",
  "strength": 0.85,
  "wide": {
   "z": -60,
   "x": 62,
   "yFrom": [
    28,
    38
   ],
   "yTo": [
    12,
    22
   ],
   "length": 34,
   "width": 3.4
  },
  "phone": {
   "z": -60,
   "x": 27,
   "yFrom": [
    30,
    42
   ],
   "yTo": [
    14,
    24
   ],
   "length": 24,
   "width": 2.8
  }
 },
 "ship": {
  "stone": "#8f7a5b",
  "bronze": "#8a6a3e",
  "glow": "#ffe9cc",
  "window": "#e3b878",
  "haze": "#1c160f",
  "hazeAmount": 0.14,
  "light": [
   -0.8,
   0.3,
   0.52
  ],
  "glide": 0.022,
  "period": 96,
  "moon": {
   "radius": 0.165,
   "lit": "#b5a68a",
   "dark": "#17130d"
  },
  "wide": {
   "position": [
    -19.4,
    33.6,
    -80
   ],
   "scale": 5.6,
   "moon": [
    -0.8,
    -0.5,
    0.3
   ],
   "orbit": {
    "eccentricity": 0.55,
    "lean": 0.17
   }
  },
  "phone": {
   "position": [
    -3.0,
    36,
    -80
   ],
   "scale": 5.0,
   "moon": [
    0.8,
    -0.5,
    0.3
   ],
   "orbit": {
    "eccentricity": 0.72,
    "lean": 0.2
   }
  },
  "orbitPeriod": 360
 }
};
let render,init=false,paused=false
const field=$('.space'),pause=$('.freeze'),pin=$('.pin')
// Until the first real frame is painted the page shows its loading state; the static fallback only appears if the scene cannot run.
pin.classList.add('loading');document.documentElement.removeAttribute('style')
function fail(e){console.warn(e);render=null;field.hidden=true;pin.classList.remove('ready','loading');pin.classList.add('fallback');pause.hidden=true;scene.classList.add('still');$('.turns').hidden=true;slot.replaceChildren();still();queue()}
field.addEventListener('webglcontextlost',()=>fail('context lost'))
function queue(){if(!raf)raf=requestAnimationFrame(t=>{raf=0;draw(t)})}
host.redraw=queue
pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';queue()}
document.addEventListener('visibilitychange',()=>{rest();queue()})
for(const e of ['pointerdown','keydown'])r.addEventListener(e,()=>rest())
function cosmos(p,t){
if(!p.visible)return
const seen=host.getBoundingClientRect();if(seen.top>=innerHeight||seen.bottom<=0)return
if(!init){
init=true;if(!field.getContext("webgl2")){fail("using still");return}import('/space/scene.js').then(a=>{render=a.mount(field,spec,host);pause.hidden=false;queue()}).catch(fail)
}
if(render)try{p.seconds=render(p,t,paused);pin.classList.remove('loading');if(!paused)queue()}catch(e){fail(e)}
}
function draw(stamp=performance.now()){

 if(scene.hidden)return
 turn(stamp)
 const pose={spin,held:!!drag?.on,x:-.062*(innerWidth<760?.57:1),y:.01,visible:!document.hidden&&!scene.hidden}

 const blend=Math.min(1,Math.max(0,(stamp-changed)/620))
 Object.assign(pose,{selected,shown,prior,blend:paused?1:blend*blend*(3-2*blend)})
 pose.fly=host.departure?Math.max(0,Math.min(1,(stamp-host.departure)/1140)):0;if(pose.fly){scene.style.opacity=1-Math.min(1,pose.fly*3);field.style.opacity=1-Math.max(0,(pose.fly-.68)*2.8)}cosmos(pose,stamp);latest=pose;send()
}
// Without the moving scene: five places round the portrait, and the companions beside their own. A chosen body stands in the middle, one at
// a time; the others keep their place in the picture of their group: where it is drawn there, from its middle, and its size.
const DRAWN={philosophy:[.22,.12,.4],history:[.07,-.22,.4],economics:[-.28,.05,.4],phaphor:[-.29,-.02,.5],esa:[.31,0,.5]}
function still(){
 const seat=[4,0,1,2,3]
 cards.forEach((c,i)=>{
 c.style.pointerEvents=c.style.zIndex=''
 if(i>last&&!moon(i)){
 const g=cards[parent[i]],wide=Math.min(g.offsetWidth,g.offsetHeight),[x,y,s]=DRAWN[ids[i]],on=i===shown;c.classList.toggle('on',on)
 c.style.setProperty('--left',on?'50%':`calc(${g.style.getPropertyValue('--left')} + ${x*wide}px)`);c.style.setProperty('--top',on?'40%':`calc(${g.style.getPropertyValue('--top')} + ${y*wide}px)`)
 c.style.setProperty('--part',Math.max(48,s*wide)+'px');return
 }
 c.classList.toggle('many',holds(i).length>0)
 const own=i>last?parts(parent[i]):[],k=seat[i>last?parent[i]:i],a=k*1.257-1.9,alone=own.length===1,j=own.indexOf(i)*2-1,narrow=innerWidth<760
 c.style.transform='';c.style.zIndex=i>last?2:1;const tag=c.querySelector('.tag');tag.style.transform='';tag.classList.remove('gone')
 const x=50+32*Math.cos(a),y=44+27*Math.sin(a)
 // Two companions stand under their sculpture, on a phone one below the other, clear of the portrait; a single one stands beside it.
 const [left,top]=i<=last?[x,y]:alone?[x+(narrow?25:10),y+2]:narrow?[84,40+own.indexOf(i)*9]:[x+j*5,y+15]
 c.style.setProperty('--left',left+'%');c.style.setProperty('--top',top+'%')})
}
function measure(){
 start=host.getBoundingClientRect().top+scrollY
 if(scene.hidden)return;if(scene.classList.contains('still'))still();size();draw()
}
function mode(list){
 if(list)clear(false)
 scene.hidden=list;dir.hidden=!list;$('.pin').classList.toggle('listed',list);toggle.textContent=list?'Atlas view':'List view';$('.turns').hidden=list||scene.classList.contains('still')
 toggle.hidden=motion.matches;host.classList.toggle('active',!list);measure();send()
}
toggle.onclick=()=>{open(false,true);mode(!scene.hidden);window.scrollTo(0,start)}
// With nothing chosen the arrows turn the Atlas. With a preview open they go round the perspectives and their companions; inside a group, round its bodies.
function stepBy(d){
 const in_=selected>=0&&parent[selected]>=0&&!moon(selected),all=in_?parts(parent[selected]):sequence.filter(i=>i<=last||moon(i)),n=all.length
 select(all[selected<0?(d>0?0:n-1):(all.indexOf(selected)+d+n)%n])
}
r.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.hidden){open(false,true);return}
 if(scene.hidden||$('.corner').contains(e.target))return
 if(e.key==='Escape'){cancelExit();clear();$('.cycle')?.focus({preventScroll:true});return}
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 if(e.altKey||e.ctrlKey||e.metaKey)return
 e.preventDefault();const d=e.key==='ArrowLeft'?-1:1
 if(selected<0&&turns()){turnBy(d,true);return}
 stepBy(d)
 $('#open').focus({preventScroll:true})
})
motion.onchange=()=>mode(motion.matches)
addEventListener('scroll',queue,{passive:true})
addEventListener('resize',measure);addEventListener('load',measure)
new ResizeObserver(measure).observe(document.body)
const listInfo=document.createElement('div')
 listInfo.className='listInfo'
 listInfo.setAttribute('aria-live','polite')
 let listed=-1
 ;[...dir.children].forEach(a=>a.onclick=e=>{const i=names.indexOf(a.textContent)
 if(listed===i||e.metaKey||e.ctrlKey)return
 e.preventDefault();listed=i;listInfo.textContent=line(i)+' '
 const link=a.cloneNode(false);link.className='';link.textContent='Enter '+names[i]+' →';listInfo.append(link);a.after(listInfo)
 })
 clear(false);mode(motion.matches)
})()


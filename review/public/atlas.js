(()=>{
const host=document.querySelector('#perspectives'),r=host.shadowRoot
if(!r)return
const $=s=>r.querySelector(s),scene=$('#scene'),dir=$('#directory'),toggle=$('.listing'),cards=[...r.querySelectorAll('.print')],names=cards.map(c=>c.querySelector('.caption').textContent),motion=matchMedia('(prefers-reduced-motion: reduce)')
// Five perspectives turn with the scroll; Photography and Poetry travel with Art and can be chosen the same way.
const MAJOR=5,ART=1,last=MAJOR-1,sequence=[0,1,5,6,2,3,4]
let start=0,step=1,raf=0
host.style.setProperty('--steps',last)
const notes=[
 'Questions about incentives, institutions and human decisions.',
 'Photography and poetry.',
 'Building institutions and handing leadership on.',
 'Places and experiences that shaped my path.',
 'Blut und Wille and the question of becoming whole.',
 'Photographs, in series.',
 'Five poems, in an illustrated book.'
]
let selected=-1,changed=0,prior=-1
const info=$('.overview'),title=$('.name'),within=$('.within'),reset=$('.reset')
// A preview left alone goes back to the portrait. Any tap or key starts the wait again.
const REST=12000
let resting=0
function rest(){
 clearTimeout(resting)
 if(selected>=0)resting=setTimeout(()=>{
 if(paused||document.hidden||host.departure)return rest()
 const held=r.activeElement;clear()
 if(held&&$('.readout').contains(held))$('.cycle')?.focus({preventScroll:true})
 },REST)
}
function label(){
 cards.forEach((a,k)=>{a.setAttribute('aria-label',(k===selected?'Enter ':'Preview ')+names[k]+(k>last?', part of Art':''));a.classList.toggle('front',k===selected);a.style.removeProperty('--light')})
 choices.forEach((b,k)=>b.setAttribute('aria-current',k===selected))
}
function select(i){if(host.departure)return
 if(i<0||i>=cards.length)return
 if(selected<0&&!history.state?.atlasPreview)history.pushState({...history.state,atlasPreview:true},'',location.href)
 prior=selected; selected=i; changed=performance.now()
 scene.classList.add('selected')
 title.textContent=names[i];info.textContent=notes[i];within.hidden=i!==ART;info.classList.toggle('unseen',i===ART)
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
 scene.classList.remove('selected');title.textContent=info.textContent=''
 $('#open').removeAttribute('href');$('#open').textContent=''
 label();rest();queue()
}
function choose(e,i){
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 if(selected===i){enter(e,i);return}
 e.preventDefault();select(i)
}
cards.forEach((c,i)=>{
 c.dataset.name=names[i];const tag=document.createElement('b');tag.className='tag';tag.setAttribute('aria-hidden',true);tag.textContent=names[i];c.append(tag);c.onclick=e=>choose(e,i)
 c.onkeydown=e=>{if(e.key===' '){e.preventDefault();c.click()}}
})
// The menu: every perspective, also one that is passing behind the Atlas, and the page's few tools.
const menu=$('.menu'),panel=$('#panel'),choices=[]
function open(on,back){if(panel.hidden!==on)return;panel.hidden=!on;menu.setAttribute('aria-expanded',on);if(!on&&back)menu.focus({preventScroll:true})}
menu.onclick=()=>open(panel.hidden)
for(const i of sequence){
 const b=choices[i]=document.createElement('button');b.textContent=names[i];if(i>last)b.className='sub'
 b.onclick=()=>{open(false);if(scene.hidden)location.assign(cards[i].href);else{select(i);$('#open').focus({preventScroll:true})}}
 $('.choices').append(b)
 if(i>last){const c=b.cloneNode(true);c.onclick=()=>{select(i);$('#open').focus({preventScroll:true})};within.append(c)}
}
$('.helper').onclick=e=>{const h=$('#help');h.hidden=!h.hidden;e.currentTarget.setAttribute('aria-expanded',!h.hidden)}
r.addEventListener('pointerdown',e=>{if(!$('.corner').contains(e.target))open(false)})
$('.corner').addEventListener('focusout',e=>{if(e.relatedTarget&&!$('.corner').contains(e.relatedTarget))open(false)})
// A drag through the dust is not a tap.
let press=null
r.addEventListener('pointerdown',e=>{press=[e.clientX,e.clientY]})
r.addEventListener('click',e=>{if(press&&e.detail&&Math.hypot(e.clientX-press[0],e.clientY-press[1])>10){e.preventDefault();e.stopImmediatePropagation()}press=null},true)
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
  "glowGreen": "#0a251c",
  "glowWarm": "#1a150a",
  "gold": "#b79a60",
  "goldDim": "#6f6444",
  "dust": "#b9c0ae",
  "ivory": "#cdbf9b",
  "bronze": "#8a6a3c",
  "moss": "#486253",
  "horizon": "#0d211b"
 },
 "lights": {
  "key": {
   "type": "DirectionalLight",
   "color": "#ffe2b8",
   "intensity": 3.2,
   "from": [
    -6,
    6,
    5
   ]
  },
  "fill": {
   "type": "HemisphereLight",
   "sky": "#9fc4b8",
   "ground": "#3a2e1a",
   "intensity": 1.8
  },
  "rim": {
   "type": "DirectionalLight",
   "color": "#c9a15e",
   "intensity": 1.0,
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
    "action": {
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
    "philosophy": {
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
    "action": {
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
    "philosophy": {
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
  "gain": 2.1,
  "power": 7
 },
 "nebula": {
  "strength": 1.0,
  "green": "#2f7a62",
  "teal": "#1d4c50",
  "gold": "#b98a4a",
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
  "stone": "#6a776e",
  "window": "#e3b878",
  "haze": "#17382f",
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
   "lit": "#a89f88",
   "dark": "#101c18"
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
function fail(e){console.warn(e);render=null;field.hidden=true;pin.classList.remove('ready','loading');pin.classList.add('fallback');pause.hidden=true;scene.classList.add('still');slot.replaceChildren();still();queue()}
field.addEventListener('webglcontextlost',()=>fail('context lost'))
function queue(){if(!raf)raf=requestAnimationFrame(t=>{raf=0;draw(t)})}
host.redraw=queue
pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';queue()}
document.addEventListener('visibilitychange',()=>{rest();queue()})
for(const e of ['pointerdown','keydown'])r.addEventListener(e,rest)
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
 const p=Math.max(0,Math.min(last,(scrollY-start)/step)),t=p%1
 const phase=Math.floor(p)+t-Math.sin(t*2*Math.PI)*.105
 const m=innerWidth<760
 const n=Math.round(phase),j=Math.floor(phase),q=phase-j, pulse=Math.sin(q*Math.PI)**2
 const dir=[1,-1,-1,1,1][j]
 const side=[-.062,.071,-.038,.065,-.045]
 const mix=(a,b)=>a+(b-a)*q
 const x=(mix(side[j],side[j+1]??0)+pulse*dir*.164)*(m?.57:1)
 const y=(mix(.01*Math.cos(j*3),.01*Math.cos((j+1)*3))+.093*Math.sin(q*Math.PI*2)*dir*pulse)
 const drift=Math.sin(q*2*Math.PI)*pulse
 const pose={phase,index:n,pulse,drift,x,y,visible:!document.hidden&&!scene.hidden}

 const blend=Math.min(1,Math.max(0,(stamp-changed)/620))
 Object.assign(pose,{selected,prior,blend:paused?1:blend*blend*(3-2*blend)})
 pose.fly=host.departure?Math.max(0,Math.min(1,(stamp-host.departure)/1140)):0;if(pose.fly){scene.style.opacity=1-Math.min(1,pose.fly*3);field.style.opacity=1-Math.max(0,(pose.fly-.68)*2.8)}cosmos(pose,stamp);latest=pose;send()
}
// Without the moving scene: five places round the portrait, and Art's two beside it.
function still(){
 cards.forEach((c,i)=>{const k=i>last?ART:i,a=k*1.257-1.9,j=i>last?(i-last)*2-3:0,narrow=innerWidth<760
 c.style.transform='';c.style.zIndex=i>last?2:1;const tag=c.querySelector('.tag');tag.style.transform='';tag.classList.remove('gone')
 const beside=i>last&&narrow // on a phone they stand under Art, clear of the portrait
 c.style.setProperty('--left',(beside?84:50+32*Math.cos(a)+j*5)+'%');c.style.setProperty('--top',(beside?40+(i-last-1)*9:44+27*Math.sin(a)+(i>last?15:0))+'%')})
}
function measure(){
 start=host.getBoundingClientRect().top+scrollY
 step=(host.offsetHeight-$('.pin').offsetHeight)/last||1
 if(scene.hidden)return;if(scene.classList.contains('still'))still();size();draw()
}
function mode(list){
 if(list)clear(false)
 scene.hidden=list;dir.hidden=!list;$('.pin').classList.toggle('listed',list);toggle.textContent=list?'Atlas view':'List view'
 toggle.hidden=motion.matches;host.classList.toggle('active',!list);measure();send()
}
toggle.onclick=()=>{open(false,true);mode(!scene.hidden);window.scrollTo(0,start)}
function stepBy(d){const n=sequence.length;select(sequence[selected<0?(d>0?0:n-1):(sequence.indexOf(selected)+d+n)%n])}
r.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.hidden){open(false,true);return}
 if(scene.hidden||$('.corner').contains(e.target))return
 if(e.key==='Escape'){cancelExit();clear();$('.cycle')?.focus({preventScroll:true});return}
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault();stepBy(e.key==='ArrowLeft'?-1:1)
 $('#open').focus({preventScroll:true})
})
motion.onchange=()=>mode(motion.matches)
addEventListener('scroll',()=>{queue()},{passive:true})
addEventListener('resize',measure);addEventListener('load',measure)
new ResizeObserver(measure).observe(document.body)
const listInfo=document.createElement('div')
 listInfo.className='listInfo'
 listInfo.setAttribute('aria-live','polite')
 let listed=-1
 ;[...dir.children].forEach(a=>a.onclick=e=>{const i=names.indexOf(a.textContent)
 if(listed===i||e.metaKey||e.ctrlKey)return
 e.preventDefault();listed=i;listInfo.textContent=notes[i]+' '
 const link=a.cloneNode(false);link.className='';link.textContent='Enter '+names[i]+' →';listInfo.append(link);a.after(listInfo)
 })
 clear(false);mode(motion.matches)
})()


(()=>{
const host=document.querySelector('#perspectives'),r=host.shadowRoot
if(!r)return
const $=s=>r.querySelector(s),scene=$('#scene'),dir=$('#directory'),toggle=$('.bar button'),cards=[...r.querySelectorAll('.print')],names=[...dir.children].map(a=>a.textContent),motion=matchMedia('(prefers-reduced-motion: reduce)')
const last=cards.length-1
let focus=-1,start=0,step=1,raf=0
host.style.setProperty('--steps',last)
function go(i){
 if(i<0||i>last)return
 window.scrollTo({top:start+i*step,behavior:'smooth'})
}
const buttons=cards.map((c,i)=>{
 let b=document.createElement('button')
 b.textContent=names[i];b.onclick=()=>go(i);$('.rail').append(b)
 c.setAttribute('aria-label',names[i]);c.tabIndex=-1
 c.onclick=e=>{if(i!==focus&&!e.ctrlKey&&!e.metaKey){e.preventDefault();go(i)}}
 return b
})
const slot=$('.portrait')
let latest,adapter,radial=1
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
 const card=cards[i],b=card.getBoundingClientRect()
 scene.classList.add('leaving');card.classList.add('chosen')
 $('#open').textContent=names[i]
 const to='translate(-50%,-50%) scale(1.35)'
 card.animate([{transform:getComputedStyle(card).transform},{transform:to}],{duration:490,easing:'cubic-bezier(.2,.65,.24,1)',fill:'forwards'})
 setTimeout(()=>{try{sessionStorage.setItem('atlas-door',JSON.stringify([i,Date.now()]))}catch{}location.assign(card.href)},500)
}
cards.forEach((c,i)=>{c.onclick=e=>enter(e,i);c.tabIndex=0;c.dataset.name=names[i]})
$('#open').onclick=e=>enter(e,focus)
addEventListener('pageshow',()=>{scene.classList.remove('leaving');cards.forEach(c=>{c.classList.remove('chosen');c.getAnimations().forEach(a=>a.cancel())});measure()})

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
const field=$('.space'),pause=$('.freeze')
function fail(e){console.warn(e);render=null;field.hidden=true;field.parentNode.classList.remove('ready');pause.hidden=true}
field.addEventListener('webglcontextlost',()=>fail('context lost'))
function queue(){if(!raf)raf=requestAnimationFrame(t=>{raf=0;draw(t)})}
pause.onclick=()=>{paused=!paused;pause.textContent=paused?'Resume':'Pause';queue()}
document.addEventListener('visibilitychange',queue)
function cosmos(p,t){
if(!p.visible||host.getBoundingClientRect().top>=innerHeight||host.getBoundingClientRect().bottom<=0)return
if(!init){
init=true;if(!field.getContext("webgl2")){fail("using still");return}import('/space/scene.js').then(a=>{render=a.mount(field,spec,host);pause.hidden=false;queue()}).catch(fail)
}
if(render)try{p.seconds=render(p,t,paused);if(!paused)queue()}catch(e){fail(e)}
}
function draw(stamp=performance.now()){

 if(scene.hidden)return
 const p=Math.max(0,Math.min(last,(scrollY-start)/step)),t=p%1
 const phase=Math.floor(p)+t-Math.sin(t*2*Math.PI)*.105
 const w=scene.clientWidth,h=scene.clientHeight,m=w<760
 const n=Math.round(phase),j=Math.floor(phase),q=phase-j, pulse=Math.sin(q*Math.PI)**2
 const dir=[1,-1,-1,1,1][j]
 const side=[-.062,.071,-.038,.065,-.045]
 const mix=(a,b)=>a+(b-a)*q
 const x=(mix(side[j],side[j+1]??0)+pulse*dir*.164)*(m?.57:1)
 const y=(mix(.01*Math.cos(j*3),.01*Math.cos((j+1)*3))+.093*Math.sin(q*Math.PI*2)*dir*pulse)
 const drift=Math.sin(q*2*Math.PI)*pulse
 const pin=$('.pin')
 pin.style.setProperty('--beam',50+30*drift+'%')
 const pose={phase,index:n,pulse,drift,x,y,visible:!document.hidden&&!scene.hidden}
 cosmos(pose,stamp);latest=pose;send()
 cards.forEach((c,i)=>{
 const s=Object.values(spec.layouts[w/h<.8?'phone':'wide'].objects)[i]
 const [u,v]=s.screen,a=s.turnDeg,f=Math.max(0,1-Math.abs(phase-i))
 const zed=s.cssZ/1500+f*.05, dx=(u-.5)*(1-zed),dy=(v-.5)*(1-zed)
 const vars={dx:w*dx+'px',dy:h*dy+'px',dz:radial*zed+'px',bank:(i-2)*1.7+drift*7+'deg',yaw:a*(1-f*.86)+drift*17+'deg',scale:.84+.23*f,light:.82+.18*f,alpha:1}
 for(const k in vars)c.style.setProperty('--'+k,vars[k])
 c.classList.toggle('front',n===i)
 })

if(n===focus)return
 focus=n
 $('#open').href=cards[n].href;$('#open').textContent=names[n]
 $('#count').textContent='0'+(n+1)+' / 0'+cards.length
 buttons.forEach((b,i)=>b.setAttribute('aria-current',i===n))
 $('#back').disabled=n===0;$('#next').disabled=n===last
}
function measure(){
 start=host.getBoundingClientRect().top+scrollY
 step=(host.offsetHeight-$('.pin').offsetHeight)/last||1
 if(scene.hidden)return;const w=scene.clientWidth,h=scene.clientHeight
 const rad=Math.min(w*(w<760?.60:.412),h*.86)
 scene.style.setProperty('--radius',rad+'px');scene.style.setProperty('--persp',rad*2.95+'px')
 radial=rad*2.95;size();draw()
}
function mode(list){
 scene.hidden=list;dir.hidden=!list;toggle.textContent=list?'Spatial view':'List view'
 toggle.hidden=motion.matches;host.classList.toggle('active',!list);measure();send()
}
toggle.onclick=()=>{mode(!scene.hidden);window.scrollTo(0,start)}
$('#back').onclick=()=>go(focus-1);$('#next').onclick=()=>go(focus+1)
r.addEventListener('keydown',e=>{
 if(scene.hidden||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault();const i=Math.min(last,Math.max(0,focus+(e.key==='ArrowLeft'?-1:1)))
 buttons[i].focus({preventScroll:true});go(i)
})
motion.onchange=()=>mode(motion.matches)
addEventListener('scroll',()=>{queue()},{passive:true})
addEventListener('resize',measure);addEventListener('load',measure)
new ResizeObserver(measure).observe(document.body)
mode(motion.matches)
})()


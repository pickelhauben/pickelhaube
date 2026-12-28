// Website sound: one quiet music loop and a few effects, on the homepage and the photography page.
// Off until the button is pressed: nothing is requested, created or played before that, and nothing is remembered between pages.
// Original music and effects; instrument notes from the University of Iowa samples (see licenses/Sound-license.txt).
(()=>{
const AUDIO=new URL('audio/',document.currentScript.src)
const PAD=.5, LOOP=45.93   // the music file holds half a second of its own loop on each side
const MUSIC=10**(-10/20), HEAD=10**(-3/20)   // the music starts quiet; fixed headroom, so music and effects together cannot clip
const CUES={reform:'reform','view-worldview':'preview','view-research':'preview','view-art':'preview','view-practice':'preview','view-person':'preview',enter:'threshold',return:'threshold','page-forward':'page','page-back':'page'}
const GAP={reform:1.2,preview:.25,threshold:.8,page:.2}
const voices={}, last={}, loading={}, log=[]
let on=false,volume=100,ctx=null,master,track=null,wake=null,serial=0
const ramp=(p,v,sec)=>{const t=ctx.currentTime;p.cancelScheduledValues(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(v,t+sec)}
const level=()=>HEAD*(volume/100)**2

// ---------- the button and its volume ----------
const el=(tag,attrs={},...kids)=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v)}n.append(...kids);return n}
const button=el('button',{type:'button','aria-pressed':'false',onclick:()=>on?stop():start()},'Sound off')
const slider=el('input',{type:'range',min:0,max:100,step:5,value:volume,'aria-label':'Sound volume',oninput:e=>{volume=+e.target.value;if(ctx)ramp(master.gain,level(),.05)}})
slider.hidden=true
const say=el('span',{role:'status',class:'site-sound-say'})
const box=el('div',{class:'site-sound',role:'group','aria-label':'Sound'},button,slider,say)
// The photobook listens for keys and drags on the whole page; keep these to themselves.
for(const t of['keydown','pointerdown','pointerup','wheel'])box.addEventListener(t,e=>e.stopPropagation())
document.body.append(box)

// ---------- sound ----------
function load(name){return loading[name]??=(async()=>{
 const get=async ext=>{const r=await fetch(new URL(name+ext,AUDIO));if(!r.ok)throw Error(r.status);return ctx.decodeAudioData(await r.arrayBuffer())}
 if(new Audio().canPlayType('audio/webm; codecs="opus"'))try{return await get('.webm')}catch(e){}
 return get('.mp3')
})().catch(e=>{delete loading[name];throw e})}
async function start(){
 const id=++serial,AC=window.AudioContext||window.webkitAudioContext
 if(!AC){say.textContent='This browser cannot play the sound.';return}
 on=true;button.textContent='Sound on';button.setAttribute('aria-pressed','true');slider.hidden=false;say.textContent=''
 try{
  ctx=new AC();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
  await ctx.resume();if(id!==serial)return
  ramp(master.gain,level(),.3)
  const b=await load('browse');if(id!==serial)return
  smooth(b)
  const node=ctx.createBufferSource(),g=ctx.createGain();node.buffer=b;node.loop=true;node.loopStart=PAD;node.loopEnd=PAD+LOOP
  g.gain.value=0;node.connect(g).connect(master);node.start(0,PAD);ramp(g.gain,MUSIC,1.2);track=node
  // The effects this page can make, fetched once the music is going.
  const page=document.querySelector('#perspectives')?Object.keys(CUES).filter(n=>CUES[n]!=='page'):['page-forward','page-back']
  for(const n of page)load(n).catch(()=>{})
  if(page.includes('reform'))startWake()
 }catch(e){if(id===serial){stop();say.textContent='The sound could not load.'}}
}
function stop(){
 serial++;on=false;button.textContent='Sound off';button.setAttribute('aria-pressed','false');slider.hidden=true;say.textContent=''
 if(!ctx)return
 const old=ctx;ramp(master.gain,0,.05);ctx=null;track=null;wake=null
 for(const k in voices)delete voices[k];for(const k in loading)delete loading[k]
 setTimeout(()=>old.close(),80)
}
// Compression makes the two ends of a loop differ a little: ease the last quarter second into what comes before the start.
function smooth(b){const r=b.sampleRate,n=r>>2,a=Math.round(PAD*r),e=Math.round((PAD+LOOP)*r);for(let c=0;c<b.numberOfChannels;c++){const x=b.getChannelData(c);for(let i=0;i<n;i++){const u=(i+1)/n;x[e-n+i]=x[e-n+i]*(1-u)+x[a-n+i]*u}}}
// One voice for each kind of effect, never piled up. One that has not loaded within 0.6 s of the action is skipped.
function cue(name,at=performance.now()){
 if(!ctx||!on)return
 const group=CUES[name],now=ctx.currentTime,mine=serial
 if(last[group]!=null&&now>=last[group]&&now-last[group]<GAP[group])return
 last[group]=now
 load(name).then(b=>{
  if(!ctx||mine!==serial||performance.now()-at>600)return
  const old=voices[group];if(old){ramp(old.gain.gain,0,.06);try{old.node.stop(ctx.currentTime+.08)}catch(e){}}
  const node=ctx.createBufferSource(),g=ctx.createGain();node.buffer=b;node.connect(g).connect(master);node.start()
  const v=voices[group]={node,gain:g};node.onended=()=>{if(voices[group]===v)delete voices[group];g.disconnect()}
  log.push(name);if(log.length>50)log.shift()
 }).catch(()=>{})
}
// The dust's own sound while the Atlas is dragged: its level and colour follow the hand, its side follows where the hand is.
function startWake(){
 load('wake').then(b=>{if(!ctx||wake)return;const node=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain()
  node.buffer=b;node.loop=true;f.type='lowpass';f.frequency.value=1500;g.gain.value=0;node.connect(f).connect(g).connect(p).connect(master);node.start();wake={filter:f,gain:g,pan:p,quiet:0}}).catch(()=>{})
}
function stir(speed,x){
 if(!wake||!ctx)return
 const v=Math.min(1,speed),t=ctx.currentTime
 wake.gain.gain.setTargetAtTime(Math.sqrt(v),t,.06);wake.filter.frequency.setTargetAtTime(900+7000*v,t,.08)
 if(wake.pan.pan)wake.pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,x*2-1))*.55,t,.08)
 clearTimeout(wake.quiet);wake.quiet=setTimeout(settle,110)
}
function settle(){if(wake&&ctx)wake.gain.gain.setTargetAtTime(0,ctx.currentTime,.18)}
document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden){settle();ctx.suspend()}else ctx.resume()})
addEventListener('pagehide',stop)

// ---------- what on the page makes which sound ----------
const host=document.querySelector('#perspectives')
if(host){
 const root=host.shadowRoot,scene=root?.querySelector('#scene'),title=root?.querySelector('.name')
 if(scene&&title){
  const WHO={Worldview:'worldview',Philosophy:'worldview',History:'worldview',Economics:'worldview',Research:'research',Art:'art',Photography:'art',Poetry:'art',Practice:'practice',PhaPhor:'practice',ESA:'practice',Person:'person','Three names':'person'}
  let chosen='',turning=false,leaving=false,hand=null,travel=0
  new MutationObserver(()=>{const name=title.textContent;if(name===chosen)return;const was=chosen;chosen=name;if(leaving)return
   if(name&&WHO[name])cue('view-'+WHO[name]);else if(!name&&was)cue('return')}).observe(title,{childList:true,characterData:true,subtree:true})
  new MutationObserver(()=>{
   const now=scene.classList.contains('turning')
   if(now&&!turning)travel=0
   if(!now&&turning){settle();hand=null;if(travel>40)cue('reform')}
   turning=now
   const gone=!!host.departure   // the flight into a perspective
   if(gone&&!leaving){cue('enter');settle();if(ctx){const c=ctx;setTimeout(()=>{if(ctx===c)ramp(master.gain,0,.25)},800)}}
   if(!gone&&leaving&&ctx)ramp(master.gain,level(),.3)
   leaving=gone
  }).observe(scene,{attributes:true,attributeFilter:['class','style']})
  root.addEventListener('pointermove',e=>{
   if(!turning){hand=null;return}
   const t=e.timeStamp;if(hand){const dx=e.clientX-hand.x,dt=Math.max(8,t-hand.t);travel+=Math.abs(dx);stir(Math.abs(dx)/dt,e.clientX/innerWidth)}
   hand={x:e.clientX,t}
  },{passive:true})
  for(const t of['pointerup','pointercancel'])root.addEventListener(t,()=>{hand=null;settle()},{passive:true})
  scene.addEventListener('pointerleave',settle,{passive:true})
 }
 // The menu and the help card open over the same corner: the button steps aside for them.
 const covers=[...(root?.querySelectorAll('#panel,#help')??[])]
 const aside=()=>box.classList.toggle('aside',covers.some(e=>!e.hidden))
 for(const e of covers)new MutationObserver(aside).observe(e,{attributes:true,attributeFilter:['hidden']})
 if(covers.length)aside()
}else{
 // The photography page: photobooks.js says when a leaf turns. The button sits low on the shelf and high over an open book.
 addEventListener('sound:turn',e=>cue(e.detail.forward?'page-forward':'page-back'))
 addEventListener('sound:turnstop',()=>{const v=voices.page;if(v&&ctx)ramp(v.gain.gain,0,.06)})
 const reader=document.querySelector('#reader')
 if(reader){const place=()=>box.classList.toggle('low',reader.hidden);place();new MutationObserver(place).observe(reader,{attributes:true,attributeFilter:['hidden']})}
}
window.siteSound={state:()=>({on,volume,playing:!!track,context:ctx?.state??null,voices:Object.keys(voices).length,wake:wake?+wake.gain.gain.value.toFixed(3):null,master:ctx?+master.gain.value.toFixed(3):null,log:log.slice()})}
})()

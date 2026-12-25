(()=>{
const [i,time]=(() => {try{return JSON.parse(sessionStorage.getItem('atlas-door')||'[]')}catch{return []}})()
try{sessionStorage.removeItem('atlas-door')}catch{}
if(!(Date.now()-time<4500)||matchMedia('(prefers-reduced-motion: reduce)').matches)return
const el=document.createElement('div'),s=el.attachShadow({mode:'open'})
s.append(document.querySelector('#entry').content.cloneNode(true))
const a=s.querySelectorAll('.print')[i]
if(!a||a.pathname!==location.pathname)return
el.inert=true;el.style.cssText='position:fixed;inset:0;z-index:2147483647;pointer-events:none'
s.querySelector('#scene').hidden=false
s.querySelectorAll('.print').forEach(b=>{if(a!==b)b.remove()})
s.querySelector('#open').textContent=s.querySelector('#directory').children[i].textContent
const css=document.createElement('style')
css.textContent='.world,.identity,.hint,.rail,.bar>*,.portrait,button,#count,#directory,.print:after{visibility:hidden!important}.pin{height:100svh}#scene .gallery a.print{transform:translate(-50%,-50%) scale(1.35);opacity:1;filter:none!important}'
s.append(css);document.body.append(el)
document.documentElement.dataset.arrived=s.querySelector('#open').textContent
el.animate([{opacity:1},{opacity:1,offset:.25},{opacity:0,transform:'scale(1.08)'}],{duration:680,fill:'forwards'}).finished.then(()=>el.remove())
})()

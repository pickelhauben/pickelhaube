import { createCurl } from './photobooks/curl.js';
// The contact sheet in the page is the single source of photographs, order and alt text.
// Without this script the sheet still works: each photograph links to its full-size file.

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const albums = [...document.querySelectorAll('.row')].map((row) => ({
  slug: row.id,
  title: row.dataset.title,
  photos: [...row.querySelectorAll('.strip a')].map((link, i) => {
    const image = link.querySelector('img');
    const [w, h] = ['width', 'height'].map((side) => +image.getAttribute(side));
    const files = image.srcset
      .split(',')
      .map((part) => part.trim().split(' '))
      .map(([url, width]) => ({ url, width: parseInt(width) }));
    const { place, fold, group } = link.dataset;
    return {
      i,
      link,
      alt: image.alt,
      w,
      h,
      files,
      place,
      group,
      fold: +(fold ?? 0.5),
      title: link.querySelector('.plate-name')?.textContent.trim().replace(/^\d+\.\s*/, '') ?? '',
      details: link.querySelector('.plate-details')?.textContent.trim() ?? '',
      story: link.querySelector('.plate-story')?.textContent.trim() ?? '',
    };
  }),
}));
const books = [...document.querySelectorAll('.vol')];
const reader = $('reader');
const stage = $('stage');
const full = $('full');
const shelf = $('shelf');
const behind = [...document.querySelectorAll('.skip-link,.site-header,.room,.sheet,.endpaper')];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
const mix = (a, b, k) => a + (b - a) * k;
const el = (tag, name = '', css = '') => {
  const node = document.createElement(tag);
  node.className = name;
  node.style.cssText = css;
  return node;
};

let album = 0;
let at = 0; // the opening on show; 0 is the title page
let openings = [];
let page = {}; // the page size and how the book sits on this screen
let busy = false;
let waiting = []; // serialize all accepted page turns
let generation = 0; // invalidate work when a book closes or the viewport changes
let reading = false; // explicit narrow-screen reading fallback, never automatic
let pushed = false; // this visit to the reader added a history entry
let opener = null;
let zoomed = null;
let frame = 0;

/* ---------- Pages ---------- */

function measure() {
  const W=stage.clientWidth,H=stage.clientHeight;
  const small=W<760 && W/2<310;
  const one=small&&reading;
  let w,h,scale=1;
  if(one){
    w=Math.min(W-30,(H-40)*.68,640);
    h=Math.min(H-40,w/.68);
  }else{
    const fit=Math.min((H-84)*.82,(W-30)/2,820);
    w=Math.max(fit,small?360:0);
    h=w/.82;
    scale=fit/w;
  }
  w=Math.round(w);h=Math.round(h/2)*2;
  const sq=Math.max(3,Math.round(w*.014));
  page={W,H,w,h,sq,one,scale,shift:one?-Math.round(w/2):0};
  for(const [name,value] of Object.entries({pw:w,ph:h,sq,shift:page.shift}))
    reader.style.setProperty('--'+name,value+'px');
  reader.style.setProperty('--book-scale',scale);
  reader.classList.toggle('one',one);
  const read=$('read-mode');
  read.hidden=!small;
  read.textContent=one?'Spread':'Read';
  read.setAttribute('aria-pressed',String(one));
  clearSurfaces();
}

/** A physical page carries its own typeset photo captions; grouped images share that page. */
const textCanvas = document.createElement('canvas').getContext('2d');
const serif = () => getComputedStyle(reader).getPropertyValue('--serif').trim();
const sans = () => getComputedStyle(reader).getPropertyValue('--font-sans').trim();
function wrap(value, size, family, weight, width) {
  textCanvas.font = weight+' '+size+'px '+family;
  const lines = [];
  let line = '';
  for (const word of value.split(/\s+/)) {
    if (line && textCanvas.measureText(line+' '+word).width > width) { lines.push(line); line=word; }
    else line += (line?' ':'')+word;
  }
  if(line)lines.push(line);
  return lines.length || 1;
}
function typography(photo, width, compact=false) {
  const unit = page.one ? 1 : Math.min(1.25, page.w/420);
  const title = (compact ? 19 : 23)*unit;
  const detail = (compact ? 11 : 12)*unit;
  const story = (compact ? 11.5 : 13)*unit;
  const entries=[
    {value:photo.title,size:title,font:serif(),weight:600,leading:1.12,color:'#252321'},
    {value:photo.details,size:detail,font:sans(),weight:500,leading:1.35,color:'#5e5142'},
    {value:photo.story,size:story,font:sans(),weight:400,leading:1.4,color:'#39332e'}
  ].filter(e=>e.value);
  let height=0;
  for(const e of entries){ e.top=height; e.height=wrap(e.value,e.size,e.font,e.weight,width)*e.size*e.leading+2; height+=e.height+3; }
  return {entries,height};
}
function layOut({ photos }) {
  const {w,h,one}=page;
  const result=[{photos:[],labels:[],groups:[],title:true,folios:{left:null,right:null}}];
  const margin=w*.09,inner=w-2*margin,bottom=Math.max(23,w*.045);
  let folio=2,pending=[];
  const seen=new Set();
  const rect=(photo,maxW,maxH,cx,y)=>{
    const ratio=photo.w/photo.h,width=Math.min(maxW,maxH*ratio),height=width/ratio;
    return {photo,x:cx-width/2,y,w:width,h:height};
  };
  const label=(photo,x,y,width,compact=false)=>({photo,x,y,width,...typography(photo,width,compact)});
  // Every ordinary image occupies a single physical page, with its own safe margins.
  function photoPage(photo){
    const note=label(photo,margin,0,inner);
    const gap=Math.max(8,w*.022);
    const maxH=Math.max(45,h-bottom-margin-note.height-gap);
    const spot=rect(photo,inner,maxH,w/2,0);
    const used=spot.h+note.height+gap;
    spot.y=Math.max(margin*.55,(h-bottom-used)/2);
    note.y=spot.y+spot.h+gap;
    return {photos:[spot],labels:[note],groups:[]};
  }
  // A related pair is one composed page, never two arbitrary adjacent spreads.
  function groupPage(members,name){
    const compact=true,gap=Math.max(5,w*.015),top=Math.max(10,margin*.58),headerH=Math.max(22,w*.048);
    const notes=members.map(p=>label(p,margin,0,inner,compact));
    const textTotal=notes.reduce((n,p)=>n+p.height,0);
    const maxH=Math.max(28,(h-bottom-top-headerH-textTotal-gap*(2*members.length-1))/members.length);
    const spots=[];let y=top+headerH;
    for(let i=0;i<members.length;i++){
      const spot=rect(members[i],inner,maxH,w/2,y);spots.push(spot);
      y+=spot.h+gap;notes[i].y=y;y+=notes[i].height+gap;
    }
    const offset=Math.max(0,(h-bottom-y)/2);
    spots.forEach(p=>p.y+=offset);notes.forEach(n=>n.y+=offset);
    return {photos:spots,labels:notes,groups:[{text:name,x:margin,y:top+offset,width:inner,size:Math.max(17,Math.min(25,w*.045))}]};
  }
  function compose(left,right){
    const spread={photos:[],labels:[],groups:[],folios:{left:left?.folio??null,right:right?.folio??null}};
    for(const [name,content] of [['left',left],['right',right]]){
      if(!content)continue;
      const offset=name==='left'?-w:0;
      spread.photos.push(...content.photos.map(p=>({...p,x:p.x+offset})));
      spread.labels.push(...content.labels.map(p=>({...p,x:p.x+offset})));
      spread.groups.push(...content.groups.map(g=>({...g,x:g.x+offset,side:name})));
    }
    result.push(spread);
  }
  function flush(){
    if(!pending.length)return;
    if(pending.length===1){pending.push({folio:folio++,photos:[],labels:[],groups:[]})}
    compose(pending[0],pending[1]);pending=[];
  }
  function addPage(content){
    content.folio=folio++;
    if(one){compose(null,content);return}
    pending.push(content);if(pending.length===2)flush();
  }
  function grand(photo){
    flush();
    const left=folio++,right=folio++;
    if(one){const p=photoPage(photo);p.folio=left+'–'+right;compose(null,p);return}
    const note=label(photo,margin,0,inner);
    const gap=Math.max(10,w*.022),maxWidth=(w-margin*.6)/Math.max(photo.fold,1-photo.fold);
    const spot=rect(photo,maxWidth,h-bottom-margin-note.height-gap,0,0);
    spot.x=-spot.w*photo.fold;
    const used=spot.h+note.height+gap;
    spot.y=Math.max(margin*.55,(h-bottom-used)/2);
    note.y=spot.y+spot.h+gap;
    result.push({photos:[spot],labels:[note],groups:[],folios:{left,right},grand:true});
  }
  for(const photo of photos){
    if(seen.has(photo.i))continue;
    if(photo.group){
      const members=photos.filter(p=>p.group===photo.group);
      members.forEach(p=>seen.add(p.i));addPage(groupPage(members,photo.group));
    }else{
      seen.add(photo.i);
      if(photo.place==='spread')grand(photo);else addPage(photoPage(photo));
    }
  }
  flush();
  return result;
}
const opening = (i) =>
  Math.max(
    0,
    openings.findIndex((o) => o.photos.some(({ photo }) => photo.i === i)),
  );

/* A page is described once, and drawn twice: as HTML at rest and on a canvas while it turns. */
const FOLD = [
  [0, 0.24],
  [0.004, 0.1],
  [0.02, 0.035],
  [0.07, 0],
  [1, 0],
];
const foldCss = (side) =>
  `linear-gradient(${side === 'left' ? 270 : 90}deg,${FOLD.map(([x, a]) => `rgb(20 14 10/${a}) ${x * 100}%`)})`;
const images = new Map();

/** The smallest file that is sharp at this size, decoded and kept. */
function load({ photo, w }) {
  const need = w * Math.min(devicePixelRatio || 1, 2) * 0.92;
  const { url } = photo.files.find(({ width }) => width >= need) ?? photo.files.at(-1);
  if (!images.has(url)) {
    const image = new Image();
    image.src = url;
    images.set(url, { image, ready: image.decode().catch(() => {}) });
  }
  return images.get(url);
}
const fetchAround = (n) =>
  [n, n + 1, n - 1].forEach((i) => openings[i]?.photos.forEach((place) => load(place)));
const ready = (...which) =>
  Promise.all(which.flatMap((n) => openings[n]?.photos.map((place) => load(place).ready) ?? []));

/** What lies on one side of an opening. Left x runs from the page's own left edge. */
function side(n, name) {
  const from = name === 'left' ? -page.w : 0;
  const o = openings[n];
  if (!o) return { name, items: [], labels: [] };
  if (o.title && name === 'left') return { name, end: true, items: [], labels: [] };
  return {
    name,
    title: o.title,
    group: o.groups?.filter(group=>group.side===name).map(group=>({...group,x:group.x-from}))[0],
    folio:o.folios?.[name],
    labels: (o.labels??[]).filter(label=>name==='left'?label.x<0:label.x>=0).map(label=>({...label,x:label.x-from})),
    items: o.photos
      .filter(({ x, w }) => (name === 'left' ? x < -0.5 : x + w > 0.5))
      .map((place) => ({ ...place, x: place.x - from })),
  };
}
const lines = () => {
  const { w, h } = page;
  const { title } = albums[album];
  const size = Math.min(w * 0.135, (w * 1.55) / title.length);
  return [
    { text: title, y: h * 0.4, font: 600, size, ink: '#2a2024' },
    { text: 'Lawrence Zhang', y: h * 0.4 + w * 0.085, font: 500, size: w * 0.046, ink: '#6b5d5a' },
  ];
};

function html({ name, end, title, items, labels = [], group, folio }) {
  const { w, h } = page;
  const node = el('div', `page${end ? ' end' : ''}`);
  node.style.setProperty('--fold', foldCss(name));
  if (title) {
    const svg = lines().map(
      ({ text, y, font, size, ink }) =>
        `<text x="${w / 2}" y="${y}" text-anchor="middle" fill="${ink}" style="font:${font} ${size}px var(--serif)">${text}</text>`,
    );
    node.innerHTML = `<svg width="${w}" height="${h}" aria-hidden="true">${svg.join('')}</svg>`;
  }
  items.forEach((place) => {
    const image = new Image();
    image.decoding = 'sync';
    image.alt = '';
    image.draggable = false;
    image.src = load(place).image.src;
    image.style.cssText = `left:${place.x}px;top:${place.y}px;width:${place.w}px;height:${place.h}px`;
    node.append(image);
  });

  for (const label of labels) {
    const caption=el('div','book-caption',`left:${label.x}px;top:${label.y}px;width:${label.width}px`);
    for(const line of label.entries){
      const p=el('p','',`font:${line.weight} ${line.size}px/${line.leading} ${line.font};color:${line.color};margin:0 0 4px`);
      p.textContent=line.value;caption.append(p);
    }
    node.append(caption);
  }
  if(group){
    const heading=el('h3','book-group',`left:${group.x}px;top:${group.y}px;width:${group.width}px;font-size:${group.size}px`);
    heading.textContent=group.text;
    if(group.intro===true){
      const panel=el('div','book-group-intro',`left:${group.x}px;top:${group.y}px;width:${group.width}px`);
      const kicker=el('p','book-group-kicker');kicker.textContent=group.album;panel.append(kicker);
      heading.style.cssText=`font-size:${group.size}px;position:static;width:auto`;panel.append(heading);
      const titles=el('p','book-group-titles');titles.textContent=group.titles;panel.append(titles);
      for(const story of group.stories){
        const text=el('p','book-group-story');text.textContent=story.text;panel.append(text);
      }
      node.append(panel);
    }else node.append(heading);
  }
  if(folio!=null){const number=el('span','book-folio '+name,'font-size:'+Math.max(10,w*.022)+'px');number.textContent=folio;node.append(number)}
  return node;
}

/** The book at rest: plain HTML, flat and sharp. */
function place(preferred) {
  const { photos } = albums[album];
  const o = openings[at];
  $('left').replaceChildren(html(side(at, 'left')));
  $('right').replaceChildren(html(side(at, 'right')));
  $('photos').replaceChildren(
    ...o.photos.map((spot) => {
      const { photo, x, y, w, h } = spot;
      const button = el(
        'button',
        '',
        `left:${x}px;top:${y - page.h / 2}px;width:${w}px;height:${h}px`,
      );
      button.setAttribute('aria-label', `View photograph ${photo.i + 1} whole. ${photo.alt}`);
      button.onclick = () => enlarge(photo, button);
      return button;
    }),
  );
  thickness(at);
  const last = at === openings.length - 1;
  const numbers=[o.folios?.left,o.folios?.right].filter(n=>n!=null);
  $('count').textContent=numbers.length?(numbers.length===2?'Pages ':'Page ')+numbers.join('–'):'Title page';
  $('prev').disabled = !at;
  $('pull-back').hidden = !at;
  $('pull-next').hidden = last;
  $('next').textContent = last ? 'Next book' : 'Next';
  const following = albums[(album + 1) % albums.length].title;
  $('next').setAttribute('aria-label', last ? `Next book: ${following}` : 'Next page');
  const chosen=o.photos.some(({photo})=>photo.i===preferred)?preferred:(o.photos[0]?.photo.i??-1);
  const hash = address(album, chosen+1);
  if (location.hash !== hash) history.replaceState(history.state, '', hash);
  fetchAround(at);
  if(!still.matches)prefetchSurfaces(at);
}
function thickness(n) {
  const all = page.sq * 0.75;
  const done = openings.length > 1 ? n / (openings.length - 1) : 1;
  const [left, right] = reader.querySelectorAll('.stack.left,.stack.right');
  left.style.width = `${1 + all * done * 0.9}px`;
  right.style.width = `${1 + all * (1 - done) * 0.9}px`;
}
const address = (n, number) => `#${albums[n].slug}-${number}`;

/* ---------- Turning a page ---------- */


function run(ms, draw, done) {
  cancelAnimationFrame(frame);
  const start=performance.now();
  const step=now=>{const t=clamp((now-start)/ms);draw(t);if(t<1)frame=requestAnimationFrame(step);else done();};
  frame=requestAnimationFrame(step);
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function drain(){
  busy=false;
  const next=waiting.shift();
  if(next&&!reader.hidden&&!closing)void turn(next);
}

/* The original flexible paper mesh uses pre-rendered, cached paper faces.
   The static DOM stays sharp at rest; its exact text positions are used for textures. */
const TURN_MS=1220;
let curl=null,curlFrame=0,finishCurl=null;
let surfaces=new Map(),surfaceVersion=0;
const paper=new Image();paper.src='/photobooks/paper.webp';
const paperReady=paper.decode().catch(()=>{});
function clearSurfaces(){surfaces=new Map();surfaceVersion++}
function clearLeaf(){
  cancelAnimationFrame(curlFrame);
  finishCurl?.();finishCurl=null;
  reader.classList.remove('turning','turning-sheet');
  $('curl').dataset.progress='';
}
const textureScale=()=>Math.min(1.5,Math.max(1,devicePixelRatio||1));
function renderText(ctx,host){
  const origin=host.getBoundingClientRect();
  const blocks=host.querySelectorAll('.book-caption p,.book-group,.book-group-kicker,.book-group-titles,.book-group-story,.book-folio');
  for(const block of blocks){
    const text=block.firstChild;
    if(!text||text.nodeType!==Node.TEXT_NODE)continue;
    const cs=getComputedStyle(block);
    ctx.font=cs.fontStyle+' '+cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
    ctx.fillStyle=cs.color;ctx.textAlign='left';ctx.textBaseline='alphabetic';
    if('letterSpacing' in ctx)ctx.letterSpacing=cs.letterSpacing==='normal'?'0px':cs.letterSpacing;
    const range=document.createRange(),lines=[];
    for(let i=0;i<text.length;i++){
      range.setStart(text,i);range.setEnd(text,i+1);
      const box=range.getBoundingClientRect();
      if(!box.height)continue;
      const last=lines.at(-1);
      if(last&&Math.abs(last.top-box.top)<1)last.value+=text.data[i];
      else lines.push({top:box.top,x:box.left,value:text.data[i]});
    }
    for(const line of lines){
      const value=cs.textTransform==='uppercase'?line.value.toUpperCase():cs.textTransform==='lowercase'?line.value.toLowerCase():line.value;
      const metrics=ctx.measureText(value);
      const ascent=metrics.fontBoundingBoxAscent??parseFloat(cs.fontSize)*.83;
      ctx.fillText(value,line.x-origin.left,line.top-origin.top+ascent);
    }
  }
}
async function renderSurface(layout,dimensions,scale){
  await Promise.all([paperReady,document.fonts?.ready,...layout.items.map(place=>load(place).ready)]);
  if(layout.items.some(place=>!load(place).image.naturalWidth))throw Error('Page image not decoded');
  // A disconnected old-size surface is never used after resizing.
  if(dimensions!==page)throw Error('Page resized');
  const {w,h}=dimensions,canvas=document.createElement('canvas');
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.scale(canvas.width/w,canvas.height/h);
  ctx.fillStyle=layout.end?reader.style.getPropertyValue('--end'):'#f5f2eb';
  ctx.fillRect(0,0,w,h);
  if(!layout.end&&paper.naturalWidth){ctx.fillStyle=ctx.createPattern(paper,'repeat');ctx.fillRect(0,0,w,h)}
  if(layout.title){
    ctx.textAlign='center';ctx.textBaseline='alphabetic';
    for(const line of lines()){ctx.font=line.font+' '+line.size+'px '+serif();ctx.fillStyle=line.ink;ctx.fillText(line.text,w/2,line.y)}
  }
  for(const item of layout.items)ctx.drawImage(load(item).image,item.x,item.y,item.w,item.h);
  // Actual DOM line boxes ensure headings and captions do not drift or wrap differently during a turn.
  if(layout.labels?.length||layout.group||layout.folio!=null){
    const host=el('div','texture-host',`position:fixed;left:-20000px;top:0;width:${w}px;height:${h}px;visibility:hidden;pointer-events:none`);
    host.append(html(layout));reader.append(host);
    try{renderText(ctx,host)}finally{host.remove()}
  }
  const gradient=layout.name==='left'?ctx.createLinearGradient(w,0,0,0):ctx.createLinearGradient(0,0,w,0);
  for(const [x,a] of FOLD)gradient.addColorStop(x,'rgba(20,14,10,'+a+')');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  return canvas;
}
function surface(n,name){
  const key=n+':'+name;
  const existing=surfaces.get(key);if(existing)return existing;
  const version=surfaceVersion;
  const promise=renderSurface(side(n,name),page,textureScale()).catch(()=>null);
  surfaces.set(key,promise);
  if(surfaces.size>12){for(const old of surfaces.keys()){if(old!==key){surfaces.delete(old);break}}}
  return promise.then(value=>version===surfaceVersion?value:null);
}
function prefetchSurfaces(n){
  const version=surfaceVersion;
  const work=()=>{if(version!==surfaceVersion||reader.hidden)return;for(const i of [n,n+1,n-1])if(openings[i]){
    surface(i,'right');if(!page.one)surface(i,'left');
  }};
  if('requestIdleCallback' in window)requestIdleCallback(work,{timeout:240});else setTimeout(work,20);
}
async function curlFaces(to,forward){
  const [early,late]=forward?[at,to]:[to,at];
  // Right-side texture stays the same regardless of direction; the reverse is
  // the destination left page (or the manually selected reading layout).
  return Promise.all([surface(early,'right'),surface(late,page.one?'right':'left')]);
}
function curlTurn(to,forward,faces){
  if(!faces.every(Boolean))return Promise.resolve();
  curl??=createCurl($('curl'));
  if(!curl||curl.lost())return Promise.resolve();
  const {W,H,w,h,shift,scale}=page;
  const [early,late]=forward?[at,to]:[to,at];
  try{
    curl.fit({width:W,height:H,w:w*scale,h:h*scale,shift:shift*scale,rise:0,scale:textureScale()});
    curl.pages(...faces);
    curl.draw(forward?0:1,.82,forward);
  }catch{return Promise.resolve()}
  $('left').replaceChildren(html(side(early,'left')));
  $('right').replaceChildren(html(side(late,'right')));
  $('photos').replaceChildren();
  reader.classList.add('turning');
  const canvas=$('curl');
  return new Promise(resolve=>{
    finishCurl=resolve;
    const start=performance.now();
    dispatchEvent(new CustomEvent('sound:turn',{detail:{forward}}));
    function step(now){
      const raw=clamp((now-start)/TURN_MS);
      // Slow start and settle, but keep the bent sheet visible through the middle.
      const progress=.85*raw+.15*(.5-.5*Math.cos(Math.PI*raw));
      canvas.dataset.progress=raw.toFixed(3);
      if(curl.lost()){finishCurl=null;resolve();return}
      try{curl.draw(forward?progress:1-progress,.82,forward)}catch{finishCurl=null;resolve();return}
      if(raw<1)curlFrame=requestAnimationFrame(step);else{finishCurl=null;resolve()}
    }
    curlFrame=requestAnimationFrame(step);
  });
}
async function turn(step) {
  if(reader.hidden||closing||!full.hidden)return;
  if(busy){if(waiting.length<12)waiting.push(step);return;}
  const to=at+step;
  if(to<0){waiting=[];return leave()}
  if(to>=openings.length){waiting=[];return nextBook()}
  busy=true;
  const token=generation;
  // Neighbor pages are prefetched. Bound the rare decode delay; don't block the UI.
  await Promise.race([ready(at,to),delay(200)]);
  if(token!==generation||reader.hidden||closing)return;
  if(!still.matches){
    const faces=await Promise.race([curlFaces(to,step>0),delay(600).then(()=>[])]);
    if(token!==generation||reader.hidden||closing)return;
    await curlTurn(to,step>0,faces);
    if(token!==generation||reader.hidden||closing){dispatchEvent(new CustomEvent('sound:turnstop'));return}
    clearLeaf();
  }
  if(still.matches)dispatchEvent(new CustomEvent('sound:turn',{detail:{forward:step>0}}));
  at=to;place();
  drain();
}

let drag=null;
let dragged=0;
stage.addEventListener('pointerdown',e=>{
  if(e.button||!e.isPrimary||reader.hidden||closing)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
});
addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag=null;
  if(Math.abs(dx)<42||Math.abs(dx)<Math.abs(dy)*1.25)return;
  dragged=performance.now();
  void turn(dx<0?1:-1);
});
addEventListener('pointercancel',()=>{drag=null});
stage.addEventListener('click',e=>{
  if(performance.now()-dragged<350){e.stopPropagation();e.preventDefault()}
},true);

/* ---------- Taking a book from the shelf, and putting it back ---------- */

/** Stand a copy of the shelf's book on the stage. k: 0 on the shelf, 1 open on the table. */
function copy(n) {
  const { w, h, sq, shift, W, H, scale } = page;
  const vol = books[n];
  const spot = vol.querySelector('.book');
  const width = w + sq;
  const height = h + sq * 2;
  const box = vol.getBoundingClientRect();
  const size = { w: spot.offsetWidth, h: spot.offsetHeight };
  const book = spot.cloneNode(true);
  const thick = parseFloat(vol.style.getPropertyValue('--thick'));
  const angle = parseFloat(vol.style.getPropertyValue('--turn'));
  book.style.cssText = `${vol.getAttribute('style')};--w:${width}px;--h:${height}px;--sq:${sq}px`;
  book.querySelector('img').sizes = `${Math.round(width * 0.72)}px`;
  const inside = html(side(at, 'left'));
  inside.style.cssText += `;inset:${sq}px 0 ${sq}px ${sq}px`;
  if (!page.one) book.querySelector('.inner').append(inside);
  book.querySelector('.leaf').append(html(side(at, 'right')));
  const from = {
    x: box.left + size.w / 2 - W / 2,
    y: box.top + size.h / 2 - H / 2,
    sx: size.w / width,
    sy: size.h / height,
  };
  const pose = (k) => {
    const go = ease(clamp(k * 1.5));
    const lid = ease(clamp(k * 1.55 - 0.55));
    const flat = ease(clamp(k * 1.25 - 0.1));
    // The closed book comes to the middle. It moves aside as the cover needs the room.
    const x = mix(mix(from.x, page.one ? 0 : width * 0.12, go), (width / 2 + shift)*scale, lid);
    const lift = Math.sin(Math.PI * go) * -14;
    const eye = 1 / mix(from.sx / 1700, 1 / 3400, go);
    const back = 1 - 0.13 * Math.sin(Math.PI * clamp(k)); // stands off a little while it opens
    const lean = mix(angle * (1 - go), 0, flat) + Math.sin(Math.PI * clamp(k * 1.1)) * angle * 0.25;
    book.style.transform =
      `translate(${x}px,${mix(from.y, 0, go) + lift}px) ` +
      `scale(${mix(from.sx, scale, go) * back},${mix(from.sy, scale, go) * back}) perspective(${eye}px) ` +
      `rotateX(${Math.sin(Math.PI * clamp(k * 1.05)) * 16}deg) rotateY(${lean}deg) ` +
      `translateZ(${-((thick * width) / 2 - 2) * flat}px)`;
    book.style.setProperty('--lid', lid);
    reader.style.setProperty('--room', clamp(k * 2.4));
  };
  return { book, pose };
}
function carry(n, opening, ms, done) {
  // A link to a photograph leaves the page scrolled down, with the shelf out of sight.
  const spot = books[n].getBoundingClientRect();
  if (spot.bottom < 0 || spot.top > innerHeight) scrollTo({ top: 0, behavior: 'instant' });
  const { book, pose } = copy(n);
  pose(opening ? 0 : 1);
  stage.append(book);
  reader.classList.add('moving');
  books[n].classList.add('taken');
  run(
    ms,
    (t) => pose(opening ? t : 1 - t),
    () => {
      books[n].classList.remove('taken');
      reader.classList.remove('moving');
      reader.style.removeProperty('--room');
      done();
      book.remove();
    },
  );
}

/** Show the reader with album n open at photograph i, or at its title page when i is -1. */
function show(n, i) {
  cancelAnimationFrame(frame);
  clearLeaf();
  reader.classList.remove('turning', 'moving', 'fading','page-forward','page-back');
  generation++;
  stage.querySelector(':scope > .book')?.remove();
  books.forEach((book) => book.classList.remove('taken'));
  drag = null;
  busy = false;
  waiting = [];
  const fresh = reader.hidden;
  album = n;
  behind.forEach((node) => (node.inert = true));
  reader.hidden = false;
  root.style.overflow = 'hidden';
  const cloth = books[n].style.getPropertyValue('--cloth').trim();
  const end = cloth.match(/\w\w/g).map((pair) => Math.round(parseInt(pair, 16) * 0.74));
  reader.style.setProperty('--cloth', cloth);
  reader.style.setProperty('--end', `rgb(${end})`);
  $('name').textContent = albums[n].title;
  measure();
  openings = layOut(albums[n]);
  at = i < 0 ? 0 : opening(i);
  place(i);
  if (fresh) stage.focus({ preventScroll: true });
}
function open(n, i, from) {
  opener = from;
  history.pushState(null, '', address(n, i + 1));
  pushed = true;
  show(n, i);
  if (i < 0) take(n);
}
/** Play the book's way from the shelf to the table. */
function take(n) {
  if (still.matches) return;
  busy = true;
  carry(n, true, 900, drain);
}
function nextBook() {
  const n = (album + 1) % albums.length;
  opener = books[n];
  const then = () => {
    show(n, -1);
    take(n);
  };
  if (still.matches) return then();
  busy = true;
  carry(album, false, 500, then);
}
function hide() {
  reader.hidden = true;
  behind.forEach((node) => (node.inert = false));
  root.style.overflow = '';
  busy = false;
  (opener ?? books[album]).focus({ preventScroll: true });
  opener = null;
}
let closing = false;
function close() {
  if (reader.hidden || closing) return;
  if (!full.hidden) shut();
  pushed = false;
  generation++;waiting=[];
  cancelAnimationFrame(frame);
  if (still.matches || reader.classList.contains('moving')) {
    show(album, -1);
    return hide();
  }
  clearLeaf();
  reader.classList.remove('turning','page-forward','page-back');
  // The physical leaf may have been midway across the book; restore the settled page.
  $('left').replaceChildren(html(side(at,'left')));
  $('right').replaceChildren(html(side(at,'right')));
  drag = null;
  busy = closing = true;
  const done = () => {
    closing = false;
    reader.style.opacity = '';
    hide();
  };
  // Opened from the contact sheet, the shelf is out of sight: fade back to the photograph there.
  if (opener && !books.includes(opener))
    return run(260, (t) => (reader.style.opacity = 1 - t), done);
  carry(album, false, 600, done);
}
function leave() {
  if (closing) return;
  if (pushed) return history.back(); // Back closes the reader, see route()
  history.replaceState(null, '', location.pathname + location.search);
  close();
}

/* ---------- The whole photograph ---------- */

function enlarge({ w, h, link, alt }, button) {
  zoomed = button;
  const photo = new Image(w, h);
  photo.src = link.href;
  photo.alt = alt;
  full.querySelector('img')?.remove();
  full.append(photo);
  full.classList.remove('actual');
  full.hidden = false;
  reader.inert = true;
  $('shut').focus();
}
function shut() {
  full.hidden = true;
  reader.inert = false;
  (zoomed?.isConnected ? zoomed : stage).focus({ preventScroll: true });
}
full.onclick = (e) => {
  if (e.target.tagName !== 'IMG') return shut();
  const { offsetX, offsetY, target } = e;
  const [x, y] = [offsetX / target.width, offsetY / target.height];
  if (!full.classList.toggle('actual')) return;
  full.scrollTo(x * target.width - innerWidth / 2, y * target.height - innerHeight / 2);
};

/* ---------- Controls ---------- */

const plain = (e) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);
books.forEach((book, n) => {
  book.onclick = (e) => {
    if (!plain(e)) return;
    e.preventDefault();
    if (reader.hidden) open(n, -1, book);
  };
});
albums.forEach(({ title, photos }, n) =>
  photos.forEach(({ link, alt }, i) => {
    link.setAttribute('aria-label', `Open ${title} photograph ${i + 1}. ${alt}`);
    link.onclick = (e) => {
      if (!plain(e)) return;
      e.preventDefault();
      open(n, i, link);
    };
  }),
);
shelf.onpointermove = (e) => {
  if (e.pointerType !== 'mouse' || still.matches) return;
  shelf.style.setProperty('--ry', `${((e.clientX / innerWidth - 0.5) * 7).toFixed(2)}deg`);
  shelf.style.setProperty('--rx', `${((0.5 - e.clientY / innerHeight) * 3).toFixed(2)}deg`);
};
$('next').onclick = $('pull-next').onclick = () => turn(1);
$('prev').onclick = $('pull-back').onclick = () => turn(-1);
$('close').onclick = leave;
$('read-mode').onclick=()=>{reading=!reading;const i=Number(location.hash.match(/-(\d+)$/)?.[1])-1;show(album,Number.isFinite(i)?i:-1)};
addEventListener('keydown', (e) => {
  if (!full.hidden) return void (e.key === 'Escape' && shut());
  if (reader.hidden || closing || !plain(e)) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') turn(1);
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') turn(-1);
  else if (e.key === 'Home') !busy && show(album, -1);
  else if (e.key === 'End') !busy && show(album, albums[album].photos.length - 1);
  else if (e.key === 'Escape') leave();
  else return;
  e.preventDefault();
});
let resized = 0;
addEventListener('resize', () => {
  if (reader.hidden || closing) return;
  clearTimeout(resized);
  resized = setTimeout(() => {
    if (!reader.hidden && !closing) {
      const selected=Number(location.hash.match(/-(\d+)$/)?.[1])-1;
      const current=openings[at].photos.some(({photo})=>photo.i===selected)?selected:(openings[at].photos[0]?.photo.i??-1);
      show(album,current);
    }
  }, 120);
});

/** #waterlines-2 opens that photograph, #waterlines-0 the title page. #frame-2 is Desert's earlier address. */
function route() {
  const [, slug, number] =
    location.hash.replace('#frame-', '#desert-').match(/^#(.+)-(\d+)$/) ?? [];
  const n = albums.findIndex((a) => a.slug === slug);
  if (n >= 0 && +number <= albums[n].photos.length) show(n, number - 1);
  else close();
}
addEventListener('popstate',route);
addEventListener('hashchange',route);
route();
// Real brand faces can arrive after a direct deep link. Refit once when they finish loading.
document.fonts?.ready.then(()=>{if(!reader.hidden&&!busy&&!closing){const i=Number(location.hash.match(/-(\d+)$/)?.[1])-1;show(album,Number.isFinite(i)?i:-1)}});

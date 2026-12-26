// Everything on the Research page comes from this list: the plain page, and the spiral that
// review/public/spiral/ builds from it. To add a project, add one entry; its place on the spiral,
// its number and its button follow. The order here is the order down the spine.
import {studies} from './work';

export type Research={
 id:string;               // also the address: /economist#id
 title:string;
 object:string;           // a model file in public/spiral/sculptures/, or a function in public/spiral/objects.js. An unknown name gets a plain slab
 line?:string;            // one sentence shown while scrolling past. Defaults to the case study's summary
 status?:string;          // defaults to the case study's status
 study?:string;           // file name in ./work, for the two defaults above
 note?:string;            // small line under the title
 brief:string[];          // shown when a project is chosen, and on the plain page
 facts?:[string,string][];
 more?:string[];          // plain page only
 trace:[string,string,string,string]; // question, method, finding, caveat. Say so when there is none yet
 links:[string,string][]; // the first one is where a second click goes
 hero?:boolean;           // carries the page's photograph on the plain page
};
const study=(slug:string)=>'work/'+slug+'/index.html';

export const research:Research[]=[
 {id:'michigan-highways',study:'michigan-highways',object:'michigan-highways.glb',title:'Paying for Michigan’s roads',hero:true,note:'Economic history　 /　 Michigan, 1929–1940',
  brief:['Michigan funded highways with a tax on gasoline. Then the Depression hit the car industry. I put together twelve years of state records to see what happened to the roads.'],
  facts:[['−37%','Construction spending from 1929 to 1934'],['1936','The highest year: $31.2 million then, and still the highest after adjusting for prices']],
  more:['The estimated gas tax had already recovered by 1934, so it can’t explain that drop on its own. The paper is in revision.'],
  trace:['What happens to a road budget when the tax behind it depends on people driving?','A yearly record for 1929 to 1940 from Census, highway department and Ford reports. Gas tax revenue is my estimate: gallons used, times three cents.','Construction spending held up through 1932, then dropped. It peaked in 1936, in both the original dollars and adjusted ones.','The estimated tax had recovered by 1934, so it can’t explain that drop on its own. Matching federal grant figures for 1932 to 1937 are missing.'],
  links:[['See the chart and the argument',study('michigan-highways')]]},
 {id:'tucson-water',study:'tucson-water',object:'tucson-water.glb',title:'A day without water',
  brief:['What is the value of an outage that never happens? On a student team for Tucson Water, we looked at how long each industry can keep working without water, and who else feels it when one stops.'],
  trace:['What does a water outage do to a local economy?','A loss-avoidance model, industry by industry, and IMPLAN for the activity that building creates. The two answers are kept apart.','Harm avoided and activity created are different things and should not be added. The dollar estimates are left out until they have been checked again.','A whole city without water for a day is an extreme case, and the total moves with how long each industry is assumed to cope.'],
  links:[['Read the case study',study('tucson-water')]]},
 // Words from the published page, https://www.econcats.com/research/cube
 {id:'cube',object:'pod',title:'CuBe',line:'What if mining had its own shipping container?',status:'Concept, with an economic model',note:'With team eCUnomists',
  brief:['A standardized, sealed pod that rides a cable corridor from several mines to one shared processing hub.','CuBe is a concept backed by an economic model, not a finished engineering design.'],
  trace:['What if mining had its own shipping container?','A concept, worked through in an economic model.','None reported here. The published page has the details.','It is not a finished engineering design.'],
  links:[['The mining idea, with my team','https://www.econcats.com/research/cube']]},
 {id:'societal-structure-model',study:'societal-structure-model',object:'societal-structure-model.glb',title:'Why do regimes end?',note:'Provisional　 /　 Societal systems',
  brief:['I’m building a small model that rates the chance of a regime ending within ten years. I froze it, then tested it once on a decade it had never seen. It ranked countries well and was too cautious about the riskiest ones. It doesn’t work before 1945.'],
  trace:['Can a few facts about a country today say how likely its regime is to end within ten years?','Six facts known at the start of a decade. The model was frozen, then scored once on a later decade.','It ranked countries well. The numbers are on EconCats.','One test on one decade. It was too cautious about the riskiest countries and doesn’t work before 1945.'],
  links:[['What it gets right and wrong',study('societal-structure-model')],['The test and its data, on EconCats','https://www.econcats.com/research/societal-structure-model'],['The idea behind it, in Philosophy','philosophy/index.html#society']]},
 // Words from the published page, https://www.econcats.com/research/light-the-far-side
 {id:'light-the-far-side',object:'choices',title:'Light the Far Side',line:'Can a game reveal how you choose?',status:'In progress since November 2026',
  brief:['Revealed preference theory says your choices show what you want.'],
  trace:['Can a game reveal how you choose?','A game built on revealed preference. It is still being made.','None yet.','Nothing has been measured so far.'],
  links:[['The game, on EconCats','https://www.econcats.com/research/light-the-far-side']]},
 {id:'education',object:'education-research.glb',title:'What is a subject for?',line:'My working idea is that a subject can be taught as training in how to think.',status:'Outline only',note:'Provisional　 /　 Economics of education. Outline only',
  brief:['My working idea is that a subject can be taught as training in how to think. The evidence that thinking skills carry over from one subject to another is weak, so the idea may be wrong. I haven’t collected data yet.'],
  trace:['Can a subject be taught as training in how to think?','An outline for a study in the economics of education. No data collected.','None yet.','Skills learned in one subject often don’t transfer to another, and schooling may mostly signal ability that was already there.'],
  links:[['Where education fits',study('societal-structure-model')+'#next-education']]},
 {id:'student-research',object:'esa-research.glb',title:'Student research at ESA',line:'I’d like economics students to be able to try research with a question of their own.',status:'Planned for spring 2027',
  brief:['I’d like economics students to be able to try research with a question of their own. The association’s plan for spring 2027 lets them form a team, choose a question and a dataset, check in during the semester and present what they find.'],
  trace:['Can economics students try research with a question of their own?','A program planned for spring 2027: a team, a question, a dataset, check-ins and a presentation.','None yet.','It is a plan and hasn’t run.'],
  links:[['Research published by ESA','https://econcats.com/research']]},
];

const link=([label,path]:[string,string])=>path.startsWith('https:')?`<a href="${path}">${label} ↗</a>`:`<a href="../${path}">${label} →</a>`;
const paragraphs=(all:string[]=[])=>all.map(p=>`<p>${p}</p>`).join('');
const attribute=(s:string)=>s.replaceAll('&','&amp;').replaceAll('"','&quot;');

/** The plain page: one section for each project. It is also the source the spiral reads. */
export const sections=(hero:string)=>research.map(r=>{
 const found=studies.find(s=>s.slug===r.study);
 if(r.study&&!found)throw new Error(`research.ts: no case study called ${r.study}`);
 const note=r.note?`<small>${r.note}</small>`:'';
 const question=r.line&&!r.brief[0].startsWith(r.line)?`<p>${r.line}</p>`:'';
 const body=`${question}<div data-brief>${paragraphs(r.brief)}${r.facts?`<dl>${r.facts.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`:''}</div>${paragraphs(r.more)}<details class="trace" data-trace open><summary>Question, method, finding, caveat</summary><dl>${['Question','Method','Finding','Caveat'].map((k,i)=>`<dt>${k}</dt><dd>${r.trace[i]}</dd>`).join('')}</dl></details><div data-links>${r.links.map(link).join('')}</div>`;
 const data=`id="${r.id}" data-project="${r.object}" data-line="${attribute(r.line??found!.summary)}" data-status="${attribute(r.status??found!.status)}"`;
 return r.hero?`<section ${data}><div>${hero}${note}</div><div><h3>${r.title}</h3>${body}</div></section>`
  :`<section ${data}><div><h3>${r.title}</h3>${note}</div><div>${body}</div></section>`;
}).join('\n ');

/** Reserves the spiral's place before first paint, so nothing jumps. Left out for reduced motion and for visitors who chose the list. */
export const headStart=`<style>:root{--projects:${research.length}}</style><link rel="stylesheet" href="../spiral/spiral.css"><script>try{if(window.WebGL2RenderingContext&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&sessionStorage.getItem('research-view')!=='list')document.documentElement.classList.add('spiral')}catch(e){}</script>`;
export const stage=`<div id="spiral" aria-label="Research, along a spiral" role="region"></div><script type="module" src="../spiral/spiral.js"></script>`;

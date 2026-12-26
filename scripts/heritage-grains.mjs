// Makes the center's Heritage form from C2D's Heritage kit (3d-sculptures-heritage-v0.1.0, unpacked):
// node scripts/heritage-grains.mjs <kit dir> [out dir]
// Writes heritage-seal.bin, and heritage-seal-s.bin for phones. The kit's grains, with some of them moved onto the
// kit's own traced outlines and from the band into the helmet, so the seal has weight at the size the homepage shows it.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const [,,kit,out=fileURLToPath(new URL('../review/public/space/',import.meta.url))]=process.argv
if(!kit)throw Error('Give the folder of the unpacked Heritage kit')
// Shares of the grains: on the outlines, and of the band's own that go to the helmet. INNER is the band's inner edge.
const EDGE=.26,MOVED=.45,INNER=.33,SCALE=.41/.4
const GOLD=2<<6
const trace=JSON.parse(fs.readFileSync(path.join(kit,'trace/heritage-trace.json')))
let seed=9177;const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
// Every outline as short lines, by running length; the helmet's lines take half as many again as the band's.
const lines=[];let length=0
for(const [loops,depth,share] of [[trace.band,.018,1],[trace.figure,.026,1.5]])for(const loop of loops)loop.forEach((a,i)=>{
 const b=loop[(i+1)%loop.length];length+=Math.hypot(b[0]-a[0],b[1]-a[1])*share;lines.push({end:length,a,b,depth})
})
const pick=at=>{let low=0,high=lines.length-1;while(low<high){const mid=low+high>>1;lines[mid].end<at?low=mid+1:high=mid}return lines[low]}
for(const suffix of ['','-s']){
 const grains=fs.readFileSync(path.join(kit,`particles/heritage-seal${suffix}.bin`)),edge=grains.length/10*EDGE|0
 for(let i=0;i<edge;i++){
 const {a,b,depth}=pick(random()*length),u=random(),jitter=()=>(random()-.5)*.0016,o=i*10
 grains.writeInt16LE((a[0]+u*(b[0]-a[0])+jitter())*SCALE*32767|0,o)
 grains.writeInt16LE(-(a[1]+u*(b[1]-a[1])+jitter())*SCALE*32767|0,o+2)
 grains.writeInt16LE(depth*SCALE*32767|0,o+4)
 grains.writeInt16LE(0,o+6)
 grains.writeUInt8(225+30*random(),o+8)
 grains.writeUInt8(GOLD|36,o+9)
 }
 // The band thins out and the helmet fills up, with larger and slightly brighter grains.
 const helmet=[],band=[]
 for(let i=edge;i<grains.length/10;i++)(Math.hypot(grains.readInt16LE(i*10),grains.readInt16LE(i*10+2))/32767>INNER?band:helmet).push(i)
 const first=helmet.length
 for(const i of band)if(random()<MOVED){
 const from=helmet[random()*first|0]*10,o=i*10;grains.copy(grains,o,from,from+10)
 for(const axis of [0,2])grains.writeInt16LE(grains.readInt16LE(o+axis)+(random()-.5)*90|0,o+axis)
 helmet.push(i)
 }
 for(const i of helmet){const o=i*10;grains[o+8]=Math.min(255,grains[o+8]*1.12);grains[o+9]=GOLD|42}
 fs.writeFileSync(path.join(out,`heritage-seal${suffix}.bin`),grains)
}

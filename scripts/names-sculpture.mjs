// Prepares Three names' small sculpture for the Atlas: node scripts/names-sculpture.mjs
// Marks what each material of names.glb becomes in the dust (see source.js), and writes names-s.glb for phones.
// 255 is ink: it hides what is behind it but gets no grains, so the characters stay dark on the ivory (forms.js).
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {read,lighten,write} from './lighten.mjs'
const at=f=>fileURLToPath(new URL('../review/public/space/'+f,import.meta.url))
const KIND={ivory:34,brass:161,bronze:226,steel:226,pine:196,ink:255}
const b=fs.readFileSync(at('names.glb')),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),rest=b.subarray(20+n)
for(const m of j.materials)m.extras={...m.extras,kind:KIND[m.name]}
let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc(-json.length&3,32)])
const head=Buffer.from(b.subarray(0,20));head.writeUInt32LE(20+json.length+rest.length,8);head.writeUInt32LE(json.length,12)
fs.writeFileSync(at('names.glb'),Buffer.concat([head,json,rest]))
const s=read(at('names.glb')),o=lighten(s,{triangles:1900,error:.0045,drop:.02});write(at('names-s.glb'),o,s.materials)
console.log(o.before,'->',o.idx.length/3,'triangles')

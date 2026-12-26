// The site's icons and small brand marks, all cut from the one Heritage drawing in marks/heritage.svg:  node scripts/brand-mark.mjs
// Up to 48 px the band's lettering turns to noise, so browser tabs get the helmet alone; from there up it is the whole seal.
import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
const out=new URL('../review/public/',import.meta.url),drawing=readFileSync(new URL('marks/heritage.svg',import.meta.url),'utf8')
const part=id=>drawing.match(new RegExp(`id="${id}"[^>]* d="([^"]+)"`))[1]
const GOLD='#f9cd83',PINE='#071d18',LINE='#d6b56e',helmet=part('helmet'),seal=part('band')+helmet
const svg=([x,y,w],d,gold,ground='')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${w}">${ground}<path fill="${gold}" fill-rule="evenodd" d="${d}"/></svg>\n`
const tile=([x,y,w],round)=>`<rect x="${x}" y="${y}" width="${w}" height="${w}" rx="${w*round}" fill="${PINE}"/>`
const TAB=[180,134,656],APP=[-110,-110,1220],save=(name,data)=>writeFileSync(new URL(name,out),data)
const icon=svg(TAB,helmet,GOLD,tile(TAB,.14)),png=(s,box,px)=>sharp(Buffer.from(s),{density:72*4*px/box[2]}).resize(px,px).png({compressionLevel:9}).toBuffer()
save('favicon.svg',icon)
save('heritage-seal.svg',svg([12,8,976],seal,LINE))
save('heritage-helmet.svg',svg([196,150,624],helmet,LINE))
save('apple-touch-icon.png',await png(svg(APP,seal,GOLD,tile(APP,0)),APP,180))
// An .ico is a short table of contents followed by the pictures themselves.
const sizes=[16,32,48],pictures=await Promise.all(sizes.map(px=>png(icon,TAB,px))),head=Buffer.alloc(6+16*sizes.length)
head.writeUInt16LE(1,2);head.writeUInt16LE(sizes.length,4)
let at=head.length
sizes.forEach((px,i)=>{const o=6+16*i;head[o]=head[o+1]=px;head.writeUInt16LE(1,o+4);head.writeUInt16LE(32,o+6);head.writeUInt32LE(pictures[i].length,o+8);head.writeUInt32LE(at,o+12);at+=pictures[i].length})
save('favicon.ico',Buffer.concat([head,...pictures]))

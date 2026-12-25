// Case studies are Markdown files in ./work. `order` sets the reading order.
// The name each side has on the site.
export const perspective={Economist:'Social Science',Builder:'Action'} as const;
type Study={title:string;side:'Economist'|'Builder';order:number;summary:string;role:string;org:string;dates:string;status:string;link?:string;metric?:[string,string];chart?:boolean};
export const studies=Object.values(import.meta.glob<{frontmatter:Study;file:string;Content:any}>('./work/*.md',{eager:true}))
 .map(m=>({...m.frontmatter,Content:m.Content,slug:m.file.split('/').pop()!.replace('.md','')}))
 .sort((a,b)=>a.order-b.order);

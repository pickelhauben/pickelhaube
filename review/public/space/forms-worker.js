import {prepare,buffers} from './forms.js'
onmessage=async({data:{id,job}})=>{
 try{const form=await prepare(job);postMessage({id,form},[...new Set(buffers(form))])}
 catch(e){postMessage({id,error:String(e)})}
}

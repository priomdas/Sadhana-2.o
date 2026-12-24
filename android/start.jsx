import {usage} from './usage'
import {createRoot} from 'react-dom/client'
import Workspace from '../src/workspace'
try{
 const color=localStorage.getItem('sadhana.surface')
 if(/^#[a-f0-9]{6}$/i.test(color))document.documentElement.style.setProperty('--launch-bg',color)
}catch{}
const local=window.fetch.bind(window), pending=new Map()
window.networkBusy=()=>pending.size>0
let seq=0
window.receive=(id,status,body)=>{
 const pair=pending.get(id)
 clearTimeout(pair?.timer)
 pending.delete(id)
 if(!pair)return
 if(status<200||status>599)return pair.reject(new Error(['DNS','TLS','TIMEOUT','CONNECT','KEYSTORE','NETWORK'].includes(body)?body:'NETWORK'))
 pair.resolve(new Response([204,205,304].includes(status)?null:body,{status,headers:{'Content-Type':'application/json'}}))
}
if(window.Native?.request){
 if(Native.usage)window.SadhanaNative={version:1,platform:'android',usageAccess:true,usage}
 window.fetch=(url,opts={})=>{
  const u=new URL(url,location.href)
  if(u.origin!==location.origin||!u.pathname.startsWith('/api/'))return local(url,opts)
  const send=()=>new Promise((resolve,reject)=>{
   const id=++seq
   pending.set(id,{resolve,reject,timer:setTimeout(()=>window.receive(id,0,"TIMEOUT"),50000)})
   try{
   Native.request(seq,u.pathname+u.search,opts.method||'GET',opts.body||'',new Headers(opts.headers).get('X-Sadhana-Account')||'')
   }catch{clearTimeout(pending.get(id).timer);pending.delete(id);reject(new Error('BRIDGE'))}
  })
  if(u.pathname!=='/api/auth'||(opts.method||'GET')!=='GET')return send()
  return (async()=>{
   for(let i=0;i<2;i++){
    try{
     const res=await send()
     if(!res.ok)throw new Error('HTTP '+res.status)
     const data=await res.clone().json().catch(()=>null)
     if(typeof data?.configured!=='boolean')throw new Error('RESPONSE')
     window.accountFailure=''
     return res
    }catch(error){
     window.accountFailure=error.message
     if(i||! /^(DNS|TIMEOUT|CONNECT|NETWORK|HTTP 50[234])$/.test(error.message))throw error
     await new Promise(done=>setTimeout(done,900))
    }
   }
  })()
 }
 window.print=()=>{
  const report=document.querySelector('.smart-print,.practice-report-print')
  Native.printPage(report?.outerHTML||'')
 }
 if(!navigator.share)navigator.share=async({title,text,url})=>Native.share([title,text,url].filter(Boolean).join('\n'))
}
createRoot(document.querySelector('#root')).render(<Workspace/>)

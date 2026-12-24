// Only routing identifiers leave the trusted server. FCM acceptance is not delivery.
export function messageFor(job,now){
 const {token,device,event,category,expires}=job
 if(!token||!device||!['admin','mentor'].includes(category)||!Number.isSafeInteger(event)||!(expires>now))return null
 const ttl=Math.floor(Math.min(21600,(expires-now)/1000))
 if(!ttl)return null
 return {message:{token,android:{priority:'normal',ttl:ttl+'s'},data:{device,event:String(event),category,expires:String(expires)}}}
}
export async function sendOne(job,project,bearer,post=fetch){
 const payload=messageFor(job,Date.now())
 if(!payload)return 'failed'
 try{
  const res=await post('https://fcm.googleapis.com/v1/projects/'+encodeURIComponent(project)+'/messages:send',{
   method:'POST',redirect:'error',headers:{Authorization:'Bearer '+bearer,'Content-Type':'application/json'},
   signal:AbortSignal.timeout(7000),body:JSON.stringify(payload)})
  if(res.ok)return 'accepted'
  const result=await res.json().catch(()=>null)
  if(result?.error?.details?.some(e=>e.errorCode==='UNREGISTERED'))return 'invalid'
  return res.status===429||res.status>=500||res.status===401?'retry':'failed'
 }catch{return 'retry'}
}

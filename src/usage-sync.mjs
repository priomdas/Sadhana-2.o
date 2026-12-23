// The upload projection intentionally excludes local hourly buckets, consent
// timestamps, icons and raw Android events.
export function payload(row,device,details){
 const metrics={}
 for(const k of ['complete','screen','morning','late','bedtime','openings','unlocks'])
  if(row.metrics[k]!=null)metrics[k]=row.metrics[k]
 return {version:1,revision:row.revision*4+(details?1:0),date:row.date,zone:row.zone,device,metrics,
  apps:details?row.apps.map(({id,name,minutes})=>({id,name,minutes})):[]}
}
export async function upload(user,cloud,native,state,status){
 let device=status.device
 if(!status.tracking||!status.send||!state.enabled||!state.syncing)return
 if(device&&!state.devices.some(v=>v.device===device&&v.connected)){
  await native(user,'unlink')
  return
 }
 if(!device){
  const result=await cloud(user,'register',{label:'Android',version:1})
  device=result.device
  await native(user,'device',{device})
 }
 const {rows}=await native(user,'days',{from:'0001-01-01',to:status.today})
 for(const row of rows.sort((a,b)=>b.date.localeCompare(a.date))){
  const token=row.revision+':'+status.details
  if(status.sent?.[row.date]===token)continue
  const current=await native(user,'status')
  if(!current.tracking||!current.send||current.details!==status.details||current.device!==device)return
  const args=payload(row,device,status.details)
  const ack=await cloud(user,'ingest',args)
  if(typeof ack?.updated!=='boolean')throw Error('Unavailable')
  await native(user,'ack',{device,date:row.date,token})
 }
}

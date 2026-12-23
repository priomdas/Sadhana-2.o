const callbacks=new Map()
window.usageBusy=()=>callbacks.size>0
let seq=0
window.usageResult=(id,data)=>{
 const task=callbacks.get(id)
 if(!task)return
 clearTimeout(task.timer)
 callbacks.delete(id)
 data?task.resolve(data):task.reject(new Error('Unavailable'))
}
export function usage(owner,command,args={}){
 return new Promise((resolve,reject)=>{
  const id=++seq
  callbacks.set(id,{resolve,reject,timer:setTimeout(()=>window.usageResult(id,null),60000)})
  Native.usage(id,owner,command,JSON.stringify(args))
 })
}

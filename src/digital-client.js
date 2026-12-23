'use client';
import {useEffect,useState} from 'react';

import {upload} from "./usage-sync.mjs";
async function cloud(user,action,args={}){
 if(!user)throw new Error('Unavailable');
 const response=await fetch('/api/digital',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Sadhana-Account':user},body:JSON.stringify({action,args})});
 if(!response.ok)throw new Error('Unavailable');
 return response.json();
}

export const usage=()=>typeof window==='undefined'?null:window.SadhanaNative?.usage;
const jobs=new Map()
const bedtime=new Map()
export function setBedtimes(user,values){
 if(values)bedtime.set(user,values);else bedtime.delete(user)
}
export function refreshUsage(user){
 const native=usage()
 if(!native)return Promise.resolve()
 if(jobs.has(user))return jobs.get(user)
 const job=(async()=>{
  let status=await native(user,'status')
  if(!status.tracking)return status
  const state=await cloud(user,'state').catch(()=>null)
  if(state&&!state.enabled)return native(user,'stop')
  if(state&&!state.syncing&&status.send)await native(user,'cancel')
  status=await native(user,'refresh',{beds:bedtime.get(user)||[]})
  if(!status.send)return status
  try{
   if(!state)throw Error()
   await upload(user,cloud,native,state,status)
   return await native(user,'status')
  }catch{return {...status,waiting:true}}
 })().finally(()=>jobs.delete(user))
 jobs.set(user,job)
 return job
}
export async function digital(user,action,args={}){
 const native=usage()
 if(!native)return cloud(user,action,args)
 if(action==='days'&&args.device==='local')return (await native(user,'days',args)).rows.sort((a,b)=>a.date.localeCompare(b.date))
 if(action==='enable'&&!args.on)await native(user,'stop')
 if(action==='sync'&&!args.on)await native(user,'cancel')
 if(action==='erase')await native(user,'erase')
 if(action==='disconnect'&&(await native(user,'status')).device===args.device)await native(user,'unlink')
 if(action==='state'||action==='status'){
  const local=await native(user,'status')
  const result=await cloud(user,action,args).catch(err=>{
   if(!local.tracking&&!local.count)throw err
   return {enabled:true,syncing:false,offline:true,recipients:[],permissions:[],devices:[],options:{},eligible:false}
  })
  if(!result.enabled&&local.tracking)await native(user,'stop')
  if(action==='state')result.local=local
  return result
 }
 return cloud(user,action,args)
}
export function personalDevice(state){
 if(!state.enabled)return
 if(state.local?.count)return {device:'local',label:'Android'}
 return state.devices.find(d=>d.synced)
}
export function useDigitalFlag(user){
 const [flag,setFlag]=useState({});
 const [version,setVersion]=useState(0);
 useEffect(()=>{
  let active=true;
  digital(user,'status').then(s=>{if(active)setFlag({user,on:s.enabled})},()=>{if(active)setFlag({user,failed:true})});
  return ()=>{active=false};
 },[user,version]);
 return {on:flag.user===user&&Boolean(flag.on),busy:flag.user!==user||flag.busy||flag.failed,failed:flag.failed,
  retry:()=>setVersion(n=>n+1),async toggle(on){
   setFlag({...flag,busy:true});
   try{await digital(user,'enable',{on});setFlag({user,on});return true}catch{setFlag({...flag,failed:true})}
  }};
}

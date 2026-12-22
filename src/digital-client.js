'use client';
import {useEffect,useState} from 'react';

export async function digital(user,action,args={}){
 if(!user)throw new Error('Unavailable');
 const response=await fetch('/api/digital',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json','X-Sadhana-Account':user},body:JSON.stringify({action,args})});
 if(!response.ok)throw new Error('Unavailable');
 return response.json();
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
   try{await digital(user,'enable',{on});setFlag({user,on})}catch{setFlag({...flag,failed:true})}
  }};
}

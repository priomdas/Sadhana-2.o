'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { readWorkspace, writeWorkspace } from './browser-store.mjs';

const empty={docs:{},revisions:{},pending:{},conflicts:{}};
const keyForUser=user=>user?.id || 'local';
const journalKey=key=>'sadhana.writes:'+key;
function readJournal(key) {
 try {return JSON.parse(localStorage.getItem(journalKey(key))||'{}');}
 catch {return {};}
}
export default function useWorkspace() {
 const [data,setData]=useState(empty);
 const [account,setAccount]=useState(null);
 const [ready,setReady]=useState(false);
 const [status,setStatus]=useState('Opening workspace');
 const current=useRef(empty);
 const workspace=useRef('local');
 const busy=useRef(false);
 const persist=useRef(Promise.resolve());
 const accountRef=useRef(null);
 const set=useCallback((next,{save=true,changes}={})=>{
   current.current=next;setData(next);
   if (!save) return;
   const key=workspace.current;
   let checkpoint;
   if (changes) {
     try {
       const recovery=readJournal(key);
       for (const [name,value] of Object.entries(changes)) recovery[name]={value,operation:next.pending[name]};
       checkpoint=JSON.stringify(recovery);
       localStorage.setItem(journalKey(key),checkpoint);
     } catch {}
   }
   persist.current=persist.current.catch(()=>{}).then(async()=>{
     await writeWorkspace(key,next);
     if (checkpoint && localStorage.getItem(journalKey(key))===checkpoint) localStorage.removeItem(journalKey(key));
   }).catch(()=>setStatus('Browser storage unavailable'));
 },[]);
 const open=useCallback(async (user)=>{
   await persist.current;
   const key=keyForUser(user);
   workspace.current=key;
   try {
     const saved=(await readWorkspace(key))||empty;
     const recovery=readJournal(key);
     if (Object.keys(recovery).length) {
       const docs={...saved.docs};
       const pending={...saved.pending};
       for (const [name,entry] of Object.entries(recovery)) {
         if (entry.value===null) delete docs[name]; else docs[name]=entry.value;
         if (entry.operation) pending[name]=entry.operation;
       }
       const restored={...saved,docs,pending};
       await writeWorkspace(key,restored);
       localStorage.removeItem(journalKey(key));
       set(restored,{save:false});
     } else set(saved,{save:false});
   }
   catch { set(empty,{save:false});setStatus('Browser storage unavailable');setReady(true);return; }
   setStatus(user?'Ready to sync':'Saved on this device');
   setReady(true);
 },[set]);
 const refresh=useCallback(async ()=>{
   try {
     const response=await fetch('/api/auth',{cache:'no-store'});
     if (!response.ok) throw new Error('Account service unavailable');
     const next=await response.json();
     accountRef.current=next;
     if (next.user) localStorage.setItem('sadhana.account',JSON.stringify({id:next.user.id,name:next.user.name}));
     else localStorage.removeItem('sadhana.account');
     setAccount(next);
     if (workspace.current!==keyForUser(next.user) || !ready) await open(next.user);
     return next;
   } catch {
     if (!ready) {
       let remembered=null;
       try { remembered=JSON.parse(localStorage.getItem('sadhana.account')||'null'); } catch {}
       if (remembered) {
         const cached={configured:true,user:remembered,offline:true};
         accountRef.current=cached;setAccount(cached);
       }
       await open(remembered);
       if (remembered) setStatus('Offline · pending sync');
     }
     return null;
   }
 },[open,ready]);
 useEffect(()=>{void refresh();},[]); // Open the account or local workspace once on mount.
 const update=useCallback((changes)=>{
   const prev=current.current;
   const docs={...prev.docs};
   const pending={...prev.pending};
   for (const [key,value] of Object.entries(changes)) {
     if (value===null) delete docs[key]; else docs[key]=value;
     if (workspace.current!=='local') pending[key]=crypto.randomUUID();
   }
   set({...prev,docs,pending},{changes});
 },[set]);
 const resolve=useCallback((key,choice)=>{
   const prev=current.current;
   const conflicts={...prev.conflicts};const remote=conflicts[key];
   if (!remote) return;
   delete conflicts[key];
   const pending={...prev.pending};
   const docs={...prev.docs};
   if (choice==='remote') {
     if (remote.value===null) delete docs[key]; else docs[key]=remote.value;
     delete pending[key];
   } else pending[key]=crypto.randomUUID();
   set({...prev,conflicts,pending,docs,revisions:{...prev.revisions,[key]:remote.revision}});
 },[set]);
 const sync=useCallback(async ()=>{
   const user=accountRef.current?.user;
   if (!user || workspace.current!==user.id || busy.current) return;
   if (!navigator.onLine) {setStatus('Offline · pending sync');return;}
   busy.current=true;
   try {
     for (const [key,operation] of Object.entries(current.current.pending)) {
       const prev=current.current;
       if (prev.conflicts[key] || workspace.current!==user.id) continue;
       const value=prev.docs[key]??null;
       const response=await fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,value,revision:prev.revisions[key]||0})});
       if (!(response.ok||response.status===409)) throw new Error(response.status===401?'Sign in to sync':'Sync will retry');
       const remote=await response.json();
       if (workspace.current!==user.id) return;
       const latest=current.current;
       const revisions={...latest.revisions,[key]:remote.revision};
       const pending={...latest.pending};
       const conflicts={...latest.conflicts};
       if (remote.conflict && JSON.stringify(remote.value)!==JSON.stringify(value)) conflicts[key]=remote;
       else if (pending[key]===operation) delete pending[key];
       set({...latest,revisions,pending,conflicts});
     }
     const response=await fetch('/api/workspace',{cache:'no-store'});
     if (!response.ok) throw new Error(response.status===401?'Sign in to sync':'Sync will retry');
     const {documents}=await response.json();
     if (workspace.current!==user.id) return;
     const latest=current.current;
     const docs={...latest.docs};const revisions={...latest.revisions};
     let changed=false;
     for (const entry of documents) {
       if (latest.pending[entry.key] || entry.revision<=(revisions[entry.key]||0)) continue;
       if (entry.value?.deleted) delete docs[entry.key]; else docs[entry.key]=entry.value;
       revisions[entry.key]=entry.revision;changed=true;
     }
     if (changed) set({...latest,docs,revisions});
     setStatus(Object.keys(current.current.conflicts).length?'Review sync conflicts':Object.keys(current.current.pending).length?'Pending sync':'Synced');
   } catch (error) { if(workspace.current===user.id)setStatus(error.message==='Sign in to sync'?error.message:'Sync will retry'); }
   finally { busy.current=false; }
 },[set]);
 useEffect(()=>{
   if (!account?.user || !ready) return;
   const trigger=()=>void sync();
   trigger();
   const period=setInterval(trigger,10000);
   window.addEventListener('online',trigger);
   window.addEventListener('offline',trigger);
   return ()=>{clearInterval(period);window.removeEventListener('online',trigger);window.removeEventListener('offline',trigger);};
 },[account?.user?.id,ready,sync]);
 useEffect(()=>{
   if (!ready || !account?.user || !Object.keys(data.pending).length) return;
   const wait=setTimeout(sync,550);
   return ()=>clearTimeout(wait);
 },[data.pending,account?.user,ready,sync]);
 return {docs:data.docs,account,ready,status,update,refresh,sync,resolve,conflicts:data.conflicts,pending:Object.keys(data.pending).length};
}

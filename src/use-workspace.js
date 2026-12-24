'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { readWorkspace, writeWorkspace } from './browser-store.mjs';

const empty={docs:{},revisions:{},pending:{},conflicts:{}};
const journalKey=key=>'sadhana.writes:'+key;
function readJournal(key) {
 try {return JSON.parse(localStorage.getItem(journalKey(key))||'{}');}
 catch {return {};}
}
export default function useWorkspace() {
 const [data,setData]=useState(empty);
 const [syncedAt,setSyncedAt]=useState(0);
 const [account,setAccount]=useState(null);
 const [ready,setReady]=useState(false);
 const [hydrated,setHydrated]=useState(false);
 const [status,setStatus]=useState('Opening workspace');
 const [localPending,setLocalPending]=useState(null);
 const current=useRef(empty);
 const workspace=useRef(null);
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
     if(workspace.current===key&&current.current.pending===next.pending)setLocalPending(next.pending);
     if (checkpoint && localStorage.getItem(journalKey(key))===checkpoint) localStorage.removeItem(journalKey(key));
   }).catch(()=>setStatus('Browser storage unavailable'));
 },[]);
 const endSession=useCallback((next={...accountRef.current,user:null})=>{
   workspace.current=null;
   accountRef.current=next;
   setAccount(next);
   setReady(false);
   setHydrated(false);
   set(empty,{save:false});
   try { localStorage.removeItem('sadhana.account'); } catch {}
 },[set]);
 const open=useCallback(async (key)=>{
   await persist.current;
   workspace.current=key;
   try {
     const saved=(await readWorkspace(key))||empty;
     const recovery=readJournal(key);
     setHydrated(Boolean(saved.hydrated||Object.keys(saved.docs).length||Object.keys(recovery).length));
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
   setStatus('Ready to sync');
   setReady(true);
 },[set]);
 const refresh=useCallback(async ()=>{
   try {
     const response=await fetch('/api/auth',{cache:'no-store'});
     if (!response.ok) throw new Error('Account service unavailable');
     const next=await response.json();
     if (!next.user) { endSession(next);return next; }
     if (workspace.current!==next.user.id) {
       setReady(false);
       setHydrated(false);
       await open(next.user.id);
     }
     accountRef.current=next;
     setAccount(next);
     return next;
   } catch {
     if (!accountRef.current?.user) endSession({user:null,unavailable:true});
     return null;
   }
 },[endSession,open]);
 useEffect(()=>{void refresh();},[refresh]);
 const update=useCallback((changes)=>{
   if (!workspace.current || workspace.current!==accountRef.current?.user?.id) return;
   const prev=current.current;
   const docs={...prev.docs};
   const pending={...prev.pending};
   for (const [key,value] of Object.entries(changes)) {
     if (value===null) delete docs[key]; else docs[key]=value;
     pending[key]=crypto.randomUUID();
   }
   set({...prev,docs,pending},{changes});
 },[set]);
 const resolve=useCallback((key,choice)=>{
   if (!workspace.current || workspace.current!==accountRef.current?.user?.id) return;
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
   if (!navigator.onLine) {
     const offline=Object.keys(current.current.pending).length?'Offline · pending sync':'Offline';
     setStatus(offline);return offline;
   }
   if(Object.keys(current.current.pending).length)setStatus('Syncing…');
   busy.current=true;
   try {
     for (const [key,operation] of Object.entries(current.current.pending)) {
       const prev=current.current;
       if (prev.conflicts[key] || workspace.current!==user.id) continue;
       const value=prev.docs[key]??null;
       const response=await fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json','X-Sadhana-Account':user.id},body:JSON.stringify({key,value,revision:prev.revisions[key]||0})});
       if (response.status===401 && workspace.current===user.id) { endSession();return; }
       if (!(response.ok||response.status===409)) throw new Error('Sync will retry');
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
     const response=await fetch('/api/workspace',{cache:'no-store',headers:{'X-Sadhana-Account':user.id}});
     if (response.status===401 && workspace.current===user.id) { endSession();return; }
     if (!response.ok) throw new Error('Sync will retry');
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
     if (changed||!latest.hydrated) set({...latest,docs,revisions,hydrated:true});
     setHydrated(true);
     if(window.Native?.alerts)setSyncedAt(Date.now());
     const result=Object.keys(current.current.conflicts).length?'Review sync conflicts':Object.keys(current.current.pending).length?'Pending sync':'Synced';
     setStatus(result);return result;
   } catch { if(workspace.current===user.id)setStatus('Sync will retry');return 'Sync will retry'; }
   finally { busy.current=false; }
 },[endSession,set]);
 useEffect(()=>{
   if (!account?.user || !ready) return;
   const trigger=()=>void sync();
   trigger();
   const visible=()=>{if(!document.hidden)trigger();};
   document.addEventListener('visibilitychange',visible);
   const period=setInterval(visible,10000);
   window.addEventListener('online',trigger);
   window.addEventListener('offline',trigger);
   return ()=>{clearInterval(period);document.removeEventListener("visibilitychange",visible);window.removeEventListener('online',trigger);window.removeEventListener('offline',trigger);};
 },[account?.user?.id,ready,sync]);
 useEffect(()=>{
   if (!ready || !account?.user || !Object.keys(data.pending).length) return;
   const wait=setTimeout(sync,550);
   return ()=>clearTimeout(wait);
 },[data.pending,account?.user,ready,sync]);
 const pending=Object.keys(data.pending).length;
 let saveStatus=status;
 if(pending&&['Synced','Pending sync','Offline · pending sync'].includes(status)){
   if(localPending!==data.pending)saveStatus='Saving on this device…';
   else saveStatus=status==='Offline · pending sync'?'Offline · saved on this device · pending sync':'Saved on this device · pending sync';
 }
 return {docs:data.docs,syncedAt,account,ready,hydrated,status,saveStatus,update,refresh,endSession,sync,resolve,conflicts:data.conflicts,pending};
}

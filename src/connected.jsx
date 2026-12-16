'use client';
import { useEffect, useState } from 'react';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { shift } from './model.mjs';
import { Records, RecordEditor, Stats, titleField, field } from './practice';
import { Empty, ErrorMessage, Loading, Modal, NewButton, PageTop, Tabs } from './ui';
import { report } from './reports';

export function canAccessAdministration(account) {
 return Array.isArray(account?.roles)
  ? account.roles.some(role=>role==='admin'||role==='super_admin')
  : account?.role==='admin';
}

async function api(userId,action,args) {
 const response=await fetch('/api/connected',{method:'POST',headers:{'Content-Type':'application/json','X-Sadhana-Account':userId},body:JSON.stringify({action,args})});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error||'The connection failed.');
 return result;
}
function useConnected(user,notify) {
 const [data,setData]=useState(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 async function reload(){
  if(!user)return;
  try{setError('');setData(await api(user.id,'view'));}
  catch(e){setError(e.message);}
 }
 useEffect(()=>{setData(null);void reload();},[user?.id]);
 async function perform(action,args,message) {
  if(busy)return false;
  setBusy(true);setError('');
  try{await api(user.id,action,args);await reload();notify(message);return true;}
  catch(e){setError(e.message);return false;}
  finally{setBusy(false);}
 }
 return {data,error,busy,perform,reload};
}
function Gate({user,open,error,data,reload,description}) {
 if(!user)return <section className="panel connected-gate"><Empty title="Connect with a cloud account" description={description} Icon={LockKeyhole} button={<button className="primary" onClick={()=>open({modal:'account'})}>Open account</button>}/></section>;
 if(error&&!data)return <ErrorMessage action={<button className="secondary" onClick={reload}>Try again</button>}>{error}</ErrorMessage>;
 if(!data)return <Loading label="Loading connected workspace…"/>;
 return null;
}
const categoryOptions=['Temple','Campus','Study','Seva'];
const groupFields=[titleField,field('category','Group category',null,{required:true,options:categoryOptions}),field('description','Group description','textarea',{required:true,max:2000})];
export function Community({user,open,notify}) {
 const state=useConnected(user,notify);
 const [tab,setTab]=useState('Discover');
 const [reported,setReported]=useState(null);
 const groups=state.data?.groups.filter(g=>g.published&&(tab!=='Joined'||g.joined))||[];
 return <div><PageTop eyebrow="Practice together" title="Community" guide="community"/><Gate {...state} user={user} open={open} description="Sign in to discover and join devotional groups."/>
 {state.data&&<><Tabs value={tab} set={setTab} options={['Discover','Joined']}/>{state.error&&<p className="form-error" role="alert">{state.error}</p>}
 <div className="split">{groups.map(group=><section className="panel form" key={group.id}><span className="badge">{group.category}</span><h2>{group.title}</h2><p>{group.description}</p><div className="row between"><button className="primary" disabled={state.busy} onClick={()=>state.perform(group.joined?'leave':'join',{id:group.id},group.joined?'Group membership removed.':'Group joined.')}>{group.joined?'Leave group':'Join group'}</button><button className="secondary" onClick={()=>setReported(group)}>Report group</button></div></section>)}</div>{!groups.length&&<section className="panel"><Empty title={tab==='Joined'?'No joined groups':'No published groups yet'}/></section>}</>}
 {reported&&<RecordEditor title={'Report '+reported.title} close={()=>setReported(null)} fields={[field('reason','Reason','textarea',{required:true,max:1000})]} save={async v=>{if(await state.perform('report',{id:reported.id,reason:v.reason},'Report submitted.'))setReported(null);}}/>}</div>;
}
const labels={rounds:'Chanting rounds',reading:'Reading minutes',seva:'Seva minutes',arati:'Arati days'};
const encouragement=['Keep taking one step at a time.','Thank you for sharing your practice.','Take a moment to reflect on what helped this week.'];
function ProgressReport({userId,subject,action,close}) {
 const [days,setDays]=useState(7);
 const [data,setData]=useState(null);
 const [error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  setData(null);setError('');
  api(userId,action,{id:subject.id,days}).then(report=>{if(active)setData(report);},failure=>{if(active)setError(failure.message);});
  return ()=>{active=false;};
 },[userId,action,subject.id,days]);
 return <Modal className="practice-progress" title="Practice progress" description={subject.name} close={close}><div className="form">
  {action==='super-progress'&&<Tabs value={days} set={setDays} options={[[7,'Last 7 days'],[30,'Last 30 days']]} label="Progress period"/>}
  {error?<ErrorMessage>{error}</ErrorMessage>:data?<>
   <p className="muted">{data.from} – {data.to}</p>
   <Stats items={[[ 'Japa rounds',data.rounds],['Mangal Arati days',data.arati],['Study minutes',data.study]]}/>
  </>:<Loading label="Loading practice progress…"/>}
 </div></Modal>;
}

export function Mentor({user,open,notify,prefs,docs,today}) {
 const state=useConnected(user,notify);
 const [adult,setAdult]=useState(false);
 const [autoProgress,setAutoProgress]=useState(false);
 const [share,setShare]=useState(null);
 const [metrics,setMetrics]=useState([]);
 const [feedback,setFeedback]=useState(null);
 const [progress,setProgress]=useState(null);
 const totals=report(docs,prefs,shift(today,-6),today);
 return <div><PageTop eyebrow="Consent-based support" title="Mentor Connect" guide="mentor"/><Gate {...state} user={user} open={open} description="Sign in to review approved mentors and the sharing options for your practice totals."/>
 {state.data&&<div className="page-stack">{state.error&&<p className="form-error" role="alert">{state.error}</p>}<section className="panel form"><h2>Approved mentors</h2><label><input type="checkbox" checked={adult} onChange={e=>setAdult(e.target.checked)}/> I am 18 or older and wish to request a mentor connection.</label>
 <label><input type="checkbox" checked={autoProgress} onChange={e=>setAutoProgress(e.target.checked)}/> I agree to share my recent Japa, Mangal Arati, and study totals when my mentor accepts.</label>
 {state.data.mentors.map(mentor=><div className="row between" key={mentor.id}><strong>{mentor.name}</strong><button className="primary" disabled={!adult||!autoProgress||state.busy} onClick={()=>state.perform('request',{id:mentor.id,adult,autoProgress,name:(prefs.spiritual||prefs.name||'Devotee').slice(0,100)},'Request sent.')}>Request connection</button></div>)}{!state.data.mentors.length&&<p className="muted">No approved mentors are listed yet.</p>}</section>
 <section className="panel form"><h2>Connections</h2><ul className="record-list">{state.data.links.map(link=><li key={link.id}><div><strong>{link.name} <span className="badge">{link.status}</span></strong>{link.summary&&<small>{Object.entries(link.summary).map(([k,v])=>labels[k]+': '+v).join(' · ')}</small>}{link.feedback&&<p>{link.feedback}</p>}</div><div className="row">{link.status==='pending'&&!link.mine&&<button className="primary" onClick={()=>state.perform('approve',{id:link.id},'Connection accepted.')}>Accept</button>}
 {link.status==='approved'&&link.mine&&<button className="primary" onClick={()=>{setMetrics([]);setShare(link);}}>Share weekly totals</button>}{link.mine&&link.summary&&<button className="secondary" onClick={()=>state.perform('unshare',{id:link.id},'Shared totals removed.')}>Unshare</button>}{!link.mine&&link.status==='approved'&&<button className="primary" onClick={()=>setFeedback(link)}>Send encouragement</button>}
 {link.status==='approved'&&link.mine&&<button className="secondary" disabled={state.busy} onClick={()=>state.perform('mentor-sharing',{id:link.id,enabled:!link.autoProgress},'Automatic sharing updated.')}>{link.autoProgress?'Stop automatic sharing':'Share Japa, Arati, and study automatically'}</button>}
 {link.status==='approved'&&!link.mine&&link.autoProgress&&<button className="secondary" onClick={()=>setProgress(link)}>View recent progress</button>}
 <button className="secondary" onClick={()=>state.perform('revoke',{id:link.id},'Connection removed.')}>Remove connection</button></div></li>)}</ul>{!state.data.links.length&&<p className="muted">No mentor connections yet.</p>}</section></div>}
 {share&&<form className="panel form" onSubmit={async e=>{e.preventDefault();const summary=Object.fromEntries(metrics.map(k=>[k,Math.round(totals[k])]));if(await state.perform('share',{id:share.id,summary},'Selected weekly totals shared.'))setShare(null);}}><h2>Weekly totals for {share.name}</h2>{Object.entries(labels).map(([key,label])=><label key={key}><input type="checkbox" checked={metrics.includes(key)} onChange={e=>setMetrics(e.target.checked?[...metrics,key]:metrics.filter(k=>k!==key))}/> {label} · {Math.round(totals[key])}</label>)}<div className="row"><button type="button" className="secondary" onClick={()=>setShare(null)}>Cancel</button><button className="primary" disabled={!metrics.length||state.busy}>Confirm share</button></div></form>}
 {feedback&&<RecordEditor title="Send encouragement" close={()=>setFeedback(null)} fields={[field('message','Message',null,{options:encouragement,required:true})]} save={async v=>{if(await state.perform('feedback',{id:feedback.id,message:v.message},'Encouragement sent.'))setFeedback(null);}}/>}
 {progress&&<ProgressReport userId={user.id} subject={progress} action="mentor-progress" close={()=>setProgress(null)}/>}</div>;
}

const assignableRoles=[['admin','Admin'],['mentor','Mentor']];
function RoleDirectory({userId,notify}) {
 const [draft,setDraft]=useState('');
 const [filter,setFilter]=useState({search:'',offset:0});
 const [rows,setRows]=useState(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [progress,setProgress]=useState(null);
 useEffect(()=>{
  let active=true;
  setRows(null);setError('');
  api(userId,'super-users',filter).then(result=>{if(active)setRows(result);},failure=>{if(active)setError(failure.message);});
  return ()=>{active=false;};
 },[userId,filter]);
 async function changeRole(member,role) {
  setBusy(true);setError('');
  try {
   const remove=member.roles.includes(role);
   await api(userId,remove?'remove-role':'grant-role',{id:member.id,role});
   setRows(previous=>previous.map(row=>row.id===member.id?{...row,roles:remove?row.roles.filter(item=>item!==role):[...row.roles,role]}:row));
   notify(remove?'Role removed.':'Role granted.');
  } catch(failure){setError(failure.message);}
  finally{setBusy(false);}
 }
 return <section className="panel form"><h2>Users and roles</h2>
  <form className="row" onSubmit={event=>{event.preventDefault();if(!busy)setFilter({search:draft.trim(),offset:0});}}>
   <input type="search" className="search-field" aria-label="Search by email or user ID" placeholder="Search by email or user ID" maxLength={254} value={draft} onChange={event=>setDraft(event.target.value)}/>
   <button className="secondary" disabled={busy}>Search</button>
  </form>
  {error&&<ErrorMessage>{error}</ErrorMessage>}
  {!rows&&!error&&<Loading label="Loading users…"/>}
  {rows?.length===0&&<Empty title="No matching users"/>}
  {!!rows?.length&&<ul className="record-list role-directory">{rows.slice(0,25).map(member=><li key={member.id}>
   <div><strong id={'account-'+member.id}>{member.email||member.id}</strong><small>{member.roles.map(role=>role==='super_admin'?'Super Admin':assignableRoles.find(([id])=>id===role)?.[1]).join(' · ')||'Member'}</small></div>
   <div className="row" role="group" aria-labelledby={'account-'+member.id}>{assignableRoles.map(([role,label])=><button key={role} className="secondary" disabled={busy} onClick={()=>changeRole(member,role)}>{member.roles.includes(role)?'Remove ':'Grant '}{label}</button>)}
    <button className="secondary" onClick={()=>setProgress({id:member.id,name:member.email||member.id})}>View progress</button></div>
  </li>)}</ul>}
  {(filter.offset>0||rows?.length>25)&&<div className="row">
   <button className="secondary" disabled={busy||filter.offset===0} onClick={()=>setFilter(previous=>({...previous,offset:previous.offset-25}))}>Previous users</button>
   <button className="secondary" disabled={busy||!rows||rows.length<=25} onClick={()=>setFilter(previous=>({...previous,offset:previous.offset+25}))}>Next users</button>
  </div>}
  {progress&&<ProgressReport userId={userId} subject={progress} action="super-progress" close={()=>setProgress(null)}/>}
 </section>;
}

export function Admin({user,open,notify}) {
 const state=useConnected(user,notify);
 const [stats,setStats]=useState(null);
 const [error,setError]=useState('');
 const [create,setCreate]=useState(false);
 const isSuper=state.data?.roles?.includes('super_admin');
 const canAdmin=canAccessAdministration(state.data);
 async function refresh(){try{setStats(await api(user.id,'admin-view'));}catch(e){setError(e.message);}}
 useEffect(()=>{if(canAdmin)void refresh();else setStats(null);},[canAdmin]);
 return <div><PageTop title="Administration" guide="admin" action={stats&&<NewButton onClick={()=>setCreate(true)}>Publish group</NewButton>}/><Gate {...state} user={user} open={open} description="Sign in with an administrator account to access this workspace."/>
 {state.data&&!canAdmin&&<section className="panel"><Empty title="Administrator access required" Icon={ShieldCheck}/></section>}
 {(error||state.error)&&<p className="form-error" role="alert">{error||state.error}</p>}
 {stats&&<div className="page-stack"><Stats items={[[ 'Accounts',stats.users],['Published groups',stats.groups],['Open reports',stats.reports.filter(x=>!x.resolved).length]]}/>
 {isSuper&&<RoleDirectory userId={user.id} notify={notify}/>}
 <section className="panel form"><h2>Published groups</h2><ul className="record-list">{state.data.groups.filter(g=>g.published).map(group=><li key={group.id}><div><strong>{group.title}</strong><small>{group.category}</small></div><button className="secondary" onClick={async()=>{await state.perform('group-hide',{id:group.id},'Group unpublished.');void refresh();}}>Unpublish</button></li>)}</ul></section>
 <section className="panel form"><h2>Moderation reports</h2><ul className="record-list">{stats.reports.map(r=><li key={r.id}><div><strong>{r.reason}</strong><small>{r.created_at.slice(0,10)}</small></div>{r.resolved?<span className="badge">Resolved</span>:<button className="secondary" onClick={async()=>{await state.perform('resolve',{id:r.id},'Report resolved.');void refresh();}}>Resolve</button>}</li>)}</ul></section>
 <section className="panel form"><h2>Audit activity</h2><Records items={stats.audit} render={r=><div><strong>{r.activity}</strong><small>{r.created_at}</small></div>}/></section></div>}
 {create&&<RecordEditor title="Publish a group" close={()=>setCreate(false)} fields={groupFields} save={async v=>{if(await state.perform('group-create',v,'Group published.')){setCreate(false);void refresh();}}}/>}</div>;
}


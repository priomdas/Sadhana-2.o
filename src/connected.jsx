'use client';
import Announcements from './announcements';
import {ReportButton} from './smart-builder';
import { useEffect, useState } from 'react';
import { Users, Landmark, Flag, History, ChevronDown, Link2, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react';
import { shift } from './model.mjs';
import { RecordEditor, titleField, field } from './practice';
import { Empty, ErrorMessage, Loading, Modal, NewButton, PageTop, Tabs, useText } from './ui';
import ProgressReport from './practice-report';
import { report } from './reports';

export function canAccessAdministration(account) {
 return Array.isArray(account?.roles)
  ? account.roles.some(role=>role==='admin'||role==='super_admin')
  : account?.role==='admin';
}

export async function connectedApi(userId,action,args) {
 const response=await fetch('/api/connected',{method:'POST',headers:{'Content-Type':'application/json','X-Sadhana-Account':userId},body:JSON.stringify({action,args})});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error||'The connection failed.');
 return result;
}
const api=connectedApi;
function useConnected(user,notify,viewAction='view') {
 const [data,setData]=useState(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 async function reload(){
  if(!user)return;
  try{setError('');setData(await api(user.id,viewAction));}
  catch(e){setError(e.message);}
 }
 useEffect(()=>{setData(null);void reload();},[user?.id,viewAction]);
 async function perform(action,args,message) {
  if(busy)return false;
  setBusy(true);setError('');
  try{await api(user.id,action,args);await reload();notify(message);return true;}
  catch(e){setError(e.message);return false;}
  finally{setBusy(false);}
 }
 return {data,error,busy,perform,reload,clearError:()=>setError('')};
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

function MentorRequest({mentor,close,busy,error,send}) {
 const t=useText();
 const [consent,setConsent]=useState(false);
 return <Modal title="Request connection" description={mentor.name} close={close} className="mobile-sheet">
  <form className="form" onSubmit={event=>{event.preventDefault();if(consent)void send();}}>
   <label className="mentor-consent"><input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)}/>{t('I agree to share printable weekly and monthly practice reports once this mentor accepts.')}</label>
   <p className="muted">{t('Reports cover Japa, worship, reading, study, hearing, and Seva. You can change sharing at any time.')}</p>
   {error&&<ErrorMessage>{error}</ErrorMessage>}
   <footer><button type="button" className="secondary" onClick={close}>{t('Cancel')}</button><button className="primary" disabled={!consent||busy}>{t('Send request')}</button></footer>
  </form>
 </Modal>;
}

function ShareMentorTotals({link,totals,close,busy,error,perform}) {
 const t=useText();
 const [metrics,setMetrics]=useState([]);
 async function submit(event) {
  event.preventDefault();
  if(!metrics.length)return;
  const summary=Object.fromEntries(metrics.map(key=>[key,Math.round(totals[key])]));
  if(await perform('share',{id:link.id,summary},'Selected weekly totals shared.'))close();
 }
 return <Modal title="Share weekly totals" description={link.name} close={close} className="mobile-sheet">
  <form className="form" onSubmit={submit}>
   {Object.entries(labels).map(([key,label])=><label className="mentor-consent" key={key}><input type="checkbox" checked={metrics.includes(key)} onChange={event=>setMetrics(event.target.checked?[...metrics,key]:metrics.filter(item=>item!==key))}/>{t(label)} · {Math.round(totals[key])}</label>)}
   {error&&<ErrorMessage>{error}</ErrorMessage>}
   <footer><button type="button" className="secondary" onClick={close}>{t('Cancel')}</button><button className="primary" disabled={!metrics.length||busy}>{t('Confirm share')}</button></footer>
  </form>
 </Modal>;
}

function ManageMentorConnection({link,close,busy,error,perform,encourage}) {
 const t=useText();
 return <Modal title="Manage connection" description={link.name} close={close} className="mobile-sheet">
  <div className="form">
   {link.mine?<>
    <label className="mentor-consent"><input type="checkbox" role="switch" checked={link.autoProgress} disabled={busy} onChange={event=>perform('mentor-sharing',{id:link.id,enabled:event.target.checked},'Automatic sharing updated.')}/>{t('Share Japa, Arati, and study automatically')}</label>
    <label className="mentor-consent"><input type="checkbox" role="switch" checked={link.detailedProgress} disabled={busy} onChange={event=>perform('mentor-detail',{id:link.id,enabled:event.target.checked},link.detailedProgress?'Detailed reports turned off.':'Detailed reports shared.')}/>{t('Share detailed practice reports')}</label>
    <p className="muted">{t('Detailed reports include weekly and monthly records and turn on automatic sharing.')}</p>
    {link.summary&&<button className="secondary" disabled={busy} onClick={()=>perform('unshare',{id:link.id},'Shared totals removed.')}>{t('Remove shared totals')}</button>}
   </>:<button className="secondary" onClick={encourage}>{t('Send encouragement')}</button>}
   {error&&<ErrorMessage>{error}</ErrorMessage>}
   <footer><button className="secondary danger" disabled={busy} onClick={async()=>{if(await perform('revoke',{id:link.id},'Connection removed.'))close();}}>{t('Remove connection')}</button></footer>
  </div>
 </Modal>;
}

export function Mentor({user,open,notify,prefs,docs,today,accountSection,access,update}) {
 const t=useText();
 const state=useConnected(user,notify,'mentor-view');
 const [dialog,setDialog]=useState(null);
 const dashboard=accountSection==='dashboard'&&access?.mentor;
 const links=(state.data?.links||[]).filter(link=>!dashboard||!link.mine);
 const mentors=dashboard?[]:state.data?.mentors||[];
 const selectedLink=links.find(link=>link.id===dialog?.id);
 const selectedMentor=mentors.find(mentor=>mentor.id===dialog?.id);
 const close=()=>setDialog(null);
 function show(kind,id) {state.clearError();setDialog({kind,id});}
 return <div className="mentor-page"><PageTop title={dashboard?"Mentor dashboard":"Mentor Connect"} guide="mentor"/><Gate {...state} user={user} open={open} description="Sign in to review your mentor connections."/>
  {state.data&&<div className="page-stack">
   {state.error&&!dialog&&<ErrorMessage>{state.error}</ErrorMessage>}
   {links.length>0&&<section className="panel form" aria-labelledby="mentor-connections"><h2 id="mentor-connections">{t('Connections')}</h2>
    <ul className="record-list mentor-directory">{links.map(link=>{
     const approved=link.status==='approved';
     const status=approved?'Connected':link.mine?'Request pending':'Request received';
     return <li key={link.id}>
      <div className="mentor-person"><span className="mentor-symbol"><Link2 size={17} aria-hidden="true"/></span><div className="mentor-person-copy">
       <div className="mentor-name"><strong>{link.name}</strong><span className="badge">{t(status)}</span></div>
       {link.summary&&<small>{Object.entries(link.summary).map(([key,value])=>`${t(labels[key])} ${value}`).join(' · ')}</small>}
       {link.feedback&&<p>{t(link.feedback)}</p>}
       {approved&&!link.mine&&!link.autoProgress&&<small>{t('Automatic progress sharing is off.')}</small>}
      </div></div>
      <div className="mentor-actions">
       {approved?<>
        {link.mine&&<button className="primary" onClick={()=>show('share',link.id)}>{t('Share weekly totals')}</button>}
        {!link.mine&&link.autoProgress&&link.detailedProgress&&<ReportButton {...{docs,user,today,prefs,update}} mode="mentor" subjects={[link]} load={api}/>}
        {!link.mine&&link.autoProgress&&<button className="primary" onClick={()=>show('report',link.id)}>{t(link.detailedProgress?'View practice report':'View weekly totals')}</button>}
        <button className="secondary" onClick={()=>show('manage',link.id)}>{t('Manage connection')}</button>
       </>:<>
        {!link.mine&&<button className="primary" disabled={state.busy} onClick={()=>state.perform('approve',{id:link.id},'Connection accepted.')}>{t('Accept')}</button>}
        <button className="secondary" disabled={state.busy} onClick={()=>state.perform('revoke',{id:link.id},link.mine?'Request cancelled.':'Request declined.')}>{t(link.mine?'Cancel request':'Decline')}</button>
       </>}
      </div>
     </li>;
    })}</ul>
   </section>}
   {mentors.length>0&&<section className="panel form" aria-labelledby="mentor-suggestions"><h2 id="mentor-suggestions">{t('Suggested mentors')}</h2>
    <ul className="record-list mentor-directory">{mentors.map(mentor=><li key={mentor.id}>
     <div className="mentor-person"><span className="mentor-symbol"><UserRound size={17} aria-hidden="true"/></span><strong>{mentor.name}</strong></div>
     <div className="mentor-actions"><button className="secondary" onClick={()=>show('request',mentor.id)}>{t('Request connection')}</button></div>
    </li>)}</ul>
   </section>}
   {!links.length&&!mentors.length&&<section className="panel"><Empty title="No mentor connections yet" description={dashboard?"Incoming requests will appear here.":"New mentors will appear here when available."} Icon={Link2}/></section>}
  </div>}
  {dialog?.kind==='request'&&selectedMentor&&<MentorRequest mentor={selectedMentor} close={close} busy={state.busy} error={state.error} send={async()=>{
   if(await state.perform('request',{id:selectedMentor.id,autoProgress:true,detailedProgress:true,name:(prefs.spiritual||prefs.name||'Devotee').slice(0,100)},'Request sent.'))close();
  }}/>}
  {dialog?.kind==='share'&&selectedLink&&<ShareMentorTotals link={selectedLink} totals={report(docs,prefs,shift(today,-6),today)} close={close} busy={state.busy} error={state.error} perform={state.perform}/>}
  {dialog?.kind==='manage'&&selectedLink&&<ManageMentorConnection link={selectedLink} close={close} busy={state.busy} error={state.error} perform={state.perform} encourage={()=>show('feedback',selectedLink.id)}/>}
  {dialog?.kind==='feedback'&&selectedLink&&<RecordEditor title="Send encouragement" close={close} fields={[field('message','Message',null,{options:encouragement,required:true})]} save={async value=>{
   if(!await state.perform('feedback',{id:selectedLink.id,message:value.message},'Encouragement sent.'))throw new Error('Encouragement could not be sent.');
   close();
  }}/>}
  {dialog?.kind==='report'&&selectedLink&&<ProgressReport load={api} userId={user.id} subject={selectedLink} mode="mentor" zone={prefs.zone} lang={prefs.language} close={close}/>}
 </div>;
}

const assignableRoles=[['admin','Admin'],['mentor','Mentor']];
function RoleDirectory({userId,notify,isSuper,prefs,builder}) {
 const [members,setMembers]=useState([]);
 const [draft,setDraft]=useState('');
 const [filter,setFilter]=useState({search:'',offset:0});
 const [rows,setRows]=useState(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [progress,setProgress]=useState(null);
 useEffect(()=>{
  let active=true;
  setRows(null);setError('');
  api(userId,'member-directory',filter).then(result=>{if(active)setRows(result);},failure=>{if(active)setError(failure.message);});
  return ()=>{active=false;};
 },[userId,isSuper,filter]);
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
 return <section className="panel form admin-directory"><div className="admin-tools"><h2>{isSuper?'Users and roles':'Member progress'}</h2>
  <form className="row" onSubmit={event=>{event.preventDefault();if(!busy)setFilter({search:draft.trim(),offset:0});}}>
   <input type="search" className="search-field" aria-label="Search by name, email, or user ID" placeholder="Name, email or ID" maxLength={254} value={draft} onChange={event=>setDraft(event.target.value)}/>
   <button className="secondary" disabled={busy}>Search</button>
  </form></div>
  {error&&<ErrorMessage>{error}</ErrorMessage>}
  {!rows&&!error&&<Loading label="Loading users…"/>}
  {rows?.length===0&&<Empty title="No matching users"/>}
  {!!rows?.length&&!members.length&&<small className="muted">Select 2–12 members for a group report.</small>}
  {members.length>0&&<div className="row"><ReportButton {...builder} subjects={members} group mode="admin" load={api} disabled={members.length<2}/><small>{members.length} / 12</small><button className="clean-link" onClick={()=>setMembers([])}>Clear selection</button></div>}
  {!!rows?.length&&<ul className="record-list role-directory">{rows.slice(0,25).map(member=><li key={member.id}>
   <input type="checkbox" aria-label={'Group report · '+(member.name||member.email||member.id)} checked={members.some(m=>m.id===member.id)} disabled={members.length>=12&&!members.some(m=>m.id===member.id)} onChange={e=>setMembers(e.target.checked?[...members,{id:member.id,name:member.name||member.email}]:members.filter(m=>m.id!==member.id))}/>
   <div className="admin-person"><strong>{member.name||'Name not set'}</strong><small id={'account-'+member.id}>{member.email||member.id}</small>{isSuper&&<small className="admin-role">{member.roles.map(role=>role==='super_admin'?'Super Admin':assignableRoles.find(([id])=>id===role)?.[1]).join(' · ')||'Member'}</small>}</div>
   <div className="row admin-actions" role="group" aria-labelledby={'account-'+member.id}>{isSuper&&assignableRoles.map(([role,label])=><button key={role} className="admin-access" disabled={busy} onClick={()=>changeRole(member,role)}>{member.roles.includes(role)?'Remove ':'Grant '}{label}</button>)}
    <ReportButton {...builder} subjects={[{id:member.id,name:member.name||member.email}]} mode="admin" load={api}/>
    <button className="secondary admin-view" onClick={()=>setProgress({id:member.id,name:member.email||member.id})}>View progress</button></div>
  </li>)}</ul>}
  {(filter.offset>0||rows?.length>25)&&<div className="row">
   <button className="secondary" disabled={busy||filter.offset===0} onClick={()=>setFilter(previous=>({...previous,offset:previous.offset-25}))}>Previous users</button>
   <button className="secondary" disabled={busy||!rows||rows.length<=25} onClick={()=>setFilter(previous=>({...previous,offset:previous.offset+25}))}>Next users</button>
  </div>}
  {progress&&<ProgressReport load={api} userId={userId} subject={progress} mode="admin" zone={prefs?.zone} lang={prefs?.language} close={()=>setProgress(null)}/>}
 </section>;
}

export function Admin({user,open,notify,prefs,docs,today,update}) {
 const state=useConnected(user,notify);
 const [stats,setStats]=useState(null);
 const [error,setError]=useState('');
 const [create,setCreate]=useState(false);
 const isSuper=state.data?.roles?.includes('super_admin');
 const canAdmin=canAccessAdministration(state.data);
 const published=state.data?.groups?.filter(g=>g.published)??[];
 const formatTime=value=>new Date(value).toLocaleString(prefs?.language||'en',{dateStyle:'medium',timeStyle:'short'});
 async function refresh(){try{setStats(await api(user.id,'admin-view'));}catch(e){setError(e.message);}}
 useEffect(()=>{if(canAdmin)void refresh();else setStats(null);},[canAdmin]);
 return <div><PageTop title="Administration" guide="admin" action={stats&&<NewButton onClick={()=>setCreate(true)}>Publish group</NewButton>}/><Gate {...state} user={user} open={open} description="Sign in with an administrator account to access this workspace."/>
 {state.data&&!canAdmin&&<section className="panel"><Empty title="Administrator access required" Icon={ShieldCheck}/></section>}
 {(error||state.error)&&<p className="form-error" role="alert">{error||state.error}</p>}
 {stats&&canAdmin&&<div className="page-stack admin-space">
 <dl className="panel admin-overview">
  {[[Users,'Accounts',stats.users],[Landmark,'Published groups',stats.groups],[Flag,'Open reports',stats.reports.filter(x=>!x.resolved).length]].map(([Icon,label,value])=>
   <div key={label}><dt><Icon size={18} aria-hidden="true"/>{label}</dt><dd>{value}</dd></div>)}
 </dl>
 <Announcements user={user} lang={prefs?.language}/>
 {canAdmin&&<RoleDirectory builder={{user,prefs,docs,today,update}} userId={user.id} notify={notify} isSuper={isSuper} prefs={prefs}/>}
 <div className="admin-pair"><section className="panel form"><h2>Published groups</h2>{!published.length&&<small>No published groups yet.</small>}<ul className="record-list">{published.map(group=><li key={group.id}><div><strong>{group.title}</strong><small>{group.category}</small></div><button className="secondary" onClick={async()=>{await state.perform('group-hide',{id:group.id},'Group unpublished.');void refresh();}}>Unpublish</button></li>)}</ul></section>
 <section className="panel form"><h2>Moderation reports</h2>{!stats.reports.length&&<small>No reports to review.</small>}<ul className="record-list">{stats.reports.map(r=><li key={r.id}><div><strong>{r.reason}</strong><small>{formatTime(r.created_at)}</small></div>{r.resolved?<span className="badge">Resolved</span>:<button className="secondary" onClick={async()=>{await state.perform('resolve',{id:r.id},'Report resolved.');void refresh();}}>Resolve</button>}</li>)}</ul></section>
 </div>
 <details className="panel admin-fold"><summary><History aria-hidden="true" size={21}/>Audit activity<ChevronDown aria-hidden="true" size={18}/></summary>
 {stats.audit.length?<ul className="admin-events">{stats.audit.map((r,i)=>
  <li key={r.id??i}><span>{r.activity.replace(/[-_]+/g,' ')}</span><time dateTime={r.created_at}>{formatTime(r.created_at)}</time></li>
 )}</ul>:<p>No activity yet.</p>}</details></div>}
 {create&&<RecordEditor title="Publish a group" close={()=>setCreate(false)} fields={groupFields} save={async v=>{if(await state.perform('group-create',v,'Group published.')){setCreate(false);void refresh();}}}/>}</div>;
}


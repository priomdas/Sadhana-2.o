'use client';
import {useState,useEffect} from 'react';
import {ArrowRight,ShieldCheck,Sunrise,Moon,Smartphone,Leaf,ChartColumn,Target,Printer} from 'lucide-react';
import {Lotus,PageTop,Ring,Tabs,useText} from './ui';
import {studyVisible,dateLabel,totalDates,shift} from './model.mjs';
import {essentialReport} from './essential-model.mjs';
import {durationText} from './essential';
import {AndroidUsage,deviceText} from './android-usage';
import {digital,usage,refreshUsage} from './digital-client';
import {categories,aggregate,platform,fields} from './digital-model.mjs';
import {DigitalReport} from './digital-report';

function Invitation({connected}){
 const t=useText();
 return <section className="dw-invite">
  <div className="dw-orbit" aria-hidden="true"><div><Lotus size={44}/></div><Leaf size={32}/></div>
  <div><small>{t(platform(window))} · {t(connected?'Connected device':'No connected device')}</small>
   <h2>{t(connected?'Waiting for device data':'Automatic tracking requires the SADHANA Android app.')}</h2>
   <p>{t('Web and installed web apps cannot read phone usage. Reports will appear here after an authorized Android sync.')}</p>
   <ul>{[[Smartphone,'Screen time and app usage'],[ChartColumn,'Weekly and monthly insights'],[Target,'Personal digital goals'],[ShieldCheck,'Optional mentor and admin sharing']].map(([Icon,label])=><li key={label}><Icon size={18}/>{t(label)}</li>)}</ul>
  </div>
 </section>;
}

function Switch({label,checked,disabled,change}){
 const t=useText();
 return <label className="v3-toggle"><strong>{t(label)}</strong><input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={e=>change(e.target.checked)}/></label>;
}

function Goals({options,apps,save,busy}){
 const t=useText();
 const [draft,set]=useState(options);
 function update(k,v,group){
  const next={...(group?draft[group]:draft)};
  if(v==='')delete next[k];else next[k]=group==='categories'?v:Number(v);
  set(group?{...draft,[group]:next}:next);
 }
 const input=(k,group)=><input type="number" inputMode="numeric" min="1" max="1440" value={(group?draft[group]:draft)?.[k]??''} onChange={e=>update(k,e.target.value,group)}/>;
 return <form className="v3-panel dw-goals no-print" onSubmit={e=>{e.preventDefault();save('options',{options:draft})}}>
  <h2>{t('Personal digital goals')}</h2><p>{t('Minutes per day. Leave blank for no target. These goals do not block apps.')}</p>
  <div className="dw-grid">{[['limit','Screen time'],['morning','Morning usage'],['bedtime','Before bedtime'],['social','Social media']].map(([key,label])=><label key={key}>{t(label)}{input(key)}</label>)}</div>
  {apps.length>0&&<details><summary>{t('App categories and goals')}</summary>{apps.map(a=><div key={a.id} className="dw-grid"><label>{a.name}<select value={draft.categories?.[a.id]||''} onChange={e=>update(a.id,e.target.value,'categories')}><option value="">—</option>{categories.map(c=><option key={c} value={c}>{t(c)}</option>)}</select></label><label>{t('Daily goal')} · {a.name}{input(a.id,'limits')}</label></div>)}</details>}
  <button disabled={busy} className="primary">{t('Save goals')}</button>
 </form>;
}

function Balance({docs,prefs,from,to,today,screen,time}){
 const t=useText();
 const report=essentialReport(docs,prefs,from,to,today);
 const sum=values=>values.length?values.reduce((a,b)=>a+b,0):null;
 const duration=sum(report.rows.flatMap(row=>row.rounds.filter(r=>r.duration>0).map(r=>r.duration*r.count/60000)));
 const study=sum(report.rows.map(r=>r.study).filter(Boolean));
 const sleep=sum(report.rows.map(r=>r.rest.actual).filter(Number.isFinite));
 const items=[['Timed Japa',duration],['Grantha Adhyayan',report.durations.reading.total||null],['Lecture hearing',report.durations.hearing.total||null],
  ...(studyVisible(prefs)&&study?[['Study',study]]:[]),['Screen time',screen],['Actual sleep',sleep]];
 return <section className="v3-panel dw-balance"><Lotus size={32}/><h2>{t('Digital & Spiritual Balance')}</h2>
  <dl>{items.map(([title,value])=><div key={title}><dt>{t(title)}</dt><dd>{time(value)}</dd></div>)}</dl>
  <p>{t('Activities can overlap. Phone time may include study or practice. Only timed Japa and recorded actual sleep are shown.')}</p>
 </section>;
}

function Insights({rows,previous,state,span,from,to,docs,prefs,today}){
 const t=useText(),lang=prefs.language,n=v=>Number(v).toLocaleString(lang),time=v=>durationText(v??null,lang,t);
 const [icons,setIcons]=useState({})
 const a=aggregate(rows,state.options),prior=aggregate(previous);
 const ids=JSON.stringify(a.apps.map(app=>app.id))
 useEffect(()=>{
  if(!state.local||!state.localSelected)return
  let active=true
  setIcons({})
  const packages=JSON.parse(ids)
  async function loadIcons(){
   for(let i=0;active&&i<packages.length;i+=20){
    const batch=await usage()(state.user,'icons',{ids:packages.slice(i,i+20)})
    if(active)setIcons(old=>({...old,...batch}))
   }
  }
  loadIcons().catch(()=>{})
  return ()=>{active=false}
 },[ids,state.localSelected,state.user])
 const dates=totalDates(from,to);
 const peak=Math.max(1,...rows.map(r=>r.metrics.screen||0));
 const target=state.options.limit;
 const difference=a.days===span&&prior.days===span?a.average-prior.average:null;
 const social=a.apps.filter(app=>state.options.categories?.[app.id]==='Social media');
 const limit=(k)=>state.options[k]&&span===1?' / '+time(state.options[k]):'';
 return <>
  <section className="v3-panel dw-insights">
   <div className="dw-hero">
    <Ring size={154} value={a.screen==null?0:100*a.screen/(target?target*span:span*1440)} color="var(--gold)" label={t('Screen time')+' '+time(a.screen)}>
     <strong>{time(a.screen)}</strong><small>{t('Screen time')}</small>
    </Ring>
    <div><h2>{t('Daily average')} · {time(a.average)}</h2>
     <p>{t('Days with data')} {n(rows.length)} / {n(span)} · {t('Complete days')} {n(a.days)}</p>
     <p>{t('Daily goal')} · {time(target)}</p>
     {target&&a.days>0&&<p>{t('Goal consistency')} · {n(a.met)} / {n(a.days)}</p>}
     {difference!==null&&<p>{t('Change in daily average')} · {difference>0?'+':difference<0?'−':''}{time(Math.abs(difference))}</p>}
    </div>
   </div>
   <p>{t('Screen time measures interactive minutes. Averages use complete days. The ring compares the total with your target or the full period.')}</p>
   {state.localSelected&&<p>{deviceText(lang,'Estimates in device time. Morning 05–09, late night 22–05, bedtime uses the preceding hour when available.','ফোনের স্থানীয় সময় অনুযায়ী আনুমানিক হিসাব। সকাল ৫–৯, রাত ১০–ভোর ৫, তথ্য থাকলে শোয়ার আগের এক ঘণ্টা।','फ़ोन के स्थानीय समय के अनुमान। सुबह ५–९, रात १०–सुबह ५, उपलब्ध होने पर सोने से पहले का घंटा।')}</p>}
   {span===1&&rows[0]?.hours&&<details><summary>{deviceText(lang,'Hourly screen time','ঘণ্টাভিত্তিক স্ক্রিন টাইম','प्रति घंटा स्क्रीन समय')}</summary>
    <div className="dw-hours">{rows[0].hours.map((v,i)=>v==null?null:<div key={i}><span>{n(i)}:00</span><progress aria-label={n(i)+':00'} max={Math.max(60,v)} value={v}/><small>{time(v)}</small></div>)}</div>
   </details>}
   {span>1&&<div className="dw-plot" style={{'--days':span}}>{dates.map(d=>{
    const row=rows.find(r=>r.date===d);
    const value=row?.metrics.screen;
    const desc=dateLabel(d,lang)+' · '+time(value)+(row&&!row.metrics.complete?' · '+t('Partial'):'');
    return <div role="img" aria-label={desc} title={desc} key={d}><i data-partial={!row?.metrics.complete} style={{height:value==null?0:Math.max(2,100*value/peak)+'%'}}/>{span===7&&<small>{n(d.slice(-2))}</small>}</div>;
   })}</div>}
   <details><summary>{t('Daily screen time')}</summary><dl>{dates.map(d=>{
    const row=rows.find(r=>r.date===d);
    return <div key={d}><dt>{dateLabel(d,lang)} {row?.zone} {row&&!row.metrics.complete?t('Partial'):''}</dt><dd>{time(row?.metrics.screen)}</dd></div>;
   })}</dl></details>
   <dl>{[['morning',Sunrise],['bedtime',Moon]].map(([k,Icon])=><div key={k}><dt><Icon size={16}/> {t(fields[k])}</dt><dd>{time(a[k])}{limit(k)}</dd></div>)}
    {a.late!=null&&<div><dt>{t('Late-night usage')}</dt><dd>{time(a.late)}</dd></div>}
    {a.openings!=null&&<div><dt>{t('App openings')}</dt><dd>{n(a.openings)}</dd></div>}
    {a.unlocks!=null&&<div><dt>{t('Unlocks')}</dt><dd>{n(a.unlocks)}</dd></div>}
    {social.length>0&&<div><dt>{t('Social media')}</dt><dd>{time(social.reduce((s,r)=>s+r.minutes,0))}{limit('social')}</dd></div>}
   </dl>
  </section>
  <div className="dw-columns"><section className="v3-panel dw-apps"><h2>{t('Most used apps')}</h2>
   <p>{t('App foreground minutes may overlap. Percentages use recorded app minutes only.')}</p>
   {!a.apps.length&&<p>{t('Not recorded')}</p>}
   {a.apps.map(app=><div key={app.id}><strong>{state.localSelected&&(icons[app.id]?<img alt="" className="dw-app-icon" src={icons[app.id]}/>:<span aria-hidden="true" className="dw-app-icon dw-initial">{app.name.slice(0,1).toUpperCase()}</span>)}{app.name}</strong><span>{time(app.minutes)}{span===1&&state.options.limits?.[app.id]?' / '+time(state.options.limits[app.id]):''}</span>
    <progress aria-label={app.name} value={app.minutes} max={a.appTotal||1}/>
    <small>{t(state.options.categories?.[app.id]||'Other')}</small><small>{a.appTotal?n(Math.round(app.minutes*100/a.appTotal))+'%':'—'}</small></div>)}
  </section>
  <Balance {...{docs,prefs,from,to,today,time}} screen={a.screen}/></div>
 </>;
}

function Sharing({selector,state,device,apps,span,to,user,lang,save,busy,today}){
 const t=useText();
 const [choice,setChoice]=useState('');
 const [draft,setDraft]=useState({ongoing:false,expires:shift(today,30),fields:[],apps:[]});
 const [preview,setPreview]=useState(null),[error,setError]=useState(false),[loading,setLoading]=useState(false);
 const id=r=>r.kind+':'+r.id;
 const selected=state.recipients.find(r=>id(r)===choice);
 const scope={...draft,kind:selected?.kind,recipient:selected?.id,device:device?.device,span,ending:to};
 const token=JSON.stringify(scope);
 function change(values){setDraft({...draft,...values});setPreview(null);setError(false)}
 function check(group,key,label){
  const checked=draft[group].includes(key);
  return <label key={key} className="dw-check"><input type="checkbox" checked={checked} onChange={()=>change({
   [group]:checked?draft[group].filter(v=>v!==key&&(key!=='apps'||v!=='category')):[...draft[group],key],
   ...(key==='apps'?{apps:[]}:{}),
  })}/>{label}</label>;
 }
 const l=(...labels)=>deviceText(lang,...labels)
 const invalid=!selected||!device?.connected||!draft.fields.length||!draft.expires||draft.expires<today||draft.expires>shift(today,365)||(draft.fields.includes('apps')&&(!draft.apps.length||draft.apps.some(id=>!apps.some(a=>a.id===id))))
 async function submit(grant){
  if(invalid||loading||busy)return
  setLoading(true);setError(false)
  try{
   const data=preview?.token===token?preview.data:await digital(user.id,'preview',scope)
   if(!data)throw Error()
   if(grant){
    await save('grant',{...scope,preview:data})
    setPreview(null)
   }else setPreview({token,data})
  }catch{setError(true)}finally{setLoading(false)}
 }
 const role=r=>t(r.kind==='mentor'?'Mentor':'Admin')
 const recipient=r=>r.name+(state.recipients.some(other=>id(other)!==id(r)&&other.name===r.name&&other.kind===r.kind)?' · '+r.id.slice(0,8):'')
 const replaces=state.permissions.some(p=>p.kind===selected?.kind&&p.recipient===selected?.id)
 return <section className="v3-panel dw-share">
  <h2>{t('Sharing permissions')}</h2>
  {!device?.connected?<p>{t('No connected device')}</p>:!state.recipients.length?<p>{t('No eligible recipient')}</p>:<>
   <fieldset disabled={busy||loading} className="dw-pick no-print">
    <legend>{l('Who can see it?','কাকে দেখাবেন?','किसे दिखाएँ?')}</legend>
    <div className="dw-picks">{state.recipients.map(r=><label className="dw-check" key={id(r)}>
     <input type="radio" name="recipient" checked={choice===id(r)} onChange={()=>{setChoice(id(r));change({fields:[],apps:[],ongoing:false,expires:shift(today,30)})}}/>
     <span>{recipient(r)}<small>{role(r)}</small></span>
    </label>)}</div>
   </fieldset>
   {selected&&<>
    <fieldset className="dw-pick no-print" disabled={busy||loading}>
     <legend>{l('What can they see?','কী কী দেখাবেন?','क्या दिखाएँ?')}</legend>
     <div className="dw-picks">{['screen','average','daily','goal','morning','bedtime','unlocks','apps'].map(k=>check('fields',k,t(fields[k])))}</div>
     {draft.fields.includes('apps')&&<div className="dw-app-choice">
      {apps.length?<><strong>{t('Selected app names and durations')}</strong>
      <div className="dw-picks">{apps.map(a=>check('apps',a.id,a.name+(apps.some(b=>b.id!==a.id&&b.name===a.name)?' · '+a.id:'')))}</div>
      {check('fields','category',t(fields.category))}</>:<p>{t('Not recorded')}</p>}
     </div>}
    </fieldset>
    <div className="dw-scope no-print">
     <strong>{recipient(selected)} · {role(selected)}</strong>
     <small>{device.label}{state.devices.length>1?' · '+device.device.slice(0,6):''} · {shift(to,1-span)} – {to}</small>
     <small>{t(draft.ongoing?'Rolling access':'One report opening')} · {t('Expires')} {draft.expires} UTC</small>
     {draft.ongoing&&<small>{t('Matching rolling periods through expiry, including future records.')}</small>}
     {replaces&&<small>{t('This replaces the current permission for this recipient and role.')}</small>}
    </div>
   </>}
  </>}
  {device&&<details className="dw-more no-print">
   <summary>{l('More options','আরও অপশন','अन्य विकल्प')}</summary>
   <fieldset disabled={busy||loading}>
    {selector}
    {selected&&<>
     <Switch label="Rolling access" checked={draft.ongoing} change={ongoing=>change({ongoing})}/>
     <label>{t('Expires')} · UTC<input type="date" min={today} max={shift(today,365)} value={draft.expires} onChange={e=>change({expires:e.target.value})}/></label>
     <button className="secondary" disabled={invalid} onClick={()=>submit(false)}>{t('Preview shared report')}</button>
    </>}
   </fieldset>
  </details>}
  {error&&<p role="alert">{t('No matching report. Check the dates and permissions.')}</p>}
  {preview?.token===token&&<DigitalReport data={preview.data} lang={lang}/>}
  {selected&&device?.connected&&<button disabled={busy||loading||invalid} className="primary dw-grant no-print" onClick={()=>submit(true)}>{t(loading?'Loading…':'Grant access')}</button>}
  {state.permissions.map(p=>{
   const r=state.recipients.find(r=>r.kind===p.kind&&r.id===p.recipient);
   return <article className="no-print" key={p.kind+p.recipient}><strong>{t(p.kind==='mentor'?'Mentor':'Admin')} · {r?recipient(r):p.recipient}</strong>
    <p>{state.devices.find(d=>d.device===p.device)?.label} · {t(p.ongoing?'Rolling access':'One report opening')} · {p.span} {t('days')}</p>
    <p>{shift(p.ending,1-p.span)} – {p.ongoing?p.expires:p.ending} · {t('Expires')} {p.expires} UTC</p>
    <p>{p.fields.map(k=>t(fields[k])).join(' · ')}</p>
    {p.apps.map(k=><small key={k}>{k} </small>)}
    <button disabled={busy} className="secondary" onClick={()=>save('revoke',{kind:p.kind,recipient:p.recipient})}>{t('Revoke access')}</button>
   </article>;
  })}
  <small className="no-print">{t('Private by default. Printed or downloaded copies cannot be recalled.')}</small>
 </section>;
}

export default function Digital(props){
 return <DigitalPage key={props.user.id+':'+props.route} {...props}/>;
}
function DigitalPage({user,prefs,today,route,go,docs}){
 const t=useText(),privacy=route==='digital-privacy',lang=prefs.language;
 const [state,setState]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[confirm,setConfirm]=useState('');
 const [selected,setSelected]=useState(''),[span,setSpan]=useState(7),[to,setTo]=useState(today);
 const [result,setResult]=useState(null),[refresh,setRefresh]=useState(0),[retry,setRetry]=useState(0);
 const [waiting,wait]=useState(false)
 const device=state?.devices.find(d=>d.device===selected)||state?.devices.find(d=>d.connected)||state?.devices[0];
 const limitDate=device?.local?state.local.today:today
 const from=shift(to,1-span);
 const key=JSON.stringify([device?.device,to,span,refresh]);
 const active=key===result?.key?result:null;
 const rows=active?.rows.filter(r=>r.date>=from)||[];
 const apps=aggregate(rows).apps;
 const previous=active?.rows.filter(r=>r.date<from)||[];
 const load=async()=>{
  const s=await digital(user.id,'state')
  if(s.local&&!privacy&&(s.local.tracking||s.local.count)){
   s.devices.unshift({device:'local',label:deviceText(lang,'This phone','এই ফোন','यह फ़ोन'),local:true,connected:s.local.tracking,synced:s.devices.find(d=>d.device===s.local.device)?.synced})
   s.user=user.id
  }
  return s
 }
 const reload=async()=>{
  const info=await refreshUsage(user.id)
  wait(!!info?.waiting)
  setRetry(v=>v+1);setRefresh(v=>v+1)
 }
 useEffect(()=>{
  if(!usage())return
  const receive=e=>{if(e.detail.id===user.id){wait(!!e.detail.info?.waiting);setRetry(v=>v+1);setRefresh(v=>v+1)}}
  window.addEventListener('usage-updated',receive)
  reload().catch(()=>{})
  return ()=>window.removeEventListener('usage-updated',receive)
 },[user.id,privacy])
 const readable=device?.local||device?.synced;
 useEffect(()=>{
  let current=true;
  load().then(s=>{if(current){if(!state&&s.devices[0]?.local)setTo(s.local.today);setState(s)}},()=>{if(current)setMessage('Unavailable · Retry')});
  return ()=>{current=false};
 },[user.id,retry,privacy]);
 useEffect(()=>{
  if(!state?.enabled||!readable)return;
  let current=true;
  digital(user.id,'days',{device:device.device,from:shift(from,-span),to}).then(rows=>{
   if(current)setResult({key,rows});
  },()=>{if(current)setResult({key,rows:[],failed:true})});
  return ()=>{current=false};
 },[key,state?.enabled,readable]);
 async function save(action,args){
  setBusy(true);setMessage('');
  try{
   await digital(user.id,action,args);
   setConfirm('');setState(await load());if(usage())await reload();setRefresh(v=>v+1);setMessage('Saved');
  }catch{setMessage('Unavailable · Retry')}finally{setBusy(false)}
 }
 function confirmAction(id,label,action,args){
  return confirm===id?<div role="group" className="row"><button className="secondary" onClick={()=>setConfirm('')}>{t('Cancel')}</button>
   <button disabled={busy} className="primary" onClick={()=>save(action,args)}>{t('Confirm')} · {t(label)}</button></div>:
   <button className="secondary" onClick={()=>setConfirm(id)}>{t(label)}</button>;
 }
 const selector=state?.enabled&&device&&<section className="dw-select v3-panel">
  <label>{t('Device')}<select value={device.device} onChange={e=>{setSelected(e.target.value);setConfirm('')}}>
   {state.devices.map(d=><option key={d.device} value={d.device}>{d.label} · {d.device.slice(0,6)}</option>)}
  </select></label>
  <label>{t('Period ending')}<input type="date" value={to} max={limitDate} onChange={e=>{if(e.target.value&&e.target.value<=limitDate)setTo(e.target.value)}}/></label>
  <Tabs label="Period" value={span} set={setSpan} options={[...(privacy?[]:[[1,'Daily']]),[7,'Last 7 days'],[30,'Last 30 days']]}/>
  <small>{t(device.connected?'Connected device':'Disconnected')} · Android · {t('Last sync')} {device.synced?new Date(device.synced).toLocaleString(lang):'—'}</small>
  <small>{from} – {to}</small>
  {!privacy&&<button className="clean-link no-print" onClick={()=>reload().catch(()=>setMessage("Unavailable · Retry"))}>{t('Refresh reports')}</button>}
 </section>;
 return <div className="dw-page v3-essential">
  {privacy&&<button className="clean-link no-print" onClick={()=>go(state?.enabled?'digital':'privacy')}>{t('Back')}</button>}
  <PageTop title={privacy?'Digital Wellbeing Privacy':'Digital Wellbeing'} action={!privacy&&<button className="secondary no-print" onClick={()=>go('digital-privacy')}><ShieldCheck size={17}/>{t('Privacy & sharing')}</button>}/>
  {!state&&!message&&<p role="status">{t('Loading…')}</p>}
  {message&&<div role="status" className="dw-status no-print">{message==='Saved'?t(message):<button className="secondary" onClick={()=>{setMessage('');setRetry(v=>v+1)}}>{t(message)}</button>}</div>}
  {privacy&&state?.enabled&&!state.offline&&<Sharing key={device?.device+':'+refresh} {...{selector,state,device,apps,span,to,user,lang,save,busy,today}}/>}
  {state&&!state.enabled&&!privacy&&!state.local&&<Invitation connected={false}/>}
  {state&&(privacy||!state.enabled)&&<section className="v3-panel">
   <Switch label="Digital Wellbeing" checked={state.enabled} disabled={busy} change={on=>save('enable',{on})}/>
   <p>{t('Requires Android for tracking. Turning off stops sync and revokes sharing. Saved records stay private.')}</p>
   <Switch label="Sync device usage" checked={state.syncing} disabled={busy||!state.enabled} change={on=>save('sync',{on})}/>
   <p>{t('Turning off sync stops uploads. Saved reports and existing permissions remain until revoked or deleted.')}</p>
  </section>}
  {state?.enabled&&!privacy&&!device&&!state.local&&<button className="clean-link no-print" onClick={()=>setRetry(v=>v+1)}>{t('Refresh reports')}</button>}
  {state?.local&&(state.enabled||privacy)&&<AndroidUsage user={user.id} {...{state,lang,privacy,waiting}} refresh={reload}/>}
  {!privacy&&selector}
  {state?.enabled&&readable&&!active&&<p role="status">{t('Loading…')}</p>}
  {active?.failed&&<button className="secondary" onClick={()=>setRefresh(v=>v+1)}>{t('Unavailable · Retry')}</button>}
  {state?.enabled&&!privacy&&<>
   {!readable?(state.local?null:<Invitation connected={device?.connected}/>):active&&!active.failed&&(rows.length?<><Insights state={{...state,localSelected:device.local}} {...{rows,previous,span,from,to,docs,prefs,today}}/>
    <button className="secondary no-print" onClick={()=>window.print()}><Printer size={16}/>{t('Print / PDF')}</button></>:<p>{t('No recorded usage for these dates.')}</p>)}
   <Goals key={JSON.stringify(state.options)} options={state.options} {...{apps,save,busy}}/>
  </>}
  {privacy&&state&&<>
   <section className="v3-panel"><h2>{t('Manage data')}</h2>
    <p>{t('Disconnecting stops uploads and revokes this device’s shares. Deletion removes all device reports, goals and permissions. Access logs remain until account deletion.')}</p>
    {state.enabled&&device?.connected&&confirmAction(device.device,'Disconnect device','disconnect',{device:device.device})}
    {(state.devices.length>0||Object.keys(state.options).length>0)&&confirmAction('erase','Delete digital data','erase',{confirm:true})}
   </section>
  </>}
 </div>;
}

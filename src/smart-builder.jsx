'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal,flushSync} from 'react-dom';
import {ArrowLeft,ArrowRight,Printer,SlidersHorizontal,BookOpen,BookmarkPlus} from 'lucide-react';
import {dateLabel,formatTime,id,list,shift} from './model.mjs';
import {personalDevice,digital} from './digital-client';
import {buildLabel} from './release.mjs';
import {Field,Modal,Lotus,useText} from './ui';
import {periods,rangeFor,moveRange,personalSource,sharedSource,measure,available,defaults,essential,preset,standard,formatOptions} from './smart-report.mjs';

async function deviceRows(user,r){
 const state=await digital(user,'state');
 const device=personalDevice(state);
 if(!device)return [];
 const result=[];
 for(let from=r.from;from<=r.to;from=shift(from,62)){
  const to=shift(from,61)<r.to?shift(from,61):r.to;
  result.push(...await digital(user,'days',{device:device.device,from,to}));
 }
 return result;
}

export function ReportButton(props){
 const [show,set]=useState(false);
 const t=useText();
 return <><button className="secondary no-print smart-open" disabled={props.disabled} onClick={()=>set(true)}><SlidersHorizontal size={16}/>{t(props.group?'Group report':'Report builder')}</button>
 {show&&<Builder {...props} close={()=>set(false)}/>}</>;
}
function Tick({label,on,change}){
 return <label className="sr-tick"><input type="checkbox" checked={on} onChange={e=>change(e.target.checked)}/>{label}</label>;
}
const flip=(items,keys,on)=>on?[...new Set([...items,...keys])]:items.filter(k=>!keys.includes(k));
function Builder({close,docs,prefs,update,user,today,subjects,load,mode='personal'}){
 const t=useText(),lang=prefs.language;
 const [period,periodSet]=useState('Weekly'),[end,endSet]=useState(today),[start,startSet]=useState(shift(today,-6));
 const [keys,choose]=useState(essential),[options,display]=useState(standard);
 const [name,setName]=useState(''),[message,say]=useState('');
 const [digitalOn,include]=useState(false),[revision,refresh]=useState(0);
 const [result,setResult]=useState(null),[printing,printSet]=useState(null);
 const [selectedTemplate,selectTemplate]=useState(''),[readyPreset,applyPreset]=useState(null);
 const counter=useRef(0);
 const remote=mode!=='personal';
 const r=rangeFor(period,end,start);
 const valid=r&&end<=today;
 const compare=options.includes('Compare periods');
 const people=remote?subjects.map(x=>x.id):[user.id];
 const request=JSON.stringify([people,mode,r,digitalOn,revision]);
 const active=result?.key===request?result:null;
 const templates=list(docs,'report-template').filter(v=>typeof v.name==='string'&&Array.isArray(v.metrics)&&Array.isArray(v.options));
 async function fetchRange(range){
  if(!remote)return [personalSource(docs,prefs,today,range,digitalOn?await deviceRows(user.id,range):[])];
  const data=[];
  for(const subject of subjects){
   const result=await load(user.id,mode+'-practice-report',{id:subject.id,smart:true,span:range.days,end:range.to,zone:prefs.zone||Intl.DateTimeFormat().resolvedOptions().timeZone,includeDigital:digitalOn&&subjects.length===1});
   data.push(sharedSource(result,range));
  }
  return data;
 }
 async function read(){
  const current=await fetchRange(r);
  const previous=compare?await fetchRange(moveRange(r,-1)):null;
  return {current,previous,metrics:available(current),key:request};
 }
 useEffect(()=>{
  if(!valid)return;
  const token=++counter.current;
  setResult(null);
  const wait=setTimeout(()=>read().then(data=>{
   if(token!==counter.current)return;
   setResult(data);
   if(readyPreset){choose(preset(readyPreset,data.metrics));applyPreset(null)}
  },()=>{if(token===counter.current)setResult({key:request,error:true})}),120);
  return ()=>{clearTimeout(wait);counter.current++};
 },[request,valid]);
 useEffect(()=>{
  if(!remote)return;
  const expire=()=>{counter.current++;setResult(null);refresh(v=>v+1)};
  const hide=()=>{if(document.hidden){counter.current++;setResult({key:request,error:true})}else expire()};
  document.addEventListener('visibilitychange',hide);
  const timeout=setTimeout(()=>{counter.current++;setResult({key:request,error:true})},120000);
  return ()=>{clearTimeout(timeout);document.removeEventListener('visibilitychange',hide)};
 },[request]);
 useEffect(()=>{
  if(!compare||!active?.current||active.previous)return;
  const token=counter.current;
  let enabled=true;
  fetchRange(moveRange(r,-1)).then(previous=>{
   if(enabled&&token===counter.current)setResult({...active,previous});
  },()=>{if(enabled&&token===counter.current)setResult({key:request,error:true})});
  return ()=>{enabled=false};
 },[compare,active,request]);
 const metrics=active?.metrics||[];
 const chosen=metrics.filter(m=>keys.includes(m.key));
 function move(n){
  const next=moveRange(r,n);
  startSet(next.from);endSet(next.to);
 }
 function reset(){
  periodSet("Weekly");endSet(today);startSet(shift(today,-6));
  display(standard);choose(essential);include(false);selectTemplate('');applyPreset(null);say('');
 }
 function template(value){
  selectTemplate(value);say('');
  if(value.startsWith('preset:')){
   const title=defaults[Number(value.slice(7))];
   if(!title)return;
   display(standard);applyPreset(title);choose([]);
   include(title===defaults[3]&&people.length===1);
  }else{
   const saved=templates.find(item=>item.id===value);
   if(!saved)return reset();
   applyPreset(null);choose(saved.metrics);display(saved.options.filter(k=>formatOptions.includes(k)));
   if(periods.includes(saved.period))periodSet(saved.period);
   include(saved.digital===true&&people.length===1);
  }
  refresh(v=>v+1);
 }
 function save(e){
  e.preventDefault();
  if(!name.trim()||!chosen.length)return;
  update({['report-template:'+id()]:{name:name.trim(),period,metrics:chosen.map(m=>m.key).filter(k=>!k.startsWith('app:')&&!k.startsWith('shared:apps:')),options,digital:digitalOn}});
  setName('');say('Template saved');
 }
 const heading=remote?(subjects.length>1?t('Group report')+' · '+people.length:subjects[0].name):prefs.name;
 const props={lang,r,options,period,heading,group:people.length};
 async function exportNow(){
  const token=++counter.current;
  setResult(null);
  try{
   const fresh=await read();
   if(token!==counter.current)return;
   const allowed=fresh.metrics.filter(m=>chosen.some(old=>old.key===m.key&&old.name===m.name));
   setResult(fresh);
   if(!allowed.length||allowed.length!==chosen.length){say('Access changed. Review the report again.');return}
   await document.fonts.ready;
   if(token!==counter.current)return;
   flushSync(()=>printSet({...props,current:fresh.current,previous:fresh.previous,chosen:allowed}));
   window.print();
  }catch{if(token===counter.current)setResult({key:request,error:true})}
  finally{printSet(null)}
 }
 return <Modal title="Report builder" description={heading} close={close} className="smart-dialog" focusHeading>
 <div className="sr-controls">
  <div className="sr-period">
   <Field label="Period"><select value={period} onChange={e=>{periodSet(e.target.value);if(r)startSet(r.from)}}>{periods.map(p=><option key={p} value={p}>{t(p)}</option>)}</select></Field>
   {period==='Custom period'&&<Field label="From"><input type="date" min="1900-01-01" max={end} value={start} onChange={e=>startSet(e.target.value)}/></Field>}
   <Field label="Period ending"><input type="date" min="1900-01-01" max={today} value={end} onChange={e=>endSet(e.target.value)}/></Field>
   <div className="row"><button className="icon-btn" aria-label={t('Previous period')} disabled={!valid||shift(r.from,-r.days)<'1900-01-01'} onClick={()=>move(-1)}><ArrowLeft size={17}/></button>
   <button className="icon-btn" aria-label={t('Next period')} disabled={!valid||moveRange(r,1).to>today} onClick={()=>move(1)}><ArrowRight size={17}/></button>
   <button className="secondary" onClick={()=>{endSet(today);startSet(shift(today,1-(r?.days||7)))}}>{t('Today')}</button></div>
  </div>
  <Field label="Report template"><select value={selectedTemplate} onChange={e=>template(e.target.value)}>
   <option value="">{t('Custom report')}</option>{defaults.map((d,i)=><option key={d} value={'preset:'+i}>{t(d)}</option>)}
   {templates.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
  {people.length===1&&<section className="sr-screen">
   <strong>{t('Screen time')}</strong>
   {remote&&<div className="row">{[7,30].map(days=><button key={days} className="secondary" aria-pressed={r?.days===days} disabled={!end||end>today} onClick={()=>{
    periodSet(days===7?'Weekly':'Custom period');startSet(shift(end,1-days));selectTemplate('')
   }}>{t(days===7?'Last 7 days':'Last 30 days')}</button>)}</div>}
   <Tick label={t('Include available Digital Wellbeing data')} on={digitalOn} change={v=>{
    include(v);selectTemplate('')
    if(v)choose(old=>flip(old,['screen','shared:screen','shared:average'],true))
   }}/>
   {remote&&!digitalOn&&<small>{t('Screen time requires synced data and separate permission for this exact period. Check Digital Wellbeing → Privacy & sharing.')}</small>}
   {digitalOn&&active?.current&&<small role="status">{metrics.some(m=>['Digital Wellbeing','App usage'].includes(m.category))?t('Choose more activity and app details in Customize report.'):t(remote?'Match the shared dates and check sync. A used one-time grant needs to be shared again.':'No screen time records for these dates. Check Usage Access and refresh Digital Wellbeing.')}</small>}
  </section>}
  {remote&&digitalOn&&<small>{t('Opening a report may use a one-time grant. Printing requires a fresh check.')}</small>}
  {!valid?<p role="alert">{t('Choose up to 366 days ending no later than today.')}</p>:active?.error?<p role="alert">{t('Report unavailable. Check access, dates and connection.')} <button className="secondary" onClick={()=>refresh(v=>v+1)}>{t('Retry')}</button> <button className="secondary" onClick={reset}>{t('Reset to default')}</button></p>:!active?<p role="status">{t('Loading report…')}</p>:<>
   <details className="sr-choices"><summary>{t('Customize report')} · {chosen.length}</summary>
    <div className="row">{[['Select all',metrics.map(m=>m.key)],['Clear selection',[]]].map(([label,values])=><button key={label} className="secondary" onClick={()=>{choose(values);selectTemplate('')}}>{t(label)}</button>)}<button className="clean-link" onClick={reset}>{t('Reset to default')}</button></div>
    {[...new Set(metrics.map(m=>m.category))].map(category=>{
     const items=metrics.filter(m=>m.category===category);
     return <fieldset key={category}><legend><Tick label={t(category)} on={items.every(m=>keys.includes(m.key))} change={v=>{choose(flip(keys,items.map(m=>m.key),v));selectTemplate('')}}/></legend>
     <div className="sr-fields">{items.map(m=><Tick key={m.key} label={t(m.name)} on={keys.includes(m.key)} change={v=>{choose(flip(keys,[m.key],v));selectTemplate('')}}/>)}</div></fieldset>
    })}
    <fieldset><legend>{t('Display')}</legend><div className="row"><button className="secondary" onClick={()=>display(standard)}>{t('Compact')}</button><button className="secondary" onClick={()=>display([...standard,'Daily breakdown','Charts'])}>{t('Detailed')}</button></div>
    <div className="sr-fields">{formatOptions.map(label=><Tick key={label} label={t(label)} on={options.includes(label)} change={v=>{const next=flip(options,[label],v);if(next.some(k=>k!=='Compare periods'))display(next)}}/>)}</div></fieldset>
    <form className="row" onSubmit={save}><input aria-label={t('Template name')} placeholder={t('Template name')} required maxLength={48} value={name} onChange={e=>setName(e.target.value)}/><button className="secondary" disabled={!chosen.length||!name.trim()}><BookmarkPlus size={16}/>{t('Save template')}</button></form>
    {templates.some(s=>s.id===selectedTemplate)&&<button className="clean-link" onClick={()=>{update({['report-template:'+selectedTemplate]:null});selectTemplate('')}}>{t('Delete template')}</button>}
    <button className="primary" onClick={e=>{e.currentTarget.closest('details').open=false;e.currentTarget.closest('dialog').querySelector('.sr-preview')?.focus()}}>{t('Preview report')}</button>
   </details>
   {!chosen.length?<p>{t('Select available activities to preview your report.')}</p>:<>
    <Preview key={request} {...props} current={active.current} previous={compare?active.previous:null} chosen={chosen}/>
    <button className="primary sr-print" onClick={exportNow}><Printer size={16}/>{t('Print / PDF')}</button>
   </>}
  </>}
  {message&&<p role="status">{t(message)}</p>}
 </div>
 {printing&&createPortal(<div className="smart-print"><Preview {...printing} paper/></div>,document.body)}
 </Modal>
}

const dash='—';
function Preview({chosen,current,previous,r,lang,options,period,heading,group,paper=false}){
 const t=useText();
 const [page,setPage]=useState(0);
 const num=n=>n.toLocaleString(lang,{maximumFractionDigits:2});
 function fmt(value,kind){
  if(value==null)return dash;
  if(typeof value==='string')return value;
  if(kind==='clock')return formatTime([Math.floor(value/60),value%60].map(n=>String(n).padStart(2,'0')).join(':'),lang);
  if(kind!=='minutes'&&kind!=='goal')return num(value);
  const h=Math.floor(value/60),m=value%60;
  return [h?num(h)+' '+t('hr'):'',m||!h?num(m)+' '+t('min'):''].filter(Boolean).join(' ');
 }
 const show=label=>options.includes(label);
 const rangeLabel=range=>dateLabel(range.from,lang)+' – '+dateLabel(range.to,lang);
 const comparable=previous?available(previous):[];
 const lines=chosen.map(metric=>({...metric,...measure(metric,current),prior:previous&&comparable.some(m=>m.key===metric.key)&&metric.extra==null?measure(metric,previous):null}));
 const coverage=m=>num(m.recorded)+' / '+num(m.applicable);
 const delta=m=>{
  if(m.average==null||m.prior.average==null)return dash;
  if(m.kind==='check')return num((m.average-m.prior.average)*100)+' pp';
  const diff=m.kind==='clock'?((m.average-m.prior.average+2160)%1440)-720:m.average-m.prior.average;
  return (diff>0?'+':diff<0?'−':'')+fmt(Math.abs(diff),m.kind==='clock'?'minutes':m.kind);
 };
 const daily=lines.filter(m=>m.daily);
 const end=Math.min(page+14,r.days);
 return <article tabIndex={-1} className="sr-preview">
  <header><div className="eyebrow"><Lotus size={19}/> SADHANA · {t(period)}</div><h2>{t('Practice report')}</h2>
   <strong>{heading}</strong><p>{rangeLabel(r)}</p>
   {previous&&<small>{t('Previous period')} · {rangeLabel(moveRange(r,-1))}</small>}
  </header>
  <div className="sr-lines">{lines.map(m=>{
   const check=m.kind==='check';
   const cells=m.extra!=null?[[m.key==='shared:average'?'Daily average':m.key==='shared:goal'?'Goal completion':'Total',fmt(m.extra,m.kind)]]:[
    ...(show('Total')&&!['clock','goal'].includes(m.kind)&&!m.dailyOnly?[[check?'Attended':'Total',fmt(m.total,m.kind)]]:[]),
    ...(show('Daily average')&&!check&&!m.dailyOnly?[[group>1?'Per recorded person-day':'Daily average',fmt(m.average,m.kind)]]:[]),
    ...(show('Attendance rate')&&check?[['Attendance rate',m.recorded?num(100*m.average)+'%':dash]]:[]),
    ...(show('Goal completion')&&m.goals?[['Goal completion',num(m.met)+' / '+num(m.goals)+' · '+num(100*m.met/m.goals)+'%']]:[]),
    ...(show('Recorded days')?[[group>1?'Recorded person-days':'Recorded days',coverage(m)]]:[]),
    ...(show('Missing records')?[['Missing records',num(m.missing)]]:[]),
    ...(group>1?[['Participants',num(m.participants)+' / '+num(group)],...(!['clock','goal'].includes(m.kind)?[['Per participating devotee',fmt(m.perPerson,m.kind)]]:[])]:[]),
   ];
   const max=m.daily?Math.max(1,...m.daily.map(d=>d.value??0)):0;
   return <section key={m.key}>
    <h3>{t(m.name)}</h3>
    <dl>{cells.map(([label,v])=><div key={label}><dt>{t(label)}</dt><dd>{v}</dd></div>)}</dl>
    {m.key==='screen'&&!m.dailyOnly&&<small>{t('Average uses complete days')} · {num(m.averageDays)} / {num(m.recorded)}</small>}
    {m.prior&&!m.dailyOnly&&<div className="sr-compare"><small>{t('Previous average')} · {check&&m.prior.average!=null?num(m.prior.average*100)+'%':fmt(m.prior.average,m.kind)} ({coverage(m.prior)})</small>
     <strong>{t('Change')} · {delta(m)}</strong><small>{t('Recorded days')} · {coverage(m)}</small></div>}
    {m.dailyOnly&&!show('Daily breakdown')&&<dl className="sr-shared-days">
     {m.daily.map((day,i)=>day.value!=null&&<div key={day.date}>
      <dt>{dateLabel(day.date,lang,{day:'numeric',month:'short'})}{current[0].rows[i].screenPartial&&' · '+t('Partial')}</dt>
      <dd>{fmt(day.value,m.kind)}</dd>
     </div>)}
    </dl>}
    {show('Charts')&&m.daily&&m.recorded>0&&m.kind!=='clock'&&<div className="sr-chart" role="img" aria-label={t(m.name)+' · '+rangeLabel(r)}>
      {m.daily.map(d=><i key={d.date} title={d.date+' · '+fmt(d.value,m.kind)} data-empty={d.value==null} style={{height:Math.max(3,100*(d.value||0)/max)+'%'}}/>)}
    </div>}
   </section>
  })}</div>
  {show('Daily breakdown')&&daily.length>0&&<div className="sr-breakdown"><h3>{t('Daily breakdown')}</h3>
   {!paper&&r.days>14&&<div className="row"><button className="secondary" disabled={!page} onClick={()=>setPage(page-14)}>{t('Previous')}</button><small>{num(page+1)}–{num(end)} / {num(r.days)}</small><button className="secondary" disabled={end===r.days} onClick={()=>setPage(page+14)}>{t('Next')}</button></div>}
   {Array.from({length:Math.ceil(daily.length/3)},(_,i)=>daily.slice(i*3,i*3+3)).map((cols,i)=><table key={i}><thead><tr><th>{t('Date')}</th>{cols.map(m=><th key={m.key}>{t(m.name)}</th>)}</tr></thead>
   <tbody>{cols[0].daily.slice(paper?0:page,paper?r.days:end).map((d,j)=><tr key={d.date}>
    <th>{dateLabel(d.date,lang,{day:'numeric',month:'short',year:'2-digit'})}</th>
    {cols.map(m=>{
     const day=m.daily[paper?j:j+page],raw=day.raw[0];
     const label=group===1&&typeof raw==='string'&&(m.kind==='check'||['Missed','Skipped today','Not applicable','Not scheduled'].includes(raw))?t(raw):fmt(day.value,m.kind);
     return <td key={m.key}>{label}</td>
    })}
   </tr>)}</tbody></table>)}
  </div>}
  <footer><small>{t('Averages use recorded days, including zero. A dash means unavailable.')}</small>
   <small>{buildLabel} · {t('Generated')} {new Date().toLocaleDateString(lang)}</small></footer>
 </article>
}

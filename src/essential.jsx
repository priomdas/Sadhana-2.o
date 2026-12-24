'use client';
import {DailyVerse} from './daily-verse';
import {StudyCard} from './academic';
import { useState } from 'react';
import { ArrowUpRight, Flame, Leaf, Flower2, Cloud, BookOpen, Check, ChevronRight, CircleHelp, HandHeart, Headphones, Minus, Moon, Plus, Sunrise, Timer } from 'lucide-react';
import { dateLabel, doc, formatTime, list, num, shift, practiceOn } from './model.mjs';
import { dailyGoals, attendanceSummary, aratiLabels, chantingBand, chantingBands, essentialActivities, essentialReport, hearingChange, isAttended } from './essential-model.mjs';
import { restFor } from './rest.mjs';
import { AttendanceLog, DurationLog, JapaLog, TimeLog, recordLine } from './essential-log';
import { DateNav, Field, Lotus, Modal, Ring, SectionNote, useText } from './ui';

export function durationText(minutes,lang,t) {
 if(minutes===null)return '—';
 const format=new Intl.NumberFormat(lang);
 const rounded=Math.round(minutes);
 const hours=Math.floor(rounded/60);
 const mins=rounded%60;
 return [hours?format.format(hours)+' '+t('hr'):'',mins||!hours?format.format(mins)+' '+t('min'):''].filter(Boolean).join(' ');
}

export function WeeklySummary({docs,prefs,today,go}) {
 const t=useText();
 const week=essentialReport(docs,prefs,shift(today,-6),today,today);
 const n=new Intl.NumberFormat(prefs.language).format;
 const arati=week.arati.arati;
 const figures=[
  ['Japa',week.japaDays?n(week.rounds)+' '+t(week.rounds===1?'round':'rounds'):'—'],['Before 7 AM',week.japaDays?n(week.timings['Before 7 AM'])+' '+t(week.timings['Before 7 AM']===1?'round':'rounds'):'—'],
  ['Mangal Arati',attendanceSummary(arati,n,t)],
  ['Grantha Adhyayan',durationText(week.durations.reading.days?week.durations.reading.total:null,prefs.language,t)],
  ['Lecture hearing',durationText(week.durations.hearing.days?week.durations.hearing.total:null,prefs.language,t)],
  ['Seva',durationText(week.durations.seva.days?week.durations.seva.total:null,prefs.language,t)],
  ['Average rest interval',durationText(week.rest.estimate,prefs.language,t)],
 ];
 return <section className="v3-panel v3-week">
  <div className="v3-section-head"><div><h2>{t('This week’s Sadhana')}</h2><p>{t('{count} days with records',{count:n(week.entered)})}</p></div>
   {go&&<button type="button" className="clean-link" onClick={()=>go('analysis')}>{t('Analysis')}<ArrowUpRight size={16} aria-hidden="true"/></button>}
  </div>
  <dl>{figures.map(([label,value])=><div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
 </section>;
}

function WorshipRow({name,activity,value,details,mark}) {
 const t=useText();
 const Icon={arati:Flame,tulasi:Leaf,guru:Flower2,sandhya:Moon}[activity]||Lotus;
 return <li className="v3-worship-row" data-status={value||"empty"}>
  <Icon size={19} aria-hidden="true"/>
  <div><strong>{t(name)}</strong><small>{t(value||'Not recorded')}</small></div>
  <div className="v3-worship-actions">
   <button type="button" className="secondary" aria-label={t('Mark {activity} attended',{activity:t(name)})} aria-pressed={isAttended(value)} onClick={()=>mark(activity,'Attended')}><Check size={15} aria-hidden="true"/>{t('Attended')}</button>
   <button type="button" className="secondary" aria-label={t('Mark {activity} missed',{activity:t(name)})} aria-pressed={value==='Missed'} onClick={()=>mark(activity,'Missed')}>{t('Missed')}</button>
   <button type="button" className="icon-btn" title={t('Details')} aria-label={t('{activity} details',{activity:t(name)})} onClick={details}><ChevronRight size={17} aria-hidden="true"/></button>
  </div>
 </li>;
}

export default function EssentialDay(props) {
 const {docs,prefs,today,date,setDate,go,update,saveDay,notify,addRound,status,pending,sync,experience}=props;
 const t=useText();
 const compact=Boolean(props.welcome);
 const [sheet,setSheet]=useState(null);
 const close=()=>setSheet(null);
 const current=practiceOn(docs,date,prefs,today);
 const day=current.day;
 const rest=restFor(docs,date,prefs.zone);
 const tonightDate=shift(date,1);
 const tonight=restFor(docs,tonightDate,prefs.zone);
 const n=new Intl.NumberFormat(prefs.language).format;
 const visible=key=>!prefs.hidden.includes(key);
 const {goals,done}=dailyGoals(current,prefs);
 const addOne=()=>addRound(1,date,0,undefined,date===today?undefined:{time:''});
 const bands=Object.fromEntries(chantingBands.map(label=>[label,0]));
 for(const round of current.rounds)bands[chantingBand(round)]+=num(round.count);
 const beads=current.target?<div className="round-beads" role="progressbar" aria-label={t('Japa rounds')} aria-valuemin={0} aria-valuemax={current.target} aria-valuenow={Math.min(current.count,current.target)}
     style={{'--columns':Math.min(current.target,current.target>32?12:8)}}>
     {Array.from({length:Math.min(108,current.target)},(_,index)=><i key={index} className={index<current.count?'filled':''}/>)}
    </div>:null;
 const remaining=goals.length-done;
 const progressLabel=t('{done} of {total} goals completed',{done:n(done),total:n(goals.length)});
 const displayTime=(value)=>formatTime(value,prefs.language)||t('Not recorded');
 const services=list(docs,'seva').filter(item=>item.date===date&&!item.scheduled);
 const durationItems=[
  ['hearing','Lecture hearing',Headphones,num(day.hearing),day.hearingSessions||[]],
  ['reading','Grantha Adhyayan',BookOpen,current.reading,current.sessions.filter(item=>item.kind==='reading')],
  ['seva','Seva',HandHeart,current.seva,services],
 ];
 const extraKeys=new Set([...(prefs.simpleActivities||[]),...prefs.custom.map(([key])=>key)]);
 const orderOf=key=>prefs.order.indexOf(key)<0?1000:prefs.order.indexOf(key);
 const extra=essentialActivities.filter(([key])=>!Object.hasOwn(aratiLabels,key)).concat(prefs.custom)
  .filter(([key])=>extraKeys.has(key)&&visible(key))
  .sort(([a],[b])=>orderOf(a)-orderOf(b));
 const mark=(key,value)=>{
  const actual=value==='Attended'&&(key.startsWith('custom-')||['offering','prasadam'].includes(key))?'Complete':value;
  if(value==='Attended'&&isAttended(day[key]))return;
  saveDay(date,{[key]:actual});
  notify('Activity updated.',()=>saveDay(date,{[key]:day[key]??''}));
 };
 const worship=key=><WorshipRow key={key} activity={key} name={aratiLabels[key]} value={day[key]} mark={mark}
  details={()=>setSheet({kind:'attendance',key,title:aratiLabels[key],value:day[key],note:day[key+'Note']})}/>;
 const removeRound=()=>{
  const last=current.rounds.at(-1);
  if(!last)return;
  const key='round:'+last.id;
  update({[key]:last.count>1?{...last,count:last.count-1}:null});
  notify('One round removed.',()=>update({[key]:last}));
 };
 function removeSession(kind,entry) {
  if(kind==='hearing'){
   saveDay(date,hearingChange(day,day.hearingSessions.filter(item=>item.id!==entry.id)));
   notify('Session removed.',()=>saveDay(date,hearingChange(day,day.hearingSessions)));
   return;
  }
  const key=(kind==='reading'?'session:':'seva:')+entry.id;
  update({[key]:null});
  notify('Session removed.',()=>update({[key]:entry}));
 }
 const durationRow=([kind,label,Icon,minutes,sessions])=>visible(kind)&&<div className="v3-duration-row" key={kind}>
  <div className="v3-log-row"><span className="v3-symbol"><Icon size={18} aria-hidden="true"/></span><div><strong>{t(label)}</strong><small>{minutes?durationText(minutes,prefs.language,t):t(day[kind+'Status']||'Not recorded')}</small></div><button type="button" className="secondary" aria-label={t('Log {activity}',{activity:t(label)})} onClick={()=>setSheet({kind:'duration',activity:kind,label,minutes})}>{t('Log')}</button></div>
  {!compact&&(sessions.length>0||!minutes)&&<details className="v3-subdetails"><summary>{t(sessions.length?'Session history':'Other options')}</summary>
   {sessions.length?<ul className="record-list">{sessions.map(entry=><li key={entry.id}><div><strong>{durationText(entry.minutes,prefs.language,t)}</strong><small>{recordLine(entry,prefs.language)}</small></div><div className="row">
    <button className="secondary" onClick={()=>setSheet({kind:'duration',activity:kind,label,entry})}>{t('Edit')}</button>
    <button className="secondary" onClick={()=>removeSession(kind,entry)}>{t('Remove')}</button>
   </div></li>)}</ul>:<button type="button" className="secondary" onClick={()=>saveDay(date,{[kind+'Status']:day[kind+'Status']?'':'Skipped today'})}>{t(day[kind+'Status']?'Clear status':'Mark as skipped')}</button>}
  </details>}
 </div>;
 return <div className="v3-essential">
  {props.welcome||<header className="v3-dayhead"><div><p>{prefs.name?t('Hare Krishna, {name}',{name:prefs.spiritual||prefs.name}):t('Hare Krishna')}</p><h1>{t(date===today&&props.route==='home'?'Today’s Sadhana':'Daily Sadhana')}</h1></div>
   <DateNav date={date} set={setDate} lang={prefs.language}/>
  </header>}
  <section className="v3-progress" aria-label={t('Daily progress')}>
   <Ring value={goals.length?100*done/goals.length:0} size={68} color="#f1c582" label={progressLabel}><Lotus size={30}/></Ring>
   <div className="goal-count">
    <h2>{t('Daily progress')}</h2>
    <strong key={done+":"+goals.length}>{goals.length?n(Math.round(100*done/goals.length))+'%':'—'}</strong>
    <p>{goals.length&&!remaining?t('All goals complete'):goals.length?t('{done} done · {left} left',{done:n(done),left:n(remaining)}):t('No goals selected')}</p>
   </div>
   <div className="v3-progress-rounds" aria-live="polite">
    <small>{t('Japa rounds')}</small>
    <strong key={current.count}>{n(current.count)} / {current.target?n(current.target):'—'}</strong>
    <button type="button" onClick={addOne}><Plus size={17} aria-hidden="true"/>{t('Add a round')}</button>
   </div>
   {compact&&visible('japa')&&<div className="home-rounds">{beads}<span>{!current.target?t('No saved goal'):t('{count} rounds remaining',{count:n(Math.max(0,current.target-current.count))})}</span></div>}
  </section>
  {compact&&<SectionNote guide="homeGoals"/>}
  <div className="v3-daygrid">
   <section className="v3-panel v3-rest">
    <h2>{t('Nidra & Jagaran')}</h2>
    <div className="v3-rest-track"><button className="v3-rest-time" onClick={()=>setSheet({kind:'bed'})}><Moon size={16} aria-hidden="true"/><span>{t('Previous bedtime')}<strong>{displayTime(rest.bedTime)}</strong>{rest.bedTime&&<small>{dateLabel(rest.bedDate,prefs.language,{month:'short',day:'numeric'})}</small>}</span><ChevronRight size={16} aria-hidden="true"/></button>
     <button className="v3-rest-time" onClick={()=>setSheet({kind:'wake'})}><Sunrise size={16} aria-hidden="true"/><span>{t('Wake-up time')}<strong>{displayTime(rest.wakeTime)}</strong></span><ChevronRight size={16} aria-hidden="true"/></button></div>
    <div key={rest.bedTime+":"+rest.wakeTime} className="rest-line" data-complete={rest.duration!==null} aria-hidden="true"><i/><i/></div>
    <p className="v3-rest-estimate"><span>{t('Estimated rest interval')}</span><strong key={rest.duration}>{durationText(rest.duration,prefs.language,t)}</strong></p>
    {rest.invalidOrder&&<p className="muted">{t('Bedtime is after the wake-up time. Check the dates and times.')}</p>}
    <button className="clean-link" onClick={()=>setSheet({kind:'actual'})}>{rest.actual===null?t('Add actual sleep (optional)'):t('Actual sleep')+' · '+durationText(rest.actual,prefs.language,t)}</button>
   </section>
   {compact?<section className="v3-panel home-log">
    <h2>{t('Daily practice')}</h2>
    {visible('arati')&&<div className="v3-log-row"><span className="v3-symbol"><Flame size={18}/></span><div><strong>{t('Mangal Arati')}</strong><small>{t(day.arati||'Not recorded')}</small></div><button className="secondary" aria-label={t('Mark Arati')} onClick={()=>props.quick('arati')}>{t('Mark')}</button></div>}
    {durationItems.map(([key,label,Icon,minutes,sessions])=>key==='hearing'?durationRow([key,label,Icon,minutes,sessions]):visible(key)&&<div key={key} className="v3-log-row"><span className="v3-symbol"><Icon size={18}/></span><div><strong>{t(label)}</strong><small>{minutes?durationText(minutes,prefs.language,t):t(day[key+'Status']||'Not recorded')}</small></div><button className="secondary" aria-label={t(key==='reading'?'Log reading':'Add seva')} onClick={()=>props.quick(key)}>{t(key==='reading'?'Log':'Add')}</button></div>)}
    <button className="clean-link" onClick={()=>go('daily',{date})}>{t('View full Sadhana')}<ArrowUpRight size={16}/></button>
   </section>:<>
   <section className="v3-panel v3-morning"><div className="v3-section-head"><h2>{t('Morning Sadhana')}</h2><Sunrise size={20} aria-hidden="true"/></div>
    <ul className="v3-worship">{['arati','tulasi','guru'].filter(visible).sort((a,b)=>orderOf(a)-orderOf(b)).map(worship)}</ul>
    <button className="clean-link" onClick={()=>go('me',{section:'activities'})}>{t('Organize activities')}<ChevronRight size={15} aria-hidden="true"/></button>
   </section>
   <section className="v3-panel v3-japa"><div className="v3-section-head"><h2>{t('Japa')}</h2><Lotus size={25}/></div>
    <div className="v3-japa-count"><strong key={current.count}>{n(current.count)} <small>/ {current.target?n(current.target):'—'}</small></strong><p>{!current.target?t('No saved goal'):t('{count} rounds remaining',{count:n(Math.max(0,current.target-current.count))})}</p></div>
    {beads}
    <dl className="round-times">{chantingBands.filter(label=>bands[label]>0).map(label=><div key={label}><dt>{t(label)}</dt><dd>{n(bands[label])}</dd></div>)}</dl>
    <div className="v3-japa-actions"><button className="secondary" aria-label={t('Remove one round')} onClick={removeRound} disabled={!current.rounds.length}><Minus size={18} aria-hidden="true"/></button>
     <button className="primary" onClick={addOne}><Plus size={18} aria-hidden="true"/>{t('Add one more round')}</button>
     <button className="secondary" onClick={()=>setSheet({kind:'japa'})}>{t('Add rounds & time')}</button></div>
    <button type="button" className="clean-link counter-link" onClick={()=>go('japa',{date})}>{t('Open Japa Counter')}<ArrowUpRight size={16} aria-hidden="true"/></button>
    <details className="v3-subdetails"><summary>{t('Chanting history and tools')}</summary>
     {current.rounds.length>0&&<ul className="record-list">{[...current.rounds].reverse().map(round=><li key={round.id}><div><strong>{n(round.count)} {t(round.count===1?'round':'rounds')}</strong><small>{round.time?formatTime(round.time,prefs.language):t(chantingBand(round))}</small></div><button className="secondary" onClick={()=>setSheet({kind:'japa',entry:round})}>{t('Edit')}</button></li>)}</ul>}
     <div className="row"><button className="secondary" onClick={()=>{go('focus');props.open({focus:'japa'});}}><Timer size={16} aria-hidden="true"/>{t('Start Japa Timer')}</button></div>
    </details>
   </section>
   <section className="v3-panel v3-nourish"><div className="v3-section-head"><h2>{t('Hearing and reading')}</h2><BookOpen size={19} aria-hidden="true"/></div>
    {durationItems.slice(0,2).map(durationRow)}
   </section>
   <section className="v3-panel v3-service"><div className="v3-section-head"><h2>{t('Seva and evening')}</h2><HandHeart size={20} aria-hidden="true"/></div>
    {durationRow(durationItems[2])}<ul className="v3-worship">{visible('sandhya')&&worship('sandhya')}
    {extra.filter(([, ,type])=>type==='check'||type==='attendance').map(([key,name])=><WorshipRow key={key} activity={key} name={name} value={day[key]} mark={mark} details={()=>setSheet({kind:'attendance',key,title:name,value:day[key],note:day[key+'Note']})}/>)}</ul>
    {extra.filter(([, ,type])=>type==='minutes').map(([key,label])=>durationRow([key,label,CircleHelp,num(day[key]),[]]))}
    {extra.filter(([, ,type])=>!['check','attendance','minutes'].includes(type)).map(([key,label,type])=><div className="v3-log-row" key={key}><span className="v3-symbol"><CircleHelp size={18} aria-hidden="true"/></span><div><strong>{t(label)}</strong><small>{String(day[key]??t('Not recorded'))}</small></div><button type="button" className="secondary" onClick={()=>setSheet({kind:'custom',key,label,type})}>{t('Edit')}</button></div>)}
   </section>
   <section className="v3-panel v3-evening"><div className="v3-section-head"><h2>{t('End of day')}</h2><Moon size={19} aria-hidden="true"/></div>
    <div className="v3-log-row"><span className="v3-symbol"><Moon size={17} aria-hidden="true"/></span><div><strong>{t('Tonight’s bedtime')}</strong><small>{displayTime(tonight.bedTime)}</small></div><button type="button" className="secondary" onClick={()=>setSheet({kind:'tonight'})}>{t('Edit bedtime')}</button></div>
    <div className="v3-log-row"><span className="v3-symbol"><BookOpen size={17} aria-hidden="true"/></span><div><strong>{t('Daily reflection')}</strong><small>{day.reflection?t('Recorded'):t('Optional')}</small></div><button type="button" className="secondary" onClick={()=>setSheet({kind:'reflection'})}>{t('Edit reflection')}</button></div>
   </section>
   </>}
  </div>
  <StudyCard {...props}/>
  <div className="v3-save"><p role="status">{!pending&&status==='Synced'?<Check size={16} aria-hidden="true"/>:<Cloud size={16} aria-hidden="true"/>}{t(props.saveStatus)}</p>
   {/retry|conflict|unavailable/i.test(status)&&<button className="secondary" onClick={()=>status.includes('conflict')?go('notifications',{section:'Sync conflicts'}):sync()}>{t(status.includes('conflict')?'Review sync conflicts':'Retry sync')}</button>}
  </div>
  {!props.welcome&&<WeeklySummary docs={docs} prefs={prefs} today={today} go={go}/>}
  {!compact&&experience.mode==='simple'&&prefs.widgets.includes('verse')&&<DailyVerse today={today} language={prefs.language}/>}
  {!compact&&experience.mode==='advanced'&&<button className="clean-link v3-detailed-link" onClick={()=>go('daily',{date})}>{t('Detailed Daily Sadhana')}<ArrowUpRight size={15} aria-hidden="true"/></button>}
  {sheet&&['bed','wake','actual','tonight'].includes(sheet.kind)&&<TimeLog {...props} key={sheet.kind+date} date={sheet.kind==='tonight'?tonightDate:date} kind={sheet.kind} close={close}/>}
  {sheet?.kind==='attendance'&&<AttendanceLog {...props} entry={sheet} close={close}/>}
  {sheet?.kind==='japa'&&<JapaLog {...props} entry={sheet.entry} close={close}/>}
  {sheet?.kind==='duration'&&<DurationLog {...props} label={sheet.label} total={sheet.minutes} kind={sheet.activity} entry={sheet.entry} close={close}/>}
  {sheet?.kind==='reflection'&&<Modal title="Daily reflection" close={close} className="mobile-sheet" focusHeading>
   <form className="form" onSubmit={event=>{event.preventDefault();saveDay(date,{reflection:String(new FormData(event.currentTarget).get('reflection')||'').trim()});close();notify('Activity updated.');}}>
    <Field label="Reflection" optional><textarea name="reflection" defaultValue={day.reflection||''} maxLength={2500} rows={4}/></Field><footer><button className="primary">{t('Save')}</button></footer>
   </form></Modal>}
  {sheet?.kind==='custom'&&<Modal title={sheet.label} close={close} className="mobile-sheet" focusHeading>
   <form className="form" onSubmit={event=>{event.preventDefault();saveDay(date,{[sheet.key]:new FormData(event.currentTarget).get('value')});close();notify('Activity updated.');}}>
    <Field label={sheet.label}><input name="value" type={sheet.type} defaultValue={day[sheet.key]??''} min={0} max={100000} maxLength={500}/></Field><footer><button className="primary">{t('Save')}</button></footer>
   </form></Modal>}
 </div>;
}

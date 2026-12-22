'use client';
import {useEffect,useState,useRef} from 'react';
import {GraduationCap,Play,Pause,Square,Plus,ArrowRight} from 'lucide-react';
import {Field,Modal,PageTop,Tabs,useText} from './ui';
import {list,summary,shift,dateLabel,id,interval,indexPractice,totalDates} from './model.mjs';
import {tracking,studyStats,finishSession} from './academic-model.mjs';

function clockText(minutes,lang,t){
 if(minutes==null)return '—';
 const n=v=>v.toLocaleString(lang,{maximumFractionDigits:1});
 const h=Math.floor(minutes/60),m=minutes%60;
 return [h?n(h)+' '+t('hr'):'',m||!h?n(m)+' '+t('min'):''].filter(Boolean).join(' ');
}

export function AcademicSummary({rows,goal,lang,compact=false}){
 const t=useText();
 const stats=studyStats(rows,goal);
 const time=v=>clockText(v,lang,t);
 const n=v=>v.toLocaleString(lang);
 return <section className="academic-summary dw-report">
  {!compact&&<h3>{t('Academic study')}</h3>}
  <dl>{[['Study time',time(stats.days||compact?stats.total:null)],['Recorded days',n(stats.days)+' / '+n(rows.length)],
   ['Average per study day',time(stats.average)],...(goal?[['Daily study goal',time(goal)],['Goal reached',stats.days?n(stats.met)+' / '+n(stats.days):'—']]:[])
  ].map(([label,value])=><div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
  <small>{t('Only recorded study days count toward the average and current goal.')}</small>
 </section>;
}

function StudyClock({timer,update,notify,today,go,prefs}){
 const t=useText();
 const [now,set]=useState(Date.now);
 useEffect(()=>{
  if(!timer?.started)return;
  set(Date.now());
  const tick=setInterval(()=>set(Date.now()),500);
  return ()=>clearInterval(tick);
 },[timer?.started]);
 if(!timer)return <button className="primary" onClick={()=>update({'timer:active':{id:id(),kind:'study',date:today,started:Date.now(),elapsed:0,length:0,rounds:0,trackingOnly:true}})}><Play size={15}/>{t('Start study timer')}</button>;
 if(timer.kind!=='study'||timer.length)return <button className="primary" onClick={()=>go('focus')}>{t('Open active timer')}</button>;
 const seconds=Math.floor(interval(timer,now)/1000);
 const display=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
 return <div className="row">
  <strong role="timer">{display}</strong>
  <button className="secondary" onClick={()=>{set(Date.now());update({'timer:active':timer.started?{...timer,elapsed:interval(timer),started:0}:{...timer,started:Date.now()}})}}>{timer.started?<Pause size={15}/>:<Play size={15}/>}{t(timer.started?'Pause':'Resume')}</button>
  <button className="primary" onClick={()=>{
   const entry=finishSession(timer);
   update({'timer:active':null,...(entry.minutes>0?{['session:'+timer.id]:entry}:{})});
   notify(t(entry.minutes>0?'Study saved':'Timer stopped'));
  }}><Square size={15}/>{t('Stop and save')}</button>
 </div>;
}

export function StudyCard(props){
 return tracking(props.prefs)?<Tracker {...props}/>:null;
}

function Tracker(props){
 const {prefs,docs,today,date=today,update,notify,go,savePrefs,full=false}=props;
 const t=useText(),lang=prefs.language;
 const [edit,setEdit]=useState(null);
 const [span,setSpan]=useState(7);
 const [end,setEnd]=useState(props.startDate||today);
 const {study:minutes,sessions}=summary(docs,date,prefs);
 const time=v=>clockText(v,lang,t);
 const goal=prefs.academicGoal;
 const timer=docs['timer:active'];
 const from=shift(end,1-span);
 const index=full?indexPractice(docs):null;
 const records=full?list(docs,'session').filter(s=>s.kind==='study'&&s.date>=from&&s.date<=end).sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at):[];
 const saving=useRef(false);
 const [duration,setDuration]=useState(['','']);
 const amount=Number(duration[0])*60+Number(duration[1]);
 const valid=Number.isInteger(Number(duration[0]))&&Number(duration[0])>=0&&Number(duration[1])>=0&&Number(duration[1])<60&&amount>0&&amount<=1440;
 const rows=full?totalDates(from,end).map(d=>summary(docs,d,prefs,index)):[];

 function begin(record){
  const m=Number(record.minutes||0);
  setDuration(m?[String(Math.floor(m/60)),String(Math.round(m%60*10)/10)]:['','']);
  saving.current=false;setEdit(record);
 }
 const close=()=>{saving.current=false;setEdit(null)};
 function submit(event){
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  if(saving.current||(!edit.goal&&!valid))return;
   saving.current=true;
   const amount=Number(data.get('hours'))*60+Number(data.get('minutes'));
  if(edit.goal)savePrefs({academicGoal:amount||null});
  else {
   const key='session:'+(edit.id||id());
   const old=docs[key];
   update({[key]:{...(old||{at:Date.now(),trackingOnly:true}),kind:'study',date:data.get('date'),minutes:amount,
    ...(old?.duration!=null&&Number(old.minutes)!==amount?{duration:Math.round(amount*60000)}:{})}});
  }
  notify(t('Saved'));setEdit(null);
 }
 return <>
  <section className="v3-panel academic-card">
   {!full&&<div className="v3-section-head"><h2>{t('Academic study')}</h2><GraduationCap size={22}/></div>}
   <div className="row between"><strong>{date===today?t('Today'):dateLabel(date,lang)} · {sessions.some(s=>s.kind==='study')?time(minutes):t('No record')}</strong>
    <button className="clean-link" onClick={()=>begin({goal:true})}>{goal?t('Daily study goal')+' · '+time(goal):t('Set daily goal')}</button>
   </div>
   {goal>0&&<><progress aria-label={t('Study time')} max={goal} value={Math.min(minutes,goal)}/><small>{minutes>=goal?t('Goal reached'):t('Remaining')+' · '+time(goal-minutes)}</small></>}
   <div className="row"><button className="secondary" onClick={()=>begin({date:full?end:date})}><Plus size={16}/>{t('Add study time')}</button>
    {date===today&&<StudyClock {...{timer,update,notify,today,go,prefs}}/>}</div>
   {!full&&<button className="clean-link" onClick={()=>go('academic',{date})}>{t('Study history')} <ArrowRight size={15}/></button>}
  </section>
  {full&&<section className="v3-panel form">
   <h2>{t('Study history')}</h2>
   <Tabs label="Period" value={span} set={setSpan} options={[[7,'Last 7 days'],[30,'Last 30 days']]}/>
   <Field label="Period ending"><input type="date" max={today} value={end} onChange={e=>{if(e.target.value&&e.target.value<=today)setEnd(e.target.value)}}/></Field>
   {records.length?<><div className="study-bars" aria-label={t('Study history')} role="list">
    {rows.map((r,i)=>{
     const d=shift(from,i),logged=records.some(s=>s.date===d);
     const label=dateLabel(d,lang)+' · '+(logged?time(r.study):t('No record'));
     return <div key={d} role="listitem" aria-label={label} title={label}><span style={{height:(100*r.study/Math.max(...rows.map(row=>row.study),1))+'%'}} data-logged={logged}/></div>
    })}
   </div><small className="row between"><span>{dateLabel(from,lang)}</span><span>{dateLabel(end,lang)}</span></small>
   <AcademicSummary compact rows={rows} goal={goal} lang={lang}/></>:<div className="study-empty"><GraduationCap aria-hidden="true"/><p>{t('No study entries for this period.')}</p></div>}
   <ul className="record-list">{records.map(s=><li key={s.id}>
    <div><strong>{time(Number(s.minutes))}</strong><small>{dateLabel(s.date,lang)} {s.title}</small></div>
    <button className="secondary" onClick={()=>begin(s)}>{t('Edit')}</button>
   </li>)}</ul>
  </section>}
  {edit&&<Modal title={edit.goal?'Daily study goal':edit.id?'Edit study time':'Add study time'} close={close} className="mobile-sheet duration-sheet" focusHeading>
   <form className="form" onSubmit={submit}>
    {!edit.goal&&<Field label="Date"><input type="date" name="date" required max={today} defaultValue={edit.date}/></Field>}
    {edit.goal?<Field label="Minutes" optional><input type="number" name="minutes" min={1} max={1440} inputMode="numeric" defaultValue={goal??''}/></Field>:<>
     <div className="duration-pair">{['Hours','Minutes'].map((label,i)=><Field key={label} label={label}>
      <input type="number" name={i?'minutes':'hours'} min="0" max={i?59.9:24} step={i?0.1:1} placeholder="0" inputMode={i?'decimal':'numeric'} value={duration[i]} onChange={e=>setDuration(duration.map((v,j)=>j===i?e.target.value:v))}/>
     </Field>)}</div>
     <small>{t('Quick duration replaces the time above.')}</small>
     <div className="duration-presets">{[15,30,60,120].map(m=><button key={m} type="button" className="secondary" aria-pressed={amount===m} onClick={()=>setDuration([String(Math.floor(m/60)),String(m%60)])}>{time(m)}</button>)}</div>
     <strong aria-live="polite">{valid?t('Total duration')+' · '+time(amount):t('Enter a duration up to 24 hours.')}</strong>
    </>}
    {edit.goal&&<small>{t('Leave blank to remove the goal.')}</small>}
    <footer><button className="primary" disabled={!edit.goal&&!valid}>{t(edit.goal?'Save':'Save study time')}</button></footer>
   </form>
  </Modal>}
 </>;
}

export default function Academic(props){
 const t=useText();
 return <div className="v3-essential page-stack study-page"><PageTop title="Academic Study Tracking"/>
  <StudyCard {...props} full startDate={props.date} date={props.today}/>
  {props.prefs.enabledModules.study&&<button className="secondary" onClick={()=>props.go('study')}>{t('Open Study Hub')}</button>}
 </div>;
}

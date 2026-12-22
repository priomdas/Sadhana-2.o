'use client';
import {useEffect,useState} from 'react';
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

export function AcademicSummary({rows,goal,lang}){
 const t=useText();
 const stats=studyStats(rows,goal);
 const time=v=>clockText(v,lang,t);
 const n=v=>v.toLocaleString(lang);
 return <section className="academic-summary dw-report">
  <h3>{t('Academic study')}</h3>
  <dl>{[['Study time',time(stats.days?stats.total:null)],['Recorded days',n(stats.days)+' / '+n(rows.length)],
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
 const minutes=summary(docs,date,prefs).study;
 const time=v=>clockText(v,lang,t);
 const goal=prefs.academicGoal;
 const timer=docs['timer:active'];
 const from=shift(end,1-span);
 const index=full?indexPractice(docs):null;
 const records=full?list(docs,'session').filter(s=>s.kind==='study'&&s.date>=from&&s.date<=end).sort((a,b)=>b.date.localeCompare(a.date)||b.at-a.at):[];
 const close=()=>setEdit(null);
 function submit(event){
  event.preventDefault();
  const data=new FormData(event.currentTarget);
  const amount=Number(data.get('minutes'));
  if(edit.goal)savePrefs({academicGoal:amount||null});
  else {
   const key='session:'+(edit.id||id());
   const old=docs[key];
   update({[key]:{...(old||{at:Date.now(),trackingOnly:true}),kind:'study',date:data.get('date'),minutes:amount,
    ...(old?.duration!=null&&Number(old.minutes)!==amount?{duration:Math.round(amount*60000)}:{})}});
  }
  notify(t('Saved'));close();
 }
 return <>
  <section className="v3-panel academic-card">
   <div className="v3-section-head"><h2>{t('Academic study')}</h2><GraduationCap size={22}/></div>
   <div className="row between"><strong>{date===today?t('Today'):dateLabel(date,lang)} · {time(minutes)}</strong>
    <button className="clean-link" onClick={()=>setEdit({goal:true})}>{t('Daily study goal')}{goal?' · '+time(goal):' +'}</button>
   </div>
   {goal>0&&<><progress aria-label={t('Study time')} max={goal} value={Math.min(minutes,goal)}/><small>{minutes>=goal?t('Goal reached'):t('Remaining')+' · '+time(goal-minutes)}</small></>}
   <div className="row"><button className="secondary" onClick={()=>setEdit({date})}><Plus size={16}/>{t('Add study time')}</button>
    {date===today&&<StudyClock {...{timer,update,notify,today,go,prefs}}/>}</div>
   {!full&&<button className="clean-link" onClick={()=>go('academic',{date})}>{t('Study history')} <ArrowRight size={15}/></button>}
  </section>
  {full&&<section className="v3-panel form">
   <h2>{t('Study history')}</h2>
   <Tabs label="Period" value={span} set={setSpan} options={[[7,'Last 7 days'],[30,'Last 30 days']]}/>
   <Field label="Period ending"><input type="date" max={today} value={end} onChange={e=>{if(e.target.value&&e.target.value<=today)setEnd(e.target.value)}}/></Field>
   <AcademicSummary rows={totalDates(from,end).map(d=>summary(docs,d,prefs,index))} goal={goal} lang={lang}/>
   {!records.length&&<p>{t('No record')}</p>}
   <ul className="record-list">{records.map(s=><li key={s.id}>
    <div><strong>{time(Number(s.minutes))}</strong><small>{dateLabel(s.date,lang)} {s.title}</small></div>
    <button className="secondary" onClick={()=>setEdit(s)}>{t('Edit')}</button>
   </li>)}</ul>
  </section>}
  {edit&&<Modal title={edit.goal?'Daily study goal':edit.id?'Edit study time':'Add study time'} close={close} className="mobile-sheet">
   <form className="form" onSubmit={submit}>
    {!edit.goal&&<Field label="Date"><input type="date" name="date" required max={today} defaultValue={edit.date}/></Field>}
    <Field label="Minutes" optional={!!edit.goal}><input type="number" name="minutes" min={edit.goal?1:0.1} max={1440} step={edit.goal?1:0.1} inputMode="decimal" required={!edit.goal} defaultValue={edit.goal?goal??'':edit.minutes??''}/></Field>
    {edit.goal&&<small>{t('Leave blank to remove the goal.')}</small>}
    <footer><button className="primary">{t('Save')}</button></footer>
   </form>
  </Modal>}
 </>;
}

export default function Academic(props){
 const t=useText();
 return <div className="v3-essential page-stack"><PageTop title="Academic Study Tracking"/>
  <StudyCard {...props} full startDate={props.date} date={props.today}/>
  {props.prefs.enabledModules.study&&<button className="secondary" onClick={()=>props.go('study')}>{t('Open Study Hub')}</button>}
 </div>;
}

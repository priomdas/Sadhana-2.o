'use client';
import {DailyVerse} from './daily-verse';
import {StudyCard} from './academic';
import {finishSession,tracking} from './academic-model.mjs';
import { memo, useRef, useState } from 'react';
import {useSessionClock} from './interaction';
import { ArrowRight, BookOpen, Check, ChevronRight, Download, Droplets, HandHeart, Headphones, Minus, Moon, Pause, Play, Plus, Save, Sun, Timer, Trash2, Undo2 } from 'lucide-react';
import { activities, attendance, books, chantingPeriod, clamp, dailyChantingFields, dateLabel, doc, formatTime, id, interval, list, num, range, shift, practiceOn, scripture } from './model.mjs';
import { DateNav, Empty, ErrorMessage, Field, Lotus, Modal, NewButton, PageTop, Ring, SectionNote, Tabs, download, useText } from './ui';
import { chantingBand, hearingBase, historicalGoal } from './essential-model.mjs';
import { restChanges, restFor } from './rest.mjs';

export function Records({items,render,edit,remove,empty='Nothing recorded yet',description}) {
 return items.length?<ul className="record-list">{items.map(item=><li key={item.id}>{render(item)}{(edit||remove)&&<div className="actions">{edit&&<button className="secondary" onClick={()=>edit(item)}>Edit</button>}{remove&&<button className="icon-btn danger" aria-label={'Delete '+(item.title||item.name||'entry')} onClick={()=>remove(item)}><Trash2 size={15}/></button>}</div>}</li>)}</ul>:<Empty title={empty} description={description}/>;
}
export function useRemove(update,notify,prefix) {
 return item=>{const key=prefix+':'+item.id;update({[key]:null});notify('Entry removed.',()=>{const {id:ignore,...value}=item;update({[key]:value});});};
}
export const field=(key,label,type,more={})=>({key,label,type,...more});
export const titleField=field('title','Title','text',{required:true,wide:true});
export const notesField=field('notes','Notes','textarea');
export const dateField=field('date','Date','date',{required:true});
export const minsField=field('minutes','Minutes','number',{required:true,min:1,max:1440});
export function RecordEditor({title,fields,entry={},close,save,description}) {
 const [data,setData]=useState(entry);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 function change(key,value){setData(previous=>({...previous,[key]:value}));}
 async function attach(f,file) {
  if(!file)return;
  if(file.size>200000||!f.accept.split(',').includes(file.type)){setError('Choose an accepted file under 200 KB.');return;}
  setBusy(true);setError('');
  try {const url=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file);});change(f.key,url);change(f.key+'Name',file.name);}
  catch{setError('Could not read the attachment.');}
  finally{setBusy(false);}
 }
 return <Modal title={title} description={description} close={close} className="record-modal"><form className="form" aria-busy={busy} onSubmit={async event=>{
  event.preventDefault();
  if(busy)return;
  setBusy(true);setError('');
  try{await save(data);}catch(e){setError(e.message||'Could not save this entry.');}finally{setBusy(false);}
 }}>
 <div className="field-grid">{fields.map(f=><div className={f.wide||f.type==='textarea'?'wide':''} key={f.key}><Field label={f.label} required={f.required} optional={f.optional!==false}>
 {f.options?<select required={f.required} value={data[f.key]??''} onChange={e=>change(f.key,e.target.value)}><option value="">Select…</option>{f.options.map(option=>{const [value,label]=Array.isArray(option)?option:[option,option];return <option key={value} value={value}>{label}</option>;})}</select>:
 f.type==='textarea'?<textarea required={f.required} maxLength={f.max||12000} value={data[f.key]??''} onChange={e=>change(f.key,e.target.value)}/>:
 f.type==='file'?<><input type="file" accept={f.accept} onChange={e=>attach(f,e.target.files?.[0])}/>{data[f.key+'Name']&&<small>{data[f.key+'Name']}</small>}</>:
 <input type={f.type||'text'} required={f.required} min={f.min} max={f.type==='number'||f.type==='date'?f.max:undefined} step={f.step} maxLength={f.maxLength||140} value={data[f.key]??''} onChange={e=>change(f.key,f.type==='number'&&e.target.value!==''?Number(e.target.value):e.target.value)}/>}
 </Field></div>)}</div>{error&&<ErrorMessage>{error}</ErrorMessage>}<footer><button type="button" className="secondary" onClick={close}>Cancel</button><button className="primary" disabled={busy}><Save size={15}/>{busy?'Working…':'Save'}</button></footer>
 </form></Modal>;
}
export function Stats({items}) {
 return <div className="stats">{items.map(([label,value,detail])=><div className="panel stat" key={label}><small>{label}</small><strong>{value}</strong>{detail&&<span>{detail}</span>}</div>)}</div>;
}
export function Daily(props){return <DailyForm key={props.date+':'+props.ready} {...props}/>;}
function DailyForm({docs,prefs,date,today,setDate,saveDay,savePrefs,notify,go,open,ready,status,update}) {
 const baseline=doc(docs,'day',date);
 const [custom,setCustom]=useState(false);
 const [organize,setOrganize]=useState(false);
 const chart=practiceOn(docs,date,prefs,today);
 const trackedChanting=dailyChantingFields(chart.rounds);
 const schema=[...activities,...prefs.custom];
 const order=[...new Set([...prefs.order,...schema.map(item=>item[0])])];
 const wake=restFor(docs,date,prefs.zone).wakeTime;
 const bedtime=restFor(docs,shift(date,1),prefs.zone).bedTime;
 const state={...baseline,wake,sleep:bedtime,...(baseline.hearingSessions?.length?{hearing:hearingBase(baseline)}:{})};
 const change=(key,value)=>{
  if(key==='wake'||key==='sleep'){
   try {update(restChanges(docs,key==='wake'?date:shift(date,1),key==='wake'?{wakeTime:value}:{bedDate:date,bedTime:value},prefs.zone));}
   catch(error){notify(error.message);}
   return;
  }
  if(key==='hearing'&&baseline.hearingSessions?.length)value=num(value)+baseline.hearingSessions.reduce((sum,session)=>sum+num(session.minutes),0);
  saveDay(date,{[key]:value,draft:true});
 };
 function save(draftMode){saveDay(date,{draft:draftMode});notify(draftMode?'Draft saved.':'Daily Sadhana saved.');}
 const t=useText();
 const quickRows=[
  ['arati','Mangal Arati',Sun,baseline.arati||'Not recorded',chart.arati],
  ['japa','Japa chanting',Lotus,chart.count+' / '+(chart.target||'—')+' '+t('rounds'),chart.completed],
  ['reading','Grantha Adhyayan',BookOpen,chart.reading+' / '+prefs.reading+' min',chart.reading>=prefs.reading],
  ['hearing','Spiritual lecture hearing',Headphones,baseline.hearing?baseline.hearing+' min':'Not recorded',num(baseline.hearing)>0],
  ['seva','Devotional service',HandHeart,chart.seva?chart.seva+' min':'Not recorded',chart.seva>0],
  ['sandhya','Evening Arati',Moon,baseline.sandhya||'Not recorded',baseline.sandhya==='Complete'],
 ].filter(([key])=>!prefs.hidden.includes(key));
 return <div><PageTop eyebrow="Daily practice" title="Daily Sadhana" copy="Record your devotional activities and revisit any day." action={<div className="row"><button className="secondary" onClick={()=>go('sadhana',{date})}>{t('Essential daily chart')}</button><DateNav date={date} set={setDate} lang={prefs.language}/></div>}/>
 <div className="page-stack"><section className="panel daily-checklist"><div className="row between"><h2>{t('Activity checklist')}</h2><span className="badge">{t(baseline.rest?'Rest day':baseline.draft?'Draft':chart.recorded?'Recorded':'No record')}</span></div>
 <SectionNote guide="daily"/>
 <ul className="practice-list">{quickRows.map(([key,label,Icon,value,done])=><li key={key}><button type="button" onClick={()=>key==='japa'?go('japa',{date}):open({modal:'quick-practice',activity:key,date})}>
  <span className="activity-icon" data-done={done}><Icon size={20}/></span><span><strong>{t(label)}</strong><small>{t(value)}</small></span>
  {done?<Check size={17} className="practice-done" aria-label={t('Recorded')}/>:<ChevronRight size={17} aria-hidden="true"/>}
 </button></li>)}</ul>
 <p className="status daily-status" role="status">{t(status)}</p></section>
 <StudyCard {...{docs,prefs,date,today,update,notify,go,savePrefs}}/>
 <details className="panel daily-details"><summary>{t('Advanced fields and notes')}</summary>
 <form className="form" onSubmit={event=>{event.preventDefault();save(false);}}>
 <p className="status">{t('Edits are saved as a draft. Use Save day to finish.')}</p>
 <details className="daily-manage"><summary>{t('Manage activities')}</summary><div className="row"><button className="secondary" type="button" onClick={()=>setCustom(true)}><Plus size={15}/>Custom activity</button><button className="secondary" type="button" onClick={()=>setOrganize(true)}>Organize</button></div></details>
 {Object.keys(trackedChanting).length>0&&<p className="muted">Chanting totals and the latest round time come from your Japa entries. Edit a round in Japa Tracker to correct them.</p>}
 <div className="chart-fields">{order.map(key=>schema.find(item=>item[0]===key)).filter(item=>item&&!prefs.hidden.includes(item[0])).map(([key,label,type])=><div className="chart-field" key={key}>{type==='japa'?<><strong>{label}</strong><button className="secondary" type="button" onClick={()=>go('japa')}>{chart.count} rounds <ArrowRight size={15}/></button></>:<Field label={key==='hearing'&&baseline.hearingSessions?.length?'Additional hearing minutes':label}>
 {['check','attendance'].includes(type)?<select value={state[key]??''} onChange={e=>change(key,e.target.value)}><option value="">Unrecorded</option>{(type==='attendance'||['tulasi','guru','sandhya'].includes(key)?[...new Set([...(type==='attendance'?[]:['Complete']),...attendance])]:['Complete','Missed','Not scheduled','Not applicable']).map(value=><option key={value}>{value}</option>)}</select>:<input type={type==='minutes'?'number':type} min={0} max={type==='minutes'?1440:type==='number'?100000:undefined} maxLength={2500} placeholder={type==='minutes'?'Minutes':undefined} value={trackedChanting[key]??state[key]??''} readOnly={Object.hasOwn(trackedChanting,key)} onChange={e=>change(key,e.target.value)}/>}</Field>}{prefs.customGoals[key]&&<small>Goal: {prefs.customGoals[key]}</small>}</div>)}</div>
 <div className="field-grid"><Field label="Daily notes"><textarea maxLength={2500} value={state.notes||''} onChange={e=>change('notes',e.target.value)}/></Field><div className="form"><Field label="Historical chanting target"><input type="number" min="1" max="108" value={state.target||prefs.goal} onChange={e=>change('target',num(e.target.value))}/></Field><label><input type="checkbox" checked={!!state.rest} onChange={e=>change('rest',e.target.checked)}/> Rest or non-scheduled day</label></div></div>
 <footer><button className="secondary" type="button" onClick={()=>window.print()}>Print chart</button><button className="secondary" type="button" disabled={!ready} onClick={()=>save(true)}>Save draft</button><button className="primary" disabled={!ready}>Save day</button></footer>
 </form></details></div>
 {custom&&<RecordEditor title="Add a custom activity" entry={{type:'check'}} fields={[{...titleField,label:'Activity name'},field('type','Field type',null,{options:[['check','Completion'],['time','Time'],['minutes','Minutes'],['number','Number'],['text','Text']],required:true}),field('goal','Goal label')]} close={()=>setCustom(false)} save={v=>{const key='custom-'+id();savePrefs({custom:[...prefs.custom,[key,v.title.trim(),v.type]],customGoals:{...prefs.customGoals,[key]:v.goal}});setCustom(false);notify('Custom activity added.');}}/>}
 {organize&&<Modal title="Organize activities" close={()=>setOrganize(false)}><div className="form">{order.filter(key=>key!=='japa'&&schema.some(item=>item[0]===key)).map(key=><div className="row between" key={key}><label><input type="checkbox" checked={!prefs.hidden.includes(key)} onChange={e=>savePrefs({hidden:e.target.checked?prefs.hidden.filter(x=>x!==key):[...prefs.hidden,key]})}/> {schema.find(item=>item[0]===key)[1]}</label>{order.indexOf(key)>0&&<button className="secondary" onClick={()=>{const next=[...order];const i=next.indexOf(key);[next[i-1],next[i]]=[next[i],next[i-1]];savePrefs({order:next});}}>Move up</button>}</div>)}</div></Modal>}</div>;
}
function Mala({count,target,percent}) {
 const circular=target<=28;
 const beads=range(Math.min(target,108)).map(i=>{
  const angle=i*2*Math.PI/target;
  const style=circular?{left:50+44*Math.sin(angle)+'%',top:50-44*Math.cos(angle)+'%'}:undefined;
  return <span key={i} data-filled={i<count} data-next={i===count} style={style}/>;
 });
 return <div className={'mala'+(circular?' mala-round':'')}>
  <div className="mala-ring"><Ring value={percent} size={156} label={count+' of '+target+' rounds completed'}><strong key={count}>{count}<small>of {target} rounds</small></strong></Ring>
   {circular&&<div className="mala-beads" aria-hidden="true">{beads}</div>}
  </div>
  {!circular&&<div className="mala-trail" aria-hidden="true">{beads}</div>}
 </div>;
}
const malaSize=108;
const countingBeads=range(malaSize).map(index=>{
 const angle=index*2*Math.PI/malaSize;
 return {left:50+45*Math.sin(angle)+'%',top:50-45*Math.cos(angle)+'%'};
});

const BeadCircle=memo(function BeadCircle({beads}){
 return <div className="japa-counter-beads" aria-hidden="true">{countingBeads.map((position,index)=>
  <span key={index} style={position} data-filled={index<beads} data-next={index===beads}/>)}</div>;
});
function JapaCounter({docs,date,conflicts,ready,addRound,update,go,remaining}) {
 const t=useText();
 const key='japa-counter:'+date;
 const {beads=0,rounds=0}=docs[key]||{};
 const roundKey='round:mala-'+date+'-'+rounds;
 const nextRoundKey='round:mala-'+date+'-'+(rounds+1);
 const canUndoRound=rounds>0&&docs[roundKey]?.date===date&&docs[roundKey]?.count===1;
 const blocked=!ready||Boolean(conflicts[key]||conflicts[roundKey]||conflicts[nextRoundKey]);

 function countBead() {
  if(blocked)return;
  if(beads+1<malaSize){
   update({[key]:{beads:beads+1,rounds}});
   return;
  }
  addRound(1,date,0,{key,value:{beads:0,rounds:rounds+1},roundKey:nextRoundKey});
 }

 function undoBead() {
  if(blocked)return;
  if(beads>0)update({[key]:{beads:beads-1,rounds}});
  else if(canUndoRound)update({[key]:{beads:malaSize-1,rounds:rounds-1},[roundKey]:null});
 }

 return <section className="panel japa-counter" aria-labelledby="japa-counter-title">
  <div><h2 id="japa-counter-title"><Lotus size={23} aria-hidden="true"/> Japa counter</h2><p id="japa-counter-help">Tap once after each mantra. 108 mantras add one round.</p></div>
  <div className="japa-counter-mala">
   <BeadCircle beads={beads}/>
   <button className="japa-count-button" type="button" aria-label="Count one mantra" aria-describedby="japa-counter-help japa-counter-value" disabled={blocked} onClick={countBead}
    onKeyDown={event=>{if(event.repeat&&(event.key==='Enter'||event.key===' '))event.preventDefault();}}>
    <span className="japa-counter-action">Count one mantra</span>
   </button>
   <span className="japa-counter-value" id="japa-counter-value" aria-hidden="true"><strong key={beads}>{beads}</strong><small> / {malaSize}</small></span>
  </div>
  {remaining!=null&&<small className="mala-left" role="status">{t('{count} rounds remaining',{count:remaining})}</small>}
  <button className="secondary japa-counter-undo" type="button" disabled={blocked||(!beads&&!canUndoRound)} onClick={undoBead}><Undo2 size={16}/> Undo last tap</button>
  {ready&&blocked&&<p role="status">Review this counter’s <button className="clean-link" onClick={()=>go('notifications')}>sync conflict</button> to continue.</p>}
 </section>;
}

export function Japa({docs,prefs,date,today,setDate,go,open,update,addRound,notify,savePrefs,ready,conflicts}) {
 const [dialog,setDialog]=useState(null);
 const data=practiceOn(docs,date,prefs,today);
 const history=list(docs,'round').sort((a,b)=>b.at-a.at);
 const rm=useRemove(update,notify,'round');
 const percent=data.target?Math.round(data.count*100/data.target):null;
 const last=data.rounds.at(-1);
 const morning=data.rounds.filter(row=>row.time?row.time<prefs.deadline:row.before7&&prefs.deadline>='07:00').reduce((n,row)=>n+row.count,0);
 function saveChanting(values) {
  const count=num(values.count);
  if(!dialog.id){
   addRound(count,values.date,0,undefined,values.time?{time:values.time}:values.date===today?undefined:{time:''});
   setDialog(null);return;
  }
  const {id:recordId,...record}=dialog;
  const time=values.time||'';
  const period=time?chantingPeriod(time):dialog.time?'':dialog.period||'';
  const target=historicalGoal(docs,prefs,values.date,today);
  update({['round:'+recordId]:{...record,date:values.date,count,time,period,before7:!time&&!dialog.time&&Boolean(dialog.before7)},
   ['day:'+values.date]:{...(target?{target}:{}),...doc(docs,'day',values.date)}});
  notify('Chanting entry saved.');setDialog(null);
 }
 return <div><PageTop eyebrow="Chanting practice" title="Japa Tracker" guide="japa" action={<DateNav date={date} set={setDate} lang={prefs.language}/>}/>
 <div className="page-stack"><div className="japa-layout">
 <JapaCounter docs={docs} date={date} conflicts={conflicts} ready={ready} addRound={addRound} update={update} go={go} remaining={data.target?Math.max(0,data.target-data.count):null}/>
 <div className="page-stack"><section className={'panel japa-main'+(data.completed&&prefs.motion?' celebrate':'')}>
 <span className="eyebrow"><Lotus size={23}/> Daily chanting</span>
 {data.target?<><Mala count={data.count} target={data.target} percent={percent}/>
 <p className="muted" role="status">{percent}% of daily target · {Math.max(0,data.target-data.count)} remaining</p></>:<p role="status">{data.count} rounds · No saved goal</p>}{data.completed&&<p>Hare Krishna! Your chanting goal for this day is complete.</p>}
 <div className="japa-actions"><button className="icon-btn" aria-label="Remove one round" title="Remove one round" disabled={!last} onClick={()=>last.count>1?update({['round:'+last.id]:{...last,count:last.count-1}}):rm(last)}><Minus size={17}/></button><button className="primary" disabled={!ready} onClick={()=>addRound(1,date)}><Plus size={17}/>Add a round</button><button className="secondary" onClick={()=>setDialog({date,count:1})}>Add multiple</button></div>
 </section>
 <section className="japa-invitation"><h2>Japa Focus</h2><button className="hero-button" onClick={()=>{go('focus');open({focus:'japa'});}}><Timer size={16}/>Open focus timer</button></section>
 <Stats items={[[ 'Before '+formatTime(prefs.deadline),morning+' rounds'],['Chanting time',Math.round(data.rounds.reduce((n,r)=>n+num(r.duration)*r.count,0)/60000)+' min'],['First round',formatTime(data.rounds[0]?.time)||'—'],['Latest round',formatTime(last?.time)||'—']]}/>
 <section className="panel form"><h2>Daily goal</h2><form className="japa-goal-form" onSubmit={e=>{e.preventDefault();const fd=new FormData(e.currentTarget);savePrefs({goal:num(fd.get('goal')),deadline:fd.get('deadline')});notify('Japa preferences saved.');}}><Field label="Target rounds"><input type="number" name="goal" min={1} max={108} defaultValue={prefs.goal} required/></Field><Field label="Morning deadline"><input type="time" name="deadline" defaultValue={prefs.deadline} required/></Field><button className="secondary">Save goal</button></form></section>
 </div></div>
 <section className="panel form"><h2>Chanting history</h2><Records items={history.slice(0,100)} empty="No chanting rounds recorded" description="Rounds you log in the tracker or in Japa Focus will appear here." render={r=><div><strong>{r.count} {r.count===1?'round':'rounds'}</strong><small>{dateLabel(r.date,prefs.language)} · {formatTime(r.time)} · {chantingBand(r)}</small></div>} edit={setDialog} remove={rm}/></section></div>
 {dialog&&<RecordEditor title={dialog.id?'Correct entry':'Add chanting rounds'} entry={dialog} fields={[dateField,field('count','Rounds','number',{required:true,min:1,max:108}),field('time','Completion time','time')]} close={()=>setDialog(null)} save={saveChanting}/>}</div>;
}

function getBooks(docs) {
 const custom=list(docs,'book');
 return [...books.map(book=>({...book,...custom.find(item=>item.id===book.id)})),...custom.filter(item=>!books.some(book=>book.id===item.id))];
}
export function QuickPractice({activity,date,docs,prefs,saveDay,update,close,notify,ready}) {
 const [minutes,setMinutes]=useState('');
 const [book,setBook]=useState('');
 const [title,setTitle]=useState('');
 const [error,setError]=useState('');
 const saving=useRef(false);
 const t=useText();
 const labels={reading:'Log reading',seva:'Add seva',hearing:'Log lecture hearing',sandhya:'Evening Arati'};
 const shelves=activity==='reading'?getBooks(docs):[];
 function save(amount) {
  if(saving.current||!ready)return;
  if(activity!=='sandhya'&&(!Number.isInteger(amount)||amount<1||amount>1440)){
   setError('Enter a duration between 1 and 1440 minutes.');
   return;
  }
  saving.current=true;
  if(activity==='reading')update({['session:'+id()]:{kind:'reading',date,minutes:amount,ref:book,title:shelves.find(item=>item.id===book)?.title||'',at:Date.now()}});
  if(activity==='seva')update({['seva:'+id()]:{date,minutes:amount,title:title.trim()||'Seva',status:'Completed',scheduled:false}});
  if(activity==='hearing')saveDay(date,{hearing:amount});
  if(activity==='sandhya')saveDay(date,{sandhya:amount});
  close();notify(t('Activity saved.'));
 }
 return <Modal title={labels[activity]} description={dateLabel(date,prefs.language)} close={close} className="mobile-sheet" focusHeading>
  {activity==='sandhya'?<div className="quick-presets">{['Complete','Missed','Not scheduled','Not applicable'].map(value=><button key={value} className="secondary" onClick={()=>save(value)}>{t(value)}</button>)}</div>:
  <form className="form" onSubmit={event=>{event.preventDefault();save(Number(minutes));}}>
   {activity==='reading'&&<Field label="Book" optional><select value={book} onChange={event=>setBook(event.target.value)}><option value="">{t('Choose a book')}</option>{shelves.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></Field>}
   {activity==='seva'&&<Field label="Activity name" optional><input value={title} onChange={event=>setTitle(event.target.value)} maxLength={140}/></Field>}
   <fieldset className="quick-duration"><legend>{t(activity==='hearing'?'Total hearing today':'Save a duration')}</legend><div className="quick-presets">{[5,10,15,20,30,45,60].map(value=><button type="button" key={value} className="secondary" onClick={()=>save(value)}>{value} min</button>)}</div></fieldset>
   <Field label="Custom duration (minutes)"><input type="number" inputMode="numeric" value={minutes} min={1} max={1440} onChange={event=>setMinutes(event.target.value)}/></Field>
   {error&&<ErrorMessage>{t(error)}</ErrorMessage>}<footer><button className="primary" disabled={!ready}>{t('Save activity')}</button></footer>
  </form>}
 </Modal>;
}
export function Focus({docs,prefs,focus,setFocus,today,update,notify,addRound,ready,go,experience}) {
 const timer=docs['timer:active'];
 const [now,setNow]=useState(0);
 const [selection,setSelection]=useState('');
 const [mode,setMode]=useState('Stopwatch');
 const [length,setLength]=useState(25);
 const [breakLength,setBreakLength]=useState(5);
 const [details,setDetails]=useState(false);
 const [confirm,setConfirm]=useState(false);
 const [ended,setEnded]=useState(null);
 const lastRound=useRef(0);
 useSessionClock(timer,setNow);
 const studyEnabled=experience?.modules.study!==false||tracking(prefs);
 const kind=timer?.kind||(focus==='study'&&!studyEnabled?'japa':focus);
 const labels={japa:'Japa Focus',reading:'Reading Focus',study:'Study Focus',break:'Rest break'};
 const ms=now?interval(timer,now):num(timer?.elapsed);
 const targetMs=timer?.length?timer.length*60000:0;
 const seconds=Math.floor((targetMs?Math.max(0,targetMs-ms):ms)/1000);
 const display=[Math.floor(seconds/3600),Math.floor(seconds%3600/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
 const options=kind==='reading'?getBooks(docs):list(docs,'subjects');
 const subject=options.find(item=>item.id===selection)?.title||'';
 const start=(nextKind=kind,nextLength=mode==='Pomodoro'&&kind==='study'?length:0)=>{
  const stamp=Date.now();lastRound.current=0;setEnded(null);setNow(stamp);
  update({'timer:active':{id:id(),kind:nextKind,...(nextKind==='study'&&!experience.modules.study?{trackingOnly:true}:{}),date:today,started:stamp,elapsed:0,length:nextLength,breakLength,ref:selection,title:subject,roundAt:0,rounds:0}});
 };
 const finish=(values={})=>{
  if(!timer)return;
  const entry=finishSession(timer,values);
  update({['session:'+timer.id]:entry,'timer:active':null});
  setFocus(timer.kind==='break'?'study':timer.kind);setEnded(entry);setDetails(false);notify('Focus session saved.');
 };
 return <section className="focus-page" data-running={Boolean(timer)}>
 {timer&&<div className="focus-exit"><button className="secondary" onClick={()=>go('home')}>Back to Home</button></div>}
 <div className="focus-switch"><Tabs value={kind} set={key=>{if(!timer){setFocus(key);setSelection('');setEnded(null);}}} options={['japa','reading',...(studyEnabled||timer?.kind==='study'?['study']:[])].map(key=>[key,labels[key]])} label="Focus activity" disabled={Boolean(timer)}/></div>
 <div className="focus-layout">
 <div className="focus-image">{kind==='japa'&&<blockquote>Hare Krishna Hare Krishna,<br/> Krishna Krishna Hare Hare<br/> Hare Rama Hare Rama,<br/> Rama Rama Hare Hare</blockquote>}<Lotus size={38} aria-hidden="true"/></div>
 <div className="focus-controls"><h1>{labels[kind]}</h1>
 <SectionNote guide={({japa:'focusJapa',reading:'focusReading',study:'focusStudy',break:'focusBreak'})[kind]}/>
 {!timer&&kind!=='japa'&&(kind!=='study'||experience.modules.study)&&!ended&&<div className="field-grid"><Field label={kind==='reading'?'Book':'Subject'}><select value={selection} onChange={e=>setSelection(e.target.value)}><option value="">Optional</option>{options.map(book=><option key={book.id} value={book.id}>{book.title}</option>)}</select></Field>{kind==='study'&&<Field label="Timer mode"><select value={mode} onChange={e=>setMode(e.target.value)}><option>Stopwatch</option><option>Pomodoro</option></select></Field>}
 {kind==='study'&&mode==='Pomodoro'&&<><Field label="Work minutes"><input type="number" min={1} max={180} value={length} onChange={e=>setLength(clamp(num(e.target.value),1,180))}/></Field><Field label="Break minutes"><input type="number" min={1} max={60} value={breakLength} onChange={e=>setBreakLength(clamp(num(e.target.value),1,60))}/></Field></>}</div>}
 <div className="timer-dial" data-running={Boolean(timer?.started)}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/>{targetMs>0&&<circle className="timer-progress" cx="50" cy="50" r="47" pathLength="100" strokeDasharray={clamp(ms/targetMs*100,0,100)+' 100'}/>}</svg><div className="timer" role="timer" aria-label="Session duration">{display}</div></div>
 <p className="focus-status" role="status">{targetMs&&ms>=targetMs?'Time is up':timer?.started?'In progress':timer?'Paused':'Ready to begin'}{timer?.kind==='japa'?' · '+timer.rounds+' rounds this session':''}</p>
 <div className="row focus-actions">{!timer?<button className="primary" disabled={!ready} onClick={()=>start()}><Play size={16}/>Start session</button>:<>
 <button className="secondary" onClick={()=>{setNow(Date.now());update({'timer:active':timer.started?{...timer,elapsed:interval(timer),started:0}:{...timer,started:Date.now()}});}}>{timer.started?<Pause size={16}/>:<Play size={16}/>} {timer.started?'Pause':'Resume'}</button>
 {kind==='japa'&&<button className="primary" disabled={!timer.started} onClick={()=>{const stamp=Date.now();if(stamp-lastRound.current<850)return;lastRound.current=stamp;const elapsed=interval(timer,stamp);addRound(1,today,Math.max(0,elapsed-timer.roundAt));update({'timer:active':{...timer,rounds:timer.rounds+1,roundAt:elapsed}});}}><Check size={16}/>Complete round</button>}
 <button className="secondary" onClick={()=>kind==='japa'||kind==='break'?finish():setDetails(true)}>Finish & save</button><button className="secondary" onClick={()=>setConfirm(true)}>End timer</button></>}</div>
 {ended&&<div className="form"><p role="status">Saved {ended.minutes} minutes{ended.rounds?' and '+ended.rounds+' rounds':''}.</p>{studyEnabled&&ended.kind==='study'&&ended.length>0&&<div><button className="secondary" onClick={()=>start('break',ended.breakLength)}>Start a break</button></div>}</div>}
 </div></div>
 {details&&<RecordEditor title="Save your session" close={()=>setDetails(false)} fields={kind==='reading'?[field('page','Page reached','number',{min:1,max:100000}),field('chapter','Chapter or verse'),notesField]:[notesField]} save={finish}/>}
 {confirm&&<Modal title="End this session?" description="Completed chanting rounds remain in your daily record." close={()=>setConfirm(false)}><div className="row"><button className="secondary" onClick={()=>setConfirm(false)}>Continue</button><button className="primary" onClick={()=>{update({'timer:active':null});setConfirm(false);notify('Timer ended.');}}>End without saving timer</button></div></Modal>}
 </section>;
}
export function Library({docs,prefs,update,today,go,open,notify}) {
 const [query,setQuery]=useState('');
 const [selected,setSelected]=useState('');
 const [edit,setEdit]=useState(null);
 const [log,setLog]=useState(false);
 const [tab,setTab]=useState('My library');
 const shelves=getBooks(docs);
 const item=shelves.find(book=>book.id===selected);
 const logs=list(docs,'session').filter(s=>s.kind==='reading').sort((a,b)=>b.date.localeCompare(a.date)||num(b.at)-num(a.at));
 const filtered=shelves.filter(book=>(tab!=='Completed'||book.complete)&&book.title.toLowerCase().includes(query.trim().toLowerCase()));
 const page=logs.find(s=>s.ref===selected&&s.page)?.page||0;
 const read=logs.reduce((total,s)=>total+num(s.minutes),0);
 const month=logs.filter(s=>s.date.startsWith(today.slice(0,7))).reduce((total,s)=>total+num(s.minutes),0);
 const rm=useRemove(update,notify,'session');
 return <div><PageTop eyebrow="Devotional study" title="Grantha Adhyayan" guide="library" action={<NewButton onClick={()=>setEdit({})}>Add a book</NewButton>}/>
 <div className="page-stack"><Stats items={[[ 'Total reading',Math.round(read)+' min'],['This month',Math.round(month)+' min'],['Daily goal',prefs.reading+' min']]}/>
 <div className="library-toolbar"><Tabs value={tab} set={setTab} options={['My library','Completed','History']} label="Library view"/>{tab!=='History'&&<input className="search-field" type="search" aria-label="Search books" placeholder="Search books" value={query} onChange={e=>setQuery(e.target.value)}/>}</div>
 {tab!=='History'&&(filtered.length?<div className="book-grid">{filtered.map((book,i)=>{
  const lastPage=logs.find(session=>session.ref===book.id&&session.page)?.page;
  const detail=book.complete?'Completed':lastPage?'Page '+lastPage:book.author==='Devotional study'?'':book.author;
  return <button className="book" key={book.id} onClick={()=>setSelected(book.id)}>
   <div className="book-cover" data-color={book.color??i%4}>{book.cover?<img src={book.cover} alt="" loading="lazy"/>:<><Lotus size={32}/><b>{book.title}</b></>}</div>
   {book.cover&&<strong>{book.title}</strong>}
   {detail&&<small className="muted">{detail}</small>}
  </button>;
 })}</div>:<section className="panel"><Empty title={query?'No books match your search':'No completed books yet'} description={query?'Try another title.':'Mark a book completed from its details to see it here.'}/></section>)}
 <section className="panel form"><div className="row between"><h2>Reading history</h2><button className="primary" onClick={()=>setLog(true)}><Plus size={16}/>Log reading</button></div><Records items={logs.slice(0,50)} empty="No reading sessions yet" description="Log your reading time or use the timer from a book’s details." render={s=><div><strong>{s.title||'Reading session'}</strong><small>{dateLabel(s.date,prefs.language)} · {s.minutes} min {s.page?'· page '+s.page:''}{s.notes?'\n'+s.notes:''}</small></div>} remove={rm}/></section></div>
 {item&&!log&&!edit&&<Modal title={item.title} description={item.author} close={()=>setSelected('')}><div className="form"><p>{page?'Last recorded page '+page+(item.pages?' of '+item.pages:''):'Your next session starts here.'}</p>{item.pages>0&&<progress max={item.pages} value={Math.min(page,item.pages)} aria-label="Reading progress"/>}<div className="row"><button className="primary" onClick={()=>setLog(true)}>Log reading</button><button className="secondary" onClick={()=>{setSelected('');go('focus');open({focus:'reading'});}}><Timer size={16}/>Reading timer</button><button className="secondary" onClick={()=>setEdit(item)}>Book details</button></div><label><input type="checkbox" checked={!!item.complete} onChange={e=>update({['book:'+item.id]:{...item,complete:e.target.checked}})}/> Mark book completed</label><Field label="Bookmark"><input defaultValue={item.bookmark||''} maxLength={140} onBlur={e=>update({['book:'+item.id]:{...item,bookmark:e.target.value}})} placeholder="Chapter, verse, or page"/></Field></div></Modal>}
 {edit&&<RecordEditor title={edit.id?'Book details':'Add a book'} entry={edit} close={()=>setEdit(null)} fields={[titleField,field('author','Author'),field('pages','Total pages','number',{min:0,max:100000}),field('cover','Cover image','file',{accept:'image/jpeg,image/png,image/webp',wide:true})]} save={v=>{update({['book:'+(edit.id||id())]:{...v,title:v.title.trim()}});setEdit(null);notify('Book saved.');}}/>}
 {log&&<RecordEditor title="Log reading session" close={()=>setLog(false)} entry={{date:today,ref:selected,minutes:20}} fields={[field('ref','Book',null,{options:shelves.map(x=>[x.id,x.title]),required:true}),dateField,minsField,field('page','Page reached','number',{min:0,max:100000}),field('chapter','Chapter or verse'),notesField]} save={v=>{update({['session:'+id()]:{...v,kind:'reading',title:shelves.find(x=>x.id===v.ref)?.title,at:Date.now()}});setLog(false);notify('Reading logged in your Daily Sadhana.');}}/>}</div>;
}

export function Journal({docs,update,today,prefs,notify}) {
 const [selected,setSelected]=useState(null);
 const [query,setQuery]=useState('');
 const entries=list(docs,'journal').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
 const remove=useRemove(update,notify,'journal');
 return <div><PageTop eyebrow="Private reflections" title="Spiritual Journal" guide="journal" action={<NewButton onClick={()=>setSelected({})}>New reflection</NewButton>}/>
 <div className="panel form journal-list"><div className="row between"><h2>Your reflections</h2><input className="search-field" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search title, tags or text" aria-label="Search journal"/></div>
 <Records items={entries.filter(item=>[item.title,item.tags,item.body,item.date].join(' ').toLowerCase().includes(query.trim().toLowerCase()))} empty={query.trim()?'No reflections match your search':'No reflections yet'} description={query.trim()?'Try a different title, date, or tag.':'Start a private entry whenever you have something to remember.'} render={item=><div><strong>{item.title}</strong><small>{item.date?dateLabel(item.date,prefs.language):'—'} {item.mood?'· '+item.mood:''} {item.tags?'· '+item.tags:''}</small><p>{item.body.slice(0,240)}{item.body.length>240?'…':''}</p></div>} edit={setSelected} remove={remove}/>
 <div className="row"><button className="secondary" disabled={!entries.length} onClick={()=>download('sadhana-journal.txt','text/plain',entries.map(e=>e.date+' — '+e.title+'\n'+e.body).join('\n\n'))}><Download size={15}/>Export journal</button></div></div>
 {selected&&<JournalEdit entry={selected.id?selected:docs['journal-draft:main']||{date:today}} editing={!!selected.id} close={()=>setSelected(null)} update={update} notify={notify}/>}</div>;
}
function JournalEdit({entry,editing,close,update,notify}) {
 const t=useText();
 const [draft,setDraft]=useState(entry);
 function change(key,value){const next={...draft,[key]:value};setDraft(next);if(!editing) update({'journal-draft:main':next});}
 return <Modal title={editing?'Edit reflection':'New reflection'} description="Private to your workspace" close={close}><form className="form" onSubmit={e=>{e.preventDefault();update({['journal:'+(draft.id||id())]:draft,...(!editing?{'journal-draft:main':null}:{})});close();notify('Reflection saved.');}}>
 <Field label="Title"><input value={draft.title||''} maxLength={100} required onChange={e=>change('title',e.target.value)}/></Field>
 <div className="field-grid"><Field label="Date"><input type="date" value={draft.date} required onChange={e=>change('date',e.target.value)}/></Field><Field label="Mood" optional><select value={draft.mood||''} onChange={e=>change('mood',e.target.value)}><option value="">{t('Select…')}</option>{['Grateful','Peaceful','Hopeful','Reflective','Tired','Low'].map(m=><option key={m}>{m}</option>)}</select></Field></div>
 <Field label="Your reflection"><textarea value={draft.body||''} maxLength={14000} required onChange={e=>change('body',e.target.value)}/></Field>
 <Field label="Tags" optional><input value={draft.tags||''} maxLength={140} onChange={e=>change('tags',e.target.value)} placeholder="Gratitude, reading…"/></Field><footer>{editing&&<button type="button" className="secondary" onClick={()=>download('reflection-'+draft.date+'.txt','text/plain',draft.title+'\n'+draft.body)}>Export entry</button>}<button className="primary">Save reflection</button></footer></form></Modal>;
}
export function Seva({docs,update,today,prefs,notify}) {
 const [entry,setEntry]=useState(null);
 const items=list(docs,'seva').sort((a,b)=>b.date.localeCompare(a.date));
 const remove=useRemove(update,notify,'seva');
 const total=items.filter(item=>!item.scheduled).reduce((n,item)=>n+num(item.minutes),0);
 return <div><PageTop eyebrow="Service" title="Seva" guide="seva" action={<NewButton onClick={()=>setEntry({date:today,status:'Completed'})}>Add seva</NewButton>}/>
 <div className="page-stack"><Stats items={[[ 'Total service',total+' min'],['This month',items.filter(i=>i.date.startsWith(today.slice(0,7))&&!i.scheduled).reduce((n,i)=>n+num(i.minutes),0)+' min'],['Scheduled',items.filter(item=>item.scheduled).length]]}/><section className="panel form"><h2>Service history</h2><Records items={items} edit={setEntry} remove={remove} empty="No service entries yet" description="Schedule a Seva activity or record service you’ve completed." render={value=><div><div className="row"><strong>{value.title}</strong><span className="badge">{value.status}</span></div><small>{dateLabel(value.date,prefs.language)} · {value.minutes} min{value.category?' · '+value.category:''}</small></div>}/></section></div>
 {entry&&<RecordEditor title="Seva activity" close={()=>setEntry(null)} entry={entry} fields={[titleField,dateField,minsField,field('category','Category',null,{options:['Temple service','Community','Kitchen','Teaching','Other']}),field('status','Status',null,{options:['Completed','Scheduled'],required:true}),notesField]} save={v=>{update({['seva:'+(entry.id||id())]:{...v,scheduled:v.status==='Scheduled'}});setEntry(null);notify('Seva saved.');}}/>}</div>;
}
export function Wellbeing({docs,update,date,setDate,prefs,notify}) {
 const item=doc(docs,'wellbeing',date);
 const rest=restFor(docs,date,prefs.zone);
 const sleep=rest.actual??rest.duration;
 const [edit,setEdit]=useState(false);
 return <div><PageTop eyebrow="Personal wellbeing" title="Care for your day" guide="wellbeing" action={<DateNav date={date} set={setDate} lang={prefs.language}/>}/>
 <div className="page-stack"><Stats items={[[ rest.actual===null?'Estimated rest interval':'Actual sleep',sleep===null?'—':Math.floor(sleep/60)+'h '+sleep%60+'m'],['Water',num(item.water)+' / '+prefs.water+' glasses'],['Exercise',num(item.exercise)+' min'],['Mood',item.mood||'—']]}/><div className="split wellbeing-layout"><section className="panel form"><h2>Daily check-in</h2><p className="muted">{item.reflection||'Take a moment to consider how today feels.'}</p><div><NewButton onClick={()=>setEdit(true)}>Record wellbeing</NewButton></div></section><section className="panel form"><div className="row"><span className="activity-icon sage"><Droplets size={19}/></span><h2>Water intake</h2></div><progress max={prefs.water} value={Math.min(prefs.water,num(item.water))} aria-label="Daily water goal"/><div><button className="secondary" onClick={()=>{update({['wellbeing:'+date]:{...item,water:num(item.water)+1}});notify('Water intake updated.');}}><Plus size={16}/>One glass of water</button></div></section></div></div>
 {edit&&<RecordEditor title="Wellbeing check-in" entry={{...item,bed:rest.bedTime,wake:rest.wakeTime,bedDate:rest.bedDate,actualMinutes:rest.actual??''}} close={()=>setEdit(false)} fields={[field('wake','Wake-up time','time'),field('bed','Previous bedtime','time'),field('bedDate','Date you went to bed','date'),field('actualMinutes','Actual sleep (minutes)','number',{min:0,max:1440}),field('water','Water glasses','number',{min:0,max:50}),field('exercise','Exercise minutes','number',{min:0,max:1440}),field('walk','Walking minutes','number',{min:0,max:1440}),field('screen','Screen minutes','number',{min:0,max:1440}),field('mood','Mood',null,{options:['😊 Bright','😌 Calm','😐 Steady','😴 Tired','😔 Low']}),field('energy','Energy',null,{options:['Low','Medium','High']}),field('reflection','Reflection','textarea')]} save={value=>{
  const {bed,wake,bedDate,actualMinutes,rest:previous,...checkIn}=value;
  const patch={checkIn,actualMinutes:actualMinutes===''?null:Number(actualMinutes)};
  if(bed!==rest.bedTime||bedDate!==rest.bedDate)Object.assign(patch,{bedTime:bed,bedDate});
  if(wake!==rest.wakeTime)patch.wakeTime=wake;
  update(restChanges(docs,date,patch,prefs.zone));setEdit(false);notify('Private wellbeing record saved.');
 }}/>}</div>;
}
const resources=[
 ['Bhagavad-gita','Book','https://vedabase.io/en/library/bg/'],
 ['Srimad Bhagavatam','Book','https://vedabase.io/en/library/sb/'],
 ['Sri Caitanya-caritamrta','Book','https://vedabase.io/en/library/cc/'],
 ...scripture.map(item=>[item.title,'Verse',item.url]),
].map(([title,type,url],index)=>({title,type,url,index}));
export function Resources({docs,update,notify,today,prefs}) {
 const [query,setQuery]=useState('');
 const [tab,setTab]=useState('All');
 const visible=resources.filter(r=>r.title.toLowerCase().includes(query.trim().toLowerCase())&&(tab==='All'||tab===r.type||tab==='Saved'&&docs['resource:'+r.index]));
 return <div><PageTop eyebrow="Library of practice" title="Spiritual Resources" guide="resources"/><div className="page-stack">
 <DailyVerse today={today} language={prefs.language}/>
 <div className="row between"><Tabs value={tab} set={setTab} options={['All','Book','Verse','Saved']}/><input className="search-field" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search resources" aria-label="Search resources"/></div>
 <div className="panel resource-list">{visible.length?visible.map(r=>{
  const key='resource:'+r.index;
  return <section key={r.url}><span className="activity-icon sage"><BookOpen size={18}/></span><div><h2>{r.title}</h2><small className="muted">{r.type} · VedaBase</small></div><div className="actions"><a className="secondary" href={r.url} aria-label={'Read '+r.title+' on VedaBase'} target="_blank" rel="noreferrer">Read <ArrowRight size={15}/></a><button className="secondary" aria-pressed={Boolean(docs[key])} onClick={()=>{update({[key]:docs[key]?null:r});notify(docs[key]?'Bookmark removed.':'Resource bookmarked.');}}>{docs[key]?'Unsave':'Bookmark'}</button></div></section>;
 }):<Empty title={tab==='Saved'&&!query.trim()?'No saved resources yet':'No resources match your search'}/>}</div>
 </div></div>;
}

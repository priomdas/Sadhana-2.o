'use client';
import { useRef, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { attendance, books, clock, dateLabel, doc, formatTime, id, list } from './model.mjs';
import { chantingBands, chantingBand, hearingChange } from './essential-model.mjs';
import { clockInstants, restChanges, restFor } from './rest.mjs';
import { ErrorMessage, Field, Modal, useText } from './ui';

const presets=[5,10,15,30,45,60];
const periods={
 'Before 7 AM':{before7:true,period:'Morning'},
 'Morning after 7 AM':{period:'Morning'},
 Afternoon:{period:'Afternoon'},
 'Evening and night':{period:'Evening'},
};
const actionTitles={hearing:'Log lecture hearing',reading:'Log reading',seva:'Add seva'};

export function TimeLog({kind,date,today,docs,prefs,update,notify,close}) {
 const t=useText();
 const current=restFor(docs,date,prefs.zone);
 const bedtime=kind!=='wake';
 const original=bedtime?current.bedTime:current.wakeTime;
 const [time,setTime]=useState(original);
 const [bedDate,setBedDate]=useState(current.bedDate);
 const startingInstant=bedtime?current.bedAt:current.wakeAt;
 const startingOptions=clockInstants(bedtime?current.bedDate:date,original,prefs.zone);
 const [occurrence,setOccurrence]=useState(Math.max(0,startingOptions.indexOf(startingInstant)));
 const [actual,setActual]=useState(current.actual??'');
 const [error,setError]=useState('');
 const title={bed:'Previous bedtime',wake:'Wake-up time',tonight:'Tonight’s bedtime',actual:'Actual sleep'}[kind];
 const instants=clockInstants(bedtime?bedDate:date,time,prefs.zone);
 function save(event) {
  event.preventDefault();
  const values=kind==='actual'?{actualMinutes:actual===''?null:Number(actual)}:bedtime?{bedTime:time,bedDate,bedOccurrence:occurrence}:{wakeTime:time,wakeOccurrence:occurrence};
  try {
   update(restChanges(docs,date,values,prefs.zone));
   close();
   notify('Rest entry updated.');
  } catch(failure){setError(failure.message);}
 }
 return <Modal title={title} description={dateLabel(date,prefs.language)} className="mobile-sheet" close={close} focusHeading>
  <form className="form" onSubmit={save}>
   {kind==='actual'?<Field label="Actual sleep (minutes)" optional><input type="number" inputMode="numeric" min="0" max="1440" value={actual} onChange={event=>setActual(event.target.value)}/></Field>:<>
    <Field label={bedtime?'Bedtime':'Wake-up time'}><input type="time" value={time} onChange={event=>{setOccurrence(0);setTime(event.target.value);}}/></Field>
    {bedtime&&<Field label="Date you went to bed"><input type="date" value={bedDate} max={kind==='tonight'?date:today} required onChange={event=>{setOccurrence(0);setBedDate(event.target.value);}}/></Field>}
    {instants.length>1&&<Field label="This time occurs twice"><select value={occurrence} onChange={event=>setOccurrence(Number(event.target.value))}><option value="0">{t('First occurrence')}</option><option value="1">{t('Second occurrence')}</option></select></Field>}
    <button type="button" className="clean-link" onClick={()=>setTime(clock(Date.now(),prefs.zone))}>{t('Use current time')}</button>
   </>}
   {error&&<ErrorMessage>{t(error)}</ErrorMessage>}
   <footer>{(original||kind==='actual'&&current.actual!==null)&&<button type="button" className="secondary" onClick={()=>{if(kind==='actual')setActual('');else setTime('');}}>{t('Clear entry')}</button>}<button className="primary">{t('Save')}</button></footer>
  </form>
 </Modal>;
}

export function AttendanceLog({entry,date,prefs,saveDay,notify,close}) {
 const t=useText();
 const {key,title,value,note}=entry;
 const [status,setStatus]=useState(value||'');
 const [noteText,setNoteText]=useState(note||'');
 const options=key.startsWith('custom-')||['offering','prasadam'].includes(key)?['Complete','Missed','Not scheduled','Not applicable']:['Attended',...attendance.slice(0,-1)];
 return <Modal title={title} className="mobile-sheet" close={close} focusHeading>
  <form className="form" onSubmit={event=>{
   event.preventDefault();
   saveDay(date,{[key]:status,[key+'Note']:noteText.trim()});
   close();notify('Activity updated.');
  }}>
   <Field label="Attendance"><select value={status==='Complete'&&options.includes('Attended')?'Attended':status} onChange={event=>setStatus(event.target.value)}>
    <option value="">{t('Not recorded')}</option>{options.map(option=><option key={option}>{t(option)}</option>)}
   </select></Field>
   <Field label="Notes" optional><textarea value={noteText} rows={2} maxLength={500} onChange={event=>setNoteText(event.target.value)}/></Field>
   <footer><button className="primary">{t('Save')}</button></footer>
  </form>
 </Modal>;
}

export function JapaLog({entry,date,prefs,addRound,update,notify,close}) {
 const t=useText();
 const submitted=useRef(false);
 const [count,setCount]=useState(entry?.count||1);
 const [time,setTime]=useState(entry?.time||'');
 const [band,setBand]=useState(entry&&!entry.time?chantingBand(entry):chantingBands.at(-1));
 function save(event) {
  event.preventDefault();
  if(submitted.current)return;
  submitted.current=true;
  const timing=time?{time}:{time:'',...periods[band]};
  if(entry){
   const {id:recordId,period:oldPeriod,before7:oldBefore,...record}=entry;
   update({['round:'+recordId]:{...record,count:Number(count),period:time?(time<'12:00'?'Morning':time<'17:00'?'Afternoon':'Evening'):'',before7:false,...timing}});
   notify('Chanting entry saved.');
  }else addRound(Number(count),date,0,undefined,timing);
  close();
 }
 return <Modal title={entry?'Correct entry':'Add chanting rounds'} description={dateLabel(date,prefs.language)} className="mobile-sheet" close={close} focusHeading>
  <form className="form" onSubmit={save}>
   <Field label="Rounds"><input type="number" inputMode="numeric" min="1" max="108" required value={count} onChange={event=>setCount(event.target.value)}/></Field>
   <Field label="Chanting period"><select value={band} disabled={Boolean(time)} onChange={event=>setBand(event.target.value)}>{chantingBands.map(value=><option key={value} value={value}>{t(value)}</option>)}</select></Field>
   <Field label="Exact chanting time" optional><input type="time" value={time} onChange={event=>setTime(event.target.value)}/></Field>
   <footer><button className="primary"><Plus size={16}/>{t(entry?'Save':'Add rounds')}</button></footer>
  </form>
 </Modal>;
}

export function DurationLog({kind,label,total,entry,date,docs,prefs,saveDay,update,notify,close}) {
 const t=useText();
 const [minutes,setMinutes]=useState(entry?.minutes??'');
 const [book,setBook]=useState(entry?.ref||(kind==='reading'&&entry?.title?'other':''));
 const [title,setTitle]=useState(entry?.title||'');
 const [speaker,setSpeaker]=useState(entry?.speaker||'');
 const [source,setSource]=useState(entry?.source||'');
 const [notes,setNotes]=useState(entry?.notes||'');
 const [time,setTime]=useState(entry?.time||'');
 const saved=useRef(false);
 const customBooks=list(docs,'book');
 const shelf=[...books.filter(book=>!customBooks.some(item=>item.id===book.id)),...customBooks];
 const day=doc(docs,'day',date);
 function save(amount) {
  if(saved.current||!Number.isInteger(amount)||amount<1||amount>1440)return;
  saved.current=true;
  const key=entry?.id||id();
  const selectedBook=shelf.find(item=>item.id===book);
  const record={...entry,date,minutes:amount,at:entry?.at||Date.now(),title:selectedBook?.title||title.trim(),notes:notes.trim(),time};
  delete record.id;
  if(kind==='reading')update({['session:'+key]:{...record,kind:'reading',ref:selectedBook?.id||''}});
  else if(kind==='seva')update({['seva:'+key]:{...record,title:record.title||'Seva',status:'Completed',scheduled:false}});
  else if(kind==='hearing') {
   const sessions=[...(day.hearingSessions||[]).filter(item=>item.id!==key),{...record,id:key,speaker:speaker.trim(),source:source.trim()}];
   saveDay(date,{...hearingChange(day,sessions),hearingStatus:''});
  } else saveDay(date,{[kind]:amount});
  close();notify('Activity updated.');
 }
 return <Modal title={entry?'Edit session':actionTitles[kind]||label} description={dateLabel(date,prefs.language)} className="mobile-sheet" close={close} focusHeading>
  <form className="form" onSubmit={event=>{event.preventDefault();save(Number(minutes));}}>
   {!entry&&Object.hasOwn(actionTitles,kind)&&<p className="session-total">{t('New session · {total} min already logged',{total:new Intl.NumberFormat(prefs.language).format(total)})}</p>}
   {kind==='reading'&&<Field label="Scripture" optional><select value={book} onChange={event=>setBook(event.target.value)}><option value="">{t('Choose a book')}</option>{shelf.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}<option value="other">{t('Other')}</option></select></Field>}
   {kind==='reading'&&book==='other'&&<Field label="Scripture name" optional><input value={title} maxLength={120} onChange={event=>setTitle(event.target.value)}/></Field>}
   {!entry&&<fieldset className="quick-duration"><legend>{t('Save a duration')}</legend><div className="quick-presets">{presets.map(value=><button type="button" className="secondary" key={value} onClick={()=>save(value)}>{new Intl.NumberFormat(prefs.language).format(value)} {t('min')}</button>)}</div></fieldset>}
   <Field label="Custom duration (minutes)" required={false}><input required type="number" inputMode="numeric" min="1" max="1440" value={minutes} onChange={event=>setMinutes(event.target.value)}/></Field>
   {Object.hasOwn(actionTitles,kind)&&<details className="setup-details"><summary>{t('Session details')}</summary><div className="form">
    {kind==='hearing'&&<><Field label="Lecture title" optional><input maxLength={120} value={title} onChange={event=>setTitle(event.target.value)}/></Field><Field label="Speaker" optional><input maxLength={100} value={speaker} onChange={event=>setSpeaker(event.target.value)}/></Field><Field label="Source" optional><input maxLength={160} value={source} onChange={event=>setSource(event.target.value)}/></Field></>}
    {kind==='seva'&&<Field label="Activity name" optional><input maxLength={120} value={title} onChange={event=>setTitle(event.target.value)}/></Field>}
    <Field label="Session time" optional><input type="time" value={time} onChange={event=>setTime(event.target.value)}/></Field>
    <Field label={kind==='reading'?'Chapter, verse, pages or notes':'Notes'} optional><textarea rows={2} maxLength={500} value={notes} onChange={event=>setNotes(event.target.value)}/></Field>
   </div></details>}
   <footer><button className="primary"><Check size={16}/>{t('Save activity')}</button></footer>
  </form>
 </Modal>;
}

export function recordLine(entry,lang) {
 return [entry.title,entry.speaker,entry.time&&formatTime(entry.time,lang)].filter(Boolean).join(' · ');
}

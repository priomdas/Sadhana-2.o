'use client';
import { useState } from 'react';
import { ArrowRight, CalendarDays, Check, Clock3, GraduationCap, Plus, Timer } from 'lucide-react';
import { attendanceStats, availableWindows, dateLabel, formatTime, id, list, minutesAt, num, shift, timeAt, weightedGpa } from './model.mjs';
import { scheduledEvents } from './personalization.mjs';
import { DateNav, Empty, Field, NewButton, PageTop, SectionNote, Tabs, download } from './ui';
import { dateField, field, minsField, notesField, RecordEditor, Records, Stats, titleField, useRemove } from './practice';
import TimetableImport from './timetable-import';

const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const weekdayOptions=days.map((day,i)=>[String(i),day]);
const timeField=field('time','Start time','time',{required:true});
const durationField=field('duration','Duration in minutes','number',{required:true,min:1,max:1440});
const categories=['Devotion','Study','Seva','Personal','Travel','Meal','Rest'];
const taskStates=['To do','In progress','Done'];
const priorityField=field('priority','Priority',null,{options:['Low','Normal','High']});
const attachments=field('attachment','Attachment','file',{accept:'application/pdf,image/jpeg,image/png,image/webp',wide:true});
const plannerGuides={Agenda:'plannerAgenda',Week:'plannerWeek','Japa plan':'plannerJapa'};
function eventsConflict(events,item) {
 const from=minutesAt(item.time);
 const finish=from+num(item.duration);
 return events.find(e=>(!item.id||e.id!==item.id)&&minutesAt(e.time)<finish&&minutesAt(e.time)+num(e.duration)>from);
}
export function Planner({docs,prefs,date,setDate,go,update,notify}) {
 const [tab,setTab]=useState('Agenda');
 const [entry,setEntry]=useState(null);
 const [drag,setDrag]=useState('');
 const [plan,setPlan]=useState(null);
 const events=scheduledEvents(docs,date);
 const remove=useRemove(update,notify,'event');
 const plans=list(docs,'japa-plan').filter(row=>row.date===date);
 const removePlan=useRemove(update,notify,'japa-plan');
 const scheduled=plans.reduce((n,v)=>n+num(v.rounds),0);
 const start=minutesAt(prefs.wake);
 const end=minutesAt(prefs.sleep);
 const windows=availableWindows(events,start,end,30);
 function save(values) {
  const next={...values,id:entry.id,recurring:values.repeat==='Daily'};
  const visible=scheduledEvents(docs,next.date);
  const conflict=eventsConflict(visible,next);
  if(conflict)throw new Error('This time overlaps with '+conflict.title+'. Choose another time.');
  if(minutesAt(next.time)+num(next.duration)>1440)throw new Error('This block ends after midnight. Split it across two dates.');
  update({['event:'+(entry.id||id())]:next});setEntry(null);notify('Routine saved.');
 }
 function drop(day) {
  const value=docs['event:'+drag];
  setDrag('');
  if(!value||value.recurring)return;
  const conflict=eventsConflict(scheduledEvents(docs,day),{...value,id:drag});
  if(conflict){notify('This block overlaps with '+conflict.title+'.');return;}
  update({['event:'+drag]:{...value,date:day}});notify('Routine rescheduled.');
 }
 return <div><PageTop eyebrow="Make room for practice" title="Routine Planner" copy="Bring classes, devotion, responsibilities, and rest together." action={<NewButton onClick={()=>setEntry({date,category:'Personal',duration:30,repeat:'Once'})}>Add time block</NewButton>}/>
 <div className="page-stack"><div className="row between"><Tabs value={tab} set={setTab} options={Object.keys(plannerGuides)}/><DateNav date={date} set={setDate} lang={prefs.language}/></div>
 <SectionNote guide={plannerGuides[tab]}/>
 {tab==='Agenda'&&<div className="split"><section className="panel form"><h2>Daily agenda</h2><ul className="record-list">{events.map(e=><li key={e.id}><div><strong>{e.title}</strong><small>{formatTime(e.time)} · {e.duration} min · {e.category}{e.id.startsWith('routine-')?' · Starter routine':''}</small></div><div className="row">{!e.id.startsWith('routine-')&&!e.class&&<><button className="secondary" onClick={()=>setEntry({...e,date,repeat:e.recurring?'Daily':'Once'})}>Edit</button><button className="secondary" onClick={()=>remove(e)}>Remove</button></>}</div></li>)}</ul>{!events.length&&<Empty title="Nothing scheduled for this day"/>}</section>
 <section className="panel form"><h2>Available time</h2><p className="muted">Open windows between your preferred wake-up time and bedtime.</p>{windows.length?windows.slice(0,6).map(w=><div className="row between" key={w.start}><span>{formatTime(timeAt(w.start))} – {formatTime(timeAt(w.end))}</span><button className="secondary" onClick={()=>setEntry({date,category:'Devotion',time:timeAt(w.start),duration:30,repeat:'Once'})}>Use this time</button></div>):<p>No 30-minute windows available.</p>}</section></div>}
 {tab==='Week'&&<div className="split">{Array.from({length:7},(_,i)=>shift(date,i)).map(key=><section className="panel form" key={key} onDragOver={e=>e.preventDefault()} onDrop={()=>drop(key)}><div className="row between"><h2>{dateLabel(key,prefs.language,{weekday:'short',month:'short',day:'numeric'})}</h2><button className="icon-btn" aria-label={'Add block for '+key} onClick={()=>setEntry({date:key,duration:30,repeat:'Once'})}><Plus size={16}/></button></div><ul className="record-list">{scheduledEvents(docs,key).map(e=><li draggable={!e.recurring&&!e.class} onDragStart={()=>setDrag(e.id)} key={e.id}><div><strong>{e.title}</strong><small>{formatTime(e.time)} · {e.duration} min</small></div>{!e.recurring&&!e.class&&<button className="secondary" onClick={()=>setEntry({...e,date:key,repeat:'Once'})}>Edit</button>}</li>)}</ul></section>)}</div>}
 {tab==='Japa plan'&&<section className="panel form"><div className="row between"><div><h2>Distribute your rounds</h2><p className="muted">{scheduled} planned of {prefs.goal} committed rounds. {Math.max(0,prefs.goal-scheduled)} still to plan.</p></div><NewButton onClick={()=>setPlan({date,rounds:Math.max(1,prefs.goal-scheduled),time:windows[0]?timeAt(windows[0].start):prefs.wake})}>Plan a session</NewButton></div><Records items={plans} edit={setPlan} remove={removePlan} render={p=><div><strong>{p.title}</strong><small>{formatTime(p.time)} · {p.rounds} rounds · about {p.rounds*7} min</small></div>}/><button className="secondary" onClick={()=>go('japa')}>Open Japa Tracker <ArrowRight size={15}/></button></section>}</div>
 {entry&&<RecordEditor title={entry.id?'Edit time block':'Add time block'} entry={entry} close={()=>setEntry(null)} fields={[titleField,dateField,timeField,durationField,field('category','Category',null,{options:categories,required:true}),field('repeat','Repeat',null,{options:['Once','Daily'],required:true}),notesField]} save={save}/>}
 {plan&&<RecordEditor title="Plan Japa session" entry={plan} close={()=>setPlan(null)} fields={[titleField,dateField,timeField,field('rounds','Target rounds','number',{required:true,min:1,max:108})]} save={v=>{const conflict=eventsConflict(scheduledEvents(docs,v.date),{...v,duration:v.rounds*7});if(conflict)throw new Error('This estimated session overlaps with '+conflict.title+'.');update({['japa-plan:'+(plan.id||id())]:v});setPlan(null);notify('Japa session planned.');}}/>}</div>;
}

const academic=[
 ['subjects','Subjects'],['timetable','Class timetable'],['attendance','Attendance'],['assignments','Assignments'],['exams','Examinations'],['sessions','Study planner'],['notes','Notes'],['grades','GPA tracker'],['skills','Career and skills'],
];
const tabLabels=Object.fromEntries(academic);
const required={required:true};
function academicFields(kind,subjects,prefs) {
 const subject=field('subject','Subject',null,{options:subjects.map(s=>[s.id,s.title]),required:['timetable','attendance'].includes(kind)});
 const status=field('status','Status',null,{options:taskStates,required:true});
 const numeric=(key,label,max)=>field(key,label,'number',{min:0,max,step:.01,required:true});
 switch(kind) {
 case 'subjects':return [titleField,field('code','Course code'),field('teacher','Teacher'),field('semester','Semester'),field('academicYear','Academic year'),numeric('credits','Credits',30),field('color','Subject color','color'),notesField];
 case 'timetable':return [titleField,subject,field('weekday','Weekday',null,{options:weekdayOptions,required:true}),timeField,durationField,field('room','Classroom'),notesField];
 case 'attendance':return [subject,dateField,field('status','Attendance',null,{options:['Present','Absent','Cancelled','Excused'],required:true}),notesField];
 case 'assignments':return [titleField,subject,{...dateField,label:'Deadline'},priorityField,status,field('topics','Subtasks, one per line','textarea'),attachments,notesField];
 case 'exams':return [titleField,subject,{...dateField,label:'Exam date'},field('time','Exam time','time'),priorityField,field('topics','Syllabus / revision topics, one per line','textarea'),notesField];
 case 'sessions':return [titleField,subject,dateField,minsField,field('topic','Topic'),field('rating','Self-assessment',null,{options:['Needs practice','Making progress','Confident']}),notesField];
 case 'notes':return [titleField,subject,field('tags','Tags'),field('body','Notes','textarea'),attachments,field('status','Visibility',null,{options:['Active','Bookmarked','Archived']})];
 case 'grades':return [titleField,subject,field('semester','Semester','text',required),numeric('credits','Credits',30),numeric('points','Grade points',prefs.gpaScale||4)];
 case 'skills':return [titleField,field('type','Goal type',null,{options:['Skill','Course','Internship','Milestone']}),dateField,status,notesField];
 default:return [titleField];
 }
}
export function Study({docs,prefs,today,update,notify,go,open,savePrefs}) {
 const [tab,setTab]=useState('Overview');
 const [view,setView]=useState('List');
 const [entry,setEntry]=useState(null);
 const [filter,setFilter]=useState('');
 const [drag,setDrag]=useState('');
 const [importing,setImporting]=useState(false);
 const subjects=list(docs,'subjects');
 const sessions=list(docs,'session').filter(item=>item.kind==='study');
 const dateOrder=(a,b)=>(a.date||'').localeCompare(b.date||'');
 const assignments=list(docs,'assignments').sort(dateOrder);
 const exams=list(docs,'exams').sort(dateOrder);
 const nextExam=exams.find(e=>e.date>=today);
 const logs=list(docs,'attendance');
 const a=attendanceStats(logs,prefs.attendance);
 const grades=list(docs,'grades');
 const gpa=weightedGpa(grades);
 const prefix=tab==='sessions'?'session':tab;
 const edit=(item)=>setEntry(item);
 const remove=useRemove(update,notify,prefix);
 const defaultEntry={date:today,status:tab==='attendance'?'Present':tab==='notes'?'Active':'To do',duration:50,minutes:25,priority:'Normal',credits:3,weekday:'1',color:'#6656ae'};
 const rows=(tab==='sessions'?sessions:tab==='assignments'?assignments:tab==='exams'?exams:list(docs,tab)).filter(r=>[r.title,r.tags,r.body,r.status,subjects.find(s=>s.id===r.subject)?.title].join(' ').toLowerCase().includes(filter.toLowerCase()));
 const focus=()=>{go('focus');open({focus:'study'});};
 function save(v) {
  if(tab==='timetable'&&eventsConflict(list(docs,'timetable').filter(e=>e.weekday===v.weekday),{...v,id:entry.id}))throw new Error('This class overlaps an existing class.');
  const attendanceKey=tab==='attendance'?v.subject+'-'+v.date:null;
  const key=prefix+':'+(attendanceKey||entry.id||id());
  const record={...v};
  if(tab==='sessions')Object.assign(record,{kind:'study',ref:v.subject});
  if(tab==='assignments')record.completedAt=v.status==='Done'?(entry.completedAt||today):null;
  const changes={[key]:record};
  if(attendanceKey&&entry.id&&entry.id!==attendanceKey)changes[prefix+':'+entry.id]=null;
  update(changes);setEntry(null);notify((tabLabels[tab]||'Record')+' saved.');
 }
 function setStatus(item,status) {update({[tab+':'+item.id]:{...item,status,completedAt:status==='Done'?today:null}});notify('Status updated.');}
 function record(item) {
  const subject=subjects.find(x=>x.id===item.subject)?.title;
  const topics=(item.topics||'').split('\n').map(t=>t.trim()).filter(Boolean);
  const done=item.done||[];
  return <div><strong>{item.title||subject||'Class record'}</strong><small>{[tab==='timetable'?days[num(item.weekday)]+' · '+formatTime(item.time)+' · '+item.duration+' min':null,item.room,item.date,subject&&item.title?subject:null,item.status,item.minutes?item.minutes+' min':null,item.points!==undefined?item.points+' grade points · '+item.credits+' credits':null,item.tags].filter(Boolean).join(' · ')}</small>
  {tab==='exams'&&item.date>=today&&<small>{Math.round((Date.parse(item.date)-Date.parse(today))/86400000)} days until exam</small>}
  {item.body&&<p>{item.body}</p>}{item.attachment&&<button className="clean-link" onClick={async()=>{const b=await fetch(item.attachment);const bytes=await b.arrayBuffer();download(item.attachmentName||'attachment',b.headers.get('Content-Type')||'application/octet-stream',bytes);}}>Download {item.attachmentName||'attachment'}</button>}
  {topics.length>0&&<details><summary>{done.filter(x=>topics.includes(x)).length} / {topics.length} topics checked</summary>{topics.map((topic,i)=><label className="topic-check" key={i}><input type="checkbox" checked={done.includes(topic)} onChange={e=>update({[prefix+':'+item.id]:{...item,done:e.target.checked?[...done,topic]:done.filter(t=>t!==topic)}})}/> {topic}</label>)}</details>}
  {tab==='assignments'&&item.status!=='Done'&&<button className="clean-link" onClick={()=>setStatus(item,'Done')}><Check size={14}/>Mark done</button>}</div>;
 }
 return <div><PageTop eyebrow="Student Devotee Edition" title="Study Hub" copy="Balance Your Education. Nurture Your Devotion." action={<button className="primary" onClick={focus}><Timer size={16}/>Start study focus</button>}/>
 <div className="study-tabs"><Tabs value={tab} set={value=>{setTab(value);setFilter('');setView('List');}} options={['Overview',...academic]} label="Study Hub views"/></div>
 <SectionNote guide={tab==='Overview'?'studyOverview':tab}/>
 <div className={'page-stack '+(tab==='Overview'?'study-overview':'study-records')}>{tab==='Overview'?<>
 <Stats items={[[ 'Today’s study',sessions.filter(s=>s.date===today).reduce((n,s)=>n+num(s.minutes),0)+' min','Goal '+prefs.study+' min'],['Pending assignments',assignments.filter(x=>x.status!=='Done').length],['Attendance',a.percent===null?'—':a.percent+'%'],['CGPA',gpa===null?'—':gpa.toFixed(2)]]}/>
 <div className="split"><section className="panel form"><h2>{prefs.mode==='Exam Emergency'?'Exam Emergency':'Next examination'}</h2>{nextExam?<><strong>{nextExam.title}</strong><p className="study-due">{dateLabel(nextExam.date,prefs.language)} · {Math.round((Date.parse(nextExam.date)-Date.parse(today))/86400000)} days away</p><button className="secondary" onClick={()=>setTab('exams')}>Review syllabus</button></>:<Empty title="No upcoming exams" description="Add an exam to track its date and syllabus." button={<button className="secondary" onClick={()=>setTab('exams')}>Open examinations</button>}/>}</section><section className="panel form"><h2>Upcoming work</h2><Records items={assignments.filter(x=>x.status!=='Done').slice(0,4)} empty="You’re caught up" description="Open Assignments to see past work or add a task." render={item=><div><strong>{item.title}</strong><small>{item.date<today?'Overdue · ':''}{dateLabel(item.date,prefs.language)}</small></div>}/><button className="secondary" onClick={()=>setTab('assignments')}>Open assignments</button></section></div>
 </>:<section className="panel form"><div className="row between"><h2>{tabLabels[tab]}</h2><div className="row">{tab==='timetable'&&<button className="secondary" onClick={()=>setImporting(true)}>Import timetable</button>}<NewButton onClick={()=>setEntry(defaultEntry)}>Add record</NewButton></div></div>
 <div className="row between"><input type="search" className="search-field" aria-label="Filter records" placeholder="Filter records" value={filter} onChange={e=>setFilter(e.target.value)}/>{['assignments','timetable'].includes(tab)&&<Tabs value={view} set={setView} options={tab==='assignments'?['List','Kanban','Calendar']:['List','Week']}/>}</div>
 {tab==='attendance'&&<><Stats items={[[ 'Present',a.present+' / '+a.total],['Attendance',a.percent===null?'—':a.percent+'%'],['Classes needed for '+prefs.attendance+'%',a.recovery]]}/><div className="row">{subjects.map(s=>{const m=attendanceStats(logs.filter(x=>x.subject===s.id),prefs.attendance);return <span className="badge" key={s.id}>{s.title} · {m.percent===null?'—':m.percent+'%'}</span>;})}</div></>}
 {tab==='grades'&&<><Stats items={[[ 'CGPA',gpa===null?'—':gpa.toFixed(2)],...Array.from(new Set(grades.map(r=>r.semester))).map(semester=>[semester,weightedGpa(grades.filter(r=>r.semester===semester))?.toFixed(2)||'—'])]}/><form className="row" onSubmit={e=>{e.preventDefault();const values=new FormData(e.currentTarget);savePrefs({gpaScale:num(values.get('scale')),gpaTarget:num(values.get('target'))});notify('Grading preferences saved.');}}><Field label="Grade-point scale"><input name="scale" type="number" min={1} max={100} step=".01" defaultValue={prefs.gpaScale||4}/></Field><Field label="Target GPA"><input name="target" type="number" min={0} max={100} step=".01" defaultValue={prefs.gpaTarget||0}/></Field><button className="secondary">Save grading preferences</button></form></>}
 {view==='Kanban'?<div className="split three">{taskStates.map(status=><div className="panel form" key={status} onDragOver={e=>e.preventDefault()} onDrop={()=>{const item=rows.find(r=>r.id===drag);if(item)setStatus(item,status);setDrag('');}}><h3>{status}</h3>{rows.filter(r=>r.status===status).map(item=><div draggable className="panel form" onDragStart={()=>setDrag(item.id)} key={item.id}>{record(item)}<button className="secondary" onClick={()=>edit(item)}>Edit task</button></div>)}</div>)}</div>:
 view==='Week'||view==='Calendar'?<div className="split">{(view==='Week'?days:Array.from(new Set(rows.map(r=>r.date))).sort()).map((label,index)=><section className="panel form" key={label}><h3>{label}</h3><Records items={rows.filter(r=>view==='Week'?num(r.weekday)===index:r.date===label)} render={record} edit={edit} remove={remove}/></section>)}</div>:
 <Records items={rows} render={record} edit={edit} remove={remove}/>}</section>}</div>
 {entry&&<RecordEditor title={entry.id?'Edit record':'Add '+tabLabels[tab].toLowerCase()+' record'} entry={entry} fields={academicFields(tab,subjects,prefs)} close={()=>setEntry(null)} save={save}/>}
 {importing&&<TimetableImport subjects={subjects} close={()=>setImporting(false)} save={values=>{
  const current=list(docs,'timetable');
  const updates={};
  for(const value of values) {
   const overlap=eventsConflict(current.filter(row=>row.weekday===value.weekday),value);
   if(overlap)throw new Error(value.title+' overlaps with '+overlap.title+'.');
   if(minutesAt(value.time)+num(value.duration)>1440)throw new Error(value.title+' ends after midnight.');
   current.push(value);
   updates['timetable:'+id()]={...value,title:value.title.trim()};
  }
  update(updates);setImporting(false);notify(values.length+' timetable classes imported.');
 }}/>}</div>;
}


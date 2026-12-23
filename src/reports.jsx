'use client';
import {ReportButton} from './smart-builder';
import {calendarEvents,onDate,upcomingEvents} from './calendar-events.mjs';
import {dayKey,tracking,studyVisible} from './model.mjs';
import {AcademicSummary} from './academic';
import { PersonalDigital } from './digital-report';
import { PeriodTotals } from './basic-analysis';
import { chantingBand, chantingBands, essentialReport } from './essential-model.mjs';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, Download, Upload, Plus, Flame, Printer, Trophy } from 'lucide-react';
import { dateLabel, formatTime, id, list, num, range, shift, streak, practiceOn, totalDates } from './model.mjs';
import { Empty, ErrorMessage, Field, Lotus, Modal, NewButton, PageTop, Tabs, download, useText } from './ui';
import { calendarCities, importVaishnavaCalendar } from './vaishnava-calendar.mjs';
import { activityMetrics } from './personalization.mjs';
import { dateField, field, minsField, notesField, RecordEditor, Records, Stats, titleField, useRemove } from './practice';
export function report(docs,prefs,from,to,today=to,period=essentialReport(docs,prefs,from,to,today)) {
 const rows=period.rows.map(row=>{
  return {...row,rest:row.day.rest,recorded:row.logged||row.study>0,
   morning:row.rounds.filter(x=>chantingBands.slice(0,2).includes(chantingBand(x))).reduce((n,x)=>n+x.count,0),
   chanting:row.rounds.reduce((n,x)=>n+num(x.duration)*x.count,0)/60000};
 });
 return {...summarizePractice(rows),eligible:period.eligible,goals:period.goals};
}
export function summarizePractice(rows) {
 const total=fn=>rows.reduce((n,r)=>n+fn(r),0);
 return {rows,rounds:total(r=>r.count),chanting:total(r=>r.chanting),morning:total(r=>r.morning),reading:total(r=>r.reading),seva:total(r=>r.seva),study:total(r=>r.study),hearing:total(r=>r.hearing),goals:total(r=>Number(r.completed)),arati:total(r=>Number(r.arati)),recorded:total(r=>Number(r.recorded)),eligible:total(r=>Number(Boolean(r.count&&r.target&&!r.rest)))};
}
const levels=[
 ['No record',''],['Recorded','·'],['Partial','◐'],['Goal reached','✓'],['Rest','–'],
];
function chartKeyDown(event, columns) {
 const keys={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns};
 if(!(event.key in keys)&&event.key!=='Home'&&event.key!=='End')return;
 const buttons=[...event.currentTarget.querySelectorAll('button')];
 const index=buttons.indexOf(document.activeElement);
 if(index<0)return;
 event.preventDefault();
 const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:
  Math.max(0,Math.min(buttons.length-1,index+keys[event.key]));
 buttons[next]?.focus();
}
function Heatmap({rows,prefs,inspect}) {
 const [focus,setFocus]=useState('');
 const active=rows.some(row=>row.date===focus)?focus:rows.at(-1)?.date;
 return <><ul className="heatmap-key" aria-label="Calendar key">{levels.map(([name,mark])=><li key={name}><span data-level={name} aria-hidden="true">{mark}</span>{name}</li>)}</ul>
  <div className="heatmap" role="group" aria-label="Daily activity calendar" onKeyDown={event=>chartKeyDown(event,getComputedStyle(event.currentTarget).gridTemplateColumns.split(' ').length)}>{rows.map(r=>{
   const level=r.day.rest?'Rest':r.completed?'Goal reached':r.count&&r.target?'Partial':r.recorded?'Recorded':'No record';
   const label=dateLabel(r.date,prefs.language)+' · '+level+(r.count?' · '+r.count+' '+(r.count===1?'round':'rounds'):'');
   return <button data-level={level} key={r.date} aria-label={label} title={label} tabIndex={r.date===active?0:-1} onFocus={()=>setFocus(r.date)} onClick={()=>inspect(r.date)}><span>{Number(r.date.slice(-2))}</span><small aria-hidden="true">{levels.find(([name])=>name===level)?.[1]}</small></button>;
  })}</div></>;
}
export function ActivityChart({rows,metric,inspect,lang}) {
 const t=useText();
 const [focus,setFocus]=useState('');
 const active=rows.some(row=>row.date===focus)?focus:rows.at(-1)?.date;
 const top=Math.max(0,...rows.map(row=>num(row[metric])));
 const step=Math.max(1,Math.ceil(top/4));
 const cap=step*4;
 if(!rows.length)return <Empty title="Choose a date range to view activity"/>;
 return <div className="activity-plot">
  <div className="plot-scale" aria-hidden="true">{[4,3,2,1,0].map(i=><span key={i}>{Math.round(i*step*10)/10}</span>)}</div>
  <div className="plot-scroll" role="group" aria-label="Daily activity chart" onKeyDown={event=>chartKeyDown(event,1)}>
   <div className="plot-grid" style={{'--plot-width':rows.length*44+'px'}}>
   {rows.map((row,index)=>{
    const value=num(row[metric]);
    const short=dateLabel(row.date,lang,rows.length<=7?{weekday:'short'}:{month:'short',day:'numeric'});
    const showLabel=rows.length<=7||index%7===0||index===rows.length-1;
    const missing=metric==='count'?!value&&row.japaLogged!==true:!value&&row.recorded===false;
    const label=(showLabel?short+' · ':'')+row.date+' · '+(missing?t('No record'):value);
    return <button key={row.date} className="plot-day" data-missing={missing} aria-label={label} title={label} tabIndex={row.date===active?0:-1} data-last={index===rows.length-1} onFocus={()=>setFocus(row.date)} onClick={()=>inspect(row.date)}>
     <span className="plot-track"><span data-empty={!value} style={{height:value/cap*100+'%'}}/></span>
     <span aria-hidden="true" className="plot-label">{showLabel?short:'\u00a0'}</span>
    </button>;
   })}
   </div>
  </div>
  {!top&&<p className="plot-empty">No activity recorded for this metric in this period.</p>}
 </div>;
}
export function Analytics({user,docs,prefs,today,setDate,go,update}) {
 const [period,setPeriod]=useState('Weekly');
 const [from,setFrom]=useState('');
 const [to,setTo]=useState('');
 const [selectedMetric,setMetric]=useState('');
 const hasStudy=studyVisible(prefs);
 const requested=selectedMetric||'count';
 const metric=!hasStudy&&requested==='study'?'count':requested;
 const t=useText();
 const lengths={Daily:1,Weekly:7,Monthly:30,Quarterly:90,Yearly:365};
 const start=period==='Custom'?(from||shift(today,-6)):shift(today,1-lengths[period]);
 const end=period==='Custom'?(to||today):today;
 const essential=essentialReport(docs,prefs,start,end,today);
 const r=report(docs,prefs,start,end,today,essential);
 const previous=report(docs,prefs,shift(start,-r.rows.length),shift(start,-1),today);
 const look=date=>{setDate(date);go('daily');};
 const rate=r.eligible?Math.round(r.goals*100/r.eligible):0;
 const exportCsv=()=>{
  const lines=r.rows.map(row=>[row.date,row.japaLogged?row.count:null,row.target,row.reading||null,row.seva||null,row.day.arati?Number(row.arati):null,row.hearing||null,...(hasStudy?[row.study||null]:[])].join(','));
  download('sadhana-'+start+'-to-'+end+'.csv','text/csv','Date,Rounds,Target,Reading minutes,Seva minutes,Arati attended,Hearing minutes'+(hasStudy?',Study minutes':'')+'\n'+lines.join('\n'));
 };
 return <div className="v3-essential expanded-analysis"><PageTop eyebrow="Your rhythm over time" title="Analytics" guide="analytics" action={<div className="row no-print"><ReportButton {...{user,docs,prefs,today,update}}/><button className="secondary" onClick={exportCsv}><Download size={15}/>CSV</button><button className="primary" onClick={()=>window.print()}><Printer size={15}/>{t('Print / PDF')}</button></div>}/>
 <div className="page-stack analytics-layout"><section className="report-toolbar form"><Tabs value={period} set={setPeriod} options={['Daily','Weekly','Monthly','Quarterly','Yearly','Custom']} label="Reporting period"/>
 {period==='Custom'&&<div className="field-grid"><Field label="Start date"><input type="date" max={end} value={start} onChange={e=>setFrom(e.target.value)}/></Field><Field label="End date"><input type="date" min={start} max={shift(start,365)} value={end} onChange={e=>setTo(e.target.value)}/></Field></div>}
 <p className="muted">{dateLabel(start,prefs.language)} – {dateLabel(end,prefs.language)}</p></section>
 <PeriodTotals report={essential} language={prefs.language} includeRest/>
 {tracking(prefs)&&<AcademicSummary rows={essential.rows} goal={prefs.academicGoal} lang={prefs.language}/>}
 <PersonalDigital user={user.id} lang={prefs.language} from={start} to={end}/>
 <details className="v3-panel report-breakdown"><summary>{t('Detailed statistics')}</summary><Stats items={[[ 'Chanting rounds',r.rounds,essential.japaDays?(r.rounds/essential.japaDays).toFixed(1)+' '+t('Average per recorded Japa day'):t('No record')],['Goal completion',r.eligible?rate+'%':'—',t('Only days with a Japa entry and known goal count. Rest days are excluded.')],['Morning rounds',r.morning,Math.round(r.chanting)+' min chanting'],['Mangal Arati',r.arati,'days attended'],['Grantha reading',Math.round(r.reading)+' min'],['Seva',Math.round(r.seva)+' min'],['Lecture hearing',Math.round(r.hearing)+' min'],['Records entered',r.recorded+' days']]}/></details>
 <section className="panel form"><div className="row between"><h2>{t('Daily activity')}</h2><Field label="Chart metric"><select value={metric} onChange={e=>setMetric(e.target.value)}>{Object.entries(activityMetrics).filter(([key])=>key!=='study'||hasStudy).map(([key,label])=><option key={key} value={key}>{t(label)}</option>)}</select></Field></div><ActivityChart rows={r.rows} metric={metric} inspect={look} lang={prefs.language}/></section>
 <section className="panel form"><h2>{t('Activity calendar')}</h2>{r.rows.length?<Heatmap rows={r.rows} prefs={prefs} inspect={look}/>:<Empty title="Choose a date range"/>}</section>
 <section className="panel form"><h2>{t('Insights')}</h2><p>{r.eligible?t('Japa goal reached on {done} of {total} recorded goal days.',{done:r.goals,total:r.eligible}):t('Only days with a Japa entry and known goal count. Rest days are excluded.')}</p>{r.recorded>0&&<p>{t('{now} rounds this period · {previous} in the previous period',{now:r.rounds,previous:previous.rounds})}</p>}</section>
 </div></div>;
}
function imageCard(title,value,year) {
 const canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1080;
 const context=canvas.getContext('2d');
 context.fillStyle='#173d32';context.fillRect(0,0,1080,1080);
 context.strokeStyle='#d4a24c';context.lineWidth=3;context.strokeRect(45,45,990,990);
 context.textAlign='center';context.fillStyle='#e8be72';context.font='500 31px Georgia';context.fillText('SADHANA · '+year,540,225);
 context.fillStyle='#fff9ee';context.font='70px Georgia';context.fillText(title,540,422,930);
 context.fillStyle='#e8be72';context.font='130px Georgia';context.fillText(value,540,640,900);
 const link=document.createElement('a');link.href=canvas.toDataURL('image/png');link.download='sadhana-'+year+'.png';link.click();
}
export function Journey({docs,prefs,today,go}) {
 const thisYear=Number(today.slice(0,4));
 const [yearValue,setYear]=useState(null);
 const [slide,setSlide]=useState(0);
 const [auto,setAuto]=useState(false);
 const [story,setStory]=useState(false);
 const [academic,setAcademic]=useState(false);
 const year=yearValue||thisYear;
 const r=report(docs,prefs,year+'-01-01',year===thisYear?today:year+'-12-31',today);
 const slideItems=[['Chanting rounds',r.rounds],['Grantha reading',Math.round(r.reading)+' min'],['Devotional service',Math.round(r.seva)+' min'],['Arati attendance',r.arati+' days'],['Lecture hearing',Math.round(r.hearing)+' min']];
 if(academic)slideItems.push(['Study sessions',Math.round(r.study)+' min'],['Assignments completed',list(docs,'assignments').filter(a=>a.status==='Done'&&a.completedAt?.startsWith(String(year))).length],['Examinations tracked',list(docs,'exams').filter(a=>a.date.startsWith(String(year))).length]);
 const current=slide%slideItems.length;
 useEffect(()=>{if(!story||!auto)return;const timer=setInterval(()=>setSlide(i=>(i+1)%slideItems.length),4500);return ()=>clearInterval(timer);},[auto,story,slideItems.length]);
 const milestones=list(docs,'award').filter(a=>a.date.startsWith(String(year))).sort((a,b)=>b.date.localeCompare(a.date));
 return <div><PageTop eyebrow="Your devotional timeline" title="My Bhakti Journey" guide="journey" action={<Field label="Report year"><select value={year} onChange={e=>{setYear(num(e.target.value));setSlide(0);}}>{range(10).map(i=><option key={i}>{thisYear-i}</option>)}</select></Field>}/>
 <div className="page-stack">{story?<section className={'panel story'+(prefs.motion?' celebrate':'')} key={current}><Lotus size={49}/><div className="eyebrow">{academic?'My Life, My Bhakti':'My Year of Bhakti'} · {year}</div><h2>{slideItems[current][0]}</h2><strong>{slideItems[current][1]}</strong><p>{current+1} of {slideItems.length}</p><div className="row"><button className="secondary" aria-label="Previous story" onClick={()=>setSlide((current+slideItems.length-1)%slideItems.length)}><ArrowLeft size={16}/></button><button className="secondary" onClick={()=>imageCard(...slideItems[current],year)}>Save image</button><button className="secondary" aria-label="Next story" onClick={()=>setSlide((current+1)%slideItems.length)}><ArrowRight size={16}/></button></div></section>:<section className="panel story"><Lotus size={50}/><h2>My Year of Bhakti</h2><p>{r.recorded} recorded days in {year}</p><button className="hero-button" onClick={()=>{setSlide(0);setStory(true);}}>Start annual story <ArrowRight size={16}/></button></section>}
 <div className="row no-print">{prefs.enabledModules?.study&&<label><input type="checkbox" checked={academic} onChange={e=>{setAcademic(e.target.checked);setSlide(0);}}/> Include academic activity</label>}{story&&<label><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/> Auto-play</label>}<button className="secondary" onClick={()=>window.print()}><Printer size={15}/>Print / PDF</button></div>
 <Stats items={slideItems}/><section className="panel form"><h2>Milestones</h2><Records items={milestones} render={item=><div><strong>{item.name}</strong><small>{dateLabel(item.date,prefs.language)}</small></div>} empty="Milestones appear as you reach them"/></section></div></div>;
}
export function Achievements({docs,prefs,today}) {
 const roundCount=list(docs,'round').reduce((n,r)=>n+num(r.count),0);
 const readCount=list(docs,'session').filter(r=>r.kind==='reading').length;
 const award=list(docs,'award');
 const items=[['First Step','Record your first chanting round',Math.min(roundCount,1),1,Lotus],['Japa Milestone','Reach your daily chanting goal',award.length?1:0,1,Trophy],['Dedicated Japa','Record 108 chanting rounds',Math.min(roundCount,108),108,Lotus],['Daily Reader','Log your first reading session',Math.min(readCount,1),1,BookOpen],['Knowledge Seeker','Log 10 reading sessions',Math.min(readCount,10),10,Bookmark],['Seven-Day Consistency','Reach your goal on 7 consecutive days',Math.min(streak(docs,today,prefs),7),7,Flame]];
 return <div><PageTop eyebrow="Personal milestones" title="Achievements" guide="achievements"/><div className="achievements-grid">{items.map(([title,description,value,goal,Icon])=><section className="panel achievement" data-earned={value===goal} key={title}>
  <span className="achievement-mark"><Icon size={25} aria-hidden="true"/></span><h2>{title}</h2><p className="muted">{description}</p>
  <div className="achievement-progress"><progress value={value} max={goal} aria-label={title+' progress'}/><small>{value===goal?'Earned':value+' of '+goal}</small></div>
 </section>)}</div></div>;
}
export function Calendar({docs,prefs,today,date,setDate,update,notify,go,experience}) {
 const t=useText();
 const simple=experience?.mode==='simple';
 const [month,setMonth]=useState('');
 const [entry,setEntry]=useState(null);
 const [filter,setFilter]=useState('All events');
 const [showImport,setShowImport]=useState(false);
 const [importError,setImportError]=useState('');
 const [importing,setImporting]=useState(false);
 const [loadingCity,setLoadingCity]=useState('');
 const [cityError,setCityError]=useState('');
 const source=docs['vaishnava:active'];
 const current=month||date.slice(0,7);
 const first=current+'-01';
 const day=new Date(first+'T12:00:00Z');
 const offset=day.getUTCDay();
 const next=new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+1,1,12)).toISOString().slice(0,10);
 const days=totalDates(first,shift(next,-1),31);
 const entries=list(docs,'calendar');
 const visible=entries.filter(x=>filter==='All events'||x.type===filter);
 const selectedCity=calendarCities.find(item=>source&&item.city.toLowerCase()===source.city.toLowerCase()&&item.zone===source.zone);
 const calendarYears=list(docs,'vaishnava-year').filter(item=>source&&item.city.toLowerCase()===source.city.toLowerCase()&&item.zone===source.zone);
 const yearsByDate=new Map(calendarYears.filter(item=>!item.id.includes('_')).map(item=>[item.id,item.events]));
 for(const item of calendarYears.filter(item=>item.id.startsWith(selectedCity?.id+'_'))){
  yearsByDate.set(item.id.slice(-4),item.events);
 }
 const importedEvents=[...(source?.events||[]).filter(item=>!yearsByDate.has(item.date.slice(0,4))),...[...yearsByDate.values()].flat()];
 const [agenda,setAgenda]=useState(false);
 let localToday=today;
 if(source?.zone){try{localToday=dayKey(Date.now(),source.zone)}catch{/* Retain the workspace date for unsupported legacy zones. */}}
 const allEvents=calendarEvents(importedEvents);
 const festivals=filter==='Personal'?[]:allEvents;
 const upcoming=upcomingEvents(allEvents,localToday);
 const nextFast=upcoming.find(item=>/ekadashi/i.test(item.category||item.title));
 const fastBreak=nextFast&&upcoming.find(item=>/parana/i.test(item.category||item.title)&&item.date>=nextFast.date&&item.date<=shift(nextFast.date,2));
 const soon=agenda?upcoming:upcoming.filter((e,i)=>i<3||e.through||e===nextFast||e===fastBreak);
 const selected=festivals.filter(e=>onDate(e,date));
 const personal=visible.filter(e=>e.date===date);
 const lang=prefs.language;
 const n=v=>v.toLocaleString(lang);
 const short=d=>dateLabel(d,lang,{month:'short',day:'numeric'});
 const title=e=>e.through?t(e.title):e.title;
 const dates=e=>e.through?short(e.date)+' – '+dateLabel(e.through,lang):dateLabel(e.date,lang);
 const symbol=e=>e.through?'━':e.category==='Ekadashi'?'◐':'✦';
 function selectDay(d){setDate(d);setMonth(d.slice(0,7));setAgenda(false)}
 const practice=practiceOn(docs,date,prefs,today);
 const remove=useRemove(update,notify,'calendar');
 function move(value){selectDay(new Date(Date.UTC(day.getUTCFullYear(),day.getUTCMonth()+value,1,12)).toISOString().slice(0,7)+"-01");}
 function saveCalendar(city,zone,years) {
  const sameCity=source?.city.toLowerCase()===city.toLowerCase()&&source?.zone===zone;
  const location=calendarCities.find(item=>item.city.toLowerCase()===city.toLowerCase()&&item.zone===zone);
  const changes={'vaishnava:active':{city,zone,events:sameCity?source.events:[]}};
  for(const {year,events} of years){
   const key=location?location.id+'_'+year:year;
   changes['vaishnava-year:'+key]={city,zone,events};
  }
  update(changes);
  const events=years.flatMap(item=>item.events);
  const focus=events.find(item=>item.date>=today)||events.at(-1);
  selectDay(focus.date);setFilter('All events');
 }
 async function loadCity(id) {
  if(!id||loadingCity)return;
  setLoadingCity(id);setCityError('');
  try {
   const response=await fetch('/api/vaishnava-calendar?city='+encodeURIComponent(id));
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||'Could not load the calendar.');
   saveCalendar(result.city,result.zone,result.years);
   if(result.partial)setCityError('One year could not be refreshed. Previously saved dates are still available.');
   notify('Vaishnava calendar loaded.');
  } catch(error){setCityError(error.message);}
  finally{setLoadingCity('');}
 }
 async function importCalendar(event) {
  event.preventDefault();
  const values=new FormData(event.currentTarget);
  const file=values.get('calendar');
  setImportError('');
  setImporting(true);
  try {
   if(!file?.size||file.size>2_000_000)throw new Error('Choose an iCalendar file under 2 MB.');
   const city=values.get('city').trim();
   const zone=values.get('zone').trim();
   if(!city||!zone)throw new Error('Enter the city and time zone used in the calendar export.');
   const events=importVaishnavaCalendar(await file.text(),zone);
   const years=Object.entries(Object.groupBy(events,item=>item.date.slice(0,4))).map(([year,annualEvents])=>({year,events:annualEvents}));
   saveCalendar(city,zone,years);
   setShowImport(false);
   notify('Vaishnava calendar imported.');
  } catch(error){setImportError(error instanceof RangeError?'Enter a valid time zone, such as Asia/Dhaka.':error.message);}
  finally{setImporting(false);}
 }
 return <div className={'sacred-calendar page-stack '+(simple?'v3-essential v3-calendar':'')}><PageTop title="Vaishnava Calendar" guide="calendar" action={<div className="row"><button className="icon-btn" aria-label={t('Import Vaishnava calendar')} title={t('Import Vaishnava calendar')} onClick={()=>{setImportError('');setShowImport(true);}}><Upload size={17}/></button><button className="primary" aria-label={t('Add event')} title={t('Add event')} onClick={()=>setEntry({date,type:'Personal'})}><Plus size={18}/></button></div>}/>
 <section className="calendar-location">
  <div className="row"><Field label="Vaishnava calendar city"><select value={loadingCity||selectedCity?.id||''} disabled={Boolean(loadingCity)} onChange={event=>loadCity(event.target.value)}>
   <option value="" disabled>{t('Choose a city')}</option>{calendarCities.map(city=><option key={city.id} value={city.id}>{city.city}</option>)}
  </select></Field>{selectedCity&&<button className="secondary" disabled={Boolean(loadingCity)} onClick={()=>loadCity(selectedCity.id)}>{t('Refresh dates')}</button>}</div>
  {loadingCity&&<p role="status">Loading Vaishnava dates…</p>}
  {cityError&&<ErrorMessage>{cityError}</ErrorMessage>}
 </section>
 <div className="row between"><Tabs value={agenda} set={setAgenda} options={[[false,'Month'],[true,'Upcoming festivals']]}/>
 <button className="secondary" onClick={()=>selectDay(localToday)}>{t('Today')}</button></div>
 <div className="almanac">
 {!agenda&&<div className="month-stack"><section className="panel form calendar-month">
 <div className="month-nav"><button className="icon-btn" aria-label={t('Previous month')} onClick={()=>move(-1)}><ArrowLeft size={16}/></button>
 <h2 aria-live="polite">{dateLabel(first,lang,{month:'long',year:'numeric'})}</h2>
 <button className="icon-btn" aria-label={t('Next month')} onClick={()=>move(1)}><ArrowRight size={16}/></button></div>
 <div className="calendar-grid">{range(7).map(i=><small key={i}>{dateLabel(shift('2026-01-04',i),prefs.language,{weekday:'narrow'})}</small>)}{range(offset).map(i=><span key={'gap-'+i}/>)}{days.map(key=>{
  const data=practiceOn(docs,key,prefs,today);
  const events=visible.filter(x=>x.date===key);
  const observances=festivals.filter(e=>onDate(e,key));
  const marks=[...new Set(observances.map(symbol))];
  if(events.length)marks.push('•');
  if(data.recorded)marks.push('✓');
  const detail=[...observances.map(title),...events.map(e=>e.title),data.recorded?t('Practice logged'):''].filter(Boolean).join(' · ');
  return <button className="day-cell" key={key} data-date={key} aria-label={dateLabel(key,lang)+(detail?' · '+detail:'')} aria-pressed={key===date} aria-current={key===localToday?'date':undefined} onClick={()=>setDate(key)}>
    <span>{n(Number(key.slice(-2)))}</span><span className="day-marks" aria-hidden="true">{marks.map(m=><b key={m}>{m}</b>)}</span><span hidden>{detail}</span>
  </button>;
 })}</div>
 <small className="day-legend">{[['✦','Festival'],['◐','Ekadashi'],['━','Multi-day'],['•','Personal'],['✓','Practice logged']].map(([m,label])=><span key={m}>{m} {t(label)}</span>)}</small></section>
 <section className="panel form calendar-agenda"><h2 tabIndex={-1} aria-live="polite">{dateLabel(date,lang)}</h2>
 <Tabs value={filter} set={setFilter} options={['All events','Personal','Festival']}/>
 <p className="muted">{source?source.city+' · '+source.zone:t('Choose a city to load its Vaishnava calendar.')}</p>
 {selected.map(e=><article className="observance" key={e.id}><strong>{title(e)}</strong>
 <small>{[t(e.category||'Festival'),e.time&&[e.time,e.end].filter(Boolean).join('–'),e.notes].filter(Boolean).join(' · ')}</small>
 {e.through&&<p>{dates(e)} · {t('Day {day} of 3',{day:n(1+(Date.parse(date)-Date.parse(e.date))/86400000)})} · {t('All day')}</p>}</article>)}
 {!selected.length&&!personal.length&&<p className="quiet-day"><Lotus size={22}/> {t('No events on this day.')}</p>}
 {personal.length>0&&<Records items={personal} edit={setEntry} remove={remove} render={x=><div><strong>{x.title}</strong><small>{[t(x.type),x.time,x.source,x.notes].filter(Boolean).join(' · ')}</small></div>}/>}
 <h3>{t('My practice')}</h3>{practice.recorded?<p>{practice.count} / {practice.target||'—'} {t('Japa rounds')} · {t(practice.day.arati||'Arati unlogged')}{studyVisible(prefs)?' · '+practice.study+' '+t('Study minutes'):''}</p>:<p className="muted">{t('No practice recorded for this day.')}</p>}
 <button className="secondary" onClick={()=>go('daily')}>{t('Open daily record')} <ArrowRight size={15}/></button></section></div>}
 <section className="panel upcoming-list"><h2>{t('Upcoming festivals')}</h2>
 {soon.map(e=><button key={e.id} type="button" onClick={()=>{
   selectDay(e.date<localToday?localToday:e.date);setFilter('All events');
   requestAnimationFrame(()=>document.querySelector('.calendar-agenda h2')?.focus());
 }}><span aria-hidden="true">{symbol(e)}</span><span><small>{dates(e)}</small><strong>{title(e)}</strong>
 <small>{[t(e===nextFast?'Next Ekadashi':e.category||'Festival'),e.time&&[e.time,e.end].filter(Boolean).join('–')].filter(Boolean).join(' • ')}</small></span><ArrowRight size={16}/></button>)}
 {!soon.length&&<p>{t('No observances in the saved schedule for this selection.')}</p>}
 {!agenda&&upcoming.length>soon.length&&<button className="clean-link" onClick={()=>setAgenda(true)}>{t('View all')}</button>}
 </section></div>
 {showImport&&<Modal title="Import Vaishnava calendar" close={()=>setShowImport(false)}><form className="form" onSubmit={importCalendar}>
 <p>Export an iCalendar file for your location from <a href="https://github.com/gopaladasa/GCAL-for-Windows" target="_blank" rel="noreferrer">GCal</a>, or download a <a href="https://www.vaisnavacalendar.info/calendar-file-downloads/ics-ical-calendar-files" target="_blank" rel="noreferrer">city calendar file</a>. Enter the city and time zone used for the file.</p>
 <Field label="Calendar city" required><input name="city" required maxLength={80} defaultValue={source?.city}/></Field>
 <Field label="Calendar time zone" required><input name="zone" required maxLength={80} placeholder="Asia/Dhaka" defaultValue={source?.zone||prefs.zone||Intl.DateTimeFormat().resolvedOptions().timeZone}/></Field>
 <Field label="iCalendar file" required><input name="calendar" type="file" accept=".ics,text/calendar" required/></Field>
 <p className="muted">For the same city, importing updates the years in the file and keeps your other years.</p>
 {importError&&<ErrorMessage>{importError}</ErrorMessage>}
 <footer><button className="secondary" type="button" onClick={()=>setShowImport(false)}>Cancel</button><button className="primary" disabled={importing}>{importing?'Importing…':'Import calendar'}</button></footer>
 </form></Modal>}
 {entry&&<RecordEditor title="Calendar event" description="A source or location is required for festival events." entry={entry} close={()=>setEntry(null)} fields={[titleField,dateField,field('time','Start time','time'),field('type','Category',null,{options:['Personal','Festival'],required:true}),field('source','Festival source or location','text',{optional:false}),notesField]} save={v=>{if(v.type==='Festival'&&!v.source?.trim())throw new Error('Enter the festival source or location.');update({['calendar:'+(entry.id||id())]:v});setEntry(null);selectDay(v.date);notify('Event saved.');}}/>}</div>;
}


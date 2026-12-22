'use client';
import {tracking} from './model.mjs';
import EssentialDay, { WeeklySummary } from './essential';
import { LayoutGrid, ArrowRight, BookOpen, CalendarDays, ChevronRight, HandHeart, Headphones, Music, NotebookPen, Sparkles, Settings2, Sun, Timer } from 'lucide-react';
import { clamp, clock, dateLabel, formatTime, list, num, shift, streak, practiceOn, summary, verse } from './model.mjs';
import { activityMetrics, detailsFor, nextScheduledClass, practiceGoals, practices, scheduledEvents } from './personalization.mjs';
import { Lotus, SectionNote, TextLink, useText } from './ui';
function Weekly({today,prefs,docs,go,setDate}) {
 const t=useText();
 const preferred=detailsFor(prefs.profile).metric;
 const metric=preferred==='study'?'count':preferred;
 const label=activityMetrics[metric];
 const values=Array.from({length:7},(_,i)=>shift(today,i-6)).map(date=>[date,num(summary(docs,date,prefs)[metric])]);
 const baseline=({count:prefs.goal,reading:prefs.reading,study:prefs.study})[metric]||1;
 const cap=Math.max(baseline,...values.map(([,value])=>value));
 return <section className="panel weekly"><div className="panel-head"><div><h2>{t('Weekly rhythm')}</h2><p>{t('{metric} over the last 7 days',{metric:t(label)})}</p></div><TextLink to="analytics" go={go}>Analytics</TextLink></div>
  <SectionNote guide="homeWeek"/>
  <div className="weekly-plot">
   <div className="week-chart" role="group" aria-label={t(label)}>{values.map(([date,value])=>{
    const weekday=dateLabel(date,prefs.language,{weekday:'short'});
    const labelText=t(label)+' · '+value;
    return <button key={date} title={labelText} aria-label={weekday+' '+dateLabel(date,prefs.language)+', '+labelText} aria-current={date===today?'date':undefined} data-empty={!value} onClick={()=>{setDate(date);go('daily');}} className={date===today?'current':''}><span className="bar-slot"><span style={{height:value/cap*100+'%'}}/></span><small>{weekday}</small></button>;
   })}</div>
   {values.every(([,value])=>!value)&&<p className="plot-empty">{t('No entries for this metric this week.')}</p>}
  </div>
 </section>;
}
export default function Dashboard(props) {
 const {prefs,docs,today,now,go,setDate,open}=props;
 const t=useText();
 const data=practiceOn(docs,today,prefs,today);
 const {study:student,planner,journal,wellbeing:wellbeingEnabled}=prefs.enabledModules;
 const name=(prefs.spiritual||prefs.name).trim().split(' ')[0] || t('friend');
 const reflected=Boolean(data.day.reflection?.trim())||list(docs,'journal').some(entry=>entry.date===today);
 const goals=practiceGoals(prefs).filter(key=>!prefs.hidden.includes(key)&&(key!=='journal'||journal));

 const n=new Intl.NumberFormat(prefs.language).format;
 const complete={japa:data.completed,arati:data.arati,reading:data.reading>=prefs.reading,seva:data.seva>0,
   hearing:num(data.day.hearing)>0,kirtan:num(data.day.kirtan)>0,journal:reflected};
 const agenda=planner?scheduledEvents(docs,today,student):[];
 const time=clock(now,prefs.zone);
 const events=agenda.filter(event=>event.time>=time).slice(0,2);
 const nextClass=student?nextScheduledClass(docs,today,time):null;
 const nextExam=list(docs,'exams').filter(x=>x.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const due=list(docs,'assignments').filter(x=>x.status!=='Done');
 const wellbeing=docs['wellbeing:'+today]||{};

 const activities={
   japa:['Chanting practice',Lotus,'gold',data.count+' / '+data.target,'rounds',data.count/data.target,'japa'],
   arati:['Morning worship',Sun,'peach',data.arati?'Attended':data.day.arati||'Not logged','',data.arati?1:0,'arati'],
   reading:['Devotional reading',BookOpen,'sage',data.reading+' / '+prefs.reading,'min',data.reading/prefs.reading,'library'],
   seva:['Devotional service',HandHeart,'lavender',data.seva+' min','logged',data.seva?1:0,'seva'],
   hearing:['Lecture listening',Headphones,'sage',num(data.day.hearing)+' min','logged',complete.hearing?1:0,'daily'],
   kirtan:['Devotional singing',Music,'gold',num(data.day.kirtan)+' min','logged',complete.kirtan?1:0,'daily'],
   journal:['Private journal',NotebookPen,'lavender',reflected?'Recorded':'Not logged','',reflected?1:0,'journal'],
 };
 const tools=[
  ['japa','Japa Counter',Lotus],['library','Grantha Adhyayan',BookOpen],['japaTimer','Japa focus',Timer],
  ...(planner?[['planner','Routine Planner',CalendarDays]]:[]),
  ...(student?[['calendar','Calendar',CalendarDays]]:[]),['features','My features',LayoutGrid],
 ];
 function action(key) {
   if(key==='features'){go('me',{section:'features'});return;}
   if(key.endsWith('Timer')){go('focus');open({focus:key==='japaTimer'?'japa':'reading'});return;}
   if(key==='focus') {go('focus');open({focus:student?'study':'japa'});return;}
   if(['arati','reading','seva'].includes(key)){open({modal:'quick-practice',activity:key,date:today});return;}
   if(key==='tasks'){go('study',{section:'assignments'});return;}
   if(key==='daily')setDate(today);
   go(key);
 }
 const widgets={
  activities:<section key="activities" className="activity-section"><details><summary>{t("Personal practice goals")}</summary><div className="section-head"><h2>{t('Spiritual goals')}</h2><TextLink to="daily" go={key=>{setDate(today);go(key);}}>View chart</TextLink></div>
     <div className="activity-grid" data-multi={goals.length>4} style={{'--activity-columns':goals.length>4?Math.ceil(goals.length/2):goals.length}}>{goals.map(key=>{
      const [subtitle,Icon,color,value,unit,ratio,route]=activities[key];
      return <button className="activity-card" key={key} onClick={()=>route==='arati'?open({modal:'arati'}):route==='daily'?action(route):go(route)}><span className={'activity-icon '+color}><Icon size={21}/></span><span className="activity-title">{t(practices[key].label)}</span><span className="activity-caption">{t(subtitle)}</span><span className="activity-value">{value} <small>{t(unit)}</small></span><span className={'progress-track '+color} aria-hidden="true"><span style={{width:clamp(ratio*100,0,100)+'%'}}/></span><ChevronRight className="activity-chevron" size={17} aria-hidden="true"/></button>;
     })}</div><SectionNote guide="homeActivities"/></details>
  </section>,
  weekly:<section key="weekly" className="weekly-overview"><WeeklySummary docs={docs} prefs={prefs} today={today} go={go}/><Weekly today={today} prefs={prefs} docs={docs} go={go} setDate={setDate}/></section>,
  timeline:<section className="panel timeline" key="timeline"><div className="panel-head"><div><h2>{t('Upcoming routine')}</h2><p>{dateLabel(today,prefs.language,{weekday:'long',month:'short',day:'numeric'})}</p></div><button className="mini-icon" aria-label="Open routine planner" onClick={()=>go('planner')}><CalendarDays size={17}/></button></div>
  <SectionNote guide="homeRoutine"/>
  {events.length?<ol className="event-timeline">{events.map(event=><li key={event.id}><span className={'dot '+(complete[event.activity]?'done':'')}/><div><strong>{event.id.startsWith('routine-')?t(event.title):event.title}</strong><small>{event.category}</small></div><time>{formatTime(event.time)}</time></li>)}</ol>:<p className="muted">{t('A little room in your day. Add an activity when ready.')}</p>}
  <button className="line-link" onClick={()=>go('planner')}>{t('Open planner')} <ArrowRight size={15}/></button></section>,
  verse:<section className="panel verse" key="verse"><span className="verse-motif"><Lotus size={115}/></span><div className="eyebrow"><Sparkles size={14}/> {t('Verse of the day')}</div><blockquote>“{verse.text}”</blockquote><a href={verse.url} target="_blank" rel="noreferrer">{verse.title} <ArrowRight size={14}/></a></section>,
 };
 const welcome=<header className="v3-dayhead">
   <div><p>{dateLabel(today,prefs.language,{weekday:'long',month:'long',day:'numeric'})}</p>
    <h1>{t('Hare Krishna, {name}',{name})}.</h1></div>
   <button className="icon-btn" aria-label={t('Customize dashboard')} onClick={()=>open({modal:'widgets'})}><Settings2 size={19}/></button>
 </header>;
 return <div className="v3-essential expanded-home">
   <EssentialDay {...props} date={today} welcome={welcome} quick={action}/>
   <section className="v3-panel tool-directory">
    <div className="v3-section-head"><h2>{t('Quick actions')}</h2><span>{n(streak(docs,today,prefs))} {t('day chanting streak')}</span></div>
    <SectionNote guide="home"/>
    <div className="tool-links">{tools.map(([key,label,Icon])=><button key={key} onClick={()=>action(key)}><Icon size={18} aria-hidden="true"/>{t(label)}</button>)}</div>
   </section>
   {student&&<section className="panel student-overview"><div className="student-title"><h2>{t('Study today')}</h2><TextLink to="study" go={go}>Open Study Hub</TextLink></div>
     <div className="study-meters">
      {[
       ...(tracking(prefs)?[]:[ ['Academic',data.study/Math.max(1,prefs.study),n(Math.round(data.study))+' / '+n(prefs.study)+' '+t('min')]]),
       ...(wellbeingEnabled?[['Wellbeing',(Number(num(wellbeing.water)>=prefs.water)+Number(num(wellbeing.exercise)>=prefs.exercise))/2,t('Water and exercise')]]:[])
      ].map(([label,ratio,detail])=><div key={label}><label><strong>{t(label)}</strong><span>{n(Math.round(clamp(ratio,0,1)*100))}%</span><progress max="1" value={clamp(ratio,0,1)}/></label><small>{detail}</small></div>)}
     </div>
     <dl className="student-today"><div><dt>{t('Next class')}</dt><dd>{nextClass?[nextClass.title,dateLabel(shift(today,nextClass.daysAway),prefs.language,{weekday:'short'}),formatTime(nextClass.time,prefs.language)].join(' · '):t('None scheduled')}</dd></div><div><dt>{t('Next examination')}</dt><dd>{nextExam?nextExam.title+' · '+dateLabel(nextExam.date,prefs.language,{month:'short',day:'numeric'}):t('None scheduled')}</dd></div><div><dt>{t('Pending assignments')}</dt><dd>{n(due.length)}</dd></div></dl>
     <div className="row"><button className="secondary" onClick={()=>action('focus')}>{t('Study focus')}</button><button className="secondary" onClick={()=>action('tasks')}>{t('Academic tasks')}</button></div><SectionNote guide="homeStudent"/>
   </section>}
   <div className="dashboard-later">{prefs.widgets.filter(key=>key!=='timeline'||planner).map(key=>widgets[key])}</div>

 </div>;
}

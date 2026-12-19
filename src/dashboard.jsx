'use client';
import EssentialDay, { WeeklySummary } from './essential';
import { optionalModules } from './experience.mjs';
import { LayoutGrid, Trophy, Users, Leaf, GraduationCap, ArrowRight, BookOpen, CalendarDays, ChevronRight, Flame, HandHeart, Headphones, Music, NotebookPen, Plus, Settings2, Sun, Timer, Sparkles } from 'lucide-react';
import { clamp, clock, dateLabel, formatTime, list, num, shift, streak, summary, verse } from './model.mjs';
import { activityMetrics, detailsFor, nextScheduledClass, practiceGoals, practices, scheduledEvents } from './personalization.mjs';
import { Lotus, Ring, SectionNote, TextLink, useText } from './ui';
function Weekly({today,prefs,docs,go,setDate}) {
 const t=useText();
 const preferred=detailsFor(prefs.profile).metric;
 const metric=preferred==='study'&&!prefs.enabledModules.study?'count':preferred;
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
 const data=summary(docs,today,prefs);
 const {study:student,planner,journal,wellbeing:wellbeingEnabled}=prefs.enabledModules;
 const name=(prefs.spiritual||prefs.name).trim().split(' ')[0] || t('friend');
 const reflected=Boolean(data.day.reflection?.trim())||list(docs,'journal').some(entry=>entry.date===today);
 const goals=practiceGoals(prefs).filter(key=>key!=='journal'||journal);
 const complete={japa:data.completed,arati:data.arati,reading:data.reading>=prefs.reading,seva:data.seva>0,
   hearing:num(data.day.hearing)>0,kirtan:num(data.day.kirtan)>0,journal:reflected};
 const dayGoals=goals.filter(key=>complete[key]).length;
 const agenda=planner?scheduledEvents(docs,today,student):[];
 const time=clock(now,prefs.zone);
 const events=agenda.filter(event=>event.time>=time).slice(0,4);
 const nextClass=student?nextScheduledClass(docs,today,time):null;
 const nextExam=list(docs,'exams').filter(x=>x.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const due=list(docs,'assignments').filter(x=>x.status!=='Done');
 const wellbeing=docs['wellbeing:'+today]||{};
 const progress=goals.length?Math.round(dayGoals*100/goals.length):0;
 const activities={
   japa:['Chanting practice',Lotus,'gold',data.count+' / '+data.target,'rounds',data.count/data.target,'japa'],
   arati:['Morning worship',Sun,'peach',data.arati?'Attended':data.day.arati||'Not logged','',data.arati?1:0,'arati'],
   reading:['Devotional reading',BookOpen,'sage',data.reading+' / '+prefs.reading,'min',data.reading/prefs.reading,'library'],
   seva:['Devotional service',HandHeart,'lavender',data.seva+' min','logged',data.seva?1:0,'seva'],
   hearing:['Lecture listening',Headphones,'sage',num(data.day.hearing)+' min','logged',complete.hearing?1:0,'daily'],
   kirtan:['Devotional singing',Music,'gold',num(data.day.kirtan)+' min','logged',complete.kirtan?1:0,'daily'],
   journal:['Private journal',NotebookPen,'lavender',reflected?'Recorded':'Not logged','',reflected?1:0,'journal'],
 };
 const icons={study:GraduationCap,planner:CalendarDays,journal:NotebookPen,wellbeing:Leaf,achievements:Trophy,community:Users};
 const tools=[
  ['japa','Japa Counter',Lotus],['japaTimer','Japa focus',Timer],['library','Grantha Adhyayan',BookOpen],['readingTimer','Reading focus',Timer],
  ['calendar','Calendar',CalendarDays],['analytics','Analytics',Flame],['journey','My Journey',Sparkles],
  ...optionalModules.filter(([key])=>prefs.enabledModules[key]).map(([key,label])=>[key,label,icons[key]]),
  ...(student?[['focus','Study focus',Timer],['tasks','Academic tasks',NotebookPen]]:[]),
  ['features','My features',LayoutGrid],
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
  activities:<section key="activities" className="activity-section"><details><summary>{t("Today’s Sadhana")} · {dayGoals}/{goals.length} {t("Goals done")}</summary><div className="section-head"><h2>{t('Spiritual goals')}</h2><TextLink to="daily" go={key=>{setDate(today);go(key);}}>View chart</TextLink></div>
     <div className="activity-grid" data-multi={goals.length>4} style={{'--activity-columns':goals.length>4?Math.ceil(goals.length/2):goals.length}}>{goals.map(key=>{
      const [subtitle,Icon,color,value,unit,ratio,route]=activities[key];
      return <button className="activity-card" key={key} onClick={()=>route==='arati'?open({modal:'arati'}):route==='daily'?action(route):go(route)}><span className={'activity-icon '+color}><Icon size={21}/></span><span className="activity-title">{t(practices[key].label)}</span><span className="activity-caption">{t(subtitle)}</span><span className="activity-value">{value} <small>{t(unit)}</small></span><span className={'progress-track '+color} aria-hidden="true"><span style={{width:clamp(ratio*100,0,100)+'%'}}/></span><ChevronRight className="activity-chevron" size={17} aria-hidden="true"/></button>;
     })}</div><SectionNote guide="homeActivities"/></details>
  </section>,
  weekly:<Weekly key="weekly" today={today} prefs={prefs} docs={docs} go={go} setDate={setDate}/>,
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
   <EssentialDay {...props} date={today} welcome={welcome}/>
   <section className="v3-panel tool-directory">
    <div className="v3-section-head"><h2>{t('Quick actions')}</h2><span>{streak(docs,today,prefs)} {t('day chanting streak')}</span></div>
    <div className="tool-links">{[['arati','Mark Arati',Sun],['reading','Log reading',BookOpen],['seva','Add seva',HandHeart],...tools].map(([key,label,Icon])=><button key={key} onClick={()=>action(key)}><Icon size={18} aria-hidden="true"/>{t(label)}</button>)}</div>
   </section>
   {student&&<section className="student-rings panel student-overview"><div className="student-title"><h2>{t('Study today')}</h2><TextLink to="study" go={go}>Open Study Hub</TextLink></div>
     {[['Sadhana',progress,'var(--gold)',t('{count} rounds remaining',{count:Math.max(0,data.target-data.count)})],['Academic',data.study/prefs.study*100,'var(--academic)',Math.round(data.study)+' / '+prefs.study+' '+t('min')],['Wellbeing',((num(wellbeing.water)>=prefs.water?1:0)+(num(wellbeing.exercise)>=prefs.exercise?1:0))*50,'var(--wellbeing)',t('Water and exercise')]].filter(([label])=>label!=='Wellbeing'||wellbeingEnabled).map(([label,value,color,detail])=><div className="mini-ring" key={label}><Ring value={value} size={63} color={color} label={label+' '+Math.round(clamp(value,0,100))+' percent'}><strong>{Math.round(clamp(value,0,100))}%</strong></Ring><strong>{t(label)}</strong><small>{detail}</small></div>)}
     <dl className="student-today"><div><dt>{t('Next class')}</dt><dd>{nextClass?[nextClass.title,dateLabel(shift(today,nextClass.daysAway),prefs.language,{weekday:'short'}),formatTime(nextClass.time,prefs.language)].join(' · '):t('None scheduled')}</dd></div><div><dt>{t('Next examination')}</dt><dd>{nextExam?nextExam.title+' · '+dateLabel(nextExam.date,prefs.language,{month:'short',day:'numeric'}):t('None scheduled')}</dd></div><div><dt>{t('Pending assignments')}</dt><dd>{due.length}</dd></div></dl><SectionNote guide="homeStudent"/>
   </section>}
   <WeeklySummary docs={docs} prefs={prefs} today={today} go={go}/>
   <div className="dashboard-later">{prefs.widgets.filter(key=>key!=='timeline'||planner).map(key=>widgets[key])}</div>
   <div className="dashboard-help"><SectionNote guide="home"/><SectionNote guide="homeGoals"/></div>
 </div>;
}

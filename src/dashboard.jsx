'use client';
import { ArrowRight, BookOpen, CalendarDays, ChevronRight, Flame, HandHeart, Headphones, Music, NotebookPen, Plus, Settings2, Sun, Timer, Sparkles } from 'lucide-react';
import { clamp, dateLabel, formatTime, list, num, shift, streak, summary, verse } from './model.mjs';
import { activityMetrics, detailsFor, practiceGoals, practices, scheduledEvents } from './personalization.mjs';
import { Lotus, Ring, SectionNote, TextLink, useText } from './ui';
function Weekly({today,prefs,docs,go,setDate}) {
 const t=useText();
 const metric=detailsFor(prefs.profile).metric;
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
export default function Dashboard({prefs,docs,today,go,setDate,open,addRound}) {
 const t=useText();
 const data=summary(docs,today,prefs);
 const student=prefs.profile==='Student Devotee';
 const name=(prefs.spiritual||prefs.name).trim().split(' ')[0] || 'friend';
 const reflected=Boolean(data.day.reflection?.trim())||list(docs,'journal').some(entry=>entry.date===today);
 const goals=practiceGoals(prefs);
 const complete={japa:data.completed,arati:data.arati,reading:data.reading>=prefs.reading,seva:data.seva>0,
   hearing:num(data.day.hearing)>0,kirtan:num(data.day.kirtan)>0,journal:reflected};
 const dayGoals=goals.filter(key=>complete[key]).length;
 const events=scheduledEvents(docs,today).slice(0,4);
 const nextExam=list(docs,'exams').filter(x=>x.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const due=list(docs,'assignments').filter(x=>x.status!=='Done');
 const wellbeing=docs['wellbeing:'+today]||{};
 const progress=Math.round(dayGoals*100/goals.length);
 const activities={
   japa:['Chanting practice',Lotus,'gold',data.count+' / '+data.target,'rounds',data.count/data.target,'japa'],
   arati:['Morning worship',Sun,'peach',data.arati?'Attended':data.day.arati||'Not logged','',data.arati?1:0,'arati'],
   reading:['Devotional reading',BookOpen,'sage',data.reading+' / '+prefs.reading,'min',data.reading/prefs.reading,'library'],
   seva:['Devotional service',HandHeart,'lavender',data.seva+' min','logged',data.seva?1:0,'seva'],
   hearing:['Lecture listening',Headphones,'sage',num(data.day.hearing)+' min','logged',complete.hearing?1:0,'daily'],
   kirtan:['Devotional singing',Music,'gold',num(data.day.kirtan)+' min','logged',complete.kirtan?1:0,'daily'],
   journal:['Private journal',NotebookPen,'lavender',reflected?'Recorded':'Not logged','',reflected?1:0,'journal'],
 };
 const actions=[['Add a round',Plus,'japa'],['Japa focus',Timer,'focus'],['Log activity',NotebookPen,'daily'],['Reflect',BookOpen,'journal']];
 function action(key) {
   if(key==='japa') {addRound(1);return;}
   if(key==='focus') {go('focus');open({focus:'japa'});return;}
   if(key==='daily')setDate(today);
   go(key);
 }
 const widgets={
  activities:<section key="activities" className="activity-section"><div className="section-head"><h2>{t('Today’s Sadhana')}</h2><TextLink to="daily" go={key=>{setDate(today);go(key);}}>View chart</TextLink></div>
     <SectionNote guide="homeActivities"/>
     <div className="activity-grid" data-multi={goals.length>4} style={{'--activity-columns':goals.length>4?Math.ceil(goals.length/2):goals.length}}>{goals.map(key=>{
      const [subtitle,Icon,color,value,unit,ratio,route]=activities[key];
      return <button className="activity-card" key={key} onClick={()=>route==='arati'?open({modal:'arati'}):route==='daily'?action(route):go(route)}><span className={'activity-icon '+color}><Icon size={21}/></span><span className="activity-title">{t(practices[key].label)}</span><span className="activity-caption">{t(subtitle)}</span><span className="activity-value">{value} <small>{t(unit)}</small></span><span className={'progress-track '+color} aria-hidden="true"><span style={{width:clamp(ratio*100,0,100)+'%'}}/></span></button>;
     })}</div>
  </section>,
  weekly:<Weekly key="weekly" today={today} prefs={prefs} docs={docs} go={go} setDate={setDate}/>,
  timeline:<section className="panel timeline" key="timeline"><div className="panel-head"><div><h2>{t('Today’s routine')}</h2><p>{dateLabel(today,prefs.language,{weekday:'long',month:'short',day:'numeric'})}</p></div><button className="mini-icon" aria-label="Open routine planner" onClick={()=>go('planner')}><CalendarDays size={17}/></button></div>
  <SectionNote guide="homeRoutine"/>
  {events.length?<ol className="event-timeline">{events.map(event=><li key={event.id}><span className={'dot '+(complete[event.activity]?'done':'')}/><div><strong>{event.id.startsWith('routine-')?t(event.title):event.title}</strong><small>{event.category}</small></div><time>{formatTime(event.time)}</time></li>)}</ol>:<p className="muted">A little room in your day. Add an activity when ready.</p>}
  <button className="line-link" onClick={()=>go('planner')}>Open planner <ArrowRight size={15}/></button></section>,
  verse:<section className="panel verse" key="verse"><span className="verse-motif"><Lotus size={115}/></span><div className="eyebrow"><Sparkles size={14}/> Verse of the day</div><blockquote>“{verse.text}”</blockquote><a href={verse.url} target="_blank" rel="noreferrer">{verse.title} <ArrowRight size={14}/></a></section>,
 };
 return <div className="dashboard"><section className="hero"><div><div className="hero-kicker"><span/> YOUR DAILY SPIRITUAL JOURNEY</div><h1>Hare Krishna, {name}.</h1><p>{t(detailsFor(prefs.profile).description)}</p><button className="hero-button" onClick={()=>action('focus')}><Timer size={16}/> {t('Start Japa Focus')} <ArrowRight size={15}/></button></div></section>
   <SectionNote guide="home"/>
   <div className="quick-actions" aria-label="Quick actions">{actions.map(([label,Icon,key])=><button key={key} aria-label={label} onClick={()=>action(key)}><Icon size={17}/>{key==='daily'?<>Log<span className="quick-extra"> activity</span></>:label}</button>)}<button className="quick-customize" aria-label="Customize dashboard" title="Customize dashboard" onClick={()=>open({modal:'widgets'})}><Settings2 size={17}/></button></div>
   {student&&<section className="student-rings panel"><div className="student-title"><h2>Student Edition</h2><p>{prefs.mode} · {nextExam?'Next exam: '+nextExam.title:due.length+' pending assignments'}</p><TextLink to="study" go={go}>Open Study Hub</TextLink></div>
     {[['Sadhana',progress,'var(--gold)',dayGoals+' of '+goals.length+' goals'],['Academic',data.study/prefs.study*100,'var(--academic)',Math.round(data.study)+' of '+prefs.study+' min'],['Wellbeing',((num(wellbeing.water)>=prefs.water?1:0)+(num(wellbeing.exercise)>=prefs.exercise?1:0))*50,'var(--wellbeing)','Water and exercise']].map(([label,value,color,detail])=><div className="mini-ring" key={label}><Ring value={value} size={77} color={color} label={label+' '+Math.round(clamp(value,0,100))+' percent'}><strong>{Math.round(clamp(value,0,100))}%</strong></Ring><strong>{label}</strong><small>{detail}</small></div>)}<SectionNote guide="homeStudent"/></section>}
   <div className="dash-grid"><div className="dash-main">{prefs.widgets.filter(key=>['activities','weekly','verse'].includes(key)).map(key=>widgets[key])}</div>
   <aside className="dash-rail"><section className="panel daily-focus"><div className="panel-head"><h2>{t('Daily progress')}</h2><span className="mini-icon gold"><Lotus size={21}/></span></div>
    <SectionNote guide="homeGoals"/>
    <div className="focus-split"><Ring value={progress} size={113} label={progress+' percent of daily goals'}><strong>{progress}%</strong><small>complete</small></Ring><div><strong>{dayGoals} of {goals.length}</strong><p>goals for today</p><button className="clean-link" onClick={()=>go('daily')}>Review goals <ChevronRight size={13}/></button></div></div>
    <div className="streak"><span className="activity-icon peach"><Flame size={17}/></span><span><strong>{streak(docs,today,prefs)}-day chanting streak</strong><small>Each day is a fresh start.</small></span></div>
   </section>{prefs.widgets.filter(key=>key==='timeline').map(key=>widgets[key])}</aside></div>
 </div>;
}

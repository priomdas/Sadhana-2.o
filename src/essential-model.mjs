import { num, practiceOn, indexPractice, totalDates, list, historicalGoal, chantingPeriod, isAttended } from './model.mjs';
import { restFor, meanClock, meetsClockGoal, validTime } from './rest.mjs';

export const aratiLabels={arati:'Mangal Arati',tulasi:'Tulasi Arati',guru:'Guru Puja',sandhya:'Evening Arati'};
export const essentialActivities=[
 ...Object.entries(aratiLabels).map(([key,label])=>[key,label,'attendance']),
 ['kirtan','Kirtan','minutes'],['offering','Offering food to Krishna','check'],['prasadam','Honouring Prasadam','check'],
 ['association','Vaishnava association','minutes'],['class','Srimad Bhagavatam class','minutes'],
];
export { isAttended };
export function attendanceSummary(metric,n,t) {
 return t('{attended} attended · {recorded} of {total} recorded',{attended:n(metric.attended),recorded:n(metric.total-metric.missing),total:n(metric.total)});
}

export function dailyGoals(current,prefs) {
 const goals=[['arati',current.arati],['japa',current.completed],['reading',current.reading>=prefs.reading],
  ...(prefs.hearingGoal?[['hearing',num(current.day.hearing)>=prefs.hearingGoal]]:[])].filter(([key])=>!prefs.hidden.includes(key)&&(key!=='japa'||current.target!==null));
 return {goals,done:goals.filter(([,completed])=>completed).length};
}
export const chantingBands=['Before 7 AM','Morning after 7 AM','Afternoon','Evening and night','Time not recorded'];

export function chantingBand(record) {
 const time=validTime(record.time)?record.time:'';
 const period=time?chantingPeriod(time):record.period;
 if(time?time<'07:00':record.before7)return chantingBands[0];
 return chantingBands[{Morning:1,Afternoon:2,Evening:3}[period]??4];
}

export function hearingBase(day) {
 return Math.max(0,num(day.hearing)-num(day.hearingSessions?.reduce((sum,item)=>sum+num(item.minutes),0)));
}

export function hearingChange(day,sessions) {
 return {hearingSessions:sessions,hearing:hearingBase(day)+sessions.reduce((sum,session)=>sum+num(session.minutes),0)};
}

export { historicalGoal };

export function essentialReport(docs,prefs,from,to,today) {
 const past=list(docs,'archive-activity');
 const goalHistory=list(docs,'goal-target').sort((a,b)=>b.id.localeCompare(a.id));
 const index=indexPractice(docs);
 const rows=totalDates(from,to).map(date=>{
  const data=practiceOn(docs,date,prefs,today,index,goalHistory);
  const rest=restFor(docs,date,prefs.zone);
  const day=data.day;
  const hearing=num(day.hearing);
  const logged=data.rounds.length||data.reading||hearing||data.seva||rest.recorded||
   [...essentialActivities.map(([key])=>key),'reflection','hearingStatus','readingStatus','sevaStatus'].some(key=>day[key])||
   (prefs.custom||[]).some(([key])=>day[key])||past.some(({id})=>day[id]);
  const japaLogged=data.rounds.length>0;
  return {...data,date,rest,hearing,japaLogged,logged:Boolean(logged)};
 });
 const sum=fn=>rows.reduce((n,row)=>n+fn(row),0);
 const eligible=rows.filter(row=>row.japaLogged&&row.target&&!row.day.rest);
 const timings=Object.fromEntries(chantingBands.map(band=>[band,0]));
 for(const row of rows)for(const round of row.rounds)timings[chantingBand(round)]+=num(round.count);
 const arati=Object.fromEntries(Object.keys(aratiLabels).map(key=>[key,{
  attended:sum(row=>Number(isAttended(row.day[key]))),
  total:rows.length,
  missing:sum(row=>Number(!row.day[key])),
  partial:sum(row=>Number(row.day[key]==='Partially attended')),
  unscheduled:sum(row=>Number(row.day[key]==='Not scheduled')),
  exempt:sum(row=>Number(row.day[key]==='Not applicable')),
  missed:sum(row=>Number(row.day[key]==='Missed')),
 }]));
 const durations=Object.fromEntries(['hearing','reading','seva'].map(key=>[key,{
  total:sum(row=>row[key]),days:sum(row=>Number(row[key]>0||row.day[key]===0||row.day[key]==='0'||['Skipped today','Missed'].includes(row.day[key+'Status'])||(key==='reading'&&row.sessions.some(s=>s.kind==='reading'&&s.minutes===0))||(key==='seva'&&row.services.some(s=>s.minutes===0)))),
 }]));
 const average=(values)=>values.length?values.reduce((n,value)=>n+value,0)/values.length:null;
 const rests=rows.map(row=>row.rest);
 const bedtimes=rests.map(rest=>rest.bedTime).filter(Boolean);
 const wakes=rests.map(rest=>rest.wakeTime).filter(Boolean);
 const intervals=rests.map(rest=>rest.duration).filter(value=>value!==null);
 const measured=rests.map(rest=>rest.actual).filter(value=>value!==null);
 return {rows,japaDays:sum(row=>Number(row.japaLogged)),arati,durations,timings,rounds:sum(row=>row.count),entered:sum(row=>Number(row.logged)),
  target:eligible.reduce((n,row)=>n+row.target,0),eligible:eligible.length,
  targetRounds:eligible.reduce((n,row)=>n+row.count,0),
  goals:eligible.filter(row=>row.count>=row.target).length,
  rest:{bed:meanClock(bedtimes),wake:meanClock(wakes),estimate:average(intervals),actual:average(measured),
   bedDays:bedtimes.length,wakeDays:wakes.length,estimateDays:intervals.length,actualDays:measured.length,
   bedGoals:bedtimes.filter(time=>meetsClockGoal(time,prefs.sleep)).length,
   wakeGoals:wakes.filter(time=>meetsClockGoal(time,prefs.wake)).length}};
}

import {interval} from './model.mjs';

export {tracking,studyVisible,studyMinutes} from './model.mjs';

export function studyStats(rows,goal){
 const values=rows.filter(row=>row.studyRecorded??(row.study>0)).map(row=>row.study).filter(Number.isFinite);
 const total=values.reduce((sum,v)=>sum+v,0);
 return {days:values.length,total,average:values.length?total/values.length:null,
  goal:goal||null,met:goal?values.filter(v=>v>=goal).length:null};
}

export function finishSession(timer,values={},at=Date.now()){
 const duration=timer.length?Math.min(interval(timer,at),timer.length*60000):interval(timer,at);
 return {...values,kind:timer.kind,title:timer.title,date:timer.date,ref:timer.ref,
  minutes:Math.round(duration/6000)/10,duration,rounds:timer.rounds,at,length:timer.length,breakLength:timer.breakLength,
  ...(timer.trackingOnly?{trackingOnly:true}:{})};
}

export function archived(docs){
 return Object.entries(docs).filter(([key,v])=>key.startsWith('archive-activity:custom-')&&v?.name)
  .map(([key,v])=>({...v,key:key.slice('archive-activity:'.length)}));
}
export function withoutArchived(prefs,keys){
 if(!keys.length)return prefs;
 const active=k=>!keys.includes(k);
 return {...prefs,custom:prefs.custom.filter(([key])=>active(key)),order:prefs.order.filter(active),
  hidden:prefs.hidden.filter(active),simpleActivities:(prefs.simpleActivities||[]).filter(active),
  customGoals:Object.fromEntries(Object.entries(prefs.customGoals).filter(([key])=>active(key)))};
}

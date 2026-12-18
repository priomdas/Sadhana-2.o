import { clock, dayKey, doc, minutesAt, shift, timeAt } from './model.mjs';

export const validTime=value=>typeof value==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const validDate=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value));
const presentTime=value=>validTime(value)?value:'';
const milliseconds=60000;

export function clockInstants(date,time,zone) {
 if(!validDate(date)||!validTime(time))return [];
 const wall=Date.parse(date+'T'+time+'Z');
 const candidates=new Set();
 for(const hours of [-36,0,36]){
  const probe=wall+hours*60*milliseconds;
  const local=Date.parse(dayKey(probe,zone)+'T'+clock(probe,zone)+'Z');
  const candidate=wall-(local-probe);
  if(dayKey(candidate,zone)===date&&clock(candidate,zone)===time)candidates.add(candidate);
 }
 return [...candidates].sort((a,b)=>a-b);
}

export function restFor(docs,date,zone) {
 const check=doc(docs,'wellbeing',date);
 const stored=check.rest||{};
 const day=doc(docs,'day',date);
 const previous=shift(date,-1);
 const wakeTime=presentTime(stored.wakeTime??(day.wake||check.wake));
 const oldBed=presentTime(check.bed);
 const previousBed=presentTime(doc(docs,'day',previous).sleep);
 const sameDay=oldBed&&wakeTime&&oldBed<wakeTime;
 const bedDate=validDate(stored.bedDate)?stored.bedDate:sameDay&&!previousBed?date:previous;
 const bedTime=presentTime(stored.bedTime??(previousBed||oldBed));
 const bedAt=bedTime?(stored.bedAt??clockInstants(bedDate,bedTime,zone)[0]):null;
 const wakeAt=wakeTime?(stored.wakeAt??clockInstants(date,wakeTime,zone)[0]):null;
 const duration=Number.isFinite(bedAt)&&Number.isFinite(wakeAt)&&wakeAt>bedAt?(wakeAt-bedAt)/milliseconds:null;
 const actual=Number.isFinite(stored.actualMinutes)&&stored.actualMinutes>=0?stored.actualMinutes:null;
 return {bedDate,bedTime,wakeTime,bedAt,wakeAt,duration,actual,invalidOrder:Number.isFinite(bedAt)&&Number.isFinite(wakeAt)&&wakeAt<=bedAt,bedZone:stored.bedZone,wakeZone:stored.wakeZone,
  recorded:Boolean(bedTime||wakeTime||actual!==null)};
}

export function restChanges(docs,date,patch,zone) {
 const value=doc(docs,'wellbeing',date);
 const displayed=restFor(docs,date,zone);
 const rest={...value.rest};
 const activeZone=zone||Intl.DateTimeFormat().resolvedOptions().timeZone;
 if(!('bedTime' in rest)&&Number.isFinite(displayed.bedAt))Object.assign(rest,{bedTime:displayed.bedTime,bedDate:displayed.bedDate,bedAt:displayed.bedAt,bedZone:activeZone});
 if(!('wakeTime' in rest)&&Number.isFinite(displayed.wakeAt))Object.assign(rest,{wakeTime:displayed.wakeTime,wakeAt:displayed.wakeAt,wakeZone:activeZone});
 if('bedTime' in patch||'bedDate' in patch) {
  const bedDate=patch.bedDate||displayed.bedDate;
  const bedTime=patch.bedTime??displayed.bedTime;
  const instants=clockInstants(bedDate,bedTime,activeZone);
  if(bedTime&&!instants.length)throw new Error('This bedtime does not exist in the selected time zone.');
  Object.assign(rest,{bedDate,bedTime,bedAt:instants[patch.bedOccurrence||0]??instants[0]??null,bedZone:activeZone});
 }
 if('wakeTime' in patch) {
  const wakeTime=patch.wakeTime;
  const instants=clockInstants(date,wakeTime,activeZone);
  if(wakeTime&&!instants.length)throw new Error('This wake-up time does not exist in the selected time zone.');
  Object.assign(rest,{wakeTime,wakeAt:instants[patch.wakeOccurrence||0]??instants[0]??null,wakeZone:activeZone});
 }
 if('actualMinutes' in patch)rest.actualMinutes=patch.actualMinutes;
 const next={...value,...patch.checkIn,rest};
 return {['wellbeing:'+date]:next};
}

export function meanClock(times) {
 if(!times.length)return '';
 const angles=times.map(time=>minutesAt(time)*Math.PI/720);
 const x=angles.reduce((sum,angle)=>sum+Math.cos(angle),0);
 const y=angles.reduce((sum,angle)=>sum+Math.sin(angle),0);
 if(Math.hypot(x,y)<1e-8)return '';
 return timeAt((Math.round(Math.atan2(y,x)*720/Math.PI)+1440)%1440);
}

export function meetsClockGoal(time,goal) {
 if(!validTime(time)||!validTime(goal))return false;
 const offset=(minutesAt(time)-minutesAt(goal)+2160)%1440-720;
 return offset<=0;
}

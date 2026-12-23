import {meanClock} from './rest.mjs';
import {shift,timeAt,isAttended,list,tracking} from './model.mjs';
import {essentialReport} from './essential-model.mjs';
import {archived} from './academic-model.mjs';

export const periods=['Daily','Weekly','Monthly','Yearly','Custom period'];
export const formatOptions=['Total','Daily average','Recorded days','Missing records','Goal completion','Attendance rate','Daily breakdown','Charts','Compare periods'];
export const standard=formatOptions.slice(0,6);
export const essential=['count','aratiStatus','reading','hearing'];
export const defaults=['Essential Sadhana','Complete Sadhana','Student Balance','Digital & Spiritual Balance'];
const base=[
 ['count','Japa rounds','number'],['chanting','Japa duration','minutes'],['before','Before target time','number'],
 ['finish','Chanting completion time','clock'],['aratiStatus','Mangal Arati','check'],['tulasi','Tulasi Arati','check'],
 ['guru','Guru Puja','check'],['sandhya','Evening Arati','check'],['reading','Grantha Adhyayan','minutes'],
 ['hearing','Lecture hearing','minutes'],['seva','Seva','minutes'],['classMinutes','Srimad Bhagavatam class','minutes'],
 ['kirtan','Kirtan','minutes'],['association','Vaishnava association','minutes'],['pages','Pages','number'],
 ['offering','Offering food to Krishna','check'],['prasadam','Honouring Prasadam','check'],
 ['bed','Bedtime','clock','Lifestyle'],['wake','Wake-up time','clock','Lifestyle'],
 ['estimated','Estimated rest','minutes','Lifestyle'],['actual','Actual sleep','minutes','Lifestyle'],
 ['study','Study time','minutes','Academic'],['studyGoal','Daily study goal','goal','Academic'],
 ['screen','Daily screen time','minutes','Digital Wellbeing'],['morningUse','Morning usage','minutes','Digital Wellbeing'],
 ['nightUse','Before bedtime','minutes','Digital Wellbeing'],['late','Late night','minutes','Digital Wellbeing'],
 ['unlocks','Unlocks','number','Digital Wellbeing'],['openings','App openings','number','Digital Wellbeing']
];
export const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d>='1900-01-01'&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d);
export function rangeFor(period,end,start){
 if(!validDate(end)||!periods.includes(period))return null;
 const [y,m,d]=end.split('-').map(Number);
 const previousMonth=new Date(Date.UTC(y,m-1,0)).getUTCDate();
 const yearlyStart=Date.UTC(y-1,m-1,Math.min(d,new Date(Date.UTC(y-1,m,0)).getUTCDate()));
 const length=[1,7,d===new Date(Date.UTC(y,m,0)).getUTCDate()?d:Math.max(previousMonth,d),Math.round((Date.parse(end)-yearlyStart)/86400000)][periods.indexOf(period)];
 const from=length?shift(end,1-length):start;
 if(!validDate(from)||from>end||shift(from,365)<end)return null;
 const days=Math.round((Date.parse(end)-Date.parse(from))/86400000)+1;
 return {from,to:end,days,period};
}
export function moveRange(r,n){
 if((r.period==='Monthly'&&r.from.endsWith('-01'))||(r.period==='Yearly'&&r.from.endsWith('-01-01'))){
  const [year,month]=r.to.split('-').map(Number);
  const end=new Date(Date.UTC(year,month+n*(r.period==='Monthly'?1:12),0)).toISOString().slice(0,10);
  return rangeFor(r.period,end)||{from:'',to:'',days:0};
 }
 if(r.period==='Monthly'||r.period==='Yearly'){
  const [year,month,day]=r.to.split('-').map(Number);
  const target=month+(r.period==='Monthly'?1:12);
  const last=new Date(Date.UTC(year,target,0)).getUTCDate();
  const end=n<0?shift(r.from,-1):new Date(Date.UTC(year,target-1,Math.min(day,last))).toISOString().slice(0,10);
  return rangeFor(r.period,end)||{from:'',to:'',days:0};
 }
 return {from:shift(r.from,n*r.days),to:shift(r.to,n*r.days),days:r.days,period:r.period};
}
const known=v=>v!==null&&v!==undefined&&String(v).trim()!=='';
const exempt=v=>['Not applicable','Not scheduled'].includes(v);
const numeric=v=>known(v)&&Number.isFinite(Number(v))?Number(v):null;
const value=(v,status)=>exempt(status)?status:['Skipped today','Missed'].includes(status)?status:numeric(v);
const time=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:null;
const minutes=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
const sum=xs=>xs.reduce((a,b)=>a+b,0);
export function clockMean(times){
 if(!times.length)return null;
 const result=meanClock(times.map(timeAt));
 return result?minutes(result):null;
}
function normalize(v,kind){
 if(!known(v)||exempt(v))return null;
 if(v==='Missed'||v==='Skipped today')return 0;
 if(kind==='check')return Number(isAttended(v)||v===true);
 if(kind==='clock')return time(v)?minutes(v):null;
 return numeric(v);
}
export function personalSource(docs,prefs,today,r,device=[]){
 const custom=[...(prefs.custom||[]),...archived(docs).map(a=>[a.key,a.name,a.type,a.date])];
 const history=list(docs,'report-goal').sort((a,b)=>b.id.localeCompare(a.id));
 const digital=new Map(device.map(d=>[d.date,d]));
 const apps=new Map();
 const rows=essentialReport(docs,prefs,r.from,r.to,today).rows.map(row=>{
  const {day,date,rounds,sessions,rest}=row;
  const goal=history.find(h=>h.id<=date)||prefs;
  const timed=rounds.filter(x=>Number(x.duration)>0);
  const times=rounds.filter(x=>time(x.time));
  const deadline=time(goal.deadline)||'07:00';
  const before=rounds.filter(x=>time(x.time)||deadline==='07:00'&&typeof x.before7==='boolean');
  const out={date,rest:!!day.rest,target:row.target,count:row.japaLogged?row.count:null,
   chanting:timed.length?sum(timed.map(x=>x.duration*x.count))/60000:null,
   finish:time(day.japaTime)||(row.completed&&times.length===rounds.length?times.map(x=>x.time).sort().at(-1):null),
   before:before.length===rounds.length&&before.length?sum(before.map(x=>(time(x.time)?x.time<deadline:x.before7)?Number(x.count):0)):null,
   aratiStatus:day.arati,bed:rest.bedTime,wake:rest.wakeTime,estimated:rest.duration,actual:rest.actual,
   reading:row.reading||sessions.some(s=>s.kind==='reading'&&known(s.minutes))?row.reading:value(day.reading,day.readingStatus),
   hearing:value(day.hearing,day.hearingStatus),seva:row.seva||row.services?.some(s=>known(s.minutes))?row.seva:value(day.seva,day.sevaStatus),
   classMinutes:numeric(day.class)};
  for(const k of ['tulasi','guru','sandhya','offering','prasadam','pages','association','kirtan'])out[k]=day[k];
  if(tracking(prefs)&&sessions.some(s=>s.kind==='study'&&known(s.minutes)))out.study=row.study;
  if(tracking(prefs)&&goal.academicGoal>0)out.studyGoal=Number(goal.academicGoal);
  for(const [key,,kind,until] of custom){
   if(kind==='text')continue;
   out[key]=until&&date>until?'Not applicable':day[key];
  }
  const d=digital.get(date);
  if(d){
   const m=d.metrics;
   Object.assign(out,{screen:m.screen,screenPartial:m.complete!==true,morningUse:m.morning,nightUse:m.bedtime,late:m.late,unlocks:m.unlocks,openings:m.openings});
   for(const a of d.apps||[]){
    if(!Number.isFinite(a.minutes))continue;
    const key='app:'+a.id;
    apps.set(key,a.name||a.label||a.id);out[key]=a.minutes;
   }
  }
  return out;
 });
 return {rows,owner:true,custom:custom.filter(([, ,kind,until])=>kind!=='text'&&(!until||until>=r.from)),apps,hidden:prefs.hidden||[]};
}

export function sharedSource(data,r){
 if(data?.schema!==36||data.from!==r.from||data.to!==r.to||data.rows?.length!==r.days)throw Error('Report unavailable');
 const rows=data.rows.map(row=>({...row}));
 const extra=[];
 const d=data.digital;
 if(d&&d.from===r.from&&d.to===r.to&&d.coverage){
  for(const entry of d.daily||[]){
   const row=rows.find(v=>v.date===entry.date);
   if(row&&Number.isFinite(entry.screen))Object.assign(row,{screen:entry.screen,screenPartial:!entry.complete});
  }
  for(const [k,label] of [['screen','Total screen time'],['average','Average screen time'],['morning','Morning usage'],['bedtime','Before bedtime'],['unlocks','Unlocks']]){
   if(Number.isFinite(d[k]))extra.push(['shared:'+k,label,d[k],k==='unlocks'?'number':'minutes']);
  }
  if(d.goal?.days)extra.push(['shared:goal','Goal consistency',d.goal.met+' / '+d.goal.days,'ratio']);
  for(const [i,a] of (d.apps||[]).entries())extra.push(['shared:apps:'+i,a.name,a.minutes,'minutes']);
 }
 return {rows,extra};
}

export function available(sources){
 if(!sources.length)return [];
 const first=sources[0];
 const metrics=[...base];
 if(first.owner){
  for(const [key,name,type] of first.custom)metrics.push([key,name,type,'Custom activities']);
  for(const [key,name] of first.apps)metrics.push([key,name,'minutes','App usage']);
 }
 if(sources.length===1)for(const [key,name,total,kind] of first.extra||[])metrics.push([key,name,kind,'Digital Wellbeing',total]);
 return metrics.filter(([key,,kind,category,extra])=>{
  if(extra!=null)return true;
  if(!first.owner&&['bed','wake','estimated','actual','before','finish','offering','prasadam'].includes(key))return false;
  if(category==='Academic'||category==='Digital Wellbeing')return sources.every(s=>s.rows.some(row=>known(row[key])));
  return !first.hidden?.includes(({aratiStatus:'arati',classMinutes:'class',count:'japa'})[key]||key)||first.rows.some(row=>known(row[key]));
 }).map(([key,name,kind,category='Devotional activities',extra])=>({key,name,kind,category,extra,dailyOnly:key==='screen'&&!first.owner}));
}
export function preset(name,metrics){
 return metrics.filter(m=>{
  if(name===defaults[0])return essential.includes(m.key);
  if(name===defaults[1])return !['Academic','Digital Wellbeing','App usage'].includes(m.category);
  if(name===defaults[2])return essential.includes(m.key)||['Academic','Lifestyle'].includes(m.category);
  return ['reading','chanting','hearing','seva','study'].includes(m.key)||m.category==='Digital Wellbeing';
 }).map(m=>m.key);
}
export function measure(metric,sources){
 const {key,kind,extra}=metric;
 if(extra!=null)return {extra};
 const daily=[],values=[],averaged=[],targets=[],participants=new Set(),byPerson=[];
 let applicable=0;
 for(const [index,source] of sources.entries()){
  const own=[];
  source.rows.forEach((r,i)=>{
   const raw=r[key];
   const entry=daily[i]??={date:r.date,raw:[],values:[]};
   entry.raw.push(raw);
   if(exempt(raw))return;
   applicable++;
   const v=normalize(raw,kind);
   if(v===null)return;
   participants.add(index);
   values.push(v);own.push(v);entry.values.push(v);
   if(key!=='screen'||!r.screenPartial)averaged.push(v);
   const goal=key==='count'&&!r.rest?r.target:key==='study'?r.studyGoal:null;
   if(goal>0)targets.push(v>=goal);
  });
  if(own.length)byPerson.push(sum(own));
 }
 const mean=xs=>kind==='clock'?clockMean(xs):xs.length?sum(xs)/xs.length:null;
 const additive=kind!=='clock'&&kind!=='goal';
 return {daily:daily.map(d=>({...d,value:!d.values.length?null:additive?sum(d.values):mean(d.values)})),
  recorded:values.length,applicable,missing:applicable-values.length,averageDays:averaged.length,
  participants:participants.size,perPerson:additive?mean(byPerson):null,
  total:additive&&values.length?sum(values):null,average:mean(averaged),goals:targets.length,met:targets.filter(Boolean).length};
}

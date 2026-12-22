export const profiles = ['Student Devotee', 'Temple Devotee', 'Working Professional', 'Household Devotee', 'Beginner Devotee', 'Custom Profile'];
export const themes = ['Vrindavan', 'Mayapur', 'Divine Night'];
export const modes = ['Regular College', 'Exam Preparation', 'Exam Day', 'Exam Emergency', 'Vacation', 'Weekend', 'Festival', 'Recovery', 'Hostel', 'Custom'];
export const isAttended=value=>['Complete','Attended','Attended at temple','Attended at home','Attended online'].includes(value);
export const attendance = ['Attended at temple','Attended at home','Attended online','Partially attended','Missed','Not scheduled','Not applicable','Attended'];
export const activities = [
 ['wake','Wake-up time','time'], ['arati','Mangal Arati','attendance'], ['tulasi','Tulasi Arati','check'],
 ['guru','Guru Puja','check'], ['japa','Japa chanting','japa'], ['japaTime','Chanting completion time','time'], ['morning','Morning chanting','number'], ['before','Chanting before 7 AM','number'], ['afternoon','Afternoon chanting','number'], ['evening','Evening chanting','number'],
 ['class','Srimad Bhagavatam class','minutes'], ['reading','Grantha Adhyayan','minutes'], ['pages','Grantha pages','number'], ['gita','Bhagavad-gita chapter and verse','text'], ['hearing','Spiritual lecture hearing','minutes'], ['kirtan','Kirtan','minutes'], ['seva','Devotional service','minutes'], ['sevaName','Devotional service activity','text'], ['sandhya','Evening Arati','check'],
 ['offering','Offering food to Krishna','check'], ['prasadam','Honouring Prasadam','check'], ['association','Vaishnava association','minutes'], ['reflection','Spiritual reflection','text'], ['sleep','Sleeping time','time'],
];
export const defaultPrefs = { name:'', spiritual:'', profile:'Beginner Devotee', goal:16, reading:20, study:90, deadline:'07:00', wake:'06:00', sleep:'22:00', theme:'Vrindavan', appearance:'light', language:'en', zone:'', motion:true, sound:false, showSectionGuides:true, widgets:['activities','timeline','weekly','verse'], hidden:[], custom:[], customGoals:{}, order:[], mode:'Regular College', email:'', water:8, exercise:30, attendance:75 };
export const initialRoutine = [
 { id:'routine-arati', title:'Mangal Arati', time:'06:00', duration:25, category:'Devotion', recurring:true, activity:'arati' },
 { id:'routine-japa', title:'Japa practice', time:'07:00', duration:35, category:'Devotion', recurring:true, activity:'japa' },
 { id:'routine-reading', title:'Grantha Adhyayan', time:'19:30', duration:20, category:'Devotion', recurring:true, activity:'reading' },
];
export const books = [
 { id:'gita', title:'Bhagavad-gita', author:'Devotional study', color:0, pages:0 },
 { id:'bhagavatam', title:'Srimad Bhagavatam', author:'Devotional study', color:1, pages:0 },
 { id:'caitanya', title:'Sri Caitanya-caritamrta', author:'Devotional study', color:2, pages:0 },
 { id:'devotion', title:'The Nectar of Devotion', author:'Devotional study', color:3, pages:0 },
 { id:'instruction', title:'The Nectar of Instruction', author:'Devotional study', color:0, pages:0 },
 { id:'isopanisad', title:'Sri Isopanisad', author:'Devotional study', color:1, pages:0 },
 { id:'krishna', title:'Krishna Book', author:'Devotional study', color:2, pages:0 },
];
export const verse = { title:'Bhagavad-gita 2.47', text:'Your part is to act. The fruits of action are beyond your claim. Let neither the desire for results nor attachment to inaction guide you.', url:'https://vedabase.io/en/library/bg/2/47/' };
export const empty = { prefs:defaultPrefs, docs:{}, revision:0 };
export const locales = { en:'en-US', bn:'bn-BD', hi:'hi-IN' };
export const copy = {
 bn:{Home:'প্রচ্ছদ','Daily Sadhana':'দৈনিক সাধনা','Japa Tracker':'জপ গণনা','Grantha Adhyayan':'গ্রন্থ অধ্যয়ন','Routine Planner':'রুটিন পরিকল্পনা','My Journey':'আমার যাত্রা',Analytics:'পরিসংখ্যান',Calendar:'ক্যালেন্ডার',Resources:'সম্পদ',Seva:'সেবা',Journal:'দিনলিপি',Achievements:'অর্জন',Settings:'সেটিংস','Study Hub':'পড়াশোনা',Wellbeing:'সুস্থতা',Notifications:'বিজ্ঞপ্তি','Save':'সংরক্ষণ','Cancel':'বাতিল','Today':'আজ'},
 hi:{Home:'मुखपृष्ठ','Daily Sadhana':'दैनिक साधना','Japa Tracker':'जप गणना','Grantha Adhyayan':'ग्रंथ अध्ययन','Routine Planner':'दिनचर्या','My Journey':'मेरी यात्रा',Analytics:'विश्लेषण',Calendar:'पंचांग',Resources:'संसाधन',Seva:'सेवा',Journal:'दैनंदिनी',Achievements:'उपलब्धियाँ',Settings:'सेटिंग्स','Study Hub':'अध्ययन',Wellbeing:'स्वास्थ्य',Notifications:'सूचनाएँ','Save':'सहेजें','Cancel':'रद्द करें','Today':'आज'},
};
export const tr = (lang, label) => copy[lang]?.[label] || label;
export const range = (n) => Array.from({length:n}, (_,i)=>i);
export const num = (value) => Number(value) || 0;
export const clamp = (n, min, max) => Math.max(min, Math.min(n,max));
export const id = () => globalThis.crypto.randomUUID();
export function dayKey(value = Date.now(), zone) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone:zone || undefined, year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(new Date(value));
  return ['year','month','day'].map(type=>parts.find(part=>part.type===type).value).join('-');
}
export function clock(value, zone) {
  return new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone||undefined}).format(new Date(value));
}
export function shift(date, n) {
  const d = new Date(date+'T12:00:00Z');
  d.setUTCDate(d.getUTCDate()+n);
  return d.toISOString().slice(0,10);
}
export function dateLabel(date, lang, options = {month:'long', day:'numeric', year:'numeric'}) {
  return new Intl.DateTimeFormat(locales[lang] || locales.en, {...options,timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
}
export const minutesAt = (t) => t ? num(t.slice(0,2))*60+num(t.slice(3,5)) : 0;
export const timeAt = (m) => String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
export function formatTime(t, lang='en') {
  if (!t) return '';
  if (lang==='en') return (num(t.slice(0,2))%12 || 12)+':'+t.slice(3,5)+(num(t.slice(0,2))<12?' AM':' PM');
  if(lang==='bn'&&/^\d{2}:\d{2}$/.test(t)){
    const hour=num(t.slice(0,2));
    const minute=num(t.slice(3,5));
    const period=hour<4?'রাত':hour<6?'ভোর':hour<12?'সকাল':hour<16?'দুপুর':hour<18?'বিকেল':hour<20?'সন্ধ্যা':'রাত';
    return period+' '+new Intl.NumberFormat('bn-BD').format(hour%12||12)+':'+new Intl.NumberFormat('bn-BD',{minimumIntegerDigits:2}).format(minute);
  }
  const time=new Date('2026-01-01T'+t+':00Z');
  return Number.isNaN(time.getTime())?t:new Intl.DateTimeFormat(locales[lang]||locales.en,{
    hour:'numeric',minute:'2-digit',timeZone:'UTC',
  }).format(time);
}
export const list = (docs, prefix) => Object.entries(docs).filter(([key,value])=>key.startsWith(prefix+':') && value).map(([key,value])=>({...value,id:key.slice(prefix.length+1)}));
export const doc = (docs, type, key, fallback={}) => docs[type+':'+key] || fallback;
export const chantingPeriod = time => time<'12:00'?'Morning':time<'17:00'?'Afternoon':'Evening';
export function dailyChantingFields(rounds) {
  const totals={morning:0,afternoon:0,evening:0};
  let hasPeriod=false;
  let before=0;
  let hasBefore=false;
  let latest='';
  for(const round of rounds){
    const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(round.time)?round.time:'';
    const period=String(time?chantingPeriod(time):round.period??'').toLowerCase();
    const count=num(round.count);
    if(Object.hasOwn(totals,period)){totals[period]+=count;hasPeriod=true;}
    if(time||round.before7)hasBefore=true;
    if(time?time<'07:00':round.before7)before+=count;
    if(time>latest)latest=time;
  }
  return {...(hasPeriod?totals:{}),...(hasBefore?{before}:{}),...(latest?{japaTime:latest}:{})};
}
export function indexPractice(docs) {
  const byDate=records=>{
    const index=new Map();
    for(const record of records){
      if(!index.has(record.date))index.set(record.date,[]);
      index.get(record.date).push(record);
    }
    return index;
  };
  return {rounds:byDate(list(docs,'round')),sessions:byDate(list(docs,'session')),services:byDate(list(docs,'seva').filter(record=>!record.scheduled))};
}
export const tracking=prefs=>prefs.profile==='Student Devotee'&&prefs.academicTracking===true;
export const studyVisible=prefs=>tracking(prefs)||!!prefs.enabledModules?.study;
export const visibleSession=(s,prefs)=>s?.kind!=='study'||tracking(prefs)||(!s.trackingOnly&&prefs.enabledModules?.study!==false);
export const studyMinutes=(sessions,prefs)=>sessions.reduce((total,s)=>
 total+(s.kind==='study'&&visibleSession(s,prefs)?num(s.minutes):0),0);

export function exportWorkspace(docs,prefs){
 return Object.fromEntries(Object.entries(docs).filter(([key,v])=>
  !(key.startsWith('session:')||key==='timer:active')||visibleSession(v,prefs)));
}

export function summary(docs, date, prefs, index) {
  const day = doc(docs,'day',date);
  const rounds = (index?index.rounds.get(date)||[]:list(docs,'round').filter(value=>value.date===date)).toSorted((a,b)=>a.at-b.at);
  const sessions = (index?index.sessions.get(date)||[]:list(docs,'session').filter(value=>value.date===date)).filter(s=>visibleSession(s,prefs));
  const services = index?index.services.get(date)||[]:list(docs,'seva').filter(value=>value.date===date&&!value.scheduled);
  const count = rounds.reduce((total,r)=>total+num(r.count),0);
  const reading = num(day.reading)+sessions.filter(s=>s.kind==='reading').reduce((n,s)=>n+num(s.minutes),0);
  const study = studyMinutes(sessions,prefs);
  const seva = num(day.seva)+services.reduce((n,s)=>n+num(s.minutes),0);
  const target = day.target || prefs.goal;
  return { day, rounds, count, reading, study, seva, target, sessions, arati:isAttended(day.arati), completed:count>=target, recorded:!!docs['day:'+date] || rounds.length>0 || sessions.length>0 || services.length>0 };
}
export function historicalGoal(docs,prefs,date,today,history=list(docs,'goal-target').sort((a,b)=>b.id.localeCompare(a.id))) {
 return num(doc(docs,'day',date).target)||num(history.find(entry=>entry.id<=date)?.goal)||(date===today?prefs.goal:null);
}
export function practiceOn(docs,date,prefs,today,index,history) {
 const row=summary(docs,date,prefs,index);
 const target=historicalGoal(docs,prefs,date,today,history);
 return {...row,target,completed:Boolean(target&&row.count>=target)};
}

export function streak(docs, today, prefs) {
  const history=list(docs,'goal-target').sort((a,b)=>b.id.localeCompare(a.id));
  const reached=date=>practiceOn(docs,date,prefs,today,undefined,history).completed;
  let date=reached(today)?today:shift(today,-1);
  let n=0;
  while (reached(date)) { n++; date=shift(date,-1); }
  return n;
}
export function interval(timer, now = Date.now()) {
  return Math.max(0,num(timer?.elapsed)+(timer?.started ? now-timer.started : 0));
}
export function totalDates(from,to,limit=366) {
  const dates=[];
  for (let date=from; date<=to && dates.length<limit; date=shift(date,1)) dates.push(date);
  return dates;
}
export function availableWindows(events, from, to, duration) {
  let cursor = from;
  const result=[];
  for (const event of [...events].sort((a,b)=>a.time.localeCompare(b.time))) {
    const start=minutesAt(event.time);
    if (start>=to) break;
    if (start-cursor>=duration) result.push({start:cursor,end:start});
    cursor=Math.max(cursor,start+num(event.duration));
  }
  if(to-cursor>=duration) result.push({start:cursor,end:to});
  return result;
}
export function weightedGpa(entries) {
  const weights=entries.reduce((sum,row)=>sum+num(row.credits),0);
  return weights ? entries.reduce((sum,row)=>sum+num(row.points)*num(row.credits),0)/weights : null;
}
export function attendanceStats(entries,target) {
  const present=entries.filter(row=>row.status==='Present').length;
  const total=present+entries.filter(row=>row.status==='Absent').length;
  const ratio=clamp(num(target),1,99)/100;
  return {present,total,percent:total?Math.round(present*100/total):null,recovery:Math.max(0,Math.ceil((total*ratio-present)/(1-ratio)-1e-9))};
}

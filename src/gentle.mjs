import {summary,indexPractice,dayKey,shift,list,tracking,dailyVerse} from './model.mjs'
import {calendarEvents,onDate} from './calendar-events.mjs'
import {calendarCities} from './vaishnava-calendar.mjs'
import {reminderState} from './reminders.mjs'

export const times={morning:'05:00',japa:'06:30',reading:'18:00',sleep:'21:30',missing:'20:30',yesterday:'09:00',calendar:'07:00',verse:'08:00',academic:'16:30',digital:'20:00',reports:'09:30',personal:'',mentor:'',admin:'',updates:''}
export const defaults={on:false,enabled:['japa','personal'],times:{},cap:3,snooze:30,private:true}
export function words(lang){
 const pick=(en,bn,hi)=>({en,bn,hi}[lang]||en)
 return {
 morning:pick('Morning practice','সকালের সাধনা','सुबह की साधना'),japa:pick('Japa','জপ','जप'),reading:pick('Reading & hearing','গ্রন্থপাঠ ও শ্রবণ','पठन और श्रवण'),
 sleep:pick('Bedtime & reflection','ঘুম ও আত্মচিন্তা','सोने का समय और चिंतन'),missing:pick('Incomplete daily records','আজকের অসম্পূর্ণ তথ্য','आज की अधूरी प्रविष्टियाँ'),yesterday:pick('Yesterday’s records','গতকালের তথ্য','कल की प्रविष्टियाँ'),
 calendar:pick('Ekadashi & festivals','একাদশী ও উৎসব','एकादशी और उत्सव'),verse:pick('Verse of the day','আজকের শ্লোক','आज का श्लोक'),academic:pick('Academic study','পড়াশোনা','पढ़ाई'),
 digital:pick('Digital Wellbeing','ডিজিটাল সুস্থতা','डिजिटल वेलबीइंग'),reports:pick('Weekly & monthly reports','সাপ্তাহিক ও মাসিক রিপোর্ট','साप्ताहिक और मासिक रिपोर्ट'),
 personal:pick('Scheduled reminders','নির্ধারিত রিমাইন্ডার','तय रिमाइंडर'),mentor:pick('Mentor updates','মেন্টরের খবর','मार्गदर्शक के अपडेट'),
 admin:pick('Announcements','ঘোষণা','घोषणाएँ'),updates:pick('App updates','অ্যাপ আপডেট','ऐप अपडेट'),
 generic:pick('Open Sadhana for an update.','বিস্তারিত জানতে সাধনা খুলুন।','जानकारी के लिए साधना खोलें।'),
 open:pick('Open','খুলুন','खोलें'),later:pick('Snooze','পরে মনে করান','बाद में'),mins:pick('min','মিনিট','मिनट'),
 japaOpen:pick('Open Japa','জপ খুলুন','जप खोलें'),dailyOpen:pick('Update records','তথ্য দিন','प्रविष्टि करें'),calendarOpen:pick('View calendar','ক্যালেন্ডার দেখুন','कैलेंडर देखें'),verseOpen:pick('Read verse','শ্লোক পড়ুন','श्लोक पढ़ें'),reportsOpen:pick('View report','রিপোর্ট দেখুন','रिपोर्ट देखें'),updatesOpen:pick('View update','আপডেট দেখুন','अपडेट देखें'),
 inspire:pick('Take a moment for today’s practice.','আজকের সাধনার জন্য একটু সময় নিন।','आज की साधना के लिए थोड़ा समय निकालें।'),
 chant:pick('A quiet moment for Japa.','জপের জন্য একটু নিরিবিলি সময় নিন।','जप के लिए कुछ समय निकालें।'),
 done:pick('Your recorded Japa goal is complete.','আজকের জপের লক্ষ্য পূর্ণ হয়েছে।','आज का जप लक्ष्य पूरा हुआ।'),
 japaMissing:pick('Today’s Japa record has not been updated yet.','আজকের জপের তথ্য এখনো দেওয়া হয়নি।','आज का जप अभी दर्ज नहीं हुआ है।'),
 studyMissing:pick('Today’s study time has not been recorded yet.','আজকের পড়ার সময় এখনো লেখা হয়নি।','आज की पढ़ाई का समय अभी दर्ज नहीं है।'),
 missingText:pick('Take a moment to review today’s records.','আজকের তথ্যগুলো একবার দেখে নিন।','आज की प्रविष्टियाँ देख लें।'),
 previous:pick('Review yesterday’s practice when convenient.','সুবিধামতো গতকালের সাধনার তথ্য দেখে নিন।','समय मिले तो कल की साधना की प्रविष्टियाँ देखें।'),
 tomorrow:pick('Tomorrow','আগামীকাল','कल'),fast:pick('Ekadashi','একাদশী','एकादशी'),parana:pick('Parana • check your calendar','পারণ • ক্যালেন্ডার দেখুন','पारण • कैलेंडर देखें'),
 bedtime:pick('A little reflection before resting?','বিশ্রামের আগে একটু আত্মচিন্তা করবেন?','विश्राम से पहले थोड़ा चिंतन करें।'),
 weekly:pick('Review last week’s practice.','গত সপ্তাহের সাধনা দেখুন।','पिछले सप्ताह की साधना देखें।'),
 monthly:pick('Review last month’s practice.','গত মাসের সাধনা দেখুন।','पिछले महीने की साधना देखें।'),
 reached:pick('Recorded usage reached a selected limit.','ব্যবহার নির্ধারিত সীমায় পৌঁছেছে।','दर्ज उपयोग चुनी सीमा तक पहुँच गया है।'),
 near:pick('Recorded usage is near your goal.','ব্যবহার নির্ধারিত সীমার কাছাকাছি।','दर्ज उपयोग चुनी सीमा के करीब है।'),
 phone:pick('Time to put the phone aside for rest?','বিশ্রামের আগে ফোনটি সরিয়ে রাখবেন?','विश्राम के लिए फोन अलग रखें?'),
 test:pick('Your gentle reminders are ready.','আপনার রিমাইন্ডার প্রস্তুত।','आपके रिमाइंडर तैयार हैं।')
 }
}

const known=v=>v!=null&&v!==''
const validTime=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)
export function preferredTime(p,k){
 return k==='japa'?earlier(p.deadline,30)||times.japa:k==='sleep'?earlier(p.sleep,30)||times.sleep:times[k]
}
export function allowed(p){
 return Object.keys(times).filter(k=>k!=='academic'||p.profile==='Student Devotee'&&(tracking(p)||p.enabledModules?.study))
}
function earlier(time,minutes){
 if(!validTime(time))return
 const n=+time.slice(0,2)*60+Number(time.slice(3))-minutes
 return n<0?undefined:String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
}
export function makePlan(docs,p,today,now,settings={},fresh=false,device={}){
 const s={...defaults,...settings},lang=p.language||'en',w=words(lang)
 const choose=(en,bn,hi)=>({bn,hi}[lang]||en)
 const active=allowed(p).filter(k=>s.on&&s.enabled.includes(k))
 const visible=k=>!p.hidden?.includes(k)
 const out={...s,enabled:active,labels:w,zone:p.zone||'',lang,from:p.quietFrom||'22:00',to:p.quietTo||'07:00',fresh:fresh?now:0,events:[],device}
 if(!s.on)return out
 const seen=new Set()
 function add(cat,id,date,time,text,route,target=date,extra={}){
  const key=id+'@'+date
  if(!active.includes(cat)||seen.has(key)||!validTime(time)||!text)return
  seen.add(key)
  out.events.push({cat,key,date,time,text:text.slice(0,210),route,target,...extra})
 }
 const at=k=>s.times?.[k]||times[k]
 const num=n=>Number(n).toLocaleString(lang)
 const remaining=n=>choose(n+' min remaining',num(n)+' মিনিট বাকি',num(n)+' मिनट शेष')
 const summaryAt=date=>summary(docs,date,p,index)
 const index=indexPractice(docs)
 const incomplete=r=>(visible('japa')&&!r.rounds.length)||(visible('arati')&&!known(r.day.arati))||
  (visible('reading')&&!known(r.day.reading)&&!r.sessions.some(x=>x.kind==='reading'))||
  (visible('hearing')&&p.hearingGoal>0&&!known(r.day.hearing))||
  (tracking(p)&&!r.studyRecorded)
 const study=p.profile==='Student Devotee'&&p.enabledModules?.study
 const tasks=study?[...list(docs,'assignments').filter(x=>x.status!=='Done'),...list(docs,'exams')]:[]
 const classes=study?list(docs,'timetable'):[]
 const personal=list(docs,'reminder')
 for(let i=0;i<30;i++){
  const d=shift(today,i),r=summaryAt(d),day=r.day,prev=shift(d,-1)
  const morning=[['arati',choose('Mangal Arati','মঙ্গল আরতি','मंगल आरती')],['tulasi',choose('Tulasi Arati','তুলসী আরতি','तुलसी आरती')],['guru',choose('Guru Puja','গুরুপূজা','गुरु पूजा')],['wake',choose('Morning routine','সকালের রুটিন','सुबह की दिनचर्या')]]
  if(visible('class')&&!known(day.class))morning.push(['class',choose('Bhagavatam class','ভাগবত ক্লাস','भागवतम् कक्षा')])
  const pending=morning.filter(([k])=>visible(k)&&!known(day[k])).map(([,v])=>v)
  if(pending.length)add('morning','morning',d,at('morning'),pending.join(' · '),'daily',d,{neutral:w.inspire})
  if(visible('japa')&&r.target>0){
   const left=r.target-r.count
   const body=!r.rounds.length?w.japaMissing:choose(left+' '+(left===1?'round':'rounds')+' remaining toward your Japa goal.', 'জপের লক্ষ্য পূরণে আরও '+num(left)+' রাউন্ড বাকি।','जप लक्ष्य के लिए '+num(left)+' माला शेष।')
   if(left>0)add('japa','japa',d,s.times?.japa||earlier(p.deadline,30)||times.japa,body,'japa',d,{neutral:w.chant})
   else if(s.completion&&i===0&&fresh)add('japa','done',d,at('japa'),w.done,'japa',d,{absolute:now+1500})
  }
  const rem=[['reading',p.reading-r.reading,choose('Reading','গ্রন্থপাঠ','पठन')],['hearing',p.hearingGoal-Number(day.hearing||0),choose('Hearing','শ্রবণ','श्रवण')]]
   .filter(([k,n])=>visible(k)&&n>0).map(([,n,label])=>label+' · '+remaining(n))
  if(rem.length)add('reading','reading',d,at('reading'),rem.join(' • '),'daily',d,{neutral:w.reading})
  if((visible('sleep')&&!day.sleep)||(visible('reflection')&&!day.reflection))add('sleep','sleep',d,s.times?.sleep||earlier(p.sleep,30)||times.sleep,w.bedtime,'daily')
  if(incomplete(r))add('missing','missing',d,at('missing'),w.missingText,'daily')
  if(incomplete(summaryAt(prev)))add('yesterday','yesterday',d,at('yesterday'),w.previous,'daily',prev)
  if(p.widgets?.includes('verse')!==false&&active.includes('verse')){
   const verse=dailyVerse(d)
   add('verse','verse',d,at('verse'),verse.ref+' · '+(verse.sanskrit[lang]||verse.sanskrit.en),'verse')
  }
  if(tracking(p)&&(!r.studyRecorded||p.academicGoal>r.study))add('academic','academic',d,at('academic'),r.studyRecorded?remaining(p.academicGoal-r.study):w.studyMissing,'academic',d,{neutral:w.academic})
  const week=new Date(d+'T12:00Z').getUTCDay()
  if(tasks.some(a=>a.date===d))add('academic','tasks',d,at('academic'),choose('Check today’s assignments and exams.','আজকের অ্যাসাইনমেন্ট ও পরীক্ষা দেখুন।','आज के कार्य और परीक्षाएँ देखें।'),'study')
  for(const c of classes.filter(c=>Number(c.weekday)===week))add('academic','class'+c.time,d,earlier(c.time,15)||c.time,choose('Upcoming class','পরবর্তী ক্লাস','अगली कक्षा')+' · '+c.time,'study')
  if(d.endsWith('-01')||week===1)add('reports','reports',d,at('reports'),[d.endsWith('-01')&&w.monthly,week===1&&w.weekly].filter(Boolean).join(' '),'reports')
  if(device.enabled)add('digital','digital',d,at('digital'),w.near,'digital',d,{usage:true})
  if(device.enabled&&s.phone&&visible('sleep'))add('digital','phone',d,earlier(p.sleep,15)||'21:45',w.phone,'digital',d,{usage:true,phone:true})
  for(const a of personal){
   if(a.date>d||(a.repeat!=='Daily'&&a.date!==d)||(['Study','Assignment','Exam','Class'].includes(a.category)&&!study))continue
   const state=reminderState(a,d,a.time,now)
   if(state.read||a.category==='Japa'&&(!visible('japa')||r.completed)||
    a.category==='Reading'&&(!visible('reading')||p.reading>0&&r.reading>=p.reading)||
    a.category==='Hearing'&&(!visible('hearing')||p.hearingGoal>0&&Number(day.hearing)>=p.hearingGoal)||
    a.category==='Arati'&&(!visible('arati')||known(day.arati))||
    a.category==='Sleep'&&!visible('sleep')||a.category==='Wake-up'&&!visible('wake'))continue
   if(out.events.some(e=>e.date===d&&e.time===a.time&&({Japa:'japa',Reading:'reading',Hearing:'reading',Arati:'morning',Sleep:'sleep',Study:'academic'})[a.category]===e.cat))continue
   add('personal','personal'+a.id,d,a.time,w.personal,'notifications',d,{reminder:a.id,...(state.snoozed?{absolute:a.snooze}:{})})
  }
 }

 if(active.includes('calendar')){
  const source=docs['vaishnava:active'],zone=source?.zone||p.zone||''
  const city=calendarCities.find(c=>c.zone===zone&&c.city.toLowerCase()===source?.city?.toLowerCase())
  const years=list(docs,'vaishnava-year').filter(y=>y.zone===zone&&y.city?.toLowerCase()===source?.city?.toLowerCase())
  const map=new Map(years.filter(y=>!y.id.includes('_')).map(y=>[y.id,y.events]))
  for(const y of years.filter(y=>city&&y.id.startsWith(city.id+'_')))map.set(y.id.slice(-4),y.events)
  const events=calendarEvents([...(source?.events||[]).filter(e=>!map.has(e.date.slice(0,4))),...[...map.values()].flat()])
  const first=dayKey(now,zone)
  for(let i=0;i<30;i++){
   const date=shift(first,i),next=shift(date,1)
   const titles=[]
   for(const e of events){
    if(e.category==='Parana'){
     if(e.date===date){
      const precise=validTime(e.time)&&!e.allDay
      const end=precise&&validTime(e.end)&&e.end>e.time?e.end:''
      add('calendar','parana',date,precise?e.time:at('calendar'),w.parana+(precise?' · '+e.time+(end?'–'+end:''):''),'calendar',date,{zone,end})
     }
    }else if(onDate(e,date))titles.push(e.title)
    else if(e.date===next)titles.push(w.tomorrow+' · '+e.title)
   }
   if(titles.length)add('calendar','calendar',date,at('calendar'),[...new Set(titles)].join(' • '),'calendar',date,{zone})
  }
 }
 return out
}

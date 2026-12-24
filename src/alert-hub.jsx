'use client'
import {useState,useEffect,useRef} from 'react'
import {Bell,Settings2} from 'lucide-react'
import {preferredTime,words,makePlan,defaults,times,allowed} from './gentle.mjs'
import {digital} from './digital-client'
import {dayKey,clock} from './model.mjs'
import {reminderRead} from './reminders.mjs'
import {useText} from './ui'

let serial=0
const pending=new Map()
function call(owner,action,args={}){
 return new Promise((resolve,reject)=>{
  const id=++serial
  const timer=setTimeout(()=>{pending.delete(id);reject(Error())},45000)
  pending.set(id,result=>{clearTimeout(timer);result?resolve(result):reject(Error())})
  window.alertReply=(id,result)=>{pending.get(id)?.(result);pending.delete(id)}
  window.Native.alerts(id,owner,action,JSON.stringify(args))
 })
}
export function useAlerts({user,docs,prefs,ready,go,today,status,syncedAt,refreshInbox,update,route}){
 const [state,set]=useState(null),[device,setDevice]=useState({})
 const enabled=typeof window!=='undefined'&&!!window.Native?.alerts
 const key='alerts-on:'+user.id
 const [opt,optIn]=useState(()=>{try{return enabled&&localStorage.getItem(key)==='1'}catch{return false}})
 const options={...defaults,...prefs.gentle}
 options.on=opt&&options.on
 const current=useRef()
 current.current={go,refreshInbox,docs,update,prefs}
 function open(item){
  const {go,refreshInbox,docs,update,prefs}=current.current
  const date=/^\d{4}-\d\d-\d\d$/.test(item.target)?item.target:today
  if(item.key.startsWith('remote:'))void refreshInbox('notification-read',{id:Number(item.key.slice(7))})
  if(item.reminder){
   const k='reminder:'+item.reminder
   if(docs[k])update({[k]:reminderRead(docs[k],date,true)})
  }
  switch(item.route){
   case 'daily': case 'calendar':go(item.route,{date});break
   case 'verse':go('home');setTimeout(()=>document.querySelector('.daily-verse,.verse')?.scrollIntoView({block:'center'}),300);break
   case 'academic':case 'study':go(allowed(prefs).includes('academic')?item.route:'notifications');break
   case 'reports':go(prefs.interfaceMode==='advanced'?'analytics':'analysis');break
   case 'updates':go('me',{section:'help'});window.dispatchEvent(new Event('show-release'));break
   case 'japa': case 'digital':go(item.route);break
   default:go('notifications')
  }
 }
 async function invoke(action,args){
  try{
   const response=await call(user.id,action,args)
   set(response)
   if(response.tap)open(response.tap)
  }catch{set(old=>({...old,error:true}))}
 }
 useEffect(()=>{
  if(!ready||!enabled)return
  const refresh=()=>invoke('state')
  refresh()
  window.addEventListener('usage-resume',refresh)
  const changed=()=>{refresh();void current.current.refreshInbox()}
  window.addEventListener('alerts-change',changed)
  return ()=>{window.removeEventListener('usage-resume',refresh);window.removeEventListener('alerts-change',changed)}
 },[ready,enabled,user.id])
 useEffect(()=>{
  if(!enabled||!ready||!options.on||!options.enabled.includes('digital'))return
  let live=true
  function load(){digital(user.id,'state').then(s=>{
   if(live)setDevice({enabled:!!(s.enabled&&s.local?.tracking&&s.local?.access),limit:s.options?.limit,limits:s.options?.limits})
  },()=>{if(live)setDevice({})})}
  load();window.addEventListener('usage-updated',load)
  return ()=>{live=false;window.removeEventListener('usage-updated',load)}
 },[user.id,ready,enabled,options.on,options.enabled.includes('digital'),route==='digital'])
 useEffect(()=>{
  if(!enabled||!ready)return
  const timer=setTimeout(()=>{
   try{
    const fresh=!!syncedAt&&Date.now()-syncedAt<300000&&status==='Synced'&&navigator.onLine
    const plan=makePlan(docs,prefs,today,Date.now(),options,fresh,device)
    plan.fresh=fresh?syncedAt:0
    void invoke('plan',plan)
   }catch{set(old=>({...old,error:true}))}
  },180)
  return ()=>clearTimeout(timer)
 },[ready,enabled,user.id,docs,today,status,Math.floor(syncedAt/120000),opt,state?.allowed,device])
 if(!enabled)return null
 const history=Object.values(state?.history||{}).filter(i=>!i.key.startsWith('remote:')&&!i.reminder)
 return {state,options,history,invoke,open,optIn:v=>{localStorage.setItem(key,v?'1':'0');optIn(v)}}
}

export function localRows(alerts,prefs){
 return (alerts?.history||[]).map(event=>({key:event.key,title:words(prefs.language)[event.cat],detail:event.text,Icon:Bell,
  day:dayKey(event.at,prefs.zone),time:clock(event.at,prefs.zone),unread:!event.read,event}))
}

export const langText=lang=>(en,bn,hi)=>lang==='bn'?bn:lang==='hi'?hi:en
export function AlertPanel({alerts,prefs,savePrefs}){
 const t=useText(),l=langText(prefs.language),w=words(prefs.language)
 const {state,options:s,invoke,optIn}=alerts
 const save=patch=>savePrefs({gentle:{...s,...patch}})
 const toggle=k=>save({enabled:s.enabled.includes(k)?s.enabled.filter(x=>x!==k):[...s.enabled,k]})
 const enabled=!!state?.allowed
 const system=l('Android settings','Android সেটিংস','Android सेटिंग')
 function switcher(label,checked,change){return <label className="gentle-switch"><input type="checkbox" checked={!!checked} onChange={e=>change(e.target.checked)}/>{label}</label>}
 return <section className="panel gentle-panel">
  <div className="row between"><h2><Bell size={20}/> {l('Gentle reminders','মৃদু স্মরণবার্তা','सौम्य रिमाइंडर')}</h2><span className="badge">{t(enabled?'On':'Off')} · Android</span></div>
  <p>{l('Choose what matters to you. Android may delay alerts to save battery.','আপনার পছন্দের বিষয় বেছে নিন। ব্যাটারি সাশ্রয়ে Android বার্তা দিতে দেরি করতে পারে।','अपनी पसंद चुनें। बैटरी बचाने के लिए Android रिमाइंडर में देरी कर सकता है।')}</p>
  {switcher(l('Remind me on this phone','এই ফোনে মনে করিয়ে দিন','इस फ़ोन पर याद दिलाएँ'),s.on,v=>{optIn(v);save({on:v})})}
  {state?.error&&<p role="alert">{l('Could not refresh reminders.','রিমাইন্ডার হালনাগাদ হয়নি।','रिमाइंडर अपडेट नहीं हुए।')}</p>}
  {s.on&&<>
  {!enabled&&<p role="status">{l('Allow notifications for practice, goals and festivals. You can keep using Sadhana without alerts.','সাধনা, লক্ষ্য ও উৎসবের বার্তার জন্য অনুমতি দিন। অনুমতি ছাড়াও অ্যাপ চলবে।','साधना, लक्ष्य और त्योहारों की सूचना के लिए अनुमति दें। अनुमति के बिना भी ऐप चलेगा।')}</p>}
  <div className="row">{state&&!enabled&&!state.asked&&<button className="primary" onClick={()=>invoke('permission')}>{l('Allow notifications','অনুমতি দিন','अनुमति दें')}</button>}
  <button className="secondary" onClick={()=>invoke('settings')}>{system}</button>
  {enabled&&<button className="secondary" onClick={()=>invoke('test')}>{l('Test notification','পরীক্ষামূলক বার্তা','परीक्षण सूचना')}</button>}</div>
  <small>{l('Use the gear for channel sound and vibration.','শব্দ ও কম্পনের জন্য গিয়ার আইকন চাপুন।','ध्वनि और कंपन के लिए गियर दबाएँ।')}</small>
  {allowed(prefs).map(k=><div className="gentle-line" key={k}>
   {switcher(w[k],s.enabled.includes(k),()=>toggle(k))}
   {s.enabled.includes(k)&&times[k]&&<input aria-label={w[k]} type="time" value={s.times?.[k]||preferredTime(prefs,k)} onChange={e=>save({times:{...s.times,[k]:e.target.value}})}/>}
   {state?.disabled?.includes(k)&&<small>{t('Off')}</small>}
   {s.enabled.includes(k)&&<button className="icon-btn" aria-label={system+' · '+w[k]} onClick={()=>invoke('settings',{group:k})}><Settings2 size={16}/></button>}
  </div>)}
  {s.enabled.includes('japa')&&switcher(l('Celebrate Japa completion','জপের লক্ষ্য পূরণ হলে জানান','जप पूरा होने पर बताएँ'),s.completion,v=>save({completion:v}))}
  {s.enabled.includes('digital')&&switcher(l('Phone use before bed','শোবার আগে ফোন ব্যবহার','सोने से पहले फ़ोन का उपयोग'),s.phone,v=>save({phone:v}))}
  {s.enabled.includes('calendar')&&switcher(l('Allow calendar alerts in quiet hours','নীরব সময়ে ক্যালেন্ডার বার্তা দিন','शांत समय में कैलेंडर सूचनाएँ दें'),s.calendarQuiet,v=>save({calendarQuiet:v}))}
  {switcher(l('Hide details on lock screen','লক স্ক্রিনে বিস্তারিত লুকান','लॉक स्क्रीन पर विवरण छिपाएँ'),s.private,v=>save({private:v}))}
  <div className="gentle-line">
   <label>{l('Daily limit','দৈনিক সীমা','दैनिक सीमा')} <select value={s.cap} onChange={e=>save({cap:+e.target.value})}>{[1,2,3,4,5,6,8,10].map(n=><option key={n} value={n}>{n.toLocaleString(prefs.language)}</option>)}</select></label>
   <label>{w.later} <select value={s.snooze} onChange={e=>save({snooze:+e.target.value})}>{[10,15,30,60].map(n=><option key={n} value={n}>{n.toLocaleString(prefs.language)} {w.mins}</option>)}</select></label>
  </div>
  {s.enabled.some(k=>['mentor','admin'].includes(k))&&<small role="status">{state?.registered?l('Push registered','পুশ নিবন্ধিত','पुश पंजीकृत'):l('Remote alerts are unavailable. Check the inbox in Sadhana.','পুশ বার্তা চালু নেই। সাধনার ইনবক্স দেখুন।','पुश उपलब्ध नहीं। साधना का इनबॉक्स देखें।')}</small>}
  </>}
 </section>
}

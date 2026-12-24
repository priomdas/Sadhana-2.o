'use client'
import {Megaphone,ChevronDown,Eye} from 'lucide-react'
import {useState} from 'react'
import {langText} from './alert-hub'
import {words} from './gentle.mjs'
import {Modal,useText} from './ui'

export default function Announcements({user,lang}){
 const t=useText(),l=langText(lang),title=words(lang).admin
 const [preview,set]=useState(null),[busy,wait]=useState(false),[status,tell]=useState('')
 async function submit(action,values){
  if(busy)return
  wait(true);tell('')
  try{
   const res=await fetch('/api/push',{method:'POST',headers:{'X-Sadhana-Account':user.id,'Content-Type':'application/json'},body:JSON.stringify({action,...values})})
   if(!res.ok)throw Error()
   const data=await res.json()
   if(action==='preview')set({...values,count:data.count||0,id:crypto.randomUUID()})
   else{
    set(null)
    tell(l('Announcement saved. Delivery is not confirmed.','ঘোষণা সংরক্ষিত হয়েছে। পৌঁছানোর নিশ্চয়তা এখনো নেই।','घोषणा सहेजी गई। डिलीवरी की पुष्टि नहीं हुई।'))
   }
  }catch{set(null);tell(l('Could not save. Check permissions, dates and the hourly limit.','সংরক্ষণ হয়নি। অনুমতি, সময় ও ঘণ্টার সীমা দেখুন।','सहेजा नहीं गया। अनुमति, तारीख और घंटे की सीमा जाँचें।'))}
  finally{wait(false)}
 }
 const audience={members:l('All registered members','সব নিবন্ধিত সদস্য','सभी पंजीकृत सदस्य'),mentors:l('Mentors only','শুধু মেন্টর','केवल मार्गदर्शक')}
 const destinations={notifications:t('Notifications'),home:t('Home'),calendar:t('Calendar'),analysis:t('Analysis')}
 const date=v=>v?new Date(v).toLocaleString(lang):l('Now','এখন','अभी')
 return <details className="panel admin-fold"><summary><Megaphone size={21} aria-hidden="true"/>{title}<ChevronDown size={18} aria-hidden="true"/></summary>
 <form className="admin-compose" onSubmit={e=>{
  e.preventDefault()
  const a=Object.fromEntries(new FormData(e.currentTarget))
  submit('preview',{...a,due:a.due?new Date(a.due).toISOString():null,expires:new Date(a.expires).toISOString()})
 }}>
  <label>{l('Title','শিরোনাম','शीर्षक')}<input required name="title" maxLength={90}/></label>
  <label>{l('Public message','সবার জন্য বার্তা','सार्वजनिक संदेश')}<textarea rows={4} required name="message" maxLength={450}/></label>
  <label>{l('Audience','প্রাপক','प्राप्तकर्ता')}<select name="audience" defaultValue="mentors">{Object.entries(audience).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
  <label>{l('Open','খুলুন','खोलें')}<select name="destination">{Object.entries(destinations).map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>
  <label>{l('Schedule (optional)','সময়সূচি (ঐচ্ছিক)','समय (वैकल्पिक)')}<input name="due" type="datetime-local"/></label>
  <label>{l('Expires','মেয়াদ শেষ','समाप्ति')}<input required name="expires" type="datetime-local"/></label>
  <footer><small>{l("Leave the schedule blank to send now. Times use this device’s clock.","এখনই পাঠাতে সময়সূচি ফাঁকা রাখুন। সময় এই ডিভাইস অনুযায়ী।","अभी भेजने के लिए समय खाली छोड़ें। समय इस डिवाइस के अनुसार है।")}</small><button className="primary" disabled={busy}><Eye size={16} aria-hidden="true"/>{l('Preview','প্রিভিউ','पूर्वावलोकन')}</button></footer>
 </form>
 {status&&<p role="status">{status}</p>}
 {preview&&<Modal title={title} close={()=>!busy&&set(null)}>
  <div className="gentle-panel admin-preview">
   <strong>{preview.title}</strong><p>{preview.message}</p>
   <p>{audience[preview.audience]} · {preview.count.toLocaleString(lang)} · {destinations[preview.destination]}</p>
   <small>{date(preview.due)} – {date(preview.expires)}</small>
   <button className="primary" disabled={busy||!preview.count} onClick={()=>submit('announce',{...preview,confirmed:true})}>{l('Confirm broadcast','ঘোষণা পাঠানো নিশ্চিত করুন','घोषणा की पुष्टि करें')}</button>
   <button className="secondary" disabled={busy} onClick={()=>set(null)}>{t('Cancel')}</button>
  </div>
 </Modal>}
 </details>
}

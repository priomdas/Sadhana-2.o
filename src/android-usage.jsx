'use client';
import {useState} from 'react';
import {Smartphone} from 'lucide-react';
import {usage} from './digital-client';
import {useText} from './ui';

export function deviceText(lang,en,bn,hi){
 return lang==='bn'?bn:lang==='hi'?hi:en
}
export function AndroidUsage({user,state,lang,refresh,privacy,waiting}){
 const t=useText(),l=(...a)=>deviceText(lang,...a)
 const [busy,setBusy]=useState(false),[error,setError]=useState(false),[erase,setErase]=useState(false)
 const a=state.local
 async function act(cmd,values){
  setBusy(true);setError(false)
  try{
   const result=await usage()(user,cmd,values)
   if(cmd==='grant'&&result.access)await usage()(user,'return')
   setErase(false)
   await refresh()
  }catch{setError(true)}finally{setBusy(false)}
 }
 const toggle=(label,on,change)=><label className="v3-toggle"><strong>{label}</strong><input type="checkbox" role="switch" disabled={busy} checked={on} onChange={e=>change(e.target.checked)}/></label>
 return <section className="dw-native v3-panel no-print">
 <div className="row"><Smartphone size={19}/><strong>{l('This phone','এই ফোন','यह फ़ोन')}</strong></div>
 {!a.supported?<p>{l('Requires Android 9 or later.','Android ৯ বা পরবর্তী সংস্করণ প্রয়োজন।','Android 9 या नया संस्करण आवश्यक है।')}</p>:<>
 <p>{l('Estimate interactive screen time, unlocks and app use from now on. No content is read. Reports stay on this phone unless you choose sync. Sharing is separate.',
 'এখন থেকে স্ক্রিন চালু থাকার সময়, আনলক ও অ্যাপ ব্যবহারের হিসাব হবে। কোনো কনটেন্ট পড়া হবে না। সিঙ্ক চালু না করলে হিসাব এই ফোনেই থাকবে। শেয়ার করা আলাদা সিদ্ধান্ত।',
 'अब से स्क्रीन समय, अनलॉक और ऐप उपयोग का अनुमान लगेगा। सामग्री नहीं पढ़ी जाएगी। सिंक के बिना रिपोर्ट इसी फ़ोन पर रहेगी। साझा करना अलग विकल्प है।')}</p>
 {a.tracking?<><small role="status">{waiting?l('Sync pending · retry on refresh','সিঙ্ক বাকি · রিফ্রেশ করলে আবার চেষ্টা হবে','सिंक लंबित · रीफ़्रेश पर फिर प्रयास होगा'):a.send?t('Sync device usage'):l('Local only','শুধু এই ফোনে','केवल इस फ़ोन पर')}</small>
 {!a.count&&<p>{l('Use your phone for a few minutes, then return to refresh your first estimate.','ফোন কয়েক মিনিট ব্যবহার করে এখানে ফিরে আসুন। তখন প্রথম হিসাব দেখা যাবে।','कुछ मिनट फ़ोन उपयोग करके पहले अनुमान के लिए वापस आएँ।')}</p>}
 <button disabled={busy} className="secondary" onClick={()=>act('stop')}>{l('Stop collection','হিসাব রাখা বন্ধ করুন','संग्रह रोकें')}</button>
 {state.syncing&&<>
 {toggle(l('Upload daily summaries from this phone','এই ফোনের দৈনিক সারাংশ আপলোড করুন','इस फ़ोन के दैनिक सारांश अपलोड करें'),a.send,on=>act('send',{on}))}
 {a.send&&toggle(l('Include app names, IDs and minutes','অ্যাপের নাম, আইডি ও সময় যুক্ত করুন','ऐप के नाम, आईडी और मिनट शामिल करें'),a.details,details=>act('send',{on:true,details}))}
 </>}
 </>:state.enabled&&<button disabled={busy} className="primary" onClick={()=>act('grant')}>{l('Grant Usage Access','ব্যবহারের অনুমতি দিন','उपयोग की अनुमति दें')}</button>}
 {privacy&&(a.count>0||a.tracking)&&<button className="secondary" disabled={busy} onClick={()=>erase?act('erase'):setErase(true)}>{erase?t('Confirm')+' · ':''}{l('Erase on this phone','এই ফোনের হিসাব মুছুন','इस फ़ोन का डेटा मिटाएँ')}</button>}
 {error&&<small role="alert">{t('Unavailable · Retry')}</small>}
 </>}
 </section>
}

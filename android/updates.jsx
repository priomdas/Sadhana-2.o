import {useEffect,useSyncExternalStore} from 'react'
import {Modal,Lotus} from '../src/ui'
import {buildLabel} from '../src/release.mjs'
import './updates.css'

const messages={
 demo:['Internal test · Offline APK','অভ্যন্তরীণ পরীক্ষা · অফলাইন APK','आंतरिक परीक्षण · ऑफ़लाइन APK'],
 check:['Check for updates','আপডেট খুঁজুন','अपडेट जाँचें'],
 last:['Last checked','শেষবার পরীক্ষা','पिछली जाँच'],
 checking:['Checking…','খোঁজা হচ্ছে…','जाँच जारी है…'],
 current:['You’re up to date','সর্বশেষ সংস্করণ চলছে','ऐप नवीनतम है'],
 empty:['No published release yet','কোনো সংস্করণ প্রকাশ হয়নি','अभी कोई रिलीज़ नहीं है'],
 available:['A new update is available','নতুন আপডেট এসেছে','नया अपडेट उपलब्ध है'],
 optional:['Optional update','ঐচ্ছিক আপডেট','वैकल्पिक अपडेट'],
 recommended:['Recommended for a better experience','আরও ভালো অভিজ্ঞতার জন্য প্রস্তাবিত','बेहतर अनुभव के लिए सुझाया गया'],
 required:['Required for security or compatibility. Sync before installing.','নিরাপত্তা বা সামঞ্জস্যের জন্য প্রয়োজন। আগে সিঙ্ক করুন।','सुरक्षा या संगतता के लिए ज़रूरी है। पहले सिंक करें।'],
 latest:['Latest release','সর্বশেষ সংস্করণ','नवीनतम संस्करण'],
 installed:['Installed','ইনস্টল করা আছে','इंस्टॉल किया गया'],
 download:['Download & update','ডাউনলোড ও আপডেট করুন','डाउनलोड और अपडेट करें'],
 later:['Remind me later','পরে মনে করিয়ে দিন','बाद में याद दिलाएँ'],
 retry:['Retry','আবার চেষ্টা করুন','फिर कोशिश करें'],
 cancel:['Cancel download','ডাউনলোড বাতিল করুন','डाउनलोड रद्द करें'],
 downloading:['Downloading…','ডাউনলোড হচ্ছে…','डाउनलोड जारी है…'],
 verifying:['Verifying the APK…','APK যাচাই হচ্ছে…','APK की जाँच जारी है…'],
 rejected:['Verification failed. File removed.','যাচাই ব্যর্থ। ফাইল মুছে ফেলা হয়েছে।','जाँच विफल। फ़ाइल हटा दी गई।'],
 unsupported:['This release needs a newer Android version.','আরও নতুন Android সংস্করণ প্রয়োজন।','नया Android संस्करण चाहिए।'],
 space:['Free up storage and retry.','স্টোরেজ খালি করে আবার চেষ্টা করুন।','जगह खाली करके फिर प्रयास करें।'],
 cancelled:['Download cancelled','ডাউনলোড বাতিল হয়েছে','डाउनलोड रद्द हुआ'],
 error:['Connection interrupted. Check your network and retry.','সংযোগ বিচ্ছিন্ন। নেটওয়ার্ক দেখে আবার চেষ্টা করুন।','कनेक्शन टूटा। नेटवर्क जाँचकर फिर प्रयास करें।'],
 invalid:['Release information could not be verified.','আপডেটের তথ্য যাচাই করা যায়নি।','रिलीज़ की जानकारी सत्यापित नहीं हुई।'],
 permission:['Allow installs from Sadhana in Android settings. Return here to confirm.','Android সেটিংসে Sadhana থেকে ইনস্টলের অনুমতি দিয়ে ফিরে আসুন।','Android सेटिंग में Sadhana से इंस्टॉल करने की अनुमति देकर वापस आएँ।'],
 settings:['Open settings','সেটিংস খুলুন','सेटिंग खोलें'],
 denied:['Permission not granted','অনুমতি দেওয়া হয়নি','अनुमति नहीं मिली'],
 ready:['Verified • Ready to install','যাচাই সম্পন্ন • ইনস্টলের জন্য প্রস্তুত','सत्यापित • इंस्टॉल के लिए तैयार'],
 install:['Open Android installer','Android ইনস্টলার খুলুন','Android इंस्टॉलर खोलें'],
 blocked:['Finish timers, save and sync. Continue in My Account → Help & guided setup.','টাইমার শেষ করে সেভ ও সিঙ্ক করুন। আমার অ্যাকাউন্ট → সহায়তা থেকে চালিয়ে যান।','टाइमर समाप्त करें, सहेजें और सिंक करें। मेरा खाता → सहायता से आगे बढ़ें।'],
 failed:['Installation failed. Retry or check storage.','ইনস্টল হয়নি। স্টোরেজ দেখে আবার চেষ্টা করুন।','इंस्टॉल नहीं हुआ। स्टोरेज जाँचें।'],
 stopped:['Installation cancelled','ইনস্টল বাতিল হয়েছে','इंस्टॉल रद्द हुआ'],
 restart:['Reopen Sadhana to confirm the version.','সংস্করণ নিশ্চিত করতে আবার খুলুন।','संस्करण जाँचने के लिए फिर खोलें।'],
 updated:['Update installed','আপডেট সম্পন্ন','अपडेट हो गया'],
 notes:['What’s new','নতুন কী আছে','नया क्या है'],
 keep:['Compatible updates keep your records. Do not uninstall.','সামঞ্জস্যপূর্ণ আপডেটে রেকর্ড থাকবে। আনইনস্টল করবেন না।','संगत अपडेट में रिकॉर्ड सुरक्षित रहते हैं। ऐप न हटाएँ।']
}
const translate=lang=>key=>messages[key]?.[{en:0,bn:1,hi:2}[lang]??0]||''
const native=window.Native
const installed=JSON.parse(native?.installed?.()||'{}')
const listeners=new Set()
let info={state:'',open:false},manual=false
function set(next){info=next;listeners.forEach(fn=>fn())}
function subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
const useInfo=()=>useSyncExternalStore(subscribe,()=>info)
const ongoing=s=>['checking','downloading','verifying'].includes(s)
function snoozeKey(r){return 'android-later-'+r.versionCode}
function later(){
 if(info.release)try{localStorage.setItem(snoozeKey(info.release),String(Date.now()+86400000))}catch{}
 set({...info,open:false})
}
function check(){
 manual=true
 native.update('check')
}
if(native?.update){
 window.onUpdate=data=>{
  let open=info.open
  if(data.state==='available'){
   let snoozed=false
   try{snoozed=Number(localStorage.getItem(snoozeKey(data.release)))>Date.now()}catch{}
   open=manual||!snoozed
  }else if(['current','empty','unsupported','invalid','updated'].includes(data.state))open=false
  if(data.state!=='checking')manual=false
  set({...data,open})
 }
 function refresh(){
  if(!info.open&&!ongoing(info.state)&&!['ready','permission','denied','blocked','stopped','failed'].includes(info.state))native.update('auto')
 }
 window.addEventListener('show-release',()=>info.release&&info.state==='available'?set({...info,open:true}):check())
 window.addEventListener('usage-resume',refresh)
 refresh()
}
function Notes({r,lang}){
 return <ul>{(r.notes[lang]||r.notes.en).map((note,i)=><li key={i}>{note}</li>)}</ul>
}
export function UpdatePanel({lang}){
 const {state,release:r,last}=useInfo(),t=translate(lang)
 if(!native?.update)return null
 const available=r?.versionCode>installed.code&&state!=='unsupported'
 return <section className="update-panel">
  <strong><Lotus size={21}/> {buildLabel}</strong>
  <small>{t('last')} · {last?new Date(last).toLocaleString(lang):'—'}</small>
  <div role="status">{t(state)}</div>
  {available&&<button className="primary" onClick={()=>set({...info,open:true})}>● {t('latest')} · {r.versionName} ({r.versionCode})</button>}
  <button className="secondary" disabled={ongoing(state)} onClick={check}>{t('check')}</button>
  {r&&<details><summary>{t('notes')} · {r.versionName} ({r.versionCode})</summary><Notes r={r} lang={lang}/></details>}
 </section>
}
export function UpdateHost({lang,safe,quiet}){
 const {release:r,state,bytes,open}=useInfo(),t=translate(lang)
 useEffect(()=>{
  window.safeToInstall=()=>!!(safe&&!quiet&&info.open&&document.querySelector('dialog.android-update[open]')&&!window.networkBusy?.()&&!window.usageBusy?.()&&!document.querySelector('dialog[open]:not(.android-update)'))
  return ()=>{delete window.safeToInstall}
 },[safe,quiet])
 if(!open||!r||quiet||r.versionCode<=installed.code)return null
 const size=n=>(n/1048576).toLocaleString(lang,{maximumFractionDigits:2})+' MB'
 const needsSettings=['permission','denied'].includes(state)
 const ready=['ready','stopped','blocked','failed'].includes(state)
 const level=installed.code<r.minimumVersionCode?'required':r.importance
 return <Modal className="android-update" lang={lang} focusHeading title={t('available')} close={later}>
  <div className="update-body">
   {r.offlineDemo&&<small>{t("demo")}</small>}
   <strong><Lotus size={26}/> {t(level)}</strong>
   <div className="update-version">SADHANA v{r.versionName} · {r.versionCode}</div>
   <small>{t('installed')} · {installed.name} ({installed.code})</small>
   <small>{new Date(r.date).toLocaleDateString(lang)} · {size(r.bytes)}</small>
   <h3>{t('notes')}</h3><Notes r={r} lang={lang}/>
   <small>{t('keep')}</small>
   {state!=='available'&&<div role="status">{t(state)}</div>}
   {state==='downloading'&&<><progress aria-label={t(state)} value={bytes} max={r.bytes}/><small aria-live="off">{new Intl.NumberFormat(lang,{style:'percent'}).format(Math.min(1,bytes/r.bytes))} · {size(bytes)} / {size(r.bytes)}</small>
    <button className="secondary" onClick={()=>native.update('cancel')}>{t('cancel')}</button></>}
   {ready&&!safe&&<small>{t('blocked')}</small>}
   {!ongoing(state)&&state!=='restart'&&<button className="primary" disabled={ready&&!safe} onClick={()=>native.update(needsSettings?'settings':ready?'install':'download')}>{t(needsSettings?'settings':ready?'install':state==='available'?'download':'retry')}</button>}
   <button className="secondary" onClick={later}>{t('later')}</button>
  </div>
 </Modal>
}

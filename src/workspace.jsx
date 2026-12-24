'use client';
import AndroidDownload from './android-download';
import {feedback,usePullSync} from './interaction';
import { useMemo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {restFor as nativeRest} from './rest.mjs';
import {usage,refreshUsage,setBedtimes} from './digital-client';
import {archived,withoutArchived,tracking} from './academic-model.mjs';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Leaf, Bell, BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronRight, CircleHelp, Compass, Ellipsis, GraduationCap, HandHeart, Heart, House, LayoutGrid, NotebookPen, PanelLeftClose, PanelLeftOpen, Settings2, ShieldCheck, Timer, Trophy, UserRound, Users, X } from 'lucide-react';
import { shift, attendance, chantingPeriod, clock, dayKey, dateLabel, defaultPrefs, doc, id, summary, tr } from './model.mjs';
import { translate } from './localization.mjs';
import { Field, Language, Loading, Lotus, Modal, SectionGuidesVisible } from './ui';
import { detailsFor, widgetLabels } from './personalization.mjs';
import { quietHours, visibleReminders } from './reminders.mjs';
import Onboarding from './onboarding';
import useWorkspace from './use-workspace';
import { Daily, Japa, Focus, Library, Journal, Seva, Wellbeing, Resources, QuickPractice } from './practice';
import { Analytics, Journey, Achievements, Calendar } from './reports';
import { Preferences, Connected } from './settings';
import {useAlerts} from './alert-hub';
import { NotificationPopup, Notifications } from './notifications';
import { canAccessAdministration, connectedApi } from './connected';
import { AccountEntry, PasswordReset } from './account';
import Profile from './profile';
import EssentialDay from './essential';
import BasicAnalysis from './basic-analysis';
import { experienceFor, moduleForRoute } from './experience.mjs';
import { ModuleDisabled } from './experience-account';
import { historicalGoal } from './essential-model.mjs';
import { release } from './release.mjs';
import ReleaseNotice from './release-notice';

const Dashboard=dynamic(()=>import('./dashboard'),{loading:Loading});
const Planner=dynamic(()=>import('./student').then(module=>module.Planner),{loading:Loading});
const Study=dynamic(()=>import('./student').then(module=>module.Study),{loading:Loading});
const ExperienceAccount=dynamic(()=>import('./experience-account'),{loading:Loading});
const SimpleSetup=dynamic(()=>import('./simple-setup'),{loading:Loading});

const Digital=dynamic(()=>import('./digital'),{loading:Loading});
const groups=[
 ['Sadhana',[['home','Home',House],['daily','Daily Sadhana',LayoutGrid],['japa','Japa Tracker',Lotus],['library','Grantha Adhyayan',BookOpen],['seva','Seva',HandHeart],['calendar','Calendar',CalendarDays]]],
 ['Progress',[['analysis','Sadhana Analysis',ChartNoAxesColumnIncreasing],['achievements','Achievements',Trophy]]],
 ['Personal tools',[['planner','Routine Planner',CalendarDays],['focus','Focus Mode',Timer],['journal','Journal',NotebookPen],['wellbeing','Wellbeing',Heart],['resources','Resources',BookOpen]]],
 ['Study',[['study','Study Hub',GraduationCap]]],
 ['Connections',[['mentor','Mentor Connect',Heart],['community','Community',Users]]],
];
const compactBengali={daily:'সাধনা',analysis:'হিসাব',study:'পড়াশোনা',calendar:'পঞ্জিকা',me:'আমার'};
const analysisTabs=[['analysis','Overview'],['analytics','Detailed analysis'],['journey','My Bhakti Journey']];
const all=[['academic','Academic Study Tracking',GraduationCap],['digital','Digital Wellbeing',Leaf],['digital-privacy','Digital Wellbeing Privacy',ShieldCheck],...groups.flatMap(group=>group[1]),['sadhana','Daily Sadhana',Lotus],['analytics','Analytics',ChartNoAxesColumnIncreasing],['journey','My Journey',Compass],['me','My Account',UserRound],['settings','Settings',Settings2],['account-settings','Account settings',Settings2],['notifications','Notifications',Bell],['account','Profile',UserRound],['privacy','Privacy',ShieldCheck],['admin','Administration',ShieldCheck]];
const mobileGroups=[
 ['Daily Practice',['sadhana','japa','library','seva','planner','focus']],
 ['Progress',['analysis','journal','achievements']],
 ['Explore',['resources','calendar','community','mentor']],
 ['Personal',['me','study','wellbeing','account','settings','notifications','privacy','admin']],
];
const byKey=Object.fromEntries(all.map(([key,label,Icon])=>[key,{label,Icon}]));
const views={academic:dynamic(()=>import('./academic'),{loading:Loading}),digital:Digital,'digital-privacy':Digital,daily:Daily,sadhana:EssentialDay,analysis:BasicAnalysis,me:ExperienceAccount,japa:Japa,focus:Focus,library:Library,journal:Journal,seva:Seva,wellbeing:Wellbeing,resources:Resources,analytics:Analytics,journey:Journey,achievements:Achievements,calendar:Calendar,planner:Planner,study:Study,settings:Preferences,'account-settings':Preferences,privacy:Preferences,account:Profile,notifications:Notifications,community:Connected,mentor:Connected,admin:Connected};
const special=['reset','onboarding'];
const widgetKeys=Object.keys(widgetLabels);

export default function Workspace() {
 const storage=useWorkspace();
 if(!storage.account?.user)return <AccountEntry account={storage.account} refresh={storage.refresh}/>;
 return <SignedInWorkspace key={storage.account.user.id} storage={storage}/>;
}

function SignedInWorkspace({storage}) {
 const {docs,update:writeDocs,account,status}=storage;
 useEffect(()=>{
  const native=usage(),id=account.user.id
  if(!native)return
  let mounted=true
  const refresh=async()=>{
   try{
    await native(id,'return')
    if(!mounted)return
    const info=await refreshUsage(id)
    if(mounted)window.dispatchEvent(new CustomEvent('usage-updated',{detail:{id,info}}))
   }catch{}
  }
  refresh()
  window.addEventListener('usage-resume',refresh)
  window.addEventListener('online',refresh)
  return ()=>{mounted=false;window.removeEventListener('usage-resume',refresh);window.removeEventListener('online',refresh)}
 },[account.user.id])
 const ready=storage.ready&&storage.hydrated;
 useLayoutEffect(()=>{
  if(!ready||!usage())return
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone
  const now=dayKey(Date.now(),zone)
  const beds=[-2,-1,0,1].map(offset=>nativeRest(docs,shift(now,offset),zone).bedAt).filter(Number.isFinite)
  setBedtimes(account.user.id,beds)
  return ()=>setBedtimes(account.user.id,null)
 },[ready,docs,account.user.id])
 const basePrefs=useMemo(()=>withoutArchived({...defaultPrefs,...docs['prefs:main']},archived(docs).map(a=>a.key)),[docs]);
 const experience=useMemo(()=>experienceFor(docs),[docs]);
 const simple=experience.mode==='simple';
 const [page,setPage]=useState(()=>{
   const hash=location.hash.slice(1).split('/')[0];
   return !special.includes(hash)&&Object.hasOwn(byKey,hash)?hash:'home';
 });
 const [collapsed,setCollapsed]=useState(false);
 const [modal,setModal]=useState('');
 const [focus,setFocus]=useState('japa');
 const [toast,setToast]=useState(null);
 const [now,setNow]=useState(Date.now);
 const [chosenDate,setDate]=useState('');
 const [install,setInstall]=useState(null);
 const [arati,setArati]=useState('');
 const [activityDate,setActivityDate]=useState('');
 const [quickActivity,setQuickActivity]=useState('');
 const [studySection,setStudySection]=useState('Overview');
 const [notificationSection,setNotificationSection]=useState('Inbox');
 const [reminderDraft,setReminderDraft]=useState(null);
 const [accountSection,setAccountSection]=useState(()=>location.hash.split('/')[1]||'');
 const [widgetDraft,setWidgetDraft]=useState([]);
 const [drag,setDrag]=useState(null);
 const toastTimeout=useRef(null);
 const direction=useRef('forward');
 const [slowSave,setSlowSave]=useState(false);
 const saving=storage.pending>0;
 useEffect(()=>{
   if(!saving){setSlowSave(false);return}
   const id=setTimeout(()=>setSlowSave(true),1800);
   return ()=>clearTimeout(id);
 },[saving]);
 const pulled=usePullSync(ready&&['home','daily','sadhana','analysis','calendar'].includes(page),storage.sync);
 const notificationButton=useRef(null);
 const zone=basePrefs.zone || undefined;
 const today=now?dayKey(now,zone):'2026-01-01';
 const activeMode=Object.entries(docs)
   .filter(([key,value])=>key.startsWith('mode:')&&value.start<=today&&(!value.end||value.end>=today))
   .map(([,value])=>value).sort((a,b)=>b.createdAt-a.createdAt)[0];
 const prefs={...basePrefs,...(activeMode?{mode:activeMode.mode,reading:activeMode.reading,study:activeMode.study}:{}),enabledModules:experience.modules};
 const date=chosenDate||today;
 const student=experience.modules.study;
 const notify=(label,undo,goal=false)=>{clearTimeout(toastTimeout.current);setToast({goal,text:translate(prefs.language,label),undo});toastTimeout.current=setTimeout(()=>setToast(null),4800);};
 function update(changes) {
   if(!ready)return;
   if((Object.hasOwn(changes,'timer:active')&&changes['timer:active']?.started!==docs['timer:active']?.started)||Object.keys(changes).some(k=>k.startsWith('round:')&&changes[k])||
      (document.querySelector('dialog[open] form')&&Object.keys(changes).some(k=>/^(reading|day|session|sleep|rest):/.test(k))))feedback(prefs.haptics);
   const initialize=!docs['prefs:main']&&!experience.existing;
   writeDocs(initialize?{'prefs:main':{...basePrefs,interfaceMode:'simple',modules:experience.modules,lastSeenRelease:release.revision},...changes}:changes);
 }
 function savePrefs(values,changes={}) {
   const initial={interfaceMode:experience.mode,modules:experience.modules,
    ...(!Object.keys(docs).length?{lastSeenRelease:release.revision}:{})};
   const goalChange=values.goal&&Number(values.goal)!==Number(basePrefs.goal);
   if('academicGoal' in values||'deadline' in values){
    const snapshot=p=>({academicGoal:p.academicGoal??null,deadline:p.deadline||'07:00'});
    if(!docs['report-goal:1900-01-01'])changes['report-goal:1900-01-01']=snapshot(basePrefs);
    changes['report-goal:'+today]=snapshot({...basePrefs,...values});
   }
   update({...changes,...(goalChange?{['goal-target:'+today]:{goal:Number(values.goal)}}:{}),
    'prefs:main':{...basePrefs,...initial,...values}});
 }
 function handleHash(event) {
   if(event?.type==='popstate')direction.current='back';
   const [hash,section]=window.location.hash.slice(1).split('/');
   if(special.includes(hash)) {setModal(hash);return;}
   setAccountSection(hash==='me'||hash==='mentor'?section||'':'');
   setModal('');
   if(hash==='notifications')setNotificationSection('Inbox');
   setPage(Object.hasOwn(byKey,hash)?hash:'home');
   if(hash==='study' && window.location.search.includes('student'))setModal('onboarding');
 }
 function go(key,options={}) {
   if (special.includes(key)) {setModal(key);return;}
   if (!Object.hasOwn(byKey,key)) return;
   if(key==='study')setStudySection(options.section||'Overview');
   if(key==='notifications'){
     setNotificationSection(options.section||'Inbox');
     setReminderDraft(options.reminder||null);
   }
   setAccountSection(options.dashboard?'dashboard':key==='me'?options.section||'':'');
   if(options.date)setDate(options.date);
   else if (!['daily','sadhana'].includes(key)) setDate('');
   direction.current='forward';setModal('');setPage(key);
   const nextHash='#'+key+(options.dashboard?'/dashboard':key==='me'&&options.section?'/'+options.section:'');
   if(location.hash!==nextHash){
     if(page==='me')history.replaceState({...history.state,hubScroll:window.scrollY},'');
     history.pushState({fromHub:page==='me'||options.fromHub===true},'',nextHash);
   }
   window.scrollTo(0,0);
 }
 useEffect(()=>{
   handleHash();
   const tick=()=>{if(!document.hidden)setNow(Date.now());};
   const visibility=()=>{document.documentElement.dataset.background=String(document.hidden);tick()};
   const timeout=setInterval(tick,15000);
   document.addEventListener('visibilitychange',visibility);
   window.addEventListener('hashchange',handleHash);window.addEventListener('popstate',handleHash);
   const before=event=>{event.preventDefault();setInstall(event);};
   window.addEventListener('beforeinstallprompt',before);
   if ('serviceWorker' in navigator && process.env.NODE_ENV==='production') {
     navigator.serviceWorker.register('/sw.js?v='+release.version,{updateViaCache:'none'}).then(async ()=>{
       const work=await navigator.serviceWorker.ready;
       const urls=[...document.querySelectorAll('script[src],link[href]')].map(e=>e.src||e.href);
       urls.push(...performance.getEntriesByType('resource').map(entry=>entry.name));
       work.active?.postMessage({type:'cache-assets',paths:urls.filter(url=>url?.startsWith(location.origin+'/_next/static/')).map(url=>new URL(url).pathname)});
     }).catch(()=>{});
   }
   return ()=>{clearInterval(timeout);document.removeEventListener("visibilitychange",visibility);delete document.documentElement.dataset.background;clearTimeout(toastTimeout.current);window.removeEventListener('hashchange',handleHash);window.removeEventListener('popstate',handleHash);window.removeEventListener('beforeinstallprompt',before);};
 },[]);
 useLayoutEffect(()=>{
   const root=document.documentElement;
   const media=window.matchMedia('(prefers-color-scheme: dark)');
   if(!ready)return;
   const change=()=>{root.dataset.theme=prefs.theme.toLowerCase().replaceAll(' ','-');root.dataset.dark=String(prefs.appearance==='dark'||(prefs.appearance==='system'&&media.matches));root.dataset.motion=String(prefs.motion);root.dataset.reading=prefs.largeText?'large':'normal';root.lang=prefs.language;
     const bg=getComputedStyle(root).getPropertyValue('--bg').trim();
     try{window.Native?.systemBars?.(bg);if(window.Native?.installed)localStorage.setItem('sadhana.surface',bg)}catch{}
   };
   change();media.addEventListener('change',change);
   return ()=>media.removeEventListener('change',change);
 },[ready,prefs.theme,prefs.appearance,prefs.motion,prefs.language,prefs.largeText]);
 function open(options) {
   if(options.modal==='account'){go('account');return;}
   if(options.focus) setFocus(options.focus==='study'&&!student&&!tracking(prefs)?'japa':options.focus);
   if(options.modal==='arati'||options.modal==='quick-practice'){
     const target=options.date||today;
     setActivityDate(target);
     setQuickActivity(options.activity||'');
     if(options.modal==='arati'||options.activity==='arati'){
       setArati(doc(docs,'day',target).arati||'');
       setModal('arati');
       return;
     }
   }
   if(options.modal==='widgets')setWidgetDraft([...prefs.widgets]);
   if(options.modal)setModal(options.modal);
 }
 function close() {
   setModal('');
   if(special.includes(location.hash.slice(1))) history.replaceState(null,'','#'+page);
 }
 function saveDay(targetDate,values) {
   const original=doc(docs,'day',targetDate);
   const target=historicalGoal(docs,prefs,targetDate,today);
   update({['day:'+targetDate]:{...(target?{target}:{}),...original,...values}});
 }
 function addRound(count=1,targetDate=today,duration=0,mala,timing) {
   if (!ready || !Number.isInteger(count) || count<1 || count>108) return;
   const at=Date.now();
   const recordTime=timing?timing.time:clock(at,zone);
   const key=mala?.roundKey||'round:'+id();
   if(mala&&docs[key]){
     update({[mala.key]:mala.value});
     return key;
   }
   const data=summary(docs,targetDate,prefs);
   const target=historicalGoal(docs,prefs,targetDate,today);
   const reached=target&&data.count<target&&data.count+count>=target;
   const dayKeyName='day:'+targetDate;
   const awardKey='award:japa-'+targetDate;
   const when=recordTime?{time:recordTime,period:chantingPeriod(recordTime)}:timing;
   const changes={[key]:{date:targetDate,count,at,duration,...when},[dayKeyName]:{...(target?{target}:{}),...data.day}};
   if(mala) changes[mala.key]=mala.value;
   if(reached) changes[awardKey]={name:'Japa Milestone',date:targetDate};
   update(changes);
   if(reached&&prefs.sound) {
     try {
       const audio=new AudioContext();const oscillator=audio.createOscillator();const gain=audio.createGain();
       oscillator.frequency.value=523.25;oscillator.connect(gain);gain.connect(audio.destination);
       gain.gain.setValueAtTime(.06,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.35);
       oscillator.start();oscillator.stop(audio.currentTime+.35);oscillator.onended=()=>audio.close();
     } catch {}
   }
   notify(reached?'Hare Krishna! Your chanting goal is complete.':count===1?'One round added.':translate(prefs.language,'{count} rounds added.',{count:new Intl.NumberFormat(prefs.language).format(count)}),mala?undefined:()=>{update({[key]:null});setToast(null);},Boolean(reached));
   return key;
 }
 const messages=Object.keys(storage.conflicts).length;
 const time=now?clock(now,zone):'00:00';
 const quietFrom=prefs.quietFrom||'22:00';
 const quietTo=prefs.quietTo||'07:00';
 const quiet=quietHours(time,quietFrom,quietTo);
 const [inbox,setInbox]=useState(null);
 const [inboxError,setInboxError]=useState('');
 const inboxRequest=useRef(0);
 const inboxWrite=useRef(false);
 const userId=account.user.id;
 async function refreshInbox(action='notifications',args) {
   if(inboxWrite.current)return false;
   const writing=action!=='notifications';
   if(writing)inboxWrite.current=true;
   const request=++inboxRequest.current;
   try {
     const result=await connectedApi(userId,action,args);
     if(request!==inboxRequest.current)return false;
     if(!Array.isArray(result.items))throw new Error('Notifications could not be loaded.');
     setInbox(old=>old&&JSON.stringify(old)===JSON.stringify(result)?old:result);
     setInboxError('');
     return true;
   } catch(error) {
     if(request===inboxRequest.current)setInboxError(error.message);
     return false;
   } finally {
     if(writing)inboxWrite.current=false;
   }
 }
 useEffect(()=>{
   let last=-Infinity;
   const refresh=()=>{if(!document.hidden&&performance.now()-last>400){last=performance.now();void refreshInbox();}};
   refresh();
   const timer=setInterval(refresh,15000);
   window.addEventListener('focus',refresh);
   window.addEventListener('online',refresh);
   document.addEventListener('visibilitychange',refresh);
   return ()=>{
     inboxRequest.current++;
     clearInterval(timer);
     window.removeEventListener('focus',refresh);
     window.removeEventListener('online',refresh);
     document.removeEventListener('visibilitychange',refresh);
   };
 },[userId]);
 const alerts=useAlerts({user:account.user,docs,prefs,ready,go,today,status,syncedAt:storage.syncedAt,refreshInbox,update,route:page});
 const unread=(alerts?.history.filter(i=>!i.read).length||0)+(inbox?.unread||0)+messages+visibleReminders(docs,today,now,prefs).filter(item=>!item.read).length;
 useEffect(()=>{
   if (window.Native?.alerts || !ready || !now || quiet || !prefs.browserReminders || !('Notification' in window) || Notification.permission!=='granted') return;
   const due=visibleReminders(docs,today,now,prefs).find(item=>item.occurrence===today&&!item.read&&item.canNotify);
   if (!due) return;
   const {reminder,occurrence}=due;
   const key='reminder:'+reminder.id;
   let stopped=false;
   async function alertUser() {
     const registration=await navigator.serviceWorker?.getRegistration();
     if (stopped) return;
     const options={body:'A reminder is ready in your Sadhana inbox.',tag:key,icon:'/app-icon-192.png'};
     if (registration) await registration.showNotification('Sadhana',options);
     else {const alert=new Notification('Sadhana',options);alert.onclick=()=>{window.focus();go('notifications');};}
     if(!stopped)update({[key]:{...reminder,sent:now,sentOn:occurrence}});
   }
   void alertUser().catch(()=>{});
   return ()=>{stopped=true;};
 },[now,ready,quiet,prefs.browserReminders,prefs.mode,prefs.zone,docs,today,update]);
 const [access,setAccess]=useState(null);
 const canAdmin=Boolean(access?.admin);
 useLayoutEffect(()=>{
   if(!ready)return;
   const y=page==='me'?history.state?.hubScroll:undefined;
   if(y!=null)window.scrollTo(0,y);
   if(page==='me'||history.state?.fromHub){
     const heading=document.querySelector('main h1');
     if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
   }
 },[page,accountSection,ready]);
 useEffect(()=>{
   let pending;
   async function checkRole() {
     pending?.abort();
     const controller=new AbortController();
     pending=controller;
     try {
       const response=await fetch('/api/connected',{
         method:'POST',headers:{'Content-Type':'application/json','X-Sadhana-Account':userId},
         body:JSON.stringify({action:'view'}),signal:controller.signal,
       });
       const data=response.ok?await response.json():null;
       if(!controller.signal.aborted)setAccess(data?{admin:canAccessAdministration(data),mentor:data.roles?.includes('mentor')||data.role==='mentor',superAdmin:data.roles?.includes('super_admin')}:null);
     } catch {
       if(!controller.signal.aborted)setAccess(null);
     }
   }
   void checkRole();
   window.addEventListener('focus',checkRole);
   window.addEventListener('online',checkRole);
   return ()=>{
     pending?.abort();
     window.removeEventListener('focus',checkRole);
     window.removeEventListener('online',checkRole);
   };
 },[userId]);
 const name=prefs.name||account?.user?.name||'';
 const displayName=prefs.spiritual||name;
 const props={...storage,alerts,update,ready,prefs:{...prefs,name},today,now,date,setDate,go,open,close,notify,addRound,saveDay,savePrefs,focus,setFocus,studySection,notificationSection,setNotificationSection,reminderDraft,setReminderDraft,accountSection,experience,canAdmin,access,basePrefs,route:page,install,setInstall,user:account?.user,inbox,inboxError,refreshInbox};
 const moduleHidden=Object.hasOwn(moduleForRoute,page)&&!experience.modules[page];
 const View=page==='academic'&&!tracking(prefs)?ExperienceAccount:moduleHidden?ModuleDisabled:simple&&['home','daily'].includes(page)?EssentialDay:views[page]||Dashboard;
 const priorities=detailsFor(prefs.profile).shortcuts;
 const customized=prefs.profile!=='Beginner Devotee';
 const navOrder=key=>key==='home'?-1:priorities.includes(key)?priorities.indexOf(key):priorities.length;
 const simpleKeys=['home','analysis',...(student?['study']:[]),'calendar','me'];
 const mobile=simple?simpleKeys:student?['home','daily','analysis','study','me']:['home','daily','analysis','calendar','me'];
 const immersive=page==='focus'&&Boolean(docs['timer:active']);
 const noticeDue=ready&&Object.keys(docs).length>0&&Number(basePrefs.lastSeenRelease||0)<release.revision;
 const showNotice=ready&&(modal==='release-notice'||noticeDue&&!modal&&!immersive&&!docs['timer:active']&&!storage.pending&&status!=='Ready to sync');
 function dismissNotice() {
   if(noticeDue)savePrefs({lastSeenRelease:release.revision});
   close();
 }
 const sidebarToggleLabel=translate(prefs.language,collapsed?'Expand navigation':'Collapse navigation');
 const mobileActive=mobile.includes(page)?page:simple?({sadhana:'home',daily:'home',japa:'home',library:'home',seva:'home',focus:'home',analytics:'analysis',journey:'analysis'})[page]||'me':({japa:'daily',library:'daily',seva:'daily',analytics:'analysis',journal:'more',achievements:'analysis',sadhana:'daily',journey:'analysis',account:'me',settings:'me',privacy:'me','account-settings':'me',mentor:'me',admin:'me',notifications:'me'})[page]||'more';
 const navTitle=key=>translate(prefs.language,({home:simple?'Sadhana':'Home',daily:'Sadhana',study:'Study',analysis:'Analysis',journey:'Journey'})[key]||byKey[key].label);
 const available=key=>(key!=='admin'||canAdmin)&&(!Object.hasOwn(moduleForRoute,key)||experience.modules[key]);
 const pick=(key)=>event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   event.preventDefault();go(key);
   if(event.detail===0)requestAnimationFrame(()=>document.getElementById('main-content')?.focus({preventScroll:true}));
 };
 return <Language.Provider value={prefs.language}><SectionGuidesVisible.Provider value={prefs.showSectionGuides}><div className={'app-shell'+(collapsed?' compact':'')} data-immersive={immersive} data-experience={experience.mode}>
   <a href="#main-content" className="skip" onClick={event=>{event.preventDefault();document.getElementById('main-content').focus();}}>Skip to content</a>
   <aside className="sidebar" aria-label="Desktop navigation">
    <div className="brand"><a className="wordmark" href="#home" onClick={pick('home')} aria-label={collapsed?'Sadhana home':undefined}><span className="brand-mark"><Lotus size={31}/></span><span className="wordmark-text">Sadhana<small>DAILY SPIRITUAL JOURNEY</small></span></a><button type="button" className="collapse" aria-controls="main-navigation" aria-expanded={!collapsed} aria-label={sidebarToggleLabel} title={sidebarToggleLabel} onClick={()=>setCollapsed(value=>!value)}>{collapsed?<PanelLeftOpen size={16} aria-hidden="true"/>:<PanelLeftClose size={16} aria-hidden="true"/>}</button></div>
    <nav id="main-navigation" aria-label="Main menu">{simple?<div className="nav-group v3-primary-nav">{simpleKeys.map(key=>{const Icon=byKey[key].Icon;return <a key={key} className={'nav-item'+(mobileActive===key?' active':'')} href={'#'+key} onClick={pick(key)} aria-current={mobileActive===key?'page':undefined} title={navTitle(key)}><Icon size={18} aria-hidden="true"/><span>{navTitle(key)}</span></a>;})}</div>:groups.filter(([,entries])=>entries.some(([key])=>available(key))).map(([label,entries])=><div className="nav-group" key={label}><h2>{translate(prefs.language,label)}</h2>{(customized?[...entries].sort((a,b)=>navOrder(a[0])-navOrder(b[0])):entries).filter(([key])=>available(key)).map(([key,title,Icon])=><a key={key} className={'nav-item'+(page===key||key==='analysis'&&['analytics','journey'].includes(page)?' active':'')} href={'#'+key} onClick={pick(key)} aria-current={page===key?'page':undefined} aria-label={translate(prefs.language,title)} title={translate(prefs.language,title)}><Icon size={17}/><span>{translate(prefs.language,title)}</span></a>)}</div>)}</nav>
    <div className="sidebar-foot">{canAdmin&&<a href="#admin" onClick={pick('admin')} className={'nav-item'+(page==='admin'?' active':'')} aria-current={page==='admin'?'page':undefined} title="Administration"><ShieldCheck size={17}/><span>{tr(prefs.language,'Administration')}</span></a>}{!simple&&<><a href="#me" onClick={pick('me')} className={'nav-item'+(page==='me'?' active':'')} title={navTitle('me')}><UserRound size={17}/><span>{navTitle('me')}</span></a><a href="#settings" onClick={pick('settings')} className={'nav-item'+(page==='settings'?' active':'')} title="Settings"><Settings2 size={17}/><span>{tr(prefs.language,'Settings')}</span></a></>}<AndroidDownload placement="sidebar"/><Link href="/welcome" className="nav-item" title="About Sadhana"><CircleHelp size={17}/><span>About Sadhana</span></Link></div>
   </aside>
   <div className="app-body"><header className="topbar">
    <div className="breadcrumb"><a href="#home" onClick={pick('home')}>Workspace</a><ChevronRight size={13}/><strong>{translate(prefs.language,byKey[page]?.label||'Home')}</strong></div>
    <div className="mobile-brand"><a className="wordmark" href="#home" onClick={pick('home')}><span className="brand-mark"><Lotus size={27}/></span>Sadhana</a></div>
    <div className="toolbar"><span className="sync-chip" role="status" data-state={status==='Sync will retry'?'error':status==='Synced'&&!storage.pending?'done':'waiting'}>{translate(prefs.language,storage.saveStatus)}{status==='Sync will retry'&&<button className="clean-link" onClick={storage.sync}>{translate(prefs.language,'Retry sync')}</button>}</span><span className="date-chip"><CalendarDays size={15}/>{now&&dateLabel(today,prefs.language,{weekday:'long',month:'long',day:'numeric'})}</span>
      {!simple&&<button className={'icon-btn tool-menu '+(mobileActive==='more'?'active':'')} onClick={()=>setModal('more')} aria-label={translate(prefs.language,'More')} aria-expanded={modal==='more'}><Ellipsis size={20}/></button>}
      <button ref={notificationButton} className="icon-btn notify-btn" aria-label={translate(prefs.language,'Notifications')} aria-haspopup="dialog" aria-expanded={modal==='notifications'} aria-describedby={unread>0?'notification-count':undefined} onClick={()=>{setModal('notifications');void refreshInbox();}}><Bell size={17} aria-hidden="true"/>{unread>0&&<i className="notification-counter" aria-hidden="true">{unread>99?'99+':unread}</i>}</button>
      {unread>0&&<span id="notification-count" hidden>{translate(prefs.language,'{count} unread',{count:unread})}</span>}
      <button className="avatar" aria-label={simple?navTitle('me'):'Open profile'} onClick={()=>go(simple?'me':'account')}>{prefs.avatar?<img src={prefs.avatar} alt=""/>:displayName?displayName.split(/ +/).slice(0,2).map(x=>x[0].toUpperCase()).join(''):<UserRound size={17}/>}</button></div>
   </header>
   <main className="content" id="main-content" tabIndex={-1} aria-busy={!ready} data-view={page}>
    {ready?<div className="view-enter" data-direction={direction.current} key={page==='admin'?`${page}-${canAdmin}`:page==='study'?`study-${studySection}`:page}>{page!=='me'&&typeof history!=='undefined'&&(history.state?.fromHub||['privacy','account-settings'].includes(page))&&<button className="clean-link hub-back no-print" onClick={()=>history.state?.fromHub?history.back():go('me')}>‹ {translate(prefs.language,'Back')}</button>}{!simple&&analysisTabs.some(([key])=>key===page)&&<nav className="analysis-tabs no-print" aria-label={translate(prefs.language,'Sadhana Analysis')}>{analysisTabs.map(([key,label])=><a key={key} href={'#'+key} onClick={pick(key)} aria-current={page===key?'page':undefined}>{translate(prefs.language,label)}</a>)}</nav>}<View key={page==='me'?accountSection:page} {...props} page={page}/></div>:<>{/retry|offline|unavailable/i.test(status)?<p role="alert">{translate(prefs.language,status)}</p>:<Loading/>}{/retry|offline|unavailable/i.test(status)&&<button className="secondary" onClick={storage.sync}>{translate(prefs.language,'Retry sync')}</button>}</>}
   </main>
   </div>
   <nav className="mobile-nav" aria-label="Mobile navigation" style={{'--nav-count':simple?mobile.length:5}}>{mobile.map(key=>{const {Icon}=byKey[key];return <a href={'#'+key} onClick={pick(key)} key={key} className={mobileActive===key?'active':''} aria-current={mobileActive===key?'page':undefined}><Icon aria-hidden="true"/>{prefs.language==='bn'?(key==='home'?(simple?'সাধনা':'হোম'):compactBengali[key]):navTitle(key)}</a>;})}</nav>
   {modal==='notifications'&&<NotificationPopup {...props} close={()=>{setModal('');requestAnimationFrame(()=>notificationButton.current?.focus({preventScroll:true}));}}/>}
   {showNotice&&<ReleaseNotice close={dismissNotice} openAccount={()=>{dismissNotice();go('me');}}/>}
   {modal==='more'&&<Modal title="Explore Sadhana" close={close} className="navigation-sheet" focusHeading>
    <nav className="more-navigation" aria-label="All workspace pages">
     {mobileGroups.map(([label,entries])=><section key={label}><h3>{translate(prefs.language,label)}</h3><div>{entries.filter(available).map(key=>{const {label:title,Icon}=byKey[key];return <a key={key} href={'#'+key} onClick={pick(key)} aria-current={page===key?'page':undefined}><Icon size={18}/>{translate(prefs.language,title)}</a>;})}</div></section>)}
     <Link href="/welcome" className="text-link">About Sadhana</Link>
    </nav>
   </Modal>}
   {modal==='arati'&&<Modal className="mobile-sheet" title="Mangal Arati" description={dateLabel(activityDate,prefs.language)} close={close}><form className="form" onSubmit={event=>{event.preventDefault();saveDay(activityDate,{arati});close();notify('Arati attendance saved.');}}><div className="quick-presets"><button className="secondary" type="button" onClick={()=>{saveDay(activityDate,{arati:'Attended at home'});close();notify('Arati attendance saved.');}}>At home</button><button className="secondary" type="button" onClick={()=>{saveDay(activityDate,{arati:'Attended at temple'});close();notify('Arati attendance saved.');}}>At temple</button><button className="secondary" type="button" onClick={()=>{saveDay(activityDate,{arati:'Missed'});close();notify('Arati attendance saved.');}}>Missed</button></div><Field label="Attendance"><select required value={arati} onChange={event=>setArati(event.target.value)}><option value="">Choose attendance</option>{attendance.map(item=><option key={item}>{item}</option>)}</select></Field><footer><button className="secondary" type="button" onClick={close}>Cancel</button><button className="primary">Save attendance</button></footer></form></Modal>}
   {modal==='quick-practice'&&<QuickPractice {...props} activity={quickActivity} date={activityDate}/>}
   {modal==='widgets'&&<Modal title="Customize dashboard" description="Show, hide, or reorder your widgets." close={close}><div className="form">{[...widgetDraft,...widgetKeys.filter(key=>!widgetDraft.includes(key))].map(key=><div className="row between" key={key} draggable onDragStart={()=>setDrag(key)} onDragOver={event=>event.preventDefault()} onDrop={()=>{const next=widgetDraft.filter(item=>item!==drag);const index=next.indexOf(key);if(drag&&drag!==key&&index>=0){next.splice(index,0,drag);setWidgetDraft(next);}}}><label><input type="checkbox" checked={widgetDraft.includes(key)} onChange={e=>setWidgetDraft(e.target.checked?[...widgetDraft,key]:widgetDraft.filter(item=>item!==key))}/> {widgetLabels[key]}</label>{widgetDraft.indexOf(key)>0&&<button type="button" className="secondary" onClick={()=>{const next=[...widgetDraft];const i=next.indexOf(key);[next[i-1],next[i]]=[next[i],next[i-1]];setWidgetDraft(next);}}>Move up</button>}</div>)}<div className="row between"><button className="secondary" onClick={()=>setWidgetDraft(widgetKeys)}>Restore all</button><button className="primary" onClick={()=>{savePrefs({widgets:widgetDraft});close();notify('Dashboard updated.');}}>Save layout</button></div></div></Modal>}
   {modal==='onboarding'&&ready&&(simple&&!basePrefs.onboarded?<SimpleSetup {...props} prefs={{...basePrefs,name}} openAdvancedSetup={()=>setModal('detailed-setup')}/>:<Onboarding {...props} prefs={{...basePrefs,name}}/>)}
   {modal==='detailed-setup'&&ready&&<Onboarding {...props} prefs={{...basePrefs,name}}/>}
   {modal==='reset'&&<PasswordReset {...props}/>}
   {!pulled&&ready&&(/retry|offline|unavailable/i.test(status)||(slowSave&&saving))&&<button type="button" className="mobile-sync" data-error={status==='Sync will retry'} onClick={storage.sync} disabled={status!=='Sync will retry'}><span role="status">{translate(prefs.language,storage.saveStatus)}</span>{status==='Sync will retry'?' · '+translate(prefs.language,'Retry sync'):''}</button>}
   {pulled&&<div className="pull-status" role="status">{translate(prefs.language,pulled)}</div>}
   {toast&&<div className="toast" data-goal={toast.goal} role="status">{toast.goal?<Lotus size={26}/>:<Check size={17}/>}{toast.text}{toast.undo&&<button onClick={toast.undo}>{translate(prefs.language,'Undo')}</button>}<button aria-label={translate(prefs.language,'Dismiss message')} onClick={()=>setToast(null)}><X size={14}/></button></div>}
 </div></SectionGuidesVisible.Provider></Language.Provider>;
}

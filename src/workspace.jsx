'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, BookOpen, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronRight, CircleHelp, Compass, Ellipsis, GraduationCap, HandHeart, Heart, House, LayoutGrid, NotebookPen, PanelLeftClose, PanelLeftOpen, Settings2, ShieldCheck, Timer, Trophy, UserRound, Users, X } from 'lucide-react';
import { attendance, chantingPeriod, clock, dayKey, dateLabel, defaultPrefs, doc, id, summary, tr } from './model.mjs';
import { translate } from './localization.mjs';
import { Field, Language, Loading, Lotus, Modal, SectionGuidesVisible } from './ui';
import { detailsFor, widgetLabels } from './personalization.mjs';
import { quietHours, visibleReminders } from './reminders.mjs';
import Onboarding from './onboarding';
import useWorkspace from './use-workspace';
import Dashboard from './dashboard';
import { Daily, Japa, Focus, Library, Journal, Seva, Wellbeing, Resources, QuickPractice } from './practice';
import { Analytics, Journey, Achievements, Calendar } from './reports';
import { Planner, Study } from './student';
import { Preferences, Connected } from './settings';
import { NotificationPopup, Notifications } from './notifications';
import { canAccessAdministration, connectedApi } from './connected';
import { AccountEntry, PasswordReset } from './account';
import Profile from './profile';

const groups=[
 ['Practice',[['home','Home',House],['daily','Daily Sadhana',LayoutGrid],['japa','Japa Tracker',Lotus],['library','Grantha Adhyayan',BookOpen],['planner','Routine Planner',CalendarDays]]],
 ['Journey',[['journey','My Journey',Compass],['analytics','Analytics',ChartNoAxesColumnIncreasing],['journal','Journal',NotebookPen],['achievements','Achievements',Trophy]]],
 ['Explore',[['calendar','Calendar',CalendarDays],['resources','Resources',BookOpen],['seva','Seva',HandHeart],['community','Community',Users],['mentor','Mentor Connect',Heart]]],
 ['Student',[['study','Study Hub',GraduationCap],['focus','Focus Mode',Timer],['wellbeing','Wellbeing',Heart]]],
];
const all=[...groups.flatMap(group=>group[1]),['settings','Settings',Settings2],['account-settings','Account settings',Settings2],['notifications','Notifications',Bell],['account','Profile',UserRound],['privacy','Privacy',ShieldCheck],['admin','Administration',ShieldCheck]];
const mobileGroups=[
 ['Daily Practice',['japa','library','seva','planner','focus']],
 ['Progress',['analytics','journal','achievements','journey']],
 ['Explore',['resources','calendar','community','mentor']],
 ['Personal',['study','wellbeing','account','settings','notifications','privacy','admin']],
];
const byKey=Object.fromEntries(all.map(([key,label,Icon])=>[key,{label,Icon}]));
const views={daily:Daily,japa:Japa,focus:Focus,library:Library,journal:Journal,seva:Seva,wellbeing:Wellbeing,resources:Resources,analytics:Analytics,journey:Journey,achievements:Achievements,calendar:Calendar,planner:Planner,study:Study,settings:Preferences,'account-settings':Preferences,privacy:Preferences,account:Profile,notifications:Notifications,community:Connected,mentor:Connected,admin:Connected};
const special=['reset','onboarding'];
const widgetKeys=Object.keys(widgetLabels);

export default function Workspace() {
 const storage=useWorkspace();
 if(!storage.account?.user)return <AccountEntry account={storage.account} refresh={storage.refresh}/>;
 return <SignedInWorkspace key={storage.account.user.id} storage={storage}/>;
}

function SignedInWorkspace({storage}) {
 const {docs,update,account,status,ready}=storage;
 const basePrefs={...defaultPrefs,...docs['prefs:main']};
 const [page,setPage]=useState(()=>{
   const hash=location.hash.slice(1);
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
 const [widgetDraft,setWidgetDraft]=useState([]);
 const [drag,setDrag]=useState(null);
 const toastTimeout=useRef(null);
 const notificationButton=useRef(null);
 const zone=basePrefs.zone || undefined;
 const today=now?dayKey(now,zone):'2026-01-01';
 const activeMode=Object.entries(docs)
   .filter(([key,value])=>key.startsWith('mode:')&&value.start<=today&&(!value.end||value.end>=today))
   .map(([,value])=>value).sort((a,b)=>b.createdAt-a.createdAt)[0];
 const prefs=activeMode?{...basePrefs,mode:activeMode.mode,reading:activeMode.reading,study:activeMode.study}:basePrefs;
 const date=chosenDate||today;
 const student=prefs.profile==='Student Devotee';
 const notify=(text,undo)=>{clearTimeout(toastTimeout.current);setToast({text,undo});toastTimeout.current=setTimeout(()=>setToast(null),4800);};
 const savePrefs=(values,changes={})=>update({...changes,'prefs:main':{...basePrefs,...values}});
 function handleHash() {
   const hash=window.location.hash.slice(1);
   if(special.includes(hash)) {setModal(hash);return;}
   setModal('');
   if(hash==='notifications')setNotificationSection('Inbox');
   setPage(Object.hasOwn(byKey,hash)?hash:'home');
   if(hash==='study' && window.location.search.includes('student'))setModal('onboarding');
 }
 function go(key,options={}) {
   if (special.includes(key)) {setModal(key);return;}
   if (!Object.hasOwn(byKey,key)) return;
   if(key==='study')setStudySection(options.section||'Overview');
   if(key==='notifications')setNotificationSection(options.section||'Inbox');
   if(options.date)setDate(options.date);
   else if (key!=='daily') setDate('');
   setModal('');setPage(key);
   if (location.hash!=='#'+key) history.pushState(null,'','#'+key);
   window.scrollTo(0,0);
 }
 useEffect(()=>{
   handleHash();
   const timeout=setInterval(()=>setNow(Date.now()),15000);
   window.addEventListener('hashchange',handleHash);window.addEventListener('popstate',handleHash);
   const before=event=>{event.preventDefault();setInstall(event);};
   window.addEventListener('beforeinstallprompt',before);
   if ('serviceWorker' in navigator && process.env.NODE_ENV==='production') {
     navigator.serviceWorker.register('/sw.js').then(async ()=>{
       const work=await navigator.serviceWorker.ready;
       const urls=[...document.querySelectorAll('script[src],link[href]')].map(e=>e.src||e.href);
       urls.push(...performance.getEntriesByType('resource').map(entry=>entry.name));
       work.active?.postMessage({type:'cache-assets',paths:urls.filter(url=>url?.startsWith(location.origin+'/_next/static/')).map(url=>new URL(url).pathname)});
     }).catch(()=>{});
   }
   return ()=>{clearInterval(timeout);clearTimeout(toastTimeout.current);window.removeEventListener('hashchange',handleHash);window.removeEventListener('popstate',handleHash);window.removeEventListener('beforeinstallprompt',before);};
 },[]);
 useLayoutEffect(()=>{
   const root=document.documentElement;
   const media=window.matchMedia('(prefers-color-scheme: dark)');
   const change=()=>{root.dataset.theme=prefs.theme.toLowerCase().replaceAll(' ','-');root.dataset.dark=String(prefs.appearance==='dark'||(prefs.appearance==='system'&&media.matches));root.dataset.motion=String(prefs.motion);root.lang=prefs.language;};
   change();media.addEventListener('change',change);
   return ()=>media.removeEventListener('change',change);
 },[prefs.theme,prefs.appearance,prefs.motion,prefs.language]);
 function open(options) {
   if(options.modal==='account'){go('account');return;}
   if(options.focus) setFocus(options.focus);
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
   update({['day:'+targetDate]:{target:prefs.goal,...original,...values}});
 }
 function addRound(count=1,targetDate=today,duration=0,mala) {
   if (!ready || !Number.isInteger(count) || count<1 || count>108) return;
   const at=Date.now();
   const recordTime=clock(at,zone);
   const key=mala?.roundKey||'round:'+id();
   if(mala&&docs[key]){
     update({[mala.key]:mala.value});
     return key;
   }
   const data=summary(docs,targetDate,prefs);
   const reached=data.count<data.target && data.count+count>=data.target;
   const dayKeyName='day:'+targetDate;
   const awardKey='award:japa-'+targetDate;
   const changes={[key]:{date:targetDate,count,at,time:recordTime,period:chantingPeriod(recordTime),duration},[dayKeyName]:{target:prefs.goal,...data.day}};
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
   notify(reached?'Hare Krishna! Your chanting goal is complete.':count===1?'One round added.':count+' rounds added.',mala?undefined:()=>{update({[key]:null});setToast(null);});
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
   const writing=action==='notification-read';
   if(writing)inboxWrite.current=true;
   const request=++inboxRequest.current;
   try {
     const result=await connectedApi(userId,action,args);
     if(request!==inboxRequest.current)return false;
     if(!Array.isArray(result.items))throw new Error('Notifications could not be loaded.');
     setInbox(result);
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
   const refresh=()=>{if(!document.hidden)void refreshInbox();};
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
 const unread=(inbox?.unread||0)+messages+visibleReminders(docs,today,now,prefs).filter(item=>!item.read).length;
 useEffect(()=>{
   if (!ready || !now || quiet || !prefs.browserReminders || !('Notification' in window) || Notification.permission!=='granted') return;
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
 const [canAdmin,setCanAdmin]=useState(false);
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
       const allowed=response.ok&&canAccessAdministration(await response.json());
       if(!controller.signal.aborted)setCanAdmin(allowed);
     } catch {
       if(!controller.signal.aborted)setCanAdmin(false);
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
 const props={...storage,prefs:{...prefs,name},today,now,date,setDate,go,open,close,notify,addRound,saveDay,savePrefs,focus,setFocus,studySection,notificationSection,setNotificationSection,route:page,install,setInstall,user:account?.user,inbox,inboxError,refreshInbox};
 const View=views[page]||Dashboard;
 const priorities=detailsFor(prefs.profile).shortcuts;
 const customized=prefs.profile!=='Beginner Devotee';
 const navOrder=key=>key==='home'?-1:priorities.includes(key)?priorities.indexOf(key):priorities.length;
 const mobile=student?['home','daily','study','journey']:['home','daily','journey','resources'];
 const immersive=page==='focus'&&Boolean(docs['timer:active']);
 const sidebarToggleLabel=translate(prefs.language,collapsed?'Expand navigation':'Collapse navigation');
 const mobileActive=mobile.includes(page)?page:({japa:'daily',library:'daily',seva:'daily',analytics:'journey',journal:'journey',achievements:'journey'})[page]||'more';
 const pick=(key)=>event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
   event.preventDefault();go(key);
   if(event.detail===0)requestAnimationFrame(()=>document.getElementById('main-content')?.focus({preventScroll:true}));
 };
 return <Language.Provider value={prefs.language}><SectionGuidesVisible.Provider value={prefs.showSectionGuides}><div className={'app-shell'+(collapsed?' compact':'')} data-immersive={immersive}>
   <a href="#main-content" className="skip" onClick={event=>{event.preventDefault();document.getElementById('main-content').focus();}}>Skip to content</a>
   <aside className="sidebar" aria-label="Desktop navigation">
    <div className="brand"><a className="wordmark" href="#home" onClick={pick('home')} aria-label={collapsed?'Sadhana home':undefined}><span className="brand-mark"><Lotus size={31}/></span><span className="wordmark-text">Sadhana<small>DAILY SPIRITUAL JOURNEY</small></span></a><button type="button" className="collapse" aria-controls="main-navigation" aria-expanded={!collapsed} aria-label={sidebarToggleLabel} title={sidebarToggleLabel} onClick={()=>setCollapsed(value=>!value)}>{collapsed?<PanelLeftOpen size={16} aria-hidden="true"/>:<PanelLeftClose size={16} aria-hidden="true"/>}</button></div>
    <nav id="main-navigation" aria-label="Main menu">{groups.filter(([label])=>student||label!=='Student').map(([label,entries])=><div className="nav-group" key={label}><h2>{tr(prefs.language,label)}</h2>{(customized?[...entries].sort((a,b)=>navOrder(a[0])-navOrder(b[0])):entries).map(([key,title,Icon])=><a key={key} className={'nav-item'+(page===key?' active':'')} href={'#'+key} onClick={pick(key)} aria-current={page===key?'page':undefined} aria-label={tr(prefs.language,title)} title={tr(prefs.language,title)}><Icon size={17}/><span>{tr(prefs.language,title)}</span></a>)}</div>)}</nav>
    <div className="sidebar-foot">{canAdmin&&<a href="#admin" onClick={pick('admin')} className={'nav-item'+(page==='admin'?' active':'')} aria-current={page==='admin'?'page':undefined} title="Administration"><ShieldCheck size={17}/><span>{tr(prefs.language,'Administration')}</span></a>}<a href="#settings" onClick={pick('settings')} className={'nav-item'+(page==='settings'?' active':'')} title="Settings"><Settings2 size={17}/><span>{tr(prefs.language,'Settings')}</span></a><Link href="/welcome" className="nav-item" title="About Sadhana"><CircleHelp size={17}/><span>About Sadhana</span></Link></div>
   </aside>
   <div className="app-body"><header className="topbar">
    <div className="breadcrumb"><a href="#home" onClick={pick('home')}>Workspace</a><ChevronRight size={13}/><strong>{tr(prefs.language,byKey[page]?.label||'Home')}</strong></div>
    <div className="mobile-brand"><a className="wordmark" href="#home" onClick={pick('home')}><span className="brand-mark"><Lotus size={27}/></span>Sadhana</a></div>
    <div className="toolbar"><span className="sync-chip" role="status">{status}</span><span className="date-chip"><CalendarDays size={15}/>{now&&dateLabel(today,prefs.language,{weekday:'long',month:'long',day:'numeric'})}</span>
      <button ref={notificationButton} className="icon-btn notify-btn" aria-label={translate(prefs.language,'Notifications')} aria-haspopup="dialog" aria-expanded={modal==='notifications'} aria-describedby={unread>0?'notification-count':undefined} onClick={()=>{setModal('notifications');void refreshInbox();}}><Bell size={17} aria-hidden="true"/>{unread>0&&<i className="notification-counter" aria-hidden="true">{unread>99?'99+':unread}</i>}</button>
      {unread>0&&<span id="notification-count" hidden>{translate(prefs.language,'{count} unread',{count:unread})}</span>}
      <button className="avatar" aria-label="Open profile" onClick={()=>go('account')}>{prefs.avatar?<img src={prefs.avatar} alt=""/>:displayName?displayName.split(/ +/).slice(0,2).map(x=>x[0].toUpperCase()).join(''):<UserRound size={17}/>}</button></div>
   </header>
   <main className="content" id="main-content" tabIndex={-1} aria-busy={!ready} data-view={page}>
    {ready?<div className="view-enter" key={page==='admin'?`${page}-${canAdmin}`:page==='study'?`study-${studySection}`:page}><View {...props}/></div>:<Loading/>}
   </main>
   </div>
   <nav className="mobile-nav" aria-label="Mobile navigation">{mobile.map(key=>{const {label,Icon}=byKey[key];return <a href={'#'+key} onClick={pick(key)} key={key} className={mobileActive===key?'active':''} aria-current={page===key?'page':undefined}><Icon/>{translate(prefs.language,({daily:'Sadhana',study:'Study',journey:'Journey'})[key]||label)}</a>;})}<button className={mobileActive==='more'?'active':''} onClick={()=>setModal('more')} aria-expanded={modal==='more'}><Ellipsis/>{translate(prefs.language,'More')}</button></nav>
   {modal==='notifications'&&<NotificationPopup {...props} close={()=>{setModal('');requestAnimationFrame(()=>notificationButton.current?.focus({preventScroll:true}));}}/>}
   {modal==='more'&&<Modal title="Explore Sadhana" close={close} className="navigation-sheet" focusHeading>
    <nav className="more-navigation" aria-label="All workspace pages">
     {mobileGroups.map(([label,entries])=><section key={label}><h3>{translate(prefs.language,label)}</h3><div>{entries.filter(key=>key!=='admin'||canAdmin).map(key=>{const {label:title,Icon}=byKey[key];return <a key={key} href={'#'+key} onClick={pick(key)} aria-current={page===key?'page':undefined}><Icon size={18}/>{translate(prefs.language,title)}</a>;})}</div></section>)}
     <Link href="/welcome" className="text-link">About Sadhana</Link>
    </nav>
   </Modal>}
   {modal==='arati'&&<Modal className="mobile-sheet" title="Mangal Arati" description={dateLabel(activityDate,prefs.language)} close={close}><form className="form" onSubmit={event=>{event.preventDefault();saveDay(activityDate,{arati});close();notify('Arati attendance saved.');}}><div className="quick-presets"><button className="secondary" type="button" onClick={()=>{saveDay(activityDate,{arati:'Attended at home'});close();notify('Arati attendance saved.');}}>At home</button><button className="secondary" type="button" onClick={()=>{saveDay(activityDate,{arati:'Attended at temple'});close();notify('Arati attendance saved.');}}>At temple</button><button className="secondary" type="button" onClick={()=>{saveDay(activityDate,{arati:'Missed'});close();notify('Arati attendance saved.');}}>Missed</button></div><Field label="Attendance"><select required value={arati} onChange={event=>setArati(event.target.value)}><option value="">Choose attendance</option>{attendance.map(item=><option key={item}>{item}</option>)}</select></Field><footer><button className="secondary" type="button" onClick={close}>Cancel</button><button className="primary">Save attendance</button></footer></form></Modal>}
   {modal==='quick-practice'&&<QuickPractice {...props} activity={quickActivity} date={activityDate}/>}
   {modal==='widgets'&&<Modal title="Customize dashboard" description="Show, hide, or reorder your widgets." close={close}><div className="form">{[...widgetDraft,...widgetKeys.filter(key=>!widgetDraft.includes(key))].map(key=><div className="row between" key={key} draggable onDragStart={()=>setDrag(key)} onDragOver={event=>event.preventDefault()} onDrop={()=>{const next=widgetDraft.filter(item=>item!==drag);const index=next.indexOf(key);if(drag&&drag!==key&&index>=0){next.splice(index,0,drag);setWidgetDraft(next);}}}><label><input type="checkbox" checked={widgetDraft.includes(key)} onChange={e=>setWidgetDraft(e.target.checked?[...widgetDraft,key]:widgetDraft.filter(item=>item!==key))}/> {widgetLabels[key]}</label>{widgetDraft.indexOf(key)>0&&<button type="button" className="secondary" onClick={()=>{const next=[...widgetDraft];const i=next.indexOf(key);[next[i-1],next[i]]=[next[i],next[i-1]];setWidgetDraft(next);}}>Move up</button>}</div>)}<div className="row between"><button className="secondary" onClick={()=>setWidgetDraft(widgetKeys)}>Restore all</button><button className="primary" onClick={()=>{savePrefs({widgets:widgetDraft});close();notify('Dashboard updated.');}}>Save layout</button></div></div></Modal>}
   {modal==='onboarding'&&ready&&<Onboarding {...props} prefs={{...basePrefs,name}}/>}
   {modal==='reset'&&<PasswordReset {...props}/>}
   {toast&&<div className="toast" role="status"><Check size={17}/>{toast.text}{toast.undo&&<button onClick={toast.undo}>Undo</button>}<button aria-label="Dismiss message" onClick={()=>setToast(null)}><X size={14}/></button></div>}
 </div></SectionGuidesVisible.Provider></Language.Provider>;
}

'use client';
import {AlertPanel,localRows,langText} from './alert-hub'
import {shift} from './model.mjs'
import { useEffect, useState } from 'react';
import { Bell, Check, ChevronRight, Clock3, CalendarDays, ShieldCheck, Users } from 'lucide-react';
import { dateLabel, dayKey, clock, formatTime, id, list } from './model.mjs';
import { reminderRead, visibleReminders } from './reminders.mjs';
import { dateField, field, notesField, RecordEditor, Records, titleField, useRemove } from './practice';
import { ErrorMessage, Field, Modal, NewButton, PageTop, Tabs, useText } from './ui';

const accountTitles={
 mentor_request:'Mentor request received',
 mentor_accepted:'Mentor request accepted',
 role_granted:'New role assigned',
};
const roleNames={admin:'Admin',mentor:'Mentor',super_admin:'Super Admin'};

function inboxItems(accountItems,reminders,zone) {
 const account=accountItems.map(item=>{
  const at=new Date(item.created_at);
  return {
   key:'account:'+item.id, title:accountTitles[item.kind]||'Account update',
   detail:item.kind==='role_granted'?roleNames[item.detail]||item.detail:item.detail,
   Icon:item.kind==='role_granted'?ShieldCheck:Users,
   day:dayKey(at,zone),time:clock(at,zone),unread:!item.read_at,account:item,
  };
 });
 const due=reminders.map(({reminder,occurrence,read})=>({
  key:'reminder:'+reminder.id,title:reminder.title,detail:reminder.category,Icon:CalendarDays,
  day:occurrence,time:reminder.time,unread:!read,reminder,occurrence,
 }));
 return [...account,...due].sort((a,b)=>b.day.localeCompare(a.day)||b.time.localeCompare(a.time));
}

function Inbox({alerts,docs,today,now,prefs,inbox,inboxError,refreshInbox,update,notify,go,preview=false}) {
 const t=useText();
 const [filter,setFilter]=useState('All');
 const [marking,setMarking]=useState(null);
 const l=langText(prefs.language);
 const items=[...localRows(alerts,prefs),...inboxItems(inbox?.items||[],visibleReminders(docs,today,now,prefs),prefs.zone)].filter(item=>item.reminder?.archivedOn!==item.day).sort((a,b)=>b.day.localeCompare(a.day)||b.time.localeCompare(a.time));
 const filtered=filter==='Unread'?items.filter(item=>item.unread):items;
 const visible=preview?filtered.slice(0,6):filtered;
 const groups=[['Today',visible.filter(item=>item.day===today)],[l('Yesterday','গতকাল','कल'),visible.filter(item=>item.day===shift(today,-1))],['Earlier',visible.filter(item=>item.day<shift(today,-1))]];
 const GroupHeading=preview?'h3':'h2';
 async function markAccount(item) {
  if(marking!==null)return false;
  setMarking(item.id);
  try{return await refreshInbox('notification-read',{id:item.id});}
  finally{setMarking(null);}
 }
 function setReminderRead(item,read) {
  update({['reminder:'+item.reminder.id]:reminderRead(item.reminder,item.occurrence,read)});
 }
 async function openMentor(item) {
  go(item.account.kind==='announcement'?item.account.destination||'notifications':'mentor');
  if(item.unread)await refreshInbox('notification-read',{id:item.account.id});
 }
 return <div className="notification-feed">
  <Tabs value={filter} set={setFilter} options={['All','Unread']} label="Filter notifications"/>
  {!preview&&items.some(i=>i.unread)&&<button className="clean-link" disabled={marking!==null} onClick={async()=>{
   const changes={}
   for(const i of items)if(i.reminder&&i.unread)changes['reminder:'+i.reminder.id]=reminderRead(i.reminder,i.occurrence,true)
   if(Object.keys(changes).length)update(changes)
   if(alerts)void alerts.invoke('read',{key:'*'})
   if(inbox?.unread){setMarking('*');try{await refreshInbox('notification-all')}finally{setMarking(null)}}
  }}>{l('Mark all as read','সব পড়া হয়েছে','सभी को पढ़ा हुआ चिह्नित करें')}</button>}
  {inboxError&&<ErrorMessage action={<button className="secondary" onClick={()=>refreshInbox()}>{t('Try again')}</button>}>{t(inboxError)}</ErrorMessage>}
  {!inbox&&!inboxError&&<p className="notification-loading" role="status">{t('Loading notifications…')}</p>}
  {visible.length===0&&inbox&&!inboxError&&<div className="notification-empty"><Bell size={23} aria-hidden="true"/><strong>{t(filter==='Unread'?'You’re all caught up':'No notifications yet')}</strong><p>{t(filter==='Unread'?'New activity will appear here.':'Mentor updates and due reminders will appear here.')}</p></div>}
  {groups.map(([label,rows])=>rows.length>0&&<section key={label} className="notification-group">
   <GroupHeading>{t(label)}</GroupHeading><ul>{rows.map(item=>{
    const {Icon}=item;
    const mentorLink=['mentor_feedback','mentor_request','mentor_accepted'].includes(item.account?.kind);
    const title=item.account?.kind==='announcement'?item.account.title:item.account?.kind==='mentor_feedback'?l('Mentor feedback','মেন্টরের মতামত','मार्गदर्शक की प्रतिक्रिया'):t(item.title);
    const detail=mentorLink||item.account?.kind==='announcement'||item.event?item.detail:t(item.detail);
    const meta=[detail,item.day!==today&&dateLabel(item.day,prefs.language,{month:'short',day:'numeric'}),formatTime(item.time,prefs.language)].filter(Boolean).join(' · ');
    return <li key={item.key} className="notification-row" data-unread={item.unread}>
      <span className="notification-symbol"><Icon size={18} aria-hidden="true"/></span>
      <div className="notification-copy">
       {item.event?<button className="notification-title" onClick={()=>{void alerts.invoke('read',{key:item.key});alerts.open(item.event)}}>{title} ›</button>:mentorLink||item.account?.kind==='announcement'?<button className="notification-title" type="button" disabled={marking!==null} onClick={()=>openMentor(item)}>{title}<ChevronRight size={14} aria-hidden="true"/></button>:<strong>{title}</strong>}
       <small>{meta}</small>
       <div className="notification-actions">
        {item.unread&&<button type="button" className="clean-link" disabled={Boolean(item.account)&&marking!==null} onClick={()=>item.event?alerts.invoke('read',{key:item.key}):item.account?markAccount(item.account):setReminderRead(item,true)}><Check size={14} aria-hidden="true"/>{t('Mark read')}</button>}
        {!preview&&<button className="clean-link" onClick={()=>item.event?alerts.invoke('archive',{key:item.key}):item.account?refreshInbox('notification-archive',{id:item.account.id}):update({['reminder:'+item.reminder.id]:{...reminderRead(item.reminder,item.occurrence,true),archivedOn:item.day}})}>{l('Archive','সরিয়ে রাখুন','संग्रह करें')}</button>}
        {item.event&&!item.unread&&<button className="clean-link" onClick={()=>alerts.invoke('read',{key:item.key,read:false})}>{t('Mark unread')}</button>}
        {item.reminder&&!item.unread&&<button type="button" className="clean-link" onClick={()=>setReminderRead(item,false)}>{t('Mark unread')}</button>}
        {item.reminder&&<button type="button" className="clean-link" onClick={()=>{update({['reminder:'+item.reminder.id]:{...item.reminder,snooze:Date.now()+600000,snoozeOn:item.occurrence}});notify(t('Snoozed for 10 minutes.'));}}><Clock3 size={14} aria-hidden="true"/>{t('Snooze 10 min')}</button>}
       </div>
      </div>
      {item.unread&&<span className="notification-unread" role="img" aria-label={t('Unread')}/>}
    </li>;
   })}</ul>
  </section>)}
 </div>;
}

export function NotificationPopup({close,go,conflicts,...props}) {
 const t=useText();
 return <Modal title="Notifications" close={close} className="notification-popover" focusHeading>
  <Inbox {...props} go={go} preview/>
  <footer className="notification-footer">
   {Object.keys(conflicts).length>0&&<button className="secondary" onClick={()=>go('notifications',{section:'Sync conflicts'})}>{t('Review sync conflicts')}</button>}
   <button className="secondary" onClick={()=>go('notifications')}>{t('View all notifications')}<ChevronRight size={16} aria-hidden="true"/></button>
  </footer>
 </Modal>;
}

function NotificationSettings({alerts,prefs,savePrefs,notify}) {
 const t=useText();
 async function toggleBrowserReminders() {
  if(prefs.browserReminders){savePrefs({browserReminders:false});notify(t('Browser reminders disabled.'));return;}
  if(!('Notification' in window)){notify(t('This browser does not support notifications.'));return;}
  try {
   const permission=await Notification.requestPermission();
   savePrefs({browserReminders:permission==='granted'});
   notify(t(permission==='granted'?'Browser reminders enabled.':'Browser permission was not granted.'));
  } catch {notify(t('Browser notification permission is unavailable.'));}
 }
 return <div className="page-stack">
  {alerts?<AlertPanel alerts={alerts} prefs={prefs} savePrefs={savePrefs}/>:<section className="panel form"><div className="notification-settings-title"><Bell size={19} aria-hidden="true"/><h2>{t('Browser alerts')}</h2></div>
   <p className="muted">{t('Show a private reminder alert while Sadhana is open.')}</p>
   <div className="row between"><span className="badge">{t(prefs.browserReminders?'On':'Off')}</span>
    <button className="secondary" onClick={toggleBrowserReminders}>{t(prefs.browserReminders?'Disable browser reminders':'Enable browser reminders')}</button>
   </div>
  </section>}
  <section className="panel form"><div className="notification-settings-title"><Clock3 size={19} aria-hidden="true"/><h2>{t('Quiet hours')}</h2></div>
   {!alerts&&<p className="muted">{t('Pause browser alerts during these hours. Reminders still appear in your inbox.')}</p>}
   <form className="notification-hours" onSubmit={event=>{event.preventDefault();savePrefs(Object.fromEntries(new FormData(event.currentTarget)));notify(t('Quiet hours saved.'));}}>
    <Field label="From"><input type="time" name="quietFrom" required defaultValue={prefs.quietFrom||'22:00'}/></Field>
    <Field label="To"><input type="time" name="quietTo" required defaultValue={prefs.quietTo||'07:00'}/></Field>
    <button className="primary">{t('Save quiet hours')}</button>
   </form>
  </section>
 </div>;
}

export function Notifications({docs,update,notify,today,conflicts,resolve,sync,prefs,savePrefs,notificationSection:tab,setNotificationSection,reminderDraft,setReminderDraft,...props}) {
 const t=useText();
 const [entry,setEntry]=useState(null);
 useEffect(()=>{
  if(reminderDraft){setEntry(reminderDraft);setReminderDraft(null);}
 },[reminderDraft,setReminderDraft]);
 const reminders=list(docs,'reminder').sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 const conflictKeys=Object.keys(conflicts);
 const remove=useRemove(update,notify,'reminder');
 const tabs=['Inbox','Reminders','Settings',...(conflictKeys.length||tab==='Sync conflicts'?['Sync conflicts']:[])];
 return <div className="notifications-page">
  <PageTop title="Notifications" guide="notifications" action={tab==='Reminders'?<NewButton onClick={()=>setEntry({date:today,time:'07:00',category:'Japa',repeat:'Once'})}>Add reminder</NewButton>:null}/>
  <Tabs value={tab} set={setNotificationSection} options={tabs} label="Notification views"/>
  {tab==='Inbox'&&<section className="panel notification-list-panel"><Inbox {...props} docs={docs} today={today} prefs={prefs} update={update} notify={notify}/></section>}
  {tab==='Reminders'&&<section className="panel form"><h2>{t('Scheduled reminders')}</h2>
   {[...new Set(reminders.map(item=>item.category))].map(category=>{
    const inactive=(['Study','Exam','Assignment','Class'].includes(category)&&!prefs.enabledModules.study)||(category==='Achievement'&&!prefs.enabledModules.achievements);
    return <div key={category} className={inactive?'muted':''}><h3>{t(category)}{inactive?' · '+t('Feature hidden'):''}</h3>
    <Records items={reminders.filter(item=>item.category===category)} empty="No scheduled reminders" description="Add a one-off or daily reminder." edit={item=>setEntry({...item,repeat:item.repeat||'Once'})} remove={remove} render={item=><div>
    <strong>{item.title}</strong><small>{item.repeat==='Daily'?t('Daily from')+' ':''}{dateLabel(item.date,prefs.language)} · {formatTime(item.time,prefs.language)} · {t(item.category)}</small>
   </div>}/></div>})}
   {!reminders.length&&<p>{t('No scheduled reminders')} · {t('Add a one-off or daily reminder.')}</p>}
  </section>}
  {tab==='Settings'&&<NotificationSettings alerts={props.alerts} prefs={prefs} savePrefs={savePrefs} notify={notify}/>}
  {tab==='Sync conflicts'&&<section className="panel form"><h2>{t('Sync conflicts')}</h2><p>{t('Choose which version to keep. Pending changes stay in this browser until resolved.')}</p>
   {conflictKeys.length?conflictKeys.map(key=><div className="row between" key={key}><code>{key}</code><div className="row"><button className="secondary" onClick={()=>resolve(key,'remote')}>{t('Use cloud version')}</button><button className="primary" onClick={()=>resolve(key,'local')}>{t('Keep this device')}</button></div></div>):<p>{t('No sync conflicts.')}</p>}
   <button className="secondary" onClick={sync}>{t('Retry sync')}</button>
  </section>}
  {entry&&<RecordEditor title="Schedule a reminder" close={()=>setEntry(null)} entry={entry} fields={[titleField,{...dateField,label:'Start date'},field('time','Local time','time',{required:true}),field('repeat','Repeat',null,{options:['Once','Daily'],required:true}),field('category','Category',null,{options:['Morning routine','Arati','Japa','Reading','Hearing','Seva','Class','Assignment','Exam','Study','Sleep','Wake-up','Festival','Mentor','Weekly report','Achievement','Other'],required:true}),notesField]} save={values=>{
   const changed=values.date!==entry.date||values.time!==entry.time||values.repeat!==entry.repeat;
   const state=changed?{read:false,readOn:null,sent:null,sentOn:null,snooze:null,snoozeOn:null}:{};
   update({['reminder:'+(entry.id||id())]:{...values,...state}});setEntry(null);notify(t('Reminder saved.'));
  }}/>}
 </div>;
}

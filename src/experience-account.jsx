'use client';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Bell, BookOpen, ChevronRight, Compass, Heart, Settings2, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { SignOut } from './account';
import { essentialActivities } from './essential-model.mjs';
import { optionalModules } from './experience.mjs';
import { id, num, profiles } from './model.mjs';
import { ErrorMessage, Field, Lotus, Modal, PageTop, useText } from './ui';

export function ExperienceChoices({mode,select}) {
 const t=useText();
 return <fieldset className="v3-mode-choice"><legend>{t('App experience')}</legend>
  {[
   ['simple','Simple Mode','Daily practice, Analysis, and Calendar.',Lotus],
   ['advanced','Advanced Mode','The full dashboard, planning, and detailed reports.',Compass],
  ].map(([value,label,description,Icon])=><label key={value} className="v3-choice">
   <input type="radio" name="interface-mode" checked={mode===value} onChange={()=>select(value)}/>
   <span className="v3-symbol"><Icon size={21} aria-hidden="true"/></span><span><strong>{t(label)}</strong><small>{t(description)}</small></span>
  </label>)}
 </fieldset>;
}

export default function ExperienceAccount({prefs,experience,savePrefs,go,open,notify,user,pending,endSession,canAdmin,accountSection,today,docs}) {
 const t=useText();
 const [newActivity,setNewActivity]=useState(false);
 useEffect(()=>{
  if(accountSection==='activities')document.getElementById('v3-activities')?.scrollIntoView({block:'start'});
 },[accountSection]);
 const actions=[
  ['mentor','Mentor Connect',Heart],['settings','Appearance and preferences',Settings2],
  ['notifications','Notifications',Bell],['privacy','Data and privacy',ShieldCheck],['account-settings','Manage account',UserRound],
  ...(canAdmin?[['admin','Administration',ShieldCheck]]:[]),
 ];
 const extraKeys=new Set(prefs.simpleActivities||[]);
 const baseKeys=['arati','tulasi','guru','sandhya'];
 const activityRows=[...essentialActivities,...prefs.custom];
 const order=[...new Set([...prefs.order,...activityRows.map(([key])=>key)])];
 const move=(key,direction)=>{
  const index=order.indexOf(key);
  if(index+direction<0||index+direction>=order.length)return;
  [order[index],order[index+direction]]=[order[index+direction],order[index]];
  savePrefs({order});
 };
 function toggleActivity(key,checked) {
  const custom=prefs.custom.some(item=>item[0]===key);
  if(baseKeys.includes(key)||custom){
   savePrefs({hidden:checked?prefs.hidden.filter(item=>item!==key):[...new Set([...prefs.hidden,key])]});
  }else{
   const values=checked?[...extraKeys,key]:[...extraKeys].filter(item=>item!==key);
   savePrefs({simpleActivities:values,hidden:checked?prefs.hidden.filter(item=>item!==key):prefs.hidden});
  }
 }
 function openReminder(kind,label,time,category) {
  const key='sadhana-'+kind;
  const entry=docs['reminder:'+key];
  go('notifications',{section:'Reminders',reminder:{date:today,time,repeat:'Daily',category,title:t(label),...entry,id:key}});
 }
 return <div className="v3-essential v3-account">
  <PageTop title="My Account"/>
  {experience.existing&&<p className="v3-empty">{t('Your workspace opens in Advanced Mode. You can try Simple Mode with the same records and settings.')}</p>}
  <section className="v3-panel v3-account-profile">
   <span className="profile-photo">{prefs.avatar?<img src={prefs.avatar} alt=""/>:<UserRound size={29} aria-hidden="true"/>}</span>
   <div><h2>{prefs.spiritual||prefs.name||t('Your profile')}</h2><p className="muted">{t(prefs.profile)}</p></div>
   <button className="secondary" onClick={()=>go('account')}>{t('Edit profile')}</button>
  </section>
  <section className="v3-panel" aria-label={t('App experience')}>
   <ExperienceChoices mode={experience.mode} select={mode=>{savePrefs({interfaceMode:mode});notify('Experience updated.');}}/>
  </section>
  <section className="v3-panel">
   <div className="v3-section-head"><div><h2>{t('Optional features')}</h2><p>{t('Turning a feature off hides its tools and keeps its records.')}</p></div></div>
   <ul className="v3-account-list">{optionalModules.map(([key,label,description])=><li key={key}>
    <label className="v3-toggle"><span><strong>{t(label)}</strong><small>{t(key==='study'&&prefs.profile==='Student Devotee'?'Optional for students · subjects, tasks and exams':description)}</small></span><input type="checkbox" role="switch" checked={experience.modules[key]} onChange={event=>savePrefs({modules:{...experience.modules,[key]:event.target.checked}})}/></label>
    {experience.modules[key]&&<button type="button" className="secondary" aria-label={t('Open {feature}',{feature:t(label)})} onClick={()=>go(key)}>{t('Open')}<ChevronRight size={15} aria-hidden="true"/></button>}
   </li>)}</ul>
  </section>
  <section className="v3-panel">
   <div className="v3-section-head"><h2>{t('Spiritual goals')}</h2><Lotus size={23}/></div>
   <form className="form" onSubmit={event=>{
    event.preventDefault();const values=Object.fromEntries(new FormData(event.currentTarget));
    savePrefs({...values,goal:num(values.goal),reading:num(values.reading),hearingGoal:num(values.hearingGoal)});
    notify('Preferences saved.');
   }}>
    <div className="field-grid">
     <Field label="Daily chanting rounds"><input name="goal" type="number" inputMode="numeric" min="1" max="108" defaultValue={prefs.goal} required/></Field>
     <Field label="Daily reading minutes"><input name="reading" type="number" inputMode="numeric" min="1" max="1440" defaultValue={prefs.reading} required/></Field>
     <Field label="Daily hearing minutes" optional><input name="hearingGoal" type="number" inputMode="numeric" min="1" max="1440" defaultValue={prefs.hearingGoal||''}/></Field>
     <Field label="Bedtime target" optional><input name="sleep" type="time" defaultValue={prefs.sleep}/></Field>
     <Field label="Wake-up target" optional><input name="wake" type="time" defaultValue={prefs.wake}/></Field>
    </div><footer><button className="primary">{t('Save goals')}</button></footer>
   </form>
   <div className="row">
    <button type="button" className="clean-link" onClick={()=>openReminder('bedtime','Bedtime reminder',prefs.sleep||'22:00','Sleep')}><Bell size={15} aria-hidden="true"/>{t('Bedtime reminder')}</button>
    <button type="button" className="clean-link" onClick={()=>openReminder('wake','Wake-up reminder',prefs.wake||'06:00','Wake-up')}><Bell size={15} aria-hidden="true"/>{t('Wake-up reminder')}</button>
   </div>
  </section>
  <details className="v3-panel v3-panel-details" id="v3-activities" open={accountSection==='activities'||undefined}>
   <summary>{t('Organize activities')}</summary>
   <p className="muted">{t('Choose which activities appear in your Daily Sadhana.')}</p>
   <ul className="v3-account-list">{order.map((key,index)=>{
    const activity=activityRows.find(item=>item[0]===key);
    if(!activity)return null;
    const [,label]=activity;
    const shown=!prefs.hidden.includes(key)&&(baseKeys.includes(key)||extraKeys.has(key)||prefs.custom.some(item=>item[0]===key));
    return <li key={key}><label className="v3-toggle"><span><strong>{t(label)}</strong>{prefs.customGoals[key]&&<small>{prefs.customGoals[key]}</small>}</span><input type="checkbox" role="switch" checked={shown} onChange={event=>toggleActivity(key,event.target.checked)}/></label>
     <div className="row"><button type="button" className="icon-btn" disabled={index===0} aria-label={t('Move {activity} up',{activity:t(label)})} onClick={()=>move(key,-1)}><ArrowUp size={16} aria-hidden="true"/></button>
      <button type="button" className="icon-btn" disabled={index===order.length-1} aria-label={t('Move {activity} down',{activity:t(label)})} onClick={()=>move(key,1)}><ArrowDown size={16} aria-hidden="true"/></button></div>
    </li>;
   })}</ul>
   <button className="secondary" onClick={()=>setNewActivity(true)}>{t('Add a custom activity')}</button>
  </details>
  <section className="v3-panel">
   <div className="v3-section-head"><h2>{t('Preferences and connections')}</h2></div>
   <label className="v3-toggle v3-text-toggle"><span><strong>{t('Comfortable reading size')}</strong></span><input type="checkbox" role="switch" checked={Boolean(prefs.largeText)} onChange={event=>savePrefs({largeText:event.target.checked})}/></label>
   <ul className="v3-account-links">{actions.map(([route,label,Icon])=><li key={route}><button type="button" onClick={()=>go(route)}><Icon size={18} aria-hidden="true"/><span>{t(label)}</span><ChevronRight size={16} aria-hidden="true"/></button></li>)}</ul>
   <div className="row"><button className="secondary" onClick={()=>open({modal:'onboarding'})}>{t('Guided setup')}</button><button className="secondary" onClick={()=>open({modal:'release-notice'})}><Sparkles size={16} aria-hidden="true"/>{t('What’s new')}</button><SignOut user={user} pending={pending} endSession={endSession}/></div>
  </section>
  {newActivity&&<Modal title="Add a custom activity" close={()=>setNewActivity(false)} className="mobile-sheet" focusHeading>
   <form className="form" onSubmit={event=>{
    event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));
    if(!data.name.trim())return;
    const key='custom-'+id();
    savePrefs({custom:[...prefs.custom,[key,data.name.trim(),data.type]],customGoals:{...prefs.customGoals,[key]:data.goal.trim()}});
    setNewActivity(false);notify('Activity updated.');
   }}>
    <Field label="Activity name"><input name="name" maxLength={100} required/></Field>
    <Field label="Field type"><select name="type">{[['check','Completion'],['minutes','Minutes'],['time','Time'],['number','Number'],['text','Text']].map(([value,label])=><option key={value} value={value}>{t(label)}</option>)}</select></Field>
    <Field label="Goal label" optional><input name="goal" maxLength={100}/></Field>
    <footer><button className="primary">{t('Save')}</button></footer>
   </form>
  </Modal>}
 </div>;
}

export function ModuleDisabled({page,experience,savePrefs,go}) {
 const t=useText();
 const module=optionalModules.find(([key])=>key===page);
 return <div className="v3-essential"><PageTop title={module[1]}/><section className="v3-panel form">
  <p>{t('This feature is turned off. You can turn it on from My Account.')}</p>
  <div className="row"><button className="primary" onClick={()=>savePrefs({modules:{...experience.modules,[page]:true}})}>{t('Turn on {feature}',{feature:t(module[1])})}</button>
   <button className="secondary" onClick={()=>go('me')}>{t('My Account')}</button></div>
 </section></div>;
}

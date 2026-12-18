'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bell, BookOpen, BriefcaseBusiness, Check, GraduationCap, House, Settings2, Sun } from 'lucide-react';
import { dayKey, formatTime, profiles, themes } from './model.mjs';
import { translate } from './localization.mjs';
import { detailsFor, practiceGoals, practices, starterBlocks, starterReminderChanges, widgetLabels } from './personalization.mjs';
import { Field, Language, Lotus, Modal } from './ui';

const steps = [
 ['Lifestyle', 'Make Sadhana yours'],
 ['Practice', 'Choose your daily goals'],
 ['Routine', 'Build your routine'],
 ['Appearance', 'Make room for what matters'],
];
const icons = [GraduationCap, Sun, BriefcaseBusiness, House, Lotus, Settings2];
const fields = ['name', 'spiritual', 'country', 'temple', 'zone', 'personal', 'profile', 'goal', 'reading', 'study', 'wake', 'sleep', 'theme', 'language', 'widgets', 'practiceActivities'];

function toggle(values, key) {
 return values.includes(key) ? values.filter(value=>value!==key) : [...values,key];
}

export default function Onboarding({prefs, docs, ready, today, savePrefs, notify, close, go, experience}) {
 const [step,setStep]=useState(0);
 const [draft,setDraft]=useState(()=>({...prefs,practiceActivities:prefs.practiceActivities ?? detailsFor(prefs.profile).practice}));
 const [customPractice,setCustomPractice]=useState(Boolean(prefs.practiceActivities));
 const [applyRoutine,setApplyRoutine]=useState(false);
 const [reminders,setReminders]=useState([]);
 const [mentor,setMentor]=useState(false);
 const [studyEnabled,setStudyEnabled]=useState(Boolean(experience?.modules.study));
 const [error,setError]=useState('');
 const indicator=useRef(null);
 const t=(text,values)=>translate(draft.language,text,values);
 const plan=starterBlocks(draft.profile,draft,practiceGoals(draft));
 const validReminderKeys=plan.filter(block=>reminders.includes(block.activity)).map(block=>block.activity);
 const change=(key,value)=>setDraft(previous=>({...previous,[key]:value}));

 useEffect(()=>{if(step>0)indicator.current?.focus();},[step]);

 function chooseProfile(profile) {
  setDraft(previous=>({...previous,profile,practiceActivities:customPractice?previous.practiceActivities:detailsFor(profile).practice}));
 }
 function advance(event) {
  event.preventDefault();
  setError('');
  if(!ready)return;
  if(step===0&&draft.zone) {
   try { dayKey(Date.now(),draft.zone.trim()); }
   catch { setError('Use a valid time zone such as Asia/Dhaka.');return; }
  }
  if(step<steps.length-1) {setStep(step+1);return;}
  const values=Object.fromEntries(fields.filter(key=>draft[key]!==undefined)
   .map(key=>[key,typeof draft[key]==='string'?draft[key].trim():draft[key]]));
  values.onboarded=true;
  if(experience)values.modules={...experience.modules,study:studyEnabled};
  const effectiveDay=draft.zone?.trim()?dayKey(Date.now(),draft.zone.trim()):today;
  const changes=starterReminderChanges(docs,plan,validReminderKeys,effectiveDay);
  if(applyRoutine&&plan.length) {
   values.useStarter=true;
   changes['routine-template:'+effectiveDay]={date:effectiveDay,profile:draft.profile,blocks:plan};
  }
  savePrefs(values,changes);
  notify(t('Your workspace is ready.'));
  close();
  go(mentor?'mentor':'home');
 }

 return <Language.Provider value={draft.language}><Modal className="setup-modal" lang={draft.language} focusHeading title={steps[step][1]} description={t('Step {step} of {total}',{step:step+1,total:steps.length})} close={close}>
  <form className="form" onSubmit={advance}>
   <div className="setup-banner" aria-hidden="true"><Lotus size={44}/></div>
   <ol className="setup-steps" ref={indicator} tabIndex={-1} aria-label={t('Onboarding progress')}>
    {steps.map(([label],index)=><li key={label} aria-current={step===index?'step':undefined} data-completed={index<step}>
     <span>{index<step?<Check size={13}/>:new Intl.NumberFormat(draft.language).format(index+1)}</span>{t(label)}
    </li>)}
   </ol>
   <div key={step} className="form setup-content">
   {step===0&&<>
    <div className="field-grid">
     <Field label="Your name" optional><input autoComplete="name" value={draft.name} maxLength={100} onChange={e=>change('name',e.target.value)}/></Field>
     <Field label="Language"><select value={draft.language} onChange={e=>change('language',e.target.value)}><option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option></select></Field>
    </div>
    <fieldset className="setup-fieldset"><legend>{t('Lifestyle profile')}</legend>
     <div className="setup-profile-grid">{profiles.map((profile,index)=>{
      const Icon=icons[index];
      return <label key={profile} className="setup-option">
       <input type="radio" name="profile" value={profile} checked={draft.profile===profile} onChange={()=>chooseProfile(profile)}/>
       <Icon size={19} aria-hidden="true"/><span><strong>{t(profile)}</strong><small>{t(detailsFor(profile).description)}</small></span>
      </label>;
     })}</div>
    </fieldset>
    <details className="setup-details" open={error?true:undefined}><summary>{t('Optional profile details')}</summary>
     <div className="field-grid">
      <Field label="Spiritual name"><input value={draft.spiritual} maxLength={100} onChange={e=>change('spiritual',e.target.value)}/></Field>
      <Field label="Country"><input value={draft.country||''} maxLength={70} onChange={e=>change('country',e.target.value)}/></Field>
      <Field label="Time zone"><input value={draft.zone} placeholder={Intl.DateTimeFormat().resolvedOptions().timeZone} maxLength={60} onChange={e=>change('zone',e.target.value)}/></Field>
      <Field label="Temple or devotional center"><input value={draft.temple||''} maxLength={100} onChange={e=>change('temple',e.target.value)}/></Field>
      <div className="wide"><Field label="Personal devotional goals"><textarea value={draft.personal||''} maxLength={2500} onChange={e=>change('personal',e.target.value)}/></Field></div>
     </div>
    </details>
   </>}
   {step===1&&<>
    <p className="muted field-hint">{t('You can keep the suggested goals or adjust them.')}</p>
    <div className="field-grid">
     {[
      ['goal','Daily chanting rounds',108],
      ['reading','Daily reading minutes',1440],
      ...(draft.profile==='Student Devotee'?[['study','Daily study minutes',1440]]:[]),
     ].map(([key,label,max])=><Field key={key} label={label}><input type="number" min={1} max={max} value={draft[key]} required onChange={e=>change(key,e.target.value===''?'':Number(e.target.value))}/></Field>)}
    </div>
    <fieldset className="setup-fieldset">
     <legend>{t('Dashboard goals')}</legend>
     <p className="muted">{t('Choose which practices to track on your dashboard.')}</p>
     <div className="setup-checks">{Object.entries(practices).map(([key,practice])=>
      <label key={key}><input type="checkbox" checked={practiceGoals(draft).includes(key)} disabled={key==='japa'} onChange={()=>{setCustomPractice(true);change('practiceActivities',toggle(draft.practiceActivities,key));}}/>{t(practice.label)}</label>
     )}</div>
     <button className="secondary" type="button" onClick={()=>{setCustomPractice(false);change('practiceActivities',detailsFor(draft.profile).practice);}}>{t('Use profile recommendations')}</button>
    </fieldset>
   </>}
   {step===2&&<>
    <div className="field-grid">
     <Field label="Wake-up time"><input type="time" required value={draft.wake} onChange={e=>change('wake',e.target.value)}/></Field>
     <Field label="Bedtime"><input type="time" required value={draft.sleep} onChange={e=>change('sleep',e.target.value)}/></Field>
    </div>
    <div className="setup-plan">
     <div className="row between"><h3>{t('Suggested routine')}</h3><BookOpen size={18} aria-hidden="true"/></div>
     {plan.length>0?<ul>{plan.map(block=><li key={block.id}><span>{t(block.title)}</span><span><time dateTime={block.time}>{formatTime(block.time,draft.language)}</time><small>{t('{minutes} min',{minutes:new Intl.NumberFormat(draft.language).format(block.duration)})}</small></span></li>)}</ul>:
      <p className="muted">{t('No suggested blocks fit these hours and activities.')}</p>}
     <label className="setup-check"><input type="checkbox" checked={applyRoutine} disabled={!plan.length} onChange={e=>setApplyRoutine(e.target.checked)}/>{t('Apply this suggested routine')}</label>
    </div>
    {plan.length>0&&<fieldset className="setup-fieldset">
     <legend><Bell size={15} aria-hidden="true"/> {t('Daily inbox reminders')}</legend>
     <div className="setup-checks">{plan.map(block=><label key={block.id}><input type="checkbox" checked={reminders.includes(block.activity)} onChange={()=>setReminders(previous=>toggle(previous,block.activity))}/>{t(block.title)}</label>)}</div>
    </fieldset>}
    <p className="muted">{t('Saved events and classes take priority when times overlap.')}</p>
   </>}
   {step===3&&<>
    {draft.profile==='Student Devotee'&&<label className="setup-check"><input type="checkbox" checked={studyEnabled} onChange={event=>setStudyEnabled(event.target.checked)}/>{t('Study Management')}</label>}
    <fieldset className="setup-fieldset"><legend>{t('Theme')}</legend>
     <div className="setup-themes">{themes.map(theme=><label key={theme} className="setup-option setup-theme" data-preview={theme}>
      <input type="radio" name="theme" checked={draft.theme===theme} onChange={()=>change('theme',theme)}/>
      <span className="setup-theme-preview" aria-hidden="true"><Lotus size={28}/></span>
      <strong>{t(theme)}</strong>
     </label>)}</div>
    </fieldset>
    <fieldset className="setup-fieldset"><legend>{t('Dashboard widgets')}</legend>
     <div className="setup-checks">{Object.entries(widgetLabels).map(([key,label])=><label key={key}>
      <input type="checkbox" checked={draft.widgets.includes(key)} onChange={()=>change('widgets',toggle(draft.widgets,key))}/>{t(label)}
     </label>)}</div>
    </fieldset>
    <label className="setup-check"><input type="checkbox" checked={mentor} onChange={e=>setMentor(e.target.checked)}/>{t('Review mentor options after setup')}</label>
   </>}
   </div>
   {error&&<p className="form-error" role="alert">{t(error)}</p>}
   <footer>
    {step>0&&<button type="button" className="secondary" onClick={()=>{setError('');setStep(step-1);}}><ArrowLeft size={15}/>{t('Back')}</button>}
    {step===2&&<button type="button" className="secondary" onClick={()=>{
     setDraft(previous=>({...previous,wake:prefs.wake,sleep:prefs.sleep}));
     setApplyRoutine(false);setReminders([]);setStep(3);
    }}>{t('Skip routine')}</button>}
    <button className="primary" disabled={!ready}>{t(step===steps.length-1?'Finish setup':'Continue')}<ArrowRight size={15}/></button>
   </footer>
  </form>
 </Modal></Language.Provider>;
}

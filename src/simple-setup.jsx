'use client';
import { useState } from 'react';
import { profiles, num } from './model.mjs';
import { translate } from './localization.mjs';
import { Field, Language, Lotus, Modal } from './ui';
import { ExperienceChoices } from './experience-account';

const steps=['Welcome to Sadhana','Your devotional profile','Essential goals','Ready to begin'];

export default function SimpleSetup({prefs,experience,savePrefs,close,go,notify,openAdvancedSetup}) {
 const [step,setStep]=useState(0);
 const [draft,setDraft]=useState(()=>({language:prefs.language,name:prefs.name,profile:prefs.profile,goal:prefs.goal,
  reading:prefs.reading,hearingGoal:prefs.hearingGoal||'',sleep:prefs.sleep,wake:prefs.wake,interfaceMode:'simple',study:false}));
 const t=(label,values)=>translate(draft.language,label,values);
 const change=(key,value)=>setDraft(previous=>({...previous,[key]:value}));
 function save(event) {
  event.preventDefault();
  if(step<3){setStep(step+1);return;}
  const {study,...values}=draft;
  savePrefs({...values,name:values.name.trim(),reading:num(values.reading)||prefs.reading,goal:num(values.goal),
   hearingGoal:num(values.hearingGoal),modules:{...experience.modules,study},onboarded:true});
  close();go('home');notify('Your workspace is ready.');
 }
 return <Language.Provider value={draft.language}><Modal title={steps[step]} key={step} description={t('Step {step} of {total}',{step:step+1,total:steps.length})} close={close} className="setup-modal" lang={draft.language} focusHeading>
  <form className="form" onSubmit={save}>
   <div className="setup-banner" aria-hidden="true"><Lotus size={42}/></div>
   {step===0&&<Field label="Language"><select value={draft.language} onChange={event=>change('language',event.target.value)}><option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option></select></Field>}
   {step===1&&<div className="field-grid"><Field label="Your name" optional><input autoComplete="name" maxLength={100} value={draft.name} onChange={event=>change('name',event.target.value)}/></Field>
    <Field label="Lifestyle profile"><select value={draft.profile} onChange={event=>{change('profile',event.target.value);if(event.target.value!=='Student Devotee')change('study',false);}}>{profiles.map(profile=><option key={profile} value={profile}>{t(profile)}</option>)}</select></Field></div>}
   {step===2&&<div className="field-grid">
    {[
     ['goal','Daily chanting rounds','number',108],['reading','Daily reading minutes','number',1440],
     ['hearingGoal','Daily hearing minutes','number',1440],['sleep','Bedtime target','time'],['wake','Wake-up target','time'],
    ].map(([key,label,type,max])=><Field key={key} label={label} optional={key!=='goal'}><input type={type} min={type==='number'?1:undefined} max={max} required={key==='goal'} value={draft[key]} onChange={event=>change(key,event.target.value)}/></Field>)}
   </div>}
   {step===3&&<><ExperienceChoices mode={draft.interfaceMode} select={value=>change('interfaceMode',value)}/>
    {draft.profile==='Student Devotee'&&<label className="v3-toggle"><span><strong>{t('Study Management')}</strong><small>{t('Open subjects, assignments, exams, and study tools.')}</small></span><input type="checkbox" checked={draft.study} onChange={event=>change('study',event.target.checked)}/></label>}
    <p className="muted">{t('You can change your experience and optional features from My Account.')}</p>
   </>}
   <footer>{step>0&&<button type="button" className="secondary" onClick={()=>setStep(step-1)}>{t('Back')}</button>}
    {step===0&&<button type="button" className="clean-link" onClick={openAdvancedSetup}>{t('Open detailed setup')}</button>}
    <button className="primary">{t(step===3?'Finish setup':'Continue')}</button>
   </footer>
  </form>
 </Modal></Language.Provider>;
}

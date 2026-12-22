'use client';
import { useDigitalFlag } from './digital-client';
import { Smartphone } from 'lucide-react';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Bell, Accessibility, CalendarDays, ChevronLeft, ChevronRight, CircleHelp, GraduationCap, LayoutGrid, Leaf, ListOrdered, NotebookPen, Palette, Pencil, SlidersHorizontal, Trophy, Users, Compass, Heart, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { SignOut } from './account';
import { essentialActivities } from './essential-model.mjs';
import { optionalModules } from './experience.mjs';
import { id, num, themes } from './model.mjs';
import { Field, Lotus, Modal, PageTop, useText } from './ui';

export function ExperienceChoices({mode,select}) {
 const t=useText();
 return <fieldset className="v3-mode-choice"><legend>{t('App experience')}</legend>
  {[
   ['simple','Simple Mode','Log daily practice, review history and basic analysis, or open the calendar and optional tools.',Lotus],
   ['advanced','Advanced Mode','Explore the dashboard, spiritual tools, routine planning, personal growth and detailed analytics.',Compass],
  ].map(([value,label,description,Icon])=><label key={value} className="v3-choice">
   <input type="radio" name="interface-mode" checked={mode===value} onChange={()=>select(value)}/>
   <span className="v3-symbol"><Icon size={21} aria-hidden="true"/></span><span><strong>{t(label)}</strong><small>{t(description)}</small></span>
  </label>)}
 </fieldset>;
}

const tools={study:GraduationCap,planner:CalendarDays,journal:NotebookPen,wellbeing:Leaf,achievements:Trophy,community:Users};
const titles={experience:'App experience',features:'My features',manage:'Manage features',goals:'Spiritual goals',activities:'Organize activities',appearance:'Appearance & language',accessibility:'Accessibility',help:'Help & guided setup'};

function Row({icon:Icon,label,detail,onClick}) {
 const t=useText();
 return <button type="button" className="hub-row" onClick={onClick}>
  <span className="hub-mark"><Icon size={20} aria-hidden="true"/></span>
  <span><strong>{t(label)}</strong>{detail&&<small>{detail}</small>}</span>
  <ChevronRight size={18} aria-hidden="true"/>
 </button>;
}
function Group({title,children}){
 const t=useText();
 return <section className="hub-group"><h2>{t(title)}</h2><div>{children}</div></section>;
}

export default function ExperienceAccount({prefs,basePrefs,experience,savePrefs,go,open,user,pending,endSession,access,accountSection,today,docs,saveStatus}) {
 const t=useText();
 const [newActivity,setNewActivity]=useState(false);
 const [dirty,setDirty]=useState(false);
 const section=Object.hasOwn(titles,accountSection)?accountSection:'';
 const visit=section=>go('me',{section});
 const digital=useDigitalFlag(user.id);
 const enabled=optionalModules.filter(([key])=>experience.modules[key]);
 if(digital.on)enabled.push(['digital','Digital Wellbeing','Device reports and digital goals']);
 const number=value=>Number(value).toLocaleString(prefs.language);
 const toggle=(key,label)=><label className="v3-toggle"><strong>{t(label)}</strong><input type="checkbox" role="switch" checked={Boolean(prefs[key])} onChange={event=>savePrefs({[key]:event.target.checked})}/></label>;
 const manage=<Row icon={SlidersHorizontal} label="Manage features" onClick={()=>visit('manage')}/>;
 const modeLabel=t(experience.mode==='advanced'?'Advanced Mode':'Simple Mode');
 const profileName=prefs.name||prefs.spiritual||t('Your profile');
 if(!section)return <div className="v3-essential v3-account hub"><PageTop title="My Account"/>
  <section className="hub-identity">
   <div className="hub-profile">
    <Lotus className="hub-bloom" size={172}/>
    <span className="profile-photo">{prefs.avatar?<img src={prefs.avatar} alt=""/>:<Lotus size={43}/>}</span>
    <div><h2>{profileName}</h2>{prefs.spiritual&&prefs.spiritual!==profileName&&<p>{prefs.spiritual}</p>}<small>{t(prefs.profile)}</small></div>
    <button className="secondary" onClick={()=>go('account')}><Pencil size={15} aria-hidden="true"/>{t('Edit profile')}</button>
   </div>
   <Row icon={Compass} label="App experience" detail={modeLabel} onClick={()=>visit('experience')}/>
  </section>
  <div className="hub-columns">
   <div>
    <Group title="My Sadhana">
     <Row icon={Lotus} label="Spiritual goals" detail={t('{rounds} rounds · {minutes} min reading',{rounds:number(prefs.goal),minutes:number(prefs.reading)})} onClick={()=>visit('goals')}/>
     <Row icon={ListOrdered} label="Organize activities" onClick={()=>visit('activities')}/>
     <Row icon={Heart} label="Mentor Connect" onClick={()=>go('mentor')}/>
    </Group>
    <Group title="Personal tools">
     <Row icon={LayoutGrid} label="My features" detail={enabled.length?t('{count} enabled',{count:number(enabled.length)}):t('Choose your tools')} onClick={()=>visit('features')}/>
    </Group>
   </div>
   <div>
    <Group title="Settings">
     <Row icon={Palette} label="Appearance & language" detail={t(prefs.theme)+' · '+({bn:'বাংলা',hi:'हिन्दी',en:'English'})[prefs.language]} onClick={()=>visit('appearance')}/>
     <Row icon={Bell} label="Notifications" onClick={()=>go('notifications')}/>
     <Row icon={Accessibility} label="Accessibility" onClick={()=>visit('accessibility')}/>
     <Row icon={ShieldCheck} label="Data & privacy" onClick={()=>go('privacy')}/>
     <Row icon={UserRound} label="Account management" onClick={()=>go('account-settings')}/>
    </Group>
   </div>
   <div className="hub-support">
    <Group title="Help & support">
     <Row icon={CircleHelp} label="Help & guided setup" onClick={()=>visit('help')}/>
     <Row icon={Sparkles} label="What’s new" onClick={()=>open({modal:'release-notice'})}/>
    </Group>
   </div>
    {(access?.admin||access?.mentor)&&<Group title="Management">
     {access.mentor&&<Row icon={Users} label="Mentor dashboard" onClick={()=>go('mentor',{dashboard:true})}/>}
     {access.admin&&<Row icon={ShieldCheck} label="Administration" detail={access.superAdmin?t('Users and roles'):null} onClick={()=>go('admin')}/>}
    </Group>}
  </div>
  <footer className="hub-footer"><SignOut user={user} pending={pending} endSession={endSession}/><small>SADHANA 3.2</small></footer>
 </div>;
 const extraKeys=new Set(prefs.simpleActivities||[]);
 const baseKeys=['arati','tulasi','guru','sandhya'];
 const activityRows=[...essentialActivities,...prefs.custom];
 const order=[...new Set([...prefs.order,...activityRows.map(([key])=>key)])];
 const activityGroups=[
  ['Morning worship',order.filter(key=>['arati','tulasi','guru'].includes(key))],
  ['Evening worship',['sandhya']],
  ['Other activities',order.filter(key=>!baseKeys.includes(key)&&activityRows.some(row=>row[0]===key))],
 ];
 function move(key,adjacent){
  const a=order.indexOf(key),b=order.indexOf(adjacent);
  if(a<0||b<0)return;
  [order[a],order[b]]=[order[b],order[a]];
  savePrefs({order});
 }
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
 return <div className="v3-essential v3-account hub hub-detail" key={section}>
  <button className="clean-link hub-back" onClick={()=>history.state?.fromHub?history.back():visit(section==='manage'?'features':'')}><ChevronLeft size={18} aria-hidden="true"/>{t('Back')}</button>
  <PageTop title={titles[section]}/>
  {section==='experience'&&<>
   <ExperienceChoices mode={experience.mode} select={interfaceMode=>savePrefs({interfaceMode})}/>
   <p className="muted">{t('Switch modes anytime. Your goals, tools and records stay the same.')}</p>
  </>}
  {section==='features'&&<div className="hub-list">
   {enabled.length?enabled.map(([key,label,description])=><Row key={key} icon={key==="digital"?Smartphone:tools[key]} label={label} detail={t(description)} onClick={()=>go(key)}/>):<div className="hub-empty"><Lotus size={60}/><h2>{t('Choose your tools')}</h2><p>{t('Add optional tools here when you need them.')}</p></div>}
   {manage}
  </div>}
  {section==='manage'&&<>
   <p className="muted">{t('Turning a feature off hides its tools and keeps its records.')}</p>
   <ul className="v3-account-list hub-list">{optionalModules.map(([key,label,description])=>{
    const Icon=tools[key];
    return <li key={key}><label className="v3-toggle"><span className="hub-mark"><Icon size={19} aria-hidden="true"/></span>
      <span><strong>{t(label)}</strong><small>{t(key==='study'&&prefs.profile==='Student Devotee'?'Optional for students · subjects, tasks and exams':description)}</small></span>
      <input type="checkbox" role="switch" checked={experience.modules[key]} onChange={event=>savePrefs({modules:{...experience.modules,[key]:event.target.checked}})}/>
    </label></li>;
   })}
    <li><label className="v3-toggle"><span className="hub-mark"><Smartphone size={19}/></span>
     <span><strong>{t('Digital Wellbeing')}</strong><small>{t('Requires Android for tracking. Turning off stops sync and revokes sharing. Saved records stay private.')}</small></span>
     <input type="checkbox" role="switch" checked={digital.on} disabled={digital.busy} onChange={e=>digital.toggle(e.target.checked)}/>
    </label>{digital.failed&&<button className="clean-link" onClick={digital.retry}>{t('Unavailable · Retry')}</button>}</li>
   </ul>
  </>}
  {section==='accessibility'&&<div className="hub-list">
   {toggle('largeText','Comfortable reading size')}
   <div className="hub-preview"><Lotus size={36}/><strong>{t('Hare Krishna')}</strong><p>{t('Today’s Sadhana')}</p></div>
   {toggle('motion','Celebration animations')}
   {toggle('sound','Japa completion sound')}
  </div>}
  {section==='appearance'&&<>
   <fieldset className="hub-select"><legend>{t('Theme')}</legend>
    {themes.map((theme,i)=><label key={theme}><input type="radio" name="theme" value={theme} checked={theme===prefs.theme} onChange={()=>savePrefs({theme})}/><span className={'hub-theme tone-'+i}><Lotus size={35}/></span>{t(theme)}</label>)}
   </fieldset>
   {[['appearance','Appearance',[['light','Light'],['dark','Dark'],['system','System']]],['language','Language',[['bn','বাংলা'],['en','English'],['hi','हिन्दी']]]].map(([key,title,options])=><fieldset className="hub-select" key={key}><legend>{t(title)}</legend>{options.map(([value,label])=><label key={value}><input type="radio" name={key} value={value} checked={prefs[key]===value} onChange={()=>savePrefs({[key]:value})}/>{t(label)}</label>)}</fieldset>)}
  </>}
  {section==='help'&&<div className="hub-list">
   <Row icon={Compass} label="Guided setup" onClick={()=>open({modal:'onboarding'})}/>
   {toggle('showSectionGuides','Show usage notes')}
   <p>{t('Open How to use on a page for instructions. Choose My features to add tools.')}</p>
   <a className="clean-link" href="/welcome">{t('About Sadhana')} ›</a>
  </div>}
  {section==='goals'&&<section className="v3-panel hub-goals">
   <form className="form" onChange={()=>setDirty(true)} onSubmit={event=>{
    event.preventDefault();const values=Object.fromEntries(new FormData(event.currentTarget));
    savePrefs({...values,goal:num(values.goal),reading:num(values.reading),hearingGoal:num(values.hearingGoal)});
    setDirty(false);
   }}>
    <h2>{t("Chanting")}</h2>
     <Field label="Daily chanting rounds"><input name="goal" type="number" inputMode="numeric" min="1" max="108" defaultValue={prefs.goal} required/></Field>
     <Field label="Morning Japa deadline"><input name="deadline" type="time" defaultValue={prefs.deadline} required/></Field>
     <h2>{t("Reading and hearing")}</h2><div className="field-grid"><Field label="Daily reading minutes"><input name="reading" type="number" inputMode="numeric" min="1" max="1440" defaultValue={basePrefs.reading} required/></Field>
     <Field label="Daily hearing minutes" optional><input name="hearingGoal" type="number" inputMode="numeric" min="1" max="1440" defaultValue={prefs.hearingGoal||''}/></Field>
     </div><h2>{t("Sleep and daily routine")}</h2><div className="field-grid"><Field label="Bedtime target" optional><input name="sleep" type="time" defaultValue={prefs.sleep}/></Field>
     <Field label="Wake-up target" optional><input name="wake" type="time" defaultValue={prefs.wake}/></Field>
    </div><footer>{dirty&&<span role="status">{t("Unsaved changes")}</span>}<button className="primary">{t('Save goals')}</button></footer>
   </form>
   <h2>{t("Reminders")}</h2><div className="row">
    <button disabled={dirty} type="button" className="clean-link" onClick={()=>openReminder('bedtime','Bedtime reminder',prefs.sleep||'22:00','Sleep')}><Bell size={15} aria-hidden="true"/>{t('Bedtime reminder')}</button>
    <button disabled={dirty} type="button" className="clean-link" onClick={()=>openReminder('wake','Wake-up reminder',prefs.wake||'06:00','Wake-up')}><Bell size={15} aria-hidden="true"/>{t('Wake-up reminder')}</button>
    <button disabled={dirty} type="button" className="clean-link" onClick={()=>go('notifications',{section:'Reminders'})}>{t('Scheduled reminders')} ›</button>
   </div>
  </section>}
  {section==='activities'&&<section className="v3-panel hub-activities">
   <p className="muted">{t('Choose which activities appear in your Daily Sadhana.')}</p>
   {activityGroups.map(([title,keys])=><section key={title}><h2>{t(title)}</h2><ul className="v3-account-list">{keys.map((key,index)=>{
    const activity=activityRows.find(item=>item[0]===key);
    if(!activity)return null;
    const [,label]=activity;
    const shown=!prefs.hidden.includes(key)&&(baseKeys.includes(key)||extraKeys.has(key)||prefs.custom.some(item=>item[0]===key));
    return <li key={key}><label className="v3-toggle"><span><strong>{t(label)}</strong>{prefs.customGoals[key]&&<small>{prefs.customGoals[key]}</small>}</span><input type="checkbox" role="switch" checked={shown} onChange={event=>toggleActivity(key,event.target.checked)}/></label>
     {keys.length>1&&<div className="row"><button type="button" className="icon-btn" disabled={index===0} aria-label={t('Move {activity} up',{activity:t(label)})} onClick={()=>move(key,keys[index-1])}><ArrowUp size={16} aria-hidden="true"/></button>
      <button type="button" className="icon-btn" disabled={index===keys.length-1} aria-label={t('Move {activity} down',{activity:t(label)})} onClick={()=>move(key,keys[index+1])}><ArrowDown size={16} aria-hidden="true"/></button></div>}
    </li>;
   })}</ul></section>)}
   <button className="secondary" onClick={()=>setNewActivity(true)}>{t('Add a custom activity')}</button>
  </section>}
  {!dirty&&<small className="muted" role="status">{t(saveStatus)}</small>}
  {newActivity&&<Modal title="Add a custom activity" close={()=>setNewActivity(false)} className="mobile-sheet" focusHeading>
   <form className="form" onSubmit={event=>{
    event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));
    if(!data.name.trim())return;
    const key='custom-'+id();
    savePrefs({custom:[...prefs.custom,[key,data.name.trim(),data.type]],customGoals:{...prefs.customGoals,[key]:data.goal.trim()}});
    setNewActivity(false);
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

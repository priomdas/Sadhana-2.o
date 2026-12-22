'use client';
import { useState } from 'react';
import { Download, UserRound } from 'lucide-react';
import { exportWorkspace, id, list, modes, num, themes } from './model.mjs';
import { field, RecordEditor, Records } from './practice';
import { Field, NewButton, PageTop, SectionNote, Tabs, download, useText } from './ui';
import { Community, Mentor, Admin } from './connected';
import { AccountSettings } from './account';
export function Connected(props){return props.route==='mentor'?<Mentor {...props}/>:props.route==='admin'?<Admin {...props}/>:<Community {...props}/>;}

const preferenceGuides={Appearance:'settingsAppearance',Goals:'settingsGoals','Lifestyle modes':'settingsModes','Data and install':'settingsData',Account:'settingsAccount'};

export function Preferences({prefs,docs,update,savePrefs,open,notify,install,setInstall,today,ready,route,go,user,pending,endSession}) {
 const t=useText();
 const [pane,setPane]=useState(route==='privacy'?'Data and install':route==='account-settings'?'Account':'Appearance');
 const [mode,setMode]=useState(null);
 if(!ready)return <PageTop title="Settings" copy="Opening workspace…"/>;
 function save(event) {
  event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));
  const values={...data};
  for(const key of ['goal','reading','study','water','exercise','attendance'])if(key in values)values[key]=num(values[key]);
  if(pane==='Appearance')Object.assign(values,{motion:data.motion==='on',sound:data.sound==='on',showSectionGuides:data.showSectionGuides==='on'});
  if(pane==='Goals') values.useStarter=data.useStarter==='on';
  savePrefs(values);notify('Preferences saved.');
 }
 return <div>{route==='settings'?<><PageTop eyebrow="Your workspace" title="Settings" action={<div className="row"><button className="secondary" onClick={()=>go('me',{section:'experience'})}>{t('App experience')}</button><button className="secondary" onClick={()=>open({modal:'onboarding'})}><UserRound size={16}/>{t('Guided setup')}</button></div>}/>
 <Tabs value={pane} set={setPane} options={Object.keys(preferenceGuides)}/></>:<PageTop title={route==='privacy'?'Data & privacy':'Account management'}/>}
 {route==='privacy'&&<button className="secondary" onClick={()=>go('digital-privacy',{fromHub:true})}>{t('Digital Wellbeing Privacy')}</button>}
 <SectionNote guide={preferenceGuides[pane]}/>
 {pane==='Account'?<AccountSettings user={user} pending={pending} endSession={endSession}/>:pane==='Lifestyle modes'?<section className="panel form"><div className="row between"><div><h2>{prefs.mode}</h2><p className="muted">Lifestyle modes preserve your committed chanting target.</p></div><NewButton onClick={()=>setMode({mode:prefs.mode,start:today,reading:prefs.reading,study:prefs.study})}>Switch mode</NewButton></div>
 <Records items={list(docs,'mode').sort((a,b)=>b.start.localeCompare(a.start))} render={r=><div><strong>{r.mode}</strong><small>{r.start}{r.end?' – '+r.end:''} · {r.study} study min · {r.reading} reading min</small></div>}/>
 </section>:pane==='Data and install'?<section className="panel form"><h2>{t('Workspace data')}</h2><p className="muted">{t('Your signed-in data synchronizes when an internet connection is available.')}</p>
 <p className="muted">{t('Administrators can review and print your synced practice reports. You control mentor sharing in Mentor Connect. Journal entries and personal notes stay private.')}</p>
 <div className="row"><button className="secondary" onClick={()=>download('sadhana-workspace.json','application/json',JSON.stringify({exportedAt:new Date().toISOString(),docs:exportWorkspace(docs,prefs)},null,2))}><Download size={16}/>{t('Export workspace')}</button><button className="secondary" onClick={()=>go('mentor',{fromHub:true})}>{t('Mentor Connect')}</button><button className="secondary" onClick={()=>go('account-settings',{fromHub:true})}>{t('Manage account')}</button></div>
 <h2>{t('Install Sadhana')}</h2>{install?<button className="primary" onClick={async()=>{try{await install.prompt();await install.userChoice;}finally{setInstall(null);}}}>{t('Install application')}</button>:<p>{t('Open your browser menu and choose Install or Add to Home Screen where available.')}</p>}
 </section>:<form key={pane} className="panel form" onSubmit={save}><div className="field-grid">
 {pane==='Appearance'&&<><Field label="Theme"><select name="theme" defaultValue={prefs.theme}>{themes.map(t=><option key={t}>{t}</option>)}</select></Field><Field label="Appearance"><select name="appearance" defaultValue={prefs.appearance}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></Field><Field label="Language"><select name="language" defaultValue={prefs.language}><option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option></select></Field><div className="form">
 <label><input type="checkbox" name="showSectionGuides" defaultChecked={prefs.showSectionGuides}/> {t('Show usage notes')}</label>
 <label><input type="checkbox" name="motion" defaultChecked={prefs.motion}/> Celebration animations</label><label><input type="checkbox" name="sound" defaultChecked={prefs.sound}/> Japa completion sound</label></div></>}
 {pane==='Goals'&&<>{[['goal','Chanting rounds',108],['reading','Reading minutes',1440],['study','Study minutes',1440],['water','Glasses of water',50],['exercise','Exercise minutes',1440],['attendance','Minimum attendance percent',99]].map(([key,label,max])=><Field key={key} label={label}><input type="number" min={1} max={max} name={key} defaultValue={prefs[key]} required/></Field>)}{[['wake','Wake-up time'],['sleep','Preferred bedtime'],['deadline','Morning Japa deadline']].map(([key,label])=><Field key={key} label={label}><input type="time" name={key} defaultValue={prefs[key]} required/></Field>)}<label><input type="checkbox" name="useStarter" defaultChecked={prefs.useStarter!==false}/> Include starter routine blocks</label></>}
 </div><footer><button className="primary">Save preferences</button></footer></form>}
 {mode&&<RecordEditor title="Switch lifestyle mode" description="Review the study and reading targets before applying." entry={mode} close={()=>setMode(null)} fields={[field('mode','Mode',null,{options:modes,required:true}),field('start','Start date','date',{required:true}),field('end','End date','date'),field('study','Study minutes','number',{required:true,min:1,max:1440}),field('reading','Reading minutes','number',{required:true,min:1,max:1440})]} save={v=>{if(v.end&&v.end<v.start)throw new Error('End date must follow start date.');update({['mode:'+id()]:{...v,createdAt:Date.now()}});setMode(null);notify('Lifestyle mode scheduled.');}}/>}</div>;
}

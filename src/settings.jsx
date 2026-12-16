'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Download, LockKeyhole, UserRound } from 'lucide-react';
import { clock, dateLabel, dayKey, formatTime, id, list, modes, num, profiles, themes } from './model.mjs';
import { reminderRead, reminderState, visibleReminders } from './reminders.mjs';
import { removeWorkspace } from './browser-store.mjs';
import { dateField, field, notesField, RecordEditor, Records, titleField, useRemove } from './practice';
import { Field, Lotus, Modal, NewButton, PageTop, SectionNote, Tabs, download, useText } from './ui';
import { Community, Mentor, Admin } from './connected';
export function Connected(props){return props.route==='mentor'?<Mentor {...props}/>:props.route==='admin'?<Admin {...props}/>:<Community {...props}/>;}

const preferenceGuides={Profile:'settingsProfile',Appearance:'settingsAppearance',Goals:'settingsGoals','Lifestyle modes':'settingsModes','Data and install':'settingsData'};

export function Account({mode,setModal,close,account,refresh,notify,user,pending}) {
 const [action,setAction]=useState(({reset:'reset',signup:'register',forgot:'forgot',verification:'resend'})[mode]||'login');
 const [message,setMessage]=useState(mode==='verification'?'This verification link could not be used. Request a new link or try signing in.':'');
 const [email,setEmail]=useState('');
 const [busy,setBusy]=useState(false);
 const [confirmed,setConfirmed]=useState(false);
 async function send(name,form={}) {
  setMessage('');setBusy(true);
  try {
   const result=await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:name,...form})});
   const info=await result.json();
   if(!result.ok)throw new Error(info.error||'Account action failed.');
   if(info.url){location.assign(info.url);return;}
   if(name==='forgot'){setMessage('If an account uses that address, a recovery link will arrive by email.');return;}
   if(name==='resend'){setMessage('If verification is still pending, a new link will arrive by email.');return;}
   if(name==='register'&&!info.authenticated){setAction('resend');setMessage('Check your email for a verification link.');return;}
   if (name==='delete'&&user) await removeWorkspace(user.id);
   await refresh();close();
   notify(name==='logout'?'Signed out.':name==='delete'?'Account deleted.':name==='reset'?'Password updated.':'Signed in.');
   if(name==='register'&&info.authenticated)setModal('onboarding');
  } catch(error){setMessage(error.message);}
  finally{setBusy(false);}
 }
 if(user&&mode!=='reset')return <Modal title="Your profile" description={user.email||'Signed-in workspace'} close={close}><div className="form">
 <button className="secondary" onClick={()=>setModal('onboarding')}>Personalize workspace</button>
 <button className="secondary" disabled={busy||pending>0} onClick={()=>send('logout')}>Sign out</button>
 {pending>0&&<p className="status">{pending} pending changes. Synchronize before signing out.</p>}
 <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Permanently delete my account and cloud records</label><button className="secondary danger" disabled={!confirmed||busy||pending>0} onClick={()=>send('delete')}>Delete account</button>{message&&<p role="status">{message}</p>}</div></Modal>;
 const titles={login:'Welcome to Sadhana',register:'Create your account',forgot:'Recover your account',reset:'Choose a new password',resend:'Verify your email'};
 const labels={login:'Sign in',register:'Create account',forgot:'Send recovery email',reset:'Update password',resend:'Resend verification link'};
 return <Modal title={titles[action]} description={account?.configured?'Access your private workspace on your devices.':'Your browser workspace is ready. Cloud accounts require Supabase configuration.'} close={close}>
 {!account?.configured&&action!=='reset'?<div className="form"><button className="primary" onClick={()=>setModal('onboarding')}><Lotus size={20}/>Personalize this workspace</button><Link className="secondary" href="/welcome">About Sadhana</Link></div>:<form className="form" onSubmit={e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));send(action,{...values,remember:action!=='login'||values.remember==='on'});}}>
 {action==='register'&&<Field label="Full name"><input name="name" autoComplete="name" required maxLength={100}/></Field>}
 {action!=='reset'&&<Field label="Email address"><input type="email" name="email" autoComplete="email" required maxLength={320} value={email} onChange={e=>setEmail(e.target.value)}/></Field>}
 {!['forgot','resend'].includes(action)&&<Field label="Password"><input key={action} type="password" name="password" autoComplete={action==='login'?'current-password':'new-password'} minLength={action==='login'?1:8} maxLength={128} required/></Field>}
 {action==='login'&&<label><input type="checkbox" name="remember" defaultChecked/> Remember me</label>}
 {message&&<p role="status">{message}</p>}
 <button className="primary" disabled={busy}><LockKeyhole size={16}/>{busy?'Please wait…':labels[action]}</button>
 {action==='login'&&account?.googleEnabled&&<button className="secondary" type="button" onClick={()=>send('google')}>Continue with Google</button>}
 {action!=='reset'&&<div className="row">{Object.entries({login:'Sign in',register:'Create account',forgot:'Forgot password?',resend:'Verify email'}).filter(([key])=>key!==action).map(([key,label])=><button className="clean-link" key={key} type="button" onClick={()=>{setAction(key);setMessage('');}}>{label}</button>)}</div>}
 </form>}
 </Modal>;
}
export function Preferences({prefs,docs,savePrefs,open,notify,user,install,setInstall,update,today,ready}) {
 const t=useText();
 const [pane,setPane]=useState('Profile');
 const [mode,setMode]=useState(null);
 const [reset,setReset]=useState(false);
 const [avatar,setAvatar]=useState(false);
 if(!ready)return <PageTop title="Settings" copy="Opening workspace…"/>;
 function save(event) {
  event.preventDefault();const data=Object.fromEntries(new FormData(event.currentTarget));
  if(data.zone)try{dayKey(Date.now(),data.zone);}catch{notify('Use a valid time zone such as Asia/Dhaka.');return;}
  const values={...data};
  for(const key of ['goal','reading','study','water','exercise','attendance'])if(key in values)values[key]=num(values[key]);
  if(pane==='Appearance')Object.assign(values,{motion:data.motion==='on',sound:data.sound==='on',showSectionGuides:data.showSectionGuides==='on'});
  if(pane==='Goals') values.useStarter=data.useStarter==='on';
  savePrefs(values);notify('Preferences saved.');
 }
 return <div><PageTop eyebrow="Your workspace" title="Settings" action={<button className="secondary" onClick={()=>open({modal:'onboarding'})}><UserRound size={16}/>{t('Guided setup')}</button>}/>
 <Tabs value={pane} set={setPane} options={Object.keys(preferenceGuides)}/>
 <SectionNote guide={preferenceGuides[pane]}/>
 {pane==='Lifestyle modes'?<section className="panel form"><div className="row between"><div><h2>{prefs.mode}</h2><p className="muted">Lifestyle modes preserve your committed chanting target.</p></div><NewButton onClick={()=>setMode({mode:prefs.mode,start:today,reading:prefs.reading,study:prefs.study})}>Switch mode</NewButton></div>
 <Records items={list(docs,'mode').sort((a,b)=>b.start.localeCompare(a.start))} render={r=><div><strong>{r.mode}</strong><small>{r.start}{r.end?' – '+r.end:''} · {r.study} study min · {r.reading} reading min</small></div>}/>
 </section>:pane==='Data and install'?<section className="panel form"><h2>Workspace data</h2><p className="muted">{user?'Your signed-in data synchronizes when an internet connection is available.':'This workspace is saved in this browser. Export a copy before clearing site data.'}</p>
 <div className="row"><button className="secondary" onClick={()=>download('sadhana-workspace.json','application/json',JSON.stringify({exportedAt:new Date().toISOString(),docs},null,2))}><Download size={16}/>Export workspace</button><button className="secondary" onClick={()=>open({modal:'account'})}>Manage account</button></div>
 <h2>Install Sadhana</h2>{install?<button className="primary" onClick={async()=>{try{await install.prompt();await install.userChoice;}finally{setInstall(null);}}}>Install application</button>:<p>Open your browser menu and choose Install or Add to Home Screen where available.</p>}
 {!user&&<><label><input type="checkbox" checked={reset} onChange={e=>setReset(e.target.checked)}/> Clear all records from this browser workspace</label><button className="secondary danger" disabled={!reset} onClick={()=>{update(Object.fromEntries(Object.keys(docs).map(k=>[k,null])));setReset(false);notify('Local workspace cleared.');}}>Clear local workspace</button></>}
 </section>:<form key={pane} className="panel form" onSubmit={save}><div className="field-grid">
 {pane==='Profile'&&<><Field label="Full name"><input name="name" maxLength={100} defaultValue={prefs.name}/></Field><Field label="Spiritual name"><input name="spiritual" maxLength={100} defaultValue={prefs.spiritual}/></Field><Field label="Lifestyle profile"><select name="profile" defaultValue={prefs.profile}>{profiles.map(p=><option key={p}>{p}</option>)}</select></Field><Field label="Country"><input name="country" maxLength={70} defaultValue={prefs.country||''}/></Field><Field label="Time zone"><input name="zone" placeholder="Browser time zone" maxLength={60} defaultValue={prefs.zone}/></Field><Field label="Temple or devotional center"><input name="temple" maxLength={100} defaultValue={prefs.temple||''}/></Field><Field label="Personal devotional goals"><textarea name="personal" maxLength={2500} defaultValue={prefs.personal||''}/></Field></>}
 {pane==='Appearance'&&<><Field label="Theme"><select name="theme" defaultValue={prefs.theme}>{themes.map(t=><option key={t}>{t}</option>)}</select></Field><Field label="Appearance"><select name="appearance" defaultValue={prefs.appearance}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></Field><Field label="Language"><select name="language" defaultValue={prefs.language}><option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option></select></Field><div className="form">
 <label><input type="checkbox" name="showSectionGuides" defaultChecked={prefs.showSectionGuides}/> {t('Show usage notes')}</label>
 <label><input type="checkbox" name="motion" defaultChecked={prefs.motion}/> Celebration animations</label><label><input type="checkbox" name="sound" defaultChecked={prefs.sound}/> Japa completion sound</label></div></>}
 {pane==='Goals'&&<>{[['goal','Chanting rounds',108],['reading','Reading minutes',1440],['study','Study minutes',1440],['water','Glasses of water',50],['exercise','Exercise minutes',1440],['attendance','Minimum attendance percent',99]].map(([key,label,max])=><Field key={key} label={label}><input type="number" min={1} max={max} name={key} defaultValue={prefs[key]} required/></Field>)}{[['wake','Wake-up time'],['sleep','Preferred bedtime'],['deadline','Morning Japa deadline']].map(([key,label])=><Field key={key} label={label}><input type="time" name={key} defaultValue={prefs[key]} required/></Field>)}<label><input type="checkbox" name="useStarter" defaultChecked={prefs.useStarter!==false}/> Include starter routine blocks</label></>}
 </div><footer>{pane==='Profile'&&<button className="secondary" type="button" onClick={()=>setAvatar(true)}>Profile picture</button>}<button className="primary">Save preferences</button></footer></form>}
 {avatar&&<RecordEditor title="Profile picture" entry={{avatar:prefs.avatar||''}} close={()=>setAvatar(false)} description="Choose a JPEG, PNG, or WebP under 200 KB." fields={[field('avatar','Picture','file',{accept:'image/jpeg,image/png,image/webp',wide:true})]} save={values=>{savePrefs({avatar:values.avatar||''});setAvatar(false);notify('Profile picture saved.');}}/>}
 {mode&&<RecordEditor title="Switch lifestyle mode" description="Review the study and reading targets before applying." entry={mode} close={()=>setMode(null)} fields={[field('mode','Mode',null,{options:modes,required:true}),field('start','Start date','date',{required:true}),field('end','End date','date'),field('study','Study minutes','number',{required:true,min:1,max:1440}),field('reading','Reading minutes','number',{required:true,min:1,max:1440})]} save={v=>{if(v.end&&v.end<v.start)throw new Error('End date must follow start date.');update({['mode:'+id()]:{...v,createdAt:Date.now()}});setMode(null);notify('Lifestyle mode scheduled.');}}/>}</div>;
}
export function Notifications({docs,update,notify,today,now,conflicts,resolve,sync,prefs,savePrefs}) {
 const [entry,setEntry]=useState(null);
 const [tab,setTab]=useState('Inbox');
 const items=list(docs,'reminder').sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 const remove=useRemove(update,notify,'reminder');
 const timestamp=now||Date.now();
 const time=clock(timestamp,prefs.zone);
 const inbox=visibleReminders(docs,today,timestamp,prefs).map(item=>item.reminder);
 async function enableBrowserReminders() {
   if (!('Notification' in window)) {notify('This browser does not support notifications.');return;}
   try {
     const permission=await Notification.requestPermission();
     savePrefs({browserReminders:permission==='granted'});
     notify(permission==='granted'?'Browser reminders enabled.':'Browser permission was not granted.');
   } catch {notify('Browser notification permission is unavailable.');}
 }
 return <div><PageTop eyebrow="Stay on track" title="Notifications" guide="notifications" action={<NewButton onClick={()=>setEntry({date:today,time:'07:00',category:'Japa',repeat:'Once'})}>Add reminder</NewButton>}/>
 <div className="page-stack"><Tabs value={tab} set={setTab} options={['Inbox','Schedule','Preferences']}/>
 <section className="panel form">{tab==='Preferences'?<><h2>Quiet hours</h2><form className="row" onSubmit={e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));savePrefs(values);notify('Notification preferences saved.');}}><Field label="From"><input type="time" name="quietFrom" defaultValue={prefs.quietFrom||'22:00'}/></Field><Field label="To"><input type="time" name="quietTo" defaultValue={prefs.quietTo||'07:00'}/></Field><button className="secondary">Save quiet hours</button></form><p className="muted">If you enable browser reminders, Sadhana can show a private alert while this workspace is open. The alert leaves reminder titles in the workspace.</p>
 <div><button className="secondary" onClick={prefs.browserReminders?()=>{savePrefs({browserReminders:false});notify('Browser reminders disabled.');}:enableBrowserReminders}>{prefs.browserReminders?'Disable browser reminders':'Enable browser reminders'}</button></div></>:<>
 <h2>{tab==='Inbox'?'Your inbox':'Scheduled reminders'}</h2><Records items={tab==='Inbox'?inbox:items} empty={tab==='Inbox'?'Your inbox is clear':'No scheduled reminders'} description={tab==='Inbox'?'Reminders appear here when they’re due.':'Add a one-off or daily reminder.'} edit={r=>setEntry({...r,repeat:r.repeat||'Once'})} remove={remove} render={r=>{
  const state=reminderState(r,today,time,timestamp);
  return <div><strong>{r.title} {tab==='Inbox'&&!state.read&&<span className="badge">Unread</span>}</strong><small>{r.repeat==='Daily'?'Daily from ':''}{dateLabel(r.date,prefs.language)} · {formatTime(r.time)} · {r.category}</small>
   {tab==='Inbox'&&<div className="row">
    <button className="clean-link" onClick={()=>update({['reminder:'+r.id]:reminderRead(r,state.occurrence,!state.read)})}>{state.read?'Mark unread':'Mark read'}</button>
    <button className="clean-link" onClick={()=>{update({['reminder:'+r.id]:{...r,snooze:Date.now()+600000,snoozeOn:state.occurrence}});notify('Snoozed for 10 minutes.');}}>Snooze 10 min</button>
   </div>}
  </div>;
 }}/></>}</section>
 {Object.keys(conflicts).length>0&&<section className="panel form"><h2>Sync conflicts</h2><p>Choose which version to keep. Pending changes stay in this browser until resolved.</p>{Object.keys(conflicts).map(key=><div className="row between" key={key}><code>{key}</code><div className="row"><button className="secondary" onClick={()=>resolve(key,'remote')}>Use cloud version</button><button className="primary" onClick={()=>resolve(key,'local')}>Keep this device</button></div></div>)}<button className="secondary" onClick={sync}>Retry sync</button></section>}</div>
 {entry&&<RecordEditor title="Schedule a reminder" close={()=>setEntry(null)} entry={entry} fields={[titleField,{...dateField,label:'Start date'},field('time','Local time','time',{required:true}),field('repeat','Repeat',null,{options:['Once','Daily'],required:true}),field('category','Category',null,{options:['Morning routine','Arati','Japa','Reading','Hearing','Seva','Class','Assignment','Exam','Study','Sleep','Festival','Mentor','Weekly report','Achievement','Other'],required:true}),notesField]} save={v=>{
  const reset=v.date!==entry.date||v.time!==entry.time||v.repeat!==entry.repeat;
  const state=reset?{read:false,readOn:null,sent:null,sentOn:null,snooze:null,snoozeOn:null}:{};
  update({['reminder:'+(entry.id||id())]:{...v,...state}});setEntry(null);notify('Reminder saved.');
 }}/>}</div>;
}


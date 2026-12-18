'use client';
import { useRef, useState } from 'react';
import { Camera, UserRound } from 'lucide-react';
import { dayKey, profiles } from './model.mjs';
import { SignOut } from './account';
import { ErrorMessage, Field, PageTop, useText } from './ui';

const bloodGroups=['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const photoTypes=['image/jpeg','image/png','image/webp'];

async function prepareAvatar(file) {
 if(!photoTypes.includes(file.type)||file.size>12_000_000)throw new Error('Choose a JPEG, PNG, or WebP photo under 12 MB.');
 const url=URL.createObjectURL(file);
 try {
  const photo=new Image();
  photo.src=url;
  try {await photo.decode();} catch {throw new Error('This photo could not be opened.');}
  const side=Math.min(photo.naturalWidth,photo.naturalHeight);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=Math.min(side,384);
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fffefa';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(photo,(photo.naturalWidth-side)/2,(photo.naturalHeight-side)/2,side,side,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/jpeg',.82);
 } finally { URL.revokeObjectURL(url); }
}

export default function Profile({prefs,user,savePrefs,notify,open,go,endSession,pending,ready}) {
 const t=useText();
 const picker=useRef(null);
 const [photoDraft,setAvatar]=useState(null);
 const avatar=photoDraft??prefs.avatar??'';
 const [processing,setProcessing]=useState(false);
 const [error,setError]=useState('');
 const name=prefs.spiritual||prefs.name;
 async function choosePhoto(event) {
  const file=event.target.files[0];
  event.target.value='';
  if(!file)return;
  setProcessing(true);
  setError('');
  try {setAvatar(await prepareAvatar(file));}
  catch(failure){setError(failure.message);}
  finally{setProcessing(false);}
 }
 function save(event) {
  event.preventDefault();
  if(!ready||processing)return;
  const values=Object.fromEntries(Array.from(new FormData(event.currentTarget),([key,value])=>[key,value.trim()]));
  if(values.zone){
   try{dayKey(Date.now(),values.zone);}
   catch{setError('Use a valid time zone such as Asia/Dhaka.');return;}
  }
  setError('');
  savePrefs({...values,avatar});
  notify(t('Profile saved.'));
 }
 const input=(key,label,length=100,props={})=><Field label={label} optional><input name={key} defaultValue={prefs[key]||''} maxLength={length} {...props}/></Field>;
 return <div className="profile-page">
  <PageTop eyebrow="Your workspace" title="Profile" guide="settingsProfile" action={<div className="row"><button className="secondary" onClick={()=>go('me')}>{t('App experience')}</button><button className="secondary" onClick={()=>open({modal:'onboarding'})}>{t('Personalize workspace')}</button></div>}/>
  <form className="page-stack" onSubmit={save}>
   <section className="panel profile-identity" aria-labelledby="profile-photo-heading">
    <div className="profile-photo">{avatar?<img alt={t('Profile picture')} src={avatar}/>:<UserRound size={34} aria-hidden="true"/>}</div>
    <div><h2 id="profile-photo-heading">{name||t('Your profile')}</h2><p className="muted">{user.email}</p>
     <div className="row">
      <input ref={picker} type="file" accept={photoTypes.join(',')} hidden disabled={processing} onChange={choosePhoto}/>
      <button type="button" className="secondary" disabled={processing} onClick={()=>picker.current?.click()}><Camera size={16}/>{t(processing?'Preparing photo…':avatar?'Change photo':'Add photo')}</button>
      {avatar&&<button type="button" className="clean-link" disabled={processing} onClick={()=>setAvatar('')}>{t('Remove photo')}</button>}
     </div>
    </div>
   </section>
   <section className="panel form"><h2>{t('Personal details')}</h2><div className="field-grid">
    {input('name','Full name',100,{autoComplete:'name'})}{input('spiritual','Spiritual name')}
    {input('phone','Phone number',32,{type:'tel',autoComplete:'tel'})}
    <Field label="Blood group" optional><select name="bloodGroup" defaultValue={(prefs.bloodGroup||'').replace('−','-')}><option value="">{t('Not specified')}</option>{bloodGroups.map(group=><option key={group}>{group}</option>)}</select></Field>
    {input('city','City',80,{autoComplete:'address-level2'})}{input('country','Country',70,{autoComplete:'country-name'})}
    <div className="wide"><Field label="About me" optional><textarea name="bio" maxLength={500} rows={2} defaultValue={prefs.bio||''}/></Field></div>
   </div><p className="muted">{t('Your phone number and blood group are private profile details.')}</p></section>
   <section className="panel form"><h2>{t('Education')}</h2><div className="field-grid">
    {input('institution','Educational institution',140)}{input('program','Program or class')}{input('yearOfStudy','Year of study',40)}
   </div></section>
   <section className="panel form"><h2>{t('Devotional profile')}</h2><div className="field-grid">
    <Field label="Lifestyle profile"><select name="profile" defaultValue={prefs.profile}>{profiles.map(profile=><option key={profile} value={profile}>{t(profile)}</option>)}</select></Field>
    {input('temple','Temple or devotional center')}{input('zone','Time zone',60,{placeholder:'Asia/Dhaka'})}
    <div className="wide"><Field label="Personal devotional goals" optional><textarea name="personal" maxLength={2500} defaultValue={prefs.personal||''}/></Field></div>
   </div></section>
   {error&&<ErrorMessage>{t(error)}</ErrorMessage>}
   <footer className="profile-save"><button className="primary" disabled={!ready||processing}>{t('Save profile')}</button><SignOut user={user} pending={pending} endSession={endSession}/></footer>
  </form>
 </div>;
}

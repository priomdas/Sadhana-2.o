'use client';
import AndroidDownload from './android-download';
import {buildLabel} from './release.mjs';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LockKeyhole } from 'lucide-react';
import { PublicLinks } from './app/public-links';
import { removeWorkspace } from './browser-store.mjs';
import { ErrorMessage, Field, Loading, Lotus, Modal, useText } from './ui';

const titles={login:'Sign in to Sadhana',register:'Create your account',forgot:'Recover your account',reset:'Choose a new password',resend:'Verify your email'};
const labels={login:'Sign in',register:'Create account',forgot:'Send recovery email',reset:'Update password',resend:'Resend verification link'};
const shortcuts={login:'Sign in',register:'Create account',forgot:'Forgot password?',resend:'Verify email'};

async function requestAccount(action,values={},userId) {
 const headers={'Content-Type':'application/json'};
 if(userId)headers['X-Sadhana-Account']=userId;
 const response=await fetch('/api/auth',{method:'POST',headers,body:JSON.stringify({action,...values})});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error||'Account action failed.');
 return result;
}

function AuthForm({mode,account,refresh,notice='',heading=false,onReset}) {
 const t=useText();
 const [action,setAction]=useState(mode);
 const [message,setMessage]=useState(notice);
 const [error,setError]=useState('');
 const [email,setEmail]=useState('');
 const [busy,setBusy]=useState(false);
 const showGoogle=action==='login'||action==='register';

 async function send(name,values) {
  setMessage('');setError('');setBusy(true);
  try {
   const result=await requestAccount(name,values,account.user?.id);
   if(result.url){location.assign(result.url);return;}
   if(name==='forgot'){setMessage('If an account uses that address, a recovery link will arrive by email.');return;}
   if(name==='resend'){setMessage('If verification is still pending, a new link will arrive by email.');return;}
   if(name==='register'&&!result.authenticated){setAction('resend');setMessage('Check your email for a verification link.');return;}
   if(name==='reset'){onReset();return;}
   if(name==='register')history.replaceState(null,'','#onboarding');
   if(name==='login'&&['#signup','#forgot','#verification','#sign-in-error'].includes(location.hash)) history.replaceState(null,'','#home');
   const verified=await refresh();
   if(!verified?.user)setError('Your session could not be verified. Please sign in again.');
  } catch(failure){setError(failure.message);}
  finally{setBusy(false);}
 }

 return <form className="form" aria-busy={busy} onSubmit={event=>{
  event.preventDefault();
  const values=Object.fromEntries(new FormData(event.currentTarget));
  void send(action,{...values,remember:action!=='login'||values.remember==='on'});
 }}>
  {heading&&<h1>{t(titles[action])}</h1>}
  {action==='register'&&<Field label="Full name"><input name="name" autoComplete="name" required maxLength={100}/></Field>}
  {action!=='reset'&&<Field label="Email address"><input type="email" name="email" autoComplete="email" required maxLength={320} value={email} onChange={event=>setEmail(event.target.value)}/></Field>}
  {!['forgot','resend'].includes(action)&&<Field label="Password"><input key={action} type="password" name="password" autoComplete={action==='login'?'current-password':'new-password'} minLength={action==='login'?1:8} maxLength={128} required/></Field>}
  {action==='login'&&<label><input type="checkbox" name="remember" defaultChecked/> {t('Remember me')}</label>}
  {message&&<p className="status" role="status">{t(message)}</p>}
  {error&&<ErrorMessage>{t(error)}</ErrorMessage>}
  <button className="primary" disabled={busy}><LockKeyhole size={16} aria-hidden="true"/>{t(busy?'Please wait…':labels[action])}</button>
  {showGoogle&&<>{account.googleEnabled&&<p className="muted auth-hint">Google shares your account ID, email and basic profile so Sadhana can identify your account. <Link className="public-inline" href="/privacy#google">How we use this data</Link></p>}<button className="secondary" type="button" disabled={busy||!account.googleEnabled} onClick={event=>send('google',{remember:event.currentTarget.form.elements.remember?.checked??true})}>{t('Continue with Google')}</button>
   {!account.googleEnabled&&<p className="muted auth-hint">{t('Google sign-in is currently unavailable. You can continue with email.')}</p>}</>}
  {action!=='reset'&&<div className="row auth-shortcuts">{Object.entries(shortcuts).filter(([key])=>key!==action).map(([key,label])=>
   <button className="clean-link" key={key} type="button" disabled={busy} onClick={()=>{setAction(key);setMessage('');setError('');}}>{t(label)}</button>)}</div>}
 </form>;
}

const authLinks={signup:'register',forgot:'forgot',reset:'forgot',verification:'resend'};

export function AccountEntry({account,refresh}) {
 const t=useText();
 const [fragment,setFragment]=useState('');
 const [retrying,setRetrying]=useState(false);
 useEffect(()=>{
  const sync=()=>setFragment(location.hash.slice(1));
  sync();
  window.addEventListener('hashchange',sync);
  return ()=>window.removeEventListener('hashchange',sync);
 },[]);
 const mode=Object.hasOwn(authLinks,fragment)?authLinks[fragment]:'login';
 const notice=fragment==='verification'?'This verification link could not be used. Request a new link or try signing in.':
  fragment==='sign-in-error'?'Sign-in could not be completed. Please try again.':
  fragment==='reset'?'Request a new password link to continue.':'';

 return <main className="access-screen" aria-busy={!account||retrying}>
  <div className="access-art" aria-hidden="true"/>
  <section className="access-panel">
   <Link href="/welcome" className="wordmark"><span className="brand-mark"><Lotus size={28}/></span>Sadhana</Link>
   {!account?<Loading/>:account.configured?
    <AuthForm key={fragment} mode={mode} account={account} refresh={refresh} notice={notice} heading/>:
    <div className="form">
     <h1>{t('Account access is unavailable')}</h1>
     <p className="muted">{t(account.unavailable?'Connect to the internet and try again to sign in.':'Account service requires a Supabase configuration.')}</p>
     {account.unavailable&&typeof window!=='undefined'&&window.Native&&<small role="status">Sadhana · {window.accountFailure||"SESSION"}</small>}
     {account.unavailable&&<button type="button" className="secondary" disabled={retrying} onClick={async()=>{setRetrying(true);await refresh();setRetrying(false);}}>{t('Try again')}</button>}
    </div>}
   <AndroidDownload/><PublicLinks/><small className="build-label">{buildLabel}</small>
  </section>
 </main>;
}

function useAccountExit(user,endSession) {
 const t=useText();
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 async function end(action) {
  if(busy)return;
  setError('');setBusy(true);
  try {
   await requestAccount(action,{},user.id);
   if(action==='delete')await removeWorkspace(user.id).catch(()=>{});
   endSession();
  } catch(failure){setError(t(failure.message));}
  finally{setBusy(false);}
 }
 return {error,busy,end};
}

export function PasswordReset({close,account,notify}) {
 return <Modal title={titles.reset} close={close}><AuthForm mode="reset" account={account} onReset={()=>{close();notify('Password updated.');}}/></Modal>;
}

export function SignOut({user,pending,endSession}) {
 const t=useText();
 const {error,busy,end}=useAccountExit(user,endSession);
 return <div className="form">
  <button className="secondary" type="button" disabled={busy||pending>0} onClick={()=>end('logout')}>{t('Sign out')}</button>
  {pending>0&&<p className="status" role="status">{t('Synchronize before signing out.')}</p>}
  {error&&<ErrorMessage>{error}</ErrorMessage>}
 </div>;
}

export function AccountSettings({user,pending,endSession}) {
 const t=useText();
 const {error,busy,end}=useAccountExit(user,endSession);
 const [confirming,setConfirming]=useState(false);
 const [confirmed,setConfirmed]=useState(false);
 const close=()=>{if(!busy){setConfirming(false);setConfirmed(false);}};
 return <section className="panel form"><h2>{t('Account')}</h2>
  <p className="muted">{user.email}</p>
  {user.providers?.length>0&&<p>{t('Sign-in methods')} · {user.providers.map(provider=>provider==='google'?'Google':t('Email')).join(', ')}</p>}
  <div className="account-danger">
   <h3>{t('Delete account')}</h3><p>{t('Permanently remove your account and its cloud records.')}</p>
   <button type="button" className="secondary danger" onClick={()=>setConfirming(true)}>{t('Delete account')}</button>
  </div>
  {confirming&&<Modal title="Delete account" close={close} className="mobile-sheet" focusHeading>
   <div className="form"><label><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/> {t('Permanently delete my account and cloud records')}</label>
   {pending>0&&<p role="status">{t('Synchronize before deleting your account.')}</p>}
   {error&&<ErrorMessage>{error}</ErrorMessage>}
   <footer className="row"><button className="secondary" disabled={busy} onClick={close}>{t('Cancel')}</button>
   <button className="secondary danger" disabled={!confirmed||busy||pending>0} onClick={()=>end('delete')}>{t('Delete account')}</button></footer>
   </div>
  </Modal>}
 </section>;
}

'use client';
import {Download,Smartphone} from 'lucide-react';
import {useText} from './ui';

export default function AndroidDownload({placement}) {
 const t=useText();
 if(typeof window!=='undefined'&&window.Native?.installed)return null;
 const label=t('Download our Android app');
 if(placement==='account')return <a className="hub-row android-download" href="/download">
  <span className="hub-mark"><Smartphone size={20} aria-hidden="true"/></span>
  <span><strong>{label}</strong><small>{t('Latest version and installation guide')}</small></span>
  <Download size={18} aria-hidden="true"/>
 </a>;
 return <a className={placement==='sidebar'?'nav-item android-download':'android-download android-cta'} href="/download" title={label} aria-label={label}>
  <Download size={17} aria-hidden="true"/><span>{placement==='sidebar'?t('Android app'):label}</span>
 </a>;
}

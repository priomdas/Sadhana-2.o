'use client';
import { createContext, isValidElement, useContext, useEffect, useId, useRef } from 'react';
import { ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, CircleAlert, Info, Plus, X } from 'lucide-react';
import { dateLabel, shift } from './model.mjs';
import { translate } from './localization.mjs';
import { sectionGuides } from './section-guides.mjs';

export const Language = createContext('en');
export const SectionGuidesVisible = createContext(true);
export function useText() {
 const language=useContext(Language);
 return (text,values)=>translate(language,text,values);
}
export function Lotus({size=28,...props}) {
 return <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}><path d="M24 37c-8-3-13-8-15-18 8 1 13 4 15 11 2-7 7-10 15-11-2 10-7 15-15 18Zm0 0C15 30 7 37 3 25c2 0 5 0 8 1m13 11c9-7 17 0 21-12-2 0-5 0-8 1M24 30c-6-9-6-14 0-22 6 8 6 13 0 22Z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round"/></svg>;
}
export function Ring({value,size=108,children,color='var(--gold)',label}) {
 const n=Number.isFinite(value)?Math.max(0,Math.min(100,value)):0;
 return <div className="ring" style={{width:size,height:size,'--ring-color':color}} role={label?'img':undefined} aria-label={label}>
   <svg viewBox="0 0 100 100" aria-hidden="true"><circle className="ring-track" cx="50" cy="50" r="43"/><circle className="ring-fill" cx="50" cy="50" r="43" pathLength="100" opacity={n>0?1:0} strokeDasharray={n+' 100'}/></svg>
   <div className="ring-label">{children}</div>
 </div>;
}
export function Modal({title,description,children,close,className='',lang,focusHeading=false}) {
 const modal=useRef(null); const heading=useRef(null); const titleId=useId();const descriptionId=useId();
 const t=useText();
 useEffect(()=>{
   const dialog=modal.current;
   dialog.showModal();
   if(focusHeading)heading.current?.focus({preventScroll:true});
   return ()=>{if(dialog.open)dialog.close();};
 },[focusHeading]);
 return <dialog ref={modal} lang={lang} className={'modal '+className} aria-labelledby={titleId} aria-describedby={description?descriptionId:undefined} onCancel={event=>{event.preventDefault();close();}} onClick={event=>{if(event.target===event.currentTarget)close();}}>
   <section><div className="modal-top"><div><h2 id={titleId} ref={heading} tabIndex={focusHeading?-1:undefined}>{t(title)}</h2>{description&&<p id={descriptionId}>{t(description)}</p>}</div><button className="icon-btn" aria-label={t('Close')} onClick={close}><X size={19}/></button></div>{children}</section>
 </dialog>;
}
export function SectionNote({guide}) {
 const language=useContext(Language);
 const visible=useContext(SectionGuidesVisible);
 if(!visible)return null;
 const [en,bn,hi]=sectionGuides[guide];
 const label=translate(language,'How to use');
 const text={en,bn,hi}[language]??en;
 return <div className="section-note no-print" role="note" aria-label={label}>
   <details><summary><Info size={16} aria-hidden="true"/><strong>{label}</strong><ChevronRight size={14} aria-hidden="true"/></summary><p>{text}</p></details>
 </div>;
}
export function PageTop({eyebrow,title,copy,action,guide}) {
 const t=useText();
 return <><header className="page-top"><div>{eyebrow&&<div className="eyebrow">{t(eyebrow)}</div>}<h1>{t(title)}</h1>{copy&&<p>{t(copy)}</p>}</div>{action}</header>{guide&&<SectionNote guide={guide}/>}</>;
}
export function Empty({title='Nothing recorded yet',description,button,Icon=BookOpen}) {
 const t=useText();
 return <div className="empty"><span className="activity-icon sage"><Icon size={21}/></span><h3>{t(title)}</h3>{description&&<p>{t(description)}</p>}{button}</div>;
}
export function ErrorMessage({children, action}) {
 return <div className="error-message" role="alert"><CircleAlert size={17}/><span>{children}</span>{action}</div>;
}
export function Loading({label='Opening workspace…'}) {
 const t=useText();
 return <div className="loading-view" role="status">
   <span><Lotus size={26}/>{t(label)}</span>
   <div className="loading-lines" aria-hidden="true"><i/><i/><i/></div>
 </div>;
}
export function Tabs({value,set,options,label='View',disabled=false}) {
 const t=useText();
 return <div className="tabs" role="group" aria-label={t(label)}>{options.map(option=>{
   const [key,name]=Array.isArray(option)?option:[option,option];
   return <button type="button" key={key} className={value===key?'active':''} aria-pressed={value===key} disabled={disabled&&value!==key} onClick={()=>set(key)}>{t(name)}</button>;
 })}</div>;
}
export function DateNav({date,set,lang}) {
 const t=useText();
 return <div className="date-nav"><button className="icon-btn" aria-label={t('Previous day')} onClick={()=>set(shift(date,-1))}><ChevronLeft size={18}/></button>
   <label><span><span className="date-full">{dateLabel(date,lang)}</span><span className="date-short">{dateLabel(date,lang,{month:'short',day:'numeric',year:'numeric'})}</span></span><input type="date" aria-label={t('Choose date')} value={date} onChange={e=>e.target.value&&set(e.target.value)}/></label>
   <button className="icon-btn" aria-label={t('Next day')} onClick={()=>set(shift(date,1))}><ChevronRight size={18}/></button></div>;
}
export function NewButton({children,onClick}) {
 const t=useText();
 return <button className="primary" onClick={onClick}><Plus size={17}/>{t(children)}</button>;
}
export function TextLink({children,to,go}) {
 const t=useText();
 return <button className="text-link" onClick={()=>go(to)}>{t(children)}<ArrowUpRight size={15}/></button>;
}
export function Field({label,children,required,optional=false}) {
 const t=useText();
 const isRequired=required??(isValidElement(children)&&children.props.required);
 const marker=isRequired?'Required':optional?'Optional':null;
 return <label className="field"><span className="field-label">{t(label)}{marker&&<small className="field-requirement" aria-hidden="true" data-required={!!isRequired} data-label={t(marker)}/>}</span>{children}</label>;
}
export function download(name,type,body) {
 const file=new Blob([body],{type});
 const url=URL.createObjectURL(file);
 const a=document.createElement('a');a.href=url;a.download=name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

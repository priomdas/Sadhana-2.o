'use client';
import {useEffect,useState} from 'react';
import {useText} from './ui';
import {durationText} from './essential';
import {personalDevice,digital,useDigitalFlag} from './digital-client';
import {aggregate,fields} from './digital-model.mjs';
import {totalDates} from './model.mjs';

export function DigitalReport({data,lang,personal=false}){
 const t=useText();
 if(!data)return null;
 const time=v=>durationText(v??null,lang,t);
 const n=v=>Number(v).toLocaleString(lang);
 return <section className="dw-report">
  <h3>{t('Digital Wellbeing')}</h3>
  <p>{personal?data.label:t('Shared voluntarily')} · Android · {data.from} – {data.to}</p>
  <dl>{Object.keys(fields).filter(key=>['screen','average','morning','bedtime','unlocks'].includes(key)&&data[key]!=null).map(key=><div key={key}><dt>{t(fields[key])}</dt><dd>{key==='unlocks'?n(data[key]):time(data[key])}</dd></div>)}
  {data.goal?.days>0&&<div><dt>{t('Goal consistency')}</dt><dd>{n(data.goal.met)} / {n(data.goal.days)}</dd></div>}
  </dl>
  {data.daily?.length>0&&<h4>{t('Daily screen time')}</h4>}
  <dl>{data.daily?.map(row=><div key={row.date}><dt>{row.date}{!row.complete?' · '+t('Partial'):''}</dt><dd>{time(row.screen)}</dd></div>)}
  {data.apps?.map((app,i)=><div key={i}><dt>{app.name}{app.category?' · '+t(app.category):''}</dt><dd>{time(app.minutes)}</dd></div>)}</dl>
  <small>{t('Days with data')} {n(data.coverage)} / {n(totalDates(data.from,data.to).length)} {data.synced&&<>· {t('Last sync')} {new Date(data.synced).toLocaleString(lang)}</>}</small>
 </section>;
}

export function PersonalDigital({user,from,to,lang}){
 const {on}=useDigitalFlag(user);
 const [report,set]=useState(null);
 const key=JSON.stringify([user,from,to]);
 useEffect(()=>{
  let active=true;
  if(on&&from&&to&&from<=to&&totalDates(from,to).length<=30){
   digital(user,'state').then(async state=>{
    const device=personalDevice(state);
    if(!device||!active)return;
    const rows=await digital(user,'days',{device:device.device,from,to});
    if(!active||!rows.length)return;
    const a=aggregate(rows,state.options);
    set({key,from,to,label:device.label,coverage:rows.length,synced:a.latest,screen:a.screen,average:a.average,
     goal:a.met===null?null:{days:a.days,met:a.met}});
   }).catch(()=>{if(active)set(null)});
  }
  return ()=>{active=false};
 },[on,user,from,to,key]);
 return on&&report?.key===key?<DigitalReport personal data={report} lang={lang}/>:null;
}

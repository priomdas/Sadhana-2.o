'use client';
import { useState } from 'react';
import { ArrowUpRight, Download, Printer } from 'lucide-react';
import { dateLabel, formatTime, shift } from './model.mjs';
import { aratiLabels, chantingBands, essentialReport } from './essential-model.mjs';
import { durationText, WeeklySummary } from './essential';
import { ErrorMessage, Field, PageTop, Tabs, download, useText } from './ui';

export default function BasicAnalysis({docs,prefs,today,go,experience}) {
 const t=useText();
 const [period,setPeriod]=useState('Last 7 days');
 const [custom,setCustom]=useState({from:shift(today,-6),to:today});
 const [error,setError]=useState('');
 const [history,setHistory]=useState(today);
 const from=period==='Custom period'?custom.from:shift(today,period==='Today'?0:period==='Last 30 days'?-29:-6);
 const to=period==='Custom period'?custom.to:today;
 const number=new Intl.NumberFormat(prefs.language,{maximumFractionDigits:1});
 const n=number.format;
 const report=essentialReport(docs,prefs,from,to,today);
 const rest=report.rest;
 const time=value=>formatTime(value,prefs.language)||'—';
 const duration=value=>durationText(value,prefs.language,t);
 const maxCount=Math.max(1,...report.rows.map(row=>row.count));
 const first=history.slice(0,7)+'-01';
 const monthEnd=shift(new Date(Date.UTC(Number(first.slice(0,4)),Number(first.slice(5,7)),1,12)).toISOString().slice(0,10),-1);
 const last=monthEnd>today?today:monthEnd;
 const month=essentialReport(docs,prefs,first,last,today);
 const firstWeekday=new Date(first+'T12:00Z').getUTCDay();
 const labelDate=(value,options)=>dateLabel(value,prefs.language,options);
 const recorded=(row)=>!row.logged?'No record':row.target&&row.count>=row.target&&row.arati?'Recorded day':'Partial record';
 const weekday=new Intl.DateTimeFormat(prefs.language,{weekday:'short',timeZone:'UTC'});
 function applyPeriod(event) {
  event.preventDefault();
  const values=Object.fromEntries(new FormData(event.currentTarget));
  if(values.from>values.to||values.to>today||values.to>shift(values.from,365)){
   setError('Choose up to 366 days, ending today or earlier.');
   return;
  }
  setError('');setCustom(values);
 }
 function exportCsv() {
  const header='Date,Japa rounds,Chanting target,Mangal Arati,Tulasi Arati,Guru Puja,Evening Arati,Hearing minutes,Reading minutes,Seva minutes,Bedtime,Wake-up,Estimated rest minutes,Actual sleep minutes';
  const rows=report.rows.map(({date,count,target,day,hearing,reading,seva,rest})=>
   [date,count,target,day.arati,day.tulasi,day.guru,day.sandhya,hearing,reading,seva,rest.bedTime,rest.wakeTime,rest.duration,rest.actual]
    .map(value=>'"'+String(value??'').replaceAll('"','""')+'"').join(','));
  download('sadhana-'+from+'-'+to+'.csv','text/csv',[header,...rows].join('\r\n'));
 }
 return <div className="v3-essential v3-analysis">
  <PageTop title="Analysis" action={<div className="row no-print"><button className="secondary" onClick={()=>window.print()}><Printer size={16} aria-hidden="true"/>{t('Print / PDF')}</button><button className="secondary" onClick={exportCsv}><Download size={16} aria-hidden="true"/>{t('CSV')}</button></div>}/>
  <div className="v3-analysis-toolbar no-print">
   <Tabs value={period} set={value=>{setPeriod(value);setError('');}} options={['Today','Last 7 days','Last 30 days','Custom period']}/>
   {period==='Custom period'&&<form className="row" onSubmit={applyPeriod}>
    <Field label="From"><input type="date" max={today} name="from" defaultValue={custom.from} required/></Field>
    <Field label="To"><input type="date" max={today} name="to" defaultValue={custom.to} required/></Field>
    <button className="secondary">{t('Apply')}</button>
   </form>}
   {error&&<ErrorMessage>{t(error)}</ErrorMessage>}
  </div>
  <p className="v3-report-range">{labelDate(from)} – {labelDate(to)}</p>
  {!report.entered&&<p className="v3-empty" role="status">{t('No practice recorded in this period.')}</p>}
  <div className="v3-analysis-grid">
   <section className="v3-panel">
    <div className="v3-section-head"><h2>{t('Japa summary')}</h2><strong className="v3-feature-number">{n(report.rounds)} <small>{t('rounds')}</small></strong></div>
    <dl className="v3-metrics">
     <div><dt>{t('Average per calendar day')}</dt><dd>{n(report.rounds/report.rows.length)}</dd></div>
     <div><dt>{t('Daily targets reached')}</dt><dd>{report.eligible?n(report.goals)+' / '+n(report.eligible):'—'}</dd></div>
     <div><dt>{t('Rounds on days with a known goal')}</dt><dd>{report.eligible?n(report.targetRounds)+' / '+n(report.target):'—'}</dd></div>
    </dl>
    <p className="muted">{t('Target totals use days with a saved goal and exclude rest days.')}</p>
    <ul className="v3-bands" aria-label={t('Chanting period')}>{chantingBands.map(band=><li key={band}><span>{t(band)}</span><strong>{n(report.timings[band])}</strong><progress max={Math.max(1,report.rounds)} value={report.timings[band]} aria-label={t(band)}/></li>)}</ul>
    <details className="v3-subdetails"><summary>{t('Daily chanting chart')}</summary>
     <ul className="v3-trends">{report.rows.map(row=><li key={row.date}><button type="button" onClick={()=>go('daily',{date:row.date})}><time dateTime={row.date}>{labelDate(row.date,{month:'short',day:'numeric'})}</time><span aria-hidden="true" style={{'--bar':100*row.count/maxCount+'%'}}></span><strong>{n(row.count)} {t('rounds')}</strong></button></li>)}</ul>
    </details>
   </section>
   <section className="v3-panel">
    <div className="v3-section-head"><h2>{t('Arati attendance')}</h2></div>
    <dl className="v3-metrics">{Object.entries(aratiLabels).map(([key,label])=>{
     const metric=report.arati[key];
     const recorded=metric.attended+metric.missed;
     return <div key={key}><dt>{t(label)}</dt><dd>{recorded?n(metric.attended)+' / '+n(recorded):'—'}</dd></div>;
    })}</dl>
    <p className="muted">{t('Attendance counts days marked attended or missed.')}</p>
    <h3>{t('Hearing, reading and Seva')}</h3>
    <dl className="v3-metrics">{Object.entries(report.durations).map(([key,data])=><div key={key}><dt>{t({hearing:'Lecture hearing',reading:'Grantha Adhyayan',seva:'Seva'}[key])}<small>{data.days?t('{count} logged days · {average} per logged day',{count:n(data.days),average:duration(data.total/data.days)}):t('No record')}</small></dt><dd>{duration(data.days?data.total:null)}</dd></div>)}</dl>
   </section>
   <section className="v3-panel">
    <div className="v3-section-head"><h2>{t('Sleep and wake-up')}</h2></div>
    <dl className="v3-metrics">{[
     ['Average bedtime',time(rest.bed),rest.bedDays],['Average wake-up',time(rest.wake),rest.wakeDays],
     ['Average rest interval',duration(rest.estimate),rest.estimateDays],['Average actual sleep',duration(rest.actual),rest.actualDays],
     ['Bedtime target met',prefs.sleep&&rest.bedDays?n(rest.bedGoals)+' / '+n(rest.bedDays):'—'],
     ['Wake-up target met',prefs.wake&&rest.wakeDays?n(rest.wakeGoals)+' / '+n(rest.wakeDays):'—'],
    ].map(([label,value,days])=><div key={label}><dt>{t(label)}{days>0&&<small>{t('{count} logged days',{count:n(days)})}</small>}</dt><dd>{value}</dd></div>)}</dl>
    <p className="muted">{t('Rest intervals use recorded bed and wake times. Target counts use your current sleep and wake goals.')}</p>
   </section>
   <section className="v3-panel v3-history no-print">
    <div className="v3-section-head"><h2>{t('Sadhana history')}</h2></div>
    <Field label="Choose a date"><input type="date" max={today} value={history} onChange={event=>{if(event.target.value&&event.target.value<=today)setHistory(event.target.value);}}/></Field>
    <p>{labelDate(first,{month:'long',year:'numeric'})}</p>
    <div className="v3-history-grid">
     {Array.from({length:7},(_,index)=><small key={index}>{weekday.format(new Date(Date.UTC(2026,0,4+index)))}</small>)}
     {Array.from({length:firstWeekday},(_,index)=><span aria-hidden="true" key={'blank'+index}/>)}
     {month.rows.map(row=><button key={row.date} className="secondary" aria-pressed={row.date===history} data-record={recorded(row)} aria-label={labelDate(row.date)+' · '+t(recorded(row))} onClick={()=>setHistory(row.date)}>{n(Number(row.date.slice(8)))}{row.logged&&<span aria-hidden="true">{recorded(row)==='Recorded day'?'✓':'•'}</span>}</button>)}
    </div>
    <p className="muted">✓ {t('Recorded day')} · • {t('Partial record')}</p>
    <button className="primary" onClick={()=>go('daily',{date:history})}>{t('Open selected day')}</button>
   </section>
  </div>
  <WeeklySummary docs={docs} prefs={prefs} today={today}/>
  {experience.mode==='advanced'&&<button className="clean-link v3-detailed-link" onClick={()=>go('analytics')}>{t('Detailed analytics')}<ArrowUpRight size={16} aria-hidden="true"/></button>}
 </div>;
}

'use client';
import {ReportButton} from './smart-builder';
import {tracking,studyVisible} from './model.mjs';
import {AcademicSummary} from './academic';
import { PersonalDigital } from './digital-report';
import { useState } from 'react';
import { Moon, Sunrise, ArrowUpRight, Download, Printer, Headphones, BookOpen, Flame, ChevronLeft, ChevronRight } from 'lucide-react';
import { dateLabel, formatTime, shift } from './model.mjs';
import { attendanceSummary, aratiLabels, chantingBands, essentialReport } from './essential-model.mjs';
import { durationText } from './essential';
import { ErrorMessage, Field, Lotus, PageTop, Tabs, download, useText } from './ui';

function DailyChart({rows,go,language}) {
 const [offset,setOffset]=useState(0);
 const t=useText();
 const end=rows.length-offset;
 const days=rows.slice(Math.max(0,end-7),end);
 const max=Math.max(1,...days.map(row=>Math.max(row.target||0,row.count)));
 const n=new Intl.NumberFormat(language).format;
 const label=date=>dateLabel(date,language,{day:'numeric',month:'short'});
 return <div className="chant-chart">
  {rows.length>7&&<div className="chart-pager">
   <button className="icon-btn" disabled={end<=7} aria-label={t('Earlier days')} onClick={()=>setOffset(offset+7)}><ChevronLeft/></button>
   <span aria-live="polite">{label(days[0].date)} – {label(days.at(-1).date)}</span>
   <button className="icon-btn" disabled={!offset} aria-label={t('Later days')} onClick={()=>setOffset(offset-7)}><ChevronRight/></button>
  </div>}
  <div className="chart-days" role="group" aria-label={t('Daily chanting chart')}>
   {days.map(row=>{
    const target=row.day.rest?null:row.target;
    const value=row.japaLogged?n(row.count):'—';
    const description=[dateLabel(row.date,language),row.japaLogged?value+' '+t(row.count===1?'round':'rounds'):t('No record'),target?t('Goal')+' '+n(target):''].filter(Boolean).join(', ');
    return <button key={row.date} aria-label={description} title={description} onClick={()=>go('daily',{date:row.date})}>
     <b>{value}</b>
     <span className="bar-track" aria-hidden="true">
      <i style={{height:100*row.count/max+'%'}}/>
      {target>0&&<em style={{bottom:100*target/max+'%'}}/>}
     </span>
     <time dateTime={row.date}>{dateLabel(row.date,language,{weekday:'short'})}<br/>{n(Number(row.date.slice(8)))}</time>
    </button>;
   })}
  </div>
  <p className="chart-key"><span>{t('Goal')}</span> — {t('No record')}</p>
 </div>;
}

export function PeriodTotals({report,language,includeRest=false}){
 const t=useText();
 const n=new Intl.NumberFormat(language).format;
 const duration=value=>durationText(value,language,t);
 const totals=[
  [Lotus,'Japa rounds',report.japaDays?n(report.rounds):'—'],
  [Flame,'Mangal Arati',attendanceSummary(report.arati.arati,n,t)],
  [Headphones,'Lecture hearing',duration(report.durations.hearing.days?report.durations.hearing.total:null)],
  [BookOpen,'Grantha Adhyayan',duration(report.durations.reading.days?report.durations.reading.total:null)],
 ];
 if(includeRest)totals.push([Moon,'Average bedtime',formatTime(report.rest.bed,language)||'—'],[Sunrise,'Average wake-up',formatTime(report.rest.wake,language)||'—']);
 return (  <dl className="period-totals">{totals.map(([Icon,label,value])=><div key={label}>
   <dt><Icon size={18} aria-hidden="true"/>{t(label)}</dt><dd>{value}</dd>
  </div>)}</dl>);
}
export default function BasicAnalysis({user,docs,prefs,today,go,experience,update}) {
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
 const longest=Math.max(1,...Object.values(report.durations).map(item=>item.total));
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
  const header='Date,Japa rounds,Chanting target,Mangal Arati,Tulasi Arati,Guru Puja,Evening Arati,Hearing minutes,Reading minutes,Seva minutes,Bedtime,Wake-up,Estimated rest minutes,Actual sleep minutes'+(tracking(prefs)?',Study minutes':'');
  const rows=report.rows.map(({date,count,target,day,hearing,reading,seva,rest,japaLogged,study})=>
   [date,japaLogged?count:null,target,day.arati,day.tulasi,day.guru,day.sandhya,hearing||null,reading||null,seva||null,rest.bedTime,rest.wakeTime,rest.duration,rest.actual,...(tracking(prefs)?[study||null]:[])]
    .map(value=>'"'+String(value??'').replaceAll('"','""')+'"').join(','));
  download('sadhana-'+from+'-'+to+'.csv','text/csv',[header,...rows].join('\r\n'));
 }
 return <div className="v3-essential v3-analysis">
  <PageTop title="Analysis" action={<div className="row no-print"><ReportButton {...{user,docs,prefs,today,update}}/><details className="report-menu no-print"><summary><Download size={16}/>{t('Export')}</summary><div><button className="secondary" onClick={()=>window.print()}><Printer size={16} aria-hidden="true"/>{t('Print / PDF')}</button><button className="secondary" onClick={exportCsv}><Download size={16} aria-hidden="true"/>{t('CSV')}</button></div></details></div>}/>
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
  <PeriodTotals report={report} language={prefs.language}/>
 {tracking(prefs)&&<AcademicSummary rows={report.rows} goal={prefs.academicGoal} lang={prefs.language}/>}
 <PersonalDigital user={user.id} lang={prefs.language} from={from} to={to}/>
  <div className="v3-analysis-grid">
   <section className="v3-panel">
    <div className="v3-section-head"><h2>{t('Japa summary')}</h2><span className="muted">{t('{count} days with records',{count:n(report.entered)})}</span></div>
    <DailyChart key={from+to} rows={report.rows} go={go} language={prefs.language}/>
    <details className="v3-subdetails chart-details"><summary>{t('Goals and chanting times')}</summary>
    <dl className="v3-metrics">
     <div><dt>{t('Average per recorded Japa day')}</dt><dd>{report.japaDays?n(report.rounds/report.japaDays):'—'}</dd></div>
     <div><dt>{t('Daily targets reached')}</dt><dd>{report.eligible?n(report.goals)+' / '+n(report.eligible):'—'}</dd></div>
     <div><dt>{t('Rounds on days with a known goal')}</dt><dd>{report.eligible?n(report.targetRounds)+' / '+n(report.target):'—'}</dd></div>
    </dl>
    <p className="muted">{t('Only days with a Japa entry and known goal count. Rest days are excluded.')}</p>
    <ul className="v3-bands" aria-label={t('Chanting period')}>{chantingBands.map(band=><li key={band}><span>{t(band)}</span><strong>{n(report.timings[band])}</strong><progress max={Math.max(1,report.rounds)} value={report.timings[band]} aria-label={t(band)}/></li>)}</ul>
    </details>
   </section>
   <section className="v3-panel">
    <div className="v3-section-head"><h2>{t('Arati attendance')}</h2></div>
    <dl className="v3-metrics">{Object.entries(aratiLabels).map(([key,label])=>{
     const metric=report.arati[key];
     const statuses=[['attended','Attended'],['missed','Missed'],['partial','Partially attended'],['missing','Not recorded'],['unscheduled','Not scheduled'],['exempt','Not applicable']];
     return <div key={key} className="attendance-line"><dt>{t(label)}</dt><dd>{statuses.filter(([id])=>metric[id]||['attended','missed','missing'].includes(id)).map(([id,status])=><span key={id}>{t(status)} <b>{n(metric[id])}</b></span>)}</dd></div>;
    })}</dl>
    <p className="muted">{t('Unrecorded days do not count as missed.')}</p>
    <h3>{t('Hearing, reading and Seva')}</h3>
    <dl className="v3-metrics">{Object.entries(report.durations).map(([key,data])=><div key={key}><dt>{t({hearing:'Lecture hearing',reading:'Grantha Adhyayan',seva:'Seva'}[key])}<small>{data.days?t('{count} logged days · {average} per logged day',{count:n(data.days),average:duration(data.total/data.days)}):t('No record')}</small>{data.days>0&&<progress aria-label={t({hearing:'Lecture hearing',reading:'Grantha Adhyayan',seva:'Seva'}[key])} value={data.total} max={longest}/>}</dt><dd>{duration(data.days?data.total:null)}</dd></div>)}</dl>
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
    <details className="v3-subdetails"><summary>{t('Calendar')}</summary>
    <p>{labelDate(first,{month:'long',year:'numeric'})}</p>
    <div className="v3-history-grid">
     {Array.from({length:7},(_,index)=><small key={index}>{weekday.format(new Date(Date.UTC(2026,0,4+index)))}</small>)}
     {Array.from({length:firstWeekday},(_,index)=><span aria-hidden="true" key={'blank'+index}/>)}
     {month.rows.map(row=><button key={row.date} className="secondary" aria-pressed={row.date===history} data-record={recorded(row)} aria-label={labelDate(row.date)+' · '+t(recorded(row))} onClick={()=>setHistory(row.date)}>{n(Number(row.date.slice(8)))}{row.logged&&<span aria-hidden="true">{recorded(row)==='Recorded day'?'✓':'•'}</span>}</button>)}
    </div>
    <p className="muted">✓ {t('Recorded day')} · • {t('Partial record')}</p>
    </details>
    <button className="primary" onClick={()=>go('daily',{date:history})}>{t('Open selected day')}</button>
   </section>
  </div>

 </div>;
}

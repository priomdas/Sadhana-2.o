'use client';
import {AcademicSummary} from './academic';
import { DigitalReport } from './digital-report';
import { useEffect, useState } from 'react';
import { createPortal,flushSync } from 'react-dom';
import { Printer } from 'lucide-react';
import { isAttended, dateLabel } from './model.mjs';
import { Stats } from './practice';
import { ActivityChart, summarizePractice } from './reports';
import { Empty, ErrorMessage, Field, Loading, Lotus, Modal, Tabs, useText } from './ui';

const periodOptions=[[7,'Weekly'],[30,'Monthly']];
const chartMetrics={count:'Japa rounds',reading:'Grantha reading',study:'Study',hearing:'Lecture hearing',seva:'Seva'};
const minutes=value=>Math.round(value*10)/10;
const additional=[['Morning Japa','morning'],['Afternoon Japa','afternoon'],['Evening Japa','evening'],
 ['Chanting (min)','chanting'],['Grantha pages','pages'],['Bhagavatam class (min)','classMinutes'],
 ['Kirtan (min)','kirtan'],['Vaishnava association (min)','association'],['Tulasi Arati','tulasi'],['Guru Puja','guru'],['Evening Arati','sandhya']];
const valueFor=(row,key)=>typeof row[key]==='number'?minutes(row[key]):row[key]||'—';
const rowStatus=row=>row.completed?'Goal reached':row.rest?'Rest day':row.recorded?'Recorded':'No record';
const columns=[['Japa / goal',row=>`${row.count||'—'} / ${row.target||'—'}`],['Mangal Arati',row=>row.aratiStatus||'—'],
 ['Grantha (min)',row=>minutes(row.reading)],['Study (min)',row=>minutes(row.study)],['Hearing (min)',row=>minutes(row.hearing)],
 ['Seva (min)',row=>minutes(row.seva)],['Status',rowStatus]];

function PracticeTable({rows,fields,lang,label}) {
 return <div className="table-wrap" tabIndex={0} role="region" aria-label={label}>
  <table className="data-table practice-report-table" aria-label={label}>
   <thead><tr><th scope="col">Date</th>{fields.map(([title])=><th scope="col" key={title}>{title}</th>)}</tr></thead>
   <tbody>{rows.map(row=><tr key={row.date} data-recorded={row.recorded}><th scope="row">{dateLabel(row.date,lang,{month:'short',day:'numeric'})}</th>
    {fields.map(([title,render])=><td key={title}>{render(row)}</td>)}</tr>)}</tbody>
  </table>
 </div>;
}

export default function ProgressReport({load,userId,subject,mode,zone,lang,close}) {
 const t=useText();
 const [days,setDays]=useState(7);
 const [end,setEnd]=useState('');
 const [response,setResponse]=useState(null);
 const [retry,setRetry]=useState(0);
 const [metric,setMetric]=useState('count');
 const [selected,setSelected]=useState('');
 const {id,name}=subject;
 const action=mode==='mentor'?'mentor-practice-report':'admin-practice-report';
 const requestKey=JSON.stringify([userId,action,id,days,zone,end,retry]);
 const data=response?.key===requestKey?response.data:null;
 const error=response?.key===requestKey?response.error:'';
 useEffect(()=>{
  let current=true;
  const args={id,days,zone:zone||Intl.DateTimeFormat().resolvedOptions().timeZone,...(end&&{end})};
  load(userId,action,args).then(result=>{if(current)setResponse({key:requestKey,data:result});},failure=>{
   if(current)setResponse({key:requestKey,error:failure.message});
  });
  return ()=>{current=false;};
 },[load,userId,action,id,days,zone,end,requestKey]);
 async function printReport(){
  const key=requestKey;
  const args={id,days,zone:zone||Intl.DateTimeFormat().resolvedOptions().timeZone,...(end&&{end})};
  try{
   const fresh=await load(userId,action,args);
   if(!fresh?.rows)throw Error('Report access changed.');
   let valid=false;
   flushSync(()=>setResponse(old=>{
    if(old?.key!==key)return old;
    valid=true;
    return {key,data:fresh};
   }));
   if(valid&&document.querySelector('dialog.practice-progress[open]'))window.print();
  }catch{
   setResponse(old=>old?.key===key?{key,error:'Report access changed. Retry before printing.'}:old);
  }
 }
 const dateRange=data?`${dateLabel(data.from,lang)} – ${dateLabel(data.to,lang)}`:'';
 const rows=data?.rows?.map(row=>({...row,completed:Boolean(!row.rest&&row.target&&row.count>=row.target),arati:isAttended(row.aratiStatus)}));
 const totals=rows?summarizePractice(rows):null;
 const activeRow=rows?.find(row=>row.date===selected)||rows?.findLast(row=>row.recorded)||rows?.at(-1);
 const includeStudy=Boolean(rows?.some(r=>r.study!=null));
 const visibleColumns=columns.filter(([label])=>includeStudy||label!=='Study (min)');
 const academic=data?.academic&&rows?<AcademicSummary rows={rows} goal={data.academic.goal} lang={lang}/>:null;
 const stats=totals?[
  ['Japa rounds',totals.rounds,`${totals.morning} in the morning`],
  ['Goal completion',totals.eligible?`${totals.goals} / ${totals.eligible}`:'—','Japa days with a known goal, excluding rest days'],
  ['Mangal Arati',totals.arati,rows.filter(row=>row.aratiStatus).length+' of '+rows.length+' days recorded'],['Grantha reading',`${minutes(totals.reading)} min`],
  ...(includeStudy&&!academic?[[ 'Study',`${minutes(totals.study)} min`]]:[]),['Lecture hearing',`${minutes(totals.hearing)} min`],
  ['Seva',`${minutes(totals.seva)} min`],['Recorded days',totals.recorded],
 ]:null;
 const reportTitle=`${days===30?'Monthly':'Weekly'} practice report`;

 return <Modal className="practice-progress" title="Practice progress" description={name} close={close} focusHeading>
  <div className="form">
   {(mode!=='mentor'||subject.detailedProgress||response?.data?.rows)&&<div className="report-toolbar progress-toolbar row between">
    <Tabs value={days} set={setDays} options={periodOptions} label="Progress period"/>
    <div className="row">
     <Field label="Period ending"><input type="date" value={end||response?.data?.to||''} max={response?.data?.today} onChange={event=>setEnd(event.target.value)}/></Field>
     <button type="button" className="primary" disabled={!rows} onClick={printReport}><Printer size={16}/>Print / PDF</button>
    </div>
   </div>}
   {error?<ErrorMessage action={<button className="secondary" onClick={()=>setRetry(value=>value+1)}>Try again</button>}>{error}</ErrorMessage>:!data?<Loading label="Loading practice progress…"/>:<>
    <p className="muted">{dateRange}</p>
    {!data.digital&&<small className="muted no-print">{t('Screen time requires synced data and separate permission for this exact period. Check Digital Wellbeing → Privacy & sharing.')}</small>}
    {rows?<>
     <Stats items={stats}/>{academic}<DigitalReport data={data.digital} lang={lang}/>
     {totals.recorded===0?<Empty title="No synced practice records in this period" description="Choose an earlier end date or check again after the user’s records sync."/>:<>
      <section className="panel form"><div className="row between"><h3>Daily activity</h3><Field label="Chart metric"><select value={metric} onChange={event=>setMetric(event.target.value)}>
       {Object.entries(chartMetrics).filter(([k])=>k!=='study'||includeStudy).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></Field></div><ActivityChart rows={rows} metric={metric} inspect={setSelected} lang={lang}/></section>
      <section className="panel form"><h3>Day details</h3><Field label="Practice date"><select value={activeRow.date} onChange={event=>setSelected(event.target.value)}>
       {rows.map(row=><option key={row.date} value={row.date}>{dateLabel(row.date,lang)}</option>)}
      </select></Field><dl className="practice-day-details">{additional.map(([label,key])=><div key={key}><dt>{label}</dt><dd>{valueFor(activeRow,key)}</dd></div>)}</dl></section>
      <PracticeTable rows={rows} fields={visibleColumns} lang={lang} label="Daily practice log"/>
     </>}
     {createPortal(<article className="practice-report-print">
      <header><div className="practice-print-brand"><Lotus size={22}/> SADHANA</div><h1>{reportTitle}</h1><p>{name} · {dateRange}</p></header>
      <Stats items={stats}/>{academic}<DigitalReport data={data.digital} lang={lang}/>
      {totals.recorded===0?<p>No synced practice records in this period.</p>:<>
       <section className="practice-print-chart"><h2>{chartMetrics[metric]} by day</h2><ActivityChart rows={rows} metric={metric} inspect={setSelected} lang={lang}/></section>
       <h2>Daily practice log</h2><PracticeTable rows={rows} fields={visibleColumns} lang={lang} label="Daily practice log"/>
       <h2>Additional practice details</h2><PracticeTable rows={rows} fields={additional.map(([label,key])=>[label,row=>valueFor(row,key)])} lang={lang} label="Additional practice details"/>
      </>}
     </article>,document.body)}
    </>:<><Stats items={[[ 'Japa rounds',data.rounds],['Mangal Arati days',data.arati],...(data.study!=null?[['Study minutes',data.study]]:[])]}/>
     <DigitalReport data={data.digital} lang={lang}/><p className="muted">This connection shares weekly totals. The devotee can enable detailed weekly and monthly reports in Mentor Connect.</p></>}
   </>}
  </div>
 </Modal>;
}

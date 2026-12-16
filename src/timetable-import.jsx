'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Field, Modal } from './ui';
import { timetableSuggestions } from './timetable-model.mjs';
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const blank={title:'',weekday:'1',time:'09:00',duration:50,subject:'',room:''};
const accepted=['application/pdf','image/png','image/jpeg','image/webp'];
async function makeWorker(progress) {
 const {createWorker}=await import('tesseract.js');
 const origin=location.origin;
 return createWorker('eng',1,{
  workerPath:origin+'/vendor/ocr/worker.min.js',
  corePath:origin+'/vendor/ocr',
  langPath:origin+'/vendor/ocr',
  workerBlobURL:false,
  logger:({status,progress:p})=>progress(status+' '+Math.round((p||0)*100)+'%'),
 });
}
async function readFile(file,progress) {
 let ocr;
 const recognize=async input=>{
  ocr ||= await makeWorker(progress);
  const {data}=await ocr.recognize(input);
  return data.text;
 };
 try {
  if(file.type!=='application/pdf')return await recognize(file);
  const {GlobalWorkerOptions,getDocument}=await import('pdfjs-dist/build/pdf.mjs');
  const origin=location.origin+'/vendor/pdf/';
  GlobalWorkerOptions.workerSrc=origin+'pdf.worker.min.mjs';
  GlobalWorkerOptions.rendererSrc=origin+'pdf.renderer.min.mjs';
  const task=getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,wasmUrl:origin+'wasm/',standardFontDataUrl:origin+'standard_fonts/',cMapUrl:origin+'cmaps/',cMapPacked:true});
  try {
   const pdf=await task.promise;
   if(pdf.numPages>5)throw new Error('Choose a timetable PDF with five pages or fewer.');
   const result=[];
   for(let index=1;index<=pdf.numPages;index++) {
    progress('Reading PDF page '+index+' of '+pdf.numPages);
    const page=await pdf.getPage(index);
    const {items}=await page.getTextContent();
    const text=items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join('');
    if(text.trim())result.push(text);
    else {
     const canvas=document.createElement('canvas');
     const base=page.getViewport({scale:1});
     const viewport=page.getViewport({scale:Math.min(2,2100/Math.max(base.width,base.height))});
     canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
     await page.render({canvas,viewport}).promise;
     result.push(await recognize(canvas));
    }
    page.cleanup();
   }
   return result.join('\n');
  } finally {await task.destroy();}
 } finally {await ocr?.terminate();}
}
export default function TimetableImport({subjects,close,save}) {
 const [text,setText]=useState('');
 const [rows,setRows]=useState([]);
 const [error,setError]=useState('');
 const [progress,setProgress]=useState('');
 const [busy,setBusy]=useState(false);
 async function extract(file) {
  if(!file)return;
  setError('');
  if(!accepted.includes(file.type)||file.size>15000000){setError('Choose a PDF or an image under 15 MB.');return;}
  setBusy(true);setProgress('Opening file…');
  try {
   const extracted=await readFile(file,setProgress);
   setText(extracted.slice(0,24000));setRows(timetableSuggestions(extracted));
  } catch(e){setError(e.message||'Could not extract timetable text.');}
  finally{setBusy(false);setProgress('');}
 }
 function change(i,key,value){setRows(prev=>prev.map((row,index)=>index===i?{...row,[key]:value}:row));}
 return <Modal title="Import class timetable" description="Review each suggested class before saving. English PDF and image files are processed on this device." close={()=>{if(!busy)close();}}><form className="form" onSubmit={e=>{e.preventDefault();try{save(rows);}catch(error){setError(error.message);}}}>
 <Field label="Timetable PDF or image"><input type="file" accept={accepted.join(',')} onChange={e=>extract(e.target.files?.[0])} disabled={busy}/></Field>
 <Field label="Extracted timetable text"><textarea placeholder="Monday 09:00–10:00 Mathematics" maxLength={24000} value={text} onChange={e=>setText(e.target.value)} disabled={busy}/></Field>
 <div className="row"><button type="button" className="secondary" disabled={busy||!text.trim()} onClick={()=>{const selected=timetableSuggestions(text);setRows(selected);setError(selected.length?'':'No class rows detected. Add rows below or revise the text.');}}>Find classes in text</button><button type="button" className="secondary" disabled={busy} onClick={()=>setRows([...rows,{...blank}])}><Plus size={15}/>Add class row</button></div>
 {progress&&<p role="status">{progress}</p>}
 {rows.map((row,index)=><div className="panel form" key={index}><div className="row between"><strong>Class {index+1}</strong><button type="button" className="secondary" onClick={()=>setRows(rows.filter((_,i)=>i!==index))}>Remove row</button></div><div className="field-grid">
 <Field label="Class title"><input required maxLength={120} value={row.title} onChange={e=>change(index,'title',e.target.value)}/></Field>
 <Field label="Weekday"><select value={row.weekday} onChange={e=>change(index,'weekday',e.target.value)}>{days.map((day,i)=><option key={day} value={i}>{day}</option>)}</select></Field>
 <Field label="Starts at"><input required type="time" value={row.time} onChange={e=>change(index,'time',e.target.value)}/></Field>
 <Field label="Duration"><input required type="number" min={1} max={480} value={row.duration} onChange={e=>change(index,'duration',Number(e.target.value))}/></Field>
 <Field label="Subject"><select value={row.subject||''} onChange={e=>change(index,'subject',e.target.value)}><option value="">Optional</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></Field>
 <Field label="Classroom"><input maxLength={100} value={row.room||''} onChange={e=>change(index,'room',e.target.value)}/></Field></div></div>)}
 {error&&<p className="form-error" role="alert">{error}</p>}<footer><button className="secondary" type="button" disabled={busy} onClick={close}>Cancel</button><button className="primary" disabled={busy||!rows.length}>Save verified classes</button></footer></form></Modal>;
}


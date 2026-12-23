import {chromium,webkit} from '@playwright/test';
import {mockSignedInWorkspace} from '../tests/workspace-fixture.mjs';
import {shift} from '../src/model.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {createCanvas} from '@napi-rs/canvas';
import {getDocument} from 'pdfjs-dist/legacy/build/pdf.mjs';
import AxeBuilder from '@axe-core/playwright';
const [base,engine]=process.argv.slice(2);
const dir='qa/sadhana-3.6-smart-reporting/'+engine+'/';
await mkdir(dir,{recursive:true});
const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='chrome'&&process.platform==='win32'?{channel:'chrome'}:{});
const checks=[];
const date='2026-12-23';
try{
 for(const [width,language,theme] of [[320,'bn','Mayapur'],[390,'en','Vrindavan'],[360,'hi','Divine Night'],[430,'bn','Divine Night'],[768,'hi','Vrindavan'],[1440,'en','Vrindavan']]){
  const ctx=await browser.newContext({viewport:{width,height:width>700?1024:880},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'});
  const page=await ctx.newPage();
  page.setDefaultTimeout(9000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message.slice(0,80)));
  await page.clock.setFixedTime(new Date(date+'T06:00:00Z'));
  const docs={'prefs:main':{language,theme,largeText:width===320,zone:'Asia/Dhaka',name:'Mira',interfaceMode:width>700?'advanced':'simple',profile:'Student Devotee',academicTracking:true,academicGoal:60,modules:{study:false}}};
  for(let i=0;i<35;i++){
   const d=shift(date,-i);
   if(i===3)continue;
   docs['day:'+d]={target:16,arati:i%4?'Attended':'Missed',reading:i%4*10,hearing:30+i%5,reflection:'PRIVATE'};
   docs['round:'+d]={date:d,time:'06:00',count:i%2?16:8,duration:60000};
   docs['session:'+d]={date:d,kind:'study',minutes:55+i*2};
  }
  await mockSignedInWorkspace(ctx,docs);
  await page.addInitScript(()=>window.print=()=>{window.paper=document.querySelector('.smart-print')?.cloneNode(true)});
  await page.goto(base+'/#'+(width>700?'analytics':'analysis'));
  await page.locator('.smart-open').first().click();
  const dialog=page.locator('.smart-dialog');
  const shot=async name=>{
   await page.locator('.sr-preview').waitFor();
   await page.evaluate(()=>document.fonts.ready);
   await page.waitForTimeout(240);
   const sizes=await dialog.evaluate(el=>[el.clientWidth,el.scrollWidth,document.documentElement.scrollWidth,innerWidth]);
   const violations=(await new AxeBuilder({page}).include('.smart-dialog').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations.map(v=>[v.id,v.nodes[0].target]);
   checks.push({name,width,sizes,errors:[...errors],violations});
   await page.screenshot({path:dir+width+'-'+name+'.jpg',quality:83});
  };
  await shot('summary');
  await dialog.locator('.sr-choices summary').click();
  await dialog.locator('fieldset').last().locator('button').nth(1).click();
  await shot('options');
  await dialog.locator('.sr-choices>.primary').click();
  await dialog.locator('.sr-preview').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await shot('detail');
  if(engine==='chrome'&&[320,360,1440].includes(width)){
   await dialog.locator('.sr-print').click();
   await page.waitForFunction(()=>!!window.paper);
   await page.evaluate(()=>document.body.append(window.paper));
   const pdf=await page.pdf({path:dir+language+'.pdf',format:'A4',printBackground:true,preferCSSPageSize:true});
   const doc=await getDocument({data:new Uint8Array(pdf),useSystemFonts:true}).promise;
   for(let i=1;i<=doc.numPages;i++){
    const p=await doc.getPage(i);
    const viewport=p.getViewport({scale:1.15});
    const canvas=createCanvas(Math.ceil(viewport.width),Math.ceil(viewport.height));
    await p.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
    await writeFile(dir+language+'-'+i+'.jpg',canvas.toBuffer('image/jpeg',87));
   }
   await doc.cleanup();
  }
  await ctx.close();
 }
}finally{await writeFile(dir+'checks.json',JSON.stringify(checks,null,2));await browser.close()}

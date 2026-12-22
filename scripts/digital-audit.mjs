import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {sample,date,shared} from '../tests/digital-fixture.mjs';
import {shift} from '../src/model.mjs';

const dir='qa/sadhana-3.5-digital-wellbeing/';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{});
const checks=[];
const base=process.argv[2]||'http://127.0.0.1:3350';
const early=process.argv[3]||'http://127.0.0.1:3348';
try{
for(const width of [390,320,360,412,430,768,1440]){
 const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();
 page.setDefaultTimeout(6500);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 const state=await sample(page,{width,connected:false,language:width===320?'bn':width===360?'hi':'en',mode:width===390?'simple':'advanced'});
 async function shot(label,selector){
  await page.locator(selector).first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(200);
  const name=width+'-'+label;
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  const scan=label.startsWith('before')?[]:(await new AxeBuilder({page}).include(label.includes('recipient')?'dialog':'main').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations.map(v=>[v.id,v.nodes[0].target]);
  checks.push({name,overflow,errors:[...errors],violations:scan});
  if(!label.includes('recipient'))await page.evaluate(()=>scrollTo(0,0));
  await page.screenshot({style:label.includes('recipient')?'':'.mobile-nav,.topbar{visibility:hidden!important}',fullPage:!label.includes('recipient'),quality:84,path:dir+name+'.jpg'});
 }
 if(width===390||width===1440){
  await page.goto(early+'/#me/manage');await shot('before-manage','.hub-list');
  await page.goto(early+'/#me/features');await shot('before-features','.hub-list');
 }
 await page.goto(base+'/#me/manage');await shot('manage','.hub-list');
 await page.goto(base+'/#me/features');await shot('features','.hub-list');
 await page.goto(base+'/#digital');await shot('unavailable','.dw-invite');
 state.devices=[{device:'phone1',label:'Personal phone',connected:true,synced:shared.synced}];state.syncing=true;
 await page.reload();await shot('dashboard','.dw-apps');
 await page.goto(base+'/#digital-privacy');await shot('privacy','.dw-share');
 if(width===390||width===1440){
  for(const [label,person] of [['mentor','Govinda'],['admin','Madhav']]){
   await page.getByLabel(new RegExp(person)).check();
   await page.getByLabel('Total screen time').check();
   await page.getByLabel('Selected app names and durations').check();
   await page.getByLabel(/Reading room/).check();
   await page.getByRole('button',{name:'Preview shared report'}).click();
   await shot(label+'-preview','.dw-report');
  }
  await page.goto(base+'/#analysis');await shot('personal-report','.dw-report');
  for(const role of ['mentor','admin']){
   await page.route('**/api/connected',route=>{
    const {action}=route.request().postDataJSON();
    const rows=Array.from({length:7},(_,i)=>({date:shift(date,i-6),count:3,recorded:true,aratiStatus:'Attended',target:16,morning:3,study:10,reading:20,hearing:5,seva:5,chanting:10}));
    const view={roles:[role],groups:[],mentors:[],links:[{id:'example',name:'Mira',mine:false,status:'approved',autoProgress:true,detailedProgress:true}]};
    const result=action.endsWith('practice-report')?{rows,from:shared.from,to:date,today:date,digital:shared}:action==='admin-view'?{users:1,groups:0,audit:[],reports:[]}:action==='member-directory'?[{id:'example',email:'mira@example.test'}]:view;
    return route.fulfill({json:result});
   });
   await page.goto(base+'/#'+role);await page.reload();
   await page.getByRole('button',{name:role==='admin'?'View progress':'View practice report'}).click();
   await page.locator('dialog .dw-report').scrollIntoViewIfNeeded();
   await shot('recipient-'+role,'dialog .dw-report');
   await page.emulateMedia({media:'print'});
   await page.locator('.practice-report-print .dw-report').waitFor();
   if((await page.locator('.practice-report-print').innerText()).includes('Private app'))throw Error('Unapproved app');
   await page.screenshot({path:dir+width+'-'+role+'-print.jpg',fullPage:true,quality:85});
   await page.emulateMedia({media:'screen'});
  }
 }
 await context.close();
}
}finally{await writeFile(dir+'checks.json',JSON.stringify(checks,null,2));await browser.close()}

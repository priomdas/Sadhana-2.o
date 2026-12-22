import {chromium} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {mockSignedInWorkspace} from '../tests/workspace-fixture.mjs';
import {date} from '../tests/digital-fixture.mjs';
const base=process.argv[2]||'http://127.0.0.1:3355';
const dir='qa/sadhana-3.5-digital-wellbeing/academic/';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch(process.platform==='win32'?{channel:'chrome'}:{});
const checks=[];
try{
for(const width of [320,390,360,1440]){
 const context=await browser.newContext({viewport:{width,height:840},serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();
 const lang=width===1440?'en':width===360?'hi':'bn';
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.setDefaultTimeout(6500);
 await page.clock.setFixedTime(new Date(date+'T08:00:00Z'));
 const title=lang==='bn'?'সংস্কৃত অনুশীলন':lang==='hi'?'संस्कृत अभ्यास':'Sanskrit practice';
 await mockSignedInWorkspace(context,{'prefs:main':{profile:'Student Devotee',interfaceMode:width===320?'simple':'advanced',modules:{study:width===1440},academicTracking:true,academicGoal:120,language:lang,largeText:width===320,theme:width===360?'Divine Night':width===390?'Mayapur':'Vrindavan',zone:'Asia/Dhaka',custom:[['custom-one',title,'minutes']]},
  'session:a':{date,kind:'study',minutes:65,trackingOnly:true},'session:b':{date:'2026-12-19',kind:'study',minutes:130,trackingOnly:true},['day:'+date]:{'custom-one':12}});
 await page.route('**/api/digital',r=>{
  const {action}=r.request().postDataJSON();
  const synced='2026-12-22T06:00:00Z';
  return r.fulfill({json:action==='days'?[{date,apps:[],synced,zone:'Asia/Dhaka',metrics:{screen:35,complete:false}}]:{enabled:true,options:{},devices:[{device:'sample',label:'Phone',connected:true,synced}]}});
 });
 async function capture(label,sel){
  const el=page.locator(sel).first();
  await el.waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(180);
  const name=width+'-'+label;
  const audit=await new AxeBuilder({page}).include(sel).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  checks.push({name,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),errors:[...errors],violations:audit.violations.map(v=>[v.id,v.nodes[0].target])});
  if(sel==='dialog')await page.screenshot({path:dir+name+'.jpg',quality:86});
  else await el.screenshot({path:dir+name+'.jpg',quality:85,style:'.mobile-nav,.topbar,.skip:not(:focus){visibility:hidden!important}'});
 }
 for(const [route,label,sel] of [['home','card','.academic-card'],['me/manage','settings','.hub-list'],['academic','history','.academic-summary'],['analysis','report','.academic-summary'],['digital','balance','.dw-balance'],['me/activities','activities','.activity-actions']]){
  await page.goto(base+'/#'+route);
  await capture(label,sel);
  if(route==='academic')await capture('history-full','main .v3-essential');
 }
 await page.locator('.activity-actions button').last().click();
 await capture('confirmation','dialog');
 await context.close();
}
}finally{await writeFile(dir+'checks.json',JSON.stringify(checks,null,2));await browser.close()}

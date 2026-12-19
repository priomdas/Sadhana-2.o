import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockSignedInWorkspace } from '../tests/workspace-fixture.mjs';

const output='qa/sadhana-3.1-polish';
const baseURL=process.argv[2]||'http://127.0.0.1:3277';
const date='2026-12-19';
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch(process.platform==='win32'&&existsSync(chrome)?{channel:'chrome'}:{});
const checks=[];
const stage=process.argv[3]||'after';
const seeded={
 'day:2026-12-19':{target:16,arati:'Attended',tulasi:'Complete',guru:'Missed',hearing:30},
 'day:2026-12-18':{target:16,sleep:'22:30',arati:'Attended at home'},
 'day:2026-12-17':{target:16,arati:'Not applicable'},
 'wellbeing:2026-12-19':{wake:'05:30'},
 'round:morning':{date,count:8,time:'05:45',period:'Morning'},
 'round:afternoon':{date,count:4,time:'14:10',period:'Afternoon'},
 'session:gita':{date,kind:'reading',ref:'gita',title:'Bhagavad-gita',minutes:20},
 'seva:meal':{date,title:'Kitchen service',minutes:30,scheduled:false,status:'Completed'},
};
async function setup({width,height,theme='Vrindavan',language='en',profile='Household Devotee',mode='simple',study=false,largeText=false,data=seeded}){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<950,timezoneId:'Asia/Dhaka',reducedMotion:'reduce'});
 await mockSignedInWorkspace(context,{
  ...data,
  'prefs:main':{largeText,interfaceMode:mode,modules:{study,planner:mode==='advanced',journal:mode==='advanced',wellbeing:mode==='advanced'},profile,theme,language,name:'Mira',zone:'Asia/Dhaka',onboarded:true},
 },true);
 const page=await context.newPage();
 await page.clock.setFixedTime(new Date(date+'T10:00:00Z'));
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 return {page,context,errors,width};
}
async function open(session,route) {
 await session.page.goto(baseURL+'/#'+route);
 await session.page.locator('main[aria-busy=false] h1').waitFor();
 await session.page.evaluate(()=>document.fonts.ready);
}
async function capture(session,label,dialog=false,fullPage=true){
 const {page,width,errors}=session;
 const scope=dialog?'dialog[open]':'.app-shell';
 const scan=await new AxeBuilder({page}).include(scope).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
 const widthActual=await page.evaluate(()=>document.documentElement.scrollWidth);
 checks.push({label,width,overflow:widthActual>width+1,errors:[...errors],violations:scan.violations.map(({id,nodes})=>({id,targets:nodes.map(node=>node.target)}))});
 await page.screenshot({path:output+'/'+stage+'/'+label+'.jpg',type:'jpeg',quality:86,fullPage:fullPage&&!dialog,animations:'disabled'});
}
try {
 await mkdir(output+'/'+stage,{recursive:true});
 for(const width of [390,320,360,375,412,430,768,1024,1440]){
  const session=await setup({width,height:width<500?844:1000,theme:width===768?'Mayapur':'Vrindavan',data:width===320?{}:seeded});
  const {page}=session;
  await open(session,'home');
  await capture(session,'home-'+width,false,false);
  if(width===390){
   if(stage==='after'){
    await page.getByRole('button',{name:'Add a round',exact:true}).click();
    await capture(session,'quick-round',false,false);
    await page.getByRole('button',{name:'Undo',exact:true}).click();
   }
   for(const [selector,label] of [['.v3-japa','japa'],['.v3-morning','arati'],['.v3-week','weekly']]){
    await page.locator(selector).evaluate(el=>el.scrollIntoView({block:'center'}));
    await capture(session,label,false,false);
   }
   for(const [name,label] of [[/Add chanting time|Add rounds & time/,'japa-entry'],[/Previous bedtime/,'bedtime'],[/Wake-up time/,'wake'],[/Log Lecture hearing/,'hearing'],[/Log Grantha Adhyayan/,'reading']]){
    await page.getByRole('button',{name}).click();
    await capture(session,label,true);
    await page.keyboard.press('Escape');
   }
   await open(session,'me');
   await capture(session,'account',false,false);
  }
  if([390,1440,320].includes(width)){
   await open(session,'analysis');
   await capture(session,'analysis-'+width,false,false);
   if(width===390){
    await page.locator('.v3-history').evaluate(el=>el.scrollIntoView({block:'center'}));
    await capture(session,'history',false,false);
   }
  }
  await session.context.close();
 }
 for(const options of [
  {profile:'Student Devotee',language:'bn',label:'bn-light'},
  {profile:'Student Devotee',study:true,label:'student-simple'},
  {profile:'Student Devotee',mode:'advanced',study:true,label:'advanced-study'},
  {profile:'Student Devotee',mode:'advanced',label:'advanced'},
  {theme:'Divine Night',language:'bn',label:'bn-dark'},
  {language:'hi',largeText:true,width:320,study:true,label:'large-hi'},
  {language:'bn',largeText:true,width:360,label:'large-bn'},
  {width:844,height:390,label:'landscape'},
 ]){
  const session=await setup({width:390,height:844,...options});
  await open(session,'home');
  await capture(session,options.label,false,false);
  if(options.largeText){
   await open(session,'analysis');
   await capture(session,options.label+'-analysis',false,false);
  }
  await session.context.close();
 }
} finally {
 await browser.close();
 await writeFile(output+'/'+stage+'.json',JSON.stringify(checks,null,2)+'\n');
}


const issues=checks.filter(check=>check.overflow||check.errors.length||check.violations.length);
console.log(JSON.stringify({captured:checks.length,issues},null,2));
if(issues.length)process.exitCode=1;

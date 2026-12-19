import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockSignedInWorkspace } from '../tests/workspace-fixture.mjs';

const output='qa/sadhana-3.4';
const baseURL=process.argv[2]||'http://127.0.0.1:3277';
const date='2026-12-19';
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch(process.platform==='win32'&&existsSync(chrome)?{channel:'chrome'}:{});
const checks=[];
const stage=process.argv[3]||'after';

await mkdir(output+'/'+stage,{recursive:true});

const sharp=(await import('sharp')).default;
const dir=output+'/'+stage+'/';
try{
for(const width of [390,320,360,375,412,430,768,1024,1440]){
 const language=width===320||width===412?'bn':width===360?'hi':'en';
 const theme=[360,430].includes(width)?'Divine Night':[320,375].includes(width)?'Mayapur':'Vrindavan';
 const pairs={};
 for(const mode of ['simple','advanced']){
 const context=await browser.newContext({viewport:{width,height:860},reducedMotion:'reduce',serviceWorkers:'block'});
 await mockSignedInWorkspace(context,{'prefs:main':{name:'Mira Das',profile:'Student Devotee',interfaceMode:mode,language,theme,appearance:width===1024?'dark':'light',largeText:width===320,modules:{study:width!==375,planner:true,journal:true,community:true,achievements:true,wellbeing:true},onboarded:true},...(width===430?{}:{['round:one']:{count:7,date,time:'05:40'},['day:'+date]:{arati:'Attended',hearing:15},'day:2026-12-18':{sleep:'22:30'},['wellbeing:'+date]:{wake:'05:30'}})});
 const page=await context.newPage();
 await page.clock.setFixedTime(new Date(date+'T09:00:00Z'));
 const errors=[];
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 for(const route of process.argv[4]==='crops'?['home']:['home',...([390,320,1440].includes(width)?['me','japa','analysis',...(mode==='advanced'?['analytics']:[]),'study']:[]),...(width===390&&mode==='advanced'?['library','focus','journal','planner','community','wellbeing','journey','achievements','daily']:[])]){
 await page.goto(baseURL+'/#'+route);
 await page.locator('main[aria-busy=false] h1').first().waitFor({timeout:7000});
 await page.waitForTimeout(170);
 await page.evaluate(()=>document.fonts.ready);
 const label=width+'-'+mode+'-'+route;
 const scan=process.argv[4]!=='crops'&&stage==='after'?await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze():{violations:[]};
 await page.evaluate(()=>scrollTo(0,0));
 checks.push({label,...await page.evaluate(()=>{const rect=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height].map(Math.round)};
 return {height:document.documentElement.scrollHeight,actions:document.querySelectorAll('.tool-links button').length,rings:Array.from(document.querySelectorAll('.mini-ring'),e=>Array.from(e.children,rect)),nav:Array.from(document.querySelectorAll('.mobile-nav a'),e=>[e.innerText,rect(e)])}}),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),errors:[...errors],violations:scan.violations.map(v=>[v.id,v.nodes[0].target])});
 const shot=await page.screenshot({path:dir+label+'.jpg',quality:85,animations:'disabled'});
 const key=route;
 if(mode==='simple')pairs[key]=shot;
 else if(pairs[key])await sharp({create:{width:width*2+10,height:860,channels:3,background:'#ddd'}}).composite([{input:pairs[key],left:0,top:0},{input:shot,left:width+10,top:0}]).jpeg().toFile(dir+width+'-pair-'+key+'.jpg');
 if(route==='analysis'||route==='analytics')await page.screenshot({style:'.mobile-nav,.topbar{visibility:hidden!important}',path:dir+label+'-full.jpg',fullPage:true,quality:82});
 if(route==='home'){
 if(mode==='advanced'&&width!==375){
  await page.locator('.student-overview').screenshot({style:'.mobile-nav,.topbar{visibility:hidden!important}',path:dir+label+'-student.jpg'});
  await page.evaluate(()=>scrollTo(0,innerHeight*.7));
  await page.waitForTimeout(200);
  await page.screenshot({path:dir+label+'-scroll.jpg',quality:82});
 }
 for(const name of ['rest','japa','progress']){
 const el=page.locator(name==='japa'&&mode==='advanced'&&stage==='after'?'.home-rounds':'.v3-'+name).first();
 if(await el.count()){
  const crop=await el.screenshot({style:'.mobile-nav,.topbar{visibility:hidden!important}',path:dir+label+'-'+name+'.jpg'});
  if(mode==='simple')pairs[name+'-crop']=crop;
  else if(pairs[name+'-crop']){
   const left=pairs[name+'-crop'];
   const a=await sharp(left).metadata(),b=await sharp(crop).metadata();
   await sharp({create:{width:a.width+b.width+10,height:Math.max(a.height,b.height),channels:3,background:'#eee'}}).composite([{input:left,left:0,top:0},{input:crop,left:a.width+10,top:0}]).jpeg().toFile(dir+width+'-pair-'+name+'-crop.jpg');
  }
 }
 }
 await page.evaluate(()=>scrollTo(0,0));await page.screenshot({style:'.mobile-nav,.topbar{visibility:hidden!important}',path:dir+label+'-full.jpg',fullPage:true,quality:82});
 }
 }
 await context.close();
 }
}
}finally{if(process.argv[4]!=='crops')await writeFile(dir+'checks.json',JSON.stringify(checks,null,2));await browser.close()}

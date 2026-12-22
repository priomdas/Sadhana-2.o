import {chromium,webkit} from '@playwright/test';
import {mockSignedInWorkspace} from '../tests/workspace-fixture.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const [base,stage,engine]=process.argv.slice(2);
const dir='qa/sadhana-3.5/calendar-and-study-refinement/'+stage+'-'+engine+'/';
await mkdir(dir,{recursive:true});
const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='chrome'&&process.platform==='win32'?{channel:'chrome'}:{});
const results=[];
try{
for(const width of [320,390,360,375,412,430,768,1440]){
 const height=width>700?960:812;
 const context=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'});
 const page=await context.newPage();page.setDefaultTimeout(9000);
 const language=[320,412].includes(width)?'bn':width===360?'hi':'en';
 await page.clock.setFixedTime(new Date('2027-02-19T06:00:00Z'));
 await mockSignedInWorkspace(context,{'prefs:main':{profile:'Student Devotee',interfaceMode:width===390?'simple':'advanced',academicTracking:true,academicGoal:120,modules:{study:false},zone:'Asia/Dhaka',language,theme:width===360?'Divine Night':width===320?'Mayapur':'Vrindavan',largeText:width===320},
 'session:a':{kind:'study',minutes:75,date:'2027-02-19'},'session:b':{kind:'study',minutes:55,date:'2027-02-16'}});
 async function check(label){
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(300);
  const info=await page.evaluate(()=>{
   const overflow=document.documentElement.scrollWidth>innerWidth;
   const inputs=[...document.querySelectorAll('input[type=date]')].map(el=>{
    const box=el.getBoundingClientRect(),parent=el.parentElement.getBoundingClientRect();
    return {width:box.width,excess:Math.max(0,box.right-parent.right,parent.left-box.left,box.right-innerWidth)};
   });
   const sheet=document.querySelector('dialog[open]');
   return {overflow,inputs,sheet:sheet?.offsetHeight,content:sheet?.firstElementChild.offsetHeight,clipped:sheet?.scrollWidth>sheet?.clientWidth};
  });
  results.push({width,label,...info});
  if([320,360,390,1440].includes(width))await page.screenshot({path:dir+width+'-'+label+'.jpg',quality:82});
 }
 await page.goto(base+'/#academic');await page.locator('.academic-summary').waitFor();await check('study');
 await page.locator('.academic-card button.secondary').first().click();
 await page.locator('dialog input[type=date]').waitFor();await check('sheet');
 await page.setViewportSize({width,height:385});await page.locator('dialog input[name=minutes]').focus();await page.locator('dialog button.primary').scrollIntoViewIfNeeded();await check('short');
 await page.keyboard.press('Escape');await page.setViewportSize({width,height});
 await page.goto(base+'/#calendar');await page.locator('.day-cell').first().waitFor();await check('calendar');
 await context.close();
}
 if(stage==='after'&&results.some(r=>r.overflow||r.clipped||r.inputs.some(i=>i.excess>1)))throw Error('Layout overflow: see checks.json');
}finally{await writeFile(dir+'checks.json',JSON.stringify(results,null,2));await browser.close()}

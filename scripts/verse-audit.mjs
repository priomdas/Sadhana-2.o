import {chromium,webkit} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {mockSignedInWorkspace} from '../tests/workspace-fixture.mjs';
import {dailyVerse} from '../src/model.mjs';
const [base,engine]=process.argv.slice(2);
const dir='qa/sadhana-3.5/verse-of-the-day/'+engine+'/';
await mkdir(dir,{recursive:true});
const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='chrome'&&process.platform==='win32'?{channel:'chrome'}:{});
const results=[];
try{
 for(const width of [320,390,1440])for(const language of ['bn','hi','en']){
  const context=await browser.newContext({viewport:{width,height:width===320?740:900},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'});
  const page=await context.newPage();page.setDefaultTimeout(10000);
  const theme=['Vrindavan','Mayapur','Divine Night'][(['bn','hi','en'].indexOf(language)+[320,390,1440].indexOf(width))%3];
  const student=width!==390;
  const date=width===1440?'2026-12-24':'2026-12-23';
  await page.clock.setFixedTime(new Date(date+'T06:00:00Z'));
  await mockSignedInWorkspace(context,{'prefs:main':{profile:student?'Student Devotee':'Working Professional',interfaceMode:width===1440?'advanced':'simple',zone:'Asia/Dhaka',academicTracking:student,modules:{study:width===1440},language,theme,largeText:width===320}});
  await page.goto(base+(width===1440?'/#home':'/#daily'));
  const card=page.locator('.daily-verse');
  await card.waitFor();
  await page.evaluate(()=>document.fonts.ready);
  await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  await page.waitForTimeout(450);
  const verse=dailyVerse(date);
  assert.equal(await card.locator('blockquote').textContent(),verse.sanskrit[language]);
  assert.equal(await card.locator('a').getAttribute('href'),verse.url+'#'+verse.translationId);
  if(language==='bn')assert.equal(await card.locator('p').textContent(),'অনুবাদ · '+verse.translation.bn);
  else assert.equal(await card.locator('p').count(),0);
  const checks=await card.evaluate(el=>{
   const rect=el.getBoundingClientRect(),nav=document.querySelector('.mobile-nav')?.getBoundingClientRect();
   return {widths:[document.documentElement.scrollWidth,innerWidth,el.scrollWidth,el.clientWidth],fits:document.documentElement.scrollWidth<=innerWidth&&el.scrollWidth<=el.clientWidth&&rect.left>=0&&rect.right<=innerWidth,
    clear:rect.bottom<=(nav?.height?nav.top:innerHeight)+1};
  });
  const axe=await new AxeBuilder({page}).include('.daily-verse').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  const name=width+'-'+language;
  results.push({name,theme,ref:verse.ref,...checks,violations:axe.violations.map(v=>[v.id,v.nodes[0].target])});
  await page.screenshot({path:dir+name+'.jpg',quality:87});
  await context.close();
 }
 assert.ok(results.every(row=>row.fits&&row.clear&&!row.violations.length));
}finally{await writeFile(dir+'checks.json',JSON.stringify(results,null,2));await browser.close()}

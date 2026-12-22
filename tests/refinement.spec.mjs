import {test,expect} from '@playwright/test';
import {buildLabel,release} from '../src/release.mjs';
import {mockSignedInWorkspace} from './workspace-fixture.mjs';
import {mkdir} from 'node:fs/promises';
const dir='qa/sadhana-3.5/calendar-and-study-refinement/running/';
async function shot(page,label){
 await mkdir(dir,{recursive:true});
 await page.screenshot({path:dir+label+'.jpg',quality:85});
}
test.use({viewport:{width:390,height:844}});
test('special festival is one entry, across three dates and does not recur',async({page,context})=>{
 await page.clock.setFixedTime(new Date('2027-02-18T06:00:00Z'));
 await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',zone:'Asia/Dhaka'}});
 await page.goto('/#calendar');
 const title='Narottama Kirtan Mohotsava 2027';
 await expect(page.locator('.upcoming-list').getByText(title)).toHaveCount(1);
 await page.getByRole('button',{name:'Upcoming festivals',exact:true}).click();
 await page.locator('.upcoming-list').getByText(title).click();
 for(const d of [19,20,21]){
  await page.locator('[data-date="2027-02-'+d+'"]').click();
  await expect(page.locator('.calendar-agenda')).toContainText('Day '+(d-18)+' of 3');
  await expect(page.locator('.calendar-agenda')).toContainText(title);
 }
 await page.locator('.calendar-agenda').scrollIntoViewIfNeeded();
 await shot(page,'day-three');
 await page.getByRole('button',{name:'Next month'}).click();
 await expect(page.locator('.day-cell').filter({hasText:title})).toHaveCount(0);
});
test('duration replaces presets, validates and saves one historical session',async({page,context})=>{
 const cloud=await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',profile:'Student Devotee',academicTracking:true}});
 await page.goto('/#academic');
 await page.getByLabel('Period ending').fill('2026-01-01');
 await page.getByRole('button',{name:'Add study time'}).click();
 const sheet=page.getByRole('dialog'),save=sheet.getByRole('button',{name:'Save study time'});
 await expect(sheet.locator('[name=date]')).toHaveValue('2026-01-01');
 await expect(save).toBeDisabled();
 await sheet.getByRole('button',{name:'15 min',exact:true}).click();
 await sheet.getByRole('button',{name:'1 hr',exact:true}).click();
 await sheet.locator('[name=minutes]').fill('60');
 await expect(save).toBeDisabled();
 await sheet.locator('[name=minutes]').fill('30');
 await expect(sheet).toContainText('1 hr 30 min');
 await shot(page,'duration');
 await save.click();
 await expect.poll(()=>[...cloud.values()].filter(d=>d.key.startsWith('session:')).map(d=>d.value.minutes)).toEqual([90]);
});
test('login and signup show the client release',async({page})=>{
 await page.route('**/api/auth',r=>r.fulfill({json:{configured:true,user:null}}));
 for(const mode of ['login','signup']){
  await page.goto('/#'+mode);
  await expect(page.locator('.build-label')).toHaveText(buildLabel);
  await expect(page.locator('[name="sadhana-version"]')).toHaveAttribute('content',release.version);
  await page.locator('.build-label').scrollIntoViewIfNeeded();
  await shot(page,mode);
 }
});
test('account, help and release notes use the running version',async({page,context})=>{
 await mockSignedInWorkspace(context);
 await page.goto('/#me');
 await expect(page.locator('.hub-footer')).toContainText(buildLabel);
 await page.locator('.hub-footer').scrollIntoViewIfNeeded();
 await shot(page,'account');
 await page.goto('/#me/help');
 await page.locator('.about-app summary').click();
 await expect(page.locator('.about-app')).toContainText(buildLabel);
 await shot(page,'help');
 await page.locator('.about-app button').click();
 await expect(page.getByRole('dialog')).toContainText(release.version);
 await shot(page,'release');
});

test('shared mobile date fields stay inside form tracks',async({page,context})=>{
 await page.setViewportSize({width:320,height:720});
 await mockSignedInWorkspace(context,{'prefs:main':{profile:'Student Devotee',modules:{study:true,planner:true},interfaceMode:'advanced'}});
 async function verify(selector){
  const inputs=page.locator(selector+' input[type=date]');
  await inputs.first().waitFor({timeout:5000});
  for(const input of await inputs.all()){
   const margin=await input.evaluate(el=>{
    const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();
    return Math.min(r.left-p.left,p.right-r.right,innerWidth-r.right,r.left);
   });
   expect(margin).toBeGreaterThanOrEqual(-1);
  }
 }
 const click=name=>page.getByRole('button',{name,exact:true}).first().click({timeout:5500});
 for(const [route,action] of [['calendar','Add event'],['planner','Add time block'],['study','Assignments'],['study','Examinations'],['analysis','Custom period']]){
  await page.goto('/#'+route);
  if(action==='Examinations')await click('Back to Study Hub');
  await click(action);
  if(route==='study')await click('Add record');
  await verify(route==='analysis'?'.v3-analysis-toolbar':'dialog');
  await page.keyboard.press('Escape');
 }
});

import {test,expect} from '@playwright/test';
import {mockSignedInWorkspace} from './workspace-fixture.mjs';

const date='2026-12-22';
async function setup(page,config={},records={}){
 await page.setViewportSize({width:390,height:844});
 await page.clock.setFixedTime(new Date(date+'T08:00:00Z'));
 const docs=await mockSignedInWorkspace(page.context(),{'prefs:main':{
  profile:'Student Devotee',zone:'Asia/Dhaka',interfaceMode:'simple',modules:{study:false},...config
 },...records});
 await page.route('**/api/digital',r=>r.fulfill({json:{enabled:false}}));
 return docs;
}

for(const [track,study,mode] of [[false,false,'simple'],[true,false,'simple'],[false,true,'advanced'],[true,true,'advanced']]){
 test('tracking '+track+' management '+study+' in '+mode,async({page})=>{
  await setup(page,{academicTracking:track,modules:{study},interfaceMode:mode});
  await page.goto('/#me/manage');
  const a=page.getByRole('switch',{name:/Academic Study Tracking/}),m=page.getByRole('switch',{name:/Study Management/});
  await expect(a).toBeVisible();
  expect(await a.isChecked()).toBe(track);
  expect(await m.isChecked()).toBe(study);
  await page.goto('/#home');
  await expect(page.locator('.v3-progress')).toBeVisible();
  await expect(page.locator('.academic-card')).toHaveCount(track?1:0);
  await expect(page.locator('.mobile-nav a[href="#study"]')).toHaveCount(study?1:0);
  await page.goto('/#analysis');
  await expect(page.locator('.period-totals')).toBeVisible();
  await expect(page.locator('.academic-summary')).toHaveCount(track?1:0);
  if(study){
   await page.goto('/#study');
   await expect(page.locator('.study-hub')).toBeVisible();
   await expect(page.locator('.academic-card')).toHaveCount(track?1:0);
  }
 });
}

test('working profile hides student tracking and retains independently selected management',async({page})=>{
 await setup(page,{profile:'Working Professional',academicTracking:true,modules:{study:true}});
 await page.goto('/#me/manage');
 await expect(page.getByRole('switch',{name:/Study Management/})).toBeChecked();
 await expect(page.getByText('Academic Study Tracking')).toHaveCount(0);
});

test('student opts in without management and corrects one entry across reloads',async({page})=>{
 const cloud=await setup(page);
 await page.goto('/#me/manage');
 const toggle=page.getByRole('switch',{name:/Academic Study Tracking/});
 await expect(toggle).not.toBeChecked();
 await toggle.click();
 await expect.poll(()=>cloud.get('prefs:main').value.academicTracking).toBe(true);
 await page.goto('/#me/features');
 await page.getByRole('button',{name:/Academic Study Tracking/}).click();
 await page.getByRole('button',{name:'Add study time'}).click();
 const dialog=page.getByRole('dialog');
 await dialog.locator('input[type=date]').fill('2026-12-21');
 await dialog.locator('input[name=minutes]').fill('50');
 await dialog.getByRole('button',{name:'Save'}).click();
 await page.getByRole('button',{name:'Edit',exact:true}).click();
 await dialog.locator('input[name=minutes]').fill('45');
 await dialog.getByRole('button',{name:'Save'}).click();
 await expect.poll(()=>[...cloud.values()].filter(d=>d.key.startsWith('session:')).map(d=>d.value.minutes)).toEqual([45]);
 await page.reload();
 await expect(page.locator('.academic-summary')).toContainText('45 min');
 await page.getByRole('button',{name:'Last 30 days'}).click();
 await expect(page.locator('.academic-summary')).toContainText('1 / 30');
});

test('one running study timer pauses, resumes and saves once alongside Study Hub records',async({page})=>{
 const cloud=await setup(page,{interfaceMode:'advanced',academicTracking:true,modules:{study:true},academicGoal:60},{'session:existing':{date,minutes:25,kind:'study'}});
 await page.goto('/#home');
 const card=page.locator('.academic-card');
 await card.getByRole('button',{name:'Start study timer'}).click();
 const tick=async time=>page.clock.setFixedTime(new Date(date+'T'+time+':00Z'));
 await tick('08:10');
 await card.getByRole('button',{name:'Pause'}).click();
 await expect(card.getByRole('timer')).toHaveText('00:10:00');
 await tick('08:30');
 await card.getByRole('button',{name:'Resume'}).click();
 await tick('08:35');
 await card.getByRole('button',{name:'Stop and save'}).click();
 await expect(card).toContainText('40 min');
 await expect.poll(()=>[...cloud.keys()].filter(k=>k.startsWith('session:')).length).toBe(2);
 await page.goto('/#study');
 await expect(card).toContainText('40 min');
 await page.goto('/#daily');
 await expect(card).toContainText('40 min');
});

test('organize edits, reorders, hides and archives personal activities without losing history',async({page})=>{
 const cloud=await setup(page,{custom:[['custom-first','Temple cleaning','minutes']]},{['day:'+date]:{'custom-first':30}});
 await page.goto('/#me/activities');
 await page.getByRole('button',{name:'Add a custom activity'}).click();
 const modal=page.getByRole('dialog');
 await modal.locator('input[name=name]').fill('Sanskrit');
 await modal.getByRole('button',{name:'Save'}).click();
 await page.getByRole('button',{name:'Move Sanskrit up'}).click();
 await page.getByRole('switch',{name:/Sanskrit/}).click();
 await expect(page.getByRole('switch',{name:/Sanskrit/})).not.toBeChecked();
 await page.getByRole('button',{name:'Edit · Temple cleaning'}).click();
 await modal.locator('input[name=name]').fill('Temple seva');
 await modal.getByRole('button',{name:'Save'}).click();
 const remove=page.getByRole('button',{name:'Delete activity · Temple seva'});
 await remove.click();
 await modal.getByRole('button',{name:'Cancel'}).click();
 await remove.click();
 await modal.getByRole('button',{name:'Delete activity'}).click();
 await expect.poll(()=>cloud.has('archive-activity:custom-first')).toBe(true);
 expect(cloud.get('day:'+date).value['custom-first']).toBe(30);
 await page.reload();
 await page.getByText('Previous records',{exact:true}).click();
 await expect(page.locator('.archived-activities')).toContainText('30 min');
 await expect(remove).toHaveCount(0);
 await page.goto('/#home');
 await expect(page.locator('.v3-progress')).toBeVisible();
 await expect(page.getByText('Temple seva')).toHaveCount(0);
});

test('synced archive wins over an old offline preference document',async({page})=>{
 const key='custom-first';
 await setup(page,{custom:[[key,'Temple cleaning','minutes']],simpleActivities:[key],customGoals:{[key]:45}},
  {['archive-activity:'+key]:{name:'Temple cleaning',type:'minutes',date},['day:'+date]:{[key]:30}});
 await page.goto('/#me/activities');
 await page.getByText('Previous records',{exact:true}).click();
 await expect(page.locator('.archived-activities')).toContainText('30 min');
 await expect(page.getByRole('switch',{name:/Temple cleaning/})).toHaveCount(0);
 await page.goto('/#daily');
 await expect(page.locator('main')).not.toContainText('Temple cleaning');
});

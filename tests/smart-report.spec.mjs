import {test,expect} from '@playwright/test';
import {mockSignedInWorkspace} from './workspace-fixture.mjs';
import {shift,totalDates} from '../src/model.mjs';
const today='2026-12-23';
async function setup(page,mode='simple'){
 await page.clock.setFixedTime(new Date(today+'T08:00:00Z'));
 await page.setViewportSize({width:390,height:844});
 return mockSignedInWorkspace(page.context(),{
 'prefs:main':{interfaceMode:mode,name:'Mira',zone:'Asia/Dhaka',profile:'Student Devotee',academicTracking:true,academicGoal:30},
 ['day:'+today]:{reading:0,arati:'Missed',reflection:'PRIVATE TEXT'},
 ['day:'+shift(today,-1)]:{reading:30,arati:'Attended',hearing:15},
 'round:a':{date:today,count:8,duration:60000,time:'06:00'},
 'session:a':{date:today,kind:'study',minutes:20,notes:'PRIVATE NOTE'},
 });
}
async function builder(page,route='analysis'){
 await page.goto('/#'+route);
 await page.getByRole('button',{name:'Report builder',exact:true}).first().click();
 const dialog=page.locator('.smart-dialog');
 await expect(dialog.locator('.sr-preview')).toBeVisible();
 return dialog;
}
test('personal report covers all periods, metric selection, saved templates and comparisons',async({page})=>{
 const cloud=await setup(page);
 const dlg=await builder(page);
 for(const period of ['Daily','Monthly','Yearly','Custom period','Weekly']){
  await dlg.locator('.sr-period select').selectOption(period);
  await expect(dlg.locator('.sr-preview')).toBeVisible();
 }
 await dlg.getByRole('button',{name:'Previous period'}).click();
 await dlg.getByRole('button',{name:'Next period'}).click();
 await dlg.locator('.sr-choices summary').click();
 await dlg.getByRole('button',{name:'Clear selection'}).click();
 for(const label of ['Japa rounds','Mangal Arati','Charts','Daily breakdown'])await dlg.getByRole('checkbox',{name:label,exact:true}).check();
 await dlg.getByLabel('Template name').fill('Morning practice');
 await dlg.getByRole('button',{name:'Save template'}).click();
 await expect.poll(()=>[...cloud.keys()].some(k=>k.startsWith('report-template:'))).toBe(true);
 await dlg.getByRole('checkbox',{name:'Compare periods'}).check();
 await expect(dlg.locator('.sr-compare').first()).toBeVisible();
 await expect(dlg.locator('.sr-lines>section')).toHaveCount(2);
 await expect(dlg.locator('.sr-preview')).not.toContainText('PRIVATE');
 await page.reload();
 await page.getByRole('button',{name:'Report builder'}).click();
 await dlg.getByLabel('Report template').selectOption({label:'Morning practice'});
 await expect(dlg.locator('.sr-lines>section')).toHaveCount(2);
 await expect(dlg.locator('.sr-breakdown')).toBeVisible();
});
test('advanced personal builder only lists real digital records and keeps notes private',async({page})=>{
 await setup(page,'advanced');
 await page.route('**/api/digital',r=>r.fulfill({json:r.request().postDataJSON().action==='days'?
 [{date:today,metrics:{screen:0,complete:true},apps:[{id:'abc',name:'Books',minutes:0}]}]:{enabled:true,devices:[{device:'test',synced:'yesterday'}]}}));
 const dlg=await builder(page,'analytics');
 await dlg.getByLabel('Include available Digital Wellbeing data').check();
 await expect(dlg.locator('.sr-preview')).toContainText('Daily screen time');
 await dlg.locator('.sr-choices summary').click();
 await dlg.getByRole('button',{name:'Select all'}).click();
 await expect(dlg.locator('.sr-preview')).toContainText('Books');
 await expect(dlg.locator('.sr-preview')).not.toContainText('PRIVATE');
 await expect(dlg.locator('.sr-preview')).not.toContainText('Unlocks');
});
for(const role of ['mentor','admin'])test(role+' rejects revoked preview export and keeps scope',async({page})=>{
 await setup(page,'advanced');
 let revoked=false;
 await page.addInitScript(()=>{window.print=()=>window.printCalled=true});
 await page.route('**/api/connected',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action==='admin-view')return route.fulfill({json:{users:2,groups:0,reports:[],audit:[]}});
  if(action==='member-directory')return route.fulfill({json:['Mira','Daya'].map(name=>({id:name,name,email:name+'@example.test',roles:[]}))});
  if(action.endsWith('practice-report')){
   if(revoked)return route.fulfill({status:403,json:{error:'Denied'}});
   const from=shift(args.end,1-args.span);
   return route.fulfill({json:{from,to:args.end,schema:36,digital:args.includeDigital?{from,to:args.end,coverage:1,screen:90}:undefined,rows:totalDates(from,args.end).map(date=>({date,count:3,aratiStatus:'Attended'}))}});
  }
  return route.fulfill({json:{roles:[role],groups:[],mentors:[],links:[{id:'m',name:'Mira',mine:false,status:'approved',autoProgress:true,detailedProgress:true}]}});
 });
 await page.goto('/#'+role);
 if(role==='admin'){
  await page.getByLabel('Group report · Mira').check();await page.getByLabel('Group report · Daya').check();
  await page.getByRole('button',{name:'Group report'}).click();
 }else await page.getByRole('button',{name:'Report builder'}).click();
 const d=page.locator('.smart-dialog');
 await expect(d.locator('.sr-preview')).toContainText(role==='admin'?'42':'21');
 await expect(d.locator('.sr-preview')).not.toContainText('Study time');
 if(role==='mentor'){
  await expect(d.locator('.sr-screen')).toContainText('separate permission')
  await d.getByLabel('Include available Digital Wellbeing data').check()
  await expect(d.locator('.sr-preview')).toContainText('Total screen time')
  await expect(d.locator('.sr-preview')).not.toContainText('Daily screen time')
 }
 revoked=true;
 await d.locator('.sr-print').click();
 await expect(d.getByRole('alert')).toBeVisible();
 expect(await page.evaluate(()=>!!window.printCalled)).toBe(false);
 await expect(page.locator('.smart-print')).toHaveCount(0);
});

test('mentor sees only granted daily screen minutes in a compact 30-day report',async({page})=>{
 await setup(page,'advanced');
 await page.route('**/api/connected',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action!=='mentor-practice-report')return route.fulfill({json:{roles:['mentor'],groups:[],mentors:[],links:[{id:'m',name:'Mira',mine:false,status:'approved',autoProgress:true,detailedProgress:true}]}});
  const to=args.end,from=shift(to,1-args.span);
  const digital=args.includeDigital&&args.span===30?{from,to,coverage:2,daily:[
   {date:from,screen:0,complete:true},{date:to,screen:37,complete:false}
  ]}:undefined;
  return route.fulfill({json:{from,to,schema:36,digital,rows:totalDates(from,to).map(date=>({date,count:3}))}});
 });
 await page.goto('/#mentor');
 await page.getByRole('button',{name:'Report builder'}).click();
 const d=page.locator('.smart-dialog'),preview=d.locator('.sr-preview');
 await d.getByRole('button',{name:'Last 30 days'}).click();
 await d.getByLabel('Include available Digital Wellbeing data').check();
 await expect(preview.locator('.sr-shared-days dd')).toHaveText(['0 min','37 min']);
 await expect(preview.locator('.sr-shared-days')).toContainText('Partial');
 await expect(preview).not.toContainText('Total screen time');
 await expect(preview).not.toContainText('Average screen time');
 await d.getByRole('button',{name:'Last 7 days'}).click();
 await expect(d.locator('.sr-screen')).toContainText('used one-time grant');
 await expect(preview).not.toContainText('37 min');
});

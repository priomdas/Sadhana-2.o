import {release} from '../src/release.mjs';
import { expect, test } from '@playwright/test';
import { mockSignedInWorkspace } from './workspace-fixture.mjs';

const date='2026-12-19';
const fixed=new Date(date+'T09:00:00Z');

test('the update notice is acknowledged per account and can be reopened from My Account',async({page,context,browser})=>{
 const cloud=await mockSignedInWorkspace(context,{'prefs:main':{name:'Mira',interfaceMode:'simple',lastSeenRelease:2}},true);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 const notice=page.getByRole('dialog',{name:'What’s new in Sadhana '+release.version+'?'});
 await expect(notice.getByRole('heading')).toBeFocused();
 await expect(notice.getByText('Academic Study Tracking')).toBeVisible();
 await notice.getByRole('button',{name:'Got it'}).click();
 await expect(notice).toHaveCount(0);
 await expect.poll(()=>cloud.get('prefs:main')?.value.lastSeenRelease).toBe(release.revision);
 await page.reload();
 await expect(page.getByRole('heading',{name:'Today’s Sadhana'})).toBeVisible();
 await expect(notice).toHaveCount(0);
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'My Account'}).click();
 await page.getByRole('button',{name:'What’s new',exact:true}).click();
 await expect(notice).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(notice).toHaveCount(0);

 const second=await browser.newContext();
 try{
  await mockSignedInWorkspace(second,{'prefs:main':cloud.get('prefs:main').value},true);
  const other=await second.newPage();
  await other.goto('/');
  await expect(other.getByRole('heading',{name:'Today’s Sadhana'})).toBeVisible();
  await expect(other.getByRole('dialog',{name:'What’s new in Sadhana '+release.version+'?'})).toHaveCount(0);
 }finally{await second.close();}
});

test('a new mobile devotee can log three common activities from the daily chart',async({page,context},testInfo)=>{
 const cloud=await mockSignedInWorkspace(context,{},true);
 await page.clock.setFixedTime(fixed);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Today’s Sadhana'})).toBeVisible();
 const nav=page.getByRole('navigation',{name:'Mobile navigation'});
 await expect(nav.getByRole('link')).toHaveText(['Sadhana','Analysis','Calendar','My Account']);
 const start=performance.now();
 await page.getByRole('button',{name:'Mark Mangal Arati attended',exact:true}).click();
 await page.getByRole('button',{name:'Add a round',exact:true}).click();
 await page.getByRole('button',{name:'Log Grantha Adhyayan',exact:true}).click();
 await page.getByRole('dialog',{name:'Log reading'}).getByRole('button',{name:'15 min',exact:true}).click();
 testInfo.annotations.push({type:'timed browser workflow',description:`${Math.round(performance.now()-start)} ms for four browser actions, excluding human reading and decision time`});
 await expect.poll(()=>cloud.get('prefs:main')?.value).toMatchObject({interfaceMode:'simple',lastSeenRelease:release.revision});
 await expect.poll(()=>cloud.get('day:'+date)?.value.arati).toBe('Attended');
 await expect.poll(()=>[...cloud.keys()].filter(key=>key.startsWith('round:')).length).toBe(1);
 await expect.poll(()=>[...cloud.values()].find(row=>row.value?.kind==='reading')?.value.minutes).toBe(15);
 await nav.getByRole('link',{name:'Analysis'}).click();
 await expect(page.getByRole('heading',{name:'Analysis',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Japa summary'})).toBeVisible();
 await expect(page.getByText('15 min',{exact:true}).first()).toBeVisible();
});

test('student onboarding and mode switching keep Study Management independent and preserve records',async({page,context})=>{
 const cloud=await mockSignedInWorkspace(context,{},true);
 await page.clock.setFixedTime(fixed);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/#onboarding');
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.getByLabel('Lifestyle profile').selectOption('Student Devotee');
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 await expect(page.getByRole('checkbox',{name:/Study Management/})).not.toBeChecked();
 await page.getByRole('button',{name:'Finish setup'}).click();
 const nav=page.getByRole('navigation',{name:'Mobile navigation'});
 await expect(nav.getByRole('link',{name:'Study',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Add a round',exact:true}).click();
 await nav.getByRole('link',{name:'My Account'}).click();
 await page.goto('/#me/manage');
 const study=page.getByRole('switch',{name:/Study Management/});
 await study.click();
 await expect(nav.getByRole('link',{name:'Study',exact:true})).toBeVisible();
 await nav.getByRole('link',{name:'Study',exact:true}).click();
 await page.getByRole('button',{name:'Assignments',exact:true}).click();
 await page.getByRole('button',{name:'Add record'}).click();
 await page.getByLabel('Title',{exact:true}).fill('Read chapter two');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.getByText('Read chapter two')).toBeVisible();
 await nav.getByRole('link',{name:'My Account'}).click();
 await page.goto('/#me/experience');
 await page.getByRole('radio',{name:/Advanced Mode/}).click();
 await page.goto('/#me/manage');
 await study.click();
 await page.goto('/#home');
 await expect(page.getByRole('button',{name:'Customize dashboard'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Study today'})).toHaveCount(0);
 await page.goto('/#me/manage');
 await study.click();
 await expect(study).toBeChecked();
 await page.goto('/#home');
 await expect(page.getByRole('heading',{name:'Study today'})).toBeVisible();
 await page.goto('/#me');
 await page.getByRole('button',{name:/App experience/}).click();
 await page.getByRole('radio',{name:/Simple Mode/}).click();
 await expect.poll(()=>cloud.get('prefs:main')?.value.interfaceMode).toBe('simple');
 await page.reload();
 await expect(page.getByRole('radio',{name:/Simple Mode/})).toBeChecked();
 await page.goto('/#me/manage');
 await expect(study).toBeChecked();
 await nav.getByRole('link',{name:'Sadhana'}).click();
 await expect(page.locator('.v3-progress-rounds')).toContainText('1 / 16');
 await nav.getByRole('link',{name:'Study',exact:true}).click();
 await page.getByRole('button',{name:'Assignments',exact:true}).click();
 await expect(page.getByText('Read chapter two')).toBeVisible();
});

test('historical chanting, multiple hearing sessions and overnight rest use shared records',async({page,context})=>{
 const cloud=await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',zone:'Asia/Dhaka'}},true);
 await page.clock.setFixedTime(fixed);
 await page.goto('/');
 await page.getByRole('button',{name:/Previous bedtime/}).click();
 let dialog=page.getByRole('dialog');
 await dialog.getByLabel('Bedtime',{exact:true}).fill('22:30');
 await dialog.getByRole('button',{name:'Save',exact:true}).click();
 await page.getByRole('button',{name:/Wake-up time/}).click();
 await dialog.getByLabel('Wake-up time',{exact:true}).fill('05:30');
 await dialog.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.getByText('Estimated rest interval').locator('..')).toContainText('7 hr');
 await page.getByRole('button',{name:'Add rounds & time'}).click();
 await dialog.getByLabel('Rounds',{exact:true}).fill('8');
 await dialog.getByLabel('Exact chanting time').fill('06:15');
 await dialog.getByRole('button',{name:'Add rounds'}).click();
 await page.getByRole('button',{name:'Add rounds & time'}).click();
 await dialog.getByLabel('Rounds',{exact:true}).fill('4');
 await dialog.getByLabel('Chanting period').selectOption('Afternoon');
 await dialog.getByRole('button',{name:'Add rounds'}).click();
 for(const minutes of [10,15]){
  await page.getByRole('button',{name:'Log Lecture hearing',exact:true}).click();
  await dialog.getByRole('button',{name:minutes+' min',exact:true}).click();
 }
 await expect.poll(()=>cloud.get('day:'+date)?.value.hearing).toBe(25);
 await expect.poll(()=>cloud.get('wellbeing:'+date)?.value.rest.wakeTime).toBe('05:30');
 await page.goto('/#analysis');
 await page.getByRole('button',{name:'Today',exact:true}).click();
 await expect(page.locator('.period-totals')).toContainText('12');
 await page.getByText('Goals and chanting times',{exact:true}).click();
 await expect(page.locator('.v3-bands').getByText('Before 7 AM',{exact:true}).locator('..')).toContainText('8');
 await expect(page.getByRole('heading',{name:'Sleep and wake-up',exact:true}).locator('../..')).toContainText('7 hr');
 await page.getByLabel('Choose a date',{exact:true}).fill('2026-12-18');
 await page.getByRole('button',{name:'Open selected day'}).click();
 await expect(page.getByRole('heading',{name:'Daily Sadhana',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:/Edit bedtime/})).toBeVisible();
 await page.goto('/#me');
 await page.getByRole('button',{name:/App experience/}).click();
 await page.getByRole('radio',{name:/Advanced Mode/}).click();
 await page.goto('/#japa');
 const afternoon=page.locator('.record-list li').filter({hasText:'Afternoon'});
 await afternoon.getByRole('button',{name:'Edit'}).click();
 await dialog.getByLabel('Rounds',{exact:true}).fill('5');
 await dialog.getByRole('button',{name:'Save',exact:true}).click();
 await expect(afternoon).toContainText('5 rounds');
 await expect.poll(()=>[...cloud.values()].filter(row=>row.value?.period==='Afternoon').map(row=>row.value.time)).toEqual(['']);
});

test('an existing account retains preferences and optional records on another browser',async({page,context,browser})=>{
 const cloud=await mockSignedInWorkspace(context,{
  'prefs:main':{name:'Mira',goal:24,theme:'Mayapur',profile:'Student Devotee',zone:'Asia/Dhaka'},
  'round:previous':{date,count:7,time:'05:30'},
  'assignments:existing':{title:'Existing assignment',status:'To do',date},
  'journal:private':{date,body:'Private note'},
 });
 await page.clock.setFixedTime(fixed);
 await page.goto('/#me');
 await page.getByRole('button',{name:/App experience/}).click();
 await expect(page.getByRole('radio',{name:/Advanced Mode/})).toBeChecked();
 await page.goto('/#me/manage');
 await expect(page.getByRole('switch',{name:/Study Management/})).toBeChecked();
 await page.goto('/#me/experience');
 await page.getByRole('radio',{name:/Simple Mode/}).click();
 await page.goto('/#me/manage');
 await page.getByRole('switch',{name:/Study Management/}).click();
 await page.getByRole('switch',{name:/Journal/}).click();
 await expect.poll(()=>cloud.get('prefs:main')?.value).toMatchObject({interfaceMode:'simple',goal:24,theme:'Mayapur',modules:{study:false,journal:false}});

 const second=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Dhaka'});
 try{
  const saved=Object.fromEntries([...cloud].map(([key,row])=>[key,row.value]));
  await mockSignedInWorkspace(second,saved,true);
  const phone=await second.newPage();
  await phone.clock.setFixedTime(fixed);
  await phone.goto('/');
  await expect(phone.locator('html')).toHaveAttribute('data-theme','mayapur');
  await expect(phone.locator('.v3-progress-rounds')).toContainText('7 / 24');
  await expect(phone.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'Study',exact:true})).toHaveCount(0);
  await phone.goto('/#study');
  await phone.getByRole('button',{name:'Turn on Study Management'}).click();
  await phone.getByRole('button',{name:'Assignments',exact:true}).click();
  await expect(phone.getByText('Existing assignment')).toBeVisible();
  await phone.goto('/#journal');
  await phone.getByRole('button',{name:'Turn on Journal'}).click();
  await expect(phone.getByText('Private note')).toBeVisible();
 }finally{await second.close();}
});

test('bedtime reminders use the existing reminder store and Simple logs queue offline',async({page,context})=>{
 const cloud=await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',sleep:'22:15'}},true);
 await page.clock.setFixedTime(fixed);
 await page.goto('/#me/goals');
 await page.getByRole('button',{name:'Bedtime reminder',exact:true}).click();
 const editor=page.getByRole('dialog',{name:'Schedule a reminder'});
 await expect(editor.getByLabel('Local time',{exact:true})).toHaveValue('22:15');
 await editor.getByRole('button',{name:'Save',exact:true}).click();
 await expect.poll(()=>cloud.get('reminder:sadhana-bedtime')?.value).toMatchObject({category:'Sleep',time:'22:15',repeat:'Daily'});
 await page.goto('/#home');
 await expect(page.getByRole('heading',{name:'Today’s Sadhana'})).toBeVisible();
 await context.setOffline(true);
 await page.getByRole('button',{name:'Add a round',exact:true}).click();
 await expect(page.locator('.v3-progress-rounds')).toContainText('1 / 16');
 await expect(page.locator('.v3-save')).toContainText(/pending sync|Waiting for synchronization/);
 await page.goto('/#analysis');
 await expect(page.getByRole('heading',{name:'Japa summary'})).toBeVisible();
 await context.setOffline(false);
 await expect.poll(()=>[...cloud.keys()].filter(key=>key.startsWith('round:')).length).toBe(1);
});

test('compact Home shares rounds, undo and goals with Analysis',async({page,context})=>{
 const cloud=await mockSignedInWorkspace(context,{
  'prefs:main':{interfaceMode:'simple',goal:5,zone:'Asia/Dhaka'},
  'day:2026-12-18':{target:8,arati:'Missed'},
 },true);
 await page.setViewportSize({width:320,height:700});
 await page.clock.setFixedTime(fixed);
 await page.goto('/');
 const quick=page.getByRole('button',{name:'Add a round',exact:true});
 await expect(quick).toBeInViewport({ratio:1});
 const beads=page.locator('.round-beads');
 await expect(beads.locator('i')).toHaveCount(5);
 await quick.click();
 await expect(beads).toHaveAttribute('aria-valuenow','1');
 await page.getByRole('button',{name:'Undo',exact:true}).click();
 await expect(beads).toHaveAttribute('aria-valuenow','0');
 const start=performance.now();
 await quick.click();
 await page.getByRole('button',{name:'Mark Mangal Arati attended'}).click();
 for(const [name,minutes] of [['Lecture hearing',10],['Grantha Adhyayan',15],['Seva',5]]){
  await page.getByRole('button',{name:'Log '+name,exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:minutes+' min',exact:true}).click();
 }
 console.log('Eight daily logging actions in '+Math.round(performance.now()-start)+' ms');
 await expect.poll(()=>cloud.get('day:'+date)?.value.hearing).toBe(10);
 await page.locator('.mobile-nav a[href="#analysis"]').click();
 await expect(page.locator('.chart-days button')).toHaveCount(7);
 await expect(page.locator('.chart-days button').last()).toHaveAccessibleName(/1 round.*Goal 5/);
 await expect(page.locator('.chart-days button').nth(5)).toHaveAccessibleName(/No record.*Goal 8/);
 await expect(page.locator('.chart-days button').first()).toHaveAccessibleName(/No record/);
 await expect(page.locator('.period-totals')).toContainText('15 min');
 await page.getByText('Export',{exact:true}).click();
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'CSV',exact:true}).click();
 expect((await download).suggestedFilename()).toContain('2026-12-19');
});

test('active timer and one shared round survive switching both ways',async({page,context})=>{
 const cloud=await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',goal:24,theme:'Mayapur',modules:{study:false}}});
 await page.goto('/#home');
 await page.getByRole('button',{name:'Add a round',exact:true}).click();
 await page.goto('/#focus');
 await page.getByRole('button',{name:'Start session'}).click();
 await expect(page.getByRole('button',{name:'Pause',exact:true})).toBeVisible();
 for(const [mode,label] of [['advanced',/Advanced Mode/],['simple',/Simple Mode/]]){
  await page.goto('/#me/experience');
  await page.getByRole('radio',{name:label}).click();
  await expect.poll(()=>cloud.get('prefs:main').value).toMatchObject({interfaceMode:mode,goal:24,theme:'Mayapur',modules:{study:false}});
  await page.goto('/#home');
  await expect(page.locator('.v3-progress-rounds')).toContainText('1 / 24');
  await page.goto('/#focus');
  await expect(page.getByRole('button',{name:'Pause',exact:true})).toBeVisible();
 }
});

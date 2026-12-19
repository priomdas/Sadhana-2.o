import { expect } from '@playwright/test';
import { test } from './workspace-fixture.mjs';
const open = async (page, hash='home') => {
 await page.goto('/#'+hash);
 await expect(page.locator('main')).toHaveAttribute('aria-busy','false');
};
test('dashboard logging charges real records and persists on reload',async({page})=>{
 await open(page);
 await expect(page.getByRole('heading',{name:'Hare Krishna, friend.'})).toBeVisible();
 await page.getByRole('button',{name:'Add a round',exact:true}).click();
 await expect(page.getByText('One round added.')).toBeVisible();
 await page.locator('.activity-section > details > summary').click();
 await page.getByRole('button',{name:/Mangal Arati Morning/}).click();
 await page.getByRole('dialog',{name:'Mangal Arati'}).getByRole('combobox',{name:'Attendance'}).selectOption('Attended at home');
 await page.getByRole('button',{name:'Save attendance'}).click();
 await page.getByRole('link',{name:'Japa Tracker',exact:true}).click();
 await expect(page.getByRole('img',{name:'1 of 16 rounds completed'})).toBeVisible();
 await page.reload();
 await expect(page.getByRole('img',{name:'1 of 16 rounds completed'})).toBeVisible();
 await page.getByRole('link',{name:'Sadhana Analysis',exact:true}).click();
 await page.getByRole('link',{name:'Detailed analysis',exact:true}).click();
 await expect(page.getByRole('button',{name:/\d{4}-\d{2}-\d{2} · 1$/})).toBeVisible();
});
test('focus timer pauses, survives a reload and saves a session',async({page})=>{
 await open(page,'focus');
 await page.getByRole('button',{name:'Start session'}).click();
 await page.getByRole('button',{name:'Complete round'}).click();
 await page.getByRole('button',{name:'Pause',exact:true}).click();
 await page.reload();
 await expect(page.getByRole('button',{name:'Resume',exact:true})).toBeVisible();
 await expect(page.getByText('Paused · 1 rounds this session')).toBeVisible();
 await page.getByRole('button',{name:'Finish & save'}).click();
 await expect(page.getByText(/Saved .* and 1 rounds/)).toBeVisible();
});

test('108 mantra taps log one round and the counter can undo and resume',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await open(page,'japa');
 const count=page.getByRole('button',{name:'Count one mantra'});
 const undo=page.getByRole('button',{name:'Undo last tap'});
 const value=page.locator('#japa-counter-value');
 const rounds=number=>page.getByRole('img',{name:number+' of 16 rounds completed'});
 await expect(undo).toBeDisabled();
 await count.evaluate(async button=>{
  for(let index=0;index<107;index++){
   button.click();
   await new Promise(requestAnimationFrame);
  }
 });
 await expect(value).toHaveText('107 / 108');
 await expect(rounds(0)).toBeVisible();
 await page.reload();
 await expect(value).toHaveText('107 / 108');
 await undo.click();
 await expect(value).toHaveText('106 / 108');
 await count.click();
 await count.click();
 await expect(value).toHaveText('0 / 108');
 await expect(rounds(1)).toBeVisible();
 await undo.click();
 await expect(rounds(0)).toBeVisible();
 await expect(value).toHaveText('107 / 108');
 await count.click();
 await expect(rounds(1)).toBeVisible();
 await count.click();
 await expect(value).toHaveText('1 / 108');
 await expect(rounds(1)).toBeVisible();
 await page.reload();
 await expect(value).toHaveText('1 / 108');
 await expect(rounds(1)).toBeVisible();
 await page.goto('/#analytics');
 await expect(page.getByRole('button',{name:/\d{4}-\d{2}-\d{2} · 1$/})).toBeVisible();
});

test('Daily Sadhana derives chanting fields from saved Japa rounds and corrections',async({page})=>{
 await open(page,'daily');
 const advanced=page.getByText('Advanced fields and notes',{exact:true});
 await advanced.click();
 const evening=page.getByLabel('Evening chanting',{exact:true});
 await evening.fill('9');
 await page.reload();
 await advanced.click();
 await expect(evening).toHaveValue('9');
 await page.getByRole('button',{name:'Save day',exact:true}).click();
 await page.getByRole('link',{name:'Japa Tracker',exact:true}).click();
 for(const [count,time] of [[2,'06:59'],[3,'07:00'],[4,'12:00'],[1,'17:00']]){
  await page.getByRole('button',{name:'Add multiple',exact:true}).click();
  const editor=page.getByRole('dialog',{name:'Add chanting rounds'});
  await editor.getByLabel('Rounds').fill(String(count));
  await editor.getByLabel('Completion time').fill(time);
  await editor.getByRole('button',{name:'Save',exact:true}).click();
 }
 await page.getByRole('link',{name:'Daily Sadhana',exact:true}).click();
 await advanced.click();
 await expect(page.getByLabel('Morning chanting',{exact:true})).toHaveValue('5');
 await expect(page.getByLabel('Chanting before 7 AM',{exact:true})).toHaveValue('2');
 await expect(page.getByLabel('Afternoon chanting',{exact:true})).toHaveValue('4');
 await expect(evening).toHaveValue('1');
 await expect(evening).toHaveAttribute('readonly','');
 await expect(page.getByLabel('Chanting completion time',{exact:true})).toHaveValue('17:00');
 await page.getByRole('link',{name:'Japa Tracker',exact:true}).click();
 const eveningEntry=page.getByRole('listitem').filter({hasText:'5:00 PM'});
 await eveningEntry.getByRole('button',{name:'Edit',exact:true}).click();
 const correction=page.getByRole('dialog',{name:'Correct entry'});
 await correction.getByLabel('Completion time').fill('13:30');
 await correction.getByRole('button',{name:'Save',exact:true}).click();
 await page.getByRole('link',{name:'Daily Sadhana',exact:true}).click();
 await advanced.click();
 await expect(page.getByLabel('Afternoon chanting',{exact:true})).toHaveValue('5');
 await expect(evening).toHaveValue('0');
 await expect(page.getByLabel('Chanting completion time',{exact:true})).toHaveValue('13:30');
 await page.reload();
 await advanced.click();
 await expect(page.getByLabel('Afternoon chanting',{exact:true})).toHaveValue('5');
});
test('journal saves drafts and searches committed entries',async({page})=>{
 await open(page,'journal');
 await page.getByRole('button',{name:'New reflection'}).click();
 await page.getByLabel('Title',{exact:true}).fill('Morning practice');
 await page.getByLabel('Your reflection').fill('A peaceful beginning.');
 await page.getByRole('button',{name:'Close',exact:true}).click();
 await page.reload();
 await expect(page.locator('main')).toHaveAttribute('aria-busy','false');
 await page.getByRole('button',{name:'New reflection'}).click();
 await expect(page.getByLabel('Your reflection')).toHaveValue('A peaceful beginning.');
 await page.getByRole('button',{name:'Save reflection'}).click();
 await page.getByLabel('Search journal').fill('peaceful');
 await expect(page.getByText('Morning practice')).toBeVisible();
 await page.getByLabel('Search journal').fill('unmatched');
 await expect(page.getByText('Morning practice')).toHaveCount(0);
});
test('an independent study module exposes navigation and stores an assignment',async({page})=>{
 await open(page,'account');
 await page.getByLabel('Lifestyle profile').selectOption('Student Devotee');
 await page.getByRole('button',{name:'Save profile'}).click();
 await expect(page.getByRole('link',{name:'Study Hub',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'My Account',exact:true}).click();
 await page.getByRole('button',{name:/My features/}).click();
 await page.getByRole('button',{name:'Manage features'}).click();
 await page.getByRole('switch',{name:/Study Management/}).click();
 await page.getByRole('link',{name:'Study Hub',exact:true}).click();
 await page.getByRole('button',{name:'Assignments',exact:true}).click();
 await page.getByRole('button',{name:'Add record'}).click();
 await page.getByLabel('Title',{exact:true}).fill('Read chapter two');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.getByText('Read chapter two')).toBeVisible();
 await page.getByRole('button',{name:'Mark done'}).click();
 await expect(page.locator('.record-list').getByText(/Done/)).toBeVisible();
});
test('an open session queues offline edits and requires session verification after reopening',async({page,context})=>{
 await open(page,'japa');
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
 await context.setOffline(true);
 await page.getByRole('button',{name:'Add a round',exact:true}).click();
 await expect(page.getByRole('img',{name:'1 of 16 rounds completed'})).toBeVisible();
 const authOffline=route=>route.abort('internetdisconnected');
 await page.route('**/api/auth',authOffline);
 await page.reload();
 await expect(page.getByRole('heading',{name:'Account access is unavailable'})).toBeVisible();
 await expect(page.locator('#main-content')).toHaveCount(0);
 await context.setOffline(false);
 await page.unroute('**/api/auth',authOffline);
 await page.getByRole('button',{name:'Try again'}).click();
 await expect(page.getByRole('img',{name:'1 of 16 rounds completed'})).toBeVisible();
});
for(const [label,width,height] of [['desktop',1440,960],['tablet',820,1100],['mobile',390,844]]) {
 test('dashboard visual '+label,async({page})=>{
  await page.setViewportSize({width,height});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await open(page);
  await page.evaluate(()=>document.fonts.ready);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(errors).toEqual([]);
  await page.screenshot({path:(process.env.SADHANA_SCREENSHOT_DIR||'qa')+'/'+label+'.png',fullPage:true});
 });
}
test('reading sessions flow into analytics and CSV export',async({page})=>{
 await open(page,'library');
 await page.getByRole('button',{name:'Log reading',exact:true}).click();
 await page.getByRole('combobox',{name:'Book',exact:true}).selectOption('gita');
 await page.getByLabel('Minutes',{exact:true}).fill('25');
 await page.getByRole('button',{name:'Save',exact:true}).click();
 await expect(page.locator('.record-list').getByText(/25 min/)).toBeVisible();
 await page.getByRole('link',{name:'Sadhana Analysis',exact:true}).click();
 await page.getByRole('link',{name:'Detailed analysis',exact:true}).click();
 await expect(page.locator('.period-totals').getByText('25 min',{exact:true})).toBeVisible();
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'CSV',exact:true}).click();
 expect((await download).suggestedFilename()).toMatch(/^sadhana-.*\.csv$/);
});
test('theme and language settings persist across reloads',async({page})=>{
 await open(page,'settings');
 await page.getByRole('button',{name:'Appearance',exact:true}).click();
 await page.getByRole('combobox',{name:'Theme',exact:true}).selectOption('Divine Night');
 await page.getByRole('combobox',{name:'Language',exact:true}).selectOption('bn');
 await page.getByRole('button',{name:'Save preferences'}).click();
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('data-theme','divine-night');
 await expect(page.getByRole('link',{name:'দৈনিক সাধনা',exact:true})).toBeVisible();
});
test('timetable OCR proposes editable rows and saves only after confirmation',async({page})=>{
 await open(page,'study');
 await page.getByRole('button',{name:'Turn on Study Management'}).click();
 await page.getByRole('button',{name:'Class timetable',exact:true}).click();
 await page.getByRole('button',{name:'Import timetable'}).click();
 const image=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=1400;canvas.height=210;
  const context=canvas.getContext('2d');context.fillStyle='white';context.fillRect(0,0,1400,210);
  context.font='50px Arial';context.fillStyle='black';context.fillText('Monday 09:00 - 10:00 Mathematics',40,110);
  return canvas.toDataURL('image/png').split(',')[1];
 });
 await page.getByLabel('Timetable PDF or image').setInputFiles({name:'timetable.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
 await expect(page.getByRole('textbox',{name:'Class title',exact:true})).toHaveValue('Mathematics',{timeout:25000});
 await page.getByRole('textbox',{name:'Class title',exact:true}).fill('Mathematics lecture');
 await page.getByRole('button',{name:'Save verified classes'}).click();
 await expect(page.locator('.record-list').getByText('Mathematics lecture')).toBeVisible();
});
test('private data and cross-origin auth writes require the correct access',async({request,baseURL})=>{
 const status=await request.get('/api/auth');
 const {configured,user}=await status.json();
 expect(user).toBeNull();
 const crossOrigin=await request.post('/api/auth',{headers:{Origin:'https://example.com'},data:{action:'logout'}});
 expect(crossOrigin.status()).toBe(403);
 const privateWorkspace=await request.get('/api/workspace');
 expect(privateWorkspace.status()).toBe(configured?401:503);
 const connected=await request.post('/api/connected',{headers:{Origin:baseURL},data:{action:'view'}});
 expect(connected.status()).toBe(configured?401:503);
});

test('PDF timetable text is extracted into a verification form',async({page})=>{
 await open(page,'study');
 await page.getByRole('button',{name:'Turn on Study Management'}).click();
 await page.getByRole('button',{name:'Class timetable',exact:true}).click();
 await page.getByRole('button',{name:'Import timetable'}).click();
 const stream='BT /F1 18 Tf 30 100 Td (Tuesday 13:00 - 14:30 Chemistry) Tj ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 480 180] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
 let pdf='%PDF-1.4\n';
 const starts=objects.map((object,i)=>{const pointer=pdf.length;pdf+=(i+1)+' 0 obj\n'+object+'\nendobj\n';return pointer;});
 const offset=pdf.length;
 pdf+='xref\n0 6\n0000000000 65535 f \n'+starts.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n';
 await page.getByLabel('Timetable PDF or image').setInputFiles({name:'timetable.pdf',mimeType:'application/pdf',buffer:Buffer.from(pdf)});
 await expect(page.getByRole('textbox',{name:'Class title',exact:true})).toHaveValue('Chemistry',{timeout:20000});
 await expect(page.getByRole('spinbutton',{name:'Duration',exact:true})).toHaveValue('90');
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await expect(page.getByText('Chemistry',{exact:true})).toHaveCount(0);
});


import {test,expect} from '@playwright/test';
import {sample} from './digital-fixture.mjs';

test('private opt-in is independent of sync and offers no web tracker',async({page})=>{
 const state=await sample(page,{enabled:false,connected:false,eligible:false});
 await page.goto('/#home');
 await expect(page.locator('.v3-progress')).toBeVisible();
 await expect(page.getByText('Digital Wellbeing')).toHaveCount(0);
 await page.goto('/#me/manage');
 const toggle=page.getByRole('switch',{name:/Digital Wellbeing/});
 await toggle.click();
 await expect(toggle).toBeChecked();
 await expect.poll(()=>state.enabled).toBe(true);
 expect(state.syncing).toBe(false);
 await page.goto('/#me/features');
 await page.getByRole('button',{name:/Digital Wellbeing/}).click();
 await expect(page.locator('.dw-invite')).toContainText('Android');
 await expect(page.locator('.dw-insights')).toHaveCount(0);
 await page.getByRole('button',{name:'Privacy & sharing'}).click();
 await expect(page.locator('.dw-share')).toContainText('No connected device');
 await expect(page.locator('.dw-share input')).toHaveCount(0);
});
for(const mode of ['simple','advanced'])test('personal usage periods and preview in '+mode,async({page})=>{
 const state=await sample(page,{mode,eligible:false});
 await page.goto('/#digital');
 await expect(page.locator('.dw-plot i')).toHaveCount(7);
 await page.getByRole('button',{name:'Last 30 days'}).click();
 await expect(page.locator('.dw-plot i')).toHaveCount(30);
 await page.getByRole('button',{name:'Daily',exact:true}).click();
 await expect(page.locator('.dw-insights')).toContainText('1 hr 12 min');
 await expect(page.locator('.dw-balance')).toContainText('16 min');
 await page.getByRole('button',{name:'Privacy & sharing'}).click();
 await page.getByLabel(/Govinda/).check();
 await page.getByLabel('Total screen time').check();
 await page.getByLabel('Selected app names and durations').check();
 await page.getByLabel(/Reading room/).check();
 await page.getByRole('button',{name:'Preview shared report'}).click();
 await expect(page.locator('.dw-report')).not.toContainText('Private app');
 await page.getByRole('button',{name:'Grant access'}).click();
 await page.getByRole('button',{name:'Revoke access'}).click();
 await expect.poll(()=>state.permissions.length).toBe(0);
});
test('digital web endpoint denies requests without a session',async({request,baseURL})=>{
 const res=await request.post('/api/digital',{data:{action:'days',args:{owner_id:'other'}},headers:{origin:baseURL}});
 expect(res.status()).toBe(403);
});

test('owner goals and sync are distinct, excluded apps stay out of the printed preview',async({page})=>{
 const state=await sample(page,{mode:'advanced'});
 await page.goto('/#digital');
 await page.locator('.dw-goals input').first().fill('90');
 await page.getByRole('button',{name:'Save goals'}).click();
 await expect.poll(()=>state.options.limit).toBe(90);
 await page.goto('/#digital-privacy');
 const sync=page.getByRole('switch',{name:'Sync device usage'});
 await sync.click();
 await expect(sync).not.toBeChecked();
 expect(state.enabled).toBe(true);
 expect(state.permissions).toHaveLength(0);
 await page.getByLabel(/Madhav/).check();
 await page.getByLabel('Selected app names and durations').check();
 await page.getByLabel(/Reading room/).check();
 await page.getByRole('button',{name:'Preview shared report'}).click();
 await expect(page.locator('.dw-report')).toContainText('Reading room');
 await page.emulateMedia({media:'print'});
 await expect(page.locator('.dw-report')).not.toContainText('Private app');
});

test('device reports stay off the public routes and rejected identities have no access',async({request,baseURL})=>{
 for(const action of ['state','grant','days','ingest']){
  const r=await request.post('/api/digital',{headers:{origin:baseURL,'x-sadhana-account':'unknown'},data:{action,args:{device:'other'}}});
  expect([400,401,403,503]).toContain(r.status());
  expect(r.headers()['cache-control']).toContain('no-store');
  expect(Object.keys(await r.json())).toEqual(['error']);
 }
});

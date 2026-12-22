import {test,expect} from '@playwright/test';
import {mockSignedInWorkspace} from './workspace-fixture.mjs';
import {release} from '../src/release.mjs';

test('worker replacement waits while the timer and unsaved duration remain open',async({page,context})=>{
 await mockSignedInWorkspace(context,{'prefs:main':{profile:'Student Devotee',academicTracking:true,interfaceMode:'simple'}});
 await page.goto('/#academic');
 await page.getByRole('button',{name:'Start study timer'}).click();
 await expect(page.getByRole('timer')).toBeVisible();
 await page.getByRole('button',{name:'Add study time'}).click();
 await page.locator('dialog [name=minutes]').fill('27');
 const active=await page.evaluate(async()=>{
  const registration=await navigator.serviceWorker.ready;
  return registration.active.scriptURL;
 });
 expect(active).toContain('?v='+release.version);
 await page.evaluate(async url=>navigator.serviceWorker.register(url+'&probe=1').then(()=>true),active);
 await expect.poll(()=>page.evaluate(async()=>Boolean((await navigator.serviceWorker.getRegistration()).waiting))).toBe(true);
 await expect(page.locator('dialog [name=minutes]')).toHaveValue('27');
 await page.keyboard.press('Escape');
 await expect(page.getByRole('timer')).toBeVisible();
 expect(await page.evaluate(async()=> (await (await caches.match('/')).text()).includes('content="'+document.querySelector('meta[name=sadhana-version]').content+'"'))).toBe(true);
});

import {test,expect} from '@playwright/test';
import {mockSignedInWorkspace} from './workspace-fixture.mjs';
import {dailyVerse} from '../src/model.mjs';

test('the account day survives reload and mode changes and advances at local midnight',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 await page.clock.setFixedTime(new Date('2026-12-22T18:15:00Z'));
 const docs=await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',profile:'Student Devotee',academicTracking:true,zone:'Asia/Dhaka',modules:{study:false}}});
 await page.goto('/#daily');
 const card=page.locator('.daily-verse');
 const expected=dailyVerse('2026-12-23');
 await expect(page.locator('.academic-card ~ .v3-week + .daily-verse')).toHaveCount(1);
 await expect(card.locator('a')).toHaveAttribute('href',expected.url);
 await page.reload();
 await expect(card.locator('blockquote')).toHaveText(expected.sanskrit);
 for(const mode of ['advanced','simple']){
  await page.goto('/#me/experience');
  await page.getByRole('radio',{name:mode==='simple'?/Simple Mode/:/Advanced Mode/}).click();
  await expect.poll(()=>docs.get('prefs:main').value.interfaceMode).toBe(mode);
  await page.goto('/#home');
  await expect(card).toHaveCount(1);
  await expect(card.locator('a')).toHaveAttribute('href',expected.url);
 }
 await page.clock.setFixedTime(new Date('2026-12-23T18:01:00Z'));
 await page.reload();
 await expect(card.locator('a')).toHaveAttribute('href',dailyVerse('2026-12-24').url);
});
test('Simple respects an existing hidden dashboard verse',async({page,context})=>{
 await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',widgets:['weekly']}});
 await page.goto('/#daily');
 await expect(page.locator('.v3-week')).toBeVisible();
 await expect(page.locator('.daily-verse')).toHaveCount(0);
});

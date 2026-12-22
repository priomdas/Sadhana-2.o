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
 await expect(card.locator('a')).toHaveAttribute('href',expected.url+'#'+expected.translationId);
 await page.reload();
 await expect(card.locator('blockquote')).toHaveText(expected.sanskrit.en);
 for(const mode of ['advanced','simple']){
  await page.goto('/#me/experience');
  await page.getByRole('radio',{name:mode==='simple'?/Simple Mode/:/Advanced Mode/}).click();
  await expect.poll(()=>docs.get('prefs:main').value.interfaceMode).toBe(mode);
  await page.goto('/#home');
  await expect(card).toHaveCount(1);
  await expect(card.locator('a')).toHaveAttribute('href',expected.url+'#'+expected.translationId);
 }
 await page.clock.setFixedTime(new Date('2026-12-23T18:01:00Z'));
 await page.reload();
 await expect(card.locator('a')).toHaveAttribute('href',dailyVerse('2026-12-24').url+'#bb718');
});
test('Simple respects an existing hidden dashboard verse',async({page,context})=>{
 await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',widgets:['weekly']}});
 await page.goto('/#daily');
 await expect(page.locator('.v3-week')).toBeVisible();
 await expect(page.locator('.daily-verse')).toHaveCount(0);
});

test('changing the account language changes the script, keeping the same reference',async({page,context})=>{
 await page.clock.setFixedTime(new Date('2026-12-23T06:00:00Z'));
 await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:'simple',zone:'Asia/Dhaka'}});
 const verse=dailyVerse('2026-12-23');
 for(const [lang,tag] of [['bn','sa-Beng'],['hi','sa-Deva'],['en','sa-Latn']]){
  await page.goto('/#me/appearance');
  await page.locator('input[name=language][value='+lang+']').check();
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await page.goto('/#daily');
  const card=page.locator('.daily-verse');
  await expect(card.locator('blockquote')).toHaveAttribute('lang',tag);
  await expect(card.locator('blockquote')).toHaveText(verse.sanskrit[lang]);
  if(lang==='bn')await expect(card.locator('p')).toHaveText('অনুবাদ · '+verse.translation.bn);
  else await expect(card.locator('p')).toHaveCount(0);
  await expect(card).not.toContainText('ভাবার্থ');
  await expect(card.locator('a')).toContainText({bn:'মূল ইংরেজি অনুবাদ পড়ুন',en:'Read original translation in English',hi:'मूल अंग्रेज़ी अनुवाद पढ़ें'}[lang]);
  await expect(card.locator('a')).toHaveAttribute('href',verse.url+'#'+verse.translationId);
 }
});

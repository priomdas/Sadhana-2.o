import { expect } from '@playwright/test';
import { test } from './workspace-fixture.mjs';

async function open(page,view) {
 await page.goto('/#'+view);
 await expect(page.locator('main')).toHaveAttribute('aria-busy','false');
}

test('guided setup persists goals, routine, theme and reminders without rewriting existing chanting records',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-16T06:00:00Z'));
 await open(page,'home');
 await page.getByRole('button',{name:'Add a round',exact:true}).click();
 await page.getByRole('link',{name:'Settings',exact:true}).click();
 await page.getByRole('button',{name:'Guided setup'}).click();
 const setup=page.getByRole('dialog');
 await setup.getByLabel('Your name',{exact:true}).fill('Mira');
 await setup.getByRole('radio',{name:/Working Professional/}).check();
 await setup.getByRole('button',{name:'Continue'}).click();
 await expect(setup.getByRole('checkbox',{name:'Spiritual lecture hearing'})).toBeChecked();
 await setup.getByRole('spinbutton',{name:'Daily chanting rounds'}).fill('24');
 await setup.getByRole('spinbutton',{name:'Daily reading minutes'}).fill('15');
 await setup.getByRole('button',{name:'Continue'}).click();
 await setup.getByRole('checkbox',{name:'Apply this suggested routine'}).check();
 await setup.getByRole('checkbox',{name:'Japa Chanting',exact:true}).check();
 await setup.getByRole('button',{name:'Continue'}).click();
 await setup.getByRole('radio',{name:'Mayapur'}).check();
 await setup.getByRole('checkbox',{name:'Verse of the day'}).uncheck();
 await setup.getByRole('button',{name:'Finish setup'}).click();
 await expect(setup).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Hare Krishna, Mira.'})).toBeVisible();

 await open(page,'home');
 await page.reload();
 await expect(page.getByRole('heading',{name:'Hare Krishna, Mira.'})).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('data-theme','mayapur');
 await page.locator('.activity-section > details > summary').click();
 await expect(page.getByRole('button',{name:/Spiritual lecture hearing/})).toBeVisible();
 await expect(page.getByText('Verse of the day',{exact:true})).toHaveCount(0);
 await expect(page.getByRole('button',{name:/Japa Chanting/})).toContainText('1 / 16');
 await expect(page.getByText('Reading minutes over the last 7 days')).toBeVisible();

 await open(page,'planner');
 await expect(page.locator('.record-list').getByText('Spiritual lecture hearing',{exact:true})).toBeVisible();
 await open(page,'notifications');
 await page.getByRole('button',{name:'Reminders',exact:true}).click();
 await expect(page.getByText(/Daily from December 16, 2026/)).toBeVisible();
 await page.getByRole('button',{name:'Inbox',exact:true}).click();
 await page.getByRole('button',{name:'Mark read',exact:true}).click();
 await expect(page.getByRole('button',{name:'Mark unread',exact:true})).toBeVisible();
 await page.clock.setFixedTime(new Date('2026-12-17T06:00:00Z'));
 await page.reload();
 await expect(page.getByRole('button',{name:'Mark read',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Mark unread',exact:true})).toHaveCount(0);

 await open(page,'japa');
 await expect(page.getByRole('img',{name:'0 of 24 rounds completed'})).toBeVisible();
 await page.getByRole('button',{name:'Previous day'}).click();
 await expect(page.getByRole('img',{name:'1 of 16 rounds completed'})).toBeVisible();
});

test('changing setup language translates the wizard before committing preferences',async({page})=>{
 await open(page,'onboarding');
 const setup=page.getByRole('dialog');
 await setup.getByRole('combobox',{name:'Language'}).selectOption('bn');
 await expect(setup).toHaveAttribute('lang','bn');
 await expect(setup.getByRole('heading',{name:'সাধনাকে নিজের মতো সাজান'})).toBeVisible();
 await setup.getByRole('button',{name:'এগিয়ে যান'}).click();
 await expect(setup.getByRole('spinbutton',{name:'দৈনিক জপের মালা'})).toBeVisible();
 await setup.getByRole('button',{name:'এগিয়ে যান'}).click();
 await setup.getByRole('button',{name:'রুটিন এড়িয়ে যান'}).click();
 await expect(setup.getByRole('button',{name:'সেটআপ শেষ করুন'})).toBeVisible();
 await setup.getByRole('button',{name:'বন্ধ করুন'}).click();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
});

for(const [size,width,height] of [['desktop',1440,960],['mobile',390,844]]) {
 test('guided setup visual '+size,async({page})=>{
  await page.setViewportSize({width,height});
  await open(page,'onboarding');
  const dialog=page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  expect(await dialog.evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(width);
  await page.screenshot({path:(process.env.SADHANA_SCREENSHOT_DIR||'qa')+'/setup-'+size+'.png',animations:'disabled'});
  await dialog.getByRole('radio',{name:/Temple Devotee/}).check();
  await dialog.getByRole('button',{name:'Continue'}).click();
  await dialog.getByRole('button',{name:'Continue'}).click();
  await expect(dialog.getByRole('heading',{name:'Build your routine'})).toBeVisible();
  await page.screenshot({path:(process.env.SADHANA_SCREENSHOT_DIR||'qa')+'/setup-routine-'+size+'.png',animations:'disabled'});
 });
}

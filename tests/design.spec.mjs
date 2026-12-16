import { expect } from '@playwright/test';
import { test } from './workspace-fixture.mjs';

async function open(page,route) {
 await page.goto('/#'+route);
 await expect(page.locator('main')).toHaveAttribute('aria-busy','false');
}

test('the report chart supports arrow navigation and opens the selected daily record',async({page})=>{
 await open(page,'analytics');
 const chart=page.getByRole('group',{name:'Daily activity chart'});
 const current=chart.getByRole('button').last();
 const previous=chart.getByRole('button').nth(5);
 await current.focus();
 await page.keyboard.press('ArrowLeft');
 await expect(previous).toBeFocused();
 await expect(previous).toHaveAttribute('tabindex','0');
 await page.keyboard.press('Enter');
 await expect(page.getByRole('heading',{name:'Daily Sadhana',exact:true})).toBeVisible();
});

test('mobile navigation and calendar expose the selected page and selected date',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await open(page,'library');
 await page.getByRole('button',{name:'More',exact:true}).click();
 const drawer=page.getByRole('dialog',{name:'Explore Sadhana'});
 await expect(drawer.getByRole('link',{name:'Grantha Adhyayan'})).toHaveAttribute('aria-current','page');
 await drawer.getByRole('link',{name:'Calendar',exact:true}).click();
 await expect(drawer).toHaveCount(0);
 const day=page.locator('.day-cell').first();
 await day.click();
 await expect(day).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Open daily record'}).click();
 await expect(page.getByRole('heading',{name:'Daily Sadhana',exact:true})).toBeVisible();
});

test('calendar imports a local Ekadashi and Parana, keeps progress available and restores the import',async({page})=>{
 await open(page,'calendar');
 await page.getByRole('button',{name:'Import Vaishnava calendar'}).click();
 const dialog=page.getByRole('dialog');
 await dialog.getByLabel('Calendar city').fill('Dhaka');
 await dialog.getByLabel('Calendar time zone').fill('Asia/Dhaka');
 await dialog.getByLabel('iCalendar file').setInputFiles({name:'sample.ics',mimeType:'text/calendar',buffer:Buffer.from([
  'BEGIN:VCALENDAR','BEGIN:VEVENT','DTSTART;VALUE=DATE:20261217','SUMMARY:Sample Ekadashi','END:VEVENT',
  'BEGIN:VEVENT','DTSTART:20261218T003000Z','DTEND:20261218T021500Z','SUMMARY:Break fast','END:VEVENT','END:VCALENDAR'
 ].join('\r\n'))});
 await dialog.getByRole('button',{name:'Import calendar',exact:true}).click();
 await expect(page.getByText('Dhaka · Asia/Dhaka')).toBeVisible();
 const parana=page.locator('.day-cell').filter({hasText:'Break fast'});
 await parana.click();
 await expect(page.getByText(/Parana · 06:30–08:15/)).toBeVisible();
 await expect(page.getByRole('heading',{name:'My practice'})).toBeVisible();
 await page.reload();
 await expect(page.getByText('Dhaka · Asia/Dhaka')).toBeVisible();
 await expect(page.getByRole('button',{name:'Open daily record'})).toBeVisible();
 await page.getByRole('button',{name:'Import Vaishnava calendar'}).click();
 await dialog.getByLabel('iCalendar file').setInputFiles({name:'2027.ics',mimeType:'text/calendar',buffer:Buffer.from(
  'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270101\r\nSUMMARY:Sample 2027 Festival\r\nEND:VEVENT\r\nEND:VCALENDAR'
 )});
 await dialog.getByRole('button',{name:'Import calendar',exact:true}).click();
 await expect(page.locator('.day-cell').filter({hasText:'Sample 2027 Festival'})).toBeVisible();
 await page.getByRole('button',{name:'Previous month'}).click();
 await expect(page.locator('.day-cell').filter({hasText:'Break fast'})).toBeVisible();
 await page.getByRole('button',{name:'Next month'}).click();
 await expect(page.locator('.day-cell').filter({hasText:'Sample 2027 Festival'})).toBeVisible();
});

test('selecting Dhaka loads both published years without uploading a file',async({page})=>{
 await page.route('**/api/vaishnava-calendar?city=dhaka',route=>route.fulfill({json:{
  city:'Dhaka',zone:'Asia/Dhaka',years:[
   {year:2026,events:[{date:'2026-12-17',title:'Dhaka 2026 Observance',category:'Festival'}]},
   {year:2027,events:[{date:'2027-01-01',title:'Dhaka 2027 Observance',category:'Festival'}]},
  ],
 }}));
 await open(page,'calendar');
 await page.getByLabel('Vaishnava calendar city').selectOption('dhaka');
 await expect(page.getByText('Dhaka · Asia/Dhaka')).toBeVisible();
 await expect(page.locator('.day-cell').filter({hasText:'Dhaka 2026 Observance'})).toBeVisible();
 await page.getByRole('button',{name:'Next month'}).click();
 await expect(page.locator('.day-cell').filter({hasText:'Dhaka 2027 Observance'})).toBeVisible();
 await page.reload();
 await expect(page.getByLabel('Vaishnava calendar city')).toHaveValue('dhaka');
});

test('library tabs and search have specific empty states and keep books available',async({page})=>{
 await open(page,'library');
 await page.getByRole('searchbox',{name:'Search books'}).fill('unmatched title');
 await expect(page.getByRole('heading',{name:'No books match your search'})).toBeVisible();
 await page.getByRole('searchbox',{name:'Search books'}).clear();
 await page.getByRole('button',{name:'Completed',exact:true}).click();
 await expect(page.getByRole('heading',{name:'No completed books yet'})).toBeVisible();
 await page.getByRole('button',{name:'My library',exact:true}).click();
 await page.getByRole('button',{name:'Bhagavad-gita',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Bhagavad-gita'})).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('reduced motion applies the dark dashboard palette without inherited color transitions',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await open(page,'settings');
 await page.getByRole('button',{name:'Appearance',exact:true}).click();
 await page.getByRole('combobox',{name:'Theme',exact:true}).selectOption('Divine Night');
 await page.getByRole('button',{name:'Save preferences'}).click();
 await page.getByRole('link',{name:'Home',exact:true}).click();
 const heading=page.getByRole('heading',{name:'Today’s Sadhana',exact:true});
 await expect(heading).toHaveCSS('transition-property','none');
 await expect(heading).toHaveCSS('color','rgb(237, 241, 235)');
});

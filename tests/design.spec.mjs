import { expect } from '@playwright/test';
import { mockSignedInWorkspace, test } from './workspace-fixture.mjs';

async function open(page,route) {
 await page.goto('/#'+route);
 await expect(page.locator('main')).toHaveAttribute('aria-busy','false');
}

test('mobile Home logs Japa, Arati, reading and Seva and shows the result in Daily Sadhana',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await open(page,'home');
 expect(await page.getByRole('heading',{name:'Daily progress'}).evaluate(node=>node.getBoundingClientRect().bottom<window.innerHeight)).toBe(true);
 await page.getByRole('button',{name:'Add a round',exact:true}).click();
 await page.getByRole('button',{name:'Mark Arati',exact:true}).click();
 await page.getByRole('dialog',{name:'Mangal Arati'}).getByRole('button',{name:'At home',exact:true}).click();
 await page.getByRole('button',{name:'Log reading',exact:true}).click();
 await page.getByRole('dialog',{name:'Log reading'}).getByRole('button',{name:'20 min',exact:true}).click();
 await page.getByRole('button',{name:'Add seva',exact:true}).click();
 await page.getByRole('dialog',{name:'Add seva'}).getByRole('button',{name:'15 min',exact:true}).click();
 await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('link',{name:'Sadhana',exact:true}).click();
 const list=page.locator('.practice-list');
 await expect(list.getByRole('button',{name:/Japa chanting/})).toContainText('1 / 16');
 await expect(list.getByRole('button',{name:/Mangal Arati/})).toContainText('Attended at home');
 await expect(list.getByRole('button',{name:/Grantha Adhyayan/})).toContainText('20 / 20 min');
 await expect(list.getByRole('button',{name:/Devotional service/})).toContainText('15 min');
 await page.reload();
 await expect(list.getByRole('button',{name:/Devotional service/})).toContainText('15 min');
});

test('student Home links to academic work and Study Focus offers a safe return',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 await page.clock.setFixedTime(new Date('2026-12-17T02:00:00Z'));
 await mockSignedInWorkspace(context,{
  'prefs:main':{name:'Mira',profile:'Student Devotee',onboarded:true},
  'timetable:literature':{title:'Literature seminar',weekday:'4',time:'10:00',duration:50},
  'assignments:essay':{title:'Essay outline',date:'2026-12-18',status:'To do'},
  'exams:literature':{title:'Literature exam',date:'2026-12-20'},
 });
 await open(page,'home');
 const overview=page.locator('.student-overview');
 await expect(overview).toContainText('Literature seminar');
 await expect(overview).toContainText('Literature exam');
 await page.getByRole('button',{name:'Academic tasks',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Assignments',exact:true})).toBeVisible();
 await expect(page.getByText('Essay outline')).toBeVisible();
 await page.getByRole('button',{name:'Back to Study Hub'}).click();
 await expect(page.getByRole('button',{name:'Class timetable',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Start study focus'}).click();
 await page.getByRole('button',{name:'Start session',exact:true}).click();
 await expect(page.getByRole('navigation',{name:'Mobile navigation'})).toBeHidden();
 await page.getByRole('button',{name:'Back to Home'}).click();
 await expect(page.getByRole('navigation',{name:'Mobile navigation'})).toBeVisible();
 await page.getByRole('button',{name:'Study focus',exact:true}).click();
 await expect(page.getByRole('button',{name:'Pause',exact:true})).toBeVisible();
});

test('mobile Home preserves saved dashboard widget order and visibility',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 await mockSignedInWorkspace(context,{'prefs:main':{widgets:['verse','timeline','activities']}});
 await open(page,'home');
 const widgets=page.locator('.dashboard-later > section');
 await expect(widgets).toHaveCount(3);
 await expect(widgets.nth(0)).toContainText('Verse of the day');
 await expect(widgets.nth(1)).toContainText('Upcoming routine');
 await expect(widgets.nth(2)).toContainText('Today’s Sadhana');
});

test('mobile notifications open in a sheet and keep reminder controls easy to reach',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 await page.clock.setFixedTime(new Date('2026-12-18T04:00:00Z'));
 await mockSignedInWorkspace(context,{
  'prefs:main':{zone:'Asia/Dhaka',quietFrom:'09:00',quietTo:'11:00'},
  'reminder:chanting':{title:'Morning japa',date:'2026-12-18',time:'07:00',category:'Japa',repeat:'Daily'},
 });
 await open(page,'home');
 const bell=page.getByRole('button',{name:'Notifications',exact:true});
 const popup=page.getByRole('dialog',{name:'Notifications'});
 await expect(bell.locator('i')).toHaveText('1');
 await bell.click();
 await expect(popup.getByRole('heading',{name:'Notifications'})).toBeFocused();
 expect(await popup.evaluate(el=>Math.round(el.getBoundingClientRect().bottom))).toBe(844);
 await page.keyboard.press('Escape');
 await expect(bell).toBeFocused();
 await bell.click();
 await expect(popup.getByText('Morning japa')).toBeVisible();
 await popup.getByRole('button',{name:'Snooze 10 min'}).click();
 await expect(popup.getByText('Morning japa')).toHaveCount(0);
 await popup.getByRole('button',{name:'View all notifications'}).click();
 await page.getByRole('button',{name:'Reminders',exact:true}).click();
 await expect(page.getByText('Morning japa')).toBeVisible();
 await page.getByRole('button',{name:'Add reminder'}).click();
 await expect(page.getByRole('dialog',{name:'Schedule a reminder'})).toBeVisible();
 await page.getByRole('button',{name:'Close',exact:true}).click();
 const notificationViews=page.getByRole('group',{name:'Notification views'});
 await notificationViews.getByRole('button',{name:'Settings',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Browser alerts'})).toBeVisible();
 await page.getByLabel('From',{exact:true}).fill('22:00');
 await page.getByRole('button',{name:'Save quiet hours'}).click();
 await expect(page.getByText('Quiet hours saved.')).toBeVisible();
 await page.reload();
 await notificationViews.getByRole('button',{name:'Settings',exact:true}).click();
 await expect(page.getByLabel('From',{exact:true})).toHaveValue('22:00');
});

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
 await page.clock.setFixedTime(new Date('2026-12-17T06:00:00Z'));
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

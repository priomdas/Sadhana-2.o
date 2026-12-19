import { expect } from '@playwright/test';
import { mockSignedInWorkspace, test } from './workspace-fixture.mjs';

test('one daily progress indicator, a compact student panel and devotional analysis',async({page,context})=>{
 await page.setViewportSize({width:390,height:844});
 await page.clock.setFixedTime(new Date('2026-12-19T06:00:00Z'));
 await mockSignedInWorkspace(context,{
  'prefs:main':{interfaceMode:'advanced',profile:'Student Devotee',modules:{study:true},zone:'Asia/Dhaka'},
  'day:2026-12-19':{arati:'Attended'},
  'round:first':{date:'2026-12-19',count:7,time:'05:00'},
 });
 await page.goto('/');
 await expect(page.locator('.goal-count')).toContainText('33%');
 await expect(page.locator('.student-overview progress').first()).toBeVisible();
 await expect(page.locator('.student-overview .mini-ring')).toHaveCount(0);
 expect(await page.locator('.tool-links button').count()).toBeLessThanOrEqual(6);
 await page.locator('.mobile-nav a[href="#analysis"]').click();
 await expect(page.locator('.period-totals')).toContainText('1 attended · 1 of 7 recorded');
 await page.locator('.analysis-tabs a[href="#analytics"]').click();
 const metric=page.getByRole('combobox',{name:'Chart metric'});
 await expect(metric).toHaveValue('count');
 await metric.selectOption('study');
 await expect(metric).toHaveValue('study');
 await page.locator('.analysis-tabs a[href="#journey"]').click();
 await expect(page.getByRole('heading',{name:'My Bhakti Journey'})).toBeVisible();
});

for(const mode of ['simple','advanced'])test(mode+' Bengali navigation stays readable while scrolling and rotating',async({page,context})=>{
 await mockSignedInWorkspace(context,{'prefs:main':{interfaceMode:mode,profile:'Student Devotee',language:'bn',largeText:true,modules:{study:true}}});
 await page.setViewportSize({width:320,height:700});
 await page.goto('/');
 const nav=page.locator('.mobile-nav');
 await expect(nav.locator('a')).toHaveText(mode==='simple'?['সাধনা','হিসাব','পড়াশোনা','পঞ্জিকা','আমার']:['হোম','সাধনা','হিসাব','পড়াশোনা','আমার']);
 for(const [width,height] of [[320,700],[700,320]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>document.fonts.ready);
  await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
  await expect(nav).toBeInViewport();
  const geometry=await nav.evaluate(el=>({
   overflow:document.documentElement.scrollWidth>innerWidth,
   links:[...el.querySelectorAll('a')].every(a=>a.scrollWidth<=a.clientWidth+1&&a.offsetHeight>=44),
   bottom:Math.abs(el.getBoundingClientRect().bottom-innerHeight)
  }));
  expect(geometry.overflow).toBe(false);
  expect(geometry.links).toBe(true);
  expect(geometry.bottom).toBeLessThanOrEqual(8);
 }
});

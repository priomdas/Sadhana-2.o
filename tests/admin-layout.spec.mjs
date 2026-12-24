import {expect,test} from '@playwright/test'
import {mockSignedInWorkspace} from './workspace-fixture.mjs'
test('administration layout and announcement preview',async({page,context})=>{
 await mockSignedInWorkspace(context)
 const people=['Ananda Das','Radha Devi','Madhav Das'].map((name,i)=>({id:'u'+i,name,email:(i===1?'a-long-account-for-mobile-screens':'member'+i)+'@example.test',roles:i===2?['admin','mentor']:[]}))
 await page.route('**/api/connected',route=>{
  const {action}=route.request().postDataJSON()
  return route.fulfill({json:action==='admin-view'?{users:3,groups:1,reports:[],audit:[{activity:'mentor-practice-report',created_at:'2026-12-23T04:45:00Z'}]}:action==='member-directory'?people:action==='notifications'?{items:[],unread:0}:{roles:['super_admin'],groups:[{published:true,id:'g',category:'Temple',title:'Vrindavan'}],mentors:[],links:[]}})
 })
 await page.route('**/api/push',route=>{expect(route.request().postDataJSON().action).toBe('preview');return route.fulfill({json:{count:3}})})
 await page.goto('/#admin')
 await expect(page.getByText('Radha Devi')).toBeVisible()
 const form=page.locator('.admin-compose')
 await page.locator('.admin-fold summary').first().click()
 await form.locator('[name=title]').fill('Ekadashi reminder')
 await form.locator('textarea').fill('Hare Krishna! Please check the calendar for local timings.')
 await form.locator('[name=audience]').selectOption('members')
 await form.locator('[name=expires]').fill('2027-01-10T16:00')
 for(const width of [1366,768,390,320]){
  await page.setViewportSize({width,height:900})
  await page.evaluate(()=>{document.activeElement.blur();window.scrollTo({top:0,behavior:'instant'})})
  await page.screenshot({path:'android/build/admin-'+width+'.png',animations:'disabled'})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  expect(await page.locator('.admin-space').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
 }
 await form.getByText('Preview').click()
 await expect(page.getByRole('dialog').getByText('Confirm broadcast')).toBeVisible()
 await page.keyboard.press('Escape')
 await page.locator('.admin-fold summary').first().click()
 await page.locator('.admin-fold summary').last().click()
 await expect(page.locator('.admin-events time')).toBeVisible()
})

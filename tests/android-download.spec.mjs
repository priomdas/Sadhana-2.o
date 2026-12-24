import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {mockSignedInWorkspace} from './workspace-fixture.mjs'

const release=JSON.parse(readFileSync('public/android/stable.json','utf8'))
test('public download follows the stable Android release without signing in',async({page})=>{
 await page.setViewportSize({width:320,height:800})
 await page.route('**/api/auth',r=>r.fulfill({json:{configured:true,googleEnabled:true,user:null}}))
 for(const path of ['/','/welcome']){
  await page.goto(path)
  const link=page.getByRole('link',{name:'Download our Android app'})
  await expect(link).toBeVisible()
  await link.click()
  await expect(page.getByRole('link',{name:'Download Android APK'})).toHaveAttribute('href',release.url)
  await expect(page.getByText('Version '+release.versionName+' · '+release.versionCode)).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
 }
})
for(const [interfaceMode,language,width] of [['simple','bn',320],['advanced','hi',1280]])test('Android download entry in '+interfaceMode,async({page,context})=>{
 await mockSignedInWorkspace(context,{'prefs:main':{name:'Mira',interfaceMode,language}})
 await page.setViewportSize({width,height:820})
 await page.goto('/#me')
 const row=page.locator('.hub-row.android-download')
 await expect(row).toBeVisible()
 await expect(row).toHaveAttribute('href','/download')
 if(width>1000)await expect(page.locator('.sidebar-foot .android-download')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 await page.addInitScript(()=>{window.Native={installed:()=>''}})
 await page.reload()
 await expect(page.locator('.hub-group').first()).toBeVisible()
 await expect(page.locator('.android-download')).toHaveCount(0)
})

import {chromium} from '@playwright/test'
import {mockSignedInWorkspace} from '../../tests/workspace-fixture.mjs'
import {sample} from '../../tests/digital-fixture.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const phase=process.argv[2]||'after',out='qa/sadhana-4.0-native-experience/'+phase+'/'
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,recordVideo:{dir:out,size:{width:390,height:844}}})
 page.setDefaultTimeout(4500)
 const url='https://appassets.androidplatform.net/#'
 const go=async name=>{await page.evaluate(n=>location.hash=n,name);await page.waitForTimeout(420)}
 const shot=name=>page.screenshot({path:out+name+'.png'})
 await page.context().route('**/*',r=>{
  const f=new URL(r.request().url()).pathname.slice(1)||'index.html'
  return /^[\w.-]+$/.test(f)?r.fulfill({path:'android/build/'+phase+'-client/'+f}):r.abort()
 })
 await sample(page,{mode:'simple'})
 await page.addInitScript(()=>{
  window.stat={ticks:0,hits:0,bars:0}
  window.Native={supportsHaptics:()=>true,installed:()=>JSON.stringify({code:40013,name:'4.0.0'}),haptic:()=>window.stat.hits++,systemBars:()=>window.stat.bars++}
  const original=window.setInterval
  window.setInterval=(fn,delay,...args)=>original(delay===250?()=>{window.stat.ticks++;fn()}:fn,delay,...args)
 })
 await page.goto(url+'me/appearance')
 await page.locator('input[name=theme]').last().check()
 await page.waitForTimeout(350);await shot('appearance')
 await page.locator('input[name=theme]').first().check()
 await go('me/accessibility')
 if(phase==='after'){
  const h=page.getByRole('switch',{name:'Haptic feedback'})
  assert(!await h.isChecked());await h.check()
  await shot('accessibility')
 }
 await go('home')
 await page.locator('.v3-progress-rounds button').click()
 if(phase==='after')assert.equal(await page.evaluate(()=>window.stat.hits),1)
 await page.locator('.v3-japa-actions button').last().click()
 const field=page.locator('dialog input[type=number]').first()
 await field.fill('3')
 await page.keyboard.press('Escape')
 if(phase==='after'){
  await page.getByText('Keep editing').click()
  assert.equal(await field.inputValue(),'3')
  await page.keyboard.press('Escape')
  await page.getByRole('button',{name:'Discard changes'}).click()
 }
 await go('digital');await page.locator('.dw-plot').waitFor()
 await page.locator('.dw-plot').scrollIntoViewIfNeeded();await shot('usage')
 await go('analysis');await shot('analysis')
 await go('focus')
 await page.locator('.timer-dial').waitFor()
 const a=await page.evaluate(()=>window.stat.ticks)
 await page.waitForTimeout(3100)
 const data=await page.evaluate(()=>window.stat);data.ticks-=a
 console.log(phase,data)
 fs.writeFileSync(out+'idle.json',JSON.stringify(data))
 await page.emulateMedia({reducedMotion:'reduce'})
 await go('japa')
 assert.equal(await page.locator('.view-enter').evaluate(el=>el.getAnimations().length),0)
 await page.close()
 await page.video().saveAs(out+'walkthrough.webm')
 await page.video().delete()
}finally{await browser.close()}

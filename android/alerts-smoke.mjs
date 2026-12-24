import {chromium} from '@playwright/test'
import {mockSignedInWorkspace} from '../tests/workspace-fixture.mjs'
import {words} from '../src/gentle.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out='qa/sadhana-4.0-notifications/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const [language,width,theme] of [['en',390,'Vrindavan'],['bn',320,'Mayapur'],['hi',390,'Divine Night']]){
  const page=await browser.newPage({viewport:{width,height:850}})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>console.error(e.message))
  await page.context().route('**/*',r=>{
   const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
   return /^[\w.-]+$/.test(name)?r.fulfill({path:'android/build/client/'+name}):r.abort()
  })
  await mockSignedInWorkspace(page.context(),{'prefs:main':{name:'Mira',goal:9,language,theme,zone:'Asia/Dhaka',interfaceMode:'simple',profile:'Student Devotee',academicTracking:true}})
  await page.addInitScript(()=>{
   window.events=[]
   window.data={allowed:false,asked:false,disabled:[],firebase:true,history:{}}
   window.Native={installed:()=>JSON.stringify({code:40012,name:'4.0.0'}),alerts(id,user,op,json){
    window.events.push(op)
    if(op==='plan')window.plan=JSON.parse(json)
    if(op==='permission')window.data.asked=true
    if(op==='read')window.data.history.a.read=true
    setTimeout(()=>window.alertReply(id,structuredClone(window.data)),5)
   }}
  })
  await page.goto('https://appassets.androidplatform.net/#notifications')
  try{
   await page.locator('.notifications-page .tabs').first().locator('button').nth(2).click()
   const panel=page.locator('.gentle-panel').first()
   await panel.locator('input[type=checkbox]').first().check()
   await panel.locator('button.primary').click()
   await page.waitForFunction(()=>window.data.asked)
   await panel.locator('button.primary').waitFor({state:'hidden'})
   await page.evaluate(()=>{window.data.allowed=true;window.dispatchEvent(new Event('alerts-change'))})
   await panel.locator('button.secondary').nth(1).click()
   await page.waitForFunction(()=>window.events.includes('test')&&window.plan?.events.some(e=>e.cat==='japa'))
   assert.equal(await page.evaluate(()=>window.events.filter(x=>x==='permission').length),1)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   await page.screenshot({path:out+language+'.png',fullPage:true})
   await page.evaluate(()=>{
    window.data.history.a={key:'a',at:Date.now(),cat:'japa',text:'Japa',route:'japa',read:false}
    window.dispatchEvent(new Event('alerts-change'))
   })
   await page.locator('.notifications-page .tabs').first().locator('button').first().click()
   await page.locator('.notification-row .notification-title').first().click()
   await page.waitForFunction(()=>location.hash==='#japa')
   console.log(language,words(language).japa,'permission, plan, test and action OK')
  }catch(e){console.error(await page.evaluate(()=>[window.events.slice(-15),window.plan?.events?.length]));console.error((await page.locator('body').innerText()).slice(-420));throw e}
  await page.close()
 }
}finally{await browser.close()}

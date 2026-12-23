import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
import {mockSignedInWorkspace} from '../tests/workspace-fixture.mjs'
import fs from 'node:fs'
const out='qa/sadhana-4.0-updater/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const language of ['en','bn','hi']){
 const page=await browser.newPage({viewport:{width:language==='hi'?320:390,height:820}})
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>console.error(e.message))
 await page.context().route('**/*',r=>{
 const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
 return /^[\w.-]+$/.test(name)?r.fulfill({path:'android/build/client/'+name}):r.abort()
 })
 await mockSignedInWorkspace(page.context(),{'prefs:main':{name:'Mira',zone:'Asia/Dhaka',interfaceMode:'simple',language}})
 await page.addInitScript(r=>{
  window.testRelease=r;window.Native={installed:()=>JSON.stringify({code:40009,name:'4.0.0',channel:'internal'}),update(cmd){
   window.command=cmd
   queueMicrotask(()=>window.onUpdate({state:({auto:'available',check:'available',download:'downloading',cancel:'cancelled',install:'permission',settings:'denied'})[cmd],last:Date.now(),release:r,bytes:1000000}))
  }}
 },{...JSON.parse(fs.readFileSync('android/build/internal-40010.json')),offlineDemo:true})
 await page.goto('https://appassets.androidplatform.net/#me/help')
 const d=page.locator('.android-update')
 try{
 await d.waitFor()
 assert(await d.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 await page.screenshot({path:out+language+'.png'})
 await d.locator('.update-body .secondary').last().click()
 await page.locator('.update-panel .secondary').click()
 await d.locator('.primary').click()
 await d.locator('progress').waitFor()
 await d.locator('.update-body .secondary').first().click()
 await page.waitForFunction(()=>window.command==='cancel')
 await page.evaluate(()=>window.onUpdate({state:'ready',release:window.testRelease}))
 await d.locator('.primary').click()
 await page.waitForFunction(()=>window.command==='install')
 await d.locator('.primary').click()
 await page.waitForFunction(()=>window.command==='settings')
 await page.evaluate(()=>window.onUpdate({state:'denied',release:window.testRelease}))
 await d.waitFor()
 await page.evaluate(()=>{window.onUpdate({state:'current',last:Date.now()})})
 await d.waitFor({state:'hidden'})
 await page.evaluate(()=>window.onUpdate({state:'error'}))
 await page.locator('.update-panel [role=status]').waitFor()
 console.log(language,'update UI OK')
 }catch(e){console.error((await page.locator('body').innerText()).slice(-600));throw e}
 await page.close()
 }
}finally{await browser.close()}

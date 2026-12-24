import {chromium} from '@playwright/test'
import {mockSignedInWorkspace} from '../../tests/workspace-fixture.mjs'
import fs from 'node:fs'
const phase=process.argv[2]||'after',out='qa/sadhana-4.0-native-experience/'+phase+'/'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
for(const [mode,language,width,theme] of [['advanced','en',390,'Vrindavan'],['simple','en',390,'Mayapur'],['simple','bn',320,'Divine Night']]){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:true,isMobile:true})
 page.setDefaultTimeout(6000)
 const name=mode+'-'+language
 const shot=k=>page.screenshot({path:out+name+'-'+k+'.png'})
 await page.context().route('**/*',r=>{
  const f=new URL(r.request().url()).pathname.slice(1)||'index.html'
  return /^[\w.-]+$/.test(f)?r.fulfill({path:'android/build/'+phase+'-client/'+f}):r.abort()
 })
 await mockSignedInWorkspace(page.context(),{'prefs:main':{name:'Mira',goal:2,language,theme,zone:'Asia/Dhaka',interfaceMode:mode,profile:'Student Devotee',academicTracking:true}})
 await page.addInitScript(()=>{window.hits=[];window.Native={haptic:()=>window.hits.push('tap'),installed:()=>JSON.stringify({code:40013,name:'4.0.0'})}})
 page.on('pageerror',e=>console.log(name,e.message))
 await page.goto('https://appassets.androidplatform.net/#home')
 await page.locator('.view-enter').waitFor()
 const ready=await page.evaluate(()=>performance.now())
 await page.waitForTimeout(420)
 await shot('home')
 const route=async k=>{await page.evaluate(k=>location.hash=k,k);await page.waitForTimeout(550);await shot(k)}
 if(mode==='advanced'){
  const start=await page.evaluate(()=>{location.hash='japa';return performance.now()})
  const tap=page.locator('.japa-count-button')
  await tap.waitFor()
  const nav=await page.evaluate(()=>performance.now())-start
  await tap.scrollIntoViewIfNeeded();await page.waitForTimeout(450);await shot('japa')
  const perf=await page.evaluate(async()=>{
   const times=[],b=document.querySelector('.japa-count-button')
   const t=performance.now()
   for(let i=0;i<108;i++){
    const a=performance.now();b.click();await new Promise(requestAnimationFrame);times.push(performance.now()-a)
   }
   return {total:performance.now()-t,p95:times.sort((a,b)=>a-b)[102],beads:document.querySelector('.japa-counter-value strong').textContent,heap:performance.memory?.usedJSHeapSize}
  })
  console.log(name,{ready,nav,...perf});fs.writeFileSync(out+'measure.json',JSON.stringify({ready,nav,...perf},null,2))
  await shot('round')
  for(const k of ['analysis','digital','notifications','focus'])await route(k)
 }else if(language==='en'){
  const add=page.locator('.v3-japa-actions .primary')
  await add.click();await add.click();await page.waitForTimeout(300);await shot('goal')
  await page.locator('.v3-japa-actions button').last().click();await page.waitForTimeout(350);await shot('sheet');await page.keyboard.press('Escape')
  await route('academic')
 }
 await page.close()
}
}finally{await browser.close()}

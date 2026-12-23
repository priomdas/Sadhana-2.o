import {chromium} from '@playwright/test'
import {mockSignedInWorkspace} from '../tests/workspace-fixture.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const mode of ['simple','advanced']){
 const page=await browser.newPage({viewport:{width:390,height:844}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.context().route('**/*',r=>{
 const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
 return /^[\w.-]+$/.test(name)?r.fulfill({path:'android/build/client/'+name}):r.abort()
 })
 await mockSignedInWorkspace(page.context(),{'prefs:main':{name:'Mira',interfaceMode:mode,zone:'Asia/Dhaka',profile:'Student Devotee',academicTracking:true}})
 await page.goto('https://appassets.androidplatform.net/#'+(mode==='simple'?'analysis':'analytics'))
 try{
 await page.locator('.smart-open').first().click({timeout:7000})
 await page.locator('.sr-preview').waitFor({timeout:4000})
 assert.deepEqual(errors,[])
 console.log(mode,'report OK')
 }catch(e){console.log(errors,(await page.locator('body').innerText()).slice(0,160));throw e}
 }
}finally{await browser.close()}

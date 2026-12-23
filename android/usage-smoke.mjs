import {chromium,expect} from '@playwright/test'
import {sample,date} from '../tests/digital-fixture.mjs'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const language of ['en','bn','hi']){
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(6000)
 await page.context().route('**/*',r=>{
 const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
 return /^[\w.-]+$/.test(name)?r.fulfill({path:'android/build/client/'+name}):r.abort()
 })
 const state=await sample(page,{connected:false,language,width:320})
 await page.addInitScript(day=>{
 const status={tracking:false,access:false,supported:true,count:0,send:false,details:false,today:day}
 window.SadhanaNative={usage:async(_,op,args)=>{
  if(op==='grant')status.access=true
  if(op==='return'&&status.access){status.tracking=true;status.count=1}
  if(op==='days')return {rows:[{date:day,metrics:{screen:90,complete:false},zone:'Asia/Dhaka',hours:[20],apps:[{id:'org.reader',name:'Reader',minutes:45},...['com.google.android.youtube','com.instagram.android','com.facebook.katana',...Array.from({length:20},(_,i)=>'org.example'+i)].map(id=>({id,name:id,minutes:1}))]}]}
  if(op==='icons')return Object.fromEntries(args.ids.filter(id=>id!=='org.reader').map(id=>[id,'/app-icon-192.png']))
  return {...status}
 }}
 window.revoke=()=>{status.access=false;status.tracking=false;window.dispatchEvent(new Event('usage-resume'))}
 },date)
 await page.goto('https://appassets.androidplatform.net/#digital')
 await page.locator('.dw-native .primary').click()
 await expect(page.locator('.dw-apps')).toContainText('Reader')
 for(const label of ['YouTube','Instagram','Facebook'])await expect(page.locator('.dw-apps')).toContainText(label)
 await expect(page.locator('.dw-apps img')).toHaveCount(23)
 await expect(page.locator('.dw-initial')).toHaveText('R')
 await page.locator('.dw-select .tabs button').first().click()
 await page.locator('.dw-hours').waitFor({state:'attached'})
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Overflow')
 await page.evaluate(()=>window.revoke())
 await page.locator('.dw-native .primary').waitFor()
 if(state.syncing||errors.length)throw Error(errors.join(','))
 console.log(language,'usage UI OK')
 await page.close()
 }
}finally{await browser.close()}

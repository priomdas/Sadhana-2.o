import {chromium} from '@playwright/test'
import fs from 'node:fs'
const release=JSON.parse(fs.readFileSync('public/android/stable.json'))
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [320,1440]){
 const page=await browser.newPage({viewport:{width,height:900}})
 await page.goto((process.env.SADHANA_TEST_URL||'http://127.0.0.1:3386')+'/download')
 if(release.url){
  assert.equal(await page.locator('a[href$=".apk"]').getAttribute('href',{timeout:4000}),release.url)
  await page.locator('details summary').click()
  assert.equal(await page.locator('code').innerText(),release.sha256)
 }else{
 await page.getByText('Public release coming soon').waitFor({timeout:4000})
 assert.equal(await page.locator('a[href$=".apk"]').count(),0)
 }
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.screenshot({path:'android/build/web-'+width+'.png',fullPage:true})
 console.log(width,'download page OK')
 }
}finally{await browser.close()}
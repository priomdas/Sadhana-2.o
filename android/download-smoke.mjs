import {chromium} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [320,1440]){
 const page=await browser.newPage({viewport:{width,height:900}})
 await page.goto('http://127.0.0.1:3386/download')
 await page.getByText('Public release coming soon').waitFor({timeout:4000})
 assert.equal(await page.locator('a[href$=".apk"]').count(),0)
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.screenshot({path:'qa/sadhana-4.0-updater/web-'+width+'.png',fullPage:true})
 console.log(width,'unpublished page OK')
 }
}finally{await browser.close()}
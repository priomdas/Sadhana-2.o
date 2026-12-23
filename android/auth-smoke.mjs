import {chromium} from '@playwright/test'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const scenario of ['retry','dns','timeout']){
 const page=await browser.newPage({viewport:{width:360,height:810}})
 page.setDefaultTimeout(6000)
 await page.route('**/*',r=>{
 const name=new URL(r.request().url()).pathname.slice(1)||'index.html'
 return /^[\w.-]+$/.test(name)?r.fulfill({path:'android/build/client/'+name}):r.abort()
 })
 await page.addInitScript(mode=>{
 let count=0
 window.Native={request(id){
 if(++count<=(mode==='dns'?2:1))window.receive(id,0,mode==='timeout'?'TIMEOUT':'DNS')
 else window.receive(id,200,JSON.stringify({configured:true,user:null,googleEnabled:true}))
 }}
 },scenario)
 await page.goto('https://appassets.androidplatform.net/')
 if(scenario==='dns'){
 await page.getByText(/DNS/).waitFor()
 await page.getByRole('button',{name:'Try again'}).click()
 }
 await page.locator('input[type=password]').first().waitFor()
 console.log(scenario,'OK')
 }
}finally{await browser.close()}

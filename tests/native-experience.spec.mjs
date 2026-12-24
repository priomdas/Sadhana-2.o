import {test,expect} from '@playwright/test'
import {mockSignedInWorkspace} from './workspace-fixture.mjs'

const setup=async(page,native=true)=>{
 await page.setViewportSize({width:360,height:740})
 if(native)await page.addInitScript(()=>{
  window.pulses=0
  window.Native={installed:()=>'',supportsHaptics:()=>true,haptic:()=>window.pulses++}
 })
 await mockSignedInWorkspace(page.context(),{'prefs:main':{name:'Mira',zone:'Asia/Dhaka',goal:1,interfaceMode:'simple'}})
}
test('device feedback is opt-in and one gesture records a single round',async({page})=>{
 await setup(page)
 await page.goto('/#me/accessibility')
 const toggle=page.getByRole('switch',{name:'Haptic feedback'})
 await expect(toggle).not.toBeChecked()
 await toggle.check()
 await page.evaluate(()=>location.hash='home')
 const add=page.locator('.v3-progress-rounds button')
 await add.click()
 await expect(page.locator('.toast[data-goal=true]')).toBeVisible()
 expect(await page.evaluate(()=>window.pulses)).toBe(1)
 await add.click()
 await expect(page.locator('.v3-progress-rounds strong')).toContainText('2 / 1')
 expect(await page.evaluate(()=>window.pulses)).toBe(2)
})
test('web hides haptics, protects a draft and respects reduced motion',async({page})=>{
 await setup(page,false)
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/#me/accessibility')
 await expect(page.getByText('Comfortable reading size')).toBeVisible()
 await expect(page.getByText('Haptic feedback')).toHaveCount(0)
 await page.evaluate(()=>location.hash='home')
 await page.locator('.v3-japa-actions button').last().click()
 const field=page.locator('dialog input[type=number]').first()
 await field.fill('5')
 await page.keyboard.press('Escape')
 await page.getByText('Keep editing').click()
 await expect(field).toHaveValue('5')
 await expect(field).toBeFocused()
 expect(await page.locator('dialog').evaluate(d=>d.getAnimations().length)).toBe(0)
 await page.keyboard.press('Escape')
 await page.getByRole('button',{name:'Discard changes'}).click()
 await expect(page.locator('dialog')).toHaveCount(0)
})
test('pull sync uses the existing workspace request, ignores controls and offline shows no success',async({page,context})=>{
 await setup(page)
 let gets=0
 page.on('request',r=>{if(r.url().endsWith('/api/workspace')&&r.method()==='GET')gets++})
 await page.goto('/#home')
 await expect(page.locator('.v3-progress')).toBeVisible()
 const pull=selector=>page.evaluate(selector=>{
  const el=document.querySelector(selector)
  for(const [type,y] of [['touchstart',90],['touchmove',215],['touchend',215]]){
   const event=new Event(type,{bubbles:true})
   Object.defineProperty(event,'touches',{value:type==='touchend'?[]:[{clientX:70,clientY:y}]})
   el.dispatchEvent(event)
  }
 },selector)
 const before=gets
 await pull('.v3-progress button')
 await pull('.v3-progress')
 await expect(page.locator('.pull-status')).toHaveText('Synced')
 expect(gets).toBe(before+1)
 await context.setOffline(true)
 await pull('.v3-progress')
 await expect(page.locator('.pull-status')).toContainText('Offline')
})

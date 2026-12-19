import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages=[['/privacy','Privacy Policy'],['/terms','Terms of Service']];
test('public pages serve readable HTML without an account or JavaScript',async({request})=>{
 for(const [path,title] of [...pages,['/welcome','Your Daily']]){
  const response=await request.get(path,{maxRedirects:0});
  expect(response.status()).toBe(200);
  const html=await response.text();
  expect(html).toContain(title);
  if(path!=='/welcome')expect(html).toContain('mailto:priomkantidas22@gmail.com');
  expect(html).toContain('href="/privacy"');
  expect(html).toContain('href="/terms"');
  expect(html).not.toContain('id="main-content"');
 }
});
for(const width of [320,390,1440]){
 test('anonymous policy navigation at '+width+'px',async({page})=>{
  await page.setViewportSize({width,height:880});
  const auth=[];
  await page.route('**/api/auth',route=>{
   auth.push(route.request().method());
   return route.fulfill({json:{configured:true,user:null,googleEnabled:true}});
  });
  for(const path of ['/welcome','/privacy','/terms','/']){
   await page.goto(path);
   if(path==='/')await expect(page.getByRole('button',{name:'Continue with Google'})).toBeVisible();
   else expect(auth).toEqual([]);
   await page.evaluate(()=>document.fonts.ready);
   for(const [target,name] of pages)await expect(page.getByRole('navigation',{name:'About and policies'}).getByRole('link',{name,exact:true})).toHaveAttribute('href',target);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   if(process.env.SADHANA_PUBLIC_SHOTS)await page.screenshot({path:process.env.SADHANA_PUBLIC_SHOTS+'/'+width+'-'+(path.slice(1)||'login')+'.jpg',quality:86});
   if(path==='/privacy'||path==='/terms'){
    const first=page.getByRole('navigation',{name:'Contents'}).getByRole('link').first();
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('article h2').first()).toBeFocused();
    const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(scan.violations.map(v=>[v.id,v.nodes[0].target])).toEqual([]);
   }
  }
  await page.getByRole('link',{name:'Privacy Policy'}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Privacy Policy');
  await page.getByRole('link',{name:'Terms of Service'}).click();
  await expect(page.getByRole('heading',{level:1})).toHaveText('Terms of Service');
 });
}

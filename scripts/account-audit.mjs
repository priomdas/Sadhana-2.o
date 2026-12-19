import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockSignedInWorkspace } from '../tests/workspace-fixture.mjs';

const output='qa/sadhana-3.2-account-refinement';
const baseURL=process.argv[2]||'http://127.0.0.1:3277';
const date='2026-12-19';
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser=await chromium.launch(process.platform==='win32'&&existsSync(chrome)?{channel:'chrome'}:{});
const checks=[];
const stage=process.argv[3]||'after';

await mkdir(output+'/'+stage,{recursive:true});
try {
for(const [width,language,theme,roles,mode,largeText] of [
 [390,'en','Vrindavan',[],'simple',false],[320,'bn','Mayapur',['mentor'],'simple',true],
 [360,'hi','Divine Night',['admin'],'advanced',true],[375,'en','Mayapur',[],'advanced',false],
 [412,'bn','Vrindavan',['super_admin'],'simple',false],[430,'en','Divine Night',[],'simple',false],
 [768,'hi','Mayapur',[],'simple',false],[1440,'en','Vrindavan',['mentor','admin','super_admin'],'advanced',false]
]){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
 await mockSignedInWorkspace(context,{'prefs:main':{name:'Mira Das',spiritual:'Madhavi Dasi',profile:width===390?'Household Devotee':'Student Devotee',interfaceMode:mode,language,theme,appearance:theme==='Divine Night'?'dark':'light',largeText,modules:{study:width!==390,planner:width!==390,journal:width!==390},onboarded:true}});
 await context.route('**/api/connected',r=>r.fulfill({json:{roles,items:[],groups:[],links:[],mentors:[]}}));
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 for(const section of ['',...(stage==='before'?['settings']:width===390||width===320?['experience','goals','features','manage','appearance','accessibility','activities','help','privacy','account-settings']:width===1440?['features','appearance']:[])]){
 const route=['privacy','account-settings','settings'].includes(section)?section:'me'+(section?'/'+section:'');
 await page.goto(baseURL+'/#'+route);
 await page.locator('main[aria-busy=false] h1').waitFor({timeout:9000});
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(250);
 const label=width+'-'+(section||'account');
 const scope=page.locator('main');
 const issues=await scope.evaluate(el=>Array.from(el.querySelectorAll('button,label,section,div')).filter(n=>n.offsetWidth&&n.scrollWidth>n.clientWidth+3).map(n=>n.className).slice(0,5));
 const scan=stage==='before'?{violations:[]}:await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
 const record={label,issues,errors,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),violations:scan.violations.map(v=>[v.id,v.nodes[0].target])};
 checks.push(record);
 if(issues.length||errors.length||record.overflow||record.violations.length)console.log(record);
 await page.screenshot({style:'.mobile-nav{position:absolute!important;top:calc(100% - 66px)!important;bottom:auto!important} .app-shell{position:relative}',path:output+'/'+stage+'/'+label+'.jpg',quality:87,fullPage:true,animations:'disabled'});
 if(!section)await page.locator(stage==='before'?'.v3-account-profile':'.hub-profile').screenshot({path:output+'/'+stage+'/'+width+'-profile.jpg'});
 }
 await context.close();
}
}finally{await writeFile(output+'/'+stage+'.json',JSON.stringify(checks,null,2));await browser.close()}

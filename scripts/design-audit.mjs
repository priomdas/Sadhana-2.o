import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fixtureUser, mockSignedInWorkspace } from '../tests/workspace-fixture.mjs';

const [label='review', base='http://127.0.0.1:3005'] = process.argv.slice(2);
const mobileRefinement=label==='mobile-refinement-v2';
const output = mobileRefinement?'qa/'+label:'qa/design-'+label;
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await chromium.launch(process.platform==='win32'&&existsSync(chrome)?{executablePath:chrome}:{});
const dimensions = {desktop:[1440,960],tablet:[820,1050],mobile:[390,844]};
const workspaceViews = [
  'home','daily','japa','focus','library','planner','journey','analytics','journal','achievements',
  'calendar','resources','seva','community','mentor','study','wellbeing','notifications','settings','admin',
];

async function view(page,route) {
  await page.goto(base+(route.startsWith('/')?route:'/#'+route));
  if(!route.startsWith('/')) {
    const current=workspaceViews.includes(route)?'[data-view="'+route+'"]':'';
    await page.locator('main[aria-busy="false"]'+current).waitFor();
  }
  await page.evaluate(()=>document.fonts.ready);
}

async function fixture(page,theme,profile,language='en') {
  await view(page,'home');
  await page.evaluate(({theme,profile,language,userId})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open('sadhana-v1',1);
    open.onsuccess=()=>{
      const db=open.result;
      const tx=db.transaction('workspaces','readwrite');
      const current=new Date();
      const today=current.toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'});
      const past=new Date(current.getTime()-86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'});
      const docs={
        'prefs:main':{name:'Mira',theme,profile,language,zone:'Asia/Dhaka',onboarded:true},
        ['day:'+today]:{target:16,arati:'Attended at home'},
        'round:today':{date:today,at:Date.now(),time:'07:15',count:8,period:'Morning'},
        'round:yesterday':{date:past,at:Date.now()-86400000,time:'07:25',count:16,period:'Morning'},
        'session:reading':{date:today,kind:'reading',minutes:12,ref:'gita',title:'Bhagavad-gita',page:24},
        'session:study':{date:today,kind:'study',minutes:42,title:'Literature review'},
        'calendar:reading':{date:today,title:'Reading circle',type:'Personal',time:'19:00'},
        'assignments:essay':{date:today,title:'Outline the literature review',status:'In progress',priority:'Normal'},
        'timetable:literature':{weekday:String(new Date(today+'T12:00:00Z').getUTCDay()),time:'18:30',duration:60,title:'Literature seminar'},
        'exams:literature':{date:new Date(current.getTime()+3*86400000).toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'}),title:'Literature review'},
        'journal:reflection':{date:today,title:'An unhurried morning',body:'Made a little time to read before the day began.',tags:'Reading'},
        ['wellbeing:'+today]:{water:4,wake:'06:00',bed:'22:15',mood:'Calm'},
      };
      tx.objectStore('workspaces').put({docs,pending:{},revisions:{},conflicts:{}},userId);
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onerror=()=>reject(tx.error);
    };
    open.onerror=()=>reject(open.error);
  }),{theme,profile,language,userId:fixtureUser.id});
  await page.reload();
  await page.locator('main[aria-busy="false"]').waitFor();
  await page.locator('html[data-theme="'+theme.toLowerCase().replaceAll(' ','-')+'"]').waitFor();
}

const results=[];
try {
  for(const [size,[width,height]] of Object.entries(dimensions)) {
    const context=await browser.newContext({viewport:{width,height},timezoneId:'Asia/Dhaka',locale:'en-US',reducedMotion:'reduce',serviceWorkers:'block'});
    await mockSignedInWorkspace(context);
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await mkdir(output+'/'+size,{recursive:true});
    async function capture(name) {
      const selectedAudit=process.env.SADHANA_AUDIT_VIEW;
      if(selectedAudit&&selectedAudit!==name)return;
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const bounds=await page.evaluate(()=>({
        viewport:document.documentElement.clientWidth,
        width:document.documentElement.scrollWidth,
        heading:document.querySelector('dialog[open] h2, main h1')?.textContent?.trim()||'',
      }));
      const accessibility=process.env.SADHANA_AXE==='1'?
        (await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()).violations
         .map(({id,nodes})=>({id,nodes:nodes.map(node=>({target:node.target,summary:node.failureSummary}))})):undefined;
      results.push({size,view:name,...bounds,errors:errors.splice(0),accessibility});
      await page.screenshot({path:output+'/'+size+'/'+name+'.jpg',type:'jpeg',quality:91,animations:'disabled'});
    }
    for(const route of [...workspaceViews,'/welcome','account','onboarding']) {
      await view(page,route);
      if(route==='onboarding')await page.locator('dialog[open]').waitFor();
      await capture(route.replace('/',''));
    }
    await view(page,'calendar');
    await page.getByRole('button',{name:'Add event',exact:true}).click();
    const form=page.getByRole('dialog',{name:'Calendar event'});
    await form.getByLabel('Title',{exact:true}).fill('Festival observance');
    await form.getByRole('combobox',{name:'Category'}).selectOption('Festival');
    await form.getByRole('button',{name:'Save',exact:true}).click();
    await form.getByRole('alert').waitFor();
    await capture('validation-error');
    if(size==='mobile') {
      await view(page,'home');
      await page.getByRole('button',{name:'More',exact:true}).click();
      await capture('mobile-menu');
      if(mobileRefinement){
        await page.keyboard.press('Escape');
        await page.getByRole('button',{name:'Log reading',exact:true}).click();
        await capture('quick-reading');
        await page.keyboard.press('Escape');
        await view(page,'focus');
        await page.getByRole('button',{name:'Start session',exact:true}).click();
        await capture('focus-active');
        await page.getByRole('button',{name:'Finish & save',exact:true}).click();
      }
    }
    let releaseAuth;
    const authWait=new Promise(resolve=>{releaseAuth=resolve;});
    await page.route('**/api/auth',async route=>{await authWait;await route.fallback();});
    await page.goto(base+'/?audit=loading#home',{waitUntil:'domcontentloaded'});
    await page.getByText('Opening workspace…',{exact:true}).waitFor();
    await capture('workspace-loading');
    releaseAuth();
    await page.locator('main[aria-busy="false"]').waitFor();
    await page.unroute('**/api/auth');
    await fixture(page,'Vrindavan','Student Devotee');
    for(const route of ['home','japa','study','analytics','calendar','journal']) {
      await view(page,route);
      await capture('recorded-'+route);
    }
    await view(page,'focus');
    await page.getByRole('button',{name:'Reading Focus',exact:true}).click();
    await capture('focus-reading');
    await page.getByRole('button',{name:'Study Focus',exact:true}).click();
    await page.getByRole('combobox',{name:'Timer mode'}).selectOption('Pomodoro');
    await capture('focus-pomodoro');
    await view(page,'journey');
    await page.getByRole('button',{name:'Start annual story'}).click();
    await capture('annual-story');
    await view(page,'study');
    await page.getByRole('button',{name:'Assignments',exact:true}).click();
    await page.getByRole('button',{name:'Add record',exact:true}).click();
    await capture('assignment-form');
    await fixture(page,'Divine Night','Student Devotee');
    for(const route of ['home','analytics','library','focus']) {
      await view(page,route);
      await capture('night-'+route);
    }
    await fixture(page,'Mayapur','Temple Devotee');
    await capture('mayapur-home');
    if(mobileRefinement&&size==='mobile'){
      for(const [language,theme] of [['bn','Mayapur'],['hi','Divine Night']]){
        await fixture(page,theme,'Student Devotee',language);
        await capture(language+'-home');
      }
      await page.route('**/api/auth',route=>route.fulfill({json:{configured:true,googleEnabled:true,user:null}}));
      await page.goto(base+'/?audit=signed-out#japa');
      await page.getByRole('heading',{name:'Sign in to Sadhana'}).waitFor();
      await capture('sign-in');
    }
    await context.close();
  }
  if(mobileRefinement){
    for(const width of [320,360,375,390,412,430]){
      const context=await browser.newContext({viewport:{width,height:844},timezoneId:'Asia/Dhaka',locale:'en-US',hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
      await mockSignedInWorkspace(context);
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const size='width-'+width;
      await mkdir(output+'/'+size,{recursive:true});
      await fixture(page,width===320?'Mayapur':'Vrindavan','Student Devotee');
      for(const route of ['home','daily','japa','study','focus']){
        await view(page,route);
        const bounds=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,width:document.documentElement.scrollWidth}));
        results.push({size,view:route,...bounds,errors:errors.splice(0)});
        await page.screenshot({path:output+'/'+size+'/'+route+'.jpg',type:'jpeg',quality:85,animations:'disabled'});
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await writeFile(output+'/results.json',JSON.stringify(results,null,2));
}
console.log(JSON.stringify({
  captures:results.length,
  issues:results.filter(item=>item.width>item.viewport||item.errors.length),
  accessibility:results.filter(item=>item.accessibility?.length).map(({size,view,accessibility})=>({size,view,rules:accessibility.map(rule=>rule.id)})),
},null,2));
if(process.env.SADHANA_STRICT_AUDIT==='1'&&results.some(item=>item.width>item.viewport||item.errors.length||item.accessibility?.length))process.exitCode=1;

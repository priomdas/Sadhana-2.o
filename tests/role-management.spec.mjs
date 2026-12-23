import { expect,test } from '@playwright/test';
import { mockSignedInWorkspace } from './workspace-fixture.mjs';

const member={id:'user-2',name:'Mira Das',email:'a-long-sadhana-account-name-for-small-screens@example.test',roles:['admin']};
const makeReport=(days,end='2026-12-16',recorded=true)=>{
 const rows=Array.from({length:days},(_,index)=>{
  const date=new Date(end+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+index-days+1);
  return {date:date.toISOString().slice(0,10),count:recorded?2:0,target:16,morning:recorded?2:0,
   chanting:0,reading:recorded?20:0,study:recorded?5:0,hearing:0,seva:0,recorded,
   aratiStatus:recorded?'Attended at home':null,rest:false};
 });
 return {from:rows[0].date,to:end,today:'2026-12-16',rows};
};

test('Super Admin can add a second role, open progress, and remove one role',async({page,context})=>{
 await mockSignedInWorkspace(context);
 const changes=[];
 await page.route('**/api/connected',async route=>{
  const {action,args}=route.request().postDataJSON();
  switch(action){
   case 'notifications': return route.fulfill({json:{items:[],unread:0}});
   case 'view': return route.fulfill({json:{role:'admin',roles:['super_admin'],groups:[],mentors:[],links:[]}});
   case 'admin-view': return route.fulfill({json:{users:2,groups:0,reports:[],audit:[]}});
   case 'member-directory': return route.fulfill({json:[member]});
   case 'admin-practice-report': return route.fulfill({json:makeReport(args.days,args.end)});
   default:
    changes.push({action,...args});
    return route.fulfill({json:{ok:true}});
  }
 });
 await page.goto('/#admin');
 await expect(page.getByText('Mira Das',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Grant Mentor'}).click();
 await expect(page.getByText('Admin · Mentor',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'View progress'}).click();
 const dialog=page.getByRole('dialog',{name:'Practice progress'});
 await expect(dialog.getByText('35 min',{exact:true})).toBeVisible();
 await page.setViewportSize({width:820,height:900});
 await dialog.getByRole('button',{name:'Monthly'}).click();
 await expect(dialog.getByText('150 min',{exact:true})).toBeVisible();
 await page.setViewportSize({width:360,height:800});
 await expect(dialog.getByText('150 min',{exact:true})).toBeVisible();
 expect(await dialog.evaluate(element=>element.scrollWidth<=element.clientWidth)).toBe(true);
 await page.keyboard.press('Escape');
 await expect(page.getByRole('group',{name:member.email})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.getByRole('button',{name:'Remove Mentor'}).click();
 await expect(page.getByRole('button',{name:'Remove Admin'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Grant Mentor'})).toBeVisible();
 expect(changes).toEqual([
  {action:'grant-role',id:member.id,role:'mentor'},
  {action:'remove-role',id:member.id,role:'mentor'},
 ]);
});

test('mentor suggestions disappear after the last new mentor is requested with consent',async({page,context})=>{
 await mockSignedInWorkspace(context);
 let request;
 await page.route('**/api/connected',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action==='notifications')return route.fulfill({json:{items:[],unread:0}});
  if(action==='request'){
   request=args;
   return route.fulfill({json:{ok:true}});
  }
  const links=[{id:'connected',name:'Madhava',mine:true,status:'approved'}];
  if(request)links.push({id:'pending',name:'Mira',mine:true,status:'pending'});
  return route.fulfill({json:{roles:[],groups:[],mentors:request?[]:[{id:'mentor-1',name:'Mira'}],links}});
 });
 await page.goto('/#mentor');
 const suggestions=page.getByRole('region',{name:'Suggested mentors'});
 const connections=page.getByRole('region',{name:'Connections'});
 await expect(connections.getByText('Madhava')).toBeVisible();
 await expect(suggestions.getByText('Madhava')).toHaveCount(0);
 await suggestions.getByRole('button',{name:'Request connection'}).click();
 const dialog=page.getByRole('dialog',{name:'Request connection'});
 const send=dialog.getByRole('button',{name:'Send request'});
 await dialog.getByRole('checkbox',{name:/18 or older/}).check();
 await expect(send).toBeDisabled();
 await dialog.getByRole('checkbox',{name:/I agree to share/}).check();
 await send.click();
 await expect(page.getByText('Request sent.')).toBeVisible();
 expect(request).toMatchObject({id:'mentor-1',adult:true,autoProgress:true,detailedProgress:true});
 await expect(suggestions).toHaveCount(0);
 await expect(connections.getByText('Request pending')).toBeVisible();
 await page.reload();
 await expect(connections.getByText('Madhava')).toBeVisible();
 await expect(connections.getByText('Mira')).toBeVisible();
 await expect(suggestions).toHaveCount(0);
});

test('a connected mentor stays visible by itself with sharing settings on mobile',async({page,context})=>{
 await mockSignedInWorkspace(context);
 await page.setViewportSize({width:390,height:844});
 const link={id:'connected',name:'Madhava',mine:true,status:'approved',autoProgress:true,detailedProgress:true};
 await page.route('**/api/connected',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action==='notifications')return route.fulfill({json:{items:[],unread:0}});
  if(action==='mentor-detail'&&args.id===link.id){
   link.detailedProgress=args.enabled;
   return route.fulfill({json:{ok:true}});
  }
  return route.fulfill({json:{roles:[],groups:[],mentors:[],links:[link]}});
 });
 await page.goto('/#mentor');
 await expect(page.getByRole('region',{name:'Connections'}).getByText('Madhava')).toBeVisible();
 await expect(page.getByRole('region',{name:'Suggested mentors'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Request connection'})).toHaveCount(0);
 await page.getByRole('button',{name:'Manage connection'}).click();
 const settings=page.getByRole('dialog',{name:'Manage connection'});
 const detailed=settings.getByRole('switch',{name:'Share detailed practice reports'});
 await expect(detailed).toBeChecked();
 await detailed.click();
 await expect(detailed).not.toBeChecked();
 await settings.getByRole('button',{name:'Close'}).click();
 await page.reload();
 await page.getByRole('button',{name:'Manage connection'}).click();
 await expect(detailed).not.toBeChecked();
});

test('Admin can select a historical monthly report and print the complete practice log without the directory',async({page,context})=>{
 await mockSignedInWorkspace(context);
 await page.addInitScript(()=>{window.print=()=>{window.reportPrinted=true;};});
 await page.route('**/api/connected',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action==='admin-view')return route.fulfill({json:{users:2,groups:0,reports:[],audit:[]}});
  if(action==='member-directory')return route.fulfill({json:[{id:member.id,email:member.email}]});
  if(action==='admin-practice-report')return route.fulfill({json:makeReport(args.days,args.end,args.end!=='2026-10-31')});
  return route.fulfill({json:{roles:['admin'],groups:[],mentors:[],links:[]}});
 });
 await page.goto('/#admin');
 await expect(page.getByRole('heading',{name:'Member progress'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Grant Mentor'})).toHaveCount(0);
 await page.getByRole('button',{name:'View progress'}).click();
 const dialog=page.getByRole('dialog',{name:'Practice progress'});
 await expect(dialog.getByRole('table',{name:'Daily practice log'}).getByRole('row')).toHaveCount(8);
 await dialog.getByRole('button',{name:'Monthly'}).click();
 await dialog.getByLabel('Period ending').fill('2026-11-30');
 await expect(dialog.getByText('November 1, 2026 – November 30, 2026')).toBeVisible();
 await expect(dialog.getByRole('table',{name:'Daily practice log'}).getByRole('row')).toHaveCount(31);
 await dialog.getByRole('button',{name:'Print / PDF'}).click();
 await expect.poll(()=>page.evaluate(()=>window.reportPrinted)).toBe(true);
 await page.emulateMedia({media:'print'});
 const print=page.locator('.practice-report-print');
 await expect(print.getByRole('heading',{name:'Monthly practice report'})).toBeVisible();
 await expect(print.getByRole('table',{name:'Additional practice details'}).getByRole('row')).toHaveCount(31);
 await expect(dialog).toBeHidden();
 await expect(page.getByRole('heading',{name:'Member progress'})).toBeHidden();
 const pdf=await page.pdf({preferCSSPageSize:true});
 expect(pdf.subarray(0,4).toString()).toBe('%PDF');
 expect(pdf.length).toBeGreaterThan(10000);
 await page.emulateMedia({media:'screen'});
 await dialog.getByLabel('Period ending').fill('2026-10-31');
 await expect(dialog.getByText('No synced practice records in this period')).toBeVisible();
});

test('Mentor sees detailed progress for a consenting connection on mobile',async({page,context})=>{
 await mockSignedInWorkspace(context);
 await page.setViewportSize({width:390,height:844});
 await page.route('**/api/connected',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action==='mentor-practice-report')return route.fulfill({json:makeReport(args.days)});
  return route.fulfill({json:{roles:['mentor'],groups:[],mentors:[],links:[
   {id:'devotee-1',name:'Mira',mine:false,status:'approved',autoProgress:true,detailedProgress:true},
  ]}});
 });
 await page.goto('/#mentor');
 await page.getByRole('button',{name:'View practice report'}).click();
 const dialog=page.getByRole('dialog',{name:'Practice progress'});
 await expect(dialog.getByText('35 min',{exact:true})).toBeVisible();
 await dialog.getByRole('button',{name:'Monthly'}).click();
 await expect(dialog.getByRole('table',{name:'Daily practice log'}).getByRole('row')).toHaveCount(31);
 expect(await dialog.evaluate(element=>element.scrollWidth<=element.clientWidth)).toBe(true);
});

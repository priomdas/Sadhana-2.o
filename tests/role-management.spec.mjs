import { expect,test } from '@playwright/test';
import { mockSignedInWorkspace } from './workspace-fixture.mjs';

const member={id:'user-2',email:'a-long-sadhana-account-name-for-small-screens@example.test',roles:['admin']};
const report={from:'2026-12-10',to:'2026-12-16',rounds:14,arati:3,study:95};

test('Super Admin can add a second role, open progress, and remove one role',async({page,context})=>{
 await mockSignedInWorkspace(context);
 const changes=[];
 await page.route('**/api/connected',async route=>{
  const {action,args}=route.request().postDataJSON();
  switch(action){
   case 'view': return route.fulfill({json:{role:'admin',roles:['super_admin'],groups:[],mentors:[],links:[]}});
   case 'admin-view': return route.fulfill({json:{users:2,groups:0,reports:[],audit:[]}});
   case 'super-users': return route.fulfill({json:[member]});
   case 'super-progress': return route.fulfill({json:args.days===30?{...report,study:140}:report});
   default:
    changes.push({action,...args});
    return route.fulfill({json:{ok:true}});
  }
 });
 await page.goto('/#admin');
 await page.getByRole('button',{name:'Grant Mentor'}).click();
 await expect(page.getByText('Admin · Mentor',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'View progress'}).click();
 const dialog=page.getByRole('dialog',{name:'Practice progress'});
 await expect(dialog.getByText('95',{exact:true})).toBeVisible();
 await page.setViewportSize({width:820,height:900});
 await dialog.getByRole('button',{name:'Last 30 days'}).click();
 await expect(dialog.getByText('140',{exact:true})).toBeVisible();
 await page.setViewportSize({width:360,height:800});
 await expect(dialog.getByText('140',{exact:true})).toBeVisible();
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

test('a new mentor request explains and records consent for automatic progress sharing',async({page,context})=>{
 await mockSignedInWorkspace(context);
 let request;
 await page.route('**/api/connected',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action==='request'){
   request=args;
   return route.fulfill({json:{ok:true}});
  }
  return route.fulfill({json:{role:null,roles:[],groups:[],mentors:[{id:'mentor-1',name:'Mira'}],links:[]}});
 });
 await page.goto('/#mentor');
 const send=page.getByRole('button',{name:'Request connection'});
 await page.getByRole('checkbox',{name:/18 or older/}).check();
 await expect(send).toBeDisabled();
 await page.getByRole('checkbox',{name:/I agree to share/}).check();
 await send.click();
 await expect(page.getByText('Request sent.')).toBeVisible();
 expect(request).toMatchObject({id:'mentor-1',adult:true,autoProgress:true});
});

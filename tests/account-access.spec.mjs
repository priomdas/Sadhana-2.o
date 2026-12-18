import { expect, test } from '@playwright/test';
import { fixtureUser, mockSignedInWorkspace } from './workspace-fixture.mjs';

test('account activity opens from the bell and stays read after reload',async({page,context})=>{
 await mockSignedInWorkspace(context);
 const item={id:1,kind:'mentor_request',detail:'Mira',created_at:'2026-12-17T10:00:00Z',read_at:null};
 await page.route('**/api/connected',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action==='notification-read'&&args.id===item.id)item.read_at=item.created_at;
  return route.fulfill({json:{items:[item],unread:item.read_at?0:1}});
 });
 await page.goto('/');
 const bell=page.getByRole('button',{name:'Notifications',exact:true});
 await expect(bell.locator('i')).toHaveText('1');
 await bell.click();
 const popup=page.getByRole('dialog',{name:'Notifications'});
 await expect(popup.getByRole('button',{name:'Mentor request received'})).toBeVisible();
 await expect(page).not.toHaveURL(/#notifications$/);
 await popup.getByRole('button',{name:'Unread',exact:true}).click();
 await popup.getByRole('button',{name:'Mark read',exact:true}).click();
 await expect(popup.getByText('You’re all caught up')).toBeVisible();
 await popup.getByRole('button',{name:'View all notifications'}).click();
 await expect(page).toHaveURL(/#notifications$/);
 await expect(popup).toHaveCount(0);
 await expect(bell.locator('i')).toHaveCount(0);
 await page.reload();
 await expect(page.getByText('Mentor request received')).toBeVisible();
 await expect(page.getByRole('button',{name:'Mark read',exact:true})).toHaveCount(0);
});

test('a signed-out deep link stays at sign-in even with a cached account identifier',async({page})=>{
 await page.addInitScript(user=>localStorage.setItem('sadhana.account',JSON.stringify(user)),fixtureUser);
 await page.route('**/api/auth',route=>route.fulfill({json:{configured:true,googleEnabled:false,user:null}}));
 await page.goto('/#daily');
 await expect(page.getByRole('heading',{name:'Sign in to Sadhana'})).toBeVisible();
 await expect(page.locator('#main-content')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Save day'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Continue with Google'})).toBeDisabled();
 expect(await page.evaluate(async()=> (await indexedDB.databases()).some(db=>db.name==='sadhana-v1'))).toBe(false);
});

test('email registration keeps the workspace locked while verification is pending',async({page})=>{
 await page.route('**/api/auth',async route=>{
  if(route.request().method()==='GET')await route.fulfill({json:{configured:true,googleEnabled:false,user:null}});
  else {
   expect(route.request().postDataJSON()).toMatchObject({action:'register',email:'new@example.test'});
   await route.fulfill({json:{ok:true,authenticated:false}});
  }
 });
 await page.goto('/#signup');
 await page.getByLabel('Full name',{exact:true}).fill('Mira');
 await page.getByLabel('Email address',{exact:true}).fill('new@example.test');
 await page.getByLabel('Password',{exact:true}).fill('example-password');
 await page.getByRole('button',{name:'Create account',exact:true}).click();
 await expect(page.getByText('Check your email for a verification link.')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Verify your email'})).toBeVisible();
 await expect(page.locator('#main-content')).toHaveCount(0);
});

test('a successful email sign-in opens the requested practice screen',async({page})=>{
 let authenticated=false;
 await page.route('**/api/auth',async route=>{
  if(route.request().method()==='GET')await route.fulfill({json:{configured:true,googleEnabled:false,user:authenticated?fixtureUser:null}});
  else {
   expect(route.request().postDataJSON()).toMatchObject({action:'login',email:fixtureUser.email});
   authenticated=true;
   await route.fulfill({json:{ok:true,authenticated:true}});
  }
 });
 await page.route('**/api/workspace',route=>route.fulfill({json:{documents:[]}}));
 await page.goto('/#daily');
 await page.getByLabel('Email address',{exact:true}).fill(fixtureUser.email);
 await page.getByLabel('Password',{exact:true}).fill('example-password');
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Daily Sadhana',exact:true})).toBeVisible();
});

test('Google starts through the auth endpoint when the provider is enabled',async({page})=>{
 const consent='https://oauth.example.test/consent';
 await page.route(consent,route=>route.fulfill({body:'OAuth consent test response'}));
 await page.route('**/api/auth',async route=>{
  if(route.request().method()==='GET')await route.fulfill({json:{configured:true,googleEnabled:true,user:null}});
  else {
   expect(route.request().postDataJSON()).toMatchObject({action:'google',remember:false});
   await route.fulfill({json:{ok:true,url:consent}});
  }
 });
 await page.goto('/');
 await page.getByRole('checkbox',{name:'Remember me'}).uncheck();
 await page.getByRole('button',{name:'Continue with Google'}).click();
 await expect(page).toHaveURL(consent);
});

test('sign-out removes the workspace from the page and blocks subsequent navigation',async({page,context})=>{
 await mockSignedInWorkspace(context);
 await page.goto('/#daily');
 await expect(page.getByRole('heading',{name:'Daily Sadhana',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Open profile'}).click();
 await page.getByRole('button',{name:'Sign out',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Sign in to Sadhana'})).toBeVisible();
 await page.goto('/#settings');
 await expect(page.locator('#main-content')).toHaveCount(0);
});

test('profile saves a photo and private details, while Settings holds account deletion',async({page,context})=>{
 await mockSignedInWorkspace(context,{'prefs:main':{name:'Mira',temple:'Dhaka Temple',zone:'Asia/Dhaka'}});
 await page.setViewportSize({width:390,height:844});
 await page.goto('/#settings');
 await expect(page.getByRole('heading',{name:'Settings'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Profile',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Account',exact:true}).click();
 await page.getByRole('button',{name:'Delete account',exact:true}).click();
 const deletion=page.getByRole('dialog',{name:'Delete account'});
 await expect(deletion.getByRole('button',{name:'Delete account',exact:true})).toBeDisabled();
 await deletion.getByRole('checkbox').check();
 await expect(deletion.getByRole('button',{name:'Delete account',exact:true})).toBeEnabled();
 await deletion.getByRole('button',{name:'Cancel',exact:true}).click();
 await page.getByRole('button',{name:'Open profile',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Profile',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Delete account',exact:true})).toHaveCount(0);
 await expect(page.getByLabel('Temple or devotional center')).toHaveValue('Dhaka Temple');
 await page.getByLabel('Full name').fill('Mira Das');
 await page.getByLabel('Educational institution').fill('Dhaka College');
 await page.getByLabel('Program or class').fill('Literature');
 await page.getByLabel('Phone number').fill('01000000000');
 await page.getByLabel('Blood group').selectOption('B-');
 await page.locator('.profile-page input[type=file]').setInputFiles('public/app-icon-192.png');
 await expect(page.getByRole('img',{name:'Profile picture'})).toBeVisible();
 await page.getByRole('button',{name:'Save profile',exact:true}).click();
 await expect(page.getByText('Profile saved.')).toBeVisible();
 await page.reload();
 await expect(page.getByLabel('Educational institution')).toHaveValue('Dhaka College');
 await expect(page.getByLabel('Blood group')).toHaveValue('B-');
 await expect(page.getByRole('img',{name:'Profile picture'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Open profile'}).locator('img')).toBeVisible();
});

test('a changed session cannot synchronize a record on behalf of the account that opened the tab',async({page,context})=>{
 await mockSignedInWorkspace(context);
 await page.goto('/#home');
 const addRound=page.getByRole('button',{name:'Add a round',exact:true});
 await expect(addRound).toBeEnabled();
 let requestAccount;
 await page.route('**/api/workspace',async route=>{
  if(route.request().method()==='GET'){await route.fallback();return;}
  requestAccount=route.request().headers()['x-sadhana-account'];
  await route.fulfill({status:401,json:{error:'Sign in to synchronize.'}});
 });
 await addRound.click();
 await expect(page.getByRole('heading',{name:'Sign in to Sadhana'})).toBeVisible();
 expect(requestAccount).toBe(fixtureUser.id);
});
test('administration is available in desktop and mobile navigation for admins',async({page,context})=>{
 await mockSignedInWorkspace(context);
 await page.route('**/api/connected',route=>route.fulfill({json:route.request().postDataJSON().action==='admin-view'
  ?{users:1,groups:0,reports:[],audit:[]}
  :{role:'admin',groups:[],mentors:[],links:[]}}));
 await page.goto('/');
 const administration=page.getByRole('link',{name:'Administration',exact:true});
 await administration.click();
 await expect(page.getByRole('button',{name:'Publish group'})).toBeVisible();
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'More',exact:true}).click();
 await administration.click();
 await expect(page.getByRole('button',{name:'Publish group'})).toBeVisible();
});

test('administration follows granted and removed roles without signing in again',async({page,context})=>{
 await mockSignedInWorkspace(context);
 let roles=[];
 await page.route('**/api/connected',route=>{
  const {action}=route.request().postDataJSON();
  if(action==='admin-view')return route.fulfill({json:{users:1,groups:0,reports:[],audit:[]}});
  if(action==='member-directory')return route.fulfill({json:[]});
  return route.fulfill({json:{roles,groups:[],mentors:[],links:[]}});
 });
 const focusWithRoles=async nextRoles=>{
  roles=nextRoles;
  await Promise.all([
   page.waitForResponse(response=>response.url().endsWith('/api/connected')&&response.request().postDataJSON().action==='view'),
   page.evaluate(()=>window.dispatchEvent(new Event('focus'))),
  ]);
 };
 await page.goto('/#settings');
 await expect(page.getByRole('heading',{name:'Settings',exact:true})).toBeVisible();
 const desktop=page.getByRole('complementary',{name:'Desktop navigation'});
 const adminLink=desktop.getByRole('link',{name:'Administration',exact:true});
 await expect(adminLink).toHaveCount(0);
 await focusWithRoles(['mentor']);
 await expect(adminLink).toHaveCount(0);
 await expect(desktop.getByRole('link',{name:'Mentor Connect'})).toBeVisible();
 await focusWithRoles(['admin','mentor']);
 await expect(adminLink).toBeVisible();

 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'More',exact:true}).click();
 const more=page.getByRole('navigation',{name:'All workspace pages'});
 await expect(more.getByRole('link',{name:'Administration',exact:true})).toBeVisible();
 await focusWithRoles(['super_admin']);
 await more.getByRole('link',{name:'Administration',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Users and roles'})).toBeVisible();
 await focusWithRoles(['mentor']);
 await expect(page.getByText('Administrator access required', {exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Users and roles'})).toHaveCount(0);
 await page.getByRole('button',{name:'More',exact:true}).click();
 await expect(more.getByRole('link',{name:'Administration',exact:true})).toHaveCount(0);
 await expect(more.getByRole('link',{name:'Mentor Connect'})).toBeVisible();
});

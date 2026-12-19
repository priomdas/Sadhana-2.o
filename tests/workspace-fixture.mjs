import { test as base } from '@playwright/test';
import { release } from '../src/release.mjs';

export const fixtureUser={id:'df2b407b-7bd6-431e-a179-641fca44cb5b',email:'devotee@example.test'};

export async function mockSignedInWorkspace(context,initial={},fresh=false) {
 const records=fresh?{...initial}:{'prefs:main':{name:''},...initial};
 if(records['prefs:main'])records['prefs:main']={lastSeenRelease:release.revision,...records['prefs:main']};
 const documents=new Map(Object.entries(records).map(([key,value])=>[key,{key,value,revision:1}]));
 let user=fixtureUser;
 await context.route('**/api/auth',async route=>{
  if(route.request().method()==='GET'){
   await route.fulfill({json:{configured:true,googleEnabled:false,user}});
   return;
  }
  const {action}=route.request().postDataJSON();
  if(action==='logout')user=null;
  await route.fulfill({json:{ok:true}});
 });
 await context.route('**/api/workspace',async route=>{
  if(!user){await route.fulfill({status:401,json:{error:'Sign in to synchronize.'}});return;}
  if(route.request().method()==='GET'){
   await route.fulfill({json:{documents:[...documents.values()].map(item=>({...item,value:item.value??{deleted:true}}))}});
   return;
  }
  const {key,value,revision}=route.request().postDataJSON();
  const previous=documents.get(key);
  if((previous?.revision||0)!==revision){await route.fulfill({status:409,json:{...previous,conflict:true}});return;}
  const item={key,value,revision:revision+1};
  documents.set(key,item);
  await route.fulfill({json:{...item,conflict:false}});
 });
 await context.route('**/api/connected',route=>route.fulfill({json:route.request().postDataJSON().action==='notifications'
  ? {items:[],unread:0}
  : {role:null,groups:[],mentors:[],links:[]}}));
 return documents;
}

export const test=base.extend({signedIn:[async({context},use)=>{
 await mockSignedInWorkspace(context);
 await use();
},{auto:true}]});

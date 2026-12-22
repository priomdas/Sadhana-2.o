import {shift} from '../src/model.mjs';
import {mockSignedInWorkspace} from './workspace-fixture.mjs';
export const date='2026-12-22';
export const shared={from:shift(date,-6),to:date,coverage:7,synced:'2026-12-22T10:00:00Z',screen:801,apps:[{name:'Reading room',minutes:168}]};

export async function sample(page,{mode='simple',language='en',width=390,enabled=true,connected=true,eligible=true}={}){
 await page.setViewportSize({width,height:860});
 await page.clock.setFixedTime(new Date(date+'T11:00:00Z'));
 await mockSignedInWorkspace(page.context(),{
  'prefs:main':{name:'Mira',interfaceMode:mode,profile:'Student Devotee',modules:{study:true},zone:'Asia/Dhaka',language,theme:width===360?'Divine Night':width===320?'Mayapur':'Vrindavan',largeText:width===320,onboarded:true},
  ['day:'+date]:{reading:30,hearing:20},'round:a':{date,count:4,duration:240000},'session:b':{kind:'study',minutes:55,date}
 });
 const state={enabled,syncing:connected,eligible,devices:connected?[{device:'a12345',label:'Personal phone',connected:true,synced:shared.synced}]:[],
  permissions:[],recipients:[{id:'mentor-id',name:'Govinda',kind:'mentor'},{id:'admin-id',name:'Madhav',kind:'admin'}],options:{limit:135,categories:{'org.reader':'Spiritual'}}};
 const rows=Array.from({length:60},(_,i)=>({date:shift(date,-i),zone:'Asia/Dhaka',metrics:{screen:72+(i*27)%90,complete:i!==0,morning:18,bedtime:9,unlocks:14},apps:[{id:'org.reader',name:'Reading room',minutes:24},{id:'org.other',name:'Private app',minutes:32}],synced:shared.synced})).reverse();
 await page.route('**/api/digital',route=>{
  const {action,args}=route.request().postDataJSON();
  if(action==='enable')state.enabled=args.on;
  if(action==='options')state.options=args.options;
  if(action==='sync')state.syncing=args.on;
  if(action==='grant')state.permissions.push(args);
  if(action==='revoke')state.permissions=[];
  return route.fulfill({json:action==='days'?rows.filter(row=>row.date>=args.from&&row.date<=args.to):action==='preview'?{...shared,apps:args.fields.includes('apps')?shared.apps:undefined,screen:args.fields.includes('screen')?shared.screen:undefined}:state});
 });
 return state;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { starterBlocks, starterReminderChanges } from '../src/personalization.mjs';

const alice='11111111-1111-4111-8111-111111111111';
const bob='22222222-2222-4222-8222-222222222222';
const admin='44444444-4444-4444-8444-444444444444';
const mentor='33333333-3333-4333-8333-333333333333';
const superAdmin='55555555-5555-4555-8555-555555555555';
async function setup(t,legacy=false) {
 const db=new PGlite();
 t.after(()=>db.close());
 await db.exec(`
  create role authenticated;
  create role anon;
  create schema auth;
  create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as $$
   select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid
  $$;
  grant usage on schema auth to anon,authenticated;
  grant execute on function auth.uid() to anon,authenticated;
 `);
 for (const file of ['202612160001_workspace.sql','202612160002_connected.sql','202612160003_roles_progress.sql','202612170004_detailed_practice_reports.sql','202612170005_connected_notifications.sql','202612170006_member_directory_names.sql','202612180007_mentor_suggestions.sql','202612190008_generic_attendance.sql','202612200009_practice_accuracy.sql','202612220010_digital_wellbeing.sql','202612220011_academic_visibility.sql','202612230012_smart_reporting.sql','202612230013_voluntary_sharing.sql'])
  if(!legacy||!file.startsWith('202612230013'))await db.exec(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
 for (const id of [alice,bob,mentor,admin]) await db.query('insert into auth.users(id,email) values ($1,$2)',[id,id+'@example.test']);
 return db;
}
async function asUser(db,user,role='authenticated') {
 await db.exec('reset role; set role '+role);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user||'']);
}
const rpc=async(db,action,args={})=>(await db.query('select public.sadhana_connected($1,$2) as result',[action,JSON.stringify(args)])).rows[0].result;
const save=async(db,key,value,revision)=>(await db.query('select public.save_sadhana_document($1,$2,$3) as result',[key,JSON.stringify(value),revision])).rows[0].result;

test('connection and role notifications are persistent and scoped to their recipients',async t=>{
 const db=await setup(t);
 const inbox=async(action='notifications',id=null)=>(await db.query('select public.sadhana_inbox($1,$2) as result',[action,id])).rows[0].result;
 await db.query("insert into public.sadhana_roles values ($1,'mentor','Mira')",[mentor]);
 await asUser(db,alice);
 await rpc(db,'request',{id:mentor,name:'Alice'});
 await rpc(db,'request',{id:mentor,name:'Alice'});
 const link=(await rpc(db,'view')).links[0].id;
 assert.equal((await inbox()).unread,0);
 await asUser(db,mentor);
 const incoming=await inbox();
 assert.deepEqual(incoming.items.map(item=>item.kind),['mentor_request','role_granted']);
 await asUser(db,bob);
 assert.equal((await inbox('notification-read',incoming.items[0].id)).unread,0);
 await asUser(db,mentor);
 assert.equal((await inbox()).unread,2);
 assert.equal((await inbox('notification-read',incoming.items[0].id)).unread,1);
 await rpc(db,'approve',{id:link});
 await asUser(db,alice);
 assert.deepEqual((await inbox()).items.map(item=>[item.kind,item.detail]),[['mentor_accepted','Mira']]);
});

test('owner-scoped reads, write conflicts and anonymous access denial',async t=>{
 const db=await setup(t);
 await asUser(db,alice);
 assert.deepEqual(await save(db,'journal:entry',{body:'private'},0),{conflict:false,revision:1,value:{body:'private'}});
 assert.deepEqual(await save(db,'journal:entry',{body:'stale'},0),{conflict:true,revision:1,value:{body:'private'}});
 assert.equal((await save(db,'journal:entry',{body:'edited'},1)).revision,2);
 await assert.rejects(db.query("update public.sadhana_documents set value='{}'"),/permission denied/);
 await asUser(db,bob);
 assert.equal((await db.query('select * from public.sadhana_documents where user_id=$1',[alice])).rows.length,0);
 assert.equal((await save(db,'journal:entry',{body:'other user'},0)).revision,1);
 await asUser(db,null,'anon');
 await assert.rejects(save(db,'journal:entry',{body:'anonymous'},0),/permission denied/);
});
test('mentor sharing requires approval, filters fields and is revoked immediately',async t=>{
 const db=await setup(t);
 await db.query("insert into public.sadhana_roles values ($1,'mentor','Approved mentor'),($2,'admin','Admin')",[mentor,admin]);
 await asUser(db,alice);
 await assert.rejects(rpc(db,'request',{id:bob,name:'Alice'}),/insufficient_privilege/);
 await rpc(db,'request',{id:mentor,name:'Alice'});
 const link=(await rpc(db,'view')).links[0];
 await assert.rejects(rpc(db,'share',{id:link.id,summary:{rounds:3}}),/insufficient_privilege/);
 await asUser(db,bob);
 await assert.rejects(rpc(db,'approve',{id:link.id}),/insufficient_privilege/);
 assert.equal((await rpc(db,'view')).links.length,0);
 await asUser(db,mentor);
 await rpc(db,'approve',{id:link.id});
 await asUser(db,alice);
 await rpc(db,'share',{id:link.id,summary:{rounds:11,journal:4}});
 await asUser(db,mentor);
 assert.deepEqual((await rpc(db,'view')).links[0].summary,{rounds:11});
 await asUser(db,admin);
 assert.equal((await rpc(db,'view')).links.length,0);
 assert.equal((await rpc(db,'admin-view')).users,4);
 await asUser(db,alice);
 await rpc(db,'revoke',{id:link.id});
 await asUser(db,mentor);
 assert.equal((await rpc(db,'view')).links.length,0);
 assert.equal((await db.query('select * from public.sadhana_documents')).rows.length,0);
});

test('mentor suggestions exclude only the caller’s pending and accepted mentors by account ID',async t=>{
 const db=await setup(t);
 const mentorView=async()=>(await db.query('select public.sadhana_mentor_view() as result')).rows[0].result;
 await db.query("insert into public.sadhana_roles values ($1,'mentor','Mira'),($2,'mentor','Mira')",[mentor,bob]);
 await asUser(db,alice);
 assert.deepEqual(new Set((await mentorView()).mentors.map(item=>item.id)),new Set([mentor,bob]));
 await rpc(db,'request',{id:mentor,name:'Alice',autoProgress:true,detailedProgress:true});
 const pending=await mentorView();
 assert.deepEqual(pending.mentors,[{id:bob,name:'Mira'}]);
 assert.equal(pending.links[0].status,'pending');

 await asUser(db,admin);
 assert.equal((await mentorView()).mentors.length,2);
 assert.deepEqual((await mentorView()).links,[]);
 await asUser(db,mentor);
 await rpc(db,'approve',{id:pending.links[0].id});
 await asUser(db,alice);
 const connected=await mentorView();
 assert.deepEqual(connected.mentors,[{id:bob,name:'Mira'}]);
 assert.equal(connected.links[0].status,'approved');
 assert.equal(connected.links[0].detailedProgress,true);

 await rpc(db,'request',{id:bob,name:'Alice'});
 assert.deepEqual((await mentorView()).mentors,[]);
 await rpc(db,'revoke',{id:connected.links[0].id});
 assert.deepEqual((await mentorView()).mentors,[{id:mentor,name:'Mira'}]);
 await asUser(db,null,'anon');
 await assert.rejects(mentorView(),/permission denied/);
});

test('profile setup stores private, revisioned templates and reminders alongside previous records',async t=>{
 const db=await setup(t);
 const date='2026-12-16';
 await asUser(db,alice);
 await save(db,'prefs:main',{profile:'Beginner Devotee',goal:16},0);
 await save(db,'day:2026-12-15',{target:16,reading:22},0);
 const prefs={profile:'Temple Devotee',goal:24,wake:'06:00',sleep:'22:00',reading:30,practiceActivities:['japa','arati','seva']};
 const blocks=starterBlocks(prefs.profile,prefs,prefs.practiceActivities);
 const writes={
  'routine-template:2026-12-16':{date,profile:prefs.profile,blocks},
  ...starterReminderChanges({},blocks,['japa'],date),
 };
 for(const [key,value] of Object.entries(writes))
  assert.equal((await save(db,key,value,0)).conflict,false);
 assert.equal((await save(db,'prefs:main',prefs,1)).revision,2);
 const {rows}=await db.query('select key,value from public.sadhana_documents order by key');
 const docs=Object.fromEntries(rows.map(row=>[row.key,row.value]));
 assert.deepEqual(docs['day:2026-12-15'],{target:16,reading:22});
 assert.equal(docs['reminder:starter-japa'].repeat,'Daily');
 assert.deepEqual(docs['routine-template:2026-12-16'].blocks,blocks);
 await asUser(db,bob);
 assert.equal((await db.query('select key from public.sadhana_documents')).rows.length,0);
});

test('Super Admin manages multiple roles and progress stays within its permission boundaries',async t=>{
 const db=await setup(t);
 await db.query('insert into auth.users(id,email) values ($1,$2)',[superAdmin,'operator@example.test']);
 await db.query("insert into public.sadhana_roles values ($1,'super_admin','Operator')",[superAdmin]);
 const {today,week,month,earlier}=(await db.query(`select current_date::text as today,
  (current_date-6)::text as week, (current_date-29)::text as month, (current_date-8)::text as earlier`)).rows[0];
 await asUser(db,superAdmin);
 await rpc(db,'grant-role',{id:mentor,role:'mentor',name:'Mentor'});
 await rpc(db,'grant-role',{id:mentor,role:'admin'});
 const members=await rpc(db,'super-users',{search:mentor});
 assert.deepEqual(members[0].roles,['admin','mentor']);
 await assert.rejects(rpc(db,'grant-role',{id:bob,role:'super_admin'}),/invalid_parameter_value/);
 await assert.rejects(rpc(db,'remove-role',{id:superAdmin,role:'super_admin'}),/invalid_parameter_value/);

 await asUser(db,alice);
 await save(db,'round:one',{date:today,count:4},0);
 await save(db,'round:earlier',{date:earlier,count:2},0);
 await save(db,'day:'+today,{arati:'Attended at home'},0);
 await save(db,'session:study',{date:today,kind:'study',minutes:22.5},0);
 await save(db,'journal:private',{body:'Private reflection'},0);
 await rpc(db,'request',{id:mentor,name:'Alice',autoProgress:true});
 const link=(await rpc(db,'view')).links[0].id;
 await asUser(db,mentor);
 await assert.rejects(rpc(db,'mentor-progress',{id:link}),/insufficient_privilege/);
 await assert.rejects(rpc(db,'grant-role',{id:bob,role:'admin'}),/insufficient_privilege/);
 await assert.rejects(rpc(db,'super-users'),/insufficient_privilege/);
 await assert.rejects(rpc(db,'super-progress',{id:alice}),/insufficient_privilege/);
 await assert.rejects(db.query('select sadhana_private.progress($1,7)',[alice]),/permission denied/);
 await rpc(db,'approve',{id:link});
 assert.equal((await rpc(db,'admin-view')).users,5);
 const progress=await rpc(db,'mentor-progress',{id:link});
 assert.deepEqual(progress,{from:week,to:today,rounds:4,arati:1,study:22.5});

 await asUser(db,bob);
 await assert.rejects(rpc(db,'mentor-progress',{id:link}),/insufficient_privilege/);
 await asUser(db,alice);
 await rpc(db,'mentor-sharing',{id:link,enabled:false});
 await asUser(db,mentor);
 await assert.rejects(rpc(db,'mentor-progress',{id:link}),/insufficient_privilege/);
 await asUser(db,alice);
 await rpc(db,'mentor-sharing',{id:link,enabled:true});

 await asUser(db,superAdmin);
 const report=await rpc(db,'super-progress',{id:alice,days:30});
 assert.deepEqual(report,{...progress,from:month,rounds:6});
 await rpc(db,'remove-role',{id:mentor,role:'mentor'});
 assert.deepEqual((await rpc(db,'super-users',{search:mentor}))[0].roles,['admin']);
 await asUser(db,alice);
 await assert.rejects(rpc(db,'share',{id:link,summary:{rounds:4}}),/insufficient_privilege/);
 await asUser(db,superAdmin);
 await rpc(db,'grant-role',{id:mentor,role:'mentor'});
 await asUser(db,mentor);
 await assert.rejects(rpc(db,'mentor-progress',{id:link}),/insufficient_privilege/);
});

test('detailed reports use synced practice dates, exclude private content, and require the correct role or consent',async t=>{
 const db=await setup(t);
 await db.query("insert into public.sadhana_roles values ($1,'admin','Admin'),($2,'mentor','Mentor')",[admin,mentor]);
 const {today,older}=(await db.query(`select (now() at time zone 'Asia/Dhaka')::date::text today,
  ((now() at time zone 'Asia/Dhaka')::date-8)::text older`)).rows[0];
 await asUser(db,alice);
 await save(db,'prefs:main',{goal:24,zone:'Asia/Dhaka',personal:'PRIVATE'},0);
 await save(db,'day:'+today,{target:16,arati:'Attended',tulasi:'Attended online',reading:10,hearing:7,hearingSessions:[{minutes:7,notes:'PRIVATE'}],seva:12,kirtan:8,reflection:'PRIVATE',notes:'PRIVATE'},0);
 await save(db,'wellbeing:'+today,{rest:{bedTime:'22:30',wakeTime:'05:30',notes:'PRIVATE'}},0);
 await save(db,'goal-target:'+older,{goal:12},0);
 const yesterday=(await db.query("select ($1::date-1)::text as day",[today])).rows[0].day;
 await save(db,'day:'+yesterday,{arati:'Partially attended'},0);
 await save(db,'round:today',{date:today,count:7,time:'06:00',period:'Evening',duration:60000},0);
 await save(db,'round:older',{date:older,count:6},0);
 await save(db,'round:deleted',{date:today,count:22,deleted:true},0);
 await save(db,'session:study',{date:today,kind:'study',minutes:25.5,notes:'PRIVATE'},0);
 await save(db,'session:reading',{date:today,kind:'reading',minutes:15},0);
 await save(db,'seva:done',{date:today,minutes:5},0);
 await save(db,'seva:scheduled',{date:today,minutes:180,scheduled:true},0);
 await save(db,'journal:entry',{date:today,body:'PRIVATE'},0);
 await rpc(db,'request',{id:mentor,name:'Alice',autoProgress:true});
 const link=(await rpc(db,'view')).links[0].id;

 await asUser(db,bob);
 await assert.rejects(rpc(db,'report-members'),/insufficient_privilege/);
 await assert.rejects(rpc(db,'admin-practice-report',{id:alice}),/insufficient_privilege/);
 await assert.rejects(rpc(db,'mentor-detail',{id:link,enabled:true}),/insufficient_privilege/);
 await asUser(db,admin);
 assert.deepEqual(await rpc(db,'report-members',{search:alice}),[{id:alice,email:alice+'@example.test'}]);
 const directory=await db.query("select public.sadhana_member_directory($1) as result",[alice]);
 assert.deepEqual(directory.rows[0].result,[{id:alice,email:alice+'@example.test',name:null,roles:null}]);
 const weekly=await rpc(db,'admin-practice-report',{id:alice,zone:'UTC'});
 assert.equal(weekly.to,today);
 assert.equal(weekly.rows.length,7);
 assert.equal(weekly.rows[0].target,12);
 assert.deepEqual(weekly.rows.at(-1),{date:today,count:7,target:16,morning:7,afternoon:0,evening:0,chanting:7,
  recorded:true,study:25.5,reading:25,seva:17,hearing:7,classMinutes:0,kirtan:8,association:0,pages:0,
  rest:false,aratiStatus:'Attended',tulasi:'Attended online',guru:null,sandhya:null});
 assert.ok(!JSON.stringify(weekly).includes('PRIVATE'));
 const monthly=await rpc(db,'admin-practice-report',{id:alice,days:30});
 assert.equal(monthly.rows.length,30);
 assert.equal(monthly.rows[0].target,null);
 assert.equal(monthly.rows.find(row=>row.date===older).count,6);
 const earlier=await rpc(db,'admin-practice-report',{id:alice,end:older});
 assert.equal(earlier.to,older);

 await asUser(db,mentor);
 await assert.rejects(rpc(db,'mentor-practice-report',{id:link}),/insufficient_privilege/);
 await assert.rejects(rpc(db,'report-members'),/insufficient_privilege/);
 await rpc(db,'approve',{id:link});
 const limited=await rpc(db,'mentor-practice-report',{id:link,days:30,end:older});
 assert.deepEqual(limited,{from:weekly.from,to:today,arati:1,rounds:7,study:25.5});
 await asUser(db,alice);
 await rpc(db,'mentor-detail',{id:link,enabled:true});
 assert.equal((await rpc(db,'view')).links[0].detailedProgress,true);
 await asUser(db,mentor);
 assert.deepEqual(await rpc(db,'mentor-practice-report',{id:link,days:30}),monthly);
 await assert.rejects(rpc(db,'admin-practice-report',{id:alice}),/insufficient_privilege/);
 await asUser(db,alice);
 await rpc(db,'mentor-sharing',{id:link,enabled:false});
 assert.equal((await rpc(db,'view')).links[0].detailedProgress,false);
 await asUser(db,mentor);
 await assert.rejects(rpc(db,'mentor-practice-report',{id:link}),/insufficient_privilege/);

 await asUser(db,bob);
 await rpc(db,'request',{id:mentor,name:'Bob',autoProgress:true,detailedProgress:true});
 const newLink=(await rpc(db,'view')).links[0].id;
 await asUser(db,mentor);
 await rpc(db,'approve',{id:newLink});
 const empty=await rpc(db,'mentor-practice-report',{id:newLink});
 assert.ok(empty.rows.every(row=>!row.recorded));
 await asUser(db,null,'anon');
 await assert.rejects(rpc(db,'report-members'),/permission denied/);
});


test('digital usage is device scoped, revisioned and shared through time-limited individual projections only',async t=>{
 const db=await setup(t);
 const call=async(action,args={})=>(await db.query('select public.sadhana_digital($1,$2) as v',[action,JSON.stringify(args)])).rows[0].v;
 await db.query("insert into public.sadhana_roles values ($1,'mentor','Mira'),($2,'admin','Sai'),($3,'super_admin','Dev')",[mentor,admin,bob]);
 const link=(await db.query("insert into public.sadhana_mentor_links(devotee_id,mentor_id,devotee_label,status,auto_progress,detailed_progress) values($1,$2,'Alice','approved',true,true) returning id",[alice,mentor])).rows[0].id;
 const {today,first,end}=(await db.query("select current_date::text today,(current_date-6)::text first,(current_date+10)::text as end")).rows[0];
 await asUser(db,null,'anon');
 await assert.rejects(call('state'));
 await asUser(db,alice);
 await assert.rejects(db.query('select * from sadhana_private.digital_days'));
 assert.equal((await call('state')).enabled,false);
 await call('enable',{on:true});
 const reg={version:1,label:'Personal phone'};
 await assert.rejects(call('register',reg));
 await call('sync',{on:true});
 const {device}=await call('register',reg);
 const upload={version:1,device,date:today,zone:'UTC',revision:1,metrics:{complete:true,screen:80,unlocks:7},apps:[{id:'org.one',name:'Reader',minutes:40},{id:'org.secret',name:'Private app',minutes:17}]};
 await assert.rejects(call('ingest',{...upload,metrics:{complete:true,urls:1}}));
 assert.equal((await call('ingest',upload)).updated,true);
 assert.equal((await call('ingest',upload)).updated,false);
 await call('ingest',{...upload,revision:2,metrics:{...upload.metrics,screen:81}});
 assert.equal((await call('ingest',upload)).updated,false);
 const range={from:first,to:today};
 assert.equal((await call('days',{device,...range}))[0].metrics.screen,81);
 const scope={kind:'mentor',recipient:mentor,device,ending:today,span:7,ongoing:true,expires:end,fields:['screen'],apps:[]};
 const mr={kind:'mentor',id:link,...range},ar={kind:'admin',id:alice,...range};
 assert.equal((await call('preview',scope)).screen,81);
 assert.ok((await call('state')).recipients.some(r=>r.id===mentor));
 await assert.rejects(call('grant',{...scope,fields:['apps'],apps:['org.one']}));
 for(const id of [mentor,admin,bob]){
  await asUser(db,id);
  assert.equal(await call('report',id===mentor?mr:ar),null);
  await assert.rejects(call('days',{device,...range}));
  await assert.rejects(call('enable',{owner_id:alice,on:true}));
 }
 await db.exec('reset role');
 assert.equal((await db.query('select count(*)::int as n from sadhana_private.digital_adults')).rows[0].n,0);
 await asUser(db,alice);
 const grant=async spec=>call('grant',{...spec,preview:await call('preview',spec)});
 await grant(scope);
 await asUser(db,mentor);
 assert.equal(await call('report',{...mr,from:today}),null);
 const summary=await call('report',mr);
 assert.equal(summary.screen,81);
 assert.deepEqual(Object.keys(summary).sort(),['coverage','from','screen','synced','to']);
 await asUser(db,alice);
 await grant({...scope,kind:'admin',recipient:admin,fields:['apps'],apps:['org.one'],ongoing:false});
 await asUser(db,bob);
 assert.equal(await call('report',ar),null);
 await asUser(db,admin);
 const detail=await call('report',ar);
 assert.deepEqual(detail.apps,[{name:'Reader',minutes:40}]);
 assert.equal(detail.screen,undefined);
 assert.equal(await call('report',ar),null);
 await asUser(db,alice);
 await call('revoke',scope);
 await asUser(db,mentor);
 assert.equal(await call('report',mr),null);
 await asUser(db,alice);
 await grant(scope);
 await db.exec('reset role');
 await db.query('update public.sadhana_mentor_links set auto_progress=false where id=$1',[link]);
 await asUser(db,alice);
 assert.equal((await call('state')).permissions.length,0);
 await call('sync',{on:false});
 await assert.rejects(call('ingest',upload));
 await call('enable',{on:false});
 await call('enable',{on:true});
 assert.equal((await call('days',{device,...range})).length,1);
 await call('sync',{on:true});
 const other=(await call('register',{...reg,label:'Second phone'})).device;
 await call('ingest',{...upload,device:other});
 await call('disconnect',{device:other});
 await assert.rejects(call('ingest',{...upload,device:other,revision:2}));
 assert.equal((await call('days',{device,...range}))[0].metrics.screen,81);
 await call('options',{options:{limit:120,categories:{'org.one':'Education'}}});
 await grant({...scope,recipient:admin,kind:'admin',fields:['category','apps','goal'],apps:['org.one']});
 await asUser(db,admin);
 const approved=await call('report',ar);
 assert.deepEqual(approved.apps,[{name:'Reader',minutes:40,category:'Education'}]);
 assert.deepEqual(approved.goal,{days:1,met:1});
 await db.exec('reset role');
 await db.query("delete from public.sadhana_roles where user_id=$1 and role='admin'",[admin]);
 await db.query("insert into public.sadhana_roles values ($1,'admin','Sai')",[admin]);
 await asUser(db,admin);
 assert.equal(await call('report',ar),null);
 await asUser(db,alice);
 await call('erase',{confirm:true});
 assert.equal((await call('state')).devices.length,0);
 await call('sync',{on:true});
 const third=(await call('register',reg)).device;
 await call('ingest',{...upload,device:third});
 await grant({...scope,device:third,recipient:admin,kind:'admin'});
 await db.exec('reset role');
 await db.query('delete from auth.users where id=$1',[alice]);
 for(const table of ['digital_settings','digital_days','digital_adults','digital_devices','digital_permissions','digital_audit'])
  assert.equal((await db.query('select * from sadhana_private.'+table)).rows.length,0);
});

test('academic reports honor Student consent, management visibility and owner-only archive markers',async t=>{
 const db=await setup(t);
 const today=(await db.query('select current_date::text as d')).rows[0].d;
 await db.query("insert into public.sadhana_roles values ($1,'mentor','Mentor'),($2,'admin','Admin')",[mentor,admin]);
 const link=(await db.query("insert into public.sadhana_mentor_links(devotee_id,mentor_id,devotee_label,status,auto_progress,detailed_progress) values($1,$2,'Alice','approved',true,true) returning id",[alice,mentor])).rows[0].id;
 await asUser(db,alice);
 await save(db,'session:light',{date:today,kind:'study',minutes:25,trackingOnly:true,notes:'SECRET'},0);
 await save(db,'session:focus',{date:today,kind:'study',minutes:10},0);
 const marker='archive-activity:custom-first';
 await save(db,marker,{name:'first'},0);
 await asUser(db,bob);
 assert.equal((await save(db,marker,{deleted:true},1)).conflict,true);
 await assert.rejects(rpc(db,'admin-practice-report',{id:alice}));
 await asUser(db,alice);
 await assert.rejects(save(db,marker,{deleted:true},1));
 let rev=0;
 for(const [tracking,study,profile,total] of [[false,false,true,null],[true,false,true,35],[false,true,true,10],[true,true,true,35],[true,false,false,null],[true,true,false,10]]){
  await asUser(db,alice);
  const prefs={profile:profile?'Student Devotee':'Working Professional',academicTracking:tracking,academicGoal:30,modules:{study},interfaceMode:'simple',zone:'UTC'};
  rev=(await save(db,'prefs:main',prefs,rev)).revision;
  for(const viewer of [admin,mentor]){
   await asUser(db,viewer);
   const data=viewer===admin?await rpc(db,'admin-practice-report',{id:alice}):await rpc(db,'mentor-practice-report',{id:link});
   assert.equal(data.rows.at(-1).study,total??undefined);
   assert.equal(data.academic?.goal,profile&&tracking?30:undefined);
   assert.equal(data.rows.at(-1).recorded,total!==null);
   assert.ok(!JSON.stringify(data).includes('SECRET'));
   if(viewer===mentor)assert.equal((await rpc(db,'mentor-progress',{id:link})).study,total??undefined);
  }
 }
});

test('smart ranges preserve coverage and recheck consent and role on every read',async t=>{
 const db=await setup(t);
 const end=(await db.query('select current_date::text as d')).rows[0].d;
 await db.query("insert into public.sadhana_roles values ($1,'mentor','Mentor'),($2,'admin','Admin')",[mentor,admin]);
 const link=(await db.query("insert into public.sadhana_mentor_links(devotee_id,mentor_id,devotee_label,status,auto_progress,detailed_progress) values($1,$2,'Alice','approved',true,false) returning id",[alice,mentor])).rows[0].id;
 await asUser(db,alice);
 await save(db,'day:'+end,{reading:0,hearingStatus:'Missed',reflection:'PRIVATE','custom-note':'PRIVATE'},0);
 await save(db,'prefs:main',{profile:'Student Devotee',academicTracking:true,academicGoal:90,zone:'UTC'},0);
 const args={smart:true,end,span:366,id:link};
 await asUser(db,mentor);
 assert.equal((await rpc(db,'mentor-practice-report',args)).rows,undefined);
 await db.exec('reset role');await db.query('update public.sadhana_mentor_links set detailed_progress=true where id=$1',[link]);
 await asUser(db,mentor);const data=await rpc(db,'mentor-practice-report',args);
 assert.equal(data.schema,36);
 assert.equal(data.rows.length,366);
 assert.equal(data.rows.at(-1).reading,0);
 assert.equal(data.rows.at(-2).reading,null);
 assert.equal(data.rows.at(-1).hearing,'Missed');
 assert.equal(data.rows.at(-1).count,null);
 assert.equal(data.rows.at(-1).study,null);
 assert.equal(data.rows.at(-1).studyGoal,90);
 assert.ok(!JSON.stringify(data).includes('PRIVATE'));
 await db.exec('reset role');await db.query('update public.sadhana_mentor_links set auto_progress=false,detailed_progress=false where id=$1',[link]);await asUser(db,mentor);
 await assert.rejects(rpc(db,'mentor-practice-report',args));
 await asUser(db,admin);
 await asUser(db,alice);
 await save(db,'prefs:main',{profile:'Student Devotee',academicTracking:false,enabledModules:{study:true},zone:'UTC'},1);
 await save(db,'session:management',{kind:'study',date:end,minutes:45},0);
 await asUser(db,admin);
 const management=await rpc(db,'admin-practice-report',{...args,id:alice,span:1});
 assert.equal(management.rows.length,1);
 assert.ok(!('study' in management.rows[0])&&!('studyGoal' in management.rows[0]));
 await assert.rejects(rpc(db,'admin-practice-report',{...args,id:alice,span:367}));
 await db.exec("reset role");await db.query("delete from public.sadhana_roles where role='admin'");await asUser(db,admin);
 await assert.rejects(rpc(db,'admin-practice-report',{...args,id:alice}));
});

test('voluntary sharing upgrade never reopens inactive grants or closes new grants on rerun',async t=>{
 const db=await setup(t,true);
 const migration=await readFile(new URL('../supabase/migrations/202612230013_voluntary_sharing.sql',import.meta.url),'utf8');
 const device=(await db.query("insert into sadhana_private.digital_devices(owner_id,label) values ($1,'Phone') returning device",[alice])).rows[0].device;
 await db.query("insert into sadhana_private.digital_permissions(owner_id,recipient,kind,device,span,ending,expires,ongoing,fields,apps) values ($1,$2,'admin',$3,7,current_date,current_date+5,true,array['screen'],'{}')",[alice,admin,device]);
 const active=async()=> (await db.query('select expires>=current_date as active from sadhana_private.digital_permissions')).rows[0].active;
 await db.exec(migration);
 assert.equal(await active(),false);
 await db.exec('update sadhana_private.digital_permissions set expires=current_date+5');
 await db.exec(migration);
 assert.equal(await active(),true);
});

test('Phase D private alerts, revocation, idempotency and scheduling',async t=>{
 const db=await setup(t)
 await db.exec('create role service_role')
 await db.exec(await readFile(new URL('../supabase/migrations/202612240014_gentle_alerts.sql',import.meta.url),'utf8'))
 const run=async(name,action,args={})=>(await db.query('select public.sadhana_'+name+'($1,$2) value',[action,JSON.stringify(args)])).rows[0].value
 const inbox=async(action='notifications')=>(await db.query('select public.sadhana_inbox($1) value',[action])).rows[0].value
 await db.query("insert into public.sadhana_roles values ($1,'admin','Owner'),($2,'mentor','Guide')",[admin,mentor])
 await asUser(db,mentor)
 const device={device:alice,mentor:true,admin:true,token:'x'.repeat(110)}
 await run('push','register',device)
 await asUser(db,alice)
 await assert.rejects(run('push','register',device))
 await assert.rejects(run('push','preview',{audience:'members'}))
 await assert.rejects(run('dispatch','claim'))
 await assert.rejects(db.query('select * from sadhana_private.push_devices'))
 await rpc(db,'request',{id:mentor,name:'Private'})
 const link=(await rpc(db,'view')).links[0].id
 await asUser(db,null,'service_role')
 const [job]=await run('dispatch','claim')
 assert.deepEqual(await run('dispatch','claim'),[])
 const event=await run('dispatch','get',job)
 assert.equal(event.category,'mentor')
 assert(!JSON.stringify(event).includes('Private'))
 await asUser(db,mentor)
 await rpc(db,'approve',{id:link})
 await asUser(db,null,'service_role')
 assert.equal(await run('dispatch','get',job),null)
 await asUser(db,admin)
 const audience='mentors'
 const {count}=await run('push','preview',{audience})
 assert.equal(count,1)
 const args={audience,count,id:admin,title:'News',message:'Hello',destination:'calendar',expires:new Date(Date.now()+86400000).toISOString()}
 await assert.rejects(run('push','announce',args))
 args.confirmed=true
 await run('push','announce',args)
 await run('push','announce',args)
 await run('push','announce',{...args,id:alice,due:new Date(Date.now()+7200000).toISOString()})
 await asUser(db,bob)
 assert.equal((await inbox()).items.length,0)
 await asUser(db,mentor)
 assert.equal((await inbox()).items.filter(x=>x.kind==='announcement').length,1)
 await asUser(db,null,'service_role')
 const [j]=await run('dispatch','claim')
 assert.equal((await run('dispatch','get',j)).category,'admin')
 await run('dispatch','finish',{...j,outcome:'retry'})
 assert.deepEqual(await run('dispatch','claim'),[])
 await asUser(db,mentor)
 assert.equal((await inbox('notification-all')).unread,0)
 await run('push','remove',device)
 await db.exec('reset role')
 assert.equal((await db.query('select * from sadhana_private.push_devices')).rows.length,0)
})

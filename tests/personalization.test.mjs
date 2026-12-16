import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultPrefs, profiles } from '../src/model.mjs';
import { detailsFor, practiceGoals, scheduledEvents, starterBlocks, starterReminderChanges } from '../src/personalization.mjs';
import { reminderRead, reminderState, visibleReminders } from '../src/reminders.mjs';

test('all six lifestyles offer distinct recommended routines without changing the chanting target',()=>{
 const routines=profiles.map(profile=>{
  const prefs={...defaultPrefs,profile,goal:32};
  const rec=detailsFor(profile);
  const blocks=starterBlocks(profile,prefs,rec.practice);
  assert.ok(blocks.some(block=>block.activity==='japa'));
  assert.equal(prefs.goal,32);
  return blocks.map(block=>block.activity+block.time).join('|');
 });
 assert.equal(new Set(routines).size,6);
 assert.deepEqual(practiceGoals(defaultPrefs),['japa','arati','reading','seva']);
 assert.deepEqual(practiceGoals({practiceActivities:['kirtan','kirtan','retired-key']}),['japa','kirtan']);
});

test('an applied routine has an effective date and yields to saved events and classes',()=>{
 const date='2026-12-16';
 const prefs={...defaultPrefs,profile:'Working Professional',reading:15};
 const blocks=starterBlocks(prefs.profile,prefs,detailsFor(prefs.profile).practice);
 const docs={
  'prefs:main':prefs,
  'routine-template:2026-12-16':{date,blocks},
  'event:work':{date,title:'Work meeting',time:'06:05',duration:25},
  'timetable:class':{title:'Class',weekday:'3',time:'21:00',duration:30},
 };
 assert.equal(scheduledEvents(docs,'2026-12-15')[0].title,'Mangal Arati');
 const today=scheduledEvents(docs,date);
 assert.ok(today.some(event=>event.title==='Work meeting'));
 assert.ok(today.some(event=>event.title==='Class'));
 assert.ok(!today.some(event=>event.activity==='japa'||event.activity==='reading'));
 assert.ok(today.some(event=>event.activity==='hearing'));
 assert.ok(scheduledEvents(docs,'2026-12-17').some(event=>event.activity==='japa'));
});

test('applying reminder suggestions again preserves edits on existing schedules',()=>{
 const prefs={...defaultPrefs,profile:'Temple Devotee'};
 const date='2026-12-16';
 const blocks=starterBlocks(prefs.profile,prefs,detailsFor(prefs.profile).practice);
 const existing={'reminder:starter-japa':{title:'Evening japa',time:'19:00',repeat:'Daily',date}};
 const changes=starterReminderChanges(existing,blocks,['japa','arati'],date);
 assert.deepEqual(Object.keys(changes),['reminder:starter-arati']);
 assert.equal(changes['reminder:starter-arati'].repeat,'Daily');
 assert.equal(existing['reminder:starter-japa'].time,'19:00');
});

test('read, sent and snooze state apply only to the current daily occurrence',()=>{
 const original={title:'Read',category:'Reading',date:'2026-12-16',time:'07:00',repeat:'Daily'};
 assert.equal(reminderState(original,'2026-12-16','06:59',1).due,false);
 assert.equal(reminderState(original,'2026-12-15','08:00',1).due,false);
 const read=reminderRead(original,'2026-12-16',true);
 const snoozed={...read,snooze:50000,snoozeOn:'2026-12-16',sent:1000,sentOn:'2026-12-16'};
 assert.equal(reminderState(snoozed,'2026-12-16','08:00',1100).snoozed,true);
 assert.equal(reminderState(snoozed,'2026-12-16','08:00',1100).read,true);
 assert.deepEqual(reminderState(snoozed,'2026-12-17','07:01',60000),
  {due:true,occurrence:'2026-12-17',read:false,snoozed:false,canNotify:true});
 const once={title:'Older task',category:'Assignment',date:'2026-12-15',time:'10:00',read:true};
 assert.deepEqual(visibleReminders({'reminder:daily':original,'reminder:old':once},'2026-12-16',Date.parse('2026-12-16T03:00:00Z'),{zone:'Asia/Dhaka',mode:'Exam Emergency'})
  .map(({reminder,read:wasRead})=>[reminder.title,wasRead]),[['Older task',true]]);
});

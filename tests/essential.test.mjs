import test from 'node:test';
import assert from 'node:assert/strict';
import { experienceFor } from '../src/experience.mjs';
import { defaultPrefs } from '../src/model.mjs';
import { dailyGoals, essentialReport, hearingBase, hearingChange } from '../src/essential-model.mjs';
import { clockInstants, meanClock, restChanges, restFor } from '../src/rest.mjs';

test('legacy accounts retain tools while an explicit Study setting stays independent of mode and lifestyle',()=>{
 assert.equal(experienceFor({}).mode,'simple');
 assert.equal(experienceFor({}).modules.study,false);
 const legacy={'prefs:main':{profile:'Student Devotee'}};
 assert.equal(experienceFor(legacy).mode,'advanced');
 assert.equal(experienceFor(legacy).modules.study,true);
 assert.equal(experienceFor({'assignments:a':{title:'Existing'}}).modules.study,true);
 for(const mode of ['simple','advanced'])for(const study of [false,true]){
  const data={'prefs:main':{interfaceMode:mode,profile:'Student Devotee',modules:{study}}};
  assert.equal(experienceFor(data).mode,mode);
  assert.equal(experienceFor(data).modules.study,study);
 }
});

test('rest shares legacy records and separates tonight from a previous bedtime after midnight',()=>{
 const date='2026-12-19';
 const zone='Asia/Dhaka';
 let docs={'day:2026-12-18':{sleep:'22:30'},'day:2026-12-19':{wake:'05:30'}};
 assert.equal(restFor(docs,date,zone).duration,420);
 docs={...docs,...restChanges(docs,date,{bedDate:date,bedTime:'01:30',actualMinutes:220},zone)};
 docs={...docs,...restChanges(docs,'2026-12-20',{bedDate:date,bedTime:'22:00'},zone)};
 assert.equal(restFor(docs,date,zone).duration,240);
 assert.equal(restFor(docs,date,zone).actual,220);
 assert.equal(restFor(docs,'2026-12-20',zone).bedTime,'22:00');
 assert.equal(restFor(docs,'2026-12-20',zone).duration,null);
 assert.equal(restFor(docs,date,'Asia/Kolkata').bedAt,restFor(docs,date,zone).bedAt);
 docs={...docs,...restChanges(docs,date,{wakeTime:''},zone)};
 assert.equal(restFor(docs,date,zone).duration,null);
});

test('rest uses elapsed time through DST and lets repeated clock times be selected',()=>{
 let docs={};
 const zone='America/New_York';
 const forward='2026-03-08';
 const backward='2026-11-01';
 docs={...restChanges(docs,forward,{bedDate:'2026-03-07',bedTime:'22:30',wakeTime:'06:30'},zone)};
 assert.equal(restFor(docs,forward,zone).duration,420);
 assert.deepEqual(clockInstants(forward,'02:10',zone),[]);
 assert.throws(()=>restChanges(docs,forward,{wakeTime:'02:10'},zone),/does not exist/);
 assert.equal(clockInstants(backward,'01:30',zone).length,2);
 docs={...restChanges(docs,backward,{bedDate:'2026-10-31',bedTime:'23:30',wakeTime:'01:30',wakeOccurrence:1},zone)};
 assert.equal(restFor(docs,backward,zone).duration,180);
 assert.equal(meanClock(['23:30','00:30']),'00:00');
});

test('essential reports retain historical goals and do not multiply durations or overlap chanting bands',()=>{
 const today='2026-12-19';
 const older='2026-12-18';
 const oldDay={hearing:10,reading:5,arati:'Attended',target:12};
 const day={...oldDay,...hearingChange(oldDay,[{id:'new',minutes:25}])};
 assert.equal(hearingBase(day),10);
 assert.equal(hearingChange(day,[]).hearing,10);
 const docs={
  ['day:'+older]:day,
  ['goal-target:'+today]:{goal:16},
  'round:a':{date:older,count:4,time:'06:59',period:'Evening'},
  'round:b':{date:older,count:3,time:'07:00'},
  'round:c':{date:today,count:6,period:'Morning',before7:true},
  'round:d':{date:today,count:2},
  'session:a':{date:older,kind:'reading',minutes:15},
  'seva:planned':{date:older,minutes:15,scheduled:true},
 };
 const report=essentialReport(docs,{...defaultPrefs,goal:24},'2026-12-17',today,today);
 assert.equal(report.rows[0].logged,false);
 assert.equal(report.rows[0].target,null);
 assert.equal(report.target,28);
 assert.equal(report.eligible,2);
 assert.deepEqual(Object.values(report.timings),[10,3,0,0,2]);
 assert.deepEqual(report.durations.hearing,{total:35,days:1});
 assert.deepEqual(report.durations.reading,{total:20,days:1});
 assert.deepEqual(report.durations.seva,{total:0,days:0});
 assert.deepEqual(report.arati.arati,{attended:1,missed:0,total:3,partial:0,missing:2,unscheduled:0,exempt:0});
});

test('seven attendance outcomes remain separate from Japa eligibility across a month',()=>{
 const docs={'goal-target:2026-11-01':{goal:8},'goal-target:2026-11-05':{goal:16}};
 ['Attended at home','Missed','Partially attended','Not scheduled','Not applicable','Attended online'].forEach((arati,i)=>{
  docs['day:2026-11-0'+(i+1)]={arati,rest:i===3};
 });
 for(const day of [1,4,5])docs['round:'+day]={date:'2026-11-0'+day,count:8};
 const week=essentialReport(docs,defaultPrefs,'2026-11-01','2026-11-07','2026-11-30');
 assert.deepEqual(week.arati.arati,{total:7,attended:2,missed:1,partial:1,unscheduled:1,exempt:1,missing:1});
 const month=essentialReport(docs,defaultPrefs,'2026-11-01','2026-11-30','2026-11-30');
 assert.equal(month.arati.arati.missing,24);
 assert.deepEqual([month.japaDays,month.rounds,month.target,month.targetRounds,month.eligible,month.goals],[3,24,24,16,2,1]);
 assert.equal(month.rows[2].arati,false);
 assert.equal(month.rows[0].completed,true);
 assert.equal(month.rows[4].completed,false);
});

test('daily goals use visible practices only and respect optional hearing',()=>{
 const row={arati:true,completed:false,reading:10,day:{hearing:20}};
 const base=dailyGoals(row,defaultPrefs);
 assert.deepEqual([base.done,base.goals.length],[1,3]);
 const custom=dailyGoals(row,{...defaultPrefs,hidden:['reading','japa'],hearingGoal:20});
 assert.deepEqual([custom.done,custom.goals.length],[2,2]);
});

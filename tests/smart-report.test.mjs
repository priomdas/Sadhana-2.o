import {test} from 'node:test';
import assert from 'node:assert/strict';
import {available,measure,rangeFor,moveRange,personalSource,sharedSource,preset,defaults} from '../src/smart-report.mjs';
import {defaultPrefs,shift} from '../src/model.mjs';

const today='2026-12-23',week=rangeFor('Weekly',today);
const prefs={...defaultPrefs,zone:'Asia/Dhaka',enabledModules:{study:false}};
const measureKey=(key,...sources)=>measure(available(sources).find(m=>m.key===key),sources);
test('period boundaries include leap days, one-day and adjacent periods',()=>{
 for(const [period,end,days] of [['Daily',today,1],['Weekly',today,7],['Monthly','2024-02-29',29],['Yearly','2024-12-31',366],['Custom period',today,9]]){
  const r=rangeFor(period,end,shift(end,-8));
  assert.equal(r.days,days);assert.equal(moveRange(r,-1).to,shift(r.from,-1));
 }
 const march=rangeFor('Monthly','2026-03-23');
 const feb=moveRange(march,-1);
 assert.equal(feb.from,'2026-01-24');
 assert.deepEqual(moveRange(feb,1),march);
 for(const date of ['2025-02-29','2026-1-1',''])assert.equal(rangeFor('Daily',date),null);
 assert.equal(rangeFor('Custom period',today,'2023-01-01'),null);
});
test('each metric has independent coverage including explicit zero, skipped and exempt days',()=>{
 const docs={'goal-target:2026-12-01':{goal:16},'goal-target:2026-12-22':{goal:20}};
 for(let i=0;i<5;i++)docs['round:'+i]={date:shift(today,-i),count:16,time:'06:00',duration:i===1?60000:0};
 docs['day:'+today]={hearing:60,reading:0,arati:'Missed',reflection:'PRIVATE'};
 docs['day:'+shift(today,-1)]={hearingStatus:'Skipped today',arati:'Attended'};
 docs['day:'+shift(today,-2)]={arati:'Not applicable'};
 docs['day:'+shift(today,-3)]={arati:'Partially attended'};
 const s=personalSource(docs,prefs,today,week);
 const m=measureKey('count',s);
 assert.deepEqual([m.recorded,m.total,m.average,m.missing,m.met],[5,80,16,2,3]);
 assert.equal(measureKey('chanting',s).average,16);
 assert.equal(measureKey('hearing',s).average,30);
 assert.equal(measureKey('reading',s).average,0);
 const a=measureKey('aratiStatus',s);
 assert.deepEqual([a.total,a.recorded,a.missing],[1,3,3]);
 assert.equal(JSON.stringify(s).includes('PRIVATE'),false);
});
test('clock mean wraps midnight, group averages count each participant and person-day once',()=>{
 const a={owner:true,custom:[],apps:[],rows:[{bed:'23:50',count:8},{bed:'00:10',count:0}]};
 const b={rows:[{count:10},{}]};
 assert.equal(measureKey('bed',a).average,0);
 const m=measureKey('count',a,b);
 assert.deepEqual([m.total,m.perPerson,m.average,m.participants,m.recorded,m.missing],[18,9,6,2,3,1]);
});
test('archived custom records and independent student and device data',()=>{
 const docs={'archive-activity:custom-a':{name:'Chores',type:'minutes',date:shift(today,-1)},['day:'+shift(today,-2)]:{'custom-a':20},'session:a':{date:today,kind:'study',minutes:0,trackingOnly:true},'session:b':{date:shift(today,-1),kind:'study',minutes:30},'report-goal:2026-12-22':{academicGoal:20}};
 const s=personalSource(docs,{...prefs,academicTracking:true,profile:'Student Devotee'},today,week,[
  {date:today,metrics:{complete:true,screen:0},apps:[]},{date:shift(today,-1),metrics:{complete:false,screen:10},apps:[]}]);
 assert.equal(measureKey('custom-a',s).applicable,6);
 assert.equal(measureKey('study',s).average,15);assert.equal(measureKey('study',s).met,1);
 assert.equal(measureKey('screen',s).average,0);
 assert.equal(measureKey('screen',s).total,10);
 const disabled=personalSource(docs,prefs,today,rangeFor('Daily',today));
 assert.ok(!available([disabled]).some(m=>['study','custom-a','screen'].includes(m.key)));
 const management=personalSource(docs,{...prefs,profile:'Student Devotee',academicTracking:false,enabledModules:{study:true}},today,week);
 assert.ok(!available([management]).some(m=>m.category==='Academic'));
 assert.ok(!preset(defaults[2],available([disabled])).includes('study'));
});
test('reject limited, legacy or mismatched reports and never expand a recipient projection',()=>{
 const payload={schema:36,...week,rows:Array(7).fill({count:1})};
 for(const invalid of [{},{...payload,schema:undefined},{...payload,to:'2026-01-01'}])assert.throws(()=>sharedSource(invalid,week));
 const metrics=available([sharedSource({...payload,digital:{...week,coverage:4,average:0}},week)]);
 assert.ok(metrics.some(m=>m.key==='shared:average'));
 assert.ok(!metrics.some(m=>['screen','bed','study','morningUse'].includes(m.key)));
});
